"use client";

import { useState, type ReactNode } from "react";
import toast from "react-hot-toast";
import { Check, Eye, Lock, Send, AlertCircle } from "lucide-react";
import api, { apiError } from "@/lib/api";
import type { BallotData, BallotPosition, SubmitResponse } from "@/lib/types";
import { Logo } from "@/components/brand";
import { Avatar, Modal, Spinner } from "@/components/ui";

export type StoredBallot = BallotData & { voter_name?: string | null };

/**
 * The voter ballot: pick nominees per category, review, submit.
 * In preview mode (admins) everything works except submitting. Render with a `key` to reset the picks.
 */
export function Ballot({
  ballot,
  preview = false,
  topBar,
  onSubmitted = () => {},
}: {
  ballot: StoredBallot;
  preview?: boolean;
  topBar?: ReactNode;
  onSubmitted?: (result: SubmitResponse) => void;
}) {
  const [selections, setSelections] = useState<Record<number, number[]>>({});
  const [missing, setMissing] = useState<Set<number>>(new Set());
  const [reviewing, setReviewing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const isDirect = ballot.election.voting_method === "direct";
  const allowSkip = ballot.election.allow_skip_positions;
  const picked = (id: number) => selections[id] ?? [];
  const done = ballot.positions.filter((p) => picked(p.id).length > 0).length;

  function toggle(pos: BallotPosition, pnId: number, checked: boolean) {
    const current = picked(pos.id);
    if (isDirect) {
      setSelections({ ...selections, [pos.id]: [pnId] });
    } else if (!checked) {
      setSelections({ ...selections, [pos.id]: current.filter((id) => id !== pnId) });
    } else if (current.length >= pos.max_votes) {
      toast.error(`You can pick up to ${pos.max_votes} in “${pos.title}”. Unselect one first.`, { id: `max-${pos.id}` });
      return;
    } else {
      setSelections({ ...selections, [pos.id]: [...current, pnId] });
    }
    if (missing.has(pos.id)) {
      const next = new Set(missing);
      next.delete(pos.id);
      setMissing(next);
    }
  }

  function review() {
    if (!allowSkip) {
      const gaps = ballot.positions.filter((p) => picked(p.id).length === 0).map((p) => p.id);
      if (gaps.length) {
        setMissing(new Set(gaps));
        document.getElementById(`position-${gaps[0]}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
        toast.error(gaps.length === 1 ? "One category still needs your vote." : `${gaps.length} categories still need your vote.`);
        return;
      }
    }
    setReviewing(true);
  }

  async function submit() {
    if (preview) return;
    setSubmitting(true);
    try {
      const votes = ballot.positions
        .filter((p) => picked(p.id).length > 0)
        .map((p) => ({ position_id: p.id, nominee_ids: picked(p.id) }));
      const { data } = await api.post<SubmitResponse>("/vote/submit", {
        voucher_id: ballot.voucher_id,
        voter_name: ballot.voter_name || null,
        votes,
      });
      onSubmitted(data);
    } catch (err) {
      toast.error(apiError(err, "Your ballot wasn't submitted. Try again."));
      setSubmitting(false);
      setReviewing(false);
    }
  }

  const pct = ballot.positions.length ? Math.round((done / ballot.positions.length) * 100) : 0;

  return (
    <div className="relative min-h-screen overflow-x-clip pb-32">
      <div className="wash" />
      {topBar}
      <header className="relative z-10 mx-auto flex w-full max-w-4xl items-center justify-between px-4 py-5 sm:px-6">
        <Logo />
        {preview ? (
          <span className="chip chip-brand">
            <Eye size={13} /> Preview
          </span>
        ) : (
          <span className="chip chip-muted">
            <Lock size={13} /> Secure ballot
          </span>
        )}
      </header>

      <main className="relative z-10 mx-auto w-full max-w-4xl space-y-6 px-4 sm:px-6">
        <section className="card relative overflow-hidden p-5 sm:p-8">
          <div className="absolute inset-x-0 top-0 h-1.5 bg-sky" aria-hidden="true" />
          <div className="flex flex-wrap gap-2">
            <span className="chip">{ballot.positions.length} {ballot.positions.length === 1 ? "category" : "categories"}</span>
            <span className="chip chip-brand">{isDirect ? "Pick one per category" : "Pick several per category"}</span>
            {allowSkip && <span className="chip chip-muted">Skipping allowed</span>}
          </div>
          <h1 className="mt-4 text-[1.75rem] leading-tight font-extrabold tracking-tight break-words sm:text-4xl">{ballot.election.title}</h1>
          {ballot.election.description && <p className="mt-2 max-w-2xl text-muted">{ballot.election.description}</p>}
          {ballot.voter_name && <p className="mt-4 text-sm text-muted">Voting as <span className="font-semibold text-ink">{ballot.voter_name}</span></p>}
        </section>

        {ballot.positions.map((pos, index) => {
          const sel = picked(pos.id);
          const isMissing = missing.has(pos.id);
          return (
            <section
              key={pos.id}
              id={`position-${pos.id}`}
              aria-labelledby={`pos-title-${pos.id}`}
              className={`card scroll-mt-6 p-4 sm:p-7 ${isMissing ? "ring-4 ring-danger-text/20" : ""}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <span
                    className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl text-sm font-extrabold ${
                      sel.length ? "bg-sky text-brand-ink" : "bg-brand-tint text-brand"
                    }`}
                    aria-hidden="true"
                  >
                    {sel.length ? <Check size={18} /> : index + 1}
                  </span>
                  <div>
                    <h2 id={`pos-title-${pos.id}`} className="text-lg font-extrabold tracking-tight break-words sm:text-xl">
                      {pos.title}
                    </h2>
                    {pos.description && <p className="mt-0.5 text-sm text-muted">{pos.description}</p>}
                  </div>
                </div>
                <span className={`chip ${sel.length ? "" : "chip-muted"}`}>
                  {isDirect ? (sel.length ? "Picked" : "Pick 1") : `${sel.length} of ${pos.max_votes} picked`}
                </span>
              </div>

              {isMissing && (
                <p className="mt-4 flex items-center gap-2 text-sm font-semibold text-danger-text" role="alert">
                  <AlertCircle size={16} /> Choose a nominee to continue.
                </p>
              )}

              <fieldset className="mt-5">
                <legend className="sr-only">{pos.title}</legend>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {pos.nominees.map((nom) => {
                    const checked = sel.includes(nom.position_nominee_id);
                    return (
                      <label
                        key={nom.position_nominee_id}
                        className="group relative flex min-h-[76px] min-w-0 cursor-pointer items-center gap-3 rounded-3xl border-2 border-line bg-white p-3 sm:gap-4 sm:p-3.5 sm:pr-4 transition hover:border-sky/50 has-[:checked]:border-sky has-[:checked]:bg-sky-tint/60 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-sky/30"
                      >
                        <input
                          type={isDirect ? "radio" : "checkbox"}
                          name={`position-${pos.id}`}
                          className="sr-only"
                          checked={checked}
                          onChange={(e) => toggle(pos, nom.position_nominee_id, e.target.checked)}
                        />
                        <Avatar name={nom.full_name} src={nom.photo_url} className="h-12 w-12 rounded-2xl text-sm sm:h-14 sm:w-14 sm:text-base" />
                        <span className="min-w-0 flex-1">
                          <span className="line-clamp-2 block text-[15px] leading-snug font-bold break-words sm:text-base">{nom.full_name}</span>
                          {(nom.division || nom.role) && (
                            <span className="mt-1.5 flex flex-wrap gap-1.5">
                              {nom.division && <span className="chip max-w-full px-2.5 py-1 whitespace-normal">{nom.division}</span>}
                              {nom.role && <span className="chip chip-brand max-w-full px-2.5 py-1 whitespace-normal">{nom.role}</span>}
                            </span>
                          )}
                        </span>
                        <span
                          aria-hidden="true"
                          className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border-[3px] transition sm:h-10 sm:w-10 ${
                            checked ? "border-sky bg-sky text-white" : "border-sky/40 text-transparent group-hover:text-sky/40"
                          }`}
                        >
                          <Check size={18} strokeWidth={3} className={checked ? "animate-pop" : ""} />
                        </span>
                        {checked && (
                          <span className="absolute -top-3 right-4 rounded-lg bg-sky px-2 py-0.5 text-[11px] font-bold text-brand-ink">Your pick</span>
                        )}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            </section>
          );
        })}
      </main>

      {/* Sticky submit bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(12px,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-4xl items-center gap-3 rounded-[24px] border border-white bg-white/90 p-2.5 pl-4 shadow-lift backdrop-blur sm:gap-4 sm:p-3 sm:pl-5">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold tabular-nums">
              {done} of {ballot.positions.length} categories done
            </p>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Ballot progress">
              <div className="h-full rounded-full bg-sky transition-all duration-500" style={{ width: `${pct}%` }} />
            </div>
          </div>
          <button onClick={review} className="btn btn-primary btn-lg shrink-0 px-5 sm:px-7">
            Review <span className="hidden sm:inline">&amp; submit</span>
          </button>
        </div>
      </div>

      <Modal
        open={reviewing}
        onClose={() => !submitting && setReviewing(false)}
        title="Review your ballot"
        description={preview ? "This is what voters confirm before submitting. Nothing is recorded in a preview." : "You can't change your vote after you submit."}
        width={560}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setReviewing(false)} disabled={submitting}>
              Change picks
            </button>
            <button type="button" className="btn btn-primary" onClick={submit} disabled={submitting || preview} autoFocus={!preview}>
              {submitting ? <Spinner /> : <Send size={17} />} {preview ? "Submit (disabled in preview)" : "Submit ballot"}
            </button>
          </>
        }
      >
        <ul className="space-y-2.5">
          {ballot.positions.map((p) => {
            const names = p.nominees.filter((n) => picked(p.id).includes(n.position_nominee_id));
            return (
              <li key={p.id} className="rounded-2xl bg-page p-4">
                <p className="text-xs font-semibold text-muted">{p.title}</p>
                {names.length ? (
                  <ul className="mt-2 space-y-2">
                    {names.map((n) => (
                      <li key={n.position_nominee_id} className="flex min-w-0 items-center gap-2.5 font-bold break-words">
                        <Avatar name={n.full_name} src={n.photo_url} className="h-8 w-8 rounded-lg text-[11px]" />
                        {n.full_name}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1 font-semibold text-muted">Skipped</p>
                )}
              </li>
            );
          })}
        </ul>
      </Modal>
    </div>
  );
}

