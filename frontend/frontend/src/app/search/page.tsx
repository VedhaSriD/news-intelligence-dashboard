/**
 * app/search/page.tsx
 *
 * Thin shell that wraps SearchPageInner in a Suspense boundary.
 * Required because SearchPageInner uses useSearchParams(), which
 * in Next.js App Router must be inside <Suspense> to avoid a
 * build-time static rendering error.
 */
import { Suspense } from "react";
import SearchPageInner from "./SearchPageInner";

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[40vh]">
          <p className="text-[13px] text-ink-muted">Loading search…</p>
        </div>
      }
    >
      <SearchPageInner />
    </Suspense>
  );
}