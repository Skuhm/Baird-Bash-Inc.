/* Task 9 measurements (BBI-Claude-Tasks.md): time to first Duo, healing, damage, fight duration and shards per minute, without retuning.
   Whole solo runs in jsdom, played by a simple scripted bot through the game's own input (move, swing, shoot, dash), with real fights:
   nothing kills a foe for it. Picks follow a player who chases a Duo (two families first, a Duo as soon as one
   shows), shops are left at once. Where the bot cannot finish a fight within its cap (rooms built around a goal it does not play, such
   as platforming or holding a zone), the fight is ended as a win so the run can go on, and that fight is counted as "ended by the test"
   and left out of the duration figures. One more test aid keeps the bot alive: below half health it is put back to full. That health
   is counted apart (aid) and never as healing, so healing is only what the game itself gave. A run that still falls ends there.
   Routes: the default solo run ("crossroads", which is the map since Audit 2 a097f47 made the map the solo default), the classic
   crossroads campaign ("classic", the saved Route choice set to classic), the shortest map run (0 victories, 3 stretches) and the longest
   (10 victories, 8 stretches). Task 18 also records the first synergy charm shown on a pick screen (shop shelves are not counted, and
   the bot leaves shops at once).
   Game time is stepped by the test (60 steps a second); rendering is stubbed. A bot is not a player, so read the numbers as a baseline
   from the game's own numbers, not as how a person plays.
   Run: NODE_PATH=<folder with jsdom and three@0.128.0> [SEEDS=4] [WORKSHOP=fresh|max] [ROUTES=crossroads,classic,map0,map10]
        node tests/metrics.cjs [index.html] */
"use strict";
const fs = require("fs"),
  path = require("path");
const { makePage } = require("./net-lab.cjs");
const file = process.argv[2] || path.join(__dirname, "..", "index.html");
const html = fs.readFileSync(file, "utf8").replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK");
const SEEDS = Math.max(1, +process.env.SEEDS || 4);
const WORKSHOP = process.env.WORKSHOP || "fresh";

const BOT = `window.MT = (() => {
  let rs = 1;
  const rnd = () => { rs = (rs + 0x6d2b79f5) >>> 0; let t = rs; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  let M = null, frames = 0;
  const _show = showPick;
  showPick = function (k, l) { if (M && !M.duoOffer && (l || []).some(b => b && b.duo)) M.duoOffer = { t: +(frames / 60).toFixed(1), fight: M.fights.length, kind: k }; if (M && !M.synOffer && (l || []).some(b => b && b.syn)) M.synOffer = { t: +(frames / 60).toFixed(1), fight: M.fights.length, kind: k }; return _show(k, l); };
  function reset(max) {
    try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem('bbi_route'); } catch (e) {}
    const ups = max ? Object.fromEntries(WORK.map(w => [w.id, w.max])) : {};
    Object.assign(META, { shards: 0, total: 0, runs: 0, wins: 0, best: 0, ups, ended: [] });
    META.wk = wkBlank(); WK_DONE.clear(); WK_FAIL = 0; WK_NOTE = [];
    wkFix(); saveMeta();
  }
  function duoSeeker(k, ch) {
    if (k === 'bless' || k === 'level') {
      const d = ch.findIndex(b => b && b.duo); if (d >= 0) return d;
      if (g.fams.length < 2) { const n = ch.findIndex(b => b && b.fam && g.fams.indexOf(b.fam) < 0 && !b.rule && !b.evo); if (n >= 0) return n; }
      const e = ch.findIndex(b => b && b.evo); if (e >= 0) return e;
      return 0;
    }
    if (k === 'prize') { const x = ch.findIndex(b => b.id === 'extra'); return x >= 0 ? x : 0; }
    return Math.floor(rnd() * ch.length);
  }
  function settleUi() { let n = 0; while (g.ui && n++ < 60) { if (g.ui === 'pick') choose(Math.max(0, Math.min(g.choices.length - 1, duoSeeker(g.pickKind, g.choices)))); else if (g.ui === 'shop') leaveShop(); else break; } }
  const live = () => g.enemies.filter(e => !e.dead && !e.off && !(e.spawnT > 0));
  let lastHp = null, eh = new Map();
  /* one step of game time, with the bookkeeping: hero health up is healing, down is damage taken; foe health down is damage dealt */
  function step() {
    settleUi();
    if (g.mode !== 'play') return;
    update(STEP); frames++;
    if (!M || !g.p) return;
    const hp = g.p.hp;
    if (lastHp !== null) { const d = hp - lastHp; if (d > 0) M.healed += d; else if (d < 0) M.taken -= d; }
    lastHp = hp;
    for (const e of g.enemies) { const h = Math.max(0, e.hp || 0), k = e.id || e; const p = eh.get(k); if (p !== undefined && h < p) M.dealt += p - h; eh.set(k, h); }
    /* test aid, counted apart: a hero below half health is put back to full, so the bot lives through the run. That health is not
       counted as healing (only the game's own healing is), and how often and how much is reported as aidN and aidHp. */
    if (!g.p.dead && g.p.hp > 0 && g.p.hp < g.p.maxHp * 0.5) { M.aidN++; M.aidHp += g.p.maxHp - g.p.hp; g.p.hp = g.p.maxHp; lastHp = g.p.hp; }
    if (!M.duoTaken && DUOS.some(d => lv(d.id) > 0)) M.duoTaken = { t: +(frames / 60).toFixed(1), fight: M.fights.length, id: DUOS.find(d => lv(d.id) > 0).id };
  }
  function inRoom() {
    if (g.scene === 'boss') { const b = boss(); if (!b || b.dead || g.winT > 0 || g.afterBoss) return false; }
    return g.trans <= 0 && !g.roomDone && (g.scene === 'area' || g.scene === 'room' || g.scene === 'boss');
  }
  function kindNow() {
    const S = typeof curStop === 'function' ? curStop() : null;
    if (S) return S.t === 'stretch' ? 'room' : S.t === 'merch' ? 'merchant' : S.t;
    if (g.scene === 'boss') return 'boss';
    if (g.scene === 'area') return g.mini ? 'mini' : g.areaRoom === 3 ? 'zone boss' : 'room';
    return 'room';
  }
  /* the bot: walk to the nearest foe, swing up close, shoot from range, circle now and then, dash out of crowds */
  function botInput() {
    const p = g.p, I = window.__T.input; if (!p) return;
    const fs = live(), d = e => Math.hypot(e.x - p.x, e.z - p.z);
    const t = fs.sort((a, b) => d(a) - d(b))[0];
    if (!t) { Object.assign(I, { moveX: Math.sin(frames / 50), moveY: Math.cos(frames / 70) * 0.5 - (g.exitOpen ? 1 : 0), attack: false, shoot: false, dash: false }); return; }
    const k = d(t) || 1, ux = (t.x - p.x) / k, uz = (t.z - p.z) / k;
    const circle = frames % 240 > 180;
    const crowd = fs.filter(e => d(e) < 2).length >= 3;
    Object.assign(I, { moveX: circle ? -uz : crowd ? -ux : (k > 1 ? ux : ux * 0.1), moveY: circle ? ux : crowd ? -uz : (k > 1 ? uz : uz * 0.1),
      attack: k < 1.9 && frames % 12 === 0, shoot: k >= 1.9 && frames % 6 < 3, dash: crowd ? frames % 90 === 0 : k > 2.5 && frames % 100 === 0 });
  }
  function forceEnd() {
    if (g.scene === 'area') areaRoomEnd(true, 'TEST');
    else if (g.scene === 'boss') { const b = boss(); if (b && !b.dead) bossDie(b); }
    else roomEnd(true, 'TEST');
  }
  /* a whole run from the start; route: null for the default solo route, 'classic' for the crossroads campaign, or { wins } for a map run */
  function run(seed, route, max) {
    reset(max); const classic = route === 'classic'; if (classic) { route = null; localStorage.setItem('bbi_route', 'classic'); }
    rs = seed >>> 0 || 1; frames = 0; lastHp = null; eh = new Map();
    M = { seed, route: route ? 'map' + route.wins : classic ? 'classic' : 'crossroads', fights: [], healed: 0, taken: 0, dealt: 0, duoOffer: null, duoTaken: null, synOffer: null, aidN: 0, aidHp: 0 };
    const R = route ? CampaignMap.forGame({ runId: 'mt' + seed, seed, wins: route.wins }) : null;
    newRun(1, null, R || undefined); M.mapRoute = !!g.route; RW.s = RP.s = (seed * 2654435761) >>> 0 || 1;
    const sh0 = META.shards;
    let guard = 0;
    while (g.mode === 'play' && guard++ < 20000) {
      settleUi();
      if (g.mode !== 'play') break;
      if (g.scene === 'hub' && g.trans <= 0) {
        const doors = g.doors || []; if (!doors.length) { for (let i = 0; i < 10; i++) step(); continue; }
        const open = doors.filter(x => !x.locked), d = doors.find(x => x.kind === 'final' || x.kind === 'boss') || open[Math.floor(rnd() * open.length)];
        startTrans(() => hubGo(d));
        for (let i = 0; i < 200 && g.mode === 'play' && !inRoom(); i++) step();
      } else if (g.p && g.p.dead) step();
      else if (inRoom()) {
        const kind = kindNow(), zone = g.area || (g.scene === 'boss' ? 'keeper' : 'crawl'), view = g.view;
        const cap = (kind === 'room' || kind === 'merchant' ? 75 : kind === 'mini' ? 120 : 180) * 60;
        const f0 = frames, h0 = M.healed, t0 = M.taken, d0 = M.dealt;
        let n = 0;
        while (g.mode === 'play' && inRoom() && n < cap) { botInput(); step(); n++; if (g.p && g.p.dead) break; }
        Object.assign(window.__T.input, { moveX: 0, moveY: 0, attack: false, shoot: false, dash: false });
        const byTest = g.mode === 'play' && inRoom() && !(g.p && g.p.dead);
        if (byTest) forceEnd();
        M.fights.push({ kind, zone, view, secs: +((frames - f0) / 60).toFixed(1), byTest, healed: Math.round(M.healed - h0), taken: Math.round(M.taken - t0), dealt: Math.round(M.dealt - d0) });
        for (let i = 0; i < 2400 && g.mode === 'play' && !g.rdoors && !(g.scene === 'hub' && g.trans <= 0) && !(inRoom() && i > 2); i++) step();
        if (g.mode !== 'play') break;
        if (g.rdoors && g.rdoors.length) { const stops = g.rdoors.filter(d => d.kind === 'stop' && !d.locked);   /* Task 12: a locked Executive Lounge door is not taken */ const d = stops.length ? stops[Math.floor(rnd() * stops.length)] : g.rdoors[Math.floor(rnd() * g.rdoors.length)]; takeDoor(d); for (let i = 0; i < 200 && g.mode === 'play' && !inRoom() && !(g.scene === 'hub' && g.trans <= 0); i++) step(); }
      } else step();
    }
    if (g.mode === 'play') M.err = 'run did not end: ' + JSON.stringify({ scene: g.scene, ui: g.ui, trans: g.trans, area: g.area, done: g.roomDone, rd: (g.rdoors || []).map(d => d.kind), doors: (g.doors || []).map(d => d.kind), step: g.step, crawl: g.crawl || null, en: live().length, exit: !!g.exitOpen });
    M.result = g.mode; M.secs = +(frames / 60).toFixed(1); M.shards = META.shards - sh0;
    M.healed = Math.round(M.healed); M.taken = Math.round(M.taken); M.dealt = Math.round(M.dealt); M.aidHp = Math.round(M.aidHp);
    const out = M; M = null; return out;
  }
  return { run };
})();`;

(async () => {
  const P = await makePage(file, "metrics", { html });
  P.ev(BOT);
  const routes = (process.env.ROUTES || 'crossroads,map0,map10').split(',').map((k) => (k === 'crossroads' ? null : k === 'classic' ? 'classic' : { wins: +k.slice(3) }));
  const runs = [];
  for (const route of routes)
    for (let s = 1; s <= SEEDS; s++) {
      const t = Date.now();
      const r = JSON.parse(P.ev(`JSON.stringify(MT.run(${s * 7919}, ${JSON.stringify(route)}, ${WORKSHOP === "max"}))`));
      runs.push(r);
      if (process.env.DEBUG) console.log(r.fights.map((f) => [f.kind, f.zone, f.view, f.secs, f.byTest ? "test" : "", f.taken, f.dealt].join("/")).join("  "));
      console.log("RUN", r.route, "seed", r.seed, r.result, "game", r.secs + "s", "fights", r.fights.length, "byTest", r.fights.filter((f) => f.byTest).length,
        "shards", r.shards, "aid", r.aidN + "x/" + r.aidHp + "hp", "duoOffer", JSON.stringify(r.duoOffer), "duoTaken", JSON.stringify(r.duoTaken), "synOffer", JSON.stringify(r.synOffer), "mapRoute", r.mapRoute, r.err || "", "(" + ((Date.now() - t) / 1000).toFixed(0) + "s real)");
    }
  const med = (a) => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.floor((b.length - 1) / 2)] : null; };
  const rng = (a) => (a.length ? [Math.min(...a), med(a), Math.max(...a)] : null);
  const summary = {};
  for (const name of ["crossroads", "classic", "map0", "map10"]) {
    const a = runs.filter((r) => r.route === name);
    if (!a.length) continue;
    const fights = a.flatMap((r) => r.fights);
    const byKind = {};
    for (const k of ["room", "merchant", "mini", "zone boss", "boss", "chair"]) {
      const f = fights.filter((x) => x.kind === k);
      if (!f.length) continue;
      const done = f.filter((x) => !x.byTest);
      byKind[k] = { fights: f.length, endedByTest: f.length - done.length, secsMinMedMax: rng(done.map((x) => x.secs)), dealtPerFightMed: med(done.map((x) => x.dealt)), takenPerFightMed: med(f.map((x) => x.taken)) };
    }
    const mins = a.reduce((v, r) => v + r.secs, 0) / 60;
    summary[name] = {
      runs: a.length, results: a.map((r) => r.result).join(","), gameMinutesPerRun: rng(a.map((r) => +(r.secs / 60).toFixed(1))),
      shardsPerRun: rng(a.map((r) => r.shards)), shardsPerMinute: +(a.reduce((v, r) => v + r.shards, 0) / mins).toFixed(1),
      firstDuoOfferSecs: rng(a.filter((r) => r.duoOffer).map((r) => r.duoOffer.t)), firstDuoOfferFight: rng(a.filter((r) => r.duoOffer).map((r) => r.duoOffer.fight + 1)),
      firstSynergyOfferSecs: rng(a.filter((r) => r.synOffer).map((r) => r.synOffer.t)), runsWithSynergyOffer: a.filter((r) => r.synOffer).length, firstDuoTakenSecs: rng(a.filter((r) => r.duoTaken).map((r) => r.duoTaken.t)), runsWithDuo: a.filter((r) => r.duoTaken).length,
      testAidPerRun: rng(a.map((r) => r.aidN)), testAidHpPerMinute: +(a.reduce((v, r) => v + r.aidHp, 0) / mins).toFixed(1),
      healingPerMinute: +(a.reduce((v, r) => v + r.healed, 0) / mins).toFixed(1), damageTakenPerMinute: +(a.reduce((v, r) => v + r.taken, 0) / mins).toFixed(1),
      damageDealtPerMinute: +(a.reduce((v, r) => v + r.dealt, 0) / mins).toFixed(0), healedPerRun: rng(a.map((r) => r.healed)), takenPerRun: rng(a.map((r) => r.taken)),
      byKind,
    };
  }
  console.log("SUMMARY " + JSON.stringify({ workshop: WORKSHOP, seeds: SEEDS, summary }, null, 1));
  if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify({ workshop: WORKSHOP, runs, summary }, null, 1));
  const errs = P.errors.filter((e) => !/Not implemented|getContext/.test(e));
  console.log("page errors:", errs.length, errs.slice(0, 3).join("\n"));
  P.close();
  process.exit(runs.some((r) => r.err) || errs.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
