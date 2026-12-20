/* Audit 3 A3-13: the shared-run sample's evidence (tests/sample-gate.cjs) in all six online modes, in the match lab. Two copies of the
   same lab (one jsdom page each, the same seed and the same presses, so every run is played identically on both) stand in for two
   browsers: genuine matching traces must pass, and each kind of missing or wrong evidence must fail.
     genuine: per mode, the record of every run compared on both copies, the final inputs of each run and seat (the page's own run fully
              recorded, used equal to received, every hero with an input), the state check of every run on both copies and equal
     negatives (each must fail): a used input not recorded for a seat, a hero with no input at F - 1, a used input that differs from the
              received one, a received input missing, the page's own simulation missing, a record missing, a reread that changed, a
              state check that differs, a state check missing on the page that recorded that run, a comparison with one copy alone
              (records and checks), Probe 4's three singleton keys, the page's own simulation with nothing recorded (as Probe 4's Teams case)
     exemptions (must hold, and only where valid): a campaign match's follower runs (no used inputs kept), seats with no hero in a run
              (recorded as null), a page with no hero left in its own run
   Run: NODE_PATH=<jsdom, three@0.128.0> [BUILD=<index.html>] [MODES=coop,ffa] node tests/sample-controls.cjs */
"use strict";
const { lab } = require("./lab-kit.cjs");
/* GATE: another copy of the sample gate (the historical control: the gate as it was at 89fde5b, which must accept negatives) */
const G = require(process.env.GATE ? require("path").resolve(process.env.GATE) : "./sample-gate.cjs");
const OLD = !G.recAgree;   // the old gate: no per-run evidence; its acceptance as tests/modes-browser.cjs used it
if (OLD) console.log("GATE " + process.env.GATE + " (the old acceptance: same records, stable reread, no mismatch, the page's own state check on two pages)");
const MODES = (process.env.MODES || "coop,ffa,pvpve,teams,poss,arena").split(",");
const checks = [];
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 1600))); };
const SPEC = { coop: [2, {}], ffa: [3, {}], pvpve: [3, {}], teams: [4, { sh: 1 }], poss: [3, {}], arena: [3, {}] };
const REC = `[g.mwW | 0, g.scene, g.area || null, g.enemies.filter(e => !e.dead).length, g.ps.filter(q => q.seat >= 0 || !window.__RS.mw).map(q => [q.seat, Math.round(q.hp), Math.round(q.x * 10) / 10, Math.round(q.z * 10) / 10, q.mwOut || ''])]`;
const sampleOk = (reads, later, lists) => {
  if (OLD) {
    const recs = reads.map((r) => r.rec || "null"), same = recs.every((r) => r === recs[0]), stable = later.every((r, i) => r.rec === reads[i].rec), mismatch = reads.some((r) => r.mismatch);
    const flat = [].concat(...lists.map((L) => (Array.isArray(L) ? L : [L]))), HA = G.hashAgree(flat), hashSame = HA.same && HA.groups > 0 && flat.filter((h) => h && h.have).length >= 2;
    return { ok: same && stable && !mismatch && hashSame, same, stable, mismatch, HA };
  }
  const RA = G.recAgree(reads.map((r) => r.rec), reads.map((r) => r.exempt)), HA = G.hashAgreeRuns(lists, reads.map((r) => r.rec));
  const missing = [].concat(...reads.map((r) => r.missing || [])), mismatch = reads.some((r) => r.mismatch), stable = later.every((r, i) => r.rec === reads[i].rec);
  return { ok: RA.ok && HA.ok && !missing.length && !mismatch && stable, RA, HA, missing, mismatch, stable };
};

(async () => {
  for (const mode of MODES) {
    const [n, o] = SPEC[mode];
    const A = await lab(mode, n, Object.assign({ seed: 1022 }, o)), B = await lab(mode, n, Object.assign({ seed: 1022 }, o));
    try {
      const both = (js) => [A.J(js), B.J(js)];
      /* the copies' screen clocks start apart, so each plays up to the same step numbers (the steps themselves are the same: the same
         presses at the same step numbers) */
      const to = (x) => both(`(L.until(() => RS.f >= ${x} && (!RS.mw || RS.T.mw.ok >= ${x} - 8), 3000), RS.f >= ${x})`);
      to(80);
      const f = 96, key = "__sc" + f;
      A.ev(G.hookJs(f, key, null, REC)); B.ev(G.hookJs(f, key, null, REC));
      to(f + 30);
      const reads = both(G.readJs(f, key));
      const inpSave = A.J(`(() => { const RQ = window.__RS, o = []; for (let q = 0; q < RQ.n; q++) { const r = []; for (let fr = ${f - G.BACK}; fr < ${f}; fr++) r.push(RQ.inp[q].has(fr) ? JSON.stringify(RQ.inp[q].get(fr)) : null); o.push(r); } return o; })()`);
      to(f + 100);
      const later = both(G.readJs(f, key, 64));
      to(f + 160);
      const lists = OLD ? both(G.hashJs(f, null)).map((h) => [Object.assign(h, { w: 0, own: true })]) : both(G.hashesJs(f, null));
      const g0 = sampleOk(reads, later, lists);
      const mw = mode !== "coop", own = reads[0].own || 0, R0 = reads[0].runs ? reads[0].runs[own] : null;
      check(`${mode} genuine: both copies ready, every run's record on both and equal, the page's own run fully recorded (every seat's used input, every hero playing at F - 1, used equal to received), every run's state check on both and equal`,
        OLD ? g0.ok : reads.every((r) => r.ready && r.ownSim && !r.exempt) && g0.ok && R0 && !R0.bg && R0.act.length > 0, { g0, R0: R0 && { act: R0.act, miss: [R0.missUsed, R0.missRecv, R0.idle] }, sims: reads[0].sims });
      if (mw && !OLD) {
        const bgRuns = Object.values(reads[0].runs).filter((x) => x.bg);
        check(`${mode} follower exemption: the runs this page only follows are simulated as followers (no used inputs kept) and their missing used inputs are not counted; seats with no hero in the page's own run are recorded as null, not as missing`,
          (mode === "pvpve" || mode === "poss" || mode === "arena" ? bgRuns.length === 0 : bgRuns.length > 0) && g0.ok && R0.inputs.every((row, q) => R0.act.indexOf(q) >= 0 || row.every((x) => x.used === "null")),
          { bg: bgRuns.map((x) => x.w), act: R0.act, rows: R0.inputs.map((row) => row.map((x) => x.used)) });
      }
      /* the negatives: each changes one thing on copy A (or drops a copy) and must make the sample fail */
      const neg = {};
      const tamper = (js) => A.J(`(() => { const RQ = window.__RS, S = window.${key}_sims, s = S.filter(x => !x.bg && x.w === (RQ.mw ? RQ.wid : 0)).pop(), q = s.act ? s.act[0] : RQ.me; ${js}; return 1; })()`);
      /* the received inputs of the window as the genuine read saw them: by the time of the negatives the game has played on and may have
         let go of them, which would make every negative fail for that reason alone. They are put back before each reread, and an
         untampered reread must pass (so each negative fails because of what it changed) */
      const reread = () => { A.J(`(() => { const RQ = window.__RS, S = ${JSON.stringify(inpSave)}; S.forEach((r, q) => r.forEach((v, i) => { if (v !== null && window.__noPut !== q + ':' + (${f - G.BACK} + i)) RQ.inp[q].set(${f - G.BACK} + i, JSON.parse(v)); })); return 1; })()`); return [A.J(G.readJs(f, key)), reads[1]]; };
      const save = A.J(`JSON.stringify(window.${key}_sims)`);
      if (!OLD) { const base = sampleOk(reread(), later, lists); check(`${mode} baseline for the negatives: the untampered reread, made when the negatives are, passes`, base.ok, base); }
      const restore = () => A.J(`(window.${key}_sims = JSON.parse(${JSON.stringify(save)}), 1)`);
      tamper("s.used[q][1] = 'none'"); neg.usedMissing = sampleOk(reread(), later, lists); restore();
      tamper("s.used[q][3] = 'null'"); neg.heroIdle = sampleOk(reread(), later, lists); restore();
      tamper("s.used[q][2] = JSON.stringify('zz')"); neg.usedDiffers = sampleOk(reread(), later, lists); restore();
      tamper("window.__keepS = window.__keepS || []; window.__keepS.push(S.splice(S.indexOf(s), 1)[0])"); neg.ownSimMissing = sampleOk(reread(), later, lists); restore();
      /* a simulation with nothing recorded (as a follower's can be) that claims to be the page's own: counted, and fails */
      if (mw) { A.J(`(() => { const RQ = window.__RS, S = window.${key}_sims, s = S.filter(x => !x.bg && x.w === RQ.wid).pop(); s.used = s.used.map(u => u.map(() => 'none')); return 1; })()`); neg.nothingRecordedAsOwn = sampleOk(reread(), later, lists); restore(); }
      { const k0 = A.J(`JSON.stringify(window.${key})`); A.J(`(delete window.${key}, 1)`); neg.recordMissing = sampleOk(reread(), later, lists); A.J(`(window.${key} = JSON.parse(${JSON.stringify(k0)}), 1)`); }
      { const L2 = [reads[0], Object.assign({}, later[1], { rec: (() => { const m = JSON.parse(later[1].rec); const w = Object.keys(m)[0]; m[w] = m[w] + " "; return JSON.stringify(m); })() })]; neg.rereadChanged = sampleOk(reads, L2, lists); }
      { const L2 = [lists[0], lists[1].map((h, i) => i === 0 ? Object.assign({}, h, { h: (h.h ^ 1) }) : h)]; neg.checkDiffers = sampleOk(reads, later, L2); }
      { const L2 = [lists[0].map((h) => h.own ? Object.assign({}, h, { have: false, h: null }) : h), lists[1]]; neg.ownCheckMissing = sampleOk(reads, later, L2); }
      neg.oneCopy = sampleOk([reads[0]], [later[0]], [lists[0]]);
      /* a page with no hero left in its own run (a campaign match): exempt from the own-run evidence, and only then */
      let ex = null;
      if (mw && mode !== "poss" && !OLD) ex = A.J(`(() => { const RQ = window.__RS, h = g.ps.find(p => p.seat === RQ.me); const was = h.mwOut; h.mwOut = 'out'; const r = ${G.readJs(f, key)}; h.mwOut = was; return { exempt: r.exempt, missing: r.missing }; })()`);
      /* A3-13 (final): at every step of the window, for a seat that took part in that step, a null, missing or different used input must
         fail on its own, with every other piece of evidence intact (the review's control was null at F - 4) */
      const stepNeg = {};
      if (!OLD) for (let i = 0; i < G.BACK; i++) {
        const st = f - G.BACK + i, part = R0 && R0.part ? R0.part[i] : R0 ? R0.act : null, qq = part && part.length ? part[0] : null;
        if (qq === null) { stepNeg["step" + st] = { ok: true, why: "no seat took part" }; continue; }
        for (const [kind, v] of [["null", "'null'"], ["none", "'none'"], ["differs", "JSON.stringify('zz')"]]) {
          tamper(`s.used[${qq}][${i}] = ${v}`); stepNeg[kind + "@" + st + "/seat" + qq] = sampleOk(reread(), later, lists); restore();
        }
      }
      if (!OLD) {
        /* who took part in a step not recorded (its participation record removed) */
        const savP = A.J(`JSON.stringify(window.${key}_part || [])`);
        A.J(`(() => { const RQ = window.__RS, w = RQ.mw ? RQ.wid : 0; window.${key}_part = (window.${key}_part || []).filter(x => !(x.w === w && x.h === ${f - 1})); return 1; })()`);
        stepNeg.partMissing = sampleOk(reread(), later, lists);
        A.J(`(window.${key}_part = JSON.parse(${JSON.stringify(savP)}), 1)`);
        const bad = Object.entries(stepNeg).filter(([, v]) => v.ok && !v.why).map(([k]) => k), tried = Object.keys(stepNeg).filter((k) => !stepNeg[k].why);
        check(`${mode} every step of the window (F - 4 .. F - 1): for a seat that took part, a null, missing or different used input fails on its own, and so does a missing participation record (${tried.length} controls)`,
          tried.length >= 3 * G.BACK + 1 && bad.length === 0, { bad, tried, part: R0 && R0.part });
        /* departure (synthetic, on the reader alone): a seat recorded as not taking part from F - 2 on may have null used and no received input there */
        A.J(`(() => { const RQ = window.__RS, w = RQ.mw ? RQ.wid : 0, S = window.${key}_sims, s = S.filter(x => !x.bg && x.w === w).pop(), q = s.act[s.act.length - 1];
          for (const x of (window.${key}_part || [])) if (x.w === w && x.h >= ${f - 1}) x.act = x.act.filter(y => y !== q);
          s.used[q][2] = 'null'; s.used[q][3] = 'null'; window.__depQ = q; return 1; })()`);
        const dep = A.J(G.readJs(f, key));
        A.J(`(window.${key}_part = JSON.parse(${JSON.stringify(savP)}), 1)`); restore();
        check(`${mode} departure exemption: a seat that took no part from step ${f - 2} on (as after leaving) may have null used inputs there; nothing missing, no mismatch`,
          !dep.missing.length && !dep.mismatch, { missing: dep.missing, part: dep.runs && dep.runs[dep.own] && dep.runs[dep.own].part });
      }
      tamper("window.__noPut = q + ':' + " + (f - 2) + "; RQ.inp[q].delete(" + (f - 2) + ")"); neg.recvMissing = sampleOk(reread(), later, lists);   // last: the page's received input is gone for good
      const failed = Object.entries(neg).filter(([, v]) => !v.ok).map(([k]) => k), passed = Object.entries(neg).filter(([, v]) => v.ok).map(([k]) => k);
      check(`${mode} negatives: every kind of missing or wrong evidence fails the sample (${Object.keys(neg).join(", ")})`, passed.length === 0, { passed, detail: Object.fromEntries(passed.map((k) => [k, neg[k]])) });
      if (ex && !OLD) check(`${mode} no-hero exemption: with this page's hero out of the match the read says so (exempt) and asks no own-run evidence; with the hero back it is not exempt`, ex.exempt === "no hero" && !ex.missing.length && !reads[0].exempt, ex);
      if (mode === "teams" && !OLD) {
        const last = reads[0].sims[reads[0].sims.length - 1], oldRows = A.J(`(() => { const RQ = window.__RS, S = window.${key}_sims, s = S[S.length - 1]; return s.used.map(u => u.slice()); })()`);
        check("teams, Probe 4's case: the last simulation of all runs is the other team's run, played here as a follower, where this page's seats 0 and 2 have no input of their own (null or not recorded), and the old read took it as the evidence; the new read keeps each run's own final simulation, and on this page's run seats 0 and 2 are fully recorded and equal to what was received",
          last.bg && last.w !== reads[0].own && [0, 2].every((q) => oldRows[q].every((x) => x === "null" || x === "none")) && R0.act.slice().sort().join() === "0,2" && [0, 2].every((q) => R0.inputs[q].every((x) => x.used !== "none" && x.used !== "null" && x.same)),
          { last, act: R0.act, oldRows });
      }
    } catch (e) { check(`${mode} (could not run: ${String(e).slice(0, 300)})`, false); }
    finally { A.P.close(); B.P.close(); }
  }
  /* A3-13 (final): a transfer inside the window (match lab, Duel: P1 visits P2's run). The window of a sample just after P1 arrives holds
     steps this page played as a follower before arriving (exempt, reported) and steps where P1 took part (a real input required) */
  if (!OLD && (process.env.TRANSFER || "1") !== "0") {
    const { lab: lab2, AID } = require("./lab-kit.cjs");
    const { P, L, J, ev } = await lab2("duel", 2, { seed: 1022 });
    try {
      L("L.step(20)"); L("L.clearUi()");
      L(`(${AID.gold(0, 100)}, ${AID.gold(1, 100)}, ${AID.sturdy(0, 0)}, ${AID.sturdy(1, 1)}, L.reach(L.f2()))`);
      L(`(${AID.shop(0)}, ${AID.shop(1)}, L.reach(L.f2()))`);
      L("L.cmd(0, ['T', 0, 0]), L.step(6)"); L("L.clearUi()");
      L(`(${AID.fight(0, "vault")}, ${AID.fight(1, "swarm")}, L.reach(L.f2()), L.step(60), L.settle())`);
      const f0 = J("RS.f"); for (let F = f0 + 6; F < f0 + 160; F++) ev(G.hookJs(F, "__tr" + F, null, "[g.mwW | 0, g.ps.length]"));
      L("L.cmd(0, ['V', 1, 0])"); L("L.until(() => RS.wid === 1 && !!L.hero(0) && !RS.lp.mwOut, 400)"); L("L.step(40), L.settle()");
      const a = J("RS.T.xfer()").filter((n) => n.ph === "arrive" && n.seat === 0 && n.to === 1).pop();
      const rd = (F) => J(G.readJs(F, "__tr" + F));
      /* the first sample after the arrival whose final simulation of P2's run this page played as its own (before it, this page still
         followed that run, and such a sample has no simulation of its own: it is refused, not exempt) */
      let F1 = a.f; while (F1 < a.f + 40) { const r = rd(F1); if (r.ownSim && r.runs[r.own] && !r.runs[r.own].bg) break; F1++; }
      const g1 = rd(F1), R1 = g1.runs && g1.runs[g1.own];
      check("transfer inside the window: just after P1 arrives in P2's run, the steps this page played as a follower are exempt (and reported), P1 takes part from the arrival on, and nothing is missing",
        g1.own === 1 && R1 && !R1.bg && !g1.missing.length && !g1.mismatch && R1.stepExempt && R1.stepExempt.length > 0 && R1.stepExempt.every(([, why]) => why === "followed before arriving") &&
        R1.part && R1.part.some((p) => p && p.indexOf(0) >= 0), { arrive: a.f, F1, missing: g1.missing, R1 });
      const F2 = F1 + 4, k2 = "__tr" + F2, g2 = rd(F2), R2 = g2.runs && g2.runs[g2.own];
      const i2 = R2 && R2.part ? R2.part.findIndex((p, i) => p && p.indexOf(0) >= 0 && R2.inputs[0][i].used !== "none" && R2.inputs[0][i].used !== "null") : -1;
      ev(`(() => { const S = window.${k2}_sims, s = S.filter(x => !x.bg && x.w === 1).pop(); window.__keep2 = s.used[0][${i2}]; s.used[0][${i2}] = 'null'; return 1; })()`);
      const g3 = rd(F2);
      check("transfer inside the window: after arriving, a null used input for P1 at a step P1 took part in fails (with the genuine read of that window passing)",
        R2 && !g2.missing.length && !g2.mismatch && i2 >= 0 && g3.missing.some((m) => /seat 0: a hero here at step/.test(m)), { i2, g2: g2.missing, g3: g3.missing, part: R2 && R2.part });
    } catch (e) { check("transfer control (could not run: " + String(e).slice(0, 300) + ")", false); }
    finally { P.close(); }
  }
  {
    const r = G.hashAgree([960, 961, 962].map((k) => ({ k, have: true, h: k })));
    const c = G.hashAgree([{ k: 960, have: true, h: 1 }, { k: 960, have: true, h: 2 }]);
    const okp = G.hashAgree([{ k: 960, have: true, h: 1 }, { k: 960, have: true, h: 1 }]);
    check("Probe 4's three singleton keys (960, 961, 962, one page each): no comparison (compared 0) and not ok; two pages disagreeing on one key: not ok; two pages agreeing: ok",
      !r.ok && r.compared === 0 && r.singles.length === 3 && !c.ok && okp.ok && okp.compared === 1, { r, c, okp });
  }
  const pass = checks.filter(Boolean).length;
  console.log(pass === checks.length ? "ALL PASS " + pass + "/" + checks.length : "FAILED " + pass + "/" + checks.length);
  process.exit(pass === checks.length ? 0 : 1);
})();
