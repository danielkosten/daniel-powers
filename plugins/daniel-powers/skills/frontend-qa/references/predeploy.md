# The pre-deploy gate — seven checks, each with its number

The pagecheck measurement list measures how a page **looks**. This file measures what a page
**costs**, who can **read** it, and whether the thing you shipped is the thing
visitors actually get. `scripts/predeploy.mjs` implements exactly this table; a rule
with no row here has no measurement.

Every number below was measured on a real site where all six failed at once on a
page that had already been called done.

## The table

| # | Check | Assertion | Failure message | Evidence behind the number |
|---|---|---|---|---|
| 1 | Above the fold, 390x844 | header height ≤ 280px, first content block starts at y ≤ 400px | "header 475px (budget 280px) — the top of the page eats the phone screen before the visitor sees anything" | header was 475px of 844 (brand 30 · menu 90 · pitch 132 · filters 44 · freshness 16 · dropdowns 65), first content at y=607. After: 243px, y=375. |
| 1b | Nav wraps | no `<nav>` has `overflow-x: auto/scroll`, no nav link's right edge past the viewport at 390px | "3 of 7 links off-screen — a sideways menu row hides the links it was added to show" | the phone menu scrolled sideways and hid the links it existed to expose |
| 2 | Axe, both widths | `axe.run()` returns **zero** violations at 390 and at 1280 | "color-contrast, serious, 4 nodes: .badge.warn — 3.23:1 against a 4.5:1 floor" | text painted with fill colours: 3.23:1 and 3.81:1 |
| 3 | Third-party weight | outside **scripts and stylesheets** ≤ 60 KB compressed, printed per origin; outside data (a weather API's JSON, images, fonts) is listed as `data` and never fails | "298 KB compressed of code from 2 outside hosts, budget 60 KB — code from somewhere else outweighs your own" | An analytics script: 459,832 bytes raw / 149,915 compressed over 5 requests, of which 104,632 was `surveys.js` for a feature the site does not have |
| 4 | Cache-busting token | if a file's sha1 changed since the last run, its `?v=` in the page must have changed too; and `max-age > 3600` is only allowed on a url carrying a token | "app.js content a1b2c3d4 → 9f8e7d6c, url token 12 → 12 — the file changed and its ?v= did not, so every visitor keeps the OLD file until the cache expires" | The server sent `max-age=604800`, the CDN honoured it: `cf-cache-status: HIT`, `age: 2484`. The fix was deployed and invisible for a week. |
| 5 | Sibling assets | the union of `script[src]` / `link[rel=stylesheet|preload]` / `link[as=font]` refs is present on **every** page of a group. Refs are compared as full urls, so `../style.css` and `style.css` are one file; only our own hosts count, so a tag a third party injects late is ignored; `groups` (used instead of `pages` when both are set) keeps an app page apart from article pages | "fonts.css is missing on 3/5 pages — those pages render without it and nobody notices, because a missing font still paints something" | 3 of 5 article pages had no webfont link and silently used a fallback typeface |
| 6 | Re-measure live | after the deploy, run the whole file again with the production url and `--live` | "predeploy: 2 PROBLEMS — do not deploy (and the live site is already serving this)" | the deploy's own output said success while visitors got the old file |
| 7 | Page checker | `scripts/pagecheck.mjs` (rows in the pagecheck measurement list) run at 390 and 1280 against the same url, in the same folder so `pagecheck.json` applies; any `FAIL` line fails the gate, and the lines are printed | "3 finding(s) listed above — the pagecheck measurement list says what each one measures; fix them and run again" | Run before each deployment, not after every edit. A missing `pagecheck.mjs` also fails: copy both files together. |

## Running it

```bash
# needs: npm i -D playwright axe-core && npx playwright install chromium
node scripts/predeploy.mjs http://localhost:8080/          # before
bash deploy.sh
node scripts/predeploy.mjs https://example.com/ --live      # after, against the real url
```

`predeploy.json` next to where you run it, all keys optional:

```json
{
  "foldBudget":      { "header": 280, "firstContent": 400 },
  "contentSelector": "main > *, .content, article",
  "thirdPartyKB":    60,
  "firstPartyHosts": ["cdn.example.com"],
  "pages":           ["/pricing", "/docs", "/about"],
  "groups":          [["/guides/a", "/guides/b"], ["/", "/app"]],
  "assetSources":    { "app.js": "public/app.js", "style.css": "public/style.css" },
  "widths":          [390, 1280]
}
```

`.predeploy-tokens.json` is written in the folder you run it from (`--lock <file>`
to put it elsewhere) and **is committed**: it
holds the last known sha1 and `?v=` per asset, which is what makes check 4 able
to say "the content moved, the url did not". Delete it and the first run
re-baselines silently.

## The three rules around the table

1. **A deploy's own success output is not evidence.** Check 6 exists because a
   deploy script reports what it sent, never what a visitor receives. Nothing is
   shipped until the live url has been measured after the fact.
2. **A number in a doc carries the date it was measured and the command that
   produced it.** A handoff asserted a Lighthouse score of 0.67 while the real
   value was 0.96 — the doc had silently expired. A number with no date is a
   claim, not a measurement; re-run the command or delete the line.
3. **Copy this file into the project, do not link it** — same reason as
   `pagecheck.mjs`. The budgets are per project; the
   checks are not.
