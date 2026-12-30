// Fixed-seed full campaign, adapted from the pinned assist-campaign.cjs normal input traversal.
// Actual game simulation, no forced
// victory or loadout grant. Full Assist uses the existing input actions and
// production step hook. Only the test clock, seed and RAF are controlled.
const { chromium }=require('playwright'), assert=require('node:assert/strict');
const routes={1:{stops:[1,4,9,11,13,17,19,21,24,28,30],rooms:14,vaults:3},4:{stops:[0,3,5,9,13,16,19,21,26,27,30],rooms:20,vaults:10}};
function runFullCampaign(stops){
  const phases=[],vaults=new Set(),cards=[];let ticks=0;
  function action(key){const a=axActs(g.p,false).find(v=>v.k===key);if(a){a.fn();if(AXV.conf)$('axYes').click();}}
  function stepDecision(){
    if(g.ui==='pick'){
      const choices=g.choices,kind=g.pickKind;let i=axRec(choices,kind)?.i??0;
      if(kind==='insp'||kind==='trade'){const n=choices.findIndex(c=>kind==='insp'?c.id==='hotblood':c.decline);if(n>=0)i=n;}
      cards.push(choices[i].id||choices[i].name);choose(i);return;
    }
    if(g.ui)throw Error('Unexpected menu '+g.ui);
    if(g.wgOffer){wgDecline();return;}
    if(g.trans>0||g.p.ln)return;
    if(g.scene==='area'&&g.area==='vault'&&g.ad?.relic)vaults.add(g.roomN);
    if(g.area==='final'){const boss=fbBoss();if(boss&&phases.at(-1)!==boss.phase)phases.push(boss.phase);}
    if(ticks%10)return;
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
  for(;ticks<45*60*60&&g.mode==='play';ticks++){
    stepDecision();__T.step();
    if(ticks%30===0)axDraw(g.t);
    if(ticks%900===899)axGoal2(g.p);
  }
  return {ticks,cards,won:g.roomsWon,lost:g.roomsLost,mode:g.mode,stops:g.route.done,phases,hp:g.p.hp,kills:g.kills,vaults:[...vaults],wins:META.wins,runs:META.runs,checkpoint:!!runLoad(),stats:globalThis.__BBI_BLOOD||null};
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true,args:['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
 try {
  for(const seed of (process.env.SEEDS||'1,4').split(',').map(Number)){
  const route=routes[seed];assert(route,'Only pinned fixture seeds');const reports=[];
  for(const url of process.argv.slice(2,4)){
   const ctx=await browser.newContext({viewport:{width:1100,height:750}});
   const page=await ctx.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await ctx.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.abort());
   await page.addInitScript(({seed})=>{window.cseed=seed;Math.random=()=>{window.cseed=(Math.imul(1664525,window.cseed)+1013904223)>>>0;return window.cseed/4294967296};Date.now=()=>1766500000000;window.requestAnimationFrame=()=>1},{seed});
   await page.goto(url,{waitUntil:'domcontentloaded'});
   await page.getByText('Level 1 · Easy',{exact:true}).waitFor({state:'visible',timeout:15000});
   await page.evaluate(seed=>__T.ev('axPreset("full");axSet("inp",1);cseed='+seed+';reseed('+seed+');RP.s='+seed+';'),seed);
   await page.getByText('Level 1 · Easy',{exact:true}).click({force:true});
   const r=await page.evaluate(s=>__T.ev(s),'('+runFullCampaign.toString()+')('+JSON.stringify(route.stops)+')');
   console.log('FULL',JSON.stringify({seed,...r}));
   assert.equal(r.mode,'win');assert.equal(r.won,route.rooms);assert.equal(r.lost,0);
   assert.deepEqual(r.stops,route.stops);assert.deepEqual(r.phases,[1,2,3,4]);
   assert.equal(r.vaults.length,route.vaults);assert.equal(r.wins,1);assert.equal(r.runs,1);assert.equal(r.checkpoint,false);
   assert.deepEqual(errors,[]);reports.push(r);await ctx.close();
  }
  assert.equal(reports.length,2);const [original,blood]=reports;
  assert.equal(original.stats,null);for(const k of ['choose','finish','reward','credit','fightsFrom'])assert(blood.stats.calls[k]>0,'Native path not exercised: '+k);
  const clean=x=>{const y={...x};delete y.stats;return y};assert.deepEqual(clean(blood),clean(original));
  for(const k of ['combat_shared_pool','combat_hit_pool','combat_enemy_tail','combat_enemy_floor','combat_crit_chance'])assert(blood.stats.calls[k]>0,'Native combat path not exercised: '+k);
  for(const k of ['family_damage','stack','time','due','pulse','shock_amount','low_tide','cap_charge'])assert(blood.stats.calls['combat_status_'+k]>0,'Native status path not exercised: '+k);
  if(seed===4)for(const k of ['chill','foe_step'])assert(blood.stats.calls['combat_status_'+k]>0,'Native chill path not exercised: '+k);
  for(const k of ['cap','caps','trigger','rarity','wk_base','wk_milestone'])assert(blood.stats.calls['combat_progress_'+k]>0,'Native progression path not exercised: '+k);
  for(const k of ['foe_entry','foe_action','position','step_timer','reload','mag_state'])assert(blood.stats.calls['combat_game_'+k]>0,'Native game path not exercised: '+k);
  for(const k of ['speed','dash_tick','dash_gate','lerp','integrate','clamp','swing_hit','swing_gate','combo','swing_duration'])assert(blood.stats.calls['combat_move_'+k]>0,'Native movement path not exercised: '+k);
  assert(blood.stats.calls.combat_net_checkpoint_gate>0,'Native checkpoint gate not exercised');
  console.log('FULL SOLO CAMPAIGN PARITY PASS seed='+seed);
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
