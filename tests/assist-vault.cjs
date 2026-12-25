// A03/A06. Drive Walk to goal in consecutive Vault rooms on the same page.
// BUILD=<control index.html> node tests/assist-vault.cjs   (SEEDS=1 for the original failure)
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const { makePage } = require("./net-lab.cjs");
const file = process.env.BUILD || path.join(__dirname, "..", "index.html");
const seeds = (process.env.SEEDS || "1,2,3,4").split(",").map(Number);
async function walk(seed) {
  assert.ok(Number.isSafeInteger(seed));
  const init = `<script>let seed=${seed};
    Math.random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
    Date.now=()=>1766500000000;</script>`;
  const html = fs.readFileSync(file, "utf8").replace("<head>", "<head>" + init);
  const page = await makePage(file, "vault", {html});
  try {
    const probe = `(() => {
      const rows = [];
      for (const room of [1,2]) {
        axPreset("full"); axSet("inp",1); __T.practice("vault",room);
        let n=0, moved=0, still=0, x=0, z=0, picked=false, crossed=false, landed=false;
        for (; n<215*60 && g.mode==="play" && !g.roomDone; n++) {
          if (!AXL.go) AXL.go={k:"goal"};
          if (g.ui==="pick" && g.choices) choose(0);
          __T.step();
          const p=g.p;
          if (g.ad.relic && g.ad.relic.st===1) picked=true;
          // Observe the original crossing. No input, health, position or timer edits.
          if (room===2 && !picked && Math.abs(p.z+17.58)<0.5) {
            if (Math.abs(p.x-2.49)<0.4 && p.hopT>0 && axGround(p.x,p.z)===2) crossed=true;
            if (crossed && p.x<2 && p.gy>0 && !(p.hopT>0)) landed=true;
          }
          if (n%30===0) {
            axDraw(g.t);
            if (Math.hypot(p.x-x,p.z-z)>1) { x=p.x; z=p.z; moved=n; }
            still=Math.max(still,n-moved);
          }
        }
        rows.push({room,steps:n,won:!!g.roomWon,picked,hp:g.p.hp,hits:g.hitsTaken,still:still/60,crossed,landed});
      }
      return rows;
    })()`;
    const rows = JSON.parse(page.ev("JSON.stringify(__T.ev(" + JSON.stringify(probe) + "))"));
    console.log("seed",seed,JSON.stringify(rows));
    assert.deepEqual(page.errors,[]);
    for (const r of rows) assert.ok(r.won && r.picked, "Vault " + r.room + " must collect and deliver the relic");
    if (seed===1) {
      assert.ok(rows[1].crossed && rows[1].landed, "the guided hop must cross the pit and land on the low ledge");
      assert.ok(rows[1].still < 10, "the hero must keep making progress toward the relic");
    }
  } finally { page.close(); }
}
(async()=>{
  for (const seed of seeds) await walk(seed);
  console.log("PASS",seeds.length*2,"guided Vault rooms");
})().catch(e=>{console.error(e);process.exitCode=1});
