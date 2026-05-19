---
name: sql
description: Database-querying practice — anchor to the project's data dictionary, explore an unknown schema before querying, write narrow-first efficient queries, verify with EXPLAIN, and capture every vetted query and schema learning back into the project's docs. Use when writing SQL, querying any database or data warehouse (Postgres, MySQL, SQLite, BigQuery, Databricks, Snowflake, Athena), exploring an unknown schema, investigating a slow or dropped query, or building a data report.
---

<!-- daniel-powers · practice skill · SPEC §4 practices-as-skills, §10 step 2 · 2026-05-17 -->

# SQL — database-querying practice

Procedural knowledge for querying any database well. This skill does **not**
re-decide the stack (that is `standards/stack.md`) or restate security rules
(`security.md`) — it is the *how-to* within those decisions.

Work the six steps in order: **A–C** prepare, **D** is the query, **E–F** close
the loop.

## A · Anchor first

- Read the project's **Standards Anchor** in `CLAUDE.md` — rigor tier, DB engine,
  overrides (ADR 0002). The tier sets how much rigor; the engine sets the cost model.
- Read the project's `docs/data-dictionary.md` and any schema docs **before
  touching the database**. If they answer the question, you may not need to
  explore at all.
- Skill conflicts with the Anchor → surface it and ask. Never silently pick a side.

## B · Know your engine

Two families, opposite cost models — get this wrong and the query is slow:

| Family | Examples | Speed comes from | Filter strategy |
|---|---|---|---|
| **OLTP row-store** | Postgres, MySQL, SQLite | **indexes** | narrow on an indexed column first |
| **Columnar warehouse** | BigQuery, Databricks, Snowflake, Athena | **partition pruning**, fewer columns scanned | filter the partition column; select only needed columns |

A join of two large tables that then aggregates belongs on the **warehouse**,
never on an OLTP replica. Queries are **read-only by default** — `security.md`
owns that rule and parameterised queries; this skill assumes them.

## C · Explore before querying — when the table is unknown

Skip only if the data dictionary already answers it. For an unknown table:

1. **Structure** — `DESCRIBE <table>` / `SHOW COLUMNS`.
2. **Indexes / partitions** — `SHOW INDEX FROM <table>` (OLTP) ·
   `DESCRIBE TABLE EXTENDED` or partition metadata (warehouse). *This is the step
   that decides the whole query* — it names the column to filter on.
3. **Shape** — sample with explicit columns + `LIMIT 10`. Never `SELECT *` on a
   first look; JSON/blob columns bloat the result.

Write the real query only once you know the indexed / partition columns.

## D · Efficient query craft

- **Narrow first, then join, then aggregate.** Filter the most selective indexed
  (or partition) column *before* any join.
- **`LIMIT` every exploration query** — default `LIMIT 10` on anything unfamiliar.
- **`EXPLAIN` before any heavy query.** Free. Read it for full scans and
  million-row estimates — those are the lines to fix.
- **No `SELECT *` on tables with JSON/blob columns** — list columns explicitly.
- **Aggregate in SQL, not in the application** — `COUNT`/`SUM`/`GROUP BY`
  server-side. Never stream rows out just to count them.
- **Never wrap an indexed column in a function** in the `WHERE` — it disables
  the index.
- **`EXISTS` over `IN (subquery)`** for membership against a large set.
- A dropped connection or timeout is almost always a **bad query shape**, not a
  flaky server — rewrite the `WHERE`, do not retry harder. (Retry and batching
  belong to the *program* → `python-automation`.)

## E · The knowledge loop — capture what you learn

A query is only efficient the *second* time if the first time is written down.
After a query proves out:

- **Vetted query → the catalog.** Save it as a runnable file in `sql/` with a
  header (what it answers · verified-on · tables/engine · rough row count). Add
  one line to `sql/README.md`.
- **Schema learning or anti-pattern → the data dictionary.** Write it *beside the
  table it concerns* in `docs/data-dictionary.md` — e.g. "`item_details`: 2.2M
  rows, `name` unindexed → never `LIKE` on it". Co-locating the warning with the
  table is deliberate (locality — `coding-standards.md`).
- Project has no data dictionary or `sql/` catalog and you learned something
  worth keeping → **create them**. It has them → **keep them current.** That is
  the loop. Skeletons: [references/templates.md](references/templates.md).

## F · Verify

- `EXPLAIN` the final plan — confirm the index / partition is actually used.
- Sanity-check the row count and a few values against expectation — a wrong join
  silently returns *wrong numbers*, not an error.
- Time the query; if it is slow, fix the shape — do not accept it.
- The Iron Law: a result you cannot sanity-check is not done.

## References — consult, do not restate

- `security.md` — read-only default, parameterised queries, no PII in logs.
- `python-automation` — the *program* around the query: connections, batching,
  retries, scheduled runs.
- `clean-codebase` — file size, naming, deep modules (stack-independent).
- `standards/stack.md` — the `db-access` blessed pattern (SQLAlchemy + Alembic)
  and the SQLite ↔ Postgres knob.
