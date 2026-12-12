---
name: decision-grounds
description: "Records a decision with its ground (evidence) and an honest status (VERIFIED, ASSUMPTION, UNVERIFIABLE), not only the winner, and runs the verify-back pass before an artifact locks. Use when writing a PRD, plan, ADR, issue, or any planning artifact with a non-obvious choice, or before an artifact locks and assumptions need checking."
---

# Decision Grounds: record the choice and what it rests on

How to record why a choice was made, what it rests on, and whether that ground
is checked.

## The directive

A decision is not recorded until its **ground** is recorded and the ground's
**status** is honest. The winner alone hides whether the choice was measured or
guessed.

Applies to every decision in every planning artifact: `shape` output
(`../shape/SKILL.md`), PRDs (`../to-prd/SKILL.md`), issues
(`../to-issues/SKILL.md`), implementation plans (`../architect/SKILL.md`), ADRs
and specs.

## The block

Each decision records four things: **chosen, over what, ground, status**.

```
### D<n>: <one-line decision>
- Chosen: <what>
- Over: <alternative(s)> — because <why chosen beats rejected>
- Ground: <the evidence this rests on — a measured number, a file, a command's
  output, a doc, a person's claim, or an admitted guess>
- Status: <one of the three below>
```

Inline one-line form (plans, issues, quick calls):

```
DECISION: <chosen> over <rejected> — ground: <evidence> — <status tag>
```

### The three status tags

- **✅ VERIFIED (`<method>` · `<date>`)**: the ground was measured or checked.
  State how: ran the query, read the file, executed the command, cited a source.
- **⚠️ ASSUMPTION**: the ground is not checked yet. Transient: it is resolved
  before the artifact locks (see verify-back). A bare ⚠️ on a load-bearing
  ground means not ready, not a finished record.
- **❓ UNVERIFIABLE (`<who/how to verify>` · `<risk if wrong>`)**: the agent
  cannot measure the ground now (a future event, a third-party claim, data out
  of reach). Name who or how would verify it, and the risk if it is wrong.
  **Never fake a ✅.** "Measure everything" means attempt everything; what
  cannot be measured is named, not dressed up.

## Verify-back: the "then check it" pass

Before any artifact **locks** (PRD published, plan handed to implementers, issue
filed, ADR accepted), run this pass:

1. Walk every **⚠️ ASSUMPTION**.
2. **Measure it now** if at all possible: run the code, command, query, file
   read or web check. The default is measure, never assume.
3. Measured: flip to **✅ VERIFIED** with method and date.
4. Not measurable: **❓ UNVERIFIABLE** with who/how and risk.
5. **No load-bearing ground locks as a bare ⚠️ ASSUMPTION.** If one is still
   open, the artifact is not ready: return to step 2 for it.

This is the rule "no verification, no ship" applied to the grounds a plan rests
on. `../self-review-before-reporting/SKILL.md` runs it over a draft before
delivery; `architect`'s "validate brief facts before dispatch" is the same pass
at slice boundaries.

## The register: `DECISIONS.md`

Every project carries a `DECISIONS.md` at its root: the standing checklist of
decisions, grounds and status, **sorted unverified-first** so open risks surface
and the load-bearing few are never buried.

- **Append-at-lock, by hand.** When an artifact locks, copy its decision blocks
  into `DECISIONS.md` with a backlink to the source artifact.
- **The source of truth is the blocks in the artifacts**, not the register.
  Change a decision at its source artifact, then re-copy it; never hand-author a
  decision that lives only in the register. A mirror cannot rot into a
  contradicting god-file.
- `../session-cleanup/SKILL.md` sweeps for any ⚠️ ASSUMPTION still open at
  session end and lists it as an open risk. No separate hook: the close-out pass
  carries it, as it does for missed ADRs.

## Scope and the gate

Tag every decision, but match the weight of the record to the weight of the
choice:

- An obvious one-line choice: a single **inline** tag.
- A **load-bearing, hard-to-reverse, or uncertain** ground: the full block, and
  it reaches ✅ or ❓ before lock.

A decision that also passes the **ADR 3-criteria gate** (hard to reverse,
surprising, real trade-off) gets an ADR too, carrying the same **Ground and
Status** fields so the ADR and the register never disagree.
