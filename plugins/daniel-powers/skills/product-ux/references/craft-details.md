# Craft details — the senior-designer layer for app UIs

The floor (`../SKILL.md`) keeps a screen from failing. This list is what makes it
feel built by someone senior — the small decisions users never name but always
feel. Apply while building, not as a later pass. Basics (focus rings, labels,
contrast, motion timing) are the floor in `../SKILL.md` § F; this
file is the layer above them.

## Contents

- State lives in the URL
- Feedback is immediate, placed, and honest
- Undo beats confirm
- Forgiving input
- Keyboard is a first-class citizen
- No dead zones, no lies
- Empty states teach, tables scale
- Touch is not hover

## State lives in the URL

- **Deep-link everything** — filters, tabs, pagination, expanded panels, search
  terms. If it's in `useState` and survives a refresh in the user's head, it
  belongs in the URL.
- Back/Forward restores scroll position and prior state; refresh loses nothing.
- Share a URL → colleague sees the same view. That is the test.

## Feedback is immediate, placed, and honest

- **Optimistic updates** where server acceptance is predictable (rename, toggle,
  reorder) — update instantly, reconcile on response, roll back **with visible
  feedback** on error. Never optimistic for job submissions the server decides.
- **Feedback appears at its trigger** — inline checkmark on the copy button,
  highlight on the failing input. A toast across the screen is the fallback,
  not the default.
- **Loading states have a show-delay of 300ms and a minimum visible time of
  400ms** — no flash-of-spinner on fast responses, no flicker. (One number for
  everywhere: the same 300ms as `product-ux` §B.)
- Loading buttons keep their label next to the spinner; submit stays enabled
  until the request actually starts, then disables (no double-fire).
- Processing labels and truncated menu actions end with "…" — the ellipsis is
  the convention for "more follows".
- **Every click answers within 400 ms** (Doherty threshold), and visibly: the
  result, an optimistic update or a spinner. A press style alone is not an
  answer. Under the finger (drag, toggle, typing): 100 ms. If the server can't,
  the UI goes optimistic or shows progress; it never just sits there. Measured:
  pagecheck's click-response check.

## Undo beats confirm

- Frequent, reversible actions get **Undo with a safe window**, not a
  confirmation dialog. Confirm only when consequences are meaningful and
  irreversible.
- Toggles take effect immediately — never "toggle, then Save".
- **Warn before navigation only when data would actually be lost** — and prefer
  making it not lost (draft persistence, floor §C) over warning.

## Forgiving input

- **Never block typing or paste.** Accept anything, validate after — trim
  whitespace, strip formatting from pasted codes/phone numbers, accept both
  `1234` and `12 34`. Show what's wrong instead of preventing the keystroke.
- **Don't pre-disable submit** on incomplete forms — let submission surface the
  validation, then focus the first error.
- Enter submits a single-input form; ⌘/⌃+Enter submits a textarea.
- Right `autocomplete`/`type`/`inputmode` per field; spellcheck off for emails,
  codes, usernames; one-time codes always pasteable.
- Placeholders are examples (`+31 6 1234 5678`), end with "…", and are never
  the label.

- **Shortcuts for the common values, custom control kept.** One tap for the
  three values most people pick (from real usage where you have it), the free
  control beside it. a delivery-time filter: `< 30 min · < 1 h · < 2 h · any`.

## Keyboard is a first-class citizen

- Sequential lists navigate with ↑/↓, and items delete with ⌘/⌃+Backspace.
- Focus is **managed**: dialogs trap and return focus; on submit-error, focus
  moves to the first failing field; after a destructive action, focus lands
  somewhere sensible, never on `<body>`.
- The 2–3 most frequent actions get shortcuts, shown in tooltips with platform
  symbols (⌘ vs Ctrl).
- Autofocus the single primary input on desktop; almost never on mobile.

## No dead zones, no lies

- If part of a control looks interactive, all of it is — the whole row, the
  label + checkbox together, the full card. Pad the element, don't leave gaps.
- Links are `<a>`/`<Link>` (⌘-click, middle-click, copy-address must work) —
  never a `<button>` or `<div>` doing navigation.
- Disabled controls never carry tooltips (inaccessible); explain unavailability
  in text nearby (floor §B, permission-limited).
- Visual target <24px → expand the hit target to ≥24px; 44px minimum on touch.
  The primary action is the biggest target, where the thumb already is (Fitts).
  Measured: pagecheck's tap-target check.
- Numbers that update or align in columns use `font-variant-numeric:
  tabular-nums` — no jiggling widths.

## Empty states teach, tables scale

- An empty state is the onboarding: what goes here, the one primary action, and
  a template/example where it helps someone start.
- Large lists virtualize (or `content-visibility: auto`); 0, 1, and 1000 items
  all look intentional.
- Tooltips: first one delayed, subsequent peers instant.

## Touch is not hover

- `@media (hover: hover)` guards hover styles; `touch-action: manipulation`
  kills double-tap zoom on controls; input font ≥16px so iOS doesn't zoom;
  never disable browser zoom.
- Every drag/swipe/pinch has a click and keyboard alternative.
