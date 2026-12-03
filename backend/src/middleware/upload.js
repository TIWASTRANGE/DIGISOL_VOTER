const multer = require('multer');
const { MAX_PHOTO_BYTES } = require('../lib/storage');

// Keep the file in memory: it's at most 5 MB and goes straight to Supabase.
const photoUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PHOTO_BYTES, files: 1, fields: 0 },
}).single('photo');

/** Accepts one multipart field named "photo" and turns multer errors into 400 JSON responses. */
function uploadPhoto(req, res, next) {
  photoUpload(req, res, (err) => {
    if (!err) return next();
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Photo is too large. The limit is 5 MB.'
        : err instanceof multer.MulterError
          ? 'Send one image in a form field named "photo".'
          : 'Could not read the upload.';
    res.status(400).json({ error: message });
  });
}

module.exports = { uploadPhoto };
