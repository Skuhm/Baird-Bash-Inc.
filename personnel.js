'use strict';
// Encounters, the Personnel File and the optional investigation (BBI-Planning-3-Handoff.md, 16; Task 16 of BBI-Claude-Tasks-10-18.md).
// Pure data and rules: no DOM, no game globals. The game keeps one profile, META.pf (blank() below), saved with the shards, and asks:
//   encounter(ctx, prof)    what a Room of an Assignment hides: a mimic (friendly, mischievous or hostile, each with an observable tell),
//                           a disguised employee, a supernatural apparition or the recurring night custodian. Never in a safe place:
//                           a Break Room (or any service, hub or Mystery) gets null, whatever the seed
//   meet / unmask / ...     what each encounter writes on the profile, once per run where it matters
//   secret management       two secret Managers: one replaces a compatible Manager on the route (the stop still counts once, as the
//                           Manager it stands in for), one is an optional extra behind an unmarked elevator (counts toward nothing).
//                           Each has a first-time unlock and a distinct repeatable reward, settled once per fight
//   rewards                 every reward the File can show, checked against the game's item registry: what the registry lacks is
//                           content still pending, never granted or listed as owned
//   accomplishments         twelve families, each wired to a real record or event; thresholds are configurable examples (pending 4.5)
//   the investigation       the Corporate Conspiracy: five linked clues found across runs in any order, visible progress once begun,
//                           a missed clue recoverable at the Crossroads in a later run, no effect on promotions. The ending stays open
//   the File                nine sections built from records the game passes in, with public, classified (a hint), redacted (a black
//                           bar, counted) and unlisted (absent until found: no label, total, search hit or badge) entries
// Names of roles (the night custodian) and every number here are illustrative or provisional, pending design (Phase 4.5).
const Personnel = (() => {
  const VERSION = 1;
  const VIS = Object.freeze(['public', 'classified', 'redacted', 'unlisted']);
  // places no encounter ever appears in: every service (the Break Room first), hub, Mystery, the time clock and the management fights
  const SAFE = Object.freeze({ break: 1, breakroom: 1, merchant: 1, rnd: 1, lounge: 1, lostfound: 1, mystery: 1, hub: 1, cross: 1, clock: 1, chair: 1, mini: 1, boss: 1 });
  const NUM = Object.freeze({   // provisional
    chance: 60,            // % of Assignments with an encounter in one of their Rooms
    giftGold: 8, giftHeal: 0.15,
    snatch: 6, snatchBonus: 3, snatchHops: 1,
    biteDmg: 0.6, biteEvery: 1.2, biteRange: 1.15, biteHp: 36, biteGold: 12,
    regularGold: 6,
    secretGold: { impostor: 15, elevator: 12 },
    hist: 24,
  });
  const PROPS = Object.freeze({
    vending: Object.freeze({ name: 'vending machine', w: 0.4, d: 0.32, h: 1.5 }),
    desk: Object.freeze({ name: 'office desk', w: 0.6, d: 0.36, h: 0.75 }),
    elevator: Object.freeze({ name: 'unmarked elevator', w: 0.6, d: 0.2, h: 1.9 }),
  });
  // a temperament's tell is what a careful player can see before touching it; its label shows only once the profile learned it
  const TEMPER = Object.freeze({
    friendly: Object.freeze({ label: 'Friendly mimic', tell: 'its lights blink green in slow pairs and it hums', act: 'gift' }),
    mischievous: Object.freeze({ label: 'Mischievous mimic', tell: 'it twitches and shuffles a little when nobody is close', act: 'snatch' }),
    hostile: Object.freeze({ label: 'Hostile mimic', tell: 'a red glow leaks from its seams and it swells as if breathing', act: 'bite' }),
  });
  const TEMPERS = Object.freeze(Object.keys(TEMPER));
  const KINDS = Object.freeze({
    mimic: 'Mimic',
    disguise: 'Disguised employee',
    spirit: 'Supernatural encounter',
    regular: 'Recurring character',
  });
  const DISGUISE = Object.freeze({ tell: 'their shadow has a tail', reveal: 'A y\u014dkai in an employee badge' });
  const SPIRIT = Object.freeze({ tell: 'the lights dim and something pale drifts near the wall', name: 'A cold spot' });
  // the recurring character: one role, stages that move only when you help, each stage remembering your last choice
  const REGULAR = Object.freeze({
    id: 'custodian', name: 'The night custodian',
    stages: Object.freeze([
      Object.freeze({ ask: 'is hunting for a lost key ring under the furniture.', help: 'Help look', thanks: 'You find the keys. They press a few coins on you.' }),
      Object.freeze({ ask: 'remembers you and shows you how to read the furniture: mimics give themselves away.', help: 'Listen', thanks: 'Tip noted in your Training Manual: mimic tells.' }),
      Object.freeze({ ask: 'whispers that one lift in this building stops between floors, and someone up there keeps files.', help: 'Ask more', thanks: 'A clue for your Confidential Files, and an unmarked elevator to watch for.' }),
      Object.freeze({ ask: 'calls you a regular now.', help: 'Chat', thanks: 'A new title: Night Shift Regular.' }),
    ]),
  });

  /* ----- small helpers ----- */
  function u32(n) { return (Number(n) >>> 0); }
  function hash(str) { let h = 0x811c9dc5; const s = String(str); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; }
  const isStr = (s, n) => typeof s === 'string' && s.length > 0 && s.length <= (n || 60);
  const int = (v, lo, hi) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : lo; };
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  /* ----- the profile ----- */
  function blank() {
    return { v: VERSION, enc: {}, reg: { stage: 0, met: 0, last: '', choice: '', runs: [] }, unm: 0, spirit: 0, sm: {}, acc: {}, c: {}, ids: [], h: '',
      titles: [], title: '', learned: {}, cons: { found: {}, seen: {}, miss: [] }, hist: [], fn: {} };
  }
  /* Audit 2 follow-up X3 (16.46): ids keeps the newest 400 counted keys in full; h keeps a 9-character fingerprint of every counted key
     (recovery Y6: all of them, see hJoin), so a key delivered again after 400 others still counts once (401 waiting competitive wins and
     a repeat of the first used to count 402). Every key in ids is fingerprinted before any can leave it, a profile from an older build
     included (clean seals its ids first), and two copies join their fingerprints. The same two-lane hash as the run-end fingerprints */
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
  // has this key been counted (in full among the newest 400, or by its fingerprint)?
  function seen(P, key) { const p = P || {}; return (Array.isArray(p.ids) && p.ids.indexOf(key) >= 0) || hSet(p.h).has(keyH(key)); }
  const ACC_IDS = () => ACC.map(a => a.id);
  function clean(d) {
    const o = blank();
    if (!d || typeof d !== 'object') return o;
    if (d.enc && typeof d.enc === 'object') for (const k in d.enc) if (isStr(k, 30)) o.enc[k] = int(d.enc[k], 0, 9999);
    if (d.reg && typeof d.reg === 'object') {
      o.reg.stage = int(d.reg.stage, 0, REGULAR.stages.length); o.reg.met = int(d.reg.met, 0, 9999);
      o.reg.last = isStr(d.reg.last, 60) ? d.reg.last : ''; o.reg.choice = d.reg.choice === 'help' || d.reg.choice === 'pass' ? d.reg.choice : '';
      o.reg.runs = (Array.isArray(d.reg.runs) ? d.reg.runs : []).filter(x => isStr(x, 60)).slice(-32);
    }
    o.unm = int(d.unm, 0, 9999); o.spirit = int(d.spirit, 0, 9999);
    if (d.sm && typeof d.sm === 'object') for (const k in d.sm) {
      const s = d.sm[k]; if (!BY_SM[k] || !s || typeof s !== 'object') continue;
      o.sm[k] = { first: s.first ? 1 : 0, n: int(s.n, 0, 9999), keys: (Array.isArray(s.keys) ? s.keys : []).filter(x => isStr(x, 80)).slice(-64) };
    }
    if (d.acc && typeof d.acc === 'object') for (const k in d.acc) if (isStr(k, 30)) o.acc[k] = 1;   // unknown ids kept: a newer build's survive
    if (d.c && typeof d.c === 'object') for (const k in d.c) if (isStr(k, 30)) o.c[k] = int(d.c[k], 0, 1e7);
    { const all = (Array.isArray(d.ids) ? d.ids : []).filter(x => isStr(x, 90)), more = [];   // follow-up X3: sealed, then cut
      /* follow-up lifecycle sweep: the custodian's runs (32 kept) and each Manager's fight keys (64 kept) are fingerprinted too, so one
         delivered again after they left their lists (a resumed run, a replayed shared step) counts once; an older profile's lists are sealed */
      if (d.reg && Array.isArray(d.reg.runs)) for (const r of d.reg.runs) if (isStr(r, 60)) more.push('reg:' + r);
      if (d.sm && typeof d.sm === 'object') for (const k in d.sm) { const s = d.sm[k]; if (BY_SM[k] && s && Array.isArray(s.keys)) for (const x of s.keys) if (isStr(x, 80)) more.push('sm:' + k + ':' + x); }
      o.h = hSeal(hSeal(d.h, more), all); o.ids = all.slice(-400); }
    o.titles = (Array.isArray(d.titles) ? d.titles : []).filter(x => isStr(x, 30)).filter((x, i, l) => l.indexOf(x) === i).slice(0, 64);
    o.title = isStr(d.title, 30) && o.titles.indexOf(d.title) >= 0 ? d.title : '';
    { const t = int(d.tat, 0, 1e13); if (t) o.tat = t; }   // Audit 3 A3-07: when the title was last chosen or taken off (absent: never chosen on a build that keeps it)
    if (d.learned && typeof d.learned === 'object') for (const k in d.learned) if (isStr(k, 30)) o.learned[k] = 1;
    if (d.fn && typeof d.fn === 'object') for (const k in d.fn) if (isStr(k, 30)) o.fn[k] = 1;
    if (d.cons && typeof d.cons === 'object') {
      const C = d.cons;
      if (C.found && typeof C.found === 'object') for (const k in C.found) { const i = int(k, -1, CLUES.length - 1); if (i >= 0 && String(i) === k) o.cons.found[k] = isStr(C.found[k], 60) ? C.found[k] : '?'; }
      if (C.seen && typeof C.seen === 'object') for (const k in C.seen) { const i = int(k, -1, CLUES.length - 1); if (i >= 0 && String(i) === k && !o.cons.found[k]) o.cons.seen[k] = isStr(C.seen[k], 60) ? C.seen[k] : '?'; }
      o.cons.miss = (Array.isArray(C.miss) ? C.miss : []).map(x => int(x, -1, CLUES.length - 1)).filter((x, i, l) => x >= 0 && !o.cons.found[x] && l.indexOf(x) === i);
    }
    o.hist = (Array.isArray(d.hist) ? d.hist : []).filter(h => h && typeof h === 'object' && isStr(h.id, 60)).slice(-NUM.hist)
      .map(h => ({ id: h.id, end: h.end === 'win' ? 'win' : 'lose', n: int(h.n, 0, 99999), rooms: int(h.rooms, 0, 9999), kills: int(h.kills, 0, 99999), reach: isStr(h.reach, 40) ? h.reach : '', mode: isStr(h.mode, 16) ? h.mode : 'solo' }));
    return o;
  }
  // Audit 2 recovery Y6: a finished run's own keys leave the profile (the game records the run as finished, once, and never settles anything
  // of that run again), with its entries in the custodian's and the Managers' lists; a competitive key is a match's, never a run's
  function forget(prof, runId) {
    const P = clean(prof), run = String(runId || ''); if (!run) return P;
    const mine = k => typeof k === 'string' && k.indexOf('c:pvp:') !== 0 && k.split(':').indexOf(run) >= 0;
    const gone = P.ids.filter(mine);
    if (P.reg.runs.indexOf(run) >= 0) { gone.push('reg:' + run); P.reg.runs = P.reg.runs.filter(r => r !== run); }
    for (const k in P.sm) { const keep = []; for (const x of P.sm[k].keys) { if (mine(x)) gone.push('sm:' + k + ':' + x); else keep.push(x); } P.sm[k].keys = keep; }
    if (!gone.length) return P;
    P.ids = P.ids.filter(k => !mine(k)); P.h = hDrop(P.h, gone);
    return P;
  }
  // a counted event: true the first time this key is seen (keys survive reloads, so a repeated settle adds nothing)
  function once(P, key) { if (seen(P, key)) return false; P.ids.push(key); P.h = hJoin(P.h, keyH(key)); if (P.ids.length > 400) P.ids.splice(0, P.ids.length - 400); return true; }
  function bump(prof, stat, n, key) {
    const P = clean(prof);
    if (key && !once(P, 'c:' + stat + ':' + key)) return { prof: P, counted: false };
    P.c[stat] = int((P.c[stat] | 0) + (n === undefined ? 1 : n), 0, 1e7);
    return { prof: P, counted: true };
  }

  /* ----- encounters ----- */
  // ctx: { stop (stop type or stage), scene, view, key (stable for this Assignment on every co-op twin), rooms (Rooms in it), room (this
  // Room's index), noProp (the zone's Rooms cannot hold a floor prop), regularOk (the custodian may come: once per run) }
  function safe(ctx) { const c = ctx || {}; return !!(SAFE[c.stop] || SAFE[c.stage] || c.scene === 'hub' || c.safe); }
  function encounter(ctx, prof) {
    const c = ctx || {};
    if (safe(c) || c.stop !== 'stretch' || c.view !== 'top' || !isStr(c.key, 120)) return null;
    const rooms = int(c.rooms, 1, 9), h = hash('enc:' + c.key);
    if (h % 100 >= NUM.chance) return null;
    const room = (h >>> 8) % rooms; if (int(c.room, 0, 99) !== room) return null;
    const P = prof || blank(), seen = k => (P.enc && P.enc[k]) | 0;
    // unseen kinds first, then the least met; the custodian only where allowed
    const opts = [];
    for (const t of TEMPERS) if (!c.noProp) opts.push({ kind: 'mimic', temper: t, k: 'mimic:' + t });
    opts.push({ kind: 'disguise', k: 'disguise' }, { kind: 'spirit', k: 'spirit' });
    if (c.regularOk && P.reg && P.reg.stage < REGULAR.stages.length) opts.push({ kind: 'regular', k: 'regular' });
    const low = Math.min.apply(null, opts.map(o => seen(o.k)));
    const pool = opts.filter(o => seen(o.k) === low);
    const pick = pool[(h >>> 16) % pool.length];
    const props = ['vending', 'desk'];
    return Object.assign({ room, at: [((h >>> 3) % 7 - 3) / 4, ((h >>> 11) % 5 - 2) / 4] }, pick, pick.kind === 'mimic' ? { prop: props[(h >>> 20) % props.length] } : {});
  }
  // a hero met an encounter (counted once per Assignment key); a temperament's tell is learned when it is met
  function met(prof, e, key) {
    const P = clean(prof);
    if (!e || !once(P, 'enc:' + key)) return { prof: P, first: false };
    const first = !(P.enc[e.k] | 0);
    P.enc[e.k] = int((P.enc[e.k] | 0) + 1, 0, 9999);
    if (e.kind === 'mimic') P.learned[e.temper] = 1;
    return { prof: P, first };
  }
  // what a mimic does when touched (the game applies it): friendly gives, mischievous snatches and runs, hostile bites until broken
  function mimicAct(temper) { const T = TEMPER[temper]; return T ? T.act : null; }
  function tellLabel(prof, temper) { const P = prof || blank(); return P.fn && P.fn.tellguide && P.learned && P.learned[temper] ? TEMPER[temper].label : ''; }
  function unmask(prof, key) { const P = clean(prof); if (!once(P, 'unm:' + key)) return { prof: P, first: false, counted: false }; const first = !P.unm; P.unm++; return { prof: P, first, counted: true }; }
  function spiritSeen(prof, key) { const P = clean(prof); if (!once(P, 'spi:' + key)) return { prof: P, counted: false }; P.spirit++; return { prof: P, counted: true }; }
  // the night custodian: one meeting per run. help moves the stage on and gives that stage's reward; pass keeps the stage, remembered
  function meet(prof, choice, runId) {
    const P = clean(prof), R = P.reg, run = String(runId || '').slice(0, 60);
    if (!run || R.runs.indexOf(run) >= 0 || seen(P, 'reg:' + run) || R.stage >= REGULAR.stages.length || (choice !== 'help' && choice !== 'pass')) return { prof: P, ok: false, stage: R.stage, gave: [] };
    R.runs.push(run); R.runs = R.runs.slice(-32); once(P, 'reg:' + run); R.met++; R.last = run; R.choice = choice;   // follow-up: past the 32 kept, by fingerprint
    const gave = [];
    if (choice === 'help') {
      const s = R.stage; R.stage++;
      if (s === 0) gave.push({ t: 'gold', n: NUM.regularGold });
      if (s === 1) { P.learned.manual = 1; gave.push({ t: 'manual', id: 'tells' }); }
      if (s === 2) { gave.push({ t: 'clue', k: 2 }, { t: 'unlock', id: 'elevator' }); }
      if (s === 3) { gave.push({ t: 'title', id: 'regular' }); if (P.titles.indexOf('regular') < 0) P.titles.push('regular'); }
    }
    return { prof: P, ok: true, stage: R.stage, gave };
  }
  // what the custodian says now: a returning player hears about their last choice
  function regularLine(prof) {
    const R = (prof || blank()).reg, S = REGULAR.stages[Math.min(R.stage, REGULAR.stages.length - 1)];
    const back = R.met ? (R.choice === 'pass' ? 'Busy last time? ' : 'Good to see you again. ') : '';
    return { done: R.stage >= REGULAR.stages.length, text: back + REGULAR.name + ' ' + S.ask, help: S.help, thanks: S.thanks };
  }

  /* ----- secret management ----- */
  const SECRET_MGMT = Object.freeze([
    Object.freeze({ id: 'impostor', mode: 'replace', tier: 'mini', name: 'The Impostor Manager',
      how: 'Unmask a disguised employee in an Assignment: the next Manager on your route is not who their sign says.',
      first: Object.freeze([{ t: 'title', id: 'impostor' }, { t: 'disc', id: 'impostor' }, { t: 'clue', k: 3 }, { t: 'charm', id: 'x-forged-badge' }]),
      repeat: Object.freeze([{ t: 'gold', n: NUM.secretGold.impostor }, { t: 'charm', pool: true }]) }),
    Object.freeze({ id: 'elevator', mode: 'extra', tier: 'mini', name: 'Between Floors',
      how: 'Once the night custodian tells you about it, an unmarked elevator can wait at the end of an Assignment.',
      first: Object.freeze([{ t: 'title', id: 'between' }, { t: 'disc', id: 'between-floors' }, { t: 'power', id: 'x-audit-trail' }]),
      repeat: Object.freeze([{ t: 'gold', n: NUM.secretGold.elevator }, { t: 'charm', pool: true }]) }),
  ]);
  const BY_SM = {}; SECRET_MGMT.forEach(s => { BY_SM[s.id] = s; });
  // a stand-in for a Manager stop: another zone's Manager that is nowhere else on the route (no duplicate opponent); null on a shortage
  function standIn(zone, routeZones, roster, seed) {
    const used = new Set((routeZones || []).concat([zone]));
    const pool = (roster || []).filter(z => !used.has(z));
    return pool.length ? pool[hash('sm:' + seed + ':' + zone) % pool.length] : null;
  }
  // how many fights of each tier a run's settled fights count: a replacement counts as its stop (once), an optional extra not at all
  function tierCount(fights) {
    const out = { mini: 0, main: 0, chairman: 0 }, seen = new Set();
    for (const f of fights || []) {
      if (!f || f.extra || !out.hasOwnProperty(f.tier) || seen.has(f.stop)) continue;
      seen.add(f.stop); out[f.tier]++;
    }
    return out;
  }
  // a secret Manager beaten: the first time unlocks, every time after pays the repeat reward; one settle per fight key
  function settle(prof, id, key) {
    const P = clean(prof), S = BY_SM[id];
    if (!S || !isStr(key, 80)) return { prof: P, counted: false, first: false, grant: [] };
    const s = P.sm[id] || (P.sm[id] = { first: 0, n: 0, keys: [] });
    if (s.keys.indexOf(key) >= 0 || !once(P, 'sm:' + id + ':' + key)) return { prof: P, counted: false, first: false, grant: [] };   // follow-up: also by fingerprint, past the 64 kept here
    s.keys.push(key); s.keys = s.keys.slice(-64); s.n++;
    const first = !s.first; s.first = 1;
    const grant = clone(first ? S.first : S.repeat);
    for (const r of grant) if (r.t === 'title' && P.titles.indexOf(r.id) < 0) P.titles.push(r.id);
    return { prof: P, counted: true, first, grant };
  }
  function smKnown(prof, id) { const s = (prof || blank()).sm[id]; return !!(s && s.first); }
  function extraOpen(prof) { return ((prof || blank()).reg.stage | 0) >= 3 || smKnown(prof, 'elevator'); }

  /* ----- rewards and the item registry ----- */
  // every reward the File can list. type power and charm are checked against the registry the game passes in (reg.powers, reg.charms);
  // an exclusive one the registry lacks is pending content: never granted, listed only as content awaiting design
  const TITLES = Object.freeze({
    regular: 'Night Shift Regular', impostor: 'Impostor Spotter', between: 'Between Floors', veteran: 'Veteran', exterminator: 'Exterminator',
    sleuth: 'Sleuth', networker: 'Networker', closer: 'The Closer', clockwatcher: 'Clock Watcher', teamplayer: 'Team Player', rival: 'Rival',
    inventor: 'Inventor', surveyor: 'Surveyor', specialist: 'Specialist', efficient: 'Efficiency Expert', lifer: 'Lifer',
  });
  const EXCLUSIVE = Object.freeze({
    'x-forged-badge': Object.freeze({ type: 'charm', name: 'Forged Badge', from: 'The Impostor Manager, first defeat' }),
    'x-audit-trail': Object.freeze({ type: 'power', name: 'Audit Trail', from: 'Between Floors, first defeat' }),
  });
  function rewardStatus(r, reg) {
    const R = reg || {};
    if (!r) return 'pending';
    if (r.t === 'power') return r.id && R.powers && R.powers[r.id] ? 'live' : 'pending';
    if (r.t === 'charm') return r.pool ? (R.charmPool && R.charmPool.length ? 'live' : 'pending') : r.id && R.charms && R.charms[r.id] ? 'live' : 'pending';
    if (r.t === 'title') return TITLES[r.id] ? 'live' : 'pending';
    if (r.t === 'gold' || r.t === 'disc' || r.t === 'clue' || r.t === 'manual' || r.t === 'unlock' || r.t === 'accolade' || r.t === 'fn' || r.t === 'content') return 'live';
    return 'pending';
  }
  // every reward source and its status (16.18): live content versus content awaiting design
  function inventory(reg) {
    const out = [];
    for (const S of SECRET_MGMT) for (const [when, list] of [['first', S.first], ['repeat', S.repeat]]) for (const r of list)
      out.push({ src: S.id, when, t: r.t, id: r.id || (r.pool ? 'pool' : r.t), name: r.t === 'title' ? TITLES[r.id] : EXCLUSIVE[r.id] ? EXCLUSIVE[r.id].name : r.t === 'charm' ? 'a Charm from the campaign pool' : r.t, status: rewardStatus(r, reg) });
    for (const a of ACC) out.push({ src: 'acc:' + a.id, when: 'first', t: a.reward.t, id: a.reward.id, name: a.reward.t === 'title' ? TITLES[a.reward.id] : a.reward.name || a.reward.id, status: rewardStatus(a.reward, reg) });
    return out;
  }
  // the grants the game may apply now: pending ones are dropped (and reported), so nothing unregistered reaches a build or the File
  function grantable(list, reg) { const live = [], pending = []; for (const r of list || []) (rewardStatus(r, reg) === 'live' ? live : pending).push(r); return { live, pending }; }

  /* ----- accomplishments ----- */
  const FAMS = Object.freeze(['career', 'combat', 'professional', 'experimental', 'exploration', 'investigation', 'social', 'management', 'overtime', 'efficiency', 'cooperation', 'competitive']);
  const FAM_NAME = Object.freeze({ career: 'Career', combat: 'Combat', professional: 'Professional', experimental: 'Experimental', exploration: 'Exploration', investigation: 'Investigation', social: 'Social', management: 'Management', overtime: 'Overtime', efficiency: 'Efficiency', cooperation: 'Cooperation', competitive: 'Competitive' });
  // stat: a key of the stats object the game builds (from records and counters). need: an example threshold (configurable, pending 4.5).
  // reward types: content (new content opens), fn (functionality), title (cosmetic), accolade (prestige). No raw stats here
  const ACC = Object.freeze([
    { id: 'first-win', fam: 'career', name: 'First Victory', stat: 'wins', need: 1, vis: 'public', reward: { t: 'accolade', id: 'bronze-career', name: 'Bronze career star' } },
    { id: 'veteran', fam: 'career', name: 'Veteran', stat: 'wins', need: 5, vis: 'public', reward: { t: 'title', id: 'veteran' } },
    { id: 'hundred', fam: 'combat', name: 'A Hundred Down', stat: 'kills', need: 100, vis: 'public', reward: { t: 'accolade', id: 'bronze-combat', name: 'Bronze combat star' } },
    { id: 'thousand', fam: 'combat', name: 'Exterminator', stat: 'kills', need: 1000, vis: 'public', reward: { t: 'title', id: 'exterminator' } },
    { id: 'assign10', fam: 'professional', name: 'Ten Assignments', stat: 'assign', need: 10, vis: 'public', reward: { t: 'accolade', id: 'bronze-prof', name: 'Bronze professional star' } },
    { id: 'professions', fam: 'professional', name: 'Every Profession', stat: 'profs', need: 3, vis: 'public', reward: { t: 'title', id: 'specialist' } },
    { id: 'recipes3', fam: 'experimental', name: 'Three Recipes', stat: 'recipes', need: 3, vis: 'public', reward: { t: 'title', id: 'inventor' } },
    { id: 'secret1', fam: 'exploration', name: 'Off the Map', stat: 'secrets', need: 1, vis: 'classified', hint: 'Not every way on is on the map.', reward: { t: 'fn', id: 'search', name: 'Search in the Personnel File' } },
    { id: 'secret4', fam: 'exploration', name: 'Surveyor', stat: 'secrets', need: 4, vis: 'redacted', reward: { t: 'title', id: 'surveyor' } },
    { id: 'clue1', fam: 'investigation', name: 'Something Is Off', stat: 'clues', need: 1, vis: 'unlisted', reward: { t: 'content', id: 'conspiracy', name: 'The Corporate Conspiracy file opens' } },
    { id: 'clue5', fam: 'investigation', name: 'Sleuth', stat: 'clues', need: 5, vis: 'unlisted', reward: { t: 'title', id: 'sleuth' } },
    { id: 'social3', fam: 'social', name: 'Friendly Face', stat: 'social', need: 3, vis: 'public', reward: { t: 'fn', id: 'tellguide', name: 'Mimic tells are labeled once you have learned them' } },
    { id: 'social10', fam: 'social', name: 'Networker', stat: 'social', need: 10, vis: 'public', reward: { t: 'title', id: 'networker' } },
    { id: 'mgmt3', fam: 'management', name: 'Middle Management', stat: 'mgmt', need: 3, vis: 'public', reward: { t: 'accolade', id: 'bronze-mgmt', name: 'Bronze management star' } },
    { id: 'mgmt8', fam: 'management', name: 'The Closer', stat: 'mgmt', need: 8, vis: 'public', reward: { t: 'title', id: 'closer' } },
    { id: 'secretmgmt', fam: 'management', name: 'Not Who They Seem', stat: 'smgmt', need: 1, vis: 'unlisted', reward: { t: 'accolade', id: 'gold-mgmt', name: 'Gold management star' } },
    { id: 'ot1', fam: 'overtime', name: 'Clocked Out Late', stat: 'ot', need: 1, vis: 'public', reward: { t: 'title', id: 'clockwatcher' } },
    { id: 'flawless10', fam: 'efficiency', name: 'Clean Work', stat: 'flawless', need: 10, vis: 'public', reward: { t: 'title', id: 'efficient' } },
    { id: 'coop1', fam: 'cooperation', name: 'Team Player', stat: 'coop', need: 1, vis: 'public', reward: { t: 'title', id: 'teamplayer' } },
    { id: 'pvp1', fam: 'competitive', name: 'Rival', stat: 'pvp', need: 1, vis: 'public', reward: { t: 'title', id: 'rival' } },
    { id: 'lifer', fam: 'career', name: 'Lifer', stat: 'runs', need: 25, vis: 'public', reward: { t: 'title', id: 'lifer' } },
  ]);
  const BY_ACC = {}; ACC.forEach(a => { BY_ACC[a.id] = a; });
  // every accomplishment whose threshold the stats reach is earned once; its reward lands with it (titles and functionality here,
  // content and accolades are read from acc by the File). Returns the newly earned ones
  function award(prof, stats, need) {
    const P = clean(prof), S = stats || {}, earned = [];
    for (const a of ACC) {
      const n = need && need[a.id] !== undefined ? need[a.id] : a.need;
      if (P.acc[a.id] || !((S[a.stat] | 0) >= n)) continue;
      P.acc[a.id] = 1; earned.push(a.id);
      if (a.reward.t === 'title' && P.titles.indexOf(a.reward.id) < 0) P.titles.push(a.reward.id);
      if (a.reward.t === 'fn') P.fn[a.reward.id] = 1;
    }
    return { prof: P, earned };
  }
  /* Audit 3 A3-07: a choice, including taking the title off, is stamped with its time (at, default now) so a merge keeps the latest choice */
  function setTitle(prof, id, at) {
    const P = clean(prof);
    if (id === '' || P.titles.indexOf(id) >= 0) { P.title = id || ''; P.tat = Math.max((P.tat || 0) + 1, int(at === undefined ? (typeof Date !== 'undefined' ? Date.now() : 1) : at, 1, 1e13)); }
    return P;
  }

  /* ----- the Corporate Conspiracy ----- */
  // where each clue turns up, and what it points to. Found in any order; each names the next thread to pull. The ending stays open
  const CLUES = Object.freeze([
    Object.freeze({ k: 0, name: 'A shredded memo', where: 'inside a friendly vending machine', text: 'Half a memo: "...the floor plans do not match the elevator shafts..."', points: 2 }),
    Object.freeze({ k: 1, name: 'A badge with no photo', where: 'dropped by an unmasked y\u014dkai', text: 'An employee badge issued to nobody, signed off by a Manager.', points: 3 }),
    Object.freeze({ k: 2, name: 'Between floors', where: 'from the night custodian', text: 'One elevator stops where no floor is listed.', points: 4 }),
    Object.freeze({ k: 3, name: 'The impostor\u2019s orders', where: 'carried by the Impostor Manager', text: 'Orders from above the executives, with the signature torn off.', points: 4 }),
    Object.freeze({ k: 4, name: 'A cold spot', where: 'where something pale drifted', text: 'A former employee\u2019s whisper: "Ask who founded the company."', points: null }),
  ]);
  const OPEN = 'The trail leads above the Chief Executive. Who is behind it, and how the file ends, is not written yet.';
  function clueFind(prof, k, runId) {
    const P = clean(prof), key = String(k);
    if (!CLUES[k] || P.cons.found[key]) return { prof: P, first: false };
    P.cons.found[key] = String(runId || '?').slice(0, 60); delete P.cons.seen[key];
    P.cons.miss = P.cons.miss.filter(x => x !== k);
    return { prof: P, first: true };
  }
  // a clue was on offer this run (its source appeared) but not yet taken: if the run ends without it, it becomes recoverable
  function clueSeen(prof, k, runId) { const P = clean(prof), key = String(k); if (CLUES[k] && !P.cons.found[key]) P.cons.seen[key] = String(runId || '?').slice(0, 60); return P; }
  function clueRunEnd(prof, runId) {
    const P = clean(prof), run = String(runId || '');
    for (const key in P.cons.seen) if (!P.cons.found[key] && (!run || P.cons.seen[key] === run) && P.cons.miss.indexOf(+key) < 0) P.cons.miss.push(+key);
    for (const key in P.cons.seen) if (!run || P.cons.seen[key] === run) delete P.cons.seen[key];
    return P;
  }
  function clueRecover(prof) { const P = prof || blank(); const m = (P.cons.miss || []).filter(k => !P.cons.found[String(k)]); return m.length ? Math.min.apply(null, m) : -1; }
  function progress(prof) {
    const P = prof || blank(), found = CLUES.filter(c => P.cons.found[String(c.k)]).map(c => c.k);
    const started = found.length > 0;
    const next = started ? CLUES.filter(c => !P.cons.found[String(c.k)]).map(c => c.k) : [];
    return { started, found, total: started ? CLUES.length : 0, next, done: found.length === CLUES.length, open: found.length === CLUES.length ? OPEN : '' };
  }

  /* ----- the Personnel File ----- */
  const SECTIONS = Object.freeze([
    { id: 'profile', name: 'Employee Profile' }, { id: 'reviews', name: 'Performance Reviews' }, { id: 'manual', name: 'Training Manual' },
    { id: 'staff', name: 'Employee Directory' }, { id: 'mgmt', name: 'Management Directory' }, { id: 'recipes', name: 'Recipe Book' },
    { id: 'assets', name: 'Corporate Assets' }, { id: 'conf', name: 'Confidential Files' }, { id: 'history', name: 'Employment History' },
  ]);
  const BAR = '\u2588\u2588\u2588\u2588\u2588\u2588';
  // one entry: label, text, vis (public, classified, redacted, unlisted), found (the profile has it: shown in full whatever its vis),
  // hint (what a classified entry shows instead of its text)
  function entry(label, text, vis, found, hint) { return { label: String(label), text: String(text || ''), vis: VIS.indexOf(vis) >= 0 ? vis : 'public', found: !!found, hint: hint || '' }; }
  // what the player sees: found entries in full; public ones in full; classified ones by label and hint; redacted ones as bars (counted);
  // unlisted ones not at all (no label, no line, no count)
  function view(entries) {
    const out = [];
    for (const e of entries || []) {
      if (e.found || e.vis === 'public') out.push({ label: e.label, text: e.text, state: e.found ? 'found' : 'public' });
      else if (e.vis === 'classified') out.push({ label: e.label, text: e.hint || 'Classified.', state: 'classified' });
      else if (e.vis === 'redacted') out.push({ label: BAR, text: BAR + ' ' + BAR, state: 'redacted' });
    }
    return out;
  }
  // totals that never count an unlisted entry the profile has not found
  function totals(entries) {
    let listed = 0, known = 0;
    for (const e of entries || []) { if (!e.found && e.vis === 'unlisted') continue; listed++; if (e.found) known++; }
    return { listed, known };
  }
  // search over what is visible only (labels and texts a player can read now)
  function search(sections, q) {
    const s = String(q || '').trim().toLowerCase(); if (!s) return [];
    const out = [];
    for (const S of sections || []) for (const e of view(S.entries)) if (e.state !== 'redacted' && (e.label + ' ' + e.text).toLowerCase().indexOf(s) >= 0) out.push({ sec: S.id, label: e.label });
    return out;
  }
  // the accomplishment list as File entries (unlisted ones stay out until earned; a classified one shows its hint)
  function accEntries(prof, stats, need) {
    const P = prof || blank(), S = stats || {};
    return ACC.map(a => {
      const n = need && need[a.id] !== undefined ? need[a.id] : a.need, got = !!P.acc[a.id];
      const rw = a.reward.t === 'title' ? 'Title: ' + TITLES[a.reward.id] : a.reward.name;
      return Object.assign(entry(FAM_NAME[a.fam] + ' \u00b7 ' + a.name, (got ? 'Earned. ' : 'Progress ' + Math.min(n, S[a.stat] | 0) + ' of ' + n + '. ') + 'Reward: ' + rw, a.vis, got, a.hint), { fam: a.fam, id: a.id });
    });
  }
  // the investigation's File entries: unlisted until the first clue; then every clue is listed (found ones in full, the rest redacted)
  function clueEntries(prof) {
    const P = prof || blank(), pr = progress(P);
    if (!pr.started) return CLUES.map(c => entry(c.name, c.text, 'unlisted', false));
    const out = CLUES.map(c => entry('Clue ' + (c.k + 1) + ' \u00b7 ' + c.name, c.text + (c.points !== null ? ' (Points to clue ' + (c.points + 1) + '.)' : ''), 'redacted', !!P.cons.found[String(c.k)]));
    const miss = clueRecover(P);
    if (miss >= 0) out.push(entry('Missed clue on file', 'Records at the Crossroads has a copy of clue ' + (miss + 1) + ' for your next visit.', 'public', true));
    if (pr.done) out.push(entry('Conclusion', OPEN, 'public', true));
    return out;
  }

  /* ----- Employment History ----- */
  function histAdd(prof, h) {
    const P = clean(prof); if (!h || !isStr(h.id, 60) || P.hist.some(x => x.id === h.id)) return { prof: P, added: false };
    P.hist.push({ id: h.id, end: h.end === 'win' ? 'win' : 'lose', n: int(h.n, 0, 99999), rooms: int(h.rooms, 0, 9999), kills: int(h.kills, 0, 99999), reach: isStr(h.reach, 40) ? h.reach : '', mode: isStr(h.mode, 16) ? h.mode : 'solo' });
    P.hist = P.hist.slice(-NUM.hist);
    return { prof: P, added: true };
  }

  /* ----- two copies of one profile (this device and the account, or a save from another build) -----
     Progress here only grows, so the join keeps the most of both and is the same in either order: a count takes the larger side, never
     the sum (one event recorded on both copies must not count twice); sets and counted keys join; the night custodian's stage moves with
     the last choice made at that stage; a clue found on either copy is found. The one free choice, the title worn, follows the copy whose
     choice is the latest (Audit 3 A3-07: a title taken off on purpose stays off, in either order); when neither copy stamped a choice (older
     builds) it follows `prefer` ('a' or 'b': the newer save) and falls back to the other copy's title. Audit 2 P0, profile erasure */
  function merge(a, b, prefer) {
    const P = clean(prefer === 'b' ? b : a), Q = clean(prefer === 'b' ? a : b), o = clone(P);
    const join = (x, y, cap) => { const out = x.slice(); for (const v of y) if (out.indexOf(v) < 0) out.push(v); return cap ? out.slice(-cap) : out; };
    const max = (x, y) => { for (const k in y) x[k] = Math.max(x[k] | 0, y[k] | 0); };
    max(o.enc, Q.enc); max(o.c, Q.c);
    const rk = r => [r.stage, r.met, r.runs.length];
    const ra = rk(o.reg), rb = rk(Q.reg), qAhead = rb[0] !== ra[0] ? rb[0] > ra[0] : rb[1] !== ra[1] ? rb[1] > ra[1] : rb[2] > ra[2];
    const runs = qAhead ? join(Q.reg.runs, o.reg.runs, 32) : join(o.reg.runs, Q.reg.runs, 32);
    if (qAhead) o.reg = clone(Q.reg);
    o.reg.runs = runs;
    o.unm = Math.max(o.unm, Q.unm); o.spirit = Math.max(o.spirit, Q.spirit);
    for (const k in Q.sm) {
      const x = o.sm[k], y = Q.sm[k];
      o.sm[k] = x ? { first: x.first || y.first ? 1 : 0, n: Math.max(x.n, y.n), keys: join(x.keys, y.keys, 64) } : clone(y);
    }
    for (const k in Q.acc) o.acc[k] = 1;
    for (const k in Q.learned) o.learned[k] = 1;
    for (const k in Q.fn) o.fn[k] = 1;
    o.h = hJoin(hSeal(o.h, o.ids), hSeal(Q.h, Q.ids));   // follow-up X3: either copy's counted keys stay counted
    o.ids = join(o.ids, Q.ids, 400);
    o.titles = join(o.titles, Q.titles).slice(0, 64);
    const ta = o.tat || 0, tb = Q.tat || 0;   // times: never through | (32 bits)
    if (ta || tb) { const C = tb > ta ? Q : o; o.title = C.title && o.titles.indexOf(C.title) >= 0 ? C.title : ''; o.tat = Math.max(ta, tb); }
    else o.title = o.title && o.titles.indexOf(o.title) >= 0 ? o.title : Q.title && o.titles.indexOf(Q.title) >= 0 ? Q.title : '';
    for (const k in Q.cons.found) if (!o.cons.found[k]) o.cons.found[k] = Q.cons.found[k];
    for (const k in Q.cons.seen) if (!o.cons.seen[k]) o.cons.seen[k] = Q.cons.seen[k];
    for (const k in o.cons.found) delete o.cons.seen[k];
    o.cons.miss = join(o.cons.miss, Q.cons.miss).filter(x => !o.cons.found[x]);
    // the preferred copy's runs count as the most recent ones when the history is full
    o.hist = Q.hist.filter(h => !o.hist.some(x => x.id === h.id)).concat(o.hist).slice(-NUM.hist);
    return clean(o);
  }

  return { forget, VERSION, VIS, SAFE, NUM, PROPS, TEMPER, TEMPERS, KINDS, DISGUISE, SPIRIT, REGULAR, SECRET_MGMT, TITLES, EXCLUSIVE, FAMS, FAM_NAME, ACC, CLUES, OPEN, SECTIONS, BAR,
    blank, clean, once, seen, bump, safe, encounter, met, mimicAct, tellLabel, unmask, spiritSeen, meet, regularLine,
    standIn, tierCount, settle, smKnown, extraOpen, rewardStatus, inventory, grantable, award, setTitle,
    clueFind, clueSeen, clueRunEnd, clueRecover, progress, entry, view, totals, search, accEntries, clueEntries, histAdd, merge, hash, accIds: ACC_IDS };
})();
if (typeof module !== 'undefined') module.exports = Personnel;
