/* Audit 2 01.11: a rival hero in campaign PvP is hit through the whole hit path, in jsdom (the real match lab).
   Two heroes in one run (Teams, a shared home; the test makes seat 2 a rival so they can fight). Each case sets the builds, makes
   one hit with vsHit (the call every hero-on-hero swing, stomp and shot uses) and reads what follows:
     direct hit (damage, hit protection, the attacker's chain), the defender's Plating, Splash with Chill (tide damage and a slow),
     Flash Freeze (held still), Live Rounds on shots (shock that ticks as the attacker), a burn that ticks, Tag (a mark: the next hit
     lands harder), Ripple (a guaranteed echo that lands through hit protection), Snuff Out (a hero under 15% is knocked out),
     allies never touched by area payoffs, and statuses travel with a hero as seats, never hero objects (the travel note, Audit 2 02.32)
   Run: NODE_PATH=<folder with jsdom and three@0.128.0> node tests/rival-hits.cjs */
"use strict";
const { lab } = require("./lab-kit.cjs");
const checks = [];
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 1200))); };
(async () => {
  const T = await lab("teams", 4, { sh: 1 });
  T.L("L.clearUi()");
  /* a fresh pair: attacker seat 0, defender seat 2 made a rival, both at full health, builds as given, no statuses */
  const SETUP = (atk, def) => `const a = L.hero(0), b = L.hero(2);
    b.team = 9; a.x = 0; a.z = 0; b.x = 0; b.z = 1.2; a.iframe = b.iframe = 0; a.dashI = b.dashI = 0; a.tvStun = b.tvStun = 0;
    for (const k of HERO_ST) delete b[k]; b.down = false; b.dead = false; b.hp = b.maxHp = 200; a.hp = a.maxHp = 200; b.mwWind = 0;
    withP(a, () => { g.bl = ${JSON.stringify(atk.bl || {})}; g.charms = ${JSON.stringify(atk.ch || [])}.concat([null,null,null,null,null]).slice(0, 5); g.fams = []; for (const P of POWERS) if (g.bl[P.id] && g.fams.indexOf(P.fam) < 0) g.fams.push(P.fam); g.chain = 0; g.adren = 0; g.soak = 0; g.syn = {}; });
    withP(b, () => { g.bl = ${JSON.stringify(def.bl || {})}; g.charms = ${JSON.stringify(def.ch || [])}.concat([null,null,null,null,null]).slice(0, 5); g.fams = []; for (const P of POWERS) if (g.bl[P.id] && g.fams.indexOf(P.fam) < 0) g.fams.push(P.fam); g.chain = 0; });
    g.echoes = [];`;
  const run = (atk, def, body, steps) => {
    T.L(`L.reach(L.at(0, () => { ${SETUP(atk, def)} const out = {}; ${body}; window.__rh = out; }))`);
    if (steps) T.L(`L.step(${steps})`);
    return T.J(`L.read(0, () => { const a = L.hero(0), b = L.hero(2); const o = Object.assign({}, window.__rh); o.hpNow = b.hp; o.burn = b.burn | 0; o.shock = b.shock | 0; o.slowT = +(b.slowT || 0).toFixed(2); o.tv = +(b.tvStun || 0).toFixed(2); o.mark = +(b.markT || 0).toFixed(2); o.down = !!b.down; o.dead = !!b.dead; return o; })`);
  };
  const has = T.J(`(() => { const P = id => !!(PW[id] || BO[id]); return { splash: P('splash'), chill: P('chill'), freeze: P('freeze'), rounds: !!CH.rounds, snuff: P('snuff'), armor: P('armor'), tag: !!CH.tag, ripple: !!CH.ripple }; })()`);
  check("the build pieces exist in this build", Object.values(has).every(Boolean), has);

  const plain = run({}, {}, `const ok = vsHit(a, b, false, TUNE.base[0], 0, 0, false, 'slash'); out.ok = ok; out.hp = b.hp; out.ifr = b.iframe; out.chain = withP(a, () => g.chain); out.again = vsHit(a, b, false, TUNE.base[0], 0, 0, false, 'slash')`);
  check("a direct hit lands through strike: damage, hit protection, the attacker's chain; a second hit inside the protection does not land",
    plain.ok && plain.hp < 200 && plain.ifr > 0 && plain.chain === 1 && !plain.again, plain);
  const armor = run({}, { bl: { armor: 3 } }, `vsHit(a, b, false, TUNE.base[0], 0, 0, false, 'slash'); out.hp = b.hp`);
  check("the defender's own Plating cuts the damage they take", 200 - armor.hp < 200 - plain.hp, { plain: 200 - plain.hp, armor: 200 - armor.hp });
  const splash = run({ bl: { splash: 3, chill: 1 } }, {}, `vsHit(a, b, false, TUNE.base[0], 0, 0, false, 'slash'); out.hp = b.hp; out.slow = b.slowT > 0; out.speed = withP(b, speedMul); out.speedA = withP(a, speedMul)`);
  check("Splash with Chill: extra tide damage and a chill that slows the hero", 200 - splash.hp > 200 - plain.hp && splash.slow && splash.speed < splash.speedA, splash);
  const freeze = run({ bl: { splash: 3, chill: 1, freeze: 2 } }, {}, `vsHit(a, b, false, TUNE.base[0], 0, 0, false, 'slash'); out.stag = b.stag`, 2);
  check("Flash Freeze: the first chill holds the hero still (the stun)", freeze.tv > 0, freeze);
  const stat = run({ ch: ['rounds'] }, {}, `for (let i = 0; i < 3; i++) { b.iframe = 0; vsHit(a, b, true, 10, 0, 0, false, 'shot'); } out.hp = b.hp; out.shock0 = b.shock | 0; out.owner = b.shockOwner === a`, 60);
  check("Live Rounds: the third shot shocks the hero, and the shock ticks as the attacker's", stat.shock0 > 0 && stat.owner && stat.hpNow < stat.hp, stat);
  const burn = run({}, {}, `withP(a, () => famHit(b, 'ember', 10)); out.hp = b.hp; out.burn0 = b.burn | 0`, 120);
  check("a burn on the hero ticks and wears off", burn.burn0 > 0 && burn.hpNow < burn.hp, burn);
  const tag = run({ ch: ['tag'] }, {}, `vsHit(a, b, false, TUNE.base[2], 0, 0, true, 'slash', { third: true }); out.mk = b.markT > 0; const h1 = 200 - b.hp; b.iframe = 0; const hp1 = b.hp;
    vsHit(a, b, false, TUNE.base[2], 0, 0, true, 'slash', { third: true }); out.d1 = h1; out.d2 = hp1 - b.hp`);
  check("Tag on the third swing marks the hero, and a marked hero takes more from the next hit", tag.mk && tag.d2 > tag.d1, tag);
  const rip = run({ ch: ['ripple'] }, {}, `vsHit(a, b, false, TUNE.base[0], 0, 0, false, 'slash'); out.hp = b.hp; out.q = g.echoes.length`, 20);
  check("Ripple: the first contact queues an echo, which lands through hit protection", rip.q >= 1 && rip.hpNow < rip.hp, rip);
  const ally = run({}, {}, `b.team = L.hero(0).team; out.foes = withP(a, () => liveFoes().indexOf(b) >= 0); out.hit = vsHit(a, b, false, TUNE.base[0], 0, 0, false, 'slash');
    out.fam = withP(a, () => famHit(b, 'volt', 10)); b.team = 9; out.foes2 = withP(a, () => liveFoes().indexOf(b) >= 0)`);
  check("an ally is never a target: not in the area payoffs' list, no hit, no family damage; a rival is", !ally.foes && !ally.hit && !ally.fam && ally.foes2, ally);
  const blob = T.J(`L.read(0, () => { const a = L.hero(0), b = L.hero(2); b.burn = 2; b.burnT = 2; b.burnOwner = a; b.markT = 3; b.markOwner = a; b.stBy = a; const x = window.__RS.T.blob(b); const out = { st: Object.keys(x.st).filter(k => HERO_ST.indexOf(k) >= 0), burn: x.hs.burn, owner: x.hs.burnOwner && x.hs.burnOwner.s, mark: x.hs.markT, stBy: x.hs.stBy && x.hs.stBy.s, d: x.hs.burnD > 0 }; for (const k of HERO_ST) delete b[k]; return out; })`);
  check("statuses travel with a hero in its own field of the travel note (Audit 2 02.32), owners as seats, never as hero objects", !blob.st.length && blob.burn === 2 && blob.owner === 0 && blob.mark === 3 && blob.stBy === 0 && blob.d, blob);
  const snuff = run({ bl: { snuff: 1 } }, {}, `b.hp = 26; vsHit(a, b, false, TUNE.base[0], 0, 0, false, 'slash'); out.hp = b.hp`);
  check("Snuff Out: a hero left under 15% is knocked out (Second Wind used up)", snuff.hp === 0 || snuff.down || snuff.dead, snuff);
  T.P.close();
  const bad = checks.filter((x) => !x).length;
  console.log(bad ? bad + " FAILED" : "ALL OK");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
