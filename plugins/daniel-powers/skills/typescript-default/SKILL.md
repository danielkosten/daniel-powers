---
name: typescript-default
description: TypeScript-first default stack for app code, services, dashboards and APIs - pnpm with a release-age safety gate, Node runtime, Vite + React + Tailwind frontend, Hono backend, Zod validation, Biome lint and format, Vitest + Playwright testing. Use when writing webapps, dashboards, CRUD APIs, internal tools, typed integration layers, or any new TS/JS project.
---

# TypeScript Default: craft and operations practice

This is the default stack for app code, services, CRUD APIs, dashboards, and any
new project unless there is a specific reason otherwise. Go
([go-services](../go-services/SKILL.md)) is reserved for throughput,
concurrency or low-latency work. Python
([python-automation](../python-automation/SKILL.md)) is for existing Python
repos; a new standalone project is TypeScript.

This skill defines when to do what, how to structure code, and what to verify.
It does not override a stack the project has already chosen: read the project's
`CLAUDE.md` first, and follow it on any conflict.

## The default stack

| Layer | Choice | Notes |
|---|---|---|
| Package manager + scripts | **pnpm** | install, workspaces, release-age gate (below) |
| Production runtime | **Node** | mature, predictable, all the ecosystem |
| Frontend build / dev | **Vite** | fast HMR, builds optimised assets |
| UI library | **React** + TypeScript (`.tsx`) | `.ts` for non-UI, `.tsx` for components |
| Styling | **Tailwind** | utility-first; plain CSS for global resets |
| Backend framework | **Hono** | small, typed, runtime-portable (Node, Workers, Deno) |
| Validation | **Zod** | mandatory at every external boundary |
| Lint + format | **Biome** | one tool. No ESLint, no Prettier |
| Unit tests | **Vitest** | shares Vite foundations |
| E2E tests | **Playwright** | also use for scraping |
| Database (local / small) | **SQLite** | via Drizzle or Kysely |
| Database (scaled / shared) | **Postgres** | same query builder, swap the driver |
| Routing (frontend) | **React Router** | only if multi-page |
| HTTP client | **native `fetch`** | wrap if it grows; TanStack Query when data-heavy |
| Env management | **`.env`** + Zod-validated env schema | never read `process.env` raw past the boundary |

**Release-age gate.** Have pnpm refuse packages published in the last seven days,
so a freshly hijacked release cannot land on your machine: set
`minimumReleaseAge: 10080` (minutes) in `pnpm-workspace.yaml`.

### Why one choice per layer

Mixing tools from the same layer (ESLint and Biome, Hono and Fastify, two ORMs)
is the number one source of project-config rot. Pick the default and deviate only
with a recorded decision.

## Quality bar

- `tsconfig.json` has `"strict": true`, `"noUncheckedIndexedAccess": true` and
  `"exactOptionalPropertyTypes": true`.
- Biome check clean (`pnpm biome check .`).
- No `any` past any boundary. Use `unknown` and narrow with Zod.
- A Zod schema for every external input: HTTP body, query, env vars, third-party
  responses, form data.
- Vitest passes (`pnpm test`).
- Playwright passes for critical user paths on anything beyond a throwaway
  prototype.

## Zod at every boundary

Types do not check runtime data. Every external boundary gets a Zod schema in
`schemas/`, with the type derived by `z.infer`. The same schema serves HTTP
validation, DB row parsing and form validation. One source of truth.

## One runtime: Node only

Node runs everything: dev server, scripts, tests, production. No second runtime
to manage. To run an ad-hoc `.ts` file outside Vite or Vitest, use `tsx` as a
dev dependency:

```sh
pnpm add -D tsx
pnpm tsx script.ts
```

- Stick to web standards (`fetch`, `URL`, `Request`, `Response`,
  `crypto.subtle`). It keeps app code framework-portable.
- Mount Hono (it abstracts the server). Do not hard-couple handlers to any
  runtime.
- CI installs via pnpm and runs Vitest and Playwright on Node, the same as dev.

## Project layout

```
src/
  routes/          <- Hono HTTP handlers
  services/        <- business logic (pure where possible)
  db/              <- Drizzle / Kysely schema + queries
  schemas/         <- Zod schemas (shared with frontend if monorepo)
  runtime/         <- runtime adapters (rarely needed; Node-only by default)
  lib/             <- cross-cutting utilities
test/              <- Vitest unit, Playwright e2e
.env.example       <- committed; never the real .env
biome.json
vite.config.ts
tsconfig.json
```

For a monorepo: pnpm workspaces with `apps/web`, `apps/api` and `packages/shared`.

## CRUD patterns

- One Zod schema per resource. Derive types via `z.infer`. Reuse it for HTTP
  validation, DB shape and form validation.
- Keep route handlers thin: validate input, call a service function, return typed
  JSON.
- Paginate by cursor (preferred). Default to a sensible `limit` cap.
- Errors: throw typed errors at the service layer, map them to HTTP at the route
  layer. No raw `Error` reaching clients.

## SQL stays in SQL

- Most retrieval lives in SQL, not in app code. Filter, join, aggregate and
  window in the database (see [sql](../sql/SKILL.md)).
- Pre-aggregate, paginate, return only what the UI needs.
- The browser never receives raw 10k-row dumps. That is the "TypeScript is slow"
  complaint in disguise.

## Resilient automation patterns

- **Retries:** exponential backoff with jitter on transient failures only. Never
  retry 4xx (except 408 and 429). Cap attempts.
- **Batching:** chunk external API calls. Limit concurrency with `p-limit`.
- **Timeouts:** every fetch gets `AbortSignal.timeout(ms)`. No unbounded waits.
- **Idempotency:** jobs that may re-run carry an idempotency key. DB writes use
  `ON CONFLICT`.

## Env handling

Never read `process.env.FOO` raw past the boundary. One env schema:

```ts
// src/env.ts
import { z } from 'zod';
const Env = z.object({
  DATABASE_URL: z.string().url(),
  PORT: z.coerce.number().default(3000),
  NODE_ENV: z.enum(['development', 'test', 'production']),
});
export const env = Env.parse(process.env);
```

Commit `.env.example` with placeholders. Never commit a real `.env`.

## When TypeScript is not the right call

- **High-throughput, concurrent or low-latency services** where Node's event loop
  hits its ceiling: [go-services](../go-services/SKILL.md).
- **A 30-line shell-style script:** bash.
- **A change to an existing Python repo:** stay in Python
  ([python-automation](../python-automation/SKILL.md)).

For everything else (webapp, dashboard, API, CRUD, internal tool) TypeScript is
the default.

## Anti-patterns

- **Mixing tools in one layer:** ESLint and Biome, Hono and Fastify, two ORMs,
  two package managers, two runtimes. Pick one per layer.
- **`any` past the API boundary.** Zod or it does not ship.
- **Heavyweight ORMs for simple CRUD.** Drizzle or Kysely plus a Zod schema is
  shorter, faster and clearer.
- **Business logic in DB stored procedures** when the team works in TypeScript.
  The DB does set-based retrieval; TypeScript does orchestration.
- **Shipping raw datasets to the browser.** Pre-aggregate, paginate.
- **Hard-coupling app code to one runtime's APIs** (such as `Bun.serve` or
  `Deno.serve`). Mount Hono; keep handlers runtime-agnostic.

## Verify before shipping

- `pnpm tsc --noEmit` clean.
- `pnpm biome check .` clean.
- Vitest passes on Node.
- Playwright passes for critical paths.
- Every external boundary has a Zod schema.
- `.env.example` matches the real env schema.
- No `console.log` debugging; structured logging only (`pino` or stdlib).

## Enforced module depth: opt-in, per repo

A multi-package TypeScript repo that wants module depth enforced rather than
reviewed can wire `dependency-cruiser` so package subfolders are reachable only
through their entry points. That turns the deep-module rule
([clean-codebase](../clean-codebase/SKILL.md)) into a failing check instead of a
review note.
