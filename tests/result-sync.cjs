// Match results reach every screen (MULTIPLAYER.md "Match result defect", BBI-Claude-Tasks.md Task 1 "missed host results").
// Part 1, the quick arena's network code (Online, which Arena still uses): a match that ends between two display updates shows
//   its result on the host at once, and the guest shows the same result. Host victory, guest victory and a draw. Before the fix,
//   the finished match's resend pushed the host's display deadline forward every pulse, so the host could stay on "7 HP, 2 alive".
// Part 2, the campaign Duel (MW): two clients joined by room code. A run is lost at one chosen step on both clients (a test event
//   that sets the hero's health to 0 through the game's own knock-out), for host victory, guest victory and both at once (a draw).
//   Both clients must show the result screen with the same winner.
// Usage: NODE_PATH=<node_modules with jsdom, three@0.128> node tests/result-sync.cjs
"use strict";
const path = require("path");
const file = process.env.BUILD || path.join(__dirname, "..", "index.html");
const { setLink, useProfile, startMatch, sleep, until } = require("./net-lab.cjs");
const { rs, J, host, join, lobbyBtn } = require("./mw-lab.cjs");
const checks = [];
const check = (name, ok, info) => { checks.push(ok); console.log((ok ? "ok   " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 600))); };

(async () => {
  /* Testing 1 Round 5: the profile goes on the peer labels this test plays with (setLink(profile) with one argument set nothing) */
  const NETP = useProfile(["host", "g1", "mw-host", "mw-guest"], { lat: 40, jitter: 8, loss: 0.01 }, "normal");
  /* ---------- part 1: the quick arena network code ---------- */
  for (const [name, ids, want] of [["host victory", [1], /^P1 wins!$/], ["guest victory", [0], /^P2 wins!$/], ["draw", [0, 1], /^Draw$/]]) {
    const { pages } = await startMatch(file, "duel");
    const [H, G] = pages;
    await until(() => H.ev("Online.session.state.t") > 200 && G.ev("!!Online.session.state"), 20000, "match running");
    /* the match ends just after a display update, so the next update is still ~100 ms away */
    H.ev("(() => { const c = Online.session; c.next = performance.now() + 100; Battle.deaths(c.state, " + JSON.stringify(ids) + "); })()");
    const t0 = Date.now();
    await until(() => H.ev("Online.session.finished") && G.ev("Online.session.finished"), 5000, name + " shown");
    const ms = Date.now() - t0;
    const r = pages.map((P) => ({ end: P.ev("Online.session.state.end"), quit: P.w.document.getElementById("netQuit").textContent, alert: P.w.document.getElementById("netAlert").textContent }));
    check("quick arena code, " + name + ": the host shows the result at once and both screens agree (" + ms + " ms)", ms < 1500 && r.every((x) => want.test(x.end) && x.quit === "Back to title" && x.alert === r[0].alert), r);
    /* the finished match keeps being resent on its own clock and never re-opens the host's screen */
    await sleep(1600);
    check("quick arena code, " + name + ": the host stays on the result while the match is resent", H.ev("Online.session.finished") && H.w.document.getElementById("netQuit").textContent === "Back to title");
    for (const P of pages) P.close();
  }

  /* ---------- part 2: the campaign Duel ---------- */
  const knock = (seats) => `(() => { const RS = window.__RS; const F = Math.ceil((RS.f + 90) / 4) * 4; const A = window.__RB.atF = window.__RB.atF || {}, prev = A[F];
    A[F] = () => { if (prev) prev(); if (${JSON.stringify(seats)}.indexOf(g.p && g.p.seat) >= 0 && !g.p.dead) { g.windLeft = 0; g.p.hp = 0; knockOut(); } }; return F; })()`;
  for (const [name, seats, win] of [["host victory", [1], 0], ["guest victory", [0], 1], ["draw (both runs lost at the same step)", [0, 1], null]]) {
    const A = await host(file, "mw-host");
    const B = await join(file, "mw-guest", A.ev("window.__NET.S.code"));
    await until(() => A.ev("window.__NET.S.gs.filter(Boolean).length") === 1, 30000, "host sees guest");
    lobbyBtn(A, /^Start/);
    const two = [A, B];
    await until(() => two.every((P) => rs(P, "RS.on && !!RS.mw && RS.n === 2")), 30000, "duel on");
    for (const P of two) P.ev("choose(0)");
    await sleep(800);
    /* the same step on both clients: the knock-out runs inside the shared simulation of the named runs */
    const F = A.ev(knock(seats));
    B.ev(knock(seats).replace("Math.ceil((RS.f + 90) / 4) * 4", String(F)));
    await until(() => two.every((P) => rs(P, "RS.fin")), 60000, name + " decided");
    const r = two.map((P) => ({ win: rs(P, "MW.res.win"), title: P.w.document.getElementById("rTitle").textContent, shown: !P.w.document.getElementById("result").classList.contains("hidden"), desync: rs(P, "RS.desync | 0") }));
    const titles = win === null ? r.every((x) => /^Draw!$/.test(x.title)) : /^You win the duel!$/.test(r[win].title) && /wins the duel$/.test(r[1 - win].title);
    check("campaign Duel, " + name + ": both clients show the result screen with the same winner", r.every((x) => x.shown && x.win === win && x.desync === 0) && titles, r);
    const watch = two.map((P) => J(P, "window.__watch"));
    check("campaign Duel, " + name + ": no practice and no old wave battle started", watch.every((w) => w.practice === 0 && w.battle === 0), watch);
    for (const P of two) P.close();
  }
  { const nr = NETP.report(); console.log("network links: " + JSON.stringify(nr.stats)); check("network profile " + JSON.stringify(NETP.o) + " in force on every link the test used (no traffic on the default link; simulated losses " + Object.values(nr.stats).reduce((a, x) => a + x.lost, 0) + ")", nr.ok, nr); }
  const ok = checks.length && checks.every(Boolean);
  console.log(ok ? "ALL OK" : "FAILED");
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.log("FAILED threw", e && e.stack); process.exit(1); });
