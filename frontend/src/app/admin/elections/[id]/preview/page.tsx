"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Eye, Layers } from "lucide-react";
import api, { apiError } from "@/lib/api";
import { Ballot, type StoredBallot } from "@/components/Ballot";
import { EmptyState, PageLoader } from "@/components/ui";

type Preview = StoredBallot & { groups: { id: number; name: string }[] };

/** Admin-only: the voter ballot for this election, as a voucher in the chosen group would see it. Nothing is submitted. */
export default function BallotPreviewPage() {
  const { id } = useParams<{ id: string }>();
  const [groupId, setGroupId] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    api
      .get<Preview>(`/elections/${id}/preview`, { params: groupId ? { group_id: groupId } : undefined })
      .then(({ data }) => {
        if (!live) return;
        setPreview(data);
        setError(null);
      })
      .catch((err) => {
        if (live) setError(apiError(err, "Couldn't load the ballot preview."));
      });
    return () => {
      live = false;
    };
  }, [id, groupId]);

  const back = (
    <Link href={`/admin/elections/${id}`} className="btn btn-on-dark btn-sm">
      <ArrowLeft size={15} /> Back to election
    </Link>
  );

  const topBar = (
    <div className="sticky top-0 z-40 bg-brand text-white shadow-lift">
      <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
        <p className="flex min-w-0 flex-1 items-center gap-2 text-sm">
          <Eye size={16} className="shrink-0" />
          <span>
            <span className="font-bold">Ballot preview.</span> This is what voters see. Nothing you pick is saved.
          </span>
        </p>
        {preview && preview.groups.length > 0 && (
          <label className="flex items-center gap-2 text-sm">
            <span className="whitespace-nowrap">Voting as</span>
            <select
              className="h-9 rounded-xl border border-white/25 bg-white/10 px-2 text-sm font-semibold text-white outline-none focus-visible:ring-4 focus-visible:ring-white/30 [&>option]:text-ink"
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
            >
              <option value="">No voter group</option>
              {preview.groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </label>
        )}
        {back}
      </div>
      {preview?.election.require_voter_name && (
        <p className="bg-brand-dark px-4 py-1.5 text-center text-xs text-white/85">Voters are asked for their name after entering their code, before this screen.</p>
      )}
    </div>
  );

  if (error && !preview) {
    return (
      <div className="min-h-screen">
        {topBar}
        <div className="card mx-auto mt-10 max-w-lg">
          <EmptyState icon={Layers} title="Preview unavailable" hint={error} />
        </div>
      </div>
    );
  }
  if (!preview) return <PageLoader label="Loading ballot preview" />;

  if (preview.positions.length === 0) {
    return (
      <div className="min-h-screen">
        {topBar}
        <div className="card mx-auto mt-10 max-w-lg">
          <EmptyState
            icon={Layers}
            title="Nothing to vote on yet"
            hint={groupId ? "No categories are open to this voter group." : "Add categories with nominees, then preview again."}
          />
        </div>
      </div>
    );
  }

  // Keyed on the group so switching groups starts a fresh ballot.
  return <Ballot key={groupId} ballot={preview} preview topBar={topBar} />;
}
