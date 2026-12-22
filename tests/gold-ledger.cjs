// A ledger of every gold change on each client, checked against its source (Testing 1 Round 7, priority 2; the Round 6 retest showed the
// earlier reader accepted [1004,12] beside one fallen foe, and the same payout recorded 50 steps apart by the two clients).
//
// install(P, from, n) puts an observation-only recorder in a client: for each game step it keeps every hero's wallet and the standing foes
// at the start, and inside the step every reward source as it runs (the game's kill, friendly encounter, coins and Room prize), with the
// facts its amount depends on (taken before it runs) and every wallet before and after it. A step the game plays again after a late press
// writes its row again, so only the last play of a settled step counts.
//
// verify(rows of each client, opts) is a separate reader in plain Node. It never trusts a recorded amount: it works out what each source
// must pay, and to whom, from this file's own copy of the reward rules, and checks
//   1. the rows: every step from the first to the last is there, once, in order, and each step starts with the gold the last one ended with;
//   2. every source: a real one (a foe that stood at the step's start and fell in it, once; the encounter turning done with that hero in
//      reach; a coin taken; the Room won), the exact amount, the exact recipients;
//   3. every step: the change of each wallet is exactly the sum of that step's sources (nothing unexplained, none unpaid);
//   4. the clients: the same sources, amounts, recipients and wallets at the same step on both.
"use strict";
/* what each foe pays (index.html EN and defFoe, copied here on purpose: a changed table must be noticed) */
const FOE_GOLD = { bh_grunt: 1, bh_spread: 1, bh_sniper: 2, bh_ringer: 2, bh_bat: 0, bh_warden: 0, bh_core: 4, cr_mite: 1, cr_wader: 2, cr_torch: 2, cr_ram: 2, cr_sparker: 2, cr_leaker: 3, cr_smelter: 10,
  dr_tapper: 1, dr_stepper: 1, dr_flutter: 1, dr_jelly: 1, dr_jellyo: 1, dr_brute: 3, dr_pod: 1, dr_guard: 4, dr_warden: 8, pl_wisp: 1, pl_hop: 1, pl_cling: 2, pl_cinder: 3, pl_skull: 2, pl_murk: 2, pl_lamp: 0, pl_maw: 0,
  sw_mite: 0, sw_crawler: 0, sw_drifter: 0, sw_brute: 1, sw_dart: 0, sw_bramble: 0, sw_hoarder: 5, sw_mother: 0, tr_shade: 1, tr_lobber: 1, tr_lancer: 1, tr_brute: 3, tr_warden: 4,
  tv_snake: 1, tv_bat: 1, tv_spider: 1, tv_float: 2, tv_drone: 1, tv_wraith: 3, tv_brute: 4, tv_mummy: 2, tv_slab: 0, fb_link: 1, fb_chair: 0, ar_boss: 0,
  grub: 0, charger: 2, spitter: 1, bomber: 0, bulwark: 2, keeper: 0, crawler: 1, spiker: 2, floater: 1, clinger: 2, hopper: 2, cinder: 3, shellback: 2, skull: 2, murk: 2 };
const GIFT = 8, HURT = 0.8, REACH = 0.65, ROOM = 3, RICH = 3;

const RECORDER = `(() => {
  if (window.__gl) return 1;
  const RS = window.__RS, L = window.__gl = { rows: new Map(), cur: null, src: [] };
  const wal = () => g.ps.map(q => walletOf(q));
  const heroes = () => g.ps.map(q => ({ x: q.x, z: q.z, hp: q.hp, maxHp: q.maxHp, dead: !!q.dead, down: !!q.down, out: !!q.mwOut, team: q.team === undefined ? null : q.team, visitor: !!(g.pvp && q.mwH !== g.mwW) }));
  const note = (k, facts, fn, self, args) => {
    if (!RS.sim || !L.cur) return fn.apply(self, args);
    const e = Object.assign({ k }, facts(), { w0: wal(), earned: [] });
    L.src.push(e);
    try { return fn.apply(self, args); }
    finally { L.src.pop(); e.w1 = wal(); if (e.after) e.after(e); delete e.after; if (k !== 'gift' && k !== 'coin' || JSON.stringify(e.w0) !== JSON.stringify(e.w1) || e.done0 !== e.done1) L.cur.ev.push(e); }
  };
  const kill0 = kill, earn0 = earn, tick0 = pfRoomTick, room0 = payRoom, coin0 = updateCoins;
  kill = function (e, quiet) {
    if (!e || e.dead) return kill0.apply(this, arguments);
    return note('kill', () => ({ id: e.id, type: e.type, elite: !!e.elite, quiet: quiet === undefined ? null : quiet, by: g.ps.indexOf(g.p), rich: g.twist === 'rich',
      piggy: hasCharm('piggy') | 0, piggyN: g.piggyN | 0, magnet: lv('magnet') | 0, midas: !!hasMast('midas'), midasN: g.midasN | 0, ps: heroes(), after: x => { x.fell = !!e.dead; } }), kill0, this, arguments);
  };
  pfRoomTick = function () {
    const E = g.pfE; if (!E) return tick0.apply(this, arguments);
    return note('gift', () => ({ kind: E.kind, temper: E.temper || '', x: E.x, z: E.z, w: E.pr ? E.pr.w : null, d: E.pr ? E.pr.d : null, done0: !!E.done, ps: heroes(), after: x => { x.done1 = !!E.done; } }), tick0, this, arguments);
  };
  updateCoins = function () {
    const c0 = g.coins.filter(c => !c.dead);
    return note('coin', () => ({ ps: heroes(), after: x => { x.coins = c0.filter(c => c.dead && c.life > 0).map(c => c.n); } }), coin0, this, arguments);
  };
  payRoom = function (base) { return note('room', () => ({ base, rich: g.twist === 'rich', clover: cloverGold(), won: g.roomWon === true, ps: heroes() }), room0, this, arguments); };
  earn = function (n) { const s = L.src[L.src.length - 1]; if (s) s.earned.push(n); else if (RS.sim && L.cur && n) return note('earn', () => ({ n }), earn0, this, arguments); return earn0.apply(this, arguments); };
  L.at = f => { L.cur = { f, w: wal(), foes: g.enemies.filter(e => !e.dead && !e.off).map(e => e.id), ev: [] }; L.rows.set(f, L.cur); };
  return 1;
})()`;
function install(P, from, n) {
  P.ev(RECORDER);
  P.ev(`(() => { const A = window.__RB.atF = window.__RB.atF || {}; for (let f = ${from}; f <= ${from + n}; f++) { const prev = A[f], fr = f; A[f] = () => { window.__gl.at(fr); if (prev) prev(); }; } })()`);
}
/* the settled rows from the first recorded step to the step both clients have confirmed */
const read = (P, upTo) => JSON.parse(P.ev(`JSON.stringify([...window.__gl.rows.values()].filter(r => r.f <= ${upTo}).sort((a, b) => a.f - b.f))`));

const minus = (a, b) => a.map((v, i) => v - b[i]);
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/* the change each wallet must see from one source, or why the source is not a real one */
function due(e, row, paid) {
  const n = e.w0.length, zero = new Array(n).fill(0), living = e.ps ? e.ps.map((q) => !q.dead && !q.out && !q.visitor) : [];
  if (e.k === "kill") {
    if (!row.foes.includes(e.id)) return { why: "foe " + e.id + " was not standing at the step's start" };
    if (!e.fell) return { why: "foe " + e.id + " did not fall" };
    if (paid.has(e.id)) return { why: "foe " + e.id + " already paid at step " + paid.get(e.id) };
    paid.set(e.id, row.f);
    if (e.quiet === "silent") return { d: zero };
    if (!(e.type in FOE_GOLD)) return { why: "unknown foe " + e.type };
    let gold = FOE_GOLD[e.type]; if (e.elite) gold *= 3; if (e.rich) gold *= 2;
    if (e.piggy && e.piggyN + 1 >= 3) gold += e.piggy;
    if (e.magnet) gold = Math.round(gold * (1 + 0.5 * e.magnet));
    if (e.midas && e.midasN + 1 >= 2) gold++;
    const by = e.ps[e.by]; if (!by) return { why: "no hero to earn it" };
    if (by.visitor) gold = 0;
    return { d: e.ps.map((q, i) => (living[i] && (i === e.by || q.team === by.team) ? gold : 0)) };
  }
  if (e.k === "gift") {
    if (e.done0 || !e.done1) return { why: "the encounter did not turn done here" };
    if (e.kind !== "mimic" || e.temper !== "friendly") return { why: "not a friendly mimic: " + e.kind + " " + e.temper };
    const who = e.ps.findIndex((q, i) => living[i] && !q.down && Math.abs(q.x - e.x) < e.w + REACH && Math.abs(q.z - e.z) < e.d + REACH);
    if (who < 0) return { why: "no hero in reach of it" };
    return { d: e.ps.map((q, i) => (i === who && q.hp >= q.maxHp * HURT ? GIFT : 0)), who };
  }
  if (e.k === "coin") { const s = (e.coins || []).reduce((a, b) => a + b, 0); return s ? { d: living.map((l) => (l ? s : 0)) } : { why: "no coin was taken" }; }
  if (e.k === "room") {
    if (!e.won) return { why: "the Room was not won" };
    if (e.base !== ROOM + (e.rich ? RICH : 0) + e.clover) return { why: "a Room prize of " + e.base };
    return { d: e.w0.map((w, i) => (living[i] ? e.base + Math.min(3, Math.floor(w / 5)) : 0)) };
  }
  return { why: "gold from no known source (" + e.k + ")" };
}
/* opts.gift: { step, seat } the friendly gift that must be there, once, within two steps of the touch */
function verify(ledgers, opts = {}) {
  const faults = [], fault = (c, f, why, x) => faults.push(Object.assign({ client: c, step: f, why }, x || {}));
  const events = ledgers.map((rows, c) => {
    const paid = new Map(), out = [];
    if (rows.length < 2) { fault(c, null, "no settled steps recorded"); return out; }
    if (opts.from !== undefined && rows[0].f !== opts.from) fault(c, rows[0].f, "the record starts late", { from: opts.from });
    if (opts.upTo !== undefined && rows[rows.length - 1].f !== opts.upTo) fault(c, rows[rows.length - 1].f, "the record ends early", { upTo: opts.upTo });
    for (let i = 0; i + 1 < rows.length; i++) {
      const r = rows[i], nx = rows[i + 1], total = r.w.map(() => 0);
      if (nx.f !== r.f + 1) fault(c, r.f, "a step is missing or out of order", { next: nx.f });
      if (r.w.concat(nx.w).some((v) => !Number.isInteger(v) || v < 0)) fault(c, r.f, "a wallet is not a whole amount", { w: r.w });
      for (const e of r.ev) {
        const got = minus(e.w1, e.w0), D = due(e, r, paid);
        if (D.why) fault(c, r.f, D.why, { source: e.k, got });
        else if (!eq(got, D.d)) fault(c, r.f, "paid " + JSON.stringify(got) + ", due " + JSON.stringify(D.d), { source: e.k, id: e.id });
        got.forEach((v, k) => { total[k] += v; });
        out.push({ f: r.f, k: e.k, id: e.id === undefined ? null : e.id, type: e.type || null, d: got });
      }
      const step = minus(nx.w, r.w);
      if (!eq(step, total)) fault(c, r.f, "the wallets changed by " + JSON.stringify(step) + ", the step's sources paid " + JSON.stringify(total));
      const gone = r.foes.filter((id) => !nx.foes.includes(id)), fell = r.ev.filter((e) => e.k === "kill" && e.fell).map((e) => e.id);
      for (const id of gone) if (!fell.includes(id)) fault(c, r.f, "foe " + id + " is gone with no fall recorded");
      for (const id of fell) if (nx.foes.includes(id)) fault(c, r.f, "foe " + id + " was paid for and still stands");
    }
    if (opts.gift) {
      const G = out.filter((e) => e.k === "gift");
      if (G.length !== 1 || G[0].f < opts.gift.step || G[0].f > opts.gift.step + 2 || G[0].d[opts.gift.seat] !== GIFT) fault(c, G[0] ? G[0].f : null, "the friend's gift is not there once at the touch", { touch: opts.gift.step, gifts: G });
    }
    return out;
  });
  for (let c = 1; c < ledgers.length; c++) {
    const a = ledgers[0], b = ledgers[c];
    if (a.length !== b.length) fault(c, null, "the clients settled different steps", { n: [a.length, b.length] });
    for (let i = 0; i < Math.min(a.length, b.length); i++) {
      const ev = (r) => r.ev.map((e) => [e.k, e.id === undefined ? null : e.id, e.type || null, minus(e.w1, e.w0)]);
      if (a[i].f !== b[i].f || !eq(a[i].w, b[i].w) || !eq(ev(a[i]), ev(b[i]))) { fault(c, a[i].f, "the clients differ at this step", { w: [a[i].w, b[i].w], ev: [ev(a[i]), ev(b[i])], steps: [a[i].f, b[i].f] }); break; }
    }
  }
  return { ok: faults.length === 0, faults, events, steps: ledgers.map((r) => r.length) };
}
module.exports = { install, read, verify, FOE_GOLD, GIFT };
