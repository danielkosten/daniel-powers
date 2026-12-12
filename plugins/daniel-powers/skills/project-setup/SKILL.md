---
name: project-setup
description: "Scaffolds the local project contract for a real repo: chooses the rigor tier and workload profile, and writes a Standards Anchor in CLAUDE.md. Use after shape when a new project becomes real, when starting in a repo with no CLAUDE.md / CONTEXT.md, or when the user asks to set up, scaffold, or standardise a project. Skip for true scratch one-offs."
---

# Project Setup

A **one-time setup gate**, not a station every feature passes through.
Use it after [shape](../shape/SKILL.md) only when a new repo becomes real or an
existing real-work repo lacks the local contract future sessions need.

## 1. Decide whether setup is warranted

Do not scaffold a true one-off.

- **Scratch** — one file, throwaway, touched once: skip setup.
- **Real project** — lives beyond one session, is deployed, is shared, or will be touched repeatedly: set it up.

A recurring automation on a server is **not** scratch because it is small. If it runs again tomorrow, it needs the contract.

## 2. Inspect first

Read before writing:

- existing `CLAUDE.md` / `AGENTS.md`
- `README.md`, `SPEC.md`, `CONTEXT.md`, `docs/adr/`
- `pyproject.toml`, `package.json`, `Dockerfile`, existing app structure
- the project's coding standards (its `CLAUDE.md` Standards Anchor or equivalent)
- any shaped issue / PRD direction from the current conversation

If the repo already has a clear contract, update it; do not append a duplicate scaffold. Do merge in any missing Standards Anchor fields from the template, especially the `Tracker:` line, rather than leaving the file unchanged. A pre-existing `CLAUDE.md` with no `Tracker:` line is the common gap.

## 3. Classify the repo once

Choose and record:

- **Tier** — `scratch`, `internal-tool`, `production`, or `library`
- **Workload** — `typescript-app` (default), `go-service`, `python-existing`, or `mixed`
- **Profile** — backend, frontend, DB, hosting, auth, and explicit overrides

**Default workload** for a new project is `typescript-app`. Choose `go-service` only when the workload is throughput, concurrency or low-latency dominant. An existing Python repo stays `python-existing`: it gets fixes and maintenance ([python-automation](../python-automation/SKILL.md)); new work goes to a new TypeScript repo unless the user chooses otherwise. For a new project reaching for Python's usual jobs: call a local model over its HTTP API from TypeScript, use SQL or a TypeScript dataframe library for tabular data, and use a notebook runtime for ad-hoc analysis.

Use sensible defaults for the chosen tier. Deviations belong in `Overrides`, never as silent drift.

## 4. Scaffold the minimum useful contract

For a real project, create or update:

- `CLAUDE.md` from [claude-template.md](./references/claude-template.md)
- `SPEC.md`
- `CONTEXT.md` — the domain glossary: words only, no decisions
- `CHANGELOG.md`
- `docs/adr/` — the ADR directory; decisions land here as `NNNN-slug.md`
- `DECISIONS.md` — the standing decision-grounds register (the [decision-grounds](../decision-grounds/SKILL.md) skill). Seed it with a header note and three empty status sections, sorted unverified-first: ⚠️ Open assumptions, ❓ Unverifiable, ✅ Verified. It is a generated view (the source of truth is the `Decision Grounds` blocks in artifacts), appended at lock time and swept by [session-cleanup](../session-cleanup/SKILL.md). All sections start empty (`_None open._` / `_None._`).

This is the whole doc skeleton, no more, no less. `tasks/` and a separate
`docs/architecture.md` are deliberately not scaffolded: surgical work is tracked
as issues, larger work as PRDs, and the system's shape lives in `CONTEXT.md` +
`SPEC.md`. The local-tracker dirs (`docs/issues/`, `docs/prd/`, `docs/plans/`)
are **not** pre-seeded either — [to-issues](../to-issues/SKILL.md),
[to-prd](../to-prd/SKILL.md) and [architect](../architect/SKILL.md) create them
lazily on first write, and a GitHub-tracker repo never needs them. Keep the
skeleton thin.

### Workload-specific scaffold

#### `typescript-app` (default) — also scaffold:

- `pnpm-workspace.yaml` from [pnpm-workspace-template.yaml](./references/pnpm-workspace-template.yaml) — the npm supply-chain safety gate (a 7-day minimum release age plus a block on git and tarball transitive deps). **Mandatory** for every new TypeScript project.
- `.gitignore` with at minimum: `node_modules/`, `dist/`, `.env`, `*.log`.
- `.env.example` with placeholder env vars (matches the Zod env schema in `src/env.ts`).
- `biome.json` (minimal — extend later) — Biome is the lint + format default.
- `tsconfig.json` with `strict: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`.

Stack details live in [typescript-default](../typescript-default/SKILL.md).

Verify after scaffold:

- `pnpm config get minimumReleaseAge --location=user` returns `10080` (the machine-wide gate). If missing, run: `pnpm config set minimumReleaseAge 10080 --location=user`.
- The per-project `pnpm-workspace.yaml` is committed.

#### `go-service` — also scaffold:

- `go.mod`, `cmd/<service>/main.go`, `internal/` skeleton — see [go-services](../go-services/SKILL.md).
- `.gitignore` with `bin/`, `*.test`.

Keep the docs thin. Shared standards live wherever the project keeps them; the project gets only its local choices and repo-specific truths.

### Nested `CLAUDE.md` per subfolder

Claude Code auto-loads any `CLAUDE.md` along the path of a file it reads or edits. Root `CLAUDE.md` holds repo-wide rules; nested ones hold **local divergence**.

**Add a nested `CLAUDE.md` when a subfolder:**

- has its own language, conventions, or gotchas the root file can't usefully cover (e.g. `src/scraping/` has different rate-limit + retry rules than the rest of the codebase);
- crosses a real boundary — a separate package in a monorepo, a generated dir, a deployable surface with its own runtime;
- has a recurring trap a later session will fall into without a local note (e.g. "never edit `generated/` by hand — regenerate from `schema.yaml`").

**Don't add one** for "this folder has React components" or "this folder is the API" — that belongs in the root file or `CONTEXT.md`. A nested file with no local divergence is noise.

**Minimum content** (≤30 lines):

```md
# {folder name}

Scope: {one line — what lives here, what doesn't}.

## Local conventions
- {only the rules that differ from root CLAUDE.md}

## Gotchas
- {recurring traps — concrete, not generic}

## See also
- root CLAUDE.md, relevant ADRs by number
```

Link back to the root, don't restate it. If a nested file starts duplicating root rules, delete it.

### Subfolder-doc seeder (size-triggered)

When a subsystem directory crosses **15+ source files**, offer to seed a nested
`CLAUDE.md` and `README.md` there. Hard caps: 40 lines for the `CLAUDE.md`
(the template above, local divergence only), 60 lines for the `README.md` (what
the subsystem does, how to run it, where its entry point is). Never seed
unprompted — ask first, same as any other scaffold step. Never add a
per-subsystem `CHANGELOG.md` — one root changelog only.

## 5. Encode practice routing locally

The project contract must make the default behavior explicit:

- **TypeScript is the default** for new app code, services, APIs, dashboards, and any new project. Follow [typescript-default](../typescript-default/SKILL.md).
- Go ([go-services](../go-services/SKILL.md)) is reserved for throughput, concurrency or low-latency services where TypeScript hits its ceiling.
- Existing Python repos get fixes only, with [python-automation](../python-automation/SKILL.md); new work goes to a new TypeScript repo unless the user chooses otherwise.
- Frontend work follows `typescript-default` (Vite + React + TS + Tailwind); every UI change is visually verified in a browser.
- SQL work is read-only by default, parameterised, and sanity-checked before claims.
- At `internal-tool` tier and above, non-trivial behavior changes are test-first unless explicitly waived.

Encoded in the contract so nobody has to remember to name the skill.

## 6. Verify

Before calling setup done:

- the chosen tier and profile match the actual project;
- the Anchor has no undeclared override;
- all created paths exist;
- links between `CLAUDE.md`, `SPEC.md`, and `CONTEXT.md` resolve;
- the repo now leaves a clear next step in `SPEC.md` or a first tracked issue.

## 7. Hand off

End with:

1. what was scaffolded,
2. the selected project profile,
3. what future work will now do by default,
4. and which shaped artifact comes next — issue or PRD.
