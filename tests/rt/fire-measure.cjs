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
// Testing 1 Round 2:
//   - A shot counts only when the decoded input of that exact step is known and held. A step whose record shows a shot (own last-shot
//     time moved, counter up, own shot in flight) but whose own input is missing is not counted and not excused by the step before: it
//     makes the whole observation void (fireRead's `unconfirmed`), and the caller samples again. Likewise a moved last-shot time on a
//     step with no known input voids a withheld-input observation (unasked's `unknown`).
//   - Two movement windows are compared only when they were taken under the same conditions (matched): the same heading (the decoded
//     stick of every step within 4 degrees of it), starting positions within 0.15, the same area, room and floor along the window,
//     the same kit (insp, charms, masteries, speed), the same accepted input duration (30 steps) and the same movement state (from
//     rest, no dash, no slow or stun, a clear window, and nothing but the stick acting on the hero along it: no swing or after-shot
//     slowdown, no knock-back, no foe's body within 0.35). Anything else is reported, never compared.
// Testing 1 Round 4:
//   - A window must show the hero actually walking where the stick points: forward progress along the accepted stick direction on
//     every measured step, a travel direction within 4 degrees of that stick, no step on which the hero touches a wall or a table
//     (the record's `ob`), and no fall in step speed of more than 15 % from the best step so far. A hero pinned against a wall from
//     the first step (no displacement, no speed) or slid along one is therefore not clear, and two such windows are never compared.
//     There is deliberately no floor on speed itself: a slow hero walking freely is a valid window, so a real slowdown is still
//     measured as a speed difference and never hidden as an "obstructed" one; a hero that cannot move at all leaves no valid window,
//     and the Duel test then fails with every refusal kept.
//   - Every measured step must keep the first step's area, room, kit and kit speed (a change anywhere inside the window refuses
//     it, a change after it does not count), and the floor is compared step by step (two windows that touch the same floor
//     heights at different steps differ). A dash, a held shot or the after-shot slowdown on any measured step is refused.
"use strict";
/* the record of one hero; HERO is the expression that finds it, SPD whether this run's own speed multiplier applies to it */
const fields = (HERO, SPD) => `(() => { const h = ${HERO}; if (!h) return null; const B = h.bh || null;
  return { w: g.mwW | 0, seat: h.seat, run: g.runId, x: h.x, z: h.z, vx: h.vx || 0, vz: h.vz || 0, dash: h.dashT || 0, ammo: h.ammo, max: h.ammoMax, rel: B ? B.rel : null, last: B ? B.lastShot : null,
    shots: g.ad ? g.ad.shots | 0 : 0, own: g.ad && g.ad.pb ? g.ad.pb.filter(b => b.pl === h && !b.dead).length : 0, eb: g.ad && g.ad.eb ? g.ad.eb.filter(b => !b.dead).length : 0,
    count: g.countT || 0, done: !!g.roomDone, area: g.area || null, sp: TUNE.pSpeed * (${SPD} ? speedMul() : 1),
    gen: (g.bullets ? g.bullets.length : 0) + (g.shots ? g.shots.length : 0),
    ob: (() => { const r = TUNE.pR + 0.02; if (Math.abs(h.x) > W - r || Math.abs(h.z) > D - r) return 1; for (const pr of (g.props || [])) if (!pr.dead && !pr.walk && propOverlap(pr, h.x, h.z, r)) return 2; return 0; })(),
    room: g.ad && g.ad.kind !== undefined ? g.ad.kind : (g.areaRoom === undefined ? null : g.areaRoom), fl: typeof standTop === 'function' ? Math.round(standTop(h.x, h.z) * 1000) / 1000 : 0,
    st: (h.slowT > 0 ? 1 : 0) + (h.stunT > 0 ? 2 : 0) + (h.down ? 4 : 0),
    sw: (h.swingT > 0 ? 1 : 0) + (B && B.shootT > 0 ? 2 : 0), kv: Math.round(Math.hypot(h.kvx || 0, h.kvz || 0) * 1000) / 1000,
    ne: (() => { let m = 99; for (const e of (g.enemies || [])) if (!e.dead) m = Math.min(m, Math.hypot(e.x - h.x, e.z - h.z) - (e.r || 0) - TUNE.pR); return Math.round(m * 100) / 100; })(),
    kit: (${SPD} ? [g.insp || '', (g.charms || []).filter(Boolean).join('.'), (g.masts || []).join('.')] : [h.B ? h.B.insp || '' : '', h.B ? (h.B.charms || []).filter(Boolean).join('.') : '', h.B ? (h.B.masts || []).join('.') : '']).join('|') }; })()`;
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
    const tr = [...(window.${key} || new Map()).values()].sort((a, b) => a.f - b.f).map(o => { const c = o.u === null ? null : RQ.T.dec(o.u); return Object.assign({}, o, { mv: c ? c.mag : null, sh: c ? !!(c.shootHeld || c.shoot) : null, ix: c ? c.mx : null, iz: c ? c.mz : null, dsh: c ? !!c.dash : null }); });
    return { ready, f: RQ.f, conf, tr }; })()`;
}
/* a solo game (no rollback): trace the page's own hero after every simulation step the page plays (the game's fixed step, wrapped for
   the test), with the input that step was played with as the page read it; the records line up with the rollback trace (record k: the
   state after step k and the input of step k), so the same readers apply. soloStopJs puts the step back */
function soloTraceJs(key) {
  const F = fields("g.p", "true");
  return `(() => { if (window.${key}_U) return 0; window.${key} = []; const I = window.__T.input, U = update; let n = 0; window.${key}_U = U;
    const rec = (f, played) => { const o = ${F}; if (!o) return; o.f = f; o.t = g.time;
      o.mv = played ? Math.min(1, Math.hypot(I.moveX || 0, I.moveY || 0)) : null; o.sh = played ? !!(I.shoot || I.attack) : null; o.src = played ? 'solo-step' : 'solo-start';
      o.ix = played ? I.moveX || 0 : null; o.iz = played ? I.moveY || 0 : null; o.dsh = played ? !!I.dash : null; window.${key}.push(o); };
    rec(0, false);   /* the state the first traced step starts from */
    update = function (dt) { const r = U.apply(this, arguments); rec(++n, true); return r; };
    return 1; })()`;
}
function soloStopJs(key) { return `(() => { if (window.${key}_U) { update = window.${key}_U; window.${key}_U = null; } return JSON.stringify(window.${key} || []); })()`; }
/* the hero's own shots in a trace: steps i where the decoded input of that exact step (the next record's sh) held the shot and the next
   record shows the hero's own last-shot time moved, the zone counter up and an own shot more in flight. A step whose own input is missing
   never counts (the step before does not stand in for it) */
function fires(tr, from, to) { return fireRead(tr, from, to).shots; }
/* the same, with the observation's validity: `unconfirmed` lists steps that show a shot but whose own decoded input is missing; any such
   step makes the observation void (valid false), and the caller samples again rather than counting or excusing it */
function fireRead(tr, from, to) {
  const shots = [], unconfirmed = [];
  for (let i = 0; i + 1 < tr.length; i++) {
    const a = tr[i], b = tr[i + 1];
    if (a.f < from || a.f > to || b.f !== a.f + 1 || a.w !== b.w) continue;
    const change = b.last !== null && b.last !== undefined && a.last !== b.last && b.shots > a.shots && b.own >= 1;
    if (!change) continue;
    if (b.sh === true) shots.push({ f: a.f, ammo: [a.ammo, b.ammo], shots: [a.shots, b.shots], own: [a.own, b.own] });
    else if (b.sh === null || b.sh === undefined) unconfirmed.push({ f: a.f, prevHeld: a.sh });
  }
  return { shots, unconfirmed, valid: unconfirmed.length === 0 };
}
/* what a shot window held, for the record when no shot is confirmed: steps with the shot held, own last-shot moves, counter rises, own
   shots seen in flight */
function fireParts(tr, from, to) {
  let held = 0, last = 0, up = 0, own = 0;
  for (let i = 0; i + 1 < tr.length; i++) { const a = tr[i], b = tr[i + 1]; if (a.f < from || a.f > to) continue;
    if (b.sh) held++; if (b.last !== null && a.last !== b.last) last++; if (b.shots > a.shots) up++; own = Math.max(own, b.own | 0); }
  return { held, last, up, own };
}
/* withheld input: steps where the hero's own last-shot time moved although the input of that step did not hold the shot (must be none).
   A step whose own input is missing and whose last-shot time moved is `unknown`: it voids the observation (it is neither a pass nor an
   excuse); the list returned carries it as .unknown */
/* Both traces store the input that produced the new state on b, including the first step after release. */
function unasked(tr) {
  const out = []; out.unknown = [];
  for (let i = 0; i + 1 < tr.length; i++) { const a = tr[i], b = tr[i + 1]; if (b.f !== a.f + 1 || a.w !== b.w) continue;
    const moved = b.last !== null && b.last !== undefined && a.last !== b.last;
    if (!moved) continue;
    if (b.sh === true) continue;
    if (b.sh === false) out.push({ f: a.f }); else out.unknown.push({ f: a.f, prevHeld: a.sh }); }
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
  // A row count alone cannot establish a contiguous window. Check only the measured interval.
  let status = 0, dev = 0, drop = false, peak = 0, dashRow = false;
  /* Round 4: the conditions every measured step must share with the first (a change after the window does not count) */
  const KEEP = [["area", "area"], ["room", "room"], ["kit", "kit"], ["sp", "kit speed"]];
  const same = (u, v) => (typeof u === "number" && typeof v === "number") ? Math.abs(u - v) <= 1e-9 : u === v;
  for (let i = s; i <= e + 1; i++) {
    const p = tr[i];
    if (!Number.isInteger(p.f) || p.f !== a.f + i - s)
      return { ok: false, why: "nonconsecutive frame at offset " + (i - s) + ": got " + p.f + ", expected " + (a.f + i - s) };
    if (p.w !== a.w || p.run !== a.run || p.seat !== a.seat)
      return { ok: false, why: "world, run or seat changed at frame " + p.f };
    if (a.t !== undefined && !(Math.abs((p.t - a.t) - (i - s) / 60) < 1e-6))
      return { ok: false, why: "elapsed simulation time differs at frame " + p.f };
    for (const [k, label] of KEEP) if (!same(p[k], a[k]))
      return { ok: false, why: label + " changed inside the window at offset " + (i - s) + " (frame " + p.f + "): " + a[k] + " -> " + p[k] };
    status |= p.st | 0;
    if (i > s && p.dash > 0) dashRow = true;
    const t = dist > 1e-6 ? Math.abs((p.x - a.x) * dz - (p.z - a.z) * dx) / dist : 0; dev = Math.max(dev, t);
    /* Round 4: a fall in step speed counts from the first step (the old gate, at speed above 60 % of the game's, let a hero held back
       from the start through) */
    if (i > s) { const q = tr[i - 1], dt = solo ? p.t - q.t : 1 / 60; if (dt > 0) { const v = Math.hypot(p.x - q.x, p.z - q.z) / dt; if (v < peak * 0.85 && peak > 1e-6) drop = true; peak = Math.max(peak, v); } }
  }
  const speed = secs > 0 ? dist / secs : 0;
  /* Round 2: what the window was taken under, for matched(): the stick of every step (its heading and spread), the floor along it,
     the area and room, the kit and the movement state at its start */
  const ins = [];
  for (let i = s; i <= e; i++) { const r = solo ? tr[i] : tr[i + 1]; if (r && r.ix !== null && r.ix !== undefined) ins.push([r.ix, r.iz, r.dsh]); }
  let heading = null, inDev = null, dashed = false;
  if (ins.length) {
    const a0 = Math.atan2(ins[0][0], ins[0][1]); heading = ((Math.round(a0 / (Math.PI / 8)) % 16) + 16) % 16;
    const want = heading * Math.PI / 8; inDev = 0;
    for (const [x, z, d] of ins) { const t = Math.atan2(x, z), dd = Math.abs(((t - want) * 180 / Math.PI + 540) % 360 - 180); inDev = Math.max(inDev, dd); if (d) dashed = true; }
    inDev = Math.round(inDev * 10) / 10;
  }
  /* Round 4: the hero must walk where the stick points. The accepted steps' own decoded stick gives the direction; every measured
     step must gain ground along it, the whole window must travel within 4 degrees of it, and no step may touch a wall or a table */
  let ux = 0, uz = 0; for (const [x, z] of ins) { ux += x; uz += z; }
  const un = Math.hypot(ux, uz); if (un > 0) { ux /= un; uz /= un; }
  const blocked = [], stalls = [], touch = [];
  const fwd = (b.x - a.x) * ux + (b.z - a.z) * uz, lat = Math.abs((b.x - a.x) * uz - (b.z - a.z) * ux);
  for (let i = s; i <= e; i++) { const p = tr[i], q = tr[i + 1]; if (!(((q.x - p.x) * ux + (q.z - p.z) * uz) > 1e-6)) stalls.push(i - s); }
  for (let i = s; i <= e + 1; i++) if (tr[i].ob) touch.push(i - s);
  const aDev = un > 0 && fwd > 1e-6 ? Math.atan2(lat, fwd) * 180 / Math.PI : null;
  if (!(un > 0)) blocked.push("no stick direction in the accepted input");
  else if (!(fwd > 1e-6)) blocked.push("no forward movement along the stick (" + Math.round(fwd * 1000) / 1000 + " units)");
  if (stalls.length) blocked.push("no forward progress on " + stalls.length + " of " + (e + 1 - s) + " steps (first at offset " + stalls[0] + ")");
  if (aDev !== null && aDev > 4) blocked.push("travel " + Math.round(aDev * 10) / 10 + " degrees off the stick direction");
  if (touch.length) blocked.push("touching a wall or a table at " + touch.length + " step(s) (first at offset " + touch[0] + ")");
  let shotHeld = 0;
  for (let i = s; i <= e; i++) { const r = solo ? tr[i] : tr[i + 1]; if (r && r.sh === true) shotHeld++; }
  /* the floor under the hero, step by step (run-length): two windows match only if they meet the same floor at the same steps */
  const flSeq = tr.slice(s, e + 2).map((o) => o.fl === undefined ? 0 : o.fl), flRle = [];
  for (const v of flSeq) { const last = flRle[flRle.length - 1]; if (last && last[0] === v) last[1]++; else flRle.push([v, 1]); }
  const fl = [...new Set(flSeq)];
  /* Round 2: what could slow or push the hero along the window besides its stick: a swing or the after-shot slowdown (sw), a knock-back
     (kv), or a foe's body within 0.35 of it (ne); none must happen for the window to count as clear */
  let sw = 0, kv = 0, ne = 99;
  for (const o of tr.slice(s, e + 2)) { sw |= o.sw | 0; kv = Math.max(kv, o.kv || 0); if (o.ne !== undefined && o.ne !== null) ne = Math.min(ne, o.ne); }
  return { ok: true, steps: e + 1 - s, secs: Math.round(secs * 1000) / 1000, dist: Math.round(dist * 1000) / 1000, speed: Math.round(speed * 1000) / 1000, sp: a.sp,
    ratio: Math.round((speed / a.sp) * 1000) / 1000, rest, clear: dev < 0.15 && !drop && !blocked.length, dev: Math.round(dev * 1000) / 1000, drop, start: [a.x, a.z],
    fwd: Math.round(fwd * 1000) / 1000, aDev: aDev === null ? null : Math.round(aDev * 10) / 10, stalls: stalls.length, touch: touch.length, blocked,
    heading, inDev, inputs: ins.length, dashed: dashed || dashRow, shotHeld, floor: flRle.map(([v, n]) => v + "x" + n).join(","), floors: fl.join(","), area: a.area === undefined ? null : a.area, room: a.room === undefined ? null : a.room, kit: a.kit === undefined ? null : a.kit, st: status,
    sw, kv: Math.round(kv * 1000) / 1000, ne, pushed: !!sw || kv > 0.05 || ne < 0.35 };
}
/* Round 2: may two movement windows be compared? Only when taken under the same conditions; `dir` is the direction both were asked to
   walk (its index i of 16). Returns { ok, why: [...] }; never substitutes one condition for another */
function matched(d, s, dir, o = {}) {
  const why = [], tolPos = o.pos === undefined ? 0.15 : o.pos, n = o.steps || 30;
  if (!d || !s || !d.ok || !s.ok) return { ok: false, why: ["a window is missing: " + ((d && d.why) || (s && s.why) || "no window")] };
  if (d.heading === null || s.heading === null) why.push("a window's own input is missing");
  else if (d.heading !== s.heading || (dir && d.heading !== dir.i)) why.push("headings differ: " + d.heading + " / " + s.heading + (dir ? " (asked " + dir.i + ")" : ""));
  if (!(d.inDev <= 4 && s.inDev <= 4)) why.push("the stick wandered from the heading: " + d.inDev + " / " + s.inDev + " degrees");
  if (Math.hypot(d.start[0] - s.start[0], d.start[1] - s.start[1]) > tolPos) why.push("starting positions differ: " + d.start.map((v) => v.toFixed(2)) + " / " + s.start.map((v) => v.toFixed(2)));
  if (d.area !== s.area || d.room !== s.room) why.push("areas or rooms differ: " + d.area + ":" + d.room + " / " + s.area + ":" + s.room);
  if (d.floor !== s.floor) why.push("floors differ along the window: " + d.floor + " / " + s.floor);
  if (d.kit !== s.kit || Math.abs(d.sp - s.sp) > 1e-9) why.push("kits differ: " + d.kit + " @" + d.sp + " / " + s.kit + " @" + s.sp);
  if (d.steps !== n || s.steps !== n || d.inputs !== n || s.inputs !== n) why.push("accepted input durations differ: " + d.steps + "/" + d.inputs + " and " + s.steps + "/" + s.inputs + " steps (want " + n + ")");
  if (!(Math.abs(d.secs - n / 60) <= 0.0005 && Math.abs(s.secs - n / 60) <= 0.0005))
    why.push("elapsed durations differ from " + n + " steps: " + d.secs + " / " + s.secs);
  if (!d.rest || !s.rest || d.dashed || s.dashed || d.st || s.st) why.push("movement states differ: rest " + d.rest + "/" + s.rest + ", dash " + d.dashed + "/" + s.dashed + ", status " + d.st + "/" + s.st);
  if (!d.clear || !s.clear) why.push("a window is not clear: " + d.clear + "/" + s.clear + [d, s].map((w) => w.blocked && w.blocked.length ? " [" + w.blocked.join("; ") + "]" : (w.drop ? " [step speed fell]" : w.dev >= 0.15 ? " [off its line]" : "")).join(""));
  if (d.shotHeld || s.shotHeld) why.push("the shot was held during a window: " + (d.shotHeld | 0) + " / " + (s.shotHeld | 0) + " steps");
  if (d.pushed || s.pushed) why.push("something besides the stick acted on a hero (swing or after-shot slowdown, knock-back, a foe within 0.35): " + [d, s].map((w) => "sw " + (w.sw | 0) + " kv " + w.kv + " foe " + w.ne).join(" / "));
  return { ok: why.length === 0, why };
}
/* the original measure, kept to show what it would have said */
const oldShot = (p0, p2) => p2.ammo < p0.ammo || p2.gen > p0.gen;
module.exports = { traceJs, readJs, soloTraceJs, soloStopJs, fires, fireRead, move, matched, oldShot, clearDirsJs, commonDir, unasked, fireParts };
