# Product UX: where each rule came from

The story behind the rules in `SKILL.md`, with the measured numbers. SKILL.md
carries each rule; this file carries why. Read it when a rule seems arbitrary or
when proposing to change one. Each rule was found on a real page by a person
reading it, not by a passing gate.

## Contents
- A · The default view
- B · Never a blank page
- B · Worst content
- B · A control never shakes
- C · Pop-ups
- F3 · Numbers, settings and names

## A · The default view

- **The default view already answers the user's question.** Found one by one
  on a weather-style planning page: the first usable hour was preselected, not
  12:00; the hour picker opened at "now"; after sunset the page opened on
  tomorrow, not a day already over. Whatever the user picks then drives every
  block under it on the page ("when I select Monday I want the Today block to
  show Monday"). One selection, one source of truth, read by the whole page.

## B · Never a blank page

**Never a blank page, never an endless spinner.** A page was blank on the
phone while loading, "fetching..." spun forever, and phone and laptop showed
different numbers because each held its own cached copy. The user's brief was
to show data immediately on startup and load the refreshed data in the
background, so it is never empty. Render the last saved data at once, fetch
fresh in the background, swap it in, and show one small "updated x min ago."
Old data or a plain error within seconds, never a blank screen or a spinner
with no ceiling. Verify with pagecheck's never-ending-loading check.

## B · Worst content

**Design for the worst content, not the pretty example.** A screen is a slot
that many values pass through. Try every part with the longest name, the biggest
number, the brightest image and the item that lacks a feature. A long place name
did not fit a button that a short one fit. Verify: pagecheck's longer-label
check stretches every label in a control row by half.

## B · A control never shakes

**A control never shakes the page it sits on.** A reader's complaint: "the page
kind of shakes up and down, this is very ugly". A slider drove a sentence that
wrapped to a second line mid-drag (page jumped 158px); a menu inside the sticky
bar pushed the page down 244px. Reserve the height of the longest state, and
open menus over the page, never inside the flow. Verify: pagecheck's
controls-do-not-shake check drags every slider, flips every choice and opens
every header menu.

## C · Pop-ups

- **A pop-up is locked, short, and keyboard-safe.** A page scrolled behind an
  open dialog and the map showed through it; on the phone the dialog jumped
  when the on-screen keyboard opened and sat too high, with too much in it. The
  background never scrolls while a dialog is open, the dialog fits the screen
  with the keyboard open, a text box inside it opens the keyboard only on tap
  (no autofocus on a phone), and secondary choices fold behind a toggle
  instead of adding to the dialog's height. Verify with pagecheck's dialog
  check and phone-keyboard check.

## F3 · Numbers, settings and names

Every rule here is a bug that shipped on a page a person then read, and every
one of them was found by that person, not by a green gate.

1. **Never advise a value the user does not have.** A page recommended a 16m
   kite; the user's biggest is 13m. Any recommendation is clamped to what the
   user owns, and that limit is a setting, never a constant in the source.
   **The moment a value decides an outcome, it belongs in the UI and in
   `localStorage`.** An installed web app (added to the phone's home screen)
   keeps that promise across launches too: one such app fell back to its
   default location on every open because nothing restored the saved setting.
   Every choice the user makes is saved and restored on the next open. Verify
   by changing a setting, reloading the page, and confirming the value held.
2. **A threshold that follows a setting follows it all the way.** One bound was
   made relative to a size setting and the rest stayed hard-coded: with a small
   size every hour above the floor jumped to "perfect", with a large one a
   whole band vanished. If one bound scales, they all scale in the same unit.
   Verify by recomputing with the original calibration values: the old answers
   must come back out unchanged.
3. **One floor for the whole page.** A label read "moderate" over a cell whose
   own number said 0%. Every row that issues a verdict reads the same bound
   from the same place, so a word can never disagree with the figure under it.
4. **Measure whether a number carries information before giving it a row.**
   A gust figure was a flat 1.4x the wind (median over 485 daylight hours), so
   it repeated the wind column and said nothing. The difference (`+9`) did. A
   constant ratio is a legend entry, not a column.
5. **Scannability over completeness.** "too little" appeared in 14 cells; a
   reason repeated in nearly every row is noise. Show a reason only where it
   surprises, and put the common case in the legend or the help window.
6. **Overview beats detail, at every width.** A week bar sat behind a
   `max-width` media query and was invisible on desktop. An overview that helps
   on a phone helps on a desktop. Verify per width that each fixed part exists
   **and is visible** (offsetWidth and offsetHeight both above 2px). "Present
   in the DOM" is not "on screen".
7. **Changing a setting never scrolls the page.** `scrollIntoView` on a cell
   moves the window as well as the strip; set `scrollLeft` on the scrolling box
   itself. Verify that `scrollY` is identical before and after the change.
8. **One name per thing, everywhere.** The same number was "chance you can go"
   in the table and "session chance" on the day card. Pick the word once and
   sweep every surface, including labels, help windows and legends.
9. **The QA list iterates over the DOM, never over a list you maintain.** Walk
   every element of the class (`document.querySelectorAll('button.info')`)
   instead of a fixed set of ids, so a row added tomorrow is checked tomorrow.
   This is what caught a "window sure: CLOSED" label that a hand-kept list had
   never named.
10. **A number in a data table never wraps.** `0.8 m` broke onto two lines while
    `0.7 m` beside it fit on one, so the row ran crooked. Put `white-space:
    nowrap` on the cell; a column too narrow for its own content is a column
    width problem, never a line-break problem.
11. **When a rendering bug only appears in the user's browser, assert the rule,
    not the pixels.** That wrap reproduced on an iPhone at every width and in
    headless Chromium at none: Safari measures text marginally wider. A height
    comparison would have stayed green forever. Read the computed style back
    instead (`getComputedStyle(td).whiteSpace` must contain `nowrap`) so the
    check holds regardless of engine. **Any guard that can only fail in an
    engine you do not run is not a guard.** Safari is a target, not an
    afterthought: this rule and a Safari-only pill that clipped its last
    letter are why pagecheck runs WebKit (Safari's engine) alongside Chromium
    by default. A page is not verified until both engines pass at both widths.
12. **Decimals follow the page's language.** `0.8 m` on a page whose language
    writes `3,4` two rows up. One formatter, used everywhere a number reaches
    the screen.
13. **A label says what the number is a number of.** Several labels each took
    three or more rounds to fix because they named nothing: "does not say % for
    what? Something vague has no use." A percentage names its event and its
    threshold in the label itself; an invented word gets replaced by the
    everyday one; if a number still needs an `(i)` to be understood at all,
    rename it before adding the help button. Round for humans too: a grade
    showed as `6,265151515151515`. Grades round to .5, speeds to whole numbers.
    **A button says what happens when you press it.** "Add to cart · $7.80"
    beats "Add to cart": the doubt is gone before the click. Same rule as the
    percentage, applied to actions.
