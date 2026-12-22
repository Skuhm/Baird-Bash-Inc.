// Controls for tests/gold-ledger.cjs (Testing 1 Round 7, priority 2): the Round 6 retest's two counterexamples, more forged records, and the
// legitimate rewards that must keep passing. Plain Node, no game page: the records are written here in the recorder's own form, on the
// steps and wallets of the run that explained the first [5,13] (csonline2: the gift at 753, a foe's gold at 854).
// The Round 6 reader is kept below and run on the same cases: it accepts both counterexamples.
// Usage: node tests/gold-controls.cjs   (LIVE=<json written by coop-services-online.cjs with GOLD_OUT> adds the same forgeries on a live record)
"use strict";
const fs = require("fs");
const { verify } = require("./gold-ledger.cjs");
let bad = 0, n = 0;
const check = (name, ok, info) => { n++; if (!ok) bad++; console.log((ok ? "ok   " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info).slice(0, 900))); };
const copy = (x) => JSON.parse(JSON.stringify(x));
const PS = (o) => [{ x: -3, z: 2, hp: 400, maxHp: 400, dead: false, down: false, out: false, team: null, visitor: false }, Object.assign({ x: 1, z: 1.5, hp: 400, maxHp: 400, dead: false, down: false, out: false, team: null, visitor: false }, o || {})];
/* a record from step 690 to 900 with the given sources, all consistent */
function record(sources) {
  const rows = []; let w = [4, 4], foes = [11, 12, 13];
  for (let f = 690; f <= 900; f++) {
    const row = { f, w: w.slice(), foes: foes.slice(), ev: [] };
    for (const s of sources.filter((x) => x.f === f)) {
      const e = Object.assign({ w0: w.slice(), ps: PS(), earned: [] }, copy(s.e)); w = w.map((v, i) => v + s.d[i]); e.w1 = w.slice(); row.ev.push(e);
      if (e.k === "kill") foes = foes.filter((id) => id !== e.id);
    }
    rows.push(row);
  }
  return rows;
}
const kill = (id, type, o) => Object.assign({ k: "kill", id, type, elite: false, quiet: null, by: 0, rich: false, piggy: 0, piggyN: 0, magnet: 0, midas: false, midasN: 0, fell: true }, o || {});
const gift = (o) => Object.assign({ k: "gift", kind: "mimic", temper: "friendly", x: 1, z: 1, w: 0.4, d: 0.3, done0: false, done1: true }, o || {});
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
const both = (s) => [record(s), record(s)];
/* the same payout moved by k steps in one client's record, everything else consistent */
const shifted = (list, i, k) => record(list.map((s, j) => (j === i ? Object.assign({}, s, { f: s.f + k }) : s)));

/* ---- must pass ---- */
const good = [
  ["the traced run: the gift at 753, one foe's gold at 854, [4,4] to [5,13]", [GIFT, KILL]],
  ["the gift alone", [GIFT]],
  ["a foe falls in the same step as the gift", [Object.assign({}, KILL, { f: 753 }), GIFT]],
  ["two foes fall in one step", [GIFT, KILL, { f: 854, e: kill(13, "charger"), d: [2, 2] }]],
  ["a reward long after the gift, at the record's last played step", [GIFT, Object.assign({}, KILL, { f: 899 })]],
  ["a foe that pays nothing", [GIFT, { f: 800, e: kill(11, "sw_mite"), d: [0, 0] }, KILL]],
  ["an elite in a rich Room pays six times", [GIFT, { f: 854, e: kill(12, "charger", { elite: true, rich: true }), d: [12, 12] }]],
  ["a coin taken goes to both", [GIFT, { f: 820, e: { k: "coin", coins: [2] }, d: [2, 2] }]],
  ["the Room won pays its prize and each hero's own interest", [GIFT, KILL, { f: 880, e: { k: "room", base: 3, rich: false, clover: 0, won: true }, d: [4, 5] }]],
];
for (const [name, s] of good) { const r = verify(both(s), opts); check("[accept] " + name, r.ok, r.faults); }
{ const s = [Object.assign({}, KILL, { e: Object.assign(kill(12, "sw_brute"), { ps: PS({ dead: true }) }), d: [1, 0] })], r = verify(both(s), { from: 690, upTo: 900 }); check("[accept] a fallen friend gets no share", r.ok, r.faults); }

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
reject("a gift with nobody in reach", both([{ f: 753, e: gift({ x: 4 }), d: [0, 8] }]), null, /no hero in reach/);
reject("no gift at all", both([KILL]), null, /not there once/);
reject("a foe's gold reaches only one hero", both([GIFT, { f: 854, e: kill(12, "sw_brute"), d: [1, 0] }]), null, /due \[1,1\]/);
reject("a foe's gold is one too many", both([GIFT, { f: 854, e: kill(12, "sw_brute"), d: [2, 2] }]), null, /due \[1,1\]/);
reject("a foe's gold is not paid", both([GIFT, { f: 854, e: kill(12, "sw_brute"), d: [0, 0] }]), null, /due \[1,1\]/);
reject("one foe pays twice", both([GIFT, KILL]).map((rows) => { const r = rows.find((x) => x.f === 855), e = copy(rows.find((x) => x.f === 854).ev[0]); r.foes.push(12); e.w0 = r.w.slice(); e.w1 = r.w.map((v) => v + 1); r.ev.push(e); for (const x of rows) if (x.f > 855) x.w = x.w.map((v) => v + 1); return rows; }), null, /already paid/);
reject("a foe that never stood in the Room pays", both([GIFT, { f: 854, e: kill(99, "sw_brute"), d: [1, 1] }]), null, /was not standing/);
reject("a reward for a foe that did not fall", both([GIFT, { f: 854, e: kill(12, "sw_brute", { fell: false }), d: [1, 1] }]), null, /did not fall/);
reject("a foe disappears with no fall recorded", both([GIFT]).map((rows) => { for (const r of rows) if (r.f > 854) r.foes = [11, 13]; return rows; }), null, /gone with no fall/);
reject("gold from nowhere", both([GIFT]).map((rows) => { for (const r of rows) if (r.f > 820) r.w = [5, 12]; return rows; }), null, /sources paid \[0,0\]/);
reject("gold earned outside every known source", both([GIFT, { f: 820, e: { k: "earn", n: 1 }, d: [1, 1] }]), null, /no known source/);
reject("gold lost", both([GIFT]).map((rows) => { for (const r of rows) if (r.f > 820) r.w = [3, 12]; return rows; }), null, /wallets changed/);
reject("a Room prize while the Room is not won", both([GIFT, { f: 880, e: { k: "room", base: 3, rich: false, clover: 0, won: false }, d: [3, 5] }]), null, /not won/);
reject("a step missing from both records", both([GIFT, KILL]).map((rows) => rows.filter((r) => r.f !== 800)), null, /missing/);
reject("one client's record stops early", [record([GIFT, KILL]), record([GIFT, KILL]).filter((r) => r.f <= 860)], null, /ends early/);
reject("empty records", [[], []], null, /no settled steps/);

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
