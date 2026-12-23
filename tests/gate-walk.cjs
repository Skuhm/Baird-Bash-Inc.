// Testing 1 Round 7, the desktop gate walk of tests/rt/t1-hint-stick.cjs, step by step (jsdom, the game's own movement, no drawing).
// The Round 6 retest's 1280x800 walk was to stop 1.6 short of a gate, but the hero went into Trap Vault and its Wager opened. The driver
// chooses a direction, then reads the page, then chooses again; how many game steps pass between two choices depends on the machine. Here
// that number is fixed, from 1 to 90, for the old steer (full stick until 0.25 from the mark) and for the new one (eased inside twice the
// way covered between two choices). For each: the deepest the hero got toward the gate, and whether the game left the crossroads.
// Round 8: the Round 7 steer is kept as a control too. It forgot the measured way at every leg, so with 0.8 s of play between two choices
// (the Round 7 retest's 1280x800 pace) its first command from the aisle ran past the line short of the gate; walked here as the driver walks,
// up the aisle and then to the gate. The steer in use now is tests/steer.cjs, the same decisions the browser driver makes.
// Usage: NODE_PATH=<jsdom, three@0.128> node tests/gate-walk.cjs   (BUILD=<index.html>)
"use strict";
const path = require("path"), { makePage, until } = require("./net-lab.cjs"), Steer = require("./steer.cjs");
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
  /* the driver's walk, up the aisle and on to the gate, a choice every `gap` steps. round 7: its steer, begun again at each leg. round 8: tests/steer.cjs,
     its pace kept from walk to walk as the driver keeps it for the page; a push lasts one drawn frame (at most 6 steps), then the stick is let go */
  const legs = (gate, gap, r8, pc) => {
    J("startGame(1); while (g.ui === 'pick') choose(0); for (let i = 0; i < 400 && (g.scene !== 'hub' || g.trans > 0 || g.ui); i++) { if (g.ui === 'pick') choose(0); window.__T.step(); } return 1");
    const M = J("const d = g.doors[" + gate + "]; return { x: d.x, z: -D + 1.6 }"), at = () => J("return { x: g.p.x, z: g.p.z, t: g.t, v: Math.hypot(g.p.vx || 0, g.p.vz || 0) }"); let deep = 99, left = null;
    const go = (mx, my, n) => { const r = J(`const I = window.__T.input; I.moveX = ${mx}; I.moveY = ${my}; let deep = 99, left = null; for (let i = 0; i < ${n} && !left; i++) { window.__T.step(); deep = Math.min(deep, g.p.z); if (g.scene !== 'hub' || g.trans > 0) left = [g.scene, g.area || '']; } return { deep, left }`); deep = Math.min(deep, r.deep); left = left || r.left; };
    const dist = (p, x, z) => Math.hypot(x - p.x, z - p.z);
    for (const [x, z, near] of [[0, -2, 0.5], [M.x, M.z, 0.25]]) {
      let was = null, reach = 0.35, k = 0, push = false;
      for (let n = 0; n < Math.max(80, 1200 / gap) && !left; n++) {
        const p = at(), d = dist(p, x, z);
        if (r8) { if (was) Steer.seen(pc, p.t - was.t, Math.hypot(p.x - was.x, p.z - was.z), k, push); was = p; }
        if (d < near) { go(0, 0, r8 ? 40 : 15); if (!r8 || dist(at(), x, z) < near + 0.1) break; was = null; continue; }
        if (r8) { const c = Steer.decide(pc, d); k = c.k; push = c.push; go((x - p.x) / d * k, (z - p.z) / d * k, push ? Math.min(gap, 6) : gap); if (push && gap > 6 && !left) go(0, 0, gap - 6); }
        else { if (was) reach = Math.min(3, Math.max(0.35, Math.hypot(p.x - was.x, p.z - was.z) * 1.3 / (k || 1), reach * 0.8)); was = p; k = Math.max(0.15, Math.min(1, d / (2 * reach))); go((x - p.x) / d * k, (z - p.z) / d * k, gap); }
      }
    }
    if (!left) go(0, 0, 30);
    const e = at(); return { gate, gap, left, past: Math.round((M.z - deep) * 100) / 100, off: Math.round(dist(e, M.x, M.z) * 10000) / 10000 };
  };
  const gaps = [1, 4, 8, 12, 16, 20, 24, 28, 32, 36, 40, 45, 50, 60, 75, 90], old = [], now = [];
  const N = J("startGame(1); while (g.ui === 'pick') choose(0); for (let i = 0; i < 400 && (g.scene !== 'hub' || g.trans > 0); i++) window.__T.step(); return g.doors.length");
  for (let g0 = 0; g0 < N; g0++) for (const k of gaps) { old.push(walk(g0, k, false)); now.push(walk(g0, k, true)); }
  const o = old.filter((r) => r.left), a = now.filter((r) => r.left);
  check("the crossroads has gates to walk to", N > 0, N);
  check("control: with few choices the old steer walks through a gate it was to stop short of", o.length > 0, { first: o[0], gaps: [...new Set(o.map((r) => r.gap))] });
  check("with a choice every 1 to 4 steps the old steer stops short", old.filter((r) => r.gap <= 4).every((r) => !r.left && r.short < 0.25), old.filter((r) => r.gap <= 4));
  check("the eased steer never leaves the crossroads, whatever the gap", a.length === 0, a[0] || { deepest: Math.min(...now.map((r) => r.deep)) });
  check("the eased steer still arrives at the mark (within 0.9) up to 45 steps a choice", now.filter((r) => r.gap <= 45).every((r) => r.short < 0.9), now.filter((r) => r.gap <= 45 && r.short >= 0.9).slice(0, 4));
  const r7 = [], r8 = [], pc = Steer.pace();
  for (let g0 = 0; g0 < N; g0++) for (const k of gaps.concat(44, 48, 54)) { r7.push(legs(g0, k, false)); r8.push(legs(g0, k, true, pc)); }
  const miss = (r) => r.left || r.past > 1.2 || r.off > 0.9;
  check("control: the Round 7 steer, begun again at every leg, passes the line 1.2 past the mark or stops more than 0.9 from it", r7.some(miss) && r7.some((r) => r.gap === 48 && miss(r)), { at48: r7.filter((r) => r.gap === 48), gaps: [...new Set(r7.filter(miss).map((r) => r.gap))] });
  check("the Round 8 steer at every pace from 1 to 90 steps a choice: never past the line, always standing within 0.35 of the mark", r8.every((r) => !r.left && r.past < 1.2 && r.off <= 0.35), r8.filter((r) => r.left || r.past >= 1.2 || r.off > 0.35)[0] || { furthestPast: Math.max(...r8.map((r) => r.past)), furthestOff: Math.max(...r8.map((r) => r.off)), walks: r8.length });
  const cold = [90, 48, 20, 4].map((k) => legs(1, k, true, Steer.pace())), fooled = legs(1, 90, true, Object.assign(Steer.pace(), { dt: 1 / 60, push: 1 / 60 }));
  check("the same from a cold start at each pace, and when the page turns 90 steps a choice just after it was fast", cold.every((r) => !r.left && r.past < 1.2 && r.off <= 0.35) && !fooled.left && fooled.off <= 0.35, { cold, fooled });
  console.log(bad ? bad + " FAILED" : "ALL PASS"); P.close(); process.exit(bad ? 1 : 0);
})();
