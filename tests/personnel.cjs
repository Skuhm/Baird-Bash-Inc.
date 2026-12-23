/* Task 16 check (BBI-Claude-Tasks-10-18.md, BBI-Planning-3-Handoff.md 16): encounters, secret management, the Personnel File and the
   investigation inside the game, in jsdom, no browser. Real map runs: each encounter is met the way a player would (walk up, touch, step
   on a pad, break it) in the Room the seed put it in, the kind forced only by marking the other kinds as already met (the draw prefers
   unseen ones). Every mimic temperament twice, the custodian revisited after a choice, the Break Room tried with an encounter forced,
   the impostor's replacement and the elevator's optional fight resolved separately, the File opened from pause and the Crossroads, blank,
   partial and complete profiles, a run's end counted once, a missed clue recovered after a reload, promotions unchanged.
   Fights are won by the test; rendering is stubbed. Run: NODE_PATH=<folder with jsdom and three@0.128.0> node tests/personnel.cjs [index.html] */
"use strict";
const fs = require("fs"),
  path = require("path");
const { makePage, sleep } = require("./net-lab.cjs");
const Personnel = require("../personnel.js");
const file = process.argv[2] || path.join(__dirname, "..", "index.html");
const html = fs.readFileSync(file, "utf8").replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK");

const HELP = `window.ST = (() => {
  function settleUi() { let n = 0; while (g.ui && n++ < 40) { if (g.ui === 'pick') choose(0); else if (g.ui === 'shop') leaveShop(); else if (g.ui === 'break') leaveBreak(); else if (g.ui === 'lf') lostFoundLeave(); else break; } }
  function drive(n) { for (let i = 0; i < n; i++) { if (g.mode !== 'play') return; settleUi(); if (g.p) g.p.hp = g.p.maxHp; update(STEP); } }
  function inRoom() { return g.trans <= 0 && !g.roomDone && (g.scene === 'area' || g.scene === 'room' || g.scene === 'boss'); }
  function settle(max) { for (let i = 0; i < (max || 600); i++) { drive(1); if (g.mode !== 'play' || (g.trans <= 0 && (inRoom() || g.scene === 'hub' || g.rdoors))) return; } }
  function winRoom() {
    if (g.scene === 'area') areaRoomEnd(true);
    else if (g.scene === 'boss') { const b = boss(); if (b && !b.dead) bossDie(b); }
    else roomEnd(true);
  }
  function waitOut(max) { for (let i = 0; i < (max || 1800); i++) { drive(1); if (g.rdoors || g.mode !== 'play' || (g.trans <= 0 && !g.roomDone && i > 2)) return; } }
  function cm() { return g.route && g.route.cm; }
  function can(target) {
    const map = cm().map, N = map.nodes, c = {}, sx = map.sx, nx = id => (N[id] ? N[id].next : sx.nodes[id].next);
    for (let i = map.rows.length - 1; i >= 0; i--) for (const id of map.rows[i]) c[id] = id === target || N[id].next.some(t => c[t]);
    if (sx) for (const id in sx.nodes) c[id] = id === target || sx.nodes[id].next.some(t => c[t]);
    return c;
  }
  function stopId(d) { return g.route.stops[d.stop].id; }
  /* play on (winning every fight) until the run has entered target; doors are picked toward it the way a player would walk */
  function goTo(target, prefer) {
    let guard = 0; const c = can(target);
    settleUi(); settle();
    while (g.mode === 'play' && guard++ < 400) {
      const run = cm().run;
      if (run.cur === target || (run.at === target && !run.cur)) { settle(); return true; }
      settleUi();
      if (g.scene === 'hub' && g.trans <= 0) {
        const ds = (g.doors || []).filter(d => d.kind === 'stop'), d = ds.find(d => prefer && prefer(d)) || ds.find(d => c[stopId(d)]);
        if (!d) return false;
        startTrans(() => { stopSettle(); enterStop(d.stop, d.from); }); settle();
      } else if (inRoom()) {
        winRoom(); waitOut();
        if (g.mode !== 'play') break;
        if (g.rdoors) { const st = g.rdoors.filter(d => d.kind === 'stop'); const d = st.length ? (st.find(d => prefer && prefer(d)) || st.find(d => c[stopId(d)])) : g.rdoors[0]; if (!d) return false; takeDoor(d); settle(); }
        else settle();
      } else if (g.rdoors && g.trans <= 0) { const st = g.rdoors.filter(d => d.kind === 'stop'); const d = st.length ? (st.find(d => prefer && prefer(d)) || st.find(d => c[stopId(d)])) : g.rdoors[0]; if (!d) return false; takeDoor(d); settle(); }
      else drive(1);
    }
    return false;
  }
  /* inside the current Assignment: win Rooms until Room k (0 = the first) is the one being played */
  function toRoom(k) {
    const S = curStop(); let guard = 0;
    while (secRoomIdx(S) < k && guard++ < 10) { winRoom(); waitOut(); if (g.rdoors) { takeDoor(g.rdoors[0]); settle(); } else settle(); }
    drive(2);
    return secRoomIdx(S) === k && inRoom();
  }
  /* win the rest of the current stop's Rooms; returns the doors offered at its end */
  function endStop() {
    const at = g.route.at; let guard = 0;
    while (g.mode === 'play' && guard++ < 12) {
      if (inRoom()) { winRoom(); waitOut(); }
      if (g.rdoors && g.rdoors.some(d => d.kind === 'stop')) return g.rdoors;
      if (g.rdoors) { takeDoor(g.rdoors[0]); settle(); continue; }
      if (g.route.at !== at) return null;
      drive(1);
    }
    return g.rdoors;
  }
  /* play on to the end on the first door each time */
  function finish() {
    let guard = 0;
    while (g.mode === 'play' && guard++ < 400) {
      settleUi();
      if (g.scene === 'hub' && g.trans <= 0) { const d = (g.doors || []).filter(d => d.kind === 'stop')[0]; if (!d) return 'stuck'; startTrans(() => { stopSettle(); enterStop(d.stop, d.from); }); settle(); }
      else if (inRoom()) { winRoom(); waitOut(); if (g.rdoors) { const st = g.rdoors.filter(d => d.kind === 'stop' && !d.sec); takeDoor(st[0] || g.rdoors[0]); settle(); } else settle(); }
      else if (g.rdoors && g.trans <= 0) { const st = g.rdoors.filter(d => d.kind === 'stop' && !d.sec); takeDoor(st[0] || g.rdoors[0]); settle(); }
      else drive(1);
    }
    return g.mode;
  }
  function at(x, z, n) { for (const q of g.ps) { q.x = x; q.z = z; q.vx = q.vz = 0; } drive(n || 2); }
  function off() { at(0, D - 1.3, 2); }
  function newMapRun(wins) { localStorage.setItem('bbi_route', 'map'); META.wins = wins; startGame(1); settleUi(); return cm(); }
  return { settleUi, drive, settle, winRoom, waitOut, inRoom, goTo, toRoom, endStop, finish, at, off, cm, newMapRun, can };
})(); 'ok'`;
const PFH = `window.PFT = (() => {
  // the next encounter drawn will be this kind: every other kind counts as met once (the draw prefers unseen ones)
  function force(k) { const P = META.pf; const all = ['mimic:friendly', 'mimic:mischievous', 'mimic:hostile', 'disguise', 'spirit', 'regular']; for (const x of all) P.enc[x] = Math.max(P.enc[x] | 0, 1); for (const x of all) if (x !== k) P.enc[x] = Math.max(P.enc[x], (P.enc[k] | 0) + 1); }
  // a stretch on this map run whose Rooms hold an encounter (top view, no Task 15 Room puzzle there): { id, room }
  function findStop() {
    for (const S of g.route.stops) {
      if (S.t !== 'stretch' || S.z === 'plunge' || S.z === 'drum') continue;
      for (let r = 0; r < S.n; r++) { const e = Personnel.encounter({ stop: 'stretch', view: 'top', key: 'e:' + g.runId + ':' + S.id, rooms: S.n, room: r, regularOk: true }, META.pf); if (e) return { id: S.id, room: r, e }; }
    }
    return null;
  }
  // go to that stop's Room with the encounter in it: null when Task 15 took the Room or the run went elsewhere
  function reach(f) { if (!ST.goTo(f.id)) return null; if (!ST.toRoom(f.room)) return null; ST.drive(2); return g.pfE || null; }
  function step(n) { for (let i = 0; i < n; i++) { if (g.mode !== 'play') return; update(STEP); } }   // no healing
  return { force, findStop, reach, step };
})(); 'ok'`;

(async () => {
  const p = await makePage(file, "personnel", { html });
  const ev = (c) => p.ev(c);
  const J = (c) => JSON.parse(ev("JSON.stringify((() => {" + c + "})())"));
  const fails = [];
  const check = (name, ok, info) => { console.log((ok ? "PASS " : "FAIL ") + name + (info !== undefined ? " " + JSON.stringify(info) : "")); if (!ok) fails.push(name); };
  await sleep(300);
  ev(HELP); ev(PFH);
  ev(`META.disc = CampaignSecrets.blank(); META.pf = Personnel.blank(); saveMeta(); 'ok'`);
  /* run: a fresh map run, forced kind, reached Room; tries up to n runs (seeds vary) */
  const encounter = (kind, body, n) => {
    for (let t = 0; t < (n || 14); t++) {
      const r = J(`const cm = ST.newMapRun(2); PFT.force(${JSON.stringify(kind)}); const f = PFT.findStop(); if (!f || f.e.k !== ${JSON.stringify(kind)}) return { skip: 1 };
        const E = PFT.reach(f); if (!E || E.k !== ${JSON.stringify(kind)}) return { skip: 1, why: 'room' }; ${body}`);
      if (!r.skip) return r;
    }
    return null;
  };

  /* 1. friendly mimic: a tell before touching it, a gift on touch, its clue, counted once */
  const fr = (n) => encounter("mimic:friendly", `
    const blink = []; for (let i = 0; i < 8; i++) { PFT.step(10); blink.push(E.lights[0].visible); }
    g.p.hp = g.p.maxHp; const gold0 = g.gold, met0 = META.pf.enc['mimic:friendly'];
    ST.at(E.x, E.z, 3);
    return { prop: E.prop, blinkOn: blink.some(x => x), blinkOff: blink.some(x => !x), gold: g.gold - gold0, met: META.pf.enc['mimic:friendly'] - met0, clue: !!META.pf.cons.found['0'], learned: !!META.pf.learned.friendly, done: E.done };`);
  const f1 = fr(), f2 = fr();
  check("16.04/16.07 friendly mimic: blinking green lights before you touch it, then a gift (gold at full HP), its tell learned and the shredded-memo clue",
    f1 && f1.blinkOn && f1.blinkOff && f1.gold === 8 && f1.met === 1 && f1.learned && f1.clue && f1.done, f1);
  check("16.04 friendly mimic again in a later run: the same behaviour, counted again (twice in all)", f2 && f2.gold === 8 && f2.met === 1 && f2.done, f2);

  /* 2. mischievous mimic: twitches while nobody is close, snatches gold and runs, caught for the gold back and a bonus */
  const mi = () => encounter("mimic:mischievous", `
    ST.at(0, -D + 2, 2); const moves = []; for (let i = 0; i < 30; i++) { PFT.step(2); moves.push(E.pr.mesh.rotation.y !== 0 || Math.abs(E.pr.mesh.position.x - E.x) > 1e-4); }
    g.gold = 20; const x0 = E.x, z0 = E.z;
    ST.at(E.x, E.z, 2); const after = g.gold, moved = Math.hypot(E.x - x0, E.z - z0) > 0.5;
    ST.at(0, -D + 2, 3); ST.at(E.x, E.z, 3);
    return { twitch: moves.some(Boolean), snatched: 20 - after, moved, back: g.gold, done: E.done };`);
  const m1 = mi(), m2 = mi();
  check("16.05/16.07 mischievous mimic: twitches when nobody is near, snatches 6 gold and moves, then gives it back with 3 more when caught",
    m1 && m1.twitch && m1.snatched === 6 && m1.moved && m1.back === 23 && m1.done, m1);
  check("16.05 mischievous mimic again in a later run", m2 && m2.snatched === 6 && m2.back === 23, m2);

  /* 3. hostile mimic: a red breathing glow, bites when you come close, breaks for gold.
     Testing 1 Round 8: the old fixture stood beside it for five steps once and read the hero's health. A bite is a hit like any other: a hero
     who drew Light Feet dodges one in ten (hurtPlayer), and then nothing is lost and the next bite is 1.2 s away. "hurt": 0 twice in the
     retest's runs. The fixture now waits, on the game's own clock, until nothing covers the hero (no hit protection, dash, freeze, door) and the mimic may bite, stands
     beside it, and reads each bite as the game makes it: that the mimic bit (its own clock moved), that the blow came from its place, and what
     it cost. A bite that costs nothing is kept with its reason and the hero stands there for the next, at most 6. Nothing is added to the
     bite, the dodge or the hero. rig: the controls, "dodge" (Light Feet held and the first dodge roll a success) and "tame" (a mimic that never bites) */
  const ho = (rig) => encounter("mimic:hostile", `
    const sc = []; for (let i = 0; i < 6; i++) { PFT.step(8); sc.push(E.pr.mesh.scale.y); }
    const bites = [], hurt0 = hurtPlayer, PR0 = PR, insp0 = hasInsp, rig = ${JSON.stringify(rig || '')}; let call = null, forced = false;
    hurtPlayer = function (n, sx, sz, shot, pl) { const mine = sx === E.x && sz === E.z, h = g.p.hp, was = { iframe: g.p.iframe, dashI: g.p.dashI, winT: g.winT, trans: g.trans }, r0 = forced = mine && rig === 'dodge' && !bites.length, r = hurt0.apply(this, arguments); forced = false; if (mine) call = { landed: r, lost: h - g.p.hp, was }; return r; };
    if (rig === 'dodge') { hasInsp = function (id) { return forced && id === 'feet' ? true : insp0.apply(this, arguments); }; PR = function () { return forced ? 0 : PR0.apply(this, arguments); }; }
    let waited = 0; const covered = () => g.p.iframe > 0 || g.p.dashI > 0 || g.winT > 0 || g.trans > 0 || g.hitstop > 0 || !!(E.biteT && g.time - E.biteT <= Personnel.NUM.biteEvery);
    try {
      while (bites.length < 6 && !bites.some(b => b.lost > 0) && waited < 1800) {
        if (covered()) { g.p.x = 0; g.p.z = D - 1.3; PFT.step(1); waited++; continue; }
        g.p.hp = g.p.maxHp; call = null;
        let n = 0; for (; n < 12 && !call; n++) { if (rig === 'tame') E.biteT = g.time; g.p.x = E.x; g.p.z = E.z + E.pr.d + 0.5; g.p.vx = g.p.vz = 0; PFT.step(1); }
        if (rig === 'tame') E.biteT = 0;
        bites.push({ bit: !!call, steps: n, lost: call ? call.lost : 0, landed: call ? call.landed : null, feet: hasInsp('feet'), insp: g.insp, was: call && call.was, hero: [g.p.x, g.p.z], mimic: [E.x, E.z], area: g.area, near: pfNear(E, g.p) });
        if (g.mode !== 'play') break;
      }
    } finally { hurtPlayer = hurt0; PR = PR0; hasInsp = insp0; }
    const hit = bites.find(b => b.lost > 0), hurt = hit ? hit.lost : 0; g.p.hp = g.p.maxHp; const gold0 = g.gold;
    hitProp(E.pr, 9999); PFT.step(2);
    return { glow: !!E.glow, breathe: Math.max(...sc) - Math.min(...sc) > 0.02, hurt, bites, gold: g.gold - gold0, done: E.done, met: META.pf.enc['mimic:hostile'] };`);
  const h1 = ho(), h2 = ho();
  const bit = (h) => h && h.hurt > 0 && h.bites.every((b) => b.bit) && h.bites[h.bites.length - 1].landed === true;
  for (const h of [h1, h2]) if (h && h.bites.length > 1) console.log("note: a bite that cost nothing came first, kept: " + JSON.stringify(h.bites));
  check("16.06/16.07 hostile mimic: red glow and breathing before contact, bites a hero who comes close, breaks for 12 gold",
    h1 && h1.glow && h1.breathe && bit(h1) && h1.gold === 12 && h1.done, h1);
  check("16.06 hostile mimic again in a later run", h2 && bit(h2) && h2.gold === 12 && h2.met >= 2, h2);
  const hd = ho("dodge"), ht = ho("tame");
  check("16.06 control: a hero who dodges the first bite (Light Feet, the roll forced): the bite is read as one that cost nothing, and the next one hurts",
    hd && bit(hd) && hd.bites.length === 2 && hd.bites[0].bit && hd.bites[0].landed === false && hd.bites[0].lost === 0 && hd.bites[0].near, hd);
  check("16.06 control: a mimic that never bites is not read as biting", ht && !bit(ht) && ht.hurt === 0 && ht.bites.length === 6 && ht.bites.every((b) => !b.bit), ht);

  /* 4. the Break Room stays safe: no encounter however the profile and seeds are set */
  const br = J(`const cm = ST.newMapRun(2); PFT.force('mimic:hostile');
    const R = g.route, i = R.stops.findIndex(s => s.t === 'break'); if (i < 0) return { skip: 1 };
    R.at = i; g.stage = 'break'; enterHub(false); pfRoomSetup(); const a = g.pfE;
    let n = 0; for (let k = 0; k < 400; k++) for (let r = 0; r < 5; r++) if (Personnel.encounter({ stop: 'break', stage: 'break', view: 'top', key: 'b' + k, rooms: 5, room: r, regularOk: true }, META.pf)) n++;
    return { e: a, n, props: g.props.length, kids: pfRG.children.length };`);
  check("16.08 Break Room: entering one with an encounter forced spawns nothing, and no seed ever puts one there", br && !br.skip && br.e === null && br.n === 0 && br.kids === 0, br);

  /* 5. disguised employee -> the impostor Manager stands in at the next Manager, counted once; first time, then the repeat reward */
  const dis = () => encounter("disguise", `
    const unm0 = META.pf.unm; ST.at(E.x, E.z, 2); const early = META.pf.unm - unm0;
    ST.winRoom(); ST.at(E.x, E.z, 3);
    const unm = META.pf.unm - unm0, clue = !!META.pf.cons.found['1'], flag = g.pfRun.unmask, tail = !!E.tail;
    const R = g.route, here = ST.cm().run.cur || ST.cm().run.at, mi = R.stops.findIndex((s, i) => s.t === 'mini' && R.done.indexOf(i) < 0 && ST.can(s.id)[here]);
    if (mi < 0) return { early, unm, clue, flag, noMini: 1 };
    const target = R.stops[mi].id, orig = R.stops[mi].z;
    if (!ST.goTo(target)) return { early, unm, clue, flag, err: 'mini' };
    const S = curStop(), sh = g.pfRun.smShort | 0, others = sh === 2 ? pfUsedZones(R.at, true) : sh === 1 ? pfUsedZones(R.at, 'mgr') : pfUsedZones(R.at);
    const done0 = R.done.length, log0 = R.log.length, sm0 = META.pf.sm.impostor ? META.pf.sm.impostor.n : 0, gold0 = g.gold, beat0 = META.risk.beat.slice();
    ST.winRoom(); const q = g.queue.slice();
    ST.waitOut();
    const fights = Personnel.tierCount(g.pfRun.fights);
    return { early, unm, clue, flag, tail, sm: S.sm, from: S.smFrom, orig, z: S.z, area: g.area, dup: others.indexOf(S.z) >= 0, q, done: R.done.length - done0, log: R.log.length - log0,
      n: (META.pf.sm.impostor ? META.pf.sm.impostor.n : 0) - sm0, first: META.pf.sm.impostor ? META.pf.sm.impostor.first : 0, short: g.pfShort | 0, used: pfUsedZones(R.at), ui: g.ui, mode: g.mode, scene: g.scene, at: R.at, mi, rv: JSON.stringify(R.rv || {}), x: JSON.stringify(g.pfRun), title: META.pf.titles.indexOf('impostor') >= 0, clue3: !!META.pf.cons.found['3'], gold: g.gold - gold0, fights, pending: META.pf.c.pending | 0, newBeat: META.risk.beat.filter(x => beat0.indexOf(x) < 0), beatAll: META.risk.beat.slice() };`, 20);
  const d1 = dis();
  check("16.01/16.07 disguised employee: a tail on their shadow; nothing before the Room is won; walking up then unmasks them (clue 2 of the file)",
    d1 && d1.tail && d1.early === 0 && d1.unm === 1 && d1.clue && d1.flag, d1);
  check("16.09/16.10 the next Manager is an impostor: another zone's Manager nowhere else on the route stands in, and the stop settles once",
    d1 && d1.sm === "impostor" && d1.from === d1.orig && d1.z !== d1.orig && !d1.dup && d1.done === 1 && d1.log === 1 && d1.fights.mini === 1, d1);
  check("Audit 2 P0 the beaten-opponent record (and the File's Management Directory) names the Manager actually fought, never the one on the sign, at once",
    d1 && d1.beatAll && d1.beatAll.indexOf("mini:" + d1.z) >= 0 && d1.newBeat.indexOf("mini:" + d1.from) < 0, d1 && { newBeat: d1.newBeat, beatAll: d1.beatAll, z: d1.z, from: d1.from });
  check("16.13/16.14/16.15 first defeat: title, discovery, clue 4 and the exclusive Charm on file as pending content (not granted), plus the Manager's own gift",
    d1 && d1.first === 1 && d1.n === 1 && d1.title && d1.clue3 && d1.pending >= 1 && JSON.stringify(d1.q) === JSON.stringify(["gift"]), d1);
  const d2 = dis();
  check("16.12 the impostor again in a later run: the repeatable reward (15 gold and a Charm pick) on top of the Manager's gift, counted once more",
    d2 && d2.sm === "impostor" && d2.n === 1 && JSON.stringify(d2.q) === JSON.stringify(["gift", "charm"]) && d2.gold >= 15 && d2.done === 1, d2);

  /* 6. the night custodian: pads after the Room is won, a pass remembered, help moves the stage on */
  const reg = (choice) => encounter("regular", `
    const signs0 = !!E.signed; const line = E.line.text;
    ST.winRoom(); ST.drive(2);
    const pad = E.pads[${choice === "pass" ? 1 : 0}]; const gold0 = g.gold;
    ST.at(0, -D + 2, 2); ST.at(pad[0], pad[1], 3);
    return { signs0, signed: !!E.signed, line, stage: META.pf.reg.stage, choice: META.pf.reg.choice, met: META.pf.reg.met, gold: g.gold - gold0, done: E.done };`);
  ev(`META.pf.reg = { stage: 0, met: 0, last: '', choice: '', runs: [] }; saveMeta(); 'ok'`);
  const r1 = reg("pass"), r2 = reg("help");
  check("16.03 the custodian: their two pads show once the Room is won; 'Not now' keeps the stage and is remembered", r1 && !r1.signs0 && r1.signed && r1.stage === 0 && r1.choice === "pass" && r1.met === 1, r1);
  check("16.03 next run they remember ('Busy last time?'); helping moves them to stage 1 and pays", r2 && /^Busy last time\?/.test(r2.line) && r2.stage === 1 && r2.choice === "help" && r2.gold === 6 && r2.met === 2, r2);

  /* 7. a cold spot (supernatural): walk through it once the Room is won: clue 5 of the file */
  const sp = encounter("spirit", `ST.at(E.x, E.z, 2); const early = META.pf.spirit; ST.winRoom(); ST.at(E.x, E.m.position.z, 3);
    return { early, n: META.pf.spirit, clue: !!META.pf.cons.found['4'], done: E.done };`);
  check("16.02 supernatural encounter: a drifting pale shape; after the Room is won, walking through it counts and gives a clue", sp && sp.early === 0 && sp.n >= 1 && sp.clue && sp.done, sp);

  /* 8. the optional extra: an unmarked elevator among the doors; its fight counts toward nothing and pays its own reward */
  const ex = () => {
    for (let t = 0; t < 10; t++) {
      const r = J(`const cm = ST.newMapRun(2); META.pf.reg.stage = 3; META.pf.enc = { 'mimic:friendly': 9, 'mimic:mischievous': 9, 'mimic:hostile': 9, disguise: 9, spirit: 9, regular: 9 };
        const S = g.route.stops.find(s => s.t === 'stretch' && s.z !== 'plunge' && s.z !== 'drum'); if (!S) return { skip: 1 };
        if (!ST.goTo(S.id)) return { skip: 1 };
        const ds = ST.endStop(); if (!ds) return { skip: 1, why: 'doors' };
        const x = ds.find(d => d.kind === 'xmgr'); if (!x) return { skip: 1, why: 'no elevator', kinds: ds.map(d => d.kind) };
        const R = g.route, s0 = { done: R.done.length, log: R.log.length, won: g.bossWon.length, done2: g.areasDone.length, risk: META.risk.beat.length, shards: META.shards, total: META.total, sk: META.wk.sk.length };
        const n0 = ds.length; takeDoor(x); ST.settle();
        const inX = !!g.pfX, area = g.area, mini = g.mini;
        ST.winRoom(); const q = g.queue.slice(); ST.waitOut(); ST.drive(Math.ceil(1 / STEP));
        const back = (g.rdoors || []).map(d => d.kind);
        return { n0, inX, area, z: x.mz, mini, q, back, done: R.done.length - s0.done, log: R.log.length - s0.log, won: g.bossWon.length - s0.won, done2: g.areasDone.length - s0.done2,
          risk: META.risk.beat.length - s0.risk, shards: META.shards - s0.shards, total: META.total - s0.total, first: META.pf.sm.elevator && META.pf.sm.elevator.first, n: META.pf.sm.elevator && META.pf.sm.elevator.n,
          title: META.pf.titles.indexOf('between') >= 0, fights: Personnel.tierCount(g.pfRun.fights), extraLogged: g.pfRun.fights.some(f => f.extra) };`);
      if (!r.skip) return r;
    }
    return null;
  };
  const x1 = ex(), x2 = ex();
  check("16.11 unmarked elevator: an extra door at an Assignment's end; its Manager fight adds no route stop, boss win, beaten record, shard or tier count",
    x1 && x1.inX && x1.area === x1.z && x1.done === 0 && x1.log === 0 && x1.won === 0 && x1.done2 === 0 && x1.risk === 0 && x1.shards === 0 && x1.total === 0 && x1.fights.mini === 0 && x1.extraLogged, x1);
  check("16.13 first elevator fight: title and discovery (the exclusive Power stays pending content); then back to the same Assignment's doors, without the elevator",
    x1 && x1.first === 1 && x1.title && JSON.stringify(x1.q) === "[]" && x1.back.length >= 1 && x1.back.indexOf("xmgr") < 0 && x1.back.indexOf("stop") >= 0, x1);
  check("16.12 elevator again in a later run: the repeatable reward (a Charm pick), still counting toward nothing", x2 && x2.n === 2 && JSON.stringify(x2.q) === '["charm"]' && x2.done === 0 && x2.shards === 0, x2);

  /* 9. the Personnel File from the pause screen and from the Crossroads desk */
  const pf = J(`const cm = ST.newMapRun(1); ST.settleUi();
    ST.at(PFX.desk[0], PFX.desk[1], 3);
    const hub = { ui: g.ui, shown: !$('personnel').classList.contains('hidden'), tabs: $('pfTabs').children.length };
    $('pfBack').click(); const closed = { ui: g.ui, hidden: $('personnel').classList.contains('hidden') };
    ST.at(0, 0, 3); pauseGame(); $('pfBtn').click();
    const pz = { mode: g.mode, shown: !$('personnel').classList.contains('hidden'), pauseHidden: $('pause').classList.contains('hidden') };
    const names = Array.from($('pfTabs').children).map(b => b.textContent.replace(/ \\d+\\/\\d+$/, ''));
    $('pfBack').click(); const back = !$('pause').classList.contains('hidden'); resumeGame();
    return { hub, closed, pz, names, back, mode: g.mode };`);
  check("16.22 Crossroads entry: stepping on the desk pad opens the File; Back returns to the hub", pf.hub.ui === "pf" && pf.hub.shown && pf.hub.tabs === 9 && pf.closed.ui === null && pf.closed.hidden, pf);
  check("16.23 pause entry: the File opens from the pause screen and Back returns to it",
    pf.pz.mode === "pause" && pf.pz.shown && pf.pz.pauseHidden && pf.back && pf.mode === "play", pf);
  check("16.19-16.29 nine sections: Employee Profile, Performance Reviews, Training Manual, both Directories, Recipe Book, Corporate Assets, Confidential Files, Employment History",
    JSON.stringify(pf.names) === JSON.stringify(Personnel.SECTIONS.map(s => s.name)), pf.names);

  /* 10. blank, partial and complete profiles; unlisted secrets never leak through labels, totals, search or badges */
  const vis = J(`function snap() { const S = pfSections(); return { tot: S.map(s => Personnel.totals(s.entries)), text: S.map(s => Personnel.view(s.entries).map(e => e.label + ' ' + e.text).join('|')).join('||') }; }
    META.pf = Personnel.blank(); META.disc = CampaignSecrets.blank(); META.mys = Mystery.normProf(null); META.wk.rec = []; META.risk = OptionalRisk.bookBlank();
    const blank = snap();
    const leak = ['Impostor', 'Between Floors', 'Sleuth', 'Something Is Off', 'Conspiracy', 'shredded', 'Rerouted', 'three dials', 'Unmasked'].filter(w => blank.text.indexOf(w) >= 0);
    // a hidden entry added to the catalog changes nothing for a blank profile (the unlisted rows are already there: compare by removing them)
    const S0 = pfSections(), conf = S0.find(s => s.id === 'conf'), unl = conf.entries.filter(e => e.vis === 'unlisted' && !e.found).length;
    const confNo = Personnel.totals(conf.entries.filter(e => !(e.vis === 'unlisted' && !e.found)));
    META.pf.fn.search = 1; PF_UI.from = 'title'; showScreen('personnel'); pfRender(); PF_UI.q = 'impostor'; pfRender(); const sr = $('pfTot').textContent + $('pfBody').textContent;
    // partial: a clue and a secret Manager
    META.pf = Personnel.clueFind(META.pf, 1, 'x').prof; META.pf = Personnel.settle(META.pf, 'impostor', 'x:1').prof; META.pf.unm = 1;
    const part = snap();
    // complete: every clue, every accomplishment
    for (let k = 0; k < 5; k++) META.pf = Personnel.clueFind(META.pf, k, 'y').prof;
    META.pf = Personnel.award(META.pf, { wins: 9, runs: 30, kills: 2000, assign: 20, profs: 3, recipes: 4, secrets: 5, clues: 5, social: 12, mgmt: 9, smgmt: 1, ot: 2, flawless: 12, coop: 1, pvp: 1 }).prof;
    const full = snap(); showScreen(null);
    return { leak, unl, confBlank: blank.tot[7], confNo, sr, partConf: part.tot[7], partMgmt: part.tot[4], blankMgmt: blank.tot[4], fullConf: full.tot[7], fullProf: full.tot[0], blankProf: blank.tot[0],
      impostorPart: part.text.indexOf('Impostor') >= 0, conclusion: full.text.indexOf('not written yet') >= 0 };`);
  check("16.33/16.34 blank profile: no unlisted secret's name in any section, and its totals equal the totals without the unlisted rows; search finds nothing",
    vis.leak.length === 0 && vis.unl > 0 && JSON.stringify(vis.confBlank) === JSON.stringify(vis.confNo) && /^0 found/.test(vis.sr), vis);
  check("16.30-16.32 partial profile: the investigation file appears (found clue in full, the rest redacted and counted), the impostor is listed once met",
    vis.partConf.listed > vis.confBlank.listed && vis.partConf.known >= 2 && vis.impostorPart && vis.partMgmt.listed > vis.blankMgmt.listed, vis);
  check("16.54 complete profile: every clue known and the open conclusion shown; accomplishments all earned", vis.conclusion && vis.fullConf.known >= 5 && vis.fullProf.known > vis.blankProf.known, vis);

  /* 11. accomplishments from real events: a run's end (once per run id), PvP, Overtime; each grant once */
  const acc = J(`META.pf = Personnel.blank(); META.wins = 0; saveMeta();
    const cm = ST.newMapRun(0); const id = g.runId;
    g.kills = 120; g.clean = 10; const mode = ST.finish();
    const a = JSON.parse(JSON.stringify(META.pf));
    pfRunEnd(true); const b = JSON.parse(JSON.stringify(META.pf));   // the same result again: nothing more
    pfMatch(true, 'duel', 111); pfMatch(true, 'duel', 111); pfOt('run:x'); pfOt('run:x'); pfAward(true);
    const c = META.pf;
    return { mode, hist: a.hist.length, kills: a.c.kills, again: b.c.kills, assign: a.c.assign, histAgain: b.hist.length, acc: Object.keys(c.acc), pvp: c.c.pvp, ot: c.c.ot, titles: c.titles, last: a.hist[a.hist.length - 1] };`);
  check("16.21/16.35/16.36/16.44 a finished run: Employment History gets one line, kills and clean Rooms count once (the same result again adds nothing)",
    acc.mode === "win" && acc.hist === 1 && acc.histAgain === 1 && acc.kills >= 120 && acc.again === acc.kills && acc.assign >= 3 && acc.last.end === "win", acc);
  check("16.35/16.36/16.37/16.44/16.46/16.43 career, combat, professional, efficiency, competitive and Overtime accomplishments land once each, with their titles",
    ["first-win", "hundred", "assign10" ].filter(x => acc.acc.indexOf(x) >= 0).length >= 2 && acc.acc.indexOf("pvp1") >= 0 && acc.acc.indexOf("ot1") >= 0 && acc.acc.indexOf("flawless10") >= 0 && acc.pvp === 1 && acc.ot === 1 && acc.titles.indexOf("rival") >= 0, acc);

  /* 12. the investigation: a missed clue becomes a Records request at the Crossroads in a later run; kept after a reload */
  const miss = encounter("mimic:friendly", `
    META.pf.cons = { found: {}, seen: {}, miss: [] }; pfClueSeen(0);
    const seen = !!META.pf.cons.seen['0'];
    endRun(false); const missed = META.pf.cons.miss.slice();
    const snap = localStorage.getItem(SAVE_KEY); META.pf = Personnel.blank(); mergeSave(JSON.parse(snap)); const kept = META.pf.cons.miss.slice();
    ST.newMapRun(1); ST.settleUi(); const pad = Personnel.clueRecover(META.pf);
    ST.at(PFX.req[0], PFX.req[1], 3);
    return { seen, missed, kept, pad, found: !!META.pf.cons.found['0'], after: Personnel.clueRecover(META.pf) };`);
  check("16.53/16.55 a clue whose source was left becomes recoverable; after a reload a Records request at the Crossroads gives it back once",
    miss && miss.seen && JSON.stringify(miss.missed) === "[0]" && JSON.stringify(miss.kept) === "[0]" && miss.pad === 0 && miss.found && miss.after === -1, miss);

  /* 13. promotions never depend on the investigation; an old save without the profile loads */
  const pro = J(`META.wins = 4; META.pf = Personnel.blank(); const a = ST.newMapRun(4).map.bracket;
    for (let k = 0; k < 5; k++) META.pf = Personnel.clueFind(META.pf, k, 'z').prof; const b = ST.newMapRun(4).map.bracket;
    const old = JSON.parse(localStorage.getItem(SAVE_KEY)); delete old.pf; old.total = META.total + 1; const ok = mergeSave(old);
    const keptPf = Object.keys(META.pf.cons.found).length === 5; META.pf = Personnel.blank(); old.total += 1; mergeSave(old);
    return { a, b, same: JSON.stringify(a) === JSON.stringify(b), ok, keptPf, pf: JSON.stringify(META.pf) === JSON.stringify(Personnel.blank()), career: JSON.stringify(CampaignMap.career(4)) };`);
  check("16.56 the same promotion bracket with or without the investigation; an old save without a Personnel File keeps this profile (Audit 2 P0) and loads blank on a blank one",
    pro.same && pro.ok && pro.keptPf && pro.pf, pro);

  /* 14. live versus pending content */
  const inv = J(`const L = Personnel.inventory(pfReg()); return { pending: L.filter(x => x.status === 'pending').map(x => x.src + ':' + x.id), live: L.filter(x => x.status === 'live').length };`);
  check("16.18 the reward inventory: the exclusive Charm and Power are pending content (not in the item list); everything else is live",
    JSON.stringify(inv.pending.sort()) === JSON.stringify(["elevator:x-audit-trail", "impostor:x-forged-badge"]) && inv.live > 20, inv);

  const errs = J(`return (window.__errs || []).slice(0, 5);`);
  console.log(fails.length ? "\n" + fails.length + " FAILED" : "\nALL PASS");
  p.close && p.close();
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
