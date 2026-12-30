// Fixed-seed, disposable Chromium profiles: actual game simulation, no forced
// victory or loadout grant. Full Assist uses the existing input actions and
// production step hook. Only the test clock, seed and RAF are controlled.
const { chromium }=require('playwright'), assert=require('node:assert/strict');
const seed=1;
function runDefeat(){
 const cards=[],rooms=[];let ticks=0,entered=0;
 for(;ticks<60*60*10&&g.mode==='play';ticks++){
  input.moveX=input.moveY=0;
  if(g.ui==='pick'){const i=Math.max(0,g.choices.findIndex(x=>x.id==='feet'));cards.push(g.choices[i].id);choose(i);}
  else if(g.ui&&g.ui!=='wager')throw Error('Unexpected '+g.ui);
  if(g.wgOffer||g.ui==='wager')wgDecline();
  if(g.scene==='hub'||g.roomDone||g.exitOpen){
   const doors=axDoors().filter(q=>!q.d?.locked);
   if(doors.length){const door=doors.find(q=>q.d?.stop===1)||doors[0],dx=door.x-g.p.x,dz=door.z-g.p.z,d=Math.hypot(dx,dz);if(d){input.moveX=dx/d;input.moveY=dz/d;}}
  }else if(g.scene==='room'||g.scene==='area'||g.scene==='boss'){entered++;if(!rooms.includes(g.roomN))rooms.push(g.roomN);}
  __T.step();
 }
 return {ticks,entered,rooms,cards,mode:g.mode,room:g.roomN,scene:g.scene,hp:g.p.hp,won:g.roomsWon,lost:g.roomsLost,kills:g.kills,hits:g.hitsTaken,runs:META.runs,wins:META.wins,shards:META.shards,checkpoint:!!runLoad(),stats:globalThis.__BBI_BLOOD||null,result:$('rTitle').textContent};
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
   const r=await page.evaluate(s=>__T.ev(s),'('+runDefeat.toString()+')()');
   console.log('DEFEAT',JSON.stringify(r));assert(r.entered>0,'no actual fight');assert.equal(r.mode,'lose');assert.equal(r.checkpoint,false);assert.equal(r.wins,0);assert.equal(r.runs,1);assert(r.hits>0);assert.equal(r.result,'Knocked out');assert.deepEqual(errors,[]);
   await page.reload({waitUntil:'domcontentloaded'});
   await page.getByText('Level 1 · Easy',{exact:true}).waitFor({state:'visible'});
   const persisted=await page.evaluate(()=>__T.ev('({runs:META.runs,wins:META.wins,shards:META.shards,checkpoint:!!runLoad()})'));
   console.log('PERSISTED',JSON.stringify(persisted));
   assert.deepEqual(persisted,{runs:r.runs,wins:r.wins,shards:r.shards,checkpoint:false});
   reports.push({r,persisted});await ctx.close();
  }
  const [original,blood]=reports;
  assert(blood.r.stats.calls.combat_player_damage>0);assert(blood.r.stats.calls.credit>0);assert(blood.r.stats.calls.combat_game_foe_entry>0);
  const clean=x=>{const y=JSON.parse(JSON.stringify(x));delete y.r.stats;return y};assert.deepEqual(clean(blood),clean(original));
  console.log('BROWSER STANDARD DEFEAT PARITY PASS');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
