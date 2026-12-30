// Subset of pinned tests/services.cjs and tests/risk.cjs adapted to actual Chromium.
// Synthetic route, wallet and HP fixture; Wager room victory is intentionally driven
// through the production finish callback, not a claim of manual gameplay.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const SERVICE_HELP = `window.SV = (() => {
  function drive(n) { for (let i = 0; i < n; i++) { if (g.mode !== 'play') return; update(STEP); } }
  function onMat() { const p = g.p; p.x = STALL.x; p.z = STALL.z; g.onMat = false; drive(1); }
  function offMat() { const p = g.p; p.x = 0; p.z = 0; drive(2); }
  function fresh(route) { routeRun(1, route); if (g.ui === 'pick') choose(0); g.trans = 0; return g.route; }
  function hold(ms) { const out = {}; for (const k of ['bl', 'charms', 'masts', 'insp', 'insps', 'gold']) out[k] = JSON.parse(JSON.stringify(g[k])); out.hp = g.p.hp; out.maxHp = g.p.maxHp; out.dice = g.p.dice | 0; return out; }
  return { drive, onMat, offMat, fresh, hold };
})(); 'ok'`;
const RISK_HELP = `window.RK = (() => {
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
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,args:['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
try{
const reports=[];
for(const url of process.argv.slice(2,4)){
 const ctx=await browser.newContext({viewport:{width:1100,height:750}}),page=await ctx.newPage(),errors=[],results=[];
 page.on('pageerror',e=>errors.push(e.message));
 await ctx.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.abort());
 await page.addInitScript(()=>{window.cseed=1;Math.random=()=>{window.cseed=(Math.imul(1664525,window.cseed)+1013904223)>>>0;return window.cseed/4294967296};Date.now=()=>1766500000000;window.requestAnimationFrame=()=>1;});
 await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.getByText('Level 1 · Easy',{exact:true}).waitFor({state:'visible',timeout:15000});
 const ev=s=>page.evaluate(s=>__T.ev(s),s),J=async s=>JSON.parse(await ev("JSON.stringify((() => {"+s+"})())"));
 const check=(name,ok,info)=>{console.log(ok?'PASS':'FAIL',name);if(!ok)console.log(JSON.stringify(info));results.push({name,ok:!!ok});};
 await ev(SERVICE_HELP);
   /* ---------- 1. Break Room ---------- */
  // seeds 1 and 4 draw Coffee + Lunch and Bulletin Board + Coffee (RunServices.breakMenu)
  const BR = `{ stops: [{ t: 'break', seed: 1, id: 'b1', next: [1] }, { t: 'break', seed: 4, id: 'b2', next: [2] }, { t: 'stretch', z: 'crawl', n: 3, next: [3] },
    { t: 'mini', z: 'drum', next: [4] }, { t: 'merchant', next: [5] }, { t: 'chair' }], hub: true, test: true }`;
  const b1 = await J(`SV.fresh(${BR}); g.p.hp = 40; const sp0 = speedMul(); enterStop(0); g.trans = 0;
    const o = { stage: g.stage, scene: g.scene, doors: g.doors.map(d => d.kind + ':' + d.stop), hp: g.p.hp, msg: g.breakMsg, sign: $('signs').textContent };
    breakArrive(); o.hpAgain = g.p.hp;                                     // a replayed arrival heals nothing more
    const e = spawnEnemy('grub', 0, 0, 0); o.spawnAlive = !e.dead;         // try to spawn a foe in the Break Room
    g.enemies.push({ type: 'grub', x: 1, z: 1, dead: false, hp: 9, maxHp: 9 }); SV.drive(1); o.foesAfterTick = g.enemies.filter(x => !x.dead).length;
    SV.onMat(); o.ui = g.ui; o.acts = breakMenuNow().acts; o.cards = $('brActs').children.length;
    leaveBreak(); o.declined = RunServices.breakChoice(svc(), svcVisit());     // decline: the choice stays open
    const saved = JSON.stringify(g.svc);                                     // reload mid-choice: the record comes back as saved
    SV.offMat(); SV.onMat(); g.svc = RunServices.normalize(JSON.parse(saved), svcHeld()); o.afterReload = g.ui;
    const hpBefore = g.p.hp; o.nap = breakDo('nap'); o.napHeal = g.p.hp - hpBefore; o.second = breakDo('coffee'); o.choice = RunServices.breakChoice(svc(), svcVisit());
    o.spd = [sp0, speedMul()];
    return o;`);
  check("Break Room Node: the hub made safe, doors on, 20% partial recovery once (40 to 60 HP), a replayed arrival heals nothing more",
    b1.stage === "break" && b1.scene === "hub" && b1.doors.join() === "stop:1" && b1.hp === 60 && b1.hpAgain === 60 && /BREAK ROOM/.test(b1.sign), b1);
  check("Break Room is always safe: a foe spawned there never lives, and anything hostile is cleared on the next tick", !b1.spawnAlive && b1.foesAfterTick === 0, b1);
  check("exactly three activities, Take a Nap first; leaving without choosing keeps the choice open; a reload mid-choice keeps it open",
    b1.ui === "break" && b1.cards === 3 && b1.acts[0] === "nap" && b1.declined === null && b1.afterReload === "break", b1);
  check("one choice: Take a Nap heals a further 25% (25 HP); a second choice is refused", b1.nap && b1.napHeal === 25 && !b1.second && b1.choice === "nap", b1);

  const b2 = await J(`leaveBreak(); const o = {}; stopSettle(true); enterStop(1); g.trans = 0;          // the next Break Room (Bulletin Board + Coffee)
    o.acts = breakMenuNow().acts; SV.onMat(); const s0 = speedMul(); o.coffee = breakDo('coffee'); o.spd = [s0, speedMul()];
    leaveBreak(); stopSettle(true); enterStop(2); g.trans = 0; o.onInNext = coffeeNow();               // through the next Node
    stopSettle(true); enterStop(3); g.trans = 0; o.onAfter = coffeeNow(); o.spdAfter = speedMul();
    return o;`);
  check("Coffee: temporary speed (x1.15) through the next Node, then it expires", b2.coffee && Math.abs(b2.spd[1] / b2.spd[0] - 1.15) < 1e-9 && b2.onInNext && !b2.onAfter && Math.abs(b2.spdAfter - b2.spd[0]) < 1e-9, b2);

  const b3 = await J(`SV.fresh(${BR}); enterStop(0); g.trans = 0; SV.onMat(); const m0 = g.p.maxHp, o = { acts: breakMenuNow().acts };
    o.lunch = breakDo('lunch'); o.maxHp = [m0, g.p.maxHp]; leaveBreak(); stopSettle(true); enterStop(1); g.trans = 0; enterStop(2); g.trans = 0; o.keptMax = g.p.maxHp;
    SV.fresh(${BR}); stopSettle(true); enterStop(1); g.trans = 0; SV.onMat(); o.board = breakDo('board'); o.notes = svc().board; o.note = $('brNote').textContent;
    o.hostile = typeof mysteryOpen === 'function' ? 'mystery exists' : 'no Mystery events exist yet';
    return o;`);
  check("Lunch: +10 max HP for the run, kept after leaving", b3.lunch && b3.maxHp[1] === b3.maxHp[0] + 10 && b3.keptMax === b3.maxHp[1], b3);
  check("Bulletin Board: intel on the next fight, Assignments and services ahead", b3.board && b3.notes.some((l) => /Next fight: Manager/.test(l)) && b3.notes.some((l) => /Assignments on the way: The Crawl/.test(l)) && b3.notes.some((l) => /services before that fight/.test(l)), b3);


 await ev(RISK_HELP);
   /* ---------- 1. Wagers in the Crawl (a fresh profile: no unlock needed) ---------- */
  const CR = `{ stops: [{ t: 'stretch', z: 'crawl', n: 3, id: 'a1', next: [1] }, { t: 'stretch', z: 'crawl', n: 3, id: 'a2', next: [2] }, { t: 'stretch', z: 'crawl', n: 3, id: 'a3', next: [3] }, { t: 'chair' }], hub: true, test: true }`;
  const w1 = await J(`RK.blankProfile(); RK.fresh(${CR}); g.gold = 40; RK.enter(0);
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


 const data={results,b1,b2,b3,w1,stats:await page.evaluate(()=>globalThis.__BBI_BLOOD||null)};
 console.log('SERVICE',JSON.stringify(data));
 assert.deepEqual(errors,[]);assert(results.every(x=>x.ok));reports.push(data);await ctx.close();
}
const [a,b]=reports;for(const k of ['game_service_mix','game_service_rng','game_break_gate','game_coffee','game_wager_gate','game_settle_gate','game_wager_result'])assert(b.stats.calls['combat_'+k]>0,k);
// Stable fixture state compared exactly, not time-dependent cosmetic data.
const clean=x=>{const y=JSON.parse(JSON.stringify(x));delete y.stats;return y;};assert.deepEqual(clean(b),clean(a));console.log('BROWSER SERVICE AND WAGER PARITY PASS');
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

