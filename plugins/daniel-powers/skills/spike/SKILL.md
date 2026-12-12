---
name: spike
description: "Builds a throwaway spike that answers a state, business-logic or data-model question: a single shareable HTML file pushed through the hard cases. Use on \"spike this\", \"sanity-check the data model / state machine\", \"let me play with it\". For several UI variations on one route, the same skill has a UI branch."
---

# Spike

A spike is **throwaway code that answers a question**. The question decides the shape.

Adapted from the MIT-licensed [mattpocock/skills](https://github.com/mattpocock/skills/tree/main/skills/engineering/prototype) prototype skill. The [prototype](../prototype/SKILL.md) skill in this plugin is the terminal-app variant of the logic branch; this one produces a single HTML file anyone can open.

## Pick a branch

Identify which question is being answered — from the user's prompt, the surrounding code, or by asking if the user is around:

- **"Does this logic / state model feel right?"** → [LOGIC.md](LOGIC.md). Build a **single shareable HTML file** — free-play buttons plus tabbed guided walkthroughs — that pushes the state machine through cases that are hard to reason about on paper, and that a non-developer can drive. One file the user double-clicks beats a terminal app they have to be talked through.
- **"What should this look like?" / "design options" / "try a few designs"** → [UI.md](UI.md). Several radically different UI variations on a single route, switchable via a URL search param and a floating bottom bar. If the design direction itself is still open (not just the layout), settle it first with the [shape](../shape/SKILL.md) skill.

The two branches produce different artifacts; picking the wrong one wastes the whole spike. If the question is genuinely ambiguous and the user isn't reachable, default to whichever branch better matches the surrounding code (a backend module → logic; a page or component → UI) and state the assumption at the top of the spike.

## Rules that apply to both

1. **Throwaway from day one, and clearly marked as such.** Locate the spike code close to where it will actually be used (next to the module or page it's prototyping for) so context is obvious — but name it so a casual reader can see it's a spike, not production. For throwaway UI routes, obey whatever routing convention the project already uses; don't invent a new top-level structure.
2. **Trivial to run.** A logic spike is a single HTML file the user double-clicks. A UI spike starts from one command in the project's existing task runner — `pnpm <name>`, `python <path>`, `bun <path>`. Either way, no thinking required to start it.
3. **No persistence by default.** State lives in memory. Persistence is the thing the spike is _checking_, not something it should depend on. If the question explicitly involves a database, hit a scratch DB or a local file with a clear "PROTOTYPE — wipe me" name.
4. **Skip the polish.** No tests, no error handling beyond what makes the spike _runnable_, no abstractions. The point is to learn something fast and then delete it.
5. **Surface the state.** After every action (logic) or on every variant switch (UI), print or render the full relevant state so the user can see what changed.
6. **Capture it when done — do not just delete it.** Fold the validated decision
   into the real code, then keep the spike itself as a **primary source**: commit
   it to a throwaway branch, off main, and leave a pointer to that branch on the
   implementation issue. Main keeps only the validated decision. Deleting outright
   throws away the evidence for *why* the decision went that way, which is the one
   thing the code cannot re-derive.

## When done

Capture the _answer_ — the verdict and the question it settled — somewhere durable
(commit message, ADR, or the issue) alongside the throwaway-branch pointer from
rule 6. If the user is around that capture is a quick conversation; if not, leave
the placeholder so the next pass can fill in the verdict.
