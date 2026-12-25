// A17. Replay the same shelter exit across a room change. Keep the Vault's return
// anchors in the state comparison even when both players appear in the same spot in Crawl.
"use strict";
const path = require("node:path");
const assert = require("node:assert/strict");
const {makePage} = require("./net-lab.cjs");
(async () => {
  const page = await makePage(process.env.BUILD || path.join(__dirname,"..","index.html"), "shelter-replay");
  try {
    const probe = `(() => {
      reseed(1022); RP.s=1022; __T.practice('vault',0);
      const vault=floorCarve, p=g.p;
      // A clear point in this Vault, obstructed by the next room's floor.
      p.x=-15.650000000000002; p.z=13.7;
      axLan(p,'shel');
      const saved=__RB.save();
      function play() {
        const spot=axSpot(p.x,p.z,false), back=axBack(p,'shel');
        const anchor=[p.tvSX,p.tvSZ];
        startCrawl(4);
        return {spot,back,anchor,after:[p.tvSX,p.tvSZ],pos:[p.x,p.z],hash:__RB.hash()};
      }
      const initial=play(), changed=floorCarve!==vault;
      __RB.load(saved);
      const restored=g.shape===vault && floorCarve===vault;
      return {changed,restored,initial,replay:play()};
    })()`;
    const r = JSON.parse(page.ev("JSON.stringify(__T.ev(" + JSON.stringify(probe) + "))"));
    console.log(JSON.stringify(r));
    assert.ok(r.changed && r.initial.back && r.initial.spot);
    assert.deepEqual(r.replay, r.initial);
    assert.ok(r.restored);
    assert.deepEqual(page.errors, []);
  } finally { page.close(); }
})().catch(e => {console.error(e); process.exitCode=1});
