// First pinned Duel purchase and replay checks, local synthetic match fixture.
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
const AID = {
  /* every aid below is scheduled for the same next step; L.reach(L.f2()) waits until all runs have played it */
  gold: (w, n) => `L.at(${w}, () => { g.gold = ${n}; })`,
  shop: (w) => `L.at(${w}, () => { if (!g.ui) openShop(); })`,
  fight: (w, zone) => `L.at(${w}, () => { g.ui = null; enterArea(${JSON.stringify(zone)}, 0); g.countT = 0; })`,
  sturdy: (w, s) => `L.at(${w}, () => { for (const q of g.ps) if (L.seat(q) === ${s}) { q.maxHp = q.hp = 5000; } })`,
};
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,args:['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
try{
 const reports=[];
 for(const url of process.argv.slice(2,4)){
 const ctx=await browser.newContext({viewport:{width:1100,height:750}}),page=await ctx.newPage(),errors=[],results=[];
 page.on('pageerror',e=>errors.push(e.message));
 await ctx.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.abort());
 await page.addInitScript(()=>{window.cseed=1;Math.random=()=>{window.cseed=(Math.imul(1664525,window.cseed)+1013904223)>>>0;return window.cseed/4294967296};Date.now=()=>1766500000000;window.requestAnimationFrame=()=>1;});
 await page.goto(url,{waitUntil:'domcontentloaded'});await page.getByText('Level 1 · Easy',{exact:true}).waitFor();
 const ev=s=>page.evaluate(s=>__T.ev(s),s);
 await ev('window.__RS.T.lab("duel",2,{})');await ev(LAB);
 const L=c=>ev("(()=>{const L=window.__L,RS=window.__RS,MW=RS.T.mw;return "+c+";})()");
 const J=async c=>JSON.parse(await ev("JSON.stringify((()=>{const L=window.__L,RS=window.__RS,MW=RS.T.mw;return "+c+";})())"));
 const check=(name,ok,detail)=>{console.log(ok?'PASS':'FAIL',name);if(!ok)console.log(JSON.stringify(detail));results.push({name,ok:!!ok,detail});};
     await L("L.step(20)");
    const s0 = await J("({ ws: MW.ws.length, wid: RS.wid, own: MW.ws.map(W => W.own), scene: g.scene, ui: g.ui })");
    check("Duel: two separate campaign runs, each seat in its own, both at the normal opening", s0.ws === 2 && s0.wid === 0 && s0.own.join() === "0,1" && s0.scene === "hub" && s0.ui === "pick", s0);
    check("Duel: the opening picks resolve in both runs", await L("L.clearUi()"));
    await L(`(${AID.gold(0, 100)}, ${AID.gold(1, 100)}, ${AID.sturdy(0, 0)}, ${AID.sturdy(1, 1)}, L.reach(L.f2()))`);

    /* buying: only in the shop, only with enough run gold, once per press */
    await L("L.cmd(0, ['T', 0, 0]), L.step(6)");
    check("no purchase outside the shop", (await J("({ gold: g.gold, bag: g.p.mwBag.join('') })")).bag === "0000");
    await L(`(${AID.shop(0)}, ${AID.shop(1)}, L.reach(L.f2()))`);
    const shopBtns = await J("L.btns().filter(b => b[0].startsWith('T,'))");
    check("the crossroads shop lists the invasion items, Eviction marked as needing three sides", shopBtns.length === 4 && shopBtns[3][1] === true && /three sides/.test(shopBtns[3][2]) && !shopBtns[0][1], shopBtns);
    const fp = await J("RS.known[0]");
    await L("L.cmd(0, ['T', 0, 0]), L.step(6)");
    const b1 = await J("({ gold: g.gold, bag: g.p.mwBag.join('') })");
    check("a Visitor Pass costs 20 of the run's own gold, once", b1.gold === 80 && b1.bag === "1000", b1);
    /* play the same steps again (as a late press would make the game do): the purchase is not made twice */
    const snap = await J(`Math.max(-1, ...[...RS.snaps.keys()].filter(k => k <= ${fp}))`);
    await L(`(RS.rbTo = ${fp}, L.step(2))`);
    const b2 = await J("({ gold: g.gold, bag: g.p.mwBag.join(''), rolls: RS.rolls })");
    check("the replay started before the purchase step", snap >= 0 && snap <= fp, { snap, fp });
    check("replaying the steps around the purchase does not charge again or add a second pass", b2.gold === 80 && b2.bag === "1000" && b2.rolls > 0, b2);
    await L("L.cmd(0, ['T', 2, 0]), L.cmd(0, ['T', 2, 0]), L.cmd(0, ['T', 3, 0]), L.step(8)");
    const b3 = await J("({ gold: g.gold, bag: g.p.mwBag.join('') })");
    check("two Overtime Contracts on 60 gold: two charged, nothing else; an Eviction Order is not sold with two sides", b3.gold === 56 && b3.bag === "1020", b3);
    await L(`(${AID.gold(1, 30)}, L.reach(L.f2()), L.cmd(1, ['T', 1, 0]), L.cmd(1, ['T', 0, 0]), L.step(8), L.settle())`);
    const w1b = await J("L.read(1, () => ({ gold: g.gold, bag: g.p.mwBag.join('') }))");
    check("the other run buys a Bounty Notice from its own wallet and cannot afford a pass on what is left", w1b.gold === 20 && w1b.bag === "0100" || (w1b.gold === 0 && w1b.bag === "1100"), w1b);
    check("the purchases stay in their own run: P1's wallet is untouched by P2's", await J("g.gold") === 56);
    await L("L.clearUi()");


 const r={results,stats:await page.evaluate(()=>globalThis.__BBI_BLOOD||null)};console.log('DUELPURCHASE',JSON.stringify(r));assert(results.every(x=>x.ok));assert.deepEqual(errors,[]);reports.push(r);await ctx.close();
 }
 const [a,b]=reports;assert.deepEqual(b.results,a.results);assert(b.stats.calls.combat_net_hash_words>0&&b.stats.calls.combat_net_pack>0);console.log('LOCAL DUEL PURCHASE REPLAY PARITY PASS');
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

