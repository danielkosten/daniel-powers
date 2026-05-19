---
name: prototype
description: Build a throwaway prototype to flesh out a design before committing to it. Routes between two branches — a runnable terminal app for state/business-logic questions, or several radically different UI variations togglable from one route. Use when the user wants to prototype, sanity-check a data model or state machine, mock up a UI, explore design options, or says "prototype this", "let me play with it", or "try a few designs".
---

<!-- daniel-powers · practice skill · ported from Matt Pocock skills (MIT) · PRD #4 · 2026-05-19 -->

# Prototype

A prototype is **throwaway code that answers a question**. The question decides the shape.

## Pick a branch

Identify which question is being answered — from the user's prompt, the surrounding code, or by asking if the user is around:

- **"Does this logic / state model feel right?"** → [`references/logic.md`](references/logic.md). Build a tiny interactive terminal app that pushes the state machine through cases that are hard to reason about on paper.
- **"What should this look like?"** → [`references/ui.md`](references/ui.md). Generate several structurally different UI variations on a single route, switchable via a URL search param and a floating bottom bar.

The two branches produce very different artifacts — getting this wrong wastes the whole prototype. If the question is genuinely ambiguous and the user is not reachable, default to whichever branch better matches the surrounding code (a backend module → logic; a page or component → UI) and state the assumption at the top of the prototype.

## Rules that apply to both branches

1. **Throwaway from day one, and clearly marked as such.** Locate the prototype code close to where it will actually be used so context is obvious — but name it so a casual reader can see it is a prototype, not production. For throwaway UI routes, obey whatever routing convention the project already uses.
2. **One command to run.** Use whatever task runner the project already has. The user must be able to start it without thinking.
3. **No persistence by default.** State lives in memory. If the question explicitly involves a database, hit a scratch DB or local file with a clear "PROTOTYPE — wipe me" name.
4. **Skip the polish.** No tests, no error handling beyond what makes the prototype runnable, no abstractions.
5. **Surface the state.** After every action (logic branch) or on every variant switch (UI branch), print or render the full relevant state.
6. **Delete or absorb when done.** Either delete the prototype or fold the validated decision into real code — never leave it in limbo.

## When done

The answer is the only thing worth keeping. Capture it somewhere durable — a commit message, ADR, issue, or a `NOTES.md` next to the prototype — along with the question it answered.
