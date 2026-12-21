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
   Run: NODE_PATH=<jsdom, three@0.128.0> [BUILD=<index.html>] node tests/fire-measure.cjs [build] */
"use strict";
const { lab, AID } = require("./lab-kit.cjs");
const M = require("./rt/fire-measure.cjs");
const { kit, pickBuild } = require("./save-kit.cjs");
const checks = [];
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 1600))); };
(async () => {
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
      const sd = SJ(M.clearDirsJs("g.p", 3.2)), d = sd[0];
      SE(M.soloTraceJs("__fmS"));
      SE(`(Object.assign(window.__T.input, { moveX: ${d.dx}, moveY: ${d.dz} }), 1)`); st(30); SE("(Object.assign(window.__T.input, { moveX: 0, moveY: 0 }), 1)"); st(40);
      const fS = SJ("window.__fmS.length"); SE("(window.__T.input.shoot = true, 1)"); st(24); SE("(window.__T.input.shoot = false, 1)"); st(12);
      const str = JSON.parse(SE(M.soloStopJs("__fmS"))), sm = M.move(str, false, 30), sf = M.fires(str, fS - 1, fS + 36), su = M.unasked(str, false);
      check("solo control: 30 steps of stick from rest on a clear line read the same speed against the game's speed as the Duel's settled record (within 2 %)", sm.ok && sm.rest && sm.clear && Math.abs(sm.ratio - ma.ratio) <= 0.02, { solo: sm, duel: ma });
      check("solo control: a held shot is confirmed and nothing fires without the shot held", sf.length >= 1 && su.length === 0, { sf: sf.slice(0, 2), su });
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
