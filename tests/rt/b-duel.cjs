// 01.14 Two independent browsers with roles reversed · 01.15 Non-Crawl control and hazard fidelity · 01.16 Both results and lobby
// rematch under lag (runtime-59-sort.md, group 1, two browsers). Each player is its own Chromium process with WebGL (tests/rt/lab.cjs),
// joined by room code, bots off, heroes played by the in-page pilot (with the low-wall hop) through the game's own controls.
// No healing aid (MEDIC off): a Duel ends when one side is out, so the first hero to fall decides it.
//   Duel 1: browser A hosts, B joins. A takes Barrage Halls, B Mothlight Hollow (both non-Crawl, seed 1022 offers both).
//     01.15: both browsers agree on both non-Crawl rooms (foes, health, hazards, room rule, view, controls); a third browser plays the
//     same zone solo; the zone's rule, foe families, view and control mode match solo.
//     Testing 1 T1-06: shot and movement are measured apart from the game's own records (tests/rt/fire-measure.cjs, controls in
//     tests/fire-measure.cjs). A shot counts only when a step played with the shot held moves the hero's own last-shot time, raises the
//     Barrage counter and puts one of its own shots in flight (a reload or enemy shots cannot hide or fake one); withheld input must fire
//     nothing. Movement is 30 played steps of stick from rest along the same line clear of tables and walls, against each hero's own
//     game speed. The old measure (ammo or generic projectile count) is kept as a note only.
//     Testing 1 Round 2: a shot counts only when the decoded input of that exact step is known and held; a shot-like step with its own
//     input missing voids the observation, which is sampled again (never counted, never excused by the step before). Movement windows
//     are compared only when matched (fire-measure.cjs matched()): the solo control's hero takes the Duel hero's own kit (the same
//     Inspiration, picked from the game's own offer); both heroes stand on one spot that is open floor with a heading clear of tables
//     and walls in both rooms (the Duel hero moved there inside the shared simulation at the same step on both Duel browsers, the solo
//     hero put there on its own page: labelled aids), and both walk that heading at the same time, from rest, for the same 30 accepted
//     steps, on the same area, room and floor. A retry takes a fresh matched pair from another such spot (up to four compared pairs);
//     an unmatched pair is reported with its reasons and never compared. Every try is kept in the record.
//     Testing 1 Round 4: the reader also refuses windows with no forward progress along the stick, contact with a wall or table, or a
//     change of area, room, kit, speed or floor inside the window. Pairs are walked at a quiet moment in both rooms (no foe or enemy shot
//     within 3 of either hero), from the spots farthest from foes, up to eight compared pairs; with none, the check fails as unavailable.
//   Duel 2 (roles reversed): B hosts a new room, A joins (01.14); A takes Barrage Halls and is measured the same way as seat 2 under lag
//     (seed 2046). Both play to the end; both result screens agree on the winner.
//   01.16: lab lag on both browsers' WebRTC sends from Duel 2 on (60 ms +-20 each way, labelled). From Duel 2's result screens both
//     players go back to the room lobby (guest: Lobby, host: Menu), the host starts again (lobby rematch), and that rematch is played
//     to its end under lag: both result screens agree, nobody out of step.
// Run: NODE_PATH=... CHROMIUM_PATH=... node tests/rt/b-duel.cjs <outdir> [commit]
"use strict";
const { lab, sleep } = require("./lab.cjs");
const M = require("./fire-measure.cjs");
const OUT = process.argv[2] || "/tmp/rt-duel", COMMIT = process.argv[3] || null;
const WORLD = `({ scene: g.scene, area: g.area || null, room: g.areaRoom, kind: g.kind, step: g.step, view: g.view,
  rule: g.area && AREAS[g.area] && AREAS[g.area].rooms && g.ad && AREAS[g.area].rooms[g.ad.kind] ? AREAS[g.area].rooms[g.ad.kind].rule || null : null,
  gold: g.gold, insp: g.insp, bh: !!(g.p && g.p.bh), en: g.enemies.filter(e => !e.dead).map(e => [e.id, e.type, Math.round(e.hp * 10) / 10, Math.round(e.x * 100) / 100, Math.round(e.z * 100) / 100]).slice(0, 16),
  hz: (g.hazards || []).map(h => [h.type || h.k || '', Math.round((h.x || 0) * 10) / 10, Math.round((h.z || 0) * 10) / 10]).slice(0, 12), props: (g.props || []).filter(p => !p.dead).length,
  heroes: g.ps.filter(q => q.seat >= 0).map(q => [q.seat, q.mwH, Math.round(q.hp * 10) / 10, q.mwOut || (q.dead ? 'dead' : '')]) })`;
const RESULT = `JSON.stringify({ fin: !!window.__RS.fin, win: window.__RS.T.mw && window.__RS.T.mw.res ? window.__RS.T.mw.res.win : 'none', title: document.getElementById('rTitle').textContent,
  lines: document.getElementById('rLines').textContent.slice(0, 200), screen: !document.getElementById('result').classList.contains('hidden'),
  menu: document.getElementById('menuBtn').textContent, again: getComputedStyle(document.getElementById('againBtn')).display })`;

(async () => {
  const L = await lab({ out: OUT, commit: COMMIT });
  const { check, note, rs, J, until, at, shot, ev } = L;
  const result = async (P) => JSON.parse(await ev(P, RESULT));
  /* ---------- Testing 1 T1-06: shot and movement measured apart (tests/rt/fire-measure.cjs) ---------- */
  const REST = "(() => { const h = g.p; return !!h && !h.dead && Math.hypot(h.vx || 0, h.vz || 0) < 0.05 && !(h.dashT > 0) && !!h.bh && h.ammo === h.ammoMax && !(h.bh.rel > 0) && !(g.countT > 0) && !g.ui; })()";
  const input = (P, o) => P.evaluate((x) => Object.assign(window.__T.input, x), o);
  /* the hero stands still with a full magazine (a fresh magazine for the shot) */
  async function still(P, tag) {
    await P.evaluate(() => { if (window.__pilot) window.__pilot.stop(); Object.assign(window.__T.input, { moveX: 0, moveY: 0, attack: false, shoot: false }); });
    await until(async () => !!(await J(P, REST)), 30000, tag + " at rest with a full magazine");
  }
  let nT = 0;
  /* ---- shots: a page's own hero, the shot held 24 played steps from rest with a fresh magazine; read once every step is confirmed ---- */
  async function shotDuel1(P, tag) {
    await still(P, tag);
    const seat = await J(P, "g.p.seat"), key = "__fmD" + (nT++), f0 = await J(P, "RS.f");
    await ev(P, M.traceJs(key, seat, f0 + 1, f0 + 900));
    const played = (sel) => J(P, `[...(window.${key} || new Map()).values()].filter(o => o.u !== null && (${sel})(window.__RS.T.dec(o.u))).length`);
    await sleep(300);
    const fS = await J(P, "RS.f");
    await input(P, { shoot: true });
    await until(async () => (await played("c => !!(c.shootHeld || c.shoot)")) >= 24, 30000, tag + ": 24 steps played with the shot");
    await input(P, { shoot: false });
    const fE = (await J(P, "RS.f")) + 12;
    let r = null;
    await until(async () => (r = await J(P, M.readJs(key, fE))).ready, 60000, tag + ": record settled");
    const tr = r.tr.filter((o) => o.f <= fE);
    return shotSum(tr, fS, fE, false, { seat });
  }
  async function shotSolo1(S) {
    await still(S, "solo");
    const key = "__fmS" + (nT++);
    await ev(S, M.soloTraceJs(key));
    const steps = (sel) => J(S, `(window.${key} || []).filter(o => ${sel}).length`), n = () => J(S, `(window.${key} || []).length`);
    await sleep(300);
    const fS = await n();
    await input(S, { shoot: true });
    await until(async () => (await steps("o.sh")) >= 24, 30000, "solo: 24 steps played with the shot");
    await input(S, { shoot: false });
    const fE = (await n()) + 12;
    await until(async () => (await n()) > fE + 1, 15000, "solo: 12 more steps");
    const tr = JSON.parse(await ev(S, M.soloStopJs(key))).filter((o) => o.f <= fE + 1);
    return shotSum(tr, fS - 1, fE, true, {});
  }
  function shotSum(tr, fS, fE, solo, extra) {
    const rd = M.fireRead(tr, fS, fE), un = M.unasked(tr, solo), p0 = tr[0], p2 = tr[tr.length - 1], eb = Math.max(0, ...tr.map((o) => o.eb || 0));
    const s0 = tr.find((o) => o.f >= fS) || p0;
    const sum = Object.assign({ steps: tr.length, dbg: M.fireParts(tr, fS - 1, fE), shotStart: { f: s0.f, ammo: s0.ammo, max: s0.max, reload: s0.rel, dash: s0.dash }, fires: rd.shots.length, firstFire: rd.shots[0] || null,
      unconfirmed: rd.unconfirmed, unasked: un.length, unknown: un.unknown, enemyShotsSeen: eb, old: { verdict: M.oldShot(p0, p2), ammo: [p0.ammo, p2.ammo], generic: [p0.gen, p2.gen] },
      sources: [...new Set(tr.map((o) => o.src))], areas: [...new Set(tr.map((o) => o.area))] }, extra);
    return { tr, fs: rd.shots, valid: rd.valid && !un.unknown.length, un, sum };
  }
  /* a shot observation that is void (a shot-like step without its own input, or a moved last-shot time without known input) or shows no
     shot is sampled again, up to three times; every try is kept */
  /* Testing 1 Round 5: the tries belong to the whole measure, not to one attempt. An attempt that throws (a page timeout, a lost hero)
     ends the measure as a failure that keeps every completed try and records the interrupted one with its stage and error; fn(k, mark)
     reports its stage through mark. Before, the error reached guard() and the completed tries were replaced by an empty record */
  async function shotRetry(fn) {
    let r = null; const tries = [];
    for (let k = 0; k < 3; k++) {
      const cur = { k, stage: "start" };
      try { r = await fn(k, (stage, info) => Object.assign(cur, { stage }, info || {})); }
      catch (e) {
        const error = String((e && e.message) || e).slice(0, 200);
        tries.push(Object.assign(cur, { interrupted: true, error }));
        const base = r || { tr: [], fs: [], un: Object.assign([], { unknown: [] }), sum: { unconfirmed: [], unknown: [] } };
        return Object.assign({}, base, { valid: false, error, sum: Object.assign({}, base.sum, { error: "interrupted at try " + k + " (" + cur.stage + "): " + error, tries }) });
      }
      tries.push({ k, valid: r.valid, fires: r.fs.length, unconfirmed: r.sum.unconfirmed.length, unknown: r.sum.unknown.length, spot: r.spot || null });
      if (r.valid && r.fs.length >= 1) break;
    }
    r.sum.tries = tries; return r;
  }
  /* ---- movement: 30 played steps of stick from rest along `dir` ---- */
  async function moveDuel1(P, dir, tag) {
    await still(P, tag);
    const seat = await J(P, "g.p.seat"), key = "__fmM" + (nT++), f0 = await J(P, "RS.f");
    await ev(P, M.traceJs(key, seat, f0 + 1, f0 + 900));
    const played = (sel) => J(P, `[...(window.${key} || new Map()).values()].filter(o => o.u !== null && (${sel})(window.__RS.T.dec(o.u))).length`);
    await input(P, { moveX: dir.dx, moveY: dir.dz });
    await until(async () => (await played("c => c.mag >= 0.9")) >= 30, 30000, tag + ": 30 steps played with the stick");
    await input(P, { moveX: 0, moveY: 0 });
    await until(async () => !!(await J(P, "Math.hypot(g.p.vx || 0, g.p.vz || 0) < 0.05")), 15000, tag + ": stopped");
    const fE = (await J(P, "RS.f")) + 6;
    let r = null;
    await until(async () => (r = await J(P, M.readJs(key, fE))).ready, 60000, tag + ": record settled");
    const tr = r.tr.filter((o) => o.f <= fE);
    return { tr, mv: M.move(tr, false, 30), un: M.unasked(tr, false) };
  }
  async function moveSolo1(S, dir) {
    await still(S, "solo");
    const key = "__fmN" + (nT++);
    await ev(S, M.soloTraceJs(key));
    const steps = (sel) => J(S, `(window.${key} || []).filter(o => ${sel}).length`);
    await input(S, { moveX: dir.dx, moveY: dir.dz });
    await until(async () => (await steps("o.mv >= 0.9")) >= 30, 30000, "solo: 30 steps played with the stick");
    await input(S, { moveX: 0, moveY: 0 });
    await until(async () => !!(await J(S, "Math.hypot(g.p.vx || 0, g.p.vz || 0) < 0.05")), 15000, "solo: stopped");
    await sleep(200);
    const tr = JSON.parse(await ev(S, M.soloStopJs(key)));
    return { tr, mv: M.move(tr, false, 30), un: M.unasked(tr, true) };
  }
  const SPOT = "({ x: g.p.x, z: g.p.z, area: g.area || null, room: g.ad && g.ad.kind !== undefined ? g.ad.kind : null })";
  /* the solo hero stands where the Duel hero stands (solo is its own page: this aid cannot touch the Duel); false when that spot is
     not open floor in the solo room */
  const placeSolo = (S, at) => J(S, `(() => { const r = TUNE.pR + 0.05; if (Math.abs(${at.x}) > W - r || Math.abs(${at.z}) > D - r || propAt(${at.x}, ${at.z}, r)) return false;
    g.p.x = ${at.x}; g.p.z = ${at.z}; g.p.vx = g.p.vz = 0; return true; })()`);
  /* spots that are open floor, with a heading clear of tables and walls, in a page's room (a grid every 0.5) */
  const SPOTS = `(() => { const r = TUNE.pR + 0.05, out = [], free = (x, z, dx, dz) => { for (let s = 0; s <= 3.2; s += 0.1) { const X = x + dx * s, Z = z + dz * s;
      if (Math.abs(X) > W - r || Math.abs(Z) > D - r || propAt(X, Z, r)) return false; } return true; };
    for (let x = -W + 1; x <= W - 1; x += 0.5) for (let z = -D + 1; z <= D - 1; z += 0.5) { const hs = [];
      for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, dx = Math.round(Math.sin(a) * 1e6) / 1e6, dz = Math.round(Math.cos(a) * 1e6) / 1e6; if (free(x, z, dx, dz)) hs.push(i); }
      if (hs.length) out.push([Math.round(x * 100) / 100, Math.round(z * 100) / 100, hs]); } return out; })()`;
  /* Round 2: before a shot window the hero stands on open floor and the page's pointer (which aims a desktop player's shots) is put on
     a heading clear of tables and walls, so the hero's own shot is seen in flight; a shot fired point-blank into a table dies the step
     it is made and could not be confirmed. Try k takes another spot. pages: the Duel's browsers (the hero is moved inside the shared
     simulation at the same step on both), or null for the solo page (its hero is put there) */
  /* Testing 1 Round 6: `mark` (shotRetry's) records the chosen spot and heading the moment they are known, before the hero is moved
     there or the aim is pointed, so a placement that throws afterwards (the move, the pointer) still keeps them in its try (the Round 5
     retest: "pointer lost" from mouse.move left only k, stage and error) */
  async function faceOpen(P, pages, k, mark) {
    await still(P, "shot setup");
    const here = await J(P, SPOT), all = (await J(P, SPOTS)).filter((q) => q[2].length >= 3).sort((a, b) => Math.hypot(a[0] - here.x, a[1] - here.z) - Math.hypot(b[0] - here.x, b[1] - here.z));
    const q = all[Math.min(all.length - 1, k * Math.max(1, Math.floor(all.length / 6)))]; if (!q) return null;
    const i = q[2][Math.floor(q[2].length / 2)], spot = { x: q[0], z: q[1], heading: i };
    if (mark) mark("placement: moving the hero to the chosen spot", { spot });
    if (pages) {
      const seat = await J(P, "g.p.seat"), F = Math.ceil(((await L.frame(pages)) + 60) / 4) * 4;
      await L.atF(pages, F, `{ for (const h of g.ps) if (h.seat === ${seat} && (h.mwH === undefined || h.mwH === g.mwW)) { h.x = ${q[0]}; h.z = ${q[1]}; h.vx = h.vz = 0; h.kvx = h.kvz = 0; } }`);
      await until(async () => (await J(P, "RS.f")) > F + 8, 30000, "moved to the shot spot");
    } else await J(P, `(() => { g.p.x = ${q[0]}; g.p.z = ${q[1]}; g.p.vx = g.p.vz = 0; return 1; })()`);
    await still(P, "shot setup");
    if (mark) mark("placement: aiming the chosen heading", { spot });
    const a = i * Math.PI / 8;
    const o = await J(P, `(() => { const o = {}; project(g.p.x + ${Math.sin(a)} * 2.5, 0.5, g.p.z + ${Math.cos(a)} * 2.5, o); return o; })()`);
    await P.mouse.move(o.x, o.y); await sleep(200);
    return spot;
  }
  /* a matched movement pair: the Duel window and the solo window taken under the same conditions. The two rooms of one zone can
     differ in their tables, so the pair is taken from a spot that is open floor with a common heading clear of tables and walls in
     both rooms: the Duel hero is moved there inside the shared simulation (the same step on both Duel browsers) and the solo hero
     is put there (solo page only); both then walk that heading at the same time, from rest. Up to four compared pairs, each a fresh
     spot (from the nearest outward); every try is kept. */
  /* Testing 1 Round 4: how close the nearest foe's body and the nearest enemy shot are to a page's hero. Round 3's refusals were foes and
     shots reaching a hero during its window (a foe at zero separation, knock-back, a hit that froze the solo clock), so a pair is now
     walked only at a quiet moment in both rooms, and the spots tried are the ones farthest from the foes. The reader's refusals are
     unchanged; this only picks a better moment and keeps every try */
  const QUIET = `(() => { const h = g.p; if (!h) return { foe: 0, shot: 0 }; let m = 99, b = 99;
    for (const e of (g.enemies || [])) if (!e.dead && !e.off && !(e.spawnT > 0)) m = Math.min(m, Math.hypot(e.x - h.x, e.z - h.z) - (e.r || 0));
    for (const s of [...((g.ad && g.ad.eb) || []), ...(g.bullets || [])]) if (s && !s.dead && typeof s.x === 'number') b = Math.min(b, Math.hypot(s.x - h.x, s.z - h.z));
    return { foe: Math.round(m * 100) / 100, shot: Math.round(b * 100) / 100 }; })()`;
  const FOES = "(g.enemies || []).filter(e => !e.dead && !e.off).map(e => [e.x, e.z])";
  const quiet = (q) => q.foe > 3 && q.shot > 3;
  async function quietBoth(P, S) {
    let last = null;
    for (let t = 0; t < 60; t++) { const [d, s] = await Promise.all([J(P, QUIET), J(S, QUIET)]); last = { duel: d, solo: s }; if (quiet(d) && quiet(s)) return { ok: true, waited: t * 250, ...last }; await sleep(250); }
    return { ok: false, waited: 15000, ...last };
  }
  /* Testing 1 Round 5: every try survives an exception. The tries array is the measure's own record; the attempt in progress is
     tracked with its spot and stage, and an error (a page timeout during a placement, a measurement that never settles) ends the
     measure with ok false, every completed try, and the interrupted try with its spot, stage and error. Before, the error reached
     guard(), which returned a new empty list and lost the earlier refusals (BBI-Testing-1-Round-4-Retest.md, T1-06). A measure that
     ends this way is still no pair: moveCheck fails it, and the speed check cannot pass without a valid pair */
  async function matchedMove(P, S, tag, pages) {
    const tries = []; let last = null, pairs = 0, cur = { k: null, stage: "setup: rest and the spots open in both rooms" };
    try {
    await still(P, tag); await still(S, "solo");
    const seat = await J(P, "g.p.seat"), here = await J(P, SPOT);
    const dS = await J(P, SPOTS), sS = await J(S, SPOTS), sMap = new Map(sS.map((q) => [q[0] + "," + q[1], q[2]]));
    const foes = [...(await J(P, FOES)), ...(await J(S, FOES))], far = (q) => Math.min(99, ...foes.map((e) => Math.hypot(e[0] - q.x, e[1] - q.z)));
    /* Round 4: spots open in both rooms with a common clear heading, the farthest from every foe first (then the nearest to the hero) */
    const both = dS.map((q) => ({ x: q[0], z: q[1], h: q[2].filter((i) => (sMap.get(q[0] + "," + q[1]) || []).includes(i)) })).filter((q) => q.h.length)
      .map((q) => Object.assign(q, { far: Math.round(far(q) * 10) / 10 }))
      .sort((a, b) => (Math.round(b.far) - Math.round(a.far)) || (Math.hypot(a.x - here.x, a.z - here.z) - Math.hypot(b.x - here.x, b.z - here.z)));
    note(tag + ": spots open in both rooms with a common clear heading", { duel: dS.length, solo: sS.length, both: both.length, farthestFoe: both.length ? both[0].far : null });
    for (let k = 0; k < both.length && pairs < 8 && tries.length < 16; k += Math.max(1, Math.floor(both.length / 12))) {
      const q = both[k];
      cur = { k, spot: q, stage: "placement: the Duel hero moved to the spot in the shared simulation" };
      const F = Math.ceil(((await L.frame(pages)) + 60) / 4) * 4;
      await L.atF(pages, F, `{ for (const h of g.ps) if (h.seat === ${seat} && (h.mwH === undefined || h.mwH === g.mwW)) { h.x = ${q.x}; h.z = ${q.z}; h.vx = h.vz = 0; h.kvx = h.kvz = 0; } }`);
      await until(async () => (await J(P, "RS.f")) > F + 8, 30000, tag + ": moved to the spot");
      cur.stage = "placement: the Duel hero at rest on the spot";
      await still(P, tag);
      const at = await J(P, SPOT);
      if (Math.hypot(at.x - q.x, at.z - q.z) > 0.05) { tries.push({ k, why: ["the Duel hero did not stay on the spot"], at, spot: q }); continue; }
      cur.stage = "placement: the solo hero on the same spot"; cur.at = at;
      if (!(await placeSolo(S, at))) { tries.push({ k, why: ["the spot is not open floor in the solo room"], at }); continue; }
      await sleep(300); await still(S, "solo");
      cur.stage = "heading: a common heading clear of tables and walls";
      const dirs = await J(P, M.clearDirsJs("g.p", 3.2)), sdirs = await J(S, M.clearDirsJs("g.p", 3.2));
      const dir = M.commonDir(dirs, sdirs);
      if (!dir) { tries.push({ k, why: ["no heading clear of tables and walls for both heroes from this spot"], at }); continue; }
      cur.stage = "quiet: waiting for a quiet moment in both rooms"; cur.dir = dir.i;
      const qt = await quietBoth(P, S);
      if (!qt.ok) { tries.push({ k, why: ["no quiet moment in both rooms within 15 s (foe within 3 or enemy shot within 3)"], at, quiet: qt }); continue; }
      pairs++;
      cur.stage = "measurement: 30 steps walked in the Duel and in solo"; cur.quiet = qt;
      const [d, s0] = await Promise.all([moveDuel1(P, dir, tag), (async () => { await placeSolo(S, at); return moveSolo1(S, dir); })()]);
      cur.stage = "comparison: the two windows matched";
      const m = M.matched(d.mv, s0.mv, dir);
      const brief = (w) => ({ heading: w.heading, start: w.start, steps: w.steps, secs: w.secs, dist: w.dist, fwd: w.fwd, aDev: w.aDev, ratio: w.ratio, kit: w.kit, clear: w.clear, blocked: w.blocked, floor: w.floor, ne: w.ne, kv: w.kv, why: w.ok === false ? w.why : undefined });
      tries.push({ k, dir: dir.i, at, quiet: qt, ok: m.ok, why: m.why, duel: brief(d.mv), solo: brief(s0.mv) });
      last = { d, s: s0, dir, m };
      if (m.ok) return { ok: true, d, s: s0, dir, tries };
    }
    /* no legitimate pair: the check fails and says so; the refused attempts are the record, never counted as coverage */
    return Object.assign({ ok: false, tries, unavailable: "no matched movement pair from " + tries.length + " tries (" + pairs + " compared)" }, last || {});
    } catch (e) {
      /* the try in progress is kept with its spot, stage and error, after every completed try; never a pair */
      const error = String((e && e.message) || e).slice(0, 200);
      tries.push(Object.assign({}, cur, { interrupted: true, error }));
      return { ok: false, error, tries, unavailable: "no matched movement pair: interrupted at " + (cur.k === null ? "setup" : "try " + cur.k) + " (" + cur.stage + ") after " + (tries.length - 1) + " completed tries (" + pairs + " compared): " + error };
    }
  }
  /* the solo control for one measured hero: a separate browser in Barrage Halls whose hero has the measured hero's kit (its Inspiration
     picked from the game's own offer; the run is started again until it is offered) */
  async function soloFor(P, tag) {
    const kit = await J(P, "({ insp: g.insp || '', charms: (g.charms || []).filter(Boolean).join('.'), masts: (g.masts || []).join('.'), sp: TUNE.pSpeed * speedMul() })");
    const S = await L.client("solo-" + tag);
    let tries = 0, got = false;
    for (; tries < 40 && !got; tries++) {
      await S.evaluate(() => window.__T.start(1));
      await until(async () => (await J(S, "g.ui")) === "pick", 20000, "solo opening pick");
      const k = await J(S, `(g.choices || []).findIndex(c => c && c.id === ${JSON.stringify(kit.insp)})`);
      if (k >= 0) { await ev(S, "choose(" + k + "); 1"); got = true; }
    }
    if (!got) await ev(S, "choose(0); 1");
    await ev(S, "startArea('bullet', 3)");
    await until(async () => { const q = await J(S, "({ sc: g.scene, a: g.area || null, ui: g.ui, tr: g.trans })"); return q.sc === "area" && q.a === "bullet" && !q.ui && q.tr <= 0; }, 120000, "solo in Barrage Halls");
    const wg = await J(S, "!!g.wgOffer");
    await until(async () => (await J(S, "!(g.countT > 0) && !g.wgOffer")), 60000, "solo count-in over");
    await sleep(1200);
    await ev(S, "(g.p.maxHp = g.p.hp = 9999, 1)");
    const skit = await J(S, "({ insp: g.insp || '', charms: (g.charms || []).filter(Boolean).join('.'), masts: (g.masts || []).join('.'), sp: TUNE.pSpeed * speedMul() })");
    L.aid("T1-06 solo control: a separate browser in Barrage Halls, its run started again until the measured hero's Inspiration is offered and then picked (the same kit), its hero with health the room cannot take");
    return { S, kit, skit, tries, wager: wg, same: JSON.stringify(kit) === JSON.stringify(skit) };
  }
  /* a measure that could not finish (a hero lost, a window never reached) is a failed check, not the end of the run */
  const guard = async (fn, empty) => { try { return await fn(); } catch (e) { const why = String(e && e.message || e).slice(0, 200); return Object.assign({ error: why }, empty); } };
  const NOSHOT = { tr: [], fs: [], valid: false, un: Object.assign([], { unknown: [] }), sum: { error: "not measured", unconfirmed: [], unknown: [] } };
  function shotChecks(tag, d, s) {
    const old = (x) => (x.sum && x.sum.old) || null;
    check("01.15", tag + ": a held shot is confirmed in the settled record with the firing step's own input held (own last-shot time, Barrage counter, own shot in flight), and in solo; no void observation is counted",
      d.valid && s.valid && d.fs.length >= 1 && s.fs.length >= 1, { duel: d.sum.firstFire || d.sum.error, duelTries: d.sum.tries, solo: s.sum.firstFire || s.sum.error, soloTries: s.sum.tries, old: [old(d), old(s)] });
    check("01.15", tag + ": withheld input fires nothing (no own shot without the shot held), in the Duel and in solo; enemy shots never count; no step with unknown input", d.tr.length > 0 && s.tr.length > 0 && d.un.length === 0 && s.un.length === 0 && !d.un.unknown.length && !s.un.unknown.length,
      { duel: d.sum.unasked, solo: s.sum.unasked, unknown: [d.sum.unknown, s.sum.unknown], enemyShots: [d.sum.enemyShotsSeen, s.sum.enemyShotsSeen] });
    if (old(d) && old(s) && (old(d).verdict !== (d.fs.length >= 1) || old(s).verdict !== (s.fs.length >= 1))) note("T1-06: the old measure (ammo or generic projectile count) disagrees with the game's own record here", { duel: old(d), solo: old(s) });
  }
  function moveCheck(tag, mm, sc) {
    check("01.15", tag + ": the solo control has the measured hero's kit (Inspiration, charms, masteries, speed)", !!sc && sc.same, sc && { duel: sc.kit, solo: sc.skit, tries: sc.tries });
    check("01.15", tag + ": a matched pair (same heading, start within 0.15, area, room, kit and speed on every step, floor step by step, 30 accepted steps from rest, forward progress along the stick on every step, no wall or table contact, clear) was taken; every try kept", !!mm && mm.ok, mm && (mm.ok ? mm.tries : { unavailable: mm.unavailable || mm.error, tries: mm.tries }));
    check("01.15", tag + ": over the matched 30 played steps, speed against the game's own speed agrees with solo within 5 %, and the absolute speeds agree within 5 %",
      !!mm && mm.ok && Math.abs(mm.d.mv.ratio - mm.s.mv.ratio) <= 0.05 && Math.abs(mm.d.mv.speed - mm.s.mv.speed) <= 0.05 * mm.s.mv.speed, mm && mm.ok ? { duel: mm.d.mv, solo: mm.s.mv, dir: mm.dir } : { why: mm && mm.m && mm.m.why });
  }
  async function duel(tag, hostP, guestP, routes, opts = {}) {
    const R = await L.room(2, /Match: Duel/, { pages: hostP && guestP ? [hostP, guestP] : undefined, labels: [tag + "-host", tag + "-guest"] });
    const [H, G] = R.pages;
    if (opts.lag) { for (const P of R.pages) await L.net(P, { lag: 60, jit: 20 }); L.aid("lab lag: every WebRTC message each browser sends is held 60 ms +-20 (both ways), from " + tag + " on"); }
    await R.start(opts.seed || 1022);
    await L.pilot(H, { pick: 0, route: routes[0], buy: -1, rewards: ["level", "bless", "heart", "gold"] });
    await L.pilot(G, { pick: 1, route: routes[1], buy: -1, rewards: ["level", "bless", "heart", "gold"] });
    return { H, G, pages: R.pages };
  }
  async function toEnd(pages, ms, tag) {
    try { await until(async () => (await Promise.all(pages.map((P) => rs(P, "!!RS.fin")))).every(Boolean), ms, tag + " decided"); return true; }
    catch (e) { note(tag + " not decided", await Promise.all(pages.map((P) => L.pst(P)))); return false; }
  }
  try {
    /* ================= Duel 1: A hosts ================= */
    L.section("Duel 1 (A hosts), non-Crawl rooms");
    const d1 = await duel("A", null, null, ["bullet", "swarm"]);
    const [A, B] = d1.pages;
    await until(async () => { const a = (await L.pst(A)).last, b = (await L.pst(B)).last; return a && b && a.scene === "area" && b.scene === "area" && !a.ui && !b.ui; }, 120000, "both in their zone");
    await sleep(3000);
    let r = await at(d1.pages, null, WORLD, "zones");
    const w0 = JSON.parse(r.recs[0][0]), w1 = JSON.parse(r.recs[0][1]);
    note("duel zones", { host: [w0.area, w0.view, w0.rule, w0.bh, w0.en.length, w0.hz.length], guest: [w1.area, w1.view, w1.rule, w1.bh, w1.en.length, w1.hz.length] });
    check("01.15", "both browsers show the same Barrage Halls and Mothlight Hollow rooms: foes, health, positions, hazards, room rule, view", r.same && w0.area === "bullet" && w1.area === "swarm", { same: r.same, areas: [w0.area, w1.area] });
    await shot(A, "01-duel1-host-barrage-halls"); await shot(B, "01-duel1-guest-mothlight");
    /* controls in the Duel (Testing 1 T1-06): shot and movement are measured apart, from the game's own records (tests/rt/fire-measure.cjs).
       The host's pilot pauses; the solo browser opens first so both heroes take the same clear straight line from rest. */
    await L.plan(A, { hold: true }); await sleep(400);
    /* the heroes of both seats are kept standing while the host is measured and its solo control is set up (a Duel ends when one side
       is out, and the solo control can take a few restarts to be offered the host's Inspiration); off again afterwards */
    await L.medic(d1.pages, [0, 1]);
    /* solo: a third browser plays the same zone alone, with the measured hero's own kit (Round 2) */
    const sc1 = await soloFor(A, "duel1");
    const S = sc1.S;
    note("solo control for duel 1: kit", { duel: sc1.kit, solo: sc1.skit, restarts: sc1.tries, wagerLapsed: sc1.wager });
    const solo = await J(S, WORLD);
    L.aid("T1-06 controls only: while a hero is measured (and its solo control set up) both seats' heroes are put back to full below 60% health (medic, the same step on both browsers), and the solo control's hero has health the room cannot take; both are off again before the Duel is played on");
    L.aid("T1-06 shots: before each shot window the hero is put on open floor (in the Duel inside the shared simulation, at the same step on both browsers) and that page's pointer, which aims a desktop player's shots, on a heading clear of tables and walls; a retry takes another spot");
    L.aid("T1-06 matched movement: the Duel hero is moved, inside the shared simulation at the same step on both Duel browsers, to a spot that is open floor with a heading clear of tables and walls in both rooms; the solo hero is put on the same spot (solo page only); then both walk that heading");
    const duelS = await guard(() => shotRetry(async (k, mark) => { mark("placement: open floor and a clear heading"); const spot = await faceOpen(A, d1.pages, k, mark); mark("measurement: the shot window", { spot }); return Object.assign(await shotDuel1(A, "duel 1 host"), { spot }); }), NOSHOT);
    const soloS = await guard(() => shotRetry(async (k, mark) => { mark("placement: open floor and a clear heading"); const spot = await faceOpen(S, null, k, mark); mark("measurement: the shot window", { spot }); return Object.assign(await shotSolo1(S), { spot }); }), NOSHOT);
    const mm1 = await guard(() => matchedMove(A, S, "duel 1 host", d1.pages), { ok: false, tries: [] });
    await L.medicOff(d1.pages);
    note("T1-06 duel 1 host (Barrage Halls), shot, settled record", duelS.error ? { error: duelS.error } : duelS.sum);
    note("T1-06 solo control (Barrage Halls), shot", soloS.sum);
    note("T1-06 duel 1 host, matched movement tries", mm1.tries || mm1.error);
    note("solo Barrage Halls", { view: solo.view, rule: solo.rule, bh: solo.bh, en: solo.en.map((e) => e[1]) });
    await shot(S, "02-solo-barrage-halls");
    const fam = (w) => [...new Set(w.en.map((e) => e[1].split("_")[0]))].sort().join();
    check("01.15", "the Duel's Barrage Halls room has solo's rule, foe families, view and control mode", w0.view === solo.view && w0.bh === solo.bh && fam(w0) === fam(solo) && (w0.rule || "") === (solo.rule || "") ,
      { duel: [w0.view, w0.bh, fam(w0), w0.rule], solo: [solo.view, solo.bh, fam(solo), solo.rule] });
    shotChecks("duel 1 host", duelS, soloS);
    moveCheck("duel 1 host", mm1, sc1);
    await L.closePage(S);
    await L.pilot(A, { pick: 0, route: "bullet", buy: -1, rewards: ["level", "bless", "heart", "gold"] });
    /* play on with no healing aid until one side is out */
    const end1 = await toEnd(d1.pages, 900000, "duel 1");
    const res1 = await Promise.all(d1.pages.map(result));
    note("duel 1 result", res1);
    if (end1) {
      check("01.14", "duel 1: both browsers show the result screen and agree on the winner", res1.every((x) => x.screen && x.fin) && res1[0].win === res1[1].win && res1[0].win !== "none", res1);
      await shot(A, "03-duel1-host-result"); await shot(B, "03-duel1-guest-result");
    } else check("01.14", "duel 1 was decided within 15 minutes", false, "stalled");
    const h1 = await L.health(d1.pages);
    check("01.14", "duel 1: no desync, no error, no page error", L.healthy(h1), h1);
    await L.closeAll();

    /* ================= Duel 2: roles reversed (the earlier guest hosts), under lab lag ================= */
    L.section("Duel 2 (roles reversed: B hosts), lab lag on");
    /* Testing 1 T1-06: the guest takes Barrage Halls so the reversed seat is measured too; seed 2046 offers Crawl and Barrage Halls at the
       opening (seed 2044, used before, offers Crawl only, so its guest's Mothlight route fell back to Crawl) */
    const d2 = await duel("B", null, null, ["crawl", "bullet"], { lag: true, seed: 2046 });
    const [B2, A2] = d2.pages;
    const o2 = await Promise.all(d2.pages.map((P) => J(P, "({ me: RS.me, wid: RS.wid, ws: MW.ws.length, m: RS.mw.m })")));
    check("01.14", "duel 2 with roles reversed: the second browser hosts the room and plays seat 1; the first joins as seat 2", o2[0].me === 0 && o2[1].me === 1 && o2.every((x) => x.m === "duel" && x.ws === 2), o2);
    /* T1-06 reversed seat: the guest (seat 2) in its own Barrage Halls, measured the same way, under lab lag, against the same solo control */
    const inBh = await until(async () => { const q = await J(A2, "({ a: g.area || null, sc: g.scene, ui: g.ui, c: g.countT || 0, tr: g.trans || 0, w: !!g.wgOffer })"); return q.sc === "area" && q.a === "bullet" && !q.ui && !(q.c > 0) && q.tr <= 0 && !q.w; }, 240000, "duel 2 guest in Barrage Halls").then(() => true, () => false);
    if (inBh) {
      await sleep(1500);
      await still(A2, "duel 2 guest");
      /* a solo control of its own, with the guest's kit, opened now (a reacquired control, not the first Duel's); both seats are kept
         standing meanwhile */
      await L.medic(d2.pages, [0, 1]);
      const sc2 = await soloFor(A2, "duel2");
      note("solo control for duel 2: kit", { duel: sc2.kit, solo: sc2.skit, restarts: sc2.tries, wagerLapsed: sc2.wager });
      const guestS = await guard(() => shotRetry(async (k, mark) => { mark("placement: open floor and a clear heading"); const spot = await faceOpen(A2, d2.pages, k, mark); mark("measurement: the shot window", { spot }); return Object.assign(await shotDuel1(A2, "duel 2 guest"), { spot }); }), NOSHOT);
      const solo2S = await guard(() => shotRetry(async (k, mark) => { mark("placement: open floor and a clear heading"); const spot = await faceOpen(sc2.S, null, k, mark); mark("measurement: the shot window", { spot }); return Object.assign(await shotSolo1(sc2.S), { spot }); }), NOSHOT);
      const mm2 = await guard(() => matchedMove(A2, sc2.S, "duel 2 guest", d2.pages), { ok: false, tries: [] });
      await L.medicOff(d2.pages);
      note("T1-06 duel 2 guest (seat 2, Barrage Halls, lab lag), shot, settled record", guestS.error ? { error: guestS.error } : guestS.sum);
      note("T1-06 duel 2 solo control, shot", solo2S.sum);
      note("T1-06 duel 2 guest, matched movement tries", mm2.tries || mm2.error);
      shotChecks("duel 2 guest (roles reversed, lab lag)", guestS, solo2S);
      moveCheck("duel 2 guest (roles reversed, lab lag)", mm2, sc2);
      await L.closePage(sc2.S);
      await L.pilot(A2, { pick: 1, route: "bullet", buy: -1, rewards: ["level", "bless", "heart", "gold"] });
    } else check("01.15", "duel 2 guest reached Barrage Halls for the reversed-seat measure", false, await L.pst(A2));
    const end2 = await toEnd(d2.pages, 900000, "duel 2");
    const res2 = await Promise.all(d2.pages.map(result));
    note("duel 2 result", res2);
    if (end2) {
      check("01.14", "duel 2 (reversed): both browsers show the result screen and agree on the winner", res2.every((x) => x.screen && x.fin) && res2[0].win === res2[1].win && res2[0].win !== "none", res2);
      check("01.16", "duel 2 under lag: both result screens agree", res2.every((x) => x.screen) && res2[0].win === res2[1].win, res2);
      await shot(B2, "04-duel2-host-result-lag"); await shot(A2, "04-duel2-guest-result-lag");
    } else { check("01.14", "duel 2 was decided within 15 minutes", false, "stalled"); }
    const h2 = await L.health(d2.pages);
    check("01.16", "duel 2 under lag: no desync, no error, no page error", L.healthy(h2), h2);
    if (end2) {
      /* lobby rematch: guest presses Lobby, host presses Menu (back to the room lobby), host starts again */
      L.section("Lobby rematch under lab lag");
      await L.stopPilots(d2.pages);
      await A2.click("#menuBtn"); await sleep(800); await B2.click("#menuBtn"); await sleep(1500);
      const lob = await Promise.all(d2.pages.map(async (P) => ({ screen: await P.evaluate(() => [...document.querySelectorAll(".screen")].filter((s) => !s.classList.contains("hidden")).map((s) => s.id)), st: await ev(P, "window.__NET.S.st"), lt: (await L.lobbyText(P)).slice(0, 160) })));
      note("after the result screens", lob);
      const inRoom = await until(async () => (await ev(B2, "window.__NET.S.gs.filter(Boolean).length")) === 1, 30000, "host still has the guest").catch(() => false);
      check("01.16", "from the result screens both players are back in the same room lobby (the host still sees the guest)", !!inRoom && lob[0].screen.includes("lobby"), lob);
      if (inRoom) {
        for (let i = 0; i < 8 && !/Match: Duel/.test(await L.lobbyText(B2)); i++) await B2.click("#mwPickBtn");
        await ev(B2, "window.__RB.seed = 3055");
        await L.lobbyBtn(B2, /^Start/);
        const on = await until(async () => (await Promise.all(d2.pages.map((P) => rs(P, "RS.on && RS.n === 2 && !RS.fin")))).every(Boolean), 30000, "rematch on").catch(() => false);
        check("01.16", "the host starts a rematch from the lobby and both browsers are in the new duel", !!on, null);
        if (on) {
          await L.pilot(B2, { pick: 2, route: "crawl", buy: -1, rewards: ["level", "bless", "heart"] });
          await L.pilot(A2, { pick: 0, route: "swarm", buy: -1, rewards: ["level", "bless", "heart"] });
          const end3 = await toEnd(d2.pages, 900000, "rematch");
          const res3 = await Promise.all(d2.pages.map(result));
          note("rematch result", res3);
          check("01.16", "the rematch under lag ends with both result screens agreeing on the winner", end3 && res3.every((x) => x.screen && x.fin) && res3[0].win === res3[1].win && res3[0].win !== "none", res3);
          await shot(B2, "05-rematch-host-result-lag"); await shot(A2, "05-rematch-guest-result-lag");
          const h3 = await L.health(d2.pages);
          check("01.16", "rematch under lag: no desync, no error, no page error", L.healthy(h3), h3);
        }
      }
      note("lab lag counters", await Promise.all(d2.pages.map((P) => P.evaluate(() => window.__net))));
    }
  } catch (e) {
    check("run", "the run finished without a test error", false, String(e && e.stack || e));
    for (const P of L.pages) { try { await shot(P, "zz-stuck-" + P.label); note("stuck " + P.label, await L.pst(P)); } catch (e2) { /* closed */ } }
  }
  const bad = await L.finish("b-duel");
  process.exit(bad ? 1 : 0);
})();
