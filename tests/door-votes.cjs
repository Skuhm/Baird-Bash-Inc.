// Shared door votes in the real game (BBI-Claude-Tasks.md Task 8, BBI-World-Map-Plan.md "Shared choices"). One copy of index.html in
// jsdom runs a co-op or PvPvE run by itself (tests/lab-kit.cjs): the test plays every seat, standing heroes in doors and feeding
// their presses step by step, so nothing goes online. Rollback is real: a press held back and delivered late rewinds the game.
//   Votes on room doors, Crawl doors and hub gates; two, three and four players; the three cases the map plan names; the two open
//   cases (their stand-in result is reported); a voter who never votes; a disconnect mid-vote; a late press that would have
//   taken the other door; one transition each time; builds, gold and picks untouched by a vote; a co-op run on the map;
//   PvPvE (rivals vote, the knocked out do not); independent runs (no votes, each owner walks their own doors).
// Usage: NODE_PATH=<node_modules with jsdom, three@0.128> node tests/door-votes.cjs   (ONLY=two,three,... runs some parts)
"use strict";
const { lab, AID } = require("./lab-kit.cjs");
const ONLY = (process.env.ONLY || "").split(",").filter(Boolean);
const want = (k) => !ONLY.length || ONLY.indexOf(k) >= 0;
const checks = [];
let section = "";
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "ok   " : "FAIL ") + "[" + section + "] " + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 900))); };
const notes = [];

const VT = `window.__V = (() => {
  const L = window.__L, RS = window.__RS, V = {};
  V.kill = () => L.at(0, () => { for (const e of g.enemies) if (!e.dead && !(e.spawnT > 0)) kill(e); });
  V.clear = () => { for (let k = 0; k < 16; k++) { L.reach(V.kill()); L.step(30); if (L.read(0, () => g.roomDone)) return true; } return false; };
  V.pick = () => {
    for (let r = 0; r < 40; r++) {
      const todo = L.read(0, () => { const out = []; for (const q of g.ps) { const s = L.seat(q); if (!(s >= 0) || q.mwOut || q.dead) continue;
        if (q === g.p) { if (g.ui === 'pick' && g.choices && g.choices.length) out.push([s, ['k', 0, g.pickSer | 0]]); else if (g.ui === 'shop') out.push([s, ['x', 0, 0]]); }
        else if (q.nx && q.nx.gpick) out.push([s, ['k', 0, q.nx.gpick.n | 0]]); } return out; });
      if (!todo.length) return true;
      for (const [s, c] of todo) L.cmd(s, c);
      L.step(12); L.settle();
    }
    return false;
  };
  /* into a fresh room of zone z (crawl: the Crawl's first room, three doors after it), won, picks answered, doors open */
  V.room = (z) => {
    L.clearUi();
    L.reach(L.at(0, () => { for (const q of g.ps) if (!q.mwOut && !q.dead) { q.maxHp = q.hp = 5000; q.down = false; } }));
    L.reach(L.at(0, () => { g.ui = null; if (z === 'crawl') startCrawl(4); else { g.areaPlan = [0, 1, 2]; g.areaLen = 3; g.areaStep = 0; enterArea(z, 0); } g.countT = 0; }));
    L.step(40);
    if (!V.clear()) return 'not won';
    L.until(() => L.read(0, () => g.ui === 'pick' || g.ps.some(q => q.nx && q.nx.gpick && !q.mwOut) || !!g.rdoors), 600);
    V.pick();
    if (!L.until(() => L.read(0, () => !!(g.rdoors && g.rdoors.length) && !g.ui), 600)) return 'no doors';
    V.away(); L.step(6);
    return '';
  };
  /* every live hero to the middle of the room, off every pad (and away from the gates) */
  V.away = () => L.reach(L.at(0, () => { g.ps.forEach((q, i) => { if (q.dead) return; q.x = (i - 1.5) * 0.7; q.z = g.scene === 'hub' ? 1.5 : 0; q.vx = q.vz = 0; }); }));
  /* hero s stands in room door i (-1: back to the middle) */
  V.stand = (s, i) => L.at(0, () => { const q = L.hero(s); if (!q) return; if (i < 0 || !g.rdoors) { q.x = 0; q.z = 0; return; } const d = g.rdoors[i]; q.x = d.x; q.z = d.z; q.vx = q.vz = 0; });
  /* hero s stands in hub gate i */
  V.gate = (s, i) => L.at(0, () => { const q = L.hero(s), d = g.doors[i]; if (!q || !d) return; q.x = d.x; q.z = -D - 1; q.vx = q.vz = 0; });
  V.votes = (list) => { let f = 0; for (const [s, i] of list) f = V.stand(s, i); L.reach(f); };
  V.gates = (list) => { let f = 0; for (const [s, i] of list) f = V.gate(s, i); L.reach(f); };
  /* what a door is, and what the room the run is in now came through */
  V.sig = (d) => d.kind === 'stop' ? 'stop' + d.stop : d.kind === 'room' ? 'd' + d.design + ':' + (d.reward || '') : d.kind + ':' + (d.reward || '');
  V.st = () => L.read(0, () => ({
    scene: g.scene, area: g.area || '', step: g.areaStep | 0, cstep: g.step | 0, roomN: g.roomN | 0, trans: g.trans > 0, mode: g.mode,
    came: g.scene === 'area' ? 'd' + (g.areaPlan || [])[g.areaStep | 0] + ':' + (g.reward || '') : g.scene === 'room' ? g.kind + ':' + (g.reward || '') : '',
    doors: (g.rdoors || []).map(V.sig), gates: g.scene === 'hub' ? (g.doors || []).map(V.sig) : [],
    at: g.route ? g.route.at : null, done: g.route ? g.route.done.length : null, cur: g.route && g.route.cm ? g.route.cm.run.cur : null,
    vote: g.vote && g.vote.s ? { door: g.vote.s.door, take: g.vote.s.take, why: g.vote.s.why, open: g.vote.s.open, n: g.vote.n, ready: g.vote.s.ready } : null,
    bar: voteText(), ps: g.ps.filter(q => !q.dead).length }));
  /* each hero's own things: gold, build, charms, picks waiting */
  V.own = () => L.read(0, () => { const o = {}; for (const q of g.ps) { const s = L.seat(q); if (!(s >= 0) || q.dead) continue;
    const B = q.B && q.B !== g.curB ? q.B : { insp: g.insp, bl: g.bl, charms: g.charms, fams: g.fams };
    o[s] = [walletOf(q), B.insp || '', Object.keys(B.bl || {}).sort().join(','), (B.charms || []).filter(Boolean).join(','), Math.round(q.maxHp)]; } return o; });
  /* run n steps feeding every seat but p; returns what this page predicted meanwhile */
  V.hold = (p, n, look) => { const seen = []; for (let i = 0; i < n; i++) { for (let q = 1; q < RS.n; q++) if (q !== p) while (RS.known[q] < RS.known[0] + 1) RS.T.feed(q, L.ctl[q] || null, L.q[q].splice(0, 4)); RS.T.frame(L.t += 1000 / 60); if (look) seen.push(look()); } return seen; };
  return V;
})(); 'ok'`;

async function start(m, n, o) {
  const T = await lab(m, n, o);
  T.ev(VT);
  return T;
}
/* a vote and its outcome: stand the heroes, then watch until a door is taken */
function vote(T, list, gate) {
  const { L, J } = T;
  const before = J("__V.st()"), own0 = J("__V.own()");
  L(gate ? `__V.gates(${JSON.stringify(list)})` : `__V.votes(${JSON.stringify(list)})`);
  L("L.step(12)");
  const early = J("__V.st()");
  L("L.until(() => L.read(0, () => g.trans > 0) || L.read(0, () => (g.roomN | 0) !== " + before.roomN + "), 900)");
  L("L.until(() => L.read(0, () => g.trans <= 0), 120), L.step(4)");
  const after = J("__V.st()"), own1 = J("__V.own()");
  return { before, early, after, own0, own1 };
}
const once = (r) => r.after.roomN === r.before.roomN + 1;
const ownSame = (r) => JSON.stringify(r.own0) === JSON.stringify(r.own1);

(async () => {
  /* ======================= two players: host A, guest B ======================= */
  if (want("two")) {
    section = "2 players";
    const T = await start("coop", 2);
    const { J, L } = T;
    check("into a won room with its doors open", J("__V.room('bullet')") === "", J("__V.st()"));
    let s = J("__V.st()");
    check("the room offers two or more doors", s.doors.length >= 2, s);
    const r = vote(T, [[0, 0], [1, 1]]);
    check("the vote holds a moment before the door is taken (no snap decision)", !r.early.trans && r.early.roomN === r.before.roomN && r.early.vote && r.early.vote.door === 1, r.early);
    check("the bar says where the party is going and why", /GOING TO .*TIE: GUESTS WIN/.test(r.early.bar), r.early.bar);
    check("host A, guest B: the guest's door is taken (ties favor guests)", r.after.came === r.before.doors[1], { before: r.before.doors, came: r.after.came });
    check("one transition: one room further, once", once(r) && r.after.step === r.before.step + 1, r);
    check("gold, builds and charms are each player's own and untouched by the vote", ownSame(r), r);
    /* one hero in a door, the other not: the others wait, then go on the votes cast */
    check("into the next won room", J("__V.room('bullet')") === "");
    const w0 = J("__V.st()");
    L("__V.votes([[0, 0]]), L.step(150)");
    const w1 = J("__V.st()");
    check("the host alone in a door: the run waits for the friend, and the bar says so", w1.roomN === w0.roomN && !w1.trans && /1 to vote/.test(w1.bar), w1);
    L("__V.votes([[1, 0]]), L.step(60)");
    const w2 = J("__V.st()");
    check("the friend joins the same door: it is taken once", w2.roomN === w0.roomN + 1 && w2.came === w0.doors[0], { w0, w2 });
    check("into another won room", J("__V.room('bullet')") === "");
    const t0 = J("__V.st()");
    L("__V.votes([[1, 1]]), L.step(" + Math.round(7.5 * 60) + ")");
    const t05 = J("__V.st()");
    check("the bar counts down while the friend waits", t05.roomN === t0.roomN && /VOTE · .* 1 · 1 to vote · [1-9]s/.test(t05.bar), t05.bar);
    L("L.step(80), L.until(() => L.read(0, () => g.trans <= 0), 120)");
    const t1 = J("__V.st()");
    check("the friend alone in a door: after the wait the run goes on their vote", t1.roomN === t0.roomN + 1 && t1.came === t0.doors[1], { t0, t1 });
    /* late input: the friend steps off the shared door, but the host's game only learns it late, after it had taken the door */
    check("into a fourth won room", J("__V.room('trials')") === "");
    const l0 = J("__V.st()");
    L("__V.votes([[0, 0], [1, 0]]), L.step(8)");
    const walk = J(`L.read(0, () => { const q = L.hero(1), d0 = g.rdoors[0], d1 = g.rdoors[1], dx = d1.x - d0.x, dz = d1.z - d0.z, m = Math.hypot(dx, dz), sp = TUNE.pSpeed * withP(q, speedMul) / 60; return { mx: dx / m, mz: dz / m, n: Math.max(4, Math.round(m / sp) - 3) }; })`);
    const rolls0 = J("RS.rolls | 0");
    const seen = J(`(() => { const seen = __V.hold(1, 40, () => [g.roomN | 0, g.trans > 0 || !!g.doorTaken]); return seen; })()`);
    const predicted = seen.some((x) => x[1] || x[0] === l0.roomN + 1);
    J(`(() => { const n = ${walk.n}; for (let i = 0; i < n + 34; i++) RS.T.feed(1, i < n ? { mx: ${walk.mx}, mz: ${walk.mz}, mag: 1 } : null, []); return 1; })()`);
    L("L.step(4), L.until(() => L.read(0, () => (g.roomN | 0) !== " + l0.roomN + " && g.trans <= 0), 900), L.step(4)");
    const l1 = J("__V.st()");
    check("without the friend's late presses this game took the shared door (the predicted step)", predicted, { seen: seen.slice(-5), l0: l0.roomN });
    check("the late presses rewind the game", (J("RS.rolls | 0")) > rolls0);
    check("late input: the friend's real move wins (tie on the friend's door), and the door is taken once", l1.came === l0.doors[1] && l1.roomN === l0.roomN + 1 && l1.step === l0.step + 1, { l0, l1 });
    T.P.close && T.P.close();
  }

  /* ======================= three players ======================= */
  if (want("three")) {
    section = "3 players";
    const T = await start("coop", 3);
    const { J, L } = T;
    check("into a won room with its doors open", J("__V.room('bullet')") === "");
    let r = vote(T, [[0, 0], [1, 0], [2, 1]]);
    check("host A, guest A, guest B: A wins by majority", r.after.came === r.before.doors[0] && r.early.vote && r.early.vote.why === "majority", { r });
    check("one transition, and everyone's own things untouched", once(r) && ownSame(r), r);
    check("into a won room", J("__V.room('bullet')") === "");
    r = vote(T, [[0, 1], [1, 0], [2, 0]]);
    check("host B, guests A and A: the guests' majority wins", r.after.came === r.before.doors[0], r);
    check("into a won room", J("__V.room('trials')") === "");
    const m0 = J("__V.st()");
    L("__V.votes([[0, 1], [2, 1]]), L.step(60)");
    const m1 = J("__V.st()");
    check("two of three in a door is a majority: no wait for the third", m1.roomN === m0.roomN + 1 && m1.came === m0.doors[1], { m0, m1 });
    /* the open case: three doors, a three-way split (a tie among guests with equal support) */
    check("into a won Crawl room (three doors)", J("__V.room('crawl')") === "");
    const c0 = J("__V.st()");
    check("the Crawl room offers three doors", c0.doors.length === 3, c0);
    L("__V.votes([[0, 0], [1, 1], [2, 2]]), L.step(150)");
    const o1 = J("__V.st()");
    check("OPEN CASE host A, guest B, guest C (a tie among guests with equal support): no door is taken, the bar asks someone to switch", o1.roomN === c0.roomN && !o1.trans && o1.vote && o1.vote.why === "guestTie" && /NO MAJORITY .* SOMEONE NEEDS TO SWITCH DOORS/.test(o1.bar), o1);
    notes.push("3 players 1-1-1 (host A, guest B, guest C): why=guestTie, no door taken; bar: " + o1.bar);
    L("__V.votes([[2, 1]]), L.step(60)");
    const o2 = J("__V.st()");
    check("guest C switches to B: B has a majority and is taken, once", o2.roomN === c0.roomN + 1 && o2.came === c0.doors[1], { c0, o2 });
    /* a disconnect mid-vote: the friend who has not voted leaves; the rest are not kept waiting */
    check("into a won room", J("__V.room('bullet')") === "");
    const d0 = J("__V.st()");
    L("__V.votes([[0, 0], [2, 1]]), L.step(90)");
    const d1 = J("__V.st()");
    check("host A, guest C, guest B not voting: 1-1 of 3, the run waits", d1.roomN === d0.roomN && /1 to vote/.test(d1.bar), d1);
    L("RS.dropQ.push(1), L.step(70)");
    const d2 = J("__V.st()");
    check("guest B disconnects: two voters left, 1-1, the guest's door is taken once", d2.ps === 2 && d2.roomN === d0.roomN + 1 && d2.came === d0.doors[1], { d0, d2 });
    check("the game is still in step", J("RS.on && !RS.err && !RS.desync"));
    T.P.close && T.P.close();
  }

  /* ======================= four players ======================= */
  if (want("four")) {
    section = "4 players";
    const T = await start("coop", 4);
    const { J, L } = T;
    check("into a won room with its doors open", J("__V.room('bullet')") === "");
    let r = vote(T, [[0, 0], [1, 0], [2, 1], [3, 1]]);
    check("host A, guest A, guests B and B (2-2): B wins on guest support", r.after.came === r.before.doors[1] && r.early.vote && r.early.vote.why === "guests", r);
    check("one transition, and everyone's own things untouched", once(r) && ownSame(r), r);
    check("into a won room", J("__V.room('trials')") === "");
    r = vote(T, [[0, 1], [1, 0], [2, 0], [3, 0]]);
    check("three guests against the host (3-1): the majority wins", r.after.came === r.before.doors[0], r);
    check("into a won Crawl room (three doors)", J("__V.room('crawl')") === "");
    let c0 = J("__V.st()");
    L("__V.votes([[0, 0], [1, 0], [2, 1], [3, 2]]), L.step(150)");
    let o1 = J("__V.st()");
    check("OPEN CASE 2-1-1 (host A, guest A, guest B, guest C), a split with no majority: no door is taken, the bar asks someone to switch", o1.roomN === c0.roomN && o1.vote && o1.vote.why === "noMajority" && /SOMEONE NEEDS TO SWITCH DOORS/.test(o1.bar), o1);
    notes.push("4 players 2-1-1 (host+guest A, guest B, guest C): why=noMajority, no door taken; bar: " + o1.bar);
    L("__V.votes([[3, 0]]), L.step(60)");
    let o2 = J("__V.st()");
    check("guest C joins A (3-1): A is taken, once", o2.roomN === c0.roomN + 1 && o2.came === c0.doors[0], { c0, o2 });
    check("into a won Crawl room", J("__V.room('crawl')") === "");
    c0 = J("__V.st()");
    L("__V.votes([[0, 2], [1, 0], [2, 0], [3, 1]]), L.step(150)");
    o1 = J("__V.st()");
    check("OPEN CASE 2-1-1 with the host in the minority (host C, guests A, A, B): no door, not the host's either", o1.roomN === c0.roomN && o1.vote && o1.vote.why === "noMajority" && o1.vote.door === -1, o1);
    notes.push("4 players 2-1-1 with the host alone (host C, guests A A B): why=noMajority, no door taken");
    L("__V.votes([[0, 0]]), L.step(60)");
    o2 = J("__V.st()");
    check("the host switches to A (3-1): A is taken, once", o2.roomN === c0.roomN + 1 && o2.came === c0.doors[0], { c0, o2 });
    /* a downed friend does not vote */
    check("into a won room", J("__V.room('bullet')") === "");
    L("L.reach(L.at(0, () => { const q = L.hero(3); q.down = true; q.hp = 0; }))");
    r = vote(T, [[0, 0], [1, 1], [2, 0]]);
    check("a downed friend does not vote: 2-1 among the three standing", r.after.came === r.before.doors[0] && r.early.vote && r.early.vote.n === 3, r);
    T.P.close && T.P.close();
  }

  /* ======================= the map, hub gates ======================= */
  if (want("map")) {
    section = "Co-op on the map";
    const T = await start("coop", 2, { map: 0 });
    const { J, L } = T;
    L("L.clearUi(), L.step(10)");
    const h0 = J("__V.st()");
    const cm = J("L.read(0, () => ({ map: !!(g.route && g.route.cm), first: g.route ? g.route.first.length : 0, bracket: g.route && g.route.cm ? g.route.cm.map.bracket.stretches : 0 }))");
    check("a co-op run walks the branching map when the host plays on it", cm.map && h0.scene === "hub" && h0.at === -1, { cm, h0 });
    check("the opening hub has a gate per stop on offer", h0.gates.length === cm.first && h0.gates.length >= 2, h0);
    const r = vote(T, [[0, 0], [1, h0.gates.length - 1]], true);
    const want1 = Number(h0.gates[h0.gates.length - 1].slice(4));
    check("host at one gate, friend at another: the friend's stop is entered (ties favor guests)", r.after.at === want1, { at: r.after.at, gates: h0.gates });
    check("the map's run stands at that stop, entered once", r.after.cur !== null && J("L.read(0, () => CampaignMap.nodeOfStop(g.route, g.route.at) === g.route.cm.run.cur)") && r.after.done === 0, r.after);
    check("gold and builds untouched by the vote", ownSame(r), r);
    /* both players' screens are one shared game: the guest's map is the host's */
    check("the map comes from the shared run's id, so every phone builds the same one", J("L.read(0, () => g.route.cm.map.id === CampaignMap.forGame({ runId: 'n' + RS.sid, wins: 0 }).cm.map.id)"));
    T.P.close && T.P.close();
  }

  /* ======================= PvPvE and independent runs ======================= */
  if (want("pvp")) {
    section = "PvPvE";
    const T = await start("pvpve", 3, { inv: 0 });
    const { J, L } = T;
    check("into a won room of the shared run", J("__V.room('bullet')") === "", J("__V.st()"));
    let r = vote(T, [[0, 0], [1, 1], [2, 1]]);
    check("three rivals share the run: a 2-1 majority picks the door", r.after.came === r.before.doors[1] && r.early.vote && r.early.vote.n === 3, r);
    check("into a won room", J("__V.room('bullet')") === "");
    L("L.reach(L.at(0, () => { const q = L.hero(2); q.mwOut = 'dead'; q.down = true; q.hp = 0; }))");
    r = vote(T, [[0, 0], [1, 1]]);
    check("a rival who is out does not vote: host A, guest B, the guest's door", r.after.came === r.before.doors[1] && r.early.vote && r.early.vote.n === 2, r);
    T.P.close && T.P.close();
    section = "Duel (independent runs)";
    const U = await start("duel", 2, { inv: 0 });
    check("into a won room of P1's own run", U.J("__V.room('bullet')") === "");
    const u0 = U.J("__V.st()");
    U.L("L.reach(L.at(0, () => { const q = L.hero(0), d = g.rdoors[0]; q.x = d.x; q.z = d.z; })), L.step(60)");
    const u1 = U.J("__V.st()");
    check("an independent run has no vote: its owner walks straight through their own door", u1.roomN === u0.roomN + 1 && !u0.vote && u1.came === u0.doors[0], { u0, u1 });
    U.P.close && U.P.close();
    section = "Campaign PvP on the map";
    const M = await start("duel", 2, { inv: 0, map: 0 });
    const mm = M.J("MW.ws.map(W => L.read(W.i, () => g.route && g.route.cm ? g.route.cm.map.id : ''))");
    check("a Duel on the map: each run walks its own map (independent routes)", mm.length === 2 && mm.every(Boolean) && mm[0] !== mm[1], mm);
    M.P.close && M.P.close();
    const Q = await start("pvpve", 3, { inv: 0, map: 0 });
    const qq = Q.J("({ n: MW.ws.length, map: L.read(0, () => !!(g.route && g.route.cm)), gates: L.read(0, () => (g.doors || []).length) })");
    check("PvPvE on the map: one shared run on one map, its opening gates ready for a vote", qq.n === 1 && qq.map && qq.gates >= 2, qq);
    Q.L("L.clearUi(), L.step(10)");
    const g0 = Q.J("__V.st()");
    const rq = vote(Q, [[0, 0], [1, g0.gates.length - 1], [2, g0.gates.length - 1]], true);
    check("three rivals at the gates: the 2-1 majority's stop is entered", rq.after.at === Number(g0.gates[g0.gates.length - 1].slice(4)), { g0, at: rq.after.at });
    Q.P.close && Q.P.close();
  }

  const fails = checks.filter((x) => !x).length;
  if (notes.length) { console.log("\nOpen cases (no rule invented: no door until someone switches):"); for (const n of notes) console.log("  " + n); }
  console.log("\n" + (fails ? fails + " of " + checks.length + " checks failed" : "all " + checks.length + " checks passed"));
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
