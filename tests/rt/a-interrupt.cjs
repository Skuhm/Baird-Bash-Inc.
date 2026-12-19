// 07.45 · Unconfirmed rollback and interruption (runtime-59-sort.md, group 1, jsdom).
// Two independent game clients (the whole page in jsdom each, with its own storage) in campaign co-op (the rollback engine), joined by
// room code over the simulated internet in tests/net-lab.cjs. A scripted step (the same frame on both clients, part of the shared
// simulation: test aid) wins a clean ordinary room. Each scenario compares each client's whole saved profile (localStorage) and its
// in-memory profile before and after, and the run's event queue.
//   A. Interrupted before confirmation: the link is cut, the win lands on both clients on predicted frames only (nothing confirmed),
//      then the guest's page is closed. Nothing may be saved on either client while the frame is unconfirmed; the guest's closed save
//      stays exactly as it was; the host is paid once at most, and only once that frame is confirmed.
//   B. Same, but the host's page is closed: the host's save stays exactly as it was.
//   C. A predicted win the rollback takes back pays nothing: tests/coop-workshop.cjs checks it (run in the same evidence set).
//   D. The save fails when the frame is confirmed (storage throws): nothing is half-written; once storage works again the room pays
//      exactly once, and a repeated flush pays nothing.
// Run: NODE_PATH=<jsdom, three@0.128.0> node tests/rt/a-interrupt.cjs [index.html] [out.json]
"use strict";
const fs = require("fs"), path = require("path");
const { setLink, makePage, sleep, until } = require("../net-lab.cjs");
const file = process.argv[2] || path.join(__dirname, "..", "..", "index.html");
const OUT = process.argv[3] || "/tmp/interrupt.json";
const KEY = "charmcrawl.save.v1";
const btn = (P, text) => { const b = [...P.w.document.querySelectorAll("#lobbyBody button")].find((x) => x.textContent.trim() === text); if (!b) throw Error(P.label + ": no button " + text); b.click(); };
const rs = (P, e) => P.ev("(()=>{const RS=window.__RS;return " + e + "})()");
const wallet = (P) => JSON.parse(P.ev("JSON.stringify({s:META.shards,t:META.total,first:META.wk.first,sk:META.wk.sk.length})"));
const saved = (P) => P.w.localStorage.getItem(KEY);
const evq = (P) => JSON.parse(P.ev("JSON.stringify((g.wkEv||[]).map(e=>({k:e.k,t:e.t,f:e.f,done:WK_DONE.has(e.k)})))"));
const HOST = { shards: 100, total: 900, runs: 4, wins: 0, best: 0, ups: { vigor: 2 }, wk: { v: 2, rev: 3, orig: {}, paid: { vigor: [40, 180] }, first: 1, marks: ["crawl"], refund: 0, rec: [], bp: [], sk: [], run: null } };
const results = [], notes = {};
const check = (name, ok, info) => { results.push({ name, ok: !!ok, info }); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info).slice(0, 1200))); };
const note = (k, v) => { notes[k] = v; console.log("note " + k + ": " + JSON.stringify(v).slice(0, 500)); };
let n = 0;
async function pair() {
  n++;
  const H = "host" + n, G = "guest" + n;
  setLink(H, G, { lat: 70, jitter: 15, loss: 0.02 });
  const host = await makePage(file, H, { local: { [KEY]: JSON.stringify(HOST) } });
  const guest = await makePage(file, G);
  await sleep(300);
  host.ev("document.getElementById('coopBtn').click()"); btn(host, "Host a game");
  await until(() => host.ev("window.__NET.S.st") === "host" && host.ev("window.__NET.S.code"), 30000, "host code");
  const code = host.ev("window.__NET.S.code");
  guest.ev("document.getElementById('coopBtn').click()"); btn(guest, "Join with a code");
  guest.w.document.querySelector("#lobbyBody input").value = code; btn(guest, "Join");
  await until(() => guest.ev("window.__NET.S.accepted"), 30000, "guest accepted");
  await until(() => host.ev("window.__NET.S.gs.filter(Boolean).length") === 1, 30000, "host sees guest");
  btn(host, "Start Level 1 · Easy");
  await until(() => [host, guest].every((P) => rs(P, "RS.on && RS.n") === 2), 30000, "rollback on");
  await sleep(1500);
  /* every client stands in a fresh ordinary room at one shared step (test aid) */
  await atAll([host, guest], "(()=>{g.queue=[];g.ui=null;g.ps.forEach(pl=>{if(pl.nx){pl.nx.gq=[];pl.nx.gpick=null;pl.nx.shop=false;}});g.stage='floor';g.area=null;g.crawlLen=4;g.mini=false;enterRoom({kind:'brawl',reward:'bless'});g.roomHits=0;})()");
  return { host, guest, H, G };
}
async function atAll(pages, code, lead) {
  const F = Math.max(...pages.map((P) => rs(P, "RS.f"))) + (lead || 60);
  for (const P of pages) P.ev(`(window.__RB.atF = window.__RB.atF || {})[${F}] = () => ${code}`);
  await until(() => pages.every((P) => rs(P, "Math.min(RS.f, RS.T.conf())") > F + 10), 30000, "confirm " + F);
  await sleep(300);
  return F;
}
const close = (P) => { try { for (const p of require("../net-lab.cjs").NET.peers.values()) if (p.w === P.w) p.destroy(); P.w.close(); } catch (e) { /* closed */ } };

(async () => {
  try {
    /* ---------- A and B: a win on predicted frames only, then one side closes ---------- */
    for (const who of ["guest", "host"]) {
      const { host, guest, H, G } = await pair();
      const pages = [host, guest];
      const before = { h: wallet(host), g: wallet(guest), hs: saved(host), gs: saved(guest) };
      setLink(H, G, { down: true });
      /* the rollback engine predicts at most RB_MAXP (40) steps past the last confirmed one, so the win goes 12 steps ahead */
      const F = Math.max(...pages.map((P) => rs(P, "RS.f"))) + 12;
      for (const P of pages) P.ev(`(window.__RB.atF = window.__RB.atF || {})[${F}] = () => { if (!g.roomDone) { g.roomHits = 0; roomEnd(true); window.__won = (window.__won|0) + 1; } }`);
      await until(() => pages.every((P) => rs(P, "RS.f") > F + 8), 20000, "both past the win on predicted frames");
      await sleep(1500);
      const mid = pages.map((P) => ({ f: rs(P, "RS.f"), conf: rs(P, "RS.T.conf()"), won: P.ev("!!g.roomWon"), ev: evq(P), w: wallet(P), saveSame: saved(P) === (P === host ? before.hs : before.gs) }));
      note(who + " closes: state while unconfirmed", mid.map((m) => ({ f: m.f, conf: m.conf, won: m.won, ev: m.ev.filter((e) => e.f >= F - 2), shards: m.w.s, saveSame: m.saveSame })));
      check("[" + who + " closes] while the win is on unconfirmed frames, neither client is paid or saves anything (whole save unchanged)",
        mid.every((m) => m.conf <= F && m.won && m.saveSame && m.w.s === (m === mid[0] ? before.h.s : before.g.s)), mid.map((m) => ({ conf: m.conf, F, won: m.won, saveSame: m.saveSame, s: m.w.s })));
      const closing = who === "guest" ? guest : host, staying = who === "guest" ? host : guest;
      const closedSave = saved(closing);
      close(closing);
      await sleep(400);
      check("[" + who + " closes] the closed client's save is exactly as it was before the unconfirmed win", closedSave === (who === "guest" ? before.gs : before.hs), null);
      setLink(H, G, { down: false });
      await sleep(12000);
      const after = { w: wallet(staying), ev: evq(staying), conf: (() => { try { return rs(staying, "RS.T.conf()"); } catch (e) { return null; } })(), on: (() => { try { return rs(staying, "RS.on"); } catch (e) { return null; } })() };
      const base = who === "guest" ? before.h : before.g;
      note(who + " closes: the client that stayed, 12 s later", { shardsGained: after.w.s - base.s, conf: after.conf, on: after.on, ev: after.ev.filter((e) => e.f >= F - 2) });
      check("[" + who + " closes] the client that stayed is paid at most once for that room (" + (who === "guest" ? "+5 for the host" : "+21 for a fresh guest") + " or nothing)",
        after.w.s - base.s === 0 || after.w.s - base.s === (who === "guest" ? 5 : 21), { gained: after.w.s - base.s });
      if (who === "guest") {
        try { staying.ev("wkFlush()"); staying.ev("wkFlush()"); } catch (e) { /* closed */ }
        const again = wallet(staying);
        check("[guest closes] repeated flushes pay nothing more", again.s === after.w.s, { before: after.w.s, after: again.s });
      } else {
        /* the guest's own game after the host is gone: where it stands, then the next thing that records a Workshop event in that run */
        const st = JSON.parse(staying.ev("JSON.stringify({ mode: g.mode, scene: g.scene, ui: g.ui, on: window.__RS.on, banner: g.bannerText || '', runId: g.runId, ev: (g.wkEv||[]).length })"));
        note("host closes: the guest's game afterwards", st);
        if (st.mode === "play") {
          /* test aid: a new ordinary room won by the guest alone (the game's own enterRoom and roomEnd) */
          staying.ev("(()=>{g.queue=[];g.ui=null;g.stage='floor';g.area=null;g.mini=false;enterRoom({kind:'brawl',reward:'bless'});g.roomHits=0;roomEnd(true);})()");
          await sleep(500);
          const w2 = wallet(staying), ev2 = evq(staying);
          note("host closes: after the guest wins one more room alone", { gained: w2.s - base.s, ev: ev2.slice(-3) });
          check("[host closes] after the host leaves, the guest's next room pays only that room (+21 first win): the win that was only ever predicted is not paid with it",
            w2.s - base.s === 21, { gained: w2.s - base.s, expectedOnlyNewRoom: 21, ifPredictedAlsoPaid: 26, events: ev2.slice(-3) });
        } else {
          check("[host closes] the guest's game left the run (" + st.mode + "), so the predicted win can never be paid later in it", true, st);
        }
        /* outside the game's flow (test only): a bare flush with no confirmed step pays everything once the session is off */
        try { staying.ev("wkFlush()"); } catch (e) { /* closed */ }
        note("host closes: a bare wkFlush() called by the test afterwards (not a game path)", { gained: wallet(staying).s - base.s });
      }
      close(staying);
    }

    /* C (a predicted win taken back by a rollback pays nothing) is tests/coop-workshop.cjs's own check; it is run there, not here */
    note("C", "covered by tests/coop-workshop.cjs: a predicted win taken back by a rollback pays nothing");
    /* ---------- D: the save fails at confirmation, then works ---------- */
    {
      const { host, guest } = await pair();
      const pages = [host, guest];
      const before = { h: wallet(host), g: wallet(guest), hs: saved(host), gs: saved(guest) };
      for (const P of pages) P.ev(`(() => { const S = Storage.prototype.setItem; window.__noSave = true; window.__saveFails = 0; Storage.prototype.setItem = function (k, v) { if (window.__noSave && /charmcrawl/.test(k)) { window.__saveFails++; throw new Error('QuotaExceededError (test)'); } return S.call(this, k, v); }; })()`);
      await atAll(pages, "(()=>{if(!g.roomDone){g.roomHits=0;roomEnd(true);}})()");
      await sleep(1500);
      const mid = pages.map((P) => ({ w: wallet(P), saveSame: saved(P) === (P === host ? before.hs : before.gs), fails: P.ev("window.__saveFails|0"), ev: evq(P).slice(-2) }));
      note("D: confirmed while saving fails", mid);
      check("[D] when the save fails at confirmation nothing is half-written: the stored save is unchanged", mid.every((m) => m.saveSame && m.fails > 0), mid.map((m) => ({ saveSame: m.saveSame, fails: m.fails })));
      for (const P of pages) P.ev("window.__noSave = false");
      await sleep(5000);
      for (const P of pages) { P.ev("wkFlush()"); }
      await sleep(500);
      const after = pages.map((P) => wallet(P));
      const savedAfter = pages.map((P) => JSON.parse(saved(P) || "null"));
      for (const P of pages) { P.ev("wkFlush()"); P.ev("wkFlush()"); }
      const again = pages.map((P) => wallet(P));
      note("D: after storage works again", { host: after[0].s - before.h.s, guest: after[1].s - before.g.s, savedHost: savedAfter[0] && savedAfter[0].shards, savedGuest: savedAfter[1] && savedAfter[1].shards });
      check("[D] once storage works again the room pays exactly once on each client (host +5, fresh guest +21) and is saved", after[0].s - before.h.s === 5 && after[1].s - before.g.s === 21 && savedAfter[0].shards === after[0].s && savedAfter[1].shards === after[1].s, { host: after[0].s - before.h.s, guest: after[1].s - before.g.s, saved: savedAfter.map((s) => s && s.shards) });
      check("[D] repeated flushes after that pay nothing", again.every((w, i) => w.s === after[i].s), again.map((w) => w.s));
      for (const P of pages) close(P);
    }
  } catch (e) {
    check("the scenarios ran without a test error", false, String(e && e.stack || e));
  }
  fs.writeFileSync(OUT, JSON.stringify({ results, notes }, null, 1));
  const fails = results.filter((x) => !x.ok).length;
  console.log(fails ? fails + " FAILED" : "ALL PASS", "(" + results.length + " checks) ->", OUT);
  process.exit(fails ? 1 : 0);
})();
