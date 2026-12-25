/* Task 14 check (BBI-Claude-Tasks-10-18.md, BBI-Planning-3-Handoff.md section 14, Audit 2 items 14.01 to 14.22): Wagers, Overtime and
   Performance Reviews inside the game, in jsdom. Game time is stepped by the test; rendering is stubbed; fights are won or lost by the test.
   Part 1 (one page, solo): Wager cards in a first Room, the Room held while they show, accept, win, lose, a hit, the Room's own kills,
   time-out, reload, one offer per Assignment, offers matching each zone's Rooms, an impossible pick refused; Overtime on a real map
   (door preview, the time clock, its gate before the first Assignment, ordinary and Overtime shifts, danger, health, pay, the bonus
   pick once) and each zone's change against the ordinary shift; Reviews (gate, door, the three bespoke examples, pay once); Discovery
   unlocking combinations, a contradiction refused; the profile record saved and migrated.
   Part 2 (co-op lab, two seats on one shared run): the time clock is a ballot under the door-vote rules (host ordinary, guest
   Overtime: the guest's side wins the 1-1 split), and a Wager settles per hero into that hero's own wallet.
   Run: NODE_PATH=<folder with jsdom and three@0.128.0> node tests/risk.cjs [index.html]   (ONLY=solo or ONLY=coop runs one part) */
"use strict";
const fs = require("fs"),
  path = require("path");
const { makePage, sleep } = require("./net-lab.cjs");
const file = process.argv[2] || path.join(__dirname, "..", "index.html");
const ONLY = process.env.ONLY || "";
const html = fs
  .readFileSync(file, "utf8")
  .replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK");

const HELP = `window.RK = (() => {
  function settleUi() { let n = 0; while (g.ui && n++ < 40) { if (g.ui === 'pick') choose(0); else if (g.ui === 'shop') leaveShop(); else if (g.ui === 'break') leaveBreak(); else if (g.ui === 'mys') leaveMystery(); else if (g.ui === 'rnd' || g.ui === 'lounge') { g.ui = null; showScreen(null); } else break; } }
  function drive(n, keepHp) { for (let i = 0; i < n; i++) { if (g.mode !== 'play') return; settleUi(); if (keepHp !== false && g.p) g.p.hp = g.p.maxHp; update(STEP); } }
  function inRoom() { return g.trans <= 0 && !g.roomDone && (g.scene === 'area' || g.scene === 'room' || g.scene === 'boss'); }
  function settle(max) { for (let i = 0; i < (max || 900); i++) { if (g.wgOffer && g.trans <= 0) return; drive(1); if (g.mode !== 'play' || (g.trans <= 0 && (inRoom() || g.scene === 'hub' || g.rdoors))) return; } }
  function winRoom() {
    if (g.scene === 'area') areaRoomEnd(true);
    else if (g.scene === 'boss') { const b = boss(); if (b && !b.dead) bossDie(b); }
    else roomEnd(true);
  }
  function waitOut(max) { for (let i = 0; i < (max || 1800); i++) { drive(1); if (g.rdoors || g.mode !== 'play' || (g.trans <= 0 && !g.roomDone && i > 2)) return; } }
  function fresh(route) { routeRun(1, route); settleUi(); g.trans = 0; return g.route; }
  function enter(i, rv) { g.trans = 0; const ok = enterStop(i, g.route.cm ? g.route.cm.run.at : undefined, rv); g.trans = 0; return ok; }
  /* walk a real map run toward node target, winning every fight and declining every Wager; stops once target is entered */
  function goTo(target) {
    const cm = () => g.route.cm, map = cm().map, N = map.nodes, c = {};
    for (let i = map.rows.length - 1; i >= 0; i--) for (const id of map.rows[i]) c[id] = id === target || N[id].next.some(t => c[t]);
    const sid = d => g.route.stops[d.stop].id;
    let guard = 0; settleUi(); settle();
    while (g.mode === 'play' && guard++ < 400) {
      const run = cm().run;
      if (run.cur === target) { return true; }
      settleUi(); if (g.wgOffer) wgDecline();
      if (g.scene === 'hub' && g.trans <= 0) {
        if (g.stage === 'clock') { startTrans(() => hubGo(g.doors.find(d => d.ot === 0))); settle(); continue; }
        const d = (g.doors || []).filter(d => d.kind === 'stop' && !d.rv).find(d => c[sid(d)]); if (!d) return false;
        startTrans(() => { stopSettle(); enterStop(d.stop, d.from); }); settle();
      } else if (inRoom()) {
        winRoom(); waitOut(); if (g.mode !== 'play') break;
        if (g.rdoors) { const st = g.rdoors.filter(d => d.kind === 'stop'); const d = st.length ? st.find(d => c[sid(d)]) : g.rdoors[0]; if (!d) return false; takeDoor(d); settle(); } else settle();
      } else if (g.rdoors && g.trans <= 0) { const st = g.rdoors.filter(d => d.kind === 'stop'); const d = st.length ? st.find(d => c[sid(d)]) : g.rdoors[0]; if (!d) return false; takeDoor(d); settle(); }
      else drive(1);
    }
    return false;
  }
  /* win the current Assignment's Rooms one by one; returns the reward queue seen after the last one */
  function finishStretch() {
    const S = curStop(); let guard = 0, last = null;
    while (curStop() === S && guard++ < 8) {
      if (g.wgOffer) wgDecline();
      if (!inRoom()) { drive(1); continue; }
      winRoom(); last = g.queue.slice(); waitOut();
      if (g.rdoors && g.rdoors.length && g.rdoors[0].kind !== 'stop') { takeDoor(g.rdoors[0]); settle(); } else break;
    }
    return last;
  }
  /* through the door to the next stop (the room's stop door, or the hub's gate), then into its first Room */
  function onward() {
    for (let k = 0; k < 600 && g.trans > 0; k++) drive(1);
    settleUi();
    if (g.rdoors && g.rdoors.length) { const d = g.rdoors.find(d => d.kind === 'stop') || g.rdoors[0]; takeDoor(d); }
    else if (g.scene === 'hub') { const d = (g.doors || []).find(d => d.kind === 'stop' && !d.rv); if (d) startTrans(() => hubGo(d)); }
    settle();
  }
  function blankProfile() {
    try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem('bbi_route'); } catch (e) {}
    Object.assign(META, { shards: 0, total: 0, runs: 0, wins: 0, best: 0, ups: {}, ended: [] });
    META.wk = wkBlank(); WK_DONE.clear(); WK_FAIL = 0;
    META.risk = OptionalRisk.bookBlank(); META.disc = CampaignSecrets.blank(); META.mys = Mystery.normProf(null);
  }
  return { settleUi, drive, inRoom, settle, winRoom, waitOut, fresh, enter, goTo, finishStretch, onward, blankProfile };
})(); 'ok'`;

const fails = [];
const check = (name, ok, info) => {
  console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 1400)));
  if (!ok) fails.push(name);
};

async function solo() {
  const p = await makePage(file, "risk", { html });
  const ev = (c) => p.ev(c);
  const J = (c) => JSON.parse(ev("JSON.stringify((() => {" + c + "})())"));
  await sleep(300);
  ev(HELP);

  /* ---------- 1. Wagers in the Crawl (a fresh profile: no unlock needed) ---------- */
  const CR = `{ stops: [{ t: 'stretch', z: 'crawl', n: 3, id: 'a1', next: [1] }, { t: 'stretch', z: 'crawl', n: 3, id: 'a2', next: [2] }, { t: 'stretch', z: 'crawl', n: 3, id: 'a3', next: [3] }, { t: 'chair' }], hub: true, test: true }`;
  const w1 = J(`RK.blankProfile(); RK.fresh(${CR}); g.gold = 40; RK.enter(0);
    const o = { stage: g.stage, scene: g.scene, offer: g.wgOffer ? g.wgOffer.list.map(c => c.id) : null, held: g.wgOffer ? g.wgOffer.held.map(h => h.id + ':' + h.why) : null,
      shown: !$('wager').classList.contains('hidden'), cards: $('wgCards').children.length, text: $('wgCards').textContent, note: $('wgNote').textContent };
    const c0 = g.countT, t0 = g.roomT, f0 = g.enemies.filter(e => !e.dead).map(e => [Math.round(e.x * 100), Math.round(e.z * 100)]).join();
    RK.drive(90); o.held90 = g.countT === c0 && g.roomT === t0 && g.enemies.filter(e => !e.dead).map(e => [Math.round(e.x * 100), Math.round(e.z * 100)]).join() === f0;
    const gold0 = g.gold; o.took = wgPick('flawless'); o.goldAfterStake = gold0 - g.gold; o.on = g.p.wg && g.p.wg.on ? g.p.wg.on.ids : null; o.hidden = $('wager').classList.contains('hidden');
    RK.drive(80); o.started = g.countT <= 0 && g.roomT > 0;
    const g1 = g.gold; RK.winRoom(); const log = g.wgLog[g.wgLog.length - 1]; o.log = log; o.paidIn = g.gold - g1;
    const g2 = g.gold, n2 = g.wgLog.length; wgRoomEnd(true); o.replay = { gold: g.gold - g2, logs: g.wgLog.length - n2 };
    RK.waitOut(); if (g.rdoors) { takeDoor(g.rdoors[0]); RK.settle(); }
    o.secondRoom = { inRoom: RK.inRoom(), step: g.step, offer: !!g.wgOffer };
    return o;`);
  check("14.01 a fresh profile is offered a Wager in its first Room: Spotless and Deadline in a Crawl brawl, cards shown",
    w1.scene === "room" && JSON.stringify(w1.offer) === '["flawless","deadline"]' && w1.shown && w1.cards === 2, w1);
  check("14.03 each card shows the goal, the stake, the return and what losing costs, before accepting",
    /STAKE 10 GOLD/.test(w1.text) && /Take no hits/.test(w1.text) && /45 seconds/.test(w1.text) && /25 gold back/.test(w1.text) && /gold is gone/.test(w1.text), w1.text);
  check("while the cards show, the Room waits: its countdown, clock and foes are held", w1.held90, w1);
  check("14.04 accepting takes the stake from your own wallet and puts the Wager on; the Room then starts",
    w1.took && w1.goldAfterStake === 10 && JSON.stringify(w1.on) === '["flawless"]' && w1.hidden && w1.started, w1);
  check("winning the Room with no hits pays 25 gold back into your wallet, settled once (a replayed settlement pays nothing)",
    w1.log && w1.log.pay === 25 && w1.log.res.join() === "flawless:won" && w1.paidIn >= 25 && w1.replay.gold === 0 && w1.replay.logs === 0, w1);
  check("one offer per Assignment: the second Room of the same Assignment shows none", w1.secondRoom.inRoom && !w1.secondRoom.offer, w1.secondRoom);

  const w2 = J(`RK.finishStretch(); RK.onward();
    const o = { at: g.route.at, offer: g.wgOffer ? g.wgOffer.list.map(c => c.id) : null };
    const gold0 = g.gold; o.took = wgPick('deadline'); o.stake = gold0 - g.gold;
    RK.drive(80); g.roomT = 46; const g1 = g.gold, n = g.wgLog.length; RK.winRoom(); o.log = g.wgLog[n]; o.back = g.gold - g1;
    RK.waitOut(); if (g.rdoors) { takeDoor(g.rdoors[0]); RK.settle(); }
    return o;`);
  check("a new Assignment offers again; a Deadline missed (46 s for 45) loses the stake and pays nothing",
    w2.at === 1 && w2.offer && w2.took && w2.stake === 10 && w2.log && w2.log.pay === 0 && w2.log.res.join() === "deadline:lost", w2);

  const w3 = J(`RK.finishStretch(); RK.onward();
    const o = { at: g.route.at, offer: !!g.wgOffer };
    const c0 = g.countT; RK.drive(Math.round(WG_WAIT / STEP) + 4);
    o.timedOut = !g.wgOffer && $('wager').classList.contains('hidden'); o.counting = g.countT < c0 || g.roomT > 0; o.wg = !!(g.p.wg && g.p.wg.on);
    return o;`);
  check("no answer: after the wait the cards close and the Room starts with no Wager", w3.at === 2 && w3.offer && w3.timedOut && w3.counting && !w3.wg, w3);

  /* a hit, a reload, the Room's own kills */
  const w4 = J(`RK.blankProfile();
    const out = {};
    RK.fresh(${CR}); g.gold = 50; RK.enter(0); wgPick('flawless'); RK.drive(80);
    g.p.iframe = 0; g.p.dashI = 0; hurtPlayer(1, g.p.x + 0.5, g.p.z, false, g.p); out.hits = g.p.rkHits; RK.winRoom(); out.hit = g.wgLog[g.wgLog.length - 1];
    RK.fresh(${CR}); g.gold = 50; RK.enter(0); wgPick('flawless'); RK.drive(80);
    const saved = JSON.stringify(g.p.wg); g.p.wg = OptionalRisk.clean(JSON.parse(saved)); const g1 = g.gold; RK.winRoom(); out.reload = g.wgLog[g.wgLog.length - 1];
    const g2 = g.gold; g.p.wg = OptionalRisk.clean(JSON.parse(saved)); g.p.wg.paid = g.p.wg.paid.concat([wgKey()]); wgRoomEnd(true); out.reloadTwice = g.gold - g2;
    const CU = "{ stops: [{ t: 'stretch', z: 'crucible', n: 3, id: 'c1', next: [1] }, { t: 'chair' }], hub: true, test: true }";
    let tries = 0, ok = false;
    while (tries++ < 12 && !ok) { RK.fresh(eval('(' + CU + ')')); g.gold = 50; RK.enter(0); ok = !!(g.wgOffer && g.wgOffer.list.find(c => c.id === 'hazard')); if (!ok && g.wgOffer) wgDecline(); }
    out.crucible = { design: g.areaRoom, offer: g.wgOffer ? g.wgOffer.list.map(c => c.id) : null, tries };
    if (ok) {
      wgPick('hazard'); RK.drive(240);
      const foes = g.enemies.filter(e => !e.dead && !(e.spawnT > 0));
      while (foes.length < 4) foes.push(spawnEnemy('cr_mite', foes.length - 2, 2, 0));
      for (let k = 0; k < 3; k++) eKill(foes[k]);
      kill(foes[3]);   // a foe the player beat does not count
      out.env = g.rkEnv; RK.winRoom(); out.hazard = g.wgLog[g.wgLog.length - 1];
    }
    return out;`);
  check("Spotless is lost when you take a hit in the Room", w4.hits === 1 && w4.hit && w4.hit.res.join() === "flawless:lost" && w4.hit.pay === 0, w4);
  check("a Wager saved and reloaded mid-Room settles once after the reload", w4.reload && w4.reload.pay === 25 && w4.reloadTwice === 0, w4);
  check("Workplace Hazard: offered where the Room beats foes (the Crucible), counts only foes the Room itself beat, and pays at 3",
    w4.crucible.offer && w4.crucible.offer.indexOf("hazard") >= 0 && w4.env === 3 && w4.hazard && w4.hazard.res.join() === "hazard:won" && w4.hazard.pay === 22, w4);

  /* 14.02: each zone's first Room offers exactly what the rules allow for that Room; no Wager in fights or practice */
  const w5 = J(`RK.blankProfile();
    const out = [];
    for (const z of ['swarm', 'trials', 'crucible', 'vault', 'bullet', 'drum', 'plunge']) {
      RK.fresh({ stops: [{ t: 'stretch', z, n: 3, id: 'z1', next: [1] }, { t: 'chair' }], hub: true, test: true }); g.gold = 50; RK.enter(0);
      const want = OptionalRisk.objectives({ zone: z, design: g.areaRoom }).list.map(c => c.id);
      out.push({ z, design: g.areaRoom, got: g.wgOffer ? g.wgOffer.list.map(c => c.id) : [], want, held: g.wgOffer ? g.wgOffer.held.map(h => h.id + ':' + h.why) : [] });
      if (z === 'plunge' && g.wgOffer) { const g0 = g.gold; out.push({ forced: wgTake(['deadline']), why: g.wgOffer && g.wgOffer.why, gold: g.gold - g0 }); }
      if (g.wgOffer) wgDecline();
    }
    RK.fresh({ stops: [{ t: 'mini', z: 'drum', id: 'm1', next: [1] }, { t: 'chair' }], hub: true, test: true }); RK.enter(0); out.push({ fight: !!g.wgOffer, scene: g.scene });
    newRun(1, { area: 'bullet', room: 0 }); RK.settleUi(); RK.drive(2); out.push({ practice: !!g.wgOffer });
    return out;`);
  const zr = w5.filter((x) => x.z);
  check("14.02 every zone's Room offers the objectives its design allows and no others",
    zr.length === 7 && zr.every((x) => JSON.stringify(x.got) === JSON.stringify(x.want) && x.got.length >= 1), zr);
  const forced = w5.find((x) => x.forced !== undefined);
  check("an impossible Wager is never offered and is refused if forced (the Plunge's falls have no tested pace for a Deadline)",
    zr.find((x) => x.z === "plunge").held.some((h) => /^deadline:no tested pace/.test(h)) && forced && forced.forced === false && /no tested pace/.test(forced.why) && forced.gold === 0, { zr, forced });
  check("no Wager in a Manager fight or in practice", w5.find((x) => x.fight !== undefined).fight === false && w5.find((x) => x.practice !== undefined).practice === false, w5.slice(-2));

  /* ---------- 2. Overtime on a real map ---------- */
  const ot = J(`RK.blankProfile();
    let R = null, seed = 0, ids = [];
    for (let s = 1; s < 80 && !ids.length; s++) { const r = CampaignMap.forGame({ runId: 'ot' + s, wins: 0, seed: s }); const x = OptionalRisk.overtimeNodes(r.cm.map); if (x.length) { R = r; seed = s; ids = x; } }
    const X = ids[0], map = R.cm.map, par = Object.keys(map.nodes).filter(id => map.nodes[id].next.indexOf(X) >= 0);
    const out = { seed, X, zone: map.nodes[X].zone, rooms: map.nodes[X].len, count: OptionalRisk.overtimeCount(map, R.cm.run, id => CampaignMap.reach(map, id)) };
    const run = (on) => {
      RK.fresh(JSON.parse(JSON.stringify(R)));
      const iX = g.route.stops.findIndex(S => S.id === X);
      // walk to a parent of X, so its door shows
      const P = par.find(id => true); RK.goTo(P);
      const st = RK.finishStretch(); RK.settle(); if (g.wgOffer) wgDecline();
      const o = { at: g.route.stops[g.route.at] ? g.route.stops[g.route.at].id : null, cleared: otCleared() };
      const dsee = (g.rdoors || g.doors || []).find(d => d.stop === iX);
      o.door = dsee ? (dsee.line || stopDoor(iX).line) : stopDoor(iX).line;
      const log0 = g.route.log; g.route.log = []; o.beforeFirst = { due: otClockDue(iX), line: stopDoor(iX).line }; g.route.log = log0;
      // enter X through its door
      const d = (g.rdoors || []).find(d => d.stop === iX) || (g.doors || []).find(d => d.stop === iX);
      if (d) { if (g.rdoors) { takeDoor(d); } else startTrans(() => { stopSettle(); enterStop(d.stop, d.from); }); RK.settle(); } else return { err: 'no door to X', o };
      o.clock = { stage: g.stage, scene: g.scene, gates: g.doors.map(d => d.kind + ':' + d.stop + ':' + d.ot), signs: $('signs').textContent, settle: stopSettle(), done: g.route.done.indexOf(iX) };
      const gate = g.doors.find(d => d.ot === (on ? 1 : 0));
      startTrans(() => hubGo(gate)); RK.settle(); if (g.wgOffer) wgDecline();
      o.choice = otChoice(iX); o.on = otOn(); o.zoneOn = otZone(map.nodes[X].zone); o.areaLen = curStop().z === CRAWL ? g.crawlLen : g.areaLen;
      o.heat = heatNow(''); o.hp = runHpMul(); const gg = g.gold; o.pay3 = payRoom(3) - (3 + Math.min(3, Math.floor(gg / 5))); g.gold = gg;
      const key = riskStopKey(iX); g.route.ot[key] = on ? 'off' : 'on'; o.heatOther = heatNow(''); o.hpOther = runHpMul(); g.route.ot[key] = on ? 'on' : 'off';
      const q = RK.finishStretch(); o.lastQueue = q; o.gift = (g.route.otPaid || []).length; o.giftAgain = otGift();
      o.again = enterStop(iX, X); o.choiceAfter = otChoice(iX);
      return o;
    };
    out.on = run(true); out.off = run(false);
    return out;`);
  check("14.05 Overtime rides on an Assignment after the first one, and its door says so before routing",
    ot.on && ot.on.cleared >= 1 && /OVERTIME open/.test(ot.on.door) && /Harder foes/.test(ot.on.door) && /\+50%/.test(ot.on.door), ot);
  check("Overtime stays closed before the run finishes an Assignment: no time clock, and the door says when it opens",
    ot.on && ot.on.beforeFirst.due === false && /once you finish an Assignment/.test(ot.on.beforeFirst.line), ot.on && ot.on.beforeFirst);
  check("14.06, 14.10 arriving, a time clock offers the ordinary shift and Overtime on the same Node; nothing is settled there",
    ot.on && ot.on.clock.stage === "clock" && ot.on.clock.gates.length === 2 && ot.on.clock.gates.every((x) => x.indexOf("stop:") === 0) && /ORDINARY SHIFT/.test(ot.on.clock.signs) && /OVERTIME ·/.test(ot.on.clock.signs) && ot.on.clock.settle === false && ot.on.clock.done < 0, ot.on && ot.on.clock);
  check("14.07 Overtime keeps the Assignment's 3 to 5 Rooms", ot.on && ot.on.areaLen === ot.rooms && ot.rooms >= 3 && ot.rooms <= 5, ot);
  check("14.09 Overtime turns the danger up (+0.5 heat, one step on the 1 to 4 scale) and foes' health x1.15, and its Rooms pay x1.5",
    ot.on && Math.abs(ot.on.heat - ot.on.heatOther - 0.5) < 1e-9 && Math.abs(ot.on.hp / ot.on.hpOther - 1.15) < 1e-9 && ot.on.pay3 > 0 && ot.on.on && ot.on.zoneOn, ot.on);
  check("the bonus pick comes once, after the Assignment's last Room (a replay pays nothing); the choice is kept for the Node",
    ot.on && ot.on.lastQueue && ot.on.lastQueue.indexOf("gift") >= 0 && ot.on.gift === 1 && ot.on.giftAgain === false && ot.on.choiceAfter === "on", ot.on);
  check("the ordinary shift on the same Node plays the usual Assignment: no extra danger, health or pay, no bonus pick",
    ot.off && ot.off.choice === "off" && !ot.off.on && ot.off.pay3 === 0 && ot.off.gift === 0 && Math.abs(ot.off.heatOther - ot.off.heat - 0.5) < 1e-9, ot.off);
  check("Overtime Nodes generated, reachable and visited are counted apart", ot.count.generated >= 1 && ot.count.reachable === ot.count.generated && ot.count.visited === 0, ot.count);

  /* 14.08: each zone's own change, Overtime against the ordinary shift (forced on a test route: no map, so no time clock) */
  const zs = J(`RK.blankProfile();
    const out = {};
    const go = (z, on, fn) => { RK.fresh({ stops: [{ t: 'stretch', z, n: 3, id: 'oz', next: [1] }, { t: 'chair' }], hub: true, test: true }); g.route.ot = { oz: on ? 'on' : 'off' }; RK.enter(0); if (g.wgOffer) wgDecline(); return fn(); };
    const both = (z, fn) => ({ on: go(z, true, fn), off: go(z, false, fn) });
    out.crawl = both('crawl', () => { g.waveIdx = 0; g.waveT = 0; for (const e of g.enemies) e.dead = true; updateBrawl(); return Math.round(g.waveT / TUNE.waveGap[g.L] * 100) / 100; });
    out.bullet = both('bullet', () => {   // a shot fired right at a flipped table: what it chips off (other props cannot get in the way)
      const pr = bh_table(0, 0, true); bh_flip(pr, 0, 1, 'p', g.p); const h0 = hitProp; let got = null;
      const all = g.props; g.props = [pr]; hitProp = (q, n) => { if (q === pr) got = n; };
      try { g.ad.eb = []; bh_shot(pr.x, pr.z + 0.06, Math.PI, 2, {}); for (let k = 0; k < 6 && got === null; k++) bh_updEB(STEP); } finally { hitProp = h0; g.props = all; }
      return got; });
    out.crucible = both('crucible', () => otFireMul());
    out.drum = both('drum', () => DRB.bpm);
    out.plunge = both('plunge', () => g.ad.n);
    out.swarm = both('swarm', () => { g.ad.spT = 0; g.roomT = 5; swSpawnTick(0); return g.ad.spT; });
    out.trials = both('trials', () => { const e = trSpawn('tr_lancer', 0, 0, {}); return { armored: !!e.armored, guard: e.guard | 0, elite: !!e.elite }; });
    const vault = () => both('vault', () => [vaultLimit(), AREAS.vault.goal().lbl]);
    out.vault = vault();
    const size = bigN;
    try { bigN = 1; out.original = vault(); } finally { bigN = size; bigSet(); }
    return out;`);
  check("14.08 the Crawl: Rush Hour, waves come twice as fast", zs.crawl.on === 0.5 && zs.crawl.off === 1, zs.crawl);
  check("14.08 Barrage Halls (Policework): Splintering Cover, enemy fire breaks a flipped table three times as fast", zs.bullet.on === 18 && zs.bullet.off === 6, zs.bullet);
  check("14.08 the Crucible (Firefighting): Dry Spell, grass catches fire twice as easily", zs.crucible.on === 2 && zs.crucible.off === 1, zs.crucible);
  check("14.08 the Drum Vaults: Double Time, the beat 12 BPM faster", zs.drum.on - zs.drum.off === 12, zs.drum);
  check("14.08 the Plunge: Deeper Shaft, one more floor", zs.plunge.on - zs.plunge.off === 1, zs.plunge);
  check("14.08 Mothlight (Extermination): Infestation, the swarm spawns 40% more often", zs.swarm.off > 0 && Math.abs(zs.swarm.on / zs.swarm.off - 0.7) < 1e-9, zs.swarm);
  check("14.08 the Trial Halls: Armored Audit, an ordinary guard comes armored (not an elite)", zs.trials.on.armored && zs.trials.on.guard >= 2 && !zs.trials.on.elite && !zs.trials.off.armored, zs.trials);
  const timer = ([limit, label], seconds) => limit === seconds && label.startsWith(seconds + "s ");
  check("14.08 Trap Vault: Lockdown shortens 210s to 168s on the default floor and 150s to 120s on the original",
    timer(zs.vault.on, 168) && timer(zs.vault.off, 210) && timer(zs.original.on, 120) && timer(zs.original.off, 150),
    { current: zs.vault, original: zs.original });

  /* ---------- 3. Performance Reviews ---------- */
  const FR = `{ stops: [{ t: 'merchant', id: 'm0', next: [1] }, { t: 'mini', z: 'crawl', id: 'f1', next: [2] }, { t: 'merchant', id: 'm2', next: [3] }, { t: 'boss', z: 'crawl', id: 'f2', next: [4] },
    { t: 'merchant', id: 'm4', next: [5] }, { t: 'chair', id: 'f3' }], hub: true, test: false }`;
  const rv = J(`RK.blankProfile();
    const out = {};
    RK.fresh(${FR}); RK.enter(0); out.freshDoors = g.doors.map(d => d.kind);
    META.risk = OptionalRisk.bookAdd(OptionalRisk.bookAdd(OptionalRisk.bookAdd(META.risk, 'beat:mini:crawl').book, 'beat:main:crawl').book, 'beat:chair:final').book;
    META.risk = OptionalRisk.bookAdd(META.risk, 'beat:mini:drum').book;
    RK.fresh(${FR}); RK.enter(0);
    out.doors = g.doors.map(d => d.kind + (d.rv ? ':' + d.rv : '')); out.sign = $('signs').textContent;
    // the ordinary Haymaker first: its cover and its slam
    const ord = g.doors.find(d => d.kind === 'stop'); startTrans(() => hubGo(ord)); RK.settle(); if (g.wgOffer) wgDecline();
    out.ordProps = g.props.filter(p => !p.dead && (p.kind === 'crate' || p.kind === 'pillar')).length;   /* cover only: the grown room adds a random number of walls, ledges and pits (audit L-1) */ out.ordRv = rvKeyNow();
    let slam = 0; for (let k = 0; k < 1000 && !slam; k++) { RK.drive(1); slam = g.teles.filter(t => t.owner === g.ad.mb).length; } out.ordSlam = slam;
    // the Review: a second run, the Review door
    const sh0 = META.total; RK.fresh(${FR}); RK.enter(0);
    const rd = g.doors.find(d => d.kind === 'review'); startTrans(() => hubGo(rd)); RK.settle(); if (g.wgOffer) wgDecline();
    out.rvKey = rvKeyNow(); out.rvProps = g.props.filter(p => !p.dead && (p.kind === 'crate' || p.kind === 'pillar')).length; out.banner = $('bt').textContent;
    slam = 0; for (let k = 0; k < 1000 && !slam; k++) { RK.drive(1); slam = g.teles.filter(t => t.owner === g.ad.mb).length; } out.rvSlam = slam;
    const gold0 = g.gold; const n0 = (g.wkEv || []).length; g.ad.mb.hp = 0; kill(g.ad.mb, 'silent'); g.ad.mb.dead = true; RK.drive(2);
    out.miniEv = (g.wkEv || []).slice(n0).map(e => e.t + (e.rv ? ':' + e.rv : '') + (e.id ? ':' + e.id : ''));
    wkFlush(); out.book = META.risk.rv.slice(); out.goldBonus = g.gold - gold0;
    const tot = META.total; for (const e of g.wkEv) wkSettle(e); wkFlush(); riskBeat('mini:crawl'); out.replay = { shards: META.total - tot, gold: g.gold - gold0 - out.goldBonus };
    // the Belfry Keeper: pillars and a second charge
    const keeper = (rvOn) => { RK.fresh(${FR}); g.route.at = 2; g.route.done = [0, 1]; RK.enter(2); const d = g.doors.find(d => rvOn ? d.kind === 'review' : d.kind === 'stop'); startTrans(() => hubGo(d)); RK.settle();
      const e = g.enemies.find(x => x.type === 'keeper'); const pillars = g.props.filter(p => !p.dead && p.kind === 'pillar').length;
      e.st = 'charge'; e.t = 1e-6; e.rushHit = true; updateKeeper(e, STEP, 0, 1, 6); const s1 = e.st; let s2 = ''; if (s1 === 'cwind') { e.st = 'charge'; e.t = 1e-6; updateKeeper(e, STEP, 0, 1, 6); s2 = e.st; }
      return { rv: rvKeyNow(), pillars, s1, s2 }; };
    out.keeper = { ord: keeper(false), rv: keeper(true) };
    const size = bigN;
    try { bigN = 1; out.keeper.original = keeper(false); } finally { bigN = size; bigSet(); }
    // the Chairman: a second zone trick in phase 2
    const chair = (rvOn) => { RK.fresh(${FR}); g.route.at = 4; g.route.done = [0, 1, 2, 3]; RK.enter(4); const d = g.doors.find(d => rvOn ? d.kind === 'review' : d.kind === 'stop'); startTrans(() => hubGo(d)); RK.settle();
      const e = fbBoss(); if (!e) return { err: 'no Chairman' };
      const fs0 = fbStart, fo0 = fbOnce; let extra = 0; fbStart = () => {}; fbOnce = () => { extra++; };
      try { e.phase = 2; e.order = ['swarm', 'crucible', 'drum', 'vault', 'crawl', 'bullet', 'trials', 'plunge']; for (let k = 0; k < 200; k++) { e.st = 'walk'; e.cd = 0; e.fresh = []; e.linked = false; e.closed = false; fbAi(e, STEP); } }
      finally { fbStart = fs0; fbOnce = fo0; }
      return { rv: rvKeyNow(), extra }; };
    out.chair = { ord: chair(false), rv: chair(true) };
    return out;`);
  check("14.11 no Review door before the ordinary version is beaten (a fresh profile sees one door to the Manager)", JSON.stringify(rv.freshDoors) === '["stop"]', rv.freshDoors);
  check("14.12, 14.17 once beaten, a Review door stands beside the fight's door, showing the changed mechanics and the extra pay",
    rv.doors.join() === "stop,review:mini:crawl" && /PERFORMANCE REVIEW/.test(rv.sign) && /no cover/.test(rv.sign) && /shards \+25%/.test(rv.sign), rv);
  check("14.13 Manager example, the Haymaker: no cover in the arena and its slam lands as a line of three (the ordinary fight: cover, one circle)",
    rv.ordRv === "" && rv.rvKey === "mini:crawl" && rv.rvProps === 0 && rv.ordProps > 0 && rv.ordSlam === 1 && rv.rvSlam === 3 && /PERFORMANCE REVIEW/.test(rv.banner), rv);
  check("14.14 Director example, the Belfry Keeper: no pillars, and each charge turns into a second one (the ordinary Keeper recovers)",
    rv.keeper.ord.pillars === 9 && rv.keeper.original.pillars === 4 && rv.keeper.original.s1 === "recover" && rv.keeper.ord.s1 === "recover" && rv.keeper.rv.rv === "main:crawl" && rv.keeper.rv.pillars === 0 && rv.keeper.rv.s1 === "cwind" && rv.keeper.rv.s2 === "recover", rv.keeper);
  check("14.15 Chief Executive example, the Chairman: from phase 2 he runs a second zone trick at once (the ordinary phase 2 never does)",
    rv.chair.ord.extra === 0 && rv.chair.rv.rv === "chair:final" && rv.chair.rv.extra > 20, rv.chair);
  check("14.22 a passed Review pays once: the Manager's shard event carries the Review (+25%), gold +5 and the record; replays add nothing",
    rv.miniEv.some((x) => x === "mini:mini:crawl") && rv.book.indexOf("mini:crawl") >= 0 && rv.goldBonus >= 5 && rv.replay.shards === 0 && rv.replay.gold === 0, rv);
  const cov = J(`return OptionalRisk.coverage().map(r => r.key + (r.review ? ' review (' + r.kinds.join('+') + ')' : ' none'));`);
  check("14.16 coverage by opponent is reported: one bespoke Review per tier, the other 14 opponents have none yet", cov.length === 17 && cov.filter((x) => / review /.test(x)).length === 3, cov);
  console.log("  Review coverage: " + cov.join(", "));

  /* ---------- 4. Discovery, combinations, a contradiction ---------- */
  const cb = J(`RK.blankProfile();
    const out = {};
    out.none = [riskDiscovered(OptionalRisk.DISCOVERY.stack), riskDiscovered(OptionalRisk.DISCOVERY.overtime)];
    META.disc = CampaignSecrets.clean({ v: CampaignSecrets.VERSION, found: { link: { at: 1, n: 1 } } }); out.oneSecret = [riskDiscovered(OptionalRisk.DISCOVERY.stack), riskDiscovered(OptionalRisk.DISCOVERY.overtime)];
    META.mys = Mystery.normProf({ disc: { elevator: 1 } }); out.plusMystery = [riskDiscovered(OptionalRisk.DISCOVERY.stack), riskDiscovered(OptionalRisk.DISCOVERY.overtime)];
    // two Wagers in one Room
    let tries = 0; do { RK.fresh({ stops: [{ t: 'stretch', z: 'vault', n: 3, id: 'v1', next: [1] }, { t: 'chair' }], hub: true, test: true }); g.gold = 60; RK.enter(0); } while ((!g.wgOffer || g.wgOffer.list.length < 2) && tries++ < 6);
    out.two = wgTwo(); wgPick('flawless'); wgPick('hazard'); out.sel = g.wgOffer ? g.wgOffer.sel.slice() : null; out.goShown = !$('wgGo').classList.contains('hidden');
    const g0 = g.gold; out.took = wgTake(g.wgOffer.sel.slice()); out.stake = g0 - g.gold; out.on = g.p.wg.on ? g.p.wg.on.ids : null;
    // a Wager inside Overtime: Lockdown already puts the Trap Vault on a clock, so no Deadline
    RK.blankProfile();
    RK.fresh({ stops: [{ t: 'stretch', z: 'vault', n: 3, id: 'v2', next: [1] }, { t: 'chair' }], hub: true, test: true }); g.route.ot = { v2: 'on' }; g.gold = 60; RK.enter(0);
    out.otLocked = !!g.wgOffer;
    META.risk = OptionalRisk.bookAdd(META.risk, 'disc:' + OptionalRisk.DISCOVERY.overtime).book;
    RK.fresh({ stops: [{ t: 'stretch', z: 'vault', n: 3, id: 'v3', next: [1] }, { t: 'chair' }], hub: true, test: true }); g.route.ot = { v3: 'on' }; g.gold = 60; RK.enter(0);
    out.otOffer = g.wgOffer ? g.wgOffer.list.map(c => c.id) : null; out.otHeld = g.wgOffer ? g.wgOffer.held.map(h => h.id + ':' + h.why) : null;
    if (g.wgOffer) wgDecline();
    return out;`);
  check("14.18 combinations unlock through Discovery: none on a fresh profile; a Task 15 secret opens two Wagers; a second discovery opens a Wager in Overtime",
    cb.none.join() === "false,false" && cb.oneSecret.join() === "true,false" && cb.plusMystery.join() === "true,true", cb);
  check("14.19 compatible Wagers stack: Spotless and Workplace Hazard together, each staked (20 gold)",
    cb.two && JSON.stringify(cb.sel) === '["flawless","hazard"]' && cb.goShown && cb.took && cb.stake === 20 && JSON.stringify(cb.on) === '["flawless","hazard"]', cb);
  check("14.20 a contradiction is refused: inside Trap Vault Overtime (Lockdown) no Deadline is offered; without the Discovery no Wager is offered in Overtime at all",
    cb.otLocked === false && cb.otOffer && cb.otOffer.indexOf("deadline") < 0 && cb.otHeld.some((h) => /^deadline:Overtime already puts this Room on a clock/.test(h)), cb);

  /* ---------- 5. the profile record ---------- */
  const sv = J(`RK.blankProfile();
    META.risk = OptionalRisk.bookAdd(META.risk, 'beat:mini:crawl').book; saveMeta();
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY)); META.risk = OptionalRisk.bookBlank(); META.total = -1; mergeSave(saved);
    const back = META.risk.beat.slice();
    const old = JSON.parse(JSON.stringify(saved)); delete old.risk; old.wins = 1; old.total = (old.total | 0) + 1; old.wk = Object.assign({}, old.wk, { marks: ['drum', 'crawl'], rev: (old.wk.rev | 0) + 1 }); mergeSave(old);
    return { back, migrated: META.risk.beat.slice().sort() };`);
  check("the profile record is saved and loaded with the profile; an older save adds its proven Directors and Chief, never a Manager, and keeps what this profile beat (Audit 2 P0)",
    sv.back.join() === "mini:crawl" && sv.migrated.join() === "chair:final,main:crawl,main:drum,mini:crawl", sv);

  const errs = J("return (window.__errs || []).slice(0, 5)");
  check("no page errors", !errs.length, errs);
  p.close && p.close();
}

async function coop() {
  const { lab } = require("./lab-kit.cjs");
  const T = await lab("coop", 2, { map: 0 });
  const { J, L } = T;
  L("L.clearUi(), L.step(10)");
  /* stand the shared run at a parent of an Overtime Node, one Assignment already finished, then enter the Node */
  const st = J(`L.read(0, () => {
    const cm = g.route && g.route.cm; if (!cm) return { err: 'no map' };
    const ids = OptionalRisk.overtimeNodes(cm.map); return { ids, seed: cm.map.seed };
  })`);
  if (!st.ids || !st.ids.length) { check("co-op map has an Overtime Node to vote on", false, st); return; }
  const X = st.ids[0];
  L(`L.reach(L.at(0, () => {
    const cm = g.route.cm, N = cm.map.nodes, P = Object.keys(N).find(id => N[id].next.indexOf('${X}') >= 0);
    cm.run.at = P; cm.run.cur = null; g.route.at = g.route.stops.findIndex(S => S.id === P); g.route.log.push({ i: -1, t: 'stretch', z: 'crawl', won: true });
    enterStop(g.route.stops.findIndex(S => S.id === '${X}'), P);
  })), L.step(30)`);
  const c0 = J(`L.read(0, () => ({ stage: g.stage, scene: g.scene, gates: (g.doors || []).map(d => d.kind + ':' + d.ot), offer: !!g.wgOffer, own: g.ps.map(q => walletOf(q)) }))`);
  check("co-op: the shared run arrives at the time clock (two gates)", c0.stage === "clock" && c0.gates.join() === "stop:0,stop:1", c0);
  /* host at the ordinary gate, guest at Overtime */
  L(`L.reach(L.at(0, () => { const a = L.hero(0), b = L.hero(1); a.x = g.doors[0].x; a.z = -D - 1; b.x = g.doors[1].x; b.z = -D - 1; a.vx = a.vz = b.vx = b.vz = 0; }))`);
  L("L.step(12)");
  const early = J(`L.read(0, () => ({ vote: g.vote && g.vote.s ? { door: g.vote.s.door, why: g.vote.s.why, n: g.vote.n } : null, bar: voteText(), stage: g.stage }))`);
  L("L.until(() => L.read(0, () => g.stage !== 'clock'), 900), L.until(() => L.read(0, () => g.trans <= 0), 120), L.step(4)");
  const c1 = J(`L.read(0, () => ({ stage: g.stage, scene: g.scene, choice: otChoice(g.route.at), on: otOn(), own: g.ps.map(q => walletOf(q)), offer: !!g.wgOffer }))`);
  check("14.21 the time clock is a shared ballot under the door-vote rules: host ordinary, guest Overtime, the guest's side wins the 1-1 split",
    early.vote && early.vote.n === 2 && early.vote.door === 1 && /GOING TO OVERTIME/.test(early.bar) && c1.choice === "on" && c1.on, { early, c1 });
  check("the ballot leaves both wallets as they were; inside Overtime no Wager is offered while the host has not discovered the combination (Task 17)", JSON.stringify(c0.own) === JSON.stringify(c1.own) && !c1.offer, { c0, c1 });
  /* a Wager per hero: the guest's own Wager on this Room, settled into the guest's wallet only */
  const pw = J(`L.read(0, () => true) && (() => {
    let res = null;
    L.reach(L.at(0, () => {
      const host = L.hero(0), guest = L.hero(1);
      g.countT = 0; g.roomT = 1; walletAdd(guest, 30);
      g.route.rkD = [OptionalRisk.DISCOVERY.overtime];   // this Room is in Overtime: a Wager there is a combination; a shared run reads the host's discoveries from its start (Task 17)
      const ctx = Object.assign(wgCtx(guest), { gold: walletOf(guest) });
      const list = OptionalRisk.objectives(ctx, ctx.overtime).list.map(c => c.id), id = list.indexOf('flawless') >= 0 ? 'flawless' : list.indexOf('deadline') >= 0 ? 'deadline' : list[0];
      const a = OptionalRisk.accept(guest.wg, [id], ctx);
      window.__pw = { list, id, ok: a.ok, why: a.why, ret: OptionalRisk.WAGERS[id] ? OptionalRisk.WAGERS[id].ret : 0 };
      if (a.ok) { walletAdd(guest, -a.stake); guest.wg = a.state; }
    }));
    const before = L.read(0, () => ({ host: walletOf(L.hero(0)), guest: walletOf(L.hero(1)), on: !!(L.hero(1).wg && L.hero(1).wg.on), hostOn: !!(L.hero(0).wg && L.hero(0).wg.on) }));
    L.reach(L.at(0, () => { L.hero(1).rkHits = 0; wgRoomEnd(true); }));
    const after = L.read(0, () => ({ host: walletOf(L.hero(0)), guest: walletOf(L.hero(1)), log: (g.wgLog || []).slice(-1)[0] || null }));
    return { pick: window.__pw, before, after };
  })()`);
  check("14.04 in a co-op Room a Wager is personal: the guest's stake and winnings move the guest's wallet only",
    pw.pick && pw.pick.ok && pw.before.on && !pw.before.hostOn && pw.after.log && pw.after.log.who === 1 && pw.after.log.pay === pw.pick.ret && pw.after.guest - pw.before.guest === pw.pick.ret && pw.after.host === pw.before.host, pw);
  /* Review doors in a shared run follow the host's record, carried in the run's start (every phone offers the same doors) */
  const sh = J(`(() => {
    const sk = CampaignSecrets.SECRETS[0].id;
    const st = { sid: 77, seed: 5, lv: 1, ups: {}, sl: [1], bots: [], map: { w: 0, k: [sk, 'nope', sk], rv: ['mini:crawl', 'main:crawl', 'bogus', 7] } };
    const got = RS.T.san(JSON.parse(JSON.stringify(st)));
    const R = RS.T.mapRoute(got, ''), R0 = RS.T.mapRoute({ sid: 77, seed: 5, lv: 1, map: { w: 0 } }, '');
    const was = META.risk; META.risk = OptionalRisk.bookBlank();   // this phone's own record says nothing
    const saveR = g.route; let doors, none;
    try {
      g.route = R; const iM = R.stops.findIndex(S => S.t === 'mini' && S.z === 'crawl'); doors = iM >= 0 ? !!rvAt(iM) : 'no Crawl Manager';
      const iM2 = R.stops.findIndex(S => S.t === 'mini' && S.z !== 'crawl'); none = iM2 >= 0 ? !!rvAt(iM2) : false;
    } finally { g.route = saveR; META.risk = was; }
    return { rv: got && got.map ? got.map.rv : null, k: got && got.map ? got.map.k : null, sk, book: R.rvBook, book0: R0.rvBook, doors, none };
  })()`);
  check("a shared co-op run carries the host's Review record in its start, cleaned; its Review doors follow it, not each phone's own profile",
    JSON.stringify(sh.rv) === '["mini:crawl","main:crawl"]' && sh.book.beat.join() === "mini:crawl,main:crawl" && sh.book0.beat.length === 0 && (sh.doors === true || sh.doors === "no Crawl Manager") && sh.none === false, sh);
  console.log("  shared-run Review door at the Crawl Manager: " + sh.doors);
  check("the guest's copy of the start keeps the host's learned secrets too (Task 15's map.k), so both phones open the same secret exits",
    Array.isArray(sh.k) && sh.k.join() === sh.sk, sh);
  T.P && T.P.close && T.P.close();
}

(async () => {
  try {
    if (!ONLY || ONLY === "solo") await solo();
    if (!ONLY || ONLY === "coop") await coop();
  } catch (e) { console.log("FAIL threw " + (e && e.stack ? e.stack.split("\n").slice(0, 3).join(" | ") : e)); fails.push("threw"); }
  console.log(fails.length ? fails.length + " FAILED: " + fails.join(" | ") : "all passed");
  process.exit(fails.length ? 1 : 0);
})();
