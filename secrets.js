'use strict';
// Secrets, shortcuts and persistent Crossroads (BBI-Planning-3-Handoff.md, 15; Task 15). Pure data and rules: no DOM, no game globals.
// A map (campaign-map.js) can carry a secret overlay, map.sx, kept outside its ordinary rows: CampaignMap.validate and every ordinary
// path count stay exactly as they were. The overlay holds the four route forms and the Assignment shortcut:
//   node         Hidden Node: an extra destination (Lost & Found when the game has it, otherwise a back-room merchant), offered from
//                its host as one more way on, leading to stops at the same depth, so the path keeps every obligation
//   connection   Hidden Connection: one more edge from the host to a stop in the next row it does not normally reach, same depth
//   detour       Secret Detour: one bonus Room after the host, then back to the host's own choices (the intended route)
//   replacement  Hidden Replacement: an Assignment's zone changes, keeping its Rooms, its Assignment credit and its place on the map
//   shortcut     Assignment shortcut: an edge that skips one Assignment and lands on the stop after it. The skipped Assignment pays
//                nothing, gives no progression credit and completes no Wager; skipped and cleared counts are kept apart (milestone)
// Every secret is revealed in a run by a puzzle at its host (an in-world solution: knowing it is enough, on any seed, alone), and some
// wait behind an explicit progression gate. A profile keeps what it discovered (also after a defeat), procedural Proficiency
// (solved on separate runs), execution Mastery, memo fragments (a clue spread over runs), repairs, rescued employees and the
// Crossroads variant it shows. Values marked provisional are tuning guesses pending balance (BBI-Planning-3-Handoff.md: Phase 4.5).
const CampaignSecrets = (() => {
  const VERSION = 1;
  const FIGHT = { mini: 1, main: 1, chairman: 1 };
  const TIERS = Object.freeze(['accessible', 'intermediate', 'obscure']);
  const FORMS = Object.freeze({ node: 'Hidden Node', connection: 'Hidden Connection', detour: 'Secret Detour', replacement: 'Hidden Replacement', shortcut: 'Assignment shortcut' });
  // Puzzles. type: observation (notice it), interaction or execution (do it), multi-run clue (put it together over runs).
  // where: the host stop it appears at. Numbers are provisional.
  const PUZZLES = Object.freeze({
    lamp: Object.freeze({ name: 'The dark lamp', type: 'observation', where: 'hub', clue: 'One of the stall\u2019s three lamps is out.', solve: 'Stand where the dark lamp should light the floor.', dwell: 1.0, radius: 0.7 }),
    glint: Object.freeze({ name: 'Something glints', type: 'observation', where: 'stretch', clue: 'Something small glints in a corner of one Room.', solve: 'Walk over the glint once the Room is won.' }),
    vent: Object.freeze({ name: 'The rattling vent', type: 'interaction', where: 'stretch', clue: 'A vent cover rattles against one wall of one Room.', solve: 'Break the vent cover.' }),
    lift: Object.freeze({ name: 'The service lift', type: 'execution', where: 'hub', clue: 'Three numbered call buttons on the floor by the stall.', solve: 'Step on 1, 2 and 3 in order, within the time.', window: 6, mastery: 3, proficiency: 3 }),
    dials: Object.freeze({ name: 'The three dials', type: 'multi-run clue', where: 'start', clue: 'Memos found after beating a Director each give one dial.', solve: 'Set the three dials at the Crossroads to the code.', symbols: 4, code: Object.freeze([2, 0, 3]) }),
  });
  const SYMBOLS = Object.freeze(['\u25c6', '\u25cf', '\u25b2', '\u25a0']);   // diamond, circle, triangle, square
  // The secrets. gate: an explicit progression gate (confirmed victories at run start, frozen with the bracket); null: knowledge alone.
  const SECRETS = Object.freeze([
    Object.freeze({ id: 'link', puzzle: 'lamp', tier: 'accessible', form: 'connection', gate: null, name: 'Side passage' }),
    Object.freeze({ id: 'lost', puzzle: 'glint', tier: 'accessible', form: 'node', gate: null, name: 'Lost & Found', dest: 'lostfound', fallback: 'merchant' }),
    Object.freeze({ id: 'vent', puzzle: 'vent', tier: 'intermediate', form: 'detour', gate: null, name: 'Vent crawl' }),
    Object.freeze({ id: 'lift', puzzle: 'lift', tier: 'intermediate', form: 'shortcut', gate: Object.freeze({ wins: 1 }), name: 'Service lift' }),
    Object.freeze({ id: 'dials', puzzle: 'dials', tier: 'obscure', form: 'replacement', gate: null, name: 'Rerouted Assignment' }),
  ]);
  const BY = {}; SECRETS.forEach(s => { BY[s.id] = s; });
  // Crossroads variants (BBI-Planning-3-Handoff.md 15: Records, Maintenance and HR suggested). The mundane gateway is always there.
  const CROSS = Object.freeze([
    Object.freeze({ id: 'mundane', name: 'The Crossroads', unlock: null }),
    Object.freeze({ id: 'records', name: 'Records', unlock: 'discover a secret or keep a memo' }),
    Object.freeze({ id: 'maintenance', name: 'Maintenance', unlock: 'make a repair: relight a lamp, clear a vent or fix the lift' }),
    Object.freeze({ id: 'hr', name: 'HR', unlock: 'beat a Director, or rescue an employee' }),
  ]);
  const ENV = Object.freeze({ lamp: 'Relit a lamp', vent: 'Cleared a vent', lift: 'Fixed the service lift', liftFast: 'Ran the lift in record time' });
  const CAP = { rescued: 48, runs: 32, found: 32 };

  function fail(msg) { throw new Error('CampaignSecrets: ' + msg); }
  function check(ok, msg) { if (!ok) fail(msg); }
  function u32(n) { return (Number(n) >>> 0); }
  function hash(str) { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; }
  function rng(seed) {   // mulberry32, as campaign-map.js
    let a = u32(seed) || 0x9e3779b9;
    return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function shuffled(r, list) { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  const isFight = n => !!(n && FIGHT[n.kind]);
  const HUBS = { merchant: 1, breakroom: 1 };   // the Utility Closet (merchant) and the Break Room: hub stops a hub puzzle can sit in
  const val = n => (n && (n.kind === 'stretch' || FIGHT[n.kind]) ? 1 : 0);

  /* ----- reading a map with its overlay ----- */
  function nodeOf(map, id) { return (map.nodes && map.nodes[id]) || (map.sx && map.sx.nodes && map.sx.nodes[id]) || null; }
  function parents(map) { const P = {}; for (const id in map.nodes) P[id] = []; for (const id in map.nodes) for (const t of map.nodes[id].next) P[t].push(id); return P; }
  function depths(map) {   // stretches and fights met before each ordinary stop (the same on every ordinary path; validate checks it)
    const N = map.nodes, d = {}; d[map.start] = 0;
    for (const row of map.rows) for (const id of row) for (const t of N[id].next) if (d[t] === undefined) d[t] = d[id] + val(N[id]);
    return d;
  }
  function fightRowIdx(map) { return map.rows.map((row, i) => (row.length && isFight(map.nodes[row[0]]) ? i : -1)).filter(i => i >= 0); }
  function zonesOf(map) { const z = new Set(); for (const id in map.nodes) if (map.nodes[id].zone) z.add(map.nodes[id].zone); return z; }

  /* ----- placement: one overlay per map, from the map's seed only (every co-op twin builds the same one) -----
     opts: lostfound (false: the game has no Lost & Found stop), zones (the catalog's zones, for replacements), only (a list of secret
     ids), noRoom (zones whose Rooms cannot hold a floor puzzle: the side-on shaft, the beat grid) */
  function plan(map, opts) {
    const o = opts || {}, N = map.nodes, D = depths(map), P = parents(map), fr = new Set(fightRowIdx(map));
    const r = rng(u32(map.seed) ^ 0x5EC12E7 ^ Math.imul((map.bracket && map.bracket.index) + 1 || 1, 0x27D4EB2F));
    const zones = (o.zones && o.zones.length ? o.zones : Array.from(zonesOf(map))).slice();
    const sx = { v: VERSION, map: map.id, nodes: {}, edges: [], replace: [], puzzles: {}, skipped: [] };
    const usedHost = new Set();
    const rowOf = id => N[id].row;
    const nonFightRow = i => !fr.has(i);
    const want = (o.only || SECRETS.map(s => s.id)).filter(id => BY[id]);
    const ids = Object.keys(N).sort((a, b) => rowOf(a) - rowOf(b) || N[a].lane - N[b].lane);
    const pick = list => (list.length ? list[Math.floor(r() * list.length)] : null);
    const zoneSet = ids2 => new Set(ids2.map(t => N[t].zone).filter(Boolean));
    for (const sid of want) {
      const S = BY[sid], Z = PUZZLES[S.puzzle];
      const hosts = ids.filter(id => !usedHost.has(id) && (Z.where === 'start' ? id === map.start : Z.where === 'hub' ? HUBS[N[id].kind] : N[id].kind === Z.where) &&
        !(Z.where === 'stretch' && (o.noRoom || []).indexOf(N[id].zone) >= 0));   // a Room puzzle needs a walkable floor (the game names the zones without one)
      let placed = null;
      for (const h of shuffled(r, hosts)) {
        const H = N[h], row = H.row;
        if (S.form === 'connection') {
          if (!N[h].next.length) continue;
          const cand = (map.rows[row + 1] || []).filter(t => H.next.indexOf(t) < 0 && D[t] === D[h] + val(H) && !isFight(N[t]) &&
            !(N[t].kind === 'stretch' && zoneSet(H.next).has(N[t].zone)));
          const t = pick(cand); if (!t) continue;
          sx.edges.push({ from: h, to: t, sid, form: 'connection', skip: [] });
          placed = { host: h };
        } else if (S.form === 'node') {
          if (!nonFightRow(row + 1) || !map.rows[row + 2]) continue;
          const cand = map.rows[row + 2].filter(t => D[t] === D[h] + val(H));
          if (!cand.length) continue;
          const start = Math.floor(r() * cand.length), next = [];
          for (let k = 0; k < cand.length && next.length < 3; k++) { const t = cand[(start + k) % cand.length]; if (!(N[t].kind === 'stretch' && zoneSet(next).has(N[t].zone))) next.push(t); }
          const kind = o.lostfound === false ? S.fallback : S.dest, id = 'x.' + sid;
          sx.nodes[id] = { id, kind, row: row + 1, lane: -1, next, sid, form: 'node', seed: hash(map.seed + ':' + id), depth: D[h] + val(H), host: h };
          sx.edges.push({ from: h, to: id, sid, form: 'node', skip: [] });
          placed = { host: h, node: id };
        } else if (S.form === 'detour') {
          if (!H.next.length || !H.zone) continue;
          const id = 'x.' + sid;
          sx.nodes[id] = { id, kind: 'detour', row: row + 0.5, lane: -1, next: H.next.slice(), sid, form: 'detour', zone: H.zone, len: 1, seed: hash(map.seed + ':' + id), depth: D[h] + val(H), host: h };
          sx.edges.push({ from: h, to: id, sid, form: 'detour', skip: [] });
          placed = { host: h, node: id };
        } else if (S.form === 'shortcut') {
          const opts2 = [];
          for (const b of H.next) if (N[b].kind === 'stretch' && nonFightRow(N[b].row)) for (const c of N[b].next) if (H.next.indexOf(c) < 0) opts2.push([b, c]);
          const bc = pick(opts2); if (!bc) continue;
          if (sx.edges.some(e => e.from === h && e.to === bc[1])) continue;
          sx.edges.push({ from: h, to: bc[1], sid, form: 'shortcut', skip: [bc[0]] });
          placed = { host: h, skip: bc[0] };
        } else if (S.form === 'replacement') {
          const targets = ids.filter(t => N[t].kind === 'stretch' && N[t].row > H.row);
          for (const t of shuffled(r, targets)) {
            const sib = new Set(); for (const p of P[t]) for (const c of N[p].next) if (c !== t && N[c].zone) sib.add(N[c].zone);
            const zs = zones.filter(z => z !== N[t].zone && !sib.has(z));
            const z = pick(zs); if (!z) continue;
            sx.replace.push({ sid, node: t, zone: z, from: N[t].zone });
            placed = { host: h, node: t };
            break;
          }
          if (!placed) continue;
        }
        if (placed) break;
      }
      if (!placed) continue;
      usedHost.add(placed.host);
      sx.puzzles[sid] = puzzleAt(map, S, placed.host, r);
    }
    sx.sig = sigOf(sx);
    return sx;
  }
  // where a puzzle sits at its host. Positions are fractions of the room's half sizes (-1..1); the game scales them
  function puzzleAt(map, S, host, r) {
    const N = map.nodes, Z = PUZZLES[S.puzzle], out = { sid: S.id, puzzle: S.puzzle, host, type: Z.type, tier: S.tier };
    if (S.puzzle === 'lamp') out.lamp = Math.floor(r() * 3);
    else if (S.puzzle === 'lift') {
      const spots = [[-0.62, 0.55], [-0.15, 0.78], [0.3, 0.48], [-0.58, -0.05], [0.05, 0.12], [-0.3, 0.3]];
      out.pads = shuffled(r, spots).slice(0, 3);
    } else if (S.puzzle === 'glint' || S.puzzle === 'vent') {
      const n = (N[host] && N[host].len) || 3;
      out.room = Math.floor(r() * n);   // which Room of the Assignment (0 = the first)
      out.side = r() < 0.5 ? -1 : 1;
      out.at = [out.side * (0.55 + 0.3 * r()), -0.7 + 1.2 * r()];
    }
    return out;
  }
  function sigOf(sx) { return hash(JSON.stringify([sx.v, sx.map, sx.nodes, sx.edges, sx.replace, sx.puzzles])).toString(36); }
  function secretOf(sid) { return BY[sid] || null; }
  function hostOf(sx, sid) { return sx && sx.puzzles[sid] ? sx.puzzles[sid].host : null; }

  /* ----- checking an overlay against its map: every rule above ----- */
  function validate(map, sx) {
    const errors = [], err = m => errors.push(m);
    if (!sx) return { ok: true, errors, paths: null };
    if (sx.map !== map.id) err('overlay belongs to another map');
    if (sx.sig && sx.sig !== sigOf(sx)) err('overlay was changed after it was made');
    const N = map.nodes, D = depths(map), fr = fightRowIdx(map), at = id => nodeOf(map, id);
    const rowOf = id => at(id).row;
    for (const id in sx.nodes) {
      const n = sx.nodes[id];
      if (N[id]) err('overlay node ' + id + ' clashes with the map');
      if (!BY[n.sid]) err('unknown secret at ' + id);
      if (!n.next.length || n.next.some(t => !N[t])) err('overlay node ' + id + ' leads nowhere on the map');
      if (n.next.some(t => N[t].row <= n.row)) err('overlay node ' + id + ' leads backwards');
      if (n.kind === 'detour' && !(n.len === 1 && n.zone)) err('detour ' + id + ' needs one Room of a zone');
      const z = n.next.map(t => N[t].zone).filter(Boolean); if (new Set(z).size !== z.length) err('two choices from ' + id + ' are the same zone');
    }
    for (const e of sx.edges) {
      const a = at(e.from), b = at(e.to), S = BY[e.sid];
      if (!a || !b || !S) { err('broken secret edge ' + e.from + ' > ' + e.to); continue; }
      if (S.form !== e.form) err('secret ' + e.sid + ' has the wrong form');
      if (!(b.row > a.row)) err('secret edge goes backwards at ' + e.from);
      for (const f of fr) if (a.row < f && f < Math.floor(rowOf(e.to) + 1e-9) && !(sx.nodes[e.to] && sx.nodes[e.to].next.every(t => N[t].row <= f))) err('secret edge ' + e.from + ' > ' + e.to + ' passes a fight');
      for (const f of fr) if (a.row < f && f < b.row) err('secret edge ' + e.from + ' > ' + e.to + ' jumps a required fight');
      if (isFight(a)) err('a fight hosts a secret edge');
      if (a.next.indexOf(e.to) >= 0) err('secret edge ' + e.from + ' > ' + e.to + ' is already an ordinary link');
      const dTo = sx.nodes[e.to] ? sx.nodes[e.to].depth : D[e.to];
      if (e.form === 'shortcut') {
        const B = e.skip.length === 1 ? N[e.skip[0]] : null;
        if (!B || B.kind !== 'stretch' || a.next.indexOf(B.id) < 0 || B.next.indexOf(e.to) < 0) err('shortcut ' + e.from + ' > ' + e.to + ' must skip exactly one Assignment it passes');
        if (dTo !== D[e.from] + val(a) + 1) err('shortcut ' + e.from + ' lands at the wrong depth');
      } else {
        if (e.skip.length) err('only a shortcut skips');
        if (dTo !== D[e.from] + val(a)) err('secret edge ' + e.from + ' > ' + e.to + ' changes the depth');
      }
      if (e.form === 'connection' && (sx.nodes[e.to] || b.row !== a.row + 1)) err('a connection links to the next row of the map');
      if (e.form === 'detour') { const n = sx.nodes[e.to]; if (!n || JSON.stringify(n.next) !== JSON.stringify(a.next)) err('a detour returns to its host\u2019s own choices'); }
      if (e.form === 'node') { const n = sx.nodes[e.to]; if (!n || fr.indexOf(a.row + 1) >= 0 || n.next.some(t => D[t] !== D[e.from] + val(a))) err('a hidden node keeps its host\u2019s depth'); }
    }
    const zones = zonesOf(map);
    for (const rp of sx.replace) {
      const t = N[rp.node];
      if (!t || t.kind !== 'stretch') { err('a replacement must change an Assignment'); continue; }
      if (rp.zone === t.zone) err('a replacement changes nothing');
      if (rp.from !== t.zone) err('a replacement does not match its Assignment');
      if (typeof rp.zone !== 'string' || !rp.zone) err('a replacement needs a zone');
      for (const pid in N) if (N[pid].next.indexOf(rp.node) >= 0) for (const c of N[pid].next) if (c !== rp.node && N[c].zone === rp.zone) err('a replacement repeats a sibling zone');
      if (zones.size && !zones.has(rp.zone) && !(sx.zones && sx.zones.indexOf(rp.zone) >= 0)) { /* a zone the map does not use yet is fine */ }
    }
    for (const sid in sx.puzzles) { const q = sx.puzzles[sid]; if (!BY[sid] || !at(q.host)) err('puzzle ' + sid + ' has no host'); }
    if (errors.length) return { ok: false, errors, paths: null };
    const paths = pathCounts(map, sx, Object.keys(sx.puzzles));
    if (!paths.fightsOk) err('a secret path skips a required fight');
    if (!paths.countsOk) err('a secret path meets the wrong number of Assignments');
    if (paths.ordinary !== paths.base) err('secrets changed the ordinary paths');
    return { ok: !errors.length, errors, paths };
  }

  /* ----- path counts over the map plus the open secrets (exhaustive, dynamic programming) -----
     ordinary: paths that use no secret; secret: paths that use at least one; every path must cross each fight row once and meet the
     bracket's Assignments less the ones it skipped. base: the ordinary count with no overlay at all */
  function pathCounts(map, sx, open) {
    const N = map.nodes, O = new Set(open || []), B = map.bracket;
    const ext = {};   // id -> [{ to, secret, skip }]
    const ids = Object.keys(N).concat(sx ? Object.keys(sx.nodes).filter(id => O.has(sx.nodes[id].sid)) : []);
    for (const id of ids) ext[id] = nodeOf(map, id).next.map(t => ({ to: t, secret: false, skip: 0 }));
    if (sx) for (const e of sx.edges) if (O.has(e.sid) && ext[e.from] && ext[e.to] !== undefined) ext[e.from].push({ to: e.to, secret: true, skip: e.skip.length });
    const order = ids.slice().sort((a, b) => nodeOf(map, a).row - nodeOf(map, b).row);
    // state per node: map "s|f|k|used" -> BigInt count (s stretches met, f fights met, k Assignments skipped, used a secret edge)
    const st = {}; for (const id of ids) st[id] = new Map();
    st[map.start].set('0|0|0|0', 1n);
    for (const id of order) {
      const here = st[id], n = nodeOf(map, id);
      for (const [key, c] of here) {
        for (const e of ext[id]) {
          const t = nodeOf(map, e.to), [s, f, k, u] = key.split('|').map(Number);
          const k2 = k + e.skip, s2 = s + (t.kind === 'stretch' ? 1 : 0), f2 = f + (FIGHT[t.kind] ? 1 : 0), u2 = u || (e.secret ? 1 : 0);
          const kk = s2 + '|' + f2 + '|' + k2 + '|' + u2, m = st[e.to];
          m.set(kk, (m.get(kk) || 0n) + c);
        }
      }
      if (n.kind === 'chairman') continue;
    }
    let ordinary = 0n, secret = 0n, fightsOk = true, countsOk = true, maxSkip = 0;
    for (const [key, c] of st[map.end]) {
      const [s, f, k, u] = key.split('|').map(Number);
      if (u) secret += c; else ordinary += c;
      if (f !== B.fights) fightsOk = false;
      if (s + k !== B.stretches) countsOk = false;
      if (!u && k) countsOk = false;
      maxSkip = Math.max(maxSkip, k);
    }
    const base = (() => { const c = {}; c[map.start] = 1n; for (const row of map.rows) for (const id of row) for (const t of N[id].next) c[t] = (c[t] || 0n) + (c[id] || 0n); return c[map.end] || 0n; })();
    // also: every fight row is crossed by every path (no secret edge may jump one): fights met equals the bracket's on every path
    return { ordinary: Number(ordinary), secret: Number(secret), total: Number(ordinary + secret), base: Number(base), fightsOk, countsOk, maxSkip };
  }

  /* ----- a run's secrets: run.sx = { open, skipped, repl, solved } (CampaignMap reads open and skipped) ----- */
  function runBlank(open) { return { open: (open || []).slice(), skipped: [], repl: {}, solved: {} }; }
  function gateOk(sid, bracket) { const S = BY[sid]; return !!S && (!S.gate || ((bracket && bracket.wins) | 0) >= S.gate.wins); }
  function gateText(sid) { const S = BY[sid]; return S && S.gate ? 'needs ' + S.gate.wins + ' confirmed ' + (S.gate.wins === 1 ? 'victory' : 'victories') : ''; }
  // reveal a secret for this run (its puzzle was solved here, or the profile already knows it): refused when it has no place on this
  // map or its gate is closed. Returns { run, ok, why }
  function reveal(map, run, sid, how) {
    const sx = map.sx;
    if (!sx || !sx.puzzles[sid]) return { run, ok: false, why: 'not on this map' };
    if (!gateOk(sid, run.bracket)) return { run, ok: false, why: 'gate' };
    const s = clone(run); s.sx = s.sx || runBlank();
    if (s.sx.open.indexOf(sid) >= 0) return { run, ok: false, why: 'already open' };
    s.sx.open.push(sid); s.sx.solved[sid] = how || 'solved';
    for (const rp of sx.replace) if (rp.sid === sid && s.done.indexOf(rp.node) < 0 && s.cur !== rp.node) s.sx.repl[rp.node] = rp.zone;
    s.rev++;
    return { run: s, ok: true, why: '' };
  }
  function isOpen(run, sid) { return !!(run && run.sx && run.sx.open.indexOf(sid) >= 0); }
  function zoneAt(map, run, id) { const n = nodeOf(map, id); if (!n) return null; return run && run.sx && run.sx.repl[id] ? run.sx.repl[id] : n.zone || null; }
  // the secret exits from a node for this run (revealed only): [{ to, sid, form, skip }]
  function exitsFrom(map, run, id) { const sx = map.sx; if (!sx) return []; return sx.edges.filter(e => e.from === id && isOpen(run, e.sid)).map(e => ({ to: e.to, sid: e.sid, form: e.form, skip: e.skip.slice() })); }
  // cleared and skipped Assignments on this run, counted apart
  function tally(map, run) {
    const N = map.nodes, out = { cleared: 0, skipped: (run.sx ? run.sx.skipped.length : 0), detours: 0 };
    for (const id of run.done) { const n = nodeOf(map, id); if (n && n.kind === 'stretch') out.cleared++; if (n && n.kind === 'detour') out.detours++; }
    return out;
  }

  /* ----- milestones: cleared versus skipped, reusable for later Endless milestones (Phase 7) -----
     ev = { kind ('assignment' or any milestone name), id (unique per run), skipped, payout, credit, wager }.
     A skipped milestone grants no payout, no progression credit and completes no Wager. Each id counts once. */
  /* Audit 2 follow-up (lifecycle sweep): a key that leaves a bounded list (the tally's 128 ids, a puzzle's 32 solving runs) keeps a
     9-character fingerprint (recovery Y6: every one, see hJoin), so a milestone or a solve delivered again after it left counts once.
     The same two-lane hash as the run-end and Personnel fingerprints; an older profile's lists are sealed before they are cut */
  const H_LEN = 9;
  function keyH(id) {
    let a = 0x811c9dc5, b = 0x01000193 ^ 0x5bd1e995; const t = String(id);
    for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ c, 0x5bd1e995); b ^= b >>> 15; }
    return ((a >>> 0) * 1024 + ((b >>> 0) & 1023)).toString(36).padStart(H_LEN, '0');
  }
  function hList(t) { if (typeof t !== 'string' || !/^[0-9a-z]*$/.test(t)) return []; const out = []; for (let i = 0; i + H_LEN <= t.length; i += H_LEN) out.push(t.slice(i, i + H_LEN)); return out; }
  /* Audit 2 recovery Y6: no cap. A capped list let the oldest key count again once it was pushed out (10,001 keys: the first replayed counted
     again). The game instead records a finished run once and drops that run's own keys (forget), so a history grows with what is still
     open and with competitive matches, never with every room of every run. Parsed copies of the newest lists are kept (hSet), so a long
     history is read once, not on every check */
  const HC = new Map();
  function hSet(t) { const k = typeof t === 'string' ? t : ''; let s = HC.get(k); if (!s) { s = new Set(hList(k)); HC.set(k, s); if (HC.size > 6) HC.delete(HC.keys().next().value); } return s; }
  function hJoin(a, b) {
    const A = typeof a === 'string' ? a : '', B = hList(b);
    if (A.length % H_LEN === 0 && B.length <= 64 && /^[0-9a-z]*$/.test(A)) { const s = hSet(A), add = new Set(); let out = A; for (const x of B) if (!s.has(x) && !add.has(x)) { add.add(x); out += x; } return out; }
    const seen = new Set(), out = []; for (const x of hList(A).concat(B)) if (!seen.has(x)) { seen.add(x); out.push(x); } return out.join('');
  }
  function hDrop(h, keys) { const gone = new Set(keys.map(keyH)); return gone.size ? hList(h).filter(x => !gone.has(x)).join('') : hJoin(h, ''); }
  function hSeal(h, ids) { const known = new Set(hList(h)); let add = ''; for (const k of ids) { const x = keyH(k); if (!known.has(x)) { known.add(x); add += x; } } return add ? hJoin(add, h) : hJoin(h, ''); }
  function hHas(h, key) { return hSet(h).has(keyH(key)); }
  // Audit 2 recovery Y6: a finished run's own milestone keys leave the tally (the game records the run as finished once and never settles
  // anything of it again). The counts stay; a puzzle's solving runs (proficiency) stay as they are
  function forget(prof, runId) {
    const P = clean(prof), run = String(runId || ''); if (!run) return P;
    const L = P.tally, mine = k => typeof k === 'string' && k.split(':').indexOf(run) >= 0, gone = L.ids.filter(mine);
    if (gone.length) { L.ids = L.ids.filter(k => !mine(k)); L.h = hDrop(L.h, gone); }
    return P;
  }
  function milestone(ledger, ev) {
    const L = ledger && typeof ledger === 'object' ? clone(ledger) : {};
    L.cleared = L.cleared || {}; L.skipped = L.skipped || {}; L.ids = Array.isArray(L.ids) ? L.ids : []; L.h = typeof L.h === 'string' ? L.h : '';
    const e = ev || {}, kind = String(e.kind || 'assignment'), id = String(e.id || '');
    const none = { payout: 0, credit: 0, wager: false };
    if (!id || L.ids.indexOf(kind + ':' + id) >= 0 || hHas(L.h, kind + ':' + id)) return { ledger: L, counted: false, grant: none };
    L.ids.push(kind + ':' + id); L.h = hJoin(L.h, keyH(kind + ':' + id)); if (L.ids.length > 128) L.ids.splice(0, L.ids.length - 128);
    const bag = e.skipped ? L.skipped : L.cleared; bag[kind] = (bag[kind] | 0) + 1;
    return { ledger: L, counted: true, grant: e.skipped ? none : { payout: +e.payout || 0, credit: +e.credit || 0, wager: !!e.wager } };
  }

  /* ----- the profile: what a player has found, kept between runs (META.disc in the game) ----- */
  function blank() {
    return { v: VERSION, found: {}, runs: {}, mast: {}, memo: [], env: {}, rescued: [], cross: { pick: 'mundane' }, tally: { cleared: {}, skipped: {}, ids: [], h: '' }, runH: '' };
  }
  function clean(d) {
    const P = blank(); if (!d || typeof d !== 'object') return P;
    const n = v => (typeof v === 'number' && isFinite(v) ? Math.max(0, Math.floor(v)) : 0);
    if (d.found && typeof d.found === 'object') for (const k in d.found) if (BY[k]) { const f = d.found[k] || {}; P.found[k] = { at: n(f.at), n: n(f.n) }; }
    { const more = [];
      if (d.runs && typeof d.runs === 'object') for (const k in d.runs) if (PUZZLES[k] && Array.isArray(d.runs[k])) { const all = d.runs[k].filter(x => typeof x === 'string' && x.length < 48); for (const r of all) more.push(k + ':' + r); P.runs[k] = all.slice(-CAP.runs); }
      P.runH = hSeal(d.runH, more); }   // follow-up: sealed, then cut
    if (d.mast && typeof d.mast === 'object') for (const k in d.mast) if (PUZZLES[k]) { const m = d.mast[k] || {}; P.mast[k] = { n: n(m.n), best: typeof m.best === 'number' && isFinite(m.best) ? m.best : 0 }; }
    if (Array.isArray(d.memo)) P.memo = d.memo.filter(k => Number.isInteger(k) && k >= 0 && k < PUZZLES.dials.code.length).filter((k, i, a) => a.indexOf(k) === i);
    if (d.env && typeof d.env === 'object') for (const k in d.env) if (ENV[k]) P.env[k] = Math.min(99, n(d.env[k]));
    if (Array.isArray(d.rescued)) P.rescued = d.rescued.filter(x => x && typeof x === 'object' && typeof x.z === 'string' && x.z.length < 16).map(x => ({ z: x.z, vi: n(x.vi) % 8, sp: x.sp === 'yokai' ? 'yokai' : 'employee', job: typeof x.job === 'string' && x.job.length < 24 ? x.job : null, run: typeof x.run === 'string' ? x.run.slice(0, 48) : '' })).slice(-CAP.rescued);
    if (d.cross && typeof d.cross === 'object' && CROSS.some(c => c.id === d.cross.pick)) P.cross.pick = d.cross.pick;
    if (d.tally && typeof d.tally === 'object') { const all = Array.isArray(d.tally.ids) ? d.tally.ids.filter(x => typeof x === 'string') : []; P.tally = { cleared: Object.assign({}, d.tally.cleared || {}), skipped: Object.assign({}, d.tally.skipped || {}), ids: all.slice(-128), h: hSeal(d.tally.h, all) }; }
    return P;
  }
  // a puzzle solved in a run: Discovery the first time (kept, win or lose), Proficiency once solved on PUZZLES[x].proficiency separate runs
  function discover(prof, sid, runId) {
    const P = clean(prof), S = BY[sid]; check(S, 'unknown secret ' + sid);
    const first = !P.found[sid];
    const f = P.found[sid] || (P.found[sid] = { at: 0, n: 0 });
    const runs = P.runs[S.puzzle] || (P.runs[S.puzzle] = []);
    let newRun = false;
    if (typeof runId === 'string' && runId && runs.indexOf(runId) < 0 && !hHas(P.runH, S.puzzle + ':' + runId)) { runs.push(runId); P.runH = hJoin(P.runH, keyH(S.puzzle + ':' + runId)); if (runs.length > CAP.runs) runs.splice(0, runs.length - CAP.runs); newRun = true; f.n++; }
    if (first) f.at = Object.keys(P.found).length;
    const need = PUZZLES[S.puzzle].proficiency || 0;
    const proficient = !!need && runs.length >= need, nowProficient = proficient && newRun && runs.length === need;
    return { profile: P, first, newRun, proficient, nowProficient };
  }
  // execution Mastery: the solve met the puzzle's execution bar (the lift: all three buttons within PUZZLES.lift.mastery seconds)
  function master(prof, puzzle, secs) {
    const P = clean(prof), Z = PUZZLES[puzzle]; check(Z, 'unknown puzzle ' + puzzle);
    if (!Z.mastery || !(typeof secs === 'number' && secs >= 0 && secs <= Z.mastery)) return { profile: P, ok: false, first: false };
    const m = P.mast[puzzle] || (P.mast[puzzle] = { n: 0, best: 0 }), first = !m.n;
    m.n++; m.best = m.best ? Math.min(m.best, secs) : secs;
    return { profile: P, ok: true, first };
  }
  // the stages in order: Discovery, Proficiency (solved on enough separate runs), Mastery (an execution solve, counted once proficient)
  function proficient(prof, sid) {
    const P = prof || blank(), S = BY[sid]; if (!S || !P.found || !P.found[sid]) return false;
    const need = PUZZLES[S.puzzle].proficiency || 0;
    return !!need && !!P.runs && (P.runs[S.puzzle] || []).length >= need;
  }
  function stage(prof, sid) {
    const P = prof || blank(), S = BY[sid]; if (!S || !P.found || !P.found[sid]) return 'unknown';
    if (!proficient(P, sid)) return 'discovery';
    return P.mast && P.mast[S.puzzle] && P.mast[S.puzzle].n ? 'mastery' : 'proficiency';
  }
  function known(prof) { return Object.keys((prof && prof.found) || {}).filter(k => BY[k]); }
  // at run start: the secrets a profile opens on arrival. Only a learned procedure (Proficiency) does, and never past a closed gate
  function preopen(prof, sx, bracket) {
    if (!sx) return [];
    return Object.keys(sx.puzzles).filter(sid => proficient(prof, sid) && gateOk(sid, bracket));
  }
  // memo fragments: one per run, the first missing dial; returns { profile, k } (k = -1 when every dial is known)
  function memoNext(prof) { const P = prof || blank(), c = PUZZLES.dials.code; for (let k = 0; k < c.length; k++) if ((P.memo || []).indexOf(k) < 0) return k; return -1; }
  function addMemo(prof, k) { const P = clean(prof); if (Number.isInteger(k) && k >= 0 && k < PUZZLES.dials.code.length && P.memo.indexOf(k) < 0) P.memo.push(k); return P; }
  function memoText(k) { const c = PUZZLES.dials.code; return k >= 0 && k < c.length ? 'Dial ' + (k + 1) + ' shows ' + SYMBOLS[c[k]] : ''; }
  function dialsOk(set) { const c = PUZZLES.dials.code; return Array.isArray(set) && set.length === c.length && set.every((v, i) => v === c[i]); }
  // a repair or other change to the building, counted per kind
  function envDone(prof, key) { const P = clean(prof); if (ENV[key]) P.env[key] = Math.min(99, (P.env[key] | 0) + 1); return P; }
  // a rescued employee: zone, model variant, species and job are independent fields (BBI-Planning-3-Handoff.md 10)
  function rescue(prof, who) {
    const P = clean(prof), w = who || {};
    if (typeof w.z !== 'string' || !w.z) return P;
    if (w.run && P.rescued.some(x => x.run === w.run && x.z === w.z && x.vi === ((w.vi | 0) % 8))) return P;
    P.rescued.push({ z: w.z, vi: (w.vi | 0) % 8, sp: w.sp === 'yokai' ? 'yokai' : 'employee', job: w.job || null, run: String(w.run || '').slice(0, 48) });
    if (P.rescued.length > CAP.rescued) P.rescued.splice(0, P.rescued.length - CAP.rescued);
    return P;
  }

  /* ----- the Crossroads: a plain gateway, and the special versions a run can come back to (V, Dec 23: "you also don't pick them, they're
     supposed to randomly appear as you return to the crossroads periodically between map nodes", "locked to progression, exploration &
     discovery"). Records opens by discovery, Maintenance by exploration, HR by progression (a rescue, its first key, still opens it).
     Travel and exits are the same in all of them. prog: { dir } = Directors this profile has beaten ----- */
  function variants(prof, prog) {
    const P = prof || blank(), envN = Object.values(P.env || {}).reduce((a, b) => a + b, 0);
    const ok = { mundane: true, records: known(P).length > 0 || (P.memo || []).length > 0, maintenance: envN > 0, hr: (P.rescued || []).length > 0 || ((prog && prog.dir) | 0) > 0 };
    return CROSS.map(c => ({ id: c.id, name: c.name, unlocked: !!ok[c.id], unlock: c.unlock }));
  }
  function crossOpen(prof, prog) { return variants(prof, prog).filter(v => v.unlocked).map(v => v.id); }
  // which version a return shows: drawn from the open ones by the seed alone. A special one is twice as likely as the plain one, and the
  // one shown last time half as likely as it would be
  function crossRoll(ids, seed, last) {
    const L = CROSS.map(c => c.id).filter(id => id === 'mundane' || (ids || []).indexOf(id) >= 0), w = L.map(id => (id === 'mundane' ? 2 : 4) / (id === last ? 2 : 1));
    let x = (hash('cross:' + seed) % 10007) / 10007 * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < L.length; i++) { x -= w[i]; if (x < 0) return L[i]; }
    return L[L.length - 1];
  }
  // what a version shows, growing with the profile (visible evolution across runs)
  function crossLook(prof, kind) {
    const P = prof || blank(), id = CROSS.some(c => c.id === kind) ? kind : 'mundane', envN = Object.values(P.env || {}).reduce((a, b) => a + b, 0);
    const look = { id, name: CROSS.find(c => c.id === id).name, level: 0, lines: [] };
    if (id === 'records') {
      const memo = PUZZLES.dials.code.map((_, k) => ((P.memo || []).indexOf(k) >= 0 ? SYMBOLS[PUZZLES.dials.code[k]] : '?'));
      look.level = known(P).length + (P.memo || []).length;
      look.cabinets = Math.min(6, 1 + look.level);
      look.lines.push('Memos: ' + memo.join(' '));
      look.lines.push(known(P).length + ' of ' + SECRETS.length + ' secrets on file');
    } else if (id === 'maintenance') {
      look.level = envN;
      look.lamps = Math.min(8, envN);
      look.lift = !!(P.env && P.env.lift);
      look.fast = !!(P.mast && P.mast.lift && P.mast.lift.n);
      look.lines.push(envN + ' repair' + (envN === 1 ? '' : 's') + ' logged');
    } else if (id === 'hr') {
      look.level = (P.rescued || []).length;
      look.staff = (P.rescued || []).slice(-8);
      look.lines.push(look.level + ' rescued employee' + (look.level === 1 ? '' : 's'));
    }
    return look;
  }

  /* two copies of one profile (this device and the account, or a save from another build): what was found only grows, so the join keeps
     the most of both, in either order. Counts take the larger side (never the sum), run lists, memo dials, rescues and counted milestones
     join, a Mastery keeps the best time. The one free choice, the Crossroads look, follows `prefer` ('a' or 'b': the newer save).
     Audit 2 P0, profile erasure */
  function merge(a, b, prefer) {
    const P = clean(prefer === 'b' ? b : a), Q = clean(prefer === 'b' ? a : b), o = clone(P);
    const join = (x, y, cap) => { const out = x.slice(); for (const v of y) if (out.indexOf(v) < 0) out.push(v); return cap ? out.slice(-cap) : out; };
    for (const k in Q.found) {
      const x = o.found[k], y = Q.found[k];
      o.found[k] = x ? { at: x.at && y.at ? Math.min(x.at, y.at) : x.at || y.at, n: Math.max(x.n, y.n) } : clone(y);
    }
    for (const k in Q.runs) o.runs[k] = join(o.runs[k] || [], Q.runs[k], CAP.runs);
    for (const k in Q.mast) {
      const x = o.mast[k], y = Q.mast[k];
      o.mast[k] = x ? { n: Math.max(x.n, y.n), best: x.best && y.best ? Math.min(x.best, y.best) : x.best || y.best } : clone(y);
    }
    o.memo = join(o.memo, Q.memo);
    for (const k in Q.env) o.env[k] = Math.max(o.env[k] | 0, Q.env[k] | 0);
    const rk = x => x.z + '|' + x.run + '|' + x.vi;
    o.rescued = Q.rescued.filter(x => !o.rescued.some(y => rk(y) === rk(x))).concat(o.rescued).slice(-CAP.rescued);
    for (const bag of ['cleared', 'skipped']) for (const k in Q.tally[bag]) o.tally[bag][k] = Math.max(o.tally[bag][k] | 0, Q.tally[bag][k] | 0);
    o.tally.ids = join(o.tally.ids, Q.tally.ids, 128); o.tally.h = hJoin(hSeal(o.tally.h, o.tally.ids), Q.tally.h);   // follow-up: both copies' fingerprints
    o.runH = hJoin(o.runH, Q.runH);
    return clean(o);
  }

  return { forget, VERSION, TIERS, FORMS, PUZZLES, SYMBOLS, SECRETS, CROSS, ENV,
    nodeOf, depths, plan, validate, pathCounts, secretOf, hostOf, sigOf,
    runBlank, gateOk, gateText, reveal, isOpen, zoneAt, exitsFrom, tally, milestone,
    blank, clean, discover, master, proficient, stage, known, preopen, memoNext, addMemo, memoText, dialsOk, envDone, rescue,
    variants, crossOpen, crossRoll, crossLook, merge, hash };
})();
if (typeof module !== 'undefined') module.exports = CampaignSecrets;
