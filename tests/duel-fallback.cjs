// Regression (MULTIPLAYER.md evidence list, BBI-Claude-Tasks.md Task 1): a campaign Duel must never fall back to the old quick
// fight. It fails if Duel starts practice, starts the old wave battle (Battle: two 36-HP foes, three 42-HP foes, a 145-HP boss on
// one floor), or forces the old showdown at 180 seconds. It also fails if the old quick-fight dialog still offers players a Duel.
// Two game clients (index.html in jsdom, net-lab's simulated network) join by room code with bots off; each hero is played by the
// test pilot for a little over three minutes of game time.
// Usage: NODE_PATH=<node_modules with jsdom, three@0.128> node tests/duel-fallback.cjs
"use strict";
const path = require("path");
const file = process.env.BUILD || path.join(__dirname, "..", "index.html");
const { setLink, useProfile, makePage, sleep, until } = require("./net-lab.cjs");
const { rs, J, host, join, lobbyBtn, pilot, medic } = require("./mw-lab.cjs");
const checks = [];
const check = (name, ok, info) => { checks.push(ok); console.log((ok ? "ok   " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 600))); };

(async () => {
  /* Testing 1 Round 5: the profile goes on the peer labels this test plays with (setLink(profile) with one argument set nothing) */
  const NETP = useProfile(["menu", "host", "guest"], { lat: 50, jitter: 10, loss: 0.01 }, "normal");
  /* the old quick-fight dialog offers no Duel to players */
  const P0 = await makePage(file, "menu");
  const opts = [...P0.w.document.querySelectorAll("#netMode option")].map((o) => ({ v: o.value, hidden: o.hidden, disabled: o.disabled, sel: o.selected }));
  check("the old quick-fight dialog offers players no Duel, and opens on Arena", opts.filter((o) => o.v === "duel").every((o) => o.hidden && o.disabled) && opts.find((o) => o.sel).v === "arena", opts);
  P0.close();

  const A = await host(file, "host");
  check("Play with Friends! > PvP campaign · online opens a room with Duel picked", /Match: Duel/.test(A.ev("document.getElementById('lobbyBody').textContent")));
  const B = await join(file, "guest", A.ev("window.__NET.S.code"));
  await until(() => A.ev("window.__NET.S.gs.filter(Boolean).length") === 1, 30000, "host sees guest");
  A.ev("window.__RB.seed = 1022");
  lobbyBtn(A, /^Start/);
  const two = [A, B];
  await until(() => two.every((P) => rs(P, "RS.on && !!RS.mw && RS.n === 2")), 30000, "duel on");
  const start = two.map((P) => J(P, "{ scene: g.scene, practice: g.practice || null, ui: g.ui, kind: g.pickKind || null, quick: !!(typeof Online !== 'undefined' && Online.session && Online.session.state) }"));
  check("the duel starts at the campaign crossroads with the Inspiration pick, not practice or the quick fight", start.every((s) => s.scene === "hub" && !s.practice && s.ui === "pick" && s.kind === "insp" && !s.quick), start);
  await medic(two, [0, 1]);
  const pa = pilot(A, { pick: 0, route: "swarm", buy: -1, rewards: ["charm", "level", "bless", "gold"] });
  const pb = pilot(B, { pick: 1, route: "crawl", buy: -1, rewards: ["level", "bless", "heart"] });
  await until(() => two.every((P) => rs(P, "Math.min(RS.f, MW.ok)") > 190 * 60), 420000, "190 seconds of game time");
  const st = two.map((P) => J(P, `{ sec: Math.round(Math.min(RS.f, MW.ok) / 60), fin: !!MW.fin, final: !!g.mwFinal, res: !!MW.res, fz: MW.ws.map(W => W.fin), watch: window.__watch,
    quick: !!(typeof Online !== 'undefined' && Online.session && Online.session.state), scenes: MW.ws.map(W => W.i), desync: RS.desync | 0,
    foes: g.enemies.filter(e => !e.dead).map(e => e.type).slice(0, 8), scene: g.scene, area: g.area || null }`));
  check("after more than 3 minutes: no showdown or final fight was forced and the match is still undecided", st.every((x) => x.sec > 185 && !x.fin && !x.final && !x.res), st);
  check("after more than 3 minutes: no practice, no old wave battle, no quick-fight state on either client", st.every((x) => x.watch.practice === 0 && x.watch.battle === 0 && !x.quick), st);
  check("both clients in sync", st.every((x) => x.desync === 0), st);
  await pa.end(); await pb.end();
  { const nr = NETP.report(); console.log("network links: " + JSON.stringify(nr.stats)); check("network profile " + JSON.stringify(NETP.o) + " in force on every link the test used (no traffic on the default link; simulated losses " + Object.values(nr.stats).reduce((a, x) => a + x.lost, 0) + ")", nr.ok, nr); }
  for (const P of two) P.close();
  const ok = checks.length && checks.every(Boolean);
  console.log(ok ? "ALL OK" : "FAILED");
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.log("FAILED threw", e && e.stack); process.exit(1); });
