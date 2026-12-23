const assert=require('node:assert/strict');
require('./l7-kit.cjs')(async(p,open)=>{
 for(const page of [p,await open(0)]){
 const sample=await page.ev(`(()=>{
 reseed(52);RP.s=g.rs=52;__T.practice('crawl',0);g.countT=0;lookApply(true);
 const check=(v,why)=>{if(!v)throw Error(why)};
 const pl=g.p; clearList(g.enemies);pl.x=pl.z=0;
 const e=spawnEnemy('grub',0,1,0);render();const start=e.hp;
 startSwing({aim:true,ax:0,az:1}); for(let i=0;i<6;i++)__T.step();render();
 check(e.hp<start,'melee '+[e.hp,start,pl.swingT]);const melee=start-e.hp;
 const f=spawnEnemy('charger',0,-1.5,0);fireBolt(pl,Math.PI);for(let i=0;i<7;i++)__T.step();render();
 check(f.hp<f.maxHp,'ranged');const ranged=f.maxHp-f.hp;
 input.dash=true;input.moveX=1;__T.step();render();check(pl.dashT>0,'dash');
 const saved=JSON.stringify([g.gold,g.ps.length,g.t,pl.hp,pl.x,pl.z,g.rs,RW.s,RP.s,g.enemies.map(o=>o.hp)]);
 const style=VIEW.style;
 for(const st of [1-style,style]){
 renderView();document.querySelectorAll('#viewList button')[st].click();render();
 check(VIEW.style===st&&!!f.mesh._towerEnemy===!!st,'swap');
 check(saved===JSON.stringify([g.gold,g.ps.length,g.t,pl.hp,pl.x,pl.z,g.rs,RW.s,RP.s,g.enemies.map(o=>o.hp)]),'state mutated');
 }
 let max=0,n=0;
 for(const x of [-W+1,0,W-1])for(const z of [-D+1,0,D-1]){
  pl.x=x;pl.z=z;pl.seat=0;
  const two={seat:1,x:-x,z:-z}; g.ps.push(two);const a=doorSpots(3);g.ps.reverse();
  check(JSON.stringify(doorSpots(3))===JSON.stringify(a),'local order');g.ps.reverse();g.ps.pop();
  for(const [i,[u,v]] of a.entries()){
    check(doorFree(u,v,null)&&a.every(([h,k],j)=>j===i||Math.hypot(h-u,k-v)>=1.7),'overlap');
    max=Math.max(max,Math.hypot(x-u,z-v));n++;
  }
 }
 pl.x=pl.z=0;g.nextDoors=['gold','power','charm'].map(reward=>({kind:'brawl',reward}));
 check(openRoomDoors()&&g.rdoors.length===3,'gates');render();
 return {style,melee,ranged,n,max,cast:[0,1,44,64].map(i=>[TOWER.PRESETS[i].name,TOWER.stock8(i).kind])};
 })()`);
 console.log(sample);
 }
 await p.route('**/tower.js',r=>r.abort());await p.reload();
 assert.equal(await p.ev("renderView();!TOWER&&VIEW.style===0&&document.querySelectorAll('#viewList button')[1].disabled"),true);
 await p.ev("__T.practice('crawl',0);render()");
 console.log('PASS including missing art file')
},{viewport:{width:540,height:380}});
