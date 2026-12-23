'use strict';
// Branching campaign map from BBI-World-Map-Plan.md and BBI-Planning-3-Handoff.md (Task 10). Pure data and rules: no DOM, no game globals.
// A map is a stack of rows of Nodes. Row 0 is the start. Every fight (Manager, Director, Chief Executive) is a row of one to three
// opponents of that tier, and every path crosses each fight row once: Managers branch, Directors branch or converge, the Chief Executive
// (the Chairman) converges. The start and every opponent short of the last lead to exactly three choices. Other ordinary rows have two to
// five lanes. Assignment (stretch) counts are kept per gap between fights, so every path meets the same number of Assignments, Managers,
// Directors and one Chief Executive. Internal ids keep their old names: stretch = Assignment, mini = Manager, main = Director,
// chairman = Chief Executive.
const CampaignMap = (() => {
  const VERSION = 2;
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
  // opponents on one fight row: Managers branch between up to three, Directors one (converge) or two (branch), one Chief Executive
  const WIDTH = Object.freeze({ mini: Object.freeze({ min: 1, max: 3 }), main: Object.freeze({ min: 1, max: 2 }), chairman: Object.freeze({ min: 1, max: 1 }) });
  // Task 11 adds the Break Room (breakroom), Task 13 the Mystery Node (mystery, shown as ?). The merchant keeps its id; players see it as the Utility Closet
  const KINDS = ['start', 'stretch', 'merchant', 'mini', 'main', 'chairman', 'breakroom', 'rnd', 'lounge', 'mystery'];
  // Task 12: R&D (rnd) and the Executive Lounge (lounge). forGame turns some of the fillers it placed into them (extras below): one or two
  // R&D, and at most one Lounge, early, beside another way on, so a locked Lounge never takes one of a fork's three exits
  const SERVICES = Object.freeze(['merchant', 'breakroom', 'rnd']);   // what a restructured service Node may become (never the Lounge)
  // the services the live game places on its maps (Tasks 11 and 13). generate() alone still defaults to merchants only, for its fixtures
  const GAME_FILLERS = Object.freeze(['merchant', 'breakroom', 'mystery']);
  // V, Dec 23: a run's first three real choices of doors offer Assignments only: no service, Mystery or other side stop stands at or before
  // them (after). Past them the Utility Closet is drawn less often than the other services (weights by kind, 1 when not named)
  const GAME_CLOSET = Object.freeze({ after: 3, only: true, weights: Object.freeze({ merchant: 0.7 }) });
  // kinds that solo runs place but shared runs (co-op and online maps, forGame with shared) leave out. Task 17 gave Mystery its shared rules
  // (each hero's own entry and choice), so none is left out now
  const SOLO_ONLY = Object.freeze([]);
  const ZONES = ['crawl', 'swarm', 'crucible', 'trials', 'bullet', 'drum', 'plunge', 'vault'];
  // The live game's catalog: eight zones, each with one Manager (mini) and one Director (main), keyed by zone id. No corporate Director
  // (one with no home zone) exists yet: the roster report names the shortage.
  const GAME_CATALOG = Object.freeze({ zones: ZONES, minis: ZONES, mains: ZONES, corporate: Object.freeze([]), chairman: 'final' });

  /* ----- world and vocabulary (BBI-Planning-3-Handoff.md, 10). Names only: ids, saves and profile keys stay as they were ----- */
  function deepFreeze(o) { Object.values(o).forEach(v => { if (v && typeof v === 'object') deepFreeze(v); }); return Object.freeze(o); }
  const WORLD = deepFreeze({
    company: 'Baird Brawl Inc.',
    setting: 'a Fortune 500 skyscraper, staffed by ordinary employees and y\u014dkai',
    terms: { node: 'Node', start: 'Start', stretch: 'Assignment', merchant: 'Utility Closet', breakroom: 'Break Room', mystery: 'Mystery', rnd: 'R&D', lounge: 'Executive Lounge', mini: 'Manager', main: 'Director', chairman: 'Chief Executive', room: 'Room' },
    // the management ladder. The Founder sits above the executives: reserved, never generated, no fight yet
    tiers: [
      { kind: 'mini', id: 'manager', name: 'Manager', role: 'mini-boss', rank: 1 },
      { kind: 'main', id: 'director', name: 'Director', role: 'boss', rank: 2 },
      { kind: 'chairman', id: 'chief', name: 'Chief Executive', role: 'final boss', rank: 3 },
      { kind: null, id: 'founder', name: 'Founder', role: 'ultimate boss above the executives', rank: 4, reserved: true },
    ],
    chiefs: [{ id: 'final', name: 'The Chairman', first: true }],
    // Zones and the Professions approved so far. The Drum Vaults' Profession (DJ or security) is still open; the others have none yet
    zones: {
      crawl: { name: 'The Crawl', profession: null }, bullet: { name: 'Barrage Halls', profession: 'policework' },
      crucible: { name: 'Crucible', profession: 'firefighting' }, swarm: { name: 'Mothlight', profession: 'extermination' },
      drum: { name: 'Drum Vaults', profession: null }, plunge: { name: 'Plunge', profession: null },
      trials: { name: 'Trial Halls', profession: null }, vault: { name: 'Trap Vault', profession: null },
    },
    professions: { policework: 'Policework', firefighting: 'Firefighting', extermination: 'Extermination' },
    species: { employee: 'Ordinary employee', yokai: 'Y\u014dkai' },
    open: ['Drum Vaults Profession (DJ or security)', 'promotion ranks and career gates', 'Founder encounter and ending', 'Employee of the Month'],
  });
  function term(kind) { return WORLD.terms[kind] || kind; }
  function tierOf(kind) { return WORLD.tiers.find(t => t.kind === kind && kind) || null; }
  function zoneInfo(z) { const Z = WORLD.zones[z]; return Z ? { id: z, name: Z.name, profession: Z.profession, professionName: Z.profession ? WORLD.professions[Z.profession] : null } : null; }
  // Victories advance promotions toward Chief Executive. Rank titles and gates are open; the route bracket is the approved ladder so far
  function career(wins, table) {
    const B = bracketFor(wins, table);
    return { victories: B.wins, bracket: B.index, brackets: (table || BRACKETS).length, nextAt: B.to === null ? null : B.to + 1, toward: 'Chief Executive', ranks: null };
  }
  // an employee: species, job and seniority are independent fields; none is read from another
  function identity(p) {
    const o = p || {};
    return { species: Object.prototype.hasOwnProperty.call(WORLD.species, o.species) ? o.species : null,
      job: typeof o.job === 'string' && Object.prototype.hasOwnProperty.call(WORLD.professions, o.job) ? o.job : null,
      seniority: confirmedWins(o.wins) };
  }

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
  // early: the gaps after the first two fights get one before any other does (the game's maps, whose first three choices are Assignments).
  function stretchGaps(stretches, gaps, r, early) {
    const k = new Array(gaps).fill(0); let s = stretches;
    if (s > 0 && gaps > 0) { k[0] = 1; s--; }
    const rest = []; for (let g = 1; g < gaps; g++) rest.push(g);
    if (!rest.length) { k[0] += s; return k; }
    const base = Math.floor(s / rest.length), extra = s % rest.length;
    rest.forEach(g => { k[g] += base; });
    const order = shuffled(r, rest);
    if (early && !base) order.sort((a, b) => (b <= 2) - (a <= 2));
    order.slice(0, extra).forEach(g => { k[g]++; });
    return k;
  }

  /* ----- generation ----- */
  function catalogOf(c) {
    const C = c || GAME_CATALOG;
    check(Array.isArray(C.zones) && C.zones.length >= LANES.max, 'catalog needs at least ' + LANES.max + ' zones');
    check(Array.isArray(C.minis) && Array.isArray(C.mains) && C.chairman, 'catalog needs minis, mains and a Chairman');
    const corp = Array.isArray(C.corporate) ? C.corporate : [];
    check(new Set(C.zones).size === C.zones.length && new Set(C.minis).size === C.minis.length && new Set(C.mains.concat(corp)).size === C.mains.length + corp.length, 'catalog ids repeat');
    return C;
  }
  const corpOf = C => (Array.isArray(C.corporate) ? C.corporate : []);
  // a boss's home zone (Profession), when it has one: the game's bosses are keyed by zone id; a corporate Director has none
  const homeOf = (C, b) => (corpOf(C).indexOf(b) >= 0 ? null : C.zoneOf && C.zoneOf[b] !== undefined ? C.zoneOf[b] : b);
  // How many opponents each fight row offers. Every opponent of a tier is distinct across the whole map, so no path can meet one twice;
  // the roster caps the total. Managers branch wherever the roster allows; Directors branch on some rows and converge on others.
  function widthPlan(order, C, r) {
    const w = order.map(() => 1);
    const pool = { mini: C.minis.length, main: C.mains.length + corpOf(C).length };
    for (const t of ['mini', 'main']) {
      const idx = []; order.forEach((f, i) => { if (f === t) idx.push(i); });
      let budget = pool[t] - idx.length;
      if (t === 'mini') {
        for (const i of shuffled(r, idx)) if (budget > 0) { w[i]++; budget--; }
        for (const i of shuffled(r, idx)) if (budget > 0 && w[i] < WIDTH.mini.max && r() < 0.4) { w[i]++; budget--; }
      } else {
        shuffled(r, idx).forEach((i, j) => { if (budget > 0 && (j === 0 || (j > 1 && r() < 0.5))) { w[i]++; budget--; } });
      }
    }
    return w;
  }
  // opts: seed, wins (confirmed victories at run start), catalog, and for tests only: order, gaps (stretches per gap),
  // merchantRows (extra non-stretch rows per gap), fillers (kinds used for non-stretch ordinary stops, default the merchant; filler: one kind),
  // widths (opponents per fight row), table. The game's maps also give closet: { after, weights } (GAME_CLOSET): where a merchant may stand.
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
    const k = o.gaps ? o.gaps.slice() : stretchGaps(B.stretches, gaps, r, !!o.closet);
    check(k.length === gaps && k.reduce((a, b) => a + b, 0) === B.stretches, 'stretches per gap do not match the bracket');
    const fillers = (o.fillers || (o.filler ? [o.filler] : ['merchant'])).slice();
    check(fillers.length && new Set(fillers).size === fillers.length && fillers.every(f => typeof f === 'string' && !FIGHT[f] && f !== 'start' && f !== 'stretch'), 'fillers');
    const hasMerchant = fillers.indexOf('merchant') >= 0;
    // a merchant on every way out of the start: the opening gap always holds one non-stretch row, of merchants
    const extraRows = o.merchantRows ? o.merchantRows.slice() : k.map((n, g) => (n === 0 || (g === 0 && hasMerchant) ? 1 : r() < 0.5 ? 1 : 0));
    check(extraRows.length === gaps && extraRows.every((m, g) => m >= 0 && k[g] + m >= 1), 'every gap needs at least one row');
    const late = o.closet && hasMerchant && fillers.length > 1 ? { after: o.closet.after | 0, only: !!o.closet.only, weights: o.closet.weights || {} } : null;
    const opening = !late && hasMerchant && extraRows[0] >= 1;
    // only: the gaps that hold those first choices are one row of Assignments each; the last of them goes on to the run's first side stops
    const pure = late && late.only ? late.after : 0;
    if (pure) for (let g = 0; g < Math.min(pure, gaps); g++) if (k[g] > 0) extraRows[g] = g === pure - 1 ? 1 : 0;
    const widths = o.widths ? o.widths.slice() : widthPlan(order, C, r);
    check(widths.length === gaps && widths.every((x, i) => Number.isInteger(x) && x >= 1 && x <= WIDTH[order[i]].max), 'fight widths');
    const pools = { mini: shuffled(r, C.minis), main: shuffled(r, C.mains.concat(corpOf(C))) };
    for (const t of ['mini', 'main']) check(widths.reduce((a, x, i) => a + (order[i] === t ? x : 0), 0) <= pools[t].length, 'catalog has too few bosses for this bracket');

    const nodes = {}, rows = [], fightRows = [];
    const rep = {};   // rep[id][zone]: the most times any path to this node has met the zone
    const use = {};   // how often each zone already appears on the map
    const par = {};   // parents of each node
    const picks = {};   // picks[id]: the fewest real choices of doors (two or more ways on) a path has made before its choice at this node
    const lateOk = ps => ps.every(id => picks[id] >= late.after);   // may a merchant be offered from these stops?
    const add = (row, kind, extra) => {
      const id = 'n' + row + '.' + rows[row].length;
      const n = Object.assign({ id, row, lane: rows[row].length, kind, next: [] }, extra || {});
      nodes[id] = n; rows[row].push(id); par[id] = []; return n;
    };
    const link = (a, b) => { if (a.next.indexOf(b.id) < 0) { a.next.push(b.id); par[b.id].push(a.id); } };
    const repOf = parents => { const m = {}; for (const p of parents) for (const z in rep[p.id]) m[z] = Math.max(m[z] || 0, rep[p.id][z]); return m; };
    // filler kinds: siblings (stops offered from the same place) differ where the list allows; the opening gap is all merchants
    const fillKind = (n, made, g) => {
      if (g === 0 && opening) return 'merchant';
      const sib = new Set();
      for (const m of made) if (m !== n && m.kind !== 'F' && fillers.indexOf(m.kind) >= 0 && par[m.id].some(p => par[n.id].indexOf(p) >= 0)) sib.add(m.kind);
      const may = late && !lateOk(par[n.id]) ? fillers.filter(f => f !== 'merchant') : fillers;
      const free = may.filter(f => !sib.has(f));
      const list = free.length ? free : may;
      if (late) {
        const w = list.map(f => late.weights[f] || 1); let x = r() * w.reduce((a, b) => a + b, 0);
        for (let i = 0; i < list.length; i++) { x -= w[i]; if (x < 0) return list[i]; }
      }
      return list[pickN(r, list.length)];
    };

    rows.push([]); const start = add(0, 'start'); rep[start.id] = {}; picks[start.id] = 0;
    let prev = [start];
    for (let g = 0; g < gaps; g++) {
      const ks = k[g], total = ks + extraRows[g], gapRow = rows.length;
      const cs = new Map(prev.map(p => [p.id, 0]));   // stretches met so far inside this gap, the same on every path to a node
      for (let j = 1; j <= total; j++) {
        const row = rows.length; rows.push([]);
        const allowed = c => { const out = []; if (c + 1 <= ks) out.push('S'); if (j - 1 - c + 1 <= total - ks && !(g < pure && c < ks)) out.push('F'); return out; };
        const made = [];
        // the opening gap's non-stretch stops are all merchants, or (late) one other service beside the Assignments
        const fk = g === 0 && (opening || late) ? 1 : late && !lateOk(prev.map(p => p.id)) ? fillers.length - 1 : fillers.length;
        const plan = j === 1 ? forkPlan(r, prev, allowed(0), fk) : rowPlan(r, prev, cs, allowed, fk, pure && g === pure - 1 ? LANES.max - 1 : LANES.max);   // room left beside a run's first side stops for the Lounge
        for (const slot of plan) {
          const n = add(row, slot.kind === 'S' ? 'stretch' : 'F'); made.push(n);
          slot.from.forEach(id => link(nodes[id], n));
          cs.set(n.id, slot.c);
        }
        for (const n of made) picks[n.id] = Math.min(...par[n.id].map(p => picks[p] + (nodes[p].next.length > 1 ? 1 : 0)));
        for (const n of made) if (n.kind === 'F') n.kind = fillKind(n, made, g);
        // zones: distinct within the row, each picked to keep the worst path's repeats lowest
        const used = new Set();
        for (const n of made) {
          const base = repOf(par[n.id].map(id => nodes[id]));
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
      // the fight row: the last row splits, left to right, into one group per opponent; every stop in a group leads to that opponent
      const row = rows.length; rows.push([]);
      const f = order[g], w = Math.min(widths[g], prev.length);
      const cuts = shuffled(r, prev.map((_, i) => i).slice(1)).slice(0, w - 1).sort((a, b) => a - b);
      const groups = []; { let s = 0; for (const c of cuts.concat([prev.length])) { groups.push(prev.slice(s, c)); s = c; } }
      const made = [];
      for (const grp of groups) {
        const fight = add(row, f); made.push(fight);
        grp.forEach(p => link(p, fight)); picks[fight.id] = Math.min(...grp.map(p => picks[p.id]));   // each stop leads to one opponent: no choice there
        rep[fight.id] = repOf(grp);
        fight.seed = hash(seed + ':' + fight.id);
        if (f === 'chairman') { fight.boss = C.chairman; continue; }
        // Profession first: an opponent from a zone worked on the way here, when one is left
        // (zones of this gap's Assignments; after a gap with none, any zone worked earlier on a way here)
        const workedSince = floor => { const out = new Set(), seen = new Set(), stack = grp.map(p => p.id);
          while (stack.length) { const id = stack.pop(); if (seen.has(id) || nodes[id].row < floor) continue; seen.add(id); if (nodes[id].zone) out.add(nodes[id].zone); par[id].forEach(q => stack.push(q)); }
          return out; };
        const pool = pools[f];
        let worked = workedSince(gapRow), pref = pool.filter(b => worked.has(homeOf(C, b)));
        if (!pref.length) { worked = workedSince(0); pref = pool.filter(b => worked.has(homeOf(C, b))); }
        const take = pref.length && (f === 'mini' || r() < 0.6) ? pref : pool;
        const b = take[pickN(r, take.length)];
        pool.splice(pool.indexOf(b), 1);
        fight.boss = b;
      }
      fightRows.push(made.map(n => n.id));
      prev = made;
    }
    const map = { v: VERSION, id: 'm' + VERSION + '.' + B.index + '.' + seed.toString(36), seed, bracket: Object.assign({}, B),
      rows, nodes, start: start.id, end: fightRows[fightRows.length - 1][0], fights: [].concat(...fightRows), fightRows,
      rules: Object.assign({ opening, fillers }, late ? Object.assign({ closetAfter: late.after }, late.only ? { sideAfter: late.after } : null) : null) };
    map.sig = signature(map);
    map.stretchesFit = C.zones.length >= B.stretches;
    return map;
  }
  // the row after the start or a fight row: three choices from each, in overlapping windows of three, so k opponents (1 to 3) lead on to
  // 3, 4 or 5 stops. Where a stretch may stand, a window holds no two stops of the same non-stretch kind (a choice of three purposes).
  function forkPlan(r, parents, kinds, fillerKinds) {
    const k = parents.length, S = k === 1 ? 3 : k === 2 ? (r() < 0.5 ? 4 : 5) : 5;
    const starts = k === 1 ? [0] : k === 2 ? [0, S - 3] : [0, 1, 2];
    const wins = starts.map(s => [s, s + 1, s + 2]);
    const limit = kinds.indexOf('S') >= 0 ? fillerKinds : Infinity;
    const kind = [];
    for (let s = 0; s < S; s++) {
      const full = wins.some(W => W.indexOf(s) >= 0 && W.filter(x => x < s && kind[x] === 'F').length >= limit);
      const cand = kinds.filter(x => !(x === 'F' && full));
      const list = cand.length ? cand : kinds;
      kind.push(list[pickN(r, list.length)]);
    }
    return kind.map((kd, s) => ({ kind: kd, c: kd === 'S' ? 1 : 0, from: parents.filter((p, i) => wins[i].indexOf(s) >= 0).map(p => p.id) }));
  }
  // later rows: each parent gets one or two children, neighbours may share one, nothing crosses, two to five lanes
  function rowPlan(r, prev, cs, allowed, fillerKinds, most) {
    for (let t = 0; t < 60; t++) {
      const loose = t < 50;
      const plan = [];
      for (const p of prev) {
        const c = cs.get(p.id), kinds = allowed(c);
        const two = kinds.length === 2 || kinds[0] === 'S' || fillerKinds > 1;   // never two merchants side by side from one stop
        const want = loose && two && r() < 0.35 ? 2 : 1;
        for (let s = 0; s < want; s++) {
          const kind = want === 2 && kinds.length === 2 ? kinds[s] : kinds[pickN(r, kinds.length)];
          const cc = c + (kind === 'S' ? 1 : 0), last = plan[plan.length - 1];
          if (s === 0 && last && loose && last.kind === kind && last.c === cc && last.from[last.from.length - 1] !== p.id && r() < 0.5) { last.from.push(p.id); continue; }
          plan.push({ kind, c: cc, from: [p.id] });
        }
      }
      if (plan.length >= LANES.min && plan.length <= (loose && most ? most : LANES.max)) return plan;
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
    const B = map.bracket, v2 = map.v >= 2;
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
      if (FIGHT[n.kind] && !n.boss) err('fight ' + id + ' has no opponent');
      if (n.kind !== 'chairman' && !n.next.length) err('dead end at ' + id);
    }
    if (errors.length) return { ok: false, errors };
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
    // fight rows: one to three opponents of one tier and nothing else; ordinary rows: two to five lanes
    const fightRows = [];
    R.forEach((row, i) => {
      const fights = row.filter(isFight);
      if (!fights.length) { if (i > 0 && (row.length < LANES.min || row.length > LANES.max)) err('row ' + i + ' has ' + row.length + ' lanes'); return; }
      fightRows.push(row);
      if (fights.length !== row.length) err('row ' + i + ' mixes a fight with other stops');
      const kinds = new Set(row.map(id => N[id].kind));
      if (kinds.size !== 1) err('row ' + i + ' mixes fight tiers');
      const kd = N[row[0]].kind, W = WIDTH[kd];
      if (W && (row.length < W.min || row.length > W.max)) err('row ' + i + ' offers ' + row.length + ' ' + kd + ' opponents');
    });
    if (errors.length) return { ok: false, errors };
    // forks: the start and every nonfinal fight lead to exactly three distinct stops, and together a fork row's choices make up the next row
    const forkRows = [R[0]].concat(fightRows.filter(row => N[row[0]].kind !== 'chairman'));
    for (const frow of forkRows) {
      const nextRow = R[N[frow[0]].row + 1] || [], union = new Set();
      for (const id of frow) {
        const n = N[id];
        n.next.forEach(t => union.add(t));
        if (n.next.length !== FORK) err(id + ' (' + n.kind + ') offers ' + n.next.length + ' choices');
        const kids = n.next.map(t => N[t]).filter(Boolean);
        if (kids.some(t => FIGHT[t.kind])) err(id + ' leads straight to a fight');
        const keys = kids.map(t => t.kind + ':' + (t.kind === 'stretch' ? t.zone : t.id));
        if (new Set(keys).size !== keys.length) err('the choices after ' + id + ' repeat');
      }
      if (union.size !== nextRow.length || nextRow.some(t => !union.has(t))) err('the row after ' + frow[0] + ' is not exactly its choices');
    }
    // Task 12: a Lounge is never one of a fork's three exits, and every stop that leads to it has another way on (a locked Lounge
    // strands nobody and takes no usable exit)
    for (const id of all) {
      if (N[id].kind !== 'lounge') continue;
      const ps = all.filter(p => N[p].next.indexOf(id) >= 0);
      if (ps.some(p => p === map.start || FIGHT[N[p].kind])) err('the Lounge ' + id + ' is one of a fork\u2019s exits');
      if (ps.some(p => !N[p].next.some(t => t !== id && N[t].kind !== 'lounge'))) err('a stop leads only to the Lounge ' + id);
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
    const before = {}; before[map.start] = 0;   // stretches and fights met before a stop: its danger, the same on every path
    const met = {}; met[map.start] = new Set();   // the opponents any path to a stop has already met
    for (let i = 1; i < R.length; i++) for (const id of R[i]) {
      const ps = parents[id].filter(p => lo[p]);
      if (!ps.length) { err('unreachable stop ' + id); continue; }
      from[id] = ps.reduce((a, p) => a + from[p], 0n);
      const v = val(id); lo[id] = {}; hi[id] = {};
      for (const key of KEYS) { lo[id][key] = Math.min(...ps.map(p => lo[p][key])) + v[key]; hi[id][key] = Math.max(...ps.map(p => hi[p][key])) + v[key]; }
      const b = new Set(ps.map(p => before[p] + (N[p].kind === 'stretch' || FIGHT[N[p].kind] ? 1 : 0)));
      if (b.size !== 1) err('paths reach ' + id + ' at different depths'); before[id] = [...b][0];
      const m = new Set(); ps.forEach(p => met[p].forEach(x => m.add(x)));
      if (FIGHT[N[id].kind]) { const key = N[id].kind + ':' + N[id].boss; if (m.has(key)) err('a path meets ' + N[id].boss + ' twice (' + N[id].kind + ')'); m.add(key); }
      met[id] = m;
    }
    for (let i = R.length - 1; i >= 0; i--) for (const id of R[i]) to[id] = N[id].kind === 'chairman' ? 1n : N[id].next.reduce((a, t) => a + (to[t] || 0n), 0n);
    if (errors.length) return { ok: false, errors };
    for (const id of all) if (to[id] === 0n) err('no way to the Chairman from ' + id);
    const total = from[map.end];
    // every path crosses each fight row once: no way past a required fight
    for (const row of fightRows) if (row.reduce((a, id) => a + from[id] * to[id], 0n) !== total) err('a path bypasses the fight at row ' + N[row[0]].row);
    const L = lo[map.end], H = hi[map.end];
    const want = { stretch: B.stretches, mini: B.minis, main: B.mains, chairman: 1, fight: B.minis + B.mains + 1 };
    for (const key of KEYS) if (L[key] !== want[key] || H[key] !== want[key]) err('paths meet ' + L[key] + ' to ' + H[key] + ' ' + key + ', want ' + want[key]);
    if (want.fight !== want.stretch + 2) err('fights must exceed stretches by two');
    if (JSON.stringify([].concat(...fightRows)) !== JSON.stringify(map.fights)) err('fight list does not match the rows');
    if (map.fightRows && JSON.stringify(map.fightRows) !== JSON.stringify(fightRows)) err('fight rows do not match the map');
    if (!v2) {   // a map from before Task 10: one opponent per fight, distinct across the map
      const bosses = k => map.fights.filter(id => N[id].kind === k).map(id => N[id].boss);
      if (fightRows.some(r => r.length !== 1)) err('a version 1 map has one opponent per fight');
      if (new Set(bosses('mini')).size !== bosses('mini').length) err('a mini repeats');
      if (new Set(bosses('main')).size !== bosses('main').length) err('a main boss repeats');
    } else {
      // a choice of purposes: a fork offers the same non-stretch stop twice only where its gap holds no stretch (nothing else to offer)
      for (const frow of forkRows) {
        const nextFight = fightRows.find(r => N[r[0]].row > N[frow[0]].row);
        const gapStretches = lo[nextFight[0]].stretch - lo[frow[0]].stretch;
        for (const id of frow) {
          const ks = N[id].next.map(t => N[t].kind).filter(k => k !== 'stretch');
          if (gapStretches > 0 && new Set(ks).size !== ks.length) err('the choices after ' + id + ' offer the same stop twice');
        }
      }
      // ordinary stops never offer the same non-stretch stop twice
      for (const id of all) {
        if (id === map.start || FIGHT[N[id].kind]) continue;
        const ks = N[id].next.map(t => N[t].kind).filter(k => k !== 'stretch' && !FIGHT[k]);
        if (new Set(ks).size !== ks.length) err('two choices from ' + id + ' are the same stop');
      }
      // a merchant can be reached on every way out of the start, before the first fight
      if (map.rules && map.rules.opening) {
        const firstFightRow = N[map.fights[0]].row, can = {};
        for (let i = firstFightRow - 1; i >= 1; i--) for (const id of R[i]) can[id] = N[id].kind === 'merchant' || N[id].next.some(t => can[t]);
        for (const id of N[map.start].next) if (!can[id]) err('no merchant on the way from ' + id);
      }
      // the game's maps: no merchant is offered before a run has made closetAfter real choices, on any path
      if (map.rules && map.rules.closetAfter > 0) {
        const picks = {}; picks[map.start] = 0;
        for (let i = 1; i < R.length; i++) for (const id of R[i]) {
          if (N[id].kind === 'merchant' && parents[id].some(p => picks[p] < map.rules.closetAfter)) err('a merchant is offered too early at ' + id);
          if (map.rules.sideAfter && N[id].kind !== 'stretch' && !FIGHT[N[id].kind] && parents[id].some(p => picks[p] < map.rules.sideAfter)) err('a side stop is offered too early at ' + id);
          picks[id] = Math.min(...parents[id].map(p => picks[p] + (N[p].next.length > 1 ? 1 : 0)));
        }
      }
    }
    if (map.sig && map.sig !== signature(map)) err('the map was changed after it was made');
    return { ok: !errors.length, errors, paths: total, fights: fightRows.length, depth: before };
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
    const N = map.nodes, cuts = [[map.start]].concat(map.fightRows || map.fights.map(id => [id])), out = [];
    for (let g = 0; g + 1 < cuts.length; g++) {
      const a = cuts[g], b = new Set(cuts[g + 1]), list = [];
      const walk = (id, path) => { if (b.has(id)) { list.push(path); return; } for (const t of N[id].next) walk(t, path.concat(id)); };
      for (const x of a) for (const t of N[x].next) walk(t, []);
      out.push({ from: a.length === 1 ? a[0] : a.slice(), to: cuts[g + 1].length === 1 ? cuts[g + 1][0] : cuts[g + 1].slice(), paths: list });
    }
    return out;
  }
  function allPaths(map, cap) {
    const N = map.nodes, out = [], lim = cap || 1e5;
    const walk = (id, path) => { if (out.length >= lim) return; const p = path.concat(id); if (!N[id].next.length) { out.push(p); return; } for (const t of N[id].next) walk(t, p); };
    walk(map.start, []);
    return out;
  }

  /* ----- Task 12: R&D and the Executive Lounge on the game's maps ----- */
  // parents of every node
  function parentsOf(map) { const P = {}; for (const id in map.nodes) P[id] = []; for (const id in map.nodes) for (const t of map.nodes[id].next) P[t].push(id); return P; }
  // the game's maps (forGame): some fillers become R&D (one or two) and, where a place fits, one Executive Lounge. Each change is kept
  // only when the map still passes every rule; the map is signed again afterwards. o: { seed, rnd: [min, max], lounge: true|false }
  function extras(map, o) {
    const N = map.nodes, r = rng(u32(o.seed !== undefined ? o.seed : map.seed) ^ 0xE47A5D11), P = parentsOf(map);
    const rndWant = o.rnd ? o.rnd[0] + Math.floor(r() * (o.rnd[1] - o.rnd[0] + 1)) : 1 + (r() < 0.5 ? 1 : 0);
    const tryKind = (id, kind) => { const was = N[id].kind; N[id].kind = kind; map.sig = signature(map); if (validate(map).ok) return true; N[id].kind = was; map.sig = signature(map); return false; };
    const count = k => Object.keys(N).filter(id => N[id].kind === k).length;
    const late = !!(map.rules && map.rules.closetAfter), fight1 = N[map.fights[0]].row;   // the game's maps: no R&D before the first Manager (few Powers yet to work on)
    const fillers = shuffled(r, Object.keys(N).filter(id => (N[id].kind === 'merchant' || N[id].kind === 'breakroom') && !(late && N[id].row < fight1)));
    // the commoner filler goes first, so R&D thins whichever service the map holds most of
    fillers.sort((a, b) => count(N[b].kind) - count(N[a].kind));
    let placed = 0;
    for (const id of fillers) { if (placed >= rndWant) break; if (tryKind(id, 'rnd')) placed++; }
    let lounge = null;
    if (o.lounge !== false) {
      // early (before the second fight row; where a run opens with Assignments only, in the first gap that holds side stops), with forks still ahead, beside another way on from every stop before it
      const fr = map.fightRows.map(row => N[row[0]].row), limit = map.rules && map.rules.sideAfter ? fr[Math.min(map.rules.sideAfter, fr.length - 1)] : fr.length > 1 ? fr[1] : fr[0];
      const cands = Object.keys(N).filter(id => (N[id].kind === 'merchant' || N[id].kind === 'breakroom') && N[id].row < limit &&
        fr.filter(x => x > N[id].row).length >= 3 && P[id].length && P[id].every(p => p !== map.start && !FIGHT[N[p].kind] && N[p].next.length >= 2));
      cands.sort((a, b) => N[a].row - N[b].row || N[a].lane - N[b].lane);
      for (const id of cands) if (tryKind(id, 'lounge')) { lounge = id; break; }
      // otherwise a Lounge beside a service: a new Node next to it, from one of the same stops and on to the same places, so every
      // path count stays as it was and the stop before it keeps its other way on
      if (!lounge) {
        const near = Object.keys(N).filter(id => (SERVICES.indexOf(N[id].kind) >= 0 || (late && N[id].kind === 'mystery')) && N[id].row < limit && fr.filter(x => x > N[id].row).length >= 3 && map.rows[N[id].row].length < LANES.max)
          .sort((a, b) => N[a].row - N[b].row || N[a].lane - N[b].lane);
        for (const sid of near) {
          const S = N[sid], p = P[sid].find(q => q !== map.start && !FIGHT[N[q].kind]);
          if (!p) continue;
          const row = map.rows[S.row], id = 'n' + S.row + '.L', at = row.indexOf(sid) + 1;
          const L = { id, row: S.row, lane: at, kind: 'lounge', next: S.next.slice(), seed: hash(map.seed + ':' + id) };
          const keep = { row: row.slice(), pn: N[p].next.slice() };
          N[id] = L; row.splice(at, 0, id); row.forEach((x, i) => { N[x].lane = i; });
          N[p].next.splice(N[p].next.indexOf(sid) + 1, 0, id);
          map.sig = signature(map);
          if (validate(map).ok) { lounge = id; break; }
          delete N[id]; map.rows[S.row] = keep.row; keep.row.forEach((x, i) => { N[x].lane = i; }); N[p].next = keep.pn;
        }
      }
    }
    map.sig = signature(map);
    map.extras = { rnd: placed, lounge };
    return map;
  }
  // a node is settled, or on offer now, when it sits at or before the row after where the run stands; restructuring never touches those
  function settledRow(map, run) { const here = run.cur || run.at; return map.nodes[here].row + 1; }
  // Corporate Restructuring: one change to a future route option. mod: { k: 'zone' | 'service' | 'boss', id, to }
  //   zone     an Assignment works another zone (its Rooms stay)      service  a service Node becomes another service (never a Lounge)
  //   boss     a Manager or Director row's opponent becomes one from the roster no map path meets yet
  // The result must pass every map rule (paths, counts, forks, depths, repeats). opts.checks: extra guards from later systems (pending
  // events, secret links): each (map, run, mod) -> '' or why. Returns { ok, map, run, why }. The map and run are signed again together.
  function restructure(map, run, mod, opts) {
    const o = opts || {}, N = map.nodes, n = mod && N[mod.id];
    if (!n) return { ok: false, why: 'no such Node' };
    if (run.end) return { ok: false, why: 'the run is over' };
    const floor = settledRow(map, run);
    if (n.row <= floor || run.done.indexOf(mod.id) >= 0 || run.cur === mod.id) return { ok: false, why: 'that Node is settled or already on offer' };
    // Task 15's secret overlay: a Node a secret leads to, from or past (or replaces) is left alone, so every secret keeps its link
    if (map.sx && JSON.stringify([map.sx.nodes, map.sx.edges, map.sx.replace, map.sx.puzzles]).indexOf('"' + mod.id + '"') >= 0) return { ok: false, why: 'a secret depends on that Node' };
    const m2 = clone(map), t = m2.nodes[mod.id], C = o.catalog || GAME_CATALOG;
    let from;
    if (mod.k === 'zone') {
      if (t.kind !== 'stretch' || C.zones.indexOf(mod.to) < 0 || t.zone === mod.to) return { ok: false, why: 'not a zone change' };
      from = t.zone; t.zone = mod.to;
    } else if (mod.k === 'service') {
      if (SERVICES.indexOf(t.kind) < 0 || SERVICES.indexOf(mod.to) < 0 || t.kind === mod.to) return { ok: false, why: 'not a service change' };
      from = t.kind; t.kind = mod.to;
    } else if (mod.k === 'boss') {
      if (t.kind !== 'mini' && t.kind !== 'main') return { ok: false, why: 'not a Manager or Director' };
      const pool = t.kind === 'mini' ? C.minis : C.mains.concat(corpOf(C));
      if (pool.indexOf(mod.to) < 0 || Object.keys(m2.nodes).some(id => m2.nodes[id].kind === t.kind && m2.nodes[id].boss === mod.to)) return { ok: false, why: 'that opponent is not free' };
      from = t.boss; t.boss = mod.to;
    } else return { ok: false, why: 'unknown restructuring' };
    m2.sig = signature(m2);
    const v = validate(m2, { allowKinds: o.allowKinds });
    if (!v.ok) return { ok: false, why: v.errors[0] };
    for (const g of o.checks || []) { const why = g(m2, run, mod); if (why) return { ok: false, why }; }
    if (!m2.sig0) m2.sig0 = map.sig0 || map.sig;
    m2.mods = (Array.isArray(map.mods) ? map.mods : []).concat([{ k: mod.k, id: mod.id, from, to: mod.to, row: floor - 1, rev: run.rev }]);
    const r2 = clone(run); r2.sig = m2.sig;
    return { ok: true, map: m2, run: r2, mod: m2.mods[m2.mods.length - 1] };
  }
  // up to three restructurings on offer, one of each kind where the map allows, drawn by seed; each already checked
  function restructureOptions(map, run, opts) {
    const o = opts || {}, N = map.nodes, C = o.catalog || GAME_CATALOG, r = rng(u32(o.seed) ^ 0x5EC7A11), floor = settledRow(map, run);
    const ahead = reach(map, run.cur || run.at), out = [];
    const future = shuffled(r, Object.keys(N).filter(id => N[id].row > floor && ahead.has(id))).sort((a, b) => N[a].row - N[b].row);
    const tries = {
      zone: () => { for (const id of future) if (N[id].kind === 'stretch') for (const z of shuffled(r, C.zones)) if (z !== N[id].zone) { const x = restructure(map, run, { k: 'zone', id, to: z }, o); if (x.ok) return { k: 'zone', id, from: N[id].zone, to: z }; } return null; },
      service: () => { for (const id of future) if (SERVICES.indexOf(N[id].kind) >= 0) for (const k of shuffled(r, SERVICES)) if (k !== N[id].kind) { const x = restructure(map, run, { k: 'service', id, to: k }, o); if (x.ok) return { k: 'service', id, from: N[id].kind, to: k }; } return null; },
      boss: () => { for (const id of future) if (N[id].kind === 'mini' || N[id].kind === 'main') { const pool = N[id].kind === 'mini' ? C.minis : C.mains.concat(corpOf(C)); for (const b of shuffled(r, pool)) { const x = restructure(map, run, { k: 'boss', id, to: b }, o); if (x.ok) return { k: 'boss', id, from: N[id].boss, to: b, tier: N[id].kind }; } } return null; }
    };
    for (const k of ['zone', 'service', 'boss']) { const x = tries[k](); if (x) out.push(Object.assign(x, { row: N[x.id].row })); }
    return out;
  }
  // what lies ahead of a node, for Insider Information: every node reachable before and including the n-th fight row ahead
  function ahead(map, id, fightRowsAhead) {
    const N = map.nodes, want = fightRowsAhead || 2, out = [];
    let front = N[id] ? N[id].next.slice() : [], rowsSeen = 0;
    const seen = new Set();
    while (front.length && rowsSeen < want) {
      const nx = [];
      for (const t of front) { if (seen.has(t)) continue; seen.add(t); out.push(t); }
      if (front.some(t => FIGHT[N[t].kind])) rowsSeen++;
      if (rowsSeen >= want) break;
      for (const t of front) for (const x of N[t].next) if (!seen.has(x) && nx.indexOf(x) < 0) nx.push(x);
      front = nx;
    }
    return out.sort((a, b) => N[a].row - N[b].row || N[a].lane - N[b].lane);
  }

  /* ----- a run on a map: choose, play, finish, settle rewards, end ----- */
  function start(opts) {
    const o = opts || {};
    check(typeof o.runId === 'string' && o.runId, 'a run needs an id');
    const map = generate(o);
    if (o.extras) extras(map, o.extras === true ? {} : o.extras);
    const v = validate(map, { allowKinds: o.allowKinds });
    check(v.ok, 'generated map failed: ' + v.errors.join('; '));
    const run = { v: VERSION, runId: o.runId, map: map.id, sig: map.sig, bracket: Object.assign({}, map.bracket), practice: !!o.practice,
      at: map.start, cur: null, rev: 0, done: [], owed: [], paid: [], end: null };
    return { map, run };
  }
  /* ----- the secret overlay (Task 15, secrets.js): map.sx holds hidden Nodes and secret edges outside the ordinary rows; run.sx holds
     what this run has revealed (open), the Assignments a shortcut skipped and the zones a Hidden Replacement changed. Without map.sx
     every function below behaves exactly as before. ----- */
  function nodeOf(map, id) { return (map.nodes && map.nodes[id]) || (map.sx && map.sx.nodes && map.sx.nodes[id]) || null; }
  function secretEdges(map, run, id) {
    const sx = map.sx, open = run && run.sx && Array.isArray(run.sx.open) ? run.sx.open : null;
    return sx && open ? sx.edges.filter(e => e.from === id && open.indexOf(e.sid) >= 0) : [];
  }
  // where a run may go from a node: its ordinary links, then the secret edges it has revealed
  function exits(map, run, id) {
    const n = nodeOf(map, id); if (!n) return [];
    const out = n.next.slice();
    for (const e of secretEdges(map, run, id)) if (out.indexOf(e.to) < 0) out.push(e.to);
    return out;
  }
  function choices(map, run) {
    if (run.end || run.cur) return [];
    return exits(map, run, run.at).map(id => nodeOf(map, id));
  }
  // the stops reachable from a node (not counting the node)
  function reach(map, id) {
    const out = new Set(), n0 = nodeOf(map, id), stack = n0 ? n0.next.slice() : [];
    while (stack.length) { const t = stack.pop(); if (out.has(t)) continue; out.add(t); nodeOf(map, t).next.forEach(x => stack.push(x)); }
    return out;
  }
  // the next fight row's opponents still reachable from a node (from a fight: the ones after it)
  function fightsFrom(map, id) {
    const N = map.nodes, n0 = nodeOf(map, id); let front = n0 ? n0.next.slice() : [];
    const seen = new Set(front);
    while (front.length) {
      const f = front.filter(t => FIGHT[N[t].kind]);
      if (f.length) return f.map(t => N[t]);
      const nx = []; for (const x of front) for (const t of N[x].next) if (!seen.has(t)) { seen.add(t); nx.push(t); }
      front = nx;
    }
    return [];
  }
  // where the run stands: the opponents of the next fight it can still reach (the current one, during a fight)
  function nextFights(map, run) {
    if (run.end) return [];
    const N = map.nodes;
    if (run.cur && N[run.cur] && FIGHT[N[run.cur].kind]) return [N[run.cur]];
    return fightsFrom(map, run.cur || run.at);
  }
  function nextFight(map, run) { const f = nextFights(map, run); return f.length ? f[0] : null; }
  // stretches and fights met before each stop: the run's depth there, the same on every path (validate checks it)
  function depths(map) {
    const N = map.nodes, d = {}; d[map.start] = 0;
    for (const row of map.rows) for (const id of row) for (const t of N[id].next) if (d[t] === undefined) d[t] = d[id] + (N[id].kind === 'stretch' || FIGHT[N[id].kind] ? 1 : 0);
    return d;
  }
  // what a stop holds and where it leads, before it is chosen: its name, tier, zone and Profession, opponent, depth (danger) and the
  // opponents of the next fight it can reach
  function preview(map, id) {
    const n = nodeOf(map, id); if (!n) return null;
    const B = map.bracket;
    return { id, kind: n.kind, term: term(n.kind), tier: tierOf(n.kind), zone: n.zone ? zoneInfo(n.zone) : null, rooms: n.len || null,
      boss: n.boss || null, home: n.boss && FIGHT[n.kind] && n.kind !== 'chairman' ? zoneInfo(n.boss) : null,
      depth: map.nodes[id] ? depths(map)[id] : n.depth, of: B.stretches + B.fights, secret: n.sid || null, next: n.next.slice(), fights: fightsFrom(map, id).map(f => f.id) };
  }
  // non-combat Nodes (the merchant, and later services): how many the map generated, how many are still reachable from where the run
  // stands (from the start without a run) and how many were visited. The three are counted apart
  function services(map, run) {
    const N = map.nodes, out = {}, done = new Set(run ? run.done : []);
    const ahead = reach(map, run ? (run.cur || run.at) : map.start);
    if (run && run.cur) ahead.add(run.cur);
    for (const id in N) {
      const k = N[id].kind; if (k === 'start' || k === 'stretch' || FIGHT[k]) continue;
      const o = out[k] || (out[k] = { generated: 0, reachable: 0, visited: 0 });
      o.generated++; if (ahead.has(id)) o.reachable++; if (done.has(id)) o.visited++;
    }
    // hidden Nodes (Task 15) counted apart: generated on the map, revealed this run, still reachable (revealed, host ahead) and visited
    if (map.sx) for (const id in map.sx.nodes) {
      const n = map.sx.nodes[id], o = (out.hidden || (out.hidden = {}))[n.kind] || (out.hidden[n.kind] = { generated: 0, revealed: 0, reachable: 0, visited: 0 });
      const open = !!(run && run.sx && run.sx.open.indexOf(n.sid) >= 0), here = run ? (run.cur || run.at) : map.start;
      o.generated++; if (open) o.revealed++; if (done.has(id)) o.visited++;
      if (open && !done.has(id) && (n.host === here || ahead.has(n.host))) o.reachable++;
    }
    return out;
  }
  // the opponents a map offers by tier, against the roster; rows with one opponent where branching wanted more are a roster shortage
  function roster(map, catalog) {
    const C = catalog || GAME_CATALOG, N = map.nodes, rowsOf = k => (map.fightRows || map.fights.map(id => [id])).filter(r => N[r[0]].kind === k);
    const tier = (k, pool) => { const R = rowsOf(k); return { rows: R.length, widths: R.map(r => r.length), opponents: R.reduce((a, r) => a + r.length, 0), pool,
      single: R.filter(r => r.length === 1).length, professionZones: R.reduce((a, r) => a + r.filter(id => !!(WORLD.zones[N[id].boss] || {}).profession).length, 0) }; };
    const out = { mini: tier('mini', C.minis.length), main: tier('main', C.mains.length + corpOf(C).length), corporate: corpOf(C).length, shortages: [] };
    if (out.mini.single) out.shortages.push(out.mini.single + ' Manager row(s) offer one opponent: the roster holds ' + C.minis.length + ' Managers for ' + out.mini.rows + ' rows');
    if (!out.corporate) out.shortages.push('no corporate Directors in the roster: every Director comes from a zone');
    return out;
  }
  function choose(map, run, id, rev) {
    check(!run.end, 'the run is over');
    check(rev === run.rev, 'stale choice');
    check(!run.cur, 'finish the current stop first');
    check(exits(map, run, run.at).indexOf(id) >= 0, 'not a choice from here');
    const s = clone(run); s.cur = id; s.rev++;
    // an Assignment shortcut: the Assignment it passes is recorded as skipped (never cleared, never paid)
    if (nodeOf(map, run.at).next.indexOf(id) < 0) for (const e of secretEdges(map, run, run.at)) if (e.to === id) for (const k of e.skip) if (s.sx.skipped.indexOf(k) < 0) s.sx.skipped.push(k);
    return s;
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
    if (nodeOf(map, id).kind === 'chairman' && res.won !== false) s.end = 'win';
    return s;
  }
  // a reward a stop pays while it is played (a fight's payout, a Room's), under the same keys as finish's: owed from now until settled once.
  // The game owes each payout as it happens and settles it when the save holds it, so a resumed run knows what is still owed and a replayed
  // claim finds it already paid (Audit 2 06.21)
  function owe(run, id, names) {
    check(run.cur === id || run.done.indexOf(id) >= 0, 'that stop was not played');
    const s = clone(run); let added = 0;
    for (const name of names || []) { const key = s.runId + ':' + id + ':' + name; if (s.owed.indexOf(key) < 0 && s.paid.indexOf(key) < 0) { s.owed.push(key); added++; } }
    return { run: s, added };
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
  const STOP_OF = { stretch: 'stretch', merchant: 'merchant', breakroom: 'break', mystery: 'mystery', rnd: 'rnd', lounge: 'lounge', mini: 'mini', main: 'boss', chairman: 'chair', lostfound: 'lostfound', detour: 'detour' };
  function toRoute(map) {
    const ids = [], at = {};
    map.rows.slice(1).forEach(row => row.forEach(id => { at[id] = ids.length; ids.push(id); }));
    const stops = ids.map(id => {
      const n = map.nodes[id], t = STOP_OF[n.kind];
      check(t, 'the game has no stop for ' + n.kind);
      const s = { t, id, seed: n.seed };   // the seed binds the stop's content (a Closet's stock, a Break Room's menu) to its node
      if (t === 'stretch') { s.z = n.zone; s.n = n.len; }
      if (t === 'mini' || t === 'boss') s.z = n.boss;
      if (t !== 'chair') s.next = n.next.map(x => at[x]);
      return s;
    });
    // Task 15: hidden Nodes go after every ordinary stop (marked sec), so ordinary indices never move; each stop lists its secret
    // edges in sx (taken only once revealed). The ordinary next lists stay as they were
    if (map.sx) {
      for (const id in map.sx.nodes) { at[id] = ids.length; ids.push(id); }
      for (const id in map.sx.nodes) {
        const n = map.sx.nodes[id], t = STOP_OF[n.kind];
        check(t, 'the game has no stop for ' + n.kind);
        const s = { t, id, seed: n.seed, sec: n.sid, next: n.next.map(x => at[x]) };
        if (t === 'detour') { s.z = n.zone; s.n = n.len; }
        stops.push(s);
      }
      for (const e of map.sx.edges) {
        const i = at[e.from];
        if (i === undefined) continue;   // the start hosts no secret edge
        const s = stops[i]; (s.sx || (s.sx = [])).push({ to: at[e.to], sid: e.sid, form: e.form, skip: e.skip.map(x => at[x]) });
      }
    }
    const B = map.bracket;
    return { stops, first: map.nodes[map.start].next.map(x => at[x]), len: B.stretches + B.fights, hub: true, map: map.id };
  }
  // the map node behind a stop index, and back
  function nodeOfStop(route, i) { const s = route && route.stops[i]; return s ? s.id : null; }

  /* ----- the game side: a map run inside the game's route (g.route.cm = { map, run }) ----- */
  function forGame(o) {
    check(o && typeof o.runId === 'string' && o.runId, 'a run needs an id');
    const seed = o.seed !== undefined ? u32(o.seed) : hash('map:' + o.runId);
    const fillers = (o.fillers || GAME_FILLERS).filter(k => !o.shared || SOLO_ONLY.indexOf(k) < 0);   // shared: a co-op or online map (Task 13)
    const s = start({ seed, wins: o.wins, runId: o.runId, fillers, extras: o.extras === undefined ? true : o.extras, closet: o.closet === undefined ? GAME_CLOSET : o.closet });
    // Task 15: o.secrets(map) -> { sx, open } lays the secret overlay (from the map alone) and the secrets this run opens on arrival
    if (typeof o.secrets === 'function') {
      const P = o.secrets(s.map) || {};
      if (P.sx) { s.map.sx = P.sx; s.run.sx = { open: (P.open || []).slice(), skipped: [], repl: {}, solved: {} }; }
    }
    const R = toRoute(s.map); R.cm = { map: s.map, run: s.run };
    return R;
  }
  // stop i is entered: refused (throws) unless it is a choice from where the run stands
  // from: the node whose door offered stop i; a door left over from an earlier position is stale and refused.
  // Audit 2 06.22/08.06: from may also be the door's whole offer, { at, rev, sig }: the node, the run revision the choice was offered for
  // (doors offered while a stop is still being played expect the revision after it settles) and the map's layout signature. A door
  // offered before another choice, a settle or a Restructuring is refused, never quietly re-read against the current revision
  function enterStop(cm, route, i, from) {
    const id = nodeOfStop(route, i); check(id, 'no stop ' + i);
    const f = from !== null && typeof from === 'object' ? from : { at: from };
    if (f.at !== undefined && f.at !== null) check(f.at === cm.run.at, 'stale door');
    if (f.sig !== undefined && f.sig !== null) check(f.sig === cm.map.sig, 'stale layout');
    return { map: cm.map, run: choose(cm.map, cm.run, id, Number.isInteger(f.rev) ? f.rev : cm.run.rev) };
  }
  // the offer a door carries (see enterStop): where it was offered, the revision it is good for and the layout it was read from
  function offer(cm) { const r = cm.run; return { at: r.cur || r.at, rev: r.rev + (r.cur ? 1 : 0), sig: cm.map.sig || null }; }
  // stop i is finished: recorded once; a repeat, or a stop never entered, changes nothing
  function settleStop(cm, route, i, won) { const id = nodeOfStop(route, i); if (!id || cm.run.cur !== id) return cm; return { map: cm.map, run: finish(cm.map, cm.run, id, { won: won !== false }) }; }
  // a run's result goes into the save once: runs and wins count once per run id, practice never, a win only as 'win'.
  // Audit 2 07.43 (re-audit): ended keeps the newest 64 run ids in full; endH keeps a 9-character fingerprint of every run counted
  // (recovery Y6: every one, uncapped: 10,000 used to let the oldest result count again), so a result replayed long after its id left ended
  // still counts once. A run id still in ended is fingerprinted too as soon as another run is counted, so ids counted by an older build stay
  // covered once they leave ended. The game also joins 'c:' + id here when it closes a run (index.html wkCloseRun): nothing of a closed run settles again
  const END_H = 9;
  function endHash(id) {
    let a = 0x811c9dc5, b = 0x01000193 ^ 0x5bd1e995;
    for (let i = 0; i < id.length; i++) { const c = id.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ c, 0x5bd1e995); b ^= b >>> 15; }
    return ((a >>> 0) * 1024 + ((b >>> 0) & 1023)).toString(36).padStart(END_H, '0');
  }
  function endHList(t) {
    if (typeof t !== 'string' || !/^[0-9a-z]*$/.test(t)) return [];
    const out = []; for (let i = 0; i + END_H <= t.length; i += END_H) out.push(t.slice(i, i + END_H));
    return out;
  }
  // join two fingerprint lists (each only grows), oldest first. Recovery Y6: no cap; parsed copies of the newest lists are kept, so a few
  // fingerprints added to a long list cost a lookup, not a rebuild
  const EH = new Map();
  function endHSet(t) { const k = typeof t === 'string' ? t : ''; let s = EH.get(k); if (!s) { s = new Set(endHList(k)); EH.set(k, s); if (EH.size > 6) EH.delete(EH.keys().next().value); } return s; }
  function endHas(t, id) { return typeof id === 'string' && !!id && endHSet(t).has(endHash(id)); }
  function endHJoin(a, b) {
    const A = typeof a === 'string' ? a : '', B = endHList(b);
    if (A.length % END_H === 0 && B.length <= 64 && /^[0-9a-z]*$/.test(A)) { const s = endHSet(A), add = new Set(); let out = A; for (const h of B) if (!s.has(h) && !add.has(h)) { add.add(h); out += h; } return out; }
    const seen = new Set(), out = [];
    for (const h of endHList(A).concat(B)) if (!seen.has(h)) { seen.add(h); out.push(h); }
    return out.join('');
  }
  // Audit 2 follow-up X2: every run id in ended has its fingerprint in endH before any id can leave ended. A save from an older build
  // brings ids with no fingerprints (and a merged list can hold more than 64): all of them are fingerprinted first, then the list is cut,
  // so an id that was in the save is never forgotten (it used to be cut before it was fingerprinted). Fingerprints of ids sealed this way
  // go in front (older than any counted since). Used by recordEnd and by the game wherever a save's ended list is read or joined
  function endSeal(ended, endH) {
    const ids = (Array.isArray(ended) ? ended : []).filter((x, i, l) => typeof x === 'string' && x && l.indexOf(x) === i);
    const known = new Set(endHSet(endH)); let add = '';
    for (const id of ids) { const h = endHash(id); if (!known.has(h)) { known.add(h); add += h; } }
    return { ended: ids.slice(-64), endH: add ? endHJoin(add, endH) : endHJoin(endH, '') };
  }
  function recordEnd(saveData, run) {
    const d = saveData || {}, sealed = endSeal(d.ended, d.endH);
    const S = { runs: confirmedWins(d.runs), wins: confirmedWins(d.wins), ended: sealed.ended, endH: sealed.endH };
    if (!run || typeof run.runId !== 'string' || !run.runId || run.practice || !run.end || S.ended.indexOf(run.runId) >= 0 || endHas(S.endH, run.runId)) return { save: S, counted: false, won: false };
    const won = run.end === 'win';
    S.runs++; if (won) S.wins++;
    S.ended.push(run.runId); if (S.ended.length > 64) S.ended.splice(0, S.ended.length - 64);
    S.endH = endHJoin(S.endH, endHash(run.runId));
    return { save: S, counted: true, won };
  }

  /* ----- how much of the map a player sees (V, Dec 23): the path taken, where the run stands and the next SIGHT steps with their links.
     sight -> { ids: every stop shown, dist: steps ahead of the run's place, top: the last row shown, more: shown stops the route goes on from }.
     It only reads. The route, its seed, the saves and the choices never depend on it ----- */
  const SIGHT = 3;
  function sight(map, run, steps) {
    const n = steps === undefined ? SIGHT : steps, here = run.cur || run.at, dist = {}, ids = new Set([map.start].concat(run.done, [here])), more = new Set();
    dist[here] = 0; let front = [here];
    for (let d = 1; d <= n && front.length; d++) { const nx = []; for (const id of front) for (const t of exits(map, run, id)) if (dist[t] === undefined) { dist[t] = d; ids.add(t); nx.push(t); } front = nx; }
    if (n > 0) for (const id of front) if (nodeOf(map, id).next.length) more.add(id);
    let top = 0; for (const id of ids) top = Math.max(top, Math.ceil(nodeOf(map, id).row));
    return { n, ids, dist, top, more };
  }
  // is the link a > b drawn? (its first stop is fewer than SIGHT steps ahead; the path taken is drawn apart)
  function linkSeen(V, a, b) { return V.dist[a] !== undefined && V.dist[a] < V.n && V.dist[b] !== undefined; }

  /* ----- drawing: an SVG of the map, start at the bottom, the Chairman at the top -----
     look(node) -> { color, name } from the game; the run marks what is done, where you are and what you can take next.
     steps: draw only what the run may see (sight); without it, the whole map */
  const GLYPH = { start: '\u2022', merchant: '$', breakroom: 'B', mystery: '?', rnd: 'R', lounge: 'E', mini: 'M', main: 'D', chairman: 'C', lostfound: 'L', detour: '~' };
  function esc(t) { return String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  function svg(map, run, look, steps) {
    const V = steps && run ? sight(map, run, steps) : null, rows = V ? map.rows.slice(0, V.top + 1) : map.rows, see = id => !V || V.ids.has(id);
    const W = 300, RH = 44, P = 22, H = svgH(map, V), N = map.nodes;
    const pos = {};
    rows.forEach((row, i) => row.forEach((id, k) => { pos[id] = { x: Math.round(W * (k + 1) / (row.length + 1)), y: H - P - i * RH }; }));
    const done = new Set(run ? run.done : []), here = run ? (run.cur || run.at) : map.start;
    const ahead = new Set([here]);   // stops still reachable from where you are
    const hn = nodeOf(map, here); if (hn && !N[here]) hn.next.forEach(t => ahead.add(t));
    for (let i = Math.ceil(hn ? hn.row : 0); i < map.rows.length; i++) for (const id of map.rows[i]) if (ahead.has(id)) N[id].next.forEach(t => ahead.add(t));
    const open = run && !run.cur && !run.end ? new Set(exits(map, run, run.at)) : new Set();
    const walked = new Set(); { let prev = map.start; for (const id of (run ? run.done.concat(run.cur ? [run.cur] : []) : [])) { walked.add(prev + '>' + id); prev = id; } }
    const drawn = (a, b) => !V || walked.has(a + '>' + b) || linkSeen(V, a, b);
    let lines = '', dots = '';
    // Task 15: the secrets this run has revealed, dashed: hidden Nodes between their host and the row they lead to
    const sxOpen = map.sx && run && run.sx ? run.sx.open : [], shown = [];
    if (map.sx) for (const id in map.sx.nodes) {
      const n = map.sx.nodes[id]; if (sxOpen.indexOf(n.sid) < 0 || !see(id)) continue;
      const a = pos[n.host] || pos[map.start], b = pos[n.next[0]] || { x: a.x, y: a.y - RH };
      pos[id] = { x: Math.round(Math.max(14, Math.min(W - 14, a.x + (b.x >= a.x ? -26 : 26)))), y: Math.round((a.y + b.y) / 2) };
      shown.push(id);
    }
    const secLine = (a, b, w) => '<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '" stroke="#ffd166" stroke-opacity="' + (w ? 0.95 : 0.6) + '" stroke-width="2" stroke-dasharray="4 3"/>';
    if (map.sx) for (const e of map.sx.edges) if (sxOpen.indexOf(e.sid) >= 0 && pos[e.from] && pos[e.to] && drawn(e.from, e.to)) lines += secLine(pos[e.from], pos[e.to], walked.has(e.from + '>' + e.to));
    for (const id of shown) for (const t of map.sx.nodes[id].next) if (pos[t] && drawn(id, t)) lines += secLine(pos[id], pos[t], walked.has(id + '>' + t));
    for (const id of shown) {
      const n = map.sx.nodes[id], p = pos[id], L = (look && look(n)) || {}, col = L.color || '#ffd166', isHere = id === here, isOpen = open.has(id);
      dots += '<g class="cmn sec" data-id="' + id + '">' + (isHere ? '<circle cx="' + p.x + '" cy="' + p.y + '" r="15" fill="none" stroke="#ffffff" stroke-width="2.5"/>' : '') +
        '<circle cx="' + p.x + '" cy="' + p.y + '" r="10" fill="' + (done.has(id) || isHere ? col : '#1a1626') + '" stroke="' + col + '" stroke-width="' + (isOpen ? 4 : 2) + '" stroke-dasharray="3 2"/>' +
        '<text x="' + p.x + '" y="' + (p.y + 4.5) + '" text-anchor="middle" font-size="12" font-weight="800" fill="' + (done.has(id) || isHere ? '#1a1626' : col) + '">' + esc(GLYPH[n.kind] || '?') + '</text><title>' + esc(L.name || n.kind) + '</title></g>';
    }
    for (const row of rows) for (const id of row) for (const t of N[id].next) {
      if (!see(id) || !drawn(id, t)) continue;
      const a = pos[id], b = pos[t], w = walked.has(id + '>' + t), live = ahead.has(id) && ahead.has(t) && !done.has(t);
      lines += '<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '" stroke="' + (w ? '#ffffff' : '#ffffff') + '" stroke-opacity="' + (w ? 0.9 : live ? 0.35 : 0.1) + '" stroke-width="' + (w ? 3 : 2) + '"/>';
    }
    if (V) for (const id of V.more) for (let k = 0; k < 3; k++) dots += '<circle class="go" cx="' + pos[id].x + '" cy="' + (pos[id].y - 21 - k * 7) + '" r="2" fill="#ffffff" fill-opacity="' + [0.5, 0.28, 0.12][k] + '"/>';   // the route goes on
    for (const row of rows) for (const id of row) {
      if (!see(id)) continue;
      const n0 = N[id], rz = run && run.sx && run.sx.repl && run.sx.repl[id], n = rz ? Object.assign({}, n0, { zone: rz, replaced: n0.zone }) : n0;
      const p = pos[id], L = (look && look(n)) || {}, col = L.color || '#9ffcff', big = !!FIGHT[n.kind] || n.kind === 'start';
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
  function svgH(map, V) { return 44 + 44 * (V ? V.top : map.rows.length - 1) + (V && V.more.size ? 22 : 0); }
  function svgY(map, id, run, steps) { const n = nodeOf(map, id); return n ? svgH(map, steps && run ? sight(map, run, steps) : null) - 22 - n.row * 44 : 0; }

  /* ----- saving and resuming ----- */
  function save(map, run) { return JSON.stringify({ v: VERSION, map, run }); }
  function resume(text, opts) {
    let d; try { d = typeof text === 'string' ? JSON.parse(text) : clone(text); } catch (e) { fail('save is not readable'); }
    check(d && (d.v === VERSION || d.v === 1) && d.map && d.run, 'save is from another version');
    const map = d.map, run = d.run;
    const v = validate(map, opts); check(v.ok, 'saved map is broken: ' + v.errors.join('; '));
    check(run.map === map.id && run.sig === map.sig, 'saved run belongs to another map');
    check(JSON.stringify(run.bracket) === JSON.stringify(map.bracket), 'saved bracket changed');
    // the finished stops must be one legal path from the start, ending where the run stands
    if (map.sx || run.sx) check(map.sx && run.sx && Array.isArray(run.sx.open) && Array.isArray(run.sx.skipped) && map.sx.map === map.id, 'saved secrets do not match the map');
    let at = map.start;
    for (const id of run.done) { check(exits(map, run, at).indexOf(id) >= 0, 'saved path is not on the map'); at = id; }
    check(at === run.at, 'saved position does not match its path');
    if (run.cur) check(exits(map, run, run.at).indexOf(run.cur) >= 0, 'saved current stop is not a choice from here');
    check(run.owed.every(k => run.paid.indexOf(k) < 0), 'a reward is both owed and paid');
    if (run.end === 'win') check(nodeOf(map, run.at).kind === 'chairman', 'saved win without the Chairman');
    // Task 12: every restructuring touched only Nodes beyond the choices on offer when it was made
    for (const m of Array.isArray(map.mods) ? map.mods : []) check(m && map.nodes[m.id] && map.nodes[m.id].row > m.row + 1, 'a restructuring touched a settled Node');
    return { map, run };
  }

  return { VERSION, BRACKETS, FORK, LANES, ROOMS, WIDTH, KINDS, GAME_FILLERS, GAME_CLOSET, SOLO_ONLY, ZONES, GAME_CATALOG, WORLD,
    term, tierOf, zoneInfo, career, identity,
    bracketFor, fightOrder, stretchGaps, widthPlan, generate, validate, signature, gapPaths, allPaths, distinctPath, worstRepeat,
    reach, fightsFrom, nextFights, depths, preview, services, roster, nodeOf, exits, offer,
    start, choices, nextFight, choose, finish, owe, settle, lose, credit, save, resume, toRoute, nodeOfStop, forGame, enterStop, settleStop, recordEnd, endHash, endHList, endHJoin, endSeal, endHas, SIGHT, sight, linkSeen, svg, svgY, hash, rng,
    SERVICES, extras, restructure, restructureOptions, ahead };
})();
if (typeof module !== 'undefined') module.exports = CampaignMap;
