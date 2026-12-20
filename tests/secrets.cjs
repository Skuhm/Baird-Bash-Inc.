/* Task 15 check (BBI-Planning-3-Handoff.md 15): secrets, shortcuts and the Crossroads inside the game, in jsdom, no browser.
   Real map runs with the secret overlay: each puzzle is solved in the world the way a player would (stand, step, break, walk over),
   and each route form is taken: the dark lamp's Hidden Connection, the glint's Hidden Node (Lost & Found, Task 11's counter), the
   vent's Secret Detour, the service lift's Assignment shortcut (with its gate) and the dials' Hidden Replacement. Also: discovery kept
   after a defeat, the same solution on a changed seed with no clue seen, Proficiency opening on arrival, the memo, a rescue, the
   Crossroads variants (mundane, switch, fallback, evolution, exits untouched) and an old save without a discovery profile.
   Fights are won by the test; rendering is stubbed. Run: NODE_PATH=<folder with jsdom and three@0.128.0> node tests/secrets.cjs [index.html] */
"use strict";
const fs = require("fs"),
  path = require("path");
const { makePage, sleep } = require("./net-lab.cjs");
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

(async () => {
  const p = await makePage(file, "secrets", { html });
  const ev = (c) => p.ev(c);
  const J = (c) => JSON.parse(ev("JSON.stringify((() => {" + c + "})())"));
  const fails = [];
  const check = (name, ok, info) => {
    console.log((ok ? "PASS " : "FAIL ") + name + (info !== undefined ? " " + JSON.stringify(info) : ""));
    if (!ok) fails.push(name);
  };
  await sleep(300);
  ev(HELP);
  ev(`META.disc = CampaignSecrets.blank(); saveMeta(); 'ok'`);

  /* 1. a map run carries the overlay; it validates; ordinary counts unchanged; classic runs carry nothing */
  const base = J(`const cm = ST.newMapRun(4), sx = cm.map.sx, v = CampaignSecrets.validate(cm.map, sx), v0 = CampaignMap.validate(cm.map);
    return { has: !!sx, ok: v.ok, err: v.errors, ord: v.paths && v.paths.ordinary, base: Number(v0.paths), secret: v.paths && v.paths.secret, puzzles: Object.keys(sx.puzzles),
      sec: g.route.stops.filter(s => s.sec).map(s => s.t), check: routeCheck({ stops: g.route.stops, first: g.route.first }), open: cm.run.sx.open };`);
  check("a map run carries the secret overlay; it validates; the ordinary paths are unchanged; nothing is open on arrival",
    base.has && base.ok && base.ord === base.base && base.secret > 0 && base.check === "" && base.open.length === 0 && base.sec.includes("lostfound"), base);
  const classic = J(`localStorage.setItem('bbi_route', 'classic'); startGame(1); ST.settleUi(); return { route: g.route, stage: g.stage, doors: g.doors.length, side: !!g.secDoor };`);
  check("the crossroads run is unchanged: no map, no secrets, the same doors", classic.route === null && classic.stage === "cross" && classic.doors >= 1 && !classic.side, classic);

  /* 2. the dark lamp (observation, accessible) -> Hidden Connection, then the run goes on to the end */
  let lamp = null;
  for (let t = 0; t < 12 && !lamp; t++) {
    const r = J(`const cm = ST.newMapRun(2), q = cm.map.sx.puzzles.link; if (!q) return { skip: 1 };
      const e = cm.map.sx.edges.find(x => x.sid === 'link');
      if (!ST.goTo(q.host)) return { err: 'could not reach the host', host: q.host };
      const L = HUB_LAMPS[q.lamp], dark = !L.glow.visible, door0 = !!g.secDoor, gates0 = g.doors.length;
      ST.at(L.x + 0.3, L.z, Math.ceil(0.5 / STEP)); const early = secOpen('link');
      ST.drive(Math.ceil(0.8 / STEP));
      const open = secOpen('link'), d = g.secDoor, lit = L.glow.visible, disc = CampaignSecrets.stage(META.disc, 'link');
      if (!d) return { err: 'no side door', open };
      const target = g.route.stops[d.stop].id, ordinary = cm.map.nodes[q.host].next.indexOf(target) >= 0;
      ST.off(); ST.at(d.x, d.z, 3); ST.settle();
      const run = ST.cm().run;
      const took = run.done.indexOf(q.host) >= 0 && (run.cur === target || run.at === target);
      const mode = ST.finish(), end = ST.cm().run, t2 = CampaignSecrets.tally(ST.cm().map, end);
      return { dark, door0, early, open, lit, disc, target: target === e.to, ordinary, took, gates0, mode, cleared: t2.cleared, stretches: cm.map.bracket.stretches, ok: CampaignMap.validate(ST.cm().map).ok };`);
    if (r.skip) continue;
    lamp = r;
  }
  check("dark lamp: one lamp is out at its host; standing under it for a second relights it and opens a side door (Hidden Connection)",
    lamp && lamp.dark && !lamp.door0 && !lamp.early && lamp.open && lamp.lit && lamp.target && !lamp.ordinary && lamp.disc === "discovery" && lamp.gates0 <= 3, lamp);
  check("dark lamp: the side door leads to a stop the host never links to; the run still meets every Assignment and wins",
    lamp && lamp.took && lamp.mode === "win" && lamp.cleared === lamp.stretches && lamp.ok, lamp);

  /* 3. the glint (observation) -> Hidden Node: Lost & Found, opened through Task 11's pass */
  let lost = null;
  for (let t = 0; t < 12 && !lost; t++) {
    const r = J(`const cm = ST.newMapRun(3), q = cm.map.sx.puzzles.lost; if (!q) return { skip: 1 };
      if (!ST.goTo(q.host)) return { err: 'host' };
      if (!ST.toRoom(q.room)) return { skip: 1, why: 'room', room: q.room };
      const G = g.secGlint; if (!G) return { skip: 1, why: 'no glint (no free floor)' };
      ST.at(G.x, G.z, 3);
      const open = secOpen('lost');
      const doors = ST.endStop() || [], d = doors.find(x => x.sec === 'lost');
      if (!d) return { err: 'no Lost & Found door', open, n: doors.length };
      const n = doors.length, ordinary = doors.filter(x => !x.sec).length;
      takeDoor(d); ST.settle();
      const stage = g.stage, pass = lfCan(svcVisit());
      for (const q of g.ps) { q.x = STALL.x; q.z = STALL.z; } update(STEP); update(STEP);   /* the mat, without closing screens */
      const ui = g.ui, tab = g.lf && g.lf.key; lostFoundLeave();
      const gates = g.doors.filter(x => x.kind === 'stop').map(x => g.route.stops[x.stop].id), want = cm.map.sx.nodes['x.lost'].next;
      const svc0 = CampaignMap.services(ST.cm().map, ST.cm().run).hidden.lostfound;
      ST.off(); const mode = ST.finish(), svc = CampaignMap.services(ST.cm().map, ST.cm().run).hidden.lostfound;
      return { open, n, ordinary, stage, pass, ui, key: tab, gates: gates.join() === want.join(), svc0, svc, mode, ok: CampaignMap.resume(CampaignMap.save(ST.cm().map, ST.cm().run)).run.end };`);
    if (r.skip) continue;
    lost = r;
  }
  check("glint: walking over it reveals Lost & Found as one more door at the Assignment's end (Hidden Node; every ordinary door stays)",
    lost && lost.open && lost.n === lost.ordinary + 1 && lost.ordinary >= 1, lost);
  check("Lost & Found: the hidden stop is Task 11's counter with a pass for this visit; its gates lead on; generated, revealed and visited counted apart; the run wins and resumes",
    lost && lost.stage === "lostfound" && lost.pass && lost.ui === "lf" && lost.gates && lost.svc0.generated === 1 && lost.svc0.revealed === 1 && lost.svc0.visited === 0 && lost.svc.visited === 1 && lost.mode === "win" && lost.ok === "win", lost);

  /* 4. the vent (interaction) -> Secret Detour: one bonus Room, then back to the host's own choices */
  let vent = null;
  for (let t = 0; t < 12 && !vent; t++) {
    const r = J(`const cm = ST.newMapRun(1), q = cm.map.sx.puzzles.vent; if (!q) return { skip: 1 };
      if (!ST.goTo(q.host)) return { err: 'host' };
      if (!ST.toRoom(q.room)) return { skip: 1, why: 'room' };
      const pr = g.props.find(x => x.onBreak && x.w === 0.42 && !x.data && !x.dead); /* not a Barrage Halls table: those carry data */ if (!pr) return { skip: 1, why: 'no vent (no free floor)' };
      hitProp(pr, 9999);
      const open = secOpen('vent');
      const doors = ST.endStop() || [], d = doors.find(x => x.sec === 'vent');
      if (!d) return { err: 'no detour door', open };
      takeDoor(d); ST.settle();
      const S = curStop(), one = S.t === 'detour' && S.n === 1 && ST.inRoom();
      ST.winRoom(); ST.waitOut();
      const back = (g.rdoors || []).filter(x => x.kind === 'stop').map(x => g.route.stops[x.stop].id), want = cm.map.nodes[q.host].next;
      const mode = ST.finish(), t2 = CampaignSecrets.tally(ST.cm().map, ST.cm().run);
      return { open, one, back: back.join() === want.join(), backIds: back, want, mode, cleared: t2.cleared, detours: t2.detours, stretches: cm.map.bracket.stretches };`);
    if (r.skip) continue;
    vent = r;
  }
  check("vent: breaking the cover reveals a Secret Detour; it is one bonus Room and returns to the host's own choices",
    vent && vent.open && vent.one && vent.back, vent);
  check("vent: the detour gives no Assignment credit; every Assignment is still met and the run wins",
    vent && vent.mode === "win" && vent.cleared === vent.stretches && vent.detours === 1, vent);

  /* 5. the service lift (execution) -> Assignment shortcut. At zero victories its explicit gate keeps it shut */
  const gate = J(`for (let t = 0; t < 12; t++) {
      const cm = ST.newMapRun(0), q = cm.map.sx.puzzles.lift; if (!q) continue;
      if (!ST.goTo(q.host)) return { err: 'host' };
      for (const u of q.pads) { ST.at(u[0] * (W - 1.4), u[1] * (D - 1.4), 3); ST.off(); }
      return { open: secOpen('lift'), banner: $('banner').textContent, door: !!g.secDoor };
    } return { skip: 1 };`);
  check("lift: at zero victories the gate holds, whoever knows the buttons (out of order)", gate && !gate.open && !gate.door && /OUT OF ORDER|LOCKED/.test(gate.banner), gate);
  let lift = null;
  for (let t = 0; t < 12 && !lift; t++) {
    const r = J(`const cm = ST.newMapRun(2), q = cm.map.sx.puzzles.lift; if (!q) return { skip: 1 };
      const e = cm.map.sx.edges.find(x => x.sid === 'lift');
      if (!ST.goTo(q.host)) return { err: 'host' };
      const gold0 = g.gold, P = q.pads.map(u => [u[0] * (W - 1.4), u[1] * (D - 1.4)]);
      ST.at(P[1][0], P[1][1], 2); ST.off();   /* wrong button first: nothing */
      const wrong = secOpen('lift');
      for (const u of P) { ST.at(u[0], u[1], 2); ST.off(); }
      const open = secOpen('lift'), d = g.secDoor, mast = CampaignSecrets.stage(META.disc, 'lift'), mastN = (META.disc.mast.lift || {}).n | 0;
      if (!d) return { err: 'no lift door', open };
      const skipId = e.skip[0], target = g.route.stops[d.stop].id, skipIdx = g.route.stops.findIndex(s => s.id === skipId);
      const ev0 = (g.wkEv || []).length;
      ST.at(d.x, d.z, 3); ST.settle();
      /* Audit 2 15.19-15.21: the shortcut itself dispatches nothing but the skipped Assignment's own skip record (recovery round: alone it now
         settles as an event, as it always did in a shared run; a skip grants nothing) */
      const transit = (g.wkEv || []).slice(ev0).filter(x => !(x.t === 'sd' && x.op && x.op.k === 'mile' && x.op.skipped === true)).map(x => x.t);
      const run = ST.cm().run, skipped = run.sx.skipped.slice(), line = routeLine();
      const mode = ST.finish(), end = ST.cm().run, t2 = CampaignSecrets.tally(ST.cm().map, end);
      const wgSkip = (g.wgSeen || []).concat((g.wgLog || []).map(x => x && (x.k || x.v || ''))).some(k => String(k).slice(-(':r' + skipIdx).length) === ':r' + skipIdx);
      const logSkip = (g.route.log || []).filter(x => x.i === skipIdx).length;
      const fights = end.done.filter(id => cm.map.nodes[id] && ['mini', 'main', 'chairman'].indexOf(cm.map.nodes[id].kind) >= 0).length;
      const paidSkipped = end.done.indexOf(skipId) >= 0 || (g.route.log || []).some(x => g.route.stops[x.i].id === skipId);
      return { wrong, open, mast, mastN, target: target === e.to, skipped: skipped.join() === skipId, line, mode, cleared: t2.cleared, skippedN: t2.skipped, stretches: cm.map.bracket.stretches,
        fights, want: cm.map.bracket.fights, paidSkipped, gold: g.gold - gold0, tally: META.disc.tally, transit, wgSkip, logSkip };`);
    if (r.skip) continue;
    lift = r;
  }
  check("lift: a wrong button does nothing; 1, 2, 3 within the time opens the shortcut door (one victory passes the gate)",
    lift && !lift.wrong && lift.open && lift.target, lift);
  check("lift: the shortcut skips one Assignment: never entered or paid, counted as skipped, cleared plus skipped is the bracket, every fight met",
    lift && lift.skipped && /skipped/.test(lift.line) && lift.mode === "win" && lift.skippedN === 1 && lift.cleared + 1 === lift.stretches && lift.fights === lift.want && !lift.paidSkipped, lift);
  check("lift: the shortcut dispatches no payout, record or milestone event on the way, the skipped Assignment never gets a Wager offer, and the route log never settles it",
    lift && lift.transit.length === 0 && !lift.wgSkip && lift.logSkip === 0, lift && { transit: lift.transit, wgSkip: lift.wgSkip, logSkip: lift.logSkip });
  check("lift: a fast solve is recorded for execution Mastery (provisional 3 s, it counts once proficient) and the run's skipped and cleared Assignments join the profile apart",
    lift && lift.mastN >= 1 && lift.mast === "discovery" && (lift.tally.skipped.assignment | 0) >= 1 && (lift.tally.cleared.assignment | 0) >= 1, lift && { mast: lift.mast, tally: lift.tally });

  /* 6. the dials (multi-run clue, obscure) -> Hidden Replacement, solved by a fresh profile that knows the code */
  ev(`META.disc = CampaignSecrets.blank(); saveMeta(); 'ok'`);
  let dials = null;
  for (let t = 0; t < 8 && !dials; t++) {
    const r = J(`const cm = ST.newMapRun(1), q = cm.map.sx.puzzles.dials; if (!q) return { skip: 1 };
      const rp = cm.map.sx.replace[0], i = g.route.stops.findIndex(s => s.id === rp.node), z0 = g.route.stops[i].z;
      const code = CampaignSecrets.PUZZLES.dials.code;
      for (let k = 0; k < 3; k++) for (let n = 0; n < code[k]; n++) { ST.at(SEC_DIALS[k][0], SEC_DIALS[k][1], 2); ST.off(); }
      const open = secOpen('dials'), z1 = g.route.stops[i].z, door = stopDoor(i).rule;
      if (!ST.goTo(rp.node)) return { err: 'target', open };
      if (g.stage === 'clock') { otGo(g.route.at, false); ST.settle(); }   /* Task 14's time clock can stand before an Overtime Node: take the ordinary shift */
      const entered = g.area || 'crawl';
      const mode = ST.finish(), t2 = CampaignSecrets.tally(ST.cm().map, ST.cm().run);
      return { open, z0, z1, want: rp.zone, from: rp.from, door, entered, mode, cleared: t2.cleared, stretches: cm.map.bracket.stretches, mapZone: cm.map.nodes[rp.node].zone, ok: CampaignMap.validate(ST.cm().map).ok };`);
    if (r.skip) continue;
    dials = r;
  }
  check("dials: a fresh profile that knows the code sets the three dials and reroutes a later Assignment (Hidden Replacement)",
    dials && dials.open && dials.z0 === dials.from && dials.z1 === dials.want && /rerouted/.test(dials.door), dials);
  check("dials: the rerouted Assignment plays the new zone with the same Rooms and credit; the map itself is untouched; the run wins",
    dials && dials.entered === dials.want && dials.mode === "win" && dials.cleared === dials.stretches && dials.mapZone === dials.from && dials.ok, dials);

  /* 7. discovery kept after a defeat; the same solution on a changed seed with no clue read; the hint on later maps */
  const kept = J(`META.disc = CampaignSecrets.blank(); saveMeta();
    for (let t = 0; t < 12; t++) {
      const cm = ST.newMapRun(1), q = cm.map.sx.puzzles.link; if (!q) continue;
      if (!ST.goTo(q.host)) return { err: 'host' };
      const L = HUB_LAMPS[q.lamp]; ST.at(L.x + 0.3, L.z, Math.ceil(1.2 / STEP));
      const open = secOpen('link');
      g.p.hp = 0; g.p.dead = true; g.deadT = 0; ST.drive(3); for (let i = 0; i < 5 && g.mode === 'play'; i++) endRun(false);
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
      return { open, mode: g.mode, found: !!META.disc.found.link, savedFound: !!(saved.disc && saved.disc.found && saved.disc.found.link), env: META.disc.env };
    } return { skip: 1 };`);
  check("discovery is kept after the run is lost (saved the moment the lamp came on)", kept && kept.open && kept.mode === "lose" && kept.found && kept.savedFound && kept.env.lamp >= 1, kept);
  const again = J(`for (let t = 0; t < 12; t++) {
      const cm = ST.newMapRun(1), q = cm.map.sx.puzzles.link; if (!q) continue;
      const hint = mapInfo(q.host);
      if (!ST.goTo(q.host)) return { err: 'host' };
      const L = HUB_LAMPS[q.lamp]; ST.at(L.x + 0.3, L.z, Math.ceil(1.2 / STEP));
      return { seed: cm.map.seed, lamp: q.lamp, open: secOpen('link'), hint, n: META.disc.found.link.n };
    } return { skip: 1 };`);
  check("a changed seed: the lamp is elsewhere, the same solution works at once; the map notes where a known secret is",
    again && again.open && /secret you found before/.test(again.hint) && again.n >= 2, again);

  /* 8. Proficiency: the lift solved on three separate runs opens on arrival from then on (past its gate only) */
  const pro = J(`META.disc = CampaignSecrets.blank(); saveMeta(); let solved = 0;
    for (let t = 0; t < 20 && solved < 3; t++) {
      const cm = ST.newMapRun(2), q = cm.map.sx.puzzles.lift; if (!q) continue;
      if (cm.run.sx.open.length) return { err: 'opened before Proficiency', open: cm.run.sx.open };
      if (!ST.goTo(q.host)) continue;
      for (const u of q.pads) { ST.at(u[0] * (W - 1.4), u[1] * (D - 1.4), 2); ST.off(); }
      if (secOpen('lift')) solved++;
    }
    const st = CampaignSecrets.stage(META.disc, 'lift');
    let opened = null, door = null, locked = null;
    for (let t = 0; t < 12; t++) { const cm = ST.newMapRun(2); if (!cm.map.sx.puzzles.lift) continue; opened = cm.run.sx.open.slice(); if (ST.goTo(cm.map.sx.puzzles.lift.host)) door = !!g.secDoor; break; }
    for (let t = 0; t < 12; t++) { const cm = ST.newMapRun(0); if (!cm.map.sx.puzzles.lift) continue; locked = cm.run.sx.open.slice(); break; }
    return { solved, st, opened, door, locked, runs: (META.disc.runs.lift || []).length };`);
  check("Proficiency: three separate runs teach the lift; the next run opens it on arrival with its door waiting; never past the gate",
    pro && pro.solved === 3 && (pro.st === "proficiency" || pro.st === "mastery") && pro.opened && pro.opened.includes("lift") && pro.door && pro.locked && !pro.locked.includes("lift"), pro);

  /* 9. the memo: one per run, after the first Director beaten */
  const memo = J(`META.disc = CampaignSecrets.blank(); saveMeta();
    const cm = ST.newMapRun(0), first = cm.map.fightRows.find(r => cm.map.nodes[r[0]].kind === 'main');
    if (!ST.goTo(first[0])) return { err: 'director' };
    ST.winRoom(); ST.drive(Math.ceil(4 / STEP));
    const n1 = META.disc.memo.slice(), q = g.memoQ;
    g.bossWon.push('zz'); ST.drive(5);
    return { n1, n2: META.disc.memo.length, q, records: CampaignSecrets.variants(META.disc).find(v => v.id === 'records').unlocked };`);
  check("memo: beating the run's first Director keeps one dial of the code; only one per run; Records unlocks", memo && memo.n1.length === 1 && memo.n2 === 1 && memo.records, memo);

  /* 10. a rescue in an Assignment's Room: win it, walk to them; HR keeps them */
  let res = null;
  for (let t = 0; t < 16 && !res; t++) {
    const r = J(`META.disc = CampaignSecrets.blank(); saveMeta();
      const cm = ST.newMapRun(1), H = CampaignSecrets.hash;
      const S = g.route.stops.find(s => s.t === 'stretch' && s.z !== 'plunge' && s.z !== 'drum' && H('r:' + s.id + ':' + (s.seed >>> 0) + ':p') % 100 < SEC.rescueP);
      if (!S) return { skip: 1 };
      const k = H('r:' + S.id + ':' + (S.seed >>> 0)) % S.n;
      if (!ST.goTo(S.id)) return { err: 'stop' };
      if (!ST.toRoom(k)) return { skip: 1, why: 'room' };
      const R0 = g.secRes; if (!R0) return { skip: 1, why: 'no spot' };
      ST.at(R0.x, R0.z, 2); const early = META.disc.rescued.length;   /* not before the Room is won */
      ST.winRoom(); ST.at(R0.x, R0.z, 3);
      return { early, after: META.disc.rescued.length, who: META.disc.rescued[0], hr: CampaignSecrets.variants(META.disc).find(v => v.id === 'hr').unlocked };`);
    if (r.skip) continue;
    res = r;
  }
  check("rescue: a stuck employee waits until the Room is won, then is rescued by walking over; HR unlocks", res && res.early === 0 && res.after === 1 && res.who && res.hr, res);

  /* 11. the Crossroads: mundane by default; variants after unlocks; the switch; mundane fallback; evolution; exits untouched; saved */
  const cross = J(`META.disc = CampaignSecrets.blank(); saveMeta();
    localStorage.setItem('bbi_route', 'classic'); startGame(1); ST.settleUi();   /* the crossroads campaign (Route: Classic; the solo default is the map since Audit 2 P0) */
    const plain = { kids: secHG.children.length, doors: g.doors.map(d => d.kind + (d.area || '')).join(), signs: g.signs.length };
    let d = CampaignSecrets.blank();
    d = CampaignSecrets.rescue(d, { z: 'crucible', vi: 2, sp: 'yokai', job: 'firefighting', run: 'a' });
    d = CampaignSecrets.rescue(d, { z: 'swarm', vi: 4, sp: 'employee', run: 'b' });
    d = CampaignSecrets.envDone(d, 'lamp'); d = CampaignSecrets.addMemo(d, 0); d.cross.pick = 'hr';
    META.disc = d; saveMeta();
    startGame(1); ST.settleUi();
    const hr = { npcs: secHG.children.filter(m => m.userData && m.userData.vc).length, doors: JSON.stringify(g.doors), pick: CampaignSecrets.crossPick(META.disc), gates: gates.filter(x => x.open).length };
    const picks = [];
    for (let i = 0; i < 4; i++) { ST.at(SEC_SWITCH[0], SEC_SWITCH[1], 2); ST.off(); picks.push(CampaignSecrets.crossPick(META.disc)); }
    hr.same = JSON.stringify(g.doors) === hr.doors && gates.filter(x => x.open).length === hr.gates && g.stage === 'cross';
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY)).disc.cross.pick;
    META.disc = CampaignSecrets.rescue(META.disc, { z: 'vault', vi: 1, run: 'c' }); META.disc.cross.pick = 'hr'; saveMeta();
    startGame(1); ST.settleUi();
    const hr2 = secHG.children.filter(m => m.userData && m.userData.vc).length;
    const stage0 = g.stage, gd = g.doors[0], gx = gd.x;
    ST.at(gx, -D - 0.8, 4); ST.settle();
    const left = g.stage !== stage0 || g.scene !== 'hub';
    /* a map run's opening hub is the Crossroads too, with the same exits */
    const cm = ST.newMapRun(0), mapHub = { scene: g.scene, gates: g.doors.length, kids: secHG.children.length > 0 };
    META.disc = CampaignSecrets.clean(Object.assign({}, META.disc, { rescued: [], cross: { pick: 'hr' } })); saveMeta();
    const fallback = CampaignSecrets.crossPick(META.disc);
    return { plain, hr, picks, saved, hr2, left, mapHub, fallback };`);
  check("Crossroads: a new profile sees the mundane gateway, no switch and no extra dressing", cross && cross.plain.kids === 0, cross && cross.plain);
  check("Crossroads: unlocked variants show (HR with each rescued employee), the switch cycles through them and the mundane one, the pick is saved",
    cross && cross.hr.pick === "hr" && cross.hr.npcs === 2 && new Set(cross.picks).size === 4 && cross.picks.includes("mundane") && cross.saved === cross.picks[3], cross && { hr: cross.hr, picks: cross.picks, saved: cross.saved });
  check("Crossroads: HR grows across runs; the gates are the same and you can leave at once; a map run's opening hub dresses the same way",
    cross && cross.hr2 === 3 && cross.hr.same && cross.left && cross.mapHub.scene === "hub" && cross.mapHub.gates === 3 && cross.mapHub.kids, cross && { hr2: cross.hr2, left: cross.left, mapHub: cross.mapHub });
  check("Crossroads: a variant that is no longer unlocked falls back to the mundane one", cross && cross.fallback === "mundane", cross && cross.fallback);

  /* 12. an old save without a discovery profile; a co-op twin builds the same overlay */
  const old = J(`const d = JSON.parse(localStorage.getItem(SAVE_KEY)); delete d.disc; d.total = META.total; d.wk.rev = (META.wk.rev | 0) + 5;
    const before = JSON.stringify(CampaignSecrets.clean(META.disc)), merged = mergeSave(d), kept = JSON.stringify(META.disc) === before && before !== JSON.stringify(CampaignSecrets.blank());
    META.disc = CampaignSecrets.blank(); d.wk.rev += 1; mergeSave(d);
    const a = CampaignMap.forGame({ runId: 'twin', wins: 3, secrets: m => secPlan(m, ['lift']) }), b = CampaignMap.forGame({ runId: 'twin', wins: 3, secrets: m => secPlan(m, ['lift']) });
    return { merged, kept, blank: JSON.stringify(META.disc) === JSON.stringify(CampaignSecrets.blank()), twin: a.cm.map.sx.sig === b.cm.map.sx.sig && JSON.stringify(a.cm.run.sx) === JSON.stringify(b.cm.run.sx), open: a.cm.run.sx.open };`);
  check("an old save without discoveries keeps this profile (Audit 2 P0) and loads blank on a blank one; two twins build the same overlay and open the same learned secrets",
    old.merged && old.kept && old.blank && old.twin && old.open.includes("lift"), old);

  check("no page errors", p.errors.length === 0, p.errors.slice(0, 5));
  console.log(fails.length ? "\n" + fails.length + " failed: " + fails.join(" | ") : "\nall passed");
  await p.close();
  process.exit(fails.length ? 1 : 0);
})();
