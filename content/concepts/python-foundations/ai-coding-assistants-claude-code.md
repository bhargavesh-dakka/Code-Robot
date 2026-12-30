---
id: ai-coding-assistants-claude-code
world: python-foundations
title: AI Coding Assistants (Claude Code)
prerequisites: [git-and-github, unit-testing-with-pytest]
difficulty: intermediate
lab: ai-coding-assistants-claude-code-lab
sources:
  - {title: "Claude Code docs: Best practices", url: "https://code.claude.com/docs/en/best-practices"}
  - {title: "Claude Code docs: How Claude remembers your project", url: "https://code.claude.com/docs/en/memory"}
  - {title: "Claude Code docs: Configure permissions", url: "https://code.claude.com/docs/en/permissions"}
  - {title: "Claude Code docs: Choose a permission mode", url: "https://code.claude.com/docs/en/permission-modes"}
last_verified: 2026-12-30
questions:
  - id: q-ai-coding-assistants-claude-code-1
    type: multiple_choice
    prompt: "Your team has a rule that has zero exceptions: the assistant must never read the `.env` file. Where should it live, according to the Claude Code docs?"
    options:
      - "In `CLAUDE.md`, in capital letters with IMPORTANT in front, so the assistant treats it as mandatory"
      - "In the first prompt of every session, repeated whenever the assistant seems to have forgotten it"
      - "Nowhere special, because current models already know which files in a repository are private"
      - "In a deny rule or a hook, since Claude Code enforces those and treats CLAUDE.md as context"
    correct: 3
  - id: q-ai-coding-assistants-claude-code-2
    type: multiple_choice
    prompt: "Which request gives an assistant the best chance of a correct, reviewable change?"
    options:
      - "\"login fails after the session times out; look at token refresh in src/auth/, write a failing test, then fix it\""
      - "\"fix the login bug in the authentication code, and make sure that no other bugs remain anywhere in the project\""
      - "\"improve the auth code and clean up anything in the repo that looks wrong, outdated or badly named to you\""
      - "\"fix everything under src/ and run whatever commands you think are needed to be sure the project works\""
    correct: 0
  - id: q-ai-coding-assistants-claude-code-3
    type: fill_blank
    prompt: "Give the assistant something that returns pass or fail, such as your ___ suite, so it can check its own work and you can read the evidence."
    accepted: [test, tests, pytest, "unit test", "unit tests", "test suite"]
  - id: q-ai-coding-assistants-claude-code-4
    type: match_pairs
    prompt: "Match each mechanism to its role."
    pairs:
      - ["CLAUDE.md", "Persistent project instructions the assistant reads as context"]
      - ["Permission deny rule", "Blocks a tool call whatever the model decides"]
      - ["Plan mode", "Explore the codebase before anything is changed"]
      - ["Your tests and diff review", "The final check, which stays with you and your team"]
---
## What it is

An **AI coding assistant** is a tool that reads your code, proposes changes, and often runs commands, such as tests, on your behalf. **Claude Code** is one example: Anthropic's coding assistant, which works in your terminal and editor. Others work in similar ways, and the habits below apply to any of them.

Terms used in this lesson:

- **Prompt**: your instruction to the assistant.
- **Context**: what the assistant can see right now, such as your prompt and the files it has read.
- **Diff**: the list of lines added and removed by a change. You know it from Git.
- **Permissions**: rules for what the assistant may do without asking you.

An assistant makes proposals. **You** remain responsible for what is merged.

## Why it matters

Assistants can write a lot of code quickly, and they can be confidently wrong. Reviewing is now the main skill. Without a process, typical failures are:

- a change that solves a different problem from the one you had in mind;
- "done" claimed without anything checking it;
- edits to files you did not expect, or a leaked secret;
- a diff so big nobody reads it.

The Claude Code best-practices page lists similar causes: the assistant lacks information it cannot get from the repo, or it has no way to check its own work, or a rule needs enforcing rather than hoping.

## When to use it

Good fits: understanding an unfamiliar repo, writing a first draft of a test, a small bug fix with a clear symptom, repetitive edits, explaining an error message.

Be more careful (or skip it) when:

- the change touches security, payments or data you must not expose;
- you cannot judge whether the result is right and have no tests to tell you;
- the task is vague. Clarify it first.

## How it works

The Claude Code docs describe pieces that fit a common loop:

1. **Fresh start each session.** Each session begins with a fresh context window. To carry knowledge across sessions, you write a **`CLAUDE.md`** file with instructions the assistant reads every time. A project file lives at `./CLAUDE.md` (or `./.claude/CLAUDE.md`) and is shared with the team through source control. Personal preferences go in `CLAUDE.local.md`, which you add to `.gitignore`. The `/init` command can draft a first version.
2. **Permissions.** In Manual mode Claude Code asks before most actions that edit files, run shell commands or use the network. Other modes ask less, and the mode a session starts in depends on your settings, so check which one you are in. **Plan mode** is for exploring a codebase before changing it. Permission **rules** can allow, ask or deny specific actions, and deny rules are checked first.
3. **A check to run.** Give the assistant a command that returns pass or fail, such as your test suite. The docs say that with one, it can change code, run the check, read failures and retry. They also advise asking for the evidence: the command that ran and its output.
4. **Review.** Look at the diff before you accept it. The docs also describe a `/code-review` command that reviews a diff in a fresh subagent. That is an extra reviewer, not a replacement for you.

One important distinction. The docs say `CLAUDE.md` is context, **not enforced configuration**. Permission rules are enforced by Claude Code, not by the model. A rule with no exceptions belongs in a deny rule or hook.

## Types and variants

| Mechanism | Who decides | Use it for |
|---|---|---|
| Your prompt | The model reads it | The task, the symptom, what "done" means |
| `CLAUDE.md` | The model reads it | Build and test commands, conventions, gotchas |
| Permission rules and modes | Claude Code enforces them | What may run, read or be edited |
| Hooks | Claude Code runs them | Steps that must always happen |
| Tests, CI, code review | Your toolchain and your team | The final word |

The first two rows are guidance. The last three can hold the line.

## Worked example

You want to fix a date-parsing bug in a Python project. A weak prompt is "fix the date bug". A better one:

```text
parse_date("2026-02-30") returns a date instead of raising ValueError.
Look in src/dates.py. First write a failing test in tests/test_dates.py that
reproduces it, then fix the code. Do not touch other files or add dependencies.
Run `pytest -q` and show me the output.
```

This follows the docs' advice: name the file, describe the symptom, and say what fixed looks like. It also gives a check. A short project `CLAUDE.md` might say:

```markdown
# Commands
- Run all tests: pytest -q
- Run one file: pytest tests/test_dates.py

# Conventions
- New code needs a test in tests/
- Never commit credentials; read them from environment variables
```

Concrete, checkable lines are what the docs recommend. A "never read secrets" rule is stronger as configuration in `.claude/settings.json`:

```json
{
  "permissions": {
    "allow": ["Bash(pytest -q)"],
    "ask": ["Bash(git push *)"],
    "deny": ["Read(./.env)", "Read(./secrets/**)"]
  }
}
```

One caveat: the docs say `Read` deny rules apply to Claude's file tools, and some shell commands can still reach a denied file. For a hard boundary they point to sandboxing or a hook.

When the assistant finishes, **you** review. Run `git diff`: only the expected files? A test added? Do the tests pass when you run them? Any key typed into a file? The lab turns those questions into code: a function that builds a task brief and another that checks a proposed change against scope and test rules. It is a **simulation** of the habit, not a real assistant.

## Common mistakes

- **Accepting a diff you did not read.** Passing tests do not prove that the right files changed or that the tests are good.
- **Vague prompts.** The assistant cannot see the meeting where you decided the approach.
- **Treating `CLAUDE.md` as a lock.** It is context. The docs say that instructions you keep emphasising and the assistant keeps missing belong in a hook or a deny rule.
- **Stuffing `CLAUDE.md`.** The docs suggest keeping each file short, under about 200 lines, since longer files reduce how well instructions are followed.
- **Giant tasks.** Ask for one small, checkable change at a time, so each diff stays readable.
- **Pasting secrets into prompts or files.** Treat anything you paste as leaving your machine unless your tool's own documentation says otherwise, and keys typed into code can end up in Git history. Use environment variables, and deny reads of secret files.
- **Trusting "all tests pass" in a summary.** Ask for the command and its output, or run it yourself.

## Key takeaways

- An assistant proposes; you review the diff and own the result.
- Give small, specific tasks and a pass/fail check such as `pytest`.
- Put project knowledge in `CLAUDE.md`, but enforce hard rules with permissions or hooks, because CLAUDE.md is context, not enforcement.
- Never paste secrets, and verify claims by running the tests yourself.
