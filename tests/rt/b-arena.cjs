// Runtime checks 04.24 and 04.25 (games/bbi-evidence/runtime-59-sort.md): Arena with 3 independent browsers.
//   04.24  both center champions fall on the same step to two different heroes standing in the center: exactly one contested pick of
//          three, to one hero, the same on every browser. Then, with the center locked again, a kill credited to a hero standing just
//          outside the center's edge gives no pick, and one from just inside the edge does, the same on every browser.
//   04.25  the match ends while one browser runs 120 ms behind (lab lag): P1 and then P3 are knocked out two steps apart; every browser
//          shows the same winner and the same result lines (each from its own side).
// Test aids (listed in the result): the two-champion configuration (RB.arCfg, as tests/arena.cjs does), heroes placed and the last striker
// recorded and the champions killed at one shared step (arena.cjs's killBoss), knock-outs at shared steps, lab lag.
// Run: NODE_PATH=... CHROMIUM_PATH=... BUILD=<index.html> node tests/rt/b-arena.cjs <out dir> <commit label>
"use strict";
const { lab, sleep } = require("./lab.cjs");
const OUT = process.argv[2] || "/tmp/rt-arena", COMMIT = process.argv[3] || null;

(async () => {
  const L = await lab({ out: OUT, commit: COMMIT });
  const { check, note, until, shot, ev } = L;
  const rs = (P, e) => L.rs(P, e);
  const settled = (P) => L.settled(P);
  const script = async (pages, body, tag, ahead = 60) => {
    const F = Math.ceil(((await L.frame(pages)) + ahead) / 4) * 4;
    for (const P of pages) await ev(P, `(() => { const A = window.__RB.atF = window.__RB.atF || {}, prev = A[${F}]; A[${F}] = () => { if (prev) prev(); { ${body} } }; })()`);
    await until(async () => (await Promise.all(pages.map((P) => rs(P, "RS.fin || Math.min(RS.f, MW.ok) > " + (F + 4))))).every(Boolean), 60000, (tag || "script") + " settle");
    return F;
  };
  const HERO = (s) => `g.ps.find(q => q.seat === ${s})`;
  const REC = `({ bosses: g.arn.st.bosses.map(b => b.id), locked: g.arn.locked, last: g.arn.last ? g.arn.last.k : null,
    gp: g.ps.filter(q => q.seat >= 0).map(q => [q.seat, q.nx && q.nx.gpick ? q.nx.gpick.l.length : 0]), hostUi: g.ui || null, hostN: (g.choices || []).length,
    pq: g.arn.pq ? g.arn.pq.map(x => x.length) : null, pos: g.ps.filter(q => q.seat >= 0).map(q => [q.seat, +q.x.toFixed(2), +q.z.toFixed(2)]) })`;
  const rec = async (pages, tag) => { const r = await L.at(pages, null, REC, tag); return { same: r.same, s: r.recs[0] && JSON.parse(r.recs[0]["0"] || "null"), recs: r.recs }; };
  /* the seat holding a contested pick: a friend's pick waits on its hero (nx.gpick); the host's opens its own pick screen */
  const holder = (s) => { if (!s) return null; const f = s.gp.filter((x) => x[1] === 3).map((x) => x[0]); if (s.hostUi === "pick" && s.hostN === 3) f.push(0); return f; };

  try {
    L.section("Arena, 3 browsers");
    const R = await L.room(3, /Match: Arena/, { labels: ["P1-a", "P2-a", "P3-a"] });
    await R.start(2033);
    const pages = R.pages;
    for (const [i, P] of pages.entries()) await L.pilot(P, { pick: i % 3, stay: true, hold: true, buy: -1 });
    await until(async () => (await Promise.all(pages.map((P) => rs(P, "!g.ui && !!g.arn")))).every(Boolean), 60000, "opening picks").catch(() => null);
    await L.stopPilots(pages);
    await sleep(1500);
    /* the center's edge along the north axis: the last point ArenaRules still calls the center */
    const edge = await L.J(pages[0], "(() => { let zc = null; for (let z = 0; z > -12; z -= 0.02) { const L = ArenaRules.locate({ x: 0, z: z * 2 }); if (L && L.sector === null) zc = z; else if (zc !== null) break; } return zc === null ? null : +zc.toFixed(2); })()");
    note("center edge on the north axis (game units)", edge);
    L.aid("scripted step: the two-champion center (RB.arCfg(true)), heroes sturdy");
    await script(pages, "window.__RB.arCfg(true); for (const q of g.ps) { q.maxHp = q.hp = 5000; }", "two champions");
    let s = await rec(pages, "two champions");
    note("center before the same-step kills", s.s);
    check("04.24", "two champions stand in a locked center, the same on every browser", s.same && s.s && s.s.bosses.length === 2 && s.s.locked, s.s);
    /* ---------- both champions fall on one step, to two heroes ---------- */
    L.aid("scripted step: P2 and P3 stand in the center; each is recorded as the last striker of one champion; both champions die on the same step");
    await script(pages, `{ const A = g.arn, Bs = A.bosses.filter(b => !b.done); const p2 = ${HERO(1)}, p3 = ${HERO(2)};
      if (p2) { p2.x = 1.0; p2.z = 0; p2.iframe = 2; } if (p3) { p3.x = -1.0; p3.z = 0; p3.iframe = 2; }
      if (Bs[0]) A.bk[Bs[0].rid] = 1; if (Bs[1]) A.bk[Bs[1].rid] = 2;
      for (const B of Bs) { const e = g.enemies.find(o => o.id === B.id && !o.dead); if (e) kill(e); } }`, "same-step kills");
    await sleep(2500);
    s = await rec(pages, "after same-step kills");
    const h1 = holder(s.s);
    note("after both champions fell on one step", { rec: s.s, holder: h1, same: s.same });
    await Promise.all(pages.map((P, i) => shot(P, "04.24-sameStep-p" + (i + 1))));
    check("04.24", "both champions down on one step: the center opens and exactly one hero (P2 or P3) holds one contested pick of three, the same on every browser",
      s.same && s.s && !s.s.locked && s.s.bosses.length === 0 && h1 && h1.length === 1 && [1, 2].includes(h1[0]) && [1, 2].includes(s.s.last), { holder: h1, last: s.s && s.s.last, gp: s.s && s.s.gp });
    for (const [i, P] of pages.entries()) await P.evaluate(() => { if (window.__T.g.ui === "pick") { const c = document.querySelector("#cards > *"); if (c) c.click(); } }).catch(() => null);
    for (const i of [1, 2]) await ev(pages[i], "(() => { const lp = window.__RS.lp; if (lp && lp.nx && lp.nx.gpick) choose(0); })()").catch(() => null);
    await sleep(2500);
    /* ---------- the center's edge: a kill from just outside gives nothing, one from just inside gives the pick ---------- */
    if (edge !== null) {
      L.aid("scripted step: the center is put up and locked again (RB.arCfg(true)); P3 just outside the edge, P2 just inside");
      await script(pages, "window.__RB.arCfg(true);", "relock");
      const out = +(edge - 0.06).toFixed(2), inn = +(edge + 0.06).toFixed(2);
      const sides = await L.J(pages[0], `[ArenaRules.locate({ x: 0, z: ${out} * 2 }), ArenaRules.locate({ x: 0, z: ${inn} * 2 })].map(L => L ? (L.sector === null ? 'center' : L.sector + ':' + L.room) : 'off')`);
      note("edge test points", { outside: [0, out, sides[0]], inside: [0, inn, sides[1]] });
      await script(pages, `{ const A = g.arn, B = A.bosses.filter(b => !b.done)[0], q = ${HERO(2)}; if (q) { q.x = 0; q.z = ${out}; q.vx = q.vz = 0; q.iframe = 2; }
        if (B) { A.bk[B.rid] = 2; const e = g.enemies.find(o => o.id === B.id && !o.dead); if (e) kill(e); } }`, "kill from outside");
      await sleep(1500);
      const so = await rec(pages, "after the outside kill");
      await script(pages, `{ const A = g.arn, B = A.bosses.filter(b => !b.done)[0], q = ${HERO(1)}, o = ${HERO(2)}; if (o) { o.x = 0; o.z = -9; } if (q) { q.x = 0; q.z = ${inn}; q.vx = q.vz = 0; q.iframe = 2; }
        if (B) { A.bk[B.rid] = 1; const e = g.enemies.find(o2 => o2.id === B.id && !o2.dead); if (e) kill(e); } }`, "kill from inside");
      await sleep(2500);
      const si = await rec(pages, "after the inside kill");
      const hi = holder(si.s);
      note("edge kills", { outside: so.s, inside: si.s, holder: hi });
      check("04.24", `a champion credited to a hero ${Math.abs(out - edge).toFixed(2)} outside the center's edge gives that hero nothing, the same on every browser`, so.same && so.s && so.s.bosses.length === 1 && !(holder(so.s) || []).includes(2) && sides[0] !== "center", { rec: so.s, side: sides[0] });
      check("04.24", "the last champion credited to a hero just inside the edge gives that hero the contested pick, the same on every browser", si.same && si.s && si.s.bosses.length === 0 && hi && hi.join() === "1" && sides[1] === "center", { rec: si.s, holder: hi, side: sides[1] });
      for (const i of [1, 2]) await ev(pages[i], "(() => { const lp = window.__RS.lp; if (lp && lp.nx && lp.nx.gpick) choose(0); })()").catch(() => null);
      await sleep(1500);
    } else check("04.24", "the center's edge can be found on the north axis", false, edge);

    /* ---------- 04.25: the match ends between frames while one browser lags ---------- */
    L.section("04.25 the end between frames");
    L.aid("lab lag: P3's messages go out 120 ms late (±40 ms)");
    await L.net(pages[2], { lag: 120, jit: 40 });
    await sleep(2000);
    L.aid("scripted steps: P1 is knocked out, and P3 two steps later");
    const F = Math.ceil(((await L.frame(pages)) + 90) / 4) * 4;
    await L.atF(pages, F, `{ const q = ${HERO(0)}; if (q && !q.dead && !q.mwOut) { q.iframe = 0; q.hp = 0; g.windLeft = 0; withP(q, knockOut); } }`);
    await L.atF(pages, F + 2, `{ const q = ${HERO(2)}; if (q && !q.dead && !q.mwOut) { q.iframe = 0; q.hp = 0; g.windLeft = 0; withP(q, knockOut); } }`);
    await until(async () => (await Promise.all(pages.map((P) => rs(P, "!!RS.fin")))).every(Boolean), 60000, "match decided").catch(() => null);
    await sleep(1500);
    const res = await Promise.all(pages.map((P) => P.evaluate(() => ({ fin: !!window.__RS.fin, me: window.__RS.me, win: window.__RS.T.mw && window.__RS.T.mw.res ? window.__RS.T.mw.res.win : "none",
      out: window.__RS.T.mw && window.__RS.T.mw.res ? [...window.__RS.T.mw.res.out.entries()] : null, title: document.getElementById("rTitle").textContent,
      lines: document.getElementById("rLines").textContent.replace(/\s*\(you\)/g, "").replace(/\s+/g, " ").trim() }))));
    note("result screens", res);
    await Promise.all(pages.map((P, i) => shot(P, "04.25-result-p" + (i + 1))));
    check("04.25", "the match ends the same way on every browser: same winner (P2), same knock-out steps, same result lines", res.every((x) => x.fin && x.win === res[0].win && JSON.stringify(x.out) === JSON.stringify(res[0].out) && x.lines === res[0].lines) && res[1].win !== null,
      res.map((x) => ({ win: x.win, out: x.out, title: x.title })));
    check("04.25", "each browser's title speaks from its own side (the winner's says 'You win', the others name the winner)", /You win/.test(res[1].title) && !/You win/.test(res[0].title) && !/You win/.test(res[2].title), res.map((x) => x.title));
    const h = await L.health(pages);
    check("04.25", "no desync, no error, no page error", L.healthy(h), h);
  } catch (e) {
    check("run", "the run finished without a test error", false, String((e && e.stack) || e));
    for (const P of L.pages) { try { await shot(P, "zz-stuck-" + P.label); } catch (e2) { /* closed */ } }
  }
  const bad = await L.finish("b-arena");
  process.exit(bad ? 1 : 0);
})();
