"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { useArticles } from "@/hooks/useArticles";
import { useBookmarks } from "@/hooks/useBookmarks";
import { useToast } from "@/hooks/useToast";
import { BreakingTicker } from "@/components/news/BreakingTicker";
import { CategoryBar } from "@/components/news/CategoryBar";
import { FreshnessFilter } from "@/components/news/FreshnessFilter";
import { FeaturedCard } from "@/components/news/FeaturedCard";
import { ArticleCard } from "@/components/news/ArticleCard";
import { ArticleDrawer } from "@/components/news/ArticleDrawer";
import { FeaturedSkeleton } from "@/components/skeletons/FeaturedSkeleton";
import { SkeletonGrid } from "@/components/skeletons/CardSkeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import type { Article, CategorySlug, FreshnessWindow } from "@/types";

export default function HomePage() {
  const [category, setCategory] = useState<CategorySlug | null>(null);
  const [hours,    setHours]    = useState<FreshnessWindow>(6);
  const [drawer,   setDrawer]   = useState<Article | null>(null);

  const { toggle, isBookmarked } = useBookmarks();
  const { success }               = useToast();
  const { articles, loading, error, isDemo, refetch } = useArticles({ category, hours });

  const breaking    = articles.filter((a) => a.is_breaking);
  const topStory    = articles[0] ?? null;
  const rest        = articles.slice(1);

  function handleBookmark(id: string) {
    const wasBookmarked = isBookmarked(id);
    toggle(id);
    success(wasBookmarked ? "Removed from bookmarks" : "Saved to bookmarks");
  }

  return (
    <>
      <BreakingTicker articles={breaking} onSelect={setDrawer} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">

        {/* Page header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-semibold text-ink">Global News Feed</h1>
            <p className="text-[12px] text-ink-muted mt-0.5">
              Verified · Deduplicated · Refreshed every 6 hours
            </p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            {isDemo && (
              <span className="px-2.5 py-1 bg-amber-50 border border-amber-200 text-amber-700 text-[11px] font-medium rounded-full">
                Demo mode — connect API
              </span>
            )}
            <FreshnessFilter value={hours} onChange={setHours} />
          </div>
        </div>

        {/* KPI strip */}
        {!loading && articles.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid grid-cols-2 sm:grid-cols-4 gap-3"
          >
            {[
              { label: "Fresh articles",  value: articles.length },
              { label: "Breaking",        value: breaking.length },
              { label: "Verified",        value: articles.filter((a) => a.credibility_score >= 0.85).length },
              { label: "Sources",         value: new Set(articles.map((a) => a.source_name)).size },
            ].map((kpi) => (
              <div key={kpi.label}
                className="bg-white border border-[var(--border)] rounded-xl px-4 py-3 text-center">
                <p className="font-display text-xl font-semibold text-ink leading-none">{kpi.value}</p>
                <p className="text-[11px] text-ink-muted mt-1">{kpi.label}</p>
              </div>
            ))}
          </motion.div>
        )}

        {/* Category bar */}
        <CategoryBar selected={category} onSelect={setCategory} />

        {/* Result count */}
        <p className="text-[12px] text-ink-muted">
          {loading ? "Loading…" : `${articles.length} article${articles.length !== 1 ? "s" : ""}${category ? ` · ${category}` : ""}`}
        </p>

        {/* Feed */}
        {error ? (
          <ErrorState message={error} onRetry={refetch} />
        ) : loading ? (
          <>
            <FeaturedSkeleton />
            <SkeletonGrid count={6} />
          </>
        ) : articles.length === 0 ? (
          <EmptyState
            icon="📭"
            title="No articles found"
            description="Try a different category or time range."
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {topStory && (
              <FeaturedCard
                article={topStory}
                isBookmarked={isBookmarked(topStory.id)}
                onOpen={setDrawer}
                onBookmark={handleBookmark}
              />
            )}
            {rest.map((a, i) => (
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
        )}
      </div>

      <ArticleDrawer
        article={drawer}
        isBookmarked={drawer ? isBookmarked(drawer.id) : false}
        onClose={() => setDrawer(null)}
        onBookmark={handleBookmark}
      />
    </>
  );
}