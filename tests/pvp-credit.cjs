/* Audit 2 P1 · competitive record identity (BBI-Audit-2-Remediation.md, "Repair queue after ef05c3c"), in jsdom on an isolated store.
     1. two separate Duel wins with the same mode at nearly the same time (120.1 s and 120.4 s) count twice
     2. the same result delivered again (either match) counts once
     3. the match id is the room's own (RS.sid: drawn by the host, sent to every peer in the run's start, new for every match), so every
        peer keys the same result the same way
     4. PvP never writes the profile save; the credit waits in its own record, survives a reload, lands with the next save, once
     5. shards, lifetime totals and campaign wins are untouched
   Run: NODE_PATH=<folder with jsdom and three@0.128.0> node tests/pvp-credit.cjs [index.html] */
"use strict";
const fs = require("fs"), path = require("path");
const { makePage, sleep } = require("./net-lab.cjs");
const file = process.argv[2] || path.join(__dirname, "..", "index.html");
const html = fs.readFileSync(file, "utf8").replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK");
const SAVE_KEY = "charmcrawl.save.v1";
const checks = [];
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 900))); };
(async () => {
  const A = await makePage(file, "pvp", { html });
  await sleep(200);
  const J = (P, b) => JSON.parse(P.ev("JSON.stringify((() => { " + b + " })())"));
  const r = J(A, `META.pf = Personnel.blank(); saveMeta(); const saved0 = localStorage.getItem(SAVE_KEY), m0 = { s: META.shards, t: META.total, w: META.wins, r: META.runs };
    g.time = 120.1; pfMatch(true, 'duel', 1001); const one = META.pf.c.pvp | 0;
    g.time = 120.4; pfMatch(true, 'duel', 1002); const two = META.pf.c.pvp | 0;
    pfMatch(true, 'duel', 1001); pfMatch(true, 'duel', 1002); const again = META.pf.c.pvp | 0;
    pfMatch(false, 'duel', 1003); const lost = META.pf.c.pvp | 0;
    return { one, two, again, lost, saveSame: localStorage.getItem(SAVE_KEY) === saved0, pend: JSON.parse(localStorage.getItem(PF_PVP) || '[]'),
      meta: { s: META.shards - m0.s, t: META.total - m0.t, w: META.wins - m0.w, r: META.runs - m0.r },
      store: JSON.stringify(Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)]))) };`);
  check("two separate Duel wins at 120.1 s and 120.4 s count twice", r.one === 1 && r.two === 2, r);
  check("the same results delivered again count once; a loss counts nothing", r.again === 2 && r.lost === 2, r);
  check("PvP leaves the profile save untouched and shards and campaign wins alone", r.saveSame && r.pend.length === 2 && !r.meta.s && !r.meta.t && !r.meta.w && !r.meta.r, r);
  /* 4. a reload before the next save */
  const B = await makePage(file, "pvp2", { html, local: JSON.parse(r.store) });
  await sleep(200);
  const r2 = J(B, `const back = META.pf.c.pvp | 0; saveMeta(); const saved = JSON.parse(localStorage.getItem(SAVE_KEY)).pf.c.pvp | 0;
    const pend = localStorage.getItem(PF_PVP); pfPvpApply(); return { back, saved, pend, after: META.pf.c.pvp | 0 };`);
  check("a reload keeps the waiting credit; the next save holds it and clears the waiting record; nothing counts twice", r2.back === 2 && r2.saved === 2 && r2.pend === null && r2.after === 2, r2);
  /* 3. the id every peer keys by */
  const src = fs.readFileSync(file, "utf8"), fin = src.slice(src.indexOf("function mwFinish()"), src.indexOf("function mwFinish()") + 900);
  const r3 = { usesSid: /pfMatch\(won, M\.m, RS\.sid\)/.test(fin), sidFromStart: /RS\.sid = st\.sid/.test(src) };
  check("the match result is keyed by the room's match id (RS.sid, set from the host's start on every peer)", r3.usesSid && r3.sidFromStart, r3);
  check("no page errors", !A.errors.length && !B.errors.length, A.errors.concat(B.errors).slice(0, 3));
  const fails = checks.filter((x) => !x).length;
  console.log(fails ? "\n" + fails + " failed" : "\nall " + checks.length + " passed");
  A.close(); B.close(); process.exit(fails ? 1 : 0);
})();
