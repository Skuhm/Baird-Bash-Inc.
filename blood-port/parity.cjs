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
assert(b.stats.calls.rng>0&&b.stats.calls.fight>0&&b.stats.calls.bracket>0);
console.log(JSON.stringify({assertions,calls:b.stats.calls,seededMaps:150,gameRoutes:120},null,2));
