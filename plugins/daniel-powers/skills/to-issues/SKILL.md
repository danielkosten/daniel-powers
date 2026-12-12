---
name: to-issues
description: "Publishes shaped work to the issue tracker as independently-grabbable issues: one surgical issue from shape's issue lane, or tracer-bullet slices from an architect plan or approved PRD. Use after shape or architect, or on \"turn this into issues\", \"create the tickets\", \"break this into issues\"."
disable-model-invocation: true
---


# To Issues

**One unbroken context window.** The grill, the spec it produced, and the
tickets this skill publishes all build on the same thinking. They stay in
**one** context window, no `/compact`, no `/clear`, until the tickets exist.
Each *implementer* starts fresh from its own ticket afterward: a ticket is
self-contained, the session that produced it is disposable. Watch the **smart
zone** (~150k tokens, the range where reasoning stays sharp): if the session
nears it before publishing is done, `/compact` at the nearest phase boundary
rather than push on degraded.

The single skill that writes issues to the project's issue tracker. It has two
entry points:

- **One issue**: `shape`'s issue lane (`../shape/SKILL.md`) produced a single
  surgical slice. Publish it directly; there is nothing to break down.
- **Many issues**: an `architect` vertical plan (`../architect/SKILL.md`) or an
  approved PRD (`../to-prd/SKILL.md`) needs to become a set of
  independently-grabbable tickets.

It does not decide *how* to slice, because `architect` already did that. It
formalizes slices into tracker issues in the project's issue semantics.

## 1. Gather context

Work from what is already in context. If a reference is passed (issue number,
URL, or path), fetch it from the tracker and read its full body and comments.
Decide which entry point applies: one issue or many.

## 2. Ground in the current system

If you have not already explored the codebase, do so. Issue titles and bodies
use the project's domain glossary (`CONTEXT.md`) and respect ADRs in the area
touched.

## 3. Confirm the slices

For the **single-issue** path, skip to step 4. The slice is already shaped.

For the **many-issues** path, take the vertical slices from the `architect`
plan. Each is a **tracer bullet**: a thin but complete path through every layer
it needs (schema, API, UI / caller surface, tests), demoable or verifiable on
its own. Do not re-slice horizontally into "all backend, then all frontend".

Mark each slice **AFK** or **HITL**:

- **AFK**: can be implemented and merged without human interaction.
- **HITL**: needs a human in the loop (an architectural call, a design review).
- Prefer AFK; mark HITL only when a real decision blocks autonomy.

Present the breakdown as a numbered list (title, type, blocked-by,
user-stories-covered) and ask the user:

- Is the granularity right (too coarse / too fine)?
- Are the dependency relationships correct?
- Should any slice be merged or split further?
- Are AFK / HITL marked correctly?

Revise and present again until the user approves the breakdown; publish nothing
before that.

## 4. Publish

Settle the **tracker** first: read the `Tracker:` line in the project's
`CLAUDE.md` Standards Anchor. Two lanes; the project's convention picks one. If
no tracker is declared, default to the **local lane** (a markdown file is
reversible; creating issues on the wrong remote is not) and note the choice back
to the user. Never improvise a destination per run.

**GitHub lane** (`Tracker: github`): publish each issue to GitHub Issues with
the `gh` CLI. Apply the `needs-triage` label so each enters the normal
`../triage/SKILL.md` flow. Publish in dependency order, blockers first, so real
issue identifiers can fill each "Blocked by" field.

**Local lane** (`Tracker: local`, the default for single-user and local-spec
repos): write each issue as a markdown spec at `docs/issues/<date>-<slug>.md`,
using the template below. The file *is* the issue: it doubles as the
implementer's spec and any seed-data source the work needs. Order by dependency
via a leading index in the slug; "Blocked by" cites the blocking file's path.
There is no `needs-triage` label, since triage is a read of the folder. Sync each
issue's Decision Grounds into the project's `DECISIONS.md` register (see
`../decision-grounds/SKILL.md`).

Before filing, run the verify-back pass in `../decision-grounds/SKILL.md`. No
load-bearing ground locks as a bare ⚠️ ASSUMPTION.

<issue-template>

## Parent

A reference to the parent PRD or issue on the tracker. Omit if there is no parent.

## What to build

The end-to-end behavior of this vertical slice: what it does, not a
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

A reference to the blocking issue(s), or "None, can start immediately".

## Non-goals

What this slice deliberately does not do.

## Decision Grounds

For any non-trivial decision this issue records, add the inline form (per the
`decision-grounds` skill; an issue is lighter than a PRD, so the inline form,
not the full block):

**Decision Grounds** (per the `decision-grounds` skill):
- DECISION: <chosen> over <rejected> — ground: <evidence> — ✅ VERIFIED (<method> · <date>) | ⚠️ ASSUMPTION | ❓ UNVERIFIABLE (<who/how to verify> · <risk if wrong>)

</issue-template>

Do not close or modify any parent issue.
