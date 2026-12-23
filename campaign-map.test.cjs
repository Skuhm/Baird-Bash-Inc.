// node --test campaign-map.test.cjs
// Route rules from BBI-World-Map-Plan.md. Fixture zones and stops live here only, never in the game.
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('./campaign-map.js');

const TABLE = [ // confirmed victories -> stretches, minis, mains (the Chairman is extra)
  [0, 3, 2, 2], [1, 3, 2, 2], [2, 4, 3, 2], [3, 4, 3, 2], [4, 5, 3, 3], [5, 5, 3, 3],
  [6, 6, 4, 3], [7, 6, 4, 3], [8, 7, 4, 4], [9, 7, 4, 4], [10, 8, 5, 4], [11, 8, 5, 4], [57, 8, 5, 4], [1000, 8, 5, 4],
];
const BRACKET_WINS = [0, 2, 4, 6, 8, 10];
const SEEDS = Array.from({ length: 300 }, (_, i) => (i * 2654435761) >>> 0);
const FIGHT = new Set(['mini', 'main', 'chairman']);
const kinds = (map, path) => path.map(id => map.nodes[id].kind);
const count = (map, path, k) => kinds(map, path).filter(x => x === k).length;
// fixtures: made-up zones and bosses, so the route is tested apart from what the game can load today
const FX = { zones: ['fx-a', 'fx-b', 'fx-c', 'fx-d', 'fx-e', 'fx-f', 'fx-g', 'fx-h'], minis: ['fx-m1', 'fx-m2', 'fx-m3', 'fx-m4', 'fx-m5', 'fx-m6'],
  mains: ['fx-b1', 'fx-b2', 'fx-b3', 'fx-b4', 'fx-b5'], chairman: 'fx-chair' };
const FX_STOP = 'fixture-stop';

test('bracket table: exact counts on both sides of every threshold', () => {
  for (const [w, s, mi, ma] of TABLE) {
    const b = M.bracketFor(w);
    assert.deepEqual([b.stretches, b.minis, b.mains, b.chairman], [s, mi, ma, 1], 'wins ' + w);
    assert.equal(b.fights, s + 2, 'fights exceed stretches by two at ' + w);
  }
  for (let i = 1; i < BRACKET_WINS.length; i++) {
    const t = BRACKET_WINS[i];
    assert.equal(M.bracketFor(t - 1).index, i - 1, 'below ' + t);
    assert.equal(M.bracketFor(t).index, i, 'at ' + t);
  }
  assert.deepEqual(M.BRACKETS.map(b => b.minis + ':' + b.mains), ['2:2', '3:2', '3:3', '4:3', '4:4', '5:4']);
  assert.deepEqual(M.BRACKETS.map(b => b.stretches), [3, 4, 5, 6, 7, 8]);
  for (const bad of [-3, NaN, undefined, null, 'x', Infinity]) assert.equal(M.bracketFor(bad).index, 0, String(bad));
  assert.equal(M.bracketFor('4').index, 2);
  assert.equal(M.bracketFor(3.9).index, 1);
});

test('fight order: minis spread before each main, the Chairman last', () => {
  assert.deepEqual(M.fightOrder(2, 2), ['mini', 'main', 'mini', 'main', 'chairman']);
  assert.deepEqual(M.fightOrder(3, 2), ['mini', 'mini', 'main', 'mini', 'main', 'chairman']);
  assert.deepEqual(M.fightOrder(5, 4), ['mini', 'mini', 'main', 'mini', 'main', 'mini', 'main', 'mini', 'main', 'chairman']);
  for (const b of M.BRACKETS) {
    const o = M.fightOrder(b.minis, b.mains);
    assert.equal(o.filter(f => f === 'mini').length, b.minis);
    assert.equal(o.filter(f => f === 'main').length, b.mains);
    assert.equal(o.length, b.stretches + 2);
    assert.equal(o[o.length - 1], 'chairman');
  }
});

test('every bracket, 300 seeds: forks, lanes, counts, convergence, no dead ends', () => {
  const lanesSeen = new Set();
  for (const w of BRACKET_WINS) for (const seed of SEEDS) {
    const map = M.generate({ seed, wins: w }), B = map.bracket, N = map.nodes, tag = 'wins ' + w + ' seed ' + seed;
    const v = M.validate(map);
    assert.ok(v.ok, tag + ': ' + v.errors.join('; '));
    // checked again here without the validator: every opponent short of the last, and the start, offer exactly three distinct stops,
    // and a fork row's choices together make up the next row
    for (const frow of [[map.start]].concat(map.fightRows.slice(0, -1))) {
      const next = map.rows[N[frow[0]].row + 1], union = new Set();
      for (const id of frow) {
        const n = N[id];
        assert.equal(n.next.length, 3, tag + ' fork at ' + id);
        n.next.forEach(t => { assert.ok(next.includes(t), tag + ' ' + id + ' links past the next row'); union.add(t); });
        assert.ok(n.next.every(t => !FIGHT.has(N[t].kind)), tag);
        const z = n.next.map(t => N[t]).filter(t => t.kind === 'stretch').map(t => t.zone);
        assert.equal(new Set(z).size, z.length, tag + ' repeated zone after ' + id);
      }
      assert.deepEqual([...union].sort(), [...next].sort(), tag + ' row after ' + frow[0]);
    }
    map.rows.forEach((row, i) => {
      if (!i) return;
      if (FIGHT.has(N[row[0]].kind)) { assert.ok(row.length >= 1 && row.length <= M.WIDTH[N[row[0]].kind].max, tag + ' fight row ' + i); assert.ok(row.every(id => N[id].kind === N[row[0]].kind)); }
      else { assert.ok(row.length >= 2 && row.length <= 5, tag + ' lanes ' + row.length); lanesSeen.add(row.length); }
    });
    assert.equal(N[map.end].kind, 'chairman');
    assert.equal(map.end, map.rows[map.rows.length - 1][0]);
    assert.equal(N[map.end].next.length, 0);
    assert.deepEqual(map.fightRows.map(r => N[r[0]].kind), M.fightOrder(B.minis, B.mains), tag);
    assert.deepEqual(map.fights, [].concat(...map.fightRows), tag);
    // every sub-path between two fights, listed out: same stretch count, no fight inside, no dead end
    const gaps = M.gapPaths(map);
    let total = 1n, zeroForks = 0;
    for (const g of gaps) {
      assert.ok(g.paths.length > 0, tag);
      const ks = new Set(g.paths.map(p => count(map, p, 'stretch')));
      assert.equal(ks.size, 1, tag + ' uneven stretches between ' + g.from + ' and ' + g.to);
      assert.ok(g.paths.every(p => p.every(id => !FIGHT.has(N[id].kind))), tag + ' bypass');
      const k = [...ks][0];
      if (k === 0 && g.from !== map.start) zeroForks++;
      assert.ok(g.paths.every(p => p.length >= 1), tag + ' a fight straight after a fight');
      total *= BigInt(g.paths.length);
    }
    // the validator's path count, recounted here node by node
    const ways = { [map.start]: 1n };
    for (const row of map.rows) for (const id of row) for (const t of N[id].next) ways[t] = (ways[t] || 0n) + ways[id];
    assert.equal(ways[map.end], v.paths, tag + ' path count');
    assert.ok(total >= v.paths, tag);
    assert.equal(gaps.reduce((a, g) => a + count(map, g.paths[0], 'stretch'), 0), B.stretches, tag);
    assert.ok(zeroForks >= 2, tag + ': a fork between fights with no stretch');
    assert.ok(M.distinctPath(map), tag + ': a path with no repeated zone');
    assert.deepEqual(new Set(Object.values(N).map(n => n.kind)).size <= 6, true);
    assert.ok(Object.values(N).every(n => M.KINDS.includes(n.kind)), tag + ' only approved stops');
  }
  assert.deepEqual([...lanesSeen].sort(), [2, 3, 4, 5], 'all lane counts appear');
});

test('every full path, listed one by one, in the two shortest brackets', () => {
  for (const w of [0, 2]) for (const seed of SEEDS.slice(0, 40)) {
    const map = M.generate({ seed, wins: w }), B = map.bracket, v = M.validate(map);
    const paths = M.allPaths(map);
    assert.equal(BigInt(paths.length), v.paths);
    const seen = new Set();
    for (const p of paths) {
      seen.add(p.join('>'));
      assert.equal(p[0], map.start); assert.equal(p[p.length - 1], map.end);
      assert.equal(count(map, p, 'stretch'), B.stretches);
      assert.equal(count(map, p, 'mini'), B.minis);
      assert.equal(count(map, p, 'main'), B.mains);
      assert.equal(count(map, p, 'chairman'), 1);
      for (const r of map.fightRows) assert.equal(r.filter(f => p.includes(f)).length, 1, 'every path meets one opponent of each fight row');
      for (let i = 1; i < p.length; i++) assert.ok(map.nodes[p[i - 1]].next.includes(p[i]));
    }
    assert.equal(seen.size, paths.length);
    // every node is on some path
    const on = new Set(paths.flat());
    assert.equal(on.size, Object.keys(map.nodes).length);
  }
});

test('seeded and stable: same seed, same map; ids name row and lane', () => {
  for (const w of BRACKET_WINS) {
    const a = M.generate({ seed: 99, wins: w }), b = M.generate({ seed: 99, wins: w });
    assert.equal(JSON.stringify(a), JSON.stringify(b));
    assert.notEqual(JSON.stringify(a.nodes), JSON.stringify(M.generate({ seed: 100, wins: w }).nodes));
    for (const id in a.nodes) assert.equal(id, 'n' + a.nodes[id].row + '.' + a.nodes[id].lane);
    assert.equal(a.sig, M.signature(a));
  }
  // the map depends on the bracket, not on wins inside it
  assert.equal(JSON.stringify(M.generate({ seed: 5, wins: 2 }).nodes), JSON.stringify(M.generate({ seed: 5, wins: 3 }).nodes));
  assert.equal(M.generate({ seed: 5, wins: 2 }).id, M.generate({ seed: 5, wins: 3 }).id);
});

test('validator catches every broken rule', () => {
  const base = () => JSON.parse(JSON.stringify(M.generate({ seed: 3, wins: 4 })));
  const bad = (name, fn, opts) => { const m = base(); fn(m); delete m.sig; const v = M.validate(m, opts); assert.equal(v.ok, false, name); if (process.env.SHOW) console.log(name, "->", v.errors.slice(0, 2).join(" | ")); return v.errors; };
  const N = m => m.nodes, firstFight = m => N(m)[m.fights[0]];
  bad('two choices after a fight', m => { const f = firstFight(m); const gone = f.next.pop(); N(m)[gone].dead = 1; });
  bad('four choices', m => { const f = firstFight(m); const row = m.rows[f.row + 1]; const id = 'n' + (f.row + 1) + '.' + row.length; N(m)[id] = Object.assign({}, N(m)[row[0]], { id, lane: row.length, zone: 'zzz' }); row.push(id); f.next.push(id); });
  bad('a link that skips the next fight', m => { const f = N(m)[m.fights[1]]; const before = N(m)[m.rows[f.row - 1][0]]; before.next.push(m.rows[f.row + 1][0]); });
  bad('dead end', m => { const n = N(m)[m.rows[1][0]]; n.next = []; });
  { // unreachable: a node in a later row whose parents all have other children, so every fork stays legal
    let found = null;
    for (let seed = 0; seed < 200 && !found; seed++) {
      const m = JSON.parse(JSON.stringify(M.generate({ seed, wins: 4 })));
      const par = {}; for (const id in m.nodes) par[id] = []; for (const id in m.nodes) for (const t of m.nodes[id].next) par[t].push(id);
      for (const id in m.nodes) if (par[id].length && par[id].every(q => m.nodes[q].next.length >= 2 && !FIGHT.has(m.nodes[q].kind) && m.nodes[q].kind !== 'start')) { found = { m, id, par: par[id] }; break; }
    }
    assert.ok(found, 'found a node to cut off');
    found.par.forEach(q => { found.m.nodes[q].next = found.m.nodes[q].next.filter(t => t !== found.id); });
    delete found.m.sig;
    const v = M.validate(found.m);
    assert.equal(v.ok, false);
    assert.ok(v.errors.some(e => e.startsWith('unreachable stop')), v.errors.join('; '));
  }
  bad('a lucky path with an extra stretch', m => { const f = firstFight(m); const t = N(m)[f.next[0]]; if (t.kind === 'stretch') { t.kind = 'merchant'; delete t.zone; delete t.len; } else { t.kind = 'stretch'; t.zone = 'crawl'; t.len = 3; } });
  bad('six lanes', m => { const i = m.rows.findIndex((r, k) => k > 1 && r.length >= 2 && !FIGHT.has(N(m)[r[0]].kind) && !['start', 'mini', 'main'].includes(N(m)[m.rows[k - 1][0]].kind)); const row = i > 0 ? m.rows[i] : m.rows[1]; while (row.length < 6) { const id = 'n' + N(m)[row[0]].row + '.' + row.length; N(m)[id] = Object.assign({}, N(m)[row[0]], { id, lane: row.length }); row.push(id); } });
  bad('an extra boss', m => { const f = N(m)[m.fights[0]]; f.kind = 'main'; });
  bad('same zone twice in one fork', m => { const s = N(m)[m.start]; const ks = s.next.map(t => N(m)[t]).filter(t => t.kind === 'stretch'); if (ks.length >= 2) ks[1].zone = ks[0].zone; else { s.next.forEach(t => { const n = N(m)[t]; n.kind = 'stretch'; n.zone = 'crawl'; n.len = 3; }); } });
  bad('Chairman not last', m => { const c = N(m)[m.end]; c.next = [m.start]; });
  bad('room count out of range', m => { const s = Object.values(N(m)).find(n => n.kind === 'stretch'); s.len = 6; });
  bad('unknown stop kind', m => { const s = Object.values(N(m)).find(n => n.kind === 'merchant'); s.kind = 'shrine'; });
  // a map changed after it was made fails its fingerprint
  const m = base(); m.nodes[m.fights[0]].boss = 'plunge2'; assert.equal(M.validate(m).ok, false);
});

test('fixtures: unresolved stops and made-up zones stay in tests, any spacing validates', () => {
  for (const w of BRACKET_WINS) for (const seed of SEEDS.slice(0, 60)) {
    const map = M.generate({ seed, wins: w, catalog: FX, filler: FX_STOP });
    assert.equal(M.validate(map).ok, false, 'a fixture stop is refused by the default validator');
    const v = M.validate(map, { allowKinds: [FX_STOP] });
    assert.ok(v.ok, v.errors.join('; '));
    assert.ok(Object.values(map.nodes).every(n => n.kind !== 'merchant'));
    assert.ok(Object.values(map.nodes).filter(n => n.kind === 'stretch').every(n => n.zone.startsWith('fx-')));
  }
  // hand-made schedules (spacing is still open): all stretches first, all last, one gap per stretch
  const B = M.bracketFor(10), F = B.fights;
  const schedules = [
    [B.stretches].concat(new Array(F - 1).fill(0)),
    new Array(F - 1).fill(0).concat([B.stretches]),
    [0, 0].concat(new Array(F - 2).fill(1)),
    [2, 0, 2, 0, 2, 0, 2, 0, 0, 0],
  ];
  for (const gaps of schedules) for (const seed of SEEDS.slice(0, 20)) {
    const map = M.generate({ seed, wins: 10, gaps, catalog: FX, filler: FX_STOP });
    const v = M.validate(map, { allowKinds: [FX_STOP] });
    assert.ok(v.ok, JSON.stringify(gaps) + ': ' + v.errors.join('; '));
    M.gapPaths(map).forEach((g, i) => g.paths.forEach(p => assert.equal(count(map, p, 'stretch'), gaps[i])));
  }
  // a hand-made fight order
  const order = ['main', 'mini', 'main', 'mini', 'mini', 'main', 'mini', 'main', 'mini', 'chairman'];
  const om = M.generate({ seed: 8, wins: 10, order });
  assert.ok(M.validate(om).ok);
  assert.deepEqual(om.fightRows.map(r => om.nodes[r[0]].kind), order);
  // bad fixtures fail loudly instead of making a short map
  assert.throws(() => M.generate({ seed: 1, wins: 10, gaps: [1, 1, 1] }));
  assert.throws(() => M.generate({ seed: 1, wins: 10, order: ['mini', 'chairman'] }));
  assert.throws(() => M.generate({ seed: 1, wins: 10, catalog: { zones: FX.zones, minis: ['a'], mains: ['b'], chairman: 'c' } }));
  assert.throws(() => M.generate({ seed: 1, wins: 0, catalog: { zones: ['a', 'b', 'c'], minis: FX.minis, mains: FX.mains, chairman: 'c' } }));
});

// play a run along a path picked by pick(choices)
function play(map, run, pick, opts) {
  const o = opts || {};
  let r = run;
  while (!r.end) {
    const ch = M.choices(map, r);
    assert.equal(ch.length, map.nodes[r.at].kind === 'start' || FIGHT.has(map.nodes[r.at].kind) ? 3 : map.nodes[r.at].next.length);
    const n = pick(ch, r);
    r = M.choose(map, r, n.id, r.rev);
    assert.deepEqual(M.choices(map, r), []);
    r = M.finish(map, r, n.id, { won: true, rewards: FIGHT.has(n.kind) ? ['spoils'] : ['clear'] });
    for (const key of r.owed.slice()) { const s = M.settle(r, key); assert.ok(s.ok); r = s.run; }
    if (o.after) r = o.after(r) || r;
  }
  return r;
}

test('runs: play to the Chairman along many paths, counts exact, victory set once', () => {
  for (const w of BRACKET_WINS) for (const seed of SEEDS.slice(0, 50)) {
    const { map, run } = M.start({ seed, wins: w, runId: 'run-' + w + '-' + seed });
    const r = M.rng(seed + 1);
    const end = play(map, run, ch => ch[Math.floor(r() * ch.length)]);
    assert.equal(end.end, 'win');
    const B = map.bracket, p = [map.start].concat(end.done);
    assert.equal(count(map, p, 'stretch'), B.stretches);
    assert.equal(count(map, p, 'mini'), B.minis);
    assert.equal(count(map, p, 'main'), B.mains);
    assert.equal(count(map, p, 'chairman'), 1);
    assert.equal(end.paid.length, end.done.length);
    assert.throws(() => M.choose(map, end, map.nodes[end.at].next[0], end.rev), /over/);
  }
});

test('stale and illegal choices are refused', () => {
  const { map, run } = M.start({ seed: 21, wins: 6, runId: 'stale' });
  const [a, b] = map.nodes[map.start].next;
  const r1 = M.choose(map, run, a, run.rev);
  assert.throws(() => M.choose(map, run, b, run.rev - 1), /stale/);
  assert.throws(() => M.choose(map, r1, b, run.rev), /stale/);          // a late tap from before the choice
  assert.throws(() => M.choose(map, r1, b, r1.rev), /finish/);          // still in the first stop
  assert.throws(() => M.finish(map, r1, b, { won: true }), /not being played/);
  const r2 = M.finish(map, r1, a, { won: true });
  assert.throws(() => M.finish(map, r2, a, { won: true }), /not being played/);   // the same result again
  assert.throws(() => M.choose(map, r2, map.fights[1], r2.rev), /not a choice/); // jumping ahead
  assert.throws(() => M.choose(map, r2, b, r2.rev), /not a choice/);             // a sibling from the last row
  assert.equal(M.nextFight(map, r2).id, map.fights[0]);
});

test('rewards settle once, also across an interruption and a resume', () => {
  const { map, run } = M.start({ seed: 31, wins: 2, runId: 'pay' });
  let r = M.choose(map, run, map.nodes[map.start].next[0], 0);
  r = M.finish(map, r, r.cur, { won: true, rewards: ['clear', 'clear'] });
  assert.equal(r.owed.length, 1, 'one key per reward name');
  const key = r.owed[0];
  // interrupted between the grant and its dismissal: the reward is still owed after a resume
  const saved = M.save(map, r);
  let back = M.resume(saved).run;
  assert.deepEqual(back.owed, [key]);
  const s1 = M.settle(back, key); assert.ok(s1.ok);
  back = s1.run;
  assert.equal(M.settle(back, key).ok, false, 'replayed claim');
  const after = M.resume(M.save(map, back)).run;
  assert.equal(M.settle(after, key).ok, false, 'replayed claim after a resume');
  assert.equal(M.settle(after, 'pay:n9.9:clear').ok, false, 'claim for something never earned');
  // a lost room pays nothing
  let r2 = M.choose(map, after, map.nodes[after.at].next[0], after.rev);
  r2 = M.finish(map, r2, r2.cur, { won: false, rewards: ['clear'] });
  assert.deepEqual(r2.owed, []);
});

test('resume keeps finished stops, the current stop, owed rewards and the next fight', () => {
  for (const w of BRACKET_WINS) {
    const { map, run } = M.start({ seed: 77 + w, wins: w, runId: 'res' + w });
    let r = run, steps = 0;
    const pick = ch => ch[ch.length - 1];
    while (!r.end) {
      const n = pick(M.choices(map, r));
      r = M.choose(map, r, n.id, r.rev);
      // mid-stop: save and come back
      let back = M.resume(M.save(map, r));
      assert.deepEqual(back.run, r);
      assert.equal(back.run.cur, n.id);
      assert.deepEqual(M.choices(back.map, back.run), []);
      assert.equal(M.nextFight(back.map, back.run).id, M.nextFight(map, r).id);
      if (FIGHT.has(n.kind)) assert.equal(M.nextFight(map, r).id, n.id);
      r = M.finish(back.map, back.run, n.id, { won: true, rewards: ['x'] });
      // after the stop, before the reward is dismissed
      back = M.resume(M.save(map, r));
      assert.deepEqual(back.run.owed, r.owed);
      if (!r.end) assert.deepEqual(M.choices(back.map, back.run).map(c => c.id), map.nodes[r.at].next);
      r = M.settle(back.run, r.owed[0]).run;
      steps++;
    }
    assert.equal(r.end, 'win');
    assert.equal(steps, r.done.length);
    assert.equal(M.nextFight(map, r), null);
  }
});

test('broken or tampered saves are refused', () => {
  const { map, run } = M.start({ seed: 41, wins: 8, runId: 'tamper' });
  let r = M.choose(map, run, map.nodes[map.start].next[1], 0);
  r = M.finish(map, r, r.cur, { won: true, rewards: ['clear'] });
  const good = JSON.parse(M.save(map, r));
  const refuse = (name, fn) => { const d = JSON.parse(JSON.stringify(good)); fn(d); assert.throws(() => M.resume(JSON.stringify(d)), name); };
  refuse('path not on the map', d => { d.run.done = [d.map.nodes[d.map.start].next[0] === d.run.done[0] ? d.map.nodes[d.map.start].next[2] : d.map.nodes[d.map.start].next[0]].concat(['n9.0']); });
  refuse('position does not match', d => { d.run.at = d.map.start; });
  refuse('current stop not a choice', d => { d.run.cur = d.map.fights[2]; });
  refuse('map edited', d => { d.map.nodes[d.map.fights[0]].boss = 'other'; });
  refuse('bracket edited', d => { d.run.bracket.stretches = 3; });
  refuse('another version', d => { d.v = 99; });
  refuse('owed and paid', d => { d.run.paid.push(d.run.owed[0]); });
  refuse('win without the Chairman', d => { d.run.end = 'win'; });
  refuse('another map', d => { d.run.map = 'm1.0.zz'; });
  assert.throws(() => M.resume('{not json'));
});

test('the bracket is frozen at run start', () => {
  const { map, run } = M.start({ seed: 51, wins: 1, runId: 'frozen' });
  assert.equal(run.bracket.index, 0);
  // the save's victory count rises to 2 during the run (another device, a co-op save): this run does not change
  let r = M.choose(map, run, map.nodes[map.start].next[0], 0);
  const back = M.resume(M.save(map, r));
  assert.equal(back.run.bracket.index, 0);
  assert.equal(back.map.bracket.stretches, 3);
  r = play(back.map, M.finish(back.map, back.run, back.run.cur, { won: true }), ch => ch[0]);
  const p = [map.start].concat(r.done);
  assert.equal(count(map, p, 'stretch'), 3);
  assert.equal(count(map, p, 'mini'), 2);
  // the next run reads the new count
  assert.equal(M.start({ seed: 52, wins: 2, runId: 'next' }).run.bracket.index, 1);
});

test('victories count once: duplicates, defeats, practice and mid-run bosses do not', () => {
  let ledger = { wins: 0, runs: [] };
  const brackets = [];
  for (let i = 0; i < 13; i++) {
    const { map, run } = M.start({ seed: 600 + i, wins: ledger.wins, runId: 'camp' + i });
    brackets.push(run.bracket.index);
    // a defeat first: no credit
    ledger = M.credit(ledger, M.lose(run)).ledger;
    // a run with its main bosses beaten but no Chairman: no credit
    let mid = run;
    while (map.nodes[mid.at].kind !== 'main') { const n = M.choices(map, mid)[0]; mid = M.finish(map, M.choose(map, mid, n.id, mid.rev), n.id, { won: true }); }
    assert.equal(M.credit(ledger, mid).counted, false);
    // a practice win: no credit
    const prac = Object.assign({}, play(map, run, ch => ch[0]), { practice: true });
    assert.equal(M.credit(ledger, prac).counted, false);
    // the real win, reported three times (a repeated result, a reconnect, a resumed result screen)
    const won = play(map, run, ch => ch[ch.length - 1]);
    const once = M.credit(ledger, won); assert.equal(once.counted, true);
    const twice = M.credit(once.ledger, won); assert.equal(twice.counted, false);
    const thrice = M.credit(JSON.parse(JSON.stringify(twice.ledger)), JSON.parse(M.save(map, won)).run); assert.equal(thrice.counted, false);
    ledger = thrice.ledger;
    assert.equal(ledger.wins, i + 1);
  }
  // the brackets climb every two victories: 0,0,1,1,2,2,3,3,4,4,5,5,5
  assert.deepEqual(brackets, [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 5]);
  // the ledger stays small but keeps the newest runs
  let L = { wins: 0, runs: [] };
  const { map, run } = M.start({ seed: 1, wins: 0, runId: 'x' });
  const won = play(map, run, ch => ch[0]);
  for (let i = 0; i < 100; i++) L = M.credit(L, Object.assign({}, won, { runId: 'many' + i })).ledger;
  assert.equal(L.wins, 100); assert.equal(L.runs.length, 64); assert.equal(L.runs[63], 'many99');
});

// The game's stop list. When index.html carries the CAMPAIGN STOPS code (Task 5), its own routeCheck and stopNextOf judge the
// converted route; until then only the shape is checked here.
function gameStops() {
  const fs = require('fs'), src = fs.readFileSync(require('path').join(__dirname, 'index.html'), 'utf8');
  const grab = (re) => { const m = src.match(re); return m ? m[0] : null; };
  const zones = grab(/const STOP_ZONES = \[[^\]]*\];/), types = grab(/const STOP_T = \{[^}]*\};/);
  const fn = name => { const i = src.indexOf('function ' + name + '('); if (i < 0) return null; let d = 0, j = src.indexOf('{', i); for (let k = j; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}' && --d === 0) return src.slice(i, k + 1); } return null; };
  const chk = fn('routeCheck'), nx = fn('stopNextOf');
  if (!zones || !types || !chk || !nx) return null;
  return new Function(zones + types + chk + nx + 'return { routeCheck, stopNextOf, STOP_ZONES };')();
}
test('the map converts to the game stop list, and the game walks the same paths', () => {
  const G = gameStops();
  if (!G) console.log('# index.html has no CAMPAIGN STOPS yet: shape checks only');
  for (const w of BRACKET_WINS) for (const seed of SEEDS.slice(0, 100)) {
    const map = M.generate({ seed, wins: w }), R = M.toRoute(map), B = map.bracket;
    assert.equal(R.len, B.stretches + B.fights);
    assert.equal(R.first.length, 3);
    assert.equal(R.stops[R.stops.length - 1].t, 'chair');
    R.stops.forEach((s, i) => {
      assert.equal(M.nodeOfStop(R, i), s.id);
      if (s.next) { assert.ok(s.next.length >= 1 && s.next.length <= 3); assert.ok(s.next.every(j => j > i)); assert.deepEqual(s.next.map(j => R.stops[j].id), map.nodes[s.id].next); }
    });
    if (G) {
      assert.equal(G.routeCheck(R), '', 'game refuses the route: wins ' + w + ' seed ' + seed);
      assert.ok(R.stops.filter(s => s.z).every(s => G.STOP_ZONES.includes(s.z)));
      // every way through, by the game's own next-stop rule: the same counts as the map, ending at the Chairman
      const memo = new Map();
      const walk = i => {   // the set of [stretch, mini, boss, non-merchant] counts from stop i to the end
        if (memo.has(i)) return memo.get(i);
        const s = i < 0 ? null : R.stops[i], nx = G.stopNextOf(R, i), own = s ? [s.t === 'stretch', s.t === 'mini', s.t === 'boss', s.t !== 'merchant'].map(Number) : [0, 0, 0, 0];
        const out = new Set();
        if (!nx.length) { assert.equal(s.t, 'chair'); out.add(own.join(',')); }
        for (const j of nx) for (const v of walk(j)) out.add(v.split(',').map((x, k) => +x + own[k]).join(','));
        memo.set(i, out); return out;
      };
      assert.deepEqual([...walk(-1)], [[B.stretches, B.minis, B.mains, R.len].join(',')]);
    }
  }
  // fixtures never convert: an unresolved stop cannot reach the game
  assert.throws(() => M.toRoute(M.generate({ seed: 1, wins: 0, catalog: FX, filler: FX_STOP })), /no stop/);
});

test('game side: a run through the stop list, stop by stop, with repeats and refusals', () => {
  for (const w of BRACKET_WINS) for (let k = 0; k < 30; k++) {
    const R = M.forGame({ runId: 'g' + w + '.' + k, wins: w }), B = R.cm.map.bracket;
    assert.equal(B.index, M.bracketFor(w).index);
    assert.deepEqual(M.forGame({ runId: 'g' + w + '.' + k, wins: w }).cm.map.sig, R.cm.map.sig, 'same run id, same map');
    let cm = R.cm, at = -1, seen = [];
    const r = M.rng(k + 1);
    for (;;) {
      const nx = at < 0 ? R.first : R.stops[at].next || [];
      if (!nx.length) break;
      // a stop that is not on offer is refused, the state is untouched
      const wrong = R.stops.findIndex((s, i) => i > at && !nx.includes(i));
      if (wrong >= 0) assert.throws(() => M.enterStop(cm, R, wrong));
      const i = nx[Math.floor(r() * nx.length)];
      cm = M.enterStop(cm, R, i);
      assert.throws(() => M.enterStop(cm, R, i), 'entering twice');
      const once = M.settleStop(cm, R, i, true);
      assert.deepEqual(M.settleStop(once, R, i, true), once, 'a repeated finish changes nothing');
      cm = once; at = i; seen.push(R.stops[i].t);
    }
    assert.equal(cm.run.end, 'win');
    assert.equal(seen.filter(t => t === 'stretch').length, B.stretches);
    assert.equal(seen.filter(t => t === 'mini').length, B.minis);
    assert.equal(seen.filter(t => t === 'boss').length, B.mains);
    assert.equal(seen.filter(t => t === 'chair').length, 1);
    assert.equal(seen[seen.length - 1], 'chair');
  }
});

test('game save: a result counts once per run, wins climb the brackets every two', () => {
  let save = { runs: 0, wins: 0 };   // an old save with no list of finished runs
  const brackets = [];
  for (let i = 0; i < 12; i++) {
    const id = 'r' + i;
    brackets.push(M.forGame({ runId: id, wins: save.wins }).cm.map.bracket.index);
    save = M.recordEnd(save, { runId: 'lost' + i, end: 'lose' }).save;           // a defeat: a run, no win
    assert.equal(M.recordEnd(save, { runId: 'p' + i, end: 'win', practice: true }).counted, false);
    const a = M.recordEnd(save, { runId: id, end: 'win' });
    assert.ok(a.counted && a.won);
    const b = M.recordEnd(a.save, { runId: id, end: 'win' });                    // the result reported again
    assert.equal(b.counted, false);
    const c = M.recordEnd(JSON.parse(JSON.stringify(b.save)), { runId: id, end: 'lose' }); // after a reload, a late knock-out
    assert.equal(c.counted, false);
    save = c.save;
    assert.equal(save.wins, i + 1); assert.equal(save.runs, 2 * (i + 1));
  }
  assert.deepEqual(brackets, [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
  assert.equal(M.recordEnd({ runs: 1, wins: 1, ended: ['x'] }, null).counted, false);
  assert.equal(M.recordEnd({ runs: 'bad', wins: -4, ended: 'nope' }, { runId: 'y', end: 'win' }).save.wins, 1);
});

test('drawing: every node drawn once, current stop and choices marked, nothing from a fixture', () => {
  const { map, run } = M.start({ seed: 9, wins: 10, runId: 'draw' });
  let r = M.choose(map, run, map.nodes[map.start].next[2], 0);
  r = M.finish(map, r, r.cur, { won: true });
  const s = M.svg(map, r, n => ({ color: '#abcdef', name: 'n <' + n.id + '>' }));
  assert.equal((s.match(/class="cmn"/g) || []).length, Object.keys(map.nodes).length);
  assert.ok(s.includes('stroke-width="4"'), 'choices outlined');
  assert.ok(!s.includes('<n'), 'labels are escaped');
  for (const id of map.nodes[r.at].next) assert.ok(s.includes('data-id="' + id + '"'));
  assert.ok(M.svgY(map, map.end) < M.svgY(map, map.start));
});

test('sight: the path taken and the next three steps with their links, nothing beyond, on every bracket and every step', () => {
  const dist = (map, run, from) => { const d = { [from]: 0 }; let f = [from]; while (f.length) { const n = []; for (const id of f) for (const t of M.exits(map, run, id)) if (d[t] === undefined) { d[t] = d[id] + 1; n.push(t); } f = n; } return d; };
  for (const wins of [0, 2, 4, 6, 8, 10]) for (let seed = 1; seed <= 12; seed++) {
    let { map, run } = M.start({ seed, wins, runId: 's' + seed }), k = seed;
    const before = JSON.stringify(map);
    for (let guard = 0; guard < 60; guard++) {
      const here = run.cur || run.at, V = M.sight(map, run), d = dist(map, run, here), path = new Set([map.start, ...run.done, here]);
      for (const id in map.nodes) assert.equal(V.ids.has(id), path.has(id) || (d[id] !== undefined && d[id] <= 3), id);
      const s = M.svg(map, run, n => ({ name: 'N' + n.id }), 3), drawn = [...s.matchAll(/data-id="([^"]+)"/g)].map(m => m[1]);
      assert.deepEqual(drawn.slice().sort(), [...V.ids].sort());
      const far = Object.keys(map.nodes).filter(id => d[id] === 3 && map.nodes[id].next.length);
      assert.deepEqual([...V.more].sort(), far.sort(), 'the route goes on from the last stops shown');
      assert.equal((s.match(/class="go"/g) || []).length, far.length * 3);
      const h = +/ height="(\d+)"/.exec(s)[1]; assert.equal(h, 44 + 44 * V.top + (far.length ? 22 : 0), 'the size follows what is shown, not the whole map');
      assert.equal(M.svgY(map, here, run, 3), h - 22 - 44 * map.nodes[here].row);
      if (run.end) break;
      if (run.cur) run = M.finish(map, run, run.cur, { won: true });
      else { const c = M.choices(map, run); if (!c.length) break; run = M.choose(map, run, c[k++ % c.length].id, run.rev); }
    }
    assert.equal(JSON.stringify(map), before, 'looking changes nothing');
    assert.ok(M.sight(map, run).ids.has(map.end));
  }
});

test('index.html carries this exact copy of campaign-map.js', () => {
  const fs = require('fs'), path = require('path');
  const src = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  if (src.indexOf('BRANCHING CAMPAIGN MAP') < 0) { console.log('# index.html has no map yet'); return; }
  const mod = fs.readFileSync(path.join(__dirname, 'campaign-map.js'), 'utf8').replace("'use strict';\n", '').replace("if (typeof module !== 'undefined') module.exports = CampaignMap;\n", '');
  assert.ok(src.includes(mod), 'the copy in index.html differs from campaign-map.js');
});
