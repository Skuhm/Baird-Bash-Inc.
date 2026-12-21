// Online Arena on the real campaign engine (MULTIPLAYER.md, "Required modes": Arena; PVP.md, "Arena"), with three game clients
// joined by room code. Each client is the whole game page (index.html in jsdom: the real campaign code, no 3D drawing), and the
// clients talk through the test network in tests/net-lab.cjs (60 ms each way, jitter, 2% loss).
// 1. The host picks Arena; everyone sees the rules. Every client builds the same round map: four sectors, each a different zone,
//    around a contested center; each hero starts in their own sector's outer room; the empty fourth seat's sector stays shut.
// 2. Each sector's outer room holds its own zone's foes. A hero who walks straight down the axis into the center (early rush)
//    wakes the inner room and its mini boss at the door, and the center boss starts fighting at once.
// 3. ArenaRules decides where a hero may stand: a rival sector stays shut while a center boss lives, and players can hurt each
//    other only when both stand in the center.
// 4. Each personal milestone (outer room, inner room, mini boss) gives its owner one pick of exactly three powers, once.
// 5. Both center boss configurations (one boss with all four zones, or two zone champions): the last kill opens every sector and
//    gives exactly one contested pick of three, to the hero who struck last from the center.
// 6. Any death is final; the last one standing wins, with the same result on every client. A rematch (the other side hosting, two
//    players) ends the moment one is eliminated, with the center bosses still standing.
// Test aids, the same on every client at the same step (see `script`): clearing a room's foes, setting who struck a boss last,
// healing heroes below half health, a short time without damage while a hero walks to the center, putting up the other boss
// configuration (RB.arCfg), and knocking a hero out. These stand in for minutes of fighting; the rules, rewards, locks and
// results they lead to are the game's own.
// Usage: NODE_PATH=<node_modules with jsdom, three@0.128> node tests/arena.cjs
"use strict";
const { useProfile } = require("./net-lab.cjs");
const path = require("path");
const file = process.env.BUILD || path.join(__dirname, "..", "index.html");
const SEED = 2033;
const { setLink, sleep, until, lobbyBtns, lobbyBtn, rs, J, hud, at, medic, host, join } = require("./mw-lab.cjs");

/* each zone's outer-room foes (the same table as AR_Z in index.html) */
const R1 = { crawl: ["grub", "charger"], bullet: ["bh_grunt", "bh_spread"], crucible: ["cr_mite", "cr_wader"], swarm: ["sw_mite", "sw_crawler"], trials: ["tr_shade", "tr_lancer"], vault: ["tv_spider", "tv_float", "tv_drone"] };
const R2 = { crawl: ["spitter", "bulwark", "grub"], bullet: ["bh_sniper", "bh_bat", "bh_grunt"], crucible: ["cr_torch", "cr_ram", "cr_wader"], swarm: ["sw_drifter", "sw_brute"], trials: ["tr_brute", "tr_lancer", "tr_shade", "fb_link"], vault: ["tv_brute", "tv_spider", "tv_drone"] };
const AXIS = [[0, -1], [1, 0], [0, 1], [-1, 0]];

const lobbyText = (P) => P.ev("document.getElementById('lobbyBody').textContent");
async function pickMatch(A, re) {
  for (let i = 0; i < 8 && !re.test(lobbyText(A)); i++) A.ev("document.getElementById('mwPickBtn').click()");
  return re.test(lobbyText(A));
}
async function script(pages, body, tag) {
  const now = Math.max(...pages.map((P) => rs(P, "RS.f")));
  const F = Math.ceil((now + 60) / 4) * 4;
  for (const P of pages) P.ev(`(() => { const A = window.__RB.atF = window.__RB.atF || {}, prev = A[${F}]; A[${F}] = () => { if (prev) prev(); ${body} }; })()`);
  await until(() => pages.every((P) => rs(P, "RS.fin") || rs(P, "Math.min(RS.f, MW.ok)") > F + 4), 40000, tag + " settle");
  return F;
}
const HERO = (s) => `g.ps.find(q => q.seat === ${s})`;
const LOC = "(q => { const L = ArenaRules.locate({ x: q.x * 2, z: q.z * 2 }); return L ? (L.sector === null ? 'center' : L.sector + ':' + L.room) : 'off'; })";
const POW = (s) => `withP(${HERO(s)}, () => Object.values(g.bl).reduce((a, b) => a + b, 0))`;
const REC = `({ zones: g.arn.sec.map(S => S.zone), bosses: g.arn.st.bosses.map(b => b.influences), locked: g.arn.locked, shape: g.shape && g.shape.ck,
  be: g.arn.bosses.filter(B => !B.done).map(B => { const e = g.enemies.find(o => o.id === B.id && !o.dead); return e ? [e.type, B.rid, e.arName, e.arIdle | 0, e.st] : null; }),
  pos: g.ps.filter(q => q.seat >= 0).map(q => [q.seat, ${LOC}(q), q.mwOut || '', q.dead ? 1 : 0]),
  alive: g.arn.st.players.map(p => p.alive), phase: g.arn.st.phase,
  foes: g.enemies.filter(e => !e.dead && e.arS !== undefined).map(e => [e.arS, e.arR, e.type, e.arIdle | 0, e.arMini | 0]),
  hzN: g.arn.sec.map(S => S.hzN | 0), hzZ: (g.arn.hzZ || []).slice(0, 8), got: g.arn.got, claimed: g.arn.st.sectors.map(S => S.claimed), last: g.arn.last && g.arn.last.k, scene: g.scene, area: g.area, view: g.view,
  pow: g.ps.filter(q => q.seat >= 0).map(q => withP(q, () => Object.values(g.bl).reduce((a, b) => a + b, 0))),
  gp: g.ps.filter(q => q.seat >= 0).map(q => q.nx && q.nx.gpick ? [q.nx.gpick.k, q.nx.gpick.l.length] : null),
  hostUi: g.ui || null, hostPk: g.pickKind || null, hostN: (g.choices || []).length })`;

/* walk this client's hero toward (x, z) through the game's own input, for up to ms */
async function walk(P, x, z, ms, near) {
  const I = P.w.__T.input, t0 = Date.now();
  let last = null;
  while (Date.now() - t0 < ms) {
    const s = J(P, "(() => { const q = RS.lp; return q && !RS.fin ? [q.x, q.z, g.ui || ''] : null; })()");
    if (!s) break;
    last = s;
    const dx = x - s[0], dz = z - s[1], d = Math.hypot(dx, dz);
    if (d < (near || 0.4)) break;
    Object.assign(I, { moveX: dx / d, moveY: dz / d, attack: false, shoot: false });
    await sleep(60);
  }
  Object.assign(I, { moveX: 0, moveY: 0, attack: false, shoot: false });
  return last;
}
/* the host picks through its own pick screen; a friend through theirs. Both send their choice as a command */
async function pickAll(pages, seats, tag) {
  for (const s of seats) {
    const P = pages[s];
    await until(() => (s === 0 ? rs(P, "g.ui") === "pick" : J(P, "!!(RS.lp && RS.lp.nx && RS.lp.nx.gpick)")), 20000, tag + " pick open for seat " + s);
    P.ev("choose(0)");
    await until(() => (s === 0 ? rs(P, "g.ui") !== "pick" : J(P, "!(RS.lp && RS.lp.nx && RS.lp.nx.gpick)")), 20000, tag + " pick taken by seat " + s);
  }
}

(async () => {
  const out = { checks: [], errors: [], notes: [] };
  const check = (name, ok, info) => { out.checks.push({ name, ok: !!ok, info }); console.log((ok ? "ok   " : "FAIL ") + name + (ok ? "" : "  " + JSON.stringify(info === undefined ? "" : info).slice(0, 700))); };
  /* Testing 1 Round 5: the profile goes on the peer labels this test plays with (setLink(profile) with one argument set nothing) */
  const NETP = useProfile(["P1", "P2", "P3", "P2b", "P1b"], { lat: 60, jitter: 12, loss: 0.02 }, "normal");
  let pages = [];
  try {
    /* ---------- 1. lobby and start ---------- */
    const A = await host(file, "P1");
    pages.push(A);
    const code = A.ev("window.__NET.S.code");
    check("the room host can pick Arena", await pickMatch(A, /Match: Arena/));
    check("the host sees Arena's rules before the start", /four sectors around a contested center/.test(lobbyText(A)) && /Any death is final/.test(lobbyText(A)) && /last player standing wins/i.test(lobbyText(A)), lobbyText(A).slice(0, 500));
    check("Arena has no invasion toggle", !lobbyBtns(A).some((b) => /Invasions:/.test(b.textContent)));
    lobbyBtn(A, /^Start/);
    check("Arena will not start alone", /at least 2 players/.test(lobbyText(A)) && !rs(A, "RS.on"));
    for (const L of ["P2", "P3"]) pages.push(await join(file, L, code));
    await until(() => A.ev("window.__NET.S.gs.filter(Boolean).length") === 2, 30000, "host sees both");
    await until(() => pages.slice(1).every((P) => /Your host picked a PvP match/.test(lobbyText(P))), 15000, "guests see the match");
    check("the friends see the Arena rules", pages.slice(1).every((P) => /four sectors around a contested center/.test(lobbyText(P))));
    A.ev("window.__RB.seed = " + SEED);
    lobbyBtn(A, /^Start/);
    await until(() => pages.every((P) => rs(P, "RS.on && !!RS.mw && RS.n === 3")), 30000, "match on");
    await sleep(800);
    const o = pages.map((P) => J(P, "{ me: RS.me, m: RS.mw.m, scene: g.scene, area: g.area, ps: g.ps.filter(q => q.seat >= 0).length, arn: !!g.arn, watch: window.__watch }"));
    check("every client starts the Arena: one shared map, three heroes, no practice room or old wave battle", o.every((x) => x.m === "arena" && x.scene === "area" && x.area === "arena" && x.ps === 3 && x.arn && x.watch.practice === 0 && x.watch.battle === 0), o);
    const r0 = await at(pages, null, REC, "start");
    const s0 = r0.recs[0] && JSON.parse(r0.recs[0][0]);
    out.notes.push("start: " + JSON.stringify({ zones: s0.zones, bosses: s0.bosses }));
    check("the map is the same on every client", r0.same, r0.recs.map((r) => r && r[0].slice(0, 200)));
    check("four sectors, four different zones from the pool", new Set(s0.zones).size === 4 && s0.zones.every((z) => R1[z]), s0.zones);
    check("each hero starts in their own sector's outer room", s0.pos.every((p) => p[1] === p[0] + ":room1"), s0.pos);
    const types = [0, 1, 2].map((s) => [...new Set(s0.foes.filter((f) => f[0] === s && f[1] === "room1").map((f) => f[2]))]);
    check("each played sector's outer room holds its own zone's foes", [0, 1, 2].every((s) => types[s].length >= 2 && types[s].every((t) => R1[s0.zones[s]].indexOf(t) >= 0)), { zones: s0.zones, types });
    check("the three outer rooms are three different encounters", new Set(types.map((t) => t.sort().join(","))).size === 3, types);
    check("the empty fourth seat's sector stays shut (no foes)", !s0.foes.some((f) => f[0] === 3), s0.foes.filter((f) => f[0] === 3));
    check("the center has its boss configuration: one boss with all four zones, or two zone champions", (s0.bosses.length === 1 && s0.bosses[0].length === 4) || (s0.bosses.length === 2 && s0.bosses.every((b) => b.length === 1)), s0.bosses);
    check("the center bosses stand in the center", s0.be.length === s0.bosses.length && s0.be.every((b) => b && b[0] === "ar_boss"), s0.be);

    /* everyone takes their opening Inspiration (the host's is the run's own opening pick) */
    await pickAll(pages, [0, 1, 2], "inspiration");
    await sleep(600);
    check("the match bar names the Arena, the locks and each player's zone", /Arena/.test(hud(A)) && /rival sectors locked/.test(hud(A)) && /last one standing wins/.test(hud(A)) && pages.every((P, i) => hud(P).indexOf({ crawl: "The Crawl", bullet: "Barrage Hall", crucible: "The Crucible", swarm: "Mothlight Hollow", trials: "Trial Halls", vault: "Trap Vault" }[s0.zones[i]]) >= 0), pages.map(hud));
    await medic(pages, [0, 1, 2]);

    /* ---------- 2. P2 rushes the center straight away ---------- */
    await script(pages, `{ const q = ${HERO(1)}; if (q) q.iframe = 6; }`, "rush aid");
    const ax = AXIS[1];
    await walk(pages[1], ax[0] * 1.2, ax[1] * 1.2, 12000);
    const r1 = await at(pages, null, REC, "rush");
    const s1 = JSON.parse(r1.recs[0][0]);
    check("an early rush reaches the center: P2 walked from their outer room through their inner room into the center", r1.same && s1.pos[1][1] === "center", s1.pos);
    const inner = s1.foes.filter((f) => f[0] === 1 && f[1] === "room2");
    check("walking into the inner room woke its encounter: the zone's inner-room foes and a mini boss", inner.some((f) => f[4]) && inner.filter((f) => !f[4]).every((f) => R2[s0.zones[1]].indexOf(f[2]) >= 0) && inner.length >= 3, inner);
    const mini = J(pages[0], "(() => { const e = g.enemies.find(o => !o.dead && o.arMini && o.arS === 1); return e ? { x: e.x, z: e.z, r: e.r, mini: !!e.mini, hp: e.maxHp } : null; })()");
    check("the mini boss guards the door from the inner room to the center", mini && mini.mini && Math.hypot(mini.x, mini.z) > 6 && Math.hypot(mini.x, mini.z) < 12 && Math.abs(mini.z) < 2.5, mini);
    await sleep(2500);
    const r1b = await at(pages, null, REC, "center fight");
    const s1b = JSON.parse(r1b.recs[0][0]);
    check("the center boss fights at once when a hero walks in (not idle, past its intro)", s1b.be.some((b) => b && b[3] === 0 && b[4] !== "intro"), s1b.be);
    check("foes in a sector nobody stands in wait: P2's own rooms idle while P2 is in the center", s1b.foes.filter((f) => f[0] === 1).every((f) => f[3] === 1) && s1b.foes.filter((f) => f[0] === 0 || f[0] === 2).some((f) => f[3] === 0), s1b.foes.filter((f) => f[0] <= 2).slice(0, 12));


    /* ---------- 3. locks and center-only PvP ---------- */
    await script(pages, `{ const q = ${HERO(1)}; if (q && !q.mwOut) { q.x = 0; q.z = -9; } }`, "jump into sector 0");
    const r2 = await at(pages, null, REC, "lock");
    const s2 = JSON.parse(r2.recs[0][0]);
    check("a rival sector stays shut while a center boss lives: a move into P1's sector is undone on every client", r2.same && s2.pos[1][1] === "center", s2.pos);
    check("each zone's hazard runs in its own rooms while their owner stands there", [0, 2].every((s) => s2.hzN[s] > 0) && s2.hzN[3] === 0, s2.hzN);
    check("the center throws the four zones' hazards in turn while a hero is in there", s2.hzZ.length >= 1 && s2.hzZ.every((z, i) => z === s0.zones[i % 4]), s2.hzZ);
    await walk(pages[1], 0, 10, 2500);
    const p2loc = J(pages[1], LOC + "(RS.lp)");
    check("walking at another sector's door from the center stops at the door", p2loc === "center", p2loc);
    check("ArenaRules: P2 in the center cannot hit P3 in their own sector", rs(A, "ArenaRules.canHit(g.arn.st, 1, 2)") === false && rs(A, "mpCanHit(" + HERO(1) + ", " + HERO(2) + ")") === false);

    /* ---------- 4. personal milestones: one pick of three each ---------- */
    const pw0 = J(A, POW(0));
    await script(pages, `for (const e of g.enemies) if (!e.dead && e.arS === 0 && e.arR === 'room1') kill(e);`, "clear P1 outer room");
    await until(() => rs(A, "g.ui") === "pick", 20000, "outer room pick");
    check("clearing the outer room offers its owner one pick of exactly three powers", rs(A, "g.pickKind") === "bless" && rs(A, "g.choices.length") === 3, [rs(A, "g.pickKind"), rs(A, "g.choices.length")]);
    A.ev("choose(0)");
    await until(() => rs(A, "g.ui") !== "pick", 15000, "outer pick taken");
    await sleep(2500);
    const r3 = await at(pages, null, REC, "after outer pick");
    const s3 = JSON.parse(r3.recs[0][0]);
    check("the pick reaches every client (one more power) and the milestone is claimed once", r3.same && s3.pow[0] === pw0 + 1 && JSON.stringify(s3.got[0]) === '["room1"]' && JSON.stringify(s3.claimed[0]) === '["room1"]' && s3.hostUi !== "pick", { pow: s3.pow[0], pw0, got: s3.got[0], ui: s3.hostUi });
    /* P1 walks into their inner room: its encounter and mini boss wake */
    await walk(A, 0, -10.2, 8000);
    await sleep(800);
    const r4 = await at(pages, null, REC, "inner room");
    const s4 = JSON.parse(r4.recs[0][0]);
    const in0 = s4.foes.filter((f) => f[0] === 0 && f[1] === "room2");
    check("P1's inner room holds the zone's inner-room foes and the mini boss", in0.some((f) => f[4]) && in0.filter((f) => !f[4]).every((f) => R2[s0.zones[0]].indexOf(f[2]) >= 0), in0);
    check("P2's and P1's inner rooms are different encounters", JSON.stringify([...new Set(in0.map((f) => f[2]))].sort()) !== JSON.stringify([...new Set(inner.map((f) => f[2]))].sort()), [in0, inner]);
    await script(pages, `for (const e of g.enemies) if (!e.dead && e.arS === 0 && e.arR === 'room2' && !e.arMini) kill(e);`, "clear P1 inner room");
    await pickAll(pages, [0], "inner room");
    await script(pages, `for (const e of g.enemies) if (!e.dead && e.arS === 0 && e.arMini) kill(e);`, "P1 mini boss down");
    await until(() => rs(A, "g.ui") === "pick", 20000, "mini pick");
    check("the mini boss gives its own pick of exactly three", rs(A, "g.choices.length") === 3, rs(A, "g.choices.length"));
    A.ev("choose(0)");
    await until(() => rs(A, "g.ui") !== "pick", 15000, "mini pick taken");
    /* a friend's milestone: P3 clears their outer room and picks on their own phone */
    await script(pages, `for (const e of g.enemies) if (!e.dead && e.arS === 2 && e.arR === 'room1') kill(e);`, "clear P3 outer room");
    await until(() => J(pages[2], "!!(RS.lp && RS.lp.nx && RS.lp.nx.gpick)"), 20000, "P3 pick");
    check("a friend's milestone opens a pick of exactly three on their own screen", J(pages[2], "RS.lp.nx.gpick.k") === "bless" && J(pages[2], "RS.lp.nx.gpick.l.length") === 3);
    pages[2].ev("choose(0)");
    await until(() => J(pages[2], "!(RS.lp && RS.lp.nx && RS.lp.nx.gpick)"), 15000, "P3 pick taken");
    await sleep(2500);
    const r5 = await at(pages, null, REC, "milestones");
    const s5 = JSON.parse(r5.recs[0][0]);
    check("three milestones, three picks for P1; one for P3; the same on every client", r5.same && s5.pow[0] === pw0 + 3 && JSON.stringify(s5.got[0]) === '["room1","room2","mini"]' && JSON.stringify(s5.got[2]) === '["room1"]' && s5.gp.every((x) => !x), { pow: s5.pow, got: s5.got, gp: s5.gp });

    /* ---------- 5. P1 joins P2 in the center: PvP works there at once ---------- */
    await script(pages, `{ const q = ${HERO(0)}; if (q) q.iframe = 6; }`, "P1 walk aid");
    await walk(A, 0, -1.5, 9000);
    await sleep(500);
    check("with both in the center, P1 and P2 can hurt each other (ArenaRules and the game agree)", rs(A, "ArenaRules.canHit(g.arn.st, 0, 1)") === true && rs(A, "mpCanHit(" + HERO(0) + ", " + HERO(1) + ")") === true, [rs(A, LOC + "(" + HERO(0) + ")"), rs(A, LOC + "(" + HERO(1) + ")")]);

    /* ---------- 6. the center bosses, the natural configuration first ---------- */
    /* test aid: the credited hero stands in the center (a boss struck from outside the center gives no credit) and lands the last hit */
    const killBoss = (seat, which) => script(pages, `{ const A = g.arn, B = A.bosses.filter(b => !b.done)[${which}], q = ${HERO(seat)};
      if (q && !q.mwOut) { q.x = ${seat === 0 ? 0 : 1.5}; q.z = ${seat === 0 ? -1.5 : 0}; q.iframe = 2; }
      if (B) { A.bk[B.rid] = ${seat}; const e = g.enemies.find(o => o.id === B.id && !o.dead); if (e) kill(e); } }`, "boss down");
    const n1 = s0.bosses.length;
    if (n1 === 2) {
      await killBoss(1, 0);
      await sleep(1500);
      const r6 = await at(pages, null, REC, "first champion");
      const s6 = JSON.parse(r6.recs[0][0]);
      check("two champions: the first kill leaves the sectors locked and gives no pick", r6.same && s6.locked && s6.bosses.length === 1 && s6.last === null && s6.gp.every((x) => !x) && s6.hostUi !== "pick", { locked: s6.locked, bosses: s6.bosses, last: s6.last, gp: s6.gp });
    }
    const pw1 = J(A, POW(1));
    await killBoss(1, 0);
    await until(() => J(pages[1], "!!(RS.lp && RS.lp.nx && RS.lp.nx.gpick)"), 20000, "contested pick");
    const r7 = await at(pages, null, REC, "center falls");
    const s7 = JSON.parse(r7.recs[0][0]);
    check("the last center boss kill opens every sector, the same on every client", r7.same && !s7.locked && s7.bosses.length === 0 && s7.shape === "arena0", { locked: s7.locked, shape: s7.shape });
    check("exactly one contested pick of three, to the hero who landed the last kill from the center", s7.last === 1 && s7.gp[1] && s7.gp[1][1] === 3 && !s7.gp[2] && s7.hostUi !== "pick", { last: s7.last, gp: s7.gp, hostUi: s7.hostUi });
    out.notes.push("natural configuration: " + (n1 === 2 ? "two zone champions" : "one boss with all four zones"));
    pages[1].ev("choose(0)");
    await until(() => J(pages[1], "!(RS.lp && RS.lp.nx && RS.lp.nx.gpick)"), 15000, "contested pick taken");
    await sleep(2000);
    check("the contested pick reaches every client", J(A, POW(1)) === pw1 + 1, [J(A, POW(1)), pw1]);
    await script(pages, `{ const q = ${HERO(1)}; if (q && !q.mwOut) { q.x = 0; q.z = -9; } }`, "P2 into P1's sector");
    const r8 = await at(pages, null, REC, "open sectors");
    check("with the center down, a rival sector is open: P2 can now stand in P1's sector", r8.same && JSON.parse(r8.recs[0][0]).pos[1][1] === "0:room2", JSON.parse(r8.recs[0][0]).pos);

    /* ---------- 7. the other configuration (test aid: put it up and lock the sectors again) ---------- */
    await script(pages, `{ const q = ${HERO(1)}; if (q) { q.x = 1.2; q.z = 0; } window.__RB.arCfg(${n1 === 2 ? "false" : "true"}); }`, "other configuration");
    const r9 = await at(pages, null, REC, "other configuration");
    const s9 = JSON.parse(r9.recs[0][0]);
    const n2 = s9.bosses.length;
    check("the other configuration stands, the same on every client, and the sectors lock again", r9.same && n2 === (n1 === 2 ? 1 : 2) && s9.locked && s9.shape === "arena1" && s9.be.every((b) => b && b[0] === "ar_boss"), { bosses: s9.bosses, be: s9.be, locked: s9.locked });
    const pw0b = J(A, POW(0));
    for (let k = 0; k < n2; k++) {
      await killBoss(0, 0);
      if (k < n2 - 1) { await sleep(1500); const rr = await at(pages, null, REC, "first of two"); const ss = JSON.parse(rr.recs[0][0]); check("two champions: still locked and no pick after the first", ss.locked && ss.last === null && ss.hostUi !== "pick", ss); }
    }
    await until(() => rs(A, "g.ui") === "pick", 20000, "host contested pick");
    const r10 = await at(pages, null, REC, "second center falls");
    const s10 = JSON.parse(r10.recs[0][0]);
    check("the other configuration also opens every sector on the last kill, with one contested pick of three for its killer (P1)", r10.same && !s10.locked && s10.last === 0 && rs(A, "g.choices.length") === 3 && s10.gp.every((x) => !x), { locked: s10.locked, last: s10.last, gp: s10.gp });
    A.ev("choose(0)");
    await until(() => rs(A, "g.ui") !== "pick", 15000, "host contested taken");
    await sleep(1500);
    check("P1's contested pick reaches every client", J(pages[2], POW(0)) === pw0b + 1, [J(pages[2], POW(0)), pw0b]);

    /* ---------- 8. elimination and the winner ---------- */
    await medic(pages, [1]);
    const KO = (s) => `{ const q = ${HERO(s)}; if (q && !q.mwOut && !q.dead) { q.hp = 1; q.iframe = 0; q.dashI = 0; hurtPlayer(9, q.x + 0.5, q.z, false, q); } }`;
    await script(pages, KO(2), "P3 out");
    await sleep(1500);
    const r11 = await at(pages, null, REC, "P3 out");
    const s11 = JSON.parse(r11.recs[0][0]);
    check("a death is final: P3 is out on every client and the match goes on", r11.same && s11.pos[2][2] === "dead" && s11.alive[2] === false && s11.phase === "live" && pages.every((P) => !rs(P, "RS.fin")), { pos: s11.pos, alive: s11.alive });
    check("P3's screen says they are out", /You are out of the match/.test(hud(pages[2])), hud(pages[2]));
    /* a fallen boss killer leaves no reward: (test aid) the center goes up again and its last kill is credited to P3, who is out */
    await script(pages, `{ for (const q of g.ps) if (q.seat === 0 || q.seat === 1) { q.x = q.seat ? 1.5 : -1.5; q.z = 0; } window.__RB.arCfg(false); }`, "center again");
    await killBoss(2, 0);
    await sleep(1500);
    const r12 = await at(pages, null, REC, "killer out");
    const s12 = JSON.parse(r12.recs[0][0]);
    check("a boss kill credited to a hero who is out still opens every sector, and nobody gets the contested pick", r12.same && !s12.locked && s12.last === -1 && s12.gp.every((x) => !x) && s12.hostUi !== "pick", { locked: s12.locked, last: s12.last, gp: s12.gp, ui: s12.hostUi });
    await script(pages, KO(0), "P1 out");
    await until(() => pages.every((P) => rs(P, "RS.fin")), 30000, "result");
    const res = pages.map((P) => ({ me: rs(P, "RS.me"), title: P.ev("document.getElementById('rTitle').textContent"), win: rs(P, "MW.res && MW.res.win") }));
    const losers = res.filter((r) => r.me !== 1).map((r) => r.title);
    check("the last one standing wins: P2 on every client, with the same result screen", res.every((r) => r.win === 1) && res.every((r) => (r.me === 1 ? /^You win the Arena!$/ : /^\w+ wins the Arena$/).test(r.title)) && losers.every((t) => t === losers[0]), res);

    /* ---------- rematch: P2 hosts, two players; an elimination ends it with the center bosses still up ---------- */
    /* the rematch starts new pages: errors and sync of the first match are read now */
    for (const P of pages) { const err = rs(P, "RS.err") || ""; if (err) out.errors.push(P.label + ": " + err); if (rs(P, "RS.desync")) out.errors.push(P.label + ": out of sync " + rs(P, "RS.desync")); for (const e of P.errors || []) out.errors.push(P.label + " page: " + String(e).split("\n")[0]); }
    for (const P of pages) P.close();
    pages = [];
    const B2 = await host(file, "P2b");
    pages.push(B2);
    await pickMatch(B2, /Match: Arena/);
    const A2 = await join(file, "P1b", B2.ev("window.__NET.S.code"));
    pages.push(A2);
    await until(() => B2.ev("window.__NET.S.gs.filter(Boolean).length") === 1, 30000, "rematch join");
    B2.ev("window.__RB.seed = " + (SEED + 11));
    lobbyBtn(B2, /^Start/);
    await until(() => pages.every((P) => rs(P, "RS.on && !!RS.mw && RS.mw.m === 'arena'")), 30000, "rematch on");
    await sleep(800);
    const q0 = await at(pages, null, REC, "rematch start");
    const t0 = JSON.parse(q0.recs[0][0]);
    check("a two-player Arena: two heroes in their own sectors, the other two sectors shut", q0.same && t0.pos.length === 2 && t0.pos.every((p) => p[1] === p[0] + ":room1") && !t0.foes.some((f) => f[0] >= 2), { pos: t0.pos, foes: t0.foes.filter((f) => f[0] >= 2) });
    await script(pages, KO(1), "guest out");
    await until(() => pages.every((P) => rs(P, "RS.fin")), 30000, "rematch result");
    const res2 = pages.map((P) => ({ me: rs(P, "RS.me"), title: P.ev("document.getElementById('rTitle').textContent"), win: rs(P, "MW.res && MW.res.win"), bosses: rs(P, "g.arn ? g.arn.st.bosses.length : -1") }));
    check("the last survivor wins at once, with center bosses still standing, the same on both clients", res2.every((r) => r.win === 0 && r.bosses > 0) && res2.every((r) => (r.me === 0 ? /^You win the Arena!$/ : /^\w+ wins the Arena$/).test(r.title)), res2);
  } catch (e) {
    out.errors.push(String((e && e.stack) || e).split("\n").slice(0, 3).join(" | "));
    console.log("ERROR", out.errors[out.errors.length - 1]);
    try { out.notes.push("state: " + JSON.stringify(pages.map((P) => J(P, "({ f: RS.f, ok: MW.ok, fin: RS.fin, err: RS.err, ui: g.ui, gp: RS.lp && RS.lp.nx && RS.lp.nx.gpick ? 1 : 0, area: g.area, hud: (document.getElementById('mwHud') || {}).textContent })")))); } catch (e2) { /* closed */ }
  }
  for (const P of pages) { try { const err = rs(P, "RS.err") || ""; if (err) out.errors.push(P.label + ": " + err); if (rs(P, "RS.desync")) out.errors.push(P.label + ": out of sync " + rs(P, "RS.desync")); } catch (e) { /* closed */ } }
  for (const P of pages) { for (const e of P.errors || []) out.errors.push(P.label + " page: " + String(e).split("\n")[0]); }
  { const nr = NETP.report(); console.log("network links: " + JSON.stringify(nr.stats)); check("network profile " + JSON.stringify(NETP.o) + " in force on every link the test used (no traffic on the default link; simulated losses " + Object.values(nr.stats).reduce((a, x) => a + x.lost, 0) + ")", nr.ok, nr); }
  const failed = out.checks.filter((c) => !c.ok).length;
  console.log(JSON.stringify({ passed: out.checks.length - failed, failed, errors: out.errors, notes: out.notes }, null, 1));
  for (const P of pages) { try { P.close(); } catch (e) { /* ignore */ } }
  process.exit(failed || out.errors.length ? 1 : 0);
})();
