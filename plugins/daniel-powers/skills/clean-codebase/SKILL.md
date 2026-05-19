---
name: clean-codebase
description: Stack-independent clean code practice — focus on module depth, naming as documentation, failing fast, and minimizing cognitive complexity to keep the codebase AI-friendly. Use when refactoring, designing a new module, reviewing code, or fixing architectural drift.
---


# Clean Codebase — architectural and craft practice

Procedural knowledge for maintaining a high-leverage, AI-friendly codebase. Clean
code **is** the AI standard because it reduces the context Claude must read to
be correct.

Work the steps: **A** Anchor, **B–C** design principles, **D** implementation
rules, **E** the deletion test.

## A · Anchor first

- Read the project's **Standards Anchor** in `CLAUDE.md` — rigor tier and overrides.
- Read the project's coding standards, if any, for further depth/leverage conventions.

## B · Design for Depth (High Leverage)

A **deep module** puts a lot of behavior behind a small interface. This lets
Claude read the signature and **trust it without reading the implementation**.

- **Interface:** Everything a caller must know (types, invariants, errors).
- **Implementation:** The code inside. Spare the caller from seeing it.
- **Deep = high leverage:** Maximize the ratio of implementation to interface.
- **Seams:** Identify where interfaces live; use them to swap behavior without
  editing in place.

## C · Naming is Documentation

- **Intention-revealing names:** `get_active_subscribers()` beats `get_data()`.
- **Boolean predicates:** Use `is_`, `has_`, `can_` for boolean returns.
- **One term per concept:** Don't mix `fetch`, `get`, and `retrieve` for the
  same operation.
- **Naming is the cheapest documentation:** A good name saves a comment.

## D · Implementation Rules

- **Small, single-purpose files:** Ceiling of ~300–500 lines. Split if exceeded.
- **Feature-based folders:** Group by feature (`auth/`, `billing/`), not by
  layer (`controllers/`, `models/`).
- **Low cognitive complexity:** One level of abstraction per function. ≤3–4
  parameters.
- **Fail fast, loud, specific:** Validate inputs at boundaries. Never swallow
  exceptions (`except: pass`). Raise specific errors.

## E · The Deletion Test (The Judge)

To judge if a module is earning its keep, imagine deleting it:

1. **Complexity vanishes?** The module was a shallow pass-through. **Fold it
   into its callers.**
2. **Complexity reappears smeared across N callers?** The module was deep and
   high-leverage. **Keep it.**

## F · Verify

- Check function and file lengths against the ceilings.
- Review interfaces for "leakage" (implementation details exposed in types).
- Confirm every module has a clear single purpose.
- The Iron Law: a shallow module is context debt.

## References — consult, do not restate

- the project's coding standards — further depth and leverage conventions, if any.
- `python-automation` — stack-specific conventions for Python work.
- `improve-codebase-architecture` (mattpocock/skills) — tooling that finds
  shallow modules.
