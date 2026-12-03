// Nominee photo storage on Supabase Storage (public bucket, so ballot images load without auth).
const crypto = require('crypto');
const { createClient } = require('@supabase/supabase-js');

const BUCKET = process.env.SUPABASE_BUCKET || 'nominee-photos';
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

// Server-only: the service-role key bypasses Row Level Security. Never expose it to the frontend.
const supabase =
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
    ? createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;

class StorageNotConfiguredError extends Error {}

/** Identify the image type from its first bytes; never trust the client-sent MIME type or filename. */
function detectImageType(buf) {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { mime: 'image/jpeg', ext: 'jpg' };
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { mime: 'image/png', ext: 'png' };
  }
  if (buf.length >= 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
    return { mime: 'image/webp', ext: 'webp' };
  }
  return null;
}

let bucketReady = null;
// Create the bucket on first use if it doesn't exist (public, images only, 5 MB cap).
function ensureBucket() {
  bucketReady ??= (async () => {
    const { data } = await supabase.storage.getBucket(BUCKET);
    if (data) return;
    const { error } = await supabase.storage.createBucket(BUCKET, {
      public: true,
      fileSizeLimit: MAX_PHOTO_BYTES,
      allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    });
    if (error && !/already exists/i.test(error.message)) throw error;
  })().catch((err) => {
    bucketReady = null; // retry next time
    throw err;
  });
  return bucketReady;
}

/** Upload a validated image buffer; returns its public URL and storage path. */
async function uploadNomineePhoto(nomineeId, buffer, type) {
  if (!supabase) throw new StorageNotConfiguredError();
  await ensureBucket();
  const path = `nominees/${nomineeId}/${crypto.randomUUID()}.${type.ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, buffer, {
    contentType: type.mime,
    cacheControl: '31536000', // paths are unique per upload, so cache forever
    upsert: false,
  });
  if (error) throw error;
  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return { url: data.publicUrl, path };
}

/** Delete a photo by its public URL. Ignores URLs that aren't in our bucket (e.g. external links). Best-effort. */
async function deletePhotoByUrl(url) {
  if (!supabase || !url) return;
  const marker = `/storage/v1/object/public/${BUCKET}/`;
  const i = url.indexOf(marker);
  if (i === -1) return;
  const path = decodeURIComponent(url.slice(i + marker.length));
  const { error } = await supabase.storage.from(BUCKET).remove([path]);
  if (error) console.error('Failed to delete photo from storage:', path, error.message);
}

module.exports = {
  MAX_PHOTO_BYTES,
  StorageNotConfiguredError,
  detectImageType,
  uploadNomineePhoto,
  deletePhotoByUrl,
  isStorageConfigured: () => supabase !== null,
};
