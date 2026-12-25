// Full Assist / Just move on fresh, normal campaigns. No skip, room reset or loadout grant.
// BUILD=/path/to/index.html SEEDS=1,4 node tests/assist-campaign.cjs
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const { makePage } = require("./net-lab.cjs");
const file = process.env.BUILD || path.join(__dirname, "..", "index.html");
const routes = {
  1: { stops: [1,4,9,11,13,17,19,21,24,28,30], rooms: 14, vaults: 3 },
  4: { stops: [0,3,5,9,13,16,19,21,26,27,30], rooms: 20, vaults: 10 }
};

// Executed by the game's existing test hook. Select only actions and cards on offer.
function campaign(seed, stops) {
  axPreset("full"); axSet("inp", 1);
  cseed = seed; reseed(seed); RP.s = seed;
  startGame(1);
  if (g.practice || g.route.test || !g.route.cm || axMode() !== "solo") throw Error("Expected a solo campaign");
  const phases = [], vaults = new Set(), cards = [];
  let ticks = 0, lastDamage = 0, best = Infinity, longest = 0, hubInputs = 0;
  function select(key) {
    const action = axActs(g.p, false).find(a => a.k === key);
    if (!action) return;
    action.fn();
    if (AXV.conf) $("axYes").click();
  }
  function decide() {
    if (g.ui === "pick") {
      const kind = g.pickKind, choices = g.choices;
      let index = axRec(choices, kind)?.i ?? 0;
      if (kind === "insp" || kind === "trade") {
        const i = choices.findIndex(c => kind === "insp" ? c.id === "hotblood" : c.decline);
        if (i >= 0) index = i;
      }
      cards.push(choices[index].id || choices[index].name);
      choose(index);
      return;
    }
    if (g.ui) throw Error("Unexpected menu " + g.ui);
    if (g.wgOffer) { wgDecline(); return; }
    if (g.trans > 0 || g.p.ln) return;
    if (g.scene === "area" && g.area === "vault" && g.ad?.relic) vaults.add(g.roomN);
    if (g.area === "final") {
      const b = fbBoss();
      if (b) {
        if (phases.at(-1) !== b.phase) phases.push(b.phase);
        if (b.hp < best) { best = b.hp; lastDamage = ticks; }
        longest = Math.max(longest, ticks - lastDamage);
        if (longest > 90 * 60) throw Error("No Chairman damage for 90 seconds");
      }
    }
    if (ticks % 10) return;
    input.moveX = input.moveY = 0;
    const doors = axDoors().filter(q => !q.d?.locked);
    if (doors.length > 1) {
      let i = doors.findIndex(q => q.d?.kind === "stop" && stops.includes(q.d.stop));
      if (i < 0) i = doors.findIndex(q => ["level","bless","charm","mastery"].includes(q.d?.reward));
      if (i < 0) i = 0;
      if (AXL.go?.k !== "door" || AXL.go.i !== i) select("door" + i);
    } else if (doors.length && g.scene === "hub") {
      const dx = doors[0].x - g.p.x, dz = doors[0].z - g.p.z, d = Math.hypot(dx,dz);
      if (d) { input.moveX = dx/d; input.moveY = dz/d; hubInputs++; }
    } else if (doors.length ? AXL.go?.k !== "goal" : !AXL.go && g.scene !== "hub" && !g.roomDone) {
      select("go");
    }
  }
  for (; ticks < 45*60*60 && g.mode === "play"; ticks++) {
    decide();
    __T.step();
    if (ticks % 30 === 0) axDraw(g.t);
    if (ticks % 900 === 899) axGoal2(g.p);
  }
  return {seed, mode:g.mode, ticks, stops:g.route.done, won:g.roomsWon, lost:g.roomsLost,
    vaults:[...vaults], phases, longest, hp:g.p.hp, maxHp:g.p.maxHp, kills:g.kills,
    wins:META.wins, runs:META.runs, hubInputs, cards};
}

async function run(seed) {
  const route = routes[seed];
  assert.ok(route, "Use a recorded route seed, 1 or 4");
  const init = `<script>let cseed=${seed};
    Math.random=()=>{cseed=(Math.imul(1664525,cseed)+1013904223)>>>0;return cseed/4294967296};
    Date.now=()=>1766500000000;</script>`;
  const html = fs.readFileSync(file, "utf8").replace("<head>", "<head>" + init);
  const page = await makePage(file, "run", {html});
  try {
    const probe = `(${campaign.toString()})(${seed},${JSON.stringify(route.stops)})`;
    const r = JSON.parse(page.ev("JSON.stringify(__T.ev(" + JSON.stringify(probe) + "))"));
    console.log(JSON.stringify(r));
    assert.deepEqual(page.errors, []);
    assert.equal(r.mode,"win");
    assert.deepEqual(r.stops,route.stops);
    assert.deepEqual([r.won,r.lost,r.vaults.length],[route.rooms,0,route.vaults]);
    assert.deepEqual(r.phases,[1,2,3,4]);
    assert.deepEqual([r.wins,r.runs],[1,1]);
  } finally { page.close(); }
}
(async()=>{
  for (const seed of (process.env.SEEDS || "1,4").split(",").map(Number)) await run(seed);
})().catch(e=>{console.error(e);process.exitCode=1});
