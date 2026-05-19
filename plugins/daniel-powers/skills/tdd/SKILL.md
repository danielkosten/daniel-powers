---
name: tdd
description: "Test-drive non-trivial behavior changes through red-green-refactor tracer bullets: one failing behavior test, the smallest passing implementation, then the next vertical step. Use when implementing features or bug fixes, when an architect/implementer flow calls for test-first work, or when you ask for TDD, red-green-refactor, integration tests, or test-first development."
---

# Test-Driven Development

Use this for **non-trivial behavior changes** unless the project contract or
you explicitly waive test-first work.

## Core rule

Tests verify **observable behavior through public interfaces**, not internal
structure. A useful test survives a refactor that preserves behavior.

See [tests.md](./references/tests.md) for examples and
[mocking.md](./references/mocking.md) for boundary rules.

## Reject horizontal TDD

Do **not** write all tests first and then all implementation. That is only
horizontal batching in a red-green costume.

Work as tracer bullets instead:

```text
RED → GREEN: behavior 1 test → smallest implementation
RED → GREEN: behavior 2 test → smallest implementation
RED → GREEN: behavior 3 test → smallest implementation
```

Each cycle should teach the next one.

## Workflow

### 1. Plan the behavior

- Read the project's glossary / context docs and ADRs.
- Confirm the public interface and the behaviors worth testing.
- Prefer deep modules with small interfaces; see
  [deep-modules.md](./references/deep-modules.md) and
  [interface-design.md](./references/interface-design.md).
- Choose the first end-to-end tracer bullet before writing code.

### 2. Run one red-green cycle

1. Write one failing test for one observable behavior.
2. Run it and confirm the failure proves the behavior is missing.
3. Write only enough code to pass.
4. Run it green before expanding scope.

### 3. Repeat vertically

Add the next behavior only after the previous one works. Do not outrun what the
current slice has taught you.

### 4. Refactor only while green

After the behavior passes, improve the design:

- remove duplication;
- deepen shallow modules;
- simplify interfaces;
- improve names exposed by the new code.

See [refactoring.md](./references/refactoring.md). Re-run tests after each
refactor step.

## Per-cycle checklist

- [ ] The test names behavior, not implementation.
- [ ] The test uses a public interface.
- [ ] The test would survive an internal refactor.
- [ ] The implementation is only as large as the current behavior requires.
- [ ] No speculative future slice leaked in.
