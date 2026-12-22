// Testing 1 Round 5, T1-06 (test only): every measurement attempt of the browser Duel driver survives an exception.
// tests/rt/b-duel.cjs takes the movement pair (matchedMove) and the shot windows (shotRetry) from several tries. The Round 4 retest
// (BBI-Testing-1-Round-4-Retest.md, "a thrown error discards earlier refusals") showed that an error in one try reached guard(), which
// returned a new empty list: the completed refusals were lost. This test runs the driver's own functions, taken from its source text,
// with stubbed page reads, placements and measurements (no browser), and checks what each measure keeps:
//   movement  three ordinary refusals; an exception on the third placement after two refusals; an exception during the measurement
//             after earlier refusals; an exception before any completed attempt (in the setup, and on the first placement); a valid
//             pair after ordinary refusals; a valid pair whose speeds disagree. Each also goes through moveCheck: a missing valid pair
//             is an explicit failure, and the speed check cannot pass without a valid pair.
//   shots     three void tries; an exception on the second try after a completed one; an exception on the first try; a valid try after a
//             void one, through shotChecks.
//   retest    the retest's own probe, verbatim.
//   placement (Round 6, BBI-Testing-1-Round-5-Retest.md "OPEN diagnostic detail") the driver's four shot call sites, taken from its
//             source text as they run (host duel 1, its solo control, reversed guest duel 2, its solo control), with the real shotRetry,
//             faceOpen, guard and shotChecks and stubbed page reads: spot (1,0) headings [1,2,3] then (3,0) headings [4,5,6]; the first
//             try returns a void observation with an unknown step (101). Faults on try 1 after the spot is chosen: the pointer's
//             mouse.move throws ("pointer lost", the retest's case), the hero's move throws (L.atF in the Duel, the page write in
//             solo), and the settled read throws in the shot window (the retest's closed case, kept). Each must keep the completed
//             void try with its spot and heading, and the interrupted try with k, stage, error, spot (3,0) and heading 5; the
//             held-shot check must fail (no valid measurement is an explicit failure; the void or unknown observation never passes).
//             A clean control with a valid second try must pass.
// B_DUEL=<path to another b-duel.cjs> runs the same checks against that driver (the negative control: 85da3a9's driver).
// Run: node tests/b-duel-tries.cjs
"use strict";
const fs = require("fs"), path = require("path");
const FILE = process.env.B_DUEL || path.join(__dirname, "rt", "b-duel.cjs");
const src = fs.readFileSync(FILE, "utf8");
const part = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0) throw Error("driver text not found: " + a); return src.slice(i, j); };
const MATCHED = part("async function matchedMove", "async function soloFor"), GUARD = part("const guard =", "async function duel("), SHOTS = part("async function shotRetry", "/* ---- movement");
const FACE = part("async function faceOpen", "/* a matched movement pair");
const SITE = (v) => { const l = src.split("\n").find((x) => x.includes("const " + v + " = await guard")); if (!l) throw Error("call site not found: " + v); return l.trim(); };
const results = [];
const check = (name, ok, info) => { results.push({ name, ok: !!ok, info }); console.log((ok ? "ok   " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info).slice(0, 900))); };

/* a world for the driver's movement measure. o.spots: the spots open in both rooms; o.stay(k): whether the Duel hero stays on spot k;
   o.throwAt: { stage: "setup" | "placement" | "measurement", k } where an error is thrown; o.mv(k): the Duel and solo windows */
function moveWorld(o) {
  const body = "(async (o) => {" + MATCHED + GUARD + `
    let placements = 0, measured = 0;
    const SPOTS = 'spots', SPOT = 'spot', FOES = 'foes';
    const sleep = async () => {}, still = async () => {}, note = () => {}, until = async (fn) => fn();
    const seen = [];
    const L = { frame: async () => 100, atF: async (pages, F, code) => { const k = placements++; seen.push(k);
      if (o.throwAt && o.throwAt.stage === 'placement' && o.throwAt.k === k) throw Error('timeout: moved to the spot (fault at placement ' + k + ')'); } };
    const J = async (P, e) => {
      if (e === SPOTS) { if (o.throwAt && o.throwAt.stage === 'setup') throw Error('timeout: page read during setup (fault)'); return o.spots.map(q => [q[0], q[1], [4]]); }
      if (e === FOES) return [];
      if (e === SPOT) { const k = seen[seen.length - 1]; if (k === undefined) return { x: 0, z: 0, area: 'bullet', room: 0 }; const q = o.spots[k]; return o.stay(k) ? { x: q[0], z: q[1], area: 'bullet', room: 0 } : { x: q[0] + 1, z: q[1], area: 'bullet', room: 0 }; }
      if (e === 'RS.f') return 1e9;
      if (e === 'g.p.seat') return 0;
      if (typeof e === 'string' && e.indexOf('clearDirs:') === 0) return [4];
      return 0;
    };
    const placeSolo = async () => true, quietBoth = async () => ({ ok: true, waited: 0, duel: { foe: 9, shot: 99 }, solo: { foe: 9, shot: 99 } });
    const M = { clearDirsJs: () => 'clearDirs:', commonDir: () => ({ i: 4, dx: 1, dz: 0 }),
      matched: (d, s) => (d.ok && s.ok ? { ok: true, why: [] } : { ok: false, why: ['the window was refused'] }) };
    const moveDuel1 = async () => { const k = seen[seen.length - 1]; measured++; if (o.throwAt && o.throwAt.stage === 'measurement' && o.throwAt.k === k) throw Error('timeout: record settled (fault during the measurement at ' + k + ')'); return o.mv(k).d; };
    const moveSolo1 = async () => o.mv(seen[seen.length - 1]).s;
    const checks = [], check = (id, name, pass, info) => checks.push(!!pass);
    const mm = await guard(() => matchedMove(0, 1, 'probe', []), { ok: false, tries: [] });
    moveCheck('probe', mm, { same: true, kit: {}, skit: {} });
    return { mm, checks, placements, measured };
  })`;
  return eval(body)(o);
}
const W = (ok, ratio, speed) => ({ d: { tr: [1], mv: { ok, ratio, speed, heading: 4 } }, s: { tr: [1], mv: { ok, ratio, speed: 3.06, heading: 4 } } });
const refused = (t) => t && Array.isArray(t.why) && t.why.length > 0 && !t.interrupted;
const SP = [[1, 0], [2, 0], [3, 0], [4, 0]];

(async () => {
  /* ---------------- movement ---------------- */
  {
    const r = await moveWorld({ spots: SP.slice(0, 3), stay: () => false });
    check("movement: three ordinary refusals are all kept, the measure fails as unavailable, the speed check cannot pass",
      r.mm.ok === false && r.mm.tries.length === 3 && r.mm.tries.every(refused) && !r.mm.error && /no matched movement pair from 3 tries/.test(r.mm.unavailable || "") && JSON.stringify(r.checks) === "[true,false,false]", r);
  }
  {
    const r = await moveWorld({ spots: SP.slice(0, 3), stay: () => false, throwAt: { stage: "placement", k: 2 } });
    const t = r.mm.tries || [];
    check("movement: an exception on the third placement after two refusals keeps both refusals and records the interrupted try with its spot, stage and error",
      r.mm.ok === false && t.length === 3 && refused(t[0]) && refused(t[1]) && t[0].why[0] === "the Duel hero did not stay on the spot" && t[2].interrupted === true && t[2].k === 2 &&
      t[2].spot && t[2].spot.x === 3 && /^placement/.test(t[2].stage || "") && /fault at placement 2/.test(t[2].error || "") && /fault at placement 2/.test(r.mm.error || "") && JSON.stringify(r.checks) === "[true,false,false]", r.mm);
  }
  {
    const r = await moveWorld({ spots: SP.slice(0, 3), stay: (k) => k === 2, throwAt: { stage: "measurement", k: 2 }, mv: () => W(true, 0.908, 3.06) });
    const t = r.mm.tries || [];
    check("movement: an exception during the measurement after two refusals keeps both refusals and records the interrupted try (spot, heading, stage, error)",
      r.mm.ok === false && t.length === 3 && refused(t[0]) && refused(t[1]) && t[2].interrupted === true && t[2].k === 2 && t[2].spot && t[2].spot.x === 3 && t[2].dir === 4 &&
      /^measurement/.test(t[2].stage || "") && /fault during the measurement/.test(t[2].error || "") && r.measured === 1 && JSON.stringify(r.checks) === "[true,false,false]", r.mm);
  }
  {
    const r = await moveWorld({ spots: SP.slice(0, 3), stay: () => false, throwAt: { stage: "setup" } });
    const t = r.mm.tries || [];
    check("movement: an exception before any attempt (the setup's page read) is recorded as the interrupted setup, the measure fails",
      r.mm.ok === false && t.length === 1 && t[0].interrupted === true && t[0].k === null && /^setup/.test(t[0].stage || "") && /during setup/.test(t[0].error || "") && JSON.stringify(r.checks) === "[true,false,false]", r.mm);
  }
  {
    const r = await moveWorld({ spots: SP.slice(0, 3), stay: () => false, throwAt: { stage: "placement", k: 0 } });
    const t = r.mm.tries || [];
    check("movement: an exception on the first placement, before any completed attempt, records that try with its spot, stage and error",
      r.mm.ok === false && t.length === 1 && t[0].interrupted === true && t[0].k === 0 && t[0].spot && t[0].spot.x === 1 && /^placement/.test(t[0].stage || "") && JSON.stringify(r.checks) === "[true,false,false]", r.mm);
  }
  {
    const r = await moveWorld({ spots: SP.slice(0, 4), stay: (k) => k >= 2, mv: () => W(true, 0.908, 3.06) });
    const t = r.mm.tries || [];
    check("movement: a valid pair after two ordinary refusals is taken, the refusals stay in the record, every check passes",
      r.mm.ok === true && t.length === 3 && refused(t[0]) && refused(t[1]) && t[2].ok === true && !t.some((x) => x.interrupted) && JSON.stringify(r.checks) === "[true,true,true]", r.mm);
  }
  {
    const r = await moveWorld({ spots: SP.slice(0, 3), stay: (k) => k === 2, mv: () => W(true, 0.80, 2.70) });
    check("movement: a valid pair whose speeds disagree by more than 5 % is taken, and the speed check fails",
      r.mm.ok === true && JSON.stringify(r.checks) === "[true,true,false]", { checks: r.checks });
  }
  {
    const r = await moveWorld({ spots: SP.slice(0, 3), stay: (k) => k === 2, mv: () => W(false, 0.908, 3.06) });
    check("movement: a refused window is no pair: the try is kept as refused and both later checks fail",
      r.mm.ok === false && r.mm.tries.length === 3 && r.mm.tries[2].ok === false && JSON.stringify(r.checks) === "[true,false,false]", r.mm);
  }
  /* ---------------- shots ---------------- */
  const shotWorld = (o) => eval("(async (o) => {" + SHOTS + GUARD + `
    let n = 0;
    const one = async (k, mark) => { n++; if (mark) mark('placement: open floor and a clear heading'); if (o.throwAt === k) throw Error('timeout: shot window ' + k + ' (fault)');
      if (mark) mark('measurement: the shot window', { spot: { x: k, z: 0, heading: 4 } });
      const ok = o.valid(k); return { tr: [1], fs: ok ? [{ f: 10 }] : [], valid: ok, un: Object.assign([], { unknown: [] }), sum: { unconfirmed: ok ? [] : [{ f: 9 }], unknown: [], firstFire: ok ? { f: 10 } : null }, spot: { x: k, z: 0, heading: 4 } }; };
    const r = await guard(() => shotRetry(one), NOSHOT);
    const checks = [], check = (id, name, pass) => checks.push(!!pass);
    shotChecks('probe', r, r);
    return { r, n, tries: r.sum.tries || null, checks };
  })`)(o);
  {
    const x = await shotWorld({ valid: () => false });
    check("shots: three void tries are all kept and the shot check fails", x.n === 3 && x.tries && x.tries.length === 3 && x.tries.every((t) => t.valid === false && !t.interrupted) && x.checks[0] === false, x);
  }
  {
    const x = await shotWorld({ valid: () => false, throwAt: 1 });
    check("shots: an exception on the second try keeps the completed first try and records the interrupted one with its stage and error",
      x.n === 2 && x.tries && x.tries.length === 2 && x.tries[0].valid === false && !x.tries[0].interrupted && x.tries[1].interrupted === true && x.tries[1].k === 1 && /^placement/.test(x.tries[1].stage || "") &&
      /shot window 1/.test(x.tries[1].error || "") && x.r.valid === false && x.checks[0] === false, x);
  }
  {
    const x = await shotWorld({ valid: () => false, throwAt: 0 });
    check("shots: an exception on the first try records that try; the shot check fails", x.n === 1 && x.tries && x.tries.length === 1 && x.tries[0].interrupted === true && x.r.valid === false && x.checks[0] === false, x);
  }
  {
    const x = await shotWorld({ valid: (k) => k === 1 });
    check("shots: a valid try after a void one is taken, the void try is kept", x.n === 2 && x.tries && x.tries.length === 2 && x.tries[0].valid === false && x.tries[1].valid === true && x.checks[0] === true, x);
  }
  /* ---------------- the retest's own probe, verbatim ---------------- */
  {
    const probe = eval('(async (fault) => {' + MATCHED + GUARD + `
      let n = 0
      const SPOTS = 'spots', SPOT = 'spot', FOES = 'foes'
      const still = async () => {}, note = () => {}, until = async () => {}
      const L = {frame:async () => 1, atF:async () => {
        if (++n === 3 && fault) throw Error('timeout at third placement')
      }}
      const J = async (p,e) => e === SPOTS ? [[1,0,[4]],[2,0,[4]],[3,0,[4]]] :
        e === FOES ? [] : e === SPOT ? {x:0,z:0} : 0
      const checks = [], check = (id,name,pass) => checks.push(pass)
      const mm = await guard(() => matchedMove(0,1,'probe',[]), {ok:false,tries:[]})
      moveCheck('probe',mm,{same:true})
      return [n,mm,checks]
    })`);
    const [a, b] = await Promise.all([probe(false), probe(true)]);
    console.log("retest probe:", JSON.stringify([a, b]));
    check("retest probe: three placements, three refusals, assertions [true,false,false]", a[0] === 3 && a[1].tries.length === 3 && JSON.stringify(a[2]) === "[true,false,false]", a);
    check("retest probe with the third placement throwing: the two refusals and the interrupted spot with its error are kept",
      b[1].tries.length === 3 && refused(b[1].tries[0]) && refused(b[1].tries[1]) && b[1].tries[2].interrupted === true && b[1].tries[2].error === "timeout at third placement" && b[1].tries[2].spot && b[1].tries[2].spot.x === 3 && JSON.stringify(b[2]) === "[true,false,false]", b[1]);
  }
  /* ---------------- placement faults at the four shot call sites (Round 6) ---------------- */
  for (const v of ["duelS", "soloS", "guestS", "solo2S"]) {
    const site = SITE(v), duel = v === "duelS" || v === "guestS";
    for (const mode of ["pointer", "move", "shot", "clean"]) {
      const out = await eval("(async () => {" + SHOTS + FACE + GUARD + `
        const still = async () => {}, sleep = still, until = still, note = () => {}, SPOT = 'spot', SPOTS = 'spots';
        let i = 0;
        const moves = [], checks = [], check = (id, label, pass, info) => checks.push({ pass: !!pass, tries: info && info.duelTries });
        const P = { mouse: { move: async () => { if (mode === 'pointer' && i === 1) throw Error('pointer lost'); } } }, A = P, A2 = P, S = P, sc2 = { S: P }, d1 = { pages: [1] }, d2 = { pages: [1] };
        const L = { frame: async () => 12, atF: async (_, f, m) => { if (mode === 'move' && i === 1) throw Error('the shared simulation stopped'); moves.push(m.match(/h.x = .+?; h.z = .+?;/)[0]); } };
        const J = async (p, e) => {
          if (e === SPOT) return { x: 0, z: 0 };
          if (e === SPOTS) return [[1, 0, [1, 2, 3]], [3, 0, [4, 5, 6]]];
          if (e === 'g.p.seat') return 1;
          if (e === 'RS.f') return 1e9;
          if (typeof e === 'string' && e.indexOf('g.p.x = ') >= 0) { if (mode === 'move' && i === 1) throw Error('the solo page stopped'); moves.push(e); return 1; }
          return { x: 16, y: 24 };
        };
        const shot = async () => { const k = i++; if (mode === 'shot' && k === 1) throw Error('settled read stopped');
          if (mode === 'clean' && k === 1) return { tr: [{}], fs: [{ f: 30 }], valid: true, un: Object.assign([], { unknown: [] }), sum: { unconfirmed: [], unknown: [], firstFire: { f: 30 } } };
          return { tr: [{}], fs: [], valid: false, un: Object.assign([], { unknown: [101] }), sum: { unconfirmed: [], unknown: [101] } }; };
        const shotDuel1 = shot, shotSolo1 = shot;
        ` + site + `
        shotChecks('probe', ${v}, ${v});
        return { tries: ${v}.sum.tries || null, error: ${v}.sum.error || null, valid: ${v}.valid, checks, moves };
      })()`);
      const t = out.tries || [], t0 = t[0] || {}, t1 = t[1] || {};
      const keptFirst = t0.k === 0 && t0.valid === false && t0.unknown === 1 && t0.spot && t0.spot.x === 1 && t0.spot.heading === 2 && !t0.interrupted;
      if (mode === "clean") {
        check("placement " + v + ": clean control: the void try (spot (1,0), heading 2, one unknown step) is kept and the valid second try (spot (3,0), heading 5) passes",
          t.length === 2 && keptFirst && t1.valid === true && t1.spot && t1.spot.x === 3 && t1.spot.heading === 5 && out.checks[0] && out.checks[0].pass === true, out);
        continue;
      }
      const stage = mode === "pointer" ? /^placement: aiming the chosen heading/ : mode === "move" ? /^placement: moving the hero to the chosen spot/ : /^measurement: the shot window/;
      const err = mode === "pointer" ? "pointer lost" : mode === "move" ? (duel ? "the shared simulation stopped" : "the solo page stopped") : "settled read stopped";
      check("placement " + v + ": " + (mode === "pointer" ? "mouse.move throws after the spot and heading are chosen" : mode === "move" ? "the hero's move to the chosen spot throws" : "the settled read throws in the shot window") +
        ": the void first try is kept with its spot and heading, the interrupted try keeps k 1, stage, error, spot (3,0) and heading 5, and the held-shot check fails",
        t.length === 2 && keptFirst && t1.k === 1 && t1.interrupted === true && stage.test(t1.stage || "") && t1.error === err && t1.spot && t1.spot.x === 3 && t1.spot.z === 0 && t1.spot.heading === 5 &&
        out.valid === false && /interrupted at try 1/.test(out.error || "") && out.checks[0] && out.checks[0].pass === false, out);
    }
  }
  const bad = results.filter((r) => !r.ok).length;
  console.log("done: " + (results.length - bad) + " passed, " + bad + " failed (" + path.relative(process.cwd(), FILE) + ")");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
