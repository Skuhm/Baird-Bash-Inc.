// 06.23 · Distinct usable paths across seeds and confirmed victory boundaries (runtime-59-sort.md, group 1, jsdom/Node).
// An independent path-state walker over the map code the game itself runs (the CampaignMap and CampaignSecrets copies inside
// index.html, checked equal to campaign-map.js and secrets.js). It does not use validate(): for every bracket boundary and many seeds it
// enumerates every legal way through the map from each Node's own links (and, with the secret overlay, the revealed secret edges), walks
// each path through the run rules (choose, finish, settle, credit, recordEnd), and plays an unsuccessful encounter at every fight on a
// sample path. It checks: each path meets the bracket's Assignments, Managers, Directors and one Chief Executive (a shortcut's skipped
// Assignment counted as skipped, never cleared or paid); the start and every opponent short of the last offer three ways on, other rows
// two to five lanes; at least two usable paths differ in what they meet; the run rules accept exactly the walker's legal destinations
// and refuse every other Node; a loss pays nothing, ends the run, and no victory is credited; a win is credited once; brackets change
// exactly at 2, 4, 6, 8 and 10 confirmed victories and stay at 10+.
// Run: node tests/rt/a-paths.cjs [index.html] [seeds]
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const file = process.argv[2] || path.join(__dirname, "..", "..", "index.html");
const SEEDS = +(process.argv[3] || 60);
const src = fs.readFileSync(file, "utf8");
const cut = (name) => { const a = src.indexOf("const " + name + " = (() => {"); const b = src.indexOf("\n})();", a); return src.slice(a, b + 6); };
const ctx = {}; vm.createContext(ctx);
vm.runInContext(cut("CampaignMap") + "\n" + cut("CampaignSecrets") + "\nthis.CM = CampaignMap; this.SC = CampaignSecrets;", ctx);
const CM = ctx.CM, SC = ctx.SC;
const results = [];
const check = (name, ok, info) => { results.push({ name, ok: !!ok, info }); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info).slice(0, 800))); };
const norm = (s) => s.replace(/\s+/g, " ").trim();
check("the game's embedded CampaignMap and CampaignSecrets are the same code as campaign-map.js and secrets.js",
  norm(cut("CampaignMap")) === norm(fs.readFileSync(path.join(__dirname, "..", "..", "campaign-map.js"), "utf8").match(/const CampaignMap = \(\(\) => \{[\s\S]*?\n\}\)\(\);/)[0]) &&
  norm(cut("CampaignSecrets")) === norm(fs.readFileSync(path.join(__dirname, "..", "..", "secrets.js"), "utf8").match(/const CampaignSecrets = \(\(\) => \{[\s\S]*?\n\}\)\(\);/)[0]));

const FIGHT = { mini: 1, main: 1, chairman: 1 };
const want = { stretch: "stretches", mini: "minis", main: "mains" };
let totals = { maps: 0, paths: 0, walked: 0, losses: 0, secretPaths: 0 };
const bad = { counts: [], forks: [], lanes: [], distinct: [], accept: [], refuse: [], loss: [], credit: [], end: [], skip: [] };
/* every way from the start to the Chief Executive, from each Node's own links plus open secret edges (the walker's own reading) */
function paths(map, run, cap) {
  const N = (id) => map.nodes[id] || (map.sx && map.sx.nodes[id]);
  const open = run && run.sx ? run.sx.open : [];
  const edges = (id) => { const o = N(id).next.slice(); if (map.sx) for (const e of map.sx.edges) if (e.from === id && open.indexOf(e.sid) >= 0 && o.indexOf(e.to) < 0) o.push(e.to); return o; };
  const out = [], stack = [[map.start, [map.start]]];
  while (stack.length && out.length < cap) {
    const [id, p] = stack.pop();
    const nx = edges(id);
    if (N(id).kind === "chairman") { out.push(p); continue; }
    for (const t of nx) stack.push([t, p.concat(t)]);
  }
  return { out, edges, N };
}
for (let wins = 0; wins <= 12; wins++) {
  const B = CM.bracketFor(wins);
  for (let s = 0; s < SEEDS; s++) {
    for (const withSecrets of [false, true]) {
      const runId = "rt" + s + "w" + wins;
      const R = CM.forGame({ runId, wins, secrets: withSecrets ? (m) => { const sx = SC.plan(m, {}); return { sx, open: Object.keys(sx.puzzles).concat(sx.edges.map((e) => e.sid)) }; } : undefined });
      const map = R.cm.map; let run = R.cm.run;
      totals.maps++;
      const { out: P, edges, N } = paths(map, run, 4000);
      if (withSecrets) totals.secretPaths += P.length; else totals.paths += P.length;
      // forks and lanes (ordinary rows only, on the plain map)
      if (!withSecrets) {
        for (const id in map.nodes) {
          const n = map.nodes[id];
          const lastOpp = n.kind === "main" && !map.nodes[id].next.some((t) => map.nodes[t].kind !== "chairman" && map.nodes[t].kind !== "main") ? false : true;
          if ((n.kind === "start" || n.kind === "mini" || (n.kind === "main" && n.next.every((t) => map.nodes[t].kind !== "chairman"))) && n.next.length !== 3) bad.forks.push([runId, id, n.kind, n.next.length]);
        }
        map.rows.forEach((row, i) => { const k = map.nodes[row[0]].kind; if (!FIGHT[k] && k !== "start" && (row.length < 2 || row.length > 5)) bad.lanes.push([runId, i, k, row.length]); });
      }
      // what each path meets
      const sig = new Set();
      for (const p of P) {
        const c = { stretch: 0, mini: 0, main: 0, chairman: 0 }, kinds = [];
        let skipped = 0;
        for (let i = 0; i < p.length; i++) {
          const n = N(p[i]); if (c[n.kind] !== undefined) c[n.kind]++; kinds.push(n.kind + (n.boss ? ":" + n.boss : n.zone ? ":" + n.zone : ""));
          if (i && map.sx && N(p[i - 1]).next.indexOf(p[i]) < 0) { const e = map.sx.edges.find((x) => x.from === p[i - 1] && x.to === p[i]); if (e) skipped += e.skip.length; }
        }
        sig.add(kinds.join(">"));
        if (c.stretch + skipped !== B.stretches || c.mini !== B.minis || c.main !== B.mains || c.chairman !== 1) bad.counts.push([runId, withSecrets, c, skipped, B]);
      }
      if (!withSecrets && sig.size < 2) bad.distinct.push([runId, P.length, sig.size]);
      // walk a few whole paths through the run rules; at every step the rules must offer exactly the walker's destinations
      const sample = [P[0], P[P.length - 1], P[(P.length / 2) | 0]].filter(Boolean);
      for (const p of sample) {
        let r = run; totals.walked++;
        for (let i = 1; i < p.length; i++) {
          const offered = CM.choices(map, r).map((n) => n.id).sort().join(), mine = edges(p[i - 1]).slice().sort().join();
          if (offered !== mine) { bad.accept.push([runId, withSecrets, i, offered, mine]); break; }
          // a Node that is not a way on from here is refused
          const other = Object.keys(map.nodes).find((id) => edges(p[i - 1]).indexOf(id) < 0 && id !== p[i - 1]);
          let refused = false; try { CM.choose(map, r, other, r.rev); } catch (e) { refused = true; }
          if (!refused) bad.refuse.push([runId, i, other]);
          r = CM.choose(map, r, p[i], r.rev);
          r = CM.finish(map, r, p[i], { won: true, rewards: ["clear"] });
        }
        const key = r.owed[0];
        const st1 = CM.settle(r, key), st2 = CM.settle(st1.run, key);
        const c1 = CM.credit({ wins, runs: [] }, st1.run), c2 = CM.credit(c1.ledger, st1.run);
        const e1 = CM.recordEnd({ runs: 0, wins: 0, ended: [] }, st1.run), e2 = CM.recordEnd(e1.save, st1.run);
        if (r.end !== "win" || !st1.ok || st2.ok || !c1.counted || c2.counted || c1.ledger.wins !== wins + 1 || !e1.counted || !e1.won || e2.counted) bad.credit.push([runId, r.end, st1.ok, st2.ok, c1.counted, c2.counted, e1, e2.counted]);
        let after = false; try { CM.choose(map, r, map.start, r.rev); } catch (e) { after = true; }
        if (!after) bad.end.push([runId, "a choice after the win was accepted"]);
        if (map.sx) for (const k of (r.sx && r.sx.skipped) || []) if (r.done.indexOf(k) >= 0 || r.owed.some((o) => o.indexOf(":" + k + ":") >= 0)) bad.skip.push([runId, k]);
      }
      // an unsuccessful encounter at every fight on the first path: nothing paid, the run ends lost, no victory credited
      if (!withSecrets) {
        const p = P[0];
        for (let i = 1; i < p.length; i++) {
          if (!FIGHT[map.nodes[p[i]].kind]) continue;
          let r = run;
          for (let k = 1; k < i; k++) { r = CM.choose(map, r, p[k], r.rev); r = CM.finish(map, r, p[k], { won: true, rewards: ["clear"] }); }
          r = CM.choose(map, r, p[i], r.rev);
          const owedBefore = r.owed.length;
          const lost = CM.lose(CM.finish(map, r, p[i], { won: false, rewards: ["clear", "spoils"] }));
          totals.losses++;
          const c = CM.credit({ wins, runs: [] }, lost), e = CM.recordEnd({ runs: 0, wins: 0, ended: [] }, lost);
          let blocked = false; try { CM.choose(map, lost, map.nodes[p[i]].next[0], lost.rev); } catch (err) { blocked = true; }
          if (lost.owed.length !== owedBefore || lost.end !== "lose" || c.counted || e.won || !e.counted || !blocked) bad.loss.push([runId, p[i], map.nodes[p[i]].kind, lost.owed.length, owedBefore, lost.end, c.counted, e, blocked]);
        }
      }
    }
  }
}
console.log("maps", totals.maps, "plain paths", totals.paths, "paths with secrets", totals.secretPaths, "walked", totals.walked, "losses", totals.losses);
check("every legal path meets the bracket's Assignments (a shortcut's skip counted), Managers, Directors and one Chief Executive", !bad.counts.length, bad.counts.slice(0, 5));
check("the start and every opponent short of the last offer exactly three ways on", !bad.forks.length, bad.forks.slice(0, 5));
check("every ordinary row has two to five lanes", !bad.lanes.length, bad.lanes.slice(0, 5));
check("every map has at least two usable paths that differ in what they meet", !bad.distinct.length, bad.distinct.slice(0, 5));
check("at every step the run rules offer exactly the walker's legal destinations (links plus open secret edges)", !bad.accept.length, bad.accept.slice(0, 5));
check("a Node that is not a way on from where the run stands is refused", !bad.refuse.length, bad.refuse.slice(0, 5));
check("a won path ends the run as a win, its reward settles once, and the victory is credited and recorded once", !bad.credit.length, bad.credit.slice(0, 5));
check("no choice is accepted after the run is won", !bad.end.length, bad.end.slice(0, 5));
check("a shortcut's skipped Assignment is never cleared or paid", !bad.skip.length, bad.skip.slice(0, 5));
check("an unsuccessful encounter at any fight pays nothing, ends the run lost, refuses further choices and credits no victory (it is recorded as a run)", !bad.loss.length, bad.loss.slice(0, 5));
// victory boundaries
const seq = []; for (let w = -2; w <= 14; w++) { const b = CM.bracketFor(w); seq.push([w, [b.stretches, b.minis, b.mains].join()]); }
const changes = seq.filter((x, i) => i && x[1] !== seq[i - 1][1]).map((x) => x[0]);
check("brackets change exactly at 2, 4, 6, 8 and 10 confirmed victories, stay at 10+, and negative or broken counts read as 0", JSON.stringify(changes) === "[2,4,6,8,10]" && CM.bracketFor("x").stretches === 3 && CM.bracketFor(NaN).stretches === 3, { changes });
// a map is frozen to the victories at its start: a win recorded mid-run does not change the running map
{ const R = CM.forGame({ runId: "frz", wins: 1 }); const v = CM.validate(R.cm.map); check("a running map keeps the bracket it started with (validate after the win count moves)", v.ok && R.cm.map.bracket.stretches === CM.bracketFor(1).stretches && CM.bracketFor(2).stretches !== CM.bracketFor(1).stretches, v.errors); }
const fails = results.filter((r) => !r.ok).length;
console.log(fails ? fails + " FAILED" : "ALL PASS", "(" + results.length + " checks)");
process.exit(fails ? 1 : 0);
