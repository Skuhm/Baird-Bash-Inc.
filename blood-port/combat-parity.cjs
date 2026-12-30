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
 throw Error('unclosed '+name);
}
const mod=new WebAssembly.Module(fs.readFileSync(require('node:path').join(__dirname,'campaign.wasm'))),e=new WebAssembly.Instance(mod,{}).exports;if(e.__wasm_call_ctors)e.__wasm_call_ctors();
const calls={};
function fixture(src,native){
 const ctx=vm.createContext({BBI_BLOOD:{e,calls},Float64Array,TUNE:{baseCrit:.06,multiCap:.65,guardTake:.35,brokenTake:1.25,bossHitCap:.14},versus:false,
  SLOTS:2,CH:{x:{fn:x=>{x.mult*=1.07;return true}},y:{fn:x=>{x.mult+=.12;return false}}},g:{},levels:{},masts:[],insps:[],charms:[],events:[],random:0.5,draws:0,envN:0,
  EN:Object.fromEntries(['keeper','grub','charger','bulwark','bomber','spitter'].map(k=>[k,{kb:.7}])),
  pvpHero:()=>false,axDmg:(enemy,dmg,x)=>dmg*1.07,burst:()=>{},sfx:()=>{},pop:()=>{},sideCY:()=>1,sideHY:()=>1,angDiff:(a,b)=>a-b,offFloor:()=>false,
  emptySlots:()=>1,mysPool:boss=>boss?.13:.07,
  lv:id=>ctx.levels[id]||0,hasMast:id=>ctx.masts.includes(id),hasInsp:id=>ctx.insps.includes(id),hasCharm:id=>ctx.charms.includes(id),
  isBossFoe:e=>!!(e&&(e.boss||e.mini||e.type==='keeper')),inspFams:()=>ctx.insps.slice(),famCount:f=>f.length%4,
  PR:()=>{ctx.draws++;return ctx.random},breakGuard:e=>{e.broken=1;ctx.events.push('guard')},kill:e=>{e.dead=true;ctx.events.push('kill')}});
 const v=orig.slice(orig.indexOf('const V3 ='),orig.indexOf('/* ----- families:',orig.indexOf('const V3 =')));
 const names=['takeMul2','dashCdMul','reachMul','afterDash','swingSrc','critChance','critBonus','multiChance','behind','sharedPool','calcHit','damageEnemy','lastBreath','healAmount','smallHeal','axPersonalDamage'];
 if(native)names.unshift('bloodCombat','bloodShared');
 vm.runInContext(v+'\n'+names.map(n=>extract(src,n)).join('\n'),ctx);
 return ctx;
}
const a=fixture(orig,false),b=fixture(port,true);let count=0;
function eq(x,y,label){if(typeof x==='number'||typeof y==='number')assert(Object.is(x,y),label+': '+x+' != '+y);else assert.deepEqual(JSON.parse(JSON.stringify(x)),JSON.parse(JSON.stringify(y)),label);count++;}
const copy=x=>JSON.parse(JSON.stringify(x));
function init(c,i) {
 c.levels={};for(const [j,k] of ['armor','recover','long','keen','hot','kindling','deep','overheat','searing','riptide','dance','fury','adren','first','glass','still','backstab','exec'].entries())c.levels[k]=(i*(j+1)+j*3)%7;
 c.masts=['iron','quickdraw','arc','slayer','crusher','devotion','opener','reaper','frenzy','deadeye'].filter((_,j)=>(i>>j%6)&1);
 c.insps=['hotblood','flow','kindle','surge','veil','tidal'].filter((_,j)=>(i>>j)&1);
 c.charms=['hightide','deepwater'].filter((_,j)=>(i>>j)&1);
 c.versus=i%4===0;c.draws=0;c.random=(i%101)/100;c.events=[];
 c.g={p:{hp:i%109,maxHp:100,lastDash:i%7*.15,x:1,z:2,grounded:i%2===0,dashT:0,hopT:0},t:1.05,roomCharges:i%9,voltHits:i%16,soak:i%17,adren:i%11,clean:i%15,chain:i%8,frzN:i%15,metaDmg:.07,metaBoss:.11,rushT:i%2,view:i%2?'side':'top',gold:i,charms:['x','y'],lastBreath:i%47,healMul:1+(i%9)*.1};
}
function foe(i){return {type:['keeper','grub','charger','bulwark','bomber','spitter'][i%6],hp:120-i%119,maxHp:120,st:['stun','walk','intro','fuse','wind','rush'][i%6],phase:i%4+1,boss:i%3===0,mini:i%2===0,shield:i%11===0,guard:i%5,markT:i%3,markP:.17,burn:i%4,slowT:i%2,shockT:i%7,frozen:i%5,face:.3,x:2,z:4,spawnT:i%23===0?1:0,off:false,dead:false,broken:i%6===0?1:0,hitCap:i%7===0?.07:0,hpFloor:i%9===0?35:0,kvx:0,kvz:0,stag:0,side:i%3===0,noStag:i%4===0};}
for(let i=0;i<1200;i++){
 init(a,i);init(b,i);const ea=foe(i),eb=copy(ea),src=['slash','side','multi','shot','stomp','other'][i%6],opt={fin:i%2===0,still:i%3===0,cap:i%5===0};
 for(const n of ['takeMul2','dashCdMul','reachMul','critBonus'])eq(b[n](),a[n](),n);
 eq(b.critChance(src,eb),a.critChance(src,ea),'critChance');eq(b.multiChance(eb),a.multiChance(ea),'multi');eq(b.sharedPool(eb),a.sharedPool(ea),'shared');
 const xa=a.calcHit(src,ea,1+i*.17,opt),xb=b.calcHit(src,eb,1+i*.17,opt);eq(xb,xa,'calcHit');eq(b.draws,a.draws,'RNG draws');
 const da=a.damageEnemy(ea,xa.dmg,1.2,-.8,.55,xa),db=b.damageEnemy(eb,xb.dmg,1.2,-.8,.55,xb);eq(db,da,'damage return');eq(eb,ea,'enemy state');eq(b.events,a.events,'event order');
 const dmg=i%120;eq(b.lastBreath(dmg),a.lastBreath(dmg),'last breath');eq(b.g.lastBreath,a.g.lastBreath,'last breath timer');
 const heal=i%7+.3;eq(b.healAmount(heal),a.healAmount(heal),'healAmount');
 const p={hp:i%99,maxHp:100,healCarry:(i%7)*.1},q=copy(p);
 eq(b.smallHeal(q,heal),a.smallHeal(p,heal),'smallHeal');eq(q,p,'healed state');
 const ax={ax:{dr:(i%11)*.1}};eq(b.axPersonalDamage(ax,dmg),a.axPersonalDamage(ax,dmg),'assist reduction');
 const n=(i%8)+.5,take=1+(i%5)*.1,armor=a.takeMul2(),run=1.12,hit=.85,glass=i%2,roll=.85+(i%31)*.01;
 eq(e.bbi_player_damage(n,take,armor,run,hit,glass,roll),Math.max(1,Math.round(n*take*armor*run*hit*(glass?1.25:1)*roll)),'player damage');
 eq(e.bbi_pvp_raw(dmg,armor,glass),Math.max(1,Math.round(dmg*armor*(glass?1.25:1))),'pvp raw');
}
for(const value of [-1.5,-.5000000001,-.5,-.4999999999,-.1,-0,0,.49999999999999994,.5,1.5,1e14])eq(e.bbi_heal_amount(value,1),Math.round(value),'JS tie/signed zero');
for(const k of ['take_mul','crit_chance','multi_chance','shared_pool','hit_pool','enemy_tail','enemy_floor','last_breath','heal_scaled','personal_damage'])assert(calls['combat_'+k]>0,k+' not invoked');
console.log(JSON.stringify({assertions:count,fixtureCases:1200,combatCalls:calls},null,2));
