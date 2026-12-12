# QA lenses: who checks what

One QA agent walking a page element by element tends to pass a page with a few
fixes, and then a person finds half a dozen more problems by eye in one sitting.
Those problems live where two parts meet, or in how the page reads as a whole.
So the pass is split into lenses: each agent hunts one kind of problem across
every page, and a separate agent checks their work.

## The contract that keeps this file in step with the rules

- **The rules are read, never copied.** Each lens reads
  [`../../product-ux/SKILL.md`](../../product-ux/SKILL.md) in full at the start
  of its run, plus the project's own UI rules or design system if it has one,
  then judges the rules listed under "Owns". A rule's wording changed today is
  the wording judged today.
- **Every rule has one owner.** Each section of `product-ux` and each of the
  project's own numbered UI rules appears under exactly one lens's "Owns". When
  a rule is added, add it to a lens in the same change.
- **A lens returns a verdict for every rule it owns**, never only its failures:
  `pass` with the evidence (pagecheck row, screenshot, measurement), `fail`
  with an `ISSUE-NNN`, or `n/a` with the reason. A rule with no verdict is a
  rule nobody checked.
- **A pass covers every instance, never a sample.** Every tab, every hover
  card, every row, both widths, with the count checked ("1,036 texts, 0
  hits"). A lens that passes rules from samples will miss what a full read over
  all text finds.

## The lenses

### 1 · Layers and interaction
Owns: `product-ux` F; the project's rules on pop-ups, hover cards, layering and
controls that move the page.
Every floating thing against everything under it. Open each hover card,
tooltip, popover, menu and dialog, then try to click every control it sits
near; open everything inside it; close it with Escape, with a click outside
and with its own button; check focus returns to the opener. On a phone, every
hover has a tap that does the same. Pagecheck rows 8, 8b, 10, 19b, 40, 41.

### 2 · Information value and words
Owns: `product-ux` D and F3 (rules 3 to 5, 8, 12, 13); the project's rules on
labels, legends and what a row may say.
Does each part say something? Read every hover card against its row, every
chip against the source it opens, every label against its figure. Flag what
only repeats, a number that disagrees with the same number elsewhere, two
names for one thing, raw ids or codes as labels. Pagecheck rows 2, 11, 42.

### 3 · Layout grid
Owns: `product-ux` F3 (rules 6, 10); the project's rules on edges, sizes,
spacing and type scale.
Edges, sizes and spacing. Rows level, columns aligned, chips at one height
across sibling cards, gaps from one spacing scale, type from one type scale,
grids that fill rows evenly. Measure with `getBoundingClientRect`, never by
eye. Pagecheck rows 6, 7, 18, 27, 28, 29, 31 to 36, 43.

### 4 · Scan test
Owns: `product-ux` A; the project's rules on hierarchy and emphasis.
Read each full-page screenshot as a stranger with five seconds per block. Write
down, per block, the one number or verdict a reader takes away; a block where
that is unclear is a finding. Flag any row holding more than a label, a value,
one tag and one chip, and any block where everything is emphasised. This lens
judges from screenshots, so it states what it saw in words, quoted.

### 5 · States and environment
Owns: `product-ux` B, C and E; the project's rules on phones, dark mode,
motion and accessibility.
Everything but the happy desktop: phone at 390 judged as its own design,
Safari (WebKit), keyboard only, touch, dark mode on the computer, reduced
motion, empty data, missing data, a failed load, a label twice as long, a
refresh mid-task. Pagecheck rows 3 to 5, 9, 13 to 17, 19, 26, 37 to 39, 44,
plus `scripts/predeploy.mjs` before any deploy.

### 6 · Data and sources (data pages only)
Owns: `product-ux` D, E and F3.
For a page that shows figures from data: totals equal the sum of their lines,
every figure matches its source file or table, every source link opens the
right place, nothing is `NaN`, blank or a placeholder. Read the data the page
loads and compare it to the rendered text. Skip, and say so, when the page has
no data behind it.

### The cross-check (always runs, never a lens)
Owns: the verdict table itself.
Gets every lens report. Re-runs every finding's repro and marks it `confirmed`
or `rejected`. Picks three `pass` verdicts per lens and re-tests them its own
way; one overturned pass sends that lens back for a full re-run. Merges
duplicates, and lists anything two lenses judged differently.
