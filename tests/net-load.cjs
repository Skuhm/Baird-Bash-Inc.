// Host load in a four-player match: time spent in the match rules each tick and in building and sending
// updates, measured inside the host page while four bots fight. jsdom runs slower than a browser, so these
// numbers are an upper bound. Usage: NODE_PATH=<jsdom, three@0.128> node tests/net-load.cjs [mode] [seconds]
"use strict";
const path = require("path");
const { NET, startMatch, sleep, until } = require("./net-lab.cjs");
const mode = process.argv[2] || "shared",
  secs = +(process.argv[3] || 20);
(async () => {
  NET.base = { lat: 60, jitter: 10, loss: 0.02 };
  const { pages } = await startMatch(path.join(__dirname, "..", "index.html"), mode);
  const H = pages[0];
  await until(() => H.ev("Online.session.state.t") > 190, 10000, "countdown");
  H.ev("Online.session.state.fighters.forEach((f) => { f.hp = f.max = 5000; })");
  H.ev(`(() => { const T = window.__load = { tick: [], send: 0, sends: 0, foes: 0, shots: 0 };
    const f = Battle.tick; Battle.tick = function (s, c, a) { const t0 = performance.now(); f(s, c, a);
      T.tick.push(performance.now() - t0); let n = 0, b = 0; for (const w of Object.values(s.worlds)) { n += w.foes.length; b += w.shots.length; }
      T.foes = Math.max(T.foes, n); T.shots = Math.max(T.shots, b); };
    const r = Online.session.room, g = r.send; r.send = function (k, d, o) { const t0 = performance.now(); g.call(r, k, d, o); T.send += performance.now() - t0; T.sends++; }; })()`);
  let on = true;
  const bot = async (P) => {
    while (on) {
      const I = P.w.__T.input, a = Math.random() * 6.3;
      Object.assign(I, { moveX: Math.cos(a), moveY: Math.sin(a), attack: Math.random() < 0.4, shoot: Math.random() < 0.4, dash: Math.random() < 0.05 });
      await sleep(80);
    }
  };
  const runs = pages.map(bot);
  await sleep(secs * 1000);
  on = false;
  await Promise.all(runs);
  const T = H.w.__load, v = T.tick.slice().sort((a, b) => a - b), q = (p) => +v[Math.floor(p * (v.length - 1))].toFixed(3);
  console.log(JSON.stringify({ mode, seconds: secs, ticks: v.length, tickMs: { p50: q(0.5), p99: q(0.99), max: q(1) }, sendMsPerSecond: +(T.send / secs).toFixed(1), sendsPerSecond: Math.round(T.sends / secs), mostFoes: T.foes, mostShots: T.shots, errors: pages.flatMap((P) => P.errors).length }));
  for (const P of pages) P.close();
  process.exit(0);
})();
