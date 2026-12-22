// T1-01. Drive the real touch handler. Stick input alone never draws the thumb control.
// CHROMIUM_PATH=... node tests/rt/t1-stick.cjs [screenshot-directory]
// BUILD=.../index.html selects an older build for a negative control.
// FLAT_RANGES=1 (Round 6) gives every text range a width and no height, as the Round 5 retest's Roboto Bold did (tests/rt/flat-aid.cjs).
"use strict";
const fs = require("node:fs"), path = require("node:path");
const { chromium } = require("playwright");
const { AUDIT, faults } = require("./sign-audit.cjs");
/* Round 6: FLAT_RANGES=1 runs both pages with text ranges that report no height (tests/rt/flat-aid.cjs, the retest's Roboto Bold);
   each page must then show the condition was in force */
const { FLAT_AID, FLAT_ON } = require("./flat-aid.cjs");
const { FONT_WANT, pageFaces, facesOk, facesLine } = require("./font-gate.cjs");
async function flatOk(page, errors, tag) {
  /* Round 7: the face the page really draws with; FONT_WANT=<regex> declares the run's face and must hold */
  const faces = await pageFaces(page);
  if (FONT_WANT) { const ok = facesOk(faces); console.log((ok ? "PASS" : "FAIL") + " " + tag + ": drawn in the declared face (FONT_WANT=" + FONT_WANT.source + "): " + facesLine(faces)); if (!ok) errors.push(tag + ": not drawn in the declared face: " + facesLine(faces)); }
  else console.log("note " + tag + ": faces drawn (none declared): " + facesLine(faces));
  if (!FLAT_ON) return;
  const n = await page.evaluate(() => window.__flatRanges || 0);
  console.log((n > 0 ? "PASS" : "FAIL") + " " + tag + ": flat text ranges in force (" + n + " boxes reported with no height)");
  if (!(n > 0)) errors.push(tag + " flat text ranges were not in force");
}
const root = path.resolve(__dirname, "../.."), out = process.argv[2];

async function main() {
  if (out) fs.mkdirSync(out, { recursive: true });
  const html = fs.readFileSync(process.env.BUILD || path.join(root, "index.html"));
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || process.env.CHROME_PATH,
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
  });
  try {
    const page = await browser.newPage({ viewport: { width: 568, height: 320 }, isMobile: true, hasTouch: true });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.route("**/*", r => {
      const url = r.request().url();
      if (url === "http://localhost/") return r.fulfill({ body: html, contentType: "text/html" });
      if (url.includes("three.min.js")) return r.fulfill({ path: path.join(root, "lib/three.min.js") });
      return r.abort();
    });
    if (FLAT_ON) await page.addInitScript(FLAT_AID);
    // Advance only by explicit game steps. Leave browser paints and touch events running.
    await page.addInitScript(() => {
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = f => f.name === "frame" ? 0 : raf(f);
    });
    await page.goto("http://localhost/");
    const ev = code => page.evaluate(c => window.__T.ev(c), code);
    const step = n => page.evaluate(n => { for (let i = 0; i < n; i++) window.__T.step(); }, n);
    await page.click('[data-lv="1"]');
    await page.locator("#cards > *").first().click();
    for (let i = 0; !await ev("!!secPuzzleHere('dials')"); ++i) {
      if (i >= 24) throw Error("No opening dial hub");
      await ev("SEEN.clear(); localStorage.removeItem('bb_seen'); startGame(1); while(g.ui==='pick')choose(0); 1");
    }
    await step(245);
    await ev("runAuto(true); 1");
    const cdp = await page.context().newCDPSession(page);
    const contact = (type, x, y) => cdp.send("Input.dispatchTouchEvent", {
      type, touchPoints: type === "touchEnd" ? [] : [{ x, y }]
    });
    async function check(tag, held, count) {
      await ev("g.camInit=false; render(); render(); 1");
      await page.waitForTimeout(400);
      const r = JSON.parse(await ev("JSON.stringify(" + AUDIT + ")"));
      const bad = faults(r), st = r.state, visible = r.chips.filter(c => c.size > 0);
      if (!r.touch || r.vw !== 568 || r.vh !== 320 || !r.dials || st.sc !== "hub" || st.ui || st.tr ||
          st.menu.length || await ev("g.bannerT>0") || !r.hint) bad.push("expected unobstructed first-visit dial hub");
      if (["stick", "stickknob"].some(id => r.hudNames.includes(id) !== held)) bad.push("wrong stick state");
      if (visible.length !== count || visible.some(c => c.txt !== c.want || c.size < 16 || c.size > 26))
        bad.push("wrong chips " + JSON.stringify(r.chips));
      if (out) await page.screenshot({ path: path.join(out, tag + ".png") });
      console.log(bad.length ? "FAIL" : "PASS", tag, r.items.filter(x => x.startsWith("chip:")), bad);
      for (const reason of bad) errors.push(tag + " " + reason);
      return r.chips[0].txt;
    }
    const initial = await check("fresh", false, 3);
    // Walk through pad one, then up the aisle. Only the first two pads remain in view.
    const pos = await page.evaluate(() => {
      const T = window.__T, m = T.g.p, I = T.input;
      for (const [x, z] of [[1.4, 4.4], [0, 5], [0, -4.98], [1.41, -5]]) {
        for (let k = 0; k < 260; k++) {
          const d = Math.hypot(x - m.x, z - m.z);
          if (d < 0.075 || T.g.ui) break;
          I.moveX = (x - m.x) / Math.max(0.45, d);
          I.moveY = (z - m.z) / Math.max(0.45, d);
          T.step();
        }
        I.moveX = I.moveY = 0;
        for (let k = 0; k < 25; k++) T.step();
      }
      return [m.x, m.z];
    });
    if (Math.hypot(pos[0] - 1.5, pos[1] + 5) > 0.1) throw Error("Missed approach " + pos);
    if (await check("before", false, 2) === initial) errors.push("first dial did not turn");
    await contact("touchStart", 65, 240);
    await step(12);
    await check("hold", true, 2);
    await contact("touchMove", 69, 235);
    await step(5);
    await check("drag", true, 2);
    await contact("touchEnd");
    await step(12);
    await check("release", false, 2);
    // Start a fresh contact on the tip itself, then verify it returns after release.
    const tipTop = () => page.locator("#hint").evaluate(el => el.getBoundingClientRect().top);
    const home = await tipTop();
    await contact("touchStart", 108, 160);
    await step(8);
    await check("high", true, 2);
    if (await tipTop() === home) errors.push("stick did not displace the tip");
    await contact("touchEnd");
    await step(8);
    await check("restored", false, 2);
    if (await tipTop() !== home) errors.push("tip did not return");
    await flatOk(page, errors, "Round 3 readings");
    await continuous(browser, html, errors);
    if (errors.length) throw Error(errors.join("\n"));
  } finally { await browser.close(); }
}

/* Testing 1 Round 4, the Round 3 retest's continuous contact (BBI-Testing-1-Round-3-Retest.md, T1-01): a fresh 568x320 touch profile,
   an Easy Map run whose opening hub has the three dials, the first Inspiration taken and the arrival banner cleared. One contact that
   never lifts: press (74, 159) over the map hint, drag to (113, 120) for 104 steps (up the middle), move to (35, 120) for 36 steps
   (the pads leave the view one by one), come back to (74, 159) and hold 16 steps (the hero settles near (-3.18, -4.00), no pad in
   view). Then, still without lifting, walk back down until all three pads are in view again, release, and touch the hint again.
   Every step is read: the held stick never covers the hint's words, the hint stays shown (moved, never hidden), and the screen has
   no other fault; the pad count goes 3, 2, 1, 0 and back up. Round 3's layout moved the hint only while a pad chip was on screen */
async function continuous(browser, html, errors) {
  const page = await browser.newPage({ viewport: { width: 568, height: 320 }, isMobile: true, hasTouch: true });
  const fail = (m) => { errors.push("continuous: " + m); console.log("FAIL continuous", m); };
  page.on("pageerror", e => fail("page error " + e.message));
  await page.route("**/*", r => {
    const url = r.request().url();
    if (url === "http://localhost/") return r.fulfill({ body: html, contentType: "text/html" });
    if (url.includes("three.min.js")) return r.fulfill({ path: path.join(root, "lib/three.min.js") });
    return r.abort();
  });
  if (FLAT_ON) await page.addInitScript(FLAT_AID);
  await page.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => f.name === "frame" ? 0 : raf(f); });
  await page.goto("http://localhost/");
  const ev = code => page.evaluate(c => window.__T.ev(c), code);
  const step = n => page.evaluate(n => { for (let i = 0; i < n; i++) window.__T.step(); }, n);
  await page.click('[data-lv="1"]');
  await page.locator("#cards > *").first().click();
  for (let i = 0; !await ev("!!secPuzzleHere('dials')"); ++i) {
    if (i >= 24) throw Error("No opening dial hub");
    await ev("SEEN.clear(); localStorage.removeItem('bb_seen'); startGame(1); while(g.ui==='pick')choose(0); 1");
  }
  await step(245);
  await ev("runAuto(true); 1");
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  const reads = [], counts = [];
  let moved = 0;
  async function read(tag) {
    await ev("render(); 1");
    const r = JSON.parse(await ev("JSON.stringify(" + AUDIT + ")")), pos = await ev("[g.p.x, g.p.z]");
    const held = r.hudNames.includes("stick"), shift = await page.locator("#hint").evaluate(el => el.style.transform || "");
    const bad = faults(r), chips = r.chips.filter(c => c.size > 0).length;
    if (st(r)) bad.push("expected an open dial hub screen " + JSON.stringify(r.state));
    if (!r.hint) bad.push("the hint is not shown");
    if (r.chips.some(c => c.size > 0 && (c.txt !== c.want || c.size < 16 || c.size > 26))) bad.push("wrong chips " + JSON.stringify(r.chips));
    if (held && shift) moved++;
    if (counts[counts.length - 1] !== chips) counts.push(chips);
    reads.push({ tag, pos: pos.map(v => Math.round(v * 100) / 100), chips, held, shift });
    if (bad.length) fail(tag + " at " + pos.map(v => v.toFixed(2)) + " with " + chips + " pad(s): " + bad.join(" | "));
    return { r, pos, chips, held };
  }
  const st = (r) => r.state.sc !== "hub" || r.state.ui || r.state.tr || r.state.menu.length || !r.dials;
  await touch("touchStart", 74, 159);
  await touch("touchMove", 113, 120);
  for (let i = 0; i < 104; i++) { await step(1); await read("up " + (i + 1)); }
  await touch("touchMove", 35, 120);
  for (let i = 0; i < 36; i++) { await step(1); await read("left " + (i + 1)); }
  await touch("touchMove", 74, 159);
  let last = null;
  for (let i = 0; i < 16; i++) { await step(1); last = await read("hold " + (i + 1)); }
  if (Math.hypot(last.pos[0] + 3.18, last.pos[1] + 4.0) > 0.15) fail("the hero did not settle near (-3.18, -4.00): " + last.pos);
  if (last.chips !== 0) fail("a pad chip is still in view at the settled spot: " + last.chips);
  /* back again, the same contact: steer down toward the pads (screen direction of the hero's walk to (0, 4)) until all three show */
  for (let i = 0; i < 240; i++) {
    const v = await ev("(() => { const a = __T.project(g.p.x, 0, g.p.z), b = __T.project(0, 0, 4); const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; return [dx / d, dy / d, Math.hypot(g.p.x, g.p.z - 4)]; })()");
    if (v[2] < 0.3) break;
    await touch("touchMove", 74 + v[0] * 40, 159 + v[1] * 40);
    await step(1);
    if ((await read("back " + (i + 1))).chips === 3 && i > 20) break;
  }
  await touch("touchMove", 74, 159); await step(8); await read("back, held still");
  await touch("touchEnd"); await step(8); await read("released");
  await touch("touchStart", 74, 159); await step(12); await read("touched again");
  await touch("touchEnd"); await step(8); await read("released again");
  const seq = counts.join(">");
  if (!/3>2>1>0/.test(seq) || !/0>.*3/.test(seq)) fail("the pad count did not go 3, 2, 1, 0 and back to 3: " + seq);
  if (!moved) fail("the hint was never moved clear of the held stick");
  await flatOk(page, errors, "continuous");
  console.log((errors.some(e => e.startsWith("continuous")) ? "FAIL" : "PASS") + " continuous contact: " + reads.length + " readings, pad counts " + seq + ", hint moved clear in " + moved + " held readings");
  await page.close();
}
main().catch(e => { console.error(e); process.exitCode = 1; });
