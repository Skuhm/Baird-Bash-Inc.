// Shared door votes with independent game clients (BBI-Claude-Tasks.md Task 8). Every client is the whole game page (index.html in
// jsdom) on its own, joined to one room by code over the test network in tests/net-lab.cjs, bots off. A scripted step (the same frame
// on every client) stands heroes in doors. It checks what the single-page test (tests/door-votes.cjs) cannot: that separate clients
// count the same votes and take the same door once, through a link break and a player who leaves mid-vote.
//   Co-op on the map, 2 clients: the room host's map choice reaches the friend (same map), a hub-gate vote goes to the friend's stop.
//   Co-op, 2 clients: a room-door vote with a 3-second link break right after the votes: one door, once, both clients in step.
//   Co-op, 3 clients: a friend who has not voted closes the game mid-vote; the two left (1-1) take the friend's door, once.
//   PvPvE, 3 clients: a rival's link drops for 10 seconds during a pending vote and comes back (campaign PvP holds the seat);
//     the vote is still pending, and their vote then decides it, once, on all three clients.
// Usage: NODE_PATH=<node_modules with jsdom, three@0.128> node tests/door-votes-online.cjs   (ONLY=map,break,leave,rejoin runs some parts)
"use strict";
const path = require("path");
const file = process.env.BUILD || path.join(__dirname, "..", "index.html");
const { setLink, sleep, until, lobbyBtn, rs, J, host, join } = require("./mw-lab.cjs");
const ONLY = (process.env.ONLY || "").split(",").filter(Boolean);
const want = (k) => !ONLY.length || ONLY.indexOf(k) >= 0;
const checks = [];
let section = "";
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "ok   " : "FAIL ") + "[" + section + "] " + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 800))); };

async function room(n, prep, match) {
  const re = match ? /Match: PvPvE/ : /Match: Co-op/;
  const A = await host(file, "P1");
  for (let i = 0; i < 6 && !re.test(A.ev("document.getElementById('lobbyBody').textContent")); i++) A.ev("document.getElementById('mwPickBtn').click()");
  const code = A.ev("window.__NET.S.code"), pages = [A];
  for (let i = 1; i < n; i++) {
    pages.push(await join(file, "P" + (i + 1), code));
    await until(() => A.ev("window.__NET.S.gs.filter(Boolean).length") === i, 30000, "host sees P" + (i + 1));
  }
  A.ev("window.__RB.seed = 1022;" + (prep || ""));
  lobbyBtn(A, match ? /^Start/ : /^Start Level 1/);
  await until(() => pages.every((P) => rs(P, "RS.on && " + (match ? "!!RS.mw" : "!RS.mw") + " && RS.n === " + n)), 30000, "run on");
  return pages;
}
const settled = (P) => rs(P, "Math.min(RS.f, RS.mw ? MW.ok : RS.T.conf())");
async function script(pages, body, tag) {
  const now = Math.max(...pages.map((P) => rs(P, "RS.f")));
  const F = Math.ceil((now + 60) / 4) * 4;
  for (const P of pages) P.ev(`(() => { const A = window.__RB.atF = window.__RB.atF || {}, prev = A[${F}]; A[${F}] = () => { if (prev) prev(); { ${body} } }; })()`);
  await until(() => pages.every((P) => settled(P) > F + 4), 60000, (tag || "script") + " settle");
  return F;
}
async function picks(pages) {
  for (let k = 0; k < 60; k++) {
    let any = false;
    for (const P of pages) {
      if (rs(P, "RS.cq.length")) { any = true; continue; }
      const c = J(P, "(() => { const lp = RS.lp; if (!lp || lp.dead || lp.mwOut) return null; if (lp === g.p) return g.ui === 'pick' && g.choices && g.choices.length ? ['k', 0, g.pickSer | 0] : g.ui === 'shop' ? ['x', 0, 0] : null; const P2 = lp.nx && lp.nx.gpick; return P2 ? ['k', 0, P2.n] : null; })()");
      if (c) { any = true; P.ev(`window.__RS.cq.push(${JSON.stringify(c)})`); }
    }
    if (!any) return true;
    await sleep(500);
  }
  return false;
}
/* a won room with its doors open on every client */
async function wonRoom(pages, z) {
  await script(pages, `g.ui = null; for (const h of g.ps) { h.maxHp = h.hp = 5000; h.down = false; } g.areaPlan = [0, 1, 2]; g.areaLen = 3; g.areaStep = 0; enterArea('${z}', 0); g.countT = 0;`, "fight");
  for (let k = 0; k < 16; k++) {
    await script(pages, "for (const e of g.enemies) if (!e.dead && !(e.spawnT > 0)) kill(e);", "kill");
    if (pages.every((P) => P.ev("g.roomDone"))) break;
  }
  for (let k = 0; k < 20 && !pages.every((P) => P.ev("!!(g.rdoors && g.rdoors.length) && !g.ui")); k++) { await picks(pages); await sleep(700); }
  try { await until(() => pages.every((P) => P.ev("!!(g.rdoors && g.rdoors.length) && !g.ui")), 30000, "doors"); }
  catch (e) { console.log(pages.map((P) => P.ev("JSON.stringify({ done: g.roomDone, ui: g.ui, ex: g.exitOpen, rd: !!g.rdoors, nd: g.nextDoors, q: g.queue, gp: g.ps.map(q => q.nx && [!!q.nx.gpick, q.nx.gq]), scene: g.scene, area: g.area, en: g.enemies.filter(e => !e.dead).length })"))); throw e; }
  await script(pages, "g.ps.forEach((q, i) => { q.x = (i - 1) * 0.7; q.z = 0; });", "away");
}
const HERO = (s) => `(window.__RS.mw ? g.ps.find(q => q.seat === ${s}) : window.__RS.pls[${s}])`;
const STAND = (list) => list.map(([s, i]) => `{ const q = ${HERO(s)}, d = g.rdoors[${i}]; if (q && d) { q.x = d.x; q.z = d.z; } }`).join(" ");
const GATE = (list) => list.map(([s, i]) => `{ const q = window.__RS.pls[${s}], d = g.doors[${i}]; if (q && d) { q.x = d.x; q.z = -D - 1; } }`).join(" ");
const SIG = "(d => d.kind === 'stop' ? 'stop' + d.stop : 'd' + d.design + ':' + (d.reward || ''))";
const look = (P) => J(P, `({ roomN: g.roomN | 0, came: g.scene === 'area' ? 'd' + g.areaPlan[g.areaStep | 0] + ':' + (g.reward || '') : '', doors: (g.rdoors || []).map(${SIG}),
  gates: g.scene === 'hub' ? (g.doors || []).map(${SIG}) : [], at: g.route ? g.route.at : null, cur: g.route && g.route.cm ? g.route.cm.run.cur : null,
  map: g.route && g.route.cm ? g.route.cm.map.id : '', f: RS.f, desync: RS.desync | 0, err: RS.err || '', drop: RS.dropF.map(x => x === Infinity ? 'in' : 'out').join(','), ps: g.ps.length })`);
const same = (xs, k) => xs.every((x) => JSON.stringify(x[k]) === JSON.stringify(xs[0][k]));

(async () => {
  /* ======================= co-op on the map: the hub's gates ======================= */
  if (want("map")) {
    section = "Co-op on the map, 2 clients";
    const pages = await room(2, "window.__RB.map = 1;");
    const m = pages.map(look);
    check("the host's map choice reaches the friend: both clients walk the same branching map", m.every((x) => x.map) && same(m, "map") && same(m, "gates") && m[0].gates.length >= 2, m);
    check("both clients answer their own opening pick", await picks(pages));
    const g0 = look(pages[0]);
    await script(pages, GATE([[0, 0], [1, g0.gates.length - 1]]), "gate votes");
    await until(() => pages.every((P) => P.ev("g.route.at >= 0 && g.trans <= 0")), 30000, "stop entered");
    await sleep(800);
    const m1 = pages.map(look), want1 = Number(g0.gates[g0.gates.length - 1].slice(4));
    check("host at one gate, friend at another: both clients enter the friend's stop", m1.every((x) => x.at === want1) && same(m1, "cur"), { m1, want1 });
    check("both clients in step, nobody dropped", m1.every((x) => !x.desync && !x.err && x.drop === "in,in"), m1);
    for (const P of pages) P.close();
  }

  /* ======================= co-op: a link break during a vote ======================= */
  if (want("break")) {
    section = "Co-op, 2 clients, link break";
    const pages = await room(2);
    check("both clients answer their own opening pick", await picks(pages));
    await wonRoom(pages, "bullet");
    const b0 = pages.map(look);
    check("both clients see the same doors", same(b0, "doors") && b0[0].doors.length >= 2, b0);
    const now = Math.max(...pages.map((P) => rs(P, "RS.f"))), F = Math.ceil((now + 60) / 4) * 4;
    for (const P of pages) P.ev(`(() => { const A = window.__RB.atF = window.__RB.atF || {}, prev = A[${F}]; A[${F}] = () => { if (prev) prev(); ${STAND([[0, 0], [1, 1]])} }; })()`);
    setLink("P1", "P2", { down: true });
    await sleep(3000);
    setLink("P1", "P2", { down: false });
    await until(() => pages.every((P) => settled(P) > F + 200), 60000, "after the break");
    await until(() => pages.every((P) => P.ev("(g.roomN | 0) !== " + b0[0].roomN + " && g.trans <= 0")), 30000, "door taken");
    await sleep(800);
    const b1 = pages.map(look);
    check("after a 3-second break mid-vote both clients take the friend's door (tie: guest)", b1.every((x) => x.came === b0[0].doors[1]), { b0: b0[0].doors, b1 });
    check("one transition on each client: one room further, once", b1.every((x) => x.roomN === b0[0].roomN + 1), b1);
    check("both clients in step, the friend kept their seat", b1.every((x) => !x.desync && !x.err && x.drop === "in,in" && x.ps === 2), b1);
    for (const P of pages) P.close();
  }

  /* ======================= co-op: a friend leaves mid-vote ======================= */
  if (want("leave")) {
    section = "Co-op, 3 clients, a friend leaves mid-vote";
    const pages = await room(3);
    check("every client answers its own opening pick", await picks(pages));
    await wonRoom(pages, "bullet");
    const l0 = pages.map(look);
    await script(pages, STAND([[0, 0], [2, 1]]), "two votes");
    await sleep(1500);
    const l05 = pages.map(look);
    check("host A, P3 B, P2 not voting: 1-1 of 3, every client waits", l05.every((x) => x.roomN === l0[0].roomN), l05);
    pages[1].close();
    await until(() => [pages[0], pages[2]].every((P) => P.ev("(g.roomN | 0) !== " + l0[0].roomN + " && g.trans <= 0")), 60000, "door taken after the drop");
    await sleep(800);
    const l1 = [pages[0], pages[2]].map(look);
    check("P2 leaves: the two left take P3's door (1-1: guest), once, on both clients", l1.every((x) => x.came === l0[0].doors[1] && x.roomN === l0[0].roomN + 1 && x.ps === 2), { doors: l0[0].doors, l1 });
    check("the two clients left are in step", l1.every((x) => !x.desync && !x.err) && same(l1, "f") !== null, l1);
    for (const P of [pages[0], pages[2]]) P.close();
  }

  /* ======================= PvPvE: a rival's link drops mid-vote and comes back (the seat is held) ======================= */
  if (want("rejoin")) {
    section = "PvPvE, 3 clients, rejoin mid-vote";
    const pages = await room(3, "", "pvpve");
    check("every client answers its own opening pick", await picks(pages));
    await wonRoom(pages, "bullet");
    const r0 = pages.map(look);
    check("all three clients see the same doors of the one shared run", same(r0, "doors") && r0[0].doors.length >= 2, r0);
    await script(pages, STAND([[0, 0], [1, 1]]), "two votes");
    await sleep(1000);
    const r05 = pages.map(look);
    check("P1 A, P2 B, P3 not voting: 1-1 of 3, every client waits", r05.every((x) => x.roomN === r0[0].roomN), r05);
    setLink("P1", "P3", { down: true });
    await sleep(10000);
    setLink("P1", "P3", { down: false });
    const f0 = Math.max(...pages.map((P) => rs(P, "RS.f")));
    await until(() => pages.every((P) => settled(P) > f0 + 30), 60000, "back in step");
    const r1 = pages.map(look);
    check("after a 10-second break P3 is back in the same pending vote (seat held, nothing taken meanwhile)", r1.every((x) => x.roomN === r0[0].roomN && x.drop === "in,in,in" && !x.desync), r1);
    await script(pages, STAND([[2, 1]]), "P3 votes");
    await until(() => pages.every((P) => P.ev("(g.roomN | 0) !== " + r0[0].roomN + " && g.trans <= 0")), 30000, "door taken");
    await sleep(800);
    const r2 = pages.map(look);
    check("P3 votes B: the 2-1 majority's door is taken once, on all three clients", r2.every((x) => x.came === r0[0].doors[1] && x.roomN === r0[0].roomN + 1), { doors: r0[0].doors, r2 });
    check("all three clients in step, nobody dropped", r2.every((x) => !x.desync && !x.err && x.drop === "in,in,in"), r2);
    for (const P of pages) P.close();
  }

  const fails = checks.filter((x) => !x).length;
  console.log("\n" + (fails ? fails + " of " + checks.length + " checks failed" : "all " + checks.length + " checks passed"));
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
