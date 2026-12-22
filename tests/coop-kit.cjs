// Shared helpers for the two-client co-op sync tests (Testing 1 Round 7): a room on the branching map, scripted steps, a per-step state
// record on both clients that names the first step and field that differ, and a watcher that catches any write to the shared game state
// made outside the game step. The clients are whole game pages (index.html in jsdom) over the test network in tests/net-lab.cjs.
"use strict";
const { setLink, sleep, until, lobbyBtn, rs, J, host, join } = require("./mw-lab.cjs");

const settled = (P) => rs(P, "Math.min(RS.f, RS.T.conf())");
const HERO = (s) => `window.__RS.pls[${s}]`;
const btns = (P, sel) => [...P.w.document.querySelectorAll(sel)];
const hidden = (P, id) => P.w.document.getElementById(id).classList.contains("hidden");

/* two clients in one co-op run on the map. labels[0] hosts, so a caller reverses the hosts by reversing the labels */
async function room(file, labels, o = {}) {
  const A = await host(file, labels[0]);
  for (let i = 0; i < 6 && !/Match: Co-op/.test(A.ev("document.getElementById('lobbyBody').textContent")); i++) A.ev("document.getElementById('mwPickBtn').click()");
  const B = await join(file, labels[1], A.ev("window.__NET.S.code")), pages = [A, B];
  await until(() => A.ev("window.__NET.S.gs.filter(Boolean).length") === 1, 30000, "host sees " + labels[1]);
  A.ev("window.__RB.seed = " + (o.seed || 1022) + "; window.__RB.map = 1;");
  /* a chosen run ID ("n" + sid): the host's start draws it with one Math.random call */
  if (o.sid) A.ev("(() => { const old = Math.random; Math.random = () => { Math.random = old; return (" + (+o.sid) + " - 0.5) / 2e9; }; })()");
  lobbyBtn(A, /^Start Level 1/);
  await until(() => pages.every((P) => rs(P, "RS.on && !RS.mw && RS.n === 2")), 30000, "run on");
  for (const P of pages) P.ev("(() => { const RS = window.__RS; RS.hashEvery = " + (o.hashEvery || 120) + "; RS.dbg = 1e9; })()");
  if (o.watch !== false) pages.forEach(watch);
  return pages;
}
/* Only the game step may write the shared state. The engine marks the step with RS.sim (true from rbEnter to rbExit, with the game's own
   view in place at both ends), so the state when it turns false must be the state when it turns true again. Every difference is kept with
   its step and fields. Observation only: RS.sim reads and writes as before */
function watch(P) {
  P.ev(`(() => { const RS = window.__RS, RB = window.__RB; let on = RS.sim, prev = null; const out = window.__vw = []; window.__vwN = 0;
    Object.defineProperty(RS, 'sim', { configurable: true, enumerable: true, get: () => on, set: v => {
      if (v !== on && RS.on) { const d = RB.dumpAll();
        if (!v) prev = d;
        else if (prev) { window.__vwN++; const a = new Set(prev), b = new Set(d), gone = prev.filter(x => !b.has(x)), now = d.filter(x => !a.has(x));
          if (gone.length || now.length) out.push({ f: RS.f, gone: gone.slice(0, 6), now: now.slice(0, 6), n: gone.length + now.length }); } }
      if (!RS.on) prev = null;
      on = v; } }); return 1; })()`);
}
const writes = (P) => ({ gaps: P.w.__vwN | 0, list: JSON.parse(JSON.stringify(P.w.__vw || [])) });

async function script(pages, body, tag) {
  const F = Math.ceil((Math.max(...pages.map((P) => rs(P, "RS.f"))) + 60) / 4) * 4;
  for (const P of pages) P.ev(`(() => { const A = window.__RB.atF = window.__RB.atF || {}, prev = A[${F}]; A[${F}] = () => { if (prev) prev(); { ${body} } }; })()`);
  await until(() => pages.every((P) => settled(P) > F + 4), 60000, (tag || "script") + " settle");
  return F;
}
async function calm(pages, n) { const F = Math.max(...pages.map((P) => rs(P, "RS.f"))) + (n || 40); await until(() => pages.every((P) => settled(P) > F), 60000, "calm"); }
async function picks(pages) {
  for (let k = 0; k < 90; k++) {
    let any = false;
    for (const P of pages) {
      if (rs(P, "RS.cq.length")) { any = true; continue; }
      const c = J(P, "(() => { const lp = RS.lp; if (!lp || lp.dead) return null; if (lp === g.p) return g.ui === 'pick' && g.choices && g.choices.length ? ['k', 0, g.pickSer | 0] : g.ui === 'shop' ? ['x', 0, 0] : null; const P2 = lp.nx && lp.nx.gpick; return P2 ? ['k', 0, P2.n] : null; })()");
      if (c) { any = true; P.ev(`window.__RS.cq.push(${JSON.stringify(c)})`); }
    }
    if (!any) return true;
    await sleep(300);
  }
  return false;
}
/* the run stands at the first stop of type t (a test shortcut, the same step on every client) */
const GO = (t) => `{ g.ui = null; g.rnd = g.lng = g.lf = null; const R = g.route, i = R.stops.findIndex(s => s.t === '${t}'); if (i >= 0) { R.cm.run.cur = null; R.cm.run.at = R.stops[i].id; R.at = i;
  for (const q of g.ps) { q.maxHp = Math.max(q.maxHp, 200); q.hp = q.maxHp - 60; q.down = false; } stopLoad(i); } }`;
const MAT = (seats) => seats.map((s, i) => `{ const q = ${HERO(s)}; q.x = STALL.x + ${i * 0.3}; q.z = STALL.z; q.vx = q.vz = 0; }`).join(" ");

/* ---- a Task 16 encounter in a Room (Testing 1 Round 7, priority 3) ----
   toFight: the run stands in the first top-view Assignment whose Room holds no Task 15 secret (a stuck employee or glint keeps encounters
   out, by design), with its fight on. false when none of the first five is free */
async function toFight(pages) {
  for (let n = 0; n < 5; n++) {
    await script(pages, `{ g.ui = null; const R = g.route, l = []; R.stops.forEach((s, j) => { if (s.t === 'stretch' && ['plunge', 'drum'].indexOf(s.z) < 0 && R.done.indexOf(j) < 0) l.push(j); }); const i = l[${n}];
      if (i !== undefined) { R.cm.run.cur = null; R.cm.run.at = R.stops[i].id; R.at = i; for (const q of g.ps) { q.maxHp = Math.max(q.maxHp, 400); q.hp = q.maxHp; q.down = false; } stopLoad(i); } }`, "to an Assignment");
    await calm(pages, 120);
    await until(() => pages.every((P) => P.ev("!(g.countT > 0) && !wgAny() && (g.scene === 'area' || g.scene === 'room')")), 60000, "the Room's fight on (Wager offers answered or lapsed)");
    await calm(pages, 30);
    if (pages.every((P) => P.ev("!g.secRes && !g.secGlint && !(() => { const S = curStop(), q = S && secPuzzleHere(); return q && (q.puzzle === 'vent' || q.puzzle === 'glint') && q.room === secRoomIdx(S); })()"))) return true;
  }
  return false;
}
/* pfRoomSetup turns an encounter's draw [a, b] into the point (a (W - 1.6), b (D - 2)) and takes the nearest open floor within 3 (secFree);
   with none it places nothing. That rule is the game's and is not touched. PLACE is the scripted step: the game's own setup with this
   draw, recording every point it tried and why each was refused (2 cut-away floor, 3 a prop, 1 the wall margin, 4 the Room's shape,
   5 the area's own rule, 0 open) */
const PLACE = (draw) => `{ const real = Personnel.encounter, df = doorFree, T = [];
  doorFree = function (x, z, A) { const r = df(x, z, A); T.push([+x.toFixed(2), +z.toFixed(2), r ? 0 : Math.abs(x) > W - 0.8 || Math.abs(z) > D - 0.8 ? 1 : floorCarve && carvedAt(x, z, 0.45) ? 2 : propAt(x, z, 0.6) ? 3 : A && A.doorOk && !A.doorOk(x, z) ? 5 : 4]); return r; };
  Personnel.encounter = () => ({ room: 0, at: ${JSON.stringify(draw)}, kind: 'mimic', temper: 'friendly', k: 'mimic:friendly', prop: 'vending' });
  try { g.pfRoomN = g.roomN; pfRoomSetup(); } finally { Personnel.encounter = real; doorFree = df; }
  window.__place = { draw: ${JSON.stringify(draw)}, want: [+(${draw[0]} * (W - 1.6)).toFixed(3), +(${draw[1]} * (D - 2)).toFixed(3)], run: g.runId, zone: g.area, size: [W, D], tries: T.length, why: T.reduce((o, t) => { o[t[2]] = (o[t[2]] | 0) + 1; return o; }, {}), points: T,
    at: g.pfE ? [+g.pfE.x.toFixed(3), +g.pfE.z.toFixed(3)] : null, kind: g.pfE ? g.pfE.kind : null }; }`;
/* a draw whose own point is open floor on every client (no search needed), with room for a hero to stand in front of it. Read in the same
   game step on every client; the center first, then points around it */
const DRAWS = [[0, 0], [0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2], [0.35, 0.2], [-0.35, 0.2], [0.35, -0.2], [-0.35, -0.2], [0.5, 0], [-0.5, 0], [0, 0.4], [0, -0.4], [0.5, 0.5], [-0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]];
async function clearDraw(pages) {
  await script(pages, `window.__clear = ${JSON.stringify(DRAWS)}.map(d => { const x = d[0] * (W - 1.6), z = d[1] * (D - 2), A = g.scene === 'area' ? curArea() : null; return doorFree(x, z, A) && doorFree(x, z + 0.5, A) ? [+x.toFixed(3), +z.toFixed(3)] : null; });`, "looking for open floor");
  const L = pages.map((P) => JSON.parse(P.ev("JSON.stringify(window.__clear)")));
  const k = DRAWS.findIndex((d, i) => L.every((l) => l[i] && JSON.stringify(l[i]) === JSON.stringify(L[0][i])));
  return k < 0 ? null : { draw: DRAWS[k], at: L[0][k], open: L.map((l) => l.filter(Boolean).length) };
}
const placed = (P) => JSON.parse(P.ev("JSON.stringify(window.__place || null)"));

/* each hero's build, R&D record, health and gold, read without touching the game: their own saved build, or the globals when it is the one
   loaded. (coop-services-online.cjs used to read them through withP and rl(), which made the record on the client that was asked) */
const recs = (P) => J(P, `g.ps.map(q => { const B = q.B && q.B !== g.curB ? q.B : g; return { bl: JSON.stringify(B.bl), rv: JSON.stringify(B.rl && B.rl.rv || {}), ops: B.rl && B.rl.ops ? B.rl.ops.length : 0,
  br: JSON.stringify(B.svc && B.svc.br || {}), hp: Math.round(q.hp), maxHp: q.maxHp, gold: B.gold | 0 }; })`);
const health = (P) => J(P, "({ f: RS.f, conf: RS.T.conf(), desync: RS.desync | 0, bad: [...RS.badH], err: RS.err || '', drop: RS.dropF.map(x => x === Infinity ? 'in' : 'out').join(','), rolls: RS.rolls, hashes: RS.finH.size })");

/* the first settled step whose whole hashed state differs between the clients, with the fields (RS.dumps holds the last replay of each) */
function firstDiff(pages) {
  const D = pages.map((P) => P.w.__RS.dumps), last = Math.min(...pages.map(settled));
  let steps = 0, first = null, differ = 0;
  for (const k of [...D[0].keys()].sort((a, b) => a - b)) {
    if (k > last || !D[1].has(k)) continue;
    steps++;
    const a = [...D[0].get(k)], b = [...D[1].get(k)], sa = new Set(a), sb = new Set(b), x = a.filter((l) => !sb.has(l)), y = b.filter((l) => !sa.has(l));
    if (x.length || y.length) { differ++; if (!first) first = { step: k, [pages[0].label]: x.slice(0, 8), [pages[1].label]: y.slice(0, 8) }; }
  }
  return { steps, differ, first };
}
module.exports = { toFight, PLACE, clearDraw, placed, setLink, sleep, until, rs, J, room, watch, writes, script, calm, picks, GO, MAT, HERO, recs, health, firstDiff, settled, btns, hidden };
