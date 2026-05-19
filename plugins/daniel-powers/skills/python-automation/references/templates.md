
# Templates — Python knowledge-loop artifacts

Concrete skeletons for the artifacts in [SKILL.md](../SKILL.md) §E.

## Provenance Header

Every script in `scripts/` or `src/` should start with this header to ensure
traceability.

```python
"""
<Script Name> — <One-sentence description of what it does>.

Birthed by: <Link to SPEC section, ADR, or task description>
Why:        <Brief explanation of the need it fills>
Created:    YYYY-MM-DD
Status:     <Draft | Live | Archived>
"""
```

## `docs/lessons.md`

A central place to record project-specific operational learnings.

```markdown
# Operational Lessons

> Captured gotchas, rate limits, and failure modes discovered during automation.
last_reviewed: YYYY-MM-DD

## <Target / Service Name>

- **Rate limits:** e.g. "Site X blocks after 50 requests/min; use 2s delay."
- **Data quirks:** e.g. "Column Y in the export is sometimes 'NaN' but means 0."
- **Auth quirks:** e.g. "Token expires every 4 hours; refresh logic in `auth.py` handles it."
```

## `scripts/README.md`

The index for the scripts directory.

```markdown
# Scripts Catalog

- `one_off_migration.py` — migrated data from X to Y. (Archived YYYY-MM-DD)
- `daily_scraper.py` — runs at 08:00 via cron; populates table Z.
```
