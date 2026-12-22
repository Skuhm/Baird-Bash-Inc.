process.env.FLAT_RANGES = "1";
const { lab, sleep } = require("/home/user/baird-bash-inc./tests/rt/lab.cjs");
const { AUDIT } = require("/home/user/baird-bash-inc./tests/rt/sign-audit.cjs");
(async () => {
  const L = await lab({ out: "/home/user/scratch/flatprobe/out2" });
  const P = await L.client("probe-svc", { viewport: { width: 568, height: 320 }, touch: true });
  const ev = (c) => P.evaluate((x) => window.__T.ev(x), c);
  const cnt = async (t) => console.log(t, await P.evaluate(() => window.__flatRanges));
  await cnt("start");
  await ev("SEEN.clear(); localStorage.removeItem('bb_seen'); routeRun(1, { stops: [{ t: 'break', seed: 1, id: 'b1', next: [1] }, { t: 'merchant', next: [2] }, { t: 'rnd', next: [3] }, { t: 'stretch', z: 'crawl', n: 3, next: [4] }, { t: 'chair' }], hub: true, test: true }); if (g.ui === 'pick') choose(0); g.trans = 0; 1");
  await cnt("after routeRun");
  await ev("(() => { if (g.ui) { showScreen(null); g.ui = null; } enterStop(0); g.trans = 0; return 1; })()");
  await sleep(1500); await cnt("after enterStop + 1.5 s");
  const r = await P.evaluate((a) => window.__T.ev(a), AUDIT); await cnt("after AUDIT");
  console.log("audit hint", JSON.stringify(r).slice(0, 300));
  await L.finish("probe"); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
