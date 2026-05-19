---
name: commit-pr
description: Commit, push, and — in a PR-workflow repo — open a pull request in one disciplined pass: read the diff, run the quality gate, branch when the repo uses PRs, write a caveman-register commit message, and verify. Use when you ask to commit, push, ship, or PR the current work, or says "commit and PR this", "open a PR", or "ship it".
---


# commit-pr

One pass: read diff → quality gate → branch (if PR repo) → commit → push → PR
(if PR repo) → verify. Invoking this skill **is** the explicit ask — CLAUDE.md
bars committing/pushing otherwise. Never auto-merge.

## Repo mode — decide first

Not every repo uses pull requests. Classify before branching:

- **PR mode** — feature work in a shared repo: more than one committer, PR-merge
  commits in recent history, a `CONTRIBUTING.md`, or branch protection. Work
  goes on a feature branch and lands via PR.
- **Solo / checkpoint mode** — one committer and recent history is direct
  commits to the default branch with no PR merges (a personal repo, a config
  repo). A branch + self-approved PR is empty ceremony here — commit straight to
  the default branch and push.

Detect: `git shortlog -sne -30` (how many committers) + `git log --merges -20`
(any PR merges) + is there a `CONTRIBUTING.md`. One committer and no merges →
solo mode. Genuinely mixed signals → ask the user, do not guess.

## Workflow

1. **Read the diff.** `git status`, then `git diff` (and `--staged`). Know what
   every hunk does — never blind `git add -A`. Confirm no secret, `.env`, key,
   or credential file is in the set; if one is, stop and tell the user. Nothing
   worth committing → stop. Diff spans unrelated changes → say so and ask
   whether to split (a deliberate checkpoint commit is fine — confirm intent).
2. **Quality gate.** Run the project's typecheck + lint + tests (the exact
   commands live in `CLAUDE.md` / `package.json` / `Makefile`). Red → **stop,
   report the failure, do not ship.**
3. **Branch.** *PR mode* — on the default branch, `git switch -c <kebab-topic>`
   first; never commit straight to default. *Solo mode* — stay on the default
   branch; that is the repo's convention.
4. **Stage + commit.** Stage the intended files explicitly. Caveman register:
   imperative one-line subject (`fix:` / `feat:` / `chore:`); body only where
   the *why* is non-obvious. End every commit message with:

   ```
   Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>
   ```

5. **Push.** *PR mode* — `git push -u origin <branch>`. *Solo mode* —
   `git push`.
6. **Open the PR.** *PR mode only* — `gh pr create`, caveman title, body =
   BLUF line + bullets of what changed + the test evidence from step 2. End the
   PR body with:

   ```
   🤖 Generated with [Claude Code](https://claude.com/claude-code)
   ```

   *Solo mode* — skip; the push is the ship. Say so plainly.
7. **Verify.** *PR mode* — print the PR URL, `gh pr view` to confirm it is open.
   *Solo mode* — print `git log --oneline -1`, confirm `git status` is clean and
   `git rev-list --count @{u}..HEAD` is `0`. The Iron Law — leave a way to check.

## Notes

- No `gh` installed, or no GitHub remote → treat as solo mode (commit + push;
  report that a PR would need a remote / `gh`).
- One topic per branch in PR mode. Unrelated changes → propose a split first.
