// node --test world-route.test.cjs
// Task 10 (BBI-Claude-Tasks-10-18.md, BBI-Planning-3-Handoff.md 10): campaign vocabulary, management branching and bracket rules on the
// map in campaign-map.js. Paths are walked one by one by a path-state walker that does not use the validator. Fixture services and
// corporate Directors live here only: the live game has neither yet.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const M = require('./campaign-map.js');

const FIGHT = new Set(['mini', 'main', 'chairman']);
const WINS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 25];
const TABLE = { 0: [3, 2, 2], 2: [4, 3, 2], 4: [5, 3, 3], 6: [6, 4, 3], 8: [7, 4, 4], 10: [8, 5, 4] };
const want = w => { let k = 0; for (const t of [0, 2, 4, 6, 8, 10]) if (w >= t) k = t; return TABLE[k]; };
const seeds = n => Array.from({ length: n }, (_, i) => ((i + 1) * 2246822519) >>> 0);

// Every path from the start, walked with its own counters: Assignments, Managers, Directors, Chief Executives, opponents met, and the
// depth (Assignments and fights before each stop). Returns the number of paths and calls bad() on the first broken one.
function walkAll(map, onPath) {
  const N = map.nodes, depthAt = {};
  let paths = 0;
  const go = (id, c, met, depth) => {
    const n = N[id];
    if (depthAt[id] === undefined) depthAt[id] = depth; else assert.equal(depthAt[id], depth, 'two depths at ' + id);
    const cc = Object.assign({}, c);
    let m = met;
    if (n.kind in cc) cc[n.kind]++;
    if (FIGHT.has(n.kind)) { const key = n.kind + ':' + n.boss; assert.ok(!met.has(key), 'a path meets ' + key + ' twice'); m = new Set(met); m.add(key); }
    if (!n.next.length) { paths++; if (onPath) onPath(cc, m); return; }
    const d = depth + (n.kind === 'stretch' || FIGHT.has(n.kind) ? 1 : 0);
    for (const t of n.next) go(t, cc, m, d);
  };
  go(map.start, { stretch: 0, mini: 0, main: 0, chairman: 0, merchant: 0 }, new Set(), 0);
  return { paths, depthAt };
}

test('both sides of every bracket threshold: every path, walked one by one, meets the bracket counts', () => {
  const report = [];
  for (const w of WINS) {
    const [s, mi, ma] = want(w);
    let most = 0, total = 0;
    for (const seed of seeds(w >= 10 ? 6 : 12)) {
      const map = M.generate({ seed, wins: w }), v = M.validate(map);
      assert.ok(v.ok, 'wins ' + w + ': ' + v.errors.join('; '));
      assert.deepEqual([map.bracket.stretches, map.bracket.minis, map.bracket.mains], [s, mi, ma], 'bracket at ' + w);
      const r = walkAll(map, c => { assert.deepEqual([c.stretch, c.mini, c.main, c.chairman], [s, mi, ma, 1], 'wins ' + w + ' seed ' + seed); });
      assert.equal(BigInt(r.paths), v.paths, 'walker and validator count the same paths');
      // the validator's depth (danger) agrees with the walker at every stop
      for (const id in r.depthAt) assert.equal(v.depth[id], r.depthAt[id]);
      most = Math.max(most, r.paths); total += r.paths;
    }
    report.push(w + ' wins: ' + s + ' Assignments, ' + mi + ' Managers, ' + ma + ' Directors, 1 Chief Executive; up to ' + most + ' paths per map, ' + total + ' walked');
  }
  if (process.env.SHOW) console.log(report.join('\n'));
});

test('legal exits: the start and every opponent short of the last offer exactly three usable choices', () => {
  for (const w of [0, 2, 4, 6, 8, 10]) for (const seed of seeds(80)) {
    const map = M.generate({ seed, wins: w }), N = map.nodes, tag = w + '/' + seed;
    const forks = [map.start].concat(...map.fightRows.slice(0, -1));
    assert.equal(forks.length, 1 + map.fights.length - 1);
    for (const id of forks) {
      const kids = N[id].next.map(t => N[t]);
      assert.equal(kids.length, 3, tag + ' exits at ' + id);
      assert.ok(kids.every(k => !FIGHT.has(k.kind)), tag + ' a preparation stop comes before every fight');
      assert.ok(kids.every(k => M.KINDS.includes(k.kind)), tag + ' only live stops');
      // usable: each exit reaches the Chief Executive, and no exit is a copy of another (same zone, or the same service twice
      // where an Assignment could have stood)
      for (const k of kids) assert.ok(M.reach(map, k.id).has(map.end), tag + ' exit ' + k.id + ' is a dead end');
      const zones = kids.filter(k => k.kind === 'stretch').map(k => k.zone);
      assert.equal(new Set(zones).size, zones.length, tag);
    }
    // the Chief Executive converges: one node, every path ends there, it leads nowhere
    const last = map.fightRows[map.fightRows.length - 1];
    assert.equal(last.length, 1); assert.equal(N[last[0]].kind, 'chairman'); assert.equal(N[last[0]].next.length, 0);
  }
});

test('opponents: Managers branch, Directors branch and converge, every opponent is reachable, none repeats on a path', () => {
  let managerBranch = 0, directorBranch = 0, directorConverge = 0, maps = 0;
  const two = { mini: new Set(), main: new Set() };
  for (const w of [0, 2, 4, 6, 8, 10]) for (const seed of seeds(80)) {
    const map = M.generate({ seed, wins: w }), N = map.nodes, tag = w + '/' + seed; maps++;
    const rows = k => map.fightRows.filter(r => N[r[0]].kind === k);
    assert.ok(rows('mini').some(r => r.length >= 2), tag + ': a Manager row offers two or more opponents');
    assert.ok(rows('main').some(r => r.length === 2), tag + ': a Director row branches');
    assert.ok(rows('main').some(r => r.length === 1), tag + ': a Director row converges');
    managerBranch += rows('mini').filter(r => r.length >= 2).length;
    directorBranch += rows('main').filter(r => r.length === 2).length;
    directorConverge += rows('main').filter(r => r.length === 1).length;
    for (const r of rows('mini').concat(rows('main'))) if (r.length >= 2) two[N[r[0]].kind].add(new Set(r.map(id => N[id].boss)).size);
    // every opponent is on some path: reachable from the start and leading to the Chief Executive
    const fromStart = M.reach(map, map.start);
    for (const id of map.fights) { assert.ok(fromStart.has(id), tag + ' ' + id + ' unreachable'); if (id !== map.end) assert.ok(M.reach(map, id).has(map.end)); }
    // opponents in a row are different people, and no opponent of a tier appears twice on the map (so never twice on a path)
    for (const k of ['mini', 'main']) { const b = map.fights.filter(id => N[id].kind === k).map(id => N[id].boss); assert.equal(new Set(b).size, b.length, tag + ' ' + k + ' repeats'); }
    // the roster report adds up
    const R = M.roster(map);
    assert.equal(R.mini.opponents, rows('mini').reduce((a, r) => a + r.length, 0));
    assert.ok(R.mini.opponents <= R.mini.pool && R.main.opponents <= R.main.pool);
    assert.ok(R.shortages.some(x => /corporate Directors/.test(x)), 'the missing corporate Directors are reported');
    if (w === 10) assert.ok(R.shortages.some(x => /Manager row/.test(x)), '5 Manager rows from 8 Managers: some rows offer one, reported');
  }
  assert.deepEqual([...two.mini].sort(), [2, 3]); assert.deepEqual([...two.main], [2]);
  if (process.env.SHOW) console.log({ maps, managerBranch, directorBranch, directorConverge });
});

test('Managers are mostly from a zone worked on the way to them (their Profession)', () => {
  let n = 0, linked = 0;
  for (const w of [0, 2, 4, 6, 8, 10]) for (const seed of seeds(60)) {
    const map = M.generate({ seed, wins: w }), N = map.nodes;
    const par = {}; for (const id in N) par[id] = []; for (const id in N) for (const t of N[id].next) par[t].push(id);
    for (const id of map.fights) {
      if (N[id].kind !== 'mini') continue;
      const worked = new Set(), seen = new Set(), st = par[id].slice();
      while (st.length) { const q = st.pop(); if (seen.has(q)) continue; seen.add(q); if (N[q].zone) worked.add(N[q].zone); par[q].forEach(x => st.push(x)); }
      n++; if (worked.has(N[id].boss)) linked++;
    }
  }
  const share = linked / n;
  if (process.env.SHOW) console.log('Managers from a zone worked on the way: ' + (share * 100).toFixed(1) + '% of ' + n);
  assert.ok(share > 0.6, 'primarily Profession-specific: ' + share);
});

test('preparation: a fork between every pair of fights, a merchant on every way out of the start, forks offer different purposes', () => {
  let zeroAssignmentForks = 0, forks = 0;
  for (const w of [0, 2, 4, 6, 8, 10]) for (const seed of seeds(80)) {
    const map = M.generate({ seed, wins: w }), N = map.nodes, tag = w + '/' + seed;
    // a stop between every two fights, also before the first Director and before the Chief Executive
    for (const g of M.gapPaths(map)) assert.ok(g.paths.every(p => p.length >= 1), tag);
    const firstMain = map.fightRows.find(r => N[r[0]].kind === 'main'), chief = map.fightRows[map.fightRows.length - 1];
    for (const r of [firstMain, chief]) assert.ok(r.every(id => map.rows[N[id].row - 1].some(q => N[q].next.includes(id))), tag);
    // merchant access from every opening: each of the three first choices reaches a merchant before the first fight
    const firstFightRow = N[map.fights[0]].row;
    for (const id of N[map.start].next) {
      const seen = [id]; let ok = false;
      while (seen.length) { const q = seen.pop(); if (N[q].row >= firstFightRow) continue; if (N[q].kind === 'merchant') { ok = true; break; } N[q].next.forEach(t => seen.push(t)); }
      assert.ok(ok, tag + ': no merchant after opening ' + id);
    }
    // a choice matters beyond the next stop: from some fork, different choices reach different opponents of the next fight
    let differ = false;
    for (const id of [map.start].concat(...map.fightRows.slice(0, -1))) {
      forks++;
      const sets = N[id].next.map(t => M.fightsFrom(map, t).map(f => f.id).sort().join(','));
      if (new Set(sets).size > 1) differ = true;
      const ks = N[id].next.map(t => N[t].kind);
      if (!ks.includes('stretch')) zeroAssignmentForks++;
      else assert.ok(ks.filter(k => k === 'merchant').length <= 1, tag + ': two merchants offered where an Assignment could stand');
    }
    assert.ok(differ, tag + ': some fork changes which opponents can be reached');
  }
  if (process.env.SHOW) console.log('forks with no Assignment (merchant only until services ship): ' + zeroAssignmentForks + ' of ' + forks);
});

test('preview: opponent, tier, Profession, danger and the opponents each choice can reach, before choosing', () => {
  const { map, run } = M.start({ seed: 77, wins: 6, runId: 'preview' });
  const N = map.nodes, v = M.validate(map);
  for (const id in N) {
    const p = M.preview(map, id);
    assert.equal(p.depth, v.depth[id], 'danger depth is the same on every path');
    assert.equal(p.of, map.bracket.stretches + map.bracket.fights);
    if (id !== map.end) assert.ok(p.fights.length >= 1 && p.fights.every(f => FIGHT.has(N[f].kind)), 'a preview always names the next opponents');
    if (FIGHT.has(N[id].kind)) { assert.ok(p.tier && p.boss); assert.equal(p.term, M.term(N[id].kind)); }
    if (N[id].kind === 'stretch') { assert.equal(p.term, 'Assignment'); assert.ok(p.zone.name); assert.ok(p.rooms >= 3 && p.rooms <= 5); }
  }
  // depth climbs: a fight is deeper than every stop before it
  for (let i = 1; i < map.fightRows.length; i++) assert.ok(v.depth[map.fightRows[i][0]] > v.depth[map.fightRows[i - 1][0]]);
  // the run's next opponents follow the choice
  const ch = M.choices(map, run);
  const r1 = M.choose(map, run, ch[0].id, run.rev);
  assert.deepEqual(M.nextFights(map, r1).map(f => f.id).sort(), M.fightsFrom(map, ch[0].id).map(f => f.id).sort());
});

test('services: generated, reachable and visited are counted apart during a run', () => {
  const { map, run } = M.start({ seed: 13, wins: 4, runId: 'svc' });
  const start = M.services(map, null).merchant;
  assert.ok(start.generated > 0); assert.equal(start.reachable, start.generated); assert.equal(start.visited, 0);
  let r = run, sawGap = false;
  while (!r.end) {
    const ch = M.choices(map, r), n = ch.find(c => c.kind === 'merchant') || ch[0];
    r = M.finish(map, M.choose(map, r, n.id, r.rev), n.id, { won: true });
    const s = M.services(map, r).merchant;
    assert.equal(s.generated, start.generated);
    assert.equal(s.visited, r.done.filter(id => map.nodes[id].kind === 'merchant').length);
    assert.ok(s.reachable <= s.generated);
    if (s.reachable + s.visited < s.generated) sawGap = true;
  }
  assert.ok(sawGap, 'skipped merchants are neither reachable nor visited');
});

test('fixtures: service kinds and corporate Directors are placed and counted, and stay out of the game', () => {
  const FX = { zones: ['fx-a', 'fx-b', 'fx-c', 'fx-d', 'fx-e', 'fx-f', 'fx-g', 'fx-h'], minis: ['fx-a', 'fx-b', 'fx-c', 'fx-d', 'fx-e', 'fx-f', 'fx-g', 'fx-h'],
    mains: ['fx-a', 'fx-b', 'fx-c', 'fx-d', 'fx-e', 'fx-f'], corporate: ['fx-legal', 'fx-finance'], chairman: 'fx-chief' };
  const SERVICES = ['merchant', 'fx-break-room', 'fx-closet', 'fx-mystery'];
  let corporate = 0, mixed = 0;
  for (const w of [0, 4, 10]) for (const seed of seeds(60)) {
    const map = M.generate({ seed, wins: w, catalog: FX, fillers: SERVICES });
    assert.equal(M.validate(map).ok, false, 'fixture services are refused by the live validator');
    const v = M.validate(map, { allowKinds: SERVICES.slice(1) });
    assert.ok(v.ok, v.errors.join('; '));
    walkAll(map);
    const N = map.nodes;
    // a fork never offers the same service twice when other services or an Assignment could stand
    for (const id of [map.start].concat(...map.fightRows.slice(0, -1))) { const ks = N[id].next.map(t => N[t].kind).filter(k => k !== 'stretch'); if (new Set(ks).size !== ks.length) assert.ok(!N[id].next.some(t => N[t].kind === 'stretch')); }
    const s = M.services(map, null);
    assert.ok(Object.keys(s).every(k => SERVICES.includes(k)));
    if (Object.keys(s).length > 2) mixed++;
    corporate += map.fights.filter(id => FX.corporate.includes(N[id].boss)).length;
    assert.throws(() => M.toRoute(map), /no stop/, 'a fixture never reaches the game');
  }
  assert.ok(corporate > 0, 'corporate Directors appear when the roster has them');
  assert.ok(mixed > 0, 'several service kinds share a map');
  assert.equal(M.roster(M.generate({ seed: 1, wins: 0, catalog: FX, fillers: SERVICES }), FX).corporate, 2);
});

test('vocabulary: Nodes, Assignments, Managers, Directors, the Chief Executive and a reserved Founder; ids unchanged', () => {
  const W = M.WORLD;
  assert.equal(W.company, 'Baird Brawl Inc.');
  assert.match(W.setting, /Fortune 500 skyscraper/); assert.match(W.setting, /ordinary employees/); assert.match(W.setting, /y\u014dkai/);
  assert.equal(M.term('stretch'), 'Assignment'); assert.equal(M.term('mini'), 'Manager'); assert.equal(M.term('main'), 'Director'); assert.equal(M.term('chairman'), 'Chief Executive'); assert.equal(W.terms.node, 'Node');
  assert.equal(M.tierOf('mini').role, 'mini-boss'); assert.equal(M.tierOf('main').role, 'boss'); assert.equal(M.tierOf('chairman').role, 'final boss');
  const founder = W.tiers.find(t => t.id === 'founder');
  assert.ok(founder.reserved && founder.kind === null && founder.rank > M.tierOf('chairman').rank, 'the Founder sits above the executives, reserved');
  assert.equal(M.tierOf(null), null); assert.equal(M.tierOf('founder'), null);
  assert.equal(W.chiefs[0].name, 'The Chairman'); assert.equal(W.chiefs[0].id, M.GAME_CATALOG.chairman);
  assert.equal(M.zoneInfo('bullet').professionName, 'Policework'); assert.equal(M.zoneInfo('bullet').name, 'Barrage Halls');
  assert.equal(M.zoneInfo('crucible').professionName, 'Firefighting');
  assert.equal(M.zoneInfo('swarm').professionName, 'Extermination'); assert.equal(M.zoneInfo('swarm').name, 'Mothlight');
  assert.equal(M.zoneInfo('drum').profession, null, 'the Drum Vaults Profession is still open');
  for (const z of M.ZONES) assert.ok(M.zoneInfo(z), z);
  assert.ok(W.zones.trials && W.zones.vault, 'Trial Halls and Trap Vault stay zones');
  // Task 11 adds one approved service, the Break Room; every earlier id is unchanged (the merchant is shown as the Utility Closet)
  assert.deepEqual(M.KINDS, ['start', 'stretch', 'merchant', 'mini', 'main', 'chairman', 'breakroom', 'rnd', 'lounge', 'mystery'], 'stop ids are unchanged (Task 12 adds rnd and lounge, Task 13 mystery, at the end)');
  assert.equal(M.term('mystery'), 'Mystery');
  assert.equal(M.term('merchant'), 'Utility Closet'); assert.equal(M.term('breakroom'), 'Break Room');
  for (const banned of ['cache', 'mentor', 'transformation', 'trial', 'shrine', 'vault', 'wager', 'founder']) assert.ok(!M.KINDS.includes(banned), banned);
  // no live map ever holds a Founder or a seventh kind of stop
  for (const w of [0, 10]) for (const seed of seeds(30)) assert.ok(Object.values(M.generate({ seed, wins: w }).nodes).every(n => M.KINDS.includes(n.kind)));
  assert.ok(Object.isFrozen(W) && Object.isFrozen(W.terms) && Object.isFrozen(W.tiers[0]), 'the vocabulary is frozen');
});

test('career and identity: victories move toward Chief Executive; species, job and seniority are independent', () => {
  for (const w of [0, 1, 2, 9, 10, 40]) { const c = M.career(w); assert.equal(c.victories, w); assert.equal(c.bracket, M.bracketFor(w).index); assert.equal(c.toward, 'Chief Executive'); assert.equal(c.ranks, null, 'rank titles stay open'); }
  assert.equal(M.career(0).nextAt, 2); assert.equal(M.career(3).nextAt, 4); assert.equal(M.career(10).nextAt, null);
  assert.equal(M.career(-1).victories, 0); assert.equal(M.career('x').victories, 0);
  const base = { species: 'yokai', job: 'firefighting', wins: 3 };
  const id = M.identity(base);
  assert.deepEqual(id, { species: 'yokai', job: 'firefighting', seniority: 3 });
  // change one field at a time: the others do not move
  assert.deepEqual(M.identity(Object.assign({}, base, { species: 'employee' })), { species: 'employee', job: 'firefighting', seniority: 3 });
  assert.deepEqual(M.identity(Object.assign({}, base, { job: 'policework' })), { species: 'yokai', job: 'policework', seniority: 3 });
  assert.deepEqual(M.identity(Object.assign({}, base, { wins: 11 })), { species: 'yokai', job: 'firefighting', seniority: 11 });
  assert.deepEqual(M.identity({ species: 'dragon', job: 'dj', wins: -2 }), { species: null, job: null, seniority: 0 }, 'nothing unapproved is invented');
  assert.deepEqual(M.identity(null), { species: null, job: null, seniority: 0 });
});

test('a map saved before Task 10 (version 1) still resumes, keeping its path, current stop and owed reward', () => {
  const text = fs.readFileSync(path.join(__dirname, 'tests', 'fixtures', 'map-v1-save.json'), 'utf8');
  const { map, run } = M.resume(text);
  assert.equal(map.v, 1);
  assert.deepEqual(run.done, ['n1.1']); assert.equal(run.cur, 'n2.0'); assert.deepEqual(run.owed, ['old-save:n1.1:clear']);
  let r = M.finish(map, run, run.cur, { won: true });
  while (!r.end) { const n = M.choices(map, r)[0]; r = M.finish(map, M.choose(map, r, n.id, r.rev), n.id, { won: true }); }
  assert.equal(r.end, 'win');
  const d = JSON.parse(text); d.map.nodes[d.map.fights[0]].boss = 'zzz';
  assert.throws(() => M.resume(JSON.stringify(d)), 'a tampered old save is still refused');
});

test('Audit 2 06.22: a door carries its whole offer; an older revision or layout is refused, never re-read as current', () => {
  const R = M.forGame({ runId: 'offer', wins: 2 });
  let cm = R.cm;
  const i = R.first[0], o0 = M.offer(cm);
  assert.deepEqual(o0, { at: cm.run.at, rev: cm.run.rev, sig: cm.map.sig });
  assert.throws(() => M.enterStop(cm, R, i, Object.assign({}, o0, { rev: o0.rev + 1 })), /stale choice/);
  assert.throws(() => M.enterStop(cm, R, i, Object.assign({}, o0, { sig: 'other' })), /stale layout/);
  cm = M.enterStop(cm, R, i, o0);
  const mid = M.offer(cm);                                   // offered while the stop is played: good for the revision after it settles
  assert.equal(mid.at, cm.run.cur); assert.equal(mid.rev, cm.run.rev + 1);
  const nx = R.stops[i].next[0];
  assert.throws(() => M.enterStop(cm, R, nx, mid), /finish the current stop first|stale/);
  cm = M.settleStop(cm, R, i, true);
  cm = M.enterStop(cm, R, nx, mid);
  assert.equal(cm.run.cur, M.nodeOfStop(R, nx));
  assert.throws(() => M.enterStop(cm, R, nx, o0), /stale/, 'the start offer is refused after moving on');
});

test('game side: a stale door from an earlier position is refused; the route carries node seeds', () => {
  const R = M.forGame({ runId: 'stale-door', wins: 2 });
  let cm = R.cm;
  const startNode = cm.run.at;
  const i = R.first[0];
  assert.throws(() => M.enterStop(cm, R, i, 'n9.9'), /stale/);
  cm = M.enterStop(cm, R, i, startNode);
  cm = M.settleStop(cm, R, i, true);
  const nx = R.stops[i].next[0];
  assert.throws(() => M.enterStop(cm, R, nx, startNode), /stale/, 'a door offered at the start is refused after moving on');
  cm = M.enterStop(cm, R, nx, M.nodeOfStop(R, i));
  assert.ok(R.stops.every(s => Number.isInteger(s.seed) && s.seed === cm.map.nodes[s.id].seed));
  // parallel merchants carry different seeds, so their stock differs
  const merch = R.stops.filter(s => s.t === 'merchant');
  assert.equal(new Set(merch.map(s => s.seed)).size, merch.length);
});

test('Audit 2 10.28: no opponent appears twice in a tier on any map (so never twice on a route), across every bracket', () => {
  for (let wins = 0; wins <= 12; wins += 2) for (let seed = 1; seed <= 30; seed++) {
    const R = M.forGame({ runId: 'tier' + seed + ':' + wins, seed, wins }), N = R.cm.map.nodes, seen = new Set();
    for (const id in N) { const n = N[id]; if (n.kind !== 'mini' && n.kind !== 'main') continue; const k = n.kind + ':' + n.boss; assert.ok(!seen.has(k), 'repeat ' + k + ' at seed ' + seed + ', ' + wins + ' wins'); seen.add(k); }
  }
});
