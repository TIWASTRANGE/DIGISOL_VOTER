"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { Plus, Trash2, Users, Info } from "lucide-react";
import api, { apiError } from "@/lib/api";
import type { VoterGroup } from "@/lib/types";
import { EmptyState, Ring, Spinner, type ConfirmFn } from "@/components/ui";
import type { ElectionData } from "./page";

export function GroupsTab({ data, reload, confirm }: { data: ElectionData; reload: () => Promise<void>; confirm: ConfirmFn }) {
  const { election, groups } = data;
  const isDraft = election.status === "draft";
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  async function addGroup(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post(`/elections/${election.id}/groups`, { name });
      toast.success(`“${name}” added`);
      setName("");
      await reload();
    } catch (err) {
      toast.error(apiError(err, "Couldn't add the group."));
    } finally {
      setSaving(false);
    }
  }

  async function deleteGroup(g: VoterGroup) {
    const ok = await confirm({
      title: `Delete “${g.name}”?`,
      message: "Categories limited to this group open up to all voters, and its vouchers become ungrouped.",
      confirmLabel: "Delete group",
      tone: "danger",
    });
    if (!ok) return;
    try {
      await api.delete(`/elections/groups/${g.id}`);
      toast.success("Group deleted");
      reload();
    } catch (err) {
      toast.error(apiError(err, "Couldn't delete the group."));
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3 rounded-3xl bg-sky-tint/70 p-4 text-sm text-sky-text">
        <Info size={18} className="mt-0.5 shrink-0" />
        <p>
          Groups are optional. Use them to show a category only to some voters, such as a department award. Give each group its own
          vouchers on the Vouchers tab.
        </p>
      </div>

      {isDraft && (
        <form onSubmit={addGroup} className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:p-5">
          <label htmlFor="group-name" className="sr-only">
            Group name
          </label>
          <input
            id="group-name"
            className="input flex-1"
            placeholder="New group name, e.g. Technology Dept"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <button type="submit" className="btn btn-primary" disabled={saving || !name.trim()}>
            {saving ? <Spinner /> : <Plus size={18} />} Add group
          </button>
        </form>
      )}

      {groups.length === 0 ? (
        <div className="card">
          <EmptyState icon={Users} title="No voter groups" hint="Every voucher can vote in every category until you add groups." />
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map((g) => {
            const total = g.voucher_count ?? 0;
            const used = g.used_count ?? 0;
            const pct = total ? Math.round((used / total) * 100) : 0;
            return (
              <li key={g.id} className="card flex items-center gap-4 p-5">
                <Ring value={pct} size={60} label={`${pct}% of ${g.name} voted`}>
                  <span className="text-xs font-extrabold tabular-nums">{pct}%</span>
                </Ring>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-extrabold">{g.name}</p>
                  <p className="text-sm text-muted tabular-nums">
                    {used} of {total} vouchers used
                  </p>
                </div>
                {isDraft && (
                  <button onClick={() => deleteGroup(g)} className="btn btn-ghost btn-icon text-danger-text" aria-label={`Delete ${g.name}`}>
                    <Trash2 size={17} />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
