# Good and bad tests

## Good tests

Good tests:

- exercise real behavior through a public interface;
- describe **what** the system does;
- survive internal refactors;
- keep one logical assertion focus.

## Bad tests

Red flags:

- mocking internal collaborators;
- testing private helpers;
- asserting call order / call counts instead of behavior;
- failing after a harmless refactor;
- verifying through a lower-level mechanism when a public interface exists.
