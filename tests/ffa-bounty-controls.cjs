// Run alongside MODE=ffa3 node tests/matches.cjs. BUILD selects the game page.
// Single-page timing controls use seat 0 as the local hunter and seat 2 as mark.
"use strict";
const assert = require("node:assert/strict");
const { lab, AID } = require("./lab-kit.cjs");
const { watch, capture, verifyEntry, verifyReturn } = require("./ffa-bounty.cjs");

function verify(rows, request) {
  verifyEntry(rows, request);
  verifyReturn(rows, request);
}

async function exercise(kind) {
  const { P, J, L } = await lab("ffa", 3, { seed: 1022 });
  try {
    L("L.step(20), L.clearUi()");
    L(`(${AID.gold(0, 100)}, ${AID.shop(0)}, L.reach(L.f2()))`);
    // Two notices distinguish a single deduction from a double spend clamped at zero.
    L("L.cmd(0,['T',1,0]), L.step(8), L.cmd(0,['T',1,0]), L.step(10), L.settle(), L.clearUi()");
    L(`(${AID.fight(2, "swarm")}, L.reach(L.f2()), L.step(20), L.settle())`);
    // Leave a third side alive for the stale target case so the refusal can settle.
    if (kind !== "stale") L("L.reach(L.at(1,()=>{ g.p.mwWind=0; g.p.hp=0; knockOut(); })), L.step(15)");
    // The original arrival was step 11737 (1 mod 4). Use the same offset
    // on both sides of the timing comparison. Also test the last step in a
    // settlement block, where the match may end before the return is played.
    const boundary = kind === "boundary" || kind === "delayedReturn";
    const offset = boundary ? 2 : 0;
    assert.ok(L(`L.until(()=>RS.known[0]%4===${offset},12)`));
    watch(P);
    const before = J("g.p.mwBag.slice()");
    assert.deepEqual(before, [0,2,0,0]);
    const button = J("L.btns().find(b=>b[0]==='V,2,13' && !b[1])");
    assert.ok(button, "expected a valid Bounty button");
    const from = L("RS.f");
    const request = { from, hunter:0, target:2, before, button:button[0], clients:1 };
    if (kind === "wrong" || kind === "stale") {
      if (kind === "wrong") L("L.cmd(0,['V',2,5])"); // mark 0 does not live in world 2
      else L("L.at(2,()=>{g.p.mwWind=0;g.p.hp=0;knockOut()}), document.querySelector('#mwHud button[data-c=\"V,2,13\"]').click()");
      L("L.step(65), L.settle()");
      const row = capture(P, from, 0, 2);
      assert.equal(row.events.filter(e=>e.t==="a" && e.w===2).length,0);
      assert.deepEqual(J("g.p.mwBag"),before);
      assert.equal(L("RS.wid"),0);
      if (kind === "wrong") assert.equal(row.transfers.length,0);
      else {
        assert.deepEqual(row.transfers.map(t=>[t.ph,t.kind,t.bag]),[["send","v","0200"],["arrive","b","0200"]]);
        assert.ok(row.events.some(e=>e.t==="x" && e.s===2));
      }
      assert.equal(row.desync,0);
      assert.equal(row.error,"");
      return {kind, retained:before[1]};
    }

    // Only the test clock and remote input delivery vary between the two short visits.
    // Script the target knockout relative to the real arrival, never the visit itself.
    const sustained = kind === "sustained" || boundary, delay = kind === "prompt" ? 0 : 24;
    const observation = J(`(()=>{
      const T=RS.T, A=window.__RB.atF, start=RS.f, life=${sustained?80:13};
      for(let f=start; f<start+180; f++){
        const prev=A[f];
        A[f]=()=>{
          if(prev) prev();
          if(g.mwW!==2 || !L.hero(0)) return;
          const e=MW.ev.find(x=>x.t==="a" && x.s===0 && x.w===2 && x.k===1);
          if(e && f===e.f+life){
            const d=g.p; d.mwWind=0; d.hp=0;
            withP(d,knockOut);
          }
        };
      }
      document.querySelector('#mwHud button[data-c="V,2,13"]').click();
      let view=null, dx=0, held=0;
      for(let n=0; n<160 && !RS.fin; n++){
        // Stop the remote seats just before the receipt. Then supply exactly
        // one more confirmed block, as a peer that finishes there would.
        const entry=${kind==="delayedReturn"} && MW.ev.find(e=>e.t==="a" && e.s===0 && e.w===2 && e.f<MW.ok);
        const cut=entry && entry.f+life+1;
        if(cut && RS.known[1]>=cut) {
          if(MW.ok===cut && ++held===6) {
            for(let p=1;p<3;p++) while(RS.known[p]<cut+4) T.feed(p,null,[]);
          }
          L.hudClock(); T.frame(L.t+=1000/60);
        } else if(n<${delay}) { L.hudClock(); T.frame(L.t+=1000/60); }
        else L.step(1);
        if(RS.wid!==2 || RS.fin) continue;
        const q=RS.lp;
        if(!view) view={frame:RS.f, seat:q?.seat, mark:q?.mwG, ticket:q?.mwT, x:q?.x};
        if(${sustained} && q && !q.mwOut) {
          input.moveX=view.x>0?-1:1;
          dx=Math.max(dx,(q.x-view.x)*input.moveX);
        }
      }
      input.moveX=0;
      return {view,dx,held,finished:!!RS.fin};
    })()`);
    const row = capture(P,from,0,2);
    if (boundary) {
      assert.equal(row.at%4,3,"knockout must fall on the last step in the block");
      assert.ok(row.transfers.some(t=>t.kind==="h" && t.ph==="send" && t.f===row.at));
    }
    verify([row],request);
    assert.ok(observation.finished);
    if (boundary) {
      const home=J("L.heroes(0)");
      assert.equal(home.length,1);
      assert.equal(home[0][0],0);
      assert.equal(home[0][2],"0100");
    }
    if (kind === "delayedReturn") {
      assert.ok(observation.held>=6);
      assert.equal(row.ok,row.at+5,"one extra confirmed block must suffice");
    }
    assert.equal(row.at-row.events.find(e=>e.k===1).f,sustained?80:13);
    if (kind === "short") assert.equal(observation.view,null,"must reproduce the missed world switch");
    else {
      const v=observation.view;
      assert.ok(v && v.seat===0 && v.mark===2 && v.ticket===1,"live controllable visitor");
      if(sustained) assert.ok(observation.dx>0.5, "hunter moved in the commanded direction while visiting");
    }
    return {kind,request,row,observation};
  } finally {
    P.close();
    assert.deepEqual(P.errors,[]);
  }
}

function negatives({request,row}) {
  const faults = {
    "winner alone": r=>{r.events=[];r.transfers=[]},
    "missing entry": r=>r.events.splice(r.events.findIndex(e=>e.k===1),1),
    "duplicate entry": r=>r.events.push(r.events.find(e=>e.k===1)),
    "wrong mark": r=>{r.transfers.find(t=>t.kind==="v" && t.ph==="arrive").mark=1},
    "wrong ticket": r=>{r.transfers.find(t=>t.kind==="v" && t.ph==="arrive").ticket=0},
    "no spend": r=>{r.transfers.find(t=>t.kind==="v" && t.ph==="arrive").bag="0200"},
    "double spend": r=>{r.transfers.find(t=>t.kind==="v" && t.ph==="arrive").bag="0000"},
    "send without settled receipt": r=>{r.ok=r.at+1},
    "missing return": r=>{r.events=r.events.filter(e=>e.w!==0)},
    "wrong winner": r=>{r.win=2},
    "desync": r=>{r.desync=1},
    "unsettled": r=>{r.ok=r.at}
  };
  for (const [name, mutate] of Object.entries(faults)) {
    const copy=structuredClone(row);
    mutate(copy);
    assert.throws(()=>verify([copy],request),assert.AssertionError,name);
  }
  console.log("Rejected",Object.keys(faults).length,"corrupt records");
}

(async()=>{
  for (const kind of ["short","prompt","sustained","wrong","stale","boundary","delayedReturn"]) {
    const result=await exercise(kind);
    console.log("PASS",JSON.stringify(result));
    if(kind==="short") negatives(result);
  }
})().catch(e=>{console.error(e);process.exitCode=1});
