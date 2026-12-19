import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] px-4 text-center">
      <span className="text-6xl mb-6">🗞️</span>
      <h1 className="font-display text-4xl font-semibold text-ink mb-2">404</h1>
      <p className="font-display text-lg text-mauve-600 mb-2">Page not found</p>
      <p className="text-[13px] text-ink-muted mb-8 max-w-sm leading-relaxed">
        This page doesn&apos;t exist or has been removed.
      </p>
      <Link href="/"
        className="px-5 py-2.5 rounded-xl bg-mauve-800 text-white text-[13px] font-medium hover:bg-mauve-900 transition-colors">
        ← Back to latest news
      </Link>
    </div>
  );
}