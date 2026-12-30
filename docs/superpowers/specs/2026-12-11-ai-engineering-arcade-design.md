# AI Engineering Arcade — Design

Date: 2026-12-11
Status: approved v2 (builder check done, user answers folded in)

## Intent and why

A gamified, retro-themed web app that teaches AI engineering from scratch. The source material is a PDF ("AI Engineering Topics", Jam with AI) listing **244 concepts in 9 areas**. The PDF contains only topic names, no explanations, so **all lesson, quiz and lab content is authored new** for this product.

Audience: the general public, from complete beginners to working professionals. Beginners need a gentle on-ramp; professionals need to skip what they know. Because strangers will trust the lessons, accuracy and freshness matter more than volume.

## Goals

- A complete, playable game loop: world map → concept level (lesson + quiz) → XP, hearts, streaks, badges → boss battle per world.
- All 9 areas present as "worlds" on the map; locked/"coming soon" worlds are visible so the scope is clear.
- First release ships a few worlds fully authored (proposed: **LLMs** and **RAG**; builder may swap if content readiness differs). The remaining concepts are added later by adding content files, with no code changes.
- Prerequisite-aware ordering and a placement quiz so professionals can skip ahead. The PDF order is a list, not a learning order; the ordering is a design decision to be authored.
- Guided mini-labs (see Labs).
- Every lesson shows a "last verified" date and source link(s).
- Anonymous play first; optional accounts later, with no rewrite.

## Non-goals (first release)

- Accounts, login, leaderboards (planned for later; design must not block them).
- Running learner-written code on the server.
- Hosting an LLM for learners.
- A web admin/editor for content.
- Covering all 244 concepts at full depth.

## Anti-goals

- Lessons that are wrong or stale. A fun app teaching outdated material is a failure.
- Any path where a learner's LLM API key is sent to or stored on our server.
- Retro styling that hurts readability of long lessons.
- A design where adding concept #100 requires code changes.

## Constraints

- Frontend: **Next.js** (React). Backend: **Python** with a **venv**.
- Use current documentation; do not assume APIs. Versions checked on 2026-12-11 against npm/PyPI:
  - Next.js 16.5.1 (requires Node ≥ 20.9), React 19.3.1, Tailwind CSS 4.3.5, TypeScript 7.0.2, TanStack Query 5.108.7.
  - FastAPI 0.167.0, Uvicorn 0.56.0, Pydantic 2.14.4, pydantic-settings 2.16.4, SQLAlchemy 2.1.10, Alembic 1.20.1, PyYAML 6.0.4, pytest 9.2.0, httpx 0.29.0 (Python ≥ 3.11 for several).
  - Dev machine: Python 3.14.6, Node 26.14.0, npm 11.21.3.
  - The builder must re-check each library's official docs (and changelogs for major bumps, e.g. TypeScript 7, SQLAlchemy 2.1, Next 16) before writing code against it, rather than relying on memory.
- Windows dev environment (PowerShell / Git Bash).
- **Public site, hosted on one platform that runs both the Next.js app and the Python API** (user's choice: "C"). **GitHub Pages is not used**: it serves static files only and cannot run FastAPI. The specific host is chosen by the builder after checking current free/cheap tier terms and **proposed to the user for approval before any deployment**. Prefer a containerised setup (Docker) so the host stays swappable. The browser should talk to the API on the **same origin** (e.g. Next.js rewrites/reverse proxy for `/api/*`), which keeps the anonymous-player cookie simple and avoids cross-site cookie blocking.
- Content authoring: **Claude drafts all lessons, quizzes and labs and checks each against current official documentation**, recording sources and dates. A subject-matter human review of each world before public launch is **recommended, not required** by the user.

## Approaches considered

- **A. Content as files, Python API in front (chosen).** Concepts are Markdown/YAML files in the repo; FastAPI loads and validates them, serves them, grades answers and stores anonymous progress; Next.js is a thin UI. Cheapest, simplest, content reviewed in git like code. Cost: content edits need a redeploy.
- **B. Content in a database with an admin editor.** Non-developers can edit without redeploying, but a large up-front build (editor, permissions, versioning) and loses git review for accuracy. Rejected as overkill now.
- **C. Content inside Next.js (MDX), Python only for grading/labs.** Fast static pages but a thin backend, game rules split across two places, content harder to reuse. Rejected.

## Design

### Architecture

```
Browser (Next.js, Arcade CRT UI)
   │  HTTPS/JSON
   ▼
FastAPI (Python, venv)
   ├─ Content loader: reads content/*.md|yaml, validates with Pydantic at startup
   ├─ Game rules: XP, hearts, streaks, unlocks, badges, grading
   └─ Progress store (SQL DB) keyed by anonymous player_id
```

- Repo layout (proposed): `frontend/` (Next.js), `backend/` (FastAPI, `.venv`), `content/` (concept files), `docs/`.
- **Content files:** one file per concept with front-matter: id, world, title, prerequisites, difficulty, lesson body, quiz questions, optional lab reference, `sources`, `last_verified`. The loader fails startup on invalid or dangling prerequisite references. A CI/validation script reports concepts missing sources or past a staleness threshold.
- **Anonymous identity:** server issues a random player ID on first visit, held in an httpOnly cookie (builder to confirm cookie vs. header approach given cross-origin dev setup). All progress rows reference `player_id`. A later optional account attaches to an existing `player_id` (claim, not migrate).
- **Grading is server-side.** The client never receives correct answers with the question payload.
- **Database:** SQL via SQLAlchemy + Alembic migrations. SQLite for dev and early production; schema must be portable to Postgres.
- **API surface (indicative):** world map and unlock state; concept detail; submit answer; submit lab step; progress/profile; placement quiz.

### Game loop

- A **world** = one of the 9 areas. A **level** = one concept: short lesson card, then a quiz (multiple choice, ordering, fill-in-the-blank, match pairs).
- Hearts are lost on wrong answers; XP and streaks on correct ones. Failing a level costs only time/hearts, never progress already earned. Hearts refill over time or on lesson review (builder to propose exact rules; goal: motivating, not punishing, since beginners are a core audience).
- A **boss battle** per world mixes questions across its concepts; beating it earns a world badge.
- **Placement quiz** at start (skippable) estimates level and pre-completes or unlocks concepts for experienced users.

### Mini-labs

- **Simulated mode (default, beginners):** structured exercises such as arranging code blocks, filling blanks, or wiring pipeline steps in order. The backend grades by comparing to the expected structure. **No learner code is executed on the server.** Output shown to the learner comes from scripted/mock model responses.
- **Real mode (opt-in):** the same lab runs against a real model using the learner's own API key (e.g. a free-tier provider). The call is made **from the learner's browser to the provider**; the key lives only in browser memory/storage and is never sent to our server. Provider choice and CORS feasibility are for the builder to verify against current provider docs; if browser-direct calls are not viable for a provider, that provider is dropped from real mode rather than routing keys through our server.
- First release includes a small number of labs in the worlds shipped (e.g. one per RAG/LLM theme); the lab format must be reusable.

### Visual design — Arcade CRT (chosen by user)

Black background, neon green primary with magenta accents and glow, scanlines/CRT feel, monospace/pixel headings. Lesson body text uses a highly readable font and good contrast; CRT effects must not reduce legibility and should be toggleable (also respect `prefers-reduced-motion`). HUD: XP bar, hearts, streak. Screens: title/"PRESS START", world map, level (lesson → quiz), boss battle, results, profile/badges.

### Accessibility and quality

Keyboard-navigable play, sufficient contrast, reduced-motion support, screen-reader-friendly quiz markup. Backend: pytest tests for grading, unlock logic, content validation. Frontend: component tests for game screens plus at least one end-to-end play-through (framework per builder, from current docs).

## Decided by the user

Public audience beginners→professionals; lessons + quizzes + guided mini-labs; Arcade CRT look; anonymous first, optional account later; labs: simulated by default plus opt-in real mode with user's own key; Approach A (content as files, Python API); Next.js + Python venv; use latest documentation; Claude authors the content; public site on a single host that runs both services (not GitHub Pages).

## My calls (please check)

- First worlds to fully author: LLMs and RAG. **Done (2026-12-25):** 47 lessons (about 28,600 words), 3 quiz questions per concept (some 4), 4 labs. Each lesson was written from fetched primary sources, then independently fact-checked by a second pass that re-fetched the sources and fixed 20 over-claims or answer-key issues. A human subject-matter review is still recommended before launch.
- Source-PDF correction (2026-12-25): the world manifests had three names rotated between worlds by a two-column extraction error. Per the PDF's numbered lists, Hallucinations belongs to LLMs; Agentic RAG, Citations and Recall@k belong to RAG; RAG vs Fine-tuning, Cost Optimization and CDNs belong to AI System Design. Fixed, and pinned by `backend/tests/test_real_content.py`.
- Placement quiz and prerequisite ordering are my addition. The placement quiz **reuses existing quiz questions** and covers only shipped worlds.
- I author the prerequisite graph for the shipped worlds. The other 7 worlds appear as **locked stubs** showing world name and concept names copied from the PDF into `content/` (the PDF itself is not read at runtime). This replaces any earlier wording implying ordering was left to the builder.
- Labs: **2 per shipped world**, three exercise types (arrange code blocks, fill blanks, order pipeline steps), one reusable lab schema. Drag-and-drop must have a keyboard-accessible alternative. **Superseded (2026-12-28, user request):** every concept now has one lab with a **coding sandbox**; see the next bullets.
- User-requested expansion (2026-12-28): (1) every lesson follows a fixed structure (what / why / when / how / types and variants / worked example / common mistakes / key takeaways, about 700-1400 words), enforced by tests; (2) every lab page is a **split view**: guidance and hints on the left, a JavaScript sandbox on the right. Learner code runs **only in the browser**, in a dedicated Web Worker whose response carries a `default-src 'none'` Content-Security-Policy (no network), with a 2 s time limit; it never runs on the server, which keeps the spec's "no learner code on the server" rule. Sandbox results are practice only (a badge, no XP): the server cannot verify browser-run code. JavaScript was chosen over Python because running Python in the browser needs a roughly 10 MB runtime download. Every lab's solution and starter are checked automatically (`scripts/check-labs.mjs`, `backend/tests/test_lab_solutions.py`): the solution must pass every test and the starter must pass at most half. (3) The world screen is a Duolingo/Candy-Crush-style level path with collapse and zoom controls. (4) **Python world (2026-12-30, user request: "python is locked"):** the 15 Python and Dev Foundations concepts are authored and live, with **Python sandboxes** run by Pyodide (CPython compiled to WebAssembly) served from our own origin and loaded only in the learner's browser, in its own Web Worker (CSP: same-origin only, plus `'wasm-unsafe-eval'`; `fetch`/`XMLHttpRequest`/`WebSocket` removed; 5 s limit, worker restarted on timeout). This supersedes the earlier "JavaScript over Python" choice for that world: the roughly 13 MB runtime is downloaded once per learner and cached, and is not bundled into the app's JS. Tool topics (Git, uv, Ruff, mypy, Claude Code, terminal) are honest simulations in plain Python; the lesson teaches the real tool. Python labs are verified under real CPython (`scripts/check-python-labs.py`) using the same runner file the browser loads (`frontend/public/sandbox/py_runner.py`).
- **Real mode is in the first release only for providers that work directly from the browser** (verified against current provider docs). If none does, ship simulated-only and state that plainly; never route keys through our server.
- SQLite + SQLAlchemy/Alembic for storage, on a persistent volume at the chosen host; switch to Postgres if the host lacks persistent disk.
- "Last verified" dates and source links on every lesson.
- Mixed question types listed above; hearts system.
- Pinned versions: the builder may **downgrade** a library if the latest blocks something, and must record the change and reason in this doc.
  - Recorded deviation (2026-12-12): dev dependency `httpx 0.29.0` replaced by `httpx2 2.18.1`. Starlette 1.10.0's `TestClient` emits a deprecation warning with `httpx`; `httpx2` (listed in Starlette's own `full` extra) keeps test output clean.
  - Recorded deviation (2026-12-25): frontend uses TypeScript 6.0.3 instead of 7.0.2 because `eslint-config-next` 16.5.3 requires TypeScript `<6.1`; Next.js 16.5.3 (latest patch) instead of 16.5.1; TanStack Query not used (plain fetch); fonts via `@fontsource` (Press Start 2P headings, Atkinson Hyperlegible body) so builds work offline.
- Game balance defaults (builder's call, tunable in `backend/app/game/rules.py`): 5 hearts, +1 heart per 30 minutes, 10 XP first try / 5 XP retry, 100 XP per level, boss = up to 10 questions, pass at 80%, 50 XP once per world badge. Labs cost no hearts and give no XP; placement completes concepts without XP.
- Real mode ships for **Groq (free tier)** and **OpenAI** only; see `docs/real-mode-providers.md` for the CORS evidence and what remains unverified without a key.
- Hosting (user approved "free", 2026-12-26): Render free Docker web service + Neon free Postgres. Fly.io was recommended earlier but needs a card; Render's free disk is ephemeral and its free Postgres expires after 30 days, hence the external Neon database. The spec's "switch to Postgres if the host lacks a persistent disk" clause applies. See `docs/DEPLOY.md`.
- Folder layout and the specific supporting libraries above.

## Left to the builder

Exact game balance numbers, question schema details, cookie mechanics, UI component library choice (if any), testing frameworks, the specific hosting platform (subject to user approval), content authoring order within a world, and the staleness threshold for "last verified".
