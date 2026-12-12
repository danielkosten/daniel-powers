---
name: commit-pr
description: >-
  Commits, pushes and, in a PR-workflow repo, opens a pull request in one disciplined pass: reads the diff, runs the quality gate, branches when the repo uses PRs, writes a terse commit message, and verifies. Use when the user asks to commit, push, ship or PR the current work, or says "commit and PR this", "open a PR", or "ship it".
disable-model-invocation: true
---

# commit-pr

One pass: read diff, quality gate, branch (if PR repo), commit, push, PR (if PR
repo), verify. Invoking this skill **is** the explicit ask to commit and push;
without it, never commit or push unprompted. Never auto-merge.

A merge or rebase that lands in conflict: read each side's commit messages or
PRs for intent, resolve every hunk keeping both intents (if incompatible, pick
the one matching the merge's goal, note the trade-off, invent no behaviour),
never `--abort`, run typecheck, tests and format, then stage and finish the
merge or rebase. Never hand-pick hunks ad hoc.

## Repo mode: decide first

Not every repo uses pull requests. Classify before branching:

- **PR mode**: feature work in a shared repo (more than one committer, PR-merge
  commits in recent history, a `CONTRIBUTING.md`, or branch protection). Work
  goes on a feature branch and lands via PR.
- **Solo / checkpoint mode**: one committer and recent history is direct commits
  to the default branch with no PR merges (a personal repo, a config repo). A
  branch with a self-approved PR is empty ceremony: commit straight to the
  default branch and push.

Detect: `git shortlog -sne -30` (how many committers), `git log --merges -20`
(any PR merges), and whether a `CONTRIBUTING.md` exists. One committer and no
merges means solo mode. Mixed signals: ask the user, do not guess.

### Base branch: never the deploying branch

In PR mode, pick the PR's target before branching. If the remote has a `dev`
branch (`git ls-remote --heads origin dev`), the feature branch starts from
`origin/dev` and the PR goes into `dev`, through `--base dev`. The default
branch (`master` or `main`) deploys, and it only takes the `dev` to default
promotion PR. Never point a feature PR at it, and never edit or skip a check
that refuses a PR into it. A repo with no `dev` uses the default branch as the
base. Why: in one repo the default branch deployed to production on every push
and a CI check refused any PR into it that was not from `dev`; opening a PR
without `--base` targets the default branch, so it would have opened the PR
straight at production.

## Workflow

> **Context discipline:** dispatch the diff-read (step 1) and the quality gate
> (step 2) to a subagent; the main agent acts on the returned punch list and
> never holds the full diff or test logs.

1. **Read the diff.** `git status`, then `git diff` (and `--staged`). Know what
   every hunk does; never blind `git add -A`. Confirm no secret, `.env`, key or
   credential file is in the set; if one is, stop and tell the user. Nothing
   worth committing: stop. Diff spans unrelated changes: say so and ask whether
   to split (a deliberate checkpoint commit is fine; confirm intent).
2. **Quality gate.** Run the project's typecheck, lint and tests (the exact
   commands live in `AGENTS.md`, `CLAUDE.md`, `package.json` or `Makefile`).
   Red: **stop, report the failure, do not ship.**
3. **Branch.** *PR mode*: `git switch -c <kebab-topic> origin/<base>`, where the
   base comes from "Base branch" above; never commit straight to the base or
   the default branch. *Solo mode*: stay on the default branch.
4. **Stage and commit.** Stage the intended files explicitly. Terse register:
   imperative one-line subject (`fix:` / `feat:` / `chore:`); a body only where
   the why is non-obvious. If the current runtime has an established co-author
   trailer, append that exact trailer; otherwise omit AI attribution.

   **Doc-currency, in the same commit as the change**, once the subject is set:
   (a) Append it as a `CHANGELOG.md` line at repo root: `- YYYY-MM-DD  <subject>`
   (run's date, subject **verbatim**: it is the dedup key
   [session-cleanup](../session-cleanup/SKILL.md) checks later). Missing file:
   create it first with header
   `# Changelog\n\nWhat shipped. One line per change, append-only (newest at
   bottom).\nEach line indexes into git/PRs — never re-describes.\n`.
   (b) Best-effort: if the commit plainly closes an open `- [ ]` line in
   `TODO.md`, flip it to `- [x] ... — <subject>`. Unsure, or no `TODO.md`: skip;
   never invent items; session-cleanup reconciles later.
   (c) `git add` the code, `CHANGELOG.md` and `TODO.md` together, then commit.
   Use the commit **subject**, never the PR title: the title does not exist
   until step 6, and the subject works in solo mode too.

5. **Push.** *PR mode*: `git push -u origin <branch>`. *Solo mode*: `git push`.
6. **Open the PR.** *PR mode only*: use the GitHub CLI's pull-request create
   command with `--base <base>`, `--title <t>` and `--body-file <f>`. Title is
   the commit subject from step 4, **verbatim**: a GitHub squash-merge rewrites
   the merged subject to `<PR title> (#N)`, and reusing the subject keeps the
   CHANGELOG dedup key matchable. Body: a one-line bottom-line summary, bullets
   of what changed, and the test evidence from step 2. End the body with the
   current runtime's standard agent attribution if one exists; omit runtime
   boilerplate when unsure.

   *Solo mode*: skip; the push is the ship. Say so plainly.
7. **Verify.** *PR mode*: print the PR URL and run `gh pr view` to confirm it is
   open. *Solo mode*: print `git log --oneline -1`, confirm `git status` is clean
   and `git rev-list --count @{u}..HEAD` is `0`. Leave a way to check.

## Notes

- No `gh` installed, or no GitHub remote: treat as solo mode (commit and push;
  report that a PR would need a remote or `gh`).
- One topic per branch in PR mode. Unrelated changes: propose a split first.
