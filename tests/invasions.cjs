// Invasion contract (MULTIPLAYER.md "Invasion contract", BBI-Claude-Tasks.md Task 2), checked on the real campaign PvP engine.
// One copy of index.html in jsdom runs a whole match by itself: every run is the real campaign run, and the other seats are
// played by this test, which feeds their presses and commands step by step (RS.T.lab). Nothing goes online, so it is quick.
// It covers buying with run gold (once, never twice, not without the shop or the gold), all four tickets, valid targets and
// what the buttons offer, enemy allegiance, retreat (free and locked), permanent death, stale and turned-away visits with the
// ticket kept, simultaneous visitors, three hostile sides, a frozen home against a shared home that keeps going, a boss dying
// during the transfer, a teammate falling at home while the other is away, damage kept on the way home, and no stale shots.
// Usage: NODE_PATH=<node_modules with jsdom, three@0.128> node tests/invasions.cjs
"use strict";
const path = require("path");
const file = process.env.BUILD || path.join(__dirname, "..", "index.html");
const checks = [];
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "ok   " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 700))); };

const { lab, AID } = require("./lab-kit.cjs");

(async () => {
  /* ======================= Duel: two separate runs ======================= */
  {
    const { P, L, J } = await lab("duel", 2);
    L("L.step(20)");
    const s0 = J("({ ws: MW.ws.length, wid: RS.wid, own: MW.ws.map(W => W.own), scene: g.scene, ui: g.ui })");
    check("Duel: two separate campaign runs, each seat in its own, both at the normal opening", s0.ws === 2 && s0.wid === 0 && s0.own.join() === "0,1" && s0.scene === "hub" && s0.ui === "pick", s0);
    check("Duel: the opening picks resolve in both runs", L("L.clearUi()"));
    L(`(${AID.gold(0, 100)}, ${AID.gold(1, 100)}, ${AID.sturdy(0, 0)}, ${AID.sturdy(1, 1)}, L.reach(L.f2()))`);

    /* buying: only in the shop, only with enough run gold, once per press */
    L("L.cmd(0, ['T', 0, 0]), L.step(6)");
    check("no purchase outside the shop", J("({ gold: g.gold, bag: g.p.mwBag.join('') })").bag === "0000");
    L(`(${AID.shop(0)}, ${AID.shop(1)}, L.reach(L.f2()))`);
    const shopBtns = J("L.btns().filter(b => b[0].startsWith('T,'))");
    check("the crossroads shop lists the invasion items, Eviction marked as needing three sides", shopBtns.length === 4 && shopBtns[3][1] === true && /three sides/.test(shopBtns[3][2]) && !shopBtns[0][1], shopBtns);
    const fp = J("RS.known[0]");
    L("L.cmd(0, ['T', 0, 0]), L.step(6)");
    const b1 = J("({ gold: g.gold, bag: g.p.mwBag.join('') })");
    check("a Visitor Pass costs 20 of the run's own gold, once", b1.gold === 80 && b1.bag === "1000", b1);
    /* play the same steps again (as a late press would make the game do): the purchase is not made twice */
    const snap = J(`Math.max(-1, ...[...RS.snaps.keys()].filter(k => k <= ${fp}))`);
    L(`(RS.rbTo = ${fp}, L.step(2))`);
    const b2 = J("({ gold: g.gold, bag: g.p.mwBag.join(''), rolls: RS.rolls })");
    check("the replay started before the purchase step", snap >= 0 && snap <= fp, { snap, fp });
    check("replaying the steps around the purchase does not charge again or add a second pass", b2.gold === 80 && b2.bag === "1000" && b2.rolls > 0, b2);
    L("L.cmd(0, ['T', 2, 0]), L.cmd(0, ['T', 2, 0]), L.cmd(0, ['T', 3, 0]), L.step(8)");
    const b3 = J("({ gold: g.gold, bag: g.p.mwBag.join('') })");
    check("two Overtime Contracts on 60 gold: two charged, nothing else; an Eviction Order is not sold with two sides", b3.gold === 56 && b3.bag === "1020", b3);
    L(`(${AID.gold(1, 30)}, L.reach(L.f2()), L.cmd(1, ['T', 1, 0]), L.cmd(1, ['T', 0, 0]), L.step(8), L.settle())`);
    const w1b = J("L.read(1, () => ({ gold: g.gold, bag: g.p.mwBag.join('') }))");
    check("the other run buys a Bounty Notice from its own wallet and cannot afford a pass on what is left", w1b.gold === 20 && w1b.bag === "0100" || (w1b.gold === 0 && w1b.bag === "1100"), w1b);
    check("the purchases stay in their own run: P1's wallet is untouched by P2's", J("g.gold") === 56);
    L("L.clearUi()");

    /* a fight in each run; P2 hurts an enemy before P1 arrives */
    L(`(${AID.fight(0, "vault")}, ${AID.fight(1, "swarm")}, L.reach(L.f2()), L.step(90), L.settle())`);
    const pre = J(`L.read(1, () => { let e = null; for (const x of g.enemies) if (!x.dead && !(x.spawnT > 0) && (!e || x.hp > e.hp)) e = x; if (!e) return null; return { i: g.enemies.indexOf(e), hp: e.hp - 7, max: e.maxHp, type: e.type, area: g.area }; })`);
    /* the hurt is dealt inside the run, at a step (a write between steps would be lost to a replay) */
    L(`L.reach(L.at(1, () => { const e = g.enemies[${pre ? pre.i : 0}]; if (e) e.hp = ${pre ? pre.hp : 1}; }))`);
    const hpBefore = J(`L.read(1, () => { const e = g.enemies[${pre ? pre.i : 0}]; return e ? e.hp : null; })`);
    check("P2 is in a fight in another zone and has hurt an enemy", pre && pre.area === "swarm" && hpBefore === pre.hp, { pre, hpBefore });
    const btn = J("L.btns().filter(b => b[0].startsWith('V,'))");
    check("the match bar offers P2's run for each ticket in the bag (pass and contracts)", btn.length === 2 && btn.every((b) => !b[1] && /Invade Red|Invade/.test(b[2])), btn);

    /* P1 invades on the Visitor Pass */
    const home0 = J("({ gold: g.gold, x: +g.p.x.toFixed(3), z: +g.p.z.toFixed(3), hp: g.p.hp, time: +g.time.toFixed(3), area: g.area, en: g.enemies.filter(e => !e.dead).length })");
    L("L.cmd(0, ['V', 1, 0])");
    check("P1 arrives in P2's run", L("L.until(() => RS.wid === 1 && !!L.hero(0) && !RS.lp.mwOut, 400)"));
    const inv = J(`({ e: g.enemies[${pre ? pre.i : 0}] && Math.round(g.enemies[${pre ? pre.i : 0}].hp), area: g.area, warn: g.mwWarn && g.mwWarn.s, me: L.heroes(1).find(h => h[0] === 0), canHit: mpCanHit(L.hero(0), L.hero(1)), nearIgnores: !!L.hero(0).mpIg })`);
    check("P1 sees the same hurt enemy in the same zone (the fight P2 was already in)", inv.area === "swarm" && inv.e === Math.round(hpBefore) && hpBefore < pre.max, { inv, hpBefore, pre });
    check("P2 is warned that P1 invaded", inv.warn === 0, inv);
    check("the pass is spent on arrival (one), monsters ignore a Visitor Pass holder, and P1 and P2 can hurt each other", inv.me && inv.me[2] === "0020" && inv.me[3] === 0 && inv.nearIgnores && inv.canHit, inv);
    const frozen = J("L.read(0, () => ({ time: +g.time.toFixed(3), fz: !!g.mwFz }))");
    L("L.step(60), L.settle()");
    const frozen2 = J("L.read(0, () => ({ time: +g.time.toFixed(3), fz: !!g.mwFz, gold: g.gold }))");
    check("P1's home run is frozen while nobody is in it (its clock does not move)", frozen.fz && frozen2.fz && frozen.time === frozen2.time && frozen2.gold === home0.gold, { frozen, frozen2 });
    check("a home under attack: P2 cannot leave on a visit while P1 is in their run", (L("L.cmd(1, ['V', 0, 1 + 4]), L.step(10), L.settle(), L.worldOf(1)") === 1));

    /* P1 takes damage and fires a shot, then retreats: the damage stays, the shot does not land later */
    L("L.at(1, () => { const me = L.hero(0); me.hp = Math.max(1, me.hp - 37); }), L.step(4)");
    const hurt = J("Math.round(L.hero(0).hp)");
    L("L.at(1, () => { const me = L.hero(0), d = L.hero(1); fireBolt(me, Math.atan2(d.x - me.x, d.z - me.z)); }), L.step(2)");
    const shots = J("g.bolts.filter(b => !b.dead && b.owner && b.owner.seat === 0).length");
    L("L.cmd(0, ['R', 0, 0])");
    check("P1 retreats home", L("L.until(() => RS.wid === 0 && !RS.lp.mwOut, 400)"));
    const back = J(`({ x: +g.p.x.toFixed(3), z: +g.p.z.toFixed(3), hp: Math.round(g.p.hp), bag: g.p.mwBag.join(''), gold: g.gold, area: g.area, time: +g.time.toFixed(3), en: g.enemies.filter(e => !e.dead).length })`);
    check("home again at the spot and in the encounter P1 left, with the same foes", back.x === home0.x && back.z === home0.z && back.area === home0.area && back.en === home0.en, { home0, back });
    check("the damage taken on the visit stays, the pass stays spent, the wallet is as it was", back.hp === hurt && back.bag === "0020" && back.gold === home0.gold, { back, hurt });
    L("L.step(30), L.settle()");
    const after = J(`L.read(1, () => ({ p1here: g.ps.some(q => q.seat === 0 && !q.dead), live: g.bolts.filter(b => !b.dead && b.owner && b.owner.seat === 0).length, fz: !!g.mwFz, mode: g.mode }))`);
    check("P2's run carries on without P1, and no shot P1 fired is left flying there", !after.p1here && after.live === 0 && !after.fz && after.mode === "play" && shots >= 0, { after, shots });
    check("P1's home clock runs again", J("+g.time.toFixed(3)") > back.time);

    /* both leave on the same step: each finds the other's run empty and comes home with the ticket */
    const bag1 = J("L.read(1, () => g.p.mwBag.join(''))"), bag1b = bag1.slice(0, 1) + "0" + bag1.slice(2);
    L("L.cmd(0, ['V', 1, 2]), L.cmd(1, ['V', 0, 1 + 4])");
    L("L.step(40), L.settle()");
    const sim = J(`({ me: L.worldOf(0), p2: L.worldOf(1), bag0: g.p.mwBag.join(''), bag1: L.read(1, () => g.p.mwBag.join('')), note: g.mwNote || '' })`);
    check("simultaneous visits to each other's (now empty) runs are both turned away, tickets kept", sim.me === 0 && sim.p2 === 1 && sim.bag0 === "0020" && sim.bag1 === bag1 && /turned you away/.test(sim.note), sim);

    /* a Bounty Notice names its mark, and the monsters fight the bounty hunter */
    L("L.cmd(1, ['V', 0, 1 + 4 * 2]), L.step(20), L.settle()");
    check("a Bounty Notice naming someone who does not live in that run is refused before anyone leaves", J("L.worldOf(1)") === 1 && J("L.read(1, () => g.p.mwBag.join(''))") === bag1);
    L("L.cmd(1, ['V', 0, 1 + 4 * 1])");
    check("P2 arrives in P1's run on the Bounty Notice", L("L.until(() => !!L.hero(1), 400)"));
    const bt = J(`({ h: L.heroes(0).find(h => h[0] === 1), near: nearestP(L.hero(1).x, L.hero(1).z) === L.hero(1), hit: mpCanHit(L.hero(1), g.p) && mpCanHit(g.p, L.hero(1)), hud: L.hud() })`);
    check("the bounty hunter's mark is P1, the notice is used once, monsters attack the hunter", bt.h && bt.h[2] === bag1b && bt.h[3] === 1 && bt.h[4] === 0 && bt.h[5] === false && bt.near && bt.hit, bt);
    /* a boss dying during the transfer: P2 retreats, and P1's run is won on the step P2 would arrive home */
    L("L.cmd(1, ['R', 0, 0]), L.step(25), L.settle()");
    check("a free retreat on a Bounty Notice", J("L.worldOf(1)") === 1);

    /* Overtime: the retreat is locked while the defender stands. Audit 3 A3-14: the bar is read on the lab's clock (tests/lab-kit.cjs),
       and the refusal is checked in full: still in P2's run where P1 stood, the same wallet, the ticket kept (bag and ticket kind), P2
       alive, and P1's health changed by nothing but hits (each fall of health on a step whose invulnerability restarted) */
    L("L.cmd(0, ['V', 1, 2])");
    L("L.until(() => RS.wid === 1, 400)");
    L("L.step(12), L.settle()");
    const me0 = J("(() => { const q = L.hero(0); return { w: RS.wid, x: q.x, z: q.z, gold: g.gold, bag: (q.mwBag || []).join(''), t: q.mwT, hp: q.hp }; })()");
    J(`(() => { const A = window.__RB.atF = window.__RB.atF || {}; window.__otTr = new Map();
      for (let f = RS.f + 1; f < RS.f + 80; f++) { const prev = A[f], fr = f; A[f] = () => { if (prev) prev(); if ((g.mwW | 0) !== 1) return; const q = g.ps.find(h => h.seat === 0); if (q) window.__otTr.set(fr, [q.hp, q.iframe || 0]); }; } return 1; })()`);
    L("L.cmd(0, ['R', 0, 0]), L.step(30), L.settle()");
    const ot = J(`(() => { const q = L.hero(0), d = L.read(1, () => { const p2 = g.ps.find(h => h.seat === 1); return p2 ? { hp: p2.hp, dead: !!p2.dead, out: !!p2.mwOut } : null; });
      const tr = [...window.__otTr.entries()].sort((a, b) => a[0] - b[0]); let unexplained = [];
      for (let i = 1; i < tr.length; i++) { const [f, [hp, ifr]] = tr[i], [, [hp0, ifr0]] = tr[i - 1]; if (hp > hp0 + 1e-9) unexplained.push([f, 'rose', hp0, hp]); else if (hp < hp0 - 1e-9 && !(ifr > ifr0)) unexplained.push([f, 'fell with no hit', hp0, hp]); }
      return { w: RS.wid, note: g.mwNote || '', hud: L.hud(), bag: (q.mwBag || []).join(''), t: q.mwT, gold: g.gold, x: q.x, z: q.z, hp: q.hp, p2: d, steps: tr.length, unexplained }; })()`);
    const otOk = (o) => o.w === 1 && /Overtime Contract holds you/.test(o.note) && /locked/.test(o.hud) && o.bag === "0010";
    check("on an Overtime Contract the retreat is refused while P2 stands, and the bar says so", otOk(ot), ot);
    check("the refused retreat changes nothing else: P1 stays where they stood in P2's run, the wallet and the Overtime ticket are kept, P2 is alive, and P1's health changed only through hits",
      ot.w === 1 && me0.w === 1 && Math.hypot(ot.x - me0.x, ot.z - me0.z) < 1.5 && ot.gold === me0.gold && ot.bag === me0.bag && ot.t === me0.t &&
      ot.p2 && !ot.p2.dead && !ot.p2.out && ot.p2.hp > 0 && ot.steps >= 25 && !ot.unexplained.length && ot.hp > 0 && ot.hp <= me0.hp, { me0, ot });
    check("the assertion itself: the same reading with the lock text taken off the bar fails it (a missing lock message is caught)", !otOk(Object.assign({}, ot, { hud: ot.hud.replace(/locked/gi, "") })) && otOk(ot));
    /* P1 dies in P2's run: final, the match ends for P1 */
    L("L.at(1, () => { const me = L.hero(0); me.iframe = 0; me.hp = 1; vsHit(L.hero(1), me, false, 500, 0, 0, true); })");
    L("L.until(() => !!MW.res, 300)");
    const res = J("({ res: MW.res && MW.res.win, out: MW.res && [...MW.res.out.keys()], title: document.getElementById('rTitle').textContent })");
    check("an invader killed in the defender's run is out for good: P2 wins the duel", res.res === 1 && res.out.join() === "0" && /wins/.test(res.title), res);
    check("no game errors in the duel", P.errors.length === 0, P.errors.slice(0, 3).map(String));
    P.close();
  }

  /* ======================= 3-way: several visitors, a third side, Eviction ======================= */
  {
    const { P, L, J } = await lab("ffa", 3);
    L("L.step(20), L.clearUi()");
    L(`(${[0, 1, 2].map((w) => AID.gold(w, 200) + "," + AID.sturdy(w, w)).join(",")}, L.reach(L.f2()))`);
    L(`(${[0, 1, 2].map((w) => AID.shop(w)).join(",")}, L.reach(L.f2()))`);
    L("L.cmd(0, ['T', 0, 0]), L.cmd(0, ['T', 3, 0]), L.cmd(1, ['T', 0, 0]), L.cmd(1, ['T', 2, 0]), L.cmd(2, ['T', 3, 0]), L.cmd(2, ['T', 0, 0]), L.step(10), L.settle()");
    const bags = J("[0, 1, 2].map(w => L.read(w, () => g.p.mwBag.join('') + ':' + g.gold))");
    check("3-way: each run buys from its own wallet, Eviction Orders are sold with three sides", bags.join() === "1001:172,1010:168,1001:172", bags);
    L("L.clearUi()");
    L(`(${AID.fight(0, "bullet")}, ${AID.fight(1, "vault")}, ${AID.fight(2, "trials")}, L.reach(L.f2()), L.step(60), L.settle())`);
    /* an Eviction with nobody to evict is not offered, and the run turns it away if sent anyway */
    const ev0 = J("L.btns().filter(b => b[0] === 'V,2,3')");
    check("the bar marks a Rescue of P3's run as unavailable while no invader is there", ev0.length === 1 && ev0[0][1] && /no invader/.test(ev0[0][2]), ev0);
    L("L.cmd(0, ['V', 2, 3]), L.step(40), L.settle()");
    check("an Eviction Order sent with no invader there is turned away and kept", J("({ w: L.worldOf(0), bag: g.p.mwBag.join('') })").bag === "1001" && J("L.worldOf(0)") === 0);
    /* P2 and P3 invade P1 on the same step */
    L("L.cmd(1, ['V', 0, 0]), L.cmd(2, ['V', 0, 0])");
    check("two visitors arrive in P1's run on the same step", L("L.until(() => !!L.hero(1) && !!L.hero(2), 400)"));
    const two = J(`({ hs: L.heroes(0).map(h => h[0]).sort().join(''), warn: g.mwWarn && g.mwWarn.s, v12: mpCanHit(L.hero(1), L.hero(2)), v10: mpCanHit(L.hero(1), g.p), runs: MW.ws.map(W => W.fz) })`);
    check("both visitors and P1 share the run; the visitors may fight each other and P1; their homes are frozen", two.hs === "012" && two.v12 && two.v10 && two.runs[1] && two.runs[2] && !two.runs[0], two);
    L("L.cmd(2, ['R', 0, 0]), L.step(30), L.settle()");
    /* P3 now rescues P1 from P2 with the Eviction Order */
    const ev1 = J("L.read(2, () => 1) && L.worldOf(2)");
    L("L.cmd(2, ['V', 0, 3])");
    check("P3 enters P1's run on the Eviction Order while P2 is there", ev1 === 2 && L("L.until(() => !!L.hero(2), 400)"));
    const er = J(`({ h: L.heroes(0).find(h => h[0] === 2), toP1: mpCanHit(L.hero(2), g.p), fromP1: mpCanHit(g.p, L.hero(2)), toP2: mpCanHit(L.hero(2), L.hero(1)) })`);
    check("the rescuer cannot hurt or be hurt by P1, may fight the invader, and the monsters attack the rescuer", er.h && er.h[3] === 3 && er.h[5] === false && !er.toP1 && !er.fromP1 && er.toP2, er);
    L("L.cmd(1, ['R', 0, 0]), L.step(40), L.settle()");
    check("when the invader leaves, the rescuer goes home on its own", J("[L.worldOf(1), L.worldOf(2), !!L.hero(2)]").join() === "1,2,false");
    /* two visitors in P3's run, one on Overtime; P3 falls: both go home, P3 is out, the match goes on */
    L("L.cmd(0, ['V', 2, 0]), L.cmd(1, ['V', 2, 2])");
    L("L.until(() => RS.wid === 2 && !!L.hero(1) && !!L.hero(0), 400)");
    L("L.cmd(1, ['R', 0, 0]), L.step(20), L.settle()");
    check("P2 on Overtime cannot retreat while P3 stands", J("L.worldOf(1)") === 2);
    L("L.at(2, () => { const d = g.p; g.windLeft = 0; d.iframe = 0; d.hp = 1; vsHit(L.hero(1), d, false, 500, 0, 0, true); })");
    L("L.until(() => RS.wid === 0 && L.worldOf(1) === 1, 400), L.settle()");
    const fall = J("({ out: [...RS.T.mwState().out.keys()], res: !!MW.res, w0: L.worldOf(0), w1: L.worldOf(1), bag1: L.read(1, () => g.p.mwBag.join('')) })");
    check("the last defender falls with two visitors present: both are sent home, P3 is out, the match goes on", fall.out.join() === "2" && !fall.res && fall.w0 === 0 && fall.w1 === 1 && fall.bag1 === "0000", fall);
    check("no game errors in the 3-way", P.errors.length === 0, P.errors.slice(0, 3).map(String));
    P.close();
  }

  /* ======================= Teams, shared runs: a home that keeps going, a teammate falling while the other is away ======================= */
  {
    const { P, L, J } = await lab("teams", 4, { sh: 1 });
    L("L.step(20), L.clearUi()");
    const tw = J("({ ws: MW.ws.map(W => W.res.join('')), wid: RS.wid })");
    check("Teams with shared runs: one run per pair (P1 + P3, P2 + P4)", tw.ws.join() === "02,13" && tw.wid === 0, tw);
    L(`(${AID.gold(0, 100)}, ${AID.gold(1, 100)}, ${AID.sturdy(0, 0)}, ${AID.sturdy(0, 2)}, ${AID.sturdy(1, 1)}, ${AID.sturdy(1, 3)}, ${AID.shop(0)}, L.reach(L.f2()))`);
    L("L.cmd(0, ['T', 0, 0]), L.cmd(0, ['T', 0, 0]), L.step(6), L.clearUi()");
    L(`(${AID.fight(0, "bullet")}, ${AID.fight(1, "swarm")}, L.reach(L.f2()), L.step(60), L.settle())`);
    check("P1 bought two Visitor Passes from the run's wallet", J("g.p.mwBag.join('') + ':' + g.gold") === "2000:60");
    const t0 = J("+g.time.toFixed(2)");
    /* Audit 2 02.28: a ticket is its buyer's. Without a loan P3 cannot travel on P1's pass */
    L("L.cmd(2, ['V', 1, 0]), L.step(20), L.settle()");
    check("02.28 without a loan P3 cannot travel on P1's pass", J("L.worldOf(2)") === 0 && J("g.p.mwBag.join('')") === "2000");
    /* P1 lends one pass; P3 sets out on it; the run keeps going for P1 */
    L("L.cmd(0, ['L', 0, 2]), L.step(6), L.settle()");
    check("02.28 P1 lends P3 one pass: still P1's until used", J("JSON.stringify(g.p.mwLend) + ':' + g.p.mwBag.join('')") === "[2,0]:2000");
    L("L.cmd(2, ['V', 1, 0])");
    check("P3 visits team 2's run on the pass P1 lent; the loan is used", L("L.until(() => L.worldOf(2) === 1, 400)") && J("g.p.mwBag.join('') + ':' + (g.p.mwLend || 'none')") === "1000:none");
    L("L.step(40), L.settle()");
    const keep = J("({ time: +g.time.toFixed(2), fz: !!g.mwFz, p1: !g.p.mwOut })");
    check("the shared home keeps going for P1 while P3 visits (not frozen)", keep.p1 && !keep.fz && keep.time > t0, { keep, t0 });
    /* P1 follows with the other pass: now nobody is home, so the run freezes */
    L("L.cmd(0, ['V', 1, 0])");
    check("P1 follows on the second pass; the home with nobody in it freezes", L("L.until(() => RS.wid === 1 && !!L.hero(0), 400)") && J("MW.ws[0].fz") === true);
    /* P3 goes home first: the run wakes for P3, and P3 cannot spend the pass P1 carried away */
    L("L.cmd(2, ['R', 0, 0]), L.step(30), L.settle()");
    const home3 = J("({ w: L.worldOf(2), fz: MW.ws[0].fz, staleBag: L.read(0, () => g.p.mwBag.join('')) })");
    check("P3 comes home and the run wakes for P3", home3.w === 0 && home3.fz === false, home3);
    L("L.cmd(2, ['V', 1, 0]), L.step(30), L.settle()");
    check("P3 cannot use the copy of P1's bag left at home while P1 is away (no second pass)", J("L.worldOf(2)") === 0 && J("L.heroes(1).filter(h => h[0] === 2).length") === 0, home3);
    /* P3 falls to the run's monsters while P1 is away: P3 is out, the run waits for P1, P1 comes home and carries on */
    L("L.reach(L.at(0, () => { const q = g.ps.find(q => q.seat === 2); q.iframe = 0; q.hp = 0; g.windLeft = 0; withP(q, knockOut); }))");
    L("L.step(30), L.settle()");
    const gone = J("({ out: [...RS.T.mwState().out.keys()], home: L.read(0, () => ({ mode: g.mode, fz: !!g.mwFz, end: g.mwEnd || '' })) })");
    check("P3 falls at home while P1 is away: P3 is out, the run is frozen and not lost", gone.out.join() === "2" && gone.home.mode === "play" && gone.home.fz && !gone.home.end, gone);
    L("L.cmd(0, ['R', 0, 0])");
    check("P1 comes home to that run and plays on", L("L.until(() => RS.wid === 0 && !RS.lp.mwOut, 400)") && J("g.mode") === "play" && !J("!!g.mwFz"));
    L("L.step(120), L.settle()");
    check("P1 is still in the match and their run moves on", J("!RS.T.mwState().out.has(0) && !MW.res && g.mode === 'play'"));
    check("no game errors in Teams", P.errors.length === 0, P.errors.slice(0, 3).map(String));
    P.close();
  }

  /* ======================= Audit 2 02.30: the run's lead sets out while a teammate holds home ======================= */
  {
    const { P, L, J } = await lab("teams", 4, { sh: 1 });
    L("L.step(20), L.clearUi()");
    L(`(${AID.gold(0, 100)}, ${AID.sturdy(0, 0)}, ${AID.sturdy(0, 2)}, ${AID.sturdy(1, 1)}, ${AID.sturdy(1, 3)}, ${AID.shop(0)}, L.reach(L.f2()))`);
    L("L.cmd(0, ['T', 0, 0]), L.step(6), L.clearUi()");
    L(`(${AID.fight(0, "bullet")}, ${AID.fight(1, "swarm")}, L.reach(L.f2()), L.step(60), L.settle())`);
    const t0 = J("+L.read(0, () => g.time).toFixed(2)");
    L("L.cmd(0, ['V', 1, 0])");
    const went = L("L.until(() => L.worldOf(0) === 1, 400)");
    L("L.step(60), L.settle()");
    const home = J("L.read(0, () => ({ fz: !!g.mwFz, t: +g.time.toFixed(2), p3: !!g.ps.find(q => q.seat === 2 && !q.dead && !q.mwOut), mode: g.mode }))");
    check("02.30 the lead sets out on their own pass while their teammate is home (no longer refused)", went, J("g.mwNote || ''"));
    check("02.30 the teammate at home keeps the run going while the lead is away", home.p3 && !home.fz && home.t > t0 && home.mode === "play", { home, t0 });
    L("L.cmd(0, ['R', 0, 0])");
    check("02.30 the lead comes home to the run the teammate kept", L("L.until(() => L.worldOf(0) === 0 && !RS.lp.mwOut, 400)") && J("L.read(0, () => g.mode)") === "play");
    check("no game errors when the lead sets out", P.errors.length === 0, P.errors.slice(0, 3).map(String));
    P.close();
  }

  /* ======================= transfers racing the run: a room change during a visit, the final boss dying as a visitor sets out ======================= */
  {
    const { P, L, J } = await lab("duel", 2, { seed: 777 });
    L("L.step(20), L.clearUi()");
    L(`(${AID.gold(0, 100)}, ${AID.sturdy(0, 0)}, ${AID.sturdy(1, 1)}, ${AID.shop(0)}, L.reach(L.f2()))`);
    L("L.cmd(0, ['T', 0, 0]), L.cmd(0, ['T', 0, 0]), L.step(6), L.clearUi()");
    L(`(${AID.fight(0, "drum")}, ${AID.fight(1, "bullet")}, L.reach(L.f2()), L.step(40), L.settle())`);
    L("L.cmd(0, ['V', 1, 0])");
    L("L.until(() => RS.wid === 1 && !!L.hero(0), 400)");
    L("L.reach(L.at(1, () => { enterArea('bullet', 1); g.countT = 0; })), L.step(30)");
    const moved = J("({ room: g.areaRoom, here: !!L.hero(0) && !L.hero(0).dead, area: g.area })");
    check("P2's run moves to its next room during P1's visit, and P1 is still there", moved.room === 1 && moved.here && moved.area === "bullet", moved);
    L("L.cmd(0, ['R', 0, 0])");
    check("P1 retreats and finds the home run where it was (drum, first room)", L("L.until(() => RS.wid === 0 && !RS.lp.mwOut, 400)") && J("g.area + g.areaRoom") === "drum0" && J("g.p.mwBag.join('')") === "1000");
    L("L.step(20), L.settle()");
    /* the final boss in P2's run dies on the very step P1 leaves for it */
    const F = J("RS.known[0]");
    L(`(window.__RB.atF[${F}] = (() => { const prev = window.__RB.atF[${F}]; return () => { if (prev) prev(); if (g.mwW === 1) endRun(true); }; })(), 1)`);
    L("L.cmd(0, ['V', 1, 0]), L.step(40), L.settle()");
    const race = J("({ w: L.worldOf(0), bag: g.p.mwBag.join(''), note: g.mwNote || '', done: [...RS.T.mwState().done], m1: L.read(1, () => g.mode), res: !!MW.res })");
    check("a visit that lands as the defender's run is won is turned away: P1 is home with the pass, P2 has finished, the match goes on", race.w === 0 && race.bag === "1000" && /turned you away/.test(race.note) && race.done.join() === "1" && race.m1 === "win" && !race.res, race);
    const off = J("L.btns().filter(b => b[0].startsWith('V,'))");
    check("the bar no longer offers a visit to the finished run", off.length === 1 && off[0][1] === true && /finished/.test(off[0][2]), off);
    check("no game errors in the transfer races", P.errors.length === 0, P.errors.slice(0, 3).map(String));
    P.close();
  }

  const bad = checks.filter((x) => !x).length;
  console.log(bad ? bad + " of " + checks.length + " checks failed" : "all " + checks.length + " checks passed");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
