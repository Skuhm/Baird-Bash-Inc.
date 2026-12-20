/* Audit 2 01.11 (follow-up): the build effects that reach a target through a path other than a direct hit, checked against a rival hero
   the same way as against an ordinary foe. tests/rival-effects.cjs hits the target directly (sword, stomp, shot) and passes on 24a696c too,
   so it cannot show these; each probe below runs the game's own path in a real PvPvE match lab (one shared run, every hero hostile to every
   other), once with the piece and once without, on a foe and on a rival hero standing in the same place:
     fire       Fire Trail's flames left on the ground burn whoever stands in them (they burned foes only)
     step       a dash through the target with Shadow Step marks it for the dash (dash crossings looked at foes only)
     bdash      a dash through the target with Blade Dash counts as a sword hit
     undertow   the wave when a dash ends
     boots      the landing stomp with Heavy Boots is a finisher (shown with Execute: a finisher on a marked target is a sure crit)
     still      the landing stomp takes Still Water after two seconds without attacking
     contag     Contagion: a burning foe killed beside the target passes its burn on
     deathmark  Death Mark: a marked foe's mark jumps to the nearest target when it dies
     grudge     Grudge: one held mark at a time, so marking another target clears the first
   An effect that a piece has on the foe must also be there on the rival hero. Run: NODE_PATH=<jsdom, three@0.128.0> node tests/rival-paths.cjs [index.html] */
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
  T.ev(`window.__RP = (() => {
    const ST = ['burn', 'shock', 'slowT', 'chilled', 'stag', 'frozen', 'markT', 'pins', 'linger'];
    const clean = (q) => { for (const k of HERO_ST) delete q[k]; for (const k of ST) { if (Array.isArray(q[k])) q[k] = []; else delete q[k]; } q.slow = 0; q.iframe = 0; q.dashI = 0; q.tvStun = 0; q.kvx = 0; q.kvz = 0; q.vx = 0; q.vz = 0; q.dashT = 0; };
    const kitOff = () => { g.bl = {}; g.charms = [null, null, null, null, null]; g.fams = []; g.insp = null; g.insps = []; g.masts = []; g.chain = 0; g.adren = 0; g.soak = 0; g.syn = {}; };
    const heroes = () => [0, 1, 2].map(s => g.ps.find(q => q.seat === s));
    const foe = (x, z) => { const e = spawnEnemy('grub', x, z, 0); e.spawnT = 0; e.hp = e.maxHp = 5000; e.cd = 99; e.spd = 0; e.noShove = true; clean(e); if (!g.enemies.includes(e)) g.enemies.push(e); return e; };
    const dash = (a, secs) => { a.dashT = secs; a.dashDx = 0; a.dashDz = 1; a.dashId = (a.dashId | 0) + 1; a.lastDash = g.t; };
    let X = null;
    /* kind: 'foe' or 'hero' (the target); on: with the piece */
    function start(probe, kind, on) {
      window.__RS.T.load(window.__S0);
      const [a, h1, h2] = heroes();
      for (const q of [a, h1, h2]) { clean(q); q.hp = q.maxHp = 5000; q.down = false; q.dead = false; q.mwOut = 0; withP(q, kitOff); }
      g.enemies = g.enemies.filter(e => e === window.__an); g.echoes = []; g.hazards = []; g.fires = []; g.winT = 0;
      a.x = 0; a.z = 0; let t;
      if (kind === 'hero') { t = h1; t.x = 0; t.z = 0.6; h2.x = 7; h2.z = 7; } else { h1.x = -7; h1.z = -7; h2.x = 7; h2.z = -7; t = foe(0, 0.6); }
      const R0 = R, P0 = PR; R = () => 0.5; PR = () => 0.5;
      let err = null; const o = { t, a };
      try {
        if (probe === 'fire') withP(a, () => { if (on) { g.bl.trail = 3; g.fams = ['ember']; } addFire(t.x, t.z); });
        else if (probe === 'step') { withP(a, () => { if (on) { g.bl.step = 1; g.fams = ['shade']; } }); t.z = 0.45; dash(a, 0.15); }
        else if (probe === 'bdash') { withP(a, () => { if (on) g.bl.bdash = 1; }); t.z = 0.45; dash(a, 0.15); }
        else if (probe === 'undertow') { withP(a, () => { if (on) { g.bl.undertow = 3; g.fams = ['tide']; } }); t.z = 1.2; dash(a, 0.02); }
        else if (probe === 'boots') { withP(a, () => { g.bl.exec = 1; g.bl.step = 1; applyMark(t, 1); if (on) g.masts = ['boots']; }); t.z = 0.7; dash(a, 0.02); a.lastAtk = g.t; }   // a finisher on a marked target is a sure crit with Execute
        else if (probe === 'still') { withP(a, () => { g.bl.still = on ? 3 : 0; if (on) g.fams = ['tide']; }); t.z = 0.7; dash(a, 0.02); a.lastAtk = g.t - 5; }
        else if (probe === 'contag' || probe === 'deathmark') {
          const f = foe(0.8, 0.6); o.f = f;
          withP(a, () => {
            if (probe === 'contag') { if (on) g.bl.contag = 1; addStatus(f, 'ember'); }
            else { g.bl.step = 1; if (on) g.bl.deathmark = 1; applyMark(f, 1); }
            f.hp = 1; strike(f, 'slash', 50, 0, 0.6, 0, {});
          });
        }
        else if (probe === 'grudge') { const f = foe(3, 3); o.f = f; withP(a, () => { if (on) g.charms[0] = 'grudge'; applyMark(t, 1); applyMark(f, 1); }); }
      } catch (e) { err = String(e && e.message || e).slice(0, 160); }
      R = R0; PR = P0;
      o.hp0 = t.hp; o.err = err; X = o;
    }
    function read() {
      const o = X, t = o.t;
      return { err: o.err, dmg: Math.round((o.hp0 - Math.max(0, t.hp)) * 10) / 10, step: typeof dashHas === 'function' ? dashHas(t, 'stepId', o.a) : t.stepId !== undefined && t.stepId === o.a.dashId,   /* recovery Y5: the mark is per attacker */ burn: (t.burn | 0), markT: Math.round((t.markT || 0) * 100) / 100, fDead: o.f ? !!o.f.dead : null };
    }
    return { start, read };
  })()`);
  const run = (probe, kind, on, frames) => {
    T.L(`L.reach(L.at(0, () => window.__RP.start(${JSON.stringify(probe)}, ${JSON.stringify(kind)}, ${on})))`);
    T.L("L.step(" + frames + ")");
    return T.J(`L.read(0, () => window.__RP.read())`);
  };
  /* what counts as the piece's effect, per probe, from (with, without) */
  const EFFECT = {
    fire: (w, wo) => w.dmg - wo.dmg > 0.5,
    step: (w, wo) => w.step && !wo.step,
    bdash: (w, wo) => w.dmg - wo.dmg > 0.5,
    undertow: (w, wo) => w.dmg - wo.dmg > 0.5,
    boots: (w, wo) => w.dmg - wo.dmg > 0.5,
    still: (w, wo) => w.dmg - wo.dmg > 0.5,
    contag: (w, wo) => w.burn > 0 && wo.burn === 0,
    deathmark: (w, wo) => w.markT > 0 && wo.markT === 0,
    grudge: (w, wo) => w.markT === 0 && wo.markT > 0,
  };
  const FRAMES = { fire: 50, step: 6, bdash: 6, undertow: 4, boots: 4, still: 4, contag: 3, deathmark: 3, grudge: 2 };
  const results = [];
  let ok = true;
  for (const probe of Object.keys(EFFECT)) {
    const r = {};
    for (const kind of ["foe", "hero"]) r[kind] = { with: run(probe, kind, true, FRAMES[probe]), without: run(probe, kind, false, FRAMES[probe]) };
    const onFoe = EFFECT[probe](r.foe.with, r.foe.without), onHero = EFFECT[probe](r.hero.with, r.hero.without);
    const errs = [r.foe.with, r.foe.without, r.hero.with, r.hero.without].map((x) => x.err).filter(Boolean);
    const pass = onFoe && onHero && !errs.length;
    if (!pass) ok = false;
    results.push({ probe, onFoe, onHero });
    console.log((pass ? "PASS " : "FAIL ") + probe + ": on a foe " + (onFoe ? "yes" : "NO") + ", on a rival hero " + (onHero ? "yes" : "NO") + (pass ? "" : " " + JSON.stringify(r)));
  }
  const errs = T.errors ? T.errors() : [];
  if (errs && errs.length) { ok = false; console.log("FAIL page errors " + JSON.stringify(errs.slice(0, 3))); }
  console.log((ok ? "ALL OK " : "FAILED ") + results.filter((x) => x.onFoe && x.onHero).length + "/" + results.length + " paths reach a rival hero as they reach a foe");
  T.close && T.close();
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
