// Run from the repo root with Node, playwright, Chromium and three@0.128.0.
// node tests/progression.cjs [--benchmark]
// CHROMIUM_PATH and THREE_PATH may point to local copies.
// Serve only to an isolated browser context. Drive game time explicitly.
const { chromium } = require("playwright"),
  fs = require("fs"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 800 } }),
      errors = [];
    await p.route("**/*", (r) =>
      r.request().url().includes("three.min.js")
        ? r.fulfill({ path: process.env.THREE_PATH || require.resolve("three/build/three.min.js") })
        : r.request().url() === "http://localhost/"
          ? r.fulfill({
              contentType: "text/html",
              body: fs
                .readFileSync("index.html", "utf8")
                .replace(
                  "requestAnimationFrame(frame);\n\n/* ================= TEST HOOK",
                  "/* ================= TEST HOOK",
                ),
            })
          : r.abort(),
    );
    p.on("pageerror", (e) => {
      console.log(e.message);
      errors.push(e.message);
    });
    const ev = (s) => p.evaluate((s) => window.__T.ev(s), s);
    await p.goto("http://localhost/");
    const test = async (name, s) => {
      let out = await ev("(()=>{" + s + "})()");
      console.log(name, out);
      assert(out === true, name);
    };
    await test(
      "Practice",
      `startPractice('vault',0);areaRoomEnd(true);areaRoomEnd(true);endRun(true);return META.shards===2 && !META.runs && !META.wins && !META.best`,
    );
    await p.reload();
    await test(
      "Persistence",
      `if(META.shards!==2||META.runs)return false;
startPractice('crawl',0);g.roomT=TUNE.clearTime;updateBrawl();if(g.roomWon||g.queue.length||g.p.hp!==80||g.runShards)return false;
startPractice('crawl',0);roomEnd(true);roomEnd(true);if(g.runShards!==2)return false;
startPractice('crawl',4);roomEnd(true);if(g.runShards!==4)return false;
startPractice('crawl',3);bossDie(boss());g.winT=.01;update(.02);return META.shards===13 && !META.runs && !META.wins`,
    );
    await test(
      "Workshop",
      `if(!buyWork('charm')||buyWork('charm')||META.shards!==5)return false;setStart('_redraw',1);return true`,
    );
    await p.reload();
    await test(
      "Second Draw",
      `newRun(1);if(!g.p.firstRoll||g.charms.some(Boolean))return false;
choose(0);showPick('bless',powerChoices(false));const n=g.p.dice;
if(!rerollPick()||g.p.firstRoll||g.p.dice!==n)return false;choose(0);
newRun(1);choose(0);showPick('bless',powerChoices(false));choose(0);if(g.p.firstRoll)return false;
setStart('_charm',1);newRun(1);return !g.p.firstRoll && g.charms[0]==='whet'`,
    );
    await test(
      "All ranks",
      `META.ups={};META.shards=241;META.total=241;
for(const w of WORK){for(let i=0;i<w.max;i++)if(!buyWork(w.id))return false;if(buyWork(w.id))return false}
return META.shards===0 && $('workShards').textContent.includes('23/23')`,
    );
    await p.reload();
    const profiles = await ev(`(()=>{
const full={...META.ups,_charm:CHARMS.findIndex(c=>c.id==='piggy')+1};
return [{},{vigor:5,mend:3,wind:1},full,{...full,_charm:1}].map(ups=>{
META.ups=ups;RW.s=RP.s=42;newRun(1);
const p=g.p, hp=p.hp, cost=itemCost({t:'power'}),hit=e=>calcHit('slash',e,100,{}).dmg;
const hits=[hit({}),hit({mini:true}),hit({boss:true})];
p.hp=30;heal(10);const healed=p.hp-30;p.hp=hp;let count=0;
while(!p.dead && count<30){p.hp-=18;if(p.hp<=0)knockOut();count++}
return [hp,g.gold,cost,hits,healed,count]})})()`);
    assert.deepEqual(profiles, [
      [100, 4, 35, [100, 100, 100], 10, 6],
      [150, 4, 35, [100, 100, 100], 16, 14],
      [150, 34, 28, [130, 175, 175], 16, 14],
      [150, 34, 28, [150, 195, 195], 16, 14],
    ]);
    await test(
      "Field Kit",
      `META.ups={mend:3};newRun(1);g.p.hp=50;g.bl.leech=1;
for(let i=0;i<5;i++)kill(spawnEnemy('grub',0,0,0));if(g.p.hp!==58)return false;
swHeal(g.p,15);if(g.p.hp!==82)return false;g.p.hp=100;smallHeal(g.p,1);return !g.overheal && g.p.hp===100`,
    );
    await test(
      "Career",
      `endRun(false);newRun(1);endRun(true);return META.runs===2 && META.wins===1 && META.best>0`,
    );
    await test(
      "Trap Vault",
      `META.ups={};startPractice('vault',1);const A=curArea();
g.roomT=149;A.update(.01);if(g.roomDone||!A.goal().lbl.startsWith('1s'))return false;
g.roomT=150;A.update(.01);if(!g.roomDone||g.roomWon||g.runShards||g.p.hp!==80)return false;
startPractice('vault',0);g.ad.relic.st=1;g.ad.relic.k=0;g.p.x=0;g.p.z=D-.9;A.update(.01);return g.roomWon&&g.runShards===2`,
    );
    await test(
      "Barrage",
      `startPractice('bullet',0);g.bl={bdash:1};g.charms=[];g.insp=null;
const p=g.p;bh_roll(p,NOCTL);const e=spawnEnemy('grub',p.x,p.z,0);e.hp=999;e.noShove=true;g.enemies=[e];bh_rollStep(p,.01);const hp=e.hp;bh_rollStep(p,.01);return hp<999 && hp===e.hp && g.last.src==='slash'`,
    );
    await test(
      "Crucible",
      `startPractice('crucible',0);g.bl={adren:1};const gold=g.gold,e=spawnFoe('cr_wader',0,0,{delay:0});e.spawnT=0;e.crShovedAt=g.t;damageEnemy(e,999,0,0,0,{src:'shove',dmg:999});return g.adren===1&&g.gold===gold+4&&curArea().dbg().roomKills>0`,
    );
    await test(
      "Drum",
      `startPractice('drum',0);g.bl={backstab:1};g.insp=null;g.charms=[];const e={x:0,z:0,face:0};g.p.x=0;g.p.z=-2;const a=calcHit('slash',e,10,{}).crit;g.p.x=2;g.p.z=0;return a&&!behind(e)`,
    );
    await test(
      "Plunge",
      `startPractice('plunge',0);g.masts=['boots'];g.bl={};const p=g.p,e=spawnEnemy('grub',p.x,p.z,0);e.sy=1;g.enemies=[e];p.sy=1.75;p.ammo=0;shStomp(p,2);return p.ammo===p.ammoMax+2&&g.last.fin`,
    );
    await test(
      "Mothlight",
      `startPractice('swarm',0);g.bl={contag:1,leech:1};g.p.hp=40;const a=spawnEnemy('grub',0,0,0),b=spawnEnemy('grub',.25,0,0);addStatus(a,'ember');kill(a);return b.burn>0&&g.p.hp===41`,
    );
    await test(
      "Trials",
      `startPractice('trials',2);trPactUpdate(12);if(g.ad.pact||g.ad.st!=='fight')return false;
startPractice('trials',2);trPactAccept({P:TR_PACTS.find(p=>p.id==='thin'),x:0,z:0});if(g.p.maxHp!==75)return false;
g.roomT=100;trPactUpdate(.1);if(!g.roomDone||g.roomWon||g.queue.length)return false;curArea().leave();if(g.p.maxHp!==100)return false;
startPractice('trials',2);trPactAccept({P:TR_PACTS.find(p=>p.id==='haste'),x:0,z:0});areaRoomEnd(true);curArea().leave();return g.metaDmg===.25&&!TRS.curse`,
    );
    await test(
      "Boardroom",
      `startPractice('final',3);const e=fbBoss();e.spawnT=0;e.st='walk';for(let i=1;i<=3;i++){for(let j=0;j<12;j++)damageEnemy(e,1e6,0,0,0,null);if(e.hp!==e.maxHp*FB_THR[i-1])return false;fbAi(e,.01);e.st='walk';fbAi(e,.01);if(e.phase!==i+1)return false}return !e.dead`,
    );
    await test(
      "Drum shove",
      `startPractice('drum',0);g.bl={bdash:1};g.insp=null;g.charms=[];const p=g.p,e=dr_spawn('dr_tapper',p.drCx,p.drCz-1,{delay:0});e.hp=999;e.noShove=true;dr_dash(p,[0,-1],{shove:e});return g.last.src==='slash'&&e.hp<999`,
    );
    await test(
      "Plunge exclusions",
      `startPractice('plunge',4);return !canStomp(g.enemies.find(e=>e.big&&e.type==='pl_wisp'))`,
    );
    await test(
      "Charm swap",
      `newRun(1);g.charms=['whet','prism',null,null,null];g.gold=40;openShop();shopTab('ch');if(!$('slotInfo').textContent.includes('150'))return false;tapSlot(0);tapSlot(1);return $('slotInfo').textContent.includes('145')`,
    );
    await test(
      "Area awards",
      `for(const room of [4,3]){startPractice('vault',room);areaRoomEnd(true);areaRoomEnd(true);if(g.runShards!==(room===4?4:6))return false}return true`,
    );
    await test(
      "First offer",
      `newRun(1);g.bl={hot:3};g.fams=['ember'];g.charms=['blaze'];showPick('level',powerChoices(true));return $('pickTitle').textContent.includes('evolve') && $('cards').textContent.includes('Wildfire')`,
    );
    await test(
      "Survival timeout",
      `startPractice('swarm',0);g.roomT=swRooms[0].len;curArea().update(.01);return g.roomWon && g.runShards===2`,
    );
    await test(
      "Blade Dash and Deadeye",
      `startPractice('bullet',0);g.bl={};g.insp=null;g.charms=[];g.masts=['deadeye'];return calcHit('shot',{},100,{}).dmg===130 && calcHit('slash',{},100,{}).dmg===100`,
    );
    await test(
      "Second Wind",
      `META.ups={wind:1,vigor:5};newRun(1);knockOut();if(g.p.hp!==75||g.windLeft)return false;knockOut();return g.p.dead`,
    );
    await test(
      "Chill recovery",
      `newRun(1);for(const rank of [3,6,7]){
g.bl={chill:rank};const e=spawnEnemy('grub',0,0,0);g.enemies=[e];e.stag=.3;chillFoe(e);updateEnemies(.1);
if(Math.abs(e.stag-.27)>1e-6||e.slow!==.7)return false;
e.stag=0;e.st='wind';e.t=.5;updateEnemies(.1);if(Math.abs(e.t-.47)>1e-6)return false;
e.st='walk';const z=e.z;updateEnemies(.1);if(e.z<=z)return false;
}return foeStep({slowT:1,slow:1.1},.1)>0`,
    );

    await test("Creature rigs", `let count=0;
      for(const [plan,P] of Object.entries(CRT.PLANS))for(const kind of Object.keys(P.kinds)){
       for(const size of [.6,1,1.6]){
        const b=CRT.makeBody({plan,kind,height:size,width:size,head:size});
        if(!(b.h>0&&isFinite(b.r)))throw Error(plan+kind);
        for(const pose of ['walk','attack','hurt']){
         CRT.animateBody(b,pose,.2);b.root.updateMatrixWorld(true);
         b.root.traverse(m=>{if(!m.matrixWorld.elements.every(Number.isFinite))throw Error(plan+kind+pose)});
        }
        CRT.disposeBody(b);count++;
       }
      }return count>100`);
    await test("Five slots and honest previews", `newRun(1);
      g.clean=0;g.p.hp=g.p.maxHp;
      return SLOTS===5 && charmPreview(['stand','fresh','hour','thrift'],0)===1 &&
        charmPreview(['thrift'],20)===1.1 && charmPreview(['bully'])===1.35`);
    await test("Evolution paths", `g.bl={hot:2};g.charms.fill(null);
      if(!cardHTML(PW.hot,'level').includes('Wildfire needs Blaze Heart'))return false;
      placeCharm('blaze');if(!cardHTML(PW.hot,'level').includes('eligible after'))return false;
      gainPower('hot');return canTake(PW.wildfire)&&cardHTML(CH.blaze,'charm').includes('eligible after')`);
    await test(
      "Trial prize survives Second Draw",
      `META.ups={_insp:1,charm:1,_redraw:1};newRun(1);
      RW.s=RP.s=76;trPayPrize({id:'thin'});g.queue=['bless'];
      if(!openNextPick()||g.choices.length!==4||!rerollPick()||g.p.firstRoll)return false;
      if(g.choices.length!==4||!$('pickHint').textContent.includes('one extra card'))return false;
      const i=g.choices.findIndex(b=>b.max>=2),b=g.choices[i];if(!b)return false;
      choose(i);return lv(b.id)===2&&!g.queue.length`,
    );
    await test(
      "Crawl door signs and one reward",
      `META.ups={_insp:1};newRun(1);g.stage='floor';g.crawlLen=4;
      enterRoom({kind:'brawl',reward:'bless'});roomEnd(true);
      if(g.runShards!==2||g.queue.length!==1||!openNextPick())return false;
      choose(0);openExit();render();
      if(g.rdoors.length!==3||g.signs.length!==3||g.signs.some(s=>s.el.style.display==='none'))return false;
      const d=g.rdoors.find(d=>d.reward==='charm');takeDoor(d);
      for(let i=0;i<45;i++)update(1/60);
      return g.scene==='room'&&g.step===1&&g.reward==='charm'&&!g.rdoors&&!g.pickUp`,
    );
    await test(
      "Zone door and difficulty curve",
      `newRun(1);startArea('vault',3);
      if(heatNow()!==1||heatNow('mini')!==1.5||heatNow('boss')!==2)return false;
      areaRoomEnd(true);openNextPick();choose(0);areaNext();render();
      if(g.rdoors.length!==2||g.signs.some(s=>s.el.style.display==='none'))return false;
      const d=g.rdoors[0];takeDoor(d);for(let i=0;i<45;i++)update(1/60);
      if(g.areaRoom!==d.design||g.reward!==d.reward||heatNow()<=1)return false;
      g.areaN=runLen();g.twist=null;
      return heatNow()===3&&eSpd()===1.25*TUNE.enemySpeed[g.L]`,
    );
    if (process.argv.includes("--benchmark")) {
      await p.reload();
      const rows = await ev(`(()=>{
const out=[];
for(let s=1;s<=24;s++)for(const profile of ['fresh','survival','max','draw']){
const full=Object.fromEntries(WORK.map(w=>[w.id,w.max]));
META.ups=profile==='fresh'?{}:profile==='survival'?{vigor:5,mend:3,wind:1}:{...full,_charm:1,_redraw:+(profile==='draw')};
META.ups._insp=1;
newRun(1);g.stage='floor';RW.s=RP.s=s;enterRoom({kind:'brawl',reward:null});
const p=g.p,waves=JSON.stringify(g.waves);let frames=0;
while(!g.roomDone&&!p.dead&&frames<5400){
 const d=e=>Math.hypot(e.x-p.x,e.z-p.z);
 const target=g.enemies.filter(e=>!e.dead&&e.spawnT<=0).sort((a,b)=>d(a)-d(b))[0];
 const k=target?d(target):0,mag=k>1?1:k>0?.1:0;
 if(frames%240>180&&target){const u=target.x-p.x,v=target.z-p.z;input.moveX=-v/(k||1);input.moveY=u/(k||1)}else{input.moveX=target?(target.x-p.x)*mag/(k||1):0;input.moveY=target?(target.z-p.z)*mag/(k||1):0;}
 input.attack=k<1.9&&frames%12===0;input.shoot=k>=1.9;input.dash=k>2&&frames%100===0;
 update(1/60);frames++
}
out.push({s,profile,win:g.roomWon,dead:p.dead,hits:g.hitsTaken,t:g.roomT,sh:g.runShards,gold:g.gold,waves});
if(g.roomWon){
  const row=out[out.length-1];openNextPick();
  row.first=g.choices.map(x=>x.id);
  if(profile==='draw'){if(!rerollPick())throw Error('free roll missing');row.second=g.choices.map(x=>x.id)}
}
Object.assign(input,{moveX:0,moveY:0,attack:false,shoot:false});
}
return out})()`);
      for (const row of rows) assert.equal(row.waves, rows.find((o) => o.s === row.s).waves);
      for (const name of ["fresh", "survival", "max", "draw"]) {
        const a = rows.filter((r) => r.profile === name),
          sum = (k) => a.reduce((v, r) => v + Number(r[k]), 0);
        let time = 0,
          earned = 0;
        for (const r of a) {
          time += r.t;
          earned += r.sh;
          if (earned >= 3) break;
        }
        console.log("Room seconds to afford Old Purse from zero", time);
        if (name === "draw")
          console.log(
            "Offers with a new option",
            a.filter((r) => r.second?.some((x) => !r.first.includes(x))).length,
          );
        console.log(
          name,
          "wins",
          sum("win"),
          "deaths",
          sum("dead"),
          "hits",
          sum("hits"),
          "seconds",
          sum("t"),
          "shards",
          sum("sh"),
          "avg gold",
          sum("gold") / a.length,
        );
      }
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
