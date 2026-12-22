// Online Possession inside the real campaign dungeon (MULTIPLAYER.md, "Required modes": Possession), with three game clients
// joined by room code. Each client is the whole game page (index.html in jsdom: the real campaign code, no 3D drawing), and the
// clients talk through the test network in tests/net-lab.cjs (60 ms each way, jitter, 2% loss).
// 1. The host picks Possession; everyone sees the rules and the goal. The match starts at the normal campaign opening with P1
//    as the hero and the other two as spirits: one hero body, no practice room and no old wave battle.
// 2. The hero walks into a real room. Each spirit takes over a live foe there (the same foe on every client), moves it and
//    strikes with it.
// 3. A spirit's killing blow on the hero hands that player the hero role in the same room: the body keeps its spot, the build,
//    wallet and health become the new hero's own, the old hero's build waits at their seat, the room and its foes carry on.
// 4. A fall to the dungeon with no spirit damage passes the role to the next seat in turn.
// 5. A player who leaves is out of the pool; when the hero leaves, the role passes on.
// 6. The dungeon goal: the hero when the chosen zone boss falls wins; every client shows the same winner and gets back to the
//    lobby. A second match (two players, the other side hosting) uses the hero-time goal.
// Test aids, the same on every client at the same step (see `script`): lowering the hero's health so one strike decides it,
// and marking zones as cleared, where the real path would take an hour of play.
// Usage: NODE_PATH=<node_modules with jsdom, three@0.128> node tests/possession.cjs
"use strict";
const { useProfile } = require("./net-lab.cjs");
const path = require("path");
const file = process.env.BUILD || path.join(__dirname, "..", "index.html");
const SEED = 1022;
const { NAV, setLink, sleep, until, lobbyBtns, lobbyBtn, rs, J, hud, log, pilot, at, host, join } = require("./mw-lab.cjs");

const lobbyText = (P) => P.ev("document.getElementById('lobbyBody').textContent");
async function pickMatch(A, re) {
  for (let i = 0; i < 8 && !re.test(lobbyText(A)); i++) A.ev("document.getElementById('mwPickBtn').click()");
  return re.test(lobbyText(A));
}
async function script(pages, body, tag) {
  const now = Math.max(...pages.map((P) => rs(P, "RS.f")));
  const F = Math.ceil((now + 60) / 4) * 4;
  for (const P of pages) P.ev(`(() => { const A = window.__RB.atF = window.__RB.atF || {}, prev = A[${F}]; A[${F}] = () => { if (prev) prev(); ${body} }; })()`);
  try { await until(() => pages.every((P) => rs(P, "RS.fin") || rs(P, "Math.min(RS.f, MW.ok)") > F + 4), 40000, tag + " settle"); }
  catch (e) { console.log("STATE", F, JSON.stringify(pages.map((P) => J(P, "({ f: RS.f, ok: RS.T.mw.ok, lo: RS.T.mw.lo, fin: RS.fin, err: RS.err, stall: RS.stallAt, known: RS.known, dropF: RS.dropF, n: RS.n })")))); throw e; }
  return F;
}
const PZ = (P) => J(P, "g.pz ? { hero: g.pz.hero, out: g.pz.out.slice(), ht: g.pz.ht.map(Math.floor), lives: g.pz.lives, last: g.pz.last, sp: g.pz.sp.map(s => s.e ? [s.e.id, s.e.type] : null), won: g.pz.won } : null");
const REC = `({ hero: g.pz.hero, pseat: g.p.seat, lives: g.pz.lives, last: g.pz.last, out: g.pz.out.slice(), dmg: g.pz.dmg.map(x => Math.round(x)),
  scene: g.scene, area: g.area || null, roomN: g.roomN, step: g.step, ps: g.ps.length, gold: g.gold, insp: g.insp, ui: g.ui, pk: g.pickKind || null,
  hp: Math.round(g.p.hp), max: g.p.maxHp, x: Math.round(g.p.x * 100) / 100, z: Math.round(g.p.z * 100) / 100,
  taken: g.pz.sp.map(s => s.e && !s.e.dead ? [s.e.id, s.e.type, s.e.pz] : null),
  en: g.enemies.filter(e => !e.dead).map(e => [e.id, e.type, Math.round(e.hp), e.pz >= 0 ? e.pz : -1]).slice(0, 10),
  seats: g.pz.b.map(b => b ? { insp: b.B.insp, gold: b.gold, hp: Math.round(b.st.hp) } : null) })`;

/* a spirit's pilot: drive the taken foe at the hero and strike when close; the hero's pilot is mw-lab's campaign pilot */
function spirit(P) {
  let on = true; const st = { ticks: 0, took: 0, strikes: 0 };
  const I = () => P.w.__T.input;
  try { P.ev(NAV); } catch (e) { /* page not ready */ }
  const loop = async () => {
    while (on) {
      let s = null;
      try { s = J(P, "(() => { const z = g.pz; if (!RS.on || !z || RS.fin) return null; const me = RS.me; if (me === z.hero || z.out[me]) return { hero: true }; const e = z.sp[me] && z.sp[me].e; const h = g.p; return { e: e && !e.dead ? [e.x, e.z] : null, h: [h.x, h.z], ui: g.ui }; })()"); } catch (e) { s = null; }
      st.ticks++;
      if (!s || s.hero) { await sleep(80); continue; }
      if (!s.e) { Object.assign(I(), { moveX: 0, moveY: 0, attack: false, shoot: false }); await sleep(80); continue; }
      st.took++;
      const d0 = Math.hypot(s.h[0] - s.e[0], s.h[1] - s.e[1]);
      let tx = s.h[0], tz = s.h[1];
      if (d0 > 1.2) { let n = null; try { n = J(P, "window.__nav ? window.__nav(" + [s.e[0], s.e[1], tx, tz].join(",") + ") : null"); } catch (e) { n = null; } if (n) { tx = n[0]; tz = n[1]; } }
      const dx = tx - s.e[0], dz = tz - s.e[1], d = Math.hypot(dx, dz) || 1;
      const close = d0 < 1.6;
      Object.assign(I(), { moveX: close ? 0 : dx / d, moveY: close ? 0 : dz / d, attack: close && st.ticks % 4 < 2, shoot: !close && d0 < 7 && st.ticks % 9 === 0 });
      if (close) st.strikes++;
      await sleep(80);
    }
    Object.assign(I(), { moveX: 0, moveY: 0, attack: false, shoot: false });
  };
  const run = loop();
  return { st, async end() { on = false; await run; } };
}

(async () => {
  const out = { checks: [], errors: [], notes: [] };
  const check = (name, ok, info) => { out.checks.push({ name, ok: !!ok, info }); console.log((ok ? "ok   " : "FAIL ") + name + (ok ? "" : "  " + JSON.stringify(info === undefined ? "" : info).slice(0, 600))); };
  /* Testing 1 Round 5: the profile goes on the peer labels this test plays with (setLink(profile) with one argument set nothing) */
  const NETP = useProfile(["P1", "P2", "P3", "P2b", "P1b"], { lat: 60, jitter: 12, loss: 0.02 }, "normal");
  let pages = [];
  const pilots = [];
  try {
    /* ---------- 1. lobby and start ---------- */
    const A = await host(file, "P1");
    pages.push(A);
    const code = A.ev("window.__NET.S.code");
    check("the room host can pick Possession", await pickMatch(A, /Match: Possession/));
    check("the host sees Possession's rules and goal before the start", /killing blow on the hero/.test(lobbyText(A)) && /boss 2 is beaten/.test(lobbyText(A)) && /most time as the hero wins/.test(lobbyText(A)) && /PvP awards no shards/.test(lobbyText(A)), lobbyText(A).slice(0, 400));
    check("Possession has goal settings and no invasion toggle", lobbyBtns(A).some((b) => /Goal: zone bosses/.test(b.textContent)) && !lobbyBtns(A).some((b) => /Invasions:/.test(b.textContent)));
    lobbyBtn(A, /^Start/);
    check("Possession will not start alone", /at least 2 players/.test(lobbyText(A)) && !rs(A, "RS.on"));
    for (const L of ["P2", "P3"]) { pages.push(await join(file, L, code)); }
    await until(() => A.ev("window.__NET.S.gs.filter(Boolean).length") === 2, 30000, "host sees both");
    await until(() => pages.slice(1).every((P) => /Your host picked a PvP match/.test(lobbyText(P))), 15000, "guests see the match");
    check("the friends see the Possession rules", pages.slice(1).every((P) => /killing blow on the hero/.test(lobbyText(P))));
    A.ev("window.__RB.seed = " + SEED);
    lobbyBtn(A, /^Start/);
    await until(() => pages.every((P) => rs(P, "RS.on && !!RS.mw && RS.n === 3")), 30000, "match on");
    await sleep(800);
    const o = pages.map((P) => J(P, "{ me: RS.me, m: RS.mw.m, scene: g.scene, ps: g.ps.length, hero: g.pz && g.pz.hero, practice: !!g.practice, watch: window.__watch }"));
    check("every client starts Possession at the campaign crossroads with one hero body and P1 as the hero", o.every((x) => x.m === "poss" && x.scene === "hub" && x.ps === 1 && x.hero === 0 && !x.practice), o);
    check("no practice room and no old wave battle anywhere", o.every((x) => x.watch.practice === 0 && x.watch.battle === 0), o.map((x) => x.watch));
    check("the opening offers the hero an Inspiration", rs(A, "g.ui") === "pick" && rs(A, "g.pickKind") === "insp", rs(A, "g.ui"));
    A.ev("choose(0)");
    await until(() => /You are the hero/.test(hud(A)), 10000, "hero's bar");
    check("the match bar names the goal and the roles", /Possession · be the hero when boss 2 falls \(0\/2 beaten\)/.test(hud(A)) && /You are the hero/.test(hud(A)) && /You are a spirit/.test(hud(pages[1])), [hud(A), hud(pages[1])]);

    /* ---------- 2. the hero goes in; spirits take foes ---------- */
    const hp = pilot(A, { pick: 0, route: "crawl", stay: false });
    pilots.push(hp);
    const sps = [spirit(pages[1]), spirit(pages[2])];
    pilots.push(...sps);
    await until(() => { const z = PZ(A); return z && z.sp[1] && z.sp[2]; }, 90000, "both spirits take a foe");
    const r1 = await at(pages, null, REC, "taken");
    const t1 = r1.recs[0] && JSON.parse(r1.recs[0][0]);
    check("each spirit takes a live foe in the hero's room, the same foe on every client", r1.same && t1 && t1.taken[1] && t1.taken[2] && t1.taken[1][2] === 1 && t1.taken[2][2] === 2 && t1.scene !== "hub", t1);
    out.notes.push("room with the spirits' foes: " + JSON.stringify({ scene: t1 && t1.scene, area: t1 && t1.area, roomN: t1 && t1.roomN, taken: t1 && t1.taken }));
    const FOES = "g.pz.sp.map(s => s.e && !s.e.dead ? [s.e.id, Math.round(s.e.x * 100) / 100, Math.round(s.e.z * 100) / 100] : null)";
    let moved = [], same = true, tries = [];
    /* Round 7: the hero's pilot goes on fighting while the foes are read, and in one run it had cleared the room by then: no foe was left to
       move, or to strike the blow below. Each reading, and the blow, now start from spirits that hold a foe (the hero walks on to the next
       room until they do); what is read and what must happen are unchanged */
    const holding = (n, what) => until(() => { const z = PZ(A); return z && z.hero === 0 && [1, 2].filter((i) => z.sp[i]).length >= n; }, 90000, what);
    for (let k = 0; k < 6 && !moved.length; k++) {
      await holding(1, "a spirit holds a foe to move");
      const m0 = await at(pages, null, FOES, "foes at");
      await sleep(1200);
      const m1 = await at(pages, null, FOES, "foes later");
      const p0 = JSON.parse(m0.recs[0][0]), p1 = JSON.parse(m1.recs[0][0]);
      same = same && m0.same && m1.same; tries.push([p0, p1]);
      moved = [1, 2].filter((i) => p0[i] && p1[i] && p0[i][0] === p1[i][0] && Math.hypot(p0[i][1] - p1[i][1], p0[i][2] - p1[i][2]) > 0.3);
    }
    check("the spirits move their foes, the same on every client", same && moved.length >= 1, tries);

    /* ---------- 3. a spirit's killing blow hands over the hero role ---------- */
    await holding(1, "a spirit holds a foe for the blow");
    hp.plan.hold = true;   /* the hero stops clearing the room */
    const before = await at(pages, null, REC, "before blow");
    const b0 = JSON.parse(before.recs[0][0]);
    /* test aid: the hero's health drops to 1, the foes nobody has taken stand still, the room clock waits, and the hero stands next to a
       spirit's foe, so the next spirit strike that lands decides it */
    await hp.end(); pilots.splice(pilots.indexOf(hp), 1);
    const STILL = "if (g.pz && g.pz.hero === 0) { for (const e of g.enemies) if (!(e.pz >= 0)) e.stag = Math.max(e.stag || 0, 2); clearList(g.bullets); for (const t of g.teles) if (!(t.pz >= 0)) cancelTele(t); g.waveT = 99; g.spawnT = 99; g.roomT = Math.min(g.roomT, 5); const sp = g.pz.sp.find(s => s && s.e && !s.e.dead); if (sp && g.p && Math.hypot(sp.e.x - g.p.x, sp.e.z - g.p.z) > 1.6) { const q = shapeSpot(sp.e.x + 1.1, sp.e.z, 0.45); g.p.x = q[0]; g.p.z = q[1]; } }";   /* the room clock waits too, or the room runs out of time (a lost room costs the hero health: a fall in turn) */
    {
      const now = Math.max(...pages.map((P) => rs(P, "RS.f")));
      const F = Math.ceil((now + 60) / 4) * 4;
      for (const P of pages) P.ev(`(() => { const A = window.__RB.atF = window.__RB.atF || {};
        for (let k = 0; k < 60; k++) { const f = ${F} + k * 30, prev = A[f]; A[f] = () => { if (prev) prev(); if (k === 0 && g.pz) { g.p.hp = 1; g.p.iframe = 0; for (const s of g.pz.sp) if (s) s.cd = 0; g.pz.dmg.fill(0); } ${STILL} }; } })()`);
      /* a look only (no state): what hurts the hero at 1 health, in case the fall is not a spirit's */
      for (const P of pages) P.ev(`(() => { window.__hurt = []; const o = hurtPlayer; hurtPlayer = function (n, sx, sz, shot) { try { const F = window.__RS.simF; if (g.pz && g.p && g.p.hp <= 1 && !window.__hurt.some(h => h[0] === F)) window.__hurt.push([F, n, shot ? 1 : 0, String((new Error()).stack || '').split('\\n').slice(2, 6).map(l => l.trim().slice(0, 60)).join(' < ')]); } catch (e) { /* a look only */ } return o.apply(this, arguments); }; })()`);
      await until(() => pages.every((P) => rs(P, "Math.min(RS.f, MW.ok)") > F + 4), 40000, "hero at 1 hp settle");
    }
    try { await until(() => { const z = PZ(A); return z && z.hero !== 0; }, 60000, "a spirit lands the killing blow"); }
    catch (e) {
      out.notes.push("blow state: " + JSON.stringify(pages.map((P) => J(P, "({ me: RS.me, f: RS.f, ok: MW.ok, hp: g.p.hp, if: g.p.iframe, dn: !!g.p.down, x: g.p.x, z: g.p.z, ui: g.ui, tr: g.trans, rd: !!g.roomDone, scene: g.scene, sp: g.pz.sp.map(s => s && s.e ? [s.e.id, s.e.type, Math.round(s.e.x * 10) / 10, Math.round(s.e.z * 10) / 10, s.cd, !!s.e.dead] : null), tl: g.teles.filter(t => !t.done).map(t => [t.pz, t.shape, t.time]).slice(0, 6), ctl: RS.lp ? 0 : 1 })"))) + " spirits " + JSON.stringify(sps.map((x) => x.st)));
      throw e;
    }
    await sleep(1500);
    const r3 = await at(pages, null, REC, "after blow");
    const a3 = JSON.parse(r3.recs[0][0]);
    check("the hero role changed hands identically on every client", r3.same && a3.hero !== 0 && a3.pseat === a3.hero && a3.lives === 2, a3);
    check("it was a spirit's killing blow", a3.last && a3.last.how === "blow" && a3.last.by === a3.hero && a3.last.from === 0, { last: a3.last, hurt: J(A, "window.__hurt.slice(-4)") });
    check("the dungeon carried on in the same room (same scene and room number, one hero body)", a3.scene === b0.scene && a3.roomN === b0.roomN && a3.area === b0.area && a3.ps === 1, { before: [b0.scene, b0.area, b0.roomN], after: [a3.scene, a3.area, a3.roomN] });
    check("the new hero brings their own build: a fresh seat gets their own Inspiration pick", a3.ui === "pick" && a3.pk === "insp" && !a3.insp, { ui: a3.ui, pk: a3.pk, insp: a3.insp });
    check("the old hero's build waits at their seat (their Inspiration and wallet kept)", a3.seats[0] && a3.seats[0].insp === b0.insp && a3.seats[0].gold === b0.gold, { seat0: a3.seats[0], b0: { insp: b0.insp, gold: b0.gold } });
    check("the new hero is at full health with their own wallet", a3.hp === a3.max, a3.hp + "/" + a3.max);
    const nh = pages[a3.hero];
    check("the new hero's screen shows them as the hero; the old hero's shows a spirit", /You are the hero/.test(hud(nh)) || rs(nh, "g.ui") === "pick", [hud(nh), hud(A)]);
    await until(() => /You are a spirit/.test(hud(A)), 10000, "old hero is a spirit");
    check("the old hero is now a spirit on their own screen", /You are a spirit/.test(hud(A)), hud(A));
    /* the new hero takes their Inspiration; their client sends the pick */
    nh.ev("choose(0)");
    await until(() => J(nh, "g.insp") && J(nh, "g.ui") !== "pick", 15000, "new hero picks");
    const r3b = await at(pages, null, "({ insp: g.insp, hero: g.pz.hero })", "insp picked");
    check("the new hero's own Inspiration pick reaches every client", r3b.same && JSON.parse(r3b.recs[0][0]).insp, r3b.recs[0]);

    /* ---------- 4. a fall to the dungeon with no spirit damage passes the role in turn ---------- */
    const h4 = a3.hero, exp4 = (h4 + 1) % 3;
    await script(pages, "if (g.pz && g.pz.hero === " + h4 + ") { g.pz.dmg.fill(0); for (const s of g.pz.sp) if (s) { s.cd = 9; s.sc = 9; } g.p.iframe = 0; g.p.hp = 1; withP(g.p, () => loseHeart()); }", "fall");
    await sleep(1200);
    const r4 = await at(pages, null, REC, "after fall");
    const a4 = JSON.parse(r4.recs[0][0]);
    check("a fall with no spirit damage passes the role to the next seat in turn", r4.same && a4.hero === exp4 && a4.last && a4.last.how === "turn" && a4.last.from === h4, a4.last);

    /* ---------- 5. a player leaves ---------- */
    for (const s of sps) await s.end();
    const leaver = pages[2];
    const leavingHero = a4.hero === 2;
    leaver.close();
    pages = pages.slice(0, 2);
    await until(() => { const z = PZ(A); return z && z.out[2]; }, 60000, "the leaver is out of the pool");
    await sleep(1200);
    const r5 = await at(pages, null, REC, "after leave");
    const a5 = JSON.parse(r5.recs[0][0]);
    check("a player who leaves is out of the spirit pool on every client" + (leavingHero ? ", and the hero role passed on" : ""), r5.same && a5.out[2] === 1 && a5.hero !== 2 && !a5.taken[2], a5);
    check("the match goes on with two players", rs(A, "!RS.fin") && rs(pages[1], "!RS.fin"));

    /* ---------- 6. the dungeon goal decides it ---------- */
    const h6 = a5.hero;
    /* test aid: the run's first two zone bosses count as beaten (a full zone takes far longer than this test). Since Audit 2
       04.26 the goal reads confirmed defeats (g.bossWon), not the route's progress (g.areasDone), so the aid sets both */
    await script(pages, "if (g.pz) { g.areasDone.push('crawl', 'swarm'); g.bossWon.push('crawl', 'swarm'); }", "zones");
    await until(() => pages.every((P) => rs(P, "RS.fin")), 30000, "both see the result");
    const res = pages.map((P) => ({ me: rs(P, "RS.me"), title: P.ev("document.getElementById('rTitle').textContent"), win: rs(P, "MW.res && MW.res.win"), lines: P.ev("document.getElementById('rLines').textContent") }));
    check("the hero when the goal was met wins, the same winner on every client", res.every((r) => r.win === h6) && res.every((r) => (r.me === h6 ? /You win the Possession match/ : /wins the Possession match/).test(r.title)), res);
    check("the result lists each player's time as the hero", res.every((r) => /s as the hero/.test(r.lines) && /the hero at the end/.test(r.lines)), res.map((r) => r.lines));

    /* ---------- rematch: the friend hosts, two players, hero-time goal ---------- */
    /* the rematch starts new pages: errors and sync of the first match are read now */
    for (const P of pages) { const err = rs(P, "RS.err") || ""; if (err) out.errors.push(P.label + ": " + err); if (rs(P, "RS.desync")) out.errors.push(P.label + ": out of sync " + rs(P, "RS.desync")); for (const e of P.errors || []) out.errors.push(P.label + " page: " + String(e).split("\n")[0]); }
    for (const P of pages) P.close();
    pages = [];
    const B2 = await host(file, "P2b");
    pages.push(B2);
    await pickMatch(B2, /Match: Possession/);
    B2.ev("document.getElementById('pzGoalBtn').click()");
    check("the goal can be switched to hero time", /first to 150 seconds as the hero wins/.test(lobbyText(B2)), lobbyText(B2).slice(0, 300));
    B2.ev("window.__RS.mwPh = 30");   /* test aid: the shortest allowed hero time, so the test does not wait minutes */
    const A2 = await join(file, "P1b", B2.ev("window.__NET.S.code"));
    pages.push(A2);
    await until(() => B2.ev("window.__NET.S.gs.filter(Boolean).length") === 1, 30000, "rematch join");
    B2.ev("window.__RB.seed = " + (SEED + 7));
    lobbyBtn(B2, /^Start/);
    await until(() => pages.every((P) => rs(P, "RS.on && !!RS.mw && RS.mw.m === 'poss'")), 30000, "rematch on");
    B2.ev("choose(0)");
    await until(() => /You are the hero/.test(hud(B2)), 10000, "rematch hero bar");
    check("in the rematch the hosting friend starts as the hero", rs(B2, "g.pz.hero") === 0 && rs(B2, "RS.me") === 0 && /first to 30 s as the hero wins/.test(hud(B2)), hud(B2));
    const hp2 = pilot(B2, { pick: 0, route: "crawl" });
    pilots.push(hp2);
    try { await until(() => pages.every((P) => rs(P, "RS.fin")), 150000, "hero time reached"); }
    catch (e) {
      try { const r = await at(pages, null, "({ ht: g.pz.ht, won: g.pz.won, ui: g.ui, pk: g.pickKind || null, q: g.queue.slice(), mode: g.mode, down: !!g.p.down, dead: !!g.p.dead, tr: g.trans, cnt: g.countT, scene: g.scene, area: g.area, rd: !!g.roomDone, fz: !!g.mwFz })", "sim state"); out.notes.push("rematch sim: " + JSON.stringify(r)); } catch (e2) { out.notes.push("no sim state: " + e2); }
      out.notes.push("rematch state: " + JSON.stringify(pages.map((P) => J(P, "({ f: RS.f, ok: RS.T.mw.ok, fin: RS.fin, err: RS.err, ht: g.pz && g.pz.ht, won: g.pz && g.pz.won, ui: g.ui, pk: g.pickKind || null, nch: (g.choices || []).length, scene: g.scene })"))) + " pilot " + JSON.stringify({ trail: hp2.st.trail, uis: hp2.st.uis, picks: hp2.st.picks })); throw e; }
    const res2 = pages.map((P) => ({ me: rs(P, "RS.me"), title: P.ev("document.getElementById('rTitle').textContent"), win: rs(P, "MW.res && MW.res.win") }));
    check("the hero-time goal ends the rematch with the same winner on both clients", res2.every((r) => r.win === res2[0].win && r.win !== null) && res2.every((r) => (r.me === r.win ? /You win/ : /wins the Possession/).test(r.title)), res2);
  } catch (e) {
    out.errors.push(String((e && e.stack) || e).split("\n").slice(0, 3).join(" | "));
    console.log("ERROR", out.errors[out.errors.length - 1]);
  }
  for (const p of pilots) { try { await p.end(); } catch (e) { /* ignore */ } }
  for (const P of pages) { try { const err = rs(P, "RS.err") || ""; if (err) out.errors.push(P.label + ": " + err); if (rs(P, "RS.desync")) out.errors.push(P.label + ": out of sync " + rs(P, "RS.desync")); } catch (e) { /* closed */ } }
  for (const P of pages) { for (const e of P.errors || []) out.errors.push(P.label + " page: " + String(e).split("\n")[0]); }
  { const nr = NETP.report(); console.log("network links: " + JSON.stringify(nr.stats)); check("network profile " + JSON.stringify(NETP.o) + " in force on every link the test used (no traffic on the default link; simulated losses " + Object.values(nr.stats).reduce((a, x) => a + x.lost, 0) + ")", nr.ok, nr); }
  const failed = out.checks.filter((c) => !c.ok).length;
  console.log(JSON.stringify({ passed: out.checks.length - failed, failed, errors: out.errors, notes: out.notes }, null, 1));
  for (const P of pages) { try { P.close(); } catch (e) { /* ignore */ } }
  process.exit(failed || out.errors.length ? 1 : 0);
})();
