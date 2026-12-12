# daniel-powers

[![check](https://github.com/danielkosten/daniel-powers/actions/workflows/check.yml/badge.svg)](https://github.com/danielkosten/daniel-powers/actions/workflows/check.yml)

Skills, guardrail hooks and a worktree helper for building software with
[Claude Code](https://code.claude.com). They come from a working setup used
every day, rewritten so they work on any machine.

## Install

In Claude Code:

```
/plugin marketplace add danielkosten/daniel-powers
/plugin install daniel-powers@daniel-powers
```

Restart Claude Code. The skills and hooks are now on. To remove it:
`/plugin uninstall daniel-powers@daniel-powers`.

## Start here

New to this? Try these three first, in a real project:

1. **`/shape`** before you build something new. It looks at the code, asks the
   questions that matter, and turns a vague idea into a clear plan.
2. **`/tdd`** while you build. Claude writes a failing test first, then the
   code that makes it pass, so you can see the work is real.
3. **`/commit-pr`** when you are done. It reads the diff, runs your checks and
   opens a pull request with a clear message.

You do not have to type the names. Describe what you want ("let's plan the
export feature") and the right skill loads itself.

## What is inside

<!-- skills:begin -->
42 skills. Type `/<name>` in Claude Code, or just describe the task: each skill loads itself when it fits.

### Plan and build

| Skill | What it does |
|---|---|
| [`/shape`](plugins/daniel-powers/skills/shape/SKILL.md) | Shapes a new real fork before coding: inspects the current system, explores directions, grills the chosen path one question at a time, locks the goal, and routes the result to an issue, a plan (architect) or a PRD. |
| [`/spike`](plugins/daniel-powers/skills/spike/SKILL.md) | Builds a throwaway spike that answers a state, business-logic or data-model question: a single shareable HTML file pushed through the hard cases. |
| [`/prototype`](plugins/daniel-powers/skills/prototype/SKILL.md) | Build a throwaway prototype to flesh out a design before committing to it. |
| [`/to-prd`](plugins/daniel-powers/skills/to-prd/SKILL.md) | Synthesizes a shaped change into a published PRD on the issue tracker: the final step of shape's PRD lane, formalizing what shape already grilled, with no interview. |
| [`/to-issues`](plugins/daniel-powers/skills/to-issues/SKILL.md) | Publishes shaped work to the issue tracker as independently-grabbable issues: one surgical issue from shape's issue lane, or tracer-bullet slices from an architect plan or approved PRD. |
| [`/triage`](plugins/daniel-powers/skills/triage/SKILL.md) | Reviews needs-triage issues and PRDs on the tracker before they reach architect: confirms each is well-shaped and not a duplicate, sets priority, then approves it into the build flow or sends it back to shape. |
| [`/architect`](plugins/daniel-powers/skills/architect/SKILL.md) | Turns an approved PRD or non-trivial build into a vertical implementation plan: defines tracer-bullet slices, keeps end-to-end feedback, decomposes only the current slice into bounded units and dispatches them to implementers, then loops review, QA and live verify until shipped. |
| [`/decision-grounds`](plugins/daniel-powers/skills/decision-grounds/SKILL.md) | Records a decision with its ground (evidence) and an honest status (VERIFIED, ASSUMPTION, UNVERIFIABLE), not only the winner, and runs the verify-back pass before an artifact locks. |
| [`/mentor-mode`](plugins/daniel-powers/skills/mentor-mode/SKILL.md) | Challenges a wrong, over-engineered, or wrong-problem approach before it gets built. |

### Code quality

| Skill | What it does |
|---|---|
| [`/tdd`](plugins/daniel-powers/skills/tdd/SKILL.md) | Test-drive non-trivial behavior changes through red-green-refactor tracer bullets: one failing behavior test, the smallest passing implementation, then the next vertical step. |
| [`/blast-radius`](plugins/daniel-powers/skills/blast-radius/SKILL.md) | Finds what a change could break somewhere else before it ships, beyond the diff, and proves the one fact it is safe because of by running real code instead of writing it up. |
| [`/clean-codebase`](plugins/daniel-powers/skills/clean-codebase/SKILL.md) | Stack-independent clean code practice - module depth, naming as documentation, failing fast, and low cognitive complexity to keep a codebase easy for agents and people to work in. |
| [`/review`](plugins/daniel-powers/skills/review/SKILL.md) | Two-axis branch review before opening a PR: Standards (does the diff follow the repo's coding standards?) and Spec (does the diff faithfully implement the originating issue / PRD?). |
| [`/self-review-before-reporting`](plugins/daniel-powers/skills/self-review-before-reporting/SKILL.md) | Runs a self-review checklist for duplicates, unverified joins and queries, false confidence, anomalies, and unstated assumptions. |
| [`/typescript-default`](plugins/daniel-powers/skills/typescript-default/SKILL.md) | TypeScript-first default stack for app code, services, dashboards and APIs - pnpm with a release-age safety gate, Node runtime, Vite + React + Tailwind frontend, Hono backend, Zod validation, Biome lint and format, Vitest + Playwright testing. |
| [`/python-automation`](plugins/daniel-powers/skills/python-automation/SKILL.md) | Craft and operations practice for Python projects - uv dependencies, the ruff, mypy and pytest gate, and resilient unattended automation. |
| [`/go-services`](plugins/daniel-powers/skills/go-services/SKILL.md) | Go practice for throughput-heavy, concurrent or low-latency services - backend services where TypeScript hits runtime limits or the pipeline itself is the product. |
| [`/sql`](plugins/daniel-powers/skills/sql/SKILL.md) | Database-querying practice - anchor to the project's data dictionary, explore unknown schemas before querying, write narrow-first queries, verify with EXPLAIN, and capture learnings into project docs. |
| [`/query-efficiency`](plugins/daniel-powers/skills/query-efficiency/SKILL.md) | Applies five checks to any query being written or reviewed (SQL, warehouse, API, dataframe, log scan) so it scans only what it needs - narrow before join, prune on the real partition or index column, do not rescan history, aggregate at the source, measure the plan. |

### Frontend and UX

| Skill | What it does |
|---|---|
| [`/product-ux`](plugins/daniel-powers/skills/product-ux/SKILL.md) | Sets the senior product-designer bar for app UI: portals, dashboards, internal tools, CRUD. |
| [`/frontend-qa`](plugins/daniel-powers/skills/frontend-qa/SKILL.md) | Runs a post-implementation QA-and-fix loop over a web UI: measures the page with a shared script, drives headless Playwright Chromium and WebKit, documents bugs with screenshot evidence, fixes them in a verified loop, and never commits. |
| [`/ux-product-audit`](plugins/daniel-powers/skills/ux-product-audit/SKILL.md) | Runs a whole-app UX audit from a first-time user's perspective: discovers routes and journeys, verifies them in headless Playwright against the product-ux bar, records findings with acceptance checks, and emits a scorecard comparable across runs. |

### Understand a codebase

| Skill | What it does |
|---|---|
| [`/how`](plugins/daniel-powers/skills/how/SKILL.md) | Explains how code works: subsystem architecture, runtime flow, onboarding mental models, using parallel read-only explorers and one explainer. |
| [`/why`](plugins/daniel-powers/skills/why/SKILL.md) | Investigates why code is shaped the way it is: queries the available MCPs in parallel (source control, issues, docs, chat, observability, analytics), then returns a cited read on decisions and tradeoffs. |
| [`/create-verification-skill`](plugins/daniel-powers/skills/create-verification-skill/SKILL.md) | Generates a project-local verification skill that drives the app the way a user does, in any language, framework or platform. |
| [`/maintain-verification-skill`](plugins/daniel-powers/skills/maintain-verification-skill/SKILL.md) | Periodic pass that keeps a project's verification skill and feature map honest: parallel source readers per feature, one live run driving every feature, at most one PR of proven corrections. |

### Finish and hand over

| Skill | What it does |
|---|---|
| [`/commit-pr`](plugins/daniel-powers/skills/commit-pr/SKILL.md) | Commits, pushes and, in a PR-workflow repo, opens a pull request in one disciplined pass: reads the diff, runs the quality gate, branches when the repo uses PRs, writes a terse commit message, and verifies. |
| [`/session-cleanup`](plugins/daniel-powers/skills/session-cleanup/SKILL.md) | End-of-session close-out pass that reviews the whole session diff and finishes it: updates the changelog and stale docs, writes the ADR the session earned, confirms the quality gate, sweeps worktrees, then commits and pushes. |
| [`/handoff`](plugins/daniel-powers/skills/handoff/SKILL.md) | Writes one handoff doc that carries the whole session plus two paste-ready prompts that both carry on the work (one briefs first), so a fresh agent loses nothing. |
| [`/show-me-your-work`](plugins/daniel-powers/skills/show-me-your-work/SKILL.md) | Keeps a reviewable decision trail for long-running or unattended work: a TSV log with one row per decision (what, why, evidence, result). |
| [`/keep-going`](plugins/daniel-powers/skills/keep-going/SKILL.md) | Manual control of the keep-going goal-lock. |
| [`/project-setup`](plugins/daniel-powers/skills/project-setup/SKILL.md) | Scaffolds the local project contract for a real repo: chooses the rigor tier and workload profile, and writes a Standards Anchor in CLAUDE.md. |

### Skills about skills

| Skill | What it does |
|---|---|
| [`/write-a-skill`](plugins/daniel-powers/skills/write-a-skill/SKILL.md) | Creates a new agent skill with proper structure, progressive disclosure, and bundled resources. |
| [`/skill-audit`](plugins/daniel-powers/skills/skill-audit/SKILL.md) | Audits a set of skills for skill debt: flags skills gone stale (long unedited), bloated (SKILL.md body over 500 lines), with weak or oversized descriptions, missing from the README, or overlapping another skill. |

### Local models

| Skill | What it does |
|---|---|
| [`/gemma-local`](plugins/daniel-powers/skills/gemma-local/SKILL.md) | Use when doing OCR, image tagging, audio transcription (≤30s), short-video analysis (frame sampling), JSON extraction from documents, or any "look at this and tell me what's in it" task that fits in 128K tokens. |

### Obsidian

| Skill | What it does |
|---|---|
| [`/obsidian`](plugins/daniel-powers/skills/obsidian/SKILL.md) | Navigate, query, and maintain an Obsidian vault. |
| [`/obsidian-cli`](plugins/daniel-powers/skills/obsidian-cli/SKILL.md) | Read, create, search, and manage notes, tasks, and properties in the Obsidian vault from the terminal using the obsidian CLI. |
| [`/obsidian-markdown`](plugins/daniel-powers/skills/obsidian-markdown/SKILL.md) | Create and edit Obsidian Flavored Markdown with wikilinks, embeds, callouts, properties, and other Obsidian-specific syntax. |
| [`/obsidian-bases`](plugins/daniel-powers/skills/obsidian-bases/SKILL.md) | Create and edit Obsidian Bases (.base files) with views, filters, formulas, and summaries. |
| [`/json-canvas`](plugins/daniel-powers/skills/json-canvas/SKILL.md) | Create and edit JSON Canvas files (.canvas) with nodes, edges, groups, and connections. |
| [`/graphify`](plugins/daniel-powers/skills/graphify/SKILL.md) | Turn any folder — code, docs, papers, images — into a navigable knowledge graph: clustered communities, an audit trail, and HTML + JSON + report outputs. |
| [`/vault-tidy`](plugins/daniel-powers/skills/vault-tidy/SKILL.md) | On-demand vault-hygiene pass for your Obsidian vault — refreshes the link index, then fixes broken links, finds orphan notes, and flags stale docs and duplicate notes. |
<!-- skills:end -->

## Guardrails (hooks)

Hooks run by themselves. They are there so a new user cannot lose work by
accident.

| Hook | When | What it does |
|---|---|---|
| git-guardrails | before any shell command | Blocks git commands that destroy work: force-push, hard reset, `git clean`, discarding all changes |
| worktree-tripwire | before shell commands and edits | Stops a new branch being made in your main checkout; warns once when you edit on the default branch |
| doc-staleness | before editing a doc | Warns when the doc says it was last updated more than 90 days ago |
| auto-format | after an edit | Runs your project's formatter on the file just changed |
| detect-new-project | session start | Suggests setting up project docs in a real project that has none |
| worktree-presence | session start | Warns about leftover worktrees and two sessions in one folder |
| keep-going | when Claude stops | Only when you have armed it (see `/keep-going`): carries on with agreed work instead of asking "shall I go on?" |
| mentor-classifier | every prompt | Off by default. Set `POWERS_MENTOR=1` to have Claude challenge a plan before building it (see `/mentor-mode`) |

To turn every hook off for a while, disable the plugin with `/plugin`.

## Several sessions on one repo: `wt`

Two Claude sessions in one folder overwrite each other. `wt` gives each task
its own folder and branch (a git worktree):

```
wt new   <topic>     # ../<repo>-<topic> on a fresh branch off main
wt list              # what is live
wt done  <topic>     # remove it (only when merged or clean)
wt sweep [--apply]   # report or remove stale worktrees
```

Put it on your `PATH` once:

```
ln -sfn "$HOME/.claude/plugins/marketplaces/daniel-powers/plugins/daniel-powers/bin/wt" "$HOME/.local/bin/wt"
```

Why: [docs/parallel-agents.md](docs/parallel-agents.md).

## What some skills need

Most skills need only Claude Code. A few use extra tools; install them only if
you use that skill.

| Skill | Needs |
|---|---|
| `/python-automation` | `uv`, `ruff`, `mypy` |
| `/typescript-default` | Node and `pnpm` |
| `/go-services` | Go |
| `/frontend-qa`, `/ux-product-audit` | Node and Playwright (`npx playwright install chromium`) |
| `/gemma-local` | Apple Silicon, MLX and a local Gemma model |
| `/graphify` | `pip install graphifyy` |
| `/obsidian`, `/obsidian-cli` | the Obsidian app and its `obsidian` command-line tool |
| other Obsidian skills | a vault at `$OBSIDIAN_VAULT` (default `~/Documents/Obsidian Vault`) |

## How the skills connect

```
idea → /shape → small change → /to-issues → build
              → big change   → /to-prd → /architect → build in slices
build with /tdd, /clean-codebase, /blast-radius
finish with /review → /commit-pr → /session-cleanup or /handoff
```

## Checks

Every push runs `bash scripts/check.sh`: manifests parse, every script passes
a syntax check, every skill has a valid header and working links, nothing that
looks like a home folder path, email or key is in the repo, and
`claude plugin validate` passes. Run it yourself before a pull request.

## License

[MIT](LICENSE).
