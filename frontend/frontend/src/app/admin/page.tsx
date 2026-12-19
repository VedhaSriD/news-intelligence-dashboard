"use client";

import { useEffect, useState } from "react";
import { useAuth, useUser } from "@clerk/nextjs";
import Link from "next/link";

const BASE =
  process.env.NEXT_PUBLIC_API_URL && !process.env.NEXT_PUBLIC_API_URL.includes("newsintel-api.onrender.com")
    ? process.env.NEXT_PUBLIC_API_URL
    : process.env.NODE_ENV === "production"
      ? "https://newsintel-api-2mtw.onrender.com"
      : "http://localhost:8000";

interface AdminStats {
  total_articles: number;
  articles_last_24h: number;
  breaking_last_24h: number;
  avg_credibility_score: number;
  active_sources: number;
  last_successful_fetch: string | null;
  categories: Record<string, number>;
}

interface FetchRun {
  id: string;
  status: string;
  started_at: string;
  completed_at: string | null;
  articles_fetched: number;
  articles_inserted: number;
  articles_deduplicated: number;
  error_message: string | null;
}

export default function AdminMonitoringPage() {
  const { isLoaded, isSignedIn, user } = useUser();
  const { getToken } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [runs, setRuns] = useState<FetchRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const token = await getToken();
        const headers: HeadersInit = token ? { Authorization: `Bearer ${token}` } : {};
        const [sRes, rRes] = await Promise.all([
          fetch(`${BASE}/api/v1/admin/stats`, { headers }),
          fetch(`${BASE}/api/v1/admin/fetch-runs?limit=15`, { headers }),
        ]);
        if (!sRes.ok || !rRes.ok) {
          throw new Error(`API error (${sRes.status}/${rRes.status})`);
        }
        const [sData, rData] = await Promise.all([sRes.json(), rRes.json()]);
        if (!cancelled) {
          setStats(sData);
          setRuns(rData);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load pipeline stats");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isLoaded, isSignedIn, getToken]);

  if (!isLoaded) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <p className="text-sm text-ink-muted">Checking authentication…</p>
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-semibold text-ink">Pipeline Monitoring</h1>
        <p className="text-sm text-ink-muted">
          Authentication is required to view pipeline statistics and fetch run history.
        </p>
        <Link
          href="/sign-in"
          className="inline-block px-4 py-2 rounded-lg bg-[#3e1d32] text-white text-sm font-medium"
        >
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">Pipeline Monitoring</h1>
          <p className="text-xs text-ink-muted mt-0.5">
            Signed in as {user?.primaryEmailAddress?.emailAddress ?? user?.id}
          </p>
        </div>
        <Link href="/" className="text-xs text-[#3e1d32] hover:underline">
          ← Back to Feed
        </Link>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-ink-muted">Loading pipeline metrics…</p>
      ) : (
        <>
          {stats && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                { label: "Total Articles", value: stats.total_articles },
                { label: "Last 24h", value: stats.articles_last_24h },
                { label: "Breaking (24h)", value: stats.breaking_last_24h },
                { label: "Avg Credibility", value: stats.avg_credibility_score.toFixed(2) },
                { label: "Active Sources", value: stats.active_sources },
                {
                  label: "Last Refresh",
                  value: stats.last_successful_fetch
                    ? new Date(stats.last_successful_fetch).toLocaleTimeString()
                    : "Never",
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="bg-white border border-[var(--border)] rounded-xl p-4"
                >
                  <p className="text-[11px] text-ink-muted">{item.label}</p>
                  <p className="font-display text-lg font-semibold text-ink mt-1">{item.value}</p>
                </div>
              ))}
            </div>
          )}

          <div className="bg-white border border-[var(--border)] rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--border)]">
              <h2 className="text-sm font-semibold text-ink">Recent Fetch Runs</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#faf7f9] text-ink-muted">
                  <tr>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5">Started</th>
                    <th className="px-4 py-2.5">Fetched</th>
                    <th className="px-4 py-2.5">Inserted</th>
                    <th className="px-4 py-2.5">Deduplicated</th>
                    <th className="px-4 py-2.5">Error</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {runs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-ink-muted">
                        No fetch runs recorded yet.
                      </td>
                    </tr>
                  ) : (
                    runs.map((r) => (
                      <tr key={r.id}>
                        <td className="px-4 py-2.5 font-medium">{r.status}</td>
                        <td className="px-4 py-2.5">
                          {new Date(r.started_at).toLocaleString()}
                        </td>
                        <td className="px-4 py-2.5">{r.articles_fetched}</td>
                        <td className="px-4 py-2.5">{r.articles_inserted}</td>
                        <td className="px-4 py-2.5">{r.articles_deduplicated}</td>
                        <td className="px-4 py-2.5 text-red-600 truncate max-w-xs">
                          {r.error_message ?? "—"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
