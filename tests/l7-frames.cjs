// Capture the game's own framebuffer. Identical simulation state for each pair.
// Staging the cast and crowd is intentional. Use the live practice builders for the rooms.
const fs=require('fs'),path=require('path'),run=require('./l7-kit.cjs');
const dir=process.env.OUT||'/tmp/l7-frames';fs.mkdirSync(dir,{recursive:true});
const phone=!!process.env.PHONE;
const zones=['crawl','bullet','crucible','swarm','vault','drum','trials','plunge'];
const subjects={guard:0,analyst:1,spider:64,warden:44};
const list=process.argv.length>2?process.argv.slice(2):phone?['mobile']:['combat','crossroads','crowd',...zones,'crawl-boss','swarm-boss','crucible-boss',...Object.keys(subjects),'gates'];
run(async p=>{
 for(const k of list){
 const id=subjects[k],zone=k.split('-')[0],boss=k.endsWith('-boss');
 console.log(k,await p.ev(`(()=>{
 const k='${k}',id=${id??-1},boss=${boss};delete META.look.vc;
 reseed(42);RP.s=g.rs=42;g.rsOn=false;
 if(k==='crossroads'){__T.start();g.stage='cross';enterHub(true);g.ui=null;showScreen(null)}
 else __T.practice('${zones.includes(zone)?zone:'crawl'}',${boss?3:0});
 lookApply(true);g.countT=0;g.camInit=false;
 for(let i=0;i<(boss?110:k==='combat'?192:88);i++)__T.step();
 const pl=g.p;
 if(k==='crossroads'){pl.x=-1.6;pl.z=-3;}
 else if(k==='crowd'||k==='mobile'||k==='gates'||id>=0){
  clearList(g.enemies);pl.x=-.5;pl.z=-.8;
  if(k==='gates'){g.nextDoors=['gold','power','charm'].map(reward=>({kind:'brawl',reward}));openRoomDoors()}
  if(id>=0){pl.x=-1;pl.z=-2;META.look.vc=TOWER.stock8(id);lookApply(true)}
  if(k==='crowd'||k==='mobile'){
   for(const id of ['quick','might','dodge','trail','reach','heart'])for(let n=0;n<4;n++)gainPower(id);
   for(let j=0;j<(k==='mobile'?6:14);j++){
     const a=j*2.4,r=1.6+((j*7)%12)*.21;
     const e=spawnEnemy(['grub','bulwark','charger','spitter','bomber'][j%5],pl.x+Math.sin(a)*r,pl.z+Math.cos(a)*r,0);
     e.face=a+Math.PI;
   }
   addHazard(-2.2,1.1,.86,1.2,10,10,0);addBullet(-1.4,.32,1,2,false);
   for(let a of [-.5,0,.5])fireBolt(pl,a);
   startSwing({aim:true,ax:.36,az:1});for(let i=0;i<4;i++)__T.step();
  }
 }else if(boss){
  const e=g.enemies.find(e=>e.type.match(/keeper|mother|smelter/))||g.enemies[0];
  if(e){pl.x=e.x+1.8;pl.z=e.z+1.8;e.face=.55}
 }else if(k!=='combat'&&k!=='plunge'){
  const q=g.shape?shapeSpot(-W+2.6,-D+2.3,.45):[-W+2.6,-D+2.3];
  pl.x=q[0];pl.z=q[1];
 }
 if(!pl.swingT)pl.face=.53;g.camInit=false;g.bannerT=0;$('banner').classList.remove('show');render();
 return [g.scene,g.area,g.enemies.length,g.enemies[0]?.type,pl.x,pl.z,g.bl];
 })()`));
 for(const st of [0,1]){
 const data=await p.ev(`renderView();document.querySelectorAll('#viewList button')[${st}].click();g.camInit=false;render();renderer.domElement.toDataURL("image/png")`);
 fs.writeFileSync(path.join(dir,k+'-'+st+'.png'),Buffer.from(data.split(',')[1],'base64'));
 if(k==='combat'||phone)await p.screenshot({path:path.join(dir,k+'-hud-'+st+'.png')});
 }
 }
},{viewport:phone?{width:390,height:844}:{width:960,height:600}});
