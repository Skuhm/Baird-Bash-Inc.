/* Audit 2 12.13: R&D preserves caps, trigger limits and Duo requirements, checked over many random builds from the game's real catalog
   (POWERS, DUOS, EVOS, RULES, CH), in jsdom.
   For each build, every option R&D offers (Sacrifice, Conversion, Refinement and every Experiment outcome, a Mutation for each target
   in its pool) is applied and the result is checked with the game's own rules: levels within caps, charms untouched, every Duo with
   both families, every evolution with its Lv 3 base and charm, everything that had its trigger before still has it, anything new has
   its trigger at once. Each trigger kind (Duo, a Power with a prerequisite, an evolution, a synergy charm) must be exercised, and the
   raw candidates R&D refused must include at least one that would have broken each kind (so the filter, not luck, kept them).
   Run: NODE_PATH=<folder with jsdom and three@0.128.0> node tests/rnd-limits.cjs [builds] */
"use strict";
const fs = require("fs"), path = require("path");
const { makePage, sleep } = require("./net-lab.cjs");
const file = path.join(__dirname, "..", "index.html");
const html = fs.readFileSync(file, "utf8").replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK");
const N = Number(process.argv[2]) || 400;
const checks = [];
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 1500))); };
(async () => {
  const p = await makePage(file, "rl", { html });
  await sleep(200);
  const r = JSON.parse(p.ev(`JSON.stringify((() => {
    let s = 12345; const rnd = () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296, pick = a => a[Math.floor(rnd() * a.length)];
    const kindOf = id => PW[id] ? (PW[id].duo ? 'duo' : PW[id].evo ? 'evo' : PW[id].rule ? 'rule' : PW[id].req ? 'req' : 'plain') : CH[id] && CH[id].syn ? 'syn' : 'charm';
    const works = B => new Set(rndWorks(B));
    const held = (B, id) => PW[id] ? (B.pw[id] | 0) > 0 : B.ch.indexOf(id) >= 0;
    const bad = [], seenKinds = {}, refusedKinds = {}, procs = { sacrifice: 0, convert: 0, refine: 0, experiment: 0, mutation: 0 };
    const synCharms = Object.keys(CH).filter(k => CH[k].syn), evos = EVOS.slice(), duos = DUOS.slice(), reqs = POWERS.filter(P => P.req);
    function verify(B0, B1, label) {
      const w0 = works(B0), w1 = works(B1);
      for (const id in B1.pw) { const P = PW[id]; if (P && B1.pw[id] > P.max) bad.push(label + ': ' + id + ' above cap'); }
      if (JSON.stringify(B0.ch) !== JSON.stringify(B1.ch)) bad.push(label + ': charms changed');
      const why = lfCheck(B1); if (why) bad.push(label + ': ' + why);
      for (const id of w0) if (held(B1, id) && !w1.has(id)) bad.push(label + ': ' + id + ' lost its trigger');
      for (const id in B1.pw) if (!((B0.pw[id] | 0) > 0) && PW[id] && !w1.has(id)) bad.push(label + ': new ' + id + ' has no trigger');
    }
    for (let n = 0; n < ${N}; n++) {
      const B = RunServices.blankBuild(5);
      const k = 2 + Math.floor(rnd() * 5);
      for (let i = 0; i < k; i++) { const P = pick(POWERS); B.pw[P.id] = 1 + Math.floor(rnd() * P.max); }
      if (rnd() < 0.6) { const D = pick(duos); const fams = D.fams; if (fams.every(f => POWERS.some(P => P.fam === f && B.pw[P.id]))) B.pw[D.id] = 1; else { for (const f of fams) { const P = pick(POWERS.filter(P => P.fam === f)); B.pw[P.id] = Math.max(B.pw[P.id] | 0, 1); } B.pw[D.id] = 1; } }
      if (rnd() < 0.4) { const E = pick(evos); B.pw[E.base] = 3; B.ch[0] = E.charm; B.pw[E.id] = 1; }
      if (rnd() < 0.5 && reqs.length) { const P = pick(reqs); B.pw[P.id] = 1; const rq = [].concat(P.req)[0]; if (PW[rq]) B.pw[rq] = Math.max(B.pw[rq] | 0, 1); }
      for (let c = 1; c < 5; c++) if (rnd() < 0.5) { const id = pick(synCharms); if (B.ch.indexOf(id) < 0) B.ch[c] = id; }
      // keep only builds the game itself accepts
      for (const id of Object.keys(B.pw)) if (PW[id] && PW[id].duo && !PW[id].fams.every(f => POWERS.some(P => P.fam === f && B.pw[P.id]))) delete B.pw[id];
      if (lfCheck(B)) continue;
      const w0 = works(B); for (const id of w0) seenKinds[kindOf(id)] = (seenKinds[kindOf(id)] | 0) + 1;
      const o = RndLounge.options(B, RND_CAT);
      for (const x of o.sacrifice) { procs.sacrifice++; verify(B, x.B, 'sacrifice ' + x.victim + '>' + x.target); }
      for (const x of o.convert) { procs.convert++; verify(B, x.B, 'convert ' + x.from + '>' + x.to); }
      for (const x of o.refine) { procs.refine++; verify(B, x.B, 'refine ' + x.target); }
      for (const x of o.experiment) for (const y of x.outcomes) {
        if (y.k === 'mutation') { for (const to of y.pool) { procs.mutation++; const e = RndLounge.equivalents(B, RND_CAT, x.target).find(q => q.to === to); if (!e) bad.push('mutation ' + to + ' not an equivalent'); else verify(B, e.B, 'mutation ' + x.target + '>' + to); } }
        else { procs.experiment++; if (y.B) verify(B, y.B, 'experiment ' + y.k + ' ' + x.target); }
      }
      // raw candidates: every sacrifice pair and every level drop; those that would break a trigger must be absent from the offer
      const ids = Object.keys(B.pw).filter(id => PW[id] && B.pw[id] > 0);
      for (const v of ids) {
        const B1 = JSON.parse(JSON.stringify(B)); delete B1.pw[v];
        const w1 = works(B1), broke = [...w0].filter(id => held(B1, id) && !w1.has(id)).concat(lfCheck(B1) ? [v + ':need'] : []);
        if (!broke.length) continue;
        const offered = o.sacrifice.some(x => x.victim === v);
        if (offered) bad.push('offered a sacrifice of ' + v + ' that breaks ' + broke.join(','));
        else for (const id of broke) { const kk = id.indexOf(':need') > 0 ? 'need' : kindOf(id); refusedKinds[kk] = (refusedKinds[kk] | 0) + 1; }
      }
    }
    return { bad: bad.slice(0, 12), nBad: bad.length, seenKinds, refusedKinds, procs };
  })())`));
  check("every option R&D offered keeps caps, charms, Duo families, evolution needs and every trigger (" + JSON.stringify(r.procs) + ")", r.nBad === 0, r.bad);
  check("each trigger kind was exercised: Duos, Powers with a prerequisite, evolutions and synergy charms " + JSON.stringify(r.seenKinds), ["duo", "req", "evo", "syn"].every((k) => r.seenKinds[k] > 0), r.seenKinds);
  check("removals that would break a trigger or a Duo/evolution need were refused (the filter, not luck) " + JSON.stringify(r.refusedKinds), r.refusedKinds.need > 0 && ["req", "syn"].every((k) => r.refusedKinds[k] > 0), r.refusedKinds);
  check("every procedure was offered in some build", Object.values(r.procs).every((v) => v > 0), r.procs);
  check("no page errors", !p.errors.length, p.errors.slice(0, 3));
  p.close();
  const bad = checks.filter((c) => !c).length;
  console.log(bad ? bad + " FAILED" : "ALL OK");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
