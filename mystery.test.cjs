// node --test mystery.test.cjs
// Task 13 (BBI-Claude-Tasks-10-18.md, BBI-Planning-3-Handoff.md section 13): Mystery Nodes and lasting decisions. The rules in mystery.js with
// fixture contexts (made-up stops and builds, so the rules are tested apart from the game), the live map's placement of Mystery Nodes, and the
// copy in index.html. The game-side checks are tests/mystery.cjs. Requirement ids (13.01 to 13.27) are from BBI-Audit-2.md.
const test = require('node:test');
const assert = require('node:assert/strict');
const Y = require('./mystery.js');
const M = require('./campaign-map.js');

// a fixture context: a hero standing at Mystery Node 'q1' with a route ahead. Stops: c1 Closet (2 away), d1/d2 Directors, m1 Manager
const AHEAD = [{ id: 's1', t: 'stretch', z: 'crucible', d: 1 }, { id: 'c1', t: 'merchant', d: 2 }, { id: 'm1', t: 'mini', z: 'drum', d: 3 },
  { id: 's2', t: 'stretch', z: 'swarm', d: 4 }, { id: 'd1', t: 'boss', z: 'bullet', d: 5 }, { id: 'd2', t: 'boss', z: 'vault', d: 5 }, { id: 'ch', t: 'chair', d: 9 }];
const NAMES = { d1: 'Director Bullet', d2: 'Director Vault', c1: 'the Utility Closet', m1: 'Manager Drum' };
const VAL = { whet: 4, prism: 8, giant: 6 };
function ctx(o) {
  return Object.assign({ runId: 'r1', visit: 'r1:q1', seed: 77, done: 4, here: { id: 'q1', t: 'mystery' }, hp: 80, maxHp: 100, gold: 50,
    charms: ['prism', 'whet', null, 'giant', null], fams: ['ember'], rank: 0, profs: [], ahead: AHEAD.slice(),
    nameOf: id => NAMES[id] || id, charmName: id => id.toUpperCase(), charmValue: id => VAL[id] || 4 }, o || {});
}
// visit an entry by id: draw until it comes up (a fresh profile and run per try, varying the Node's seed)
function visitEntry(id, o, run0, prof0) {
  for (let s = 0; s < 4000; s++) {
    const c = ctx(Object.assign({ seed: s, visit: 'r1:q' + s }, o || {}));
    const r = Y.enter(run0 || Y.blankRun('r1'), prof0 || Y.blankProf(), c);
    if (r.entry === id) return { c, run: r.run, prof: r.prof };
  }
  throw new Error('entry ' + id + ' never drawn');
}
// a profile that has seen every entry equally often, so a test can reach any entry (the draw otherwise prefers unseen ones)
const sawAll = p => { const q = JSON.parse(JSON.stringify(p)); for (const id of Y.ENTRIES) q.seen[id] = 5; return q; };
const pick = (st, opt, o) => Y.choose(st.run, st.prof, Object.assign({}, st.c, o || {}), opt, st.c.visit + ':' + opt);

test('13.01-13.06: five categories, every entry can be declined, an illustrative fallback, and the map shows the Node as ?', () => {
  assert.deepEqual(Y.CATS, ['encounter', 'dilemma', 'contract', 'discovery', 'wildcard']);
  const byCat = {};
  for (const id of Y.ENTRIES) { const e = Y.entry(id); (byCat[e.cat] = byCat[e.cat] || []).push(id); assert.equal(e.opts[e.opts.length - 1], 'leave', id + ' can be declined'); }
  for (const k of Y.CATS) assert.ok(byCat[k] && byCat[k].length >= 2, k + ' has playable entries: ' + (byCat[k] || []).join(', '));
  assert.ok(Y.entry(Y.FALLBACK).fallback);
  assert.ok(M.KINDS.includes('mystery') && M.term('mystery') === 'Mystery');
  const R = M.forGame({ runId: 'glyph', wins: 0 }), id = Object.keys(R.cm.map.nodes).find(k => R.cm.map.nodes[k].kind === 'mystery');
  assert.ok(id, 'a live solo map places a Mystery Node');
  assert.match(M.svg(R.cm.map, R.cm.run, () => ({})), /data-id="[^"]+"[^>]*>(?:<circle[^>]*\/>)+<text[^>]*>\?<\/text>/, 'drawn as ?');
});

test('13.07-13.09: unseen first, no repeat in a run, the same entry on a second visit, and only targets the run can still reach', () => {
  // unseen first: a profile that has seen every entry but one draws that one
  for (const keep of ['report', 'raffle', 'spill']) {
    const prof = Y.blankProf(); for (const id of Y.ENTRIES) if (id !== keep) prof.seen[id] = 3;
    for (let s = 0; s < 20; s++) assert.equal(Y.enter(Y.blankRun('r1'), prof, ctx({ seed: s, visit: 'r1:v' + s })).entry, keep);
  }
  // no repeat in a run: twelve Nodes in one run never show an entry twice, then the fallback
  let run = Y.blankRun('r1'), prof = Y.blankProf(); const got = [];
  for (let k = 0; k < 12; k++) { const r = Y.enter(run, prof, ctx({ visit: 'r1:n' + k, seed: 1000 + k })); run = r.run; prof = r.prof; got.push(r.entry); }
  const real = got.filter(x => x !== Y.FALLBACK);
  assert.equal(new Set(real).size, real.length, 'no entry twice in a run: ' + got.join(','));
  assert.ok(got.slice(real.length).every(x => x === Y.FALLBACK), 'the fallback only once the pool is spent');
  // category spread: the first five Nodes of a run cover all five categories (the draw prefers a category not yet offered)
  assert.deepEqual(new Set(got.slice(0, 5).map(id => Y.entry(id).cat)).size, 5, got.slice(0, 5).join(','));
  // the same Node again (a reload, a second step onto the mat): the same entry and target, and the profile counts it once
  const a = Y.enter(Y.blankRun('r1'), Y.blankProf(), ctx({ visit: 'r1:x', seed: 5 }));
  const b = Y.enter(JSON.parse(JSON.stringify(a.run)), JSON.parse(JSON.stringify(a.prof)), ctx({ visit: 'r1:x', seed: 99 }));
  assert.equal(b.entry, a.entry); assert.equal(b.fresh, false); assert.equal(b.prof.seen[a.entry], 1);
  // targets: no Director ahead, no Whistleblower; no Closet within reach (or no Charm), no delivery; no Manager or Director ahead, no favor
  const noBoss = AHEAD.filter(x => x.t !== 'boss'), el = (o) => Object.fromEntries(Y.eligible(Y.blankRun('r1'), Y.blankProf(), ctx(o)).map(e => [e.id, e.why]));
  assert.equal(el({ ahead: noBoss }).whistle, 'no Director ahead');
  assert.match(el({ ahead: AHEAD.map(x => (x.t === 'merchant' ? Object.assign({}, x, { d: 5 }) : x)) }).delivery, /no Utility Closet within 4/);
  assert.match(el({ charms: [null, null, null, null, null] }).delivery, /no Charm/);
  assert.match(el({ ahead: [{ id: 'ch', t: 'chair', d: 1 }] }).favor, /no Manager or Director/);
  assert.equal(el().whistle, ''); assert.equal(el().delivery, '');
  // a Whistleblower's folder names the nearest Director the run can reach
  const w = visitEntry('whistle'); assert.ok(['d1', 'd2'].includes(w.run.visits[w.c.visit].tgt));
  for (let s = 0; s < 300; s++) { const r = Y.enter(Y.blankRun('r1'), Y.blankProf(), ctx({ ahead: noBoss, seed: s, visit: 'r1:nb' + s })); assert.notEqual(r.entry, 'whistle'); }
});

test('13.10-13.14: abilities, Charms, resources, Profession, rank, knowledge and earlier choices open or close options', () => {
  const opt = (st, id, o) => Y.view(st.run, st.prof, Object.assign({}, st.c, o || {})).opts.find(x => x.id === id);
  // ability: Volt power; Profession: a Firefighting Assignment won this run
  const sp = visitEntry('spill');
  assert.equal(opt(sp, 'volt').ok, false); assert.match(opt(sp, 'volt').why, /Volt power/);
  assert.equal(opt(sp, 'volt', { fams: ['volt'] }).ok, true);
  assert.equal(opt(sp, 'fire').ok, false); assert.equal(opt(sp, 'fire', { profs: ['firefighting'] }).ok, true);
  // rank: two campaign victories (bracket 1)
  const tp = visitEntry('temp'); assert.equal(opt(tp, 'rank').ok, false); assert.equal(opt(tp, 'rank', { rank: 1 }).ok, true);
  // resources: gold for a raffle ticket, HP for the elevator's drop
  const rf = visitEntry('raffle'); assert.equal(opt(rf, 'ticket', { gold: 5 }).ok, false); assert.equal(opt(rf, 'ticket').ok, true);
  const el = visitEntry('elevator'); assert.equal(opt(el, 'ride', { hp: 9 }).ok, false); assert.equal(opt(el, 'ride').ok, true);
  // Charm: the delivery needs one to deposit, the least valuable (rightmost on a tie)
  const dl = visitEntry('delivery'); assert.match(opt(dl, 'carry').label, /deposit: WHET/);
  assert.deepEqual(Y.depositOf(ctx({ charms: ['giant', 'whet', 'whet2'] })), { t: 'charm', id: 'whet2', slot: 2 });
  // knowledge: options behind a discovery stay hidden until the profile knows it
  assert.equal(opt(el, 'known'), undefined); assert.equal(opt(el, 'code'), undefined);
  const known = Y.blankProf(); known.disc.elevator = 1; known.disc.report = 1;
  const el2 = visitEntry('elevator', {}, null, known); assert.equal(opt(el2, 'known').ok, true); assert.equal(opt(el2, 'code').ok, true);
  // earlier choices: reporting the Whistleblower closes both of their entries for the run; lunch needs their folder
  const w = visitEntry('whistle'); const rep = pick(w, 'report'); assert.ok(rep.ok);
  const after = Object.fromEntries(Y.eligible(rep.run, rep.prof, ctx()).map(e => [e.id, e.why]));
  assert.match(after['whistle-return'], /reported/);
  const helped = Y.blankProf(); helped.cast.whistle = { n: 1, rep: 0, last: 'r0' };
  const ret = visitEntry('whistle-return', {}, null, helped);
  assert.equal(opt(ret, 'lunch').ok, false); assert.match(opt(ret, 'lunch').why, /folder/);
  // the condition is checked again at the moment of choosing
  assert.equal(pick(rf, 'ticket', { gold: 3 }).ok, false);
});

test('13.11, 13.27: risks are disclosed and declinable; declining settles the visit with no effect; one short screen', () => {
  for (const id of Y.ENTRIES) {
    const st = visitEntry(id, {}, null, id === 'whistle-return' ? Object.assign(Y.blankProf(), { cast: { whistle: { n: 1, rep: 0, last: '' } } }) : null);
    const v = Y.view(st.run, st.prof, st.c);
    assert.ok(v.text.length <= 200, id + ' text stays short');
    assert.ok(v.opts.length <= 5, id + ' fits on one screen');
    for (const o of v.opts) if (o.risk) assert.match(o.desc, /lose|held|cost|back|trust fall/i, id + '.' + o.id + ' discloses its risk');
    const r = pick(st, 'leave');
    assert.ok(r.ok); assert.deepEqual(r.apply, []); assert.equal(r.run.fx.length, 0);
    assert.equal(pick({ c: st.c, run: r.run, prof: r.prof }, v.opts[0].id).ok, false, 'settled once declined');
  }
});

test('13.15-13.18: immediate, temporary, run-long and persistent effects', () => {
  // immediate: gold now
  const w = visitEntry('whistle'); const rep = pick(w, 'report'); assert.deepEqual(rep.apply, [{ k: 'gold', n: Y.NUM.report }]);
  // temporary: a damage buff through the next two Nodes, then it expires once
  let st = null;
  for (let s = 0; s < 400 && !st; s++) { const t = visitEntry('raffle', { runId: 'rr' + s }); const r = pick(t, 'ticket'); if (r.out === 'buff') st = { t, r }; }
  assert.ok(st, 'a raffle draw gives the temporary buff');
  let run = st.r.run; const f = run.fx[0]; const T = o => ctx(Object.assign({ runId: st.t.c.runId }, o));
  assert.equal(f.kind, 'temp'); assert.equal(f.due, 4 + Y.NUM.buffNodes + 1);
  assert.equal(Y.bonus(run, { done: 4 }).dmg, Y.NUM.buff);
  run = Y.tick(run, T({ done: 5, here: { id: 'q1', t: 'mystery' } })).run; assert.equal(Y.bonus(run, { done: 5 }).dmg, Y.NUM.buff, 'still on after the Mystery');
  run = Y.tick(run, T({ done: 6, here: { id: 's1', t: 'stretch' } })).run; assert.equal(Y.bonus(run, { done: 6 }).dmg, Y.NUM.buff, 'still on through the next Node');
  const ex = Y.tick(run, T({ done: 7, here: { id: 'c1', t: 'merchant' } })); run = ex.run;
  assert.equal(run.fx[0].state, 'expired'); assert.equal(Y.bonus(run, { done: 7 }).dmg, 0); assert.match(ex.notes.join(' '), /wore off/);
  assert.deepEqual(Y.tick(run, T({ done: 8 })).apply, [], 'expires once');
  // run-long: +max HP for the run
  const tp = visitEntry('temp'); assert.deepEqual(pick(tp, 'guide').apply, [{ k: 'maxhp', n: Y.NUM.guideHp }]);
  // persistent: the elevator goes into the profile's discoveries, once, and opens a later run's option
  const el = visitEntry('elevator'); const ride = pick(el, 'ride');
  assert.deepEqual(ride.apply, [{ k: 'hurt', f: Y.NUM.hurtRide }, { k: 'pick', r: 'gift' }]);
  assert.equal(ride.prof.disc.elevator, 1); assert.ok(ride.profChanged);
  const next = visitEntry('elevator', { runId: 'r2' }, Y.blankRun('r2'), sawAll(ride.prof));
  assert.equal(Y.view(next.run, next.prof, next.c).opts.find(o => o.id === 'known').ok, true, 'a later run remembers the floor');
});

test('13.19-13.22, 13.24: stable ids and prerequisites, expiry, cancellation, deposits always return, each settlement once', () => {
  const st = visitEntry('delivery'); const r = pick(st, 'carry');
  assert.deepEqual(r.apply, [{ k: 'take', t: 'charm', id: 'whet', slot: 1 }]);
  const f = r.run.fx[0];
  assert.equal(f.id, 'x1'); assert.equal(f.e, 'delivery'); assert.equal(f.opt, 'carry'); assert.deepEqual(f.pre, ['deposit:whet', 'reach:merchant']);
  assert.deepEqual(f.held, { t: 'charm', id: 'whet', slot: 1 }); assert.deepEqual(Y.heldSlots(r.run), [1]);
  assert.equal(pick({ c: st.c, run: r.run, prof: r.prof }, 'carry').ok, false, 'one choice per visit');
  assert.equal(Y.choose(r.run, r.prof, st.c, 'carry', st.c.visit + ':carry').why, 'already answered', 'the same answer twice does nothing');
  // delivered: entering a Utility Closet in time pays once and returns the deposit
  let run = Y.tick(r.run, ctx({ done: 5, here: { id: 'q1', t: 'mystery' } })).run;
  run = Y.tick(run, ctx({ done: 6, here: { id: 's1', t: 'stretch' }, ahead: AHEAD.filter(a => a.d >= 2).map(a => Object.assign({}, a, { d: a.d - 1 })) })).run;
  const dv = Y.arrive(run, ctx({ done: 6, here: { id: 'c1', t: 'merchant' } }));
  assert.deepEqual(dv.apply, [{ k: 'give', t: 'charm', id: 'whet', slot: 1 }, { k: 'gold', n: Y.NUM.deliverPay }]);
  assert.equal(dv.run.fx[0].state, 'done'); assert.deepEqual(Y.heldSlots(dv.run), []);
  assert.deepEqual(Y.arrive(dv.run, ctx({ done: 6, here: { id: 'c1', t: 'merchant' } })).apply, [], 'delivered once');
  // late: four Nodes pass with no Closet entered: the deposit returns, no pay
  let late = r.run; for (let d = 5; d <= 9; d++) late = Y.tick(late, ctx({ done: d, here: { id: 'z' + d, t: 'stretch' }, ahead: [{ id: 'cx', t: 'merchant', d: 1 }] })).run;
  assert.equal(late.fx[0].state, 'expired'); assert.ok(late.fx[0].back);
  // cancelled: the deposit returns at once, nothing is paid; a second cancel does nothing
  const cc = Y.cancel(r.run, ctx(), 'x1'); assert.ok(cc.ok); assert.deepEqual(cc.apply, [{ k: 'give', t: 'charm', id: 'whet', slot: 1 }]);
  assert.equal(Y.cancel(cc.run, ctx(), 'x1').ok, false);
  // the run ends with the package still out: the deposit returns
  const end = Y.endRun(r.run, ctx()); assert.deepEqual(end.apply, [{ k: 'give', t: 'charm', id: 'whet', slot: 1 }]); assert.deepEqual(Y.endRun(end.run, ctx()).apply, []);
  // a reload between choosing and settling: the saved ledger still holds the deposit and settles it once
  const saved = JSON.parse(JSON.stringify(r.run)); const back = Y.cancel(Y.normRun(saved, 'r1'), ctx(), 'x1');
  assert.equal(back.apply.length, 1); assert.equal(Y.cancel(back.run, ctx(), 'x1').apply.length, 0);
});

test('13.23, 13.25: a folder pays off at its Director; a route that leaves the Director behind turns it into gold; a favor pays at the next fight', () => {
  const w = visitEntry('whistle'); const tk = pick(w, 'take'); const tgt = w.run.visits[w.c.visit].tgt, other = tgt === 'd1' ? 'd2' : 'd1';
  const f = tk.run.fx[0]; assert.equal(f.kind, 'payoff'); assert.equal(f.tgt, tgt); assert.deepEqual(f.pre, ['reach:' + tgt]);
  assert.equal(Y.bonus(tk.run, { done: 9, here: { id: other, t: 'boss' } }).boss, 0, 'no bonus against another Director');
  assert.equal(Y.bonus(tk.run, { done: 9, here: { id: tgt, t: 'boss' } }).boss, Y.NUM.file, 'the delayed payoff at its Director');
  const paid = Y.tick(tk.run, ctx({ done: 10, here: { id: tgt, t: 'boss' }, won: true, ahead: [{ id: 'ch', t: 'chair', d: 1 }] }));
  assert.equal(paid.run.fx[0].state, 'done'); assert.equal(Y.bonus(paid.run, { here: { id: tgt } }).boss, 0);
  // invalid target: the route moves past a fork where only the other Director is reachable: the folder sells, nothing is trapped
  const gone = Y.tick(tk.run, ctx({ done: 6, here: { id: 's9', t: 'stretch' }, ahead: [{ id: other, t: 'boss', d: 2 }, { id: 'ch', t: 'chair', d: 6 }] }));
  assert.equal(gone.run.fx[0].state, 'void'); assert.deepEqual(gone.apply, [{ k: 'gold', n: Y.NUM.fileComp }]); assert.match(gone.notes.join(' '), /out of reach/);
  assert.deepEqual(Y.tick(gone.run, ctx({ done: 7, ahead: [] })).apply, [], 'once');
  // the folder cannot be taken once its Director is out of reach (the check at the moment of choosing)
  assert.equal(pick(w, 'take', { ahead: AHEAD.filter(a => a.id !== tgt) }).ok, false);
  // a favor: paid up front, a pick after the next fight won, the gold back after a loss or the run's end
  const fv = visitEntry('favor'); const pay = pick(fv, 'pay'); assert.deepEqual(pay.apply, [{ k: 'gold', n: -Y.NUM.favor }]);
  assert.deepEqual(Y.tick(pay.run, ctx({ done: 5, here: { id: 's1', t: 'stretch' } })).apply, [], 'an Assignment is not a fight');
  assert.deepEqual(Y.tick(pay.run, ctx({ done: 6, here: { id: 'm1', t: 'mini' }, won: true })).apply, [{ k: 'pick', r: 'gift' }]);
  assert.deepEqual(Y.tick(pay.run, ctx({ done: 6, here: { id: 'm1', t: 'mini' }, won: false })).apply, [{ k: 'gold', n: Y.NUM.favor }]);
  assert.deepEqual(Y.endRun(pay.run, ctx()).apply, [{ k: 'gold', n: Y.NUM.favor }]);
  // a delivery whose Closets all fall out of reach: void, deposit back
  const dl = visitEntry('delivery'); const cr = pick(dl, 'carry');
  const nv = Y.tick(cr.run, ctx({ done: 5, here: { id: 'q1', t: 'mystery' }, ahead: AHEAD.filter(a => a.t !== 'merchant') }));
  assert.equal(nv.run.fx[0].state, 'void'); assert.deepEqual(nv.apply, [{ k: 'give', t: 'charm', id: 'whet', slot: 1 }]);
});

test('Task 12 seam: a route change is refused while a folder or a delivery depends on it, and targets are checked again after one', () => {
  const w = visitEntry('whistle'); const tk = pick(w, 'take'); const tgt = tk.run.fx[0].tgt;
  assert.equal(Y.guard(tk.run, { k: 'boss', id: tgt, to: 'drum' }, ctx()), 'a folder you carry names that Director');
  assert.equal(Y.guard(tk.run, { k: 'zone', id: 's2', to: 'drum' }, ctx()), '', 'other changes pass');
  const dl = visitEntry('delivery'); const cr = pick(dl, 'carry');
  const noCloset = ctx({ ahead: AHEAD.filter(a => a.t !== 'merchant') });
  assert.equal(Y.guard(cr.run, { k: 'service', id: 'c1', to: 'breakroom' }, noCloset), 'your delivery needs that Utility Closet');
  assert.equal(Y.guard(cr.run, { k: 'service', id: 'c1', to: 'breakroom' }, ctx({ ahead: AHEAD.concat([{ id: 'c2', t: 'merchant', d: 3 }]) })), '', 'another Closet in time is enough');
  // after a change: nothing expires or pays; only targets out of reach fall back (once)
  const rv = Y.revalidate(cr.run, noCloset); assert.equal(rv.run.fx[0].state, 'void'); assert.deepEqual(rv.apply, [{ k: 'give', t: 'charm', id: 'whet', slot: 1 }]);
  assert.deepEqual(Y.revalidate(rv.run, noCloset).apply, []);
  const same = Y.revalidate(tk.run, ctx()); assert.equal(same.run.fx[0].state, 'active'); assert.deepEqual(same.apply, []);
});

test('13.26: the Whistleblower recurs within a run and across runs, and their trust opens a new option', () => {
  const w = visitEntry('whistle'); const tk = pick(w, 'take');
  assert.equal(tk.prof.cast.whistle.n, 1);
  // within the run: the return visit is eligible and the lunch strengthens the folder
  const el = Object.fromEntries(Y.eligible(tk.run, tk.prof, ctx({ visit: 'r1:ret' })).map(e => [e.id, e.why])); assert.equal(el['whistle-return'], '');
  const ret = visitEntry('whistle-return', { visit: 'r1:ret' }, tk.run, tk.prof);
  const ln = pick(ret, 'lunch'); assert.ok(ln.ok);
  assert.equal(ln.run.fx.find(f => f.e === 'whistle').val, Y.NUM.file + Y.NUM.fileUp);
  assert.equal(ln.prof.cast.whistle.n, 2);
  // across runs: the next run meets them again (they remember), and catching up unlocks their contact, which adds an option to the dilemma
  const r2 = visitEntry('whistle-return', { runId: 'r2' }, Y.blankRun('r2'), sawAll(ln.prof));
  assert.match(Y.view(r2.run, r2.prof, r2.c).text, /earlier run/);
  const chat = pick(r2, 'chat'); assert.equal(chat.prof.disc['whistle-contact'], 1);
  const r3 = visitEntry('whistle', { runId: 'r3' }, Y.blankRun('r3'), sawAll(chat.prof));
  const v3 = Y.view(r3.run, r3.prof, r3.c);
  assert.match(v3.text, /same nervous employee/); assert.equal(v3.opts.find(o => o.id === 'notes').ok, true);
  const nt = pick(r3, 'notes'); assert.ok(nt.apply.some(x => x.k === 'intel')); assert.equal(nt.run.fx[0].kind, 'payoff');
  // persistent grants happen once: replaying the same choice against a profile that already holds its key changes nothing
  const again = Y.choose(Y.blankRun('r2'), chat.prof, r2.c, 'chat', 'replay');
  assert.equal(again.ok, false, 'a fresh ledger has no visit to answer');
  // (the run's ledger from before the choice, reloaded, against the profile saved after it: the visit can be answered again, the grant cannot)
  const n0 = chat.prof.cast.whistle.n, replay = Y.choose(r2.run, JSON.parse(JSON.stringify(chat.prof)), r2.c, 'chat', 'replay-op');
  assert.ok(replay.ok); assert.equal(replay.prof.cast.whistle.n, n0, 'the same run, Node and option grant once'); assert.equal(replay.profChanged, true);
});

test('saves: ledgers and profiles survive round trips, damage, older and newer builds; another run keeps only deposits still out', () => {
  assert.deepEqual(Y.normRun(undefined, 'r1'), Y.blankRun('r1'));
  assert.deepEqual(Y.normProf('junk'), Y.blankProf());
  const st = visitEntry('delivery'); const r = pick(st, 'carry');
  assert.deepEqual(Y.normRun(JSON.parse(JSON.stringify(r.run)), 'r1'), r.run, 'a round trip changes nothing');
  // damaged: an unknown state on a contract that still holds its deposit stays active, so the deposit can still come back
  const bad = JSON.parse(JSON.stringify(r.run)); bad.fx[0].state = '???'; bad.visits['r1:zz'] = { e: 7 }; bad.fx.push({ id: 5 });
  const nb = Y.normRun(bad, 'r1'); assert.equal(nb.fx.length, 1); assert.equal(nb.fx[0].state, 'active'); assert.ok(!nb.visits['r1:zz']);
  // another run's ledger: offers and visits are dropped, the deposit still out is kept
  const other = Y.normRun(JSON.parse(JSON.stringify(r.run)), 'r2'); assert.deepEqual(other.offered, []); assert.equal(other.fx.length, 1); assert.deepEqual(Y.heldSlots(other), [1]);
  // the profile: unknown discoveries from a newer build are kept; bad counts dropped
  const p = Y.normProf({ v: 9, seen: { report: 2, x: -1 }, disc: { future: 1 }, cast: { whistle: { n: 3 } }, done: ['a', 'a', 5] });
  assert.deepEqual(p.seen, { report: 2 }); assert.equal(p.disc.future, 1); assert.equal(p.cast.whistle.n, 3); assert.deepEqual(p.done, ['a']);
});

test('the live map: solo runs place Mystery Nodes near the opening targets; shared maps place them too since Task 17; every map stays legal', () => {
  const stats = {};
  const sharedGen = [];
  for (const w of [0, 2, 4, 6, 8, 10]) {
    const gen = [];
    for (let i = 0; i < 80; i++) {
      const R = M.forGame({ runId: 'mys' + w + ':' + i, wins: w });
      const v = M.validate(R.cm.map); assert.ok(v.ok, v.errors.join('; '));
      for (const s of R.stops) if (s.t === 'mystery') { assert.ok(Number.isInteger(s.seed), 'a Mystery stop carries its seed'); assert.ok(s.next.length >= 1, 'and a way on'); }
      gen.push((M.services(R.cm.map, null).mystery || {}).generated | 0);
      const S = M.forGame({ runId: 'mys' + w + ':' + i, wins: w, shared: true });
      assert.ok(M.validate(S.cm.map).ok); assert.ok(S.stops.filter(s => s.t === 'mystery').every(s => Number.isInteger(s.seed) && s.next.length >= 1), 'a shared map\'s Mystery stop carries its seed and a way on (Task 17: every hero gets their own entry)');
      sharedGen.push((M.services(S.cm.map, null).mystery || {}).generated | 0);
    }
    stats[w] = +(gen.reduce((a, b) => a + b, 0) / gen.length).toFixed(2);
    assert.ok(gen.every(n => n >= 1), 'every solo map has at least one Mystery Node at ' + w + ' wins');
  }
  assert.ok(stats[0] >= 3 && stats[0] <= 5.5, 'opening bracket near the 3-5 hypothesis: ' + stats[0]);
  assert.ok(sharedGen.some(n => n >= 1), 'shared maps place Mystery Nodes since Task 17');
  if (process.env.SHOW) console.log(JSON.stringify(stats));
  // the generator on its own still places merchants only (Task 10 fixtures and saves are unchanged)
  assert.ok(Object.values(M.generate({ seed: 5, wins: 0 }).nodes).every(n => n.kind !== 'mystery'));
});

test('Audit 2 P0 merge: two Mystery profiles join in either order and never add a count twice', () => {
  const a = Y.normProf({ seen: { folder: 2 }, disc: { elevator: 1 }, cast: { w: { n: 2, rep: 1, last: 'r2' } }, done: ['a'] });
  const b = Y.normProf({ seen: { folder: 1, box: 1 }, disc: { lift: 1 }, cast: { w: { n: 1, rep: 3, last: 'r1' } }, done: ['b', 'a'] });
  const ab = Y.mergeProf(a, b, 'a'), ba = Y.mergeProf(b, a, 'b');
  assert.deepStrictEqual(ab, ba);
  assert.deepStrictEqual(ab.seen, { folder: 2, box: 1 }); assert.deepStrictEqual(ab.cast.w, { n: 2, rep: 3, last: 'r2' }); assert.deepStrictEqual(ab.done.slice().sort(), ['a', 'b']);
  assert.deepStrictEqual(Y.mergeProf(ab, b, 'a'), ab);
});

test('index.html carries this exact copy of mystery.js and of campaign-map.js', () => {
  const fs = require('fs'), path = require('path');
  const src = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const body = (f, n) => fs.readFileSync(path.join(__dirname, f), 'utf8').replace("'use strict';\n", '').replace("if (typeof module !== 'undefined') module.exports = " + n + ";\n", '');
  assert.ok(src.includes(body('mystery.js', 'Mystery')), 'the copy in index.html differs from mystery.js');
  assert.ok(src.includes(body('campaign-map.js', 'CampaignMap')), 'the copy in index.html differs from campaign-map.js');
});
