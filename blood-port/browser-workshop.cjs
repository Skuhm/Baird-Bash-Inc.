// The Workshop and shard economy (WORKSHOP.md rev 4): the §3 payout fixtures and the §6 acceptance checks, in a
// real browser. Run from the repo root with Node, playwright, Chromium and three@0.128.0:
//   node tests/workshop.cjs        (CHROMIUM_PATH and THREE_PATH may point to local copies)
// Co-op settlement between two phones is in tests/coop-workshop.cjs (jsdom, the simulated internet).
const { chromium } = require("playwright"),
  fs = require("fs"),
  assert = require("node:assert/strict");

// helpers that run inside the game page
const HELP = `(() => {
window.WT = {
  ZONES: ['crawl', 'vault', 'bullet', 'drum', 'swarm', 'crucible', 'trials', 'plunge'],
  /* a profile: fresh, or 'repeat' (first win and all eight boss marks already spent) */
  reset(kind, o) {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
    Object.assign(META, { shards: 0, total: 0, runs: 0, wins: 0, best: 0, ups: {} });
    META.wk = wkBlank(); WK_DONE.clear(); WK_FAIL = 0; WK_NOTE = []; WK_UI.ref = null; WK_UI.msg = '';
    if (kind === 'repeat') { META.wk.first = 1; META.wk.marks = WT.ZONES.slice(); META.wk.refund = 1; }
    if (o) { Object.assign(META, o); if (o.wk) META.wk = Object.assign(wkBlank(), o.wk); }
    wkFix(); saveMeta(); return true;
  },
  run(seed) { newRun(1); g.stage = 'floor'; if (seed !== undefined) RW.s = RP.s = seed; return g.runId; },
  /* the run events of one zone: rooms is a string of w (won), c (won clean) and f (failed) */
  zone(z, rooms, mini, boss) {
    for (const r of rooms) { g.roomN = (g.roomN | 0) + 1; if (r !== 'f') wkEvent('room', { c: r === 'c' ? 1 : 0 }); }
    if (mini) { g.roomN++; wkEvent('mini'); }
    if (boss) { g.roomN++; wkEvent('boss', { z, d: g.areasDone.length }); g.areasDone.push(z); }
  },
  /* a whole campaign from one profile; returns what it saved */
  sim(kind, zones, chair) {
    WT.reset(kind); WT.run();
    zones.forEach((zz, i) => WT.zone(WT.ZONES[i], zz.r, zz.m !== false, zz.b !== false));
    if (chair !== undefined) { g.roomN++; if (chair) wkEvent('chair'); }
    return META.shards;
  },
  w(o) { return JSON.stringify({ s: META.shards, t: META.total, first: META.wk.first, marks: META.wk.marks.length, refund: META.wk.refund }); },
  /* every rank of every line, with the blueprints revealed */
  buyAll() { META.wk.bp = WORK.filter(w => w.cat === 'disc').map(w => w.id); for (const w of WORK) while (mlv(w.id) < w.max) if (!buyWork(w.id)) return false; return true; },
  /* the Belfry Keeper falls and its victory timer runs out */
  keeper() { g.ui = null; g.trans = 0; g.queue = []; g.afterBoss = false; g.hitstop = 0; enterBoss(); bossDie(boss()); g.ui = null; g.trans = 0; g.hitstop = 0; g.winT = .01; update(.02); },
  foe(x, z, hp) { const e = spawnEnemy('charger', x, z, 0); e.spawnT = 0; if (hp) e.hp = e.maxHp = hp; return e; }
};
return true })()`;

(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ["--no-sandbox","--mute-audio","--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  const results = [];
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 800 } }),
      errors = [];
    await p.route("**/*", (r) =>
      r.request().url().includes("three.min.js")
        ? r.fulfill({ path: process.env.THREE_PATH || require.resolve("three/build/three.min.js") })
        : r.request().url() === "http://localhost/tower.js" ? r.fulfill({path:process.env.TOWER_PATH}) : r.request().url() === "http://localhost/"
          ? r.fulfill({
              contentType: "text/html",
              body: fs.readFileSync(process.argv[2], "utf8").replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK"),
            })
          : r.abort(),
    );
    p.on("pageerror", (e) => {
      console.log("PAGE ERROR", e.message);
      errors.push(e.message);
    });
    const ev = (s) => p.evaluate((s) => window.__T.ev(s), s);
    await p.addInitScript(() => { try { localStorage.setItem("bbi_route", "classic"); } catch (e) {} });   // the crossroads campaign these checks were written for (solo games default to the map since a097f47)
    const load = async () => {
      await p.goto("http://localhost/");
      await p.waitForFunction(() => window.__T);
      await ev(HELP);
    };
    await load();
    const test = async (name, s) => {
      let out;
      try { out = await ev("(()=>{" + s + "})()"); } catch (e) { out = "threw " + e.message.split("\n")[0]; }
      console.log(out === true ? "ok  " : "FAIL", name, out === true ? "" : out);
      results.push([name, out === true, out]);
    };

    /* ---------------- §3 payout fixtures ---------------- */
    const four = { r: "wwww" };
    const fx = [
      ["Defeat before any win", `WT.sim(KIND,[{r:'ff',m:false,b:false}])`, 0, 0],
      ["One ordinary win, then defeat", `WT.sim(KIND,[{r:'w',m:false,b:false}])`, 4, 20],
      ["One clean ordinary win, then defeat", `WT.sim(KIND,[{r:'c',m:false,b:false}])`, 5, 21],
      ["Two ordinary wins and one mini, then defeat", `WT.sim(KIND,[{r:'ww',b:false}])`, 20, 36],
      ["One zone, then defeat", `WT.sim(KIND,[{r:'wwww'}])`, 48, 74],
      ["Three different zones", `WT.sim(KIND,[{r:'wwww'},{r:'wwww'},{r:'wwww'}])`, 159, 205],
      ["Four zones, then defeat", `WT.sim(KIND,Array(4).fill({r:'wwww'}))`, 222, 278],
      ["Eight zones, lose to Chairman", `WT.sim(KIND,Array(8).fill({r:'wwww'}),false)`, 524, 620],
      ["24 ordinary wins, 8 failed rooms, all minis and bosses", `WT.sim(KIND,Array(8).fill({r:'wwwf'}),true)`, 592, 688],
      ["34 ordinary wins, all minis and bosses", `WT.sim(KIND,[{r:'wwwww'},{r:'wwwww'}].concat(Array(6).fill({r:'wwww'})),true)`, 632, 728],
      ["Eight zones and Chairman, 32 ordinary wins", `WT.sim(KIND,Array(8).fill({r:'wwww'}),true)`, 624, 720],
      ["Same, 16 of 32 ordinary wins clean", `WT.sim(KIND,Array(8).fill({r:'ccww'}),true)`, 640, 736],
      ["All 40 ordinary rooms clean, every mini and boss", `WT.sim(KIND,Array(8).fill({r:'ccccc'}),true)`, 696, 792],
    ];
    void four;
    for (const [name, code, rep, fresh] of fx) {
      await test("Fixture: " + name + " (repeat " + rep + ", fresh " + fresh + ")",
        `const a=${code.replace("KIND", "'repeat'")},b=${code.replace("KIND", "'fresh'")};return a===${rep}&&b===${fresh}||[a,b].join('/')`);
    }
    await test("Fixture: replaying every event of a full fresh clear pays nothing more",
      `const n=WT.sim('fresh',Array(8).fill({r:'ccww'}),true),t=META.total;WK_DONE.clear();for(const e of g.wkEv)wkSettle(e);wkFlush();return n===736&&META.shards===736&&META.total===t`);
    await test("Fixture: defeat before any win consumes no first-time bonus or mark",
      `WT.sim('fresh',[{r:'ff',m:false,b:false}]);return META.wk.first===0&&META.wk.marks.length===0`);
    await test("Worked example: 20, then 20, then 58, Spare Die leaves 18",
      `WT.reset('fresh');WT.run();WT.zone('crawl','w',false,false);if(META.shards!==20||!buyWork('purse')||META.shards!==0)return 'a'+META.shards;
       WT.run();WT.zone('crawl','ww',true,false);if(META.shards!==20)return 'b'+META.shards;
       WT.run();WT.zone('vault','wwww',true,true);if(META.shards!==78)return 'c'+META.shards;
       META.wk.bp=[];if(!buyWork('spare')||META.shards!==18)return 'd'+META.shards;
       WT.run();return g.p.dice===1+0&&g.gold===TUNE.startGold+10||'e'+g.p.dice+'/'+g.gold`);
    await test("Results line: 49 in combat, 26 first-time, 75 saved, balance 87",
      `WT.reset('fresh',{shards:12,total:12});WT.run();WT.zone('crawl','cwww',true,true);metaRunEnd(false);
       const t=$('rShards').textContent;return /49 earned in combat · 26 first-time bonuses · 75 saved this run/.test(t)&&/Balance 87 shards/.test(t)||t`);

    /* ---------------- the game's own payout hooks ---------------- */
    await test("Crawl room: 4, +1 clean, +16 first win, through roomEnd",
      `WT.reset('fresh');WT.run(5);enterRoom({kind:'brawl',reward:'bless'});roomEnd(true);if(META.shards!==21)return 'a'+META.shards;
       enterRoom({kind:'brawl',reward:'bless'});gotHit();roomEnd(true);if(META.shards!==25)return 'b'+META.shards;
       enterRoom({kind:'brawl',reward:'bless'});roomEnd(false,'x');return META.shards===25||'c'+META.shards`);
    await test("Crawl mini with several foes settles once at 12",
      `WT.reset('repeat');WT.run(9);g.step=2;enterRoom({kind:'mini',reward:'gift'});if(!g.mini)return 'not a mini';
       const n=g.enemies.filter(e=>!e.dead).length;for(const e of g.enemies.slice())if(!e.dead)kill(e,false);
       for(let i=0;i<120&&!g.roomDone;i++)update(1/60);roomEnd(true);roomEnd(true);return META.shards===12||[n,META.shards].join('/')`);
    await test("Keeper at depth one pays 20 (+10 first), at depth eight 55; a timer replay settles once",
      `WT.reset('fresh');WT.run(3);g.areasDone=[];WT.keeper();if(META.shards!==30||!META.wk.marks.includes('crawl'))return 'a'+META.shards;
       g.ui=null;g.queue=[];g.afterBoss=false;g.winT=.01;update(.02);if(META.shards!==30)return 'replay '+META.shards;
       WT.reset('repeat');WT.run(3);g.areasDone=WT.ZONES.slice(1);g.bossWon=WT.ZONES.slice(1);WT.keeper();return META.shards===55||'b'+META.shards`);
    await test("Area mini 12 and zone boss by depth, through areaRoomEnd",
      `WT.reset('repeat');WT.run(4);startArea('vault',3);g.mini=true;g.areaRoom=4;areaRoomEnd(true);areaRoomEnd(true);if(META.shards!==12)return 'mini '+META.shards;
       g.areasDone=['crawl','bullet'];g.bossWon=['crawl','bullet'];enterArea('vault',3);g.mini=false;areaRoomEnd(true);areaRoomEnd(true);return META.shards===12+30||'boss '+META.shards`);
    await test("Chairman pays 100 once, no zone-boss or room payout",
      `WT.reset('repeat');WT.run(4);g.areasDone=WT.ZONES.slice();enterFinal();areaRoomEnd(true);areaRoomEnd(true);
       return META.shards===100&&META.wk.sk.filter(k=>/:boss|:room/.test(k)).length===0||META.shards`);
    await test("Practice keeps 2 / 4 / 5 / 6 and earns no firsts, marks or blueprints",
      `WT.reset('fresh');startPractice('crawl',0);roomEnd(true);if(META.shards!==2)return 'room '+META.shards;
       startPractice('crawl',4);roomEnd(true);if(META.shards!==6)return 'mini '+META.shards;
       startPractice('crawl',3);g.ui=null;g.trans=0;bossDie(boss());g.winT=.01;update(.02);if(META.shards!==11)return 'keeper '+META.shards;
       startPractice('vault',3);areaRoomEnd(true);if(META.shards!==17)return 'boss '+META.shards;
       startPractice('final',3);areaRoomEnd(true);if(META.shards!==23)return 'chair '+META.shards;
       startPractice('bullet',0);g.ad.flipBy=[0];areaRoomEnd(true);
       return META.wk.first===0&&!META.wk.marks.length&&!META.wk.bp.length&&!META.wk.rec.length&&META.runs===0||WT.w()`);
    await test("PvP pays no shards and no marks",
      `WT.reset('fresh');WT.run();const v=versus;versus={};try{wkEvent('room',{c:1});wkEvent('boss',{z:'vault',d:0});}finally{versus=v}
       return META.shards===0&&!META.wk.marks.length`);

    /* ---------------- Economy acceptance tests ---------------- */
    await test("Old Purse I: 19 shards rejected, 20 charges exactly 20",
      `WT.reset('fresh',{shards:19,total:19});if(buyWork('purse')||META.shards!==19)return 'bought at 19';
       META.shards=20;return buyWork('purse')&&META.shards===0&&mlv('purse')===1&&META.wk.paid.purse[0]===20`);
    await test("19,000 shards buy all 31 ranks with every blueprint revealed",
      `WT.reset('fresh',{shards:19000,total:19000});if(buyWork('lost'))return 'bought an unrevealed blueprint';
       return WT.buyAll()&&META.shards===0&&WORK.reduce((s,w)=>s+mlv(w.id),0)===31&&WK_RANKS===31&&$('workShards').textContent.includes('31/31')`);
    await test("Category totals 14,980 / 3,620 / 400",
      `const t=c=>WORK.filter(w=>w.cat===c).reduce((s,w)=>s+w.cost.reduce((a,b)=>a+b,0),0);return t('surv')===14980&&t('opp')===3620&&t('disc')===400||[t('surv'),t('opp'),t('disc')].join('/')`);
    await test("Legacy fully bought save: owes 0 for 23 ranks, buys the 8 new ranks for 1,000",
      `try{localStorage.removeItem(SAVE_KEY)}catch(e){}Object.assign(META,{shards:0,total:0,runs:0,wins:0,ups:{}});META.wk=wkBlank();
       const old={shards:7,total:248,runs:6,wins:1,best:5000,ups:{vigor:5,mend:3,wind:1,edge:5,bane:3,purse:3,charm:1,haggle:2,_charm:2}};
       if(!mergeSave(old))return 'merge';wkFix();
       const r=WORK.reduce((s,w)=>s+mlv(w.id),0);if(r!==23||META.shards!==7||META.total!==248||mlv('_charm')!==2)return 'kept '+r+'/'+META.shards;
       if(META.wk.paid.vigor.join()!=='4,7,11,16,22'||META.wk.orig.vigor!==5||!META.wk.mig)return 'receipts';
       if(!(META.wk.first&&META.wk.marks.length===8&&META.wk.refund))return 'win history';
       META.shards+=1000;META.wk.bp=['lost','bounty','beat','twins'];for(const id of ['spare','wider','shelves','finds','lost','bounty','beat','twins'])if(!buyWork(id))return 'buy '+id;
       return META.shards===7&&WORK.reduce((s,w)=>s+mlv(w.id),0)===31`);
    await test("Legacy save with no recorded win: ranks kept, no marks, bonuses still to earn, migration saved once",
      `localStorage.setItem(SAVE_KEY,JSON.stringify({shards:30,total:60,runs:3,wins:0,ups:{vigor:2}}));Object.assign(META,{shards:0,total:0,ups:{}});META.wk=wkBlank();
       mergeSave(loadLocal());if(META.wk.mig)saveMeta();const s=JSON.parse(localStorage.getItem(SAVE_KEY));
       return mlv('vigor')===2&&META.shards===30&&!META.wk.first&&!META.wk.marks.length&&!META.wk.refund&&s.wk&&s.wk.v===2&&s.wk.rev===1&&s.wk.paid.vigor.join()==='4,7'`);
    await test("Preview check: migrated owner gets 31 back (42), new buyer 1,160 (1,171)",
      `WT.reset('repeat',{shards:11,total:11,ups:{vigor:3,edge:2}});META.wk.orig={vigor:3,edge:2};META.wk.paid={vigor:[4,7,11],edge:[5,8]};
       const P=wkRefundPreview({vigor:2,edge:2});if(P.back!==31)return 'old '+P.back;
       if(wkRefund(META.wk.rev,{vigor:2,edge:2})!=='ok'||META.shards!==42||mlv('vigor')!==1||mlv('edge'))return 'old refund '+META.shards;
       WT.reset('repeat',{shards:11,total:11,ups:{vigor:3,edge:2}});META.wk.paid={vigor:[40,180,600],edge:[80,300]};
       if(wkRefundPreview({vigor:2,edge:2}).back!==1160)return 'new preview';
       return wkRefund(META.wk.rev,{vigor:2,edge:2})==='ok'&&META.shards===1171&&META.total===11`);
    await test("Old Old Purse I refunds and rebuys for 3, rank II costs 360, both return 363",
      `WT.reset('repeat',{shards:400,total:400,ups:{purse:1}});META.wk.orig={purse:1};META.wk.paid={purse:[3]};
       if(wkRefund(META.wk.rev,{purse:1})!=='ok'||META.shards!==403)return 'a'+META.shards;
       if(wkPrice('purse')!==3||!buyWork('purse')||META.shards!==400)return 'b'+META.shards;
       if(wkPrice('purse')!==360||!buyWork('purse')||META.shards!==40)return 'c'+META.shards;
       return wkRefundPreview({purse:2}).back===363&&wkRefund(META.wk.rev,{purse:2})==='ok'&&META.shards===403`);
    await test("Refunds locked at 2/3 with the exact message; cancel changes nothing",
      `WT.reset('fresh',{shards:50,total:50,ups:{purse:1}});META.wk.paid={purse:[20]};META.wk.marks=['crawl','vault'];renderWorkshop();
       if(wkRefund(META.wk.rev,{purse:1})!=='locked')return 'not locked';
       if(!$('wkRefund').textContent.includes('Defeat 3 different zone bosses to unlock refunds. 2/3 found. Your progress carries over.'))return $('wkRefund').textContent;
       META.wk.marks.push('drum');wkFix();renderWorkshop();$('wkRefBtn').click();WK_UI.ref.sel={purse:1};renderWorkshop();
       if(!$('wkRefund').textContent.includes('Shards back: 20'))return 'preview '+$('wkRefund').textContent;
       $('wkRefNo').click();return !WK_UI.ref&&mlv('purse')===1&&META.shards===50`);
    await test("Stale preview and a double confirm are rejected; one refund lands",
      `WT.reset('repeat',{shards:100,total:100,ups:{purse:1}});META.wk.paid={purse:[20]};renderWorkshop();
       $('wkRefBtn').click();const tok=WK_UI.ref.tok;WK_UI.ref.sel={purse:1};
       buyWork('spare');if(wkRefund(tok,{purse:1})!=='stale')return 'stale accepted';
       const t2=META.wk.rev;if(wkRefund(t2,{purse:1})!=='ok')return 'refund';const s=META.shards;
       return wkRefund(t2,{purse:1})==='stale'&&META.shards===s&&mlv('purse')===0&&META.total===100`);
    await test("A failed save keeps the old state and the retry works, for a purchase and a refund",
      `WT.reset('repeat',{shards:100,total:100});WK_FAIL=1;if(buyWork('purse')||META.shards!==100||mlv('purse'))return 'buy';
       if(!buyWork('purse'))return 'retry buy';WK_FAIL=1;if(wkRefund(META.wk.rev,{purse:1})!=='failed'||mlv('purse')!==1||META.shards!==80)return 'refund';
       return wkRefund(META.wk.rev,{purse:1})==='ok'&&META.shards===100`);
    await test("Rapid double purchase charges once",
      `WT.reset('fresh',{shards:30,total:30});const a=buyWork('purse'),b2=buyWork('purse');return a&&!b2&&META.shards===10&&mlv('purse')===1`);
    await test("A stale copy at equal lifetime never undoes a newer purchase or refund",
      `WT.reset('fresh',{shards:200,total:200});const stale=JSON.parse(localStorage.getItem(SAVE_KEY));
       buyWork('purse');if(mergeSave(stale)||mlv('purse')!==1)return 'purchase undone';
       META.wk.refund=1;saveMeta();const before=JSON.parse(localStorage.getItem(SAVE_KEY));wkRefund(META.wk.rev,{purse:1});
       return !mergeSave(before)&&mlv('purse')===0&&META.shards===200`);
    await test("A newer whole snapshot replaces, never adds balances",
      `WT.reset('fresh',{shards:50,total:50});const d=JSON.parse(localStorage.getItem(SAVE_KEY));d.shards=70;d.total=90;
       return mergeSave(d)&&META.shards===70&&META.total===90`);
    await test("Lucky Start refund clears the pick; Discovery refund keeps the blueprint; recipes and marks stay",
      `WT.reset('repeat',{shards:1000,total:1000});META.wk.bp=['twins'];META.wk.rec=['steam'];buyWork('charm');setStart('_charm',2);buyWork('twins');
       const r=wkRefund(META.wk.rev,{charm:1,twins:1});
       return r==='ok'&&!mlv('_charm')&&!mlv('charm')&&!mlv('twins')&&META.wk.bp.includes('twins')&&wkRevealed('twins')&&META.wk.rec.includes('steam')&&META.wk.marks.length===8&&META.shards===1000&&META.total===1000`);
    await test("Same boss three times: 30, 20, 20; refunds at 1/3; two new bosses unlock; later marks still pay",
      `WT.reset('fresh');const got=[];for(let i=0;i<3;i++){WT.run();const s=META.shards;WT.zone('vault','',false,true);got.push(META.shards-s)}
       if(got.join()!=='30,20,20'||META.wk.marks.length!==1||META.wk.refund)return got.join()+' '+META.wk.marks;
       WT.run();WT.zone('bullet','',false,true);if(META.wk.refund)return 'early';WT.zone('drum','',false,true);if(!META.wk.refund)return 'not unlocked';
       const s=META.shards;WT.run();for(const z of ['crawl','swarm','crucible','trials','plunge'])WT.zone(z,'',false,true);
       const want=[20,25,30,35,40].reduce((a,b)=>a+b,0)+50;if(META.shards-s!==want)return 'later '+(META.shards-s);
       buyWork('purse');wkRefund(META.wk.rev,{purse:1});const s2=META.shards;WT.run();WT.zone('vault','',false,true);
       return META.shards-s2===20&&META.wk.marks.length===8`);
    await test("Keeper as the third distinct boss unlocks refunds",
      `WT.reset('fresh');WT.run();WT.zone('vault','',false,true);WT.zone('drum','',false,true);if(META.wk.refund)return 'early';
       WT.keeper();return !!META.wk.refund&&META.wk.marks.includes('crawl')`);

    // a reload between runs: the real page reloads and reads the save back
    await test("Room with a hit then loss: 20 banked; buy Old Purse; (reload follows)",
      `WT.reset('fresh');WT.run(77);enterRoom({kind:'brawl',reward:'bless'});gotHit();roomEnd(true);endRun(false);
       return META.shards===20&&buyWork('purse')&&META.shards===0&&META.total===20`);
    await load();
    await test("After reload: 0 banked, 20 lifetime, Old Purse kept; a new campaign room with a hit pays 4",
      `if(META.shards!==0||META.total!==20||mlv('purse')!==1)return WT.w();WT.run(77);if(g.gold!==14)return 'gold '+g.gold;
       enterRoom({kind:'brawl',reward:'bless'});gotHit();roomEnd(true);if(META.shards!==4||META.total!==24)return WT.w();
       WK_DONE.clear();for(const e of g.wkEv)wkSettle(e);wkFlush();return META.shards===4&&META.total===24`);
    await load();
    await test("After a second reload: still 4 banked and 24 lifetime",
      `return META.shards===4&&META.total===24&&mlv('purse')===1||WT.w()`);
    await test("An interrupted save retries the same event and never pays it twice",
      `WT.reset('fresh');WT.run();WK_FAIL=1;WT.zone('crawl','w',false,false);if(META.shards!==0)return 'paid on a failed save';
       wkFlush();if(META.shards!==20)return 'retry '+META.shards;wkFlush();WK_DONE.clear();wkFlush();return META.shards===20`);

    /* ---------------- Start, Retry and stacking ---------------- */
    await test("Stacking: 110 HP, 14 gold, starter charm, +1 die and four opening cards, three runs in a row",
      `WT.reset('fresh',{shards:360,total:360});for(const id of ['vigor','purse','charm','spare','wider'])if(!buyWork(id))return 'buy '+id;
       const out=[];for(let k=0;k<3;k++){WT.run(40+k);const p=g.p;
         const ok=p.maxHp===110&&p.hp===110&&g.gold===14&&!!g.charms[0]&&p.dice===1;
         g.stage='floor';g.crawlLen=4;enterRoom({kind:'brawl',reward:'bless'});roomEnd(true);openNextPick();
         out.push(ok&&g.choices.length===4);choose(0);if(k===0)endRun(false);if(k===1){g.score=1;endRun(true)}}
       return out.every(Boolean)||out.join()`);
    await load();
    await test("After reload the same effects apply with no visit to Character",
      `WT.run(50);const p=g.p;return p.maxHp===110&&g.gold===14&&!!g.charms[0]&&p.dice===1&&!document.querySelector('#workshop.show,.screen.show#character')`);
    await test("Lucky Start: the saved starter pick is kept (before reload)",
      `WT.reset('fresh',{shards:200,total:200});buyWork('charm');setStart('_charm',3);return mlv('_charm')===3`);
    await load();
    await test("Lucky Start: the saved starter pick survives a reload and starts the run",
      `if(mlv('_charm')!==3||mlv('charm')!==1)return 'lost '+mlv('_charm');WT.run(55);const C=CAMPAIGN_CHARMS[2];return g.charms[0]===C.id||!START_CHARM(C)||[g.charms[0],C.id].join()`);
    await test("A saved Second Draw spends the free reroll before the die",
      `WT.reset('fresh',{shards:400,total:400});buyWork('charm');buyWork('spare');setStart('_redraw',1);WT.run(51);
       if(!g.p.firstRoll||g.charms[0])return 'second draw not set';g.crawlLen=4;enterRoom({kind:'brawl',reward:'bless'});roomEnd(true);openNextPick();
       if(!rerollPick()||g.p.dice!==1||g.p.firstRoll)return 'free roll';return rerollPick()&&g.p.dice===0`);
    await test("Wider Choice: a room's own fourth card defers it, never five; the next room in the zone gets it; rerolls keep it",
      `WT.reset('fresh',{shards:200,total:200});buyWork('wider');buyWork('spare');WT.run(52);g.crawlLen=8;
       enterRoom({kind:'brawl',reward:'bless'});pickBoost(1,0);roomEnd(true);openNextPick();if(g.choices.length!==4)return 'boost '+g.choices.length;choose(0);
       enterRoom({kind:'brawl',reward:'bless'});roomEnd(true);openNextPick();if(g.choices.length!==4)return 'deferred '+g.choices.length;
       const ids=g.choices.map(c=>c.id);if(new Set(ids).size!==4)return 'dupes';if(!rerollPick()||g.choices.length!==4)return 'reroll '+g.choices.length;choose(0);
       enterRoom({kind:'brawl',reward:'bless'});roomEnd(true);openNextPick();if(g.choices.length!==3)return 'twice '+g.choices.length;choose(0);
       g.areasDone.push('crawl');enterRoom({kind:'brawl',reward:'bless'});roomEnd(true);openNextPick();return g.choices.length===4||'next zone '+g.choices.length`);
    await test("Wider Choice ignores level-only, charm, gift and boss prize picks",
      `WT.reset('fresh',{shards:200,total:200});buyWork('wider');WT.run(53);g.bl={hot:1};g.fams=['ember'];
       g.queue=['level'];g.wkRoomPick=g.roomN;openNextPick();if(g.choices.length>3)return 'level';choose(0);
       g.queue=['charm'];openNextPick();if(g.choices.length>3)return 'charm';choose(0);
       g.queue=['prize'];openNextPick();if(g.choices.length!==3)return 'prize';choose(1);
       g.queue=['bless'];g.wkRoomPick=-1;openNextPick();return g.choices.length===3||'boss bless'`);
    await test("Practice keeps the paid stat effects but none of the new campaign-only ones",
      `WT.reset('fresh',{shards:2000,total:2000});startPractice('crawl',0);const hp0=g.p.maxHp;
       META.wk.bp=['lost','bounty','beat','twins'];for(const id of ['vigor','spare','wider','shelves','finds','lost','bounty','beat','twins'])if(!buyWork(id))return 'buy '+id;
       startPractice('crawl',0);return g.p.maxHp===hp0+10&&Object.values(g.wk).every(v=>!v)&&(g.p.dice|0)===0||[hp0,g.p.maxHp,JSON.stringify(g.wk),g.p.dice].join()`);
    await test("PvP: none of the new campaign-only effects",
      `WT.reset('fresh',{shards:1000,total:1000});META.wk.bp=['lost','bounty','beat','twins'];for(const id of ['spare','wider','shelves','finds','lost','bounty','beat','twins'])buyWork(id);
       WT.run(54);g.p.dice=0;const v=versus;versus={};try{applyMeta()}finally{versus=v}return Object.values(g.wk).every(x=>!x)&&(g.p.dice|0)===0||JSON.stringify(g.wk)`);

    /* ---------------- Discovery ---------------- */
    await test("Lost and Found blueprint: a flip in a won Barrage Hall room; a failed room earns nothing",
      `WT.reset('fresh');WT.run(60);startArea('bullet',3);g.ad.flipBy=[0];areaRoomEnd(false,'x');if(META.wk.bp.length)return 'failed room revealed it';
       enterArea('bullet',0);g.ad.flipBy=[0];areaRoomEnd(true);return META.wk.bp.includes('lost')&&wkRevealed('lost')&&!mlv('lost')`);
    await test("A real table flip records who flipped it",
      `WT.reset('fresh');WT.run(61);startArea('bullet',3);enterArea('bullet',0);const t=g.props.find(pr=>pr.data&&pr.data.hinge&&!pr.dead);if(!t)return 'no table';
       bh_flip(t,1,0,1,g.p);areaRoomEnd(true);return META.wk.bp.includes('lost')`);
    await test("Bounty Doors blueprint: relic carried out of a regular Trap Vault room",
      `WT.reset('fresh');WT.run(62);startArea('vault',3);enterArea('vault',0);g.ad.relic.st=1;g.ad.relic.k=0;g.p.x=0;g.p.z=D-.9;curArea().update(.01);
       return g.roomWon&&META.wk.bp.includes('bounty')`);
    await test("Backbeat blueprint: a third Drum Vaults hit in a won room; the blueprint survives a defeat",
      `WT.reset('fresh');WT.run(63);startArea('drum',3);enterArea('drum',0);const e=g.enemies.find(e=>!e.dead);
       if(!e)return 'no foe';e.spawnT=0;g.p.drLastK=g.p.drHitK=0;g.p.drCombo=2;dr_attack(g.p,[1,0],[e],dr_wpn(),{});if(!(g.ad.beatBy||[]).length)return 'not recorded';
       areaRoomEnd(true);endRun(false);const s=JSON.parse(localStorage.getItem(SAVE_KEY));return s.wk.bp.includes('beat')`);
    await test("Twin Lessons blueprint and Recipe Book: a Duo pick; a seen but unclaimed Duo earns nothing",
      `WT.reset('fresh');WT.run(64);g.bl={flare:3,riptide:1};g.fams=['ember','tide'];
       showPick('bless',[PW.steam,PW.hot,PW.riptide]);choose(1);if(META.wk.bp.includes('twins')||META.wk.rec.includes('steam'))return 'seen counted';
       showPick('bless',[PW.steam,PW.hot,PW.riptide]);choose(0);return META.wk.bp.includes('twins')&&META.wk.rec.includes('steam')`);
    await test("A Mothlight Hollow fusion credits Twin Lessons and the Recipe Book",
      `WT.reset('fresh');WT.run(65);startArea('swarm',3);enterArea('swarm',0);g.bl={flare:3,riptide:1};   /* a fusion needs a Duo with a working trigger: Flare Finisher sets off Steam */g.fams=['ember','tide'];
       const f=swFuse();if(!f)return 'no fusion';const t=swChestItem(true);return /FUSION/.test(t)&&META.wk.bp.includes('twins')&&META.wk.rec.includes(f.d.id)`);
    await test("Recipe Book: evolutions too, shown in Character with 4 + 6 progress",
      `WT.reset('fresh');WT.run(66);g.bl={hot:3};g.fams=['ember'];g.charms[0]='blaze';gainPower('wildfire');renderWorkshop();
       const t=$('wkBook').textContent;return META.wk.rec.includes('wildfire')&&t.includes('1 of '+EVOS.length+' evolutions')&&t.includes('Wildfire')&&t.includes('Unknown Duo')`);
    await test("Each Discovery line: unbuyable unrevealed; revealed but unbought does nothing; bought works; refunded off but still revealed; rebought works",
      `for(const id of ['lost','bounty','beat','twins']){WT.reset('repeat',{shards:500,total:500});if(buyWork(id))return id+' bought unrevealed';
         META.wk.bp=[id];WT.run(67);if(g.wk[id])return id+' before';
         if(!buyWork(id))return id+' buy';WT.run(67);if(!g.wk[id])return id+' after';
         if(wkRefund(META.wk.rev,{[id]:1})!=='ok')return id+' refund';WT.run(67);if(g.wk[id]||!wkRevealed(id))return id+' refunded';
         if(!buyWork(id))return id+' rebuy';WT.run(67);if(!g.wk[id]||META.shards!==500-WK[id].cost[0])return id+' rebought '+META.shards}
       return true`);

    /* ---------------- Shops ---------------- */
    await test("Shop: four regular charms with Deep Shelves, plus Lost and Found and Backbeat outside the limit",
      `WT.reset('repeat',{shards:2000,total:2000});META.wk.bp=['lost','beat'];for(const id of ['shelves','lost','beat'])buyWork(id);WT.run(70);
       g.insp=INSPS[0].id;g.ui=null;g.charms=['blaze',null,null,null,null];pwk(g.p).passed=[['mirror','hunt']];g.areasDone=['crawl','drum'];g.stage='cross';enterCrossroads();openShop();
       const ch=g.stock.filter(it=>it.t==='charm'),reg=ch.filter(it=>!it.b),bon=ch.filter(it=>it.b);
       if(reg.length!==4||bon.length!==2)return reg.length+'/'+bon.length;
       if(bon.find(it=>it.b==='lost').id!=='mirror'||bon.find(it=>it.b==='beat').id!=='beat')return 'bonus ids '+bon.map(it=>it.id);
       const ids=ch.map(it=>it.id);if(new Set(ids).size!==ids.length||ids.includes('blaze'))return 'dupes';
       g.shopTab='ch';renderShop();const t=$('forSale').textContent;return /BONUS · LOST AND FOUND/.test(t)&&/BONUS · WORKSHOP BLUEPRINT/.test(t)||t.slice(0,200)`);
    await test("Shop: refreshes keep the bonus listings, never list an equipped or duplicate charm; Haggler applies",
      `WT.reset('repeat',{shards:5000,total:5000});META.wk.bp=['lost','beat'];for(const id of ['shelves','lost','beat','haggle'])buyWork(id);WT.run(71);
       g.ui=null;g.charms=['blaze','mirror','hunt',null,null];pwk(g.p).passed=[['sky','blaze']];g.areasDone=['drum'];g.stage='cross';enterCrossroads();openShop();g.gold=999;
       for(let k=0;k<12;k++){const ids=g.stock.filter(it=>it.t==='charm').map(it=>it.id);
         if(new Set(ids).size!==ids.length)return 'dup '+k;if(ids.some(id=>g.charms.includes(id)))return 'equipped '+k;
         if(!g.stock.some(it=>it.b==='lost'&&it.id==='sky')||!g.stock.some(it=>it.b==='beat'))return 'bonus gone '+k;reroll();}
       const it=g.stock.find(it=>it.b==='beat');return itemCost(it)===Math.round(CH.beat.cost*TUNE.priceMul*0.9)&&CH.beat.cost===RAR.u.cost`);
    await test("Shop: re-entering the same hub keeps the stock; leaving the hub ends the listings; a later shop needs a new passed charm",
      `WT.reset('repeat',{shards:2000,total:2000});META.wk.bp=['lost','beat'];for(const id of ['lost','beat'])buyWork(id);WT.run(72);
       g.ui=null;pwk(g.p).passed=[['sky']];g.areasDone=['drum'];g.stage='cross';enterCrossroads();openShop();const a=JSON.stringify(g.stock);leaveShop();openShop();
       if(JSON.stringify(g.stock)!==a)return 'changed on re-entry';leaveShop();g.areasDone.push('vault');enterCrossroads();openShop();
       return !g.stock.some(it=>it.b)||JSON.stringify(g.stock.filter(it=>it.b))`);
    await test("Shop: full slots refuse a bonus charm until one is sold; a duplicate bonus is never bought",
      `WT.reset('repeat',{shards:2000,total:2000});META.wk.bp=['beat'];buyWork('beat');WT.run(73);
       g.ui=null;g.charms=['blaze','mirror','hunt','sky','whet'];g.areasDone=['drum'];g.stage='cross';enterCrossroads();openShop();g.gold=999;
       const i=g.stock.findIndex(it=>it.b==='beat');if(i<0)return 'no listing';if(buy(i))return 'bought with full slots';
       g.sel=4;sellSel();if(!buy(g.stock.findIndex(it=>it.b==='beat')))return 'could not buy';
       return hasCharm('beat')===1&&!g.stock.some(it=>it.id==='beat')`);
    await p.setViewportSize({ width: 390, height: 760 });
    await test("Shop on a 390-wide phone screen: each bonus card and its label sit inside the screen",
      `WT.reset('repeat',{shards:2000,total:2000});META.wk.bp=['lost','beat'];for(const id of ['shelves','lost','beat'])buyWork(id);WT.run(76);
       g.ui=null;g.charms=['blaze',null,null,null,null];pwk(g.p).passed=[['mirror']];g.areasDone=['drum'];g.stage='cross';enterCrossroads();openShop();g.shopTab='ch';renderShop();
       const els=[...$('forSale').children].filter(el=>/BONUS/.test(el.textContent));if(els.length!==2)return 'labels '+els.length;
       for(const el of els){el.scrollIntoView();const r=el.getBoundingClientRect(),k=el.querySelector('.k').getBoundingClientRect();
         if(r.left<0||r.right>innerWidth+1||k.right>r.right+1||k.left<r.left-1)return 'outside '+[r.left,r.right,k.left,k.right,innerWidth].map(Math.round)}
       return true`);
    await p.setViewportSize({ width: 1280, height: 800 });
    await test("Better Finds: 67 / 25 / 8 rarity weights on random charm rolls; starter odds unchanged",
      `WT.reset('repeat',{shards:500,total:500});buyWork('finds');WT.run(74);const n={c:0,u:0,r:0};RP.s=1;for(let i=0;i<60000;i++)n[rollRar()]++;
       const ok=Math.abs(n.r/600-8)<0.6&&Math.abs(n.u/600-25)<1&&Math.abs(n.c/600-67)<1;
       WT.reset('repeat');WT.run(74);const m={c:0,u:0,r:0};RP.s=1;for(let i=0;i<60000;i++)m[rollRar()]++;
       return ok&&Math.abs(m.r/600-5)<0.6||JSON.stringify([n,m])`);
    await test("Rare in a fresh shop: about 14% with neither, about 28% with Deep Shelves and Better Finds (measured)",
      `const rate=(ups)=>{WT.reset('repeat',{shards:1000,total:1000});for(const id of ups)buyWork(id);WT.run(75);let hit=0;const N=4000;
         for(let i=0;i<N;i++){RP.s=(i*2654435761)>>>0;g.stock=null;g.charms=[null,null,null,null,null];rollStock();if(g.stock.some(it=>it.t==='charm'&&CH[it.id].r==='r'))hit++}return hit/N};
       const a=rate([]),b2=rate(['shelves','finds']);window.__rare=[a,b2];return a>0.11&&a<0.18&&b2>0.24&&b2<0.33||[a,b2].join('/')`);

    /* ---------------- Run events ---------------- */
    await test("Bounty: one marked door at the first fork of zone 2; sign reads No damage • +1 die",
      `WT.reset('repeat',{shards:500,total:500});META.wk.bp=['bounty'];buyWork('bounty');WT.run(80);g.areasDone=['crawl'];startArea('vault',3);
       const nd=g.nextDoors||[];if(nd.filter(d=>d.bounty).length!==1)return 'marked '+nd.filter(d=>d.bounty).length+' of '+nd.length;
       rollNextDoors();if((g.nextDoors||[]).some(d=>d.bounty))return 'second fork marked';
       g.areasDone=['crawl','vault'];g.bountyZ=-1;startArea('drum',3);if((g.nextDoors||[]).some(d=>d.bounty))return 'zone 3 marked';
       WT.reset('repeat',{shards:500,total:500});WT.run(80);g.areasDone=['crawl'];startArea('vault',3);if((g.nextDoors||[]).some(d=>d.bounty))return 'not bought';
       WT.reset('repeat',{shards:500,total:500});META.wk.bp=['bounty'];buyWork('bounty');WT.run(80);g.areasDone=['crawl'];startArea('vault',3);
       const a=(g.nextDoors||[]).findIndex(d=>d.bounty);WT.run(80);g.areasDone=['crawl'];startArea('vault',3);
       return (g.nextDoors||[]).findIndex(d=>d.bounty)===a||'reload moved it'`);
    await test("Bounty: skipped pays nothing extra; damaged keeps the room and reward; clean gives one die and the clean shard",
      `WT.reset('repeat',{shards:500,total:500});META.wk.bp=['bounty'];buyWork('bounty');WT.run(81);g.areasDone=['crawl'];startArea('vault',3);
       const d0=g.p.dice|0,s0=META.shards;g.bounty=false;enterArea('vault',0);areaRoomEnd(true);if((g.p.dice|0)!==d0||META.shards-s0!==5)return 'skipped';
       enterArea('vault',1);g.bounty=true;gotHit();areaRoomEnd(true);if((g.p.dice|0)!==d0||META.shards-s0!==9||g.queue.length!==1)return 'damaged';
       enterArea('vault',2);g.bounty=true;areaRoomEnd(true);areaRoomEnd(true);return (g.p.dice|0)===d0+1&&META.shards-s0===14`);
    await test("Bounty in co-op: the shared hit counter, one die per live fighter",
      `WT.reset('repeat',{shards:500,total:500});META.wk.bp=['bounty'];buyWork('bounty');WT.run(82);
       const a=newPlayer(),dead=newPlayer();dead.dead=true;g.ps=[g.p,a,dead];g.areasDone=['crawl'];startArea('vault',3);
       enterArea('vault',0);g.bounty=true;withP(a,()=>gotHit());areaRoomEnd(true);if((g.p.dice|0)||(a.dice|0))return 'hit by partner still paid';
       enterArea('vault',1);g.bounty=true;areaRoomEnd(true);return g.p.dice===1&&a.dice===1&&!(dead.dice|0)||[g.p.dice,a.dice,dead.dice].join()`);
    await test("Backbeat: a third swing charges it; a shot sends 50% to the nearest other foe; one target keeps the charge",
      `WT.reset('repeat');WT.run(83);g.stage='floor';enterRoom({kind:'brawl',reward:null});for(const e of g.enemies)e.dead=true;g.enemies.length=0;
       g.charms[0]='beat';g.p.x=0;g.p.z=0;g.p.face=0;const A=WT.foe(0,1.2,500);
       g.p.combo=2;swingHit();if(!wkBeatOn(g.p))return 'not charged';
       const h=A.hp;strike(A,'shot',10,0,0,0);if(!wkBeatOn(g.p))return 'spent with no second foe';
       const B=WT.foe(2,1.2,500),C=WT.foe(-2,1.2,500),Far=WT.foe(0,7,500);const hb=B.hp,hc=C.hp,hf=Far.hp,ch=g.chain;
       g.critBlock=1;strike(A,'shot',10,0,0,0);const dealt=h-A.hp;
       const hitB=hb-B.hp,hitC=hc-C.hp;if(wkBeatOn(g.p))return 'charge kept after a bonus hit';
       if(Far.hp!==hf)return 'too far';if(!((hitB>0)!==(hitC>0)))return 'not one foe '+hitB+'/'+hitC;
       const tgt=hitB>0?B:C;if(tgt.id>(tgt===B?C:B).id)return 'tie not to the older foe';
       return g.chain===ch+1||'counters '+(g.chain-ch)`);
    await test("Backbeat: two foes hit by one finisher give one charge; a miss keeps it; the next room starts empty",
      `WT.reset('repeat');WT.run(84);g.stage='floor';enterRoom({kind:'brawl',reward:null});for(const e of g.enemies)e.dead=true;g.enemies.length=0;
       g.charms[0]='beat';g.p.x=0;g.p.z=0;g.p.face=0;const A=WT.foe(-0.4,1.1,500),B=WT.foe(0.4,1.1,500),C=WT.foe(3,1,500);
       g.p.combo=2;swingHit();if(!wkBeatOn(g.p))return 'not charged';const hc=C.hp;strike(A,'shot',10,0,0,0);
       if(wkBeatOn(g.p))return 'two charges';strike(B,'slash',10,0,0,0);if(wkBeatOn(g.p))return 'charged by a plain swing';
       g.p.combo=2;swingHit();if(!wkBeatOn(g.p))return 'recharge';enterRoom({kind:'brawl',reward:null});return !wkBeatOn(g.p)`);
    await test("Backbeat stays out of random pools, Lucky Start and the charm list",
      `return !CAMPAIGN_CHARMS.some(c=>c.id==='beat')&&!CHARMS.some(c=>c.id==='beat')&&CH.beat&&CH.beat.r==='u'`);
    await test("Twin Lessons: both capped no prize; one capped no prize; both eligible adds a fourth; newest Duo first",
      `WT.reset('repeat',{shards:500,total:500});META.wk.bp=['twins'];buyWork('twins');WT.run(85);
       g.bl={hot:PW.hot.max,riptide:PW.riptide.max,steam:1};g.fams=['ember','tide'];if(prizeList().length!==3)return 'both capped';
       g.bl.riptide=1;g.bl.hot=PW.hot.max;if(prizeList().length!==3)return 'one capped';
       g.bl.hot=2;if(prizeList().length!==4)return 'both eligible '+prizeList().length;
       g.bl.shade1=0;g.bl.step=1;g.fams.push('shade');g.bl.snuff=1;pwk(g.p).acq=['steam','snuff'];
       const t=twinPair();if(!(t&&t[0]==='hot'&&t[1]==='step'))return 'newest '+t;
       pwk(g.p).acq=['snuff','steam'];const t2=twinPair();if(!(t2[0]==='hot'&&t2[1]==='riptide'))return 'order '+t2;
       const lh=lv('hot'),lr=lv('riptide'),gd=g.gold;g.queue=['prize'];openNextPick();const i=g.choices.findIndex(c=>c.id==='twins');choose(i);
       return lv('hot')===lh+1&&lv('riptide')===lr+1&&g.gold===gd+10`);
    await test("Twin Lessons is rechecked at prize time after the boss picks",
      `WT.reset('repeat',{shards:500,total:500});META.wk.bp=['twins'];buyWork('twins');WT.run(86);
       g.bl={hot:PW.hot.max-1,riptide:1,steam:1};g.fams=['ember','tide'];if(prizeList().length!==4)return 'before';
       gainPower('hot');g.queue=['prize'];openNextPick();return g.choices.length===3&&!g.choices.some(c=>c.id==='twins')`);
    await test("Twin Lessons is campaign only and needs the purchase",
      `WT.reset('repeat');META.wk.bp=['twins'];WT.run(87);g.bl={hot:1,riptide:1,steam:1};g.fams=['ember','tide'];return prizeList().length===3`);

    console.log("\nRare rate in a fresh shop (neither / both):", await ev("JSON.stringify(window.__rare)"));

    /* ---------------- both save paths: this device and the account copy ----------------
       A second page whose claude.ai account store is an in-memory stand-in kept in this page's storage, so it outlives reloads */
    await p.addInitScript(() => {
      const KEY = "test.cloud";
      window.claude = { use: async (k) => k === "user" ? { id: async () => "tester" } : k === "db" ? { doc: () => ({
        get: async () => { const t = localStorage.getItem(KEY); return t ? { exists: true, data: () => JSON.parse(t) } : { exists: false }; },
        set: async (d) => { localStorage.setItem(KEY, JSON.stringify(d)); } }) } : null };
    });
    const loadCloud = async () => { await load(); await p.waitForFunction(() => window.__T.ev("SAVE.cloud")); };
    await loadCloud();
    const both = `const L=JSON.parse(localStorage.getItem(SAVE_KEY)),C=JSON.parse(localStorage.getItem('test.cloud'));`;
    await test("Account copy: a purchase and a run (setup)",
      `WT.reset('fresh',{shards:100,total:100});if(!buyWork('purse'))return 'buy';WT.run(90);WT.zone('crawl','w',false,false);return true`);
    /* validation Z3: the account takes one write at a time, and a save made while one is in flight goes as the newest snapshot when it
       answers, so the account copy reaches the device copy's revision a moment later, not inside the same step */
    await p.waitForTimeout(200);
    await test("Account copy: a purchase and a run land in both copies at the same revision",
      `${both}return L.wk.rev===C.wk.rev&&L.shards===C.shards&&C.shards===100&&C.ups.purse===1&&C.wk.first===1||JSON.stringify([L.wk.rev,C.wk.rev,L.shards,C.shards])`);
    await loadCloud();
    await test("Account copy: after reload both copies and the game agree",
      `${both}return META.shards===100&&mlv('purse')===1&&L.wk.rev===C.wk.rev&&C.wk.rev===META.wk.rev||JSON.stringify([META.shards,L.wk.rev,C.wk.rev,META.wk.rev])`);
    await test("Account copy: set up an older account copy at equal lifetime (before a newer purchase here)",
      `const old=localStorage.getItem('test.cloud');if(!buyWork('spare'))return 'buy';localStorage.setItem('test.cloud',old);return true`);
    await loadCloud();
    await test("Account copy: the older account copy did not undo the newer purchase, and was replaced",
      `${both}return mlv('spare')===1&&META.shards===40&&C.ups.spare===1&&C.wk.rev===L.wk.rev||JSON.stringify([mlv('spare'),META.shards,C.ups.spare,C.wk.rev,L.wk.rev])`);
    await test("Account copy: set up an older device copy at equal lifetime (before a newer refund)",
      `META.wk.refund=1;saveMeta();const old=localStorage.getItem(SAVE_KEY);if(wkRefund(META.wk.rev,{spare:1})!=='ok')return 'refund';localStorage.setItem(SAVE_KEY,old);return true`);
    await loadCloud();
    await test("Account copy: the older device copy did not undo the newer refund",
      `${both}return mlv('spare')===0&&META.shards===100&&L.ups.spare===undefined&&L.wk.rev===C.wk.rev||JSON.stringify([mlv('spare'),META.shards,L.ups,L.wk.rev,C.wk.rev])`);
    await test("Account copy: set up an account copy with more lifetime earnings",
      `const C=JSON.parse(localStorage.getItem('test.cloud'));C.shards+=50;C.total+=50;C.wk.rev=1;localStorage.setItem('test.cloud',JSON.stringify(C));return true`);
    await loadCloud();
    await test("Account copy: more lifetime earnings wins as a whole snapshot, never added",
      `${both}return META.shards===150&&META.total===170&&L.shards===150&&C.shards===150||JSON.stringify([META.shards,META.total,L.shards,C.shards])`);
    console.log("BLOOD_STATS",JSON.stringify(await p.evaluate(()=>globalThis.__BBI_BLOOD||null)));
    const failed = results.filter((r) => !r[1]);
    console.log(`\n${results.length - failed.length} of ${results.length} passed`);
    for (const f of failed) console.log("FAILED:", f[0], f[2]);
    assert.deepEqual(errors, []);
    assert.equal(failed.length, 0);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

