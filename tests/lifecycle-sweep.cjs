/* Audit 2 follow-up: settlement and exactly-once credit as one lifecycle, swept rather than spot-checked (V, Dec 19: no separate breaker
   pass later, so the attacking is done here). One design is under test: an encounter's credits are saved together or not at all, and every
   credit counts once, ever, across the device's waiting lists (Workshop payouts, competitive wins), the profile, pruning, reload, recovery,
   merging, migration from older saves and every retention limit. jsdom on isolated device stores; no real profile is touched.

     A  crash: one play-through (a room payout, a boss payout with its defeat record, the run's result, competitive wins, a save) is traced
        write by write; for the state left after every single write the page "dies" and a new page recovers, the whole play-through is
        delivered again, then two more reloads. Every state seen must be atomic, and the end must be exactly the clean result.
     B  refusal: the same play-through with each write refused in turn (storage refuses it; a refused profile save is a failed save).
     C  stacked: a refused write, then a refused write in the recovery page as well, and a crash during recovery; then two clean loads.
     D  waiting competitive wins around the limits that mattered (32, 33, 400, 401, 402, 483), crashed after the writes at each boundary,
        on a profile whose key history is already full, with every win delivered again and two reloads.
     E  migration: saves written by the real older builds (0b4b95c, before run fingerprints; 24a696c, the follow-up audit's base) with
        63, 64 and 65 counted runs, 32 to 402 waiting wins, 400 saved wins and a boss payout still waiting, loaded by this build with its
        first saves refused or crashed, everything delivered again, two reloads. What an older build had already forgotten itself is
        counted and reported, never blamed on the migration.
     F  fingerprint limits: 9,999 to 10,065 counted runs and profile keys: since the recovery round (Y6) nothing is forgotten, the oldest
        included; collisions measured. (Before it, exactly the oldest beyond 10,000 were forgotten.)
     G  retention and resume: a run resumed after its payout keys left the full list (600) or its id left the retired-run list (300); the
        profile's other bounded ledgers (custodian runs 32, Manager fights 64, Mystery grants 256, the Assignment tally 128).
   Run: NODE_PATH=<jsdom, three@0.128.0> node tests/lifecycle-sweep.cjs [index.html]   (SECTIONS=A,B,... to run some) */
"use strict";
const fs = require("fs"), path = require("path");
const { makePage, sleep } = require("./net-lab.cjs");
const file = process.argv[2] || path.join(__dirname, "..", "index.html");
process.env.BUILD = process.env.BUILD || file;
const ONLY = (process.env.SECTIONS || "A,B,C,D,E,F,G").split(",");
const SAVE = "charmcrawl.save.v1", PEND = "bbi_wk_pend", PVP = "bbi_pvp_pend", RUN = "bbi_run", KEYS = [SAVE, PEND, PVP, RUN];
const strip = (t) => t.replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK");
const html = strip(fs.readFileSync(file, "utf8"));
const OLD = { "0b4b95c": "/tmp/old-0b4.html", "24a696c": "/tmp/old-24a.html" };
const checks = [], notes = [];
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 1800))); };
const note = (t) => { notes.push(t); console.log("NOTE " + t); };
let pageN = 0;
const errs = [];
/* a page on the given stores. Every write to the four durable keys is counted from the page's first; fail: the write numbers to refuse
   (storage throws); trace: keep the stores after every write */
async function page(store, opts) {
  const o = opts || {}, fail = new Set(o.fail || []), failAll = !!o.failAll, failFrom = o.failFrom || 0, saveFail = new Set(o.saveFail || []), saveFrom = o.saveFrom || 0, saveAll = !!o.saveAll;
  const p = await makePage(file, "ls" + pageN++, { html: o.html || html, before: (w) => {
    const S = w.Storage.prototype, set0 = S.setItem, rm0 = S.removeItem, get0 = S.getItem;
    for (const [k, v] of Object.entries(store || {})) if (v !== null && v !== undefined) set0.call(w.localStorage, k, v);
    const W = w.__wr = { n: 0, sn: 0, trace: [], refused: [], keep: !!o.trace };
    const snap = (st) => { const s = {}; for (const k of KEYS) s[k] = get0.call(st, k); return s; };
    const wrap = (op, f0) => function (k, v) {
      if (this !== w.localStorage || KEYS.indexOf(k) < 0) return f0.apply(this, arguments);
      const i = ++W.n, si = k === SAVE && op === "set" ? ++W.sn : 0;   // si: the profile save's own count (only those writes refused by saveFail / saveFrom / saveAll)
      if (failAll || fail.has(i) || (failFrom && i >= failFrom) || (si && (saveAll || saveFail.has(si) || (saveFrom && si >= saveFrom)))) { W.refused.push(i + ":" + op + ":" + k); throw new Error("storage refused write " + i); }
      const r = f0.apply(this, arguments);
      if (W.keep) W.trace.push({ i, op, k, st: snap(this) });
      return r;
    };
    S.setItem = wrap("set", set0); S.removeItem = wrap("rm", rm0);
  } });
  await sleep(200);
  p.J = (body) => JSON.parse(p.ev("JSON.stringify((() => { " + body + " })())"));
  p.store = () => p.J(`const s = {}; for (const k of ${JSON.stringify(KEYS)}) s[k] = localStorage.getItem(k); return s`);
  p.trace = () => p.J(`return window.__wr.trace`);
  return p;
}
const done = (p) => { if (p.errors.length) errs.push(...p.errors.slice(0, 2)); p.close(); };

/* ---------- the play-through and what is read back ---------- */
/* K competitive wins; the same code is the first delivery and every repeat (same run id, rooms, result and match ids) */
const PLAY = (K) => `startGame(1); while (g.ui === 'pick') choose(0); g.practice = false; if (g.route) g.route.test = false;
  g.runId = 'SW1'; g.wkEv = []; g.areasDone = []; g.roomHits = 1; g.area = 'swarm';
  g.roomN = 2; wkAreaWin(false, false, false);
  g.roomN = 4; wkAreaWin(false, true, false);
  metaRunEnd(true);
  for (let i = 0; i < ${K}; i++) pfMatch(true, 'duel', 'sw' + i);
  saveMeta(); return 1`;
/* memory and the saved copy, the same fields from each */
/* recovery round (Y6): once a run's result counts, its settled keys are folded into its closing mark and leave the key list. Validation
   round: a closed run's keys are then read as unknown (null), never as settled, and such a state must hold the stored rewards themselves
   (every payout's shards and the defeat record: "atomic" and "consistent" below) */
const READ = `const pick = (d) => { const sk = (d.wk && d.wk.sk) || [], closed = !!(CampaignMap.endHas && CampaignMap.endHas(d.endH || '', 'c:SW1')), has = (re) => closed ? null : sk.some(k => re.test(k));
    return { shards: d.shards | 0, total: d.total | 0, wins: d.wins | 0, runs: d.runs | 0, room: has(/^SW1:0:2:room$/), boss: has(/^SW1:0:4:boss$/),
      rk: has(/^SW1:0:4:rk:beat:main:swarm$/), beat: !!(d.risk && Array.isArray(d.risk.beat) && d.risk.beat.indexOf('main:swarm') >= 0),
      ended: ((d.ended || []).indexOf('SW1') >= 0), pvp: (d.pf && d.pf.c && d.pf.c.pvp) | 0, closed }; };
  const saved = (() => { try { return JSON.parse(localStorage.getItem('${SAVE}') || 'null'); } catch (e) { return null; } })();
  return { mem: pick(META), saved: saved ? pick(saved) : null, wkPend: JSON.parse(localStorage.getItem('${PEND}') || '[]').map(e => e.t).sort().join(','),
    pvpPend: JSON.parse(localStorage.getItem('${PVP}') || '[]').length }`;
const atomic = (x) => !x || (x.closed ? x.beat && x.ended : x.boss === x.rk && x.rk === x.beat);   // a closed run: its defeat record and result are stored
/* x equals the clean end E on every counted field */
const same = (x, E) => !!x && ["shards", "total", "wins", "runs", "room", "boss", "rk", "beat", "ended", "pvp", "closed"].every((k) => x[k] === E[k]);
const diff = (x, E) => !x ? "none" : ["shards", "total", "wins", "runs", "room", "boss", "rk", "beat", "ended", "pvp", "closed"].filter((k) => x[k] !== E[k]).map((k) => k + ":" + x[k] + "/" + E[k]).join(" ");

/* the shards each credit pays, from the clean run, so a state can be checked for consistency (shards = what is recorded as settled) */
let PAY = null, BASE = null;
const consistent = (x) => !x || x.shards - BASE.shards === (x.closed ? PAY.room + PAY.boss : (x.room ? PAY.room : 0) + (x.boss ? PAY.boss : 0));   // a closed run holds every payout

/* recovery: a new page on the stores (opts as for page), read; then the play-through delivered again and saved, read; returns stores too */
async function recoverAndReplay(store, opts, K) {
  const b = await page(store, opts);
  const r1 = b.J(READ);
  b.J(PLAY(K));
  const r2 = b.J(READ), st = b.store(); done(b);
  return { r1, r2, st };
}
async function reload(store, K, replay) {
  const c = await page(store);
  const r = c.J(READ);
  let r2 = null; if (replay) { c.J(PLAY(K)); r2 = c.J(READ); }
  const st = c.store(); done(c);
  return { r, r2, st };
}

(async () => {
  const K = 3;
  /* the clean end, and each credit's pay */
  {
    const p = await page({}, { trace: true });
    BASE = p.J(READ).mem;
    const step = p.J(`startGame(1); while (g.ui === 'pick') choose(0); g.practice = false; if (g.route) g.route.test = false;
      g.runId = 'SW1'; g.wkEv = []; g.areasDone = []; g.roomHits = 1; g.area = 'swarm'; const s0 = META.shards;
      g.roomN = 2; wkAreaWin(false, false, false); const s1 = META.shards; g.roomN = 4; wkAreaWin(false, true, false); const s2 = META.shards;
      metaRunEnd(true); for (let i = 0; i < ${K}; i++) pfMatch(true, 'duel', 'sw' + i); saveMeta(); return { room: s1 - s0, boss: s2 - s1 }`);
    PAY = step;
    var E = p.J(READ).mem, CLEAN_TRACE = p.trace(), CLEAN_STORE = p.store();
    done(p);
    check("clean play-through: a room, a boss with its record, the result and " + K + " wins, all saved once",
      /* the run is closed at the end (its keys folded into its closing mark), so the payouts are read from the stored shards: both landed */
      E.closed && E.room === null && E.shards - BASE.shards === PAY.room + PAY.boss && E.beat && E.ended && E.wins === 1 && E.pvp === K && PAY.room > 0 && PAY.boss > 0, { E, PAY, BASE });
    console.log("  writes in the clean play-through: " + CLEAN_TRACE.length + " (" + CLEAN_TRACE.map((t) => t.op + ":" + t.k.replace(/^charmcrawl\.save\.v1$/, "save")).join(", ") + ")");
    /* the same play-through delivered again on the same stores changes nothing */
    const again = await reload(CLEAN_STORE, K, true);
    check("clean: delivered again after a reload changes nothing", same(again.r.mem, E) && same(again.r2.mem, E) && same(again.r2.saved, E), { r: diff(again.r.mem, E), r2: diff(again.r2.mem, E) });
  }

  /* ======================= A: crash after every write ======================= */
  if (ONLY.includes("A")) {
    const bad = [];
    const states = [{ i: 0, st: {} }].concat(CLEAN_TRACE.map((t) => ({ i: t.i, st: t.st })));
    for (const s of states) {
      const R = await recoverAndReplay(s.st, {}, K);
      const C = await reload(R.st, K, true);
      const D = await reload(C.st, K, false);
      const seen = [R.r1.mem, R.r1.saved, R.r2.mem, R.r2.saved, C.r.mem, C.r2.mem, D.r.mem, D.r.saved];
      const atomOk = seen.every((x) => atomic(x) && consistent(x));
      const endOk = same(R.r2.mem, E) && same(R.r2.saved, E) && same(C.r.mem, E) && same(C.r2.mem, E) && same(D.r.mem, E) && same(D.r.saved, E) && D.r.wkPend === "" && D.r.pvpPend === 0;
      /* what the dead page had already made durable must be there after recovery alone (before anything is delivered again) */
      const sv = (() => { try { return JSON.parse(s.st[SAVE] || "null"); } catch (e) { return null; } })();
      const pendT = (() => { try { return JSON.parse(s.st[PEND] || "[]").map((e) => e.t); } catch (e) { return []; } })();
      const pvpN = (() => { try { return JSON.parse(s.st[PVP] || "[]").length; } catch (e) { return 0; } })();
      /* the boss payout and its record are in: by their keys, or (a closed run, whose keys are folded) by the stored shards and defeat record */
      const bossIn = (x) => x.boss === true || (x.closed && x.beat && consistent(x)), rkIn = (x) => x.rk === true || (x.closed && x.beat);
      const durableOk = (!(sv && sv.wk && sv.wk.sk.some((k) => /:4:boss$/.test(k))) || bossIn(R.r1.mem)) && (pendT.indexOf("boss") < 0 || (bossIn(R.r1.mem) && rkIn(R.r1.mem)))
        && R.r1.mem.pvp >= Math.min(K, pvpN + ((sv && sv.pf && sv.pf.c && sv.pf.c.pvp) | 0)) && R.r1.mem.pvp <= K;
      if (!atomOk || !endOk || !durableOk) bad.push({ crashAfter: s.i, atomOk, endOk, durableOk, r1: diff(R.r1.mem, E), r2: diff(R.r2.mem, E), c: diff(C.r.mem, E), d: diff(D.r.mem, E) });
    }
    check("A crash after each of the " + (states.length - 1) + " writes (and before the first): every state atomic and consistent, everything already durable recovered, and after the repeat and two reloads exactly the clean result", !bad.length, bad);
  }

  /* ======================= B: each write refused ======================= */
  if (ONLY.includes("B")) {
    const bad = [];
    /* how many writes the refused page makes can differ from the clean one, so refuse 1..n+3 */
    for (let j = 1; j <= CLEAN_TRACE.length + 3; j++) {
      const a = await page({}, { fail: [j] });
      a.J(PLAY(K)); const ra = a.J(READ), sta = a.store(); done(a);
      const R = await recoverAndReplay(sta, {}, K);
      const C = await reload(R.st, K, false);
      const ok = atomic(ra.mem) && atomic(ra.saved) && consistent(ra.mem) && consistent(ra.saved) && atomic(R.r1.mem) && consistent(R.r1.mem)
        && same(R.r2.mem, E) && same(R.r2.saved, E) && same(C.r.mem, E) && same(C.r.saved, E) && C.r.wkPend === "" && C.r.pvpPend === 0;
      if (!ok) bad.push({ refused: j, a: diff(ra.mem, E), aSaved: diff(ra.saved, E), atomA: atomic(ra.mem) && atomic(ra.saved), r2: diff(R.r2.mem, E), c: diff(C.r.mem, E), pend: [C.r.wkPend, C.r.pvpPend] });
    }
    check("B each write refused in turn: atomic on the failing page, and after recovery, the repeat and a reload exactly the clean result", !bad.length, bad);
    /* every write refused on the first page (private mode, a full disk): nothing durable, the repeat on a working page gives the clean result */
    const a = await page({}, { failAll: true }); a.J(PLAY(K)); const ra = a.J(READ), sta = a.store(); done(a);
    const R = await recoverAndReplay(sta, {}, K);
    check("B every write refused: nothing saved and nothing half-credited in memory; delivered again on a working page: the clean result",
      atomic(ra.mem) && ra.saved === null && same(R.r2.mem, E) && same(R.r2.saved, E), { a: ra, r2: diff(R.r2.mem, E) });
  }

  /* ======================= C: failures stacked ======================= */
  if (ONLY.includes("C")) {
    const bad = [];
    const n = CLEAN_TRACE.length;
    for (let j = 1; j <= n; j++) for (const k of [[1], [2], [1, 2], "all"]) {
      const a = await page({}, { fail: [j] }); a.J(PLAY(K)); const sta = a.store(); done(a);
      /* the recovery page refuses too, and delivers everything again while it does */
      const b = await page(sta, k === "all" ? { failAll: true } : { fail: k });
      const rb1 = b.J(READ); b.J(PLAY(K)); const rb2 = b.J(READ), stb = b.store(); done(b);
      const R = await recoverAndReplay(stb, {}, K);
      const C = await reload(R.st, K, false);
      const ok = [rb1.mem, rb1.saved, rb2.mem, rb2.saved, R.r1.mem].every((x) => atomic(x) && consistent(x)) && same(R.r2.mem, E) && same(C.r.mem, E) && same(C.r.saved, E) && C.r.wkPend === "" && C.r.pvpPend === 0;
      if (!ok) bad.push({ first: j, recovery: k, rb2: diff(rb2.mem, E), r2: diff(R.r2.mem, E), c: diff(C.r.mem, E) });
    }
    check("C a refused write, then refused writes on the recovery page (the 1st, the 2nd, both, all) while everything is delivered again: atomic throughout, then exactly the clean result", !bad.length, bad);
    /* the page that fails cannot save again before it closes (every write from j on refused), so what failed waits on the device for the
       next page, and that page's own writes fail too (the 1st, the 2nd, both, all): the follow-up audit's X1 was this path */
    const bad1 = [];
    for (let j = 1; j <= n; j++) for (const k of [[1], [2], [3], [1, 2], [2, 3], "all"]) {
      const a = await page({}, { failFrom: j }); a.J(PLAY(K)); const ra = a.J(READ), sta = a.store(); done(a);
      const b = await page(sta, k === "all" ? { failAll: true } : { fail: k });
      const rb1 = b.J(READ), stb1 = b.store(); done(b);
      const c = await page(stb1, k === "all" ? { failAll: true } : { fail: k });
      const rc1 = c.J(READ); c.J(PLAY(K)); const rc2 = c.J(READ), stc = c.store(); done(c);
      const R = await recoverAndReplay(stc, {}, K);
      const D = await reload(R.st, K, false);
      const seen = [ra.mem, ra.saved, rb1.mem, rb1.saved, rc1.mem, rc1.saved, rc2.mem, rc2.saved, R.r1.mem, R.r1.saved];
      const ok = seen.every((x) => atomic(x) && consistent(x)) && same(R.r2.mem, E) && same(D.r.mem, E) && same(D.r.saved, E) && D.r.wkPend === "" && D.r.pvpPend === 0;
      if (!ok) bad1.push({ refusedFrom: j, next: k, atom: seen.map((x) => atomic(x) && consistent(x) ? 1 : 0).join(""), rb1: rb1.saved && diff(rb1.saved, E), r2: diff(R.r2.mem, E), d: diff(D.r.mem, E) });
    }
    check("C every write refused from the j-th on (the page closes), then the next two pages refuse their 1st, 2nd, 3rd, 1st and 2nd, 2nd and 3rd, or all writes: atomic in every saved and in-memory state, then exactly the clean result", !bad1.length, bad1);
    /* the same with only the profile save failing (the waiting lists can still be written), as in the audit's X1 steps: the save fails from
       its j-th write on, the page closes, and the next two pages' saves fail at their 1st, 2nd, 3rd, 1st and 2nd, 2nd and 3rd, or every save */
    const bad3 = [];
    const saves = CLEAN_TRACE.filter((t) => t.k === SAVE && t.op === "set").length;
    for (let j = 1; j <= saves; j++) for (const k of [[1], [2], [3], [1, 2], [2, 3], "all"]) {
      const a = await page({}, { saveFrom: j }); a.J(PLAY(K)); const ra = a.J(READ), sta = a.store(); done(a);
      const b = await page(sta, k === "all" ? { saveAll: true } : { saveFail: k });
      const rb1 = b.J(READ), stb1 = b.store(); done(b);
      const c = await page(stb1, k === "all" ? { saveAll: true } : { saveFail: k });
      const rc1 = c.J(READ); c.J(PLAY(K)); const rc2 = c.J(READ), stc = c.store(); done(c);
      const R = await recoverAndReplay(stc, {}, K);
      const D = await reload(R.st, K, false);
      const seen = [ra.mem, ra.saved, rb1.mem, rb1.saved, rc1.mem, rc1.saved, rc2.mem, rc2.saved, R.r1.mem, R.r1.saved];
      const ok = seen.every((x) => atomic(x) && consistent(x)) && same(R.r2.mem, E) && same(D.r.mem, E) && same(D.r.saved, E) && D.r.wkPend === "" && D.r.pvpPend === 0;
      if (!ok) bad3.push({ saveRefusedFrom: j, nextSaves: k, atom: seen.map((x) => atomic(x) && consistent(x) ? 1 : 0).join(""), rb1: rb1.saved && diff(rb1.saved, E), pend: ra.wkPend, r2: diff(R.r2.mem, E), d: diff(D.r.mem, E) });
    }
    check("C only the profile save failing (the waiting lists still written), from its j-th write on (" + saves + " saves), then the next two pages' saves failing at their 1st, 2nd, 3rd, 1st and 2nd, 2nd and 3rd, or every save: atomic in every saved and in-memory state, then exactly the clean result", !bad3.length, bad3);
    /* a crash during recovery: after each write the recovery page makes, the next page recovers again */
    const bad2 = [];
    for (let j = 1; j <= n; j++) {
      const a = await page({}, { fail: [j] }); a.J(PLAY(K)); const sta = a.store(); done(a);
      const b = await page(sta, { trace: true }); b.J(PLAY(K)); const tr = b.trace(); done(b);
      for (const t of tr) {
        const R = await recoverAndReplay(t.st, {}, K);
        const C = await reload(R.st, K, false);
        const ok = atomic(R.r1.mem) && consistent(R.r1.mem) && same(R.r2.mem, E) && same(C.r.mem, E) && same(C.r.saved, E);
        if (!ok) bad2.push({ first: j, crashAfterRecoveryWrite: t.i, r1: diff(R.r1.mem, E), r2: diff(R.r2.mem, E), c: diff(C.r.mem, E) });
      }
    }
    check("C a refused write, then a crash after each write of the recovery page: atomic, then exactly the clean result", !bad2.length, bad2);
  }

  /* ======================= D: waiting competitive wins at the limits ======================= */
  if (ONLY.includes("D")) {
    const WINS = (n, pre) => `for (let i = 0; i < ${n}; i++) pfMatch(true, 'duel', '${pre}' + i); return 1`;
    const CNT = `return { pvp: (META.pf.c.pvp | 0), pend: JSON.parse(localStorage.getItem('${PVP}') || '[]').length, saved: (() => { const d = JSON.parse(localStorage.getItem('${SAVE}') || '{}'); return (d.pf && d.pf.c && d.pf.c.pvp) | 0; })() }`;
    /* a profile whose 400-key history is already full of earlier counted wins (saved), so every new key pushes an old one out */
    const pre = await page({});
    pre.J(`META.pf = Personnel.blank(); for (let i = 0; i < 400; i++) { const r = Personnel.bump(META.pf, 'pvp', 1, 'mold' + i + ':duel'); META.pf = r.prof; } saveMeta(); return 1`);
    const FULL = pre.store(); done(pre);
    const bad = [];
    for (const base of [{ nm: "blank profile", st: {}, b: 0 }, { nm: "full key history", st: FULL, b: 400 }]) {
      for (const n of [32, 33, 400, 401, 402, 483]) {
        const a = await page(base.st, { trace: true }); a.J(WINS(n, "d" + n + "x")); const tr = a.trace(); a.J(`saveMeta(); return 1`); const tr2 = a.trace(); done(a);
        /* crash points: before anything, after the writes at each boundary, after the last win, after the save and its prune */
        const want = new Set([1, 2, 31, 32, 33, 34, 399, 400, 401, 402, 403, n, n + 1].filter((i) => i <= tr.length));
        const pts = [{ i: 0, st: base.st }].concat(tr.filter((t) => want.has(t.i))).concat(tr2.slice(tr.length));
        for (const t of pts) {
          const b = await page(t.st); const r1 = b.J(CNT);
          b.J(WINS(n, "d" + n + "x")); b.J(`pfMatch(true, 'duel', 'd${n}x0'); pfMatch(true, 'duel', 'd${n}x${n - 1}'); saveMeta(); return 1`);
          const r2 = b.J(CNT); const stb = b.store(); done(b);
          const c = await page(stb); const r3 = c.J(CNT); c.J(WINS(n, "d" + n + "x")); const r4 = c.J(CNT); const stc = c.store(); done(c);
          const d = await page(stc); const r5 = d.J(CNT); done(d);
          const tot = base.b + n;
          const ok = r1.pvp >= base.b && r1.pvp <= tot && [r2, r3, r4, r5].every((r) => r.pvp === tot && r.saved === tot) && r5.pend === 0;
          if (!ok) bad.push({ base: base.nm, n, crashAfter: t.i, r1, r2, r3, r4, r5 });
        }
      }
    }
    check("D 32, 33, 400, 401, 402 and 483 waiting wins, on a blank profile and on a full key history, crashed after the writes at each limit and after the save: never more than once, and after every win is delivered again and two reloads exactly once each", !bad.length, bad);
  }

  /* ======================= E: migration from saves the older builds wrote ======================= */
  if (ONLY.includes("E")) {
    for (const [tag, f] of Object.entries(OLD)) {
      if (!fs.existsSync(f)) { note("E skipped " + tag + ": " + f + " missing (git show " + tag + ":index.html > " + f + ")"); continue; }
      const oldHtml = strip(fs.readFileSync(f, "utf8"));
      for (const N of [63, 64, 65]) for (const P of [32, 33, 400, 401, 402]) {
        if (N !== 64 && P !== 33 && P !== 401) continue;   // every run count with two win counts, every win count with 64 runs
        /* the older build: N runs won (and saved), 400 saved competitive wins, P more waiting with no save, a boss payout whose saves failed */
        const o = await page({}, { html: oldHtml });
        const made = o.J(`startGame(1); while (g.ui === 'pick') choose(0); g.practice = false; if (g.route) g.route.test = false;
          for (let i = 0; i < ${N}; i++) { g.runId = 'm' + i; metaRunEnd(true); }
          for (let i = 0; i < 400; i++) pfMatch(true, 'duel', 's' + i); saveMeta();
          for (let i = 0; i < ${P}; i++) pfMatch(true, 'duel', 'p' + i);
          g.runId = 'MB'; g.wkEv = []; g.areasDone = []; g.area = 'swarm'; g.roomN = 4; const sv = saveMeta; saveMeta = () => false; wkAreaWin(false, true, false); saveMeta = sv;
          return { wins: META.wins, pvp: META.pf.c.pvp | 0 }`);
        const ost = o.store(); done(o);
        /* what the older build itself still holds: runs it can still recognise, waiting wins still on the list, saved wins */
        const od = JSON.parse(ost[SAVE]), held = new Set(od.ended || []), oldPend = JSON.parse(ost[PVP] || "[]");
        const savedWins = (od.pf && od.pf.c && od.pf.c.pvp) | 0;
        for (const mode of ["clean", "first save refused", "crash after the first write"]) {
          const opts = mode === "first save refused" ? { fail: [1, 2] } : mode === "crash after the first write" ? { trace: true } : {};
          let st = ost;
          if (mode === "crash after the first write") { const x = await page(ost, opts); const tr = x.trace(); done(x); st = tr.length ? tr[0].st : ost; }
          else if (mode === "first save refused") { const x = await page(ost, opts); st = x.store(); done(x); }
          const b = await page(st);
          const r = b.J(`const w0 = META.wins; startGame(1); while (g.ui === 'pick') choose(0); g.practice = false; if (g.route) g.route.test = false;
            let again = [], fp = !!META.endH; for (let i = 0; i < ${N}; i++) { const a = META.wins; g.runId = 'm' + i; metaRunEnd(true); if (META.wins > a) again.push(i); }
            const w1 = META.wins; g.runId = 'NEWRUN'; metaRunEnd(true); g.runId = 'NEWRUN'; metaRunEnd(true);
            const p0 = META.pf.c.pvp | 0; for (let i = 0; i < 400; i++) pfMatch(true, 'duel', 's' + i); for (let i = 0; i < ${P}; i++) pfMatch(true, 'duel', 'p' + i);
            const p1 = META.pf.c.pvp | 0;
            g.runId = 'MB'; g.wkEv = []; g.areasDone = []; g.area = 'swarm'; g.roomN = 4; const s0 = META.shards; wkAreaWin(false, true, false);
            saveMeta(); const mb = META.wk.sk.filter(k => /^MB:0:4:(boss|rk:beat:main:swarm)$/.test(k)).length;
            return { w0, again, w1, w2: META.wins, p0, p1, mb, beat: META.risk.beat.indexOf('main:swarm') >= 0, mbAgain: META.shards - s0 }`);
          const stb = b.store(); done(b);
          const c = await page(stb);
          const r2 = c.J(`const w = META.wins, p = META.pf.c.pvp | 0; startGame(1); while (g.ui === 'pick') choose(0); g.practice = false; if (g.route) g.route.test = false;
            for (let i = 0; i < ${N}; i++) { g.runId = 'm' + i; metaRunEnd(true); } g.runId = 'NEWRUN'; metaRunEnd(true);
            for (let i = 0; i < ${P}; i++) pfMatch(true, 'duel', 'p' + i); return { w, p, w2: META.wins, p2: META.pf.c.pvp | 0, pend: JSON.parse(localStorage.getItem('${PVP}') || '[]').length }`);
          done(c);
          /* runs the older build had already forgotten (not in its list) count again; every run it still held must not */
          const forgot = Array.from({ length: N }, (_, i) => i).filter((i) => !held.has("m" + i) && !(od.endH && od.endH.length));
          const againHeld = r.again.filter((i) => held.has("m" + i));
          /* waiting wins the older build had already dropped from its list are gone before this build sees the save */
          const keptPend = oldPend.filter((k) => /^mp\d+:duel$/.test(k)).length;
          const lostBefore = P - keptPend;
          const expPvp = savedWins + keptPend;   // what the old stores hold; the repeat may then add back what the old build lost
          const ok = !againHeld.length && r.w1 === N + r.again.length && r.w2 === r.w1 + 1 && r.p0 === expPvp && r.p1 === savedWins + P + (400 - savedWins)
            && r.mb === 2 && r.beat && r2.w === r.w2 && r2.w2 === r.w2 && r2.p === r.p1 && r2.p2 === r.p1 && r2.pend === 0;
          check("E " + tag + " save, " + N + " runs, 400 saved + " + P + " waiting wins, boss payout waiting; " + mode + ": nothing the old save held counts twice or is lost, the boss pair settles whole, stable over a reload",
            ok, { made, r, r2, againHeld, forgot: forgot.length, keptPend, savedWins });
          if (mode === "clean") {
            if (r.again.length) note("E " + tag + " with " + N + " runs: " + r.again.length + " run(s) the older build had itself already forgotten count again when replayed (" + r.again.map((i) => "m" + i).join(", ") + "); lost before this build saw the save");
            if (lostBefore > 0) note("E " + tag + " with " + P + " waiting wins: the older build kept " + keptPend + " on its list, so " + lostBefore + " were lost before this build saw the save (delivered again, they count once)");
            if (savedWins < 400) note("E " + tag + ": the older build's profile shows " + savedWins + " of 400 saved wins");
          }
        }
      }
    }
  }

  /* a save that went through both older builds: written by 0b4b95c with 64 runs, then played on 24a696c (one more run counted there,
     which is when 24a696c cut the oldest id before fingerprinting it, X2), then loaded here. What 24a696c already lost cannot come back */
  if (ONLY.includes("E") && fs.existsSync(OLD["0b4b95c"]) && fs.existsSync(OLD["24a696c"])) {
    const o = await page({}, { html: strip(fs.readFileSync(OLD["0b4b95c"], "utf8")) });
    o.J(`startGame(1); while (g.ui === 'pick') choose(0); g.practice = false; if (g.route) g.route.test = false; for (let i = 0; i < 64; i++) { g.runId = 'm' + i; metaRunEnd(true); } return 1`);
    const st0 = o.store(); done(o);
    const q = await page(st0, { html: strip(fs.readFileSync(OLD["24a696c"], "utf8")) });
    q.J(`startGame(1); while (g.ui === 'pick') choose(0); g.practice = false; if (g.route) g.route.test = false; g.runId = 'via24a'; metaRunEnd(true); return 1`);
    const st1 = q.store(); done(q);
    const b = await page(st1);
    const r = b.J(`startGame(1); while (g.ui === 'pick') choose(0); g.practice = false; if (g.route) g.route.test = false; const w0 = META.wins, again = [];
      for (let i = 0; i < 64; i++) { const a = META.wins; g.runId = 'm' + i; metaRunEnd(true); if (META.wins > a) again.push('m' + i); } g.runId = 'via24a'; metaRunEnd(true); return { w0, again, w: META.wins }`);
    done(b);
    check("E a save from 0b4b95c played on 24a696c, then loaded here: no run other than what 24a696c had already lost counts again", r.w0 === 65 && r.again.every((x) => x === "m0") && r.w === 65 + r.again.length, r);
    if (r.again.length) note("E a 0b4b95c save with 64 runs that counted one more run on 24a696c (the follow-up audit's build, deployed Dec 19) had already lost run m0's record there (X2); this build cannot bring it back, so replaying m0 counts again here");
  }

  /* ======================= F: fingerprint limits ======================= */
  if (ONLY.includes("F")) {
    const p = await page({});
    const r = p.J(`const out = {};
      /* counted runs: build 10,065 once, read the state at each boundary as it grows */
      let d = { runs: 0, wins: 0, ended: [] }; const at = {}, marks = [9999, 10000, 10001, 10064, 10065];
      for (let i = 0; i < 10065; i++) { d = CampaignMap.recordEnd(d, { runId: 'cap' + i, end: 'win' }).save; if (marks.indexOf(i + 1) >= 0) at[i + 1] = JSON.parse(JSON.stringify(d)); }
      /* recovery round Y6: no ledger forgets any more (the 10,000 cap is gone), so "gone" is 0 at every mark and the oldest must hold */
      out.runs = marks.map(N => { const s = at[N], gone = 0;
        const counts = (i) => CampaignMap.recordEnd(s, { runId: 'cap' + i, end: 'win' }).counted;
        const sample = []; for (let j = 0; j < 60; j++) sample.push(gone + Math.floor(j * (N - gone) / 60));
        return { N, kept: s.endH.length / 9, ended: s.ended.length, oldest: counts(0), firstKept: counts(gone), newestKept: counts(N - 1), keptSample: sample.filter(counts).length, bytes: JSON.stringify(s).length }; });
      /* profile keys */
      let P = Personnel.blank(); const atP = {};
      for (let i = 0; i < 10065; i++) { P = Personnel.bump(P, 'pvp', 1, 'k' + i).prof; if (marks.indexOf(i + 1) >= 0) atP[i + 1] = JSON.parse(JSON.stringify(P)); }
      out.keys = marks.map(N => { const s = atP[N], gone = 0, counts = (i) => Personnel.bump(s, 'pvp', 1, 'k' + i).counted;
        const sample = []; for (let j = 0; j < 60; j++) sample.push(gone + Math.floor(j * (N - gone) / 60));
        return { N, kept: (s.h || '').length / 9, ids: s.ids.length, oldest: counts(0), firstKept: counts(gone), keptSample: sample.filter(counts).length, pvp: s.c.pvp }; });
      /* fingerprint collisions among 100,000 run ids and keys */
      let col = null; if (CampaignMap.endHash) { const seen = new Set(); col = 0; for (let i = 0; i < 100000; i++) { const h = CampaignMap.endHash('col' + i); if (seen.has(h)) col++; seen.add(h); } }
      out.collisions = col;   // null: a build without the exported hash (measured on this build only)
      return out`);
    done(p);
    for (const x of r.runs) check("F " + x.N + " counted runs: all " + x.kept + " fingerprints kept (no 10,000 cap); the oldest, the newest and a sample of 60 never count again",
      x.oldest === false && x.firstKept === false && x.newestKept === false && x.keptSample === 0 && x.kept === x.N, x);
    for (const x of r.keys) check("F " + x.N + " profile keys: all " + x.kept + " fingerprints kept (no 10,000 cap), " + x.ids + " in full; the oldest and a sample of 60 never count again",
      x.oldest === false && x.firstKept === false && x.keptSample === 0 && x.kept === x.N && x.pvp === x.N, x);
    if (r.collisions !== null) check("F no fingerprint collision among 100,000 ids", r.collisions === 0, r.collisions);
    note("F the run-end and profile-key fingerprint lists keep every fingerprint (9 characters each; size in the save at each mark): " + JSON.stringify(r.runs.map((x) => [x.N, x.bytes])));
  }

  /* ======================= G: retention and resume ======================= */
  if (ONLY.includes("G")) {
    const p = await page({});
    const r = p.J(`startGame(1); while (g.ui === 'pick') choose(0); g.practice = false; WK_PEND = []; g.wkEv = [];
      const res = {};
      const boss = (R) => ({ t: 'boss', z: 'swarm', d: 0, k: R + ':2:4:boss', pr: 0, ps: [0], f: -1 });
      const pay = (R, cur) => { g.runId = cur; const s = META.shards; wkSettleAll([boss(R)]); return META.shards - s; };
      /* a run resumed after other runs pushed its keys out of the full list (600): 599, 600, 601 and 2,000 later keys, the run itself current */
      res.sk = [];
      for (const later of [599, 600, 601, 2000]) {
        const R = 'RES' + later; pay(R, R);
        for (let i = 0; i < later; i++) { g.runId = 'co' + later + '_' + (i >> 6); wkSettleAll([{ t: 'room', c: 0, k: g.runId + ':' + (i & 63) + ':1:room', pr: 0, ps: [0], f: -1 }]); }
        res.sk.push({ later, resumed: pay(R, R), other: pay(R, 'X' + later) });
      }
      /* the retired-run list (300): runs retired beyond it, replayed with another run current */
      const R0 = 'OLDR0'; pay(R0, R0);
      for (let r = 1; r <= 305; r++) for (let i = 0; i < 2; i++) { g.runId = 'r' + r; wkSettleAll([{ t: 'room', c: 0, k: g.runId + ':' + i + ':1:room', pr: 0, ps: [0], f: -1 }]); }
      for (let i = 0; i < 700; i++) { g.runId = 'fill' + (i >> 6); wkSettleAll([{ t: 'room', c: 0, k: g.runId + ':' + (i & 63) + ':3:room', pr: 0, ps: [0], f: -1 }]); }
      res.oldR = { len: (META.wk.oldR || []).length, replay: pay(R0, 'NOW'), resumed: pay(R0, R0) };
      /* the profile's other bounded ledgers */
      let P = Personnel.blank();
      const m0 = Personnel.meet(P, 'pass', 'cust0'); P = m0.prof; for (let i = 1; i <= 40; i++) P = Personnel.meet(P, 'pass', 'cust' + i).prof;
      res.meet = { again: Personnel.meet(P, 'pass', 'cust0').ok, metBefore: P.reg.met };
      let Q = Personnel.blank(); for (let i = 0; i < 70; i++) Q = Personnel.settle(Q, 'impostor', 'fight' + i).prof;
      res.sm = Personnel.settle(Q, 'impostor', 'fight0').counted;
      let L = {}; for (let i = 0; i < 140; i++) L = CampaignSecrets.milestone(L, { kind: 'assignment', id: 'run' + i + ':a' }).ledger;
      const cl = L.cleared.assignment; res.tally = { again: CampaignSecrets.milestone(L, { kind: 'assignment', id: 'run0:a' }).counted, cleared: cl };
      /* a puzzle solved again in a run older than the 32 kept solving runs */
      const sid = CampaignSecrets.SECRETS[0].id; let D = CampaignSecrets.blank(); for (let i = 0; i < 40; i++) D = CampaignSecrets.discover(D, sid, 'srun' + i).profile;
      const n0 = D.found[sid].n; res.solve = { again: CampaignSecrets.discover(D, sid, 'srun0').newRun, n0 };
      /* a Mystery's lasting grant delivered again (the same run, visit and choice on a fresh run state, as after a resume) once 256 later
         grants pushed its key out of the profile's list */
      const base = mysCtx(), found = [];
      for (let sd = 1; sd < 900 && found.length < 2; sd++) {
        const c = Object.assign({}, base, { seed: sd, visit: 'v' + sd, runId: 'MYS' });
        const en = Mystery.enter(Mystery.blankRun('MYS'), Mystery.blankProf(), c), vw = Mystery.view(en.run, en.prof, c);
        for (const o of (vw && vw.opts) || []) { if (o.why) continue; const r = Mystery.choose(en.run, en.prof, c, o.id, c.visit + ':' + o.id); if (r.ok && r.prof.done.length > en.prof.done.length) { found.push({ c, opt: o.id, prof: r.prof, run0: en.run, key: r.prof.done[r.prof.done.length - 1] }); break; } }
      }
      if (found.length < 2) res.mys = { none: true };
      else {
        const F = found[0], G2 = found[1];
        /* the grant's key, then 255 later ones: the list is full; one more real grant pushes the first key out */
        let P2 = Mystery.normProf(Object.assign({}, F.prof, { done: [F.key].concat(Array.from({ length: 255 }, (_, i) => 'later:' + i)) }));
        { const en = Mystery.enter(Mystery.blankRun('MYS'), P2, G2.c), r = Mystery.choose(en.run, en.prof, G2.c, G2.opt, G2.c.visit + ':' + G2.opt); if (r.ok) P2 = r.prof; }
        const still = P2.done.indexOf(F.key) >= 0, before = JSON.stringify([P2.cast, P2.disc, P2.seen]);
        /* replayed from the run as it stood when the Mystery was entered and not yet answered (a checkpoint before the choice) */
        const r = Mystery.choose(F.run0, P2, F.c, F.opt, F.c.visit + ':' + F.opt);
        res.mys = { key: F.key, leftList: !still, done: P2.done.length, replayed: r.ok, again: r.ok && (r.prof.done.indexOf(F.key) >= 0 || JSON.stringify([r.prof.cast, r.prof.disc, r.prof.seen]) !== before) };
      }
      return res`);
    done(p);
    for (const x of r.sk) check("G a run resumed after " + x.later + " later payout keys: its boss replayed pays nothing (as the current run and with another run current)", x.resumed === 0 && x.other === 0, x);
    check("G a run retired past the 300-run list, replayed with another run current and resumed: pays nothing", r.oldR.replay === 0 && r.oldR.resumed === 0, r.oldR);
    check("G the night custodian met again in a run older than its 32-run list: no second meeting", !r.meet.again, r.meet);
    check("G a Manager fight settled again after 64 later fights: nothing", !r.sm, r.sm);
    check("G an Assignment counted again after 128 later ones in the lifetime tally: nothing", !r.tally.again, r.tally);
    check("G a puzzle solved again in a run older than its 32 kept solving runs: not a new solving run", !r.solve.again, r.solve);
    check("G a Mystery's lasting grant delivered again after 256 later grants pushed its key out of the list: not given twice", r.mys && !r.mys.none && r.mys.leftList && r.mys.replayed && !r.mys.again, r.mys);
  }

  check("no page errors", !errs.length, errs.slice(0, 4));
  const ok = checks.every(Boolean);
  console.log((ok ? "ALL PASS " : "FAILED ") + checks.filter(Boolean).length + "/" + checks.length + (notes.length ? " (" + notes.length + " notes)" : ""));
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
