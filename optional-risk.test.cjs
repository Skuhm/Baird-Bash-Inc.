// node --test optional-risk.test.cjs
// Task 14 (BBI-Claude-Tasks-10-18.md, BBI-Planning-3-Handoff.md section 14): Wagers, Overtime and Performance Reviews as rules.
// The game-side checks (real Rooms, the time clock, the Review door, pay through the game's own systems) are tests/risk.cjs.
const test = require('node:test');
const assert = require('node:assert/strict');
const O = require('./optional-risk.js');
const M = require('./campaign-map.js');
const DoorVotes = require('./door-votes.js');

const room = (zone, d, extra) => Object.assign({ zone, design: zone === 'crawl' ? undefined : d, kind: zone === 'crawl' ? d : undefined, k: 'run1:' + zone + ':' + d }, extra || {});
const yes = () => true, no = () => false;

test('every Room design of every zone has a Wager rule, and every rule names a real design', () => {
  for (const z of O.ZONES) {
    const ds = z === 'crawl' ? ['brawl', 'hold', 'storm'] : [0, 1, 2];
    for (const d of ds) assert.ok(O.ROOMS[z + ':' + d], 'missing ' + z + ':' + d);
  }
  assert.equal(Object.keys(O.ROOMS).length, 24);
});

test('14.01 a Wager can be offered in the first ordinary Room, with no unlock (a fresh profile has no Discovery)', () => {
  const o = O.objectives(room('crawl', 'brawl'));
  assert.ok(o.ok);
  assert.deepEqual(o.list.map(x => x.id), ['flawless', 'deadline']);
  const a = O.accept(O.blank(), ['flawless'], Object.assign(room('crawl', 'brawl'), { gold: 30, disc: no }));
  assert.ok(a.ok, a.why);
});

test('14.02 only achievable objectives: no deadline where the Room ends on its own clock, no Spotless where the Room already asks it, no hazard Wager without a lethal Room', () => {
  const outlast = O.objectives(room('swarm', 0));          // Mothlight Outlast: survive 30 s
  assert.deepEqual(outlast.list.map(x => x.id), ['flawless']);
  assert.equal(outlast.held.find(h => h.id === 'deadline').why, O.HELD.clock);
  const spotless = O.objectives(room('trials', 1));        // Trial Halls' Spotless Trial is already "no hits"
  assert.ok(!spotless.list.find(x => x.id === 'flawless'));
  assert.equal(spotless.held.find(h => h.id === 'flawless').why, O.HELD.already);
  const nests = O.objectives(room('crucible', 0));          // the Crucible's floor beats foes
  assert.deepEqual(nests.list.map(x => x.id), ['flawless', 'deadline', 'hazard']);
  const trap6 = O.objectives(room('crucible', 1));          // TRAP 6 is already the hazard goal
  assert.ok(!trap6.list.find(x => x.id === 'hazard'));
  // an impossible Wager is refused even if asked for directly
  const bad = O.accept(O.blank(), ['deadline'], Object.assign(room('swarm', 0), { gold: 99 }));
  assert.ok(!bad.ok); assert.equal(bad.why, O.HELD.clock);
  // no Wager in a fight, in practice or in a PvP run
  for (const x of [{ mini: true }, { boss: true }, { practice: true }, { pvp: true }]) assert.ok(!O.objectives(room('crawl', 'brawl', x)).ok);
  // every Room that offers anything offers a real list, and the Plunge's falls only Spotless (no tested pace)
  assert.equal(O.objectives(room('plunge', 0)).held.find(h => h.id === 'deadline').why, O.HELD.pace);
});

test('14.03 stake, return and the cost of losing are on the card before you accept', () => {
  const c = O.objectives(room('vault', 0)).list;
  for (const x of c) {
    assert.ok(x.stake > 0 && x.ret > x.stake, x.id);
    assert.match(x.lose, /gold is gone/); assert.match(x.win, /gold back/);
    assert.ok(!/\{[tn]\}/.test(x.goal), 'goal text filled: ' + x.goal);
  }
  assert.match(c.find(x => x.id === 'deadline').goal, /90 seconds/);
  assert.match(c.find(x => x.id === 'hazard').goal, /3 foes/);
});

test('14.04 a Wager is personal: each hero has their own state, stake and settlement; a Room settles once', () => {
  const ctx = Object.assign(room('crawl', 'brawl'), { gold: 12, disc: no });
  const a = O.accept(O.blank(), ['flawless'], ctx), b = O.accept(O.blank(), ['deadline'], ctx);
  assert.ok(a.ok && b.ok); assert.equal(a.stake, 10);
  // hero A took a hit, hero B cleared in time
  const sa = O.settle(a.state, { k: ctx.k, won: true, hits: 1, time: 30 }), sb = O.settle(b.state, { k: ctx.k, won: true, hits: 3, time: 30 });
  assert.equal(sa.pay, 0); assert.equal(sb.pay, 22);
  // settle again, stale key, no Wager: nothing
  assert.equal(O.settle(sb.state, { k: ctx.k, won: true, time: 1 }).pay, 0);
  assert.equal(O.settle(O.blank(), { k: ctx.k, won: true }).pay, 0);
  assert.equal(O.settle(b.state, { k: 'other', won: true, time: 1 }).settled, false);
  // the same Room cannot be wagered again after it settled; not enough gold, nothing chosen, a Wager already on
  assert.ok(!O.accept(sb.state, ['flawless'], ctx).ok);
  assert.ok(!O.accept(O.blank(), ['flawless'], Object.assign({}, ctx, { gold: 9 })).ok);
  assert.ok(!O.accept(O.blank(), [], ctx).ok);
  assert.ok(!O.accept(a.state, ['deadline'], ctx).ok);
  // a lost Room loses the Wager; a won Room past the deadline too; the hazard count
  const h = O.accept(O.blank(), ['hazard'], Object.assign(room('crucible', 0), { gold: 10 }));
  assert.equal(O.settle(h.state, { k: 'run1:crucible:0', won: true, env: 2 }).pay, 0);
  assert.equal(O.settle(h.state, { k: 'run1:crucible:0', won: true, env: 3 }).pay, 22);
  assert.equal(O.settle(h.state, { k: 'run1:crucible:0', won: false, env: 9 }).pay, 0);
  assert.equal(O.settle(b.state, { k: ctx.k, won: true, time: 45.01 }).pay, 0);
  // a Room never played to its end: the stake back once, no completion
  const v = O.voidRoom(a.state); assert.equal(v.refund, 10); assert.equal(O.voidRoom(v.state).refund, 0);
  assert.equal(O.settle(v.state, { k: ctx.k, won: true, hits: 0 }).pay, 0);
  // a save keeps it: clean() round trip
  const back = O.clean(JSON.parse(JSON.stringify(a.state))); assert.equal(back.on.k, ctx.k);
});

test('14.18 to 14.20: combinations unlock through Discovery, compatible risks stack, contradictions are refused', () => {
  const ctx = Object.assign(room('vault', 1), { gold: 50 });
  // two Wagers: refused without Discovery, accepted with it, both pay apart
  const two = O.accept(O.blank(), ['flawless', 'hazard'], Object.assign({}, ctx, { disc: no }));
  assert.ok(!two.ok); assert.match(two.why, /Discovery: risk:stack/);
  const ok2 = O.accept(O.blank(), ['flawless', 'hazard'], Object.assign({}, ctx, { disc: id => id === O.DISCOVERY.stack }));
  assert.ok(ok2.ok, ok2.why); assert.equal(ok2.stake, 20);
  const s2 = O.settle(ok2.state, { k: ctx.k, won: true, hits: 1, env: 4 });
  assert.deepEqual(s2.results.map(r => r.ok), [false, true]); assert.equal(s2.pay, 22);
  // the same Wager twice, three Wagers
  assert.match(O.combine([{ kind: 'wager', id: 'flawless' }, { kind: 'wager', id: 'flawless' }], yes).why, /same Wager/);
  assert.match(O.combine([{ kind: 'wager', id: 'a' }, { kind: 'wager', id: 'b' }, { kind: 'wager', id: 'c' }], yes).why, /at most 2/);
  // a Wager inside Overtime needs its own Discovery
  const ot = O.overtimeFor('crucible');
  const inOt = Object.assign(room('crucible', 0), { gold: 20, overtime: ot });
  assert.match(O.accept(O.blank(), ['hazard'], Object.assign({}, inOt, { disc: no })).why, /risk:overtime/);
  assert.ok(O.accept(O.blank(), ['hazard'], Object.assign({}, inOt, { disc: id => id === O.DISCOVERY.overtime })).ok);
  // contradiction: Trap Vault's Lockdown already puts the Room on a clock, so a Deadline Wager is refused (and not offered)
  const lock = O.overtimeFor('vault');
  const vctx = Object.assign(room('vault', 0), { gold: 20, overtime: lock, disc: yes });
  assert.ok(!O.objectives(vctx, lock).list.find(x => x.id === 'deadline'));
  assert.equal(O.accept(O.blank(), ['deadline'], vctx).why, O.HELD.twoClocks);
  const c = O.combine([{ kind: 'wager', id: 'deadline', name: 'Deadline', tags: ['clock'] }, { kind: 'overtime', id: lock.id, name: lock.name, tags: lock.tags }], yes);
  assert.ok(!c.ok); assert.match(c.why, /contradiction: Deadline and Lockdown/);
  // a Review stands alone
  assert.ok(!O.combine([{ kind: 'review', id: 'mini:crawl' }, { kind: 'wager', id: 'flawless' }], yes).ok);
  assert.ok(O.combine([{ kind: 'review', id: 'mini:crawl' }], no).ok);
  // stacking with Discovery and Overtime together: a Wager pair inside Overtime needs both
  const both = O.combine([{ kind: 'wager', id: 'flawless', tags: ['nohit'] }, { kind: 'wager', id: 'hazard', tags: ['env'] }, { kind: 'overtime', id: ot.id, tags: [] }], yes);
  assert.ok(both.ok); assert.deepEqual(both.need.sort(), [O.DISCOVERY.overtime, O.DISCOVERY.stack].sort());
});

test('14.08 every zone has its own Overtime change, written as a mechanic, and the shared rules signal more danger and pay', () => {
  for (const z of O.ZONES) { const R = O.overtimeFor(z); assert.ok(R && R.change && R.name && R.zone === z, z); }
  assert.equal(new Set(O.ZONES.map(z => O.overtimeFor(z).change)).size, 8);
  assert.ok(O.OT.danger >= 1 && O.OT.gold > 1 && O.OT.gift >= 1 && O.OT.hp > 1);
});

test('14.05 to 14.07, 14.10: Overtime rides on Assignments after the first, never changes the map, and keeps its 3 to 5 Rooms', () => {
  let maps = 0, offered = 0, opening = { 0: 0, 1: 0, 2: 0 };
  for (const wins of [0, 1, 2, 4, 6, 8, 10]) for (let seed = 1; seed <= 40; seed++) {
    const map = M.generate({ seed, wins, fillers: ['merchant', 'breakroom'] });
    const sig = map.sig, before = JSON.stringify(map);
    const ids = O.overtimeNodes(map), d = O.before(map);
    maps++;
    assert.equal(JSON.stringify(map), before, 'overtimeNodes changed the map');
    assert.equal(M.signature(map), sig);
    assert.deepEqual(O.overtimeNodes(map), ids, 'not seeded');
    for (const id of ids) {
      const n = map.nodes[id];
      assert.equal(n.kind, 'stretch');
      assert.ok(d[id] >= 1, 'Overtime on a first Assignment');
      assert.ok(n.len >= 3 && n.len <= 5);
    }
    if (ids.length) offered++;
    if (wins < 2) opening[ids.length] = (opening[ids.length] || 0) + 1;
    assert.ok(M.validate(map).ok);
  }
  // the opening bracket aims at 1 to 2 (a tuning hypothesis): report what was generated
  console.log('# Overtime Nodes in opening-bracket maps (count: maps):', JSON.stringify(opening), '· maps with any:', offered + '/' + maps);
  assert.ok(opening[1] + opening[2] > opening[0], 'most opening maps offer Overtime');
  assert.deepEqual(O.overtimeOpen(0), { ok: false, why: 'Overtime opens after your first Assignment' });
  assert.ok(O.overtimeOpen(1).ok);
});

test('14.09 the counts of Overtime generated, reachable and visited are kept apart', () => {
  const map = M.generate({ seed: 7, wins: 0, fillers: ['merchant', 'breakroom'] });
  const ids = O.overtimeNodes(map);
  const reach = id => M.reach(map, id);
  const c0 = O.overtimeCount(map, { at: map.start, done: [] }, reach);
  assert.equal(c0.generated, ids.length); assert.equal(c0.reachable, ids.length); assert.equal(c0.visited, 0);
  if (ids.length) {
    const c1 = O.overtimeCount(map, { at: ids[0], done: [ids[0]] }, reach);
    assert.equal(c1.visited, 1); assert.ok(c1.reachable <= ids.length - 1);
  }
});

test('14.11 to 14.17: Reviews only after beating the ordinary version, one bespoke example per tier, coverage by opponent', () => {
  const fresh = O.bookBlank();
  for (const k of ['mini:crawl', 'main:crawl', 'chair:final']) {
    const r = O.reviewFor(k, fresh); assert.ok(!r.ok); assert.equal(r.why, 'beat the ordinary version first');
    const B = O.bookAdd(fresh, 'beat:' + k).book;
    const ok = O.reviewFor(k, B); assert.ok(ok.ok, k);
    assert.ok(ok.review.changes.length >= 1 && ok.review.kinds.every(x => ['arena', 'pattern', 'objective'].indexOf(x) >= 0), k);
    assert.ok(!ok.review.changes.some(c => /health|damage|HP|faster|stronger/i.test(c) && !/Pattern|Arena|Objective/.test(c)), 'a stat line is not a Review: ' + k);
    assert.ok(ok.review.pay.shards > 0, 'compensation shown');
  }
  assert.equal(O.reviewKey('mini', 'crawl'), 'mini:crawl'); assert.equal(O.reviewKey('boss', 'crawl'), 'main:crawl');
  assert.equal(O.reviewKey('main', 'crawl'), 'main:crawl'); assert.equal(O.reviewKey('chair'), 'chair:final'); assert.equal(O.reviewKey('chairman', 'final'), 'chair:final');
  const none = O.reviewFor('mini:drum', O.bookAdd(fresh, 'beat:mini:drum').book);
  assert.ok(!none.ok); assert.equal(none.why, 'no Review written for this opponent yet');
  const cov = O.coverage();
  assert.equal(cov.length, 17);
  const tiers = t => cov.filter(r => r.tier === t && r.review).length;
  assert.ok(tiers('mini') >= 1 && tiers('main') >= 1 && tiers('chair') === 1);
  console.log('# Review coverage:', cov.map(r => r.key + (r.review ? '+' : '-')).join(' '));
});

test('the profile record: old saves migrate without inventing Managers, entries are kept once', () => {
  const m = O.bookMigrate({ wk: { marks: ['crawl', 'drum', 'junk'] }, wins: 1 });
  assert.deepEqual(m.beat.sort(), ['chair:final', 'main:crawl', 'main:drum']);
  assert.ok(!m.beat.some(x => x.indexOf('mini:') === 0));
  assert.deepEqual(O.bookMigrate({}).beat, []);
  const a = O.bookAdd(O.bookBlank(), 'beat:mini:crawl'); assert.ok(a.added);
  const b = O.bookAdd(a.book, 'beat:mini:crawl'); assert.ok(!b.added); assert.equal(b.book.beat.length, 1);
  assert.ok(!O.bookAdd(a.book, 'nonsense').added);
  assert.deepEqual(O.bookClean({ beat: ['x', 'x', 5], rv: null }).beat, ['x']);
});

test('14.22 Overtime and Review pay settles once per Node', () => {
  let L = [];
  const a = O.payOnce(L, 'r1:n3.0:ot'); assert.ok(a.ok); L = a.paid;
  const b = O.payOnce(L, 'r1:n3.0:ot'); assert.ok(!b.ok); assert.equal(b.paid.length, 1);
  assert.ok(!O.payOnce(L, '').ok);
});

test('14.21 a shared escalation is a ballot under the door-vote rules (majority, ties to guests, open cases take nothing)', () => {
  // the game puts Overtime behind two gates and the Review beside its fight door, so the existing DoorVotes rules decide
  const V = (doors) => doors.map((d, i) => ({ id: i, door: d, guest: i > 0, lead: i === 0 }));
  assert.equal(DoorVotes.tally(V([0, 1])).door, 1);          // two players split: the guest's choice
  assert.equal(DoorVotes.tally(V([1, 1, 0])).door, 1);       // three players: majority
  assert.equal(DoorVotes.tally(V([0, 0, 1, 1])).door, 1);    // host and a guest against two guests: the guest-backed side of the 2-2 wins
});

test('Audit 2 P0 merge: two Review records join; nothing is lost and nothing repeats', () => {
  const a = O.bookAdd(O.bookBlank(), 'beat:main:crawl').book, b = O.bookAdd(O.bookAdd(O.bookBlank(), 'rv:main:crawl').book, 'beat:main:crawl').book;
  const ab = O.bookMerge(a, b);
  assert.deepStrictEqual(ab.beat, ['main:crawl']); assert.deepStrictEqual(ab.rv, ['main:crawl']);
  assert.deepStrictEqual(O.bookMerge(ab, b), ab); assert.deepStrictEqual(O.bookMerge(a, null), O.bookClean(a));
});

test('index.html carries this exact copy of optional-risk.js', () => {
  const fs = require('fs'), path = require('path');
  const src = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const mod = fs.readFileSync(path.join(__dirname, 'optional-risk.js'), 'utf8').replace(/\nif \(typeof module !== 'undefined'\) module\.exports = OptionalRisk;\n?$/, '\n');
  assert.ok(src.includes(mod.trim()), 'the copy in index.html differs from optional-risk.js');
});
