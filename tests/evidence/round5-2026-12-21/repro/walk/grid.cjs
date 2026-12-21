const path = require("path"), fs = require("fs");
const { chromium } = require("playwright");
const root = "/home/user/baird-bash-inc.";
const html = fs.readFileSync(path.join(root, "index.html"));
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  for (const z of (process.env.SZ || "390x844,320x568,375x667").split(",")) {
    const [w, h] = z.split("x").map(Number);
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
    const rows = [];
    for (const zz of [-5.5, -4, -2, 0, 2, 4]) { const row = [];
      for (const xx of [-4, -3, -2, -1, 0, 1, 2, 3, 4]) {
        await ev(`g.p.x = ${xx}; g.p.z = ${zz}; 1`); await step(40); await ev(`g.p.x = ${xx}; g.p.z = ${zz}; render(); 1`);
        const c = await ev("(g.secDialEls || []).filter(e => e.isConnected && e.getBoundingClientRect().width > 0).length + (g.ui ? 'u' : '') + (g.scene !== 'hub' ? 's' : '')");
        row.push(c); if (await ev("g.ui")) await ev("(() => { const u = g.ui; if (u === 'pf' && typeof leavePf === 'function') leavePf(); g.ui = null; return 1; })()");
      }
      rows.push(zz + ": " + row.join(" "));
    }
    console.log(z + "\n  x: -4 -3 -2 -1 0 1 2 3 4\n  " + rows.join("\n  "));
    await ctx.close();
  }
  await b.close();
})();
