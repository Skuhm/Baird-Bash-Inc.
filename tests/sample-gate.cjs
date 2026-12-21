/* Audit 2 validation review V4, Audit 3 A3-13: when a shared-run sample may be read, and what it must contain to count. Used by
   tests/modes-browser.cjs (real Chromium), tests/coop-sampler.cjs (the match lab, the rollback negative control) and
   tests/sample-controls.cjs (the match lab, the coverage and comparison controls).
   The record hook at step F runs before step F's own inputs, so the record depends on the inputs of the steps before F. A late input for
   one of them arrives in rbPut, which only schedules a rollback (RS.rbTo); the next screen frame replays. The old sampler accepted a
   record once min(RS.f, confirmed) > F + 4, which can be true while that rollback is still pending, so it could read the record from a
   prediction the game was about to replace. Here the page itself reads, in one synchronous call (between screen frames, after any
   rollback has run): every input through F + 4 known, no rollback pending, no replay under way, and the record.
   A3-13: a sample counts only with its evidence complete.
     - Each simulation of F is kept with its run, whether this page played it itself or stepped it as a follower (a campaign match's run
       this page is not in, stepped on settled presses: it keeps no used inputs for the steps before), the seats with a hero in that run,
       and the inputs each seat was played with for the steps F - 4 .. F - 1 (RS.used).
     - The read keeps the final simulation of every run (it used to keep only the last simulation of all runs, which in a campaign match
       can be another run's follower step with nothing recorded). On the page's own run every seat must have its used input recorded
       (null is the game's own mark for a seat with no hero in that run; not recorded is missing evidence), every seat with a hero must
       have played a real input at F - 1, and its received input for each of those steps must be known and equal to the used one.
     - A page with no hero left in its own run (out of a campaign match) is exempt from the own-run evidence, and says so.
     - A3-13 (final, the review at c9dd464): participation is taken at each step of the window, not only at F. Hooks at F - 3 .. F record,
       per run, which seats have a hero once the step before has been played (the game marks a seat's used input null exactly when it has
       no hero at that step, after arrivals: so the record made at the start of step s + 1 says who took part in step s). For each step
       F - 4 .. F - 1 of the page's own run, every seat that took part must have a real used input (not null, not missing) and its received
       input known and equal; a null used input for a seat that took part fails at any step (it used to be checked only at F - 1). Exempt,
       and reported: a seat with no hero at that step (not yet arrived, gone to another run, out of the match), a seat that departed before
       it (its inputs dropped), a step at which the run was frozen (nobody in it: every seat null and no record of the step), and a step
       this page played as a follower before its hero arrived (the record of that step is a follower's and no used input is kept for it).
     - Records are compared run by run across pages; each run must be compared on at least two pages; a page with no record is reported.
     - The game's state checks (RS.finH) are compared per run key (campaign match: step * 8 + run) across pages: every run the page
       recorded must have its key on that page, each key on at least two pages, and all equal. A comparison of one page with itself
       (a singleton) never counts. */
"use strict";
const BACK = 4;
/* install the record hook at step F on one page. world: that run only, null: every run. expr: the record (a JS expression) */
/* who takes part in step st, read at the start of step st + 1 (after step st's arrivals and departures): a campaign match outside Possession,
   the seats with a hero here; otherwise every seat whose inputs were not dropped before st */
const PART = (st) => `(RQ.mw && !(RQ.mw.m === 'poss' && g.pz) ? g.ps.filter(p => p.seat >= 0 && p.seat < RQ.n && !p.mwOut && !(RQ.dropF[p.seat] <= ${st})).map(p => p.seat) : [...Array(RQ.n).keys()].filter(q => !(RQ.dropF[q] <= ${st})))`;
function hookJs(F, key, world, expr) {
  /* A3-13 (final): at the start of each step F - 4 .. F - 1: whether this page plays that step as a follower, and who took part in the step
     before (step F - 1's participation is read by the hook at F) */
  let pre = "";
  for (let h = F - BACK; h < F; h++) pre += `{ const A = window.__RB.atF = window.__RB.atF || {}, prev = A[${h}]; A[${h}] = () => { if (prev) prev(); const RQ = window.__RS, MWx = RQ.T && RQ.T.mw;
    (window.${key}_part = window.${key}_part || []).push({ w: g.mwW | 0, h: ${h}, bg: !!(RQ.mw && MWx && RQ.used === MWx.dU), act: ${PART(h - 1)} }); }; }`;
  return `(() => { ${pre} const A = window.__RB.atF = window.__RB.atF || {}, prev = A[${F}]; A[${F}] = () => { if (prev) prev(); if (${world === null ? "true" : "(g.mwW | 0) === " + world}) {
    const RQ = window.__RS, MWx = RQ.T && RQ.T.mw, w = g.mwW | 0;
    const r = JSON.stringify(${expr}); (window.${key} = window.${key} || {})[w] = r;
    let c = Infinity; for (let q = 0; q < RQ.n; q++) if (RQ.known[q] < RQ.dropF[q]) c = Math.min(c, RQ.known[q]);
    const used = []; for (let q = 0; q < RQ.n; q++) { const u = []; for (let fr = ${F} - ${BACK}; fr < ${F}; fr++) { const v = RQ.used[q].get(fr); u.push(v === undefined ? 'none' : JSON.stringify(v)); } used.push(u); }
    const bg = !!(RQ.mw && MWx && RQ.used === MWx.dU);
    const pz = !!(RQ.mw && RQ.mw.m === 'poss' && g.pz);   // Possession: a spirit's presses count too (as rbSim records them)
    const act = ${PART(F - 1)};
    (window.${key}_part = window.${key}_part || []).push({ w, h: ${F}, bg, act });
    (window.${key}_sims = window.${key}_sims || []).push({ w, at: RQ.f, conf: c, re: !!RQ.re, bg, act, used, rec: r }); } }; })()`;
}
/* the confirmed step: every seat's input known below it (a campaign match: every run has played it, MW.ok) */
const CONF = `(RQ.mw ? RQ.T.mw.ok : RQ.T.conf())`;
/* the old acceptance (kept for the negative control) */
function oldReadyJs(F) { return `(() => { const RQ = window.__RS; return Math.min(RQ.f, ${CONF}) > ${F} + 4; })()`; }
/* the atomic read: ready, why not, the record, every simulation of F, and for the final simulation of each run the used against the
   received inputs, with what evidence is missing */
function readJs(F, key, after) {
  return `(() => { const RQ = window.__RS, conf = ${CONF};
    const ready = Math.min(RQ.f, conf) > ${F} + ${after === undefined ? 4 : after} && RQ.rbTo === Infinity && !RQ.re;
    const out = { ready, f: RQ.f, conf, pending: RQ.rbTo === Infinity ? null : RQ.rbTo, re: !!RQ.re, desync: RQ.desync | 0, err: RQ.err || '' };
    if (!ready) return out;
    out.rec = window.${key} ? JSON.stringify(window.${key}) : null;
    const S = window.${key}_sims || []; out.sims = S.map(s => ({ w: s.w, at: s.at, conf: s.conf, re: s.re, bg: s.bg }));
    const rows = s => { const o = []; for (let q = 0; q < RQ.n; q++) { const row = []; for (let i = 0; i < ${BACK}; i++) { const fr = ${F} - ${BACK} + i, v = RQ.inp[q].get(fr);
      const recv = v === undefined ? 'none' : JSON.stringify(v), used = s.used[q] ? s.used[q][i] : 'none'; row.push({ fr, used, recv, same: used === recv }); } o.push(row); } return o; };
    const lastOf = {}; for (const s of S) lastOf[s.w] = s;
    const PT = window.${key}_part || [], capAt = (w, h) => { let a = null; for (const x of PT) if (x.w === w && x.h === h) a = x; return a; };
    const partAt = (w, st) => capAt(w, st + 1), simAt = (w, st) => capAt(w, st);   // who took part in step st; how this page played step st
    out.runs = {}; out.missing = []; out.mismatch = false;
    for (const w in lastOf) {
      const s = lastOf[w], ins = rows(s), R = { w: +w, bg: s.bg, act: s.act, part: [], inputs: ins, mismatch: false, missUsed: [], missRecv: [], idle: [], noPart: [], stepExempt: [] };
      if (!s.bg) for (let i = 0; i < ${BACK}; i++) {
        const st = ${F} - ${BACK} + i, P = partAt(+w, st), Q = simAt(+w, st), col = ins.map(row => row[i]);
        R.part.push(P ? P.act : null);
        if (Q && Q.bg && col.every(x => x.used === 'none')) { R.stepExempt.push([st, 'followed before arriving']); continue; }   // this page played step st as a follower: no used inputs kept
        if (!P) { if (col.every(x => x.used === 'null')) { R.stepExempt.push([st, 'frozen']); continue; } R.noPart.push(st); }
        for (let q = 0; q < RQ.n; q++) {
          const x = col[q], on = !!P && P.act.indexOf(q) >= 0;
          if (x.used === 'none') R.missUsed.push([q, st]);
          if (x.used !== 'null' && x.used !== 'none' && x.recv !== 'none' && !x.same) R.mismatch = true;   // an input the game played must be the one received
          if (!on) continue;
          if (x.used === 'null') R.idle.push([q, st]);
          if (x.recv === 'none') R.missRecv.push([q, st]);
        }
      }
      out.runs[w] = R;
      if (R.mismatch) out.mismatch = true;
      for (const [q, st] of R.missUsed) out.missing.push('run ' + w + ' seat ' + q + ': input used not recorded at step ' + st);
      for (const [q, st] of R.missRecv) out.missing.push('run ' + w + ' seat ' + q + ': input received not known at step ' + st);
      for (const [q, st] of R.idle) out.missing.push('run ' + w + ' seat ' + q + ': a hero here at step ' + st + ' but no input played');
      for (const st of R.noPart) out.missing.push('run ' + w + ': who took part in step ' + st + ' was not recorded');
    }
    const own = RQ.mw ? RQ.wid : 0, hero = typeof g !== 'undefined' && g && g.ps ? g.ps.find(p => p.seat === RQ.me) : null;
    out.own = own;
    out.exempt = RQ.mw && (!hero || hero.mwOut || hero.dead || RQ.fin) ? 'no hero' : '';
    out.ownSim = S.some(s => !s.bg && s.w === own);
    if (!out.ownSim && !out.exempt) out.missing.push('own run ' + own + ': no simulation of step ' + ${F} + ' played by this page');
    out.inputs = out.runs[own] ? out.runs[own].inputs : S.length ? rows(S[S.length - 1]) : undefined;   // the page's own run, for older readers
    /* Testing 1 Round 5 (BBI-Testing-1-Round-4-Retest.md, "Mode samples": a co-op sample lacked P2's received seat 0 input at F - 4, a
       Possession sample P3's from F - 4 on, with nothing else wrong, and the cause could not be told). Diagnostics only, no check changed:
       when evidence is missing the read also says where the game's own clean-up stood. The game keeps a seat's received inputs down to
       min(confirmed, that seat's known, this step, a match's settled low) - 60 and cleans up at most every 500 ms (rbAfter); an input
       below that bound may have been received and let go before this read, one at or above it was never received. Each missing input
       is listed with the bound, so the next failure says which */
    if (out.missing.length) {
      const lo = []; for (let q = 0; q < RQ.n; q++) lo.push(Math.min(conf, RQ.known[q], RQ.f, RQ.mw && RQ.T.mw ? RQ.T.mw.lo : Infinity) - 60);
      out.diag = { at: Math.round(performance.now()), f: RQ.f, conf, known: Array.from(RQ.known), keptFrom: lo, cleanedAt: Math.round(RQ.pruneAt || 0), mwLo: RQ.mw && RQ.T.mw ? RQ.T.mw.lo : null,
        recv: [].concat(...Object.values(out.runs).map(R => R.missRecv.map(([q, st]) => ({ seat: q, step: st, belowKeptBound: st < lo[q], inMap: RQ.inp[q].has(st) })))) };
    }
    return out; })()`;
}
/* A3-13 (final): the same read made by the page itself at the first moment it is ready (a timer between screen frames), kept for the test
   to collect. A test that polls several browsers one after another can reach a slow page long after F, when the game has already let go
   of the received inputs of the window (they are kept for about 60 steps after the confirmed step); the evidence is then read as missing
   although nothing was wrong. autoJs installs the reader; autoGetJs returns the kept read, or reads now if it is not kept yet */
const autoKey = (key, after) => key + "_auto" + (after === undefined ? "" : "_" + after);
function autoJs(F, key, after) {
  const k = autoKey(key, after);
  /* Round 5 diagnostics: the read also keeps when the reader was set and how many polls it took, so a late read can be told apart */
  return `(() => { if (window.${k}_t || window.${k}) return 1; const t0 = performance.now(), f0 = window.__RS.f; let polls = 0; window.${k}_t = setInterval(() => { polls++; try { const r = ${readJs(F, key, after)}; if (r.ready) { r.auto = true; r.autoWait = { set: Math.round(t0), ms: Math.round(performance.now() - t0), polls, fromStep: f0 }; window.${k} = r; clearInterval(window.${k}_t); window.${k}_t = 0; } } catch (e) {} }, 15); return 1; })()`;
}
function autoGetJs(F, key, after) { const k = autoKey(key, after); return `(window.${k} || ${readJs(F, key, after)})`; }
/* the next state check after F on one page: its final fingerprint of the whole game (RS.finH), once confirmed.
   In a campaign match each run has its own check number (step * 8 + run). hashJs: one run (world null: this page's own run);
   hashesJs: every run of the match (world null) or one */
function hashJs(F, world) {
  return `(() => { const RQ = window.__RS, H = Math.ceil((${F} + 1) / RQ.hashEvery) * RQ.hashEvery, w = ${world === null || world === undefined ? "RQ.wid" : world}, k = RQ.mw ? H * 8 + w : H;
    return { H, k, have: RQ.finH.has(k), h: RQ.finH.has(k) ? RQ.finH.get(k) : null, bad: RQ.badH.has(k), desync: RQ.desync | 0 }; })()`;
}
function hashesJs(F, world) {
  return `(() => { const RQ = window.__RS, H = Math.ceil((${F} + 1) / RQ.hashEvery) * RQ.hashEvery;
    const ws = RQ.mw ? ${world === null || world === undefined ? "RQ.T.mw.ws.map(W => W.i)" : "[" + world + "]"} : [0];
    return ws.map(w => { const k = RQ.mw ? H * 8 + w : H; return { w, H, k, have: RQ.finH.has(k), h: RQ.finH.has(k) ? RQ.finH.get(k) : null, bad: RQ.badH.has(k), own: !RQ.mw || w === RQ.wid }; }); })()`;
}
/* the same run's check on every page that has it agrees. A3-13: compared counts only keys held by two pages or more; a key on one page
   alone is a singleton and never a comparison */
function hashAgree(hashes) {
  const by = new Map();
  for (const h of hashes) if (h && h.have) { if (!by.has(h.k)) by.set(h.k, []); by.get(h.k).push(h.h); }
  const groups = [...by.entries()].map(([k, v]) => ({ k, n: v.length, vals: new Set(v).size }));
  const singles = groups.filter((x) => x.n < 2).map((x) => x.k), disagree = groups.filter((x) => x.vals > 1).map((x) => x.k);
  const compared = groups.filter((x) => x.n >= 2).length;
  return { same: disagree.length === 0, groups: groups.length, compared, singles, disagree, ok: groups.length > 0 && disagree.length === 0 && singles.length === 0 };
}
/* A3-13: per page, the list from hashesJs, and the page's record (the runs it simulated at F). Every run a page recorded must have its key
   on that page; every key two pages or more; all equal */
function hashAgreeRuns(lists, recs) {
  const flat = [], missing = [];
  lists.forEach((L, i) => {
    const runs = (() => { try { return Object.keys(JSON.parse(recs[i] || "null") || {}).map(Number); } catch (e) { return []; } })();
    for (const h of L || []) { if (h && h.have) flat.push(h); else if (h && runs.indexOf(h.w) >= 0) missing.push({ page: i, k: h.k, w: h.w }); }
  });
  const A = hashAgree(flat);
  return Object.assign(A, { missing, ok: A.ok && missing.length === 0 });
}
/* A3-13: records compared run by run. recs: per page, the JSON of { run: record } (or null); exempt: per page, a reason the page may lack
   its own run. Every run on two pages or more and the same on all; a page with no record at all is reported (and fails unless exempt) */
function recAgree(recs, exempt) {
  const by = new Map(), absent = [];
  recs.forEach((r, i) => {
    let m = null; try { m = JSON.parse(r || "null"); } catch (e) { m = null; }
    if (!m || typeof m !== "object" || !Object.keys(m).length) { absent.push(i); return; }
    for (const w of Object.keys(m)) { if (!by.has(w)) by.set(w, []); by.get(w).push(m[w]); }
  });
  const runs = [...by.entries()].map(([w, v]) => ({ w: +w, n: v.length, same: new Set(v).size === 1 }));
  const singles = runs.filter((x) => x.n < 2).map((x) => x.w), disagree = runs.filter((x) => !x.same).map((x) => x.w);
  const badAbsent = absent.filter((i) => !(exempt && exempt[i]));
  return { ok: runs.length > 0 && !singles.length && !disagree.length && !badAbsent.length, same: !disagree.length, runs, singles, disagree, absent };
}
module.exports = { BACK, hookJs, readJs, autoJs, autoGetJs, oldReadyJs, hashJs, hashesJs, hashAgree, hashAgreeRuns, recAgree };
