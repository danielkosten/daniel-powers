---
name: handoff
description: Compact the current conversation into a handoff doc so a fresh agent can continue mid-stream. Use when you say "hand off", "handoff", "pick this up in a fresh agent", "continue in a new session", or similar. Distinct from session-cleanup — handoff = mid-stream continuation (conversation moves elsewhere, work is not done); session-cleanup = end-of-session closure (changelog, quality gate, done).
argument-hint: "What will the next session focus on?"
---


# handoff

Mid-stream transfer to a fresh agent. The current conversation ends; another picks up exactly where this one stopped.

## When to use

Use when you say "hand off", "handoff", "pick this up in a fresh agent", or "continue in a new session". If the session is *finishing* (not continuing elsewhere), use `session-cleanup` instead.

## Workflow

1. **Capture intent + mode.** State what the session was doing and *how* — e.g. "mid-implementation of X, grilling approach Y, mid-debugging Z". A fresh agent must inherit the mode, not just the facts.
2. **Summarise state.** What is done, what is in-progress, what is blocked. Be exact — file paths, branch name, last command run, last decision made.
3. **Do not duplicate.** Skip anything already captured in PRDs, ADRs, plans, issues, commits, or diffs. Reference those by path or URL instead.
4. **Suggest skills.** List any skills the next agent should load (e.g. `python-automation`, `commit-pr`).
5. **Tailor if argument given.** If an argument was passed, treat it as what the next session will focus on — shape the doc around that goal.
6. **Write the file.**
   - Run `mktemp "${TMPDIR:-/tmp}/handoff-XXXXXX.md"` to get the path (BSD `mktemp` on macOS — pass a full template, not `-t`).
   - Read the file before writing to it (Claude Code's Write tool requires a prior Read on the file).
   - Write the handoff doc to that path.
7. **Report the path.** Print the temp-file path so you can paste it into a fresh agent's first message.

## No configuration

No hooks, no scripts, nothing to configure.
