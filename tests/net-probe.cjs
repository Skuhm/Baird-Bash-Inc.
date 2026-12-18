// Quick probe of how online PvP feels on a simulated connection: input response, smoothness,
// corrections and traffic. Works on any build with the Online PvP dialog.
// Usage: NODE_PATH=<node_modules with jsdom, three@0.128> node tests/net-probe.cjs [index.html] [one-way ms] [jitter ms] [loss 0-1]
"use strict";
const path = require("path");
const { NET, startMatch, sleep, until } = require("./net-lab.cjs");
const file = process.argv[2] || path.join(__dirname, "..", "index.html");
const LAT = +(process.argv[3] || 60),
  JIT = +(process.argv[4] || 10),
  LOSS = +(process.argv[5] || 0);

(async () => {
  NET.base = { lat: LAT, jitter: JIT, loss: LOSS };
  const { pages } = await startMatch(file, process.env.MODE || "shared");
  const [H, G] = pages;
  const sess = (P) => P.ev("Online.session");
  // wait out the 3 s countdown
  await until(() => sess(H).state.t > 200, 8000, "countdown");
  const me = () => {
    const c = sess(G),
      g = G.w.__T.g;
    return g.ps.find((m) => m.vsId === c.index);
  };
  const auth = () => sess(H).state.fighters[sess(G).index];
  // 1) input response: flip direction and time how long until the guest sees its own hero turn around
  const flips = [];
  for (let k = 0; k < 6; k++) {
    const dir = k % 2 ? -1 : 1;
    G.w.__T.input.moveX = dir;
    G.w.__T.input.moveY = 0;
    const t0 = Date.now(),
      x0 = me().x;
    let seen = null,
      prev = x0;
    while (Date.now() - t0 < 1200) {
      await sleep(4);
      const x = me().x;
      if (seen === null && (x - x0) * dir > 0.02) seen = Date.now() - t0;
      prev = x;
    }
    flips.push(seen);
  }
  G.w.__T.input.moveX = 0;
  // 2) smoothness: per-frame steps of the opponent and own hero while the host walks in circles
  const steps = { own: [], rival: [] };
  let lastOwn = null,
    lastRival = null,
    corr = 0;
  const t1 = Date.now();
  G.w.__T.input.moveY = 1;
  let a = 0;
  while (Date.now() - t1 < 4000) {
    a += 0.05;
    H.w.__T.input.moveX = Math.cos(a);
    H.w.__T.input.moveY = Math.sin(a);
    G.w.__T.input.moveX = Math.sin(a * 0.7);
    await sleep(16);
    const g = G.w.__T.g,
      c = sess(G);
    const own = g.ps.find((m) => m.vsId === c.index),
      riv = g.ps.find((m) => m.vsId !== c.index);
    if (own && lastOwn) steps.own.push(Math.hypot(own.x - lastOwn[0], own.z - lastOwn[1]));
    if (riv && lastRival) steps.rival.push(Math.hypot(riv.x - lastRival[0], riv.z - lastRival[1]));
    if (own) lastOwn = [own.x, own.z];
    if (riv) lastRival = [riv.x, riv.z];
  }
  H.w.__T.input.moveX = H.w.__T.input.moveY = 0;
  G.w.__T.input.moveX = G.w.__T.input.moveY = 0;
  await sleep(600);
  const st = (v) => {
    v = v.filter((x) => x !== null);
    const m = v.reduce((s, x) => s + x, 0) / v.length,
      sd = Math.sqrt(v.reduce((s, x) => s + (x - m) ** 2, 0) / v.length);
    return { mean: +m.toFixed(3), sd: +sd.toFixed(3), max: +Math.max(...v).toFixed(3), cv: +(sd / m).toFixed(2) };
  };
  const end = { guest: [me().x, me().z].map((x) => +x.toFixed(2)), host: [auth().x, auth().z].map((x) => +x.toFixed(2)) };
  console.log(
    JSON.stringify(
      {
        link: { oneWayMs: LAT, jitterMs: JIT, loss: LOSS },
        inputResponseMs: flips,
        ownStepPerFrame: st(steps.own),
        rivalStepPerFrame: st(steps.rival),
        settled: end,
        traffic: NET.stats,
        errors: pages.flatMap((P) => P.errors).slice(0, 5),
      },
      null,
      1,
    ),
  );
  for (const P of pages) P.close();
  process.exit(0);
})().catch((e) => {
  console.log("FATAL " + (e.stack || e));
  process.exit(1);
});
