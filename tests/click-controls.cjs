// Testing 1 Round 7: controls for the browser click limit in tests/frame-time.cjs (used by audit3-browser and save-guard-browser). A plain
// page, real Chromium. With every frame made to last 500 ms: a drawn, still, enabled button on top is not clicked inside the old fixed
// 1.2 s (the Round 6 retest's Resume failure) and is clicked inside the measured limit; a button that is hidden, disabled, covered by
// another element, or never still is refused under the measured limit too, so the longer limit accepts nothing it should not.
// Usage: NODE_PATH=<node_modules with playwright> CHROMIUM_PATH=<chromium> node tests/click-controls.cjs
"use strict";
const { chromium } = require("playwright"), { frameTime, clickMs, throttle } = require("./frame-time.cjs");
let bad = 0; const check = (n, ok, i) => { if (!ok) bad++; console.log((ok ? "PASS " : "FAIL ") + n + " " + JSON.stringify(i)); };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ["--no-sandbox"] });
  try {
    for (const ms of [0, 500]) {
      process.env.FRAME_MS = String(ms);
      const p = await b.newPage(); await p.setContent('<button id="b" style="position:absolute;left:100px;top:100px;width:200px;height:60px">Go</button>'); await throttle(p);
      await p.evaluate(() => { window.n = 0; document.getElementById("b").addEventListener("click", () => { window.n++; }); });
      const ft = await frameTime(p), lim = clickMs(ft, 1200), go = async (t) => { const n0 = await p.evaluate(() => window.n), t0 = Date.now(), ok = await p.click("#b", { timeout: t }).then(() => true, () => false); return { ok, seen: (await p.evaluate(() => window.n)) - n0, took: Date.now() - t0, limit: t }; };
      const tag = ms ? "frames of " + ms + " ms" : "ordinary frames";
      const old = await go(1200), now = await go(lim);
      check(tag + ": the old fixed 1.2 s " + (ms ? "gives up on a good button" : "is enough"), old.ok === !ms, { frame: ft, old });
      check(tag + ": the measured limit clicks a good button exactly once", now.ok && now.seen === 1, now);
      const set = (f) => p.evaluate(f), L = Math.min(lim, 12000);
      await set(() => { document.getElementById("b").style.display = "none"; }); let r = await go(L); check(tag + ": a hidden button is refused", !r.ok && !r.seen, r); await set(() => { document.getElementById("b").style.display = ""; });
      await set(() => { document.getElementById("b").disabled = true; }); r = await go(L); check(tag + ": a disabled button is refused", !r.ok && !r.seen, r); await set(() => { document.getElementById("b").disabled = false; });
      await set(() => { const c = document.createElement("div"); c.id = "c"; c.style.cssText = "position:fixed;inset:0;background:#fff"; document.body.appendChild(c); }); r = await go(L); check(tag + ": a covered button is refused", !r.ok && !r.seen, r); await set(() => document.getElementById("c").remove());
      await set(() => { let k = 0; const s = () => { document.getElementById("b").style.left = 100 + (++k % 2) * 40 + "px"; requestAnimationFrame(s); }; requestAnimationFrame(s); }); r = await go(L); check(tag + ": a button that never stands still is refused", !r.ok && !r.seen, r);
      await p.close();
    }
  } finally { await b.close(); }
  console.log(bad ? bad + " FAILED" : "ALL PASS"); process.exit(bad ? 1 : 0);
})();
