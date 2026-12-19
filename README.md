# NewsIntel — Global News Intelligence Dashboard

**NewsIntel** is a full-stack news intelligence platform that ingests global news from RSS feeds and GDELT DOC 2.0, deduplicates stories across publishers using a four-layer pipeline, scores source credibility and article freshness, and serves a minimal editorial reading experience.

When major events break, dozens of publishers report the same story with slightly different headlines, tracking parameters, and publication timestamps. NewsIntel aggregates those streams, clusters related coverage into a single representative story, and preserves supporting articles so readers can compare coverage without feed clutter.

---

## Production Links

- **Frontend (Vercel)**: https://news-intelligence-dashboard-two.vercel.app/
- **Backend API (Render)**: https://newsintel-api-2mtw.onrender.com
- **API Documentation (Swagger)**: https://newsintel-api-2mtw.onrender.com/docs
- **Health Check**: https://newsintel-api-2mtw.onrender.com/api/v1/health
- **GitHub Repository**: https://github.com/VedhaSriD/news-intelligence-dashboard

---

## Key Features

- **Concurrent RSS & GDELT Ingestion**: Async concurrent fetching from curated RSS feeds (BBC, Al Jazeera, Ars Technica, The Verge, MIT Technology Review, TechCrunch, WHO, EdSurge) and **GDELT DOC 2.0** (no API key required), plus optional NewsAPI support.
- **9-Category Classification**: Automatic categorization into `ai`, `technology`, `education`, `politics`, `business`, `startups`, `world`, `sports`, and `health`.
- **Four-Layer Deduplication**: Canonical URL SHA-256 matching, NFKC Unicode headline normalization, RapidFuzz similarity clustering with conflicting-number protection, and composite-score winner selection.
- **Freshness & Credibility Scoring**: Exponential 24-hour half-life freshness decay and publisher-level credibility scoring.
- **Editorial Reading Experience**: Light-theme mauve (`#3e1d32`) and cream (`#faf7f9`) UI with breaking news ticker, 6h/24h/48h freshness filters, category browsing, full-text search, date-based archive, and sources directory.
- **Clerk Authentication & Bookmarks**: Sign-in/sign-up routes and JWT-protected bookmark endpoints *(live production sign-in flow not yet interactively tested)*.
- **Admin Pipeline Monitoring**: `/admin` dashboard displaying total articles, 24h counts, active sources, and recent `fetch_runs` history.

---

## System Architecture

```mermaid
flowchart LR
    Sources["RSS Feeds + GDELT DOC 2.0 (+ optional NewsAPI)"] --> Ingestion["Async Ingestion (httpx + feedparser)"]
    Ingestion --> Classify["Category Classifier (9 categories)"]
    Classify --> Dedup["4-Layer Deduplication (SHA-256 -> NFKC -> RapidFuzz -> Winner)"]
    Dedup --> DB[("Neon PostgreSQL")]
    DB --> API["FastAPI Backend (Render)"]
    API --> UI["Next.js 15 Frontend (Vercel)"]
    Clerk["Clerk Auth"] --> UI
    Clerk --> API
```

---

## News Ingestion Pipeline

1. **Concurrent Fetching**: `fetch_all_articles()` in `backend/app/services/fetch_news.py` uses `asyncio.gather(..., return_exceptions=True)` to fetch all RSS feeds and GDELT queries concurrently without blocking the event loop.
2. **Normalization**: Extracts canonical URLs, strips tracking parameters (`utm_*`, `fbclid`, `gclid`, `ref`, `source`, `_ga`), normalizes timestamps to UTC, and normalizes titles.
3. **Classification**: `classify_batch()` assigns each article to one of 9 categories.
4. **Deduplication & Scoring**: `deduplicate_pipeline()` clusters near-duplicate stories and selects the highest-scoring representative.
5. **Database Storage & Monitoring**: Inserts `ArticleCluster` and `Article` records into Neon PostgreSQL and records `FetchRun` metadata (`status`, `articles_fetched`, `articles_inserted`, `articles_deduplicated`, `error_message`).
6. **Scheduling**: APScheduler runs automatic refreshes every 6 hours (`refresh_interval_hours = 6`), with manual triggers available via `POST /api/v1/jobs/refresh`.

---

## Four-Layer Deduplication

1. **Layer 1 — Exact URL Matching**: Strips tracking query parameters, normalizes scheme/host (`www.` removed) and trailing slashes, and computes a SHA-256 `url_hash` to eliminate exact duplicates.
2. **Layer 2 — Headline Normalization**: Applies NFKC Unicode normalization, lowercasing, punctuation removal, and whitespace collapsing.
3. **Layer 3 — Fuzzy Headline Clustering**: Uses RapidFuzz `token_sort_ratio` (threshold `0.88`) within an `18`-hour UTC publication window. **Conflicting-number protection** prevents merging distinct stories that share high lexical similarity (e.g., *"Q1 2025 Revenue"* vs *"Q2 2026 Revenue"*).
4. **Layer 4 — Representative Selection**: Ranks each cluster's articles by composite score, marks the top article as `is_cluster_representative = True`, and retains supporting articles as related coverage.

---

## Scoring System

- **Freshness Score**: Exponential decay with a 24-hour half-life:
  $$\text{freshness\_score} = \exp\left(-\frac{\text{age\_hours} \cdot \ln(2)}{24}\right)$$
- **Credibility Score**: Publisher-level reliability lookup (e.g., Reuters `0.96`, Associated Press `0.95`, BBC News `0.95`, MIT Technology Review `0.92`, default `0.65`).
- **Composite Score** (used for cluster representative selection):
  $$\text{composite\_score} = \text{credibility\_score} \times 0.5 + \text{freshness\_score} \times 0.3 + \text{content\_completeness} \times 0.2$$

---

## Technology Stack

- **Frontend**: Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Motion, Clerk (`@clerk/nextjs`)
- **Backend**: Python 3.13, FastAPI, Async SQLAlchemy, `asyncpg`, APScheduler, RapidFuzz, `httpx`, `feedparser`, Pydantic
- **Database**: Neon Managed PostgreSQL
- **Testing**: `pytest`, `pytest-asyncio`, TypeScript (`tsc --noEmit`), Next.js production build
- **Deployment**: Vercel (Frontend), Render (Backend), GitHub Actions

---

## Repository Structure

```text
global-news-intelligence-dashboard/
├── backend/
│   ├── app/
│   │   ├── api/            # FastAPI routers (articles, categories, sources, bookmarks, health, admin)
│   │   ├── core/           # Config, async SQLAlchemy database, logging, Clerk JWT security
│   │   ├── jobs/           # refresh_news.py, digest_job.py
│   │   ├── middleware/     # Rate limiting
│   │   ├── models/         # SQLAlchemy ORM models
│   │   ├── schemas/        # Pydantic schemas
│   │   └── services/       # fetch_news.py, classify.py, deduplicate.py, summarize.py, credibility.py
│   ├── tests/              # pytest unit tests (test_pipeline.py)
│   ├── requirements.txt
│   └── requirements-dev.txt
├── database/               # schema.sql, indexs.sql, seed_sources.sql
├── docs/
│   ├── screenshots/        # Production screenshots
│   ├── PROJECT_AUDIT.md
│   ├── api-spec.md
│   ├── architecture.md
│   └── setup.md
└── frontend/frontend/      # Next.js 15 App Router application
    ├── src/
    │   ├── app/            # Pages (/, /admin, /archive, /bookmarks, /category/[slug], /search, /sources, /sign-in, /sign-up)
    │   ├── components/     # UI, layout, news cards/drawers, skeletons
    │   ├── hooks/          # useArticles, useBookmarks, useToast
    │   └── lib/            # API client, constants, utils
    └── package.json
```

---

## Local Installation & Setup

### Backend (Windows PowerShell)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt -r requirements-dev.txt
Copy-Item .env.example .env
# Edit .env with your PostgreSQL DATABASE_URL
uvicorn app.main:app --reload --port 8000
```

### Frontend (Windows PowerShell)
```powershell
cd frontend\frontend
npm install
Copy-Item env.example .env.local
# Edit .env.local with NEXT_PUBLIC_API_URL=http://localhost:8000 and Clerk keys
npm run dev
```

---

## Environment Variables (Placeholders)

### Backend (`backend/.env`, see `backend/.env.example`)
```env
APP_ENV=development
APP_PORT=8000
CORS_ORIGINS=http://localhost:3000
DATABASE_URL=postgresql+asyncpg://user:password@host:5432/news_intel
CLERK_SECRET_KEY=sk_test_your_clerk_secret_key
NEWSAPI_KEY=optional_newsapi_key
GOOGLE_FACTCHECK_API_KEY=optional_factcheck_key
OPENAI_API_KEY=optional_openai_key
```

### Frontend (`frontend/frontend/.env.local`, see `frontend/frontend/env.example`)
```env
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_your_clerk_publishable_key
CLERK_SECRET_KEY=sk_test_your_clerk_secret_key
```

---

## API Documentation

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Public | Database connectivity & latest fetch status |
| `GET` | `/api/v1/articles/latest` | Public | Paginated latest articles (`hours`, `category`, `page`, `page_size`) |
| `GET` | `/api/v1/articles/search` | Public | Title search (`q`, `category`, `page`, `page_size`) |
| `GET` | `/api/v1/articles/archive` | Public | Date-based archive (`date=YYYY-MM-DD`, `category`) |
| `GET` | `/api/v1/articles/{id}` | Public | Article detail & related cluster coverage |
| `GET` | `/api/v1/categories` | Public | Category list with article counts |
| `GET` | `/api/v1/sources` | Public | Publisher reliability directory |
| `GET` | `/api/v1/bookmarks` | Clerk JWT | List user's bookmarked articles |
| `POST` | `/api/v1/bookmarks` | Clerk JWT | Bookmark an article |
| `DELETE` | `/api/v1/bookmarks/{article_id}` | Clerk JWT | Remove a bookmark |
| `POST` | `/api/v1/jobs/refresh` | Public | Queue news ingestion pipeline |
| `GET` | `/api/v1/admin/stats` | Public | Pipeline & article statistics |
| `GET` | `/api/v1/admin/fetch-runs` | Public | Recent ingestion run history |

---

## Testing

- **Backend Unit Tests**:
  ```powershell
  cd backend
  .\.venv\Scripts\pytest.exe -v
  ```
  Result: **8/8 passed** (`test_pipeline.py`).
- **Frontend Type-Check & Build**:
  ```powershell
  cd frontend\frontend
  npm run type-check
  npm run build
  ```
  Result: **0 TypeScript errors**, all 11 Next.js routes built cleanly.
- **Production Verification**:
  - `GET https://newsintel-api-2mtw.onrender.com/api/v1/health` → `200 OK` (`"db_connected": true`)
  - `GET https://newsintel-api-2mtw.onrender.com/api/v1/articles/latest?hours=48&page_size=5` → `200 OK` (`total: 141`)
  - Live frontend at `https://news-intelligence-dashboard-two.vercel.app/` verified in Chrome with **0 console errors** and real articles displayed.

---

## Screenshots

### Homepage (Live Production Feed)
![NewsIntel Homepage](docs/screenshots/homepage.png)
*Live editorial feed displaying real ingested articles, freshness KPIs, category pills, and 6h/24h/48h filters.*

### Category Browsing (`/category/ai`)
![NewsIntel Category](docs/screenshots/category.png)
*Category-filtered feed view with freshness window controls.*

### Search (`/search`)
![NewsIntel Search](docs/screenshots/search.png)
*Full-text article search backed by FastAPI and PostgreSQL.*

### Archive (`/archive`)
![NewsIntel Archive](docs/screenshots/archive.png)
*Date-based historical article archive.*

### Sources Directory (`/sources`)
![NewsIntel Sources](docs/screenshots/sources.png)
*Publisher reliability directory with credibility scores.*

### Sign-In (`/sign-in`)
![NewsIntel Sign-In](docs/screenshots/signin.png)
*Clerk authentication sign-in page.*

---

## Deployment

- **Frontend**: Deployed on **Vercel** (`Root Directory: frontend/frontend`) with `NEXT_PUBLIC_API_URL` pointing to Render.
- **Backend**: Deployed on **Render** (`Root Directory: backend`, `uvicorn app.main:app --host 0.0.0.0 --port $PORT`).
  - *Note*: Render's free tier spins down after inactivity, so the first request after idle may experience a ~30-second cold start.
- **Database**: Managed **Neon PostgreSQL** (`postgresql+asyncpg://...`).

---

## Limitations & Future Improvements

- **Clerk Live Auth**: Sign-up/sign-in and bookmark persistence are implemented and compile cleanly, but live end-to-end auth testing in production is pending.
- **Admin Endpoint Auth**: `/api/v1/admin/*` and `/api/v1/jobs/*` should be restricted to admin roles in production.
- **Distributed Scheduler Lock**: Add a PostgreSQL advisory lock if scaling beyond a single backend worker.

---

## Author

- **Owner**: Vedha Sri Dumpati
- **Repository**: https://github.com/VedhaSriD/news-intelligence-dashboard
