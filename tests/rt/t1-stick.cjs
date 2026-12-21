// T1-01. Drive the real touch handler. Stick input alone never draws the thumb control.
// CHROMIUM_PATH=... node tests/rt/t1-stick.cjs [screenshot-directory]
// BUILD=.../index.html selects an older build for a negative control.
"use strict";
const fs = require("node:fs"), path = require("node:path");
const { chromium } = require("playwright");
const { AUDIT, faults } = require("./sign-audit.cjs");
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
    if (errors.length) throw Error(errors.join("\n"));
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exitCode = 1; });
