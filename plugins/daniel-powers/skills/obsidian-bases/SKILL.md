---
name: obsidian-bases
description: Create and edit Obsidian Bases (.base files) with views, filters, formulas, and summaries. Use when working with .base files, creating database-like views of notes, or when the user mentions Bases, table views, card views, filters, or formulas in Obsidian.
---

# Obsidian Bases Skill

A `.base` file is valid YAML that renders a database-like view over the vault's
notes — filtered, with computed formulas and one or more views. This file
carries the workflow, the schema skeleton, and the pitfalls; the exhaustive
syntax lives in `references/` (read on demand, not by default).

## Workflow

1. **Create the file**: a `.base` file in the vault with valid YAML content.
2. **Define scope**: add `filters` to select which notes appear (by tag, folder,
   property, or date).
3. **Add formulas** (optional): computed properties in the `formulas` section.
4. **Configure views**: one or more views (`table`, `cards`, `list`, `map`) with
   `order` naming the properties to display.
5. **Validate**: valid YAML, no syntax errors; every referenced property and
   formula exists. Common breaks: unquoted strings with special YAML chars,
   mismatched quotes in formula expressions, `formula.X` referenced without an
   `X` entry in `formulas`.
6. **Test in Obsidian**: open the `.base` file; if it shows a YAML error, check
   the quoting rules below.

## Schema

A `.base` file (the `.base` extension, valid YAML):

```yaml
# Global filters — apply to ALL views. A filter string, or a recursive
# and/or/not object.
filters:
  and: []

# Computed properties usable across all views.
formulas:
  formula_name: 'expression'

# Display names + per-property settings.
properties:
  property_name:
    displayName: "Display Name"
  formula.formula_name:
    displayName: "Formula Display Name"

# Custom summary formulas.
summaries:
  custom_summary_name: 'values.mean().round(3)'

# One or more views.
views:
  - type: table | cards | list | map
    name: "View Name"
    limit: 10                    # optional
    groupBy:                     # optional
      property: property_name
      direction: ASC | DESC
    filters:                     # view-specific filters
      and: []
    order:                       # properties to display, in order
      - file.name
      - property_name
      - formula.formula_name
    summaries:                   # property -> summary formula
      property_name: Average
```

## YAML quoting rules — the most common breakage

- Single-quote a formula that contains double quotes: `'if(done, "Yes", "No")'`.
- Double-quote a simple string: `"My View Name"`.
- A string containing `: { } [ ] , & * # ? | - < > = ! % @` or a backtick must
  be quoted.

## Common pitfalls

- **Duration is not a number.** Subtracting two dates yields a `Duration`. It
  has no `.round()` — access a numeric field first: `(now() - file.ctime).days`.
- **Null-guard every property.** A property may not exist on all notes — wrap in
  `if()`: `'if(due, (date(due) - today()).days, "")'`.
- **Define before referencing.** Every `formula.X` in `order` / `properties`
  needs a matching `X` in `formulas`, or it fails silently.

## Reference files

Load these on demand — do not read them unless the task needs them:

- [`references/base-syntax.md`](references/base-syntax.md) — filters, property
  types, formula syntax, key functions, the Duration type, view types, summary
  formulas, embedding.
- [`references/examples-and-troubleshooting.md`](references/examples-and-troubleshooting.md)
  — three complete worked bases (task tracker, reading list, daily-notes index)
  and the full troubleshooting catalogue.
- [`references/FUNCTIONS_REFERENCE.md`](references/FUNCTIONS_REFERENCE.md) — the
  complete function reference for every type (Date, String, Number, List, File,
  Link, Object, RegExp).

## External docs

- [Bases syntax](https://help.obsidian.md/bases/syntax) ·
  [Functions](https://help.obsidian.md/bases/functions) ·
  [Views](https://help.obsidian.md/bases/views) ·
  [Formulas](https://help.obsidian.md/formulas)
