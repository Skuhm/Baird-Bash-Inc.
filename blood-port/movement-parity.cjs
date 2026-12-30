// Compare actual original and patched production movement functions; callbacks
// are recorded in these deterministic fixtures and run normally in browser tests.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const [base,hybrid]=process.argv.slice(2),orig=fs.readFileSync(base,'utf8'),port=fs.readFileSync(hybrid,'utf8');
const e=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(__dirname+'/campaign.wasm')),{}).exports;if(e.__wasm_call_ctors)e.__wasm_call_ctors();
const calls={};let mutate=false;
function span(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i,a);return s.slice(i,j)}
function fixture(s){
 const ctx=vm.createContext({g:{},TUNE:{pR:.45,dashCd:1.2,dashTime:.21,dashIframes:.25,dashSpeed:9,pSpeed:4,swing:[.25,.3,.4],hitAt:.09,comboWindow:.33,airSpeed:4,airDash:8,grav:22,maxFall:11,jumpV:8,diveSpeed:10,sideBase:7,base:[3,4,6],kb:[1,2,3],shove:5},STEP_UP:.4,W:8,D:6,SW:7,GATE_X:[-4,0,4],GATE_HW:1.5,gates:[{open:true},{open:false},{open:true}],lvls:{},mast:false,coffee:false,calm:false,events:[],versus:false,RunServices:{BREAK:{coffee:1.15}},
 bloodCombat:(n,...args)=>{calls[n]=(calls[n]||0)+1;return mutate&&n==='move_dash_tick'?0:e['bbi_'+n](...args)},
 clamp:(v,a,b)=>v<a?a:v>b?b:v,lv:id=>ctx.lvls[id]||0,hasMast:id=>id==='fleet'&&ctx.mast,bigCalm:()=>ctx.calm,coffeeNow:()=>ctx.coffee,
 dashCdMul:()=>.8,rr:()=>.5,rnd:(a,b)=>(a+b)/2,turn:(a,b,m)=>a+Math.max(-m,Math.min(m,Math.atan2(Math.sin(b-a),Math.cos(b-a)))),
 burst:(...x)=>ctx.events.push(['burst',...x]),sfx:x=>ctx.events.push(x),dashBegin:()=>ctx.events.push('dashBegin'),dashEnd:()=>ctx.events.push('dashEnd'),leapStomp:()=>ctx.events.push('stomp'),swingHit:()=>ctx.events.push('swingHit'),sideSlash:()=>ctx.events.push('sideSlash'),
 autoAim:c=>{ctx.events.push('autoAim');if(c.aim)ctx.g.p.face=Math.atan2(c.ax,c.az)},
 addFire:(...x)=>ctx.events.push(['fire',...x]),synDash:()=>false,pvpFoes:()=>[],canStomp:()=>false,
 bodiesOut:()=>ctx.events.push('bodiesOut'),curArea:()=>({diveDash:ctx.g.diveDash}),land:L=>{const p=ctx.g.p;p.y=L.y;p.vy=0;p.grounded=true;p.ledge=L;p.dropT=0;p.dropL=null;ctx.events.push('land')},shoot:()=>{const p=ctx.g.p;p.ammo--;p.shotCd=.25;ctx.events.push('shoot')},
 });
 vm.runInContext(span(s,'function speedMul(', 'function dashCdMul(')+'\n'+span(s,'function standOn(o, lim) {','function playerHeight(p, dt)')+'\n'+span(s,'function solidOut(o, r, q) {','function autoAim(c)')+'\n'+span(s,'function updateSidePlayer(dt, c) {','function sideCY(e)'),ctx);
 return ctx;
}
const a=fixture(orig),b=fixture(port);let checks=0;
const cp=x=>JSON.parse(JSON.stringify(x)),eq=(x,y,l)=>{if(typeof x==='number'&&typeof y==='number')assert(Object.is(x,y),l+': '+x+' != '+y);else assert.equal(JSON.stringify(x),JSON.stringify(y),l);checks++};
let seed=352971;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296},pick=x=>x[Math.floor(rand()*x.length)];
for(let i=0;i<4000;i++){
 const dt=pick([1/60,.01,.05,.1]),p={x:rand()*15-7.5,z:rand()*12-6,y:rand()*4-2,face:rand()*6,dir:pick([-1,1]),vx:rand()*8-4,vz:rand()*8-4,vy:rand()*15-10,kvx:rand()*4-2,kvz:rand()*4-2,iframe:pick([0,.01,.1]),dashI:pick([0,.01,.1]),dashT:pick([0,0,.01,.1]),dashCd:pick([0,.01,.1,.5]),dashCharges:i%3,dashMax:2,dashId:0,dashDx:.6,dashDz:.8,swingT:pick([0,0,.01,.15]),swingDur:.25,hitDone:rand()<.5,combo:i%3,comboT:pick([0,.01,.2]),buffer:rand()<.5,tvStun:pick([0,0,.01]),crOil:pick([0,0,.1]),flameT:pick([0,.01]),ammo:pick([0,1,5]),shotCd:pick([0,.01,.3]),grounded:rand()<.5,downPrev:rand()<.5,dive:rand()<.5,dropT:pick([0,.1])};
 const c={mx:rand()*2-1,mz:rand()*2-1,mag:pick([0,.1,.4,1]),dash:rand()<.25,aim:rand()<.25,ax:.4,az:.6,atkEdge:rand()<.2,atkHeld:rand()<.3,shoot:rand()<.25,shootHeld:rand()<.2};
 const ledges=[{x0:-5,x1:0,y:-.5,floor:false,solid:false},{x0:0,x1:5,y:.5,floor:false,solid:false},{x0:-7,x1:7,y:-2,floor:true,solid:true}];
 p.ledge=p.grounded?ledges[0]:null;p.dropL=null;
 const g={p,scene:pick(['hub','area','room']),mwFinal:i%11===0,enemies:[],t:20+i,ledges,view:i%2?'side':'top',pvp:i%7===0,diveDash:i%3===0};
 p.slowT=i%3===0?.5:0;p.slow=.4;
 const levels={dodge:i%2,swift:i%5,quick:i%4,trail:i%3===0?1:0};
 for (const ctx of [a,b]){ctx.g=cp(g);if(p.grounded)ctx.g.p.ledge=ctx.g.ledges[0];ctx.mast=i%3===0;ctx.coffee=i%4===0;ctx.calm=i%5===0;ctx.lvls=cp(levels);ctx.events=[];}
 eq(b.speedMul(),a.speedMul(),'speed '+i);
 const fn=i%2?'updateSidePlayer':'updatePlayer';a[fn](dt,cp(c));b[fn](dt,cp(c));eq(b.g.p,a.g.p,fn+' state '+i);eq(b.events,a.events,fn+' effects '+i);
 // Keep a sequence over the resulting state to expose timers and edge changes.
 const c2={...c,dash:false,atkEdge:false,shoot:false};
 a[fn](dt,cp(c2));b[fn](dt,cp(c2));eq(b.g.p,a.g.p,fn+' continuation '+i);eq(b.events,a.events,fn+' continued effects '+i);
}
for(let i=0;i<4000;i++){
 const obj={x:rand()*18-9,z:rand()*14-7},q={x:rand()*12-6,z:rand()*10-5,w:pick([.3,1,3]),d:pick([.3,1,3])};
 if(i%2===0)q.r=.65;if(i%4===0){obj.x=q.x;obj.z=q.z}
 const x=cp(obj),y=cp(obj);a.solidOut(x,.45,q);b.solidOut(y,.45,q);eq(y,x,'solid collision '+i);
 const o={x:rand()*4-2,z:rand()*4-2,gy:pick([0,.2,.4,.8]),gyR:rand()*1.2,gyV:rand()*2,wasAir:rand()<.5};
 const props=[{stand:true,dead:false,x:-1,z:-1,w:1,d:1,h:.4},{stand:true,dead:false,x:0,z:0,w:1,d:1,h:.8},{stand:true,dead:i%2===0,x:1,z:1,w:1,d:1,h:.2}];
 const p1=cp(o),p2=cp(o);a.g={p:p1,props:cp(props)};b.g={p:p2,props:cp(props)};a.events=[];b.events=[];
 const air=i%2===0;eq(b.heightTick(p2,1/60,air),a.heightTick(p1,1/60,air),'height ledge '+i);eq(p2,p1,'height state '+i);eq(b.events,a.events,'height effects '+i);
}
a.g={p:{iframe:.4,dashI:.5,dashCharges:0,dashCd:.01}};b.g=cp(a.g);a.lvls=b.lvls={dodge:1};mutate=true;let rejected=false;
try{a.tickDash(.0167);b.tickDash(.0167);eq(b.g.p,a.g.p,'bad dash gate')}catch{rejected=true}assert(rejected);mutate=false;
for(const [v,l,h] of [[-0,0,1],[0,-0,1],[5,8,3],[NaN,0,1]])eq(e.bbi_move_clamp(v,l,h),v<l?l:v>h?h:v,'JS clamp edge');
for(const k of ['move_lerp','move_factor','move_integrate','move_clamp','move_speed','move_dash_tick','move_dash_gate','move_swing_hit','move_swing_gate','move_combo','move_swing_duration','move_gravity','move_ledge_still','move_ledge_land','move_height','move_height_fall','move_overlap','move_wall_side'])assert(calls[k]>0,k);
console.log(JSON.stringify({status:'PASS',checks,fixtures:{topAndSide:4000,collisionAndHeight:4000},negativeControl:'wrong dash cooldown gate rejected',calls},null,2));
