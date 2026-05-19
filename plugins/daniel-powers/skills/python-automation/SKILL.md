---
name: python-automation
description: Python-first automation, data, and operations practice — use uv for dependencies, ruff/mypy for quality, and follow resilient automation patterns (retries, batching, CLI design). Use when writing Python scripts, scrapers, reports, outreach tools, pipelines, or FastAPI services.
---


# Python Automation — craft and operations practice

Procedural knowledge for writing resilient, high-quality Python automation. This
skill does **not** re-decide the stack (that is the project's stack standard) or
restate security rules (the project's security rules).

Work the steps: **A–C** setup and quality, **D** resilient patterns, **E–F**
deployment and verification.

## A · Anchor first

- Read the project's **Standards Anchor** in `CLAUDE.md` — rigor tier and overrides.
- Python work defaults to `uv` for package management and `ruff`/`mypy` for quality.
- Skill conflicts with the Anchor → surface it and ask.

## B · Environment and Dependencies

- **Use `uv`** — it is the single source of truth for dependencies.
- `uv init` for new projects; `uv add <dep>` to add.
- Always pin versions in `pyproject.toml`.
- For one-off scripts with dependencies, use `uv`'s inline dependency headers:
  ```python
  # /// script
  # dependencies = ["requests", "beautifulsoup4"]
  # ///
  ```

## C · Quality Toolchain — The Full Gate

Never ship code that hasn't passed the gate. Run it as one command:
`ruff check --fix . && ruff format . && mypy . && pytest`

- **Ruff:** Linting and formatting. Use `ruff check --fix` and `ruff format`.
- **Mypy:** Strict type checking. Use type hints on all function signatures.
- **Pytest:** Testing. Test files mirror `src/` structure: `src/foo/bar.py` → `tests/test_bar.py`.

## D · Resilient Automation Patterns

Automation runs unattended; it must be defensive.

- **Retries:** Use `tenacity` or a simple backoff loop for network IO. Never
  fail on a single 5xx or timeout.
- **Batching:** When processing thousands of items, work in batches and
  checkpoint progress. A crash should only lose the current batch.
- **CLI Design:** Use `typer` or `argparse`. Provide `--dry-run` for any
  modifying script. Use `rich` or `logging` for visible progress.
- **IO:** Use `pathlib.Path` over `os.path`. Use `async`/`await` for
  high-concurrency IO-bound work (scrapers).

## E · The Knowledge Loop

- **Lessons learned:** Capture gotchas (e.g., "site X rate-limits after 50
  requests") in `docs/lessons.md` or the script's header.
- **Reusable scripts:** Move one-off scripts that proved useful to `scripts/`
  with a provenance header.

## F · Verify

- Run the **Full Gate** (Step C).
- For modifying scripts, run with `--dry-run` first and verify the log.
- Check `.env.example` is current if you added new environment variables.
- The Iron Law: a script whose failure is silent is not done.

## References — consult, do not restate

- the project's security rules — never hardcode secrets, use environment variables.
- database querying discipline — aggregates, indexes, read-only by default.
- `clean-codebase` — file size, naming, deep modules (stack-independent).
- the project's stack standard — the chosen Python frameworks and libraries.
