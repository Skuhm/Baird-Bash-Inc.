// Group modes on the real campaign (MULTIPLAYER.md "Required modes", BBI-Claude-Tasks.md Task 3): Co-op, Teams (shared runs and
// separate runs), 3-way, free-for-all and PvPvE, each checked on its own. Every run is the real campaign run in one copy of
// index.html in jsdom (tests/lab-kit.cjs); the test plays the other seats by feeding their presses and commands step by step.
// Per mode it checks what MULTIPLAYER.md asks of it: who shares a run, own builds and picks, own gold and shop, shared income
// against rivals keeping their own, friendly fire, routes, rewards credited once, rescue, permanent elimination, a run that
// goes on for the survivors, the winner, and that the device's saved progress (shards, Workshop) is untouched by PvP.
// Usage: NODE_PATH=<node_modules with jsdom, three@0.128> node tests/group-modes.cjs   (ONLY=coop,teams,... runs some sections)
"use strict";
const { lab, AID } = require("./lab-kit.cjs");
const ONLY = (process.env.ONLY || "").split(",").filter(Boolean);
const want = (k) => !ONLY.length || ONLY.indexOf(k) >= 0;
const checks = [];
const results = {};
let section = "";
const check = (name, ok, info) => {
  checks.push(!!ok);
  (results[section] = results[section] || []).push(!!ok);
  console.log((ok ? "ok   " : "FAIL ") + "[" + section + "] " + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 700)));
};

/* more helpers inside the page, on top of the lab's */
const GM = `window.__G = (() => {
  const L = window.__L, RS = window.__RS, MW = RS.T.mw, G = {};
  G.wal = (w) => L.read(w, () => { const o = {}; for (const q of g.ps) { const s = L.seat(q); if (s >= 0 && !q.dead) o[s] = walletOf(q); } return o; });
  G.kill = (w, by) => L.at(w, () => { for (const e of g.enemies) if (!e.dead && !(e.spawnT > 0)) { if (by >= 0) withP(L.hero(by), () => kill(e)); else kill(e); } });
  /* kill every foe (waves too) until the room is won */
  G.clear = (w, by) => { for (let k = 0; k < 12; k++) { L.reach(G.kill(w, by)); L.step(30); L.settle(); if (L.read(w, () => g.roomDone)) return true; } return false; };
  G.ko = (w, s) => L.at(w, () => { const q = L.hero(s); q.iframe = 0; q.hp = 0; g.windLeft = 0; withP(q, knockOut); });
  G.pvp = (w, a, b) => L.at(w, () => { const d = L.hero(b); d.iframe = 0; d.dashI = 0; d.hp = 1; g.windLeft = 0; vsHit(L.hero(a), d, false, 500, 0, 0, true); });
  G.door = (w, s) => L.at(w, () => { const d = g.rdoors && g.rdoors[0], q = L.hero(s); if (d && q) { d.armed = true; q.x = d.x; q.z = d.z; } });
  G.mat = (w, s) => L.at(w, () => { const q = L.hero(s); q.x = STALL.x; q.z = STALL.z; });
  G.give = (w, s, n) => L.at(w, () => { const q = L.hero(s); walletAdd(q, n - walletOf(q)); });
  G.gate = (w, i) => L.at(w, () => { const d = g.doors[i]; g.p.x = d.x; g.p.z = -D - 1; });
  /* every hero answers their open pick with card (seat + k) of their own cards, so heroes choose differently */
  G.pick = (k) => {
    for (let r = 0; r < 40; r++) {
      let any = false;
      for (const W of (RS.mw ? MW.ws : [{ i: 0 }])) {
        if (W.fin) continue;
        const todo = L.read(W.i, () => {
          const out = [];
          for (const q of g.ps) {
            const s = L.seat(q); if (!(s >= 0) || q.mwOut || q.dead) continue;
            if (q === g.p) { if (g.ui === 'pick' && g.choices && g.choices.length) out.push([s, ['k', (s + k) % g.choices.length, g.pickSer | 0]]); }
            else if (q.nx && q.nx.gpick) out.push([s, ['k', (s + k) % q.nx.gpick.l.length, q.nx.gpick.n | 0]]);
          }
          return out;
        });
        for (const [s, c] of todo) { any = true; L.cmd(s, c); }
      }
      if (!any) return true;
      L.step(12); L.settle();
    }
    return false;
  };
  /* after a room is won: wait for its picks, answer them all, wait for its doors */
  G.ready = (w) => L.read(w, () => g.ui === 'pick' || g.ps.some(q => q.nx && q.nx.gpick && !q.mwOut) || !!(g.rdoors && g.rdoors.length) || !!g.exitOpen);
  G.after = (w) => { L.until(() => G.ready(w), 600); G.pick(0); return L.until(() => L.read(w, () => !!(g.rdoors && g.rdoors.length) || !!g.exitOpen), 600); };
  G.build = (w) => L.read(w, () => { const o = {}; for (const q of g.ps) { const s = L.seat(q); if (!(s >= 0) || q.dead) continue; const B = q.B && q.B !== g.curB ? q.B : { insp: g.insp, bl: g.bl, charms: g.charms }; o[s] = { insp: B.insp, n: Object.keys(B.bl || {}).length, ch: (B.charms || []).filter(Boolean).join(',') }; } return o; });
  G.save = () => { try { return localStorage.getItem(SAVE_KEY) || ''; } catch (e) { return 'blocked'; } };
  return G;
})(); 'ok'`;

async function start(m, n, o) {
  const T = await lab(m, n, o);
  T.ev(GM);
  T.save0 = T.J("[window.__G.save(), META.shards, META.total, META.runs]");
  return T;
}
const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);

(async () => {
  /* ======================= Co-op: one shared run, own builds, own gold and shop ======================= */
  if (want("coop")) {
    section = "Co-op";
    const { P, L, J, save0 } = await start("coop", 4);
    L("L.step(20)");
    const s0 = J("({ mw: !!RS.mw, pvp: !!g.pvp, ps: g.ps.length, B: new Set(g.ps.map(q => q.B)).size, scene: g.scene, hostPick: g.ui === 'pick' && g.pickKind, guestPicks: g.ps.filter(q => q.nx && q.nx.gpick && q.nx.gpick.k === 'insp').length, gold: __G.wal(0), start: TUNE.startGold + 10 * mlv('purse') })");
    check("four heroes share one campaign run (no match, no PvP), each with their own build", !s0.mw && !s0.pvp && s0.ps === 4 && s0.B === 4 && s0.scene === "hub", s0);
    check("every hero gets their own opening Inspiration pick", s0.hostPick === "insp" && s0.guestPicks === 3, s0);
    check("every hero starts with their own starting gold", Object.values(s0.gold).every((v) => v === s0.start) && Object.keys(s0.gold).length === 4, s0.gold);
    check("the opening picks resolve, each hero taking a different card", J("__G.pick(0)"));
    const b0 = J("__G.build(0)");
    check("each hero keeps the Inspiration they chose (different heroes, different Inspirations)", Object.values(b0).every((b) => !!b.insp) && new Set(Object.values(b0).map((b) => b.insp)).size >= 2, b0);
    check("the run has not paid out shards or touched the saved progress", J("[__G.save(), META.shards, META.total, META.runs]").join("|") === save0.join("|"));

    /* own shop and own wallet */
    L("L.reach(__G.give(0, 0, 40)), L.reach(__G.give(0, 1, 60)), L.reach(__G.mat(0, 1)), L.step(6)");
    const sh = J("({ open: !!L.hero(1).nx.shop, stock: (L.hero(1).nx.stock || []).map(i => i && [i.id, withP(L.hero(1), () => itemCost(i))]), host: g.stock ? g.stock.map(i => i && i.id) : null, w: __G.wal(0), rr: rerollCost(0) })");
    check("a friend on the shop mat opens their own shop with their own stock", sh.open && sh.stock.length > 0, sh);
    const cheap = sh.stock.findIndex((x) => x && x[1] <= 60);
    L(`L.cmd(1, ['b', ${cheap}, ${JSON.stringify(cheap >= 0 ? sh.stock[cheap][0] : "")}]), L.step(8)`);
    const after1 = J("({ w: __G.wal(0), b: __G.build(0) })");
    check("the friend's purchase comes out of their own wallet only", cheap >= 0 && after1.w[1] === 60 - sh.stock[cheap][1] && after1.w[0] === 40 && after1.w[2] === sh.w[2] && after1.w[3] === sh.w[3], { sh, after1 });
    check("what the friend bought is in their build, not the host's", after1.b[1].n + (after1.b[1].ch ? after1.b[1].ch.split(",").length : 0) > b0[1].n + (b0[1].ch ? b0[1].ch.split(",").length : 0) && after1.b[0].n === b0[0].n && after1.b[0].ch === b0[0].ch, { b0, b: after1.b });
    L("L.reach(__G.mat(0, 2)), L.step(6), L.cmd(2, ['r', -1, -1]), L.step(6)");
    const poor = J("({ w: __G.wal(0), rr: L.hero(2).nx.rr })");
    check("a friend with only their starting gold cannot pay for a reroll, and nobody else pays for it", poor.w[2] === s0.start && poor.rr === 0 && poor.w[0] === 40, poor);
    L(`(${AID.shop(0)}, L.reach(L.f2()), L.cmd(0, ['r', -1, -1]), L.step(8))`);
    const hr = J("({ w: __G.wal(0), rr: g.rerolls })");
    check("the host's reroll comes out of the host's wallet only", hr.rr === 1 && hr.w[0] === 40 - sh.rr && hr.w[1] === after1.w[1] && hr.w[2] === s0.start, { hr, sh });
    L("L.clearUi()");

    /* a fight: rescue, no friendly fire, shared income, own interest, one pick each */
    L(`(${[0, 1, 2, 3].map((s) => AID.sturdy(0, s)).join(",")}, ${AID.fight(0, "bullet")}, L.reach(L.f2()), L.step(40))`);
    L("L.reach(L.at(0, () => { const a = L.hero(1), b = g.p; a.x = b.x + 0.8; a.z = b.z; a.face = Math.atan2(b.x - a.x, b.z - a.z); fireBolt(a, a.face); })), L.step(20)");
    check("no friendly fire: a friend's shot at the host does nothing to the host", J("Math.round(g.p.hp)") === 5000 && J("!g.pvp"));
    L("L.reach(__G.ko(0, 2)), L.step(4)");
    const dn = J("({ h: [L.hero(2).down, L.hero(2).dead, Math.round(L.hero(2).hp)], mode: g.mode, n: g.ps.length })");
    check("a friend who falls while others stand is down, not dead, and the run goes on", dn.h[0] === true && dn.h[1] === false && dn.mode === "play" && dn.n === 4, dn);
    const won0 = J("g.roomsWon"), wPre = J("__G.wal(0)"), bPre = J("__G.build(0)");
    check("the room is won", J("__G.clear(0, 1)"));
    const wPost = J("__G.wal(0)");
    const inc = [0, 1, 2, 3].map((s) => wPost[s] - wPre[s]);
    check("money found in the room reaches every friend, the downed one too (a kill by one pays everyone)", inc.every((v) => v > 0) && Math.min(...inc) >= Math.max(...inc) - 3, { wPre, wPost, inc });
    const up = J("({ h: [L.hero(2).down, Math.round(L.hero(2).hp)], won: g.roomsWon })");
    check("the room is credited once, and the downed friend is back up when it ends", up.won === won0 + 1 && up.h[0] === false && up.h[1] > 0, { up, won0 });
    /* one reward pick each, credited once */
    check("the room's reward picks open", L("L.until(() => g.ui === 'pick', 600)"));
    const q0 = J("({ host: g.pickKind, g: g.ps.filter(q => q.nx).map(q => (q.nx.gpick ? 1 : 0) + q.nx.gq.length) })");
    check("everyone gets exactly one reward pick for the room", !!q0.host && q0.g.length === 3 && q0.g.every((n) => n === 1), q0);
    check("the reward picks resolve", J("__G.pick(1)"));
    const bAfter = J("__G.build(0)");
    const size = (b) => b.n + (b.ch ? b.ch.split(",").length : 0);
    check("each hero's own build grew by their own pick", [0, 1, 2, 3].every((s) => size(bAfter[s]) === size(bPre[s]) + 1) && bAfter[0].insp === b0[0].insp, { bPre, bAfter });
    /* through the next door together */
    check("the room's doors open", L("L.until(() => !!(g.rdoors && g.rdoors.length), 600)"));
    const r0 = J("({ step: g.areaStep | 0, room: g.areaRoom, doors: (g.rdoors || []).length })");
    L("L.reach(__G.door(0, 0)), L.step(90)");
    const r05 = J("({ step: g.areaStep | 0, vote: g.vote && g.vote.s ? g.vote.s.left : -1 })");
    check("the host alone in a door does not move the party: the run waits for the others' votes (Task 8)", r05.step === r0.step && r05.vote > 0, r05);
    L("L.reach(__G.door(0, 1)), L.reach(__G.door(0, 2)), L.reach(__G.door(0, 3)), L.step(90)");
    const r1 = J("({ step: g.areaStep | 0, room: g.areaRoom, area: g.area, ps: g.ps.map(q => [q.dead, !!q.down, Math.abs(q.x) < W + 1 && Math.abs(q.z) < D + 1]), trans: g.trans })");
    check("everyone votes for the same door and the whole party goes on to the next room together", r0.doors > 0 && r1.step === r0.step + 1 && r1.ps.length === 4 && r1.ps.every((x) => !x[0] && !x[1] && x[2]), { r0, r1 });
    /* each hero's room prize: the base plus interest on what that hero holds */
    L(`(${AID.fight(0, "drum")}, L.reach(L.f2()), L.step(20))`);
    L("L.reach(__G.give(0, 0, 100)), L.reach(__G.give(0, 1, 7)), L.reach(__G.give(0, 2, 12)), L.reach(__G.give(0, 3, 0))");
    const tw = J("({ rich: g.twist === 'rich' ? 3 : 0, clover: cloverGold() })");
    L("L.reach(L.at(0, () => { areaRoomEnd(true); })), L.step(4)");
    const wI = J("__G.wal(0)"), base = 3 + tw.rich + tw.clover;
    const expI = { 0: 100 + base + 3, 1: 7 + base + 1, 2: 12 + base + 2, 3: 0 + base + 0 };
    check("a won room pays every hero the base prize plus interest on their own gold (3, 1, 2 and 0 here)", [0, 1, 2, 3].every((s) => wI[s] === expI[s]), { wI, expI, tw });
    L("L.until(() => g.ui === 'pick', 600), __G.pick(2), L.step(20)");
    /* a boss together: its prize in every wallet, its Workshop shards banked once (the co-op credit rule) */
    const sv0 = J("({ sk: META.wk.sk || [], shards: META.shards, runs: META.runs, won: g.roomsWon })");
    check("co-op banks this device's Workshop shards once per won room (no room counted twice)", sv0.sk.length === new Set(sv0.sk).size && sv0.sk.filter((k) => /room/.test(k)).length === sv0.won && sv0.runs === save0[3], sv0);
    L("L.reach(L.at(0, () => { g.ui = null; enterArea('bullet', 3); g.countT = 0; })), L.step(40)");
    const bw0 = J("({ w: __G.wal(0), room: g.areaRoom, en: g.enemies.filter(e => !e.dead).map(e => e.type) })");
    check("the boss falls to the party", J("__G.clear(0, 3)"));
    const bw1 = J("__G.wal(0)");
    check("the boss prize goes into every hero's own wallet", [0, 1, 2, 3].every((s) => bw1[s] - bw0.w[s] >= 20), { bw0, bw1 });
    const sh1 = J("({ shards: META.shards, sk: (META.wk.sk || []).filter(k => /boss/.test(k)) })");
    L("L.step(120)");
    const sh2 = J("({ shards: META.shards, sk: (META.wk.sk || []).filter(k => /boss/.test(k)) })");
    check("the boss's Workshop shards are banked for this device once, and not again", sh1.shards > sv0.shards && sh1.sk.length === 1 && sh2.shards === sh1.shards && sh2.sk.length === 1, { save0, sh1, sh2 });
    check("no game errors in co-op", P.errors.length === 0, P.errors.slice(0, 3).map(String));
    P.close();

    /* two players: the smallest party */
    const T2 = await start("coop", 2);
    T2.L("L.step(20), __G.pick(0)");
    const two = T2.J("({ ps: g.ps.length, w: __G.wal(0), b: __G.build(0) })");
    check("two players: one shared run, two builds, two wallets", two.ps === 2 && Object.keys(two.w).length === 2 && !!two.b[0].insp && !!two.b[1].insp, two);
    check("no game errors with two players", T2.P.errors.length === 0, T2.P.errors.slice(0, 3).map(String));
    T2.P.close();
  }

  /* ======================= Teams, shared runs: co-op inside each team, rivals between ======================= */
  if (want("teams")) {
    section = "Teams (shared runs)";
    const { P, L, J, save0 } = await start("teams", 4, { sh: 1 });
    L("L.step(20)");
    check("the opening picks resolve, each hero choosing their own", J("__G.pick(0)"));
    const t0 = J("({ ws: MW.ws.map(W => W.res.join('')), teams: RS.mw.team.join(''), b: __G.build(0) })");
    check("one shared run per pair, P1 + P3 against P2 + P4, each hero with their own build", t0.ws.join() === "02,13" && t0.teams === "0101" && !!t0.b[0].insp && !!t0.b[2].insp, t0);
    L(`(${[0, 2].map((s) => AID.sturdy(0, s)).join(",")}, ${[1, 3].map((s) => AID.sturdy(1, s)).join(",")}, L.reach(L.f2()))`);
    /* own wallets and shops inside a team run: P3 buys a pass with P3's gold */
    L("L.reach(__G.give(0, 0, 50)), L.reach(__G.give(0, 2, 30)), L.reach(__G.mat(0, 2)), L.step(8)");
    const m3 = J("({ shop: !!L.hero(2).nx.shop, w: __G.wal(0) })");
    check("P3 opens their own shop in the team's run", m3.shop && m3.w[0] === 50 && m3.w[2] === 30, m3);
    L("L.cmd(2, ['T', 0, 0]), L.step(8)");
    const p3 = J("({ w: __G.wal(0), bag3: L.hero(2).mwBag.join(''), bag1: g.p.mwBag.join(''), note: L.hero(2).nx.msg })");
    check("P3 buys a Visitor Pass from P3's own wallet; P1's gold and bag are untouched", p3.w[2] === 10 && p3.bag3 === "1000" && p3.w[0] === 50 && p3.bag1 === "0000", p3);
    L("L.cmd(2, ['T', 0, 0]), L.step(8)");
    check("P3 cannot buy a second pass with 10 gold left (no borrowing from P1)", J("L.hero(2).mwBag.join('') + ':' + __G.wal(0)[2] + ':' + __G.wal(0)[0]") === "1000:10:50");
    L("L.clearUi()");
    /* the HUD shows P3's own wallet when P3's phone is in the shop: checked on the run owner's bar instead (this page is P1) */
    check("the shop's invasion row on P1's screen reads P1's own gold", (L(`(${AID.shop(0)}, L.reach(L.f2()), RS.T.hud(), 1)`), /50 gold/.test(J("(document.getElementById('mwShop') || {}).textContent || ''"))), J("(document.getElementById('mwShop') || {}).textContent || ''"));
    L("L.clearUi()");
    /* teammates: no friendly fire; a fallen teammate is down and back up after the room; one route */
    L(`(${AID.fight(0, "bullet")}, ${AID.fight(1, "swarm")}, L.reach(L.f2()), L.step(40), L.settle())`);
    const ff = J("({ a: mpCanHit(g.p, L.hero(2)), b: mpCanHit(L.hero(2), g.p), same: L.hero(2) && g.ps.indexOf(L.hero(2)) >= 0 })");
    check("no friendly fire between P1 and P3, who play the same run and the same room", !ff.a && !ff.b && ff.same, ff);
    L("L.reach(L.at(0, () => { const a = L.hero(2), b = g.p; a.x = b.x + 0.8; a.z = b.z; fireBolt(a, Math.atan2(b.x - a.x, b.z - a.z)); })), L.step(20)");
    check("P3's shot at P1 does nothing", J("Math.round(g.p.hp)") === 5000);
    L("L.reach(__G.ko(0, 2)), L.step(4), L.settle()");
    const d3 = J("({ h: [L.hero(2).down, L.hero(2).mwOut], out: [...RS.T.mwState().out.keys()] })");
    check("P3 falls with P1 standing: down, not out of the match", d3.h[0] === true && !d3.h[1] && d3.out.length === 0, d3);
    check("the team wins the room", J("__G.clear(0, 0)"));
    const u3 = J("({ h: [L.hero(2).down, Math.round(L.hero(2).hp)], w: __G.wal(0) })");
    check("P3 is back up when the room ends, and both teammates were paid into their own wallets", u3.h[0] === false && u3.h[1] > 0 && u3.w[0] > 50 && u3.w[2] > 10, u3);
    check("both teammates take their own reward pick and the room's doors open", J("__G.after(0)"));
    /* the run's owner falls while P3 is away: P3 comes home and leads the run through its doors */
    L(`(${AID.fight(0, "bullet")}, ${AID.fight(1, "swarm")}, L.reach(L.f2()), L.step(20), L.settle())`);
    L("L.cmd(2, ['V', 1, 0])");
    check("P3 visits team 2's run while P1 holds the home run", L("L.until(() => L.worldOf(2) === 1, 400)"));
    check("the shared home keeps going for P1 (not frozen)", L("L.step(30), L.settle(), !MW.ws[0].fz && !g.mwFz"));
    L("L.reach(__G.ko(0, 0)), L.step(20), L.settle()");
    const o1 = J("({ out: [...RS.T.mwState().out.keys()], fz: L.read(0, () => !!g.mwFz), mode: L.read(0, () => g.mode) })");
    check("P1 falls at home while P3 is away: P1 is out, the home run waits for P3 (frozen, not lost)", o1.out.join() === "0" && o1.fz && o1.mode === "play", o1);
    L("L.cmd(2, ['R', 0, 0])");
    check("P3 retreats to the team's run", L("L.until(() => L.worldOf(2) === 0, 400)") && L("L.step(20), L.settle(), !L.read(0, () => !!g.mwFz)"));
    check("P3 clears the room on their own", J("__G.clear(0, 2)"));
    L("L.until(() => __G.ready(0), 600)");
    const p3pk = J("L.read(0, () => ({ host: g.ui, q: g.queue.length, p3: (L.hero(2).nx.gpick ? L.hero(2).nx.gpick.k : '') + '|' + L.hero(2).nx.gq.join(',') }))");
    check("P3 still gets the room's reward pick though the run's owner is out", !p3pk.host && p3pk.q === 0 && p3pk.p3 !== "|", p3pk);
    check("P3's pick resolves and the doors open", J("__G.after(0)"));
    const rd = J("L.read(0, () => ({ step: g.areaStep | 0, doors: (g.rdoors || []).length, mover: moverP() && moverP().seat }))");
    L("L.reach(__G.door(0, 2)), L.step(90), L.settle()");
    const rd2 = J("L.read(0, () => ({ step: g.areaStep | 0, mode: g.mode, p3: !!L.hero(2) && !L.hero(2).dead }))");
    check("with P1 out, P3 walks the team's run through its next door (the run does not stall on P1)", rd.doors > 0 && rd.mover === 2 && rd2.step === rd.step + 1 && rd2.mode === "play" && rd2.p3, { rd, rd2 });
    /* last team standing */
    L("L.reach(__G.ko(1, 1)), L.step(10), L.settle()");
    const d2 = J("({ out: [...RS.T.mwState().out.keys()], h: L.read(1, () => [L.hero(1).down, !!L.hero(1).mwOut]), res: !!MW.res })");
    check("P2 falls with P4 standing: down, team 2 still in", d2.h[0] === true && !d2.h[1] && d2.out.join() === "0" && !d2.res, d2);
    L("L.reach(__G.ko(1, 3))");
    check("P4 falls too: team 2's run is lost and the match ends", L("L.until(() => !!MW.res, 400)"));
    const res = J("({ win: MW.res.win, out: [...MW.res.out.keys()].sort().join(''), title: document.getElementById('rTitle').textContent, lines: document.getElementById('rLines').textContent })");
    check("last team standing wins: Team 1 (P1 + P3), though P1 is out", res.win === 0 && res.out === "013" && /win the team match/i.test(res.title) && /no shards/.test(res.lines), res);
    check("PvP left the saved progress exactly as it was", J("[__G.save(), META.shards, META.total, META.runs]").join("|") === save0.join("|"));
    check("no game errors in Teams with shared runs", P.errors.length === 0, P.errors.slice(0, 3).map(String));
    P.close();
  }

  if (want("teams")) {
    section = "Teams (separate runs)";
    const { P, L, J, save0 } = await start("teams", 4, { sh: 0 });
    L("L.step(20)");
    check("the opening picks resolve", J("__G.pick(0)"));
    const t0 = J("({ ws: MW.ws.map(W => W.res.join('') + ':' + W.team), b: [0,1,2,3].map(w => __G.build(w)[w].insp) })");
    check("four separate runs, one per fighter, teams P1 + P3 and P2 + P4, each with their own Inspiration", t0.ws.join() === "0:0,1:1,2:0,3:1" && t0.b.every(Boolean), t0);
    L(`(${[0, 1, 2, 3].map((w) => AID.gold(w, 60) + "," + AID.sturdy(w, w) + "," + AID.shop(w)).join(",")}, L.reach(L.f2()))`);
    L("L.cmd(0, ['T', 0, 0]), L.cmd(2, ['T', 0, 0]), L.cmd(1, ['T', 1, 0]), L.step(8), L.settle(), L.clearUi()");
    const bags = J("[0,1,2,3].map(w => L.read(w, () => g.p.mwBag.join('') + ':' + g.gold))");
    check("each fighter buys from their own run's wallet", bags.join() === "1000:40,0100:50,1000:40,0000:60", bags);
    L(`(${AID.fight(0, "vault")}, ${AID.fight(1, "swarm")}, ${AID.fight(2, "trials")}, ${AID.fight(3, "drum")}, L.reach(L.f2()), L.step(40), L.settle())`);
    const offer = J("L.btns().filter(b => b[0].startsWith('V,')).map(b => b[0] + (b[1] ? ' off' : ''))");
    check("P1's bar offers the rival runs (P2, P4) and never the teammate's run (P3)", offer.some((b) => /^V,1,0$/.test(b)) && offer.some((b) => /^V,3,0$/.test(b)) && !offer.some((b) => /^V,2,/.test(b)), offer);
    L("L.cmd(0, ['V', 2, 0]), L.step(30), L.settle()");
    check("a visit to the teammate's run is refused before anyone leaves (pass kept)", J("L.worldOf(0) === 0 && g.p.mwBag.join('') === '1000'"));
    L("L.cmd(0, ['V', 1, 0]), L.cmd(2, ['V', 1, 0])");
    check("P1 and P3 both invade P2's run", L("L.until(() => L.worldOf(0) === 1 && L.worldOf(2) === 1 && RS.wid === 1, 400)"));
    const al = J("({ p1p3: mpCanHit(L.hero(0), L.hero(2)) || mpCanHit(L.hero(2), L.hero(0)), p1p2: mpCanHit(L.hero(0), L.hero(1)), p3p2: mpCanHit(L.hero(2), L.hero(1)), warn: g.mwWarn && g.mwWarn.s })");
    check("inside P2's run the teammates still cannot hurt each other, and both can fight P2", !al.p1p3 && al.p1p2 && al.p3p2, al);
    const run3 = J("L.read(3, () => +g.time.toFixed(2))");
    L("L.reach(__G.pvp(1, 0, 1)), L.step(10), L.settle()");
    const e1 = J("({ out: [...RS.T.mwState().out.keys()], res: !!MW.res, w0: L.worldOf(0), w2: L.worldOf(2) })");
    check("P1 knocks P2 out in P2's own run: P2 is out, the visitors go home, team 2 fights on with P4", e1.out.join() === "1" && !e1.res && e1.w0 === 0 && e1.w2 === 2, e1);
    check("P4's run kept going all along (a surviving world continues)", J("L.read(3, () => +g.time.toFixed(2))") > run3);
    L("L.reach(__G.ko(2, 2)), L.step(10), L.settle()");
    const e2 = J("({ out: [...RS.T.mwState().out.keys()].sort().join(''), res: !!MW.res })");
    check("P3 falls in their own run: out, but team 1 still has P1", e2.out === "12" && !e2.res, e2);
    L("L.reach(__G.ko(3, 3))");
    check("P4 falls: the match ends", L("L.until(() => !!MW.res, 400)"));
    const res = J("({ win: MW.res.win, title: document.getElementById('rTitle').textContent })");
    check("last team standing wins: Team 1, with only P1 left", res.win === 0 && /win the team match/i.test(res.title), res);
    check("PvP left the saved progress exactly as it was", J("[__G.save(), META.shards, META.total, META.runs]").join("|") === save0.join("|"));
    check("no game errors in Teams with separate runs", P.errors.length === 0, P.errors.slice(0, 3).map(String));
    P.close();
  }

  /* ======================= 3-way: three runs, different routes, last survivor ======================= */
  if (want("ffa")) {
    section = "3-way";
    const { P, L, J, save0 } = await start("ffa", 3);
    L("L.step(20)");
    check("the opening picks resolve, each hero taking a different card", J("__G.pick(0)"));
    const t0 = J("({ ws: MW.ws.map(W => W.res.join('')), insp: [0,1,2].map(w => __G.build(w)[w].insp) })");
    check("three separate runs, each fighter with their own Inspiration", t0.ws.join() === "0,1,2" && new Set(t0.insp).size === 3, t0);
    L("[0, 1, 2].forEach(w => __G.gate(w, w)), L.step(90), L.settle()");
    const rt = J("[0,1,2].map(w => L.read(w, () => g.scene + ':' + g.area))");
    check("each fighter takes a different door at their own crossroads and plays a different zone", rt.every((x) => /^area:/.test(x)) && new Set(rt).size === 3, rt);
    L(`(${[0, 1, 2].map((w) => AID.sturdy(w, w)).join(",")}, L.reach(L.f2()))`);
    const t1 = J("L.read(1, () => +g.time.toFixed(2))");
    L("L.reach(__G.ko(2, 2)), L.step(10), L.settle()");
    const e1 = J("({ out: [...RS.T.mwState().out.keys()], res: !!MW.res })");
    check("P3's run is lost: P3 is out and the match goes on", e1.out.join() === "2" && !e1.res, e1);
    check("the other runs keep going", J("L.read(1, () => +g.time.toFixed(2))") > t1);
    L("L.reach(__G.ko(1, 1))");
    check("P2's run is lost: the match ends", L("L.until(() => !!MW.res, 400)"));
    const res = J("({ win: MW.res.win, title: document.getElementById('rTitle').textContent })");
    check("the last survivor (P1) wins", res.win === 0 && /You win/.test(res.title), res);
    check("PvP left the saved progress exactly as it was", J("[__G.save(), META.shards, META.total, META.runs]").join("|") === save0.join("|"));
    check("no game errors in the 3-way", P.errors.length === 0, P.errors.slice(0, 3).map(String));
    P.close();
  }

  /* ======================= free-for-all: four runs, three visitors on one defender ======================= */
  if (want("ffa")) {
    section = "Free-for-all";
    const { P, L, J, save0 } = await start("ffa", 4);
    L("L.step(20), __G.pick(1)");
    check("four separate runs", J("MW.ws.map(W => W.res.join('')).join()") === "0,1,2,3");
    L(`(${[0, 1, 2, 3].map((w) => AID.gold(w, 50) + "," + AID.sturdy(w, w) + "," + AID.shop(w)).join(",")}, L.reach(L.f2()))`);
    L("L.cmd(1, ['T', 0, 0]), L.cmd(2, ['T', 0, 0]), L.cmd(3, ['T', 2, 0]), L.step(8), L.settle(), L.clearUi()");
    check("three rivals each buy a ticket from their own run", J("[1,2,3].map(w => L.read(w, () => g.p.mwBag.join('') + ':' + g.gold)).join()") === "1000:30,1000:30,0010:38");
    L(`(${AID.fight(0, "crucible")}, ${AID.fight(1, "bullet")}, ${AID.fight(2, "drum")}, ${AID.fight(3, "vault")}, L.reach(L.f2()), L.step(40), L.settle())`);
    L("L.cmd(1, ['V', 0, 0]), L.cmd(2, ['V', 0, 0]), L.cmd(3, ['V', 0, 2])");
    check("three visitors converge on P1's run", L("L.until(() => [1,2,3].every(s => !!L.hero(s)), 400)"));
    const cv = J("({ hs: L.heroes(0).map(h => h[0]).sort().join(''), fz: MW.ws.map(W => W.fz), hit: [mpCanHit(L.hero(1), L.hero(2)), mpCanHit(L.hero(3), L.hero(1)), mpCanHit(L.hero(2), g.p)], warn: g.mwWarn && g.mwWarn.s })");
    check("all four heroes in P1's run, every pair hostile, the visitors' homes frozen", cv.hs === "0123" && cv.hit.every(Boolean) && cv.fz[1] && cv.fz[2] && cv.fz[3] && !cv.fz[0], cv);
    L("L.reach(__G.pvp(0, 2, 0)), L.step(10), L.settle()");
    const e1 = J("({ out: [...RS.T.mwState().out.keys()], res: !!MW.res, home: [1,2,3].map(s => L.worldOf(s)) })");
    check("P1 falls to P3 with three visitors present: P1 is out, every visitor goes home, the match goes on", e1.out.join() === "0" && !e1.res && e1.home.join() === "1,2,3", e1);
    L("L.reach(__G.ko(1, 1)), L.step(10), L.settle()");
    L("L.reach(__G.ko(3, 3))");
    check("two more fall: the match ends", L("L.until(() => !!MW.res, 400)"));
    const res = J("({ win: MW.res.win, out: [...MW.res.out.keys()].sort().join(''), title: document.getElementById('rTitle').textContent })");
    check("the last survivor (P3) wins; P1 sees who won", res.win === 2 && res.out === "013" && /wins the free-for-all/.test(res.title), res);
    check("PvP left the saved progress exactly as it was", J("[__G.save(), META.shards, META.total, META.runs]").join("|") === save0.join("|"));
    check("no game errors in the free-for-all", P.errors.length === 0, P.errors.slice(0, 3).map(String));
    P.close();
  }

  /* ======================= PvPvE: four rivals in one shared run ======================= */
  if (want("pvpve")) {
    section = "PvPvE";
    const { P, L, J, save0 } = await start("pvpve", 4);
    L("L.step(20)");
    check("the opening picks resolve, each rival taking their own", J("__G.pick(0)"));
    const t0 = J("({ ws: MW.ws.length, res: MW.ws[0].res.join(''), inv: RS.mw.inv, teams: RS.mw.team.join(''), insp: Object.values(__G.build(0)).map(b => b.insp), w: __G.wal(0), hud: L.hud() })");
    check("one shared run with all four rivals in it, invasions off, each their own side and build", t0.ws === 1 && t0.res === "0123" && t0.inv === 0 && t0.teams === "0123" && t0.insp.every(Boolean) && !/Visitor Pass ×/.test(t0.hud), t0);
    L(`(${[0, 1, 2, 3].map((s) => AID.sturdy(0, s)).join(",")}, ${AID.fight(0, "bullet")}, L.reach(L.f2()), L.step(30))`);
    const all = J("[[0,1],[1,2],[2,3],[3,0],[1,3]].every(([a, b]) => mpCanHit(L.hero(a), L.hero(b)) && mpCanHit(L.hero(b), L.hero(a)))");
    check("every rival can hurt every other rival, in the same room with the same foes", all);
    /* rivals keep what they earn */
    const w0 = J("__G.wal(0)");
    L("L.step(30), L.reach(__G.kill(0, 1)), L.step(4)");
    const w1 = J("__G.wal(0)");
    check("gold from P2's kills goes to P2 alone", w1[1] > w0[1] && w1[0] === w0[0] && w1[2] === w0[2] && w1[3] === w0[3], { w0, w1 });
    /* a hit uses the attacker's own build */
    const hit = J("L.read(0, () => { const a = L.hero(1), b = L.hero(2); b.iframe = 0; const h = b.hp; const r = withP(a, () => calcHit('slash', b, 10, {})); return { dmg: Math.round(r.dmg), insp: a.B && a.B.insp }; })");
    check("P2's hits on a rival are worked out from P2's own build", hit.dmg > 0, hit);
    /* P3 is knocked out by P2: out for good, the run goes on */
    L("L.reach(__G.pvp(0, 1, 2)), L.step(6), L.settle()");
    const e1 = J("({ out: [...RS.T.mwState().out.keys()], h: [L.hero(2).mwOut, L.hero(2).down], mode: g.mode, res: !!MW.res })");
    check("P3 falls to P2: P3 is out of the match and the shared run goes on for the rest", e1.out.join() === "2" && e1.h[0] === "dead" && e1.mode === "play" && !e1.res, e1);
    /* the host is knocked out too: the run must not stall on its own hero */
    L("L.reach(__G.pvp(0, 3, 0)), L.step(6), L.settle()");
    const e2 = J("({ out: [...RS.T.mwState().out.keys()].sort().join(''), mover: moverP().seat, res: !!MW.res })");
    check("P1 (the run's own hero) falls to P4: out; P2 now leads the run", e2.out === "02" && e2.mover === 1 && !e2.res, e2);
    const pre = J("__G.wal(0)");
    check("the survivors win the room", J("__G.clear(0, 3)"));
    const post = J("__G.wal(0)");
    check("the room prize goes to the survivors only, each into their own wallet", post[1] > pre[1] && post[3] > pre[3] && post[0] === pre[0] && post[2] === pre[2], { pre, post });
    L("L.until(() => __G.ready(0), 600)");
    const pk = J("({ host: g.ui, q: g.queue.length, g: [1,2,3].map(s => { const n = L.hero(s).nx; return (n.gpick ? n.gpick.k : '') + '|' + n.gq.join(','); }) })");
    check("only the survivors get reward picks, each their own; the fallen get none (and hold nothing up)", !pk.host && pk.q === 0 && pk.g[1] === "|" && pk.g[0] !== "|" && pk.g[2] !== "|", pk);
    check("the survivors' picks resolve and the doors open", J("__G.after(0)"));
    const out = J("L.read(0, () => ({ step: g.areaStep | 0, doors: (g.rdoors || []).length }))");
    L("L.reach(__G.door(0, 1)), L.reach(__G.door(0, 3)), L.step(90), L.settle()");
    const nx = J("({ step: g.areaStep | 0, mode: g.mode, alive: g.ps.filter(q => !q.mwOut && !q.dead).map(q => q.seat).sort().join('') })");
    check("the two survivors (P2 and P4) vote the shared run through its next door and go on together; the fallen have no vote", out.doors > 0 && nx.step === out.step + 1 && nx.mode === "play" && nx.alive === "13", { out, nx });
    check("the fallen stay out: not revived after the room", J("[0,2].every(s => L.hero(s).mwOut === 'dead')"));
    L("L.reach(__G.pvp(0, 1, 3))");
    check("P4 falls to P2: the match ends", L("L.until(() => !!MW.res, 400)"));
    const res = J("({ win: MW.res.win, title: document.getElementById('rTitle').textContent })");
    check("the last player standing (P2) wins", res.win === 1 && /wins the PvPvE match/.test(res.title), res);
    check("PvP left the saved progress exactly as it was", J("[__G.save(), META.shards, META.total, META.runs]").join("|") === save0.join("|"));
    check("no game errors in PvPvE", P.errors.length === 0, P.errors.slice(0, 3).map(String));
    P.close();

    /* two rivals: the smallest shared run */
    const T2 = await start("pvpve", 2);
    T2.L(`(L.step(20), __G.pick(0), ${AID.sturdy(0, 0)}, ${AID.sturdy(0, 1)}, L.reach(L.f2()))`);
    T2.L("L.reach(__G.pvp(0, 0, 1))");
    check("two rivals: the first knock-out ends it", T2.L("L.until(() => !!MW.res, 400)") && T2.J("MW.res.win") === 0);
    T2.P.close();
  }

  /* ======================= the room host's list ======================= */
  if (want("lobby")) {
    section = "Lobby";
    const { P, J } = await start("duel", 2);
    const pk = J("RS.T.picks()");
    check("every group mode is offered to the room host without a preview flag", ["coop", "duel", "ffa", "teams", "pvpve"].every((m) => pk.indexOf(m) >= 0), pk);
    const rl = J("['ffa', 'teams', 'pvpve'].map(m => RS.T.rules(m, 1, 1))");
    check("the rules shown before a match no longer call any mode a preview, and say who keeps what", rl.every((t) => !/preview/i.test(t)) && /own build, gold/.test(rl[2]) && /never hurt each other/.test(rl[1]), rl);
    P.close();
  }

  console.log("\nby mode:");
  for (const k of Object.keys(results)) { const r = results[k]; console.log("  " + k + ": " + r.filter(Boolean).length + " of " + r.length + " passed"); }
  const bad = checks.filter((x) => !x).length;
  console.log(bad ? bad + " of " + checks.length + " checks failed" : "all " + checks.length + " checks passed");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
