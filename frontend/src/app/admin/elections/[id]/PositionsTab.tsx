"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { Plus, Trash2, Layers, UserPlus, Users, X, Search, Check, Lock } from "lucide-react";
import api, { apiError } from "@/lib/api";
import type { Nominee, Position } from "@/lib/types";
import { Avatar, EmptyState, Field, Modal, Spinner, type ConfirmFn } from "@/components/ui";
import { NomineeFormModal } from "@/components/NomineeFormModal";
import type { ElectionData } from "./page";

const EMPTY_FORM = { title: "", description: "", max_votes: 1, restricted_to_group_id: "" };

export function PositionsTab({ data, reload, confirm }: { data: ElectionData; reload: () => Promise<void>; confirm: ConfirmFn }) {
  const { election, positions, groups, pool } = data;
  const isDraft = election.status === "draft";
  const isMulti = election.voting_method === "multi_vote";
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [picker, setPicker] = useState<Position | null>(null);
  const [query, setQuery] = useState("");
  const [busyNominee, setBusyNominee] = useState<number | null>(null);
  const [chooser, setChooser] = useState<Position | null>(null); // "From pool or new?" step
  const [newFor, setNewFor] = useState<Position | null>(null); // position getting a brand-new nominee

  async function addPosition(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post(`/elections/${election.id}/positions`, {
        title: form.title,
        description: form.description,
        max_votes: isMulti ? form.max_votes : 1,
        restricted_to_group_id: form.restricted_to_group_id || null,
        sort_order: positions.length,
      });
      toast.success("Category added");
      setShowAdd(false);
      setForm(EMPTY_FORM);
      await reload();
    } catch (err) {
      toast.error(apiError(err, "Couldn't add the category."));
    } finally {
      setSaving(false);
    }
  }

  async function deletePosition(p: Position) {
    const ok = await confirm({
      title: `Delete "${p.title}"?`,
      message: "Its nominee assignments are removed too. Nominees stay in the pool.",
      confirmLabel: "Delete category",
      tone: "danger",
    });
    if (!ok) return;
    try {
      await api.delete(`/elections/positions/${p.id}`);
      toast.success("Category deleted");
      reload();
    } catch (err) {
      toast.error(apiError(err, "Couldn't delete the category."));
    }
  }

  async function assign(positionId: number, nomineeId: number) {
    setBusyNominee(nomineeId);
    try {
      await api.post(`/elections/positions/${positionId}/nominees`, { nominee_id: nomineeId });
      await reload();
    } catch (err) {
      toast.error(apiError(err, "Couldn't add the nominee."));
    } finally {
      setBusyNominee(null);
    }
  }

  // Called once the new nominee exists in the pool (again after a photo upload); assigning twice is a no-op.
  async function assignNew(n: Nominee) {
    if (!newFor) return;
    await api.post(`/elections/positions/${newFor.id}/nominees`, { nominee_id: n.id });
    await reload();
  }

  async function unassign(positionId: number, nomineeId: number, name: string) {
    try {
      await api.delete(`/elections/positions/${positionId}/nominees/${nomineeId}`);
      toast.success(`${name} removed`);
      reload();
    } catch (err) {
      toast.error(apiError(err, "Couldn't remove the nominee."));
    }
  }

  // Picker reads the live position so "Added" updates after each assign.
  const pickerPosition = picker ? positions.find((p) => p.id === picker.id) ?? picker : null;
  const assignedIds = new Set(pickerPosition?.nominees?.map((n) => n.nominee_id ?? n.id));
  const poolMatches = pool.filter((n) => n.full_name.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div className="space-y-4">
      {!isDraft && (
        <p className="flex items-center gap-2 rounded-2xl bg-white/70 p-3.5 text-sm text-muted">
          <Lock size={16} /> Categories are locked because this election has been published.
        </p>
      )}

      {isDraft && positions.length > 0 && (
        <div className="flex justify-end">
          <button onClick={() => setShowAdd(true)} className="btn btn-primary">
            <Plus size={18} /> Add category
          </button>
        </div>
      )}

      {positions.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Layers}
            title="No categories yet"
            hint="Categories are what people vote on, like “Best Team Player” or “Innovator of the Year”."
            action={
              isDraft && (
                <button onClick={() => setShowAdd(true)} className="btn btn-primary">
                  <Plus size={18} /> Add category
                </button>
              )
            }
          />
        </div>
      ) : (
        <ul className="space-y-4">
          {positions.map((p) => (
            <li key={p.id} className="card p-5 sm:p-6">
              <div className="flex items-start gap-4">
                <div className="min-w-0 flex-1">
                  <h3 className="text-lg font-extrabold tracking-tight">{p.title}</h3>
                  {p.description && <p className="mt-0.5 text-sm text-muted">{p.description}</p>}
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <span className="chip chip-brand">{isMulti ? `Pick up to ${p.max_votes}` : "Pick 1"}</span>
                    <span className={`chip ${p.group_name ? "" : "chip-muted"}`}>
                      {p.group_name ? `${p.group_name} only` : "All voters"}
                    </span>
                    <span className="chip chip-muted">{p.nominees?.length ?? 0} nominees</span>
                  </div>
                </div>
                {isDraft && (
                  <button onClick={() => deletePosition(p)} className="btn btn-ghost btn-icon text-danger-text" aria-label={`Delete ${p.title}`}>
                    <Trash2 size={17} />
                  </button>
                )}
              </div>

              <div className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {p.nominees?.map((n) => (
                  <div key={n.id} className="flex items-center gap-3 rounded-2xl border border-line p-2.5 pr-2">
                    <Avatar name={n.full_name} src={n.photo_url} className="h-11 w-11 rounded-xl text-xs" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">{n.full_name}</p>
                      <p className="truncate text-xs text-muted">{[n.role, n.division].filter(Boolean).join(" · ") || "Nominee"}</p>
                    </div>
                    {isDraft && (
                      <button
                        onClick={() => unassign(p.id, n.nominee_id ?? n.id, n.full_name)}
                        className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-lg text-muted hover:bg-danger-bg hover:text-danger-text"
                        aria-label={`Remove ${n.full_name}`}
                      >
                        <X size={16} />
                      </button>
                    )}
                  </div>
                ))}
                {isDraft && (
                  <button
                    onClick={() => setChooser(p)}
                    className="flex min-h-[66px] cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line text-sm font-semibold text-brand transition hover:border-sky hover:bg-sky-tint/40"
                  >
                    <UserPlus size={18} /> Add nominees
                  </button>
                )}
              </div>
              {!isDraft && !p.nominees?.length && <p className="mt-3 text-sm text-muted">No nominees in this category.</p>}
            </li>
          ))}
        </ul>
      )}

      {/* Add category */}
      <Modal
        open={showAdd}
        onClose={() => setShowAdd(false)}
        title="Add a category"
        description="Voters choose nominees in each category."
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setShowAdd(false)}>
              Cancel
            </button>
            <button type="submit" form="add-position" className="btn btn-primary" disabled={saving || !form.title.trim()}>
              {saving && <Spinner />} Add category
            </button>
          </>
        }
      >
        <form id="add-position" onSubmit={addPosition} className="space-y-5">
          <Field label="Category name" htmlFor="pos-title">
            <input
              id="pos-title"
              className="input"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Best Team Player"
              autoFocus
              required
            />
          </Field>
          <Field label="Description" htmlFor="pos-desc" hint="Optional. Shown on the ballot under the category name.">
            <textarea
              id="pos-desc"
              rows={2}
              className="input"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </Field>
          <div className={`grid gap-5 ${isMulti ? "sm:grid-cols-2" : ""}`}>
            {isMulti && (
              <Field label="Choices per voter" htmlFor="pos-max" hint="How many nominees each voter can pick.">
                <input
                  id="pos-max"
                  type="number"
                  min={1}
                  className="input"
                  value={form.max_votes}
                  onChange={(e) => setForm({ ...form, max_votes: Math.max(1, +e.target.value) })}
                />
              </Field>
            )}
            <Field label="Who can vote" htmlFor="pos-group" hint={groups.length ? undefined : "Add voter groups to restrict a category."}>
              <select
                id="pos-group"
                className="input"
                value={form.restricted_to_group_id}
                onChange={(e) => setForm({ ...form, restricted_to_group_id: e.target.value })}
              >
                <option value="">All voters</option>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} only
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </form>
      </Modal>

      {/* Nominee picker */}
      <Modal
        open={pickerPosition !== null}
        onClose={() => setPicker(null)}
        title={`Add nominees to “${pickerPosition?.title ?? ""}”`}
        description="Pick people from your nominee pool."
        width={560}
        footer={
          <button type="button" className="btn btn-primary" onClick={() => setPicker(null)}>
            Done
          </button>
        }
      >
        <div className="relative mb-4">
          <Search size={18} className="absolute top-1/2 left-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            className="input pl-11"
            placeholder="Search the pool"
            aria-label="Search the nominee pool"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        {pool.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted">Your nominee pool is empty. Use “Add someone new” instead.</p>
        ) : (
          <ul className="space-y-2">
            {poolMatches.map((n) => {
              const added = assignedIds.has(n.id);
              return (
                <li key={n.id} className="flex items-center gap-3 rounded-2xl border border-line p-2.5">
                  <Avatar name={n.full_name} src={n.photo_url} className="h-10 w-10 rounded-xl text-xs" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{n.full_name}</p>
                    <p className="truncate text-xs text-muted">{[n.role, n.division].filter(Boolean).join(" · ") || "—"}</p>
                  </div>
                  {added ? (
                    <span className="chip bg-success-bg text-success-text">
                      <Check size={13} /> Added
                    </span>
                  ) : (
                    <button
                      onClick={() => pickerPosition && assign(pickerPosition.id, n.id)}
                      disabled={busyNominee !== null}
                      className="btn btn-soft btn-sm"
                    >
                      {busyNominee === n.id ? <Spinner /> : <Plus size={15} />} Add
                    </button>
                  )}
                </li>
              );
            })}
            {poolMatches.length === 0 && <p className="py-6 text-center text-sm text-muted">No one matches “{query}”.</p>}
          </ul>
        )}
      </Modal>

      {/* From pool or new? */}
      <Modal
        open={chooser !== null}
        onClose={() => setChooser(null)}
        title={`Add nominees to “${chooser?.title ?? ""}”`}
        description="Choose someone already in your nominee pool, or add a new person."
        width={520}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setPicker(chooser);
              setChooser(null);
            }}
            className="flex cursor-pointer flex-col items-start gap-2 rounded-2xl border-2 border-line p-4 text-left transition hover:border-sky hover:bg-sky-tint/40"
          >
            <Users size={22} className="text-brand" />
            <span className="font-bold">From the pool</span>
            <span className="text-xs text-muted">{pool.length ? `${pool.length} people available` : "Your pool is empty"}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setNewFor(chooser);
              setChooser(null);
            }}
            className="flex cursor-pointer flex-col items-start gap-2 rounded-2xl border-2 border-line p-4 text-left transition hover:border-sky hover:bg-sky-tint/40"
          >
            <UserPlus size={22} className="text-brand" />
            <span className="font-bold">Add someone new</span>
            <span className="text-xs text-muted">Photo, name, division, role and email. Also saved to your pool.</span>
          </button>
        </div>
      </Modal>

      {/* New nominee: same form as the Nominee pool page, then assigned here */}
      <NomineeFormModal
        key={newFor?.id ?? "closed"}
        target={newFor && "new"}
        title={`New nominee for “${newFor?.title ?? ""}”`}
        submitLabel="Add to category"
        onClose={() => setNewFor(null)}
        onSaved={assignNew}
      />
    </div>
  );
}
