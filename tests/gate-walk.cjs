// Testing 1 Round 7, the desktop gate walk of tests/rt/t1-hint-stick.cjs, step by step (jsdom, the game's own movement, no drawing).
// The Round 6 retest's 1280x800 walk was to stop 1.6 short of a gate, but the hero went into Trap Vault and its Wager opened. The driver
// chooses a direction, then reads the page, then chooses again; how many game steps pass between two choices depends on the machine. Here
// that number is fixed, from 1 to 90, for the old steer (full stick until 0.25 from the mark) and for the new one (eased inside twice the
// way covered between two choices). For each: the deepest the hero got toward the gate, and whether the game left the crossroads.
// Usage: NODE_PATH=<jsdom, three@0.128> node tests/gate-walk.cjs   (BUILD=<index.html>)
"use strict";
const path = require("path"), { makePage, until } = require("./net-lab.cjs");
let bad = 0; const check = (n, ok, i) => { if (!ok) bad++; console.log((ok ? "ok   " : "FAIL ") + n + " " + JSON.stringify(i).slice(0, 600)); };
(async () => {
  const P = await makePage(process.env.BUILD || path.join(__dirname, "..", "index.html"), "S");
  const J = (e) => JSON.parse(P.ev("JSON.stringify((() => { " + e + " })())"));
  P.ev("localStorage.setItem('bbi_route', 'map')");
  const walk = (gate, gap, eased) => J(`startGame(1); while (g.ui === 'pick') choose(0); for (let i = 0; i < 400 && (g.scene !== 'hub' || g.trans > 0 || g.ui); i++) { if (g.ui === 'pick') choose(0); window.__T.step(); }
    const d = g.doors[${gate}], tx = d.x, tz = -D + 1.6, I = window.__T.input; let was = null, reach = 0.35, k = 0, deep = 99, left = null, n = 0;
    for (; n < Math.max(60, 900 / ${gap}); n++) {
      const dx = tx - g.p.x, dz = tz - g.p.z, dist = Math.hypot(dx, dz); if (dist < 0.25) break;
      if (${eased}) { if (was) reach = Math.min(3, Math.max(0.35, Math.hypot(g.p.x - was[0], g.p.z - was[1]) * 1.3 / (k || 1), reach * 0.8)); was = [g.p.x, g.p.z]; k = Math.max(0.15, Math.min(1, dist / (2 * reach))); } else k = 1;
      I.moveX = dx / dist * k; I.moveY = dz / dist * k;
      for (let i = 0; i < ${gap}; i++) { window.__T.step(); deep = Math.min(deep, g.p.z + D); if (g.scene !== 'hub' || g.trans > 0) { left = [g.scene, g.area || g.kind || '', g.ui || '']; break; } }
      if (left) break;
    }
    I.moveX = I.moveY = 0; return { gate: d.name || d.kind, gap: ${gap}, stops: n, deep: Math.round(deep * 100) / 100, left, short: Math.round(Math.hypot(tx - g.p.x, tz - g.p.z) * 100) / 100 }`);
  const gaps = [1, 4, 8, 12, 16, 20, 24, 28, 32, 36, 40, 45, 50, 60, 75, 90], old = [], now = [];
  const N = J("startGame(1); while (g.ui === 'pick') choose(0); for (let i = 0; i < 400 && (g.scene !== 'hub' || g.trans > 0); i++) window.__T.step(); return g.doors.length");
  for (let g0 = 0; g0 < N; g0++) for (const k of gaps) { old.push(walk(g0, k, false)); now.push(walk(g0, k, true)); }
  const o = old.filter((r) => r.left), a = now.filter((r) => r.left);
  check("the crossroads has gates to walk to", N > 0, N);
  check("control: with few choices the old steer walks through a gate it was to stop short of", o.length > 0, { first: o[0], gaps: [...new Set(o.map((r) => r.gap))] });
  check("with a choice every 1 to 4 steps the old steer stops short", old.filter((r) => r.gap <= 4).every((r) => !r.left && r.short < 0.25), old.filter((r) => r.gap <= 4));
  check("the eased steer never leaves the crossroads, whatever the gap", a.length === 0, a[0] || { deepest: Math.min(...now.map((r) => r.deep)) });
  check("the eased steer still arrives at the mark (within 0.9) up to 45 steps a choice", now.filter((r) => r.gap <= 45).every((r) => r.short < 0.9), now.filter((r) => r.gap <= 45 && r.short >= 0.9).slice(0, 4));
  console.log(bad ? bad + " FAILED" : "ALL PASS"); P.close(); process.exit(bad ? 1 : 0);
})();
