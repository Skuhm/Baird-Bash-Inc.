const path = require("path"), fs = require("fs");
const { chromium } = require("playwright");
const root = "/home/user/baird-bash-inc.";
const html = fs.readFileSync(path.join(root, "index.html"));
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const [w, h] = (process.env.SZ || "390x844").split("x").map(Number);
  const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.route("**/*", r => { const u = r.request().url(); if (u === "http://localhost/") return r.fulfill({ body: html, contentType: "text/html" }); if (u.includes("three.min.js")) return r.fulfill({ path: path.join(root, "lib/three.min.js") }); return r.abort(); });
  await page.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => f.name === "frame" ? 0 : raf(f); });
  await page.goto("http://localhost/");
  const ev = c => page.evaluate(x => window.__T.ev(x), c);
  const step = n => page.evaluate(n => { for (let i = 0; i < n; i++) window.__T.step(); }, n);
  await page.click('[data-lv="1"]'); await page.locator("#cards > *").first().click();
  for (let i = 0; i < 24 && !(await ev("!!secPuzzleHere('dials')")); i++) await ev("SEEN.clear(); localStorage.removeItem('bb_seen'); startGame(1); while (g.ui === 'pick') choose(0); 1");
  await step(245); await ev("runAuto(true); 1");
  const st = () => ev(`JSON.stringify({ p: [+g.p.x.toFixed(2), +g.p.z.toFixed(2)], side: SEC_SIDE, pads: SEC_DIALS.map(([x, z]) => { const q = window.__T.project(x, 0, z); return [Math.round(q.x), Math.round(q.y), q.vis]; }),
    chips: (g.secDialEls || []).map(e => { const q = e.getBoundingClientRect(); return [Math.round(q.left), Math.round(q.top), Math.round(q.width), e.style.display]; }), vw: innerWidth, vh: innerHeight, ui: g.ui || null, sc: g.scene, mat: typeof g.mat !== "undefined" ? g.mat : null })`);
  console.log("start", await st());
  const cnt = () => ev("(g.secDialEls || []).filter(e => e.isConnected && e.getBoundingClientRect().width > 0).length"); const seq = []; let last = -1;
  for (const [tx, tz, n] of JSON.parse(process.env.PATH_PTS || "[[0,-4,400],[-3.2,-4,300],[-3.2,-7,300],[0,5.2,700]]")) {
    for (let i = 0; i < n; i += 4) { await ev(`(() => { const dx = ${tx} - g.p.x, dz = ${tz} - g.p.z, d = Math.hypot(dx, dz) || 1; window.__T.input.moveX = dx / d; window.__T.input.moveY = dz / d; return 1; })()`); await step(4); await ev("render(); 1"); const c = await cnt(); if (c !== last) { seq.push(c + "@" + (await ev("g.p.x.toFixed(2)+\",\"+g.p.z.toFixed(2)+(g.ui?\" ui:\"+g.ui:\"\")"))); last = c; } }
    await ev("window.__T.input.moveX = 0; window.__T.input.moveY = 0; render(); 1");
    console.log("after toward", tx, tz, (await ev("g.p.x.toFixed(2)+\",\"+g.p.z.toFixed(2)+\" ui:\"+g.ui")), seq.join(" > "));
  }
  await b.close();
})();
