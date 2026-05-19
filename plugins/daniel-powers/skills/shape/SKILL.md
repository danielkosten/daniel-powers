---
name: shape
description: "Shape a new real fork before coding: inspect the current system, explore viable directions, grill the chosen path one question at a time, and route the result into either one surgical issue or a larger PRD lane. Use when you are starting something new, say \"shape\", \"frame\", \"brainstorm\", or propose ambiguous work that needs the problem, affected surface, scope, terms, or standards settled before implementation."
---

# Shape

<supporting-info>

Use this for **new work with a real fork**, not for continuation of an already
agreed plan. A small recurring script may need only a quick shape; a large
change may need a full grill. Size changes depth, not whether the fork is
examined.

</supporting-info>

<what-to-do>

## 1. Explore before you ask — mandatory gate

Shape never proposes a direction or asks a design question from imagination.
Before the first question, **explore what already exists** and **report what you
found**. No exploration, no questions — skip this and every later suggestion is
a guess.

Read what is relevant to what this work will touch:

- repo `CLAUDE.md` / `AGENTS.md`, `CONTEXT.md` / `CONTEXT-MAP.md`, `SPEC.md`
- relevant `docs/adr/`
- the actual code, modules, and workflows the work would change
- the real **data** — schema, file shapes, sample rows, config: open it, do not
  assume it
- if this is a new project, the project's standards (its `CLAUDE.md` Standards Anchor or equivalent)

If the surface is broad, dispatch an `Explore` subagent so the main thread stays
lean — it returns the conclusion, not the file dump.

**Then report back, before any question** — a short, concrete read of the
present system:

- what exists now and what the data actually looks like;
- what behavior or workflow this work would change;
- which modules, interfaces, data flows, and user journeys are affected;
- which seams, constraints, and reuse opportunities make one route more
  practical than another.

If the repo already answers something, use it — do not ask the user to restate it.
If the current code or data contradicts the proposed mental model, surface that
first, before the design hardens.

## 2. Diverge from reality, not imagination

Briefly restate the actual problem **and the present system it must fit into**,
then present **2–3 viable directions** with tradeoffs. Recommend one. Keep the
options meaningfully different; do not create fake choices.

Resolve early:

- what problem is being solved
- what is changing versus staying the same
- who uses it
- what the 80% version is
- whether this is `scratch`, `internal-tool`, `production`, or `library`
- the likely workload shape: one-off script, recurring automation, backend/API, frontend, or mixed product

## 3. Converge

Once the user picks a direction, grill it **one question at a time** until the design stops wobbling.

**Every question is simple, single, and carries suggestions.** One question per
turn — never a form, never a menu of open questions stacked together. Phrase it
plainly, in one or two lines a non-expert could answer. Always offer 2–3
concrete candidate answers and mark the one you recommend. A bare open-ended
question ("what do you think?", "how should this work?") is never allowed — if
you cannot suggest answers, you have not explored enough; go back to section 1.

Keep grilling — do not converge early. The default state mid-shape is *asking
the next question*, not reporting status. Move to routing (section 4) only once
the design genuinely stops wobbling.

- Challenge weak premises before polishing details.
- Prefer concrete scenarios over abstract questions.
- Check the code when the code can answer.
- Surface contradictions with existing docs or standards immediately.
- Resolve language as you go; one concept gets one name.

Useful branches to walk when relevant:

- users and failure cost
- sources of truth
- data flow and boundaries
- deployment / hosting / auth
- the smallest shippable slice
- explicit non-goals
- kill condition or review signal when the idea is exploratory

**Before routing, lock the main goal.** State back — in one or two sentences —
the single main goal this work must achieve and *why it matters now*. Get
the user's explicit confirmation. This is mandatory, never implicit: the goal is
the anchor every later step is judged against. The issue / PRD records it
verbatim, and the `keep-going` Stop hook (ADR 0014) continues work only *toward
this confirmed goal*. A fork whose goal will not fit in a sentence or two is not
shaped yet.

Once the goal is confirmed, **arm `keep-going`** so the build runs without
"shall I proceed?" pauses — run:

```sh
touch "${TMPDIR:-/tmp}/powers-keepgoing-active-$(printf '%s' "$(cd "$PWD" && /bin/pwd -P)" | shasum | cut -c1-16)"
```

The Stop hook disarms it automatically on the `<keep-going:done>` sentinel or
its cap (see `docs/keep-going-opt-in.md`); a stale marker is swept after ~12h.

**Decide every fork — never dump unresolved questions on the user.** When a fork
exists, shape makes the call: recommend one option and state the default it will
proceed on if the user stays silent. Do not stop with 2–3 open questions for
the user to puzzle over. If a genuine *blocking* unknown remains — one shape
cannot resolve itself and cannot sensibly default — name exactly that ONE thing
and make it the single ask. Everything else gets a decided default.

## 4. Route the result

Every shaped fork exits through exactly one lane.

### Issue lane — surgical work

Use an **issue** when the work is one bounded vertical slice:

- one coherent user-visible or operator-visible outcome;
- one acceptance set;
- limited affected surface;
- no unresolved product or architecture fork that deserves its own larger
  artifact.

The issue is the change spec. It should capture the problem, current state,
affected surface, acceptance criteria, and non-goals clearly enough that the
work can be implemented without reopening the whole shape.

### PRD lane — larger work

Use a **PRD** when the work has multiple user stories or slices, meaningful
product / architecture choices, or a broad affected surface.

For larger work, the PRD is the **first change artifact inside the shape**. Once
the current system and real fork are understood enough to choose the PRD lane,
draft it and keep grilling against it; do not wait for a premature feature spec
to exist first. The PRD should record:

- the problem and intended outcome;
- the relevant current state;
- what will be affected or changed;
- user stories / scenarios;
- implementation and testing decisions that have already been shaped;
- scope and explicit non-goals.

After the PRD is approved, the implementation plan is a separate downstream
artifact owned by `architect`: it decides **how to deliver the PRD vertically**.

## 5. Document inline

Do not wait until the end to write down resolved things.

- Update `CONTEXT.md` when a domain term or ambiguity is settled. Follow [context-format.md](./references/context-format.md).
- Update root `SPEC.md` only when whole-project truth changes. Do **not** create a
  separate feature spec before the larger change has been understood; use the
  PRD lane for large change work and the issue lane for surgical work.
- Offer an ADR only when the decision passes all three gates: hard to reverse, surprising without context, real trade-off. Follow [adr-format.md](./references/adr-format.md).

## 6. Hand off

When the idea is shaped enough to become real work:

- recommend `project-setup` **once** for a new repo or an unscaffolded real-work
  repo;
- for the **issue lane**, use `to-issues` to publish the single shaped issue —
  one issue, no breakdown — then it enters `triage`;
- for the **PRD lane**, use `to-prd` to synthesize / publish the shaped PRD when
  it is ready, then `triage`, then hand off to `architect`, then `to-issues`.

Do not narrate confidence ("do I know enough? / want to know more?"). Shape
either has enough to route — then route — or it has one named blocking unknown.
No middle theatre.

## 7. Close every turn — mandatory NEXT block

Every shape turn ends with a **NEXT** block. No exceptions. Caveman register:
fragments, no articles, no filler, no pleasantries.

NEXT states exactly ONE concrete next action and who owns it — `→ you` (the user)
or `→ me` (agent). Not a menu. Not a fork list. One line.

```
NEXT
→ you: where do scraped rows land — (a) new table, (b) extend `pois` [rec], (c) flat CSV?
```
or
```
NEXT
→ you: confirm goal — "cut abandonment false-positives in daily report". yes/no?
```
or
```
NEXT
→ me: draft PRD, grill against it
```

While still grilling (section 3), the NEXT line *is* the next question — one
question, with its 2–3 suggested answers and a recommended one. Shape never
closes a grill turn with a bare status report and no question. Once the design
stops wobbling, NEXT *is* the next action shape or the user takes (write issue,
run `to-prd`, confirm goal). If a blocking unknown remains, the NEXT line is
that single question. Never close with "continue with architect" or "let's go
do something" — name the artifact, the command, or the question.

**If `keep-going` is armed and this turn's NEXT is a `→ you` question** — a
blocking unknown, a goal confirmation, anything shape genuinely needs the user to
answer — end the message with the token `<keep-going:blocked>` on its own line.
That lets the turn stop for their answer *without* disarming the goal-lock:
keep-going resumes once they reply. Without it the Stop hook blocks the pause
and re-prompts the same question until the cap. (`<keep-going:done>` is
different — it means the goal is *met* and disarms the lock for good.)

</what-to-do>

<supporting-info>

## Output standard

The result of `shape` is not "a nice conversation." It is:

1. the confirmed main goal and the *why*, recorded verbatim,
2. a clear recommendation,
3. an accurate read of the present system and affected surface,
4. a stable enough vocabulary to code against,
5. explicit scope and non-goals,
6. the right rigor tier / workload profile,
7. one chosen output lane — **issue** or **PRD**,
8. updated docs where the durable decisions now live,
9. and a **NEXT** block — one concrete next action, owned by the user or the
   agent — closing every turn.

</supporting-info>
