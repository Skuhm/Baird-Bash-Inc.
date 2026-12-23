// Real Three.js and Chromium. Freeze requestAnimationFrame and advance the live
// methods manually, with no network or account writes outside ephemeral profiles.
const assert=require('node:assert/strict');
const run=require('./l7-kit.cjs');
const zones=['crawl','bullet','drum','crucible','plunge','swarm','trials','vault'];
run(async(p,open)=>{
const ev=p.ev;
assert.equal(await ev('VIEW.style'),1);
console.log('Default Tower');
await ev("for(const k of Object.keys(ZLOOK))if(!towerColors[k]||!TOWER.scenery[roomFinish(k)])throw Error('missing finish '+k)");
await ev("renderView();document.querySelector('#viewList button').click()");
await p.reload();
assert.equal(await ev('VIEW.style'),0);
await ev("renderView();document.querySelectorAll('#viewList button')[1].click();openMaker()");
assert.equal(await ev('CRT.cur().shift8.id'),0);
await ev("document.querySelector('#vc-next').click();closeMaker(true);");
assert.equal(await ev('META.look.vc.shift8.id'),1);
console.log('Local persistence and creator OK');
if(!process.env.ROOMS){
const result=await ev(`(()=>{
const t=TOWER, sc=new THREE.Scene(),cam=new THREE.OrthographicCamera(-25,25,25,-25,.1,600);
cam.position.set(80,80,80);cam.lookAt(0,8,0);
const rt=new THREE.WebGLRenderTarget(96,96),px=new Uint8Array(96*96*4);
sc.add(new THREE.AmbientLight(0xffffff,1)); renderer.setRenderTarget(rt);
let poses=0,props=0,axes=0;
const check=(o,tag)=>{
 o.updateMatrixWorld(true);
 const box=new THREE.Box3().setFromObject(o);
 if(box.isEmpty()||!Number.isFinite(box.min.x+box.min.y+box.min.z+box.max.x+box.max.y+box.max.z))throw Error(tag);
 renderer.render(sc,cam);
 renderer.readRenderTargetPixels(rt,0,0,96,96,px);
 let diff=0;for(let i=0;i<px.length;i+=4)if(px[i]!==px[0]||px[i+1]!==px[1]||px[i+2]!==px[2])diff++;
 if(!diff)throw Error('blank '+tag);
};
const bodies=Object.entries(t.PLANS).flatMap(([plan,P])=>Object.keys(P.kinds).map(kind=>({plan,kind})));
for(const [i,s] of [...t.PRESETS.map((_,i)=>t.stock8(i)),...bodies].entries()){
 const b=t.makeBody(s); sc.add(b.root);b.shadow.visible=false;
 for(const clip of ['idle','walk','attack','hurt','death']){
 t.animateBody(b,clip,clip==='death'?.16:.26);check(b.root,i+clip);poses++;
 }
 sc.remove(b.root);t.disposeBody(b)
}
for(const k of Object.keys(t.recipes)){
 const signatures=[];
 for(let j=0;j<3;j++){
 const values=new Set();
 for(let v=0;v<3;v++){
 const pin=[1,1,1];pin[j]=v;
 const a=t.blocks(k,42,{},pin);
 if(!a.length||a.flat().some(n=>!Number.isFinite(n)))throw Error('invalid '+k);
 const mesh=new THREE.Mesh(VC.geom(a),towerMat);mesh.scale.setScalar(9);sc.add(mesh);
 check(mesh,k);sc.remove(mesh);mesh.geometry.dispose();values.add(JSON.stringify(a));props++;
 }
 if(values.size<2)throw Error('inert '+k+j);
 axes++;
 }
 if(JSON.stringify(t.blocks(k,319))!==JSON.stringify(t.blocks(k,319)))throw Error('seed '+k);
}
renderer.setRenderTarget(null);rt.dispose();
return {poses,props,axes,cast:t.PRESETS.length,bodies:bodies.length}
})()`);
console.log(result);assert.equal(result.poses,850);assert.equal(result.axes,201);
}
const q=await open(0);
const sample=(zone,r,seed)=>`(()=>{
reseed(${seed});RP.s=${seed};g.rs=${seed};g.rsOn=false;
__T.practice('${zone}',${r});
lookApply(true);g.countT=0;g.camInit=false;
for(let i=0;i<125;i++){input.moveX=i<22?.5:0;input.moveY=i<22?-.7:0;input.dash=i===5;input.attack=i%33===18;input.shoot=i===80;__T.step();if(i===15||i===124)render();}
const data=[g.scene,g.area,g.areaRoom,g.time,g.roomT,g.p.x,g.p.z,g.p.hp,g.p.dashCharges,g.score,g.kills,g.gold,g.hitsTaken,g.shape?.ck,RW.s,RP.s,g.rs,g.rf,g.teles.length,g.bullets.length,g.hazards.length,g.enemies.map(e=>[e.type,e.hp,e.r,e.x,e.z,e.st,e.t,!!hazFly(e)]),g.props.map(o=>[o.kind,o.hp,o.x,o.z,o.r,o.w,o.d,o.h,o.dead]),g.ad?.L?.map?.(o=>[o.x,o.z,o.y,o.w,o.d])];
if(VIEW.style&&g.enemies.some(e=>e.mesh&&!e.dead&&!(g.ad?.shaft&&Math.abs(e.sy-(g.me||g.p)?.sy)>20)&&TOWER.roles[e.type]!==undefined&&!e.mesh._towerEnemy))throw Error('unskinned '+g.area);
return {data,geo:renderer.info.memory.geometries}
})()`;
for(const page of [p,q])await page.ev("delete META.look.vc;lookApply(true);");
let count=0,memory=[];
for(const seed of [42,319])for(const z of zones)for(let r=0;r<5;r++){
 const [a,b]=await Promise.all([p.ev(sample(z,r,seed)),q.ev(sample(z,r,seed))]);
 const unequal=a.data.map((v,i)=>JSON.stringify(v)!==JSON.stringify(b.data[i])?i:-1).filter(i=>i>=0);
 if(unequal.length)throw Error([seed,z,r,unequal,JSON.stringify(a.data[unequal[0]])?.slice(0,180),JSON.stringify(b.data[unequal[0]])?.slice(0,180)].join(' '));
 count++;memory.push([a.geo,b.geo]);
 if(count%5===0)console.log(seed,z,count,a.geo,b.geo);
}
console.log('Paired room checks',count);
await q.close();
const roles=await ev(`(()=>{
__T.practice('crawl',0); clearList(g.enemies);const roles=[];
for(const k in TOWER.roles){
 const v=vbuild(k),e={type:k,vis:v,mesh:v.g,x:0,z:0,id:3,r:EN[k]?.r||.5,flash:0,st:'walk'};
 scene.add(v.g);const fly=!!hazFly(e);
 for(const st of ['walk','wind','hurt']){e.st=st;e.flash=st==='hurt'?1:0;e.tt=.6;e.t=.3;
 if(!towerFoe(e,1+roles.length*.3+e.flash)||!e.mesh._towerEnemy)throw Error('role '+k);
 renderer.render(scene,camera);}
 if(fly!==!!hazFly(e))throw Error('flight '+k);rm(e.mesh);roles.push(k);
}
for(const key in TOWER.scenery)if(TOWER.scenery[key].some(k=>!TOWER.recipes[k]))throw Error(key);
return roles.length
})()`);console.log('role bindings',roles);assert.equal(roles,70);
console.log('PASS');
},{viewport:{width:568,height:348}});
