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
function fixture(src,native){
 const ctx=vm.createContext({BBI_BLOOD:{e,calls},Int32Array,g:{},META:{},SAVE:{},WK_UI:{},saveMeta:{held:true,seq:1},levels:{},charms:[],insps:[],masts:[],roll:0,draws:0,
  MW_OPEN_CAP:6,EMBER_DMG:['flare','trail','flash'],TIDE_DMG:['undertow','splash','downpour'],WK_ZONES:['crawl','swarm','crucible','trials','bullet','drum','plunge','vault'],WK_FINDS:{c:67,u:25,r:8},RAR:{c:{w:70},u:{w:25},r:{w:5}},OptionalRisk:{REVIEWS:{foo:{pay:{shards:.25}},bar:{pay:{shards:.15}}}},
  TUNE:{priceMul:1.7,rerollBase:6,shopPower:9},RunServices:{CLOSET:{insp:12,mast:10,under:.7}},RndLounge:{LOUNGE:{preferredOff:.85}},CH:{foo:{cost:6}},BO:{boost:{cost:8}},ROMAN:['','I','II','III','IV','V'],
  lv:id=>ctx.levels[id]||0,hasCharm:id=>ctx.charms.includes(id)?1:0,hasInsp:id=>ctx.insps.includes(id),hasMast:id=>ctx.masts.includes(id),PR:()=>{ctx.draws++;return ctx.roll},
  wkBossName:z=>z,wkHoldSet:(o,key,kind)=>{if(o)o[key]=kind},sfx:k=>ctx.events.push(k),renderWorkshop:()=>ctx.events.push('render'),
  metaTry:fn=>{if(ctx.fail)return false;return fn()},
 });
 const work=orig.slice(orig.indexOf('const WORK = ['),orig.indexOf('const WK_RANKS'));
 let ruleConsts=native?src.slice(src.indexOf('const BLOOD_CAP_NAMES'),src.indexOf('/* a Duo needs',src.indexOf('const BLOOD_CAP_NAMES'))):'';
 // const table source includes native buildCaps and bloodTrigger; no duplicate declarations
 const names=['pwCap','rollRar','wkPriceAt','wkPrice','wkRevealed','mlv','wkBlank','wkShards','buyWork','wkRefundPreview','wkRefund','priceMul','rerollCost','itemCost','sellValue','duoWorks','reqByCaps','charmWorks'];
 if(native)names.unshift('bloodCombat','bloodReceipts');else names.unshift('buildCaps');
 vm.runInContext(work+'\n'+ruleConsts+'\n'+names.map(n=>extract(src,n)).join('\n'),ctx);
 return ctx;
}
const a=fixture(orig,false),b=fixture(port,true);let checks=0;
const eq=(x,y,label)=>{if(typeof x==='number'||typeof y==='number')assert(Object.is(x,y),label+': '+x+' != '+y);else assert.equal(JSON.stringify(x),JSON.stringify(y),label);checks++;};
const powers=['flare','trail','flash','undertow','splash','downpour','steam','ignition','redline','wire','tstomp','cap','static','sstep','reservoir','chain','wildfire','chill','freeze','step','adren','riptide','dance'];
const charms=['hotwire','hailstone','groundwire','tinder','pilot','pall','wick','rounds','ballast','tag','tracer','ashbrand','coldread','ripple','hightide'];
let rng=1234567;const next=()=>{rng=(Math.imul(1664525,rng)+1013904223)>>>0;return rng/4294967296};
const set=(c,p,ch,ins,m)=>{c.levels=Object.fromEntries(p.map(k=>[k,1]));c.charms=ch;c.insps=ins;c.masts=m;};
for(let i=0;i<5000;i++){
 const prob=[.035,.1,.25,.5,.75][i%5],p=powers.filter(()=>next()<prob),ch=charms.filter(()=>next()<prob),ins=['spark','flow'].filter(()=>next()<prob),m=['twice'].filter(()=>next()<prob);
 set(a,p,ch,ins,m);set(b,p,ch,ins,m);
 eq(b.buildCaps(),a.buildCaps(),'ordered capability closure '+i);
}
for(const [p,ch] of [[['steam'],[]],[['chain'],[]],[['dance'],[]],[['chill','chain','steam'],[]],[[],['pilot','pall','wick','hotwire','groundwire','ashbrand']],[['steam','downpour','chill'],['ripple']],[['freeze','chill'],['ballast']]]){
 set(a,p,ch,[],[]);set(b,p,ch,[],[]);eq(b.buildCaps(),a.buildCaps(),'named cyclic/acyclic capability case');
}
const caps=['emberHit','tideHit','voltHit','burn','shock','chill','freeze','mark','adren','echo','cap'];
const duo=['steam','overheat','dance','shatter','boilover','redline','ignition','lowtide','reservoir','switchboard','snuff','sstep','unknown'];
const req=['kindling','exec','chill','freeze','overload','chain','unknown'];
for(let i=0;i<2048;i++){
 const c=Object.fromEntries(caps.filter((k,j)=>i&(1<<j)).map(k=>[k,1]));
 for(const id of duo)eq(b.duoWorks({id},c),a.duoWorks({id},c),'duo '+id+' '+i);
 for(const id of req)eq(b.reqByCaps({id},c),a.reqByCaps({id},c),'req '+id+' '+i);
 for(const id of [...charms,'rebound','unknown'])eq(b.charmWorks({id,syn:true},c),a.charmWorks({id,syn:true},c),'charm '+id+' '+i);
}
for(let i=0;i<2000;i++){
 const w={first:i%2,marks:a.WK_ZONES.slice(0,i%9),refund:i%3===0?1:0},w2=JSON.parse(JSON.stringify(w)),z=a.WK_ZONES[(i*7)%8];
 const ev={t:['room','mini','boss','chair','rec'][i%5],pr:i%7===0,c:i%3===0,z,d:i%10-1,rv:[null,'foo','bar','nope'][i%4]},n=[],n2=[];
 eq(b.wkShards(ev,w2,n2),a.wkShards(ev,w,n),'shards');eq(w2,w,'Workshop milestone');eq(n2,n,'note order');
 const mode=['normal','base','open','balanced','unknown'][i%5],def={max:i%8},roll=[0,.67,.70,.92,.95,.99999999999999,1,next()][i%8];
 for(const c of [a,b]){c.g={pvp:i%2===0,mwPw:mode,wk:{finds:i%2===1},shopMul:1-(i%3)*.1,rerolls:i%20,svc:{cap:i%4===0?{foo:2.1}:{}},};c.roll=roll;c.draws=0;}
 eq(b.pwCap(def),a.pwCap(def),'power cap');eq(b.rollRar(),a.rollRar(),'rarity boundaries '+i+' '+b.roll+' '+b.g.wk.finds);eq(b.draws,a.draws,'rarity draws');
 eq(b.rerollCost(),a.rerollCost(),'reroll');eq(b.sellValue('foo'),a.sellValue('foo'),'sell');
 for(const it of [{t:'charm',id:'foo'},{t:'boost',id:'boost',b:'uc'},{t:'power',b:'exec'},{t:'insp'},{t:'mast'},{t:'charm',id:'foo',b:'rsv',price:4.5}])eq(b.itemCost(it),a.itemCost(it),'price');
}
function reset(c,i){
 c.META={shards:i%2===0?2000:19,ups:{purse:i%3,vigor:i%5,charm:1,_charm:2,_redraw:1},wk:c.wkBlank()};c.META.wk.orig={purse:3,vigor:2};c.META.wk.paid={purse:[3,6,10].slice(0,i%3),vigor:[4,7,600,1320,2040].slice(0,i%5),charm:[8]};c.META.wk.bp=i%3?['lost']:[];c.META.wk.refund=i%5!==0?1:0;c.META.wk.rev=i;
 c.WK_UI={ref:{tok:i,sel:{},busy:i%11===0},msg:''};c.SAVE={hold:i%13===0,acct:true};c.events=[];c.fail=i%17===0;c.saveMeta={held:i%19!==0,seq:3};
}
for(let i=0;i<1000;i++){
 reset(a,i);reset(b,i);
 for(const id of ['purse','vigor','lost','charm','spare']){eq(b.wkPrice(id),a.wkPrice(id),'rank price');eq(b.wkRevealed(id),a.wkRevealed(id),'reveal');}
 const id=['purse','vigor','lost','charm','spare'][i%5];eq(b.buyWork(id),a.buyWork(id),'purchase status');eq(b.META,a.META,'purchase receipts/balance');eq(b.WK_UI,a.WK_UI,'purchase UI');eq(b.events,a.events,'purchase events');
 const sel=[{purse:1},{vigor:1,charm:1},{lost:1},{charm:1},{purse:-1},{bad:1},{}][i%7],tok=i%9===0?i-1:i;
 eq(b.wkRefundPreview(sel),a.wkRefundPreview(sel),'refund preview');
 eq(b.wkRefund(tok,sel),a.wkRefund(tok,sel),'refund status');eq(b.META,a.META,'refund receipts/balance');eq(b.WK_UI,a.WK_UI,'refund UI');eq(b.events,a.events,'refund events');
}
for(const k of ['caps','trigger','cap','rarity','wk_base','wk_milestone','old_price','receipts','cost','sell','refund_gate','afford'])assert(calls['combat_progress_'+k]>0,k+' not exercised');
console.log(JSON.stringify({assertions:checks,capabilityBuilds:5007,capabilityMasks:2048,workshopFixtures:3000,calls},null,2));
