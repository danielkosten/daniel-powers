---
name: shape
description: "Shapes a new real fork before coding: inspects the current system, explores directions, grills the chosen path one question at a time, locks the goal, and routes the result to an issue, a plan (architect) or a PRD. Use when starting something new, on \"shape\", \"frame\", \"brainstorm\", or when ambiguous work needs its scope, terms and standards settled before implementation."
---

# Shape

<supporting-info>

Use this for **new work with a real fork**, not for continuing an agreed plan.
Size changes depth (a small recurring script gets a quick shape, a large change
a full grill), never whether the fork is examined.

**No real fork, direction already known?** Skip shape and run the interview
(§3) on its own, then come back only for Entry point B once you need routing
(issue, plan or PRD).

**One unbroken context window from grill to tickets.** The grill, the spec it
produces and the tickets `to-issues` publishes build on the same thinking, so
they stay in one context window: no `/compact`, no `/clear` until the tickets
exist. Each implementer then starts fresh from its own self-contained ticket.
Watch the smart zone (roughly 150k tokens, where reasoning stays sharp): if the
session nears it before the tickets exist, `/compact` at the nearest phase
boundary rather than push on degraded.

</supporting-info>

<what-to-do>

## Entry point B: you already grilled

Holding a sharpened idea and a domain glossary from an earlier interview? Skip
§1 to §3. Do the goal-lock ("Before routing, lock the main goal" in §3) against
what the interview settled, then go to §4.

## 1. Explore before you ask (gate)

Shape never proposes a direction or asks a design question from imagination.
Before the first question, explore what exists and report what you found. Skip
this and every later suggestion is a guess.

Scale the exploration to the work. The gate is "grounded in what is there",
never a file count. A one-file fix earns a handful of reads; a new subsystem
earns the full sweep below. The cheap lane in §4 (single issue, main implements)
must not pay a plan-lane front door: if the first reads show the change is
surgical, say so, route it, and stop exploring.

Read what this work will touch:

- repo `CLAUDE.md` / `AGENTS.md`, `SPEC.md`
- `CONTEXT.md` for single-context repos; `CONTEXT-MAP.md` at the root for
  multi-context repos (then each context's own `CONTEXT.md` under its module)
- relevant `docs/adr/`: system-wide at root, plus per-context `docs/adr/` in
  multi-context repos
- the code, modules and workflows the work would change
- the real **data**: schema, file shapes, sample rows, config. Open it.
- for hosted or deploy-bearing work, the **runtime**: where it runs, what shares
  the host, the network and auth perimeter, how it deploys, how you reach and
  verify it. Run the checks now so the plan fits the real environment, not
  mid-deploy.
- for a new project, its standards (the `CLAUDE.md` Standards Anchor or equivalent)
- **external facts** (a library choice, an API's real behaviour, a vendor
  limit): read the vendor's docs, not memory, and save the findings as a repo
  doc so the next session does not redo the research

A broad surface goes to an `Explore` subagent so the main thread gets the
conclusion, not the file dump.

**Then report back, before any question**, a short concrete read of the present
system:

- what exists now and what the data looks like;
- what behaviour or workflow this work would change;
- which modules, interfaces, data flows and user journeys are affected;
- which seams, constraints and reuse opportunities favour one route;
- **structure gaps in the area you touch**: is there a `CLAUDE.md` repo map,
  `CONTEXT.md`, `SPEC.md`? Any top-level dir or doc type missing from the repo
  map? Name what is missing rather than build on an undocumented layout. An
  empty repo with no contract at all gets `project-setup`
  (`../project-setup/SKILL.md`), not a patch.

If the repo already answers something, use it; do not ask the user to restate
it. If the code or data contradicts the proposed mental model, say so first.

## 2. Diverge from reality

Restate the actual problem **and the present system it must fit into**, then
present **2 to 3 viable directions** with tradeoffs. Recommend one. Keep them
meaningfully different; no fake choices.

Resolve early:

- what problem is being solved
- what is changing versus staying the same
- who uses it
- what the 80% version is
- whether this is `scratch`, `internal-tool`, `production`, or `library`
- the workload shape: one-off script, recurring automation, backend/API, frontend, or mixed product

## 3. Converge

Once the user picks a direction, grill it **one question at a time** until the
design stops wobbling.

**Every question is simple, single, and carries suggestions.** One question per
turn, never a form or a stack of open questions. One or two plain lines a
non-expert could answer, with 2 to 3 candidate answers and the recommended one
marked. A bare open question ("what do you think?") is never allowed: if you
cannot suggest answers, you have not explored enough, so return to §1.

Do not converge early. Mid-shape, the default state is asking the next
question, not reporting status. Move to §4 only once the design stops wobbling.

- Challenge weak premises before polishing details.
- Prefer concrete scenarios over abstract questions.
- Check the code when the code can answer. Facts are your job; decisions are the user's.
- Surface contradictions with existing docs or standards immediately.
- Walk the design as a tree: settle a branch's parent decision before asking
  about its children.
- Keep the domain language honest: when a term clashes with the glossary, is
  fuzzy, or the code contradicts what the user claims, say so, settle it, and
  write the result into `CONTEXT.md` as it settles (§5). One concept, one name.

Shape owns the goal-lock, the routing decision and the NEXT block; the
interview owns language and questions. Outside a repo there is nothing to write
to: run the interview anyway and keep the settled terms in the reply.

Branches worth walking when relevant:

- users and failure cost
- sources of truth
- data flow and boundaries
- deployment, hosting, auth
- the smallest shippable slice
- explicit non-goals
- kill condition or review signal when the idea is exploratory

**Before routing, lock the main goal.** State in one or two sentences the single
main goal and why it matters now, and get the user's explicit confirmation.
Never implicit: the issue or PRD records it verbatim, and the `keep-going`
hook continues work only toward this confirmed goal. A goal that will not fit in
two sentences is not shaped yet.

**When the fork locks, record its grounds.** For each load-bearing fork, emit a
Decision Grounds block before routing (convention: `../decision-grounds/SKILL.md`):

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

Before locking, run the verify-back pass in `../decision-grounds/SKILL.md`. No
load-bearing ground locks as a bare ⚠️ ASSUMPTION.

Once the goal is confirmed, **arm `keep-going`** (`../keep-going/SKILL.md`) so
the build runs without "shall I proceed?" pauses. Run exactly:

```sh
touch "${TMPDIR:-/tmp}/powers-keepgoing-active-$(printf '%s' "$(cd "$PWD" && /bin/pwd -P)" | shasum | cut -c1-16)"
```

The Stop hook disarms it on the `<keep-going:done>` sentinel or its cap.

**Decide every fork; never hand the user unresolved questions.** Recommend one
option and state the default you will proceed on if the user stays silent. If a
blocking unknown remains that shape can neither resolve nor default, name that
one thing as the single ask. Everything else gets a decided default.

## 4. Route the result

Every shaped fork exits through exactly one lane.

### Too foggy to shape in one session: chart the decisions first

If the effort is big **and** foggy (you cannot even state the 2 to 3 directions
of §2 because open questions block the shape), do not force a shape. Write each
open question down as a decision ticket on the tracker, resolve them one at a
time, and produce decisions, not deliverables. Come back here and route through
`to-prd` once the map clears. Never route that output straight into `architect`:
a builder would discard the decisions the tickets collapsed.

### Options pre-pass for UI-bearing forks

**Gate on every fork: state the verdict in one line.** Before picking a lane,
decide aloud whether to prototype options first. A silent skip is the defect,
even when the answer is "skip".

Prototype first only when both hold:

- **UI-bearing**: the outcome is a screen, component, layout, or visual or
  interaction surface a person sees (not a backend rule, script, schema, CLI or
  pure-logic change).
- **Unresolved**: 2 or more credible looks or behaviours exist and picking by
  argument alone would be guessing.

Then emit the verdict:

- **Both true**: build N small runnable options (see `../prototype/SKILL.md`),
  let the user pick, and feed the pick into the lane below. State:
  `OPTIONS: prototype (UI-bearing + unresolved)`.
- **Either false**: skip, naming the failed test:
  `OPTIONS: skip — non-visual` or `OPTIONS: skip — UI settled (<the one obvious
  shape>)`. If you cannot name the one obvious shape, the fork is unresolved:
  prototype, do not skip.

This is a pre-pass, not a fourth lane: it converges back here and the fork still
exits through issue, plan or PRD.

### Issue lane: surgical work

Use an **issue** when the work is one bounded vertical slice:

- one coherent user-visible or operator-visible outcome;
- one acceptance set;
- limited affected surface;
- no unresolved product or architecture fork that deserves a larger artifact.

The issue is the change spec: problem, current state, affected surface,
acceptance criteria and non-goals, clear enough to build without reopening the
shape.

### Plan lane (default for larger work): straight to `architect`, no PRD

Most multi-slice work does not need a PRD. Its default is `architect`
(`../architect/SKILL.md`), whose plan doc (`docs/plans/<date>-<slug>.md`) is the
readable spec: goal, vertical slices, per-unit file ownership, affected surface,
acceptance, decision grounds. Enough for the user to see what changes, and
enough for a cheaper model to build from. Route: `shape → architect →
to-issues → build`.

### PRD lane: only when alignment needs it

Use a **PRD** (`../to-prd/SKILL.md`) only when one of these is true:

- the work must be **handed off cold** to another person or agent (async audit trail);
- it spans **many slices with real product or architecture forks** that must be
  locked before any planning;
- a **stakeholder sign-off** on problem or scope is required.

A PRD records problem, current state, affected surface (**modules and seams,
not file paths, which rot**), user stories, shaped implementation and testing
decisions, scope and non-goals. After approval, `architect` owns the plan. The
PRD is the exception; default to the plan lane.

**When the design already lives in the conversation:** a long working session
(not a shape run) that has settled the design does not need the interview
re-run. Synthesise what was discussed into a spec and publish it to the tracker.
Only for settled conversations; open questions are this skill's job.

## 5. Document inline

Write resolved things down as they settle, not at the end.

- Update `CONTEXT.md` when a domain term or ambiguity is settled: **glossary only, no specs, no implementation details, no scratch.** Create it lazily on the first resolved term. Format: [references/context-format.md](references/context-format.md).
- Update root `SPEC.md` only when whole-project truth changes. Do not create a
  separate feature spec before the change is understood: plan lane for larger
  work, a PRD only when alignment needs it, the issue lane for surgical work.
- Offer an ADR only when the decision passes all three gates: hard to reverse, surprising without context, real trade-off. Format: [references/adr-format.md](references/adr-format.md).

## 6. Hand off

When the idea is shaped enough to become real work:

- recommend `project-setup` **once** for a new repo or an unscaffolded real-work repo;
- **issue lane**: `to-issues` publishes the single shaped issue (no breakdown),
  then it enters `triage`;
- **PRD lane**: `to-prd` publishes the shaped PRD, then `triage`, then
  `architect`, then `to-issues`.

Do not narrate confidence ("do I know enough?"). Shape either has enough to
route, and routes, or it has one named blocking unknown.

## 7. Close every shaping turn with a NEXT block

Every shape turn ends with a **NEXT** block: whole short sentences, no filler.
It states exactly one concrete next action and its owner, `→ you` (the user) or
`→ me` (agent). One line, not a menu.

```
NEXT
→ you: where do scraped rows land — (a) new table, (b) extend `orders` [rec], (c) flat CSV?
```
or
```
NEXT
→ you: confirm goal — "cut abandonment false-positives in the daily report". yes/no?
```
or
```
NEXT
→ me: draft PRD, grill against it
```

While grilling (§3), the NEXT line is the next question, with its 2 to 3
suggested answers and the recommended one; never a bare status report. Once the
design stops wobbling, NEXT is the next action (write issue, run `to-prd`,
confirm goal). A remaining blocking unknown is the NEXT line. Never close with
"continue with architect"; name the artifact, the command, or the question.

**If `keep-going` is armed and NEXT is a `→ you` question** (a blocking unknown,
a goal confirmation), end the message with `<keep-going:blocked>` on its own
line. The turn then stops for the answer without disarming the goal-lock, and
keep-going resumes once the user replies. Without it the Stop hook re-prompts
the same question until the cap. `<keep-going:done>` is different: the goal is
met, and it disarms the lock.

</what-to-do>

<supporting-info>

## Output standard

The result of `shape` is:

1. the confirmed main goal and the why, recorded verbatim,
2. a clear recommendation,
3. an accurate read of the present system and affected surface,
4. a stable enough vocabulary to code against,
5. explicit scope and non-goals,
6. the right rigor tier and workload profile,
7. one chosen output lane: **issue**, **plan** (default for larger work, to
   `architect`), or **PRD** (only when alignment needs it),
8. updated docs where the durable decisions now live,
9. one concrete next action, stated once, at the end of the shaping pass only.
   If the agent owns it, take it rather than print it; a `NEXT` block never
   closes a turn that finished work.

</supporting-info>
