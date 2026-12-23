// Testing 1 Round 7, priority 1: an R&D operation across link breaks, two whole clients (jsdom, simulated network).
// Every scenario plays the Break Room first (its checks read both heroes' records between steps, as the failing test did), then R&D.
// On both clients it keeps the whole hashed state at every hash step, so a difference names its first step and field, and it watches for
// any write to the shared state made outside the game step.
//   reported    the friend confirms and the link breaks at once for 2 s (the retest's sequence, the game's own 120-step fingerprints)
//   before      the link is already down when the friend confirms
//   late        the link breaks 150 ms after the confirm
//   repeat      four breaks: after the procedure, after the option, after the confirm, and again as it comes back
//   host        the host's own hero operates and the link breaks at once
//   both        both operate at the same time across a break
//   lag         120 +-60 ms, 5 % loss, a 3 s break
//   reversed    the other label hosts; the friend confirms and the link breaks at once
//   pausemap    the friend looks at the pause map (it asks whether the Lounge is open), then operates across a break
//   screens     both players open every service stop's screen and their pause map there (Break Room, R&D, Lounge, Mystery, Utility Closet)
//   control     the friend's phone alone is changed inside a game step: the game must report it on both clients (detection stays on)
// Usage: NODE_PATH=<jsdom, three@0.128> node tests/rnd-break.cjs   (ONLY=reported,lag  BUILD=<index.html>  REPEAT=2  OUT=<json>)
//        OLD_CUT=1, LAGGARD=<ms>: controls of the break itself (below)
//        OLD_READER=1 reads the records as the Round 6 test did (withP and rl() between steps)
"use strict";
const path = require("path"), fs = require("fs");
const K = require("./coop-kit.cjs");
const { setLink, sleep, until, rs, J, room, writes, script, calm, picks, GO, MAT, HERO, recs, health, firstDiff, btns, hidden } = K;
const file = process.env.BUILD || path.join(__dirname, "..", "index.html");
const ONLY = (process.env.ONLY || "").split(",").filter(Boolean), REPEAT = +(process.env.REPEAT || 1);
const checks = [], record = [];
let section = "";
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "ok   " : "FAIL ") + "[" + section + "] " + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 1200))); return !!ok; };
const oldRead = (P) => J(P, "g.ps.map(q => withP(q, () => ({ br: JSON.stringify(svc().br || {}), rl: JSON.stringify(rl().rv || {}) })))");
const read = (P) => { if (process.env.OLD_READER) oldRead(P); return recs(P); };
const down = (L) => setLink(L[0], L[1], { down: true }), up = (L) => setLink(L[0], L[1], { down: false });
const S = {
  reported: { ops: [1], hashEvery: 120, brk: [["confirm", 0, 2000]] },
  before: { ops: [1], brk: [["pre", 0, 2000]] },
  late: { ops: [1], brk: [["confirm", 150, 2000]] },
  repeat: { ops: [1], brk: [["proc", 0, 700], ["opt", 0, 700], ["confirm", 0, 1500], ["again", 250, 1200]] },
  host: { ops: [0], brk: [["confirm", 0, 2000]] },
  both: { ops: [0, 1], brk: [["confirm", 0, 2000]] },
  lag: { ops: [1], link: { lat: 120, jitter: 60, loss: 0.05 }, brk: [["confirm", 0, 3000]] },
  reversed: { ops: [1], labels: ["P2", "P1"], brk: [["confirm", 0, 2000]] },
  pausemap: { ops: [1], pause: true, brk: [["confirm", 0, 2000]] },
};

async function toRnd(pages, seats) {
  await script(pages, GO("break"), "to the Break Room");
  await script(pages, MAT([0, 1]), "both on the mat");
  await calm(pages, 60);
  btns(pages[0], "#brActs button")[0].click(); btns(pages[1], "#brActs button")[1].click();
  await calm(pages, 60);
  const r = pages.map(read);
  check("Break Room: both clients agree on both heroes", JSON.stringify(r[0]) === JSON.stringify(r[1]), r);
  btns(pages[1], "#brLeave")[0].click(); btns(pages[0], "#brLeave")[0].click();
  await calm(pages, 60);
  await script(pages, GO("rnd") + " for (const s of [0, 1]) withP(" + HERO("s") + ", () => { const P = POWERS.filter(x => !x.req && x.fam); gainPower(P[s].id); gainPower(P[s].id); gainPower(P[s + 4].id); });", "to R&D");
  await script(pages, MAT(seats), "on the mat");
  await calm(pages, 60);
}
/* Testing 1 Round 8: a break lasts its own time and, on a machine too busy to play that long's steps, until both clients have really played on
   guesses: AHEAD steps each past the last confirmed one (the check's own number, unchanged; the game stops at 40). Round 7 slept 700 ms and then
   counted: the retest's machine had played 16 and 10 steps by then, and the check rightly refused a break that broke nothing. No break is held
   longer than CUT_MAX (the game drops a silent player after 8 s): past it the link comes back and the check fails with what was reached. OLD_CUT=1: the Round 7 break (the control);
   LAGGARD=<ms>: a slow machine stood in for, every game step on both pages takes that much longer while the link is down */
const AHEAD = 30, CUT_MAX = 7000;
async function held(L, pages, ms, act) {
  const see = () => pages.map((P) => ({ f: rs(P, "RS.f"), conf: rs(P, "RS.T.conf()") })), a = see(), t0 = Date.now();
  const lag = (ms) => { if (process.env.LAGGARD) for (const P of pages) P.ev(`(() => { if (window.__lagStep === undefined) { const u0 = update; update = function () { const e = performance.now() + window.__lagStep; while (window.__lagStep && performance.now() < e); return u0.apply(this, arguments); }; } window.__lagStep = ${ms}; return 1; })()`); };
  lag(+process.env.LAGGARD || 0);
  down(L); if (act) { await sleep(120); act(); }
  await sleep(ms); const own = see();
  const enough = (l) => l.every((x) => x.f - x.conf >= AHEAD);
  if (!process.env.OLD_CUT) while (!enough(see()) && Date.now() - t0 < CUT_MAX) await sleep(15);
  const b = see(), wallMs = Date.now() - t0; lag(0); up(L);
  return { ms, wallMs, confBefore: a.map((x) => x.conf), confAtEnd: b.map((x) => x.conf), stepsPlayed: b.map((x, i) => x.f - a[i].f), aheadAtOwnTime: own.map((x) => x.f - x.conf), ahead: b.map((x) => x.f - x.conf), reached: enough(b) };
}
const brk = (L, pages, ms) => held(L, pages, ms);
async function scenario(name, k) {
  const C = S[name], L = C.labels || ["P1", "P2"];
  section = name + (REPEAT > 1 ? " " + (k + 1) : "");
  if (C.link) setLink(L[0], L[1], C.link); else setLink(L[0], L[1], { lat: 40, jitter: 8, loss: 0, down: false });
  const pages = await room(file, L, { hashEvery: C.hashEvery || 12 });
  const breaks = [];
  try {
    check("both answer their opening picks", await picks(pages));
    if (C.pause) {
      const P = pages[1]; P.ev("pauseGame()"); await sleep(150);
      check("the friend's pause map shows the way ahead (V, Dec 23: three steps, so not this map's Lounge yet)", !hidden(P, "pause") && P.w.document.querySelectorAll("#pmScroll .cmn").length === P.ev("CampaignMap.sight(mapCm().map, mapCm().run).ids.size"), P.w.document.getElementById("pauseMap").textContent.slice(0, 200));
      await calm(pages, 60); P.ev("resumeGame()"); await calm(pages, 130);
      check("a look at the pause map leaves both clients in step", pages.map(health).every((h) => !h.desync), pages.map(health));
    }
    await toRnd(pages, C.ops);
    const before = recs(pages[0]);
    const at = async (stage) => { for (const b of C.brk) if (b[0] === stage) { if (b[1]) await sleep(b[1]); breaks.push(Object.assign({ stage }, await brk(L, pages, b[2]))); } };
    for (const s of C.ops) btns(pages[s], "#rdBody button")[0].click();
    await at("proc"); await calm(pages, 30);
    for (const s of C.ops) btns(pages[s], "#rdBody button")[0].click();
    await at("opt"); await calm(pages, 30);
    const conf = C.ops.map((s) => btns(pages[s], "#rdRow button").find((b) => /Confirm/.test(b.textContent)));
    if (!check("every operator's preview is up", conf.every(Boolean), C.ops.map((s) => pages[s].w.document.getElementById("rdBody").textContent.slice(0, 120)))) throw Error("no preview");
    const pre = C.brk.find((b) => b[0] === "pre");
    if (pre) breaks.push(Object.assign({ stage: "pre" }, await held(L, pages, pre[2], () => conf.forEach((b) => b.click()))));
    else { conf.forEach((b) => b.click()); await at("confirm"); await at("again"); }
    await calm(pages, 260);
    await sleep(400);   // the last fingerprints cross
    const now = pages.map(read), h = pages.map(health), d = firstDiff(pages), w = pages.map(writes);
    check("each break stopped the presses (both clients ran ahead on guesses, up to the game's limit)", breaks.every((b) => b.ahead.every((n) => n >= AHEAD)), breaks);
    console.log("note: breaks " + JSON.stringify(breaks.map((b) => [b.stage, b.ms, b.wallMs, b.aheadAtOwnTime, b.ahead])));
    check("the operation landed once on each operator, on both clients; nobody else's build changed", now.every((r) => [0, 1].every((s) => C.ops.includes(s) ? r[s].bl !== before[s].bl && Object.values(JSON.parse(r[s].rv)).filter((v) => v.done).length === 1 : r[s].bl === before[s].bl)), { before, now });
    check("both clients agree on both heroes' builds and records", JSON.stringify(now[0]) === JSON.stringify(now[1]), now);
    check("the whole hashed state is the same on both clients at every compared step (" + d.steps + ")", d.steps >= (C.hashEvery ? 5 : 40) && d.differ === 0, d);
    check("nothing but the game step wrote the shared state (" + w.map((x) => x.gaps).join(" and ") + " gaps between steps watched)", w.every((x) => x.gaps > 100 && !x.list.length), w.map((x) => ({ gaps: x.gaps, n: x.list.length, first: x.list[0] })));
    check("both clients in step, no error, nobody dropped", h.every((x) => !x.desync && !x.err && x.drop === "in,in"), h);
    record.push({ name: section, labels: L, link: C.link || "40 +-8", breaks, health: h, diff: d, writes: w.map((x) => ({ gaps: x.gaps, n: x.list.length, first: x.list[0] || null })), before, now, errors: pages.map((P) => P.errors.slice(0, 3)) });
  } finally { up(L); for (const P of pages) P.close(); await sleep(200); }
}
/* every screen that reads a hero's records, opened by both players, with the pause map over it: none may write the shared state */
async function screens() {
  section = "screens";
  setLink("P1", "P2", { lat: 40, jitter: 8, loss: 0, down: false });
  const pages = await room(file, ["P1", "P2"], { hashEvery: 12 }), seen = {};
  try {
    await picks(pages);
    const ID = ["breakroom", "rnd", "lounge", "mystery", "shop"];
    for (const t of ["merchant", "mystery", "break", "lounge", "rnd"]) {
      for (const P of pages) { P.ev("pauseGame()"); }
      await sleep(80); for (const P of pages) P.ev("resumeGame()");
      await script(pages, (t === "lounge" ? "for (const s of [0, 1]) withP(" + HERO("s") + ", () => rlSet(RndLounge.grantPass(rl(), 'test:pass').s)); " : "") + GO(t), "to " + t);
      await script(pages, MAT([0, 1]), "on the mat"); await calm(pages, 60);
      seen[t] = pages.map((P) => ID.filter((id) => !hidden(P, id)));
      for (const P of pages) { P.ev("pauseGame()"); } await sleep(120); for (const P of pages) P.ev("resumeGame()"); await calm(pages, 20);
      for (const P of pages) for (const id of ID) if (!hidden(P, id)) { const b = btns(P, "#" + id + " button").find((x) => !x.disabled); if (b) b.click(); }
      await calm(pages, 40);
      await picks(pages);   // a Mystery's reward is a pick of its own
      for (const P of pages) { P.ev("pauseGame()"); } await sleep(80); for (const P of pages) P.ev("resumeGame()");
      await calm(pages, 20);
    }
    await sleep(400);
    const h = pages.map(health), d = firstDiff(pages), w = pages.map(writes);
    check("both players saw a screen at every stop", Object.values(seen).every((x) => x.every((l) => l.length)), seen);
    check("nothing but the game step wrote the shared state (" + w.map((x) => x.gaps).join(" and ") + " gaps)", w.every((x) => x.gaps > 100 && !x.list.length), w.map((x) => ({ n: x.list.length, list: x.list.slice(0, 5) })));
    check("the same state on both clients at every compared step (" + d.steps + "), no desync", d.steps >= 40 && !d.differ && h.every((x) => !x.desync && !x.err && x.drop === "in,in"), { d, h });
    record.push({ name: "screens", seen, health: h, diff: d, writes: w.map((x) => ({ gaps: x.gaps, n: x.list.length, list: x.list.slice(0, 8) })) });
  } finally { for (const P of pages) P.close(); await sleep(200); }
}
/* the detection itself: one phone's copy of the friend's gold is changed inside a step, so nothing is written between steps */
async function control() {
  section = "control";
  setLink("P1", "P2", { lat: 40, jitter: 8, loss: 0, down: false });
  const pages = await room(file, ["P1", "P2"], { hashEvery: 12 });
  try {
    await picks(pages); await calm(pages, 60);
    check("in step before the change", pages.map(health).every((h) => !h.desync), pages.map(health));
    const F = Math.ceil((Math.max(...pages.map((P) => rs(P, "RS.f"))) + 60) / 12) * 12 + 6;
    pages[1].ev(`(window.__RB.atF = window.__RB.atF || {})[${F}] = () => { ${HERO(1)}.B.gold += 1; }`);
    await until(() => pages.every((P) => K.settled(P) > F + 60), 60000, "after the change"); await sleep(400);
    const h = pages.map(health), d = firstDiff(pages), tag = pages.map((P) => (P.w.document.getElementById("netTag") || {}).textContent || "");
    check("a real difference is reported on both clients, from the first fingerprint after it, and shown (out of sync)", h.every((x) => x.desync > 0 && Math.min(...x.bad) === F + 6) && tag.every((t) => /out of sync/.test(t)) && d.first && d.first.step === F + 6, { F, h, first: d.first, tag });
    record.push({ name: "control", F, health: h, diff: d, tag });
    /* and the watcher: a write between steps is caught */
    const n0 = writes(pages[0]).list.length; pages[0].ev(`${HERO(1)}.B.testMark = 1`); await calm(pages, 20);
    const w = writes(pages[0]).list.slice(n0);
    check("the watcher catches a write made between steps", w.length === 1 && w[0].now.some((x) => /testMark/.test(x)), w);
  } finally { for (const P of pages) P.close(); }
}
(async () => {
  for (let k = 0; k < REPEAT; k++) for (const name of Object.keys(S)) if (!ONLY.length || ONLY.includes(name)) {
    try { await scenario(name, k); } catch (e) { check("scenario completed", false, String((e && e.stack) || e).slice(0, 600)); }
  }
  if (!ONLY.length || ONLY.includes("screens")) { try { await screens(); } catch (e) { check("screens completed", false, String((e && e.stack) || e).slice(0, 600)); } }
  if (!ONLY.length || ONLY.includes("control")) await control();
  if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(record, null, 1));
  const bad = checks.filter((x) => !x).length;
  console.log("\n" + (bad ? bad + " of " + checks.length + " checks failed" : "all " + checks.length + " checks passed"));
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
