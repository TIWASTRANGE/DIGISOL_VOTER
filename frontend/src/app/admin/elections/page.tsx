"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Plus, Send, XCircle, Trash2, Vote, Radio, FilePen, CheckCircle2, Layers, ArrowUpRight, Ticket } from "lucide-react";
import api, { apiError } from "@/lib/api";
import type { Election } from "@/lib/types";
import { EmptyState, FieldRow, Modal, PageLoader, Ring, Segmented, Spinner, StatusBadge, useConfirm } from "@/components/ui";

type Filter = "all" | Election["status"];

const METHODS = [
  { value: "direct", title: "Direct election", text: "Voters pick one nominee per category." },
  { value: "multi_vote", title: "Multi-vote", text: "Voters pick several per category. Highest total wins." },
] as const;

export default function ElectionsPage() {
  const router = useRouter();
  const [elections, setElections] = useState<Election[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>("all");
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", voting_method: "direct" });
  const [confirm, confirmDialog] = useConfirm();

  async function load() {
    try {
      const { data } = await api.get<Election[]>("/elections");
      setElections(data);
    } catch (err) {
      toast.error(apiError(err, "Couldn't load elections."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- async fetch; state is set after the await
    load();
  }, []);

  const counts = useMemo(() => {
    const by = (s: Election["status"]) => elections.filter((e) => e.status === s).length;
    return {
      draft: by("draft"),
      published: by("published"),
      closed: by("closed"),
      ballots: elections.reduce((s, e) => s + (e.voted_count ?? 0), 0),
    };
  }, [elections]);

  const visible = filter === "all" ? elections : elections.filter((e) => e.status === filter);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const { data } = await api.post<Election>("/elections", form);
      toast.success("Election created");
      router.push(`/admin/elections/${data.id}`);
    } catch (err) {
      toast.error(apiError(err, "Couldn't create the election."));
      setCreating(false);
    }
  }

  async function act(e: Election, action: "publish" | "close" | "delete") {
    const copy = {
      publish: { title: `Publish "${e.title}"?`, message: "Voters can start using their vouchers. Categories and settings lock once published.", confirmLabel: "Publish", tone: "primary" as const },
      close: { title: `Close voting for "${e.title}"?`, message: "No more ballots will be accepted and sealed results are revealed. This can't be undone.", confirmLabel: "Close voting", tone: "danger" as const },
      delete: { title: `Delete "${e.title}"?`, message: "This draft and its categories, groups and vouchers will be removed permanently.", confirmLabel: "Delete", tone: "danger" as const },
    }[action];
    if (!(await confirm(copy))) return;
    try {
      if (action === "delete") await api.delete(`/elections/${e.id}`);
      else await api.post(`/elections/${e.id}/${action}`);
      toast.success({ publish: "Published", close: "Voting closed", delete: "Deleted" }[action]);
      load();
    } catch (err) {
      toast.error(apiError(err, "That didn't work. Try again."));
    }
  }

  const stats = [
    { label: "Live now", value: counts.published, Icon: Radio, tint: "bg-sky-tint text-sky-text" },
    { label: "Drafts", value: counts.draft, Icon: FilePen, tint: "bg-brand-tint text-brand" },
    { label: "Ballots cast", value: counts.ballots, Icon: CheckCircle2, tint: "bg-success-bg text-success-text" },
    { label: "Closed", value: counts.closed, Icon: Layers, tint: "bg-[#fff4d6] text-gold-text" },
  ];

  return (
    <div className="space-y-8">
      {confirmDialog}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Elections</h1>
          <p className="mt-1.5 text-muted">Set up a vote, publish it, then follow the results live.</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="btn btn-primary">
          <Plus size={18} /> New election
        </button>
      </div>

      <section aria-label="Overview" className="grid grid-cols-2 gap-3 lg:grid-cols-4 sm:gap-4">
        {stats.map(({ label, value, Icon, tint }) => (
          <div key={label} className="card flex items-center gap-4 p-4 sm:p-5">
            <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${tint}`}>
              <Icon size={22} />
            </span>
            <div>
              <p className="text-2xl font-extrabold tabular-nums sm:text-3xl">{loading ? "–" : value.toLocaleString()}</p>
              <p className="text-sm text-muted">{label}</p>
            </div>
          </div>
        ))}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label="Filter elections"
          mobileColumns={4}
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "All", count: elections.length },
            { value: "published", label: "Live", count: counts.published },
            { value: "draft", label: "Drafts", count: counts.draft },
            { value: "closed", label: "Closed", count: counts.closed },
          ]}
        />
      </div>

      {loading ? (
        <PageLoader label="Loading elections" />
      ) : visible.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Vote}
            title={filter === "all" ? "No elections yet" : "Nothing here"}
            hint={filter === "all" ? "Create your first election, add categories and nominees, then publish it." : "No elections match this filter."}
            action={
              filter === "all" && (
                <button onClick={() => setShowCreate(true)} className="btn btn-primary">
                  <Plus size={18} /> New election
                </button>
              )
            }
          />
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((e) => {
            const pct = e.voucher_count ? Math.round(((e.voted_count ?? 0) / e.voucher_count) * 100) : 0;
            return (
              <li key={e.id} className="card group flex flex-col p-6 transition hover:shadow-lift">
                <div className="flex items-center justify-between gap-2">
                  <StatusBadge status={e.status} />
                  <span className="chip chip-muted">{e.voting_method === "direct" ? "Direct" : "Multi-vote"}</span>
                </div>
                <Link
                  href={`/admin/elections/${e.id}`}
                  className="mt-4 flex items-start gap-2 rounded-lg focus-visible:ring-4 focus-visible:ring-sky/30 focus-visible:outline-none"
                >
                  <h2 className="line-clamp-2 flex-1 text-xl font-extrabold tracking-tight group-hover:text-brand">{e.title}</h2>
                  <ArrowUpRight size={20} className="mt-1 shrink-0 text-muted transition group-hover:text-brand" />
                </Link>
                <p className="mt-1.5 line-clamp-2 min-h-10 text-sm text-muted">{e.description || "No description"}</p>

                <div className="mt-5 flex items-center gap-4 rounded-2xl bg-page p-3.5">
                  <Ring value={pct} size={52} stroke={6} label={`${pct}% turnout`}>
                    <span className="text-xs font-extrabold tabular-nums">{pct}%</span>
                  </Ring>
                  <div className="min-w-0 text-sm">
                    <p className="font-bold tabular-nums">
                      {(e.voted_count ?? 0).toLocaleString()} of {(e.voucher_count ?? 0).toLocaleString()} voted
                    </p>
                    <p className="mt-0.5 flex items-center gap-3 text-muted">
                      <span className="inline-flex items-center gap-1">
                        <Layers size={14} /> {e.position_count ?? 0} {e.position_count === 1 ? "category" : "categories"}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Ticket size={14} /> {e.voucher_count ?? 0}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex items-center gap-2 border-t border-line pt-4">
                  <Link href={`/admin/elections/${e.id}`} className="btn btn-soft btn-sm">
                    Open
                  </Link>
                  {e.status !== "draft" && (
                    <Link href={`/admin/elections/${e.id}/results`} className="btn btn-sky btn-sm">
                      Results
                    </Link>
                  )}
                  <div className="ml-auto flex gap-1.5">
                    {e.status === "draft" && (
                      <>
                        <button onClick={() => act(e, "publish")} className="btn btn-success btn-sm">
                          <Send size={15} /> Publish
                        </button>
                        <button onClick={() => act(e, "delete")} className="btn btn-danger btn-sm w-9 px-0" aria-label={`Delete ${e.title}`}>
                          <Trash2 size={15} />
                        </button>
                      </>
                    )}
                    {e.status === "published" && (
                      <button onClick={() => act(e, "close")} className="btn btn-danger btn-sm">
                        <XCircle size={15} /> Close
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Modal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        title="Create an election"
        description="You can add categories, nominees and vouchers next."
        width={720}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setShowCreate(false)}>
              Cancel
            </button>
            <button type="submit" form="create-election" className="btn btn-primary" disabled={creating || !form.title.trim()}>
              {creating && <Spinner />} Create election
            </button>
          </>
        }
      >
        <form id="create-election" onSubmit={handleCreate} className="divide-y divide-line">
          <FieldRow label="Election name" required htmlFor="el-title" counter={`${form.title.length}/120`} hint="Keep it short, like “DIGISOL Awards 2026”.">
            <input
              id="el-title"
              className="input"
              maxLength={120}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Enter election name"
              autoFocus
              required
            />
          </FieldRow>
          <FieldRow label="Description" htmlFor="el-desc" counter={`${form.description.length}/300`} hint="Shown to voters at the top of the ballot (optional).">
            <textarea
              id="el-desc"
              className="input"
              rows={3}
              maxLength={300}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="What is this vote for?"
            />
          </FieldRow>
          <FieldRow label="Voting method" required>
            <div role="radiogroup" className="grid gap-3 sm:grid-cols-2">
              {METHODS.map((m) => (
                <label
                  key={m.value}
                  className="cursor-pointer rounded-2xl border-2 border-line p-4 transition hover:bg-page has-[:checked]:border-sky has-[:checked]:bg-sky-tint/50 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-sky/30"
                >
                  <input
                    type="radio"
                    name="method"
                    value={m.value}
                    checked={form.voting_method === m.value}
                    onChange={() => setForm({ ...form, voting_method: m.value })}
                    className="sr-only"
                  />
                  <span className="block font-bold">{m.title}</span>
                  <span className="mt-1 block text-sm text-muted">{m.text}</span>
                </label>
              ))}
            </div>
          </FieldRow>
        </form>
      </Modal>
    </div>
  );
}
