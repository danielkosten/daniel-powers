# daniel-powers

22 skills and guardrail hooks for building software with Claude Code.

```
/plugin marketplace add danielkosten/daniel-powers
```

## What's inside

Skills are slash commands. Type `/shape`, `/tdd`, `/graphify` etc. in Claude Code.

### Flow — the build pipeline (10 skills)

| Skill | What it does |
|---|---|
| `/shape` | Frame a new idea before coding — explore, grill, route to issue or PRD |
| `/architect` | Turn an approved PRD into a vertical plan, dispatch to implementers |
| `/to-prd` | Publish a shaped change as a formal PRD on the issue tracker |
| `/to-issues` | Create ready-to-grab issues from a PRD or architect plan |
| `/triage` | Gate issues before they enter the build flow — confirm shaped, set priority |
| `/project-setup` | Scaffold the project contract — rigor tier, CLAUDE.md anchor, minimal docs |
| `/session-cleanup` | End-of-session close-out — changelog, stale docs, quality gate |
| `/commit-pr` | Commit, push, and open a PR in one disciplined pass |
| `/handoff` | Compact this conversation into a doc so a fresh agent can continue |
| `/review` | Two-axis pre-PR review: coding standards + spec faithfulness |

### Practice — craft skills (5 skills)

| Skill | What it does |
|---|---|
| `/tdd` | Test-drive behavior changes through red-green-refactor |
| `/clean-codebase` | Module depth, naming-as-docs, minimal complexity — AI-friendly code |
| `/python-automation` | Python automation practice — uv, ruff, mypy, resilient patterns |
| `/gemma-local` | Local model for OCR, image/audio/video analysis, JSON extraction |
| `/skill-audit` | Audit the plugin's skill set for debt — stale, bloated, overlapping |

### Obsidian — vault skills (7 skills)

| Skill | What it does |
|---|---|
| `/obsidian` | Navigate, query, and maintain your vault — entry point to all Obsidian skills |
| `/obsidian-cli` | Terminal operations: search, read, create, properties, tasks |
| `/obsidian-markdown` | Write Obsidian Flavored Markdown — wikilinks, callouts, frontmatter |
| `/obsidian-bases` | Create and edit Obsidian Bases (`.base` files) |
| `/json-canvas` | Create and edit JSON Canvas files (`.canvas`) |
| `/graphify` | Turn your vault (or any folder) into a navigable knowledge graph |
| `/vault-tidy` | On-demand hygiene: fix broken links, place orphans, flag stale/duplicate notes |

The Obsidian skills look for your vault at `$OBSIDIAN_VAULT`, falling back to the
standard location `~/Documents/Obsidian Vault`.

## Hooks

Seven always-on guardrail hooks ship with the plugin:

| Hook | When it fires | What it does |
|---|---|---|
| detect-new-project | Session start | Nudges you to scaffold docs when starting in a real project folder with none |
| keep-going | When Claude stops | Continues agreed work toward the confirmed goal without asking "shall I proceed?" |
| mentor-classifier | Every prompt | Re-anchors the classify-and-challenge habit for new initiatives |
| git-guardrails | Before any Bash | Blocks irreversible git ops — force-push, hard reset, whole-tree discard |
| uuid-check | Before git commit | Warns if staged code adds a hardcoded UUID literal |
| doc-staleness | Before editing a file | Warns when a doc's last-updated date is >90 days old |
| auto-format | After editing a file | Runs the project's formatter on the file just written |

## Flow — how the skills connect

```
shape → (issue lane) → to-issues → implement
shape → (PRD lane)   → to-prd → architect → to-issues → implementers (in parallel)
any branch → review → commit-pr
```

`tdd` and `clean-codebase` run inside any implementation. `python-automation`
for Python work. `session-cleanup` and `handoff` at the end of any session.
`skill-audit` periodically. Obsidian skills for vault work — start with
`/obsidian`.

## License

MIT.
