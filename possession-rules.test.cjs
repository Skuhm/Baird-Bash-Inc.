'use strict';
// node --test possession-rules.test.cjs
const test = require('node:test');
const assert = require('node:assert');
const P = require('./possession-rules.js');

test('the match starts with seat 0 as the hero and everyone in', () => {
  const s = P.start(3);
  assert.equal(s.hero, 0); assert.deepEqual(s.out, [0, 0, 0]); assert.equal(s.goal, 'zones'); assert.equal(s.zt, 2);
  assert.throws(() => P.start(1)); assert.throws(() => P.start(5));
});
test('a rival killing blow hands that rival the hero role', () => {
  const s = P.start(4); s.dmg = [0, 30, 5, 0];
  assert.deepEqual(P.next(s, 2), { hero: 2, how: 'blow' });
});
test('an uncredited death goes to the spirit with the most damage on this life', () => {
  const s = P.start(4); s.dmg = [0, 12, 40, 7];
  assert.deepEqual(P.next(s, -1), { hero: 2, how: 'assist' });
});
test('with no damage at all the role passes to the next seat in turn', () => {
  const s = P.start(4); s.hero = 2;
  assert.deepEqual(P.next(s, -1), { hero: 3, how: 'turn' });
  s.out[3] = 1;
  assert.deepEqual(P.next(s, -1), { hero: 0, how: 'turn' });
});
test('ties on damage go to the next seat in turn', () => {
  const s = P.start(4); s.hero = 1; s.dmg = [9, 0, 0, 9];
  assert.deepEqual(P.next(s, -1), { hero: 3, how: 'assist' });
});
test('a disconnected player can neither strike the hero down nor inherit the role', () => {
  const s = P.start(3); s.out[1] = 1; s.dmg = [0, 50, 0];
  assert.deepEqual(P.next(s, 1), { hero: 2, how: 'turn' });
});
test('with nobody else left the hero keeps the role', () => {
  const s = P.start(2); s.out[1] = 1;
  assert.deepEqual(P.next(s, -1), { hero: 0, how: 'none' });
});
test('eligible foes: live, on foot, top-down, never a boss, mini boss or one already taken', () => {
  const ctx = { view: 'top', shaft: false };
  assert.ok(P.eligible({ type: 'grub', hp: 5 }, ctx));
  for (const k of ['dead', 'off', 'side', 'boss', 'mini', 'big', 'heavy', 'elite']) assert.ok(!P.eligible({ type: 'grub', [k]: true }, ctx), k);
  assert.ok(!P.eligible({ type: 'keeper' }, ctx));
  assert.ok(!P.eligible({ type: 'grub', spawnT: 0.3 }, ctx));
  assert.ok(!P.eligible({ type: 'grub', pz: 1 }, ctx));
  assert.ok(P.eligible({ type: 'grub', pz: -1 }, ctx));
  assert.ok(!P.eligible({ type: 'grub' }, { view: 'side' }));
  assert.ok(!P.eligible({ type: 'grub' }, { view: 'top', shaft: true }));
});
test('the dungeon goal: the hero wins when the chosen number of zone bosses has fallen', () => {
  const s = P.start(3, { zt: 2 }); s.hero = 1;
  assert.equal(P.winner(s, { zones: 1 }), -1);
  assert.equal(P.winner(s, { zones: 2 }), 1);
  // Audit 2 04.26: a won run no longer meets an unreached boss count by itself; it ends by hero time instead
  s.ht = [10, 5, 30];
  assert.equal(P.winner(s, { zones: 0, runWon: true }), 2);
  assert.equal(P.winner(s, { zones: 1, over: true }), 2);
});
test('Audit 2 04.27: the time goal ends once when the campaign finishes early (two seats, held [60,40], goal 150)', () => {
  const s = P.start(2, { goal: 'time', htGoal: 150 }); s.ht = [60, 40]; s.hero = 1;
  assert.equal(P.winner(s, { zones: 3 }), -1, 'still playing: nobody has the goal');
  assert.equal(P.winner(s, { zones: 3, over: true }), 0, 'run won early: most hero time');
  assert.equal(P.winner(s, { zones: 0, over: true }), 0, 'run lost: same rule');
});
test('fallback ties: the hero of that moment, then the next seat in turn after the hero', () => {
  const s = P.start(4, { goal: 'time', htGoal: 150 }); s.ht = [50, 50, 10, 50]; s.hero = 3;
  assert.equal(P.winner(s, { over: true }), 3, 'the tied hero keeps it');
  s.hero = 2;
  assert.equal(P.winner(s, { over: true }), 3, 'hero not tied: seat 3 is next in turn after seat 2');
  s.out = [0, 0, 0, 1];
  assert.equal(P.winner(s, { over: true }), 0, 'a seat that left is never picked');
  const z = P.start(3, { zt: 2 }); z.hero = 0; z.ht = [0, 0, 0];
  assert.equal(P.winner(z, { zones: 1, over: true }), 0, 'nobody held the role long: the hero');
  z.out[0] = 1; z.hero = 0;
  assert.equal(P.winner(z, { zones: 1, over: true }), 1, 'hero left: next in turn');
});
test('the hero-time goal: the first to the chosen seconds wins', () => {
  const s = P.start(3, { goal: 'time', htGoal: 60 }); s.ht = [59, 61, 20];
  assert.equal(P.winner(s, { zones: 5 }), 1);
  s.ht = [59, 10, 20];
  assert.equal(P.winner(s, { zones: 5 }), -1);
});
test('the last player still connected wins', () => {
  const s = P.start(3); s.out = [1, 0, 1];
  assert.equal(P.winner(s, { zones: 0 }), 1);
});
test('settings stay inside their ranges', () => {
  const s = P.start(2, { goal: 'nonsense', zt: 99, htGoal: 5 });
  assert.equal(s.goal, 'zones'); assert.equal(s.zt, 9); assert.equal(s.htGoal, 30);
});
