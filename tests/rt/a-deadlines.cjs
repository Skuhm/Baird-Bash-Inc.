// 07.99 · Last frame and objective-specific deadline visibility (runtime-59-sort.md, group 1, jsdom).
// The whole game page in jsdom (rendering stubbed, game time stepped by the test). For every zone, each room on a route of a five-room
// stretch, the zone's Manager and its Director is entered the normal way. In each room, once it is under way, the whole game is saved
// with the game's own snapshot (window.__RB.save, the rollback engine's) and then, from that same snapshot each time:
//   1. the room's deadline is found: the smallest room clock from which one more step ends the room on time alone (test aid: the clock
//      is set, nothing else is touched). A room that never ends on time up to 400 s has no deadline.
//   2. the frames around it are stepped one at a time: limit minus one frame, the limit, plus one frame, reading the outcome (room done,
//      won, banner) and the goal HUD as the game draws it (goalInfo: the words and the bar, and the goal bar elements in the page).
//   3. where the room is won by clearing its foes, every foe is knocked out (the game's own kill) so the clear lands on the last frame
//      before the limit, and again on the limit frame: which outcome wins on each.
// Checks: every room with a deadline shows it while it runs (a clock in the words or a bar that empties with time); at limit minus one
// frame the room is still live and the HUD does not already read zero; at the limit it resolves the way its goal says (TIME UP for a
// task, a win for a survival clock); a clear on the last frame before the limit is a win. Findings are listed per room.
// Run: NODE_PATH=<jsdom, three@0.128.0> node tests/rt/a-deadlines.cjs [index.html] [out.json]
"use strict";
const fs = require("fs"), path = require("path");
const { makePage, sleep } = require("../net-lab.cjs");
const file = process.argv[2] || path.join(__dirname, "..", "..", "index.html");
const OUT = process.argv[3] || "/tmp/deadlines.json";
const html = fs.readFileSync(file, "utf8").replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK");
const HELP = `window.DL = (() => {
  function settleUi() { let n = 0; while (g.ui && n++ < 40) { if (g.ui === 'pick') choose(0); else if (g.ui === 'shop') leaveShop(); else break; } }
  function step(n) { for (let i = 0; i < n; i++) { if (g.mode !== 'play') return; settleUi(); if (g.p) g.p.hp = g.p.maxHp; input.moveX = input.moveY = 0; input.attack = input.dash = input.shoot = false; update(STEP); } }
  function inRoom() { return g.trans <= 0 && !g.roomDone && (g.scene === 'area' || g.scene === 'room' || g.scene === 'boss'); }
  function waitRoom(max) { for (let i = 0; i < (max || 600); i++) { step(1); if (inRoom()) return true; } return false; }
  function winRoom() { if (g.scene === 'area') areaRoomEnd(true); else if (g.scene === 'boss') { const b = boss(); if (b && !b.dead) bossDie(b); } else roomEnd(true); }
  function waitDoors(max) { for (let i = 0; i < (max || 1200); i++) { step(1); if (g.rdoors || g.trans > 0 || g.mode !== 'play') return true; } return false; }
  function hud() { const gi = goalInfo(); updateHud(); const L = document.getElementById('goalLbl'), F = document.getElementById('goalfill');
    /* the clock under the bar (added after f927f49): read it as the default display draws it, words off (html.hoNoGoalTxt) */
    const C = document.getElementById('goalClock'), H = document.documentElement, had = H.classList.contains('hoNoGoalTxt');
    let ck = null; if (C) { H.classList.add('hoNoGoalTxt'); ck = { txt: C.textContent, shown: getComputedStyle(C).display !== 'none', lblShown: L ? getComputedStyle(L).display !== 'none' : null }; if (!had) H.classList.remove('hoNoGoalTxt'); }
    return { lbl: gi.lbl, f: +(+gi.f).toFixed(4), dom: L ? L.textContent : null, bar: F ? F.style.width : null, words: !had, ck }; }
  function read() { return { t: +g.roomT.toFixed(5), done: !!g.roomDone, won: !!g.roomWon, banner: g.bannerText || '', mode: g.mode, hud: hud() }; }
  function where() { return { scene: g.scene, area: g.area, room: g.areaRoom, mini: !!g.mini, kind: g.kind, plan: g.scene === 'area' && g.areaPlan ? g.areaPlan[g.areaStep] : null, view: g.view, stop: g.route ? g.route.stops[g.route.at] && g.route.stops[g.route.at].t : null }; }
  /* one probe from the snapshot S: set the clock to t, step n frames, read after each */
  function probe(S, t, n, kill) { __RB.load(S); if (t !== null) g.roomT = t; const rec = [];
    for (let i = 0; i < n; i++) { if (kill === i) for (const e of g.enemies) if (!e.dead) kill_(e); const pre = g.roomT; step1(); const r = read(); r.pre = +pre.toFixed(5); rec.push(r); if (g.roomDone && i > (kill === undefined ? 0 : kill) + 2) break; }
    return rec; }
  function kill_(e) { e.hp = 0; kill(e); }
  function step1() { if (g.mode !== 'play') return; settleUi(); if (g.p) g.p.hp = g.p.maxHp; input.moveX = input.moveY = 0; input.attack = input.dash = input.shoot = false; update(STEP); }
  function endsOnTime(S, t) { __RB.load(S); g.roomT = t; for (const e of g.enemies) e.spawnT = Math.max(e.spawnT || 0, 0); step1(); return g.roomDone; }
  function deadline(S) {
    if (!endsOnTime(S, 400)) return null;
    __RB.load(S); const t0 = g.roomT;
    if (endsOnTime(S, t0)) return { t: t0, already: true };
    let lo = t0, hi = 400; for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (endsOnTime(S, m)) hi = m; else lo = m; }
    return { t: hi };
  }
  /* is this room won by clearing its foes? knock them out with the clock far from any limit and see */
  function clearWins(S) { __RB.load(S); const T = g.roomT; for (const e of g.enemies) if (!e.dead) kill_(e);
    for (let i = 0; i < 40; i++) { g.roomT = T; step1(); if (g.roomDone) return g.roomWon ? i + 1 : -1; } return 0; }
  return { settleUi, step, inRoom, waitRoom, winRoom, waitDoors, hud, read, where, probe, deadline, clearWins, endsOnTime };
})(); 'ok'`;

(async () => {
  const p = await makePage(file, "deadlines", { html });
  const ev = (c) => p.ev(c);
  const J = (c) => JSON.parse(ev("JSON.stringify((() => {" + c + "})())"));
  await sleep(300);
  ev(HELP);
  const STEP = J("return STEP");
  const ZONES = J("return STOP_ZONES");
  const rooms = [];
  const results = [];
  const check = (name, ok, info) => { results.push({ name, ok: !!ok, info }); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info).slice(0, 1500))); };
  for (const z of ZONES) {
    J(`routeRun(1, { stops: [{ t: 'stretch', z: '${z}', n: 5 }, { t: 'mini', z: '${z}', next: [2] }, { t: 'boss', z: '${z}', next: [3] }, { t: 'chair' }], hub: false }); DL.settleUi(); DL.waitRoom(); return 1;`);
    for (let k = 0; k < 9; k++) {
      const ok = J(`return DL.inRoom()`);
      if (!ok) break;
      const r = J(`for (let i = 0; i < 900 && DL.inRoom() && g.roomT < 3; i++) DL.step(1);
        if (!DL.inRoom()) return { gone: DL.where() };
        const S = __RB.save(), W = DL.where(), live = DL.hud(), t0 = +g.roomT.toFixed(3), dl = DL.deadline(S);
        const o = { where: W, deadline: dl, live, t0 };
        if (dl && !dl.already) {
          const T = dl.t;
          o.frames = DL.probe(S, T - 2 * STEP + STEP * 0.5, 4);         /* pre-step clocks: T-1.5f, T-0.5f, T+0.5f, T+1.5f */
          o.early = DL.probe(S, Math.max(0, T - 20), 1)[0];
          const d = DL.clearWins(S);
          o.clearFrames = d;
          if (d > 0) {
            o.lastFrame = DL.probe(S, T - d * STEP + STEP * 0.5, d + 3, 0).slice(-4);
            o.onLimit = DL.probe(S, T - (d - 1) * STEP + STEP * 0.5, d + 3, 0).slice(-4);
          }
        }
        __RB.load(S);
        return o;`);
      if (r.gone) break;
      rooms.push(Object.assign({ zone: z }, r));
      const tag = z + " " + (r.where.stop || "") + " " + (r.where.scene === "area" ? "room" + r.where.room + (r.where.mini ? " mini" : "") + " " + (r.where.plan === null ? "" : r.where.plan) : r.where.kind);
      console.log(tag, "clock " + r.t0, r.deadline ? "deadline " + r.deadline.t.toFixed(3) + "s" : "no deadline", r.live && r.live.lbl, r.frames ? "-> " + r.frames.map((f) => (f.done ? (f.won ? "WIN" : "END:" + f.banner) : "live") + "[" + f.hud.lbl + "|" + f.hud.f + "]").join(" ") : "");
      const n = J(`DL.winRoom(); DL.waitDoors(); if (!g.rdoors) return 0; const d = g.rdoors.find(x => x.kind !== 'stop') || g.rdoors[0]; takeDoor(d); DL.waitRoom(); return 1;`);
      if (!n) break;
    }
  }
  /* judge each room with a deadline */
  const find = { defaultHidden: [], hidden: [], zeroEarly: [], noResolve: [], wrongWay: [], lastFrameLost: [], onLimit: [] };
  for (const r of rooms) {
    if (!r.deadline || r.deadline.already) continue;
    const tag = r.zone + "/" + (r.where.stop || "") + "/" + (r.where.scene === "area" ? "room" + r.where.room + (r.where.mini ? "mini" : "") + ":" + r.where.plan : r.where.kind);
    const F = r.frames;   /* F[0]: limit minus one frame, F[1]: the last frame before the limit fires, F[2]: limit frame, F[3]: plus one */
    const before = F[1], at = F[2];
    const clock = /\d/.test(before.hud.lbl) && /(\d+:\d\d|\d+s\b)/.test(before.hud.lbl);
    const barEmpties = r.early && r.early.hud.f > before.hud.f + 0.01;
    if (!clock && !barEmpties) find.hidden.push([tag, before.hud, r.early && r.early.hud]);
    /* default Settings > Screen: goal words off (the bar alone), so only a bar that runs with the clock shows the deadline */
    const barRuns = r.early && Math.abs(r.early.hud.f - before.hud.f) > 0.01 && Math.abs(before.hud.f - (before.hud.f > 0.5 ? 1 : 0)) < 0.01;
    /* or a clock shown under the bar with the words off, ticking: shown on the last frame and earlier, digits that differ */
    const ckRuns = !!(before.hud.ck && before.hud.ck.shown && /\d/.test(before.hud.ck.txt) && r.early && r.early.hud.ck && r.early.hud.ck.shown && r.early.hud.ck.txt !== before.hud.ck.txt);
    if (!barRuns && !ckRuns) find.defaultHidden.push([tag, "bar " + (r.early && r.early.hud.f) + " -> " + before.hud.f, before.hud.lbl, "clock under bar " + JSON.stringify(r.early && r.early.hud.ck) + " -> " + JSON.stringify(before.hud.ck)]);
    if (!before.done && /(^|\D)0s\b|\b0:00\b/.test(before.hud.lbl)) find.zeroEarly.push([tag, before.pre, before.hud.lbl]);
    if (before.done) find.wrongWay.push([tag, "ended before its limit frame", before]);
    if (!at.done) find.noResolve.push([tag, at]);
    r.outcome = at.done ? (at.won ? "win" : "fail:" + at.banner) : "live";
    if (r.lastFrame) {
      const e = r.lastFrame.find((x) => x.done);
      r.lastFrameOutcome = e ? (e.won ? "win" : "fail:" + e.banner) : "live";
      if (!e || !e.won) find.lastFrameLost.push([tag, r.lastFrame]);
      const e2 = r.onLimit.find((x) => x.done);
      r.onLimitOutcome = e2 ? (e2.won ? "win" : "fail:" + e2.banner) : "live";
      find.onLimit.push([tag, r.onLimitOutcome]);
    }
  }
  const withDl = rooms.filter((r) => r.deadline && !r.deadline.already);
  console.log("rooms", rooms.length, "with a deadline", withDl.length, "no deadline", rooms.filter((r) => !r.deadline).length);
  check("every zone was walked: rooms entered in all " + ZONES.length + " zones", new Set(rooms.map((r) => r.zone)).size === ZONES.length, [...new Set(rooms.map((r) => r.zone))]);
  check("every room with a deadline shows it while it runs (a clock in the goal words, or a goal bar that empties with time)", !find.hidden.length, find.hidden);
  check("with the default goal display (bar only, words off), every deadline shows on the goal bar or the clock under it as it runs", !find.defaultHidden.length, find.defaultHidden);
  check("at limit minus one frame no goal HUD already reads zero while the room is live", !find.zeroEarly.length, find.zeroEarly);
  check("no room ends on time before its limit frame", !find.wrongWay.length, find.wrongWay);
  check("every room resolves on its limit frame", !find.noResolve.length, find.noResolve);
  check("a clear landing on the last frame before the limit is a win, in every room won by clearing its foes", !find.lastFrameLost.length, find.lastFrameLost);
  fs.writeFileSync(OUT, JSON.stringify({ step: STEP, rooms: rooms.map((r) => ({ zone: r.zone, where: r.where, deadline: r.deadline, live: r.live, outcome: r.outcome, frames: r.frames, clearFrames: r.clearFrames, lastFrameOutcome: r.lastFrameOutcome, onLimitOutcome: r.onLimitOutcome })), results, onLimit: find.onLimit, find }, null, 1));
  const fails = results.filter((x) => !x.ok).length;
  console.log(fails ? fails + " FAILED" : "ALL PASS", "(" + results.length + " checks)", "->", OUT);
  process.exit(fails ? 1 : 0);
})();
