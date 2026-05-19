---
name: to-issues
description: "Publish shaped work to the project's issue tracker as independently-grabbable issues — one surgical issue from shape's issue lane, or a set of tracer-bullet vertical slices from an architect plan or approved PRD. Use after shape routes a fork into the issue lane, after architect has produced a vertical plan, when converting a plan / spec / PRD into implementation tickets, or when you say \"turn this into issues\", \"create the tickets\", or \"break this into issues\"."
---


# To Issues

The single skill that writes issues to the project's issue tracker. It has two
entry points:

- **One issue** — `shape`'s issue lane produced a single surgical slice.
  Publish it directly; there is nothing to break down.
- **Many issues** — an `architect` vertical plan or an approved PRD needs to
  become a set of independently-grabbable tickets.

It does not decide *how* to slice — `architect` already did that. It formalizes
slices into tracker issues in the project's issue semantics.

## 1. Gather context

Work from what is already in context. If a reference is passed (issue
number, URL, or path), fetch it from the tracker and read its full body and
comments. Decide which entry point applies — one issue or many.

## 2. Ground in the current system

If you have not already explored the codebase, do so. Issue titles and bodies
use the project's domain glossary (`CONTEXT.md`) and respect ADRs in the area
touched.

## 3. Confirm the slices

For the **single-issue** path, skip to step 4 — the slice is already shaped.

For the **many-issues** path, take the vertical slices from the `architect`
plan. Each is a **tracer bullet**: a thin but complete path through every layer
it needs (schema, API, UI / caller surface, tests), demoable or verifiable on
its own. Do not re-slice horizontally into "all backend, then all frontend".

Mark each slice **AFK** or **HITL**:

- **AFK** — can be implemented and merged without human interaction.
- **HITL** — needs a human in the loop (an architectural call, a design review).
- Prefer AFK; mark HITL only when a real decision blocks autonomy.

Present the breakdown as a numbered list — title, type, blocked-by,
user-stories-covered — and ask the user:

- Is the granularity right (too coarse / too fine)?
- Are the dependency relationships correct?
- Should any slice be merged or split further?
- Are AFK / HITL marked correctly?

Iterate until the user approves the breakdown.

## 4. Publish

Publish each issue to the project's issue tracker (GitHub Issues by default —
confirm in the project's `CLAUDE.md` / Standards Anchor). Apply the
`needs-triage` label so each issue enters the normal `triage` flow.

Publish in dependency order — blockers first — so real issue identifiers can
fill each "Blocked by" field.

<issue-template>

## Parent

A reference to the parent PRD or issue on the tracker. Omit if there is no parent.

## What to build

The end-to-end behavior of this vertical slice — what it does, not a
layer-by-layer implementation breakdown.

## Current State

The relevant present behavior this slice changes.

## Affected Surface

The modules, interfaces, and journeys this slice touches.

## Acceptance Criteria

- [ ] Criterion 1
- [ ] Criterion 2

## Type

AFK or HITL.

## Blocked by

A reference to the blocking issue(s), or "None — can start immediately".

## Non-goals

What this slice deliberately does not do.

</issue-template>

Do not close or modify any parent issue.
