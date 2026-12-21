// 01.14 Two independent browsers with roles reversed · 01.15 Non-Crawl control and hazard fidelity · 01.16 Both results and lobby
// rematch under lag (runtime-59-sort.md, group 1, two browsers). Each player is its own Chromium process with WebGL (tests/rt/lab.cjs),
// joined by room code, bots off, heroes played by the in-page pilot (with the low-wall hop) through the game's own controls.
// No healing aid (MEDIC off): a Duel ends when one side is out, so the first hero to fall decides it.
//   Duel 1: browser A hosts, B joins. A takes Barrage Halls, B Mothlight Hollow (both non-Crawl, seed 1022 offers both).
//     01.15: both browsers agree on both non-Crawl rooms (foes, health, hazards, room rule, view, controls); a third browser plays the
//     same zone solo; the zone's rule, foe families, view and control mode match solo.
//     Testing 1 T1-06: shot and movement are measured apart from the game's own records (tests/rt/fire-measure.cjs, controls in
//     tests/fire-measure.cjs). A shot counts only when a step played with the shot held moves the hero's own last-shot time, raises the
//     Barrage counter and puts one of its own shots in flight (a reload or enemy shots cannot hide or fake one); withheld input must fire
//     nothing. Movement is 30 played steps of stick from rest along the same line clear of tables and walls, against each hero's own
//     game speed. The old measure (ammo or generic projectile count) is kept as a note only.
//   Duel 2 (roles reversed): B hosts a new room, A joins (01.14); A takes Barrage Halls and is measured the same way as seat 2 under lag
//     (seed 2046). Both play to the end; both result screens agree on the winner.
//   01.16: lab lag on both browsers' WebRTC sends from Duel 2 on (60 ms +-20 each way, labelled). From Duel 2's result screens both
//     players go back to the room lobby (guest: Lobby, host: Menu), the host starts again (lobby rematch), and that rematch is played
//     to its end under lag: both result screens agree, nobody out of step.
// Run: NODE_PATH=... CHROMIUM_PATH=... node tests/rt/b-duel.cjs <outdir> [commit]
"use strict";
const { lab, sleep } = require("./lab.cjs");
const M = require("./fire-measure.cjs");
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
  /* ---------- Testing 1 T1-06: shot and movement measured apart (tests/rt/fire-measure.cjs) ---------- */
  const REST = "(() => { const h = g.p; return !!h && !h.dead && Math.hypot(h.vx || 0, h.vz || 0) < 0.05 && !(h.dashT > 0) && !!h.bh && h.ammo === h.ammoMax && !(h.bh.rel > 0) && !(g.countT > 0) && !g.ui; })()";
  const input = (P, o) => P.evaluate((x) => Object.assign(window.__T.input, x), o);
  /* the hero stands still with a full magazine (a fresh magazine for the shot) */
  async function still(P, tag) {
    await P.evaluate(() => { if (window.__pilot) window.__pilot.stop(); Object.assign(window.__T.input, { moveX: 0, moveY: 0, attack: false, shoot: false }); });
    await until(async () => !!(await J(P, REST)), 30000, tag + " at rest with a full magazine");
  }
  let nT = 0;
  /* a Duel page's own hero: traced inside the simulation, read once every step is confirmed. 30 steps of stick along `dir`, a stop,
     24 steps of shot; the windows are counted in played steps (the input each step was played with), not in wall time */
  async function measureDuel1(P, dir, tag) {
    await still(P, tag);
    const seat = await J(P, "g.p.seat"), key = "__fmD" + (nT++), f0 = await J(P, "RS.f");
    await ev(P, M.traceJs(key, seat, f0 + 1, f0 + 1200));
    const played = (sel) => J(P, `[...(window.${key} || new Map()).values()].filter(o => o.u !== null && (${sel})(window.__RS.T.dec(o.u))).length`);
    await input(P, { moveX: dir.dx, moveY: dir.dz });
    await until(async () => (await played("c => c.mag >= 0.9")) >= 30, 30000, tag + ": 30 steps played with the stick");
    await input(P, { moveX: 0, moveY: 0 });
    await until(async () => !!(await J(P, "Math.hypot(g.p.vx || 0, g.p.vz || 0) < 0.05")), 15000, tag + ": stopped");
    const fS = await J(P, "RS.f");
    await input(P, { shoot: true });
    await until(async () => (await played("c => !!(c.shootHeld || c.shoot)")) >= 24, 30000, tag + ": 24 steps played with the shot");
    await input(P, { shoot: false });
    const fE = (await J(P, "RS.f")) + 12;
    let r = null;
    await until(async () => (r = await J(P, M.readJs(key, fE))).ready, 60000, tag + ": record settled");
    const tr = r.tr.filter((o) => o.f <= fE);
    const mv = M.move(tr, false, 30), fs = M.fires(tr, fS, fE), un = M.unasked(tr, false);
    const p0 = tr[0], p2 = tr[tr.length - 1], eb = Math.max(0, ...tr.map((o) => o.eb || 0));
    const s0 = tr.find((o) => o.f >= fS) || p0;
    const dbg = M.fireParts(tr, fS - 1, fE);
    const sum = { seat, steps: tr.length, dbg, shotStart: { f: s0.f, ammo: s0.ammo, max: s0.max, reload: s0.rel, dash: s0.dash }, move: mv, fires: fs.length, firstFire: fs[0] || null, unasked: un.length, enemyShotsSeen: eb,
      old: { verdict: M.oldShot(p0, p2), ammo: [p0.ammo, p2.ammo], generic: [p0.gen, p2.gen] }, sources: [...new Set(tr.map((o) => o.src))], areas: [...new Set(tr.map((o) => o.area))] };
    return { tr, mv, fs, un, sum };
  }
  /* the solo control: no rollback, so the page's own hero is traced after every simulation step the page plays, with the input that step
     was played with; the same windows, counted in played steps */
  async function measureSolo1(P, dir) {
    await still(P, "solo");
    const key = "__fmS" + (nT++);
    await ev(P, M.soloTraceJs(key));
    const steps = (sel) => J(P, `(window.${key} || []).filter(o => ${sel}).length`), n = () => J(P, `(window.${key} || []).length`);
    await input(P, { moveX: dir.dx, moveY: dir.dz });
    await until(async () => (await steps("o.mv >= 0.9")) >= 30, 30000, "solo: 30 steps played with the stick");
    await input(P, { moveX: 0, moveY: 0 });
    await until(async () => !!(await J(P, "Math.hypot(g.p.vx || 0, g.p.vz || 0) < 0.05")), 15000, "solo: stopped");
    const fS = await n();
    await input(P, { shoot: true });
    await until(async () => (await steps("o.sh")) >= 24, 30000, "solo: 24 steps played with the shot");
    await input(P, { shoot: false });
    const fE = (await n()) + 12;
    await until(async () => (await n()) > fE + 1, 15000, "solo: 12 more steps");
    const tr = JSON.parse(await ev(P, M.soloStopJs(key))).filter((o) => o.f <= fE + 1);
    const mv = M.move(tr, false, 30), fs = M.fires(tr, fS - 1, fE), un = M.unasked(tr, false);
    const p0 = tr[0], p2 = tr[tr.length - 1], eb = Math.max(0, ...tr.map((o) => o.eb || 0));
    const s0 = tr.find((o) => o.f >= fS - 1) || p0;
    const dbg = M.fireParts(tr, fS - 1, fE);
    const sum = { steps: tr.length, dbg, shotStart: { f: s0.f, ammo: s0.ammo, max: s0.max, reload: s0.rel, dash: s0.dash }, move: mv, fires: fs.length, firstFire: fs[0] || null, unasked: un.length, enemyShotsSeen: eb,
      old: { verdict: M.oldShot(p0, p2), ammo: [p0.ammo, p2.ammo], generic: [p0.gen, p2.gen] } };
    return { tr, mv, fs, un, sum };
  }
  /* a window that met a foe or a shot (not clear) or did not start from rest is measured again, up to three times, on a fresh line */
  async function retry(fn, P, dir, tag) {
    let r = null; const tries = [];
    for (let k = 0; k < 3; k++) {
      const d = k === 0 ? dir : (await J(P, M.clearDirsJs("g.p", 3.2)))[0] || dir;
      r = await fn(P, d, tag); tries.push({ clear: r.mv.clear, rest: r.mv.rest, ok: r.mv.ok, fires: r.fs.length });
      if (r.mv.ok && r.mv.clear && r.mv.rest && r.fs.length >= 1) break;
    }
    r.sum.tries = tries; return r;
  }
  const measureDuel = (P, dir, tag) => retry(measureDuel1, P, dir, tag);
  /* a measure that could not finish (a hero lost, a window never reached) is a failed check, not the end of the run */
  const guard = async (fn) => { try { return await fn(); } catch (e) { const why = String(e && e.message || e).slice(0, 200);
    return { tr: [], mv: { ok: false, why }, fs: [], un: [], sum: { error: why } }; } };
  const measureSolo = (P, dir) => retry((Q, d) => measureSolo1(Q, d), P, dir, "solo");
  function shotChecks(tag, d, s) {
    const old = (x) => (x.sum && x.sum.old) || null;
    check("01.15", tag + ": a held shot is confirmed in the settled record (own last-shot time, Barrage counter, own shot in flight) and in solo", d.fs.length >= 1 && s.fs.length >= 1, { duel: d.sum.firstFire || d.sum.error, solo: s.sum.firstFire || s.sum.error, old: [old(d), old(s)] });
    check("01.15", tag + ": withheld input fires nothing (no own shot without the shot held), in the Duel and in solo; enemy shots never count", d.tr.length > 0 && s.tr.length > 0 && d.un.length === 0 && s.un.length === 0, { duel: d.sum.unasked, solo: s.sum.unasked, enemyShots: [d.sum.enemyShotsSeen, s.sum.enemyShotsSeen] });
    if (old(d) && old(s) && (old(d).verdict !== (d.fs.length >= 1) || old(s).verdict !== (s.fs.length >= 1))) note("T1-06: the old measure (ammo or generic projectile count) disagrees with the game's own record here", { duel: old(d), solo: old(s) });
  }
  function moveCheck(tag, d, s) {
    const ok = d.mv.ok && s.mv.ok && d.mv.rest && s.mv.rest && d.mv.clear && s.mv.clear;
    check("01.15", tag + ": over the same 30 played steps of stick from rest on a clear line, speed against the game's own speed for each hero agrees with solo within 5 %",
      ok && Math.abs(d.mv.ratio - s.mv.ratio) <= 0.05, { duel: d.mv, solo: s.mv });
  }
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
    /* controls in the Duel (Testing 1 T1-06): shot and movement are measured apart, from the game's own records (tests/rt/fire-measure.cjs).
       The host's pilot pauses; the solo browser opens first so both heroes take the same clear straight line from rest. */
    await L.plan(A, { hold: true }); await sleep(400);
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
    await still(A, "duel host"); await still(S, "solo");
    const dirA = await J(A, M.clearDirsJs("g.p", 3.2)), dirS = await J(S, M.clearDirsJs("g.p", 3.2));
    const dir1 = M.commonDir(dirA, dirS) || dirA[0];
    note("T1-06 movement line", { common: !!M.commonDir(dirA, dirS), dir: dir1, clearForHost: dirA.length, clearForSolo: dirS.length });
    /* the measured heroes are kept standing while they are measured (a Duel ends when one side is out); off again afterwards */
    await L.medic(d1.pages, [0]);
    L.aid("T1-06 controls only: while a hero is measured it is put back to full below 60% health (medic, the same step on both browsers), and the solo control's hero has health the room cannot take; both are off again before the Duel is played on");
    await ev(S, "(g.p.maxHp = g.p.hp = 9999, 1)");
    const duelM = await guard(() => measureDuel(A, dir1, "duel 1 host"));
    const soloM = await guard(() => measureSolo(S, dir1));
    await L.medicOff(d1.pages);
    note("T1-06 duel 1 host (Barrage Halls), settled record", duelM.sum);
    note("T1-06 solo control (Barrage Halls)", soloM.sum);
    note("solo Barrage Halls", { view: solo.view, rule: solo.rule, bh: solo.bh, en: solo.en.map((e) => e[1]) });
    await shot(S, "02-solo-barrage-halls");
    const fam = (w) => [...new Set(w.en.map((e) => e[1].split("_")[0]))].sort().join();
    check("01.15", "the Duel's Barrage Halls room has solo's rule, foe families, view and control mode", w0.view === solo.view && w0.bh === solo.bh && fam(w0) === fam(solo) && (w0.rule || "") === (solo.rule || "") ,
      { duel: [w0.view, w0.bh, fam(w0), w0.rule], solo: [solo.view, solo.bh, fam(solo), solo.rule] });
    shotChecks("duel 1 host", duelM, soloM);
    moveCheck("duel 1 host", duelM, soloM);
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
    /* Testing 1 T1-06: the guest takes Barrage Halls so the reversed seat is measured too; seed 2046 offers Crawl and Barrage Halls at the
       opening (seed 2044, used before, offers Crawl only, so its guest's Mothlight route fell back to Crawl) */
    const d2 = await duel("B", null, null, ["crawl", "bullet"], { lag: true, seed: 2046 });
    const [B2, A2] = d2.pages;
    const o2 = await Promise.all(d2.pages.map((P) => J(P, "({ me: RS.me, wid: RS.wid, ws: MW.ws.length, m: RS.mw.m })")));
    check("01.14", "duel 2 with roles reversed: the second browser hosts the room and plays seat 1; the first joins as seat 2", o2[0].me === 0 && o2[1].me === 1 && o2.every((x) => x.m === "duel" && x.ws === 2), o2);
    /* T1-06 reversed seat: the guest (seat 2) in its own Barrage Halls, measured the same way, under lab lag, against the same solo control */
    const inBh = await until(async () => { const q = await J(A2, "({ a: g.area || null, sc: g.scene, ui: g.ui, c: g.countT || 0, tr: g.trans || 0, w: !!g.wgOffer })"); return q.sc === "area" && q.a === "bullet" && !q.ui && !(q.c > 0) && q.tr <= 0 && !q.w; }, 240000, "duel 2 guest in Barrage Halls").then(() => true, () => false);
    if (inBh) {
      await sleep(1500);
      await still(A2, "duel 2 guest");
      const dirG = await J(A2, M.clearDirsJs("g.p", 3.2));
      if (dirG.length) {
        await L.medic(d2.pages, [1]);
        const guestM = await guard(() => measureDuel(A2, M.commonDir(dirG, dirS) || dirG[0], "duel 2 guest"));
        await L.medicOff(d2.pages);
        note("T1-06 duel 2 guest (seat 2, Barrage Halls, lab lag), settled record", guestM.sum);
        shotChecks("duel 2 guest (roles reversed, lab lag)", guestM, soloM);
        moveCheck("duel 2 guest (roles reversed, lab lag)", guestM, soloM);
      } else check("01.15", "duel 2 guest: a clear straight line for the movement measure", false, null);
      await L.pilot(A2, { pick: 1, route: "bullet", buy: -1, rewards: ["level", "bless", "heart", "gold"] });
    } else check("01.15", "duel 2 guest reached Barrage Halls for the reversed-seat measure", false, await L.pst(A2));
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
