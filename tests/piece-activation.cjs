/* Audit 2 recovery round, additional requirement 5: the 32 build pieces that showed no measurable effect in tests/rival-effects.cjs (its
   fixed sequence of two swings, a stomp and two shots never reaches what they react to). Each gets an activation scenario that does reach
   it: the condition, the stacking counter, the kill, the movement, the defensive or the zone-specific trigger, through the game's own
   functions (strike and vsHit for hits, kill for takedowns, updateStatus for burn and shock over time, updateEchoes, dashCross, swingHit,
   tickDash, updatePlayer, gainMast, bossSpoils), once with the piece and once without, in a real PvPvE match lab (one shared run, every
   hero hostile to every other). Where the piece can reach a rival hero (a hit's damage, a status, a mark, a dash, an echo), the same
   scenario runs on a rival hero standing where the foe stood, and the piece must do the same there. Where it cannot (a boss, a guard bar,
   a kill: a rival hero is knocked out, never killed, and is no boss and has no guard), the rival's result must be unchanged and the
   reason is printed. Ground Wire's scenario is tests/recovery-combat.cjs (Y4). Balance is not judged here.
   Run: NODE_PATH=<jsdom, three@0.128.0> node tests/piece-activation.cjs [index.html] [--only=id,id] */
"use strict";
const path = require("path");
const fileArg = process.argv.slice(2).find((a) => !a.startsWith("--"));
process.env.BUILD = process.env.BUILD || fileArg || path.join(__dirname, "..", "index.html");
const only = (process.argv.find((a) => a.startsWith("--only=")) || "").slice(7).split(",").filter(Boolean);
const { lab } = require("./lab-kit.cjs");
(async () => {
  const T = await lab("pvpve", 3, {});
  T.L("L.clearUi()");
  T.L(`L.reach(L.at(0, () => { g.ui = null; enterArea('vault', 0); g.countT = 0; }))`);
  T.L("L.step(30)");
  T.L(`L.reach(L.at(0, () => { const an = spawnEnemy('grub', 0, -8, 0); an.spawnT = 0; an.hp = an.maxHp = 1e9; an.cd = 99; an.spd = 0; an.noShove = true; g.enemies = [an]; g.hazards = []; window.__an = an; }))`);
  T.L("L.step(5)");
  T.L(`L.reach(L.at(0, () => { window.__S0 = window.__RS.T.save(); }))`);
  T.ev(`window.__PA = (() => {
    const ST = ['burn', 'shock', 'slowT', 'chilled', 'stag', 'frozen', 'markT', 'pins', 'linger'];
    const clean = (q) => { for (const k of HERO_ST) delete q[k]; for (const k of ST) { if (Array.isArray(q[k])) q[k] = []; else delete q[k]; } q.slow = 0; q.iframe = 0; q.dashI = 0; q.tvStun = 0; q.kvx = 0; q.kvz = 0; q.vx = 0; q.vz = 0; q.dashT = 0; };
    const kitOff = () => { g.bl = {}; g.charms = [null, null, null, null, null]; g.fams = []; g.insp = null; g.insps = []; g.masts = []; g.chain = 0; g.adren = 0; g.soak = 0; g.syn = {}; g.frzN = 0; g.piggyN = 0; g.midasN = 0; };
    const heroes = () => [0, 1, 2].map(s => g.ps.find(q => q.seat === s));
    const KIND = {};   // piece id -> 'c' charm, 'p' power, 'm' mastery
    for (const P of POWERS) KIND[P.id] = 'p'; for (const C of CAMPAIGN_CHARMS) KIND[C.id] = 'c'; for (const M of MASTERIES) KIND[M.id] = 'm';
    const give = (id) => { const k = KIND[id]; if (k === 'c') g.charms[0] = id; else if (k === 'p') { g.bl[id] = 1; const P = POWERS.find(x => x.id === id); if (P && P.fam) g.fams = [P.fam]; } else if (k === 'm') g.masts = [id]; };
    const foeAt = (x, z, hp) => { const e = spawnEnemy('grub', x, z, 0); e.spawnT = 0; e.hp = e.maxHp = hp || 5000; e.cd = 99; e.spd = 0; e.noShove = true; clean(e); if (!g.enemies.includes(e)) g.enemies.push(e); return e; };
    let S = null;
    /* one scenario's setting: hero 0 (a) carries the piece when on; the target t is a foe or rival hero 1 at (0, 1) */
    function setup(id, on, kind) {
      window.__RS.T.load(window.__S0);
      const [a, h1, h2] = heroes();
      for (const q of [a, h1, h2]) { clean(q); q.hp = q.maxHp = 5000; q.down = false; q.dead = false; q.mwOut = 0; withP(q, kitOff); }
      g.enemies = g.enemies.filter(e => e === window.__an); g.echoes = []; g.hazards = []; g.fires = []; g.winT = 0;
      a.x = 0; a.z = 0; a.face = 0; h2.x = 7; h2.z = -7;
      let t; if (kind === 'hero') { t = h1; t.x = 0; t.z = 1.0; } else { h1.x = -7; h1.z = -7; t = foeAt(0, 1.0); }
      if (on) withP(a, () => give(id));
      S = { a, h1, h2, t, R0: R, P0: PR, C0: critChance }; R = () => 0.5; PR = () => 0.5;
      return S;
    }
    function done() { R = S.R0; PR = S.P0; critChance = S.C0; }
    /* a sword swing (or another source) from a at t, through the rival hit path for a hero */
    const hit = (t, src, base, fin, o) => { const a = S.a; t.iframe = 0; t.dashI = 0; if (t.seat >= 0 && g.ps.includes(t)) vsHit(a, t, src === 'shot', base, 0, 0.6, !!fin, src, o || {}); else withP(a, () => strike(t, src, base, 0, 0.6, 0, Object.assign({ fin: !!fin }, o || {}))); };
    const dmgOf = (t, fn) => { const h0 = t.hp; fn(); return Math.round((h0 - Math.max(0, t.hp)) * 10) / 10; };
    const killFoes = (n, pre) => { const a = S.a; for (let i = 0; i < n; i++) { const f = foeAt(3 + i * 0.1, 3, 1); withP(a, () => { if (pre) pre(f); strike(f, 'slash', 50, 0, 0.6, 0, {}); }); } };
    /* the scenarios: (on, kind) -> a number; the checks below say what the piece must change */
    const SC = {
      hot: (k) => { PR = () => TUNE.baseCrit + 0.1; return dmgOf(S.t, () => hit(S.t, 'slash', TUNE.base[0])); },   // the crit roll (PR) misses a plain swing's chance, not Hot Streak's
      step: (k) => { const a = S.a; a.dashId = (a.dashId | 0) + 1; withP(a, () => dashCross(S.t)); return dmgOf(S.t, () => hit(S.t, 'slash', TUNE.base[0])); },
      dodge: () => { const a = S.a; withP(a, () => tickDash(0.016)); a.dashCharges = a.dashMax; return a.dashMax * 10 + a.dashCharges; },
      crow: (k, v) => { const t = S.t; if (k === 'foe') { if (v === 'boss') t.boss = true; else { t.guard = t.guardMax = 30; } } return dmgOf(t, () => hit(t, 'slash', TUNE.base[0])); },
      piggy: () => { const g0 = g.gold; killFoes(3); return g.gold - g0; },
      giant: (k) => { if (k === 'foe') S.t.boss = true; return dmgOf(S.t, () => hit(S.t, 'slash', TUNE.base[0])); },
      clover: () => withP(S.a, () => cloverGold()),
      kiln: (k) => { const a = S.a; killFoes(15, (f) => addStatus(f, 'ember')); const t = S.t; withP(a, () => addStatus(t, 'ember')); t.burnTick = 0.0001; return dmgOf(t, () => updateStatus(t, 0.016)); },
      chamber: (k) => { const a = S.a; withP(a, () => { g.insp = 'flow'; }); PR = () => 0.0001; const n0 = g.echoes.length; hit(S.t, 'slash', TUNE.base[0]); return g.echoes.length - n0; },
      deepwater: (k) => { const a = S.a; withP(a, () => { g.soak = 10; g.bl.riptide = 3; g.insp = 'flow'; }); return Math.round(withP(a, () => multiChance(S.t)) * 100); },
      cutthroat: (k) => { const a = S.a; killFoes(5, (f) => applyMark(f, 1)); withP(a, () => applyMark(S.t, 1)); return dmgOf(S.t, () => hit(S.t, 'slash', TUNE.base[0])); },
      feedback: (k) => { const a = S.a, t = S.t; withP(a, () => addStatus(t, 'volt')); t.shockT = 0.01; t.shockTick = 5; return dmgOf(t, () => updateStatus(t, 0.016)); },
      battery: (k) => { const a = S.a, t = S.t; withP(a, () => addStatus(t, 'volt')); let d = 0; for (let i = 0; i < 26; i++) { t.shockT = 9; t.shockTick = 0.0001; const h0 = t.hp; updateStatus(t, 0.016); if (i === 25) d = h0 - t.hp; t.hp = 5000; } return Math.round(d * 10) / 10; },
      ashbrand: (k) => { const a = S.a, t = S.t; withP(a, () => { addStatus(t, 'ember'); addStatus(t, 'ember'); addStatus(t, 'ember'); }); return t.markT > 0 ? 1 : 0; },
      pall: (k) => { const a = S.a, t = S.t, f = foeAt(0.6, 1.4, 1); withP(a, () => { applyMark(f, 1); strike(f, 'slash', 50, 0, 0.6, 0, {}); }); return t.burn | 0; },
      coldread: (k) => { const a = S.a, t = S.t; withP(a, () => chillFoe(t, { rank: 1, secs: 3 })); a.dashId = (a.dashId | 0) + 1; withP(a, () => dashCross(t)); return t.markT > 0 ? 1 : 0; },
      rebound: (k) => { const a = S.a, t = S.t, f = foeAt(0.8, 1.6, 1); withP(a, () => applyMark(t, 1)); f.dead = true; f.hp = 0; g.echoes.push({ e: f, t: 0.0001, base: TUNE.base[0], by: a }); return dmgOf(t, () => { t.iframe = 0; t.dashI = 0; updateEchoes(0.016); }); },
      slayer: (k) => { if (k === 'foe') S.t.boss = true; return dmgOf(S.t, () => hit(S.t, 'slash', TUNE.base[0])); },
      crusher: (k) => { if (k === 'foe') S.t.guard = S.t.guardMax = 30; return dmgOf(S.t, () => hit(S.t, 'slash', TUNE.base[0])); },
      momentum: () => { const a = S.a; withP(a, () => tickDash(0.016)); a.dashCharges = 0; killFoes(1); return a.dashCharges; },
      clean: (k) => { const a = S.a, t = S.t; withP(a, () => { g.bl.exec = 1; g.bl.step = 1; applyMark(t, 1); }); a.cleanReady = true; critChance = () => 0; return dmgOf(t, () => hit(t, 'slash', TUNE.base[0])); },   // Execute: a finisher on a marked target is a sure crit
      boots: (k) => { const a = S.a, t = S.t; withP(a, () => { g.bl.exec = 1; g.bl.step = 1; applyMark(t, 1); }); critChance = () => 0; return dmgOf(t, () => { t.iframe = 0; if (t.seat >= 0) vsHit(a, t, false, TUNE.stompBase, 0, 0.6, hasMast2(a, 'boots'), 'stomp', {}); else withP(a, () => strike(t, 'stomp', TUNE.stompBase, 0, 0.6, 0.3, { fin: hasMast('boots') })); }); },
      devotion: (k) => { const a = S.a; const I = INSPS.find(x => x.fam === 'ember'); withP(a, () => { g.insp = I.id; for (const P of POWERS.filter(p => p.fam === 'ember' && !p.req && !p.rule && !p.evo).slice(0, 3)) g.bl[P.id] = 1; }); return dmgOf(S.t, () => hit(S.t, 'slash', TUNE.base[0])); },
      thirst: () => { const a = S.a; a.hp = 100; killFoes(1); return a.hp - 100; },
      midas: () => { const g0 = g.gold; killFoes(2); return g.gold - g0; },
      frenzy: (k) => { killFoes(5); return dmgOf(S.t, () => hit(S.t, 'slash', TUNE.base[0])); },
      quickdraw: () => { const a = S.a; withP(a, () => tickDash(0.016)); a.dashCharges = 0; a.dashCd = TUNE.dashCd * withP(a, () => dashCdMul()); let n = 0; while (a.dashCharges < 1 && n < 600) { withP(a, () => tickDash(1 / 60)); n++; } return n; },
      arc: (k) => { const a = S.a, t = S.t; const ang = TUNE.arcHalf * 1.15, r = 1.2; t.x = Math.sin(ang) * r; t.z = Math.cos(ang) * r; a.face = 0; a.swingDir = 1; a.combo = 1; return dmgOf(t, () => { t.iframe = 0; withP(a, () => swingHit()); }); },
      scholar: () => { const a = S.a, d0 = a.dice | 0; withP(a, () => { if (g.masts.length) { const m = g.masts[0]; g.masts = []; gainMast(m); } bossSpoils(); }); return (a.dice | 0) - d0; },
      stout: () => { const a = S.a; a.hp = 100; a.maxHp = 100; withP(a, () => { if (g.masts.length) { const m = g.masts[0]; g.masts = []; gainMast(m); } }); return a.maxHp * 1000 + a.hp; },
      fleet: () => { const a = S.a; a.x = 0; a.z = -3; a.vx = 0; a.vz = 0; const C = { mx: 1, mz: 0, mag: 1, ax: 0, az: 0, aim: false, attack: false, dash: false, shoot: false }; const x0 = a.x; for (let i = 0; i < 20; i++) withP(a, () => { updatePlayer(1 / 60, C); a.x += a.vx / 60; a.z += a.vz / 60; }); return Math.round((a.x - x0) * 1000) / 1000; },
    };
    function hasMast2(a, id) { return withP(a, () => hasMast(id)); }
    function run(id, on, kind, v) {
      let out = null, err = null;
      try { setup(id, on, kind); out = SC[id](kind, v); } catch (e) { err = String(e && e.message || e).slice(0, 200); }
      try { done(); } catch (e) { /* restored below */ }
      g.enemies = g.enemies.filter(e => e === window.__an);
      return { out, err };
    }
    return { run, ids: Object.keys(SC) };
  })()`);
  const r = (id, on, kind, v) => { T.L(`L.reach(L.at(0, () => { window.__pa = window.__PA.run(${JSON.stringify(id)}, ${on}, ${JSON.stringify(kind)}, ${JSON.stringify(v || null)}); }))`); return T.J(`L.read(0, () => window.__pa)`); };
  const pair = (id, kind, v) => ({ on: r(id, true, kind, v), off: r(id, false, kind, v) });
  const checks = [];
  const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 900))); };
  const more = (x, f) => x.on.out !== null && x.off.out !== null && x.on.out > x.off.out * (f || 1) + 0.5 && !x.on.err && !x.off.err;
  const same = (x) => x.on.out === x.off.out && !x.on.err && !x.off.err;
  /* what each piece must do: on a foe, and on a rival hero (or stay the same there, with the reason) */
  const SPEC = {
    hot: { both: (x) => more(x), what: "a swing crits at a chance a plain swing misses" },
    step: { both: (x) => more(x), what: "a target dashed through takes more from the next hit (Shadow Step's mark)" },
    dodge: { self: (x) => x.on.out === 22 && x.off.out === 11, what: "two dash charges instead of one" },
    crow: { foe: (x) => more(x, 1.3), vfoe: "boss", hero: "a rival hero has no guard bar and is no boss", what: "+60% against a guarded foe and against a boss" },
    piggy: { self: (x) => x.on.out - x.off.out === 1, what: "+1 gold for 3 kills" },
    giant: { foe: (x) => more(x, 1.2), hero: "a rival hero is no boss", what: "+30% against a boss" },
    clover: { self: (x) => x.on.out === 3 && x.off.out === 0, what: "+3 gold for a cleared room" },
    kiln: { both: (x) => x.on.out - x.off.out >= 0.9, what: "after 15 burning foes finished, each burn tick deals 1 more" },
    chamber: { both: (x) => x.on.out > x.off.out, what: "after a multi-hit, one more strike (an echo) on a roll" },
    deepwater: { both: (x) => x.on.out === 85 && x.off.out === 60, what: "the multi-hit chance caps at 85% instead of 60%" },
    cutthroat: { both: (x) => more(x), what: "after 5 marked foes finished, more damage to a marked target" },
    feedback: { both: (x) => more(x), what: "when shock runs out, one more tick at double damage" },
    battery: { both: (x) => x.on.out - x.off.out >= 0.9, what: "after 25 shock ticks, each shock tick deals 1 more" },
    ashbrand: { both: (x) => x.on.out === 1 && x.off.out === 0, what: "a target reaching 3 burn stacks is marked" },
    pall: { both: (x) => x.on.out >= 2 && x.off.out === 0, what: "killing a marked foe burns targets within 2.5 m (2 stacks)" },
    coldread: { both: (x) => x.on.out === 1 && x.off.out === 0, what: "a dash through a chilled target marks it" },
    rebound: { both: (x) => more(x), what: "an echo whose target died jumps to the nearest marked target" },
    slayer: { foe: (x) => more(x, 1.1), hero: "a rival hero is no boss", what: "+20% against a boss" },
    crusher: { foe: (x) => more(x, 1.3), hero: "a rival hero has no guard bar", what: "+50% against a guarded foe" },
    momentum: { self: (x) => x.on.out === 1 && x.off.out === 0, what: "a kill gives back a dash charge" },
    clean: { both: (x) => more(x), what: "the first hit after a dash is a finisher (Execute: a sure crit on a marked target)" },
    boots: { both: (x) => more(x), what: "a stomp is a finisher (Execute: a sure crit on a marked target)" },
    devotion: { both: (x) => more(x), what: "+5% damage for each power held from the Inspiration's family" },
    thirst: { self: (x) => x.on.out - x.off.out === 2, what: "heal 2 HP on a kill" },
    midas: { self: (x) => x.on.out - x.off.out === 1, what: "+1 gold for 2 kills" },
    frenzy: { both: (x) => more(x), what: "+3% damage for each kill in the room" },
    quickdraw: { self: (x) => x.on.out < x.off.out * 0.8 && x.on.out > 0, what: "the dash comes back 30% faster (frames to recharge)" },
    arc: { both: (x) => x.on.out > 0.5 && x.off.out === 0, what: "a target just outside a plain swing's arc is hit" },
    scholar: { self: (x) => x.on.out === 3 && x.off.out === 0, what: "2 dice at once and 1 more after a boss" },
    stout: { self: (x) => x.on.out === 140140 && x.off.out === 100100, what: "+40 max HP and heal 40" },
    fleet: { self: (x) => x.on.out > x.off.out * 1.08, what: "moves about 12% farther in the same time" },
  };
  const ids = Object.keys(SPEC).filter((id) => !only.length || only.includes(id));
  const table = [];
  for (const id of ids) {
    const S = SPEC[id];
    if (S.self) { const x = pair(id, "foe"); check(id + ": " + S.what, S.self(x), x); table.push([id, "self", x.off.out, x.on.out]); continue; }
    const f = pair(id, "foe", S.vfoe ? null : null);
    let okF;
    if (S.both) okF = S.both(f); else okF = S.foe(f);
    if (id === "crow") { const b = pair(id, "foe", "boss"); okF = okF && more(b, 1.3); table.push([id, "boss", b.off.out, b.on.out]); }
    check(id + " on a foe: " + S.what, okF, f);
    table.push([id, "foe", f.off.out, f.on.out]);
    const h = pair(id, "hero");
    if (S.both) check(id + " on a rival hero: " + S.what, S.both(h), h);
    else check(id + " on a rival hero: unchanged (" + S.hero + ")", same(h), h);
    table.push([id, "hero", h.off.out, h.on.out]);
  }
  console.log("piece | target | without | with");
  for (const t of table) console.log(t.join(" | "));
  const pe = T.P.errors.slice(0, 3);
  check("no page errors", !pe.length, pe);
  T.P.close();
  const ok = checks.every(Boolean);
  console.log((ok ? "ALL PASS " : "FAILED ") + checks.filter(Boolean).length + "/" + checks.length + " (Ground Wire: tests/recovery-combat.cjs)");
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
