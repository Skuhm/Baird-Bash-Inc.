/* Audit 3 re-audit (BBI-Audit-3-Reaudit.md and BBI-Audit-3-Remediation.md at 5bb6c67, an audit of 89fde5b): the save findings as permanent
   regression checks, each reproduced first on 89fde5b, with the sweep around each. jsdom, on isolated device stores; an account is a
   stand-in reached through the same claude.use calls the game makes. Every check reads stored values (the competitive count and the ids it
   remembers in the account's copy and this device's copy, shards, the boss record, the text the player is shown), never only an id check.
     A1 (A3-01) competitive wins whose identity reached neither the waiting list nor the account: Probe 1 as written (automatic retry,
        page kept open), the audit's four storage rows (merge, then a fresh page from the account alone with a replay), a reload from this
        device's copy alone, several wins, a win the account already counts, replays, a page closed with nothing writable (no invented
        credit), an old save with no unreconciled list, independent copies merged by the larger count (never summed), a write that never
        answers, and another device writing between
     A11 (A3-11) what the result screen, the account-wait note, the Workshop and the retry status say about shards: earned, kept in this
        page only, held on this device's list, or saved; practice, a failed account read, a write that never answers, a refused list;
        before and after storage comes back and over two reloads
     A12 (A3-12) after a refused account write and a write that answers: no second write of the same snapshot, the warning clears on the
        newest acknowledgment, and a real purchase made while waiting is still written
     A7 (A3-07) a title taken off on purpose stays off across profile merges, in both orders
     A6 (A3-06) the title's Resume button is not drawn without a valid checkpoint (fresh, corrupt, cleared, defeated, completed), and is
        with one (computed style here; the real click and screen widths are in tests/audit3-browser.cjs)
     A8 (A3-08) Classic guidance only on Classic: the title's how-to by route (and after changing it), the PvP rules and the empty-bag hint
        by route for host and guest, after a reload of the run's state, and the Chairman's line by what the run cleared
   Run: NODE_PATH=<jsdom, three@0.128.0> node tests/audit3-defects.cjs [index.html]   (BUILD= also selects; SECTIONS=A1,A12 to run some) */
"use strict";
const { pickBuild, kit, sleep, SAVE, PEND, PVP, RUN } = require("./save-kit.cjs");
const B = pickBuild(), { page, done, errs } = kit(B);
const SECTIONS = (process.env.SECTIONS || "A1,A11,A12,A7,A6,A8").split(",");
const checks = [], sub = {};
let SEC = "";
const check = (name, ok, info) => { checks.push(!!ok); (sub[SEC] = sub[SEC] || [0, 0])[ok ? 0 : 1]++; console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 1600))); };
const BU = `const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e); const asked = e.defaultPrevented`;
const drain = async (p) => { for (let i = 0; i < 8; i++) { p.J(`(window.__acct || []).splice(0).forEach(x => x.ok()); return 1`); await sleep(15); } };
const START = `startGame(1); while (g.ui === 'pick') choose(0); g.practice = false; if (g.route) g.route.test = false; g.wkEv = []; WK_PEND = [];`;
const acctN = (A) => (A.data && A.data.pf ? A.data.pf.c.pvp | 0 : null);
const acctSeen = (A, ids) => ids.map((k) => { const pf = A.data && A.data.pf; if (!pf) return false; return (pf.ids || []).indexOf("c:pvp:m" + k + ":duel") >= 0 || false; });

(async () => {
  /* ======================= A1: competitive wins whose identity is on this page alone ======================= */
  if (SECTIONS.includes("A1")) try {
    SEC = "A1";
    const PV = (ids) => `return { n: META.pf.c.pvp | 0, list: pfPvpList(), seen: ${JSON.stringify(ids)}.map(k => Personnel.seen(META.pf, 'c:pvp:m' + k + ':duel')),
      saved: (() => { const d = JSON.parse(localStorage.getItem('${SAVE}') || 'null'); return d && d.pf ? d.pf.c.pvp | 0 : null; })(),
      savedSeen: (() => { const d = JSON.parse(localStorage.getItem('${SAVE}') || 'null'); return d && d.pf ? ${JSON.stringify(ids)}.map(k => Personnel.seen(Personnel.clean(d.pf), 'c:pvp:m' + k + ':duel')) : null; })(),
      hold: SAVE.hold, vol: SAVE.pvpVol }`;
    /* a fresh page from the account's copy alone reads the account's own count and ids */
    const fromAcct = async (A, ids, replay) => {
      const f = await page({}, { acct: { data: A.data, mode: "ok" }, refuse: [SAVE] });
      const r0 = f.J(PV(ids));
      let r1 = r0;
      if (replay) { for (let i = 0; i < 2; i++) { f.J(replay + " saveMeta(); return 1"); await sleep(40); } r1 = f.J(PV(ids)); }
      done(f); return { r0, r1 };
    };
    const winA = async (store, refuse) => {   // A: counted and held by the account
      const A = { mode: "ok" };
      const p = await page(store || {}, { acct: A, refuse: refuse || [] });
      p.J("pfMatch(true,'duel','A'); saveMeta(); return 1"); await sleep(120);
      const st = p.store(); done(p); return { A, st };
    };
    /* Probe 1 as the audit wrote it: the page stays open, the account read comes back and the page retries by itself */
    {
      const { A } = await winA();
      const a0 = acctN(A);
      A.read = "fail";
      const p = await page({}, { acct: A, refuse: [SAVE, PVP] });
      p.J("pfMatch(true,'duel','B'); return 1");
      A.read = "ok";
      await sleep(6200);
      const r = p.J(PV(["A", "B"])), flags = p.J("return [SAVE.hold, SAVE.pvpVol, ...['A','B'].map(i => Personnel.seen(META.pf, 'c:pvp:m' + i + ':duel'))]");
      done(p);
      const fr = await fromAcct(A, ["A", "B"], "pfMatch(true,'duel','B');");
      check("A1 Probe 1 as written: A held by the account; this device refuses its copy and its list, the read fails, B is won, the read comes back, and the page retries by itself: the account's own copy counts 2 and remembers A and B, the page counts 2, a fresh page from the account alone counts 2, and replaying B there twice adds nothing",
        a0 === 1 && acctN(A) === 2 && acctSeen(A, ["A", "B"]).every(Boolean) && r.n === 2 && flags[0] === false && flags[1] === false && flags[2] && flags[3] && fr.r0.n === 2 && fr.r1.n === 2,
        { a0, acct: acctN(A), seen: acctSeen(A, ["A", "B"]), r, flags, fr });
    }
    /* the audit's four rows: what this device refuses while B is won; saved explicitly, the account read again on the same page, then a
       fresh page from the account alone that replays B. Run on a fresh device store and on the store that held A */
    for (const dev of ["fresh", "heldA"]) for (const [label, rf] of [["profile and list", [SAVE, PVP]], ["list only", [PVP]], ["profile only", [SAVE]], ["neither", []]]) {
      const { A, st } = await winA();
      A.read = "fail";
      const p = await page(dev === "fresh" ? {} : st, { acct: A, refuse: rf });
      p.J("pfMatch(true,'duel','B'); saveMeta(); return 1");
      const before = p.J(PV(["A", "B"]));
      A.read = "ok";
      const state = await p.ev("acctLoad()");
      await sleep(120);
      const merged = p.J(PV(["A", "B"])), acctMerged = acctN(A);
      done(p);
      const fr = await fromAcct(A, ["A", "B"], "pfMatch(true,'duel','B');");
      const localOk = rf.indexOf(SAVE) >= 0 ? true : merged.saved === 2 && merged.savedSeen.every(Boolean);
      check(`A1 row "${label}" refused while B is won (${dev} device store): after the account is read again on the same page the account's copy counts 2 with A and B${rf.indexOf(SAVE) >= 0 ? "" : ", this device's copy counts 2 with A and B"}, the page counts 2; a fresh page from the account alone counts 2 and replaying B twice keeps 2`,
        acctMerged === 2 && acctSeen(A, ["A", "B"]).every(Boolean) && merged.n === 2 && merged.seen.every(Boolean) && localOk && fr.r0.n === 2 && fr.r1.n === 2 && before.n >= 1,
        { state, before, merged, acctMerged, fr });
    }
    /* a reload from this device's copy alone: the list refused, this device's copy held (with the unreconciled id), the page closed before
       the account could be read; the next page reads it (and a variant where the next page's read fails too, then a third page) */
    for (const twoFails of [false, true]) {
      const { A } = await winA();
      A.read = "fail";
      let p = await page({}, { acct: A, refuse: [PVP] });
      p.J("pfMatch(true,'duel','B'); saveMeta(); return 1"); await sleep(40);
      const held = p.J(PV(["A", "B"])), asked = p.J(`${BU}; return asked`);
      let st = p.store(); done(p);
      const marked = JSON.parse(st[SAVE] || "null");
      const out = [];
      if (twoFails) { p = await page(st, { acct: A, refuse: [PVP] }); p.J("saveMeta(); return 1"); await sleep(40); out.push(p.J(PV(["A", "B"]))); st = p.store(); done(p); }
      A.read = "ok";
      for (let i = 0; i < 2; i++) { p = await page(st, { acct: A }); await sleep(60); out.push(p.J(PV(["A", "B"]))); st = p.store(); done(p); }
      const fr = await fromAcct(A, ["A", "B"], "pfMatch(true,'duel','B');");
      const last = out[out.length - 1];
      check(`A1 reload from this device's copy alone${twoFails ? " (the next page's read fails as well, then a third page reads it)" : ""}: the list refused, this device's copy holds B and marks it unreconciled, closing asks nothing (it is held); after the account is read the account and this device count 2 with A and B over two reloads, the list is empty, and a fresh page from the account alone counts 2 with B replayed twice`,
        held.saved === 1 && marked && Array.isArray(marked.pvpU) && marked.pvpU.indexOf("mB:duel") >= 0 && !asked && out.slice(twoFails ? 1 : 0).every((r) => r.n === 2 && r.seen.every(Boolean)) && last.saved === 2 && last.list.length === 0 && acctN(A) === 2 && fr.r0.n === 2 && fr.r1.n === 2,
        { held, pvpU: marked && marked.pvpU, asked, out, acct: acctN(A), fr });
    }
    /* several wins on the page alone (B, C, D), and a win the account already counts (B, written there by another device) */
    {
      const { A } = await winA();
      A.read = "fail";
      const p = await page({}, { acct: A, refuse: [SAVE, PVP] });
      p.J("pfMatch(true,'duel','B'); pfMatch(true,'duel','C'); pfMatch(true,'duel','D'); return 1");
      A.read = "ok"; await sleep(6200);
      const r = p.J(PV(["A", "B", "C", "D"])); done(p);
      const fr = await fromAcct(A, ["A", "B", "C", "D"], "pfMatch(true,'duel','C'); pfMatch(true,'duel','D');");
      check("A1 three wins on the page alone (B, C and D, both device keys refused, the read failing then back): the account counts 4 and remembers all four, the page counts 4, a fresh page counts 4 with C and D replayed twice",
        acctN(A) === 4 && acctSeen(A, ["A", "B", "C", "D"]).every(Boolean) && r.n === 4 && fr.r0.n === 4 && fr.r1.n === 4, { acct: acctN(A), r, fr });
    }
    {
      const A = { mode: "ok" };
      let p = await page({}, { acct: A }); p.J("pfMatch(true,'duel','A'); pfMatch(true,'duel','B'); saveMeta(); return 1"); await sleep(120); done(p);   // another device: A and B
      const a0 = acctN(A);
      A.read = "fail";
      p = await page({}, { acct: A, refuse: [SAVE, PVP] });
      p.J("pfMatch(true,'duel','B'); pfMatch(true,'duel','C'); return 1");   // this device: B (already counted there) and C
      A.read = "ok"; await sleep(6200);
      const r = p.J(PV(["A", "B", "C"])); done(p);
      check("A1 a win the account already counts: the account holds A and B (count 2); this device, unable to read it or store anything, counts B again and C; after the read comes back the account counts 3 (B once), never 4",
        a0 === 2 && acctN(A) === 3 && acctSeen(A, ["A", "B", "C"]).every(Boolean) && r.n === 3, { a0, acct: acctN(A), r });
    }
    /* nothing writable and the page closed before the account came back: closing asks; the next page has no evidence of B and invents none */
    {
      const { A } = await winA();
      A.read = "fail";
      let p = await page({}, { acct: A, refuse: [SAVE, PVP] });
      p.J("pfMatch(true,'duel','B'); return 1");
      const asked = p.J(`${BU}; return asked`);
      const st = p.store(); done(p);
      A.read = "ok";
      p = await page(st, { acct: A }); await sleep(80);
      const r = p.J(PV(["A", "B"])); done(p);
      check("A1 nothing writable and the page closed before the account came back: closing asks first; the next page has no record of B anywhere and counts 1 (no credit invented), and the account counts 1",
        asked && r.n === 1 && !r.seen[1] && acctN(A) === 1, { asked, r, acct: acctN(A) });
    }
    /* an old save: this device's copy from a build without the unreconciled list, B on the waiting list (as older builds keep it) */
    {
      const { A } = await winA();
      A.read = "fail";
      let p = await page({}, { acct: A, refuse: [SAVE] });
      p.J("pfMatch(true,'duel','B'); return 1");
      const st = p.store(); done(p);
      const d = { shards: 0, runs: 0, wins: 0, best: 0, total: 0, pf: { v: 1, c: { pvp: 1 }, ids: ["c:pvp:mB:duel"] }, at: 1 };   // an older copy: B counted, no pvpU
      st[SAVE] = JSON.stringify(d);
      A.read = "ok";
      p = await page(st, { acct: A }); await sleep(80);
      const r = p.J(PV(["A", "B"])); done(p);
      check("A1 an old save (no unreconciled field; B on the waiting list as older builds keep it, and counted in this device's copy): the account and the page count 2 with A and B, the list empty",
        r.n === 2 && r.seen.every(Boolean) && acctN(A) === 2 && r.list.length === 0, { r, acct: acctN(A) });
    }
    /* independent copies (nothing unreconciled on either side) merge by the larger count, never summed */
    {
      const L = { mode: "ok" };
      let p = await page({}, { acct: L }); p.J("pfMatch(true,'duel','P'); pfMatch(true,'duel','Q'); saveMeta(); return 1"); await sleep(80); p.J("saveMeta(); return 1"); await sleep(80);
      const st = p.store(); done(p);
      const mk = JSON.parse(st[SAVE]);
      const A = { mode: "ok" };
      p = await page({}, { acct: A }); p.J("pfMatch(true,'duel','A'); pfMatch(true,'duel','X'); pfMatch(true,'duel','Y'); saveMeta(); return 1"); await sleep(120); done(p);
      p = await page(st, { acct: A }); await sleep(80);
      const r = p.J(PV(["P", "Q", "A", "X", "Y"])); done(p);
      check("A1 independent copies with nothing unreconciled (this device's copy counts 2, already acknowledged by its account, so it names no unreconciled win; the account counts 3): the larger count, 3, never the sum 5; all five ids remembered",
        !mk.pvpU && r.n === 3 && acctN(A) === 3 && r.seen.every(Boolean), { pvpU: mk.pvpU, r, acct: acctN(A) });
    }
    /* a write that never answers after the merge, then another device writes C to the account before this device reloads */
    for (const other of [false, true]) {
      const { A } = await winA();
      A.mode = "hang";
      let p = await page({}, { acct: A, refuse: [PVP] });
      p.J("pfMatch(true,'duel','B'); return 1"); await sleep(3400);   // the list refused: the page's own retry saves after 3 s
      const mid = p.J(PV(["A", "B"])), asked = p.J(`${BU}; return asked`);
      const st = p.store(); done(p);
      const marked = JSON.parse(st[SAVE] || "null");
      A.mode = "ok";
      if (other) { const q = await page({}, { acct: A }); q.J("pfMatch(true,'duel','C'); saveMeta(); return 1"); await sleep(120); done(q); }
      const ids = other ? ["A", "B", "C"] : ["A", "B"], want = ids.length;
      const out = [];
      let s2 = st;
      for (let i = 0; i < 2; i++) { p = await page(s2, { acct: A }); await sleep(80); out.push(p.J(PV(ids))); s2 = p.store(); done(p); }
      check(`A1 the account write never answers after the merge (list refused, this device's copy held with B unreconciled)${other ? ", then another device writes C to the account" : ""}: after the page's own retry this device's copy holds B; over two reloads this device and the account count ${want} with ${ids.join(", ")}`,
        mid.n === 2 && mid.saved === 2 && marked.pvpU && marked.pvpU.indexOf("mB:duel") >= 0 && out.every((r) => r.n === want && r.seen.every(Boolean) && r.saved === want) && acctN(A) === want,
        { mid, pvpU: marked && marked.pvpU, asked, out, acct: acctN(A) });
    }
    /* the unreconciled mark leaves only once the account acknowledged a revision holding the win; without any account, once this device held it */
    {
      const A = { mode: "manual" };
      const p = await page({}, { acct: A });
      await drain(p);
      p.J("pfMatch(true,'duel','B'); saveMeta(); return 1"); await sleep(20);
      const pend = JSON.parse(p.J(`return localStorage.getItem('${SAVE}')`)).pvpU;
      await drain(p); p.J("saveMeta(); return 1"); await drain(p);
      const after = JSON.parse(p.J(`return localStorage.getItem('${SAVE}')`)).pvpU;
      done(p);
      const { makePage } = require("./net-lab.cjs");
      const { html } = require("./save-kit.cjs").kit(B);
      const z = await makePage(B.file, "noacct", { html }); await sleep(250);
      const zr = JSON.parse(z.ev(`JSON.stringify((() => { pfMatch(true,'duel','N'); saveMeta(); const a = JSON.parse(localStorage.getItem('${SAVE}')).pvpU; saveMeta(); const b = JSON.parse(localStorage.getItem('${SAVE}')).pvpU; return { a: a || null, b: b || null, n: META.pf.c.pvp } })())`));
      z.close();
      check("A1 the unreconciled mark: on this device's copy while the account has not acknowledged the revision holding B, gone from the next save after it has; with no account it is gone from the save after one this device held",
        Array.isArray(pend) && pend.indexOf("mB:duel") >= 0 && !after && zr.n === 1 && !zr.b, { pend, after, zr });
    }
  } catch (e) { check("A1 (the section could not run on this build: " + String(e).slice(0, 300) + ")", false); }

  /* ======================= A11: what the result screen and the Workshop say about earned shards ======================= */
  if (SECTIONS.includes("A11")) try {
    SEC = "A11";
    /* Probe 2 as the audit wrote it (both device keys refused, a write that never answers, the read failing or not) */
    for (const read of ["fail", "ok"]) {
      const p = await page({}, { acct: { read, mode: "hang" }, refuse: [SAVE, PEND] });
      const r = p.J(`startGame(1); while (g.ui === 'pick') choose(0); g.practice = false; if (g.route) g.route.test = false;
        g.area = 'swarm'; g.roomN = 4; wkAreaWin(false, true, false); endRun(true);
        const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e);
        return [SAVE.vol, SAVE.must, SAVE.dur, e.defaultPrevented, wkPendList().length, wkResultHtml(), buyWork('purse'), WK_UI.msg]`);
      done(p);
      const html = String(r[5]);
      check(`A11 Probe 2 as written (read ${read}, write never answers, both device keys refused): the result says 30 earned and not saved yet, only on this page, never "saved this run" or "safe"; ${read === "fail" ? "the refused purchase's message says the shards are only on this page" : "the purchase says it is not stored yet"}; closing asks`,
        r[3] === true && /30<\/b> earned this run/.test(html) && /not saved yet/.test(html) && /only on this page/.test(html) && !/saved this run|safe/i.test(html) &&
        (read === "fail" ? r[6] === false && /only on this page/.test(r[7]) && !/safe/i.test(r[7]) : /not stored yet/.test(r[7])), r);
    }
    /* the sweep: a failed account read, a write that never answers, no account at all; the list refused or writable; practice or not.
       Displayed text, the guard, the stored amount and the boss record before storage comes back, after it does (on the same page, the
       screen drawn again by itself) and over two reloads */
    const T = (pr) => `startGame(1); while (g.ui === 'pick') choose(0); g.practice = ${pr}; if (g.route) g.route.test = false;
      g.area = 'swarm'; g.roomN = 4; wkAreaWin(false, true, false); endRun(true); return 1`;
    const LOOK = `${BU}; renderWorkshop(); const d = JSON.parse(localStorage.getItem('${SAVE}') || 'null'), L = JSON.parse(localStorage.getItem('${PEND}') || '[]');
      return { text: document.getElementById('rShards').textContent, ws: document.getElementById('workShards').textContent, asked, shards: META.shards,
        local: d ? d.shards : null, localBeat: !!(d && d.risk && (d.risk.beat || []).indexOf('main:swarm') >= 0), list: L.length, pend: wkPendList().length }`;
    for (const mode of ["failread", "hangwrite", "noacct", "listok-failread"]) for (const pr of [false, true]) {
      const want = pr ? 6 : 30, A = mode === "noacct" ? null : { mode: mode === "hangwrite" ? "hang" : "ok", read: /failread/.test(mode) ? "fail" : "ok" };
      const refuse = mode === "listok-failread" ? [SAVE] : [SAVE, PEND];
      const o = { refuse }; if (A) o.acct = A;
      const p = await page({}, o);
      p.J(T(pr));
      const b0 = p.J(LOOK);
      const accB = A && A.data ? A.data.shards | 0 : 0;
      const listCase = refuse.indexOf(PEND) < 0;
      const beforeOk = /not saved yet/.test(b0.text) && !/saved this run|Practice shards \d+ saved|safe/i.test(b0.text) && new RegExp((pr ? "Practice shards " : "") + want + (pr ? " earned" : " earned this run")).test(b0.text) &&
        (listCase ? /kept on this device/.test(b0.text) && !b0.asked && b0.list > 0 && /waiting on this device/.test(b0.ws) : /only on this page/.test(b0.text) && b0.asked && /only on this page/.test(b0.ws)) &&
        !b0.local && accB === 0;
      /* storage comes back: this device takes its keys again; the account's read comes back (the page reads it again by itself) */
      p.J("window.__refuse = []; return 1"); if (A) A.read = "ok";
      await sleep(6500);
      const b1 = p.J(LOOK);
      const acc1 = A && A.data ? A.data.shards | 0 : null;
      const afterOk = new RegExp((pr ? "Practice shards " + want + " saved\\." : want + " saved this run")).test(b1.text) && !/not saved yet|only on this page|kept on this device/.test(b1.text) &&
        !b1.asked && b1.local === want && b1.pend === 0 && b1.list === 0 && !/only on this page|waiting on this device/.test(b1.ws) && (pr ? !b1.localBeat : b1.localBeat) && (mode === "failread" || mode === "listok-failread" ? acc1 === want : true);
      let st = p.store(); done(p);
      const rel = [];
      for (let i = 0; i < 2; i++) { const o2 = {}; if (A) o2.acct = Object.assign(A, { mode: "ok", read: "ok" }); const q = await page(st, o2); await sleep(80);
        rel.push(q.J(`const d = JSON.parse(localStorage.getItem('${SAVE}') || 'null'); return { shards: META.shards, local: d && d.shards, beat: (META.risk.beat || []).indexOf('main:swarm') >= 0, pend: wkPendList().length }`)); st = q.store(); done(q); }
      const relOk = rel.every((r) => r.shards === want && r.local === want && r.pend === 0 && r.beat === !pr) && (A && A.data && mode !== "hangwrite" ? A.data.shards === want : true);
      check(`A11 ${mode}${pr ? ", practice" : ""}: before storage comes back the result says ${want} earned, not saved yet, ${listCase ? "kept on this device (the list holds them, closing asks nothing)" : "only on this page (closing asks)"}, the Workshop line says the same, nothing is stored; after it comes back the result screen is drawn again as ${want} saved, closing asks nothing, this device${/failread/.test(mode) ? " and the account" : ""} hold exactly ${want}${pr ? "" : " and the boss record"}; two reloads keep exactly ${want}`,
        beforeOk && afterOk && relOk, { b0, b1, acc1, rel });
    }
  } catch (e) { check("A11 (the section could not run on this build: " + String(e).slice(0, 300) + ")", false); }

  /* ======================= A12: no second write of the same snapshot while a write is in flight ======================= */
  if (SECTIONS.includes("A12")) try {
    SEC = "A12";
    const SHOW = `${BU}; return { n: SAVE.n, must: SAVE.must, dur: SAVE.dur, fly: SAVE.fly, queued: SAVE.queued, dirty: SAVE.dirty, waiting: window.__acct.map(x => x.d.shards), msg: WK_UI.msg, asked,
      ws: (renderWorkshop(), document.getElementById('workShards').textContent), saveNow: !!document.getElementById('wkSaveNow') }`;
    const setup = async (extra) => {
      const a = { mode: "ok" }, p = await page({}, { acct: a, refuse: [SAVE] });
      p.ev("META.shards = META.total = 100; META.wk.refund = 1; META.wk.marks = WK_ZONES.slice(0, 3); saveMeta()");
      await sleep(100);
      a.mode = "manual";
      const first = p.J("buyWork('purse'); let t = META.wk.rev; return [buyWork.saved, wkRefund(t, { purse: 1 }), wkRefund(t, { purse: 1 }), META.shards, mlv('purse')]");
      return { a, p, first };
    };
    /* Probe 3 as written, then four seconds more */
    {
      const { a, p, first } = await setup();
      p.ev("window.__acct.shift().no()"); await sleep(100);
      const s1 = p.J(SHOW); await sleep(3800);
      const s2 = p.J(SHOW);
      const n0 = a.n;
      p.ev("window.__acct.shift().ok()"); await sleep(100);
      const s3 = p.J(SHOW); await sleep(4000);
      const s4 = p.J(SHOW);
      done(p);
      check("A12 Probe 3 as written: the purchase's write refused, the refund's snapshot sent once; the idle retry makes no new revision while it is in flight; its acknowledgment clears the warning (nothing unheld, closing asks nothing, no Save now), the account holds 100 shards and no rank, and no further write follows in four seconds",
        first[1] === "pending" && first[2] === "stale" && s1.waiting.length === 1 && s2.n === s1.n && s2.waiting.length === 1 && !s2.queued && s3.must === 0 && s3.dur === s1.n && !s3.asked && !s3.saveNow && !/not saved yet/.test(s3.ws) && /Saved\./.test(s3.msg) &&
        s4.n === s3.n && s4.waiting.length === 0 && a.n === n0 && a.data.shards === 100 && !(a.data.ups && a.data.ups.purse), { first, s1, s2, s3, s4, writes: a.n, acct: a.data && [a.data.shards, a.data.ups] });
    }
    /* the control: a real purchase while the refund's snapshot is in flight is still written, once */
    {
      const { a, p } = await setup();
      p.ev("window.__acct.shift().no()"); await sleep(100);
      const s1 = p.J(SHOW);
      const bought = p.J("return [buyWork('purse'), META.shards, mlv('purse'), SAVE.queued]");
      await sleep(3800);
      const s2 = p.J(SHOW);
      p.ev("window.__acct.shift().ok()"); await sleep(100);
      const s3 = p.J(SHOW);
      p.ev("window.__acct.shift().ok()"); await sleep(100);
      const s4 = p.J(SHOW); await sleep(4000);
      const s5 = p.J(SHOW);
      done(p);
      check("A12 control: a real purchase made while the refund's snapshot is in flight is queued; when that write is acknowledged exactly one more write carries the purchase (80 shards, rank I), its acknowledgment clears the warning, and nothing further is written",
        bought[0] === true && bought[3] === true && s2.waiting.length === 1 && s3.waiting.length === 1 && s3.waiting[0] === 80 && s3.must > s3.dur && s4.must === 0 && !s4.asked && s5.waiting.length === 0 && s5.n === s4.n &&
        a.data.shards === 80 && a.data.ups.purse === 1, { bought, s1, s2, s3, s4, s5, acct: a.data && [a.data.shards, a.data.ups] });
    }
    /* the write in flight refused as well: the retry runs once it has answered, as one write, and its acknowledgment clears everything */
    {
      const { a, p } = await setup();
      p.ev("window.__acct.shift().no()"); await sleep(100);
      await sleep(3800);
      const n0 = a.n;
      p.ev("window.__acct.shift().no()"); await sleep(100);
      const s1 = p.J(SHOW);
      await sleep(7000);
      const s2 = p.J(SHOW);
      const sent = a.n - n0;
      p.ev("(window.__acct.shift() || { ok() {} }).ok()"); await sleep(100);
      const s3 = p.J(SHOW); await sleep(3000);
      const s4 = p.J(SHOW);
      done(p);
      check("A12 the write in flight refused too: after its refusal the page tries again with one write (the refused snapshot's state), not one per retry tick; that write's acknowledgment clears the warning, the account holds 100 shards and no rank, and nothing further is written",
        s1.must > s1.dur && sent === 1 && s2.waiting.length === 1 && s3.must === 0 && !s3.asked && s4.waiting.length === 0 && a.data.shards === 100 && !(a.data.ups && a.data.ups.purse), { s1, s2, s3, s4, sent, acct: a.data && [a.data.shards, a.data.ups] });
    }
    /* a write that never answers: idle time makes no pile of revisions behind it */
    {
      const a = { mode: "ok" }, p = await page({}, { acct: a, refuse: [SAVE] });
      p.ev("META.shards = META.total = 100; saveMeta()"); await sleep(100);
      a.mode = "hang";
      p.J("META.shards = 90; saveMeta(); return 1");
      const n1 = p.J("return SAVE.n"), w1 = a.n;
      await sleep(7000);
      const r = p.J(`${BU}; return { n: SAVE.n, queued: SAVE.queued, asked }`);
      done(p);
      check("A12 a write that never answers: seven idle seconds make no new revision behind it and no new write (closing still asks, since nothing holds the change)",
        r.n === n1 && a.n === w1 && r.asked && !r.queued, { n1, r, writes: [w1, a.n] });
    }
    /* found by this round's Chromium run: Save now while the account write hangs must still let this device take the unheld revision */
    {
      const a = { mode: "ok" }, p = await page({}, { acct: a, refuse: [SAVE] });
      p.ev("META.shards = META.total = 100; saveMeta()"); await sleep(100);
      a.mode = "hang";
      const b0 = p.J("const ok = buyWork('purse'); renderWorkshop(); return { ok, unheld: saveUnheld(), button: !!document.getElementById('wkSaveNow'), n: SAVE.n }");
      const w0 = a.n;
      p.J("window.__refuse = []; document.getElementById('wkSaveNow').click(); return 1");
      const r = p.J(`${BU}; const d = JSON.parse(localStorage.getItem('${SAVE}') || 'null'); return { unheld: saveUnheld(), saved: d && d.shards, rank: d && d.ups && d.ups.purse, button: !!document.getElementById('wkSaveNow'), asked, n: SAVE.n }`);
      done(p);
      check("A12 Save now while the account write never answers: once this device takes its copy again, the visible Save now stores the unheld revision here (80 shards, rank I), the warning and the button go, closing asks nothing, and no new account write is made",
        b0.ok && b0.unheld && b0.button && !r.unheld && r.saved === 80 && r.rank === 1 && !r.button && !r.asked && a.n === w0, { b0, r, writes: [w0, a.n] });
    }
  } catch (e) { check("A12 (the section could not run on this build: " + String(e).slice(0, 300) + ")", false); }

  /* ======================= A7: a title taken off on purpose stays off across merges ======================= */
  if (SECTIONS.includes("A7")) try {
    SEC = "A7";
    /* the module checks run on the selected build's own copy of the Personnel File (embedded in the page) */
    const M = await page({}, {});
    const r1 = M.J(`const P = Personnel; const a = P.blank(); a.titles = ['rival']; a.title = 'rival'; const b = P.setTitle(a, '');
      return [P.merge(a, b, 'b').title, P.merge(b, a, 'a').title, P.merge(a, b, 'a').title, P.merge(b, a, 'b').title]`);
    check("A7 the audit's case (the build's own Personnel File): a copy wearing Rival and the same profile with the title taken off: every merge, whichever copy is preferred and in either order, has no title",
      r1.every((x) => x === ""), r1);
    const r2 = M.J(`const P = Personnel; const a = P.blank(); a.titles = ['rival', 'veteran']; a.title = 'rival';
      const b = P.setTitle(a, '', 1000), c = P.setTitle(b, 'veteran', 2000), d = P.setTitle(a, 'rival', 3000);
      return { r1: [P.merge(b, c, 'a').title, P.merge(c, b, 'b').title, P.merge(b, c, 'b').title], r2: [P.merge(c, d, 'a').title, P.merge(d, c, 'b').title], keepT: P.merge(b, c, 'a').tat }`);
    check("A7 the latest choice wins in either order: taken off at 1000 then Veteran worn at 2000 gives Veteran from every merge; Rival worn again at 3000 gives Rival; the merged copy keeps the latest stamp",
      r2.r1.every((x) => x === "veteran") && r2.r2.every((x) => x === "rival") && r2.keepT === 2000, r2);
    const r3 = M.J(`const P = Personnel; const old = P.blank(); old.titles = ['rival']; old.title = 'rival';
      const none = P.blank(); none.titles = ['rival']; none.title = ''; const off = P.setTitle(old, '', 500);
      return { legacy: [P.merge(none, old, 'a').title, P.merge(old, none, 'b').title, P.merge(old, none, 'a').title],
        mixed: [P.merge(none, off, 'a').title, P.merge(off, none, 'b').title, P.merge(old, off, 'a').title, P.merge(off, old, 'b').title],
        cleanKeeps: P.clean(off).tat === 500 && !('tat' in P.clean(old)), badStamp: P.clean(Object.assign({}, old, { tat: 'x' })).tat === undefined }`);
    done(M);
    check("A7 an older copy that never stamped a choice stays distinct from a title taken off: two unstamped copies keep the old rule (the preferred copy's title, else the other's: Rival); an unstamped copy against one taken off on purpose gives no title in every order; the stamp is kept by clean, absent on old profiles, and a bad stamp is dropped",
      r3.legacy.every((x) => x === "rival") && r3.mixed.every((x) => x === "") && r3.cleanKeeps && r3.badStamp, r3);
    /* the module file in the repository says the same as the copy embedded in the page (the page is what runs) */
    {
      const fs = require("fs"), path = require("path");
      const mod = fs.readFileSync(path.join(__dirname, "..", "personnel.js"), "utf8");
      const body = mod.slice(mod.indexOf("const Personnel"), mod.indexOf("if (typeof module"));
      check("A7 personnel.js and the copy embedded in the selected build are the same text", B.raw.indexOf(body.trim()) >= 0, { len: body.length });
    }
    /* in the game: this device's copy and the account's, merged when the account is read */
    {
      const prof = (title, tat) => { const p = { v: 1, c: {}, ids: [], titles: ["rival"], title }; if (tat) p.tat = tat; return p; };
      const save = (pf, at) => JSON.stringify({ shards: 0, runs: 0, wins: 0, best: 0, total: 0, pf, at });
      const out = [];
      for (const [label, loc, acc, want] of [
        ["device newer and wearing Rival (chosen at 1000), account older with it taken off at 1500", [prof("rival", 1000), 2000], [prof("", 1500), 1000], ""],
        ["device older with it taken off at 1500, account newer and wearing Rival (chosen at 1000)", [prof("", 1500), 1000], [prof("rival", 1000), 2000], ""],
        ["device newer with it taken off at 1500, account older wearing Rival (chosen at 1000)", [prof("", 1500), 2000], [prof("rival", 1000), 1000], ""],
        ["neither stamped (older builds): device newer with no title, account older wearing Rival", [prof("", 0), 2000], [prof("rival", 0), 1000], "rival"]]) {
        const A = { mode: "ok", data: JSON.parse(save(acc[0], acc[1])) };
        const p = await page({ [SAVE]: save(loc[0], loc[1]) }, { acct: A });
        await sleep(80);
        const r = p.J(`const d = JSON.parse(localStorage.getItem('${SAVE}')); return { title: META.pf.title, saved: d.pf.title }`);
        done(p);
        out.push({ label, r, acct: A.data.pf.title, ok: r.title === want && r.saved === want && A.data.pf.title === want });
      }
      check("A7 in the game, through the merge when the account is read: a title taken off on purpose stays off whichever copy is newer or holds the removal; two copies from older builds keep the old rule; the page, this device's copy and the account agree",
        out.every((x) => x.ok), out);
    }
  } catch (e) { check("A7 (the section could not run on this build: " + String(e).slice(0, 300) + ")", false); }

  /* ======================= A6: no Resume button without a valid checkpoint ======================= */
  if (SECTIONS.includes("A6")) try {
    SEC = "A6";
    const VIS = `showScreen('title'); runTitle(); const b = document.getElementById('resumeRunBtn'); const cs = getComputedStyle(b);
      return { hidden: b.hidden, display: cs.display, text: b.textContent }`;
    const p = await page({}, {});
    const fresh = p.J(VIS);
    const made = p.J(`startGame(1); while (g.ui === 'pick') choose(0); runAuto(true); window.__ck = localStorage.getItem('${RUN}'); window.__rid = g.runId; return !!window.__ck`);
    const valid = p.J(VIS);
    const corrupt = p.J(`localStorage.setItem('${RUN}', '{not json'); ${VIS}`);
    const wrongV = p.J(`localStorage.setItem('${RUN}', JSON.stringify(Object.assign(JSON.parse(window.__ck), { v: -1 }))); ${VIS}`);
    const cleared = p.J(`localStorage.setItem('${RUN}', window.__ck); runClear(); ${VIS}`);
    const ended = p.J(`localStorage.setItem('${RUN}', window.__ck); META.ended.push(window.__rid); ${VIS}`);
    const endedH = p.J(`META.ended = META.ended.filter(x => x !== window.__rid); META.endH = CampaignMap.endHJoin(META.endH || '', CampaignMap.endSeal([window.__rid], '').endH); localStorage.setItem('${RUN}', window.__ck); ${VIS}`);
    const back = p.J(`META.endH = ''; localStorage.setItem('${RUN}', window.__ck); ${VIS}`);
    done(p);
    const off = (r) => r.hidden === true && r.display === "none";
    check("A6 the Resume button is not drawn (hidden and computed display none) on a fresh save, a corrupt checkpoint, a checkpoint of another version, after it is cleared, and for a run whose result already counted (by id or by its fingerprint); it is drawn, with its text, for a valid checkpoint",
      off(fresh) && made && !valid.hidden && valid.display !== "none" && /Resume your run/.test(valid.text) && off(corrupt) && off(wrongV) && off(cleared) && off(ended) && off(endedH) && !back.hidden && back.display !== "none",
      { fresh, made, valid, corrupt, wrongV, cleared, ended, endedH, back });
  } catch (e) { check("A6 (the section could not run on this build: " + String(e).slice(0, 300) + ")", false); }

  /* ======================= A8: Classic guidance only on Classic ======================= */
  if (SECTIONS.includes("A8")) try {
    SEC = "A8";
    const CLASSIC = /Each area has 3 to 5 rooms and a boss/;
    try {
      const pm = await page({ bbi_route: "map" }, {});
      const t1 = pm.J(`routeUi(); return document.getElementById('howAreas').textContent`);
      const t2 = pm.J(`document.getElementById('routeBtn').click(); return [document.getElementById('howAreas').textContent, localStorage.getItem('bbi_route')]`);
      const t3 = pm.J(`document.getElementById('routeBtn').click(); return [document.getElementById('howAreas').textContent, localStorage.getItem('bbi_route')]`);
      done(pm);
      const pc = await page({ bbi_route: "classic" }, {});
      const t4 = pc.J(`routeUi(); return document.getElementById('howAreas').textContent`);
      done(pc);
      const pf = await page({}, {});   // no choice yet: the solo default is the map
      const t5 = pf.J(`routeUi(); return document.getElementById('howAreas').textContent`);
      done(pf);
      const mapOk = (t) => !CLASSIC.test(t) && /Assignments/.test(t) && /Utility Closets/.test(t) && /opens at a shop/.test(t);
      check("A8 the title's how-to follows the route: the map (chosen, or the default with no choice) describes Assignments, Managers and Directors, the opening shop and the Utility Closets, never areas with a boss each; Classic keeps the crossroads text; changing the route with the Route button changes the text both ways",
        mapOk(t1) && CLASSIC.test(t2[0]) && t2[1] === "classic" && mapOk(t3[0]) && t3[1] === "map" && CLASSIC.test(t4) && mapOk(t5), { t1, t2, t3, t4, t5 });
    } catch (e) { check("A8 (this check could not run on this build: " + String(e).slice(0, 200) + ")", false); }
    try {
      const p = await page({}, {});
      const r = p.J(`const R = window.__RS, o = (rt) => ({ pw: 'normal', aq: 'normal', wk: 0, sc: 'final', rt }), out = {};
        for (const m of ['duel', 'ffa', 'teams']) out[m] = [R.T.rules(m, 1, 0, o(1)), R.T.rules(m, 1, 0, o(0)), R.T.rules(m, 0, 0, o(1))];
        for (const m of ['pvpve', 'poss', 'arena']) out[m] = [R.T.rules(m, 1, 0, o(1)), R.T.rules(m, 1, 0, o(0))];
        R.rtMap = true; out.hostMap = R.T.rules('duel', 1, 0); R.rtMap = false; out.hostClassic = R.T.rules('duel', 1, 0);
        return out`);
      done(p);
      const okRT = ["duel", "ffa", "teams"].every((m) => /Utility Closet/.test(r[m][0]) && !/after each zone you clear/.test(r[m][0]) && /after each zone you clear/.test(r[m][1]) && !/Utility Closet/.test(r[m][1]) && /Invasions are off/.test(r[m][2]));
      const okOther = ["pvpve", "poss", "arena"].every((m) => r[m][0] === r[m][1] && !/after each zone you clear/.test(r[m][0]));
      check("A8 the PvP rules follow the room's route: Duel, free-for-all and Teams on the map sell invasion items at the opening shop and the Utility Closets (an Assignment leads straight on, with no shop), on Classic at the crossroads after each zone; invasions off says so; PvPvE, Possession and Arena never walk a route and read the same either way; the host's own lobby line follows the room's Route setting",
        okRT && okOther && /Utility Closet/.test(r.hostMap) && /after each zone you clear/.test(r.hostClassic), r);
    } catch (e) { check("A8 (this check could not run on this build: " + String(e).slice(0, 200) + ")", false); }
    try {
      /* the empty-bag hint on real generated routes: at the opening shop, at a Utility Closet, after an Assignment whose next stops hold a
         Utility Closet, after one whose next stops hold none, and with no shop left; Classic (no route) keeps the crossroads text */
      /* Testing 1 Round 5 (BBI-Testing-1-Round-4-Retest.md, "A8 route dependence"): this check took its scenarios from the one unseeded
         route a fresh run generated, and about one route in forty has no Assignment that leads on to a later shop without an immediate
         one, so A8 failed at random. The hint is now read on the game's own generated map routes from fixed run ids (CampaignMap.forGame,
         as a solo run builds its map, seeded by the run id), searched in a fixed order, at most 64 routes, until every scenario has
         occurred: an Assignment with a Utility Closet among its next stops, one whose next stops have none but which still reaches one, a
         stop from which no shop is left, and a Utility Closet. Every route searched is recorded with the scenarios it holds and the route
         each scenario was read on; a scenario that never occurs fails the check (it is never skipped). The opening shop is still read on
         a fresh run's own route, and Classic with no route */
      const p = await page({}, {});
      const r = p.J(`startGame(1); while (g.ui === 'pick') choose(0); const out = { start: mwShopHint(), search: [], read: {} };
        const scan = (R) => {
          const kind = i => R.stops[i] && R.stops[i].t;
          const nextHas = i => stopNextOf(R, i).some(j => kind(j) === 'merchant');
          const reach = i => { const seen = new Set(), todo = stopNextOf(R, i).slice(); while (todo.length) { const j = todo.shift(); if (seen.has(j) || !R.stops[j]) continue; seen.add(j); if (kind(j) === 'merchant') return true; todo.push(...stopNextOf(R, j)); } return false; };
          const asg = R.stops.map((s, i) => i).filter(i => kind(i) === 'stretch');
          return { nextShop: asg.find(i => nextHas(i)), laterShop: asg.find(i => !nextHas(i) && reach(i)), noShop: R.stops.map((s, i) => i).find(i => kind(i) !== 'chair' && !reach(i) && stopNextOf(R, i).length),
            closet: R.stops.map((s, i) => i).find(i => kind(i) === 'merchant') };
        };
        out.ownRoute = Object.entries(scan(g.route)).filter(([k, v]) => v !== undefined).map(([k]) => k);
        const want = ['nextShop', 'laterShop', 'noShop', 'closet'];
        for (let k = 0; k < 64 && want.some(w => !out.read[w]); k++) {
          const id = 'a8-route-' + k, R = CampaignMap.forGame({ runId: id, wins: META.wins, secrets: m => secPlan(m) }), sc = scan(R);
          out.search.push([id, want.filter(w => sc[w] !== undefined).map(w => w[0]).join('')]);
          for (const w of want) if (!out.read[w] && sc[w] !== undefined) {
            g.route = R; R.at = sc[w]; g.scene = w === 'closet' ? 'hub' : 'room';
            out.read[w] = { route: id, stop: sc[w], hint: mwShopHint() };
          }
        }
        g.route = null; out.classic = mwShopHint();
        out.found = want.map(w => !!out.read[w]);
        return out`);
      done(p);
      const H = (w) => (r.read[w] || {}).hint || "";
      check("A8 the empty-bag hint follows the run's own route: at the opening shop and at a Utility Closet it says this stop has a shop; after an Assignment it names a Utility Closet among the next stops, or says the next stops have none and the Closets are further along, or that no shop is left; Classic keeps the crossroads text (every scenario read on the game's own map routes from fixed run ids: " +
        ["nextShop", "laterShop", "noShop", "closet"].map((w) => w + " on " + ((r.read[w] || {}).route || "none")).join(", ") + ", after " + r.search.length + " routes)",
        /This stop has a shop/.test(r.start) && /This stop has a shop/.test(H("closet")) && /A Utility Closet is one of your next stops/.test(H("nextShop")) && /next stops have no shop/.test(H("laterShop")) &&
        /no shop is left/.test(H("noShop")) && /after each zone you clear/.test(r.classic) && r.found.every(Boolean), r);
    } catch (e) { check("A8 (this check could not run on this build: " + String(e).slice(0, 200) + ")", false); }
    try {
      /* in a Map Duel lab, the hint as the match screen draws it, before and after the run's state is saved and loaded again (a rejoin) */
      const { lab } = require("./lab-kit.cjs");
      const L = await lab("duel", 2, { seed: 1022, map: 0 });
      L.ev("window.__L.step && 0");
      const r = L.J(`(() => { g.ui = null; const a = RS.T.hud(), hud = document.getElementById('mwHud'), t1 = hud ? hud.textContent : '';
        const s = RS.T.save(); RS.T.load(s); RS.T.hud(); const t2 = (document.getElementById('mwHud') || { textContent: '' }).textContent;
        return { map: !!(g.route && g.route.cm), scene: g.scene, at: g.route && g.route.at, t1, t2 }; })()`);
      L.P.close();
      check("A8 the Map Duel match screen, with an empty bag at the opening shop (its window closed), points to the shop at this stop, not to a shop after every zone; the same after the run's state is saved and loaded again",
        r.map && /This stop has a shop/.test(r.t1) && !/after each zone you clear/.test(r.t1) && /This stop has a shop/.test(r.t2), r);
    } catch (e) { check("A8 (this check could not run on this build: " + String(e).slice(0, 200) + ")", false); }
    try {
      const p = await page({}, {});
      const r = p.J(`startGame(1); while (g.ui === 'pick') choose(0); const R = g.route; const a = chairWinLine();
        R.done = R.stops.map((s, i) => i).filter(i => stopCounts(R.stops[i])).slice(0, 3); const b = chairWinLine();
        g.route = null; const c = chairWinLine(); return { a, b, c }`);
      done(p);
      check("A8 the Chairman's line says what was cleared: on a route it counts the Assignments and fights cleared (0, then 3) and never claims every zone; the classic campaign keeps Every zone beaten",
        /0 Assignments and fights cleared/.test(r.a) && /3 Assignments and fights cleared/.test(r.b) && !/Every zone/.test(r.a + r.b) && /Every zone beaten/.test(r.c), r);
    } catch (e) { check("A8 (this check could not run on this build: " + String(e).slice(0, 200) + ")", false); }
  } catch (e) { check("A8 (the section could not run on this build: " + String(e).slice(0, 300) + ")", false); }

  SEC = "end";
  check("no page errors", errs.length === 0, errs.slice(0, 3));
  const pass = checks.filter(Boolean).length;
  console.log("SUBTOTALS " + Object.entries(sub).map(([k, v]) => k + " " + v[0] + "/" + (v[0] + v[1])).join(", "));
  console.log(pass === checks.length ? "ALL PASS " + pass + "/" + checks.length : "FAILED " + pass + "/" + checks.length);
  process.exit(pass === checks.length ? 0 : 1);
})();
