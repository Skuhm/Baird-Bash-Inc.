// Runtime checks 08.07 and 17.16 (games/bbi-evidence/runtime-59-sort.md) with independent browsers.
//   08.07  PvPvE, 3 browsers: P1 and P2 vote for different doors, P3 has not voted; P3's browser is cut off both ways for 10 s (lab link
//          shim) and comes back; the vote must still be pending with P3's seat held, and P3's vote then decides it once on all three.
//   17.16  co-op, 2 browsers: the friend cut off for 5 s (inside the 8 s co-op hold) and for 12 s (beyond it), the friend's page refreshed
//          and the host's page refreshed, each time reading whether the run carries on, who is told what, and whether the friend can
//          join again by the room code. Co-op keeps no refresh checkpoint yet (Task 17 open item), so a refresh is expected to end that
//          friend's part; the check is that nobody is left stuck and the people still connected carry on.
// Test aids (listed in the result): fights won and heroes placed in doors by scripted step at one shared step (tests/door-votes-online.cjs's
// steps); the link cuts are the lab shim (outgoing and incoming data channel messages dropped on one page).
// Run: NODE_PATH=... CHROMIUM_PATH=... BUILD=<index.html> node tests/rt/b-votes.cjs <out dir> <commit label> [parts: vote,grace]
"use strict";
const { lab, sleep } = require("./lab.cjs");
const OUT = process.argv[2] || "/tmp/rt-votes", COMMIT = process.argv[3] || null, PARTS = (process.argv[4] || "vote,grace").split(",");

(async () => {
  const L = await lab({ out: OUT, commit: COMMIT });
  const { check, note, until, shot, ev } = L;
  const rs = (P, e) => L.rs(P, e);
  const settled = (P) => L.settled(P);
  const script = async (pages, body, tag, ahead = 60) => {
    const F = Math.ceil(((await L.frame(pages)) + ahead) / 4) * 4;
    for (const P of pages) await ev(P, `(() => { const A = window.__RB.atF = window.__RB.atF || {}, prev = A[${F}]; A[${F}] = () => { if (prev) prev(); { ${body} } }; })()`);
    await until(async () => (await Promise.all(pages.map(settled))).every((x) => x > F + 4), 60000, (tag || "script") + " settle");
    return F;
  };
  const HERO = (s) => `(window.__RS.mw ? g.ps.find(q => q.seat === ${s}) : window.__RS.pls[${s}])`;
  const STAND = (list) => list.map(([s, i]) => `{ const q = ${HERO(s)}, d = g.rdoors[${i}]; if (q && d) { q.x = d.x; q.z = d.z; } }`).join(" ");
  const SIG = "(d => d.kind === 'stop' ? 'stop' + d.stop : 'd' + d.design + ':' + (d.reward || ''))";
  /* 17.16 after the c37dd08 fix: once the friend's page is back in the room it first plays the run so far without drawing it
     (RS.cu), then its hero comes back. Back together means: catch-up over, the friend's own seat live on both pages, both pages
     drawing the same run (heroes, room), and no desync or error on either. */
  async function backTogether(pages, tag) {
    const st = { phase: "rejoin" };
    try {
      /* co-op heroes carry no seat number (g.ps[0] is the host's, g.ps[1] the friend's), so: both heroes in the run on both pages,
         the friend's page past its catch-up, and the host holding the friend's slot again */
      await until(async () => (await rs(pages[1], "RS.on && RS.n === 2 && !RS.cu && RS.me === 1 && g.mode === 'play' && g.ps.length === 2 && g.ps.every(q => !q.dead)")) &&
        (await rs(pages[0], "RS.on && g.ps.length === 2 && g.ps.every(q => !q.dead) && !!RS.dropF && RS.dropF.every(x => x === Infinity)")), 90000, tag + ": the friend's hero back on both pages");
      st.phase = "compare";
      const r = await L.at(pages, null, "({ ps: g.ps.map(q => [Math.round(q.x * 10), Math.round(q.z * 10), Math.round(q.hp)]), room: g.roomN | 0, scene: g.scene, gold: g.gold })", tag + " back together");
      const hh = await Promise.all(pages.map((P) => L.J(P, "({ me: RS.me, f: RS.f, desync: RS.desync | 0, err: RS.err || '', rj: RS.rjLog || null })").catch(() => null)));
      return { ok: !!(r && r.same) && hh.every((x) => x && !x.desync && !x.err) && hh[1].me === 1, same: r && r.same, rec: r && r.recs, pages: hh };
    } catch (e) {
      const DUMP = "({ on: !!RS.on, cu: !!RS.cu, me: RS.me, n: RS.n, f: RS.f | 0, dropF: RS.dropF ? RS.dropF.map(x => x === Infinity ? 'in' : x) : null, rj: RS.rj ? JSON.stringify(RS.rj).slice(0, 200) : null, rjLog: RS.rjLog ? { f: RS.rjLog.f, n: RS.rjLog.n } : null, desync: RS.desync | 0, err: (RS.err || '').slice(0, 120), lobbyMsg: (RS.lobbyMsg || '').slice(0, 120), mode: g.mode, ps: g.ps.map(q => [q.seat, !!q.dead, !!q.down, Math.round(q.hp)]) })";
      const dump = await Promise.all(pages.map((P) => L.J(P, DUMP).catch((e2) => String(e2).slice(0, 100))));
      return { ok: false, phase: st.phase, err: String(e).slice(0, 200), host: dump[0], friend: dump[1] };
    }
  }
  const look = (P) => L.J(P, `({ roomN: g.roomN | 0, came: g.scene === 'area' ? 'd' + g.areaPlan[g.areaStep | 0] + ':' + (g.reward || '') : '', doors: (g.rdoors || []).map(${SIG}), scene: g.scene,
    f: RS.f, desync: RS.desync | 0, err: RS.err || '', drop: RS.dropF.map(x => x === Infinity ? 'in' : 'out').join(','), ps: g.ps.length, on: !!RS.on, self: !!RS.selfDropped })`);
  const same = (xs, k) => xs.every((x) => JSON.stringify(x[k]) === JSON.stringify(xs[0][k]));
  const answerPicks = async (pages, coop) => { for (const [i, P] of pages.entries()) await L.pilot(P, { pick: i % 3, stay: true, hold: true, buy: -1, coop: !!coop }); };
  const wonRoom = async (pages, z, coop) => {
    await script(pages, `g.ui = null; for (const h of g.ps) { h.maxHp = h.hp = 5000; h.down = false; } g.areaPlan = [0, 1, 2]; g.areaLen = 3; g.areaStep = 0; enterArea('${z}', 0); g.countT = 0;`, "fight");
    for (let k = 0; k < 16; k++) {
      await script(pages, "for (const e of g.enemies) if (!e.dead && !(e.spawnT > 0)) kill(e);", "kill");
      if ((await Promise.all(pages.map((P) => rs(P, "g.roomDone")))).every(Boolean)) break;
    }
    await answerPicks(pages, coop);
    await until(async () => (await Promise.all(pages.map((P) => rs(P, "!!(g.rdoors && g.rdoors.length) && !g.ui")))).every(Boolean), 45000, "doors open");
    await L.stopPilots(pages);
    await script(pages, "g.ps.forEach((q, i) => { q.x = (i - 1) * 0.7; q.z = 0; });", "away");
  };
  const cut = (P, on) => L.net(P, { down: on, deaf: on });
  const toLobby = async (P) => { await P.click("#friendsBtn"); await P.click("#onlineBtn"); };
  const join = async (B, code) => {
    await L.lobbyBtn(B, /^Join with a code$/);
    await B.fill("#lobbyBody input", String(code));
    await L.lobbyBtn(B, /^Join$/);
  };
  const screenText = (P) => P.evaluate(() => { const vis = [...document.querySelectorAll(".screen")].filter((s) => !s.classList.contains("hidden") && getComputedStyle(s).display !== "none").map((s) => s.id);
    const t = (id) => (document.getElementById(id) || { textContent: "" }).textContent.replace(/\s+/g, " ").trim().slice(0, 160);
    return { screens: vis, lobby: t("lobbyBody"), hud: t("mwHud"), hint: t("hint"), banner: t("banner"), mode: window.__T.g.mode }; });

  try {
    if (PARTS.includes("vote")) {
      /* ================= 08.07: a voter's link drops during a pending vote ================= */
      L.section("08.07 PvPvE, 3 browsers, link drop mid-vote");
      const R = await L.room(3, /Match: PvPvE/, { labels: ["P1-v", "P2-v", "P3-v"] });
      await R.start(1022);
      const pages = R.pages;
      await answerPicks(pages);
      await until(async () => (await Promise.all(pages.map((P) => rs(P, "!g.ui")))).every(Boolean), 60000, "opening picks");
      await L.stopPilots(pages);
      L.aid("scripted step: the shared run's first Barrage Hall room is entered and its foes killed, heroes made sturdy (door-votes-online's wonRoom)");
      await wonRoom(pages, "bullet");
      const r0 = await Promise.all(pages.map(look));
      check("08.07", "all three browsers see the same doors of the one shared run", same(r0, "doors") && r0[0].doors.length >= 2, r0);
      L.aid("scripted step: P1 stands in door A and P2 in door B; P3 does not vote");
      await script(pages, STAND([[0, 0], [1, 1]]), "two votes");
      await sleep(1500);
      const r05 = await Promise.all(pages.map(look));
      check("08.07", "P1 A, P2 B, P3 not voting: 1-1 of 3, every browser waits", r05.every((x) => x.roomN === r0[0].roomN), r05);
      await shot(pages[2], "08.07-p3-before-cut");
      L.aid("lab link cut: P3's browser sends and hears nothing for 10 s");
      await cut(pages[2], true);
      await sleep(5000);
      const mid = await Promise.all(pages.map(screenText));
      note("screens 5 s into P3's cut", mid);
      await shot(pages[0], "08.07-p1-during-cut");
      await sleep(5000);
      await cut(pages[2], false);
      const f0 = await L.frame(pages);
      await until(async () => (await Promise.all(pages.map(settled))).every((x) => x > f0 + 30), 60000, "back in step");
      const r1 = await Promise.all(pages.map(look));
      check("08.07", "after 10 s cut off P3 is back in the same pending vote: seat held, nothing taken meanwhile, all in step", r1.every((x) => x.roomN === r0[0].roomN && x.drop === "in,in,in" && !x.desync && !x.err), r1);
      L.aid("scripted step: P3 stands in door B");
      await script(pages, STAND([[2, 1]]), "P3 votes");
      await until(async () => (await Promise.all(pages.map((P) => rs(P, "(g.roomN | 0) !== " + r0[0].roomN + " && g.trans <= 0")))).every(Boolean), 30000, "door taken").catch(() => null);
      await sleep(1000);
      const r2 = await Promise.all(pages.map(look));
      check("08.07", "P3's vote makes 2-1 for door B: that door is taken once, on all three browsers", r2.every((x) => x.came === r0[0].doors[1] && x.roomN === r0[0].roomN + 1), { doors: r0[0].doors, r2 });
      const h = await L.health(pages);
      check("08.07", "no desync, no error, no page error, nobody dropped", L.healthy(h) && r2.every((x) => x.drop === "in,in,in"), h);
      await Promise.all(pages.map((P, i) => shot(P, "08.07-p" + (i + 1) + "-after")));
      await L.closeAll();
    }

    if (PARTS.includes("grace")) {
      /* ================= 17.16 a: co-op, 5 s cut (inside the hold) ================= */
      L.section("17.16 co-op: cut inside and beyond the hold");
      let R = await L.room(2, /Match: Co-op/, { labels: ["H-g", "G-g"] });
      await R.start(1701, /^Start Level 1/);
      let pages = R.pages;
      await answerPicks(pages, true);
      await until(async () => (await Promise.all(pages.map((P) => rs(P, "!g.ui && g.scene === 'hub'")))).every(Boolean), 60000, "opening picks");
      await L.pilot(pages[0], { coop: true, pick: 0, buy: -1, route: "crawl" });
      await L.pilot(pages[1], { coop: true, pick: 1, buy: -1, route: "crawl" });
      await L.medic(pages);
      await sleep(20000);   /* a run well under way, not its first seconds */
      /* short cuts inside the 8 s co-op hold (rbHold(8000) on the last message): 3 s, then 5 s */
      const shortCut = async (secs) => {
        const before = await Promise.all(pages.map(look));
        L.aid(`lab link cut: the friend's browser sends and hears nothing for ${secs} s (the co-op hold on the last message is 8 s)`);
        /* a look only, on the host: how long the friend's room slot has been marked gone, whether its link changed, its last message */
        await pages[0].evaluate(() => { const S = window.__NET.S, RS = window.__RS; window.__dg = []; const t0 = performance.now(); clearInterval(window.__dgT);
          window.__dgT = setInterval(() => { const sl = S.gs[RS.pk ? RS.pk[1] : 1] || S.gs.find(Boolean); const n = performance.now();
            window.__dg.push([Math.round(n - t0), sl ? (sl.goneAt ? Math.round(n - sl.goneAt) : 0) : -1, sl && RS.peerOf ? sl.peer === RS.peerOf[1] : null, RS.lastMsg ? Math.round(n - RS.lastMsg[1]) : null, RS.dropF ? (RS.dropF[1] === Infinity ? 'in' : 'out') : null, RS.byeFrom ? !!RS.byeFrom[1] : null]); }, 250); });
        /* nothing else touches the pages during the cut, so it lasts what it says (a screenshot on this machine can take seconds) */
        const c0 = Date.now(); await cut(pages[1], true); await sleep(secs * 1000); await cut(pages[1], false); const cutMs = Date.now() - c0;
        const mid = await Promise.all(pages.map(screenText));
        await shot(pages[0], `17.16-host-after-${secs}s-cut`); await shot(pages[1], `17.16-friend-after-${secs}s-cut`);
        await sleep(6000);
        const after = await Promise.all(pages.map(look));
        const dg = await pages[0].evaluate(() => { clearInterval(window.__dgT); return window.__dg.filter((x, i, a) => i === 0 || JSON.stringify(x.slice(1)) !== JSON.stringify(a[i - 1].slice(1)) || i === a.length - 1); });
        note(`${secs} s cut, host's view of the friend [ms since the cut, slot gone for ms, same link, ms since last message, seat, bye]`, dg);
        const both = after.every((x) => x.on && x.drop === "in,in" && !x.desync && !x.err);
        let sameRun = null;
        if (both) { const r = await L.at(pages, null, "({ ps: g.ps.map(q => [Math.round(q.x * 10), Math.round(q.z * 10), Math.round(q.hp)]), room: g.roomN | 0, scene: g.scene })", `after ${secs} s cut`).catch(() => null); sameRun = r && r.same; }
        note(`${secs} s cut`, { cutMs, before, screensJustAfter: mid, after, sameRun });
        check("17.16", `a ${secs} s cut inside the 8 s hold: both browsers carry on together afterwards, the friend kept, the same run, no desync`, both && sameRun, { after, sameRun });
        return both;
      };
      const kept2 = await shortCut(2);
      const kept3 = kept2 ? await shortCut(3) : false;
      const kept5 = kept3 ? await shortCut(5) : false;
      {
        /* a fresh room for the beyond-the-hold part, with no test aid that changes the game (no medic, no pilots playing): a friend who
           rejoins plays the run again from its start, so a heal or step made by a test hook only on the old pages would not be in it */
        await L.closeAll();
        R = await L.room(2, /Match: Co-op/, { labels: ["H-g2", "G-g2"] });
        await R.start(1703, /^Start Level 1/);
        pages = R.pages;
        await answerPicks(pages, true);
        await until(async () => (await Promise.all(pages.map((P) => rs(P, "!g.ui && g.scene === 'hub'")))).every(Boolean), 60000, "opening picks");
        await L.stopPilots(pages);
        await sleep(3000);
      }
      /* ================= 17.16 b: 12 s cut (beyond the hold) ================= */
      L.aid("lab link cut: the friend's browser sends and hears nothing for 12 s");
      await cut(pages[1], true); await sleep(10000);
      const b1 = await Promise.all(pages.map(screenText));
      const b1l = await Promise.all(pages.map((P) => look(P).catch(() => null)));
      await sleep(2000);
      await cut(pages[1], false);
      await shot(pages[0], "17.16-host-after-12s-cut"); await shot(pages[1], "17.16-friend-after-12s-cut");
      await sleep(4000);
      const b2 = await Promise.all(pages.map((P) => look(P).catch(() => null)));
      const b2s = await Promise.all(pages.map(screenText));
      note("12 s cut", { during: { screens: b1, look: b1l }, after: { look: b2, screens: b2s } });
      const hostOn = b2[0] && b2[0].on && b2[0].drop === "in,out";
      const friendTold = b2s[1].mode !== "play" || (b2[1] && (b2[1].self || !b2[1].on));
      check("17.16", "a 12 s cut beyond the hold: the host carries on alone with the friend let go, and the friend's page leaves the run (not stuck in a frozen game)", hostOn && friendTold, { host: b2[0], friend: b2[1], friendScreen: b2s[1] });
      /* can the friend come back by the room code? */
      await L.stopPilots([pages[1]]);
      await ev(pages[1], "toMenu && g.mode === 'play' && toMenu(); 1").catch(() => null);
      await sleep(800);
      let rejoin = "not tried";
      try { await toLobby(pages[1]); await join(pages[1], R.code); rejoin = await until(async () => (await rs(pages[1], "RS.on && RS.n === 2")) ? "back in the run" : "", 60000, "rejoin").catch(async () => "no: " + (await L.lobbyText(pages[1])).replace(/\s+/g, " ").slice(0, 160)); } catch (e) { rejoin = "error: " + String(e).slice(0, 160); }
      note("friend tries the room code after being let go", rejoin);
      check("17.16", "after being let go the friend can join the running co-op run again by its code", rejoin === "back in the run", rejoin);
      if (rejoin === "back in the run") { const bt = await backTogether(pages, "after the 12 s cut"); note("back together after the 12 s cut", bt);
        check("17.16", "after the 12 s cut the friend's own hero is back in the same run on both browsers, with no desync", bt.ok, bt); }
      await shot(pages[1], "17.16-friend-rejoin");
      let h = await L.health([pages[0]]);
      check("17.16", "the host's page has no error and no desync through it all", L.healthy(h), h);
      await L.closeAll();

      /* ================= 17.16 c: the friend's page refreshed, then the host's ================= */
      L.section("17.16 co-op: refresh either side");
      R = await L.room(2, /Match: Co-op/, { labels: ["H-r", "G-r"] });
      await R.start(1702, /^Start Level 1/);
      pages = R.pages;
      await answerPicks(pages, true);
      await until(async () => (await Promise.all(pages.map((P) => rs(P, "!g.ui && g.scene === 'hub'")))).every(Boolean), 60000, "opening picks");
      await L.stopPilots(pages);
      await sleep(2000);
      L.aid("none: the friend's page is refreshed for real");
      await L.reload(pages[1]);
      await sleep(10000);
      const c1 = await Promise.all(pages.map((P) => look(P).catch(() => null)));
      const c1s = await Promise.all(pages.map(screenText));
      note("10 s after the friend's refresh", { look: c1, screens: c1s });
      check("17.16", "after the friend's refresh the host's run carries on (the friend let go once the hold runs out)", c1[0] && c1[0].on && c1[0].drop === "in,out" && !c1[0].desync, c1[0]);
      let rj = "not tried";
      try { await toLobby(pages[1]); await join(pages[1], R.code); rj = await until(async () => (await rs(pages[1], "RS.on && RS.n === 2")) ? "back in the run" : "", 60000, "rejoin").catch(async () => "no: " + (await L.lobbyText(pages[1])).replace(/\s+/g, " ").slice(0, 160)); } catch (e) { rj = "error: " + String(e).slice(0, 160); }
      note("friend tries the room code after its refresh", rj);
      check("17.16", "after its refresh the friend can join the running co-op run again by its code", rj === "back in the run", rj);
      if (rj === "back in the run") { const bt = await backTogether(pages, "after the friend's refresh"); note("back together after the refresh", bt);
        check("17.16", "after its refresh the friend's own hero is back in the same run on both browsers, with no desync", bt.ok, bt); }
      await shot(pages[1], "17.16-friend-after-refresh");
      L.aid("none: the host's page is refreshed for real");
      await L.reload(pages[0]);
      await sleep(10000);
      const c2s = await Promise.all(pages.map(screenText));
      const c2 = await Promise.all(pages.map((P) => look(P).catch(() => null)));
      note("10 s after the host's refresh", { look: c2, screens: c2s });
      await shot(pages[1], "17.16-friend-after-host-refresh");
      check("17.16", "after the host's refresh the friend's page leaves the run instead of freezing in it", c2s[1].mode !== "play" || (c2[1] && !c2[1].on), { friend: c2[1], screen: c2s[1] });
      h = await L.health(pages);
      note("page errors", h);
      check("17.16", "no page error on either browser", pages.every((P) => P.errors.length === 0), pages.map((P) => P.errors.slice(-2)));
      await L.closeAll();
    }
  } catch (e) {
    check("run", "the run finished without a test error", false, String((e && e.stack) || e));
    for (const P of L.pages) { try { await shot(P, "zz-stuck-" + P.label); } catch (e2) { /* closed */ } }
  }
  const bad = await L.finish("b-votes");
  process.exit(bad ? 1 : 0);
})();
