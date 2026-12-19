/* Audit 2 01.11 (re-audit: "full build coverage remains unproved"): every power, Duo, campaign Charm, Inspiration and Mastery in this build, one at a time,
   on a hero hitting a rival hero in campaign PvP (Teams, the real match lab). For each piece the attacker swings, stomps and shoots
   at the rival through vsHit (the call every hero-on-hero hit uses) and the game runs on for a second so statuses, echoes and area
   payoffs play out. A piece passes when nothing throws, the game stays in step (no lab error), the rival takes damage and the same
   hero made an ally and hit the same way takes none. It proves every piece runs through the rival hit path without fault; it does not judge balance.
   Run: NODE_PATH=<folder with jsdom and three@0.128.0> node tests/rival-sweep.cjs */
"use strict";
const { lab } = require("./lab-kit.cjs");
(async () => {
  const T = await lab("teams", 4, { sh: 1 });
  T.L("L.clearUi()");
  const list = T.J(`(() => { const out = []; for (const P of POWERS) out.push(['p', P.id, P.fam || null]); for (const D of DUOS) out.push(['d', D.id, D.pair]);
    for (const C of CAMPAIGN_CHARMS) out.push(['c', C.id, null]); for (const I of INSPS) out.push(['i', I.id, null]); for (const M of MASTERIES) out.push(['m', M.id, null]); return out; })()`);
  const bad = [];
  let n = 0;
  for (const [kind, id, fam] of list) {
    /* an Inspiration or a Mastery goes on both heroes (some act on the attack, some on the defense), with a power of its family */
    const setup = kind === "i" || kind === "m" ? `g.bl = {}; g.charms = [null, null, null, null, null]; g.fams = []; g.insp = ${kind === "i" ? JSON.stringify(id) : "null"}; g.insps = []; g.masts = ${kind === "m" ? JSON.stringify([id]) : "[]"};`
      : kind === "c" ? `g.bl = {}; g.charms = [${JSON.stringify(id)}, null, null, null, null]; g.fams = [];`
      : kind === "d" ? `g.bl = {}; g.charms = [null, null, null, null, null]; const fs = ${JSON.stringify(fam)}.split('-'); g.fams = fs.slice(); for (const f of fs) { const P = POWERS.find(x => x.fam === f && !x.req && !x.rule && !x.evo); if (P) g.bl[P.id] = 1; } g.bl[${JSON.stringify(id)}] = 1;`
      : `g.bl = {}; g.bl[${JSON.stringify(id)}] = 1; g.charms = [null, null, null, null, null]; g.fams = ${JSON.stringify(fam ? [fam] : [])};`;
    const hits = (team) => `L.reach(L.at(0, () => { const a = L.hero(0), b = L.hero(2);
        b.team = ${team}; a.x = 0; a.z = 0; b.x = 0; b.z = 1.2;
        for (const q of [a, b]) { for (const k of HERO_ST) delete q[k]; q.iframe = 0; q.dashI = 0; q.tvStun = 0; q.down = false; q.dead = false; q.hp = q.maxHp = 5000; }
        withP(a, () => { ${setup} g.chain = 0; g.adren = 0; g.soak = 0; g.syn = {}; });
        ${kind === "i" || kind === "m" ? "withP(b, () => { " + setup + " });" : "withP(b, () => { g.insp = null; g.insps = []; g.masts = []; g.bl = {}; g.charms = [null, null, null, null, null]; });"}
        const out = { err: null };
        try {
          vsHit(a, b, false, TUNE.base[2], 0, 0, true, 'slash', { third: true }); b.iframe = 0;
          vsHit(a, b, false, TUNE.base[0], 0, 0, false, 'stomp'); b.iframe = 0;
          vsHit(a, b, false, TUNE.base[0], 0, 0, false, 'shot');
          withP(a, () => { for (const f of ['ember', 'volt', 'tide', 'shade']) famHit(b, f, 6); });
        } catch (e) { out.err = String(e && e.message || e).slice(0, 120); }
        window.__sw = out;
      }))`;
    let r;
    try {
      T.L(hits(9)); T.L("L.step(60)");
      const r1 = T.J(`L.read(0, () => Object.assign({}, window.__sw, { hb: L.hero(2).hp }))`);
      T.L(hits("L.hero(0).team")); T.L("L.step(60)");
      const r2 = T.J(`L.read(0, () => Object.assign({}, window.__sw, { hb: L.hero(2).hp }))`);
      r = { err: r1.err || r2.err, hb: r1.hb, hc: r2.hb };
      T.L(`L.reach(L.at(0, () => { const b = L.hero(2); b.team = L.hero(0).team; for (const k of HERO_ST) delete b[k]; b.hp = b.maxHp; }))`);
    } catch (e) { r = { err: "lab: " + String(e && e.message || e).slice(0, 160) }; }
    n++;
    const ok = !r.err && r.hb < 5000 && r.hc === 5000;
    if (!ok) bad.push([kind, id, r]);
  }
  const counts = { powers: list.filter((x) => x[0] === "p").length, duos: list.filter((x) => x[0] === "d").length, charms: list.filter((x) => x[0] === "c").length, inspirations: list.filter((x) => x[0] === "i").length, masteries: list.filter((x) => x[0] === "m").length };
  console.log("pieces swept: " + n + " " + JSON.stringify(counts));
  for (const b of bad) console.log("FAIL " + b[0] + " " + b[1] + " " + JSON.stringify(b[2]).slice(0, 300));
  const pe = T.P.errors.slice(0, 3);
  if (pe.length) console.log("page errors: " + JSON.stringify(pe).slice(0, 600));
  T.P.close();
  console.log(bad.length || pe.length ? bad.length + " FAILED" : "ALL OK (" + n + " pieces)");
  process.exit(bad.length || pe.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
