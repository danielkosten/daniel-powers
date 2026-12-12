---
name: product-ux
description: "Sets the senior product-designer bar for app UI: portals, dashboards, internal tools, CRUD. Job-to-be-done first, every UI state designed before code, drafts never lost, AI output labelled as suggestion, explicit cache contract, measurable layout and number rules. Use when building, changing or reviewing any app interface that is not a marketing page, or when the user asks for UX quality."
---

# Product UX — the design bar for app interfaces

Marketing pages are judged on aesthetic, hero and conversion. This
file is the craft for the other kind of UI — a portal, dashboard, internal tool,
admin, wizard, or CRUD screen, where the user is doing a job under time pressure
and beauty is subordinate to *finishing the job without confusion*.

**It is not optional and not opt-in.** Any unit that renders an interface follows
this file. The failure it exists to stop: a screen that works on the happy path,
has no empty state, loses the user's work on a refresh, and shows a database
enum as a label.

Most rules below are bugs found on real pages by a person reading them, not by
a green gate. The story behind each, with the measured numbers:
[`references/why.md`](references/why.md).

## A · Start from the job, not the screen

Before any component is written, state three lines in the plan or the dispatch:

| Line | Example |
|---|---|
| **Job** | "I upload receipts, see them processed, confirm the totals they produced." |
| **Success** | user reaches a confirmed totals list in under two minutes |
| **Primary action** | one per screen — the thing 90% of visits are there to do |

- **One obvious primary action per screen.** Secondary actions exist; they never
  compete visually.
- **Progressive disclosure beats a long form.** A field earns its place only if it
  affects the *current* decision or has a stated downstream benefit shown next to
  it ("Helps your accountant match payments to invoices"). Otherwise it is
  deferred until the user has seen value.
- **Onboarding is the minimum to start.** Never gate the first useful action
  behind profile completion, taxonomy selection, or settings.
- **The default view already answers the user's question.** Preselect the first
  useful item (the first free time slot, not 12:00), open a picker at "now", and
  once the day is over open on tomorrow. Whatever the user picks drives every
  block under it on the page: one selection, one source of truth, read by the
  whole page.
- **Plain language, always.** No IDs, enum values, table names, or internal
  classifications in the UI. `Springfield, USA`, never `loc_id 4471`.
- **No modal for a multi-decision workflow.** A modal holds one decision; a flow
  gets a page or a step.
- **A step-by-step flow holds still and never asks twice.** The progress bar and
  the first field sit at the same spot on every step; an answer given once is
  carried forward, never asked again.

## B · The state matrix — designed before implementation, every time

The single highest-value rule here. For each screen or feature, enumerate all of
these **before writing the component**, and implement every one that can occur:

| State | The bar |
|---|---|
| **Empty** | says what goes here + the one primary action. Never blank space. |
| **Loading** | skeleton/spinner past ~300ms; reserve the space so nothing jumps. |
| **Processing / queued** | durable, server-authoritative status. **Never a fake percentage.** Say what happens next and how the user learns it finished. |
| **Partial success** | 3 of 4 uploaded — the 3 stay done. Never make the user redo the successes. |
| **Error** | plain-language cause + a retry that works + the draft preserved. Not "Something went wrong". |
| **Offline / stale** | say what may be out of date, offer refresh. |
| **Permission-limited** | why it is unavailable and who to ask. Never a dead greyed control with no explanation. |
| **Needs review** | a countable task: "2 places need confirming". |
| **Saved** | quiet confirmation. No disruptive modal for a routine save. |

A slice whose plan doc has no state matrix is not planned. A component that
implements only success and error is not done.

**Each screen in the plan gets one more line: what can break, how the user
recovers, how they get back.** Then break it on purpose (cut the network, fail
the save, empty every list) and check the screen keeps that promise.

**Every action answers three questions**: what just happened, can I take it back,
what do I do next. Walk the main flow and check all three on each step; an action
never ends on nothing.

**A dead end stays in the product's voice.** An error, empty or not-found page uses
the product's own words and picture and offers one clear way back, never a bare
"404".

**Never a blank page, never an endless spinner.** Render the last saved data at
once, fetch fresh in the background, swap it in, and show one small "updated
x min ago." Old data or a plain error within seconds, never a blank screen or
a spinner with no ceiling. Verify with pagecheck's never-ending-loading check.
**The waiting order**: saved data first; a placeholder in
the shape of the content when there is none; a moment of character only when the
wait passes about a second.

**Design for the worst content, not the pretty example.** A screen is a slot
that many values pass through. Try every part with the longest name, the biggest
number, the brightest image and the item that lacks a feature. Verify:
pagecheck's longer-label check stretches every label in a control row by half.

**A control never shakes the page it sits on.** Reserve the height of the
longest state, and open menus over the page, never inside the flow. Verify: pagecheck's controls-do-not-shake check
drags every slider, flips every choice and opens every header menu.

## C · Never lose the user's work

- Long-running work **never blocks navigation away.** Leaving the page must not
  cancel or orphan the job.
- **Drafts persist locally**, and the UI never implies a local draft is saved on
  the server. Two different words, two different indicators.
- A validation, network, or processing failure **preserves the input** — form
  values, file selection, and metadata all survive it.
- Large uploads use **resumable transfer** (tus or the platform equivalent), not
  "connection dropped = start over". Per-file progress, cancel, retry, remove.
- **A pop-up is locked, short, and keyboard-safe.** The background never scrolls
  while a dialog is open, the dialog fits the screen with the keyboard open, a
  text box inside it opens the keyboard only on tap (no autofocus on a phone),
  and secondary choices fold behind a toggle instead of adding to the dialog's
  height. Verify with pagecheck's dialog check and phone-keyboard check.

## D · AI output is a suggestion, never a fact

Any value derived by a model, a heuristic, or scraped metadata carries three
things in the data model **and** in any internal-facing UI:

- **source** — `user` | `detected` | `imported` | `reviewer`
- **confidence**
- **verification state** — claimed · detected · verified

Never silently merge these into one plain field. A contributor sees "we think
this is Springfield: confirm or fix"; a downstream commercial or rights decision
needs to know which of the three it was. Collapsing provenance is a data bug that
surfaces as a trust failure months later.

## E · The cache and state contract — stated, not assumed

"Use React Query" is not a design. Write these down in the plan:

- **Query keys carry every axis that changes the answer** — tenant/workspace,
  permission scope, filters, sort, pagination cursor. A key missing the tenant is
  a cross-account data leak waiting for a cache hit.
- **Freshness per resource.** Job status: seconds. Taxonomies and reference data:
  long. Say which, don't default everything.
- **Server state and local draft/UI state are separate stores.** Never one blob.
- **Long-running jobs are server-authoritative.** The client renders the last
  known job state; it never invents progress locally.
- **After a mutation, invalidate only the affected keys** — the list, the counts,
  the summary. Never a blanket refetch of the app.
- **Optimistic updates only where server acceptance is predictable** (a rename, a
  toggle). Never for a job submission whose outcome the server decides.

## F · Accessibility baseline — not a later pass

Semantic HTML before ARIA. Every control reachable and operable by keyboard with
a visible focus ring. Every input has a visible, programmatic label. Validation
errors identify the field and describe the fix **in text** — colour, icon, or
hover alone fails WCAG 2.2. Test a narrow mobile width and a desktop width.

Mechanical minimums: text contrast at least 4.5:1 (3:1 for large text), touch
targets at least 44x44px on phones, no information carried by colour alone, a
visible focus ring, motion off under `prefers-reduced-motion`.

## F2 · Craft details — the senior-designer layer, applied while building

The floor above keeps a screen from failing; this makes it feel senior. Run
[`references/craft-details.md`](references/craft-details.md) **during** the
build, never as a later polish pass: state in the URL (deep-link everything,
Back/Forward restores), feedback at the trigger with loading show-delay and
minimum visible time, optimistic updates with rollback, undo over confirm,
forgiving input (never block typing/paste, never pre-disable submit), keyboard
list navigation and managed focus, no dead zones, empty states that teach,
tabular numbers, touch ≠ hover. **Every control's five states (idle, pressed,
busy, done, failed), labels that say what is true now, which feedback patterns to
use and which to skip, and the bugs that came back with their checks:**
[`references/micro-interactions.md`](references/micro-interactions.md), read while
building any control, animation or video. Motion follows a few laws: pulse to confirm, morph rather than swap, dim the
rest, less motion the more often something is used, Fitts, Hick, and every
click answered within 400 ms.

**The way back is always visible.** Every inner screen shows a back control in the
same top-left spot (at least 44 px), and going back plays the forward motion in
reverse so the user feels which way they went. Browser Back does the same thing.


## F3 · Numbers, settings and names: the screen must not contradict itself

Every rule here is a bug that shipped on a real page, found by a person
reading it, not by a green gate.

1. **Never advise a value the user does not have.** Any recommendation is
   clamped to what the user owns (a sizing tool advised a 16 mm drill bit to a user
   whose largest is 13 mm), and that limit is a setting, never a constant in the source. **The
   moment a value decides an outcome, it belongs in the UI and in
   `localStorage`**, and an installed web app (added to the phone's home
   screen) restores it on every launch. Every choice the user makes (location,
   units, size, filters) is saved and restored on the next open.
   Verify by changing a setting, reloading the page, and confirming the value
   held.
2. **A threshold that follows a setting follows it all the way.** If one bound
   scales, they all scale in the same unit. Verify by recomputing with the
   original calibration values: the old answers must come back out unchanged.
3. **One floor for the whole page.** A label read "moderate" over a cell whose
   own number said 0%. Every row that issues a verdict reads the same bound
   from the same place, so a word can never disagree with the figure under it.
4. **Measure whether a number carries information before giving it a row.**
   A column held a flat 1.4x of its neighbour, so it repeated it; the
   difference (`+9`) carried the information. A constant ratio is a legend
   entry, not a column.
5. **Scannability over completeness.** A reason repeated in nearly every row is
   noise. Show a reason only where it surprises, and put the common case in the
   legend or the help window.
6. **Overview beats detail, at every width.** An overview that helps on a phone
   helps on a desktop, so it never sits behind a `max-width` media query.
   Verify per width that each fixed part exists **and is visible**
   (offsetWidth and offsetHeight both above 2px). "Present in the DOM" is not
   "on screen".
7. **Changing a setting never scrolls the page.** `scrollIntoView` on a cell
   moves the window as well as the strip; set `scrollLeft` on the scrolling box
   itself. Verify that `scrollY` is identical before and after the change.
8. **One name per thing, everywhere.** Pick the word once and sweep every
   surface, including labels, help windows and legends.
9. **The QA list iterates over the DOM, never over a list you maintain.** Walk
   every element of the class (`document.querySelectorAll('button.info')`)
   instead of a fixed set of ids, so a row added tomorrow is checked tomorrow.
10. **A number in a data table never wraps.** Put `white-space: nowrap` on the
    cell; a column too narrow for its own content is a column width problem,
    never a line-break problem.
11. **When a rendering bug only appears in the user's browser, assert the rule,
    not the pixels.** Read the computed style back
    (`getComputedStyle(td).whiteSpace` must contain `nowrap`) so the check holds
    regardless of engine. **Any guard that can only fail in an engine you do not
    run is not a guard.** Safari is a target, not an afterthought: pagecheck
    runs WebKit (Safari's engine) alongside Chromium, and a page is not verified
    until both engines pass at both widths.
12. **Decimals follow the page's language.** `0.8 m` on a page whose
    language writes `3,4` two rows up. One formatter, used everywhere a number reaches the
    screen.
13. **A label says what the number is a number of.** A percentage names its
    event and its threshold in the label itself; an invented word gets replaced
    by the everyday one; if a number still needs an `(i)` to be understood at
    all, rename it before adding the help button. Round for humans: grades
    round to .5, speeds to whole numbers.
    **A button says what happens when you press it.** "Add to cart · €7,80"
    beats "Add to cart": the doubt is gone before the click.

## G · Definition of done

1. Job, success condition, and primary action stated.
2. State matrix (§B) enumerated and every reachable state implemented.
3. Typecheck, lint, tests, build green.
4. Keyboard-only pass and label/error check done.
4b. Craft-details pass (§F2) done — URL state, feedback placement, undo/confirm
   choice, forgiving inputs each deliberately decided, not defaulted.
4c. §F3 pass done: no recommendation outside the user's own settings, every
   scaled threshold recomputed against its original calibration, one name per
   thing across every surface.
5. Verified in headless Playwright at mobile **and** desktop width — a code diff
   is not verification. Run the shared check:
   [`../frontend-qa/scripts/pagecheck.mjs`](../frontend-qa/scripts/pagecheck.mjs) (copy it in; it needs Playwright: `npm i -D playwright`, then
   `npx playwright install chromium webkit`; then `node pagecheck.mjs <url>`). It iterates over the DOM (§F3 rule 9), asserts
   each fixed part is visible and not merely present, and confirms `scrollY` is
   unchanged by a settings change. The rule-to-measurement list, including the
   two checks you must still write per project (help windows, and the
   calculation test for §F3 #2), is [`../frontend-qa/references/pagecheck.md`](../frontend-qa/references/pagecheck.md). Pagecheck
   must pass green in both engines (Chromium and WebKit) at both widths (390
   and 1280) before saying done. **Its output is the evidence** — paste the
   pass line, do not claim the check. A FAIL line: fix it, re-run step 3, then
   step 5 again, until the pass line prints.
6. Trade-offs and any deliberately unimplemented state reported.

## Scope control

Smallest coherent vertical slice. No speculative settings page, no second
component library, no arbitrary tokens: reuse the project's existing design
system and component library first (dialog, toast, drawer, menu, chart). No
design system in the project? Pick one small, accessible component library and
one set of spacing, type and colour tokens before building, not after.

Auditing an **existing** app against this bar (rather than building to it) →
[`ux-product-audit`](../ux-product-audit/SKILL.md): a whole-app pass with a
coverage matrix and a run-over-run scorecard, run by a subagent with browser
tools.
