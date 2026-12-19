'use strict';
// Optional difficulty from BBI-Planning-3-Handoff.md section 14 (Task 14): Wagers, Overtime and Performance Reviews. Pure data and rules:
// no DOM, no game globals (index.html carries a copy; node --test optional-risk.test.cjs checks the copy).
//   Wager   a personal Room variant: in an eligible ordinary Room you may stake run gold on a challenge the Room can be won with
//           (no hits, a deadline, foes beaten by the Room itself). The stake, the return and what losing costs show before you accept.
//   Overtime an Assignment variant: the same map Node, the same 3 to 5 Rooms, played with that zone's own change, more danger and more
//           pay. The ordinary version stays the default. It opens once the run has finished an Assignment.
//   Review  a Performance Review: an opponent you have beaten before, fought with bespoke changes (patterns, arena, objectives) for
//           extra pay. Only opponents with written changes have one; coverage() lists the rest.
// Combinations (two Wagers in one Room, a Wager inside Overtime) unlock through Discovery, which comes from Tasks 13 and 15: the game
// passes what the profile has discovered. Contradictory risks are refused. Every value marked provisional waits on Phase 4.5.
const OptionalRisk = (() => {
  const VERSION = 1;
  function deepFreeze(o) { Object.values(o).forEach(v => { if (v && typeof v === 'object') deepFreeze(v); }); return Object.freeze(o); }
  const ZONES = Object.freeze(['crawl', 'swarm', 'crucible', 'trials', 'bullet', 'drum', 'plunge', 'vault']);
  const PROVISIONAL = 'provisional, pending Phase 4.5';

  /* ----- Wagers ----- */
  // stake: run gold taken from your own wallet when you accept. ret: run gold paid back to you when you win it (the stake included).
  const WAGERS = deepFreeze({
    flawless: { id: 'flawless', name: 'Spotless', goal: 'Take no hits in this Room.', stake: 10, ret: 25, tags: ['nohit'] },
    deadline: { id: 'deadline', name: 'Deadline', goal: 'Clear this Room in {t} seconds or less.', stake: 10, ret: 22, tags: ['clock'] },
    hazard: { id: 'hazard', name: 'Workplace Hazard', goal: 'Let the Room itself beat {n} foes: traps, fire, pits, live water, blasts.', stake: 10, ret: 22, tags: ['env'], n: 3 }
  });
  const WAGER_ORDER = Object.freeze(['flawless', 'deadline', 'hazard']);
  const MAX_WAGERS = 2;
  // Room designs: zone:design for a zone's three Rooms, crawl:kind for the Crawl's. What each design allows:
  //   deadline  seconds (provisional), or null where the Room ends on its own clock (survive) or its pace is untested (the Plunge's falls)
  //   flawless  false where the Room's own goal is already "take no hits" (Trial Halls' Spotless Trial)
  //   hazard    true only where the Room's traps, fire, pits and blasts beat foes, and that is not already the Room's goal
  const ROOMS = deepFreeze({
    'crawl:brawl': { deadline: 45 }, 'crawl:hold': { deadline: null }, 'crawl:storm': { deadline: 50 },
    'bullet:0': { deadline: 40 }, 'bullet:1': { deadline: 40 }, 'bullet:2': { deadline: 32 },
    'drum:0': { deadline: 32 }, 'drum:1': { deadline: 30 }, 'drum:2': { deadline: null },
    'plunge:0': { deadline: null }, 'plunge:1': { deadline: null }, 'plunge:2': { deadline: null },
    'swarm:0': { deadline: null }, 'swarm:1': { deadline: 28 }, 'swarm:2': { deadline: 25 },
    'trials:0': { deadline: 35 }, 'trials:1': { deadline: 35, flawless: false }, 'trials:2': { deadline: 35 },
    'crucible:0': { deadline: 40, hazard: true }, 'crucible:1': { deadline: 45 }, 'crucible:2': { deadline: 40, hazard: true },
    'vault:0': { deadline: 90, hazard: true }, 'vault:1': { deadline: 90, hazard: true }, 'vault:2': { deadline: 90, hazard: true }
  });
  // why an objective is not offered in a Room
  const HELD = Object.freeze({ notRoom: 'not an ordinary Room', clock: 'this Room ends on its own clock', pace: 'no tested pace for this Room',
    already: 'the Room already asks for it', noEnv: 'nothing in this Room beats foes', twoClocks: 'Overtime already puts this Room on a clock' });

  // ctx: { zone, design (0 to 2) | kind ('brawl', 'hold', 'storm' in the Crawl), mini, boss, practice, pvp }
  function roomKey(ctx) {
    const c = ctx || {};
    if (!c.zone) return null;
    const k = c.zone + ':' + (c.zone === 'crawl' ? c.kind : c.design);
    return ROOMS[k] ? k : null;
  }
  function roomOk(ctx) { const c = ctx || {}; return !!roomKey(c) && !c.mini && !c.boss && !c.practice && !c.pvp; }
  function fill(text, o) { return text.replace('{t}', o.t).replace('{n}', o.n); }
  function wagerCard(id, R) {
    const W = WAGERS[id], o = { id, name: W.name, stake: W.stake, ret: W.ret, tags: W.tags.slice() };
    if (id === 'deadline') o.t = R.deadline;
    if (id === 'hazard') o.n = W.n;
    o.goal = fill(W.goal, o);
    o.lose = 'Lose: the ' + W.stake + ' gold is gone.';
    o.win = 'Win: ' + W.ret + ' gold back (+' + (W.ret - W.stake) + ').';
    return o;
  }
  // the Wagers this Room can offer: { ok, key, list (cards, in order), held: [{ id, why }] }. overtime: the Overtime rule in force, if any
  function objectives(ctx, overtime) {
    const out = { ok: false, key: roomKey(ctx), list: [], held: [] };
    if (!roomOk(ctx)) { for (const id of WAGER_ORDER) out.held.push({ id, why: HELD.notRoom }); return out; }
    const R = ROOMS[out.key], otTags = overtime && overtime.tags ? overtime.tags : [];
    for (const id of WAGER_ORDER) {
      let why = '';
      if (id === 'flawless' && R.flawless === false) why = HELD.already;
      if (id === 'deadline') { if (R.deadline === null) why = out.key.indexOf('plunge') === 0 ? HELD.pace : HELD.clock; else if (otTags.indexOf('clock') >= 0) why = HELD.twoClocks; }
      if (id === 'hazard' && R.hazard !== true) why = HELD.noEnv;
      if (why) out.held.push({ id, why }); else out.list.push(wagerCard(id, R));
    }
    out.ok = out.list.length > 0;
    return out;
  }

  /* ----- combinations: what stacks, what contradicts, what needs Discovery ----- */
  // Discovery ids that unlock combinations (granted by Tasks 13 and 15's discoveries; none ships in this task)
  const DISCOVERY = deepFreeze({ stack: 'risk:stack', overtime: 'risk:overtime' });
  const EXCLUSIVE = Object.freeze(['clock']);   // two risks with one of these tags contradict (two clocks on one Room)
  // risks: [{ kind: 'wager' | 'overtime' | 'review', id, tags }], disc(id) -> true when the profile has discovered it
  // -> { ok, why, need: the Discovery ids this combination uses }
  function combine(risks, disc) {
    const L = (Array.isArray(risks) ? risks : []).filter(Boolean), has = typeof disc === 'function' ? disc : () => false, need = [];
    const wagers = L.filter(r => r.kind === 'wager'), ot = L.filter(r => r.kind === 'overtime'), rv = L.filter(r => r.kind === 'review');
    if (wagers.length > MAX_WAGERS) return { ok: false, why: 'at most ' + MAX_WAGERS + ' Wagers in one Room', need };
    if (new Set(wagers.map(w => w.id)).size !== wagers.length) return { ok: false, why: 'the same Wager twice', need };
    if (ot.length > 1 || rv.length > 1) return { ok: false, why: 'one Overtime or Review at a time', need };
    if (rv.length && (wagers.length || ot.length)) return { ok: false, why: 'Wagers are made in Rooms, not in management fights', need };
    for (const t of EXCLUSIVE) {
      const with_ = L.filter(r => (r.tags || []).indexOf(t) >= 0);
      if (with_.length > 1) return { ok: false, why: 'contradiction: ' + with_.map(r => r.name || r.id).join(' and ') + (t === 'clock' ? ' both put the Room on a clock' : ' clash'), need };
    }
    if (wagers.length > 1) need.push(DISCOVERY.stack);
    if (ot.length && wagers.length) need.push(DISCOVERY.overtime);
    const missing = need.filter(d => !has(d));
    if (missing.length) return { ok: false, why: 'unlocks through Discovery: ' + missing.join(', '), need };
    return { ok: true, why: '', need };
  }

  /* ----- one hero's Wager in one Room: accept, settle once, void ----- */
  // state: { on: null | { k, ids, stake, cards }, paid: [room keys settled] } (each hero keeps their own)
  function blank() { return { on: null, paid: [] }; }
  function clean(s) {
    const o = blank(); if (!s || typeof s !== 'object') return o;
    if (Array.isArray(s.paid)) o.paid = s.paid.filter(k => typeof k === 'string').slice(-64);
    if (s.on && typeof s.on === 'object' && typeof s.on.k === 'string' && Array.isArray(s.on.ids)) o.on = JSON.parse(JSON.stringify(s.on));
    return o;
  }
  // ctx: the Room (as objectives), plus k (a key unique to this Room in this run), gold (your wallet), overtime, disc
  function accept(state, ids, ctx) {
    const s = clean(state), c = ctx || {}, pick = (Array.isArray(ids) ? ids : [ids]).filter(x => typeof x === 'string');
    const fail = why => ({ ok: false, why, state: s, stake: 0 });
    if (typeof c.k !== 'string' || !c.k) return fail('no Room');
    if (s.on) return fail('a Wager is already on');
    if (s.paid.indexOf(c.k) >= 0) return fail('this Room is settled');
    if (!pick.length) return fail('no Wager chosen');
    const offer = objectives(c, c.overtime);
    const cards = pick.map(id => offer.list.find(o => o.id === id));
    if (cards.some(x => !x)) { const bad = pick.find(id => !offer.list.find(o => o.id === id)); const h = offer.held.find(x => x.id === bad); return fail(h ? h.why : 'not offered here'); }
    const risks = cards.map(x => ({ kind: 'wager', id: x.id, name: x.name, tags: x.tags }));
    if (c.overtime) risks.push({ kind: 'overtime', id: c.overtime.id, name: c.overtime.name, tags: c.overtime.tags || [] });
    const cb = combine(risks, c.disc);
    if (!cb.ok) return fail(cb.why);
    const stake = cards.reduce((a, x) => a + x.stake, 0);
    if (!((c.gold | 0) >= stake)) return fail('the stake is ' + stake + ' gold');
    s.on = { k: c.k, ids: pick.slice(), stake, cards };
    return { ok: true, why: '', state: s, stake };
  }
  // res: { k, won, hits (yours), time (seconds played), env (foes the Room beat) } -> { state, pay, results, settled }
  // A Room settles once: a second call, a stale key or no Wager pays nothing
  function settle(state, res) {
    const s = clean(state), r = res || {};
    if (!s.on || s.on.k !== r.k || s.paid.indexOf(r.k) >= 0) return { state: s, pay: 0, results: [], settled: false };
    const results = s.on.cards.map(x => {
      let ok = !!r.won;
      if (x.id === 'flawless') ok = ok && (r.hits | 0) === 0;
      if (x.id === 'deadline') ok = ok && typeof r.time === 'number' && r.time <= x.t;
      if (x.id === 'hazard') ok = ok && (r.env | 0) >= x.n;
      return { id: x.id, name: x.name, ok, pay: ok ? x.ret : 0 };
    });
    const pay = results.reduce((a, x) => a + x.pay, 0);
    s.paid.push(s.on.k); if (s.paid.length > 64) s.paid.splice(0, s.paid.length - 64);
    s.on = null;
    return { state: s, pay, results, settled: true };
  }
  // the Room was never played to its end (the run ended, the stop was skipped): no completion, the stake comes back once
  function voidRoom(state, k) {
    const s = clean(state);
    if (!s.on || (k !== undefined && s.on.k !== k) || s.paid.indexOf(s.on.k) >= 0) return { state: s, refund: 0, settled: false };
    const refund = s.on.stake; s.paid.push(s.on.k); s.on = null;
    return { state: s, refund, settled: true };
  }

  /* ----- Overtime ----- */
  // the zone's own change (each a real mechanic, read by that zone's code in the game), plus the rules every Overtime shares
  const OVERTIME = deepFreeze({
    crawl: { id: 'crawl.rush', zone: 'crawl', name: 'Rush Hour', change: 'Waves arrive twice as fast.', tags: [] },
    bullet: { id: 'bullet.cover', zone: 'bullet', name: 'Splintering Cover', change: 'Enemy fire breaks flipped tables three times as fast.', tags: [] },
    crucible: { id: 'crucible.dry', zone: 'crucible', name: 'Dry Spell', change: 'Grass catches fire twice as easily.', tags: [] },
    drum: { id: 'drum.tempo', zone: 'drum', name: 'Double Time', change: 'The beat runs 12 BPM faster.', tags: [] },
    plunge: { id: 'plunge.deep', zone: 'plunge', name: 'Deeper Shaft', change: 'Every shaft has one more floor to fall through.', tags: [] },
    swarm: { id: 'swarm.infest', zone: 'swarm', name: 'Infestation', change: 'The swarm spawns 40% more often.', tags: [] },
    trials: { id: 'trials.audit', zone: 'trials', name: 'Armored Audit', change: 'Every guard comes armored: break the armor to stun it.', tags: [] },
    vault: { id: 'vault.lock', zone: 'vault', name: 'Lockdown', change: 'The relic timer runs 120 seconds, not 150.', tags: ['clock'] }
  });
  // shared rules (provisional): foes' health x hp, the danger dial up by heat (one step on the map's 1 to 4 scale), room gold x gold,
  // and one extra pick (an Inspiration or a Mastery) when the Assignment's last Room is won
  const OT = deepFreeze({ hp: 1.15, heat: 0.5, danger: 1, gold: 1.5, gift: 1 });
  function overtimeFor(zone) { return OVERTIME[zone] || null; }
  function hash(str) { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; }
  function rng(seed) { let a = (seed >>> 0) || 0x9e3779b9; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // Assignments met before each Node (the same on every path of a valid map: each gap holds the same number on every path)
  function before(map) {
    const N = map.nodes, d = {}; d[map.start] = 0;
    for (const row of map.rows) for (const id of row) for (const t of N[id].next) if (d[t] === undefined) d[t] = d[id] + (N[id].kind === 'stretch' ? 1 : 0);
    return d;
  }
  // how many Assignments of a map offer Overtime: 1 or 2 in the opening bracket, one more every two brackets (tuning hypothesis)
  function overtimeTarget(map, r) { const b = map.bracket ? map.bracket.index | 0 : 0; return 1 + (r() < 0.5 ? 1 : 0) + Math.floor(b / 2); }
  // the map's Nodes that offer Overtime: Assignments with at least one Assignment before them, spread over different rows,
  // seeded by the map so a resumed run and every co-op phone get the same ones. The map itself is not changed
  function overtimeNodes(map) {
    if (!map || !map.nodes || !Array.isArray(map.rows)) return [];
    const N = map.nodes, d = before(map), r = rng(hash('ot:' + (map.seed >>> 0) + ':' + (map.sig || map.id || '')));
    const cand = [];
    for (const row of map.rows) for (const id of row) if (N[id].kind === 'stretch' && d[id] >= 1 && OVERTIME[N[id].zone]) cand.push(id);
    const want = Math.min(cand.length, overtimeTarget(map, r));
    const pool = cand.slice(), out = [], rows = new Set();
    while (out.length < want && pool.length) {
      const fresh = pool.filter(id => !rows.has(N[id].row)), list = fresh.length ? fresh : pool;
      const id = list[Math.floor(r() * list.length)];
      out.push(id); rows.add(N[id].row); pool.splice(pool.indexOf(id), 1);
    }
    return out.sort((a, b) => N[a].row - N[b].row || N[a].lane - N[b].lane);
  }
  // can Overtime be chosen now: the run has finished at least one Assignment (a skipped one does not count)
  function overtimeOpen(cleared) { return (cleared | 0) >= 1 ? { ok: true, why: '' } : { ok: false, why: 'Overtime opens after your first Assignment' }; }
  // Overtime Nodes generated, still reachable, and visited, counted apart (route: { done: node ids, at, cur }, reach(id) -> Set)
  function overtimeCount(map, run, reach) {
    const ids = overtimeNodes(map), done = new Set(run && run.done ? run.done : []);
    const ahead = run && typeof reach === 'function' ? reach(run.cur || run.at) : null;
    return { generated: ids.length, reachable: ids.filter(id => !ahead || ahead.has(id) || (run && run.cur === id)).length, visited: ids.filter(id => done.has(id)).length, ids };
  }

  /* ----- Performance Reviews ----- */
  // Written only where the changes are bespoke (pattern, arena, objective). A stronger stat line alone is never a Review.
  // pay (provisional): extra shards on the fight's own shard payout (x 1 + shards) and extra run gold (x gold of its usual gold)
  const REVIEWS = deepFreeze({
    'mini:crawl': { id: 'mini:crawl', tier: 'mini', boss: 'crawl', name: 'The Haymaker', kinds: ['arena', 'pattern'],
      changes: ['Arena: no cover to hide behind.', 'Pattern: every slam lands as a line of three circles.'], pay: { shards: 0.25, gold: 0.5 } },
    'main:crawl': { id: 'main:crawl', tier: 'main', boss: 'crawl', name: 'The Belfry Keeper', kinds: ['arena', 'pattern'],
      changes: ['Arena: the four pillars are gone.', 'Pattern: every charge turns at the end and charges again.'], pay: { shards: 0.25, gold: 0.5 } },
    'chair:final': { id: 'chair:final', tier: 'chair', boss: 'final', name: 'The Chairman', kinds: ['pattern'],
      changes: ['Pattern: from phase 2 on he often runs a second zone trick at the same time, as he does in phase 4.'], pay: { shards: 0.25, gold: 0 } }
  });
  const OPPONENTS = deepFreeze({ mini: ZONES.slice(), main: ZONES.slice(), chair: ['final'] });
  const TIER_OF = Object.freeze({ mini: 'mini', main: 'main', boss: 'main', chairman: 'chair', chair: 'chair' });
  // the Review key of an opponent: map kinds (mini, main, chairman) and game stops (mini, boss, chair) both work
  function reviewKey(kind, boss) { const t = TIER_OF[kind]; return t ? t + ':' + (t === 'chair' ? 'final' : boss) : null; }
  // is a Review open: one is written, and this profile has beaten the ordinary version
  function reviewFor(key, book) {
    const R = REVIEWS[key];
    if (!R) return { ok: false, why: 'no Review written for this opponent yet', review: null };
    const B = bookClean(book);
    if (B.beat.indexOf(key) < 0) return { ok: false, why: 'beat the ordinary version first', review: R };
    return { ok: true, why: '', review: R };
  }
  // every opponent by tier, with whether a Review exists and what kind of changes it has
  function coverage() {
    const out = [];
    for (const t of ['mini', 'main', 'chair']) for (const b of OPPONENTS[t]) { const k = t + ':' + b, R = REVIEWS[k]; out.push({ key: k, tier: t, boss: b, review: !!R, kinds: R ? R.kinds.slice() : [] }); }
    return out;
  }

  /* ----- the profile's record: opponents beaten, Reviews won, discoveries for combinations ----- */
  function bookBlank() { return { v: VERSION, beat: [], rv: [], disc: [] }; }
  function bookClean(s) {
    const o = bookBlank(); if (!s || typeof s !== 'object') return o;
    const ids = (a, cap) => (Array.isArray(a) ? a : []).filter(x => typeof x === 'string' && x.length < 48).filter((x, i, l) => l.indexOf(x) === i).slice(-cap);
    o.beat = ids(s.beat, 64); o.rv = ids(s.rv, 64); o.disc = ids(s.disc, 64);
    return o;
  }
  // a save from before this record: Directors from the Workshop's refund marks, the Chief Executive from a recorded victory.
  // Managers were never recorded, so none is invented
  function bookMigrate(meta) {
    const o = bookBlank(), m = meta || {};
    const marks = m.wk && Array.isArray(m.wk.marks) ? m.wk.marks : [];
    for (const z of marks) if (typeof z === 'string' && ZONES.indexOf(z) >= 0) o.beat.push('main:' + z);
    if ((m.wins | 0) > 0) o.beat.push('chair:final');
    o.mig = 1;
    return o;
  }
  // two copies of the record (this device and the account, or a save from another build): entries only grow, so both lists join, in
  // either order (Audit 2 P0, profile erasure)
  function bookMerge(a, b) {
    const A = bookClean(a), B = bookClean(b);
    for (const k of ['beat', 'rv', 'disc']) { for (const x of B[k]) if (A[k].indexOf(x) < 0) A[k].push(x); A[k] = A[k].slice(-64); }
    return A;
  }
  // record an entry once: 'beat:mini:crawl', 'rv:main:crawl' or 'disc:risk:stack'
  function bookAdd(book, entry) {
    const B = bookClean(book), m = /^(beat|rv|disc):(.+)$/.exec(String(entry || ''));
    if (!m) return { book: B, added: false };
    const list = B[m[1]];
    if (list.indexOf(m[2]) >= 0) return { book: B, added: false };
    list.push(m[2]);
    return { book: B, added: true };
  }

  /* ----- run ledger: Overtime and Review pay settles once per Node ----- */
  function payOnce(paid, key) {
    const L = Array.isArray(paid) ? paid.slice() : [];
    if (typeof key !== 'string' || !key || L.indexOf(key) >= 0) return { paid: L, ok: false };
    L.push(key); return { paid: L, ok: true };
  }

  return { VERSION, PROVISIONAL, ZONES, WAGERS, WAGER_ORDER, MAX_WAGERS, ROOMS, HELD, roomKey, roomOk, objectives,
    DISCOVERY, EXCLUSIVE, combine, blank, clean, accept, settle, voidRoom,
    OVERTIME, OT, overtimeFor, overtimeNodes, overtimeOpen, overtimeCount, before,
    REVIEWS, OPPONENTS, reviewKey, reviewFor, coverage,
    bookBlank, bookClean, bookMigrate, bookMerge, bookAdd, payOnce, hash };
})();
if (typeof module !== 'undefined') module.exports = OptionalRisk;
