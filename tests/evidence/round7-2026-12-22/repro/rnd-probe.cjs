// R&D link-break probe: dumps the whole hashed state every hash step on both clients, names the first step and fields that differ
"use strict";
const path=require("path"),fs=require("fs");
const file=process.env.BUILD||"/home/user/baird-bash-inc./index.html";
const LAB=process.env.LAB||"/home/user/baird-bash-inc./tests/mw-lab.cjs";
const {setLink,sleep,until,lobbyBtn,rs,J,host,join}=require(LAB);
const RUNS=+(process.env.RUNS||3), CUT=+(process.env.CUT||2000), WAIT=+(process.env.WAIT||0), HE=+(process.env.HE||20);
const settled=P=>rs(P,"Math.min(RS.f, RS.T.conf())");
async function script(pages,body){const F=Math.ceil((Math.max(...pages.map(P=>rs(P,"RS.f")))+60)/4)*4;
 for(const P of pages)P.ev(`(()=>{const A=window.__RB.atF=window.__RB.atF||{},prev=A[${F}];A[${F}]=()=>{if(prev)prev();{${body}}};})()`);
 await until(()=>pages.every(P=>settled(P)>F+4),60000,"script");return F;}
async function calm(pages,n){const F=Math.max(...pages.map(P=>rs(P,"RS.f")))+(n||40);await until(()=>pages.every(P=>settled(P)>F),60000,"calm");}
async function picks(pages){for(let k=0;k<60;k++){let any=false;for(const P of pages){if(rs(P,"RS.cq.length")){any=true;continue;}
 const c=J(P,"(()=>{const lp=RS.lp;if(!lp||lp.dead)return null;if(lp===g.p)return g.ui==='pick'&&g.choices&&g.choices.length?['k',0,g.pickSer|0]:g.ui==='shop'?['x',0,0]:null;const P2=lp.nx&&lp.nx.gpick;return P2?['k',0,P2.n]:null;})()");
 if(c){any=true;P.ev(`window.__RS.cq.push(${JSON.stringify(c)})`);}}if(!any)return;await sleep(300);}}
const HERO=s=>`window.__RS.pls[${s}]`;
const GO=t=>`{g.ui=null;g.rnd=g.lng=g.lf=null;const R=g.route,i=R.stops.findIndex(s=>s.t==='${t}');if(i>=0){R.cm.run.cur=null;R.cm.run.at=R.stops[i].id;R.at=i;for(const q of g.ps){q.maxHp=Math.max(q.maxHp,200);q.hp=q.maxHp-60;q.down=false;}stopLoad(i);}}`;
(async()=>{
 for(let r=0;r<RUNS;r++){
  const A=await host(file,"P1");for(let i=0;i<6&&!/Match: Co-op/.test(A.ev("document.getElementById('lobbyBody').textContent"));i++)A.ev("document.getElementById('mwPickBtn').click()");
  const B=await join(file,"P2",A.ev("window.__NET.S.code")),pages=[A,B];
  await until(()=>A.ev("window.__NET.S.gs.filter(Boolean).length")===1,30000,"join");
  A.ev("window.__RB.seed=1022;window.__RB.map=1;");lobbyBtn(A,/^Start Level 1/);
  await until(()=>pages.every(P=>rs(P,"RS.on&&!RS.mw&&RS.n===2")),30000,"run");
  for(const P of pages)P.ev(`(()=>{const RS=window.__RS;RS.hashEvery=${HE};RS.dbg=1e9;})()`);
  await picks(pages);
  const own=+(process.env.OWN||1);
  if(process.env.BREAK!=="0"){
   await script(pages,GO("break"));await script(pages,`{const a=${HERO(0)},b=${HERO(1)};a.x=STALL.x;b.x=STALL.x+0.3;for(const q of [a,b]){q.z=STALL.z;q.vx=q.vz=0;}}`);
   await calm(pages,60);A.w.document.querySelectorAll("#brActs button")[0].click();B.w.document.querySelectorAll("#brActs button")[1].click();await calm(pages,90);
   B.w.document.getElementById("brLeave").click();await calm(pages,40);A.w.document.getElementById("brLeave").click();await calm(pages,30);
  }
  await script(pages,GO("rnd")+" for(const s of [0,1])withP("+HERO("s")+",()=>{const P=POWERS.filter(x=>!x.req&&x.fam);gainPower(P[s].id);gainPower(P[s].id);gainPower(P[s+4].id);});");
  await script(pages,`{const q=${HERO(own)};q.x=STALL.x;q.z=STALL.z;q.vx=q.vz=0;}`);
  await calm(pages,60);
  const O=pages[own];
  const btn=(sel)=>O.w.document.querySelectorAll(sel);
  btn("#rdBody button")[0].click();await calm(pages,30);btn("#rdBody button")[0].click();await calm(pages,30);
  const c=[...btn("#rdRow button")].find(b=>/Confirm/.test(b.textContent));
  const f0=pages.map(P=>rs(P,"RS.f"));
  const d0=pages.map(P=>rs(P,"RS.desync|0"));
  if(c&&!process.env.NOCONF)c.click();
  if(WAIT)await sleep(WAIT);
  setLink("P1","P2",{down:true});await sleep(CUT);setLink("P1","P2",{down:false});
  await calm(pages,120);
  const h=pages.map(P=>J(P,"({desync:RS.desync|0,bad:[...RS.badH],err:RS.err||'',f:RS.f,rolls:RS.rolls})"));
  const hist=pages.map(P=>P.w.__tr||[]);console.log("run",r,"confirm",!!c,"f0",JSON.stringify(f0),"before",d0,JSON.stringify(h));
  const D=pages.map(P=>{const m=new Map();for(const [k,v] of P.w.__RS.dumps)m.set(k,[...v]);return m;});
  const last=Math.min(...pages.map(settled));
  let n=0;for(const k of [...D[0].keys()].sort((a,b)=>a-b)){if(!D[1].has(k)||k>last)continue;const a=D[0].get(k),b=D[1].get(k),sa=new Set(a),sb=new Set(b);
   const x=a.filter(l=>!sb.has(l)),y=b.filter(l=>!sa.has(l));if(x.length||y.length){if(n++<3)console.log("  differ at",k,"P1:",x.length,x.slice(0,12).map(s=>s.slice(0,160)),"P2:",y.length,y.slice(0,12).map(s=>s.slice(0,160)));}}
  console.log("  steps differing:",n);
  for(const P of pages)P.close();await sleep(200);
 }
 process.exit(0);
})().catch(e=>{console.error(e);process.exit(1);});
