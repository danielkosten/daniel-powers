# Micro-interactions: every tap answers, nothing is left to guess

Read this while building any control, animation or media surface. The goal: take the user by
the hand so that nothing is up for discussion or hard to interpret, with feedback while the
page is used. Each rule names its check. "pagecheck N" is a row in
`../../frontend-qa/references/pagecheck.md` that fails on its own; "review" means the reviewer
and the QA pass look for it, with no script yet.

## Contents

- The feedback contract
- Patterns: adopt, adapt, skip
- Motion that explains
- Media on phones
- Bugs that came back, and their checks

## The feedback contract

Every control has five states, and the user sees each one:

| State | What the user sees | Check |
|---|---|---|
| Idle | It looks tappable: a button shape, an icon with a label, or a small idle motion when the whole page is a toy (see Anticipation) | review |
| Pressed | A change at once, under 100 ms: `scale(.98)` or a colour | pagecheck 8 (hover moves nothing) |
| Busy | Past ~300 ms, a spinner next to the label that stays; clicks ignored | pagecheck 16 (no endless loading) |
| Done | A check or a "Copied"/"Saved" word at the button itself, then back to idle after ~1.5 s | pagecheck 46 (a visible answer within 400 ms) |
| Failed | The reason at the control, with the way out ("Code is 6 digits") | review |

- **The label says what is true now.** A play button reads "Pause" while playing. A tile that
  opens YouTube says "Watch on YouTube", not "Tap to zoom". (both shipped wrong once.)
  pagecheck 52 fails a toggle whose words still name the action it just did; a wrong destination
  ("Tap to zoom") is review.
- **A disabled control says why**, on a line next to it. Before the request starts, keep a
  submit enabled and say what is missing when it is pressed.
- **A hint leaves once it has been used.** A tap hint over a video hides on Play. A "drag me"
  hand hides after the first drag. (a left-over hint hand confused users.)
- **Nothing the user did is silently undone.** A loop that restarts must not overwrite a value
  the user just chose (a button state was overwritten 40 ms later).

## Patterns: adopt, adapt, skip

From common lists of interaction patterns. Adopt means use it where it fits; skip means do
not build it.

| Pattern | Call | How |
|---|---|---|
| Button turns into spinner, then check | adopt | The busy and done rows above |
| "Copied" for a second, then back | adopt | Word swap at the button, ~1.5 s, `aria-live="polite"` on the label |
| Grey button that says why it is grey | adopt | A line next to it says why |
| Shake on a wrong code | adopt | 3 shakes, 8px, 300 ms total, plus the reason in words; never the shake alone. Off under reduced motion |
| Hold to confirm, filling while held | adapt | Only for a destructive act that cannot be undone and has no Undo. Prefer Undo (product-ux § F2: undo beats confirm) |
| Slide to confirm | skip | Hold or Undo does the same with less to learn |
| Heart that pops, with a buzz | adapt | One pop (scale 1 → 1.2 → 1, 250 ms) on a like or save. `navigator.vibrate` works on Android only; iPhone has no web vibration, so never rely on it |
| Grows into the next screen | adopt | View Transitions or a FLIP transform from the tapped card |
| Plus button that opens three actions | adapt | Only on phones with 3 or more creation actions; the actions fan out from the button and close on outside tap or Escape |
| Switch that slides with a bounce | adapt | Slide yes. Bounce only on a playful marketing page; a tool switch does not bounce |
| Liquid glass button | skip | Costs legibility and performance for no gain |
| Rolling numbers | adopt | Count up to the real figure and stop on it exactly. Put the figure in `data-count-to` so pagecheck 53 can hold the counter to it; see "Bugs that came back" |
| Staggering | adopt | 120–170 ms between items, on playful or marketing pages |
| Shared element transition, morph | adopt | Same as "grows into the next screen" |
| Origin awareness | adopt | A menu, popover or sheet grows from the control that opened it (`transform-origin` at the trigger) |
| Scroll snap | adopt | Sideways card rows on phones (`base.css`); never the whole page |
| Squash and stretch, exaggeration | skip in tools | Delight for a marketing page only, once, not in a loop |
| Rubber banding, fling | adopt where you drag | the browser's own scroll already does it |
| Labor illusion | adapt | Show the real steps of a real wait ("Reading 3 files... Checking prices..."). Never invent steps or a fake percentage |
| Doherty threshold | adopt | pagecheck 46: a visible answer within 400 ms |
| Anticipation | adopt | A small idle motion (a nudge every few seconds, stops after the first tap) tells the user "tap me". |
| Skeleton screens | adopt | For a known layout that loads past ~300 ms; reserve the space |
| Fitts's law | adopt | pagecheck 45: 44px targets on phones |
| Von Restorff | adopt | One primary action per view, the only one in the accent colour |
| Change blindness | adopt | When something changes away from where the user looks, mark it: a pulse, a highlight that fades, a count badge |
| Interruptible motion | adopt | A tap during a transition takes effect at once, or is kept and runs when it ends (a pending switch); it is never dropped. Use CSS transitions or `element.animate`, never a chain of `setTimeout`s. Mark the chosen control (`aria-selected`, `aria-current`, `aria-pressed`) so pagecheck 54 can tap through it |
| Peak-end rule | adopt | Plan the best moment and the last screen: a result, a thank-you, a clear next step |

## Motion that explains

- Motion says where a thing came from and where it went. A swap with no motion makes the user
  look for what changed (change blindness).
- Channel or page switches: 300–500 ms, ease-out, interruptible (pagecheck 54).
- A counter rolls, it never jumps.
- A playing demo has a Pause, and the Pause says "Pause".
- Under `prefers-reduced-motion`, everything stops: no animation or transition over 1 ms
  (pagecheck 26 and 39). The end state shows at once.

## Media on phones

- **A pair of clips becomes a story on phones**: one clip full width, tap or swipe for the next,
  thumbnails of the others along the bottom. Side by side stays for wide screens.
- Phones get lighter files: pagecheck 49 and 50, and `../../frontend-qa/references/video-playback.md`.
- A video is "done" only after it played on a real iPhone (`frontend-qa` § G).

## Bugs that came back, and their checks

Each of these was found by a reviewer on a real page and flagged as likely to recur.

| Bug | Rule | Check |
|---|---|---|
| A count-up of a real figure overshot it (461 bookings for 384) when an old loop's timers ran late | Clamp to the target, give each loop an id that old timers check, and put the figure in `data-count-to` | pagecheck 53 |
| Sound played 0.9 s after leaving a channel: media stopped only after the exit animation | Stop media and loops first, then animate out | pagecheck 51 |
| Sound kept playing behind a dialog | Opening a dialog pauses every video behind it | pagecheck 51 |
| Only one dialog's videos stopped on tab hidden | One global handler stops every `<video>` on `visibilitychange` and `pagehide` | review |
| Buttons added inside a `role="img"` area went unheard by screen readers | `role="img"` only on parts with no controls; re-check when controls move in | review |
| A greeting cycling every 2.6 s inside `aria-live` talked over screen readers | Autoplaying text is never inside an `aria-live` region | review |
| A CSS rule after the reduced-motion block won on source order, so motion ran | Put the reduced-motion block last, or use `!important` in it | pagecheck 26 |
| An iframe covered its own fallback link | The fallback sits outside the frame, visible when the frame fails | review |
| A check took its expected value from the page's own state, so it always passed | Expected values come from the source (facts, content file), never from the page | review |
