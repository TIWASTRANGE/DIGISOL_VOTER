"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { Lock } from "lucide-react";
import api, { apiError } from "@/lib/api";
import type { Election } from "@/lib/types";
import { FieldRow, Spinner, Switch } from "@/components/ui";
import type { ElectionData } from "./page";

// <input type="datetime-local"> works in local time without a zone; the API stores UTC ISO strings.
function isoToLocalInput(iso: string | null | undefined) {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
const localInputToIso = (v: string) => (v ? new Date(v).toISOString() : null);

type BoolKey = "shuffle_candidates" | "require_voter_name" | "seal_results" | "show_results_after_vote" | "live_election_monitor" | "allow_skip_positions";

const TOGGLES: { key: BoolKey; label: string; description: string }[] = [
  { key: "shuffle_candidates", label: "Shuffle nominees", description: "Show nominees in a random order on each ballot." },
  { key: "require_voter_name", label: "Ask for the voter's name", description: "Voters type their name before voting. It appears in the audit trail." },
  { key: "allow_skip_positions", label: "Allow skipping categories", description: "Voters can leave categories blank." },
  { key: "seal_results", label: "Seal results until voting closes", description: "Hide vote counts from everyone, admins included. Turnout stays visible." },
  { key: "show_results_after_vote", label: "Show results after voting", description: "Voters see the current results right after submitting (not while sealed)." },
  { key: "live_election_monitor", label: "Public live monitor", description: "A results page anyone with the link can watch, ideal for the big screen." },
];

export function SettingsTab({ data, reload }: { data: ElectionData; reload: () => Promise<void> }) {
  const { election } = data;
  const locked = election.status !== "draft";
  const [form, setForm] = useState(() => ({
    title: election.title,
    description: election.description ?? "",
    voting_method: election.voting_method,
    start_date: isoToLocalInput(election.start_date),
    end_date: isoToLocalInput(election.end_date),
    ...Object.fromEntries(TOGGLES.map((t) => [t.key, election[t.key]])),
  }) as Pick<Election, BoolKey> & { title: string; description: string; voting_method: Election["voting_method"]; start_date: string; end_date: string });
  const [saving, setSaving] = useState(false);

  const windowInvalid = form.start_date && form.end_date && form.end_date <= form.start_date;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put(`/elections/${election.id}`, {
        ...form,
        description: form.description || null,
        start_date: localInputToIso(form.start_date),
        end_date: localInputToIso(form.end_date),
      });
      toast.success("Settings saved");
      await reload();
    } catch (err) {
      toast.error(apiError(err, "Couldn't save settings."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="card p-6 sm:p-8">
      {locked && (
        <p className="mb-2 flex items-center gap-2 rounded-2xl bg-page p-3.5 text-sm text-muted">
          <Lock size={16} /> Settings are locked once an election is published.
        </p>
      )}

      <fieldset disabled={locked} className="divide-y divide-line">
        <FieldRow label="Election name" required htmlFor="s-title" counter={`${form.title.length}/120`}>
          <input id="s-title" className="input" maxLength={120} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
        </FieldRow>

        <FieldRow label="Description" htmlFor="s-desc" counter={`${form.description.length}/300`} hint="Shown to voters at the top of the ballot.">
          <textarea id="s-desc" className="input" rows={3} maxLength={300} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </FieldRow>

        <FieldRow label="Voting method" required>
          <div className="grid gap-3 sm:grid-cols-2">
            {(
              [
                ["direct", "Direct election", "One nominee per category."],
                ["multi_vote", "Multi-vote", "Several per category; highest total wins."],
              ] as const
            ).map(([value, title, text]) => (
              <label
                key={value}
                className="cursor-pointer rounded-2xl border-2 border-line p-4 transition hover:bg-page has-[:checked]:border-sky has-[:checked]:bg-sky-tint/50 has-[:disabled]:cursor-not-allowed has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-sky/30"
              >
                <input type="radio" name="voting_method" className="sr-only" checked={form.voting_method === value} onChange={() => setForm({ ...form, voting_method: value })} />
                <span className="block font-bold">{title}</span>
                <span className="mt-1 block text-sm text-muted">{text}</span>
              </label>
            ))}
          </div>
        </FieldRow>

        <FieldRow label="Voting window" hint="Voters can only vote between these times, in your local time. Leave empty for no limit.">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="s-start" className="mb-1.5 block text-xs font-semibold text-muted">
                Opens
              </label>
              <input id="s-start" type="datetime-local" className="input" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
            </div>
            <div>
              <label htmlFor="s-end" className="mb-1.5 block text-xs font-semibold text-muted">
                Closes
              </label>
              <input
                id="s-end"
                type="datetime-local"
                className={`input ${windowInvalid ? "input-invalid" : ""}`}
                aria-invalid={!!windowInvalid}
                aria-describedby={windowInvalid ? "s-window-error" : undefined}
                value={form.end_date}
                onChange={(e) => setForm({ ...form, end_date: e.target.value })}
              />
            </div>
          </div>
          {windowInvalid && (
            <p id="s-window-error" className="mt-2 text-sm font-medium text-danger-text">
              The closing time must be after the opening time.
            </p>
          )}
        </FieldRow>

        <FieldRow label="Voting options">
          <div className="grid gap-3 lg:grid-cols-2">
            {TOGGLES.map((t) => (
              <Switch
                key={t.key}
                label={t.label}
                description={t.description}
                checked={!!form[t.key]}
                disabled={locked}
                onChange={(v) => setForm({ ...form, [t.key]: v })}
              />
            ))}
          </div>
        </FieldRow>
      </fieldset>

      {!locked && (
        <div className="mt-4 flex flex-col items-center gap-2 border-t border-line pt-6 sm:flex-row sm:justify-between">
          <p className="text-sm text-muted">
            <span className="text-danger-text">*</span> Required
          </p>
          <button type="submit" className="btn btn-primary btn-lg w-full sm:w-auto" disabled={saving || !form.title.trim() || !!windowInvalid}>
            {saving && <Spinner />} Save settings
          </button>
        </div>
      )}
    </form>
  );
}
