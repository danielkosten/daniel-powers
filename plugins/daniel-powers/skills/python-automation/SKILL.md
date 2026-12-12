---
name: python-automation
description: Craft and operations practice for Python projects - uv dependencies, the ruff, mypy and pytest gate, and resilient unattended automation. Use when changing or extending an existing Python project such as a scraper or data tool. A brand-new standalone project is better served by typescript-default (or go-services for throughput) unless the user asks for Python.
---

# Python Automation: craft and operations practice

Procedural knowledge for writing resilient, high-quality Python automation. This
skill does not re-decide the stack or restate security rules; the project's own
standards own those.

**Existing Python repos get fixes and extensions in Python.** For a new
standalone project, prefer [typescript-default](../typescript-default/SKILL.md)
(or [go-services](../go-services/SKILL.md) for throughput) unless the user wants
Python or the work lives where Python is the norm (data jobs, notebooks, hook
scripts). When a new TypeScript project reaches for Python's old jobs:

- Local LLM: call the ollama HTTP API from TypeScript.
- Dataframe-heavy transforms: Polars-JS, or push the work to SQL.
- Ad-hoc analysis: a scratch `.ts` file or a notebook.
- Scraping: Playwright (TypeScript).

Work the steps: **A-C** setup and quality, **D** resilient patterns, **E-F**
knowledge loop and verification.

## A. Anchor first

- Read the project's `CLAUDE.md` for its rigor level and overrides.
- Python work defaults to `uv` for package management and `ruff` and `mypy` for
  quality.
- If this skill conflicts with the project's stated rules, surface it and ask.

## B. Environment and dependencies

- **Use `uv`.** It is the single source of truth for dependencies.
- `uv init` for new projects; `uv add <dep>` to add.
- Always pin versions in `pyproject.toml`.
- For one-off scripts with dependencies, use `uv`'s inline dependency headers:
  ```python
  # /// script
  # dependencies = ["requests", "beautifulsoup4"]
  # ///
  ```

## C. Quality toolchain: the full gate

Never ship code that has not passed the gate. Run it as one command (add the
tools with `uv add --dev ruff mypy pytest` if missing):
`uv run ruff check --fix . && uv run ruff format . && uv run mypy . && uv run pytest`

- **mypy:** strict type checking. Type hints on all function signatures.
- **pytest:** testing. Test files mirror the `src/` structure:
  `src/foo/bar.py` has `tests/test_bar.py`.

## D. Resilient automation patterns

Automation runs unattended, so it must be defensive.

- **Retries:** use `tenacity` or a simple backoff loop for network IO. Never fail
  on a single 5xx or timeout.
- **Batching:** when processing thousands of items, work in batches and
  checkpoint progress. A crash should only lose the current batch.
- **CLI design:** use `typer` or `argparse`. Provide `--dry-run` for any
  modifying script. Use `rich` or `logging` for visible progress.
- **IO:** use `pathlib.Path` over `os.path`. Use `async` and `await` for
  high-concurrency IO-bound work (scrapers).

## E. The knowledge loop

- **Lessons learned:** capture gotchas (for example "site X rate-limits after 50
  requests") in `docs/lessons.md` or the script's header.
- **Reusable scripts:** move one-off scripts that proved useful to `scripts/`
  with a provenance header.
- Skeletons for the provenance header, `docs/lessons.md` and `scripts/README.md`:
  [references/templates.md](references/templates.md).

## F. Verify

- Run the full gate (step C).
- For modifying scripts, run with `--dry-run` first and verify the log. A dry run
  is never the last thing you execute: run it for real, or say you stopped at the
  dry run and why.
- Check `.env.example` is current if you added new environment variables.
- A script whose failure is silent is not done.

## References

- The project's security rules: never hardcode secrets, use environment variables.
- [sql](../sql/SKILL.md): database querying discipline (aggregates, indexes,
  read-only by default).
- [clean-codebase](../clean-codebase/SKILL.md): file size, naming, deep modules.
