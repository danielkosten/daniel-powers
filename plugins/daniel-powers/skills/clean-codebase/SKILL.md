---
name: clean-codebase
description: Stack-independent clean code practice - module depth, naming as documentation, failing fast, and low cognitive complexity to keep a codebase easy for agents and people to work in. Use when refactoring, designing a new module, reviewing code, or fixing architectural drift.
---

# Clean Codebase: architectural and craft practice

Procedural knowledge for maintaining a high-leverage, agent-friendly codebase.
Clean code is the standard for agents because it reduces the context an agent
must read to be correct.

Work the steps: **A** Anchor, **B-C** design principles, **D** implementation
rules, **E** the deletion test, **F** verify.

## A. Anchor first

- Read the project's `CLAUDE.md` for its rigor level and overrides.
- Read the project's coding standards, if any, for further depth and leverage
  conventions.

## B. Design for depth (high leverage)

A deep module puts a lot of behavior behind a small interface. An agent can read
the signature and trust it without reading the implementation.

- **Interface:** everything a caller must know (types, invariants, errors).
- **Implementation:** the code inside. Spare the caller from seeing it.
- **Deep means high leverage:** maximize the ratio of implementation to interface.
- **Seams:** identify where interfaces live; use them to swap behavior without
  editing in place.

## C. Naming is documentation

- **Intention-revealing names:** `get_active_subscribers()` beats `get_data()`;
  `is_`, `has_` and `can_` for booleans.
- **One term per concept:** do not mix `fetch`, `get` and `retrieve` for the same
  operation.

## D. Implementation rules

- **Small, single-purpose files:** a ceiling of about 300 to 500 lines. Split if
  exceeded.
- **Feature-based folders:** group by feature (`auth/`, `billing/`), not by layer
  (`controllers/`, `models/`).
- **Low cognitive complexity:** one level of abstraction per function. Three or
  four parameters at most.
- **Fail fast, loud and specific:** validate inputs at boundaries. Never swallow
  exceptions (`except: pass`). Raise specific errors.

## E. The deletion test (the judge)

To judge if a module is earning its keep, imagine deleting it:

1. **Complexity vanishes?** The module was a shallow pass-through. Fold it into
   its callers.
2. **Complexity reappears smeared across N callers?** The module was deep and
   high-leverage. Keep it.

## F. Verify

- Check function and file lengths against the ceilings.
- Review interfaces for leakage (implementation details exposed in types).
- Confirm every module has a clear single purpose.
- A shallow module is context debt.

## References

- The project's own coding standards, for further depth and leverage conventions.
- [python-automation](../python-automation/SKILL.md): stack-specific conventions
  for Python work.
- [typescript-default](../typescript-default/SKILL.md) and
  [go-services](../go-services/SKILL.md): the same for TypeScript and Go.
- [architect](../architect/SKILL.md): when the rework is large enough to plan
  first.
