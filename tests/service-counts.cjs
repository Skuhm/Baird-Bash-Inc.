// Task 18: how many of each Node kind a generated solo game map holds (CampaignMap.forGame), per bracket, over many seeds.
// Run: node tests/service-counts.cjs [seeds]   (default 200). Prints min/median/max per map. No browser or jsdom needed.
// Service Node counts per generated solo game map (CampaignMap.forGame), by bracket, over many seeds. Generated = placed on the map;
// reachable here = on at least one legal path from Start (every generated Node is checked). Read-only; uses the repo's campaign-map.js.
const M = require(require('path').join(__dirname, '..', 'campaign-map.js'));
const SEEDS = +(process.argv[2] || 200);
const out = {};
for (const wins of [0, 2, 4, 6, 8, 10]) {
  const per = {};
  for (let s = 1; s <= SEEDS; s++) {
    const map = M.forGame({ seed: s * 7919, wins, runId: 'c' + s }).cm.map;
    const ids = Object.keys(map.nodes);
    // reachability from start through links
    const st = map.start || ids.find(i => map.nodes[i].kind === 'start');
    const seen = new Set([st]); const q = [st];
    while (q.length) { const n = map.nodes[q.shift()]; for (const t of (n.links || n.next || [])) if (!seen.has(t)) { seen.add(t); q.push(t); } }
    const cnt = {};
    for (const id of ids) { const k = map.nodes[id].kind; cnt[k] = cnt[k] || [0, 0]; cnt[k][0]++; if (seen.has(id)) cnt[k][1]++; }
    for (const k in cnt) { (per[k] = per[k] || { g: [], r: [] }); per[k].g.push(cnt[k][0]); per[k].r.push(cnt[k][1]); }
  }
  const rng = a => { const b = a.slice().sort((x, y) => x - y); return [b[0], b[Math.floor((b.length - 1) / 2)], b[b.length - 1]]; };
  out[wins] = Object.fromEntries(Object.entries(per).map(([k, v]) => [k, { generated: rng(v.g), reachable: rng(v.r), mapsWith: v.g.filter(x => x > 0).length }]));
}
console.log(JSON.stringify({ seeds: SEEDS, note: 'min/median/max per map; mapsWith counts maps with at least one (missing kinds count 0 only on maps that have them)', out }, null, 1));
