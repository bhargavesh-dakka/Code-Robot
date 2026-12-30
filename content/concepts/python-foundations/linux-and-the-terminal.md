---
id: linux-and-the-terminal
world: python-foundations
title: Linux and the Terminal
prerequisites: []
difficulty: beginner
lab: linux-and-the-terminal-lab
sources:
  - {title: "GNU Bash Reference Manual: Pipelines", url: "https://www.gnu.org/software/bash/manual/html_node/Pipelines.html"}
  - {title: "GNU Bash Reference Manual: Redirections", url: "https://www.gnu.org/software/bash/manual/html_node/Redirections.html"}
  - {title: "GNU Bash Reference Manual: Filename Expansion", url: "https://www.gnu.org/software/bash/manual/html_node/Filename-Expansion.html"}
  - {title: "GNU Bash Reference Manual: Pattern Matching", url: "https://www.gnu.org/software/bash/manual/html_node/Pattern-Matching.html"}
  - {title: "Linux man-pages: path_resolution(7)", url: "https://man7.org/linux/man-pages/man7/path_resolution.7.html"}
  - {title: "GNU Coreutils: What information ls lists", url: "https://www.gnu.org/software/coreutils/manual/html_node/What-information-is-listed.html"}
  - {title: "GNU Coreutils: uniq", url: "https://www.gnu.org/software/coreutils/manual/html_node/uniq-invocation.html"}
  - {title: "GNU Coreutils: head", url: "https://www.gnu.org/software/coreutils/manual/html_node/head-invocation.html"}
last_verified: 2026-12-30
questions:
  - id: q-linux-and-the-terminal-1
    type: multiple_choice
    prompt: "You are in /home/ana and run a command with the path ../bob/notes.txt. Which absolute path does it refer to?"
    options:
      - "/home/ana/bob/notes.txt"
      - "/home/bob/notes.txt"
      - "/bob/notes.txt"
      - "/home/ana/../bob/notes.txt is invalid because .. cannot be used in a path"
    correct: 1
  - id: q-linux-and-the-terminal-2
    type: fill_blank
    prompt: "In the command `grep error app.log | sort`, the character | is called a ___, and it feeds the output of grep into sort."
    accepted: [pipe, pipeline, "pipe operator", "pipe character", "pipe symbol"]
  - id: q-linux-and-the-terminal-3
    type: multiple_choice
    prompt: "You run `uniq` on a file whose lines are `a`, `b`, `a`. What does it print?"
    options:
      - "Only a and b, because it removes every repeat"
      - "Only b, because a appears twice in the file"
      - "All three lines, because the a lines are apart"
      - "Nothing, because the input is not sorted first"
    correct: 2
  - id: q-linux-and-the-terminal-4
    type: match_pairs
    prompt: "Match each shell notation with what it does."
    pairs:
      - ["cmd > out.txt", "Writes standard output to a file, replacing its contents"]
      - ["cmd >> out.txt", "Appends standard output to the end of a file"]
      - ["cmd1 | cmd2", "Sends the output of cmd1 to the input of cmd2"]
      - ["*.py", "Pattern the shell expands to matching file names"]
---
## What it is

A **terminal** is a text window where you type commands and read the replies. The program that reads your command and runs it is the **shell**. **Bash** is one such shell. The commands in this lesson come from the GNU and Linux tool sets and are written for Bash.

Key terms:

- **Command**: a program name followed by **arguments**, such as `ls -l docs`.
- **Working directory**: the folder your commands treat as "here".
- **Path**: the text that names a file or folder. One that starts with `/` is **absolute**. Any other path is **relative** and starts from the working directory.
- **Standard input and output**: the default places a program reads from (standard input) and writes to (standard output). Redirection, below, lets you point them at files.

## Why it matters

Several tools in the next lessons, such as Git and `uv`, are used from the command line.

Without the basics you cannot navigate a project, read an error that names a path, or combine small tools. With them, one short line can filter and reshape text that would take many clicks to handle by hand.

## When to use it

Reach for the terminal when you need to:

- move around and inspect a project (`cd`, `ls`);
- run developer tools that are command-line first;
- repeat a task exactly, because a command can be typed again or saved;
- combine small tools into a larger job.

You can skip it for one-off tasks that a graphical tool does well, such as previewing an image. Treat the terminal as a precise way to say what you want, not as a replacement for every graphical tool.

## How it works

**Paths.** The Linux manual page on path resolution says a path starting with `/` begins at the root directory, and any other path begins at the working directory. By convention every directory has an entry `.` for itself and `..` for its parent, and you cannot climb above the root: `/..` is the same as `/`.

**Patterns (globs).** The shell, not the command, expands a word containing an unquoted `*`, `?` or `[`. It replaces it with a sorted list of matching file names. `*` matches any string, `?` matches one character. If nothing matches, Bash leaves the word unchanged by default. A leading `.` in a file name must be matched explicitly, so `*` does not match hidden files such as `.env` unless an option such as `dotglob` is set.

**Redirection.** Before running a command, the shell can point its input or output somewhere else. `>` writes to a file (creating it, or emptying it if it exists), `>>` appends, and `<` reads input from a file. Redirections are processed from left to right, so order matters: `ls > dirlist 2>&1` sends both normal output and errors to the file, while `ls 2>&1 > dirlist` sends only normal output there.

**Pipelines.** `a | b` connects the output of `a` to the input of `b`. Each command in the pipeline runs as its own process, and by default the exit status of the whole pipeline is that of the last command.

**Small filters.** Pipelines work because many tools do one job on lines of text: `grep` prints lines that match a pattern, `sort` orders lines, `uniq` drops repeated lines, and `head` shows the first lines (ten by default).

## Types and variants

| Idea | What you type | Note |
|---|---|---|
| Absolute path | `/etc/hosts` | Starts at `/`, independent of where you are |
| Relative path | `docs/a.txt`, `../b` | Depends on the working directory |
| Glob pattern | `*.py`, `file?.txt` | Expanded by the shell before the command runs |
| Redirection | `>`, `>>`, `<`, `2>&1` | Changes where one command reads or writes |
| Pipeline | `a \| b \| c` | Chains commands |

The long listing from `ls -l` has one line per entry. Its fields are the file type and mode bits, link count, owner, group, size, timestamp and name. The first character gives the type: `-` for a regular file, `d` for a directory and `l` for a symbolic link. The next nine characters are the permission bits in three triples, such as `rw-r--r--`.

## Worked example

Suppose `app.log` has these four lines:

```text
ERROR disk full
INFO started
ERROR network down
ERROR disk full
```

List the distinct error lines:

```bash
grep ERROR app.log | sort | uniq > errors.txt
head -n 5 errors.txt
```

Step by step:

1. `grep ERROR app.log` keeps the three lines containing `ERROR`.
2. `sort` puts equal lines next to each other: both `ERROR disk full` lines come first, then `ERROR network down`.
3. `uniq` drops the repeated neighbour, leaving `ERROR disk full` and `ERROR network down`.
4. `> errors.txt` writes those two lines to a file instead of the screen.
5. `head -n 5` shows up to five lines of that file, here both.

The `sort` matters. `uniq` only detects repeated lines that are **adjacent**; the Coreutils manual says that to discard non-adjacent duplicates you may want `sort -u`. Without `sort`, the two `ERROR disk full` lines would be separated by `ERROR network down` and both would survive.

Path example: from `/home/ana`, `cd ../bob/./notes` means go up to `/home`, then into `bob`, skip `.`, then into `notes`, so you land in `/home/bob/notes`.

## Common mistakes

- **Expecting `uniq` to remove all duplicates.** It only collapses neighbours. Sort first.
- **Overwriting by accident.** `>` empties an existing file. Use `>>` to add to it.
- **Wrong redirection order.** `2>&1 > file` and `> file 2>&1` are different.
- **Forgetting that the shell expands globs.** The command sees the list of file names, not the pattern. Quote a pattern (`'*.py'`) when you want the tool itself to receive it.
- **Expecting `*` to match hidden files.** Names starting with `.` must be matched explicitly.
- **Copying commands into a different shell.** These commands are written for Bash; check the documentation of the shell you use before assuming they behave the same.
- **Confusing the lab with the real thing.** The lab for this lesson is a small Python simulation of path handling, patterns and filters. It does not run a real shell, and real tools have many more options.

## Key takeaways

- The terminal is where you type commands; the shell interprets them.
- Absolute paths start at `/`; relative paths start at the working directory, with `.` for here and `..` for the parent.
- The shell expands patterns like `*.py` before the command runs.
- `>` and `>>` redirect output to files; `|` chains commands so each reads the previous one's output.
- `uniq` only removes adjacent duplicates, so pair it with `sort`.
