// A ledger of every gold change on each client, checked against its source (Testing 1 Round 7, priority 2; rebuilt in Round 8, priority 1,
// after the Round 7 retest showed it lost an unpaid pickup, refused a last-tick pickup and a real Crucible bonus, and accepted five forged
// histories: tests/gold-controls.cjs keeps every one of them).
//
// install(P, from, n) puts an observation-only recorder in a client. For each game step it keeps the state the step starts from (every
// wallet, the standing foes with their kinds, the coins on the floor, the encounter, the Room) and, inside the step, every reward source
// as it runs with the facts its amount depends on, taken before it runs, whether or not anything is paid: the game's kill (with the way the
// foe was hit and the Crucible's own flags), the encounter's tick, every pass over the coins, every coin dropped, the Room prize. It also
// keeps what decides if the step ticks the encounter at all (a screen, a transition, hitstop). A step the game plays again after a late
// press writes its row again, so only the last play of a settled step counts.
//
// verify(rows of each client, opts) is a separate reader in plain Node. It never trusts a recorded amount, and never works an amount back
// from what was received: from the facts and this file's own copy of the reward rules it works out what each source must pay and to whom.
//   1. the clients: both are there (opts.clients, 2 unless told), each with settled steps, every step once and in order;
//   2. the wallets are one unbroken chain: a step opens with what the last one closed with, each source opens with what the sources before
//      it left, a source inside another (a leaker's blast felling a foe) in its place between the outer one's own payments, and the last
//      source's close is the next step's opening. opts.open and opts.close, read apart from the ledger, tie the two ends down;
//   3. every source is real: a foe that stood at the step's start, of that kind, and fell in it, once; a coin that was dropped and is within
//      reach of the nearest hero, worked out again from the positions; an encounter that turned done at a hero's touch; a Room just won;
//   4. the exact amount, the exact heroes, and the game's own earn() asked for exactly that;
//   5. the clients agree on every fact of every source (who, what, where, how much), not only on the totals.
// A coin taken, a foe felled or an encounter touched with nothing paid is a fault too: the source is recorded on its own.
//
// The last row is the boundary: it only closes the step before it, so it may hold no paying source (settledRows ends on a quiet step).
//
// NOT covered, refused by name or as gold with no known source, never passed (UNSUPPORTED below): the Keeper, mini boss, boss, final and
// Overtime Rooms, a visitor's bonus in a run with rivals, a foe spawned and felled within one step, hostile and mischievous mimics, and
// every payment that is not a kill, coin, friendly mimic or ordinary Room (shop, Wagers, secrets, memos, trials, reviews, card refunds).
"use strict";
/* what each foe pays (index.html EN and defFoe, copied here on purpose: a changed table must be noticed) */
const FOE_GOLD = { bh_grunt: 1, bh_spread: 1, bh_sniper: 2, bh_ringer: 2, bh_bat: 0, bh_warden: 0, bh_core: 4, cr_mite: 1, cr_wader: 2, cr_torch: 2, cr_ram: 2, cr_sparker: 2, cr_leaker: 3, cr_smelter: 10,
  dr_tapper: 1, dr_stepper: 1, dr_flutter: 1, dr_jelly: 1, dr_jellyo: 1, dr_brute: 3, dr_pod: 1, dr_guard: 4, dr_warden: 8, pl_wisp: 1, pl_hop: 1, pl_cling: 2, pl_cinder: 3, pl_skull: 2, pl_murk: 2, pl_lamp: 0, pl_maw: 0,
  sw_mite: 0, sw_crawler: 0, sw_drifter: 0, sw_brute: 1, sw_dart: 0, sw_bramble: 0, sw_hoarder: 5, sw_mother: 0, tr_shade: 1, tr_lobber: 1, tr_lancer: 1, tr_brute: 3, tr_warden: 4,
  tv_snake: 1, tv_bat: 1, tv_spider: 1, tv_float: 2, tv_drone: 1, tv_wraith: 3, tv_brute: 4, tv_mummy: 2, tv_slab: 0, fb_link: 1, fb_chair: 0, ar_boss: 0,
  grub: 0, charger: 2, spitter: 1, bomber: 0, bulwark: 2, keeper: 0, crawler: 1, spiker: 2, floater: 1, clinger: 2, hopper: 2, cinder: 3, shellback: 2, skull: 2, murk: 2 };
const GIFT = 8, HURT = 0.8, REACH = 0.65, ROOM = 3, RICH = 3, COIN_REACH = 0.5, COIN_PULL = 2.2, COIN_SPEED = 8, COIN_LIFE = 12, STEP = 1 / 60, FORMAT = 8;
/* what one coin can be worth: 1 (props, tables, caches), 2 (Swarm lanterns, a beat at level 3), as every dropGold call in index.html has it */
const COIN_WORTH = [1, 2];
const UNSUPPORTED = {
  keeper: "the Belfry Keeper pays later, with the boss's own prize", bossRoom: "a boss or final Room's prize", mini: "a mini boss Room's prize", overtime: "an Overtime Room's prize",
  visitor: "a Crucible bonus earned by a visitor", side: "coins in a side-view Room",
  mimic: "a hostile or mischievous mimic, a disguise, a regular or a spirit", earn: "gold earned outside a kill, a coin or a Room (trials, Hush Held, side-view combos and pickups, reviews)",
  direct: "a wallet written with no reward source running (shop, sales, Wagers, secrets, memos, card refunds, blessings)",
};

const RECORDER = `(() => {
  if (window.__gl) return 1;
  const RS = window.__RS, L = window.__gl = { rows: new Map(), cur: null, src: [], via: [], n: 0 };
  const CRU = RB_EXTRA.find(x => x && x.stats && x.stats.roomKills !== undefined && x.bump !== undefined) || null;   // the Crucible's own state (read only)
  const live = () => !!(RS.sim && L.cur), wal = () => g.ps.map(q => walletOf(q));
  const heroes = () => g.ps.map(q => ({ x: q.x, z: q.z, hp: q.hp, maxHp: q.maxHp, dead: !!q.dead, down: !!q.down, out: !!q.mwOut, ig: !!q.mpIg, team: q.team === undefined ? null : q.team, visitor: !!(g.pvp && q.mwH !== g.mwW) }));
  const coins = () => g.coins.map(c => ({ x: c.x, z: c.z, n: c.n, life: c.life, dead: !!c.dead }));
  const room = () => ({ n: g.roomN | 0, scene: g.scene, area: g.area || null, i: g.areaRoom | 0, done: !!g.roomDone, won: g.roomWon === true, twist: g.twist || null });
  const enc = () => { const E = g.pfE; return E ? { kind: E.kind, temper: E.temper || '', x: E.x, z: E.z, done: !!E.done, broken: !!(E.pr && E.pr.dead) } : null; };
  /* keep(e, w0, w1): true when the source belongs among the step's events, false for a quiet pass (still kept, apart) */
  const note = (k, facts, fn, self, args, keep, quiet) => {
    if (!live()) return fn.apply(self, args);
    const cur = L.cur, up = L.src[L.src.length - 1], e = Object.assign({ k, s: L.n++, up: up ? up.s : null }, facts(), { w0: wal(), earned: [] }), after = e.after; delete e.after;
    L.src.push(e);
    try { return fn.apply(self, args); }
    finally { L.src.pop(); e.w1 = wal(); if (after) after(e); (!keep || e.earned.length || JSON.stringify(e.w0) !== JSON.stringify(e.w1) || keep(e) ? cur.ev : (cur[quiet] = cur[quiet] || [])).push(e); }
  };
  const kill0 = kill, earn0 = earn, tick0 = pfRoomTick, room0 = payRoom, coin0 = updateCoins, drop0 = dropGold, dmg0 = damageEnemy, eDmg0 = eDmg, eKill0 = eKill, lines0 = updateLines;
  /* the way each foe is being hit: the Room (eDmg, eKill) or a shove, for every foe in the chain */
  const way = (tag, fn, self, args) => { if (!live()) return fn.apply(self, args); L.via.push(tag); try { return fn.apply(self, args); } finally { L.via.pop(); } };
  eDmg = function (e) { return way(['room', e ? e.id : null], eDmg0, this, arguments); };
  eKill = function (e) { return way(['room', e ? e.id : null], eKill0, this, arguments); };
  damageEnemy = function (e, d, kx, kz, st, x) { return x && x.src === 'shove' ? way(['shove', e ? e.id : null], dmg0, this, arguments) : dmg0.apply(this, arguments); };
  kill = function (e, quiet) {
    if (!e || e.dead) return kill0.apply(this, arguments);
    return note('kill', () => ({ id: e.id, type: e.type, elite: !!e.elite, quiet: quiet === undefined ? null : quiet, by: g.ps.indexOf(g.p), rich: g.twist === 'rich',
      piggy: hasCharm('piggy') | 0, piggyN: g.piggyN | 0, magnet: lv('magnet') | 0, midas: !!hasMast('midas'), midasN: g.midasN | 0, ps: heroes(), via: L.via.map(v => v.slice()),
      cru: CRU && CRU.on && g.scene === 'area' && g.area === 'crucible' ? { foe: !!e.area, env: !!CRU.env, bump: !!CRU.bump, n0: CRU.stats.roomKills } : null,
      after: x => { x.fell = !!e.dead; if (x.cru) x.cru.n1 = CRU.stats.roomKills; } }), kill0, this, arguments);
  };
  pfRoomTick = function () {
    const E = g.pfE; if (!E || g.mode !== 'play') return tick0.apply(this, arguments);
    return note('gift', () => ({ kind: E.kind, temper: E.temper || '', x: E.x, z: E.z, w: E.pr ? E.pr.w : null, d: E.pr ? E.pr.d : null, broken: !!(E.pr && E.pr.dead), done0: !!E.done, ps: heroes(), after: x => { x.done1 = !!E.done; } }),
      tick0, this, arguments, e => e.done0 !== e.done1, 'enc');
  };
  updateCoins = function (dt) {
    const c0 = g.coins.slice(); if (!c0.length) return coin0.apply(this, arguments);
    return note('coin', () => ({ dt, side: g.view === 'side', floor: coins(), ps: heroes(), after: x => { x.gone = c0.map(c => !!c.dead); x.coins = c0.filter(c => c.dead).map(c => c.n); } }), coin0, this, arguments, e => e.gone.some(Boolean), 'pass');
  };
  dropGold = function (x, z, n) { return note('drop', () => ({ x, z, n: n || 1 }), drop0, this, arguments, () => false, 'pass'); };
  payRoom = function (base) { return note('room', () => ({ base, rich: g.twist === 'rich', clover: cloverGold(), won: g.roomWon === true, mini: !!g.mini, boss: g.scene === 'boss' || (g.scene === 'area' && (g.areaRoom === 3 || g.area === 'final')), ot: !!otOn(), ps: heroes() }), room0, this, arguments); };
  earn = function (n) { const s = L.src[L.src.length - 1]; if (s) s.earned.push(n); else if (live() && n) return note('earn', () => ({ n }), earn0, this, arguments); return earn0.apply(this, arguments); };
  /* the top of the game's update: what decides whether this step goes on to the encounter's tick */
  updateLines = function () { if (live() && !L.cur.gate) L.cur.gate = { trans: g.trans > 0, ui: g.ui || null, hitstop: g.hitstop > 0 ? +g.hitstop.toFixed(6) : 0, dead: !!(g.p && g.p.dead), win: g.winT > 0 || !!g.afterBoss, scene: g.scene, play: g.mode === 'play' }; return lines0.apply(this, arguments); };
  L.at = f => { const F = g.enemies.filter(e => !e.dead && !e.off); L.src.length = L.via.length = 0; L.n = 0;
    L.cur = { v: ${FORMAT}, f, w: wal(), foes: F.map(e => e.id), kinds: F.map(e => [e.type, !!e.elite]), floor: coins(), enc0: enc(), room: room(), ev: [] }; L.rows.set(f, L.cur); };
  return 1;
})()`;
function install(P, from, n) {
  P.ev(RECORDER);
  P.ev(`(() => { const A = window.__RB.atF = window.__RB.atF || {}; for (let f = ${from}; f <= ${from + n}; f++) { const prev = A[f], fr = f; A[f] = () => { window.__gl.at(fr); if (prev) prev(); }; } })()`);
}
/* the wallets as each hero's own build holds them, kept per step by a reading of its own (not walletOf, not the recorder): opts.open and close */
function purse(P, from, n) {
  P.ev(`(() => { const M = window.__purse = window.__purse || {}, A = window.__RB.atF = window.__RB.atF || {}; for (let f = ${from}; f <= ${from + n}; f++) { const prev = A[f], fr = f; A[f] = () => { M[fr] = g.ps.map(q => (q.B && q.B !== g.curB ? q.B.gold : g.gold) | 0); if (prev) prev(); }; } })()`);
}
const purseAt = (P, f) => JSON.parse(P.ev(`JSON.stringify(window.__purse && window.__purse[${f}] || null)`));
/* the settled rows from the first recorded step to the step both clients have confirmed */
const read = (P, upTo) => JSON.parse(P.ev(`JSON.stringify([...window.__gl.rows.values()].filter(r => r.f <= ${upTo}).sort((a, b) => a.f - b.f))`));
/* every client's rows from `from` to the last step at or before upTo where no client has a source running: the boundary */
function settledRows(pages, from, upTo) {
  const L = pages.map((P) => read(P, upTo).filter((r) => r.f >= from)); let end = Math.min(upTo, ...L.map((rows) => (rows.length ? rows[rows.length - 1].f : from)));
  while (end > from && L.some((rows) => rows.some((r) => r.f === end && r.ev.length))) end--;
  return { upTo: end, ledgers: L.map((rows) => rows.filter((r) => r.f <= end)) };
}

const minus = (a, b) => a.map((v, i) => v - b[i]), plus = (a, b) => a.map((v, i) => v + b[i]);
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const isW = (w, n) => Array.isArray(w) && w.length > 0 && (n === undefined || w.length === n) && w.every((v) => Number.isInteger(v) && v >= 0);
const lives = (q) => !q.dead && !q.out && !q.visitor;
/* who shares what a hero earns: the living heroes of this run on their side (index.html earnersOf) */
const share = (ps, by, n) => ps.map((q, i) => (lives(q) && (i === by || q.team === ps[by].team) ? n : 0));
/* the hero a coin turns to (index.html nearestP): the nearest one up and here; with none, the first */
function nearest(ps, x, z) { let b = -1, bd = 1e9; ps.forEach((q, i) => { if (q.dead || q.down || q.ig) return; const d = Math.hypot(q.x - x, q.z - z); if (d < bd) { bd = d; b = i; } }); return b < 0 ? 0 : b; }
/* one pass over the coins, worked out from the positions alone, in the game's own order (index.html updateCoins): the coin ages, the nearest
   hero is found, the coin is taken when that hero was within 0.5 before it moved, and only then does it run out */
function coinPass(e) {
  const taken = [], next = [], gone = [];
  for (const c of e.floor) {
    const life = c.life - e.dt, i = nearest(e.ps, c.x, c.z), p = e.ps[i]; let x = c.x, z = c.z, got = false;
    if (p && !p.visitor) { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz) || 0.001; if (d < COIN_PULL) { x += dx / d * COIN_SPEED * e.dt; z += dz / d * COIN_SPEED * e.dt; } got = d < COIN_REACH; }
    if (got) taken.push({ n: c.n, by: i });
    const dead = c.dead || got || life <= 0; gone.push(dead); if (!dead) next.push({ x, z, n: c.n, life, dead: false });
  }
  return { taken, next, gone };
}
const near = (a, b) => Math.abs(a - b) < 1e-6;
/* the same coins in the same order; a coin may have less time left than expected, never more */
const sameFloor = (a, b) => a.length === b.length && a.every((c, i) => near(c.x, b[i].x) && near(c.z, b[i].z) && c.n === b[i].n && c.life <= b[i].life + 1e-6);
const touching = (e) => (e.ps || []).findIndex((q) => lives(q) && !q.down && Math.abs(q.x - e.x) < e.w + REACH && Math.abs(q.z - e.z) < e.d + REACH);
const friendly = (e) => e.kind === "mimic" && e.temper === "friendly";
/* what a source must pay, in the order it pays it (parts), and the amounts the game's earn() must be asked for (calls); or why it is not a
   real source. run: the wallets it must have opened with */
function due(e, row, paid, run) {
  const n = run.length, zero = new Array(n).fill(0);
  if (e.k !== "earn" && (!Array.isArray(e.ps) || e.ps.length !== n)) return { why: "a source without its heroes (" + e.k + ")" };
  if (e.k === "kill") {
    const at = row.foes.indexOf(e.id);
    if (at < 0) return { why: "foe " + e.id + " was not standing at the step's start" };
    if (!eq(row.kinds[at], [e.type, e.elite])) return { why: "foe " + e.id + " was " + JSON.stringify(row.kinds[at]) + " at the step's start, not " + JSON.stringify([e.type, e.elite]) };
    if (!e.fell) return { why: "foe " + e.id + " did not fall" };
    if (paid.has(e.id)) return { why: "foe " + e.id + " already paid at step " + paid.get(e.id) };
    paid.set(e.id, row.f);
    if (e.quiet === "silent") return { parts: [], calls: [] };
    if (e.type === "keeper") return { why: "not supported: " + UNSUPPORTED.keeper };
    if (!(e.type in FOE_GOLD)) return { why: "unknown foe " + e.type };
    const by = e.ps[e.by]; if (!by) return { why: "no hero to earn it" };
    if (e.rich !== (row.room.twist === "rich")) return { why: "the Room's twist is " + row.room.twist };
    let gold = FOE_GOLD[e.type]; if (e.elite) gold *= 3; if (e.rich) gold *= 2;
    if (e.piggy && e.piggyN + 1 >= 3) gold += e.piggy;
    if (e.magnet) gold = Math.round(gold * (1 + 0.5 * e.magnet));
    if (e.midas && e.midasN + 1 >= 2) gold++;
    if (by.visitor) gold = 0;
    const parts = [share(e.ps, e.by, gold)], calls = [gold];
    /* the Crucible (index.html onFoeKill): a foe of the area felled by the Room itself or by a shove pays its plain gold a second time (one at
       least; no elite, rich or charm on it). The Crucible's own flag has to match the way the foe was hit, seen apart from it */
    if ((row.room.area === "crucible" && row.room.scene === "area") !== !!e.cru) return { why: "the Crucible's facts do not match the Room" };
    if (e.cru) {
      const via = e.via || [], room = via.some((v) => v[0] === "room"), shoved = via.some((v) => v[0] === "shove"), own = via.some((v) => v[0] === "shove" && v[1] === e.id);
      if (e.cru.env && !room) return { why: "a Room kill with no blow from the Room" };
      if (e.cru.bump && !shoved || !e.cru.bump && own && e.cru.foe) return { why: "a shove kill that does not match the blow" };
      const bonus = e.cru.foe && (e.cru.env || e.cru.bump);
      if (bonus && by.visitor) return { why: "not supported: " + UNSUPPORTED.visitor };
      if (bonus) { const b = FOE_GOLD[e.type] || 1; parts.push(share(e.ps, e.by, b)); calls.push(b); }
      if (!(e.cru.n1 - e.cru.n0 >= (bonus ? 1 : 0))) return { why: "the Crucible did not count its Room kill" };
      return { parts, calls, bonus };
    }
    return { parts, calls };
  }
  if (e.k === "gift") {
    if (e.done0 || !e.done1) return { why: "the encounter did not turn done here" };
    if (!friendly(e)) return { why: "not a friendly mimic: " + e.kind + " " + e.temper + ". Not supported: " + UNSUPPORTED.mimic };
    const E = row.enc0; if (E && (E.kind !== e.kind || E.temper !== e.temper || !near(E.x, e.x) || !near(E.z, e.z) || E.done)) return { why: "not the encounter that stood in the Room" };
    const who = touching(e); if (who < 0) return { why: "no hero in reach of it" };
    return { parts: [zero.map((v, i) => (i === who && e.ps[who].hp >= e.ps[who].maxHp * HURT ? GIFT : 0))], calls: [], who };
  }
  if (e.k === "coin") {
    if (!Array.isArray(e.floor) || !Array.isArray(e.gone)) return { why: "a coin source without its coins" };
    if (e.side) return { why: "not supported: " + UNSUPPORTED.side };
    if (e.dt !== STEP && !near(e.dt, STEP)) return { why: "a coin pass of " + e.dt + " s" };
    const P = coinPass(e); if (!eq(P.gone, e.gone)) return { why: "the coins gone do not match the heroes' reach", want: P.gone, got: e.gone };
    return { parts: P.taken.map((c) => share(e.ps, c.by, c.n)), calls: P.taken.map((c) => c.n), taken: P.taken };
  }
  if (e.k === "room") {
    for (const k of ["mini", "boss", "ot"]) if (e[k]) return { why: "not supported: " + UNSUPPORTED[{ mini: "mini", boss: "bossRoom", ot: "overtime" }[k]] };
    if (!e.won) return { why: "the Room was not won" };
    if (row.room.done) return { why: "this Room was already over" };
    if (e.rich !== (row.room.twist === "rich")) return { why: "the Room's twist is " + row.room.twist };
    if (e.base !== ROOM + (e.rich ? RICH : 0) + e.clover) return { why: "a Room prize of " + e.base };
    return { parts: [run.map((w, i) => (lives(e.ps[i]) ? e.base + Math.min(3, Math.floor(w / 5)) : 0))], calls: [] };
  }
  return { why: "gold from no known source (" + e.k + "). Not supported: " + UNSUPPORTED.earn };
}
/* does this step go on to the encounter's tick (index.html update, up to secTick)? */
const open = (G) => !!G && G.play && !G.trans && !G.ui && !(G.hitstop > 0) && !G.dead && !G.win && (G.scene === "room" || G.scene === "area");
const roomKey = (r) => JSON.stringify([r.n, r.scene, r.area, r.i]);
/* every number to a millionth, so a fact compares by its value and not by how it was written down */
const fact = (x) => JSON.stringify(x, (k, v) => (typeof v === "number" && !Number.isInteger(v) ? Math.round(v * 1e6) / 1e6 : v));
/* opts: clients (2), from and upTo (the steps the record must span), open and close (wallets read apart from the ledger),
   gift { step, seat }: the friend stood at the encounter from this step on. The gift must be there once, at the first step from then on that
   ticks the encounter at all, worked out from each step's own gate (a screen, a transition, hitstop), and go to that seat */
function verify(ledgers, opts = {}) {
  const faults = [], fault = (c, f, why, x) => faults.push(Object.assign({ client: c, step: f, why }, x || {})), touch = [];
  const need = opts.clients === undefined ? 2 : opts.clients;
  if (!Array.isArray(ledgers) || ledgers.length !== need) { fault(null, null, (Array.isArray(ledgers) ? ledgers.length : "no") + " clients recorded, " + need + " needed"); if (!Array.isArray(ledgers)) return { ok: false, faults, events: [], steps: [], touch }; }
  const events = ledgers.map((rows, c) => {
    const paid = new Map(), out = [];
    if (!Array.isArray(rows) || rows.length < 2) { fault(c, null, "no settled steps recorded"); return out; }
    if (rows.some((r) => !r || r.v !== FORMAT || !isW(r.w) || r.w.length !== rows[0].w.length || !Array.isArray(r.ev) || !Array.isArray(r.foes) || !Array.isArray(r.kinds) || r.kinds.length !== r.foes.length || !Array.isArray(r.floor) || !r.room)) { fault(c, null, "a row without its facts (a wallet that is not a whole amount, or a record of another format)"); return out; }
    if (opts.from !== undefined && rows[0].f !== opts.from) fault(c, rows[0].f, "the record starts late", { from: opts.from });
    if (opts.upTo !== undefined && rows[rows.length - 1].f !== opts.upTo) fault(c, rows[rows.length - 1].f, "the record ends early", { upTo: opts.upTo });
    if (opts.open && !eq(rows[0].w, opts.open)) fault(c, rows[0].f, "the record opens with " + JSON.stringify(rows[0].w) + ", the game had " + JSON.stringify(opts.open));
    if (opts.close && !eq(rows[rows.length - 1].w, opts.close)) fault(c, rows[rows.length - 1].f, "the record closes with " + JSON.stringify(rows[rows.length - 1].w) + ", the game had " + JSON.stringify(opts.close));
    if (rows[rows.length - 1].ev.length) fault(c, rows[rows.length - 1].f, "the record ends on a step with a source: nothing closes it");
    for (let i = 0; i + 1 < rows.length; i++) {
      const r = rows[i], nx = rows[i + 1], total = r.w.map(() => 0), seen = new Set();
      if (nx.f !== r.f + 1) fault(c, r.f, "a step is missing or out of order", { next: nx.f });
      /* the sources in the order they began, each inside the one that was running then */
      const kids = new Map([[null, []]]), all = r.ev.slice().sort((a, b) => a.s - b.s);
      for (const e of all) {
        if (!Number.isInteger(e.s) || seen.has(e.s) || !(e.up === null || seen.has(e.up))) { fault(c, r.f, "a source out of order", { source: e.k, s: e.s, up: e.up }); kids.get(null).push(e); if (Number.isInteger(e.s)) { seen.add(e.s); kids.set(e.s, []); } continue; }
        seen.add(e.s); kids.set(e.s, []); (kids.get(e.up) || kids.get(null)).push(e);
      }
      const walk = (e, run) => {
        const id = { source: e.k, id: e.id };
        if (!isW(e.w0, run.length) || !isW(e.w1, run.length)) { fault(c, r.f, "a source's wallets are not whole amounts", id); return run; }
        if (!eq(e.w0, run)) fault(c, r.f, "a source opens with " + JSON.stringify(e.w0) + ", the wallets stood at " + JSON.stringify(run), id);
        const D = due(e, r, paid, run), sub = kids.get(e.s) || [], sum = (l) => l.reduce(plus, run.map(() => 0));
        /* its own payments: all it changed, less what the sources inside it changed */
        let cur = e.w0; const own = []; for (const k of sub) { if (!isW(k.w0, run.length) || !isW(k.w1, run.length)) { fault(c, r.f, "a source's wallets are not whole amounts", { source: k.k }); continue; } own.push(minus(k.w0, cur)); cur = walk(k, k.w0); }
        own.push(minus(e.w1, cur));
        const got = sum(own);
        if (D.why) fault(c, r.f, D.why, Object.assign({ got }, id));
        else {
          if (!eq(got, sum(D.parts))) fault(c, r.f, "paid " + JSON.stringify(got) + ", due " + JSON.stringify(sum(D.parts)), id);
          else { /* between the sources inside it, only its own payments, in their order */
            let k = 0; for (const [j, d] of own.entries()) { let t = run.map(() => 0); while (k < D.parts.length && (j === own.length - 1 || !eq(t, d))) t = plus(t, D.parts[k++]); if (!eq(t, d)) { fault(c, r.f, "a payment out of its order", id); break; } }
          }
          if (!eq(e.earned, D.calls)) fault(c, r.f, "the game's earn was asked for " + JSON.stringify(e.earned) + ", due " + JSON.stringify(D.calls), id);
        }
        got.forEach((v, k) => { total[k] += v; });
        out.push({ f: r.f, k: e.k, id: e.id === undefined ? null : e.id, type: e.type || null, d: got, by: e.by === undefined ? null : e.by, bonus: !!D.bonus });
        return e.w1;
      };
      let run = r.w; for (const e of kids.get(null)) run = walk(e, run);
      const step = minus(nx.w, r.w);
      if (!eq(step, total) || !eq(run, nx.w)) fault(c, r.f, "the wallets changed by " + JSON.stringify(step) + ", the step's sources paid " + JSON.stringify(total) + (total.every((v) => v === 0) ? ". Not supported: " + UNSUPPORTED.direct : ""), { closes: run, next: nx.w });
      /* the foes */
      const gone = r.foes.filter((id) => !nx.foes.includes(id)), fell = r.ev.filter((e) => e.k === "kill" && e.fell).map((e) => e.id), moved = roomKey(r.room) !== roomKey(nx.room);
      for (const id of gone) if (!fell.includes(id) && !moved) fault(c, r.f, "foe " + id + " is gone with no fall recorded");
      for (const id of fell) if (nx.foes.includes(id)) fault(c, r.f, "foe " + id + " was paid for and still stands");
      if (r.ev.some((e) => e.k === "room") && !moved && !(nx.room.done && nx.room.won)) fault(c, r.f, "a Room prize, and the Room is not over");
      /* the coins: every pass and drop in order, from the floor the step opened with to the floor the next one opens with */
      let floor = r.floor;
      for (const e of r.ev.filter((x) => x.k === "coin" || x.k === "drop").concat(r.pass || []).sort((a, b) => a.s - b.s)) {
        if (e.k === "drop") { if (!COIN_WORTH.includes(e.n)) fault(c, r.f, "a coin worth " + e.n + " was dropped"); floor = floor.concat([{ x: e.x, z: e.z, n: e.n, life: COIN_LIFE, dead: false }]); continue; }
        if (!Array.isArray(e.floor) || !Array.isArray(e.ps) || !Array.isArray(e.gone)) { if (!r.ev.includes(e)) fault(c, r.f, "a coin source without its coins"); continue; }
        if (!sameFloor(e.floor, floor)) fault(c, r.f, "the coins here are not the ones that were on the floor", { here: e.floor, floor });
        const P = coinPass(e); if (!r.ev.includes(e) && (P.gone.some(Boolean) || !eq(e.w0, e.w1))) fault(c, r.f, "a coin was within reach or ran out, and the record calls the pass quiet", { taken: P.taken });
        floor = P.next;
      }
      if (!moved && !sameFloor(nx.floor, floor)) fault(c, r.f, "the coins on the floor do not follow from this step", { floor, next: nx.floor });
      /* the encounter: its tick runs exactly when the step's own gate lets it, and no friendly touch goes without its gift */
      const E = r.enc0, ticks = (r.enc || []).concat(r.ev.filter((e) => e.k === "gift"));
      if (E && r.gate && !moved && (ticks.length > 0) !== open(r.gate)) fault(c, r.f, ticks.length ? "the encounter ticked in a step that stops before it" : "the encounter did not tick in an open step", { gate: r.gate });
      for (const e of r.enc || []) if (friendly(e) && !e.done0 && !e.broken && touching(e) >= 0) fault(c, r.f, "a hero touched the friendly mimic and nothing came of it");
      if (E && nx.enc0 && !moved && near(E.x, nx.enc0.x) && near(E.z, nx.enc0.z) && E.done !== nx.enc0.done && !r.ev.some((e) => e.k === "gift" && e.done1)) fault(c, r.f, "the encounter turned done with no touch recorded");
    }
    if (opts.gift) {
      const G = out.filter((e) => e.k === "gift"), i0 = rows.findIndex((r) => r.f === opts.gift.step), i1 = i0 < 0 ? -1 : rows.findIndex((r, i) => i >= i0 && open(r.gate)), first = i1 < 0 ? null : rows[i1].f;
      const waited = i1 < 0 ? [] : rows.slice(i0, i1).map((r) => ({ f: r.f, gate: r.gate || null }));
      touch.push({ client: c, asked: opts.gift.step, eligible: first, waited });
      if (waited.some((w) => !w.gate)) fault(c, first, "a step skipped the encounter with no reason recorded", { waited });
      if (first === null) fault(c, opts.gift.step, "no step from the touch on ticks the encounter");
      if (G.length !== 1 || G[0].f !== first || G[0].d[opts.gift.seat] !== GIFT) fault(c, G[0] ? G[0].f : null, "the friend's gift is not there once at the touch", { touch: opts.gift.step, eligible: first, gifts: G });
    }
    return out;
  });
  for (let c = 1; c < ledgers.length; c++) {
    const a = ledgers[0], b = ledgers[c]; if (!Array.isArray(a) || !Array.isArray(b)) continue;
    if (a.length !== b.length) fault(c, null, "the clients settled different steps", { n: [a.length, b.length] });
    for (let i = 0; i < Math.min(a.length, b.length); i++) {
      if (fact(a[i]) === fact(b[i])) continue;
      const keys = [...new Set(Object.keys(a[i] || {}).concat(Object.keys(b[i] || {})))].filter((k) => fact((a[i] || {})[k]) !== fact((b[i] || {})[k])), k = keys[0];
      fault(c, a[i] && a[i].f, "the clients differ at this step", { in: keys, a: fact(a[i][k]).slice(0, 300), b: String(fact(b[i][k])).slice(0, 300) }); break;
    }
  }
  return { ok: faults.length === 0, faults, events, steps: ledgers.map((r) => (r ? r.length : 0)), touch };
}
module.exports = { install, read, purse, purseAt, settledRows, verify, open, FOE_GOLD, GIFT, UNSUPPORTED, FORMAT };
