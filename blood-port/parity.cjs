const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const [base,preview]=process.argv.slice(2);
function extract(file,hybrid) {
 const html=fs.readFileSync(file,'utf8');
 const a=html.indexOf(hybrid?'const BBI_BLOOD = (() => {':'const CampaignMap = (() => {');
 const b=html.indexOf('/* ================= SECRETS',a);
 if(a<0||b<0) throw Error('Missing closure');
 const ctx=vm.createContext({WebAssembly,atob,Uint8Array});
 vm.runInContext(html.slice(a,b)+'\nglobalThis.campaign = CampaignMap;',ctx);
 return {m:ctx.campaign,stats:ctx.__BBI_BLOOD};
}
const a=extract(base,false), b=extract(preview,true); let assertions=0;
function eq(act,exp) {assert.equal(JSON.stringify(act),JSON.stringify(exp));assertions++;}
for(const w of [-100,-1,0,0.5,1,1.999,2,3,4,5,6,7,8,9,10,11,100,2**32,NaN,Infinity,undefined,'6']) {
 const x=a.m.bracketFor(w); eq(b.m.bracketFor(w),x);
 eq(b.m.fightOrder(x.minis,x.mains),a.m.fightOrder(x.minis,x.mains));
}
for(const seed of [0,1,2,99,-1,2**32,0x9e3779b9,0x7fffffff,0xdeadbeef,0xffffffff,...Array.from({length:100},(_,i)=>Math.imul(i,0x9e3779b1))]) {
 const x=a.m.rng(seed),y=b.m.rng(seed);
 for(let i=0;i<256;i++) eq(y(),x());
}
for(let w=0;w<=10;w+=2) for(let seed=0;seed<25;seed++) {
 const opts={wins:w,seed:seed*131+17};
 const x=a.m.generate(opts),y=b.m.generate(opts);
 eq(y,x);
 eq(b.m.signature(y),a.m.signature(x));
}
for(let wins=0;wins<=10;wins+=2) for(let seed=0;seed<10;seed++) for(const shared of [false,true]) {
 const opts={wins,runId:"blood-parity-"+seed,seed:seed*773+1,shared};
 eq(b.m.forGame(opts),a.m.forGame(opts));
}
const custom=[{wins:0,stretches:2,minis:1,mains:1},{wins:3,stretches:7,minis:3,mains:3}];
eq(b.m.bracketFor(4,custom),a.m.bracketFor(4,custom));
eq(b.m.fightOrder(6,3),a.m.fightOrder(6,3));
// Exhaustive small gap domains, including custom fixture fallback. Verify
// the draw stream has not shifted by comparing the next two RNG values.
for (let gaps=1;gaps<=18;gaps++) for(let stretches=0;stretches<=18;stretches++)
 for(const early of [false,true]) for(const seed of [0,1,0x12345678,0xffffffff]) {
  const x=a.m.rng(seed), y=b.m.rng(seed);
  eq(b.m.stretchGaps(stretches,gaps,y,early),a.m.stretchGaps(stretches,gaps,x,early));
  eq(y(),x());eq(y(),x());
 }
const ids=['','x','c:10','🍙','日本語','é','e\u0301','\ud800','\udfff','\u0000',...Array.from({length:300},(_,i)=>'bbi-'+i+'-共')];
for(const id of ids){eq(b.m.hash(id),a.m.hash(id));eq(b.m.endHash(id),a.m.endHash(id));}
let sa={},sb={};
for(let i=0;i<140;i++){
 const run={runId:ids[i+1]+'-'+i,end:i%3===0?'win':'lose',practice:i%11===0};
 const x=a.m.recordEnd(sa,run),y=b.m.recordEnd(sb,run);eq(y,x);sa=x.save;sb=y.save;
 eq(b.m.recordEnd(sb,run),a.m.recordEnd(sa,run));
}
for(let i=0;i<140;i++){
 const run={runId:ids[i+1]+'-'+i,end:'win'};
 eq(b.m.recordEnd(sb,run),a.m.recordEnd(sa,run));
}
// Actual map progression, reward idempotence, and serialized map/run resume.
// Not a browser gameplay simulation: exercise the production CampaignMap APIs.
for(let seed=1;seed<=20;seed++){
 const opts={seed,wins:seed%11,runId:'transition-'+seed};
 const x=a.m.start(opts),y=b.m.start(opts);eq(y,x);
 let ar=x.run,br=y.run, steps=0;
 while(!ar.end){
  const ac=a.m.choices(x.map,ar),bc=b.m.choices(y.map,br);eq(bc,ac);assert(ac.length);
  const id=ac[seed%ac.length].id;
  const an=a.m.choose(x.map,ar,id,ar.rev),bn=b.m.choose(y.map,br,id,br.rev);eq(bn,an);
  const ao=a.m.owe(an,id,['room','room']),bo=b.m.owe(bn,id,['room','room']);eq(bo,ao);
  const key=ao.run.owed.at(-1);
  const ap=a.m.settle(ao.run,key),bp=b.m.settle(bo.run,key);eq(bp,ap);
  eq(b.m.settle(bp.run,key),a.m.settle(ap.run,key));
  ar=a.m.finish(x.map,ap.run,id,{rewards:['room','spoils']});
  br=b.m.finish(y.map,bp.run,id,{rewards:['room','spoils']});eq(br,ar);
  eq(b.m.resume(b.m.save(y.map,br)),a.m.resume(a.m.save(x.map,ar)));
  assert(++steps<100);
 }
 eq(b.m.recordEnd({},br),a.m.recordEnd({},ar));
}
assert(b.stats.calls.rng>0&&b.stats.calls.fight>0&&b.stats.calls.bracket>0&&b.stats.calls.hash>0&&b.stats.calls.endHash>0&&b.stats.calls.gaps>0);
console.log(JSON.stringify({assertions,calls:b.stats.calls,seededMaps:150,gameRoutes:120},null,2));
