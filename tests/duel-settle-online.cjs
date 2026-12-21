// Testing 1 Round 4: campaign Duel result agreement between two real clients (BBI-Testing-1-Round-3-Retest.md, "Duel · One client can
// miss the final elimination"). Each client is the whole game page in jsdom, joined by room code over the simulated network of
// tests/net-lab.cjs, bots off. A run is lost at a chosen step on both clients with the game's own knock-out (a test event inside the
// shared simulation, as tests/result-sync.cjs does), at every step of an 8-step batch, under four network conditions:
//   minimum (1 ms, the simulator's floor, no jitter, no loss), normal (60 ms, jitter 12, 2 % loss), heavy jitter (80 ms +-60, no loss)
//   and packet loss (40 ms, jitter 8, 10 %).
// Testing 1 Round 5 (BBI-Testing-1-Round-4-Retest.md, "network profiles in the repository test"): this test called setLink(COND[c]),
// which configured no link, so every room ran on the simulator's default (40 ms, 8 ms jitter, no loss) whatever its name. Now:
//   - each condition is set on the two peer labels of its room (tests/net-lab.cjs profile), and setLink refuses the old call;
//   - before every match the effective link is read back and must be the condition (else the match fails, it is never played);
//   - the link's own counters are kept per match and per room: messages sent, simulated losses, the drawn one-way delays. A room with
//     loss must show losses, a room without must show none, every delay must lie inside the condition's range, and no traffic may
//     run on a link that was not configured;
//   - every condition is played with both host assignments (A hosts, then B hosts), at every offset of the 8-step batch.
// Matches in one room follow each other through the lobby rematch (guest: Lobby, host: Menu, host starts again), so every match after
// the first is a rematch. Kinds: host victory (the guest's run lost), guest victory (the host's run lost), a simultaneous draw (both lost
// at one step), and close knock-outs 1, 2 and 5 steps apart, which fall in one 4-step block or across a block boundary depending on the
// offset (decided at the first settled boundary where one side or none is left: the same 4-step block draws, a later block goes to the
// side out later; the four-step rule itself is unchanged). Each match must end on both clients, by themselves:
//   - both show the result screen with the same winner, the expected one, and the right title; the same match id on both, a new one
//     each match; no desync, no error;
//   - the client that finished first sends no press after its result (it is never asked for more), and the other still finishes;
//   - the win is recorded once on the winner's page (one entry for that match id), none on the loser's; no shards on either.
// Run: NODE_PATH=<jsdom, three@0.128.0> [BUILD=<index.html>] [COND=minimum,normal,jitter,loss] [HOSTS=A,B] [OFFS=0-7] [KINDS=0-5]
//   [EVIDENCE=<file.json>] node tests/duel-settle-online.cjs
"use strict";
const path = require("path"), fs = require("fs");
const file = process.env.BUILD || path.join(__dirname, "..", "index.html");
const { NET, profile, links, verifyLinks, linkStats, unconfigured, sleep, until, click } = require("./net-lab.cjs");
const { rs, J, host, join, lobbyBtn } = require("./mw-lab.cjs");
const COND = { minimum: { lat: 1, jitter: 0, loss: 0 }, normal: { lat: 60, jitter: 12, loss: 0.02 }, jitter: { lat: 80, jitter: 60, loss: 0 }, loss: { lat: 40, jitter: 8, loss: 0.1 } };
const conds = (process.env.COND || "minimum,normal,jitter,loss").split(",");
const hosts = (process.env.HOSTS || "A,B").split(",");
const [o0, o1] = (process.env.OFFS || "0-7").split("-").map(Number);
const KINDS = [["host victory", [[1, 0]]], ["guest victory", [[0, 0]]], ["simultaneous draw, both runs lost at one step", [[0, 0], [1, 0]]],
  ["host out, guest out 1 step later", [[0, 0], [1, 1]]], ["guest out, host out 2 steps later", [[1, 0], [0, 2]]], ["host out, guest out 5 steps later", [[0, 0], [1, 5]]]];
const [k0, k1] = (process.env.KINDS || "0-" + (KINDS.length - 1)).split("-").map(Number);
const checks = [], evidence = { build: file, started: new Date().toISOString(), rooms: [] };
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 1400))); };
const Bk = (f) => (Math.floor(f / 4) + 1) * 4;
const knock = (seat, F) => `(() => { const A = window.__RB.atF = window.__RB.atF || {}, prev = A[${F}];
  A[${F}] = () => { if (prev) prev(); if (g.p && g.p.seat === ${seat} && !g.p.dead) { g.windLeft = 0; g.p.hp = 0; knockOut(); } }; return ${F}; })()`;
const STATE = `({ f: RS.f, fin: !!RS.fin, win: MW.res ? MW.res.win : 'none', at: MW.res ? MW.res.at : null, out: MW.res ? [...MW.res.out.entries()] : null, desync: RS.desync | 0, err: RS.err || '',
  sid: RS.sid, me: RS.me, sent: RS.known[RS.me], title: document.getElementById('rTitle').textContent, shown: !document.getElementById('result').classList.contains('hidden'),
  recs: pfPvpList().filter(k => k.indexOf('m' + String(RS.sid).slice(0, 40) + ':') === 0).length, shards: META.shards | 0 })`;
const pairKey = (labels) => links(labels)[0].pair;
const snap = (labels) => Object.assign({ sent: 0, lost: 0, n: 0, min: null, max: null }, linkStats(labels)[pairKey(labels)] || {});

async function room(labels) {
  const A = await host(file, labels[0]), B = await join(file, labels[1], A.ev("window.__NET.S.code"));
  await until(() => A.ev("window.__NET.S.gs.filter(Boolean).length") === 1, 30000, "host sees guest");
  return [A, B];
}
async function play(two, kind, spec, off, tag, labels, c, sids) {
  const [A, B] = two;
  /* the effective link, read back before the match: it must be this room's condition */
  const v = verifyLinks(labels, COND[c]), before = snap(labels);
  if (!v.ok) { check(tag + " " + kind + ", offset " + off + ": the condition is in force on the room's link before the match", false, v); return { ok: false, kind, off, link: v }; }
  lobbyBtn(A, /^Start/);
  await until(() => two.every((P) => rs(P, "RS.on && !!RS.mw && RS.n === 2 && !RS.fin")), 30000, "duel on");
  for (const P of two) P.ev("choose(0)");
  await sleep(600);
  const shards0 = two.map((P) => rs(P, "META.shards | 0"));
  const F = Math.ceil((Math.max(...two.map((P) => rs(P, "RS.f"))) + 90) / 8) * 8 + off;
  /* the test hooks of the previous match (its steps start from 0 again in a rematch) are cleared before this match's knock-outs */
  for (const P of two) { P.ev("window.__RB.atF = {}; 1"); for (const [s, d] of spec) P.ev(knock(s, F + d)); }
  const bb = spec.map(([s, d]) => [s, Bk(F + d)]);
  const want = spec.length === 1 ? 1 - spec[0][0] : bb[0][1] === bb[1][1] ? null : bb[0][1] < bb[1][1] ? bb[1][0] : bb[0][0];
  const block = spec.length < 2 || spec[0][1] === spec[1][1] ? "" : bb[0][1] === bb[1][1] ? " (one 4-step block: " + (F + spec[0][1]) + ", " + (F + spec[1][1]) + ")" : " (across a block boundary: " + (F + spec[0][1]) + " | " + (F + spec[1][1]) + ")";
  /* wait for the first result, note what that client had sent, then up to 15 s for the other one */
  const t0 = Date.now(); let first = null, sentAtFin = null;
  while (Date.now() - t0 < 60000 && first === null) { const f = two.map((P) => rs(P, "!!RS.fin")); if (f.some(Boolean)) { first = f.indexOf(true); sentAtFin = rs(two[first], "RS.known[RS.me]"); } else await sleep(50); }
  const t1 = Date.now();
  while (first !== null && Date.now() - t1 < 15000 && !two.every((P) => rs(P, "!!RS.fin"))) await sleep(80);
  await sleep(400);
  const r = two.map((P) => J(P, STATE)), after = snap(labels);
  const titles = want === null ? r.every((x) => /^Draw!$/.test(x.title)) : /^You win the duel!$/.test(r[want].title) && /wins the duel$/.test(r[1 - want].title);
  const quiet = first === null ? false : r[first].sent === sentAtFin;
  const recs = r.map((x, i) => x.recs === (want === i ? 1 : 0)), shards = r.every((x, i) => x.shards === shards0[i]);
  const sid = r[0].sid === r[1].sid && !sids.has(r[0].sid);
  sids.add(r[0].sid);
  const net = { sent: after.sent - before.sent, lost: after.lost - before.lost };
  const ok = r.every((x) => x.fin && x.shown && x.win === want && x.desync === 0 && !x.err) && titles && quiet && recs.every(Boolean) && shards && sid;
  check(tag + " " + kind + block + ", knock-out at batch offset " + off + ": both result screens, winner " + (want === null ? "none (draw)" : "seat " + want) + ", the same new match id, the finished client asked for nothing more, " + (want === null ? "no record on either page" : "one record on the winner's page, none on the loser's") + ", no shards, no desync (link " + net.sent + " sent, " + net.lost + " lost)",
    ok, { F, want, first, sentAtFin, titles, quiet, recs, shards, sid, net, host: r[0], guest: r[1] });
  return { ok, F, want, net, kind, off, block, sid: r[0].sid, first, quiet, sentAtFin, host: { f: r[0].f, win: r[0].win, at: r[0].at, out: r[0].out, title: r[0].title, recs: r[0].recs, sent: r[0].sent, desync: r[0].desync },
    guest: { f: r[1].f, win: r[1].win, at: r[1].at, out: r[1].out, title: r[1].title, recs: r[1].recs, sent: r[1].sent, desync: r[1].desync }, shards: [shards0, r.map((x) => x.shards)] };
}
async function rematch(two) {
  const [A, B] = two;
  click(B.w, "menuBtn"); await sleep(400); click(A.w, "menuBtn"); await sleep(800);
  await until(() => A.ev("window.__NET.S.gs.filter(Boolean).length") === 1, 30000, "host still sees the guest after the result");
  await until(() => /Match: Duel/.test(A.ev("document.getElementById('lobbyBody').textContent")), 10000, "the room lobby with the Duel picked");
}

(async () => {
  console.log("BUILD " + file);
  const rooms = [];
  for (const c of conds) for (const h of hosts) rooms.push([c, h === "A" ? ["A-" + c + "-1", "B-" + c + "-1"] : ["B-" + c + "-2", "A-" + c + "-2"], h]);
  for (const [c, labels, h] of rooms) {
    if (!COND[c]) { check("condition " + c + " is known", false, Object.keys(COND)); continue; }
    const eff = profile(labels, COND[c]);
    const tag = c + " (" + h + " hosts):";
    console.log(tag + " link " + JSON.stringify(eff));
    let two = null, n = 0, good = 0;
    const sids = new Set(), rec = { cond: c, profile: COND[c], hostAssignment: h, labels, link: eff, matches: [] };
    evidence.rooms.push(rec);
    try {
      two = await room(labels);
      for (let off = o0; off <= o1; off++) for (let ki = k0; ki <= k1; ki++) {
        const [kind, spec] = KINDS[ki];
        if (n++) await rematch(two);
        const m = await play(two, kind, spec, off, tag, labels, c, sids);
        rec.matches.push(m);
        if (m.ok) good++;
      }
      check(tag + " " + good + " of " + n + " matches in one room agreed (all but the first were lobby rematches)", good === n && n > 0, { good, n });
    } catch (e) { check(tag + " the room could be played through (" + n + " matches started)", false, String(e && e.stack || e).slice(0, 400)); rec.error = String(e && e.message || e); }
    finally { if (two) for (const P of two) P.close(); }
    /* the room's link, as the simulator applied it */
    const st = snap(labels), C = COND[c], lo = Math.max(1, C.lat - C.jitter), hi = Math.max(1, C.lat + C.jitter);
    rec.stats = st; rec.unconfigured = unconfigured();
    const lossOk = C.loss > 0 ? st.lost > 0 : st.lost === 0;
    const delayOk = st.n > 0 && st.min >= lo - 1e-9 && st.max <= hi + 1e-9;
    check(tag + " the room's link carried the condition: " + st.sent + " messages, " + st.lost + " simulated losses (" + (st.sent ? Math.round((st.lost / st.sent) * 1000) / 10 : 0) + " %, set " + C.loss * 100 + " %), one-way delay " +
      (st.n ? st.min.toFixed(1) + " to " + st.max.toFixed(1) : "none") + " ms (set " + lo + " to " + hi + "), no traffic on an unconfigured link", st.sent > 0 && lossOk && delayOk && rec.unconfigured.length === 0, { st, lossOk, delayOk, unconfigured: rec.unconfigured });
  }
  evidence.ended = new Date().toISOString(); evidence.netStats = NET.stats.by;
  if (process.env.EVIDENCE) fs.writeFileSync(process.env.EVIDENCE, JSON.stringify(evidence, null, 1));
  const pass = checks.filter(Boolean).length;
  console.log((pass === checks.length ? "ALL PASS " : "FAILED ") + pass + "/" + checks.length);
  process.exit(pass === checks.length ? 0 : 1);
})().catch((e) => { console.log("FAILED threw " + (e && e.stack)); process.exit(1); });
