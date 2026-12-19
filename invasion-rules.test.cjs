const test=require('node:test'), assert=require('node:assert/strict');
const R=require('./invasion-rules.js');
const ffa=()=>R.start('ffa',[40,40,40,40]);
const apply=(s,e)=>R.apply(s,{sequence:s.sequence+1,...e});
const buy=(s,actor,ticket='visitor')=>apply(s,{type:'buy',actor,ticket,shopOpen:true}).state;
const enter=(s,actor,target,ticket='visitor')=>apply(s,{type:'enter',actor,target,ticket});
const leave=(s,actor)=>apply(s,{type:'leave',actor});
const deaths=(s,...ids)=>apply(s,{type:'deaths',ids}).state;

test('purchase and entry are separate, failed or replayed events cost nothing',()=>{
  const s=buy(ffa(),0);
  assert.equal(s.players[0].gold,20);
  assert.throws(()=>enter(s,0,0));
  assert.throws(()=>enter(s,1,0));
  assert.throws(()=>buy(R.start('duel',[0,0]),0));
  assert.throws(()=>apply(s,{type:'buy',actor:1,ticket:'visitor',shopOpen:false}));
  const {state,effects}=enter(s,0,1);
  assert.equal(s.players[0].bag.visitor,1);
  assert.equal(state.players[0].bag.visitor,0);
  assert.deepEqual(effects,[{type:'arrival',id:0,world:1,ticket:'visitor',notify:[1]}]);
  assert.throws(()=>apply(state,{type:'leave',actor:0,sequence:state.sequence}));
  assert.throws(()=>enter(leave(state,0).state,0,1));
});
test('three attackers can invade the same FFA run, home clocks resume individually',()=>{
  let s=ffa();
  for(let i=1;i<4;i++)s=enter(buy(s,i),i,0).state;
  assert.deepEqual(R.runningHomes(s),[0]);
  assert.ok(R.canHit(s,1,2)&&R.canHit(s,0,1));
  assert.ok(!R.enemyTargets(s,0,1)&&R.enemyTargets(s,0,0));
  s=leave(s,3).state;
  assert.deepEqual(R.runningHomes(s),[0,3]);
  assert.ok(!R.canHit(s,0,3));
  assert.throws(()=>enter(buy(s,0),0,3));
});
test('bounty isolates a mark and attracts enemies',()=>{
  let s=enter(buy(ffa(),0,'bounty'),0,1,'bounty').state;
  s=enter(buy(s,2),2,1).state;
  assert.ok(R.enemyTargets(s,1,0)&&R.canHit(s,1,0)&&R.canHit(s,0,1));
  assert.ok(!R.canHit(s,0,2)&&!R.canHit(s,2,0));
  assert.deepEqual(R.runningHomes(deaths(s,1)),[0,2,3]);
});
test('eviction protects the resident and ends on hostile exit or elimination',()=>{
  const s=buy(buy(ffa(),0,'eviction'),1);
  assert.throws(()=>enter(s,0,2,'eviction'));
  const t=enter(enter(s,1,2).state,0,2,'eviction').state;
  assert.ok(!R.canHit(t,0,2)&&!R.canHit(t,2,0)&&R.canHit(t,0,1));
  assert.ok(R.enemyTargets(t,2,0));
  assert.equal(leave(t,1).state.players[0].visit,null);
  assert.equal(deaths(t,1).players[0].visit,null);
});
test('overtime locks retreat and death ends a duel permanently',()=>{
  const s=enter(buy(R.start('duel',[12,0]),0,'overtime'),0,1,'overtime').state;
  assert.throws(()=>leave(s,0));
  assert.equal(deaths(s,0).winner,1);
  assert.equal(deaths(s,1).winner,0);
  assert.equal(deaths(s,0,1).winner,null);
  assert.throws(()=>leave(deaths(s,0),0));
});
test('shared team worlds stay active for resident allies, with no friendly fire',()=>{
  let s=R.start('teams',[40,40,40,40],{sharedTeams:true});
  s=buy(buy(s,0),2);
  assert.throws(()=>enter(s,0,2));
  const first=enter(s,0,1);
  assert.deepEqual(first.effects[0].notify,[1,3]);
  assert.deepEqual(R.runningHomes(first.state),[1,0]);
  s=enter(first.state,2,1).state;
  assert.deepEqual(R.runningHomes(s),[1]);
  assert.ok(!R.canHit(s,0,2)&&R.canHit(s,0,3));
  s=deaths(s,1);
  assert.ok(R.canHit(s,0,3));
  assert.equal(deaths(s,3).winner,0);
});
test('independent teams freeze only the absent seat and eliminated attackers stay out',()=>{
  let s=enter(buy(R.start('teams',[40,40,40,40]),0),0,1).state;
  assert.deepEqual(R.runningHomes(s),[1,2,3]);
  s=deaths(s,0);
  assert.ok(!s.over);
  assert.throws(()=>buy(s,0));
  assert.ok(!R.canHit(s,0,1));
  assert.throws(()=>R.start('coop',[40,40]));
  assert.throws(()=>buy(R.start('duel',[40,40],{enabled:false}),0));
});

test('shop offers only viable contracts and respects the current wallet',()=>{
  for(const s of [R.start('duel',[12,20]),R.start('teams',[12,20,20,20])]){
    const offers=R.inventory(s,0,true);
    assert.deepEqual(offers.map(x=>x.key),['visitor','bounty','overtime']);
    assert.deepEqual(offers.map(x=>x.canBuy),[false,true,true]);
    assert.throws(()=>buy(s,0,'eviction'));
    assert.ok(R.inventory(s,0).every(x=>!x.canBuy));
  }
  assert.equal(R.inventory(ffa(),0,true).length,4);
});
test('bag stacks; stale destinations cost nothing; valid arrival consumes one',()=>{
  let s=buy(buy(buy(ffa(),0,'eviction'),0,'eviction'),1);
  const row=()=>R.inventory(s,0).find(x=>x.key==='eviction');
  assert.equal(row().owned,2);
  assert.deepEqual(row().destinations,[]);
  s=enter(s,1,2).state;
  assert.deepEqual(row().destinations,[2]);
  const stale=leave(s,1).state;
  assert.throws(()=>enter(stale,0,2,'eviction'));
  assert.equal(stale.players[0].bag.eviction,2);
  s=enter(s,0,2,'eviction').state;
  assert.equal(row().owned,1);
  assert.ok(R.inventory(s,0,true).every(x=>!x.canBuy&&!x.destinations.length));
  assert.deepEqual(R.inventory(deaths(s,0),0,true),[]);
});
test('Audit 2 02.44: three-seat FFA is accepted the same way as the copy in index.html; other sizes stay refused',()=>{
  const s=R.start('ffa',[40,40,40]);
  assert.equal(s.players.length,3);
  assert.deepEqual(s.players.map(p=>p.team),[0,1,2]);
  const t=enter(buy(s,2),2,0).state;
  assert.equal(t.players[2].visit.world,0);
  assert.throws(()=>R.start('ffa',[40,40]));
  assert.throws(()=>R.start('ffa',[40,40,40,40,40]));
  assert.throws(()=>R.start('teams',[40,40,40]));
  assert.throws(()=>R.start('duel',[40,40,40]));
});
