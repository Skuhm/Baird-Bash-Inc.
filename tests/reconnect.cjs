// Reconnect during a visit (MULTIPLAYER.md invasion contract: "Restore the correct world even if ... a player reconnects during
// the visit"). Two game clients (index.html in jsdom over net-lab's simulated network) start a campaign Duel; the guest buys a
// Visitor Pass and invades the host's live run; then the link between them is cut for 12 seconds, longer than the 8 seconds after
// which a seat used to be dropped (which knocks that hero out of a campaign match). Both screens must say who they are waiting
// for, nobody may be dropped, and once the link is back both clients must carry on in step with the visitor still in the host's
// run, then the retreat must bring the guest home on both clients. No pilot: the test only presses the game's own commands.
// Usage: NODE_PATH=<node_modules with jsdom, three@0.128> node tests/reconnect.cjs
"use strict";
const path = require("path");
const file = process.env.BUILD || path.join(__dirname, "..", "index.html");
const { setLink, useProfile, sleep, until } = require("./net-lab.cjs");
const { rs, J, host, join, lobbyBtn } = require("./mw-lab.cjs");
const checks = [];
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "ok   " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 600))); };
const hudText = (P) => (P.w.document.getElementById("mwHud") || { textContent: "" }).textContent;

(async () => {
  /* Testing 1 Round 5: the profile goes on the peer labels this test plays with (setLink(profile) with one argument set nothing) */
  const NETP = useProfile(["host", "guest"], { lat: 40, jitter: 8, loss: 0 }, "steady");
  const A = await host(file, "host");
  const B = await join(file, "guest", A.ev("window.__NET.S.code"));
  await until(() => A.ev("window.__NET.S.gs.filter(Boolean).length") === 1, 30000, "host sees guest");
  A.ev("window.__RB.seed = 4242");
  lobbyBtn(A, /^Start/);
  const two = [A, B];
  await until(() => two.every((P) => rs(P, "RS.on && !!RS.mw && RS.n === 2")), 30000, "duel on");
  /* the same test aid on both clients at the same step: a wallet, sturdy heroes and the shop (run 0 is the host's, run 1 the guest's) */
  const atBoth = (src) => {
    const f = Math.max(...two.map((P) => rs(P, "RS.f"))) + 90;
    for (const P of two) P.ev(`(() => { const A = (window.__RB.atF = window.__RB.atF || {}), prev = A[${f}]; A[${f}] = () => { if (prev) prev(); ${src} }; })()`);
    return f;
  };
  const past = (f) => until(() => two.every((P) => rs(P, "Math.min(RS.f, MW.ok)") > f + 4), 60000, "step " + f);
  const picks = async () => {
    for (let k = 0; k < 40; k++) {
      let any = false;
      for (const P of two) if (rs(P, "g.ui === 'pick' && !!g.choices && !RS.cq.length")) { any = true; P.ev("window.__RS.cq.push(['k', 0, g.pickSer | 0])"); }
      if (!any) return;
      await sleep(600);
    }
  };
  await picks();
  await past(atBoth("for (const q of g.ps) if (q.seat >= 0) q.maxHp = q.hp = 5000; g.gold = 100; g.ui = null; openShop();"));
  B.ev("window.__RS.cq.push(['T', 0, 0])");
  await until(() => rs(B, "(RS.lp.mwBag || [])[0] === 1"), 15000, "guest buys a pass");
  for (const P of two) P.ev("window.__RS.cq.push(['x', 0, 0])");
  await sleep(1500);
  await picks();
  await past(atBoth("g.ui = null; enterArea(g.mwW === 0 ? 'vault' : 'swarm', 0); g.countT = 0;"));
  await sleep(1500);
  B.ev("window.__RS.cq.push(['V', 0, 0])");
  await until(() => two.every((P) => J(P, "RS.T.mwWho()[1].w") === 0) && rs(B, "RS.wid") === 0, 30000, "guest in the host's run");
  check("the guest invades the host's run on a Visitor Pass (both clients agree)", true);

  /* cut the link for 12 seconds */
  setLink("host", "guest", { down: true });
  await sleep(4000);
  const during = two.map((P) => ({ hud: hudText(P), drop: J(P, "RS.dropF.map(x => x === Infinity ? 'in' : x)") }));
  check("while the link is down both screens say they are waiting, with the seconds left", /Waiting for Orange to reconnect · \d+s|Waiting for .* to reconnect/.test(during[0].hud) && /Waiting for the connection · \d+s/.test(during[1].hud), during.map((d) => d.hud.slice(-160)));
  await sleep(8000);
  const late = two.map((P) => J(P, "({ on: RS.on, drop: RS.dropF.map(x => x === Infinity ? 'in' : x), out: [...RS.T.mwState().out.keys()] })"));
  check("12 seconds without a link: nobody was dropped or knocked out", late.every((x) => x.on && x.drop.join() === "in,in" && !x.out.length), late);
  setLink("host", "guest", { down: false });
  const f0 = Math.max(...two.map((P) => rs(P, "RS.f")));
  await until(() => two.every((P) => rs(P, "Math.min(RS.f, MW.ok)") > f0 + 240), 60000, "both carry on after the link is back");
  const after = two.map((P) => J(P, "({ who: RS.T.mwWho().map(x => x.w), wid: RS.wid, desync: RS.desync | 0, err: RS.err || '', drop: RS.dropF.map(x => x === Infinity ? 'in' : x) })"));
  check("after the link comes back both clients carry on in step, the guest still in the host's run", after.every((x) => x.who.join() === "0,0" && x.desync === 0 && !x.err && x.drop.join() === "in,in") && after[1].wid === 0, after);
  B.ev("window.__RS.cq.push(['R', 0, 0])");
  await until(() => two.every((P) => J(P, "RS.T.mwWho()[1].w") === 1) && rs(B, "RS.wid") === 1, 30000, "guest home");
  const home = two.map((P) => J(P, "({ desync: RS.desync | 0, bag: RS.T.peek(1, () => g.p.mwBag.join('')) })"));
  check("the retreat brings the guest home on both clients, the pass spent once, still in step", home.every((x) => x.desync === 0 && x.bag === "0000"), home);
  { const nr = NETP.report(); console.log("network links: " + JSON.stringify(nr.stats)); check("network profile " + JSON.stringify(NETP.o) + " in force on every link the test used (no traffic on the default link; simulated losses " + Object.values(nr.stats).reduce((a, x) => a + x.lost, 0) + ")", nr.ok, nr); }
  for (const P of two) P.close();
  const bad = checks.filter((x) => !x).length;
  console.log(bad ? bad + " of " + checks.length + " checks failed" : "all " + checks.length + " checks passed");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
