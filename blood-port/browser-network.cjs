// Local-only Chromium match lab, adapted from pinned tests/lab-kit.cjs and assist-rollback.cjs.
// No PeerJS transport, live account, external network, or actual device acceptance.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const LAB = `window.__L = (() => {
  const RS = window.__RS, T = RS.T, MW = T.mw, RB = window.__RB;
  const L = { t: 1000, q: [[], [], [], []], ctl: [] };
  /* Audit 3 A3-14: the match bar is drawn on the lab's clock. The lab plays frames at L.t, but a forced draw (RS.T.hud, or a press on the
     bar) stamps the real page clock (performance.now), which runs ahead of L.t by however long the setup took; every frame after it then
     looked too soon to draw, and the bar kept old text. A draw stamped ahead of the lab's clock counts as drawn now on it */
  L.hudClock = () => { if (MW && MW.hudAt > L.t) MW.hudAt = L.t; };
  L.step = (n) => {
    for (let i = 0; i < (n || 1); i++) {
      for (let p = 1; p < RS.n; p++) while (RS.known[p] < RS.known[0] + 1) T.feed(p, L.ctl[p] || null, L.q[p].splice(0, 4));
      L.hudClock();
      T.frame(L.t += 1000 / 60);
      if (RS.err) throw Error('game error: ' + RS.err);
    }
  };
  L.cmd = (p, c) => { if (p === RS.me) RS.cq.push(c); else L.q[p].push(c); };
  L.until = (fn, max) => { for (let i = 0; i < (max || 600); i++) { if (fn()) return true; L.step(1); } return !!fn(); };
  /* run code inside run w at the next step every copy of that run plays (the same on every replay) */
  L.at = (w, fn) => {
    const f = RS.f + 2, A = (RB.atF = RB.atF || {}), prev = A[f];
    A[f] = () => { if (prev) prev(); if ((g.mwW | 0) === w) fn(); };   /* ordinary co-op has one run, number 0 */
    return f;
  };
  /* step until every run has played step f for good */
  L.f2 = () => RS.f + 2;
  L.reach = (f) => L.until(() => (!RS.mw || MW.ok > f + 1) && RS.f > f + 1, 400);
  L.read = (w, fn) => T.peek(w, fn);
  /* a hero's seat: in a match it is written on the hero; in ordinary co-op it is their place in RS.pls */
  L.seat = (q) => RS.mw ? q.seat : RS.pls.indexOf(q);
  L.hero = (s) => RS.mw ? g.ps.find(q => q.seat === s) || null : RS.pls[s] || null;
  L.worldOf = (s) => T.mwWho()[s].w;
  /* settle: the runs this page only follows have played up to now */
  L.settle = () => L.until(() => !RS.mw || MW.ok >= RS.f - 8, 200);
  /* every hero still on an opening pick or a reward takes the first card; anyone in a shop walks out */
  L.clearUi = () => {
    for (let k = 0; k < 60; k++) {
      let any = false;
      for (const W of (RS.mw ? MW.ws : [{ i: 0 }])) {
        if (W.fin) continue;
        const todo = L.read(W.i, () => {
          const out = [];
          for (const q of g.ps) {
            const s = L.seat(q);
            if (!(s >= 0) || q.mwOut || q.dead) continue;
            if (q === g.p) { if (g.ui === 'pick' && g.choices) out.push([s, ['k', 0, g.pickSer | 0]]); else if (g.ui === 'shop') out.push([s, ['x', 0, 0]]); }
            else if (q.nx && q.nx.gpick) out.push([s, ['k', 0, q.nx.gpick.n | 0]]);
            else if (q.nx && q.nx.shop && !q.nx.left) out.push([s, ['x', 0, 0]]);
          }
          return out;
        });
        for (const [s, c] of todo) { any = true; L.cmd(s, c); }
      }
      if (!any) return true;
      L.step(12); L.settle();
    }
    return false;
  };
  /* who sits where: [seat, hp, bag, ticket, mark, ignored by monsters] for every hero standing in run w */
  L.heroes = (w) => L.read(w, () => g.ps.filter(q => q.seat >= 0 && !q.dead && !q.mwOut).map(q => [q.seat, Math.round(q.hp), (q.mwBag || []).join(''), q.mwT, q.mwG, !!q.mpIg]));
  L.hud = () => (document.getElementById('mwHud') || { textContent: '' }).textContent;
  L.btns = () => { const r = T.hud(); L.hudClock(); return r || [...document.querySelectorAll('#mwHud button, #mwShop button')].map(b => [b.getAttribute('data-c') || '', b.disabled, b.textContent]); };
  return L;
})(); 'ok'`;
const SHELTER="(() => {\n      reseed(1022); RP.s=1022; __T.practice('vault',0);\n      const vault=floorCarve, p=g.p;\n      // A clear point in this Vault, obstructed by the next room's floor.\n      p.x=-15.650000000000002; p.z=13.7;\n      axLan(p,'shel');\n      const saved=__RB.save();\n      function play() {\n        const spot=axSpot(p.x,p.z,false), back=axBack(p,'shel');\n        const anchor=[p.tvSX,p.tvSZ];\n        startCrawl(4);\n        return {spot,back,anchor,after:[p.tvSX,p.tvSZ],pos:[p.x,p.z],hash:__RB.hash()};\n      }\n      const initial=play(), changed=floorCarve!==vault;\n      __RB.load(saved);\n      const restored=g.shape===vault && floorCarve===vault;\n      return {changed,restored,initial,replay:play()};\n    })()";
function matchRun(mode,n){
 const RS=window.__RS,T=RS.T,MW=T.mw,RB=window.__RB,L=window.__L;
 L.step(20);if(!L.clearUi())throw Error('opening picks not cleared '+mode);
 let reports=[];
 const state=()=>({f:RS.f,conf:T.conf(),rolls:RS.rolls,reFrames:RS.reFrames,known:RS.known.slice(0,n),mode:g.mode,scene:g.scene,area:g.area||null,hp:g.p?.hp,world:RS.wid,heroes:g.ps.map(q=>[q.seat,q.x,q.z,q.hp,q.dashCharges,q.ammo]),hash:RB.hash(),hashes:[...RS.finH].slice(-8),desync:RS.desync,err:RS.err||null});
 reports.push(state());
 for(let t=0;t<4;t++){
  input.moveX=t%2?.3:-.2;input.moveY=-.25;input.attack=t%2===1;
  for(let p=1;p<n;p++)L.ctl[p]={mx:p%2?.35:-.35,mz:t%2?.25:-.25,atkHeld:t%2===1,dash:t===2,aim:true,ax:.7,az:-.3};
  L.step(25);L.settle();reports.push(state());
 }
 input.moveX=input.moveY=0;input.attack=false;
 let late=null;
 if(mode==='coop'){
  const at=RS.known[1],before=RS.rolls;let steps=0;
  while(RS.f<=at+3&&steps++<100){L.hudClock();T.frame(L.t+=1000/60);if(RS.err)throw Error(RS.err);}
  const predicted=RS.used[1].get(at);
  if(!(RS.f>at&&predicted!==undefined))throw Error('prediction not played');
  const r=T.feed(1,{mx:-.9,mz:.8,dash:true,atkEdge:true});
  if(!r||!(RS.rbTo<=at))throw Error('late input did not request replay '+JSON.stringify([at,RS.f,predicted,RS.rbTo]));
  const target=RS.rbTo;
  L.step(12);
  if(!(RS.rolls>before))throw Error('actual late-input rollback not observed');
  late={at,predicted,target,rolls:RS.rolls,reFrames:RS.reFrames,used:RS.used[1].get(at)??null,after:state()};
 }
 return {mode,n,reports,late,stats:globalThis.__BBI_BLOOD||null};
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,args:['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
 const ctxs=[];
 try{
 for(const [mode,n] of [['coop',2],['duel',2],['ffa',3],['pvpve',3],['teams',4],['poss',3],['arena',4]]){
  const data=[];
  for(const url of process.argv.slice(2,4)){
   const ctx=await browser.newContext({viewport:{width:1100,height:750}});ctxs.push(ctx);
   const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await ctx.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.abort());
   await page.addInitScript(()=>{window.cseed=1;Math.random=()=>{window.cseed=(Math.imul(1664525,window.cseed)+1013904223)>>>0;return window.cseed/4294967296};Date.now=()=>1766500000000;window.requestAnimationFrame=()=>1;});
   await page.goto(url,{waitUntil:'domcontentloaded'});await page.getByText('Level 1 · Easy',{exact:true}).waitFor({state:'visible',timeout:30000});
   const ev=s=>page.evaluate(s=>__T.ev(s),s);
   await ev('window.__RS.T.lab('+JSON.stringify(mode)+','+n+',{seed:20261218})');await ev(LAB);
   const r=await ev('('+matchRun.toString()+')('+JSON.stringify(mode)+','+n+')');
   console.log('MATCH',JSON.stringify(r));assert(r.reports.every(x=>!x.err&&x.desync===0));assert.deepEqual(errors,[]);data.push(r);await ctx.close();
  }
  const [a,b]=data;const clean=x=>{const z=JSON.parse(JSON.stringify(x));delete z.stats;return z};assert.deepEqual(clean(b),clean(a));
  for(const k of ['net_pack','net_axis','net_conf4','net_put_gate','net_hash_words'])assert(b.stats.calls['combat_'+k]>0,mode+' '+k);
  if(mode==='coop'){assert(b.late&&b.stats.calls.combat_net_late>0);assert(b.stats.calls.combat_net_guess>0);}
  console.log('LOCAL MATCH PARITY PASS '+mode);
 }
 const shelter=[];
 for(const url of process.argv.slice(2,4)){
  const c=await browser.newContext({viewport:{width:1100,height:750}});const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await c.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.abort());
  await p.addInitScript(()=>{window.cseed=1;Math.random=()=>{window.cseed=(Math.imul(1664525,window.cseed)+1013904223)>>>0;return window.cseed/4294967296};Date.now=()=>1766500000000;window.requestAnimationFrame=()=>1;});
  await p.goto(url,{waitUntil:'domcontentloaded'});await p.getByText('Level 1 · Easy',{exact:true}).waitFor();
  const r=await p.evaluate(s=>__T.ev(s),SHELTER);console.log('SHELTER',JSON.stringify(r));assert(r.changed&&r.initial.back&&r.initial.spot&&r.restored);assert.deepEqual(r.initial,r.replay);assert.deepEqual(errors,[]);shelter.push(r);await c.close();
 }
 assert.deepEqual(shelter[1],shelter[0]);console.log('LOCAL SHELTER ROLLBACK PARITY PASS');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

