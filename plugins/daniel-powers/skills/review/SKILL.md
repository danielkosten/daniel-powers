---
name: review
description: "Two-axis branch review before opening a PR: Standards (does the diff follow the repo's coding standards?) and Spec (does the diff faithfully implement the originating issue / PRD?). Both axes run as parallel sub-agents, aggregated side by side. Trigger when you say \"review the branch\", \"review this PR\", \"review since X\", or provides a commit/branch/tag as a fixed point."
argument-hint: "fixed point — commit SHA, branch, tag, or HEAD~N"
---


# Review

## Why two axes, not one

Code can pass Standards and fail Spec — correct style, wrong feature. Or pass Spec and fail Standards — right behaviour, unreviewed implementation. Running them together lets one finding mask the other. Separate axes, separate sub-agents, results aggregated verbatim.

## Complement, not overlap

- **`review` skill** (this) — user-invoked, whole-branch, pre-PR gate.
- **`reviewer` agent** — dispatched by `architect` mid-build per implementer unit.
- **`/verify`** — cross-model (Codex / Gemini) spot-check.
Three different moments; none replaces the others.

## Process

### Step 1 — Pin the fixed point

Accept: commit SHA, branch name, tag, `main`, `HEAD~N`. If the user gave none, ask — one question: "What's the fixed point? (e.g. `main`, a SHA, `HEAD~5`)"

Once confirmed, capture:

```sh
git diff <fixed-point>...HEAD          # three-dot: diff between merge-base and HEAD
git log <fixed-point>..HEAD --oneline  # commits in this branch
```

### Step 2 — Identify the spec source

Parse issue refs from the commit log (`#123`, `Closes #45`, `Fixes #78`). For each ref, fetch via:

```sh
gh issue view <n>   # title, body, labels, comments
```

If the user passed a path (e.g. `docs/PRD-4.md`), read that. If neither, scan `docs/` for a PRD or spec file that matches the branch name or a commit keyword.

If no spec is found, the Spec sub-agent skips analysis and reports "no spec available — cannot assess faithfulness."

### Step 3 — Identify the standards sources

Read in order of precedence (stop when each is found or absent):

1. `CLAUDE.md` / `AGENTS.md` at repo root
2. `CONTEXT.md`
3. `docs/adr/` — all ADRs
4. Any `STANDARDS.md` / `STYLE.md` at root or in affected directories
5. Skill bodies linked from the above (e.g. `python-automation`, `clean-codebase`, `website`)

Note machine-enforced config (`ruff`, `eslint`, `prettier`, `mypy`, `tsconfig`) — **do not re-check what tooling enforces**; skip those rules and say so once.

### Step 4 — Spawn both sub-agents in parallel

Dispatch in one message as two parallel Agent calls. Do not wait for one before starting the other — their contexts must not cross-pollinate.

**Standards sub-agent instruction:**

> Read the standards docs identified in step 3, then read this diff. Report every violation of a *documented* standard. For each finding: cite the rule source (file + section), quote the offending diff line(s), classify as **Hard violation** (explicit rule broken) or **Judgement call** (principle guidance, not a bright-line rule). Skip anything enforced by automated tooling — note once that you are skipping it. Stay under ~400 words.

**Spec sub-agent instruction:**

> Read the spec / issue content identified in step 2, then read this diff. Report three categories:
> (a) **Missing / partial** — acceptance criteria in the spec that the diff does not implement or only partly implements.
> (b) **Scope creep** — behaviour added that the spec did not ask for.
> (c) **Implemented wrong** — a requirement present in the diff but incorrectly implemented relative to the spec.
> For each finding, quote the relevant spec line. Stay under ~400 words.

### Step 5 — Aggregate and summarise

Output the sub-agent reports verbatim or lightly trimmed for formatting — **no merging, no reranking**.

```
## Standards
<Standards sub-agent output>

## Spec
<Spec sub-agent output>

---
Summary: Standards — N findings (worst: …). Spec — N findings (worst: …).
```

If one axis is clean, say so explicitly ("Standards: no violations found").
If the Spec axis was skipped, say "Spec: skipped — no spec source found."
