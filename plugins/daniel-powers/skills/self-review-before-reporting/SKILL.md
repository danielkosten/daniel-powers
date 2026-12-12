---
name: self-review-before-reporting
description: Runs a self-review checklist for duplicates, unverified joins and queries, false confidence, anomalies, and unstated assumptions. Use before delivering any output the user will act on - a list, a ranked recommendation, a count or number, a "done", "fixed" or "passing" claim, or a multi-step plan. Skip for pure conversation, clarifying questions, single-line replies, or trivial code edits.
---

# Self-Review Before Reporting

Reporting confidently on flawed output is a known failure: a list that quietly
contains the same entity twice, a count nobody checked. The rule: before the user
acts on what you produce, scan your own output as a critical reviewer who
distrusts the work.

The user wants hard, direct challenge, not reassurance. If something is weak, say
so. Hedge upfront ("I'm not sure this is right because X"), never in a footnote.

## When to invoke

Run this before writing the response, not after. Run it when about to:

- Deliver a list, table or ranked recommendation (products, customers, candidates,
  options)
- Claim a task is "done", "fixed", "passing", "working" or "complete"
- Report a count, percentage, or "all N of X"
- Hand off a multi-step plan for execution
- Say "this is the right approach" with confidence
- Make a recommendation the user will commit time, money or scope to

Skip for: pure conversation, clarifying questions, single-line factual replies,
trivial code edits.

## The checklist (run silently; fix what you find, surface only what you could not)

### 1. Duplicates and near-duplicates
Scan names, IDs, handles, coordinates. Examples that should trip you:
- "Acme Corp" and "Acme Corporation Ltd": the same customer split into two rows?
- Two users with near-identical emails or handles: the same person on two
  accounts?
- Two records with adjacent IDs and the same address or coordinates to three
  decimal places?

If you spot a possible duplicate, check it before you report. The user should not
have to catch it, and should not have to authorise the check either. Only if the
check is impossible does it become a caveat.

### 2. Unverified joins and filters
Did you assume `o.invoice_id IS NULL` means "not invoiced"? Did you confirm the
join? Did you check the filter actually excluded what you claimed it excluded? If
you ran SQL, did you sanity-check row counts against expectations?

### 3. False confidence
Words like "all", "every", "none", "complete", "ready", "verified", "exactly N":
can you actually defend each one? If not, hedge in the body of the response.
"30 active orders" becomes "the query returned 30 rows; I have not verified the
source table has no duplicates upstream."

### 4. Counts and percentages
"30 orders", "5% coverage", "top 5": did you query, or estimate from context? If
estimated, say so. If queried, did you verify the query was correct?

### 5. Anomalies you noticed but did not investigate
Two rows with the same coordinates. A user with 0 followers but 100K views. A
timestamp from 2099. A suspiciously round number. A negative count. Flag, do not
bury.

### 6. Unstated assumptions about intent
Did you assume the user wants Option A when they said "do the thing"? Pick the
reading a careful colleague would, do the work, and state the assumption in one
clause as you report it: "took X to mean Y". Do not stop and ask unless both
readings produce materially different work.

### 7. Direction of the work
Is this the right next step, or are you executing because you were asked? If it
is the wrong direction, push back now, before delivery, not after. See
[mentor-mode](../mentor-mode/SKILL.md): challenge scope, payoff and the 80/20.

## Verify-back pass for decision-grounds artifacts

If the output you are reviewing is a plan, PRD, spec or issue that carries
decision-grounds blocks (see [decision-grounds](../decision-grounds/SKILL.md)),
this skill is the home for the verify-back pass. Before publishing or locking
it: walk every assumption, measure it now (run the code, command, query, file
read or web check), then mark it verified with the method and date, or
unverifiable with who can check it and the risk. No load-bearing ground locks as
a bare assumption.

## How to expose findings

**There is no trailing "Unverified" section.** It produces the long "here is
what is still open" tail nobody reads. The checklist is a do-more-work trigger,
not a write-more-caveats trigger.

**First: close the finding.** Ran a query you did not sanity-check? Check it.
Suspect a duplicate? Dedup and recount. Unsure the join is right? Trace it. A
finding you can resolve in a few tool calls never reaches the report at all.

**Then: one clause inline, in the body, only for what remains.** Attach the
caveat to the claim it weakens, never as a footer:
- Good: "30 rows. Dedup on `order_id` cuts it to 28; I used 28."
- Good: "Count is 30 as returned; I could not check the upstream feed for dupes: no
  read access."
- Bad: "**Unverified:** treated upstream dedup as clean; #1 and #5 may be the same
  record."
- Bad: "I see two rows that may be the same record. Want me to check?"

**Never end on a question you could answer with a tool call.** If you can write
"I would check X", check X.

No "(checked)" stamp. A clean scan produces no text; the absence of caveats is
the signal.

## What this is not

- Not an excuse to spam every response with caveats. Only flag what is actually
  weak.
- Not a replacement for mentor mode. They layer: mentor mode challenges what to
  do; this skill challenges what you produced.
