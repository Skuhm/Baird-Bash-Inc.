// node --test door-votes.test.cjs
// Shared door votes: BBI-World-Map-Plan.md "Shared choices" and BBI-Claude-Tasks.md Task 8.
const test = require('node:test');
const assert = require('node:assert/strict');
const V = require('./door-votes.js');

const A = 0, B = 1, C = 2;
const host = (door) => ({ id: 0, door, guest: false, lead: true });
const guest = (id, door) => ({ id, door, guest: true, lead: false });
/* run a vote with fixed votes until a door is taken; returns [door, seconds] */
function run(votes, dt = 1 / 60, max = 30) {
  let s = null;
  for (let t = 0; t < max; t += dt) { s = V.step(s, votes, dt); if (s.take >= 0) return [s.take, +(t + dt).toFixed(3), s]; }
  return [-1, max, s];
}

test('the map plan: host A, guest B: B wins the tie', () => {
  const r = V.tally([host(A), guest(1, B)]);
  assert.equal(r.door, B); assert.equal(r.why, 'guests'); assert.equal(r.open, false);
  assert.equal(run([host(A), guest(1, B)])[0], B);
});
test('the map plan: host A, guest A, guest B: A wins by majority', () => {
  const r = V.tally([host(A), guest(1, A), guest(2, B)]);
  assert.equal(r.door, A); assert.equal(r.why, 'majority');
  assert.equal(run([host(A), guest(1, A), guest(2, B)])[0], A);
});
test('the map plan: host A, guest A, guests B and B: B wins the tied vote with stronger guest support', () => {
  const r = V.tally([host(A), guest(1, A), guest(2, B), guest(3, B)]);
  assert.equal(r.door, B); assert.equal(r.why, 'guests'); assert.deepEqual(r.counts, { 0: 2, 1: 2 }); assert.deepEqual(r.guests, { 0: 1, 1: 2 });
  assert.equal(run([host(A), guest(1, A), guest(2, B), guest(3, B)])[0], B);
});
test('the same results whatever door numbers and seat order', () => {
  for (const [a, b] of [[0, 1], [1, 0], [2, 0], [1, 2]]) {
    assert.equal(V.tally([guest(1, b), host(a)]).door, b);
    assert.equal(V.tally([guest(2, b), guest(1, a), host(a)]).door, a);
    assert.equal(V.tally([guest(3, b), host(a), guest(2, b), guest(1, a)]).door, b);
  }
});
test('everyone on one door, and a lone voter', () => {
  assert.deepEqual([V.tally([host(C), guest(1, C), guest(2, C)]).door, V.tally([host(C), guest(1, C)]).why], [C, 'majority']);
  assert.equal(V.tally([host(-1), guest(1, B)]).why, 'alone');
  assert.equal(V.tally([host(-1), guest(1, -1)]).door, -1);
  assert.equal(V.tally([]).why, 'none');
});
test('three and four players: every majority', () => {
  assert.equal(V.tally([host(B), guest(1, A), guest(2, A)]).door, A);
  assert.equal(V.tally([host(A), guest(1, B), guest(2, B), guest(3, B)]).door, B);
  assert.equal(V.tally([host(A), guest(1, A), guest(2, A), guest(3, C)]).door, A);
  assert.equal(V.tally([host(C), guest(1, C), guest(2, C), guest(3, C)]).door, C);
});
test('open case: a tie among guests with equal support takes no door and says so (no rule is invented)', () => {
  const r = V.tally([host(A), guest(1, B), guest(2, C)]);   // 1-1-1: B and C each have one guest
  assert.equal(r.why, 'guestTie'); assert.equal(r.open, true); assert.equal(r.door, -1);
  assert.equal(V.tally([guest(1, B), guest(2, C)]).why, 'guestTie', 'a Teams pair of two guests, split');
  const [d, , s] = run([host(A), guest(1, B), guest(2, C)]);
  assert.equal(d, -1); assert.equal(s.stuck, true);
});
test('open case: a split with no majority takes no door and says so', () => {
  const r = V.tally([host(A), guest(1, A), guest(2, B), guest(3, C)]);   // 2-1-1
  assert.equal(r.why, 'noMajority'); assert.equal(r.open, true); assert.equal(r.door, -1);
  assert.equal(V.tally([host(B), guest(1, A), guest(2, A), guest(3, C)]).door, -1, 'the host in the minority');
  assert.ok(V.OPEN.guestTie && V.OPEN.noMajority);
  assert.equal(V.RULES.open, 'wait');
});
test('open case: the players settle it by switching, and the result follows at once', () => {
  let s = null;
  for (let i = 0; i < 60; i++) s = V.step(s, [host(A), guest(1, B), guest(2, C)], 1 / 60);
  assert.equal(s.take, -1); assert.equal(s.stuck, true);
  for (let i = 0; i < 40 && s.take < 0; i++) s = V.step(s, [host(A), guest(1, B), guest(2, B)], 1 / 60);
  assert.equal(s.take, B);
  let w = null;   // with someone not voting, the open case is not stuck until the wait is over
  for (let i = 0; i < 60; i++) w = V.step(w, [host(A), guest(1, B), guest(2, C), guest(3, -1)], 1 / 60);
  assert.equal(w.stuck, false);
  for (let i = 0; i < 9 * 60; i++) w = V.step(w, [host(A), guest(1, B), guest(2, C), guest(3, -1)], 1 / 60);
  assert.equal(w.stuck, true); assert.equal(w.take, -1);
});
test("open case, 'lead' setting for design: the old rule (the lead's door, else the leftmost tied door)", () => {
  assert.equal(V.tally([host(A), guest(1, B), guest(2, C)], 'lead').door, A);
  assert.equal(V.tally([guest(1, B), guest(2, C)], 'lead').door, B);
  assert.equal(V.tally([{ id: 1, door: C, guest: true, lead: true }, guest(3, B)], 'lead').door, C);
  assert.equal(V.tally([host(B), guest(1, A), guest(2, A), guest(3, C)], 'lead').door, B);
  assert.equal(run([host(A), guest(1, B), guest(2, C)]).length && V.step(null, [host(A), guest(1, B), guest(2, C)], 1, 'lead').door, A);
});
test('one transition: the door is taken once the result has held for the lock time, not before', () => {
  const [door, t] = run([host(A), guest(1, B)]);
  assert.equal(door, B); assert.ok(t >= V.RULES.lock && t < V.RULES.lock + 0.05, 'took ' + t);
  let s = null; const votes = [host(A), guest(1, A)];
  for (let i = 0; i < 30; i++) { s = V.step(s, votes, 1 / 60); assert.equal(s.take, -1, 'too early at step ' + i); }
});
test('one voter walks in at once, as before', () => {
  assert.equal(V.step(null, [host(B)], 1 / 60).take, B);
  assert.equal(V.step(null, [host(-1)], 1 / 60).take, -1);
});
test('late input: a vote that changes inside the lock time restarts it and moves the result', () => {
  let s = null;
  for (let i = 0; i < 20; i++) s = V.step(s, [host(A), guest(1, A)], 1 / 60);
  assert.equal(s.door, A); assert.equal(s.take, -1);
  s = V.step(s, [host(A), guest(1, B)], 1 / 60);          // the guest's move reaches the game late: B now wins the tie
  assert.equal(s.door, B); assert.equal(s.hold, 0);
  for (let i = 0; i < 40 && s.take < 0; i++) s = V.step(s, [host(A), guest(1, B)], 1 / 60);
  assert.equal(s.take, B);
});
test('a voter who has not voted: a majority of everyone goes ahead; otherwise the others wait, then go on the votes cast', () => {
  assert.equal(run([host(A), guest(1, A), guest(2, -1)])[0], A, '2 of 3 is a majority');
  const [d, t, s] = run([host(A), guest(1, -1)]);
  assert.equal(d, A); assert.ok(t >= V.RULES.wait && t < V.RULES.wait + V.RULES.lock + 0.05, 'waited ' + t); assert.equal(s.ready, 'wait');
  const [d2, t2] = run([host(A), guest(1, B), guest(2, -1), guest(3, -1)]);   // 1-1 of 4 after the wait: the guest wins the tie
  assert.equal(d2, B); assert.ok(t2 >= V.RULES.wait);
  assert.equal(run([host(-1), guest(1, -1)])[0], -1, 'nobody votes: nothing happens');
});
test('stepping off every door stops the wait clock', () => {
  let s = null;
  for (let i = 0; i < 120; i++) s = V.step(s, [host(A), guest(1, -1)], 1 / 60);
  assert.ok(s.t > 1.9);
  s = V.step(s, [host(-1), guest(1, -1)], 1 / 60);
  assert.equal(s.t, 0);
});
test('disconnect: a voter who leaves mid-vote is no longer waited for', () => {
  let s = null;
  for (let i = 0; i < 60; i++) s = V.step(s, [host(A), guest(1, -1)], 1 / 60);
  assert.equal(s.take, -1);
  for (let i = 0; i < 40 && s.take < 0; i++) s = V.step(s, [host(A)], 1 / 60);   // the guest dropped: one voter left
  assert.equal(s.take, A);
  let s2 = null;   // a guest who had voted leaves: the result is the remaining votes'
  for (let i = 0; i < 20; i++) s2 = V.step(s2, [host(A), guest(1, B), guest(2, A)], 1 / 60);
  for (let i = 0; i < 60 && s2.take < 0; i++) s2 = V.step(s2, [host(A), guest(1, B)], 1 / 60);
  assert.equal(s2.take, B);
});
test('reconnect: a returning voter joins the vote in progress without restarting the wait', () => {
  let s = null;
  for (let i = 0; i < 120; i++) s = V.step(s, [host(A)].concat([guest(2, -1)]), 1 / 60);
  const t0 = s.t;
  s = V.step(s, [host(A), guest(1, -1), guest(2, -1)], 1 / 60);   // guest 1 is back
  assert.ok(s.t > t0); assert.equal(s.take, -1);
});
test('the state is plain data that survives a save and load (a rollback copy)', () => {
  let s = null; const votes = [host(A), guest(1, B)];
  for (let i = 0; i < 20; i++) s = V.step(s, votes, 1 / 60);
  let c = JSON.parse(JSON.stringify(s));
  let a = s;
  for (let i = 0; i < 30; i++) { a = V.step(a, votes, 1 / 60); c = V.step(c, votes, 1 / 60); }
  assert.deepEqual(a, c);
  const frozen = Object.freeze({ t: 1, hold: 0.2, door: 1, take: -1 });
  assert.doesNotThrow(() => V.step(frozen, votes, 1 / 60));
});
test('bad input is cleaned, never thrown', () => {
  assert.equal(V.tally(null).door, -1);
  assert.equal(V.tally([{ door: 1.5 }, { door: 'x' }]).door, -1);
  assert.equal(V.step(undefined, undefined, NaN).take, -1);
});
test('index.html carries this exact copy of door-votes.js', () => {
  const fs = require('fs'), path = require('path');
  const src = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const mod = fs.readFileSync(path.join(__dirname, 'door-votes.js'), 'utf8').replace("'use strict';\n", '').replace("if (typeof module !== 'undefined') module.exports = DoorVotes;\n", '');
  assert.ok(src.includes(mod), 'the copy in index.html differs from door-votes.js');
});
