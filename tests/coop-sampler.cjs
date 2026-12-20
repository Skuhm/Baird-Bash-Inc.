/* Audit 2 validation review V4, the negative control for the shared-run sampler (tests/sample-gate.cjs), in the match lab (one jsdom
   page plays a two-seat co-op run; the test feeds seat 1's presses step by step, so the timing is exact and repeatable).
   The audit's deterministic case (seed 1171): seat 1 presses right from step F - 2; its inputs for F - 2 on arrive late, after the page has
   played past F + 4 on a prediction, and are fed without a screen frame. The old acceptance (min(RS.f, confirmed) > F + 4) then accepts the
   record taken from the prediction while the rollback to F - 2 is still pending; the next frame replays it to the on-time value. The new
   read must refuse while the rollback is pending and, after it, give exactly the on-time record, with the used inputs of F - 4 .. F - 1
   equal to the received ones.
   Run: NODE_PATH=<jsdom, three@0.128.0> BUILD=<index.html> node tests/coop-sampler.cjs */
"use strict";
const { lab } = require("./lab-kit.cjs");
const G = require("./sample-gate.cjs");
const checks = [];
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 1400))); };
const EXPR = `[window.__RS.pls[1].x, window.__RS.pls[1].z]`;
/* late: none (on time), 'diff' (late, and different from the prediction: seat 1 starts pressing right), 'same' (late, but equal to the
   prediction: seat 1 keeps pressing nothing) */
async function one(late, seed) {
  const { P, J, ev } = await lab("coop", 2, { seed });
  try {
    J(`(L.clearUi(), L.step(45), 1)`);
    const F = J(`Math.ceil((RS.f + 12) / 4) * 4`), key = "__smp" + F;
    ev(G.hookJs(F, key, null, EXPR));
    const press = late === "same" ? "null" : `{ mx: 1, mz: 0 }`;
    const r = J(`(() => {
      const feed = () => { while (RS.known[1] < RS.known[0] + 1) RS.T.feed(1, RS.known[1] >= ${F} - 2 ? ${press} : null); };
      while (RS.f < ${F} + 9) { if (${JSON.stringify(late)} === null || RS.known[1] < ${F} - 2) feed(); RS.T.frame(L.t += 1000 / 60); }
      feed();   // the withheld inputs arrive, no screen frame yet
      const old = ${G.oldReadyJs(F)}, rd = ${G.readJs(F, key)}, recOld = JSON.stringify(window.${key});
      RS.T.frame(L.t += 1000 / 60);
      const rd2 = ${G.readJs(F, key)};
      for (let i = 0; i < 70; i++) { feed(); RS.T.frame(L.t += 1000 / 60); }
      const rd3 = ${G.readJs(F, key, 64)};
      return { F: ${F}, old, rd, recOld, rd2, rd3, err: RS.err || "", desync: RS.desync | 0 };
    })()`);
    return r;
  } finally { P.close(); }
}
(async () => {
  const out = {};
  for (const seed of [1171, 2203]) {
    const on = await one(null, seed), diff = await one("diff", seed), same = await one("same", seed);
    const x = (rec) => { try { return JSON.parse(JSON.parse(rec)[0]); } catch (e) { return null; } };
    const onRec = on.rd.ready ? x(on.rd.rec) : null;
    out[seed] = { on, diff, same };
    check(`seed ${seed}, on time: the old and the new acceptance both take the sample at once, nothing pending, one simulation, used inputs equal to the received ones`,
      on.old && on.rd.ready && on.rd.pending === null && on.rd.sims.length === 1 && !on.rd.mismatch && onRec, on.rd);
    check(`seed ${seed}, late and different (the negative control): the old acceptance takes the record while the rollback is pending, and that record is the prediction, not the on-time value`,
      diff.old && diff.rd.pending !== null && JSON.stringify(x(diff.recOld)) !== JSON.stringify(onRec), { old: diff.old, pending: diff.rd.pending, recOld: x(diff.recOld), onRec });
    check(`seed ${seed}, late and different: the new read refuses while the rollback is pending; after the next frame it reads exactly the on-time record (simulated twice: the prediction, then the replay), the used inputs of the four steps before equal to the received ones, and a reread 64 steps later is the same`,
      !diff.rd.ready && diff.rd2.ready && JSON.stringify(x(diff.rd2.rec)) === JSON.stringify(onRec) && diff.rd2.sims.length === 2 && diff.rd2.sims[1].re && !diff.rd2.mismatch &&
        diff.rd3.ready && diff.rd3.rec === diff.rd2.rec && !diff.err && diff.desync === 0, { rd: diff.rd, rd2: diff.rd2, rd3: diff.rd3, onRec });
    check(`seed ${seed}, late but equal to the prediction: nothing to replay, the new read takes it at once, one simulation, the used inputs equal to the received ones`,
      same.rd.ready && same.rd.pending === null && same.rd.sims.length === 1 && !same.rd.mismatch, same.rd);
  }
  const pass = checks.filter(Boolean).length;
  console.log(pass === checks.length ? "ALL PASS " + pass + "/" + checks.length : "FAILED " + pass + "/" + checks.length);
  process.exit(pass === checks.length ? 0 : 1);
})();
