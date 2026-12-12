---
name: query-efficiency
description: Applies five checks to any query being written or reviewed (SQL, warehouse, API, dataframe, log scan) so it scans only what it needs - narrow before join, prune on the real partition or index column, do not rescan history, aggregate at the source, measure the plan. Also covers write cost on pay-per-statement warehouses and text-to-SQL traps. Use before shipping or reviewing a query, or any job that reads or writes data at volume.
---

# Query Efficiency: always get the same result the cheapest way

Applies to every query in every project: SQL, warehouse, API, dataframe, log
scan. Before running or shipping a query, ask: is there a simpler or cheaper way
to get the same result? When a project has its own narrow-first querying doc,
follow it; when it does not, this is the floor.

## The directive

A query is not done when it returns the right rows. It is done when it returns
the right rows **without touching data it did not need**. Same result and least
data scanned wins. A query whose scan you cannot explain is not finished.

## The five checks: run them before shipping any query

1. **Narrow first, then join, then aggregate.** Filter on the most selective
   indexed or partitioned column before any join. Never join two big tables
   without a bound on at least one side.

2. **Prune on the partition or index column, not a proxy.** A
   `timestamp >= now - 2 hours` filter does not prune a table partitioned by
   `year/month/day`; it reads every partition, then filters. Derive the real
   partition predicate (`year=Y AND month=M AND day=D`) from your time window. A
   function wrapped around an indexed or partition column
   (`DATE_FORMAT(created_at,'%Y-%m') = ...`, `to_date(sent_at) = ...`,
   `BIN_TO_UUID(id) = ...`) disables the index or pruning. Rewrite to a sargable
   form: `created_at >= X AND created_at < Y`, `yearmonth = 202601`,
   `id = UNHEX(...)`.

3. **Do not rescan what you already scanned.** If a run recomputes a result that
   cannot have changed since the last run (a past day's events, a finalized
   funnel, a closed month), cache or materialize it and only compute the new or
   mutable slice. Split immutable-heavy work (cache once) from mutable-cheap
   work (re-check each run). A "cumulative since launch" view does not require
   rescanning history every run; it requires an incremental append. A growing
   window scanned on every run is the number one cost smell.

   **Incremental-cache watermark rules.** The watermark or checkpoint advances
   only for buckets the run queried and whose fetch verifiably succeeded. The
   current, open bucket stays re-scannable until a later run's window strictly
   moves past it. On any fetch failure, leave cache and checkpoint untouched and
   fail loudly; never cache a failed result, or one that is empty because of an
   error, as finalized. Test with two runs inside the same bucket, and with the
   fake database raising.

4. **Aggregate at the source, not in the client.** `COUNT`, `SUM` and `GROUP BY`
   server-side; `ORDER BY ... LIMIT N` for top-N. Never stream rows just to count
   or sum them. Collapse N per-entity queries (an N+1 fan-out) into one grouped
   query and slice client-side.

5. **Measure the shape before trusting it.** Run `EXPLAIN` (or the engine's
   plan or dry-run) before anything heavy, and look for full scans (`type=ALL`,
   no partition pruning) and million-row estimates. For recurring jobs, capture
   bytes or partitions scanned before and after a change: "faster" is a claim;
   the byte delta is the proof. Running far more often than the data refreshes
   is waste: do not refresh six times a day over data that syncs once a day.

## The smell test

- Connection drops or timeouts mid-query are almost always a bad query shape,
  not a flaky server. Rewrite the `WHERE`; never "retry harder" or "bigger
  machine".
- The same query with the same inputs, run on a schedule, scanning a growing
  amount: you are rescanning history. Cache it.
- A filter that looks selective but the scan is still huge: the filter column
  is not the partition or index key. Prune on the real one.

## Writes on a pay-per-statement warehouse (for example Databricks serverless SQL)

Such warehouses bill the time the warehouse is awake, and every statement,
however small, keeps it awake and adds overhead. There is no "this will cost $X"
preview. The number of statements is the best early warning; the invoice itself
is warehouse time (billing usage tables). Rule of thumb: a run sends a handful of
statements, never one per record.

Why: one outreach job sent hundreds of thousands of statements in three weeks
(many small `INSERT ... VALUES`, thousands of `DROP` and `CREATE`, thousands of
`MERGE` and `COUNT(*)`) and made up most of the warehouse bill.

- **One load, one MERGE, per table, per run.** Collect every row the run
  produced, then write once. Never merge per contact, per campaign or per batch
  of 25. Thousands of contacts are one write, not thousands.
- **Bulk-load, do not stream literals.** Rows serialised into `INSERT ... VALUES`
  chunks is the most expensive shape there is. Use one large insert, or stage a
  Parquet or CSV file and run one `COPY INTO`.
- **Temp views, not scratch tables.** A staging step that is only a transform is
  `CREATE OR REPLACE TEMPORARY VIEW`: no create, no drop, no storage. A real
  staging table is created once and reused, never created and dropped every call.
- **Append, do not rebuild.** Never `DROP` or `CREATE OR REPLACE` a whole table
  to add new rows. `INSERT` or `MERGE` the new slice.
- **Validate once at the end.** One `COUNT(*)` after the final write, never one
  inside the loop.
- **Frequency is a cost lever.** A timer every 15 minutes is 96 runs a day. Run
  as often as someone actually reads the result; skip the write when there is
  nothing new.
- **Guard against runaways.** Set a statement timeout, and cap statements per
  run so a loop that misbehaves stops instead of billing all day.
- **Deduplicate the batch before merging.** One row per key, latest version wins
  (`QUALIFY ROW_NUMBER() OVER (PARTITION BY key ORDER BY updated DESC) = 1`).
- **Insert-only data is `INSERT`, not `MERGE`.** Do not pay for matching you do
  not need.
- **Large tables: update only rows that changed.** `WHEN MATCHED AND NOT
  (t.col <=> s.col)` (or compare one content hash), and bound the target with
  known dates or keys in the `ON` clause. Skip it on small tables, where it
  saves nothing.
- **Move the "last synced" marker only after the write succeeds**, and re-read a
  small overlap window so late-arriving rows are not lost.
- **Retry one batch, never the whole loop**, and check whether the timed-out
  statement actually finished before resubmitting it. A client timeout does not
  always stop the statement: set a statement timeout on the session, or cancel
  it by id (a web API keeps running after its wait timeout unless told to cancel).
- **One run at a time per job.** A systemd oneshot already refuses to start
  twice; a Databricks job needs `max_concurrent_runs = 1`.
- **Log per run:** rows in, rows after dedup, inserted, updated, statement count,
  retries, runtime. Alert on statement count (for example over about 100), not
  only on cost.
- **No `OPTIMIZE` after every write.** Maintenance is compute too.
- **Red flag in review:** any `execute_sql` or `cursor.execute` inside a `for`
  loop against such a warehouse. Hoist it out.

## Reads an agent writes (text-to-SQL traps)

- **`LIMIT` is an output control, not a compute control.** `GROUP BY ... LIMIT 10`
  still scans and aggregates the whole table. Bound the scan with a filter.
- **`DISTINCT` hiding duplicates means the join is wrong.** Fix the join key, or
  use `EXISTS` when you only need "has a related row".
- **Two one-to-many joins before aggregating double-count.** Aggregate each
  many-side in its own CTE, then join the totals.
- **At most one repair.** If a query fails or returns empty, fix it once, then
  stop and report. Never loop generate, run, error, run.
- **No `SELECT *` on big tables, no unbounded scan of an event table.** Name the
  columns; require a date or key filter.
- **Use the curated view when one exists** (for example a reporting view of
  orders), never re-derive a metric from raw tables.
