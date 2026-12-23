/* Audit 2 after Task 17, batch 3: offer history and Arena integrity, in jsdom.
     1. 07.90/07.106: a Duo counts as seen only when it is on cards the hero is shown; lists drawn and cut (a shop shelf, a
        preview) record nothing
     2. 04.17: a hit that does not land never takes a center boss's kill credit (Arena, real match lab)
     3. 04.29: a milestone with no card left pays the usual 8 gold instead of an empty pick; a refused claim is said and recorded
     6. 16.22/16.24/16.27: the Personnel File desk and Records request in a shared co-op run
     5. 16.10: a short roster never makes the impostor a Manager still ahead while a free zone exists
   Run: NODE_PATH=<folder with jsdom and three@0.128.0> node tests/batch3.cjs */
"use strict";
const fs = require("fs"), path = require("path");
const { makePage, sleep } = require("./net-lab.cjs");
const { lab } = require("./lab-kit.cjs");
const file = path.join(__dirname, "..", "index.html");
const html = fs.readFileSync(file, "utf8").replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK");
const checks = [];
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 900))); };
(async () => {
  {
    const p = await makePage(file, "b3", { html });
    await sleep(200);
    const r = JSON.parse(p.ev(`JSON.stringify((() => { startGame(1); while (g.ui === 'pick') choose(0);
      g.bl = {}; g.bl.kindling = 1; g.bl.splash = 1; g.fams = ['ember', 'tide']; g.syn.duoSeen = {};
      let drawn = 0; for (let i = 0; i < 40; i++) { const l = powerChoices(false); if (l.some(P => P.duo)) drawn++; powerChoices(false).filter(P => !P.duo); }
      const afterDraws = JSON.stringify(g.syn.duoSeen);
      let shown = null; for (let i = 0; i < 60 && !shown; i++) { g.queue = ['bless']; g.ui = null; openNextPick(); if (g.ui === 'pick' && g.choices.some(P => P.duo)) shown = g.choices.find(P => P.duo).id; else { g.ui = null; g.choices = []; } }
      return { drawn, afterDraws, shown, seen: JSON.stringify(g.syn.duoSeen) };
    })())`));
    check("Duos drawn for lists that are cut or never shown are not counted as seen", r.drawn > 0 && r.afterDraws === "{}", r);
    check("a Duo on cards the hero is shown is counted as seen", !!r.shown && r.seen.indexOf(r.shown) >= 0, r);
    check("no page errors", !p.errors.length, p.errors.slice(0, 3));
    p.close();
  }
  {
    const T = await lab("arena", 2, {});
    T.L("L.clearUi()");
    T.L(`L.reach(L.at(0, () => {
      const A = g.arn, B = A.bosses.find(b => !b.done), e = B && g.enemies.find(o => o.id === B.id && !o.dead);
      if (!e) { window.__b3 = { err: 'no boss' }; return; }
      A.bk[B.rid] = 1;
      const t = e.type, st = e.st, off = e.off, sp = e.spawnT; e.type = 'keeper'; e.st = 'intro';
      const landed = withP(L.hero(0), () => damageEnemy(e, 5, 0, 0, 0, null));
      const after = A.bk[B.rid];
      e.type = t; e.st = st; e.off = false; e.spawnT = 0;
      const hp = e.hp, ok2 = withP(L.hero(0), () => damageEnemy(e, 1, 0, 0, 0, null));
      e.hp = Math.max(e.hp, hp); e.off = off; e.spawnT = sp;
      window.__b3 = { landed, after, ok2, now: A.bk[B.rid] };
    }))`);
    const r = T.J("window.__b3");
    check("a hit that does not land leaves the boss's kill credit where it was; a hit that lands takes it", r.landed === false && r.after === 1 && r.ok2 === true && r.now === 0, r);
    const spot = T.J(`(() => { for (let x = -30; x <= 30; x += 0.5) for (let z = -30; z <= 30; z += 0.5) { const l = RS.T.arLoc(x, z); if (l && l.sector === 0 && l.room === 'room1') return [x, z]; } return null; })()`);
    T.L(`L.reach(L.at(0, () => {
      const A = g.arn, q = L.hero(0), S = A.sec[0], g0 = walletOf(q);
      q.x = ${spot ? spot[0] : 0}; q.z = ${spot ? spot[1] : 0};
      const keep = POWERS.slice(), keepD = DUOS.slice(); POWERS.length = 0; DUOS.length = 0;
      try { S.want.push('room1'); RS.T.arClaims(); } finally { POWERS.push(...keep); DUOS.push(...keepD); }
      window.__b3b = { gold: walletOf(q) - g0, pq: A.pq[0].length, got: A.got[0].slice(), rej: A.rej || [], want: S.want.length };
    }))`);
    const r2 = T.J("window.__b3b");
    check("a milestone with no card left pays 8 gold and opens no empty pick", r2.gold === 8 && r2.pq === 0 && r2.got.indexOf("room1") >= 0, r2);
    check("no page errors", !T.P.errors.length, T.P.errors.slice(0, 3));
    T.P.close();
  }
  {
    /* 14.11 / 14.12: a secret side entrance to an opponent with an open Review offers the Review beside it */
    const p = await makePage(file, "b3rv", { html, local: { bbi_route: "map" } });
    await sleep(200);
    const r = JSON.parse(p.ev(`JSON.stringify((() => { startGame(1); let n = 0; while (g.ui === 'pick' && n++ < 20) choose(0);
      const R = g.route; let i = R.stops.findIndex(S => (S.t === 'mini' || S.t === 'boss') && OptionalRisk.REVIEWS[OptionalRisk.reviewKey(S.t, S.z)]);
      if (i < 0) { const k0 = Object.keys(OptionalRisk.REVIEWS)[0], t0 = k0.split(':')[0]; i = R.stops.findIndex(S => S.t === t0); if (i < 0) return { err: 'no fight', k0 }; R.stops[i].z = k0.split(':')[1]; }
      const S = R.stops[i], key = OptionalRisk.reviewKey(S.t, S.z);
      META.risk = OptionalRisk.bookAdd(META.risk || OptionalRisk.bookBlank(), 'beat:' + key).book; R.rvBook = null;
      const keep = secExits; secExits = () => [i];
      const at0 = R.at; if (R.at < 0) R.at = 0;
      try { secSideDoor(); } finally { secExits = keep; }
      const d = g.secDoor, v = g.secRv;
      const out = { side: !!d, rv: v && v.rv, name: v && v.name, key, stop: v && v.stop === i, plain: d && !d.rv };
      if (v) { const es = enterStop; let got = null; enterStop = (a, b, c) => { got = [a, c]; }; try { v.armed = true; const m = moverP(); m.x = v.x; m.z = v.z; secHubTick(STEP); for (let k = 0; k < 90 && !got; k++) update(STEP); } finally { enterStop = es; } out.entered = got && got[0] === i ? got[1] : null; }
      return out;
    })())`));
    check("a secret side door to an opponent whose Review is open offers the Review beside it, with its preview; the plain door stays ordinary",
      r.side && r.rv === r.key && /PERFORMANCE REVIEW/.test(r.name || "") && r.stop && r.plain, r);
    check("walking through the side Review door opts into the Review", r.entered === r.key, r);
    check("no page errors", !p.errors.length, p.errors.slice(0, 3));
    p.close();
  }
  {
    /* 07.89 / 02.32 / 02.42: personal combat counters, the state a traveller carries, a stable mark identity */
    const T = await lab("coop", 2, {});
    T.L("L.clearUi()");
    T.L(`L.reach(L.at(0, () => { g.ui = null; enterArea('swarm', 0); g.countT = 0; }))`); T.L("L.step(30)");
    T.L(`L.reach(L.at(0, () => { const a = L.hero(0), b = L.hero(1); for (const q of [a, b]) { q.hp = q.maxHp = 9999; } withP(a, () => { g.chain = 5; g.soak = 3; g.soakT = 999; g.adren = 2; }); withP(b, () => { g.soak = 2; g.soakT = 0.05; g.chain = 1; g.adren = 4; gotHit(); }); }))`);
    T.L("L.step(12)");
    const c = T.J(`L.read(0, () => { const a = L.hero(0), b = L.hero(1); return { a: withP(a, () => [g.chain, g.soak, g.adren]), b: withP(b, () => [g.chain, g.adren, g.soak]) }; })`);
    check("co-op: each hero keeps their own chain, Soak and Adrenaline; a hit resets only the hero hit; a friend's Soak runs out on their own clock",
      c.a[0] >= 5 && c.a[2] === 2 && c.a[1] === 3 && c.b[0] === 0 && c.b[1] === 0 && c.b[2] === 0, c);
    T.P.close();
  }
  {
    const T = await lab("teams", 4, { sh: 1 });
    T.L("L.clearUi()");
    const b = T.J(`L.read(0, () => { const p = g.p; g.soak = 3; g.adren = 2; g.chain = 4; p.capF = 0.7; const x = RS.T.blob ? RS.T.blob(p) : null; return x && { soak: x.B.soak, adren: x.B.adren, chain: x.B.chain, cap: x.st.capF }; })`);
    check("a traveller's note carries their combat state (Soak, Adrenaline, chain, charge meter)", b && b.soak === 3 && b.adren === 2 && b.chain === 4 && b.cap === 0.7, b);
    const sb = T.J(`L.read(0, () => { const q = L.hero(2); return { lead: seatBit(g.p), mate: seatBit(q), seat: q.seat, slot: q.slot }; })`);
    check("in campaign PvP a hero's mark bit follows their seat, not the slot they arrived in", sb.lead === 1 && sb.mate === 1 << sb.seat && sb.seat === 2, sb);
    T.P.close();
  }
  {
    const p = await makePage(file, "b3i", { html });
    await sleep(200);
    // 16.10: a short roster never makes the impostor a Manager still ahead on this run while a free zone exists
    const r = JSON.parse(p.ev(`JSON.stringify((() => {
      const st = (t, z, nx) => Object.assign({ t, id: 's' + t + z }, z ? { z } : {}, t === 'stretch' ? { n: 3 } : {}, nx ? { next: nx } : {});
      const route = { stops: [st('stretch', 'crawl', [1]), st('mini', 'swarm', [2]), st('boss', 'crucible', [3]), st('mini', 'trials', [4]), st('boss', 'bullet', [5]),
        st('mini', 'drum', [6]), st('boss', 'vault', [7]), st('chair')], hub: true, test: true };
      routeRun(1, route); while (g.ui === 'pick') choose(0); g.trans = 0;
      const out = [];
      for (let k = 0; k < 24; k++) { g.runId = 'imp' + k; const pk = pfPickStandIn(g.route.stops[1], 1); out.push(pk ? pk.z + ':' + pk.short : 'none'); }
      return { out, strict: pfUsedZones(1).sort(), mgr: pfUsedZones(1, 'mgr').sort() };
    })())`));
    const zs = r.out.map((x) => x.split(":")[0]), shorts = r.out.map((x) => x.split(":")[1]);
    check("16.10 a short roster: the impostor avoids the Managers still ahead (and the fights met) before the last resort",
      zs.every((z) => ["crucible", "bullet", "vault"].indexOf(z) >= 0) && shorts.every((x) => x === "1") && new Set(zs).size >= 2, r);
    check("no page errors", !p.errors.length, p.errors.slice(0, 3));
    p.close();
  }
  {
    // V, Dec 23: a shared run comes back to the Crossroads too, every phone to the same version, drawn from what the host has opened; one door, one vote
    const T = await lab("coop", 2, { map: 0 });
    T.L("L.clearUi()"); T.L("L.step(2)");
    T.L(`L.reach(L.at(0, () => { g.route.cxs = { k: ['mundane', 'records'], p: CampaignSecrets.clean({ memo: [0], env: { lamp: 1 } }) };
      const cm = g.route.cm; let run = cm.run; const M = CampaignMap, i0 = g.route.stops.findIndex(S => S.t === 'boss');
      const path = [g.route.stops[i0].id]; while (path[0] !== cm.map.start) path.unshift(Object.keys(cm.map.nodes).find(n => cm.map.nodes[n].next.indexOf(path[0]) >= 0));
      for (const id of path.slice(1, -1)) { run = M.choose(cm.map, run, id, run.rev); run = M.finish(cm.map, run, id, { won: true }); const k = g.route.stops.findIndex(S => S.id === id); g.route.done.push(k); g.route.at = k; }
      g.route.cm = { map: cm.map, run }; enterStop(i0, mapFrom()); }))`);
    T.L("L.step(60)");
    T.L(`L.reach(L.at(0, () => { g.countT = 0; if (g.scene === 'boss') { const b = boss(); if (b) bossDie(b); } else areaRoomEnd(true); }))`);
    T.L("L.until(() => { L.clearUi(); return L.read(0, () => !!g.rdoors || crossReturn()); }, 900)");
    const drs = T.J(`L.read(0, () => (g.rdoors || []).map(d => [d.kind, d.x, d.z]))`);
    if (drs.length) { for (const s of [0, 1]) T.L(`L.reach(L.at(0, () => { const q = L.hero(${s}); q.x = ${drs[0][1]}; q.z = ${drs[0][2]} + 1.6; q.vx = q.vz = 0; }))`); T.L("L.step(4)");
      for (const s of [0, 1]) T.L(`L.reach(L.at(0, () => { const q = L.hero(${s}); q.x = ${drs[0][1]}; q.z = ${drs[0][2]}; q.vx = q.vz = 0; }))`); T.L("L.step(60)"); }
    T.L("L.until(() => L.read(0, () => crossReturn() && g.trans <= 0), 400)");
    const ck = T.J(`L.read(0, () => ({ scene: g.scene, stage: g.stage, kind: crossKind(), cx: g.route.cx, at: g.route.at, want: CampaignSecrets.crossRoll(['mundane', 'records'], g.route.cm.map.id + ':' + g.route.at, ''), gates: g.doors.length, err: RS.err || '' }))`.replace("RS.err", "window.__RS.err"));
    check("a shared run comes back to the Crossroads after a Director, by one door, to the version its host's profile and the map's seed give", drs.length === 1 && drs[0][0] === "cross" && ck.stage === "crossroads" && ck.kind === ck.want && ck.gates >= 1 && !ck.err, { drs, ck });
    T.L("L.step(120)");
    check("the shared run plays on there", T.J(`L.read(0, () => g.scene + ':' + g.stage)`) === "hub:crossroads");
    check("no page errors on the shared return", !T.P.errors.length, T.P.errors.slice(0, 3));
  }
  {
    // 16.22/16.24/16.27: a shared co-op run's Crossroads has the desk; this phone's hero opens its own File over the game, the run goes on
    const T = await lab("coop", 2, {});
    T.L("L.clearUi()");
    T.L("L.step(2)");
    const pre = T.J(`({ cross: secCross(), shared: pfShared(), local: pfLocal(), desk: !!pfHG && pfHG.children.length > 0, at: g.route ? g.route.at : null, stage: g.stage })`);
    check("a shared co-op run's opening hub shows the Personnel File desk", pre.cross && pre.shared && !pre.local && pre.desk, pre);
    const put = (x, z) => T.L(`L.reach(L.at(0, () => { const q = L.hero(0); q.x = ${x}; q.z = ${z}; q.vx = q.vz = 0; }))`);
    put(0, 0); T.L("L.step(4)");
    put("PFX.desk[0]", "PFX.desk[1]"); T.L("L.step(3)");
    const op = T.J(`({ paused: window.__RS.paused, from: PF_UI.from, shown: !$('personnel').classList.contains('hidden'), simUi: (window.__RS.simV || {}).ui || null,
      body: $('pfTabs').textContent, f: window.__RS.f })`);
    T.L("L.step(20)");
    const go = T.J(`({ f: window.__RS.f, local: !!window.__RS.local })`);   // a local room (this lab) holds its clock while paused; online the run goes on
    check("standing on it opens this phone's own File over the game (only this phone's presses stop; the shared run is not held)",
      op.paused && op.from === "net" && op.shown && op.simUi !== "pf" && (go.local || go.f > op.f), { op, go });
    check("the File opened there has the Performance Reviews and Management Directory sections", /Performance Reviews/.test(op.body) && /Management Directory/.test(op.body), op.body.slice(0, 300));
    const cl = T.J(`(() => { pfClose(); return { paused: window.__RS.paused, from: PF_UI.from }; })()`);
    T.L("L.step(4)");
    const again = T.J(`({ paused: window.__RS.paused })`);
    check("closing it resumes this phone, and standing still on the desk does not reopen it", !cl.paused && cl.from === null && !again.paused, { cl, again });
    T.J(`(() => { META.pf = Personnel.clean(META.pf); META.pf.cons.miss = [2]; delete META.pf.cons.found['2']; return 1; })()`);
    put(0, 0); T.L("L.step(4)");
    put("PFX.req[0]", "PFX.req[1]"); T.L("L.step(3)");
    const rq = T.J(`({ found: !!pfProf().cons.found['2'], paused: window.__RS.paused, simUi: (window.__RS.simV || {}).ui || null })`);
    check("the Records request copies the clue this player missed into their own File, without stopping the run", rq.found && !rq.paused && rq.simUi !== "pf", rq);
    T.P.close();
  }
  const fails = checks.filter((x) => !x).length;
  console.log(fails ? "\n" + fails + " failed" : "\nall " + checks.length + " passed");
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
