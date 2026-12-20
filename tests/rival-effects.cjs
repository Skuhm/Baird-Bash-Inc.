/* Audit 2 01.11 (follow-up, 24a696c: "a piece could contribute nothing and still pass" the damage sweep): what each build piece actually
   does to a rival hero, compared piece by piece with what the same piece does to an ordinary foe. In a real PvPvE match lab (one shared
   run, every hero hostile to every other), hero 0 carries one piece (a power, Duo, campaign Charm, Inspiration or Mastery) and hits:
   two sword swings (the second a finisher on a third hit), a stomp and two shots, on a clean target and again on a target that already
   carries a burn, a shock, a chill and a mark (the synergy payoffs), with chance effects forced on in one pass and off in another. The
   same is done with no piece (the baseline). What changes against the baseline is the piece's effect: damage to the target at once and
   over the next second, damage to a second hostile standing beside it (area payoffs), knockback, each status the target is left with,
   and the attacker's own health, gold, Chain, Adrenaline and Soak. Every effect a piece has on the foe must also appear on the rival hero.
   Defensive pieces are checked the other way round: the piece on the defender, hit once by a foe's melee and ranged attack and once by a
   rival hero's sword and shot; a change to the damage taken (and any harm to the attacker) must go the same way for both.
   Ally safety and fault-free running are tests/rival-sweep.cjs. Balance is not judged here.
   Run: NODE_PATH=<folder with jsdom and three@0.128.0> node tests/rival-effects.cjs [--only=id,id] */
"use strict";
const { lab } = require("./lab-kit.cjs");
const only = (process.argv.find((a) => a.startsWith("--only=")) || "").slice(7).split(",").filter(Boolean);
(async () => {
  const T = await lab("pvpve", 3, {});
  T.L("L.clearUi()");
  /* a real fight scene (the Trap Vault's first room, which sends no waves), its own foes replaced by one far away that cannot die or act,
     so the room never clears and foes and heroes tick their statuses in the same game loop */
  T.L(`L.reach(L.at(0, () => { g.ui = null; enterArea('vault', 0); g.countT = 0; }))`);
  T.L("L.step(30)");
  T.L(`L.reach(L.at(0, () => { const an = spawnEnemy('grub', 0, -8, 0); an.spawnT = 0; an.hp = an.maxHp = 1e9; an.cd = 99; an.spd = 0; an.noShove = true; g.enemies = [an]; g.hazards = []; window.__an = an; }))`);
  /* every measured sequence starts from this one saved state of the whole game (the rollback engine's own save), so no effect, projectile,
     counter or random draw of one sequence carries into the next */
  T.L("L.step(5)");
  T.L(`L.reach(L.at(0, () => { window.__S0 = window.__RS.T.save(); }))`);
  const list = T.J(`(() => { const out = []; for (const P of POWERS) out.push(['p', P.id, P.fam || null, P.req || null]); for (const D of DUOS) out.push(['d', D.id, D.pair, null]);
    for (const C of CAMPAIGN_CHARMS) out.push(['c', C.id, null, null]); for (const I of INSPS) out.push(['i', I.id, null, null]); for (const M of MASTERIES) out.push(['m', M.id, null, null]); return out; })()`)
    .filter((x) => !only.length || only.includes(x[1]));
  /* the page side: one measured sequence, run inside the shared run at one step */
  T.ev(`window.__FX = (() => {
    const ST = ['burn', 'shock', 'slowT', 'chilled', 'stag', 'frozen', 'markT', 'pins', 'linger'];
    const sts = (q) => ST.filter(k => Array.isArray(q[k]) ? q[k].length > 0 : q[k] > 0);
    const clean = (q) => { for (const k of HERO_ST) delete q[k]; for (const k of ST) { if (Array.isArray(q[k])) q[k] = []; else delete q[k]; } q.slow = 0; q.iframe = 0; q.dashI = 0; q.tvStun = 0; q.kvx = 0; q.kvz = 0; q.vx = 0; q.vz = 0; };
    const kitOff = () => { g.bl = {}; g.charms = [null, null, null, null, null]; g.fams = []; g.insp = null; g.insps = []; g.masts = []; g.chain = 0; g.adren = 0; g.soak = 0; g.syn = {}; g.sparkN = 0; g.twN = 0; };
    const kit = (k) => {
      kitOff(); if (!k) return;
      const [kind, id, fam, req] = k;
      if (kind === 'p') { g.bl[id] = 1; if (req) for (const r of [].concat(req)) if (typeof r === 'string' && POWERS.find(x => x.id === r)) g.bl[r] = 1; g.fams = fam ? [fam] : []; }
      else if (kind === 'd') { const fs = String(fam).split('-'); g.fams = fs.slice(); for (const f of fs) { const P = POWERS.find(x => x.fam === f && !x.req && !x.rule && !x.evo); if (P) g.bl[P.id] = 1; } g.bl[id] = 1; }
      else if (kind === 'c') g.charms[0] = id;
      else if (kind === 'i') g.insp = id;
      else if (kind === 'm') g.masts = [id];
    };
    const heroes = () => [0, 1, 2].map(s => g.ps.find(q => q.seat === s));
    /* off: offense (the piece on the attacker); def: defense (the piece on the defender) */
    /* sc: prime (the target already burning, shocked, chilled and marked), charged (the attacker at a quarter of their health, just
       dashed, a Chain of 10, 500 gold, Adrenaline and Soak at 3, Charge and Clean Kill ready, the first swing taken standing still, every
       hit a crit, a rush on, the target under half health, then one echo of the sword), kill (the first hit takes the target down) */
    function offense(k, kind, sc, pr) {
      window.__RS.T.load(window.__S0);
      const [a, h1, h2] = heroes();
      for (const q of [a, h1, h2]) { clean(q); q.hp = q.maxHp = 5000; q.down = false; q.dead = false; q.mwOut = 0; }
      a.hp = sc.charged ? 1250 : 5000; a.x = 0; a.z = 0; withP(a, () => kit(k)); for (const q of [h1, h2]) withP(q, () => kit(null));
      const prime = !!sc.prime;
      g.enemies = g.enemies.filter(e => e === window.__an); g.echoes = []; g.hazards = []; g.winT = 0;
      let t, b;
      if (kind === 'hero') { t = h1; b = h2; t.x = 0; t.z = 1.0; b.x = 0.9; b.z = 1.4; }
      else { h1.x = -7; h1.z = -7; h2.x = 7; h2.z = -7; t = spawnEnemy('grub', 0, 1.0, 0); b = spawnEnemy('grub', 0.9, 1.4, 0);
        for (const e of [t, b]) { e.spawnT = 0; e.hp = e.maxHp = 5000; e.cd = 99; e.spd = 0; e.noShove = true; clean(e); if (!g.enemies.includes(e)) g.enemies.push(e); } }
      /* the game's own random draws, fixed for the sequence (the page code runs inside the game, so these are the game's functions) */
      const R0 = R, P0 = PR, C0 = critChance; R = () => 0.5; PR = () => pr;
      if (sc.charged) { critChance = () => 1; t.hp = 2000; a.lastDash = g.t - 0.1; a.dashT = 0.12; a.dashDx = 0; a.dashDz = 1; a.dashId = (a.dashId | 0) + 1; a.landX = 0; a.landZ = 1.9; a.flameT = 0; a.capF = 1; a.cleanReady = true; withP(a, () => { g.chain = 10; g.gold = 500; g.rushT = 1; g.clean = 10; g.adren = 3; g.soak = 3; }); }
      if (sc.kill) t.hp = 1;
      if (sc.combo) t.hp = 1200;   // under 30% of its health
      const gold0 = g.gold;
      let err = null;
      try {
        if (prime) withP(a, () => { addStatus(t, 'ember'); addStatus(t, 'volt'); chillFoe(t, { rank: 1, secs: 3 }); applyMark(t, 1); });
        if (sc.combo) withP(a, () => { addStatus(t, 'ember'); addStatus(t, 'ember'); });   // three burn stacks
        const hp0 = t.hp, by0 = b.hp;
        const hit = (shot, base, fin, src, o) => { t.iframe = 0; t.dashI = 0; if (kind === 'hero') vsHit(a, t, shot, base, 0, 0.6, fin, src, o); else withP(a, () => strike(t, src, base, 0, 0.6, 0, Object.assign({ fin }, o || {}))); };
        if (!sc.charged) withP(a, () => { g.chain = 0; });
        hit(false, TUNE.base[0], false, 'slash', sc.charged ? { still: true } : {}); hit(false, TUNE.base[2], true, 'slash', { third: true }); hit(false, TUNE.base[0], false, 'stomp', {});
        hit(true, TUNE.base[0], false, 'shot', {}); hit(true, TUNE.base[0], false, 'shot', {});
        if (sc.combo) for (let i = 0; i < 6; i++) { hit(false, TUNE.base[0], false, 'slash', {}); hit(true, TUNE.base[0], false, 'shot', {}); }   // every third shot, every fifth swing
        if (sc.charged) { g.echoes.push({ e: t, t: 0.05, base: TUNE.base[0], by: a }); t.iframe = 0; t.dashI = 0; }   // the dash's landing stomp may land: a hero's hit protection from the last shot is not what is measured
        window.__fx0 = { len: ['burnT', 'shockT', 'markT', 'slowT'].map(k => Math.round((t[k] || 0) * 100) / 100), stk: [t.burn | 0, t.shock | 0], d0: hp0 - Math.max(0, t.hp), b0: by0 - Math.max(0, b.hp), kb: Math.hypot(t.kvx || 0, t.kvz || 0), st0: sts(t), hpA: a.hp, gold: g.gold - gold0, chain: withP(a, () => g.chain), adren: withP(a, () => g.adren), soak: withP(a, () => g.soak) };
      } catch (e) { err = String(e && e.message || e).slice(0, 160); }
      R = R0; PR = P0; critChance = C0;
      window.__fxT = { t, b, a, kind, err, hpT: Math.max(0, t.hp), hpB: Math.max(0, b.hp), downT: !!(t.dead || t.down) };
    }
    function after() {
      const X = window.__fxT, t = X.t, b = X.b;
      const out = Object.assign({}, window.__fx0 || {}, { err: X.err, d1: X.hpT - Math.max(0, t.hp), b1: X.hpB - Math.max(0, b.hp), st1: sts(t), hpA1: X.a ? X.a.hp : null });
      if (X.kind === 'foe') { for (const e of [t, b]) { e.dead = true; e.hp = 0; } g.enemies = g.enemies.filter(e => e === window.__an); }
      return out;
    }
    /* defense: hero 1 carries the piece and is hit by a foe (melee, then ranged) or by hero 0 (sword, then shot); hero 0 and the foe carry nothing */
    function defense(k, by, ds) {
      window.__RS.T.load(window.__S0);
      const [a, d] = heroes();
      for (const q of [a, d]) { clean(q); q.hp = q.maxHp = 5000; q.down = false; q.dead = false; q.mwOut = 0; }
      if (ds === 'lethal') d.hp = 12;
      d.x = 0; d.z = 1.2; a.x = 0; a.z = 0; withP(d, () => kit(k)); withP(a, () => kit(null));
      g.enemies = g.enemies.filter(e => e === window.__an); g.echoes = []; g.hazards = []; g.winT = 0;
      const R0 = R, P0 = PR; R = () => 0.5; PR = () => (ds === 'lucky' ? 0.0001 : 0.5);
      const e = spawnEnemy('grub', 0, 0, 0); e.spawnT = 0; e.hp = e.maxHp = 5000; e.cd = 99; e.spd = 0; if (!g.enemies.includes(e)) g.enemies.push(e);
      if (by === 'hero') { e.x = 7; e.z = 7; } else { a.x = -7; a.z = -7; }
      let err = null; const hp0 = d.hp, aHp = by === 'hero' ? a.hp : e.hp;
      try {
        if (by === 'hero') { d.iframe = 0; vsHit(a, d, false, 10, 0, 0.5, false, 'slash', {}); d.iframe = 0; d.dashI = 0; vsHit(a, d, true, 10, 0, 0.5, false, 'shot', {}); }
        else { d.iframe = 0; hurtPlayer(10, e.x, e.z, false, d); d.iframe = 0; d.dashI = 0; hurtPlayer(10, e.x, e.z, true, d); }
      } catch (x) { err = String(x && x.message || x).slice(0, 160); }
      R = R0; PR = P0;
      const out = { err, taken: hp0 - d.hp, back: aHp - (by === 'hero' ? a.hp : e.hp), st: sts(by === 'hero' ? a : e), down: !!(d.dead || d.down || d.hp <= 0) };
      e.dead = true; e.hp = 0; g.enemies = g.enemies.filter(x => x === window.__an);
      return out;
    }
    return { offense, after, defense, kitOff };
  })()`);
  const run = (k, kind, sc, pr) => {
    T.L(`L.reach(L.at(0, () => window.__FX.offense(${JSON.stringify(k)}, ${JSON.stringify(kind)}, ${JSON.stringify(sc)}, ${pr})))`);
    T.L("L.step(40)");
    return T.J(`L.read(0, () => window.__FX.after())`);
  };
  const DS = ['plain', 'lucky', 'lethal'];
  const def1 = (k, by, ds) => { T.L(`L.reach(L.at(0, () => { window.__def = window.__FX.defense(${JSON.stringify(k)}, ${JSON.stringify(by)}, ${JSON.stringify(ds)}); }))`); return T.J(`L.read(0, () => window.__def)`); };
  const def = (k, by) => DS.map((ds) => def1(k, by, ds));
  /* effects of one condition against its baseline, over the scenarios (clean, primed) and the two chance passes */
  const SC = [];
  for (const sc of [{}, { prime: 1 }, { prime: 1, charged: 1 }, { kill: 1 }, { prime: 1, combo: 1 }]) for (const pr of [0.0001, 0.9999]) SC.push([sc, pr]);
  let base = {}, dbase = {};
  const baseline = () => { base = {}; for (const kind of ["foe", "hero"]) base[kind] = SC.map(([pr, p]) => run(null, kind, pr, p)); dbase = { foe: def(null, "foe"), hero: def(null, "hero") }; };
  baseline();
  const base0 = JSON.stringify(base), dbase0 = JSON.stringify(dbase);
  let drift = 0;
  const fx = (kind, rs) => {
    const e = new Set(), ek = new Set(); let err = null;
    rs.forEach((r, i) => {
      const b0 = base[kind][i], e0 = new Set(e), K = !!SC[i][0].kill;
      if (r.err) err = r.err;
      if (r.d0 - b0.d0 > 0.5) e.add("damage"); if (r.d0 - b0.d0 < -0.5) e.add("less damage");
      if (r.d1 - b0.d1 > 0.5) e.add("damage over time");
      if (r.b0 + r.b1 - b0.b0 - b0.b1 > 0.5) e.add("area damage");
      if (r.kb - b0.kb > 0.05) e.add("knockback");
      ['burn', 'shock', 'mark', 'chill'].forEach((nm, j) => { if (r.len && b0.len && Math.abs(r.len[j] - b0.len[j]) > 0.05) e.add(nm + " length"); });
      ['burn', 'shock'].forEach((nm, j) => { if (r.stk && b0.stk && r.stk[j] !== b0.stk[j]) e.add(nm + " stacks"); });
      for (const s of r.st0.concat(r.st1)) if (b0.st0.indexOf(s) < 0 && b0.st1.indexOf(s) < 0) e.add("status " + s);
      if (Math.abs(r.hpA - b0.hpA) > 0.5) e.add(r.hpA > b0.hpA ? "attacker heals" : "attacker hurt");
      if (r.hpA1 !== null && b0.hpA1 !== null && Math.abs((r.hpA1 - r.hpA) - (b0.hpA1 - b0.hpA)) > 0.5) e.add((r.hpA1 - r.hpA) > (b0.hpA1 - b0.hpA) ? "attacker heals later" : "attacker hurt later");
      if (r.gold !== b0.gold) e.add("gold");
      for (const c of ["chain", "adren", "soak"]) if (Math.abs((r[c] || 0) - (b0[c] || 0)) > 0.01) e.add(c);
      if (K) for (const x of e) if (!e0.has(x)) { e.delete(x); ek.add(x); }   // what only a takedown brings is kept apart (below)
    });
    for (const x of e) ek.delete(x);
    return { e, ek, err, rs, dmg: rs.reduce((s, r, i) => s + (r.d0 + r.d1 - base[kind][i].d0 - base[kind][i].d1), 0) };
  };
  const rows = [], gaps = [], errs = [];
  for (const k of list) {
    const kind = k[0], id = k[1];
    baseline(); if (JSON.stringify(base) !== base0 || JSON.stringify(dbase) !== dbase0) { drift++; if (process.env.DRIFT) console.log("DRIFT " + id + " " + JSON.stringify({ base, dbase }).slice(0, 1500) + "\nFIRST " + (base0 + dbase0).slice(0, 1500)); }   // the fixture repeats exactly, or it is counted
    let foe, hero;
    try { foe = fx("foe", SC.map(([pr, p]) => run(k, "foe", pr, p))); hero = fx("hero", SC.map(([pr, p]) => run(k, "hero", pr, p))); }
    catch (e) { errs.push([kind, id, "lab: " + String(e && e.message || e).slice(0, 160)]); continue; }
    if (foe.err || hero.err) errs.push([kind, id, foe.err || hero.err]);
    const missing = [...foe.e].filter((x) => !hero.e.has(x) && !hero.ek.has(x) && x !== "less damage");
    /* a takedown: a foe dies (kill), a rival hero is knocked out, which is not a kill in the game; what a piece does only on a kill is listed */
    const killOnly = [...foe.ek].filter((x) => !hero.e.has(x) && !hero.ek.has(x));
    if (process.env.DETAIL && only.includes(id)) for (const kd of ["foe", "hero"]) SC.forEach(([sc, pr], i) => { const r = (kd === "foe" ? foe : hero).rs[i], b0 = base[kd][i];
      console.log("DETAIL " + id + " " + kd + " " + JSON.stringify(sc) + " " + pr + " piece " + JSON.stringify({ d0: r.d0, d1: r.d1, b0: r.b0, b1: r.b1, hpA: r.hpA, hpA1: r.hpA1, adren: r.adren, st: r.st0.concat(r.st1) }) + " base " + JSON.stringify({ d0: b0.d0, d1: b0.d1, b0: b0.b0, b1: b0.b1, hpA: b0.hpA, hpA1: b0.hpA1, adren: b0.adren })); });
    /* defense: the piece on the defender */
    const DF = def(k, "foe"), DH = def(k, "hero"), defGap = [];
    let dF = 0, dH = 0, bF = 0, bH = 0;
    DS.forEach((ds, i) => {
      const df = DF[i], dh = DH[i], f0 = dbase.foe[i], h0 = dbase.hero[i];
      const a1 = df.taken - f0.taken, a2 = dh.taken - h0.taken, c1 = df.back - f0.back, c2 = dh.back - h0.back;
      if (Math.abs(a1) > Math.abs(dF)) dF = a1; if (Math.abs(a2) > Math.abs(dH)) dH = a2; bF = Math.max(bF, c1); bH = Math.max(bH, c2);
      if (Math.abs(a1) > 0.5 && !(Math.sign(a2) === Math.sign(a1) && Math.abs(a2) > 0.5)) defGap.push(ds + ": damage taken changes against a foe (" + a1.toFixed(1) + ") but not the same way against a rival (" + a2.toFixed(1) + ")");
      if (c1 > 0.5 && !(c2 > 0.5)) defGap.push(ds + ": hurts a foe that hits them (" + c1.toFixed(1) + ") but not a rival (" + c2.toFixed(1) + ")");
      for (const st of df.st) if (f0.st.indexOf(st) < 0 && dh.st.indexOf(st) < 0) defGap.push(ds + ": leaves a foe that hits them with " + st + " but not a rival");
      if (f0.down !== df.down && h0.down === dh.down) defGap.push(ds + ": changes whether a foe's hit takes them down but not a rival's");
      if (df.err || dh.err) errs.push([kind, id, "defense " + ds + ": " + (df.err || dh.err)]);
    });
    const row = { kind, id, foe: [...foe.e].sort(), hero: [...hero.e].sort(), missing, killOnly, foeKill: [...foe.ek].sort(), heroKill: [...hero.ek].sort(), def: { foe: +dF.toFixed(1), hero: +dH.toFixed(1), backFoe: +bF.toFixed(1), backHero: +bH.toFixed(1) }, defGap,
      ratio: foe.dmg > 1 ? +(hero.dmg / foe.dmg).toFixed(2) : null };
    rows.push(row);
    if (missing.length || defGap.length) gaps.push(row);
  }
  const fs = require("fs"), path = require("path");
  const out = process.env.OUT || path.join(require("os").tmpdir(), "rival-effects.json");
  fs.writeFileSync(out, JSON.stringify({ rows, gaps, errs, base, dbase }, null, 1));
  const none = rows.filter((r) => !r.foe.length && !r.hero.length && !r.foeKill.length && !r.heroKill.length && !r.def.foe && !r.def.hero);
  console.log("baselines that differed from the first (fixture drift): " + drift + " of " + rows.length);
  console.log("pieces: " + rows.length + "; with an effect on a foe: " + rows.filter((r) => r.foe.length).length + "; on a rival hero: " + rows.filter((r) => r.hero.length).length +
    "; defensive changes: " + rows.filter((r) => Math.abs(r.def.foe) > 0.5 || Math.abs(r.def.hero) > 0.5).length + "; no measured effect in this fixture: " + none.length + " (" + none.map((r) => r.id).join(", ") + ")");
  const ko = rows.filter((r) => r.killOnly.length);
  console.log("on a foe's kill but not on a rival's knockout (a knockout is not a kill in the game): " + ko.map((r) => r.id + " (" + r.killOnly.join(", ") + ")").join("; "));
  for (const g of gaps) console.log("GAP " + g.kind + " " + g.id + ": " + (g.missing.length ? "on a foe but not a rival: " + g.missing.join(", ") + "; " : "") + g.defGap.join("; "));
  for (const e of errs) console.log("ERROR " + e.join(" "));
  const pe = T.P.errors.slice(0, 3);
  if (pe.length) console.log("page errors: " + JSON.stringify(pe).slice(0, 600));
  console.log("details: " + out);
  T.P.close();
  const ok = !gaps.length && !errs.length && !pe.length;
  console.log(ok ? "ALL OK (" + rows.length + " pieces, every effect on a foe also on a rival hero)" : gaps.length + " GAPS, " + errs.length + " ERRORS");
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
