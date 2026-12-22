// Testing 1 Round 7, priority 3: where a co-op Room can hold an encounter, on fixed run IDs (seed 1022), two whole clients (jsdom).
// The Round 6 retest found that the test's fixed draw [0.5, 0.5] places nothing on runs n26, n55 and n58, on both builds: no open floor
// within the game's own search of that point. These stay here as controls: the draw must still fail there, for the same reasons, on both
// clients, and the center must work. n18 is the positive control (the draw works). The game's placement rules are not changed; a build
// that changes them fails this test.
// Usage: NODE_PATH=<jsdom, three@0.128> node tests/encounter-place.cjs   (IDS=26,55,58,18  BUILD=<index.html>  OUT=<json>)
"use strict";
const path = require("path"), fs = require("fs");
const K = require("./coop-kit.cjs");
const file = process.env.BUILD || path.join(__dirname, "..", "index.html");
const IDS = (process.env.IDS || "26,55,58,18").split(",").map(Number);
/* what the retest and this round measured on both builds: [zone, tries, refused on cut-away floor, refused on props], or null when it works */
const KNOWN = JSON.parse(process.env.KNOWN || "null") || { 26: ["swarm", 109, 81, 28], 55: ["swarm", 109, 101, 8], 58: ["swarm", 109, 81, 28], 18: null };
const checks = [], out = [];
let sec = "";
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "ok   " : "FAIL ") + "[" + sec + "] " + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 900))); };
(async () => {
  for (const id of IDS) {
    sec = "n" + id;
    let pages = null;
    try {
      pages = await K.room(file, ["P1", "P2"], { sid: id, watch: false });
      check("the run is n" + id + " on both clients", pages.every((P) => P.ev("g.runId") === "n" + id), pages.map((P) => P.ev("g.runId")));
      await K.picks(pages);
      check("an Assignment Room free of Task 15 secrets", await K.toFight(pages));
      const steps = {};
      const put = async (draw, name) => { await K.script(pages, K.PLACE(draw), name); return (steps[name] = pages.map(K.placed)); };
      const a = await put([0.5, 0.5], "the old draw"), p = a[0], line = p.zone + ", " + p.tries + " tries: " + (p.why[2] | 0) + " on cut-away floor, " + (p.why[3] | 0) + " on props, " + (p.why[0] | 0) + " open";
      check("both clients try the same points with the same answers (" + line + ")", JSON.stringify(a[0]) === JSON.stringify(a[1]), a.map((x) => [x.tries, x.why, x.at]));
      const k = KNOWN[id];
      if (k) {
        check("control: the draw [0.5, 0.5] places nothing, every try refused", a.every((x) => x.at === null && x.tries > 0 && !x.why[0]), a.map((x) => [x.tries, x.why, x.at]));
        if (Array.isArray(k)) check("control: " + k[0] + ", " + k[1] + " tries, " + k[2] + " on cut-away floor and " + k[3] + " on props", p.zone === k[0] && p.tries === k[1] && (p.why[2] | 0) === k[2] && (p.why[3] | 0) === k[3], line);
      } else if (k === null) check("positive control: the draw [0.5, 0.5] places the encounter", a.every((x) => x.kind === "mimic" && x.why[0] === 1), a.map((x) => [x.tries, x.why, x.at]));
      const spot = await K.clearDraw(pages);
      check("a common open spot exists", !!spot, a[0].size);
      if (spot) { const b = await put(spot.draw, "the open spot"); check("the encounter goes on the open spot at the first try, on both clients (" + JSON.stringify(spot.at) + ")", b.every((x) => x.kind === "mimic" && x.tries === 1 && JSON.stringify(x.at) === JSON.stringify(spot.at)), b.map((x) => [x.tries, x.why, x.at])); }
      /* the open spots are read from the center outward, so the encounter just placed is the center's own when the center is open */
      if (k) check("control: the center [0, 0] works where the old draw fails", !!spot && JSON.stringify(spot.draw) === "[0,0]", spot);
      const h = pages.map(K.health); check("both clients in step", h.every((x) => !x.desync && !x.err && x.drop === "in,in"), h);
      out.push({ id: "n" + id, steps, spot, health: h });
    } catch (e) { check("completed", false, String((e && e.stack) || e).slice(0, 500)); }
    if (pages) for (const P of pages) P.close();
    await K.sleep(200);
  }
  if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(out, null, 1));
  const bad = checks.filter((x) => !x).length;
  console.log("\n" + (bad ? bad + " of " + checks.length + " checks failed" : "all " + checks.length + " checks passed"));
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
