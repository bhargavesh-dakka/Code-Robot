# AI Engineering Arcade

A retro "Arcade CRT" game that teaches AI engineering: world map → lesson + quiz → XP, hearts, streaks and badges → boss battle per world, plus guided mini-labs and a skippable placement quiz.

- **Frontend:** Next.js (App Router, TypeScript, Tailwind) in `frontend/`
- **Backend:** FastAPI + SQLAlchemy/Alembic (SQLite) in `backend/`
- **Content:** Markdown/YAML files in `content/` (no code changes to add a concept)
- **Design / plan:** `docs/superpowers/`

Status: the engine is complete and the **LLMs (26 concepts) and RAG (21 concepts) worlds are fully authored**, with 2 labs each; the other 7 worlds are locked stubs listing their concept names (244 concepts in total, from the source PDF). Content is authored and fact-checked against primary sources (each lesson carries `sources` and `last_verified`), but a subject-matter human review is still recommended before a public launch. Real-mode labs and hosting: see `docs/real-mode-providers.md`. Authoring rules: `docs/content-authoring-guide.md`; curriculum and prerequisite graph: `docs/content-curriculum-llms-rag.md`.

## Run locally (Windows PowerShell)

```powershell
# Backend (first time)
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -e ".[dev]"
python -m uvicorn app.main:create_app --factory --reload --port 8000   # note: --factory, and app.main:create_app (not app:main)

# Frontend (second terminal)
cd frontend
npm install
npm run dev          # http://localhost:3000, proxies /api/* to the backend
```

Git Bash: activate with `source .venv/Scripts/activate`.

Environment (prefix `ARCADE_`): `ARCADE_CONTENT_DIR`, `ARCADE_DATABASE_URL` (default `backend/arcade.db`), `ARCADE_COOKIE_SECURE`. The frontend reads `API_ORIGIN` (default `http://127.0.0.1:8000`) **at build time** for its `/api` rewrite.

## Validate content

```powershell
cd backend
python -m app.cli validate            # lists every problem; warns on lessons verified > 180 days ago
```

## Tests

```powershell
.\run-tests.ps1            # backend (pytest -W error, workspace-local temp dir)
cd frontend
npm run lint; npm test     # unit/component tests
npm run test:e2e           # Playwright play-through + axe accessibility scans
```

## Adding content

- Concept: `content/concepts/<world>/<id>.md` (YAML front matter: `id, world, title, prerequisites, difficulty, lab, sources, last_verified, questions`, then the Markdown lesson). Add its id to the world's `concepts` list in `content/worlds/<world>.yaml`.
- Lab: `content/labs/<id>.yaml`, referenced from the concept's `lab:`.
- Every lesson needs `sources` and `last_verified`. Question ids must be unique across the whole catalog (including lab steps).

## Security notes

- Correct answers never leave the server; grading is server-side.
- No learner code is executed on the server.
- Players are anonymous: an httpOnly `player_id` cookie; progress is keyed by it. Tampered cookies just create a new player.
- Lesson Markdown is rendered with raw HTML disabled.

## Deploy (free: Render + Neon)

`Dockerfile` + `render.yaml` run both services in one free Render web service, with progress stored in a free Neon Postgres (Render's free disk is ephemeral). Setup steps, free-tier limits and what has not yet been verified are in [docs/DEPLOY.md](docs/DEPLOY.md). `ARCADE_DATABASE_URL` accepts SQLite (local default) or a `postgresql://` URL. **Nothing is deployed yet**: it needs your GitHub, Render and Neon accounts.
