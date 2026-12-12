---
name: session-cleanup
description: End-of-session close-out pass that reviews the whole session diff and finishes it: updates the changelog and stale docs, writes the ADR the session earned, confirms the quality gate, sweeps worktrees, then commits and pushes. Reports in a few sentences, not a to-do list. Use when the user wraps up or says "wrap up", "session cleanup", "close out", "done for now", or "what's left before I stop".
disable-model-invocation: true
---

# session-cleanup

The deliberate close-out. The `doc-staleness` hook (per edited file) and the
unpushed-commits warning only nudge, narrowly. This skill reviews the **whole
session diff** at once and acts on it. Run it before stopping.

**Two ways in:** the user asks ("wrap up", "close out"), or the `keep-going`
hook injects it when the locked goal is genuinely done. The hook points the
agent at this procedure; it does not invoke the skill. The auto-trigger fires
once per locked goal, then the hook disarms.

## Workflow

> **Context discipline:** dispatch the session-diff read and the quality-gate
> run to a subagent; the main agent acts on the returned punch list and never
> holds the full diff or test logs.

The steps run in order; step 1's file set drives every later step.

1. **Scope the session.** `git status` and `git diff --stat` (and staged). List
   every file touched this session: code, docs, config.
2. **Reconcile the changelog.** [commit-pr](../commit-pr/SKILL.md) writes a
   `CHANGELOG.md` line at commit time, so this step is a best-effort reconcile,
   not authorship. For each commit since the last recorded one, check whether
   its subject is already in `CHANGELOG.md`. Match rule: recorded if the commit
   subject **equals** a `CHANGELOG.md` line's subject, or equals it after
   stripping a trailing ` (#<digits>)` **from the commit subject only**. (A
   GitHub squash-merge appends ` (#N)` to the merged subject, but the line was
   written pre-merge; stripping the file's lines too would let an author-written
   `(#N)` false-match an unrelated commit.) Already there: skip. Missing: append
   `- YYYY-MM-DD  <commit-subject>`. No `CHANGELOG.md`: fall back to the state or
   handoff doc (e.g. `docs/STATE.md`), else note it lives only in git history.
   Append-only; never rewrite past entries.

   **TODO reconcile.** Same pass, `TODO.md`: tick any `- [ ]` item this
   session's commits or PRs closed, as `- [x] <item> — <ref>` (ref = the closing
   commit subject or #PR). Append newly found pending items as `- [ ] <item>`.
   Never delete history-worthy detail.
3. **Stale-doc sweep.** For each README, doc or comment that references a file or
   symbol changed this session, check it still reads true. Fix the small ones;
   flag the rest. The per-edit hook cannot do this cross-file check.
   **Repo-map drift:** if this session added a top-level dir or a new doc type
   (e.g. a first `docs/runbooks/`), check the `CLAUDE.md` Repo map lists it; add
   the one-line entry if missing.
4. **Decision check.** Did any choice this session pass the 3-criteria ADR gate
   (hard to reverse, surprising without explanation, a real trade-off)? If yes
   and no ADR exists, write one. **Compound the learnings:** consume any
   `CAPTURE:` lines a reviewer or QA agent emitted this session. Each
   generalisable bug class becomes a memory file (lead with the symptom or error
   string so a later `grep` finds the fix), unless you log it as a one-off with a
   reason. Same for any non-obvious gotcha. Write the memory or rule the CAPTURE
   asks for rather than reporting it back. Do not hard-block the close on this (a
   gate here trains skim-past). Most sessions produce zero.
5. **Decision-grounds sweep** (the [decision-grounds](../decision-grounds/SKILL.md)
   skill).
   (a) **Open risks:** scan the artifacts that locked this session (PRDs, plans,
   issues, ADRs, specs) for any **⚠️ ASSUMPTION** still open. Measure it now and
   flip it to ✅ or ❓; verifying is cheaper than telling the user it is
   unverified. Only a ground you cannot measure reaches the report, as one clause.
   (b) **Register sync:** append each Decision Grounds block newly locked this
   session into `DECISIONS.md` with a backlink to its source artifact (the block
   in the artifact stays the source of truth). Keep the register **sorted
   unverified-first**.
6. **Quality gate.** Confirm typecheck, lint and tests ran green for this
   session's changes. Never run: run them now. Red: surface it and do not call the
   session clean.
7. **Commit and push.** Never hand the user a `git add … && git commit … && git
   push` line to paste; they asked for the work finished. Commit this session's
   work with a real message, then `git push`. Non-fast-forward: `git fetch`,
   rebase, push again; that is a normal parallel-session collision. Never
   auto-run a force-push, a tag, or a push of a branch on a public or
   client-visible repo; those still need an ask.
8. **Worktree sweep.** If `wt list` shows more than the primary worktree, run
   `wt sweep` (dry run, read-only; gh-backed, so it catches squash and rebase
   merges the SessionStart nag misses). Note any worktree flagged `remove` or
   `delete` (merged and clean) and any `stray` line (an orphaned dev-server
   process from a worktree already removed; deleting the dir does not kill it).
   Then run `wt sweep --apply` yourself: it never touches dirty or unmerged
   worktrees, so it can only delete merged-and-clean copies and their dev-server
   processes.
   **Orphans too.** A full repo copy under `.claude/worktrees/` that `git worktree
   list` does not know is not a worktree, and `wt sweep` ignores it. Check it for
   anything unique (`git status`, unpushed commits, ignored files that exist only
   there). Nothing unique: delete it and say so in one clause. Something unique:
   that earns a line in the report.
   No linked worktrees and no orphans: skip silently.
   **Handoffs too.** Same step, one line:
   `find tmp/handoffs -name '*.md' -mtime +14 -delete`. Gitignore never clears
   the dir, so old [handoff](../handoff/SKILL.md) files pile up. Silent unless it
   deleted something.
9. **Report: a few sentences, nothing more.**
   - **One sentence** saying the session is closed and what shipped, as an
     outcome: "runway fix + doc reconcile committed and pushed; gates green."
   - **At most three more sentences**, only for something the user must act on or
     decide. Nothing to act on: say so in one clause and stop.
   - **No `DONE:` / `DECIDED:` / `OPEN:` headers, no per-file inventory, no
     line-number citations, no restating what you fixed and why.** The changelog
     and commit message hold that.
   - A number survives only when it changed something. A gate at baseline is
     "gates green", not four figures.
   - Nothing enters the report that you could have fixed. If it reads like a
     to-do list for the user, return to the step that owns the item and do it.
   Unfinished work: suggest `/handoff` in one clause; do not fold its work in here.

   **The bar:** the user finishes it in one pass, knows whether they have to do
   anything, and never wonders what is hiding behind it.

## Apply vs propose

Default is **act**. Why: an ADR, a worktree deletion and a push all came back as
homework in a skimmed report, and the user had to ask for each to be finished.

| | do this | examples |
|---|---|---|
| **Auto-apply** | mechanical, reversible, or recoverable from git: act now | changelog/state-doc reconcile, `TODO.md` tick/append, a doc typo, `DECISIONS.md` register sync, run the quality gate, **write the ADR**, **commit + push**, **`wt sweep --apply`**, **delete an orphaned worktree with nothing unique in it** |
| **Propose** | a real fork the user owns, one clause each | a refactor beyond the session's scope, a contested trade-off, an unresolved ⚠️ |
| **Never** | needs an explicit ask | deploy, force-push, tag, a push to a public/client-visible repo, deleting anything git does not already have |

Writing the ADR is the point of step 4: an ADR left as a proposal in a skimmed
report was never written. A wrong ADR is one commit to fix; an absent one is a
decision argued again from scratch.

Not a commit-message skill. Use [commit-pr](../commit-pr/SKILL.md) when the work
wants a PR rather than a straight commit to the branch.
