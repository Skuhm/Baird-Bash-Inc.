/* Audit 2 recovery round: the adversarial sweep asked for before handing back (BBI-Audit-2-Recovery.md, additional requirements 3 and 4).
   One design settles every credit (payouts, the defeat record, a clue, an encounter, a discovery, a memo, a milestone, a Mystery change,
   Overtime, the run's result): an event, settled in one write per encounter, kept on the device's waiting list until a held revision holds
   it. This sweep attacks that design through the whole lifecycle, on isolated jsdom stores (no real profile or account; the account is a
   stand-in that the page reaches through the same claude.use calls the game makes):
     A  every write point of a scripted solo run, made to fail, with every later write failing too (the page closes there): reloads with
        nothing delivered again recover exactly the clean result; with the first write of the next page failing too, the page after that does
     B  the same with the account in play: this device refuses every write and the account rejects from the j-th on; the next page has a
        working account and device: exactly the clean result, once
     C  interrupted: this device refuses, the account write never answers (the page closes first): the next page settles everything from the
        device's list, merging the account's last copy first, exactly once
     D  account writes one at a time (validation Z3): saves made while a write is in flight wait and go as the newest snapshot when it
        answers or is refused; the waiting list keeps a credit until a revision that holds it is acknowledged, and never longer; the
        retry happens by itself
     E  duplicate commands and replays: every credit made twice, the run's result delivered three times, and a closed run's events (a stored
        waiting list of that run) delivered again after a reload: nothing counts twice; an unfinished (abandoned) run's waiting credits
        still settle once
     F  legacy shapes: a waiting list and a save written by 75b19cd (the build this round started from), and fingerprint ledgers at
        10,000 and past it: loaded, settled once, nothing lost
     G  partial confirmation in a shared run with an earlier failure, swept over every confirmation point and failing write: never part
        of an encounter on the device or in a save
     J  the next page's first 1 to 4 writes failing while it settles the waiting list, with the run's result as stored and moved to the
        front: the result never closes the run ahead of one of its credits
     I  after a run's result counted: a credit named after that run made again counts nothing, any other credit made twice counts once,
        and the run's old checkpoint (if its removal never happened) is never offered or resumed
     H  nothing on this device writable (save and waiting list refused) and the account refusing, then accepting on its own retry: the
        credit stays on the page, closing the page asks first, and it is held once when the retry is acknowledged. If the page is closed
        anyway while nothing anywhere could be written, the credit cannot survive (no storage exists): the remaining physical limit
   A reload is a new page on the stores the last page left. Save failures come from a test-only hook added to the served copy
   (window.__saveFail, read at the top of saveMeta). Run: NODE_PATH=<jsdom, three@0.128.0> node tests/recovery-sweep.cjs [index.html] */
"use strict";
const fs = require("fs"), path = require("path");
const { makePage, sleep } = require("./net-lab.cjs");
const file = process.argv[2] || path.join(__dirname, "..", "index.html");
process.env.BUILD = process.env.BUILD || file;
const SAVE = "charmcrawl.save.v1", PEND = "bbi_wk_pend", PVP = "bbi_pvp_pend", RUN = "bbi_run";
const src = fs.readFileSync(file, "utf8").replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK");
const HOOK_AT = "function saveMeta() {\n";
if (src.indexOf(HOOK_AT) < 0) throw Error("saveMeta not found");
const html = src.replace(HOOK_AT, HOOK_AT + "  if (typeof window !== 'undefined' && window.__saveFail && window.__saveFail()) return false;   // test-only hook\n");
const checks = [], notes = [];
const SECTIONS = (process.env.SECTIONS || "A,B,C,D,E,F,G,H,I,J").split(",");   // SECTIONS=A,D runs only those; a section that cannot run on a build fails, the rest go on
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 1500))); };
const errs = [];
let pageN = 0;
/* a page on the given stores. o.localRefuse: storage refuses writes to these keys. o.acct: a stand-in account { data, mode } reached through
   claude.use as the game does: mode 'ok' (acknowledges), 'reject' (refuses), 'hang' (never answers), or a function (n) -> one of those for
   the n-th write */
async function page(store, o) {
  o = o || {};
  const p = await makePage(file, "rs" + pageN++, { html, before: (w) => {
    for (const [k, v] of Object.entries(store || {})) if (v !== null && v !== undefined) w.localStorage.setItem(k, v);
    if (o.failFirst) { let n = 0; w.__saveFail = () => ++n <= o.failFirst; }   // the page's own first writes fail (initSaves included)
    if (o.localRefuse) { const S = w.Storage.prototype, set0 = S.setItem; S.setItem = function (k, v) { if (this === w.localStorage && o.localRefuse.indexOf(k) >= 0) throw new Error("refused"); return set0.apply(this, arguments); }; }
    if (o.acct) {
      const A = o.acct; A.n = A.n || 0;
      const doc = { get: () => Promise.resolve({ exists: !!A.data, data: () => JSON.parse(JSON.stringify(A.data)) }),
        set: (d) => { const n = ++A.n, m = typeof A.mode === "function" ? A.mode(n) : A.mode, copy = JSON.parse(JSON.stringify(d));
          if (m === "hang") return new Promise(() => {});
          if (m === "reject") return Promise.reject(new Error("account refused"));
          return new Promise((res) => setTimeout(() => { A.data = copy; res(); }, A.delay || 0)); } };
      w.claude = { use: async (k) => (k === "user" ? { id: async () => "acct" } : k === "db" ? { doc: () => doc } : null) };
    }
  } });
  await sleep(o.acct ? 400 : 250);
  p.J = (body) => JSON.parse(p.ev("JSON.stringify((() => { " + body + " })())"));
  p.store = () => p.J(`const s = {}; for (const k of ${JSON.stringify([SAVE, PEND, PVP, RUN])}) s[k] = localStorage.getItem(k); return s`);
  return p;
}
const done = (p) => { if (p.errors.length) errs.push(...p.errors.slice(0, 2)); p.close(); };
/* what the sweep compares: every credit the script makes, as the profile holds it */
const STATE = `const P = META.pf, D = META.disc, Y = META.mys || { seen: null };   /* null-safe: on an older build a lost Mystery change can leave no Mystery profile at all */
  return { shards: META.shards | 0, total: META.total | 0, runs: META.runs | 0, wins: META.wins | 0, c: P.c, enc: P.enc, found: Object.keys(P.cons.found).sort(), hist: (P.hist || []).length,
    tally: D.tally.cleared, env: D.env, memo: D.memo.slice().sort(), seen: Y.seen, pend: JSON.parse(localStorage.getItem('${PEND}') || '[]').length, ckpt: localStorage.getItem('${RUN}') !== null }`;
const same = (a, b) => { const x = Object.assign({}, a), y = Object.assign({}, b); return JSON.stringify(x) === JSON.stringify(y); };
/* the scripted solo run: one credit of every kind through its own entry point, each in its own Room, then the run's end. Writes are counted
   by the hook (window.__w); fail(n) decides whether the n-th write fails */
const RUNSCRIPT = (fail, twice) => `startGame(1); while (g.ui === 'pick') choose(0); g.practice = false; if (g.route) g.route.test = false; g.wkEv = []; WK_PEND = [];
  window.__w = 0; const F = ${fail}; window.__saveFail = () => { window.__w++; return F(window.__w); };
  const T = ${twice ? 2 : 1}, room = () => { g.roomN = (g.roomN | 0) + 1; };
  room(); for (let t = 0; t < T; t++) wkBatch(() => wkEvent('room', { c: 1 }));   // the same Room's payout made twice
  room(); g.area = 'swarm'; for (let t = 0; t < T; t++) wkAreaWin(false, true, false);
  room(); for (let t = 0; t < T; t++) pfClue(2);
  room(); const E = { kind: 'mimic', temper: 'friendly', k: 'mimic:friendly', key: 'e:' + g.runId + ':s1' }; for (let t = 0; t < T; t++) pfMet(E);
  room(); for (let t = 0; t < T; t++) discDo({ k: 'env', key: 'lamp' });
  room(); for (let t = 0; t < T; t++) discDo({ k: 'memo', m: 0 }, 'memo:0');
  room(); for (let t = 0; t < T; t++) discDo({ k: 'mile', id: g.runId + ':n1', skipped: false }, 'mile:n1');
  room(); { const p0 = Mystery.normProf(META.mys), p1 = Mystery.normProf(p0); p1.seen.raffle = (p1.seen.raffle | 0) + 1; p1.disc.raffle = 1; if (T === 1 || true) mysProfSet(p0, p1, true, 'v1:raffle'); }
  room(); for (let t = 0; t < T; t++) pfOt(g.runId + ':ot1');
  const runId = g.runId; endRun(true); if (T > 1) { metaRunEnd(true); pfRunEnd(true); }
  window.__saveFail = null; return { runId, writes: window.__w, mode: g.mode }`;

(async () => {
  /* ---------- the clean reference ---------- */
  const c0 = await page({});
  const ref = c0.J(RUNSCRIPT("() => false"));
  const clean = c0.J(STATE); done(c0);
  const N = ref.writes;
  check("reference: the scripted run makes " + N + " writes and ends with a win; every credit lands, nothing waits, no checkpoint left",
    ref.mode === "win" && N >= 8 && clean.wins === 1 && clean.found.indexOf("2") >= 0 && (clean.enc["mimic:friendly"] | 0) === 1 && (clean.env.lamp | 0) === 1 && clean.memo.length === 1 && (clean.tally.assignment | 0) === 1 && (clean.seen.raffle | 0) >= 1 && (clean.c.ot | 0) === 1 && clean.hist === 1 && clean.pend === 0 && !clean.ckpt, { ref, clean });

  /* ---------- A: every write point fails, and every later one, then reloads with nothing delivered again ---------- */
  if (SECTIONS.includes('A')) try {
    const bad = [];
    for (let j = 1; j <= N + 1; j++) {
      for (const next of ["ok", "first"]) {
        const a = await page({}); const r = a.J(RUNSCRIPT(`(n) => n >= ${j}`)); const mid = a.J(STATE); const st = a.store(); done(a);
        /* "first": the next page's own first write fails, from its start (the settle it makes while loading included); the game's next
           settle then retries */
        const b = await page(st, next === "first" ? { failFirst: 1 } : {}); if (next === "first") b.J(`window.__saveFail = null; wkFlush(); return 1`);
        const sb = b.store(); const r1 = b.J(STATE); done(b);
        const c = await page(sb); const r2 = c.J(STATE); done(c);
        const fin = next === "first" ? r2 : r1;
        if (!same(fin, clean) || !same(r2, clean) || (j <= N && mid.ckpt && mid.pend === 0)) bad.push({ j, next, mid: { pend: mid.pend, ckpt: mid.ckpt, wins: mid.wins }, fin, r2 });
      }
    }
    check("A every one of the " + N + " write points failing (and every write after it), page closed: the next page (or the one after, when its first write fails too) holds exactly the clean result, with nothing delivered again", !bad.length, { bad: bad.slice(0, 3), clean });
  } catch (e) { check('A' + " (the section could not run on this build: " + String(e).slice(0, 160) + ")", false); }

  /* ---------- B: this device refuses every write; the account rejects from the j-th write on; next page: working device and account ---------- */
  if (SECTIONS.includes('B')) try {
    const bad = [];
    for (let j = 1; j <= N + 1; j++) {
      const acct = { data: null, mode: (n) => (n >= j ? "reject" : "ok") };
      const a = await page({}, { localRefuse: [SAVE], acct }); a.J(RUNSCRIPT("() => false")); await sleep(30); const st = a.store(); done(a);
      const acct2 = { data: acct.data, mode: "ok" };
      const b = await page(st, { acct: acct2 }); await sleep(30); const r1 = b.J(STATE); const sb = b.store(); done(b);
      const c = await page(sb, { acct: acct2 }); await sleep(30); const r2 = c.J(STATE); done(c);
      if (!same(r1, clean) || !same(r2, clean)) bad.push({ j, r1, r2 });
    }
    check("B this device refusing every save write (its waiting list still writable) and the account rejecting from each write on: the next pages (account merged first, then the waiting credits) hold exactly the clean result, once", !bad.length, { bad: bad.slice(0, 2), clean });
  } catch (e) { check('B' + " (the section could not run on this build: " + String(e).slice(0, 160) + ")", false); }

  /* ---------- C: interrupted: the account write never answers and the page closes ---------- */
  if (SECTIONS.includes('C')) try {
    const bad = [];
    /* validation Z3: account writes go one at a time, so a run makes fewer of them than saves (a save made while one is in flight is sent,
       as the newest snapshot, when it answers): count them on a working account first, and hang from each of them in turn */
    const t0 = { data: null, mode: "ok" }; { const a = await page({}, { localRefuse: [SAVE], acct: t0 }); a.J(RUNSCRIPT("() => false")); await sleep(60); done(a); }
    const T = t0.n;
    let hung = 0;
    for (let j = 1; j <= T + 1; j++) {
      const acct = { data: null, mode: (n) => (n >= j ? "hang" : "ok") };
      const a = await page({}, { localRefuse: [SAVE], acct }); a.J(RUNSCRIPT("() => false")); await sleep(30);
      const mid = a.J(`return { wait: WK_WAIT.length, pend: JSON.parse(localStorage.getItem('${PEND}') || '[]').length, hang: !!SAVE.fly }`); const st = a.store(); done(a);
      const acct2 = { data: acct.data, mode: "ok" };
      const b = await page(st, { acct: acct2 }); await sleep(30); const r1 = b.J(STATE); done(b);
      if (acct.n >= j) hung++;
      if (!same(r1, clean) || (acct.n >= j && mid.pend === 0)) bad.push({ j, mid, r1, writes: acct.n });
    }
    check("C an account write that never answers is never storage (hanging from each of the " + T + " account writes a run makes, and after them): its credits stay on the device's list, and the next page settles them once onto the account's last copy (exactly the clean result)", !bad.length && hung >= T, { bad: bad.slice(0, 2), clean, T, hung });
  } catch (e) { check('C' + " (the section could not run on this build: " + String(e).slice(0, 160) + ")", false); }

  /* ---------- D: account writes one at a time (validation Z3), answered and refused ---------- */
  if (SECTIONS.includes('D')) try {
    const a = await page({}, { localRefuse: [SAVE], acct: { data: null, mode: "ok" } });
    const r = await (async () => {
      const W = `({ wait: WK_WAIT.length, pend: JSON.parse(localStorage.getItem('${PEND}') || '[]').length, dirty: !!SAVE.dirty, n: window.__acks.length, open: window.__acks.filter(x => !x.done).length })`;
      a.J(`startGame(1); while (g.ui === 'pick') choose(0); g.practice = false; if (g.route) g.route.test = false; g.wkEv = []; WK_PEND = [];
        window.__acks = []; SAVE.doc = { set: (d) => new Promise((res, rej) => window.__acks.push({ res, rej, d, done: 0 })) };
        window.__ok = (i) => { const x = window.__acks[i]; x.done = 1; x.res(); }; window.__no = (i) => { const x = window.__acks[i]; x.done = 1; x.rej(new Error('refused')); };
        g.roomN = 50; wkBatch(() => wkEvent('room', { c: 1 })); g.roomN = 51; wkBatch(() => wkEvent('room', { c: 1 })); return 1`);
      const s0 = a.J(`return ${W}`);   // the second save waits behind the first write
      a.J(`window.__ok(0); return 1`); await sleep(20);   // the first answers: the newest snapshot (both credits) goes at once
      const s1 = a.J(`return ${W}`);
      a.J(`window.__ok(1); return 1`); await sleep(20);
      const s2 = a.J(`return ${W}`);
      a.J(`g.roomN = 52; wkBatch(() => wkEvent('room', { c: 1 })); g.roomN = 53; wkBatch(() => wkEvent('room', { c: 1 })); return 1`);
      a.J(`window.__no(2); return 1`); await sleep(20);   // refused while a newer save waits: the newest snapshot goes at once
      const s3 = a.J(`return ${W}`);
      a.J(`window.__ok(3); return 1`); await sleep(20);
      const s4 = a.J(`return ${W}`);
      a.J(`g.roomN = 54; wkBatch(() => wkEvent('room', { c: 1 })); window.__no(window.__acks.length - 1); return 1`); await sleep(20);
      const s5 = a.J(`return Object.assign(${W}, { rtMs: SAVE.rtMs })`);
      await sleep(3300);   // a refused write with nothing behind it is written again by itself
      const s6 = a.J(`return ${W}`);
      a.J(`window.__ok(window.__acks.length - 1); return 1`); await sleep(20);
      const s7 = a.J(`return ${W}`);
      return { s0, s1, s2, s3, s4, s5, s6, s7 };
    })();
    done(a);
    check("D two credits saved while a write is in flight: only one account write is ever open; both credits wait; the first answering sends the newest snapshot at once, and the credits leave the list only when a write holding them is acknowledged",
      r.s0.n === 1 && r.s0.open === 1 && r.s0.wait === 2 && r.s0.pend === 2 && r.s1.n === 2 && r.s1.open === 1 && r.s1.wait === 1 && r.s2.open === 0 && r.s2.wait === 0 && r.s2.pend === 0 && !r.s2.dirty, r);
    check("D a write refused while a newer save waits: the newest snapshot goes at once (still one open), and both credits wait until it is acknowledged, then neither",
      r.s3.open === 1 && r.s3.n === 4 && r.s3.wait === 2 && r.s3.pend === 2 && r.s4.wait === 0 && r.s4.pend === 0 && !r.s4.dirty, r);
    check("D a refused write with nothing behind it is written again by itself (about 3 seconds later), and its credit leaves the list once that write is acknowledged",
      r.s5.wait === 1 && r.s5.dirty && r.s5.open === 0 && r.s6.n === r.s5.n + 1 && r.s6.open === 1 && r.s7.wait === 0 && r.s7.pend === 0 && !r.s7.dirty, r);
  } catch (e) { check('D' + " (the section could not run on this build: " + String(e).slice(0, 160) + ")", false); }

  /* ---------- H: nothing on this device can be written (save and waiting list refused) and the account refuses, then accepts ---------- */
  if (SECTIONS.includes('H')) try {
    const a = await page({}, { localRefuse: [SAVE, PEND, PVP], acct: { data: null, mode: "ok" } });
    const bu = `const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e)`;
    const r = await (async () => {
      a.J(`startGame(1); while (g.ui === 'pick') choose(0); g.practice = false; if (g.route) g.route.test = false; g.wkEv = []; WK_PEND = [];
        window.__acks = []; SAVE.doc = { set: (d) => new Promise((res, rej) => window.__acks.push({ res, rej, d })) };
        window.__s0 = META.shards | 0; g.roomN = 60; wkBatch(() => wkEvent('room', { c: 1 })); return 1`);
      const s0 = a.J(`return { wait: WK_WAIT.length, vol: !!SAVE.vol, n: window.__acks.length, got: (META.shards | 0) - window.__s0 }`);
      a.J(`window.__acks[0].done = true; window.__acks[0].rej(new Error('refused')); window.__p0 = META.pf.c.pvp | 0; pfMatch(true, 'duel', 'H1'); return 1`); await sleep(20);   // and a competitive win, whose own list cannot be written either
      const s1 = a.J(`${bu}; return { wait: WK_WAIT.length, vol: !!SAVE.vol, pvpVol: !!SAVE.pvpVol, asked: e.defaultPrevented, got: (META.shards | 0) - window.__s0 }`);
      await sleep(3300);   // the retry comes by itself
      const s2 = a.J(`return { n: window.__acks.length, wait: WK_WAIT.length }`);
      /* review round: one write at a time, and a save made while one is in flight goes when it answers: acknowledge until none is left */
      for (let i = 0; i < 6; i++) { a.J(`window.__acks.forEach(x => { if (!x.done) { x.done = true; x.res(); } }); return 1`); await sleep(20); }
      const s3 = a.J(`${bu}; const d = window.__acks[window.__acks.length - 1].d; return { writes: window.__acks.length, wait: WK_WAIT.length, vol: !!SAVE.vol, pvpVol: !!SAVE.pvpVol, asked: e.defaultPrevented, acct: d.shards - window.__s0, pvp: ((d.pf && d.pf.c && d.pf.c.pvp) | 0) - window.__p0 }`);
      return { s0, s1, s2, s3 };
    })();
    done(a);
    check("H nothing on this device writable and the account refusing: the credit and a competitive win stay on the page (never dropped or rolled back), closing the page asks first, the write is retried by itself and, once acknowledged, holds both once and the question stops",
      r.s0.wait === 1 && r.s0.vol && r.s0.got > 0 && r.s1.wait === 1 && r.s1.vol && r.s1.pvpVol && r.s1.asked && r.s1.got === r.s0.got && r.s2.n === 2 && r.s3.wait === 0 && !r.s3.vol && !r.s3.pvpVol && !r.s3.asked && r.s3.acct === r.s0.got && r.s3.pvp === 1, r);
  } catch (e) { check('H' + " (the section could not run on this build: " + String(e).slice(0, 160) + ")", false); }

  /* ---------- I: after a run's result counted (closed): its own credits made again, other credits made twice, its old checkpoint ---------- */
  if (SECTIONS.includes('I')) try {
    const a = await page({ bbi_route: "map" });
    const r0 = a.J(`startGame(1); while (g.ui === 'pick') choose(0); g.practice = false; g.wkEv = []; WK_PEND = [];
      for (let i = 0; i < 3; i++) update(STEP); const ck = runAuto(true) ? localStorage.getItem('${RUN}') : null;
      const rid = g.runId; pfOt(rid + ':otA'); const ot0 = META.pf.c.ot | 0; endRun(true);
      return { rid, ck, ot0, ot1: META.pf.c.ot | 0, closed: CampaignMap.endHas(META.endH, rid), left: localStorage.getItem('${RUN}') }`);
    a.J(`pfOt(${JSON.stringify("")} + g.runId + ':otA'); return 1`); await sleep(5);
    a.J(`pfOt('free:1'); return 1`); await sleep(5);
    a.J(`pfOt('free:1'); return 1`); await sleep(5);
    const r1 = a.J(`return { ot: META.pf.c.ot | 0, pend: WK_PEND.length }`);
    const st = a.store(); done(a);
    st[RUN] = r0.ck;   // the run's old checkpoint comes back (a removal that never happened)
    const b = await page(st);
    const r2 = b.J(`const btn = document.getElementById('resumeRunBtn'); runTitle(); return { hidden: !!(btn && btn.hidden), load: runLoad() !== null, resumed: runResume(), mode: g.mode, left: localStorage.getItem('${RUN}'), ot: META.pf.c.ot | 0 }`);
    done(b);
    check("I after a run's result counted: its own Overtime made again counts nothing, another credit made twice (ms apart) counts once",
      r0.closed && r0.ot1 >= 1 && r1.ot === r0.ot1 + 1 && r1.pend === 0, { r0: Object.assign({}, r0, { ck: !!r0.ck }), r1 });
    check("I a checkpoint left by a run whose result already counted is not offered and not resumed after a reload (and is removed)",
      !!r0.ck && !r2.load && r2.hidden && !r2.resumed && r2.left === null && r2.ot === r1.ot, r2);
  } catch (e) { check('I' + " (the section could not run on this build: " + String(e).slice(0, 160) + ")", false); }

  /* ---------- J: the next page's first writes fail while it settles the waiting list (the run's result first or last on it) ---------- */
  if (SECTIONS.includes('J')) try {
    const bad = [];
    const a = await page({}); a.J(RUNSCRIPT("() => true")); const st0 = a.store(); done(a);   // every write refused: everything waits on the device
    const list0 = JSON.parse(st0[PEND] || "[]");
    for (const order of ["as stored", "result first"]) {
      for (let k = 1; k <= 4; k++) {
        const st = Object.assign({}, st0);
        const l = list0.slice(); if (order === "result first") l.sort((x, y) => (y.t === "re") - (x.t === "re"));
        st[PEND] = JSON.stringify(l);
        const b = await page(st, { failFirst: k });
        for (let t = 0; t < 6; t++) b.J(`window.__saveFail = null; wkFlush(); return 1`);   // the game's next settles
        const r1 = b.J(STATE); const sb = b.store(); done(b);
        const c = await page(sb); const r2 = c.J(STATE); done(c);
        if (!same(r1, clean) || !same(r2, clean)) bad.push({ order, k, r1, r2 });
      }
    }
    check("J the waiting list settled on a page whose first 1 to 4 writes fail (the run's result as stored and moved first): exactly the clean result, never the result closing the run ahead of a credit of it",
      list0.length > 0 && !bad.length, { n: list0.length, bad: bad.slice(0, 2), clean });
  } catch (e) { check("J (the section could not run on this build: " + String(e).slice(0, 160) + ")", false); }

  /* ---------- E: duplicate commands and replays ---------- */
  if (SECTIONS.includes('E')) try {
    const a = await page({}); const r = a.J(RUNSCRIPT("() => false", true)); const twice = a.J(STATE); done(a);
    check("E every credit made twice in a row (and the run's result three times): exactly the clean result", same(twice, clean), { twice, clean });
    /* a closed run's events delivered again: a page whose run failed every write keeps a waiting list; a copy of that list is put back after
       the run has settled and closed */
    const b = await page({}); const rb = b.J(RUNSCRIPT("(n) => n >= 2")); const stb = b.store(); done(b);
    const old = stb[PEND];
    const c = await page(stb); const r1 = c.J(STATE); const stc = c.store(); done(c);
    const d = await page(Object.assign({}, stc, { [PEND]: old })); const r2 = d.J(STATE); const std = d.store(); done(d);
    const e = await page(std); const r3 = e.J(STATE); done(e);
    check("E a finished run's waiting list delivered again after it settled (a stale copy of the device's list): nothing counts twice, the list empties",
      same(r1, clean) && same(r2, clean) && same(r3, clean) && !!old, { r1, r2, clean, oldLen: old && JSON.parse(old).length });
    /* an abandoned (unfinished) run: its waiting credits settle once even though its result never comes */
    const f = await page({});
    f.J(`startGame(1); while (g.ui === 'pick') choose(0); g.practice = false; if (g.route) g.route.test = false; g.wkEv = []; WK_PEND = []; window.__saveFail = () => true;
      g.roomN = 70; wkBatch(() => wkEvent('room', { c: 1 })); g.roomN = 71; pfClue(3); window.__saveFail = null; return 1`);
    const stf = f.store(); done(f);
    const h = await page(stf); const rh = h.J(`return { shards: META.shards | 0, clue3: !!META.pf.cons.found['3'], pend: JSON.parse(localStorage.getItem('${PEND}') || '[]').length, runs: META.runs | 0 }`); const sth = h.store(); done(h);
    const i = await page(Object.assign({}, sth, { [PEND]: stf[PEND] })); const ri = i.J(`return { shards: META.shards | 0, clue3: !!META.pf.cons.found['3'], pend: JSON.parse(localStorage.getItem('${PEND}') || '[]').length }`); done(i);
    check("E an abandoned run (no result ever): its waiting credits settle once after a reload, and once only when its list comes back",
      rh.shards > 0 && rh.clue3 && rh.pend === 0 && rh.runs === 0 && ri.shards === rh.shards && ri.clue3 && ri.pend === 0, { rh, ri });
  } catch (e) { check('E' + " (the section could not run on this build: " + String(e).slice(0, 160) + ")", false); }

  /* ---------- F: legacy shapes ---------- */
  if (SECTIONS.includes('F')) try {
    /* a waiting list and save as 75b19cd wrote them: the same run on the old build, every write failing from the 2nd on */
    const OLD = process.env.OLD_BUILD || "/tmp/old-75b.html";
    if (fs.existsSync(OLD)) {
      const osrc = fs.readFileSync(OLD, "utf8").replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK");
      const ohtml = osrc.replace(HOOK_AT, HOOK_AT + "  if (typeof window !== 'undefined' && window.__saveFail && window.__saveFail()) return false;   // test-only hook\n");
      const o = await makePage(OLD, "old" + pageN++, { html: ohtml }); await sleep(250);
      o.J = (body) => JSON.parse(o.ev("JSON.stringify((() => { " + body + " })())"));
      o.J(`startGame(1); while (g.ui === 'pick') choose(0); g.practice = false; if (g.route) g.route.test = false; g.wkEv = []; WK_PEND = []; window.__w = 0; window.__saveFail = () => ++window.__w >= 2;
        g.roomN = 80; wkBatch(() => wkEvent('room', { c: 1 })); g.roomN = 81; wkBatch(() => wkEvent('room', { c: 1 })); g.roomN = 82; g.area = 'swarm'; wkAreaWin(false, true, false); window.__saveFail = null; return 1`);
      const ost = JSON.parse(o.ev(`JSON.stringify((() => { const s = {}; for (const k of ${JSON.stringify([SAVE, PEND, PVP, RUN])}) s[k] = localStorage.getItem(k); return s; })())`));
      const oshards = JSON.parse(o.ev("JSON.stringify(META.shards)"));
      o.close();
      const n = await page(ost); const rn = n.J(`return { shards: META.shards | 0, pend: JSON.parse(localStorage.getItem('${PEND}') || '[]').length, beat: META.risk.beat.indexOf('main:swarm') >= 0 }`); const stn = n.store(); done(n);
      const m = await page(stn); const rm = m.J(`return { shards: META.shards | 0, pend: JSON.parse(localStorage.getItem('${PEND}') || '[]').length }`); done(m);
      const want = (() => { return null; })();
      check("F a waiting list and save written by 75b19cd: loaded by this build, settled once (two Rooms and a boss with its record), kept after another reload",
        rn.pend === 0 && rn.beat && rn.shards > oshards && rm.shards === rn.shards && rm.pend === 0, { oldPend: ost[PEND] && JSON.parse(ost[PEND]).length, oshards, rn, rm });
    } else notes.push("F legacy waiting list: no old build at " + OLD + " (git show 75b19cd:index.html > /tmp/old-75b.html)");
    /* an older build could count a run's result while one of its payouts still waited on the device (it did not settle the result last).
       That payout must still settle on this build, by its own key, once: the state is built here as such a build left it (the payout's
       write refused and waiting on the device, then the result counted and saved) */
    {
      const a0 = await page({});
      const r0 = a0.J(`startGame(1); while (g.ui === 'pick') choose(0); g.practice = false; if (g.route) g.route.test = false; g.wkEv = []; WK_PEND = [];
        g.runId = 'LGX'; g.areasDone = []; const s0 = META.shards | 0; window.__saveFail = () => true; g.roomN = 3; wkBatch(() => wkEvent('room', { c: 1 })); window.__saveFail = null;
        const waiting = JSON.parse(localStorage.getItem('${PEND}') || '[]').length;
        const r = CampaignMap.recordEnd(META, { runId: 'LGX', end: 'win' }); META.runs = r.save.runs; META.wins = r.save.wins; META.ended = r.save.ended; META.endH = r.save.endH;
        g.wkEv = []; g.runId = 'other'; saveMeta(); return { s0, waiting, shardsNow: META.shards | 0, wins: META.wins }`);
      const st = a0.store(); done(a0);
      const b0 = await page(st); const r1 = b0.J(`return { shards: META.shards | 0, pend: JSON.parse(localStorage.getItem('${PEND}') || '[]').length }`);
      const again = b0.J(`startGame(1); while (g.ui === 'pick') choose(0); g.practice = false; if (g.route) g.route.test = false; g.wkEv = []; g.runId = 'LGX'; g.areasDone = []; g.roomN = 3;
        const s = META.shards | 0; wkBatch(() => wkEvent('room', { c: 1 })); return { gain: (META.shards | 0) - s }`);
      const sb = b0.store(); done(b0);
      const c0 = await page(sb); const r2 = c0.J(`return { shards: META.shards | 0 }`); done(c0);
      check("F a run whose result an older build counted while its room payout still waited on the device: the payout settles once on this build (its own key), and delivered again pays nothing",
        r0.waiting === 1 && r0.shardsNow === r0.s0 && r1.shards > r0.s0 && r1.pend === 0 && again.gain === 0 && r2.shards === r1.shards, { r0, r1, again, r2 });
    }
    /* fingerprint ledgers at and past the old 10,000 cap, saved and reloaded: nothing replays, nothing is dropped */
    const a = await page({});
    a.J(`let d = { runs: 0, wins: 0, ended: [] }; for (let i = 0; i < 10050; i++) d = CampaignMap.recordEnd(d, { runId: 'lg' + i, end: 'win' }).save;
      META.runs = d.runs; META.wins = d.wins; META.ended = d.ended; META.endH = d.endH;
      let P = Personnel.blank(); for (let i = 0; i < 10050; i++) P = Personnel.bump(P, 'pvp', 1, 'm' + i + ':duel').prof; META.pf = P;
      let L = CampaignSecrets.clean(META.disc).tally; for (let i = 0; i < 10050; i++) L = CampaignSecrets.milestone(L, { kind: 'assignment', id: 'lg' + i + ':n' }).ledger; META.disc = Object.assign(CampaignSecrets.clean(META.disc), { tally: L });
      saveMeta(); return 1`);
    const st = a.store(); done(a);
    const b = await page(st);
    const r = b.J(`startGame(1); while (g.ui === 'pick') choose(0); g.practice = false; if (g.route) g.route.test = false;
      const w0 = META.wins, p0 = META.pf.c.pvp | 0, t0 = JSON.stringify(META.disc.tally.cleared);
      const again = []; for (const i of [0, 1, 4999, 9999, 10000, 10049]) { g.runId = 'lg' + i; metaRunEnd(true); pfMatch(true, 'duel', String(i)); discDo({ k: 'mile', id: 'lg' + i + ':n', skipped: false }, 'mile:lg' + i); }
      g.runId = 'lgNEW'; metaRunEnd(true); pfMatch(true, 'duel', 'NEW');
      return { w0, w1: META.wins, p0, p1: META.pf.c.pvp | 0, t0, t1: JSON.stringify(META.disc.tally.cleared), endH: META.endH.length / 9, pfh: META.pf.h.length / 9 }`);
    done(b);
    check("F ledgers past the old 10,000 cap (10,050 runs, competitive wins, milestones): after a save and a reload every one delivered again counts nothing, and a new one counts once",
      r.w1 === r.w0 + 1 && r.p1 === r.p0 + 1 && r.t0 === r.t1 && r.endH >= 10051 && r.pfh >= 10051, r);
  } catch (e) { check('F' + " (the section could not run on this build: " + String(e).slice(0, 160) + ")", false); }

  /* ---------- G: partial confirmation in a shared run, with an earlier failure, swept ---------- */
  if (SECTIONS.includes('G')) try {
    const bad = [];
    for (let conf = 6; conf <= 14; conf += 2) for (let failAt = 1; failAt <= 3; failAt++) {
      const a = await page({});
      const r = a.J(`startGame(1); while (g.ui === 'pick') choose(0); g.wkEv = []; WK_PEND = []; const R = 'Gs';
        WKNET.on = () => true; WKNET.me = () => 0;
        g.wkEv.push({ t: 'room', c: 0, k: R + ':5:2:room', pr: 0, ps: [0], f: 5 }, { t: 'mini', k: R + ':5:3:mini', pr: 0, ps: [0], f: 7 }, { t: 'rk', id: 'mini:x', x: 'mini:x', k: R + ':5:3:rk:mini:x', pr: 0, ps: [0], f: 9 },
          { t: 'boss', z: 'vault', d: 0, k: R + ':6:4:boss', pr: 0, ps: [0], f: 10 }, { t: 'rk', id: 'beat:main:vault', x: 'beat:main:vault', k: R + ':6:4:rk:beat:main:vault', pr: 0, ps: [0], f: 12 });
        let w = 0; window.__saveFail = () => ++w >= ${failAt}; wkFlush(${conf}); window.__saveFail = null;
        const pend = JSON.parse(localStorage.getItem('${PEND}') || '[]').map(e => e.k);
        return { pend }`);
      const st = a.store(); done(a);
      const b = await page(st); const r1 = b.J(`return { sk: META.wk.sk.filter(k => /^Gs:/.test(k)), beat: META.risk.beat.slice() }`); done(b);
      const enc = (k) => k.split(":").slice(0, 3).join(":");
      const groups = { "Gs:5:3": ["Gs:5:3:mini", "Gs:5:3:rk:mini:x"], "Gs:6:4": ["Gs:6:4:boss", "Gs:6:4:rk:beat:main:vault"] };
      for (const [g, ks] of Object.entries(groups)) {
        const inPend = ks.filter((k) => r.pend.indexOf(k) >= 0).length, inSave = ks.filter((k) => r1.sk.indexOf(k) >= 0).length;
        if ((inPend && inPend !== ks.length) || (inSave && inSave !== ks.length)) bad.push({ conf, failAt, g, pend: r.pend, sk: r1.sk });
      }
    }
    check("G a shared run's encounters confirmed at every point (steps 6 to 14) with the 1st, 2nd or 3rd write failing: never part of an encounter on the device's list or in a save after the reload", !bad.length, bad.slice(0, 3));
  } catch (e) { check('G' + " (the section could not run on this build: " + String(e).slice(0, 160) + ")", false); }

  check("no page errors", !errs.length, errs.slice(0, 4));
  for (const n of notes) console.log("NOTE " + n);
  const ok = checks.every(Boolean);
  console.log((ok ? "ALL PASS " : "FAILED ") + checks.filter(Boolean).length + "/" + checks.length);
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
