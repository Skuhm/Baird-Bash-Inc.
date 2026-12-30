// Fixed-seed, disposable Chromium profiles: actual game simulation, no forced
// victory or loadout grant. Full Assist uses the existing input actions and
// production step hook. Only the test clock, seed and RAF are controlled.
const { chromium }=require('playwright'), assert=require('node:assert/strict');
const seed=1;
function runFirstTransition(){
  const cards=[], stops=[1,4,9,11,13,17,19,21,24,28,30];let ticks=0;
  function action(key){const a=axActs(g.p,false).find(v=>v.k===key);if(a){a.fn();if(AXV.conf)$('axYes').click();}}
  function stepDecision(){
    if(g.ui==='pick'){
      const choices=g.choices,kind=g.pickKind;let i=axRec(choices,kind)?.i??0;
      if(kind==='insp'||kind==='trade'){const n=choices.findIndex(c=>kind==='insp'?c.id==='hotblood':c.decline);if(n>=0)i=n;}
      cards.push(choices[i].id||choices[i].name);choose(i);return;
    }
    if(g.ui)throw Error('Unexpected menu '+g.ui);
    if(g.wgOffer){wgDecline();return;}
    if(g.trans>0||g.p.ln||ticks%10)return;
    input.moveX=input.moveY=0;
    const doors=axDoors().filter(q=>!q.d?.locked);
    if(doors.length>1){
      let i=doors.findIndex(q=>q.d?.kind==='stop'&&stops.includes(q.d.stop));
      if(i<0)i=doors.findIndex(q=>['level','bless','charm','mastery'].includes(q.d?.reward));
      if(i<0)i=0;
      if(AXL.go?.k!=='door'||AXL.go.i!==i)action('door'+i);
    }else if(doors.length&&g.scene==='hub'){
      const dx=doors[0].x-g.p.x,dz=doors[0].z-g.p.z,d=Math.hypot(dx,dz);
      if(d){input.moveX=dx/d;input.moveY=dz/d;}
    }else if(doors.length?AXL.go?.k!=='goal':!AXL.go&&g.scene!=='hub'&&!g.roomDone)action('go');
  }
  for(;ticks<20*60*60&&g.mode==='play';ticks++){
    stepDecision();__T.step();
    if(ticks%30===0)axDraw(g.t);
    if(ticks%900===899)axGoal2(g.p);
    if(g.roomsWon>0&&g.route.done.length>0&&g.route.cm.run.cur&&g.route.cm.run.done.length>0&&g.trans<=0)break;
  }
  const ck=runLoad();
  return {ticks,cards,won:g.roomsWon,lost:g.roomsLost,mode:g.mode,stops:g.route.done,cur:g.route.cm.run.cur,checkpoint:ck?{runId:ck.runId,kind:ck.kind,stop:ck.stop, sig:ck.flow.route.cm.map.sig,run:ck.flow.route.cm.run,gold:ck.b.gold,shards:ck.g.runShards}:null,offered:routeNext(),stats:globalThis.__BBI_BLOOD||null};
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
   await page.evaluate(()=>__T.ev('axPreset("full");axSet("inp",1);cseed=1;reseed(1);RP.s=1;'));
   await page.getByText('Level 1 · Easy',{exact:true}).click({force:true});
   const r=await page.evaluate(s=>__T.ev(s),'('+runFirstTransition.toString()+')()');
   console.log('TRANSITION',JSON.stringify(r));
   assert(r.won>0 && r.stops.length>0 && r.cur && r.checkpoint,'real encounter and next stop not reached');
   await page.reload({waitUntil:'domcontentloaded'});
   await page.locator('#resumeRunBtn').waitFor({state:'visible',timeout:10000});
   await page.locator('#resumeRunBtn').click({force:true});
   const resumed=await page.evaluate(()=>__T.ev('({mode:g.mode, runId:g.runId, sig:g.route.cm.map.sig,run:g.route.cm.run,gold:g.gold,shards:g.runShards, offered:routeNext(), stats:globalThis.__BBI_BLOOD||null})'));
   console.log('RESUMED',JSON.stringify(resumed));
   assert.equal(resumed.mode,'play');assert.equal(resumed.runId,r.checkpoint.runId);assert.equal(resumed.sig,r.checkpoint.sig);
   assert.deepEqual(resumed.run,r.checkpoint.run);assert.equal(resumed.gold,r.checkpoint.gold);assert.equal(resumed.shards,r.checkpoint.shards);
   assert.deepEqual(errors,[]);
   reports.push({transition:r,resumed});
   await ctx.close();
  }
  assert.equal(reports.length,2);
  const [original,blood]=reports;
  assert(blood.transition.stats?.calls.gaps>0&&blood.transition.stats.calls.hash>0&&blood.transition.stats.calls.bracket>0&&blood.resumed.stats?.calls.hash>0&&blood.resumed.stats.calls.endHash>0);
  // reach/depths/credit are covered by parity.cjs; this path does not visit the route restructuring or run ending.
  for(const k of ['fightsFrom','choose','finish','reward'])assert(blood.transition.stats.calls[k]>0,'Native gameplay path not exercised: '+k);
  assert.equal(original.transition.stats,null);assert.equal(original.resumed.stats,null);
  const withoutStats=x=>{const y=JSON.parse(JSON.stringify(x));delete y.transition.stats;delete y.resumed.stats;return y;};
  assert.deepEqual(withoutStats(blood),withoutStats(original));
  console.log('BROWSER TRANSITION PARITY PASS');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
