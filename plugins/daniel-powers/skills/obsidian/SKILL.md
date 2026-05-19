---
name: obsidian
description: >-
  Navigate, query, and maintain an Obsidian vault. Use when working inside a
  vault — finding or reading notes, searching by content / tag / backlink,
  deciding where a new note belongs, or understanding vault maintenance.
  Entry point that routes to obsidian-cli, obsidian-markdown, obsidian-bases,
  json-canvas, graphify, and vault-tidy.
---

# Obsidian vault — navigation & query

The orchestrator for Obsidian. This skill is *how to work the vault*; the
companion skills below are *file-format detail*. Reach for this first when a
task is "find / read / place / search a note".

## The vault

- **Location:** your vault — set `$OBSIDIAN_VAULT`, or let the skill discover it
  at the standard location `~/Documents/Obsidian Vault`.
- The vault is the **thinking space**, not a code repo. Enforced project config
  lives in the relevant code repo, not in the vault.
- If your vault syncs across devices (Obsidian Sync, iCloud, Dropbox, etc.) it
  may *fork* a note on collision — see **Sync conflicts** below.

## Querying — use the `obsidian` CLI

The `obsidian` CLI (typically `/usr/local/bin/obsidian`) is the query engine. It
drives a **running** Obsidian instance — if Obsidian is not open, the CLI fails;
fall back to `Grep` / `Glob` over the vault files directly.

Most-used commands (full reference: the **obsidian-cli** skill, or `obsidian help`):

```bash
obsidian search query="..." limit=10     # full-text search
obsidian read file="Note Name"           # read a note (file= resolves like a wikilink)
obsidian backlinks file="Note Name"      # what links here
obsidian tags sort=count counts          # tag inventory
obsidian property:set name="status" value="done" file="Note Name"
obsidian daily:read | daily:append content="- [ ] task"
```

`file=` resolves by name (like a wikilink); `path=` is an exact vault-root path.
Add `silent` to avoid opening files, `--copy` to copy output.

## Where notes live

Orient by top-level folder, then narrow. Every vault organises differently —
**consult your vault's own usage / structure note** (e.g. an `Obsidian Usage.md`
or `README` describing folder conventions and where new notes belong) rather
than guessing. If no such note exists, infer from the existing folder layout and
ask before inventing a new top-level folder.

## Companion skills — when each applies

| Reach for… | When |
|---|---|
| **obsidian-cli** | Running vault operations from the terminal — search, read, create, properties, tasks, plugin dev. |
| **obsidian-markdown** | Writing or editing `.md` — wikilinks, embeds, callouts, frontmatter properties. |
| **obsidian-bases** | Creating or editing `.base` files — table/card/list views, filters, formulas. |
| **json-canvas** | Creating or editing `.canvas` files — mind maps, flowcharts, boards. |
| **graphify** | A knowledge-graph pass over the vault — see cadence below. |
| **vault-tidy** | An on-demand vault-hygiene pass — fix broken links, place orphans, flag stale docs and duplicate notes. See maintenance below. |

## Links

- Internal: `[[Note Name]]` — resolves by **basename** across the whole vault,
  so moving a note between folders does **not** break links. Renaming does;
  Obsidian auto-updates wikilinks on rename when done inside the app.
- External: `[text](url)` only.
- Prefer wikilinks for any in-vault connection.

## Maintenance — automatic vs on-demand

**On-demand hygiene — `vault-tidy`.** Run `/vault-tidy` to repoint broken links,
place orphans, and flag stale docs and duplicate notes. It auto-fixes the
mechanical class and asks before merges, deletes, and new cross-links. This is
the cheap, regular tidy; `graphify` is the heavy semantic one.

**On-demand / periodic — `graphify`.** Run `/graphify` manually for a
knowledge-graph refresh. It is a **heavy whole-vault pass** — run it periodically
or after a substantial restructure, **never per edit**. Per-edit graph rebuilds
would thrash a large vault for no benefit.

**Sync conflicts.** If your vault syncs across devices, the sync engine may leave
`*Conflicted copy*` (or similar) files. Before working a note, merge any conflict
copy into the canonical file, then delete the conflicted copy — otherwise edits
land on a fork that later loses.

## Companion skills

`obsidian-cli`, `obsidian-markdown`, `obsidian-bases`, and `json-canvas` are
generic Obsidian-format skills. `graphify` and `vault-tidy` are the maintenance
passes. This `obsidian` orchestrator ties them together with vault-navigation
and maintenance policy.
