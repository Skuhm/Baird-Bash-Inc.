// A12 co-op pair check. Fresh host profile has two boss marks, guest has one including current boss.
// Fixture jumps to an actual boss stop, forces a wipe and then a kill in the retried room.
'use strict';
const path=require('path'),assert=require('node:assert/strict');
const file=path.resolve(process.env.BUILD||path.join(__dirname,'../index.html'));
const {room,script,calm,picks,writes,firstDiff,J,health,until,GO}=require('./coop-kit.cjs');
const {useProfile}=require('./net-lab.cjs');
(async()=>{
const prof=useProfile(['h-qa','g-qa'],{lat:70,jitter:15,loss:0.02},'qa12');
const pages=await room(file,['h-qa','g-qa'],{seed:1022,sid:1003,hashEvery:30});try{
 const all=s=>pages.map(p=>J(p,s));
 const log=n=>console.log(n,JSON.stringify(all(`[g.axR?.id,g.mode,g.ui,curStop()?.t,g.area,g.areaRoom,g.roomN,g.roomsWon,g.axTries,g.axWiped,g.roomDone,g.ps.map(q=>[q.hp,q.down]),META.shards,META.wk.marks,META.wk.refund,g.wkEv?.map(e=>[e.t,e.z,e.pr,e.f,e.ps]),g.ad.boss?.type,g.ad.boss?.hp]`)));
 pages[0].ev("AXL.save.party=AssistRules.party({rec:3,fail:1});axApplyMine();1");
 await until(()=>pages.every(p=>J(p,"g.axR?.id==='family'")),20000,'family');
 await picks(pages);await calm(pages,20);
 const z=J(pages[0],"g.route.stops.find(s=>s.t==='boss'&&s.z==='crucible')?.z||null");
 console.log('boss',z,all("g.route.stops.filter(s=>s.t==='boss').map(s=>s.z)"));assert.ok(z);
 const prior=['bullet','crucible','drum'].filter(s=>s!==z).slice(0,2);
 for(let i=0;i<2;i++)pages[i].ev('META.wk.marks='+JSON.stringify(i?[z]:prior)+';META.wk.refund=0;META.shards='+[40,60][i]+';META.total=META.shards;saveMeta();1');
 await script(pages,GO('boss').replace("s.t === 'boss'", "s.t === 'boss' && s.z === 'crucible'"),'to Director');
 await calm(pages,70);log('before');assert.deepEqual(all('META.shards'),[40,60]);
 await script(pages,`{for(const q of g.ps.slice().reverse()){q.iframe=q.dashI=0;q.hp=1;withP(q,()=>hurtPlayer(9,q.x+1,q.z,false,q))}}`,'wipe');
 await calm(pages,130);log('retried');assert.deepEqual(all('g.axTries'),[1,1]);assert.deepEqual(all('META.shards'),[40,60]);
 await script(pages,"{if(g.ad.boss)kill(g.ad.boss);}",'kill');
 await calm(pages,36);log('after kill');
 assert.deepEqual(all("g.roomDone && g.roomWon"), [true,true]);
 log('after win');
 const persisted=()=>all("(()=>{let m=JSON.parse(localStorage.getItem(SAVE_KEY));return [m?.shards,m?.wk?.marks,m?.wk?.refund]})()");
 console.log('storage',persisted());
 assert.deepEqual(all('META.shards'),[70,80]);assert.deepEqual(all('META.wk.refund'),[1,0]);
 const expected=[[70,prior.concat(z),1],[80,[z],0]];
 assert.deepEqual(persisted(),expected);
 const replay=all("(()=>{const ev=g.wkEv.filter(e=>e.t==='boss');wkSettleAll(ev.concat(ev));wkFlush();return [ev.length, META.shards,META.wk.refund]})()");
 console.log('replay',replay);assert.deepEqual(persisted(),expected);
 console.log('status',firstDiff(pages),pages.map(health),pages.map(p=>writes(p).list.length),pages.map(p=>p.errors),prof.report());
 assert.ok(prof.report().ok);
 assert.ok(firstDiff(pages).steps>0);
 assert.ok(pages.every(p=>!health(p).desync && !health(p).err && writes(p).gaps>0));
 assert.equal(firstDiff(pages).differ,0);assert.ok(pages.every(p=>!p.errors.length&&writes(p).list.length===0));console.log('PASS')
}finally{pages.forEach(p=>p.close())}
})().catch(e=>{console.error(e);process.exit(1)});
