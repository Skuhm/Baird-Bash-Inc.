/* Testing 1 T1-06: the controls for the Duel test's shot and movement measure (tests/rt/fire-measure.cjs), in the match lab (one jsdom
   page plays a whole Duel; both heroes in Barrage Halls, with the recorded sturdy aid only). The measure is test-only: no combat code changes.
     fresh     a full magazine, the shot held 24 steps: shots confirmed in the settled record
     reload    the review's sequence: hold 24 steps, release until the automatic reload begins, snapshot (the old measure's start), wait
               35 steps (the reload refills the magazine), hold 24 steps: the old measure says no shot, the new one confirms one or more
     withheld  no shot held for 120 steps while enemy shots fly: no shot confirmed, and enemy shots were in flight in that window
     reversed  the other seat (its run followed by this page): a shot held through the lab's input is confirmed for that seat, and the
               first seat's record shows none in that window
     movement  both heroes from rest, the same stick for 30 steps along one line clear of tables and walls for both: each window is
               clear and from rest, and their speeds against the game's own speed for each hero agree within 5 %; two negative controls:
               a hero whose movement is cut by a quarter reads as a difference over 5 %, and a hero pushed into the room's edge is
               reported not clear (and so never compared)
     solo      a solo page (no rollback; the game's own step wrapped by the trace): the same 30 steps read the same speed against the
               game's speed as the Duel's settled record (within 2 %), a held shot is confirmed and nothing fires without it
     hash      found by the Duel run: the two screens' out-of-step check no longer compares the Barrage core's hit jolt (eased by each
               screen as it draws); a real change (its health) still changes the check. On 50fc866 this one fails
   Testing 1 Round 2 (pure controls on records, no page; FM=<another fire-measure.cjs> runs them against that measure, e.g. 2926655's):
     input     three shot records identical except for the firing step's own decoded input: held counts as one shot; released counts
               none and is reported as fired without input; missing counts none and makes the observation void (sampled again), even
               though the step before held the shot. The same missing input voids a withheld-input observation instead of passing it
     match     two movement windows are compared only when matched: identical windows are; a different heading (the run's 4 against 10),
               a different start, a different kit, floor or room, a different accepted duration, a dash or a start not from rest, or a
               stick that wandered are each refused with the reason; the old comparison (ratio within 5 % on clear windows from rest)
               accepted the heading 4 against 10 pair
   Run: NODE_PATH=<jsdom, three@0.128.0> [BUILD=<index.html>] [FM=<fire-measure.cjs>] node tests/fire-measure.cjs [build] */
"use strict";
const { lab, AID } = require("./lab-kit.cjs");
const M = require(process.env.FM || "./rt/fire-measure.cjs");
const { kit, pickBuild } = require("./save-kit.cjs");
const checks = [];
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 1600))); };
/* ---------- Round 2: controls on records alone ---------- */
function recordControls() {
  /* two records around one step: a held the shot before; b shows the hero's own last-shot time moved, the counter up and an own shot */
  const rec = (sh) => [{ f: 100, w: 0, last: 1.0, shots: 3, own: 0, sh: true, ammo: 6 }, { f: 101, w: 0, last: 1.2, shots: 4, own: 1, sh, ammo: 5 }];
  const read = (tr) => (typeof M.fireRead === "function" ? M.fireRead(tr, 100, 101) : { shots: M.fires(tr, 100, 101), unconfirmed: null, valid: null });
  const held = read(rec(true)), rel = read(rec(false)), miss = read(rec(null));
  const relU = M.unasked(rec(false), false), missU = M.unasked(rec(null), false);
  check("input control, held: the firing step's own input held counts as one shot, the observation not void", held.shots.length === 1 && held.valid !== false, held);
  check("input control, released: the firing step's own input released counts no shot and is reported as fired without the shot held", rel.shots.length === 0 && relU.length === 1, { rel, relU });
  check("input control, missing: the firing step's own input missing counts no shot (the held step before does not stand in) and voids the observation",
    miss.shots.length === 0 && miss.valid === false && Array.isArray(miss.unconfirmed) && miss.unconfirmed.length === 1, miss);
  check("input control, missing: a moved last-shot time with the step's own input missing voids a withheld-input observation (unknown), never passes it",
    missU.length === 0 && Array.isArray(missU.unknown) && missU.unknown.length === 1, { n: missU.length, unknown: missU.unknown });
  // Replay both API call sites, including a window with an earlier legitimate shot.
  for (const solo of [false, true]) {
    const label = solo ? "solo" : "Duel";
    for (const sh of [true, false, null]) {
      const tr = [{ f: 99, w: 0, last: 0.8, shots: 2, own: 0, sh: true }, ...rec(sh)];
      tr[1].own = 1;
      const r = M.fireRead(tr, 99, 100), u = M.unasked(tr, solo);
      check(label + " after a confirmed shot, next input " + sh + " is judged on its own step",
        r.shots.length === (sh === true ? 2 : 1) && r.valid === (sh !== null) &&
        u.length === (sh === false ? 1 : 0) && u.unknown.length === (sh === null ? 1 : 0) &&
        (sh === true || (sh === null ? u.unknown : u)[0].f === 100), { r, u, unknown: u.unknown });
    }
  }
  /* movement windows */
  const W = (o) => Object.assign({ ok: true, steps: 30, inputs: 30, secs: 0.5, rest: true, clear: true, dashed: false, st: 0, heading: 4, inDev: 1.2, start: [1.0, 2.0], area: "bullet", room: "pillars", floor: "0", kit: "brawler||", sp: 7, ratio: 0.908, speed: 6.356 }, o);
  const dir = { i: 4 };
  const has = typeof M.matched === "function";
  const okP = has && M.matched(W({}), W({}), dir).ok;
  check("match control: two windows taken under the same conditions are compared", okP, has ? M.matched(W({}), W({}), dir) : "this measure has no matched-window rule");
  const bad = [["a different heading (4 against 10, as in the independent run)", W({}), W({ heading: 10 })], ["a different start", W({}), W({ start: [1.4, 2.0] })], ["a different kit", W({}), W({ kit: "swift||", sp: 7.56 })],
    ["a different floor", W({}), W({ floor: "0,0.4" })], ["a different room", W({}), W({ room: "maze" })], ["a shorter accepted duration", W({}), W({ steps: 24, inputs: 24 })],
    ["a dash", W({}), W({ dashed: true })], ["a start not from rest", W({}), W({ rest: false })], ["a stick that wandered", W({}), W({ inDev: 9 })], ["a window that met a table", W({}), W({ clear: false })],
    ["a knock-back during the window", W({}), W({ kv: 0.4, pushed: true })], ["the after-shot slowdown during the window", W({}), W({ sw: 2, pushed: true })], ["a foe's body within 0.35", W({}), W({ ne: 0.1, pushed: true })]];
  for (const [what, a, b2] of bad) { const m = has ? M.matched(a, b2, dir) : null; check("match control: " + what + " is refused with its reason, never compared", !!m && !m.ok && m.why.length >= 1, m || "this measure has no matched-window rule"); }
  /* move() itself marks a window pushed from the records (a knock-back on one step, the after-shot slowdown, a foe close by) */
  if (has) {
    const T = (mod) => { const tr = []; for (let i = 0; i <= 32; i++) tr.push(Object.assign({ f: 100 + i, w: 0, x: 1, z: 2 - i * 0.09, vx: 0, vz: i ? -5.4 : 0, dash: 0, sp: 7, mv: i ? 1 : null, ix: i ? 0 : null, iz: i ? -1 : null, dsh: i ? false : null,
      fl: 0, area: "bullet", room: "pillars", kit: "brawler||", st: 0, sw: 0, kv: 0, ne: 5 }, mod(i) || {})); return tr; };
    const base = M.move(T(() => null), false, 30);
    const compare = m => M.matched(base, m, { i: 8 });
    check("the unmodified trace matches itself", compare(base).ok, base);
    for (const [name, mod] of [
      ["skipped frame", i => i >= 12 && { f: 101 + i }],
      ["duplicate frame", i => i === 12 && { f: 111 }],
      ["mid-window stun", i => i === 12 && { st: 2 }],
      ["world switch", i => i === 12 && { w: 1 }],
      ["seat switch", i => i === 12 && { seat: 1 }],
      ["run switch", i => i === 12 && { run: "other" }],
      ["time jump", i => ({ t: (i + (i >= 12 ? 1 : 0)) / 60 })]
    ]) {
      const m = compare(M.move(T(mod), false, 30));
      check("refuse " + name + " with the row count unchanged", !m.ok && m.why.length > 0, m);
    }
    check("refuse unequal elapsed time even with 30 inputs", !compare({ ...base, secs: 0.517 }).ok, base);
    check("ignore a status after the measured window", compare(M.move(T(i => i === 31 && { st: 2 }), false, 30)).ok, base);
    check("match control: move() reads a plain window as not pushed", base.ok && base.pushed === false, base);
    for (const [what, mod] of [["a knock-back on one step", (i) => (i === 12 ? { kv: 0.6 } : null)], ["the after-shot slowdown on one step", (i) => (i === 3 ? { sw: 2 } : null)], ["a foe within 0.35 on one step", (i) => (i === 20 ? { ne: 0.2 } : null)]]) {
      const m = M.move(T(mod), false, 30);
      check("match control: move() marks " + what + " as pushed, and matched() refuses it", m.pushed === true && !M.matched(base, m, { i: 8 }).ok, { pushed: m.pushed, sw: m.sw, kv: m.kv, ne: m.ne });
    }
  }
  if (has) round4Controls();
  /* the old comparison (the round 1 moveCheck): clear windows from rest whose ratios agree within 5 % */
  const oldCmp = (d, s2) => d.ok && s2.ok && d.rest && s2.rest && d.clear && s2.clear && Math.abs(d.ratio - s2.ratio) <= 0.05;
  check("match control: the old comparison accepted the unmatched heading 4 against 10 pair (the weakness repaired)", oldCmp(W({}), W({ heading: 10 })) === true, null);
}

/* ---------- Round 4: blocked windows and conditions that change inside a window (BBI-Testing-1-Round-3-Retest.md) ---------- */
function round4Controls() {
  /* the retest's own trace: 30 steps of heading 4 (stick +x), 0.085 a step at kit speed 5.4, rows 0..30 */
  const trace = (n = 31) => Array.from({ length: n }, (_, i) => ({ f: i, t: i / 60, w: 0, x: i * 0.085, z: 0, mv: i ? 1 : null, ix: 1, iz: 0, vx: i ? 5.1 : 0,
    vz: 0, dash: 0, dsh: false, area: "bullet", room: 0, kit: "feet||", sp: 5.4, fl: 0, st: 0, kv: 0, sw: 0, ne: 4 }));
  const read = (t) => M.move(t, false, 30), pair = (x, y) => M.matched(read(x), read(y), { i: 4 });
  const refuse = (what, m, ...extra) => check("Round 4 control: " + what + " is refused, never compared", !!m && !m.ok && m.why.length >= 1 && extra.every(Boolean), m);
  const accept = (what, m, ...extra) => check("Round 4 control: " + what + " is compared", !!m && m.ok && extra.every(Boolean), m);
  /* the retest's four reader controls, verbatim: only the first pair qualifies */
  { const a = trace(), b = trace(), c = trace(), d = trace(); b.slice(12).forEach((r) => (r.room = 1)); c[7].fl = 1; d[20].fl = 1;
    const pinned = trace().map((r) => ({ ...r, x: 0, vx: 0 }));
    const r = [pair(a, a).ok, pair(a, b).ok, pair(c, d).ok, pair(pinned, pinned).ok];
    check("Round 4 control: the retest's four reader checks give true, false, false, false (unchanged pair, room from row 12, floors at different steps, both pinned)", JSON.stringify(r) === "[true,false,false,false]", r); }
  /* blocked from the first step: both pinned, one pinned */
  const pin = () => trace().map((r) => ({ ...r, x: 7.42, z: 7.45, vx: 0, ob: 1 }));
  const pr = read(pin());
  check("Round 4 control: a hero pinned against a wall from the first step (30 accepted inputs, 0.500 s, no displacement) reads as not clear, with no forward movement", pr.ok && !pr.clear && pr.steps === 30 && pr.secs === 0.5 && pr.dist === 0 && pr.blocked.some((w) => /no forward movement/.test(w)), pr);
  refuse("both heroes pinned against walls", pair(pin(), pin()));
  refuse("one hero pinned against a wall", pair(trace(), pin()));
  refuse("one hero stationary with no wall recorded (zero displacement and zero speed)", pair(trace(), trace().map((r) => ({ ...r, x: 0, vx: 0 }))));
  /* partial obstruction */
  { const slide = trace().map((r, i) => ({ ...r, ix: 0.7, iz: 0.7, x: i * 0.06, z: 0, ob: i ? 1 : 0 }));   /* stick at 45 degrees, the hero slides along a wall */
    const m = M.move(slide, false, 30); check("Round 4 control: a hero slid along a wall (stick 45 degrees off its travel) reads as not clear", m.ok && !m.clear && m.aDev > 4, m);
    refuse("a hero slid along a wall", M.matched(M.move(slide.map((r) => ({ ...r })), false, 30), m, { i: 2 })); }
  { const part = trace().map((r, i) => (i >= 15 ? { ...r, x: 15 * 0.085, vx: 0, ob: 2 } : r));   /* walks 15 steps, then a table stops it */
    const m = read(part); check("Round 4 control: a hero stopped by a table halfway reads as not clear (steps with no progress, contact, fallen speed)", m.ok && !m.clear && m.stalls >= 15 && m.touch >= 1 && m.drop, m);
    refuse("a hero stopped halfway", pair(trace(), part)); }
  { const rub = trace().map((r, i) => ({ ...r, x: i * 0.06, ob: 1 }));   /* held to 70 % along a wall it rubs from the start, travel straight along the stick */
    const m = read(rub); check("Round 4 control: a hero rubbing a wall from the start reads as not clear (contact on every step)", m.ok && !m.clear && m.touch === 31, m);
    refuse("a hero substantially obstructed from the start", pair(trace(), rub)); }
  { const hitch = trace().map((r, i) => (i >= 13 ? { ...r, x: (i - 1) * 0.085 } : r));   /* one step with no progress (a freeze or a snag) */
    refuse("a hero with one step of no progress at offset 12", pair(trace(), hitch)); }
  /* no concealment: a slower hero walking freely is a valid window, so the slowdown is measured as a speed difference */
  { const slow = trace().map((r, i) => ({ ...r, x: i * 0.085 * 0.6, vx: i ? 5.1 * 0.6 : 0 })), ms = read(slow), mn = read(trace()), m = M.matched(mn, ms, { i: 4 });
    accept("a hero walking freely at 60 % speed (a real slowdown, not an obstruction)", m, ms.clear, Math.abs(mn.ratio - ms.ratio) > 0.05); }
  /* conditions changing inside the window: from row 12, and row 12 alone */
  for (const [k, v] of [["room", 1], ["area", "swarm"], ["kit", "spark||"], ["sp", 6.2]]) {
    const from = trace(); from.slice(12).forEach((r) => (r[k] = v));
    const one = trace(); one[12][k] = v;
    refuse(k + " changed from row 12 in the solo trace", pair(trace(), from));
    refuse(k + " changed on row 12 alone", pair(trace(), one));
    const after = trace(33); after.slice(31).forEach((r) => (r[k] = v));
    accept(k + " changed only after the measured interval (rows 31-32)", pair(trace(33), after));
  }
  { const after = trace(33); after[31].st = 2; after[32].ob = 1; after[31].fl = 1; after[32].kv = 0.6;
    accept("a status, a wall contact, a floor change and a knock-back only after the measured interval", pair(trace(33), after)); }
  /* floors by step */
  { const c = trace(), d = trace(); c[7].fl = 1; d[20].fl = 1;
    const mc = read(c), md = read(d);
    refuse("floors 0 and 1 met at different steps (the same set of floor heights)", M.matched(mc, md, { i: 4 }), mc.floors === md.floors);
    const c2 = trace(); c2[7].fl = 1; accept("the same floor change at the same step on both", pair(c, c2)); }
  /* interfering actions on one step inside the window */
  { const dsh = trace(); dsh[12].dash = 0.1; refuse("a dash on one step inside the window", pair(trace(), dsh));
    const sh = trace(); sh[12].sh = true; refuse("the shot held on one step inside the window", pair(trace(), sh)); }
}

(async () => {
  recordControls();
  if (process.env.FM_RECORDS_ONLY) { const pass = checks.filter(Boolean).length; console.log((pass === checks.length ? "ALL PASS " : "FAILED ") + pass + "/" + checks.length); process.exit(pass === checks.length ? 0 : 1); }
  const { P, L, J, ev } = await lab("duel", 2, { seed: 1022 });
  try {
    L("L.step(20)"); L("L.clearUi()");
    L(`(${AID.sturdy(0, 0)}, ${AID.sturdy(1, 1)}, L.reach(L.f2()))`);
    L(`(${AID.fight(0, "bullet")}, ${AID.fight(1, "bullet")}, L.reach(L.f2()), L.settle())`);
    const ready = (w) => `L.read(${w}, () => g.area === 'bullet' && !(g.countT > 0) && !g.wgOffer && !g.roomDone && !!(g.ps.find(q => q.seat === ${w}) || {}).bh)`;
    check("setup: both heroes are in Barrage Halls with the count-in over", L(`L.until(() => ${ready(0)} && ${ready(1)}, 900)`));
    const I = (o) => ev(`Object.assign(window.__T.input, ${JSON.stringify(o)}), 1`);
    const live = () => J("(() => { const h = g.p, B = h.bh; return { ammo: h.ammo, max: h.ammoMax, rel: B.rel, gen: (g.bullets ? g.bullets.length : 0) + (g.shots ? g.shots.length : 0), shots: g.ad.shots | 0 }; })()");
    let n = 0;
    const traced = (seat, len) => { const key = "__fm" + (n++), f0 = J("RS.f"); ev(M.traceJs(key, seat, f0 + 1, f0 + len)); return { key, from: f0 + 1, to: f0 + len }; };
    const settled = (T) => { L(`L.until(() => (MW.ok > ${T.to} + 6) && RS.f > ${T.to} + 6, 600)`); for (let i = 0; i < 40; i++) { const r = J(M.readJs(T.key, T.to)); if (r.ready) return r.tr; L("L.step(2)"); } return null; };
    const refill = () => L("L.until(() => { const h = g.p; return h.ammo === h.ammoMax && !(h.bh.rel > 0); }, 400)");

    /* fresh magazine */
    refill();
    let T = traced(0, 120); const f1 = J("RS.f");
    I({ shoot: true }); L("L.step(24)"); I({ shoot: false }); L("L.step(20)");
    let tr = settled(T), fs = M.fires(tr, f1, f1 + 60);
    check("fresh magazine: a shot held 24 steps is confirmed in the settled record (own last-shot time moved, zone counter up, own shot in flight)", fs.length >= 1, { fs, n: tr && tr.length });

    /* the reload sequence from the review */
    refill();
    T = traced(0, 260);
    I({ shoot: true }); L("L.step(24)"); I({ shoot: false });
    L("L.until(() => g.p.bh.rel > 0, 300)");
    const p0 = live(), fA = J("RS.f");
    L("L.step(35)"); I({ shoot: true }); L("L.step(24)"); I({ shoot: false });
    const p2 = live(), fB = J("RS.f");
    tr = settled(T); fs = M.fires(tr, fA, fB);
    const old = M.oldShot(p0, p2);
    check("reload spanning the old interval: the old measure (lower ammo or more generic projectiles) says no shot; the settled record confirms the shot",
      !old && fs.length >= 1 && p2.ammo >= p0.ammo, { p0, p2, old, fs });

    /* withheld input, enemy shots in flight */
    T = traced(0, 160); const fW = J("RS.f");
    L("L.step(120)");
    tr = settled(T); fs = M.fires(tr, fW, fW + 120);
    const eb = tr ? Math.max(...tr.filter((o) => o.f >= fW && o.f <= fW + 120).map((o) => o.eb)) : 0;
    check("withheld input: no shot is confirmed over 120 steps while enemy shots are in flight (they never count)", fs.length === 0 && eb > 0, { fs, eb });

    /* the other seat (followed run) */
    T = traced(1, 160); const T0 = traced(0, 160); const fR = J("RS.f");
    L("L.until(() => L.read(1, () => { const h = g.ps.find(q => q.seat === 1); return h.ammo === h.ammoMax && !(h.bh.rel > 0); }), 400)");
    const fR2 = J("RS.f");
    L("(L.ctl[1] = { shootHeld: true, shoot: true }, L.step(24), L.ctl[1] = null, L.step(20))");
    tr = settled(T); fs = M.fires(tr, fR2, fR2 + 60);
    const tr0 = settled(T0), fs0 = M.fires(tr0, fR2, fR2 + 60);
    check("reversed seat: a shot held by the other seat is confirmed for that seat in its own run, and none for the first seat in that window", fs.length >= 1 && fs0.length === 0 && tr.every((o) => o.w === 1), { fs, fs0 });

    /* movement */
    L(`(${AID.fight(0, "bullet")}, ${AID.fight(1, "bullet")}, L.reach(L.f2()), L.settle())`);
    L(`L.until(() => ${ready(0)} && ${ready(1)}, 900)`);
    L("L.step(30)");
    const sp0 = J("({ x: g.p.x, z: g.p.z })");
    const d0 = Math.hypot(sp0.x, sp0.z) || 1;
    /* the same straight line for both heroes, with no table or wall within 3.2 (30 steps from rest cover about 2.4) */
    const c0 = J(M.clearDirsJs("g.p", 3.2)), c1 = J(`L.read(1, () => ${M.clearDirsJs("g.ps.find(q => q.seat === 1)", 3.2)})`), dir = M.commonDir(c0, c1);
    check("movement setup: a straight line clear of tables and walls for both heroes", !!dir, { c0: c0.length, c1: c1.length });
    const Ta = traced(0, 100), Tb = traced(1, 100);
    I({ moveX: dir.dx, moveY: dir.dz }); L(`(L.ctl[1] = { mx: ${dir.dx}, mz: ${dir.dz} }, L.step(30), L.ctl[1] = null)`); I({ moveX: 0, moveY: 0 }); L("L.step(20)");
    const ma = M.move(settled(Ta), false, 30), mb = M.move(settled(Tb), false, 30);
    if (process.env.FM_DEBUG) for (const [n, T2] of [["a", Ta], ["b", Tb]]) console.log(n, JSON.stringify(settled(T2).slice(0, 45).map((o) => [o.f, +o.x.toFixed(3), +o.z.toFixed(3), +Math.hypot(o.vx, o.vz).toFixed(2), o.mv, o.src])));
    check("movement: both windows are clear and from rest; their speeds against each hero's own game speed agree within 5 %", ma.ok && mb.ok && ma.clear && mb.clear && ma.rest && mb.rest && Math.abs(ma.ratio - mb.ratio) <= 0.05, { ma, mb });
    /* negative: the other hero's movement is cut by a quarter on every step of the window (a fidelity loss the comparison must catch) */
    const e0 = J(M.clearDirsJs("g.p", 3.2)), e1 = J(`L.read(1, () => ${M.clearDirsJs("g.ps.find(q => q.seat === 1)", 3.2)})`), dir2 = M.commonDir(e0, e1);
    const Td = traced(0, 100), Te = traced(1, 100);
    ev(`(() => { const A = window.__RB.atF; for (let f = ${Te.from}; f <= ${Te.to}; f++) { const prev = A[f]; A[f] = () => { if (prev) prev();
      const h = g.ps.find(q => q.seat === 1 && q !== null); if (h && !(g.p && g.p.seat === 0 && h === g.p)) { h.x -= (h.vx || 0) * STEP * 0.25; h.z -= (h.vz || 0) * STEP * 0.25; } }; } return 1; })()`);
    I({ moveX: dir2.dx, moveY: dir2.dz }); L(`(L.ctl[1] = { mx: ${dir2.dx}, mz: ${dir2.dz} }, L.step(30), L.ctl[1] = null)`); I({ moveX: 0, moveY: 0 }); L("L.step(20)");
    const md = M.move(settled(Td), false, 30), me = M.move(settled(Te), false, 30);
    check("movement negative control: a hero whose movement is cut by a quarter reads as a speed difference over 5 %", md.ok && me.ok && md.clear && Math.abs(md.ratio - me.ratio) > 0.05, { md, me });
    /* negative: pushed into the room's edge (away from the middle, for long enough to reach it) */
    const Tc = traced(0, 260);
    I({ moveX: sp0.x / d0, moveY: sp0.z / d0 }); L("L.step(200)"); I({ moveX: 0, moveY: 0 }); L("L.step(20)");
    const mc = M.move(settled(Tc));
    check("movement negative control: a hero pushed into the room's edge is reported as not a clear window (so it is never compared)", mc.ok && !mc.clear, mc);
    /* Round 4: pinned from the first step. The hero now stands where that walk ended (against the edge or a table); after it settles it
       walks the same heading for 30 steps, twice. Neither window gains ground, neither is clear, and the two are never compared */
    I({ moveX: sp0.x / d0, moveY: sp0.z / d0 }); L("L.step(120)"); I({ moveX: 0, moveY: 0 }); L("L.step(30)");
    const pinWin = () => { const T2 = traced(0, 120); I({ moveX: sp0.x / d0, moveY: sp0.z / d0 }); L("L.step(30)"); I({ moveX: 0, moveY: 0 }); L("L.step(30)"); return M.move(settled(T2), false, 30); };
    const pw1 = pinWin(), pw2 = pinWin(), pm = M.matched(pw1, pw2, { i: pw1.heading });
    check("movement negative control (Round 4, settled record): a hero pinned from the first step reads as not clear, twice (no forward progress, touching), and the pair is refused",
      [pw1, pw2].every((w) => w.ok && w.steps === 30 && !w.clear && w.touch >= 1 && w.stalls >= 25) && !pm.ok, { pw1, pw2, why: pm.why });
    check("no game errors", P.errors.length === 0, P.errors.slice(0, 3).map(String));
    /* the solo control's trace (a solo page, no rollback: the game's own step wrapped): the same 30 steps of stick from rest on a clear line
       read the same speed against the game's speed as the Duel's settled record, and a held shot is confirmed the same way */
    const K = kit(pickBuild()), S = await K.page({});
    try {
      const SJ = (c) => S.J("return " + c), SE = (c) => S.ev(c), st = (n) => SE(`(() => { for (let i = 0; i < ${n}; i++) window.__T.step(); return 1; })()`);
      SE("startGame(1); 1"); for (let i = 0; i < 40 && SJ("g.ui") !== "pick"; i++) st(10);
      SE("choose(0); startArea('bullet', 3); 1");
      for (let i = 0; i < 400 && !SJ("g.scene === 'area' && g.area === 'bullet' && !g.ui && !(g.trans > 0) && !(g.countT > 0) && !g.wgOffer && !!g.p.bh"); i++) st(10);
      SE("(g.p.hp = g.p.maxHp = 9999, 1)");   /* a solo defender the room cannot finish off (the lab's sturdy aid does the same for the Duel) */
      for (let i = 0; i < 400 && !SJ("g.p.ammo === g.p.ammoMax && !(g.p.bh.rel > 0) && Math.hypot(g.p.vx || 0, g.p.vz || 0) < 0.05"); i++) st(5);
      // A table can leave no clear line from spawn. Before tracing, find the nearest
      // open grid point with a full 3.2-unit line, using the same test as at spawn.
      let d = SJ(M.clearDirsJs("g.p", 3.2))[0];
      if (!d) {
        const at = SJ(`(() => {
          const r = TUNE.pR + 0.05, spots = [];
          for (let x = -W + 1; x <= W - 1; x += 0.5) for (let z = -D + 1; z <= D - 1; z += 0.5)
            if (!propAt(x, z, r)) spots.push({ x, z, dist: Math.hypot(x - g.p.x, z - g.p.z) });
          return spots.sort((a, b) => a.dist - b.dist).find(spot => ${M.clearDirsJs("spot", 3.2)}.length) || null;
        })()`);
        if (!at) throw Error("solo control has no open 3.2-unit line");
        console.log("TEST AID: no line at spawn, solo control starts on open floor", at);
        SE(`(g.p.x = ${at.x}, g.p.z = ${at.z}, 1)`);
        d = SJ(M.clearDirsJs("g.p", 3.2))[0];
        if (!d) throw Error("solo heading failed recheck");
      }
      SE(M.soloTraceJs("__fmS"));
      SE(`(Object.assign(window.__T.input, { moveX: ${d.dx}, moveY: ${d.dz} }), 1)`); st(30); SE("(Object.assign(window.__T.input, { moveX: 0, moveY: 0 }), 1)"); st(40);
      const fS = SJ("window.__fmS.length"); SE("(window.__T.input.shoot = true, 1)"); st(24); SE("(window.__T.input.shoot = false, 1)"); st(12);
      const str = JSON.parse(SE(M.soloStopJs("__fmS"))), sm = M.move(str, false, 30), sf = M.fires(str, fS - 1, fS + 36), su = M.unasked(str, false);
      check("solo control: 30 steps of stick from rest on a clear line read the same speed against the game's speed as the Duel's settled record (within 2 %)", sm.ok && sm.rest && sm.clear && Math.abs(sm.ratio - ma.ratio) <= 0.02, { solo: sm, duel: ma });
      check("solo control: a held shot is confirmed and nothing fires without the shot held", sf.length >= 1 && su.length === 0 && !su.unknown.length, { sf: sf.slice(0, 2), su, unknown: su.unknown });
      /* Round 4, the retest's wall case in a real solo Barrage Halls room: the hero on open floor near the right wall walks into it and
         settles, then walks heading 4 (+x) into the wall for 30 steps and releases for 30, twice. 30 inputs, 0.500 s, no displacement:
         neither window is clear and the two are never compared (the Round 3 reader returned clear and matched) */
      /* the right wall first (the retest's case), then the left and the far wall: a strip of open floor 2.5 deep up to the wall */
      const wl = SJ(`(() => { const r = TUNE.pR + 0.05;
        for (const [i, ax, sg] of [[4, 'x', 1], [12, 'x', -1], [0, 'z', 1]]) { const lim = ax === 'x' ? D : W;
          for (let u = 0; u < lim - 1; u += 0.5) for (const su of [1, -1]) { const c = su * u; let ok = true;
            for (let v = (ax === 'x' ? W : D) - 2.5; v <= (ax === 'x' ? W : D) - r; v += 0.1) { const x = ax === 'x' ? sg * v : c, z = ax === 'x' ? c : sg * v; if (propAt(x, z, r)) ok = false; }
            if (ok) return { i, x: ax === 'x' ? sg * (W - 1.5) : c, z: ax === 'x' ? c : sg * (D - 1.5), mx: ax === 'x' ? sg : 0, mz: ax === 'x' ? 0 : sg }; } }
        return null; })()`);
      if (!wl) check("solo wall control: a strip of open floor up to a wall", false, null);
      else {
        console.log("TEST AID: solo wall control puts the hero on open floor 1.5 from a wall, heading " + wl.i, JSON.stringify(wl));
        SE(`(g.p.x = ${wl.x}, g.p.z = ${wl.z}, g.p.vx = g.p.vz = 0, 1)`);
        const push = `(Object.assign(window.__T.input, { moveX: ${wl.mx}, moveY: ${wl.mz} }), 1)`;
        SE(push); st(40); SE("(Object.assign(window.__T.input, { moveX: 0, moveY: 0 }), 1)"); st(30);
        const wallWin = (k) => { SE(M.soloTraceJs("__fmW" + k)); SE(push); st(30); SE("(Object.assign(window.__T.input, { moveX: 0, moveY: 0 }), 1)"); st(30);
          return M.move(JSON.parse(SE(M.soloStopJs("__fmW" + k))), false, 30); };
        /* a window the room disturbs (a hit freezes the solo clock: elapsed time differs) is refused for that reason and taken again;
           every attempt is kept */
        const wins = [], tries = [];
        for (let k = 1; k <= 6 && wins.length < 2; k++) { const w = wallWin(k); tries.push(w.ok ? { ok: true, dist: w.dist } : { ok: false, why: w.why }); if (w.ok) wins.push(w); }
        const [ww1, ww2] = wins, wm = ww2 ? M.matched(ww1, ww2, { i: wl.i }) : null;
        check("solo wall control (Round 4): two windows walking into a wall (30 inputs, 0.500 s, no ground gained along the stick) are not clear and are never compared",
          !!ww2 && [ww1, ww2].every((w) => w.ok && w.steps === 30 && w.secs === 0.5 && w.fwd < 0.001 && w.stalls === 30 && !w.clear && w.touch >= 1 && w.blocked.some((x) => /no forward movement/.test(x))) && !wm.ok, { wl, ww1, ww2, why: wm && wm.why, tries });
        if (tries.some((t) => !t.ok)) console.log("solo wall control: attempts", JSON.stringify(tries));
      }
      /* found by the Duel run (Duel 2 under lab lag): the two screens' out-of-step check compared the Barrage core's hit jolt, which each
         screen eases as it draws (so a run drawn on one screen and only simulated on the other read as out of step) */
      const hh = SJ(`(() => { enterArea('bullet', 0); g.trans = 0; const c = bh_coreSetup(); c.hitK = 0; const h0 = window.__RB.hash(true); c.hitK = 0.37; const h1 = window.__RB.hash(true); c.hp -= 1; const h2 = window.__RB.hash(true); return { h0, h1, h2 }; })()`);
      check("out-of-step check: the Barrage core's hit jolt (eased by each screen as it draws) is not compared; a real change (its health) still is", hh.h0 === hh.h1 && hh.h1 !== hh.h2, hh);
      check("solo control: no game errors", S.errors.length === 0, S.errors.slice(0, 3).map(String));
    } finally { S.close(); }
  } catch (e) { check("could not run: " + String(e && e.stack || e).slice(0, 400), false); }
  finally { P.close(); }
  const pass = checks.filter(Boolean).length;
  console.log((pass === checks.length ? "ALL PASS " : "FAILED ") + pass + "/" + checks.length);
  process.exit(pass === checks.length ? 0 : 1);
})();
