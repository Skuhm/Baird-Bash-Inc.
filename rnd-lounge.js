'use strict';
// R&D and the Executive Lounge from BBI-Planning-3-Handoff.md section 12 (Task 12 of BBI-Claude-Tasks-10-18.md). Pure rules: no DOM, no game globals.
// One hero's record (the game keeps one per hero, in that hero's own build, beside Task 11's record):
//   R&D        a Node that offers up to three distinct legal procedures on the hero's Powers (fewer when the build allows fewer), drawn by
//              the Node's seed and fixed for the visit. Decline by leaving. One confirmed operation per visit, no currency at all.
//                Sacrifice    destroy one held Power to strengthen another held Power (+2 levels, never past its cap)
//                Conversion   exchange a family Power for an eligible equivalent in another family, at the same level
//                Experiment   one held family Power gets a randomized result, every outcome and its odds shown first: Breakthrough
//                             (+2 levels), Stable (+1), Mutation (becomes a random eligible equivalent in another family), Setback (-1 level)
//                Refinement   one chosen Power improves by one level (its stat line shown before and after)
//              Every result keeps level caps, charm slots, Duo families, evolution needs and every trigger that worked before (a Duo's
//              trigger, a Power's prerequisite, a synergy charm's trigger); anything that would break one is not offered.
//              Transference and Replication remain experiments (listed, never live). Fusion is deferred.
//   Lounge     a restricted Node. It opens with an Executive Pass, earned in play (the game grants it); the exact career gate is open.
//              Exactly three privileges, one per visit: Insider Information (personal: upcoming rewards and encounters),
//              Corporate Restructuring (shared: changes a future route option; campaign-map.js applies and revalidates it) and
//              Preferential Treatment (personal: an exclusive offer set aside at the next Utility Closet you open).
// A catalog from the game describes Powers: { powers: { id: { fam, max, kind: 'power'|'duo'|'evo'|'rule', fams, base, charm } },
//   check(build) -> '' or why (the game's own needs: Duo families, evolutions), works(build) -> ids held whose trigger works }.
// A build is RunServices' plain build: { pw: { id: level }, ch: [charm or null per slot], ms, ins, slots }. Boosts are not Powers here.
const RndLounge = (() => {
  const VERSION = 1;
  // provisional values, pending Phase 4.5 balance (reported as such)
  const RND = { sacGain: 2, refine: 1, odds: { breakthrough: 0.40, stable: 0.35, mutation: 0.15, setback: 0.10 } };
  const PROCS = ['sacrifice', 'convert', 'experiment', 'refine'];
  const PROC = {
    sacrifice: { id: 'sacrifice', name: 'Sacrifice', desc: 'Destroy one of your Powers to strengthen another by ' + RND.sacGain + ' levels (never past its cap).' },
    convert: { id: 'convert', name: 'Conversion', desc: 'Exchange a Power for an eligible equivalent from another family, at the same level.' },
    experiment: { id: 'experiment', name: 'Experimentation', desc: 'Put one Power through an experiment: a random result, with every outcome and its odds shown before you agree.' },
    refine: { id: 'refine', name: 'Refinement', desc: 'Improve one chosen Power by one level.' }
  };
  // named in the plan, not live: Transference and Replication stay experiments; Fusion is deferred
  const EXPERIMENTAL = Object.freeze({ transference: 'experiment', replication: 'experiment', fusion: 'deferred' });
  const OUTCOME = {
    breakthrough: 'Breakthrough: +2 levels', stable: 'Stable: +1 level', mutation: 'Mutation: becomes a random eligible equivalent in another family',
    setback: 'Setback: loses 1 level', fizzle: 'Fizzle: nothing changes'
  };
  const PRIVS = ['insider', 'restructure', 'preferred'];
  const PRIV = {
    insider: { id: 'insider', name: 'Insider Information', scope: 'personal', desc: 'Read the confidential schedule: the rewards and encounters ahead of you, up to your second fight from here.' },
    restructure: { id: 'restructure', name: 'Corporate Restructuring', scope: 'group', desc: 'Change one future route option: reassign an Assignment, repurpose a service or swap a Manager.' },
    preferred: { id: 'preferred', name: 'Preferential Treatment', scope: 'personal', desc: 'Priority access: the next Utility Closet you open sets aside an exclusive offer for you alone.' }
  };
  // the first access path (an earned pass) and the career gate, which stays open
  const LOUNGE = { pass: 'Executive Pass', earn: 'win an Assignment Room without taking damage', gate: null, preferredOff: 0.75 };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function u32(n) { return n >>> 0; }
  function hash(str) { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; }
  function rng(seed) { let a = u32(seed) || 0x9e3779b9; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const isStr = v => typeof v === 'string' && v.length > 0 && v.length <= 120;

  /* ----- the record ----- */
  function blank() { return { v: VERSION, rv: {}, ops: [], pass: null, lv: {}, intel: null, pref: null }; }
  function normalize(s) {
    const o = blank();
    if (!s || typeof s !== 'object') return o;
    if (s.rv && typeof s.rv === 'object') for (const k in s.rv) {
      const r = s.rv[k]; if (!r || typeof r !== 'object' || !Array.isArray(r.procs)) continue;
      o.rv[k] = { procs: r.procs.filter(p => PROCS.indexOf(p) >= 0).slice(0, 3), done: isStr(r.done) ? r.done : null, out: r.out && typeof r.out === 'object' ? r.out : null };
    }
    if (Array.isArray(s.ops)) o.ops = s.ops.filter(isStr).slice(-64);
    if (s.pass && typeof s.pass === 'object' && isStr(s.pass.from)) o.pass = { from: s.pass.from };
    if (s.lv && typeof s.lv === 'object') for (const k in s.lv) if (PRIVS.indexOf(s.lv[k]) >= 0) o.lv[k] = s.lv[k];
    if (s.intel && typeof s.intel === 'object' && Array.isArray(s.intel.l)) o.intel = { at: String(s.intel.at || ''), l: s.intel.l.filter(x => typeof x === 'string').slice(0, 24), stale: !!s.intel.stale };
    if (s.pref && typeof s.pref === 'object' && isStr(s.pref.from)) o.pref = { from: s.pref.from, used: isStr(s.pref.used) ? s.pref.used : null };
    return o;
  }

  /* ----- builds ----- */
  const lvOf = (B, id) => B.pw[id] | 0;
  function powersHeld(B, C) { return Object.keys(B.pw).filter(id => C.powers[id] && lvOf(B, id) > 0); }
  function setLv(B, id, n) { const o = clone(B); if (n > 0) o.pw[id] = n; else delete o.pw[id]; return o; }
  // the result keeps every hard rule: levels within caps, charms untouched, the game's own needs, every trigger that worked before still
  // working, and anything new working at once
  function legal(B0, B1, C, fresh) {
    for (const id in B1.pw) { const P = C.powers[id]; if (P && (B1.pw[id] | 0) > P.max) return id + ' above its cap'; }
    if (JSON.stringify(B0.ch) !== JSON.stringify(B1.ch) || B0.slots !== B1.slots) return 'charms cannot change here';
    const why = C.check ? C.check(B1) || '' : '';
    if (why) return why;
    if (C.works) {
      const w0 = new Set(C.works(B0)), w1 = new Set(C.works(B1));
      const held = id => (C.powers[id] ? lvOf(B1, id) > 0 : B1.ch.indexOf(id) >= 0);
      for (const id of w0) if (held(id) && !w1.has(id)) return id + ' would lose its trigger';
      for (const id of fresh || []) if (!w1.has(id)) return id + ' would have nothing to set it off';
    }
    return '';
  }
  const ordinary = (C, id) => C.powers[id] && C.powers[id].kind === 'power' && !!C.powers[id].fam;
  // eligible equivalents for a family Power: same kind, another family, not held, its cap fits the level
  function equivalents(B, C, from) {
    const P = C.powers[from], n = lvOf(B, from), out = [];
    if (!ordinary(C, from) || !n) return out;
    for (const id in C.powers) {
      const Q = C.powers[id];
      if (!ordinary(C, id) || Q.fam === P.fam || lvOf(B, id) || Q.max < n) continue;
      const B1 = setLv(setLv(B, from, 0), id, n);
      if (!legal(B, B1, C, [id])) out.push({ to: id, n, B: B1 });
    }
    return out;
  }

  /* ----- R&D: every legal option, per procedure ----- */
  function options(B, C) {
    const held = powersHeld(B, C), out = { sacrifice: [], convert: [], experiment: [], refine: [] };
    for (const t of held) {
      const P = C.powers[t], room = P.max - lvOf(B, t);
      if (P.kind !== 'power' || room <= 0) continue;
      const B1 = setLv(B, t, lvOf(B, t) + RND.refine);
      if (!legal(B, B1, C)) out.refine.push({ target: t, n: RND.refine, B: B1 });
      for (const v of held) {
        if (v === t) continue;
        const gain = Math.min(RND.sacGain, room), B2 = setLv(setLv(B, v, 0), t, lvOf(B, t) + gain);
        if (!legal(B, B2, C)) out.sacrifice.push({ victim: v, lost: lvOf(B, v), target: t, n: gain, B: B2 });
      }
      const ex = experimentOutcomes(B, C, t);
      if (ex.length && ex.some(x => x.k === 'breakthrough' || x.k === 'stable')) out.experiment.push({ target: t, outcomes: ex });
    }
    for (const f of held) for (const e of equivalents(B, C, f)) out.convert.push({ from: f, to: e.to, n: e.n, B: e.B });
    return out;
  }
  // every outcome of an experiment on t with its odds; an outcome that cannot happen legally is dropped (Mutation with no equivalent)
  // or turned into a Fizzle (a Setback that would break the build), and the odds are shared out again over what is left
  function experimentOutcomes(B, C, t) {
    const P = C.powers[t]; if (!ordinary(C, t) || !lvOf(B, t)) return [];
    const n = lvOf(B, t), room = P.max - n, list = [];
    const up = k => { const B1 = setLv(B, t, n + k); return legal(B, B1, C) ? null : B1; };
    if (room >= 2 && up(2)) list.push({ k: 'breakthrough', p: RND.odds.breakthrough, B: up(2), n: 2 });
    else if (room >= 1 && up(1)) list.push({ k: 'stable', p: RND.odds.breakthrough, B: up(1), n: 1 });   // no room for two: it counts as Stable
    if (room >= 1 && up(1)) list.push({ k: 'stable', p: RND.odds.stable, B: up(1), n: 1 });
    const eq = equivalents(B, C, t);
    if (eq.length) list.push({ k: 'mutation', p: RND.odds.mutation, pool: eq.map(e => e.to), B: null });
    const down = setLv(B, t, n - 1);
    if (!legal(B, down, C)) list.push({ k: 'setback', p: RND.odds.setback, B: down, n: -1, lost: n === 1 });
    else list.push({ k: 'fizzle', p: RND.odds.setback, B: clone(B), n: 0 });
    // merge two Stable entries (no room for a Breakthrough)
    const merged = [];
    for (const x of list) { const m = merged.find(y => y.k === x.k); if (m) m.p += x.p; else merged.push(Object.assign({}, x)); }
    const tot = merged.reduce((a, x) => a + x.p, 0);
    merged.forEach(x => { x.p = Math.round(x.p / tot * 1000) / 1000; });
    return merged;
  }
  function feasible(B, C) { const o = options(B, C); return PROCS.filter(p => o[p].length); }
  // the visit's procedures: three distinct ones where the build allows, fewer when it does not, drawn by the Node's seed
  function draw(seed, B, C) {
    const f = feasible(B, C), r = rng(u32(seed) ^ 0x7e5ea7c4);
    const a = f.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return PROCS.filter(p => a.slice(0, 3).indexOf(p) >= 0);
  }
  // opening a visit fixes its procedures (a reload or a second look shows the same ones)
  function rndOpen(s, visit, seed, B, C) {
    const k = String(visit);
    if (s.rv[k]) return { s, procs: s.rv[k].procs.slice(), done: s.rv[k].done };
    const o = clone(s); o.rv[k] = { procs: draw(seed, B, C), done: null, out: null };
    return { s: o, procs: o.rv[k].procs.slice(), done: null };
  }
  // an operation: { p: 'sacrifice'|'convert'|'experiment'|'refine', target, victim, to }
  function find(B, C, op) {
    const o = options(B, C)[op && op.p] || [];
    if (op.p === 'sacrifice') return o.find(x => x.victim === op.victim && x.target === op.target);
    if (op.p === 'convert') return o.find(x => x.from === op.from && x.to === op.to);
    return o.find(x => x.target === op.target);
  }
  // the preview: what changes, levels before and after, risks for an experiment. Nothing changes until rndApply
  function preview(s, B, C, visit, op) {
    const r = s.rv[String(visit)];
    if (!r) return { ok: false, why: 'not at this R&D' };
    if (r.done) return { ok: false, why: 'this visit\u2019s operation is done' };
    if (!op || r.procs.indexOf(op.p) < 0) return { ok: false, why: 'not offered here' };
    const x = find(B, C, op);
    if (!x) return { ok: false, why: 'that operation is not legal for your build' };
    if (op.p === 'experiment') return { ok: true, op: clone(op), risk: true, outcomes: x.outcomes.map(y => ({ k: y.k, p: y.p, text: OUTCOME[y.k], n: y.n, lost: !!y.lost, pool: y.pool || null, diff: y.B ? diff(B, y.B) : null })) };
    return { ok: true, op: clone(op), risk: false, B: x.B, diff: diff(B, x.B) };
  }
  // the experiment's roll is fixed by the visit and the target, so a reload or a resend lands the same way
  function roll(visit, target, outcomes) {
    const r = rng(hash(String(visit) + ':exp:' + target))();
    let acc = 0; for (const x of outcomes) { acc += x.p; if (r < acc) return x; }
    return outcomes[outcomes.length - 1];
  }
  function rndApply(s, B, C, visit, op, opId) {
    const id = String(opId);
    if (s.ops.indexOf(id) >= 0) return { ok: false, dup: true, s, B, why: 'already done' };
    const p = preview(s, B, C, visit, op);
    if (!p.ok) return { ok: false, s, B, why: p.why };
    const x = find(B, C, op);
    let B1, out = { p: op.p };
    if (op.p === 'experiment') {
      const y = roll(visit, op.target, x.outcomes);
      out.k = y.k;
      if (y.k === 'mutation') { const to = y.pool[Math.floor(rng(hash(String(visit) + ':mut:' + op.target))() * y.pool.length)]; B1 = setLv(setLv(B, op.target, 0), to, lvOf(B, op.target)); out.to = to; }
      else B1 = y.B;
      if (legal(B, B1, C, out.to ? [out.to] : [])) return { ok: false, s, B, why: 'the result would not be legal' };   // never reached: outcomes are legal
    } else B1 = x.B;
    const o = clone(s), k = String(visit);
    o.rv[k].done = id; o.rv[k].out = Object.assign(out, { diff: diff(B, B1) }); o.ops.push(id);
    return { ok: true, s: o, B: B1, out: o.rv[k].out };
  }
  function diff(B0, B1) {
    const out = [];
    const ids = new Set(Object.keys(B0.pw).concat(Object.keys(B1.pw)));
    for (const id of ids) { const a = B0.pw[id] | 0, b = B1.pw[id] | 0; if (a !== b) out.push({ id, from: a, to: b }); }
    return out;
  }

  /* ----- the Executive Lounge ----- */
  function hasPass(s) { return !!(s && s.pass); }
  function grantPass(s, from) { if (hasPass(s)) return { s, granted: false }; const o = clone(s); o.pass = { from: String(from) }; return { s: o, granted: true }; }
  function privChoice(s, visit) { return s.lv[String(visit)] || null; }
  // one privilege per visit, and only with the pass
  function choosePriv(s, visit, priv) {
    if (!hasPass(s)) return { ok: false, s, why: 'the Lounge needs an ' + LOUNGE.pass };
    if (PRIVS.indexOf(priv) < 0) return { ok: false, s, why: 'no such privilege' };
    if (s.lv[String(visit)]) return { ok: false, s, why: 'one privilege per visit' };
    const o = clone(s); o.lv[String(visit)] = priv;
    if (priv === 'preferred') o.pref = { from: String(visit), used: null };
    return { ok: true, s: o };
  }
  function setIntel(s, at, lines) { const o = clone(s); o.intel = { at: String(at), l: lines.slice(0, 24), stale: false }; return o; }
  function staleIntel(s) { if (!s.intel) return s; const o = clone(s); o.intel.stale = true; return o; }
  // Preferential Treatment: due at the next Closet you actually open (not one you skip), once
  function prefDue(s, closetVisit) { return !!(s.pref && !s.pref.used && s.pref.from !== String(closetVisit)); }
  function prefUse(s, closetVisit) { const o = clone(s); if (o.pref) o.pref.used = String(closetVisit); return o; }

  return { VERSION, RND, PROCS, PROC, EXPERIMENTAL, OUTCOME, PRIVS, PRIV, LOUNGE,
    blank, normalize, legal, equivalents, options, experimentOutcomes, feasible, draw, rndOpen, preview, rndApply, roll, diff,
    hasPass, grantPass, privChoice, choosePriv, setIntel, staleIntel, prefDue, prefUse, hash };
})();
if (typeof module !== 'undefined') module.exports = RndLounge;
