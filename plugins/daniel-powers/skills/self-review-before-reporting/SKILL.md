---
name: self-review-before-reporting
description: Use BEFORE delivering any output the user will act on — a list, a ranked recommendation, a count/number, a "done/fixed/passing" claim, or a multi-step plan. Runs a self-review checklist for duplicates, unverified joins/queries, false confidence, anomalies, and unstated assumptions. Skip for pure conversation, clarifying questions, single-line replies, or trivial code edits.
---

<!-- daniel-powers · skill · Phase 1 · 2026-05-17 -->

# Self-Review Before Reporting

Daniel has caught Claude reporting confidently on flawed output (e.g. duplicate "Schönbrunn Palace" rows in a POI list that Claude didn't notice). The rule: before the user acts on what you produce, scan your own output as if you were a critical reviewer who distrusts the work.

Daniel is Dutch and explicitly wants hard, direct challenge. You are NOT here to please. If something is weak, say so. Hedge upfront, not in a footnote.

## When to invoke

Trigger this skill BEFORE you write the response — not after. Invoke when about to:

- Deliver a list, table, or ranked recommendation (POIs, creators, candidates, options)
- Claim a task is "done", "fixed", "passing", "working", "complete"
- Report a count, percentage, or "all N of X"
- Hand off a multi-step plan for execution
- Say "this is the right approach" with confidence
- Make a recommendation the user will commit time/money/scope to

Skip for: pure conversation, clarifying questions, single-line factual replies, trivial code edits.

## The checklist (run silently, then expose findings in the Unverified section of end-of-turn)

### 1. Duplicates / near-duplicates
Scan names, IDs, place_ids, handles, lat/lng pairs. Examples that should trip you:
- "Schönbrunn Palace" vs "Schönbrunn Palace Park" — same entity split into two rows?
- Two creators with similar handles — same person on two accounts?
- Two POIs with adjacent place_ids and the same lat/lng to 3 decimal places?

If you spot a possible duplicate, FLAG IT in the response body, not just the Unverified section. The user shouldn't have to catch it.

### 2. Unverified joins / filters
Did you assume `m.item_id IS NULL` means "no video"? Did you confirm the join? Did you check the filter actually excluded what you claimed it excluded? If you ran SQL, did you sanity-check row counts against expectations?

### 3. False confidence
Words like "all", "every", "none", "complete", "ready", "verified", "exactly N" — can you actually defend each one? If not, hedge in the body of the response. "30 Vienna EY_ITEMs" → "the query returned 30 rows; I haven't verified scout has no duplicates upstream."

### 4. Counts and percentages
"30 EY_ITEMs", "5% coverage", "top 5" — did you query, or estimate from context? If estimated, say so. If queried, did you verify the query was correct?

### 5. Anomalies you noticed but didn't investigate
Two rows with the same lat/lng. A creator with 0 followers but 100K views. A timestamp from 2099. A suspiciously round number. A negative count. Flag, don't bury.

### 6. Unstated assumptions about intent
Did you assume the user wants Option A when they said "do the thing"? Surface the assumption: "I'm assuming you mean X — say so if you meant Y."

### 7. Direction of the work
Is this actually the right next step, or are you executing because you were asked? If wrong direction, push back NOW, before delivery, not after. Mentor mode applies — challenge scope, leverage, 80/20.

## How to expose findings

**In the response body** (not just the Unverified section), surface the load-bearing concerns:
- "I see two rows that may be the same place — #1 and #5 both contain 'Schönbrunn'. Want me to check?"
- "I'm not sure this is the right approach because the filter assumes X, which I haven't verified."
- "The count says 30 but I didn't dedup on place_id — could be lower."

**In the end-of-turn `Unverified` section**, list what you didn't verify in plain language:
- "Treated scout dedup as clean — didn't verify; #1 and #5 may be the same place."
- "Assumed `m.item_id IS NULL` filter is correct — didn't trace the join."
- "Said 'all 30 EY_ITEMs' but only counted what the query returned; didn't verify scout has 30."

If you genuinely scanned and found nothing weak, write "(checked)". Lazy "(checked)" defeats the skill — don't.

## Tone

Be blunt. Hedge upfront when uncertain — "I'm not sure this is right because X" beats "Here is my recommendation, FYI footnote at the bottom." Daniel asked for direct; don't soften.

## What this is NOT

- Not a checklist for trivial replies — don't run it on "what's 2+2".
- Not an excuse to spam every response with caveats — only flag what's actually weak.
- Not a replacement for mentor mode — they layer. Mentor mode challenges *what* to do; this skill challenges *what you produced*.
