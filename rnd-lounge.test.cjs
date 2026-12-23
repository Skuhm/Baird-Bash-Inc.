// node --test rnd-lounge.test.cjs
// Task 12 (BBI-Claude-Tasks-10-18.md, BBI-Planning-3-Handoff.md section 12): R&D procedures and the Executive Lounge record, with a
// fixture catalog (made-up Powers, so the rules are tested apart from the game's lists), plus the map side: R&D and Lounge placement,
// Corporate Restructuring and its revalidation. The game-side checks are tests/rnd-lounge.cjs.
const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('./rnd-lounge.js');
const M = require('./campaign-map.js');
const S = require('./run-services.js');

// fixture: families a, b, c. a1 a2 b1 b2 (cap 3), c1 (cap 1), a3 needs a1 (a prerequisite), duo d-ab needs families a and b and its
// trigger comes from b2, evolution e-a1 needs a1 Lv 3 and charm x-evo, rule r1
const P = {
  a1: { fam: 'a', max: 3, kind: 'power' }, a2: { fam: 'a', max: 3, kind: 'power' }, a3: { fam: 'a', max: 3, kind: 'power', req: ['a1'] },
  b1: { fam: 'b', max: 3, kind: 'power' }, b2: { fam: 'b', max: 3, kind: 'power' }, c1: { fam: 'c', max: 1, kind: 'power' },
  'd-ab': { fams: ['a', 'b'], max: 1, kind: 'duo' }, 'e-a1': { base: 'a1', charm: 'x-evo', max: 1, kind: 'evo' }, r1: { max: 1, kind: 'rule' }
};
const fam = (B, f) => Object.keys(B.pw).some(id => P[id] && P[id].fam === f && B.pw[id] > 0);
const CAT = {
  powers: P,
  check(B) {
    if (B.pw['d-ab'] && !(fam(B, 'a') && fam(B, 'b'))) return 'the duo needs both families';
    if (B.pw['e-a1'] && ((B.pw.a1 | 0) < 3 || B.ch.indexOf('x-evo') < 0)) return 'the evolution needs a1 Lv 3 and its charm';
    return '';
  },
  works(B) {
    const out = [];
    for (const id in B.pw) {
      if (id === 'd-ab') { if (B.pw.b2) out.push(id); continue; }
      if (P[id] && P[id].req) { if (P[id].req.some(r => B.pw[r])) out.push(id); continue; }
      if (P[id]) out.push(id);
    }
    if (B.ch.indexOf('x-syn') >= 0 && B.pw.b1) out.push('x-syn');   // a synergy charm set off by b1
    return out;
  }
};
const build = (pw, ch) => Object.assign(S.blankBuild(3), { pw, ch: ch || [null, null, null] });
const ids = list => list.map(x => x.target || x.from || x.victim);

test('no Powers: nothing is feasible, the visit offers no procedure and no operation can be applied', () => {
  const B = build({});
  assert.deepEqual(L.feasible(B, CAT), []);
  const o = L.rndOpen(L.blank(), 'v0', 11, B, CAT);
  assert.deepEqual(o.procs, []);
  const r = L.rndApply(o.s, B, CAT, 'v0', { p: 'refine', target: 'a1' }, 'op');
  assert.equal(r.ok, false);
});

test('one Power: Sacrifice needs two, so at most three procedures, each distinct; fewer when constrained', () => {
  const B = build({ a1: 1 });
  const f = L.feasible(B, CAT);
  assert.deepEqual(f, ['convert', 'experiment', 'refine']);
  for (let seed = 0; seed < 40; seed++) { const d = L.draw(seed, B, CAT); assert.equal(d.length, 3); assert.equal(new Set(d).size, 3); }
  // all four feasible: three drawn by seed, distinct, and the seed decides which one is left out
  const B4 = build({ a1: 1, b1: 1 });
  assert.deepEqual(L.feasible(B4, CAT), L.PROCS);
  const seen = new Set();
  for (let seed = 0; seed < 60; seed++) { const d = L.draw(seed, B4, CAT); assert.equal(d.length, 3); assert.equal(new Set(d).size, 3); seen.add(L.PROCS.find(p => d.indexOf(p) < 0)); }
  assert.equal(seen.size, 4, 'each procedure is sometimes the one left out');
});

test('all capped: no Refinement, Experiment or Sacrifice target; Conversion alone remains when an equivalent exists', () => {
  const B = build({ a1: 3, b1: 3 });
  assert.deepEqual(L.feasible(B, CAT), ['convert']);
  // c1 has cap 1, so a Lv 3 Power cannot become it; a2/a3 are the same family; b2 fits
  const conv = L.options(B, CAT).convert;
  assert.ok(conv.some(x => x.from === 'a1' && x.to === 'b2' && x.n === 3));
  assert.ok(!conv.some(x => x.to === 'c1'), 'an equivalent must hold the same level');
  assert.ok(!conv.some(x => x.from === 'a1' && P[x.to].fam === 'a'), 'Conversion goes to another family');
  // everything of every family held at cap: nothing at all
  assert.deepEqual(L.feasible(build({ a1: 3, a2: 3, a3: 3, b1: 3, b2: 3, c1: 1 }), CAT), []);
});

test('the visit is fixed: reopening shows the same procedures; one confirmed operation; a resend does nothing; no currency anywhere', () => {
  const B = build({ a1: 1, b1: 1 });
  let o = L.rndOpen(L.blank(), 'v1', 3, B, CAT);
  const again = L.rndOpen(o.s, 'v1', 999, build({}), CAT);
  assert.deepEqual(again.procs, o.procs, 'reopening keeps the drawn procedures');
  const p = o.procs.find(x => x === 'refine') ? 'refine' : o.procs.find(x => x === 'sacrifice') ? 'sacrifice' : o.procs[0];
  const op = p === 'refine' ? { p, target: 'a1' } : p === 'sacrifice' ? { p, victim: 'b1', target: 'a1' } : p === 'convert' ? { p, from: 'a1', to: 'b2' } : { p, target: 'a1' };
  // decline: a preview changes nothing
  const pv = L.preview(o.s, B, CAT, 'v1', op);
  assert.ok(pv.ok);
  assert.deepEqual(B.pw, { a1: 1, b1: 1 });
  const r = L.rndApply(o.s, B, CAT, 'v1', op, 'v1:rd');
  assert.ok(r.ok);
  const dup = L.rndApply(r.s, r.B, CAT, 'v1', op, 'v1:rd');
  assert.ok(dup.dup && !dup.ok, 'the same confirmation again does nothing');
  const second = L.rndApply(r.s, r.B, CAT, 'v1', { p: 'refine', target: 'a1' }, 'v1:other');
  assert.equal(second.ok, false, 'one operation per visit');
  assert.ok(!('gold' in r.s) && JSON.stringify(r.s).indexOf('cost') < 0, 'the record holds no price');
  // a procedure not drawn for this visit is refused
  const missing = L.PROCS.find(x => o.procs.indexOf(x) < 0);
  if (missing) assert.equal(L.preview(o.s, B, CAT, 'v1', { p: missing, target: 'a1' }).ok, false);
});

test('Sacrifice destroys one Power to strengthen another, within caps; it never destroys what a Duo or an evolution needs', () => {
  const B = build({ a1: 1, b1: 2 });
  const sac = L.options(B, CAT).sacrifice;
  const x = sac.find(s => s.victim === 'b1' && s.target === 'a1');
  assert.deepEqual(x.B.pw, { a1: 3 });   // +2 levels
  const y = sac.find(s => s.victim === 'a1' && s.target === 'b1');
  assert.deepEqual(y.B.pw, { b1: 3 }, 'one level of room: +1 only, never past the cap');
  // a Duo needs both families: its only b Power cannot be sacrificed; the Duo itself can be
  const D = build({ a1: 1, b2: 1, 'd-ab': 1 });
  const ds = L.options(D, CAT).sacrifice;
  assert.ok(!ds.some(s => s.victim === 'b2'), 'b2 is the Duo\u2019s only b Power and its trigger');
  assert.ok(ds.some(s => s.victim === 'd-ab' && s.target === 'a1'));
  // an evolution needs its base at Lv 3
  const E = build({ a1: 3, b1: 1, 'e-a1': 1 }, ['x-evo', null, null]);
  assert.ok(!L.options(E, CAT).sacrifice.some(s => s.victim === 'a1'));
});

test('Conversion: an eligible equivalent in another family at the same level, and only when the result keeps every trigger', () => {
  const B = build({ a1: 2, a3: 1 });
  const conv = L.options(B, CAT).convert;
  assert.ok(!conv.some(x => x.from === 'a1'), 'a3 needs a1: converting a1 would leave a3 with nothing to set it off');
  assert.ok(conv.some(x => x.from === 'a3' && x.to === 'b1' && x.n === 1));
  // trigger-dependent Duo: b2 sets off the Duo, so b2 cannot convert away; b1 can (the Duo keeps family b through b2)
  const D = build({ a1: 1, b1: 1, b2: 1, 'd-ab': 1 });
  const dc = L.options(D, CAT).convert;
  assert.ok(!dc.some(x => x.from === 'b2'));
  assert.ok(dc.some(x => x.from === 'b1' && x.to === 'c1'));
  // a synergy charm's trigger: x-syn needs b1, so b1 cannot convert away while x-syn is slotted (a full charm row stays as it is)
  const F = build({ b1: 1, a1: 1 }, ['x-syn', 'x-evo', 'x-other']);
  assert.ok(!L.options(F, CAT).convert.some(x => x.from === 'b1'));
  for (const list of Object.values(L.options(F, CAT))) for (const x of list) if (x.B) assert.deepEqual(x.B.ch, F.ch, 'charms never change');
});

test('Experimentation: a compatible randomized result, every outcome disclosed with odds summing to one, the roll fixed per visit', () => {
  const B = build({ a1: 1, b1: 1 });
  const ex = L.experimentOutcomes(B, CAT, 'a1');
  assert.deepEqual(ex.map(x => x.k), ['breakthrough', 'stable', 'mutation', 'setback']);
  assert.ok(Math.abs(ex.reduce((s, x) => s + x.p, 0) - 1) < 0.01);
  assert.ok(ex.find(x => x.k === 'setback').lost, 'a Lv 1 Setback loses the Power, and says so');
  assert.deepEqual(ex.find(x => x.k === 'mutation').pool.sort(), ['b2', 'c1']);
  // the preview discloses the risk; the result is one of the disclosed outcomes; the same visit and target roll the same way
  let o = L.rndOpen(L.blank(), 'vx', 0, B, CAT); o.s.rv.vx.procs = ['experiment', 'refine', 'convert'];
  const pv = L.preview(o.s, B, CAT, 'vx', { p: 'experiment', target: 'a1' });
  assert.ok(pv.ok && pv.risk && pv.outcomes.length === 4 && pv.outcomes.every(x => x.text));
  const r1 = L.rndApply(o.s, B, CAT, 'vx', { p: 'experiment', target: 'a1' }, 'x1');
  const r2 = L.rndApply(o.s, B, CAT, 'vx', { p: 'experiment', target: 'a1' }, 'x2');
  assert.deepEqual(r1.B, r2.B, 'a reload or resend lands the same way');
  assert.ok(ex.map(x => x.k).indexOf(r1.out.k) >= 0);
  assert.equal(L.legal(B, r1.B, CAT, r1.out.to ? [r1.out.to] : []), '');
  // over many visits every outcome happens, roughly at its odds
  const n = {}; for (let i = 0; i < 2000; i++) { const y = L.roll('v' + i, 'a1', ex); n[y.k] = (n[y.k] || 0) + 1; }
  for (const x of ex) assert.ok(Math.abs(n[x.k] / 2000 - x.p) < 0.04, x.k + ' ' + n[x.k]);
  // a Setback that would break the build is a Fizzle instead; a target with no room is not offered
  const D = build({ a1: 1, b2: 1, 'd-ab': 1 });
  assert.equal(L.experimentOutcomes(D, CAT, 'b2').find(x => x.k === 'setback' || x.k === 'fizzle').k, 'fizzle');
  assert.ok(!L.options(build({ a1: 3 }), CAT).experiment.length);
  // two levels of room give a Breakthrough; one level merges it into Stable
  assert.deepEqual(L.experimentOutcomes(build({ a1: 2 }), CAT, 'a1').map(x => x.k).filter(k => k !== 'mutation'), ['stable', 'setback']);
});

test('Refinement improves one chosen Power by one level; caps and the evolution need hold', () => {
  const B = build({ a1: 2, b1: 3 });
  const rf = L.options(B, CAT).refine;
  assert.deepEqual(ids(rf), ['a1']);
  assert.deepEqual(rf[0].B.pw, { a1: 3, b1: 3 });
  assert.ok(!L.options(build({ c1: 1, 'd-ab': 0 }), CAT).refine.length, 'a cap-1 Power has nothing to refine');
  // every option of every procedure on a mixed build is legal
  const X = build({ a1: 3, a3: 1, b1: 1, b2: 2, 'd-ab': 1, 'e-a1': 1, r1: 1 }, ['x-evo', 'x-syn', null]);
  for (const [p, list] of Object.entries(L.options(X, CAT))) for (const x of list) {
    if (x.B) assert.equal(L.legal(X, x.B, CAT, p === 'convert' ? [x.to] : []), '', p);
    if (x.outcomes) for (const y of x.outcomes) if (y.B) assert.equal(L.legal(X, y.B, CAT), '', p + ' ' + y.k);
  }
});

test('Transference and Replication remain experiments and Fusion is deferred: none is a live procedure', () => {
  for (const k of Object.keys(L.EXPERIMENTAL)) assert.ok(L.PROCS.indexOf(k) < 0);
  assert.equal(L.EXPERIMENTAL.fusion, 'deferred');
});

test('Executive Lounge record: the pass, exactly three privileges, one per visit, Preferential Treatment due at the next Closet opened', () => {
  let s = L.blank();
  assert.equal(L.choosePriv(s, 'l1', 'insider').ok, false, 'no pass, no privilege');
  const g1 = L.grantPass(s, 'run:n2.0:1'); assert.ok(g1.granted); s = g1.s;
  assert.equal(L.grantPass(s, 'again').granted, false, 'one pass');
  assert.deepEqual(L.PRIVS, ['insider', 'restructure', 'preferred']);
  assert.equal(Object.keys(L.PRIV).length, 3);
  assert.ok(!('networking' in L.PRIV) && !('order' in L.PRIV));
  assert.deepEqual(L.PRIVS.map(p => L.PRIV[p].scope), ['personal', 'group', 'personal']);
  let c = L.choosePriv(s, 'l1', 'preferred'); assert.ok(c.ok); s = c.s;
  assert.equal(L.choosePriv(s, 'l1', 'insider').ok, false, 'one privilege per visit');
  assert.equal(L.prefDue(s, 'l1'), false, 'not at the Lounge itself');
  assert.ok(L.prefDue(s, 'closet1'));
  s = L.prefUse(s, 'closet1');
  assert.equal(L.prefDue(s, 'closet2'), false, 'once');
  // the record survives a save; junk is dropped; a missing record is blank
  const back = L.normalize(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(back.pass, s.pass); assert.deepEqual(back.lv, s.lv); assert.deepEqual(back.pref, s.pref);
  assert.deepEqual(L.normalize(null), L.blank());
  assert.deepEqual(L.normalize({ lv: { x: 'networking' }, rv: { y: { procs: ['fusion', 'refine'] } } }).lv, {});
  s = L.setIntel(s, 'l1', ['a', 'b']); assert.equal(L.staleIntel(s).intel.stale, true);
});

/* ----- the map ----- */
test('the live map places one or two R&D and one early Executive Lounge; every map still passes every rule', () => {
  const tally = { rnd: [0, 0, 0], lounge: 0, maps: 0, beforeFirstFight: 0 };
  for (const w of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) for (let i = 0; i < 40; i++) {
    const R = M.forGame({ runId: 'rl' + w + ':' + i, wins: w }), map = R.cm.map, v = M.validate(map);
    assert.ok(v.ok, v.errors.join('; '));
    const k = kind => Object.values(map.nodes).filter(n => n.kind === kind);
    tally.maps++; tally.rnd[k('rnd').length]++; tally.lounge += k('lounge').length;
    assert.ok(k('rnd').length >= 1 && k('rnd').length <= 2);
    assert.ok(k('lounge').length <= 1);
    for (const n of k('lounge')) {
      const ps = Object.values(map.nodes).filter(p => p.next.indexOf(n.id) >= 0);
      assert.ok(ps.every(p => p.kind !== 'start' && !M.WIDTH[p.kind] && p.next.some(t => t !== n.id)), 'beside another way on, never one of a fork\u2019s exits');
      const fr = map.fightRows.map(r => map.nodes[r[0]].row);
      assert.ok(fr.filter(x => x > n.row).length >= 3, 'early enough for meaningful choices: at least three fights ahead');
      if (n.row < fr[0]) tally.beforeFirstFight++;
      assert.ok(n.row > fr[1] && n.row < fr[2], 'among the first side stops a run is offered: after its first three choices, before the third fight');
    }
    // the stop list carries both, each with its seed and a way on
    for (const st of R.stops) if (st.t === 'rnd' || st.t === 'lounge') { assert.ok(Number.isInteger(st.seed)); assert.ok(st.next.length >= 1); }
    // V, Dec 23: the first three real choices are Assignments only (validate's sideAfter rule); the generator alone has neither kind
  }
  assert.equal(tally.lounge, tally.maps, 'every sampled map has a Lounge');
  assert.equal(tally.beforeFirstFight, 0);
  if (process.env.SHOW) console.log(JSON.stringify(tally));
  assert.ok(Object.values(M.generate({ seed: 5, wins: 0 }).nodes).every(n => n.kind !== 'rnd' && n.kind !== 'lounge'));
});

test('a locked Lounge never removes a usable choice: every path to the Chief Executive avoiding Lounges keeps the same counts', () => {
  for (let i = 0; i < 60; i++) {
    const R = M.forGame({ runId: 'lk' + i, wins: i % 11 }), map = R.cm.map, B = map.bracket;
    // walked on a copy with the Lounges shut (a cap on every path could hold only paths through a Lounge in the first lane)
    const shut = JSON.parse(JSON.stringify(map)); for (const id in shut.nodes) shut.nodes[id].next = shut.nodes[id].next.filter(t => map.nodes[t].kind !== 'lounge');
    const paths = M.allPaths(shut, 4000);
    assert.ok(paths.length > 0);
    for (const p of paths.slice(0, 400)) {
      const c = k => p.filter(id => map.nodes[id].kind === k).length;
      assert.deepEqual([c('stretch'), c('mini'), c('main'), c('chairman')], [B.stretches, B.minis, B.mains, 1]);
    }
    // every node keeps a way on that is not a Lounge
    for (const id in map.nodes) { const n = map.nodes[id]; if (n.next.length) assert.ok(n.next.some(t => map.nodes[t].kind !== 'lounge')); }
  }
});

test('Corporate Restructuring changes a future option, never a settled Node or the doors on offer, and the map stays valid and resumable', () => {
  let done = 0;
  for (let i = 0; i < 40; i++) {
    const R = M.forGame({ runId: 'rs' + i, wins: 2 + (i % 6) }), map = R.cm.map;
    let run = R.cm.run;
    // walk to the Lounge, or the first service, through ordinary choices
    let at = map.start; const lounge = Object.keys(map.nodes).find(id => map.nodes[id].kind === 'lounge');
    const path = [lounge]; while (path[0] !== map.start) path.unshift(Object.keys(map.nodes).find(p => map.nodes[p].next.indexOf(path[0]) >= 0));
    for (const id of path.slice(1)) { run = M.choose(map, run, id, run.rev); run = M.finish(map, run, id, { won: true }); at = id; }
    const opts = M.restructureOptions(map, run, { seed: i });
    assert.ok(opts.length >= 1 && opts.length <= 3);
    assert.equal(new Set(opts.map(o => o.k)).size, opts.length, 'one of each kind');
    for (const o of opts) {
      const r = M.restructure(map, run, o);
      assert.ok(r.ok, r.why);
      assert.ok(M.validate(r.map).ok);
      assert.ok(r.map.nodes[o.id].row > map.nodes[at].row + 1, 'beyond the doors on offer');
      assert.equal(r.run.sig, r.map.sig);
      const back = M.resume(M.save(r.map, r.run));
      assert.equal(back.map.mods.length, 1);
      // every node except the one changed is exactly as it was
      for (const id in map.nodes) if (id !== o.id) assert.deepEqual(r.map.nodes[id], map.nodes[id]);
      // the change is what it says
      const n = r.map.nodes[o.id]; assert.equal(o.k === 'zone' ? n.zone : o.k === 'service' ? n.kind : n.boss, o.to);
      done++;
    }
    // settled and on-offer Nodes are refused; so is a change to a Lounge, or into one
    for (const id of run.done) assert.equal(M.restructure(map, run, { k: 'zone', id, to: 'crawl' }).ok, false);
    for (const id of map.nodes[at].next) assert.equal(M.restructure(map, run, { k: 'service', id, to: 'merchant' }).ok, false);
    const fut = Object.keys(map.nodes).find(id => map.nodes[id].kind === 'merchant' && map.nodes[id].row > map.nodes[at].row + 1);
    if (fut) assert.equal(M.restructure(map, run, { k: 'service', id: fut, to: 'lounge' }).ok, false);
    // a guard from a later system (pending events, secret links) can veto
    if (opts[0]) assert.equal(M.restructure(map, run, opts[0], { checks: [() => 'a pending event depends on it'] }).why, 'a pending event depends on it');
    // a forged save that changed a settled Node is refused on resume
    if (opts[0]) {
      const r = M.restructure(map, run, opts[0]); const bad = JSON.parse(M.save(r.map, r.run));
      bad.map.mods[0].row = 99;
      assert.throws(() => M.resume(JSON.stringify(bad)), /settled/);
    }
  }
  assert.ok(done >= 40);
});

test('with Task 15\u2019s secret overlay, restructuring leaves every Node a secret uses alone and the overlay stays valid', () => {
  const X = require('./secrets.js');
  let refused = 0, applied = 0;
  for (let i = 0; i < 40; i++) {
    const R = M.forGame({ runId: 'sx' + i, wins: 2 + (i % 8), secrets: map => ({ sx: X.plan(map, { lostfound: true, zones: M.ZONES }), open: [] }) });
    const map = R.cm.map, run = R.cm.run;
    if (!map.sx) continue;
    const used = new Set(); JSON.stringify([map.sx.nodes, map.sx.edges, map.sx.replace, map.sx.puzzles]).replace(/"(n\d+\.[\dL]+)"/g, (_, id) => { used.add(id); return ''; });
    for (const id of used) if (map.nodes[id] && map.nodes[id].kind === 'stretch') { const r = M.restructure(map, run, { k: 'zone', id, to: M.ZONES.find(z => z !== map.nodes[id].zone) }); assert.equal(r.ok, false); refused++; }
    const guard = m => (X.validate(m, m.sx).ok ? '' : 'secret');
    for (const o of M.restructureOptions(map, run, { seed: i, checks: [guard] })) {
      assert.ok(!used.has(o.id));
      const r = M.restructure(map, run, o, { checks: [guard] });
      assert.ok(r.ok && X.validate(r.map, r.map.sx).ok); applied++;
    }
  }
  assert.ok(refused > 0 && applied > 0, refused + ' refused, ' + applied + ' applied');
});

test('index.html carries this exact copy of rnd-lounge.js', () => {
  const fs = require('fs'), path = require('path');
  const src = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const mod = fs.readFileSync(path.join(__dirname, 'rnd-lounge.js'), 'utf8').split('\n').filter(l => l !== "'use strict';" && !l.startsWith('if (typeof module')).join('\n').trim();
  assert.ok(src.includes(mod), 'the copy in index.html differs from rnd-lounge.js');
});
