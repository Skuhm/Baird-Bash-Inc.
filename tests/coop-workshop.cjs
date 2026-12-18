// Workshop shard settlement in campaign co-op (the rollback engine), on the simulated internet in net-lab.cjs.
// WORKSHOP.md §6: a fresh guest and an established host share one clean ordinary win and a first-zone boss win.
// Each phone pays its own profile: the guest 21 + 30 = 51, the host 5 + 20 = 25. Rollbacks, a repeated flush
// (as after a reconnect), the end of the run and leaving must not pay again, and the host's Workshop ranks used
// in the run must never land in the guest's save.
// Usage: NODE_PATH=<node_modules with jsdom, three@0.128> node tests/coop-workshop.cjs
"use strict";
const path = require("path");
const { setLink, makePage, sleep, until } = require("./net-lab.cjs");
const file = process.env.BUILD || path.join(__dirname, "..", "index.html");
const KEY = "charmcrawl.save.v1";

const btn = (P, text) => {
  const b = [...P.w.document.querySelectorAll("#lobbyBody button")].find((x) => x.textContent.trim() === text);
  if (!b) throw Error(P.label + ": no button " + text);
  b.click();
};
const rs = (P, e) => P.ev("(()=>{const RS=window.__RS;return " + e + "})()");
async function atAll(pages, code, lead) {
  const now = Math.max(...pages.map((P) => rs(P, "RS.f")));
  const F = now + (lead || 60);
  for (const P of pages) P.ev(`(window.__RB.atF = window.__RB.atF || {})[${F}] = () => ${code}`);
  await until(() => pages.every((P) => rs(P, "Math.min(RS.f, RS.T.conf())") > F + 10), 30000, "confirm " + F);
  await sleep(300);   // the next tick settles what is confirmed
  return F;
}
const wallet = (P) => JSON.parse(P.ev("JSON.stringify({s:META.shards,t:META.total,first:META.wk.first,marks:META.wk.marks.slice(),sk:META.wk.sk.length,ups:Object.assign({},META.ups)})"));
const saved = (P) => JSON.parse(P.w.localStorage.getItem(KEY) || "null");

// an established host: first win done, the Belfry Keeper already marked, and some Workshop ranks
const HOST = {
  shards: 100, total: 900, runs: 4, wins: 0, best: 0, ups: { vigor: 2, purse: 1 },
  wk: { v: 2, rev: 3, orig: {}, paid: { vigor: [40, 180], purse: [20] }, first: 1, marks: ["crawl"], refund: 0, rec: [], bp: [], sk: [], run: null },
};

// a second pair of phones: a host that owns Deep Shelves, Lost and Found and Backbeat, and a guest who visits the stall
const SHOPHOST = JSON.parse(JSON.stringify(HOST));
Object.assign(SHOPHOST.ups, { shelves: 1, lost: 1, beat: 1 });
Object.assign(SHOPHOST.wk.paid, { shelves: [180], lost: [40], beat: [120] });
SHOPHOST.wk.bp = ["lost", "beat"];
async function shopScenario(out, check) {
  setLink("host2", "guest2", { lat: 70, jitter: 15, loss: 0.02 });
  const host = await makePage(file, "host2", { local: { [KEY]: JSON.stringify(SHOPHOST) } });
  const guest = await makePage(file, "guest2");
  const pages = [host, guest];
  try {
    await sleep(300);
    host.ev("document.getElementById('coopBtn').click()");
    btn(host, "Host a game");
    await until(() => host.ev("window.__NET.S.st") === "host" && host.ev("window.__NET.S.code"), 30000, "host code");
    const code = host.ev("window.__NET.S.code");
    guest.ev("document.getElementById('coopBtn').click()");
    btn(guest, "Join with a code");
    guest.w.document.querySelector("#lobbyBody input").value = code;
    btn(guest, "Join");
    await until(() => guest.ev("window.__NET.S.accepted"), 30000, "guest accepted");
    await until(() => host.ev("window.__NET.S.gs.filter(Boolean).length") === 1, 30000, "host sees guest");
    btn(host, "Start Level 1 · Easy");
    await until(() => pages.every((P) => rs(P, "RS.on && RS.n") === 2), 30000, "rollback on");
    await sleep(1500);
    // the Workshop's bonus listings in the guest's shop (the host's Deep Shelves, Lost and Found and Backbeat run for both):
    // rolled inside the shared simulation, so both phones hold the same stock, and the guest's own phone shows the labels
    await atAll(pages, "(()=>{g.queue=[];g.ui=null;g.afterBoss=false;g.trans=0;g.transAt=null;g.ps.forEach(pl=>{if(pl.nx){pl.nx.gq=[];pl.nx.gpick=null;pl.nx.shop=false;pl.nx.left=false;pl.nx.stock=null;}});g.areasDone=['crawl','drum'];const q=g.ps[1];pwk(q).passed=[['mirror','hunt']];pwk(q).beatShop=0;g.stage='cross';g.area=null;enterCrossroads();})()");
    await atAll(pages, "(()=>{g.trans=0;const q=g.ps[1];q.x=STALL.x;q.z=STALL.z;})()");
    await sleep(800);
    guest.ev("document.querySelector('#shopTabs [data-t=ch]').click()");   // the guest taps Charms
    await sleep(300);
    {
      const st = pages.map((P) => P.ev("JSON.stringify(((g.ps[1].nx||{}).stock||[]).map(it=>[it.t,it.id,it.b||0]))"));
      const L = JSON.parse(st[0]), ch = L.filter((it) => it[0] === "charm"), reg = ch.filter((it) => !it[2]), bon = ch.filter((it) => it[2]);
      out.shop = { stock: L, guestUi: guest.ev("g.ui"), label: guest.ev("(($('forSale')||{}).textContent||'').match(/BONUS · [A-Z ]+/g)") };
      check("guest shop: four regular charms plus Lost and Found and Backbeat, the same on both phones",
        st[0] === st[1] && reg.length === 4 && bon.length === 2 && bon.some((it) => it[2] === "lost" && (it[1] === "mirror" || it[1] === "hunt")) && bon.some((it) => it[1] === "beat"), out.shop);
      check("guest's own phone shows the bonus labels", out.shop.guestUi === "shop" && (out.shop.label || []).length === 2, out.shop.label);
    }
    // the guest leaves and the run ends: no extra pay, the phones stay in step
    {
      const F = Math.max(...pages.map((P) => rs(P, "RS.f"))) + 60;
      for (const P of pages) P.ev(`(window.__RB.atF = window.__RB.atF || {})[${F}] = () => { g.queue=[];g.ui=null;endRun(false); }`);
    }
    await until(() => pages.every((P) => rs(P, "!RS.on || RS.fin")), 20000, "run over");
    await sleep(800);
    out.shopDesync = pages.map((P) => rs(P, "RS.desync | 0"));
    check("shop phones stay in step", out.shopDesync.every((n) => n === 0), out.shopDesync);
  } catch (e) {
    out.errors.push("shop scenario threw " + e.message.split("\n")[0]);
  }
  for (const P of pages) for (const e of P.errors) out.errors.push(P.label + ": " + String(e).split("\n").slice(0, 2).join(" | "));
  for (const P of pages) try { P.close(); } catch (e) { /* closed */ }
}

(async () => {
  const out = { checks: [], errors: [], notes: [] };
  const check = (name, ok, got) => { out.checks.push({ name, ok: !!ok, got }); };
  setLink("host", "guest", { lat: 70, jitter: 15, loss: 0.02 });
  const host = await makePage(file, "host", { local: { [KEY]: JSON.stringify(HOST) } });
  const guest = await makePage(file, "guest");
  const pages = [host, guest];
  try {
    await sleep(300);
    const h0 = wallet(host), g0 = wallet(guest);
    check("profiles load as set", h0.s === 100 && h0.first === 1 && g0.s === 0 && g0.first === 0, { h0, g0 });
    host.ev("document.getElementById('coopBtn').click()");
    btn(host, "Host a game");
    await until(() => host.ev("window.__NET.S.st") === "host" && host.ev("window.__NET.S.code"), 30000, "host code");
    const code = host.ev("window.__NET.S.code");
    guest.ev("document.getElementById('coopBtn').click()");
    btn(guest, "Join with a code");
    guest.w.document.querySelector("#lobbyBody input").value = code;
    btn(guest, "Join");
    await until(() => guest.ev("window.__NET.S.accepted"), 30000, "guest accepted");
    await until(() => host.ev("window.__NET.S.gs.filter(Boolean).length") === 1, 30000, "host sees guest");
    btn(host, "Start Level 1 · Easy");
    await until(() => pages.every((P) => rs(P, "RS.on && RS.n") === 2), 30000, "rollback on");
    await sleep(1500);
    // the guest runs on the host's ranks (110 HP each with Tough Hide II from the host) but keeps its own save
    check("host ranks run on every phone", pages.every((P) => P.ev("g.ps.every(pl=>pl.maxHp>=120)")), pages.map((P) => P.ev("g.ps.map(pl=>pl.maxHp)")));
    // shake the line so the events below are predicted, rolled back and replayed on the guest
    const roll0 = rs(guest, "RS.rolls|0");
    // one clean ordinary room, won on every phone at the same step
    await atAll(pages, "(()=>{g.queue=[];g.stage='floor';g.area=null;g.crawlLen=4;g.mini=false;enterRoom({kind:'brawl',reward:'bless'});g.roomHits=0;roomEnd(true);})()");
    const h1 = wallet(host), g1 = wallet(guest);
    check("clean ordinary win: host +5, guest +21", h1.s - h0.s === 5 && g1.s - g0.s === 21 && g1.first === 1, { host: h1.s - h0.s, guest: g1.s - g0.s });
    // the first-zone boss (the Belfry Keeper at depth 0) through the real victory timer
    await atAll(pages, "(()=>{g.queue=[];g.ui=null;g.areasDone=[];enterBoss();const b=boss();if(b)bossDie(b);g.winT=.01;})()");
    const h2 = wallet(host), g2 = wallet(guest);
    check("first-zone boss: host +20, guest +30", h2.s - h1.s === 20 && g2.s - g1.s === 30, { host: h2.s - h1.s, guest: g2.s - g1.s });
    check("totals: host 25, guest 51", h2.s - h0.s === 25 && g2.s - g0.s === 51 && h2.t - h0.t === 25 && g2.t - g0.t === 51, { host: h2.s - h0.s, guest: g2.s - g0.s });
    check("guest earned its own Keeper mark; host keeps one", JSON.stringify(g2.marks) === '["crawl"]' && JSON.stringify(h2.marks) === '["crawl"]', { g: g2.marks, h: h2.marks });
    // replay the victory timer: it must not pay again
    await atAll(pages, "(()=>{g.queue=[];g.ui=null;g.winT=.01;})()");
    const h3 = wallet(host), g3 = wallet(guest);
    check("victory timer replay pays nothing", h3.s === h2.s && g3.s === g2.s, { host: h3.s - h2.s, guest: g3.s - g2.s });
    // a reconnect delivers everything again: the session guard is lost, the saved guard holds
    for (let k = 0; k < 2; k++) for (const P of pages) P.ev("(WK_DONE.clear(), wkFlush(Infinity))");
    const h4 = wallet(host), g4 = wallet(guest);
    check("two reconnect replays pay nothing", h4.s === h2.s && g4.s === g2.s && h4.t === h2.t && g4.t === g2.t, { host: h4.s - h2.s, guest: g4.s - g2.s });
    out.rolls = { guest: rs(guest, "RS.rolls|0") - roll0, host: rs(host, "RS.rolls|0") };
    // the guest's save holds the guest's own ranks (none), never the host's that ran in the shared run
    const gs = saved(guest);
    check("guest save keeps its own ranks", gs && Object.keys(gs.ups || {}).filter((k) => k[0] !== "_").length === 0 && gs.shards === g2.s && gs.wk.first === 1, gs && { ups: gs.ups, shards: gs.shards });
    const hs = saved(host);
    check("host save keeps its ranks", hs && hs.ups.vigor === 2 && hs.ups.purse === 1 && hs.shards === h2.s, hs && { ups: hs.ups, shards: hs.shards });
    // a win the host only predicted: the guest's real presses at that step say no, so the rollback takes it back
    setLink("host", "guest", { lat: 160, jitter: 8, loss: 0 });
    guest.w.__T.input.moveX = 1;
    await atAll(pages, "(()=>{g.queue=[];g.ui=null;g.ps.forEach(pl=>{if(pl.nx){pl.nx.gq=[];pl.nx.gpick=null;pl.nx.shop=false;}});g.stage='floor';g.area=null;g.mini=false;enterRoom({kind:'brawl',reward:'bless'});g.roomHits=0;})()");
    await sleep(800);
    const hr0 = wallet(host), gr0 = wallet(guest), rollH0 = rs(host, "RS.rolls|0");
    {
      const F = Math.max(...pages.map((P) => rs(P, "RS.f"))) + 70;
      for (const P of pages) P.ev(`(window.__RB.atF = window.__RB.atF || {})[${F}] = () => { const c = window.__RS.pls[1] && window.__RS.pls[1].ctl; if (c && c.mag > 0.5 && !g.roomDone) { window.__pred = (window.__pred || 0) + 1; roomEnd(true); } }`);
      while (rs(guest, "RS.f") < F - 4) await sleep(2);
      guest.w.__T.input.moveX = 0;
      await until(() => pages.every((P) => rs(P, "Math.min(RS.f, RS.T.conf())") > F + 10), 30000, "confirm " + F);
      await sleep(300);
    }
    guest.w.__T.input.moveX = 0;
    const hr1 = wallet(host), gr1 = wallet(guest);
    out.rewind = { hostPredictedWins: host.ev("window.__pred|0"), guestWins: guest.ev("window.__pred|0"), hostRollbacks: rs(host, "RS.rolls|0") - rollH0, roomWon: pages.map((P) => P.ev("!!g.roomWon")) };
    check("a predicted win taken back by a rollback pays nothing", out.rewind.hostPredictedWins > 0 && out.rewind.hostRollbacks > 0 && hr1.s === hr0.s && gr1.s === gr0.s && out.rewind.roomWon.every((w) => !w), out.rewind);
    setLink("host", "guest", { lat: 70, jitter: 15, loss: 0.02 });
    // the run ends (knocked out): settlement at the end and leaving pay nothing more
    {
      const F = Math.max(...pages.map((P) => rs(P, "RS.f"))) + 60;
      for (const P of pages) P.ev(`(window.__RB.atF = window.__RB.atF || {})[${F}] = () => { g.queue=[];g.ui=null;endRun(false); }`);
    }
    await until(() => pages.every((P) => rs(P, "!RS.on || RS.fin")), 20000, "run over");
    await sleep(500);
    const h5 = wallet(host), g5 = wallet(guest);
    check("run end pays nothing more", h5.s === h2.s && g5.s === g2.s, { host: h5.s - h2.s, guest: g5.s - g2.s });
    const rg = guest.ev("($('rShards')||{}).textContent||''"), rh = host.ev("($('rShards')||{}).textContent||''");
    out.results = { guest: rg.slice(0, 200), host: rh.slice(0, 200) };
    check("guest results: 25 in combat, 26 first-time, 51 saved", /25 earned in combat · 26 first-time bonuses · 51 saved this run/.test(rg), rg.slice(0, 120));
    check("host results: 25 in combat, 0 first-time, 25 saved", /25 earned in combat · 0 first-time bonuses · 25 saved this run/.test(rh), rh.slice(0, 120));
    for (const P of pages) try { P.ev("toMenu&&toMenu()"); } catch (e) { /* menu */ }
    await sleep(300);
    const h6 = wallet(host), g6 = wallet(guest);
    check("leaving pays nothing", h6.s === h2.s && g6.s === g2.s, { host: h6.s, guest: g6.s });
    out.desync = pages.map((P) => rs(P, "RS.desync | 0"));
    out.sk = pages.map((P) => P.ev("JSON.stringify(META.wk.sk)"));
  } catch (e) {
    out.errors.push("threw " + e.message.split("\n")[0]);
  }
  await sleep(300);
  for (const P of pages) for (const e of P.errors) out.errors.push(P.label + ": " + String(e).split("\n").slice(0, 2).join(" | "));
  for (const P of pages) try { P.close(); } catch (e) { /* closed */ }
  await shopScenario(out, check);
  const ok = !out.errors.length && out.checks.length && out.checks.every((c) => c.ok) && (out.desync || []).every((n) => n === 0);
  console.log(ok ? "ok  " : "FAIL", JSON.stringify(out, null, 1));
  process.exit(ok ? 0 : 1);
})();
