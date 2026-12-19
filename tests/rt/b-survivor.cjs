// Runtime checks 03.21 and 17.18 (games/bbi-evidence/runtime-59-sort.md) with independent browsers.
//   03.21  PvPvE, 3 browsers, one shared run: the room host's hero (seat 0, the run's lead) is knocked out; the two survivors keep
//          moving on their own keys (the test player), win the room, vote a door and travel on; each keeps their own build and wallet;
//          the match ends and the room plays again.
//   17.18  4 browsers, free-for-all: four separate runs on one cloud computer, each test player on its own route, for 3 minutes: every
//          browser stays in step on every run (same record at settled steps), the runs stay independent, nobody is dropped.
// Test aids (listed in the result): knock-outs, the room win and door votes by scripted step at one shared step; a medic keeps the simple
// test players alive in 17.18.
// Run: NODE_PATH=... CHROMIUM_PATH=... BUILD=<index.html> node tests/rt/b-survivor.cjs <out dir> <commit label> [parts: survivor,load]
"use strict";
const { lab, sleep } = require("./lab.cjs");
const OUT = process.argv[2] || "/tmp/rt-surv", COMMIT = process.argv[3] || null, PARTS = (process.argv[4] || "survivor,load").split(",");

(async () => {
  const L = await lab({ out: OUT, commit: COMMIT });
  const { check, note, until, shot, ev } = L;
  const rs = (P, e) => L.rs(P, e);
  const settled = (P) => L.settled(P);
  const script = async (pages, body, tag, ahead = 60) => {
    const F = Math.ceil(((await L.frame(pages)) + ahead) / 4) * 4;
    for (const P of pages) await ev(P, `(() => { const A = window.__RB.atF = window.__RB.atF || {}, prev = A[${F}]; A[${F}] = () => { if (prev) prev(); { ${body} } }; })()`);
    await until(async () => (await Promise.all(pages.map((P) => rs(P, "RS.fin || Math.min(RS.f, RS.mw ? MW.ok : RS.T.conf()) > " + (F + 4))))).every(Boolean), 60000, (tag || "script") + " settle");
    return F;
  };
  const KO = (s) => `{ const q = g.ps.find(h => h.seat === ${s}); if (q && !q.dead) { q.iframe = 0; q.hp = 0; g.windLeft = 0; withP(q, knockOut); } }`;
  const SIG = "(d => d.kind === 'stop' ? 'stop' + d.stop : 'd' + d.design + ':' + (d.reward || ''))";
  const look = (P) => L.J(P, `({ roomN: g.roomN | 0, came: g.scene === 'area' ? 'd' + g.areaPlan[g.areaStep | 0] + ':' + (g.reward || '') : '', doors: (g.rdoors || []).map(${SIG}), scene: g.scene,
    out: [...RS.T.mwState().out.keys()], lp: RS.lp ? { seat: RS.lp.seat, x: +RS.lp.x.toFixed(2), z: +RS.lp.z.toFixed(2), dead: !!RS.lp.dead, out: RS.lp.mwOut || null } : null,
    desync: RS.desync | 0, err: RS.err || '', drop: RS.dropF.map(x => x === Infinity ? 'in' : 'out').join(','), fin: !!RS.fin })`);
  const builds = (P) => L.J(P, "g.ps.filter(q => q.seat >= 0 && !q.mwOut).map(q => ({ seat: q.seat, charms: withP(q, () => g.charms.filter(Boolean).join('+')), gold: withP(q, () => g.gold) }))");

  try {
    if (PARTS.includes("survivor")) {
      L.section("03.21 PvPvE, the lead falls");
      const R = await L.room(3, /Match: PvPvE/, { labels: ["P1-s", "P2-s", "P3-s"] });
      await R.start(2101);
      const pages = R.pages;
      for (const [i, P] of pages.entries()) await L.pilot(P, { pick: i % 3, stay: true, hold: true, buy: -1 });
      await until(async () => (await Promise.all(pages.map((P) => rs(P, "!g.ui")))).every(Boolean), 60000, "opening picks");
      L.aid("scripted step: the shared run enters a Barrage Hall room with sturdy heroes");
      await script(pages, "g.ui = null; for (const h of g.ps) { h.maxHp = h.hp = 5000; h.down = false; } g.areaPlan = [0, 1, 2]; g.areaLen = 3; g.areaStep = 0; enterArea('bullet', 0); g.countT = 0;", "fight");
      const b0 = await builds(pages[1]);
      L.aid("scripted step: P1 (seat 0, the room host and the run's lead) is knocked out");
      await script(pages, KO(0), "lead out");
      await sleep(1500);
      const s1 = await Promise.all(pages.map(look));
      check("03.21", "the lead is out on every browser and the run goes on for the two survivors", s1.every((x) => x.out.join() === "0" && !x.fin && !x.desync), s1);
      /* the survivors move on their own keys: each test player walks its own hero */
      for (const i of [1, 2]) await L.pilot(pages[i], { pick: i, buy: -1, hunt: false });
      await sleep(5000);
      const s2 = await Promise.all(pages.map(look));
      const moved = [1, 2].map((i) => Math.hypot(s2[i].lp.x - s1[i].lp.x, s2[i].lp.z - s1[i].lp.z));
      check("03.21", `both survivors keep control of their own heroes after the lead falls (moved ${moved.map((m) => m.toFixed(1)).join(" and ")})`, moved.every((m) => m > 1), { before: s1.map((x) => x.lp), after: s2.map((x) => x.lp) });
      await L.stopPilots(pages);
      L.aid("scripted step: the room's foes are killed so its doors open");
      for (let k = 0; k < 16; k++) {
        await script(pages, "for (const e of g.enemies) if (!e.dead && !(e.spawnT > 0)) kill(e);", "kill");
        if ((await Promise.all(pages.map((P) => rs(P, "g.roomDone")))).every(Boolean)) break;
      }
      for (const [i, P] of pages.entries()) await L.pilot(P, { pick: i % 3, stay: true, hold: true, buy: -1 });
      await until(async () => (await Promise.all(pages.map((P) => rs(P, "!!(g.rdoors && g.rdoors.length) && !g.ui")))).every(Boolean), 45000, "doors").catch(() => null);
      await L.stopPilots(pages);
      const d0 = await Promise.all(pages.map(look));
      check("03.21", "with the lead out, the survivors' room still opens its doors on every browser", d0.every((x) => x.doors.length >= 2) && d0.every((x) => JSON.stringify(x.doors) === JSON.stringify(d0[0].doors)), d0);
      L.aid("scripted step: P2 and P3 stand in the second door");
      await script(pages, "for (const s of [1, 2]) { const q = g.ps.find(h => h.seat === s), d = g.rdoors && g.rdoors[1]; if (q && d) { q.x = d.x; q.z = d.z; } }", "vote");
      await until(async () => (await Promise.all(pages.map((P) => rs(P, "(g.roomN | 0) !== " + d0[0].roomN + " && g.trans <= 0")))).every(Boolean), 30000, "travel").catch(() => null);
      await sleep(1000);
      const d1 = await Promise.all(pages.map(look));
      check("03.21", "the survivors' vote takes them through the door they chose, once, on every browser (the lead's out hero does not block it)", d1.every((x) => x.came === d0[0].doors[1] && x.roomN === d0[0].roomN + 1), { doors: d0[0].doors, d1 });
      const b1 = await builds(pages[1]), b1c = await builds(pages[2]);
      check("03.21", "each survivor keeps their own build and wallet through the lead's fall (same on every browser)", JSON.stringify(b1) === JSON.stringify(b1c) && b1.length === 2 && b0.filter((x) => x.seat > 0).every((x) => { const y = b1.find((z) => z.seat === x.seat); return y && y.charms === x.charms; }), { before: b0, after: b1, otherBrowser: b1c });
      L.aid("scripted step: P3 is knocked out, so P2 wins");
      await script(pages, KO(2), "P3 out");
      await until(async () => (await Promise.all(pages.map((P) => rs(P, "!!RS.fin")))).every(Boolean), 30000, "decided").catch(() => null);
      const res = await Promise.all(pages.map((P) => P.evaluate(() => ({ fin: !!window.__RS.fin, win: window.__RS.T.mw && window.__RS.T.mw.res ? window.__RS.T.mw.res.win : "none", title: document.getElementById("rTitle").textContent }))));
      check("03.21", "the match ends the same way on every browser (P2 wins)", res.every((x) => x.fin && x.win === res[0].win) && /wins|win the/.test(res[1].title), res);
      await Promise.all(pages.map((P, i) => shot(P, "03.21-result-p" + (i + 1))));
      const again = await pages[0].evaluate(() => { const b = [...document.querySelectorAll("#result button, .screen button")].find((x) => /^Again$/.test(x.textContent.trim()) && x.offsetParent); if (!b) return false; b.click(); return true; });
      note("host pressed Again", again);
      const back = await until(async () => (await Promise.all(pages.map((P) => rs(P, "RS.on && !RS.fin && RS.n === 3")))).every(Boolean) ? "playing again" : "", 45000, "rematch").catch(async () => JSON.stringify(await Promise.all(pages.map((P) => L.lobbyText(P).then((t) => t.slice(0, 80)).catch(() => "")))));
      check("03.21", "the room plays again after the match (the host's Again brings all three back)", back === "playing again", back);
      const h = await L.health(pages);
      check("03.21", "no desync, no error, no page error", L.healthy(h), h);
      await L.closeAll();
    }

    if (PARTS.includes("load")) {
      L.section("17.18 four browsers, free-for-all, 3 minutes");
      const R = await L.room(4, /Match: (3-way or )?free-for-all|Match: Free-for-all/i, { labels: ["P1-l", "P2-l", "P3-l", "P4-l"] });
      await R.start(1801);
      const pages = R.pages;
      const routes = ["crawl", "swarm", "bullet", "drum"];
      for (const [i, P] of pages.entries()) await L.pilot(P, { pick: i % 3, buy: -1, route: routes[i], rewards: ["level", "bless", "gold"] });
      await L.medic(pages);
      const REC = "({ w: g.mwW | 0, scene: g.scene, area: g.area, roomN: g.roomN | 0, gold: g.gold, heroes: g.ps.filter(q => q.seat >= 0).map(q => [q.seat, Math.round(q.x * 10), Math.round(q.z * 10), Math.round(q.hp)]) })";
      const samples = await L.play(pages, 180000, null, REC, "load", 20000);
      const okS = samples.filter((s) => s.same).length;
      const last = samples.filter((s) => s.recs && s.recs[0]).slice(-1)[0];
      const runs = last ? Object.values(last.recs[0]).map((t) => JSON.parse(t)) : [];
      note("17.18 last sample, every run", runs.map((r) => ({ w: r.w, scene: r.scene, area: r.area, roomN: r.roomN, gold: r.gold })));
      check("17.18", `every browser agrees on every run at each settled sample (${okS} of ${samples.length})`, samples.length >= 6 && okS === samples.length, samples.filter((s) => !s.same).slice(0, 2));
      const distinct = new Set(runs.map((r) => r.area + ":" + r.roomN + ":" + r.gold)).size;
      note("17.18 heroes in each run at the last sample [seat, x, z, hp]", runs.map((r) => ({ w: r.w, heroes: r.heroes })));
      check("17.18", `the four runs stay independent (${distinct} different states, and each run holds its own hero)`, runs.length === 4 && distinct >= 3 && runs.every((r) => r.heroes.some((hh) => hh[0] === r.w)), runs.map((r) => ({ w: r.w, area: r.area, roomN: r.roomN, heroes: r.heroes.map((x) => x[0]) })));
      const prog = await Promise.all(pages.map((P) => L.pst(P)));
      note("test players' last steps", prog.map((p) => p.trail.slice(-2)));
      const h = await L.health(pages);
      const drop = await Promise.all(pages.map((P) => rs(P, "RS.dropF.map(x => x === Infinity ? 'in' : 'out').join(',')")));
      check("17.18", "nobody dropped, no desync, no error, no page error on any of the four browsers", L.healthy(h) && drop.every((d) => d === "in,in,in,in"), { h, drop });
      const fps = await Promise.all(pages.map((P) => P.evaluate(() => new Promise((r) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else r(+(n / 2).toFixed(1)); }; requestAnimationFrame(f); }))));
      note("frames per second on each browser under load (this 4-core machine, SwiftShader)", fps);
      await Promise.all(pages.map((P, i) => shot(P, "17.18-p" + (i + 1))));
      await L.closeAll();
    }
  } catch (e) {
    check("run", "the run finished without a test error", false, String((e && e.stack) || e));
    for (const P of L.pages) { try { await shot(P, "zz-stuck-" + P.label); } catch (e2) { /* closed */ } }
  }
  const bad = await L.finish("b-survivor");
  process.exit(bad ? 1 : 0);
})();
