// 01.14 Two independent browsers with roles reversed · 01.15 Non-Crawl control and hazard fidelity · 01.16 Both results and lobby
// rematch under lag (runtime-59-sort.md, group 1, two browsers). Each player is its own Chromium process with WebGL (tests/rt/lab.cjs),
// joined by room code, bots off, heroes played by the in-page pilot (with the low-wall hop) through the game's own controls.
// No healing aid (MEDIC off): a Duel ends when one side is out, so the first hero to fall decides it.
//   Duel 1: browser A hosts, B joins. A takes Barrage Halls, B Mothlight Hollow (both non-Crawl, seed 1022 offers both).
//     01.15: both browsers agree on both non-Crawl rooms (foes, health, hazards, room rule, view, controls); a third browser plays the
//     same zone solo; the zone's rule, foe families, view and control mode match solo, and the same stick input moves the hero the
//     same distance (and the same shot input fires) in the Duel and in solo.
//   Duel 2 (roles reversed): B hosts a new room, A joins (01.14). Both play to the end; both result screens agree on the winner.
//   01.16: lab lag on both browsers' WebRTC sends from Duel 2 on (60 ms +-20 each way, labelled). From Duel 2's result screens both
//     players go back to the room lobby (guest: Lobby, host: Menu), the host starts again (lobby rematch), and that rematch is played
//     to its end under lag: both result screens agree, nobody out of step.
// Run: NODE_PATH=... CHROMIUM_PATH=... node tests/rt/b-duel.cjs <outdir> [commit]
"use strict";
const { lab, sleep } = require("./lab.cjs");
const OUT = process.argv[2] || "/tmp/rt-duel", COMMIT = process.argv[3] || null;
const WORLD = `({ scene: g.scene, area: g.area || null, room: g.areaRoom, kind: g.kind, step: g.step, view: g.view,
  rule: g.area && AREAS[g.area] && AREAS[g.area].rooms && g.ad && AREAS[g.area].rooms[g.ad.kind] ? AREAS[g.area].rooms[g.ad.kind].rule || null : null,
  gold: g.gold, insp: g.insp, bh: !!(g.p && g.p.bh), en: g.enemies.filter(e => !e.dead).map(e => [e.id, e.type, Math.round(e.hp * 10) / 10, Math.round(e.x * 100) / 100, Math.round(e.z * 100) / 100]).slice(0, 16),
  hz: (g.hazards || []).map(h => [h.type || h.k || '', Math.round((h.x || 0) * 10) / 10, Math.round((h.z || 0) * 10) / 10]).slice(0, 12), props: (g.props || []).filter(p => !p.dead).length,
  heroes: g.ps.filter(q => q.seat >= 0).map(q => [q.seat, q.mwH, Math.round(q.hp * 10) / 10, q.mwOut || (q.dead ? 'dead' : '')]) })`;
const RESULT = `JSON.stringify({ fin: !!window.__RS.fin, win: window.__RS.T.mw && window.__RS.T.mw.res ? window.__RS.T.mw.res.win : 'none', title: document.getElementById('rTitle').textContent,
  lines: document.getElementById('rLines').textContent.slice(0, 200), screen: !document.getElementById('result').classList.contains('hidden'),
  menu: document.getElementById('menuBtn').textContent, again: getComputedStyle(document.getElementById('againBtn')).display })`;

(async () => {
  const L = await lab({ out: OUT, commit: COMMIT });
  const { check, note, rs, J, until, at, shot, ev } = L;
  const result = async (P) => JSON.parse(await ev(P, RESULT));
  async function duel(tag, hostP, guestP, routes, opts = {}) {
    const R = await L.room(2, /Match: Duel/, { pages: hostP && guestP ? [hostP, guestP] : undefined, labels: [tag + "-host", tag + "-guest"] });
    const [H, G] = R.pages;
    if (opts.lag) { for (const P of R.pages) await L.net(P, { lag: 60, jit: 20 }); L.aid("lab lag: every WebRTC message each browser sends is held 60 ms +-20 (both ways), from " + tag + " on"); }
    await R.start(opts.seed || 1022);
    await L.pilot(H, { pick: 0, route: routes[0], buy: -1, rewards: ["level", "bless", "heart", "gold"] });
    await L.pilot(G, { pick: 1, route: routes[1], buy: -1, rewards: ["level", "bless", "heart", "gold"] });
    return { H, G, pages: R.pages };
  }
  async function toEnd(pages, ms, tag) {
    try { await until(async () => (await Promise.all(pages.map((P) => rs(P, "!!RS.fin")))).every(Boolean), ms, tag + " decided"); return true; }
    catch (e) { note(tag + " not decided", await Promise.all(pages.map((P) => L.pst(P)))); return false; }
  }
  try {
    /* ================= Duel 1: A hosts ================= */
    L.section("Duel 1 (A hosts), non-Crawl rooms");
    const d1 = await duel("A", null, null, ["bullet", "swarm"]);
    const [A, B] = d1.pages;
    await until(async () => { const a = (await L.pst(A)).last, b = (await L.pst(B)).last; return a && b && a.scene === "area" && b.scene === "area" && !a.ui && !b.ui; }, 120000, "both in their zone");
    await sleep(3000);
    let r = await at(d1.pages, null, WORLD, "zones");
    const w0 = JSON.parse(r.recs[0][0]), w1 = JSON.parse(r.recs[0][1]);
    note("duel zones", { host: [w0.area, w0.view, w0.rule, w0.bh, w0.en.length, w0.hz.length], guest: [w1.area, w1.view, w1.rule, w1.bh, w1.en.length, w1.hz.length] });
    check("01.15", "both browsers show the same Barrage Halls and Mothlight Hollow rooms: foes, health, positions, hazards, room rule, view", r.same && w0.area === "bullet" && w1.area === "swarm", { same: r.same, areas: [w0.area, w1.area] });
    await shot(A, "01-duel1-host-barrage-halls"); await shot(B, "01-duel1-guest-mothlight");
    /* controls in the Duel: the host's pilot pauses, the same stick input for 1 s, then a shot */
    await L.plan(A, { hold: true }); await sleep(400);
    const ctl = async (P) => {
      /* the same stick input toward the middle of the room for about half a second of game time, then a shot: speed is distance per game second */
      const p0 = await J(P, "({ x: g.p.x, z: g.p.z, t: g.time, shots: g.bullets.length + (g.shots ? g.shots.length : 0), ammo: g.p.ammo })");
      const d = Math.hypot(p0.x, p0.z) || 1;
      await P.evaluate((m) => { window.__pilot.stop(); Object.assign(window.__T.input, { moveX: m[0], moveY: m[1], attack: false, shoot: false }); }, [-p0.x / d, -p0.z / d]);
      await L.until(async () => (await J(P, "g.time")) - p0.t >= 0.5, 20000, "half a game second");
      const p1 = await J(P, "({ x: g.p.x, z: g.p.z, t: g.time })");
      await P.evaluate(() => Object.assign(window.__T.input, { moveX: 0, moveY: 0, shoot: true }));
      await sleep(400);
      await P.evaluate(() => Object.assign(window.__T.input, { shoot: false }));
      const p2 = await J(P, "({ shots: g.bullets.length + (g.shots ? g.shots.length : 0), ammo: g.p.ammo, view: g.view, bh: !!g.p.bh })");
      return { speed: Math.round(Math.hypot(p1.x - p0.x, p1.z - p0.z) / Math.max(1e-3, p1.t - p0.t) * 100) / 100, gameSecs: Math.round((p1.t - p0.t) * 100) / 100, shotFired: p2.ammo < p0.ammo || p2.shots > p0.shots, view: p2.view, bh: p2.bh };
    };
    const duelCtl = await ctl(A);
    note("duel controls (host, Barrage Halls)", duelCtl);
    /* solo: a third browser plays the same zone alone */
    const S = await L.client("solo");
    /* the solo crossroads offers its own zones, so the solo run walks straight into Barrage Halls the game's own way (startArea) */
    await S.evaluate(() => window.__T.start(1));
    await until(async () => (await J(S, "g.ui")) === "pick", 20000, "solo opening pick");
    await ev(S, "choose(0); startArea('bullet', 3)");
    await until(async () => { const s = await J(S, "({ sc: g.scene, a: g.area || null, ui: g.ui, tr: g.trans })"); return s.sc === "area" && s.a === "bullet" && !s.ui && s.tr <= 0; }, 120000, "solo in Barrage Halls");
    /* solo rooms open with a Wager offer (Task 14) that holds the count-in until it is answered or lapses: let it lapse */
    const wg = await J(S, "!!g.wgOffer");
    await until(async () => (await J(S, "!(g.countT > 0) && !g.wgOffer")), 60000, "solo count-in over");
    note("solo room opened with a Wager offer that lapsed first", wg);
    await sleep(1500);
    const solo = await J(S, WORLD);
    const soloCtl = await ctl(S);
    note("solo Barrage Halls", { view: solo.view, rule: solo.rule, bh: solo.bh, en: solo.en.map((e) => e[1]), ctl: soloCtl });
    await shot(S, "02-solo-barrage-halls");
    const fam = (w) => [...new Set(w.en.map((e) => e[1].split("_")[0]))].sort().join();
    check("01.15", "the Duel's Barrage Halls room has solo's rule, foe families, view and control mode", w0.view === solo.view && w0.bh === solo.bh && fam(w0) === fam(solo) && (w0.rule || "") === (solo.rule || "") ,
      { duel: [w0.view, w0.bh, fam(w0), w0.rule], solo: [solo.view, solo.bh, fam(solo), solo.rule] });
    check("01.15", "the same stick input moves the hero at the same speed (per game second) in the Duel and solo, and a shot fires in both", Math.abs(duelCtl.speed - soloCtl.speed) <= Math.max(0.3, soloCtl.speed * 0.12) && duelCtl.shotFired === soloCtl.shotFired && duelCtl.shotFired,
      { duel: duelCtl, solo: soloCtl });
    await L.closePage(S);
    await L.pilot(A, { pick: 0, route: "bullet", buy: -1, rewards: ["level", "bless", "heart", "gold"] });
    /* play on with no healing aid until one side is out */
    const end1 = await toEnd(d1.pages, 900000, "duel 1");
    const res1 = await Promise.all(d1.pages.map(result));
    note("duel 1 result", res1);
    if (end1) {
      check("01.14", "duel 1: both browsers show the result screen and agree on the winner", res1.every((x) => x.screen && x.fin) && res1[0].win === res1[1].win && res1[0].win !== "none", res1);
      await shot(A, "03-duel1-host-result"); await shot(B, "03-duel1-guest-result");
    } else check("01.14", "duel 1 was decided within 15 minutes", false, "stalled");
    const h1 = await L.health(d1.pages);
    check("01.14", "duel 1: no desync, no error, no page error", L.healthy(h1), h1);
    await L.closeAll();

    /* ================= Duel 2: roles reversed (the earlier guest hosts), under lab lag ================= */
    L.section("Duel 2 (roles reversed: B hosts), lab lag on");
    const d2 = await duel("B", null, null, ["crawl", "swarm"], { lag: true, seed: 2044 });
    const [B2, A2] = d2.pages;
    const o2 = await Promise.all(d2.pages.map((P) => J(P, "({ me: RS.me, wid: RS.wid, ws: MW.ws.length, m: RS.mw.m })")));
    check("01.14", "duel 2 with roles reversed: the second browser hosts the room and plays seat 1; the first joins as seat 2", o2[0].me === 0 && o2[1].me === 1 && o2.every((x) => x.m === "duel" && x.ws === 2), o2);
    const end2 = await toEnd(d2.pages, 900000, "duel 2");
    const res2 = await Promise.all(d2.pages.map(result));
    note("duel 2 result", res2);
    if (end2) {
      check("01.14", "duel 2 (reversed): both browsers show the result screen and agree on the winner", res2.every((x) => x.screen && x.fin) && res2[0].win === res2[1].win && res2[0].win !== "none", res2);
      check("01.16", "duel 2 under lag: both result screens agree", res2.every((x) => x.screen) && res2[0].win === res2[1].win, res2);
      await shot(B2, "04-duel2-host-result-lag"); await shot(A2, "04-duel2-guest-result-lag");
    } else { check("01.14", "duel 2 was decided within 15 minutes", false, "stalled"); }
    const h2 = await L.health(d2.pages);
    check("01.16", "duel 2 under lag: no desync, no error, no page error", L.healthy(h2), h2);
    if (end2) {
      /* lobby rematch: guest presses Lobby, host presses Menu (back to the room lobby), host starts again */
      L.section("Lobby rematch under lab lag");
      await L.stopPilots(d2.pages);
      await A2.click("#menuBtn"); await sleep(800); await B2.click("#menuBtn"); await sleep(1500);
      const lob = await Promise.all(d2.pages.map(async (P) => ({ screen: await P.evaluate(() => [...document.querySelectorAll(".screen")].filter((s) => !s.classList.contains("hidden")).map((s) => s.id)), st: await ev(P, "window.__NET.S.st"), lt: (await L.lobbyText(P)).slice(0, 160) })));
      note("after the result screens", lob);
      const inRoom = await until(async () => (await ev(B2, "window.__NET.S.gs.filter(Boolean).length")) === 1, 30000, "host still has the guest").catch(() => false);
      check("01.16", "from the result screens both players are back in the same room lobby (the host still sees the guest)", !!inRoom && lob[0].screen.includes("lobby"), lob);
      if (inRoom) {
        for (let i = 0; i < 8 && !/Match: Duel/.test(await L.lobbyText(B2)); i++) await B2.click("#mwPickBtn");
        await ev(B2, "window.__RB.seed = 3055");
        await L.lobbyBtn(B2, /^Start/);
        const on = await until(async () => (await Promise.all(d2.pages.map((P) => rs(P, "RS.on && RS.n === 2 && !RS.fin")))).every(Boolean), 30000, "rematch on").catch(() => false);
        check("01.16", "the host starts a rematch from the lobby and both browsers are in the new duel", !!on, null);
        if (on) {
          await L.pilot(B2, { pick: 2, route: "crawl", buy: -1, rewards: ["level", "bless", "heart"] });
          await L.pilot(A2, { pick: 0, route: "swarm", buy: -1, rewards: ["level", "bless", "heart"] });
          const end3 = await toEnd(d2.pages, 900000, "rematch");
          const res3 = await Promise.all(d2.pages.map(result));
          note("rematch result", res3);
          check("01.16", "the rematch under lag ends with both result screens agreeing on the winner", end3 && res3.every((x) => x.screen && x.fin) && res3[0].win === res3[1].win && res3[0].win !== "none", res3);
          await shot(B2, "05-rematch-host-result-lag"); await shot(A2, "05-rematch-guest-result-lag");
          const h3 = await L.health(d2.pages);
          check("01.16", "rematch under lag: no desync, no error, no page error", L.healthy(h3), h3);
        }
      }
      note("lab lag counters", await Promise.all(d2.pages.map((P) => P.evaluate(() => window.__net))));
    }
  } catch (e) {
    check("run", "the run finished without a test error", false, String(e && e.stack || e));
    for (const P of L.pages) { try { await shot(P, "zz-stuck-" + P.label); note("stuck " + P.label, await L.pst(P)); } catch (e2) { /* closed */ } }
  }
  const bad = await L.finish("b-duel");
  process.exit(bad ? 1 : 0);
})();
