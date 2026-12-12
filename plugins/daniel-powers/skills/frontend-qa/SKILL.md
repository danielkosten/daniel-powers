---
name: frontend-qa
description: "Runs a post-implementation QA-and-fix loop over a web UI: measures the page with a shared script, drives headless Playwright Chromium and WebKit, documents bugs with screenshot evidence, fixes them in a verified loop, and never commits. Runs as a team of browser-equipped subagents that check each other. Use after a frontend change, before a deploy, or when the user says \"qa this\", \"test the app\", \"find frontend bugs\"."
---

# Frontend QA

An after-the-fact audit-and-fix pass over a web UI. This is **not** verify-as-
you-build; it is a separate pass over a whole change or app, run by subagents
that have browser tools (Playwright), so the finder is never the one who grades
the fix.

**It runs as a team, by default.** One agent checking one element at a time
passes pages that a person then finds half a dozen problems on by eye. The main
agent runs § Team run below; § A to G are what each agent in it does.

## Team run: main dispatches, agents check each other

A subagent cannot start other agents, so the main agent runs this. Every
dispatched agent is a subagent with browser tools; name its mode (lens N,
check, fix, verify) in the first line of its brief.

1. **Measure once.** Main runs `scripts/pagecheck.mjs` at 390 and 1280, both
   engines, on every page in scope, and saves the output to
   `qa/<date>/pagecheck.txt` in the project.
2. **Lenses, in parallel.** One message, one browser subagent per lens in
   [`references/lenses.md`](references/lenses.md) (lens 6 only for data
   pages), each in **lens mode**: find, never edit. Each gets the url, the
   pages, the pagecheck output path and its lens number, and writes
   `qa/<date>/lens-<n>.md`: a verdict for every rule its lens owns, and an
   `ISSUE-NNN` for every fail. When the machine's load refuses a dispatch,
   start the remaining lenses as the first ones finish; never drop a lens to
   fit.
3. **Cross-check.** A fresh browser subagent in **check mode** gets every lens
   file and does what lenses.md § The cross-check says. A lens with an
   overturned pass runs again, once.
4. **Fix.** The confirmed findings go to one fixer (an implementer subagent,
   or one browser subagent in fix mode for small UI fixes), per § C to E. Two
   fixers never share a file.
5. **Verify.** A fresh browser subagent in **verify mode**, never the fixer,
   re-tests every finding (`verified` / `still-failing` /
   `regressed-elsewhere`), re-runs pagecheck, and screenshots every page at
   both widths. Anything not verified goes back to step 4; stop after three
   rounds and report what is left.
6. **Main checks last.** Main runs pagecheck itself and looks at the verify
   screenshots before it says anything is fixed, then reports per § F with
   the rule-by-lens verdict table.

**Solo run** (one agent doing A to G alone) only for a re-check of a fix
already verified by a team run in the same session.

**Brief each agent** the way you would brief a colleague: at most about 40
lines, at most six prescribed commands, one concern. Give the target URL, numbered
acceptance bullets (the agent returns a per-bullet answer), any known-bug
context, and, if the slice already shipped and only verification is wanted, an
explicit "do NOT change code beyond small UI fixes".

**The bar being audited against is [`product-ux`](../product-ux/SKILL.md)**, not
general taste. Its state matrix is the reason `references/qa-checklist.md`
§ States exists: drive the non-happy states deliberately rather than only
clicking the happy path.

Run order. Copy it into the run notes and tick it off:

```
- [ ] A  scope the run, A2 auth and target
- [ ] B  pagecheck, then the manual pass; log each finding when found
- [ ] C  triage every finding
- [ ] D  fix loop; a discarded fix goes back to C as deferred
- [ ] E  check the safety cap after every fix
- [ ] F  report and route
- [ ] G  predeploy before a deploy and --live after it; a FAIL returns to D
```

## A · Scope the run

- Expect an **uncommitted working tree**: QA runs after a slice is implemented
  but before the change is committed, so the slice's own changes are
  uncommitted, and that is normal. Your fixes join that same uncommitted set;
  the user commits the lot afterwards (see `commit-pr`). You never commit.
- **Diff-aware by default.** With no explicit target, read the branch diff
  (`git diff main...HEAD`), map changed components / routes / views to the
  pages they affect, and test only those. An explicit "qa the whole app" tests
  every route.
- Locate the running app: check common dev ports, or the project's
  discovered `e2e` target (§ A2) if the brief names a deployed URL. If
  nothing is running locally, ask the user to start it.
- Viewports: mobile 390, desktop 1280, the same two widths `pagecheck.mjs`
  uses. Test both, every page.
- **App with logins or user data, at first launch or after a login change:**
  also run the attack test in `references/strix.md` (read it first). A local
  or staging copy only; a deployed URL needs the user's yes first.

## A2 · Auth and target

Before reporting BLOCKED on auth, look for a project-provided QA auth
affordance, in order, and stop at the first hit:

1. Project `CLAUDE.md` / `AGENTS.md`: grep for `qa`, `admin`, `e2e`,
   `playwright`, `fixture`.
2. `docs/testing/*.md` (or `docs/qa/*.md`): a runbook naming the fixture and
   commands.
3. `package.json` scripts matching `e2e*` / `test:e2e*`: run those rather
   than hand-rolling a browser session.
4. `test/**/*fixture*`, `test/**/*auth*`, `test/**/*admin*`: an exported
   Playwright fixture to import.

Do not report BLOCKED on auth before all four steps come up empty. If they
do, say exactly what you searched and what was missing, then report BLOCKED
with a concrete suggestion (for example "add a `qa` test-auth fixture and
document it in `CLAUDE.md`"). An honest BLOCKED beats a forced pass. **Never
work around auth**: no forging tokens, no editing prod config, no relaxing prod
auth guards, no committing credentials. If the only way in is one of these,
that is BLOCKED, not a workaround to take.

**Target.** Default localhost. A project may expose a deployed target (an env
var and/or a distinct script); use it when the brief names a deployed URL.
A deployed target is **READ-ONLY**: GET/HEAD navigation only, keep any
project write-guard on, never click a mutating control (approve / reject /
save / delete) against real data. The § D fix loop stays localhost-only: a
remote finding routes to `to-issues`, never a direct edit.

**Credential hygiene.** Never print, log, or screenshot a token or credential,
not even truncated. Prefer short-lived credentials; confirm any on-disk
credential cache is gitignored before using it.

## B · Explore and document

**Start with the shared measurement pass**: copy `scripts/pagecheck.mjs` into
the project (it needs Playwright: `npm i -D playwright`, then
`npx playwright install chromium webkit`) and run
`node pagecheck.mjs <url> --widths 390,1280`. It runs in both Chromium and
WebKit (Safari's engine) by default, and settles the measurable rules
(sideways scroll, overflow, row heights, table heights, hover movement, scroll
on a setting change, the dialog check, the phone-keyboard check, clipped
text, never-ending loading, settings survive a reload; the full list is in
[`references/pagecheck.md`](references/pagecheck.md)) in one command, so the
manual pass below spends its time on what a script cannot judge and never
re-checks what pagecheck already covers. Every FAIL line it prints is an
`ISSUE-NNN`.

**Assert rules the engine cannot hide, not only rendered pixels.** A wrapped
table cell showed on an iPhone at every width and in headless Chromium at
none, because Safari measures text marginally wider: a height comparison stayed
green while the bug shipped. Where a rule can be read off the computed style
(`white-space`, `overflow`, `position`), read it; keep the pixel measurement as
the second net, never the only one.

Then drive **headless Playwright Chromium**: it gives the console-error access
this fix loop needs and runs fast. Per page: load the url, screenshot desktop
(1280) and mobile (390), capture the DOM, read the console for errors. Walk the
per-page checklist in
[`references/qa-checklist.md`](references/qa-checklist.md). A **co-present
visual pass** (the user watching: light/dark, viewport feel) is the one time to
reach for a headed browser instead.

**A complaint becomes a check before it becomes a fix.** When the user reports
something about how a page looks or behaves ("it shakes", "the menu pushes the
page", "the column runs through the header"), write the measurement that
reproduces it first, run it, and show the number: "the menu pushes the page
down 244 px, dragging the slider changes the page height by up to 158 px". Then
fix, then run it again. Put the measurement in `pagecheck.mjs` with a row in
`references/pagecheck.md`, and the rule in the project's UI rules, in the same
change. That is the only way a preference survives the session: a rule with a
measurement is enforced on every later UI edit, a rule that is only written down
is read once and forgotten. The same check then runs on every other page for
free.

**Interactions are part of the pass, never an extra.** pagecheck row 19b drags
every slider, flips every radio and toggles every header menu, and fails when
the page height, the control's own position or the scroll offset moves by a
pixel. It cannot see what it cannot find, so for anything else that reacts to
the visitor (a play button, a tab strip, an accordion, a live readout) do the
same by hand: snapshot `document.documentElement.scrollHeight` and the
control's `getBoundingClientRect().top + scrollY`, operate it through every
state, compare.

**Judge the phone as its own design.** After the measurements, walk the page at
390 and ask per block whether it was adapted or only narrowed: is the menu one
tap and does it open over the page, can every table be read without sideways
scrolling, do formulas and figures still read, is there a way back without the
browser's own button (an installed web app has none), does a hover-only
affordance have a tap equivalent. Each "only narrowed" is an `ISSUE-NNN`,
severity Medium or higher.

Document each finding **immediately** when found, never in a batch. Record:
`ISSUE-NNN`, severity (Critical / High / Medium / Low), category, repro steps,
screenshot path.

## C · Triage: what to fix, what to route

Sort findings by severity, then classify each:

- **Fix now**: trivial-to-moderate AND inside the change under test, so loop D.
- **Tag `-> to-issues`**: small but outside this change's scope; a clean
  surgical issue. Record it for the main agent to route; you do not open it.
- **Tag `-> shape`**: large, architectural, or needs a product call / PRD.
  Record it for the main agent; do not fix.

When unsure between an issue and `shape`, prefer `shape`: it owns the
issue-vs-PRD fork.

## D · Fix loop

For each "fix now" finding, in severity order:

1. **Locate**: grep the error / component; find the source file(s). Touch only
   files tied to this issue.
2. **Fix**: read the context, make the **minimal** fix. No refactor, no
   unrelated "improvements".
3. **Re-test**: re-open the affected page in headless Playwright, re-screenshot,
   re-check the console (a clean console is part of the fix).
4. **Classify**:
   - `verified`: re-test confirms the fix, no new console errors.
   - `best-effort`: applied but could not fully verify; say so explicitly.
   - `discarded`: regression or new error. Discard the edit in place
     (`git checkout -- <file>` / `git restore <file>`; this drops an
     *uncommitted* change, not a commit), mark the finding **deferred** and
     tag it `-> to-issues`.

You **never** run `git commit`, `git push`, or `git revert`. Fixes stay in the
working tree, and the human commits.

## E · Safety cap

Stop the fix loop and report if any holds:

- 15 fixes applied in one run (hard cap);
- two consecutive `discarded` outcomes;
- a fix would touch a file outside the change's affected surface.

A capped run is not a failure: it is the signal that the rest belongs in
`to-issues` / `shape`.

## F · Report and route

Write `qa-report-<date>.md` to the project's `docs/` or `tasks/` dir: a
per-issue record with ID, severity, category, repro, screenshots, and for fixed
issues the files changed plus `verified` / `best-effort` status.

End with a BLUF: pages tested, N fixed (verified / best-effort), N deferred.
List every non-fixed finding tagged `-> to-issues` (surgical) or `-> shape`
(large). **The main agent does the routing**; a QA subagent has no way to
spawn other agents. Relay the result BLUF-first: PASS / FAIL / FIXED-N-BUGS,
then the per-bullet answers and evidence paths.

## G · The pre-deploy gate: run before the deploy, and again after it

`pagecheck` settles how the page looks. It says nothing about what the page
costs, who can read it, or whether visitors get the file you shipped.
Those are the checks in [`references/predeploy.md`](references/predeploy.md),
implemented by `scripts/predeploy.mjs` (plain node + Playwright + axe-core:
`npm i -D playwright axe-core`). Copy it and `pagecheck.mjs` into the project
together, fill in `predeploy.json`, run:

```bash
node predeploy.mjs http://localhost:8080/       # before the deploy
bash deploy.sh                                  # your own deploy step
node predeploy.mjs https://example.com/ --live  # after, against the real url
```

| Gate | Fails when |
|---|---|
| Above the fold, 390x844 | header over 280px, or first content below y=400 |
| Nav wraps | a `<nav>` scrolls sideways, or a link sits off-screen at 390px |
| Axe, 390 and 1280 | any violation at all, contrast included |
| Third-party weight | non-first-party scripts over 60 KB compressed, listed per origin |
| Cache-busting token | a file's contents changed and its `?v=` did not |
| Sibling assets | a stylesheet, script or font is referenced by some pages and not others |
| Page checker | any pagecheck finding, at 390 and 1280 |

**The deploy's own success output is never the evidence.** It reports what was
sent, never what a visitor receives. A CSS/JS fix was deployed, verified
"live", and served to nobody for a week because `app.js` changed while its
`?v=` did not and the CDN honoured a `max-age=604800` (`cf-cache-status: HIT`,
`age: 2484`). Only the post-deploy run against the live url catches that. A run
whose `--live` pass has not happened is a deploy that is not done.

A FAIL before the deploy: fix it (§ D) and run again; do not deploy until it
passes. A FAIL on `--live`: fix, redeploy, run `--live` again.

**A page with video or phone-first media: open the live url on a real iPhone**
(yours, or ask the user) and play every clip before saying "done". Playwright
WebKit is not iOS Safari: on one video page every headless check passed for two
days while every iPhone showed a black box
([`references/video-playback.md`](references/video-playback.md)). If no phone
test happened, the report opens with "not tested on a real phone".

## Verify

- Every fix has a re-test screenshot; a code diff is not verification.
- Every `verified` claim names the check that passed.
- The `--live` predeploy run happened after the deploy, and its output is
  pasted into the report, not summarised, not claimed.
- `git diff` shows every fix in the working tree, and `git log` shows nothing
  new committed by this run.

## References

- [`references/qa-checklist.md`](references/qa-checklist.md): the per-page QA
  checklist.
- [`references/lenses.md`](references/lenses.md): who checks what in the team
  run.
- [`references/pagecheck.md`](references/pagecheck.md): the measurement list,
  one row per rule, and how to configure `pagecheck.json`.
- [`references/predeploy.md`](references/predeploy.md): the pre-deploy gates,
  each with its assertion, its failure message and the measured number behind
  it.
- [`references/strix.md`](references/strix.md): the live attack test for apps
  with logins, and its hard limits.
- [`references/video-playback.md`](references/video-playback.md): what breaks
  when a page plays video (HLS in Chrome, phone sound, headless tests), and
  the check for each.
- Routing exits, run by the main agent on the findings this pass reports:
  [`to-issues`](../to-issues/SKILL.md) and [`shape`](../shape/SKILL.md). For a
  whole-app readiness audit with a scorecard, use
  [`ux-product-audit`](../ux-product-audit/SKILL.md). A backend-only target
  (no UI) is the wrong flow.
