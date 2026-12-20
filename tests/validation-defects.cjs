/* Audit 2 validation round (BBI-Audit-2-Validation.md at 8fea85b, an audit of d6fdd2b): findings Z1 to Z4 as permanent regression checks,
   each reproduced first on d6fdd2b, with the sweep around each. jsdom, on isolated device stores; an account is a stand-in object that the
   page reaches through the same claude.use calls the game makes. Every check reads the stored rewards themselves (shards, wins, runs, the
   Recipe Book, blueprints, the defeat record, Employment History), never only whether a key reads as settled.
     Z1 a guest's refused recipe and blueprint (seats 0 to 3, with the result in the same refused write): after reloads, with the next
        page's first writes refused, a changed seat, the result moved to the front of the list, or a new run started first, the run must
        not close before them; recipe, blueprint, the win and the history must all be stored, once, through two more reloads and a replay
     Z2 no account, the save and the device's list both refused: the run's confirmed unsaved credits make closing the page ask; storage that
        comes back while the player is idle saves them by itself (once), after which closing no longer asks; also with a failed retry first,
        an account write that throws at once, and an account that refuses first
     Z3 the account: two whole-save writes must never be in flight at once (the runtime's guidance: one write at a time per document), so a
        store that commits them in reverse cannot leave the older snapshot on top; a fresh page reading only the account sees the newest. A
        write that never answers holds the later ones back, and their credits wait on the device for the next page
     Z5 the sweep around Z1, every seat: two runs in a row as the same guest, stacked reloads, both runs' credits and results interleaved on
        one list, a partly available account, and a guest's waiting list written by d6fdd2b
     Z4 storage: a closed run keeps no result key; the save grows by the same amount per finished run before and after the 600-key list
        fills and around the old 10,000 limit (measured on the serialized save)
   Run: NODE_PATH=<jsdom, three@0.128.0> node tests/validation-defects.cjs [index.html]   (SECTIONS=Z1,Z4 to run some) */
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
const SECTIONS = (process.env.SECTIONS || "Z1,Z5,Z2,Z3,Z4").split(",");
const checks = [];
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 1600))); };
const errs = [];
let pageN = 0;
/* a page on the given stores. o.refuse: keys this device refuses to write (window.__refuse, which the test can change while the page is
   open: storage coming back). o.failFirst: the page's own first n saves fail (the settle it makes while loading included). o.acct: a
   stand-in account { data, mode }: mode 'ok', 'reject', 'hang', 'throw' (set throws at once), 'manual' (the test answers each write:
   window.__acct holds { d, ok(), no() } and the store commits a write when it is answered ok), or a function (n) -> one of those */
async function page(store, o) {
  o = o || {};
  const p = await makePage(file, "vd" + pageN++, { html, before: (w) => {
    for (const [k, v] of Object.entries(store || {})) if (v !== null && v !== undefined) w.localStorage.setItem(k, v);
    if (o.failFirst) { let n = 0; w.__saveFail = () => ++n <= o.failFirst; }
    w.__refuse = (o.refuse || []).slice();
    const S = w.Storage.prototype, set0 = S.setItem; S.setItem = function (k, v) { if (this === w.localStorage && w.__refuse.indexOf(k) >= 0) throw new Error("refused"); return set0.apply(this, arguments); };
    if (o.acct) {
      const A = o.acct; A.n = A.n || 0; w.__acct = [];
      const doc = { get: () => Promise.resolve({ exists: !!A.data, data: () => JSON.parse(JSON.stringify(A.data)) }),
        set: (d) => { const n = ++A.n, m = typeof A.mode === "function" ? A.mode(n) : A.mode, copy = JSON.parse(JSON.stringify(d));
          if (m === "throw") throw new Error("account threw");
          if (m === "hang") return new Promise(() => {});
          if (m === "reject") return Promise.reject(new Error("account refused"));
          if (m === "manual") return new Promise((res, rej) => w.__acct.push({ d: copy, ok: () => { A.data = copy; res(); }, no: () => rej(new Error("refused")) }));
          return new Promise((res) => setTimeout(() => { A.data = copy; res(); }, 0)); } };
      w.claude = { use: async (k) => (k === "user" ? { id: async () => "acct" } : k === "db" ? { doc: () => doc } : null) };
    }
  } });
  await sleep(o.acct ? 400 : 250);
  p.J = (body) => JSON.parse(p.ev("JSON.stringify((() => { " + body + " })())"));
  p.store = () => p.J(`const s = {}; for (const k of ${JSON.stringify([SAVE, PEND, PVP, RUN])}) s[k] = localStorage.getItem(k); return s`);
  return p;
}
const done = (p) => { if (p.errors.length) errs.push(...p.errors.slice(0, 2)); p.close(); };
/* the stored rewards themselves: from memory and from the saved copy */
const READ = (id) => `const d = (() => { try { return JSON.parse(localStorage.getItem('${SAVE}') || 'null'); } catch (e) { return null; } })();
  const pick = (x) => !x ? null : { wins: x.wins | 0, runs: x.runs | 0, shards: x.shards | 0, rec: ((x.wk && x.wk.rec) || []).indexOf(${JSON.stringify(id)}) >= 0, bp: ((x.wk && x.wk.bp) || []).indexOf('twins') >= 0,
    hist: (x.pf && x.pf.hist || []).length, beat: ((x.risk && x.risk.beat) || []).slice().sort().join(',') };
  return { mem: pick(META), saved: pick(d), pend: JSON.parse(localStorage.getItem('${PEND}') || '[]').map(e => e.t).sort().join(',') }`;
const START = `startGame(1); while (g.ui === 'pick') choose(0); g.practice = false; if (g.route) g.route.test = false; g.wkEv = []; WK_PEND = [];`;
const NEWRUN = `startGame(1); while (g.ui === 'pick') choose(0); g.practice = false; if (g.route) g.route.test = false;`;   // a new run, the device's waiting credits kept
const asSeat = (i) => `WKNET.me = () => ${i}; WKNET.idx = () => ${i}; WKNET.on = () => true;`;

(async () => {
  /* ======================= Z1: a guest's refused credits must keep the run open ======================= */
  if (SECTIONS.includes("Z1")) try {
    const DUO = (await (async () => { const q = await page({}); const id = q.J(`return Object.values(PW).find(p => p.duo).id`); done(q); return id; })());
    /* the audit's recipe: a blank profile per seat, the profile save refused (the device's list writable), the real award producer */
    const audit = [];
    for (let i = 0; i < 4; i++) {
      const a = await page({}, { refuse: [SAVE] });
      const r0 = a.J(`${START} ${asSeat(i)} const rid = g.runId; const pfd = !!pfRunData(); wkGot(PW[${JSON.stringify(DUO)}]); wkRunEnd(true); wkFlush(1); return { rid, pfd, list: wkPendList().map(e => e.t).sort().join(',') }`);
      let s = a.store(); done(a);
      const seen = [];
      for (const failFirst of [1, 0, 0]) { const b = await page(s, { failFirst }); seen.push(b.J(READ(DUO))); s = b.store(); done(b); }
      /* the same result and awards delivered again, as the same seat in the same run */
      const c = await page(s); const rep = c.J(`${START} ${asSeat(i)} g.runId = ${JSON.stringify(r0.rid)}; g.areasDone = []; g.roomN = 0; wkGot(PW[${JSON.stringify(DUO)}]); wkRunEnd(true); wkFlush(1); WKNET.on = () => false; WKNET.me = () => 0; return 1`);
      const after = c.J(READ(DUO)); s = c.store(); done(c);
      const d = await page(s); const last = d.J(READ(DUO)); done(d);
      audit.push({ i, r0, seen, after, last, rep });
    }
    const good = (x, hist) => x && x.wins === 1 && x.runs === 1 && x.rec && x.bp && x.hist === hist;
    for (const A of audit) {
      const hist = A.r0.pfd ? 1 : 0;
      check(`Z1 the audit's case, seat ${A.i}: recipe and blueprint refused with the result; after reloads (the first one's first write refused) the win, the recipe, the blueprint and the history are all stored, once, through two more reloads and a replay`,
        A.r0.list.indexOf("rec") >= 0 && A.r0.list.indexOf("bp") >= 0 && A.r0.list.indexOf("re") >= 0 && good(A.seen[1].mem, hist) && good(A.seen[1].saved, hist) && good(A.seen[2].saved, hist) && good(A.after.saved, hist) && good(A.last.saved, hist) && A.last.pend === "" &&
        A.seen.every((x) => !x.saved || (x.saved.wins === 1) === (x.saved.rec && x.saved.bp) || x.saved.wins === 0), A);
    }
    /* the sweep: every seat x the next page's first 1 to 3 writes refused x the result as stored or first x the next page as another seat
       in a new shared run, or starting a new solo run before anything settles */
    const bad = [];
    let n = 0;
    for (let i = 0; i < 4; i++) {
      const a = await page({}, { refuse: [SAVE] });
      const r0 = a.J(`${START} ${asSeat(i)} const rid = g.runId; const pfd = !!pfRunData(); wkGot(PW[${JSON.stringify(DUO)}]); wkRunEnd(true); wkFlush(1); return { rid, pfd }`);
      const s0 = a.store(); done(a);
      const hist = r0.pfd ? 1 : 0;
      for (const k of [1, 2, 3]) for (const order of ["as stored", "result first"]) for (const next of ["title screen", "another seat", "new solo run"]) {
        n++;
        const st = Object.assign({}, s0);
        const l = JSON.parse(st[PEND] || "[]"); if (order === "result first") l.sort((x, y) => (y.t === "re") - (x.t === "re")); st[PEND] = JSON.stringify(l);
        const b = await page(st, { failFirst: k });
        if (next === "another seat") b.J(`${NEWRUN} ${asSeat((i + 1) % 4)} for (let t = 0; t < 4; t++) { window.__saveFail = null; wkFlush(1); } WKNET.on = () => false; WKNET.me = () => 0; WKNET.idx = (p) => g.ps.indexOf(p); return 1`);
        else if (next === "new solo run") b.J(`${NEWRUN} for (let t = 0; t < 4; t++) { window.__saveFail = null; wkFlush(); } return 1`);
        else b.J(`for (let t = 0; t < 4; t++) { window.__saveFail = null; wkFlush(); } return 1`);
        const r1 = b.J(READ(DUO)); const sb = b.store(); done(b);
        const c = await page(sb); const r2 = c.J(READ(DUO)); done(c);
        if (!good(r1.saved, hist) || !good(r2.saved, hist) || r2.pend !== "") bad.push({ i, k, order, next, r1, r2 });
      }
    }
    check(`Z1 sweep (${n} cases): every seat, the next page's first 1 to 3 writes refused, the result as stored or moved first, the next page on the title screen, as another seat in a new shared run, or in a new solo run: the win, recipe, blueprint and history stored once, nothing left waiting`,
      !bad.length, { bad: bad.slice(0, 2), count: bad.length });
  } catch (e) { check("Z1 (the section could not run on this build: " + String(e).slice(0, 200) + ")", false); }

  /* ======================= Z5: the sweep around Z1 (consecutive runs, stacked reloads, old save shapes, a partly available account,
     competing runs on one list) ======================= */
  if (SECTIONS.includes("Z5")) try {
    const ids = await (async () => { const q = await page({}); const r = q.J(`const duo = Object.values(PW).find(p => p.duo).id, solo = Object.values(PW).find(p => !p.duo && !p.cut).id; return { duo, solo }`); done(q); return r; })();
    const READ2 = `const d = JSON.parse(localStorage.getItem('${SAVE}') || 'null'); if (!d) return null;
      return { wins: d.wins | 0, runs: d.runs | 0, rec: ((d.wk && d.wk.rec) || []).slice().sort().join(','), bp: ((d.wk && d.wk.bp) || []).join(','), hist: (d.pf && d.pf.hist || []).length,
        pend: JSON.parse(localStorage.getItem('${PEND}') || '[]').length }`;
    const want = [ids.duo, ids.solo].sort().join(",");
    const two = (i) => `${START} ${asSeat(i)} const h = !!pfRunData();
      wkGot(PW[${JSON.stringify(ids.duo)}]); wkRunEnd(true); wkFlush(1);
      startGame(1); while (g.ui === 'pick') choose(0); g.practice = false; if (g.route) g.route.test = false; ${asSeat(i)}
      wkGot(PW[${JSON.stringify(ids.solo)}]); wkRunEnd(true); wkFlush(1); return { h, list: wkPendList().map(e => e.t).sort().join(',') }`;
    const bad = [];
    for (let i = 0; i < 4; i++) {
      /* consecutive runs as the same guest, both refused; then reloads stacked: three pages each refusing its first write, then one that works */
      const a = await page({}, { refuse: [SAVE] }); const r0 = a.J(two(i)); let s = a.store(); done(a);
      for (let k = 0; k < 3; k++) { const b = await page(s, { failFirst: 1 }); s = b.store(); done(b); }
      const c = await page(s); const r1 = c.J(READ2); s = c.store(); done(c);
      const d = await page(s); const r2 = d.J(READ2); done(d);
      const H = r0.h ? 2 : 0;
      for (const [tag, r] of [["stacked", r1], ["stacked again", r2]]) if (!r || r.wins !== 2 || r.runs !== 2 || r.rec !== want || r.bp !== "twins" || r.hist !== H || r.pend !== 0) bad.push({ i, tag, r0, r });
      /* competing runs on one list: both runs' credits and results interleaved, results first, the next page refusing its first 1 or 2 writes */
      for (const k of [1, 2]) {
        const a2 = await page({}, { refuse: [SAVE] }); a2.J(two(i)); const st = a2.store(); done(a2);
        const l = JSON.parse(st[PEND] || "[]"); l.sort((x, y) => (y.t === "re") - (x.t === "re")); st[PEND] = JSON.stringify(l);
        const b = await page(st, { failFirst: k }); b.J(`for (let t = 0; t < 4; t++) { window.__saveFail = null; wkFlush(); } return 1`); const sb = b.store(); done(b);
        const c2 = await page(sb); const r3 = c2.J(READ2); done(c2);
        if (!r3 || r3.wins !== 2 || r3.rec !== want || r3.bp !== "twins" || r3.hist !== H || r3.pend !== 0) bad.push({ i, tag: "competing, first " + k + " refused", r3 });
      }
      /* a partly available account: the device's save refused, the account refusing its first two writes, then working (the next page) */
      const A = { data: null, mode: (n) => (n >= 2 && n <= 3 ? "reject" : "ok") };
      const a3 = await page({}, { refuse: [SAVE], acct: A }); a3.J(two(i)); const st3 = a3.store(); done(a3);
      const b3 = await page(st3, { refuse: [SAVE], acct: { data: A.data, mode: "ok" } }); await sleep(100); b3.J(`wkFlush(); return 1`); await sleep(50);
      const r4 = b3.J(`return { wins: META.wins | 0, rec: (META.wk.rec || []).slice().sort().join(','), bp: (META.wk.bp || []).join(','), pend: JSON.parse(localStorage.getItem('${PEND}') || '[]').length }`); done(b3);
      if (r4.wins !== 2 || r4.rec !== want || r4.bp !== "twins" || r4.pend !== 0) bad.push({ i, tag: "account partly available", r4, remote: A.data && { wins: A.data.wins, rec: A.data.wk && A.data.wk.rec } });
    }
    check("Z5 sweep, every seat: two runs in a row as the same guest, both refused, then three stacked reloads each refusing its first write: both wins, both recipes, the blueprint and both history lines stored once; both runs' credits and results interleaved on one list (results first) with the first 1 or 2 writes refused; and a partly available account: the same",
      !bad.length, { bad: bad.slice(0, 2), count: bad.length });
    /* an old save shape: the device's list and save written by d6fdd2b for a guest seat (the build this round started from), loaded here */
    const OLD = process.env.OLD_BUILD || "/tmp/old-d6f.html";
    if (fs.existsSync(OLD)) {
      const osrc = fs.readFileSync(OLD, "utf8").replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK");
      const res = [];
      for (let i = 1; i < 4; i++) {
        const o = await makePage(OLD, "old" + pageN++, { html: osrc, before: (w) => { const S = w.Storage.prototype, set0 = S.setItem; S.setItem = function (k, v) { if (this === w.localStorage && k === SAVE) throw new Error("refused"); return set0.apply(this, arguments); }; } }); await sleep(250);
        o.ev(`(() => { ${START} ${asSeat(i)} wkGot(PW[${JSON.stringify(ids.duo)}]); wkRunEnd(true); wkFlush(1); })()`);
        const ost = JSON.parse(o.ev(`JSON.stringify((() => { const s = {}; for (const k of ${JSON.stringify([SAVE, PEND, PVP, RUN])}) s[k] = localStorage.getItem(k); return s; })())`)); o.close();
        const b = await page(ost, { failFirst: 1 }); const sb = b.store(); done(b);
        const c = await page(sb); const r = c.J(READ2); done(c);
        res.push({ i, r, oldPend: JSON.parse(ost[PEND] || "[]").map((e) => e.t).sort().join(",") });
      }
      check("Z5 a guest's waiting list written by d6fdd2b (recipe, blueprint and result), loaded here with the first write refused, then reloaded: the win, the recipe and the blueprint all stored once (seats 1 to 3)",
        res.every((x) => x.r && x.r.wins === 1 && x.r.rec === ids.duo && x.r.bp === "twins" && x.r.pend === 0), res);
    }
  } catch (e) { check("Z5 (the section could not run on this build: " + String(e).slice(0, 200) + ")", false); }

  /* ======================= Z2: no account, nothing writable on the device ======================= */
  if (SECTIONS.includes("Z2")) try {
    const BU = `const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e); const asked = e.defaultPrevented`;
    const R2 = `return { wins: META.wins | 0, shards: META.shards | 0, beat: META.risk.beat.indexOf('main:swarm') >= 0, pend: JSON.parse(localStorage.getItem('${PEND}') || '[]').length,
      saved: (() => { const d = JSON.parse(localStorage.getItem('${SAVE}') || 'null'); return d ? { wins: d.wins | 0, shards: d.shards | 0, beat: ((d.risk && d.risk.beat) || []).indexOf('main:swarm') >= 0 } : null; })() }`;
    const PLAY = `${START} g.area = 'swarm'; g.roomN = 4; const s0 = META.shards | 0; wkAreaWin(false, true, false); endRun(true); window.__s0 = s0;`;
    /* restored after 0.2 s (the first retry, at 3 s, saves) or after 3.5 s (one retry failed first, the next at 6 s more) */
    const cases = [];
    for (const wait of [200, 3500]) {
      const a = await page({}, { refuse: [SAVE, PEND] });
      const r0 = a.J(`${PLAY} ${BU}; return { asked, vol: !!SAVE.vol, live: g.wkEv.filter(e => e.wf).map(e => e.t).sort().join(','), wait: WK_WAIT.length, pend: WK_PEND.length, wins: META.wins | 0 }`);
      await sleep(wait);
      const r1 = a.J(`${BU}; return { asked, vol: !!SAVE.vol }`);
      a.J(`window.__refuse = []; return 1`);   // storage comes back; nobody touches the page
      await sleep(wait < 1000 ? 3400 : 6600);
      const r2 = a.J(`${BU}; return { asked, vol: !!SAVE.vol, live: g.wkEv.filter(e => e.wf && !WK_DONE.has(e.k)).length, gain: (META.shards | 0) - window.__s0, wins: META.wins | 0 }`);
      const st = a.store(); done(a);
      const b = await page(st); const r3 = b.J(R2); const sb = b.store(); done(b);
      const c = await page(sb); const r4 = c.J(R2); done(c);
      cases.push({ wait, r0, r1, r2, r3, r4 });
    }
    for (const C of cases)
      check(`Z2 no account, the save and the device's list refused (storage back after ${C.wait} ms while idle): closing asks while the run's confirmed credits are unsaved, the page saves them by itself once storage returns, then closing no longer asks; after two reloads the boss, its defeat record and the win are stored once`,
        C.r0.asked && C.r0.vol && /boss/.test(C.r0.live) && /re/.test(C.r0.live) && C.r1.asked && !C.r2.asked && !C.r2.vol && C.r2.live === 0 && C.r2.wins === 1 && C.r2.gain > 0 &&
        C.r3.saved && C.r3.saved.wins === 1 && C.r3.saved.beat && C.r3.saved.shards === C.r2.gain + 0 && C.r3.pend === 0 && C.r4.saved && C.r4.saved.wins === 1 && C.r4.saved.shards === C.r3.saved.shards, C);
    /* an account whose write throws at once (twice), then works; and one that refuses first, then works; the device refuses both keys */
    const acc = [];
    for (const mode of ["throw", "reject"]) {
      const A = { data: null, mode: (n) => (n <= 3 ? mode : "ok") };
      const a = await page({}, { refuse: [SAVE, PEND], acct: A });
      const r0 = a.J(`${PLAY} ${BU}; return { asked, vol: !!SAVE.vol }`);
      await sleep(12000);   // the retries come by themselves
      const r1 = a.J(`${BU}; return { asked, vol: !!SAVE.vol, wins: META.wins | 0, gain: (META.shards | 0) - window.__s0 }`);
      done(a);
      const b = await page({}, { acct: { data: A.data, mode: "ok" } }); const r2 = b.J(R2); done(b);
      acc.push({ mode, r0, r1, r2, n: A.n, remote: A.data ? { wins: A.data.wins, shards: A.data.shards } : null });
    }
    for (const C of acc)
      check(`Z2 the device refusing both keys and the account ${C.mode === "throw" ? "throwing at once" : "refusing"} on its first writes: closing asks until a write holds the credits, the retries save them by themselves, then closing stops asking; a fresh device reading the account has the win and the boss once`,
        C.r0.asked && C.r0.vol && !C.r1.asked && !C.r1.vol && C.r1.wins === 1 && C.r1.gain > 0 && C.remote && C.remote.wins === 1 && C.r2.wins === 1 && C.r2.beat && C.r2.shards === C.r1.gain, C);
  } catch (e) { check("Z2 (the section could not run on this build: " + String(e).slice(0, 200) + ")", false); }

  /* ======================= Z3: account write order ======================= */
  if (SECTIONS.includes("Z3")) try {
    /* the audit's case: the device's profile refused, its list writable; a boss and a result each saved; the store commits a write when it
       is answered, and the test answers the newest first whenever two are open */
    const A = { data: null, mode: (n) => (n <= 1 ? "ok" : "manual") };
    const a = await page({}, { refuse: [SAVE], acct: A });
    const r = await (async () => {
      a.J(`${START} g.area = 'swarm'; g.roomN = 4; wkAreaWin(false, true, false); return 1`);
      const open1 = a.J(`return window.__acct.length`);
      a.J(`endRun(true); return 1`);
      const open2 = a.J(`return window.__acct.length`);
      let maxOpen = Math.max(open1, open2), rounds = 0;
      for (; rounds < 10; rounds++) {
        const left = a.J(`return window.__acct.filter(x => !x.done).length`); if (!left) break;
        maxOpen = Math.max(maxOpen, left);
        a.J(`const L = window.__acct.filter(x => !x.done); const x = L[L.length - 1]; x.done = 1; x.ok(); return 1`); await sleep(20);   // newest first
        a.J(`const L = window.__acct.filter(x => !x.done); if (L.length) { L[0].done = 1; L[0].ok(); } return 1`); await sleep(20);
      }
      const mem = a.J(`return { wins: META.wins | 0, shards: META.shards | 0, wait: WK_WAIT.length, dirty: !!SAVE.dirty }`);
      return { open1, open2, maxOpen, rounds, mem };
    })();
    done(a);
    const b = await page({}, { refuse: [SAVE], acct: { data: A.data, mode: "ok" } });   // a fresh device: only the account
    const fresh = b.J(`return { wins: META.wins | 0, shards: META.shards | 0, beat: META.risk.beat.indexOf('main:swarm') >= 0 }`); done(b);
    check("Z3 two whole-save writes are never in flight at once: the boss and the result written while the account answers newest first leave the newest snapshot on the account; a fresh device reading only the account has the win and the boss",
      r.maxOpen <= 1 && r.mem.wins === 1 && fresh.wins === 1 && fresh.beat && fresh.shards === r.mem.shards && r.mem.wait === 0, { r, fresh, remote: A.data && { wins: A.data.wins, shards: A.data.shards } });
    /* a write that never answers: later saves wait behind it, their credits stay on the device's list; the next page settles them once */
    const H = { data: null, mode: (n) => (n <= 1 ? "ok" : "hang") };
    const h = await page({}, { refuse: [SAVE], acct: H });
    const hr = h.J(`${START} g.area = 'swarm'; g.roomN = 4; wkAreaWin(false, true, false); endRun(true); g.roomN = 5; wkBatch(() => wkEvent('room', { c: 1 }));
      return { sent: ${0} , pend: JSON.parse(localStorage.getItem('${PEND}') || '[]').map(e => e.t).sort().join(','), wins: META.wins | 0, shards: META.shards | 0 }`);
    hr.sent = H.n; const hst = h.store(); done(h);
    const h2 = await page(hst, { acct: { data: H.data, mode: "ok" } }); const hr2 = h2.J(`return { wins: META.wins | 0, shards: META.shards | 0, beat: META.risk.beat.indexOf('main:swarm') >= 0, pend: JSON.parse(localStorage.getItem('${PEND}') || '[]').length }`);
    const hst2 = h2.store(); done(h2);
    const h3 = await page(hst2, { acct: { data: H.data, mode: "ok" } }); const hr3 = h3.J(`return { wins: META.wins | 0, shards: META.shards | 0 }`); done(h3);
    check("Z3 an account write that never answers holds every later write back on that page (only one is ever sent after it starts hanging); its credits wait on the device's list, and the next page settles them once onto the account's copy",
      hr.sent === 2 && /boss/.test(hr.pend) && /re/.test(hr.pend) && hr2.wins === 1 && hr2.beat && hr2.shards === hr.shards && hr2.pend === 0 && hr3.wins === 1 && hr3.shards === hr2.shards, { hr, hr2, hr3 });
  } catch (e) { check("Z3 (the section could not run on this build: " + String(e).slice(0, 200) + ")", false); }

  /* ======================= Z4: storage per finished run ======================= */
  if (SECTIONS.includes("Z4")) try {
    const p = await page({});
    const r = p.J(`${START}
      const marks = [600, 601, 10000, 10001], at = {}, size = () => { const d = JSON.parse(localStorage.getItem('${SAVE}')); return { save: localStorage.getItem('${SAVE}').length, endH: (d.endH || '').length, sk: JSON.stringify(d.wk.sk).length, skH: (d.wk.skH || '').length, ended: JSON.stringify(d.ended).length, pfh: ((d.pf && d.pf.h) || '').length, pfids: JSON.stringify((d.pf && d.pf.ids) || []).length }; };
      saveMeta(); const base = size();
      for (let i = 1; i <= 10001; i++) {
        g.runId = 'z4run' + String(i).padStart(6, '0');   /* fixed width: an id one digit longer is not growth */ g.areasDone = []; g.wkEv = []; g.roomN = 1; wkBatch(() => wkEvent('room', { c: 1 })); metaRunEnd(true);
        if (marks.indexOf(i) >= 0) at[i] = size();
      }
      const reKeys = META.wk.sk.filter(k => /:end:0:re$/.test(k)).length;
      return { base, at, reKeys, wins: META.wins, runs: META.runs }`);
    done(p);
    const A = r.at, per = (a, b, n) => (A[b].save - A[a].save) / n;
    const g600 = A[601].save - A[600].save, g10k = A[10001].save - A[10000].save, mid = per(601, 10000, 10000 - 601);
    console.log("NOTE Z4 serialized save (characters) at 600, 601, 10,000 and 10,001 finished runs: " + JSON.stringify(r.at) + "; growth per run: " + JSON.stringify({ g600, mid: +mid.toFixed(2), g10k }));
    check("Z4 a closed run keeps no result key: none in the settled-key list after 10,001 finished runs, which all counted",
      r.reKeys === 0 && r.wins === 10001 && r.runs === 10001, r);
    check("Z4 each finished run adds the same small amount to the save before and after the 600-key list fills and around the old 10,000 limit (its result fingerprint and its closing mark: 18 characters in endH, nothing in the settled-key lists)",
      A[601].sk === A[600].sk && A[601].skH === A[600].skH && A[10001].skH === A[10000].skH && A[10001].endH - A[10000].endH === 18 && A[601].endH - A[600].endH === 18 && Math.abs(g600 - g10k) <= 2 && Math.abs(mid - g10k) <= 2 && g10k <= 20, { at: r.at, g600, mid, g10k });
  } catch (e) { check("Z4 (the section could not run on this build: " + String(e).slice(0, 200) + ")", false); }

  check("no page errors", !errs.length, errs.slice(0, 4));
  const ok = checks.every(Boolean);
  console.log((ok ? "ALL PASS " : "FAILED ") + checks.filter(Boolean).length + "/" + checks.length);
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
