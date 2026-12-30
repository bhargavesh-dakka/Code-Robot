---
id: uv
world: python-foundations
title: uv
prerequisites: [linux-and-the-terminal]
difficulty: beginner
lab: uv-lab
sources:
  - {title: "uv documentation: Introduction", url: "https://docs.astral.sh/uv/"}
  - {title: "uv documentation: Working on projects", url: "https://docs.astral.sh/uv/guides/projects/"}
  - {title: "uv documentation: Project structure and files", url: "https://docs.astral.sh/uv/concepts/projects/layout/"}
  - {title: "uv documentation: Locking and syncing", url: "https://docs.astral.sh/uv/concepts/projects/sync/"}
  - {title: "uv documentation: Managing dependencies", url: "https://docs.astral.sh/uv/concepts/projects/dependencies/"}
  - {title: "Python Packaging User Guide: Version specifiers", url: "https://packaging.python.org/en/latest/specifications/version-specifiers/"}
last_verified: 2026-12-30
questions:
  - id: q-uv-1
    type: multiple_choice
    prompt: "What is the difference between pyproject.toml and uv.lock in a uv project?"
    options:
      - "pyproject.toml is generated only by uv; uv.lock is meant to be edited by hand"
      - "They hold the same information, just written in two different formats"
      - "pyproject.toml gives broad requirements; uv.lock pins exact versions"
      - "pyproject.toml is only for scripts, while uv.lock is only for installed tools"
    correct: 2
  - id: q-uv-2
    type: fill_blank
    prompt: "To add the package httpx to a uv project, you run `uv ___ httpx`."
    accepted: [add]
  - id: q-uv-3
    type: multiple_choice
    prompt: "Which versions does the specifier `~=1.4.5` allow?"
    options:
      - "Only 1.4.5 itself; no newer or older version matches"
      - "1.4.5 and newer 1.4.x versions, but nothing from 1.5.0"
      - "Every version except 1.4.5, because ~ means not equal to"
      - "1.4.5 and anything newer below 2.0, including 1.9.0"
    correct: 1
  - id: q-uv-4
    type: match_pairs
    prompt: "Match each uv command with its job."
    pairs:
      - ["uv add", "Adds a dependency to the project and updates the lockfile and environment"]
      - ["uv lock", "Resolves dependencies into the lockfile"]
      - ["uv sync", "Installs packages from the lockfile into the project environment"]
      - ["uv run", "Runs a command in the project environment, first making sure it is up to date"]
---
## What it is

**uv** is a Python package and project manager written in Rust. Its documentation presents it as one tool that can replace several others: `pip`, `pip-tools`, `pipx`, `poetry`, `pyenv`, `twine`, `virtualenv` and more. It installs and manages Python versions, manages a project's dependencies and environment, runs scripts, and runs command-line tools published as Python packages.

Key terms:

- **Package**: reusable code you install, such as `httpx`.
- **Dependency**: a package your project needs.
- **Virtual environment**: an isolated Python environment holding your project's packages. uv keeps one in a `.venv` folder next to `pyproject.toml`.
- **`pyproject.toml`**: the file that describes your project: name, version, Python requirement and dependencies.
- **Lockfile** (`uv.lock`): the exact versions that were resolved.
- **Version specifier**: a rule like `>=1.0,<2` that says which versions are acceptable.

## Why it matters

Python projects depend on many packages, which depend on others. Without a tool, "it works on my machine" is common: you and a teammate install different versions, or install into the wrong environment. A project file plus a lockfile makes the setup repeatable: the project file says what is acceptable, and the lockfile pins what was actually chosen.

## When to use it

Use uv when you start or maintain a Python project and want one tool for the Python version, the environment and the dependencies. The uv documentation also covers a `uv pip` interface for existing pip-style workflows, and `uvx` for running a tool in a throw-away environment. You may not need a project at all for a quick one-file experiment, though uv can run single-file scripts with inline dependency metadata too.

## How it works

**A project.** `uv init` creates a project. The docs list the files it makes, including `pyproject.toml`, `.python-version` (the default Python version for the project), a `README.md` and a source folder. uv needs a `pyproject.toml` to recognise the root of a project.

**Adding dependencies.** `uv add httpx` adds an entry to the `dependencies` list in `pyproject.toml`, together with a lower-bound constraint for a recent compatible version, then updates the lockfile and environment. `uv remove` does the reverse. You can pass your own constraint, such as `uv add "httpx>=0.20"`. If no version can satisfy your constraints, uv reports that the requirements are unsatisfiable.

**Locking and syncing.** *Locking* resolves dependencies into `uv.lock`. *Syncing* installs packages from it into the environment. Both are automatic: `uv run` locks and syncs before it runs your command. You can also do them explicitly with `uv lock` and `uv sync`.

**Respecting the lock.** When a lockfile exists, uv prefers the versions already locked and changes one only if your constraints now exclude it. New releases do not make the lockfile outdated. To upgrade, ask explicitly, for example `uv lock --upgrade-package <name>`.

**Specifiers.** Specifier syntax comes from the Python packaging standard. A specifier is a comma-separated list of clauses, and the comma means *and*. The operators are `==`, `!=`, `>=`, `<=`, `>`, `<` and `~=` (compatible release); the standard also defines `===` (arbitrary equality), an escape hatch it heavily discourages. When several versions match, the preferred one is the latest. Pre-releases are left out unless they are already installed, you ask for them, or nothing else satisfies the specifier. Missing trailing zeros are padded when comparing, so `1.0` equals `1.0.0`.

## Types and variants

| Concept | Where it lives | Purpose |
|---|---|---|
| Project dependencies | `project.dependencies` | What your project needs; used when you build or publish it |
| Extras | `project.optional-dependencies` | Optional groups of dependencies |
| Dependency groups | `dependency-groups` | Local development dependencies (for example a `dev` group) |
| Sources | `tool.uv.sources` | Alternative places to get a dependency during development (Git, a path, a specific index) |

Common specifier forms:

| Specifier | Means |
|---|---|
| `>=0.20` | Version 0.20 or newer |
| `>=4.66,<5` | At least 4.66 and below 5 |
| `~=2.2` | Roughly `>=2.2, ==2.*` |
| `~=1.4.5` | Roughly `>=1.4.5, ==1.4.*` |
| `==2.2.2` | Exactly this version (the packaging spec discourages this for published libraries, but it suits repeatable application deployments) |

## Worked example

```bash
uv init demo
cd demo
uv add "httpx>=0.20"
uv run python -c "import httpx"
```

After `uv add`, `pyproject.toml` contains a line like this:

```toml
dependencies = ["httpx>=0.20"]
```

Now suppose the package index offers httpx versions `0.19.0`, `0.27.2` and `1.0.0` (illustrative numbers). The specifier `>=0.20` excludes `0.19.0`, and of the rest the latest wins, so `1.0.0` is locked. `uv.lock` records that exact version and should be committed to version control, so a teammate who runs `uv sync` gets the same one.

Later `1.1.0` appears. Nothing changes until you run `uv lock --upgrade-package httpx`, because the locked `1.0.0` still satisfies `>=0.20`. If you tighten the constraint to `<1`, the locked `1.0.0` is excluded, and the next lock picks `0.27.2`.

A compatible-release example: `~=1.4.5` accepts `1.4.9` (it is at least 1.4.5 and still `1.4.*`) but rejects `1.5.0`.

The lab turns these ideas into code: parsing a requirement, checking a version against a specifier, picking the highest match, and writing a lockfile-like dictionary. It is a plain-Python simulation, not the real uv, and it handles only simple numeric versions.

## Common mistakes

- **Committing `.venv`.** The docs advise against it. The environment can be recreated from `pyproject.toml` and `uv.lock`.
- **Not committing `uv.lock`.** The docs say it should be checked in so installs are consistent across machines.
- **Editing `uv.lock` by hand.** It is managed by uv. Edit `pyproject.toml`, or use `uv add`.
- **Hand-installing into the project environment.** The docs do not recommend `uv pip install` there. Use `uv add` for project dependencies, and `uvx` or `uv run --with` for one-off needs.
- **Expecting a new release to appear automatically.** The lockfile stays on the locked version until you upgrade it.
- **Comparing versions as text.** `1.10` is newer than `1.9`. Compare the numbers piece by piece.
- **Mixing up lock and sync.** Lock decides versions. Sync installs them.

## Key takeaways

- `pyproject.toml` states what is acceptable; `uv.lock` records exactly what was chosen. Commit both, but not `.venv`.
- `uv add`, `uv remove`, `uv lock`, `uv sync` and `uv run` cover the daily workflow, and `uv run` keeps everything in sync first.
- A specifier is a comma-separated list of clauses that must all match. The latest matching version is preferred.
- uv keeps locked versions until your constraints exclude them or you ask for an upgrade.
