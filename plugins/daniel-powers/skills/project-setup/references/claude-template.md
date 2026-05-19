# CLAUDE.md template

Use this as a starting point, then adapt it to the repo. Do not duplicate global standards.

```md
# {Project name}

{One-sentence project description.}

## Standards Anchor

- Standards: `{link to your project's coding standards, or "none"}`
- Tier: `{scratch|internal-tool|production|library}`
- Workload: `{python-automation|backend-api|frontend|mixed-product}`
- Backend: `{plain uv script|FastAPI|none|...}`
- Frontend: `{none|Vite + React + TypeScript + Tailwind|...}`
- Database: `{none|SQLite|Postgres|...}`
- Hosting: `{local|VPS + Docker|managed PaaS|...}`
- Auth: `{none|Tailscale|Google OAuth|...}`
- Overrides: `{none|...}`

## Practice routing

- Python / backend work follows the Python Standard.
- Frontend work follows the chosen frontend Standard; do not add a second stack by accident.
- SQL / data work is read-only by default, parameterised, and verified before claims.
- At `internal-tool` tier and above, use test-first development for non-trivial behavior changes unless explicitly waived.

## Project rules

- Source of truth for domain language: `CONTEXT.md`
- Source of truth for project scope: `SPEC.md`
- Append shipped changes to `CHANGELOG.md`
- Record only ADRs that pass the three-criteria gate
- Put repo-specific "never break X" rules below as they are discovered
```

