/* Audit 2 06.21 · the map's reward debt and claim API in live play (CampaignMap.owe / settle), in jsdom, on an isolated device store.
     1. a solo map run: each Room's payout is owed on the map run while the stop is played and settled there once the save holds it
     2. a failed write leaves it owed (and in the checkpoint); the retry settles it once
     3. a refresh with a payout still owed: the resumed run settles it once; the shards are counted once
     4. a replayed claim (the same payout again under another event) is refused by the map: no second payment
     5. a shared run keeps no map debt (each player's own events and settled keys are its ledger)
   Run: NODE_PATH=<folder with jsdom and three@0.128.0> node tests/map-debt.cjs [index.html] */
"use strict";
const fs = require("fs"), path = require("path");
const { makePage, sleep } = require("./net-lab.cjs");
const file = process.argv[2] || path.join(__dirname, "..", "index.html");
const html = fs.readFileSync(file, "utf8").replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK");
const checks = [];
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 900))); };
const HELP = `window.MD = (() => {
  function settleUi() { let n = 0; while (g.ui && n++ < 40) { if (g.ui === 'pick') choose(0); else if (g.ui === 'shop') leaveShop(); else if (g.ui === 'wager') wgDecline(); else { g.ui = null; showScreen(null); } } }
  function drive(n) { for (let i = 0; i < n; i++) { if (g.mode !== 'play') return; settleUi(); if (g.p) g.p.hp = g.p.maxHp; update(STEP); } }
  function inRoom() { return g.trans <= 0 && !g.roomDone && (g.scene === 'area' || g.scene === 'room' || g.scene === 'boss'); }
  function toRoom() { for (let i = 0; i < 900 && !inRoom(); i++) { if (g.wgOffer) wgDecline(); drive(1); } return inRoom(); }
  function firstStretch() { const R = g.route; const nx = stopNextOf(R, R.at); for (const i of nx) if (R.stops[i].t === 'stretch') return i; return -1; }
  function enter() { settleUi(); const i = firstStretch(); if (i < 0) return false; g.trans = 0; enterStop(i, g.route.cm.run.at); g.trans = 0; return toRoom(); }
  function win() { if (g.scene === 'area') areaRoomEnd(true); else roomEnd(true); }
  function next() { for (let i = 0; i < 1800; i++) { drive(1); if (g.rdoors && g.trans <= 0) { takeDoor(g.rdoors[0]); break; } } return toRoom(); }
  return { settleUi, drive, inRoom, toRoom, enter, win, next };
})(); 'ok'`;
(async () => {
  const A = await makePage(file, "md", { html, local: { bbi_route: "map" } });
  await sleep(200); A.ev(HELP);
  const J = (P, b) => JSON.parse(P.ev("JSON.stringify((() => { " + b + " })())"));
  const r1 = J(A, `startGame(1); if (!MD.enter()) return { err: 'room' }; const t0 = META.total; MD.win();
    const run = g.route.cm.run, mine = run.paid.filter(k => k.indexOf(run.runId + ':' + run.cur + ':') === 0);
    return { owed: run.owed.length, paid: mine.length, gain: META.total - t0, cur: run.cur };`);
  check("a Room's payout is owed while the stop is played and settled on the map run once saved", r1.owed === 0 && r1.paid === 1 && r1.gain > 0, r1);
  const r2 = J(A, `if (!MD.next()) return { err: 'next room', scene: g.scene }; const t0 = META.total; WK_FAIL = 1; MD.win(); const run = g.route.cm.run;
    const o = { owed: run.owed.length, gain: META.total - t0, ev: g.wkEv.filter(e => e.mk && !WK_DONE.has(e.k)).length, total: META.total };
    runSave('hub', { stop: g.route.at }); o.stored = JSON.parse(localStorage.getItem(RUN_KEY)).flow.route.cm.run.owed.length;
    o.store = JSON.stringify(Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)])));
    return o;`);
  check("a failed write leaves the payout owed on the map run and in the checkpoint", r2.owed === 1 && r2.gain === 0 && r2.ev === 1 && r2.stored === 1, { owed: r2.owed, gain: r2.gain, ev: r2.ev, stored: r2.stored });
  /* 3. refresh with the payout still owed */
  const B = await makePage(file, "md2", { html, local: JSON.parse(r2.store) });
  await sleep(200); B.ev(HELP);
  /* Audit 2 07.42: the unsaved payout is also kept on the device, so the page load itself may settle it before the resume; either way once */
  const r3 = J(B, `const t0 = ${r2.total}; const ok = runResume(); wkFlush(); const run = g.route.cm.run; const once = META.total - t0; wkFlush(); wkFlush();
    return { ok, owed: run.owed.length, once, twice: META.total - t0 };`);
  check("after a refresh the resumed run settles what was owed once", r3.ok && r3.owed === 0 && r3.once > 0 && r3.twice === r3.once, r3);
  const r4 = J(B, `const run = g.route.cm.run, key = run.paid[run.paid.length - 1], e = g.wkEv.find(x => x.mk === key);
    if (!e) return { err: 'no event', key };
    const t0 = META.total, replay = Object.assign({}, e, { k: e.k + ':replay' }); const r = wkSettle(replay);
    return { r, gain: META.total - t0, api: CampaignMap.settle(run, key).why };`);
  check("a replayed claim is refused by the map: no second payment", r4.r === true && r4.gain === 0 && r4.api === "already paid", r4);
  const r5 = J(B, `const keep = WKNET.on; WKNET.on = () => true; const before = g.route.cm.run.owed.length + g.route.cm.run.paid.length;
    const e = { t: 'room', k: g.runId + ':9:9:room', pr: 0, ps: [0], f: 3 }; mapOwe(e); WKNET.on = keep;
    return { same: g.route.cm.run.owed.length + g.route.cm.run.paid.length === before, mk: e.mk || null };`);
  check("a shared run keeps no map debt", r5.same && r5.mk === null, r5);
  check("no page errors", !A.errors.length && !B.errors.length, A.errors.concat(B.errors).slice(0, 3));
  const fails = checks.filter((x) => !x).length;
  console.log(fails ? "\n" + fails + " failed" : "\nall " + checks.length + " passed");
  A.close(); B.close(); process.exit(fails ? 1 : 0);
})();
