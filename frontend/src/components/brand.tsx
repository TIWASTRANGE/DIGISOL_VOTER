import { Trophy, Vote, Star, Check } from "lucide-react";

/**
 * DIGISOL "D" mark, redrawn from the logo: sky-blue top bar, indigo D, inner indigo bar.
 * Swap for the official SVG when available (keep the same props).
 */
export function LogoMark({ className = "h-9 w-9", onDark = false }: { className?: string; onDark?: boolean }) {
  const indigo = onDark ? "#ffffff" : "var(--brand)";
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <rect x="2" y="2" width="25" height="7" fill="var(--sky)" />
      <path
        d="M2 12h7v19h11c6 0 9.5-4.6 9.5-11 0-4.5-1.8-7.6-4.6-9.4L29 5.2C34.5 8.2 38 13.4 38 20c0 10.2-7.2 18-18 18H2V12z"
        fill={indigo}
      />
      <rect x="13" y="16" width="10" height="7" fill={indigo} />
    </svg>
  );
}

export function Logo({ onDark = false, product = true }: { onDark?: boolean; product?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5" aria-label="DIGISOL Voting">
      <LogoMark onDark={onDark} />
      <span className={`text-[17px] leading-none font-extrabold tracking-tight ${onDark ? "text-white" : "text-brand"}`}>
        DIGISOL
      </span>
      {product && (
        <span
          className={`rounded-lg px-2 py-1 text-[11px] font-bold leading-none ${
            onDark ? "bg-white/15 text-white" : "bg-sky-tint text-sky-text"
          }`}
        >
          Voting
        </span>
      )}
    </span>
  );
}

/** Translucent floating badges in the page wash (decorative). */
export function Bubbles() {
  const items = [
    { Icon: Vote, cls: "left-[4%] top-28 h-12 w-12 bg-sky/20 text-sky-text" },
    { Icon: Trophy, cls: "right-[6%] top-20 h-14 w-14 bg-gold/25 text-gold-text [animation-delay:1.2s]" },
    { Icon: Check, cls: "right-[22%] top-64 h-9 w-9 bg-brand/10 text-brand [animation-delay:2s]" },
    { Icon: Star, cls: "left-[28%] top-10 h-8 w-8 bg-sky/15 text-sky-text [animation-delay:.6s]" },
  ];
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden overflow-hidden md:block">
      {items.map(({ Icon, cls }, i) => (
        <Bubble key={i} Icon={Icon} className={`absolute ${cls}`} />
      ))}
    </div>
  );
}

/** One floating decorative icon. The caller sets position, size and colour; hide it via a wrapper. */
export function Bubble({ Icon, className }: { Icon: typeof Star; className: string }) {
  return (
    <span aria-hidden="true" className={`animate-float pointer-events-none grid place-items-center rounded-full backdrop-blur-sm ${className}`}>
      <Icon className="h-1/2 w-1/2" />
    </span>
  );
}

/** Decorative podium used on the landing and login screens. */
export function PodiumIllustration({ onDark = false }: { onDark?: boolean }) {
  const cols = [
    { place: 2, h: "h-28", fill: "from-[#e2e8f0] to-silver", ring: "ring-silver", Icon: Star, delay: "[animation-delay:150ms]" },
    { place: 1, h: "h-40", fill: "from-[#fde68a] to-gold", ring: "ring-gold", Icon: Trophy, delay: "" },
    { place: 3, h: "h-20", fill: "from-[#fed7aa] to-bronze", ring: "ring-bronze", Icon: Star, delay: "[animation-delay:300ms]" },
  ];
  return (
    <div aria-hidden="true" className="flex items-end justify-center gap-2 sm:gap-3">
      {cols.map((c) => (
        <div key={c.place} className="flex w-24 flex-col items-center sm:w-28">
          <div className="relative mb-3">
            <Laurels place={c.place} className="absolute -inset-x-6 -top-1 h-14" />
            <span
              className={`relative grid h-14 w-14 place-items-center rounded-full ring-4 ${c.ring} ${
                onDark ? "bg-white/15 text-white" : "bg-white text-brand shadow-soft"
              }`}
            >
              <c.Icon className="h-6 w-6" />
            </span>
          </div>
          <div
            className={`animate-rise ${c.delay} relative w-full ${c.h} rounded-t-3xl bg-gradient-to-b ${c.fill} flex items-end justify-center pb-2`}
          >
            <span className="text-4xl font-extrabold text-white/90 drop-shadow-sm">{c.place}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

/** Pair of laurel branches framing a rank (decorative). */
export function Laurels({ place, className = "" }: { place: number; className?: string }) {
  const color = place === 1 ? "var(--gold)" : place === 2 ? "var(--silver)" : "var(--bronze)";
  const branch = (
    <svg viewBox="0 0 20 40" className="h-full w-auto" fill={color}>
      <path d="M14 39C7 33 5 24 8 12" stroke={color} strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <ellipse cx="5" cy="31" rx="4.2" ry="2" transform="rotate(35 5 31)" />
      <ellipse cx="13" cy="28" rx="4" ry="1.9" transform="rotate(-40 13 28)" />
      <ellipse cx="4.5" cy="22" rx="4" ry="1.9" transform="rotate(25 4.5 22)" />
      <ellipse cx="12.5" cy="19" rx="3.8" ry="1.8" transform="rotate(-50 12.5 19)" />
      <ellipse cx="6" cy="13" rx="3.6" ry="1.7" transform="rotate(15 6 13)" />
      <ellipse cx="10" cy="7" rx="3.2" ry="1.6" transform="rotate(-70 10 7)" />
    </svg>
  );
  return (
    <span aria-hidden="true" className={`flex justify-between ${className}`}>
      {branch}
      <span className="-scale-x-100">{branch}</span>
    </span>
  );
}
