<!-- daniel-powers · reference for the `sql` skill · 2026-05-17 -->

# Templates — SQL knowledge-loop artifacts

Concrete skeletons for the three artifacts in [SKILL.md](../SKILL.md) §E. Copy
into a project and fill in its specifics. Create lazily — only when there is
something real to record, never as empty scaffolding.

## `docs/data-dictionary.md`

The reference a query author reads *before* querying. One section per table; the
gotchas live beside the table they concern.

```markdown
# <Project> Data Dictionary

> What data this project queries, and how. Read before writing any query.
last_reviewed: YYYY-MM-DD

## Data sources

| Dataset | Granularity | Engine | Use case |
|---|---|---|---|
| `…` | one row per … | Postgres / Databricks / … | … |

## <table name>

- **Engine / location:** …
- **Granularity:** one row per …
- **Row count:** ~N  (as of YYYY-MM-DD)
- **Key columns:** …
- **Indexed / partition columns:** …   ← filter on these first
- **Gotchas / anti-patterns:** e.g. `name` is unindexed — never `LIKE` on it;
  `payload` is large JSON — never `SELECT *`.
```

The `last_reviewed:` field is read by the `doc-staleness` hook — keep it current
so the hook can flag the dictionary when it drifts.

## `sql/<query-name>.sql` — a catalog entry

Every vetted query is a runnable file, not prose. It opens with this header:

```sql
-- What:     <the question this query answers, in one line>
-- Verified: YYYY-MM-DD against <engine / database>
-- Tables:   <comma-separated list>
-- Returns:  ~<order of magnitude> rows
```

## `sql/README.md` — the catalog index

One line per saved query, so you know what to reach for without opening each file.

```markdown
# Query catalog

One line per query. Keep current — this is "what do I reach for".

- `bookings_by_month.sql` — monthly booking counts per client. (verified 2026-05-01)
- `…`
```
