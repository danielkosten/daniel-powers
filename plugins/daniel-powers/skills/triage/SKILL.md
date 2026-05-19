---
name: triage
description: "Review needs-triage issues and PRDs on the tracker before they reach architect: confirm each is well-shaped and not a duplicate, set priority, then approve it into the build flow or send it back to shape. Use when you say \"triage\", \"triage the issues\", \"review incoming issues\", \"what should I build next\", or after to-prd / to-issues publishes a needs-triage item."
---


# Triage

The gate between a published issue / PRD and `architect`. `to-prd` and
`to-issues` label new work `needs-triage`; triage clears that label — every item
is either approved into the build flow or sent back to `shape`.

Minimal by design: a solo-dev review pass, not a multi-role state machine.

## 1. Gather the needs-triage items

Find open tracker items labelled `needs-triage` — the project's tracker (GitHub
Issues by default; confirm in `CLAUDE.md`). For a repo with no tracker, the
items are the `docs/` PRD / issue files. Read each one's full body. If you
named a specific item, triage only that.

## 2. Triage each item — decide, do not defer

For each item, make the call:

- **Well-shaped?** It has a clear problem, current state, affected surface, and
  acceptance criteria / scope. Thin or ambiguous → **send back to `shape`** and
  say exactly what is missing.
- **Duplicate or overlap?** Check open items and recent commits. A duplicate is
  closed, linked to the original.
- **Priority** — `now` / `next` / `later`, judged against the project's North
  Stars (project `CLAUDE.md`) and the cost of *not* doing it.
- **Lane sanity** — `shape` already chose issue vs PRD; flag only a clear
  mismatch (a multi-slice change filed as one issue, or the reverse).

## 3. Clear the label and route

- **Approved** → replace `needs-triage` with `triaged` + a priority label.
  - a **PRD** → hand off to `architect` for the vertical plan;
  - a single **issue** → it is ready to build directly. A surgical slice needs
    no `architect` pass: the main agent implements it, applying `tdd` for any
    non-trivial behavior change and the workload-matched craft skill
    (`python-automation` / `sql` / `website`), and dispatching one `implementer`
    only if context isolation genuinely helps.
- **Sent back** → keep it open, swap `needs-triage` for `needs-shape`, comment
  what shaping must resolve.
- **Duplicate** → closed and linked.

## 4. Report

A short table — item · decision (approved / back-to-shape / duplicate) ·
priority · next owner — and state what the user should pick up first.
