---
name: architect
description: "Turn an approved PRD or non-trivial build into a vertical implementation plan: define tracer-bullet slices, preserve end-to-end feedback, then decompose only the current slice into bounded implementation units and dispatch them to implementers. Use after a PRD, for a large refactor, or whenever a task needs structured delivery without losing the full flow."
---


# Architect — task orchestration practice

<supporting-info>

The `architect` is a discipline the **main agent** runs to keep its own context
lean. It fans work out to subagents (`implementer`) and collects the results.

</supporting-info>

<what-to-do>

Work the steps: **A** Analyze, **B** Slice vertically, **C** Contract the current
slice, **D** Dispatch, **E** Integrate, **F** Verify.

## A · Analyze and Anchor

- **Planner-model reminder — check first.** The architect is the planning
  layer; the `implementer` / `reviewer` subagents run on Sonnet by design, so
  the split pays off only when the *plan* is drafted on Opus. A skill cannot
  read the running model — so this is a reminder the agent honours, not an
  enforced gate: if you can tell you are on a smaller model, surface it and
  suggest `/model opus` to the user before planning.
- Read the project's **Standards Anchor** in `CLAUDE.md`.
- Read the approved PRD, issue, or task prompt.
- Re-check the current implementation and affected surface; planning starts
  from the system that exists, not the system imagined during ideation.
- Identify the core complexity: new feature, bug fix, or refactor.
- **Arm `keep-going`** so slice work runs without "shall I proceed?" pauses (if
  `shape` did not already): `touch "${TMPDIR:-/tmp}/powers-keepgoing-active-$(printf '%s' "$(cd "$PWD" && /bin/pwd -P)" | shasum | cut -c1-16)"`.
  The Stop hook disarms it on the `<keep-going:done>` sentinel — see
  `docs/keep-going-opt-in.md`.

## B · Slice Vertically First

Plan the work as **tracer-bullet vertical slices** before you think about module
ownership.

- Each slice should deliver one narrow but complete path through every layer it
  needs: data, backend, UI / caller surface, and tests.
- A completed slice must be demoable or independently verifiable.
- Prefer several thin slices over one thick horizontal phase such as "all
  backend, then all frontend."
- Sequence slices so the first one proves the riskiest end-to-end path early.

## C · Contract the Current Slice

Only after the vertical order is clear, decompose the **current slice** into
bounded implementation units when that helps parallelism. A unit may be a
single **Module** (see `clean-codebase` for module depth), but the slice remains
the delivery unit.

For each unit inside the current slice, define exactly what it must do and its
interface (signature, types, errors, invariants). **This is what the architect
holds in context.** Spare the main agent from reading every internal
implementation detail.

When you decompose for parallelism, map **file ownership**: list the files each
unit touches. Dispatch units in parallel **only when their file sets do not
overlap** — parallelise across file boundaries, serialise within them. Two
`implementer`s must never hold the same file; units that share one run in
sequence. For genuinely independent units, dispatch each implementer with
worktree isolation — the Task tool's `isolation: worktree` option — so parallel
writers never share a working tree.

## D · Dispatch to Implementer

Invoke the `implementer` subagent for each unit in the current slice. Provide:
1. The **Interface Contract** defined in Step C.
2. The **craft skill matched to the unit's workload** — `website` for a
   frontend unit, `python-automation` for backend / automation, `sql` for query
   work — plus `clean-codebase` always. Name them explicitly in the dispatch;
   the implementer does not route them itself.
3. The specific files it is allowed to touch.
4. The slice-level acceptance criteria and the TDD expectation for any
   non-trivial behavior change.

## E · Collect and Review

As each `implementer` finishes within the slice:
- Check that it respected the contract.
- Reassemble and verify the slice end-to-end before moving to the next slice.
- **Review, then QA — in that order**, both dispatched by the **main agent**
  (the `architect` skill plans the dispatch; only the main agent holds the Task
  tool, so only it can spawn a subagent):
  1. If the rigor tier is `production`, dispatch the `reviewer` subagent for an
     adversarial code pass. Resolve its Blockers before continuing.
  2. **Then**, only if the slice changed any UI, dispatch the `qa` subagent for
     a browser QA-and-fix pass. `reviewer` checks the
     code; `qa` checks the running interface. Sequential, never parallel — `qa`
     should test code that `reviewer` has already cleared.
- Merge the knowledge (new types, learnings) back into the main context or docs.

## F · Verify

- Confirm the integrated units work together and that the completed slice is
  verifiable through the user-visible or operator-visible flow it promised.
- The Iron Law: the main agent must never hold the "how" of every unit, only the
  "what" and the "where".

</what-to-do>
