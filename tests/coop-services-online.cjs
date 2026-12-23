// Services and a group vote in a shared run with independent game clients (BBI-Claude-Tasks-10-18.md Task 17). Every client is the
// whole game page (index.html in jsdom) on its own, joined to one room by code over the test network in tests/net-lab.cjs, bots off,
// the host playing on the branching map. A scripted step (the same frame on every client) puts the run at a stop and stands heroes.
// It checks what the one-page test (tests/coop-services.cjs) cannot: that each client draws its own hero's screen, that taps on two
// phones become commands both clients play the same way (no drift), through a link break, and that a vote lands once on both.
//   1. Break Room, 2 clients: each client shows its own player's screen; each taps a different activity; both clients agree on both
//      heroes' records, health and max health; nobody drifts or drops.
//   2. R&D, 2 clients, a 2-second link break right after the friend confirms: the operation lands once, on both clients, on the friend.
//   3. Corporate Restructuring, 2 clients: the host proposes from the Lounge screen; both stand on YES; the same route change on both.
//   4. A Task 16 encounter, 2 clients: the same mimic on both, the friend's touch pays the friend on both, at the first step that
//      ticks the encounter (three rooms: as it falls, under forced hitstop, and as the host is struck), each File records it once.
// Usage: NODE_PATH=<node_modules with jsdom, three@0.128> node tests/coop-services-online.cjs   (ONLY=break,rnd,vote,enc,held,struck  SID=<run number>  GOLD_OUT=<json>, one file per encounter section)
"use strict";
const path = require("path");
const file = process.env.BUILD || path.join(__dirname, "..", "index.html");
const K = require("./coop-kit.cjs"), Gold = require("./gold-ledger.cjs");
const { setLink, sleep, until, lobbyBtn, rs, J, host, join } = require("./mw-lab.cjs");
const ONLY = (process.env.ONLY || "").split(",").filter(Boolean);
const want = (k) => !ONLY.length || ONLY.indexOf(k) >= 0;
const checks = [];
let section = "";
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "ok   " : "FAIL ") + "[" + section + "] " + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 900))); };

async function room(n, sid) {
  const A = await host(file, "P1");
  for (let i = 0; i < 6 && !/Match: Co-op/.test(A.ev("document.getElementById('lobbyBody').textContent")); i++) A.ev("document.getElementById('mwPickBtn').click()");
  const code = A.ev("window.__NET.S.code"), pages = [A];
  for (let i = 1; i < n; i++) {
    pages.push(await join(file, "P" + (i + 1), code));
    await until(() => A.ev("window.__NET.S.gs.filter(Boolean).length") === i, 30000, "host sees P" + (i + 1));
  }
  A.ev("window.__RB.seed = 1022; window.__RB.map = 1;");
  if (sid) A.ev("(() => { const old = Math.random; Math.random = () => { Math.random = old; return (" + (+sid) + " - 0.5) / 2e9; }; })()");   // SID=<n>: run ID "n<n>" for the encounter section
  lobbyBtn(A, /^Start Level 1/);
  await until(() => pages.every((P) => rs(P, "RS.on && !RS.mw && RS.n === " + n)), 30000, "run on");
  return pages;
}
const settled = (P) => rs(P, "Math.min(RS.f, RS.T.conf())");
const script = (pages, body, tag) => scriptWith(pages, null, body, tag);
/* then(F) may add more to the steps from F on, after the body and before F is played */
async function scriptWith(pages, then, body, tag) {
  const now = Math.max(...pages.map((P) => rs(P, "RS.f")));
  const F = Math.ceil((now + 60) / 4) * 4;
  for (const P of pages) P.ev(`(() => { const A = window.__RB.atF = window.__RB.atF || {}, prev = A[${F}]; A[${F}] = () => { if (prev) prev(); { ${body} } }; })()`);
  if (then) then(F);
  await until(() => pages.every((P) => settled(P) > F + 4), 60000, (tag || "script") + " settle");
  return F;
}
async function picks(pages) {
  for (let k = 0; k < 60; k++) {
    let any = false;
    for (const P of pages) {
      if (rs(P, "RS.cq.length")) { any = true; continue; }
      const c = J(P, "(() => { const lp = RS.lp; if (!lp || lp.dead) return null; if (lp === g.p) return g.ui === 'pick' && g.choices && g.choices.length ? ['k', 0, g.pickSer | 0] : g.ui === 'shop' ? ['x', 0, 0] : null; const P2 = lp.nx && lp.nx.gpick; return P2 ? ['k', 0, P2.n] : null; })()");
      if (c) { any = true; P.ev(`window.__RS.cq.push(${JSON.stringify(c)})`); }
    }
    if (!any) return true;
    await sleep(500);
  }
  return false;
}
/* settle both clients a little past now */
async function calm(pages, n) { const F = Math.max(...pages.map((P) => rs(P, "RS.f"))) + (n || 40); await until(() => pages.every((P) => settled(P) > F), 60000, "calm"); }
const HERO = (s) => `window.__RS.pls[${s}]`;
/* the run stands at the first stop of type t, every hero healthy enough to see healing (a test shortcut, the same step on every client) */
const GO = (t) => `{ g.ui = null; g.rnd = g.lng = g.lf = null; const R = g.route, i = R.stops.findIndex(s => s.t === '${t}'); if (i >= 0) { R.cm.run.cur = null; R.cm.run.at = R.stops[i].id; R.at = i;
  for (const q of g.ps) { q.maxHp = Math.max(q.maxHp, 200); q.hp = q.maxHp - 60; q.down = false; } stopLoad(i); } }`;
const MAT = (list) => list.map(([s, dx]) => `{ const q = ${HERO(s)}; q.x = STALL.x + ${dx || 0}; q.z = STALL.z; q.vx = q.vz = 0; }`).join(" ");
const shown = (P) => ["pick", "shop", "breakroom", "rnd", "lounge", "mystery", "lostfound", "wager"].filter((s) => !P.w.document.getElementById(s).classList.contains("hidden"));
/* Testing 1 Round 7: read without touching the game. It used withP, svc() and rl(): the first read made a hero's R&D record between steps on
   the client that was asked, and the next rollback took it away again on one client only, so the fingerprints differed until R&D made the
   record in the game step. That was the "desync 1 to 3" at the link break (tests/rnd-break.cjs, OLD_READER=1). The game no longer keeps a
   record made by a read between steps (recKeep in index.html); the reader is clean on its own as well */
const recs = (P) => J(P, `g.ps.map(q => { const B = q.B && q.B !== g.curB ? q.B : g; return { br: JSON.stringify(B.svc && B.svc.br || {}), rl: JSON.stringify(B.rl && B.rl.rv || {}), hp: Math.round(q.hp), maxHp: q.maxHp, bl: JSON.stringify(B.bl), gold: B.gold | 0 }; })`);
const health = (P) => J(P, "({ desync: RS.desync | 0, err: RS.err || '', drop: RS.dropF.map(x => x === Infinity ? 'in' : 'out').join(','), f: RS.f })");

(async () => {
  if (want("break") || want("rnd")) {
    section = "Break Room, 2 clients";
    const pages = await room(2);
    const [A, B] = pages;
    check("both clients answer their own opening pick", await picks(pages));
    await script(pages, GO("break"), "to the Break Room");
    await script(pages, MAT([[0, 0], [1, 0.3]]), "both on the mat");
    await calm(pages, 60);
    check("each client shows its own player's Break Room screen", shown(A).indexOf("breakroom") >= 0 && shown(B).indexOf("breakroom") >= 0, { A: shown(A), B: shown(B) });
    const cardsA = [...A.w.document.querySelectorAll("#brActs button")].map((b) => b.querySelector(".n").textContent);
    const cardsB = [...B.w.document.querySelectorAll("#brActs button")].map((b) => b.querySelector(".n").textContent);
    check("both screens offer this Break Room's three activities", cardsA.length === 3 && JSON.stringify(cardsA) === JSON.stringify(cardsB), { cardsA, cardsB });
    A.w.document.querySelectorAll("#brActs button")[0].click();
    B.w.document.querySelectorAll("#brActs button")[1].click();
    await calm(pages, 90);
    const rA = recs(A), rB = recs(B);
    check("both clients agree on both heroes' records, health and max health", JSON.stringify(rA) === JSON.stringify(rB), { rA, rB });
    const visit = A.ev("svcVisit()");
    const cA = JSON.parse(rA[0].br)[visit], cB = JSON.parse(rA[1].br)[visit];
    check("the host's tap chose for the host, the friend's tap for the friend", cA && cB && cA.c !== cB.c, { cA, cB });
    check("the friend's screen says what they chose", /You chose/.test(B.w.document.getElementById("brMsg").textContent), B.w.document.getElementById("brMsg").textContent);
    check("both clients in step, nobody dropped", pages.map(health).every((h) => !h.desync && !h.err && h.drop === "in,in"), pages.map(health));
    B.w.document.getElementById("brLeave").click();
    await calm(pages, 40);
    check("the friend's Leave closes the friend's screen only", shown(B).indexOf("breakroom") < 0 && shown(A).indexOf("breakroom") >= 0, { A: shown(A), B: shown(B) });
    A.w.document.getElementById("brLeave").click();
    await calm(pages, 30);

    section = "R&D, 2 clients, link break";
    await script(pages, GO("rnd") + " for (const s of [0, 1]) withP(" + HERO("s") + ", () => { const P = POWERS.filter(x => !x.req && x.fam); gainPower(P[s].id); gainPower(P[s].id); gainPower(P[s + 4].id); });", "to R&D");
    await script(pages, MAT([[1, 0]]), "friend on the mat");
    await calm(pages, 60);
    check("the friend's client shows their R&D screen; the host's shows none", shown(B).indexOf("rnd") >= 0 && shown(A).indexOf("rnd") < 0, { A: shown(A), B: shown(B) });
    const bl0 = recs(A).map((r) => r.bl);
    B.w.document.querySelectorAll("#rdBody button")[0].click(); await calm(pages, 30);
    B.w.document.querySelectorAll("#rdBody button")[0].click(); await calm(pages, 30);
    const confirm = [...B.w.document.querySelectorAll("#rdRow button")].find((b) => /Confirm/.test(b.textContent));
    check("the friend's preview is up on their screen", !!confirm, B.w.document.getElementById("rdBody").textContent.slice(0, 200));
    if (confirm) confirm.click();
    setLink("P1", "P2", { down: true });
    await sleep(2000);
    setLink("P1", "P2", { down: false });
    await calm(pages, 120);
    const rA2 = recs(A), rB2 = recs(B);
    check("after the break both clients agree on both builds", JSON.stringify(rA2) === JSON.stringify(rB2), { rA2, rB2 });
    check("the operation landed on the friend's build, once; the host's build is unchanged", rA2[1].bl !== bl0[1] && rA2[0].bl === bl0[0] && Object.keys(JSON.parse(rA2[1].rl)).length >= 1, { bl0, now: rA2.map((r) => r.bl), rl: rA2[1].rl });
    check("both clients in step, nobody dropped", pages.map(health).every((h) => !h.desync && !h.err && h.drop === "in,in"), pages.map(health));
    for (const P of pages) P.close();
  }

  if (want("vote")) {
    section = "Corporate Restructuring, 2 clients";
    const pages = await room(2);
    const [A, B] = pages;
    check("both clients answer their own opening pick", await picks(pages));
    await script(pages, GO("lounge") + " withP(" + HERO(0) + ", () => { rlSet(RndLounge.grantPass(rl(), 'test:pass').s); }); enterHub(false);", "to the Lounge");
    await script(pages, MAT([[0, 0]]), "host on the mat");
    await calm(pages, 60);
    check("the host's client shows the Lounge", shown(A).indexOf("lounge") >= 0, shown(A));
    const rsBtn = [...A.w.document.querySelectorAll("#lgBody button")].find((b) => /Restructuring/.test(b.textContent));
    check("Corporate Restructuring is open to the host (it goes to a group vote)", rsBtn && !rsBtn.disabled && /group vote/.test(rsBtn.textContent), rsBtn ? rsBtn.textContent : null);
    if (rsBtn) rsBtn.click();
    await calm(pages, 30);
    const opt = A.w.document.querySelector("#lgBody button");
    if (opt) opt.click();
    await calm(pages, 30);
    const conf = [...A.w.document.querySelectorAll("#lgRow button")].find((b) => /Confirm/.test(b.textContent));
    if (conf) conf.click();
    await calm(pages, 40);
    const sig0 = pages.map((P) => P.ev("JSON.stringify(g.route.cm.map.nodes)"));
    const bal = pages.map((P) => J(P, "g.rsBallot ? g.rsBallot.text : null"));
    check("the proposal is open on both clients, and the route has not changed yet", bal.every((b) => b && b === bal[0]) && sig0[0] === sig0[1], bal);
    A.w.document.getElementById("lgLeave").click();
    await calm(pages, 20);
    await script(pages, `{ const a = ${HERO(0)}, b = ${HERO(1)}; a.x = -1.8; a.z = 3.2; b.x = -1.7; b.z = 3.3; }`, "both on YES");
    await calm(pages, 150);
    const after = pages.map((P) => J(P, "({ open: !!g.rsBallot, log: (g.rsLog || []).map(x => x.yes), nodes: JSON.stringify(g.route.cm.map.nodes), err: routeCheck(g.route) })"));
    check("both on YES: the same route change on both clients, once, still legal", after.every((x) => !x.open && x.log.length === 1 && x.log[0] === true && !x.err) && after[0].nodes === after[1].nodes && after[0].nodes !== sig0[0], after.map((x) => [x.open, x.log, x.err]));
    check("both clients in step, nobody dropped", pages.map(health).every((h) => !h.desync && !h.err && h.drop === "in,in"), pages.map(health));
    for (const P of pages) P.close();
  }

  /* ---- the encounter and its gold: three rooms, one touch each ----
     Testing 1 Round 7 (priority 3): the encounter goes to a point read to be open floor on both clients in the same step (the old fixed draw,
     [0.5, 0.5], places nothing on run IDs n26, n55 and n58: tests/encounter-place.cjs keeps them).
     Testing 1 Round 8 (priorities 1 and 2): tests/gold-ledger.cjs records every reward source of every step and works out what each must pay.
     The friend is stood at the mimic at step F. The game stops a step before the encounter's tick while hitstop runs (a blow a moment
     earlier, 0.06 s, four steps), so the gift is due at the first step from F on that ticks the encounter at all, and the reader works that
     step out from each step's own gate, on each client. Not a wider window: one step later or earlier fails (tests/gold-controls.cjs).
       enc     the touch as it falls, with whatever hitstop the Room has at that moment (SID=58 meets it now and then)
       held    hitstop of 0.06 s put on in the touch step: the gift four steps later
       struck  the host really struck by a foe in the touch step (the game's own hurtPlayer), and its own hitstop
     In each, one charger is felled in the touch step, one in the first step that ticks the encounter (the gift and a foe's gold in one step,
     whatever the hitstop) and one about 130 steps later, all through the game's own kill */
  for (const [key, name] of [["enc", "Encounter, 2 clients"], ["held", "Encounter under hitstop, 2 clients"], ["struck", "Encounter as the host is struck, 2 clients"]]) if (want(key)) {
    section = name;
    const pages = await room(2, process.env.SID);
    const [A, B] = pages;
    check("both clients answer their own opening pick", await picks(pages));
    check("an Assignment Room free of Task 15 secrets to test in", await K.toFight(pages));
    const spot = await K.clearDraw(pages);
    check("a common open spot for the encounter, the same on both clients", !!spot, pages.map((P) => P.ev("JSON.stringify([g.runId, g.area, window.__clear])")));
    if (!spot) throw Error("no common open spot (the payout is not tested, and does not pass)");
    await script(pages, K.PLACE(spot.draw) + " for (const e of g.enemies) e.hp = Math.min(e.hp, 1);", "an encounter");
    const pl = pages.map(K.placed), e0 = pages.map((P) => J(P, "g.pfE ? { kind: g.pfE.kind, x: +g.pfE.x.toFixed(3), z: +g.pfE.z.toFixed(3) } : null"));
    check("both clients have the same encounter, on that spot, at the first try", e0[0] && JSON.stringify(e0[0]) === JSON.stringify(e0[1]) && e0[0].kind === "mimic" && pl.every((p) => p.tries === 1 && JSON.stringify(p.at) === JSON.stringify(spot.at)), { e0, pl, spot });
    const at0 = Math.max(...pages.map((P) => rs(P, "RS.f"))) + 30, SPAN = 900;
    for (const P of pages) { Gold.install(P, at0, SPAN); Gold.purse(P, at0, SPAN); }
    await until(() => pages.every((P) => settled(P) > at0 + 2), 30000, "recording");
    const foe = (n) => `for (let i = 0; i < ${n}; i++) { spawnEnemy('charger', [-2.5, 2.5, 0][i], i === 2 ? -3 : -2, 0); const e = g.enemies[g.enemies.length - 1]; e.testK = i; e.spawnT = 0; e.stun = 99; }`;
    const fell = (k) => `{ const e = g.enemies.find(x => x.testK === ${k} && !x.dead); if (e) kill(e); }`;
    await script(pages, foe(3), "three chargers");
    /* the third charger falls in the first step from the touch on that goes past the screen, transition and hitstop checks. Read from the game's
       state in each step, so a replayed step does the same */
    const arm = (F) => { for (const P of pages) P.ev(`(() => { const A = window.__RB.atF; for (let f = ${F}; f < ${F + 90}; f++) { const prev = A[f]; A[f] = () => { if (prev) prev(); if (!(g.trans > 0) && !g.ui && !(g.hitstop > 0)) { ${fell(2)} } }; } })()`); };
    const hold = key === "held" ? "g.hitstop = 0.06; " : key === "struck" ? `withP(${HERO(0)}, () => { const p = g.p; p.iframe = 0; p.dashI = 0; hurtPlayer(1, p.x + 1, p.z, false); }); ` : "";
    const F = await scriptWith(pages, arm, `{ const f = ${HERO(1)}; f.x = ${e0[0].x}; f.z = ${e0[0].z} + 0.5; f.vx = f.vz = 0; f.hp = f.maxHp; const a = ${HERO(0)}; a.x = ${e0[0].x > 0 ? -3 : 3}; a.z = 2; } ` + hold + fell(0), "the friend touches it, one charger falls");
    await calm(pages, 70);
    const F2 = await script(pages, fell(1), "another charger falls later");
    await calm(pages, 60);
    const { upTo, ledgers } = Gold.settledRows(pages, at0, Math.min(at0 + SPAN, ...pages.map((P) => settled(P) - 2)));
    const gopt = { from: at0, upTo, open: Gold.purseAt(A, at0), close: Gold.purseAt(A, upTo), gift: { step: F, seat: 1 } };
    const led = Gold.verify(ledgers, gopt), T = led.touch[0] || {};
    if (process.env.GOLD_OUT) require("fs").writeFileSync(process.env.GOLD_OUT.replace(/(\.json)?$/, (key === "enc" ? "" : "-" + key) + ".json"), JSON.stringify({ sid: pages[0].ev("g.runId"), zone: pages[0].ev("g.area"), opts: gopt, spot, placed: pl, touch: led.touch, faults: led.faults, ledgers }));
    check("the wallets read apart from the ledger are the same on both clients at both ends", gopt.open && gopt.close && pages.every((P) => JSON.stringify([Gold.purseAt(P, at0), Gold.purseAt(P, upTo)]) === JSON.stringify([gopt.open, gopt.close])), gopt);
    check("the gold ledger: every change of every wallet comes from a real source, in the right amount, to the right heroes, at the same step on both clients (steps " + at0 + " to " + upTo + ")", led.ok, led.faults.slice(0, 6));
    const held = (T.waited || []).map((w) => w.f + ":" + (w.gate && w.gate.hitstop ? "hitstop " + w.gate.hitstop : JSON.stringify(w.gate))).join(", ");
    console.log("note: touch at step " + F + ", first step that ticks the encounter " + T.eligible + (held ? ", held back by " + held : ", nothing held it back"));
    if (key !== "enc") check("hitstop held the touch back four steps, on both clients", led.touch.length === 2 && led.touch.every((t) => t.eligible === F + 4 && t.waited.every((w) => w.gate && w.gate.hitstop > 0)), led.touch);
    const ev = led.events[0] || [], kills = ev.filter((e) => e.k === "kill" && e.type === "charger"), paid2 = (f) => kills.filter((e) => e.f === f && e.d.every((v) => v === 2)).length;
    check("the friend's 8 gold once, at step " + T.eligible + ", the first that ticks the encounter", ev.filter((e) => e.k === "gift").length === 1 && ev.some((e) => e.k === "gift" && e.d[0] === 0 && e.d[1] === 8 && e.f === T.eligible), ev);
    check("a charger's 2 gold each in the same step as the gift (" + T.eligible + ")", paid2(T.eligible) === (T.eligible === F ? 2 : 1), ev);
    /* the third charger is due at F2, unless the Room itself fells it first (one Crucible run, five steps early): then its gold is due there */
    const last = kills[kills.length - 1], F3 = last && last.f > T.eligible && last.f <= F2 ? last.f : F2; if (F3 !== F2) console.log("note: the Room felled the third charger at step " + F3 + ", before the test's step " + F2);
    check("a charger's 2 each at the touch step (" + F + ") and another's at step " + F3, paid2(F) === (T.eligible === F ? 2 : 1) && paid2(F3) === 1 && kills.length === 3, ev);
    console.log("note: gold sources by step (host, friend): " + JSON.stringify(ev.filter((e) => e.d.some(Boolean)).map((e) => [e.f, e.k, e.type, e.d].concat(e.bonus ? ["Crucible bonus"] : []))));
    for (const P of pages) P.ev("wkFlush()");
    await calm(pages, 60);
    for (const P of pages) P.ev("wkFlush()");
    const pf = pages.map((P) => J(P, "({ enc: pfProf().enc['mimic:friendly'] | 0, learned: pfProf().learned.friendly | 0, clue: !!pfProf().cons.found['0'] })"));
    check("each player's own Personnel File records it once, on their own client", pf.every((x) => x.enc === 1 && x.learned === 1 && x.clue), pf);
    check("both clients in step, nobody dropped", pages.map(health).every((h) => !h.desync && !h.err && h.drop === "in,in"), pages.map(health));
    for (const P of pages) P.close();
  }

  const bad = checks.filter((x) => !x).length;
  console.log("\n" + (bad ? bad + " of " + checks.length + " checks failed" : "all " + checks.length + " checks passed"));
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
