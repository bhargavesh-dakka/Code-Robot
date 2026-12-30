# AI Engineering Arcade

A retro "Arcade CRT" game that teaches AI engineering: a Duolingo-style level path per world → lesson + quiz → XP, hearts, streaks and badges → boss battle per world, plus a split-screen hands-on lab for every topic and a skippable placement quiz.

- **Frontend:** Next.js (App Router, TypeScript, Tailwind) in `frontend/`
- **Backend:** FastAPI + SQLAlchemy/Alembic (SQLite or Postgres) in `backend/`
- **Content:** Markdown/YAML files in `content/` (no code changes to add a concept)
- **Design / plan:** `docs/superpowers/`

Status: the engine is complete and the **Python and Dev Foundations (15), LLMs (26) and RAG (21) worlds are fully authored**. Every topic has a full lesson (what / why / when / how / types / worked example / mistakes / takeaways), a quiz, and a lab with a coding sandbox; the other 6 worlds are locked stubs listing their concept names (244 concepts in total, from the source PDF). Content was written from fetched primary sources and then fact-checked by an independent second pass (each lesson carries `sources` and `last_verified`), but a subject-matter human review is still recommended before a public launch. Real-mode labs and hosting: see `docs/real-mode-providers.md` and `docs/DEPLOY.md`. Authoring rules: `docs/content-authoring-guide.md`; curriculum and prerequisite graphs: `docs/content-curriculum-llms-rag.md`, `docs/content-curriculum-python.md`.

### The lab sandbox

Each lab page has a **guide on the left** (goal, background, a walkthrough, hints revealed one at a time) and a **sandbox on the right** (Run, Check answer, Reset, show the solution). LLMs and RAG labs are **JavaScript**; Python-world labs are **Python**, run with Pyodide (CPython compiled to WebAssembly). Learner code runs only in the browser, in a dedicated Web Worker served with a Content-Security-Policy (`frontend/public/sandbox/worker.js` and `python-worker.js`, headers in `frontend/next.config.ts`): the JavaScript worker forbids all network access; the Python worker may only read same-origin files (its runtime) and has `fetch`, `XMLHttpRequest` and `WebSocket` removed. Time limits (2 s JavaScript, 5 s Python) stop endless loops. **No learner code runs on the server.** Sandbox results are practice: the server records completion for a badge but cannot verify it, and no XP is awarded.

The Pyodide runtime (about 13 MB, downloaded by the learner's browser once and then cached) comes from the `pyodide` npm package. `npm run dev` and `npm run build` copy it into `frontend/public/sandbox/pyodide/` (git-ignored) via `frontend/scripts/copy-pyodide.mjs`.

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
npm run test:e2e           # Playwright play-through, sandbox and axe accessibility scans
```

`backend/tests/test_lab_solutions.py` runs every lab's solution and starter code through the same core as the browser sandbox and fails if a solution does not pass all its tests or a starter is already solved: JavaScript labs through Node.js (`scripts/check-labs.mjs`, needs Node), Python labs through real CPython (`scripts/check-python-labs.py`, sharing `frontend/public/sandbox/py_runner.py` with the browser). If port 8000 or 3100 is busy, set `E2E_BACKEND_PORT` / `E2E_FRONTEND_PORT` for the browser tests.

## Adding content

- Concept: `content/concepts/<world>/<id>.md` (YAML front matter: `id, world, title, prerequisites, difficulty, lab, sources, last_verified, questions`, then the Markdown lesson). Add its id to the world's `concepts` list in `content/worlds/<world>.yaml`.
- Lab: `content/labs/<concept-id>-lab.yaml`, referenced from the concept's `lab:`. Every concept has one, with a verified sandbox; see the sandbox rules in `docs/content-authoring-guide.md`.
- Every lesson needs `sources` and `last_verified`. Question ids must be unique across the whole catalog (including lab steps).

## Security notes

- Correct answers never leave the server; grading is server-side.
- No learner code is executed on the server.
- Players are anonymous: an httpOnly `player_id` cookie; progress is keyed by it. Tampered cookies just create a new player.
- Lesson Markdown is rendered with raw HTML disabled.

## Deploy (free: Render + Neon)

`Dockerfile` + `render.yaml` run both services in one free Render web service, with progress stored in a free Neon Postgres (Render's free disk is ephemeral). Setup steps, free-tier limits and what has not yet been verified are in [docs/DEPLOY.md](docs/DEPLOY.md). `ARCADE_DATABASE_URL` accepts SQLite (local default) or a `postgresql://` URL. **Nothing is deployed yet**: it needs your GitHub, Render and Neon accounts.
