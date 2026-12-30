# Content authoring guide

Lessons, quizzes and labs are plain files. Adding a concept needs **no code changes**.
Validate with `python -m app.cli validate` (from `backend\`, using `.venv`).

## File layout

- Concept: `content/concepts/<world>/<id>.md` — YAML front matter between `---` lines, then the Markdown lesson.
- Lab: `content/labs/<lab-id>.yaml`, referenced from one concept's `lab:` field.
- World manifest: `content/worlds/<world>.yaml` (lists authored concept ids in `concepts:`).
- Ids are lowercase kebab-case. The concept id is the file name. Titles use the exact name from the manifest's `concept_names`.

## Concept front matter

```yaml
---
id: tokenization
world: llms
title: Tokenization
prerequisites: []          # concept ids; must exist; no cycles
difficulty: beginner       # beginner | intermediate | advanced
lab: null                  # or a lab id
sources:                   # at least 1; prefer official docs and primary papers
  - {title: "Hugging Face: Tokenizers summary", url: "https://huggingface.co/docs/transformers/tokenizer_summary"}
last_verified: 2026-12-25  # the date you actually checked the sources
questions:
  - id: q-tokenization-1   # globally unique; convention q-<concept-id>-<n>
    type: multiple_choice
    prompt: "..."
    options: ["...", "...", "...", "..."]
    correct: 1             # 0-based index
---
```

Question types (the schema is strict; unknown keys are rejected):

| type | fields | notes |
|---|---|---|
| `multiple_choice` | `options` (2+), `correct` (index) | 3-4 plausible options; vary which index is correct |
| `fill_blank` | `prompt` containing `___`, `accepted: [...]` | answers are compared after trimming, collapsing spaces, ignoring case; list synonyms/plurals |
| `ordering` | `items` listed in the CORRECT order (2+, aim for 3-5) | the app shuffles them; each step must be unambiguous |
| `match_pairs` | `pairs: [[left, right], ...]` (2+, aim for 3-4) | every right-hand side unique |

## Lesson quality bar

- **Audience:** complete beginners through professionals. Define each term the first time it appears; no unexplained jargon. Professionals skip ahead via the placement quiz, so do not pad.
- **Required structure.** Every lesson body uses exactly these `##` headings, in this order, and no `#` title (the app already shows the title):
  1. `## What it is` — a plain definition and the key terms.
  2. `## Why it matters` — the problem it solves and what goes wrong without it.
  3. `## When to use it` — situations where you reach for it, and when you can skip it.
  4. `## How it works` — the mechanism, step by step.
  5. `## Types and variants` — the main kinds or approaches and their trade-offs (a short table is welcome).
  6. `## Worked example` — one concrete example with real numbers or code you checked.
  7. `## Common mistakes` — the misconceptions and traps people actually hit.
  8. `## Key takeaways` — 3 to 5 bullets.
- **Length:** 700 to 1400 words (tests allow 600 to 1700). Use bullet lists, short tables (GitHub-style tables render), and fenced code blocks. Keep each paragraph short.
- **Accuracy and freshness beat volume.** Every factual claim must be supported by a source you actually fetched and read (WebFetch / web search -> fetch the page). If a source cannot be fetched, do not rely on it for claims. Do not state anything you could not verify.
- **Avoid volatile facts** (prices, rate limits, model names/versions, context-window sizes, benchmark scores, free-tier terms). Teach the concept and tell the learner where to check the current numbers. If a specific figure is essential, cite the page that states it.
- Be neutral about vendors. Prefer vendor-independent explanations; cite vendor docs for vendor-specific behaviour.
- Include 2-5 `sources` per lesson (title + URL), each fetched during this task. `last_verified` is the date you checked.
- Do not copy source text. Write in your own words (short quotes of a phrase are fine).
- Original content only; do not reproduce copyrighted course material.
- Markdown only. No raw HTML.

## Quiz quality bar

- **3 questions per concept** (4 if the concept is dense), using **at least 2 different types**.
- Test understanding, not trivia or memorised numbers. A learner who read the lesson should be able to answer; one who skimmed should not be able to guess it from option length or wording.
- Plausible distractors that reflect real misconceptions. No "all of the above". Do not make the longest option the right one.
- Every question must be answerable from the lesson plus the cited sources, and be unambiguously correct.
- Fill-blank: the blank should be a key term with a single obvious answer; list reasonable variants in `accepted`.
- Ordering: steps of a real process; wording of each item must make the order determinable.

## Labs

Every concept has exactly one lab, with a **sandbox**: a hands-on coding exercise. The lab page is split in two. The **left** pane teaches and guides (intro, guide sections, hints, optional scripted warm-up steps). The **right** pane is the sandbox where the learner writes JavaScript, presses **Run** (console output) or **Check answer** (runs your tests).

**Safety and honesty rules.** Learner code runs only in the learner's browser, in a locked-down Web Worker with no network and no DOM. **No learner code runs on the server.** Nothing is produced by a real model: the exercise is always a small deterministic function over toy data (a "simulation" of the idea), and the lesson must not pretend it is a real model or tokenizer. Sandbox results are practice and are not verified by the server.

```yaml
id: tokenizer-pipeline-lab        # convention: <concept-id>-lab for new labs
title: "Tokenizer pipeline"
concept_id: tokenization          # must exist; the lab unlocks with this concept
intro_md: |
  Short Markdown intro: what the learner will build and why.
sandbox:
  language: javascript
  task_md: |
    One or two sentences: what to build. Mention Run and Check answer.
  starter_code: |
    // Function stubs with a clear comment for each task and a `// TODO` marker.
    function double(n) {
      // TODO
      return 0;
    }
  solution_code: |
    function double(n) {
      return n * 2;
    }
  tests:                          # 4 to 9 tests, including edge cases
    - name: "doubles a positive number"
      expr: 'double(21)'          # a JavaScript EXPRESSION evaluated after the learner's code ran
      expected: 42                # a JSON value, compared deeply (object key order and 1e-9 float noise are ignored)
  hints:                          # 3 to 4, from a gentle nudge to nearly the answer
    - "Think about which operator multiplies."
  guide:                          # the LEFT pane: 3 to 5 sections that help the learner understand and solve it
    - title: "The goal"
      body_md: |
        What this exercise teaches and how it connects to the lesson.
steps: []                         # optional scripted warm-up steps (ordering / fill_blank), as before
real_mode:                        # optional; only for prompt-based labs
  prompt_template: "A prompt the learner may send to a real model if they opt in."
```

**Sandbox rules (checked automatically).**
- Plain JavaScript only: **no `async`/promises, no `fetch`, no DOM, no `require`/`import`, no randomness, no clock.** Results must be deterministic.
- The solution must pass **every** test; the starter must pass **at most half** of them and must not be a syntax error. (`backend/tests/test_lab_solutions.py` runs both through the same core the browser uses.)
- Tests call the learner's functions by name through `expr`. Provide function stubs in the starter so a missing implementation gives a wrong answer, not a `ReferenceError`.
- `expected` must be JSON (numbers, strings, booleans, null, arrays, objects). `undefined` and functions cannot be expected.
- Tests need unique names that read as a spec ("returns an empty list for empty input"). Include edge cases: empty input, a single item, a repeated item, a boundary value.
- Guide sections: always include **The goal**, a **background/concept recap** (what the learner needs to understand), and an **approach/walkthrough** that explains the steps without giving the full code. Hints must not simply paste the solution until the last one.
- Keep it small: a learner should finish in 10 to 20 minutes. Prefer two or three small functions over one large one.
- Use YAML block scalars (`|`) for code and put test expressions in single-quoted strings so JavaScript double quotes need no escaping.

Question ids in lab warm-up steps are globally unique too (convention `q-lab-<lab-id-without--lab>-<n>`). Mark illustrative numbers as illustrative inside `mock_output`.

## Python sandbox labs

Labs for the Python world (`content/concepts/python-foundations/`) set `language: python` under `sandbox:`. Everything above
applies, with these differences. Learner code runs in the browser inside Pyodide (CPython compiled to WebAssembly), still
with no network, no DOM and no server execution.

- `expr` is a **Python expression** evaluated after the learner's code ran, in the same namespace. It may use `await`
  (for example `await fetch_all(["a", "b"])`), so async labs need no `asyncio.run`. `expected` is a JSON value.
- The expression's value must be JSON-like: numbers, strings, booleans, `None`, lists, tuples (compared as lists), dicts
  with string keys. Return plain data, not custom objects or sets: convert inside the expression (`sorted(...)`,
  `list(...)`, `obj.to_dict()`, `str(...)`). `True` does not equal `1`.
- Use only the **standard library** (no `pip`, no third-party packages, no `pytest` import: simulate what you need).
- Deterministic: no randomness, no real clock, no real `time.sleep`, no files, no network, no `input()`. For async labs
  assert the **order of events** (record them in a list), never elapsed time. Short `await asyncio.sleep(0.01)` calls are
  fine for ordering; keep every test under about a second.
- `print()` output appears under **Run**; the **Check answer** tests are what count.
- Starter code: function/class stubs that raise nothing at import time, with a `# TODO` marker. Indent with 4 spaces.
- Where the topic is a tool (Git, uv, Ruff, mypy, Claude Code, the terminal) the lab is a **small simulation of the idea**
  and the lab `intro_md` and `task_md` must say so plainly.
- Verify before you finish: `backend\.venv\Scripts\python.exe scripts\check-python-labs.py --lab content\labs\<lab-id>.yaml`
  (run from the repo root). It runs the solution and the starter through the same runner the browser uses
  (`frontend/public/sandbox/py_runner.py`) under real CPython. The solution must pass every test; the starter at most half.
- Lessons for the Python world use the same 8-heading structure. Code in the lessons is Python (fenced ```python) and
  command lines are fenced ```bash or ```text. Teach the real tool/library even when the lab is a simulation.

```yaml
sandbox:
  language: python
  task_md: |
    Implement `slugify(title)`. Press **Run** to print output or **Check answer** to run the tests.
  starter_code: |
    def slugify(title):
        # TODO: lowercase, trim, replace runs of spaces with "-"
        return ""
  solution_code: |
    def slugify(title):
        return "-".join(title.lower().split())
  tests:
    - name: "joins words with hyphens"
      expr: 'slugify("Hello World")'
      expected: "hello-world"
    - name: "collapses repeated spaces"
      expr: 'slugify("  a   b ")'
      expected: "a-b"
```

## YAML pitfalls

Quote any string containing `:`, `#`, `[`, `{`, a leading `-`/`*`/`&`/`!`/`%`/`@`, or that looks like a boolean/number/date (`yes`, `no`, `1.5`, `2026-01-01`). Use double quotes and escape inner double quotes. Keep each question's fields indented consistently.
