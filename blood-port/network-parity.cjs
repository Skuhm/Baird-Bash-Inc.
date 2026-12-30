// Tests exact production rollback codecs/confirmation, hash traversal, save
// eligibility and malformed/stale checkpoints. Browser lab separately exercises
// actual replay. No network transport or real account is touched.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const [base,hybrid]=process.argv.slice(2),orig=fs.readFileSync(base,'utf8'),port=fs.readFileSync(hybrid,'utf8');
const e=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(__dirname+'/campaign.wasm')),{}).exports;if(e.__wasm_call_ctors)e.__wasm_call_ctors();
const calls={};let mutate=false;
function span(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i,a);return s.slice(i,j)}
function fixture(s){
 const ctx=vm.createContext({BBI_BLOOD:{e,calls},RS:{},g:{},RW:{s:1},RP:{s:2},DRB:{},swS:{},PLAT:{},RB_EXTRA:[],gates:[],versus:false,META:{ended:[],endH:[]},RUN_V:1,RUN_KEY:'bbi_run',text:null,events:[],
 bloodCombat:(n,...args)=>{calls[n]=(calls[n]||0)+1;const v=e['bbi_'+n](...args);return mutate&&n==='net_pack'?v^1:v},
 rbView:v=>!!v?.isMesh,routeOn:()=>ctx.g.route,coopOn:()=>ctx.g.coop,WKNET:{on:()=>ctx.g.net},localStorage:{getItem:()=>ctx.text},CampaignMap:{save:(m,r)=>{if(!m||!r||m.bad||r.bad)throw Error('bad');return {m,r};},resume:s=>({map:s.m,run:s.r}),endHas:(l,id)=>l.includes(id)},
 str:(v,n)=>String(v??'').slice(0,n),int:(v,l,h)=>Math.max(l,Math.min(h,v|0)),RB_NEUTRAL:507375,rbBackAt:()=>ctx.events.push('backAt'),rbBack:()=>ctx.events.push('back')
 });
 vm.runInContext(span(s,'const RB_HSKIP =','/* the same walk, but as readable lines')+'\n'+span(s,'const RB_EDGE =','const rbLive =')+'\n'+span(s,'function rbPut(p, fr, r) {','/* ---------- Audit 2 17.16:')+'\n'+span(s,'function rbRleAdd(A, r) {','function rbArch(p, lo)')+'\n'+span(s,'function runCkptOn()','function runSnap(kind, extra)')+'\n'+span(s,'function runLoad() {','/* a hub autosave')+'\nglobalThis.fns={rbEnc,rbDec,rbHash,rbConf,rbGuess,rbRec,rbPut,rbRleAdd,runCkptOn,runLoad};',ctx);
 return ctx;
}
const a=fixture(orig),b=fixture(port);let checks=0;const cp=x=>JSON.parse(JSON.stringify(x)),eq=(x,y,l)=>{if(typeof x==='number'&&typeof y==='number')assert(Object.is(x,y),l+': '+x+' != '+y);else assert.equal(JSON.stringify(x),JSON.stringify(y),l);checks++};
let seed=4231;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296},pick=x=>x[Math.floor(rand()*x.length)];
const flags=['atkHeld','atkEdge','dash','shootHeld','shoot','touchMv','aim','jump','jumpHeld'];
for(let i=0;i<20000;i++){
 const coord=()=>i%3===0?pick([NaN,Infinity,-Infinity,0,-0,undefined,null,'0.6']):i%3===1?(i%33-16+.5)/15:rand()*5-2.5;
 const c={mx:coord(),mz:coord(),ax:coord(),az:coord(),swipe:pick([null,[1,0],[0,1],[-1,0],[0,-1],[0,0]])};
 for(const k of flags)c[k]=rand()<.5;
 const x=a.fns.rbEnc(c),y=b.fns.rbEnc(c);eq(y,x,'encoded '+i);eq(b.fns.rbDec(y),a.fns.rbDec(x),'decoded '+i);
 const bits=(rand()*4294967296)>>>0;eq(b.fns.rbDec(bits),a.fns.rbDec(bits),'random wire '+i);
}
function setup(c,rs){c.RS=rs}
for(let i=0;i<3000;i++){
 const n=1+i%4,k=Array.from({length:n},()=>Math.floor(rand()*99)),d=k.map(x=>pick([Infinity,x,x+1,x-1]));
 const rs={n,f:100,known:k,dropF:d,lastV:k.map(()=>Math.floor(rand()*2**32)),inp:k.map(()=>new Map())};
 setup(a,rs);setup(b,rs);eq(b.fns.rbConf(),a.fns.rbConf(),'confirmation');for(let p=0;p<n;p++){eq(b.fns.rbGuess(p),a.fns.rbGuess(p),'guessed edge');eq(b.fns.rbRec(p,i%120),a.fns.rbRec(p,i%120),'record/no record');}
 const make=()=>({me:0,n:2,f:100,known:[100,5],dropF:[Infinity,i%2===0?Infinity:8],inp:[new Map(),new Map()],used:[new Map(),new Map([[5,pick([null,0,1,2])]])],lastV:[1,2],rbTo:Infinity,slotIdx:[]});
 const ra=make(),rb={...ra,known:[...ra.known],lastV:[...ra.lastV],inp:[new Map(),new Map()],used:ra.used};
 a.RS=ra;b.RS=rb;const p=pick([-1,0,1,2]),fr=pick([4,5,6]),v=i%5;
 eq(b.fns.rbPut(p,fr,v),a.fns.rbPut(p,fr,v),'put gate');eq(rb.known,ra.known,'known');eq(rb.rbTo,ra.rbTo,'rollback target');eq(rb.lastV,ra.lastV,'last value');eq([...rb.inp[1]],[...ra.inp[1]],'input set');
 const list=[],list2=[];for(let j=0;j<20;j++){const r=pick([1,2,3,{v:1,c:[['k',0,1]]}]);a.fns.rbRleAdd(list,r);b.fns.rbRleAdd(list2,r);eq(list2,list,'rle '+i)}
}
for(let i=0;i<300;i++){
 // Same object graph in each VM realm, not a comparison of serialized JSON:
 // aliases, cycles, typed arrays, Map/Set, NaN,-0, UTF-16 and ignored views.
 const prog='(()=>{const arr=new Float64Array([0,-0,NaN,Infinity,-Infinity,'+i+']);const node={v:"🔥\\u0000",a:arr,skip:null,aimHeld:3,_hidden:true};node.self=node;g={arr,node,alias:node,map:new Map([["key",node],[2,arr]]),set:new Set([node,3]),parts:new Array('+((i%5)*1500)+').fill(0).map((_,k)=>k*1.3),vis:{isMesh:true},onMat:true};return rbHash(false)})()';
 eq(vm.runInContext(prog,b),vm.runInContext(prog,a),'graph hash '+i);
}
for(let i=0;i<1000;i++){
 const gg={route: i%7?{test:i%4===0}:null,practice:i%3===0,pvp:i%5===0,coop:i%6===0,net:i%8===0,mode:i%9?'play':'lose',runId:i%11?'run':'',p:i%13?{dead:i%4===0}:null};
 a.g=cp(gg);b.g=cp(gg);a.versus=b.versus=i%5===0;eq(b.fns.runCkptOn(),a.fns.runCkptOn(),'save eligibility');
 const save={v:1,flow:{route:{cm:{map:{id:'m'},run:{id:'r'}}}},runId:'run',b:{},g:{},p:{}};
 switch(i%13){case 1:delete save.flow;break;case 2:delete save.flow.route.cm;break;case 3:save.v=2;break;case 4:save.runId=3;break;case 5:delete save.b;break;case 6:delete save.g;break;case 7:delete save.p;break;case 8:save.flow.route.cm.run.bad=true;break;case 9:save.flow.route.cm.map.bad=true;break;}
 a.text=b.text=i%13===10?'{bad':i%13===11?'null':JSON.stringify(save);
 a.META=b.META={ended:i%17===0?['run']:[],endH:i%19===0?['run']:[]};eq(b.fns.runLoad(),a.fns.runLoad(),'checkpoint reject/accept '+i);
}
mutate=true;let rejected=false;try{eq(b.fns.rbEnc({mx:0,mz:0}),a.fns.rbEnc({mx:0,mz:0}),'bad wire bit')}catch{rejected=true}assert(rejected);mutate=false;
for(const k of ['net_pack','net_axis','net_guess','net_conf4','net_put_gate','net_late','net_rle_merge','net_hash_words','net_checkpoint_gate','net_save_shape','net_resume_credit'])assert(calls[k]>0,k);
console.log(JSON.stringify({status:'PASS',checks,fixtures:{input:20000,rollback:3000,graphs:300,checkpoints:1000},negativeControl:'single corrupt input bit rejected',calls},null,2));
