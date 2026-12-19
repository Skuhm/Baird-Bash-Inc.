// Runtime checks 03.22, 03.23, 07.46 and 07.114 (games/bbi-evidence/runtime-59-sort.md): co-op saves with two browsers that each keep
// their own storage. An established host (shards 100, ranks Tough Hide II and Deep Purse I, first win and the Belfry Keeper mark done)
// and a fresh guest who first leaves a solo map run saved on its own browser.
//   07.46  the guest's lifetime totals move by the guest's own earnings only; the host's ranks never land in the guest's save
//   03.22  each profile is credited once for the shared wins, also after a real refresh and rejoin of the guest and after the run ends
//   03.23  the guest's saved solo run is the same after the co-op run, the refresh and the rejoin
//   07.114 Lucky Start and Second Draw in co-op: a host who owns Lucky Start and a guest who doesn't, then a guest who owns Second Draw
//          and a host who doesn't; every hero's start is read on both browsers
// Test aids (listed in the result): the saves are set before the page opens (as tests/coop-workshop.cjs does); the ordinary room and the
// Belfry Keeper are won by scripted step at one shared step (coop-workshop's wins); the run is ended by scripted step.
// Run: NODE_PATH=... CHROMIUM_PATH=... BUILD=<index.html> node tests/rt/b-profiles.cjs <out dir> <commit label> [parts: save,lucky]
"use strict";
const { lab, sleep } = require("./lab.cjs");
const OUT = process.argv[2] || "/tmp/rt-profiles", COMMIT = process.argv[3] || null, PARTS = (process.argv[4] || "save,lucky").split(",");
const KEY = "charmcrawl.save.v1";
const HOST = { shards: 100, total: 900, runs: 4, wins: 0, best: 0, ups: { vigor: 2, purse: 1 },
  wk: { v: 2, rev: 3, orig: {}, paid: { vigor: [40, 180], purse: [20] }, first: 1, marks: ["crawl"], refund: 0, rec: [], bp: [], sk: [], run: null } };
const LUCKY = (base, redraw) => { const s = JSON.parse(JSON.stringify(base)); s.ups.charm = 1; s.wk.paid.charm = [120]; if (redraw) s.ups._redraw = 1; return s; };
const FRESH = { shards: 0, total: 0, runs: 0, wins: 0, best: 0, ups: {}, wk: { v: 2, rev: 1, orig: {}, paid: {}, first: 0, marks: [], refund: 0, rec: [], bp: [], sk: [], run: null } };

(async () => {
  const L = await lab({ out: OUT, commit: COMMIT });
  const { check, note, until, shot, ev } = L;
  const origin = L.PAGE.replace(/\/$/, "");
  const store = (o) => ({ cookies: [], origins: [{ origin, localStorage: o ? [{ name: KEY, value: JSON.stringify(o) }] : [] }] });
  const rs = (P, e) => L.rs(P, e);
  const wallet = (P) => L.J(P, "({ s: META.shards, t: META.total, runs: META.runs, wins: META.wins, first: META.wk.first, marks: META.wk.marks.slice(), ups: Object.assign({}, META.ups) })");
  const saved = (P) => P.evaluate((k) => JSON.parse(localStorage.getItem(k) || "null"), KEY);
  const soloRun = (P) => P.evaluate(() => localStorage.getItem("bbi_run"));
  /* one scripted step on every browser of the shared run, then wait until every browser has confirmed it */
  const atAll = async (pages, code, lead = 60) => {
    const F = Math.max(...(await Promise.all(pages.map((P) => rs(P, "RS.f"))))) + lead;
    for (const P of pages) await ev(P, `(window.__RB.atF = window.__RB.atF || {})[${F}] = () => { ${code} }`);
    await until(async () => (await Promise.all(pages.map((P) => rs(P, "Math.min(RS.f, RS.T.conf())")))).every((x) => x > F + 10), 30000, "confirm " + F);
    await sleep(500);
    return F;
  };
  const toLobby = async (P) => { await P.click("#friendsBtn"); await P.click("#onlineBtn"); };
  const join = async (B, code) => {
    await L.lobbyBtn(B, /^Join with a code$/);
    await B.fill("#lobbyBody input", String(code));
    await L.lobbyBtn(B, /^Join$/);
    await until(() => ev(B, "window.__NET.S.accepted"), 30000, B.label + " accepted");
  };
  async function coop(host, guest, seed) {
    await toLobby(host);
    await L.lobbyBtn(host, /^Host a game$/);
    await until(async () => (await ev(host, "window.__NET.S.st")) === "host" && (await ev(host, "window.__NET.S.code")), 30000, "room code");
    for (let i = 0; i < 10 && !/Match: Co-op/.test(await L.lobbyText(host)); i++) await host.click("#mwPickBtn");
    const R = { code: await ev(host, "window.__NET.S.code") };
    await toLobby(guest); await join(guest, R.code);
    await until(async () => (await ev(host, "window.__NET.S.gs.filter(Boolean).length")) === 1, 30000, "host sees guest");
    await ev(host, "window.__RB.seed = " + seed);
    await L.lobbyBtn(host, /^Start Level 1/);
    await until(async () => (await Promise.all([host, guest].map((P) => rs(P, "RS.on && RS.n === 2")))).every(Boolean), 30000, "co-op on");
    return R.code;
  }
  const heroes = (P) => L.J(P, `g.ps.map((pl, i) => ({ i, me: pl === RS.lp, maxHp: pl.maxHp, firstRoll: !!pl.firstRoll, dice: pl.dice | 0, charms: withP(pl, () => g.charms.filter(Boolean).slice()) }))`);

  try {
    if (PARTS.includes("save")) {
      L.section("co-op saves: 07.46, 03.22, 03.23");
      const host = await L.client("host", { storageState: store(HOST) });
      const guest = await L.client("guest", { storageState: store(FRESH), query: "route=map" });
      /* the guest's own solo map run, left at its first hub with a checkpoint saved */
      await ev(guest, "routeRun(1); 1");
      await until(async () => { await guest.evaluate(() => { const c = document.querySelector("#cards > *"); if (c && c.offsetParent) c.click(); }); return !!(await soloRun(guest)); }, 30000, "solo checkpoint");
      await sleep(2000);
      await ev(guest, "runAuto(true); toMenu(); 1");
      await sleep(800);
      const solo0 = await soloRun(guest), gsave0 = await saved(guest), h0 = await wallet(host), g0 = await wallet(guest);
      note("before co-op", { host: h0, guest: g0, soloRun: solo0 ? JSON.parse(solo0).runId : null });
      check("03.23", "the guest has a saved solo map run before the co-op run (its own browser)", !!solo0 && JSON.parse(solo0).runId, solo0 ? JSON.parse(solo0).kind : null);
      const code = await coop(host, guest, 4601);
      for (const [i, P] of [host, guest].entries()) await L.pilot(P, { coop: true, pick: i, stay: true, buy: -1 });
      await until(async () => (await Promise.all([host, guest].map((P) => rs(P, "!g.ui && g.scene === 'hub'")))).every(Boolean), 60000, "opening picks");
      await L.stopPilots([host, guest]);
      const hp = await Promise.all([host, guest].map((P) => L.J(P, "g.ps.map(pl => pl.maxHp)")));
      note("heroes' max health on each browser (the host's Tough Hide II runs for everyone)", hp);
      L.aid("scripted step: an ordinary brawl room is won at one shared step (tests/coop-workshop.cjs's clean win)");
      await atAll([host, guest], "g.queue = []; g.stage = 'floor'; g.area = null; g.crawlLen = 4; g.mini = false; enterRoom({ kind: 'brawl', reward: 'bless' }); g.roomHits = 0; roomEnd(true);");
      const h1 = await wallet(host), g1 = await wallet(guest);
      L.aid("scripted step: the Belfry Keeper is won at one shared step through the victory timer (coop-workshop's boss win)");
      await atAll([host, guest], "g.queue = []; g.ui = null; g.areasDone = []; enterBoss(); const b = boss(); if (b) bossDie(b); g.winT = .01;");
      await sleep(1500);
      const h2 = await wallet(host), g2 = await wallet(guest);
      const pay = { host: [h1.s - h0.s, h2.s - h1.s], guest: [g1.s - g0.s, g2.s - g1.s] };
      note("shards paid per win (room, Keeper)", pay);
      check("07.46", "each browser pays its own profile: the guest 21 + 30 = 51 (first-time bonuses), the host 5 + 20 = 25", pay.host.join() === "5,20" && pay.guest.join() === "21,30" && g2.t - g0.t === 51 && h2.t - h0.t === 25, { pay, h2, g2 });
      check("07.46", "the guest earned its own first win and Keeper mark; the host's stay as they were", g2.first === 1 && JSON.stringify(g2.marks) === '["crawl"]' && JSON.stringify(h2.marks) === '["crawl"]', { g: [g2.first, g2.marks], h: [h2.first, h2.marks] });
      /* a real refresh of the guest mid-run, then a rejoin by code */
      L.aid("none: the guest's browser is refreshed for real and joins again with the room code");
      await L.reload(guest);
      await sleep(1000);
      const soloAfterReload = await soloRun(guest), gr = await wallet(guest), gsr = await saved(guest);
      check("03.22", "after the guest's refresh its saved profile holds the shared wins once (51), no more, no less", gr.s === g2.s && gsr && gsr.shards === g2.s, { wallet: gr.s, saved: gsr && gsr.shards, want: g2.s });
      check("03.23", "after the refresh the guest's saved solo run is unchanged", soloAfterReload === solo0, { same: soloAfterReload === solo0, now: soloAfterReload && JSON.parse(soloAfterReload).runId, before: JSON.parse(solo0).runId });
      await toLobby(guest);
      let rejoined = false;
      try { await join(guest, code); rejoined = await until(async () => rs(guest, "RS.on && RS.n === 2"), 45000, "guest back in the run").then(() => true); } catch (e) { note("rejoin", String(e).slice(0, 200)); }
      const lobbyNow = await L.lobbyText(guest).catch(() => "");
      note("guest rejoin", { rejoined, lobby: lobbyNow.slice(0, 200), hostSees: await ev(host, "window.__NET.S.gs.filter(Boolean).length"), hostOn: await rs(host, "RS.on") });
      check("03.22", "the guest can join the running co-op run again with the code after a refresh", rejoined, { lobby: lobbyNow.slice(0, 200) });
      const both = rejoined ? [host, guest] : [host];
      await sleep(2000);
      const h3 = await wallet(host), g3 = await wallet(guest);
      check("03.22", "the rejoin replays the run's events without paying either profile again", h3.s === h2.s && g3.s === g2.s && h3.t === h2.t && g3.t === g2.t, { host: h3.s - h2.s, guest: g3.s - g2.s });
      /* the run ends (knocked out), both leave, both pages reload: what each browser saved */
      L.aid("scripted step: the run is ended at one shared step (endRun), as coop-workshop does");
      await atAll(both, "g.queue = []; g.ui = null; endRun(false);").catch((e) => note("end run", String(e).slice(0, 200)));
      await until(async () => (await Promise.all(both.map((P) => rs(P, "!RS.on || RS.fin")))).every(Boolean), 30000, "run over").catch(() => null);
      await sleep(800);
      await Promise.all(both.map((P, i) => shot(P, "03.22-results-" + (i ? "guest" : "host"))));
      for (const P of [host, guest]) await ev(P, "toMenu && toMenu(); 1").catch(() => null);
      await sleep(800);
      await L.reload(host); await L.reload(guest);
      await sleep(800);
      const hs = await saved(host), gs = await saved(guest), solo1 = await soloRun(guest);
      const gUps = Object.keys((gs && gs.ups) || {}).filter((k) => k[0] !== "_");
      note("saves after the run and a reload", { host: hs && { shards: hs.shards, total: hs.total, runs: hs.runs, ups: hs.ups, first: hs.wk.first, marks: hs.wk.marks }, guest: gs && { shards: gs.shards, total: gs.total, runs: gs.runs, ups: gs.ups, first: gs.wk.first, marks: gs.wk.marks } });
      check("03.22", "after the run ends and both browsers reload, each save holds its wins once: host 125, guest 51", hs && gs && hs.shards === 125 && gs.shards === 51 && hs.total === 925 && gs.total === 51, { host: hs && [hs.shards, hs.total], guest: gs && [gs.shards, gs.total] });
      check("07.46", "the guest's save keeps the guest's own ranks (none); the host's save keeps Tough Hide II and Deep Purse I", gs && gUps.length === 0 && hs && hs.ups.vigor === 2 && hs.ups.purse === 1, { guestUps: gs && gs.ups, hostUps: hs && hs.ups });
      check("07.46", "the guest's run count moved by its own runs only (the solo run it started and this co-op run), never by the host's history", gs && hs && gs.runs <= g0.runs + 2 && hs.runs <= h0.runs + 1, { guestRuns: [g0.runs, gs && gs.runs], hostRuns: [h0.runs, hs && hs.runs] });
      check("03.23", "after the co-op run, the rejoin and a reload, the guest's saved solo run is the same as before", solo1 === solo0, { same: solo1 === solo0, now: solo1 && JSON.parse(solo1).runId, before: JSON.parse(solo0).runId });
      const resumeOffer = await guest.evaluate(() => { const b = [...document.querySelectorAll("button")].find((x) => /resume|continue/i.test(x.textContent) && x.offsetParent); return b ? b.textContent.trim() : ""; });
      note("guest title screen after it all", { resumeButton: resumeOffer });
      await shot(guest, "03.23-guest-title");
      const errs = [host, guest].map((P) => P.errors.length);
      check("03.22", "no page error on either browser", errs.every((n) => n === 0), [host.errors.slice(-2), guest.errors.slice(-2)]);
      await L.closeAll();
    }

    if (PARTS.includes("lucky")) {
      for (const [tag, hSave, gSave, seed] of [["host owns Lucky Start, guest does not", LUCKY(HOST, false), FRESH, 4611], ["guest owns Lucky Start set to Second Draw, host does not", HOST, LUCKY(FRESH, true), 4612]]) {
        L.section("07.114 " + tag);
        const host = await L.client("host-l", { storageState: store(hSave) });
        const guest = await L.client("guest-l", { storageState: store(gSave) });
        await coop(host, guest, seed);
        await sleep(1500);
        const views = await Promise.all([host, guest].map(heroes));
        note("heroes at the start, as each browser sees them", views);
        await Promise.all([host, guest].map((P, i) => shot(P, "07.114-" + seed + "-" + (i ? "guest" : "host"))));
        const same = JSON.stringify(views[0].map((h) => [h.charms, h.firstRoll])) === JSON.stringify(views[1].map((h) => [h.charms, h.firstRoll]));
        const H = views[0][0], G = views[0][1];
        const lucky = (h) => h.charms.length > 0 || h.firstRoll;
        let rule;
        if (seed === 4611) rule = lucky(H) && lucky(G) ? "shared (host's ranks for both)" : lucky(H) && !lucky(G) ? "mixed: host's hero has it, guest's hero does not" : !lucky(H) ? "neither" : "?";
        else rule = !lucky(H) && !lucky(G) ? "shared (host's ranks for both: none)" : !lucky(H) && lucky(G) ? "own (guest uses its own ranks)" : "?";
        note("rule seen", rule);
        check("07.114", `${tag}: both browsers see the same start for every hero`, same, views);
        check("07.114", `${tag}: one rule for every hero's start (seen: ${rule})`, /^shared|^own/.test(rule), { host: H, guest: G });
        const gs = await saved(guest);
        check("07.114", `${tag}: the guest's save keeps its own Lucky Start setting`, gs && JSON.stringify(gs.ups) === JSON.stringify(gSave.ups), { saved: gs && gs.ups, want: gSave.ups });
        await L.closeAll();
      }
    }
  } catch (e) {
    check("run", "the run finished without a test error", false, String((e && e.stack) || e));
    for (const P of L.pages) { try { await shot(P, "zz-stuck-" + P.label); } catch (e2) { /* closed */ } }
  }
  const bad = await L.finish("b-profiles");
  process.exit(bad ? 1 : 0);
})();
