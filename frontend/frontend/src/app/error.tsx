"use client";

import { useEffect } from "react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => { console.error(error); }, [error]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] px-4 text-center">
      <span className="text-5xl mb-6">⚠️</span>
      <h2 className="font-display text-2xl font-semibold text-ink mb-2">Something went wrong</h2>
      <p className="text-[13px] text-ink-muted mb-2 max-w-sm">{error.message || "An unexpected error occurred."}</p>
      {error.digest && (
        <p className="text-[11px] text-ink-faint mb-6 font-mono">ID: {error.digest}</p>
      )}
      <div className="flex gap-3">
        <button onClick={reset}
          className="px-5 py-2.5 rounded-xl bg-mauve-800 text-white text-[13px] font-medium hover:bg-mauve-900 transition-colors">
          Try again
        </button>
        <a href="/"
          className="px-5 py-2.5 rounded-xl border border-[var(--border-md)] text-[13px] font-medium text-ink-muted hover:bg-mauve-50 transition-colors">
          Go home
        </a>
      </div>
    </div>
  );
}