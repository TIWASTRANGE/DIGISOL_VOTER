"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Check, Lock, Radio } from "lucide-react";
import type { SubmitResponse } from "@/lib/types";
import { Logo } from "@/components/brand";
import { Ballot, type StoredBallot } from "@/components/Ballot";
import { PositionResults } from "@/components/ResultsList";

// The ballot is handed over from /vote via sessionStorage.
const noopSubscribe = () => () => {};
const readBallot = () => sessionStorage.getItem("ballot");

export default function BallotPage() {
  const router = useRouter();
  const raw = useSyncExternalStore(noopSubscribe, readBallot, () => null);
  const ballot = useMemo<StoredBallot | null>(() => (raw ? JSON.parse(raw) : null), [raw]);
  const [submitted, setSubmitted] = useState<SubmitResponse | null>(null);

  // Check storage directly: during hydration `raw` is still the server value (null).
  useEffect(() => {
    if (!readBallot() && !submitted) router.replace("/vote");
  }, [raw, submitted, router]);

  if (submitted) return <Submitted result={submitted} />;
  if (!ballot) return null;

  return (
    <Ballot
      ballot={ballot}
      onSubmitted={(data) => {
        setSubmitted(data);
        sessionStorage.removeItem("ballot");
      }}
    />
  );
}

function Submitted({ result }: { result: SubmitResponse }) {
  return (
    <div className="relative min-h-screen pb-16">
      <div className="wash" style={{ height: 560 }} />
      <header className="relative z-10 mx-auto flex w-full max-w-4xl items-center px-4 py-5 sm:px-6">
        <Logo />
      </header>
      <main className="relative z-10 mx-auto w-full max-w-4xl space-y-6 px-4 sm:px-6">
        <section className="card mx-auto max-w-lg p-8 text-center sm:p-10">
          {/* Ballot illustration */}
          <div aria-hidden="true" className="relative mx-auto mb-6 grid h-40 w-40 place-items-center rounded-full bg-sky-tint">
            <div className="w-28 space-y-2">
              {[1, 0.8, 0.6].map((o, i) => (
                <div key={i} className="animate-pop flex items-center gap-2 rounded-xl bg-white p-2 shadow-soft" style={{ opacity: o, animationDelay: `${i * 120}ms` }}>
                  <div className="flex-1 space-y-1">
                    <div className="h-1.5 w-full rounded bg-line" />
                    <div className="h-1.5 w-2/3 rounded bg-sky/40" />
                  </div>
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-sky text-white">
                    <Check size={12} strokeWidth={3} />
                  </span>
                </div>
              ))}
            </div>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight">You voted!</h1>
          <p className="mt-2 text-muted">Thanks for taking part. Your ballot is in and your code is now used.</p>

          {result.results_sealed && (
            <p className="mt-5 flex items-center justify-center gap-2 rounded-2xl bg-warning-bg p-3.5 text-sm font-medium text-warning-text">
              <Lock size={16} /> Results will be revealed when voting closes.
            </p>
          )}

          <div className="mt-7 flex flex-col gap-2">
            {result.live_monitor && (
              <Link href={`/results/${result.election_id}`} className="btn btn-primary btn-lg">
                <Radio size={18} /> Watch live results
              </Link>
            )}
            <Link href="/" className="btn btn-ghost btn-lg">
              Back to home
            </Link>
          </div>
        </section>

        {result.results && result.results.length > 0 && (
          <section aria-label="Current results" className="space-y-4">
            <h2 className="text-center text-xl font-extrabold">Current results</h2>
            {result.results.map((r) => (
              <div key={r.position.id} className="card p-5 sm:p-8">
                <PositionResults result={r} />
              </div>
            ))}
          </section>
        )}
      </main>
    </div>
  );
}
