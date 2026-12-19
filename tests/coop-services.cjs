// Services, Wagers, Mystery and group votes in a shared run (BBI-Claude-Tasks-10-18.md Task 17, BBI-Planning-3-Handoff.md section 17).
// One copy of index.html in jsdom runs a rollback co-op run on the branching map by itself (tests/lab-kit.cjs): the test plays every
// seat, so nothing goes online. This page is seat 0 (the host, the run's own hero); the other seats are fed presses and commands.
//   1. The host's service screens show and answer (before Task 17 the host stood on a Break Room or R&D mat with no screen and could
//      not move): Break Room, R&D, Lounge, Lost & Found, Mystery, each click a command played in the game step.
//   2. Each friend's own service screens: the Break Room activity, Closet reservation and buyback, R&D, Lounge privileges, Lost & Found,
//      Mystery and Wagers, each on that friend's own record, wallet and build; a repeated or stale command does nothing.
//   3. Group votes under the existing rules: the secret side door joins the hub vote; Corporate Restructuring goes to a YES or NO vote in
//      the Lounge: a two-player split, a three-player majority and a guest-backed 2-2 (BBI-Planning-3-Handoff.md 17).
//   4. Shared-run profile writes settle once, for the players who were there: a secret found, a Mystery profile change, an Overtime and a co-op run on the Personnel File (Task 16).
//   5. A friend's command that reaches the game late (a replay) lands once.
//   6. Task 16's encounters in a shared run: drawn alike on every phone, the toucher's gift, per-player File settlement, the impostor, the elevator.
// Usage: NODE_PATH=<node_modules with jsdom, three@0.128> node tests/coop-services.cjs   (ONLY=host,friend,votes,profile,replay,encounters)
"use strict";
const { lab } = require("./lab-kit.cjs");
const ONLY = (process.env.ONLY || "").split(",").filter(Boolean);
const want = (k) => !ONLY.length || ONLY.indexOf(k) >= 0;
const checks = [];
let section = "";
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "ok   " : "FAIL ") + "[" + section + "] " + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 900))); };

const SV = `window.__S = (() => {
  const L = window.__L, RS = window.__RS, S = {};
  S.op = (name) => RS.svo.indexOf(name);
  S.cmd = (seat, name, arg) => L.cmd(seat, ['U', S.op(name), arg === undefined ? -1 : arg]);
  S.run = (n) => { L.step(n || 12); L.settle(); };
  /* the run stands at a stop of type t (a test shortcut: the map's run is put on that Node, then the stop loads as entered) */
  S.go = (t, nth) => {
    const i = L.read(0, () => { let k = -1, n = nth | 0; g.route.stops.forEach((s, j) => { if (s.t === t && k < 0 && n-- <= 0) k = j; }); return k; });
    if (i < 0) return -1;
    L.reach(L.at(0, () => { g.ui = null; g.rnd = g.lng = g.lf = null; const R = g.route; R.cm.run.cur = null; R.cm.run.at = R.stops[i].id; R.at = i; for (const q of g.ps) { q.maxHp = Math.max(q.maxHp, 200); q.hp = q.maxHp - 60; q.down = false; } stopLoad(i); }));
    L.step(20); L.settle();
    return i;
  };
  S.mat = (seat) => L.reach(L.at(0, () => { const q = L.hero(seat); q.x = STALL.x; q.z = STALL.z; q.vx = q.vz = 0; }));
  S.off = (seat, x, z) => L.reach(L.at(0, () => { const q = L.hero(seat); q.x = x === undefined ? -2 + seat : x; q.z = z === undefined ? 0.5 : z; q.vx = q.vz = 0; }));
  S.at = (seat, x, z) => L.at(0, () => { const q = L.hero(seat); q.x = x; q.z = z; q.vx = q.vz = 0; });
  /* a hero's own records, read from the game */
  S.rec = (seat) => L.read(0, () => { const q = L.hero(seat); return withP(q, () => ({ svc: JSON.parse(JSON.stringify(svc())), rl: JSON.parse(JSON.stringify(rl())), gold: walletOf(q), hp: Math.round(q.hp), maxHp: q.maxHp,
    bl: Object.assign({}, g.bl), charms: g.charms.slice(), mys: g.mys ? JSON.parse(JSON.stringify(g.mys)) : null, wg: q.wg ? JSON.parse(JSON.stringify(q.wg)) : null })); });
  S.sv = (seat) => L.read(0, () => { const q = L.hero(seat); const sv = q.nx && q.nx.sv; return sv ? JSON.parse(JSON.stringify({ ui: sv.ui, left: sv.left, wg: sv.wg ? sv.wg.list.map(c => c.id) : null, rnd: sv.rnd, lng: sv.lng ? { rs: !!sv.lng.rs, pend: sv.lng.pend ? sv.lng.pend.priv : null } : null, lf: sv.lf ? { tab: sv.lf.tab, pend: !!sv.lf.pend, draft: !!sv.lf.draft } : null })) : null; });
  S.ui = () => ({ sim: RS.simV.ui, local: g.ui, shown: ['pick', 'shop', 'breakroom', 'rnd', 'lounge', 'mystery', 'lostfound', 'wager'].filter(s => !document.getElementById(s).classList.contains('hidden')) });
  S.visit = () => L.read(0, () => svcVisit());
  return S;
})(); 'ok'`;

async function start(n, o) {
  const T = await lab("coop", n, Object.assign({ map: 0 }, o || {}));
  T.ev(SV);
  T.L("L.clearUi(), L.step(10)");
  return T;
}

(async () => {
  /* ======================= 1 and 2: services for the host and each friend ======================= */
  if (want("host") || want("friend")) {
    section = "Break Room";
    const T = await start(2);
    const { J, L, P } = T;
    let i = J("__S.go('break')");
    check("a co-op run on the map has a Break Room stop to test", i >= 0, i);
    const visit = J("__S.visit()");
    J("__S.mat(0)"); L("__S.run(20)");
    let u = J("__S.ui()");
    check("the host on the Break Room mat sees the Break Room screen (no more standing there with no screen)", u.sim === "break" && u.shown.indexOf("breakroom") >= 0, u);
    const acts = J("L.read(0, () => breakMenuNow().acts)");
    const h0 = J("__S.rec(0)"), g0 = J("__S.rec(1)");
    P.w.document.querySelector("#brActs button").click();   // the host taps the first activity: Take a Nap
    L("__S.run(20)");
    const h1 = J("__S.rec(0)"), g1 = J("__S.rec(1)");
    const hc = h1.svc.br && h1.svc.br[visit] ? h1.svc.br[visit].c : null;
    check("the host's tap is a command played in the game: their choice is recorded once, and the nap heals them", hc === acts[0] && h1.hp > h0.hp, { hc, acts, hp0: h0.hp, hp1: h1.hp });
    check("the friend's own record and health are untouched by the host's choice", JSON.stringify(g1.svc.br && g1.svc.br[visit] ? g1.svc.br[visit].c || null : null) === "null" && g1.hp === g0.hp, { g0: g0.hp, g1: g1.hp, br: g1.svc.br });
    P.w.document.getElementById("brLeave").click(); L("__S.run(20)");
    u = J("__S.ui()");
    check("Leave closes the host's screen (the host can walk again)", !u.sim && u.shown.length === 0, u);
    /* the friend */
    J("__S.mat(1)"); L("__S.run(20)");
    let s1 = J("__S.sv(1)");
    check("the friend on the mat gets their own Break Room screen (their own state, not the host's)", s1 && s1.ui === "break" && !J("RS.simV.ui"), s1);
    const lunch = acts.indexOf("lunch") >= 0 ? "lunch" : acts.indexOf("coffee") >= 0 ? "coffee" : "nap";
    L(`__S.cmd(1, 'breakDo', '${lunch}')`); L("__S.run(20)");
    const g2 = J("__S.rec(1)"), h2 = J("__S.rec(0)");
    const gc = g2.svc.br && g2.svc.br[visit] ? g2.svc.br[visit].c : null;
    check("the friend's own choice lands on their own record" + (lunch === "lunch" ? " (Lunch: +max HP on the friend only)" : ""), gc === lunch && (lunch !== "lunch" || (g2.maxHp > g1.maxHp && h2.maxHp === h1.maxHp)), { gc, lunch, g: [g1.maxHp, g2.maxHp], h: [h1.maxHp, h2.maxHp] });
    L(`__S.cmd(1, 'breakDo', 'nap')`); L("__S.run(20)");
    const g3 = J("__S.rec(1)");
    check("a second choice at the same Break Room does nothing (one per hero per visit)", (g3.svc.br[visit] || {}).c === lunch && g3.hp === g2.hp, { c: (g3.svc.br[visit] || {}).c, hp: [g2.hp, g3.hp] });
    L("__S.cmd(1, 'leaveBreak')"); L("__S.run(20)");
    s1 = J("__S.sv(1)");
    check("the friend's Leave closes their screen, and it stays closed while they still stand on the mat", s1.ui === null && s1.left === true, s1);
    J("__S.off(1)"); L("__S.run(10)"); J("__S.mat(1)"); L("__S.run(20)");
    s1 = J("__S.sv(1)");
    check("stepping off and back on opens it again", s1.ui === "break", s1);
    L("__S.cmd(1, 'leaveBreak')"); J("__S.off(1)"); L("__S.run(10)");

    section = "Utility Closet";
    i = J("__S.go('merchant')");
    J("L.reach(L.at(0, () => { for (const q of g.ps) walletAdd(q, 300); }))");
    J("__S.mat(1)"); L("__S.run(20)");
    const st = J("L.read(0, () => { const q = L.hero(1); return q.nx && q.nx.shop ? q.nx.stock.map(it => it && [it.t, it.id, it.b || '']) : null; })");
    check("the friend's own Closet stock is open on the mat", Array.isArray(st) && st.length > 0, st);
    const k = st ? st.findIndex((it) => it && !it[2]) : -1;
    const gr0 = J("__S.rec(1)"), hr0 = J("__S.rec(0)");
    L(`__S.cmd(1, 'reserveItem', '${k}|nope')`); L("__S.run(16)");
    check("a reservation that names the wrong item (stale) does nothing", J("__S.rec(1)").svc.rsv.length === gr0.svc.rsv.length);
    L(`__S.cmd(1, 'reserveItem', '${k}|${st[k][1]}')`); L("__S.run(16)");
    const gr1 = J("__S.rec(1)"), hr1 = J("__S.rec(0)");
    check("the friend reserves an item: it is on their own record, not the host's, and leaves their shelf", gr1.svc.rsv.length === 1 && gr1.svc.rsv[0].id === st[k][1] && hr1.svc.rsv.length === hr0.svc.rsv.length
      && !J("L.read(0, () => L.hero(1).nx.stock.some(it => it && it.id === " + JSON.stringify(st[k][1]) + " && !it.b))"), { gr1: gr1.svc.rsv, hr1: hr1.svc.rsv });
    /* buyback: the friend sells a charm, then buys it back from this visit's list */
    J("L.reach(L.at(0, () => { const q = L.hero(1); withP(q, () => { if (!g.charms.filter(Boolean).length) placeCharm(Object.keys(CH).find(id => CH[id].r === 'c' && !CH[id].syn && id !== 'beat') || Object.keys(CH)[0]); }); }))");
    const held = J("__S.rec(1)").charms;
    const slot = held.findIndex(Boolean);
    L(`L.cmd(1, ['s', ${slot}, ${JSON.stringify(held[slot])}])`); L("__S.run(16)");
    const bb = J("L.read(0, () => withP(L.hero(1), () => RunServices.buybacks(svc(), svcVisit()).map(x => x.id)))");
    const gold1 = J("__S.rec(1)").gold;
    check("the friend's sale is on their own buyback list for this visit", bb.indexOf(held[slot]) >= 0, { bb, sold: held[slot] });
    L(`__S.cmd(1, 'buyBack', '${bb.indexOf(held[slot])}|${held[slot]}')`); L("__S.run(16)");
    const gr2 = J("__S.rec(1)");
    check("the friend buys it back with their own gold", gr2.charms.indexOf(held[slot]) >= 0 && gr2.gold < gold1, { charms: gr2.charms, gold: [gold1, gr2.gold] });
    L(`__S.cmd(1, 'buyBack', '0|${held[slot]}')`); L("__S.run(16)");
    check("a second buyback of the same charm does nothing", J("__S.rec(1)").gold === gr2.gold);
    L("L.cmd(1, ['x', 0, 0])"); J("__S.off(1)"); L("__S.run(10)");

    section = "R&D";
    i = J("__S.go('rnd')");
    J("L.reach(L.at(0, () => { for (const s of [0, 1]) withP(L.hero(s), () => { const P = POWERS.filter(x => !x.req && x.fam); gainPower(P[s].id); gainPower(P[s].id); gainPower(P[s + 4].id); }); }))");
    J("__S.mat(1)"); L("__S.run(20)");
    let r1 = J("__S.sv(1)");
    const procs = J("L.read(0, () => withP(L.hero(1), () => { const v = svcVisit(); return rl().rv[v] ? rl().rv[v].procs : []; }))");
    check("the friend's R&D screen opens on their own record, with procedures drawn for their own build", r1 && r1.ui === "rnd" && procs.length > 0, { r1, procs });
    const refine = procs.indexOf("refine") >= 0 ? "refine" : procs[0];
    const gb0 = J("__S.rec(1)").bl, hb0 = J("__S.rec(0)").bl;
    L(`__S.cmd(1, 'rndProc', '${refine}')`); L("__S.cmd(1, 'rndOpt', 0)"); L("__S.run(16)");
    r1 = J("__S.sv(1)");
    check("procedure and option are commands: the friend's preview is up", r1.rnd && r1.rnd.p === refine && !!r1.rnd.pend, r1.rnd);
    L("__S.cmd(1, 'rndDo')"); L("__S.run(16)");
    const gb1 = J("__S.rec(1)").bl, hb1 = J("__S.rec(0)").bl;
    check("the friend confirms: their own build changes, the host's does not", JSON.stringify(gb1) !== JSON.stringify(gb0) && JSON.stringify(hb1) === JSON.stringify(hb0), { gb0, gb1, hb0, hb1 });
    L("__S.cmd(1, 'rndOpt', 0)"); L("__S.cmd(1, 'rndDo')"); L("__S.run(16)");
    check("a repeated confirmation does nothing (one operation per visit)", JSON.stringify(J("__S.rec(1)").bl) === JSON.stringify(gb1));
    J("__S.mat(0)"); L("__S.run(20)");
    u = J("__S.ui()");
    check("the host's R&D screen shows on this phone at the same time", u.sim === "rnd" && u.shown.indexOf("rnd") >= 0, u);
    L("__S.cmd(0, 'leaveRnd')"); L("__S.cmd(1, 'leaveRnd')"); L("__S.run(10)"); J("__S.off(0)"); J("__S.off(1)"); L("__S.run(8)");

    section = "Executive Lounge";
    i = J("__S.go('lounge')");
    J("L.reach(L.at(0, () => { withP(L.hero(1), () => { rlSet(RndLounge.grantPass(rl(), 'test:pass').s); }); }))");
    J("L.reach(L.at(0, () => { const R = g.route, S = R.stops[R.at]; enterHub(false); }))"); L("__S.run(10)");
    J("__S.mat(1)"); L("__S.run(20)");
    let l1 = J("__S.sv(1)");
    check("the friend with their own pass opens the Lounge (the door opens for the group)", l1 && l1.ui === "lounge", l1);
    L("__S.cmd(1, 'loungePend', 'insider')"); L("__S.cmd(1, 'loungeDo')"); L("__S.run(16)");
    const lr = J("__S.rec(1)").rl, hr = J("__S.rec(0)").rl, lv = J("__S.visit()");
    check("Insider Information is personal: the friend's own record holds it, the host's does not", JSON.stringify(lr).indexOf("insider") >= 0 && JSON.stringify(hr).indexOf("insider") < 0, { lr, hr });
    J("__S.mat(0)"); L("__S.run(20)");
    const hl = J("L.read(0, () => { return { ui: g.ui, head: g.ui === 'lounge' ? 1 : 0 }; })");
    const head = P.w.document.getElementById("lgHead").textContent;
    check("the host without a pass is let in by the friend's pass but holds no privilege of their own (mixed passes)", hl.ui === "lounge" && /colleague/i.test(head), { hl, head });
    L("__S.cmd(0, 'leaveLounge')"); L("__S.cmd(1, 'leaveLounge')"); L("__S.run(10)"); J("__S.off(0)"); J("__S.off(1)"); L("__S.run(8)");

    section = "Mystery";
    i = J("__S.go('mystery')");
    check("a shared map has Mystery Nodes now", i >= 0, i);
    if (i >= 0) {
      J("__S.mat(0)"); J("__S.mat(1)"); L("__S.run(24)");
      const m0 = J("L.read(0, () => { const v = mysView(); return v ? { id: v.id, opts: v.opts.map(o => [o.id, o.ok]) } : null; })");
      const m1 = J("L.read(0, () => withP(L.hero(1), () => { const v = mysView(); return v ? { id: v.id, opts: v.opts.map(o => [o.id, o.ok]) } : null; }))");
      u = J("__S.ui()");
      check("each hero opens their own Mystery (host on this phone, the friend on their own record)", u.sim === "mys" && u.shown.indexOf("mystery") >= 0 && J("__S.sv(1)").ui === "mys" && !!m0 && !!m1, { u, m0, m1, s1: J("__S.sv(1)") });
      const ev0 = J("L.read(0, () => (g.wkEv || []).filter(e => e.t === 'my').length)");
      L("__S.cmd(1, 'mysDo', 'leave')"); L("__S.run(16)");
      const gm = J("__S.rec(1)").mys, hm = J("__S.rec(0)").mys;
      const gv = gm && Object.values(gm.visits || {})[0], hv = hm && Object.values(hm.visits || {})[0];
      check("the friend's choice is on their own ledger only", gv && gv.pick === "leave" && (!hv || !hv.pick), { gv, hv });
      const evs = J("L.read(0, () => (g.wkEv || []).filter(e => e.t === 'my').map(e => e.ps))");
      check("each hero's Mystery profile change is an event for that player alone (the draw counts as seen)", evs.length >= 2 && evs.every((p) => p.length === 1), { evs, ev0 });
      const meta = J("Mystery.normProf(META.mys)");
      check("this phone's own profile gets only its own player's changes, once confirmed", Object.keys(meta.seen).length >= 1, meta);
      L("__S.cmd(0, 'leaveMystery')"); L("__S.cmd(1, 'leaveMystery')"); L("__S.run(10)");
    }
    section = "Lost & Found";
    i = J("__S.go('lostfound')");
    if (i >= 0) {
      J("__S.mat(1)"); L("__S.run(20)");
      const lf = J("__S.sv(1)");
      check("the friend opens Lost & Found on their own record (the visit's pass is the run's)", lf && lf.ui === "lf", lf);
      const rc = J("L.read(0, () => withP(L.hero(1), () => RunServices.reclaimable(svc(), lfBuild(), LF_CAT).map(r => [r.entry.id, r.entry.taken.id, r.alts.filter(a => a.ok).map(a => [a.i, a.id])])))");
      const pick = rc.find((r) => r[2].length);
      const ins0 = J("L.read(0, () => [withP(L.hero(1), () => g.insp), g.insp])");
      if (pick) {
        L(`__S.cmd(1, 'lfPendReclaim', '${pick[0]}|${pick[2][0][0]}')`); L("__S.run(12)");
        check("the friend's reclaim preview is up (nothing changed yet)", J("__S.sv(1)").lf.pend === true && JSON.stringify(J("L.read(0, () => [withP(L.hero(1), () => g.insp), g.insp])")) === JSON.stringify(ins0));
        L("__S.cmd(1, 'lfDoReclaim')"); L("__S.run(12)");
        const b1 = J("L.read(0, () => withP(L.hero(1), () => lfBuild()))"), ins1 = J("L.read(0, () => [withP(L.hero(1), () => g.insp), g.insp])");
        const has = JSON.stringify(b1).indexOf(JSON.stringify(pick[2][0][1])) >= 0;
        check("the friend swaps " + pick[1] + " for " + pick[2][0][1] + " on their own build; the host's is untouched", has && ins1[1] === ins0[1], { b1, ins0, ins1, pick });
        L(`__S.cmd(1, 'lfPendReclaim', '${pick[0]}|${pick[2][0][0]}')`); L("__S.cmd(1, 'lfDoReclaim')"); L("__S.run(12)");
        check("a second claim this visit does nothing", JSON.stringify(J("L.read(0, () => withP(L.hero(1), () => lfBuild()))")) === JSON.stringify(b1));
      } else check("the friend has a recorded offer to reclaim", false, rc);
      L("__S.cmd(1, 'lostFoundLeave')"); J("__S.off(1)"); L("__S.run(8)");
    }

    section = "Wagers";
    L("L.reach(L.at(0, () => { for (const q of g.ps) { walletAdd(q, 200); } }))");
    i = J("__S.go('stretch')");
    const w0 = J("L.read(0, () => ({ lead: g.wgOffer ? g.wgOffer.list.map(c => [c.id, c.stake]) : null, friend: (L.hero(1).nx.sv || {}).wg ? L.hero(1).nx.sv.wg.list.map(c => [c.id, c.stake]) : null, count: g.countT }))");
    check("a shared run's Room offers each hero their own Wager (before Task 17 there were none in rollback co-op)", !!w0.lead && !!w0.friend, w0);
    u = J("__S.ui()");
    check("the host's Wager cards show on this phone", u.shown.indexOf("wager") >= 0, u);
    if (w0.friend) {
      const gw0 = J("__S.rec(1)").gold, hw0 = J("__S.rec(0)").gold;
      L(`__S.cmd(1, 'wgTake', '${w0.friend[0][0]}')`); L("__S.cmd(0, 'wgDecline')"); L("__S.run(12)");
      const gw = J("__S.rec(1)"), hw = J("__S.rec(0)");
      check("the friend stakes their own gold; the host declines and keeps theirs", gw.wg && gw.wg.on && gw.gold === gw0 - w0.friend[0][1] && hw.gold === hw0 && !(hw.wg && hw.wg.on), { gw: [gw0, gw.gold, gw.wg], hw: [hw0, hw.gold] });
      check("with every offer answered, the Room's countdown runs again", J("L.read(0, () => !g.wgOffer && !(L.hero(1).nx.sv || {}).wg)"));
      L(`__S.cmd(1, 'wgTake', '${w0.friend[0][0]}')`); L("__S.run(8)");
      check("a repeated take does nothing", J("__S.rec(1)").gold === gw.gold);
    }
    P.close && P.close();
  }

  /* ======================= 3: group votes ======================= */
  if (want("votes")) {
    for (const [n, yes, label, expect] of [[2, [0], "two players split: host YES, friend NO", false], [3, [0, 1], "three players: a 2-1 majority for YES", true], [4, [0, 1], "a guest-backed 2-2: host and one friend YES, two friends NO", false], [3, [0, 1, 2], "everyone YES", true]]) {
      section = "Restructuring vote (" + n + " players)";
      const T = await start(n);
      const { J, L } = T;
      const i = J("__S.go('lounge')");
      J("L.reach(L.at(0, () => { withP(L.hero(0), () => { rlSet(RndLounge.grantPass(rl(), 'test:pass').s); }); enterHub(false); }))"); L("__S.run(10)");
      J("__S.mat(0)"); L("__S.run(20)");
      const sig0 = J("L.read(0, () => JSON.stringify(g.route.cm.map.nodes))");
      L("__S.cmd(0, 'loungeListRs')"); L("__S.run(10)");
      const nopt = J("L.read(0, () => g.lng && g.lng.rs ? g.lng.rs.length : 0)");
      L("__S.cmd(0, 'loungeOpt', 0)"); L("__S.cmd(0, 'loungeDo')"); L("__S.run(16)");
      const b = J("L.read(0, () => g.rsBallot ? { by: g.rsBallot.by, text: g.rsBallot.text } : null)");
      check("the host with a pass proposes a change: it goes to a group vote (nothing changes yet)", i >= 0 && nopt > 0 && !!b && J("L.read(0, () => JSON.stringify(g.route.cm.map.nodes))") === sig0, { i, nopt, b });
      L("__S.cmd(0, 'leaveLounge')"); L("__S.run(8)");
      let f = 0; for (let s = 0; s < n; s++) f = J(`__S.at(${s}, ${yes.indexOf(s) >= 0 ? -1.8 : 0.4}, 3.2)`);
      L("L.reach(" + f + ")"); L("__S.run(60)");
      const after = J("L.read(0, () => ({ open: !!g.rsBallot, log: g.rsLog || [], changed: JSON.stringify(g.route.cm.map.nodes) !== " + JSON.stringify(sig0) + ", err: routeCheck(g.route) }))");
      const res = after.log[after.log.length - 1];
      check(label + ": " + (expect ? "YES wins, the route changes once and stays legal" : "NO wins, the route is kept"), !after.open && res && res.yes === expect && after.changed === expect && !after.err, after);
      T.P.close && T.P.close();
    }
    section = "Secret side door vote";
    const T = await start(2);
    const { J, L } = T;
    L("__S.run(4)");
    const g0 = J("L.read(0, () => ({ doors: g.doors.map(d => d.stop), at: g.route.at }))");
    /* a side door to the last gate's stop (a test stand-in for a revealed hub secret: the vote is what is tested) */
    J("L.reach(L.at(0, () => { const d = Object.assign(stopDoor(g.doors[g.doors.length - 1].stop), { x: SEC_SIDE[0], z: SEC_SIDE[1], armed: true }); g.secDoor = d; }))");
    const side = g0.doors[g0.doors.length - 1];
    let f = J("__S.at(0, SEC_SIDE[0], SEC_SIDE[1])"); f = J(`L.at(0, () => { const q = L.hero(1), d = g.doors[0]; q.x = d.x; q.z = -D - 1; })`);
    L("L.reach(" + f + ")"); L("__S.run(90)");
    const r1 = J("L.read(0, () => ({ at: g.route.at, side: !!g.secDoor, scene: g.scene }))");
    check("host at the side door, friend at a gate: a 1-1 tie goes to the friend's gate (ties favor guests)", r1.at === g0.doors[0], { r1, g0 });
    T.P.close && T.P.close();
    const U = await start(2);
    U.L("__S.run(4)");
    const u0 = U.J("L.read(0, () => ({ doors: g.doors.map(d => d.stop) }))");
    U.J("L.reach(L.at(0, () => { const d = Object.assign(stopDoor(g.doors[g.doors.length - 1].stop), { x: SEC_SIDE[0], z: SEC_SIDE[1], armed: true }); g.secDoor = d; }))");
    let h = U.J("__S.at(0, SEC_SIDE[0] + 0.1, SEC_SIDE[1])"); h = U.J("__S.at(1, SEC_SIDE[0] - 0.1, SEC_SIDE[1])");
    U.L("L.reach(" + h + ")"); U.L("__S.run(90)");
    const u1 = U.J("L.read(0, () => ({ at: g.route.at, side: !!g.secDoor }))");
    check("both at the side door: the group takes it, once", u1.at === u0.doors[u0.doors.length - 1] && !u1.side, { u1, u0 });
    U.P.close && U.P.close();
  }

  /* ======================= 4: profile writes ======================= */
  if (want("profile")) {
    section = "Shared-run finds settle per player";
    const T = await start(2);
    const { J, L } = T;
    const d0 = J("JSON.stringify(CampaignSecrets.clean(META.disc))");
    /* a find with both heroes there, and one with only the friend there */
    J("L.reach(L.at(0, () => { discDo({ k: 'env', key: 'lamp' }); const p0 = g.ps[0]; p0.down = true; discDo({ k: 'env', key: 'vent' }); p0.down = false; }))");
    const evs = J("L.read(0, () => (g.wkEv || []).filter(e => e.t === 'sd').map(e => [e.op.key, e.ps]))");
    check("a shared run's finds wait in the run's events with who was there (nothing written in the game step)", evs.length === 2 && evs[0][1].length === 2 && evs[1][1].length === 1 && evs[1][1][0] === 1, evs);
    L("__S.run(30)"); J("wkFlush(window.__RS.T.conf())");
    const d1 = J("CampaignSecrets.clean(META.disc).env");
    check("once confirmed, this player's profile gets the find they were there for, and not the one they missed", (d1.lamp | 0) === 1 && !(d1.vent | 0), { d1, d0 });
    J("wkFlush(window.__RS.T.conf())");
    check("settled once: flushing again adds nothing", (J("CampaignSecrets.clean(META.disc).env").lamp | 0) === 1);
    /* Task 16's Personnel File in a shared run: an Overtime counts once confirmed, for this player; the run's end counts co-op once */
    const ot0 = J("pfProf().c.ot | 0");
    J("L.reach(L.at(0, () => { pfOt('t17:ot:1'); window.__otIn = pfProf().c.ot | 0; }))");
    const otEv = J("L.read(0, () => (g.wkEv || []).filter(e => e.t === 'po').map(e => [e.id, e.ps]))");
    check("a shared run's Overtime waits in the run's events (nothing written in the game step)", otEv.length === 1 && otEv[0][1].length === 2 && J("window.__otIn") === ot0, { otEv, ot0, inStep: J("window.__otIn") });
    L("__S.run(30)"); J("wkFlush(window.__RS.T.conf())"); J("wkFlush(window.__RS.T.conf())");
    check("once confirmed it counts once on this player's Personnel File", J("pfProf().c.ot | 0") === ot0 + 1, J("pfProf().c"));
    const co = J("(() => { const a = pfProf().c.coop | 0; pfRunEnd(false); pfRunEnd(false); const P = pfProf(); return { a, b: P.c.coop | 0, h: P.hist.length ? P.hist[P.hist.length - 1].mode : null }; })()");
    check("the run's end counts one co-op run on this player's File, once, marked co-op", co.b === co.a + 1 && co.h === "co-op", co);
    /* audit findings: the host's Review record rides on the live route; a save made inside a shared step keeps this player's own Workshop upgrades */
    const rv = J("L.read(0, () => ({ book: !!g.route.rvBook, kd: Array.isArray(g.route.rkD), ot: Array.isArray(g.route.otIds) }))");
    check("the live shared route keeps the host's Review record, Wager finds and Overtime Nodes (each phone no longer reads its own)", rv.book && rv.kd && rv.ot, rv);
    J("window.__RS.ups = { vigor: 2 }; META.ups = {}; 0");
    J("L.reach(L.at(0, () => { window.__upsIn = JSON.stringify(META.ups); saveMeta(); }))");
    const ups = J("({ inStep: window.__upsIn, saved: JSON.parse(localStorage.getItem(SAVE_KEY)).ups, live: META.ups })");
    check("a save inside a shared step writes this player's own upgrades, not the host's", ups.inStep === JSON.stringify({ vigor: 2 }) && JSON.stringify(ups.saved) === "{}" && JSON.stringify(ups.live) === "{}", ups);
    T.P.close && T.P.close();
  }

  /* ======================= 6: Task 16's encounters in a shared run ======================= */
  if (want("encounters")) {
    section = "Encounters in a shared run";
    const T = await start(2);
    const { J, L } = T;
    /* an Assignment in top view */
    let i = -1;
    for (let n = 0; n < 8 && i < 0; n++) { const k = J("__S.go('stretch', " + n + ")"); if (k < 0) break; if (J("L.read(0, () => g.view === 'top' && (g.scene === 'area' || g.scene === 'room') && !g.secRes && !g.secGlint)")) i = k; }
    check("a shared run has an Assignment Room in top view to test", i >= 0, i);
    if (i >= 0) {
      const pf0 = J("JSON.parse(JSON.stringify(pfProf()))");
      /* the seed decides where an encounter goes; for the test one is put in this Room (the shared gate and everything after it is real) */
      J("L.reach(L.at(0, () => { const real = Personnel.encounter; Personnel.encounter = (c, P) => ({ room: 0, at: [0.5, 0.5], kind: 'mimic', temper: 'friendly', k: 'mimic:friendly', prop: 'vending', _blank: !P || !Object.keys(P.enc || {}).length }); try { g.pfRoomN = g.roomN; pfRoomSetup(); } finally { Personnel.encounter = real; } }))");
      const e0 = J("L.read(0, () => g.pfE ? { kind: g.pfE.kind, temper: g.pfE.temper, blank: g.pfE._blank, x: g.pfE.x, z: g.pfE.z } : null)");
      check("Task 16's encounters now appear in a shared run, drawn from a blank profile (the same on every phone)", e0 && e0.kind === "mimic" && e0.blank === true, e0);
      if (e0) {
        const g0 = J("__S.rec(0)").gold, g1 = J("__S.rec(1)").gold;
        J("L.reach(L.at(0, () => { const q = L.hero(0); q.x = -3; q.z = 2; const f = L.hero(1); f.x = " + e0.x + "; f.z = " + e0.z + " + 0.5; f.vx = f.vz = 0; for (const pl of g.ps) pl.hp = pl.maxHp; }))");
        L("__S.run(20)");
        const t1 = J("L.read(0, () => ({ done: !!(g.pfE && g.pfE.done), ev: (g.wkEv || []).filter(e => e.t === 'pe').map(e => [e.op.o, e.ps]) }))");
        const r0 = J("__S.rec(0)").gold, r1 = J("__S.rec(1)").gold;
        check("the friend touches the friendly mimic: the gift is theirs (8 gold), the host's gold is untouched", t1.done && r1 === g1 + 8 && r0 === g0, { t1, g0, g1, r0, r1 });
        check("what both saw waits as run events for both players (met, clue seen, clue found)", ["met", "seen", "clue"].every((o) => t1.ev.some((e) => e[0] === o && e[1].length === 2)), t1.ev);
        J("wkFlush(window.__RS.T.conf())"); L("__S.run(30)"); J("wkFlush(window.__RS.T.conf())");
        const pf1 = J("JSON.parse(JSON.stringify(pfProf()))");
        check("once confirmed, this player's own File has the temperament met and learned, and the clue found", (pf1.enc["mimic:friendly"] | 0) === (pf0.enc["mimic:friendly"] | 0) + 1 && pf1.learned.friendly === 1 && !!pf1.cons.found["0"], { enc: pf1.enc, learned: pf1.learned, found: pf1.cons.found });
        J("wkFlush(window.__RS.T.conf())");
        check("settled once: flushing again adds nothing", (J("pfProf().enc['mimic:friendly'] | 0")) === (pf1.enc["mimic:friendly"] | 0));
      }
      /* the impostor: an unmasking makes the next Manager a stand-in for the group; the in-run reward is the same for each hero */
      const m = J("L.read(0, () => { let k = -1; g.route.stops.forEach((s, j) => { if (s.t === 'mini' && k < 0 && g.route.done.indexOf(j) < 0 && j !== g.route.at) k = j; }); return k; })");
      if (m >= 0) {
        J("L.reach(L.at(0, () => { pfRun().unmask = true; pfStandIn(" + m + "); }))");
        const st = J("L.read(0, () => { const S = g.route.stops[" + m + "]; return { sm: S.sm || null, from: S.smFrom || null, z: S.z }; })");
        check("after an unmasking the next Manager is an impostor for the whole group", st.sm === "impostor" && st.from && st.from !== st.z, st);
        const b0 = J("__S.rec(0)").gold, b1 = J("__S.rec(1)").gold;
        J("L.reach(L.at(0, () => { const R = g.route; R.at = " + m + "; R.cm.run.cur = null; R.cm.run.at = R.stops[" + m + "].id; g.pfX = null; window.__q = pfMiniQueue(['gift']); window.__q2 = pfMiniQueue(['gift']); }))");
        const q = J("({ q: window.__q, q2: window.__q2 })"), a0 = J("__S.rec(0)").gold, a1 = J("__S.rec(1)").gold;
        check("beating the impostor: each hero gets 15 gold and a Charm pick, once (a second settle adds nothing)", a0 === b0 + 15 && a1 === b1 + 15 && q.q.join() === "gift,charm" && q.q2.join() === "gift", { q, b0, b1, a0, a1 });
        J("wkFlush(window.__RS.T.conf())"); L("__S.run(30)"); J("wkFlush(window.__RS.T.conf())");
        const pf2 = J("JSON.parse(JSON.stringify(pfProf()))");
        check("the first time settles into this player's File: title, clue 4, the exclusive reward counted as pending", pf2.sm.impostor && pf2.sm.impostor.first === 1 && pf2.titles.indexOf("impostor") >= 0 && !!pf2.cons.found["3"] && (pf2.c.pending | 0) >= 1, { sm: pf2.sm, titles: pf2.titles, found: pf2.cons.found, pending: pf2.c.pending });
      } else check("a Manager stop ahead to test the impostor", false, m);
      /* the unmarked elevator: offered by the host's File (start message), never by each phone's own */
      const x = J("L.read(0, () => { const R = g.route, S = R.stops[R.at]; const keep = [R.xOpen, g.roomWon, pfRun().xOffered, pfRun().xDone]; g.roomWon = true; pfRun().xOffered = false; pfRun().xDone = false; R.xOpen = false; const off = pfExtraDoor(R.at); pfRun().xOffered = false; R.xOpen = true; const on = pfExtraDoor(R.at); [R.xOpen, g.roomWon, pfRun().xOffered, pfRun().xDone] = keep; return { t: S && S.t, off: !!off, on: on ? on.kind : null }; })");
      check("the unmarked elevator door follows the host's File: none when the host has not opened it, offered when they have", x.t !== "stretch" || (!x.off && x.on === "xmgr"), x);
      const sv = J("L.read(0, () => { const B = Personnel.clean(null); return { draw: JSON.stringify(pfDrawProf()) === JSON.stringify(B), reg: pfCtx().regularOk }; })");
      check("the custodian (a personal story) stays out of shared runs", sv.draw && sv.reg === false, sv);
    }
    T.P.close && T.P.close();
  }

  /* ======================= 5: a late command (replay) ======================= */
  if (want("replay")) {
    section = "A late command lands once";
    const T = await start(2);
    const { J, L } = T;
    J("__S.go('break')"); J("__S.mat(1)"); L("__S.run(20)");
    const visit = J("__S.visit()");
    const m0 = J("__S.rec(1)").maxHp;
    /* the friend's command is sent, but their presses reach this page 30 steps late: the game replays from the step it belongs to */
    J("L.q[1].push(['U', __S.op('breakDo'), 'lunch'])");
    J("(() => { const RS = window.__RS; for (let i = 0; i < 30; i++) RS.T.frame(window.__L.t += 1000 / 60); return RS.known[1]; })()");
    L("__S.run(30)");
    const g1 = J("__S.rec(1)");
    const lunch = J("L.read(0, () => breakMenuNow().acts.indexOf('lunch') >= 0)");
    check("the friend's late choice lands once after the replay" + (lunch ? " (Lunch: +10 max HP once)" : " (this Break Room has no Lunch: refused, nothing changes)"), lunch ? g1.svc.br[visit].c === "lunch" && g1.maxHp === m0 + 10 : !(g1.svc.br[visit] || {}).c && g1.maxHp === m0, { m0, g1: g1.maxHp, br: g1.svc.br[visit] });
    T.P.close && T.P.close();
  }

  const bad = checks.filter((x) => !x).length;
  console.log("\n" + (bad ? bad + " of " + checks.length + " checks failed" : "all " + checks.length + " checks passed"));
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
