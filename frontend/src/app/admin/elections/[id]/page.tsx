"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import { ArrowLeft, Send, XCircle, Trash2, Settings, Users, BarChart3, Ticket, Layers, Radio, CalendarClock, Eye } from "lucide-react";
import api, { apiError } from "@/lib/api";
import type { Election, Position, Nominee, VoterGroup, Voucher } from "@/lib/types";
import { PageLoader, Segmented, StatusBadge, useConfirm, EmptyState } from "@/components/ui";
import { TurnoutCard } from "@/components/ResultsList";
import { PositionsTab } from "./PositionsTab";
import { GroupsTab } from "./GroupsTab";
import { VouchersTab } from "./VouchersTab";
import { SettingsTab } from "./SettingsTab";

type Tab = "positions" | "groups" | "vouchers" | "settings";

export type ElectionData = {
  election: Election;
  positions: Position[];
  groups: VoterGroup[];
  vouchers: Voucher[];
  pool: Nominee[];
};

function formatWindow(e: Election) {
  const f = (d: string) => new Date(d).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  if (e.start_date && e.end_date) return `${f(e.start_date)} – ${f(e.end_date)}`;
  if (e.start_date) return `Opens ${f(e.start_date)}`;
  if (e.end_date) return `Closes ${f(e.end_date)}`;
  return "No voting window set";
}

export default function ElectionDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const [data, setData] = useState<ElectionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("positions");
  const [confirm, confirmDialog] = useConfirm();

  const load = useCallback(async () => {
    try {
      const [el, pos, grp, vou, pool] = await Promise.all([
        api.get<Election>(`/elections/${id}`),
        api.get<Position[]>(`/elections/${id}/positions`),
        api.get<VoterGroup[]>(`/elections/${id}/groups`),
        api.get<Voucher[]>(`/elections/${id}/vouchers`),
        api.get<Nominee[]>("/nominees"),
      ]);
      setData({ election: el.data, positions: pos.data, groups: grp.data, vouchers: vou.data, pool: pool.data });
    } catch (err) {
      toast.error(apiError(err, "Couldn't load this election."));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- async fetch; state is set after the await
    load();
  }, [load]);

  if (loading) return <PageLoader label="Loading election" />;
  if (!data) {
    return (
      <div className="card">
        <EmptyState icon={Layers} title="Election not found" hint="It may have been deleted." action={<Link href="/admin/elections" className="btn btn-primary">All elections</Link>} />
      </div>
    );
  }

  const { election, positions, groups, vouchers } = data;
  const isDraft = election.status === "draft";
  const turnout = election.voucher_stats ?? { total: vouchers.length, used: vouchers.filter((v) => v.is_used).length };
  const nomineeCount = positions.reduce((s, p) => s + (p.nominees?.length ?? 0), 0);

  async function act(action: "publish" | "close" | "delete") {
    const copy = {
      publish: { title: "Publish this election?", message: "Voters can start using their vouchers. Categories, groups and settings lock once published.", confirmLabel: "Publish", tone: "primary" as const },
      close: { title: "Close voting now?", message: "No more ballots will be accepted and sealed results are revealed. This can't be undone.", confirmLabel: "Close voting", tone: "danger" as const },
      delete: { title: "Delete this draft?", message: "Its categories, groups and vouchers will be removed permanently.", confirmLabel: "Delete", tone: "danger" as const },
    }[action];
    if (!(await confirm(copy))) return;
    try {
      if (action === "delete") {
        await api.delete(`/elections/${id}`);
        toast.success("Deleted");
        router.push("/admin/elections");
        return;
      }
      await api.post(`/elections/${id}/${action}`);
      toast.success(action === "publish" ? "Published, voting is live" : "Voting closed");
      load();
    } catch (err) {
      toast.error(apiError(err, "That didn't work. Try again."));
    }
  }

  async function copyLiveLink() {
    const url = `${window.location.origin}/results/${id}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Live results link copied");
    } catch {
      toast(url, { duration: 8000 });
    }
  }

  return (
    <div className="space-y-6">
      {confirmDialog}

      <Link href="/admin/elections" className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft size={16} /> All elections
      </Link>

      {/* Hero */}
      <section className="card relative overflow-hidden p-6 sm:p-8">
        <div className="absolute inset-x-0 top-0 h-1.5 bg-sky" aria-hidden="true" />
        <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={election.status} />
              <span className="chip chip-brand">{election.voting_method === "direct" ? "Direct election" : "Multi-vote"}</span>
              {election.seal_results && <span className="chip chip-muted">Results sealed until close</span>}
            </div>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight break-words sm:text-4xl">{election.title}</h1>
            {election.description && <p className="mt-2 max-w-2xl text-muted">{election.description}</p>}
            <p className="mt-4 flex items-center gap-2 text-sm text-muted">
              <CalendarClock size={16} /> {formatWindow(election)}
            </p>

            <div className="mt-6 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap [&>*:first-child]:col-span-2">
              {isDraft && (
                <button onClick={() => act("publish")} className="btn btn-primary">
                  <Send size={17} /> Publish election
                </button>
              )}
              {election.status === "published" && (
                <button onClick={() => act("close")} className="btn btn-danger">
                  <XCircle size={17} /> Close voting
                </button>
              )}
              <Link href={`/admin/elections/${id}/preview`} className="btn btn-ghost">
                <Eye size={17} /> Preview ballot
              </Link>
              {!isDraft && (
                <Link href={`/admin/elections/${id}/results`} className="btn btn-soft">
                  <BarChart3 size={17} /> View results
                </Link>
              )}
              {election.live_election_monitor && !isDraft && (
                <button onClick={copyLiveLink} className="btn btn-sky">
                  <Radio size={17} /> Copy live link
                </button>
              )}
              {isDraft && (
                <button onClick={() => act("delete")} className="btn btn-ghost text-danger-text" aria-label="Delete election">
                  <Trash2 size={17} /> <span className="sm:hidden lg:inline">Delete</span>
                </button>
              )}
            </div>
          </div>

          <div className="rounded-3xl bg-page p-5 lg:min-w-[300px]">
            <TurnoutCard turnout={turnout} />
            <dl className="mt-5 grid grid-cols-3 gap-2 text-center">
              {[
                ["Categories", positions.length],
                ["Nominees", nomineeCount],
                ["Groups", groups.length],
              ].map(([k, v]) => (
                <div key={k} className="rounded-2xl bg-white p-2.5">
                  <dd className="text-xl font-extrabold tabular-nums">{v}</dd>
                  <dt className="text-xs text-muted">{k}</dt>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <Segmented
        label="Election sections"
        mobileColumns={2}
        value={tab}
        onChange={setTab}
        options={[
          { value: "positions", label: "Categories", icon: Layers, count: positions.length },
          { value: "groups", label: "Voter groups", icon: Users, count: groups.length },
          { value: "vouchers", label: "Vouchers", icon: Ticket, count: vouchers.length },
          { value: "settings", label: "Settings", icon: Settings },
        ]}
      />

      <div role="tabpanel">
        {tab === "positions" && <PositionsTab data={data} reload={load} confirm={confirm} />}
        {tab === "groups" && <GroupsTab data={data} reload={load} confirm={confirm} />}
        {tab === "vouchers" && <VouchersTab data={data} reload={load} confirm={confirm} />}
        {tab === "settings" && <SettingsTab data={data} reload={load} />}
      </div>
    </div>
  );
}
