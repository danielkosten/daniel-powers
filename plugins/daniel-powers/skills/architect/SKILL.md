---
name: architect
description: "Turns an approved PRD or non-trivial build into a vertical implementation plan: defines tracer-bullet slices, keeps end-to-end feedback, decomposes only the current slice into bounded units and dispatches them to implementers, then loops review, QA and live verify until shipped. Use after a PRD, for a large refactor, or whenever a task needs structured delivery without losing the full flow."
---

# Architect: task orchestration practice

<supporting-info>

A discipline the **main agent** runs to keep its own context lean. Planning
(A-C) goes to a planning subagent, so main never reads PRDs, source files or
standards itself. Main only orchestrates dispatch (D), integration (E) and
verify (F).

The planning layer pays off only when the plan is drafted on your strongest
model; implementers and reviewers can run on a cheaper one. A skill cannot read
the running model, so if you can tell you are on a smaller one, say so and
suggest switching before planning.

</supporting-info>

<what-to-do>

## A-C · Delegate planning to a planning subagent

**Main does not read the PRD, source files, or standards.** Spawn a planning
subagent (a general-purpose one on your strongest model; the built-in `Plan`
agent cannot write files). It reads everything, writes the plan doc to
`docs/plans/<date>-<slug>.md`, and returns a summary of at most 400 words.

- **Arm `keep-going` first** (if `shape` did not already; see
  `../keep-going/SKILL.md`), exactly:
  `touch "${TMPDIR:-/tmp}/powers-keepgoing-active-$(printf '%s' "$(cd "$PWD" && /bin/pwd -P)" | shasum | cut -c1-16)"`.
- **Dispatch payload must include:**
  - The PRD or issue URL, or the full brief.
  - Path to the project `CLAUDE.md`.
  - Any read-first file list the user named.
  - Open design questions to resolve (with reasoning, not dumped on the user).
- **The subagent returns:** `PLAN: <path>`, the slice list, the slice-A unit
  decomposition (a stable id per unit, file ownership, an `agent:` suggestion
  per unit, a parallelism call), resolved design decisions, risks. If it cannot
  plan, it returns `BLOCKED: <reason>`.
- **A slice that renames or reshapes something other code reads carries a
  `## Blast radius` section in the plan** (see `../blast-radius/SKILL.md`).
  Missing on such a slice means an unplanned slice: re-dispatch the planner.
- **Main reads only the return summary.** Re-open the plan doc only for a
  specific detail later.
- **Record the locked goal.** Pin the one-line goal and slice list from the
  return in main context. The goal-check in E measures drift against it.

If the subagent returns `BLOCKED: <reason>`, surface it to the user and stop.

### Record decisions in the plan doc

The plan doc records every plan-level and slice-level decision (path, slice
ordering, contract calls) with this block, not only the winner:

```
## Decision Grounds

> Every decision below records what it rests on + a status. Before this artifact
> locks, the verify-back pass measures each ⚠️ ASSUMPTION → ✅ or ❓.
> Convention: the `decision-grounds` skill.

### D<n>: <one-line decision>
- Chosen: <what>
- Over: <alternative(s)>, because <why chosen beats rejected>
- Ground: <evidence: a number, file, command output, doc, a person's claim, or an admitted guess>
- Status: ✅ VERIFIED (<method> · <date>) | ⚠️ ASSUMPTION | ❓ UNVERIFIABLE (<who/how to verify> · <risk if wrong>)
```

## D · Dispatch to Implementer

**Keep a unit ledger.** The planner gives each unit a stable id (`A1`, `A2`,
…). Track them as a checklist in main context: `A1 todo · A2 todo`. Pass the id
in every dispatch, require it back (`UNIT:`), and tick it only when the unit is
reviewer-clear and qa-SHIP. That way a reviewer or qa blocker always maps to its
unit, even when units ran in parallel.

Dispatch an implementer subagent for each unit in the current slice. Provide:

0. The **unit id** (`UNIT: A1`); the implementer echoes it back.
1. The **Interface Contract** from the planner's return summary.
2. The **craft skill matched to the unit's workload**, named explicitly (the
   implementer does not route skills itself):
   - `../product-ux/SKILL.md` on every unit that renders an interface, no
     exceptions (portal, dashboard, internal tool, CRUD, wizard). It is the floor.
   - `../typescript-default/SKILL.md` for backend and automation (the default
     stack); `../go-services/SKILL.md` when throughput demands Go;
     `../sql/SKILL.md` for query work; `../python-automation/SKILL.md` only for
     an existing Python codebase (new projects start in TypeScript; Python repos
     get fixes, new work goes to a new TS repo).
   - For a bug-fix or regression unit, the diagnose-first discipline: reproduce,
     find the cause, then fix, alongside the craft skill for the affected stack.
   - `../clean-codebase/SKILL.md` always.
   - Name a skill only when it is installed in the session; otherwise state the
     stack conventions inline in the brief.
2b. **A UI unit's dispatch carries its state matrix** from the plan's design
   contract: which of empty, loading, processing, partial-success, error,
   offline, permission-limited, needs-review, saved this unit can reach, and the
   cache-key axes where server state is involved. Without it the implementer
   ships the happy path and the reviewer blocks it. Bar: `product-ux`.
3. The specific files it may touch.
4. The slice-level acceptance criteria (numbered bullets) and the TDD
   expectation (`../tdd/SKILL.md`) for any non-trivial behaviour change.
5. **Return-format instruction, verbatim:**
   > Report back in ≤200 words, in this format:
   > `UNIT: <id> · FILES: <list> · VERIFY: <command or steps> · ACCEPTANCE: <per-bullet ack, e.g. "1.ok 2.ok 3.fail: <reason>"> · STATUS: done|blocked · NOTES: <≤2 lines>`.
   > No prose recap. No diff dumps.

### Dispatch shape rules: the brief is bounded too

The implementer has limits (tool budget, localhost-first, a few remote verifies,
acceptance ack). The brief needs matching limits, or an over-stuffed brief turns
the implementer into a runbook executor that bypasses every guard.

- **Write the brief like any agent-facing doc.** Point at reference instead of
  pasting it, state the positive instead of a list of don'ts, and close on a
  completion criterion the implementer can check.
- **Length cap.** One dispatch payload is at most **40 lines of prose and 6
  prescribed commands**. Writing 30 ssh or verify steps and 3 fallback fixes
  means it is a runbook, not a contract: stop, split it, or put it in a script
  the implementer runs.
- **One concern per dispatch. No "verify, and if it fails, fix" bundles.**
  - Pure verification (driving the running surface, no code edits) goes to a QA
    subagent, not an implementer.
  - A code change goes to an implementer. If QA finds a bug, dispatch a fresh
    implementer with the bug as the contract.
- **Validate brief facts before dispatch.** If the brief prescribes `ssh && git
  pull`, confirm the host is a git checkout. If it names a service, confirm the
  service exists. **Infra-touching work: read live state from the host
  (services, ports, containers, firewall) and plan against that, never the
  repo's infra docs, which go stale.** If the planner missed these, fix the
  plan. Wrong brief facts push the implementer into exploration, which is scope
  creep.
- **Verify the decision grounds before the plan locks.** When the plan or slice
  records Decision Grounds blocks, run the verify-back pass in
  `../decision-grounds/SKILL.md`. No load-bearing ground locks as a bare
  ⚠️ ASSUMPTION.
- **Background long waits.** A step that waits more than 30s for a service or
  build gets a backgrounded pattern (`nohup … & disown` on the host, then poll
  the log once after a fixed delay), never a foreground `sleep N`.
- **No prescribed "fix it if it fails" paragraphs.** A failure plausible enough
  to pre-document deserves its own slice or dispatch.

### Per-unit routing: which agent builds a unit

Routing is decided **per unit**. One plan can send some units to an external
coding agent and others to an implementer subagent.

- **Bounded with objective pass/fail** (named file set, a VERIFY command that
  exits non-zero on failure, no open design question in the contract): fine for
  a one-shot agent that reads one brief and returns once. Review its diff
  yourself.
- **Ambiguous, exploratory, or needs mid-flight steering**: an implementer
  subagent, which main can redirect.

The planner suggests an `agent:` per unit; main may override, since main has seen
how the first units landed.

**File-disjoint parallelism is about files, never models.** Two units on
overlapping files serialise whatever runs them. Use the Agent tool's
`isolation: worktree` for independent parallel implementer units; an external
agent running in the working tree needs its own worktree too (`wt new <topic>`).

**Review stays cross-model.** A unit built by one agent is reviewed by a
different one (the reviewer subagent), never by the same agent that built it.

## E · Iterate loop: implementer, reviewer, qa until clean

The slice loops on **localhost** until it is code-clean and UI-clean. Only main
dispatches (only it holds the Agent tool); **subagents never spawn subagents**,
so the loop stays bounded with one goal-keeper. Browser work is headless
Playwright Chromium (see `../frontend-qa/SKILL.md`).

**Autonomy: `keep-going` drives this loop, not per-step approval.** `shape` and
`architect` arm the goal-lock; the Stop hook then blocks every stop, so main
runs E to F without "shall I proceed?" pauses. **The test before any pause:** if
you can write "I would do X", it is a decision, not a fork. Do X, name it as a
reversible decision in the final summary, and keep going. Never ask permission
for an in-scope step or offer a menu you could pick from yourself.

Two end-tokens drive the loop:

- `<keep-going:blocked>`: a real fork, a failing gate, the merge step in F, or a
  call only the user can make. Pauses for them; the marker stays armed.
- `<keep-going:done>`: the whole build is done (last slice shipped). Disarms.
  Never emit it while unshipped slices remain in the locked SLICES list.

A finished slice is a bank point, not a reason to stop: carry straight on into
the next slice. Do not end the loop because the context feels full; continue
unless the user asks for a handoff or the context is nearly exhausted, and then
hand off only via `../handoff/SKILL.md`.

Caps: the hook's continuation cap guards a runaway; E's own cap (3 qa/implementer
rounds per slice) is the tighter one.

As each implementer finishes within the slice:

- Check it respected the contract. Reassemble and verify the slice end-to-end.
- **Assemble the verify packet (non-trivial slices, automatically).** Before
  review and qa, run the project's full test, lint and type gate over the
  slice's diff, then list the risky spots the diff touches (auth, money, data
  deletion, migrations, public interfaces) and judge each against the diff. No
  pause for the user. The packet feeds the reviewer below, plus a second-model
  opinion for ambiguous or security-touching candidates, sparingly. It does not
  replace or reorder reviewer, qa or TDD. Trivial one-liners never enter this
  loop. The packet is a report; a cheap model or a script is never the gate,
  you judge every candidate. Never mark a slice done unless the full gate passed
  recently, a reviewer ran on the slice, and, if it changed UI files, qa ran.
- **Review and qa in one message, in parallel.** The reviewer reads the diff, qa
  drives the running interface, so neither waits. A reviewer Blocker discards
  that slice's qa result; one wasted qa run costs less than serialising every
  slice.
  1. **The reviewer runs on every slice**, not only at `production` tier. At
     lower tiers scope it to the test files: did the green come from a real
     red? The flow trusts the implementer's own tests, and a hunt for tests that
     cannot fail (assertions on mocks, tests that pass with the code deleted) is
     the only check on that trust. **Blockers: return to D** with a fresh
     implementer and the blocker as contract. The review dispatch carries the
     user's ask verbatim and any outcome proof already gathered (count read back,
     live URL checked); the reviewer's "outside the diff" questions need both.
  2. **qa runs when the slice changed any UI**: headless-browser QA-and-fix on
     localhost. **Bugs: return to D** with a fresh implementer and the bug as
     contract (never "verify and fix" in one dispatch).
- **Loop** until the reviewer clears and qa returns SHIP. Fold new types and
  interfaces back into main context. If a Blocker repeats a bug class seen
  earlier this session or named in a memory file, write a one-line memory file
  naming the class, symptom first; `../session-cleanup/SKILL.md` sweeps for any
  you missed.

**Three proofs, each covering one thing:**

1. **TDD**, inside the implementer per unit (red, green, refactor): proves the
   unit meets its contract, the backend and logic "it works". An implementer may
   not return `STATUS: done` with red tests. It is the implementer's inner
   loop, not a separate E step.
2. **reviewer**: adversarial read of the green code, correct and secure, not
   only green on tests the author chose.
3. **qa** (headless browser): the frontend, shown in the UI, working.

"Fixed" or "done" means all three plus F's live verify, never a diff alone.

**Stop condition.** At most **3 qa/implementer rounds** per slice. At the cap,
stop and escalate to the user; never loop a 4th time. An unresolved loop is a
bad contract or a wrong goal, not a stubborn bug.

**Goal-check: re-engage the planner as a drift guard.** On the **2nd
qa/reviewer failure against the same acceptance bullet** (before round 3 on the
same defect), re-invoke the planning subagent against the locked goal from A-C:
same goal, same path, or is the contract wrong? Drift or a repeatedly failing
bullet means re-plan, not grind. This fires before the 3-round cap; the cap is
the backstop when re-planning cannot unstick the slice.

## F · Ship and verify live

- **Local-happy gate.** All localhost acceptance bullets green and E cleared
  (reviewer clear, qa SHIP). Only then ship.
- **Deploy to preview/staging, autonomously.** Invoking `/architect` is the
  standing authorisation for this step only: it covers **preview deploys
  only**, never prod and never the main merge.
- **Verify on the live preview URL.** Re-run verify and qa in a headless browser
  against the deployed URL (headed once with a saved login state if
  auth-gated). Run the **local-vs-live audit**: state the difference between
  what passed locally and what the live preview shows. A live regression returns
  to E.
- **Next slice, or finish?** After a slice is local-happy and preview-verified,
  check the locked SLICES list from A-C:
  - **More slices remain:** do not merge. Re-invoke the planning subagent to
    decompose the next slice (A-C for that slice only), record its units and
    acceptance, and re-enter D. Slices accumulate on the working branch; there
    is one merge at the end.
  - **This was the last slice:** go to the merge gate.
- **Merge to the main branch: gated, last slice only.** Merging is irreversible
  and outward-facing, so it is a gate, not a habit. When the final slice's live
  preview is green, run the project's full gate once on the branch tip and open
  the pull request (see `../commit-pr/SKILL.md`).
  - **Green:** report in a few sentences (what shipped and the gate result, not
    the diff or a per-slice checklist) and end with `<keep-going:done>`. Merge
    when the user says so, then `wt done <topic>` removes the worktree and
    branch.
  - **Red:** nothing was merged or pushed. Report the failing check lines and end
    with `<keep-going:blocked>`. Fix the cause, then re-run. Never re-run to
    "see if it passes this time": a gate that passes on retry without a change
    was never measuring anything.
  - **Protected path hit** (auth, payments, migrations, CI config): a human
    reviews it. Rewording the commit or splitting the diff to slip past is the
    same move as forging the verdict. Surface it and stop.
- The Iron Law: main never holds the "how" of every unit, only the "what" and
  the "where".

</what-to-do>
