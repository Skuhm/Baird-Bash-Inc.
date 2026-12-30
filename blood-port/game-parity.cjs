// Real production modules (not duplicated algorithms). Isolated game callback
// fixtures complement actual browser campaigns.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const [base,hybrid]=process.argv.slice(2),orig=fs.readFileSync(base,'utf8'),port=fs.readFileSync(hybrid,'utf8');
const e=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(__dirname+'/campaign.wasm')),{}).exports;if(e.__wasm_call_ctors)e.__wasm_call_ctors();
const calls={};let mutation=false;
function span(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i,a);return s.slice(i,j)}
function moduleSpan(s,name){const i=s.indexOf('const '+name+' = (() => {'),j=s.indexOf('\n})();',i);assert(i>=0&&j>i,name);return s.slice(i,j+6)}
function fixture(s){
 const ctx=vm.createContext({g:{t:0,ledN:0},TUNE:{reloadIdle:1,reloadT:1.5},events:[],clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),
 bloodCombat:(name,...args)=>{calls[name]=(calls[name]||0)+1;if(mutation&&name==='game_foe_action')return 0;return e['bbi_'+name](...args)},
 updateStatus:(f,dt)=>{ctx.events.push('status');if(f.kill)f.dead=true;},foeStep:(f,dt)=>f.slow?dt*.5:dt,
 shoveCheck:f=>{ctx.events.push('shove');if(f.rebound)f.kvx*=-.15;},pushOutProps:()=>ctx.events.push('props'),clampEnt:()=>ctx.events.push('clamp'),climbTick:()=>ctx.events.push('climb'),sfx:k=>ctx.events.push(k)});
 vm.runInContext(moduleSpan(s,'RunServices')+'\n'+moduleSpan(s,'OptionalRisk')+'\n'+span(s,'function tickFoe(e, DT) {','/* foe HP scaled')+'\n'+span(s,'function reloadP(pl) {','function magHit(pl)')+'\nglobalThis.S=RunServices;globalThis.O=OptionalRisk;',ctx);
 return ctx;
}
const a=fixture(orig),b=fixture(port);let checks=0;
const cp=x=>JSON.parse(JSON.stringify(x)),eq=(x,y,l)=>{if(typeof x==='number'&&typeof y==='number')assert(Object.is(x,y),l+': '+x+' != '+y);else assert.equal(JSON.stringify(x),JSON.stringify(y),l);checks++};
let z=0xabcdef;const rand=()=>{z=(Math.imul(z,1664525)+1013904223)>>>0;return z/4294967296};const choice=x=>x[Math.floor(rand()*x.length)];
for(let i=0;i<5000;i++){
 const f={dead:rand()<.05,flash:choice([0,.1,.001]),spawnT:choice([0,.01,.2,0]),off:rand()<.08,broken:choice([0,1,.001]),side:rand()<.15,stag:choice([0,-.01,.2,.001]),frozen:choice([0,0,.2]),pzc:rand()<.1,arIdle:rand()<.1,
 x:rand()*20-10,z:rand()*20-10,kvx:rand()*8-4,kvz:rand()*8-4,r:.5,slow:rand()<.5,kill:rand()<.05,rebound:rand()<.15};
 const dt=choice([1/60,.001,.1]),f2=cp(f),led=i%2;
 a.g.ledN=b.g.ledN=led;a.events=[];b.events=[];eq(b.tickFoe(f2,dt),a.tickFoe(f,dt),'foe eligibility '+i);eq(f2,f,'foe full state '+i);eq(b.events,a.events,'callback order '+i);
 const p={ammo:choice([0,1,3,7,8]),ammoMax:8,lastBolt:choice([0,1.4,2.5]),ammoRg:choice([0,.03,1.499,1.6])},p2=cp(p);
 a.g.t=b.g.t=rand()*4;a.g.me=p;b.g.me=p2;a.events=[];b.events=[];
 eq(b.reloadP(p2),a.reloadP(p),'reload eligibility');b.magTick(p2,dt);a.magTick(p,dt);eq(p2,p,'mag state');eq(b.events,a.events,'reload effect');
}
for(let i=0;i<1000;i++){
 const seed=(rand()*4294967296)>>>0,ar=a.S.rng(seed),br=b.S.rng(seed);for(let k=0;k<20;k++)eq(br(),ar(),'service random '+i);
 const menu=a.S.breakMenu(seed,{});eq(b.S.breakMenu(seed,{}),menu,'break menu');
 const st=a.S.blank(),st2=b.S.blank(),key='visit';
 eq(b.S.breakChoose(st2,key,'coffee',menu),a.S.breakChoose(st,key,'coffee',menu),'missing break');
 const x=a.S.breakEnter(st,key),y=b.S.breakEnter(st2,key);eq(y,x,'enter');eq(b.S.breakEnter(y.s,key),a.S.breakEnter(x.s,key),'repeat enter');
 for(const id of ['leave','coffee','nap','board','lunch','bad']){const p=a.S.breakChoose(x.s,key,id,menu),q=b.S.breakChoose(y.s,key,id,menu);eq(q,p,'break choice');eq(b.S.breakChoose(q.s,key,'leave',menu),a.S.breakChoose(p.s,key,'leave',menu),'repeat choice')}
 const coffee=a.S.coffeeGive(st,i%8),coffee2=b.S.coffeeGive(st2,i%8);eq(coffee2,coffee,'coffee given');for(let k=0;k<10;k++)eq(b.S.coffeeOn(coffee2,k),a.S.coffeeOn(coffee,k),'coffee duration');
 const item=choice([null,{t:'power',id:'p'},{t:'charm',id:'c'},{t:'',id:'bad'}]),price=choice([-1,0,1,14.3]);
 const p=a.S.reserve(st,item,price,key),q=b.S.reserve(st2,item,price,key);eq(q,p,'reserve');eq(b.S.reserve(q.s,{t:'power',id:'p'},12,'v2'),a.S.reserve(p.s,{t:'power',id:'p'},12,'v2'),'reserve cap');
 const C={typeOf:(t,id)=>({p:'power',q:'power',m:'mastery',c:'charm',d:'charm',i:'insp'}[id]||null),max:()=>2,value:(t,id)=>({p:10,q:8,c:20,d:12,m:10,i:10}[id]||0)};
 let build=a.S.blankBuild(5);build.pw.p=1+i%2;build.ch[0]='c';build.ms=['m'];const target=cp(build);target.pw.p=i%4;target.ch[0]=i%2?'d':'c';
 const rec=a.S.record(st,{src:{k:'pick',room:1},taken:{t:'power',id:'p',n:1},alts:[{t:'power',id:'q'},{t:'charm',id:'d'},{t:'mastery',id:'m'}]});
 eq(b.S.reclaimable(rec,build,C),a.S.reclaimable(rec,build,C),'reclaim proposals');
 const alt=i%4,r1=a.S.reclaim(rec,build,C,'h1',alt,key,'op1'),r2=b.S.reclaim(rec,build,C,'h1',alt,key,'op1');eq(r2,r1,'reclaim');
 eq(b.S.reclaim(r2.s,r2.B,C,'h1',alt,key,'op1'),a.S.reclaim(r1.s,r1.B,C,'h1',alt,key,'op1'),'duplicate reclaim');
 eq(b.S.rebuildCheck(rec,build,target,C),a.S.rebuildCheck(rec,build,target,C),'rebuild budget');
 const rb1=a.S.rebuild(rec,build,target,C,key,'op2'),rb2=b.S.rebuild(rec,build,target,C,key,'op2');eq(rb2,rb1,'rebuild');
 eq(b.S.rebuild(rb2.s,rb2.B,target,C,key,'op2'),a.S.rebuild(rb1.s,rb1.B,target,C,key,'op2'),'duplicate rebuild');
 const ctx={k:'r'+i,zone:choice(['crawl','swarm','crucible','vault','trials','plunge']),design:i%3,kind:choice(['brawl','storm','hold']),gold:i%30,disc:()=>i%2===0,mini:i%11===0,practice:i%17===0};
 const ids=choice([[],['flawless'],['deadline'],['hazard'],['flawless','deadline'],['flawless','flawless'],['not found']]);const w1=a.O.accept(a.O.blank(),ids,ctx),w2=b.O.accept(b.O.blank(),ids,ctx);eq(w2,w1,'accept');
 const result={k:ctx.k,won:i%4!==0,hits:i%5===0?0:1,time:choice([undefined,25,30,45,90,120]),env:i%7};
 const y1=a.O.settle(w1.state,result),y2=b.O.settle(w2.state,result);eq(y2,y1,'settle');eq(b.O.settle(y2.state,result),a.O.settle(y1.state,result),'duplicate settlement');eq(b.O.voidRoom(w2.state,ctx.k),a.O.voidRoom(w1.state,ctx.k),'void');
 eq(b.O.accept(w2.state,ids,ctx),a.O.accept(w1.state,ids,ctx),'active wager');
}
const f={dead:false,flash:0,spawnT:0,off:false,broken:0,side:true,stag:.2,frozen:1};mutation=true;let rejected=false;
try{eq(b.tickFoe(cp(f),1/60),a.tickFoe(cp(f),1/60),'negative freeze mutation')}catch(err){rejected=true;}assert(rejected,'negative control should fail');mutation=false;
for(const k of ['game_foe_entry','game_foe_action','game_position','game_step_timer','game_mag_state','game_reload','game_service_mix','game_service_rng','game_break_gate','game_reserve_gate','game_lf_gate','game_budget_gate','game_reclaim_room','game_coffee','game_settle_gate','game_wager_gate','game_wager_result'])assert(calls[k]>0,k);
console.log(JSON.stringify({status:'PASS',checks,fixtures:{foeAndMagazine:5000,serviceAndWager:1000},negativeControl:'incorrect frozen foe action rejected',calls},null,2));
