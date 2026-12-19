"use client";

import { useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArticleCard } from "@/components/news/ArticleCard";
import { ArticleDrawer } from "@/components/news/ArticleDrawer";
import { SkeletonGrid } from "@/components/skeletons/CardSkeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { useBookmarks } from "@/hooks/useBookmarks";
import { useToast } from "@/hooks/useToast";
import { MOCK_ARTICLES } from "@/lib/constants";
import type { Article } from "@/types";

/**
 * Search page inner component.
 * Separated from page.tsx so useSearchParams() is safely inside <Suspense>.
 * MOCK: Replace the filter logic with articlesApi.search(q) when backend is ready.
 */
export default function SearchPageInner() {
  const searchParams = useSearchParams();
  const router       = useRouter();
  const initialQ     = searchParams.get("q") ?? "";

  const [input,    setInput]    = useState(initialQ);
  const [query,    setQuery]    = useState(initialQ);
  const [results,  setResults]  = useState<Article[]>([]);
  const [loading,  setLoading]  = useState(false);
  const [searched, setSearched] = useState(!!initialQ);
  const [drawer,   setDrawer]   = useState<Article | null>(null);

  const { toggle, isBookmarked } = useBookmarks();
  const { success }               = useToast();

  const runSearch = useCallback(
    async (q: string) => {
      if (!q.trim()) return;
      setLoading(true);
      setQuery(q);
      setSearched(true);
      router.push(`/search?q=${encodeURIComponent(q)}`, { scroll: false });

      // MOCK — replace with: const data = await articlesApi.search(q);
      await new Promise((r) => setTimeout(r, 450));
      const term     = q.toLowerCase();
      const filtered = (MOCK_ARTICLES as Article[]).filter(
        (a) =>
          a.title.toLowerCase().includes(term) ||
          (a.summary ?? "").toLowerCase().includes(term) ||
          a.tags.some((t) => t.toLowerCase().includes(term))
      );
      setResults(filtered);
      setLoading(false);
    },
    [router]
  );

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    runSearch(input);
  }

  function handleBookmark(id: string) {
    const was = isBookmarked(id);
    toggle(id);
    success(was ? "Removed from bookmarks" : "Saved to bookmarks");
  }

  return (
    <>
      {/* Search header */}
      <div className="border-b border-[var(--border)] bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <h1 className="font-display text-2xl font-semibold text-ink mb-4">Search</h1>
          <form onSubmit={handleSubmit} className="flex gap-3 max-w-2xl">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Search headlines, topics, sources…"
              autoFocus
              className="flex-1 px-4 py-2.5 rounded-xl border border-[var(--border-md)] bg-mauve-50 text-[13px] text-ink placeholder-ink-faint focus:outline-none focus:ring-2 focus:ring-mauve-200 focus:border-mauve-400"
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-mauve-800 text-white text-[13px] font-medium hover:bg-mauve-900 transition-colors"
            >
              Search
            </button>
          </form>
        </div>
      </div>

      {/* Results */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4">
        {!searched ? (
          <EmptyState
            icon="🔍"
            title="Search for any news topic"
            description='Try "OpenAI", "climate", "elections", "Fed rates"'
          />
        ) : loading ? (
          <SkeletonGrid count={6} />
        ) : results.length === 0 ? (
          <EmptyState
            icon="📭"
            title={`No results for "${query}"`}
            description="Try a different search term or browse by category."
          />
        ) : (
          <>
            <p className="text-[12px] text-ink-muted">
              {results.length} result{results.length !== 1 ? "s" : ""} for{" "}
              &ldquo;{query}&rdquo;
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {results.map((a, i) => (
                <ArticleCard
                  key={a.id}
                  article={a}
                  index={i}
                  isBookmarked={isBookmarked(a.id)}
                  onOpen={setDrawer}
                  onBookmark={handleBookmark}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Drawer */}
      <ArticleDrawer
        article={drawer}
        isBookmarked={drawer ? isBookmarked(drawer.id) : false}
        onClose={() => setDrawer(null)}
        onBookmark={handleBookmark}
      />
    </>
  );
}