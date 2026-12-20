/* Audit 2 re-audit (BBI-Audit-2-Reaudit.md at 2b6bf7c): the five defects it found and the 07.90 coverage gap, in jsdom on an isolated
   device store (no real profile is touched). Each case starts from the audit's own counterexample.
     07.41 a boss room's payout and its opponent record are made by two producers (wkAreaWin, then riskBeat); alone they now settle in
           one write: a failed write saves neither and keeps both waiting, the retry saves both, once
     07.42 a payout whose writes keep failing is never thrown away (it used to be after 40 failures), and the waiting list keeps every
           unsettled credit (it used to keep the newest 64)
     07.43 a run's result counts once even after 64 other runs have been counted since (the full-id history keeps 64), through the
           real save path and after a reload
     16.46 33 competitive wins that no save holds yet all survive a reload (the waiting list used to keep the newest 32), and count once
     02.32 a hero's statuses travel with them on an invasion visit (MULTIPLAYER.md: one authoritative copy of build, health, cooldowns,
           status effects, wallet and bag): owners travel as seats and point at the same hero where they are; a burn whose owner stays
           behind keeps hurting with the amount its owner's build gave it
     07.90 an Arena milestone's hand, shown on the run's pick screen or a friend's, counts in the Duo rotation like an ordinary pick
   Run: NODE_PATH=<folder with jsdom and three@0.128.0> node tests/reaudit-defects.cjs [index.html] */
"use strict";
const fs = require("fs"), path = require("path");
const { makePage, sleep } = require("./net-lab.cjs");
const file = process.argv[2] || path.join(__dirname, "..", "index.html");
process.env.BUILD = process.env.BUILD || file;
const { lab } = require("./lab-kit.cjs");
const html = fs.readFileSync(file, "utf8").replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK");
const checks = [];
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 1200))); };
(async () => {
  const p = await makePage(file, "ra", { html });
  await sleep(200);
  const J = (body) => JSON.parse(p.ev("JSON.stringify((() => { " + body + " })())"));
  /* ---- 07.41: the audit's counterexample (the second write fails), then the first write failing ---- */
  const a1 = J(`startGame(1); while (g.ui === 'pick') choose(0);
    g.area = 'swarm'; g.roomN = 4; g.wkEv = []; const old = saveMeta, writes = [];
    saveMeta = function () { writes.push(META.wk.sk.slice(-2)); if (writes.length === 2) return false; return old(); };
    const prev = META.shards; wkAreaWin(false, true, false); saveMeta = old;
    return { writes: writes.length, shards: META.shards - prev, beat: META.risk.beat.indexOf('main:swarm') >= 0, waiting: wkPendList().map(e => e.k) }`);
  check("07.41 the audit's case: a boss room's payout and its opponent record settle in one write, both saved", a1.writes === 1 && a1.shards > 0 && a1.beat && !a1.waiting.length, a1);
  const a2 = J(`g.areasDone = (g.areasDone || []).concat(['x']); g.area = 'vault'; g.roomN = 4; g.wkEv = [];
    const old = saveMeta; let n = 0; saveMeta = function () { n++; if (n === 1) return false; return old(); };
    const prev = META.shards; wkAreaWin(false, true, false);
    const mid = { shards: META.shards - prev, beat: META.risk.beat.indexOf('main:vault') >= 0, waiting: wkPendList().map(e => e.t).sort().join(',') };
    const again = wkFlush(Infinity); saveMeta = old; wkFlush(Infinity);
    return { n, mid, again, shards: META.shards - prev, beat: META.risk.beat.indexOf('main:vault') >= 0, sk: META.wk.sk.filter(k => /:boss$|:rk:beat:main:vault$/.test(k) && k.indexOf(g.runId) === 0).length, waiting: wkPendList().length }`);
  check("07.41 a failed write saves neither the payout nor the defeat record, keeps both waiting; the retry saves both, once",
    a2.mid.shards === 0 && !a2.mid.beat && a2.mid.waiting === "boss,rk" && a2.again && a2.shards > 0 && a2.beat && a2.waiting === 0, a2);
  /* ---- 07.42: retries past 40 failures, and more than 64 waiting ---- */
  const b1 = J(`g.wkEv = []; WK_PEND = [{ t: 'room', ps: [0], k: 'retry:1:1:room', f: -1, wf: 1 }]; WK_FAIL = 50; const a = META.shards;
    for (let i = 0; i < 41; i++) wkFlush(Infinity);
    const mid = { pend: WK_PEND.length, done: WK_DONE.has('retry:1:1:room'), stored: JSON.parse(localStorage.getItem('bbi_wk_pend') || '[]').length };
    WK_FAIL = 0; wkFlush(Infinity);
    return { mid, gain: META.shards - a, pend: WK_PEND.length, done: WK_DONE.has('retry:1:1:room'), sk: META.wk.sk.includes('retry:1:1:room') }`);
  check("07.42 the audit's case: after 41 failed writes the payout still waits (on the device too), and the next good write pays it once",
    b1.mid.pend === 1 && !b1.mid.done && b1.mid.stored === 1 && b1.gain > 0 && b1.pend === 0 && b1.done && b1.sk, b1);
  const b2 = J(`WK_PEND = []; g.wkEv = Array.from({ length: 65 }, (_, i) => ({ t: 'room', ps: [0], k: 'many:1:' + i + ':room', wf: 1, f: -1 }));
    const o = wkPendList(); wkPendStore(); const st = JSON.parse(localStorage.getItem('bbi_wk_pend') || '[]');
    const r = { list: o.length, first: o[0].k, stored: st.length };
    const a = META.shards; WK_FAIL = 0; const ok = wkFlush(Infinity); r.ok = ok; r.paid = g.wkEv.filter(e => META.wk.sk.indexOf(e.k) >= 0).length; r.gain = META.shards - a;
    g.wkEv = []; wkPendStore(); return r`);
  check("07.42 the audit's case: 65 unsettled credits stay 65 on the list and on the device, and all 65 settle", b2.list === 65 && b2.first === "many:1:0:room" && b2.stored === 65 && b2.paid === 65, b2);
  const b3 = J(`g.wkEv = []; WK_PEND = []; const k = g.runId + ':7:7:'; g.wkEv.push({ t: 'room', k: k + 'room', pr: 0, ps: [0], f: -1 });
    WK_PEND = [{ t: 'room', ps: [0], k: 'older:1:1:room', f: -1, wf: 1 }]; WK_FAIL = 1; const ok = wkFlush(Infinity);
    const st = JSON.parse(localStorage.getItem('bbi_wk_pend') || '[]').map(e => e.k);
    WK_FAIL = 0; wkFlush(Infinity); return { ok, st, k: k + 'room', left: wkPendList().length }`);
  check("07.42 a new payout held behind an older one that still fails is kept on the device too", !b3.ok && b3.st.indexOf(b3.k) >= 0 && b3.st.indexOf("older:1:1:room") >= 0 && b3.left === 0, b3);
  /* ---- 07.43 ---- */
  const c1 = J(`let d = {}; for (let i = 0; i < 65; i++) d = CampaignMap.recordEnd(d, { runId: 'r' + i, end: 'win' }).save;
    const r = CampaignMap.recordEnd(d, { runId: 'r0', end: 'win' }), r64 = CampaignMap.recordEnd(d, { runId: 'r64', end: 'win' }), n = CampaignMap.recordEnd(d, { runId: 'fresh', end: 'win' });
    return [d.wins, r.save.wins, r.counted, r64.counted, n.counted, n.save.wins, d.ended.length, (d.endH || '').length]`);
  check("07.43 the audit's case: after 65 distinct wins a replay of the first counts nothing; a new run still counts", c1[0] === 65 && c1[1] === 65 && !c1[2] && !c1[3] && c1[4] && c1[5] === 66 && c1[6] === 64 && c1[7] === 65 * 9, c1);
  const c2 = J(`g.practice = false; if (g.route) g.route.test = false;
    const w0 = META.wins, first = g.runId; metaRunEnd(true);
    for (let i = 0; i < 70; i++) { g.runId = 'later' + i; metaRunEnd(true); }
    g.runId = first; metaRunEnd(true);
    return { gained: META.wins - w0, ended: META.ended.length, inList: META.ended.indexOf(first) >= 0, save: localStorage.getItem(SAVE_KEY), first }`);
  check("07.43 through the real save: 71 runs count 71 wins, and the first replayed after 70 others counts nothing", c2.gained === 71 && c2.ended === 64 && !c2.inList, { gained: c2.gained, ended: c2.ended });
  /* ---- 16.46 ---- */
  const d1 = J(`localStorage.removeItem(PF_PVP); META.pf = Personnel.blank(); for (let i = 0; i < 33; i++) pfMatch(true, 'duel', 'distinct-' + i);
    const before = META.pf.c.pvp; META.pf = Personnel.blank(); pfPvpApply();
    return [before, pfPvpList().length, META.pf.c.pvp]`);
  check("16.46 the audit's case: 33 unsaved competitive wins all survive a reload", d1[0] === 33 && d1[1] === 33 && d1[2] === 33, d1);
  const d2 = J(`for (let i = 0; i < 450; i++) pfMatch(true, 'duel', 'big-' + i); const n0 = META.pf.c.pvp, l0 = pfPvpList().length;
    const ok = saveMeta(); const l1 = pfPvpList().length; pfPvpApply(); return { n0, l0, ok, l1, n1: META.pf.c.pvp }`);
  check("16.46 483 waiting wins (more than the profile's 400 key history) all count once and leave the list after a save holds them", d2.n0 === 483 && d2.l0 === 483 && d2.ok && d2.l1 === 0 && d2.n1 === 483, d2);
  /* the audit's further cases: a failed encounter write and a backlog through a closed page; duplicate competitive delivery */
  /* recovery round: a run whose result counted is finished and settles nothing more (Y6), so this case plays in a run of its own (the
     page's last run id above is a finished one) */
  const e1 = J(`g.runId = 'e1run' + Date.now().toString(36); g.wkEv = []; WK_PEND = []; g.areasDone = (g.areasDone || []).concat(['y']); g.area = 'bullet'; g.roomN = 4; WK_FAIL = 999;
    const s0 = META.shards; wkAreaWin(false, true, false);
    for (let i = 0; i < 65; i++) g.wkEv.push({ t: 'room', ps: [0], k: g.runId + ':9:' + i + ':room', pr: 0, wf: 1, f: -1 });
    wkPendStore(); const pend = localStorage.getItem('bbi_wk_pend'), save = localStorage.getItem(SAVE_KEY);
    return { s0, n: JSON.parse(pend).length, pend, save, beat: META.risk.beat.indexOf('main:bullet') >= 0, run: g.runId }`);
  const d3 = J(`localStorage.removeItem(PF_PVP); META.pf = Personnel.blank(); pfMatch(true, 'duel', 'dup-1'); pfMatch(true, 'duel', 'dup-1'); pfMatch(true, 'duel', 'dup-2');
    const before = META.pf.c.pvp, list = localStorage.getItem(PF_PVP); return { before, list }`);
  check("no page errors (single page)", !p.errors.length, p.errors.slice(0, 3));
  p.close();
  /* ---- 07.43 after a reload: the saved fingerprints keep the replay out ---- */
  {
    const q = await makePage(file, "rb", { html, before: (w) => { w.localStorage.setItem("charmcrawl.save.v1", c2.save); } });
    await sleep(300);
    const r = JSON.parse(q.ev(`JSON.stringify((() => { const w0 = META.wins; startGame(1); while (g.ui === 'pick') choose(0); g.practice = false; if (g.route) g.route.test = false;
      g.runId = ${JSON.stringify(c2.first)}; metaRunEnd(true); const again = META.wins - w0; g.runId = 'brandnew'; metaRunEnd(true); return { w0, again, fresh: META.wins - w0 }; })())`));
    check("07.43 after a reload the old run's replay still counts nothing, a new run counts", r.w0 > 0 && r.again === 0 && r.fresh === 1, r);
    q.close();
  }
  {
    /* 07.41/07.42 after a closed page: the boss payout, its defeat record and a 65-credit backlog all settle once on the next load */
    const q = await makePage(file, "rc", { html, before: (w) => { w.localStorage.setItem("charmcrawl.save.v1", e1.save); w.localStorage.setItem("bbi_wk_pend", e1.pend); } });
    await sleep(300);
    const r = JSON.parse(q.ev(`JSON.stringify((() => { const run = ${JSON.stringify(e1.run)};
      return { gain: META.shards - ${e1.s0}, beat: META.risk.beat.indexOf('main:bullet') >= 0, sk: ${JSON.stringify(JSON.parse(e1.pend).map(e => e.k))}.filter(k => META.wk.sk.indexOf(k) >= 0).length,
        left: localStorage.getItem("bbi_wk_pend"), save: localStorage.getItem(SAVE_KEY), skn: META.wk.sk.length, sks: META.wk.sk.slice(-5), oldR: (META.wk.oldR || []).length }; })())`));
    check("07.41/07.42 a page closed after failed writes: the next load settles the boss payout, its defeat record and all 65 waiting credits",
      e1.n === 67 && !e1.beat && r.gain > 0 && r.beat && r.sk === 67 && r.left === null, { n: e1.n, gain: r.gain, beat: r.beat, sk: r.sk, left: r.left, skn: r.skn, sks: r.sks, oldR: r.oldR });
    q.close();
    const q2 = await makePage(file, "rd", { html, before: (w) => { w.localStorage.setItem("charmcrawl.save.v1", r.save); w.localStorage.setItem("bbi_wk_pend", e1.pend); } });
    await sleep(300);
    const r2 = JSON.parse(q2.ev(`JSON.stringify((() => ({ shards: META.shards, left: localStorage.getItem('bbi_wk_pend') }))())`));
    const was = JSON.parse(r.save).shards;
    check("07.41/07.42 the same waiting list delivered again on another load pays nothing twice", r2.shards === was && r2.left === null, { r2, was });
    q2.close();
  }
  {
    /* 16.46 duplicate delivery before and after a reload */
    const q = await makePage(file, "re", { html, before: (w) => { w.localStorage.setItem("bbi_pvp_pend", d3.list); } });
    await sleep(300);
    const r = JSON.parse(q.ev(`JSON.stringify((() => { const a = META.pf.c.pvp | 0; pfMatch(true, 'duel', 'dup-1'); pfMatch(true, 'duel', 'dup-2'); pfPvpApply(); const b = META.pf.c.pvp | 0; saveMeta(); pfPvpApply(); pfMatch(true, 'duel', 'dup-1'); return { a, b, c: META.pf.c.pvp | 0, list: pfPvpList().length }; })())`));
    check("16.46 the same win delivered twice before a reload and again after it counts once", d3.before === 2 && r.a === 2 && r.b === 2 && r.c === 2, { d3: d3.before, r });
    q.close();
  }
  {
    /* 07.43 both merge orders: this build's copy (fingerprints) and an older build's copy of the same profile (none), each loaded first */
    const A = JSON.parse(c2.save), B = JSON.parse(c2.save); delete B.endH; B.at = A.at + 5; B.wk.rev = A.wk.rev + 1;
    for (const [first, second, nm] of [[A, B, "this build's copy first"], [B, A, "the older build's copy first"]]) {
      const q = await makePage(file, "rf", { html, before: (w) => { w.localStorage.setItem("charmcrawl.save.v1", JSON.stringify(first)); } });
      await sleep(300);
      const r = JSON.parse(q.ev(`JSON.stringify((() => { mergeSave(${JSON.stringify(second)}); const w0 = META.wins; startGame(1); while (g.ui === 'pick') choose(0); g.practice = false; if (g.route) g.route.test = false;
        g.runId = ${JSON.stringify(c2.first)}; metaRunEnd(true); const again = META.wins - w0; g.runId = 'later3'; metaRunEnd(true); return { w0, again, old: META.wins - w0 }; })())`));
      check("07.43 merging, " + nm + ": a replay of a run counted long ago counts nothing; a run already in the ended list counts nothing", r.w0 > 0 && r.again === 0 && r.old === 0, r);
      q.close();
    }
  }
  {
    /* 06.15: a map merchant's first stock comes from its node's seed in a shared run too; each hero their own stream; the main rolls untouched */
    const q = await makePage(file, "rg", { html, local: { bbi_route: "map" } });
    await sleep(200);
    const r = JSON.parse(q.ev(`JSON.stringify((() => { startGame(1); let n = 0; while (g.ui === 'pick' && n++ < 20) choose(0);
      const R = g.route; const i = R.stops.findIndex(S => S.t === 'merchant' && Number.isInteger(S.seed)); if (i < 0) return { err: 'no merchant' };
      R.at = i; const S = R.stops[i];
      const roll = () => { const a = RW.s, b = RP.s; g.stock = null; rollStock(); const out = g.stock.map(it => it.t + ':' + it.id).join(','); return { out, same: RW.s === a && RP.s === b }; };
      const solo = roll(), solo2 = roll();
      const on = WKNET.on, idx = WKNET.idx, p0 = g.p; let who = 0;
      WKNET.on = () => true; WKNET.idx = () => who;
      let host, host2, friend, friend2;
      try { host = roll(); host2 = roll(); who = 1; friend = roll(); friend2 = roll(); } finally { WKNET.on = on; WKNET.idx = idx; }
      return { seed: S.seed, solo, solo2, host, host2, friend, friend2, sd: mapStockSeed() };
    })())`));
    check("06.15 a shared run's merchant draws its first stock from the node's seed: the first hero's matches the solo stock, every draw repeats, the main rolls are untouched",
      !r.err && r.solo.out === r.solo2.out && r.host.out === r.solo.out && r.host2.out === r.host.out && r.solo.same && r.host.same && r.friend.same, r);
    check("06.15 another hero in the shared run gets their own stream from the same node (repeats, and differs from the first hero's)",
      !r.err && r.friend.out === r.friend2.out && r.friend.out !== r.host.out, r);
    q.close();
  }
  /* ---- 02.32: statuses through an invasion note (the real match lab) ---- */
  {
    const T = await lab("teams", 4, { sh: 1 });
    T.L("L.clearUi()");
    T.L(`L.reach(L.at(0, () => {
      const a = L.hero(0), b = L.hero(2); b.team = 9; for (const k of HERO_ST) delete b[k]; b.hp = b.maxHp = 400; b.down = false; b.dead = false; b.iframe = 0;
      withP(a, () => famHit(b, 'ember', 10)); b.slowT = 2; b.slow = 0.3; b.slowOwner = a; b.chilled = true; b.markT = 3; b.markOwner = a; b.stBy = a;
      const x = RS.T.blob(b), o = {};
      o.hs = x.hs; o.st = Object.keys(x.st).filter(k => HERO_ST.indexOf(k) >= 0);
      const burn = b.burn, burnT = b.burnT;
      /* arrival where the owner is: the note's owner seat points at the same hero */
      RS.T.put(b, JSON.parse(JSON.stringify(x)));
      o.here = { burn: b.burn === burn, burnT: b.burnT === burnT, owner: b.burnOwner === a, slowOwner: b.slowOwner === a, mark: b.markT === 3, markOwner: b.markOwner === a, stBy: b.stBy === a, d: b.burnD === undefined, chilled: b.chilled };
      /* arrival where the owner is not (a seat no hero here holds): the burn keeps its owner's amount and hurts on its own */
      const y = JSON.parse(JSON.stringify(x)); y.hs = y.hs || {}; for (const k of HERO_ST_OWN) if (y.hs[k]) y.hs[k].s = 3;
      RS.T.put(b, y); b.burnT = 3; b.burnTick = 0.01;
      o.away = { owner: b.burnOwner === undefined, d: b.burnD, burn: b.burn, hp: b.hp };
      window.__ra = o;
    }))`);
    T.L("L.step(240)");
    const r = T.J("(() => { const o = window.__ra; const b = L.read(0, () => { const b = L.hero(2); return { hp: b.hp, burn: b.burn | 0, down: !!b.down }; }); o.after = b; return o; })()");
    check("02.32 the note carries the statuses: burn, slow, chill and mark, with their owners as seats and the burn's amount",
      r.hs && r.hs.burn > 0 && r.hs.burnOwner && r.hs.burnOwner.s === 0 && r.hs.slowOwner && r.hs.markOwner && r.hs.stBy && r.hs.markT === 3 && r.hs.chilled === true && r.hs.burnD > 0 && r.st.length === 0, r.hs);
    check("02.32 arriving where the owner is: the same statuses, pointing at the same hero, ticking with the owner's live build",
      Object.values(r.here).every((v) => v === true), r.here);
    check("02.32 arriving where the owner is not: the burn keeps its amount and still hurts until it wears off",
      r.away.owner && r.away.d > 0 && r.away.burn > 0 && r.after.hp < r.away.hp && r.after.burn === 0, { away: r.away, after: r.after });
    check("no page errors (match lab)", !T.P.errors.length, T.P.errors.slice(0, 3));
    T.P.close();
  }
  /* ---- 02.32 through a real visit and return (Duel: two runs; the visitor takes a slot in the other run, not their home seat's) ---- */
  {
    const { L, J, P } = await lab("duel", 2);
    const { AID } = require("./lab-kit.cjs");
    L("L.step(20)"); L("L.clearUi()");
    L(`(${AID.gold(0, 100)}, ${AID.gold(1, 100)}, ${AID.sturdy(0, 0)}, ${AID.sturdy(1, 1)}, L.reach(L.f2()))`);
    L(`(${AID.shop(0)}, L.reach(L.f2()))`); L("L.cmd(0, ['T', 0, 0]), L.step(6)"); L("L.clearUi()");
    L("L.cmd(0, ['V', 1, 0])");
    const there = J("L.until(() => RS.wid === 1 && !!L.hero(0) && !RS.lp.mwOut, 400)");
    /* in P2's run P2 burns P1, and P1 burns and marks P2 */
    L(`L.reach(L.at(1, () => { const a = L.hero(0), b = L.hero(1); a.iframe = b.iframe = 0; a.dashI = b.dashI = 0;
      withP(b, () => famHit(a, 'ember', 10)); withP(a, () => famHit(b, 'ember', 10)); a.burnT = b.burnT = 4; a.burnTick = b.burnTick = 0.4; b.markT = 3; b.markOwner = a;
      window.__v = { slotA: RS.gs.findIndex(sl => sl && sl.pl === a), aBy: a.burnOwner && a.burnOwner.seat, bBy: b.burnOwner && b.burnOwner.seat, aHp: a.hp, bHp: b.hp }; }))`);
    const v0 = J("window.__v");
    L("L.cmd(0, ['R', 0, 0])");
    const home = J("L.until(() => RS.wid === 0 && !RS.lp.mwOut, 400)");
    const arr = J(`({ burn: g.p.burn | 0, burnT: +(g.p.burnT || 0).toFixed(2), owner: g.p.burnOwner ? 'seat ' + g.p.burnOwner.seat : null, d: g.p.burnD, hp: g.p.hp })`);
    const left = J(`L.read(1, () => { const b = L.hero(1); return { burn: b.burn | 0, owner: b.burnOwner ? 'seat ' + b.burnOwner.seat : null, d: b.burnD, mark: b.markOwner ? 'seat ' + b.markOwner.seat : null, hp: b.hp, p1: g.ps.some(q => q.seat === 0) }; })`);
    L("L.step(300), L.settle()");
    const later = J(`({ me: { burn: g.p.burn | 0, hp: g.p.hp }, p2: L.read(1, () => { const b = L.hero(1); return { burn: b.burn | 0, hp: b.hp }; }) })`);
    check("02.32 real visit: P1 arrives in P2's run in a slot of that run, and both burns are on", there && v0.slotA >= 0 && v0.aBy === 1 && v0.bBy === 0, v0);
    check("02.32 real return: P1 is home still burning (the time left only as far down as the trip took), owned by a hero not here, with P2's amount",
      home && arr.burn > 0 && arr.burnT > 0 && arr.burnT < 4 && arr.owner === null && arr.d > 0, arr);
    check("02.32 the burn P1 left on P2 stays in P2's run with P1's amount, the mark no longer points at a hero who left", left.burn > 0 && left.owner === null && left.d > 0 && left.mark === null && !left.p1, left);
    check("02.32 both burns keep hurting on their own side and then wear off", later.me.hp < arr.hp && later.me.burn === 0 && later.p2.hp < left.hp && later.p2.burn === 0, { arr, left, later });
    check("no page errors (duel lab)", !P.errors.length, P.errors.slice(0, 3));
    P.close();
  }
  /* ---- 07.90: an Arena milestone's hand counts in the Duo rotation ---- */
  {
    const T = await lab("arena", 2, {});
    T.L("L.clearUi()");
    T.L(`L.reach(L.at(0, () => {
      const A = g.arn, D = DUOS[0], P = POWERS.filter(x => !x.duo).slice(0, 2), list = [D].concat(P);
      for (const s of [0, 1]) withP(L.hero(s), () => { g.syn.duoSeen = {}; });
      A.pq[0].push({ src: 'room1', list: list.slice() }); A.pq[1].push({ src: 'room1', list: list.slice() });
      g.ui = null; g.trans = 0; RS.T.arPicks();
      window.__r90 = { pair: D.pair, id: D.id, host: withP(L.hero(0), () => JSON.stringify(g.syn.duoSeen)), friend: withP(L.hero(1), () => JSON.stringify(g.syn.duoSeen)), ui: g.ui, gp: !!(L.hero(1).nx && L.hero(1).nx.gpick) };
    }))`);
    const r = T.J("window.__r90");
    const has = (t) => { try { const o = JSON.parse(t); return Object.values(o).some((l) => l.indexOf(r.id) >= 0) || Object.keys(o).length === 0 && false; } catch (e) { return false; } };
    check("07.90 the Arena hand shown on the host's pick screen and on the friend's counts the Duo as seen for each of them",
      r.ui === "pick" && r.gp && has(r.host) && has(r.friend), r);
    check("no page errors (arena lab)", !T.P.errors.length, T.P.errors.slice(0, 3));
    T.P.close();
  }
  const bad = checks.filter((x) => !x).length;
  console.log(bad ? bad + " FAILED" : "ALL OK (" + checks.length + ")");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
