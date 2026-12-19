/* Audit 2 after Task 17: lasting records survive Quit, a reload and an older account copy (rows 13.18, 15.06, 15.31, 15.33, 15.34,
   16.03, 16.17, 16.53). The game's own saves in jsdom with an isolated device store; no real profile is touched.
     1. in a solo map run: a repair (a relit lamp), a rescued employee, a memo, a discovery made in a run that is then lost, the night
        custodian's stage and a second linked clue are written as they happen; Quit and a reload keep every one
     2. an older-format account copy one lifetime shard ahead, with none of these sections, erases none of them (mergeSave), and the
        Crossroads still shows the picked variant
   Run: NODE_PATH=<folder with jsdom and three@0.128.0> node tests/persistence.cjs */
"use strict";
const fs = require("fs"), path = require("path");
const { makePage } = require("./net-lab.cjs");
const file = path.join(__dirname, "..", "index.html");
const html = fs.readFileSync(file, "utf8").replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK");
const SAVE_KEY = "charmcrawl.save.v1";
const checks = [];
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 1200))); };
async function page(label, local) {
  const p = await makePage(file, label, { html, local: local || {} });
  const J = (body) => JSON.parse(p.ev("JSON.stringify((() => { " + body + " })())"));
  return { p, J };
}
const store = (p) => JSON.parse(p.ev("JSON.stringify(Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)])))"));
const READ = `const D = META.disc, P = META.pf, M = META.mys;
  return { env: Object.assign({}, D.env), rescued: D.rescued.length, sp: D.rescued.map(r => r.sp + ':' + (r.job || '-')), memo: D.memo.slice(), found: Object.keys(D.found),
    cross: CampaignSecrets.crossPick(D), stage: P.reg.stage, clues: Object.keys(P.cons.found).sort(), mys: !!(M && M.disc && M.disc.elevator), total: META.total };`;

(async () => {
  /* 1. written as they happen; Quit and a reload keep them */
  const A = await page("A");
  const a = A.J(`localStorage.setItem('bbi_route', 'map'); startGame(1); while (g.ui === 'pick') choose(0); g.trans = 0;
    const sid = CampaignSecrets.SECRETS[0].id;
    discSave(d => CampaignSecrets.envDone(d, 'lamp'));                                                   // a repair to the building
    discSave(d => CampaignSecrets.rescue(d, { z: 'crucible', vi: 3, sp: 'yokai', job: 'firefighting', run: String(g.runId) }));   // a rescue
    discSave(d => CampaignSecrets.addMemo(d, 0));                                                        // a memo
    discSave(d => CampaignSecrets.discover(d, sid, String(g.runId)).profile);                            // a discovery ...
    pfSave(d => { d.reg.stage = 2; d.reg.met = 2; return d; });                                          // the custodian, stage 2
    pfSave(d => Personnel.clueFind(Personnel.clueFind(d, 0, 'r-old').prof, 1, String(g.runId)).prof);   // linked clues across runs
    META.mys = Mystery.normProf({ disc: { elevator: 1 } }); mysSaveProf();                                // a Mystery find
    discSave(d => CampaignSecrets.crossNext(d));                                                         // the Crossroads variant picked
    g.p.hp = 0; g.p.dead = true; g.deadT = 0; for (let i = 0; i < 30 && g.mode === 'play'; i++) update(1 / 60);   // ... and the run is lost
    const lost = g.mode;
    toMenu();
    ${READ.replace("return {", "return { lost,")}`);
  check("in a run: a repair, a rescue, a memo, a discovery, the custodian's stage, a second clue, a Mystery find and the Crossroads pick are written",
    a.env.lamp === 1 && a.rescued === 1 && a.memo.indexOf(0) >= 0 && a.found.length === 1 && a.stage === 2 && a.clues.join() === "0,1" && a.mys && a.cross !== "mundane", a);
  check("the run was lost before Quit, and the discovery is still there (kept on failure)", a.lost !== "play" && a.found.length === 1, a);
  const B = await page("B", store(A.p));
  const b = B.J(READ);
  check("a reload keeps every one of them", b.env.lamp === 1 && b.rescued === 1 && b.memo.indexOf(0) >= 0 && b.found.length === 1 && b.stage === 2 && b.clues.join() === "0,1" && b.mys && b.cross === a.cross, { a, b });
  check("the rescued employee keeps species and job apart (a yōkai firefighter)", b.sp.join() === "yokai:firefighting", b.sp);

  /* 2. an older account copy erases nothing */
  const c = B.J(`const old = { shards: 1, total: META.total + 1, runs: 1, wins: 0, best: 10, ups: {} };
    const took = mergeSave(old); const r = (() => { ${READ} })(); r.took = took; return r;`);
  check("an older-format copy one shard ahead, with none of these sections, erases none of them", c.took && c.env.lamp === 1 && c.rescued === 1 && c.memo.indexOf(0) >= 0 && c.found.length === 1 && c.stage === 2 && c.clues.join() === "0,1" && c.mys && c.cross === a.cross && c.total === b.total + 1, c);
  const C = await page("C", store(B.p));
  const d = C.J(`localStorage.setItem('bbi_route', 'map'); startGame(1); while (g.ui === 'pick') choose(0); g.trans = 0;
    return { cross: secCross(), pick: CampaignSecrets.crossPick(secDisc()), lamp: (secDisc().env || {}).lamp | 0 };`);
  check("the next run's Crossroads still shows the picked variant and knows the repair", d.cross && d.pick === a.cross && d.lamp === 1, d);
  check("no page errors", !A.p.errors.length && !B.p.errors.length && !C.p.errors.length, A.p.errors.concat(B.p.errors, C.p.errors).slice(0, 3));
  [A, B, C].forEach((x) => x.p.close());
  const bad = checks.filter((x) => !x).length;
  console.log(bad ? bad + " FAILED" : "ALL OK");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
