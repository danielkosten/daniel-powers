---
name: project-setup
description: "Scaffold the local project contract for a real repo: choose the rigor tier and workload profile, write a Standards Anchor in CLAUDE.md, and create the minimal docs that keep future sessions aligned. Use after shape when a new project becomes real, when starting in a repo with no CLAUDE.md / CONTEXT.md, or when you ask to set up, scaffold, or standardise a project. Skip for true scratch one-offs."
---

# Project Setup

This is a **one-time setup gate**, not a station every feature passes through.
Use it after `shape` only when a new repo becomes real or an existing real-work
repo lacks the local contract future sessions need.

## 1. Decide whether setup is warranted

Do not scaffold a true one-off.

- **Scratch** — one file, throwaway, touched once: skip setup.
- **Real project** — lives beyond one session, is deployed, is shared, or will be touched repeatedly: set it up.

A recurring automation on a VPS is **not** scratch just because it is small. If it runs again tomorrow, your future self needs the contract.

## 2. Inspect first

Read before writing:

- existing `CLAUDE.md` / `AGENTS.md`
- `README.md`, `SPEC.md`, `CONTEXT.md`, `docs/adr/`
- `pyproject.toml`, `package.json`, `Dockerfile`, existing app structure
- the project's coding standards (its `CLAUDE.md` Standards Anchor or equivalent)
- any shaped issue / PRD direction from the current conversation

If the repo already has a clear contract, update it; do not append a duplicate scaffold.

## 3. Classify the repo once

Choose and record:

- **Tier** — `scratch`, `internal-tool`, `production`, or `library`
- **Workload** — `python-automation`, `backend-api`, `frontend`, or `mixed-product`
- **Profile** — backend, frontend, DB, hosting, auth, and explicit overrides

Use sensible defaults for the chosen tier. Deviations belong in `Overrides`, never as silent drift.

## 4. Scaffold the minimum useful contract

For a real project, create or update:

- `CLAUDE.md` from [claude-template.md](./references/claude-template.md)
- `SPEC.md`
- `CONTEXT.md`
- `CHANGELOG.md`
- `docs/adr/` — the ADR ledger directory; decisions land here as `NNNN-slug.md`

This is the SPEC §9 doc skeleton — no more, no less. `tasks/` and a separate
`docs/architecture.md` are deliberately not scaffolded: surgical work is tracked
as issues, larger work as PRDs, and the system's shape lives in `CONTEXT.md` +
`SPEC.md` (audit U9).

Keep the docs thin. Shared standards live wherever the project keeps them; the project gets only its local choices and repo-specific truths.

## 5. Encode practice routing locally

The project contract must make the default behavior explicit:

- Python automation / backend work follows the Python standard.
- Frontend work follows the project's chosen frontend stack; every UI change is
  visually verified in a browser. Do not improvise a second stack.
- SQL work is read-only by default, parameterised, and sanity-checked before claims.
- At `internal-tool` tier and above, non-trivial behavior changes are test-first unless explicitly waived.

This is deliberate: some practices are too important to rely on the user remembering to name the skill.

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
