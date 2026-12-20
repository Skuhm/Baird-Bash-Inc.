/* Audit 2 follow-up (BBI-Audit-2-Followup.md at 24a696c): its three counterexamples X1 to X3, exactly as given, then the boundaries,
   reloads, merge orders and failure combinations around each. jsdom, on isolated device stores (no real profile is touched).
     X1 07.41 a boss payout and its defeat record whose write failed are recovered after a reload; a failed second recovery write used
              to save the payout without the record (they were retried one event per write)
     X2 07.43 a save from an older build with 64 counted run ids: the oldest left the full-id list before it was fingerprinted, so its
              replay counted again
     X3 16.46 401 competitive wins waiting for a save, then the first one delivered again: the profile's key history keeps 400, so the
              repeat counted (402 for 401)
   A reload is a new page on the stores the last page left. Save failures on a reloaded page come from a test-only hook added to the
   served copy (window.__saveFail, read at the top of saveMeta); the game itself is unchanged by it.
   Run: NODE_PATH=<folder with jsdom and three@0.128.0> node tests/followup-defects.cjs [index.html] */
"use strict";
const fs = require("fs"), path = require("path");
const { makePage, sleep } = require("./net-lab.cjs");
const file = process.argv[2] || path.join(__dirname, "..", "index.html");
process.env.BUILD = process.env.BUILD || file;
const SAVE = "charmcrawl.save.v1", PEND = "bbi_wk_pend", PVP = "bbi_pvp_pend";
const src = fs.readFileSync(file, "utf8").replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK");
const HOOK_AT = "function saveMeta() {\n";
if (src.indexOf(HOOK_AT) < 0) throw Error("saveMeta not found");
const html = src.replace(HOOK_AT, HOOK_AT + "  if (typeof window !== 'undefined' && window.__saveFail && window.__saveFail()) return false;   // test-only hook\n");
const checks = [];
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 1500))); };
let pageN = 0;
/* a page on the given stores; fail: the indices (1-based) of the saves to refuse, from the page's first save */
async function page(store, fail) {
  const plan = new Set(fail || []);
  const p = await makePage(file, "fd" + pageN++, { html, before: (w) => {
    let n = 0; w.__saveN = () => n; w.__saveFail = () => { n++; return plan.has(n); };
    for (const [k, v] of Object.entries(store || {})) if (v !== null && v !== undefined) w.localStorage.setItem(k, v);
  } });
  await sleep(250);
  p.J = (body) => JSON.parse(p.ev("JSON.stringify((() => { " + body + " })())"));
  p.store = () => p.J(`return { [${JSON.stringify(SAVE)}]: localStorage.getItem(${JSON.stringify(SAVE)}), [${JSON.stringify(PEND)}]: localStorage.getItem(${JSON.stringify(PEND)}), [${JSON.stringify(PVP)}]: localStorage.getItem(${JSON.stringify(PVP)}) }`);
  return p;
}
const errs = [];
const done = (p) => { if (p.errors.length) errs.push(...p.errors.slice(0, 2)); p.close(); };

(async () => {
  /* ======================= X1 ======================= */
  /* the audit's steps 1 and 2: a fresh solo game, opening picks, Mothlight Hollow's boss room; every save refused during the payout */
  const p0 = await page({});
  const s1 = p0.J(`startGame(1); while (g.ui === 'pick') choose(0);
    g.area = 'swarm'; g.roomN = 4; g.wkEv = []; const old = saveMeta; saveMeta = () => false;
    const s0 = META.shards; wkAreaWin(false, true, false); saveMeta = old;
    const pend = JSON.parse(localStorage.getItem('bbi_wk_pend') || '[]');
    return { shards: META.shards - s0, s0, types: pend.map(e => e.t).sort().join(','), beat: META.risk.beat.indexOf('main:swarm') >= 0, run: g.runId }`);
  check("X1 steps 1-2: the refused payout leaves 0 shards, no defeat record, and both boss and rk waiting on the device",
    s1.shards === 0 && !s1.beat && s1.types === "boss,rk", s1);
  const st1 = p0.store(); done(p0);
  const read = (p) => p.J(`return { shards: META.shards, beat: META.risk.beat.indexOf('main:swarm') >= 0, pend: JSON.parse(localStorage.getItem('bbi_wk_pend') || '[]').map(e => e.t).sort().join(','),
    sk: META.wk.sk.filter(k => /:boss$|:rk:beat:main:swarm$/.test(k)).length, writes: window.__saveN(), saved: (() => { const d = JSON.parse(localStorage.getItem(${JSON.stringify(SAVE)}) || '{}'); return { shards: d.shards | 0, beat: !!(d.risk && d.risk.beat && d.risk.beat.indexOf('main:swarm') >= 0) }; })() }`);
  const s0 = s1.s0;
  /* step 3: reload, the first recovery save allowed and only the second refused */
  const p1 = await page(st1, [2]);
  const r1 = read(p1);
  const both = (r) => (r.saved.shards > s0) === r.saved.beat && (r.shards > s0) === r.beat;   // in memory and in the save: both or neither
  check("X1 the audit's step 3: after the reload with the second recovery save refused, the payout and its record are saved together (both or neither), never 30 shards without the record",
    both(r1) && r1.beat && r1.shards > s0 && r1.pend === "" && r1.sk === 2, r1);
  const st2 = p1.store(); done(p1);
  /* the record and the payout again on another load: nothing paid twice */
  const p2 = await page(st2);
  const r2 = read(p2); done(p2);
  check("X1 another load after that pays nothing twice", r2.shards === r1.shards && r2.beat && r2.pend === "", { r1: r1.shards, r2 });
  /* either failure: the first recovery save refused, closed, then every save allowed */
  for (const [nm, fail] of [["the first recovery save refused", [1]], ["every recovery save refused", [1, 2, 3, 4, 5, 6]], ["the first two refused", [1, 2]]]) {
    const pa = await page(st1, fail);
    const ra = read(pa); const sta = pa.store(); done(pa);
    const pb = await page(sta);
    const rb = read(pb); const stb = pb.store(); done(pb);
    const pc = await page(stb);
    const rc = read(pc); done(pc);
    check("X1 " + nm + ", page closed after each attempt: neither saved and both still waiting, then both saved once on the next load, and nothing more after",
      both(ra) && !ra.saved.beat && ra.pend === "boss,rk" && both(rb) && rb.beat && rb.pend === "" && rb.sk === 2 && rc.shards === rb.shards && rc.pend === "",
      { ra, rb: { shards: rb.shards, beat: rb.beat, pend: rb.pend, sk: rb.sk }, rc: { shards: rc.shards, pend: rc.pend } });
  }

  /* adjacent: the live queue, an encounter's events apart in the queue with the second write refused; a shared run's confirmed step falling
     between an encounter's events; a save that lands while the device's waiting list cannot be rewritten */
  {
    const q = await page({});
    const a = q.J(`startGame(1); while (g.ui === 'pick') choose(0); g.wkEv = []; WK_PEND = []; const R = g.runId, s0 = META.shards;
      g.wkEv.push({ t: 'boss', z: 'swarm', d: 0, k: R + ':5:4:boss', pr: 0, ps: [0], f: -1 }, { t: 'room', c: 0, k: R + ':5:2:room', pr: 0, ps: [0], f: -1 },
        { t: 'rk', id: 'beat:main:swarm', x: 'beat:main:swarm', k: R + ':5:4:rk:beat:main:swarm', pr: 0, ps: [0], f: -1 });
      let n = 0; window.__saveFail = () => ++n === 2; const ok = wkFlush(Infinity); window.__saveFail = null;
      const boss = META.wk.sk.indexOf(R + ':5:4:boss') >= 0, rk = META.wk.sk.indexOf(R + ':5:4:rk:beat:main:swarm') >= 0;
      return { ok, boss, rk, writes: n }`);
    check("X1 adjacent, the live queue: a boss payout and its record with another room's payout between them, second write refused: the pair saved together or not at all",
      a.boss === a.rk, a);
    const b = q.J(`g.wkEv = []; WK_PEND = []; const R = g.runId; const on = WKNET.on, cf = WKNET.conf, me = WKNET.me;
      WKNET.on = () => true; WKNET.me = () => 0;
      g.wkEv.push({ t: 'boss', z: 'vault', d: 0, k: R + ':6:4:boss', pr: 0, ps: [0], f: 10 }, { t: 'rk', id: 'beat:main:vault', x: 'beat:main:vault', k: R + ':6:4:rk:beat:main:vault', pr: 0, ps: [0], f: 12 });
      wkFlush(11); const mid = [META.wk.sk.indexOf(R + ':6:4:boss') >= 0, META.wk.sk.indexOf(R + ':6:4:rk:beat:main:vault') >= 0];
      wkFlush(13); const end = [META.wk.sk.indexOf(R + ':6:4:boss') >= 0, META.wk.sk.indexOf(R + ':6:4:rk:beat:main:vault') >= 0];
      WKNET.on = on; WKNET.conf = cf; WKNET.me = me; g.wkEv = []; return { mid, end }`);
    check("X1 adjacent, a shared run: an encounter whose events straddle the confirmed step waits whole, then settles whole",
      !b.mid[0] && !b.mid[1] && b.end[0] && b.end[1], b);
    /* the save lands, then the waiting list cannot be rewritten (storage refuses it) and the page closes */
    const c = q.J(`g.wkEv = []; WK_PEND = []; const R = g.runId + 'x', s0 = META.shards;
      const L = [{ t: 'boss', z: 'drum', d: 0, k: R + ':7:4:boss', pr: 0, ps: [0], f: -1, wf: 1 }, { t: 'rk', id: 'beat:main:drum', x: 'beat:main:drum', k: R + ':7:4:rk:beat:main:drum', pr: 0, ps: [0], f: -1, wf: 1 }];
      localStorage.setItem('bbi_wk_pend', JSON.stringify(L)); WK_PEND = L.map(e => Object.assign({}, e));
      const S = Object.getPrototypeOf(localStorage), rm = S.removeItem, set = S.setItem;
      S.removeItem = function (k) { if (k === 'bbi_wk_pend') throw Error('refused'); return rm.call(this, k); };
      S.setItem = function (k, v) { if (k === 'bbi_wk_pend') throw Error('refused'); return set.call(this, k, v); };
      wkFlush(Infinity); S.removeItem = rm; S.setItem = set;
      return { gain: META.shards - s0, left: localStorage.getItem('bbi_wk_pend') !== null }`);
    const stc = q.store(); done(q);
    const q2 = await page(stc);
    const c2 = q2.J(`return { shards: META.shards, left: localStorage.getItem('bbi_wk_pend') }`);
    const was = JSON.parse(stc[SAVE]).shards;
    done(q2);
    check("X1 adjacent: the save lands but the device's waiting list cannot be cleared; the next load finds both already settled and pays nothing again",
      c.gain > 0 && c.left && c2.shards === was && c2.left === null, { c, c2, was });
  }

  /* ======================= X2 ======================= */
  /* the audit's case through the game's own module, and through a save from an older build loaded by the page */
  const legacy = (n, pre) => { const ids = Array.from({ length: n }, (_, i) => (pre || "old") + i); return { runs: n, wins: n, ended: ids, total: 0, shards: 0, ups: {} }; };
  const pm = await page({});
  const x2 = pm.J(`const d = ${JSON.stringify(legacy(64))};
    const a = CampaignMap.recordEnd(d, { runId: 'NEW', end: 'win' }), b = CampaignMap.recordEnd(a.save, { runId: 'old0', end: 'win' });
    return { afterNew: a.save.wins, afterReplay: b.save.wins, counted: b.counted }`);
  check("X2 the audit's case: 64 legacy wins old0..old63 with no fingerprints, count NEW, replay old0: 65 and not counted",
    x2.afterNew === 65 && x2.afterReplay === 65 && !x2.counted, x2);
  /* 63, 64 and 65 legacy ids; every old id replayed after the new one */
  const x2b = pm.J(`const out = [];
    for (const n of [63, 64, 65, 66, 130]) {
      const ids = Array.from({ length: n }, (_, i) => 'old' + i), d = { runs: n, wins: n, ended: ids.slice() };
      let s = CampaignMap.recordEnd(d, { runId: 'NEW', end: 'win' }).save;
      let again = 0; for (const id of ids) { const r = CampaignMap.recordEnd(s, { runId: id, end: 'win' }); if (r.counted) again++; s = r.save; }
      out.push({ n, wins: s.wins, again });
    }
    return out`);
  check("X2 63, 64, 65, 66 and 130 legacy ids (more than the list keeps): after a new win no old id counts again", x2b.every((x) => x.again === 0 && x.wins === Math.min(x.n, 1e9) + 1), x2b);
  done(pm);
  /* through the page: an older build's save with 64 ids loaded, a new run won, then the oldest replayed, in this page and after a reload */
  for (const n of [63, 64, 65]) {
    const pl = await page({ [SAVE]: JSON.stringify(legacy(n)) });
    const r = pl.J(`const w0 = META.wins; startGame(1); while (g.ui === 'pick') choose(0); g.practice = false; if (g.route) g.route.test = false;
      g.runId = 'NEW'; metaRunEnd(true); const w1 = META.wins; g.runId = 'old0'; metaRunEnd(true); g.runId = 'old' + ${n - 1}; metaRunEnd(true);
      return { w0, w1, w2: META.wins }`);
    const stl = pl.store(); done(pl);
    const pr = await page(stl);
    const r2 = pr.J(`const w0 = META.wins; startGame(1); while (g.ui === 'pick') choose(0); g.practice = false; if (g.route) g.route.test = false;
      for (let i = 0; i < ${n}; i++) { g.runId = 'old' + i; metaRunEnd(true); } g.runId = 'NEW'; metaRunEnd(true); return { w0, w1: META.wins }`);
    done(pr);
    check("X2 through the page, an older build's save with " + n + " counted ids: a new win counts, the oldest and newest old ids replayed count nothing, and after a reload no old id or the new one counts",
      r.w0 === n && r.w1 === n + 1 && r.w2 === n + 1 && r2.w0 === n + 1 && r2.w1 === n + 1, { r, r2 });
  }
  /* both merge orders: this build's copy (fingerprints, the new run) and the older build's copy (64 ids, none), each loaded first */
  {
    const pn = await page({ [SAVE]: JSON.stringify(legacy(64)) });
    pn.J(`startGame(1); while (g.ui === 'pick') choose(0); g.practice = false; if (g.route) g.route.test = false; g.runId = 'NEW'; metaRunEnd(true); return 1`);
    const mine = JSON.parse(pn.store()[SAVE]); done(pn);
    const older = legacy(64); older.at = (mine.at || 0) + 10;
    for (const [first, second, nm] of [[mine, older, "this build's copy first"], [older, mine, "the older build's copy first"]]) {
      const q = await page({ [SAVE]: JSON.stringify(first) });
      const r = q.J(`mergeSave(${JSON.stringify(second)}); const w0 = META.wins; startGame(1); while (g.ui === 'pick') choose(0); g.practice = false; if (g.route) g.route.test = false;
        let again = 0; for (const id of ['old0', 'old1', 'old63', 'NEW']) { const a = META.wins; g.runId = id; metaRunEnd(true); if (META.wins > a) again++; }
        return { w0, again }`);
      done(q);
      check("X2 merging, " + nm + ": old0, old1, old63 and NEW replayed count nothing", r.w0 === 65 && r.again === 0, r);
    }
  }

  /* ======================= X3 ======================= */
  const px = await page({});
  const x3 = px.J(`localStorage.removeItem(PF_PVP); META.pf = Personnel.blank();
    for (let i = 0; i < 401; i++) pfMatch(true, 'duel', 'win-' + i);
    const n401 = META.pf.c.pvp | 0; pfMatch(true, 'duel', 'win-0'); const rep = META.pf.c.pvp | 0;
    const ok = saveMeta(); const left = pfPvpList().length; return { n401, rep, ok, left, after: META.pf.c.pvp | 0 }`);
  check("X3 the audit's case: 401 distinct waiting wins, the first delivered again before a save: 401, and 401 after the save empties the list",
    x3.n401 === 401 && x3.rep === 401 && x3.ok && x3.left === 0 && x3.after === 401, x3);
  done(px);
  /* 399, 400, 401 and 483: the repeat before the save, after the save, and after a reload, in both places */
  for (const n of [399, 400, 401, 483]) {
    const q = await page({});
    const a = q.J(`localStorage.removeItem(PF_PVP); META.pf = Personnel.blank();
      for (let i = 0; i < ${n}; i++) pfMatch(true, 'duel', 'w' + i);
      pfMatch(true, 'duel', 'w0'); pfMatch(true, 'duel', 'w' + ${n - 1}); const before = META.pf.c.pvp | 0;
      const pendBefore = pfPvpList().length; saveMeta(); pfMatch(true, 'duel', 'w0'); pfMatch(true, 'duel', 'w' + ${Math.floor(n / 2)});
      return { before, pendBefore, afterSave: META.pf.c.pvp | 0, left: pfPvpList().length }`);
    const st = q.store(); done(q);
    const q2 = await page(st);
    const b = q2.J(`const a = META.pf.c.pvp | 0; for (const i of [0, 1, ${n - 1}, ${Math.floor(n / 2)}]) pfMatch(true, 'duel', 'w' + i); return { a, b: META.pf.c.pvp | 0 }`);
    done(q2);
    check("X3 " + n + " waiting wins: repeats before the save, after it, and after a reload all count nothing (" + n + " throughout)",
      a.before === n && a.pendBefore === n && a.afterSave === n && a.left === 0 && b.a === n && b.b === n, { a, b });
  }
  /* repeats delivered while the list waits through a reload (no save in between), then a save */
  {
    const q = await page({});
    q.J(`localStorage.removeItem(PF_PVP); META.pf = Personnel.blank(); for (let i = 0; i < 401; i++) pfMatch(true, 'duel', 'z' + i); return 1`);
    const st = q.store(); st[SAVE] = null; done(q);   // no save held them: the page closed first
    const q2 = await page(st);
    const r = q2.J(`const a = META.pf.c.pvp | 0; pfMatch(true, 'duel', 'z0'); pfMatch(true, 'duel', 'z400'); const b = META.pf.c.pvp | 0; saveMeta(); pfMatch(true, 'duel', 'z0'); return { a, b, c: META.pf.c.pvp | 0, left: pfPvpList().length }`);
    const st2 = q2.store(); done(q2);
    const q3 = await page(st2);
    const r3 = q3.J(`const a = META.pf.c.pvp | 0; pfMatch(true, 'duel', 'z0'); pfMatch(true, 'duel', 'z200'); return { a, b: META.pf.c.pvp | 0 }`);
    done(q3);
    check("X3 401 wins waiting through a closed page: applied once on the next load, repeats there count nothing, and after its save and another reload still 401",
      r.a === 401 && r.b === 401 && r.c === 401 && r.left === 0 && r3.a === 401 && r3.b === 401, { r, r3 });
  }

  /* adjacent: a profile from an older build with 400 counted keys and no fingerprints; two copies joined; a secret Manager's fight
     key after 64 later fights; the run-end fingerprint cap, measured (documented, not changed) */
  {
    const q = await page({});
    const r = q.J(`const ids = Array.from({ length: 400 }, (_, i) => 'c:pvp:mold' + i + ':duel');
      META.pf = Personnel.clean({ c: { pvp: 400 }, ids }); localStorage.removeItem(PF_PVP);
      for (let i = 0; i < 5; i++) pfMatch(true, 'duel', 'fresh' + i); const a = META.pf.c.pvp;
      pfMatch(true, 'duel', 'old0'); pfMatch(true, 'duel', 'old399'); const b = META.pf.c.pvp;
      let A = Personnel.blank(), B = Personnel.blank();
      for (let i = 0; i < 450; i++) A = Personnel.bump(A, 'pvp', 1, 'a' + i).prof; for (let i = 0; i < 450; i++) B = Personnel.bump(B, 'pvp', 1, 'b' + i).prof;
      const M1 = Personnel.merge(A, B, 'a'), M2 = Personnel.merge(B, A, 'b');
      const rep = (M) => ['a0', 'a449', 'b0', 'b449'].filter(k => Personnel.bump(M, 'pvp', 1, k).counted).length;
      let P = Personnel.blank(), n = 0; for (let i = 0; i < 70; i++) { const x = Personnel.settle(P, 'impostor', 'fight' + i); P = x.prof; if (x.counted) n++; }
      const smAgain = Personnel.settle(P, 'impostor', 'fight0').counted;
      return { a, b, rep1: rep(M1), rep2: rep(M2), n, smAgain }`);
    check("X3 adjacent: an older build's profile with 400 counted keys keeps them counted after new ones push them out of the full list",
      r.a === 405 && r.b === 405, r);
    check("X3 adjacent: two copies of the profile joined in either order keep every key counted in either (450 + 450)", r.rep1 === 0 && r.rep2 === 0, r);
    check("X3 adjacent: a secret Manager fight settled again after 64 later fights pays nothing (its list keeps 64)", r.n === 70 && !r.smAgain, r);
    const cap = q.J(`let d = { runs: 0, wins: 0, ended: [] }; for (let i = 0; i < 10002; i++) d = CampaignMap.recordEnd(d, { runId: 'cap' + i, end: 'win' }).save;
      return { wins: d.wins, kept: d.endH.length / 9, first: CampaignMap.recordEnd(d, { runId: 'cap0', end: 'win' }).counted, second: CampaignMap.recordEnd(d, { runId: 'cap1', end: 'win' }).counted, third: CampaignMap.recordEnd(d, { runId: 'cap2', end: 'win' }).counted, bytes: JSON.stringify(d).length }`);
    console.log("NOTE run-end fingerprint cap (documented, unchanged): after 10,002 counted runs " + cap.kept + " fingerprints are kept (" + cap.bytes + " bytes of save); the replays of the two oldest runs count again: " + cap.first + ", " + cap.second + "; the third oldest: " + cap.third);
    done(q);
  }

  check("no page errors", !errs.length, errs.slice(0, 4));
  const ok = checks.every(Boolean);
  console.log((ok ? "ALL PASS " : "FAILED ") + checks.filter(Boolean).length + "/" + checks.length);
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
