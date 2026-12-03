"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import { FileSpreadsheet, ImagePlus, X } from "lucide-react";
import { readSheet, type SheetData } from "read-excel-file/browser";
import api, { apiError } from "@/lib/api";
import type { Nominee } from "@/lib/types";
import { Avatar, Modal, Spinner } from "@/components/ui";
import { PHOTO_TYPES, isValidPhoto } from "@/components/NomineeFormModal";

type Row = { id: number; full_name: string; email: string; division: string; role: string; photo: File | null; preview: string | null };
type Status = "new" | "in-pool" | "in-sheet";

// Same rule as the server: same name and same email (ignoring case) is the same person.
const dupKey = (n: { full_name: string; email?: string | null }) => `${n.full_name.trim().toLowerCase()}|${(n.email ?? "").trim().toLowerCase()}`;

// Header text → field. A sheet without a recognisable "name" header is read as: name, email, division, role.
const HEADERS = {
  full_name: /^(full[\s_]*)?name$|^nominee(\s*name)?$/,
  email: /mail/,
  division: /division|department|dept|team|unit/,
  role: /role|title|position|designation/,
} as const;

function toRows(data: SheetData): Row[] {
  const cells = data.map((r) => r.map((c) => (c == null ? "" : String(c).trim())));
  const head = (cells[0] ?? []).map((h) => h.toLowerCase());
  const find = (re: RegExp) => head.findIndex((h) => re.test(h));
  const hasHeader = find(HEADERS.full_name) >= 0;
  const col = hasHeader
    ? { full_name: find(HEADERS.full_name), email: find(HEADERS.email), division: find(HEADERS.division), role: find(HEADERS.role) }
    : { full_name: 0, email: 1, division: 2, role: 3 };
  const at = (r: string[], i: number) => (i >= 0 ? (r[i] ?? "") : "");
  return cells
    .slice(hasHeader ? 1 : 0)
    .map((r, id) => ({ id, full_name: at(r, col.full_name), email: at(r, col.email), division: at(r, col.division), role: at(r, col.role), photo: null, preview: null }))
    .filter((r) => r.full_name);
}

/** Import nominees from an .xlsx sheet, attach a photo to each, and add the ones not already in the pool. Mount only while open. */
export function BulkImportModal({ existing, onClose, onDone }: { existing: Nominee[]; onClose: () => void; onDone: () => void }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [fileName, setFileName] = useState("");
  const [saving, setSaving] = useState(false);

  // Release photo previews when the modal unmounts.
  const rowsRef = useRef(rows);
  useEffect(() => {
    rowsRef.current = rows;
  }, [rows]);
  useEffect(() => () => rowsRef.current?.forEach((r) => r.preview && URL.revokeObjectURL(r.preview)), []);

  const status = useMemo(() => {
    const seen = new Set(existing.map(dupKey));
    const inPool = new Set(seen);
    const out = new Map<number, Status>();
    for (const r of rows ?? []) {
      const k = dupKey(r);
      out.set(r.id, inPool.has(k) ? "in-pool" : seen.has(k) ? "in-sheet" : "new");
      seen.add(k);
    }
    return out;
  }, [rows, existing]);

  const toAdd = (rows ?? []).filter((r) => status.get(r.id) === "new");
  const skippedCount = (rows?.length ?? 0) - toAdd.length;

  async function pickSheet(file: File | undefined) {
    if (!file) return;
    try {
      const parsed = toRows(await readSheet(file));
      if (parsed.length === 0) return toast.error("No names found. Put one person per row with a “Name” column.");
      rows?.forEach((r) => r.preview && URL.revokeObjectURL(r.preview));
      setRows(parsed);
      setFileName(file.name);
    } catch {
      toast.error("Couldn't read that file. Upload an Excel .xlsx sheet.");
    }
  }

  function setPhoto(id: number, file: File | undefined) {
    if (!file || !isValidPhoto(file)) return;
    setRows((rs) =>
      rs!.map((r) => {
        if (r.id !== id) return r;
        if (r.preview) URL.revokeObjectURL(r.preview);
        return { ...r, photo: file, preview: URL.createObjectURL(file) };
      }),
    );
  }

  function dropRow(id: number) {
    const row = rows?.find((r) => r.id === id);
    if (row?.preview) URL.revokeObjectURL(row.preview);
    setRows((rs) => rs!.filter((r) => r.id !== id));
  }

  async function submit() {
    setSaving(true);
    try {
      const { data } = await api.post<{ nominees: Nominee[]; skipped: unknown[] }>("/nominees/bulk", {
        nominees: toAdd.map((r) => ({ full_name: r.full_name, email: r.email || null, division: r.division || null, role: r.role || null })),
      });
      const created = new Map(data.nominees.map((n) => [dupKey(n), n]));

      let failed = 0;
      for (const r of toAdd) {
        const n = created.get(dupKey(r));
        if (!r.photo || !n) continue;
        const body = new FormData();
        body.append("photo", r.photo);
        await api.post(`/nominees/${n.id}/photo`, body, { headers: { "Content-Type": "multipart/form-data" } }).catch(() => failed++);
      }

      const skipped = skippedCount + data.skipped.length;
      toast.success(`${data.nominees.length} added${skipped ? `, ${skipped} skipped as duplicates` : ""}`);
      if (failed) toast.error(`${failed} photo${failed > 1 ? "s" : ""} didn't upload. Add them from Edit.`);
      onDone();
      onClose();
    } catch (err) {
      toast.error(apiError(err, "Couldn't add those nominees."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Import nominees from Excel"
      description="One person per row, with columns Name, Email, Division and Role. Only Name is required."
      width={720}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" onClick={submit} disabled={saving || toAdd.length === 0}>
            {saving && <Spinner />} Add {toAdd.length || ""} nominees
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <label
          className="flex cursor-pointer items-center gap-4 rounded-3xl border-2 border-dashed border-line bg-page p-4 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-sky/40"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            pickSheet(e.dataTransfer.files?.[0]);
          }}
        >
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-success-bg text-success-text">
            <FileSpreadsheet size={22} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-bold">{fileName || "Choose an Excel file"}</span>
            <span className="block text-xs text-muted">{fileName ? "Click to choose a different file." : ".xlsx file. You can also drop it here."}</span>
          </span>
          <input
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            className="sr-only"
            onChange={(e) => {
              pickSheet(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>

        {rows && (
          <>
            <p className="text-sm">
              <span className="font-bold">{toAdd.length} to add</span>
              {skippedCount > 0 && <span className="text-muted"> · {skippedCount} duplicates will be skipped</span>}
            </p>
            <ul className="divide-y divide-line rounded-3xl border border-line">
              {rows.map((r) => {
                const s = status.get(r.id);
                return (
                  <li key={r.id} className={`flex items-center gap-3 p-3 ${s !== "new" ? "opacity-60" : ""}`}>
                    <Avatar name={r.full_name} src={r.preview} className="h-12 w-12 rounded-2xl text-sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold">{r.full_name}</p>
                      <p className="truncate text-xs text-muted">{[r.email, r.division, r.role].filter(Boolean).join(" · ") || "No other details"}</p>
                    </div>
                    {s === "new" ? (
                      <label className="btn btn-soft btn-sm has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-sky/40">
                        <ImagePlus size={15} /> {r.photo ? "Change" : "Photo"}
                        <input
                          type="file"
                          accept={PHOTO_TYPES.join(",")}
                          className="sr-only"
                          aria-label={`Photo for ${r.full_name}`}
                          onChange={(e) => {
                            setPhoto(r.id, e.target.files?.[0]);
                            e.target.value = "";
                          }}
                        />
                      </label>
                    ) : (
                      <span className="chip chip-muted">{s === "in-pool" ? "Already in pool" : "Repeated in sheet"}</span>
                    )}
                    <button type="button" onClick={() => dropRow(r.id)} className="btn btn-ghost btn-icon h-9 w-9" aria-label={`Remove ${r.full_name} from import`}>
                      <X size={15} />
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </Modal>
  );
}
