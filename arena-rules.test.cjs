const test=require('node:test');
const assert=require('node:assert/strict');
const {start,transition:step,canHit,canMove,canInvade,locate}=require('./arena-rules.js');
const zones=['crawl','plunge','bullet','vault','swarm','crucible','trials','drum'];
const init=(seed=.2)=>start(zones,()=>seed);
const move=(s,seat,x,z)=>step(s,{type:'move',seat,to:{x,z}});
const options=['long','swift','quick'];
const kill=(s,killer=0,id=0,deaths=[])=>step(s,{type:'resolve',bossKills:[{killer,id,options}],deaths});
const clear=(s,source)=>step(s,{type:'clear',seat:0,source,options});
const pick=(s,source,seat=0)=>step(s,{type:'pick',seat,source,power:'long'});
test('four distinct sectors and one hybrid or multiple distinct bosses',()=>{
  for(const seed of [0,.25,.5,.999]){
    const s=init(seed);
    assert.equal(new Set(s.influences).size,4);
    assert.equal(s.bosses.length,seed<.5?1:2);
    assert.equal(new Set(s.bosses.flatMap(b=>b.influences)).size,seed<.5?4:2);
    s.players.forEach(p=>assert.equal(locate(p.position).sector,p.seat));
  }
});
test('rush through room two without clearing anything, invade after boss death',()=>{
  let s=init();
  for(let z=-31;z<=0;z++)s=move(s,0,0,z);
  assert.equal(s.players[0].awards.length,0);
  assert.equal(canMove(s,0,{x:30,z:0}),false);
  assert.equal(canHit(s,0,1),false);
  s=kill(s);
  assert.equal(canMove(s,1,{x:0,z:-30}),true);
  s=move(s,0,30,0);
  assert.ok(canHit(s,0,1));
  assert.throws(()=>pick(s,'boss',1));
  assert.throws(()=>kill(s));
  s=pick(s,'boss');
  assert.throws(()=>pick(s,'boss'));
});
test('center PvP before boss death, no attacks into protected sectors',()=>{
  let s=move(move(init(),0,0,-8),1,8,0);
  assert.ok(canHit(s,0,1));
  assert.ok(!canHit(s,0,0)&&!canHit(s,0,2));
  s=move(s,1,16,0);
  assert.ok(!canHit(s,0,1)&&!canHit(s,1,0));
  assert.throws(()=>kill(s,1));
});
test('dash cannot cut across protected edge, map rim remains solid',()=>{
  const s=move(init(),0,20,-21);
  assert.ok(!canMove(s,0,{x:11,z:0}));
  assert.ok(!canMove(s,0,{x:0,z:-37}));
});
test('three optional personal picks, with exactly three choices per offer',()=>{
  let s=init();
  assert.throws(()=>step(s,{type:'clear',seat:0,source:'room1',options:['a','a','b']}));
  s=clear(s,'room1');
  assert.throws(()=>clear(s,'room1'));
  s=move(s,0,0,-17);
  s=clear(clear(s,'mini'),'room2');
  for(const source of ['room1','mini','room2'])s=pick(s,source);
  assert.equal(s.players[0].awards.length,3);
  assert.equal(s.players[1].awards.length,0);
});
test('only last boss opens map and grants a single reward',()=>{
  const s=kill(move(move(init(.9),0,0,-6),1,6,0));
  assert.equal(s.players[0].offers.length,0);
  assert.ok(!canMove(s,0,{x:30,z:0}));
  const end=kill(s,1,1);
  assert.deepEqual(end.players.map(p=>p.offers.length),[0,1,0,0]);
  assert.ok(canMove(end,0,{x:30,z:0}));
});
test('preparation deaths eliminate immediately and last survivor wins without boss',()=>{
  const s=step(init(),{type:'resolve',deaths:[0]});
  assert.throws(()=>move(s,0,0,0));
  const end=step(s,{type:'resolve',deaths:[2,3]});
  assert.equal(end.winner,1);
  assert.equal(end.phase,'over');
  assert.throws(()=>move(end,1,0,0));
  assert.equal(step(s,{type:'resolve',deaths:[1,2,3]}).winner,null);
});
test('simultaneous boss and killer death unlocks map without transferring reward',()=>{
  const s=kill(move(init(),0,0,0),0,0,[0]);
  assert.equal(s.bosses.length,0);
  assert.ok(s.players.every(p=>!p.offers.length));
});
test('independent invasion permissions exclude allies, self and eliminated players',()=>{
  const players=init().players.map(p=>({...p,team:p.seat%2}));
  const match={players,mode:'teams',access:[0],enabled:true};
  assert.ok(canInvade(match,0,1));
  assert.ok(!canInvade(match,0,2)&&!canInvade(match,0,0)&&!canInvade(match,1,0));
  assert.ok(canInvade({...match,mode:'ffa'},0,2));
  assert.ok(canInvade({...match,players:players.slice(0,2),mode:'duel'},0,1));
  players[1].alive=false;
  assert.ok(!canInvade(match,0,1));
});
