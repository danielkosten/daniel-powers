---
name: graphify
description: "Turn any folder — code, docs, papers, images — into a navigable knowledge graph: clustered communities, an audit trail, and HTML + JSON + report outputs. Use when you want a knowledge graph or visual map of a codebase or document set, community / cluster detection over files, or run /graphify. A heavy on-demand pass — not a continuous per-edit index, and not the lighter vault-tidy hygiene pass."
trigger: /graphify
---

# /graphify

Turn any folder of files into a navigable knowledge graph with community detection, an honest audit trail, and three outputs: interactive HTML, GraphRAG-ready JSON, and a plain-language GRAPH_REPORT.md.

## When to use

- Codebase you're new to — understand architecture before touching anything
- Reading list — papers + tweets + notes → one navigable graph
- Research corpus — citation graph + concept graph in one
- Your personal /raw folder — drop everything in, let it grow, query it

Not for: continuous per-edit indexing, or lightweight hygiene (vault-tidy).

## CLI flags

```
/graphify                                  # full pipeline on current dir → Obsidian vault
/graphify <path>                           # full pipeline on specific path
/graphify https://github.com/<owner>/<repo>  # clone repo then run full pipeline
/graphify <path> --mode deep               # thorough extraction, richer INFERRED edges
/graphify <path> --update                  # incremental — re-extract only new/changed files
/graphify <path> --directed                # directed graph (preserves edge direction)
/graphify <path> --cluster-only            # rerun clustering on existing graph
/graphify <path> --no-viz                  # skip visualization, just report + JSON
/graphify <path> --obsidian                # write Obsidian vault
/graphify <path> --obsidian-dir <path>     # write vault to custom path
/graphify <path> --svg / --graphml / --neo4j / --neo4j-push <uri>
/graphify <path> --mcp                     # start MCP stdio server for agent access
/graphify <path> --watch                   # watch folder, auto-rebuild on code changes
/graphify <path> --wiki                    # build agent-crawlable wiki
/graphify add <url> [--author "Name"] [--contributor "Name"]
/graphify query "<question>" [--dfs] [--budget N]
/graphify path "ConceptA" "ConceptB"
/graphify explain "ConceptName"
```

## Core workflow — what you do when invoked

If no path given, use `.`. If the path is a GitHub URL, clone first (Step 0).

1. **Install** — detect Python interpreter, install `graphifyy` if needed → `references/pipeline.md` Step 1
2. **Detect** — `graphify.detect` → corpus summary; warn on large corpora; transcribe video if present → Steps 2, 2.5
3. **Extract** — Part A: AST for code files (parallel); Part B: semantic subagents for docs/papers/images (MUST use Agent tool, NOT sequential reads); Part C: merge → Step 3
4. **Build + cluster** — `build_from_json`, `cluster`, `score_all`, `god_nodes`, `surprising_connections`, `generate` report → Step 4
5. **Label communities** — read node labels, write 2-5 word names, regenerate report → Step 5
6. **Generate outputs** — HTML always (unless `--no-viz`); Obsidian vault only if `--obsidian`; wiki/SVG/GraphML/Neo4j/MCP only if their flags given → Steps 6, 6b, 7, 7b–7d
7. **Benchmark** — token reduction stats if `total_words > 5000` → Step 8
8. **Clean up + report** — save manifest, update cost tracker, delete temp files, print outputs + paste God Nodes / Surprising Connections / Suggested Questions from report → Step 9

After the report, offer to trace the most interesting suggested question: pick the one that crosses the most community boundaries and ask `"Want me to trace it?"`.

## References — full detail lives here

- Full pipeline (Steps 0-9 with all code): `references/pipeline.md`
- Subcommands (`--update`, `--cluster-only`, `query`, `path`, `explain`, `add`, `--watch`, git hook, CLAUDE.md install): `references/subcommands.md`

## Honesty rules

- Never invent an edge. If unsure, use AMBIGUOUS.
- Never skip the corpus check warning.
- Always show token cost in the report.
- Never hide cohesion scores behind symbols — show the raw number.
- Never run HTML viz on a graph with more than 5,000 nodes without warning the user.
