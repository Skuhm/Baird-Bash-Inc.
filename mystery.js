'use strict';
// Mystery Nodes and lasting decisions from BBI-Planning-3-Handoff.md section 13 (Task 13 of BBI-Claude-Tasks-10-18.md). Pure rules: no DOM,
// no game globals. The map shows a Mystery Node as ?. Entering one draws one entry from five categories (Encounters, Dilemmas, Contracts,
// Discoveries, Wildcards): unseen entries first, never the same entry twice in a run, and only entries whose targets (a Director ahead, a Utility
// Closet in reach) the run can still reach and whose needs (a Charm to deposit, a decision made earlier) the hero meets. Every entry can be left.
// Two records:
//   run    one hero's Mystery ledger for one run (the game keeps it in that hero's build, like Task 11's services record): the entries offered,
//          each visit's entry and choice (one choice per visit, kept across reloads), the marks earlier choices left, and the lasting effects.
//          An effect has a stable id, the entry and option that made it, its prerequisites, a kind and a state:
//            temp      lasts a number of Nodes, then expires          contract  holds a deposit (a Charm) until it is delivered, runs late,
//            payoff    pays later, at a target stop (a Director)                loses its target or is cancelled; the deposit always comes back
//          States: active, done, expired, cancelled, void (its target went out of reach). Each settlement is keyed and happens once.
//   prof   the profile's lasting record (the game keeps it in its save): how often each entry was seen (unseen first), discoveries and unlocks
//          (knowledge that opens options in later runs), recurring characters' progress, and the keys of persistent grants already made.
// The game describes the hero and the map in a context (ctx, below) and applies the plain effects these functions hand back.
// The stories are illustrative examples (the handoff suggests a whistleblower, a delivery with temporary equipment and an unmarked elevator).
// Every number in NUM is provisional, pending Phase 4.5 balance.
const Mystery = (() => {
  const VERSION = 1;
  const CATS = Object.freeze(['encounter', 'dilemma', 'contract', 'discovery', 'wildcard']);
  const CAT_NAME = Object.freeze({ encounter: 'Encounter', dilemma: 'Dilemma', contract: 'Contract', discovery: 'Discovery', wildcard: 'Wildcard' });
  const NUM = Object.freeze({
    file: 0.25, fileUp: 0.15, fileComp: 12, report: 20, lunch: 15, catchUp: 0.15, contactAt: 2,
    deliverIn: 4, deliverPay: 30, favor: 15, hurtRide: 0.1, shred: 10,
    ticket: 12, prizeGold: 40, prizeHeal: 0.2, buff: 0.15, buffNodes: 2, wheelGold: 25, wheelHp: 10, wheelHurt: 0.1,
    spillHurt: 0.15, spillPay: 30, guideHp: 8, quietHeal: 0.1
  });
  const RUN_FX = 64, PAID = 256, DONE = 256;

  /* ----- small helpers ----- */
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function hash(str) { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; }
  function rng(seed) { let a = (seed >>> 0) || 0x9e3779b9; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const isStr = (v, n) => typeof v === 'string' && v.length > 0 && v.length <= (n || 80);
  function fail(m) { throw new Error('Mystery: ' + m); }
  const own = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);

  /* ----- records ----- */
  function blankRun(runId) { return { v: VERSION, run: isStr(runId) ? runId : '', n: 0, offered: [], visits: {}, fx: [], marks: {}, paid: [] }; }
  function blankProf() { return { v: VERSION, seen: {}, disc: {}, cast: {}, done: [] }; }
  /* Audit 2 follow-up (lifecycle sweep): a lasting grant's key that leaves done (256 kept) keeps a 9-character fingerprint (the newest
     recovery Y6: every one, see hJoin), so a grant delivered again after it left (a resumed run, a replayed shared step) is not given twice. The
     same two-lane hash as the run-end and Personnel fingerprints; an older profile's list is sealed before it is cut. doneH is left out of
     a profile until it has a fingerprint, so a fresh profile keeps its old shape */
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
  const FX_KINDS = ['temp', 'contract', 'payoff'], FX_STATES = ['active', 'done', 'expired', 'cancelled', 'void'];
  function cleanFx(f) {
    if (!f || !isStr(f.id, 40) || !isStr(f.e, 40) || FX_KINDS.indexOf(f.kind) < 0) return null;
    const o = { id: f.id, e: f.e, opt: isStr(f.opt, 40) ? f.opt : '', kind: f.kind, state: FX_STATES.indexOf(f.state) >= 0 ? f.state : 'void',
      made: f.made | 0, due: Number.isInteger(f.due) ? f.due : null, tk: isStr(f.tk, 16) ? f.tk : null, tgt: isStr(f.tgt) ? f.tgt : null,
      val: typeof f.val === 'number' && isFinite(f.val) ? f.val : 0, pre: Array.isArray(f.pre) ? f.pre.filter(x => isStr(x, 40)).slice(0, 6) : [],
      held: f.held && isStr(f.held.id, 40) && f.held.t === 'charm' ? { t: 'charm', id: f.held.id, slot: Number.isInteger(f.held.slot) ? f.held.slot : -1 } : null,
      pay: Array.isArray(f.pay) ? f.pay.map(cleanEff).filter(Boolean).slice(0, 6) : [], comp: Array.isArray(f.comp) ? f.comp.map(cleanEff).filter(Boolean).slice(0, 6) : [],
      why: isStr(f.why, 200) ? f.why : '', end: isStr(f.end, 80) ? f.end : '' };
    // a deposit is never lost to a damaged save: an unfinished contract that still holds one stays active, so it can still come back
    if (o.held && o.kind === 'contract' && o.state !== 'active' && !(f.back)) o.state = 'active';
    if (f.back) o.back = 1;
    return o;
  }
  const EFF = ['gold', 'heal', 'hurt', 'maxhp', 'pick', 'take', 'give', 'intel'];
  function cleanEff(e) {
    if (!e || EFF.indexOf(e.k) < 0) return null;
    const o = { k: e.k };
    if (e.k === 'gold' || e.k === 'maxhp') { const n = Math.round(Number(e.n)); if (!isFinite(n)) return null; o.n = n; }
    if (e.k === 'heal' || e.k === 'hurt') { const f = Number(e.f); if (!(f > 0 && f <= 1)) return null; o.f = f; }
    if (e.k === 'pick') { if (['gift', 'charm', 'bless'].indexOf(e.r) < 0) return null; o.r = e.r; }
    if (e.k === 'take' || e.k === 'give') { if (e.t !== 'charm' || !isStr(e.id, 40)) return null; o.t = 'charm'; o.id = e.id; o.slot = Number.isInteger(e.slot) ? e.slot : -1; }
    return o;
  }
  // any stored ledger (missing, from an older build, damaged, another run's) to a working one for this run. A ledger from another run keeps only
  // the deposits still out, so they can come back; a ledger from a newer build keeps what this build understands
  function normRun(s, runId) {
    const o = blankRun(runId);
    if (!s || typeof s !== 'object') return o;
    const same = !isStr(runId) || s.run === runId;
    const fx = (Array.isArray(s.fx) ? s.fx : []).map(cleanFx).filter(Boolean);
    if (!same) { o.fx = fx.filter(f => f.held && f.state === 'active'); o.n = Math.max(s.n | 0, fx.length); return o; }
    o.n = Math.max(s.n | 0, fx.length);
    o.offered = (Array.isArray(s.offered) ? s.offered : []).filter(x => isStr(x, 40)).filter((x, i, l) => l.indexOf(x) === i).slice(-64);
    if (s.visits && typeof s.visits === 'object') for (const k in s.visits) {
      const v = s.visits[k]; if (!isStr(k, 120) || !v || !isStr(v.e, 40)) continue;
      o.visits[k] = { e: v.e, pick: isStr(v.pick, 40) ? v.pick : null, tgt: isStr(v.tgt) ? v.tgt : null, out: isStr(v.out, 40) ? v.out : null, op: isStr(v.op, 160) ? v.op : null, at: v.at | 0 };
    }
    o.fx = fx.slice(-RUN_FX);
    if (s.marks && typeof s.marks === 'object') for (const k in s.marks) if (isStr(k, 40) && s.marks[k]) o.marks[k] = 1;
    o.paid = (Array.isArray(s.paid) ? s.paid : []).filter(x => isStr(x, 200)).slice(-PAID);
    return o;
  }
  function normProf(s) {
    const o = blankProf();
    if (!s || typeof s !== 'object') return o;
    if (s.seen && typeof s.seen === 'object') for (const k in s.seen) { const n = Math.floor(Number(s.seen[k])); if (isStr(k, 40) && n > 0) o.seen[k] = Math.min(n, 9999); }
    if (s.disc && typeof s.disc === 'object') for (const k in s.disc) if (isStr(k, 40) && s.disc[k]) o.disc[k] = 1;   // unknown ids are kept: a newer build's discoveries survive
    if (s.cast && typeof s.cast === 'object') for (const k in s.cast) {
      const c = s.cast[k]; if (!isStr(k, 40) || !c || typeof c !== 'object') continue;
      o.cast[k] = { n: Math.max(0, Math.min(99, c.n | 0)), rep: Math.max(0, Math.min(99, c.rep | 0)), last: isStr(c.last, 40) ? c.last : '' };
    }
    { const all = (Array.isArray(s.done) ? s.done : []).filter(x => isStr(x, 200)).filter((x, i, l) => l.indexOf(x) === i), h = hSeal(s.doneH, all); if (h) o.doneH = h; o.done = all.slice(-DONE); }   // follow-up: sealed, then cut
    return o;
  }

  // Audit 2 recovery Y6: a finished run's own grant keys leave the profile (the game records the run as finished once and never settles
  // anything of it again); what they granted stays
  function forget(prof, runId) {
    const P = normProf(prof), run = String(runId || ''); if (!run) return P;
    const mine = k => k.split(':').indexOf(run) >= 0, gone = P.done.filter(mine);
    if (!gone.length) return P;
    P.done = P.done.filter(k => !mine(k)); const h = hDrop(P.doneH || '', gone); if (h) P.doneH = h; else delete P.doneH;
    return P;
  }
  // two copies of one profile (this device and the account, or a save from another build): entries seen, discoveries, recurring characters
  // and lasting grants only grow, so the join keeps the most of both, in either order. A count takes the larger side (never the sum); a
  // character's last appearance comes from the copy that has seen it more often (`prefer`, 'a' or 'b', the newer save, on a tie).
  // Audit 2 P0, profile erasure
  function mergeProf(a, b, prefer) {
    const P = normProf(prefer === 'b' ? b : a), Q = normProf(prefer === 'b' ? a : b), o = clone(P);
    for (const k in Q.seen) o.seen[k] = Math.max(o.seen[k] | 0, Q.seen[k]);
    for (const k in Q.disc) o.disc[k] = 1;
    for (const k in Q.cast) {
      const x = o.cast[k], y = Q.cast[k];
      o.cast[k] = x ? { n: Math.max(x.n, y.n), rep: Math.max(x.rep, y.rep), last: y.n > x.n ? y.last : x.last } : clone(y);
    }
    { const h = hJoin(hSeal(o.doneH, o.done), hSeal(Q.doneH, Q.done)); if (h) o.doneH = h; }   // follow-up: both copies' fingerprints, before the join is cut
    o.done = Q.done.filter(x => o.done.indexOf(x) < 0).concat(o.done).slice(-DONE);
    return normProf(o);
  }

  /* ----- the context the game hands in -----
     ctx = { runId, visit (the Node's key), seed (the Node's seed), done (stops settled this run), here: { id, t } (the stop now),
             hp, maxHp, gold, charms: [id or null per slot], fams: [family ids], rank (career bracket frozen at run start),
             profs: [Profession ids of Assignments won this run], ahead: [{ id, t, z, d }] (stops still reachable; d = Nodes away, 1 = next),
             nameOf(stopId) -> text, charmName(id) -> text, charmValue(id) -> number }
     Stop kinds (t) are the game's: stretch, merchant, break, mystery, mini, boss (a Director), chair. */
  const nm = (c, id) => (c && c.nameOf ? c.nameOf(id) : id) || id;
  const cn = (c, id) => (c && c.charmName ? c.charmName(id) : id) || id;
  const ahead = c => (c && Array.isArray(c.ahead) ? c.ahead : []);
  const reach = (c, id) => ahead(c).some(a => a.id === id);
  const within = (c, t, d) => ahead(c).filter(a => a.t === t && a.d <= d).sort((a, b) => a.d - b.d);
  const fightAhead = c => ahead(c).some(a => a.t === 'mini' || a.t === 'boss');   // a Manager or Director: the Chief Executive ends the run
  const charms = c => (c && Array.isArray(c.charms) ? c.charms : []);
  const hasFam = (c, f) => !!(c && Array.isArray(c.fams) && c.fams.indexOf(f) >= 0);
  const hasProf = (c, p) => !!(c && Array.isArray(c.profs) && c.profs.indexOf(p) >= 0);
  const gold = c => (c && c.gold) | 0;
  // the Charm a delivery would hold: the least valuable one equipped (the rightmost on a tie), so the deposit costs the least
  function depositOf(c) {
    let best = -1, bv = Infinity;
    charms(c).forEach((id, i) => { if (!id) return; const v = c.charmValue ? Number(c.charmValue(id)) || 0 : 0; if (v <= bv) { bv = v; best = i; } });
    return best < 0 ? null : { t: 'charm', id: charms(c)[best], slot: best };
  }
  const activeFx = (run, pred) => run.fx.filter(f => f.state === 'active' && (!pred || pred(f)));

  /* ----- the entries (illustrative content; numbers in NUM are provisional) -----
     Each: id, cat, title, cast (a recurring character, if any), need(c, run, prof) -> '' or why it can't be offered, target(c, rand) -> a stop id
     it is about (bound at the first visit and kept), text(c, v, run, prof), opts: [{ id, label, desc, risk, hide, cond(c, run, prof, v) -> '' or why,
     act(c, run, prof, v, R) }]. hide: an option behind knowledge stays out of sight until it opens. Every entry ends with Walk away (id leave),
     which declines and changes nothing. */
  const LEAVE = { id: 'leave', label: () => 'Walk away', desc: () => 'Decline. Nothing changes, and this one is settled.', risk: false, cond: () => '', act: () => {} };
  const ENTRIES = [
    { id: 'whistle', cat: 'dilemma', cast: 'whistle', title: 'The Whistleblower',
      need: (c, run) => run.marks['whistle.reported'] ? 'you reported them this run' : ahead(c).some(a => a.t === 'boss') ? '' : 'no Director ahead',
      target: (c, r) => { const ds = ahead(c).filter(a => a.t === 'boss'); if (!ds.length) return null; const m = Math.min(...ds.map(a => a.d)); const near = ds.filter(a => a.d === m); return near[Math.floor(r() * near.length)].id; },
      text: (c, v, run, prof) => (prof.cast.whistle && prof.cast.whistle.n ? 'The same nervous employee from last time' : 'A nervous employee') + ' from ' + nm(c, v.tgt) + "'s floor holds out a folder. \"I can't be the one to use this.\"",
      opts: [
        { id: 'take', label: () => 'Take the folder', risk: false,
          desc: (c, v) => 'When you face ' + nm(c, v.tgt) + ', deal +' + Math.round(NUM.file * 100) + '% damage to them. If your route leaves them behind, you sell the folder for ' + NUM.fileComp + ' gold instead.',
          cond: (c, run, p, v) => reach(c, v.tgt) ? '' : nm(c, v.tgt) + ' is out of reach now',
          act: (c, run, p, v, R) => { R.fx({ kind: 'payoff', tk: 'boss', tgt: v.tgt, val: NUM.file, comp: [{ k: 'gold', n: NUM.fileComp }], pre: ['reach:' + v.tgt], why: 'Folder on ' + nm(c, v.tgt) }); R.mark('whistle.helped'); R.cast('whistle', 1); } },
        { id: 'notes', label: () => 'Ask what else they know', risk: false, hide: true,
          desc: (c, v) => 'You know them now: take the folder (+' + Math.round(NUM.file * 100) + '% damage against ' + nm(c, v.tgt) + ') and hear what lies ahead.',
          cond: (c, run, p, v) => !p.disc['whistle-contact'] ? 'needs a contact you have not made yet' : reach(c, v.tgt) ? '' : nm(c, v.tgt) + ' is out of reach now',
          act: (c, run, p, v, R) => { R.fx({ kind: 'payoff', tk: 'boss', tgt: v.tgt, val: NUM.file, comp: [{ k: 'gold', n: NUM.fileComp }], pre: ['reach:' + v.tgt, 'disc:whistle-contact'], why: 'Folder on ' + nm(c, v.tgt) }); R.eff({ k: 'intel' }); R.mark('whistle.helped'); R.cast('whistle', 1); } },
        { id: 'report', label: () => 'Report them to HR', risk: false, desc: () => '+' + NUM.report + ' gold now. They will not trust you again this run.', cond: () => '',
          act: (c, run, p, v, R) => { R.eff({ k: 'gold', n: NUM.report }); R.mark('whistle.reported'); R.rep('whistle'); } },
        LEAVE] },
    { id: 'whistle-return', cat: 'encounter', cast: 'whistle', title: 'A Familiar Face',
      need: (c, run, prof) => run.marks['whistle.reported'] ? 'you reported them this run' : run.marks['whistle.helped'] || (prof.cast.whistle && prof.cast.whistle.n >= 1) ? '' : 'you have not helped them yet',
      target: () => null,
      text: (c, v, run) => (run.marks['whistle.helped'] ? 'The employee who gave you the folder' : 'The employee you helped on an earlier run') + ' waves you over by the elevators.',
      opts: [
        { id: 'lunch', label: () => 'Buy them lunch (' + NUM.lunch + ' gold)', risk: false,
          desc: () => 'Their extra notes add +' + Math.round(NUM.fileUp * 100) + '% to the folder you carry.',
          cond: (c, run) => { const f = activeFx(run, x => x.e === 'whistle' && x.kind === 'payoff')[0]; return !f ? 'you are not carrying their folder' : !reach(c, f.tgt) ? 'the folder\'s Director is out of reach' : gold(c) < NUM.lunch ? 'needs ' + NUM.lunch + ' gold' : ''; },
          act: (c, run, p, v, R) => { R.eff({ k: 'gold', n: -NUM.lunch }); R.bump(x => x.e === 'whistle' && x.kind === 'payoff', NUM.fileUp); R.cast('whistle', 1); } },
        { id: 'chat', label: () => 'Catch up', risk: false,
          desc: (c, v, run, p) => 'Heal ' + Math.round(NUM.catchUp * 100) + '% of your max HP.' + (!p.disc['whistle-contact'] && ((p.cast.whistle && p.cast.whistle.n) | 0) + 1 >= NUM.contactAt ? ' They trust you enough to stay in touch.' : ''),
          cond: () => '',
          act: (c, run, p, v, R) => { R.eff({ k: 'heal', f: NUM.catchUp }); R.cast('whistle', 1); if ((R.castN('whistle')) >= NUM.contactAt) R.disc('whistle-contact'); } },
        LEAVE] },
    { id: 'delivery', cat: 'contract', title: 'Interoffice Delivery',
      need: c => !depositOf(c) ? 'no Charm to leave as a deposit' : within(c, 'merchant', NUM.deliverIn).length ? '' : 'no Utility Closet within ' + NUM.deliverIn + ' Nodes',
      target: c => { const m = within(c, 'merchant', NUM.deliverIn); return m.length ? m[0].id : null; },
      text: () => 'The mailroom has a sealed package for the Utility Closet. Couriers leave a Charm as a deposit until it arrives.',
      opts: [
        { id: 'carry', label: c => { const d = depositOf(c); return 'Carry it (deposit: ' + (d ? cn(c, d.id) : 'a Charm') + ')'; }, risk: true,
          desc: c => { const d = depositOf(c), n = d ? cn(c, d.id) : 'your Charm'; return n + ' and its slot wait while you carry the package. Reach a Utility Closet within ' + NUM.deliverIn + ' Nodes: ' + n + ' back and +' + NUM.deliverPay + ' gold. Late, cancelled or no Closet left: ' + n + ' back, no pay.'; },
          cond: c => !depositOf(c) ? 'needs a Charm to deposit' : !within(c, 'merchant', NUM.deliverIn).length ? 'no Utility Closet in reach' : '',
          act: (c, run, p, v, R) => { const d = depositOf(c); R.eff({ k: 'take', t: 'charm', id: d.id, slot: d.slot }); R.fx({ kind: 'contract', tk: 'merchant', due: (c.done | 0) + NUM.deliverIn + 1, held: d, pay: [{ k: 'gold', n: NUM.deliverPay }], pre: ['deposit:' + d.id, 'reach:merchant'], why: 'Package for the Utility Closet' }); } },
        LEAVE] },
    { id: 'favor', cat: 'contract', title: 'A Favor Owed',
      need: c => fightAhead(c) ? '' : 'no Manager or Director ahead',
      target: () => null,
      text: () => 'An assistant offers to "lose" some paperwork before your next fight. It costs a little up front.',
      opts: [
        { id: 'pay', label: () => 'Pay ' + NUM.favor + ' gold', risk: false,
          desc: () => 'Win your next fight and pick a Mastery or Inspiration. If you lose it, or the run ends first, the ' + NUM.favor + ' gold comes back.',
          cond: c => gold(c) < NUM.favor ? 'needs ' + NUM.favor + ' gold' : fightAhead(c) ? '' : 'no fight ahead',
          act: (c, run, p, v, R) => { R.eff({ k: 'gold', n: -NUM.favor }); R.fx({ kind: 'contract', tk: 'fight', pay: [{ k: 'pick', r: 'gift' }], comp: [{ k: 'gold', n: NUM.favor }], pre: ['fight:next'], why: 'Favor for your next fight' }); } },
        LEAVE] },
    { id: 'elevator', cat: 'discovery', title: 'The Unmarked Elevator',
      need: () => '', target: () => null,
      text: (c, v, run, p) => p.disc.elevator ? 'The unmarked elevator again. You remember the floor it took you to.' : 'An elevator with no floor numbers stands open at the end of the hall.',
      opts: [
        { id: 'ride', label: () => 'Step in', risk: true,
          desc: (c, v, run, p) => 'It drops fast: lose ' + Math.round(NUM.hurtRide * 100) + '% of your max HP. It opens on a forgotten stockroom: pick a Mastery or Inspiration.' + (p.disc.elevator ? '' : ' The elevator goes in your records for later runs.'),
          cond: c => (c.hp | 0) <= Math.ceil((c.maxHp | 0) * NUM.hurtRide) + 1 ? 'too hurt to risk the drop' : '',
          act: (c, run, p, v, R) => { R.eff({ k: 'hurt', f: NUM.hurtRide }); R.eff({ k: 'pick', r: 'gift' }); R.disc('elevator'); } },
        { id: 'known', label: () => 'Ride to the floor you found', risk: false, hide: true, desc: () => 'You know the stop now: no drop. Pick a Mastery or Inspiration.',
          cond: (c, run, p) => p.disc.elevator ? '' : 'you have not found its floor yet',
          act: (c, run, p, v, R) => { R.eff({ k: 'pick', r: 'gift' }); } },
        { id: 'code', label: () => 'Key in the floor from the report', risk: false, hide: true, desc: () => 'The confidential floor: pick a Charm.',
          cond: (c, run, p) => p.disc.report ? '' : 'you do not know a floor code',
          act: (c, run, p, v, R) => { R.eff({ k: 'pick', r: 'charm' }); } },
        LEAVE] },
    { id: 'report', cat: 'discovery', title: 'Misfiled Report',
      need: () => '', target: () => null,
      text: () => 'A report marked CONFIDENTIAL is jammed in the shredder, half readable.',
      opts: [
        { id: 'read', label: () => 'Read it', risk: false,
          desc: (c, v, run, p) => 'Learn what lies before your next fight.' + (p.disc.report ? '' : ' It mentions a floor code; it goes in your records.'),
          cond: () => '', act: (c, run, p, v, R) => { R.eff({ k: 'intel' }); R.disc('report'); } },
        { id: 'shred', label: () => 'Finish shredding it', risk: false, desc: () => 'Someone leaves a tip for your discretion: +' + NUM.shred + ' gold.', cond: () => '',
          act: (c, run, p, v, R) => { R.eff({ k: 'gold', n: NUM.shred }); } },
        LEAVE] },
    { id: 'raffle', cat: 'wildcard', title: 'Office Raffle',
      need: () => '', target: () => null,
      text: () => 'The office raffle is still selling tickets. The prizes are real; winning is not guaranteed.',
      opts: [
        { id: 'ticket', label: () => 'Buy a ticket (' + NUM.ticket + ' gold)', risk: false,
          desc: () => 'Draw one: ' + NUM.prizeGold + ' gold (2 in 5), heal ' + Math.round(NUM.prizeHeal * 100) + '% (1 in 4), +' + Math.round(NUM.buff * 100) + '% damage for your next ' + NUM.buffNodes + ' Nodes (1 in 5), or nothing (3 in 20).',
          cond: c => gold(c) < NUM.ticket ? 'needs ' + NUM.ticket + ' gold' : '',
          act: (c, run, p, v, R) => {
            R.eff({ k: 'gold', n: -NUM.ticket });
            const x = R.roll();
            if (x < 0.4) { R.eff({ k: 'gold', n: NUM.prizeGold }); R.out('gold'); }
            else if (x < 0.65) { R.eff({ k: 'heal', f: NUM.prizeHeal }); R.out('heal'); }
            else if (x < 0.85) { R.fx({ kind: 'temp', tk: 'dmg', val: NUM.buff, due: (c.done | 0) + NUM.buffNodes + 1, why: 'Raffle prize: +' + Math.round(NUM.buff * 100) + '% damage' }); R.out('buff'); }
            else R.out('nothing');
          } },
        LEAVE] },
    { id: 'wheel', cat: 'wildcard', title: 'Prize Wheel',
      need: () => '', target: () => null,
      text: () => 'Team-building left a prize wheel in the hall. One spin each.',
      opts: [
        { id: 'spin', label: () => 'Spin it', risk: true,
          desc: () => 'One of four: +' + NUM.wheelHp + ' max HP for this run, +' + NUM.wheelGold + ' gold, +' + Math.round(NUM.buff * 100) + '% damage for your next ' + NUM.buffNodes + ' Nodes, or a trust fall that costs ' + Math.round(NUM.wheelHurt * 100) + '% of your max HP.',
          cond: () => '',
          act: (c, run, p, v, R) => {
            const x = Math.floor(R.roll() * 4);
            if (x === 0) { R.eff({ k: 'maxhp', n: NUM.wheelHp }); R.out('maxhp'); }
            else if (x === 1) { R.eff({ k: 'gold', n: NUM.wheelGold }); R.out('gold'); }
            else if (x === 2) { R.fx({ kind: 'temp', tk: 'dmg', val: NUM.buff, due: (c.done | 0) + NUM.buffNodes + 1, why: 'Prize wheel: +' + Math.round(NUM.buff * 100) + '% damage' }); R.out('buff'); }
            else { R.eff({ k: 'hurt', f: NUM.wheelHurt }); R.out('hurt'); }
          } },
        LEAVE] },
    { id: 'spill', cat: 'dilemma', title: 'Server Room Spill',
      need: () => '', target: () => null,
      text: () => 'Coffee is dripping into a server rack, and it has started to spark.',
      opts: [
        { id: 'fix', label: () => 'Pull the plug by hand', risk: true, desc: () => 'Lose ' + Math.round(NUM.spillHurt * 100) + '% of your max HP; Facilities pays +' + NUM.spillPay + ' gold.',
          cond: () => '', act: (c, run, p, v, R) => { R.eff({ k: 'hurt', f: NUM.spillHurt }); R.eff({ k: 'gold', n: NUM.spillPay }); } },
        { id: 'volt', label: () => 'Ground it with Volt', risk: false, desc: () => 'Your Volt powers take the charge: +' + NUM.spillPay + ' gold, no harm.',
          cond: c => hasFam(c, 'volt') ? '' : 'needs a Volt power', act: (c, run, p, v, R) => { R.eff({ k: 'gold', n: NUM.spillPay }); } },
        { id: 'fire', label: () => 'Handle it like a firefighter', risk: false, desc: () => 'Your Firefighting Assignment taught you this: +' + NUM.spillPay + ' gold, no harm.',
          cond: c => hasProf(c, 'firefighting') ? '' : 'needs a Firefighting Assignment cleared this run', act: (c, run, p, v, R) => { R.eff({ k: 'gold', n: NUM.spillPay }); } },
        LEAVE] },
    { id: 'temp', cat: 'encounter', title: 'A Lost Temp',
      need: () => '', target: () => null,
      text: () => 'A y\u014dkai temp is lost between floors, holding a badge for a department nobody has heard of.',
      opts: [
        { id: 'guide', label: () => 'Walk them to their floor', risk: false, desc: () => 'They share their lunch: +' + NUM.guideHp + ' max HP for this run.',
          cond: () => '', act: (c, run, p, v, R) => { R.eff({ k: 'maxhp', n: NUM.guideHp }); } },
        { id: 'rank', label: () => 'Pull rank and sort it out', risk: false, desc: () => 'Your seniority opens doors: they thank you with a Charm pick.',
          cond: c => (c.rank | 0) >= 1 ? '' : 'needs two campaign victories', act: (c, run, p, v, R) => { R.eff({ k: 'pick', r: 'charm' }); } },
        LEAVE] },
  ];
  // when every entry has been offered this run or none fits: a quiet room (labeled as the fallback)
  const QUIET = { id: 'quiet', cat: 'encounter', title: 'An Empty Conference Room', fallback: true, need: () => '', target: () => null,
    text: () => 'Nobody has booked this room. It is quiet for once.',
    opts: [{ id: 'rest', label: () => 'Sit for a minute', risk: false, desc: () => 'Heal ' + Math.round(NUM.quietHeal * 100) + '% of your max HP.', cond: () => '', act: (c, run, p, v, R) => { R.eff({ k: 'heal', f: NUM.quietHeal }); } }, LEAVE] };
  const BY = {}; ENTRIES.concat([QUIET]).forEach(e => { BY[e.id] = e; });
  (function selfCheck() {
    for (const e of ENTRIES) {
      if (CATS.indexOf(e.cat) < 0) fail('entry ' + e.id + ' has no category');
      if (!e.opts.length || e.opts[e.opts.length - 1].id !== 'leave') fail('entry ' + e.id + ' cannot be left');
      if (new Set(e.opts.map(o => o.id)).size !== e.opts.length) fail('entry ' + e.id + ' repeats an option');
    }
    for (const k of CATS) if (!ENTRIES.some(e => e.cat === k)) fail('no entry for ' + k);
  })();

  /* ----- drawing an entry for a visit ----- */
  // the entries this visit could show, each with why not when it can't (for reports and tests)
  function eligible(run, prof, c) {
    return ENTRIES.map(e => ({ id: e.id, cat: e.cat, why: run.offered.indexOf(e.id) >= 0 ? 'already offered this run' : e.need(c, run, prof) }));
  }
  // first visit: unseen entries first (by the profile), then a category not offered yet this run, then the least seen; seeded among ties.
  // Later visits to the same Node (a reload, a step back onto the mat) show the same entry and target
  function enter(runIn, profIn, c) {
    check(c && isStr(c.visit, 120), 'a visit needs a key');
    const run = normRun(runIn, c.runId), prof = normProf(profIn);
    if (run.visits[c.visit]) return { run, prof, entry: BY[run.visits[c.visit].e] ? run.visits[c.visit].e : 'quiet', fresh: false };
    const r = rng(hash(String(c.seed >>> 0) + ':' + c.visit));
    const cats = new Set(run.offered.map(id => BY[id] && BY[id].cat));
    const cand = ENTRIES.filter(e => run.offered.indexOf(e.id) < 0 && !e.need(c, run, prof));
    let e = QUIET;
    if (cand.length) {
      const key = x => [(prof.seen[x.id] | 0) > 0 ? 1 : 0, cats.has(x.cat) ? 1 : 0, prof.seen[x.id] | 0];
      const cmp = (a, b) => { const A = key(a), B = key(b); for (let i = 0; i < A.length; i++) if (A[i] !== B[i]) return A[i] - B[i]; return 0; };
      const best = cand.slice().sort(cmp), top = best.filter(x => cmp(x, best[0]) === 0);
      e = top[Math.floor(r() * top.length)];
    }
    const tgt = e.target(c, r) || null;
    run.visits[c.visit] = { e: e.id, pick: null, tgt, out: null, op: null, at: c.done | 0 };
    if (!e.fallback) run.offered.push(e.id);
    prof.seen[e.id] = (prof.seen[e.id] | 0) + 1;
    if (e.cast) { const k = e.cast; prof.cast[k] = prof.cast[k] || { n: 0, rep: 0, last: '' }; prof.cast[k].last = String(c.runId || '').slice(0, 40); }
    return { run, prof, entry: e.id, fresh: true };
  }
  function check(ok, m) { if (!ok) fail(m); }
  // what the visit shows now: the entry, its text, and each option with whether it can be taken (and why not)
  function view(runIn, profIn, c) {
    const run = normRun(runIn, c.runId), prof = normProf(profIn), v = run.visits[c.visit];
    if (!v) return null;
    const e = BY[v.e] || QUIET;
    return { id: e.id, cat: e.cat, catName: CAT_NAME[e.cat], title: e.title, fallback: !!e.fallback, text: e.text(c, v, run, prof), tgt: v.tgt, pick: v.pick, out: v.out,
      // an option behind knowledge the profile lacks stays hidden (it would spoil the discovery); other closed options show why
      opts: e.opts.filter(o => !o.hide || v.pick === o.id || !o.cond(c, run, prof, v)).map(o => { const why = v.pick ? (o.id === v.pick ? '' : 'you already chose here') : o.cond(c, run, prof, v) || ''; return { id: o.id, label: o.label(c, v, run, prof), desc: o.desc(c, v, run, prof), risk: !!o.risk, ok: !why && !v.pick, why, chosen: v.pick === o.id }; }) };
  }

  /* ----- choosing: once per visit; the conditions are checked again at the moment of choosing ----- */
  function builder(run, prof, c, v, e, opt) {
    const R = { apply: [], made: [], profChanged: false, out: null };
    const base = String(c.runId || run.run) + ':' + c.visit + ':' + e.id + ':' + opt.id;
    let rolls = 0;
    R.eff = x => { const y = cleanEff(x); if (y) R.apply.push(y); };
    R.fx = f => {
      run.n++;
      const o = cleanFx(Object.assign({ id: 'x' + run.n, e: e.id, opt: opt.id, state: 'active', made: c.done | 0, pre: [] }, f));
      run.fx.push(o); R.made.push(o.id);
      if (run.fx.length > RUN_FX) { const old = run.fx.findIndex(x => x.state !== 'active'); if (old >= 0) run.fx.splice(old, 1); }
    };
    R.mark = k => { run.marks[k] = 1; };
    R.bump = (pred, d) => { activeFx(run, pred).forEach(f => { f.val = Math.round((f.val + d) * 1000) / 1000; }); };
    R.roll = () => rng(hash(base + ':roll:' + (rolls++)))();
    R.out = k => { R.out_ = k; };
    // persistent grants: once each, keyed in the profile, so a reload or a replayed choice never grants twice
    const once = (k, fn) => { const key = base + ':' + k; if (prof.done.indexOf(key) >= 0 || hSet(prof.doneH).has(keyH(key))) return; fn(); prof.done.push(key); prof.doneH = hJoin(prof.doneH || '', keyH(key)); if (prof.done.length > DONE) prof.done.splice(0, prof.done.length - DONE); R.profChanged = true; };
    R.disc = id => once('disc:' + id, () => { prof.disc[id] = 1; });
    R.cast = (who, n) => once('cast:' + who, () => { const k = prof.cast[who] || (prof.cast[who] = { n: 0, rep: 0, last: '' }); k.n = Math.min(99, k.n + n); });
    R.rep = who => once('rep:' + who, () => { const k = prof.cast[who] || (prof.cast[who] = { n: 0, rep: 0, last: '' }); k.rep = Math.min(99, k.rep + 1); });
    R.castN = who => ((prof.cast[who] && prof.cast[who].n) | 0);
    return R;
  }
  // op: an id for this attempt; the same op answered twice does nothing the second time
  function choose(runIn, profIn, c, optId, op) {
    const run = normRun(runIn, c.runId), prof = normProf(profIn), v = run.visits[c && c.visit];
    const no = why => ({ ok: false, why, run, prof, apply: [], made: [], profChanged: false });
    if (!v) return no('no Mystery here');
    if (op && v.op === op) return no('already answered');
    if (v.pick) return no('you already chose here');
    const e = BY[v.e] || QUIET, o = e.opts.find(x => x.id === optId);
    if (!o) return no('not an option here');
    const why = o.cond(c, run, prof, v); if (why) return no(why);
    const R = builder(run, prof, c, v, e, o);
    o.act(c, run, prof, v, R);
    v.pick = o.id; v.op = isStr(op, 160) ? op : null; v.out = R.out_ || null;
    return { ok: true, why: '', run, prof, apply: R.apply, made: R.made, profChanged: R.profChanged || !!e.cast, out: v.out };
  }

  /* ----- lasting effects over the run ----- */
  // settle an effect once: its key goes into run.paid; a second call finds it and returns nothing
  function settleFx(run, f, state, effs, why) {
    const key = run.run + ':' + f.id + ':' + state;
    if (run.paid.indexOf(key) >= 0 || f.state !== 'active') return [];
    f.state = state; if (why) f.end = why;   // why stays the effect's name; end says how it ended
    run.paid.push(key); if (run.paid.length > PAID) run.paid.splice(0, run.paid.length - PAID);
    const out = [];
    if (f.held) { out.push({ k: 'give', t: 'charm', id: f.held.id, slot: f.held.slot }); f.back = 1; }
    for (const x of effs || []) out.push(clone(x));
    return out;
  }
  // a stop is entered: a delivery reaches its Utility Closet; the folder's Director is faced (the bonus applies through bonus() while there)
  function arrive(runIn, c) {
    const run = normRun(runIn, c.runId), apply = [], notes = [];
    const here = c.here || {};
    for (const f of activeFx(run)) {
      if (f.kind === 'contract' && f.tk === 'merchant' && here.t === 'merchant' && (f.due === null || (c.done | 0) < f.due)) {
        apply.push(...settleFx(run, f, 'done', f.pay, 'Delivered')); notes.push('Delivered: ' + f.why + '.');
      }
      if (f.kind === 'payoff' && f.tgt && here.id === f.tgt) notes.push('The folder pays off here: +' + Math.round(f.val * 100) + '% damage against this Director.');
    }
    return { run, apply, notes };
  }
  // a stop was settled (c.done counts it; c.here is the settled stop, c.won its result; c.ahead is what is still reachable from it):
  // temporary effects expire, contracts run late or lose their target, payoffs pay at their target or turn into their fallback
  function tick(runIn, c) {
    const run = normRun(runIn, c.runId), apply = [], notes = [];
    const done = c.done | 0, here = c.here || {}, fight = here.t === 'mini' || here.t === 'boss' || here.t === 'chair';
    for (const f of activeFx(run)) {
      if (f.kind === 'temp' && f.due !== null && done >= f.due) { apply.push(...settleFx(run, f, 'expired', [], 'Expired')); notes.push(f.why + ' wore off.'); continue; }
      if (f.kind === 'payoff') {
        if (here.id && here.id === f.tgt) { apply.push(...settleFx(run, f, 'done', f.pay, 'Paid off')); continue; }
        if (f.tgt && !reach(c, f.tgt)) { apply.push(...settleFx(run, f, 'void', f.comp, 'Target out of reach')); notes.push(f.why + ': that Director is out of reach now, so you sell the folder.'); }
        continue;
      }
      if (f.kind === 'contract' && f.tk === 'fight') {
        if (fight) { apply.push(...(c.won === false ? settleFx(run, f, 'void', f.comp, 'Fight lost') : settleFx(run, f, 'done', f.pay, 'Paid'))); notes.push(c.won === false ? 'The favor fell through; your gold comes back.' : 'The favor pays off.'); }
        continue;
      }
      if (f.kind === 'contract' && f.tk === 'merchant') {
        if (f.due !== null && done >= f.due) { apply.push(...settleFx(run, f, 'expired', [], 'Too late')); notes.push(f.why + ': too late; the deposit comes back.'); continue; }
        const left = f.due === null ? Infinity : f.due - done;   // Nodes still allowed, counting the arrival
        if (!within(c, 'merchant', left).length) { apply.push(...settleFx(run, f, 'void', f.comp, 'No Utility Closet left in reach')); notes.push(f.why + ': no Utility Closet left in reach; the deposit comes back.'); }
      }
    }
    return { run, apply, notes };
  }
  // the route itself changed (Task 12's Corporate Restructuring, after its guards): only targets are checked again, nothing expires or pays.
  // A folder whose Director is out of reach turns into its fallback; a delivery with no Utility Closet left in time returns its deposit
  function revalidate(runIn, c) {
    const run = normRun(runIn, c.runId), apply = [], notes = [], done = c.done | 0;
    for (const f of activeFx(run)) {
      if (f.kind === 'payoff' && f.tgt && !reach(c, f.tgt) && !(c.here && c.here.id === f.tgt)) { apply.push(...settleFx(run, f, 'void', f.comp, 'Target out of reach')); notes.push(f.why + ': that Director is out of reach now, so you sell the folder.'); }
      if (f.kind === 'contract' && f.tk === 'merchant' && !(c.here && c.here.t === 'merchant')) {
        const left = f.due === null ? Infinity : f.due - done - 1;   // Nodes still allowed after the one you stand on
        if (!within(c, 'merchant', left).length) { apply.push(...settleFx(run, f, 'void', f.comp, 'No Utility Closet left in reach')); notes.push(f.why + ': no Utility Closet left in reach; the deposit comes back.'); }
      }
    }
    return { run, apply, notes };
  }
  // a planned route change (Task 12 asks before it applies one): '' when no running effect depends on what it changes, or why it would.
  // mod: { k: 'zone' | 'service' | 'boss', id, to }; after: the context as it would be on the changed route
  function guard(run, mod, after) {
    if (!run || !Array.isArray(run.fx) || !mod) return '';
    for (const f of run.fx) {
      if (f.state !== 'active') continue;
      if (f.kind === 'payoff' && f.tgt === mod.id) return 'a folder you carry names that Director';
      if (f.kind === 'contract' && f.tk === 'merchant' && mod.k === 'service' && after) {
        const left = f.due === null ? Infinity : f.due - ((after.done | 0)) - 1;
        if (!within(after, 'merchant', left).length) return 'your delivery needs that Utility Closet';
      }
    }
    return '';
  }
  // the player calls a contract off: its deposit comes back, nothing is paid; a refundable cost is not refunded (only a lost fight or the
  // run's end refunds the favor)
  function cancel(runIn, c, fxId) {
    const run = normRun(runIn, c.runId), f = run.fx.find(x => x.id === fxId);
    if (!f || f.state !== 'active' || f.kind !== 'contract') return { ok: false, why: 'nothing to cancel', run, apply: [] };
    return { ok: true, why: '', run, apply: settleFx(run, f, 'cancelled', [], 'Cancelled') };
  }
  // the run ends: every deposit comes back, open payoffs and favors close (a refundable favor refunds), temporary effects end
  function endRun(runIn, c) {
    const run = normRun(runIn, c && c.runId), apply = [];
    for (const f of activeFx(run)) apply.push(...settleFx(run, f, f.kind === 'temp' ? 'expired' : 'void', f.kind === 'contract' ? f.comp : [], 'Run ended'));
    return { run, apply };
  }
  // live bonuses: extra damage from temporary effects, and against a Director while you stand at the stop a folder names
  function bonus(run, c) {
    let dmg = 0, boss = 0;
    if (!run || !Array.isArray(run.fx)) return { dmg, boss };
    const done = (c && c.done) | 0, here = (c && c.here) || {};
    for (const f of run.fx) {
      if (f.state !== 'active') continue;
      if (f.kind === 'temp' && f.tk === 'dmg' && (f.due === null || done < f.due)) dmg += f.val;
      if (f.kind === 'payoff' && f.tk === 'boss' && here.id && here.id === f.tgt) boss += f.val;
    }
    return { dmg, boss };
  }
  // the slots deposits hold (the game keeps them empty and closed to new Charms until the deposit comes back)
  function heldSlots(run) { const out = []; if (run && Array.isArray(run.fx)) for (const f of run.fx) if (f.state === 'active' && f.held && f.held.slot >= 0) out.push(f.held.slot); return out; }
  function active(run) { return run && Array.isArray(run.fx) ? run.fx.filter(f => f.state === 'active').map(f => clone(f)) : []; }
  function entry(id) { const e = BY[id]; return e ? { id: e.id, cat: e.cat, title: e.title, cast: e.cast || null, fallback: !!e.fallback, opts: e.opts.map(o => o.id) } : null; }

  return { forget, VERSION, CATS, CAT_NAME, NUM, ENTRIES: ENTRIES.map(e => e.id), FALLBACK: QUIET.id,
    blankRun, blankProf, normRun, normProf, mergeProf, eligible, enter, view, choose, arrive, tick, revalidate, guard, cancel, endRun, bonus, heldSlots, active, entry, depositOf, hash };
})();
if (typeof module !== 'undefined') module.exports = Mystery;
