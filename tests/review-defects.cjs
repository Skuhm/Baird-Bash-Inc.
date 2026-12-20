/* Audit 2 validation review (BBI-Audit-2-Validation-Review.md at 82fe021, an audit of 505b429 / 35a59dd): findings V1 to V3 as permanent
   regression checks, each reproduced first on 35a59dd, with the sweep around each. jsdom, on isolated device stores; an account is a
   stand-in reached through the same claude.use calls the game makes. Every check reads the stored values themselves (the competitive
   count, the ids it remembers, the accomplishment, the waiting list, shards, ranks and receipts from a fresh read of the account and of
   this device's copy), never only whether an id reads as remembered.
     V1 competitive wins: win A held by the account, win B (and C) waiting on this device's list; reloads with this device's copy
        absent, stale or present, B already counted by the account, a failed or hanging read, a write that never answers, this device
        refusing or allowing its copy: every distinct win counts once, a replay counts nothing, and the account's own count is right
     V2 the Workshop: a purchase or refund that nothing holds yet (this device refused it, the account has not answered, refused it or
        hangs) is never called saved, closing the page asks, the retry or Save now saves it, and a reload before then brings the old
        state back; offline play (no account) is held at once; receipts, Lucky Start selection, duplicate taps and stale previews
     V3 idle recovery: an account write that hangs and both device keys refused, the run's credits already settled into the unheld
        revision; the profile key alone, the list key alone, or both coming back while idle; a synchronously throwing account; repeated
        failure; one retry timer with a growing pause
     R  found in this round's own attack, beyond V1: an account whose copy cannot be read once (a failed read on a page where this device
        could write its copy, after a page where this device refused its copy and the account took it): the shards, runs and wins of both
        runs must all count, the first-room bonus once; the account read again on the same page; no account at all is not a failure; the
        Workshop waits for the account's copy
   Run: NODE_PATH=<jsdom, three@0.128.0> node tests/review-defects.cjs [index.html]   (BUILD= also selects; SECTIONS=V1,V3 to run some) */
"use strict";
const { pickBuild, kit, sleep, SAVE, PEND, PVP } = require("./save-kit.cjs");
const B = pickBuild(), { page, done, errs } = kit(B);
const SECTIONS = (process.env.SECTIONS || "V1,V2,V3,R").split(",");
const checks = [], sub = {};
let SEC = "";
const check = (name, ok, info) => { checks.push(!!ok); (sub[SEC] = sub[SEC] || [0, 0])[ok ? 0 : 1]++; console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 1600))); };
const BU = `const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e); const asked = e.defaultPrevented`;
/* a manual account answers one write at a time (the game sends the next when the last one answers): answer until none is left */
const drain = async (p) => { for (let i = 0; i < 8; i++) { p.J(`(window.__acct || []).splice(0).forEach(x => x.ok()); return 1`); await sleep(15); } };
const START = `startGame(1); while (g.ui === 'pick') choose(0); g.practice = false; if (g.route) g.route.test = false; g.wkEv = []; WK_PEND = [];`;

(async () => {
  /* ======================= V1: competitive wins across this device's list and the account ======================= */
  if (SECTIONS.includes("V1")) try {
    SEC = "V1";
    const PV = (ids) => `return { n: META.pf.c.pvp | 0, list: pfPvpList(), seen: ${JSON.stringify(ids)}.map(k => Personnel.seen(META.pf, 'c:pvp:m' + k + ':duel')), rival: !!META.pf.acc.pvp1,
      saved: (() => { const d = JSON.parse(localStorage.getItem('${SAVE}') || 'null'); return d && d.pf ? d.pf.c.pvp | 0 : null; })() }`;
    /* the audit's own case: this device refuses its copy, A is held by the account, B waits, two reloads */
    {
      const A = { mode: "ok" };
      const a = await page({}, { refuse: [SAVE], acct: A });
      a.J("pfMatch(true,'duel','A'); saveMeta(); return 1"); await sleep(80);
      const heldA = A.data && A.data.pf.c.pvp;
      a.J("pfMatch(true,'duel','B'); return 1");
      let st = a.store(); done(a);
      const out = [];
      for (let i = 0; i < 2; i++) { const b = await page(st, { acct: A }); out.push(b.J(PV(["A", "B"]))); st = b.store(); done(b); }
      check("V1 the audit's case: A held by the account, B on this device's list, this device's copy refused; after each of two reloads the count is 2, both ids remembered, the list empty, and the account's own copy counts 2",
        heldA === 1 && out.every((r) => r.n === 2 && r.list.length === 0 && r.seen.every(Boolean) && r.rival) && A.data.pf.c.pvp === 2, { heldA, out, acct: A.data && A.data.pf.c.pvp });
    }
    /* the sweep: this device's copy absent, stale or present; one or two waiting wins; B already counted by the account; the reload's
       read failing, the reload's write never answering, or both fine; this device refusing or allowing its copy on the reloads */
    const cases = [];
    for (const local of ["absent", "stale", "present"]) for (const two of [false, true]) for (const remoteB of [false, true]) for (const mode of ["ok", "failread", "hangwrite"]) for (const allow of [false, true]) {
      const A = { mode: "ok" };
      const a = await page({}, { refuse: local === "present" ? [] : local === "absent" ? [SAVE] : [], acct: A });
      if (local === "stale") a.J(`saveMeta(); window.__refuse = ['${SAVE}']; return 1`);   // this device's copy from before A
      a.J("pfMatch(true,'duel','A'); saveMeta(); return 1"); await sleep(60);
      a.J(`pfMatch(true,'duel','B'); ${two ? "pfMatch(true,'duel','C');" : ""} return 1`);
      if (remoteB) { a.J(`window.__refuse = ['${SAVE}', '${PVP}']; saveMeta(); return 1`); await sleep(60); }   // the account counts B (and C)
      let st = a.store(); done(a);
      const ids = two ? ["A", "B", "C"] : ["A", "B"], want = ids.length;
      if (remoteB) st[PVP] = JSON.stringify(ids.slice(1).map((k) => "m" + k + ":duel"));   // ... and this device's list still names them
      const rf = allow ? [] : [SAVE], out = [];
      /* reload 1: the case's own fault */
      A.read = mode === "failread" ? (n) => (n === A.reads0 + 1 ? "fail" : "ok") : "ok";
      A.reads0 = A.reads || 0;
      if (mode === "hangwrite") A.mode = "hang";
      let b = await page(st, { refuse: rf, acct: A }); b.J("saveMeta(); return 1"); await sleep(40); out.push(b.J(PV(ids))); st = b.store(); done(b);   // any save on that page
      A.mode = "ok"; A.read = "ok";
      /* reloads 2 and 3: everything works; then a replay of B */
      for (let i = 0; i < 2; i++) { b = await page(st, { refuse: rf, acct: A }); out.push(b.J(PV(ids))); st = b.store(); if (i === 1) { b.J("pfMatch(true,'duel','B'); saveMeta(); return 1"); await sleep(60); out.push(b.J(PV(ids))); st = b.store(); } done(b); }
      const f = await page(st, { acct: { data: A.data, mode: "ok" }, refuse: [SAVE] }); const fresh = f.J(PV(ids)); done(f);
      const last = out[out.length - 1];
      const ok = out.slice(1).every((r) => r.n === want && r.seen.every(Boolean) && r.rival) && last.list.length === 0 && A.data.pf.c.pvp === want && fresh.n === want &&
        (!allow || last.saved === want) && out[0].n >= (mode === "failread" ? 1 : want) && out[0].n <= want;
      cases.push({ local, two, remoteB, mode, allow, ok, out: out.map((r) => [r.n, r.list.length, r.saved]), acct: A.data.pf.c.pvp, fresh: fresh.n });
    }
    const bad = cases.filter((c) => !c.ok);
    check(`V1 sweep, ${cases.length} cases (this device's copy absent, stale or present; one or two waiting wins; B already counted by the account or not; the first reload's read failing, its account write never answering, or both fine; this device refusing or allowing its copy): from the first reload that reads the account on, every distinct win counts once, never more, the list empties, the account's own count and a fresh read agree, and a replay of B adds nothing`,
      bad.length === 0, { bad: bad.length, first: bad.slice(0, 4) });
    /* a hanging read (the page waits its 10 s), then a working one */
    {
      const A = { mode: "ok" };
      const a = await page({}, { refuse: [SAVE], acct: A });
      a.J("pfMatch(true,'duel','A'); saveMeta(); return 1"); await sleep(60);
      a.J("pfMatch(true,'duel','B'); return 1");
      let st = a.store(); done(a);
      A.read = "hang";
      const b = await page(st, { acct: A, wait: 10600 }); const r1 = b.J(PV(["A", "B"])); st = b.store(); done(b);
      A.read = "ok";
      const c = await page(st, { acct: A }); const r2 = c.J(PV(["A", "B"])); done(c);
      check("V1 a reload whose account read never answers (the page gives up after 10 s): B stays on this device's list; the next reload that reads the account counts 2, and the account's own copy counts 2",
        r1.list.indexOf("mB:duel") >= 0 && r2.n === 2 && r2.list.length === 0 && A.data.pf.c.pvp === 2, { r1, r2, acct: A.data.pf.c.pvp });
    }
    /* no account: unchanged (waiting wins apply at once and a held save clears the list) */
    {
      const a = await page({}, { refuse: [SAVE] });
      a.J("pfMatch(true,'duel','A'); pfMatch(true,'duel','B'); return 1");
      const st = a.store(); done(a);
      const b = await page(st); const r1 = b.J(PV(["A", "B"])); b.J("saveMeta(); return 1"); const r2 = b.J(PV(["A", "B"])); done(b);
      check("V1 no account: two waiting wins count 2 at once after a reload, and the held save clears the list", r1.n === 2 && r2.list.length === 0 && r2.saved === 2, { r1, r2 });
    }
  } catch (e) { check("V1 (the section could not run on this build: " + String(e).slice(0, 300) + ")", false); }

  /* ======================= V2: the Workshop calls a change saved only once it is held ======================= */
  if (SECTIONS.includes("V2")) try {
    SEC = "V2";
    const SET = `META.shards = 100; META.total = 100; META.wk.refund = 1; META.wk.marks = WK_ZONES.slice(0, 3); saveMeta(); return 1`;
    const RD = `${BU}; return { asked, shards: META.shards | 0, purse: mlv('purse'), paid: (META.wk.paid.purse || []).slice(), msg: WK_UI.msg, unheld: (typeof saveUnheld === 'function' ? saveUnheld() : false), btn: !!document.getElementById('wkSaveNow'),
      status: (document.getElementById('workShards') || {}).textContent || '' }`;
    const REM = (A) => A.data ? { shards: A.data.shards, purse: (A.data.ups && A.data.ups.purse) | 0, paid: (A.data.wk && A.data.wk.paid && A.data.wk.paid.purse) || [] } : null;
    /* a purchase, the account answering after a moment, this device refusing its copy */
    {
      const A = { mode: "manual" };
      const a = await page({}, { refuse: [SAVE], acct: A });
      a.J(`${SET}`); await drain(a);
      const bought = a.J(`const ok = buyWork('purse'); return { ok, saved: buyWork.saved === undefined ? ok : buyWork.saved }`);
      const r0 = a.J(RD);
      await drain(a);
      const r1 = a.J(RD); done(a);
      const f = await page({}, { acct: { data: A.data, mode: "ok" }, refuse: [SAVE] }); const r2 = f.J(RD); done(f);
      check("V2 a purchase the account has not answered yet: not called saved (the message says it is not stored yet, Save now is offered, the status says not saved yet) and closing asks; once the account acknowledges it the message says saved, closing no longer asks, and a fresh read of the account holds 80 shards, Old Purse I and its 20-shard receipt",
        bought.ok && !bought.saved && r0.asked && r0.unheld && /not stored yet/.test(r0.msg) && r0.btn && /not saved yet/.test(r0.status) && !r1.asked && !r1.unheld && /Saved\./.test(r1.msg) && !r1.btn &&
        r2.shards === 80 && r2.purse === 1 && JSON.stringify(r2.paid) === "[20]", { bought, r0, r1, r2 });
    }
    /* a refund the account refuses: pending, closing asks, a reload before the retry brings the old state back; the retry saves it */
    {
      const A = { mode: "ok" };
      const a = await page({}, { refuse: [SAVE], acct: A });
      a.J(`${SET}`); await sleep(30); a.J(`buyWork('purse'); return 1`); await sleep(30);
      A.mode = (n) => (n === A.n0 + 1 ? "reject" : "ok"); A.n0 = A.n;
      const res = a.J(`return wkRefund(META.wk.rev, { purse: 1 })`);
      await sleep(30);
      const r0 = a.J(RD);
      const early = a.store();
      const e = await page(early, { acct: { data: JSON.parse(JSON.stringify(A.data)), mode: "ok" }, refuse: [SAVE] }); const rE = e.J(RD); done(e);
      await sleep(3300);   // the account's own retry (3 s)
      const r1 = a.J(RD); done(a);
      const f = await page({}, { acct: { data: A.data, mode: "ok" }, refuse: [SAVE] }); const r2 = f.J(RD); done(f);
      check("V2 a refund the account refuses: wkRefund answers pending, not ok; the message says not saved yet and being tried again, closing asks; a reload before the retry has the old state (80 shards, Old Purse I); the retry saves it: closing no longer asks, the message says saved, and a fresh read holds 100 shards, no Old Purse and no receipt",
        res === "pending" && r0.asked && /refused and is being tried again/.test(r0.msg) && rE.shards === 80 && rE.purse === 1 && !r1.asked && /Saved\./.test(r1.msg) && r2.shards === 100 && r2.purse === 0 && r2.paid.length === 0,
        { res, r0, rE, r1, r2 });
    }
    /* a refund behind an account write that never answers: this device's copy coming back saves it by itself */
    {
      const A = { mode: "ok" };
      const a = await page({}, { refuse: [SAVE], acct: A });
      a.J(`${SET}`); await sleep(30); a.J(`buyWork('purse'); return 1`); await sleep(30);
      A.mode = "hang";
      const res = a.J(`return wkRefund(META.wk.rev, { purse: 1 })`);
      const r0 = a.J(RD);
      a.J(`window.__refuse = []; return 1`);
      await sleep(3400);
      const r1 = a.J(RD); const st = a.store(); done(a);
      const f = await page(st, { acct: { data: A.data, mode: "ok" } }); const r2 = f.J(RD); done(f);
      check("V2 a refund behind an account write that never answers: pending and closing asks; this device's copy coming back while idle holds it (the retry), closing no longer asks, and a reload (this device's copy and the account's older one) has 100 shards and no Old Purse",
        res === "pending" && r0.asked && !r1.asked && !r1.unheld && r2.shards === 100 && r2.purse === 0, { res, r0, r1, r2 });
    }
    /* a purchase behind a hung save, then a reload without a held save: the old balance, nothing charged */
    {
      const A = { mode: "ok" };
      const a = await page({}, { refuse: [SAVE], acct: A });
      a.J(`${SET}`); await sleep(30);
      A.mode = "hang"; a.J(`saveMeta(); return 1`);
      const bought = a.J(`const ok = buyWork('purse'); return { ok, saved: buyWork.saved === undefined ? ok : buyWork.saved, queued: SAVE.queued }`);
      const r0 = a.J(RD); done(a);
      const f = await page({}, { acct: { data: A.data, mode: "ok" }, refuse: [SAVE] }); const r1 = f.J(RD); done(f);
      check("V2 a purchase queued behind an account write that never answers: not called saved, closing asks; a reload before anything holds it has the old balance (100) and no Old Purse: nothing charged",
        bought.ok && !bought.saved && r0.asked && /not stored yet/.test(r0.msg) && r1.shards === 100 && r1.purse === 0, { bought, r0, r1 });
    }
    /* Save now: by hand, after this device's copy comes back */
    {
      const A = { mode: "hang" };
      const a = await page({}, { refuse: [SAVE], acct: A });
      a.J(`META.shards = 100; META.total = 100; return 1`);
      const bought = a.J(`const ok = buyWork('purse'); return { ok, saved: buyWork.saved === undefined ? ok : buyWork.saved }`);
      a.J(`window.__refuse = []; (document.getElementById('wkSaveNow') || { click: () => saveMeta() }).click(); return 1`);
      const r1 = a.J(RD); const st = a.store(); done(a);
      const f = await page(st); const r2 = f.J(RD); done(f);
      check("V2 Save now after this device's copy comes back holds the purchase at once (no waiting for the retry), and a reload has 80 shards and Old Purse I with its receipt",
        bought.ok && !bought.saved && !r1.asked && !r1.unheld && r2.shards === 80 && r2.purse === 1 && JSON.stringify(r2.paid) === "[20]", { bought, r1, r2 });
    }
    /* offline play: no account, this device writable: held at once */
    {
      const a = await page({});
      a.J(`META.shards = 100; META.total = 100; META.wk.refund = 1; saveMeta(); return 1`);
      const bought = a.J(`const ok = buyWork('purse'); return { ok, saved: buyWork.saved === undefined ? ok : buyWork.saved }`);
      const r0 = a.J(RD); const res = a.J(`return wkRefund(META.wk.rev, { purse: 1 })`); const r1 = a.J(RD); done(a);
      check("V2 offline play (no account, this device writable): the purchase and the refund are held at once: saved, nothing pending, closing does not ask, the refund answers ok",
        bought.ok && bought.saved && !r0.asked && !r0.unheld && res === "ok" && !r1.asked && r1.shards === 100, { bought, r0, res, r1 });
    }
    /* duplicate taps and a stale preview while a change is pending; Lucky Start selection cleared by a pending refund */
    {
      const A = { mode: "manual" };
      const a = await page({}, { refuse: [SAVE], acct: A });
      a.J(`META.shards = 30; META.total = 30; META.wk.refund = 1; return 1`);
      const r = a.J(`const a1 = buyWork('purse'), a2 = buyWork('purse'); return { a1, a2, shards: META.shards, purse: mlv('purse') }`);
      const t0 = a.J(`return META.wk.rev`);
      const ref = a.J(`const r1 = wkRefund(${0}, { purse: 1 }); const t = META.wk.rev; const r2 = wkRefund(t, { purse: 1 }); const r3 = wkRefund(t, { purse: 1 }); return { r1, r2, r3, shards: META.shards, purse: mlv('purse') }`);
      await drain(a);
      const r1 = a.J(RD); done(a);
      const f = await page({}, { acct: { data: A.data, mode: "ok" }, refuse: [SAVE] }); const r2 = f.J(RD); done(f);
      check("V2 while saves are pending: a rapid second purchase is refused (one charge), a stale preview and a repeated confirm are refused (one refund), and once acknowledged a fresh read holds exactly one purchase refunded once (30 shards, no Old Purse)",
        r.a1 && !r.a2 && r.shards === 10 && ref.r1 === "stale" && ref.r2 === "pending" && ref.r3 === "stale" && ref.shards === 30 && !r1.asked && r2.shards === 30 && r2.purse === 0, { r, t0, ref, r1, r2 });
    }
    /* a starting selection (Lucky Start's charm) while the account has not answered: not saved yet until acknowledged */
    {
      const A = { mode: "manual" };
      const a = await page({}, { refuse: [SAVE], acct: A });
      await drain(a);
      a.J(`META.ups.charm = 1; setStart('_charm', 2); return 1`);
      const r0 = a.J(RD);
      await drain(a);
      const r1 = a.J(RD); done(a);
      const f = await page({}, { acct: { data: A.data, mode: "ok" }, refuse: [SAVE] }); const pick = f.J(`return META.ups._charm | 0`); done(f);
      check("V2 a starting selection the account has not answered: the status says not saved yet, Save now is offered and closing asks; once acknowledged nothing is pending and a fresh read has the selection",
        r0.asked && r0.unheld && r0.btn && !r1.asked && !r1.unheld && pick === 2, { r0, r1, pick });
    }
    {
      const A = { mode: "hang" };
      const a = await page({}, { refuse: [SAVE], acct: A });
      a.J(`META.shards = 0; META.total = 200; META.ups.charm = 1; META.ups._charm = 3; META.ups._redraw = 1; META.wk.paid.charm = [40]; META.wk.refund = 1; return 1`);
      const res = a.J(`return wkRefund(META.wk.rev, { charm: 1 })`);
      const r0 = a.J(`${BU}; return { asked, c: mlv('charm'), pick: META.ups._charm | 0, redraw: META.ups._redraw | 0, shards: META.shards }`);
      done(a);
      check("V2 a pending refund of Lucky Start clears the saved charm and Second Draw preference in memory, says pending, and closing asks (the old ranks come back if the page closes anyway)",
        res === "pending" && r0.asked && r0.c === 0 && r0.pick === 0 && r0.redraw === 0 && r0.shards === 40, { res, r0 });
    }
  } catch (e) { check("V2 (the section could not run on this build: " + String(e).slice(0, 300) + ")", false); }

  /* ======================= V3: idle recovery while the account write hangs ======================= */
  if (SECTIONS.includes("V3")) try {
    SEC = "V3";
    const PLAY = `${START} g.area = 'swarm'; g.roomN = 4; const s0 = META.shards | 0; wkAreaWin(false, true, false); endRun(true); window.__s0 = s0;`;
    const R = `${BU}; return { asked, vol: !!SAVE.vol, wait: WK_WAIT.length, unheld: (typeof saveUnheld === 'function' ? saveUnheld() : false), wins: META.wins | 0, vrMs: SAVE.vrMs,
      saved: (() => { const d = JSON.parse(localStorage.getItem('${SAVE}') || 'null'); return d ? { wins: d.wins | 0, shards: d.shards | 0, beat: ((d.risk && d.risk.beat) || []).indexOf('main:swarm') >= 0 } : null; })(),
      list: JSON.parse(localStorage.getItem('${PEND}') || '[]').map(e => e.t).sort().join(',') }`;
    const cases = [];
    for (const back of ["profile", "list", "both"]) {
      const A = { mode: "ok" };
      const a = await page({}, { acct: A });
      A.mode = "hang";
      a.J(`window.__refuse = ['${SAVE}', '${PEND}']; ${PLAY} return 1`);
      const r0 = a.J(R);
      a.J(`window.__refuse = ${JSON.stringify(back === "profile" ? [PEND] : back === "list" ? [SAVE] : [])}; return 1`);
      await sleep(3500);
      const r1 = a.J(R); const st = a.store(); done(a);
      /* the next page: the account (still without the run, its write hung) and this device */
      const b = await page(st, { acct: { data: A.data, mode: "ok" } }); const r2 = b.J(R); await sleep(50); const st2 = b.store(); done(b);
      const c = await page(st2, { acct: { data: A.data, mode: "ok" } }); const r3 = c.J(R); done(c);
      cases.push({ back, r0, r1, r2, r3 });
    }
    const C = Object.fromEntries(cases.map((c) => [c.back, c]));
    const blank = (x) => !x || (x.wins === 0 && !x.beat);   // the copy this device saved when the page opened, before the run
    const start = cases.every((c) => c.r0.asked && c.r0.vol && c.r0.wait >= 3 && c.r0.unheld && blank(c.r0.saved));
    check("V3 the audit's setup (the account write hangs, both device keys refused, the swarm boss and the win settled into the unheld revision): three credits wait, nothing is stored, closing asks", start, cases.map((c) => c.r0));
    check("V3 the profile key alone comes back while idle: the retry stores the whole save (the win, the boss record, the shards) without any new credit asking for it; nothing waits, closing no longer asks; two reloads keep the win once",
      C.profile.r1.saved && C.profile.r1.saved.wins === 1 && C.profile.r1.saved.beat && C.profile.r1.wait === 0 && !C.profile.r1.asked && !C.profile.r1.unheld && C.profile.r2.wins === 1 && C.profile.r3.wins === 1 && C.profile.r3.saved && C.profile.r3.saved.wins === 1, C.profile);
    check("V3 the list key alone comes back: the credits reach this device's list (nothing holds the revision, so closing still asks); the next page settles them from the list once: the win and the boss record stored, the list empty",
      blank(C.list.r1.saved) && /re/.test(C.list.r1.list) && C.list.r1.asked && C.list.r2.wins === 1 && C.list.r3.wins === 1 && C.list.r3.list === "" && C.list.r3.saved && C.list.r3.saved.wins === 1 && C.list.r3.saved.beat, C.list);
    check("V3 both keys come back: the save is stored, the list stays empty, closing no longer asks; reloads keep the win once",
      C.both.r1.saved && C.both.r1.saved.wins === 1 && C.both.r1.list === "" && !C.both.r1.asked && C.both.r3.wins === 1, C.both);
    /* a synchronously throwing account, both keys refused, then the profile key back: the retry stores the awarded state (not the one before) */
    {
      const A = { mode: "throw" };
      const a = await page({}, { acct: A });
      a.J(`window.__refuse = ['${SAVE}', '${PEND}']; ${PLAY} return 1`);
      const r0 = a.J(R);
      a.J(`window.__refuse = ['${PEND}']; return 1`);
      await sleep(3500);
      const r1 = a.J(R); done(a);
      check("V3 an account that throws at once on every write, both keys refused: nothing is lost (the credits wait, closing asks); once the profile key comes back the retry stores the awarded state (the win and the boss record), not the state before them",
        r0.asked && r0.vol && (!r0.saved || r0.saved.wins === 0) && r1.saved && r1.saved.wins === 1 && r1.saved.beat && !r1.asked, { r0, r1 });
    }
    /* repeated failure: one timer, a growing pause: tries at 3 s and 9 s (not 3 s and 6 s), nothing lost */
    {
      const A = { mode: "hang" };
      const a = await page({}, { acct: A });
      a.J(`window.__refuse = ['${SAVE}', '${PEND}']; ${PLAY} window.__ps = 0; const w0 = wkPendStore; wkPendStore = function () { window.__ps++; return w0.apply(this, arguments); }; return 1`);
      const r0 = a.J(R);
      await sleep(7600);
      const c1 = a.J(`return window.__ps`);
      await sleep(2000);
      const r1 = a.J(R); const tm = a.J(`return { ps: window.__ps, vrt: !!SAVE.vrt, vrMs: SAVE.vrMs }`);
      done(a);
      check("V3 repeated failure: one retry timer whose pause doubles (tries at 3 s and 9 s: one try by 7.6 s, two by 9.6 s, the next pause 12 s); the credits stay waiting and closing still asks",
        r0.asked && r1.asked && r1.wait >= 3 && c1 === 1 && tm.ps === 2 && tm.vrt && tm.vrMs === 12000, { r0, r1, c1, tm });
    }
  } catch (e) { check("V3 (the section could not run on this build: " + String(e).slice(0, 300) + ")", false); }

  /* ======================= R: an account copy that cannot be read once ======================= */
  if (SECTIONS.includes("R")) try {
    SEC = "R";
    /* a new run as the game starts one (the device's waiting credits kept; START, for a clean slate, clears them) */
    const NEWRUN = `startGame(1); while (g.ui === 'pick') choose(0); g.practice = false; if (g.route) g.route.test = false; g.wkEv = [];`;
    const RUN = (id, keep) => `${keep ? NEWRUN : START} g.runId = '${id}'; g.roomN = 1; wkBatch(() => wkEvent('room', { c: 1 })); g.roomN = 2; wkBatch(() => wkEvent('room', { c: 1 })); metaRunEnd(true); return 1`;
    const RD = `return { shards: META.shards | 0, total: META.total | 0, runs: META.runs | 0, wins: META.wins | 0, list: JSON.parse(localStorage.getItem('${PEND}') || '[]').length, cloud: !!SAVE.cloud,
      saved: (() => { const d = JSON.parse(localStorage.getItem('${SAVE}') || 'null'); return d ? { shards: d.shards | 0, runs: d.runs | 0 } : null; })() }`;
    /* across pages: run X held by the account alone (this device refused its copy), then a page whose account read fails while this device
       can write its copy plays run Y, then pages that read the account */
    const out = [];
    for (const two of [false, true]) {
      const A = { mode: "ok" };
      const a = await page({}, { refuse: [SAVE], acct: A }); a.J(RUN("runX")); await sleep(60); const one = a.J(RD); let st = a.store(); done(a);
      A.read = "fail";
      const b = await page(st, { acct: A }); b.J(RUN("runY")); if (two) b.J(RUN("runZ", true)); const rb = b.J(RD); const shop = b.J(`META.shards = Math.max(META.shards, 20); const ok = buyWork('purse'); return { ok, msg: WK_UI.msg }`);
      st = b.store(); done(b);
      A.read = "ok";
      const c = await page(st, { acct: A }); await sleep(60); const rc = c.J(RD); st = c.store(); done(c);
      const d = await page(st, { acct: A }); await sleep(60); const rd = d.J(RD); done(d);
      const f = await page({}, { acct: { data: A.data, mode: "ok" }, refuse: [SAVE] }); const rf = f.J(RD); done(f);
      out.push({ two, one, rb, shop, rc, rd, rf });
    }
    const runsWant = (o) => (o.two ? 3 : 2), shardsWant = (o) => o.one.shards + (o.two ? 20 : 10);   // after the first run: 10 per run (no first-room bonus again)
    check("R a page whose account read fails (after a page where only the account took run X): its runs wait on this device instead of settling into a copy the account does not descend from; the Workshop waits too; the next page that reads the account counts every run once: the shards (the first-room bonus once), runs and wins, the list empty, the account and a fresh read agree",
      out.every((o) => o.one.shards === 26 && o.rb.runs === 0 && o.rb.list > 0 && !o.shop.ok && /has not loaded yet/.test(o.shop.msg) && o.rc.runs === runsWant(o) && o.rc.wins === runsWant(o) && o.rc.shards === shardsWant(o) && o.rc.list === 0 &&
        o.rd.shards === o.rc.shards && o.rd.runs === runsWant(o) && o.rf.shards === o.rc.shards && o.rf.runs === runsWant(o)), out);
    /* the same page: the read fails, the retry (5 s) works, and the run played meanwhile settles there */
    {
      const A = { mode: "ok", data: null };
      const a = await page({}, { acct: A }); a.J(RUN("runX")); await sleep(60); let st = a.store(); done(a);
      A.read = (n) => (n === A.reads0 + 1 ? "fail" : "ok"); A.reads0 = A.reads;
      const b = await page(st, { acct: A }); b.J(RUN("runY")); const r0 = b.J(RD);
      await sleep(5600);
      const r1 = b.J(RD); const shop = b.J(`META.shards = Math.max(META.shards, 20); const ok = buyWork('purse'); return { ok }`); await sleep(40); done(b);
      check("R the same page: the account read fails, the run played meanwhile waits on this device, and the page reads the account again by itself after 5 s: the run settles once (36 shards, 2 runs), the account holds it, and the Workshop opens",
        !r0.cloud && r0.runs === 1 && r0.list > 0 && r1.cloud && r1.runs === 2 && r1.shards === 36 && r1.list === 0 && A.data.runs === 2 && shop.ok, { r0, r1, shop, acct: A.data && A.data.runs });
    }
    /* no account at all (the user has no id): this device's copy is the save at once */
    {
      const { makePage } = require("./net-lab.cjs");
      const { html } = require("./save-kit.cjs").kit(B);
      const z = await makePage(B.file, "noid", { html, before: (w) => { w.claude = { use: async (k) => (k === "user" ? { id: async () => null } : k === "db" ? { doc: () => ({}) } : null) }; } });
      await sleep(400);
      const zr = JSON.parse(z.ev(`JSON.stringify((() => { ${RUN("runN").replace("return 1", "")} META.shards = Math.max(META.shards, 20); const bought = buyWork('purse'); pfMatch(true, 'duel', 'N'); saveMeta(); return { runs: META.runs, shards: META.shards, hold: !!SAVE.hold, bought, pvp: META.pf.c.pvp | 0, list: pfPvpList().length }; })())`));
      z.close();
      check("R no account at all (the account reports no user id): not a failure; this device's copy is the save at once: the run settles, the Workshop works, and a competitive win counts and leaves the list at the next held save",
        zr.runs === 1 && !zr.hold && zr.bought && zr.pvp === 1 && zr.list === 0, zr);
    }
  } catch (e) { check("R (the section could not run on this build: " + String(e).slice(0, 300) + ")", false); }

  SEC = "end";
  check("no page errors", errs.length === 0, errs.slice(0, 3));
  const pass = checks.filter(Boolean).length;
  console.log("SUBTOTALS " + Object.entries(sub).map(([k, v]) => k + " " + v[0] + "/" + (v[0] + v[1])).join(", "));
  console.log(pass === checks.length ? "ALL PASS " + pass + "/" + checks.length : "FAILED " + pass + "/" + checks.length);
  process.exit(pass === checks.length ? 0 : 1);
})();
