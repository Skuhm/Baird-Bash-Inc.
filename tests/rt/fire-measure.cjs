// Testing 1 T1-06: how the Duel test measures a shot and a step of movement (shared by tests/rt/b-duel.cjs and tests/fire-measure.cjs).
// The old measure compared ammo and a generic projectile count read before and after a movement interval. In Barrage Halls the hero's
// shots go into the zone's own list (g.ad.pb) and its own counter (g.ad.shots), and a reload can refill the magazine between the two
// reads, so a real shot could read as none. Here:
//   - A trace records, at the start of every simulation step, the measured hero in whichever run it is in: position, velocity, dash,
//     ammo, reload time, the time of the hero's own last shot (p.bh.lastShot), the zone's shot counter, the hero's own shots in flight,
//     enemy shots in flight, the count-in, and the input this seat was played with on the step before (RS.used, decoded by the game's own
//     decoder). In a rollback game the trace is made inside the simulation (RB.atF hooks), so a replay rewrites it and the settled record
//     is what is read; in a solo game (no rollback) it is made every frame.
//   - A shot counts only as a true increase in that record: on a step whose input held the shot, the hero's own last-shot time moved,
//     the zone's counter rose and one of the hero's own shots appeared. Enemy shots never count.
//   - Movement is measured on its own: the steps whose input held the stick, from rest (no dash, no shot), along a clear straight path,
//     and normalized by the speed the game itself gives that hero (TUNE.pSpeed x speedMul), so equipment differences do not read as a
//     fidelity difference.
"use strict";
/* the record of one hero; HERO is the expression that finds it, SPD whether this run's own speed multiplier applies to it */
const fields = (HERO, SPD) => `(() => { const h = ${HERO}; if (!h) return null; const B = h.bh || null;
  return { w: g.mwW | 0, x: h.x, z: h.z, vx: h.vx || 0, vz: h.vz || 0, dash: h.dashT || 0, ammo: h.ammo, max: h.ammoMax, rel: B ? B.rel : null, last: B ? B.lastShot : null,
    shots: g.ad ? g.ad.shots | 0 : 0, own: g.ad && g.ad.pb ? g.ad.pb.filter(b => b.pl === h && !b.dead).length : 0, eb: g.ad && g.ad.eb ? g.ad.eb.filter(b => !b.dead).length : 0,
    count: g.countT || 0, done: !!g.roomDone, area: g.area || null, sp: TUNE.pSpeed * (${SPD} ? speedMul() : 1),
    gen: (g.bullets ? g.bullets.length : 0) + (g.shots ? g.shots.length : 0) }; })()`;
/* a rollback game: trace the hero of seat from step `from` to `to` (inclusive) into window[key] (a Map by step, rewritten on replay) */
function traceJs(key, seat, from, to) {
  const F = fields(`g.p && g.p.seat === ${seat} ? g.p : g.ps.find(q => q.seat === ${seat})`, "h === g.p");
  return `(() => { const A = window.__RB.atF = window.__RB.atF || {}; window.${key} = window.${key} || new Map();
    for (let f = ${from}; f <= ${to}; f++) { const prev = A[f], fr = f; A[f] = () => { if (prev) prev(); const RQ = window.__RS, o = ${F};
      if (!o) return; o.f = fr; o.bg = !!(RQ.mw && RQ.T.mw && RQ.used === RQ.T.mw.dU);
      let u = RQ.used[${seat}] ? RQ.used[${seat}].get(fr - 1) : undefined; o.src = 'used';
      /* a run this page is not in is played in blocks of steps on settled presses only, and its record of used presses is cleared
         between blocks; there the press it played is the settled one (RS.inp), so read that for the first step of a block */
      if (u === undefined && o.bg && RQ.inp[${seat}] && fr - 1 < RQ.known[${seat}]) { u = RQ.inp[${seat}].get(fr - 1); o.src = 'settled'; }
      o.u = u === undefined ? null : (typeof u === 'object' && u ? u.v : u); window.${key}.set(fr, o); }; } return 1; })()`;
}
/* the directions (16 around) from the hero's spot with nothing in the way for `len`: no prop and inside the room */
function clearDirsJs(HERO, len) {
  return `(() => { const h = ${HERO}, r = TUNE.pR + 0.05, out = []; if (!h) return out;
    const free = (dx, dz) => { for (let s = 0.1; s <= ${len}; s += 0.1) { const x = h.x + dx * s, z = h.z + dz * s;
      if (Math.abs(x) > W - r || Math.abs(z) > D - r || propAt(x, z, r)) return false; } return true; };
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, dx = Math.round(Math.sin(a) * 1e6) / 1e6, dz = Math.round(Math.cos(a) * 1e6) / 1e6;
      if (free(dx, dz)) out.push({ i, dx, dz }); } return out; })()`;
}
/* the first direction clear for every hero */
const commonDir = (...lists) => (lists[0] || []).find((d) => lists.every((l) => l.some((e) => e.i === d.i))) || null;
/* read it once settled: every step through `to` confirmed, no rollback pending, no replay under way; inputs decoded by the game */
function readJs(key, to) {
  return `(() => { const RQ = window.__RS, conf = RQ.mw ? RQ.T.mw.ok : RQ.T.conf(); const ready = Math.min(RQ.f, conf) > ${to} + 4 && RQ.rbTo === Infinity && !RQ.re;
    if (!ready) return { ready, f: RQ.f, conf };
    const tr = [...(window.${key} || new Map()).values()].sort((a, b) => a.f - b.f).map(o => { const c = o.u === null ? null : RQ.T.dec(o.u); return Object.assign({}, o, { mv: c ? c.mag : null, sh: c ? !!(c.shootHeld || c.shoot) : null }); });
    return { ready, f: RQ.f, conf, tr }; })()`;
}
/* a solo game (no rollback): trace the page's own hero after every simulation step the page plays (the game's fixed step, wrapped for
   the test), with the input that step was played with as the page read it; the records line up with the rollback trace (record k: the
   state after step k and the input of step k), so the same readers apply. soloStopJs puts the step back */
function soloTraceJs(key) {
  const F = fields("g.p", "true");
  return `(() => { if (window.${key}_U) return 0; window.${key} = []; const I = window.__T.input, U = update; let n = 0; window.${key}_U = U;
    const rec = (f, played) => { const o = ${F}; if (!o) return; o.f = f; o.t = g.time;
      o.mv = played ? Math.min(1, Math.hypot(I.moveX || 0, I.moveY || 0)) : null; o.sh = played ? !!(I.shoot || I.attack) : null; o.src = played ? 'solo-step' : 'solo-start'; window.${key}.push(o); };
    rec(0, false);   /* the state the first traced step starts from */
    update = function (dt) { const r = U.apply(this, arguments); rec(++n, true); return r; };
    return 1; })()`;
}
function soloStopJs(key) { return `(() => { if (window.${key}_U) { update = window.${key}_U; window.${key}_U = null; } return JSON.stringify(window.${key} || []); })()`; }
/* the hero's own shots in a trace: steps i where the input held the shot on that step and the next record shows the hero's own last-shot
   time moved, the zone counter up and an own shot more in flight */
function fires(tr, from, to) {
  const out = [];
  for (let i = 0; i + 1 < tr.length; i++) {
    const a = tr[i], b = tr[i + 1];
    if (a.f < from || a.f > to || b.f !== a.f + 1 || a.w !== b.w) continue;
    const input = b.sh === true || (b.sh === null && a.sh === true);   // b.sh: the input this seat was played with on step a.f
    if (input && b.last !== null && a.last !== b.last && b.shots > a.shots && b.own >= 1) out.push({ f: a.f, ammo: [a.ammo, b.ammo], shots: [a.shots, b.shots], own: [a.own, b.own] });
  }
  return out;
}
/* what a shot window held, for the record when no shot is confirmed: steps with the shot held, own last-shot moves, counter rises, own
   shots seen in flight */
function fireParts(tr, from, to) {
  let held = 0, last = 0, up = 0, own = 0;
  for (let i = 0; i + 1 < tr.length; i++) { const a = tr[i], b = tr[i + 1]; if (a.f < from || a.f > to) continue;
    if (b.sh) held++; if (b.last !== null && a.last !== b.last) last++; if (b.shots > a.shots) up++; own = Math.max(own, b.own | 0); }
  return { held, last, up, own };
}
/* withheld input: steps where the hero's own last-shot time moved although the input did not hold the shot (must be none) */
function unasked(tr, solo) {
  const out = [];
  for (let i = 0; i + 1 < tr.length; i++) { const a = tr[i], b = tr[i + 1]; if (!solo && (b.f !== a.f + 1 || a.w !== b.w)) continue;
    const held = solo ? (a.sh || b.sh) : (b.sh === true || (b.sh === null && a.sh !== false));
    if (!held && b.last !== null && a.last !== b.last) out.push({ f: a.f }); }
  return out;
}
/* movement: the first run of consecutive records whose input held the stick (mag >= 0.9), starting from rest; distance from its first
   record to the record after its last, per game second (dt each step, or the game clock in solo), against the game's own speed for that
   hero; the path must be clear (each record within 0.15 of the straight line, no step's speed falling back by more than 15 % once at speed) */
function move(tr, solo, lim) {
  let s = -1, e = -1;
  for (let i = 0; i < tr.length; i++) { const m = solo ? tr[i].mv : tr[i + 1] ? tr[i + 1].mv : null; if (m !== null && m >= 0.9) { if (s < 0) s = i; e = i; } else if (s >= 0) break; }
  if (s < 0 || e + 1 >= tr.length) return { ok: false, why: "no movement window in the trace" };
  /* lim: compare equal windows, the first `lim` steps of held stick (lim / 60 game seconds in solo) */
  const full = solo ? tr[e + 1].t - tr[s].t : e + 1 - s;
  if (lim) { if (solo) { while (e > s && tr[e + 1].t - tr[s].t > lim / 60 + 1e-6) e--; } else e = Math.min(e, s + lim - 1); }
  if (lim && (solo ? full < lim / 60 - 0.02 : full < lim)) return { ok: false, why: "the stick was held for less than the compared window", full };
  const a = tr[s], b = tr[e + 1], secs = solo ? b.t - a.t : (b.f - a.f) / 60, dx = b.x - a.x, dz = b.z - a.z, dist = Math.hypot(dx, dz);
  const rest = Math.hypot(a.vx, a.vz) < 0.2 && !(a.dash > 0);
  let dev = 0, drop = false, peak = 0;
  for (let i = s; i <= e + 1; i++) {
    const p = tr[i], t = dist > 1e-6 ? Math.abs((p.x - a.x) * dz - (p.z - a.z) * dx) / dist : 0; dev = Math.max(dev, t);
    if (i > s) { const q = tr[i - 1], dt = solo ? p.t - q.t : 1 / 60; if (dt > 0) { const v = Math.hypot(p.x - q.x, p.z - q.z) / dt; if (v < peak * 0.85 && peak > a.sp * 0.6) drop = true; peak = Math.max(peak, v); } }
  }
  const speed = secs > 0 ? dist / secs : 0;
  return { ok: true, steps: e + 1 - s, secs: Math.round(secs * 1000) / 1000, dist: Math.round(dist * 1000) / 1000, speed: Math.round(speed * 1000) / 1000, sp: a.sp,
    ratio: Math.round((speed / a.sp) * 1000) / 1000, rest, clear: dev < 0.15 && !drop, dev: Math.round(dev * 1000) / 1000, drop, start: [a.x, a.z] };
}
/* the original measure, kept to show what it would have said */
const oldShot = (p0, p2) => p2.ammo < p0.ammo || p2.gen > p0.gen;
module.exports = { traceJs, readJs, soloTraceJs, soloStopJs, fires, move, oldShot, clearDirsJs, commonDir, unasked, fireParts };
