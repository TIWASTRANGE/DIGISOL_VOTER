"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { Radio, Trophy } from "lucide-react";
import api from "@/lib/api";
import { usePolling } from "@/lib/usePolling";
import type { LiveResults } from "@/lib/types";
import { Logo } from "@/components/brand";
import { PositionResults, SealedNotice, TurnoutCard } from "@/components/ResultsList";
import { Spinner } from "@/components/ui";

/** Public live monitor: built for a projector in a dim room, readable on phones too. */
export default function LiveMonitorPage() {
  const params = useParams();
  const id = params.id as string;
  const [data, setData] = useState<LiveResults | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  async function load() {
    try {
      const res = await api.get<LiveResults>(`/elections/${id}/results/public`);
      setData(res.data);
      setError(null);
      setUpdatedAt(new Date());
    } catch (err: unknown) {
      const e = err as { response?: { status?: number; data?: { error?: string } } };
      // Keep showing the last good data on transient network errors.
      if (e.response?.status === 404) setError(e.response.data?.error || "Live results aren't available for this election.");
    }
  }

  const closed = data?.election.status === "closed";
  usePolling(load, 5000, !closed && !error);

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-brand-ink via-brand-dark to-brand text-white">
      <div className="absolute inset-x-0 top-0 h-1.5 bg-sky" aria-hidden="true" />
      <div className="pointer-events-none absolute -top-40 -right-40 h-[36rem] w-[36rem] rounded-full bg-sky/20 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-48 -left-40 h-[32rem] w-[32rem] rounded-full bg-brand/60 blur-3xl" aria-hidden="true" />

      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5 sm:px-8">
        <Logo onDark />
        {data && (
          <span className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-sm" aria-live="polite">
            {closed ? (
              <>
                <Trophy size={16} className="text-gold" /> Final results
              </>
            ) : (
              <>
                <Radio size={16} className="animate-pulse text-sky" />
                <span className="font-semibold">Live</span>
                {updatedAt && <span className="hidden text-sky-light sm:inline">· updated {updatedAt.toLocaleTimeString()}</span>}
              </>
            )}
          </span>
        )}
      </header>

      <main className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-16 sm:px-8">
        {error ? (
          <div className="grid min-h-[60vh] place-items-center text-center">
            <div>
              <p className="text-2xl font-extrabold">Nothing to show here</p>
              <p className="mt-2 text-sky-light">{error}</p>
            </div>
          </div>
        ) : !data ? (
          <div className="grid min-h-[60vh] place-items-center text-sky-light" role="status">
            <span className="flex items-center gap-3">
              <Spinner className="h-5 w-5" /> Loading live results…
            </span>
          </div>
        ) : (
          <div className="space-y-8">
            <section className="grid gap-8 py-6 lg:grid-cols-[1fr_auto] lg:items-end">
              <div>
                <h1 className="text-4xl leading-tight font-extrabold tracking-tight sm:text-6xl">{data.election.title}</h1>
                {data.election.description && <p className="mt-3 max-w-2xl text-lg text-sky-light">{data.election.description}</p>}
              </div>
              <div className="rounded-[28px] bg-white/10 p-5 backdrop-blur">
                <TurnoutCard turnout={data.turnout} onDark />
              </div>
            </section>

            {data.sealed ? (
              <SealedNotice closesAt={data.election.end_date} onDark />
            ) : (
              <div className="grid gap-6 xl:grid-cols-2">
                {data.results.map((r) => (
                  <div key={r.position.id} className="rounded-[32px] border border-white/10 bg-white/[0.06] p-5 backdrop-blur sm:p-8">
                    <PositionResults result={r} onDark />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
