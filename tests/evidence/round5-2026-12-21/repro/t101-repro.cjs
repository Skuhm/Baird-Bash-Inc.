// Scratch: the Round 4 retest's exact T1-01 Barrage Halls contact at 568x320. BUILD=<html> node t101-repro.cjs [outdir]
"use strict";
const fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const root = "/home/user/baird-bash-inc.";
const out = process.argv[2] || "/tmp/t101";
fs.mkdirSync(out, { recursive: true });
(async () => {
  const html = fs.readFileSync(process.env.BUILD || path.join(root, "index.html"));
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const page = await b.newPage({ viewport: { width: 568, height: 320 }, isMobile: true, hasTouch: true });
  const errors = []; page.on("pageerror", e => errors.push(e.message));
  await page.route("**/*", r => { const u = r.request().url(); if (u === "http://localhost/") return r.fulfill({ body: html, contentType: "text/html" }); if (u.includes("three.min.js")) return r.fulfill({ path: path.join(root, "lib/three.min.js") }); return r.abort(); });
  await page.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => f.name === "frame" ? 0 : raf(f); });
  await page.goto("http://localhost/");
  const ev = c => page.evaluate(x => window.__T.ev(x), c);
  const step = n => page.evaluate(n => { for (let i = 0; i < n; i++) window.__T.step(); }, n);
  await ev("SEEN.clear(); localStorage.removeItem('bb_seen'); localStorage.setItem('bbi_route','classic'); 1");
  await page.click('[data-lv="1"]');
  await page.locator("#cards > *").first().click();
  await step(30);
  await ev("enterArea('bullet', 0); g.trans = 0; 1");
  for (let i = 0; i < 40; i++) { await ev("if (typeof wgMine === 'function' && wgMine()) wgDecline(); 1"); if (!(await ev("g.ui"))) break; await step(5); }
  await ev("g.p.maxHp = g.p.hp = 99999; 1");
  for (let i = 0; i < 600 && (await ev("g.bannerT > 0")); i++) await step(5);
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  const fonts = await (async () => { const c = await page.context().newCDPSession(page); await c.send("DOM.enable"); await c.send("CSS.enable"); const d = await c.send("DOM.getDocument"); const n = await c.send("DOM.querySelector", { nodeId: d.root.nodeId, selector: "#hint" }); return (await c.send("CSS.getPlatformFontsForNode", { nodeId: n.nodeId })).fonts; })();
  const geo = async (tag) => {
    await ev("render(); 1");
    const r = await page.evaluate(() => {
      const R = (q) => q ? [q.left, q.top, q.right, q.bottom].map(v => Math.round(v * 100) / 100) : null;
      const el = document.getElementById("hint"), rg = document.createRange(); rg.selectNodeContents(el);
      const rs = [...rg.getClientRects()].filter(q => q.width > 0.5 && q.height > 0.5);
      const tops = [...new Set(rs.map(q => Math.round(q.top)))];
      const tb = rs.length ? { left: Math.min(...rs.map(q => q.left)), top: Math.min(...rs.map(q => q.top)), right: Math.max(...rs.map(q => q.right)), bottom: Math.max(...rs.map(q => q.bottom)) } : null;
      const sb = document.getElementById("stickBase"), sk = document.getElementById("stickKnob");
      const on = (e) => e.classList.contains("on") ? e.getBoundingClientRect() : null;
      const B = on(sb), K = on(sk), ov = (a, b) => a && b && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
      return { text: el.textContent, on: el.classList.contains("on"), lines: tops.length, tb: R(tb), base: R(B), knob: R(K), overBase: !!ov(tb, B), overKnob: !!ov(tb, K), tf: el.style.transform, w: el.style.width, cw: el.offsetWidth };
    });
    console.log(tag.padEnd(10), JSON.stringify(r));
    await page.screenshot({ path: path.join(out, tag + ".png") });
    return r;
  };
  console.log("fonts", JSON.stringify(fonts), "scene", await ev("g.scene + ' ' + g.area + ' ' + g.areaRoom"));
  await geo("before");
  await touch("touchStart", 86, 186); await step(6); await geo("press");
  await touch("touchMove", 236, 146); await step(6); await geo("far");
  await touch("touchMove", 86, 216); await step(6); await geo("return");
  await touch("touchEnd"); await step(6); await geo("release");
  await touch("touchStart", 86, 170); await step(6); await geo("higher");
  await touch("touchEnd"); await step(6); await geo("release2");
  console.log("errors", errors);
  await b.close();
})();
