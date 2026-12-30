---
id: ruff
world: python-foundations
title: Ruff
prerequisites: [clean-code, uv]
difficulty: intermediate
lab: ruff-lab
sources:
  - {title: "Ruff docs: The Ruff Linter", url: "https://docs.astral.sh/ruff/linter/"}
  - {title: "Ruff docs: The Ruff Formatter", url: "https://docs.astral.sh/ruff/formatter/"}
  - {title: "Ruff docs: Configuring Ruff", url: "https://docs.astral.sh/ruff/configuration/"}
  - {title: "Ruff docs: Tutorial", url: "https://docs.astral.sh/ruff/tutorial/"}
  - {title: "Ruff docs: Editor integrations", url: "https://docs.astral.sh/ruff/editors/"}
last_verified: 2026-12-30
questions:
  - id: q-ruff-1
    type: multiple_choice
    prompt: "Ruff reports an unused import and says it is fixable. Which command applies the safe automatic fixes?"
    options:
      - "ruff format"
      - "ruff check --watch"
      - "ruff check --fix"
      - "ruff check --add-noqa"
    correct: 2
  - id: q-ruff-2
    type: fill_blank
    prompt: "To rewrite your files into a consistent layout (similar to what Black does), you run `ruff ___`."
    accepted: [format, ruff format]
  - id: q-ruff-3
    type: match_pairs
    prompt: "Match each Ruff command or comment to what it does."
    pairs:
      - ["ruff check", "Reports rule violations without changing your files"]
      - ["ruff check --fix", "Also applies the fixes Ruff considers safe"]
      - ["ruff format --check", "Reports files that would be reformatted, without writing them"]
      - ["# noqa: F401", "Silences that one rule on that line"]
  - id: q-ruff-4
    type: multiple_choice
    prompt: "Your repository root has a pyproject.toml with a [tool.ruff] section. The folder scripts/ contains its own ruff.toml and no `extend` setting. Which settings does Ruff use for files in scripts/?"
    options:
      - "Only the root pyproject.toml, because the project root always wins"
      - "Both files merged, with the root file taking priority"
      - "Neither: two config files in one project are an error"
      - "Only scripts/ruff.toml, the closest config file"
    correct: 3
---
## What it is

**Ruff** is a Python **linter** and **code formatter** in one command-line tool. A linter reads your source code and reports likely problems without running it. A formatter rewrites the layout of your code (spacing, line breaks, quotes) into one consistent style.

Key terms:

- **Rule:** one check the linter performs, identified by a **code** such as `F401`. The letters are a prefix naming where the rule comes from (`F` is Pyflakes, `E` is pycodestyle), followed by digits.
- **Violation:** one place where your code breaks a rule.
- **Fix:** an automatic edit Ruff can make to resolve a violation.
- **Suppression:** a comment or setting that tells Ruff to skip a rule.

The lab for this lesson builds a **toy linter in plain Python**. It is a **simulation** of the idea, not Ruff, and it never runs Ruff. This lesson teaches the real tool.

## Why it matters

Some mistakes are cheap to spot by machine and tedious to spot by eye: an import nobody uses, a variable assigned and forgotten, a line that scrolls off the screen. Without a linter these slip into reviews, where people spend attention on them instead of on design.

A formatter removes style arguments. When one tool decides the layout, diffs shrink to real changes. Ruff offers both behind a single interface, so there is one tool to install and one configuration to maintain. If you use uv (see the uv lesson), adding it as a development dependency is one command.

## When to use it

- On almost any Python project, from the first commit. The docs say the default rule set is a good place to start for a team adopting a linter.
- In your editor, to see problems as you type. Ruff's language server (`ruff server`) provides diagnostics, code actions to fix them, and formatting.
- In CI and pre-commit hooks, so problems are caught before they reach the main branch. Ruff publishes a pre-commit hook, and the exit code described below lets a CI job fail.

You can skip it for a throwaway script you will run once. Also remember that a clean `ruff check` only means no enabled rule fired; it does not prove your program is correct.

## How it works

1. **Discovery.** You pass files or directories (or none, meaning the current directory). Ruff finds the Python files, skipping common junk such as `.venv` by default.
2. **Configuration.** For each file, Ruff uses the closest `pyproject.toml`, `ruff.toml` or `.ruff.toml` in its folder or any parent folder. A `pyproject.toml` with no `[tool.ruff]` section is skipped when looking for the closest one.
3. **Rule selection.** The settings `select`, `extend-select` and `ignore` decide which rules are active.
4. **Checking.** `ruff check` reports each violation with a location, a rule code and a message.
5. **Fixing (optional).** `ruff check --fix` applies fixes. A fix marked **safe** keeps your code's meaning; an **unsafe** fix may change behaviour, so it is applied only if you also pass `--unsafe-fixes`.
6. **Formatting (separate step).** `ruff format` rewrites files in place.

`ruff check` exits with `0` when no violations remain, `1` when it found violations and `2` when it failed abnormally, which is what lets CI fail a build.

## Types and variants

| Command | What it does |
|---|---|
| `ruff check` | Lints files; reports violations |
| `ruff check --fix` | Lints and applies safe fixes |
| `ruff check --watch` | Re-lints when files change |
| `ruff format` | Formats files in place |
| `ruff format --check` | Writes nothing; exits non-zero if any file would change |

Configuration lives in one of three files with an equivalent schema:

```toml
# pyproject.toml
[tool.ruff.lint]
select = ["E", "F"]
ignore = ["F401"]
```

```toml
# ruff.toml (same settings, without the "tool.ruff" prefix)
[lint]
select = ["E", "F"]
ignore = ["F401"]
```

A selector can be a full code (`F401`) or a prefix (`F`), so this enables all `E` and `F` rules except `F401`. Settings given on the command line override the files. If both `ruff.toml` and `pyproject.toml` sit in one folder, `ruff.toml` wins (and `.ruff.toml` beats both).

The docs suggest preferring `select` over `extend-select` to keep your rule set explicit, using `ALL` with care (it silently enables new rules after an upgrade), and starting small, such as `["E", "F"]`, then adding one group at a time. Ruff's default rule set already includes `F401`, but not `E501` (line too long), which the tutorial says is omitted because it overlaps with a formatter.

## Worked example

This example follows the official tutorial. Suppose `src/numbers/calculate.py` contains:

```python
from typing import Iterable

import os


def sum_even_numbers(numbers: Iterable[int]) -> int:
    """Given an iterable of integers, return the sum of all even numbers in the iterable."""
    return sum(
        num for num in numbers
        if num % 2 == 0
    )
```

The tutorial adds Ruff to a uv project with `uv add --dev ruff` and runs it with `uv run ruff check`. The output is:

```text
src/numbers/calculate.py:3:8: F401 [*] `os` imported but unused
Found 1 error.
[*] 1 fixable with `--fix`.
```

Read it as `file:line:column: CODE message`. The `[*]` marks a violation Ruff can fix. Running `ruff check --fix` removes the `import os` line. Then `ruff format` joins the multi-line `sum(...)` call into one line, because it fits within the default 88-character limit.

To also report long lines, add the rule explicitly (the tutorial also sets a line length of 79):

```toml
[tool.ruff]
line-length = 79

[tool.ruff.lint]
extend-select = ["E501"]
```

Ruff then reports `E501 Line too long (90 > 79)` for the docstring line. Finally, to accept a violation on one line, end it with `# noqa: E501`. A bare `# noqa` silences every rule on that line.

The lab's output format is modelled on lines like these, but the toy implements only two rules and a few edge cases.

## Common mistakes

- **Thinking `ruff check` formats code.** Linting and formatting are separate commands. Run both.
- **Running `--fix` blindly.** Safe fixes keep behaviour, but review the diff in version control. Unsafe fixes are not applied unless you opt in with `--unsafe-fixes`.
- **Expecting parent configuration to merge into a closer file.** Ruff uses the closest config file and ignores parents. To inherit, use the `extend` setting.
- **Enabling `ALL` and being surprised later.** Upgrading Ruff can turn on new rules.
- **Silencing too much.** A bare `# noqa` hides every rule on the line. List the specific code, and consider the `RUF100` rule (run with `--extend-select RUF100`) to find suppressions that no longer suppress anything.
- **Expecting formatted code to never trip `E501`.** The formatter wraps lines only on a best-effort basis, so some lines may stay long.
- **Enabling rules that conflict with the formatter.** The docs list some (for example `Q000` and `COM812`) and say `ruff format` warns when an incompatible rule is on.
- **Confusing the lab with Ruff.** The toy does not read your configuration and cannot match Ruff's behaviour in every case.

## Key takeaways

- Ruff is one tool with two jobs: `ruff check` lints, `ruff format` formats.
- Rules have codes like `F401`; you choose them with `select`, `extend-select` and `ignore` in `pyproject.toml` or `ruff.toml`.
- `--fix` applies safe fixes only; unsafe fixes need `--unsafe-fixes`.
- The closest configuration file wins and parents are not merged unless you use `extend`.
- Use specific suppressions such as `# noqa: F401` sparingly, and run Ruff in your editor, pre-commit and CI.
