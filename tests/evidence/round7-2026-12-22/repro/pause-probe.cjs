"use strict";
const file=process.env.BUILD||"/home/user/baird-bash-inc./index.html";
const {sleep,until,lobbyBtn,rs,J,host,join}=require("/home/user/baird-bash-inc./tests/mw-lab.cjs");
const settled=P=>rs(P,"Math.min(RS.f, RS.T.conf())");
(async()=>{
 const A=await host(file,"P1");for(let i=0;i<6&&!/Match: Co-op/.test(A.ev("document.getElementById('lobbyBody').textContent"));i++)A.ev("document.getElementById('mwPickBtn').click()");
 const B=await join(file,"P2",A.ev("window.__NET.S.code")),pages=[A,B];
 await until(()=>A.ev("window.__NET.S.gs.filter(Boolean).length")===1,30000,"join");
 A.ev("window.__RB.seed=1022;window.__RB.map=1;");lobbyBtn(A,/^Start Level 1/);
 await until(()=>pages.every(P=>rs(P,"RS.on&&RS.n===2")),30000,"run");
 for(const P of pages)P.ev("window.__RS.dbg=1e9");
 const who=pages[+(process.env.WHO||0)];
 await until(()=>settled(A)>60,20000,"start");
 console.log("kinds",A.ev("Object.values(g.route.cm.map.nodes).map(n=>n.kind).join()"));
 console.log("rl before",pages.map(P=>P.ev("g.ps.map(q=>!!(q.B&&q.B.rl)).join()")));
 // answer picks, then the player opens the pause screen (its map) and closes it
 for(let k=0;k<12;k++){for(const P of pages){const b=[...P.w.document.querySelectorAll("#pick .card, #pick button")][0];if(b&&!P.w.document.getElementById("pick").classList.contains("hidden"))b.click();}await sleep(300);}
 console.log("picks open",pages.map(P=>!P.w.document.getElementById("pick").classList.contains("hidden")));
 who.ev("pauseGame()");await sleep(300);
 console.log("pause shown",!who.w.document.getElementById("pause").classList.contains("hidden"),"map",/Lounge/.test(who.w.document.getElementById("pauseMap").innerHTML));
 who.ev("resumeGame()");
 const F=settled(A)+300;await until(()=>pages.every(P=>settled(P)>F),60000,"later");await sleep(300);
 console.log("rl after",pages.map(P=>P.ev("g.ps.map(q=>!!(q.B&&q.B.rl)).join()")));
 console.log(JSON.stringify(pages.map(P=>J(P,"({f:RS.f,desync:RS.desync,bad:[...RS.badH],rolls:RS.rolls})"))),pages.map(P=>(P.w.document.getElementById("netTag")||{}).textContent));
 const D=pages.map(P=>P.w.__RS.dumps);for(const k of D[0].keys())if(D[1].has(k)){const a=[...D[0].get(k)],b=[...D[1].get(k)],x=a.filter(l=>!b.includes(l)),y=b.filter(l=>!a.includes(l));if(x.length||y.length){console.log("DIFF",k,x.slice(0,5),y.slice(0,5));break;}}
 console.log("errors",pages.map(P=>P.errors.slice(0,2)));process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
