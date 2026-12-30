// Focused actual browser Workshop test. Synthetic disposable local profile only;
// actual production award, purchase and refund functions with persisted readback.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,args:['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
 try{
 const results=[];
 for(const url of process.argv.slice(2,4)){
  const ctx=await browser.newContext({viewport:{width:1100,height:750}}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await ctx.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.abort());
  await page.addInitScript(()=>{window.requestAnimationFrame=()=>1;localStorage.setItem('bbi_route','classic');Date.now=()=>1766500000000;});
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__T);
  const r=await page.evaluate(()=>__T.ev(`(()=>{
    Object.assign(META,{shards:0,total:0,runs:0,wins:0,best:0,ups:{}});META.wk=wkBlank();WK_DONE.clear();WK_UI.ref=null;WK_UI.msg='';saveMeta();
    newRun(1);g.stage='floor';
    g.roomN++;wkEvent('room',{c:1});
    const first=META.shards;
    const purchase=buyWork('purse'),afterPurchase=META.shards;
    for(const [d,z] of ['crawl','vault','swarm'].entries()){g.roomN++;wkEvent('boss',{z,d});g.areasDone.push(z);}
    const unlocked=META.wk.refund,marks=META.wk.marks.slice(),before=META.shards;
    WK_UI.ref={tok:META.wk.rev,sel:{purse:1},busy:false,err:''};const preview=wkRefundPreview({purse:1});
    const stale=wkRefund(META.wk.rev-1,{purse:1}),status=wkRefund(META.wk.rev,{purse:1});
    const after=META.shards,stored=JSON.parse(localStorage.getItem(SAVE_KEY));
    return {first,purchase,afterPurchase,unlocked,marks,before,preview,stale,status,after,held:stored.shards,rank:mlv('purse'),receipt:stored.wk.paid.purse||[],stats:globalThis.__BBI_BLOOD||null};
  })()`));
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__T);
  const reloaded=await page.evaluate(()=>__T.ev("({balance:META.shards,purse:mlv('purse'),refund:META.wk.refund,marks:META.wk.marks})"));
  console.log('PROGRESSION',JSON.stringify({r,reloaded}));
  assert.deepEqual(errors,[]);assert.equal(r.first,21);assert.equal(r.purchase,true);assert.equal(r.afterPurchase,1);
  assert.equal(r.unlocked,1);assert.equal(r.before,106);assert.equal(r.preview.back,20);assert.equal(r.stale,'stale');assert.equal(r.status,'ok');assert.equal(r.after,126);assert.equal(r.held,126);assert.equal(r.rank,0);assert.deepEqual(r.receipt,[]);assert.deepEqual(reloaded,{balance:126,purse:0,refund:1,marks:['crawl','vault','swarm']});
  results.push({r,reloaded});await ctx.close();
 }
 const [a,b]=results;assert.equal(a.r.stats,null);
 for(const k of ['wk_base','wk_milestone','afford','refund_gate','receipts'])assert(b.r.stats.calls['combat_progress_'+k]>0,'Native Workshop path not exercised '+k);
 delete a.r.stats;delete b.r.stats;assert.deepEqual(a,b);
 console.log('BROWSER WORKSHOP PROGRESSION PARITY PASS');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
