---
name: triage
description: "Reviews needs-triage issues and PRDs on the tracker before they reach architect: confirms each is well-shaped and not a duplicate, sets priority, then approves it into the build flow or sends it back to shape. Use when the user says \"triage\", \"triage the issues\", \"review incoming issues\", \"what should I build next\", or after to-prd / to-issues publishes a needs-triage item."
disable-model-invocation: true
---


# Triage

The gate between a published issue / PRD and `architect`
(`../architect/SKILL.md`). Every item is either approved into the build flow or
sent back to `shape` (`../shape/SKILL.md`). How "pending" and "cleared" are
marked depends on the project's tracker (`Tracker:` line in the `CLAUDE.md`
Standards Anchor):

- **GitHub**: `to-prd` / `to-issues` label new work `needs-triage`; triage
  clears that label.
- **Local** (the default for single-user and local-spec repos): new work lands
  as files in `docs/issues/` and `docs/prd/`; "pending" = a file with no
  `triaged` status stamp, "cleared" = triage stamps the decision into the file.

Minimal by design: a solo-dev review pass, not a multi-role state machine.

## 1. Gather the pending items

Read the `Tracker:` line in `CLAUDE.md`, then collect what is pending:

- **GitHub**: open items labelled `needs-triage` via the `gh` CLI.
- **Local**: every file in `docs/issues/` and `docs/prd/` that does not already
  carry a `triaged` / `needs-shape` / `duplicate` status stamp.

Read each one's full body. If the user named a specific item, triage only that.

## 2. Triage each item: decide, do not defer

For each item, make the call:

- **Well-shaped?** It has a clear problem, current state, affected surface, and
  acceptance criteria / scope. Thin or ambiguous means **send back to `shape`**,
  and say exactly what is missing.
- **Duplicate or overlap?** Check open items and recent commits. A duplicate is
  closed, linked to the original.
- **Priority**: `now` / `next` / `later`, judged against the project's North
  Stars (project `CLAUDE.md`) and the cost of *not* doing it.
- **Lane sanity**: `shape` already chose issue vs PRD; flag only a clear
  mismatch (a multi-slice change filed as one issue, or the reverse).

## 3. Record the decision and route

Apply the decision in the project's tracker: GitHub via labels (`gh`), local via
a small status stamp at the top of the file (`status:` + `priority:` frontmatter).

- **Approved**: GitHub: replace `needs-triage` with `triaged` + a priority
  label. Local: stamp `status: triaged` + `priority: now|next|later`.
  - a **PRD** goes to `architect` for the vertical plan;
  - a single **issue** is ready to build directly. A surgical slice needs no
    `architect` pass: the main agent implements it, applying TDD
    (`../tdd/SKILL.md`) for any non-trivial behavior change and the
    workload-matched craft skill (`../typescript-default/SKILL.md` /
    `../sql/SKILL.md`; **`../product-ux/SKILL.md` whenever the issue touches an
    interface**, because this direct-build path skips the architect, so nothing
    else will apply the UI floor), and dispatching one implementer only if
    context isolation genuinely helps.
- **Sent back**: GitHub: swap `needs-triage` for `needs-shape`, comment what
  shaping must resolve. Local: stamp `status: needs-shape` and note what is
  missing in the file.
- **Duplicate**: GitHub: closed and linked to the original. Local: stamp
  `status: duplicate` with a link to the original file; do not delete it.

## 4. Report

A short table (item · decision (approved / back-to-shape / duplicate) ·
priority · next owner) and state what the user should pick up first.
