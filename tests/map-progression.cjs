/* Task 7 check (BBI-Claude-Tasks.md): progression and build integrity on the branching map, in jsdom, no browser.
   Real map runs (Task 6) through real stops (Task 5), start to the Chairman: the starting Inspiration and every automatic Workshop
   benefit (Survivability, Opportunity, Discovery), shard payouts for rooms, stretches, merchants, minis, main bosses and the Chairman
   reconciled with WORKSHOP.md §3, replays, repeat kills, a failed save in the middle of a boss payout, reloads, old saves, refund marks,
   merchant bonus listings, Twin Lessons, all 12 Duos from the 18 builds in BBI-Duo-Routes.json, and how soon a short run can take a Duo.
   Game time is stepped by the test; rendering is stubbed; fights are won (or lost) by the test, so nothing here judges feel or balance.
   Run: NODE_PATH=<folder with jsdom and three@0.128.0> node tests/map-progression.cjs [index.html]
   DUO_RUNS=n sets how many short runs the Duo timing sample plays per profile (default 16). */
"use strict";
const fs = require("fs"),
  path = require("path");
const { makePage, sleep } = require("./net-lab.cjs");
const file = process.argv[2] || path.join(__dirname, "..", "index.html");
const html = fs
  .readFileSync(file, "utf8")
  .replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK");
const BUILDS = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "BBI-Duo-Routes.json"), "utf8")).pairs.flatMap((p) =>
  p.builds.map((b) => ({ id: b.id, pair: p.pair, open: b.openingPowers, charms: b.openingCharms, picks: b.picks, row: b.row })),
);
const DUO_RUNS = Math.max(1, +process.env.DUO_RUNS || 16);

const HELP = `window.PT = (() => {
  const ZONES = ['crawl', 'vault', 'bullet', 'drum', 'swarm', 'crucible', 'trials', 'plunge'];
  let rs = 1;
  const rnd = () => { rs = (rs + 0x6d2b79f5) >>> 0; let t = rs; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const hands = [], widened = [];
  let room0 = 0;
  const _show = showPick;
  showPick = function (k, l) { hands.push({ k, n: l.length, ids: l.map(b => b && b.id), at: g.route ? g.route.at : -2, room: (g.roomN | 0) - room0 }); return _show(k, l); };
  const twins = [], _twins = wkTwins;
  wkTwins = function () {
    const gold = g.gold, levels = POWERS.map(p => lv(p.id));
    _twins();
    const changes = POWERS.map((p,i) => [p.id, lv(p.id) - levels[i]]).filter(x => x[1]);
    twins.push({ changes, gold: g.gold - gold });
  };
  const _widen = wkWiden;   /* which hands Wider Choice itself made wider (a room's own fourth card is not Wider Choice) */
  wkWiden = function (ch, n, re) { const o = _widen(ch, n, re); if (!re && o.length > ch.length) widened.push(g.route ? g.route.at : -2); return o; };
  /* a profile: fresh, or 'repeat' (first win and all eight boss marks spent); ups are Workshop ranks */
  function reset(kind, ups, extra) {
    try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem('bbi_route'); } catch (e) {}
    Object.assign(META, { shards: 0, total: 0, runs: 0, wins: 0, best: 0, ups: Object.assign({}, ups || {}), ended: [] });
    META.wk = wkBlank(); WK_DONE.clear(); WK_FAIL = 0; WK_NOTE = [];
    if (kind === 'repeat') { META.wk.first = 1; META.wk.marks = ZONES.slice(); META.wk.refund = 1; }
    if (extra) Object.assign(META.wk, extra);
    wkFix(); saveMeta(); return true;
  }
  /* a solo run on a seeded map; the Inspiration pick (if any) is left open */
  function start(wins, seed, route) {
    rs = seed >>> 0 || 1;
    const R = route || CampaignMap.forGame({ runId: 'pt' + seed, seed, wins });
    newRun(1, null, R); RW.s = RP.s = (seed * 2654435761) >>> 0 || 1; room0 = g.roomN | 0;
    return { cm: !!(g.route && g.route.cm), ui: g.ui, kind: g.pickKind, n: (g.choices || []).length, scene: g.scene, stage: g.stage };
  }
  /* pick policies: first card, or one that chases a Duo (two families first, a Duo as soon as one shows) */
  const first = () => 0;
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
  let policy = first;
  function settleUi() { let n = 0; while (g.ui && n++ < 60) { if (g.ui === 'pick') choose(Math.max(0, Math.min(g.choices.length - 1, policy(g.pickKind, g.choices)))); else if (g.ui === 'shop') leaveShop(); else break; } }
  function drive(n) { for (let i = 0; i < n; i++) { if (g.mode !== 'play') return; settleUi(); if (g.p) g.p.hp = g.p.maxHp; update(STEP); } }
  function inRoom() {
    if (g.scene === 'boss') { const b = boss(); if (!b || b.dead || g.winT > 0 || g.afterBoss) return false; }   /* the Keeper pays after his victory timer */
    return g.trans <= 0 && !g.roomDone && (g.scene === 'area' || g.scene === 'room' || g.scene === 'boss');
  }
  function settle(max) { for (let i = 0; i < (max || 600); i++) { drive(1); if (g.mode !== 'play' || (g.trans <= 0 && (inRoom() || g.scene === 'hub' || g.rdoors))) return; } }
  function waitOut(max) { for (let i = 0; i < (max || 1800); i++) { drive(1); if (g.rdoors || g.mode !== 'play' || (g.trans <= 0 && !g.roomDone && i > 2)) return; } }
  function endRoom(won, twice) {
    if (g.scene === 'area') { areaRoomEnd(won, 'TEST'); if (twice) areaRoomEnd(won, 'TEST'); }
    else if (g.scene === 'boss') { const b = boss(); if (won && b && !b.dead) { bossDie(b); if (twice) bossDie(b); } }
    else { roomEnd(won, 'TEST'); if (twice) roomEnd(won, 'TEST'); }
  }
  /* one whole run from where it stands. o: { door(stopDoors, here), room(roomDoors), fail(n), hit(n), hub(i), win(S), after(S), twice } */
  function walk(o) {
    o = o || {};
    const R0 = g.route, out = { R: 0, C: 0, F: 0, M: 0, Z: 0, W: 0, mains: [], minis: [], order: [], bounty: [], views: [], dice: [], shops: [], err: null };
    let guard = 0, lastAt = R0.at, n = 0;
    settleUi(); settle();
    while (g.mode === 'play' && guard++ < 3000) {
      settleUi();
      const R = g.route;
      if (g.scene === 'hub' && g.trans <= 0) {
        if (o.hub) o.hub(R.at);
        const doors = (g.doors || []).filter(d => d.kind === 'stop' && !d.locked); if (!doors.length) { out.err = 'no door at a hub'; break; }
        const d = o.door ? o.door(doors, R.at) : doors[Math.floor(rnd() * doors.length)];
        startTrans(() => { stopSettle(); enterStop(d.stop); }); settle();
      } else if (inRoom()) {
        out.rooms = (out.rooms | 0) + 1;
        const S = curStop(), t = S ? S.t : '?';
        if (t === 'stretch') {
          n++;
          const si = R.log.filter(L => L.t === 'stretch').length;
          out.views.push(si + ':' + g.view);
          if (g.bounty) out.bounty.push({ si, n, clean: !(o.hit && o.hit(n)) });
          const fail = o.fail && o.fail(n);
          if (!fail) { g.roomHits = o.hit && o.hit(n) ? 1 : 0; out.R++; if (!g.roomHits) out.C++; } else out.F++;
          const d0 = g.p.dice | 0;
          endRoom(!fail);
          out.dice.push(g.p.dice - d0);
        } else {
          if (o.win) o.win(S);
          if (t === 'mini') { out.M++; out.minis.push(S.z); } else if (t === 'boss') { out.Z++; out.mains.push(S.z); } else if (t === 'chair') out.W++;
          endRoom(true, o.twice);
          for (let i = 0; i < 1500 && g.mode === 'play' && g.scene === 'boss' && (g.winT > 0 || g.afterBoss); i++) drive(1);   /* the Keeper's victory timer and spoils */
          if (o.after) o.after(S);
        }
        waitOut();
        if (g.mode !== 'play') break;
        if (g.rdoors) {
          const stops = g.rdoors.filter(d => d.kind === 'stop' && !d.locked), rooms = g.rdoors.filter(d => d.kind !== 'stop');
          const d = stops.length ? (o.door ? o.door(stops, R.at) : stops[Math.floor(rnd() * stops.length)]) : (o.room ? o.room(rooms) : rooms[Math.floor(rnd() * rooms.length)]);
          takeDoor(d); settle();
        } else settle();
      } else drive(4);
      if (g.route && g.route.at !== lastAt) { out.order.push(g.route.at); lastAt = g.route.at; }
    }
    out.mode = g.mode; out.end = g.route && g.route.cm ? g.route.cm.run.end : null;
    return out;
  }
  /* WORKSHOP.md §3: 4R + C + 12M + 20Z + 5Z(Z-1)/2 + 100W, plus 16 for a first ordinary win and 10 per new boss mark */
  function expect(w, fresh, marksBefore) {
    const base = 4 * w.R + w.C + 12 * w.M + 20 * w.Z + 5 * w.Z * (w.Z - 1) / 2 + 100 * w.W;
    const newMarks = [...new Set(w.mains)].filter(z => marksBefore.indexOf(z) < 0).length;
    return { base, firsts: (fresh && w.R ? 16 : 0) + 10 * newMarks, newMarks };
  }
  function toStretch() { const d = (g.doors || []).find(d => d.kind === 'stop' && g.route.stops[d.stop].t === 'stretch'); if (!d) return false; startTrans(() => { stopSettle(); enterStop(d.stop); }); settle(); return inRoom(); }
  return { ZONES, hands, widened, twins, toStretch, reset, start, walk, expect, settleUi, settle, drive, inRoom, rnd, first, duoSeeker, setPolicy: f => { policy = f || first; } };
})(); 'ok'`;

(async () => {
  const p = await makePage(file, "mapprog", { html });
  const ev = (c) => p.ev(c);
  const J = (c) => JSON.parse(ev("JSON.stringify((() => {" + c + "})())"));
  const fails = [];
  const check = (name, ok, info) => {
    console.log((ok ? "PASS " : "FAIL ") + name + (info !== undefined ? " " + JSON.stringify(info) : ""));
    if (!ok) fails.push(name);
  };
  await sleep(300);
  ev(HELP);
  const ALL = { vigor: 1, mend: 1, wind: 1, edge: 1, bane: 1, purse: 1, charm: 1, haggle: 1, spare: 1, wider: 1, shelves: 1, finds: 1, lost: 1, bounty: 1, beat: 1, twins: 1 };

  /* 1. the opening: the usual Inspiration pick, and every owned effect applied without a visit to Character */
  const op = J(`const o = {};
    PT.reset('fresh', {}); const a = PT.start(0, 11); o.plain = a; o.hp0 = g.p.maxHp; o.gold0 = g.gold; o.dice0 = g.p.dice | 0;
    PT.reset('fresh', ${JSON.stringify(ALL)}); const b = PT.start(10, 12); o.all = b;
    o.hp = g.p.maxHp; o.gold = g.gold; o.dice = g.p.dice | 0; o.charm = g.charms[0]; o.dmg = g.metaDmg; o.bossDmg = g.metaBoss; o.heal = g.healMul; o.wind = g.windLeft; o.shop = g.shopMul;
    o.wk = g.wk; o.bracket = g.route.cm.map.bracket.index;
    PT.reset('fresh', Object.assign({ _insp: 2 }, ${JSON.stringify(ALL)})); const c = PT.start(4, 13); o.chosen = { ui: c.ui, insp: g.insp, want: INSPS[1].id };
    return o;`);
  check("map run opens on the hub with the usual pick of 3 Inspirations", op.plain.cm && op.plain.scene === "hub" && op.plain.ui === "pick" && op.plain.kind === "insp" && op.plain.n === 3, op.plain);
  check("a chosen Inspiration still skips the pick on the map", op.chosen.ui === null && op.chosen.insp === op.chosen.want, op.chosen);
  check(
    "every owned Workshop effect is on at the start of a map run (Tough Hide, Old Purse, Lucky Start, Spare Die, Whetstone, Boss Bane, Field Kit, Second Wind, Haggler, the Opportunity and Discovery flags)",
    op.hp === op.hp0 + 10 && op.gold === op.gold0 + 10 && op.dice === op.dice0 + 1 && !!op.charm && Math.abs(op.dmg - 0.06) < 1e-9 && Math.abs(op.bossDmg - 0.15) < 1e-9 &&
      Math.abs(op.heal - 1.2) < 1e-9 && op.wind === 1 && Math.abs(op.shop - 0.9) < 1e-9 && Object.values(op.wk).every((v) => v === true) && op.bracket === 5,
    op,
  );

  /* 2. payouts reconcile with the Workshop formula on the shortest and the longest bracket, fresh and repeat profiles,
        with failed and hit rooms; each main boss pays by depth (main bosses already beaten); stretches and merchants add nothing */
  for (const [wins, kind, seed] of [[0, "fresh", 21], [0, "repeat", 22], [10, "fresh", 23], [10, "repeat", 24], [5, "fresh", 25]]) {
    const r = J(`PT.reset('${kind}', {}); PT.setPolicy(PT.first); const marks0 = META.wk.marks.slice();
      PT.start(${wins}, ${seed}); const t0 = META.total, s0 = META.shards;
      const w = PT.walk({ fail: n => n % 5 === 3, hit: n => n % 2 === 0 });
      const ex = PT.expect(w, ${kind === "fresh"}, marks0), run = META.wk.run || {};
      const bossD = (g.wkEv || []).filter(e => e.t === 'boss').map(e => e.d), keys = (g.wkEv || []).filter(e => ['room', 'mini', 'boss', 'chair'].indexOf(e.t) >= 0).length;
      return { w: { R: w.R, C: w.C, F: w.F, M: w.M, Z: w.Z, W: w.W, mode: w.mode, end: w.end, err: w.err }, ex, got: META.total - t0, shards: META.shards - s0, b: run.b, f: run.f, bossD,
        /* validation round: a finished run's keys leave the settled-key list once its result counts, and a closed-run check (wkHas) reads
           true even for a credit that was lost (Z1), so "settled" is what this page actually settled (WK_DONE marks each event once its
           write succeeded) with nothing left waiting on the device; the shards themselves are checked against the formula above */
        keys, settled: (g.wkEv || []).filter(e => WK_DONE.has(e.k)).length, all: (g.wkEv || []).length, waiting: WK_PEND.length + JSON.parse(localStorage.getItem('bbi_wk_pend') || '[]').length, bracket: g.route.cm.map.bracket };`);
    const B = r.bracket;
    check(
      `${kind} profile, ${wins} wins (${B.stretches} stretches, ${B.minis}:${B.mains}): every shard matches 4R + C + 12M + 20Z + 5Z(Z-1)/2 + 100W + first-time bonuses`,
      r.w.mode === "win" && r.w.end === "win" && !r.w.err && r.got === r.ex.base + r.ex.firsts && r.shards === r.got && r.b === r.ex.base && r.f === r.ex.firsts &&
        r.w.M === B.minis && r.w.Z === B.mains && r.w.W === 1 && r.bossD.join() === [...Array(B.mains).keys()].join() && r.settled === r.all && r.waiting === 0,
      r,
    );
  }

  /* 2b. Boss Bane reaches every mini boss, main boss and the Chairman loaded as a stop of its own */
  const bn = J(`PT.reset('repeat', { bane: 3 }); PT.start(10, 26); const seen = [];
    PT.walk({ win: S => { const f = g.enemies.filter(e => !e.dead && (e.boss || e.mini || e.type === 'keeper' || e.type === 'fb_chair'));
      seen.push({ t: S.t, z: S.z || 'final', foes: f.length, bane: f.length > 0 && f.every(isBossFoe) && Math.abs(g.metaBoss - 0.45) < 1e-9 }); } });
    return seen;`);
  check("Boss Bane counts on every mini boss, main boss and the Chairman stop of a 10-win map run", bn.length === 10 && bn.every((x) => x.bane),
    bn.filter((x) => !x.bane));

  /* 3. replays: settling the same events again, a repeated result, and a reload change nothing */
  const rp = J(`PT.reset('fresh', {}); PT.start(2, 31); PT.walk({ hit: n => n % 3 === 0 });
    const before = { t: META.total, s: META.shards, m: META.wk.marks.slice(), sk: META.wk.sk.length };
    for (const e of g.wkEv) wkSettle(e); wkFlush(); metaRunEnd(true);
    const again = { t: META.total, s: META.shards, m: META.wk.marks.slice(), sk: META.wk.sk.length };
    const saved = localStorage.getItem(SAVE_KEY);
    Object.assign(META, { shards: 0, total: 0, runs: 0, wins: 0, ups: {} }); META.wk = wkBlank(); WK_DONE.clear();
    mergeSave(JSON.parse(saved)); for (const e of g.wkEv) wkSettle(e); wkFlush();
    const reload = { t: META.total, s: META.shards, m: META.wk.marks.slice(), sk: META.wk.sk.length };
    const stale = JSON.parse(saved); stale.wk.rev -= 1; const took = mergeSave(stale);
    return { before, again, reload, took, wins: META.wins };`);
  check("replaying every settlement, the result and a reload pays nothing twice; an older save copy is refused",
    JSON.stringify(rp.before) === JSON.stringify(rp.again) && JSON.stringify(rp.before) === JSON.stringify(rp.reload) && rp.took === false && rp.wins === 1, rp);

  /* 4. repeat kills: every mini, boss and the Chairman reports its death twice; each pays once */
  const rk = J(`PT.reset('repeat', {}); PT.start(4, 41); const t0 = META.total; const w = PT.walk({ twice: true });
    const ex = PT.expect(w, false, PT.ZONES); return { got: META.total - t0, ex, Z: w.Z, M: w.M, W: w.W, mode: w.mode };`);
  check("a mini, a main boss or the Chairman killed twice pays once", rk.mode === "win" && rk.got === rk.ex.base + rk.ex.firsts, rk);

  /* 5. interruption: a save that fails during a boss payout and at the Chairman is retried and settles once */
  const it = J(`PT.reset('fresh', {}); PT.start(6, 51); const t0 = META.total; let pend = [], at = { boss: 0, chair: 0 };
    const w = PT.walk({
      win: S => { if ((S.t === 'boss' && !at.boss) || S.t === 'chair') { at[S.t === 'chair' ? 'chair' : 'boss'] = 1; WK_FAIL = 1; } },   // one: the fight's payout and its record settle in one write (Audit 2 07.41 re-audit), so the first failure leaves both held
      after: S => { pend.push(S.t + ':' + (g.wkEv || []).filter(e => !WK_DONE.has(e.k)).length); } });
    const ex = PT.expect(w, true, []);
    return { got: META.total - t0, ex, pend, mode: w.mode, left: (g.wkEv || []).filter(e => !WK_DONE.has(e.k)).length, fail: WK_FAIL };`);
  check("a failed save in a boss payout and at the Chairman: held, retried, paid exactly once",
    it.mode === "win" && it.got === it.ex.base + it.ex.firsts && it.left === 0 && it.fail === 0 && it.pend.some((x) => /:[1-9]/.test(x)), it);

  /* 5b. interrupted between the payout and the reward screen: the shards are saved, the open pick is not paid again on reload */
  const ip = J(`PT.reset('fresh', {}); PT.start(0, 52); let snap = null;
    const w = PT.walk({ after: S => { if (S.t === 'boss' && S.z !== CRAWL && !snap) { for (let i = 0; i < 400 && !(g.ui === 'pick'); i++) update(STEP);
      snap = { ui: g.ui, kind: g.pickKind, save: localStorage.getItem(SAVE_KEY), total: META.total, evs: JSON.parse(JSON.stringify(g.wkEv)) }; } } });
    Object.assign(META, { shards: 0, total: 0, runs: 0, wins: 0, ups: {} }); META.wk = wkBlank(); WK_DONE.clear();
    mergeSave(JSON.parse(snap.save)); const loaded = META.total; for (const e of snap.evs) wkSettle(e);
    return { ui: snap.ui, kind: snap.kind, at: snap.total, loaded, after: META.total };`);
  check("a reload with a boss's reward screen still open keeps the boss's shards and never pays them again",
    ip.ui === "pick" && ip.loaded === ip.at && ip.after === ip.at, ip);

  /* 6. refund marks: distinct main bosses across map runs, wherever they stand; minis, repeats, the Chairman and test routes never count */
  const mk = J(`PT.reset('fresh', {}); const out = [];
    for (const seed of [61, 62, 63, 64]) { const m0 = META.wk.marks.slice(), f0 = META.wk.run ? null : 0; PT.start(0, seed); const w = PT.walk({});
      out.push({ mains: w.mains, minis: w.minis, f: META.wk.run.f, newMarks: [...new Set(w.mains)].filter(z => m0.indexOf(z) < 0).length, first: !m0.length }); }
    const union = [...new Set(out.flatMap(o => o.mains))].sort(), marks = META.wk.marks.slice().sort();
    const t0 = META.total; PT.start(0, 65, { stops: [{ t: 'boss', z: 'drum' }], hub: false, test: true }); PT.walk({});
    return { out, union, marks, refund: META.wk.refund, testPay: META.total - t0, marksAfterTest: META.wk.marks.slice().sort() };`);
  check("refund marks = the distinct main bosses beaten across map runs; first-time bonus 10 each, once; minis and the Chairman never mark",
    mk.marks.join() === mk.union.join() && mk.out.every((o) => o.f === 10 * o.newMarks + (o.first ? 16 : 0)) && mk.refund === (mk.marks.length >= 3 ? 1 : 0) &&
      !mk.out.some((o) => o.minis.some((z) => mk.marks.indexOf(z) >= 0 && !mk.union.includes(z))), mk);
  check("a play-test boss route pays practice (6) and leaves the marks alone", mk.testPay === 6 && mk.marksAfterTest.join() === mk.marks.join(), { pay: mk.testPay });

  /* 7. Wider Choice: one four-card power offer per stretch (a map run's zone), never five cards */
  for (const [wins, seed] of [[0, 71], [10, 72]]) {
    const wc = J(`PT.reset('repeat', { wider: 1 }); PT.hands.length = 0; PT.widened.length = 0; PT.start(${wins}, ${seed}); const w = PT.walk({});
      const S = g.route.stops, five = PT.hands.filter(h => h.n > 4).length;
      const per = {}; for (const at of PT.widened) { const st = S[at]; const k = st ? st.t + ':' + at : 'x'; per[k] = (per[k] || 0) + 1; }
      const stretches = w.order.filter(i => S[i].t === 'stretch').length;
      return { per, stretches, five, mode: w.mode };`);
    const keys = Object.keys(wc.per);
    check(`Wider Choice on ${wins} wins: a fourth card once in each of the ${wc.stretches} stretches, never twice, never five`,
      wc.mode === "win" && wc.five === 0 && keys.length === wc.stretches && keys.every((k) => k.startsWith("stretch:") && wc.per[k] === 1), wc);
  }

  /* 8. Bounty Doors: the first fork of the 2nd and 5th stretch. The shortest bracket has 3 stretches, so one bounty */
  for (const [wins, seed, want] of [[0, 81, [1]], [1, 82, [1]], [10, 83, [1, 4]]]) {
    const bd = J(`PT.reset('repeat', { bounty: 1 }); PT.start(${wins}, ${seed}); let seen = [];
      const w = PT.walk({ room: rooms => { const b = rooms.find(d => d.bounty); if (b) seen.push(g.route.log.filter(L => L.t === 'stretch').length); return b || rooms[0]; },
        hit: n => n > 6 });
      return { seen, took: w.bounty, dice: w.dice, views: w.views.filter((v, i, l) => l.indexOf(v) === i), mode: w.mode };`);
    const sideAt = want.filter((k) => bd.views.includes(k + ":side"));
    const exp = want.filter((k) => !sideAt.includes(k));
    const paid = bd.took.every((b) => (b.clean ? 1 : 0) === (bd.dice[b.n - 1] | 0));
    check(`Bounty Doors on ${wins} wins: marked at the first fork of stretch ${want.map((k) => k + 1).join(" and ")} only; +1 die on a clean win, none after a hit`,
      bd.mode === "win" && bd.seen.join() === exp.join() && bd.took.length === exp.length && paid, bd);
  }

  /* 9. Backbeat: the first shop opened after any Drum Vaults stop. A skipped merchant, or one entered without shopping, keeps it */
  const routeA = { stops: [{ t: 'stretch', z: 'drum', n: 3, next: [1, 2] }, { t: 'merchant', next: [3] }, { t: 'stretch', z: 'crawl', n: 3, next: [3] }, { t: 'merchant', next: [4] }, { t: 'chair' }], hub: true };
  const bb = J(`const R = ${JSON.stringify(routeA)}, out = {};
    const go = (owned, via, shopAt) => { PT.reset('repeat', owned ? { beat: 1 } : {}); PT.start(0, 91, JSON.parse(JSON.stringify(R))); const seen = {};
      PT.walk({ door: (ds, here) => ds.find(d => d.stop === (here === 0 ? via : ds[0].stop)) || ds[0],
        hub: i => { if (shopAt.indexOf(i) >= 0 && !seen[i]) { openShop(); seen[i] = (g.stock || []).filter(it => it.b === 'beat').length; leaveShop(); } } });
      return seen; };
    out.skip = go(true, 2, [-1, 3]); out.noShop = go(true, 1, [-1, 3]); out.shopFirst = go(true, 1, [-1, 1, 3]); out.unowned = go(false, 2, [3]);
    const RB = { stops: [{ t: 'boss', z: 'drum', next: [1] }, { t: 'merchant', next: [2] }, { t: 'chair' }], hub: false };
    PT.reset('repeat', { beat: 1 }); PT.start(0, 92, RB); const s2 = {}; PT.walk({ hub: i => { if (!s2[i]) { openShop(); s2[i] = (g.stock || []).filter(it => it.b === 'beat').length; leaveShop(); } } }); out.boss = s2;
    return out;`);
  check("Backbeat: nothing at the opening shop; listed at the next shop opened after a Drum Vaults stretch, even past a skipped merchant",
    bb.skip["-1"] === 0 && bb.skip["3"] === 1, bb.skip);
  check("Backbeat: a merchant entered without opening its shop does not use it up", bb.noShop["3"] === 1, bb.noShop);
  check("Backbeat: listed once per run (at the first shop opened), after a Drum Vaults boss too, and never without the blueprint",
    bb.shopFirst["1"] === 1 && bb.shopFirst["3"] === 0 && bb.boss["1"] === 1 && bb.unowned["3"] === 0, bb);

  /* 10. Lost and Found at a map merchant: the passed charm waits through a skipped merchant */
  const lf = J(`PT.reset('repeat', { lost: 1 }); PT.start(0, 101, ${JSON.stringify(routeA)}); PT.settleUi();
    const hand = charmChoices(3, g.charms); showPick('charm', hand); choose(0); const want = hand[1] && hand[1].id;
    let at = null, kept = null, newest = null;
    PT.walk({ door: (ds, here) => ds.find(d => d.stop === (here === 0 ? 2 : ds[0].stop)) || ds[0],
      hub: i => { if (i === 3 && at === null) { const P = pwk(g.p).passed; kept = P.length; newest = (P[P.length - 1] || []).find(id => !hasCharm(id)) || null;
        openShop(); at = (g.stock || []).filter(it => it.b === 'lost').map(it => it.id); leaveShop(); } } });
    return { first: want, newest, at, kept, after: pwk(g.p).passed.length };`);
  check("Lost and Found: the newest passed charm is listed at the next merchant you shop at; the merchant you skipped used nothing",
    lf.kept >= 1 && lf.at && lf.at.length === 1 && lf.at[0] === lf.newest && lf.after === 0, lf);

  /* 11. Deep Shelves and Haggler at a map merchant; two merchants at one fork never share stock */
  const ds = J(`PT.reset('repeat', { shelves: 1, haggle: 1 }); PT.start(0, 111, ${JSON.stringify(routeA)}); PT.settleUi(); let n = null, price = null;
    PT.walk({ door: (ds, here) => ds.find(d => d.stop === (here === 0 ? 1 : ds[0].stop)) || ds[0],
      hub: i => { if (i === 1 && n === null) { openShop(); const ch = g.stock.filter(it => it.t === 'charm' && !it.b); n = ch.length; price = [itemCost(ch[0]), Math.max(1, Math.round(CH[ch[0].id].cost * TUNE.priceMul * 0.9))]; leaveShop(); } } });
    return { n, price };`);
  check("Deep Shelves stocks 4 charms and Haggler takes 10% at a map merchant", ds.n === 4 && ds.price[0] === ds.price[1], ds);

  /* 12. Twin Lessons: after a main boss stop (an area boss and the Keeper), never after a mini; it levels both base powers */
  const tl = J(`PT.reset('repeat', { twins: 1 }); PT.start(0, 121, { stops: [{ t: 'mini', z: 'swarm', next: [1] }, { t: 'boss', z: 'vault', next: [2] }, { t: 'boss', z: 'crawl', next: [3] }, { t: 'chair' }], hub: false });
    PT.settleUi(); gainPower('flare'); gainPower('chill'); gainPower('steam'); PT.twins.length = 0;
    const seen = [], took = [];
    PT.setPolicy((k, ch) => {
      if (k === 'prize') {
        // WORKSHOP section 2: intervening picks can change the best power.
        // Independently rank the build at offer time, keeping definition order on ties.
        const best = fam => POWERS.filter(p => p.fam === fam && !p.duo && !p.evo && !p.rule && lv(p.id) > 0 && lv(p.id) < p.max)
          .sort((a,b) => lv(b.id) - lv(a.id))[0];
        const expected = [best('ember'), best('tide')];
        const i = ch.findIndex(b => b.id === 'twins');
        seen.push({ at: g.route.at, pair: twinPair(), expected: expected.map(p => p.id),
          named: i >= 0 && expected.every(p => ch[i].desc.includes(p.name)) && ch[i].desc.includes('+10 gold') });
        if (i >= 0) { took.push(i); return i; }
      }
      const j = ch.findIndex(b => b && b.id !== 'flare' && b.id !== 'chill'); return j >= 0 ? j : 0; });
    const w = PT.walk({ win: S => { if (S.t === 'boss') { g.bl.flare = 1; g.bl.chill = 1; } } });
    PT.setPolicy(PT.first);
    const routeResult = { seen, took, gave: PT.twins.slice(), mode: w.mode, minis: w.minis, mains: w.mains };
    // Fixed examples exercise Steam alone, the Tide tie and a higher-level Chill.
    PT.reset('repeat', { twins: 1 }); PT.start(0, 121); PT.settleUi();
    gainPower('flare'); gainPower('chill'); gainPower('steam');
    const cases = [twinPair()]; gainPower('riptide'); cases.push(twinPair());
    gainPower('chill'); cases.push(twinPair());
    return { ...routeResult, cases };`);
  check("Twin Lessons shows after the area boss and the Keeper stops, not the mini, for the newest Duo's base powers",
    tl.mode === "win" && tl.seen.map(s => s.at).join() === "1,2" && tl.mains.join() === "vault,crawl" &&
      tl.minis.join() === "swarm" && tl.took.length === 2 && tl.gave.length === 2 &&
      tl.cases.map(pair => pair.join()).join("|") === "flare,chill|flare,riptide|flare,chill" &&
      tl.seen.every((s,i) => s.named && s.pair && s.pair.join() === s.expected.join() &&
        tl.gave[i].gold === 10 && tl.gave[i].changes.length === 2 &&
        s.expected.every(id => tl.gave[i].changes.some(([power, n]) => power === id && n === 1))), tl);

  /* 13. all 12 Duos from the 18 builds, in a map stretch: legal in order, offered, taken, recorded, and they reveal Twin Lessons */
  const du = J(`PT.reset('repeat', {}); PT.start(0, 131); PT.settleUi(); PT.settle(); PT.toStretch();
    const B = ${JSON.stringify(BUILDS)}, bad = {}, offered = {};
    const inStretch = g.route.cm && curStop() && curStop().t === 'stretch';
    for (const b of B) {
      g.bl = {}; g.fams = []; g.syn = {}; g.charms = Array(SLOTS).fill(null); const why = [];
      for (const id of b.open) if (!gainPower(id)) why.push('open ' + id);
      for (const id of b.charms) { if (!charmWorks(CH[id], buildCaps())) why.push('dormant ' + id); placeCharm(id); }
      for (const id of b.picks) {
        const P = PW[id]; if (!P) { why.push('missing ' + id); continue; }
        if (!canTake(P)) { why.push('blocked ' + id); continue; }
        if (P.duo) { let k = 0; for (; k < 400; k++) { RP.s = (k * 7919 + 13) >>> 0; if (powerChoices(false).some(c => c.id === id)) break; } offered[id] = k < 400; if (k >= 400) why.push('never offered ' + id); }
        gainPower(id);
      }
      g.charms = b.row.concat(Array(Math.max(0, SLOTS - b.row.length)).fill(null)); const caps = buildCaps();   /* the build's five-charm row, synergy charms included */
      for (const id of b.row) if (!CH[id] || !charmWorks(CH[id], caps)) why.push('row ' + id);
      for (const D of DUOS) if (lv(D.id) && !duoWorks(D, caps)) why.push('duo ' + D.id + ' dormant');
      if (why.length) bad[b.id] = why;
    }
    wkFlush();
    const duos = DUOS.map(D => D.id), rec = META.wk.rec;
    return { inStretch, bad, offered, missing: duos.filter(d => rec.indexOf(d) < 0), twinsBp: META.wk.bp.indexOf('twins') >= 0, n: duos.length };`);
  check("all 18 Duo builds are legal in order inside a map stretch; each of the 12 Duos is offered, taken and keeps its trigger with the build's charm row", du.inStretch && Object.keys(du.bad).length === 0 && du.n === 12 &&
    Object.keys(du.offered).length === 12 && Object.values(du.offered).every(Boolean), { bad: du.bad, offered: Object.keys(du.offered).length });
  check("each Duo taken on the map goes into the Recipe Book once and reveals Twin Lessons", du.missing.length === 0 && du.twinsBp, { missing: du.missing });

  /* 14. old saves: a legacy save with a full win plays the map with nothing first-time paid again; one without history earns them */
  const os = J(`const o = {};
    try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
    Object.assign(META, { shards: 0, total: 0, runs: 0, wins: 0, best: 0, ups: {}, ended: [] }); META.wk = wkBlank(); WK_DONE.clear();
    o.mergedWin = mergeSave({ shards: 40, total: 300, runs: 5, wins: 3, best: 900, ups: { vigor: 2, purse: 1 } });
    if (META.wk.mig) saveMeta();
    o.migWin = { first: META.wk.first, marks: META.wk.marks.length, refund: META.wk.refund, paid: META.wk.paid.vigor };
    PT.start(META.wins, 141); o.bracket = g.route.cm.map.bracket.index; o.hp = g.p.maxHp; const t0 = META.total; const w = PT.walk({});
    o.winRun = { pay: META.total - t0, f: META.wk.run.f, ex: PT.expect(w, false, PT.ZONES), wins: META.wins, runs: META.runs };
    Object.assign(META, { shards: 0, total: 0, runs: 0, wins: 0, best: 0, ups: {}, ended: [] }); META.wk = wkBlank(); WK_DONE.clear();
    o.mergedNew = mergeSave({ shards: 9, total: 20, runs: 2, wins: 0, best: 100, ups: { edge: 1 } }); if (META.wk.mig) saveMeta();
    o.migNew = { first: META.wk.first, marks: META.wk.marks.length, refund: META.wk.refund };
    PT.start(META.wins, 142); const t1 = META.total; const w2 = PT.walk({});
    o.newRun = { pay: META.total - t1, ex: PT.expect(w2, true, []), shards: META.shards };
    return o;`);
  check("an old save with a recorded win: ranks kept, first-time bonuses spent, refunds open, map bracket from its wins, nothing paid twice",
    os.mergedWin && os.migWin.first === 1 && os.migWin.marks === 8 && os.migWin.refund === 1 && os.migWin.paid.join() === "4,7" && os.bracket === 1 && os.hp === 120 &&
      os.winRun.f === 0 && os.winRun.pay === os.winRun.ex.base && os.winRun.wins === 4 && os.winRun.runs === 6, os);
  check("an old save with no history earns the first-time bonuses on its first map run",
    os.mergedNew && os.migNew.first === 0 && os.migNew.marks === 0 && os.newRun.pay === os.newRun.ex.base + os.newRun.ex.firsts && os.newRun.shards === 9 + os.newRun.pay, os.migNew);

  /* 15. a refunded rank is gone from the next map run, and the refund leaves the marks and bonuses as they were */
  const rf = J(`PT.reset('repeat', { vigor: 2, edge: 1 }); META.shards = 0; saveMeta();
    const was = { marks: META.wk.marks.length, first: META.wk.first };
    const r = wkRefund(META.wk.rev, { vigor: 1 }); PT.start(0, 151);
    return { r, shards: META.shards, hp: g.p.maxHp, dmg: g.metaDmg, was, marks: META.wk.marks.length, first: META.wk.first };`);
  check("a refund pays back the exact price, the next map run starts without that rank, marks and bonuses stay spent",
    rf.r === "ok" && rf.shards === 180 && rf.hp === 110 && Math.abs(rf.dmg - 0.06) < 1e-9 && rf.marks === rf.was.marks && rf.first === 1, rf);

  /* 16. how soon a short run can take a Duo: shortest bracket (0 wins), a player chasing a Duo, fresh and fully upgraded profiles */
  const tm = J(`const res = {};
    for (const [name, ups] of [['fresh', {}], ['all Workshop', ${JSON.stringify(ALL)}]]) {
      const rows = [];
      for (let s = 0; s < ${DUO_RUNS}; s++) {
        PT.reset('repeat', ups); PT.hands.length = 0; PT.setPolicy(PT.duoSeeker); PT.start(0, 1000 + s);
        const w = PT.walk({ room: rooms => rooms.find(d => d.reward === 'bless') || rooms.find(d => d.reward === 'level') || rooms[0] });
        const S = g.route.stops; let pw = 0, seen = null, took = null;
        for (const h of PT.hands) {
          if (h.k === 'bless' || h.k === 'level' || h.k === 'prize') pw++;
          const st = S[h.at], where = st ? (st.t === 'stretch' ? 'stretch ' + (w.order.filter(i => S[i].t === 'stretch').indexOf(h.at) + 1) : st.t) : 'start';
          if (!seen && h.ids.some(id => DUOS.some(D => D.id === id))) seen = { power: pw, room: h.room, where };
        }
        const dz = DUOS.filter(D => lv(D.id) > 0).map(D => D.id);
        rows.push({ seen, duos: dz, rooms: w.rooms, mode: w.mode });
      }
      PT.setPolicy(PT.first);
      const got = rows.filter(r => r.seen), med = a => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.floor((b.length - 1) / 2)] : null; };
      res[name] = { runs: rows.length, won: rows.filter(r => r.mode === 'win').length, withDuo: rows.filter(r => r.duos.length).length, firstOfferRoom: { min: got.length ? Math.min(...got.map(r => r.seen.room)) : null, median: med(got.map(r => r.seen.room)), max: got.length ? Math.max(...got.map(r => r.seen.room)) : null },
        firstOfferPowerPick: med(got.map(r => r.seen.power)), where: got.reduce((m, r) => { m[r.seen.where] = (m[r.seen.where] || 0) + 1; return m; }, {}), roomsPerRun: med(rows.map(r => r.rooms)),
        duosTaken: rows.reduce((m, r) => { for (const d of r.duos) m[d] = (m[d] || 0) + 1; return m; }, {}) };
    }
    return res;`);
  console.log("INFO first Duo in a short map run (0 wins, rooms counted from the run start):", JSON.stringify(tm));
  check("a short map run can find and take a Duo (sample of " + DUO_RUNS + " per profile; timings are information, not a target)",
    Object.values(tm).every((r) => r.won === r.runs && r.withDuo > 0), Object.fromEntries(Object.entries(tm).map(([k, v]) => [k, { withDuo: v.withDuo + "/" + v.runs, median: v.firstOfferRoom.median }])));

  const errs = p.errors.map((e) => String(e).split("\n").slice(0, 3).join(" | "));
  check("no page errors", errs.length === 0, errs.slice(0, 5));
  console.log(fails.length ? "\n" + fails.length + " FAILED: " + fails.join(" | ") : "\nall passed");
  await p.close();
  process.exit(fails.length ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
