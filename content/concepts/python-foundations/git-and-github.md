---
id: git-and-github
world: python-foundations
title: Git and GitHub
prerequisites: [linux-and-the-terminal]
difficulty: beginner
lab: git-and-github-lab
sources:
  - {title: "Pro Git: What is Git?", url: "https://git-scm.com/book/en/v2/Getting-Started-What-is-Git%3F"}
  - {title: "Pro Git: Branches in a Nutshell", url: "https://git-scm.com/book/en/v2/Git-Branching-Branches-in-a-Nutshell"}
  - {title: "Pro Git: Basic Branching and Merging", url: "https://git-scm.com/book/en/v2/Git-Branching-Basic-Branching-and-Merging"}
  - {title: "Pro Git: Working with Remotes", url: "https://git-scm.com/book/en/v2/Git-Basics-Working-with-Remotes"}
  - {title: "Git documentation: git-merge-base", url: "https://git-scm.com/docs/git-merge-base"}
  - {title: "GitHub Docs: Pull requests", url: "https://docs.github.com/en/pull-requests/reference/pull-requests"}
last_verified: 2026-12-30
questions:
  - id: q-git-and-github-1
    type: multiple_choice
    prompt: "You are on a branch and run `git branch testing`. What happens?"
    options:
      - "Git creates a new branch at your current commit and moves HEAD onto it straight away"
      - "Git creates a new branch pointing at your current commit; HEAD stays put"
      - "Git copies the working files into a new folder named testing and opens it"
      - "Git switches to an existing branch called testing, failing if there is none"
    correct: 1
  - id: q-git-and-github-2
    type: multiple_choice
    prompt: "main has not received any new commits since you created `feature` from it, and you run `git merge feature` while on main. What does Git do?"
    options:
      - "It always creates a merge commit, which has two parents"
      - "It refuses, because both branches need new commits before a merge"
      - "It moves the main pointer to feature's commit (a fast-forward)"
      - "It deletes feature and copies its files into main, one by one"
    correct: 2
  - id: q-git-and-github-3
    type: ordering
    prompt: "Put the everyday Git workflow in order, from changing a file to sharing the work."
    items:
      - "Edit files in your working tree"
      - "Stage the changes you want with git add"
      - "Record the snapshot with git commit"
      - "Upload your commits with git push"
  - id: q-git-and-github-4
    type: match_pairs
    prompt: "Match each term with its meaning."
    pairs:
      - ["HEAD", "Pointer to the local branch you are currently on"]
      - ["Branch", "Lightweight movable pointer to a commit"]
      - ["git fetch", "Downloads new data from a remote without merging it into your work"]
      - ["Pull request", "GitHub feature for proposing, discussing and reviewing changes before they are merged"]
---
## What it is

**Git** is a version control system: it records the history of a project so you can see what changed, go back, and work on several lines of development at once. **GitHub** is a service that hosts Git repositories and adds collaboration features such as pull requests. The two are different things. Git works on your own computer without GitHub.

Key terms:

- **Repository**: a project plus its history.
- **Commit**: a saved snapshot of the project, with a message and a link to the commit or commits that came right before it (its **parents**).
- **Branch**: a lightweight, movable pointer to a commit.
- **HEAD**: a pointer to the local branch you are currently on.
- **Remote**: another copy of the repository, for example on GitHub. Cloning gives you one called `origin` by default.

## Why it matters

Without version control, history lives in file names like `report_final_v3_REAL.py`, and two people editing one file overwrite each other. Git keeps every committed snapshot, makes experiments cheap, and lets teammates combine work. It also underlies the collaboration tools you will meet later.

## When to use it

Use Git for essentially any project that has code you care about, even alone: it is your undo history. Use a remote such as GitHub when you want a backup, a second pair of eyes, or collaboration. Skip pull requests for throw-away experiments that nobody else will read.

## How it works

**Snapshots, not differences.** Pro Git explains that Git thinks of its data as a stream of snapshots of a small filesystem. Each commit stores a reference to a snapshot, and unchanged files are stored as a link to the identical earlier file. Most operations need only local data, so you can commit offline.

**Three states and three areas.** A file is *modified* (changed, not yet marked), *staged* (marked to go into the next commit) or *committed* (safely stored in your local database). These map to the working tree, the staging area (also called the index) and the Git directory. The basic workflow is: edit files, stage just the changes you want with `git add`, then `git commit`.

**Commits form a graph.** Every commit points at its parents: zero for the first commit, one for a normal commit, and more than one for a merge. So history is a directed graph, not a straight line.

**Branches are pointers.** `git branch testing` only creates a new pointer at the current commit; it does not switch to it. `git checkout testing` moves `HEAD` to it, and `git checkout -b testing` does both steps at once. (The Git documentation also uses `git switch -c` for creating and switching.) When you commit, the branch that `HEAD` points to moves forward.

**Merging.** To merge `feature` into `main`, you check out `main` and run `git merge feature`. There are two cases:

1. **Fast-forward**: the commit you are on is a direct ancestor of the one you merge. No divergent work exists, so Git just moves the pointer forward.
2. **Three-way merge**: the histories have diverged. Git uses the two branch tips and their common ancestor, then makes a **merge commit** with more than one parent. If both sides changed the same part of a file, Git stops with a **conflict** for you to resolve.

The common ancestor is found by `git merge-base`, which finds the best common ancestor of two commits. In its documentation, with `A` and `B` on branches that split at commit `1`, the merge base is `1`. A pair of commits can have more than one merge base, though simple histories like the ones here have one. `git merge-base --is-ancestor X Y` exits with status 0 if `X` is an ancestor of `Y`, which is how you can test for a fast-forward.

**Sharing.** `git fetch <remote>` downloads data you do not have yet but does not merge it. `git pull` fetches and then merges into your current branch when that branch tracks a remote branch. `git push <remote> <branch>` uploads your commits; it is rejected if someone else pushed first, so you fetch and combine their work, then push again.

## Types and variants

| Approach | Idea | Trade-off |
|---|---|---|
| Fast-forward merge | Move the branch pointer ahead | Clean line, but only possible when no divergence exists |
| Three-way merge | New merge commit with two parents | Keeps both lines of history; can conflict |
| Shared repository model (GitHub) | Collaborators push topic branches to one repository | Common with small teams and private projects |
| Fork and pull model (GitHub) | You fork, push to your fork, then open a pull request | Contributors need no write access upstream |

A **pull request** is a GitHub feature, not part of Git itself: a proposal to merge changes that others can discuss and review first. GitHub's pages for it include Conversation, Commits, Checks and Files changed. Drafts cannot be merged until marked ready.

## Worked example

Take this history, where `main` points at `C` and `feature` at `E`:

```text
A---B---C        main
     \
      D---E      feature
```

1. The common ancestor of `C` and `E` is `B`. `B` is not `C`, so `C` is not an ancestor of `E`: a fast-forward is impossible and Git makes a three-way merge with `B`, `C` and `E`.
2. The merge commit `F` has parents `C` and `E`. Running `git log --oneline --decorate --graph --all` draws both lines joining at `F`.
3. Alternatively, if `main` still pointed at `B`, then `B` is an ancestor of `E` and `git merge feature` would simply print `Fast-forward` and move `main` to `E`.

The commands, in a repository whose default branch is called `main` (here `main` gets no new commits while you work on `feature`, so this particular merge is a fast-forward):

```bash
git checkout -b feature
git add notes.md
git commit -m "Add notes"
git checkout main
git merge feature
```

The lab in this lesson is a toy model of exactly this graph: commits as a dictionary of parents, with functions for ancestors, merge base and the fast-forward decision.

## Common mistakes

- **Treating Git and GitHub as the same.** Git is the version control tool. GitHub hosts remotes and adds pull requests.
- **Thinking `git branch name` switches branches.** It only creates the pointer.
- **Forgetting to stage.** A commit contains what is in the staging area, not every edit in your working tree.
- **Pulling blindly.** `git fetch` is the safe look; `git pull` also merges.
- **Expecting `git log` to show every branch.** By default it shows history below the branch you are on; add `--all`.
- **Committing generated or secret files.** Anything committed is hard to lose, and that includes mistakes. Keep tokens and environment folders out of the repository.
- **Confusing the lab with real Git.** The lab is a plain-Python simulation, not Git.

## Key takeaways

- Git stores snapshots as a graph of commits; a branch is just a movable pointer, and HEAD says which one you are on.
- Files move from modified to staged to committed.
- A merge is either a fast-forward (no divergence) or a three-way merge that creates a merge commit.
- `fetch` downloads, `pull` downloads and merges, `push` uploads.
- GitHub adds hosting and pull requests on top of Git.
