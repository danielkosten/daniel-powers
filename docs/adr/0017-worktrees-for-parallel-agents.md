# 0017 — Worktrees, not a lock registry, for parallel agents

**2026-05-19.** When you run several agents at once, each building a PR, all in
one checkout, they collide. A git checkout has exactly one branch, one working tree, one
index — N agents in it stomp each other's branch and uncommitted edits, and one
agent's commit scoops another's work. The fix had a real fork.

**The decision.** Parallel streams are isolated by **git worktrees** — one
worktree (own dir, own branch, own index) per concurrent task — not by a
coordination lock over a shared checkout. A `wt` helper creates / lists /
cleans worktrees; a `worktree-tripwire` hook **blocks** `git switch -c` in the
primary checkout (branching = a new stream → must be a worktree) and **warns**
once per session on a direct default-branch edit; a `worktree-presence` hook
warns when two agent sessions land in the *same* worktree.

**Why not the lock registry.** The first instinct is a check for "is
another agent working in this repo". A lock is a band-aid: it serialises the
work you wanted parallel, and it is fragile (a crashed session leaks the lock).
Worktrees remove the *reason* for a repo-level lock — separate working
directories physically cannot collide. Presence detection still earns a place,
but scoped to a *single worktree* (one worktree, one agent), where the signal
is precise instead of always-on noise.

**Why block branching but only warn on edits.** `git switch -c` in a shared
tree swaps HEAD under every other agent — the unambiguous "I am starting a
parallel stream" act → hard block, with an escape hatch (run it yourself).
A direct edit on the default branch is sometimes a legitimate quick fix in what
is also a config repo → a once-per-session nudge, never a block. This mirrors
`git-guardrails.sh`: block the unrecoverable act, allow-with-warning the rest.

**Trade-off.** Worktrees cost sibling directories on disk and a cleanup
discipline (`wt sweep`, the 12h marker sweep, the clutter nag). The lock would
have cost nothing on disk but capped real parallelism and leaked on crashes.
Disk + a sweep is the cheaper price.

**Reversal cost.** Low. The hooks, the `wt` helper, and the marker sweep are
removable in isolation; nothing else is built against them. This is an ADR for
the *rejection* it records — a future reader who wants the lock registry should
find why it was already declined, not rebuild it.
