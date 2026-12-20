/* Audit 2 validation review V4: when a shared-run sample may be read. Used by tests/modes-browser.cjs (real Chromium) and
   tests/coop-sampler.cjs (the match lab, the negative control).
   The record hook at step F runs before step F's own inputs, so the record depends on the inputs of the steps before F. A late input for
   one of them arrives in rbPut, which only schedules a rollback (RS.rbTo); the next screen frame replays. The old sampler accepted a
   record once min(RS.f, confirmed) > F + 4, which can be true while that rollback is still pending, so it could read the record from a
   prediction the game was about to replace. Here the page itself reads, in one synchronous call (between screen frames, after any
   rollback has run): every input through F + 4 known, no rollback pending, no replay under way, and the record. The hook also keeps, for
   every simulation of F, the inputs each seat used for the steps F - 4 .. F - 1 (RS.used: what the step was actually played with), so the
   sample can show, for each of those steps, the used input against the received one. */
"use strict";
const BACK = 4;
/* install the record hook at step F on one page. world: that run only, null: every run. expr: the record (a JS expression) */
function hookJs(F, key, world, expr) {
  return `(() => { const A = window.__RB.atF = window.__RB.atF || {}, prev = A[${F}]; A[${F}] = () => { if (prev) prev(); if (${world === null ? "true" : "(g.mwW | 0) === " + world}) {
    const r = JSON.stringify(${expr}); (window.${key} = window.${key} || {})[g.mwW | 0] = r;
    const RQ = window.__RS; let c = Infinity; for (let q = 0; q < RQ.n; q++) if (RQ.known[q] < RQ.dropF[q]) c = Math.min(c, RQ.known[q]);
    const used = []; for (let q = 0; q < RQ.n; q++) { const u = []; for (let fr = ${F} - ${BACK}; fr < ${F}; fr++) { const v = RQ.used[q].get(fr); u.push(v === undefined ? 'none' : JSON.stringify(v)); } used.push(u); }
    (window.${key}_sims = window.${key}_sims || []).push({ w: g.mwW | 0, at: RQ.f, conf: c, re: !!RQ.re, used, rec: r }); } }; })()`;
}
/* the confirmed step: every seat's input known below it (a campaign match: every run has played it, MW.ok) */
const CONF = `(RQ.mw ? RQ.T.mw.ok : RQ.T.conf())`;
/* the old acceptance (kept for the negative control) */
function oldReadyJs(F) { return `(() => { const RQ = window.__RS; return Math.min(RQ.f, ${CONF}) > ${F} + 4; })()`; }
/* the atomic read: ready, why not, the record, every simulation of F, and for the last one the used against the received inputs */
function readJs(F, key, after) {
  return `(() => { const RQ = window.__RS, conf = ${CONF};
    const ready = Math.min(RQ.f, conf) > ${F} + ${after === undefined ? 4 : after} && RQ.rbTo === Infinity && !RQ.re;
    const out = { ready, f: RQ.f, conf, pending: RQ.rbTo === Infinity ? null : RQ.rbTo, re: !!RQ.re, desync: RQ.desync | 0, err: RQ.err || '' };
    if (!ready) return out;
    out.rec = window.${key} ? JSON.stringify(window.${key}) : null;
    const S = window.${key}_sims || []; out.sims = S.map(s => ({ at: s.at, conf: s.conf, re: s.re }));
    const last = S[S.length - 1];
    if (last) { out.inputs = []; for (let q = 0; q < RQ.n; q++) { const row = []; for (let i = 0; i < ${BACK}; i++) { const fr = ${F} - ${BACK} + i, v = RQ.inp[q].get(fr);
      const recv = v === undefined ? 'none' : JSON.stringify(v); row.push({ fr, used: last.used[q][i], recv, same: last.used[q][i] === recv }); } out.inputs.push(row); } }
    /* only a step that recorded what it used counts: 'null' is a seat with no hero in this run, 'none' a run this page plays as a follower
       in a campaign match (it keeps no used inputs for it) */
    out.mismatch = (out.inputs || []).some(r => r.some(x => !x.same && x.recv !== 'none' && x.used !== 'null' && x.used !== 'none'));
    return out; })()`;
}
/* the next state check after F on one page: its final fingerprint of the whole game (RS.finH), once confirmed */
/* in a campaign match each run has its own check number (step * 8 + run); world null: this page's own run. Pages are compared run by run */
function hashJs(F, world) {
  return `(() => { const RQ = window.__RS, H = Math.ceil((${F} + 1) / RQ.hashEvery) * RQ.hashEvery, w = ${world === null || world === undefined ? "RQ.wid" : world}, k = RQ.mw ? H * 8 + w : H;
    return { H, k, have: RQ.finH.has(k), h: RQ.finH.has(k) ? RQ.finH.get(k) : null, bad: RQ.badH.has(k), desync: RQ.desync | 0 }; })()`;
}
/* the same run's check on every page that has it agrees; how many pages were compared */
function hashAgree(hashes) {
  const by = new Map();
  for (const h of hashes) if (h && h.have) { if (!by.has(h.k)) by.set(h.k, new Set()); by.get(h.k).add(h.h); }
  const compared = [...by.values()].filter((v) => v.size >= 1).length;
  return { same: [...by.values()].every((v) => v.size === 1), groups: by.size, compared };
}
module.exports = { BACK, hookJs, readJs, oldReadyJs, hashJs, hashAgree };
