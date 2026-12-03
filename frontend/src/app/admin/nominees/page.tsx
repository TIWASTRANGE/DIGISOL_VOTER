"use client";

import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Plus, Trash2, Pencil, Search, Upload, Users, Mail } from "lucide-react";
import api, { apiError } from "@/lib/api";
import type { Nominee } from "@/lib/types";
import { Avatar, EmptyState, PageLoader, useConfirm } from "@/components/ui";
import { NomineeFormModal } from "@/components/NomineeFormModal";
import { BulkImportModal } from "@/components/BulkImportModal";

export default function NomineesPage() {
  const [nominees, setNominees] = useState<Nominee[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Nominee | "new" | null>(null);
  const [showBulk, setShowBulk] = useState(false);
  const [confirm, confirmDialog] = useConfirm();

  async function load() {
    try {
      const { data } = await api.get<Nominee[]>("/nominees");
      setNominees(data);
    } catch (err) {
      toast.error(apiError(err, "Couldn't load nominees."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- async fetch; state is set after the await
    load();
  }, []);

  // Filter locally: the pool is small and this keeps typing instant.
  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return nominees;
    return nominees.filter((n) => [n.full_name, n.division, n.role, n.email].some((v) => v?.toLowerCase().includes(q)));
  }, [nominees, search]);

  async function remove(n: Nominee) {
    const ok = await confirm({ title: `Remove ${n.full_name}?`, message: "They'll be removed from the nominee pool.", confirmLabel: "Remove", tone: "danger" });
    if (!ok) return;
    try {
      await api.delete(`/nominees/${n.id}`);
      toast.success(`${n.full_name} removed`);
      load();
    } catch (err) {
      toast.error(apiError(err, "Couldn't remove this nominee."));
    }
  }

  return (
    <div className="space-y-6">
      {confirmDialog}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Nominee pool</h1>
          <p className="mt-1.5 text-muted">Everyone who can be nominated. Reuse them across elections.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowBulk(true)} className="btn btn-ghost">
            <Upload size={17} /> Import Excel
          </button>
          <button onClick={() => setEditing("new")} className="btn btn-primary">
            <Plus size={18} /> Add nominee
          </button>
        </div>
      </div>

      <div className="card flex items-center gap-3 p-2 pl-5">
        <Search size={18} className="shrink-0 text-muted" aria-hidden="true" />
        <input
          className="h-11 flex-1 bg-transparent text-[15px] outline-none placeholder:text-[#9aa0b4]"
          placeholder="Search by name, division, role or email"
          aria-label="Search nominees"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <span className="chip chip-brand mr-1 tabular-nums">
          {visible.length}
          {search && ` of ${nominees.length}`}
        </span>
      </div>

      {loading ? (
        <PageLoader label="Loading nominees" />
      ) : visible.length === 0 ? (
        <div className="card">
          {nominees.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No nominees yet"
              hint="Add the people who can be nominated. You'll assign them to categories inside each election."
              action={
                <div className="flex gap-2">
                  <button onClick={() => setShowBulk(true)} className="btn btn-ghost">
                    <Upload size={17} /> Import Excel
                  </button>
                  <button onClick={() => setEditing("new")} className="btn btn-primary">
                    <Plus size={18} /> Add nominee
                  </button>
                </div>
              }
            />
          ) : (
            <EmptyState icon={Search} title="No matches" hint={`Nobody matches “${search}”.`} />
          )}
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((n) => (
            <li key={n.id} className="card flex flex-col p-5">
              <div className="flex items-start gap-4">
                <Avatar name={n.full_name} src={n.photo_url} className="h-16 w-16 rounded-2xl text-lg" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-lg font-extrabold tracking-tight">{n.full_name}</p>
                  {n.email ? (
                    <p className="mt-0.5 flex items-center gap-1.5 truncate text-sm text-muted">
                      <Mail size={14} className="shrink-0" /> <span className="truncate">{n.email}</span>
                    </p>
                  ) : (
                    <p className="mt-0.5 text-sm text-muted">No email</p>
                  )}
                </div>
              </div>
              <div className="mt-4 flex min-h-7 flex-wrap gap-1.5">
                {n.division && <span className="chip">{n.division}</span>}
                {n.role && <span className="chip chip-brand">{n.role}</span>}
              </div>
              <div className="mt-4 flex gap-2 border-t border-line pt-4">
                <button onClick={() => setEditing(n)} className="btn btn-soft btn-sm flex-1">
                  <Pencil size={15} /> Edit
                </button>
                <button onClick={() => remove(n)} className="btn btn-danger btn-sm w-9 px-0" aria-label={`Remove ${n.full_name}`}>
                  <Trash2 size={15} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Add / edit */}
      <NomineeFormModal
        key={editing === null ? "closed" : editing === "new" ? "new" : editing.id}
        target={editing}
        onClose={() => setEditing(null)}
        onSaved={load}
      />

      {showBulk && <BulkImportModal existing={nominees} onClose={() => setShowBulk(false)} onDone={load} />}
    </div>
  );
}
