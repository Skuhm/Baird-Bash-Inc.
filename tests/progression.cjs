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
                .replace("function guestNext(p2) {",
                  "window.campaignTest={S,freshB,guestNext,guestChoose,okBuild,buildB,rbSave,rbLoad};function guestNext(p2) {")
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
      `newRun(1);g.bl={hot:3};g.fams=['ember'];g.charms=['blaze'];showPick('level',powerChoices(true));return $('pickTitle').textContent.toLowerCase().includes('evolve') && $('cards').textContent.includes('Wildfire')`,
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

    const campaign = (name,body) => test(name,`
      META.ups={_insp:1};newRun(1);RP.s=101;g.ui=null;g.insp=null;g.bl={};g.fams=[];g.charms=Array(5).fill(null);
      const equip=(...ids)=>{g.charms=ids.concat(Array(Math.max(0,SLOTS-ids.length)).fill(null))};
      const foe=()=>{const e=spawnEnemy('grub',0,0,0);e.spawnT=0;e.hp=e.maxHp=10000;return e};
      const hit=(e,src='slash',fin=false)=>strike(e,src,1,0,0,0,{fin});
      ${body}`);
    await campaign('Full row, reroll, trade, decline and flexible capacity',`
      equip('whet','prism','brawn','eye','tinder');g.p.dice=1;
      const gold=g.gold,row=g.charms.join();
      if(placeCharm('tag')!==-1||SLOTS!==5)return false;
      showPick('charm',pickList('charm'));if(!rerollPick())return false;
      choose(0);if(g.pickKind!=='trade'||g.choices.length!==4||rerollPick())return false;
      choose(3);if(g.ui||g.charms.join()!==row||g.gold!==gold)return false;
      showPick('charm',[CH.tag]);choose(0);
      for(let k=0;k<2;k++)choose(2);
      const price=sellValue('tinder');
      if(!g.choices.every(c=>tradeCard(c.id)?.name===c.name))return false;
      choose(0);if(g.charms[4]!=='tag'||g.gold!==gold+price||g.ui)return false;
      SLOTS=9;g.charms.length=9;
      return placeCharm('ripple')===5 && emptySlots()===3 && SLOTS===9`);
    await campaign('Full shop rejects purchase, sale allows it',`
      equip('coal','eye','mirror','whet','piggy');g.gold=40;
      openShop();shopTab('ch');g.stock=[{t:'charm',id:'tinder'}];renderShop();
      if(!$('forSale').firstChild.disabled||buy(0)||g.gold!==40)return false;
      const expected=40+sellValue('whet')-itemCost(g.stock[0]);
      tapSlot(3);sellSel();return buy(0)&&g.charms[3]==='tinder'&&g.gold===expected&&SLOTS===5`);
    await campaign('Tinder, Live Rounds and Tag count direct hits only',`
      equip('tinder','rounds','tag');const e=foe();
      for(let i=0;i<3;i++)hit(e,'shot');
      if(e.shock!==1||e.burn)return false;
      hit(e,'multi',true);if(e.markT||e.burn)return false;
      hit(e,'slash',true);return e.burn===1&&e.markP===.15&&e.markT===2`);
    await campaign('Ripple, Deep Water, High Tide and bounded Echo Chamber',`
      equip('ripple','deepwater','hightide','chamber');const e=foe();hit(e,'shot');hit(e,'shot');
      if(g.echoes.length!==1)return false;
      updateEchoes(.2);if(g.echoes.length||g.last.base!==.75)return false;
      g.clean=13;if(multiChance(e)!==.2)return false;gotHit();if(multiChance(e)!==0)return false;
      g.soak=8;g.bl={riptide:3};if(multiChance(e)!==.85)return false;
      let extra=false;
      for(let i=0;i<50;i++){hit(e);if(g.echoes.length===2)extra=true;updateEchoes(.3);if(g.echoes.length)return false}
      equip();return extra&&multiChance(e)===.6`);
    await campaign('Kiln, Slow Burn and Bellows ticks',`
      equip('kiln','slowburn','bellows');const e=foe();
      for(let i=0;i<7;i++)addStatus(e,'ember');
      if(e.burn!==3||e.burnT!==6)return false;
      g.syn.kiln=59;const q=foe();addStatus(q,'ember');kill(q,false);
      let doubled=false,normal=false;
      for(let i=0;i<50;i++){const hp=e.hp;addStatus(e,'ember');updateStatus(e,.5);
        if(hp-e.hp===20)doubled=true;else if(hp-e.hp===10)normal=true;else return false}
      return doubled&&normal&&g.syn.kiln===60`);
    await campaign('Grudge, Lingering Mark and Cutthroat',`
      equip('linger','tag','cutthroat');const e=foe(),q=foe();
      hit(e,'slash',true);updateStatus(e,2);if(e.markT!==1)return false;
      updateStatus(e,1);if(e.markT>0)return false;
      equip('grudge','linger','tag','cutthroat');hit(e,'slash',true);updateStatus(e,20);
      if(e.markP!==.30||!(e.markT>0))return false;
      hit(q,'slash',true);if(e.markT>0||!q.heldMark)return false;
      g.syn.cutthroat=19;kill(q,false);const x={marked:true,mult:1};CH.cutthroat.fn(x);
      return x.mult===1.4&&g.syn.cutthroat===20`);
    await campaign('Overcharge, Feedback and Battery expire once',`
      equip('overcharge','battery','feedback');const e=foe();g.syn.battery=99;
      for(let i=0;i<7;i++)addStatus(e,'volt');
      if(e.shock!==5||e.shockT!==2)return false;
      for(let i=0;i<5;i++)updateStatus(e,.5);
      return !e.shock && g.syn.battery===100 && 10000-e.hp===10.5+5*11.5`);
    await campaign('All definitions enforce grant caps and block stale buys',`
      for(const b of [...Object.values(PW),...BOOSTS]){
        g.bl[b.id]=b.max-1;
        if(!gainPower(b.id)||gainPower(b.id)||lv(b.id)!==b.max||canTake(b))throw Error(b.id);
      }
      if(powerChoices(false).length||powerChoices(true).length)return false;
      g.gold=100;g.ui='shop';g.stock=[{t:'power',id:'hot'}];if(buy(0)||g.gold!==100)return false;
      g.bl.hot=12;return lv('hot')===3&&swChestItem(false)==='+15 HP'`);
    await campaign('Capped Trial levels, evolution after swap and exhausted level refund',`
      g.bl={hot:2};g.fams=['ember'];const gold=g.gold;
      equip('tinder','tag','ripple','rounds','prism');
      pickBoost(0,2);showPick('level',[PW.hot]);choose(0);
      if(g.gold!==gold+16||lv('hot')!==3||g.pickUp)return false;
      g.queue=['level'];if(openNextPick()||g.gold!==gold+24)return false;
      showPick('charm',[CH.blaze]);choose(0);choose(1);
      const cards=pickList('level');if(cards.length!==1||cards[0].id!=='wildfire')return false;
      showPick('level',cards);choose(0);return lv('wildfire')===1&&!pickList('level').length`);
    await campaign('Separate campaign builds survive row serialization and mixed status ownership',`
      equip('slowburn','kiln','tinder','tag','chamber');g.syn.kiln=30;
      const leader=g.p,other=newPlayer(),e=foe();
      leader.B={};bSave(leader.B);g.curB=leader.B;
      other.B=JSON.parse(JSON.stringify(leader.B));g.ps.push(other);
      addStatus(e,'ember');
      withP(other,()=>{equip('overcharge','battery');g.syn.battery=50;addStatus(e,'volt');gainPower('hot')});
      const hp=e.hp;updateStatus(e,.5);
      const ok=hp-e.hp===7.5&&other.B.syn.battery===51&&!g.syn.battery&&!lv('hot')&&other.B.bl.hot===1&&hasCharm('tag');
      g.ps.pop();g.curB=null;delete leader.B;return !!ok`);
    await campaign('All family charms can drop and starter indices stay stable',`
      if(CAMPAIGN_CHARMS.length!==39||new Set(CAMPAIGN_CHARMS.map(c=>c.id)).size!==39)return false;
      const found=new Set();
      for(let n=0;n<800;n++)for(const c of charmChoices(3,[]))found.add(c.id);
      if(found.size!==39||CAMPAIGN_CHARMS[0].id!=='whet'||CAMPAIGN_CHARMS[22].id!=='apex')return false;
      META.ups={charm:1,_insp:1,_charm:24};newRun(1);
      return g.charms[0]==='tinder'&&FAMILY_CHARMS.every(c=>FAM[c.fam]&&c.cost>0)`);
    await campaign('Rollback restores pending trade, gold and trigger counters',`
      const {rbSave,rbLoad}=window.campaignTest;
      equip('whet','eye','tag','tinder','ripple');g.syn.tinder=3;
      showPick('charm',[CH.battery]);choose(0);
      const gold=g.gold, snapshot=rbSave();
      choose(0);g.syn.tinder=0;
      if(g.gold<=gold||g.charms[0]!=='battery')return false;
      rbLoad(snapshot);
      if(g.pickKind!=='trade'||g.gold!==gold||g.charms[0]!=='whet'||g.syn.tinder!==3)return false;
      choose(0);return g.charms[0]==='battery'&&g.gold===gold+sellValue('whet')`);
    await campaign('Status durations at 60 frames per second',`
      equip('slowburn','overcharge','feedback','battery');const e=foe(),hp=e.hp;
      addStatus(e,'volt');addStatus(e,'ember');
      for(let i=0;i<360;i++)updateStatus(e,1/60);
      return !e.shock&&!e.burn&&hp-e.hp===33&&g.syn.battery===4`);
    await campaign('Co-op guest swap, stale input and restored capacity',`
      const {S,freshB,guestNext,guestChoose,okBuild,buildB}=window.campaignTest;
      const other=newPlayer(),h=g.p,role=S.role;
      h.B={};bSave(h.B);g.curB=h.B;
      other.B=freshB();other.B.charms=['tinder','ripple','brawn','after','rounds'];
      other.nx={gq:['charm'],gpick:null};g.ps.push(other);
      try {
        S.role='host';guestNext(other);
        const first=other.nx.gpick, id=first.l[0].id;guestChoose(other,0,first.n);
        const second=other.nx.gpick;
        if(second.k!=='trade'||g.ui||g.charms.some(Boolean))return false;
        guestChoose(other,0,first.n);if(other.nx.gpick!==second)return false;
        guestChoose(other,0,second.n);
        if(other.nx.gpick||other.B.charms[0]!==id||other.B.slots!==5)return false;
        const ch=other.B.charms.concat('whet','eye');
        other.B.syn.kiln=30; const packet=JSON.parse(JSON.stringify(buildB({pl:other})));
        withP(other,()=>okBuild({...packet,bl:{hot:100},ch}));
        return other.B.syn.kiln===30&&other.B.slots===7&&other.B.charms[6]==='eye'&&other.B.bl.hot===3&&SLOTS===5&&!lv('hot');
      }finally{S.role=role;g.ps.pop();g.curB=null;delete h.B}
    `);
    await campaign('Capped build vs late Keeper and Chairman with fresh and max Workshop',`
      for(const full of [false,true])for(const final of [false,true]){
        META.ups=full?Object.fromEntries(WORK.map(w=>[w.id,w.max])):{};
        META.ups._insp=1;newRun(1);g.stage='floor';g.areasDone=runPool().slice(0,final?8:7);
        if(final)enterFinal();else enterBoss();
        equip('ripple','tag','tinder','rounds','overcharge');
        for(const id of ['hot','riptide','step','searing'])for(let i=0;i<6;i++)gainPower(id);
        const e=final?fbBoss():boss();e.spawnT=0;e.st='walk';const hp=e.hp;
        for(let i=0;i<100;i++){hit(e,i%4===0?'shot':'slash',i%3===2);updateEchoes(.25);updateStatus(e,.25)}
        if(!(e.hp<hp&&e.hp>=hp*(final?.75:.655))||lv('step')!==3||g.echoes.length)return false;
      }
      return true`);
    await p.setViewportSize({width:390,height:844});
    await ev("(()=>{META.ups={_insp:1};newRun(1);g.charms=['whet','eye','after','coal','piggy'];showPick('charm',[CH.battery])})()");
    await p.locator('#cards button').first().click();
    await p.locator('#cards button').filter({hasText:'More slots'}).click();
    await p.locator('#cards button').filter({hasText:'Sell Afterimage'}).click();
    assert(await ev("g.charms[2]==='battery'&&!g.ui&&SLOTS===5"));
    console.log("Mobile reward swap",true);
    await p.setViewportSize({width:1280,height:800});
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
    await test("Every world map route can reach the Chairman",`
      const all=runPool(),seen=new Set();
      if(all.length!==8||!all.every(id=>ROUTE_BANDS.some(b=>b.ids.includes(id))))return false;
      function walk(done){
        const next=routeChoices(done),n=done.length;
        if(n===8){
          if(next.join()!=='final')throw Error('Final gate');
          seen.add(done.join());return;
        }
        if(next.length!==(n<2?3:n<5?6:8)-n||next.includes('final'))throw Error('Dead end');
        for(const id of next){if(done.includes(id))throw Error('Repeat');walk([...done,id])}
      }
      walk([]);return seen.size===864`);
    await test("Workshop refund preview leaves saved ranks alone",`
      META.ups={vigor:3,edge:2};META.shards=11;
      const prior=JSON.stringify(META);
      renderWorkshop();
      for(const f of $('refundRows').querySelectorAll('select')){f.value='2';f.onchange()}
      return $('refundResult').textContent.includes('31 shards back · 42 available')&&JSON.stringify(META)===prior`);
    await p.setViewportSize({width:390,height:844});
    await ev("(()=>{toMenu();META.ups={_insp:1}})()");
    await p.locator('#routeToggle').check();
    await p.locator('#title [data-lv="1"]').click();
    await ev('update(.02)');
    const map=p.locator('#routeMap');
    await map.waitFor({state:'visible',timeout:3000});
    if(process.env.CAPTURE)await p.screenshot({path:'map.png'});
    await map.locator('[data-zone=final]').click();
    assert(await map.locator('#routeGo').isDisabled());
    await map.locator('[data-zone=bullet]').click();
    const lengths=await ev('JSON.stringify(g.route.lengths)');
    await map.locator('#routeShop').click();
    await ev('leaveShop();update(.02)');
    assert.equal(await ev('JSON.stringify(g.route.lengths)'),lengths);
    await map.locator('#routePause').click();
    await ev('resumeGame()');
    await map.locator('#routeGo').click();
    await test('Mobile map shop, pause and entry',`
      for(let i=0;i<46;i++)update(1/60);
      return g.area==='bullet'&&g.areaRoom===0&&g.areaPlan.length===g.route.lengths.bullet+1&&heatNow()===1`);
    await p.setViewportSize({width:1280,height:800});
    await ev("$('routeToggle').checked=false");
    await test("Classic crossroads still available",`
      META.ups={_insp:1};startGame(1);update(.02);
      return !g.route && g.scene==='hub'&&!g.ui && g.doors.length>=1 && g.doors.length<=3`);
    // Script outcomes to verify progression independently of player skill.
    for(const [seed,losses] of [[31,false],[89,true]]){
      const row=await ev(`(()=>{
        META.ups={_insp:1};RW.s=RP.s=${seed};newRun(1,null,true);
        const loss=${losses},bank=META.shards;
        const settle=()=>{for(let n=0;n<48&&g.trans>0;n++)update(1/60)};
        const claim=()=>{
          for(let n=0;n<20;n++){
            if(!g.ui&&!openNextPick())return;
            if(g.ui!=='pick')throw Error(g.ui);
            choose(g.pickKind==='trade'?g.choices.length-1:0);
          }
          throw Error('Stuck reward');
        };
        let rooms=0,minis=0,failed=0,expected=0;
        for(let z=0;z<=8;z++){
          update(1/60);
          if(g.ui!=='routeMap'||g.areasDone.length!==z)throw Error('Missing map '+z+' '+g.scene+' '+g.ui);
          const options=routeChoices(g.areasDone);
          if(z){
            selectRoute(g.areasDone[z-1]);travelRoute();
            if(g.trans>0||g.ui!=='routeMap')throw Error('Replayed zone');
          }
          const id=loss?options.at(-1):options[0];selectRoute(id);travelRoute();settle();
          if(id==='final'){
            if(!fbBoss()||heatNow()!==3)throw Error('Chairman');
            areaRoomEnd(true);expected+=6;areaNext();settle();break;
          }
          let normal=0;
          for(let n=0;n<9;n++){
            if(g.scene==='boss'){
              bossDie(boss());g.winT=.001;update(.02);claim();update(.02);settle();expected+=5;break;
            }
            const area=g.scene==='area',major=area&&g.areaRoom===3&&!g.mini;
            if(major)expected+=6;
            else if(g.mini){minis++;expected+=4}
            else {normal++;rooms++}
            const fail=loss&&!major&&!g.mini&&normal===1;
            if(fail)failed++;
            else if(!major&&!g.mini)expected+=2;
            if(area)areaRoomEnd(!fail);else roomEnd(!fail);
            claim();
            if(area)areaNext();else openExit();
            if(major){settle();break}
            if(!g.rdoors?.length)throw Error('No exit '+id+' '+n);
            takeDoor(g.rdoors[0]);settle();
          }
          if(normal!==g.route.lengths[id])throw Error('Room count '+id+' '+normal+' vs '+g.route.lengths[id]);
        }
        return {rooms,minis,failed,expected,earned:g.runShards,saved:META.shards-bank,mode:g.mode}
      })()`);
      console.log("Scripted campaign",seed,row);
      assert.equal(row.mode,'win');assert.equal(row.minis,8);assert.equal(row.failed,losses?8:0);
      assert.equal(row.expected,row.earned);assert.equal(row.saved,row.earned);
    }
    await test('A lost run retains only the shards already earned',`
      META.ups={_insp:1};const bank=META.shards,won=META.wins,played=META.runs;
      newRun(1,null,true);update(.02);selectRoute('crawl');travelRoute();
      for(let i=0;i<45;i++)update(1/60);
      roomEnd(true);openNextPick();choose(0);openExit();takeDoor(g.rdoors[0]);
      for(let i=0;i<45;i++)update(1/60);
      g.p.hp=1;roomEnd(false,'Lost room');
      for(let i=0;i<180&&g.mode==='play';i++)update(1/60);
      const save=loadLocal();
      return g.mode==='lose'&&save.shards===bank+2&&save.runs===played+1&&save.wins===won`);
    if(process.argv.includes('--benchmark')){
      await p.reload();
      // Sample actual door rewards without simulating combat. No shops, starting charm or failed rooms.
      const opportunities=await ev(`(()=>{
        META.ups={_insp:1};newRun(1);const sample=[];
        for(let seed=1;seed<=1000;seed++){
          RW.s=seed;g.roomsWon=0;g.masts=[];let possible=0,first=0;
          g.stage='floor';g.practice=null;
          for(const area of runPool()){
            const n=rollLen(),crawl=area===CRAWL;
            g.area=crawl?null:area;g.scene=crawl?'room':'area';
            g.areaPlan=withMini(areaPlan(n));g.crawlLen=n;g.miniDone=false;
            for(let step=0;step<g.areaPlan.length;step++){
              g.areaStep=step;g.mini=g.areaPlan[step]===4;
              g.miniDone=g.miniDone||g.mini;
              g.step=step-Number(g.miniDone);g.areaRoom=g.mini?3:g.areaPlan[step];
              rollNextDoors();
              const rewards=g.nextDoors.map(d=>d.reward);
              possible+=Number(rewards.includes('charm'));first+=Number(rewards[0]==='charm');
              g.roomsWon++;
            }
            if(!crawl)g.roomsWon++;
          }
          sample.push([possible,first]);
        }
        return [0,1].map(k=>({average:sample.reduce((s,r)=>s+r[k],0)/sample.length,
          filled:sample.filter(r=>r[k]>=5).length,overflow:sample.filter(r=>r[k]>5).length}));
      })()`);
      console.log('Charm door estimates out of 1000, prioritize vs first door', opportunities);
    }
    if(process.argv.includes("--bosses")){
      // Feed inputs to the regular simulation. Each fight starts with the same capped powers.
      for(const id of ['keeper','chairman'])for(const upgraded of [false,true])for(const damage of [false,true]){
        await p.reload();
        const rows=await ev(`(()=>{
          const rows=[];
          for(let seed=1;seed<=3;seed++){
            META.ups=${upgraded}?Object.fromEntries(WORK.map(w=>[w.id,w.max])):{};
            META.ups._insp=1;RW.s=RP.s=seed;newRun(1);g.t=0;RW.s=RP.s=seed;g.stage='floor';
            const last='${id}'==='chairman';
            g.areasDone=last?runPool():runPool().filter(k=>k!==CRAWL);
            if(last)enterFinal();else enterBoss();
            g.charms=${damage}?['crow','eye','apex','giant','prism']:['tinder','ripple','rounds','tag','blaze'];
            for(const k of ['hot','riptide','step','searing','wire','chain','flash','quick','long'])
              for(let n=0;n<3;n++)gainPower(k);
            const e=last?fbBoss():boss(),p=g.p;
            let ticks=0;
            while(ticks<60*120&&!e.dead&&!p.dead){
              const hold=!last&&e.shield&&g.zone&&!g.zone.off;
              const target=hold?g.zone:last&&e.linked&&fbLinks(e).length?fbLinks(e)[0]:e;
              const dx=target.x-p.x,dz=target.z-p.z,d=Math.hypot(dx,dz)||1;
              const aim=hold?(d>.5?1:0):d>1.7?1:.15, evade=!hold&&ticks%120>96;
              Object.assign(input,{moveX:(evade?-dz:dx*aim)/d,moveY:(evade?dx:dz*aim)/d,
                attack:d<2.2&&ticks%12===0,shoot:d>=2.2,dash:!hold&&ticks%120===100});
              update(1/60);ticks++;
            }
            Object.assign(input,{moveX:0,moveY:0,attack:false,shoot:false,dash:false});
            rows.push([seed,e.dead?'win':p.dead?'loss':'timeout',Math.round(ticks/6)/10,Math.max(0,Math.round(100*e.hp/e.maxHp)),e.maxHp,e.phase]);
          }
          return rows;
        })()`);
        assert(rows.every(r=>r[2]>0&&Number.isFinite(r[3])&&r[3]<=100));
        console.log(id,upgraded?'full':'fresh',damage?'damage':'family',JSON.stringify(rows));
      }
    }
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
