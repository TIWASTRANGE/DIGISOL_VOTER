import { Suspense } from "react";

// cacheComponents requires a Suspense boundary around pages that read URL params (useParams).
export default function ResultsLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-screen text-gray-400">Loading…</div>}>
      {children}
    </Suspense>
  );
}
