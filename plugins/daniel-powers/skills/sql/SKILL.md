---
name: sql
description: Database-querying practice - anchor to the project's data dictionary, explore unknown schemas before querying, write narrow-first queries, verify with EXPLAIN, and capture learnings into project docs. Use when writing SQL, querying any database, investigating a slow query, or building a data report.
---

# SQL: database-querying practice

Procedural knowledge for querying any database well. This skill does not
re-decide the stack or restate security rules; it is the how-to within those
decisions.

Work the six steps in order: **A-C** prepare, **D** is the query, **E-F** close
the loop.

## A. Anchor first

- Read the project's `CLAUDE.md` for its rigor level, database engine and any
  overrides. The rigor level sets how much care; the engine sets the cost model.
- Read the project's `docs/data-dictionary.md` (a file in the user's own
  project, by convention) and any schema docs before touching the database. If
  they answer the question, you may not need to explore at all.
- If this skill conflicts with the project's stated rules, surface it and ask.
  Never silently pick a side.

## B. Know your engine

Two families, opposite cost models. Get this wrong and the query is slow:

| Family | Examples | Speed comes from | Filter strategy |
|---|---|---|---|
| **OLTP row-store** | Postgres, MySQL, SQLite | **indexes** | narrow on an indexed column first |
| **Columnar warehouse** | BigQuery, Databricks, Snowflake, Athena | **partition pruning**, fewer columns scanned | filter the partition column; select only needed columns |

A join of two large tables that then aggregates belongs on the warehouse, never
on an OLTP replica. Queries are read-only by default, and parameterised: never
build SQL by string concatenation.

## C. Explore before querying, when the table is unknown

Skip only if the data dictionary already answers it. For an unknown table:

1. **Structure.** `DESCRIBE <table>` or `SHOW COLUMNS`.
2. **Indexes and partitions.** `SHOW INDEX FROM <table>` (OLTP);
   `DESCRIBE TABLE EXTENDED` or partition metadata (warehouse). This step decides
   the whole query: it names the column to filter on.
3. **Shape.** Sample with explicit columns and `LIMIT 10`. Never `SELECT *` on a
   first look; JSON and blob columns bloat the result.

Write the real query only once you know the indexed or partition columns.

## D. Efficient query craft

- **Narrow first, then join, then aggregate.** Filter the most selective indexed
  (or partition) column before any join.
- **`LIMIT` every exploration query.** Default `LIMIT 10` on anything unfamiliar.
- **`EXPLAIN` before any heavy query.** It is free. Read it for full scans and
  million-row estimates; those are the lines to fix.
- **No `SELECT *` on tables with JSON or blob columns.** List columns explicitly.
- **Aggregate in SQL, not in the application.** `COUNT`, `SUM` and `GROUP BY`
  server-side. Never stream rows out just to count them.
- **Never wrap an indexed column in a function** in the `WHERE`. It disables the
  index.
- **`EXISTS` over `IN (subquery)`** for membership against a large set.
- A dropped connection or timeout is almost always a bad query shape, not a
  flaky server. Rewrite the `WHERE`; do not retry harder. (Retry and batching
  belong to the program: see [python-automation](../python-automation/SKILL.md).)

## E. The knowledge loop: capture what you learn

A query is only efficient the second time if the first time is written down.
After a query proves out:

- **Vetted query goes in the catalog.** Save it as a runnable file in `sql/` with
  a header (what it answers, verified-on date, tables and engine, rough row
  count). Add one line to `sql/README.md`.
- **A schema learning or anti-pattern goes in the data dictionary.** Write it
  beside the table it concerns in `docs/data-dictionary.md`, for example
  "`item_details`: 2.2M rows, `name` unindexed, never `LIKE` on it". Keeping the
  warning next to the table is deliberate.
- If the project has no data dictionary or `sql/` catalog and you learned
  something worth keeping, create them. If it has them, keep them current. That
  is the loop. Skeletons: [references/templates.md](references/templates.md).

## F. Verify

- `EXPLAIN` the final plan and confirm the index or partition is actually used.
- Sanity-check the row count and a few values against expectation. A wrong join
  silently returns wrong numbers, not an error.
- Time the query. If it is slow, fix the shape; do not accept it. If `EXPLAIN`
  shows a full scan or the numbers look wrong, return to step D (or C if the
  index or partition column was a guess), then verify again.
- A result you cannot sanity-check is not done.

## References

- [python-automation](../python-automation/SKILL.md): the program around the
  query (connections, batching, retries, scheduled runs).
- [clean-codebase](../clean-codebase/SKILL.md): file size, naming, deep modules.
- [query-efficiency](../query-efficiency/SKILL.md): warehouse cost rules
  (statement count, partition pruning) for scheduled or heavy queries.
