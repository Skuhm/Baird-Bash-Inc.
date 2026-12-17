const test = require('node:test');
const assert = require('node:assert/strict');
const {start, transition} = require('./arena-rules.js');
const zones = ['crawl','drum','bullet','plunge','trials','vault','swarm','crucible'];
const init = () => start(zones, () => 0.6);
const clear = (seat, source) => ({type:'clear', seat, source, options:['long','quick']});
const pick = (seat, source) => ({type:'pick', seat, source, power:'long'});
function center() {
  let s = init();
  for (const seat of [3,0,2,1]) for (const src of ['room1','room2','mini']) {
    s = transition(s, clear(seat, src));
    assert.equal(s.phase, 'prep');
    s = transition(s, pick(seat, src));
  }
  assert.equal(s.phase, 'center');
  assert.deepEqual(s.sectors.map(p=>p.awards.length), [3,3,3,3]);
  return s;
}
test('four distinct zones, even on repeated draws', () => {
  assert.equal(new Set(init().sectors.map(s=>s.zone)).size,4);
  assert.throws(()=>start(zones.slice(0,3),Math.random));
});
test('no skipping rooms, double picks or early fighting', () => {
  const s = init();
  assert.throws(()=>transition(s,clear(0,'mini')));
  assert.throws(()=>transition(s,{type:'resolve', deaths:[2]}));
  const pending = transition(s,clear(0,'room1'));
  assert.equal(s.sectors[0].pending,null);
  assert.throws(()=>transition(pending,clear(0,'room2')));
  assert.throws(()=>transition(pending,{...pick(0,'room1'),power:'swift'}));
  const ready = transition(pending,pick(0,'room1'));
  assert.throws(()=>transition(ready,pick(0,'room1')));
});
test('one boss reward, only for the killer, survival decides the winner', () => {
  const event = {type:'resolve', boss:{killer:2,options:['long']}};
  const s = transition(center(),event);
  assert.throws(()=>transition(s,event));
  assert.throws(()=>transition(s,pick(1,'boss')));
  const after = transition(s,pick(2,'boss'));
  assert.deepEqual(after.sectors.map(p=>p.awards.length),[3,3,4,3]);
  assert.throws(()=>transition(after,pick(2,'boss')));
  const end = transition(after,{type:'resolve',deaths:[1,2,3]});
  assert.equal(end.winner,0);
  assert.throws(()=>transition(end,event));
});
test('no transfer on simultaneous boss and killer death', () => {
  const s = transition(center(),{type:'resolve',deaths:[0],boss:{killer:0}});
  assert.ok(s.bossDead && s.sectors.every(p=>!p.pending));
});
test('simultaneous wipe draws, surviving alone wins even before boss death', () => {
  const s = center();
  assert.equal(transition(s,{type:'resolve',deaths:[0,2,3]}).winner,1);
  const end = transition(s,{type:'resolve',deaths:[3,2,1,0]});
  assert.equal(end.phase,'over');
  assert.equal(end.winner,null);
});
