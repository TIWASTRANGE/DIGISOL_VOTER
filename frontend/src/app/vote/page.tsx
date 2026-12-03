"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Ticket, CheckCircle2, AlertCircle, ArrowRight } from "lucide-react";
import api, { apiError } from "@/lib/api";
import type { BallotData } from "@/lib/types";
import { Bubbles, Logo } from "@/components/brand";
import { Spinner } from "@/components/ui";

const ERROR_HELP: Record<string, string> = {
  "Invalid voucher code": "Check the code for typos and try again.",
  "This voucher has already been used": "Each code works once. Ask the organiser if you haven't voted yet.",
  "Voting has not started yet": "Come back when voting opens.",
};

export default function VotePage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [voterName, setVoterName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ballot, setBallot] = useState<BallotData | null>(null); // set when a name is still needed

  function start(data: BallotData, name: string | null) {
    sessionStorage.setItem("ballot", JSON.stringify({ ...data, voter_name: name }));
    router.push("/vote/ballot");
  }

  async function handleValidate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.post<BallotData>("/vote/validate", { code: code.trim() });
      if (data.election.require_voter_name) {
        setBallot(data);
        setLoading(false);
      } else {
        start(data, null);
      }
    } catch (err) {
      setError(apiError(err, "We couldn't check that code. Try again."));
      setLoading(false);
    }
  }

  function handleProceed(e: React.FormEvent) {
    e.preventDefault();
    if (ballot && voterName.trim()) start(ballot, voterName.trim());
  }

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden">
      <div className="wash" style={{ height: 520 }} />
      <Bubbles />
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center px-4 py-5 sm:px-6">
        <Link href="/" className="rounded-xl focus-visible:ring-4 focus-visible:ring-sky/30 focus-visible:outline-none">
          <Logo />
        </Link>
      </header>

      <main className="relative z-10 flex flex-1 items-start justify-center px-4 pt-4 pb-16 sm:items-center sm:pt-0">
        <div className="card relative w-full max-w-md overflow-hidden p-6 sm:p-9">
          <div className="absolute inset-x-0 top-0 h-1.5 bg-sky" aria-hidden="true" />
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-sky-tint text-sky-text">
            <Ticket size={30} />
          </span>
          <h1 className="mt-5 text-center text-3xl font-extrabold tracking-tight">Cast your vote</h1>
          <p className="mt-2 text-center text-muted">Enter the voucher code you were given.</p>

          {!ballot ? (
            <form onSubmit={handleValidate} className="mt-8 space-y-4" noValidate>
              <label htmlFor="code" className="sr-only">
                Voucher code
              </label>
              <input
                id="code"
                placeholder="ABCD-EFGH"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.toUpperCase());
                  setError(null);
                }}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                aria-invalid={!!error}
                aria-describedby={error ? "code-error" : "code-help"}
                className={`input h-16 text-center font-mono text-2xl font-medium tracking-[0.2em] text-brand placeholder:tracking-[0.2em] ${error ? "input-invalid" : ""}`}
                autoFocus
              />
              {error ? (
                <div id="code-error" role="alert" className="flex items-start gap-2.5 rounded-2xl bg-danger-bg p-3.5 text-sm text-danger-text">
                  <AlertCircle size={18} className="mt-0.5 shrink-0" />
                  <span>
                    <span className="font-bold">{error}.</span> {ERROR_HELP[error] ?? ""}
                  </span>
                </div>
              ) : (
                <p id="code-help" className="text-center text-xs text-muted">
                  Each code can only be used once.
                </p>
              )}
              <button type="submit" disabled={loading || code.trim().length < 4} className="btn btn-primary btn-lg w-full">
                {loading ? (
                  <>
                    <Spinner /> Checking…
                  </>
                ) : (
                  <>
                    Continue <ArrowRight size={18} />
                  </>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleProceed} className="mt-8 space-y-4">
              <p className="flex items-center justify-center gap-2 rounded-2xl bg-success-bg p-3 font-mono font-medium tracking-wider text-success-text">
                <CheckCircle2 size={18} /> {code}
              </p>
              <div className="space-y-1.5">
                <label htmlFor="name" className="text-sm font-bold">
                  Your full name
                </label>
                <input id="name" className="input h-14" value={voterName} onChange={(e) => setVoterName(e.target.value)} autoComplete="name" autoFocus required />
                <p className="text-xs text-muted">This election asks for your name. It&apos;s recorded with your ballot.</p>
              </div>
              <button type="submit" disabled={!voterName.trim()} className="btn btn-primary btn-lg w-full">
                Go to ballot <ArrowRight size={18} />
              </button>
              <button
                type="button"
                className="w-full cursor-pointer text-center text-sm font-semibold text-muted hover:text-ink"
                onClick={() => {
                  setBallot(null);
                  setCode("");
                }}
              >
                Use a different code
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
