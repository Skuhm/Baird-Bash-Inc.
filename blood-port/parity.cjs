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
// Stage 3 exact graph traversal order and depth mapping, along with
// rejection ordering, actual reward replay, and malformed-save controls.
function throwsSame(fnA,fnB){let x,y;try{fnA()}catch(e){x=e.message}try{fnB()}catch(e){y=e.message}assert(x);eq(y,x);}
for(let seed=0;seed<24;seed++){
 const opts={seed:seed*11939+1,wins:seed%11,runId:'graph-'+seed};
 const x=a.m.start(opts),y=b.m.start(opts);eq(y,x);
 eq(b.m.depths(y.map),a.m.depths(x.map));
 for(const id of Object.keys(x.map.nodes)){
  eq(Array.from(b.m.reach(y.map,id)),Array.from(a.m.reach(x.map,id)));
  eq(b.m.fightsFrom(y.map,id),a.m.fightsFrom(x.map,id));
  eq(b.m.preview(y.map,id),a.m.preview(x.map,id));
 }
 const id=a.m.choices(x.map,x.run)[0].id;
 throwsSame(()=>a.m.choose(x.map,x.run,id,-1),()=>b.m.choose(y.map,y.run,id,-1));
 throwsSame(()=>a.m.choose(x.map,x.run,'not-a-node',0),()=>b.m.choose(y.map,y.run,'not-a-node',0));
 const ar=a.m.choose(x.map,x.run,id,0),br=b.m.choose(y.map,y.run,id,0);
 throwsSame(()=>a.m.choose(x.map,ar,id,0),()=>b.m.choose(y.map,br,id,0));
 throwsSame(()=>a.m.choose(x.map,ar,id,ar.rev),()=>b.m.choose(y.map,br,id,br.rev));
 throwsSame(()=>a.m.finish(x.map,ar,'wrong'),()=>b.m.finish(y.map,br,'wrong'));
 const ae=a.m.lose(ar),be=b.m.lose(br);
 throwsSame(()=>a.m.choose(x.map,ae,id,0),()=>b.m.choose(y.map,be,id,0));
 throwsSame(()=>a.m.finish(x.map,ae,id),()=>b.m.finish(y.map,be,id));
 eq(b.m.finish(y.map,br,id,{won:false,rewards:['no']}),a.m.finish(x.map,ar,id,{won:false,rewards:['no']}));
 const fa=a.m.finish(x.map,ar,id,{rewards:['room','room','bonus']}),fb=b.m.finish(y.map,br,id,{rewards:['room','room','bonus']});eq(fb,fa);
 eq(b.m.owe(fb,id,['bonus','other']),a.m.owe(fa,id,['bonus','other']));
 eq(b.m.settle(fb,'missing'),a.m.settle(fa,'missing'));
 const badA=JSON.parse(a.m.save(x.map,fa)),badB=JSON.parse(b.m.save(y.map,fb));
 badA.run.paid.push(badA.run.owed[0]);badB.run.paid.push(badB.run.owed[0]);
 throwsSame(()=>a.m.resume(badA),()=>b.m.resume(badB));
}
for(const run of [null,{}, {runId:'x',end:'lose'}, {runId:'x',end:'win',practice:true},{runId:'x',end:'win'}])
 for(const ledger of [{},{wins:10,runs:['x']},{wins:2,runs:['unrelated']}])eq(b.m.credit(ledger,run),a.m.credit(ledger,run));
// A secret node routes back to ordinary nodes. Repeated links in custom
// fixtures retain the original JS behavior instead of being normalized.
{
 const x=a.m.generate({seed:991,wins:2}),y=b.m.generate({seed:991,wins:2});
 const first=x.nodes[x.start].next[0], hidden={id:'hidden-qa',kind:'detour',next:[first]};
 x.sx={nodes:{'hidden-qa':hidden}};y.sx=JSON.parse(JSON.stringify(x.sx));
 eq(Array.from(b.m.reach(y,'hidden-qa')),Array.from(a.m.reach(x,'hidden-qa')));
 eq(b.m.fightsFrom(y,'hidden-qa'),a.m.fightsFrom(x,'hidden-qa'));
 const orig=x.nodes[x.start].next.slice();
 x.nodes[x.start].next=orig.concat(orig[0]);y.nodes[y.start].next=x.nodes[x.start].next.slice();
 eq(Array.from(b.m.reach(y,y.start)),Array.from(a.m.reach(x,x.start)));
 eq(b.m.fightsFrom(y,y.start),a.m.fightsFrom(x,x.start));
 eq(b.m.depths(y),a.m.depths(x));
}
for(const key of ['reach','fightsFrom','depths','choose','finish','reward','credit'])assert(b.stats.calls[key]>0,'Native kernel not used: '+key);
assert(b.stats.calls.rng>0&&b.stats.calls.fight>0&&b.stats.calls.bracket>0&&b.stats.calls.hash>0&&b.stats.calls.endHash>0&&b.stats.calls.gaps>0);
console.log(JSON.stringify({assertions,calls:b.stats.calls,seededMaps:150,gameRoutes:120},null,2));
