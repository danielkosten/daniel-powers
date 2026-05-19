# Skills reference

22 skills, grouped Flow / Practice / Obsidian. Each is a slash command; the
agent also auto-loads a skill when a prompt matches its triggers.

## Flow — the build pipeline (10)

| Skill | Triggers | What it does |
|---|---|---|
| `shape` | "shape", "frame", "brainstorm", starting something new | Inspect the system, explore directions, grill the chosen path, route to an issue or PRD lane |
| `architect` | after an approved PRD, "lock the plan", "architect this" | Turn a PRD into a vertical implementation plan, dispatch implementers |
| `to-prd` | "write the PRD", "publish the PRD", end of shape's PRD lane | Synthesize a shaped change into a published PRD on the tracker |
| `to-issues` | "turn this into issues", "create the tickets", "break this down" | Publish shaped work as independently-grabbable issues |
| `triage` | "triage", "review incoming issues", "what should I build next" | Gate issues before architect — confirm shaped, set priority, approve or send back |
| `project-setup` | "set up the project", "scaffold this repo", after shape on a new repo | Write the local project contract — rigor tier, CLAUDE.md anchor, minimal docs |
| `session-cleanup` | "wrap up", "close out", "done for now" | End-of-session close-out — changelog, stale docs, quality gate, unpushed commits |
| `commit-pr` | "commit", "ship it", "open a PR" | Commit, push, open a PR in one pass — diff review, quality gate, caveman message |
| `handoff` | "hand off", "pick this up in a fresh agent", "continue in a new session" | Compact the conversation into a handoff doc for a fresh agent |
| `review` | "review the branch", "review this PR", "review since X" | Two-axis pre-PR review: coding standards + spec faithfulness |

## Practice — craft skills (5)

| Skill | Triggers | What it does |
|---|---|---|
| `tdd` | "TDD", "red-green-refactor", "test-first", implementing a behavior change | Test-drive non-trivial changes through red-green-refactor tracer bullets |
| `clean-codebase` | "clean this up", "make it AI-friendly", reviewing module design | Module depth, naming-as-documentation, minimal cognitive complexity |
| `python-automation` | Python automation / data / ops work | uv, ruff, mypy, resilient automation patterns |
| `gemma-local` | "run it locally", OCR, image/audio/video analysis, JSON extraction | Local model for anything that fits a 128K context |
| `skill-audit` | "audit my skills", "are any skills stale", "skill debt" | Flag stale, bloated, mis-described, orphaned, or overlapping skills |

## Obsidian — vault skills (7)

| Skill | Triggers | What it does |
|---|---|---|
| `obsidian` | working inside a vault — find / read / place / search a note | Navigation & query entry point; routes to the companion skills below |
| `obsidian-cli` | terminal vault ops — search, read, create, properties, tasks | Drive a running Obsidian via the `obsidian` CLI |
| `obsidian-markdown` | writing or editing `.md` in a vault | Obsidian Flavored Markdown — wikilinks, embeds, callouts, frontmatter |
| `obsidian-bases` | creating or editing `.base` files | Bases — table/card/list views, filters, formulas, summaries |
| `json-canvas` | creating or editing `.canvas` files | JSON Canvas — nodes, edges, groups, connections |
| `graphify` | "knowledge graph", "map this folder", `/graphify` | Turn a folder (code, docs, vault) into a navigable knowledge graph |
| `vault-tidy` | "tidy the vault", "fix broken links", "clean up the vault" | On-demand hygiene — fix broken links, place orphans, flag stale/duplicate notes |
