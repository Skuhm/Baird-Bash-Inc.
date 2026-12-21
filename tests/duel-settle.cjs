// Testing 1 Round 4: every client settles the same confirmed elimination and reaches the same result (BBI-Testing-1-Round-3-Retest.md,
// "Duel · One client can miss the final elimination"). One jsdom page plays a whole match (tests/lab-kit.cjs): it is seat 0, the test
// feeds every other seat's presses. A knock-out is scheduled inside the shared simulation with the test hook (window.__RB.atF), the
// same on every replay; no result is ever set by the test.
//   retest    the retest's own runnable reproduction, row by row: elimination of seat 1 at K, seat 1's presses stop at cap C (its
//             phone finished and sends no more). Rows (65, 71) and (3313, 3319) stalled before the repair until one more press came;
//             now every row shows the result before any extra press
//   sweep     elimination at every step of two whole 8-step batches (K 64..79) and caps 1..10 steps past it: once the deciding step
//             is confirmed (cap's settled boundary past K) the page must reach the result on its own, winner seat 0; with the step not
//             yet confirmed it must not decide. Before the repair 39 of 136 confirmed cells stalled
//   near      two knock-outs close together, one in each run (seat 0 at K0, seat 1 at K0 + d, d -6..6, K0 over a whole batch), with seat
//             1's presses arriving steadily or in bursts of 9 or 13 steps, so the page settles different stretches at a time. The result
//             must be the same however the presses arrive, and must be the one at the first settled boundary (a multiple of 4) where
//             one side or none is left: knock-outs in the same 4-step block draw, a later block's knock-out does not count. Before the
//             repair 33 of the 104 cases gave a different result depending only on how the presses arrived
//   modes     every mode that shares the settlement: Duel, 3-way and 4-way free-for-all, Teams with separate and with shared runs, PvPvE
//             and Arena (one shared run). The deciding knock-out at K (earlier ones at K - 40), every other seat's presses stop at cap
//             C: the page must settle and decide once confirmed, never before, with no desync
// SWEEP=quick runs a smaller grid. Run: NODE_PATH=<jsdom, three@0.128.0> [BUILD=<index.html>] node tests/duel-settle.cjs
"use strict";
const { lab } = require("./lab-kit.cjs");
const QUICK = process.env.SWEEP === "quick";
const checks = [];
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 1600))); };
const RB_K = 4, B = (f) => (Math.floor(f / RB_K) + 1) * RB_K;

/* seat 1's presses up to the cap; the page steps one screen frame at a time */
const ADV = `function advance(n, cap) { for (let i = 0; i < n; i++) { for (let p = 1; p < RS.n; p++) while (RS.known[p] < Math.min(cap, RS.known[0] + 1)) RS.T.feed(p, null, []); RS.T.frame(L.t += 1000 / 60); } }`;

(async () => {
  console.log("BUILD " + (process.env.BUILD || "index.html"));
  /* ---------- retest: the report's own rows ---------- */
  for (const [K, C] of [[65, 71], [69, 75], [3313, 3319]]) {
    const { P, J } = await lab("duel", 2, { seed: 1022 });
    try {
      const r = J(`(() => { const A = window.__RB.atF ||= {};
        A[${K}] = () => { if (g.mwW === 1) { g.p.hp = 0; g.p.dead = true } };
        ${ADV}
        const read = () => ({ f: RS.f, conf: RS.T.conf(), ok: MW.ok, fin: !!RS.fin, win: MW.res ? MW.res.win : null, desync: RS.desync | 0, err: RS.err || '' });
        advance(${K + 90}, ${C}); const a = read(); advance(240, ${C}); const b = read(); advance(2, ${C + 1}); const c = read();
        return [a, b, c]; })()`);
      check(`retest row K ${K}, C ${C}: the result (seat 0 wins) shows before any extra press, unchanged after one; no desync`,
        r.every((x) => x.fin && x.win === 0 && x.desync === 0 && !x.err), r);
    } finally { P.close(); }
  }

  /* ---------- sweep: every alignment across two batches ---------- */
  {
    const rows = [], Ks = QUICK ? [64, 65, 66, 67, 68, 69, 70, 71] : Array.from({ length: 16 }, (_, i) => 64 + i);
    for (const K of Ks) for (let off = 1; off <= 10; off++) {
      const C = K + off, { P, J } = await lab("duel", 2, { seed: 1022 });
      try {
        const r = J(`(() => { const A = window.__RB.atF ||= {}; A[${K}] = () => { if (g.mwW === 1) { g.p.hp = 0; g.p.dead = true } };
          ${ADV} advance(${K + 90}, ${C}); advance(240, ${C});
          return { f: RS.f, ok: MW.ok, fin: !!RS.fin, win: MW.res ? MW.res.win : null, desync: RS.desync | 0, err: RS.err || '' }; })()`);
        rows.push(Object.assign({ K, C, confirmed: Math.floor(C / RB_K) * RB_K > K }, r));
      } finally { P.close(); }
    }
    const conf = rows.filter((r) => r.confirmed), stalled = conf.filter((r) => !r.fin), early = rows.filter((r) => !r.confirmed && r.fin);
    check(`sweep: every confirmed elimination is settled without another press (${conf.length} cells, K ${Ks[0]}..${Ks[Ks.length - 1]}, caps 1..10 past it)`, conf.length > 0 && !stalled.length, { stalled: stalled.map((r) => [r.K, r.C, r.f, r.ok]) });
    check("sweep: an elimination whose step is not yet confirmed is never decided (" + (rows.length - conf.length) + " cells)", !early.length, early.map((r) => [r.K, r.C]));
    check("sweep: every result is seat 0's win, with no desync or error", rows.every((r) => (!r.fin || r.win === 0) && !r.desync && !r.err), rows.filter((r) => (r.fin && r.win !== 0) || r.desync || r.err).slice(0, 5));
  }

  /* ---------- near: close knock-outs, presses steady or in bursts ---------- */
  {
    const rows = [], K0s = QUICK ? [96, 97, 98, 99] : [96, 97, 98, 99, 100, 101, 102, 103], ds = QUICK ? [-5, -3, -1, 0, 1, 3, 5] : [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6];
    for (const K0 of K0s) for (const d of ds) for (const burst of [1, 9, 13]) {
      const K1 = K0 + d, { P, J } = await lab("duel", 2, { seed: 1022 });
      try {
        const r = J(`(() => { const A = window.__RB.atF ||= {};
          const kill = (w) => { if (g.mwW === w && !g.p.dead) { g.p.hp = 0; g.p.dead = true } };
          const a0 = A[${K0}]; A[${K0}] = () => { if (a0) a0(); kill(0); };
          const a1 = A[${K1}]; A[${K1}] = () => { if (a1) a1(); kill(1); };
          for (let i = 0; i < 400 && !RS.fin; i++) {
            if (${burst} === 1 || RS.known[0] - RS.known[1] >= ${burst}) while (RS.known[1] < RS.known[0] + 1) RS.T.feed(1, null, []);
            RS.T.frame(L.t += 1000 / 60);
          }
          return { fin: !!RS.fin, win: MW.res ? MW.res.win : 'none', at: MW.res ? MW.res.at : null, out: MW.res ? [...MW.res.out.keys()].sort() : null, desync: RS.desync | 0 }; })()`);
        rows.push(Object.assign({ K0, K1, burst, want: B(K0) === B(K1) ? null : B(K0) < B(K1) ? 1 : 0 }, r));
      } finally { P.close(); }
    }
    const by = new Map(); for (const r of rows) { const k = r.K0 + "/" + r.K1; if (!by.has(k)) by.set(k, []); by.get(k).push(r); }
    const split = [...by.entries()].filter(([, v]) => new Set(v.map((r) => r.win)).size > 1);
    check(`near: two knock-outs close together give one result however the presses arrive (${by.size} cases, steady and bursts of 9 and 13)`, rows.every((r) => r.fin) && !split.length, split.slice(0, 6).map(([k, v]) => [k, v.map((r) => [r.burst, r.win])]));
    const off = rows.filter((r) => r.win !== r.want);
    check("near: that result is the first settled boundary's (same 4-step block: a draw; otherwise the side out later wins), no desync", !off.length && rows.every((r) => !r.desync), off.slice(0, 8).map((r) => [r.K0, r.K1, r.burst, r.win, r.want]));
    const draws = rows.filter((r) => r.want === null).length;
    check("near: the grid includes legitimate draws (both runs lost in the same block) and wins both ways", draws > 0 && rows.some((r) => r.want === 0) && rows.some((r) => r.want === 1), { draws });
  }

  /* ---------- modes: every mode sharing the settlement ---------- */
  {
    const CFG = [["duel", 2, {}, [[1, 0]], 0], ["ffa", 3, {}, [[1, -40], [2, 0]], 0], ["ffa", 4, {}, [[1, -40], [2, -40], [3, 0]], 0], ["teams", 4, {}, [[1, -40], [3, 0]], 0],
      ["teams", 4, { sh: 1 }, [[1, -40], [3, 0]], 0], ["pvpve", 3, {}, [[1, -40], [2, 0]], 0], ["arena", 3, {}, [[1, -40], [2, 0]], 0]];
    for (const [m, n, o, kills, want] of CFG) {
      const name = m + " " + n + (o.sh ? " shared runs" : m === "teams" ? " separate runs" : ""), rows = [];
      for (let K = 200; K < 208; K++) for (const off of (QUICK ? [1, 3, 5, 8] : [1, 2, 3, 4, 5, 6, 7, 8])) {
        const C = K + off, { P, J } = await lab(m, n, Object.assign({ seed: 1022 }, o));
        try {
          const r = J(`(() => { const A = window.__RB.atF ||= {};
            for (const [s, d] of ${JSON.stringify(kills)}) { const f = ${K} + d, prev = A[f];
              A[f] = () => { if (prev) prev(); for (const q of g.ps) if (q.seat === s && q.mwH === g.mwW && !q.dead) { q.hp = 0; q.dead = true } } }
            ${ADV} advance(${K} + 60, ${C}); advance(200, ${C});
            return { fin: !!RS.fin, win: MW.res ? MW.res.win : 'none', desync: RS.desync | 0, err: RS.err || '' }; })()`);
          rows.push(Object.assign({ K, C, confirmed: Math.floor(C / RB_K) * RB_K > K }, r));
        } finally { P.close(); }
      }
      const conf = rows.filter((r) => r.confirmed), stalled = conf.filter((r) => !r.fin), early = rows.filter((r) => !r.confirmed && r.fin);
      const wrong = rows.filter((r) => r.fin && r.win !== want), bad = rows.filter((r) => r.desync || r.err);
      check(`modes, ${name}: every confirmed deciding knock-out settles without more presses (${conf.length} cells), none decides early, winner side ${want}, no desync`,
        conf.length > 0 && !stalled.length && !early.length && !wrong.length && !bad.length, { stalled: stalled.map((r) => [r.K, r.C]), early: early.map((r) => [r.K, r.C]), wrong: wrong.length, bad: bad.slice(0, 3) });
    }
  }
  const pass = checks.filter(Boolean).length;
  console.log((pass === checks.length ? "ALL PASS " : "FAILED ") + pass + "/" + checks.length);
  process.exit(pass === checks.length ? 0 : 1);
})().catch((e) => { console.log("FAILED threw " + (e && e.stack)); process.exit(1); });
