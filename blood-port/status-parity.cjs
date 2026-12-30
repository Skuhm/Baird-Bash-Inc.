// Differential tests use the actual production baseline and patched function
// bodies, in disposable deterministic game-state fixtures. Side-effect callbacks
// are recorded/stubbed; full browser campaign separately exercises real effects.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const [base,hybrid]=process.argv.slice(2),orig=fs.readFileSync(base,'utf8'),port=fs.readFileSync(hybrid,'utf8');
function extract(src,name){
 const at=src.indexOf('function '+name+'(');if(at<0)throw Error('missing '+name);
 const open=src.indexOf('{',at);let n=0,q='',block=false,line=false;
 for(let i=open;i<src.length;i++){
  const c=src[i],b=src[i+1];
  if(line){if(c==='\n')line=false;continue}
  if(block){if(c==='*'&&b==='/'){block=false;i++}continue}
  if(q){if(c==='\\')i++;else if(c===q)q='';continue}
  if(c==='/'&&b==='/'){line=true;i++;continue}
  if(c==='/'&&b==='*'){block=true;i++;continue}
  if(c==="'"||c==='"'||c==='`'){q=c;continue}
  if(c==='{')n++;else if(c==='}'&&--n===0)return src.slice(at,i+1);
 }
 throw Error("unclosed "+name);
}
const mod=new WebAssembly.Module(fs.readFileSync(require('node:path').join(__dirname,'campaign.wasm'))),e=new WebAssembly.Instance(mod,{}).exports;if(e.__wasm_call_ctors)e.__wasm_call_ctors();
const calls={};
const names=['backdraftTotal','synDebit','applyMark','famHit','addStatus','chillPct','chillSeconds','foeStep','chillFoe','shatterBurst','addSoak','addAdren','tickBuffs','updateStatus','burnTickAmt','shockPulseAmt','tickAway','tickBurn','tickShock'];
function fixture(src,native){
 const ctx=vm.createContext({BBI_BLOOD:{e,calls},TUNE:{burnTick:.5,burnTime:3,burnDmg:2,burnMax:5,shockMax:3,soakTime:4,markTime:2},LT_GAP:.45,PVP_LAST:0,
 g:{},levels:{},charms:[],events:[],random:.1,draws:0,
 lv:id=>ctx.levels[id]||0,hasCharm:id=>ctx.charms.includes(id),famCount:()=>ctx.famN,
 pvpFoes:()=>ctx.g.rivals,seatBit:()=>1,
 popAt:()=>[1,2,3],pop:(...a)=>ctx.events.push(['pop',...a]),burst:(...a)=>ctx.events.push(['burst',...a]),sfx:(...a)=>ctx.events.push(['sfx',...a]),fmt:x=>String(x),pvpHero:e=>!!e.hero,
 sharedPool:()=>{ctx.events.push(['pool']);return .17},
 onceFor:(e,k)=>{if(e[k])return false;e[k]=true;return true;},
 damageEnemy:(e,d,...rest)=>{ctx.events.push(['damage',ctx.g.p.id,d,e.burnT,e.burnTick,e.shockT,e.shockTick]);if(e.dead||e.off)return false;e.hp-=d;if(e.hp<=0)e.dead=true;return true},
 pvpHurt:(e,d,...rest)=>{ctx.events.push(['away',d,...rest]);ctx.PVP_LAST=d;if(e.dead)return false;e.hp-=d;if(e.hp<=0)e.dead=true;return true},
 arc:(e,...rest)=>ctx.events.push(['arc',...rest]),
 PR:()=>{ctx.draws++;return ctx.random},withP:(p,fn)=>{let old=ctx.g.p;ctx.g.p=p;try{return fn()}finally{ctx.g.p=old}}
 });
 const v=orig.slice(orig.indexOf('const V3 ='),orig.indexOf('/* ----- families:',orig.indexOf('const V3 =')));
 vm.runInContext(v+'\n'+(native?['bloodCombat',...names]:names).map(n=>extract(src,n)).join('\n'),ctx);return ctx;
}
const a=fixture(orig,false),b=fixture(port,true);let count=0;
function plain(x){return JSON.stringify(x,(k,v)=>/Owner$/.test(k)&&v&&typeof v==='object'?v.id:v)}
function eq(x,y,label){if(typeof x==='number'||typeof y==='number')assert(Object.is(x,y),label+': '+x+' != '+y);else assert.equal(plain(x),plain(y),label);count++;}
function init(c,i){
 c.levels={};for(const [j,k] of ['step','deathmark','chill','freeze','shatter','overload','chain','steam','maelstrom','adren','cap'].entries())c.levels[k]=(i*(j+1)+j)%6;
 c.charms=['slowburn','overcharge','ashbrand','pilot','grudge','linger','kiln','bellows','feedback','battery'].filter((_,j)=>((i*714017)>>j)&1);
 c.events=[];c.draws=0;c.random=(i%101)/100;c.famN=i%7;
 const p={id:'p',hp:100,capF:(i%12)*.1,dashCharges:i%4,dashMax:3,dashI:i%3===0?.2:0,lastDash:i%2===0?.8:.1,ltAtk:i%5},q={id:'q'},away={id:'away'};
 const foe={id:'target',type:i%5===0?'keeper':'grub',hp:10+i%95,dead:i%43===0,off:i%57===0,spawnT:i%51===0?1:0,hero:i%3===0,
 burn:i%6,burnT:(i%9)*.25,burnTick:[0,1e-8,1.1e-8,.1,.5][i%5],burnOwner:i%4===0?away:i%4===1?q:p,
 shock:i%6,shockT:(i%7)*.25,shockTick:[0,1e-8,1.1e-8,.1,.5][(i+2)%5],shockOwner:i%4===0?away:i%4===1?q:p,
 markT:(i%5)*.25,markOwner:p,heldMark:i%4===0,linger:i%3===0,slow:(i%9)*.1,slowT:(i%7)*.25,
 stag:(i%4)*.1,frozen:(i%5)*.25,chilled:i%2===0,pins:{1:i%4}};
 if(i%5===0){foe.burnD=3.75;foe.shockD=2.25}
 const other={id:'other',markOwner:p,markT:2,heldMark:true,linger:true,pins:{1:i%3}},rival={id:'rival',markOwner:p,markT:2,heldMark:true,linger:true};
 c.g={p,ps:[p,q],enemies:[foe,other],rivals:[rival],syn:{kiln:i%120,battery:i%105},t:1,view:i%2?'top':'side',scene:i%9?'area':'hub',soak:i%9,soakT:(i%4)*.2,rushT:(i%5)*.3,adren:i%7,voltHits:0};
 return foe;
}
function state(i,ea,eb,label){eq(eb,ea,label+' enemy '+i);eq(b.g,a.g,label+' world '+i);eq(b.events,a.events,label+' event order '+i);eq(b.draws,a.draws,label+' draws '+i);}
for(let i=0;i<2400;i++){
 const ea=init(a,i),eb=init(b,i),dt=[0,1e-8,1.1e-8,1/60,.25,.5,1.25][i%7];
 eq(b.backdraftTotal(eb),a.backdraftTotal(ea),'backdraft');
 eq(b.burnTickAmt(eb),a.burnTickAmt(ea),'burn amount');eq(b.shockPulseAmt(eb),a.shockPulseAmt(ea),'shock amount');
 eq(b.foeStep(eb,dt),a.foeStep(ea,dt),'slow step');
 a.applyMark(ea,i%8);b.applyMark(eb,i%8);state(i,ea,eb,'mark');
 const family=['ember','volt','tide','shade'][i%4];a.addStatus(ea,family);b.addStatus(eb,family);state(i,ea,eb,'apply');
 const o=i%3===0?{rank:i%7,secs:i%9*.3}:undefined;a.chillFoe(ea,o);b.chillFoe(eb,o);state(i,ea,eb,'chill');
 eq(b.famHit(eb,family,1+i%19,{raw:i%2===0}),a.famHit(ea,family,1+i%19,{raw:i%2===0}),'fam hit');state(i,ea,eb,'family');
 a.addSoak();b.addSoak();a.addAdren(i%5);b.addAdren(i%5);a.tickBuffs(dt);b.tickBuffs(dt);state(i,ea,eb,'buff');
 for(let j=0;j<3;j++){a.updateStatus(ea,dt);b.updateStatus(eb,dt);state(i,ea,eb,'tick'+j);}
 const s={boil:i%3===0,direct:i%4!==0,ign:i%2===0?2:0,bd:i%7===0,pins:i%5===0,low:i%3!==0},x={crit:i%2===0,fin:i%3!==0},f={atk:i%4===0?undefined:i%7};
 const sa={...s},sb={...s};a.synDebit(ea,x,sa,f);b.synDebit(eb,x,sb,f);state(i,ea,eb,'debit');eq(sb,sa,'debit snapshot');
}
// Named cases that cannot depend on accidental coverage within the mixed fixtures.
const boundaryCases=[];
function named(label,configure,check){
 const ea=init(a,1),eb=init(b,1);
 for(const [c,e] of [[a,ea],[b,eb]]){
  c.charms=[];c.levels={};c.events=[];c.draws=0;
  Object.assign(e,{dead:false,off:false,hp:100,spawnT:0,burn:0,shock:0,markT:0,slowT:0,frozen:0});
  configure(c,e);c.updateStatus(e,.5);
 }
 state(label,ea,eb,'named');check(b,eb);boundaryCases.push(label);
}
named('travelling status uses carried amounts and original owner absent',(c,e)=>{
 Object.assign(e,{burn:2,burnT:.5,burnTick:.5,burnD:4.25,burnOwner:{id:'away'},shock:2,shockT:.5,shockTick:.5,shockD:5.5,shockOwner:{id:'away'}});
},(c,e)=>{eq(e.hp,90.25,'away damage');eq(c.events.filter(x=>x[0]==='away').length,2,'away callbacks');eq(e.burn+e.shock,0,'expired away');});
named('bellows lethal first tick must suppress second and shock',(c,e)=>{
 c.charms=['bellows'];c.random=0;Object.assign(e,{hp:1,burn:3,burnT:1,burnTick:.5,burnOwner:c.g.ps[1],shock:2,shockT:1,shockTick:.5,shockOwner:c.g.p});
},(c,e)=>{eq(c.events.filter(x=>x[0]==='damage').length,1,'one lethal tick');eq(c.draws,1,'one draw');eq(e.dead,true,'dead');eq(c.events.find(x=>x[0]==='damage')[1],'q','owner');});
named('battery increment before feedback expiry',(c,e)=>{
 c.charms=['battery','feedback'];c.famN=1;c.g.syn.battery=24;
 Object.assign(e,{shock:2,shockT:.5,shockTick:.5,shockOwner:c.g.p});
},(c,e)=>{eq(c.g.syn.battery,25,'battery increased');eq(c.events.filter(x=>x[0]==='damage').map(x=>x[2]),[3,8],'pulse then improved feedback');eq(e.shock,0,'expired shock');});
named('linger extends once and held mark does not decay',(c,e)=>{Object.assign(e,{markT:.5,heldMark:false,linger:true});},(c,e)=>{eq(e.markT,1,'linger extension');eq(e.linger,false,'linger consumed');c.updateStatus(e,1);eq(e.markT,0,'second expiration');});
named('held mark does not decay',(c,e)=>{Object.assign(e,{markT:.25,heldMark:true,linger:true});},(c,e)=>{eq(e.markT,.25,'held');eq(e.linger,true,'retains linger');});
// Negative control mutates one actual production stack call in a disposable preview.

for(const k of ['status_stack','status_backdraft','status_mark','status_chill','status_family_damage','status_time','status_due','status_pulse','status_low_tide','status_cap_charge'])assert(calls['combat_'+k]>0,k+' not called');
console.log(JSON.stringify({assertions:count,fixtureCases:2400,boundaryCases,statusCalls:calls},null,2));
