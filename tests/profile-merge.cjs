/* Audit 2 P0 · prevent profile erasure (BBI-Audit-2-Remediation.md, "Repair queue after ef05c3c"). The game's own mergeSave and initSaves, in
   jsdom, with an isolated device store and a stub account save; no real profile is touched.
     1. the audit's reproduction: three friendly mimics and clue 1, plus a Review, a discovery, a Mystery find and a Workshop purchase, then a
        valid legacy copy one lifetime shard ahead with no pf, disc, mys or risk: nothing is erased, receipts and spent shards stay, the one
        shard it proves is added once, and loading it again (a retry) changes nothing
     2. both merge orders through initSaves (device v2 + account legacy, and device legacy + account v2) end in the same economy and profile,
        and the account copy written back holds the joined profile
     3. same lifetime totals: the newer revision keeps the economy, both copies' profile progress joins; a stale copy changes nothing;
        joining the same copy twice never adds a count twice
     4. an interrupted save (a failed write) leaves storage and the profile as they were; the retry lands and a reload keeps it
     5. a deliberate reset (a higher reset epoch) replaces a section; a copy from before it cannot bring the old section back
     6. free choices: the title worn follows the newer write; the night custodian's stage keeps the choice made at that stage
     7. two copies that both have v2 history still compare as whole economies: a stale one never undoes a purchase or a refund
   Run: NODE_PATH=<folder with jsdom and three@0.128.0> node tests/profile-merge.cjs [index.html] */
"use strict";
const fs = require("fs"),
  path = require("path");
const { makePage } = require("./net-lab.cjs");
const file = process.argv[2] || path.join(__dirname, "..", "index.html");
const html = fs.readFileSync(file, "utf8").replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK");
const checks = [];
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 1200))); };
const SAVE_KEY = "charmcrawl.save.v1";
/* a stub account: claude.use('user') and claude.use('db') with one document, whose writes the test can read */
function account(doc) {
  const box = { data: doc ? JSON.parse(JSON.stringify(doc)) : null, writes: 0 };
  return {
    box,
    before(w) {
      w.claude = { use: async (k) => k === "user" ? { id: async () => "test-user" } : k === "db" ? { doc: () => ({
        get: async () => ({ exists: !!box.data, data: () => JSON.parse(JSON.stringify(box.data)) }),
        set: async (d) => { box.data = JSON.parse(JSON.stringify(d)); box.writes++; } }) } : null };
    },
  };
}
async function page(label, local, acct) {
  const p = await makePage(file, label, { html, local: local ? { [SAVE_KEY]: JSON.stringify(local) } : {}, before: acct ? acct.before : undefined });
  const J = (body) => JSON.parse(p.ev("JSON.stringify((() => { " + body + " })())"));
  return { p, J };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/* the economy and profile a page ends with, without write times */
const STATE = `const s = JSON.parse(metaSnap()); s.wk = Object.assign({}, s.wk); delete s.wk.rev; delete s.wk.mig; return s;`;
/* a profile with history this build wrote: three friendly mimics, clue 1, a Review, a discovery, a Mystery find and a bought Workshop rank */
const BUILD = `
  Object.assign(META, { shards: 500, total: 500, runs: 4, wins: 1, best: 3000, ups: {}, ended: ['r1', 'r2'] }); META.wk = wkBlank(); saveMeta();
  if (!buyWork('purse')) throw new Error('buy');
  pfSave(d => { d.enc['mimic:friendly'] = 3; return Personnel.clueFind(d, 1, 'r2').prof; });
  META.risk = OptionalRisk.bookAdd(OptionalRisk.bookAdd(META.risk, 'beat:main:crawl').book, 'rv:main:crawl').book;
  META.disc = CampaignSecrets.discover(META.disc, CampaignSecrets.SECRETS[0].id, 'r2').profile;
  META.mys = Mystery.normProf({ disc: { elevator: 1 }, seen: { folder: 2 }, cast: { whistle: { n: 1, rep: 1, last: 'r2' } }, done: ['r2:folder'] });
  saveMeta();
  return JSON.parse(localStorage.getItem(SAVE_KEY));`;
const legacyOf = (v2) => ({ shards: 1, total: v2.total + 1, runs: 1, wins: 0, best: 10, ups: {} });   // the audit's older-format copy

(async () => {
  /* 1. the audit's reproduction */
  const A = await page("A");
  const v2 = A.J(BUILD);
  const r1 = A.J(`const before = JSON.parse(metaSnap()); const old = ${JSON.stringify(legacyOf(v2))};
    const took = mergeSave(old); const after = JSON.parse(metaSnap());
    const again = (mergeSave(old), metaSnap()) === JSON.stringify(after);
    return { took, again, before, after, friendly: META.pf.enc['mimic:friendly'], clue: !!META.pf.cons.found['1'], rv: META.risk.rv.slice(), beat: META.risk.beat.slice(),
      disc: Object.keys(META.disc.found), mys: META.mys.disc.elevator, purse: mlv('purse'), paid: (META.wk.paid.purse || []).join() };`);
  check("the audit's case: a legacy copy one lifetime shard ahead without pf, disc, mys or risk erases nothing",
    r1.friendly === 3 && r1.clue && r1.rv.join() === "main:crawl" && r1.beat.join() === "main:crawl" && r1.disc.length === 1 && r1.mys === 1, r1);
  check("the Workshop rank and its receipt stay; the spent shards stay spent; only the one shard the copy proves is added",
    r1.purse === 1 && r1.paid === "20" && r1.after.shards === r1.before.shards + 1 && r1.after.total === r1.before.total + 1 && r1.after.runs === r1.before.runs, r1);
  check("loading the same legacy copy again (a retry) changes nothing", r1.took && r1.again, r1);

  /* 2. both merge orders through initSaves, with an account copy */
  const legacy = legacyOf(v2);
  const accF = account(legacy), F = await page("F", v2, accF);   // device v2, account legacy
  const accR = account(v2), R = await page("R", legacy, accR);   // device legacy, account v2
  await sleep(300);
  const sF = F.J(STATE), sR = R.J(STATE);
  check("both orders (device v2 + account legacy, device legacy + account v2) end with the same economy and profile",
    JSON.stringify(sF) === JSON.stringify(sR) && sF.pf.enc["mimic:friendly"] === 3 && sF.ups.purse === 1 && sF.shards === v2.shards + 1, { sF, sR });
  check("the account copy written back holds the joined profile and the kept receipt",
    accF.box.writes > 0 && accF.box.data.pf && accF.box.data.pf.cons.found["1"] && accF.box.data.wk.paid.purse.join() === "20" && accR.box.data.pf.enc["mimic:friendly"] === 3, { f: accF.box.data && accF.box.data.pf, r: accR.box.data && accR.box.data.pf });

  /* 3. same totals, stale copies and repeated joins */
  const r3 = A.J(`saveMeta();
    const mine = JSON.parse(localStorage.getItem(SAVE_KEY));
    const theirs = JSON.parse(JSON.stringify(mine)); theirs.wk.rev += 3; theirs.shards = mine.shards - 5; theirs.at = mine.at + 1000;
    theirs.pf.enc['mimic:hostile'] = 2; theirs.pf.enc['mimic:friendly'] = 1; theirs.pf.cons.found = { 3: 'r9' };
    theirs.risk.beat.push('mini:swarm'); theirs.mys.disc.lift = 1;
    const took = mergeSave(theirs);
    const one = { took, shards: META.shards, friendly: META.pf.enc['mimic:friendly'], hostile: META.pf.enc['mimic:hostile'], clues: Object.keys(META.pf.cons.found).sort().join(),
      beat: META.risk.beat.slice().sort().join(), mys: Object.keys(META.mys.disc).sort().join() };
    const twice = (mergeSave(theirs), mergeSave(theirs), META.pf.enc['mimic:hostile'] === 2 && META.pf.enc['mimic:friendly'] === 3);
    saveMeta(); const now = metaSnap();
    const stale = JSON.parse(JSON.stringify(mine));
    const staleTook = mergeSave(stale);
    return { one, twice, mineShards: mine.shards, staleTook, staleSame: metaSnap() === now };`);
  check("same lifetime total: the newer revision keeps the economy and both copies' profile progress joins",
    r3.one.took && r3.one.shards === r3.mineShards - 5 && r3.one.friendly === 3 && r3.one.hostile === 2 && r3.one.clues === "1,3" && r3.one.beat === "main:crawl,mini:swarm" && r3.one.mys === "elevator,lift", r3);
  check("joining the same copy again never counts twice; a stale copy changes nothing", r3.twice && !r3.staleTook && r3.staleSame, r3);

  /* 4. an interrupted save */
  const r4 = A.J(`const stored = localStorage.getItem(SAVE_KEY), before = metaSnap();
    WK_FAIL = 1; const ok = pfSave(d => { d.enc['spirit'] = 7; return d; });
    const failed = { ok, same: metaSnap() === before, stored: localStorage.getItem(SAVE_KEY) === stored };
    const retry = pfSave(d => { d.enc['spirit'] = 7; return d; });
    return { failed, retry, saved: JSON.parse(localStorage.getItem(SAVE_KEY)).pf.enc.spirit, store: localStorage.getItem(SAVE_KEY) };`);
  check("an interrupted save leaves the profile and the stored copy as they were; the retry lands",
    !r4.failed.ok && r4.failed.same && r4.failed.stored && r4.retry && r4.saved === 7, { failed: r4.failed, retry: r4.retry, saved: r4.saved });
  const B = await page("B", JSON.parse(r4.store));
  const r4b = B.J(`return { spirit: META.pf.enc.spirit, friendly: META.pf.enc['mimic:friendly'], purse: mlv('purse') };`);
  check("a reload from the stored copy keeps it all", r4b.spirit === 7 && r4b.friendly === 3 && r4b.purse === 1, r4b);

  /* 5. a deliberate reset */
  const r5 = B.J(`const old = JSON.parse(localStorage.getItem(SAVE_KEY));
    const reset = JSON.parse(JSON.stringify(old)); reset.pf = Personnel.blank(); reset.ep = { pf: 1 };
    mergeSave(reset); const wiped = JSON.stringify(META.pf) === JSON.stringify(Personnel.blank()) && META.ep.pf === 1;
    mergeSave(old); const stayed = JSON.stringify(META.pf) === JSON.stringify(Personnel.blank());
    saveMeta(); const kept = JSON.parse(localStorage.getItem(SAVE_KEY)).ep.pf === 1;
    return { wiped, stayed, kept, disc: Object.keys(META.disc.found).length };`);
  check("a reset (higher epoch) replaces a section; a copy from before it cannot bring it back; other sections are untouched",
    r5.wiped && r5.stayed && r5.kept && r5.disc === 1, r5);

  /* 6. free choices */
  const r6 = A.J(`const P = META.pf; P.titles = ['veteran', 'regular']; P.title = 'veteran'; P.reg = { stage: 2, met: 3, last: 'r2', choice: 'help', runs: ['r1', 'r2'] }; saveMeta();
    const mine = JSON.parse(localStorage.getItem(SAVE_KEY));
    const newer = JSON.parse(JSON.stringify(mine)); newer.at = mine.at + 5000; newer.pf.title = 'regular'; newer.pf.reg = { stage: 1, met: 9, last: 'r7', choice: 'pass', runs: ['r7'] };
    mergeSave(newer);
    const a = { title: META.pf.title, reg: META.pf.reg };
    const older = JSON.parse(JSON.stringify(mine)); older.at = 1; older.pf.title = 'veteran'; mergeSave(older);
    return { a, b: META.pf.title };`);
  check("the title worn follows the newer write; the custodian keeps the furthest stage with the choice made there",
    r6.a.title === "regular" && r6.b === "regular" && r6.a.reg.stage === 2 && r6.a.reg.choice === "help" && r6.a.reg.runs.indexOf("r7") >= 0, r6);

  /* 7. two v2 copies: whole economies */
  const r7 = A.J(`saveMeta(); const stale = JSON.parse(localStorage.getItem(SAVE_KEY));
    META.shards += 100; META.total += 100; saveMeta(); if (!buyWork('purse')) return { err: 'buy' };
    const undo = mergeSave(stale) || mlv('purse') !== 2;
    META.wk.refund = 1; saveMeta(); const before = JSON.parse(localStorage.getItem(SAVE_KEY)); const r = wkRefund(META.wk.rev, { purse: 1 }), s = META.shards;
    return { undo, r, refundUndone: mergeSave(before) || mlv('purse') !== 1 || META.shards !== s };`);
  check("a stale copy never undoes a purchase or a refund made here", !r7.undo && r7.r === "ok" && !r7.refundUndone, r7);

  const errs = [A, F, R, B].flatMap((x) => x.p.errors);
  check("no page errors", !errs.length, errs.slice(0, 4));
  const fails = checks.filter((x) => !x).length;
  console.log(fails ? "\n" + fails + " failed" : "\nall " + checks.length + " passed");
  for (const x of [A, F, R, B]) x.p.close();
  process.exit(fails ? 1 : 0);
})();
