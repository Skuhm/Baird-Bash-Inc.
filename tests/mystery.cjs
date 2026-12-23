/* Task 13 check (BBI-Claude-Tasks-10-18.md, BBI-Planning-3-Handoff.md section 13): Mystery Nodes and lasting decisions inside the game, in jsdom.
   The ? stop (quiet hub, mat, screen, Leave keeps the choice open, the same entry on return, number keys), the delivery Contract (a Charm and
   its slot held, closed to new Charms, swaps, trades and Lost & Found; delivered at a Utility Closet in time; cancelled from the pause screen;
   returned at the run's end), the Whistleblower's folder (extra damage only against its Director, settled there once; sold when the route leaves
   that Director behind), the elevator Discovery (HP cost, a real Mastery or Inspiration pick, a discovery saved with the profile and kept after a
   reload), a temporary effect's expiry through real stop settlement, old saves without Mystery records, and a solo map run entering a ? Node.
   Entries are forced by giving the profile every other entry as seen (the draw prefers unseen ones). Game time is stepped; rendering is stubbed.
   Run: NODE_PATH=<folder with jsdom and three@0.128.0> node tests/mystery.cjs [index.html] */
"use strict";
const fs = require("fs"),
  path = require("path");
const { makePage, sleep } = require("./net-lab.cjs");
const file = process.argv[2] || path.join(__dirname, "..", "index.html");
const html = fs
  .readFileSync(file, "utf8")
  .replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK");

const HELP = `window.MY = (() => {
  function drive(n) { for (let i = 0; i < n; i++) { if (g.mode !== 'play') return; update(STEP); } }
  function onMat() { const p = g.p; p.x = STALL.x; p.z = STALL.z; g.onMat = false; drive(1); }
  function offMat() { const p = g.p; p.x = 0; p.z = 0; drive(2); }
  function fresh(route) { routeRun(1, route); if (g.ui === 'pick') choose(0); g.trans = 0; return g.route; }
  // the next Mystery draw will be this entry: every other entry counts as seen
  function force(id) { const p = mysProf(); for (const e of Mystery.ENTRIES) p.seen[e] = e === id ? 0 : Math.max(1, p.seen[e] | 0); for (const e of Mystery.ENTRIES) if (e !== id && p.seen[e] < 1) p.seen[e] = 1; p.seen[id] = 0; }
  function next(i) { stopSettle(true); enterStop(i); g.trans = 0; }
  return { drive, onMat, offMat, fresh, force, next };
})(); 'ok'`;

(async () => {
  const p = await makePage(file, "mystery", { html });
  const ev = (c) => p.ev(c);
  const J = (c) => JSON.parse(ev("JSON.stringify((() => {" + c + "})())"));
  const fails = [];
  const check = (name, ok, info) => {
    console.log((ok ? "PASS " : "FAIL ") + name + (info !== undefined ? " " + JSON.stringify(info) : ""));
    if (!ok) fails.push(name);
  };
  await sleep(300);
  ev(HELP);

  /* ---------- 1. the ? stop and the delivery Contract ---------- */
  // Mystery, Crucible Assignment, Utility Closet, Director (Barrage Halls), the Chairman
  const R1 = `{ stops: [{ t: 'mystery', id: 'q1', seed: 11, next: [1] }, { t: 'stretch', z: 'crucible', n: 3, id: 's1', next: [2] }, { t: 'merchant', id: 'c1', next: [3] },
    { t: 'boss', z: 'bullet', id: 'd1', next: [4] }, { t: 'chair', id: 'ch' }], hub: true, test: true }`;
  const a1 = J(`MY.fresh(${R1}); MY.force('delivery'); g.charms = ['prism', 'whet', null, 'giant', null]; g.gold = 20;
    enterStop(0); g.trans = 0;
    const o = { stage: g.stage, scene: g.scene, doors: g.doors.map(d => d.kind + ':' + d.stop), sign: $('signs').textContent, foes: g.enemies.filter(e => !e.dead).length,
      door: stopDoor(0).rule, line: routeLine() };
    MY.onMat(); o.ui = g.ui; o.title = $('myTitle').textContent; o.kind = $('myKind').textContent; o.cards = $('myOpts').children.length;
    o.labels = Array.from($('myOpts').children).map(b => b.querySelector('.n').textContent);
    $('myLeave').click(); o.afterLeave = g.ui; o.open = mys().visits[svcVisit()].pick;          // Leave closes; the choice stays open
    MY.offMat(); MY.onMat(); o.again = $('myTitle').textContent; o.seen = mysProf().seen.delivery;  // the same entry on return, counted once
    document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Digit1' }));                       // number key 1: carry the package
    o.picked = mys().visits[svcVisit()].pick; o.charms = g.charms.slice(); o.held = mysHeld(); o.free = freeSlot(); o.empty = emptySlots();
    o.note = $('myNote').textContent; o.fx = $('myFx').textContent;
    o.place = placeCharm('eye'); o.charms2 = g.charms.slice();                                    // a new Charm goes past the held slot
    g.ui = null; showScreen(null);
    return o;`);
  check("? stop: a quiet hub with the mat and one door on, named Mystery, outside the route's count", a1.stage === "mystery" && a1.scene === "hub" && a1.doors.join() === "stop:1" && /MYSTERY \?/.test(a1.sign) && a1.foes === 0 && /^Mystery/.test(a1.door) && /Mystery/.test(a1.line), a1);
  check("the mat opens one short screen: title, category, its options and Walk away", a1.ui === "mys" && a1.title === "Interoffice Delivery" && /CONTRACT/.test(a1.kind) && a1.cards === 2 && /Carry it \(deposit: Whetted\)/.test(a1.labels[0]) && a1.labels[1] === "Walk away", a1);
  check("Leave closes and keeps the choice open; stepping back on shows the same entry, counted once in the profile", a1.afterLeave === null && a1.open === null && a1.again === "Interoffice Delivery" && a1.seen === 1, a1);
  check("carry: the cheapest Charm (Whetted, slot 2) is held with its slot; free and empty slot counts skip it; a new Charm goes to slot 3",
    a1.picked === "carry" && a1.charms[1] === null && a1.held.join() === "1" && a1.free === 2 && a1.empty === 2 && a1.place === 2 && a1.charms2[2] === "eye" && /held as the deposit/.test(a1.note) && /Package/.test(a1.fx), a1);

  const a2 = J(`const o = {};
    // the held slot refuses a swap in the shop, a trade offer lists no empty slot, Lost & Found waits for the deposit
    g.ui = 'shop'; g.stock = g.stock || []; g.sel = 0; tapSlot(1); o.swap = g.charms[1]; o.prismStill = g.charms[0]; g.ui = null; g.sel = -1;
    g.charms[4] = 'apex'; o.trade = (() => { takeCharmCard('charm', CH['fresh']); const n = $('cards').children.length; const ui = g.ui; g.ui = null; showScreen(null); return { ui, n }; })();
    const k = lfGrant('lfx'); o.lf = lostFoundOpen(k);
    // the pause screen lists the commitment with a Cancel button
    pauseGame(); o.pause = $('pauseBuild').textContent; o.cancelBtn = !!$('pauseBuild').querySelector('[data-mysx]'); resumeGame();
    // settle the ? and the Assignment, then enter the Utility Closet: delivered in time
    const g0 = g.gold; MY.next(1); o.at1 = mysHeld().join(); MY.next(2);
    o.charms = g.charms.slice(); o.gold = g.gold - g0; o.state = mys().fx[0].state; o.held = mysHeld().length; o.msg = g.mysMsg;
    const again = Mystery.arrive(mys(), mysCtx()); o.twice = again.apply.length;
    return o;`);
  check("the held slot stays closed: no swap into it, a full row's trade offer has no empty-slot card, Lost & Found waits", a2.swap === null && a2.prismStill === "prism" && a2.trade.ui === "pick" && a2.trade.n === 3 && a2.lf === false, a2);
  check("pause lists the running Contract with a Cancel button", /Package for the Utility Closet/.test(a2.pause) && a2.cancelBtn, a2);
  check("delivered at the Utility Closet in time: Whetted back in its own slot, +30 gold, settled once", a2.at1 === "1" && a2.charms[1] === "whet" && a2.gold === 30 && a2.state === "done" && a2.held === 0 && a2.twice === 0 && /Delivered/.test(a2.msg), a2);

  const a3 = J(`MY.fresh(${R1}); MY.force('delivery'); g.charms = ['prism', 'whet', null, null, null]; enterStop(0); g.trans = 0; MY.onMat(); mysDo('carry'); leaveMystery();
    const o = { held: mysHeld().join() };
    pauseGame(); $('pauseBuild').querySelector('[data-mysx]').click(); o.after = g.charms.slice(); o.held2 = mysHeld().length; o.state = mys().fx[0].state; o.btn = !!$('pauseBuild').querySelector('[data-mysx]'); resumeGame();
    // a second run: carry, then the run ends with the package still out
    MY.fresh(${R1}); MY.force('delivery'); g.charms = [null, 'whet', null, null, null]; enterStop(0); g.trans = 0; MY.onMat(); mysDo('carry'); leaveMystery();
    o.out = g.charms.slice(); endRun(false); o.end = g.charms.slice(); o.endState = mys().fx[0].state;
    return o;`);
  check("cancel from the pause screen: Whetted back at once, nothing paid, the button gone", a3.held === "1" && a3.after[1] === "whet" && a3.held2 === 0 && a3.state === "cancelled" && !a3.btn, a3);
  check("the run ends with the package out: the deposit comes back before the result", a3.out[1] === null && a3.end[1] === "whet" && a3.endState === "void", a3);

  /* Audit 2 P1: a deposit whose Charm was reacquired meanwhile, or with every slot full, comes back at its sale value (with the Reclaim cap),
     never at the full shop price; cancelling again pays nothing more */
  const dp = J(`MY.fresh(${R1}); MY.force('delivery'); g.charms = ['prism', 'whet', null, null, null]; enterStop(0); g.trans = 0; MY.onMat(); mysDo('carry'); leaveMystery();
    const sale = sellValue('whet'), shop = Math.max(1, Math.round(CH.whet.cost * TUNE.priceMul)); g.charms[0] = 'whet';   /* the same Charm again, from a pick during the delivery */
    const g0 = g.gold, id = mys().fx[0].id; const first = mysCancel(id); const dup = g.gold - g0; const again = mysCancel(id); const dup2 = g.gold - g0;
    MY.fresh(${R1}); MY.force('delivery'); g.charms = ['prism', 'whet', null, null, null]; enterStop(0); g.trans = 0; MY.onMat(); mysDo('carry'); leaveMystery();
    g.svc = Object.assign({}, svc(), { cap: { whet: 2 } }); const capped = sellValue('whet');
    for (let i = 0; i < g.charms.length; i++) if (!g.charms[i]) g.charms[i] = 'eye';   /* every slot full, its own one too (a slot count that shrank, or a damaged save) */
    const g1 = g.gold; mysCancel(mys().fx[0].id); const full = g.gold - g1;
    return { sale, shop, first, dup, again, dup2, capped, full, msg: g.mysMsg || '' };`);
  check("a deposit reacquired meanwhile comes back at its sale value, not the shop price; a second cancel pays nothing",
    dp.first && dp.dup === dp.sale && dp.dup < dp.shop && !dp.again && dp.dup2 === dp.dup, dp);
  check("with no free slot it comes back at its sale value under the Reclaim cap", dp.full === dp.capped && dp.capped < dp.sale, dp);

  /* ---------- 2. the Whistleblower's folder ---------- */
  const a4 = J(`MY.fresh(${R1}); MY.force('whistle'); enterStop(0); g.trans = 0; MY.onMat();
    const o = { title: $('myTitle').textContent, text: $('myText').textContent, labels: Array.from($('myOpts').children).map(b => b.querySelector('.n').textContent) };
    o.take = mysDo('take'); leaveMystery(); o.cast = mysProf().cast.whistle && mysProf().cast.whistle.n;
    o.poolHere = mysPool(true);
    MY.next(1); MY.next(2); o.poolClosetBoss = mysPool(true); MY.next(3);
    o.stage = g.stage; o.poolBoss = mysPool(true); o.poolFoe = mysPool(false);
    // the hit itself: the same strike against a boss foe, with and without the folder
    const e = { boss: true, hp: 100, maxHp: 100 }; const PR0 = PR; PR = () => 1;
    try { const a = calcHit('slash', e, 10).mult; const keep = g.mys; g.mys = Mystery.blankRun(g.runId); const b = calcHit('slash', e, 10).mult; g.mys = keep; o.mult = [a, b]; } finally { PR = PR0; }
    stopSettle(true); o.state = mys().fx[0].state; o.after = mysPool(true);
    return o;`);
  check("the Whistleblower names the Director ahead (Director of Barrage Halls) and offers take, report or walk away", a4.title === "The Whistleblower" && /Director/.test(a4.text) && a4.labels.join("|") === "Take the folder|Report them to HR|Walk away", a4);
  check("the folder pays off later: +25% only while fighting its Director, nothing before or against other foes; settled there once",
    a4.take && a4.cast === 1 && a4.poolHere === 0 && a4.poolClosetBoss === 0 && a4.stage === "route" && a4.poolBoss === 0.25 && a4.poolFoe === 0 && Math.abs(a4.mult[0] - a4.mult[1] - 0.25) < 1e-9 && a4.state === "done" && a4.after === 0, a4);

  // a fork: two Assignments lead to two different Directors. Take the folder, then go the other way
  const R2 = `{ stops: [{ t: 'mystery', id: 'q1', seed: 3, next: [1, 2] }, { t: 'stretch', z: 'crawl', n: 3, id: 'sa', next: [3] }, { t: 'stretch', z: 'drum', n: 3, id: 'sb', next: [4] },
    { t: 'boss', z: 'bullet', id: 'da', next: [5] }, { t: 'boss', z: 'vault', id: 'db', next: [5] }, { t: 'chair', id: 'ch' }], hub: true, test: true }`;
  const a5 = J(`MY.fresh(${R2}); MY.force('whistle'); enterStop(0); g.trans = 0; MY.onMat(); mysDo('take'); leaveMystery();
    const f = mys().fx[0], o = { tgt: f.tgt }; const away = f.tgt === 'da' ? 2 : 1;
    const g0 = g.gold; stopSettle(true); o.afterQ = mys().fx[0].state; enterStop(away); g.trans = 0; stopSettle(true);
    o.state = mys().fx[0].state; o.gold = g.gold - g0; o.msg = g.mysMsg; o.trapped = mysHeld().length;
    return o;`);
  check("invalid target: going the other way leaves the folder's Director behind; the folder sells for 12 gold, nothing trapped",
    ["da", "db"].includes(a5.tgt) && a5.afterQ === "active" && a5.state === "void" && a5.gold === 12 && /out of reach/.test(a5.msg) && a5.trapped === 0, a5);

  /* ---------- 3. the elevator: a lasting discovery ---------- */
  const a6 = J(`MY.fresh(${R1}); MY.force('elevator'); g.p.hp = g.p.maxHp; enterStop(0); g.trans = 0; MY.onMat();
    const o = { known: Array.from($('myOpts').children).some(b => /floor you found/.test(b.textContent)), hp0: g.p.hp };
    o.ride = mysDo('ride'); o.hp = g.p.hp; o.queue = g.queue.slice(); leaveMystery(); o.ui = g.ui; o.pickTitle = $('pickTitle').textContent;
    choose(0); o.ui2 = g.ui;
    o.disc = mysProf().disc.elevator; const saved = JSON.parse(localStorage.getItem(SAVE_KEY)); o.saved = saved && saved.mys && saved.mys.disc.elevator;
    // a reload of the profile: the discovery is still there; the next run's elevator offers the safe ride
    META.mys = null; mergeSave(saved); o.reloaded = mysProf().disc.elevator;
    MY.fresh(${R1}); MY.force('elevator'); enterStop(0); g.trans = 0; MY.onMat();
    o.next = Array.from($('myOpts').children).map(b => b.querySelector('.n').textContent);
    const hp1 = g.p.hp; o.safe = mysDo('known'); o.safeHp = g.p.hp === hp1; leaveMystery(); if (g.ui === 'pick') choose(0);
    return o;`);
  check("elevator ride: the drop costs 10% max HP, then a real Mastery or Inspiration pick opens when you leave", !a6.known && a6.ride && a6.hp0 - a6.hp === Math.round(a6.hp0 * 0.1) && a6.queue.join() === "gift" && a6.ui === "pick" && a6.ui2 !== "pick", a6);
  check("the discovery is saved with the profile, survives a reload, and the next run offers the safe ride", a6.disc === 1 && a6.saved === 1 && a6.reloaded === 1 && a6.next.includes("Ride to the floor you found") && a6.safe && a6.safeHp, a6);

  /* ---------- 4. temporary effects through real stops, old saves, a map run ---------- */
  const a7 = J(`MY.fresh(${R1}); MY.force('wheel'); enterStop(0); g.trans = 0;
    // a temporary buff as the prize wheel or raffle makes it (made at this Node, through the next two Nodes)
    const run = mys(); run.n++; run.fx.push({ id: 'x' + run.n, e: 'wheel', opt: 'spin', kind: 'temp', state: 'active', made: g.route.done.length, due: g.route.done.length + 3, tk: 'dmg', tgt: null, val: 0.15, pre: [], held: null, pay: [], comp: [], why: 'Prize wheel: +15% damage' });
    const o = { here: mysPool(false) }; MY.next(1); o.s1 = mysPool(false); MY.next(2); o.c1 = mysPool(false); MY.next(3); o.d1 = mysPool(false); o.state = mys().fx[0].state; o.msg = g.mysMsg;
    // an old save (no Mystery record) and an old hero build (no ledger): both start clean
    META.mys = null; mergeSave({ total: META.total, shards: META.shards, ups: {}, wk: META.wk }); o.oldProf = JSON.stringify(mysProf());
    g.mys = undefined; o.oldRun = mys().run === String(g.runId) && mys().fx.length === 0;
    return o;`);
  check("a temporary effect lasts through the next two Nodes and expires on the third, through real stop settlement", a7.here === 0.15 && a7.s1 === 0.15 && a7.c1 === 0.15 && a7.d1 === 0 && a7.state === "expired" && /wore off/.test(a7.msg), a7);
  check("old saves: a profile without a Mystery record and a build without a ledger both start clean", a7.oldProf === JSON.stringify({ v: 1, seen: {}, disc: {}, cast: {}, done: [] }) && a7.oldRun, a7);

  const a8 = J(`// a seeded solo map; walk the shortest legal way to its first ? Node, settling each stop on the way (fights included, unplayed)
    // (the first seed whose way there holds at most one Assignment: the second one opens on its time clock, which this walk does not play)
    let R, i, way;
    for (let n = 1; n < 40; n++) {
      R = CampaignMap.forGame({ runId: 'mq' + n, wins: 0 }); i = -1; way = []; const prev = {}, q = R.first.slice(); R.first.forEach(x => { prev[x] = -1; });
      while (q.length && i < 0) { const x = q.shift(); if (R.stops[x].t === 'mystery') { i = x; break; } for (const y of R.stops[x].next || []) if (!(y in prev)) { prev[y] = x; q.push(y); } }
      for (let x = i; x >= 0; x = prev[x]) way.unshift(x);
      if (i >= 0 && way.length > 1 && way.filter(x => R.stops[x].t === 'stretch').length < 2) break;
    }
    MY.fresh(R); const o = { found: i >= 0, way: way.map(x => R.stops[x].t) }; let ok = true;
    for (const x of way.slice(0, -1)) { ok = enterStop(x, mapFrom()) && ok; g.trans = 0; stopSettle(true); }
    o.walk = ok; o.stale = enterStop(i, 'n0.0'); const from = mapFrom(); o.enter = enterStop(i, from); g.trans = 0;
    o.stage = g.stage; o.cur = g.route.cm.run.cur === R.stops[i].id; o.look = mapLook(g.route.cm.map.nodes[R.stops[i].id]).name;
    o.svgQ = /<text[^>]*>\\?<\\/text>/.test(CampaignMap.svg(g.route.cm.map, g.route.cm.run, mapLook)); o.key = /\\? Mystery/.test($('pmKey').textContent);
    MY.onMat(); o.ui = g.ui; o.title = $('myTitle').textContent; leaveMystery();
    const shared = CampaignMap.forGame({ runId: 'mq0', wins: 0, shared: true }); o.shared = shared.stops.some(s => s.t === 'mystery');
    return o;`);
  check("a solo map run: a ? Node is a legal choice (a stale door is refused), entered through the map's run state, drawn as ?, and opens its Mystery", a8.found && a8.walk && a8.stale === false && a8.enter && a8.stage === "mystery" && a8.cur && a8.look === "Mystery" && a8.svgQ && a8.key && a8.ui === "mys" && a8.title.length > 0, a8);
  check("shared (co-op and online) maps hold ? Nodes too since Task 17 (each hero gets their own entry)", a8.shared === true, a8);

  /* ---------- 5. Task 12's Corporate Restructuring respects running Mystery effects ---------- */
  const a9 = J(`const R = CampaignMap.forGame({ runId: 'mq7', wins: 0 }); MY.fresh(R); const cm = g.route.cm, N = cm.map.nodes;
    const tgt = cm.map.fights.find(id => N[id].kind === 'main');                      // a Director ahead
    const free = CampaignMap.GAME_CATALOG.mains.find(b => !Object.keys(N).some(id => N[id].kind === 'main' && N[id].boss === b));
    const run = mys(); run.n++; run.fx.push({ id: 'x' + run.n, e: 'whistle', opt: 'take', kind: 'payoff', state: 'active', made: 0, due: null, tk: 'boss', tgt, val: 0.25, pre: ['reach:' + tgt], held: null, pay: [], comp: [{ k: 'gold', n: 12 }], why: 'Folder on ' + mysName(tgt) });
    const o = { free };
    const r1 = CampaignMap.restructure(cm.map, cm.run, { k: 'boss', id: tgt, to: free }, { checks: ROUTE_GUARDS }); o.refused = r1.ok === false; o.why = r1.why;
    g.mys.fx[0].state = 'done';                                                        // once the folder is spent, the same change is allowed
    const r2 = CampaignMap.restructure(cm.map, cm.run, { k: 'boss', id: tgt, to: free }, { checks: ROUTE_GUARDS }); o.allowed = !!r2.ok;
    o.after = ROUTE_AFTER.length >= 1;
    return o;`);
  check("Corporate Restructuring is refused while a folder names that Director, allowed once it is spent; targets are rechecked after a change", a9.refused && a9.why === "a folder you carry names that Director" && a9.allowed && a9.after, a9);

  check("no page errors", p.errors.length === 0, p.errors.slice(0, 5));
  console.log(fails.length ? "\nFAILED: " + fails.length + "\n" + fails.join("\n") : "\nall passed");
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
