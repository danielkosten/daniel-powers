# Per-page QA checklist

Run this on every page in scope. Document each failure immediately as an
`ISSUE-NNN` with severity, repro steps, and a screenshot.

## Visual

- Layout holds at desktop (1280) and mobile (390) — no overflow, no overlap, no
  collapsed sections.
- The page keeps its own theme when the computer is in dark mode, unless a
  dark version was designed; a designed one has no invisible text and no
  transparent card on a transparent background.
- Images load; no broken sources; no layout shift on load.
- Spacing rhythm consistent; clickable groups grid evenly.
- Typography: headings tight, body readable; no clipped or truncated text.

## Interactive

- Every button, link, and control responds. No dead elements.
- Hover / focus states present on desktop; `:active` equivalents on touch.
- Modals, dropdowns, menus open, close, and trap focus correctly.
- No action silently fails — every click gives feedback or navigates.

## Forms

- Empty submit → validation message, not a crash or silent no-op.
- Invalid input (bad email, wrong type, too long) → handled gracefully.
- Edge input (unicode, very long string, paste) → no break.
- Double-submit guarded — button disables in flight.
- Field `name` attributes unchanged unless intended — they are a webhook
  contract.

## Navigation

- Every nav link resolves; no 404, no dead route.
- Back / forward works; deep links load directly.
- Active-page state shown correctly.

## States

- Empty state (no data) renders intentionally, not a blank page.
- Loading state shown for async content.
- Error state (failed fetch) handled — no infinite spinner, no raw error dump.
- Overflow (long list, long text) scrolls or truncates cleanly.
- Long-running work: status survives a refresh and a navigate-away-and-back —
  server-authoritative, never a client-invented percentage.
- Partial success (one of several items fails) keeps the successes; the user is
  not asked to redo them.
- A failed submit preserves the input — form values and file selection intact,
  draft not discarded.
- Permission-limited controls explain why, rather than sitting dead and greyed.
- Raw IDs, enum values, or table names never appear as user-facing labels.
Full bar: `../../product-ux/SKILL.md` §B.

## Console & network

- No uncaught errors in the console on load or on interaction.
- No failed (4xx / 5xx) requests for first-party resources.
- No warning that signals a real bug — React key warnings, hydration mismatch.

## Responsiveness

- Test 390 and 1280 on every page. A page that merely "renders" on mobile but
  feels cramped fails.
- Touch targets large enough; nothing depends on hover.
