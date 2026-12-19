# NewsIntel — Project Audit

## 1. Repository & Structure Status
- **Git repository**: `.git` is not initialized in the local workspace (`git status` fails with `not a git repository`).
- **Directory anomalies**:
  - `README.md/`, `env.example/`, `gitignore/`, `gitignore copy/` are directories containing files rather than root-level files.
  - `github/workflows/news-refresh.yml` is missing the leading dot (`.github/workflows/`).
  - `frontend/frontend/` is nested inside `frontend/`, while `frontend/package-lock.json` sits at `frontend/` instead of `frontend/frontend/`.
  - `frontend/frontend/env.local`, `eslintrc.json`, `gitignore` are missing leading dots.
  - `backend/app/` and all subpackages (`api/`, `core/`, `jobs/`, `middleware/`, `models/`, `schemas/`, `services/`) and `backend/tests/` use `init.py` instead of `__init__.py`, which breaks Python package imports unless fixed.

## 2. Existing Functionality
- **Backend (`backend/app/`)**:
  - FastAPI app (`main.py`) with CORS, `RateLimitMiddleware`, and `AsyncIOScheduler` (6h refresh, 08:00 UTC daily digest).
  - Async SQLAlchemy engine + session factory (`core/database.py`), Pydantic settings (`core/config.py`), Clerk JWT verification (`core/security.py`).
  - ORM models (`models/article.py`) and Pydantic schemas (`schemas/article.py`).
  - API routers for articles, categories, sources, bookmarks, health, and admin.
  - Services: `fetch_news.py` (NewsAPI + RSS), `classify.py`, `deduplicate.py` (4-layer deduplication), `summarize.py`, `credibility.py`, `telegram_notifier.py`.
- **Frontend (`frontend/frontend/`)**:
  - Next.js 15.1.0 App Router + React 19 + TypeScript + Tailwind CSS + Motion + Clerk (`@clerk/nextjs` 6.9.0).
  - Pages: Homepage (`/`), Category (`/category/[slug]`), Search (`/search`), Archive (`/archive`), Bookmarks (`/bookmarks`), Sources (`/sources`), Auth (`sign-in`, `sign-up`).
  - Components: `Navbar`, `Footer`, `ArticleCard`, `ArticleDrawer`, `BreakingTicker`, `CategoryBar`, `FeaturedCard`, `FreshnessFilter`, skeletons, UI states.
- **Database (`database/`)**:
  - `schema.sql`, `indexs.sql` (typo in filename), `seed_sources.sql`.

## 3. Partially Implemented / Broken / Missing Functionality
- **Broken `GET /api/v1/articles/latest`**: Currently returns a hardcoded `"NewsIntel API Working"` demo response instead of querying PostgreSQL.
- **Python package `__init__.py` files**: Named `init.py` throughout `backend/app/` and `backend/tests/`.
- **GDELT ingestion**: Not yet implemented in `fetch_news.py` (only NewsAPI and 5 RSS feeds).
- **Deduplication**:
  - `numpy` is imported in `deduplicate.py` (`np.exp`, `np.log`) but `numpy` is not in `requirements.txt` (can use standard `math.exp`, `math.log`).
  - URL normalization in `fetch_news.py` does not strip trailing slashes or normalize `www.`/scheme variations.
  - Headline normalization in `fetch_news.py` (`re.sub(r"[^a-z0-9 ]", "", ...)`) does not normalize Unicode (e.g. `unicodedata.normalize("NFKC", ...)`) or collapse whitespace.
  - False-positive protection in `build_clusters()` does not check conflicting context/entities or categories.
- **Story Coverage Intelligence**: `GET /api/v1/articles/{id}` needs verification for returning all related coverage in the cluster; frontend lacks a dedicated Story Detail / Coverage Comparison view or enhanced drawer.
- **Fact-checking**: `credibility.py` needs verification for distinct states (`matching_fact_check_found`, `no_matching_fact_check_found`, `fact_check_unavailable`) and exposing review publisher, URL, rating, and date.
- **Admin / Pipeline Monitoring**: `routes_admin.py` is unprotected; frontend has no admin-only pipeline monitoring page.
- **Scheduler reliability**: No distributed lock / advisory lock to prevent overlapping or multi-worker duplicate executions.
- **Tests**: `backend/tests/` only has `conftest.py` and `init.py` — no actual unit or integration tests exist.
- **Frontend**: Uses `MOCK_ARTICLES` fallback in `lib/api.ts` when backend fails; needs explicit Demo Mode banner/indicator when `isDemo` is true, plus full verification of all pages against the real backend.

## 4. Security Issues
- `routes_admin.py` has no authentication/authorization check.
- `POST /api/v1/jobs/refresh` and `POST /api/v1/jobs/digest` have no authentication/authorization check.
- `core/security.py` fetches Clerk JWKS on every request without caching and without issuer/audience validation.

## 5. Prioritized Implementation Plan
1. **Stage 2 — Structure & Dependencies**: Fix `init.py` -> `__init__.py`, fix `numpy` dependency (use `math`), set up Python `.venv` and install backend deps, verify frontend `npm install` & `package-lock.json` in `frontend/frontend/`.
2. **Stage 3 & 4 — Database, Ingestion & Deduplication**: Verify PostgreSQL / SQLite test setup, implement GDELT + expanded RSS ingestion, enhance 4-layer deduplication, credibility/fact-checking, and summarization.
3. **Stage 5 — API Completion**: Replace hardcoded `/api/v1/articles/latest` with real DB query, secure admin/job endpoints, improve JWKS caching.
4. **Stage 6 — Frontend Integration**: Connect all pages to real backend, add explicit Demo Mode banner, add Story Coverage detail, add admin-only Pipeline Monitoring page.
5. **Stage 7 & 8 — Testing & Localhost Verification**: Write and run backend unit/integration tests, frontend build/type-check, and verify localhost end-to-end.
6. **Stage 9–12 — Deployment, Verification, GitHub & Final Report**: Deploy frontend (Vercel) & backend (Render/Railway) with managed PostgreSQL, verify production URLs, capture screenshots, update docs, push to GitHub, and write `docs/FINAL_IMPLEMENTATION_REPORT.md`.
