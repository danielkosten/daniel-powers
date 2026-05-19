---
name: to-prd
description: "Synthesize a shaped change into a published PRD on the project's issue tracker. Runs as the final step of shape's PRD lane — it does not interview, it formalizes what shape already grilled, and it stays distinct from the implementation plan. Use when shape has chosen the PRD lane and the larger change is ready to become a tracked artifact, or when you say \"write the PRD\", \"publish the PRD\", or \"turn this into a PRD\"."
---


# To PRD

<supporting-info>

This is the **publish step** of `shape`'s PRD lane, not a thinking step. By the
time it runs, `shape` has already inspected the present system, grilled the
fork, and drafted the PRD content. `to-prd` formalizes that draft into a single
published PRD on the project's issue tracker.

## When this runs

- After `shape` routes a fork into the **PRD lane**: the change spans multiple
  slices or carries real product / architecture trade-offs.
- The PRD is the first change artifact *inside* shaping; this skill ships it.
- For surgical single-slice work there is no PRD — use the issue lane and
  `to-issues` instead.

</supporting-info>

<what-to-do>

Do **not** interview the user, and do **not** invent a new implementation plan —
deciding *how* to deliver the PRD is `architect`'s job downstream. Synthesize
only what shaping already settled.

## 1. Ground in the current system

If you have not already, read the repo before writing:

- `CLAUDE.md` / `CONTEXT.md` for the domain glossary — use its terms in the PRD;
- relevant `docs/adr/` — respect decisions in the area you touch;
- the code and workflows the change will affect.

ADR 0012 is explicit: the PRD must be grounded in the system that exists, not
the system imagined during ideation.

## 2. Write the PRD

Use the template below. Fill every section from shaped material — if a section
is genuinely empty, say so rather than padding it.

<prd-template>

## Problem Statement

The problem the user is facing, from their perspective.

## Solution

The intended outcome, from the user's perspective — what changes for them.

## Current State

The relevant present system: what exists now, which workflow or behavior the
change touches, and the constraints or seams that shaped the chosen direction.

## Affected Surface

The modules, interfaces, data flows, and user journeys this change will touch —
names and boundaries, not file paths or code.

## User Stories

A long, numbered list. Each: `As an <actor>, I want <feature>, so that <benefit>`
— for example, *"As a mobile bank customer, I want to see the balance on my
accounts, so that I can make better-informed spending decisions."* Cover every
aspect of the change.

## Implementation Decisions

Decisions **already shaped** — architectural choices, schema changes, API
contracts, interface boundaries, technical clarifications. Record what was
settled; do not plan new work. No file paths or code snippets — they go stale.

## Testing Decisions

What shaping settled about testing: which behavior is worth a test, what a good
test looks like here (external behavior, not implementation detail), and prior
art for similar tests in the codebase.

## Out of Scope

Explicit non-goals — what this PRD deliberately does not do.

## Further Notes

Anything else: open questions, the review signal, a kill condition for
exploratory work.

</prd-template>

## 3. Publish

- Publish the PRD to the project's issue tracker (GitHub Issues by default —
  confirm in the project's `CLAUDE.md` / Standards Anchor).
- Apply the `needs-triage` label so it enters the normal `triage` flow.
- Report the published PRD reference back to the user.

## 4. Hand off

Once the PRD is approved through triage, hand off to `architect` — it owns the
vertical implementation plan. `architect`'s plan then feeds `to-issues`.

</what-to-do>
