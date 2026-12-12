# CLAUDE.md template

Use this as a starting point, then adapt it to the repo. Do not duplicate global standards.

```md
# {Project name}

{One-sentence project description.}

## Standards Anchor

- Standards: `{link to your project's coding standards, or "none"}`
- Tier: `{scratch|internal-tool|production|library}`
- Workload: `{typescript-app|go-service|python-existing|mixed}`  ← default: typescript-app
- Backend: `{Node + Hono + Zod (default)|Go service|none|...}`
- Frontend: `{none|Vite + React + TypeScript + Tailwind|...}`
- Database: `{none|SQLite|Postgres|...}`
- Hosting: `{local|VPS + Docker|managed PaaS|...}`
- Auth: `{none|SSO|Google OAuth|...}`
- Lint/format: `{Biome (default)|ESLint+Prettier|ruff (python)|gofmt+staticcheck (go)}`
- Testing: `{Vitest+Playwright (default)|pytest|go test}`
- Tracker: `{local (issues -> docs/issues/, PRDs -> docs/prd/ — default for single-user & local-spec repos)|github (GitHub Issues)}`
- Decisions: records decision grounds per the `decision-grounds` skill; `DECISIONS.md` is the standing register, unverified-first.
- Overrides: `{none|...}`

## Repo map

Where things live — agents read this first to navigate. Update it when a new top-level dir or doc type appears. **Lazy:** a path here may not exist yet — it is the home for that artifact when first created (`to-issues` / `to-prd` / `architect` make their dirs on first write).

- `src/` — app code · `tests/` — tests
- `SPEC.md` — scope & north stars · `CONTEXT.md` — domain glossary · `CHANGELOG.md` — shipped log
- `DECISIONS.md` — decision register · `docs/adr/` — one decision each (`NNNN-slug.md`)
- `docs/issues/` — issue specs · `docs/prd/` — PRDs  (local tracker; omit if `Tracker: github`)
- `docs/plans/` — architect plans (any tracker) · `docs/runbooks/` — ops notes (only if hosted)
- `{repo-specific dirs — add as they appear}`

## Practice routing

- **TypeScript is the default** for new app code, services, APIs, dashboards, internal tools — follow `typescript-default` (pnpm with a 7-day release-age gate, Node, Vite + React + Tailwind, Hono, Zod, Biome, Vitest + Playwright).
- Go (`go-services`) is reserved for throughput / concurrency / low-latency services where TS hits the ceiling.
- Existing Python code gets fixes and maintenance with `python-automation`; new work goes in a new TypeScript repo unless the user chooses otherwise.
- Frontend work is visually verified in a browser; do not add a second stack by accident.
- SQL / data work is read-only by default, parameterised, and verified before claims.
- At `internal-tool` tier and above, use test-first development for non-trivial behavior changes unless explicitly waived.

## Project rules

- Source of truth for domain language: `CONTEXT.md`
- Source of truth for project scope: `SPEC.md`
- Append shipped changes to `CHANGELOG.md`
- Record only ADRs that pass the three-criteria gate
- Keep the Repo map current — when a new top-level dir or doc type appears, add it
- Put repo-specific "never break X" rules below as they are discovered
```
