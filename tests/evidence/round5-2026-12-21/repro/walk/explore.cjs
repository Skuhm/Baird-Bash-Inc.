// scratch: how do the dial chips leave the view when the hero walks left from the spawn, per size
const path = require("path"), fs = require("fs");
const { chromium } = require("playwright");
const root = "/home/user/baird-bash-inc.";
const html = fs.readFileSync(path.join(root, "index.html"));
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  for (const [w, h] of [[320, 568], [390, 844], [568, 320], [844, 390], [1280, 800]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: w < 1000, hasTouch: w < 1000 });
    const page = await ctx.newPage();
    await page.route("**/*", r => { const u = r.request().url(); if (u === "http://localhost/") return r.fulfill({ body: html, contentType: "text/html" }); if (u.includes("three.min.js")) return r.fulfill({ path: path.join(root, "lib/three.min.js") }); return r.abort(); });
    await page.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => f.name === "frame" ? 0 : raf(f); });
    await page.goto("http://localhost/");
    const ev = c => page.evaluate(x => window.__T.ev(x), c);
    const step = n => page.evaluate(n => { for (let i = 0; i < n; i++) window.__T.step(); }, n);
    await page.click('[data-lv="1"]'); await page.locator("#cards > *").first().click();
    for (let i = 0; i < 24 && !(await ev("!!secPuzzleHere('dials')")); i++) await ev("SEEN.clear(); localStorage.removeItem('bb_seen'); startGame(1); while (g.ui === 'pick') choose(0); 1");
    await step(245); await ev("runAuto(true); 1");
    const info = await ev("JSON.stringify({ p: [g.p.x, g.p.z], W: typeof W !== 'undefined' ? W : null, D: typeof D !== 'undefined' ? D : null })");
    const chips = () => ev("(g.secDialEls || []).filter(e => e.isConnected && e.style.display !== 'none' && (() => { const q = e.getBoundingClientRect(); return q.width > 0 && q.right > 0 && q.left < innerWidth && q.bottom > 0 && q.top < innerHeight; })()).length");
    const seq = []; let last = -1;
    const go = async (tx, tz, n) => { for (let i = 0; i < n; i++) { const d = await ev(`(() => { const dx = ${tx} - g.p.x, dz = ${tz} - g.p.z, d = Math.hypot(dx, dz) || 1; window.__T.input.moveX = d < 0.2 ? 0 : dx / d; window.__T.input.moveY = d < 0.2 ? 0 : dz / d; return d; })()`); await step(1); await ev("render(); 1"); const c = await chips(); if (c !== last) { seq.push(c + "@" + (await ev("g.p.x.toFixed(2)+','+g.p.z.toFixed(2)"))); last = c; } if (d < 0.2) break; } await ev("window.__T.input.moveX = 0; window.__T.input.moveY = 0; 1"); };
    await go(-20, 4.4, 600);
    const far = await ev("g.p.x.toFixed(2)+','+g.p.z.toFixed(2)");
    await go(0, 3.5, 600);
    console.log(w + "x" + h, info, "far", far, seq.join(" > "));
    await ctx.close();
  }
  await b.close();
})();
