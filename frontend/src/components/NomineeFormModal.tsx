"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { ImagePlus, X } from "lucide-react";
import api, { apiError } from "@/lib/api";
import type { Nominee } from "@/lib/types";
import { Avatar, Field, Modal, Spinner } from "@/components/ui";

export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_PHOTO_MB = 5;

/** True if the file is an allowed photo; otherwise toasts why not. */
export function isValidPhoto(file: File) {
  if (!PHOTO_TYPES.includes(file.type)) {
    toast.error("Choose a JPG, PNG or WebP image.");
    return false;
  }
  if (file.size > MAX_PHOTO_MB * 1024 * 1024) {
    toast.error(`That photo is over ${MAX_PHOTO_MB} MB. Choose a smaller one.`);
    return false;
  }
  return true;
}

const toForm = (n: Nominee | "new") =>
  n === "new"
    ? { full_name: "", email: "", division: "", role: "" }
    : { full_name: n.full_name, email: n.email ?? "", division: n.division ?? "", role: n.role ?? "" };

/**
 * Add or edit a pool nominee, including their photo. Render with a `key` that changes per target so the form resets.
 * onSaved fires as soon as the nominee's details are saved (even if the photo then fails), so callers can act on it.
 */
export function NomineeFormModal({
  target,
  onClose,
  onSaved,
  title,
  submitLabel,
}: {
  target: Nominee | "new" | null;
  onClose: () => void;
  onSaved: (n: Nominee) => void | Promise<void>;
  title?: string;
  submitLabel?: string;
}) {
  // Local copy: after a create whose photo upload fails, the form switches to editing the created nominee.
  const [editing, setEditing] = useState(target);
  const [form, setForm] = useState(() => toForm(target ?? "new"));
  const [saving, setSaving] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(target && target !== "new" ? target.photo_url : null);

  // Release object URLs for picked files when replaced or the form closes.
  useEffect(() => {
    return () => {
      if (photoPreview?.startsWith("blob:")) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  function pickPhoto(file: File | undefined) {
    if (!file || !isValidPhoto(file)) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    let saved: Nominee | null = null;
    try {
      // 1. Save the details. 2. Then upload or remove the photo (needs the nominee's id).
      saved = editing === "new"
        ? (await api.post<Nominee>("/nominees", form)).data
        : (await api.put<Nominee>(`/nominees/${editing.id}`, form)).data;
      await onSaved(saved);

      if (photoFile) {
        const body = new FormData();
        body.append("photo", photoFile);
        await api.post(`/nominees/${saved.id}/photo`, body, { headers: { "Content-Type": "multipart/form-data" } });
      } else if (editing !== "new" && editing.photo_url && !photoPreview) {
        await api.delete(`/nominees/${saved.id}/photo`);
      }
      await onSaved(saved); // refresh callers with the final photo

      toast.success(editing === "new" ? `${form.full_name} added` : "Changes saved");
      onClose();
    } catch (err) {
      // If the details saved but the photo failed, say so precisely and keep the form open to retry.
      if (editing === "new" && saved) {
        setEditing(saved);
        toast.error(`${form.full_name} was added, but the photo didn't upload: ${apiError(err, "try again.")}`);
      } else {
        toast.error(apiError(err, "Couldn't save the nominee."));
      }
    } finally {
      setSaving(false);
    }
  }

  const isNew = editing === "new";
  return (
    <Modal
      open={editing !== null}
      onClose={onClose}
      title={title ?? (isNew ? "Add a nominee" : "Edit nominee")}
      width={600}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="nominee-form" className="btn btn-primary" disabled={saving || !form.full_name.trim()}>
            {saving && <Spinner />} {isNew ? (submitLabel ?? "Add nominee") : "Save changes"}
          </button>
        </>
      }
    >
      <form id="nominee-form" onSubmit={save} className="space-y-5">
        <div
          className="flex items-center gap-4 rounded-3xl border-2 border-dashed border-line bg-page p-4"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            pickPhoto(e.dataTransfer.files?.[0]);
          }}
        >
          <Avatar name={form.full_name || "?"} src={photoPreview} className="h-20 w-20 rounded-2xl text-xl" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold">Photo</p>
            <p className="mt-0.5 text-xs text-muted">JPG, PNG or WebP, up to {MAX_PHOTO_MB} MB. Shown on the ballot and results. You can also drop a file here.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <label className="btn btn-soft btn-sm has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-sky/40">
                <ImagePlus size={15} /> {photoPreview ? "Change photo" : "Upload photo"}
                <input
                  type="file"
                  accept={PHOTO_TYPES.join(",")}
                  className="sr-only"
                  onChange={(e) => {
                    pickPhoto(e.target.files?.[0]);
                    e.target.value = ""; // allow re-picking the same file
                  }}
                />
              </label>
              {photoPreview && (
                <button
                  type="button"
                  onClick={() => {
                    setPhotoFile(null);
                    setPhotoPreview(null);
                  }}
                  className="btn btn-ghost btn-sm text-danger-text"
                >
                  <X size={15} /> Remove
                </button>
              )}
            </div>
          </div>
        </div>
        <Field label="Full name" htmlFor="n-name">
          <input id="n-name" className="input" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} required autoFocus />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Division" htmlFor="n-div">
            <input id="n-div" className="input" placeholder="e.g. Engineering" value={form.division} onChange={(e) => setForm({ ...form, division: e.target.value })} />
          </Field>
          <Field label="Role" htmlFor="n-role">
            <input id="n-role" className="input" placeholder="e.g. Developer" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} />
          </Field>
        </div>
        <Field label="Email" htmlFor="n-email">
          <input id="n-email" type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </Field>
      </form>
    </Modal>
  );
}
