---
name: session-cleanup
description: End-of-session close-out pass that reviews the whole session diff — append what shipped to the project's changelog or state doc, sweep docs the changed files may have made stale, catch a missed ADR or memory, confirm the quality gate, and surface unpushed commits. Use when you wrap up a work session, say "wrap up", "session cleanup", "close out", "done for now", or "what's left before I stop".
---


# session-cleanup

The deliberate close-out. The `doc-staleness` and `sync-warn-unpushed` hooks
only nudge **per file, passively** — this skill reviews the **whole session
diff** at once and acts on it. Run it before stopping.

## Workflow

1. **Scope the session.** `git status` + `git diff --stat` (and staged). List
   every file touched this session — code, docs, config. This set drives every
   step below.
2. **Record what shipped.** Append a one-line caveman entry per change to the
   project's running record: `CHANGELOG.md` if it exists, else the state /
   handoff doc (e.g. `docs/STATE.md`), else note that it lives only in git
   history. Append-only — never rewrite past entries.
3. **Stale-doc sweep.** For each README, doc, or comment that *references* a
   file or symbol changed this session, check it still reads true. Fix the
   small ones; flag the rest. This is the cross-file check the per-edit hook
   cannot do.
4. **Decision check.** Did any choice this session pass the 3-criteria ADR gate
   — hard to reverse · surprising without explanation · a real trade-off? If
   yes and no ADR exists, write one. Anything non-obvious worth a memory file?
5. **Quality gate.** Confirm typecheck + lint + tests ran green for this
   session's changes. Never run → run them now. Red → surface it, do not call
   the session clean.
6. **Unpushed.** `git rev-list --count @{u}..HEAD`. Surface unpushed commits —
   do **not** auto-push (pushing is publishing). Offer the `git push` command.
7. **Report.** BLUF: what shipped · what is still open · what needs the user
   (unpushed branch, an unresolved failure, a decision to confirm).

## Notes

- Read-and-report by default. Apply small fixes (doc typos, a changelog line);
  for anything with judgement — a new ADR, a force-push, a refactor — propose,
  don't auto-apply.
- Not a commit skill. If the session's work should be committed, hand off to
  `commit-pr`.
