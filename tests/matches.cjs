// Campaign matches with three and four game clients (MULTIPLAYER.md, "Required modes" and "Invasion contract").
// Each client is the whole game page (index.html in jsdom: the real campaign code, no 3D drawing); the clients join one room by
// code over the test network in tests/net-lab.cjs (60 ms each way, jitter, 2% loss) with bots off. Pilots play the heroes
// through the game's own input. Pick the match with MODE:
//   ffa3          3-way: two visitors converge on one defender, a failed Eviction keeps its ticket, an Eviction Order lets a
//                 third side hunt an invader, invader death is final, the evictor goes home when the threat clears, and a
//                 guest wins the match with a Bounty Notice.
//   teams         Teams with separate runs (P1 + P3 against P2 + P4): no invading a teammate's run, two teammates invade
//                 one rival, no friendly fire, last team standing wins.
//   teams-shared  Teams with shared runs: each pair plays co-op in one campaign run, a teammate's home run keeps going
//                 while the other visits, and the visitor comes home into it.
//   pvpve         One shared campaign run for three players: rivals hurt each other among the monsters, a death is final,
//                 the run keeps going for the rest, and two players falling on the same step is a draw.
//   final         Duel where both sides clear their runs: the first finisher waits, then both builds meet in the final
//                 confrontation and the survivor wins.
// Test aids are named where they are used: the medic (heals chosen seats below half health in their own run every 4 s so the
// simple pilot lives), and, where the step would take an hour of play, a scripted step on every client at the same frame.
// Round 6: the guard (tests/mw-lab.cjs): while the seats that must buy their tickets shop, their heroes cannot fall (set and taken off
// on every client at one step each, recorded in out.ev.guard); it is off before any entry, eviction or fall the test checks.
// Round 7: long waits count the match's own steps, not the wall clock (mw-lab.cjs untilPlay), and the pilots ease off at a door pad or
// the shop mat instead of running past it on a busy machine, so a shared run's door vote can close.
// Round 8: "a hero hurt a rival" is one named blow (mw-lab.cjs hitWatch): attacker's and target's seat, step, health before and after, on a target
// with its own health, confirmed and alike on every client. The match's own damage count (g.mwPvp) is no longer read as proof: it names nobody.
// Every failed check keeps a snapshot of every page, pilot and guard. Two guards may be on during what they guard for, and no other: P1 and P3 in
// PvPvE while unguarded P2 falls, and all four during P3's Teams-shared visit; neither shows natural survival or balance.
// Usage: MODE=ffa3 NODE_PATH=<node_modules with jsdom, three@0.128> node tests/matches.cjs
"use strict";
const { useProfile } = require("./net-lab.cjs");
const path = require("path");
const fs = require("fs");
const file = process.env.BUILD || path.join(__dirname, "..", "index.html");
const SEED = 1022;   // this start offers the Crawl, Mothlight Hollow (swarm) and Barrage Hall
const MODE = process.env.MODE || "ffa3";
const { tkBtn, setLink, sleep, until, untilPlay, lobbyBtns, lobbyBtn, rs, J, hud, hudBtn, log, pilot, at, medic, guard, WORLD, host, join, hitWatch, agreedHit, topUp, landBlow, recorder } = require("./mw-lab.cjs");

const lobbyText = (P) => P.ev("document.getElementById('lobbyBody').textContent");
async function pickMatch(A, re) {
  A.ev("window.__mwPreview = true");   /* the preview matches are hidden from players until their checks pass */
  for (let i = 0; i < 6 && !re.test(lobbyText(A)); i++) A.ev("document.getElementById('mwPickBtn').click()");
  return re.test(lobbyText(A));
}
/* a step run on every client at the same frame in one run (or all), the same way the game runs its own steps */
async function script(pages, world, body, tag) {
  const now = Math.max(...pages.map((P) => rs(P, "RS.f")));
  const F = Math.ceil((now + 60) / 4) * 4;
  for (const P of pages) P.ev(`(() => { const A = window.__RB.atF = window.__RB.atF || {}, prev = A[${F}]; A[${F}] = () => { if (prev) prev(); if (${world === null ? "true" : "g.mwW === " + world}) { ${body} } }; })()`);
  /* a scripted step that ends the match (both fall) stops the clock: a finished match counts as settled, as in possession.cjs */
  await until(() => pages.every((P) => rs(P, "RS.fin") || rs(P, "Math.min(RS.f, MW.ok)") > F + 4), 40000, tag + " settle");
  return F;
}
/* the hit record as a check: seat a hurt seat b, unguarded, after step `after`, alike and confirmed on every client */
const RECD = recorder();
const hitName = (h) => (h ? " (seat " + h.hit.a + " on seat " + h.hit.b + ", " + h.hit.src + ", step " + h.hit.f + ", confirmed " + h.confirmed.join("/") + ", " + h.hit.hp0 + " to " + h.hit.hp1 + " of " + h.hit.max + ")" : "");
/* Round 8: heroes cannot hurt each other at a crossroads. A visitor is sent while the run's owner is in a fight, and on a slow machine the owner
   can win it before the visitor lands: in one Teams run P1 then stood beside P4 at P4's crossroads, P4's pilot told to wait there, until the time
   ran out (kept). The owner's pilot now waits only once it is in a Room: at a crossroads it plays on into the next one first */
async function ownerWaits(pages, P, pl, name) {
  if (rs(P, "g.scene === 'hub' || g.trans > 0")) { console.log("note: " + name + " was at the crossroads when the visitor came, and plays on into the next Room"); pl.plan.hold = false; await untilPlay(pages, () => rs(P, "g.scene !== 'hub' && !g.ui && !(g.trans > 0)"), 120000, name + " in a fight with the visitor there"); }
  pl.plan.hold = true;
}
const seatOf = (P) => rs(P, "RS.me");
const wid = (P) => rs(P, "RS.wid");
const bag = (P) => J(P, "RS.lp && RS.lp.mwBag || []");
const free = (p) => p.st.last && !p.st.last.ui && p.st.last.home && p.st.last.trans <= 0;
const rec = (r, w) => (r.recs[0] && r.recs[0][w] != null ? JSON.parse(r.recs[0][w]) : null);
const isOut = (P, s) => rs(P, "(() => { for (const e of MW.ev) if (e.t === 'x' && e.s === " + s + " && e.f < MW.ok) return true; return false; })()");
const results = (pages) => pages.map((P) => ({ seat: seatOf(P), title: P.ev("document.getElementById('rTitle').textContent"), win: rs(P, "MW.res && MW.res.win"), out: J(P, "MW.res ? [...MW.res.out.keys()] : null") }));

async function room(n, pick) {
  const A = await host(file, "P1");
  const pages = [A];
  const code = A.ev("window.__NET.S.code");
  const okPick = await pickMatch(A, pick);
  for (let i = 1; i < n; i++) {
    pages.push(await join(file, "P" + (i + 1), code));
    await until(() => A.ev("window.__NET.S.gs.filter(Boolean).length") === i, 30000, "host sees P" + (i + 1));
  }
  return { A, pages, okPick };
}
async function start(pages, check) {
  const A = pages[0];
  A.ev("window.__RB.seed = " + SEED);
  lobbyBtn(A, /^Start/);
  await until(() => pages.every((P) => rs(P, "RS.on && !!RS.mw && RS.n === " + pages.length)), 30000, "match on");
  const o = pages.map((P) => J(P, "{ me: RS.me, wid: RS.wid, ws: MW.ws.length, scene: g.scene, ui: g.ui, practice: !!g.practice, m: RS.mw.m, team: RS.mw.team }"));
  RECD.on(pages); hitWatch(pages);
  check("no practice, no old arena: every client starts at the campaign crossroads", o.every((x) => x.scene === "hub" && !x.practice), o);
  return o;
}

(async () => {
  const out = { mode: MODE, checks: [], errors: [], notes: [], ev: {}, failAt: [] };
  const check = (name, ok, info) => { out.checks.push({ name, ok: !!ok, info }); log((ok ? "ok   " : "FAIL ") + name, ok ? "" : JSON.stringify(info === undefined ? "" : info).slice(0, 500));
    if (!ok) { const s = { check: name, at: RECD.take(pages, pilots) }; out.failAt.push(s); console.log("snapshot at the failed check " + JSON.stringify(s).slice(0, 6000)); } };
  /* Testing 1 Round 5: the profile goes on the peer labels this test plays with (setLink(profile) with one argument set nothing) */
  const NETP = useProfile(["P1", "P2", "P3", "P4"], { lat: 60, jitter: 12, loss: 0.02 }, "normal");
  let pages = [];
  const pilots = [];
  try {
    if (MODE === "ffa3") {
      /* ---------- lobby and start ---------- */
      const R = await room(2, /Match: 3-way/);
      pages = R.pages;
      check("the host can pick 3-way", R.okPick, lobbyText(R.A));
      lobbyBtn(R.A, /^Start/);
      check("3-way will not start with two players", /3 or 4 players/.test(lobbyText(R.A)) && !rs(R.A, "RS.on"), lobbyText(R.A).slice(-200));
      pages.push(await join(file, "P3", R.A.ev("window.__NET.S.code")));
      await until(() => R.A.ev("window.__NET.S.gs.filter(Boolean).length") === 2, 30000, "host sees P3");
      const [A, B, C] = pages;
      const o = await start(pages, check);
      check("three runs, one per player, each client in its own", o.every((x, i) => x.ws === 3 && x.me === i && x.wid === i), o);
      await medic(pages, [0, 1, 2]);
      const gd = await guard(pages, [0, 1], "ffa3: P1 and P2 shop");   /* Round 6 test aid (tests/mw-lab.cjs guard), off before the entries */
      const pa = pilot(A, { pick: 0, route: "swarm", want: [1, 0, 0, 0], price: 20, holdAfterBuy: true, rewards: ["gold", "charm", "bless", "level"] });
      const pb = pilot(B, { pick: 1, route: "swarm", want: [1, 1, 0, 1], price: 38, holdAfterBuy: true, rewards: ["gold", "charm", "bless", "level"] });
      const pc = pilot(C, { pick: 2, route: "crawl", rewards: ["bless", "level", "heart"] });
      pilots.push(pa, pb, pc);
      await untilPlay(pages, () => (pa.plan.bought && pb.plan.bought) || pilots.some((p) => p.st.last && p.st.last.out), 900000, "P1 and P2 buy their items");
      out.ev.bags = { P1: bag(A), P2: bag(B) };
      check("P1 holds a Visitor Pass; P2 holds a Visitor Pass, a Bounty Notice and an Eviction Order", bag(A)[0] === 1 && bag(B).join("") === "1101", out.ev.bags);
      await untilPlay(pages, () => free(pa) && free(pb), 60000, "P1 and P2 free to leave");
      out.ev.guard = { on: gd.on, off: await gd.off() };
      await untilPlay(pages, () => rs(C, "g.scene !== 'hub' && !g.ui"), 120000, "P3 in a fight");

      /* ---------- a failed entry keeps its ticket ---------- */
      /* the button is honest (Task 2): with nobody to evict it shows why and stays off. The attempt is still sent, as a stale or
         raced press would be, to check the run's own refusal keeps the ticket */
      await untilPlay(pages, () => !!hudBtn(B, "V,2,3"), 60000, "P2 offered an Eviction");
      check("P2's Eviction into P3's run is shown and says why it is off (nobody to evict)", hudBtn(B, "V,2,3").disabled && /no invader to evict/.test(hud(B)), hud(B));
      { const eb = hudBtn(B, "V,2,3"); eb.disabled = false; eb.click(); }
      await until(() => /turned you away/.test(J(B, "g.mwNote || ''")) || wid(B) !== 1, 30000, "the Eviction attempt resolves");
      await sleep(1000);
      const fail = J(B, "{ wid: RS.wid, bag: RS.lp.mwBag.slice(), out: RS.lp.mwOut || null, note: g.mwNote || '' }");
      out.ev.failedEntry = fail;
      check("an Eviction with no invader to evict is turned away and the ticket is kept", fail.wid === 1 && fail.bag.join("") === "1101" && !fail.out && /turned you away/.test(fail.note), fail);

      /* ---------- two visitors converge on P3 ---------- */
      pc.plan.hold = true;   /* P3 pauses so the record shows one settled fight */
      hudBtn(A, "V,2,0").click();
      await until(() => wid(A) === 2 && rs(A, "RS.lp && !RS.lp.mwOut"), 30000, "P1 in P3's run");
      hudBtn(B, "V,2,0").click();
      await until(() => wid(B) === 2 && rs(B, "RS.lp && !RS.lp.mwOut"), 30000, "P2 in P3's run");
      let r = await at(pages, 2, WORLD, "two visitors");
      const w2 = rec(r, 2);
      out.ev.twoVisitors = w2;
      check("all three clients show the same run with both visitors in it", r.same && w2 && [0, 1, 2].every((s) => w2.heroes.some((h) => h[0] === s && !h[3])), w2 && w2.heroes);
      check("P3 was warned about the second visitor", rs(C, "!!g.mwWarn && g.mwWarn.s === 1") || /Green invaded/.test(hud(C)), hud(C));
      pc.plan.hold = false;
      { const f0 = Math.max(...pages.map((P) => rs(P, "RS.f"))); pa.plan.target = 2;
        out.ev.topUp = await topUp(pages, [2]);   /* test aid: P3 healed to their own full health, unguarded */
        const LB = await landBlow(pages, A, pa, { a: 0, b: 2, after: f0 }, { gone: () => pages.some((P) => isOut(P, 0) || isOut(P, 2)), what: "the visitor P1 hurts the defender P3" }), h = LB.hit;
        out.ev.blowTries = LB.tries;
        out.ev.hit = h || { none: true, last: agreedHit.last };
        check("the visitor P1 hurts the defender P3, unguarded, alike on every client" + hitName(h), !!h && h.loss > 0, agreedHit.last);
        check("the defender P3 and the visitor are still standing after it (an early fall fails here, not later)", !pages.some((P) => isOut(P, 0) || isOut(P, 2)), LB.tries);
        delete pa.plan.target; }

      /* ---------- an Eviction Order: a third side hunts the invader ---------- */
      hudBtn(B, "R,0,0").click();
      await until(() => wid(B) === 1 && rs(B, "RS.lp && !RS.lp.mwOut"), 30000, "P2 home");
      check("P2 retreats home with the Visitor Pass spent", bag(B).join("") === "0101", bag(B));
      await until(() => !!hudBtn(B, "V,2,3") && !hudBtn(B, "V,2,3").disabled, 20000, "P2 can use the Eviction Order");
      hudBtn(B, "V,2,3").click();
      await until(() => wid(B) === 2 && rs(B, "RS.lp && !RS.lp.mwOut"), 30000, "P2 evicts");
      const evn = J(B, "{ t: RS.lp.mwT, ig: !!RS.lp.mpIg, bag: RS.lp.mwBag.slice() }");
      out.ev.eviction = evn;
      check("P2 enters on the Eviction Order, the ticket is used once and the monsters fight P2", evn.t === 3 && !evn.ig && evn.bag.join("") === "0100", evn);
      await medic(pages, [1, 2]);
      pc.plan.hold = true;
      pb.plan.hold = false; pb.plan.hunt = true; pb.plan.target = 0;   /* the evictor hunts the invader P1 */
      await untilPlay(pages, () => pages.every((P) => isOut(P, 0)), 240000, "P1 falls");
      check("the invader's death is final on every client", pages.every((P) => isOut(P, 0)));
      pb.plan.hunt = false; pb.plan.hold = true; delete pb.plan.target;
      await until(() => wid(B) === 1, 30000, "P2 sent home when the threat clears");
      check("with the invader gone, the evictor goes home on its own", wid(B) === 1 && rs(B, "RS.lp && !RS.lp.mwOut"));
      try { await until(() => /You are out/.test(hud(A)), 5000, "P1 HUD"); } catch (e) { /* the check below records it */ }
      check("P1 sees the match go on without them", rs(A, "!RS.fin") && /out/.test(hud(A)), hud(A));

      /* ---------- a guest wins: P2 takes the Bounty Notice to P3 ---------- */
      pc.plan.hold = false;
      await untilPlay(pages, () => rs(C, "g.scene !== 'hub' && !g.ui"), 120000, "P3 in a fight again");
      await untilPlay(pages, () => free(pb), 60000, "P2 free");
      const bounty = require("./ffa-bounty.cjs");
      pages.forEach(bounty.watch);
      await until(() => !!tkBtn(B, 2, 1) && !tkBtn(B, 2, 1).disabled, 20000, "Bounty offered");
      const button = tkBtn(B, 2, 1);
      const request = { hunter: 1, target: 2, clients: 3, before: bag(B), button: button.getAttribute("data-c"), from: rs(B, "RS.f") };
      out.ev.bounty = { request };
      button.click();
      // Match end stops the clock. It only stops the wait, never proves entry.
      await until(() => wid(B) === 2 || rs(B, "RS.fin"), 30000, "P2 in P3's run or match ended");
      out.ev.bounty.view = J(B, "[RS.f, RS.wid, !!RS.fin, RS.lp?.mwT, RS.lp?.mwG]");
      if (!rs(B, "RS.fin") && rs(B, "!!RS.lp && !RS.lp.mwOut")) {
        check("live Bounty view names P3", rs(B, "RS.lp.mwG === 2 && RS.lp.mwT === 1"));
        await medic(pages, [1]);
        await ownerWaits(pages, C, pc, "P3");
        pb.plan.hold = false; pb.plan.hunt = true;
      }
      await untilPlay(pages, () => pages.every((P) => rs(P, "RS.fin")), 240000, "the match is decided");
      out.ev.bounty.rows = pages.map(P => bounty.capture(P, request.from, 1, 2));
      // Record both outcomes even if the match stopped between send and receipt.
      for (const [label, verify] of [
        ["Bounty entry on every client, P3 marked, one ticket spent", bounty.verifyEntry],
        ["Bounty return settled at home on every client", bounty.verifyReturn]
      ]) {
        let failure;
        try { verify(out.ev.bounty.rows, request); }
        catch (error) { failure = error; }
        check(label, !failure, failure && failure.message);
      }
      const res = results(pages);
      out.ev.result = res;
      check("every client agrees P2 (a guest) won the 3-way", res.every((x) => x.win === 1) && /You win/.test(res[1].title) && /wins/.test(res[0].title), res);
    } else if (MODE === "teams" || MODE === "teams-shared") {
      const shared = MODE === "teams-shared";
      const R = await room(4, /Match: Teams/);
      pages = R.pages;
      check("the host can pick Teams", R.okPick);
      if (shared && !/Teams share a run: on/.test(lobbyText(R.A))) R.A.ev("document.getElementById('mwShBtn').click()");
      if (!shared && /Teams share a run: on/.test(lobbyText(R.A))) R.A.ev("document.getElementById('mwShBtn').click()");
      await sleep(400);
      check("the rules name the teams and the shared-run setting", /P1 and P3 play against P2 and P4/.test(lobbyText(R.A)) && (shared ? /shares? one campaign run/ : /own campaign run/).test(lobbyText(R.A)), lobbyText(R.A).slice(-400));
      const [A, B, C, D] = pages;
      await until(() => /P1 and P3 play against P2 and P4/.test(lobbyText(D)), 15000, "P4 sees the rules");
      const o = await start(pages, check);
      check("teams are P1 + P3 against P2 + P4", JSON.stringify(o[0].team) === "[0,1,0,1]", o[0].team);
      if (!shared) {
        check("four runs, one per player", o.every((x, i) => x.ws === 4 && x.wid === i), o);
        await medic(pages, [0, 1, 2, 3]);
        const gd = await guard(pages, [0, 2], "teams: P1 and P3 shop");   /* Round 6 test aid, off before the entries */
        const pa = pilot(A, { pick: 0, route: "swarm", want: [1, 1, 0, 0], price: 30, holdAfterBuy: true, rewards: ["gold", "charm", "bless", "level"] });
        const pc = pilot(C, { pick: 1, route: "swarm", want: [1, 0, 0, 0], price: 20, holdAfterBuy: true, rewards: ["gold", "charm", "bless", "level"] });
        const pbb = pilot(B, { pick: 2, route: "crawl", rewards: ["bless", "level", "heart"] });
        const pd = pilot(D, { pick: 0, route: "crawl", rewards: ["bless", "level", "heart"] });
        pilots.push(pa, pbb, pc, pd);
        await untilPlay(pages, () => (pa.plan.bought && pc.plan.bought) || pilots.some((p) => p.st.last && p.st.last.out), 900000, "P1 and P3 buy");
        await untilPlay(pages, () => free(pa) && free(pc), 60000, "P1 and P3 free");
        out.ev.guard = { on: gd.on, off: await gd.off() };
        /* the match bar is redrawn on its own clock, so give it a moment to show the invade buttons */
        const vbtns = () => [...A.w.document.querySelectorAll("#mwHud button[data-c]")].map((b) => b.getAttribute("data-c"));
        await until(() => vbtns().some((c) => c.startsWith("V,")), 20000, "P1's invade buttons").catch(() => null);
        const btns = vbtns();
        out.ev.p1Buttons = btns;
        check("P1 may invade P2's and P4's runs but not teammate P3's", btns.some((c) => c.startsWith("V,1,")) && btns.some((c) => c.startsWith("V,3,")) && !btns.some((c) => c.startsWith("V,2,")), btns);
        await untilPlay(pages, () => rs(B, "g.scene !== 'hub' && !g.ui"), 120000, "P2 in a fight");
        pbb.plan.hold = true;
        hudBtn(A, "V,1,0").click();
        await until(() => wid(A) === 1 && rs(A, "!RS.lp.mwOut"), 30000, "P1 in P2's run");
        hudBtn(C, "V,1,0").click();
        await until(() => wid(C) === 1 && rs(C, "!RS.lp.mwOut"), 30000, "P3 in P2's run");
        let r = await at(pages, 1, WORLD, "two teammates in P2's run");
        const w1 = rec(r, 1);
        check("all four clients show P1 and P3 in P2's run", r.same && w1 && [0, 1, 2].every((s) => w1.heroes.some((h) => h[0] === s && !h[3])), w1 && w1.heroes);
        /* friendly fire: the game's own hit function, called on every client at the same step, refuses P1 on P3 and allows P1 on P2 */
        r = await at(pages, 1, "(() => { const a = g.ps.find(q => q.seat === 0), c = g.ps.find(q => q.seat === 2), b = g.ps.find(q => q.seat === 1); const h = c.hp; const ff = vsHit(a, c, false, 6, 0, 0); return { ff, mate: h === c.hp, canMate: mpCanHit(a, c), canRival: mpCanHit(a, b) }; })()", "friendly fire");
        const ffr = rec(r, 1);
        out.ev.friendlyFire = ffr;
        check("no friendly fire after the transfer: P1's hit on P3 is refused, a hit on P2 is allowed", r.same && ffr && ffr.ff === false && ffr.mate && ffr.canMate === false && ffr.canRival === true, ffr);
        /* P2 falls to the two visitors; P4 stands for team 2 */
        await medic(pages, [0, 2, 3]);
        pa.plan.hold = false; pa.plan.hunt = true; pc.plan.hold = false; pc.plan.hunt = true;
        await untilPlay(pages, () => pages.every((P) => isOut(P, 1)), 240000, "P2 falls");
        out.ev.hit = [0, 2].map((a) => agreedHit(pages, { a, b: 1 }));   /* which visitor's blows are on record against P2 (a note, not a check) */
        check("P2 is out and the match goes on for P4", pages.every((P) => !rs(P, "RS.fin")));
        pa.plan.hunt = false; pc.plan.hunt = false; pa.plan.hold = true; pc.plan.hold = true;
        await until(() => wid(A) === 0 && wid(C) === 2, 30000, "visitors home after P2's run ends");
        check("the visitors come home when the run they were in ends", wid(A) === 0 && wid(C) === 2);
        /* P1 takes the Bounty Notice to P4 */
        await untilPlay(pages, () => rs(D, "g.scene !== 'hub' && !g.ui"), 120000, "P4 in a fight");
        await untilPlay(pages, () => free(pa) && !!tkBtn(A, 3, 1), 60000, "P1 free with a Bounty");
        tkBtn(A, 3, 1).click();
        await until(() => wid(A) === 3, 30000, "P1 in P4's run");
        await medic(pages, [0, 2]);
        await ownerWaits(pages, D, pd, "P4");
        pa.plan.hold = false; pa.plan.hunt = true;
        await untilPlay(pages, () => pages.every((P) => rs(P, "RS.fin")), 240000, "the match is decided");
        const res = results(pages);
        out.ev.result = res;
        check("every client agrees team 1 (P1 + P3) won", res.every((x) => x.win === 0) && /You win/.test(res[2].title) && /Team 1/.test(res[1].title), res);
      } else {
        let r;
        check("two runs, one per team; each client in its team's run", o.every((x, i) => x.ws === 2 && x.wid === i % 2), o);
        const co = await at(pages, null, "g.ps.filter(q => q.seat >= 0).map(q => [q.seat, q.mwH, q.team])", "who is where");
        out.ev.sharedStart = [rec(co, 0), rec(co, 1)];
        check("each pair plays together in its own run", co.same && JSON.stringify(rec(co, 0)) === "[[0,0,0],[2,0,0]]" && JSON.stringify(rec(co, 1)) === "[[1,1,1],[3,1,1]]", out.ev.sharedStart);
        await medic(pages, [0, 1, 2, 3]);
        const gd = await guard(pages, [0], "teams shared: P1 shops");   /* Round 6 test aid, off once the pass is bought */
        const pa = pilot(A, { pick: 0, route: "swarm", want: [1, 0, 0, 0], price: 20, rewards: ["gold", "charm", "bless", "level"] });
        const pc = pilot(C, { pick: 1, route: "swarm", rewards: ["gold", "charm", "bless", "level"] });
        const pbb = pilot(B, { pick: 2, route: "crawl", rewards: ["bless", "level", "heart"] });
        const pd = pilot(D, { pick: 0, route: "crawl", rewards: ["bless", "level", "heart"] });
        pilots.push(pa, pbb, pc, pd);
        await untilPlay(pages, () => pa.plan.bought || pilots.some((p) => p.st.last && p.st.last.out), 900000, "P1 buys a Visitor Pass for the team");
        out.ev.guard = { on: gd.on, off: await gd.off() };
        /* Round 7, test aid: the visit checks clocks, tickets and allegiance, never a fall. In one run the Room's foes felled P2 and P4 during it
           and the match, rightly, ended before the sample; all four are guarded until P3 is home again */
        const g2 = await guard(pages, [0, 1, 2, 3], "teams shared: nobody falls during the visit");
        /* since the Audit 2 02.28 fix a teammate travels on a ticket only if it is lent: P1 lends the Visitor Pass to P3 */
        await untilPlay(pages, () => free(pa) && !!hudBtn(A, "L,0,2") && !hudBtn(A, "L,0,2").disabled, 120000, "P1 can lend the pass to P3");
        hudBtn(A, "L,0,2").click();
        await until(() => rs(A, "!!(RS.lp.mwLend && RS.lp.mwLend[0] === 2 && RS.lp.mwLend[1] === 0)"), 20000, "P1's loan to P3 is made");
        /* Round 7: P1's phone shows the loan at once; P3's shows it when P1's press has crossed the network, so P3 is given a moment to see it */
        await until(() => rs(C, "!!g.ps.find(q => q.seat === 0 && q.mwLend && q.mwLend[0] === 2)"), 10000, "P3 sees the loan").catch(() => null);
        check("P1 lends the team's Visitor Pass to P3 (tickets are lent since the 02.28 fix)", rs(C, "!!g.ps.find(q => q.seat === 0 && q.mwLend && q.mwLend[0] === 2)"));
        await untilPlay(pages, () => free(pc) && !!hudBtn(C, "V,1,0") && !hudBtn(C, "V,1,0").disabled, 120000, "P3 can use the team's pass");
        const t0 = await at(pages, 0, "{ t: Math.round(g.t * 100) / 100, step: g.step, scene: g.scene }", "team run before");
        hudBtn(C, "V,1,0").click();
        await until(() => wid(C) === 1 && rs(C, "!RS.lp.mwOut"), 30000, "P3 in team 2's run");
        /* Round 7: six seconds of play, counted in steps (a loaded machine gave 3.9 s of play in 6 s) */
        { const f0 = rs(A, "RS.f"); await untilPlay(pages, () => rs(A, "RS.f") >= f0 + 360, 60000, "six seconds of play during the visit"); }
        const t1 = await at(pages, 0, "{ t: Math.round(g.t * 100) / 100, step: g.step, scene: g.scene, p3: g.ps.some(q => q.seat === 2) }", "team run during the visit");
        const a0 = rec(t0, 0), a1 = rec(t1, 0);
        out.ev.teamRun = { before: a0, during: a1, frozen: J(A, "MW.ws[0].fz") };
        check("P1's run keeps going while P3 visits (not frozen)", t1.same && a0 && a1 && a1.t > a0.t + 4 && !a1.p3 && J(A, "MW.ws[0].fz") === false, out.ev.teamRun);
        check("the pass came from P1's bag", bag(A)[0] === 0, bag(A));
        r = await at(pages, 1, "(() => { const v = g.ps.find(q => q.seat === 2), b = g.ps.find(q => q.seat === 1), d = g.ps.find(q => q.seat === 3); return { rival: mpCanHit(v, b), mates: mpCanHit(b, d) }; })()", "allegiance");
        const al = rec(r, 1);
        check("in team 2's run P3 may hit P2, while P2 and P4 cannot hit each other", r.same && al && al.rival === true && al.mates === false, al);
        hudBtn(C, "R,0,0").click();
        await until(() => wid(C) === 0 && rs(C, "!RS.lp.mwOut"), 30000, "P3 home");
        r = await at(pages, 0, "g.ps.filter(q => q.seat >= 0).map(q => [q.seat, Math.round(Math.hypot(q.x - g.p.x, q.z - g.p.z) * 10) / 10])", "P3 back");
        const hm = rec(r, 0);
        check("P3 comes home into the run P1 kept playing", r.same && hm && hm.some((h) => h[0] === 2), hm);
        out.ev.home = hm;
        out.ev.guard2 = { on: g2.on, off: await g2.off() };
      }
    } else if (MODE === "pvpve") {
      const R = await room(3, /Match: PvPvE/);
      pages = R.pages;
      check("the host can pick PvPvE; invasions are off for it", R.okPick && /Invasions are off/.test(lobbyText(R.A)));
      const [A, B, C] = pages;
      const o = await start(pages, check);
      check("one shared run for all three", o.every((x) => x.ws === 1 && x.wid === 0), o);
      await medic(pages, [0, 1, 2]);
      /* Round 7, test aid: in this mode rivals' swings also hit each other over the same foe, and the simple pilots lost a hero before the
         second room in most runs; the guard keeps the three up until the sample is taken and is off before any hit or fall this test checks */
      const gd = await guard(pages, [0, 1, 2], "pvpve: the three walk to the second room");
      const ps = [pilot(A, { pick: 0, route: "crawl" }), pilot(B, { pick: 1, route: "crawl" }), pilot(C, { pick: 2, route: "crawl" })];
      pilots.push(...ps);
      await untilPlay(pages, () => ps[0].st.last && ps[0].st.last.scene === "room" && ps[0].st.last.step >= 2, 600000, "the shared run reaches its second room");
      out.ev.guard = { on: gd.on, off: await gd.off() };
      let r = await at(pages, 0, WORLD, "shared run");
      const w = rec(r, 0);
      out.ev.shared = w;
      check("every client shows the same run, enemies and objective with all three heroes", r.same && w && w.heroes.length === 3 && w.en.length >= 0, w && w.heroes);
      ps[1].plan.hold = true; ps[2].plan.hold = true;
      await medic(pages, [0, 2]);
      /* Round 7, test aid: P2 is on its own from here. P1 and P3 are guarded until the sample after P2's fall: in one run the Room's foes had
         felled P3, standing still, before P2, and the match ended before the sample */
      const g2 = await guard(pages, [0, 2], "pvpve: P1 and P3 outlast P2");
      const fh = Math.max(...pages.map((P) => rs(P, "RS.f")));
      ps[0].plan.hunt = true;
      await untilPlay(pages, () => pages.every((P) => isOut(P, 1)), 300000, "P2 falls");
      ps[0].plan.hunt = false;
      { const h = agreedHit(pages, { a: 0, b: 1, after: fh }); out.ev.hit = h || { none: true, last: agreedHit.last };
        check("P1's blow hurt the rival P2, unguarded, alike on every client" + hitName(h), !!h && h.loss > 0, agreedHit.last); }
      await sleep(3000);
      r = await at(pages, 0, "{ t: Math.round(g.t * 10) / 10, mode: g.mode, heroes: g.ps.filter(q => q.seat >= 0).map(q => [q.seat, q.mwOut || (q.dead ? 'dead' : ''), Math.round(q.hp)]) }", "after P2 falls");
      const w2 = rec(r, 0);
      out.ev.afterFall = w2;
      check("P2's death is final and the run keeps going for P1 and P3", r.same && w2 && w2.mode === "play" && w2.heroes.some((h) => h[0] === 1 && h[1]) && w2.heroes.filter((h) => !h[1]).length === 2 && pages.every((P) => !rs(P, "RS.fin")), w2);
      out.ev.guard2 = { on: g2.on, off: await g2.off() };
      /* scripted: P1 and P3 both fall on the same step (a test aid: the step is run on every client at the same frame) */
      ps[0].plan.hold = true;
      await medic(pages, []);
      await script(pages, 0, "for (const q of g.ps) if ((q.seat === 0 || q.seat === 2) && !q.dead && !q.mwOut) { q.hp = 0; withP(q, knockOut); }", "both fall");
      await untilPlay(pages, () => pages.every((P) => rs(P, "RS.fin")), 60000, "the match is decided");
      const res = results(pages);
      out.ev.result = res;
      check("two players falling on the same step is a draw on every client", res.every((x) => x.win === null && /Draw/.test(x.title)), res);
    } else if (MODE === "final") {
      const R = await room(2, /Match: Duel/);
      pages = R.pages;
      const [A, B] = pages;
      await start(pages, check);
      await medic(pages, [0, 1]);
      const pa = pilot(A, { pick: 0, route: "swarm", rewards: ["charm", "bless", "level", "gold"] });
      const pb = pilot(B, { pick: 1, route: "crawl", rewards: ["charm", "bless", "level"] });
      pilots.push(pa, pb);
      await untilPlay(pages, () => pa.st.last && pb.st.last && pa.st.last.scene !== "hub" && pb.st.last.scene !== "hub", 120000, "both through a door");
      await sleep(40000);
      const builds = await at(pages, null, "{ insp: g.insp, fams: (g.fams || []).slice(), charms: (g.charms || []).map(c => c && (c.id || c)), maxHp: g.p.maxHp }", "builds");
      const bA = rec(builds, 0), bB = rec(builds, 1);
      out.ev.builds = { P1: bA, P2: bB };
      check("the two runs built different characters", builds.same && bA && bB && JSON.stringify(bA) !== JSON.stringify(bB), out.ev.builds);
      pa.plan.hold = true; pb.plan.hold = true;
      await sleep(1500);
      /* the builds each side takes into the final, read before P1's run is marked cleared (a cleared run no longer steps) */
      const late = await at(pages, null, "{ insp: g.insp, fams: (g.fams || []).slice(), charms: (g.charms || []).map(c => c && (c.id || c)), maxHp: g.p.maxHp }", "builds at the finish");
      const lA = rec(late, 0);
      /* scripted: P1's run counts as cleared (a test aid standing in for the rest of the campaign) */
      await script(pages, 0, "if (g.mode === 'play') g.mode = 'win';", "P1 clears");
      await until(() => /wait here until the other sides finish/.test(hud(A)), 20000, "P1 waits");
      check("the first side to finish waits for the other", /wait here until the other sides finish/.test(hud(A)) && pages.every((P) => !rs(P, "RS.fin") && !rs(P, "MW.fin")), hud(A));
      const lB = rec(late, 1);
      await script(pages, 1, "if (g.mode === 'play') g.mode = 'win';", "P2 clears");
      await until(() => pages.every((P) => rs(P, "!!MW.fin")), 30000, "the final confrontation opens");
      const fwi = rs(A, "MW.fin.i");
      await until(() => pages.every((P) => wid(P) === fwi), 30000, "both in the final");
      const fin = await at(pages, fwi, "{ heroes: g.ps.filter(q => q.seat >= 0).map(q => { let b = null; withP(q, () => { b = { insp: g.insp, fams: (g.fams || []).slice(), charms: (g.charms || []).map(c => c && (c.id || c)), maxHp: q.maxHp }; }); return [q.seat, b]; }) }", "final builds");
      const fr = rec(fin, fwi);
      out.ev.final = { builds: fr, atFinish: { P1: lA, P2: lB } };
      check("both builds meet in the final confrontation, the same on both clients", fin.same && fr && fr.heroes.length === 2, fr);
      const same = (h, b) => h && b && h.insp === b.insp && JSON.stringify(h.fams) === JSON.stringify(b.fams) && JSON.stringify(h.charms) === JSON.stringify(b.charms);
      check("each fighter brings the build from their own run", fr && same(fr.heroes.find((h) => h[0] === 0)[1], lA) && same(fr.heroes.find((h) => h[0] === 1)[1], lB), out.ev.final);
      await medic(pages, [0]);
      pa.plan.hold = false; pa.plan.hunt = true;
      await untilPlay(pages, () => pages.every((P) => rs(P, "RS.fin")), 240000, "the final is decided");
      const res = results(pages);
      out.ev.result = res;
      check("both clients agree P1 won the final", res.every((x) => x.win === 0), res);
    }
    check("no out of sync on any client", pages.every((P) => (rs(P, "RS.desync") | 0) === 0), pages.map((P) => [rs(P, "RS.desync"), rs(P, "RS.err"), J(P, "RS.errAt || null")]));
  } catch (e) {
    out.errors.push("threw " + e.message.split("\n")[0]);
    { const t = { threw: e.message.split("\n")[0].slice(0, 300), at: RECD.take(pages, pilots) }; out.failAt.push(t); console.log("snapshot at the stop " + JSON.stringify(t).slice(0, 6000)); }
    for (const p of pilots) out.notes.push(JSON.stringify({ plan: p.plan, last: p.st.last, buys: p.st.buys, trail: p.st.trail }).slice(0, 700));
    for (const P of pages) try { out.notes.push(P.label + " " + JSON.stringify(J(P, "{ f: RS.f, ok: MW.ok, wid: RS.wid, err: RS.err, desync: RS.desync, known: RS.known && Array.from(RS.known), drop: RS.dropF && Array.from(RS.dropF, x => x === Infinity ? 'inf' : x), dq: RS.dropQ, lo: MW.lo, stall: RS.stallAt ? Math.round(performance.now() - RS.stallAt) : 0, fin: RS.fin, res: MW.res && { win: MW.res.win, at: MW.res.at, out: [...MW.res.out] }, ev: MW.ev.slice(-8), team: RS.mw && RS.mw.team, mode: g.mode, mwEnd: g.mwEnd, mwFinal: !!g.mwFinal, mfin: !!MW.fin, acc: RS.acc, peers: window.__NET.S.gs.map(s => s ? !!s.peer + ':' + !!s.goneAt : '-'), scene: g.scene, ui: g.ui, gold: g.gold, bag: RS.lp && RS.lp.mwBag, hud: (document.getElementById('mwHud')||{}).textContent }"))); } catch (e2) { /* closed */ }
  }
  RECD.off();
  for (const p of pilots) await p.end();
  await sleep(300);
  { const nr = NETP.report(); console.log("network links: " + JSON.stringify(nr.stats)); check("network profile " + JSON.stringify(NETP.o) + " in force on every link the test used (no traffic on the default link; simulated losses " + Object.values(nr.stats).reduce((a, x) => a + x.lost, 0) + ")", nr.ok, nr); }
  for (const P of pages) for (const e of P.errors) out.errors.push(P.label + ": " + String(e).split("\n").slice(0, 3).join(" | "));
  const ok = !out.errors.length && out.checks.length && out.checks.every((c) => c.ok);
  for (const c of out.checks) console.log((c.ok ? "ok   " : "FAIL ") + c.name + (c.ok || c.info === undefined ? "" : " " + JSON.stringify(c.info).slice(0, 700)));
  console.log(ok ? "ALL OK" : "FAILED", JSON.stringify({ errors: out.errors, notes: out.notes }).slice(0, 4000));
  fs.writeFileSync(process.env.EVIDENCE || "/tmp/match-" + MODE + ".json", JSON.stringify(out, null, 1));
  for (const P of pages) try { P.close(); } catch (e) { /* closed */ }
  process.exit(ok ? 0 : 1);
})();
