'use strict';
// Services and build history from BBI-Planning-3-Handoff.md section 11 (Task 11 of BBI-Claude-Tasks-10-18.md). Pure rules: no DOM, no game globals.
// One hero's run-services record (the game keeps one per hero, in that hero's own build, so a friend's record never mixes with yours):
//   Break Room   always safe: one partial recovery on entry, then three activities (Take a Nap always, two of Coffee, Lunch and
//                Bulletin Board by the Node's seed); choose one or leave. AMENITIES is the hook for later permanent amenities.
//   Utility      the shady merchant: the game stocks it; this file keeps its personal ledgers: one reservation carried to a later
//   Closet       Closet that is actually visited, a buyback list per visit (back for exactly what the sale paid), and the one
//                under-the-counter deal per visit.
//   history      every offer this hero was really shown and what they took from it, before the grant: source, cost, tier, owner,
//                dependencies, version. A run without a record stays without one (legacy): nothing is made up.
//   Lost & Found secret or puzzle-locked (the game opens it only with a pass; Task 15 grants the pass). Reclaim swaps an item still held
//                for a genuine alternative declined on that same offer, once per offer. Rebuild redrafts the build within the counts,
//                types and value budget already earned. Both are previewed first, refuse an illegal result and can be cancelled.
//                One operation per visit; an operation id answered twice does nothing the second time. No gold, no Workshop refund.
// A catalog from the game describes items: { typeOf(t, id), value(type, id), max(type, id), check(build) -> '' or why }.
// A build here is plain: { pw: { id: level } (powers and boosts), ch: [charm id or null per slot], ms: [mastery ids], ins: [inspiration ids], slots }.
const RunServices = (() => {
  const VERSION = 1;
  // provisional values, pending Phase 4.5 balance (reported as such)
  const BREAK = { heal: 0.2, nap: 0.25, coffee: 1.15, lunch: 10 };
  const ACTS = {
    nap: { id: 'nap', name: 'Take a Nap', desc: 'Sleep it off: heal a further ' + Math.round(BREAK.nap * 100) + '% of your max HP.' },
    coffee: { id: 'coffee', name: 'Coffee', desc: 'Move ' + Math.round((BREAK.coffee - 1) * 100) + '% faster through your next Node.' },
    lunch: { id: 'lunch', name: 'Lunch', desc: '+' + BREAK.lunch + ' max HP for the rest of this run, and heal ' + BREAK.lunch + ' HP.' },
    board: { id: 'board', name: 'Bulletin Board', desc: 'Read what is posted about the way ahead: the next opponents, Assignments and services.' }
  };
  const EXTRAS = ['coffee', 'lunch', 'board'];
  // permanent amenity hooks: { id, owns(perm) -> bool, apply(menu) -> menu }. None ship yet; a later Workshop amenity registers here
  const AMENITIES = [];
  const CLOSET = { insp: 14, mast: 12, under: 0.75, reservations: 1 };   // base prices before the shop's x5; the deal's discount
  const TYPES = ['power', 'boost', 'charm', 'mastery', 'insp'];
  const HIST_MAX = 400;

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function u32(n) { return n >>> 0; }
  function mix(h) { h = u32(h); h ^= h >>> 16; h = Math.imul(h, 0x7feb352d); h ^= h >>> 15; h = Math.imul(h, 0x846ca68b); h ^= h >>> 16; return u32(h); }
  function rng(seed) { let s = mix(seed) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  const isStr = v => typeof v === 'string' && v.length > 0 && v.length <= 80;

  /* ----- the record ----- */
  function histBlank(legacy, from) { return { v: VERSION, n: 0, e: [], legacy: !!legacy, from: from | 0 }; }
  function blank() { return { v: VERSION, hist: histBlank(false, 0), br: {}, rsv: [], bb: null, uc: {}, cof: -1, board: null, cap: {}, lf: { used: {}, ops: [] } }; }
  // any stored value (missing, from an older build, damaged) to a working record. held: how many acquisitions the hero already holds;
  // when the history itself is missing and the hero holds something, the history is marked legacy and starts empty
  function normalize(s, held) {
    const o = blank();
    if (!s || typeof s !== 'object') { o.hist = histBlank((held | 0) > 0, held); return o; }
    const h = s.hist;
    if (h && typeof h === 'object' && Array.isArray(h.e)) {
      o.hist = { v: VERSION, n: Math.max(h.n | 0, h.e.length), e: h.e.filter(x => x && isStr(x.id) && x.taken && isStr(x.taken.id)).slice(-HIST_MAX), legacy: !!h.legacy, from: h.from | 0 };
      if (h.v !== undefined && h.v > VERSION) o.hist.legacy = true;   // written by a newer build: kept, but treated as incomplete
    } else o.hist = histBlank((held | 0) > 0, held);
    if (s.br && typeof s.br === 'object') for (const k in s.br) { const b = s.br[k]; if (b && typeof b === 'object') o.br[k] = { h: b.h ? 1 : 0, c: typeof b.c === 'string' ? b.c : null }; }
    if (Array.isArray(s.rsv)) o.rsv = s.rsv.filter(r => r && isStr(r.t) && isStr(r.id) && r.price > 0).slice(0, CLOSET.reservations).map(r => ({ t: r.t, id: r.id, price: Math.round(r.price), from: String(r.from || '') }));
    if (s.bb && typeof s.bb === 'object' && Array.isArray(s.bb.l)) o.bb = { visit: String(s.bb.visit || ''), l: s.bb.l.filter(x => x && isStr(x.id) && x.value >= 0).map(x => ({ id: x.id, value: Math.round(x.value) })) };
    if (s.uc && typeof s.uc === 'object') for (const k in s.uc) if (s.uc[k]) o.uc[k] = 1;
    o.cof = Number.isInteger(s.cof) ? s.cof : -1;
    o.board = Array.isArray(s.board) ? s.board.filter(x => typeof x === 'string').slice(0, 12) : null;
    if (s.cap && typeof s.cap === 'object') for (const k in s.cap) if (s.cap[k] >= 0) o.cap[k] = Math.round(s.cap[k]);
    if (s.lf && typeof s.lf === 'object') {
      if (s.lf.used && typeof s.lf.used === 'object') for (const k in s.lf.used) o.lf.used[k] = String(s.lf.used[k]);
      if (Array.isArray(s.lf.ops)) o.lf.ops = s.lf.ops.filter(isStr).slice(-64);
    }
    return o;
  }

  /* ----- offer history ----- */
  // e: { src: { k, at, room }, taken: { t, id, n }, alts: [{ t, id }], cost, tier, seat, deps }. Recorded before the grant.
  function record(s, e) {
    check(e && e.taken && isStr(e.taken.t) && isStr(e.taken.id), 'an acquisition needs what was taken');
    const o = clone(s), h = o.hist;
    h.n = (h.n | 0) + 1;
    const alts = (Array.isArray(e.alts) ? e.alts : []).filter(a => a && isStr(a.t) && isStr(a.id) && !(a.t === e.taken.t && a.id === e.taken.id)).map(a => ({ t: a.t, id: a.id }));
    const src = e.src || {};
    h.e.push({ id: 'h' + h.n, v: VERSION, seat: e.seat === undefined ? 0 : e.seat, src: { k: String(src.k || 'pick'), at: src.at === undefined ? null : src.at, room: src.room | 0 },
      taken: { t: e.taken.t, id: e.taken.id, n: Math.max(1, e.taken.n | 0) }, alts, cost: Math.max(0, Math.round(e.cost || 0)), tier: e.tier || null,
      deps: Array.isArray(e.deps) ? e.deps.filter(isStr).slice(0, 8) : [], claimed: null });
    if (h.e.length > HIST_MAX) h.e.splice(0, h.e.length - HIST_MAX);
    return o;
  }
  // a later pick of the same offer (a die reroll replaces the hand before the choice): history keeps only the hand actually chosen from
  function entries(s) { return s && s.hist ? s.hist.e : []; }

  /* ----- Break Room ----- */
  // the menu for one Break Room Node: Take a Nap and two of the other three, chosen by the Node's seed; amenities apply after
  function breakMenu(seed, perm) {
    const r = rng(u32(seed) ^ 0xB4EA7), pool = EXTRAS.slice(), out = ['nap'];
    while (out.length < 3) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
    let menu = { acts: out, heal: BREAK.heal, amen: [] };
    for (const A of AMENITIES) if (A && typeof A.owns === 'function' && A.owns(perm || {})) { menu = A.apply(clone(menu)) || menu; menu.amen.push(A.id); }
    return menu;
  }
  // entering: the partial recovery is owed once per Node, whatever happens after (a reload or a second visit heals nothing more)
  function breakEnter(s, key) {
    const o = clone(s), b = o.br[key] || (o.br[key] = { h: 0, c: null });
    const heal = !b.h; b.h = 1;
    return { s: o, heal };
  }
  // one choice or leave, once per Node
  function breakChoose(s, key, act, menu) {
    const b = s.br[key];
    if (!b) return { ok: false, s, why: 'not in this Break Room' };
    if (b.c) return { ok: false, s, why: 'already chose ' + b.c };
    if (act !== 'leave' && !(menu && menu.acts.indexOf(act) >= 0)) return { ok: false, s, why: 'not on the menu' };
    const o = clone(s); o.br[key].c = act;
    return { ok: true, s: o };
  }
  function breakChoice(s, key) { return s.br[key] ? s.br[key].c : null; }
  // Coffee lasts through the next Node: given at a Break Room with d Nodes settled, it holds while at most d + 1 are settled
  function coffeeGive(s, done) { const o = clone(s); o.cof = (done | 0) + 1; return o; }
  function coffeeOn(s, done) { return !!s && s.cof >= 0 && (done | 0) <= s.cof; }

  /* ----- Utility Closet ----- */
  function reserve(s, item, price, visit) {
    if (!item || !isStr(item.t) || !isStr(item.id) || !(price > 0)) return { ok: false, s, why: 'nothing to reserve' };
    if (s.rsv.length >= CLOSET.reservations) return { ok: false, s, why: 'you already hold a reservation' };
    const o = clone(s); o.rsv.push({ t: item.t, id: item.id, price: Math.round(price), from: String(visit) });
    return { ok: true, s: o };
  }
  // what waits for you at this visit: reservations made at another Closet. A Closet you never open never receives them
  function due(s, visit) { return s.rsv.filter(r => r.from !== String(visit)); }
  function unreserve(s, t, id) { const o = clone(s); o.rsv = o.rsv.filter(r => !(r.t === t && r.id === id)); return o; }
  // a sale at a Closet: back for exactly what it paid, at this visit only
  function sold(s, visit, id, value) {
    const o = clone(s);
    if (!o.bb || o.bb.visit !== String(visit)) o.bb = { visit: String(visit), l: [] };
    o.bb.l.push({ id, value: Math.max(0, Math.round(value)) });
    return o;
  }
  function buybacks(s, visit) { return s.bb && s.bb.visit === String(visit) ? s.bb.l : []; }
  function boughtBack(s, visit, i) {
    const l = buybacks(s, visit); if (!l[i]) return { ok: false, s };
    const o = clone(s); const it = o.bb.l.splice(i, 1)[0];
    return { ok: true, s: o, item: it };
  }
  function leaveCloset(s, visit) { const o = clone(s); if (o.bb && o.bb.visit === String(visit)) o.bb = null; return o; }
  function underTaken(s, visit) { return !!s.uc[String(visit)]; }
  function takeUnder(s, visit) { const o = clone(s); o.uc[String(visit)] = 1; return o; }

  /* ----- Lost & Found ----- */
  function blankBuild(slots) { return { pw: {}, ch: new Array(slots || 5).fill(null), ms: [], ins: [], slots: slots || 5 }; }
  function held(B, type, id) {
    if (type === 'power' || type === 'boost') return B.pw[id] | 0;
    if (type === 'charm') return B.ch.indexOf(id) >= 0 ? 1 : 0;
    if (type === 'mastery') return B.ms.indexOf(id) >= 0 ? 1 : 0;
    if (type === 'insp') return B.ins.indexOf(id) >= 0 ? 1 : 0;
    return 0;
  }
  function count(B) { let n = 0; for (const k in B.pw) n += B.pw[k] | 0; return n + B.ch.filter(Boolean).length + B.ms.length + B.ins.length; }
  function take(B, type, id, n) {
    const o = clone(B); n = n || 1;
    if (type === 'power' || type === 'boost') { o.pw[id] = (o.pw[id] | 0) - n; if (o.pw[id] <= 0) delete o.pw[id]; }
    else if (type === 'charm') { const i = o.ch.indexOf(id); if (i >= 0) o.ch[i] = null; }
    else if (type === 'mastery') o.ms = o.ms.filter(x => x !== id);
    else if (type === 'insp') o.ins = o.ins.filter(x => x !== id);
    return o;
  }
  function give(B, type, id, n, slot) {
    const o = clone(B); n = n || 1;
    if (type === 'power' || type === 'boost') o.pw[id] = (o.pw[id] | 0) + n;
    else if (type === 'charm') { let i = slot !== undefined && slot >= 0 && !o.ch[slot] ? slot : o.ch.indexOf(null); if (i < 0) i = o.ch.length; o.ch[i] = id; }
    else if (type === 'mastery') o.ms.push(id);
    else if (type === 'insp') o.ins.push(id);
    return o;
  }
  // the hard rules every resulting build keeps, whatever the catalog adds: capacity, no repeats, level caps
  function baseCheck(B, C) {
    const ch = B.ch.filter(Boolean);
    if (B.ch.length > B.slots || ch.length > B.slots) return 'more charms than slots';
    if (new Set(ch).size !== ch.length) return 'a charm twice';
    if (new Set(B.ms).size !== B.ms.length) return 'a mastery twice';
    if (new Set(B.ins).size !== B.ins.length) return 'an inspiration twice';
    for (const id in B.pw) { const t = C.typeOf(null, id); if (t !== 'power' && t !== 'boost') return 'unknown power ' + id; if ((B.pw[id] | 0) > C.max(t, id)) return id + ' above its cap'; }
    for (const id of ch) if (C.typeOf('charm', id) !== 'charm') return 'unknown charm ' + id;
    for (const id of B.ms) if (C.typeOf('mastery', id) !== 'mastery') return 'unknown mastery ' + id;
    for (const id of B.ins) if (C.typeOf('insp', id) !== 'insp') return 'unknown inspiration ' + id;
    return C.check ? C.check(B) || '' : '';
  }
  function opUsed(s, opId) { return s.lf.ops.indexOf(String(opId)) >= 0; }
  function visitOpen(s, visit) { return !s.lf.used[String(visit)]; }
  // an item's worth here: the catalog's value, or less when it came from a Reclaim (its sale is capped at what was given up)
  function worth(s, C, type, id) { const v = C.value(type, id); return type === 'charm' && s.cap[id] >= 0 ? Math.min(v, s.cap[id]) : v; }

  // Reclaim: the offers you can still change, each declined alternative with its preview or the reason it is refused
  function reclaimable(s, B, C) {
    const out = [];
    for (const e of entries(s)) {
      if (e.claimed || !e.alts.length) continue;
      const t = C.typeOf(e.taken.t, e.taken.id); if (!t || TYPES.indexOf(t) < 0) continue;
      if (held(B, t, e.taken.id) < (t === 'power' || t === 'boost' ? e.taken.n : 1)) continue;
      out.push({ entry: e, alts: e.alts.map((a, i) => Object.assign({ i }, a, reclaimPreview(s, B, C, e, i))) });
    }
    return out;
  }
  function reclaimPreview(s, B, C, e, i) {
    const a = e.alts[i], t0 = C.typeOf(e.taken.t, e.taken.id), t1 = a && C.typeOf(a.t, a.id);
    if (!a || !t1 || TYPES.indexOf(t1) < 0) return { ok: false, why: 'that alternative is not something a build holds' };
    const n0 = t0 === 'power' || t0 === 'boost' ? e.taken.n : 1;
    if (held(B, t0, e.taken.id) < n0) return { ok: false, why: 'you no longer hold ' + e.taken.id };
    let mid = take(B, t0, e.taken.id, n0);
    const slot = t0 === 'charm' ? B.ch.indexOf(e.taken.id) : -1;
    const room = t1 === 'power' || t1 === 'boost' ? Math.max(0, C.max(t1, a.id) - held(mid, t1, a.id)) : held(mid, t1, a.id) ? 0 : 1;
    if (!room) return { ok: false, why: 'you already hold ' + a.id + (t1 === 'power' || t1 === 'boost' ? ' at its cap' : '') };
    const n1 = t1 === 'power' || t1 === 'boost' ? Math.min(room, n0) : 1;
    const out = give(mid, t1, a.id, n1, t1 === 'charm' ? slot : undefined);
    const why = baseCheck(out, C);
    if (why) return { ok: false, why };
    const cap = t1 === 'charm' ? Math.min(C.value('charm', a.id), t0 === 'charm' ? worth(s, C, 'charm', e.taken.id) : C.value(t0, e.taken.id) * n0) : null;
    return { ok: true, give: { t: t0, id: e.taken.id, n: n0 }, get: { t: t1, id: a.id, n: n1 }, cap, build: out };
  }
  function reclaim(s, B, C, entryId, altIdx, visit, opId) {
    if (opUsed(s, opId)) return { ok: false, dup: true, s, B, why: 'already done' };
    if (!visitOpen(s, visit)) return { ok: false, s, B, why: 'one Lost & Found claim per visit' };
    const e = entries(s).find(x => x.id === entryId);
    if (!e) return { ok: false, s, B, why: 'no such offer' };
    if (e.claimed) return { ok: false, s, B, why: 'that offer was already reclaimed' };
    const p = reclaimPreview(s, B, C, e, altIdx);
    if (!p.ok) return { ok: false, s, B, why: p.why };
    let o = clone(s);
    o.hist.e.find(x => x.id === entryId).claimed = String(opId);
    if (p.get.t === 'charm') { o.cap[p.get.id] = p.cap; }
    if (p.give.t === 'charm') delete o.cap[p.give.id];
    o = record(o, { src: { k: 'reclaim', at: String(visit) }, taken: p.get, alts: [], cost: 0, tier: 'reclaim', seat: e.seat, deps: [e.id] });
    o.hist.e[o.hist.e.length - 1].claimed = 'reclaimed';   // what a Reclaim gives can never be reclaimed again (no chains)
    o.lf.used[String(visit)] = String(opId); o.lf.ops.push(String(opId));
    return { ok: true, s: o, B: p.build, give: p.give, get: p.get, cap: p.cap };
  }

  // Rebuild: what has been earned, per type: how many (power levels count one each) and their worth
  function budget(s, B, C) {
    const out = {}; for (const t of TYPES) out[t] = { n: 0, v: 0 };
    for (const id in B.pw) { const t = C.typeOf(null, id); if (!out[t]) continue; out[t].n += B.pw[id]; out[t].v += C.value(t, id) * B.pw[id]; }
    for (const id of B.ch) if (id) { out.charm.n++; out.charm.v += worth(s, C, 'charm', id); }
    for (const id of B.ms) { out.mastery.n++; out.mastery.v += C.value('mastery', id); }
    for (const id of B.ins) { out.insp.n++; out.insp.v += C.value('insp', id); }
    return out;
  }
  // a proposed build is fine when every type stays within its earned count and worth, and the build itself is legal
  function rebuildCheck(s, B0, B1, C) {
    const a = budget(s, B0, C);
    const b = budget(Object.assign({}, s, { cap: keptCaps(s, B0, B1) }), B1, C);
    for (const t of TYPES) {
      if (b[t].n > a[t].n) return 'more ' + t + ' than earned (' + b[t].n + ' of ' + a[t].n + ')';
      if (b[t].v > a[t].v) return t + ' worth more than earned (' + b[t].v + ' of ' + a[t].v + ')';
    }
    if (B1.slots !== B0.slots) return 'charm slots cannot change';
    return baseCheck(B1, C);
  }
  // caps follow the charm they belong to while it stays; a charm drafted anew is priced at its own value
  function keptCaps(s, B0, B1) { const o = {}; for (const id in s.cap) if (B1.ch.indexOf(id) >= 0 && B0.ch.indexOf(id) >= 0) o[id] = s.cap[id]; return o; }
  function rebuild(s, B0, B1, C, visit, opId) {
    if (opUsed(s, opId)) return { ok: false, dup: true, s, B: B0, why: 'already done' };
    if (!visitOpen(s, visit)) return { ok: false, s, B: B0, why: 'one Lost & Found claim per visit' };
    const why = rebuildCheck(s, B0, B1, C);
    if (why) return { ok: false, s, B: B0, why };
    let o = clone(s);
    o.cap = keptCaps(s, B0, B1);
    // the history keeps what happened: every offer stays as recorded; the rebuild is one more entry, never reclaimable
    o = record(o, { src: { k: 'rebuild', at: String(visit) }, taken: { t: 'rebuild', id: 'build' }, alts: [], cost: 0, tier: 'rebuild', deps: [] });
    o.hist.e[o.hist.e.length - 1].claimed = 'rebuilt';
    o.hist.e[o.hist.e.length - 1].diff = diff(B0, B1);
    o.lf.used[String(visit)] = String(opId); o.lf.ops.push(String(opId));
    return { ok: true, s: o, B: clone(B1), diff: diff(B0, B1) };
  }
  // what a rebuild changes, for its preview: lost and gained, levels counted
  function diff(B0, B1) {
    const lost = [], got = [];
    const ids = new Set(Object.keys(B0.pw).concat(Object.keys(B1.pw)));
    for (const id of ids) { const d = (B1.pw[id] | 0) - (B0.pw[id] | 0); if (d < 0) lost.push({ k: 'pw', id, n: -d }); if (d > 0) got.push({ k: 'pw', id, n: d }); }
    const set = (k, a, b) => { for (const id of a) if (id && b.indexOf(id) < 0) lost.push({ k, id, n: 1 }); for (const id of b) if (id && a.indexOf(id) < 0) got.push({ k, id, n: 1 }); };
    set('ch', B0.ch, B1.ch); set('ms', B0.ms, B1.ms); set('ins', B0.ins, B1.ins);
    return { lost, got };
  }

  function check(c, m) { if (!c) throw new Error(m); }
  return { VERSION, BREAK, ACTS, EXTRAS, AMENITIES, CLOSET, TYPES,
    blank, normalize, histBlank, record, entries,
    breakMenu, breakEnter, breakChoose, breakChoice, coffeeGive, coffeeOn,
    reserve, due, unreserve, sold, buybacks, boughtBack, leaveCloset, underTaken, takeUnder,
    blankBuild, held, count, take, give, baseCheck, budget, worth, reclaimable, reclaimPreview, reclaim, rebuildCheck, rebuild, diff, opUsed, visitOpen, rng };
})();
if (typeof module !== 'undefined') module.exports = RunServices;
