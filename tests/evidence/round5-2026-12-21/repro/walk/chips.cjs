// scratch: on the walk route at one size, per step: pads in view (projected), chips shown, hint moved; BUILD and TOUCH select
const path = require("path"), fs = require("fs");
const { chromium } = require("playwright");
const root = "/home/user/baird-bash-inc.";
const html = fs.readFileSync(process.env.BUILD || path.join(root, "index.html"));
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const [w, h] = (process.env.SZ || "390x844").split("x").map(Number), touch = process.env.TOUCH !== "0";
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
  const cdp = await ctx.newCDPSession(page);
  const T = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  const at = [70, h - 110];
  if (touch) await T("touchStart", at[0], at[1]);
  const out = []; let last = "";
  for (const [x, z] of JSON.parse(process.env.ROUTE || "[[0,0],[3.5,0],[3.5,-2],[-3,-2],[-3,-4.5],[-3,-2],[3.5,-2],[3.5,0],[0,0],[0,5.2]]")) {
    for (let k = 0; k < 400; k++) {
      const v = JSON.parse(await ev(`JSON.stringify((() => { const a = window.__T.project(g.p.x, 0, g.p.z), b = window.__T.project(${x}, 0, ${z}); const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; const wx = ${x} - g.p.x, wz = ${z} - g.p.z, wd = Math.hypot(wx, wz) || 1; return [dx / d, dy / d, wx / wd, wz / wd, Math.hypot(wx, wz)]; })())`));
      if (v[4] < 0.25) break;
      if (touch) await T("touchMove", at[0] + v[0] * 40, at[1] + v[1] * 40); else await ev("Object.assign(window.__T.input, { moveX: " + v[2] + ", moveY: " + v[3] + " }); 1");
      await step(1); await ev("render(); 1");
      const s = JSON.parse(await ev(`JSON.stringify({ p: [+g.p.x.toFixed(2), +g.p.z.toFixed(2)], pads: SEC_DIALS.map(([x, z]) => { const q = window.__T.project(x, 0, z); return q.vis && q.x >= 0 && q.x <= innerWidth && q.y >= 0 && q.y <= innerHeight ? 1 : 0; }).join(''),
        chips: (g.secDialEls || []).map(e => { const q = e.getBoundingClientRect(); return q.width > 0 ? 1 : 0; }).join(''), tf: document.getElementById('hint').style.transform, wd: document.getElementById('hint').style.width, stick: document.getElementById('stickBase').classList.contains('on') })`));
      const key = s.pads + "/" + s.chips + "/" + (s.tf ? "moved" : "") + (s.wd ? "+w" : "");
      if (key !== last) { out.push(key + "@" + s.p); last = key; }
    }
  }
  console.log((process.env.BUILD ? "85da3a9 " : "new ") + w + "x" + h + (touch ? " touch" : " no touch") + ": pads-in-view/chips-shown/hint\n  " + out.join("\n  "));
  await b.close();
})();
