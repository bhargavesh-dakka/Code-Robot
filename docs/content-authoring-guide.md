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
- **Length:** about 250-450 words of Markdown plus, where it helps, one short code or pseudo-code block. Use `##` sub-headings sparingly, bullet lists, and one concrete example.
- **Structure:** what it is → why it matters → how it works (one example) → a common mistake or trade-off.
- Markdown only. No raw HTML. Do not put the lesson title as an `#` heading unless it reads well (the app already shows the title).
- **Accuracy and freshness beat volume.** Every factual claim must be supported by a source you actually fetched and read (WebFetch / web search -> fetch the page). If a source cannot be fetched, do not rely on it for claims. Do not state anything you could not verify.
- **Avoid volatile facts** (prices, rate limits, model names/versions, context-window sizes, benchmark scores, free-tier terms). Teach the concept and tell the learner where to check the current numbers. If a specific figure is essential, cite the page that states it.
- Be neutral about vendors. Prefer vendor-independent explanations; cite vendor docs for vendor-specific behaviour.
- Include 1-3 `sources` per lesson (title + URL), each fetched during this task. `last_verified` is the date you checked.
- Do not copy source text. Write in your own words (short quotes of a phrase are fine).
- Original content only; do not reproduce copyrighted course material.

## Quiz quality bar

- **3 questions per concept** (4 if the concept is dense), using **at least 2 different types**.
- Test understanding, not trivia or memorised numbers. A learner who read the lesson should be able to answer; one who skimmed should not be able to guess it from option length or wording.
- Plausible distractors that reflect real misconceptions. No "all of the above". Do not make the longest option the right one.
- Every question must be answerable from the lesson plus the cited sources, and be unambiguously correct.
- Fill-blank: the blank should be a key term with a single obvious answer; list reasonable variants in `accepted`.
- Ordering: steps of a real process; wording of each item must make the order determinable.

## Labs

A lab is a short, scripted exercise. **No learner code runs on the server** and nothing is produced by a real model: outputs are scripted examples shown after a correct answer.

```yaml
id: tokenizer-pipeline-lab
title: "Tokenizer pipeline"
concept_id: tokenization          # must exist; the lab unlocks with this concept
intro_md: |
  Short Markdown intro. State that outputs are scripted examples.
steps:                            # 3 steps; types: ordering or fill_blank only
  - id: order-the-pipeline        # unique within the lab
    prompt: "Put the pipeline in order."
    question: {id: q-lab-tokenizer-pipeline-1, type: ordering, prompt: "...", items: ["...", "...", "..."]}
    mock_output: |
      > terminal-style output shown after a correct answer
real_mode:                        # optional; only for prompt-based labs
  prompt_template: "A prompt the learner may send to a real model if they opt in."
```

Question ids in labs are globally unique too (convention `q-lab-<lab-id>-<n>`). Mark illustrative numbers as illustrative inside `mock_output`.

## YAML pitfalls

Quote any string containing `:`, `#`, `[`, `{`, a leading `-`/`*`/`&`/`!`/`%`/`@`, or that looks like a boolean/number/date (`yes`, `no`, `1.5`, `2026-01-01`). Use double quotes and escape inner double quotes. Keep each question's fields indented consistently.
