/* Task 6 check (BBI-Claude-Tasks.md): the branching map inside the game, in jsdom, no browser.
   A solo run with the map on walks real stops (Task 5) chosen through their doors, start to the Chairman, for every victory
   bracket; the run's bracket is frozen; a stop that is not on offer is refused; the result counts once; the pause screen draws the map;
   without ?route=map the crossroads run is unchanged. Game time is stepped by the test; rendering is stubbed; fights are won by the test.
   Run: NODE_PATH=<folder with jsdom and three@0.128.0> node tests/map.cjs [index.html] */
"use strict";
const fs = require("fs"),
  path = require("path");
const { makePage, sleep } = require("./net-lab.cjs");
const file = process.argv[2] || path.join(__dirname, "..", "index.html");
const html = fs
  .readFileSync(file, "utf8")
  .replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK");

const HELP = `window.MT = (() => {
  function settleUi() { let n = 0; while (g.ui && n++ < 40) { if (g.ui === 'pick') choose(0); else if (g.ui === 'shop') leaveShop(); else break; } }
  function drive(n) { for (let i = 0; i < n; i++) { if (g.mode !== 'play') return; settleUi(); if (g.p) g.p.hp = g.p.maxHp; update(STEP); } }
  function inRoom() { return g.trans <= 0 && !g.roomDone && (g.scene === 'area' || g.scene === 'room' || g.scene === 'boss'); }
  function settle(max) { for (let i = 0; i < (max || 600); i++) { drive(1); if (g.mode !== 'play' || (g.trans <= 0 && (inRoom() || g.scene === 'hub' || g.rdoors))) return; } }
  function winRoom() {
    if (g.scene === 'area') areaRoomEnd(true);
    else if (g.scene === 'boss') { const b = boss(); if (b && !b.dead) bossDie(b); }
    else roomEnd(true);
  }
  function waitOut(max) { for (let i = 0; i < (max || 1800); i++) { drive(1); if (g.rdoors || g.mode !== 'play' || (g.trans <= 0 && !g.roomDone && i > 2)) return; } }
  /* one whole run on the map: pick(choices) chooses each door; returns what happened */
  function walk(pick) {
    const cm0 = g.route && g.route.cm; if (!cm0) return { err: 'no map' };
    const map = cm0.map, log = [], forced = [], offered = [];
    let guard = 0, lastAt = g.route.at;
    settleUi(); settle();
    while (g.mode === 'play' && guard++ < 400) {
      settleUi();
      const R = g.route, here = R.at;
      if (g.scene === 'hub' && g.trans <= 0) {
        const doors = (g.doors || []).filter(d => d.kind === 'stop');
        offered.push(doors.length);
        const d = pick(doors); if (!d) return { err: 'no door at the hub', at: here };
        startTrans(() => { stopSettle(); enterStop(d.stop); });   /* what the hub's gate does */
        settle();
      } else if (inRoom()) {
        winRoom(); waitOut();
        if (g.mode !== 'play') break;
        if (g.rdoors) {
          const stops = g.rdoors.filter(d => d.kind === 'stop'), rooms = g.rdoors.filter(d => d.kind !== 'stop');
          if (stops.length) offered.push(stops.length);
          const d = stops.length ? pick(stops) : rooms[Math.floor(Math.random() * rooms.length)];
          takeDoor(d); settle();
        } else settle();
      } else drive(1);
      if (g.route.at !== lastAt) {   /* a new stop began: was it a choice, and was the player shown every choice? */
        const prev = lastAt < 0 ? null : R.stops[lastAt], nx = lastAt < 0 ? R.first : (prev && prev.next) || [];
        if (nx.length > 1 && offered.length && offered[offered.length - 1] < nx.length) forced.push({ after: prev ? prev.t + ':' + (prev.z || '') : 'start', offered: offered[offered.length - 1], of: nx.length });
        if (nx.length > 1 && !offered.length) forced.push({ after: prev ? prev.t + ':' + (prev.z || '') : 'start', offered: 0, of: nx.length });
        log.push(g.route.at); lastAt = g.route.at; offered.length = 0;
      }
    }
    const cm = g.route && g.route.cm;
    return { mode: g.mode, log, forced, end: cm && cm.run.end, done: cm && cm.run.done, ids: log.map(i => g.route.stops[i].id), kinds: log.map(i => g.route.stops[i].t),
      bracket: map.bracket, mapOk: CampaignMap.validate(map).ok };
  }
  return { settleUi, drive, settle, winRoom, walk, inRoom };
})(); 'ok'`;

(async () => {
  const p = await makePage(file, "map", { html });
  const ev = (c) => p.ev(c);
  const J = (c) => JSON.parse(ev("JSON.stringify((() => {" + c + "})())"));
  const fails = [];
  const check = (name, ok, info) => {
    console.log((ok ? "PASS " : "FAIL ") + name + (info !== undefined ? " " + JSON.stringify(info) : ""));
    if (!ok) fails.push(name);
  };
  await sleep(300);
  ev(HELP);

  /* 1. Audit 2 P0 campaign access: a device with no saved choice starts a solo campaign on the approved map; Route: Classic (saved) keeps
        the crossroads run, and the title's Route button switches and remembers it */
  const plain = J(`localStorage.removeItem('bbi_route'); runTitle(); routeUi(); const btn0 = $('routeBtn').textContent; startGame(1); MT.settleUi();
    const def = { map: !!(g.route && g.route.cm), stage: g.stage };
    toMenu(); runClear(); $('routeBtn').click(); const saved = localStorage.getItem('bbi_route'), btn1 = $('routeBtn').textContent;
    startGame(1); MT.settleUi(); const o = { btn0, def, saved, btn1, route: g.route, stage: g.stage, scene: g.scene };
    toMenu(); $('routeBtn').click(); o.back = localStorage.getItem('bbi_route'); o.btn2 = $('routeBtn').textContent; localStorage.setItem('bbi_route', 'classic'); return o;`);
  check("default: a solo campaign walks the map; the title's Route button picks classic (the crossroads run), remembered, and back",
    plain.btn0 === "Route: Map" && plain.def.map && plain.saved === "classic" && plain.btn1 === "Route: Classic" && plain.route === null && plain.stage === "cross" && plain.scene === "hub" &&
      plain.back === "map" && plain.btn2 === "Route: Map", plain);

  /* 2. every bracket, both sides of each threshold: a run on the map, doors picked at random, start to the Chairman */
  const WANT = { 0: [3, 2, 2], 2: [4, 3, 2], 4: [5, 3, 3], 6: [6, 4, 3], 8: [7, 4, 4], 10: [8, 5, 4] };
  const brackets = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 5];
  const allForced = [];
  for (let w = 0; w <= 12; w++) {
    const r = J(`localStorage.setItem('bbi_route', 'map'); META.wins = ${w}; startGame(1); MT.settleUi();
      const cm = g.route && g.route.cm; if (!cm) return { err: 'no map' };
      const start = { bracket: cm.map.bracket.index, hubDoors: g.doors.filter(d => d.kind === 'stop').map(d => g.route.stops[d.stop].id),
        choices: cm.map.nodes[cm.map.start].next, scene: g.scene, stage: g.stage };
      META.wins += 7;   /* victories elsewhere during the run change nothing in it */
      const run = MT.walk(doors => doors[Math.floor(Math.random() * doors.length)]);
      run.frozen = g.route ? g.route.cm.map.bracket.index : null;
      return { start, run };`);
    if (r.err) { check("wins " + w + ": map run", false, r); continue; }
    const b = r.start.bracket, k = [0, 2, 4, 6, 8, 10][b], [S, mi, ma] = WANT[k], K = r.run.kinds;
    const cnt = (t) => K.filter((x) => x === t).length;
    allForced.push(...r.run.forced);
    check(
      `wins ${w}: bracket ${b} (${S} stretches, ${mi}:${ma}, the Chairman), three doors at the start, finished on the map`,
      b === brackets[w] && r.start.scene === "hub" && r.start.hubDoors.join() === r.start.choices.join() && r.start.hubDoors.length === 3 &&
        r.run.mode === "win" && r.run.end === "win" && r.run.mapOk && r.run.ids.join() === (r.run.done || []).join() && r.run.frozen === b &&
        cnt("stretch") === S && cnt("mini") === mi && cnt("boss") === ma && cnt("chair") === 1 && K[K.length - 1] === "chair",
      { b, kinds: K.join(" "), mode: r.run.mode, end: r.run.end, frozen: r.run.frozen, forced: r.run.forced.length },
    );
  }
  check("every choice on the way was shown to the player (no door taken for them)", allForced.length === 0,
    allForced.length ? { forced: allForced.length, after: [...new Set(allForced.map((f) => f.after))].join(" "), sample: allForced.slice(0, 4) } : undefined);

  /* 3. a stop that is not on offer is refused, and finishing a stop twice records it once */
  const guard = J(`localStorage.setItem('bbi_route', 'map'); META.wins = 4; startGame(1); MT.settleUi();
    const R = g.route, cm = R.cm, nx = R.first, wrong = R.stops.findIndex((s, i) => nx.indexOf(i) < 0);
    const before = JSON.stringify(cm.run), refused = enterStop(wrong) === false && R.at === -1 && JSON.stringify(R.cm.run) === before;
    const fight = R.stops.findIndex(s => s.t === 'boss'), jump = enterStop(fight) === false && R.at === -1;
    startTrans(() => { stopSettle(); enterStop(nx[1]); }); MT.settle();
    const entered = R.at === nx[1] && R.cm.run.cur === R.stops[nx[1]].id;
    stopSettle(true); const once = JSON.stringify(R.cm.run); stopSettle(true); R.done.length = 0; stopSettle(true);
    return { refused, jump, entered, twice: JSON.stringify(R.cm.run) === once, done: R.cm.run.done.length };`);
  check("a stop that is not a choice from here is refused; a finished stop is recorded once", guard.refused && guard.jump && guard.entered && guard.twice && guard.done === 1, guard);

  /* 4. the result counts once: a repeated win, a late knock-out */
  const res = J(`localStorage.setItem('bbi_route', 'map'); META.wins = 0; META.runs = 0; startGame(1); MT.settleUi();
    MT.walk(d => d[0]);
    const after = { w: META.wins, r: META.runs };
    metaRunEnd(true); metaRunEnd(false); endRun(true);
    return { after, again: { w: META.wins, r: META.runs }, mode: g.mode, ended: META.ended.slice(-1)[0] === g.runId };`);
  check("a map win counts once; the same result again changes nothing", res.after.w === 1 && res.after.r === 1 && res.again.w === 1 && res.again.r === 1 && res.ended, res);

  /* 4b. the list of counted runs is saved, loads from old saves as empty, and rolls back with a failed save */
  const sv = J(`const o = {};
    const old = { shards: 5, ups: {}, runs: 3, wins: 2, best: 10, total: 9999 };   /* a save from before the list existed */
    const had = JSON.stringify(META.ended); o.merged = mergeSave(old); o.oldList = JSON.stringify(META.ended); o.kept = o.oldList === had && had !== '[]';
    META.ended = ['a', 'b']; saveMeta(); o.stored = JSON.parse(localStorage.getItem(SAVE_KEY)).ended;
    const back = JSON.parse(localStorage.getItem(SAVE_KEY)); back.total = 10000; back.ended = ['c', 7, 'd']; o.loaded = (mergeSave(back), META.ended.slice());
    g.runId = 'rollback-test'; g.practice = null; g.route = null; WK_FAIL = 1; const w0 = META.wins; metaRunEnd(true);
    o.rolledBack = META.wins === w0 && META.ended.indexOf('rollback-test') < 0;
    metaRunEnd(true); o.retried = META.wins === w0 + 1 && META.ended.indexOf('rollback-test') >= 0;
    return o;`);
  check("counted runs: saved, kept when an old save without the list loads (Audit 2 P0), kept on load, undone by a failed save and counted on the retry",
    sv.merged && sv.kept && sv.stored.join() === "a,b" && sv.loaded.join() === "c,d" && sv.rolledBack && sv.retried, sv);

  /* 5. the pause screen draws the map: the path taken and the next three steps, where you are, the choices */
  const pz = J(`localStorage.setItem('bbi_route', 'map'); META.wins = 10; startGame(1); MT.settleUi();
    pauseGame(); const box = $('pauseMap'), svg = $('pmScroll').querySelector('svg');
    const o = { shown: !box.classList.contains('hidden'), nodes: svg ? svg.querySelectorAll('.cmn').length : 0, want: CampaignMap.sight(g.route.cm.map, g.route.cm.run).ids.size, all: Object.keys(g.route.cm.map.nodes).length,
      info: $('pmInfo').textContent, head: $('pmHead').textContent };
    resumeGame();
    /* the map in view (V, Dec 23): a button for the whole run, a small map while the way on is open, the full map on M, shut by M, Esc or Back */
    const key = c => document.dispatchEvent(new KeyboardEvent('keydown', { code: c, bubbles: true })), shown = () => !$('mapView').classList.contains('hidden');
    updateHud(); o.view = { btn: !$('mapBtn').hidden, mini: !!$('mapBtn').querySelector('svg') };
    key('KeyM'); o.view.open = shown() && g.mode === 'pause' && $('pause').classList.contains('hidden'); o.view.nodes = $('mpkMap').querySelectorAll('.mn').length; o.view.opts = $('mpkMap').querySelectorAll('.mn.opt').length;
    key('KeyM'); o.view.m = !shown() && g.mode === 'play'; key('KeyM'); key('Escape'); o.view.esc = !shown() && g.mode === 'play'; $('mapBtn').click(); o.view.click = shown(); $('mpkBack').click(); o.view.back = !shown() && g.mode === 'play';
    localStorage.setItem('bbi_route', 'classic'); startGame(1); MT.settleUi(); pauseGame(); o.hiddenClassic = $('pauseMap').classList.contains('hidden'); resumeGame();
    updateHud(); o.view.classic = !$('mapBtn').hidden;
    return o;`);
  check("the map is in view: a button, a small map at the hub, the full map on M, closed by M, Esc or Back; none of it in a crossroads run",
    pz.view.btn && pz.view.mini && pz.view.open && pz.view.nodes === pz.want && pz.want < pz.all && pz.view.opts === 3 && pz.view.m && pz.view.esc && pz.view.click && pz.view.back && !pz.view.classic, pz.view);
  check("pause shows the map in a map run, and not in a crossroads run", pz.shown && pz.nodes === pz.want && /Next:/.test(pz.info) && pz.head === "YOUR MAP" && /Next fight: Manager/.test(pz.info) && pz.hiddenClassic, pz);

  /* 6. Task 10: doors name Assignments, Managers, Directors and the Chief Executive, preview the next opponents, and a door
     offered at an earlier position is refused */
  const dr = J(`localStorage.setItem('bbi_route', 'map'); META.wins = 4; startGame(1); MT.settleUi();
    const hub = g.doors.slice(), texts = hub.map(d => stopDoor(d.stop)), o = { from: hub.map(d => d.from), start: g.route.cm.run.at };
    o.rules = texts.map(t => t.rule); o.lines = texts.map(t => t.line);
    const R = g.route, cm = R.cm, map = cm.map;
    const all = R.stops.map((S, i) => stopDoor(i)), byT = t => all.filter((d, i) => R.stops[i].t === t).map(d => d.rule + ' | ' + d.line);
    o.mini = byT('mini')[0]; o.boss = byT('boss')[0]; o.chair = byT('chair')[0];
    o.miniRow = map.fightRows.map(r => r.length);
    // take the first door, finish that stop, then try a door left over from the start hub
    const d0 = hub[0];
    hubGo(d0); o.at1 = R.at; stopSettle(true); o.runAt = g.route.cm.run.at;
    o.staleRefused = enterStop(hub[1].stop, hub[1].from) === false && g.route.cm.run.cur === null;
    const nx = routeNext()[0]; o.freshOk = enterStop(nx, g.route.cm.run.at) === true;
    o.line = routeLine();
    return o;`);
  check("doors use the Planning 3 names, preview the next opponents without a danger rating, and a stale door is refused",
    dr.from.every((f) => f && f.at === dr.start && Number.isInteger(f.rev)) && dr.rules.every((r) => /^(Assignment · (\w+ · )?\d Rooms|Utility Closet|Break Room)/.test(r)) && dr.lines.every((l) => !/danger/i.test(l) && /then Manager /.test(l)) &&
      /^Manager · /.test(dr.mini) && !/then /.test(dr.mini) && /^Director · /.test(dr.boss) && /^Chief Executive/.test(dr.chair) &&
      dr.staleRefused && dr.freshOk && /^\d+ Assignments and fights done · /.test(dr.line), dr);

  console.log(fails.length ? "\n" + fails.length + " FAILED: " + fails.join(" | ") : "\nall passed");
  await p.close();
  process.exit(fails.length ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
