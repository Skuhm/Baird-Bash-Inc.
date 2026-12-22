// Testing 1 Round 7, browser clicks on a slow machine. Playwright clicks a button only after it has seen the button in the same place on
// two drawn frames, scrolled to it and asked the page what lies under the pointer; each of those needs frames. The Round 6 retest's full
// WebGL runs on a loaded machine without a graphics card drew too few frames in a fixed 1.2 s or 5 s, and Playwright gave up at "waiting
// for element to be stable" with the button drawn, enabled and on top. The page's own frame time is measured here, and a click gets the
// longer of its old limit and FRAMES frames. Nothing else changes: the button must still be drawn, still, on top and enabled, the click
// is still the browser's own, and a button that never becomes clickable still fails (tests/click-controls.cjs).
//   frameTime(page)          { n, median, max }: milliseconds between drawn frames
//   clickMs(frame, base)     the time a click may take: at least base, at least FRAMES frames, at most CAP
//   gameMs(frame, base)      a wait for something the game's own clock ends (a banner): the game plays at most 4 steps a drawn frame, so
//                            at least base, at least 120 frames, at most CAP * 2
//   throttle(page)           test aids that stand in for that machine: SLOW=<n> in the environment slows the page's processor n times;
//                            FRAME_MS=<ms> makes every drawn frame of the page last at least that long (a busy wait in the frame)
"use strict";
const FRAMES = 20, CAP = 60000;
async function frameTime(page, n = 6) {
  const d = await page.evaluate((k) => new Promise((res) => { const T = []; const s = () => { T.push(performance.now()); if (T.length <= k) requestAnimationFrame(s); else res(T.slice(1).map((t, i) => t - T[i])); }; requestAnimationFrame(s); }), n);
  const s = d.slice().sort((a, b) => a - b);
  return { n, median: Math.round(s[s.length >> 1]), max: Math.round(s[s.length - 1]) };
}
const clickMs = (frame, base) => Math.min(CAP, Math.max(base, Math.ceil(frame.max * FRAMES)));
const gameMs = (frame, base) => Math.min(CAP * 2, Math.max(base, Math.ceil(frame.max * 120)));
async function throttle(page) {
  const ms = +process.env.FRAME_MS || 0;
  if (ms > 0) {
    const slow = (t) => { if (window.__slowFrames) return; window.__slowFrames = t; const raf = window.requestAnimationFrame.bind(window); const f = () => { const e = performance.now() + t; while (performance.now() < e) { /* a frame that takes this long */ } raf(f); }; raf(f); };
    await page.addInitScript(slow, ms); await page.evaluate(slow, ms).catch(() => {});
  }
  const k = +process.env.SLOW || 0; if (!(k > 1)) return ms;
  const c = await page.context().newCDPSession(page); await c.send("Emulation.setCPUThrottlingRate", { rate: k }); return k;
}
module.exports = { frameTime, clickMs, gameMs, throttle, FRAMES, CAP };
