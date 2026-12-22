// signKeep and signLayout cost per call, this build against 474f7d7, same page setup (a Classic room with the HUD and a hint shown)
const { chromium } = require("playwright"), fs = require("fs"), path = require("path");
const root = "/home/user/baird-bash-inc.";
async function one(file) {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"] });
  const p = await b.newPage({ viewport: { width: 568, height: 320 }, isMobile: true, hasTouch: true });
  const html = fs.readFileSync(file);
  await p.route("**/*", (r) => { const u = r.request().url(); if (u === "http://localhost/") return r.fulfill({ body: html, contentType: "text/html" }); if (u.includes("three.min.js")) return r.fulfill({ path: path.join(root, "lib/three.min.js") }); return r.abort(); });
  await p.goto("http://localhost/");
  await p.evaluate(() => window.__T.ev("SEEN.clear(); localStorage.removeItem('bb_seen'); localStorage.setItem('bbi_route','classic'); 1"));
  await p.click('[data-lv="1"]'); await p.locator("#cards > *").first().click();
  for (let i = 0; i < 300; i++) await p.evaluate(() => window.__T.step());
  const r = await p.evaluate(() => window.__T.ev(`(() => { const N = 2000; let t0 = performance.now(); for (let i = 0; i < N; i++) signKeep(); const k = (performance.now() - t0) / N;
    t0 = performance.now(); for (let i = 0; i < 300; i++) render(); const rr = (performance.now() - t0) / 300; return { signKeepMs: +k.toFixed(4), renderMs: +rr.toFixed(3), hint: document.getElementById('hint').textContent.slice(0, 40) }; })()`));
  await b.close(); return r;
}
(async () => { for (let k = 0; k < 3; k++) { console.log("this build", JSON.stringify(await one(root + "/index.html"))); console.log("474f7d7  ", JSON.stringify(await one("/home/user/ctl/c474f7d7/index.html"))); } })().catch((e) => { console.error(e); process.exit(1); });
