"use client";

import { Lock, Users } from "lucide-react";
import type { Turnout } from "@/lib/types";
import { Laurels } from "./brand";
import { Avatar, Ring } from "./ui";

export type RankedNominee = {
  full_name: string;
  vote_count: number;
  photo_url?: string | null;
  division?: string | null;
  role?: string | null;
};

export type PositionResult = {
  position: { id: number; title: string; description?: string | null };
  total_voters?: number;
  nominees: RankedNominee[];
};

const METAL = {
  1: { text: "text-gold-text", fill: "from-[#fde68a] to-gold", ring: "ring-gold", label: "1st place" },
  2: { text: "text-silver-text", fill: "from-[#e8edf4] to-silver", ring: "ring-silver", label: "2nd place" },
  3: { text: "text-bronze-text", fill: "from-[#fed7aa] to-bronze", ring: "ring-bronze", label: "3rd place" },
} as const;

/** Competition ranking: ties share a rank (1, 1, 3…). Input must be sorted by votes desc. */
function rank(nominees: RankedNominee[]) {
  return nominees.map((n) => ({ ...n, rank: 1 + nominees.filter((o) => o.vote_count > n.vote_count).length }));
}

export function RankMark({ rank, size = "md", onDark = false }: { rank: number; size?: "md" | "lg"; onDark?: boolean }) {
  const big = size === "lg";
  if (rank > 3) {
    return (
      <span className={`w-10 shrink-0 text-center font-extrabold tabular-nums sm:w-14 ${onDark ? "text-sky-light" : "text-muted"} ${big ? "text-4xl" : "text-xl sm:text-2xl"}`}>
        {rank}
      </span>
    );
  }
  const m = METAL[rank as 1 | 2 | 3];
  return (
    <span className={`relative flex w-10 shrink-0 items-center justify-center sm:w-14 ${big ? "h-14" : "h-9 sm:h-11"}`} aria-label={m.label}>
      <Laurels place={rank} className="absolute inset-0" />
      <span className={`relative font-extrabold tabular-nums ${m.text} ${big ? "text-3xl" : "text-lg sm:text-2xl"}`}>{rank}</span>
    </span>
  );
}

/** Gold/silver/bronze podium for the top three (2nd, 1st, 3rd left to right). */
export function Podium({ nominees, onDark = false }: { nominees: RankedNominee[]; onDark?: boolean }) {
  const ranked = rank(nominees).slice(0, 3);
  if (ranked.length === 0 || ranked[0].vote_count === 0) return null;
  const order = [ranked[1], ranked[0], ranked[2]].filter(Boolean);
  const heights: Record<number, string> = { 1: "h-36 sm:h-44", 2: "h-28 sm:h-32", 3: "h-20 sm:h-24" };

  return (
    <ol className="flex items-end justify-center gap-2 sm:gap-3" aria-label="Top three">
      {order.map((n, i) => {
        const place = Math.min(n.rank, 3) as 1 | 2 | 3;
        const m = METAL[place];
        return (
          <li key={`${n.full_name}-${i}`} className="flex w-[30%] max-w-40 flex-col items-center">
            <div className="relative mb-2">
              <Laurels place={place} className="absolute -inset-x-6 -top-1 h-16" />
              <Avatar
                name={n.full_name}
                src={n.photo_url}
                className={`relative h-14 w-14 rounded-full text-base ring-4 sm:h-16 sm:w-16 ${m.ring}`}
              />
            </div>
            <p className={`mb-2 line-clamp-2 text-center text-xs font-bold sm:text-sm ${onDark ? "text-white" : "text-ink"}`}>
              {n.full_name}
            </p>
            <div
              className={`animate-rise relative flex w-full items-end justify-center rounded-t-3xl bg-gradient-to-b pb-2 ${m.fill} ${heights[place]}`}
              style={{ animationDelay: `${i * 120}ms` }}
            >
              <span className="text-4xl font-extrabold text-white drop-shadow-sm sm:text-5xl" aria-hidden="true">
                {n.rank}
              </span>
              <span className="sr-only">
                {m.label}, {n.vote_count} votes
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** Ranked list: laurel rank · avatar · name/chips · % ring · votes. */
export function RankedList({ nominees, onDark = false }: { nominees: RankedNominee[]; onDark?: boolean }) {
  const total = nominees.reduce((s, n) => s + n.vote_count, 0);
  const ranked = rank(nominees);
  return (
    <ol className="space-y-3">
      {ranked.map((n, i) => {
        const pct = total ? Math.round((n.vote_count / total) * 100) : 0;
        const leader = n.rank === 1 && n.vote_count > 0;
        return (
          <li key={`${n.full_name}-${i}`} className="flex items-center gap-1.5 sm:gap-4">
            <RankMark rank={n.rank} onDark={onDark} />
            <div
              className={`flex min-w-0 flex-1 items-center gap-2.5 rounded-3xl border p-2.5 sm:gap-4 sm:p-4 ${
                onDark ? "border-white/10 bg-white/5" : "border-line bg-white"
              } ${leader && !onDark ? "border-sky/40 bg-sky-tint/40" : ""}`}
            >
              <Avatar name={n.full_name} src={n.photo_url} className="h-11 w-11 rounded-2xl text-xs sm:h-14 sm:w-14 sm:text-sm" />
              <div className="min-w-0 flex-1">
                <p className={`line-clamp-2 leading-snug font-bold break-words sm:text-lg ${onDark ? "text-white" : ""}`}>{n.full_name}</p>
                {(n.division || n.role) && (
                  <>
                    {/* Phones: one quiet line; wider screens: chips. */}
                    <p className={`mt-0.5 truncate text-xs sm:hidden ${onDark ? "text-sky-light" : "text-muted"}`}>
                      {[n.role, n.division].filter(Boolean).join(" · ")}
                    </p>
                    <div className="mt-1.5 hidden flex-wrap gap-1.5 sm:flex">
                      {n.division && <span className="chip">{n.division}</span>}
                      {n.role && <span className="chip chip-brand">{n.role}</span>}
                    </div>
                  </>
                )}
              </div>
              <div className="flex shrink-0 flex-col items-center gap-1">
                <Ring
                  value={pct}
                  size={52}
                  label={`${n.vote_count} votes, ${pct}%`}
                  color={leader ? "var(--sky)" : "var(--brand)"}
                  track={onDark ? "rgb(255 255 255 / .12)" : "var(--line)"}
                >
                  <span className={`text-sm font-extrabold tabular-nums ${onDark ? "text-white" : "text-ink"}`}>{pct}%</span>
                </Ring>
                <span className={`text-xs font-semibold whitespace-nowrap tabular-nums ${onDark ? "text-sky-light" : "text-muted"}`}>
                  {n.vote_count.toLocaleString()} {n.vote_count === 1 ? "vote" : "votes"}
                </span>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** One category: heading, podium, full ranking. */
export function PositionResults({ result, onDark = false }: { result: PositionResult; onDark?: boolean }) {
  const total = result.nominees.reduce((s, n) => s + n.vote_count, 0);
  return (
    <section aria-labelledby={`pos-${result.position.id}`} className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id={`pos-${result.position.id}`} className={`text-2xl font-extrabold tracking-tight ${onDark ? "text-white" : ""}`}>
            {result.position.title}
          </h2>
          {result.position.description && (
            <p className={`mt-1 text-sm ${onDark ? "text-sky-light" : "text-muted"}`}>{result.position.description}</p>
          )}
        </div>
        <span className={`chip ${onDark ? "bg-white/10 text-white" : "chip-brand"}`}>
          <Users size={13} />
          {result.total_voters !== undefined ? `${result.total_voters} voters · ` : ""}
          {total} {total === 1 ? "vote" : "votes"}
        </span>
      </div>
      {total > 0 ? <Podium nominees={result.nominees} onDark={onDark} /> : null}
      {result.nominees.length > 0 ? (
        <RankedList nominees={result.nominees} onDark={onDark} />
      ) : (
        <p className="text-sm text-muted">No nominees in this category.</p>
      )}
    </section>
  );
}

/** Turnout: ring + numbers. */
export function TurnoutCard({ turnout, onDark = false }: { turnout: Turnout; onDark?: boolean }) {
  const pct = turnout.total ? Math.round((turnout.used / turnout.total) * 100) : 0;
  return (
    <div className={`flex items-center gap-5 ${onDark ? "text-white" : ""}`}>
      <Ring
        value={pct}
        size={96}
        stroke={10}
        label={`Turnout ${pct}%`}
        track={onDark ? "rgb(255 255 255 / .15)" : "var(--line)"}
      >
        <span className="text-xl font-extrabold tabular-nums">{pct}%</span>
      </Ring>
      <div>
        <p className={`text-sm font-semibold ${onDark ? "text-sky-light" : "text-muted"}`}>Turnout</p>
        <p className="text-3xl font-extrabold tracking-tight tabular-nums" aria-live="polite">
          {turnout.used.toLocaleString()}
          <span className={`text-lg font-bold ${onDark ? "text-sky-light" : "text-muted"}`}> / {turnout.total.toLocaleString()} voted</span>
        </p>
      </div>
    </div>
  );
}

export function SealedNotice({ closesAt, onDark = false }: { closesAt?: string | null; onDark?: boolean }) {
  return (
    <div
      className={`flex items-start gap-4 rounded-3xl p-5 ${
        onDark ? "bg-white/10 text-white" : "border border-[#fde68a] bg-warning-bg text-warning-text"
      }`}
    >
      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${onDark ? "bg-white/15" : "bg-white"}`}>
        <Lock size={20} />
      </span>
      <div>
        <p className="font-bold">Results are sealed until voting closes</p>
        <p className="mt-0.5 text-sm opacity-90">
          {closesAt ? `Voting is scheduled to close ${new Date(closesAt).toLocaleString()}.` : "They'll appear here as soon as the election is closed."}
          {" "}Turnout keeps updating in the meantime.
        </p>
      </div>
    </div>
  );
}
