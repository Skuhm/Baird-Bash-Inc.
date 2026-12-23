// node --test run-services.test.cjs
// Task 11 (BBI-Claude-Tasks-10-18.md, BBI-Planning-3-Handoff.md section 11): Break Room, Utility Closet ledgers, offer history and
// Lost & Found rules, with a fixture catalog (made-up items, so the rules are tested apart from the game's own lists), plus the
// live map's service placement. The game-side checks are tests/services.cjs.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./run-services.js');
const M = require('./campaign-map.js');

// fixture catalog: powers p1..p4 (families a, b), a duo d-ab needing families a and b, boost b1, charms c-cheap / c-dear, masteries, inspirations
const FAMS = { p1: 'a', p2: 'a', p3: 'b', p4: 'b' };
const CAT = {
  typeOf(t, id) {
    if (t === 'charm') return /^c-/.test(id) ? 'charm' : null;
    if (t === 'mastery') return /^m-/.test(id) ? 'mastery' : null;
    if (t === 'insp') return /^i-/.test(id) ? 'insp' : null;
    if (t === 'prize') return null;
    if (/^p\d$/.test(id) || id === 'd-ab') return 'power';
    if (/^b\d$/.test(id)) return 'boost';
    return null;
  },
  value(type, id) { return type === 'charm' ? (id === 'c-dear' ? 8 : 4) : type === 'boost' ? 5 : type === 'power' ? 7 : type === 'mastery' ? 12 : 14; },
  max(type, id) { return id === 'd-ab' ? 1 : type === 'power' ? 3 : 2; },
  check(B) {
    if (B.pw['d-ab'] && !(Object.keys(B.pw).some(id => FAMS[id] === 'a') && Object.keys(B.pw).some(id => FAMS[id] === 'b'))) return 'the duo needs both families';
    return '';
  }
};
const build = (o) => Object.assign(S.blankBuild(3), o);

test('Break Room: Take a Nap always, two rotating extras, amenity hook, one recovery and one choice per Node', () => {
  const seen = new Set();
  for (let seed = 0; seed < 400; seed++) {
    const m = S.breakMenu(seed * 2654435761);
    assert.equal(m.acts.length, 3, 'exactly three activities');
    assert.equal(m.acts[0], 'nap', 'Take a Nap is always offered');
    assert.equal(new Set(m.acts).size, 3);
    assert.ok(m.acts.slice(1).every(a => S.EXTRAS.includes(a)));
    seen.add(m.acts.slice(1).sort().join('+'));
    assert.deepEqual(S.breakMenu(seed * 2654435761), m, 'the same Node shows the same menu');
  }
  assert.equal(seen.size, 3, 'every pair of extras appears');
  // amenity hook: a permanent amenity that the profile owns changes the menu; none ship
  assert.equal(S.AMENITIES.length, 0);
  S.AMENITIES.push({ id: 'fx-sofa', owns: p => !!p.sofa, apply: m => Object.assign(m, { heal: m.heal + 0.05 }) });
  try { assert.equal(S.breakMenu(1, { sofa: 1 }).heal, S.BREAK.heal + 0.05); assert.deepEqual(S.breakMenu(1, { sofa: 1 }).amen, ['fx-sofa']); assert.equal(S.breakMenu(1, {}).heal, S.BREAK.heal); }
  finally { S.AMENITIES.length = 0; }
  // one recovery per Node, however often it is entered
  let s = S.blank(); let r = S.breakEnter(s, 'n3'); assert.equal(r.heal, true); s = r.s;
  r = S.breakEnter(s, 'n3'); assert.equal(r.heal, false, 'a reload or a revisit heals nothing more');
  assert.equal(S.breakEnter(s, 'n5').heal, true, 'another Break Room heals again');
  // one choice or leave
  const m = S.breakMenu(7);
  assert.equal(S.breakChoose(s, 'n9', 'nap', m).ok, false, 'no choice in a room never entered');
  assert.equal(S.breakChoose(s, 'n3', 'nope', m).ok, false, 'not on the menu');
  const off = S.EXTRAS.find(a => !m.acts.includes(a));
  assert.equal(S.breakChoose(s, 'n3', off, m).ok, false, 'an extra not drawn here');
  const c = S.breakChoose(s, 'n3', m.acts[1], m); assert.ok(c.ok);
  assert.equal(S.breakChoose(c.s, 'n3', 'nap', m).ok, false, 'one choice only');
  assert.equal(S.breakChoice(c.s, 'n3'), m.acts[1]);
  assert.equal(S.breakChoose(s, 'n3', 'leave', m).ok, true, 'leaving is a choice too');
  // Coffee: through the next Node only
  const cf = S.coffeeGive(S.blank(), 4);
  assert.deepEqual([3, 4, 5, 6].map(d => S.coffeeOn(cf, d)), [true, true, true, false]);
  assert.equal(S.coffeeOn(S.blank(), 0), false);
});

test('Utility Closet ledgers: one reservation for a later visit, buyback at the sale price this visit only, one deal per visit', () => {
  let s = S.blank();
  let r = S.reserve(s, { t: 'charm', id: 'c-dear' }, 40, 'v1'); assert.ok(r.ok); s = r.s;
  assert.equal(S.reserve(s, { t: 'power', id: 'p1' }, 35, 'v1').ok, false, 'one reservation at a time');
  assert.equal(S.due(s, 'v1').length, 0, 'not at the Closet that took it');
  assert.equal(S.due(s, 'v2').length, 1, 'waiting at the next Closet opened');
  assert.equal(S.due(s, 'v2')[0].price, 40, 'at the price it was reserved at');
  assert.equal(S.due(s, 'v3').length, 1, 'a Closet skipped (never opened) used nothing: still waiting at the one after');
  s = S.unreserve(s, 'charm', 'c-dear'); assert.equal(S.due(s, 'v2').length, 0);
  // buyback
  s = S.sold(s, 'v2', 'c-cheap', 10); s = S.sold(s, 'v2', 'c-dear', 20);
  assert.deepEqual(S.buybacks(s, 'v2').map(x => x.value), [10, 20]);
  assert.equal(S.buybacks(s, 'v3').length, 0, 'gone at another visit');
  r = S.boughtBack(s, 'v2', 1); assert.ok(r.ok); assert.equal(r.item.value, 20); s = r.s;
  assert.equal(S.boughtBack(s, 'v2', 1).ok, false, 'bought back once');
  s = S.sold(s, 'v4', 'c-cheap', 10); assert.deepEqual(S.buybacks(s, 'v4').map(x => x.id), ['c-cheap'], 'a new visit starts a new list');
  assert.equal(S.buybacks(S.leaveCloset(s, 'v4'), 'v4').length, 0);
  // under-the-counter deal
  assert.equal(S.underTaken(s, 'v2'), false); s = S.takeUnder(s, 'v2'); assert.equal(S.underTaken(s, 'v2'), true); assert.equal(S.underTaken(s, 'v5'), false);
});

test('offer history: real alternatives, acquisition link, source, cost, tier, owner, dependencies and version survive a save', () => {
  let s = S.blank();
  s = S.record(s, { src: { k: 'bless', at: 'n2.1', room: 4 }, taken: { t: 'power', id: 'p1', n: 2 }, alts: [{ t: 'power', id: 'p3' }, { t: 'power', id: 'p1' }, { t: 'power', id: 'p4' }], cost: 0, tier: 'power', seat: 1, deps: [] });
  s = S.record(s, { src: { k: 'closet', at: 'n3.0' }, taken: { t: 'charm', id: 'c-cheap' }, alts: [], cost: 20, tier: 'common', seat: 1 });
  const [a, b] = S.entries(s);
  assert.deepEqual(a.alts, [{ t: 'power', id: 'p3' }, { t: 'power', id: 'p4' }], 'the taken card is not its own alternative');
  assert.deepEqual([a.id, a.v, a.seat, a.src.k, a.src.at, a.src.room, a.taken.n, a.tier, a.claimed], ['h1', S.VERSION, 1, 'bless', 'n2.1', 4, 2, 'power', null]);
  assert.deepEqual([b.cost, b.src.k, b.alts.length], [20, 'closet', 0]);
  const back = S.normalize(JSON.parse(JSON.stringify(s)), 5);
  assert.deepEqual(back.hist, s.hist, 'a save keeps every field');
  assert.equal(back.hist.legacy, false);
  assert.throws(() => S.record(s, { taken: {} }), /taken/);
});

test('old saves: a missing or damaged record never invents history', () => {
  const legacy = S.normalize(undefined, 6);
  assert.equal(legacy.hist.legacy, true, 'a hero holding things with no record: legacy');
  assert.equal(legacy.hist.e.length, 0, 'and nothing made up');
  assert.equal(S.normalize(undefined, 0).hist.legacy, false, 'a fresh hero is not legacy');
  const half = S.normalize({ v: 1, rsv: [{ t: 'charm', id: 'c-dear', price: 40, from: 'v1' }] }, 3);
  assert.equal(half.hist.legacy, true); assert.equal(half.rsv.length, 1, 'other ledgers are kept');
  const junk = S.normalize({ hist: { e: [null, { id: 'h1' }, { id: 'h2', taken: { t: 'power', id: 'p1' }, alts: [] }] }, br: 5, rsv: 'x', cap: { 'c-dear': 4 } }, 2);
  assert.equal(junk.hist.e.length, 1, 'broken entries are dropped, good ones kept');
  assert.deepEqual(junk.br, {}); assert.deepEqual(junk.rsv, []); assert.equal(junk.cap['c-dear'], 4);
  const newer = S.normalize({ hist: { v: S.VERSION + 1, n: 1, e: [] } }, 0);
  assert.equal(newer.hist.legacy, true, 'a record from a newer build is treated as incomplete');
});

function withHistory() {
  let s = S.blank();
  s = S.record(s, { src: { k: 'bless' }, taken: { t: 'power', id: 'p1' }, alts: [{ t: 'power', id: 'p2' }, { t: 'power', id: 'p3' }] });
  s = S.record(s, { src: { k: 'charm' }, taken: { t: 'charm', id: 'c-cheap' }, alts: [{ t: 'charm', id: 'c-dear' }] });
  s = S.record(s, { src: { k: 'gift' }, taken: { t: 'mastery', id: 'm-a' }, alts: [{ t: 'insp', id: 'i-b' }, { t: 'mastery', id: 'm-c' }] });
  s = S.record(s, { src: { k: 'prize' }, taken: { t: 'prize', id: 'hoard' }, alts: [{ t: 'prize', id: 'feast' }] });
  return s;
}

test('Reclaim: an owned acquisition for a genuine declined alternative, previewed, once, with the sale value capped', () => {
  const s = withHistory();
  const B = build({ pw: { p1: 1, p3: 1, 'd-ab': 1 }, ch: ['c-cheap', null, null], ms: ['m-a'], ins: ['i-a'] });
  const list = S.reclaimable(s, B, CAT);
  assert.deepEqual(list.map(r => r.entry.taken.id), ['p1', 'c-cheap', 'm-a'], 'prizes are not build items');
  // family and Duo revalidation: giving up p1 (the only family a power) for p3 breaks the duo; for p2 it is fine
  const pw = list[0].alts;
  assert.equal(pw.find(a => a.id === 'p2').ok, true);
  assert.equal(pw.find(a => a.id === 'p3').ok, false); assert.match(pw.find(a => a.id === 'p3').why, /duo/);
  // cross-type: a mastery for a declined inspiration
  assert.equal(list[2].alts.find(a => a.id === 'i-b').ok, true);
  // the charm: same slot, sale value capped at the cheap charm's worth
  const pv = S.reclaimPreview(s, B, CAT, list[1].entry, 0);
  assert.ok(pv.ok); assert.equal(pv.build.ch[0], 'c-dear'); assert.equal(pv.cap, 4);
  // apply, and the duplicate claim / repeated confirmation
  const r = S.reclaim(s, B, CAT, list[1].entry.id, 0, 'lf1', 'op-1');
  assert.ok(r.ok, r.why); assert.deepEqual(r.B.ch, ['c-dear', null, null]); assert.equal(r.s.cap['c-dear'], 4);
  const again = S.reclaim(r.s, r.B, CAT, list[1].entry.id, 0, 'lf1', 'op-1'); assert.equal(again.ok, false); assert.equal(again.dup, true, 'the same confirmation twice does nothing');
  assert.equal(S.reclaim(r.s, r.B, CAT, list[0].entry.id, 0, 'lf1', 'op-2').ok, false, 'one claim per visit');
  const later = S.reclaim(r.s, r.B, CAT, list[1].entry.id, 0, 'lf2', 'op-3'); assert.equal(later.ok, false); assert.match(later.why, /already reclaimed/);
  // the item a Reclaim gives is never reclaimable (no chains), and its record says where it came from
  const last = S.entries(r.s)[S.entries(r.s).length - 1];
  assert.deepEqual([last.src.k, last.taken.id, last.alts.length, last.claimed], ['reclaim', 'c-dear', 0, 'reclaimed']);
  assert.ok(!S.reclaimable(r.s, r.B, CAT).some(x => x.entry.taken.id === 'c-dear'));
  // value: the budget counts the reclaimed charm at its cap, so a rebuild cannot turn it into a dearer charm for sale
  assert.equal(S.budget(r.s, r.B, CAT).charm.v, 4);
  // not held any more: no reclaim
  assert.ok(!S.reclaimable(s, build({ pw: { p3: 1 }, ch: ['c-cheap', null, null] }), CAT).some(x => x.entry.taken.id === 'p1'));
  // an alternative already held
  const B2 = build({ pw: { p1: 1, p2: 3 }, ch: [null, null, null] });
  assert.match(S.reclaimable(s, B2, CAT)[0].alts.find(a => a.id === 'p2').why, /already hold/);
});

test('Rebuild: equivalent quantity, type and worth; legal result; preview and cancel; once; no value made', () => {
  const s = S.blank();
  const B0 = build({ pw: { p1: 2, p3: 1, b1: 1 }, ch: ['c-cheap', 'c-cheap2', null], ms: ['m-a'], ins: ['i-a'] });
  const CAT2 = Object.assign({}, CAT, { typeOf: (t, id) => (id === 'c-cheap2' ? 'charm' : CAT.typeOf(t, id)) });
  const bud = S.budget(s, B0, CAT2);
  assert.deepEqual([bud.power.n, bud.boost.n, bud.charm.n, bud.mastery.n, bud.insp.n], [3, 1, 2, 1, 1]);
  assert.equal(bud.charm.v, 8);
  // fine: same counts, different picks, within worth
  const ok = build({ pw: { p2: 1, p4: 2, b1: 1 }, ch: ['c-cheap', null, 'c-cheap2'], ms: ['m-c'], ins: ['i-b'] });
  assert.equal(S.rebuildCheck(s, B0, ok, CAT2), '');
  // fewer is allowed
  assert.equal(S.rebuildCheck(s, B0, build({ pw: { p2: 1 }, ch: [null, null, null] }), CAT2), '');
  // quantity, type and worth limits
  assert.match(S.rebuildCheck(s, B0, Object.assign({}, ok, { pw: { p2: 2, p4: 2, b1: 1 } }), CAT2), /more power/);
  assert.match(S.rebuildCheck(s, B0, Object.assign({}, ok, { ms: ['m-c', 'm-d'] }), CAT2), /more mastery/);
  assert.match(S.rebuildCheck(s, B0, Object.assign({}, ok, { ch: ['c-dear', 'c-cheap', null] }), CAT2), /charm worth more/, 'a dearer charm costs worth the budget does not have');
  assert.match(S.rebuildCheck(s, B0, Object.assign({}, ok, { pw: { p3: 1, 'd-ab': 1, b1: 1 } }), CAT2), /duo/, 'family and Duo revalidation');
  assert.match(S.rebuildCheck(s, B0, Object.assign({}, ok, { ch: ['c-cheap', 'c-cheap', null] }), CAT2), /twice/);
  assert.match(S.rebuildCheck(s, B0, Object.assign({}, ok, { ch: ['c-cheap', null, null, 'c-cheap2'] }), CAT2), /slots/, 'capacity');
  assert.match(S.rebuildCheck(s, B0, Object.assign({}, ok, { pw: { p2: 4 } }), CAT2), /cap|more power/);
  // cancel is simply not confirming: nothing changes before rebuild()
  const r = S.rebuild(s, B0, ok, CAT2, 'lf9', 'rb-1');
  assert.ok(r.ok, r.why); assert.deepEqual(r.B, ok);
  assert.deepEqual(r.diff.got.map(x => x.id).sort(), ['i-b', 'm-c', 'p2', 'p4'].sort());
  assert.equal(S.rebuild(r.s, B0, ok, CAT2, 'lf9', 'rb-1').dup, true, 'a repeated confirmation does nothing');
  assert.equal(S.rebuild(r.s, ok, B0, CAT2, 'lf9', 'rb-2').ok, false, 'one claim per visit');
  const e = S.entries(r.s); assert.equal(e[e.length - 1].src.k, 'rebuild');
  // legacy: a run with no recorded history can rebuild (eligible reconstruction) though it has nothing to reclaim
  const old = S.normalize(undefined, 6);
  assert.equal(S.reclaimable(old, B0, CAT2).length, 0);
  assert.ok(S.rebuild(old, B0, ok, CAT2, 'lf1', 'rb-x').ok);
});

test('the live map places Utility Closets and Break Rooms; every service is generated, reachable and visited apart', () => {
  const stats = {};
  for (const w of [0, 2, 4, 6, 8, 10]) {
    const tally = { closet: [], breakroom: [], forks: 0, zeroForks: 0 };
    for (let i = 0; i < 120; i++) {
      const R = M.forGame({ runId: 'svc' + w + ':' + i, wins: w });
      const map = R.cm.map, v = M.validate(map);
      assert.ok(v.ok, v.errors.join('; '));
      assert.ok(R.stops.some(st => st.t === 'merchant') && R.stops.every(st => ['stretch', 'merchant', 'break', 'rnd', 'lounge', 'mystery', 'mini', 'boss', 'chair'].includes(st.t)));   // Task 13 adds the Mystery Node
      const sv = M.services(map, null);
      tally.closet.push((sv.merchant || {}).generated | 0); tally.breakroom.push((sv.breakroom || {}).generated | 0);
      // every Break Room stop carries its node's seed (its menu) and a way on
      for (const st of R.stops) if (st.t === 'break') { assert.ok(Number.isInteger(st.seed)); assert.ok(st.next.length >= 1); }
    }
    const avg = a => +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2);
    stats[w] = { closets: avg(tally.closet), breakRooms: avg(tally.breakroom), mapsWithBreakRoom: tally.breakroom.filter(n => n > 0).length + '/120' };
    assert.ok(tally.breakroom.some(n => n > 0), 'Break Rooms appear at ' + w + ' wins');
  }
  if (process.env.SHOW) console.log(JSON.stringify(stats));
  // the generator on its own still defaults to merchants only (Task 10's fixtures and saves are unchanged)
  assert.ok(Object.values(M.generate({ seed: 5, wins: 0 }).nodes).every(n => n.kind !== 'breakroom'));
});

test('index.html carries this exact copy of run-services.js', () => {
  const fs = require('fs'), path = require('path');
  const src = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const mod = fs.readFileSync(path.join(__dirname, 'run-services.js'), 'utf8').replace("'use strict';\n", '').replace("if (typeof module !== 'undefined') module.exports = RunServices;\n", '');
  assert.ok(src.includes(mod), 'the copy in index.html differs from run-services.js');
});

/* V, Dec 23: a run's first three choices are Assignments only. Walks every path of each map to the third real choice */
test('the live map: the first three real choices offer Assignments only, Closets stay few after that, and one is always within reach', () => {
  const FIGHTS = ['mini', 'main', 'chairman'];
  for (const w of [0, 2, 4, 6, 8, 10]) {
    let closets = 0;
    for (let i = 0; i < 60; i++) for (const shared of [false, true]) {
      const map = M.forGame({ runId: 'late' + w + ':' + i, wins: w, shared }).cm.map, N = map.nodes;
      // made: real choices taken so far. Every door shown up to and with the third one is an Assignment (or the one way on to a fight)
      const walk = (id, made) => { if (made >= 3) return; const real = N[id].next.length > 1; for (const t of N[id].next) { assert.ok(N[t].kind === 'stretch' || FIGHTS.includes(N[t].kind), N[t].kind + ' after ' + made + ' choices at ' + t); if (real) assert.equal(N[t].kind, 'stretch'); walk(t, made + (real ? 1 : 0)); } };
      walk(map.start, 0);
      assert.ok([...M.reach(map, map.start)].some(id => N[id].kind === 'merchant'));
      if (!shared) closets += Object.values(N).filter(n => n.kind === 'merchant').length;
    }
    assert.ok(closets / 60 < 6, 'Closets per map at ' + w + ' wins: ' + closets / 60);
  }
  // the map's own check holds the rule: the same map read as if four choices had to pass refuses its first side stops
  const bad = M.forGame({ runId: 'late', wins: 0 }).cm.map; assert.equal(bad.rules.sideAfter, 3); bad.rules.sideAfter = 4; delete bad.sig;
  assert.ok(M.validate(bad).errors.some(e => /side stop is offered too early/.test(e)), 'the map\u2019s own check refuses an early side stop');
});
