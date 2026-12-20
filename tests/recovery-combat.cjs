/* Audit 2 recovery round (BBI-Audit-2-Recovery.md at 75b19cd), findings Y4 and Y5, as permanent regression checks in a real PvPvE match lab
   (one shared run, every hero hostile to every other; the game's own code paths, deterministic rolls):
     Y4 Ground Wire takes the dashing hero's own shock off a rival hero it dashes through, as it does off a foe, and never another hero's
        shock; the stacks it took strike a rival hero standing where the dash lands (dashBegin used to note the shock on foes only).
     Y5 what one dash does to one target happens once per dash OF THAT ATTACKER: two heroes whose dash counters are equal both cut, burn or
        touch the same foe (the mark used to be one number on the foe, so the second hero did nothing). Each attacker still hits a target
        once per dash however many frames the dash overlaps it. Checked on every path that keeps such a mark: the top-down dash (Blade
        Dash), the Barrage Hall roll (bh_rollStep), the side-view dash (updateSidePlayer), the platform zone's dash contact (platDashFx),
        Fire Trail's flames (each hero's fire burns on its own beat), and the Crucible's barrel kick.
   Run: NODE_PATH=<jsdom, three@0.128.0> node tests/recovery-combat.cjs [index.html] */
"use strict";
const path = require("path");
process.env.BUILD = process.env.BUILD || process.argv[2] || path.join(__dirname, "..", "index.html");
const { lab } = require("./lab-kit.cjs");
(async () => {
  const T = await lab("pvpve", 3, {});
  T.L("L.clearUi()");
  T.L(`L.reach(L.at(0, () => { g.ui = null; enterArea('vault', 0); g.countT = 0; }))`);
  T.L("L.step(30)");
  T.L(`L.reach(L.at(0, () => { const an = spawnEnemy('grub', 0, -8, 0); an.spawnT = 0; an.hp = an.maxHp = 1e9; an.cd = 99; an.spd = 0; an.noShove = true; g.enemies = [an]; g.hazards = []; window.__an = an; }))`);
  T.L("L.step(5)");
  T.L(`L.reach(L.at(0, () => { window.__S0 = window.__RS.T.save(); }))`);
  T.ev(`window.__RC = (() => {
    const ST = ['burn', 'shock', 'slowT', 'chilled', 'stag', 'frozen', 'markT', 'pins', 'linger'];
    const clean = (q) => { for (const k of HERO_ST) delete q[k]; for (const k of ST) { if (Array.isArray(q[k])) q[k] = []; else delete q[k]; } q.slow = 0; q.iframe = 0; q.dashI = 0; q.tvStun = 0; q.kvx = 0; q.kvz = 0; q.vx = 0; q.vz = 0; q.dashT = 0; };
    const kitOff = () => { g.bl = {}; g.charms = [null, null, null, null, null]; g.fams = []; g.insp = null; g.insps = []; g.masts = []; g.chain = 0; g.adren = 0; g.soak = 0; g.syn = {}; };
    const heroes = () => [0, 1, 2].map(s => g.ps.find(q => q.seat === s));
    const foe = (x, z) => { const e = spawnEnemy('grub', x, z, 0); e.spawnT = 0; e.hp = e.maxHp = 5000; e.cd = 99; e.spd = 0; e.noShove = true; clean(e); if (!g.enemies.includes(e)) g.enemies.push(e); return e; };
    const hpOf = (q) => Math.round(q.hp * 10) / 10;
    let X = null;
    function reset() {
      window.__RS.T.load(window.__S0);
      const [a, h1, h2] = heroes();
      for (const q of [a, h1, h2]) { clean(q); q.hp = q.maxHp = 5000; q.down = false; q.dead = false; q.mwOut = 0; withP(q, kitOff); }
      g.enemies = g.enemies.filter(e => e === window.__an); g.echoes = []; g.hazards = []; g.fires = []; g.winT = 0;
      a.x = 0; a.z = 0; h1.x = -7; h1.z = -7; h2.x = 7; h2.z = -7;
      return [a, h1, h2];
    }
    const fix = (fn) => { const R0 = R, P0 = PR; R = () => 0.5; PR = () => 0.5; try { return fn(); } finally { R = R0; PR = P0; } };
    /* the rolls stay fixed through the steps a probe plays (no crits by chance), and go back when it is read */
    const hold = () => { if (!window.__R0) { window.__R0 = R; window.__P0 = PR; } R = () => 0.5; PR = () => 0.5; };
    const free = () => { if (window.__R0) { R = window.__R0; PR = window.__P0; window.__R0 = null; } };
    /* Y4: probe gw. v: 'foe' (the dasher's shock on a foe), 'hero' (its shock on a rival hero), 'other' (another hero's shock on a rival),
       'land' (a foe carries the shock, a rival hero stands where the dash lands) */
    function gw(v, on) {
      const [a, h1, h2] = reset(); let t, land = null, err = null;
      try {
        fix(() => {
          withP(a, () => { if (on) g.charms[0] = 'groundwire'; });
          const L = TUNE.dashSpeed * 0.3;   // where the dash lands (out of reach of the crossed target, so the discharge never touches it)
          a.x = -3; a.z = 0;   // a dash along x from here crosses the target and lands about L further on, in open floor
          if (v === 'foe' || v === 'land') t = foe(-2.55, 0); else { t = h1; t.x = -2.55; t.z = 0; }
          if (v === 'land') { land = h1; land.x = -3 + L; land.z = 0; } else { h2.x = 7; h2.z = 7; }
          t.shock = 3; t.shockT = 9; t.shockTick = 9; t.shockOwner = v === 'other' ? h2 : a;
          a.dashT = 0.3; a.dashDx = 1; a.dashDz = 0; a.dashId = (a.dashId | 0) + 1; a.lastDash = g.t;
          withP(a, () => dashBegin());
        });
      } catch (e) { err = String(e && e.message || e).slice(0, 160); }
      X = { t, land, landHp: land ? land.hp : 0, err }; hold();
    }
    function gwRead() { free(); const o = X; return { err: o.err, shock: o.t ? o.t.shock | 0 : -1, landDmg: o.land ? Math.round((o.landHp - o.land.hp) * 10) / 10 : 0 }; }
    /* Y5, top-down Blade Dash: n attackers (1 or 2) with equal dash counters through one foe */
    function bdash(n) {
      const [a, h1, h2] = reset(); let err = null; const t = foe(-2.55, 0); t.noStomp = true;   // no landing stomp: only the cut counts
      try {
        fix(() => {
          const att = n === 2 ? [a, h2] : [a];
          /* both dash along x past the foe (each within reach of it, out of reach of each other) and land in open floor */
          a.x = -3; a.z = -0.7; if (n === 2) { h2.x = -3; h2.z = 0.7; }
          for (const q of att) { withP(q, () => { g.bl.bdash = 1; }); q.dashT = 0.3; q.dashDx = 1; q.dashDz = 0; q.dashId = 7; q.lastDash = g.t; }
        });
      } catch (e) { err = String(e && e.message || e).slice(0, 160); }
      X = { t, hp0: t.hp, err }; hold();
    }
    function dmgRead() { free(); const o = X; return { err: o.err, dmg: Math.round((o.hp0 - o.t.hp) * 10) / 10 }; }
    /* Y5, the audit's own sequence: a rival hero as the target, its damage protection cleared before each attempt; seat s dashes (dash count
       id) through it with Blade Dash */
    function bdHero(s, id, first) {
      const hs = first ? reset() : heroes(), [a, t, h2] = hs, q = s === 0 ? a : h2; let err = null;
      try {
        fix(() => {
          if (first) { withP(a, () => { g.bl.bdash = 1; }); withP(h2, () => { g.bl.bdash = 1; }); }
          for (const x of hs) { x.dashT = 0; x.vx = 0; x.vz = 0; }
          t.x = -2.55; t.z = 0; t.iframe = 0; t.dashI = 0; t.hitT = 0; t.mpIg = false; t.hp = 5000; t.vx = 0; t.vz = 0;
          a.x = s === 0 ? -3 : 7; a.z = s === 0 ? 0 : 7; h2.x = s === 2 ? -3 : -7; h2.z = s === 2 ? 0 : 7;
          q.dashT = 0.3; q.dashDx = 1; q.dashDz = 0; q.dashId = id; q.lastDash = g.t;
        });
      } catch (e) { err = String(e && e.message || e).slice(0, 160); }
      X = { t, hp0: 5000, err }; hold();
    }
    /* Y5, the Barrage Hall roll and the platform dash contact, called directly for n attackers with equal dash counters, twice each (two
       frames of one dash over the same foe) */
    function direct(kind, n) {
      const [a, h1, h2] = reset(); let err = null; const t = foe(0, 0.3); const hp0 = t.hp;
      try {
        fix(() => {
          const att = n === 2 ? [a, h2] : [a];
          for (const q of att) {
            q.x = 0; q.z = 0; q.y = t.y || 0; q.dashId = 9; q.dashDx = 0; q.dashDz = 1; q.dashT = 0.3; q.dashI = 0;
            withP(q, () => {
              if (kind === 'roll') { g.bl.bdash = 1; q.bh = q.bh || { slide: null, rec: 0 }; bh_rollStep(q, 1 / 60); bh_rollStep(q, 1 / 60); }
              else { g.bl.trail = 3; g.fams = ['ember']; platDashFx(q); platDashFx(q); }
            });
          }
        });
      } catch (e) { err = String(e && e.message || e).slice(0, 160); }
      return { err, dmg: Math.round((hp0 - t.hp) * 10) / 10 };
    }
    /* Y5, the side-view dash (the shaft): n attackers with equal dash counters overlapping one foe for two frames each */
    function side(n) {
      const [a, h1, h2] = reset(); let err = null; const t = foe(0, 0); const keep = g.view; let hp0 = t.hp;
      try {
        fix(() => {
          g.view = 'side';
          const att = n === 2 ? [a, h2] : [a];
          t.y = 0; t.side = true; hp0 = t.hp;
          const C = { mx: 0, mz: 0, my: 0, mag: 0, attack: false, dash: false, jump: false, shoot: false, down: false, up: false, ax: 0, az: 0, aim: false };
          for (const q of att) {
            q.x = 0; q.y = 0; q.vy = 0; q.dashId = 11; q.dashDx = 1; q.dashT = 0.3; q.dive = false; q.grounded = true; q.dashI = 0;
            withP(q, () => { g.bl.bdash = 1; updateSidePlayer(1 / 60, C); q.x = 0; q.y = 0; updateSidePlayer(1 / 60, C); });
          }
        });
      } catch (e) { err = String(e && e.message || e).slice(0, 160); }
      g.view = keep;
      return { err, dmg: Math.round((hp0 - t.hp) * 10) / 10 };
    }
    /* Y5, Fire Trail: one fire (n 1) or two heroes' fires (n 2) on the same foe */
    function fire(n) {
      const [a, h1, h2] = reset(); let err = null; const t = foe(0, 0);
      try {
        fix(() => {
          const att = n === 2 ? [a, h2] : [a];
          for (const q of att) withP(q, () => { g.bl.trail = 3; g.fams = ['ember']; addFire(t.x, t.z); });
        });
      } catch (e) { err = String(e && e.message || e).slice(0, 160); }
      X = { t, hp0: t.hp, err }; hold();
    }
    return { gw, gwRead, bdash, bdHero, dmgRead, direct, side, fire };
  })()`);
  const checks = [], errsX = [];
  const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 1200))); };
  const step = (code, frames) => { T.L(`L.reach(L.at(0, () => window.__RC.${code}))`); T.L("L.step(" + frames + ")"); };
  const now = (code) => T.J(`L.read(0, () => window.__RC.${code})`);

  /* ---------- Y4 ---------- */
  const gw = {};
  for (const v of ["foe", "hero", "other", "land"]) for (const on of [true, false]) { step(`gw(${JSON.stringify(v)}, ${on})`, 26); gw[v + (on ? "" : "0")] = now("gwRead()"); }
  check("Y4 Ground Wire takes the dasher's own shock off a foe it dashes through (control)", gw.foe.shock === 0 && gw.foe0.shock > 0, { w: gw.foe, wo: gw.foe0 });
  check("Y4 Ground Wire takes the dasher's own shock off a rival hero it dashes through, as off a foe", gw.hero.shock === 0 && gw.hero0.shock > 0, { w: gw.hero, wo: gw.hero0 });
  check("Y4 Ground Wire never takes another hero's shock off a rival (ownership)", gw.other.shock > 0 && gw.other.shock === gw.other0.shock, { w: gw.other, wo: gw.other0 });
  check("Y4 the shock Ground Wire took strikes a rival hero standing where the dash lands (discharge: 6 Volt per stack taken, on top of the landing itself)", gw.land.landDmg - gw.land0.landDmg > 9 && gw.land.shock === 0, { w: gw.land, wo: gw.land0 });

  /* ---------- Y5 ---------- */
  step("bdash(1)", 12); const b1 = now("dmgRead()");
  step("bdash(2)", 12); const b2 = now("dmgRead()");
  check("Y5 top-down Blade Dash: one attacker cuts a foe once in one dash", b1.dmg > 0.5 && !b1.err, b1);
  check("Y5 top-down Blade Dash: a second attacker with the same dash count also cuts the foe (twice the damage, once each)", b2.dmg > 1.5 * b1.dmg && b2.dmg < 2.5 * b1.dmg && !b2.err, { b1, b2 });
  /* the audit's sequence on a rival hero: seat 0 dash 1, seat 2 dash 1, seat 2 dash 2 (protection cleared before each) */
  step("bdHero(0, 1, true)", 12); const hA = now("dmgRead()");
  step("bdHero(2, 1, false)", 12); const hB = now("dmgRead()");
  step("bdHero(2, 2, false)", 12); const hC = now("dmgRead()");
  check("Y5 the audit's sequence on a rival hero: seat 0's dash 1 cuts, seat 2's dash 1 cuts too (it did nothing), seat 2's dash 2 cuts",
    hA.dmg > 0.5 && hB.dmg > 0.5 && hC.dmg > 0.5 && Math.abs(hB.dmg - hA.dmg) < 0.5 && !hA.err && !hB.err && !hC.err, { hA, hB, hC });
  const r1 = now("direct('roll', 1)"), r2 = now("direct('roll', 2)");
  check("Y5 Barrage Hall roll: one attacker over two frames cuts once; a second attacker with the same dash count cuts too", r1.dmg > 0.5 && r2.dmg > 1.5 * r1.dmg && r2.dmg < 2.5 * r1.dmg && !r1.err && !r2.err, { r1, r2 });
  const p1 = now("direct('plat', 1)"), p2 = now("direct('plat', 2)");
  check("Y5 platform zone dash contact: one attacker's Fire Trail touches once over two frames; a second attacker with the same dash count touches too", p1.dmg > 0.5 && p2.dmg > 1.5 * p1.dmg && p2.dmg < 2.5 * p1.dmg && !p1.err && !p2.err, { p1, p2 });
  const s1 = now("side(1)"), s2 = now("side(2)");
  check("Y5 side-view dash: one attacker's Blade Dash cuts once over two frames; a second attacker with the same dash count cuts too", s1.dmg > 0.5 && s2.dmg > 1.5 * s1.dmg && s2.dmg < 2.5 * s1.dmg && !s1.err && !s2.err, { s1, s2 });
  step("fire(1)", 40); const f1 = now("dmgRead()");
  step("fire(2)", 40); const f2 = now("dmgRead()");
  check("Y5 Fire Trail: a second hero's fire on the same foe burns on its own beat (it adds its own ticks to the first hero's)", f1.dmg > 0.5 && f2.dmg - f1.dmg > 2 && !f1.err && !f2.err, { f1, f2 });

  /* the Crucible's barrels: a dash kicks a barrel once per dash; it was one number on the barrel, so a second hero with the same dash count
     could not kick it (found by this round's audit of every per-target dash mark). A solo page with a second hero beside the first */
  {
    const { makePage } = require("./net-lab.cjs");
    const P = await makePage(process.env.BUILD, "barrel", {});
    const kb = JSON.parse(P.ev(`JSON.stringify((() => { startGame(1); while (g.ui === 'pick') choose(0); enterArea('crucible', 0); g.countT = 0; g.roomDone = false; g.ui = null; g.trans = 0;
      const A = g.p, B = newPlayer(); if (g.ps.indexOf(A) < 0) g.ps.push(A); g.ps.push(B);
      g.props = g.props.filter(q => !(q.data && (q.data.cr === 'barrel' || q.data.cr === 'oilbarrel')));
      const bar = addProp('barrel', 3, 0, { r: 0.4 }); bar.data = Object.assign(bar.data || {}, { cr: 'barrel' });
      const C = { mx: 0, mz: 0, attack: false, shoot: false, dash: false };
      const kick = (h) => { h.x = 2.5; h.z = 0; h.dashT = 0.15; h.dashDx = 1; h.dashDz = 0; h.dashId = 7; const d = bar.data; d.rvx = 0; d.rvz = 0; withP(h, () => AREAS.crucible.player(h, STEP, C)); bar.x = 3; bar.z = 0; return Math.abs(d.rvx) > 0; };
      return { a1: kick(A), a2: kick(A), b1: kick(B) }; })())`));
    if (P.errors.length) errsX.push(...P.errors.slice(0, 2));
    P.close();
    check("Y5 audit, Crucible barrels: a hero's dash kicks a barrel once per dash, and a second hero with the same dash count kicks it too", kb.a1 && !kb.a2 && kb.b1, kb);
  }

  const errs = (T.errors ? T.errors() : []).concat(errsX);
  check("no page errors", !(errs && errs.length), errs && errs.slice(0, 3));
  const ok = checks.every(Boolean);
  console.log((ok ? "ALL PASS " : "FAILED ") + checks.filter(Boolean).length + "/" + checks.length);
  T.close && T.close();
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
