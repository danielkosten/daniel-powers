# Parallel agents — the worktree workflow

**Status:** Reference. Written 2026-05-19. Decision record: `docs/adr/0017`.
**Why this exists:** When you run several agents at once, each building its own
PR, they all share one checkout — and a git checkout has exactly **one** branch,
**one** working tree, **one** index. N agents in it stomp each other's branch
and uncommitted edits; one agent's commit scoops another's work. This doc is the
workflow that ends that.

## The model — one worktree per stream

`git worktree` gives one repo **multiple working directories**, each with its
own branch, files, and index, over a shared `.git`. One concurrent task = one
worktree = one agent. They cannot collide; conflicts surface only at merge time
into `main`, which is normal and git's job.

```
                  .git  (shared objects + refs)
                   │
   daniel-powers/        ../daniel-powers-feat-a/   ../daniel-powers-feat-b/
   main  (PRIMARY)            feat-a                        feat-b
   no agent edits here        agent A                       agent B
```

## `wt` — the helper

Lives at `plugins/daniel-powers/bin/wt`. Symlink it onto your `PATH` — see
the README "Parallel agents" section for the one-liner.

| Command | Does |
|---|---|
| `wt new <topic>` | create `../<repo>-<topic>` on branch `<topic>` off `origin/<default>` |
| `wt list` | list worktrees + branches; `ACTIVE` = an agent claimed it in the last 12h |
| `wt done <topic> [--force]` | remove a worktree + branch — refuses unless the PR is merged (`--force` overrides) |
| `wt sweep [--apply]` | report stale worktrees + merged orphan branches; `--apply` removes the safe ones |

Per-stream loop: `wt new feat-x` → `cd ../<repo>-feat-x` → build → `commit-pr`
(it branches/commits/PRs from inside the worktree) → you merge the PR →
`wt done feat-x`.

## The guardrails (Claude Code hooks)

- **`worktree-tripwire`** — in the **primary** checkout: `git switch -c` /
  `checkout -b` is **blocked** (branching = a new stream → must be a worktree);
  an `Edit`/`Write` on the default branch **warns once per session**. Linked
  worktrees are never touched — they are already isolated.
- **`worktree-presence`** — on session start inside a linked worktree: warns if
  another agent session was active there in the last 12h (one worktree, one
  agent), and nags when 4+ linked worktrees pile up (run `wt sweep`).

## Cleanup — never lose work

`wt done` and `wt sweep` only ever remove what is **unambiguously safe**: a
worktree that is clean *and* whose branch is merged, or a merged branch with no
worktree. A worktree with uncommitted changes, or a branch with unmerged
commits, is **reported, never removed** — even with `--apply`. `wt sweep` is
dry-run by default; `--apply` performs the safe removals.

Markers (`dp-wt-active-*`, `dp-wt-warned-*`) live in `$TMPDIR` and are
swept after 12h by `sync-pull.sh`, alongside the keep-going markers.

## Non-goals

- **No auto-merge.** Merging a worktree branch to `main` stays a human/PR
  decision (`commit-pr` → PR → you merge). `wt done` only cleans up afterwards.
- **No repo-level "is any agent here" lock.** Worktrees make agents
  structurally non-colliding, so a lock is a band-aid for a problem the
  structure removes. Presence detection is scoped to a *single worktree*, where
  it is precise instead of noisy. See `docs/adr/0017`.
