# Mocking

Mock at **system boundaries**:

- external APIs;
- time / randomness;
- file systems or databases when a real test boundary is impractical.

Do **not** mock your own modules just to make a test easy. That usually turns a
behavior test into an implementation-detail test.

Prefer specific boundary interfaces over a generic fetcher with conditional
logic hidden inside the mock.
