// Controls for tests/gold-ledger.cjs (Testing 1 Round 7, priority 2; Round 8, priority 1): the Round 6 retest's two counterexamples, the
// Round 7 retest's own (forge.cjs, coin.cjs, the Crucible run), more forged records, and the legitimate rewards that must keep passing.
// Plain Node, no game page: the records are written here in the recorder's own form, on the steps and wallets of the run that explained the
// first [5,13] (csonline2: the gift at 753, a foe's gold at 854). tests/gold-live.cjs makes the same cases happen in the game itself.
// The Round 6 reader is kept below and run on the same cases: it accepts both of its counterexamples.
// Usage: node tests/gold-controls.cjs   (LIVE=<json written by coop-services-online.cjs with GOLD_OUT> adds the same forgeries on a live record)
"use strict";
const fs = require("fs");
const { verify, FORMAT } = require("./gold-ledger.cjs");
let bad = 0, n = 0;
const check = (name, ok, info) => { n++; if (!ok) bad++; console.log((ok ? "ok   " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info).slice(0, 900))); };
const copy = (x) => JSON.parse(JSON.stringify(x));
const HERO = { hp: 400, maxHp: 400, dead: false, down: false, out: false, ig: false, team: null, visitor: false };
const PS = (o) => [Object.assign({ x: -3, z: 2 }, HERO), Object.assign({ x: 1, z: 1.5 }, HERO, o || {})], FAR = { x: 4, z: -3 };
const KINDS = { 11: ["sw_mite", false], 12: ["sw_brute", false], 13: ["charger", false] }, ENC = { kind: "mimic", temper: "friendly", x: 1, z: 1, broken: false };
const OPEN = { trans: false, ui: null, hitstop: 0, dead: false, win: false, scene: "area", play: true };
/* a record from step 690 to 900 with the given sources, all consistent: a friendly mimic in the Room, the friend at it from opt.touch on
   (753 unless told). A source: { f, e, d } what it pays, in: [sources inside it, each { at: what the outer one had paid by then }].
   opt.gate: { step: gate }, opt.kinds, opt.twist, opt.area, opt.drops: { step: [coins dropped then] } */
function record(sources, opt = {}) {
  const rows = [], kinds = Object.assign({}, KINDS, opt.kinds), touch = opt.touch === undefined ? 753 : opt.touch; let w = (opt.w || [4, 4]).slice(), foes = Object.keys(kinds).map(Number), floor = [], done = false, over = false;
  const add = (a, b) => a.map((v, i) => v + b[i]);
  for (let f = 690; f <= 900; f++) {
    const gate = Object.assign({}, OPEN, (opt.gate || {})[f]), ticks = !gate.trans && !gate.ui && !gate.hitstop, ps = PS(f >= touch ? null : FAR); let sn = 0;
    const row = { v: FORMAT, f, w: w.slice(), foes: foes.slice(), kinds: foes.map((id) => kinds[id]), floor: copy(floor), enc0: Object.assign({}, ENC, { done }), room: { n: 1, scene: "area", area: opt.area || "swarm", i: 0, done: over, won: over, twist: opt.twist || null }, ev: [], gate };
    const put = (x, up) => {
      const e = Object.assign({ s: sn++, up, w0: w.slice(), ps: copy(ps), earned: [] }, copy(x.e)); let base = w.slice(), own = x.d;
      for (const k of x.in || []) { w = add(base, k.at); put(k, e.s); base = w.map((v, i) => v - k.at[i]); }
      w = add(base, own); e.w1 = w.slice(); row.ev.push(e);
      if (e.k === "kill" && e.fell) foes = foes.filter((id) => id !== e.id);
      if (e.k === "gift" && e.done1) done = true;
      if (e.k === "room") over = true;
      if (e.k === "coin") floor = e.floor.filter((c, i) => !e.gone[i]).map((c) => Object.assign({}, c, { life: c.life - 1 / 60 }));
    };
    for (const c of (opt.drops || {})[f] || []) { (row.pass = row.pass || []).push({ k: "drop", s: sn++, up: null, x: c.x, z: c.z, n: c.n, w0: w.slice(), w1: w.slice(), earned: [] }); floor.push({ x: c.x, z: c.z, n: c.n, life: 12, dead: false }); }
    const here = sources.filter((x) => x.f === f);
    for (const x of here) put(x, null);
    if (ticks && !here.some((x) => x.e.k === "gift")) (row.enc = row.enc || []).push(Object.assign({ k: "gift", s: sn++, up: null }, ENC, { w: 0.4, d: 0.3, done0: done, done1: done, ps: copy(ps), w0: w.slice(), w1: w.slice(), earned: [] }));
    if (floor.length && !here.some((x) => x.e.k === "coin")) { (row.pass = row.pass || []).push({ k: "coin", s: sn++, up: null, dt: 1 / 60, side: false, floor: copy(floor), ps: copy(ps), gone: floor.map(() => false), coins: [], w0: w.slice(), w1: w.slice(), earned: [] }); floor = floor.map((c) => Object.assign({}, c, { life: c.life - 1 / 60 })); }
    rows.push(row);
  }
  return rows;
}
const kill = (id, type, o) => Object.assign({ k: "kill", id, type, elite: false, quiet: null, by: 0, rich: false, piggy: 0, piggyN: 0, magnet: 0, midas: false, midasN: 0, via: [], cru: null, fell: true, earned: [({ sw_brute: 1, charger: 2, cr_mite: 1, cr_leaker: 3, sw_mite: 0 })[type]] }, o || {});
const gift = (o) => Object.assign({ k: "gift" }, ENC, { w: 0.4, d: 0.3, done0: false, done1: true }, o || {});
/* a coin pass: coins on the floor where the friend stands (1, 1.5) unless told, and which of them went */
const coin = (list, o) => Object.assign({ k: "coin", dt: 1 / 60, side: false, floor: list.map((c) => Object.assign({ x: 1, z: 1.2, n: 1, life: 5, dead: false }, c)), gone: list.map(() => true), coins: list.map((c) => c.n || 1), earned: list.map((c) => c.n || 1) }, o || {});
const GIFT = { f: 753, e: gift(), d: [0, 8] }, KILL = { f: 854, e: kill(12, "sw_brute"), d: [1, 1] };
const opts = { from: 690, upTo: 900, gift: { step: 753, seat: 1 } };
/* the Round 6 reader (coop-services-online.cjs at 94a81ed), fed the rows it kept: only the steps where a wallet had changed */
function round6(two) {
  const tr = two.map((rows) => { const out = []; let last = null, done = false; for (const r of rows) { const s = r.w.join(","); if (s !== last) { out.push({ f: r.f, gold: s, foes: r.foes.length, pf: done }); last = s; } if (r.ev.some((e) => e.k === "gift" && e.done1)) done = true; } return out; });
  const explain = (rows) => { const out = { mimic: 0, defeats: [], unexplained: [] };
    for (let i = 1; i < rows.length; i++) { const a = rows[i - 1], b = rows[i], ga = a.gold.split(",").map(Number), gb = b.gold.split(",").map(Number), d = gb.map((v, k) => v - ga[k]);
      if (!a.pf && b.pf) { if (d[0] === 0 && d[1] === 8) out.mimic++; else out.unexplained.push(d); } else if (b.foes < a.foes && d.every((v) => v >= 0)) out.defeats.push({ f: b.f, d }); else out.unexplained.push(d); }
    out.last = rows[rows.length - 1].gold; return out; };
  const ex = tr.map(explain);
  return ex.every((x) => x.mimic === 1 && !x.unexplained.length) && ex[0].last === ex[1].last && JSON.stringify(ex[0].defeats.map((x) => x.d)) === JSON.stringify(ex[1].defeats.map((x) => x.d)) && (ex[0].defeats.every((x, i) => x.f === ex[1].defeats[i].f));
}
const both = (s, o) => [record(s, o), record(s, o)];
/* the same payout moved by k steps in one client's record, everything else consistent */
const shifted = (list, i, k) => record(list.map((s, j) => (j === i ? Object.assign({}, s, { f: s.f + k }) : s)), list[i].e.k === "gift" ? { touch: list[i].f + k } : {});

const CRUC = { area: "crucible", kinds: { 12: ["cr_mite", false] } }, ENV = (o) => Object.assign({ earned: [1, 1], via: [["room", 12]], cru: { foe: true, env: true, bump: false, n0: 4, n1: 5 } }, o || {});
const DROP = { drops: { 820: [{ x: 1, z: 1.2, n: 2 }] } }, DROPFAR = { drops: { 820: [{ x: -1, z: -3, n: 2 }] } };
const STOP4 = { 753: { hitstop: 0.06 }, 754: { hitstop: 0.043333 }, 755: { hitstop: 0.026667 }, 756: { hitstop: 0.01 } };
/* ---- must pass ---- */
const good = [
  ["the traced run: the gift at 753, one foe's gold at 854, [4,4] to [5,13]", [GIFT, KILL]],
  ["the gift alone", [GIFT]],
  ["a foe falls in the same step as the gift", [Object.assign({}, KILL, { f: 753 }), GIFT]],
  ["two foes fall in one step", [GIFT, KILL, { f: 854, e: kill(13, "charger"), d: [2, 2] }]],
  ["a reward long after the gift, at the record's last played step", [GIFT, Object.assign({}, KILL, { f: 899 })]],
  ["a foe that pays nothing", [GIFT, { f: 800, e: kill(11, "sw_mite"), d: [0, 0] }, KILL]],
  ["an elite in a rich Room pays six times", [GIFT, { f: 854, e: kill(12, "charger", { elite: true, rich: true, earned: [12] }), d: [12, 12] }], { twist: "rich", kinds: { 12: ["charger", true] } }],
  ["a coin taken goes to both", [GIFT, { f: 820, e: coin([{ n: 2, life: 12 }]), d: [2, 2] }], { drops: { 820: [{ x: 1, z: 1.2, n: 2 }] } }],
  ["the Room won pays its prize and each hero's own interest", [GIFT, KILL, { f: 880, e: { k: "room", base: 3, rich: false, clover: 0, won: true, mini: false, boss: false, ot: false }, d: [4, 5] }]],
  /* Round 8 */
  ["a coin on its last tick is taken before it runs out", [GIFT, { f: 820, e: coin([{ n: 2, life: 0.001 }]), d: [2, 2] }], DROP],
  ["a coin runs out with nobody near and pays nothing", [GIFT, { f: 820, e: coin([{ x: -1, z: -3, n: 2, life: 0.001 }], { earned: [] }), d: [0, 0] }], DROPFAR],
  ["two coins and a gift in one step", [Object.assign({}, GIFT), { f: 753, e: coin([{ n: 1 }, { x: 1.1, n: 2 }]), d: [3, 3] }], { drops: { 753: [{ x: 1, z: 1.2, n: 1 }, { x: 1.1, z: 1.2, n: 2 }] } }],
  ["a Crucible foe felled by the Room pays twice", [GIFT, { f: 854, e: kill(12, "cr_mite", ENV()), d: [2, 2] }], CRUC],
  ["a Crucible foe felled by a shove pays twice", [GIFT, { f: 854, e: kill(12, "cr_mite", ENV({ via: [["shove", 12]], cru: { foe: true, env: false, bump: true, n0: 4, n1: 5 } })), d: [2, 2] }], CRUC],
  ["a Crucible foe felled by a plain blow pays once", [GIFT, { f: 854, e: kill(12, "cr_mite", { cru: { foe: true, env: false, bump: false, n0: 4, n1: 4 } }), d: [1, 1] }], CRUC],
  ["an elite Crucible foe: three times its gold, and its plain gold again", [GIFT, { f: 854, e: kill(12, "cr_mite", ENV({ elite: true, earned: [3, 1] })), d: [4, 4] }], { area: "crucible", kinds: { 12: ["cr_mite", true] } }],
  ["a leaker's blast fells another foe inside its own fall", [GIFT, { f: 854, e: kill(12, "cr_leaker", ENV({ earned: [3, 3], cru: { foe: true, env: true, bump: false, n0: 4, n1: 6 } })), d: [6, 6], in: [{ at: [6, 6], e: kill(13, "cr_mite", ENV({ via: [["room", 12], ["room", 13]], cru: { foe: true, env: true, bump: false, n0: 5, n1: 6 } })), d: [2, 2] }] }], { area: "crucible", kinds: { 12: ["cr_leaker", false], 13: ["cr_mite", false] } }],
  ["hitstop holds the gift back four steps, and it comes at the first step that ticks", [Object.assign({}, KILL, { f: 753 }), Object.assign({}, GIFT, { f: 757 })], { gate: STOP4 }],
];
for (const [name, s, o] of good) { const r = verify(both(s, o), opts); check("[accept] " + name, r.ok, r.faults); }
{ const s = [Object.assign({}, KILL, { e: Object.assign(kill(12, "sw_brute"), { ps: PS({ dead: true }) }), d: [1, 0] })], r = verify(both(s, { touch: 1e9 }), { from: 690, upTo: 900 }); check("[accept] a fallen friend gets no share", r.ok, r.faults); }

/* ---- must fail ---- */
const reject = (name, two, o, why) => { const r = verify(two, o || opts); check("[reject] " + name, !r.ok && (!why || r.faults.some((f) => why.test(f.why))), r.faults.slice(0, 3)); return two; };
{
  const A = both([GIFT, { f: 854, e: kill(12, "sw_brute"), d: [1000, 0] }]);
  check("(the Round 6 reader accepts the fabricated [1004,12])", round6(A) === true);
  reject("the retest's [1004,12]: 1000 gold beside one fallen foe, on both clients", A, null, /paid \[1000,0\], due \[1,1\]/);
  const A2 = both([GIFT, KILL]).map((rows) => { for (const r of rows) if (r.f > 854) r.w = [1004, 12]; return rows; });
  reject("the same with the source's own record left at +1", A2, null, /the wallets changed by \[1000,0\]/);
  const list = [GIFT, KILL], B = [record(list), shifted(list, 0, 50)];
  check("(the Round 6 reader accepts the gift recorded 50 steps apart)", round6(B) === true);
  reject("the retest's gift recorded 50 steps apart by the two clients", B, null, /clients differ/);
  reject("the same with no touch step given to the reader", [record(list), shifted(list, 0, 50)], { from: 690, upTo: 900 }, /clients differ/);
  reject("the gift 50 steps late on both clients", [shifted(list, 0, 50), shifted(list, 0, 50)], null, /not there once at the touch/);
  reject("a foe's gold one step apart", [record(list), shifted(list, 1, 1)], null, /clients differ/);
}
reject("the gift goes to the host", both([{ f: 753, e: gift(), d: [8, 0] }, KILL]), null, /due \[0,8\]/);
reject("the gift pays both", both([{ f: 753, e: gift(), d: [8, 8] }, KILL]), null, /due \[0,8\]/);
reject("the gift is 9", both([{ f: 753, e: gift(), d: [0, 9] }, KILL]), null, /due \[0,8\]/);
reject("the gift is paid twice", both([GIFT, { f: 760, e: gift(), d: [0, 8] }]), null, /not there once/);
reject("a gift with nobody in reach", both([GIFT], { touch: 1e9 }), null, /no hero in reach/);
reject("no gift at all", both([KILL]), null, /not there once/);
reject("a foe's gold reaches only one hero", both([GIFT, { f: 854, e: kill(12, "sw_brute"), d: [1, 0] }]), null, /due \[1,1\]/);
reject("a foe's gold is one too many", both([GIFT, { f: 854, e: kill(12, "sw_brute"), d: [2, 2] }]), null, /due \[1,1\]/);
reject("a foe's gold is not paid", both([GIFT, { f: 854, e: kill(12, "sw_brute"), d: [0, 0] }]), null, /due \[1,1\]/);
reject("one foe pays twice", both([GIFT, KILL]).map((rows) => { const r = rows.find((x) => x.f === 855), e = copy(rows.find((x) => x.f === 854).ev[0]); r.foes.push(12); r.kinds.push(KINDS[12]); e.w0 = r.w.slice(); e.w1 = r.w.map((v) => v + 1); r.ev.push(e); for (const x of rows) if (x.f > 855) x.w = x.w.map((v) => v + 1); return rows; }), null, /already paid/);
reject("a foe that never stood in the Room pays", both([GIFT, { f: 854, e: kill(99, "sw_brute"), d: [1, 1] }]), null, /was not standing/);
reject("a reward for a foe that did not fall", both([GIFT, { f: 854, e: kill(12, "sw_brute", { fell: false }), d: [1, 1] }]), null, /did not fall/);
reject("a foe disappears with no fall recorded", both([GIFT]).map((rows) => { for (const r of rows) if (r.f > 854) { r.foes = [11, 13]; r.kinds = [KINDS[11], KINDS[13]]; } return rows; }), null, /gone with no fall/);
reject("gold from nowhere", both([GIFT]).map((rows) => { for (const r of rows) if (r.f > 820) r.w = [5, 12]; return rows; }), null, /sources paid \[0,0\]/);
reject("gold earned outside every known source", both([GIFT, { f: 820, e: { k: "earn", n: 1 }, d: [1, 1] }]), null, /no known source/);
reject("gold lost", both([GIFT]).map((rows) => { for (const r of rows) if (r.f > 820) r.w = [3, 12]; return rows; }), null, /wallets changed/);
reject("a Room prize while the Room is not won", both([GIFT, { f: 880, e: { k: "room", base: 3, rich: false, clover: 0, won: false }, d: [3, 5] }]), null, /not won/);
reject("a step missing from both records", both([GIFT, KILL]).map((rows) => rows.filter((r) => r.f !== 800)), null, /missing/);
reject("one client's record stops early", [record([GIFT, KILL]), record([GIFT, KILL]).filter((r) => r.f <= 860)], null, /ends early/);
reject("empty records", [[], []], null, /no settled steps/);

/* ---- Round 8: the Round 7 retest's counterexamples (forge.cjs, coin.cjs), each against the reader's own reason ---- */
{
  const list = [GIFT, KILL], at = (rows, f) => rows.find((r) => r.f === f);
  /* every wallet after step f, or after the source that began at order s in it, raised by d */
  const raise = (rows, f, d) => { for (const r of rows) if (r.f > f) { r.w = r.w.map((v, i) => v + d[i]); for (const e of r.ev.concat(r.pass || [], r.enc || [])) { e.w0 = e.w0.map((v, i) => v + d[i]); e.w1 = e.w1.map((v, i) => v + d[i]); } } return rows; };
  const add = (rows, f, e, d) => { const r = at(rows, f), w = r.w.map((v, i) => v + r.ev.reduce((t, x) => t + (x.up === null ? x.w1[i] - x.w0[i] : 0), 0)); r.ev.push(Object.assign({ s: 90, up: null, ps: PS(), earned: [], w0: w, w1: w.map((v, i) => v + d[i]) }, e)); return raise(rows, f, d); };
  reject("both ends of the gift's host wallet raised by 1000, the change the same", both(list).map((rows) => { const e = at(rows, 753).ev.at(-1); e.w0[0] += 1000; e.w1[0] += 1000; return rows; }), null, /opens with \[1004,4\], the wallets stood at \[4,4\]/);
  reject("both ends of a foe's wallets raised by 1000", both(list).map((rows) => { const e = at(rows, 854).ev[0]; e.w0 = e.w0.map((v) => v + 1000); e.w1 = e.w1.map((v) => v + 1000); return rows; }), null, /a source opens with/);
  reject("a Room prize on invented opening wallets, [15,15] to [21,21]", both(list).map((rows) => add(rows, 760, { k: "room", base: 3, rich: false, clover: 0, won: true, mini: false, boss: false, ot: false, w0: [15, 15], w1: [21, 21] }, [6, 6])), null, /opens with \[15,15\], the wallets stood at \[4,12\]/);
  reject("the same prize on the true wallets, still for wallets it did not have", both(list).map((rows) => add(rows, 760, { k: "room", base: 3, rich: false, clover: 0, won: true, mini: false, boss: false, ot: false }, [6, 6])), null, /paid \[6,6\], due \[3,5\]/);
  reject("a Room prize, and the Room is not over in the next step", both([GIFT, { f: 880, e: { k: "room", base: 3, rich: false, clover: 0, won: true, mini: false, boss: false, ot: false }, d: [3, 5] }]).map((rows) => { for (const r of rows) r.room.done = r.room.won = false; return rows; }), null, /the Room is not over/);
  reject("a coin of 1000 with no coin behind it, as the retest wrote it", both(list).map((rows) => add(rows, 760, { k: "coin", coins: [1000] }, [1000, 1000])), null, /a coin source without its coins/);
  reject("the same with the coin's facts forged as well", both(list).map((rows) => add(rows, 760, coin([{ n: 1000 }]), [1000, 1000])), null, /not the ones that were on the floor/);
  reject("the same with a forged drop of 1000 too", both([GIFT, { f: 820, e: coin([{ n: 1000 }]), d: [1000, 1000] }], { drops: { 820: [{ x: 1, z: 1.2, n: 1000 }] } }), null, /a coin worth 1000 was dropped/);
  reject("another killer on the second client, the same gold", [record(list), record(list).map((r) => { for (const e of r.ev) if (e.k === "kill") e.by = 1; return r; })], null, /clients differ/);
  reject("another killer's position on the second client", [record(list), record(list).map((r) => { for (const e of r.ev) if (e.k === "kill") e.ps[0].x += 0.5; return r; })], null, /clients differ/);
  reject("no client at all", [], null, /0 clients recorded, 2 needed/);
  reject("only one client", [record(list)], null, /1 clients recorded, 2 needed/);
  reject("no record at all", null, null, /no clients recorded/);
  reject("a second client with no rows", [record(list), []], null, /no settled steps/);
  reject("a break between two sources of one step", both([Object.assign({}, KILL, { f: 753 }), GIFT]).map((rows) => { const e = at(rows, 753).ev[1]; e.w0 = [4, 4]; e.w1 = [4, 12]; return rows; }), null, /opens with \[4,4\], the wallets stood at \[5,5\]/);
  reject("a break between two steps", both(list).map((rows) => raise(rows, 800, [3, 3])), null, /wallets changed by \[3,3\]/);
  reject("two sources of one step in each other's order", both([Object.assign({}, KILL, { f: 753 }), GIFT]).map((rows) => { const [a, b] = at(rows, 753).ev; [a.s, b.s] = [b.s, a.s]; return rows; }), null, /a source opens with/);
  reject("every wallet of both records raised by 1000, against the wallets read apart", both(list, { w: [1004, 1004] }), Object.assign({ open: [4, 4], close: [5, 13] }, opts), /opens with \[1004,1004\], the game had \[4,4\]/);
  reject("a closing wallet the game did not have", both(list), Object.assign({ open: [4, 4], close: [6, 13] }, opts), /closes with \[5,13\], the game had \[6,13\]/);
  reject("a record that ends on a paying step", both(list).map((rows) => rows.filter((r) => r.f <= 854)), { from: 690, upTo: 854, gift: opts.gift }, /nothing closes it/);
  reject("a Round 7 record, without the facts", both(list).map((rows) => rows.map((r) => ({ f: r.f, w: r.w, foes: r.foes, ev: r.ev }))), null, /record of another format/);
  reject("a foe of another kind than the one that stood there", both([GIFT, { f: 854, e: kill(12, "charger"), d: [2, 2] }]), null, /foe 12 was \["sw_brute",false\]/);
  /* coins */
  const P1 = { f: 820, e: coin([{ n: 2, life: 12 }], { earned: [] }), d: [0, 0] };
  reject("a coin taken and nobody paid", both([GIFT, P1], DROP), null, /paid \[0,0\], due \[2,2\]/);
  reject("a coin on its last tick taken and nobody paid", both([GIFT, { f: 820, e: coin([{ n: 2, life: 0.001 }], { earned: [] }), d: [0, 0] }], DROP), null, /paid \[0,0\], due \[2,2\]/);
  reject("a coin taken, and the record calls the pass quiet", both([GIFT, P1], DROP).map((rows) => { const r = at(rows, 820); r.pass.push(r.ev.pop()); return rows; }), null, /calls the pass quiet/);
  reject("a coin taken and paid to one hero", both([GIFT, { f: 820, e: coin([{ n: 2, life: 12 }]), d: [2, 0] }], DROP), null, /paid \[2,0\], due \[2,2\]/);
  reject("a coin that ran out with nobody near is paid", both([GIFT, { f: 820, e: coin([{ x: -1, z: -3, n: 2, life: 0.001 }]), d: [2, 2] }], DROPFAR), null, /paid \[2,2\], due \[0,0\]/);
  reject("a coin out of reach is taken with time left", both([GIFT, { f: 820, e: coin([{ x: -1, z: -3, n: 2, life: 12 }]), d: [2, 2] }], DROPFAR), null, /do not match the heroes' reach/);
  reject("a coin vanishes from the floor", both([GIFT], DROPFAR).map((rows) => { for (const r of rows) if (r.f > 830) { r.floor = []; delete r.pass; } return rows; }), null, /do not follow from this step/);
  /* the Crucible */
  const mite = (o, d) => both([GIFT, { f: 854, e: kill(12, "cr_mite", ENV(o)), d }], CRUC), fact = (env, bump, n1) => ({ foe: true, env, bump, n0: 4, n1 });
  reject("a Room kill whose bonus is not paid", mite({ earned: [1] }, [1, 1]), null, /paid \[1,1\], due \[2,2\]/);
  reject("a Room kill whose bonus went missing on the way", mite({}, [1, 1]), null, /paid \[1,1\], due \[2,2\]/);
  reject("a bonus for a plain blow", mite({ via: [], cru: fact(false, false, 4) }, [2, 2]), null, /paid \[2,2\], due \[1,1\]/);
  reject("a bonus for a Room kill the Room did not strike", mite({ via: [] }, [2, 2]), null, /no blow from the Room/);
  reject("a bonus for a shove that never came", mite({ via: [], cru: fact(false, true, 5) }, [2, 2]), null, /does not match the blow/);
  reject("a shove kill the Crucible did not mark", mite({ earned: [1], via: [["shove", 12]], cru: fact(false, false, 4) }, [1, 1]), null, /does not match the blow/);
  reject("a bonus three times over", mite({ earned: [1, 1, 1] }, [3, 3]), null, /paid \[3,3\], due \[2,2\]/);
  reject("a bonus the Crucible did not count", mite({ cru: fact(true, false, 4) }, [2, 2]), null, /did not count/);
  reject("a Crucible bonus in another Room", both([GIFT, { f: 854, e: kill(12, "cr_mite", ENV()), d: [2, 2] }], { kinds: { 12: ["cr_mite", false] } }), null, /do not match the Room/);
  /* the encounter's first eligible step */
  const LATE = Object.assign({}, GIFT, { f: 757 });
  reject("the gift four steps late with nothing holding it back", both([LATE]), null, /touched the friendly mimic and nothing came of it/);
  check("  and the first eligible step it names is the touch itself", verify(both([LATE]), opts).touch.every((t) => t.eligible === 753), null);
  reject("the gift in a step hitstop holds back", both([GIFT], { gate: STOP4 }), null, /not there once at the touch/);
  reject("the gift one step after the first that ticks", both([Object.assign({}, GIFT, { f: 758 })], { gate: STOP4 }), null, /not there once at the touch/);
  reject("hitstop named on a step that still ticked the encounter", both([LATE], { gate: STOP4 }).map((rows) => { const r = at(rows, 755); r.enc = copy(at(rows, 752).enc); return rows; }), null, /ticked in a step that stops before it/);
  reject("steps skipped with no reason recorded", both([LATE], { gate: STOP4 }).map((rows) => { delete at(rows, 754).gate; return rows; }), null, /no reason recorded/);
}

if (process.env.LIVE) {
  const L = JSON.parse(fs.readFileSync(process.env.LIVE, "utf8")), r0 = verify(L.ledgers, L.opts);
  check("[live] the record as played passes", r0.ok, r0.faults);
  const pay = r0.events[0].find((e) => e.k === "kill" && e.d.some((v) => v > 0)), gf = r0.events[0].find((e) => e.k === "gift");
  check("[live] it holds a gift and a paid foe", !!pay && !!gf, r0.events[0]);
  if (pay && gf) {
    const big = copy(L.ledgers).map((rows) => { for (const r of rows) { for (const e of r.ev) if (e.k === "kill" && e.id === pay.id) e.w1 = [e.w1[0] + 999, e.w1[1]]; if (r.f > pay.f) r.w = [r.w[0] + 999, r.w[1]]; } return rows; });
    reject("[live] the paid foe's gold raised by 999 for the host on both clients", big, L.opts, /due/);
    const late = copy(L.ledgers), rows = late[1], from = rows.find((r) => r.f === gf.f), e = from.ev.find((x) => x.k === "gift"), to = rows.find((r) => r.f === gf.f + 50);
    if (to) { from.ev = from.ev.filter((x) => x !== e); for (const r of rows) if (r.f > gf.f && r.f <= gf.f + 50) { r.w = r.w.map((v, i) => v - gf.d[i]); r.ev.forEach((x) => { x.w0 = x.w0.map((v, i) => v - gf.d[i]); x.w1 = x.w1.map((v, i) => v - gf.d[i]); }); } e.w0 = to.w.slice(); e.w1 = e.w0.map((v, i) => v + gf.d[i]); to.ev.unshift(e); }
    reject("[live] the friend's gift moved 50 steps later on one client", late, L.opts, /clients differ|not there once/);
  }
}
console.log("\n" + (bad ? bad + " of " + n + " checks failed" : "all " + n + " checks passed"));
process.exit(bad ? 1 : 0);
