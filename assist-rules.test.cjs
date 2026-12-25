'use strict';
// node --test assist-rules.test.cjs. Rules of the accessibility and family co-op brief that need no game.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const A = require('./assist-rules.js');
const val = (id, k) => A.val(A.preset(id), k);
test('the four presets match the table of section 2', () => {
  const T = { atk: [1, 1, 0, 0], aim: [1, 1, 1, 0], dodge: [2, 1, 0, 0], haz: [2, 2, 1, 0], jump: [1, 1, 0, 0], guide: [1, 1, 1, 0], pick: [1, 1, 1, 0], rev: [1, 0, 0, 0], recs: [1, 1, 0, 0] };
  for (const k in T) assert.deepEqual(A.PRESET_IDS.map(id => val(id, k)), T[k], k);
  assert.ok(val('full', 'prot') > val('guided', 'prot') && val('guided', 'prot') > 0 && val('light', 'prot') === 0 && val('standard', 'prot') === 0);
});
test('Standard and no profile are neutral', () => {
  for (const p of [A.preset('standard'), A.clean(null), A.clean({}), A.clean({ atk: 9, prot: 'x', haz: -1 })]) {
    assert.equal(A.presetOf(p), 'standard'); assert.equal(A.anyHelp(p), false);
    const s = A.simOf(p); assert.deepEqual([s.dr, s.gr, s.kn, s.rv, s.mg, s.bf], [0, 1, 1, 0, 0, 0]);
  }
  assert.ok(A.isClassic(null)); const R = A.rules(null); assert.deepEqual([R.lan, R.wipe, R.time, R.pace, R.fail, R.lives, R.solo], [0, 0, 1, 1, 0, 0, 0]);
});
test('a preset with one change is custom, and a preset is found again', () => {
  for (const id of A.PRESET_IDS) assert.equal(A.presetOf(A.preset(id)), id);
  const p = A.preset('full'); p.atk = 0; assert.equal(A.presetOf(p), 'custom');
  const q = A.preset('full'); q.inp = 1; assert.equal(A.presetOf(q), 'full');
});
test('the recovery presets match the table of section 4', () => {
  const R = id => A.rules({ rec: A.REC_IDS.indexOf(id) }), s = R('standard'), a = R('assisted'), f = R('family');
  for (const x of [s, a, f]) assert.equal(x.lan, 1);
  assert.deepEqual([s.shel, a.shel, f.shel], [0, 1, 1]); assert.equal(A.rules({ rec: 1, shel: 2 }).shel, 1);
  assert.ok(s.resc >= 1 && s.resc < a.resc && a.resc < f.resc && f.resc >= 99);
  assert.ok(s.auto === 0 && a.auto > f.auto && f.auto > 0);
  assert.deepEqual([s.pig, a.pig, f.pig], [0, 1, 1]); assert.equal(A.rules({ rec: 1, pig: 2 }).pig, 1);
  assert.ok(s.spir > 0 && s.spir < 99 && a.spir >= 99 && f.spir >= 99);
  assert.ok(s.wipe === 0 && a.wipe > 0 && a.wipe < 99 && f.wipe >= 99);
  assert.equal(A.rules({ rec: 0, shel: 2 }).shel, 0, 'no shelter without lanterns');
});
test('settings and rules travel as short strings and come back the same', () => {
  for (const id of A.PRESET_IDS) { const p = A.preset(id), t = A.packSim(p); assert.ok(t.length <= 40); assert.deepEqual(A.readSim(t), A.simOf(p)); }
  const o = { rec: 3, shel: 1, pig: 0, lives: 2, time: 3, pace: 2, fail: 1, solo: 2 }; assert.deepEqual(A.readParty(A.packParty(o)), o);
  for (const bad of ['', 'a', 'azzzzzzzz', 'p99', null, 5, 'x00000000']) { A.readParty(bad); const r = A.readSim(bad); assert.ok(r === null || r.dr === 0); }
  assert.deepEqual(A.readParty('pzzzzzzzz'), A.party(null));
});
test('saves: missing, broken, newer and partial ones are read safely', () => {
  for (const t of [null, '', '{', '[]', '5', '{"v":99,"cur":{"atk":1,"new":3}}']) { const o = A.load(t); assert.equal(o.v, A.VERSION); assert.equal(Object.keys(o.cur).length, A.SET.length); }
  assert.equal(A.load('{"v":99,"cur":{"atk":1}}').cur.atk, 1);
  const o = A.load(null); o.cur = A.preset('guided'); o.prev = A.preset('light'); o.party = A.party({ rec: 2 }); o.off = { fall: 2 }; const b = A.load(A.save(o));
  assert.deepEqual(b, o);
});
test('personal help and the party rules stay apart', () => {
  const full = A.preset('full'), before = JSON.stringify(full);
  assert.equal(A.effective(full, 'coop', { rec: 1 }).rev, 0, 'only manual rescue: automatic recovery waits');
  assert.equal(A.effective(full, 'coop', { rec: 3 }).rev, 1); assert.equal(A.effective(A.preset('guided'), 'coop', { rec: 3 }).rev, 0, 'the party cannot turn it on for you');
  assert.equal(A.effective(full, 'solo', { rec: 3 }).rev, 0); assert.equal(A.effective(full, 'solo', { solo: 1 }).rev, 1);
  assert.equal(A.effective(full, 'coop', { rec: 1 }).atk, 1, 'the other assists stay');
  assert.equal(JSON.stringify(full), before, 'the saved profile is never changed');
});
test('PvP: the match policy limits what decides a fight and nothing else', () => {
  const full = A.preset('full'); full.inp = 3; full.hold = 1;
  const b = A.effective(full, 'pvp', { rec: 3 }, { id: 0 }), s = A.simOf(b);
  assert.deepEqual([b.atk, b.aim, b.dodge, b.haz, b.prot, b.grace, b.knock, b.rev, b.pick, b.buf], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]); assert.equal(s.dr, 0);
  assert.deepEqual([b.inp, b.hold, b.guide, b.recs], [3, 1, 1, 1]);
  const c = A.effective(full, 'pvp', null, { id: 1, mask: 1 }); assert.deepEqual([c.atk, c.dodge, c.haz, c.prot], [1, 0, 0, 0]);
  const u = A.effective(full, 'pvp', null, { id: 2 }); assert.deepEqual([u.atk, u.dodge, u.haz, u.prot, u.rev], [1, 2, 2, 4, 0]);
});
test('suggestions: after repeats only, not twice in a row, never again once dismissed, never lowering help', () => {
  const cur = A.preset('standard'); let st = A.adaptNew();
  assert.equal(A.adaptNote(st, 'fall', 100, cur, {}), null); assert.equal(A.adaptNote(st, 'fall', 110, cur, {}), null);
  const a = A.adaptNote(st, 'fall', 120, cur, {}); assert.equal(a.id, 'fall');
  for (let i = 0; i < 6; i++) assert.equal(A.adaptNote(st, 'shot', 125 + i, cur, {}), null, 'one at a time');
  assert.equal(A.adaptNote(st, 'shot', 400, cur, {}), null, 'old hits are forgotten');
  st = A.adaptNew(); for (let i = 0; i < 9; i++) assert.equal(A.adaptNote(st, 'fall', i, cur, { fall: A.ADAPT_QUIET }), null);
  st = A.adaptNew(); for (let i = 0; i < 9; i++) assert.equal(A.adaptNote(st, 'fall', i, A.preset('full'), {}), null, 'already on');
  st = A.adaptNew(); for (let i = 0; i < 9; i++) assert.equal(A.adaptNote(st, 'fall', i, cur, {}, { pvp: true }), null, 'not in a match');
  const up = A.adaptApply(A.preset('guided'), a); assert.equal(up.haz, 2); for (const s of A.SET) assert.ok(up[s.k] >= A.preset('guided')[s.k]);
});
test('the lobby text names the limits in force', () => {
  const t = A.rulesText({ rec: 1 }).join('\n'); assert.match(t, /1 time per player each room/); assert.match(t, /No automatic rescue/); assert.match(t, /the run ends/);
  assert.match(A.rulesText({ rec: 3, pace: 2, time: 3 }).join('\n'), /No room clocks[\s\S]*75%/);
});
test('index.html carries this exact copy of assist-rules.js', () => {
  const src = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8'), js = fs.readFileSync(path.join(__dirname, 'assist-rules.js'), 'utf8');
  const mod = js.slice(js.indexOf('const AssistRules'), js.indexOf('if (typeof module')).trim();
  assert.ok(src.includes(mod), 'the copy in index.html differs from assist-rules.js');
});
