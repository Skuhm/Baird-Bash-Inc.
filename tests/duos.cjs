// Campaign charm and Duo synergy expansion (BBI-Duo-Design.md, BBI-Duo-Routes.json, BBI-Charm-Progression.md).
// Run from the repo root with Node, playwright, Chromium and three@0.128.0: node tests/duos.cjs
// CHROMIUM_PATH and THREE_PATH may point to local copies. Game time is driven explicitly; nothing waits on frames.
const { chromium } = require("playwright"),
  fs = require("fs"),
  assert = require("node:assert/strict");
const ROUTES = JSON.parse(fs.readFileSync("BBI-Duo-Routes.json", "utf8")).pairs.flatMap((p) => p.builds).map((b) => ({
  id: b.id, openingPowers: b.openingPowers, openingCharms: b.openingCharms, picks: b.picks, row: b.row, evo: b.optionalEvolution,
}));
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  let failed = 0;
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
                .replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK"),
            })
          : r.abort(),
    );
    p.on("pageerror", (e) => { console.log(e.message); errors.push(e.message); });
    const ev = (s) => p.evaluate((s) => window.__T.ev(s), s);
    await p.goto("http://localhost/");
    const test = async (name, s) => {
      let out;
      try { out = await ev("(()=>{" + s + "})()"); } catch (e) { out = "threw " + e.message; }
      console.log(out === true ? "ok  " : "FAIL", name, out === true ? "" : JSON.stringify(out));
      if (out !== true) failed++;
    };
    /* every case starts from a fresh campaign run with an empty build, a still 100 HP fighter at the origin facing +z and no crits */
    const campaign = (name, body) => test(name, `
      const BC=TUNE.baseCrit, pop0=pop, sa0=switchArc;
      try{
        META.ups={_insp:1};newRun(1);RP.s=101;g.ui=null;g.insp=null;g.insps=[];g.masts=[];g.bl={};g.fams=[];g.syn={};
        g.charms=Array(5).fill(null);g.echoes.length=0;for(const e of g.enemies)e.dead=true;g.enemies=[];g.scene='room';
        const p=g.p;Object.assign(p,{x:0,z:0,face:0,hp:100,maxHp:100,dashMax:1,dashCharges:1,dashI:0,dashT:0,lastDash:-9,capF:0,combo:0,
          redBank:0,redUntil:0,redRes:0,gwN:0});
        Object.assign(g,{voltHits:0,roomCharges:0,soak:0,adren:0,metaDmg:0,metaBoss:0,clean:0,chain:0});
        const equip=(...ids)=>{g.charms=ids.concat(Array(Math.max(0,SLOTS-ids.length)).fill(null))};
        const pw=(...ids)=>{for(const id of ids)if(!gainPower(id))throw Error('could not gain '+id)};
        const foe=(x=0,z=0,hp=10000)=>{const e=spawnEnemy('grub',x,z,0);e.spawnT=0;e.hp=e.maxHp=hp;e.cd=99;if(!g.enemies.includes(e))g.enemies.push(e);return e};
        const crit=on=>{TUNE.baseCrit=on?9:-9};crit(false);
        const hit=(e,src='slash',fin=false,o)=>strike(e,src,1,0,0,0,Object.assign({fin},o||{}));
        const lost=e=>Math.round((e.maxHp-e.hp)*1000)/1000;
        const mark=(e,P=0)=>{e.markT=2;e.markP=P;e.markOwner=g.p;return e};
        const chilled=(e,owner=g.p)=>{e.slow=.3;e.slowT=3;e.slowOwner=owner;return e};
        const echo=(e,base,by=g.p)=>{g.echoes.push({e,t:0,base,by});updateEchoes(.01)};
        const words=[];pop=(t,...r)=>{words.push(String(t));return pop0(t,...r)};
        const said=w=>words.filter(t=>t.startsWith(w)).length;
        ${body}
      } finally { TUNE.baseCrit=BC; pop=pop0; switchArc=sa0; }`);

    /* ---------- section 9: the six original Duos reproduce their recorded baselines ---------- */
    await campaign("Original Duos keep their section 9 baselines", `
      const r={},tot=()=>g.enemies.reduce((s,e)=>s+lost(e),0),fresh=()=>{for(const e of g.enemies)e.dead=true;g.enemies=[];g.echoes.length=0;g.bl={};g.fams=[];equip();g.adren=0;g.voltHits=0;p.lastDash=-9};
      for(const st of [0,1]){fresh();equip('ripple','mirror');g.bl={echofin:1,flare:3,downpour:3,chill:1};if(st)g.bl.steam=1;
        const a=foe(0,2);foe(1,2);foe(-1,2);strike(a,'shot',6,0,0,0,{});updateEchoes(.2);r['steam'+st]=Math.round(tot()*10)/10;}
      for(const st of [0,1]){fresh();equip('ripple');if(st)g.bl.snuff=1;const a=foe(0,2,1000);a.hp=160;strike(a,'shot',6,0,0,0,{});updateEchoes(.2);r['snuff'+st]=a.dead;}
      TUNE.baseCrit=BC;for(const st of [0,1]){fresh();if(st)g.bl.overheat=1;g.voltHits=12;r['heat'+st]=Math.round(critChance('shot',null)*100);}crit(false);
      for(const st of [0,1]){fresh();g.bl={step:1};if(st)g.bl.dance=1;const a=mark(foe(0,2));g.adren=5;r['dance'+st]=Math.round(multiChance(a)*100);}
      for(const st of [0,1]){fresh();equip('rounds');g.bl={chill:1,freeze:1};if(st)g.bl.shatter=1;const a=foe(0,2,1000);for(let i=0;i<3;i++)strike(a,'shot',6,0,0,0,{});r['shat'+st]=lost(a)+'/'+(a.frozen||0);}
      for(const st of [0,1]){fresh();equip('ripple');g.bl={overload:3};if(st)g.bl.sstep=1;const a=mark(foe(0,2,1000),.35);p.lastDash=g.t-.5;strike(a,'shot',6,0,0,0,{});updateEchoes(.2);r['ss'+st]=Math.round(lost(a)*10)/10;}
      const want={steam0:99.6,steam1:124.8,snuff0:false,snuff1:true,heat0:5,heat1:35,dance0:0,dance1:30,shat0:'18/0.7',shat1:'48/0',ss0:16.2,ss1:33.2};
      for(const k in want)if(r[k]!==want[k])return r;return true`);

    /* ---------- the six new Duos: the design's test cases ---------- */
    await campaign("Boilover copies one echo to the two nearest foes and spends one burn", `
      g.bl={boilover:1};g.fams=['ember','tide'];
      const a=mark(foe(0,2),.25),n1=foe(1,2),n2=foe(-1.2,2),n3=foe(2,2),n4=foe(0,4.5);foe(5,2);
      a.burn=3;a.burnT=3;a.burnTick=.5;a.burnOwner=p;
      echo(a,32);
      if(lost(a)!==40||lost(n1)!==40||lost(n2)!==40||lost(n3)||lost(n4)||a.burn!==2||n1.burn)return [lost(a),lost(n1),lost(n2),lost(n3),a.burn];
      const s=foe(-6,-3);s.burn=1;s.burnT=3;s.burnTick=.5;s.burnOwner=p;echo(s,5);
      if(s.burn||s.burnT)return 'lone stack not spent';
      const q=foe(6,-3);foe(6.5,-3);q.burn=2;q.burnT=3;q.burnTick=.5;q.burnOwner=newPlayer();echo(q,5);
      return q.burn===2`);
    await campaign("Redline banks missing HP through healing and pays it on the next dash", `
      g.bl={redline:1};p.hp=22;const a=mark(foe(0,2));
      hit(a,'slash',true);if(p.redBank!==78||p.redUntil-g.t!==4)return 'bank '+p.redBank;
      p.hp=60;hit(a,'slash',true);if(p.redBank!==78)return 'smaller bank replaced the larger';
      const b=foe(3,0),c=foe(4,0);p.dashId=(p.dashId||0)+1;dashBegin();dashCross(b);dashCross(c);dashLand();
      if(lost(b)!==78||lost(c)||p.redBank||p.redRes)return [lost(b),lost(c)];
      p.hp=50;hit(a,'slash',true);g.t+=4.1;p.dashId++;dashBegin();dashCross(c);if(lost(c))return 'bank outlived 4s';
      p.hp=100;hit(a,'slash',true);if(p.redBank)return 'full HP stored';
      g.bl.echofin=1;p.hp=22;echo(a,1);if(p.redBank)return 'echo finisher stored';
      const u=foe(-3,3);hit(u,'slash',true);return !p.redBank`);
    await campaign("Ignition spends a crit's shock in one blast", `
      g.bl={ignition:1,chain:1};g.fams=['ember','volt'];
      const a=foe(0,2),b=foe(1,2),c=foe(-1,2),far=foe(0,6);
      a.shock=5;a.shockOwner=p;a.shockT=3;a.shockTick=.5;
      hit(a,'shot');if(a.shock!==5)return 'plain hit spent the stacks';
      crit(true);const a0=lost(a);hit(a,'shot');crit(false);
      if(said('IGNITION')!==1)return 'blasts '+said('IGNITION');
      /* 60 to each victim; Chain's arcs add their own few points but never a second 60 */
      if(lost(b)<60||lost(b)>=100||lost(c)<60||lost(c)>=100||lost(far))return [lost(a)-a0,lost(b),lost(c),lost(far)];
      g.bl={ignition:1};equip('feedback');const d=foe(6,6),e1=foe(6.8,6),e2=foe(5.2,6);d.shock=5;d.shockOwner=p;d.shockT=3;d.shockTick=.5;
      crit(true);hit(d,'shot');crit(false);
      /* the spent shock can't expire into Feedback (the blast's own burn is cleared so only shock could tick) */
      d.burn=d.burnT=0;const d0=lost(d);for(let i=0;i<8;i++)updateStatus(d,.5);
      return lost(e1)===60&&lost(e2)===60&&lost(d)===d0&&!d.shock||[lost(e1),lost(e2),lost(d),d0,d.shock]`);
    await campaign("Low Tide refunds one dash per sweep and never at full charges", `
      g.bl={lowtide:1};p.dashCharges=0;p.combo=2;
      const a=chilled(foe(0,1)),b=chilled(foe(.3,1.15));
      swingHit();if(p.dashCharges!==1||a.slowT>0||!(b.slowT>0)||said('LOW TIDE')!==1)return 'sweep';
      chilled(a);p.dashCharges=1;p.combo=2;swingHit();if(!(a.slowT>0)||!(b.slowT>0))return 'full charges spent a slow';
      p.dashCharges=0;chilled(a);
      p.lastDash=g.t-.3;p.combo=2;swingHit();if(p.dashCharges)return 'refund inside the dash window';
      p.lastDash=g.t-.5;p.dashI=.1;p.combo=2;swingHit();if(p.dashCharges)return 'refund during i-frames';
      p.dashI=0;g.bl.echofin=1;echo(a,1);if(p.dashCharges)return 'echo refunded';
      b.slow=b.slowT=0;chilled(a,newPlayer());p.combo=2;swingHit();if(p.dashCharges)return 'refund from a teammate slow';
      chilled(a);p.combo=2;swingHit();return p.dashCharges===1`);
    await campaign("Reservoir pins chilled shots and one stomp releases them once", `
      g.bl={reservoir:1};const H=[foe(0,3),foe(1,3),foe(-1,3)],t=foe(0,1);
      for(const e of H){chilled(e);hit(e,'shot');hit(e,'shot');}
      if(!H.every(e=>e.pins[seatBit()]===2))return 'pins';
      const h0=H.map(lost);hit(t,'stomp');
      if(H.some((e,i)=>lost(e)-h0[i]!==20)||lost(t)!==1)return [H.map((e,i)=>lost(e)-h0[i]),lost(t)];
      const h1=H.map(lost);hit(t,'stomp');if(H.some((e,i)=>lost(e)!==h1[i]))return 'second stomp repeated the release';
      for(let i=0;i<5;i++)hit(H[0],'shot');if(H[0].pins[seatBit()]!==3)return 'cap';
      const w=foe(4,4);hit(w,'shot');return !(w.pins&&w.pins[seatBit()])`);
    await campaign("Switchboard arcs to every marked foe in range, or back into a lone mark", `
      g.bl={switchboard:1,cap:1};g.fams=['shade','volt'];p.capF=1;
      const a=foe(0,2),M=[mark(foe(1,2)),mark(foe(-1,2.5)),mark(foe(2,3))],u=foe(3.6,2);
      strike(a,'slash',50,0,0,0,{});if(lost(a)!==100||M.some(e=>lost(e)!==50)||lost(u))return [lost(a),M.map(lost),lost(u)];
      for(const e of g.enemies)e.dead=true;
      const lone=mark(foe(0,-3));p.capF=1;strike(lone,'slash',50,0,0,0,{});if(lost(lone)!==150)return 'return '+lost(lone);
      const c=foe(-4,-4),m=mark(foe(-3,-4)),near=foe(-4.4,-4.2);p.capF=1;strike(c,'slash',50,0,0,0,{});
      return lost(m)===50&&lost(near)===50`);

    /* ---------- the twelve synergy charms ---------- */
    await campaign("Wick, Backdraft, Ash Brand and Pallbearer", `
      equip('wick');g.bl={boilover:1};const a=foe(0,2),b=foe(1,2);
      echo(a,10);if(lost(b)!==10||a.burn)return 'wick fuel';echo(a,10);if(lost(b)!==10)return 'wick twice';
      for(const e of g.enemies)e.dead=true;g.bl={};
      equip('backdraft');let x=foe(0,2),y=foe(.8,2.6),z=foe(3,3);for(let i=0;i<5;i++)addStatus(x,'ember');
      hit(x,'stomp');if(lost(x)!==61||lost(y)!==60||lost(z)||x.burn)return [lost(x),lost(y)];
      equip('backdraft','slowburn');x=foe(-5,0);for(let i=0;i<3;i++)addStatus(x,'ember');hit(x,'stomp');if(lost(x)!==73)return 'slow burn '+lost(x);
      equip('ashbrand');x=foe(5,5);addStatus(x,'ember');addStatus(x,'ember');if(x.markT>0)return 'early mark';
      addStatus(x,'ember');if(!(x.markT>0)||x.markP!==.15)return 'ash';x.markT=0;x.burn=0;for(let i=0;i<3;i++)addStatus(x,'ember');if(x.markT>0)return 'ash twice';
      equip('pall');x=mark(foe(-5,5,5));y=foe(-4,5);z=foe(-1,5);strike(x,'slash',10,0,0,0,{});
      return x.dead&&y.burn===2&&!z.burn&&!lost(y)`);
    await campaign("Hot Wire, Pilot Light, Hailstone and Tracer", `
      equip('hotwire');const a=foe(0,1);addStatus(a,'ember');p.combo=2;let h=lost(a);swingHit();if(lost(a)-h!==TUNE.base[2]+8)return 'hot wire '+(lost(a)-h);
      h=lost(a);p.combo=0;swingHit();if(lost(a)-h!==TUNE.base[0])return 'hot wire off the third';
      a.burn=0;p.combo=2;h=lost(a);swingHit();if(lost(a)-h!==TUNE.base[2])return 'hot wire without burn';
      equip('pilot');let x=foe(4,4);addStatus(x,'volt');if(x.burn!==2)return 'pilot';addStatus(x,'volt');if(x.burn!==2)return 'pilot twice';
      equip('hailstone');x=foe(-4,4);hit(x,'shot');if(lost(x)!==1)return 'hail before chill';chilled(x);hit(x,'shot');if(lost(x)!==10||x.shock!==1)return 'hail '+lost(x);hit(x,'shot');if(lost(x)!==11)return 'hail twice';
      equip('tracer');x=foe(-4,-4);hit(x,'shot');if(lost(x)!==1||!(x.markT>0))return 'tracer';x.markT=0;hit(x,'shot');return !(x.markT>0)`);
    await campaign("Ballast, Cold Read, Ground Wire and Rebound", `
      equip('ballast');let a=foe(0,2),b=foe(1,2.5),c=foe(4,2);b.slow=.9;b.slowT=1;hit(a,'stomp');
      if(!(a.slowT===3&&a.slow>0)||b.slow!==.9||b.slowT!==3||c.slowT||lost(b))return 'ballast';
      for(const e of g.enemies)e.dead=true;
      equip('coldread');a=chilled(foe(1,0));b=foe(2,0);p.dashId=(p.dashId||0)+1;dashBegin();dashCross(a);dashCross(a);dashCross(b);dashLand();
      if(!(a.markT>0)||a.markP!==.15||b.markT>0)return 'cold read';
      for(const e of g.enemies)e.dead=true;
      equip('groundwire');a=foe(1,0);b=foe(4,0);const far=foe(9,0);a.shock=2;a.shockT=3;a.shockTick=.5;a.shockOwner=p;
      /* stacks added during the dash stay for the next cycle; each foe gives its stacks once */
      p.dashId++;dashBegin();addStatus(a,'volt');dashCross(a);dashCross(a);p.x=4;dashLand();
      if(a.shock!==1||lost(b)!==12||lost(far)||said('GROUND WIRE')!==1)return ['wire',a.shock,lost(b)];
      p.x=-6;p.dashId++;dashBegin();p.gwN=0;dashLand();if(said('GROUND WIRE')!==1)return 'empty release';
      p.x=0;for(const e of g.enemies)e.dead=true;
      equip('ripple','rebound');a=foe(0,2,1);b=mark(foe(1,2));c=foe(1.2,2.3);
      hit(a,'shot');updateEchoes(.2);return a.dead&&lost(b)===1&&!lost(c)&&!g.echoes.length&&said('REBOUND')===1`);

    /* ---------- offers ---------- */
    await campaign("Duos and synergy charms are offered only with a working trigger", `
      const ok=id=>canTake(PW[id]),r=[],fresh=()=>{g.bl={};g.fams=[];equip();};
      fresh();pw('flare','splash');r.push(ok('steam'),!ok('boilover'));equip('ripple');r.push(ok('boilover'));
      fresh();pw('hot','adren');r.push(!ok('redline'));equip('tag');r.push(ok('redline'));
      fresh();equip('tag');pw('flare','overload');r.push(!ok('ignition'),!ok('overheat'));equip('tag','rounds');r.push(ok('ignition'),!ok('overheat'));pw('wire');r.push(ok('overheat'));
      fresh();pw('riptide','adren');r.push(!ok('lowtide'),ok('dance'));equip('ballast');r.push(ok('lowtide'));
      fresh();equip('tag');pw('riptide','overload');r.push(!ok('reservoir'),!ok('shatter'));equip('tag','ballast');r.push(ok('reservoir'));
      fresh();pw('cap','adren');r.push(!ok('switchboard'));equip('tag');r.push(ok('switchboard'));
      fresh();pw('splash','chill','wire');r.push(!ok('shatter'));pw('freeze');r.push(ok('shatter'));
      fresh();pw('splash','chill','first');r.push(!ok('exec'));equip('coldread');r.push(ok('exec'));
      fresh();const seen=new Set();for(let i=0;i<400;i++)for(const c of charmChoices(3,[]))seen.add(c.id);
      r.push(!['wick','backdraft','ashbrand','pall','hotwire','pilot','coldread','rebound','hailstone','groundwire'].some(id=>seen.has(id)),seen.has('ballast'),seen.has('tracer'));
      fresh();pw('flare','riptide','step','wire','chill','cap');seen.clear();for(let i=0;i<800;i++)for(const c of charmChoices(3,[]))seen.add(c.id);
      r.push(seen.size===CAMPAIGN_CHARMS.length);
      fresh();g.versus=null;return r.every(Boolean)||r.map((v,i)=>v?0:i).filter(Boolean)`);
    await campaign("Selling a trigger warns which owned rewards go quiet", `
      pw('flare','riptide','boilover');equip('wick','whet');
      if(saleWarn('whet')||saleWarn('wick'))return 'false warning';
      g.bl={flare:1,splash:1,boilover:1};g.fams=['ember','tide'];equip('ripple','wick');
      const w=saleWarn('ripple');return /Boilover/.test(w)&&/Wick/.test(w)&&/until you find another source/.test(w)`);
    await campaign("Duo cards pick a family pair evenly, then the pair's unseen Duo", `
      const n={},runs={};for(const k of FAM_PAIRS){n[k]=0;runs[k]=[];}
      for(let i=0;i<1200;i++){const D=pickDuo(DUOS);duoSeenMark([D]);n[D.pair]++;runs[D.pair].push(D.id);}
      if(FAM_PAIRS.length!==6||DUOS.length!==12||!FAM_PAIRS.every(k=>DUOS.filter(d=>d.pair===k).length===2))return 'pairs';
      if(Object.values(n).some(v=>v<140||v>260))return n;
      for(const k of FAM_PAIRS)for(let i=0;i+1<runs[k].length;i+=2)if(runs[k][i]===runs[k][i+1])return 'repeat in '+k;
      g.syn.duoSeen={};const only=DUOS.filter(d=>d.id==='steam');for(let i=0;i<5;i++)if(pickDuo(only).id!=='steam')return 'single';
      return true`);

    /* ---------- the 18 routes ---------- */
    const routes = JSON.stringify(ROUTES);
    await campaign("All 18 build routes are legal in order and keep their evolutions", `
      const ROUTES=${routes},held=()=>POWERS.concat(DUOS).filter(P=>lv(P.id)).length,out={};
      for(const R of ROUTES){
        g.bl={};g.fams=[];g.syn={};equip();const bad=[];
        const take=(id,why)=>{const P=PW[id];if(!P)return bad.push(why+' '+id+' missing');
          if(!canTake(P))bad.push(why+' '+id+' blocked');if(P.rule&&held()<3)bad.push(why+' '+id+' early');if(!gainPower(id))bad.push(why+' '+id+' gain')};
        for(const id of R.openingPowers)take(id,'open');
        for(const id of R.openingCharms){if(!charmWorks(CH[id],buildCaps()))bad.push('charm '+id+' dormant');placeCharm(id);}
        for(const id of R.picks)take(id,'pick');
        if(new Set(R.row).size!==R.row.length||R.row.length>SLOTS||SLOTS!==5)bad.push('row');
        equip(...R.row);const caps=buildCaps();
        for(const id of R.row)if(!CH[id]||!charmWorks(CH[id],caps))bad.push('row '+id);
        for(const P of DUOS)if(lv(P.id)&&!duoWorks(P,caps))bad.push('duo '+P.id+' dormant');
        const E=R.evo;
        if(E){if(E.slotInsteadOf){const i=g.charms.indexOf(E.slotInsteadOf);if(i<0)bad.push('swap');else g.charms[i]=E.requiredCharm;}
          for(const id of E.steps)take(id,'step');
          if(lv(E.base)!==E.rank)bad.push('rank');
          const pc=powerChoices(false);if(!pc[0]||pc[0].id!==E.id)bad.push('evolution not offered');
          gainPower(E.id);g.charms[g.charms.indexOf(E.requiredCharm)]=null;
          if(lv(E.id)!==1||canTake(PW[E.id]))bad.push('evolution lost after the sale');}
        if(bad.length)out[R.id]=bad;
      }
      return Object.keys(out).length?out:true`);
    await campaign("All 18 routes fight a pack: their Duos fire, nothing loops or breaks", `
      const ROUTES=${routes};let swN=0;switchArc=(...a)=>{swN++;return sa0(...a)};
      const idle={dash:false,mx:0,mz:0,mag:0};
      const sim=R=>{
        for(const e of g.enemies)e.dead=true;g.enemies=[];g.echoes.length=0;g.bl={};g.fams=[];g.syn={};equip();words.length=0;swN=0;
        Object.assign(p,{hp:100,maxHp:100,dashCharges:1,lastDash:-9,capF:0,redBank:0,redUntil:0,redRes:0,gwN:0,x:0,z:0,face:0});g.adren=g.soak=g.voltHits=0;
        for(const id of R.openingPowers.concat(R.picks))gainPower(id);equip(...R.row);
        const pack=[[0,1.3],[.9,1.7],[-.9,1.7],[0,2.7],[1.6,2.5],[-1.7,2.6]].map(([x,z])=>foe(x,z,4000)),live=()=>g.enemies.filter(e=>!e.dead);
        let n=0;const tick=dt=>{g.t+=dt;updateWorld(dt);for(const e of live())updateStatus(e,dt);updateEchoes(dt);n++;if(g.echoes.length>50)throw Error('echo flood')};
        for(let beat=0;beat<14;beat++){
          TUNE.baseCrit=beat%3===2?9:-9;if(beat===4)p.hp=25;
          if(beat===5||beat===10)foe(.4,2,5);
          for(const e of live())strike(e,'shot',6,0,0,0,{});tick(.2);
          if(beat%4===3)p.capF=1;
          for(let c=0;c<3;c++){p.combo=c;swingHit();tick(.15);}
          const M=live().find(e=>e.markT>0);if(M)strike(M,'slash',TUNE.base[2],0,0,0,{fin:true,third:true,atk:p.atkN=(p.atkN||0)+1});
          const T=live()[0];if(T)strike(T,'stomp',TUNE.stompBase,0,0,0,{});tick(.2);
          Object.assign(p,{dashCharges:Math.max(1,p.dashCharges),dashT:0,x:0,z:-.6,face:0});
          updatePlayer(1/60,{dash:true,mx:0,mz:1,mag:1});for(let i=0;i<30;i++){updatePlayer(1/60,idle);tick(1/60);}
          Object.assign(p,{x:0,z:0,face:0,vx:0,vz:0,kvx:0,kvz:0});
          for(let i=0;i<4;i++)tick(.25);
        }
        TUNE.baseCrit=-9;
        return {dmg:pack.reduce((s,e)=>s+(e.maxHp-Math.max(0,e.hp)),0),nan:g.enemies.some(e=>!isFinite(e.hp)),n};
      };
      const base=sim({openingPowers:[],picks:[],row:[]}).dmg,bad={};
      const sign={boilover:'BOILOVER',redline:'REDLINE',ignition:'IGNITION',lowtide:'LOW TIDE',reservoir:'RESERVOIR',backdraft:'BACKDRAFT',groundwire:'GROUND WIRE',rebound:'REBOUND'};
      for(const R of ROUTES){
        const r=sim(R),miss=[];
        for(const id in sign)if((R.picks.includes(id)||R.row.includes(id))&&!said(sign[id]))miss.push(id);
        if(R.picks.includes('switchboard')&&!swN)miss.push('switchboard');
        if(r.nan||!(r.dmg>base)||miss.length)bad[R.id]={dmg:Math.round(r.dmg),base:Math.round(base),miss};
      }
      return Object.keys(bad).length?bad:true`);

    /* ---------- co-op ---------- */
    await campaign("Co-op: each fighter's pins, slows, shock, burn and Wick stay their own", `
      const leader=g.p,other=newPlayer();leader.B={};bSave(leader.B);g.curB=leader.B;other.B=JSON.parse(JSON.stringify(leader.B));g.ps.push(other);
      Object.assign(other,{x:0,z:0,face:0,hp:100,maxHp:100,dashMax:1,dashCharges:0,dashI:0,lastDash:-9});
      try{
        const kit=()=>{pw('reservoir','lowtide','ignition','boilover');equip('wick');};kit();withP(other,kit);
        if(seatBit(leader)===seatBit(other))return 'seat bits';
        const x=chilled(foe(0,3),leader),t=foe(0,1);hit(x,'shot');hit(x,'shot');withP(other,()=>hit(x,'shot'));
        let h=lost(x);hit(t,'stomp');if(lost(x)-h!==20||x.pins[seatBit(other)]!==1)return 'leader release';
        h=lost(x);withP(other,()=>hit(t,'stomp'));if(lost(x)-h!==10)return 'guest release';
        const y=foe(0,1.2);chillFoe(y,{rank:1,secs:3});withP(other,()=>hit(y,'slash',true));if(other.dashCharges||!(y.slowT>0))return 'guest spent my slow';
        leader.dashCharges=0;hit(y,'slash',true);if(leader.dashCharges!==1)return 'leader refund';
        const z=foe(3,3);withP(other,()=>{addStatus(z,'volt');addStatus(z,'volt')});
        crit(true);hit(z,'shot');if(z.shock!==2)return 'leader spent guest shock';withP(other,()=>hit(z,'shot'));crit(false);if(z.shock)return 'guest ignition';
        const w=foe(-3,3);g.echoes.push({e:w,t:0,base:1,by:leader},{e:w,t:0,base:1,by:other});updateEchoes(.01);
        if(w.wickM!==(seatBit(leader)|seatBit(other)))return 'wick per owner';
        other.hp=30;const m=foe(-3,-3);m.markT=2;m.markOwner=other;withP(other,()=>hit(m,'slash',true));
        return other.redBank===0&&!lv('redline')&&other.B.bl.reservoir===1&&leader.redBank===0;
      } finally { g.ps.pop();g.curB=null;delete leader.B; }`);
    await campaign("Rollback restores pins, banks, Duo history and once-only flags", `
      const {rbSave,rbLoad}=window.campaignTest;g.bl={reservoir:1,redline:1};equip('hailstone','tracer');
      const a=chilled(foe(0,3));hit(a,'shot');g.syn.duoSeen={'ember-tide':['steam']};p.redBank=40;p.redUntil=g.t+3;
      const snap=rbSave();
      hit(a,'shot');hit(a,'shot');p.redBank=0;g.syn.duoSeen={};a.hailM=0;
      rbLoad(snap);const b=g.enemies.find(e=>!e.dead);
      return b.pins[seatBit()]===1&&b.hailM===seatBit()&&b.tracerM===seatBit()&&g.p.redBank===40&&g.syn.duoSeen['ember-tide'][0]==='steam'`);

    /* ---------- guards ---------- */
    await campaign("No trigger loops: everything at once on a pack resolves in bounded work", `
      const dmg0=damageEnemy;let calls=0;
      pw('flare','chain','steam','step','cap','switchboard','boilover','riptide','downpour','overload','ignition','contag','snuff','chill','wire');
      g.bl.echofin=1;equip('pilot','ashbrand','wick','rebound','hailstone');
      const pack=[];for(let i=0;i<8;i++)pack.push(foe(Math.cos(i)*1.5,2+Math.sin(i)*1.5,3000));
      for(const e of pack){e.shock=3;e.shockOwner=p;e.shockT=3;e.shockTick=.5;mark(e,.15);chilled(e);}
      crit(true);let worst=0;
      for(let k=0;k<12;k++){const before=g.voltHits;p.capF=1;const t=pack.find(e=>!e.dead);if(!t)break;
        strike(t,'shot',6,0,0,0,{});updateEchoes(.2);updateEchoes(.2);worst=Math.max(worst,g.voltHits-before);}
      return worst<200&&pack.every(e=>e.dead||isFinite(e.hp))`);
    await campaign("No unintended invulnerability: Low Tide can't chain dashes inside i-frames", `
      g.bl={lowtide:1};const a=foe(0,1);let refunds=0,safe=0,t0=g.t;
      for(let i=0;i<200;i++){
        if(p.dashCharges>0&&p.dashI<=0){p.dashCharges--;p.lastDash=g.t;p.dashI=TUNE.dashIframes;}
        chilled(a);p.combo=2;const c=p.dashCharges;swingHit();if(p.dashCharges>c)refunds++;
        const dt=.05;g.t+=dt;if(p.dashI>0){safe+=Math.min(dt,p.dashI);p.dashI=Math.max(0,p.dashI-dt);}
      }
      return refunds>0&&safe/(g.t-t0)<.7&&!(p.iframe>0)`);

    /* ---------- saves ---------- */
    await campaign("Save compatibility: charm indices, Lucky Start and versus pools are unchanged", `
      const OLD='whet,coal,tally,stand,crow,mirror,piggy,sky,eye,after,prism,hour,bully,fresh,thrift,slip,brawn,giant,blaze,hunt,mixed,clover,apex,tinder,bellows,slowburn,kiln,ripple,chamber,deepwater,hightide,tag,linger,grudge,cutthroat,rounds,feedback,overcharge,battery'.split(',');
      if(CAMPAIGN_CHARMS.slice(0,39).map(c=>c.id).join()!==OLD.join()||CAMPAIGN_CHARMS.length!==51)return 'indices';
      if(CAMPAIGN_CHARMS.slice(39).some(c=>!c.syn||START_CHARM(c)))return 'synergy starters';
      for(let i=0;i<39;i++){if(!START_CHARM(CAMPAIGN_CHARMS[i]))continue;META.ups={charm:1,_insp:1,_charm:i+1};newRun(1);if(g.charms[0]!==OLD[i])return 'lucky '+i;}
      for(let i=40;i<=51;i++){META.ups={charm:1,_insp:1,_charm:i};newRun(1);if(!g.charms[0]||CH[g.charms[0]].syn)return 'synergy lucky '+i;}
      if(CHARMS.some(c=>c.syn)||DUOS.filter(d=>!d.v2).length!==6)return 'versus';
      return true`);
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
  if (failed) { console.log(failed + " failed"); process.exitCode = 1; } else console.log("all passed");
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
