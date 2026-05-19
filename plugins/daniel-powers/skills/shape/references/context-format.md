# CONTEXT.md format

Use this only for **domain language**: terms that a domain expert would care about, not general programming concepts.

```md
# {Context Name}

One or two sentences describing the context.

## Language

**Order**:
A concise one-sentence definition.
_Avoid_: Purchase, transaction

## Relationships

- An **Order** belongs to exactly one **Customer**

## Example dialogue

> **You:** "When does an **Order** become an **Invoice**?"
> **Domain expert:** "Only after fulfillment is confirmed."

## Flagged ambiguities

- "account" was used to mean both **Customer** and **User** — resolved: these are distinct.
```

Rules:

- one name per concept;
- define what it **is**, not what the code does with it;
- list rejected synonyms under `_Avoid_`;
- show relationships where they clarify boundaries;
- record resolved ambiguity explicitly;
- keep single-context repos at root `CONTEXT.md`; use `CONTEXT-MAP.md` only when the repo truly has multiple bounded contexts.

