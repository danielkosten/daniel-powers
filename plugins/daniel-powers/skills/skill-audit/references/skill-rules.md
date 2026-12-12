# Skill rules

The rules a skill is checked against. Sources: Anthropic's best-practices page
(https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices)
and the Claude Code skills docs (https://code.claude.com/docs/en/skills).

## Contents
- Shape
- Degrees of freedom
- Checklists and feedback loops
- Dependencies
- Writing
- Frontmatter
- What never changes in an edit

## Shape

All three are easy to check by hand or with a few lines of shell. Check them,
fix, check again.

- SKILL.md body at most 500 lines. Past that, move detail into files under
  `references/`, split by subject (one file per area, so a question about one
  area never loads the others).
- Every reference file is linked straight from SKILL.md. A file reachable only
  through another reference gets skimmed with `head -100`, so its rules are lost.
- A linked file over 100 lines opens with `## Contents` plus a bullet list of its
  real headings, inside the first 30 lines.

## Degrees of freedom

For each step ask: what happens if Claude does it differently?

| Answer | Freedom | Write it as |
|---|---|---|
| Nothing much (review, drafting, analysis) | high | the goal and what good looks like, no numbered micro-steps |
| A preferred shape, some variation fine (reports, templates) | medium | a template with the parts that may vary named |
| Something breaks or costs (money, deletes, sends, DB writes, migrations) | low | an exact command or script: "Run exactly this. Do not change the command or add flags." |

One skill mixes levels: the drafting step loose, the send step locked down.
Low freedom means a script, not more prose. A script runs the same on every model.

## Checklists and feedback loops

- **Checklist only when order matters.** A copyable list Claude ticks off, plus an
  explicit way back: "If step 5 fails, return to step 3." No checklist when order
  does not matter.
- **Feedback loop for quality-critical output:** run the check (a script, or a
  style guide read against the draft), fix each issue, run it again, and go on
  only when it passes.
- **A rule learned during a run is proposed, never added silently.** Claude
  suggests it at the end, the user approves it, then it goes into the skill.

## Dependencies

- Next to every script the skill runs, put the line that makes it runnable:
  `uv run scripts/x.py` (deps in the script's inline metadata or pyproject),
  `bun install`, `brew install jq`. Never "use the pdf library".
- Name any tool the skill needs that does not ship with the operating system or
  the plugin, so a reader knows what to install, and a skill that needs a
  one-machine tool says so (it is not portable).
- MCP tools by full name: `ServerName:tool_name`.
- Forward slashes in every path.

## Writing

- Assume Claude is smart. Cut every explanation of a thing it already knows.
- No pep talk ("take your time", "be thorough"), no shouting (CRITICAL, MUST in
  caps) except on a real hard stop. Newer models over-follow emphasis.
- One default, not a menu: "Use X. For Y, use Z instead."
- One term per thing, used everywhere in the skill.
- Nothing that goes stale on a date ("before August use the old API"). A
  one-line why ("a dry run reported success and zero rows landed") is fine. Long
  history moves to a reference file or out.
- Concrete examples (input and output), not abstract ones.

## Frontmatter

- `name`: lowercase, digits and hyphens, at most 64 characters, matches the
  folder, never contains "claude" or "anthropic".
- `description`: third person ("Builds X", never "I" or "you"), says what it
  does and when to use it, at most 1,024 characters, no `<` or `>`. It only
  costs context when the skill can load itself: with
  `disable-model-invocation: true` it is hidden from the model.
- Only claim the models a skill was tested on when an eval run proved it. An
  untested claim is worse than none.

## What never changes in an edit

- Safety rules, approval gates, stop conditions, "never send" lines: keep them,
  in SKILL.md, in their place in the order.
- Behaviour. These edits change layout and wording, not what the skill does.
- Content. When moving text, check that no line got lost: `sort -u` the old and
  new non-blank lines and `comm -23`. Only rewritten links and headings may differ.
