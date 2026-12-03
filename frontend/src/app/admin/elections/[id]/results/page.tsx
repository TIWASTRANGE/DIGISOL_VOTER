"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import { ArrowLeft, ExternalLink, Search, ShieldCheck, BarChart3 } from "lucide-react";
import api, { apiError } from "@/lib/api";
import { usePolling } from "@/lib/usePolling";
import type { AdminResults } from "@/lib/types";
import { PositionResults, SealedNotice, TurnoutCard } from "@/components/ResultsList";
import { EmptyState, LiveDot, PageLoader, StatusBadge } from "@/components/ui";

export default function ResultsPage() {
  const params = useParams();
  const id = params.id as string;
  const [data, setData] = useState<AdminResults | null>(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<number | null>(null);
  const [query, setQuery] = useState("");

  async function load() {
    try {
      const res = await api.get<AdminResults>(`/elections/${id}/results`);
      setData(res.data);
    } catch (err) {
      toast.error(apiError(err, "Couldn't load results."), { id: "results-error" });
    } finally {
      setLoading(false);
    }
  }

  // Refresh while voting is open; closed results no longer change.
  const live = data?.election.status === "published";
  usePolling(load, 10000, live);

  if (loading) return <PageLoader label="Loading results" />;
  if (!data) {
    return (
      <div className="card">
        <EmptyState icon={BarChart3} title="Results unavailable" action={<Link href={`/admin/elections/${id}`} className="btn btn-primary">Back to election</Link>} />
      </div>
    );
  }

  const { election, sealed, turnout, results, audit } = data;
  const current = results.find((r) => r.position.id === selected) ?? results[0];
  const q = query.trim().toLowerCase();
  const auditRows = q
    ? audit.filter((a) => [a.code, a.voter_name, a.group_name].some((v) => v?.toLowerCase().includes(q)))
    : audit;

  return (
    <div className="space-y-6">
      <Link href={`/admin/elections/${id}`} className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft size={16} /> Back to election
      </Link>

      <section className="card relative overflow-hidden p-6 sm:p-8">
        <div className="absolute inset-x-0 top-0 h-1.5 bg-sky" aria-hidden="true" />
        <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={election.status} />
              {live && (
                <span className="chip chip-muted">
                  <LiveDot label="Refreshes every 10s" />
                </span>
              )}
              {election.status === "closed" && <span className="chip bg-[#fff4d6] text-gold-text">Final results</span>}
            </div>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">{election.title}</h1>
            <p className="mt-1.5 text-muted">Results and who has voted.</p>
            {election.live_election_monitor && (
              <a href={`/results/${id}`} target="_blank" rel="noreferrer" className="btn btn-sky mt-5">
                <ExternalLink size={17} /> Open public monitor
              </a>
            )}
          </div>
          <div className="rounded-3xl bg-page p-5">
            <TurnoutCard turnout={turnout} />
          </div>
        </div>
      </section>

      {sealed ? (
        <SealedNotice closesAt={election.end_date} />
      ) : results.length === 0 ? (
        <div className="card">
          <EmptyState icon={BarChart3} title="No categories" hint="This election has no categories to show results for." />
        </div>
      ) : (
        <section className="card p-5 sm:p-8">
          {results.length > 1 && (
            <div role="tablist" aria-label="Category" className="-mx-1 mb-8 flex gap-2 overflow-x-auto px-1 pb-1">
              {results.map((r) => {
                const active = r.position.id === current.position.id;
                return (
                  <button
                    key={r.position.id}
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelected(r.position.id)}
                    className={`shrink-0 cursor-pointer rounded-2xl px-4 py-2.5 text-sm font-semibold transition focus-visible:ring-4 focus-visible:ring-sky/30 focus-visible:outline-none ${
                      active ? "bg-brand text-white" : "bg-page text-muted hover:text-ink"
                    }`}
                  >
                    {r.position.title}
                  </button>
                );
              })}
            </div>
          )}
          <PositionResults result={current} />
        </section>
      )}

      <section className="card overflow-hidden" aria-labelledby="audit-heading">
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand-tint text-brand">
            <ShieldCheck size={20} />
          </span>
          <div className="flex-1">
            <h2 id="audit-heading" className="text-lg font-extrabold">
              Audit trail
            </h2>
            <p className="text-sm text-muted">{audit.length} ballots submitted. Shows who voted, never how they voted.</p>
          </div>
          {audit.length > 0 && (
            <div className="relative sm:w-64">
              <Search size={18} className="absolute top-1/2 left-4 -translate-y-1/2 text-muted" aria-hidden="true" />
              <input className="input pl-11" placeholder="Search" aria-label="Search the audit trail" value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
          )}
        </div>
        {audit.length === 0 ? (
          <p className="border-t border-line p-8 text-center text-sm text-muted">No ballots submitted yet.</p>
        ) : (
          <div className="border-t border-line">
            {/* Phones: stacked cards */}
            <ul className="divide-y divide-line md:hidden">
              {auditRows.map((a) => (
                <li key={a.voucher_id} className="px-5 py-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-sm font-medium tracking-wider text-brand">{a.code}</span>
                    {a.group_name && <span className="chip chip-muted shrink-0">{a.group_name}</span>}
                  </div>
                  <p className="mt-1 flex flex-wrap gap-x-2 text-xs text-muted">
                    {a.voter_name && <span className="font-semibold text-ink">{a.voter_name}</span>}
                    <span>{new Date(a.submitted_at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</span>
                  </p>
                </li>
              ))}
            </ul>
            {/* Tablet and up: table */}
            <table className="hidden w-full text-sm md:table">
              <thead className="bg-page text-left text-xs font-semibold text-muted">
                <tr>
                  <th className="px-5 py-3.5">Voucher</th>
                  <th className="px-5 py-3.5">Group</th>
                  <th className="px-5 py-3.5">Voter name</th>
                  <th className="px-5 py-3.5">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {auditRows.map((a) => (
                  <tr key={a.voucher_id} className="hover:bg-brand-tint/40">
                    <td className="px-5 py-3 font-mono font-medium tracking-wider whitespace-nowrap text-brand">{a.code}</td>
                    <td className="px-5 py-3 text-muted">{a.group_name || "—"}</td>
                    <td className="px-5 py-3">{a.voter_name || <span className="text-muted">—</span>}</td>
                    <td className="px-5 py-3 whitespace-nowrap text-muted">
                      {new Date(a.submitted_at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {auditRows.length === 0 && <p className="p-6 text-center text-sm text-muted">Nothing matches “{query}”.</p>}
          </div>
        )}
      </section>
    </div>
  );
}
