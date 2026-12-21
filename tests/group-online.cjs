// Group modes with independent game clients (MULTIPLAYER.md, BBI-Claude-Tasks.md Task 3): every client is the whole game page
// (index.html in jsdom: the real campaign code, no 3D drawing) on its own, joined to one room by code over the test network in
// tests/net-lab.cjs, bots off. No pilot: the test presses the game's own commands, and a scripted step (the same frame on every
// client) stands in for long stretches of play. It checks that the clients agree with each other, which the single-page lab
// (tests/group-modes.cjs) cannot show:
//   Teams, shared runs, 4 clients: the room host's settings reach everyone, each pair lands in its own run, P3 buys an invasion
//     item in P3's own shop from P3's own wallet and every client sees the same result, and a 12-second break between the room
//     host and P4 drops nobody and everyone carries on in step.
//   Co-op, 2 clients: the friend pays from their own wallet (both clients agree), a 3-second break mid-fight, and the friend goes
//     on through a room change.
//   PvPvE, 3 clients: one shared run on every client, a knock-out between rivals is final on every client, the run goes on.
// Usage: NODE_PATH=<node_modules with jsdom, three@0.128> node tests/group-online.cjs   (ONLY=teams,coop,pvpve runs some parts)
"use strict";
const { useProfile } = require("./net-lab.cjs");
const path = require("path");
const file = process.env.BUILD || path.join(__dirname, "..", "index.html");
const { setLink, sleep, until, lobbyBtn, rs, J, host, join } = require("./mw-lab.cjs");
const ONLY = (process.env.ONLY || "").split(",").filter(Boolean);
const want = (k) => !ONLY.length || ONLY.indexOf(k) >= 0;
const checks = [];
let section = "";
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "ok   " : "FAIL ") + "[" + section + "] " + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 600))); };
const lobbyText = (P) => P.ev("document.getElementById('lobbyBody').textContent");
const hudText = (P) => (P.w.document.getElementById("mwHud") || { textContent: "" }).textContent;

async function room(n, re) {
  const A = await host(file, "P1");
  for (let i = 0; i < 6 && !re.test(lobbyText(A)); i++) A.ev("document.getElementById('mwPickBtn').click()");
  const code = A.ev("window.__NET.S.code"), pages = [A];
  for (let i = 1; i < n; i++) {
    pages.push(await join(file, "P" + (i + 1), code));
    await until(() => A.ev("window.__NET.S.gs.filter(Boolean).length") === i, 30000, "host sees P" + (i + 1));
  }
  return { A, pages, picked: re.test(lobbyText(A)) };
}
const settled = (P) => rs(P, "Math.min(RS.f, RS.mw ? MW.ok : RS.T.conf())");
/* the same step on every client: body runs at frame F inside run `world` (null: every run) */
async function script(pages, world, body, tag) {
  const now = Math.max(...pages.map((P) => rs(P, "RS.f")));
  const F = Math.ceil((now + 60) / 4) * 4;
  for (const P of pages) P.ev(`(() => { const A = window.__RB.atF = window.__RB.atF || {}, prev = A[${F}]; A[${F}] = () => { if (prev) prev(); if (${world === null ? "true" : "(g.mwW | 0) === " + world}) { ${body} } }; })()`);
  try { await until(() => pages.every((P) => settled(P) > F + 4), 60000, (tag || "script") + " settle"); }
  catch (e) { console.log("settle", F, pages.map((P) => J(P, "({ f: RS.f, conf: RS.T.conf(), known: RS.known, ok: MW.ok, on: RS.on, err: RS.err })"))); throw e; }
  return F;
}
/* every client answers its own open pick (the run's owner from the run's screen, a friend from their own) */
async function picks(pages) {
  for (let k = 0; k < 60; k++) {
    let any = false;
    for (const P of pages) {
      if (rs(P, "RS.cq.length")) { any = true; continue; }
      const c = J(P, "(() => { const lp = RS.lp; if (!lp || lp.mwOut || lp.dead) return null; if (lp === g.p) return g.ui === 'pick' && g.choices && g.choices.length ? ['k', RS.me % g.choices.length, g.pickSer | 0] : null; const P2 = lp.nx && lp.nx.gpick; return P2 ? ['k', RS.me % P2.l.length, P2.n] : null; })()");
      if (c) { any = true; P.ev(`window.__RS.cq.push(${JSON.stringify(c)})`); }
    }
    if (!any) return true;
    await sleep(500);
  }
  return false;
}
const healthy = (pages) => pages.map((P) => J(P, "({ on: RS.on, desync: RS.desync | 0, err: RS.err || '', drop: RS.dropF.map(x => x === Infinity ? 'in' : x).join(','), errors: 0 })"));

(async () => {
  /* Testing 1 Round 5: the profile goes on the peer labels this test plays with (setLink(profile) with one argument set nothing) */
  const NETP = useProfile(["P1", "P2", "P3", "P4"], { lat: 50, jitter: 10, loss: 0.01 }, "normal");

  /* ======================= Teams, shared runs, four clients ======================= */
  if (want("teams")) {
    section = "Teams (shared runs), 4 clients";
    const { A, pages, picked } = await room(4, /Match: Teams/);
    A.ev("document.getElementById('mwShBtn').click()");
    check("the room host picks Teams with shared runs, and the lobby says how teammates play", picked && /Teams share a run: on/.test(lobbyText(A)) && /never hurt each other/.test(lobbyText(A)), lobbyText(A).slice(0, 400));
    A.ev("window.__RB.seed = 1022");
    lobbyBtn(A, /^Start/);
    await until(() => pages.every((P) => rs(P, "RS.on && !!RS.mw && RS.n === 4")), 30000, "match on");
    const o = pages.map((P) => J(P, "({ me: RS.me, wid: RS.wid, ws: MW.ws.map(W => W.res.join('')).join(), m: RS.mw.m, sh: RS.mw.sh, scene: g.scene })"));
    check("all four clients start the same match: two shared runs, each client in its own team's run, at the crossroads", o.every((x) => x.ws === "02,13" && x.m === "teams" && x.sh === 1 && x.wid === x.me % 2 && x.scene === "hub"), o);
    check("every client answers its own opening pick", await picks(pages));
    await script(pages, null, "for (const h of g.ps) if (h.seat >= 0) h.maxHp = h.hp = 5000; const q = g.ps.find(q => q.seat === 2); if (q) { walletAdd(q, 40 - walletOf(q)); q.x = STALL.x; q.z = STALL.z; }", "P3 to the shop");
    const P3 = pages[2];
    await until(() => rs(P3, "!!(RS.lp && RS.lp.nx && RS.lp.nx.shop && !RS.lp.nx.left)"), 20000, "P3's shop open");
    P3.ev("window.__RS.T.hud()");
    check("P3's own screen shows P3's own shop with the invasion items and P3's own gold", /INVASION ITEMS/.test(P3.ev("(document.getElementById('mwShop') || {}).textContent || ''")) && /40 gold/.test(P3.ev("(document.getElementById('mwShop') || {}).textContent || ''")), P3.ev("(document.getElementById('mwShop') || {}).textContent || ''"));
    P3.ev("window.__RS.cq.push(['T', 0, 0])");
    await until(() => pages.every((P) => rs(P, "RS.T.peek(0, () => { const q = g.ps.find(q => q.seat === 2); return q && q.mwBag.join('') === '1000'; })")), 30000, "every client sees P3's pass");
    await sleep(1500);
    const buy = pages.map((P) => J(P, "RS.T.peek(0, () => g.ps.filter(q => q.seat >= 0).map(q => q.seat + ':' + walletOf(q) + ':' + q.mwBag.join('')).sort().join(' '))"));
    check("every client agrees: P3 paid 20 of P3's own gold for the pass, P1's wallet and bag are untouched", buy.every((b) => b === buy[0]) && /2:20:1000/.test(buy[0]) && /0:\d+:0000/.test(buy[0]) && !/0:20:/.test(buy[0]), buy);
    P3.ev("window.__RS.T.hud()");
    check("P3's screen now reads 20 gold and one Visitor Pass", /20 gold/.test(P3.ev("(document.getElementById('mwShop') || {}).textContent || ''")) && /Visitor Pass ×1/.test(P3.ev("(document.getElementById('mwShop') || {}).textContent || ''")));
    P3.ev("window.__RS.cq.push(['x', 0, 0])");
    /* a 12-second break between the room host and P4 */
    setLink("P1", "P4", { down: true });
    await sleep(4000);
    const during = [pages[0], pages[3]].map((P) => hudText(P));
    check("while the link is down, the host and P4 both say they are waiting, with the seconds left", /Waiting for .* to reconnect · \d+s/.test(during[0]) && /Waiting for the connection · \d+s/.test(during[1]), during);
    await sleep(8000);
    const late = pages.map((P) => J(P, "({ on: RS.on, drop: RS.dropF.map(x => x === Infinity ? 'in' : x).join(), out: [...RS.T.mwState().out.keys()].join() })"));
    check("12 seconds later nobody has been dropped or knocked out", late.every((x) => x.on && x.drop === "in,in,in,in" && x.out === ""), late);
    setLink("P1", "P4", { down: false });
    const f0 = Math.max(...pages.map((P) => rs(P, "RS.f")));
    await until(() => pages.every((P) => settled(P) > f0 + 240), 90000, "all carry on");
    const h = healthy(pages);
    check("once the link is back all four clients carry on in step, with no errors", h.every((x) => x.on && x.desync === 0 && !x.err && x.drop === "in,in,in,in") && pages.every((P) => P.errors.length === 0), { h, errors: pages.map((P) => P.errors.slice(0, 2).map(String)) });
    for (const P of pages) P.close();
  }

  /* ======================= Co-op, two clients ======================= */
  if (want("coop")) {
    section = "Co-op, 2 clients";
    const { A, pages, picked } = await room(2, /Match: Co-op/);
    check("the room host's match is a co-op run, and the lobby says each player has their own gold and shop", picked && /own build, picks, gold and shop/.test(lobbyText(A)), lobbyText(A).slice(0, 300));
    A.ev("window.__RB.seed = 1022");
    lobbyBtn(A, /^Start Level 1/);
    await until(() => pages.every((P) => rs(P, "RS.on && !RS.mw && RS.n === 2")), 30000, "co-op on");
    check("both clients answer their own opening pick", await picks(pages));
    await script(pages, 0, "for (const h of g.ps) h.maxHp = h.hp = 5000; const q = window.__RS.pls[1]; walletAdd(q, 30 - walletOf(q)); q.x = STALL.x; q.z = STALL.z;", "friend to the shop");
    const B = pages[1];
    await until(() => rs(B, "!!(RS.lp && RS.lp.nx && RS.lp.nx.shop && !RS.lp.nx.left)"), 20000, "friend's shop open");
    const host0 = J(A, "walletOf(RS.pls[0])");
    B.ev("window.__RS.cq.push(['r', -1, -1])");
    await until(() => pages.every((P) => rs(P, "(RS.pls[1].nx.rr | 0) === 1")), 20000, "friend's reroll on both clients");
    await sleep(1200);
    const w = pages.map((P) => J(P, "[walletOf(RS.pls[0]), walletOf(RS.pls[1]), rerollCost(0)]"));
    check("both clients agree: the friend's reroll came out of the friend's own wallet, the host's gold is untouched", w.every((x) => x.join() === w[0].join()) && w[0][1] === 30 - w[0][2] && w[0][0] === host0, { w, host0 });
    B.ev("window.__RS.cq.push(['x', -1, -1])");
    await script(pages, 0, "g.ui = null; enterArea('bullet', 0); g.countT = 0;", "fight");
    setLink("P1", "P2", { down: true });
    await sleep(3000);
    setLink("P1", "P2", { down: false });
    const f0 = Math.max(...pages.map((P) => rs(P, "RS.f")));
    await until(() => pages.every((P) => settled(P) > f0 + 180), 60000, "co-op carries on");
    const h = healthy(pages);
    check("after a 3-second break mid-fight both clients carry on in step, the friend still in the run", h.every((x) => x.on && x.desync === 0 && !x.err && x.drop === "in,in") && pages.every((P) => rs(P, "g.ps.length") === 2), h);
    await script(pages, 0, "enterArea('bullet', 1); g.countT = 0;", "next room");
    const nr = pages.map((P) => J(P, "({ room: g.areaRoom, n: g.ps.length, friend: RS.pls[1] && !RS.pls[1].dead, desync: RS.desync | 0 })"));
    check("the friend goes on into the next room with the host, on both clients", nr.every((x) => x.room === 1 && x.n === 2 && x.friend && x.desync === 0), nr);
    check("no game errors in co-op", pages.every((P) => P.errors.length === 0), pages.map((P) => P.errors.slice(0, 2).map(String)));
    for (const P of pages) P.close();
  }

  /* ======================= PvPvE, three clients ======================= */
  if (want("pvpve")) {
    section = "PvPvE, 3 clients";
    const { A, pages, picked } = await room(3, /Match: PvPvE/);
    check("the room host picks PvPvE", picked, lobbyText(A).slice(0, 200));
    A.ev("window.__RB.seed = 1022");
    lobbyBtn(A, /^Start/);
    await until(() => pages.every((P) => rs(P, "RS.on && !!RS.mw && RS.n === 3")), 30000, "match on");
    const o = pages.map((P) => J(P, "({ ws: MW.ws.map(W => W.res.join('')).join(), wid: RS.wid, inv: RS.mw.inv })"));
    check("all three clients are in the same one shared run, invasions off", o.every((x) => x.ws === "012" && x.wid === 0 && x.inv === 0), o);
    check("every client answers its own opening pick", await picks(pages));
    await script(pages, 0, "for (const h of g.ps) if (h.seat >= 0) h.maxHp = h.hp = 5000; g.ui = null; enterArea('bullet', 0); g.countT = 0;", "fight");
    await script(pages, 0, "const a = g.ps.find(q => q.seat === 1), d = g.ps.find(q => q.seat === 2); d.iframe = 0; d.dashI = 0; d.hp = 1; vsHit(a, d, false, 500, 0, 0, true);", "knock-out");
    await sleep(2000);
    const e = pages.map((P) => J(P, "({ out: [...RS.T.mwState().out.keys()].join(), mode: g.mode, res: !!MW.res, p3: (g.ps.find(q => q.seat === 2) || {}).mwOut || null })"));
    check("every client agrees P3 is out for good and the shared run goes on", e.every((x) => x.out === "2" && x.mode === "play" && !x.res && x.p3 === "dead"), e);
    pages[2].ev("window.__RS.T.hud()");
    check("P3's own screen says they are out and can watch", /out of the match/.test(hudText(pages[2])), hudText(pages[2]).slice(-200));
    const f0 = Math.max(...pages.map((P) => rs(P, "RS.f")));
    await until(() => pages.every((P) => settled(P) > f0 + 120), 60000, "pvpve carries on");
    const h = healthy(pages);
    check("all three clients stay in step, with no errors", h.every((x) => x.on && x.desync === 0 && !x.err) && pages.every((P) => P.errors.length === 0), { h, errors: pages.map((P) => P.errors.slice(0, 2).map(String)) });
    for (const P of pages) P.close();
  }

  { const nr = NETP.report(); console.log("network links: " + JSON.stringify(nr.stats)); check("network profile " + JSON.stringify(NETP.o) + " in force on every link the test used (no traffic on the default link; simulated losses " + Object.values(nr.stats).reduce((a, x) => a + x.lost, 0) + ")", nr.ok, nr); }
  const bad = checks.filter((x) => !x).length;
  console.log(bad ? bad + " of " + checks.length + " checks failed" : "all " + checks.length + " checks passed");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
