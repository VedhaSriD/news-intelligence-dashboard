# NewsIntel — Global News Intelligence Dashboard

**NewsIntel** is a full-stack news intelligence platform that ingests global news from RSS feeds and GDELT DOC 2.0, deduplicates stories using a four-layer pipeline, scores source credibility and article freshness, and serves a minimal editorial reading experience.

## Production Links

- **Frontend (Vercel)**: https://news-intelligence-dashboard-two.vercel.app/
- **Backend API (Render)**: https://newsintel-api-2mtw.onrender.com
- **API Documentation (Swagger)**: https://newsintel-api-2mtw.onrender.com/docs
- **Health Check**: https://newsintel-api-2mtw.onrender.com/api/v1/health
- **GitHub Repository**: https://github.com/VedhaSriD/news-intelligence-dashboard

---

## Key Features

- **Real-Time News Ingestion**: Concurrent async ingestion from **RSS feeds** (BBC, Al Jazeera, Ars Technica, The Verge, MIT Technology Review, TechCrunch, WHO, EdSurge) and **GDELT DOC 2.0** (no API key required), plus optional NewsAPI.
- **Four-Layer Deduplication**:
  1. **Layer 1 — Exact URL Matching**: Strips tracking parameters (`utm_*`, `fbclid`, `gclid`, `ref`), normalizes scheme/host/trailing slashes, and hashes with SHA-256.
  2. **Layer 2 — Headline Normalization**: NFKC Unicode normalization, lowercasing, punctuation removal, and whitespace collapsing.
  3. **Layer 3 — Fuzzy Headline Clustering**: RapidFuzz `token_sort_ratio` (threshold `0.88`) within an `18h` UTC time window, with conflicting-number protection to prevent false-positive merges.
  4. **Layer 4 — Representative Selection**: Ranks cluster members by `composite_score = credibility * 0.5 + freshness * 0.3 + completeness * 0.2`, keeping supporting articles as related coverage.
- **Explainable Credibility & Freshness Scoring**: Exponential 24-hour half-life freshness decay (`exp(-age_hours * ln(2) / 24)`) and publisher-level credibility scoring.
- **Editorial Frontend**: Light-theme mauve (`#3e1d32`) and cream (`#faf7f9`) UI with breaking ticker, category browsing, 6h/24h/48h freshness filters, search, archive by date, sources directory, Clerk-authenticated bookmarks, and an `/admin` pipeline monitoring dashboard.

---

## Architecture

```
RSS Feeds + GDELT DOC 2.0 (+ optional NewsAPI)
        │  (Async concurrent fetch via httpx + feedparser)
        ▼
  Ingestion & Classification (9 categories)
        │
        ▼
  4-Layer Deduplication (URL SHA-256 → Unicode Norm → RapidFuzz 0.88/18h → Winner)
        │
        ▼
  Neon PostgreSQL (articles, article_clusters, sources, bookmarked_articles, fetch_runs)
        │
        ▼
  FastAPI Backend (Render) ──► Next.js 15 App Router Frontend (Vercel)
```

---

## Tech Stack

- **Frontend**: Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Motion, Clerk (`@clerk/nextjs`)
- **Backend**: Python 3.13, FastAPI, Async SQLAlchemy, asyncpg, APScheduler, RapidFuzz, httpx, feedparser, Pydantic
- **Database**: Neon Managed PostgreSQL
- **Deployment**: Vercel (Frontend), Render (Backend), GitHub Actions (scheduled backup trigger)

---

## Local Setup

### 1. Backend
```bash
cd backend
python -m venv .venv
.venv\Scripts\activate  # Windows
pip install -r requirements.txt -r requirements-dev.txt
cp .env.example .env    # Configure DATABASE_URL
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend
```bash
cd frontend/frontend
npm install
cp env.example .env.local  # Configure NEXT_PUBLIC_API_URL=http://localhost:8000
npm run dev
```

### 3. Running Tests
```bash
cd backend
.venv\Scripts\pytest.exe -v
```
```bash
cd frontend/frontend
npm run type-check
npm run build
```

---

## Environment Variables (Placeholders)

### Backend (`backend/.env`)
```env
APP_ENV=development
DATABASE_URL=postgresql+asyncpg://user:password@host:5432/news_intel
CORS_ORIGINS=http://localhost:3000
CLERK_SECRET_KEY=sk_test_...
NEWSAPI_KEY=optional
OPENAI_API_KEY=optional
```

### Frontend (`frontend/frontend/.env.local`)
```env
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
```

---

## API Endpoints

- `GET /api/v1/health` — Database connectivity & latest fetch status
- `GET /api/v1/articles/latest` — Paginated latest articles with `hours` and `category` filters
- `GET /api/v1/articles/search` — Full-text title search
- `GET /api/v1/articles/archive` — Date-based archive (`YYYY-MM-DD`)
- `GET /api/v1/articles/{id}` — Article detail & cluster coverage
- `GET /api/v1/categories` — Category counts
- `GET /api/v1/sources` — Publisher reliability directory
- `GET /api/v1/bookmarks`, `POST /api/v1/bookmarks`, `DELETE /api/v1/bookmarks/{article_id}` — Clerk-authenticated bookmarks
- `POST /api/v1/jobs/refresh` — Trigger news ingestion pipeline
- `GET /api/v1/admin/stats`, `GET /api/v1/admin/fetch-runs` — Pipeline monitoring

---

## Screenshots

*(Captured from the live production deployment)*

![Homepage](docs/screenshots/homepage.png)
![Sources](docs/screenshots/sources.png)
![Archive](docs/screenshots/archive.png)
