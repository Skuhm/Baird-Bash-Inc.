/* Audit 2 P0 · reconcile map access (BBI-Audit-2-Remediation.md, "Repair queue after ef05c3c"): which route each mode walks, in jsdom.
     1. a device with no saved choice: solo campaign on the map; a new room's Route starts at Classic (the solo default converts no room)
     2. the room's Route: co-op and the campaign PvP matches (Duel, 3-way, teams) walk the map only when the room's Route is Map;
        Possession, Arena and PvPvE never do, whatever it says
     3. an explicit saved choice (the title's Route button) is a new room's starting Route; a saved classic choice keeps solo runs classic
     4. resume: only a solo map campaign run keeps a checkpoint (a classic run, practice and play-tests keep none)
   Run: NODE_PATH=<folder with jsdom and three@0.128.0> node tests/route-modes.cjs [index.html] */
"use strict";
const fs = require("fs"), path = require("path");
const { makePage, sleep } = require("./net-lab.cjs");
const file = process.argv[2] || path.join(__dirname, "..", "index.html");
const html = fs.readFileSync(file, "utf8").replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK");
const checks = [];
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 900))); };
(async () => {
  const p = await makePage(file, "rt", { html });
  await sleep(200);
  const J = (body) => JSON.parse(p.ev("JSON.stringify((() => { " + body + " })())"));
  const r1 = J(`const R = window.__RS; startGame(1); const solo = !!(g.route && g.route.cm); toMenu(); runClear();
    return { solo, room: R.rtMap, coop: R.T.routeMap(null), duel: R.T.routeMap('duel') };`);
  check("no saved choice: a solo campaign walks the map, and a new room starts on Classic (nothing converted)", r1.solo && r1.room === false && !r1.coop && !r1.duel, r1);
  const r2 = J(`const R = window.__RS; R.rtMap = true; const o = {};
    for (const m of [null, 'duel', 'ffa', 'teams', 'poss', 'arena', 'pvpve']) o[m || 'coop'] = R.T.routeMap(m);
    R.rtMap = false; o.offCoop = R.T.routeMap(null); o.offDuel = R.T.routeMap('duel'); return o;`);
  check("the room's Route decides co-op and the campaign PvP matches; Possession, Arena and PvPvE never walk the map",
    r2.coop && r2.duel && r2.ffa && r2.teams && !r2.poss && !r2.arena && !r2.pvpve && !r2.offCoop && !r2.offDuel, r2);
  const r3 = J(`const R = window.__RS; $('routeBtn').click(); const a = { saved: localStorage.getItem('bbi_route'), room: R.rtMap };
    startGame(1); a.classicRun = !g.route; toMenu(); runClear();
    $('routeBtn').click(); a.saved2 = localStorage.getItem('bbi_route'); a.room2 = R.rtMap; return a;`);
  check("the title's Route button is remembered and is a new room's starting Route; a saved classic choice keeps solo runs classic",
    r3.saved === "classic" && r3.room === false && r3.classicRun && r3.saved2 === "map" && r3.room2 === true, r3);
  const r4 = J(`const o = {}; localStorage.setItem('bbi_route', 'map'); startGame(1); RT_settle(); o.map = runAuto(true) && !!localStorage.getItem(RUN_KEY); toMenu(); runClear();
    localStorage.setItem('bbi_route', 'classic'); startGame(1); RT_settle(); o.classic = runAuto(true) || !!localStorage.getItem(RUN_KEY); toMenu(); runClear();
    localStorage.setItem('bbi_route', 'map'); return o;
    function RT_settle() { for (let i = 0; i < 300 && g.ui; i++) { if (g.ui === 'pick') choose(0); else break; } for (let i = 0; i < 60; i++) update(STEP); }`);
  check("resume: a solo map run keeps a checkpoint; a classic run keeps none", r4.map && !r4.classic, r4);
  check("no page errors", !p.errors.length, p.errors.slice(0, 3));
  const fails = checks.filter((x) => !x).length;
  console.log(fails ? "\n" + fails + " failed" : "\nall " + checks.length + " passed");
  p.close(); process.exit(fails ? 1 : 0);
})();
