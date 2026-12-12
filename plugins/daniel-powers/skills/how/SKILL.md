---
name: how
description: "Explains how code works: subsystem architecture, runtime flow, onboarding mental models, using parallel read-only explorers and one explainer. Use for \"how does X work\", code walkthroughs before changing something, and placement, ownership or layering questions (\"where should this live\", \"which package owns this\", \"is this the right layer\"). Use the why skill for motivation."
---

# How

Answer "how does X work?" at the level of a senior engineer onboarding onto a
subsystem: enough to build a working mental model, not annotated source code.

## Step 1. Assess complexity

If the scope is ambiguous, state your interpretation and explore. The user can redirect.

- **Simple** (a single module, a small utility, a narrow question such as "how does function X work"): no explorers. One explainer explores and explains in a single pass. Go to Step 2b.
- **Complex** (a subsystem spanning multiple files or services, a cross-cutting feature, a full architectural overview): spawn parallel explorers first, then hand off to the explainer. Go to Step 2a.

When in doubt, take the simple path.

## Step 2a. Explore (complex questions only)

Split the question into 2 to 4 exploration angles, each a distinct slice of the
subsystem. Spawn all explorers in a single message, each an `Agent` call with
`subagent_type: Explore` (read-only by definition). Each explorer gets the
prompt in [references/explorer-prompt.md](references/explorer-prompt.md) with
its angle filled in. Then go to Step 3.

## Step 2b. Direct explain (simple questions)

Spawn one `Agent` with `subagent_type: general-purpose` that explores and
explains in one pass. Build its prompt from
[references/explainer-prompt.md](references/explainer-prompt.md) without the
explorer-findings section, and add the line "Read-only: do not edit, write or
run anything that changes state." Go to Step 4.

## Step 3. Synthesize (complex questions only)

Once all explorers have returned, spawn one `Agent` with `subagent_type:
general-purpose` to merge their findings into one explanation. Build its prompt
from [references/explainer-prompt.md](references/explainer-prompt.md) with every
explorer's findings filled in, plus the same read-only line.

## Step 4. Present

Present the explainer's output to the user. Light edits for clarity or context
from the conversation are fine. Do not substantially rewrite it.

## Output format

The sections defined in `references/explainer-prompt.md`, dropping any that do
not apply: Overview, Key Concepts, How It Works, Where Things Live, Gotchas.
