import { MOCK_SOURCES } from "@/lib/constants";

export default function SourcesPage() {
  const sorted = [...MOCK_SOURCES].sort((a, b) => b.credibility_score - a.credibility_score);

  return (
    <div>
      <div className="border-b border-[var(--border)] bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <h1 className="font-display text-2xl font-semibold text-ink mb-1">News Sources</h1>
          <p className="text-[12px] text-ink-muted">
            {sorted.length} verified publishers · ranked by credibility score
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-white border border-[var(--border)] rounded-2xl overflow-hidden">

          {/* Header */}
          <div className="grid grid-cols-[1fr_100px_72px_110px] gap-4 px-5 py-3 border-b border-[var(--border)] bg-mauve-50">
            {["Publisher", "Category", "Articles", "Credibility"].map((h, i) => (
              <span key={h}
                className={`text-[11px] font-semibold text-ink uppercase tracking-wide ${i > 1 ? "text-right" : ""}`}>
                {h}
              </span>
            ))}
          </div>

          {/* Rows */}
          {sorted.map((s) => (
            <div key={s.domain}
              className="grid grid-cols-[1fr_100px_72px_110px] gap-4 items-center px-5 py-4 border-b border-[var(--border)] last:border-b-0 hover:bg-mauve-50/40 transition-colors">

              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-mauve-100 flex items-center justify-center text-[11px] font-bold text-mauve-700 flex-shrink-0">
                  {s.name.charAt(0)}
                </div>
                <div className="min-w-0">
                  <p className="text-[13px] font-medium text-ink truncate">{s.name}</p>
                  <p className="text-[11px] text-ink-faint">{s.domain}</p>
                </div>
              </div>

              <span className="text-[12px] text-ink-muted">{s.category}</span>

              <span className="text-[12px] font-medium text-ink text-right">{s.article_count}</span>

              <div className="flex flex-col items-end gap-1.5">
                <span className="text-[13px] font-semibold text-ink">
                  {Math.round(s.credibility_score * 100)}%
                </span>
                <div className="w-14 h-1.5 bg-mauve-100 rounded-full overflow-hidden">
                  <div className="h-full bg-mauve-500 rounded-full"
                    style={{ width: `${s.credibility_score * 100}%` }} />
                </div>
              </div>
            </div>
          ))}
        </div>

        <p className="text-[11px] text-ink-faint mt-4 text-center">
          {/* MOCK — replace with live data from sourcesApi.list() when backend is connected */}
          Credibility scores are assigned based on editorial standards and source reliability.
        </p>
      </div>
    </div>
  );
}