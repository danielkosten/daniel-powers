<!-- daniel-powers · ported from Matt Pocock skills (MIT) · PRD #4 · 2026-05-19 -->

# Logic branch — interactive terminal app

A tiny interactive terminal app that lets the user drive a state model by hand — for business-logic, state-transition, and data-shape questions.

## Process

1. **State the question** in a comment or README at the top: what state model is under test, and what the prototype must answer.
2. **Pick the language** the host project uses.
3. **Isolate the logic in a portable pure module** — a pure reducer `(state, action) => state`, an explicit state machine, a set of pure functions, or a class with a clear method surface — whichever fits the question. Keep it pure: no I/O, no terminal code. The TUI imports this module; nothing flows back the other way. This module is what survives the prototype.
4. **Build the smallest TUI:**
   - On every tick: clear the screen, then render the full current state (one field per line, bold field names, dim derived values / IDs), then keyboard shortcuts at the bottom.
   - Read one keystroke, dispatch to a handler that mutates state, re-render. Loop until quit.
   - The whole frame fits on one screen.
5. **Make it runnable in one command** via the project's existing task runner.
6. **Hand over the run command.** Add actions if the user asks.
7. **Capture the answer when done** — see the parent skill's "When done" section.

## Anti-patterns

- Adding tests — the prototype is the test.
- Wiring to the real database — scratch data or in-memory state only.
- Generalising the logic module "for later" — pure and minimal; it will be absorbed or deleted.
- Blurring logic and TUI code together — the module boundary is the whole point.
- Shipping the TUI shell into production — it is scaffolding, not a feature.
