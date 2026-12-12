---
name: to-prd
description: "Synthesizes a shaped change into a published PRD on the issue tracker: the final step of shape's PRD lane, formalizing what shape already grilled, with no interview. Use when shape chose the PRD lane, or on \"write the PRD\", \"publish the PRD\", \"turn this into a PRD\"."
disable-model-invocation: true
---


# To PRD

<supporting-info>

This is the **publish step** of `shape`'s PRD lane (`../shape/SKILL.md`), not a
thinking step. By the time it runs, `shape` has already inspected the present
system, grilled the fork, and drafted the PRD content. `to-prd` formalizes that
draft into a single published PRD on the project's issue tracker.

## When this runs

- After `shape` routes a fork into the **PRD lane**: the change spans multiple
  slices or carries real product / architecture trade-offs.
- The PRD is the first change artifact *inside* shaping; this skill ships it.
- For surgical single-slice work there is no PRD. Use the issue lane and
  `../to-issues/SKILL.md` instead.

</supporting-info>

<what-to-do>

Do **not** interview the user, and do **not** invent a new implementation plan.
Deciding *how* to deliver the PRD is `../architect/SKILL.md`'s job downstream.
Synthesize only what shaping already settled.

## 1. Ground in the current system

If you have not already, read the repo before writing:

- `CLAUDE.md` / `CONTEXT.md` for the domain glossary. Use its terms in the PRD;
- relevant `docs/adr/`. Respect decisions in the area you touch;
- the code and workflows the change will affect.

The PRD must be grounded in the system that exists, not the system imagined
during ideation.

## 2. Write the PRD

Use the template below. Fill every section from shaped material. If a section is
genuinely empty, say so rather than padding it.

<prd-template>

## Problem Statement

The problem the user is facing, from their perspective.

## Solution

The intended outcome, from the user's perspective: what changes for them.

## Current State

The relevant present system: what exists now, which workflow or behavior the
change touches, and the constraints or seams that shaped the chosen direction.

## Affected Surface

The modules, interfaces, data flows, and user journeys this change will touch:
names and boundaries, not file paths or code.

## User Stories

A long, numbered list. Each: `As an <actor>, I want <feature>, so that <benefit>`.
For example, *"As a mobile bank customer, I want to see the balance on my
accounts, so that I can make better-informed spending decisions."* Cover every
aspect of the change.

## Implementation Decisions

Decisions **already shaped**: architectural choices, schema changes, API
contracts, interface boundaries, technical clarifications. Record what was
settled; do not plan new work. No file paths or code snippets, they go stale.

## Decision Grounds

> Every decision below records what it rests on + a status. Before this artifact
> locks, the verify-back pass measures each ⚠️ ASSUMPTION → ✅ or ❓.
> Convention: the `decision-grounds` skill.

### D<n>: <one-line decision>
- Chosen: <what>
- Over: <alternative(s)> — because <why chosen beats rejected>
- Ground: <evidence — a number, file, command output, doc, a person's claim, or an admitted guess>
- Status: ✅ VERIFIED (<method> · <date>) | ⚠️ ASSUMPTION | ❓ UNVERIFIABLE (<who/how to verify> · <risk if wrong>)

## Testing Decisions

What shaping settled about testing: which behavior is worth a test, what a good
test looks like here (external behavior, not implementation detail), and prior
art for similar tests in the codebase.

## Out of Scope

Explicit non-goals: what this PRD deliberately does not do.

## Further Notes

Anything else: open questions, the review signal, a kill condition for
exploratory work.

</prd-template>

## 3. Publish

Before publishing, run the verify-back pass in `../decision-grounds/SKILL.md`.
No load-bearing ground locks as a bare ⚠️ ASSUMPTION.

Settle the **tracker** first: read the `Tracker:` line in the project's
`CLAUDE.md` Standards Anchor. Two lanes; if none is declared, default to the
**local lane** and note the choice. Never improvise a destination per run.

- **GitHub lane** (`Tracker: github`): publish the PRD to GitHub Issues with the
  `gh` CLI; apply the `needs-triage` label so it enters the normal `triage` flow.
- **Local lane** (`Tracker: local`, the default for single-user and local-spec
  repos): write the PRD as a markdown file at `docs/prd/<date>-<slug>.md`.
  Triage is a read of the folder, not a label. Sync the PRD's Decision Grounds
  into the project's `DECISIONS.md` register (see `../decision-grounds/SKILL.md`).

Report the published PRD reference back to the user: the issue URL or the file
path.

## 4. Hand off

Once the PRD is approved through `../triage/SKILL.md`, hand off to
`../architect/SKILL.md`, which owns the vertical implementation plan. The plan
then feeds `to-issues`.

</what-to-do>
