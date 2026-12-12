---
name: ux-product-audit
description: "Runs a whole-app UX audit from a first-time user's perspective: discovers routes and journeys, verifies them in headless Playwright against the product-ux bar, records findings with acceptance checks, and emits a scorecard comparable across runs. Use when the user asks for a full UX audit, a readiness check, or \"is this ready\". Not for QA-ing one change (that is frontend-qa)."
argument-hint: "[base-url] [optional focus or persona]"
---

# UX Product Audit

Audit the running application at `$1` as a real first-time user would. The optional focus/persona is `$2`. The question is whether a new user can understand the product, find their way around it, complete the important jobs, recover from errors, and experience a responsive, trustworthy application; green automated checks alone do not answer it.

**The bar is `product-ux`** ([`../product-ux/SKILL.md`](../product-ux/SKILL.md), the UI floor). Audit against its sections, don't restate them:

- §B state matrix — all nine states per screen, recorded in the scorecard as implemented / missing / not-applicable;
- §C never lose the user's work — refresh mid-form, navigate away during a long job, fail mid-submit; input and job progress must survive, and a local draft is never presented as saved;
- §D AI/heuristic/imported values are suggestions with a confirm-or-fix affordance, never plain fields.
- §F3 the screen does not contradict itself: no recommendation outside the user's own settings, one floor per page so no label disagrees with its own figure, thresholds that scale with a setting scaled all the way, one name per thing across every surface.

**When to use vs alternatives:** QA one change's affected pages and fix small bugs -> `frontend-qa`; build/verify as you go -> `product-ux`. This skill is the periodic deep pass over the whole app (or the `$2` focus). A full run is expensive — every route × two viewports × keyboard pass — so scope with `$2` for routine runs and save the full sweep for pre-release.

## Operating rules

- Work only against the supplied/local environment. Never use production mutation endpoints, real payments, real email/SMS sending, destructive actions, or irreversible third-party operations. A deployed target is READ-ONLY: navigation only, never a mutating control against real data.
- Use test accounts, seeded data, or mocks whenever an interaction causes writes. If safe test data is unavailable, inspect the UI and code, document the exact blocker, and do not claim the flow passed. Auth discovery order and the never-work-around-auth rule: `frontend-qa` § A2.
- Do not call a page/feature "working" just because a button can be clicked. Verify the expected visible state, URL/state change, and relevant success/error feedback.
- Never silently weaken assertions, delete tests, hide errors, add arbitrary waits, or change product requirements only to obtain a pass.
- Make small, clearly justified fixes for reproducible defects. Fixes stay in the working tree: **never commit**. Ask before changes that alter product scope, information architecture, copy strategy, database schema, authentication/authorization, analytics, payments, or external contracts.
- Drive **headless Playwright Chromium**. Prefer user-facing locators: accessible role, name, label, placeholder, or test id. Take a fresh accessibility snapshot after every navigation/state-changing action.
- Record evidence for every finding: route/viewport, exact repro steps, expected vs actual, severity, screenshot/snapshot/trace path where available, and the test added or updated.

## Phase 0 — Read the product

1. Read `README`, `package.json`, router/navigation files, app entry points, existing Playwright tests, and any product docs.
2. Identify how to start the app and use the existing project run recipe if one exists. If startup is ambiguous, document the missing prerequisites and stop; do not guess environment variables or bypass authentication.
3. Determine:
   - personas and authenticated roles;
   - the primary jobs-to-be-done and conversion/activation flows;
   - all routes from the router, sitemap, navigation, links, and redirects;
   - data-dependent, empty, loading, error, permission-denied, and mobile states;
   - risky operations and integrations.
4. Create `artifacts/ux-audit/coverage-matrix.md` before testing. Include every discovered route/journey and one status: `PASS`, `FAIL`, `BLOCKED`, `NOT TESTED`, or `NOT APPLICABLE`.
5. State the test boundary up front. "All features" means all discovered, safely executable flows in this environment; it never means unobserved backend behavior, inaccessible roles, or external providers were proven correct.

## Phase 1 — Discover as a first-time user

Use a clean browser context (no cached state) at desktop (1280) and mobile (390) widths, the same two widths `pagecheck.mjs` uses. Start at the landing/root route rather than deep-linking.

For each public route:

1. Inspect the title, visible hierarchy, main navigation, footer, calls-to-action, and accessibility snapshot.
2. Ask: What is this page for? What can I do next? Is the primary action clear without reading everything?
3. Follow every meaningful visible navigation link, menu item, breadcrumb, tab, pagination control, card CTA, logo, footer link, back action, and internal redirect.
4. Check that destination URL, page title/heading, selected navigation state, scroll/focus behavior, and browser Back/Forward behavior make sense.
5. Detect dead ends, duplicate/confusing CTAs, blank routes, route loops, missing 404 handling, links styled as controls but not actionable, and controls that exist visually but have no accessible name.
6. Repeat with the mobile viewport and keyboard-only navigation where applicable.

Build a navigation graph in `artifacts/ux-audit/navigation-map.md`: source, action, destination, expected outcome, observed outcome, status.

## Phase 2 — Execute real journeys

Test the highest-value journeys first. Derive them from code/docs and the UI; normally include:

- first visit -> understand value -> primary CTA;
- sign-up/sign-in/sign-out/password recovery or their safe equivalents;
- onboarding and first successful core action;
- create, read, edit, cancel/delete, and undo flows where the product supports them;
- search, filter, sort, pagination, saved state, and deep links;
- forms: required fields, inline validation, valid submission, duplicate submission prevention, server errors, retry, and success confirmation;
- settings/profile/preferences and session persistence;
- role/permission boundaries using only approved test accounts;
- empty, loading, offline/network failure, not-found, and permission-denied states;
- responsive navigation and touch-target usability.

For each journey, write or update a durable Playwright test in the repository. Tests must use web-first assertions and verify outcomes, not just clicks. Enable trace retention on failure and save screenshots for failures. Re-run the affected test after each fix.

## Phase 3 — Product UX review

For each important screen, assess these dimensions. Findings must be concrete and actionable, not vague opinions.

### Clarity and hierarchy

Page purpose and primary next action clear to a first-time user within a few seconds; one visually clear primary action, secondary and destructive actions quieter; specific, understandable headings, labels, button text, icons and empty states; copy that describes the outcome of an action, not the implementation.

### Navigation and orientation

Predictable link and button destinations; current location clear through title, heading, URL, active navigation and breadcrumbs where needed; back, cancel and recover without losing work; deep links, refresh, browser Back/Forward and redirects keep sensible state.

### Interaction quality

- Every interactive-looking element has an action, feedback, and a correct disabled/loading state.
- Forms are label-first, keyboard operable, validation-specific, and forgiving of common mistakes.
- Success is unmistakable; errors are actionable, nearby, and stay long enough to read.
- Destructive actions are distinguishable and confirmed only when consequences are meaningful.
- Run the `product-ux` §B state matrix and §C work-loss checks here; record per-screen results in the scorecard.

### Trust and polish

Flag misleading disabled controls, stale values, layout shift, flicker, broken images, console errors, failed requests, duplicate toasts, inconsistent terminology, excessive modal use, unexpected navigation, focus loss, hidden errors, and interactions that require guessing.

### Visual craft and detail

Audit the senior-designer detail layer against [`../product-ux/references/craft-details.md`](../product-ux/references/craft-details.md) — URL as state / deep links, feedback placement and loading show-delay, optimistic updates with rollback, undo vs confirm, forgiving inputs, keyboard list navigation, no dead zones, tabular numbers, touch behaviour. Then look at each key screen the way a senior designer would — at the pixel and content-extremes level:

- Spacing and alignment: consistent gaps from one shared scale; elements that should align do; no orphaned or crowded controls.
- Typography: one deliberate type scale; consistent weights for the same role; no near-duplicate sizes/greys doing the same job.
- Content extremes: test with a very long name/title, an empty optional field, 0 items, 1 item, and a large list (100+). Truncation is deliberate (ellipsis + full value reachable), never overflow or layout breakage.
- Formatting: dates, numbers, and currency formatted consistently and humanly; relative times where appropriate; no raw ISO strings or enum values in the UI.
- Feedback surfaces: toasts don't stack into a wall, overlays layer correctly, no content hidden under sticky UI.
- Where the product supports them: dark mode, 200% browser zoom, and `prefers-reduced-motion` don't break layout or hide content.
- Measured, not eyeballed, per viewport (`product-ux` §F3 rules 6 and 7, plus the layout rules the project keeps). **Run the shared script, do not re-implement it:** copy [`../frontend-qa/scripts/pagecheck.mjs`](../frontend-qa/scripts/pagecheck.mjs) in (it needs Playwright: `npm i -D playwright`, then `npx playwright install chromium webkit`) and run `node pagecheck.mjs <route> --widths 390,1280 --config pagecheck.json` per route. It walks the DOM rather than a hand-kept list of ids, so a row added later is audited automatically. Every rule and its measurement: [`../frontend-qa/references/pagecheck.md`](../frontend-qa/references/pagecheck.md). Each FAIL line is an `F-NNN` with the printed line as its evidence, and the same command as its acceptance check.
- Two things that script cannot judge, so they stay yours: a value repeated in nearly every cell (it belongs in the legend, not the grid), and two different series of numbers that look alike (a chart or legend where two series share a colour).
- Any scale that moves with a setting needs a calculation test that recomputes the original calibration values (`pagecheck.md` row 12). This is the failure no screenshot catches.

### Accessibility and responsive behavior

- Run axe checks via `@axe-core/playwright` (`npm i -D @axe-core/playwright`) for representative routes and manually inspect keyboard order, visible focus, dialog focus trap/escape, semantic headings, form labels/error association, meaningful names, and image alternatives. Mechanical checks: text contrast at least 4.5:1 (3:1 for large text), touch targets at least 44x44px on phones, a visible focus ring on every control, nothing that only works on hover, motion off under `prefers-reduced-motion`, every input with a programmatic label.
- Test both viewports. Check overflow, clipped controls, horizontal scrolling, sticky UI, menu behavior, readable zoom, and adequate touch targets.
- Automated accessibility scans are necessary but not sufficient; clearly separate automated violations from manual UX/accessibility observations.

### Practical performance

- Capture page/action timing and inspect network, console, and failed requests. Treat this as a diagnostic, not a lab-performance score.
- Flag visibly slow transitions, blocking spinners without feedback, unnecessarily repeated requests, oversized/broken assets, and interactions that remain enabled while a duplicate request is in flight.
- If the project supports it, run a reproducible Lighthouse user-flow or existing performance command; report metric, device/throttling profile, run count, and route. Do not invent performance thresholds or claim field performance from one local run.

## Phase 4 — Triage, fix, and verify

1. Triage every finding:
   - `P0`: data loss, security/privacy exposure, blocked core journey, or inaccessible essential task.
   - `P1`: core task fails, a major route/navigation failure, severe usability/accessibility problem, or repeatable broken state.
   - `P2`: substantial friction, confusing feedback/copy, responsive defect, or non-core broken control.
   - `P3`: polish, consistency, or enhancement.
2. **Default is audit-only: you record, you do not fix.** Fixes are implemented by a separate implementer subagent and come back to you for re-verification (see "Orchestration" below) — the finder never grades their own fix. Fix directly only when the dispatch explicitly says fixing is in scope (solo mode); then keep each fix local, unambiguous, low risk, and small. Large/architectural findings route `-> shape`; surgical out-of-scope findings route `-> to-issues` (same exits as `frontend-qa` § C).
3. **Every finding carries a machine-runnable acceptance check** — the exact Playwright assertion, command, or observable outcome that flips it to fixed. A finding without an acceptance check is not triaged; this is what the re-verify round runs.
4. On a re-verify request: re-run each named finding's acceptance check **from a fresh browser context**, plus the adjacent journey, at both viewports. Verdict per finding: `verified` / `still-failing` (with fresh evidence) / `regressed-elsewhere` (name what broke). Update `coverage-matrix.md` and `scorecard.md` in the same pass.
5. If a problem requires a product decision, do not guess. Present two or three viable options, impact, and a recommended choice.
6. Every fixed functional/navigation defect gets a regression test; every fixed accessibility violation gets an accessibility test — written by whoever fixes (implementer in orchestrated mode, you in solo mode).

## Required deliverables

Write all audit output under `artifacts/ux-audit/`:

- `coverage-matrix.md` — routes, journeys, roles, viewports, expected result, observed result, status, and explicit blockers.
- `navigation-map.md` — discovered navigation graph and dead ends.
- `findings.md` — prioritized defects, one block per finding: `F-NNN`, severity, route/viewport, evidence path, expected/actual, repro steps, recommended fix, **acceptance check** (the runnable assertion that flips it to fixed), and status (`open` / `fix-dispatched` / `verified` / `still-failing` / `-> to-issues` / `-> shape`).
- `ux-audit-report.md` — executive summary, test boundary, what passed, what failed, what was blocked, accessibility results, performance diagnostics, changes made, commands/tests run, and remaining risks.
- `scorecard.md` — the measurable output. Every metric is a count derived from the audit artifacts, never a vibe score, so two runs are comparable:

| Metric | How it is computed |
|---|---|
| Route coverage | routes PASS / total discovered (excluding NOT APPLICABLE) |
| Journey coverage | journeys PASS / journeys identified |
| State completeness | states implemented / states applicable (product-ux §B), summed across audited screens |
| Axe violations | count by impact (critical/serious/moderate/minor), per route |
| Above the fold | header height in px and y of the first content block at 390x844, per route, against the 280 / 400 budget |
| Third-party weight | compressed bytes and request count per outside origin, against the 60 KB budget |
| Keyboard operability | screens fully operable by keyboard / screens audited |
| Console/network hygiene | console errors + failed requests observed across the audit, per route |
| Work-loss safety | work-preservation checks passed / attempted (refresh mid-form, navigate mid-job, fail mid-submit) |
| Geometry checks | control-row heights, table-row heights, hover stability, visible-at-both-widths, scroll stability: passed / attempted, per viewport |
| Self-maintaining coverage | checks driven by a DOM query / total checks. A hand-kept id list is a finding: it cannot see a row added tomorrow. |
| Findings | open count by P0–P3, plus fixed count this run |
| Catch profile | findings count per Phase-3 dimension (clarity / navigation / interaction / trust / craft / a11y / performance) — shows where the audit earns its keep and which dimensions never fire |
| Loop efficiency | fixes `verified` on round 1 / fixes dispatched; plus `still-failing` and `regressed-elsewhere` counts — grades the audit->fix->re-verify loop itself |

If a previous `scorecard.md` exists, append a delta column against it and call out every metric that regressed. Regressions are findings, minimum P2.

**Write the files as you go, not at the end** — `coverage-matrix.md` in Phase 0, `findings.md` per finding, `scorecard.md` and `ux-audit-report.md` before returning, updated again on every re-verify. The chat report is derived from these files, never a substitute: a scorecard that exists only in a message leaves the next run with no baseline for the delta column.

## Required ending

End your response with exactly these sections:

## Verdict
One of: `READY`, `READY WITH KNOWN ISSUES`, `NOT READY`, or `INCONCLUSIVE`, followed by a one-paragraph reason.

## Coverage
A compact table of route/journey coverage and counts for PASS / FAIL / BLOCKED / NOT TESTED.

## Score
The scorecard table from `scorecard.md`, with the delta column when a previous run exists.

## Fixed
Each code/test change made, the user-facing issue it resolved, and the verification command/result.

## Remaining issues
Prioritized P0–P3 findings and blockers. State "None found in tested scope" only if all discovered safe flows were executed.

## How to reproduce
Exact commands and test file paths needed for another engineer or agent to rerun the audit.

## Orchestration — audit -> fix -> re-verify, across subagents

The main agent orchestrates; it never runs the audit or the fixes itself. The
auditor and the fixer are **different subagents**, and the auditor re-checks
every fix — the finder never grades their own work, and the fixer never grades
their own fix.

1. **Dispatch the auditor** — a subagent with browser tools (it
   reads this file). The dispatch names the base URL, the `$2`
   focus/persona, and audit-only (the default). **Keep the auditor alive** —
   you will SendMessage it again in step 4.
2. **Route the returned findings.** `-> shape` / `-> to-issues` exits go to those
   skills. Fixable P0–P2 findings get batched into implementer dispatches:
   file-disjoint batches may run in parallel; overlapping ones serialise.
3. **Dispatch an implementer subagent per batch.** The brief is self-contained:
   the finding blocks verbatim from `findings.md` (repro, evidence path,
   acceptance check), the affected routes/files, the craft bar
   (`../product-ux/SKILL.md` + `../product-ux/references/craft-details.md`, as paths the subagent can open),
   regression-test duty per Phase 4 item 6, and **never commit**. The
   implementer runs each finding's acceptance check locally before returning —
   but its green does not close the finding.
4. **Send the auditor back in.** SendMessage the step-1 auditor: "re-verify
   F-… from a fresh context" — it runs Phase 4 item 4 and returns per-finding
   `verified` / `still-failing` / `regressed-elsewhere`, with the scorecard
   updated. If the auditor is gone, dispatch a fresh browser subagent pointing at
   `artifacts/ux-audit/findings.md` and this file.
5. **Loop `still-failing` once.** One re-dispatch to the implementer with the
   auditor's fresh evidence, then one final re-verify. Still failing after
   round 2 -> status stays `still-failing`, route `-> to-issues`; never a third
   round, never a weakened acceptance check to force a green.
6. **Close — machine-checked, not trusted.** Before reporting, `ls
   artifacts/ux-audit/` and confirm all five deliverable files exist and were
   modified this run; a missing file means the audit is not closed — send the
   auditor back to write it. Then report the Required-ending sections from the
   auditor's final pass. A finding is closed only by the auditor's `verified` —
   never by the implementer's own green.

**Retrospective — improving this skill.** The artifacts are the log:
`findings.md` statuses + the scorecard's Catch-profile and Loop-efficiency rows
across runs answer "what did it catch, what did it miss, did the loop work".
Reviewing later, look for: a dimension that never produces findings (dead
weight — cut or sharpen it), user-reported bugs the audit missed (a gap — add
the check), first-round verify rate well below ~80% (acceptance checks too
vague), and repeated `-> to-issues` leakage of the same class (the fix batching
is wrong). Fix the skill itself, not a per-repo copy.
