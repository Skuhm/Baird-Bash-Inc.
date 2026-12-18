'use strict';
// Branching campaign map from BBI-World-Map-Plan.md. Pure data and rules: no DOM, no game globals.
// A map is a stack of rows. Row 0 is the start. Every fight (mini, main, Chairman) is a row of one node
// that every path passes through. The row after the start and after every nonfinal fight has exactly three
// nodes, all linked from that fight. Other ordinary rows have two to five lanes. Stretch counts are kept per
// gap between fights, so every path has the same number of stretches, minis, mains and one Chairman.
const CampaignMap = (() => {
  const VERSION = 1;
  // Confirmed campaign victories at run start. The table is data: going past eight stretches needs new counts.
  const BRACKETS = Object.freeze([
    { wins: 0, stretches: 3, minis: 2, mains: 2 },
    { wins: 2, stretches: 4, minis: 3, mains: 2 },
    { wins: 4, stretches: 5, minis: 3, mains: 3 },
    { wins: 6, stretches: 6, minis: 4, mains: 3 },
    { wins: 8, stretches: 7, minis: 4, mains: 4 },
    { wins: 10, stretches: 8, minis: 5, mains: 4 },
  ].map(b => Object.freeze(b)));
  const FORK = 3, LANES = Object.freeze({ min: 2, max: 5 }), ROOMS = Object.freeze({ min: 3, max: 5 });
  const FIGHT = { mini: 1, main: 1, chairman: 1 };
  const KINDS = ['start', 'stretch', 'merchant', 'mini', 'main', 'chairman'];
  const ZONES = ['crawl', 'swarm', 'crucible', 'trials', 'bullet', 'drum', 'plunge', 'vault'];
  // The live game's catalog: eight zones, each with one mini and one main boss, keyed by zone id.
  const GAME_CATALOG = Object.freeze({ zones: ZONES, minis: ZONES, mains: ZONES, chairman: 'final' });

  function fail(msg) { throw new Error('CampaignMap: ' + msg); }
  function check(ok, msg) { if (!ok) fail(msg); }
  function u32(n) { return (Number(n) >>> 0); }
  function hash(str) { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; }
  function rng(seed) {   // mulberry32
    let a = u32(seed) || 0x9e3779b9;
    return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function pickN(r, n) { return Math.floor(r() * n); }
  function shuffled(r, list) { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = pickN(r, i + 1); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  /* ----- brackets ----- */
  function confirmedWins(w) { const n = Math.floor(Number(w)); return Number.isFinite(n) && n > 0 ? n : 0; }
  function bracketFor(wins, table) {
    const T = table || BRACKETS, w = confirmedWins(wins);
    let i = 0; for (let k = 0; k < T.length; k++) if (w >= T[k].wins) i = k;
    const b = T[i];
    return Object.freeze({ index: i, wins: w, from: b.wins, to: i + 1 < T.length ? T[i + 1].wins - 1 : null,
      stretches: b.stretches, minis: b.minis, mains: b.mains, chairman: 1, fights: b.minis + b.mains + 1 });
  }

  /* ----- schedule: fight order and stretches per gap ----- */
  // Minis spread before each main boss, extras first: 3:2 -> mini mini main mini main, then the Chairman.
  function fightOrder(minis, mains) {
    const out = []; let left = minis;
    for (let j = 0; j < mains; j++) { const n = Math.ceil(left / (mains - j)); for (let k = 0; k < n; k++) out.push('mini'); left -= n; out.push('main'); }
    for (; left > 0; left--) out.push('mini');
    out.push('chairman');
    return out;
  }
  // Gap g sits before fight g (gap 0 follows the start). The run opens with a stretch, the rest spread one per gap,
  // so the two gaps left over are forks between fights with no stretch. Which two is seeded (spacing stays open).
  function stretchGaps(stretches, gaps, r) {
    const k = new Array(gaps).fill(0); let s = stretches;
    if (s > 0 && gaps > 0) { k[0] = 1; s--; }
    const rest = []; for (let g = 1; g < gaps; g++) rest.push(g);
    if (!rest.length) { k[0] += s; return k; }
    const base = Math.floor(s / rest.length), extra = s % rest.length;
    rest.forEach(g => { k[g] += base; });
    shuffled(r, rest).slice(0, extra).forEach(g => { k[g]++; });
    return k;
  }

  /* ----- generation ----- */
  function catalogOf(c) {
    const C = c || GAME_CATALOG;
    check(Array.isArray(C.zones) && C.zones.length >= LANES.max, 'catalog needs at least ' + LANES.max + ' zones');
    check(Array.isArray(C.minis) && Array.isArray(C.mains) && C.chairman, 'catalog needs minis, mains and a Chairman');
    check(new Set(C.zones).size === C.zones.length && new Set(C.minis).size === C.minis.length && new Set(C.mains).size === C.mains.length, 'catalog ids repeat');
    return C;
  }
  // opts: seed, wins (confirmed victories at run start), catalog, and for tests only: order, gaps (stretches per gap),
  // merchantRows (extra non-stretch rows per gap), filler (kind used for non-stretch ordinary stops), table.
  // Some path always crosses distinct zones when the catalog has enough of them; a layout that offers none is redrawn.
  function generate(opts) {
    let map = null;
    for (let a = 0; a < 24; a++) {
      map = build(opts || {}, a);
      if (map.stretchesFit === false || distinctPath(map)) break;
    }
    delete map.stretchesFit;
    return map;
  }
  function build(o, attempt) {
    const seed = u32(o.seed), C = catalogOf(o.catalog), B = bracketFor(o.wins, o.table);
    const r = rng(seed ^ 0xC0FFEE ^ Math.imul(B.index + 1, 0x9E3779B1) ^ Math.imul(attempt, 0x85EBCA6B));
    const order = o.order ? o.order.slice() : fightOrder(B.minis, B.mains);
    check(order[order.length - 1] === 'chairman' && order.filter(f => f === 'chairman').length === 1, 'the Chairman must end the order');
    check(order.filter(f => f === 'mini').length === B.minis && order.filter(f => f === 'main').length === B.mains, 'fight order does not match the bracket');
    const gaps = order.length;
    const k = o.gaps ? o.gaps.slice() : stretchGaps(B.stretches, gaps, r);
    check(k.length === gaps && k.reduce((a, b) => a + b, 0) === B.stretches, 'stretches per gap do not match the bracket');
    const extraRows = o.merchantRows ? o.merchantRows.slice() : k.map(n => (n === 0 ? 1 : r() < 0.5 ? 1 : 0));
    check(extraRows.length === gaps && extraRows.every((m, g) => m >= 0 && k[g] + m >= 1), 'every gap needs at least one row');
    const filler = o.filler || 'merchant';
    const minis = shuffled(r, C.minis), mains = shuffled(r, C.mains);
    check(minis.length >= B.minis && mains.length >= B.mains, 'catalog has too few bosses for this bracket');
    let mi = 0, ma = 0;

    const nodes = {}, rows = [], fights = [];
    const rep = {};   // rep[id][zone]: the most times any path to this node has met the zone
    const use = {};   // how often each zone already appears on the map
    const add = (row, kind, extra) => {
      const id = 'n' + row + '.' + rows[row].length;
      const n = Object.assign({ id, row, lane: rows[row].length, kind, next: [] }, extra || {});
      nodes[id] = n; rows[row].push(id); return n;
    };
    const link = (a, b) => { if (a.next.indexOf(b.id) < 0) a.next.push(b.id); };
    const repOf = parents => { const m = {}; for (const p of parents) for (const z in rep[p.id]) m[z] = Math.max(m[z] || 0, rep[p.id][z]); return m; };

    rows.push([]); const start = add(0, 'start'); rep[start.id] = {};
    let prev = [start];
    for (let g = 0; g < gaps; g++) {
      const ks = k[g], total = ks + extraRows[g];
      let cs = new Map([[prev[0].id, 0]]);   // stretches met so far inside this gap, the same on every path to a node
      for (let j = 1; j <= total; j++) {
        const row = rows.length; rows.push([]);
        const allowed = c => { const out = []; if (c + 1 <= ks) out.push('stretch'); if (j - 1 - c + 1 <= total - ks) out.push(filler); return out; };
        const made = [], parentsOf = new Map();
        const plan = j === 1 ? forkPlan(r, allowed(0)) : rowPlan(r, prev, cs, allowed);
        for (const slot of plan) {
          const n = add(row, slot.kind); made.push(n);
          parentsOf.set(n.id, (slot.from || [prev[0].id]).map(id => nodes[id]));
          (slot.from || [prev[0].id]).forEach(id => link(nodes[id], n));
          cs.set(n.id, slot.c);
        }
        // zones: distinct within the row, each picked to keep the worst path's repeats lowest
        const used = new Set();
        for (const n of made) {
          const ps = parentsOf.get(n.id), base = repOf(ps);
          if (n.kind === 'stretch') {
            const cand = shuffled(r, C.zones).filter(z => !used.has(z));
            check(cand.length, 'not enough zones for a row');
            cand.sort((a, b) => (use[a] || 0) - (use[b] || 0) || (base[a] || 0) - (base[b] || 0));
            const z = cand[0]; used.add(z); use[z] = (use[z] || 0) + 1;
            n.zone = z; n.len = ROOMS.min + pickN(r, ROOMS.max - ROOMS.min + 1); n.seed = hash(seed + ':' + n.id);
            base[z] = (base[z] || 0) + 1;
          } else n.seed = hash(seed + ':' + n.id);   // a merchant's stock, or a test fixture's
          rep[n.id] = base;
        }
        prev = made;
      }
      const row = rows.length; rows.push([]);
      const f = order[g];
      const fight = add(row, f, f === 'mini' ? { boss: minis[mi++] } : f === 'main' ? { boss: mains[ma++] } : { boss: C.chairman });
      prev.forEach(p => link(p, fight));
      rep[fight.id] = repOf(prev);
      fights.push(fight.id);
      prev = [fight];
    }
    const map = { v: VERSION, id: 'm' + VERSION + '.' + B.index + '.' + seed.toString(36), seed, bracket: Object.assign({}, B),
      rows, nodes, start: start.id, end: fights[fights.length - 1], fights };
    map.sig = signature(map);
    map.stretchesFit = C.zones.length >= B.stretches;
    return map;
  }
  // three children of a start or fight node, each a stretch or a non-stretch stop
  function forkPlan(r, kinds) {
    return [0, 1, 2].map(() => { const kind = kinds[pickN(r, kinds.length)]; return { kind, from: null, c: kind === 'stretch' ? 1 : 0 }; });
  }
  // later rows: each parent gets one or two children, neighbours may share one, nothing crosses, two to five lanes
  function rowPlan(r, prev, cs, allowed) {
    for (let t = 0; t < 60; t++) {
      const loose = t < 50;
      const plan = [];
      for (const p of prev) {
        const c = cs.get(p.id), kinds = allowed(c), want = loose && r() < 0.35 ? 2 : 1;
        for (let s = 0; s < want; s++) {
          const kind = want === 2 && kinds.length === 2 ? kinds[s] : kinds[pickN(r, kinds.length)];
          const cc = c + (kind === 'stretch' ? 1 : 0), last = plan[plan.length - 1];
          if (s === 0 && last && loose && last.kind === kind && last.c === cc && last.from[last.from.length - 1] !== p.id && r() < 0.5) { last.from.push(p.id); continue; }
          plan.push({ kind, c: cc, from: [p.id] });
        }
      }
      if (plan.length >= LANES.min && plan.length <= LANES.max) return plan;
    }
    fail('could not lay out a row');
  }
  /* a fingerprint of the map's shape and contents, so a resumed run can tell its map was not changed */
  function signature(map) {
    const parts = [map.v, map.seed, map.bracket.index];
    for (const row of map.rows) for (const id of row) { const n = map.nodes[id]; parts.push(id, n.kind, n.zone || '', n.len || '', n.boss || '', n.seed || '', n.next.join(',')); }
    return hash(parts.join('|')).toString(36);
  }

  /* ----- validation: every rule in the plan, checked on the finished map ----- */
  function validate(map, opts) {
    const o = opts || {}, errors = [], err = m => { errors.push(m); };
    const okKinds = new Set(KINDS.concat(o.allowKinds || []));
    const N = map && map.nodes, R = map && map.rows;
    if (!N || !Array.isArray(R) || !R.length) return { ok: false, errors: ['no map'] };
    const B = map.bracket;
    const isFight = id => !!FIGHT[N[id].kind];
    const all = Object.keys(N);
    let listed = 0;
    R.forEach((row, i) => row.forEach((id, lane) => { listed++; const n = N[id]; if (!n) err('missing node ' + id); else if (n.row !== i || n.lane !== lane) err('node ' + id + ' is out of place'); }));
    if (errors.length) return { ok: false, errors };
    if (listed !== all.length) err('nodes outside the rows');
    for (const id of all) {
      const n = N[id];
      if (!okKinds.has(n.kind)) err('unknown stop ' + n.kind + ' at ' + id);
      if (new Set(n.next).size !== n.next.length) err('repeated link at ' + id);
      for (const t of n.next) { if (!N[t]) err('link to nothing at ' + id); else if (N[t].row !== n.row + 1) err('link skips a row at ' + id); }
      if (n.kind === 'stretch') {
        if (!(n.len >= ROOMS.min && n.len <= ROOMS.max)) err('stretch ' + id + ' has ' + n.len + ' rooms');
        if (!n.zone) err('stretch ' + id + ' has no zone');
      }
      if (n.kind !== 'chairman' && !n.next.length) err('dead end at ' + id);
    }
    if (R[0].length !== 1 || N[R[0][0]].kind !== 'start' || map.start !== R[0][0]) err('the map must open with one start');
    if (all.filter(id => N[id].kind === 'start').length !== 1) err('more than one start');
    const chair = all.filter(id => N[id].kind === 'chairman');
    if (chair.length !== 1) err('the map needs exactly one Chairman');
    else {
      const c = N[chair[0]];
      if (c.row !== R.length - 1 || R[c.row].length !== 1) err('the Chairman must be the last row, alone');
      if (c.next.length) err('the Chairman must end the run');
      if (map.end !== c.id) err('map end is not the Chairman');
    }
    R.forEach((row, i) => {
      const fights = row.filter(isFight);
      if (fights.length && row.length !== 1) err('row ' + i + ' mixes a fight with other stops');
      if (!fights.length && i > 0 && (row.length < LANES.min || row.length > LANES.max)) err('row ' + i + ' has ' + row.length + ' lanes');
    });
    // forks: the start and every nonfinal fight lead to exactly three distinct stops, which make up the next row
    for (const id of all) {
      const n = N[id];
      if (n.kind !== 'start' && !(FIGHT[n.kind] && n.kind !== 'chairman')) continue;
      if (n.next.length !== FORK) err(id + ' (' + n.kind + ') offers ' + n.next.length + ' choices');
      const nextRow = R[n.row + 1] || [];
      if (nextRow.length !== n.next.length || nextRow.some(t => n.next.indexOf(t) < 0)) err('the row after ' + id + ' is not exactly its choices');
      const kids = n.next.map(t => N[t]).filter(Boolean);
      if (kids.some(t => FIGHT[t.kind])) err(id + ' leads straight to a fight');
      const keys = kids.map(t => t.kind + ':' + (t.kind === 'stretch' ? t.zone : t.id));
      if (new Set(keys).size !== keys.length) err('the choices after ' + id + ' repeat');
    }
    // sibling stretches are different zones
    for (const id of all) {
      const z = N[id].next.map(t => N[t]).filter(t => t && t.kind === 'stretch').map(t => t.zone);
      if (new Set(z).size !== z.length) err('two choices from ' + id + ' are the same zone');
    }
    if (errors.length) return { ok: false, errors };
    // reachability, both ways, and count ranges over every path (dynamic programming over the rows)
    const from = {}, to = {}, lo = {}, hi = {};
    const KEYS = ['stretch', 'mini', 'main', 'chairman', 'fight'];
    const val = id => { const k = N[id].kind, v = {}; for (const key of KEYS) v[key] = (key === k || (key === 'fight' && FIGHT[k])) ? 1 : 0; return v; };
    R.forEach(row => row.forEach(id => { from[id] = 0n; }));
    from[map.start] = 1n;
    lo[map.start] = val(map.start); hi[map.start] = val(map.start);
    const parents = {}; all.forEach(id => { parents[id] = []; });
    all.forEach(id => N[id].next.forEach(t => parents[t].push(id)));
    for (let i = 1; i < R.length; i++) for (const id of R[i]) {
      const ps = parents[id].filter(p => lo[p]);
      if (!ps.length) { err('unreachable stop ' + id); continue; }
      from[id] = ps.reduce((a, p) => a + from[p], 0n);
      const v = val(id); lo[id] = {}; hi[id] = {};
      for (const key of KEYS) { lo[id][key] = Math.min(...ps.map(p => lo[p][key])) + v[key]; hi[id][key] = Math.max(...ps.map(p => hi[p][key])) + v[key]; }
    }
    for (let i = R.length - 1; i >= 0; i--) for (const id of R[i]) to[id] = N[id].kind === 'chairman' ? 1n : N[id].next.reduce((a, t) => a + (to[t] || 0n), 0n);
    if (errors.length) return { ok: false, errors };
    for (const id of all) if (to[id] === 0n) err('no way to the Chairman from ' + id);
    const total = from[map.end];
    for (const id of all) if (isFight(id) && from[id] * to[id] !== total) err('a path bypasses ' + id);
    const L = lo[map.end], H = hi[map.end];
    const want = { stretch: B.stretches, mini: B.minis, main: B.mains, chairman: 1, fight: B.minis + B.mains + 1 };
    for (const key of KEYS) if (L[key] !== want[key] || H[key] !== want[key]) err('paths meet ' + L[key] + ' to ' + H[key] + ' ' + key + ', want ' + want[key]);
    if (want.fight !== want.stretch + 2) err('fights must exceed stretches by two');
    // the fights in order, and distinct bosses
    const order = R.filter(row => isFight(row[0])).map(row => row[0]);
    if (JSON.stringify(order) !== JSON.stringify(map.fights)) err('fight list does not match the rows');
    const bosses = k => order.filter(id => N[id].kind === k).map(id => N[id].boss);
    if (new Set(bosses('mini')).size !== bosses('mini').length) err('a mini repeats');
    if (new Set(bosses('main')).size !== bosses('main').length) err('a main boss repeats');
    if (map.sig && map.sig !== signature(map)) err('the map was changed after it was made');
    return { ok: !errors.length, errors, paths: total, fights: order.length };
  }

  /* one path from the start to the Chairman that never meets a zone twice, or null (zones as a bit mask) */
  function distinctPath(map) {
    const N = map.nodes, zi = {}, memo = new Map();
    for (const id in N) if (N[id].kind === 'stretch' && !(N[id].zone in zi)) zi[N[id].zone] = Object.keys(zi).length;
    if (Object.keys(zi).length > 30) return null;
    const go = (id, mask) => {
      const n = N[id]; let m = mask;
      if (n.kind === 'stretch') { const b = 1 << zi[n.zone]; if (m & b) return null; m |= b; }
      if (!n.next.length) return [id];
      const key = id + ':' + m; if (memo.has(key)) return memo.get(key);
      let out = null;
      for (const t of n.next) { const rest = go(t, m); if (rest) { out = [id].concat(rest); break; } }
      memo.set(key, out); return out;
    };
    return go(map.start, 0);
  }
  // the most times one zone comes up on a single path, over every path
  function worstRepeat(map) {
    const N = map.nodes, par = {}, R = {};
    for (const id in N) par[id] = [];
    for (const id in N) for (const t of N[id].next) par[t].push(id);
    for (const row of map.rows) for (const id of row) {
      const o = {}; for (const p of par[id]) for (const z in R[p]) o[z] = Math.max(o[z] || 0, R[p][z]);
      if (N[id].kind === 'stretch') o[N[id].zone] = (o[N[id].zone] || 0) + 1;
      R[id] = o;
    }
    return Math.max(0, ...Object.values(R[map.end]));
  }

  /* ----- paths, gap by gap (a full path is one sub-path per gap, joined at the fights) ----- */
  function gapPaths(map) {
    const N = map.nodes, cuts = [map.start].concat(map.fights), out = [];
    for (let g = 0; g + 1 < cuts.length; g++) {
      const a = cuts[g], b = cuts[g + 1], list = [];
      const walk = (id, path) => { if (id === b) { list.push(path); return; } for (const t of N[id].next) walk(t, path.concat(id)); };
      for (const t of N[a].next) walk(t, []);
      out.push({ from: a, to: b, paths: list });
    }
    return out;
  }
  function allPaths(map, cap) {
    const N = map.nodes, out = [], lim = cap || 1e5;
    const walk = (id, path) => { if (out.length >= lim) return; const p = path.concat(id); if (!N[id].next.length) { out.push(p); return; } for (const t of N[id].next) walk(t, p); };
    walk(map.start, []);
    return out;
  }

  /* ----- a run on a map: choose, play, finish, settle rewards, end ----- */
  function start(opts) {
    const o = opts || {};
    check(typeof o.runId === 'string' && o.runId, 'a run needs an id');
    const map = generate(o);
    const v = validate(map, { allowKinds: o.allowKinds });
    check(v.ok, 'generated map failed: ' + v.errors.join('; '));
    const run = { v: VERSION, runId: o.runId, map: map.id, sig: map.sig, bracket: Object.assign({}, map.bracket), practice: !!o.practice,
      at: map.start, cur: null, rev: 0, done: [], owed: [], paid: [], end: null };
    return { map, run };
  }
  function choices(map, run) {
    if (run.end || run.cur) return [];
    return map.nodes[run.at].next.map(id => map.nodes[id]);
  }
  function nextFight(map, run) {
    if (run.end) return null;
    const from = run.cur ? map.nodes[run.cur].row : map.nodes[run.at].row + 1;
    for (let i = from; i < map.rows.length; i++) { const id = map.rows[i][0]; if (FIGHT[map.nodes[id].kind]) return map.nodes[id]; }
    return null;
  }
  function choose(map, run, id, rev) {
    check(!run.end, 'the run is over');
    check(rev === run.rev, 'stale choice');
    check(!run.cur, 'finish the current stop first');
    check(map.nodes[run.at].next.indexOf(id) >= 0, 'not a choice from here');
    const s = clone(run); s.cur = id; s.rev++; return s;
  }
  // rewards: names of what this stop pays (room clear, spoils, gift); they stay owed until settled once each
  function finish(map, run, id, result) {
    const res = result || {};
    check(!run.end, 'the run is over');
    check(run.cur === id, 'that stop is not being played');
    const s = clone(run);
    s.done.push(id); s.at = id; s.cur = null; s.rev++;
    if (res.won !== false) for (const name of res.rewards || []) {
      const key = s.runId + ':' + id + ':' + name;
      if (s.owed.indexOf(key) < 0 && s.paid.indexOf(key) < 0) s.owed.push(key);
    }
    if (map.nodes[id].kind === 'chairman' && res.won !== false) s.end = 'win';
    return s;
  }
  function settle(run, key) {
    if (run.paid.indexOf(key) >= 0) return { run, ok: false, why: 'already paid' };
    const i = run.owed.indexOf(key);
    if (i < 0) return { run, ok: false, why: 'nothing owed' };
    const s = clone(run); s.owed.splice(i, 1); s.paid.push(key);
    return { run: s, ok: true };
  }
  function lose(run) { const s = clone(run); if (!s.end) { s.end = 'lose'; s.rev++; } return s; }
  // a campaign victory counts once per run id; defeats, practice and unfinished runs never count
  function credit(ledger, run) {
    const L = { wins: confirmedWins(ledger && ledger.wins), runs: (ledger && Array.isArray(ledger.runs) ? ledger.runs : []).slice() };
    if (!run || run.end !== 'win' || run.practice || L.runs.indexOf(run.runId) >= 0) return { ledger: L, counted: false };
    L.wins++; L.runs.push(run.runId); if (L.runs.length > 64) L.runs.splice(0, L.runs.length - 64);
    return { ledger: L, counted: true };
  }

  /* ----- the game's stop list (index.html, CAMPAIGN STOPS): { stops, first, len, hub } -----
     Each stop keeps the map node's id; next lists later stops by index. Only approved stops convert: a test fixture never reaches the game. */
  const STOP_OF = { stretch: 'stretch', merchant: 'merchant', mini: 'mini', main: 'boss', chairman: 'chair' };
  function toRoute(map) {
    const ids = [], at = {};
    map.rows.slice(1).forEach(row => row.forEach(id => { at[id] = ids.length; ids.push(id); }));
    const stops = ids.map(id => {
      const n = map.nodes[id], t = STOP_OF[n.kind];
      check(t, 'the game has no stop for ' + n.kind);
      const s = { t, id };
      if (t === 'stretch') { s.z = n.zone; s.n = n.len; }
      if (t === 'mini' || t === 'boss') s.z = n.boss;
      if (t !== 'chair') s.next = n.next.map(x => at[x]);
      return s;
    });
    const B = map.bracket;
    return { stops, first: map.nodes[map.start].next.map(x => at[x]), len: B.stretches + B.fights, hub: true, map: map.id };
  }
  // the map node behind a stop index, and back
  function nodeOfStop(route, i) { const s = route && route.stops[i]; return s ? s.id : null; }

  /* ----- the game side: a map run inside the game's route (g.route.cm = { map, run }) ----- */
  function forGame(o) {
    check(o && typeof o.runId === 'string' && o.runId, 'a run needs an id');
    const seed = o.seed !== undefined ? u32(o.seed) : hash('map:' + o.runId);
    const s = start({ seed, wins: o.wins, runId: o.runId });
    const R = toRoute(s.map); R.cm = { map: s.map, run: s.run };
    return R;
  }
  // stop i is entered: refused (throws) unless it is a choice from where the run stands
  function enterStop(cm, route, i) { const id = nodeOfStop(route, i); check(id, 'no stop ' + i); return { map: cm.map, run: choose(cm.map, cm.run, id, cm.run.rev) }; }
  // stop i is finished: recorded once; a repeat, or a stop never entered, changes nothing
  function settleStop(cm, route, i, won) { const id = nodeOfStop(route, i); if (!id || cm.run.cur !== id) return cm; return { map: cm.map, run: finish(cm.map, cm.run, id, { won: won !== false }) }; }
  // a run's result goes into the save once: runs and wins count once per run id, practice never, a win only as 'win'
  function recordEnd(saveData, run) {
    const d = saveData || {}, S = { runs: confirmedWins(d.runs), wins: confirmedWins(d.wins), ended: (Array.isArray(d.ended) ? d.ended : []).filter(x => typeof x === 'string').slice(-64) };
    if (!run || typeof run.runId !== 'string' || !run.runId || run.practice || !run.end || S.ended.indexOf(run.runId) >= 0) return { save: S, counted: false, won: false };
    const won = run.end === 'win';
    S.runs++; if (won) S.wins++;
    S.ended.push(run.runId); if (S.ended.length > 64) S.ended.splice(0, S.ended.length - 64);
    return { save: S, counted: true, won };
  }

  /* ----- drawing: an SVG of the whole map, start at the bottom, the Chairman at the top -----
     look(node) -> { color, name } from the game; the run marks what is done, where you are and what you can take next */
  const GLYPH = { start: '\u2022', merchant: '$', mini: 'm', main: 'B', chairman: 'C' };
  function esc(t) { return String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  function svg(map, run, look) {
    const W = 300, RH = 44, P = 22, H = P * 2 + RH * (map.rows.length - 1), N = map.nodes;
    const pos = {};
    map.rows.forEach((row, i) => row.forEach((id, k) => { pos[id] = { x: Math.round(W * (k + 1) / (row.length + 1)), y: H - P - i * RH }; }));
    const done = new Set(run ? run.done : []), here = run ? (run.cur || run.at) : map.start;
    const ahead = new Set([here]);   // stops still reachable from where you are
    for (let i = N[here].row; i < map.rows.length; i++) for (const id of map.rows[i]) if (ahead.has(id)) N[id].next.forEach(t => ahead.add(t));
    const open = run && !run.cur && !run.end ? new Set(N[run.at].next) : new Set();
    const walked = new Set(); { let prev = map.start; for (const id of (run ? run.done.concat(run.cur ? [run.cur] : []) : [])) { walked.add(prev + '>' + id); prev = id; } }
    let lines = '', dots = '';
    for (const row of map.rows) for (const id of row) for (const t of N[id].next) {
      const a = pos[id], b = pos[t], w = walked.has(id + '>' + t), live = ahead.has(id) && ahead.has(t) && !done.has(t);
      lines += '<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '" stroke="' + (w ? '#ffffff' : '#ffffff') + '" stroke-opacity="' + (w ? 0.9 : live ? 0.35 : 0.1) + '" stroke-width="' + (w ? 3 : 2) + '"/>';
    }
    for (const row of map.rows) for (const id of row) {
      const n = N[id], p = pos[id], L = (look && look(n)) || {}, col = L.color || '#9ffcff', big = !!FIGHT[n.kind] || n.kind === 'start';
      const r = big ? 14 : 11, isHere = id === here, isOpen = open.has(id), dim = !ahead.has(id) && !done.has(id) && !isHere;
      const g = n.kind === 'stretch' ? String(n.len) : GLYPH[n.kind] || '?';
      dots += '<g class="cmn" data-id="' + id + '" opacity="' + (dim ? 0.28 : 1) + '">' +
        (isHere ? '<circle cx="' + p.x + '" cy="' + p.y + '" r="' + (r + 5) + '" fill="none" stroke="#ffffff" stroke-width="2.5"/>' : '') +
        '<circle cx="' + p.x + '" cy="' + p.y + '" r="' + r + '" fill="' + (done.has(id) || isHere ? col : '#1a1626') + '" stroke="' + col + '" stroke-width="' + (isOpen ? 4 : 2) + '"/>' +
        '<text x="' + p.x + '" y="' + (p.y + 4.5) + '" text-anchor="middle" font-size="' + (big ? 13 : 12) + '" font-weight="800" fill="' + (done.has(id) || isHere ? '#1a1626' : col) + '">' + esc(g) + '</text>' +
        '<title>' + esc(L.name || n.kind) + '</title></g>';
    }
    return '<svg class="cmap" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" xmlns="http://www.w3.org/2000/svg">' + lines + dots + '</svg>';
  }
  // the y of a node in that drawing, so the game can scroll it into view
  function svgY(map, id) { const n = map.nodes[id]; return n ? 22 + 44 * (map.rows.length - 1) - n.row * 44 : 0; }

  /* ----- saving and resuming ----- */
  function save(map, run) { return JSON.stringify({ v: VERSION, map, run }); }
  function resume(text, opts) {
    let d; try { d = typeof text === 'string' ? JSON.parse(text) : clone(text); } catch (e) { fail('save is not readable'); }
    check(d && d.v === VERSION && d.map && d.run, 'save is from another version');
    const map = d.map, run = d.run;
    const v = validate(map, opts); check(v.ok, 'saved map is broken: ' + v.errors.join('; '));
    check(run.map === map.id && run.sig === map.sig, 'saved run belongs to another map');
    check(JSON.stringify(run.bracket) === JSON.stringify(map.bracket), 'saved bracket changed');
    // the finished stops must be one legal path from the start, ending where the run stands
    let at = map.start;
    for (const id of run.done) { check(map.nodes[at].next.indexOf(id) >= 0, 'saved path is not on the map'); at = id; }
    check(at === run.at, 'saved position does not match its path');
    if (run.cur) check(map.nodes[run.at].next.indexOf(run.cur) >= 0, 'saved current stop is not a choice from here');
    check(run.owed.every(k => run.paid.indexOf(k) < 0), 'a reward is both owed and paid');
    if (run.end === 'win') check(map.nodes[run.at].kind === 'chairman', 'saved win without the Chairman');
    return { map, run };
  }

  return { VERSION, BRACKETS, FORK, LANES, ROOMS, KINDS, ZONES, GAME_CATALOG,
    bracketFor, fightOrder, stretchGaps, generate, validate, signature, gapPaths, allPaths, distinctPath, worstRepeat,
    start, choices, nextFight, choose, finish, settle, lose, credit, save, resume, toRoute, nodeOfStop, forGame, enterStop, settleStop, recordEnd, svg, svgY, hash, rng };
})();
if (typeof module !== 'undefined') module.exports = CampaignMap;
