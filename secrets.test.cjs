'use strict';
// Task 15 checks (BBI-Planning-3-Handoff.md 15): secret overlay, path counts, the four route forms and the shortcut, gates, the
// milestone hook, the discovery profile and the Crossroads variants. Run: node --test secrets.test.cjs
const test = require('node:test');
const assert = require('node:assert');
const M = require('./campaign-map.js');
const X = require('./secrets.js');

const ZONES = M.ZONES;
const mk = (seed, wins) => M.generate({ seed, wins, fillers: M.GAME_FILLERS });
const withSx = (seed, wins, o) => { const map = mk(seed, wins); map.sx = X.plan(map, Object.assign({ lostfound: true, zones: ZONES }, o || {})); return map; };
const ALL = sx => Object.keys(sx.puzzles);

test('catalog: three tiers, four route forms plus the shortcut, observation, interaction or execution and multi-run puzzles', () => {
  const tiers = new Set(X.SECRETS.map(s => s.tier)), forms = new Set(X.SECRETS.map(s => s.form)), types = new Set(X.SECRETS.map(s => X.PUZZLES[s.puzzle].type));
  assert.deepStrictEqual([...tiers].sort(), ['accessible', 'intermediate', 'obscure']);
  assert.deepStrictEqual([...forms].sort(), ['connection', 'detour', 'node', 'replacement', 'shortcut']);
  for (const t of ['observation', 'interaction', 'execution', 'multi-run clue']) assert.ok(types.has(t), t);
  assert.ok(X.SECRETS.some(s => s.gate), 'at least one explicit progression gate');
  assert.ok(X.SECRETS.some(s => !s.gate), 'knowledge alone opens the others');
  assert.strictEqual(X.SECRETS.find(s => s.form === 'node').dest, 'lostfound');
});

test('every bracket, 60 seeds each: the overlay validates, ordinary paths are unchanged, secret paths keep every fight and count skips', () => {
  const placed = {}; let maps = 0;
  for (const wins of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12]) for (let seed = 1; seed <= 60; seed++) {
    const map = withSx(seed * 7919 + wins, wins), v0 = M.validate(map);
    assert.ok(v0.ok, 'ordinary map still validates with the overlay: ' + v0.errors.join('; '));
    const v = X.validate(map, map.sx);
    assert.ok(v.ok, 'seed ' + seed + ' wins ' + wins + ': ' + v.errors.join('; '));
    assert.strictEqual(v.paths.ordinary, Number(v0.paths), 'ordinary path count unchanged');
    assert.strictEqual(X.pathCounts(map, map.sx, []).secret, 0, 'with nothing revealed no path uses a secret');
    assert.strictEqual(X.pathCounts(map, map.sx, []).ordinary, Number(v0.paths));
    if (ALL(map.sx).length) assert.ok(v.paths.secret > 0, 'revealed secrets add paths');
    assert.ok(v.paths.fightsOk && v.paths.countsOk);
    for (const sid of ALL(map.sx)) placed[sid] = (placed[sid] || 0) + 1;
    maps++;
  }
  console.log('# secrets placed over ' + maps + ' maps: ' + JSON.stringify(placed));
  for (const s of X.SECRETS) assert.ok(placed[s.id] > maps * 0.5, s.id + ' is placed on most maps (' + placed[s.id] + '/' + maps + ')');
});

test('each form, alone: what it adds and what it keeps', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const map = withSx(seed, 4), sx = map.sx, B = map.bracket;
    for (const sid of ALL(sx)) {
      const S = X.secretOf(sid), pc = X.pathCounts(map, sx, [sid]);
      if (S.form === 'shortcut') {
        assert.strictEqual(pc.maxSkip, 1, 'a shortcut skips exactly one Assignment');
        const e = sx.edges.find(x => x.sid === sid);
        assert.strictEqual(map.nodes[e.skip[0]].kind, 'stretch');
        assert.ok(map.nodes[e.from].next.indexOf(e.skip[0]) >= 0 && map.nodes[e.skip[0]].next.indexOf(e.to) >= 0);
      } else assert.strictEqual(pc.maxSkip, 0, S.form + ' skips nothing');
      assert.ok(pc.fightsOk, S.form + ' keeps every fight');
      if (S.form === 'replacement') assert.strictEqual(pc.secret, 0, 'a replacement adds no edge, it changes a destination');
      else assert.ok(pc.secret > 0, S.form + ' adds a way');
      if (S.form === 'detour') { const n = sx.nodes['x.' + sid]; assert.deepStrictEqual(n.next, map.nodes[n.host].next, 'a detour returns to its host\u2019s choices'); assert.strictEqual(n.len, 1); }
      if (S.form === 'node') { const n = sx.nodes['x.' + sid]; assert.strictEqual(n.kind, 'lostfound'); assert.ok(n.next.length >= 1 && n.next.length <= 3); }
      if (S.form === 'replacement') { const rp = sx.replace[0]; assert.notStrictEqual(rp.zone, map.nodes[rp.node].zone); assert.strictEqual(map.nodes[rp.node].kind, 'stretch'); }
      void B;
    }
  }
});

test('without Lost & Found in the game the hidden Node is a back-room merchant; a tampered overlay is refused', () => {
  const map = withSx(77, 2, { lostfound: false });
  const n = Object.values(map.sx.nodes).find(x => x.form === 'node');
  assert.ok(n && n.kind === 'merchant');
  const bad = JSON.parse(JSON.stringify(map)); bad.sx.edges[0].to = bad.start;
  assert.ok(!X.validate(bad, bad.sx).ok);
  const bad2 = withSx(77, 2); const e = bad2.sx.edges.find(x => x.form === 'shortcut');
  if (e) { e.skip = []; e.form = 'connection'; e.sid = 'link'; bad2.sx.sig = X.sigOf(bad2.sx); assert.ok(!X.validate(bad2, bad2.sx).ok, 'an edge that skips an Assignment must be a shortcut'); }
  const bad3 = withSx(78, 2); for (const k in bad3.sx.nodes) bad3.sx.nodes[k].next = [bad3.end]; bad3.sx.sig = X.sigOf(bad3.sx);
  assert.ok(!X.validate(bad3, bad3.sx).ok, 'a hidden Node may not jump to the Chief Executive');
});

/* a run on the map with the overlay, through CampaignMap's own run functions */
function gameRun(seed, wins, open) {
  const R = M.forGame({ runId: 'r' + seed, seed, wins, secrets: map => ({ sx: X.plan(map, { lostfound: true, zones: ZONES }), open: open || [] }) });
  return R;
}
function walkTo(cm, target) {   // step the run along ordinary links to stand on target (a node any path reaches)
  const map = cm.map; let run = cm.run;
  const N = map.nodes, can = {};
  for (let i = map.rows.length - 1; i >= 0; i--) for (const id of map.rows[i]) can[id] = id === target || N[id].next.some(t => can[t]);
  while (run.at !== target) { const nx = N[run.at].next.find(t => can[t]); run = M.choose(map, run, nx, run.rev); run = M.finish(map, run, nx, { won: true }); }
  return run;
}

test('a run takes a secret only once revealed; the shortcut records its skip; cleared and skipped are counted apart; saves resume', () => {
  let tried = 0;
  for (let seed = 1; seed <= 90; seed++) {
    const R = gameRun(seed, 3), map = R.cm.map, sx = map.sx;
    const e = sx.edges.find(x => x.form === 'shortcut'); if (!e) continue;
    tried++;
    let run = walkTo(R.cm, e.from);
    assert.throws(() => M.choose(map, run, e.to, run.rev), /not a choice/, 'hidden until revealed');
    const r0 = X.reveal(map, run, 'lift');
    assert.ok(r0.ok, 'three victories pass the one-victory gate');
    run = r0.run;
    assert.ok(M.choices(map, run).some(n => n.id === e.to));
    run = M.choose(map, run, e.to, run.rev);
    assert.deepStrictEqual(run.sx.skipped, e.skip);
    run = M.finish(map, run, e.to, { won: true });
    // on to the end on ordinary links
    while (!run.end) { const nx = map.nodes[run.at].next[0]; run = M.choose(map, run, nx, run.rev); run = M.finish(map, run, nx, { won: true }); }
    const t = X.tally(map, run);
    assert.strictEqual(t.skipped, 1);
    assert.strictEqual(t.cleared + t.skipped, map.bracket.stretches, 'cleared plus skipped is the bracket');
    assert.strictEqual(run.done.filter(id => map.nodes[id] && M.FIGHT === undefined ? true : true).length > 0, true);
    const fights = run.done.filter(id => map.nodes[id] && ['mini', 'main', 'chairman'].indexOf(map.nodes[id].kind) >= 0).length;
    assert.strictEqual(fights, map.bracket.fights, 'no required fight skipped');
    const back = M.resume(M.save(map, run));
    assert.strictEqual(back.run.end, 'win');
  }
  assert.ok(tried > 15, 'shortcuts tried on ' + tried + ' seeds');
});

test('explicit progression gate: the lift stays shut at zero victories, whatever the player knows', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const R = gameRun(seed, 0), map = R.cm.map;
    if (!map.sx.puzzles.lift) continue;
    const r = X.reveal(map, R.cm.run, 'lift');
    assert.ok(!r.ok && r.why === 'gate');
    assert.ok(X.gateText('lift').indexOf('1 confirmed victory') >= 0);
    assert.ok(X.reveal(map, R.cm.run, 'link').ok || !map.sx.puzzles.link, 'a knowledge-only secret opens at once');
  }
});

test('the detour returns to the host\u2019s own choices; the hidden Node and connection keep depth; the replacement changes the zone only', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const R = gameRun(seed, 5), map = R.cm.map, sx = map.sx;
    for (const sid of ['vent', 'lost', 'link']) {
      const q = sx.puzzles[sid]; if (!q) continue;
      let run = walkTo(R.cm, q.host);
      run = X.reveal(map, run, sid).run;
      const e = sx.edges.find(x => x.sid === sid);
      run = M.choose(map, run, e.to, run.rev); run = M.finish(map, run, e.to, { won: true });
      if (sid === 'vent') assert.deepStrictEqual(M.choices(map, run).map(n => n.id), map.nodes[q.host].next, 'back to the intended route');
      const nx = M.choices(map, run)[0].id;
      run = M.choose(map, run, nx, run.rev); run = M.finish(map, run, nx, { won: true });
      while (!run.end) { const n2 = map.nodes[run.at].next[0]; run = M.choose(map, run, n2, run.rev); run = M.finish(map, run, n2, { won: true }); }
      const t = X.tally(map, run), fights = run.done.filter(id => map.nodes[id] && ['mini', 'main', 'chairman'].indexOf(map.nodes[id].kind) >= 0).length;
      assert.strictEqual(t.cleared, map.bracket.stretches, sid + ': every Assignment still met');
      assert.strictEqual(t.skipped, 0);
      assert.strictEqual(fights, map.bracket.fights, sid + ': every fight met');
      assert.ok(M.resume(M.save(map, run)).run.end === 'win');
    }
    const rp = sx.replace[0];
    if (rp) {
      const run = X.reveal(map, R.cm.run, 'dials').run;
      assert.strictEqual(X.zoneAt(map, run, rp.node), rp.zone);
      assert.strictEqual(X.zoneAt(map, R.cm.run, rp.node), rp.from);
      assert.strictEqual(map.nodes[rp.node].zone, rp.from, 'the map itself is untouched (its signature holds)');
      assert.ok(M.validate(map).ok);
    }
  }
});

test('toRoute: hidden stops after the ordinary ones, secret exits listed on their host, ordinary next lists unchanged', () => {
  const R = gameRun(5, 4), map = R.cm.map, plain = M.toRoute(Object.assign({}, map, { sx: undefined }));
  assert.deepStrictEqual(R.stops.slice(0, plain.stops.length).map(s => s.next), plain.stops.map(s => s.next));
  const sec = R.stops.filter(s => s.sec);
  assert.strictEqual(sec.length, Object.keys(map.sx.nodes).length);
  assert.ok(R.stops.indexOf(sec[0]) >= plain.stops.length);
  for (const e of map.sx.edges) { const host = R.stops.find(s => s.id === e.from); assert.ok(host.sx.some(x => R.stops[x.to].id === e.to && x.sid === e.sid)); }
  const det = sec.find(s => s.t === 'detour'); if (det) assert.ok(det.z && det.n === 1);
  assert.ok(sec.some(s => s.t === 'lostfound'));
  const svc = M.services(map, R.cm.run); assert.ok(svc.hidden && svc.hidden.lostfound.generated === 1 && svc.hidden.lostfound.revealed === 0);
  const svg = M.svg(map, X.reveal(map, R.cm.run, 'lost').run, () => ({}));
  assert.ok(svg.indexOf('data-id="x.lost"') >= 0, 'a revealed hidden Node is drawn');
  assert.ok(M.svg(map, R.cm.run, () => ({})).indexOf('x.lost') < 0, 'an unrevealed one is not');
});

test('milestones: a skipped Assignment pays nothing, credits nothing, completes no Wager; each id once', () => {
  let L = {};
  let r = X.milestone(L, { kind: 'assignment', id: 'n3.1', skipped: true, payout: 12, credit: 1, wager: true });
  assert.deepStrictEqual(r.grant, { payout: 0, credit: 0, wager: false }); L = r.ledger;
  r = X.milestone(L, { kind: 'assignment', id: 'n4.0', skipped: false, payout: 12, credit: 1, wager: true });
  assert.deepStrictEqual(r.grant, { payout: 12, credit: 1, wager: true }); L = r.ledger;
  r = X.milestone(L, { kind: 'assignment', id: 'n4.0', skipped: false, payout: 12 });
  assert.ok(!r.counted && r.grant.payout === 0, 'a repeat counts once');
  r = X.milestone(r.ledger, { kind: 'floor', id: '10', skipped: true });
  assert.deepStrictEqual(r.ledger.cleared, { assignment: 1 });
  assert.deepStrictEqual(r.ledger.skipped, { assignment: 1, floor: 1 }, 'another milestone kind (a future Endless floor) uses the same rule');
});

test('profile: discovery kept, Proficiency on separate runs, execution Mastery, pre-open only past the gate', () => {
  let P = X.blank();
  let d = X.discover(P, 'lift', 'run1'); P = d.profile;
  assert.ok(d.first && !d.proficient);
  assert.strictEqual(X.stage(P, 'lift'), 'discovery', 'kept after the run whatever happens next');
  d = X.discover(P, 'lift', 'run1'); P = d.profile; assert.ok(!d.newRun, 'the same run twice is one run');
  d = X.discover(P, 'lift', 'run2'); P = d.profile;
  d = X.discover(P, 'lift', 'run3'); P = d.profile;
  assert.ok(d.nowProficient && X.stage(P, 'lift') === 'proficiency');
  assert.ok(!X.master(P, 'lift', 3.5).ok, 'too slow');
  const m = X.master(P, 'lift', 2.4); P = m.profile; assert.ok(m.ok && m.first && X.stage(P, 'lift') === 'mastery');
  let Q = X.discover(X.blank(), 'lift', 'solo').profile; Q = X.master(Q, 'lift', 1.5).profile;
  assert.strictEqual(X.stage(Q, 'lift'), 'discovery', 'a fast first solve is recorded, but Mastery counts only once proficient');
  assert.deepStrictEqual(X.preopen(Q, { puzzles: { lift: {} } }, { wins: 5 }), [], 'and opens nothing on arrival');
  const sx = { puzzles: { lift: { host: 'n1.0' }, link: { host: 'n2.0' } } };
  assert.deepStrictEqual(X.preopen(P, sx, { wins: 0 }), [], 'never past a closed gate');
  assert.deepStrictEqual(X.preopen(P, sx, { wins: 2 }), ['lift']);
  P = X.discover(P, 'link', 'run4').profile;
  assert.deepStrictEqual(X.preopen(P, sx, { wins: 2 }), ['lift'], 'discovery alone opens nothing on arrival: the solution is still yours to do');
  const c = X.clean(JSON.parse(JSON.stringify(P)));
  assert.deepStrictEqual(c, P, 'a saved profile reads back the same');
  assert.deepStrictEqual(X.clean({ found: { nope: 1, lift: 'x' }, memo: [9, 1, 1, -2], rescued: [{ z: 5 }], cross: { pick: 'nowhere' } }).memo, [1]);
});

test('multi-run clue: one memo per run, the fixed code opens on any seed for a player who already knows it', () => {
  let P = X.blank();
  for (let k = 0; k < 3; k++) { const n = X.memoNext(P); assert.strictEqual(n, k); P = X.addMemo(P, n); assert.ok(X.memoText(n).indexOf('Dial ' + (k + 1)) === 0); }
  assert.strictEqual(X.memoNext(P), -1);
  assert.ok(X.dialsOk(X.PUZZLES.dials.code.slice()));
  assert.ok(!X.dialsOk([0, 0, 0]));
  for (let seed = 1; seed <= 10; seed++) {   // a fresh profile that knows the code: changed seeds, same answer
    const R = gameRun(seed * 31, 1), map = R.cm.map;
    if (!map.sx.puzzles.dials) continue;
    assert.ok(X.reveal(map, R.cm.run, 'dials').ok);
  }
});

test('Crossroads: the plain one by default; versions open by discovery, exploration and progression, evolve across runs, and are drawn at random', () => {
  const ids = (P, prog) => X.crossOpen(P, prog);
  let P = X.blank();
  assert.deepStrictEqual(ids(P), ['mundane']);
  assert.deepStrictEqual(ids(P, { dir: 1 }), ['mundane', 'hr'], 'progression: the first Director beaten opens HR');
  assert.deepStrictEqual(ids(X.addMemo(X.blank(), 0)), ['mundane', 'records'], 'discovery opens Records');
  assert.deepStrictEqual(ids(X.envDone(X.blank(), 'vent')), ['mundane', 'maintenance'], 'exploration opens Maintenance');
  P = X.rescue(P, { z: 'crucible', vi: 3, sp: 'yokai', job: 'firefighting', run: 'a' });
  P = X.rescue(P, { z: 'crucible', vi: 3, sp: 'yokai', job: 'firefighting', run: 'a' });
  assert.strictEqual(P.rescued.length, 1, 'one rescue per employee per run');
  assert.deepStrictEqual(ids(P), ['mundane', 'hr'], 'a rescue still opens HR');
  const l1 = X.crossLook(P, 'hr');
  P = X.rescue(P, { z: 'swarm', vi: 1, sp: 'employee', run: 'b' });
  const l2 = X.crossLook(P, 'hr');
  assert.ok(l2.level > l1.level && l2.staff.length === 2, 'HR grows with each rescue');
  P = X.envDone(P, 'lamp'); P = X.discover(P, 'link', 'c').profile;
  assert.deepStrictEqual(ids(P), ['mundane', 'records', 'maintenance', 'hr']);
  const n = {}; for (let i = 0; i < 4000; i++) { const k = X.crossRoll(ids(P), 's' + i, ''); n[k] = (n[k] || 0) + 1; assert.strictEqual(X.crossRoll(ids(P), 's' + i, ''), k, 'the same seed draws the same version'); }
  for (const k of ['records', 'maintenance', 'hr']) assert.ok(n[k] > n.mundane * 1.5, 'a special version is likelier than the plain one');
  assert.ok(n.mundane > 300, 'the plain one still turns up');
  let again = 0; for (let i = 0; i < 4000; i++) if (X.crossRoll(ids(P), 's' + i, 'hr') === 'hr') again++;
  assert.ok(again < n.hr * 0.8, 'the last one shown is less likely');
  for (let i = 0; i < 100; i++) assert.strictEqual(X.crossRoll(['mundane'], i, 'mundane'), 'mundane', 'nothing open: always the plain one');
  assert.strictEqual(X.crossLook(P, 'nowhere').id, 'mundane');
  const m0 = X.crossLook(X.clean({ env: { lamp: 1 } }), 'maintenance'), m1 = X.crossLook(X.clean({ env: { lamp: 2, vent: 1, lift: 1 } }), 'maintenance');
  assert.ok(m1.lamps > m0.lamps && m1.lift && !m0.lift, 'Maintenance lights more lamps and shows the fixed lift');
});

test('Audit 2 P0 merge: two discovery profiles join in either order; counts never add twice; the newer copy keeps the Crossroads look', () => {
  const sid = X.SECRETS[0].id;
  let a = X.discover(X.blank(), sid, 'r1').profile; a.env = { lamp: 2 }; a.memo = [0]; a.cross.pick = 'hr';
  let b = X.discover(X.blank(), sid, 'r2').profile; b.env = { lamp: 1, vent: 1 }; b.memo = [1];
  const ab = X.merge(a, b, 'a'), ba = X.merge(b, a, 'b');
  assert.deepStrictEqual(ab, ba);
  assert.deepStrictEqual(ab.env, { lamp: 2, vent: 1 }); assert.deepStrictEqual(ab.memo.slice().sort(), [0, 1]);
  assert.strictEqual(ab.runs[X.SECRETS[0].puzzle].length, 2); assert.strictEqual(ab.cross.pick, 'hr'); assert.strictEqual(X.merge(a, b, 'b').cross.pick, 'mundane');
  assert.deepStrictEqual(X.merge(ab, a, 'a'), ab);
});

test('index.html carries this exact copy of secrets.js', () => {
  const fs = require('fs'), path = require('path');
  const src = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const mod = fs.readFileSync(path.join(__dirname, 'secrets.js'), 'utf8').replace("'use strict';\n", '').replace("if (typeof module !== 'undefined') module.exports = CampaignSecrets;\n", '');
  assert.ok(src.includes(mod), 'the copy in index.html differs from secrets.js');
});
