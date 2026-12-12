---
name: go-services
description: Go practice for throughput-heavy, concurrent or low-latency services - backend services where TypeScript hits runtime limits or the pipeline itself is the product. Use when writing Go services, high-throughput ingest, streaming, concurrent workers, or any pipeline where runtime performance is the bottleneck.
---

# Go Services: craft and operations practice

Procedural knowledge for Go work. Reserved for the cases where TypeScript runs
out of room: high-throughput ingest, concurrent workers, streaming, low-latency
services, or pipelines where the pipeline itself is the product. For everyday app
code, CRUD, dashboards, scraping, LLM glue and data transforms, use
[typescript-default](../typescript-default/SKILL.md). Python is for extending
existing Python repos ([python-automation](../python-automation/SKILL.md)).

This skill defines when to do what, how to structure code, and what to verify.
It does not override a stack the project has already chosen: read the project's
`CLAUDE.md` first, and follow it on any conflict. Security rules (no hardcoded
secrets, validated input) apply as in any project.

## When Go is the right call

- Many concurrent jobs, especially I/O-bound: goroutines and channels beat Node's
  event loop and Python's GIL.
- Streaming large files or records: Go's `io.Reader` composition is best-in-class.
- High-throughput HTTP or gRPC services where p99 latency matters.
- Long-running workers where memory predictability matters (no GC pause surprises
  like Node under load).
- Operational simplicity: one static binary, no runtime, trivial deploy.

## When Go is not the right call

- Rich product UI iteration: TypeScript.
- Heavy data wrangling or LLM glue: TypeScript (Polars-JS, ollama HTTP, native
  fetch).
- Quick scripts (under about 200 lines): bash.
- Complex domain modeling with deep generic types: TypeScript is more expressive.

## Stack default

- **HTTP:** stdlib `net/http` for simple services; Chi or Echo when you want
  lightweight routing without taking a framework.
- **Database:** `database/sql` with the pgx driver for Postgres. **sqlc**
  generates typed query code from SQL files (Go's equivalent of Drizzle or
  Kysely): keep SQL in `.sql` files, get typed Go.
- **Logging:** `log/slog` (stdlib structured logging, Go 1.21+).
- **Config:** env vars via `os.Getenv` plus a small `config.Load()` function with
  validation. No heavyweight config libraries.
- **Testing:** stdlib `testing`. `testify/assert` only if you genuinely need it.
- **Errors:** wrap with `fmt.Errorf("...: %w", err)`, check with `errors.Is` and
  `errors.As`. No `panic` in service code.

## Project layout

Standard Go layout:

```
cmd/
  <service-name>/main.go   <- entry point, wiring only
internal/                  <- private packages (not importable externally)
  api/                     <- HTTP handlers
  service/                 <- business logic
  store/                   <- DB access
  queue/                   <- worker / scheduler glue
pkg/                       <- public packages (only if this repo exports a library)
sql/                       <- .sql files for sqlc
go.mod
```

Keep `cmd/<service>/main.go` thin: wiring, config load, start. Logic lives in
`internal/`.

## Concurrency patterns

- Use **`context.Context`** everywhere. It is the first parameter of every
  function that does I/O. Pass it down. Cancel on shutdown.
- **Channels for orchestration, not data.** Do not pass huge structs through
  channels; pass IDs or pointers.
- **Worker pool:** `errgroup.Group` with a buffered semaphore for the concurrency
  limit. Do not goroutine-spam.
- **Graceful shutdown:** trap `SIGTERM`, cancel the root context, wait for
  in-flight work, then exit.
- **Never** start a goroutine without a clear lifecycle. Every `go` statement has
  a way to be observed and stopped.

## Resilient patterns

- **Retries:** exponential backoff with jitter, capped attempts, context-aware.
  `cenkalti/backoff` if you want a library; a 20-line loop is also fine.
- **Timeouts:** every HTTP client gets a `Timeout`. Every request carries a
  context with a deadline.
- **Circuit breaker** for downstream services that fail in bursts: `sony/gobreaker`
  or roll your own. Do not add one until you have a real outage to point at.
- **Idempotency:** writes that may retry use unique idempotency keys, and DB
  upserts use `ON CONFLICT`.

## Quality bar

- `go vet ./...` clean.
- `staticcheck ./...` clean (install with
  `go install honnef.co/go/tools/cmd/staticcheck@latest`).
- `gofmt -s -d .` prints nothing.
- Test coverage on `internal/service/` and `internal/store/`; handlers can be
  lighter.
- Race detector in CI: `go test -race ./...`.

## Deployment

- One static binary. `CGO_ENABLED=0 go build -ldflags="-s -w"` for tiny stripped
  binaries.
- Distroless or `scratch` base image. Multi-stage Dockerfile.
- Health endpoint at `/healthz`, readiness at `/readyz`. Both stdlib.
- Structured JSON logs to stdout, scraped by whatever runs the service.

## Anti-patterns

- **Generics for everything.** Go 1.18+ has them; use them where they prevent
  real duplication, not as a habit.
- **Reaching for a framework by reflex.** Gin and Fiber are fine but rarely
  needed: stdlib plus Chi covers 90% of services.

## Verify before shipping

- Every line of the quality bar above is clean.
- Graceful shutdown handles SIGTERM in under 10 seconds.
- p99 latency is under target on a representative load test.
- No goroutine leaks (check `runtime.NumGoroutine()` before and after a load
  cycle).
