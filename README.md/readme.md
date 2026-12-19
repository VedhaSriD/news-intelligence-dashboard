# 🌐 NewsIntel — Global News Intelligence Dashboard

> A production-grade full-stack news aggregation platform with AI-powered deduplication,
> credibility scoring, and a clean editorial dashboard.

**Stack:** Next.js 15 · FastAPI · PostgreSQL · Clerk · Motion for React · GitHub Actions

---

## Features

- **Verified news feed** — refreshed every 6 hours from NewsAPI + RSS
- **4-layer deduplication** — URL normalization → fuzzy clustering → winner selection
- **Credibility scoring** — per-source trust scores + freshness decay
- **9 categories** — AI, Technology, Education, Politics, Business, Startups, World, Sports, Health
- **Search** — full-text across titles
- **Archive** — browse news by date
- **Bookmarks** — save articles (Clerk auth required)
- **Breaking ticker** — scrolling live alerts
- **Article drawer** — credibility bars, fact check status, source cluster count
- **Demo mode** — runs with mock data when API is offline

---

## Quick Start

```bash
# 1. Database
createdb news_intel
psql news_intel < database/schema.sql
psql news_intel < database/indexes.sql
psql news_intel < database/seed_sources.sql

# 2. Backend
cd backend
cp .env.example .env          # fill in NEWSAPI_KEY, DATABASE_URL, CLERK_SECRET_KEY
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# 3. Frontend
cd frontend
cp .env.example .env.local    # fill in NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY, NEXT_PUBLIC_API_URL
npm install
npm run dev
```

See **[docs/setup.md](docs/setup.md)** for full instructions.

---

## Docker (one command)

```bash
# Starts Postgres + backend in containers
# Add your API keys to backend/.env first
docker compose up --build
```

The `docker-compose.yml` in the project root runs:
- `postgres` on port 5432 (with schema auto-applied)
- `backend` on port 8000

Run the frontend separately with `npm run dev` in `frontend/`.

---

## Project Structure