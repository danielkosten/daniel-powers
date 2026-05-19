---
name: vault-tidy
description: >-
  On-demand vault-hygiene pass for your Obsidian vault — refreshes the link
  index, then fixes broken links, finds orphan notes, and flags stale docs and
  duplicate notes. Auto-fixes the mechanical class (broken-link repoints,
  unbracketing dead refs, creating obviously-missing MOC notes); asks before
  merges, deletes, new cross-links, or stale-doc rewrites. Use when you want
  to tidy or clean up the vault, fix broken links or orphan notes, or say
  "vault hygiene", "tidy the vault", "clean up the vault", or run /vault-tidy.
  Not a graph rebuild (that is graphify) and not a continuous per-edit index
  refresh — it is a deliberate, on-demand pass.
---

# vault-tidy

The deliberate vault-hygiene pass. It derives the broken-link / orphan / map
view of the vault, then **acts on it** — the judgement work. `graphify` is the
heavier semantic pass; this is the cheap, index-driven regular tidy.

Vault: `${OBSIDIAN_VAULT:-~/Documents/Obsidian Vault}`. If `$OBSIDIAN_VAULT` is
not set, the skill assumes the standard location `~/Documents/Obsidian Vault`.
Use **obsidian-cli** / **obsidian-markdown** for the actual reads and edits.

## Workflow

1. **Build the index.** Derive the current state of the vault: broken wikilinks,
   orphan notes (no inbound links), and the folder/link map. If your vault has an
   index generator or maintained `_Indexes/{broken-links,orphans,vault-map}.md`,
   refresh and read those; otherwise compute them directly with **obsidian-cli**
   (`obsidian backlinks`, `obsidian search`) or `Grep`/`Glob` over the vault.
2. **Broken links — triage every entry, auto-fix the mechanical class:**
   - **Wrong path** → repoint to the real path (basename grep finds the note).
   - **Dead ref to a non-note** (Claude-memory slug, external content, a folder) →
     unbracket to plain text / inline code.
   - **Obviously-missing MOC/index** that several links expect (`_colleagues`,
     `_partners-overview`, …) → create the index note, repoint minority slug variants.
   - Anything needing a real judgement call → leave it, list it in the report.
3. **Orphans** — for each, find the natural hub/parent note. **Propose** the link;
   add it only on a yes. A note linked only from frontmatter / Bases is *not* a real
   orphan — say so, don't force a link.
4. **Stale docs** — scan docs that describe vault structure / tooling / counts for
   claims the recent changes broke. **Propose** the rewrite; apply on a yes.
5. **Duplicate notes** — flag same-person / same-topic pairs (basename near-matches,
   shared aliases). **Propose** the merge direction; merge only on a yes.
6. **Verify + report.** Re-run step 1 — `broken-links.md` should drop to 0 (or only
   the judgement-class remainder). Report: auto-fixed N · awaiting-yes M · left-alone L.

## Auto-fix vs ask

| Auto-fix (no prompt) | Ask first |
|---|---|
| Broken-link repoints | Merging duplicate notes |
| Unbracketing dead refs | Deleting any note |
| Creating an obviously-missing MOC | Adding new cross-links / connections |
| | Rewriting a stale doc |

When unsure which column a fix belongs in, treat it as **ask**.

## Non-goals

- **Not** a knowledge-graph rebuild — that is `graphify`, a heavy whole-vault pass.
- **Not** a continuous per-edit index refresh — this is a deliberate, on-demand
  pass: it builds the index, then acts.
- **No** aggressive auto-cross-linking — proposing connections is fine, inventing
  a web of weak links is not. An overstated "island" gets *reported*, not papered over.
