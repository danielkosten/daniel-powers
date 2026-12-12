// pagecheck — measure a real page against the project-free half of the UI rules.
//
//   node pagecheck.mjs <url> [--config pagecheck.json] [--widths 390,1280] [--engines chromium,webkit] [--shots dir]
//   screenshots default to <os tmp>/pagecheck-shots (printed at the end)
//
// Why it exists: a guideline written in words checks nothing until something looks at a
// real page. This does. What it checks and which rule each check belongs to:
// references/pagecheck.md — keep the two in step.
//
// Needs Playwright: `npm i -D playwright`, then `npx playwright install chromium webkit`.
import { readFile } from "node:fs/promises";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const argv = process.argv.slice(2);
const arg = (n, d) => { const i = argv.indexOf(n); return i < 0 ? d : argv[i + 1]; };
const flagged = new Set(argv.flatMap((a, i) => a.startsWith("--") ? [i, i + 1] : []));
const url = argv.find((a, i) => !flagged.has(i));
if (!url) { console.error("usage: node pagecheck.mjs <url> [--config pagecheck.json] [--widths 390,1280] [--engines chromium,webkit] [--shots dir]  (shots default: <os tmp>/pagecheck-shots)"); process.exit(2); }

const cfgPath = arg("--config", "pagecheck.json");
const cfg = existsSync(cfgPath) ? JSON.parse(await readFile(cfgPath, "utf8")) : {};
const widths = (arg("--widths", "") || (cfg.widths || [390, 1280]).join(",")).split(",").map(Number);
const engineNames = (arg("--engines", "") || (cfg.engines || ["chromium", "webkit"]).join(",")).split(",").map(s => s.trim()).filter(Boolean);
const shots = arg("--shots", cfg.shots || path.join(os.tmpdir(), "pagecheck-shots"));
// Config, all optional:
//   parts       selectors that must exist AND be visible at EVERY width (product-ux F3 #6)
//   scrollers   selectors whose contents are allowed to stick out (a swipe row, a map) —
//               on top of the automatic rule: anything inside an ancestor with overflow-x
//               auto/scroll is already a scroller, no config needed for that case
//   settings    selectors to click; the page must not scroll when they change (F3 #7),
//               and the value must survive a reload (settings persist)
//   openers     extra selectors that open a dialog, on top of the built-in
//               button.info, [aria-haspopup=dialog], [data-opens]
//   data        request-url substrings that count as "loading data" for the
//               never-ending-loading check; default = any fetch/xhr request
//   loadingText regex source that means "still loading" in the visible text
//   ignore      substrings of request urls that are allowed to fail
//   ignoreText  selectors the body-text checks (type floors, heading rhythm, edge margin,
//               hidden at rest, covered) leave alone, with everything inside them
//   hovers      extra selectors that open a hover card, on top of the built-in triggers
//   dark        true when a dark version was designed on purpose
//   noClick     selectors the click checks (rows 46, 54) never click, on top of the built-in
//               skips (links, form buttons, words like delete, send, pay, log out)
//   engines     default ["chromium","webkit"]
//   phoneVideoKB  the most one video file may weigh at phone width, default 3072 (3 MB)
//   phoneImageKB  the most one image may weigh at phone width, default 400
const parts = cfg.parts || [];
const scrollers = (cfg.scrollers || []).concat([".leaflet-container"]);
const settings = cfg.settings || [];
const openerSelectors = ["button.info", "[aria-haspopup=dialog]", "[data-opens]"].concat(cfg.openers || []);
const dataSubstrings = cfg.data || null; // null = any fetch/xhr
const loadingText = new RegExp(cfg.loadingText || "loading|\\.\\.\\.$", "i");
const ignore = (cfg.ignore || []).concat(["favicon"]);
const noClick = cfg.noClick || [];
// Words of a control rows 46 and 54 never click: it might delete, send, pay or log out.
const risky = /delet|remov|send|submit|pay|buy|order|book|log ?out|sign ?out|reset|cancel/i;
const phoneVideoKB = cfg.phoneVideoKB ?? 3072;
const phoneImageKB = cfg.phoneImageKB ?? 400;
// One small ranged request per file: status (206 = byte ranges work) and the file's full size,
// read from Content-Range or Content-Length, without downloading the file.
const probe = async u => {
  try {
    const r = await fetch(u, { headers: { Range: "bytes=0-1" } });
    const cr = r.headers.get("content-range");
    const bytes = cr ? Number(cr.split("/")[1]) : Number(r.headers.get("content-length") || 0);
    await r.body?.cancel().catch(() => {});
    return { status: r.status, bytes };
  } catch { return null; }
};
const n = (k, word) => `${k} ${word}${k === 1 ? "" : "s"}`;
const mb = b => b >= 1048576 ? (b / 1048576).toFixed(1) + " MB" : Math.round(b / 1024) + " KB";

// Playwright from next to this script, then from the folder you run in.
const lookIn = [path.dirname(fileURLToPath(import.meta.url)), process.cwd()];
let playwright;
for (const dir of lookIn) {
  try { const m = await import(pathToFileURL(createRequire(path.join(dir, "x.js")).resolve("playwright"))); playwright = m.chromium ? m : m.default; break; } catch {}
}
if (!playwright) { console.error(`pagecheck: playwright not found in ${lookIn.join(", ")}.\n  run: npm i -D playwright && npx playwright install chromium webkit`); process.exit(2); }

mkdirSync(shots, { recursive: true });
const LEAK = /function\s*\(|\[object |undefined|\bNaN\b|=>|innerHTML/;
let broken = 0;
const say = (ok, label, detail) => { if (!ok) broken++; console.log(`  ${ok ? "ok  " : "FAIL"} ${label.padEnd(28)} ${detail}`); };

// Engines: chromium always, webkit only if the browser is actually installed
// here — a missing webkit is a warning, never a crash (Safari IS the point of
// this file, but a repo without it installed should still get chromium results).
const engines = [];
for (const name of engineNames) {
  if (!playwright[name]) { console.warn(`pagecheck: no such engine "${name}", skipping`); continue; }
  try { engines.push([name, await playwright[name].launch(name === "chromium" ? { args: ["--mute-audio"] } : {})]); }
  catch (e) {
    if (name === "webkit") console.warn(`pagecheck: webkit not installed — npx playwright install webkit (continuing without it)`);
    else throw e;
  }
}

for (const [engineName, browser] of engines) {
  for (const w of widths) {
    const phone = w < 700; // phones, not just "narrow desktop" — matches the existing height pick
    const height = phone ? 844 : 900;
    let page;
    try { page = await browser.newPage({ viewport: { width: w, height }, isMobile: phone, hasTouch: phone, deviceScaleFactor: phone ? 3 : 1 }); }
    catch { page = await browser.newPage({ viewport: { width: w, height } }); } // engine doesn't support the mobile flags — plain context
    // Remember every <video> the page makes, also those never put in the page or taken out
    // again, so "hidden video is silent" can find one playing out of sight (video-playback.md).
    await page.addInitScript(() => {
      const made = window.__pcVideos = new Set(), make = Document.prototype.createElement;
      Document.prototype.createElement = function (tag, opts) { const e = make.call(this, tag, opts); if (String(tag).toLowerCase() === "video") made.add(e); return e; };
      // Silent speakers: every check used to play the page's sound out loud, in both
      // engines. The real element is always
      // muted; the page still reads the muted state it set, so "hidden video is silent" still
      // knows which video would be heard.
      const P = HTMLMediaElement.prototype, mu = Object.getOwnPropertyDescriptor(P, "muted"), said = new WeakMap(), play = P.play;
      const hush = m => { if (!said.has(m)) said.set(m, mu.get.call(m)); mu.set.call(m, true); };
      Object.defineProperty(P, "muted", { configurable: true, enumerable: true,
        get() { return said.has(this) ? said.get(this) : mu.get.call(this); },
        set(v) { said.set(this, !!v); mu.set.call(this, true); } });
      P.play = function () { hush(this); return play.apply(this, arguments); };
      document.addEventListener("play", e => { if (e.target instanceof HTMLMediaElement) hush(e.target); }, true);
    }).catch(() => {});
    // Gathered as the run goes (at load, after each dialog, after each click): the reduced-motion
    // and settings checks reload the page, which forgets the videos a tap made.
    const seenVideos = new Map();
    const grabVideos = async () => {
      const found = await page.evaluate(() => {
        const pick = v => v.currentSrc || v.getAttribute("src") || [...v.querySelectorAll("source")].find(s => !s.media || matchMedia(s.media).matches)?.src || "";
        const abs = u => { try { return new URL(u, location.href).href; } catch { return ""; } };
        return [...new Set([...(window.__pcVideos || []), ...document.querySelectorAll("video")])].map(v => ({
          src: abs(pick(v)), poster: !!v.getAttribute("poster"), inline: v.playsInline || v.hasAttribute("playsinline"),
          preload: (v.getAttribute("preload") ?? "").toLowerCase(), autoplay: v.autoplay, tracks: v.querySelectorAll("track").length }));
      }).catch(() => []);
      for (const v of found) seenVideos.set(`${v.src}|${v.poster}|${v.inline}|${v.preload}|${v.autoplay}|${v.tracks}`, v);
    };

    const errs = [];
    page.on("pageerror", e => errs.push("js: " + e.message.slice(0, 120)));
    // WebKit's own video controls log their missing icons; the page has no say in that.
    const engineNoise = t => /^Button failed to load, iconName = /.test(t);
    page.on("console", m => { if (m.type() === "error" && !engineNoise(m.text())) errs.push("console: " + m.text().slice(0, 120)); });
    // An abort after a good answer is the browser or the page stopping a body it no longer
    // needs (a 204, a video it has buffered enough of), not a failed request.
    const pending = [];
    page.on("requestfailed", r => pending.push((async () => {
      if (ignore.some(s => r.url().includes(s))) return;
      const res = /ERR_ABORTED|cancelled/i.test(r.failure()?.errorText || "") ? await r.response().catch(() => null) : null;
      if (res && res.status() < 400) return;
      errs.push("request: " + r.url().slice(0, 80));
    })()));
    await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
    await page.waitForTimeout(cfg.settle ?? 1500);
    await grabVideos();
    console.log(`\n== ${engineName} ${w}px ==`);

    await Promise.all(pending);
    say(!errs.length, "no errors", errs.length ? errs.join(" | ") : "clean console and network");

    const text = await page.evaluate(() => document.body.innerText);
    const leak = text.match(LEAK);
    say(!leak, "no code leaking into text", leak ? `found "${leak[0]}"` : "none");

    const sideways = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    say(!sideways, "page does not scroll sideways", sideways ? "it does" : "fits");

    // Anything inside an ancestor that scrolls sideways on purpose (overflow-x
    // auto/scroll — a swipe row of cards, a map) is allowed to stick out. Read
    // that from computed style so a project never has to name its swipe rows
    // in `scrollers`.
    const outside = await page.evaluate(sel => {
      const inScroller = e => {
        for (let n = e.parentElement; n; n = n.parentElement) {
          const ox = getComputedStyle(n).overflowX;
          if (ox === "auto" || ox === "scroll") return true;
        }
        return false;
      };
      return [...document.querySelectorAll("body *")].filter(e => {
        const r = e.getBoundingClientRect();
        return r.width > 0 && (r.right > innerWidth + 2 || r.left < -2) && !(sel.length && e.closest(sel.join(","))) && !inScroller(e);
      }).slice(0, 4).map(e => e.tagName.toLowerCase() + "." + String(e.className || "").slice(0, 24));
    }, scrollers);
    say(!outside.length, "nothing sticks out", outside.length ? outside.join(", ") : "all inside the viewport");

    if (parts.length) {
      const missing = await page.evaluate(sels => sels.filter(s => {
        const e = document.querySelector(s); if (!e) return true;
        const r = e.getBoundingClientRect(); return r.width < 2 || r.height < 2;
      }), parts);
      say(!missing.length, "fixed parts visible here", missing.length ? "missing: " + missing.join(", ") : `${parts.length} present and on screen`);
    }

    // controls sharing a row share a height, and clear the touch target.
    const rows = await page.evaluate(() => {
      const control = e => /^(BUTTON|SELECT|INPUT)$/.test(e.tagName) || e.getAttribute("role") === "tab" || e.classList.contains("chip");
      const bad = [];
      for (const parent of document.querySelectorAll("body *")) {
        const kids = [...parent.children].filter(e => control(e) && e.getBoundingClientRect().height > 0);
        if (kids.length < 2) continue;
        const rects = kids.map(e => e.getBoundingClientRect());
        if (new Set(rects.map(r => Math.round(r.top))).size !== 1) continue;   // not one row
        const hs = rects.map(r => Math.round(r.height));
        if (Math.max(...hs) - Math.min(...hs) > 1) bad.push(`${parent.tagName.toLowerCase()}.${String(parent.className||"").slice(0,20)} heights ${hs.join("/")}`);
      }
      return bad;
    });
    say(!rows.length, "row controls share a height", rows.length ? rows.slice(0, 3).join(" | ") : "every control row is level");

    // Fitts's law — big and close beats small and far.
    // Phones only. A control (button, field, select, tab, summary) is at least 44x44px,
    // a checkbox or radio measured by the label around it, so a hidden input inside a big
    // label passes. A link is at least 24x24px, or nothing else clickable sits within the
    // 24px square around its centre (WCAG 2.2 2.5.8), and any target inside a sentence
    // (a link, a tap-to-see-source number) is exempt. Off-screen skip links and 1px visually-hidden inputs are not targets.
    if (phone) {
      const small = await page.evaluate(() => {
        const sel = "button, select, textarea, input:not([type=hidden]), [role=button], [role=tab], summary, a[href]";
        const shown = e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e);
          return r.width > 1 && r.height > 1 && r.right > 0 && r.left < innerWidth && c.visibility !== "hidden" && !e.closest("[aria-hidden=true], dialog:not([open])"); };
        const box = e => {
          if (e.tagName === "INPUT" && /^(checkbox|radio)$/.test(e.type)) {
            const l = e.closest("label") || (e.id && document.querySelector(`label[for="${CSS.escape(e.id)}"]`));
            if (l) return l;
          }
          return e;
        };
        // in a sentence: a text target (link, label, summary) whose own line holds 10+ letters
        // that sit in no control. A nav whose words are all links is not a sentence, and a
        // button or a bare checkbox is never exempt.
        const blockOf = n => { let b = n.parentElement; while (b && getComputedStyle(b).display.startsWith("inline")) b = b.parentElement; return b; };
        const inSentence = t => {
          // a text target: a link, label or summary, or an inline span acting as a button
          // (a word card in running text); a real <button> never counts as text
          const textLike = /^(A|LABEL|SUMMARY)$/.test(t.tagName) || (t.tagName === "SPAN" && getComputedStyle(t).display.startsWith("inline"));
          if (!textLike) return false;
          const blk = blockOf(t); if (!blk) return false;
          let len = 0; const walk = document.createTreeWalker(blk, NodeFilter.SHOW_TEXT);
          while (walk.nextNode()) { const n = walk.currentNode;
            if (blockOf(n) === blk && !n.parentElement.closest(sel + ", label")) len += n.textContent.trim().length; }
          return len >= 10;
        };
        const name = e => (e.getAttribute("aria-label") || e.textContent || e.type || e.tagName).trim().replace(/\s+/g, " ").slice(0, 24);
        // The hit area is the box plus an invisible ::before/::after stretched past it, the
        // usual way to give a small icon a 44px target without changing its look
        // (a 15px info icon with a 44px tap area). A pseudo-element counts when it
        // is absolutely placed inside a positioned target, by its own width/height or by
        // negative insets. Centred on the target is assumed: the common translate(-50%) and inset forms.
        const hit = b => {
          const r = b.getBoundingClientRect(); let w = r.width, h = r.height;
          // a static target is no containing block, and a clipping one cuts its own pseudo-element off
          const bs = getComputedStyle(b);
          if (bs.position === "static" || bs.overflowX !== "visible" || bs.overflowY !== "visible") return r;
          for (const p of ["::before", "::after"]) {
            const c = getComputedStyle(b, p);
            if (c.content === "none" || c.content === "normal" || c.display === "none" || c.position !== "absolute") continue;
            const px = v => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };
            const pw = /px$/.test(c.width) ? px(c.width) : r.width + Math.max(0, -px(c.left)) + Math.max(0, -px(c.right));
            const ph = /px$/.test(c.height) ? px(c.height) : r.height + Math.max(0, -px(c.top)) + Math.max(0, -px(c.bottom));
            w = Math.max(w, pw); h = Math.max(h, ph);
          }
          const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
          return { left: cx - w / 2, right: cx + w / 2, top: cy - h / 2, bottom: cy + h / 2, width: w, height: h };
        };
        const all = [...document.querySelectorAll(sel)].map(e => [e, box(e)]).filter(([, b]) => shown(b));
        const rects = all.map(([, b]) => hit(b));
        const bad = [];
        all.forEach(([e, b], i) => {
          const r = rects[i], w = Math.round(r.width), h = Math.round(r.height), link = e.tagName === "A";
          const what = `${e.tagName === "INPUT" ? e.type : e.tagName.toLowerCase()} "${name(b === e ? e : b)}" ${w}x${h}px`;
          if (inSentence(b)) return; // WCAG's inline exception: a target in a sentence is as tall as the line
          if (!link) { if (w < 44 || h < 44) bad.push(`${what}, under 44x44`); return; }
          if (w >= 24 && h >= 24) return;
          const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
          // WCAG's spacing test: another small target's centre is under 24px away, or a big
          // target's box enters the 24px square around this centre
          const near = rects.some((o, j) => {
            if (j === i || all[j][1].contains(b) || b.contains(all[j][1])) return false;
            if (o.width < 24 || o.height < 24) return Math.hypot(o.left + o.width / 2 - cx, o.top + o.height / 2 - cy) < 24;
            return o.left < cx + 12 && o.right > cx - 12 && o.top < cy + 12 && o.bottom > cy - 12;
          });
          if (near) bad.push(`${what}, under 24px with a neighbour too close`);
        });
        return bad;
      });
      say(!small.length, "tap targets big enough", small.length ? small.slice(0, 6).join(" | ") : "every control 44px or more, links clear of their neighbours");
    }

    // every body row of a table is one fixed height. A table
    // whose rows are ALL their own labelled category (<th scope=row>, a
    // matrix/cross-tab like an hour-by-metric grid) is not a record list —
    // different rows legitimately need different heights, skip it.
    const tables = await page.evaluate(() => {
      const bad = [];
      for (const t of document.querySelectorAll("table")) {
        const trs = [...t.querySelectorAll("tbody tr")];
        if (trs.length > 1 && trs.every(r => r.querySelector(":scope > th[scope=row]"))) continue;
        const hs = trs.map(r => Math.round(r.getBoundingClientRect().height)).filter(h => h > 0);
        if (hs.length > 1 && Math.max(...hs) - Math.min(...hs) > 1) bad.push(`${t.id || t.className || "table"} rows ${Math.min(...hs)}–${Math.max(...hs)}px`);
      }
      return bad;
    });
    say(!tables.length, "table rows one height", tables.length ? tables.join(" | ") : "steady grid");

    // hover changes look, never size or position. Read as rects
    // (x, y, width, height + scroll), never offset*: offsetWidth is undefined on SVG,
    // and offsets miss transform. Chart marks = an element that carries its own <title>
    // (generic, no class names): first, middle, last per svg, plus every .proof (their slots are reserved).
    const targets = await page.$$("button, a, [role=tab], .chip, tbody tr");
    const markHandle = await page.evaluateHandle(() => {
      const out = [];
      for (const svg of document.querySelectorAll("svg")) {
        const marks = [...svg.querySelectorAll("[tabindex], *:has(> title)")].filter(e => e.tagName.toLowerCase() !== "svg");
        for (const i of new Set([0, Math.floor((marks.length - 1) / 2), marks.length - 1])) if (marks[i]) out.push(marks[i]);
      }
      // proofs first (cap 8): a page with many charts must not push them out of the 24
      return [...[...document.querySelectorAll(".proof")].slice(0, 8), ...out].slice(0, 24);
    });
    const marks = [];
    for (const p of await markHandle.getProperties()) { const h = p[1].asElement(); if (h) marks.push(h); }
    const boxOf = e => { const r = e.getBoundingClientRect(); return [r.x + scrollX, r.y + scrollY, r.width, r.height]; };
    const nameOf = e => (e.ownerSVGElement ? "svg>" : "") + e.tagName.toLowerCase() + "." + String((e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className) || "").slice(0, 20);
    // Descendants with a box that stick out of the viewport (>2px), as "name by Npx".
    // The size comes from the run, not innerWidth: a phone viewport grows to fit
    // overflowing content, which would hide exactly the overflow being looked for.
    // A mark's sibling <text> (the tap-to-reveal value) is part of what focus shows.
    // A focusable SVG target with an aria-label also owns the element drawn right after it
    // (a <g> readout card shown on hover/focus): that sibling and its parts count too.
    const outBy = (e, vp) => {
      const nameOf = e => (e.ownerSVGElement ? "svg>" : "") + e.tagName.toLowerCase() + "." + String((e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className) || "").slice(0, 20);
      const sib = e.nextElementSibling, tag = sib?.tagName.toLowerCase();
      const card = e.ownerSVGElement && e.hasAttribute("tabindex") && e.hasAttribute("aria-label") && tag === "g";
      const parts = [...e.querySelectorAll("*"), ...(tag === "text" ? [sib] : []), ...(card ? [sib, ...sib.querySelectorAll("*")] : [])];
      return parts.flatMap(d => {
        const r = d.getBoundingClientRect();
        if (!r.width && !r.height) return [];
        // inline SVG clips at its own edge, so an SVG part must also stay inside its chart
        const o = d.ownerSVGElement?.getBoundingClientRect();
        const px = Math.round(Math.max(-r.left, r.right - vp.w, -r.top, r.bottom - vp.h,
          ...(o ? [o.left - r.left, r.right - o.right, o.top - r.top, r.bottom - o.bottom] : [])));
        return px > 2 ? [nameOf(d) + " by " + px + "px"] : [];
      });
    };
    const moved = [], tipOut = [];
    const all = [...targets.slice(0, 25), ...marks];
    for (const el of all) {
      // Read it where the hover will find it: a sticky element sits elsewhere once the
      // page scrolls, and hover scrolls first (a sticky copy button).
      await el.evaluate(e => e.scrollIntoView({ block: "center", behavior: "instant" }));
      const before = await el.evaluate(boxOf);
      const outBefore = await el.evaluate(outBy, { w, h: height });
      await el.hover({ timeout: 2000 }).catch(() => {});
      // Let this element's own finite transitions/animations end (cap 1s): a lift that
      // eases in over .2s has moved <1px at the first read.
      await el.evaluate(async e => {
        const fin = e.getAnimations({ subtree: true }).filter(a => Number.isFinite(a.effect.getComputedTiming().endTime));
        await Promise.race([Promise.all(fin.map(a => a.finished.catch(() => {}))), new Promise(r => setTimeout(r, 1000))]);
      });
      const after = await el.evaluate(boxOf);
      const outHover = await el.evaluate(outBy, { w, h: height });
      await el.evaluate(e => e.focus && e.focus({ preventScroll: true }));
      const outFocus = await el.evaluate(outBy, { w, h: height });
      await page.mouse.move(0, 0);
      await el.evaluate(e => e.blur && e.blur());
      const who = await el.evaluate(nameOf);
      if (before.some((v, i) => Math.abs(v - after[i]) > 1)) moved.push(who);
      for (const o of [...outHover, ...outFocus]) if (!outBefore.includes(o)) { tipOut.push(`${who}: ${o}`); break; }
    }
    say(!moved.length, "hover moves nothing", moved.length ? moved.slice(0, 3).join(", ") : `${Math.min(targets.length, 25)} elements and ${marks.length} chart marks steady under the pointer`);
    say(!tipOut.length, "hover tip fits", tipOut.length ? tipOut.slice(0, 3).join(" | ") : `${all.length} targets keep their hover and focus content on screen`);

    // floating layers: hover (then focus) each target; a layer is a
    // box that was not shown before, positioned absolute or fixed, at least 40x20px.
    // Three readings per layer: it covers no control outside it that could be clicked
    // without it (38), nothing inside it opens a second layer on top (39), and its text
    // is not just its row's text again (40). A pass that drives each element on its own
    // saw none of this (a card over the row's own source chip, a popover in the card,
    // cards that only repeated the row).
    // A focusable element that is not a control (tabindex on a row or a label) is how a
    // hover card is usually opened: without it a table of such rows opened 0 of 259 cards.
    const layerSel = "button, a[href], [role=tab], .chip, tbody tr, [aria-describedby], [data-tip], [data-tooltip], [aria-haspopup], [tabindex]:not([tabindex='-1'])" + (cfg.hovers ? ", " + cfg.hovers.join(", ") : "");
    await page.evaluate(() => {
      const shown = e => { if (!e.getClientRects().length) return false; for (let x = e; x; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.visibility === "hidden" || cs.opacity === "0") return false; } return true; };
      const floating = e => { const p = getComputedStyle(e).position, r = e.getBoundingClientRect(); return (p === "absolute" || p === "fixed") && r.width >= 40 && r.height >= 20 && shown(e); };
      const name = e => { const c = String((e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className) || "").trim().split(/\s+/)[0].slice(0, 20); return e.tagName.toLowerCase() + (c ? "." + c : ""); };
      // the layers shown now that `before` did not hold, outermost only
      const fresh = before => { const all = [...document.querySelectorAll("body *")].filter(e => !before.has(e) && floating(e)); return all.filter(e => !all.some(o => o !== e && o.contains(e))); };
      const words = s => new Set((s.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}.,]*/gu) || []).map(w => w.replace(/[.,]+$/, "")).filter(w => w.length > 1));
      window.__pcLayers = { shown, floating, name, fresh, words };
    });
    // 40 visible targets, spread evenly over the page, never just the first 40 in the source
    const visible = [];
    for (const h of await page.$$(layerSel)) if (await h.isVisible().catch(() => false)) visible.push(h);
    const step = Math.max(1, visible.length / 40);
    const layerTargets = Array.from({ length: Math.min(40, visible.length) }, (_, i) => visible[Math.floor(i * step)]);
    const covers = [], stacked = [], echoes = [], layerErrors = [];
    let layersSeen = 0;
    for (const el of layerTargets) try {
      await el.evaluate(e => { e.scrollIntoView({ block: "center", behavior: "instant" }); window.__pcBase = new Set([...document.querySelectorAll("body *")].filter(window.__pcLayers.floating)); });
      await el.hover({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(250);
      let open = await el.evaluate(() => window.__pcLayers.fresh(window.__pcBase).length);
      if (!open) { await el.evaluate(e => e.focus && e.focus({ preventScroll: true })); await page.waitForTimeout(250); open = await el.evaluate(() => window.__pcLayers.fresh(window.__pcBase).length); }
      if (open) {
        layersSeen++;
        const r = await el.evaluate(trigger => {
          const L = window.__pcLayers, layers = L.fresh(window.__pcBase), who = L.name(trigger), out = { covers: [], echo: null };
          const control = "a[href], button, input, select, textarea, [role=button], [role=tab], [tabindex]:not([tabindex='-1'])";
          // a modal (aria-modal, a phone sheet) blocks the page on purpose: neither it nor its
          // empty aria-hidden dim layer "covers" a control; its words are still judged (40)
          const modal = [...document.querySelectorAll("[aria-modal=true]")].find(L.shown);
          for (const layer of layers) {
            const lr = layer.getBoundingClientRect();
            const blocks = modal && (layer === modal || layer.contains(modal) || (layer.getAttribute("aria-hidden") === "true" && !(layer.textContent || "").trim()));
            if (!blocks) for (const c of document.querySelectorAll(control)) {
              if (layer.contains(c) || c.contains(trigger) || trigger.contains(c) || !L.shown(c)) continue;
              const cr = c.getBoundingClientRect(), x = cr.left + cr.width / 2, y = cr.top + cr.height / 2;
              if (x < lr.left || x > lr.right || y < lr.top || y > lr.bottom || y < 0 || y > innerHeight) continue;
              const hit = document.elementFromPoint(x, y);
              if (!hit || !layer.contains(hit)) continue;
              // could it be clicked with the layer gone? then the layer took it away
              const v = layer.style.visibility; layer.style.visibility = "hidden";
              const free = document.elementFromPoint(x, y); layer.style.visibility = v;
              if (free && (free === c || c.contains(free))) out.covers.push(`${L.name(layer)} over ${L.name(c)} (opened by ${who})`);
            }
            // 40: the words of the layer against the words of its row, the layer's own text left out
            // a trigger that holds its own text (a focusable row) is the row
            const row = trigger.closest("tr, li, [role=row]") || ((trigger.innerText || trigger.textContent || "").trim().length > 15 ? trigger : trigger.parentElement);
            const rowText = [...row.childNodes].filter(n => !n.contains || !n.contains(layer) && !layer.contains(n)).map(n => n.textContent).join(" ");
            const lw = [...L.words(layer.innerText || layer.textContent || "")], rw = L.words(rowText);
            const added = lw.filter(w => !rw.has(w)).length;
            if (lw.length >= 3 && added / lw.length < 0.3) out.echo = `${L.name(layer)} opened by ${who}: ${added} of ${lw.length} words not already in the row`;
          }
          window.__pcFirst = new Set(layers);
          window.__pcBase2 = new Set([...document.querySelectorAll("body *")].filter(L.floating));
          return out;
        });
        covers.push(...r.covers);
        if (r.echo) echoes.push(r.echo);
        // 39: hover, then click (buttons only, never a link), what sits inside the layer
        const inner = await page.evaluateHandle(() => [...window.__pcFirst].flatMap(l => [...l.querySelectorAll("button, [aria-haspopup], [aria-expanded], [tabindex]:not([tabindex='-1'])")]).slice(0, 4));
        for (const p of await inner.getProperties()) {
          const h = p[1].asElement(); if (!h || !await h.isVisible().catch(() => false)) continue;
          await h.hover({ timeout: 1000 }).catch(() => {});
          await page.waitForTimeout(200);
          if (await h.evaluate(e => e.tagName === "BUTTON" && e.type !== "submit" && !window.__pcLayers.fresh(window.__pcBase2).length)) { await h.click({ timeout: 1000 }).catch(() => {}); await page.waitForTimeout(200); }
          const s = await page.evaluate(() => {
            const L = window.__pcLayers, still = [...window.__pcFirst].filter(L.shown);
            const second = L.fresh(window.__pcBase2).filter(e => !window.__pcFirst.has(e));
            return still.length && second.length ? `${second.map(L.name).join(", ")} opened over ${still.map(L.name).join(", ")}` : null;
          });
          if (s) { stacked.push(s); break; }
        }
        await inner.dispose();
      }
      await page.keyboard.press("Escape").catch(() => {});
      await page.mouse.move(0, 0);
      await el.evaluate(e => { e.blur && e.blur(); document.activeElement?.blur?.(); });
      await page.waitForTimeout(150);
    } catch (e) { layerErrors.push(String(e.message).split("\n")[0].slice(0, 80)); }
    // a target the check could not drive is reported, never silently counted as a pass
    const seen = `${layersSeen} hover or focus layers opened` + (layerErrors.length ? `; ${layerErrors.length} targets could not be driven (${layerErrors[0]})` : "");
    say(!covers.length, "layer covers no control", covers.length ? [...new Set(covers)].slice(0, 3).join(" | ") : seen);
    say(!stacked.length, "one layer at a time", stacked.length ? stacked.slice(0, 3).join(" | ") : seen);
    say(!echoes.length, "layer adds information", echoes.length ? echoes.slice(0, 3).join(" | ") : seen);

    // clipped text — a button/pill/chip/label whose text is cut off with no
    // ellipsis on purpose. scrollWidth > clientWidth means the content does
    // not fit; overflow hidden + no text-overflow ellipsis means it's just cut.
    const clipped = await page.evaluate(() => {
      const bad = [];
      for (const e of document.querySelectorAll("button, [role=button], .chip, .pill, .badge, .label, .tag")) {
        const cs = getComputedStyle(e);
        if (cs.overflow === "hidden" || cs.overflowX === "hidden") {
          if (e.scrollWidth > e.clientWidth + 1 && cs.textOverflow !== "ellipsis")
            bad.push(e.tagName.toLowerCase() + "." + String(e.className || "").slice(0, 20) + ` "${e.textContent.trim().slice(0, 20)}"`);
        }
      }
      return bad;
    });
    say(!clipped.length, "no clipped text", clipped.length ? clipped.slice(0, 3).join(", ") : "every label fits or ellipsises");

    // one left edge. Wide blocks under one parent should all
    // start at the same x. A little off (2–24px) is a slip; far off is an
    // indent or a centred column on purpose, so leave it. Skips sideways scrollers.
    const edges = await page.evaluate(() => {
      // Compare brothers and sisters only: a card's inside is further in than the
      // card itself on purpose, so the whole page never shares one x (comparing
      // the whole page cried wolf).
      const bad = [];
      for (const parent of document.querySelectorAll("body, body *")) {
        const ox = getComputedStyle(parent).overflowX;
        if (ox === "auto" || ox === "scroll") continue;
        const pw = parent.getBoundingClientRect().width;
        const kids = [...parent.children].filter(e => {
          const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
          return r.height > 0 && r.width > pw * 0.6 && cs.position !== "fixed" && cs.position !== "absolute" && cs.display !== "inline";
        });
        if (kids.length < 3) continue;
        const count = {};
        for (const k of kids) { const x = Math.round(k.getBoundingClientRect().left); count[x] = (count[x] || 0) + 1; }
        const main = +Object.keys(count).sort((x, y) => count[y] - count[x])[0];
        for (const k of kids) {
          const r = k.getBoundingClientRect(), x = Math.round(r.left), d = Math.abs(x - main);
          // sticks out the same on both sides = centred on purpose (a slider whose
          // grip must reach both track ends), lined up by its middle, not its edge
          const ref = kids.find(o => Math.round(o.getBoundingClientRect().left) === main).getBoundingClientRect();
          if (Math.abs((r.left + r.right) - (ref.left + ref.right)) <= 2) continue;
          if (d >= 2 && d <= 24) bad.push(`${k.tagName.toLowerCase()}.${String(k.className || "").slice(0, 20)} starts at ${x}px, its neighbours at ${main}px`);
        }
      }
      return bad;
    });
    say(!edges.length, "blocks share a left edge", edges.length ? edges.slice(0, 3).join(" | ") : "one edge");

    // cards. A card is a box the eye sees as one: its own
    // border, fill or shadow, at least 80x40px, not a control. Three readings:
    // cards side by side share top, height and a pinned last action (31); sibling
    // cards start their text at one inset (32: a 3px and a 4px stripe put the text 7px apart); and never three boxes deep (33).
    const cards = await page.evaluate(() => {
      const bgOf = e => { for (let x = e; x; x = x.parentElement) { const c = getComputedStyle(x).backgroundColor; if (c !== "rgba(0, 0, 0, 0)" && c !== "transparent") return c; } return "rgb(255, 255, 255)"; };
      const isCard = e => {
        if (/^(BUTTON|INPUT|SELECT|TEXTAREA|IMG|VIDEO|CANVAS|IFRAME|svg|TABLE|THEAD|TBODY|TR|TD|TH|DIALOG|HTML|BODY|MAIN)$/.test(e.tagName) || e.getAttribute("role") === "button") return false;
        const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
        if (r.width < 80 || r.height < 40 || cs.visibility === "hidden" || cs.position === "fixed") return false;
        // a link with only text is a button, however tall it wraps; a map is a picture;
        // the sheet that holds the page's h1 is the page, not a card in it
        if (e.tagName === "A" && !e.firstElementChild || e.matches(".leaflet-container") || e.querySelector("h1")) return false;
        const sides = ["Top", "Right", "Bottom", "Left"].filter(s => parseFloat(cs[`border${s}Width`]) > 0 && cs[`border${s}Style`] !== "none").length;
        const fill = cs.backgroundColor !== "rgba(0, 0, 0, 0)" && e.parentElement && cs.backgroundColor !== bgOf(e.parentElement);
        return sides >= 3 || fill || cs.boxShadow !== "none";
      };
      const name = e => { const c = String(e.className || "").trim().split(/\s+/)[0].slice(0, 20); return e.tagName.toLowerCase() + (c ? "." + c : ""); };
      // where the eye sees the text start: the leftmost visible glyph, not a wrapper and
      // not the first text in the source (a grid can draw a later node first). Centred
      // or right-aligned text has no inset to compare.
      const textLeft = e => {
        const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT, { acceptNode: n => n.textContent.trim() && n.parentElement.getClientRects().length ? 1 : 3 });
        let left = null;
        for (let n = w.nextNode(); n; n = w.nextNode()) {
          if (/center|right|end/.test(getComputedStyle(n.parentElement).textAlign)) return null;
          const rg = document.createRange(); rg.selectNodeContents(n);
          for (const r of rg.getClientRects()) if (r.width && (left === null || r.left < left)) left = r.left;
        }
        return left;
      };
      const row = [], inset = [], deep = [], grid = [];
      for (const parent of document.querySelectorAll("body, body *")) {
        const kids = [...parent.children].filter(isCard);
        if (kids.length < 2) continue;
        // 31: one row = the cards whose top falls inside the first card's height
        const rows = [];
        for (const k of kids) {
          const r = k.getBoundingClientRect();
          const rw = rows.find(g => { const f = g[0].getBoundingClientRect(); return r.top < f.bottom && f.top < r.bottom && g.every(o => Math.abs(o.getBoundingClientRect().left - r.left) > 1); });
          rw ? rw.push(k) : rows.push([k]);
        }
        // 41: a grid that wraps fills its rows evenly: 4 + 4 or 5 + 4, never 5 + 3
        const counts = rows.map(g => g.length);
        if (counts.length > 1 && Math.max(...counts) - Math.min(...counts) > 1) grid.push(`${name(parent)}: ${kids.length} cards laid out ${counts.join(" + ")}`);
        for (const side of rows.filter(g => g.length > 1)) {
          const sr = side.map(k => k.getBoundingClientRect());
          const tops = sr.map(r => Math.round(r.top)), hs = sr.map(r => Math.round(r.height));
          if (Math.max(...hs) - Math.min(...hs) > 1) row.push(`${name(parent)}: ${side.length} cards, heights ${[...new Set(hs)].join("/")}px`);
          else if (Math.max(...tops) - Math.min(...tops) > 1) row.push(`${name(parent)}: ${side.length} cards, tops ${[...new Set(tops)].join("/")}px`);
          // the closing link or button of each card sits at one distance from its bottom
          const last = side.map(k => k.lastElementChild);
          if (last.every(l => l && (l.matches("a, button") || l.querySelector("a, button")) && l.tagName === last[0].tagName)) {
            const gaps = last.map((l, i) => Math.round(sr[i].bottom - l.getBoundingClientRect().bottom));
            if (Math.max(...gaps) - Math.min(...gaps) > 2) row.push(`${name(parent)}: ${name(last[0])} sits ${[...new Set(gaps)].join("/")}px above the card bottom`);
          }
        }
        // 32: the text starts at the same inset in every sibling card that starts on the same
        // edge (centred text has none). A band that bleeds wider than its siblings puts its text
        // back on the column edge on purpose: different edge, not compared.
        const byEdge = {};
        for (const k of kids) { const t = textLeft(k), x = Math.round(k.getBoundingClientRect().left); if (t !== null) (byEdge[x] = byEdge[x] || []).push([k, Math.round(t - x)]); }
        for (const ins of Object.values(byEdge).filter(g => g.length > 1)) {
          const v = ins.map(x => x[1]), d = Math.max(...v) - Math.min(...v);
          if (d >= 2 && d <= 24) inset.push(`${name(parent)}: text starts ${ins.map(([k, x]) => `${x}px into ${name(k)}`).join(", ")}`);
        }
      }
      // 33: a card inside a card inside a card
      for (const e of document.querySelectorAll("body *")) {
        if (!isCard(e)) continue;
        const chain = [e];
        for (let x = e.parentElement; x && chain.length < 3; x = x.parentElement) if (isCard(x)) chain.push(x);
        if (chain.length >= 3) deep.push(chain.map(name).join(" in "));
      }
      return { row, inset, grid, deep: [...new Set(deep)] };
    });
    say(!cards.row.length, "cards in a row line up", cards.row.length ? cards.row.slice(0, 3).join(" | ") : "every row of cards is level");
    say(!cards.inset.length, "card text shares an inset", cards.inset.length ? cards.inset.slice(0, 3).join(" | ") : "sibling cards start their text at one inset");
    say(!cards.deep.length, "no box in a box in a box", cards.deep.length ? cards.deep.slice(0, 3).join(" | ") : "at most two boxes deep");
    say(!cards.grid.length, "card rows balanced", cards.grid.length ? cards.grid.slice(0, 3).join(" | ") : "every wrapping grid fills its rows evenly");

    // worst-case content — product-ux B. A row of controls was designed around
    // today's labels; tomorrow's is longer ("Long Station Name"). Stretch every
    // label in a control row by half and it must neither wrap (row grows) nor
    // get cut with no ellipsis. Restores the text afterwards.
    const stretched = await page.evaluate(() => {
      const bad = [];
      for (const parent of document.querySelectorAll("body *")) {
        const kids = [...parent.children].filter(e => (e.tagName === "BUTTON" || e.getAttribute("role") === "tab" || e.classList.contains("chip")) && e.getBoundingClientRect().height > 0 && e.children.length === 0 && e.textContent.trim().length > 2);
        if (kids.length < 2) continue;
        if (new Set(kids.map(e => Math.round(e.getBoundingClientRect().top))).size !== 1) continue;
        for (const k of kids) {
          const was = k.textContent, h0 = k.getBoundingClientRect().height;
          k.textContent = was + " " + was.slice(0, Math.ceil(was.length / 2));
          const cs = getComputedStyle(k), grew = k.getBoundingClientRect().height > h0 + 1;
          const cut = k.scrollWidth > k.clientWidth + 1 && cs.textOverflow !== "ellipsis";
          if (grew || cut) bad.push(`"${was.trim().slice(0, 18)}" ${grew ? "wraps" : "is cut off"} when the label gets longer`);
          k.textContent = was;
        }
      }
      return bad;
    });
    say(!stretched.length, "long label still fits", stretched.length ? stretched.slice(0, 3).join(" | ") : "control rows survive a longer label");

    // body text — type floors, heading rhythm, phone edge margin (tight leading, tiny text,
    // line length, wide tracking).
    // Body text = p, li, td, dd, blockquote with 20+ characters of its own text.
    // Buttons, nav, labels and uppercase kickers are UI labels: out of scope for
    // line length and letter-spacing. `ignoreText` in the config opts a selector out.
    const typeFloors = await page.evaluate(({ skip }) => {
      const ownText = e => [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.nodeValue).join(" ").replace(/\s+/g, " ").trim();
      const rectsOf = n => { const r = document.createRange(); r.selectNodeContents(n); return [...r.getClientRects()].filter(x => x.width > 0 && x.height > 0); };
      const ownRects = e => [...e.childNodes].filter(n => n.nodeType === 3 && n.nodeValue.trim()).flatMap(rectsOf);
      const name = e => e.tagName.toLowerCase() + (e.classList[0] ? "." + e.classList[0].slice(0, 20) : "") + ` "${ownText(e).slice(0, 22)}"`;
      const shown = e => {
        if (!ownRects(e).length || getComputedStyle(e).visibility === "hidden" || e.closest('[aria-hidden="true"], [hidden]')) return false;
        const d = e.closest("details:not([open])"); if (d && !e.closest("summary")) return false;
        return !(skip.length && e.closest(skip.join(",")));
      };
      const body = [...document.querySelectorAll("p, li, td, dd, blockquote")].filter(e => ownText(e).length >= 20 && shown(e));
      const ui = e => e.closest('button, nav, summary, label, [role=tab], [role=button], [role=menuitem]') || getComputedStyle(e).textTransform === "uppercase" || getComputedStyle(e).fontVariantCaps !== "normal";
      // rendered lines = own text rects grouped by their top edge
      const lineTops = (e, fs) => { const tops = []; for (const r of ownRects(e).map(x => x.top).sort((a, b) => a - b)) if (!tops.length || r - tops[tops.length - 1] > fs * 0.4) tops.push(r); return tops; };
      // characters on each rendered line, counted one Range per character
      const charsPerLine = (e, fs) => {
        const per = new Map();
        for (const n of [...e.childNodes].filter(n => n.nodeType === 3)) for (let i = 0; i < n.nodeValue.length && i < 2500; i++) {
          if (!n.nodeValue[i].trim()) continue;
          const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1);
          const b = r.getBoundingClientRect(); if (!b.width) continue;
          const key = Math.round(b.top / (fs * 0.4)); per.set(key, (per.get(key) || 0) + 1);
        }
        return [...per.values()];
      };
      const out = { lh: [], size: [], len: [], track: [], rhythm: [], count: body.length };
      for (const e of body) {
        const cs = getComputedStyle(e), fs = parseFloat(cs.fontSize);
        const tops = lineTops(e, fs);
        if (tops.length > 1) {
          const pitch = Math.min(...tops.slice(1).map((t, i) => t - tops[i]));
          if (pitch / fs < 1.29) out.lh.push(`${name(e)} line height ${(pitch / fs).toFixed(2)}x`);
        }
        if (fs < 12) out.size.push(`${name(e)} ${fs}px`);
        if (ui(e)) continue;
        const ls = cs.letterSpacing === "normal" ? 0 : parseFloat(cs.letterSpacing);
        if (ls / fs > 0.05) out.track.push(`${name(e)} letter-spacing ${(ls / fs).toFixed(2)}em`);
        // a cheap capacity guess first (width / half the font size), then the real count per line
        const pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
        if ((e.clientWidth - pad) / (0.5 * fs) > 57) {
          const lines = charsPerLine(e, fs), long = lines.filter(c => c > 80);
          if (long.length >= Math.min(2, lines.length)) out.len.push(`${name(e)} ${Math.max(...lines)} characters on a line`);
        }
      }
      // heading rhythm: the gap above a heading beats the gap below it
      for (const h of document.querySelectorAll("h1, h2, h3, h4")) {
        if (!ownRects(h).length || h.closest('[aria-hidden="true"], [hidden]') || (skip.length && h.closest(skip.join(",")))) continue;
        const prev = h.previousElementSibling, next = h.nextElementSibling;
        if (!prev || !next) continue;
        const flow = x => { const p = getComputedStyle(x).position; return p !== "absolute" && p !== "fixed" && x.getBoundingClientRect().height > 0; };
        if (!flow(prev) || !flow(next)) continue;
        const hr = h.getBoundingClientRect(), pr = prev.getBoundingClientRect(), nr = next.getBoundingClientRect();
        if (pr.bottom > hr.top + 1 || nr.top < hr.bottom - 1) continue; // side by side, not stacked
        const above = Math.round(hr.top - pr.bottom), below = Math.round(nr.top - hr.bottom);
        if (above <= below) out.rhythm.push(`${name(h)} ${above}px above, ${below}px below`);
      }
      return out;
    }, { skip: cfg.ignoreText || [] });
    const f = typeFloors;
    say(!f.lh.length, "body text line height", f.lh.length ? f.lh.slice(0, 3).join(" | ") : `${f.count} text blocks at 1.3x or more`);
    say(!f.size.length, "body text size", f.size.length ? f.size.slice(0, 3).join(" | ") : "none under 12px");
    say(!f.len.length, "body text line length", f.len.length ? f.len.slice(0, 3).join(" | ") : "no line over 80 characters");
    say(!f.track.length, "body text letter-spacing", f.track.length ? f.track.slice(0, 3).join(" | ") : "none over 0.05em");
    say(!f.rhythm.length, "heading rhythm", f.rhythm.length ? f.rhythm.slice(0, 3).join(" | ") : "every heading has more space above than below");

    // text at rest — scroll the whole page in half-screen steps; at each stop, every text
    // element whose first line sits in the middle of the screen (the top edge counts at the top of the page, the bottom edge at the foot) must (a) not be invisible
    // (opacity 0 on it or an ancestor: a scroll reveal that never fired), (b) not be covered
    // (elementFromPoint at the centre of its first line lands on it, a parent or a child, or
    // on something that paints nothing there), (c) on body text keep 12px (phones) or 16px
    // from both screen edges. A verdict needs every sighting to agree, so a header that
    // covers a line only while it scrolls away does not count.
    const atRest = await page.evaluate(async ({ skip, vw }) => {
      const ownText = e => [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.nodeValue).join(" ").replace(/\s+/g, " ").trim();
      const ownRects = e => [...e.childNodes].filter(n => n.nodeType === 3 && n.nodeValue.trim()).flatMap(n => { const r = document.createRange(); r.selectNodeContents(n); return [...r.getClientRects()].filter(x => x.width > 0 && x.height > 0); });
      const name = e => e.tagName.toLowerCase() + (e.classList?.[0] ? "." + e.classList[0].slice(0, 20) : "") + ` "${ownText(e).slice(0, 22)}"`;
      const opacity = e => { let o = 1; for (let n = e; n && n.nodeType === 1; n = n.parentElement) o *= +getComputedStyle(n).opacity; return o; };
      const wait = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const settle = async () => {
        await wait(); await new Promise(r => setTimeout(r, 150));
        const moving = document.getAnimations().filter(a => a.effect?.getComputedTiming().iterations !== Infinity);
        await Promise.race([Promise.all(moving.map(a => a.finished.catch(() => {}))), new Promise(r => setTimeout(r, 2000))]);
        await wait();
      };
      // closed on purpose: dialogs, menus, tips, popovers, panels a collapsed button controls
      const closedIds = new Set([...document.querySelectorAll('[aria-expanded="false"][aria-controls]')].flatMap(b => b.getAttribute("aria-controls").split(" ")));
      const byDesign = e => !!e.closest('[aria-hidden="true"], [hidden], dialog, [role=dialog], [aria-modal=true], [role=menu], [role=tooltip], [popover], details:not([open]) > :not(summary)')
        || [...closedIds].some(id => document.getElementById(id)?.contains(e));
      const alpha = c => { const m = c.match(/rgba?\(([^)]+)\)/); return !m ? (c === "transparent" ? 0 : 1) : m[1].split(",").length < 4 ? 1 : +m[1].split(",")[3]; };
      const paintsAt = (h, x, y) => {
        if (opacity(h) < 0.05) return false;
        if (/^(IMG|VIDEO|CANVAS|IFRAME|PICTURE|svg)$/i.test(h.tagName)) return true;
        const cs = getComputedStyle(h);
        // An SVG shape paints only through a visible fill or stroke: a hit area drawn with fill-opacity 0
        // (the chart kit's .c-hit) or fill transparent takes the tap but hides nothing.
        if (h.ownerSVGElement) {
          const filled = cs.fill !== "none" && alpha(cs.fill) * +cs.fillOpacity > 0.05;
          const stroked = cs.stroke !== "none" && parseFloat(cs.strokeWidth) > 0 && alpha(cs.stroke) * +cs.strokeOpacity > 0.05;
          return filled || stroked;
        }
        if (alpha(cs.backgroundColor) > 0.05 || cs.backgroundImage !== "none") return true;
        return ownRects(h).some(r => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom);
      };
      const inScroller = e => { for (let n = e.parentElement; n; n = n.parentElement) { const ox = getComputedStyle(n).overflowX; if (ox === "auto" || ox === "scroll") return true; } return false; };
      // Text a scroll box clips (rows below a max-height list) sits outside the box's own area, so whatever
      // the page paints there is not covering it: the row is scrolled away, not hidden under something.
      const clippedAway = (e, x, y) => { for (let n = e.parentElement; n && n !== document.body; n = n.parentElement) { const c = getComputedStyle(n); if (!/(auto|scroll|hidden|clip)/.test(c.overflowX + c.overflowY)) continue; const r = n.getBoundingClientRect(); if (x < r.left || x > r.right || y < r.top || y > r.bottom) return true; } return false; };
      const bodyTag = /^(P|LI|TD|DD|BLOCKQUOTE)$/;
      const edge = vw <= 480 ? 12 : 16;
      const seen = new Map();
      const modalOpen = () => [...document.querySelectorAll("dialog[open], [aria-modal=true]")].some(d => d.getClientRects().length);
      const H = innerHeight, max = document.documentElement.scrollHeight - H;
      for (let y = 0, step = 0; step < 80; step++, y = Math.min(y + H * 0.5, max)) {
        scrollTo({ top: y, behavior: "instant" }); await settle();
        const open = modalOpen();
        for (const e of document.querySelectorAll("body *")) {
          if (/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|TITLE|OPTION)$/.test(e.tagName)) continue;
          const rs = ownRects(e); if (!rs.length) continue;
          const cx = rs[0].left + rs[0].width / 2, cy = rs[0].top + rs[0].height / 2;
          if (cy < (y === 0 ? 0 : H * 0.1) || cy > (y >= max ? H : H * 0.9) || cx < 0 || cx > vw) continue;
          if (skip.length && e.closest(skip.join(","))) continue;
          const s = seen.get(e) || { e, hidden: true, covered: true, edge: true, body: bodyTag.test(e.tagName) && ownText(e).length >= 20 };
          seen.set(e, s);
          const gone = opacity(e) < 0.01 || getComputedStyle(e).visibility === "hidden";
          s.hidden &&= gone && !byDesign(e);
          if (gone || open || byDesign(e) || clippedAway(e, cx, cy)) s.covered = false;
          else { const hit = document.elementFromPoint(cx, cy); s.covered &&= !!hit && !e.contains(hit) && !hit.contains(e) && paintsAt(hit, cx, cy); if (s.covered) s.by = hit; }
          const left = Math.min(...rs.map(r => r.left)), right = Math.max(...rs.map(r => r.right));
          s.edge &&= s.body && !gone && !inScroller(e) && (left < edge - 0.5 || vw - right < edge - 0.5);
          if (s.edge) s.sides = `${Math.round(left)}px left, ${Math.round(vw - right)}px right`;
        }
        if (y >= max) break;
      }
      scrollTo({ top: 0, behavior: "instant" });
      const all = [...seen.values()];
      return {
        count: all.length,
        hidden: all.filter(s => s.hidden).map(s => name(s.e)),
        covered: all.filter(s => s.covered).map(s => `${name(s.e)} under ${s.by.tagName.toLowerCase()}${s.by.classList[0] ? "." + s.by.classList[0].slice(0, 20) : ""}`),
        edge: all.filter(s => s.edge).map(s => `${name(s.e)} ${s.sides} (needs ${edge}px)`),
        edgeLimit: edge,
      };
    }, { skip: cfg.ignoreText || [], vw: w });
    say(!atRest.hidden.length, "text visible at rest", atRest.hidden.length ? atRest.hidden.slice(0, 3).join(" | ") : `${atRest.count} text elements shown once scrolled to`);
    say(!atRest.covered.length, "text not covered", atRest.covered.length ? atRest.covered.slice(0, 3).join(" | ") : "nothing paints over the text");
    say(!atRest.edge.length, "text edge margin", atRest.edge.length ? atRest.edge.slice(0, 3).join(" | ") : `body text keeps ${atRest.edgeLimit}px from both screen edges`);

    // Every scroll the checks make is instant: on a page with scroll-behavior: smooth a
    // plain scrollIntoView glides for half a second, and a reading taken mid-glide looks
    // like the control scrolled the page.
    // controls must not shake the page. Drag every slider through its
    // range, flip every radio, toggle every disclosure button in a header or nav, and
    // measure three things after each step: the document did not get taller or shorter,
    // the control itself did not move, and the page did not scroll. A readout whose text
    // wraps to a different number of lines is the usual cause: the block under the
    // finger grows and shrinks while it is being dragged.
    const shaky = await page.evaluate(async () => {
      const bad = [], wait = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden"; };
      // scrollHeight never drops below the viewport, so on a page shorter than the screen it
      // hides every jump; the body's own box follows the content at any length
      const snap = e => ({ h: document.documentElement.scrollHeight, b: Math.round(document.body.getBoundingClientRect().height), y: Math.round(e.getBoundingClientRect().top + scrollY), s: Math.round(scrollY) });
      const name = e => (e.getAttribute("aria-label") || e.name || e.id || e.textContent || e.className || e.tagName).trim().slice(0, 24);
      const diff = (a, b) => Math.abs(a.h - b.h) > 1 ? `page height ${a.h} -> ${b.h}px` : Math.abs(a.b - b.b) > 1 ? `page height ${a.b} -> ${b.b}px` : Math.abs(a.y - b.y) > 1 ? `control moved ${b.y - a.y}px` : Math.abs(a.s - b.s) > 1 ? `page scrolled ${b.s - a.s}px` : "";
      const fire = e => { e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); };
      // a section that slides in as it scrolls into view moves its controls by design: let
      // every finite animation on the control or its ancestors finish before the first reading
      const settle = async e => {
        await wait();
        const moving = document.getAnimations().filter(a => a.effect?.target?.contains?.(e) && a.effect.getComputedTiming().iterations !== Infinity);
        await Promise.race([Promise.all(moving.map(a => a.finished.catch(() => {}))), new Promise(r => setTimeout(r, 3000))]);
        await wait();
      };
      for (const r of [...document.querySelectorAll("input[type=range]")].filter(vis).slice(0, 8)) {
        r.scrollIntoView({ block: "center", behavior: "instant" }); await settle(r);
        const was = r.value, min = +r.min || 0, max = +r.max || 100, base = snap(r); let worst = "";
        for (let i = 0; i <= 10 && !worst; i++) { r.value = String(min + (max - min) * i / 10); fire(r); await wait(); worst = diff(base, snap(r)); }
        r.value = was; fire(r); await wait();
        if (worst) bad.push(`slider "${name(r)}": ${worst}`);
      }
      const groups = {};
      for (const r of [...document.querySelectorAll("input[type=radio]")]) (groups[r.name] ||= []).push(r);
      for (const g of Object.values(groups).slice(0, 6)) {
        const first = g.find(x => x.checked) || g[0], host = g[0].closest("fieldset, [role=radiogroup], div") || g[0];
        if (!vis(host)) continue;
        host.scrollIntoView({ block: "center", behavior: "instant" }); await settle(host);
        const base = snap(host); let worst = "";
        for (const r of g) { r.checked = true; fire(r); await wait(); worst ||= diff(base, snap(host)); }
        first.checked = true; fire(first); await wait();
        if (worst) bad.push(`choice "${g[0].name}": ${worst}`);
      }
      // a menu button in a header or nav opens OVER the page, it never pushes the page down
      for (const b of [...document.querySelectorAll("header [aria-expanded], nav [aria-expanded]")].filter(vis).slice(0, 4)) {
        scrollTo({ top: 0, behavior: "instant" }); await wait();
        const bar = b.closest("header, nav"), main = document.querySelector("main") || document.body;
        const before = { bar: Math.round(bar.getBoundingClientRect().height), main: Math.round(main.getBoundingClientRect().top), h: document.documentElement.scrollHeight };
        b.click(); await wait(); await new Promise(r => setTimeout(r, 250));
        const after = { bar: Math.round(bar.getBoundingClientRect().height), main: Math.round(main.getBoundingClientRect().top), h: document.documentElement.scrollHeight };
        if (b.getAttribute("aria-expanded") === "true") { b.click(); await wait(); }
        if (Math.abs(after.main - before.main) > 1 || Math.abs(after.h - before.h) > 1)
          bad.push(`menu "${name(b)}": pushes the page down ${after.main - before.main}px (bar ${before.bar} -> ${after.bar}px), it should open over the page`);
      }
      scrollTo({ top: 0, behavior: "instant" });
      return bad;
    });
    say(!shaky.length, "controls do not shake page", shaky.length ? shaky.slice(0, 4).join(" | ") : "sliders, choices and menus leave the layout where it was");

    // dialogs / pop-ups. Click every opener, find whatever
    // dialog-ish element appeared (role=dialog / <dialog> / aria-modal), and
    // check it fits, locks background scroll, and closes again.
    // Only openers a visitor can see: one on a closed tab cannot be clicked, and a swallowed
    // click timeout read as "did nothing visible".
    const openers = [];
    for (const h of await page.$$(openerSelectors.join(","))) if (await h.isVisible().catch(() => false)) openers.push(h);
    for (const opener of openers.slice(0, 6)) {
      const label = await opener.evaluate(e => (e.textContent || e.getAttribute("aria-label") || e.id || e.className || "opener").trim().slice(0, 24));
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" })); // clean baseline — a previous opener's failed lock must not mask this one
      await opener.click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(250);
      const dlg = await page.evaluateHandle(() => [...document.querySelectorAll('[role="dialog"], dialog, [aria-modal="true"]')]
        .find(d => { const r = d.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(d).visibility !== "hidden"; }) || null);
      const dlgEl = dlg.asElement();
      if (!dlgEl) { say(false, `dialog opens: ${label}`, "click did nothing visible"); await dlg.dispose(); continue; }

      const fit = await dlgEl.evaluate((d, [w, h]) => { const r = d.getBoundingClientRect(); return r.left >= -1 && r.top >= -1 && r.right <= w + 1 && r.bottom <= h + 1; }, [w, height]);
      say(fit, `dialog fits: ${label}`, fit ? "inside the viewport" : "overflows the viewport");

      // attempt to scroll the page behind the open dialog — a working scroll
      // lock (overflow hidden on html/body) makes this a no-op.
      const y0 = await page.evaluate(() => window.scrollY);
      // Scroll the way a person does (wheel), never scrollTo: a script can move a
      // locked page, a finger cannot, so scrollTo cries wolf on a correct lock.
      // Phone Safari has no wheel in Playwright: there, read the lock off the style.
      const vp = page.viewportSize();
      let y1 = y0;
      try {
        await page.mouse.move(vp.width / 2, 4);
        await page.mouse.wheel(0, 300);
        await page.waitForTimeout(200);
        y1 = await page.evaluate(() => window.scrollY);
      } catch {
        const locked = await page.evaluate(() => [document.documentElement, document.body].some(e => {
          const c = getComputedStyle(e); return c.overflowY === "hidden" || c.position === "fixed"; }));
        y1 = locked ? y0 : y0 + 300;
      }
      say(Math.abs(y1 - y0) <= 1, `dialog locks scroll: ${label}`, `page behind: ${y0} → ${y1}`);

      await page.keyboard.press("Escape").catch(() => {});
      await page.waitForTimeout(150);
      let stillOpen = await dlgEl.evaluate(d => { const r = d.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(d).visibility !== "hidden"; }).catch(() => false);
      if (stillOpen) {
        const closeBtn = await dlgEl.$("[data-close], .close, .dlg-close, button[aria-label*=luit], button[aria-label*=lose]");
        if (closeBtn) { await closeBtn.click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(150); }
        stillOpen = await dlgEl.evaluate(d => { const r = d.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(d).visibility !== "hidden"; }).catch(() => false);
      }
      say(!stillOpen, `dialog closes: ${label}`, stillOpen ? "Escape and its close button both failed" : "closes clean");
      await grabVideos();
      await dlg.dispose();
    }

    // phone keyboard — 390px only. Opening the on-screen keyboard eats ~40% of
    // viewport height; a dialog/sticky bar positioned for the full height can
    // jump off the top, and text inputs under 16px make Safari zoom the page.
    if (phone) {
      const kbInputs = await page.$$('[role="dialog"] input[type=text], [role="dialog"] input[type=search], [role="dialog"] input:not([type]), dialog input, .sticky input, [class*=sticky] input');
      for (const input of kbInputs.slice(0, 4)) {
        const label = await input.evaluate(e => (e.name || e.id || e.placeholder || "input")).catch(() => "input");
        const fontOk = await input.evaluate(e => parseFloat(getComputedStyle(e).fontSize) >= 16).catch(() => true);
        say(fontOk, `keyboard: input text size: ${label}`, fontOk ? "16px or more" : "under 16px — Safari will zoom");

        await input.focus().catch(() => {});
        await page.setViewportSize({ width: w, height: Math.round(height * 0.6) });
        await page.waitForTimeout(150);
        const visible = await input.evaluate(e => { const r = e.getBoundingClientRect(); return r.top >= -1 && r.bottom <= innerHeight + 1; }).catch(() => false);
        const dlgTop = await input.evaluate(e => { const d = e.closest('[role="dialog"], dialog, [class*=sticky]'); return d ? d.getBoundingClientRect().top : 0; }).catch(() => 0);
        say(visible && dlgTop >= -1, `keyboard: input stays visible: ${label}`, visible ? (dlgTop >= -1 ? "in view" : `dialog top ${Math.round(dlgTop)}px`) : "hidden by the keyboard");
        await page.setViewportSize({ width: w, height });
      }
    }

    // motion stops when asked — reduced motion on, reload, open a fold, then nothing
    // may still be running, in CSS or in SVG SMIL. Measured, never a text search.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload({ waitUntil: "networkidle", timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(cfg.settle ?? 1500);
    // CSS: animations/transitions still running past 1ms. Read right after the load
    // settle and again the instant after the click, before a short fold fade ends.
    const cssRunning = () => page.evaluate(() => {
      const bad = [];
      for (const a of document.getAnimations()) {
        if (a.playState !== "running" || a.effect.getComputedTiming().endTime <= 1) continue;
        const t = a.effect.target;
        bad.push(`${a.animationName || a.transitionProperty || "animation"} on ${t ? t.tagName.toLowerCase() + "." + String((t.className && t.className.baseVal !== undefined ? t.className.baseVal : t.className) || "").slice(0, 20) : "?"}`);
      }
      return bad;
    });
    const running = await cssRunning();
    await page.locator("details:not([open]) > summary").first().click({ timeout: 2000 }).catch(() => {});
    for (const r of await cssRunning()) if (!running.includes(r)) running.push(r);
    // SMIL: only SMIL that is moving counts. A finished fill=freeze, begin="indefinite"
    // or hidden one changes nothing, so sample its target's box and paint three times.
    // The box is read against its own svg: a page that scrolls while the samples are taken
    // (WebKit restoring the scroll after the reload, the fold opened above) moves every
    // box on screen, and failed a paused svg twice in one day (2026-12-12).
    const smil = await page.evaluate(async () => {
      const sel = "animate, animateTransform, animateMotion, set";
      const look = t => { const r = t.getBoundingClientRect(), o = (t.ownerSVGElement || t).getBoundingClientRect(), c = getComputedStyle(t); return [r.x - o.x, r.y - o.y, r.width, r.height, c.fill, c.stroke, c.opacity, c.transform].join("|"); };
      const live = [...document.querySelectorAll("svg")].filter(s => s.querySelector(sel) && !s.animationsPaused());
      const targets = live.map(s => [...s.querySelectorAll(sel)].map(n => n.parentElement));
      const first = targets.map(ts => ts.map(look));
      const moving = new Set();
      for (const wait of [120, 140]) {
        await new Promise(r => setTimeout(r, wait));
        targets.forEach((ts, i) => ts.forEach((t, j) => { if (look(t) !== first[i][j]) moving.add(i); }));
      }
      const all = [...document.querySelectorAll("svg")];
      return [...moving].map(i => "SMIL in svg" + (live[i].getAttribute("class") ? "." + String(live[i].getAttribute("class")).slice(0, 20) : "") + (live[i].getAttribute("aria-label") ? ` "${live[i].getAttribute("aria-label").slice(0, 30)}"` : ` #${all.indexOf(live[i]) + 1} of ${all.length}`));
    });
    running.push(...smil);
    // An SVG in an <img> cannot be paused from outside, so any SMIL in one is reported.
    const imgSmil = await page.evaluate(async () => {
      const out = [];
      for (const img of document.querySelectorAll("img")) {
        const src = img.currentSrc || img.src;
        if (!/^data:image\/svg|\.svg(\?|#|$)/i.test(src)) continue;
        const txt = await fetch(src).then(r => r.text()).catch(() => "");
        if (/<animate|<animateTransform|<animateMotion/i.test(txt)) out.push("SMIL in img " + src.slice(0, 40));
      }
      return out;
    });
    running.push(...imgSmil);
    await page.emulateMedia({ reducedMotion: null });
    say(!running.length, "motion stops when asked", running.length ? running.slice(0, 3).join(" | ") : "nothing runs under reduced motion");

    // reduced motion at load — a fresh page with reducedMotion: "reduce", watched from the
    // first byte: nothing may loop forever once the page settles, and nothing may start a
    // transition or animation longer than 1ms by itself on load. The recorder is installed
    // before the page's own scripts, so a fade that ends before the settle is still seen.
    {
      const opts = { viewport: { width: w, height }, reducedMotion: "reduce" };
      let rm;
      try { rm = await browser.newPage({ ...opts, isMobile: phone, hasTouch: phone, deviceScaleFactor: phone ? 3 : 1 }); }
      catch { rm = await browser.newPage(opts); }
      await rm.addInitScript(() => {
        window.__rmStarted = [];
        const label = (t, what) => (t ? t.tagName.toLowerCase() + (t.classList?.[0] ? "." + t.classList[0].slice(0, 20) : "") : "?") + " " + what;
        const note = (e, what, match) => {
          const a = document.getAnimations().find(x => x.effect?.target === e.target && match(x));
          if (a && a.effect.getComputedTiming().duration > 1) window.__rmStarted.push(label(e.target, what));
        };
        document.addEventListener("animationstart", e => note(e, `animation ${e.animationName} started on load`, x => x.animationName === e.animationName), true);
        document.addEventListener("transitionrun", e => note(e, `transition ${e.propertyName} started on load`, x => x.transitionProperty === e.propertyName), true);
      });
      await rm.goto(url, { waitUntil: "networkidle", timeout: 60000 }).catch(() => {});
      await rm.waitForTimeout(cfg.settle ?? 1500);
      const moving = await rm.evaluate(() => {
        const bad = [];
        for (const a of document.getAnimations()) {
          const t = a.effect?.getComputedTiming();
          if (a.playState !== "running" || !t || t.iterations !== Infinity || t.duration <= 1) continue;
          const el = a.effect.target;
          bad.push(`${a.animationName || "animation"} loops forever on ${el ? el.tagName.toLowerCase() + (el.classList?.[0] ? "." + el.classList[0].slice(0, 20) : "") : "?"}`);
        }
        return [...new Set([...bad, ...window.__rmStarted])];
      });
      await rm.close();
      say(!moving.length, "reduced motion at load", moving.length ? moving.slice(0, 3).join(" | ") : "no loop, nothing starts by itself");
    }

    // never-ending loading — block every non-document/css/js request the
    // project marks as "data" (default: any fetch/xhr), reload, and make sure
    // the page shows old data or a plain error instead of spinning forever.
    await page.route("**/*", route => {
      const req = route.request();
      const isData = dataSubstrings ? dataSubstrings.some(s => req.url().includes(s)) : ["fetch", "xhr"].includes(req.resourceType());
      if (isData) return route.abort();
      return route.continue();
    });
    await page.reload({ waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(cfg.loadWait ?? 8000);
    const loadState = await page.evaluate(pat => {
      const text = document.body.innerText || "";
      const main = document.querySelector("main, #app, #root, body");
      return { stuck: new RegExp(pat.source, pat.flags).test(text), empty: !main || main.innerText.trim().length === 0 };
    }, { source: loadingText.source, flags: loadingText.flags });
    say(!loadState.stuck && !loadState.empty, "no endless loading", loadState.stuck ? "still shows loading text after the wait" : loadState.empty ? "main content is empty" : "shows data or an error");
    await page.unroute("**/*");

    // settings survive a restart — same selectors as the scroll check, but
    // this asks: change it, reload, is it still changed?
    for (const sel of settings) {
      const before = await page.$(sel);
      if (!before) { say(false, `setting ${sel}`, "not on the page at this width"); continue; }
      const sig = e => e.getAttribute("aria-pressed") ?? e.getAttribute("aria-selected")
        ?? (e.tagName === "INPUT" && (e.type === "checkbox" || e.type === "radio") ? e.checked
          : (e.tagName !== "BUTTON" && "value" in e ? e.value : e.textContent.trim()));

      await page.evaluate(() => window.scrollTo({ top: Math.min(200, document.body.scrollHeight), behavior: "instant" }));
      const y0 = await page.evaluate(() => window.scrollY);
      await before.click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(400);
      const y1 = await page.evaluate(() => window.scrollY);
      say(Math.abs(y1 - y0) <= 1, "setting keeps scroll", `${sel}: ${y0} → ${y1}`);

      const afterClick = await page.$eval(sel, sig).catch(() => undefined);
      await page.reload({ waitUntil: "networkidle", timeout: 60000 }).catch(() => {});
      await page.waitForTimeout(cfg.settle ?? 1500);
      const afterReload = await page.$eval(sel, sig).catch(() => undefined);
      say(afterClick === afterReload, "setting survives a reload", `${sel}: ${afterClick} → ${afterReload}`);
    }

    // one theme unless the project designed two. With the computer in
    // dark mode the page keeps its own background; `"dark": true` in the config says a
    // dark version was designed on purpose (an undesigned dark mode turned a page black).
    const bg = () => page.evaluate(() => [document.body, document.documentElement].map(e => getComputedStyle(e).backgroundColor).find(c => c !== "rgba(0, 0, 0, 0)" && c !== "transparent") || "none");
    await page.emulateMedia({ colorScheme: "light" });
    const bgLight = await bg();
    await page.emulateMedia({ colorScheme: "dark" });
    await page.waitForTimeout(100);
    const bgDark = await bg();
    await page.emulateMedia({ colorScheme: "light" });
    if (cfg.dark) say(true, "ignores dark preference", "a dark version is designed (config)");
    else say(bgLight === bgDark, "ignores dark preference", bgLight === bgDark ? `background stays ${bgLight}` : `background ${bgLight} turns ${bgDark} in dark mode`);

    // Images on phones (row 50); the video rows (47-49) run at the end — references/pagecheck.md, references/video-playback.md.
    // A real failure: iPhone Safari showed a black box, then a frozen frame. The host
    // answered video without byte ranges, and phones got the 4 MB desktop files.
    {
      const media = await page.evaluate(() => {
        const imgs = [...document.querySelectorAll("img")].filter(i => { const r = i.getBoundingClientRect(); return r.width > 1 && r.height > 1; })
          .map(i => i.currentSrc || i.src).filter(u => /^https?:/.test(u));
        return { imgs: [...new Set(imgs)] };
      });
      const file = u => decodeURIComponent(u.split("?")[0].split("/").pop() || u).slice(0, 40);
      if (phone && media.imgs.length) {
        const probed = await Promise.all(media.imgs.slice(0, 40).map(async u => [u, await probe(u)]));
        const heavy = probed.filter(([, r]) => r && r.bytes > phoneImageKB * 1024).map(([u, r]) => `${file(u)} is ${mb(r.bytes)}`);
        say(!heavy.length, "phone images are light", heavy.length ? heavy.slice(0, 3).join(" | ") + ` (budget ${mb(phoneImageKB * 1024)}): srcset or a smaller file` : `${n(probed.length, "image")} within ${mb(phoneImageKB * 1024)} each`);
      }
    }

    // Row 53: a count-up stops on its target, never past it (a counter showed 461 for a real
    // figure of 384, when an old loop's timers ran late). A counter is an element whose data-count-to or
    // data-target is a number. Every value it shows is recorded, while it is scrolled into view,
    // then while the tab is hidden and shown twice (a restart that leaves the old loop running),
    // and in Chromium while the page is frozen for a moment (timers that fire late).
    {
      const count = await page.evaluate(() => {
        const num = v => v != null && v.trim() !== "" && Number.isFinite(Number(v)) ? Number(v) : null;
        const parse = t => {
          const m = String(t).match(/-?\d[\d.,\u00a0\u202f ]*\d|-?\d/); if (!m) return null;
          let x = m[0].replace(/[\s\u00a0\u202f]/g, "");
          const last = Math.max(x.lastIndexOf("."), x.lastIndexOf(","));
          // a separator with three digits after it groups thousands; any other is the decimal point
          x = last >= 0 && x.length - last - 1 !== 3 ? x.slice(0, last).replace(/[.,]/g, "") + "." + x.slice(last + 1) : x.replace(/[.,]/g, "");
          return Number(x);
        };
        const name = e => e.id ? `#${e.id}` : `${e.tagName.toLowerCase()}${e.className && typeof e.className === "string" ? "." + e.className.trim().split(/\s+/)[0] : ""} "${(e.textContent || "").trim().slice(0, 12)}"`;
        const list = [...document.querySelectorAll("[data-count-to], [data-target]")]
          .map(e => ({ e, to: num(e.getAttribute("data-count-to") ?? e.getAttribute("data-target")) })).filter(c => c.to !== null);
        window.__pcCount = list.map(({ e, to }) => {
          const rec = { name: name(e), to, seen: [] };
          const read = () => { const v = parse(e.textContent); if (v !== null && Number.isFinite(v)) rec.seen.push(v); };
          read(); new MutationObserver(read).observe(e, { subtree: true, childList: true, characterData: true });
          rec.el = e; return rec;
        });
        return window.__pcCount.length;
      }).catch(() => 0);
      if (count) {
        for (let i = 0; i < count; i++) {
          await page.evaluate(i => window.__pcCount[i].el.scrollIntoView({ block: "center", behavior: "instant" }), i).catch(() => {});
          await page.waitForTimeout(150);
        }
        await page.waitForTimeout(1500);
        const flick = state => page.evaluate(state => {
          if (state === "visible") { delete document.visibilityState; delete document.hidden; }
          else { Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" }); Object.defineProperty(document, "hidden", { configurable: true, get: () => true }); }
          document.dispatchEvent(new Event("visibilitychange"));
        }, state).catch(() => {});
        for (let k = 0; k < 2; k++) { await flick("hidden"); await page.waitForTimeout(150); await flick("visible"); await page.waitForTimeout(250); }
        if (engineName === "chromium") {
          try { const c = await page.context().newCDPSession(page); await c.send("Page.setWebLifecycleState", { state: "frozen" }); await page.waitForTimeout(400); await c.send("Page.setWebLifecycleState", { state: "active" }); await c.detach(); } catch {}
        }
        await page.waitForTimeout(3000);
        const recs = await page.evaluate(() => window.__pcCount.map(({ name, to, seen }) => ({ name, to, seen }))).catch(() => []);
        const eq = (a, b) => Math.abs(a - b) < 1e-9;
        const wrong = recs.flatMap(({ name, to, seen }) => {
          if (!seen.length) return [`${name} shows no number`];
          // the direction is the way most of its steps go (a reset jumps back once); none seen means up
          const steps = seen.slice(1).map((v, i) => v - seen[i]), up = steps.filter(d => d > 0).length >= steps.filter(d => d < 0).length;
          const past = seen.filter(v => up ? v > to + 1e-9 : v < to - 1e-9);
          if (past.length) return [`${name} shows ${up ? Math.max(...past) : Math.min(...past)}, target ${to}`];
          if (!eq(seen.at(-1), to)) return [`${name} stops at ${seen.at(-1)}, not ${to}`];
          return [];
        });
        say(!wrong.length, "count stops at its target", wrong.length ? wrong.slice(0, 3).join(" | ") + ": clamp to the target, one loop at a time" : `${n(recs.length, "counter")} stop on their target, also after the tab is hidden twice`);
      }
    }

    // A video playing with sound while out of sight: hidden, inside an inert or aria-hidden
    // part (behind a dialog), or never put in the page. Read after every click below, the
    // user gestures that start sound (sound went on 0.9 s after leaving a view,
    // and kept playing behind a dialog). A video merely scrolled past is not hidden.
    const heard = new Set();
    const audible = () => page.evaluate(() => [...new Set([...(window.__pcVideos || []), ...document.querySelectorAll("video")])]
      .filter(v => !v.paused && !v.ended && !v.muted && v.volume > 0)
      .filter(v => {
        if (!v.isConnected) return true;
        if (v.closest("[hidden], [inert], [aria-hidden=true]")) return true;
        const r = v.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return true;
        for (let n = v; n; n = n.parentElement) { const c = getComputedStyle(n); if (c.visibility === "hidden" || c.display === "none" || Number(c.opacity) === 0) return true; }
        return false;
      })
      .map(v => `${decodeURIComponent((v.currentSrc || "video").split("?")[0].split("/").pop()).slice(0, 30)}${v.isConnected ? "" : " (not in the page)"}`)).catch(() => []);
    for (const a of await audible()) heard.add(`at load: ${a}`);

    // Doherty threshold — every click answers within 400 ms, and answers visibly ("pulse to confirm").
    // Clicks up to 8 visible buttons, tabs and folds for real, spread over the page, and
    // reads two clocks per click: from the click to the next frame the browser can paint
    // (a busy handler blocks it), and from the press to the first visible change (a DOM or
    // attribute change, a script animation, a scroll). A hover or press style alone is not
    // an answer: the check hovers first and lets those fades finish. Runs last: clicking changes the page. Never clicks a link, a button
    // in a form, anything whose words delete, send, pay or log out, or `noClick` in the config.
    {
      const cand = await page.evaluate(([risky, skip]) => {
        const re = new RegExp(risky, "i");
        const els = [...document.querySelectorAll("button, [role=button], [role=tab], summary")].filter(e => {
          const r = e.getBoundingClientRect(), c = getComputedStyle(e);
          if (r.width < 2 || r.height < 2 || c.visibility === "hidden" || e.disabled || e.getAttribute("aria-disabled") === "true") return false;
          if (e.closest("a, form, dialog, [role=dialog], [aria-hidden=true]") || (skip.length && e.closest(skip.join(",")))) return false;
          // the option already chosen in a group (a tab, a segment) does nothing when chosen again
          if (e.getAttribute("aria-selected") === "true" || e.hasAttribute("aria-current")) return false;
          if (e.getAttribute("aria-pressed") === "true" && [...(e.parentElement?.children || [])].some(x => x !== e && x.hasAttribute("aria-pressed"))) return false;
          return !re.test(`${e.textContent} ${e.getAttribute("aria-label") || ""} ${e.id} ${e.className}`);
        });
        const step = els.length / Math.min(8, els.length || 1);
        return Array.from({ length: Math.min(8, els.length) }, (_, i) => { const e = els[Math.floor(i * step)]; e.setAttribute("data-pc-click", i); return i; });
      }, [risky.source, noClick]);
      const late = [], startUrl = page.url();
      // Row 52: a toggle's words follow its state. After the click flips aria-pressed or aria-expanded,
      // the visible words must not still name the action the click just did: "Play" while it plays. A fixed name with no action word ("Sound") and a menu button pass.
      const wrongLabel = []; let toggles = 0;
      const stateOf = e => ({ p: e.getAttribute("aria-pressed"), x: e.getAttribute("aria-expanded"), pop: e.hasAttribute("aria-haspopup"),
        words: ((e.innerText || "").trim() || e.getAttribute("aria-label") || "").replace(/\s+/g, " ").slice(0, 40) });
      const TURN_ON = /\b(play|show|open|expand|start|mute|follow|afspelen|speel|toon|uitklappen|volg)\b/i;
      const TURN_OFF = /\b(pause|hide|close|collapse|stop|unmute|unfollow|pauzeer|pauze|verberg|sluit|inklappen|ontvolg)\b/i;
      // At phone width Chromium runs the clicks on a 4x slower processor: a click that takes
      // 150 ms on this Mac takes about 600 ms on a mid-range phone. WebKit cannot be slowed,
      // so there the clock is laptop speed. Only the clicks are slowed: the page loads at full speed.
      let cdp = null;
      if (phone && engineName === "chromium" && cand.length) {
        try { cdp = await page.context().newCDPSession(page); await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 }); } catch { cdp = null; }
      }
      const speed = cdp ? " at phone speed" : "";
      for (const i of cand) {
        const el = await page.$(`[data-pc-click="${i}"]`); if (!el) continue;
        await el.evaluate(e => e.scrollIntoView({ block: "center", behavior: "instant" })).catch(() => {});
        await page.waitForTimeout(300);
        const box = await el.boundingBox().catch(() => null); if (!box) continue;
        const label = await el.evaluate(e => (e.getAttribute("aria-label") || e.textContent || e.tagName).trim().replace(/\s+/g, " ").slice(0, 24));
        // hover first and let its fades finish: a hover or press style is not an answer
        const x = box.x + box.width / 2, y = box.y + box.height / 2;
        await page.mouse.move(x, y).catch(() => {});
        await page.waitForTimeout(350);
        await page.evaluate(() => {
          const pc = window.__pcClick = { down: 0, frame: -1, change: -1 }, t = () => performance.now();
          const changed = () => { if (pc.down && pc.change < 0) pc.change = t() - pc.down; };
          const mo = new MutationObserver(m => { if (m.some(x => x.attributeName !== "data-pc-click")) changed(); });
          mo.observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
          // a script animation (element.animate) changes no DOM; CSS fades from :hover/:active do not count
          const before = new Set(document.getAnimations());
          const poll = setInterval(() => { if (document.getAnimations().some(a => !before.has(a) && a.constructor === Animation)) changed(); }, 16);
          const onScroll = () => changed();
          addEventListener("scroll", onScroll, { capture: true, passive: true });
          pc.stop = () => { mo.disconnect(); clearInterval(poll); removeEventListener("scroll", onScroll, { capture: true }); };
          addEventListener("pointerdown", () => { pc.down = t(); }, { capture: true, once: true });
          addEventListener("click", () => { const c = t(); setTimeout(() => requestAnimationFrame(() => { pc.frame = t() - c; }), 0); }, { capture: true, once: true });
        });
        const was = await el.evaluate(stateOf).catch(() => null);
        await page.mouse.down().catch(() => {});
        await page.mouse.up().catch(() => {});
        await page.waitForTimeout(450);
        if (page.url() !== startUrl) break; // a button that navigates answered; the page is gone
        const m = await page.evaluate(() => { const pc = window.__pcClick; pc.stop(); return { frame: Math.round(pc.frame), change: Math.round(pc.change) }; }).catch(() => null);
        if (!m) break;
        const now = await el.evaluate(stateOf).catch(() => null);
        if (was && now && !now.pop) {
          const attr = was.p !== now.p && now.p ? "aria-pressed" : was.x !== now.x && now.x ? "aria-expanded" : "";
          if (attr) {
            toggles++;
            const on = (attr === "aria-pressed" ? now.p : now.x) === "true";
            const stale = on ? TURN_ON.test(now.words) && !TURN_OFF.test(now.words) : TURN_OFF.test(now.words) && !TURN_ON.test(now.words);
            if (stale) wrongLabel.push(`"${now.words}" while ${attr} is ${on}: the words name what the click just did`);
          }
        }
        // a busy handler still running after 450 ms: wait for its frame before judging
        if (m.frame < 0) { await page.waitForTimeout(1500); m.frame = await page.evaluate(() => Math.round(window.__pcClick.frame)).catch(() => -1); }
        if (m.frame > 400 || m.frame < 0) late.push(`"${label}" blocks the page ${m.frame < 0 ? "over 2 s" : m.frame + " ms"} before the next frame${speed}`);
        else if (m.change < 0) late.push(`"${label}": nothing visible changes within 400 ms of the click${speed}`);
        else if (m.change > 400) late.push(`"${label}" first answers after ${m.change} ms${speed}`);
        for (const a of await audible()) heard.add(`after "${label}": ${a}`);
        await grabVideos();
        await page.keyboard.press("Escape").catch(() => {});
        await page.waitForTimeout(100);
      }
      if (cdp) await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 }).catch(() => {});
      say(!late.length, "click answers in 400 ms", late.length ? late.slice(0, 4).join(" | ") : `${cand.length} clicks each answered on screen within 400 ms${speed}`);
      if (toggles) say(!wrongLabel.length, "label says the state", wrongLabel.length ? wrongLabel.slice(0, 3).join(" | ") + "; swap the words with the state" : `${n(toggles, "toggle")} clicked, each one's words follow its state`);
    }
    // Row 54: a tap during a switch lands (interruptible motion). A real case: a busy flag dropped the second tap while the first slide ran. In each group of
    // sibling buttons or tabs that marks its chosen one (aria-selected, aria-current, aria-pressed),
    // tap one, tap another 100 ms later, and the second must end up chosen, its panel shown. When it
    // is not, one slow tap on it alone tells a dropped tap (fail) from marks that never follow a
    // click (skipped). Same never-click list as row 46.
    {
      // let row 46's last switch settle first, on pages that mark a chosen control at all
      if (await page.evaluate(() => !!document.querySelector("[aria-selected], [aria-current], [aria-pressed]")).catch(() => false)) await page.waitForTimeout(600);
      const groups = await page.evaluate(([risky, skip]) => {
        const re = new RegExp(risky, "i");
        const usable = e => {
          const r = e.getBoundingClientRect(), c = getComputedStyle(e);
          if (r.width < 2 || r.height < 2 || c.visibility === "hidden" || e.disabled || e.getAttribute("aria-disabled") === "true" || e.hasAttribute("aria-haspopup")) return false;
          if (e.closest("a, form, dialog, [role=dialog], [aria-hidden=true]") || (skip.length && e.closest(skip.join(",")))) return false;
          return !re.test(`${e.textContent} ${e.getAttribute("aria-label") || ""} ${e.id} ${e.className}`);
        };
        const sets = new Map();
        for (const e of document.querySelectorAll("button, [role=tab]")) {
          if (!usable(e)) continue;
          const p = e.closest("[role=tablist]") || e.parentElement;
          sets.set(p, [...(sets.get(p) || []), e]);
        }
        const out = [];
        for (const els of sets.values()) {
          if (els.length < 2 || out.length >= 3) continue;
          const kind = els.some(e => e.hasAttribute("aria-selected") || e.getAttribute("role") === "tab") ? "aria-selected"
            : els.some(e => e.hasAttribute("aria-current")) ? "aria-current" : els.every(e => e.hasAttribute("aria-pressed")) ? "aria-pressed" : "";
          if (!kind) continue;
          const on = e => kind === "aria-current" ? e.hasAttribute(kind) && e.getAttribute(kind) !== "false" : e.getAttribute(kind) === "true";
          const off = els.filter(e => !on(e));
          // a pressed toggle tapped again turns off: only single-choice groups may end on the chosen one
          const pair = off.length >= 2 ? [off[0], off.at(-1)] : off.length === 1 && kind !== "aria-pressed" && els.some(on) ? [off[0], els.find(on)] : null;
          if (!pair) continue;
          const g = out.length;
          pair[0].setAttribute("data-pc-sw", `${g}a`); pair[1].setAttribute("data-pc-sw", `${g}b`);
          const word = e => (e.getAttribute("aria-label") || e.textContent || "").trim().replace(/\s+/g, " ").slice(0, 24);
          out.push({ g, kind, a: word(pair[0]), b: word(pair[1]) });
        }
        return out;
      }, [risky.source, noClick]).catch(() => []);
      const chosen = (g, kind) => page.evaluate(([g, kind]) => {
        const b = document.querySelector(`[data-pc-sw="${g}b"]`); if (!b) return { gone: true };
        const on = e => kind === "aria-current" ? e.hasAttribute(kind) && e.getAttribute(kind) !== "false" : e.getAttribute(kind) === "true";
        const panel = b.getAttribute("aria-controls") && document.getElementById(b.getAttribute("aria-controls"));
        const shown = !panel || (!panel.closest("[hidden]") && panel.getBoundingClientRect().height > 2 && getComputedStyle(panel).visibility !== "hidden");
        const holder = [...(b.closest("[role=tablist]") || b.parentElement).querySelectorAll(`[${kind}]`)].find(on);
        return { on: on(b), shown, holder: holder ? (holder.getAttribute("aria-label") || holder.textContent || "").trim().replace(/\s+/g, " ").slice(0, 24) : "" };
      }, [g, kind]).catch(() => ({ gone: true }));
      const tap = async sel => {
        const el = await page.$(sel); if (!el) return false;
        await el.evaluate(e => e.scrollIntoView({ block: "center", behavior: "instant" })).catch(() => {});
        const box = await el.boundingBox().catch(() => null); if (!box) return false;
        return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      };
      const dropped = [], startUrl = page.url();
      let tested = 0;
      for (const { g, kind, a, b } of groups) {
        const pa = await tap(`[data-pc-sw="${g}a"]`), pb = await tap(`[data-pc-sw="${g}b"]`);
        if (!pa || !pb) continue;
        await page.mouse.click(pa.x, pa.y).catch(() => {});
        await page.waitForTimeout(100);
        await page.mouse.click(pb.x, pb.y).catch(() => {});
        await page.waitForTimeout(2000);
        if (page.url() !== startUrl) break;
        const r = await chosen(g, kind); if (r.gone) continue;
        if (r.on && r.shown) { tested++; continue; }
        if (r.on && !r.shown) { tested++; dropped.push(`"${b}" tapped 100 ms after "${a}" is chosen, but its panel stays hidden`); continue; }
        // one slow tap on it alone: if that works, the quick tap was dropped
        const pb2 = await tap(`[data-pc-sw="${g}b"]`); if (!pb2) continue;
        await page.mouse.click(pb2.x, pb2.y).catch(() => {});
        await page.waitForTimeout(1500);
        if (page.url() !== startUrl) break;
        const r2 = await chosen(g, kind);
        if (r2.on) { tested++; dropped.push(`"${b}" tapped 100 ms after "${a}": "${r.holder || "nothing"}" stays chosen`); }
      }
      if (tested) say(!dropped.length, "tap mid-switch lands", dropped.length ? dropped.slice(0, 3).join(" | ") + ": keep the last tap (a pending switch) or make the switch interruptible" : `${n(tested, "group")}: a second tap 100 ms into a switch takes effect`);
    }
    say(!heard.size, "hidden video is silent", heard.size ? [...heard].slice(0, 3).join(" | ") + " — plays with sound out of sight" : "no video plays with sound out of sight");

    // Video rows run last, over every video the page holds or made: the ones a tap creates
    // (a story, a dialog) broke on iPhone, and the clicks and dialogs above have made them by now.
    {
      await grabVideos();
      const videos = [...seenVideos.values()];
      const file = u => decodeURIComponent(u.split("?")[0].split("/").pop() || u).slice(0, 40);
      if (videos.length) {
        // poster: a frame on screen before the first byte plays; playsinline: without it iPhone
        // opens the video full screen or not at all; preload none/metadata: a list of videos must
        // not pull every file at load (an autoplaying tile needs its file, so it is exempt).
        const setup = [...new Set(videos.flatMap(v => {
          const miss = [];
          if (!v.poster) miss.push("no poster");
          if (phone && !v.inline) miss.push("no playsinline");
          if (!v.autoplay && !["none", "metadata"].includes(v.preload)) miss.push(`preload "${v.preload || "(browser default)"}", not none or metadata`);
          // <track>: iPhone Safari refused the whole video with one, error 4 and no request for the file,
          // while the same file without it played. Draw captions from cues in script.
          if (v.tracks) miss.push("a <track> element: iPhone Safari refuses the video, draw the captions in script");
          return miss.length ? [`${file(v.src) || "video"}: ${miss.join(", ")}`] : [];
        }))];
        say(!setup.length, "video ready for phones", setup.length ? setup.slice(0, 6).join(" | ") : `${n(videos.length, "video")}: poster${phone ? ", playsinline" : ""} and a set preload`);
        const urls = [...new Set(videos.map(v => v.src).filter(u => /^https?:/.test(u)))];
        const probed = await Promise.all(urls.map(async u => [u, await probe(u)]));
        const noRange = probed.filter(([, r]) => r && r.status !== 206).map(([u, r]) => `${file(u)} answers ${r.status} to a byte-range request`);
        say(!noRange.length, "video answers byte ranges", noRange.length ? noRange.slice(0, 3).join(" | ") + " — iPhone Safari will not play it" : `${n(urls.length, "video file")} answering 206`);
        if (phone) {
          const heavy = probed.filter(([, r]) => r && r.bytes > phoneVideoKB * 1024).map(([u, r]) => `${file(u)} is ${mb(r.bytes)}`);
          say(!heavy.length, "phone video is light", heavy.length ? heavy.slice(0, 3).join(" | ") + ` (budget ${mb(phoneVideoKB * 1024)}): give phones a lighter file, <source media> or a .m.mp4` : `${n(urls.length, "file")} within ${mb(phoneVideoKB * 1024)} each`);
        }
      }
    }

    await page.screenshot({ path: path.join(shots, `pagecheck-${engineName}-${w}.png`), fullPage: true });
    await page.close();
  }
  await browser.close();
}

// A clean run drops a marker, so the pagecheck-nudge Stop hook can tell "checked
// since the last UI edit" from "never checked". Same recipe as quality-gate.sh:
// ${TMPDIR}/pagecheck-pass-<first 16 of the sha1 of the repo root>.
if (!broken) {
  try {
    const { execSync } = await import("node:child_process");
    const { createHash } = await import("node:crypto");
    const repo = execSync("git rev-parse --show-toplevel", { encoding: "utf8" }).trim();
    const sha = createHash("sha1").update(repo).digest("hex").slice(0, 16);
    writeFileSync(path.join(process.env.TMPDIR || os.tmpdir(), `pagecheck-pass-${sha}`), new Date().toISOString());
  } catch { /* not a git repo, or no tmp — the marker is a convenience, never a requirement */ }
}

console.log(`\npagecheck: screenshots in ${path.resolve(shots)}`);
console.log(broken ? `pagecheck: ${broken} PROBLEMS` : "pagecheck: all good");
process.exit(broken ? 1 : 0);
