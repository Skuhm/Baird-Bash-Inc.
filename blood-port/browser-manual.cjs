// Fixed-seed, disposable Chromium profiles: actual game simulation, no forced
// victory or loadout grant. Full Assist uses the existing input actions and
// production step hook. Only the test clock, seed and RAF are controlled.
const { chromium }=require('playwright'), assert=require('node:assert/strict');
const seed=1;
function runManual(){
 const cards=[],samples=[];let ticks=0,entered=0,attacks=0,shots=0,dashes=0;
 for(;ticks<60*60*5&&g.mode==='play'&&g.roomsWon<1;ticks++){
  input.moveX=input.moveY=0;input.attack=input.dash=input.shoot=false;
  if(g.ui==='pick'){let i=Math.max(0,g.choices.findIndex(x=>x.id==='feet'));cards.push(g.choices[i].id);choose(i);}
  else if(g.ui&&g.ui!=='wager')throw Error('Unexpected '+g.ui);
  if(g.wgOffer||g.ui==='wager')wgDecline();
  if(g.scene==='hub'||g.roomDone||g.exitOpen){
   const doors=axDoors().filter(q=>!q.d?.locked);
   if(doors.length){const door=doors.find(q=>q.d?.stop===2)||doors[0],dx=door.x-g.p.x,dz=door.z-g.p.z,d=Math.hypot(dx,dz);if(d){input.moveX=dx/d;input.moveY=dz/d;}}
  }else if(g.scene==='room'||g.scene==='area'||g.scene==='boss'){
   entered++;
   const e=g.enemies.filter(e=>!e.dead&&!e.off&&!(e.spawnT>0)).sort((a,b)=>Math.hypot(a.x-g.p.x,a.z-g.p.z)-Math.hypot(b.x-g.p.x,b.z-g.p.z))[0];
   const goal=axGoal2(g.p);
   // Choose movement and actual buttons; no assist activation, state grants,
   // forced hits, kills, victory or position edits. Deterministic scripted player.
   let dx=0,dz=0;
   if(goal&&Number.isFinite(goal.x)&&Number.isFinite(goal.z)&&(!e||g.area==='vault')){dx=goal.x-g.p.x;dz=goal.z-g.p.z;}
   else if(e){dx=e.x-g.p.x;dz=e.z-g.p.z;}
   const dist=Math.hypot(dx,dz);
   if(dist>1.1){input.moveX=dx/dist;input.moveY=dz/dist;}
   if(e&&Math.hypot(e.x-g.p.x,e.z-g.p.z)<2.5&&ticks%12<3){input.attack=true;attacks++;}
   if(e&&Math.hypot(e.x-g.p.x,e.z-g.p.z)>=2.5&&ticks%30<4){input.shoot=true;shots++;}
   if(dist>2&&ticks%67===0){input.dash=true;dashes++;}
  }
  __T.step();
  if(ticks%120===0)samples.push([ticks,g.scene,g.area,g.p.x,g.p.z,g.p.hp,g.roomsWon,g.kills,g.p.dashCharges,g.p.ammo]);
 }
 input.moveX=input.moveY=0;input.attack=input.dash=input.shoot=false;
 return {ticks,entered,cards,mode:g.mode,room:g.roomN,scene:g.scene,area:g.area,hp:g.p.hp,won:g.roomsWon,lost:g.roomsLost,kills:g.kills,hits:g.hitsTaken,attacks,shots,dashes,samples,stats:globalThis.__BBI_BLOOD||null};
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true,args:['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
 try {
  const reports=[];
  for(const url of process.argv.slice(2,4)){
   const ctx=await browser.newContext({viewport:{width:1100,height:750}});
   const page=await ctx.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await ctx.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.abort());
   await page.addInitScript(({seed})=>{window.cseed=seed;Math.random=()=>{window.cseed=(Math.imul(1664525,window.cseed)+1013904223)>>>0;return window.cseed/4294967296};Date.now=()=>1766500000000;window.requestAnimationFrame=()=>1},{seed});
   await page.goto(url,{waitUntil:'domcontentloaded'});
   await page.getByText('Level 1 · Easy',{exact:true}).waitFor({state:'visible',timeout:15000});
   await page.evaluate(()=>__T.ev('axPreset("standard");axSet("inp",0);cseed=1;reseed(1);RP.s=1;'));
   await page.getByText('Level 1 · Easy',{exact:true}).click({force:true});
   const r=await page.evaluate(s=>__T.ev(s),'('+runManual.toString()+')()');
   console.log('MANUAL',JSON.stringify(r));assert(r.entered>0&&r.attacks>0&&r.dashes>0);assert(r.won>=1,'Standard scripted player did not win first room');assert.deepEqual(errors,[]);
   reports.push(r);await ctx.close();
  }
  const [original,blood]=reports;
  for(const k of ['dash_tick','dash_gate','lerp','integrate','swing_gate','swing_hit','combo','swing_duration'])assert(blood.stats.calls['combat_move_'+k]>0,k);
  const clean=x=>{const y=JSON.parse(JSON.stringify(x));delete y.stats;return y};assert.deepEqual(clean(blood),clean(original));
  console.log('BROWSER STANDARD ONE ROOM WIN PARITY PASS');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
