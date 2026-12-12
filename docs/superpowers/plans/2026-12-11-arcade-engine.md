# AI Engineering Arcade — Engine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the playable game engine (content loader, grading, game rules, anonymous progress API, Arcade CRT frontend, labs, placement quiz) with a small sample world, ready for real content to be dropped in.

**Architecture:** Content lives as files in `content/`; FastAPI validates and serves them, grades answers server-side and stores anonymous progress in SQLite keyed by a cookie player ID; Next.js is a thin retro UI that reaches the API same-origin through rewrites.

**Tech Stack:** Next.js, React, Tailwind CSS, TypeScript; FastAPI, Pydantic, SQLAlchemy, Alembic, PyYAML, pytest, httpx.

**Spec:** `docs/superpowers/specs/2026-12-11-ai-engineering-arcade-design.md`

**Scope note:** The spec's first release also includes fully authored LLMs and RAG worlds, and a public deployment. Those are **separate follow-on plans** (content authoring; hosting). This plan ends with a working engine, 9 world manifests, and one small *sample* world (3 concepts + 1 lab) that proves the loop. Writing the plans separately keeps each deliverable testable on its own.

## Global Constraints

- Frontend Next.js, backend Python with a **venv** (`backend/.venv`).
- **Verify every library against its current official docs before coding against it; do not rely on memory.** Versions checked 2026-12-11: Next.js 16.5.1 (Node ≥ 20.9), React 19.3.1, Tailwind CSS 4.3.5, TypeScript 7.0.2, TanStack Query 5.108.7; FastAPI 0.167.0, Uvicorn 0.56.0, Pydantic 2.14.4, pydantic-settings 2.16.4, SQLAlchemy 2.1.10, Alembic 1.20.1, PyYAML 6.0.4, pytest 9.2.0, httpx 0.29.0 (Python ≥ 3.11). Dev machine: Python 3.14.6, Node 26.14.0, npm 11.21.3.
- A pinned version may be **downgraded** if the latest blocks something; record the change and reason in the spec's "My calls" section.
- Windows dev environment (PowerShell / Git Bash).
- Anonymous play first; progress keyed by `player_id`; accounts later must be an add-on, not a rewrite.
- **Correct answers are never sent to the client** with question payloads; grading is server-side.
- **No learner code is executed on the server.**
- A learner's API key is **never sent to or stored on our server**.
- Arcade CRT look: black background, neon green primary, magenta accent, scanlines; CRT effects toggleable and disabled under `prefers-reduced-motion`; lesson text in a highly readable font.
- Every lesson carries `sources` and `last_verified`.
- Adding a concept must need **no code changes**.
- 244 concepts across 9 worlds (counts: Python and Dev Foundations 15, LLMs 26, RAG 21, AI System Design 27, AI Agents 43, Backend 28, Evals 33, AI Security 24, Deployment 27), from `ai-engineering-concepts.pdf` in the repo root.

## Review Focus

Inputs the spec implies but no feature task would otherwise exercise (each is pinned by a test in the owning task):

1. A browser with no cookie, or a tampered/unknown `player_id` cookie → a fresh player is created; never a 500 or another player's data (Task 6).
2. Answers submitted for a question that doesn't exist, or of the wrong shape for its type (e.g. a string for an ordering) → 4xx with a clear error, no heart lost, no crash (Tasks 4, 7).
3. Answering while at 0 hearts, and double-submitting the same correct answer → no XP farming, no negative hearts (Tasks 5, 7).
4. Content files with dangling prerequisites, prerequisite cycles, duplicate ids or missing sources → startup fails with an error listing **every** problem (Task 2).
5. Hostile text in lessons/answers (HTML/script tags) → rendered as text, never executed (Task 10).

---

## File Structure

```
content/
  worlds/<world_id>/world.yaml            # World manifest
  worlds/<world_id>/concepts/<id>.md      # YAML front matter + Markdown lesson
  labs/<lab_id>.yaml                      # Lab definition
backend/
  pyproject.toml, .venv/ (ignored)
  app/main.py, config.py
  app/content/models.py, loader.py
  app/game/grading.py, rules.py, placement.py
  app/db/models.py, session.py, store.py
  app/api/deps.py, routes_*.py
  alembic/, tests/
frontend/
  app/ (App Router), components/, lib/api.ts, tests/, e2e/
docs/
```

---

### Task 1: Repo, backend scaffold, health endpoint

**Files:**
- Create: `.gitignore`, `backend/pyproject.toml`, `backend/app/__init__.py`, `backend/app/main.py`, `backend/app/config.py`, `backend/tests/test_health.py`

**Interfaces:**
- Produces: `app.main.create_app(settings: Settings | None = None) -> FastAPI`; `app.config.Settings` (pydantic-settings) with `content_dir: Path`, `database_url: str`, `cookie_secure: bool`; `GET /api/health -> {"status": "ok"}`.

- [ ] **Step 1:** `git init`; write `.gitignore` covering `.venv/`, `node_modules/`, `.next/`, `.superpowers/`, `*.db`, `__pycache__/`.
- [ ] **Step 2:** Create the venv at `backend/.venv` and install dependencies per `pyproject.toml` (check each package's current install docs first).
- [ ] **Step 3: Write failing test** `test_health_returns_ok`: `TestClient(create_app()).get("/api/health")` → status 200, body `{"status": "ok"}`.
- [ ] **Step 4:** Run `pytest backend/tests/test_health.py -v`; expected FAIL (import error).
- [ ] **Step 5:** Implement `create_app` and `Settings` (env prefix `ARCADE_`). Use the app-factory pattern so tests can inject settings.
- [ ] **Step 6:** Run the test; expected PASS.
- [ ] **Step 7:** Commit `chore: backend scaffold with health endpoint`.

---

### Task 2: Content models and validating loader

**Files:**
- Create: `backend/app/content/models.py`, `backend/app/content/loader.py`, `backend/tests/test_content_loader.py`, `backend/tests/fixtures/content_*/` (small fixture trees)

**Interfaces:**
- Produces (`models.py`, all Pydantic v2):
  - `MultipleChoice(id, type="multiple_choice", prompt: str, options: list[str], correct: int)`
  - `Ordering(id, type="ordering", prompt: str, items: list[str])` — `items` stored in correct order
  - `FillBlank(id, type="fill_blank", prompt: str, accepted: list[str])` — prompt contains `___`
  - `MatchPairs(id, type="match_pairs", prompt: str, pairs: list[tuple[str, str]])`
  - `Question = Annotated[MultipleChoice | Ordering | FillBlank | MatchPairs, Field(discriminator="type")]`
  - `Source(title: str, url: str)`; `Difficulty = Literal["beginner","intermediate","advanced"]`
  - `Concept(id, world, title, prerequisites: list[str], difficulty: Difficulty, lesson_md: str, questions: list[Question], lab: str | None, sources: list[Source], last_verified: date)`
  - `World(id, title, order: int, status: Literal["live","locked"], concept_names: list[str], concepts: list[str])` — `concept_names` is the full PDF list; `concepts` the authored concept ids.
  - `Catalog(worlds: dict[str, World], concepts: dict[str, Concept], labs: dict[str, Lab])`
- Produces (`loader.py`): `load_catalog(content_dir: Path) -> Catalog`; `class ContentError(Exception)` with `.problems: list[str]`.
- `Lab` is defined in Task 8; until then `labs` is an empty dict.

- [ ] **Step 1: Write failing tests** (one per case, using fixture trees): `test_loads_valid_tree`; `test_dangling_prerequisite_reported`; `test_prerequisite_cycle_reported`; `test_duplicate_concept_id_reported`; `test_missing_sources_reported` (empty `sources` list); `test_all_problems_listed_together` (fixture with 3 distinct faults → `len(err.problems) == 3`); `test_question_ids_unique_across_catalog`; `test_front_matter_split_lesson_body`.
- [ ] **Step 2:** Run; expected FAIL.
- [ ] **Step 3:** Implement models and loader. Parse `<id>.md` as `---`-delimited YAML front matter plus Markdown body (PyYAML `safe_load` only). Cycle detection via DFS.
- [ ] **Step 4:** Run; expected PASS. Commit `feat: content models and validating loader`.

---

### Task 3: World manifests for all 9 areas and sample world

**Files:**
- Create: `content/worlds/<world_id>/world.yaml` ×9 (ids: `python-foundations`, `llms`, `rag`, `ai-system-design`, `ai-agents`, `backend`, `evals`, `ai-security`, `deployment`); sample concepts in `content/worlds/llms/concepts/` (`tokenization.md`, `context-windows.md`, `temperature-and-top-p.md`); `backend/tests/test_real_content.py`

**Interfaces:**
- Consumes: `load_catalog`.
- Produces: real content tree; `llms` has `status: live`, the other 8 `status: locked`.

- [ ] **Step 1: Write failing test** `test_real_catalog_loads` and `test_244_concepts_across_9_worlds`: `sum(len(w.concept_names) for w in catalog.worlds.values()) == 244` and per-world counts equal the Global Constraints list.
- [ ] **Step 2:** Run; expected FAIL.
- [ ] **Step 3:** Copy each world's concept names **verbatim and in order** from `ai-engineering-concepts.pdf` into `concept_names` (extract text with a PDF tool; do not retype from memory).
- [ ] **Step 4:** Write the 3 sample lessons: each short, ≥2 questions of differing types, ≥1 source URL **fetched and checked against its current page**, `last_verified` = date of checking. These are sample content, clearly marked `# SAMPLE` in front matter comments; the real LLMs world is a later plan.
- [ ] **Step 5:** Run; expected PASS. Commit `feat: world manifests and sample lessons`.

---

### Task 4: Grading and public question view

**Files:**
- Create: `backend/app/game/grading.py`, `backend/tests/test_grading.py`

**Interfaces:**
- Consumes: `Question` union.
- Produces:
  - `grade(question: Question, answer: object) -> bool` — raises `InvalidAnswer(ValueError)` if the answer's shape doesn't fit the type (MC: `int` in range; ordering: permutation of item indices as `list[int]`; fill_blank: `str`; match_pairs: `list[list[str]]` pairs).
  - `public_view(question: Question) -> dict` — no `correct`, no `accepted`; ordering items and match right-hand sides **shuffled deterministically** (seeded by question id) and never equal to the solved order.

- [ ] **Step 1: Write failing tests:** `test_mc_correct_and_wrong`; `test_ordering_correct_permutation`; `test_fill_blank_case_and_whitespace_insensitive` (`" Token "` accepted for `token`); `test_match_pairs_any_order`; `test_wrong_shape_raises_invalid_answer` (string for ordering, out-of-range int for MC, duplicate indices for ordering); `test_public_view_hides_answers` (serialized view contains no `correct`/`accepted` keys and ordering view ≠ solved order).
- [ ] **Step 2:** Run; expected FAIL.
- [ ] **Step 3:** Implement. Strict type checks: `bool` is not accepted as `int`.
- [ ] **Step 4:** Run; expected PASS. Commit `feat: question grading`.

---

### Task 5: Game rules (pure functions)

**Files:**
- Create: `backend/app/game/rules.py`, `backend/tests/test_rules.py`

**Interfaces:**
- Produces constants and functions (all pure, time/date passed in):
  - `MAX_HEARTS = 5`, `HEART_REFILL_MINUTES = 30`, `XP_FIRST_TRY = 10`, `XP_RETRY = 5`, `XP_PER_LEVEL = 100`, `BOSS_PASS_RATIO = 0.8`, `BOSS_XP = 50`
  - `refill_hearts(hearts: int, updated_at: datetime, now: datetime) -> tuple[int, datetime]` — +1 per full 30 min, capped at 5, new `updated_at` advances by whole intervals only (full hearts → `now`).
  - `xp_for_answer(first_try: bool) -> int`
  - `level_for_xp(xp: int) -> int` — `1 + xp // 100`
  - `update_streak(last_day: date | None, streak: int, today: date) -> int` — same day → unchanged; next day → +1; gap or `None` → 1.
  - `unlocked_concepts(catalog: Catalog, completed: set[str]) -> set[str]` — live-world concepts whose prerequisites are all in `completed` (no prerequisites → unlocked; completed ones included).
- (These numbers are the plan's defaults for the spec's "builder proposes game balance"; tune freely, keeping the tests' intent.)

- [ ] **Step 1: Write failing tests:** `test_refill_one_heart_after_30_min`; `test_refill_caps_at_max`; `test_partial_interval_keeps_remainder`; `test_streak_same_day_next_day_gap`; `test_level_for_xp_boundaries` (0→1, 99→1, 100→2); `test_unlock_requires_all_prereqs`; `test_locked_world_concepts_never_unlocked`.
- [ ] **Step 2:** Run; expected FAIL. **Step 3:** Implement. **Step 4:** Run; expected PASS. Commit `feat: game rules`.

---

### Task 6: Database, progress store, anonymous player identity

**Files:**
- Create: `backend/app/db/models.py`, `session.py`, `store.py`, `backend/alembic/` (+ first migration), `backend/app/api/deps.py`, `backend/tests/test_store.py`, `backend/tests/test_player_identity.py`

**Interfaces:**
- Produces tables: `players(id TEXT PK, created_at, xp INT, hearts INT, hearts_updated_at, streak INT, last_active_day DATE NULL)`, `question_results(player_id, question_id, first_try_correct BOOL, solved_at)` PK `(player_id, question_id)`, `concept_completions(player_id, concept_id, completed_at)`, `badges(player_id, badge_id, earned_at)`.
- Produces `Store(session)` with: `get_or_create_player(player_id: str | None) -> Player`; `record_answer(player_id, question_id, correct: bool, now: datetime) -> AnswerOutcome(xp_gained: int, hearts: int, already_solved: bool)`; `complete_concept(player_id, concept_id) -> None` (idempotent); `completed_concepts(player_id) -> set[str]`; `add_badge(player_id, badge_id) -> None` (idempotent); `profile(player_id) -> Profile(xp, level, hearts, streak, badges: list[str])`.
- Produces dependency `deps.current_player(request, response) -> Player` — reads cookie `player_id` (httpOnly, SameSite=Lax, `Secure` per `Settings.cookie_secure`, ~1 year); missing/unknown/malformed value → create new player and set cookie.

- [ ] **Step 1: Write failing tests:** `test_unknown_cookie_creates_fresh_player`; `test_malformed_cookie_creates_fresh_player` (e.g. 10 KB string, SQL-looking text); `test_repeat_correct_answer_gives_no_extra_xp` (`already_solved` true, xp_gained 0); `test_wrong_answer_costs_one_heart_and_never_below_zero`; `test_first_try_vs_retry_xp`; `test_complete_concept_idempotent`; `test_streak_updates_on_activity`.
- [ ] **Step 2:** Run; expected FAIL.
- [ ] **Step 3:** Implement with SQLAlchemy ORM (check 2.1 docs for session/typing style) and an Alembic migration; tests use in-memory SQLite.
- [ ] **Step 4:** Run; expected PASS. Commit `feat: progress store and anonymous player identity`.

---

### Task 7: Game API routes

**Files:**
- Create: `backend/app/api/routes_worlds.py`, `routes_concepts.py`, `routes_profile.py`, `backend/tests/test_api_game.py`; Modify: `app/main.py` (include routers, load catalog at startup)

**Interfaces:**
- Consumes: `load_catalog`, `grade`, `public_view`, rules, `Store`, `current_player`.
- Produces endpoints (JSON):
  - `GET /api/worlds` → `[{id, title, order, status, total_concepts, completed_concepts, boss_unlocked, concepts: [{id, title, difficulty, state: "locked"|"available"|"completed"}]}]` (locked-world stubs list only `concept_names`).
  - `GET /api/concepts/{id}` → `{id, title, lesson_md, sources, last_verified, questions: [public_view], lab: str|null}`; 404 if unknown; 403 if prerequisites unmet.
  - `POST /api/concepts/{id}/answer` body `{question_id, answer}` → `{correct, xp_gained, hearts, out_of_hearts: bool, concept_completed: bool}`; 404 unknown question; 422 invalid shape (no heart lost); 409 `out_of_hearts` when hearts = 0 (after `refill_hearts`).
  - `GET /api/worlds/{id}/boss` → 10 `public_view` questions sampled from the world's concepts (all concepts must be completed, else 403); `POST /api/worlds/{id}/boss` body `{answers: {question_id: answer}}` → `{score, passed, xp_gained, badge: str|null}` (pass ≥ `BOSS_PASS_RATIO`; badge id `world-<id>`; question ids must belong to that world).
  - `GET /api/profile` → `Profile`.
- A concept completes when every one of its questions has a correct result.

- [ ] **Step 1: Write failing tests** (TestClient with cookie jar): `test_worlds_lists_nine_with_locked_stubs`; `test_concept_payload_has_no_answers`; `test_locked_concept_403`; `test_wrong_answer_loses_heart`; `test_invalid_shape_422_no_heart_lost`; `test_unknown_question_404`; `test_zero_hearts_blocks_answers_409`; `test_double_submit_no_extra_xp`; `test_completing_all_questions_completes_concept_and_unlocks_next`; `test_boss_requires_all_concepts_completed`; `test_boss_rejects_foreign_question_ids`; `test_boss_pass_awards_badge_once`.
- [ ] **Step 2:** Run; expected FAIL. **Step 3:** Implement routes. **Step 4:** Run; expected PASS. Commit `feat: game API`.

---

### Task 8: Labs (schema, grading, API)

**Files:**
- Create: `content/labs/sample-tokenizer-lab.yaml`, `backend/app/content/lab_models.py`, `backend/app/api/routes_labs.py`, `backend/tests/test_labs.py`; Modify: `loader.py` (load `labs/`, validate `concept.lab` references), `tokenization.md` (`lab:` field)

**Interfaces:**
- Produces: `LabStep(id, prompt: str, question: Ordering | FillBlank, mock_output: str)`; `Lab(id, title, concept_id, intro_md: str, steps: list[LabStep], real_mode: RealModeSpec | None)`; `RealModeSpec(prompt_template: str)` (data only; used by Task 11).
- Endpoints: `GET /api/labs/{id}` → steps with `public_view` (no answers, no `mock_output`); `POST /api/labs/{id}/steps/{step_id}` body `{answer}` → `{correct, mock_output: str | null}` (`mock_output` only when correct); labs require their concept to be unlocked; completing all steps marks `lab:<id>` badge.
- The loader reports a concept whose `lab` id doesn't exist, and a lab whose `concept_id` doesn't exist.

- [ ] **Step 1: Write failing tests:** `test_lab_payload_hides_answers_and_outputs`; `test_correct_step_returns_mock_output`; `test_wrong_step_returns_no_output`; `test_loader_reports_missing_lab`; `test_lab_requires_unlocked_concept`; `test_all_steps_awards_lab_badge_once`.
- [ ] **Step 2:** Run; expected FAIL. **Step 3:** Implement. **Step 4:** Run; expected PASS. Commit `feat: guided labs`.

---

### Task 9: Placement quiz

**Files:**
- Create: `backend/app/game/placement.py`, `backend/app/api/routes_placement.py`, `backend/tests/test_placement.py`

**Interfaces:**
- Produces: `select_placement_questions(catalog: Catalog, per_tier: int = 3, seed: str = "") -> list[tuple[Difficulty, str]]` (question ids per tier from **live worlds only**, drawn from existing concept questions); `evaluate_placement(catalog, results: dict[str, bool]) -> set[str]` — walking tiers beginner → intermediate → advanced, a tier passes at ≥ 0.75 correct; returns the concept ids of all live concepts in passed tiers, stopping at the first failed tier.
- Endpoints: `GET /api/placement` → questions (`public_view`, with tier); `POST /api/placement` body `{answers}` → `{passed_tiers, completed_concept_ids}`; marks those concepts complete **without XP** and never un-completes anything. One-time per player (second call → 409).

- [ ] **Step 1: Write failing tests:** `test_only_live_world_questions_selected`; `test_stops_at_first_failed_tier`; `test_passing_marks_concepts_complete_without_xp`; `test_second_attempt_409`; `test_never_uncompletes_existing_progress`.
- [ ] **Step 2:** Run; expected FAIL. **Step 3:** Implement. **Step 4:** Run; expected PASS. Commit `feat: placement quiz`.

---

### Task 10: Frontend scaffold and Arcade CRT shell

**Files:**
- Create: `frontend/` (Next.js app per the current Next.js docs' `create-next-app`, TypeScript, Tailwind, App Router), `frontend/next.config.ts` (rewrite `/api/:path*` → `process.env.API_ORIGIN ?? "http://127.0.0.1:8000"`), `frontend/lib/api.ts`, `frontend/components/CrtFrame.tsx`, `Hud.tsx`, `SafeMarkdown.tsx` (`SafeMarkdown({source: string})`, raw HTML disabled), `frontend/app/layout.tsx`, `frontend/app/page.tsx` (title screen "PRESS START"), tests

**Interfaces:**
- Produces: typed client `lib/api.ts` mirroring Task 7–9 payloads (`getWorlds()`, `getConcept(id)`, `answerQuestion(conceptId, questionId, answer)`, `getBoss(worldId)`, `submitBoss(worldId, answers)`, `getProfile()`, `getLab(id)`, `answerLabStep(labId, stepId, answer)`, `getPlacement()`, `submitPlacement(answers)`); `CrtFrame` (scanline/glow wrapper); `Hud({xp, level, hearts, streak})`; a CRT-effects toggle persisted in `localStorage`, default **off** when `prefers-reduced-motion: reduce`.

- [ ] **Step 1:** Read the current Next.js and Tailwind docs for install/config; scaffold.
- [ ] **Step 2: Write failing tests** (Vitest + React Testing Library, confirm choice against current docs): `Hud renders xp, level, hearts, streak`; `CrtFrame effects off when reduced motion`; `markdown/lesson text containing <script> renders as text` (pin Review Focus #5 for the lesson renderer built in Task 11, written here against a shared `SafeMarkdown` component: choose a renderer that does not enable raw HTML).
- [ ] **Step 3:** Run; expected FAIL. **Step 4:** Implement shell, theme tokens (neon green, magenta, black), pixel font for headings and readable font for body. **Step 5:** Run; expected PASS. Commit `feat: frontend scaffold and CRT shell`.

---

### Task 11: World map, level, boss, profile screens

**Files:**
- Create: `frontend/app/worlds/page.tsx`, `frontend/app/concepts/[id]/page.tsx`, `frontend/app/worlds/[id]/boss/page.tsx`, `frontend/app/profile/page.tsx`, `frontend/components/WorldMap.tsx`, `LessonCard.tsx`, `QuestionView.tsx` (one sub-view per question type), `Results.tsx`, tests

**Interfaces:**
- Consumes: `lib/api.ts`.
- Produces: `QuestionView({question, onSubmit})` for all 4 types, fully keyboard-operable (ordering has move-up/move-down buttons; no drag-only interaction), proper labels/roles for screen readers.

- [ ] **Step 1: Write failing tests:** `WorldMap shows locked worlds as locked with concept names`; `QuestionView multiple choice submits selected index`; `QuestionView ordering reorders via keyboard buttons and submits permutation`; `QuestionView fill blank submits trimmed text`; `out_of_hearts shows refill message and disables submit`; `LessonCard shows last verified date and source links`; `unlocked concept links, locked concept does not`.
- [ ] **Step 2:** Run; expected FAIL. **Step 3:** Implement screens (use TanStack Query only if the docs-checked setup is simple; otherwise plain fetch). **Step 4:** Run; expected PASS. Commit `feat: world map, level, boss and profile screens`.

---

### Task 12: Lab screens and placement quiz UI

**Files:**
- Create: `frontend/app/labs/[id]/page.tsx`, `frontend/components/LabView.tsx`, `frontend/app/placement/page.tsx`, tests

**Interfaces:**
- Consumes: `getLab`, `answerLabStep`, `getPlacement`, `submitPlacement`, `QuestionView`.
- Produces: `LabView` showing intro, each step's prompt + `QuestionView`, and on success the terminal-style `mock_output`; placement page offered from the title screen as skippable.

- [ ] **Step 1: Write failing tests:** `LabView reveals mock output only after a correct step`; `LabView wrong answer shows retry without output`; `Placement skip goes to world map`; `Placement result lists completed concepts`.
- [ ] **Step 2:** Run; expected FAIL. **Step 3:** Implement. **Step 4:** Run; expected PASS. Commit `feat: lab and placement screens`.

---

### Task 13: Real-mode feasibility spike and (conditional) implementation

**Files:**
- Create: `docs/real-mode-providers.md`; if viable: `frontend/lib/realMode.ts`, `frontend/components/RealModePanel.tsx`, tests

**Interfaces:**
- Produces (if viable): `runRealMode(provider: ProviderId, apiKey: string, prompt: string, signal?: AbortSignal): Promise<string>` calling the provider **directly from the browser**; `RealModePanel({lab})` — opt-in toggle, key input (`type="password"`), key kept in memory only by default.

- [ ] **Step 1:** For each candidate free-tier provider, read its **current** official docs and test (with a throwaway key supplied by the user, if they choose to) whether browser-origin CORS requests are permitted. Record provider, date, and result in `docs/real-mode-providers.md`. Do not ask the user for a key without telling them it stays on their machine.
- [ ] **Step 2:** If **no** provider works, stop here: commit the doc, state "simulated-only" in the README, and skip the remaining steps (spec-sanctioned outcome).
- [ ] **Step 3: Write failing tests** (mock `fetch`): `runRealMode calls the provider origin directly, never our /api`; `API key never appears in any request to our own origin`; `errors surface a readable message`.
- [ ] **Step 4:** Run; expected FAIL. **Step 5:** Implement and wire into `LabView` behind the opt-in toggle. **Step 6:** Run; expected PASS. Commit `feat: opt-in real mode`.

---

### Task 14: End-to-end play-through, accessibility, content validation CLI, README

**Files:**
- Create: `frontend/e2e/playthrough.spec.ts`, `backend/app/cli.py` (`python -m app.cli validate`), `backend/tests/test_cli.py`, `README.md`

**Interfaces:**
- Produces: `python -m app.cli validate` — loads the catalog, prints all problems, exits non-zero on error; warns on `last_verified` older than **180 days** (staleness threshold, a plan default); README with run instructions (venv activation on PowerShell and Git Bash, backend and frontend start commands).

- [ ] **Step 1: Write failing tests:** `test_cli_validate_ok_on_real_content`; `test_cli_validate_fails_on_bad_fixture`; `test_cli_warns_on_stale_lesson`.
- [ ] **Step 2:** Run; expected FAIL. **Step 3:** Implement CLI. **Step 4:** Run; expected PASS.
- [ ] **Step 5:** Write the Playwright E2E (check current Playwright docs): start both servers; open site with no cookie → press start → skip placement → world map shows 9 worlds with 8 locked → complete `tokenization` using only the keyboard → hearts and XP update in the HUD → reload → progress persists.
- [ ] **Step 6:** Run the E2E and an automated accessibility scan (axe via Playwright) on title, world map, level and lab screens; fix violations. Expected: E2E PASS, no serious/critical axe violations.
- [ ] **Step 7:** Write README. Run the full backend and frontend test suites. Commit `feat: e2e, validation CLI, docs`.

---

## Self-Review Notes

- **Spec coverage:** game loop (T5–7, 11), worlds/locked stubs (T3, 7), prerequisite order + placement (T2, 5, 9, 12), labs simulated + real mode (T8, 12, 13), last-verified/sources (T2, 11, 14), anonymous identity + later accounts (T6), Arcade CRT + reduced motion (T10), accessibility (T11, 14), content validation (T2, 14). **Not covered by design (separate plans):** authoring the full LLMs and RAG worlds; choosing a host and deploying (spec requires user approval of the host first).
- **Type consistency:** `Question` union, `public_view`, `grade`, `Store`, `Profile`, `Catalog` names are used identically across tasks.
- **Open for the executor:** exact CSS/pixel fonts, TanStack Query vs plain fetch, frontend test framework confirmation against current docs.
