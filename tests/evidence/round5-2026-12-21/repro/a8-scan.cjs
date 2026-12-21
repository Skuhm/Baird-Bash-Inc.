const { makePage } = require("/home/user/baird-bash-inc./tests/net-lab.cjs");
(async () => {
  const P = await makePage("/home/user/baird-bash-inc./index.html", "a8scan");
  const r = P.ev(`(() => { const miss = { nextShop: 0, laterShop: 0, noShop: 0, closet: 0 }, ex = [];
    for (let k = 0; k < 256; k++) { const R = CampaignMap.forGame({ runId: 'scan-' + k, wins: META.wins, secrets: m => secPlan(m) });
      const kind = i => R.stops[i] && R.stops[i].t, nextHas = i => stopNextOf(R, i).some(j => kind(j) === 'merchant');
      const reach = i => { const seen = new Set(), todo = stopNextOf(R, i).slice(); while (todo.length) { const j = todo.shift(); if (seen.has(j) || !R.stops[j]) continue; seen.add(j); if (kind(j) === 'merchant') return true; todo.push(...stopNextOf(R, j)); } return false; };
      const asg = R.stops.map((s, i) => i).filter(i => kind(i) === 'stretch');
      const f = { nextShop: asg.find(i => nextHas(i)), laterShop: asg.find(i => !nextHas(i) && reach(i)), noShop: R.stops.map((s, i) => i).find(i => kind(i) !== 'chair' && !reach(i) && stopNextOf(R, i).length), closet: R.stops.map((s, i) => i).find(i => kind(i) === 'merchant') };
      for (const w in f) if (f[w] === undefined) { miss[w]++; if (ex.length < 3) ex.push(['scan-' + k, w, R.stops.map(s => s.t[0]).join('')]); } }
    return JSON.stringify({ routes: 256, missing: miss, examples: ex }); })()`);
  console.log(r); P.close(); process.exit(0);
})();
