/* Task 5 check (BBI-Claude-Tasks.md): campaign stops in jsdom, no browser.
   Stretches of 3 to 5 ordinary rooms in every zone, merchant stops, every mini boss, main boss and the Chairman loaded on its own
   after a stretch in a different zone, the clean-up between zones, payouts, doors on to the next stop, route progress, and the
   default campaign left as it was. Game time is stepped by the test; rendering is stubbed.
   Run: NODE_PATH=<folder with jsdom and three@0.128.0> node tests/stops.cjs [index.html] */
"use strict";
const fs = require("fs"),
  path = require("path");
const { makePage, sleep } = require("./net-lab.cjs");
const file = process.argv[2] || path.join(__dirname, "..", "index.html");
const html = fs
  .readFileSync(file, "utf8")
  .replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK");

/* helpers that run inside the game (direct eval, so they see its own functions) */
const HELP = `window.ST = (() => {
  const kinds = [];
  const _show = showPick;
  showPick = function (k, l) { kinds.push(k); return _show(k, l); };
  function settleUi() { let n = 0; while (g.ui && n++ < 40) { if (g.ui === 'pick') choose(0); else if (g.ui === 'shop') leaveShop(); else break; } }
  function drive(n, bot) {
    for (let i = 0; i < n; i++) {
      if (g.mode !== 'play') return;
      settleUi();
      if (bot) {   /* walk at the boss (or wander when there is none), swing, dash now and then */
        const e = bossFoe(), q = g.p;
        let dx = Math.sin(i / 23), dz = Math.cos(i / 31);
        if (e && q) { dx = e.x - q.x; dz = (g.view === 'side' ? 0 : e.z - q.z); const d = Math.hypot(dx, dz) || 1; const k = d > 1.1 ? 1 : -0.4; dx = dx / d * k; dz = dz / d * k; }
        input.moveX = dx; input.moveY = dz; input.attack = (i % 40) < 30; input.dash = i % 90 === 0;
      }
      update(STEP);
    }
    input.moveX = input.moveY = 0; input.attack = input.dash = false;
  }
  function inRoom() { return g.trans <= 0 && !g.roomDone && (g.scene === 'area' || g.scene === 'room' || g.scene === 'boss'); }
  function waitRoom(max) { for (let i = 0; i < (max || 400); i++) { drive(1); if (inRoom()) return true; } return false; }
  function waitDoors(max) { for (let i = 0; i < (max || 900); i++) { drive(1); if (g.rdoors || g.trans > 0 || g.mode !== 'play') return true; } return false; }
  function winRoom() {
    if (g.scene === 'area') areaRoomEnd(true);
    else if (g.scene === 'boss') { const b = boss(); if (b && !b.dead) bossDie(b); }
    else roomEnd(true);
  }
  function bossFoe() { return g.enemies.find(e => !e.dead && (e.boss || e.mini || e.type === 'keeper' || e.type === 'fb_chair')) || null; }
  /* what the last zone could leave behind, read the same way for any stop */
  function snap() {
    const p = g.p;
    return {
      scene: g.scene, view: g.view, area: g.area, areaRoom: g.areaRoom, mini: !!g.mini, W: +W.toFixed(2), D: +D.toFixed(2), twist: g.twist,
      floor: floorG.visible, shaft: shaftG.visible, hub: hubG.visible, sword: hero.sword.visible, bodyRot: hero.body.rotation.x,
      crOn: typeof CR !== 'undefined' ? !!CR.on : null, drLive: !!DRB.live, drRest: !!DRB.rest, drHush: !!DRB.hush,
      plunge: !!(PLV.G && PLV.G.visible), vault: !!(TVV.G && TVV.G.visible), curse: !!TRS.curse, swS: swS ? swS.areaN + ':' + swS.lvl : null,
      bh: !!(p && p.bh), doors: !!g.rdoors, nextDoors: (g.nextDoors || []).length, ui: g.ui,
      foes: g.enemies.filter(e => !e.dead && (e.boss || e.mini || e.type === 'keeper')).map(e => e.type).sort().join(','),
      shots: g.bullets.length + g.shots.length + g.orbs.length, hazards: g.hazards.length + g.rings.length
    };
  }
  return { kinds, settleUi, drive, waitRoom, waitDoors, winRoom, inRoom, bossFoe, snap };
})(); 'ok'`;

(async () => {
  const p = await makePage(file, "stops", { html });
  const ev = (c) => p.ev(c);
  const J = (c) => JSON.parse(ev("JSON.stringify((() => {" + c + "})())"));
  const fails = [];
  const check = (name, ok, info) => {
    console.log((ok ? "PASS " : "FAIL ") + name + (info !== undefined ? " " + JSON.stringify(info) : ""));
    if (!ok) fails.push(name);
  };
  await sleep(300);
  ev(HELP);

  /* 1. route validation */
  const bad = J(`return [
    routeCheck({ stops: [] }), routeCheck({ stops: [{ t: 'shop' }] }), routeCheck({ stops: [{ t: 'stretch', z: 'swarm', n: 2 }] }),
    routeCheck({ stops: [{ t: 'stretch', z: 'swarm', n: 6 }] }), routeCheck({ stops: [{ t: 'boss', z: 'moon' }] }),
    routeCheck({ stops: [{ t: 'mini', z: 'drum' }, { t: 'chair', next: [0] }] }), routeCheck({ stops: [{ t: 'boss', z: 'drum', next: [0] }] }),
    routeCheck({ stops: [{ t: 'merchant' }] }), routeCheck({ stops: [{ t: 'chair' }], first: [3] }),
    routeCheck({ stops: [{ t: 'stretch', z: 'crawl', n: 4 }, { t: 'merchant' }, { t: 'mini', z: 'bullet' }, { t: 'boss', z: 'vault' }, { t: 'chair' }] })];`);
  check("route validation rejects bad stops and accepts a good route", bad.slice(0, 9).every((e) => e) && bad[9] === "", bad);

  /* 2. the classic campaign (Route: Classic) is the old zone-by-zone run (the solo default is the map since Audit 2 P0) */
  const legacy = J(`localStorage.setItem('bbi_route', 'classic'); newRun(1); ST.settleUi();
    const o = { route: g.route, stage: g.stage, scene: g.scene, doors: g.doors.map(d => d.kind) };
    startArea('trials', 3); ST.waitRoom();
    o.plan = g.areaPlan.slice();
    const seen = [];
    for (let k = 0; k < 12 && g.mode === 'play'; k++) {
      seen.push(g.scene === 'area' ? (g.mini ? 'mini' : g.areaRoom === 3 ? 'boss' : 'room') : g.scene);
      if (g.scene === 'hub') break;
      ST.winRoom(); ST.waitDoors();
      if (g.rdoors) takeDoor(g.rdoors[0]);
      ST.waitRoom(500); if (!ST.inRoom()) { ST.drive(120); }
    }
    o.seen = seen; o.areasDone = g.areasDone.slice(); o.endStage = g.stage;
    return o;`);
  check(
    "classic campaign: crossroads start, mini half way, zone boss, back to the crossroads",
    legacy.route === null && legacy.stage === "cross" && legacy.scene === "hub" && legacy.plan.indexOf(4) > 0 &&
      legacy.seen.join() === "room,room,mini,room,boss,hub" && legacy.areasDone.join() === "trials" && legacy.endStage === "cross",
    legacy,
  );

  /* 3. stretches: n ordinary rooms of the zone, no shop, mini or boss, then the door to the next stop */
  const ZONES = J("return STOP_ZONES");
  let twists = 0;
  for (const z of ZONES)
    for (const n of [3, 4, 5]) {
      const r = J(`ST.kinds.length = 0;
        routeRun(1, { stops: [{ t: 'stretch', z: '${z}', n: ${n} }, { t: 'merchant' }, { t: 'chair' }], hub: false });
        ST.settleUi(); ST.waitRoom();
        const rooms = [];
        for (let k = 0; k < 8 && g.mode === 'play'; k++) {
          if (!ST.inRoom()) break;
          rooms.push({ s: g.scene, a: g.area, r: g.areaRoom, m: !!g.mini, k: g.kind, d: g.scene === 'area' ? g.areaPlan[g.areaStep] : g.kind, v: g.rvar | 0, t: g.twist });
          ST.drive(60, true); ST.winRoom(); ST.waitDoors();
          if (!g.rdoors) break;
          const d = g.rdoors.find(x => x.kind !== 'stop');
          if (!d) break;
          takeDoor(d); ST.waitRoom();
        }
        const out = { rooms, doors: (g.rdoors || []).map(d => d.kind + ':' + (d.stop === undefined ? '' : d.stop)), info: __T.stopInfo(), stage: g.stage };
        if (g.rdoors && g.rdoors[0].kind === 'stop') { takeDoor(g.rdoors[0]); ST.drive(60); }
        out.after = { scene: g.scene, stage: g.stage, at: g.route.at, doors: (g.doors || []).map(d => d.kind + ':' + d.stop), shop: (openShop(), g.ui === 'shop' && !!g.stock) };
        leaveShop();
        return out;`);
      const plain = r.rooms.every((x) => !x.m && (x.s === "area" ? x.r < 3 && x.a === z : x.s === "room" && ["brawl", "hold", "storm"].includes(x.k)));
      const noRepeat = r.rooms.every((x, i) => i === 0 || x.s !== "area" || x.d !== r.rooms[i - 1].d);
      twists += r.rooms.filter((x) => x.t).length;
      check(
        `stretch ${z} x${n}: ${n} ordinary rooms, then one door to the merchant`,
        r.rooms.length === n && plain && noRepeat && r.doors.join() === "stop:1" && r.info.log.length === 1 && r.info.log[0].t === "stretch" &&
          r.after.scene === "hub" && r.after.stage === "merchant" && r.after.at === 1 && r.after.doors.join() === "stop:2" && r.after.shop,
        { rooms: r.rooms.map((x) => (x.s === "area" ? x.d + (x.v ? "'" : "") : x.k) + (x.t ? "*" : "")).join(" "), doors: r.doors, after: r.after },
      );
    }
  check("room twists still roll inside stretches", twists > 0, twists);

  /* 4. every mini boss, main boss and the Chairman, after a stretch in another zone, against the same stop loaded fresh */
  const BOSSES = J(`const o = []; for (const z of STOP_ZONES) { o.push({ t: 'mini', z }); o.push({ t: 'boss', z }); } o.push({ t: 'chair' }); return o;`);
  const IGNORE = ["W", "D"]; // arena sizes are compared separately (rooms that size themselves can differ)
  BOSSES.forEach((B, bi) => {
    const from = B.z ? ZONES[(ZONES.indexOf(B.z) + 3) % ZONES.length] : ZONES[bi % ZONES.length];
    const S = JSON.stringify(B);
    const fresh = J(`routeRun(1, { stops: [${S}, { t: 'chair' }], hub: false }); ST.settleUi(); ST.waitRoom(); return ST.snap();`);
    const r = J(`ST.kinds.length = 0;
      const stops = [{ t: 'stretch', z: '${from}', n: 3 }, Object.assign(${S}, ${B.t === "chair" ? "{}" : "{ next: [2, 3, 4] }"}),
        { t: 'merchant', next: [5] }, { t: 'merchant', next: [5] }, { t: 'merchant', next: [5] }, { t: 'chair' }];
      routeRun(1, { stops, hub: false }); ST.settleUi(); ST.waitRoom();
      for (let k = 0; k < 3; k++) { ST.drive(90, true); ST.winRoom(); ST.waitDoors(); const d = g.rdoors && g.rdoors.find(x => x.kind !== 'stop'); if (d) { takeDoor(d); ST.waitRoom(); } }
      const exitDoor = g.rdoors && g.rdoors[0];
      if (!exitDoor || exitDoor.kind !== 'stop') return { err: 'no stop door after the stretch', snap: ST.snap() };
      takeDoor(exitDoor); ST.waitRoom();
      const entry = ST.snap(), prog = routeProg(), heat = g.stars;
      /* play it for 10 seconds: tells, the boss acting, the hero moving */
      const bf = ST.bossFoe(), hp0 = bf ? bf.hp : 0, x0 = g.p.x, z0 = g.p.z, sts = new Set();
      let teles = 0, moved = 0, hit = 0;
      for (let i = 0; i < 600 && g.mode === 'play' && !g.roomDone; i++) {
        g.p.hp = g.p.maxHp;   // the test hero does not die: this is about the fight running, not about winning it
        ST.drive(1, true);
        teles = Math.max(teles, g.teles.length + g.hazards.length + g.bullets.length);
        const e = ST.bossFoe(); if (e) sts.add(String(e.st || e.phase));
        moved = Math.max(moved, Math.hypot(g.p.x - x0, (g.view === 'side' ? g.p.y : g.p.z) - z0));
      }
      const bf2 = ST.bossFoe(); hit = bf && bf2 === bf ? hp0 - bf.hp : bf && bf.dead ? hp0 : 0;
      /* the win and what it pays */
      const gold0 = g.gold, ev0 = (g.wkEv || []).length, ad0 = g.areasDone.length; ST.kinds.length = 0;
      g.p.hp = Math.max(1, Math.round(g.p.maxHp / 2)); const hpLow = g.p.hp;
      if (!g.roomDone) ST.winRoom();
      ST.waitDoors(1600);
      if (${B.t === "chair" ? "true" : "false"}) for (let i = 0; i < 400 && g.mode === 'play'; i++) ST.drive(1);
      const evs = (g.wkEv || []).slice(ev0).map(e => e.t + (e.z ? ':' + e.z + ':' + e.d : ''));
      const out = { entry, prog, heat, teles, ran: +g.roomT.toFixed(1), had: !!bf, sts: [...sts].slice(0, 6), moved: +moved.toFixed(2), hit: +hit.toFixed(1), gold: g.gold - gold0, healed: g.p.hp > hpLow,
        kinds: ST.kinds.slice(), evs, areasDone: g.areasDone.slice(ad0), mode: g.mode, info: __T.stopInfo() };
      if (g.rdoors) {
        out.doors = g.rdoors.map(d => d.kind + ':' + d.stop);
        out.free = g.rdoors.every(d => Math.abs(d.x) <= W && Math.abs(d.z) <= D);
        out.apart = g.rdoors.every((d, i) => g.rdoors.every((o, j) => i === j || Math.hypot(o.x - d.x, o.z - d.z) > 1.2));
        takeDoor(g.rdoors[${bi % 3}]); ST.drive(60);
        out.next = { at: g.route.at, s: ST.snap() };
      }
      return out;`);
    if (r.err) {
      check(`${S} after ${from}`, false, r);
      return;
    }
    const diff = Object.keys(fresh).filter((k) => !IGNORE.includes(k) && JSON.stringify(fresh[k]) !== JSON.stringify(r.entry[k]));
    const sameSize = Math.abs(fresh.W - r.entry.W) < 1e-6 && Math.abs(fresh.D - r.entry.D) < 1e-6;
    check(`${S} after a ${from} stretch: the same arena, controls and clean slate as when loaded fresh`, diff.length === 0 && sameSize,
      diff.length || !sameSize ? { diff: diff.map((k) => k + ": fresh " + JSON.stringify(fresh[k]) + " / after " + JSON.stringify(r.entry[k])), W: [fresh.W, r.entry.W], D: [fresh.D, r.entry.D] } : r.entry.area + " " + r.entry.view + " " + r.entry.foes);
    /* a light check only: V plays the fights. The bot walks at the boss and swings; hits, tells and states are reported, not judged */
    check(`${S}: the fight runs for 10 s with its boss (bot: tells ${r.teles}, states ${r.sts.join("/")}, moved ${r.moved}, damage ${r.hit})`, r.had && r.ran >= 7, { ran: r.ran, had: r.had });
    const zone = B.t === "chair" ? null : B.z;
    let payOk, doorsOk;
    if (B.t === "chair") {
      payOk = r.evs.includes("chair") && r.mode === "win";
      doorsOk = true;
    } else if (B.t === "mini") {
      payOk = r.gold >= 10 && r.kinds[0] === "gift" && r.evs.some((e) => e === "mini") && r.areasDone.length === 0 && r.info.log.filter((l) => l.t === "mini").length === 1;
    } else {
      /* the five boss picks; a pick with no eligible card pays 8 gold instead (openNextPick), which a random build can hit on 'level' */
      const want = ["bless", "charm", "level", "gift", "prize"], missing = want.filter((k) => !r.kinds.includes(k));
      payOk = r.gold >= 20 + 8 * missing.length && r.healed && r.kinds.join() === want.filter((k) => r.kinds.includes(k)).join() && missing.every((k) => k === "level") && r.evs.includes("boss:" + zone + ":0") &&
        r.areasDone.join() === zone && r.info.log.filter((l) => l.t === "boss").length === 1;
    }
    if (B.t !== "chair")
      doorsOk = r.doors && r.doors.join() === "stop:2,stop:3,stop:4" && r.free && r.apart && r.next && r.next.at === 2 + (bi % 3) &&
        r.next.s.scene === "hub" && r.next.s.area === null && r.next.s.floor && !r.next.s.crOn && !r.next.s.drLive && !r.next.s.plunge && !r.next.s.vault && !r.next.s.curse && r.next.s.sword;
    check(`${S}: payout once (${B.t === "chair" ? "the run is won" : B.t === "mini" ? "half boss gold, a gift pick, mini shards" : "boss gold, heal, five picks, boss shards and its refund mark"})`, payOk,
      { gold: r.gold, kinds: r.kinds, evs: r.evs, areasDone: r.areasDone, mode: r.mode });
    if (B.t !== "chair")
      check(`${S}: three doors open in the arena and lead on cleanly`, doorsOk, { doors: r.doors, free: r.free, apart: r.apart, next: r.next && { at: r.next.at, s: r.next.s } });
  });

  /* 5. route progress climbs through the stops: 0 at the first room, 1 at the Chairman; minis and bosses keep their extra heat */
  const prog = J(`routeRun(1, { stops: [{ t: 'stretch', z: 'swarm', n: 3 }, { t: 'mini', z: 'drum' }, { t: 'merchant' }, { t: 'stretch', z: 'crawl', n: 3 }, { t: 'boss', z: 'bullet' }, { t: 'chair' }], hub: false });
    ST.settleUi(); ST.waitRoom();
    const seen = [];
    for (let k = 0; k < 14 && g.mode === 'play'; k++) {
      const S = curStop(); seen.push({ t: S ? S.t : '-', p: +routeProg().toFixed(3), h: +g.stars.toFixed(2) });
      if (S && S.t === 'chair') break;
      if (g.scene === 'hub') { stopSettle(); enterStop(routeNext()[0]); ST.waitRoom(); continue; }
      ST.winRoom(); ST.waitDoors(1600);
      if (g.rdoors) { const d = g.rdoors.find(x => x.kind !== 'stop') || g.rdoors[0]; takeDoor(d); }
      ST.drive(60); ST.waitRoom();
    }
    return seen;`);
  const ps = prog.map((x) => x.p);
  const mono = ps.every((v, i) => i === 0 || v >= ps[i - 1] - 1e-9);
  const miniHeat = prog.find((x) => x.t === "mini"), bossHeat = prog.find((x) => x.t === "boss");
  check("route progress: 0 at the start, never down, 1 at the Chairman; mini +0.5 and boss +1 heat", ps[0] === 0 && mono && prog[prog.length - 1].t === "chair" && ps[ps.length - 1] === 1 &&
    Math.abs(miniHeat.h - (1 + 2 * miniHeat.p + 0.5)) < 1e-6 && Math.abs(bossHeat.h - (1 + 2 * bossHeat.p + 1)) < 1e-6, prog);

  /* 6. a stop settles once, even if its end is reported twice */
  const once = J(`routeRun(1, { stops: [{ t: 'boss', z: 'vault' }, { t: 'merchant' }, { t: 'chair' }], hub: false }); ST.settleUi(); ST.waitRoom();
    stopSettle(true); stopSettle(true); stopClear(true); stopClear(true);
    return { log: g.route.log.length, done: g.route.done.length, areasDone: g.areasDone.slice() };`);
  check("a repeated end report settles the stop once", once.log === 1 && once.done === 1 && once.areasDone.join() === "vault", once);

  /* 7. the opening hub offers the route's first choices, with the stall */
  const start = J(`routeRun(1, { stops: [{ t: 'stretch', z: 'bullet', n: 3 }, { t: 'stretch', z: 'drum', n: 4 }, { t: 'stretch', z: 'plunge', n: 5 }, { t: 'chair' }], first: [0, 1, 2] });
    ST.settleUi();
    const o = { scene: g.scene, stage: g.stage, at: g.route.at, doors: g.doors.map(d => d.kind + ':' + d.stop + '@' + d.x) };
    const d = g.doors[1]; g.p.x = d.x; g.p.z = -D - 0.7; ST.drive(80);
    o.then = { at: g.route.at, area: g.area, room: g.areaRoom, n: g.areaLen };
    return o;`);
  check("opening hub: three doors from the route's start, the middle one starts the Drum Vaults stretch", start.scene === "hub" && start.stage === "merchant" && start.at === -1 &&
    start.doors.length === 3 && start.then.at === 1 && start.then.area === "drum" && start.then.n === 4, start);

  /* 8. the play-test address: ?route=boss.drum gives a stretch of another zone, then the Bonfire Drummer; it pays like practice and is no campaign win */
  const url = J(`const o = {}; localStorage.setItem('bbi_route', 'classic');
    for (const q of ['boss.drum', 'mini.vault', 'chair', 'sample', 'boss.moon']) {
      history.replaceState(null, '', '?route=' + q); startGame(1); ST.settleUi();
      const R = g.route; o[q] = R ? { test: R.test, stops: R.stops.map(S => S.t + (S.z ? ':' + S.z : '') + (S.n ? 'x' + S.n : '')), err: routeCheck(R), stage: g.stage } : null;
    }
    history.replaceState(null, '', '?'); startGame(1); ST.settleUi(); o.plain = { route: g.route, stage: g.stage };
    history.replaceState(null, '', '?route=boss.drum'); startGame(1); ST.settleUi();
    const wins = META.wins, runs = META.runs; stopSettle(); enterStop(1); ST.waitRoom(); ST.kinds.length = 0;
    const ev0 = (g.wkEv || []).length; areaRoomEnd(true); ST.drive(10);
    o.pr = (g.wkEv || []).slice(ev0).map(e => e.t + ':' + e.pr);
    endRun(true); o.meta = { wins: META.wins - wins, runs: META.runs - runs };
    history.replaceState(null, '', '?');
    return o;`);
  const st = (q) => url[q] && url[q].stops;
  check("play-test address: boss, mini, Chairman and sample routes, nothing without it, practice pay and no campaign win",
    url["boss.drum"].test && st("boss.drum")[1] === "boss:drum" && !st("boss.drum")[0].startsWith("stretch:drum") && st("mini.vault")[1] === "mini:vault" &&
      !st("mini.vault")[0].startsWith("stretch:vault") && st("chair").slice(-1)[0] === "chair" && st("sample").length === 10 && url.sample.err === "" &&
      url["boss.moon"] === null && url.plain.route === null && url.plain.stage === "cross" && url.pr.join() === "boss:1" && url.meta.wins === 0 && url.meta.runs === 0,
    url);

  await sleep(100);
  const errs = p.errors.map((e) => String(e).split("\n").slice(0, 3).join(" | "));
  check("no page errors", errs.length === 0, errs.slice(0, 5));
  p.close();
  console.log(fails.length ? fails.length + " FAILED" : "ALL PASSED");
  process.exit(fails.length ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
