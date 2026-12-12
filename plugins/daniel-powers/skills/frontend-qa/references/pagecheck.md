# The measurement list — one rule, one measurement

Every geometry rule in the `product-ux` skill (and the layout rules a project
keeps) is written here next to the check that proves it on a real page.
`scripts/pagecheck.mjs` implements exactly this table. A rule with no row here has
no measurement, and that is the bug the list exists to make visible.

## Contents

- The table
- Running it
- The calculation test (row 12)

## The table

| # | Rule | What is measured | In `pagecheck.mjs` |
|---|---|---|---|
| 1 | any | console errors, page errors, failed requests | yes |
| 2 | product-ux F3 #4, general | raw code leaking into the text (`undefined`, `NaN`, `[object`, `function (`) | yes |
| 3 | layout | the page does not scroll sideways at any width | yes |
| 4 | layout | nothing sticks out past the viewport, except declared scrollers | yes |
| 5 | product-ux F3 #6 | each fixed part exists **and** is over 2px at every width | yes, from `parts` in the config |
| 6 | controls in a row | controls sharing a row share a height, to 1px | yes, walks the DOM |
| 7 | table rows | every body row of a table is one height, to 1px | yes, walks the DOM |
| 8 | hover stability | hover changes no size and no position, read after the target's own transitions settle (cap 1s) as `getBoundingClientRect` plus scroll (catches `transform`, works on SVG); targets are buttons, links, tabs, chips, table rows, plus the first, middle and last chart mark per `svg` (a mark = an element with its own `<title>` or a `tabindex`) and every `.proof` | yes, walks the DOM |
| 8b | hover stability | after hover and after focus, nothing inside the target, or in a tip drawn next to it (a following `<g>` after a focusable, labelled SVG element, or a `<text>`), sticks out of the viewport by more than 2px (a tip that leaves the screen) | yes, walks the DOM |
| 9 | product-ux F3 #7 | `scrollY` is unchanged after a setting changes | yes, from `settings` in the config |
| 10 | dialogs | help windows behind a visible opener (one on a closed tab is skipped) open, fit the screen, don't scroll the page behind them, and close again | yes, walks the DOM for openers |
| 11 | series that look alike | two different series do not look the same | judgement, not measurable — screenshot pass |
| 12 | product-ux F3 #2 | scaled thresholds still return the original calibration | project-specific — a calculation test, see below |
| 13 | any | a button/pill/chip/label's text is not cut off without an ellipsis | yes, walks the DOM |
| 14 | iOS Safari, 390px | a focused input stays on screen and the dialog stays put when the on-screen keyboard eats ~40% of the viewport height | yes, at 390px only |
| 15 | iOS Safari | a text input is 16px or bigger, so the page doesn't zoom on focus | yes, at 390px only |
| 16 | any | the page shows old data or a plain error within `loadWait` (default 8s), never a spinner forever | yes, from `data`/`loadingText` in the config |
| 17 | any | a setting's value is the same after a reload, not just before scrolling | yes, from `settings` in the config |
| 18 | alignment | wide blocks under one parent start at the same x; 2–24px off is a slip, centred or far-indented blocks are left alone | yes, walks the DOM |
| 19 | product-ux B, worst content | every label in a control row is stretched by half and must neither wrap nor get cut without an ellipsis | yes, walks the DOM |
| 19b | controls never shake the page | every slider dragged through its range, every radio flipped, every header/nav disclosure toggled: document height, the content's own height (a page shorter than the screen hides a jump from document height), the control's own y and scrollY all stay within 1px; a menu opens over the page and never pushes `main` down | yes, finds `input[type=range]`, radios and `[aria-expanded]` in header/nav |
| 20 | top of the page | header height and the y of the first content block at 390x844 | no — `predeploy.mjs`, check 1 |
| 21 | nav | no nav scrolls sideways, no nav link off-screen at 390px | no — `predeploy.mjs`, check 1b |
| 22 | accessibility | zero axe violations at 390 and 1280, contrast included | no — `predeploy.mjs`, check 2 |
| 23 | performance | third-party bytes per origin against a 60 KB compressed budget | no — `predeploy.mjs`, check 3 |
| 24 | deploy | a changed file's `?v=` changed too; long `max-age` only on a tokened url | no — `predeploy.mjs`, check 4 |
| 25 | deploy | sibling pages reference the same stylesheets, scripts and fonts | no — `predeploy.mjs`, check 5 |
| 26 | reduced motion | with `prefers-reduced-motion: reduce` emulated, reloaded and the first closed `details` opened, no animation or transition runs longer than 1ms (read after load and the instant after the click), no unpaused inline `svg` SMIL (`animate`, `set`, ...) actually moves (sampled three times; finished, `begin="indefinite"` and hidden ones pass), and no `<img>` SVG holds `<animate*>`; failures name the animation and the target | yes, measured, never a text search for `@media` |
| 27 | cards | cards side by side (a box with its own border, fill or shadow, at least 80x40px, not a control) share a top and a height to 1px, grouped per row; where every card ends on a link or button, it sits the same distance from the bottom to 2px | yes, walks the DOM |
| 28 | cards | sibling cards start their leftmost visible letter at one inset from their own left edge; 2–24px apart is a slip; centred or right-aligned text is skipped | yes, walks the DOM |
| 29 | cards | no card inside a card inside a card; the sheet holding the page's `h1`, a text-only link and a map are not cards | yes, walks the DOM |
| 30 | words left, numbers right | words left and numbers right, grouping, quiet defaults, one rhythm between sections | judgement, not measurable — screenshot pass |
| 31 | type floor | body text (p, li, td, dd, blockquote with 20+ characters of its own text) that wraps to 2+ lines has a measured line pitch of at least 1.3x its font size (first line top to next line top; `line-height: normal` is measured, not assumed) | yes, walks the DOM |
| 32 | type floor | body text is 12px or bigger | yes, walks the DOM |
| 33 | type floor | no rendered line of body text holds more than 80 characters (counted per character with a Range, after a cheap width / half-the-font-size guess rules out narrow blocks); fails when two lines run long, or the only line does. Buttons, nav, labels, summaries and uppercase kickers are UI labels and skipped | yes, walks the DOM |
| 34 | type floor | body text letter-spacing is at most 0.05em; same UI-label exemption as row 33 | yes, walks the DOM |
| 35 | heading rhythm | every h1-h4 with an element before and after it in the flow: the gap above (to the previous sibling's box) is larger than the gap below (to the next sibling's box); equal fails; side-by-side or out-of-flow neighbours are skipped | yes, walks the DOM |
| 36 | phone edge margin | at widths up to 480px every body text line sits 12px or more from the left and right screen edge; above 480px, 16px. Measured on the text's own rects, so a card's padding counts; text inside a sideways scroller is skipped | yes, while scrolling the page |
| 37 | text hidden at rest | scroll the page in half-screen steps, settle (animations that end finish, cap 2s), then no text element in the middle of the screen has opacity 0 (own or an ancestor's) or `visibility: hidden` at every sighting: a scroll reveal that never fired. Dialogs, menus, tooltips, popovers, closed `details`, `aria-hidden`/`hidden` and panels a collapsed `aria-controls` button owns are hidden on purpose and skipped | yes, while scrolling the page |
| 38 | text covered | at the centre of an element's first text line, `elementFromPoint` returns the element, a child, a parent, or something that paints nothing there (transparent stretched links and invisible inputs); fails when a painting element (background, image, or other text) sits on top at every sighting. Skipped while a modal is open | yes, while scrolling the page |
| 39 | reduced motion at load | a fresh page with `reducedMotion: reduce`, watched from before the page scripts run: after the settle no animation loops forever, and no CSS animation or transition over 1ms started on its own during load (a recorder on `animationstart` / `transitionrun`, so a fade that already ended still counts). Row 26 covers what still runs after interaction | yes, own page per width |
| 40 | floating layers | hover then focus every button, link, tab, chip, table row, `[aria-describedby]`, `[data-tip]`, `[aria-haspopup]` (plus `hovers` in the config); a layer is a newly shown box, absolute or fixed, 40x20px or more. Fails when the layer catches the pointer over a control outside it that was clickable with the layer hidden (`elementFromPoint` both ways); a tip with `pointer-events: none` passes; while an `aria-modal` layer is shown, it and an empty `aria-hidden` scrim are exempt (a phone sheet covers the page on purpose) | yes, walks the DOM |
| 41 | floating layers | with that layer open, hover each control inside it and click its buttons (never a link): fails when a second new layer shows while the first is still shown | yes, walks the DOM |
| 42 | floating layers | the layer's words (2+ letters, numbers included) against its row's words (`tr`, `li`, `[role=row]` or the trigger's parent, the layer itself left out): fails when 3+ words and under 30% are new | yes, walks the DOM |
| 43 | cards | cards (row 27's definition) under one parent that wrap over several rows: the per-row counts differ by at most 1 | yes, walks the DOM |
| 44 | one theme | the background of `body` (or `html`) with `prefers-color-scheme` light and dark emulated is the same; `"dark": true` in the config passes it | yes |
| 45 | tap targets (Fitts), WCAG 2.5.8 | at phone width every visible control (button, field, select, tab, summary; a checkbox or radio by its label) is 44x44px or more; a link is 24px or more, or no other target's centre is within 24px of its centre (WCAG 2.2, 2.5.8); a link, label or summary inside a sentence is exempt (WCAG's inline exception); a button or a bare checkbox never is; an invisible `::before`/`::after` stretched past a small icon counts as its tap area, unless the icon hides its overflow and so cuts it off; an inline span acting as a button in a sentence (a word card) is exempt like a link | yes, walks the DOM |
| 46 | response time (Doherty) | up to 8 visible buttons, tabs and folds, spread over the page, are hovered, settled, then clicked for real: fails when the next frame comes more than 400ms after the click, nothing changes on screen within 400ms (DOM, attribute, script animation or scroll; a hover or press style does not count), or the first change comes later. At 390px in Chromium the clicks run on a 4x slower processor (phone speed); WebKit cannot be slowed. Never clicks a link, a button inside a form, the option already chosen, words like delete, send, pay, log out, or `noClick` | yes, runs last |
| 47 | video on phones | every `<video>` the run met (at load, in a dialog, after a click, including ones never put in the page) has a `poster`, `playsinline` at phone width, and `preload` none or metadata unless it autoplays, and no `<track>` child: iPhone Safari refused the whole video with one; draw captions in script | yes, from videos gathered through the run |
| 48 | video hosting | each of those video files answers `206` to a `Range: bytes=0-1` request: iPhone Safari will not play an mp4 from a host that ignores byte ranges. Run it on the live url too | yes |
| 49 | video on phones | at phone width each video file is at most `phoneVideoKB` (default 3 MB), read from `Content-Range` without downloading it | yes, phone widths only |
| 50 | performance | at phone width each visible image is at most `phoneImageKB` (default 400 KB) | yes, phone widths only |
| 51 | media and sound | no video plays with sound out of sight (hidden, inside `inert`/`aria-hidden`/`[hidden]`, or never in the page) at load or after any of row 46's clicks; one only scrolled past is fine. The run itself makes no sound: every media element is really muted, and the row reads the muted state the page set (Chromium also starts with `--mute-audio`) | yes, after each click |
| 52 | feedback contract | after one of row 46's clicks flips a button's `aria-pressed` or `aria-expanded`, its visible words (else its `aria-label`) must not still name the action the click just did: "Play" or "Show details" while pressed or open fails, "Pause" or "Close" while not pressed fails. A fixed name with no action word ("Sound", the WAI-ARIA toggle) and a menu button (`aria-haspopup`) pass. | yes, on row 46's clicks |
| 53 | rolling numbers | every element whose `data-count-to` (or `data-target`) is a number: each value its text shows is recorded while it is scrolled into view, while the tab is reported hidden and shown twice, and in Chromium while the page is frozen for 400 ms. Fails a value past the target in the counter's direction ("shows 461, target 384") or a last value that is not the target. | yes, prints only when the page has a counter |
| 54 | interruptible motion | in each group of sibling buttons or tabs that marks its chosen one (`aria-selected`, `aria-current`, `aria-pressed`), up to 3 groups: tap one, tap another 100 ms later, wait 2 s; the second must be chosen and its `aria-controls` panel shown. When it is not, one slow tap on it alone decides: chosen then = the quick tap was dropped (fail); still not = the marks do not follow clicks (skipped). Same never-click list as row 46. | yes, prints only when a group was tested |

Rows 20–25 run once, in Chromium, from `predeploy.mjs` — they measure cost and
reach rather than layout, so an engine comparison buys nothing. Their table,
with each assertion and failure message, is in the pre-deploy gate reference (`references/predeploy`).

Rows 1–9, 8b, 13–17, 26–29 and 31–54 run in **every installed engine** (default Chromium and
WebKit — WebKit is Safari's engine, the one that actually ships on an iPhone).
A table-cell wrap or a pill's clipped last letter that only happens in Safari
is invisible to Chromium alone — that's the reason WebKit runs by default,
not on request.

## Running it

```bash
# needs Playwright: npm i -D playwright && npx playwright install chromium webkit
node <path>/scripts/pagecheck.mjs http://localhost:5173/ --widths 390,1280 --engines chromium,webkit
```

If WebKit (Safari's engine) is not installed, pagecheck prints one warning
line naming the install command and keeps going with Chromium — it never
crashes for a missing browser.

Config file `pagecheck.json` next to where you run it, all keys optional:

```json
{
  "parts":       ["#weekstrip", ".hours-table"],
  "scrollers":   [".swipe-row"],
  "settings":    ["#size-picker"],
  "openers":     [".help-button"],
  "data":        ["/api/"],
  "loadingText": "loading|fetching",
  "loadWait":    8000,
  "ignore":      ["analytics"],
  "ignoreText":  [".skip-link"],
  "noClick":     ["#danger-zone"],
  "widths":      [390, 1280],
  "engines":     ["chromium", "webkit"],
  "shots":       "docs/_evidence"
}
```

Screenshots default to `<os tmp>/pagecheck-shots` (overwritten each run); the run prints the path before the summary line.

- `scrollers` is on top of an automatic rule: anything inside an ancestor with
  `overflow-x: auto`/`scroll` (a swipe row, a map) is already treated as a
  scroller and allowed to stick out — most projects need no `scrollers` at all.
- `openers` adds to the built-in opener selectors: `button.info`,
  `[aria-haspopup=dialog]`, `[data-opens]`. Whatever dialog appears after the
  click — `[role=dialog]`, `<dialog>`, or `[aria-modal=true]` — gets checked.
- A table whose every body row carries its own `<th scope=row>` label (a
  matrix/cross-tab, like an hour-by-metric grid) is not a record list and is
  skipped by row 7 — different rows are allowed different heights there by
  design.
- `ignoreText` lists selectors that rows 31–38 leave alone, with everything
  inside them (a skip link that shows on focus, a decorative ghost headline).
- `noClick` lists selectors row 46 never clicks, on top of its own skips (links,
  form buttons, the chosen option, delete/send/pay/log-out words). Name any button
  with a real effect when checking a live page.
- `phoneVideoKB` and `phoneImageKB` set the budgets for rows 49 and 50. Raise
  one only with a reason in the config next to it (a 4K showcase clip); the
  defaults are a 3 MB clip and a 400 KB picture on a phone.
- `data` says which request URLs count as "loading data" for row 16; default
  is any `fetch`/`xhr` request, whatever the URL.

Copy the file into the project, do not link it: the config is per project, and
the project should own the version it gates on.

## The calculation test (row 12)

Not shareable: the formulas differ per project. The rule is the shareable part —
**every scale that moves with a setting has a test that recomputes the original
calibration values and asserts the old answers still come out.** This is the
only failure a screenshot can never catch: the table looks right while the
numbers are nonsense.
