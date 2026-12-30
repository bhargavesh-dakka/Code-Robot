# Curriculum map: Python and Dev Foundations world

Authored prerequisite graph and difficulty tiers (a design decision; the source PDF is only an unordered list).
Titles must match the PDF names exactly (they are in `content/worlds/python-foundations.yaml` under `concept_names`).
The world is standalone: no prerequisites on other worlds.

| # | id | title | tier | prerequisites | lab idea (all labs are Python sandboxes) |
|---|---|---|---|---|---|
| 1 | async-programming | Async Programming | intermediate | error-handling | `async def` + `asyncio.gather`/tasks over toy coroutines; assert the ORDER of events and results, never wall-clock time |
| 2 | oop | OOP | beginner | - | classes, inheritance, `__repr__`, a small domain model |
| 3 | error-handling | Error Handling | beginner | - | `try/except/else/finally`, custom exceptions, retry helper (no real sleeping) |
| 4 | clean-code | Clean Code | beginner | - | refactor tangled functions: naming, early returns, single responsibility, no magic numbers |
| 5 | type-hints | Type Hints | beginner | - | annotate functions; use `typing.get_type_hints` / `__annotations__` to introspect; `Optional`, generics-lite |
| 6 | logging | Logging | intermediate | error-handling | `logging` with an in-memory handler (`io.StringIO`); levels, formatters, `logger.exception` |
| 7 | unit-testing-with-pytest | Unit Testing with pytest | intermediate | error-handling | write the function under test plus a mini "assert-style" test runner, or return test outcomes; `pytest.raises`-style idea without importing pytest |
| 8 | integration-testing | Integration Testing | intermediate | unit-testing-with-pytest | wire two components with a fake in-memory dependency (repository, clock, HTTP stub) and test the seam |
| 9 | git-and-github | Git and GitHub | beginner | linux-and-the-terminal | toy model of commits as a DAG: log, branch, merge-base, fast-forward check (a simulation, not real git) |
| 10 | uv | uv | beginner | linux-and-the-terminal | parse a toy `pyproject.toml`-like dict, resolve a version specifier, write a lockfile-like structure (simulation) |
| 11 | ruff | Ruff | intermediate | clean-code, uv | write a tiny linter rule over source text (unused import, line too long) with `ast`/string logic (simulation of what Ruff does) |
| 12 | mypy | mypy | intermediate | type-hints | a toy type-checker over a small expression/annotation table (simulation of what mypy reports) |
| 13 | ai-coding-assistants-claude-code | AI Coding Assistants (Claude Code) | intermediate | git-and-github, unit-testing-with-pytest | review helpers: build a task prompt with context, check a proposed diff against rules (changed files in scope, tests touched) |
| 14 | blocking-calls-in-async-code | Blocking Calls in Async Code | advanced | async-programming | show that a blocking call stalls other tasks using event ORDER over a virtual clock, then fix with `asyncio.sleep` / `to_thread` idea |
| 15 | linux-and-the-terminal | Linux and the Terminal | beginner | - | path normalisation (`cd`, `..`, `.`), glob/pattern matching, parse `ls -l`-style lines, pipeline of text filters |

Authors: keep each lab deterministic and small (10 to 20 minutes). Where the topic is a tool (Git, uv, Ruff, mypy,
Claude Code, the terminal), the lab is an honest **simulation of the idea** in plain Python; the lesson text and the
lab intro must say so and must never claim the sandbox runs the real tool. The lessons themselves teach the real tool.
