// predeploy — the seven checks that must pass BEFORE a deploy, and again against
// the LIVE url AFTER it. pagecheck.mjs measures how a page looks; this measures
// what a page costs, who can read it, and whether the thing you shipped is the
// thing visitors get.
//
//   node predeploy.mjs <url> [--config predeploy.json] [--live] [--shots dir] [--lock file]
//   the fold screenshot defaults to <os tmp>/predeploy-shots (printed at the end)
//
// --live   marks the run as the post-deploy one against production: same checks,
//          and the closing line says the live site is already serving any problem.
//          The cache-token and sibling-asset checks are the point of this run.
// --lock   where check 4 keeps the last sha1 and ?v= per asset; default
//          .predeploy-tokens.json in the folder you run from.
//
// Needs Playwright and axe-core: `npm i -D playwright axe-core`, then
// `npx playwright install chromium`.
//
// Every rule here has its number and its evidence in references/predeploy.md.
// Keep the two in step.
import { readFile, stat } from "node:fs/promises";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import os from "node:os";
import { createHash } from "node:crypto";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";

const argv = process.argv.slice(2);
const arg = (n, d) => { const i = argv.indexOf(n); return i < 0 ? d : argv[i + 1]; };
const has = n => argv.includes(n);
const flagged = new Set(argv.flatMap((a, i) => a.startsWith("--") && a !== "--live" ? [i, i + 1] : []));
const url = argv.find((a, i) => !flagged.has(i) && !a.startsWith("--"));
if (!url) { console.error("usage: node predeploy.mjs <url> [--config predeploy.json] [--live]"); process.exit(2); }

const cfgPath = arg("--config", "predeploy.json");
const cfg = existsSync(cfgPath) ? JSON.parse(await readFile(cfgPath, "utf8")) : {};
// Config, all optional:
//   foldBudget      { header: 280, firstContent: 400 }  px at 390x844
//   contentSelector first real content block, default "main > *, .content, article"
//   thirdPartyKB    compressed budget for outside scripts and stylesheets, default 60;
//                   outside data (JSON, images, fonts) is listed and never fails
//   firstPartyHosts extra hosts that count as our own, on top of the page's host
//   pages           sibling page paths that must share asset references
//   groups          [["/a","/b"],["/app"]] — several sets of siblings, each compared
//                   only within itself; an app page is no sibling of an article
//   assetSources    { "app.js": "public/app.js" } — file on disk behind each
//                   cache-busted url, for the token check
//   widths          default [390, 1280]
const fold = Object.assign({ header: 280, firstContent: 400 }, cfg.foldBudget);
const contentSelector = cfg.contentSelector || "main > *, .content, article, section";
const thirdPartyKB = cfg.thirdPartyKB ?? 60;
const groups = (cfg.groups || [cfg.pages || []]).filter(g => g.length > 1);
const assetSources = cfg.assetSources || {};
const widths = (arg("--widths", "") || (cfg.widths || [390, 1280]).join(",")).split(",").map(Number);
const shots = arg("--shots", cfg.shots || path.join(os.tmpdir(), "predeploy-shots"));
mkdirSync(shots, { recursive: true });
const live = has("--live");
const lockPath = arg("--lock", ".predeploy-tokens.json");

// Each dependency from next to this script, then from the folder you run in.
const lookIn = [path.dirname(fileURLToPath(import.meta.url)), process.cwd()];
const find = (spec) => { for (const dir of lookIn) { try { return createRequire(path.join(dir, "x.js")).resolve(spec); } catch {} } };
const pwPath = find("playwright"), axePath = find("axe-core/axe.min.js");
if (!pwPath || !axePath) { console.error(`predeploy: ${pwPath ? "axe-core" : "playwright"} not found in ${lookIn.join(", ")}.\n  run: npm i -D playwright axe-core`); process.exit(2); }
const pwModule = await import(pathToFileURL(pwPath));
const playwright = pwModule.chromium ? pwModule : pwModule.default;

let broken = 0;
// say(ok, label, detail) — or say(ok, label, okDetail, failDetail) when the
// failure needs the long explanation and a pass does not.
const say = (ok, label, detail, failDetail) => {
  if (!ok) broken++;
  const d = ok ? detail : (failDetail ?? detail);
  console.log(`  ${ok ? "ok  " : "FAIL"} ${label.padEnd(26)} ${d}`);
};
const origin = new URL(url).origin;
const ourHosts = [new URL(url).host].concat(cfg.firstPartyHosts || []);

const browser = await playwright.chromium.launch();
const axeSource = readFileSync(axePath, "utf8");

// ── 1 · above-the-fold budget, 390x844 ──────────────────────────────────────
// The top block is what sits above the first content block.
{
  console.log(`\nabove the fold — ${url} @390x844`);
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
  const m = await page.evaluate(sel => {
    const h = document.querySelector("header, .header, [role=banner]");
    const blocks = [...document.querySelectorAll(sel)].filter(e => {
      const r = e.getBoundingClientRect();
      return r.height > 40 && r.width > 100 && !e.closest("header, .header, [role=banner], nav");
    });
    const first = blocks.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)[0];
    return {
      header: h ? Math.round(h.getBoundingClientRect().height) : 0,
      firstTop: first ? Math.round(first.getBoundingClientRect().top + window.scrollY) : null,
      firstText: first ? (first.innerText || "").trim().slice(0, 50) : "none found",
    };
  }, contentSelector);
  say(m.header <= fold.header, "header height",
    `${m.header}px (budget ${fold.header}px) — the top of the page eats the phone screen before the visitor sees anything; cut the pitch, the second menu row, or the freshness line`);
  say(m.firstTop !== null && m.firstTop <= fold.firstContent, "first content y",
    `y=${m.firstTop} (budget ${fold.firstContent}px) "${m.firstText}" — first real content starts below the fold on a 844px phone`);
  await page.screenshot({ path: path.join(shots, "predeploy-fold-390.png") });

  // A nav row never scrolls sideways.
  const nav = await page.evaluate(() => {
    const out = [];
    for (const n of document.querySelectorAll("nav")) {
      const os = getComputedStyle(n).overflowX;
      const outside = [...n.querySelectorAll("a")].filter(a => a.getBoundingClientRect().right > window.innerWidth + 1).length;
      out.push({ scroller: os === "auto" || os === "scroll", outside, links: n.querySelectorAll("a").length });
    }
    return out;
  });
  nav.forEach((n, i) => say(!n.scroller && n.outside === 0, `nav ${i} wraps`,
    `${n.outside} of ${n.links} links off-screen, overflow-x ${n.scroller ? "scrolls" : "visible"} — a sideways menu row hides the links it was added to show; let it wrap onto two lines`));
  await page.close();
}

// ── 2 · zero axe violations at both widths ──────────────────────────────────
// Contrast lives here: a fill colour used as a
// text colour fails color-contrast and nothing else catches it.
for (const w of widths) {
  console.log(`\naxe — ${url} @${w}`);
  const page = await browser.newPage({ viewport: { width: w, height: w < 700 ? 844 : 900 } });
  await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
  await page.addScriptTag({ content: axeSource });
  const res = await page.evaluate(() => window.axe.run(document, { resultTypes: ["violations"] }));
  const serious = res.violations.filter(v => ["critical", "serious"].includes(v.impact));
  for (const v of res.violations) {
    const where = v.nodes.slice(0, 3).map(n => n.target.join(" ")).join(" | ");
    say(false, v.id, `${v.impact}, ${v.nodes.length} node(s): ${where} — ${v.help}`);
  }
  say(serious.length === 0 && res.violations.length === 0, `no violations @${w}`,
    `${res.violations.length} violation(s), ${serious.length} critical/serious — every one is a visitor who cannot read or reach the page`);
  await page.close();
}

// ── 3 · third-party bytes by origin, against a budget ───────────────────────
{
  console.log(`\nthird-party weight — ${url}`);
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const byOrigin = new Map();
  page.on("response", async r => {
    const host = new URL(r.url()).host;
    if (ourHosts.includes(host)) return;
    const len = Number(r.headers()["content-length"] || 0);
    let raw = 0;
    try { raw = (await r.body()).length; } catch { /* redirect or aborted */ }
    // Code is what the budget is about. A weather API's JSON is data the page
    // asked for, not "code from somewhere else": list it, never fail on it.
    const kind = ["script", "stylesheet"].includes(r.request().resourceType()) ? "code" : "data";
    const key = `${kind} ${host}`;
    const e = byOrigin.get(key) || { kind, host, requests: 0, wire: 0, raw: 0 };
    e.requests++; e.wire += len || raw; e.raw += raw;
    byOrigin.set(key, e);
  });
  await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(2000);
  let wire = 0;
  const codeHosts = new Set();
  for (const e of [...byOrigin.values()].sort((a, b) => a.kind.localeCompare(b.kind) || b.wire - a.wire)) {
    if (e.kind === "code") { wire += e.wire; codeHosts.add(e.host); }
    console.log(`       ${e.kind} ${e.host.padEnd(29)} ${e.requests} req  ${Math.round(e.wire / 1024)} KB over the wire  ${Math.round(e.raw / 1024)} KB unpacked`);
  }
  const wireKB = Math.round(wire / 1024);
  say(wire / 1024 <= thirdPartyKB, "third-party budget",
    `${wireKB} KB compressed of code from ${codeHosts.size} outside host(s), budget ${thirdPartyKB} KB`,
    `${wireKB} KB compressed of code from ${codeHosts.size} outside host(s), budget ${thirdPartyKB} KB — code from somewhere else outweighs your own; load the cut-down build and switch off the sub-bundles the product never uses`);
  await page.close();
}

// ── 4 · cache-busting token changed when the file did ───────────────────────
// The deploy that reached nobody: app.js changed, ?v= did not, the server said
// max-age=604800, and the CDN kept serving the old file for a week.
if (Object.keys(assetSources).length) {
  console.log(`\ncache tokens — ${url}`);
  const page = await browser.newPage();
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
  const refs = await page.evaluate(() =>
    [...document.querySelectorAll("script[src], link[href]")].map(e => e.getAttribute("src") || e.getAttribute("href")));
  for (const [name, src] of Object.entries(assetSources)) {
    const ref = refs.find(r => r && r.includes(name));
    if (!ref) { say(false, `token ${name}`, `no <script>/<link> on the page references ${name} — the file ships but nothing loads it`); continue; }
    const token = (ref.split("?")[1] || "").replace(/^v=/, "");
    const digest = createHash("sha1").update(await readFile(src)).digest("hex").slice(0, 8);
    const lock = existsSync(lockPath) ? JSON.parse(readFileSync(lockPath, "utf8")) : {};
    const changed = lock[name] && lock[name].digest !== digest;
    const state = `${src} content ${lock[name]?.digest || "new"} → ${digest}, url token "${lock[name]?.token ?? token}" → "${token}"`;
    say(!changed || lock[name].token !== token, `token ${name}`, state,
      `${state} — the file changed and its ?v= did not, so every visitor keeps the OLD file until the cache expires. Bump the token.`);
    lock[name] = { digest, token };
    const { writeFileSync } = await import("node:fs");
    writeFileSync(lockPath, JSON.stringify(lock, null, 2) + "\n");
  }
  // And the headers that make a stale token expensive.
  const res = await page.goto(new URL(Object.keys(assetSources)[0], url).href, { waitUntil: "domcontentloaded" }).catch(() => null);
  if (res) {
    const cc = res.headers()["cache-control"] || "";
    const maxAge = Number((cc.match(/max-age=(\d+)/) || [])[1] || 0);
    say(maxAge <= 3600 || /\?v=|\.[0-9a-f]{8}\./.test(res.url()), "cache header",
      `${cc || "no cache-control"} on ${res.url()}`,
      `${cc || "no cache-control"} on ${res.url()} — a long max-age on a url with no token means a fix cannot reach anyone for ${Math.round(maxAge / 86400)} day(s)`);
  }
  await page.close();
}

// ── 5 · sibling pages share the same asset references ───────────────────────
// Three of five pages had no <link> to the webfont, so they silently rendered
// in a fallback typeface. Nobody diffs asset lists by hand.
// Compared as full urls with the ?v= cut off, so "../stijl.css" and "stijl.css"
// are one file. Only our own hosts count: a tag that a third party injects
// after the page settles is on one page and not yet on the next by timing alone.
for (const pages of groups) {
  console.log(`\nasset references across ${pages.length} pages`);
  const seen = new Map();
  for (const p of pages) {
    const page = await browser.newPage();
    await page.goto(new URL(p, origin).href, { waitUntil: "domcontentloaded", timeout: 60000 });
    const refs = await page.evaluate(() =>
      [...document.querySelectorAll("script[src], link[rel=stylesheet], link[rel=preload], link[as=font]")]
        .map(e => new URL(e.getAttribute("src") || e.getAttribute("href"), location.href).href.split(/[?#]/)[0]));
    seen.set(p, new Set(refs.filter(r => ourHosts.includes(new URL(r).host)).map(r => new URL(r).pathname)));
    await page.close();
  }
  const union = new Set([...seen.values()].flatMap(s => [...s]));
  for (const asset of union) {
    const missing = [...seen].filter(([, s]) => !s.has(asset)).map(([p]) => p);
    say(missing.length === 0, "shared asset", `${asset} on all ${pages.length} pages`,
      `${asset} is missing on ${missing.length}/${pages.length} page(s): ${missing.join(", ")} — those pages render without it and nobody notices, because a missing font or stylesheet still paints something`);
  }
}

// ── 7 · the page checker, at both widths ────────────────────────────────────
// pagecheck.mjs measures the page's geometry, type floors and motion (references/pagecheck.md).
// Not after every edit, but before every deployment, so any finding here stops the deploy. Run in the same folder, so pagecheck.json applies.
{
  console.log(`\npage checker — ${url} @${widths.join(",")}`);
  const here = path.dirname(fileURLToPath(import.meta.url));
  const script = [path.join(here, "pagecheck.mjs"), path.join(process.cwd(), "pagecheck.mjs")].find(existsSync);
  if (!script) say(false, "page checker", "", `pagecheck.mjs not found next to predeploy.mjs — copy both files together`);
  else {
    const r = spawnSync(process.execPath, [script, url, "--widths", widths.join(","), "--shots", path.join(shots, "pagecheck")], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, timeout: 15 * 60 * 1000 });
    const out = (r.stdout || "") + (r.stderr || "");
    const fails = out.split("\n").filter(l => /^\s+FAIL /.test(l));
    for (const l of fails) console.log(l);
    say(r.status === 0, "page checker", "pagecheck passed at every width and engine",
      fails.length ? `${fails.length} finding(s) listed above — the pagecheck measurement list (references/pagecheck.md) says what each one measures; fix them and run again`
        : `pagecheck exited ${r.status ?? r.signal}: ${out.trim().split("\n").slice(-2).join(" / ").slice(0, 200)}`);
  }
}

await browser.close();
console.log(`\npredeploy: screenshots in ${path.resolve(shots)}`);
console.log(broken
  ? `\npredeploy: ${broken} PROBLEMS — do not deploy${live ? " (and the live site is already serving this)" : ""}`
  : `\npredeploy: all good${live ? " (measured against the live url)" : ""}`);
process.exit(broken ? 1 : 0);
