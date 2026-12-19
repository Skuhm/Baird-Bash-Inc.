// Audit 2 · the four isolated regression cases (BBI-Audit-2-Remediation.md, "Four cases to add to integrated regression").
// Each case pulls the named functions out of index.html (tests/src-extract.cjs) and runs that exact code in a Node VM with
// synthetic state, the way the audit reproduced them. Rendering, sound and the network are stubbed; what is checked is the
// function's own decision: who wins, who gets credit, who pays and who is healed, whose ticket moves.
// These establish what the functions do with these inputs. Real peers still have to confirm entry conditions in Testing 1.
// Usage: node tests/audit2-cases.cjs [index.html]
"use strict";
const vm = require("vm"), path = require("path");
const { extract, load } = require("./src-extract.cjs");
const src = load(process.argv[2] || path.join(__dirname, "..", "index.html"));
const fails = [];
const check = (name, ok, info) => { console.log((ok ? "PASS " : "FAIL ") + name + (info !== undefined ? " " + JSON.stringify(info) : "")); if (!ok) fails.push(name); };
const fn = (...names) => names.map((n) => extract(src, n)).join("\n");
const pzRules = (() => { const a = src.indexOf("const PossessionRules = (() => {"), b = src.indexOf("\n})();", a); return src.slice(a, b + 6); })();
const run = (code, ctx) => { vm.createContext(ctx); vm.runInContext(code, ctx); return ctx; };

/* ---------- case 1 · Possession timer, 04.27: the time goal ends once when the campaign finishes early ---------- */
{
  const ev = [];
  const ctx = run(pzRules + "\n" + fn("pzEnd") + "\nthis.PZ = PossessionRules; this.pzEnd = pzEnd;", {
    STEP: 1 / 60, RS: { n: 2 }, ev, mwEv: (f, t, s) => ev.push({ f, t, s }), pzSwap: () => { throw Error("no swap expected"); },
    g: null,
  });
  const z = ctx.PZ.start(2, { goal: "time", htGoal: 150 }); z.ht = [60, 40]; z.won = -1; z.hero = 1;
  ctx.g = { pz: z, p: { dead: false, down: false }, mode: "win", ui: null, trans: 0, areasDone: ["drum"], bossWon: ["drum"] };
  ctx.pzEnd(10);
  ctx.pzEnd(11);
  check("04.27 run won early: the time goal settles by hero time (seat 0, 60 s against 40 s)", z.won === 0, { won: z.won });
  check("04.27 exactly one win event, on the first step after the run ended", ev.filter((e) => e.t === "w").length === 1 && ev[0].f === 10 && ev[0].s === 0, ev);
  check("04.27 the worlds freeze only after the result exists", ctx.g.mwFz === true);
  const z2 = ctx.PZ.start(2, { goal: "time", htGoal: 150 }); z2.ht = [50, 50]; z2.won = -1; z2.hero = 1;
  ctx.g = { pz: z2, p: { dead: false, down: false }, mode: "lose", ui: null, trans: 0, areasDone: [], bossWon: [] };
  ev.length = 0; ctx.pzEnd(20);
  check("04.27 tie policy: a tie at the end goes to the hero of that moment (seat 1)", z2.won === 1 && ev.length === 1, { won: z2.won, ev });
  const z3 = ctx.PZ.start(3, { goal: "time", htGoal: 150 }); z3.ht = [10, 20, 30]; z3.won = -1;
  ctx.g = { pz: z3, p: { dead: false, down: false }, mode: "play", ui: null, trans: 0, areasDone: [], bossWon: [] };
  ev.length = 0; ctx.pzEnd(30);
  check("04.27 while the run goes on, nobody wins below the goal", z3.won === -1 && !ev.length && ctx.g.mwFz === false);
}

/* ---------- case 2 · Boss credit, 04.26 / 07.97: route completion is not a kill ---------- */
{
  const ev = [];
  const ctx = run(pzRules + "\n" + fn("stopSettle", "pzEnd", "wkBossDepth") + "\nthis.PZ = PossessionRules; this.stopSettle = stopSettle; this.pzEnd = pzEnd; this.wkBossDepth = wkBossDepth;", {
    STEP: 1 / 60, RS: { n: 2 }, ev, mwEv: (f, t, s) => ev.push({ f, t, s }), pzSwap: () => {}, mapSettle: () => {}, mysTick: () => {}, secMiles: () => {}, g: null,
    curStop: () => ctx.g.route.stops[ctx.g.route.at],
  });
  const stops = [{ t: "boss", z: "crucible" }, { t: "boss", z: "drum" }, { t: "boss", z: "bullet" }];
  const z = ctx.PZ.start(2, { zt: 1 }); z.won = -1;
  ctx.g = { pz: z, p: { dead: false, down: false }, mode: "play", ui: null, trans: 0, areasDone: [], bossWon: [], route: { at: 0, done: [], log: [], stops } };
  ctx.stopSettle(false);
  ctx.pzEnd(1);
  check("04.26 a failed boss stop moves the route on (areasDone) but is not a defeat (bossWon)", ctx.g.areasDone.join() === "crucible" && ctx.g.bossWon.length === 0, { areasDone: ctx.g.areasDone, bossWon: ctx.g.bossWon });
  check("04.26 the route log keeps the loss", ctx.g.route.log[0].won === false);
  check("04.26 no win event from a failed boss", z.won === -1 && !ev.length, { won: z.won, ev });
  check("07.97 the next boss pays at depth 0 after a failed one", ctx.wkBossDepth() === 0);
  ctx.g.route.at = 1; ctx.stopSettle();
  check("04.26 a skipped settlement (no result) gives no boss credit", ctx.g.bossWon.length === 0 && ctx.g.areasDone.length === 2);
  ctx.g.route.at = 2; ctx.stopSettle(true);
  const again = ctx.stopSettle(true);
  check("04.26 a genuine win counts once; settling the same stop again is refused", ctx.g.bossWon.join() === "bullet" && again === false, ctx.g.bossWon);
  check("07.97 the next boss pays at depth 1 (one real defeat), while the danger counts 3 bosses behind", ctx.wkBossDepth() === 1 && ctx.g.areasDone.length === 3);
  ctx.pzEnd(2);
  check("04.26 the hero wins once the confirmed defeat meets the goal", z.won === z.hero && ev.filter((e) => e.t === "w").length === 1, { won: z.won, ev });
  const z2 = ctx.PZ.start(2, { zt: 3 }); z2.won = -1; z2.ht = [5, 9];
  ctx.g = { pz: z2, p: { dead: false, down: false }, mode: "win", ui: null, trans: 0, areasDone: ["a", "b"], bossWon: ["a", "final"] };
  ev.length = 0; ctx.pzEnd(3);
  check("04.26 a won run with fewer confirmed bosses than the goal ends by hero time, not by run victory", z2.won === 1 && ev.length === 1, { won: z2.won });
}

/* ---------- case 3 · Heart Root and every recovery item across team boundaries (03.09) ---------- */
{
  const sounds = [];
  const ctx = run(fn("healMates", "healBook", "healCost", "buyHeal", "priceMul") + "\nthis.buyHeal = buyHeal; this.healCost = healCost;", {
    TUNE: { priceMul: 5 }, sfx: (k) => sounds.push(k), renderShop: () => {}, g: null,
    HEALS: [
      { id: "snack", cost: 6, f: 0.25 }, { id: "tonic", cost: 12, f: 0.6 }, { id: "mend", cost: 18, f: 1 },
      { id: "root", cost: 20, up: 15 }, { id: "die", cost: 7, die: true },
    ],
    withP: (pl, f) => { const w = ctx.g.p; ctx.g.p = pl; try { return f(); } finally { ctx.g.p = w; } },
    heal: (n) => { const p = ctx.g.p; p.hp = Math.min(p.maxHp, p.hp + n); },
  });
  const P = (seat, team, hp, home) => ({ seat, team, hp, maxHp: 100, dead: false, mwH: home === undefined ? 0 : home });
  // the audit's input: two opposing entries in g.ps at 90/100, the buyer with 100 gold, multiplier 5
  let A = P(0, 0, 90), B = P(1, 1, 90);
  ctx.g = { ui: "shop", ps: [A, B], p: A, gold: 100, healBuys: {} };
  const ok = ctx.buyHeal(3);
  check("Heart Root: the buyer pays 100, gains +15 max HP and heals 15", ok && ctx.g.gold === 0 && A.maxHp === 115 && A.hp === 105, { gold: ctx.g.gold, A: [A.hp, A.maxHp] });
  check("Heart Root: the rival in the same shop is untouched", B.maxHp === 100 && B.hp === 90, { B: [B.hp, B.maxHp] });
  // a healthy buyer with only a wounded rival
  A = P(0, 0, 100); B = P(1, 1, 40);
  ctx.g = { ui: "shop", ps: [A, B], p: A, gold: 500, healBuys: {} };
  const tried = [0, 1, 2].map((j) => ctx.buyHeal(j));
  check("a healthy buyer cannot buy heals just because a rival is wounded; no gold moves", tried.every((x) => !x) && ctx.g.gold === 500 && B.hp === 40, { tried, gold: ctx.g.gold, B: B.hp });
  // every healing item, buyer wounded, rival wounded
  for (const [j, f] of [[0, 0.25], [1, 0.6], [2, 1]]) {
    A = P(0, 0, 10); B = P(1, 1, 10);
    ctx.g = { ui: "shop", ps: [A, B], p: A, gold: 500, healBuys: {} };
    ctx.buyHeal(j);
    check("heal item " + j + " heals the buyer only, not the rival", A.hp === Math.min(100, 10 + Math.ceil(100 * f)) && B.hp === 10, { A: A.hp, B: B.hp });
  }
  // allies keep the party heal (co-op unchanged); a visitor of another team is not an ally
  A = P(0, 0, 50); const C = P(1, 0, 50), V = P(2, 1, 50, 1);
  ctx.g = { ui: "shop", ps: [A, C, V], p: A, gold: 500, healBuys: {} };
  ctx.buyHeal(1);
  check("an ally in the same run shares the heal, as before (co-op behaviour kept)", A.hp === 100 && C.hp === 100 && V.hp === 50, { A: A.hp, C: C.hp, V: V.hp });
  // the price ladder: a rival's purchases never raise the buyer's price
  A = P(0, 0, 10); B = P(1, 1, 10);
  ctx.g = { ui: "shop", ps: [A, B], p: B, gold: 500, healBuys: {} };
  ctx.buyHeal(0); ctx.buyHeal(0);
  ctx.g.p = A;
  check("a rival's two snacks leave the buyer's snack at its base price", ctx.healCost({ id: "snack", cost: 6 }) === 30 && ctx.healCost({ id: "snack", cost: 6 }, B) === 60, { mine: ctx.healCost({ id: "snack", cost: 6 }), theirs: ctx.healCost({ id: "snack", cost: 6 }, B) });
  // solo keeps the old flat ladder
  A = P(0, undefined, 10); A.team = undefined;
  ctx.g = { ui: "shop", ps: [A], p: A, gold: 500, healBuys: {} };
  ctx.buyHeal(0);
  check("solo: the ladder is the old one (snack x1.5 after one buy)", ctx.g.healBuys.snack === 1 && ctx.healCost({ id: "snack", cost: 6 }) === 45);
}

/* ---------- case 4 · Visitor ticket, 02.28: a partner's ticket stays its owner's ---------- */
{
  const code = fn("mwSend", "mwGiveBack", "mwOwedIn", "mwCmd", "mwArrive", "rbHero") + "\nthis.mwCmd = mwCmd; this.mwArrive = mwArrive;";
  const mk = () => {
    const ev = [];
    const ctx = {
      MW: { ws: [], pend: [], ev, f0: 100 }, RS: { wid: 0, n: 3, mw: { inv: 1 }, dropF: [Infinity, Infinity, Infinity], gs: [null, null, null] },
      MW_TK: ["visitor", "bounty", "overtime", "eviction"], hasO: Object.prototype.hasOwnProperty,
      mwTk: (i) => ({ name: ["Visitor Pass", "Bounty Notice", "Overtime Contract", "Eviction Order"][i], targets: ["rivals", "mark", "rivals", "invaders"][i], exit: i === 2 ? "locked" : "free", mobs: i === 1 || i === 3 }),
      mwJ: (o) => JSON.parse(JSON.stringify(o)),
      mwBlob: (pl) => ({ bag: pl.mwBag.slice(), gold: 0, seat: pl.seat, home: pl.mwH, team: pl.team }),
      mwUnder: () => false, mwOpen: () => true, mwUnslot: (pl) => { ctx.g.ps = ctx.g.ps.filter((q) => q !== pl); },
      mwEv: (f, t, s, w, k) => ev.push({ f, t, s, w, k }), banner: () => {}, mwCol: (s) => ({ n: "P" + (s + 1) }),
      mwRes: (W) => ctx.g.ps.filter((q) => q.mwH === W && !q.dead && !q.mwOut),
      mwSpawn: (b) => { const pl = { seat: b.seat, team: b.team, mwH: b.home, mwBag: b.bag.slice(), dead: false }; ctx.g.ps.push(pl); return pl; },
      mwPut: (pl, b) => { pl.mwBag = b.bag.slice(); pl.mwOut = false; pl.down = false; },
      g: null,
    };
    return run(code, ctx);
  };
  const seat = (s, team, home, bag) => ({ seat: s, team, mwH: home, mwBag: bag, dead: false, down: false, mwOut: false, nx: {} });
  // three seats: 0 and 1 share home run 0 (team 0); seat 2 is a rival in run 1. Seat 0 holds one Visitor Pass, seat 1 none
  let c = mk();
  const s0 = seat(0, 0, 0, [1, 0, 0, 0]), s1 = seat(1, 0, 0, [0, 0, 0, 0]);
  c.MW.ws = [{ i: 0, team: 0, fin: false, res: [0, 1] }, { i: 1, team: 1, fin: false, res: [2] }];
  c.g = { p: s0, ps: [s0, s1], mode: "play", ui: null, trans: 0, mwFinal: false, bolts: [], ad: null };
  c.mwCmd(0, ["L", 0, 1]);   // Audit 2 after Task 17: the owner lends the pass explicitly
  c.mwCmd(1, ["V", 1, 0]);
  const e = c.MW.pend[0];
  check("02.28 the partner sets out on the owner's pass: the payload carries no ticket", !!e && e.b.bag[0] === 0 && e.own === 0, e && { bag: e.b.bag, own: e.own });
  check("02.28 the owner's pass is reserved (count 0), not moved into the traveller's bag", s0.mwBag[0] === 0 && s1.mwBag[0] === 0);
  // the refusal branch: the rival run is full (no free slot) and turns the visitor away
  const pend = c.MW.pend.slice();
  const d = mk();
  const r2 = seat(2, 1, 1, [0, 0, 0, 0]);
  d.RS.wid = 1; d.RS.gs = [{}, {}, {}]; d.MW.pend = pend; d.MW.ws = c.MW.ws;
  d.g = { p: r2, ps: [r2], mode: "play", ui: null, trans: 0, mwFz: false, mwFinal: false };
  d.mwArrive(101);
  const bounce = d.MW.pend.find((x) => x.k === "b");
  check("02.28 a full destination turns the visit away and names the ticket's owner on the way back", !!bounce && bounce.own === 0 && bounce.tk === 0 && d.g.ps.length === 1, bounce && { own: bounce.own, tk: bounce.tk });
  c.MW.pend = d.MW.pend; c.RS.wid = 0;
  c.mwArrive(102);
  const back1 = c.g.ps.find((q) => q.seat === 1);
  check("02.28 back home: the pass is the owner's again, and the traveller still has none", s0.mwBag[0] === 1 && back1 && back1.mwBag[0] === 0, { owner: s0.mwBag, traveller: back1 && back1.mwBag });
  // the accepted branch: the pass is spent from the owner once, and never from the traveller's own bag
  c = mk();
  const a0 = seat(0, 0, 0, [1, 0, 0, 0]), a1 = seat(1, 0, 0, [0, 0, 0, 0]);
  c.MW.ws = [{ i: 0, team: 0, fin: false, res: [0, 1] }, { i: 1, team: 1, fin: false, res: [2] }];
  c.g = { p: a0, ps: [a0, a1], mode: "play", ui: null, trans: 0, mwFinal: false, bolts: [], ad: null };
  c.mwCmd(0, ["L", 0, 1]);
  c.mwCmd(1, ["V", 1, 0]);
  const d2 = mk(), q2 = seat(2, 1, 1, [0, 0, 0, 0]);
  d2.RS.wid = 1; d2.RS.gs = [null, {}, {}]; d2.MW.pend = c.MW.pend.slice(); d2.MW.ws = c.MW.ws;
  d2.g = { p: q2, ps: [q2], mode: "play", ui: null, trans: 0, mwFz: false, mwFinal: false };
  d2.mwArrive(101);
  const vis = d2.g.ps.find((q) => q.seat === 1);
  check("02.28 accepted entry: the visitor arrives with an empty bag and the owner's pass is spent once", !!vis && vis.mwBag[0] === 0 && a0.mwBag[0] === 0 && !d2.MW.pend.some((x) => x.k === "b"), vis && vis.mwBag);
  // the traveller drops on the way: the reserved pass is released back to its owner
  c = mk();
  const b0 = seat(0, 0, 0, [1, 0, 0, 0]), b1 = seat(1, 0, 0, [0, 0, 0, 0]);
  c.MW.ws = [{ i: 0, team: 0, fin: false, res: [0, 1] }, { i: 1, team: 1, fin: false, res: [2] }];
  c.g = { p: b0, ps: [b0, b1], mode: "play", ui: null, trans: 0, mwFinal: false, bolts: [], ad: null };
  c.mwCmd(0, ["L", 0, 1]);
  c.mwCmd(1, ["V", 1, 0]);
  const d3 = mk(), q3 = seat(2, 1, 1, [0, 0, 0, 0]);
  d3.RS.wid = 1; d3.RS.dropF = [Infinity, 50, Infinity]; d3.MW.pend = c.MW.pend.slice(); d3.MW.ws = c.MW.ws;
  d3.g = { p: q3, ps: [q3], mode: "play", ui: null, trans: 0, mwFz: false, mwFinal: false };
  d3.mwArrive(101);
  c.MW.pend = d3.MW.pend; c.mwArrive(102);
  check("02.28 a traveller who drops on the way releases the reserved pass to its owner", b0.mwBag[0] === 1, b0.mwBag);
  // unauthorized use is refused before departure: nobody holds a pass, or the owner is away
  c = mk();
  const u0 = seat(0, 0, 0, [0, 0, 0, 0]), u1 = seat(1, 0, 0, [0, 0, 0, 0]);
  c.MW.ws = [{ i: 0, team: 0, fin: false, res: [0, 1] }, { i: 1, team: 1, fin: false, res: [2] }];
  c.g = { p: u0, ps: [u0, u1], mode: "play", ui: null, trans: 0, mwFinal: false, bolts: [], ad: null };
  c.mwCmd(1, ["V", 1, 0]);
  check("02.28 no pass anywhere: refused before departure, nothing sent", c.MW.pend.length === 0 && u1.nx.msg === "You have no Visitor Pass.", u1.nx.msg);
  u0.mwBag[0] = 1; u0.mwOut = "away";
  c.mwCmd(1, ["V", 1, 0]);
  check("02.28 the owner is away (their bag travels with them): refused, owner keeps the pass", c.MW.pend.length === 0 && u0.mwBag[0] === 1);
  // the owner was away when the turned-away visitor came home: the pass waits, then joins their bag on their return
  c = mk();
  const w0 = seat(0, 0, 0, [0, 0, 0, 0]); w0.mwOut = "away";
  const w1 = seat(1, 0, 0, [0, 0, 0, 0]);
  c.g = { p: w1, ps: [w0, w1], mode: "play", ui: null, trans: 0, mwFinal: false, mwFz: false };
  c.MW.pend = [{ f: 101, from: 1, to: 0, seat: 1, k: "b", tk: 0, tg: -1, own: 0, b: { bag: [0, 0, 0, 0], seat: 1, home: 0, team: 0 } }];
  c.mwArrive(102);
  check("02.31 owner away at refusal: the pass is held for them, not given to the traveller", c.g.mwOwed && c.g.mwOwed.length === 1 && w1.mwBag[0] === 0, c.g.mwOwed);
  c.MW.pend = [{ f: 102, from: 1, to: 0, seat: 0, k: "h", tk: -1, tg: -1, b: { bag: [0, 0, 0, 0], seat: 0, home: 0, team: 0 } }];
  c.g.ps = c.g.ps.filter((q) => q !== w0);
  c.mwArrive(103);
  const home0 = c.g.ps.find((q) => q.seat === 0);
  check("02.31 the owner comes home and finds the held pass in their bag", home0 && home0.mwBag[0] === 1 && !c.g.mwOwed.length, home0 && home0.mwBag);
}

console.log(fails.length ? "\n" + fails.length + " FAILED: " + fails.join(" | ") : "\nall Audit 2 isolated cases pass");
process.exit(fails.length ? 1 : 0);
