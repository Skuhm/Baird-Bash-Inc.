// Testing 1 Round 6 (test only): the Duel test's health attribution (Audit 3 A3-10 in tests/duel.cjs), as a reader of its own, with
// controls. BBI-Testing-1-Round-5-Retest.md ("Duel health attribution", reproduced twice) found the reader calling a legitimate
// status pulse unexplained: it recognised a burn or shock pulse only when the status's tick timer went up (it wraps by its interval on an
// ordinary pulse), but on the pulse that ends the status the game's tickAway deals the damage and then clears the timer to zero in the
// same step (arrival 12110 with 53 HP, shock 1, shockT 1.0666666666666735, shockTick 0.0666666666666671, shockD 1.5: 53→51→49→47, the
// last −2 at 12174 when the timer went to zero; arrival 11341 with 73 HP, shockT 1.45, shockTick 0.45, shockD 3.25: 73→70→67→64, the
// last −3 at 11428).
// The reader now applies the game's own rule to the step's starting state: a burn (or shock) deals a pulse on a step when it is active
// and its tick timer, less the step, reaches 1e-8 or less (index.html tickAway: `e.shockTick -= dt; if (e.shockTick <= 1e-8) ...`),
// whatever the timer reads after the step (wrapped by its interval, or cleared to zero by the expiry in the same step). The pulse's
// amount is the carried amount through the hero's damage rule (max(1, round(amount × multiplier))); burn and shock pulses on one step
// add up. A step's health change is explained only by: a hit (invulnerability restarted, a loss), the status pulses due on that step
// with exactly their amounts, or the medic test aid (a heal to full on its step). Anything else is listed as unexplained.
// Controls (run this file): the retest's two traces and ordinary pulses, replayed through the game's own tickAway taken from index.html,
// are explained, final pulses included; a status that expires on a step with no pulse due deals nothing and is not used to explain a
// change; a wrong amount at a final or ordinary pulse, a change on a step with no pulse due, and a heal off the medic's step are
// unexplained; a burn and a shock pulse on one step explain their sum and not one of them alone; the old reader is kept here and fails
// the retest's traces (the negative control).
// Run: node tests/duel-attr.cjs [BUILD=<index.html>]
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");

/* trace entry fields, as tests/duel.cjs records them before each step plays */
const F = { hp: 0, iframe: 1, burn: 2, burnTick: 3, burnT: 4, shock: 5, shockTick: 6, shockT: 7, burnD: 8, shockD: 9, mwOut: 10, dead: 11, maxHp: 12 };

/* tr: [[step, entry], ...] in order, each entry the state before that step plays (so cur − prev is what the previous step did);
   start: the state the first entry follows; o: { dt, landed(amount), medAt(step) }. Returns { ok, steps, seen, sum, un } */
function reconcile(tr, start, o) {
  let prev = start, sum = 0;
  const un = [], seen = { burn: 0, shock: 0, burnFinal: 0, shockFinal: 0, hit: 0, medic: 0 };
  const due = (on, tick) => on > 0 && tick - o.dt <= 1e-8;   /* the game's rule, on the step's starting state */
  for (const [fr, cur] of tr) {
    if (cur[F.mwOut] || cur[F.dead]) break;
    const d = Math.round((cur[F.hp] - prev[F.hp]) * 1000) / 1000;
    if (d !== 0) {
      const bT = due(prev[F.burn], prev[F.burnTick]), sT = due(prev[F.shock], prev[F.shockTick]), hit = cur[F.iframe] > prev[F.iframe] + 1e-9;
      const ticks = (bT ? o.landed(prev[F.burnD]) : 0) + (sT ? o.landed(prev[F.shockD]) : 0);
      const bEnd = bT && prev[F.burnT] - o.dt <= 1e-8, sEnd = sT && prev[F.shockT] - o.dt <= 1e-8;
      if (d > 0 && o.medAt(fr) && cur[F.hp] === cur[F.maxHp]) seen.medic++;
      else if (hit && d < 0) seen.hit++;
      else if ((bT || sT) && Math.abs(-d - ticks) < 1e-6) { if (bT) seen[bEnd ? "burnFinal" : "burn"]++; if (sT) seen[sEnd ? "shockFinal" : "shock"]++; }
      else un.push({ fr, d, bT, sT, bEnd, sEnd, hit, ticks });
      sum += d;
    }
    prev = cur;
  }
  return { ok: tr.length > 0 && !un.length, steps: tr.length, seen, sum: Math.round(sum * 10) / 10, un: un.slice(0, 5) };
}
/* Round 5's reader, kept for the negative control: a pulse only when the tick timer went up */
function reconcileOld(tr, start, o) {
  let prev = start; const un = [];
  for (const [fr, cur] of tr) {
    if (cur[F.mwOut] || cur[F.dead]) break;
    const d = Math.round((cur[F.hp] - prev[F.hp]) * 1000) / 1000;
    if (d !== 0) {
      const bT = prev[F.burn] > 0 && cur[F.burnTick] > prev[F.burnTick] + 1e-9, sT = prev[F.shock] > 0 && cur[F.shockTick] > prev[F.shockTick] + 1e-9, hit = cur[F.iframe] > prev[F.iframe] + 1e-9;
      const ticks = (bT ? o.landed(prev[F.burnD]) : 0) + (sT ? o.landed(prev[F.shockD]) : 0);
      if (!(d > 0 && o.medAt(fr) && cur[F.hp] === cur[F.maxHp]) && !(hit && d < 0) && !((bT || sT) && Math.abs(-d - ticks) < 1e-6)) un.push({ fr, d });
    }
    prev = cur;
  }
  return { ok: tr.length > 0 && !un.length, un };
}
module.exports = { reconcile, reconcileOld, F };

if (require.main === module) {
  const html = fs.readFileSync(process.env.BUILD || path.join(__dirname, "..", "index.html"), "utf8");
  const grab = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); if (i < 0 || j < 0) throw Error("not found in index.html: " + a); return html.slice(i, j); };
  const STEP = +/const STEP = 1 \/ (\d+);/.exec(html)[1], dt = 1 / STEP, burnTick = +/burnTick: ([\d.]+),/.exec(html)[1];
  /* the game's own tickAway, run with the hero damage rule (multiplier m) in place of pvpHurt */
  const make = (m) => { const ctx = { TUNE: { burnTick }, PVP_LAST: 0, pop() {}, popAt: () => [0, 0, 0], fmt: (x) => String(x), m };
    ctx.pvpHurt = (e, amt) => { const d = Math.max(1, Math.round(amt * ctx.m)); e.hp -= d; ctx.PVP_LAST = d; return true; };
    vm.createContext(ctx); vm.runInContext(grab("function tickAway(e, dt, k) {", "function tickBurn(e,dt)"), ctx); return ctx; };
  const entry = (e) => [e.hp, e.iframe || 0, e.burn || 0, e.burnTick || 0, e.burnT || 0, e.shock || 0, e.shockTick || 0, e.shockT || 0, e.burnD, e.shockD, false, false, e.maxHp];
  /* replay: the hero arrives at step f0 with state e, then n steps of the game's status ticks; `edit(step, e)` alters the state (a hit,
     a wrong amount) before the trace entry of that step is taken. Returns { start, tr } as tests/duel.cjs records them */
  const replay = (e, f0, n, m = 1, edit) => { const ctx = make(m), start = entry(e), tr = [];
    for (let f = f0 + 1; f <= f0 + n; f++) { if (e.burn) ctx.tickAway(e, dt, "burn"); if (e.shock && !e.dead) ctx.tickAway(e, dt, "shock"); if (edit) edit(f, e); tr.push([f, entry(e)]); }
    return { start, tr }; };
  const O = (m = 1, med = () => false) => ({ dt, landed: (x) => (x === undefined || x === null ? NaN : Math.max(1, Math.round(x * m))), medAt: med });
  const hpSeq = (r) => { const s = [r.start[0]]; for (const [, c] of r.tr) if (c[0] !== s[s.length - 1]) s.push(c[0]); return s; };
  const results = [], check = (name, ok, info) => { results.push(!!ok); console.log((ok ? "ok   " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info).slice(0, 900))); };

  /* the retest's first trace: arrival 12110, 53 HP, shock 1, shockT 1.0666666666666735, shockTick 0.0666666666666671, shockD 1.5 */
  const c1 = replay({ hp: 53, maxHp: 120, shock: 1, shockT: 1.0666666666666735, shockTick: 0.0666666666666671, shockD: 1.5 }, 12110, 70);
  const drops1 = c1.tr.filter(([f, c], i) => c[0] !== (i ? c1.tr[i - 1][1][0] : c1.start[0])).map(([f]) => f);
  const r1 = reconcile(c1.tr, c1.start, O()), o1 = reconcileOld(c1.tr, c1.start, O());
  check("retest trace 1 replayed through the game's tickAway: HP " + hpSeq(c1).join("→") + " at steps " + drops1.join(", ") + " (the retest: 53→51→49→47, last at 12174)", JSON.stringify(hpSeq(c1)) === "[53,51,49,47]" && drops1[2] === 12174, { seq: hpSeq(c1), drops1 });
  check("retest trace 1: every change explained, the last −2 as the shock's final pulse (" + JSON.stringify(r1.seen) + ")", r1.ok && r1.seen.shock === 2 && r1.seen.shockFinal === 1, r1);
  check("negative control: Round 5's reader leaves the final −2 at 12174 unexplained", !o1.ok && o1.un.length === 1 && o1.un[0].d === -2 && o1.un[0].fr === drops1[2], o1);
  /* the retest's second trace: arrival 11341, 73 HP, shockT 1.4500000000000055, shockTick 0.45000000000000034, shockD 3.25 */
  const c2 = replay({ hp: 73, maxHp: 120, shock: 1, shockT: 1.4500000000000055, shockTick: 0.45000000000000034, shockD: 3.25 }, 11341, 100);
  const drops2 = c2.tr.filter(([f, c], i) => c[0] !== (i ? c2.tr[i - 1][1][0] : c2.start[0])).map(([f]) => f);
  const r2 = reconcile(c2.tr, c2.start, O()), o2 = reconcileOld(c2.tr, c2.start, O());
  check("retest trace 2 replayed: HP " + hpSeq(c2).join("→") + " at steps " + drops2.join(", ") + " (the retest: 73→70→67→64, last at 11428)", JSON.stringify(hpSeq(c2)) === "[73,70,67,64]" && drops2[2] === 11428, { seq: hpSeq(c2), drops2 });
  check("retest trace 2: every change explained, the last −3 as the final pulse (" + JSON.stringify(r2.seen) + ")", r2.ok && r2.seen.shock === 2 && r2.seen.shockFinal === 1, r2);
  check("negative control: Round 5's reader leaves the final −3 at 11428 unexplained", !o2.ok && o2.un.length === 1 && o2.un[0].d === -3 && o2.un[0].fr === drops2[2], o2);
  /* ordinary pulses with a multiplier, burn and shock, no expiry inside the window */
  const c3 = replay({ hp: 100, maxHp: 120, burn: 2, burnT: 2.9, burnTick: 0.3, burnD: 4, shock: 1, shockT: 3, shockTick: 0.2, shockD: 2.5 }, 100, 90, 1.25);
  const r3 = reconcile(c3.tr, c3.start, O(1.25));
  check("ordinary burn and shock pulses (damage rule ×1.25) are explained, none final (" + JSON.stringify(r3.seen) + ", HP " + hpSeq(c3).join("→") + ")", r3.ok && r3.seen.burn + r3.seen.shock >= 4 && !r3.seen.burnFinal && !r3.seen.shockFinal, r3);
  /* a burn and a shock pulse due on the same step: their sum explains it, either one alone does not */
  const c4 = replay({ hp: 90, maxHp: 120, burn: 1, burnT: 2, burnTick: 0.05, burnD: 3, shock: 1, shockT: 2, shockTick: 0.05, shockD: 2 }, 200, 10);
  const r4 = reconcile(c4.tr, c4.start, O());
  check("simultaneous burn and shock pulses on one step: the change (−5) is explained by their sum", r4.ok && r4.seen.burn === 1 && r4.seen.shock === 1 && r4.sum === -5, r4);
  const c4b = replay({ hp: 90, maxHp: 120, burn: 1, burnT: 2, burnTick: 0.05, burnD: 3, shock: 1, shockT: 2, shockTick: 0.05, shockD: 2 }, 200, 10, 1, (f, e) => { if (f === 203) e.hp += 2; });
  check("simultaneous pulses: a change equal to one pulse alone (−3 of the −5 due) is unexplained", !reconcile(c4b.tr, c4b.start, O()).ok, reconcile(c4b.tr, c4b.start, O()));
  /* a status that ends on a step with no pulse due deals nothing, and cannot explain a change there */
  const c5 = replay({ hp: 60, maxHp: 120, shock: 1, shockT: 0.3, shockTick: 0.4, shockD: 2 }, 300, 30);
  const r5 = reconcile(c5.tr, c5.start, O()), cleared = c5.tr.find(([, c]) => c[5] === 0);
  check("expiry without damage: the shock ends (step " + (cleared && cleared[0]) + ") with no pulse due, health unchanged, nothing to explain", !!cleared && hpSeq(c5).length === 1 && r5.ok && r5.un.length === 0, { seq: hpSeq(c5), r5 });
  const c5b = replay({ hp: 60, maxHp: 120, shock: 1, shockT: 0.3, shockTick: 0.4, shockD: 2 }, 300, 30, 1, (f, e) => { if (f === 318) e.hp -= 2; });
  check("expiry without damage: a −2 on the expiring step, with no pulse due, is unexplained", !reconcile(c5b.tr, c5b.start, O()).ok, reconcile(c5b.tr, c5b.start, O()));
  /* wrong amounts */
  const c6 = replay({ hp: 53, maxHp: 120, shock: 1, shockT: 1.0666666666666735, shockTick: 0.0666666666666671, shockD: 1.5 }, 12110, 70, 1, (f, e) => { if (f === 12174) e.hp -= 1; });
  check("incorrect damage at the final pulse (−3 where −2 is due) is unexplained", !reconcile(c6.tr, c6.start, O()).ok, reconcile(c6.tr, c6.start, O()));
  const c7 = replay({ hp: 53, maxHp: 120, shock: 1, shockT: 1.0666666666666735, shockTick: 0.0666666666666671, shockD: 1.5 }, 12110, 70, 1, (f, e) => { if (f === 12144) e.hp += 1; });
  check("incorrect damage at an ordinary pulse (−1 where −2 is due) is unexplained", !reconcile(c7.tr, c7.start, O()).ok, reconcile(c7.tr, c7.start, O()));
  const c8 = replay({ hp: 53, maxHp: 120, shock: 1, shockT: 1.0666666666666735, shockTick: 0.0666666666666671, shockD: 1.5 }, 12110, 70, 1, (f, e) => { if (f === 12130) e.hp -= 4; });
  check("a loss on a step with no pulse due and no hit is unexplained", !reconcile(c8.tr, c8.start, O()).ok, reconcile(c8.tr, c8.start, O()));
  /* a hit (invulnerability restarted) explains a loss on the same step as a pulse; a heal off the medic's step does not pass */
  const c9 = replay({ hp: 53, maxHp: 120, shock: 1, shockT: 1.0666666666666735, shockTick: 0.0666666666666671, shockD: 1.5 }, 12110, 70, 1, (f, e) => { if (f === 12144) { e.hp -= 7; e.iframe = 0.5; } if (f === 12145) e.iframe = 0; });
  check("a hit on a pulse step (invulnerability restarted) explains the loss", reconcile(c9.tr, c9.start, O()).ok && reconcile(c9.tr, c9.start, O()).seen.hit === 1, reconcile(c9.tr, c9.start, O()));
  const c10 = replay({ hp: 40, maxHp: 120, shock: 1, shockT: 1.0666666666666735, shockTick: 0.0666666666666671, shockD: 1.5 }, 12110, 70, 1, (f, e) => { if (f === 12150) e.hp = 120; });
  check("a heal to full on the medic's step is the medic; the same heal off its step is unexplained",
    reconcile(c10.tr, c10.start, O(1, (fr) => fr === 12150)).ok && !reconcile(c10.tr, c10.start, O(1, (fr) => fr === 12151)).ok, { on: reconcile(c10.tr, c10.start, O(1, (fr) => fr === 12150)), off: reconcile(c10.tr, c10.start, O(1, (fr) => fr === 12151)) });
  /* nothing recorded cannot pass */
  check("an empty trace cannot pass", !reconcile([], c1.start, O()).ok, null);
  const bad = results.filter((x) => !x).length;
  console.log("done: " + (results.length - bad) + " passed, " + bad + " failed");
  process.exit(bad ? 1 : 0);
}
