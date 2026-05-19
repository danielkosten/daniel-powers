# ADR format

ADRs live in `docs/adr/` as `NNNN-slug.md`.

Use one only when all three are true:

1. hard to reverse,
2. surprising without explanation,
3. the result of a real trade-off.

Template:

```md
# NNNN — Short title

**YYYY-MM-DD.** What was decided, in what context, and why.
```

Optional sections are allowed only when they add real value:

- considered options,
- consequences,
- superseded-by status.

Scan existing ADRs for the highest number and increment by one.

