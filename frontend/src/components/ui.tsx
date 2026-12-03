"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { X, Lock, Radio, type LucideIcon } from "lucide-react";
import type { Election } from "@/lib/types";

/* ---------- Status ---------- */

export function StatusBadge({ status }: { status: Election["status"] }) {
  if (status === "published") {
    return (
      <span className="chip">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky opacity-60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-sky" />
        </span>
        Live
      </span>
    );
  }
  if (status === "closed") return <span className="chip bg-ink text-white">Closed</span>;
  return <span className="chip chip-muted">Draft</span>;
}

export function SealedBadge() {
  return (
    <span className="chip bg-warning-bg text-warning-text">
      <Lock size={12} /> Sealed
    </span>
  );
}

export function LiveDot({ label = "Live" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 font-semibold">
      <Radio size={14} className="animate-pulse text-sky" /> {label}
    </span>
  );
}

/* ---------- Avatar ---------- */

const AVATAR_TINTS = [
  "bg-sky-tint text-sky-text",
  "bg-brand-tint text-brand",
  "bg-[#fff4d6] text-gold-text",
  "bg-[#ffeadb] text-bronze-text",
  "bg-success-bg text-success-text",
];

export function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("") || "?";
}

export function Avatar({
  name,
  src,
  className = "h-12 w-12 rounded-2xl text-sm",
}: {
  name: string;
  src?: string | null;
  className?: string;
}) {
  const [brokenSrc, setBrokenSrc] = useState<string | null>(null); // a new src gets a fresh attempt
  const tint = AVATAR_TINTS[[...name].reduce((s, c) => s + c.charCodeAt(0), 0) % AVATAR_TINTS.length];
  if (src && src !== brokenSrc) {
    // eslint-disable-next-line @next/next/no-img-element -- Supabase/blob URLs; no next/image remote config needed
    return <img src={src} alt="" onError={() => setBrokenSrc(src)} className={`shrink-0 object-cover ${className}`} />;
  }
  return (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center font-bold ${tint} ${className}`}>
      {initials(name)}
    </span>
  );
}

/* ---------- Ring ---------- */

export function Ring({
  value,
  size = 64,
  stroke = 6,
  color = "var(--sky)",
  track = "var(--line)",
  children,
  label,
}: {
  value: number; // 0..100
  size?: number;
  stroke?: number;
  color?: string;
  track?: string;
  children?: ReactNode;
  label: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  return (
    <div
      className="relative grid shrink-0 place-items-center"
      style={{ width: size, height: size }}
      role="img"
      aria-label={label}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (v / 100) * c}
          style={{ transition: "stroke-dashoffset 600ms ease-out" }}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center" aria-hidden="true">
        {children}
      </span>
    </div>
  );
}

/* ---------- Empty state ---------- */

export function EmptyState({
  icon: Icon,
  title,
  hint,
  action,
}: {
  icon: LucideIcon;
  title: string;
  hint?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <span className="mb-4 grid h-16 w-16 place-items-center rounded-3xl bg-brand-tint text-brand">
        <Icon size={28} />
      </span>
      <p className="text-lg font-bold">{title}</p>
      {hint && <p className="mt-1 max-w-sm text-sm text-muted">{hint}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/* ---------- Modal (native <dialog>) ---------- */

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  width,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  width?: number;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby={titleId}
      style={width ? ({ "--modal-w": `${width}px` } as React.CSSProperties) : undefined}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose(); // backdrop click
      }}
    >
      {open && (
        <div className="flex max-h-[inherit] flex-col">
          <div className="flex items-start gap-4 px-6 pt-6 sm:px-8 sm:pt-7">
            <div className="min-w-0 flex-1">
              <h2 id={titleId} className="text-xl font-extrabold tracking-tight">
                {title}
              </h2>
              {description && <div className="mt-1 text-sm text-muted">{description}</div>}
            </div>
            <button type="button" onClick={onClose} className="btn btn-ghost btn-icon -mr-2 -mt-1 rounded-full" aria-label="Close">
              <X size={18} />
            </button>
          </div>
          {children && <div className="overflow-y-auto px-6 py-5 sm:px-8">{children}</div>}
          {footer && (
            <div className="flex flex-col-reverse gap-2 border-t border-line px-6 py-4 sm:flex-row sm:justify-end sm:px-8">
              {footer}
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}

type ConfirmOptions = {
  title: string;
  message?: ReactNode;
  confirmLabel: string;
  tone?: "danger" | "primary";
};

/** Promise-based confirmation dialog: `if (await confirm({...})) doIt()`. Render `dialog` once. */
export function useConfirm() {
  const [state, setState] = useState<(ConfirmOptions & { resolve: (ok: boolean) => void }) | null>(null);

  function confirm(opts: ConfirmOptions) {
    return new Promise<boolean>((resolve) => setState({ ...opts, resolve }));
  }
  function settle(ok: boolean) {
    state?.resolve(ok);
    setState(null);
  }

  const dialog = (
    <Modal
      open={state !== null}
      onClose={() => settle(false)}
      title={state?.title}
      width={440}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={() => settle(false)}>
            Cancel
          </button>
          <button
            type="button"
            autoFocus
            className={`btn ${state?.tone === "danger" ? "bg-danger-text text-white hover:bg-[#991b1b]" : "btn-primary"}`}
            onClick={() => settle(true)}
          >
            {state?.confirmLabel}
          </button>
        </>
      }
    >
      {state?.message && <div className="text-[15px] leading-relaxed text-muted">{state.message}</div>}
    </Modal>
  );

  return [confirm, dialog] as const;
}

export type ConfirmFn = (opts: ConfirmOptions) => Promise<boolean>;

/* ---------- Form building blocks ---------- */

/** Label-left form row on wide screens, stacked on phones. */
export function FieldRow({
  label,
  hint,
  required,
  htmlFor,
  counter,
  children,
}: {
  label: string;
  hint?: ReactNode;
  required?: boolean;
  htmlFor?: string;
  counter?: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-2 py-5 md:grid-cols-[220px_1fr] md:gap-8">
      <div className="md:pt-3">
        <label htmlFor={htmlFor} className="text-[15px] font-bold">
          {label}
          {required && <span className="text-danger-text"> *</span>}
        </label>
      </div>
      <div>
        {counter && <p className="mb-1.5 text-right text-xs text-muted tabular-nums">{counter}</p>}
        {children}
        {hint && <p className="mt-2 text-sm text-muted">{hint}</p>}
      </div>
    </div>
  );
}

export function Field({ label, htmlFor, children, hint }: { label: string; htmlFor?: string; children: ReactNode; hint?: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="text-sm font-bold">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}

/** Accessible switch row built on a native checkbox. */
export function Switch({
  checked,
  onChange,
  label,
  description,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}) {
  return (
    <label
      className={`flex items-start gap-4 rounded-2xl border border-line p-4 transition has-[:checked]:border-sky/40 has-[:checked]:bg-sky-tint/50 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-sky/30 ${
        disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:bg-page"
      }`}
    >
      <input
        type="checkbox"
        role="switch"
        className="peer sr-only"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="relative mt-0.5 h-6 w-11 shrink-0 rounded-full bg-[#d5d9e6] transition peer-checked:bg-brand after:absolute after:top-0.5 after:left-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5" />
      <span>
        <span className="block text-[15px] font-semibold">{label}</span>
        {description && <span className="mt-0.5 block text-sm text-muted">{description}</span>}
      </span>
    </label>
  );
}

// Static class names so Tailwind can see them.
const MOBILE_GRID = { 2: "grid grid-cols-2", 3: "grid grid-cols-3", 4: "grid grid-cols-4" } as const;

/** Pill-style segmented control (tabs/filters). `mobileColumns` lays it out as an even grid on phones. */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  mobileColumns,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; count?: number; icon?: LucideIcon }[];
  label: string;
  mobileColumns?: keyof typeof MOBILE_GRID;
}) {
  const layout = mobileColumns ? `${MOBILE_GRID[mobileColumns]} sm:flex` : "flex overflow-x-auto";
  return (
    <div role="tablist" aria-label={label} className={`${layout} max-w-full gap-1 rounded-2xl bg-white p-1.5 shadow-soft`}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={`flex min-h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-sm font-semibold transition focus-visible:ring-4 focus-visible:ring-sky/30 focus-visible:outline-none sm:gap-2 sm:px-4 ${
              active ? "bg-brand text-white shadow-[0_8px_18px_-8px_rgb(46_49_146/0.7)]" : "text-muted hover:bg-page hover:text-ink"
            }`}
          >
            {o.icon && <o.icon size={16} />}
            {o.label}
            {o.count !== undefined && (
              <span className={`rounded-lg px-1.5 py-0.5 text-xs tabular-nums ${active ? "bg-white/20" : "bg-page"}`}>{o.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function Spinner({ className = "h-4 w-4" }: { className?: string }) {
  return <span aria-hidden="true" className={`inline-block animate-spin rounded-full border-2 border-current border-r-transparent ${className}`} />;
}

export function PageLoader({ label = "Loading" }: { label?: string }) {
  return (
    <div className="grid min-h-[40vh] place-items-center text-muted" role="status">
      <span className="flex items-center gap-3">
        <Spinner className="h-5 w-5 text-sky" /> {label}…
      </span>
    </div>
  );
}
