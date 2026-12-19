/* Audit 2 P0 · finish durable rewards and review credit (BBI-Audit-2-Remediation.md, "Repair queue after ef05c3c"), in jsdom, on an
   isolated device store with a stub account (no real profile is touched).
     1. a Manager beaten in a solo map run is on the profile (and in the account copy) the moment the fight is won, before any other payout;
        a passed Review likewise, once; Quit at the next hub and a new run keep both, with and without the run's checkpoint
     2. a failed write: the record waits, Quit retries, a new run carries it, the next settle lands it, exactly once
     3. a shared run's step that was never confirmed (frame >= 0) is not saved by Quit and is not carried into the next run
     4. the lifetime Assignment tally: each cleared Assignment counts as it settles, so Quit keeps it; ending again adds nothing
     5. a repeated result counts once
   Run: NODE_PATH=<folder with jsdom and three@0.128.0> node tests/durable-rewards.cjs [index.html] */
"use strict";
const fs = require("fs"),
  path = require("path");
const { makePage, sleep } = require("./net-lab.cjs");
const file = process.argv[2] || path.join(__dirname, "..", "index.html");
const html = fs.readFileSync(file, "utf8").replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK");
const SAVE_KEY = "charmcrawl.save.v1";
const HELP = `window.DR = (() => {
  function settleUi() { let n = 0; while (g.ui && n++ < 40) { if (g.ui === 'pick') choose(0); else if (g.ui === 'shop') leaveShop(); else if (g.ui === 'break') leaveBreak(); else if (g.ui === 'mys') leaveMystery(); else if (g.ui === 'wager') wgDecline(); else { g.ui = null; showScreen(null); } } }
  function drive(n) { for (let i = 0; i < n; i++) { if (g.mode !== 'play') return; settleUi(); if (g.p) g.p.hp = g.p.maxHp; update(STEP); } }
  function inRoom() { return g.trans <= 0 && !g.roomDone && (g.scene === 'area' || g.scene === 'room' || g.scene === 'boss'); }
  function settle(max) { for (let i = 0; i < (max || 900); i++) { if (g.wgOffer && g.trans <= 0) wgDecline(); drive(1); if (g.mode !== 'play' || (g.trans <= 0 && (inRoom() || g.scene === 'hub' || g.rdoors))) return; } }
  function winRoom() { if (g.scene === 'area') areaRoomEnd(true); else if (g.scene === 'boss') { const b = boss(); if (b && !b.dead) bossDie(b); } else roomEnd(true); }
  function waitOut(max) { for (let i = 0; i < (max || 1800); i++) { drive(1); if (g.rdoors || g.mode !== 'play' || (g.trans <= 0 && !g.roomDone && i > 2)) return; } }
  /* walk the map toward node target winning every fight; stops once target is entered */
  function goTo(target) {
    const cm = () => g.route.cm, map = cm().map, N = map.nodes, c = {};
    for (let i = map.rows.length - 1; i >= 0; i--) for (const id of map.rows[i]) c[id] = id === target || N[id].next.some(t => c[t]);
    const sid = d => g.route.stops[d.stop].id;
    let guard = 0; settleUi(); settle();
    while (g.mode === 'play' && guard++ < 400) {
      if (cm().run.cur === target) return true;
      settleUi(); if (g.wgOffer) wgDecline();
      if (g.scene === 'hub' && g.trans <= 0) {
        if (g.stage === 'clock') { startTrans(() => hubGo(g.doors.find(d => d.ot === 0))); settle(); continue; }
        const d = (g.doors || []).filter(d => d.kind === 'stop' && !d.rv).find(d => c[sid(d)]); if (!d) return false;
        startTrans(() => { stopSettle(); enterStop(d.stop, d.from); }); settle();
      } else if (inRoom()) {
        winRoom(); waitOut(); if (g.mode !== 'play') break;
        if (g.rdoors) { const st = g.rdoors.filter(d => d.kind === 'stop'); const d = st.length ? st.find(d => c[sid(d)]) : g.rdoors[0]; if (!d) return false; takeDoor(d); settle(); } else settle();
      } else if (g.rdoors && g.trans <= 0) { const st = g.rdoors.filter(d => d.kind === 'stop'); const d = st.length ? st.find(d => c[sid(d)]) : g.rdoors[0]; if (!d) return false; takeDoor(d); settle(); }
      else drive(1);
    }
    return false;
  }
  function firstOf(t) { const map = g.route.cm.map; for (const row of map.rows) for (const id of row) if (map.nodes[id].kind === t) return id; return null; }
  function newMapRun(wins) { localStorage.setItem('bbi_route', 'map'); META.wins = wins; startGame(1); settleUi(); settle(); return g.route.cm; }
  return { settleUi, drive, settle, winRoom, waitOut, goTo, firstOf, newMapRun, inRoom };
})(); 'ok'`;
const checks = [];
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 1200))); };
function account() {
  const box = { data: null, writes: 0 };
  return { box, before(w) { w.claude = { use: async (k) => k === "user" ? { id: async () => "test-user" } : k === "db" ? { doc: () => ({
    get: async () => ({ exists: !!box.data, data: () => JSON.parse(JSON.stringify(box.data)) }),
    set: async (d) => { box.data = JSON.parse(JSON.stringify(d)); box.writes++; } }) } : null }; } };
}

(async () => {
  const acct = account();
  const p = await makePage(file, "dr", { html, before: acct.before });
  await sleep(200);
  p.ev(HELP);
  const J = (body) => JSON.parse(p.ev("JSON.stringify((() => { " + body + " })())"));
  const stored = () => J(`return JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');`);

  /* 1. a Manager beaten, then Quit and a new run */
  const r1 = J(`DR.newMapRun(2); const target = DR.firstOf('mini'); if (!target || !DR.goTo(target)) return { err: 'no mini' };
    const S = curStop(), key = 'mini:' + S.z, ev0 = g.wkEv.length;
    DR.winRoom();
    const now = META.risk.beat.indexOf(key) >= 0, saved = JSON.parse(localStorage.getItem(SAVE_KEY)).risk.beat.indexOf(key) >= 0;
    DR.waitOut(); DR.settle();
    return { key, now, saved, ck: !!localStorage.getItem(RUN_KEY), mode: g.mode };`);
  check("a Manager beaten alone is on the profile and in the device save the moment the fight is won", r1.now && r1.saved, r1);
  await sleep(50);
  check("the account copy has it too", acct.box.data && acct.box.data.risk && acct.box.data.risk.beat.indexOf(r1.key) >= 0, acct.box.data && acct.box.data.risk);
  const r1b = J(`const key = ${JSON.stringify(r1.key)}, rk = Object.keys(OptionalRisk.REVIEWS)[0];
    /* a passed Review: the ordinary version is beaten, the Review is on, the fight is won (riskBeat is what every fight end calls) */
    META.risk = OptionalRisk.bookAdd(META.risk, 'beat:' + rk).book; const R = g.route; R.rv = R.rv || {}; R.rv[riskStopKey(R.at)] = rk; const twice = (riskBeat(rk), riskBeat(rk), META.risk.rv.filter(x => x === rk).length);
    const savedRv = JSON.parse(localStorage.getItem(SAVE_KEY)).risk.rv.indexOf(rk) >= 0;
    toMenu(); const afterQuit = META.risk.beat.indexOf(key) >= 0 && META.risk.rv.indexOf(rk) >= 0;
    runClear(); localStorage.setItem('bbi_route', 'classic'); startGame(1); DR.settleUi();
    const afterNew = META.risk.beat.indexOf(key) >= 0 && META.risk.rv.indexOf(rk) >= 0;
    return { twice, savedRv, afterQuit, afterNew, pend: WK_PEND.length };`);
  check("a passed Review is recorded once and saved at once; Quit, then a new run without the checkpoint, keep both records",
    r1b.twice === 1 && r1b.savedRv && r1b.afterQuit && r1b.afterNew && r1b.pend === 0, r1b);
  const r1c = J(`toMenu(); runClear();
    META.risk = OptionalRisk.bookBlank(); saveMeta();
    DR.newMapRun(2); const target = DR.firstOf('mini'); if (!target || !DR.goTo(target)) return { err: 'no mini' };
    const key = 'mini:' + curStop().z; DR.winRoom(); DR.waitOut(); DR.settle();
    toMenu(); const ck = !!localStorage.getItem(RUN_KEY); const resumed = runResume(); const back = META.risk.beat.indexOf(key) >= 0;
    toMenu(); runClear(); startGame(1); DR.settleUi();
    return { key, ck, resumed, back, kept: META.risk.beat.indexOf(key) >= 0 };`);
  check("with the run's checkpoint: Quit, resume, then a new run in its place keep the record", r1c.ck && r1c.resumed && r1c.back && r1c.kept, r1c);

  /* 2. a failed write */
  const r2 = J(`toMenu(); runClear(); META.risk = OptionalRisk.bookBlank(); saveMeta();
    localStorage.setItem('bbi_route', 'classic'); startGame(1); DR.settleUi();
    WK_FAIL = 2; riskBeat('main:vault');
    const waited = META.risk.beat.indexOf('main:vault') < 0 && g.wkEv.some(e => e.id === 'beat:main:vault');
    toMenu(); const quitTry = META.risk.beat.indexOf('main:vault') < 0;
    startGame(1); DR.settleUi(); const carried = WK_PEND.some(e => e.id === 'beat:main:vault');
    wkFlush(); wkFlush();
    const landed = META.risk.beat.filter(x => x === 'main:vault').length, saved = JSON.parse(localStorage.getItem(SAVE_KEY)).risk.beat.indexOf('main:vault') >= 0;
    return { waited, quitTry, carried, landed, saved, pend: WK_PEND.length, fail: WK_FAIL };`);
  check("a failed write: the record waits, survives Quit and a new run, then lands exactly once", r2.waited && r2.quitTry && r2.carried && r2.landed === 1 && r2.saved && r2.pend === 0, r2);

  /* 3. an unconfirmed shared step */
  const r3 = J(`const e = { t: 'rk', k: 'shared:unconfirmed', id: 'beat:main:plunge', pr: 0, ps: [0], f: 7 }; g.wkEv.push(e);
    toMenu(); const saved = META.risk.beat.indexOf('main:plunge') >= 0;
    startGame(1); DR.settleUi(); const carried = WK_PEND.some(x => x.k === 'shared:unconfirmed');
    return { saved, carried };`);
  check("a shared run's unconfirmed step is not saved by Quit and not carried into the next run", !r3.saved && !r3.carried, r3);

  /* 4. the lifetime Assignment tally */
  const r4 = J(`toMenu(); runClear();
    const before = (META.disc.tally.cleared.assignment | 0);
    DR.newMapRun(2); const target = DR.firstOf('mini'); if (!target || !DR.goTo(target)) return { err: 'no mini' };
    const stretches = g.route.cm.run.done.filter(id => g.route.cm.map.nodes[id].kind === 'stretch').length;
    const mid = (META.disc.tally.cleared.assignment | 0) - before;
    toMenu(); const afterQuit = (META.disc.tally.cleared.assignment | 0) - before;
    const ck = runLoad(); if (ck) { runResume(ck); secRunEnd(); secRunEnd(); toMenu(); }
    return { stretches, mid, afterQuit, again: (META.disc.tally.cleared.assignment | 0) - before, saved: (JSON.parse(localStorage.getItem(SAVE_KEY)).disc.tally.cleared.assignment | 0) - before };`);
  check("each cleared Assignment joins the lifetime tally as it settles; Quit keeps it; ending again adds nothing",
    r4.stretches > 0 && r4.mid === r4.stretches && r4.afterQuit === r4.stretches && r4.again === r4.stretches && r4.saved === r4.stretches, r4);

  /* 5. a repeated result */
  const r5 = J(`runClear(); localStorage.setItem('bbi_route', 'classic'); startGame(1); DR.settleUi(); const runs0 = META.runs;
    endRun(false); metaRunEnd(false); metaRunEnd(false); return { runs: META.runs - runs0 };`);
  check("a repeated result counts once", r5.runs === 1, r5);

  check("no page errors", !p.errors.length, p.errors.slice(0, 4));
  const fails = checks.filter((x) => !x).length;
  console.log(fails ? "\n" + fails + " failed" : "\nall " + checks.length + " passed");
  p.close();
  process.exit(fails ? 1 : 0);
})();
