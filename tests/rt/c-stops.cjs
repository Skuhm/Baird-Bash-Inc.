// Runtime checks 05.10, 05.12, 05.14, 05.16, 05.18, 05.20, 05.22, 05.24 (games/bbi-evidence/runtime-59-sort.md): every zone's standalone
// mini boss and main boss in one drawn browser, entered after a stretch in another zone, with the game's own frame loop running.
// Per stop: the first frame (drawn, hero on screen, the same arena and clean slate as the same stop loaded fresh), movement by real
// keys, the HUD, the camera, shooting by real keys, a 15 s fight, and the payout once with its doors.
// Test aids (listed in the result): the route is chosen by the test (__T.route, the run machinery the map route uses) so each zone's
// mini and main come straight after a stretch in another zone, as tests/stops.cjs does; stretch rooms and the boss fights are won by test
// call (the simple test player does not win boss fights, B5); the hero's health is topped up during the fight; picks are answered by
// clicking the first card. One real map-route run (?route=map, the game's own CampaignMap) is sampled at the start.
// Run: NODE_PATH=... CHROMIUM_PATH=... node tests/rt/c-stops.cjs <out dir> <commit label> [zones,comma] [build.html]
"use strict";
const fs = require("fs"), path = require("path");
const { lab, sleep } = require("./lab.cjs");
const OUT = process.argv[2] || "/tmp/rt-stops", COMMIT = process.argv[3] || "?";
const ONLY = process.argv[4] && process.argv[4] !== "all" ? process.argv[4].split(",") : null;
const BUILD = process.argv[5] || undefined;
const IDS = { crawl: "05.10", bullet: "05.12", crucible: "05.14", drum: "05.16", plunge: "05.18", swarm: "05.20", trials: "05.22", vault: "05.24" };

/* page helpers, run in the game's scope. snap() is the read from tests/stops.cjs (what the last zone could leave behind) */
const HELP = `window.ST = (() => {
  const kinds = [];
  const _show = showPick;
  showPick = function (k, l) { kinds.push(k); return _show(k, l); };
  function inRoom() { return g.mode === 'play' && g.trans <= 0 && !g.roomDone && (g.scene === 'area' || g.scene === 'room' || g.scene === 'boss'); }
  function bossFoe() { return g.enemies.find(e => !e.dead && (e.boss || e.mini || e.type === 'keeper' || e.type === 'fb_chair')) || null; }
  function winRoom() { if (g.scene === 'area') areaRoomEnd(true); else if (g.scene === 'boss') { const b = boss(); if (b && !b.dead) bossDie(b); } else roomEnd(true); }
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
  /* the screen position of a point (-1..1 is on screen) */
  function ndc(x, y, z) { const v = new THREE.Vector3(x, y, z).project(camera); return [+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(3)]; }
  function heroNdc() { const p = g.p; return p ? ndc(p.x, (p.y || 0) + 0.6, p.z) : null; }
  /* the first frame a room is playable is caught inside the game's own update, so the read is from that frame, not a later poll */
  const cap = { want: false, snap: null, ndc: null, t: 0 };
  const _u = update;
  update = function (dt) { _u(dt); if (cap.want && inRoom()) { cap.want = false; cap.snap = snap(); cap.ndc = heroNdc(); cap.cam = [camera.position.x, camera.position.y, camera.position.z].map(v => +v.toFixed(2)); cap.t = performance.now(); } };
  function hud() {
    const vis = id => { const e = document.getElementById(id); if (!e) return false; const s = getComputedStyle(e); return s.display !== 'none' && s.visibility !== 'hidden' && !e.classList.contains('hidden') && e.getBoundingClientRect().width > 0; };
    const gi = goalInfo();
    return { hud: vis('hud'), goal: vis('goal'), fill: (document.getElementById('goalfill') || {}).style ? document.getElementById('goalfill').style.width : '', hpbar: vis('hpbar'),
      hptxt: (document.getElementById('hptxt') || {}).textContent || '', banner: document.getElementById('banner').classList.contains('show') ? document.getElementById('bt').textContent : '',
      lbl: gi.lbl, f: +(+gi.f || 0).toFixed(3), boss: !!gi.boss };
  }
  return { kinds, inRoom, bossFoe, winRoom, snap, ndc, heroNdc, cap, hud };
})(); 'ok'`;

(async () => {
  const L = await lab({ out: OUT, commit: COMMIT, build: BUILD });
  const { log, check, note, aid, ev, J, until, shot } = L;
  const out = L.out;
  out.metrics = [];
  let P = null;
  const blank = async (name) => {
    /* how much the drawn picture varies: a blank or one-colour frame has almost no spread */
    const buf = await P.screenshot({ path: path.join(OUT, name + ".png") });
    out.shots.push(name + ".png");
    return P.evaluate(async (b64) => {
      const img = new Image(); img.src = "data:image/png;base64," + b64; await img.decode();
      const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const x = c.getContext("2d"); x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height).data; const cols = new Set(); let sum = 0, sq = 0, n = 0;
      for (let i = 0; i < d.length; i += 4 * 37) { const l = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]; sum += l; sq += l * l; n++; cols.add((d[i] >> 4) + "," + (d[i + 1] >> 4) + "," + (d[i + 2] >> 4)); }
      const m = sum / n; return { colours: cols.size, sd: +Math.sqrt(Math.max(0, sq / n - m * m)).toFixed(1), mean: +m.toFixed(1) };
    }, buf.toString("base64"));
  };
  const answerUi = async () => {
    /* picks: click the first card; shop: leave; the Wager offer: No Wager (what a player taps) */
    for (let i = 0; i < 30; i++) {
      const s = await P.evaluate(() => {
        const vis = (id) => { const e = document.getElementById(id); return e && !e.classList.contains("hidden") && getComputedStyle(e).display !== "none"; };
        const no = document.getElementById("wgNo");
        if (window.__T.g.wgOffer && no && no.offsetParent) { no.click(); return "wager"; }
        const card = document.querySelector("#cards > *");
        if (vis("pick") && card) { card.click(); return "pick"; }
        const lb = document.getElementById("leaveBtn");
        if (vis("shop") && lb) { lb.click(); return "shop"; }
        return window.__T.g.ui ? "ui:" + window.__T.g.ui : "";
      });
      if (!s) return;
      await sleep(350);
    }
  };
  const waitRoom = (ms, what) => until(async () => { await answerUi(); return J(P, "ST.inRoom()"); }, ms, what);
  const heal = () => ev(P, "if (!window.__healT) window.__healT = setInterval(() => { if (g.p && g.mode === 'play' && g.p.hp < g.p.maxHp * 0.7) g.p.hp = g.p.maxHp; }, 300); 1");
  const unheal = () => ev(P, "clearInterval(window.__healT); window.__healT = 0; 1");
  const ready = () => until(async () => { await answerUi(); return J(P, "ST.inRoom() && !(g.countT > 0) && !g.wgOffer && !g.ui"); }, 30000, "count-in over");
  const hold = async (key, ms) => {
    await P.keyboard.down(key); await sleep(ms); await P.keyboard.up(key); await sleep(120);
  };

  try {
    P = await L.client("solo", { viewport: { width: 640, height: 400 }, query: "route=map" });
    await ev(P, HELP);

    /* ================= a real map-route run: the game's own map, its first stop entered by its own door ================= */
    L.section("map route sample");
    await ev(P, "routeRun(1); 1");
    await sleep(1500); await answerUi();
    const m0 = await J(P, "({ cm: !!(g.route && g.route.cm), at: g.route ? g.route.at : null, stops: g.route ? g.route.stops.length : 0, doors: (g.doors || []).filter(d => d.kind === 'stop').map(d => d.stop), stage: g.stage, scene: g.scene })");
    note("map route start", m0);
    check("05.x", "map route: ?route=map starts a solo run on the game's own branching map, at its start with stop doors to choose", m0.cm && m0.stops > 10 && m0.doors.length >= 1 && m0.scene === "hub", m0);
    if (m0.doors.length) {
      await L.pilot(P, { solo: true, stops: [m0.doors[0]], buy: -1 });
      const got = await until(() => J(P, "g.route.at >= 0 && ST.inRoom() ? 'at' + g.route.at : ''"), 45000, "first map stop").catch(() => 0);
      await L.stopPilots([P]);
      const m1 = await J(P, "({ at: g.route.at, stop: curStop(), scene: g.scene, area: g.area, view: g.view })");
      note("map route first stop", m1);
      check("05.x", "map route: the test player walks into a stop door and the stop it names loads", got !== 0 && m1.at === m0.doors[0], m1);
      await shot(P, "map-route-first-stop");
    }

    /* ================= every zone's mini boss and main boss ================= */
    const ZONES = await J(P, "STOP_ZONES");
    aid("route chosen by the test: a 3-room stretch in another zone, then the stop, then merchants and the Chairman (tests/stops.cjs's route)");
    aid("stretch rooms won by test call, then the stop door taken by test call (the door the hero would touch)");
    aid("hero health topped up during the 15 s fight; the boss fight then won by test call (the simple test player does not win boss fights, B5)");
    aid("picks answered by clicking the first card, the Wager offer by No Wager");
    for (const z of ZONES) {
      if (ONLY && !ONLY.includes(z)) continue;
      const id = IDS[z];
      for (const t of ["mini", "boss"]) {
        L.section(id + " " + z + " " + t);
        const from = ZONES[(ZONES.indexOf(z) + 3) % ZONES.length];
        const B = { t, z };
        /* the same stop loaded fresh, for comparison */
        /* a run that starts at this stop opens with its first Inspiration pick: it is answered first, then the next playable frame is read */
        await ev(P, "ST.cap.snap = null; ST.cap.want = false; __T.route({ stops: [" + JSON.stringify(B) + ", { t: 'chair' }], hub: false }, 1); 1");
        await waitRoom(30000, "fresh " + z + " " + t);
        await ev(P, "ST.cap.want = true; 1");
        await until(() => J(P, "!!ST.cap.snap"), 5000, "fresh cap");
        const fresh = await J(P, "ST.cap.snap");
        /* the run under test */
        await ev(P, "ST.kinds.length = 0; __T.route({ stops: [{ t: 'stretch', z: '" + from + "', n: 3 }, Object.assign(" + JSON.stringify(B) + ", { next: [2, 3, 4] }), { t: 'merchant', next: [5] }, { t: 'merchant', next: [5] }, { t: 'merchant', next: [5] }, { t: 'chair' }], hub: false }, 1); 1");
        await waitRoom(30000, "stretch room 1");
        for (let k = 0; k < 3; k++) {
          await ev(P, "ST.winRoom(); 1");
          await until(async () => { await answerUi(); return J(P, "!!g.rdoors"); }, 30000, "stretch doors " + k);
          if (k < 2) {
            await ev(P, "takeDoor(g.rdoors.find(x => x.kind !== 'stop')); 1");
            await waitRoom(30000, "stretch room " + (k + 2));
          }
        }
        const exit = await J(P, "g.rdoors.map(d => d.kind + ':' + d.stop)");
        await ev(P, "ST.cap.snap = null; ST.cap.want = true; takeDoor(g.rdoors[0]); 1");
        await waitRoom(30000, "stop entry");
        await until(() => J(P, "!!ST.cap.snap"), 5000, "entry cap");
        const entry = await J(P, "ST.cap.snap"), entryNdc = await J(P, "ST.cap.ndc");
        const pic = await blank(id + "-" + z + "-" + t + "-1-entry");
        const hud0 = await J(P, "ST.hud()");
        const diff = Object.keys(fresh).filter((k) => !["W", "D"].includes(k) && JSON.stringify(fresh[k]) !== JSON.stringify(entry[k]));
        const sameSize = Math.abs(fresh.W - entry.W) < 1e-6 && Math.abs(fresh.D - entry.D) < 1e-6;
        check(id, `${z} ${t} after a ${from} stretch (door ${exit.join("/")}): the first frame is the same arena, controls and clean slate as when loaded fresh`, exit.join() === "stop:1" && diff.length === 0 && sameSize,
          { exit, diff: diff.map((k) => k + ": fresh " + JSON.stringify(fresh[k]) + " / after " + JSON.stringify(entry[k])), W: [fresh.W, entry.W], D: [fresh.D, entry.D] });
        const onScreen = (n) => n && Math.abs(n[0]) < 0.9 && Math.abs(n[1]) < 0.9 && n[2] < 1;
        check(id, `${z} ${t}: the first frame is drawn, with the hero on screen`, pic.colours > 12 && pic.sd > 6 && onScreen(entryNdc), { pic, entryNdc });
        /* count-in and the Wager offer, then real keys */
        await ready();
        await heal();
        const hud1 = await J(P, "ST.hud()");
        const view = await J(P, "g.view");
        const m = {};
        const pos = () => J(P, "[+g.p.x.toFixed(2), +(g.p.y || 0).toFixed(2), +g.p.z.toFixed(2)]");
        /* Drum Vaults moves on the beat, one tile a step: its keys are held long enough to span beats */
        const HOLD = z === "drum" ? 1600 : 650, MIN = z === "drum" ? 0.9 : 0.4;
        let a = await pos(); await hold("KeyD", HOLD); let b = await pos(); m.right = +(b[0] - a[0]).toFixed(2);
        a = await pos(); await hold("KeyA", HOLD); b = await pos(); m.left = +(b[0] - a[0]).toFixed(2);
        if (view === "top") { a = await pos(); await hold("KeyW", HOLD); b = await pos(); m.up = +(b[2] - a[2]).toFixed(2); }
        a = await pos(); await P.keyboard.down("Space"); await sleep(180); const top = await pos(); await P.keyboard.up("Space"); await sleep(500); m.jump = +(top[1] - a[1]).toFixed(2);
        const camNdc = await J(P, "ST.heroNdc()");
        /* shots fired: the run's own shot counter (g.ad.shots, counted by every hero gun) and the hero bolts in flight */
        const s0 = await J(P, "({ shots: (g.ad && g.ad.shots) | 0, bolts: g.bolts.length, ammo: g.p.ammo })");
        await ev(P, "window.__shotMax = 0; window.__shotT = setInterval(() => { window.__shotMax = Math.max(window.__shotMax, g.bolts.length); }, 30); 1");
        await hold("KeyL", 900);
        m.boltsMax = await J(P, "(clearInterval(window.__shotT), window.__shotMax)");
        const s1 = await J(P, "({ shots: (g.ad && g.ad.shots) | 0, ammo: g.p.ammo })");
        m.shotsFired = s1.shots - s0.shots; m.ammo = [s0.ammo, s1.ammo];
        m.shotsMax = m.shotsFired; m.shots0 = 0;
        await hold("KeyJ", 400);
        const moved = view === "top" ? Math.abs(m.right) >= MIN && Math.abs(m.left) >= MIN && Math.abs(m.up) >= MIN && m.right > 0 && m.left < 0 : Math.abs(m.right) >= MIN && Math.abs(m.left) >= MIN && m.right > 0 && m.left < 0;
        check(id, `${z} ${t}: the hero moves with the real keys (${view} view: D right ${m.right}, A left ${m.left}${view === "top" ? ", W " + m.up : ""}; Space height ${m.jump})`, moved, m);
        /* the default Screen setting is "clear": the health bar is hidden and health shows by the hero when it changes (HUDO.hp 0), so
           health is read from its text; the goal bar is always on (its words are off by default, gtxt 0) */
        check(id, `${z} ${t}: the HUD is up (goal bar with the stop's own goal, health readout)`, hud1.hud && hud1.goal && !!hud1.lbl && /HP/.test(hud1.hptxt), { hud0, hud1 });
        check(id, `${z} ${t}: the camera follows the hero after moving (screen position ${JSON.stringify(camNdc)})`, onScreen(camNdc), { camNdc, entryCam: await J(P, "ST.cap.cam") });
        if (z === "bullet") check(id, `${z} ${t}: room-specific shooting: holding the shoot key fires the zone's gun (${m.shotsFired} shots, ammo ${m.ammo.join(' to ')})`, m.shotsMax > m.shots0, m);
        else note(z + " " + t + " shooting", { fired: m.shotsFired, boltsMax: m.boltsMax, ammo: m.ammo });
        /* a 15 s fight with the test player */
        const f0 = await J(P, "(() => { const e = ST.bossFoe(); return { hp: e ? e.hp : null, max: e ? e.maxHp : null, type: e ? e.type : null, x: g.p.x, z: g.p.z, rt: g.roomT }; })()");
        await ev(P, "window.__fx = { teles: 0, haz: 0, sts: {}, moved: 0, x0: g.p.x, z0: g.p.z }; window.__fxT = setInterval(() => { const F = window.__fx; const e = ST.bossFoe(); if (e) F.sts[String(e.st || e.phase)] = 1; F.teles = Math.max(F.teles, g.teles.length + g.bullets.length); F.haz = Math.max(F.haz, g.hazards.length + g.rings.length); F.moved = Math.max(F.moved, Math.hypot(g.p.x - F.x0, (g.view === 'side' ? (g.p.y || 0) : g.p.z) - F.z0)); }, 60); 1");
        /* the fight runs until 10 s of game time have passed (25 s of wall time at most: a loaded machine slows the game clock) */
        await L.pilot(P, { solo: true, buy: -1 });
        const tEnd = Date.now() + 25000;
        while (Date.now() < tEnd && (await J(P, "g.roomT - " + f0.rt)) < 10) await sleep(500);
        await L.stopPilots([P]);
        const fx = await J(P, "(clearInterval(window.__fxT), window.__fx)");
        const f1 = await J(P, "(() => { const e = ST.bossFoe(); return { hp: e ? e.hp : null, rt: g.roomT, done: !!g.roomDone, mode: g.mode, vault: typeof TVV !== 'undefined' && TVV.cracks ? TVV.cracks.length : null }; })()");
        await blank(id + "-" + z + "-" + t + "-2-fight");
        const met = { zone: z, t, view, boss: f0.type, dmg: f0.hp !== null && f1.hp !== null ? +(f0.hp - f1.hp).toFixed(1) : null, maxHp: f0.max, ran: +(f1.rt - f0.rt).toFixed(1), tells: fx.teles, hazards: fx.haz, states: Object.keys(fx.sts), moved: +fx.moved.toFixed(2), keys: m };
        out.metrics.push(met);
        check(id, `${z} ${t}: the fight runs 10 s of game time with its boss acting (states ${met.states.join("/")}, tells ${met.tells}, hazards ${met.hazards}; test player moved ${met.moved}, damage ${met.dmg})`,
          !!f0.type && met.ran >= 9 && (met.states.length > 1 || met.tells > 0 || met.hazards > 0) && f1.mode === "play", met);
        /* the win and what it pays, read twice to see it pays once */
        await unheal();
        const p0 = await J(P, "({ gold: g.gold, ev: (g.wkEv || []).length, ad: g.areasDone.length, hp: (g.p.hp = Math.max(1, Math.round(g.p.maxHp / 2))) })");
        await ev(P, "ST.kinds.length = 0; if (!g.roomDone) ST.winRoom(); 1");
        await until(async () => { await answerUi(); return J(P, "!!g.rdoors && !g.ui"); }, 60000, "doors after the win");
        const pay = await J(P, `({ gold: g.gold - ${p0.gold}, healed: g.p.hp > ${p0.hp}, kinds: ST.kinds.slice(), evs: (g.wkEv || []).slice(${p0.ev}).map(e => e.t + (e.z ? ':' + e.z + ':' + e.d : '')), areasDone: g.areasDone.slice(${p0.ad}), info: __T.stopInfo(),
          doors: g.rdoors.map(d => d.kind + ':' + d.stop), free: g.rdoors.every(d => Math.abs(d.x) <= W && Math.abs(d.z) <= D), apart: g.rdoors.every((d, i) => g.rdoors.every((o, j) => i === j || Math.hypot(o.x - d.x, o.z - d.z) > 1.2)) })`);
        await sleep(3000);
        const pay2 = await J(P, `({ gold: g.gold - ${p0.gold}, evs: (g.wkEv || []).length - ${p0.ev}, log: __T.stopInfo().log.length })`);
        await blank(id + "-" + z + "-" + t + "-3-doors");
        let payOk;
        if (t === "mini") payOk = pay.gold >= 10 && pay.kinds[0] === "gift" && pay.evs.filter((e) => e === "mini").length === 1 && pay.areasDone.length === 0 && pay.info.log.filter((l) => l.t === "mini").length === 1;
        else {
          const want = ["bless", "charm", "level", "gift", "prize"], missing = want.filter((k) => !pay.kinds.includes(k));
          payOk = pay.gold >= 20 + 8 * missing.length && pay.healed && pay.kinds.join() === want.filter((k) => pay.kinds.includes(k)).join() && missing.every((k) => k === "level") &&
            pay.evs.filter((e) => e === "boss:" + z + ":0").length === 1 && pay.areasDone.join() === z && pay.info.log.filter((l) => l.t === "boss").length === 1;
        }
        const once = pay2.gold === pay.gold && pay2.evs === pay.evs.length && pay2.log === pay.info.log.length;
        check(id, `${z} ${t}: payout once (${t === "mini" ? "half boss gold, a gift pick, mini shards" : "boss gold, heal, the boss picks, boss shards"}; nothing more 3 s later)`, payOk && once,
          { gold: pay.gold, kinds: pay.kinds, evs: pay.evs, areasDone: pay.areasDone, healed: pay.healed, later: pay2 });
        /* the doors, and the walk on: the test player walks into the first door */
        await L.pilot(P, { solo: true, buy: -1, stops: [2] });
        let at = await until(() => J(P, "g.route.at >= 2 ? g.route.at : 0"), 40000, "next stop").catch(() => 0);
        await L.stopPilots([P]);
        let byTest = false;
        if (!at) {
          /* the simple test player could not reach a door (Drum Vaults: it does not move on the beat): the door is taken by test call */
          aid("a door taken by test call where the test player could not walk to one in 40 s");
          byTest = true; await ev(P, "takeDoor(g.rdoors[0]); 1");
          at = await until(() => J(P, "g.route.at >= 2 && g.trans <= 0 ? g.route.at : 0"), 20000, "next stop by test").catch(() => 0);
        }
        const nx = await J(P, "({ at: g.route.at, s: ST.snap() })");
        const s = nx.s;
        check(id, `${z} ${t}: three doors open in the arena and the hero ${byTest ? "goes (door taken by test call)" : "walks"} through one cleanly (merchant hub, zone leftovers gone)`,
          pay.doors.join() === "stop:2,stop:3,stop:4" && pay.free && pay.apart && [2, 3, 4].includes(at) && s.scene === "hub" && s.area === null && s.floor && !s.crOn && !s.drLive && !s.plunge && !s.vault && !s.curse && s.sword,
          { doors: pay.doors, free: pay.free, apart: pay.apart, at, next: s });
        const errs = P.errors.length;
        check(id, `${z} ${t}: no page error`, errs === 0, P.errors.slice(-3));
        await ev(P, "toMenu(); 1");
        await sleep(600);
      }
    }
  } catch (e) {
    check("run", "the run finished without a test error", false, String((e && e.stack) || e));
    try { await shot(P, "zz-stuck"); note("stuck", await J(P, "({ scene: g.scene, ui: g.ui, mode: g.mode, trans: g.trans, roomDone: g.roomDone, rdoors: !!g.rdoors, at: g.route && g.route.at, wg: !!g.wgOffer, count: g.countT })")); } catch (e2) { /* closed */ }
  }
  const bad = await L.finish("c-stops");
  process.exit(bad ? 1 : 0);
})();
