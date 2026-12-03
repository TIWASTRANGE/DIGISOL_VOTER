"use client";

import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Plus, Trash2, Ticket, Copy, Search, ClipboardList } from "lucide-react";
import api, { apiError } from "@/lib/api";
import type { Voucher } from "@/lib/types";
import { EmptyState, Field, Modal, Segmented, Spinner, type ConfirmFn } from "@/components/ui";
import type { ElectionData } from "./page";

type StatusFilter = "all" | "available" | "used";
const EMPTY_FORM = { count: 20, group_id: "", prefix: "", suffix: "" };

async function copy(text: string, done: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(done);
  } catch {
    toast.error("Couldn't copy. Select the text and copy it manually.");
  }
}

export function VouchersTab({ data, reload, confirm }: { data: ElectionData; reload: () => Promise<void>; confirm: ConfirmFn }) {
  const { election, vouchers, groups } = data;
  const [status, setStatus] = useState<StatusFilter>("all");
  const [groupFilter, setGroupFilter] = useState("");
  const [query, setQuery] = useState("");
  const [showGen, setShowGen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const used = vouchers.filter((v) => v.is_used).length;
  const votingStarted = used > 0;
  const preview = [form.prefix.trim().toUpperCase(), "7KQ2", "MX9P", form.suffix.trim().toUpperCase()].filter(Boolean).join("-");

  const visible = useMemo(
    () =>
      vouchers.filter(
        (v) =>
          (status === "all" || (status === "used") === v.is_used) &&
          (groupFilter === "" || (groupFilter === "none" ? v.group_id === null : String(v.group_id) === groupFilter)) &&
          v.code.includes(query.trim().toUpperCase()),
      ),
    [vouchers, status, groupFilter, query],
  );

  async function generate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const { data: res } = await api.post(`/elections/${election.id}/vouchers/generate`, {
        ...form,
        group_id: form.group_id || null,
      });
      toast.success(`${res.count} vouchers generated`);
      setShowGen(false);
      setForm(EMPTY_FORM);
      await reload();
    } catch (err) {
      toast.error(apiError(err, "Couldn't generate vouchers."));
    } finally {
      setSaving(false);
    }
  }

  async function remove(v: Voucher) {
    const ok = await confirm({ title: `Delete voucher ${v.code}?`, message: "Anyone holding this code won't be able to vote.", confirmLabel: "Delete voucher", tone: "danger" });
    if (!ok) return;
    try {
      await api.delete(`/elections/vouchers/${v.id}`);
      toast.success("Voucher deleted");
      reload();
    } catch (err) {
      toast.error(apiError(err, "Couldn't delete the voucher."));
    }
  }

  const statusChip = (v: Voucher) =>
    v.is_used ? <span className="chip chip-muted">Used</span> : <span className="chip bg-success-bg text-success-text">Available</span>;

  return (
    <div className="space-y-4">
      <div className="card flex flex-col gap-4 p-5 lg:flex-row lg:items-center">
        <div className="flex flex-1 flex-wrap gap-2">
          <span className="chip chip-brand">{vouchers.length} issued</span>
          <span className="chip bg-success-bg text-success-text">{vouchers.length - used} available</span>
          <span className="chip chip-muted">{used} used</span>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <button
            className="btn btn-ghost"
            disabled={visible.length === 0}
            onClick={() => copy(visible.map((v) => v.code).join("\n"), `${visible.length} codes copied`)}
          >
            <ClipboardList size={17} /> Copy {visible.length === vouchers.length ? "all" : "shown"} codes
          </button>
          <button className="btn btn-primary" onClick={() => setShowGen(true)} disabled={votingStarted} title={votingStarted ? "Voting has started" : undefined}>
            <Plus size={18} /> Generate vouchers
          </button>
        </div>
      </div>

      {votingStarted && (
        <p className="rounded-2xl bg-white/70 p-3.5 text-sm text-muted">
          Voting has started, so vouchers can no longer be generated or edited. Unused vouchers can still be deleted.
        </p>
      )}

      {vouchers.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Ticket}
            title="No vouchers yet"
            hint="Each voter needs one voucher code. Generate up to 500 at a time and share them however you like."
            action={
              <button className="btn btn-primary" onClick={() => setShowGen(true)}>
                <Plus size={18} /> Generate vouchers
              </button>
            }
          />
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <Segmented
              label="Voucher status"
              mobileColumns={3}
              value={status}
              onChange={setStatus}
              options={[
                { value: "all", label: "All" },
                { value: "available", label: "Available" },
                { value: "used", label: "Used" },
              ]}
            />
            <div className="flex flex-1 flex-col gap-3 sm:flex-row">
              {groups.length > 0 && (
                <select className="input sm:w-56" aria-label="Filter by group" value={groupFilter} onChange={(e) => setGroupFilter(e.target.value)}>
                  <option value="">All groups</option>
                  <option value="none">No group</option>
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              )}
              <div className="relative flex-1">
                <Search size={18} className="absolute top-1/2 left-4 -translate-y-1/2 text-muted" aria-hidden="true" />
                <input className="input pl-11" placeholder="Find a code" aria-label="Find a voucher code" value={query} onChange={(e) => setQuery(e.target.value)} />
              </div>
            </div>
          </div>

          <div className="card overflow-hidden">
            {/* Desktop table */}
            <table className="hidden w-full text-sm md:table">
              <thead className="bg-page text-left text-xs font-semibold text-muted">
                <tr>
                  <th className="px-5 py-3.5">Code</th>
                  <th className="px-5 py-3.5">Group</th>
                  <th className="px-5 py-3.5">Voter name</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {visible.map((v) => (
                  <tr key={v.id} className="hover:bg-brand-tint/40">
                    <td className="px-5 py-3 font-mono text-[15px] font-medium tracking-wider text-brand">{v.code}</td>
                    <td className="px-5 py-3 text-muted">{v.group_name || "—"}</td>
                    <td className="px-5 py-3 text-muted">{v.voter_name || "—"}</td>
                    <td className="px-5 py-3">{statusChip(v)}</td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-1">
                        <button className="btn btn-ghost btn-icon h-9 w-9" aria-label={`Copy ${v.code}`} onClick={() => copy(v.code, "Code copied")}>
                          <Copy size={15} />
                        </button>
                        {!v.is_used && (
                          <button className="btn btn-ghost btn-icon h-9 w-9 text-danger-text" aria-label={`Delete ${v.code}`} onClick={() => remove(v)}>
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Mobile cards */}
            <ul className="divide-y divide-line md:hidden">
              {visible.map((v) => (
                <li key={v.id} className="flex items-center gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-mono font-medium tracking-wider text-brand">{v.code}</p>
                    <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                      {statusChip(v)} {v.group_name && <span>{v.group_name}</span>} {v.voter_name && <span>· {v.voter_name}</span>}
                    </p>
                  </div>
                  <button className="btn btn-ghost btn-icon" aria-label={`Copy ${v.code}`} onClick={() => copy(v.code, "Code copied")}>
                    <Copy size={16} />
                  </button>
                  {!v.is_used && (
                    <button className="btn btn-ghost btn-icon text-danger-text" aria-label={`Delete ${v.code}`} onClick={() => remove(v)}>
                      <Trash2 size={16} />
                    </button>
                  )}
                </li>
              ))}
            </ul>
            {visible.length === 0 && <p className="p-8 text-center text-sm text-muted">No vouchers match these filters.</p>}
          </div>
        </>
      )}

      <Modal
        open={showGen}
        onClose={() => setShowGen(false)}
        title="Generate vouchers"
        description="Codes are random and can only be used once."
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setShowGen(false)}>
              Cancel
            </button>
            <button type="submit" form="gen-vouchers" className="btn btn-primary" disabled={saving || form.count < 1 || form.count > 500}>
              {saving && <Spinner />} Generate {form.count || ""} vouchers
            </button>
          </>
        }
      >
        <form id="gen-vouchers" onSubmit={generate} className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="How many" htmlFor="v-count" hint="1 to 500 at a time.">
              <input
                id="v-count"
                type="number"
                min={1}
                max={500}
                className="input"
                value={form.count}
                onChange={(e) => setForm({ ...form, count: +e.target.value })}
                required
              />
            </Field>
            <Field label="Voter group" htmlFor="v-group" hint="Optional.">
              <select id="v-group" className="input" value={form.group_id} onChange={(e) => setForm({ ...form, group_id: e.target.value })}>
                <option value="">No group</option>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Prefix" htmlFor="v-prefix" hint="Optional, e.g. DIGI.">
              <input id="v-prefix" className="input uppercase" maxLength={10} value={form.prefix} onChange={(e) => setForm({ ...form, prefix: e.target.value })} />
            </Field>
            <Field label="Suffix" htmlFor="v-suffix" hint="Optional, e.g. 2026.">
              <input id="v-suffix" className="input uppercase" maxLength={10} value={form.suffix} onChange={(e) => setForm({ ...form, suffix: e.target.value })} />
            </Field>
          </div>
          <div className="rounded-2xl bg-page p-4 text-center">
            <p className="text-xs font-semibold text-muted">Codes will look like</p>
            <p className="mt-1 font-mono text-xl font-medium tracking-widest text-brand">{preview}</p>
          </div>
        </form>
      </Modal>
    </div>
  );
}
