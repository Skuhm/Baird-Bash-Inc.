// Testing 1 Round 4: campaign Duel result agreement between two real clients (BBI-Testing-1-Round-3-Retest.md, "Duel · One client can
// miss the final elimination"). Each client is the whole game page in jsdom, joined by room code over the simulated network of
// tests/net-lab.cjs, bots off. A run is lost at a chosen step on both clients with the game's own knock-out (a test event inside the
// shared simulation, as tests/result-sync.cjs does), at every step of an 8-step batch, under four network conditions:
//   zero lag (1 ms, no jitter, no loss), normal (60 ms, jitter 12, 2 % loss), heavy jitter (80 ms +-60) and packet loss (40 ms, 10 %).
// Matches in one room follow each other through the lobby rematch (guest: Lobby, host: Menu, host starts again), so every match after
// the first is a rematch. Kinds: host victory (the guest's run lost), guest victory (the host's run lost), a draw (both lost at one
// step), and two knock-outs a few steps apart in different runs (decided at the first settled boundary where one side or none is
// left: the same 4-step block draws, a later block does not count). Each match must end on both clients, by themselves:
//   - both show the result screen with the same winner, the expected one, and the right title; no desync, no error;
//   - the client that finished first sends no press after its result (it is never asked for more), and the other still finishes;
//   - the win is recorded once on the winner's page (one entry for that match id), none on the loser's; no shards on either.
// A room with the roles reversed (the second page hosts) repeats the normal condition. Before the repair (24afa36 and earlier), the
// zero-lag guest finished while the host waited for ever in 2 of 8 host victories, and close knock-outs could read as a win on one
// screen and a draw on the other.
// Run: NODE_PATH=<jsdom, three@0.128.0> [BUILD=<index.html>] [COND=zero,normal,...] [OFFS=0-7] node tests/duel-settle-online.cjs
"use strict";
const path = require("path");
const file = process.env.BUILD || path.join(__dirname, "..", "index.html");
const { setLink, sleep, until, click } = require("./net-lab.cjs");
const { rs, J, host, join, lobbyBtn } = require("./mw-lab.cjs");
const COND = { zero: { lat: 1, jitter: 0, loss: 0 }, normal: { lat: 60, jitter: 12, loss: 0.02 }, jitter: { lat: 80, jitter: 60, loss: 0 }, loss: { lat: 40, jitter: 8, loss: 0.1 } };
const conds = (process.env.COND || "zero,normal,jitter,loss").split(",");
const [o0, o1] = (process.env.OFFS || "0-7").split("-").map(Number);
const KINDS = [["host victory", [[1, 0]]], ["guest victory", [[0, 0]]], ["draw, both runs lost at one step", [[0, 0], [1, 0]]], ["host out, guest out 5 steps later", [[0, 0], [1, 5]]], ["guest out, host out 2 steps later", [[1, 0], [0, 2]]]];
const checks = [];
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 1400))); };
const Bk = (f) => (Math.floor(f / 4) + 1) * 4;
const knock = (seat, F) => `(() => { const A = window.__RB.atF = window.__RB.atF || {}, prev = A[${F}];
  A[${F}] = () => { if (prev) prev(); if (g.p && g.p.seat === ${seat} && !g.p.dead) { g.windLeft = 0; g.p.hp = 0; knockOut(); } }; return ${F}; })()`;
const STATE = `({ f: RS.f, fin: !!RS.fin, win: MW.res ? MW.res.win : 'none', at: MW.res ? MW.res.at : null, out: MW.res ? [...MW.res.out.entries()] : null, desync: RS.desync | 0, err: RS.err || '',
  sid: RS.sid, me: RS.me, sent: RS.known[RS.me], title: document.getElementById('rTitle').textContent, shown: !document.getElementById('result').classList.contains('hidden'),
  recs: pfPvpList().filter(k => k.indexOf('m' + String(RS.sid).slice(0, 40) + ':') === 0).length, shards: META.shards | 0 })`;

async function room(labels) {
  const A = await host(file, labels[0]), B = await join(file, labels[1], A.ev("window.__NET.S.code"));
  await until(() => A.ev("window.__NET.S.gs.filter(Boolean).length") === 1, 30000, "host sees guest");
  return [A, B];
}
async function play(two, kind, spec, off, tag) {
  const [A, B] = two;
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
  /* wait for the first result, note what that client had sent, then up to 15 s for the other one */
  const t0 = Date.now(); let first = null, sentAtFin = null;
  while (Date.now() - t0 < 60000 && first === null) { const f = two.map((P) => rs(P, "!!RS.fin")); if (f.some(Boolean)) { first = f.indexOf(true); sentAtFin = rs(two[first], "RS.known[RS.me]"); } else await sleep(50); }
  const t1 = Date.now();
  while (first !== null && Date.now() - t1 < 15000 && !two.every((P) => rs(P, "!!RS.fin"))) await sleep(80);
  await sleep(400);
  const r = two.map((P) => J(P, STATE));
  const titles = want === null ? r.every((x) => /^Draw!$/.test(x.title)) : /^You win the duel!$/.test(r[want].title) && /wins the duel$/.test(r[1 - want].title);
  const quiet = first === null ? false : r[first].sent === sentAtFin;
  const recs = r.map((x, i) => x.recs === (want === i ? 1 : 0)), shards = r.every((x, i) => x.shards === shards0[i]);
  const ok = r.every((x) => x.fin && x.shown && x.win === want && x.desync === 0 && !x.err) && titles && quiet && recs.every(Boolean) && shards;
  check(tag + " " + kind + ", knock-out at batch offset " + off + ": both result screens, winner " + (want === null ? "none (draw)" : "seat " + want) + ", the finished client asked for nothing more, one record on the winner's page, no shards, no desync",
    ok, { F, want, first, sentAtFin, titles, quiet, recs, shards, host: r[0], guest: r[1] });
  return ok;
}
async function rematch(two) {
  const [A, B] = two;
  click(B.w, "menuBtn"); await sleep(400); click(A.w, "menuBtn"); await sleep(800);
  await until(() => A.ev("window.__NET.S.gs.filter(Boolean).length") === 1, 30000, "host still sees the guest after the result");
  await until(() => /Match: Duel/.test(A.ev("document.getElementById('lobbyBody').textContent")), 10000, "the room lobby with the Duel picked");
}

(async () => {
  console.log("BUILD " + file);
  const rooms = conds.map((c) => [c, ["host", "guest"]]);
  if (conds.includes("normal")) rooms.push(["normal", ["B-host", "A-guest"]]);
  for (const [c, labels] of rooms) {
    setLink(COND[c]);
    const tag = c + (labels[0] === "B-host" ? " (roles reversed)" : "") + ":";
    let two = null, n = 0, good = 0;
    try {
      two = await room(labels);
      for (let off = o0; off <= o1; off++) for (const [kind, spec] of KINDS) {
        if (labels[0] === "B-host" && off % 2) continue;   /* the reversed room plays every other offset */
        if (n++) await rematch(two);
        if (await play(two, kind, spec, off, tag)) good++;
      }
      check(tag + " " + good + " of " + n + " matches in one room agreed (all but the first were lobby rematches)", good === n && n > 0, { good, n });
    } catch (e) { check(tag + " the room could be played through (" + n + " matches started)", false, String(e && e.stack || e).slice(0, 400)); }
    finally { if (two) for (const P of two) P.close(); }
  }
  const pass = checks.filter(Boolean).length;
  console.log((pass === checks.length ? "ALL PASS " : "FAILED ") + pass + "/" + checks.length);
  process.exit(pass === checks.length ? 0 : 1);
})().catch((e) => { console.log("FAILED threw " + (e && e.stack)); process.exit(1); });
