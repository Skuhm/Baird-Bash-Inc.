// Campaign Duel over the network (MULTIPLAYER.md, "First playable proof"), with two game clients joined by room code and bots off.
// Each client is the whole game page (index.html in jsdom: the real campaign code, no 3D drawing), and the two talk through the
// test network in tests/net-lab.cjs (60 ms each way, jitter, 2% loss). A small pilot on each client plays its hero through the
// same touch/keyboard input the game reads (it walks, swings, shoots, takes picks, shops and presses the match buttons).
// 1. Both start at the normal campaign opening (Inspiration offered) and take different doors to different zones.
// 2. Builds and wallets stay apart; the room host clears Mothlight Hollow, earns gold and buys a Visitor Pass in the hub shop.
// 3. The host invades the friend's encounter after the friend has hurt an enemy: the friend is warned, both clients show the
//    same enemies, objective and run, and the host can hurt the friend.
// 4. The host retreats: their own run is back where it was, the ticket stays spent, the damage they took stays, no gold is added.
// 5. A valid elimination decides the match; both clients show the same winner and get back to the lobby. Then the friend hosts
//    a second duel the other way round.
// Usage: NODE_PATH=<node_modules with jsdom, three@0.128> node tests/duel.cjs
// Round 6 test aids: the guard (tests/mw-lab.cjs) keeps a shopping seat's hero from falling while its pilot earns and buys a ticket
// (duel 1: the host, twice; duel 2: the guest), set and taken off on both clients at one step each and recorded in out.ev.guard1-3;
// it is off before every invasion, so the invasions, the elimination and the invader's final death run as before.
// Round 8: no guard in this test is on while a rival can be hurt. Round 7 kept the friend guarded (health 99,999) through the first invasion and
// its hit; that guard is gone. If the friend falls before the host is home again the run fails and says so. The hit is now one named blow (seat 0
// on seat 1), confirmed and alike on both clients, with the friend's health before and after; the enemy the friend hurt is confirmed at two settled
// steps before the invasion and followed at every step across it. Every failed check keeps a snapshot (mw-lab.cjs), not only a thrown one.
"use strict";
const { useProfile, linkStats } = require("./net-lab.cjs");
const { reconcile } = require("./duel-attr.cjs");
const path = require("path");
const file = process.env.BUILD || path.join(__dirname, "..", "index.html");
const SEED = 1022;   // this start offers the Crawl, Mothlight Hollow (swarm) and Barrage Hall
const { tkBtn, setLink, makePage, sleep, until, untilPlay, lobbyBtns, lobbyBtn, rs, J, hud, hudBtn, log, LOOK, pilot, at, medic, guard, doorAid, WORLD, host, join, hitWatch, agreedHit, topUp, landBlow, hurtFoe, foeWatch, recorder } = require("./mw-lab.cjs");

(async () => {
  const out = { checks: [], errors: [], notes: [], ev: {}, failAt: [] }, RECD = recorder();
  const check = (name, ok, info) => { out.checks.push({ name, ok: !!ok, info }); if (!ok) { const s = { check: name, at: RECD.take(pages, pilots) }; out.failAt.push(s); console.log("snapshot at the failed check " + JSON.stringify(s).slice(0, 6000)); } log((ok ? "ok   " : "FAIL ") + name, ok ? "" : JSON.stringify(info || "").slice(0, 400)); };
  /* Testing 1 Round 5: the profile goes on the peer labels this test plays with (setLink(profile) with one argument set nothing) */
  const NETP = useProfile(["host", "friend", "host2", "friend2"], { lat: 60, jitter: 12, loss: 0.02 }, "normal");
  const pages = [];
  const pilots = [];
  try {
    /* ---------- the lobby: the host picks a duel, both see the rules ---------- */
    const A = await host(file, "host");
    pages.push(A);
    const code = A.ev("window.__NET.S.code");
    check("the PvP campaign button opens a room with Duel picked", /Match: Duel/.test(A.ev("document.getElementById('lobbyBody').textContent")));
    check("the host sees the rules before the start", /Visitor Pass 20g/.test(A.ev("document.getElementById('lobbyBody').textContent")) && /PvP awards no shards/.test(A.ev("document.getElementById('lobbyBody').textContent")));
    check("bots are not offered in a match", !lobbyBtns(A).some((b) => /Bots fill/.test(b.textContent)));
    lobbyBtn(A, /^Start/);
    check("a duel will not start alone", /exactly 2 players/.test(A.ev("document.getElementById('lobbyBody').textContent")) && !rs(A, "RS.on"));
    const B = await join(file, "friend", code);
    pages.push(B);
    await until(() => A.ev("window.__NET.S.gs.filter(Boolean).length") === 1, 30000, "host sees the friend");
    await until(() => /Your host picked a PvP match/.test(B.ev("document.getElementById('lobbyBody').textContent")), 15000, "friend sees the match");
    check("the friend sees the duel's rules", /Visitor Pass 20g/.test(B.ev("document.getElementById('lobbyBody').textContent")));
    A.ev("window.__RB.seed = " + SEED);
    lobbyBtn(A, /^Start/);
    const two = [A, B];
    await until(() => two.every((P) => rs(P, "RS.on && !!RS.mw && RS.n === 2")), 30000, "duel on");

    RECD.on(two); hitWatch(two);
    /* ---------- 1. the normal opening, two runs ---------- */
    const open = J(A, "{ ws: MW.ws.length, me: RS.me, wid: RS.wid, ui: g.ui, kind: g.pickKind || null, n: (g.choices || []).length, doors: g.doors.map(d => d.kind === 'area' ? d.area : d.kind), practice: !!g.practice, scene: g.scene, battle: typeof Battle !== 'undefined' && !!(window.__T && window.__T.battleOn) }");
    const openB = J(B, "{ ws: MW.ws.length, me: RS.me, wid: RS.wid, ui: g.ui, n: (g.choices || []).length, doors: g.doors.map(d => d.kind === 'area' ? d.area : d.kind), scene: g.scene }");
    out.ev.opening = { host: open, friend: openB };
    check("two runs, one per player, each phone in its own", open.ws === 2 && openB.ws === 2 && open.wid === 0 && openB.wid === 1 && open.me === 0 && openB.me === 1);
    check("both start at the campaign crossroads with the Inspiration offered", open.scene === "hub" && openB.scene === "hub" && open.ui === "pick" && openB.ui === "pick" && open.n === 3 && !open.practice);
    check("both runs offer the same opening doors", JSON.stringify(open.doors) === JSON.stringify(openB.doors) && open.doors.indexOf("crawl") >= 0, open.doors);
    await medic(two, [0, 1]);
    /* Round 6 test aid (tests/mw-lab.cjs guard): the host's hero cannot fall while its pilot earns and buys the Visitor Pass; off before the invasion */
    const g1 = await guard(two, [0, 1], "duel 1: host shops for the Visitor Pass");   /* Round 8: the friend too, until the pass is bought: unguarded, the friend fell to the Room at step 4300 of one run and ended the match (kept). Both are off before the injury, the invasion and the hit */
    const pa = pilot(A, { pick: 0, route: "swarm", buy: 0, price: 20, holdAfterBuy: true, rewards: ["gold", "charm", "bless", "level"] });
    const pb = pilot(B, { pick: 1, route: "crawl", buy: -1, rewards: ["bless", "level", "heart"] });
    pilots.push(pa, pb);
    await untilPlay(two, () => { const a = pa.st.last, b = pb.st.last; return a && b && a.scene !== "hub" && b.scene !== "hub"; }, 60000, "both through a door");
    await sleep(1500);
    let r = await at(two, null, WORLD, "routes");
    out.ev.routes = r.recs[0];
    const w0 = r.recs[0] && r.recs[0][0] && JSON.parse(r.recs[0][0]), w1 = r.recs[0] && r.recs[0][1] && JSON.parse(r.recs[0][1]);
    check("both clients agree on both runs", r.same, r.recs);
    check("different routes: the host in Mothlight Hollow, the friend in the Crawl", w0 && w1 && w0.scene === "area" && w0.area === "swarm" && w1.scene === "room", [w0 && w0.scene, w0 && w0.area, w1 && w1.scene]);
    check("different Inspirations", w0 && w1 && w0.insp && w1.insp && w0.insp !== w1.insp, [w0 && w0.insp, w1 && w1.insp]);
    check("the host's room has enemies; the friend's zone has its own", w0 && w1 && w0.en.length > 0 && w1.en.length > 0);
    /* a non-Crawl zone with its own mechanics: Mothlight Hollow's swarm, its gems and its room rule, the same on both clients */
    await sleep(12000);
    r = await at(two, 0, "{ area: g.area, rule: AREAS.swarm.rooms[g.ad.kind] ? AREAS.swarm.rooms[g.ad.kind].rule : null, types: [...new Set(g.enemies.filter(e => !e.dead).map(e => e.type))], alive: g.enemies.filter(e => !e.dead).length, gems: (g.ad.gems || []).length, sched: !!g.ad.sched, lane: g.ad.lane || null }", "swarm");
    const sw = r.recs[0] && r.recs[0][0] && JSON.parse(r.recs[0][0]);
    out.ev.swarm = sw;
    check("Mothlight Hollow runs its own rules on both clients: the growing swarm, its gems and the room's goal", r.same && sw && sw.area === "swarm" && /Survive|Collect|hoarder/i.test(sw.rule || "") && sw.types.length > 0 && sw.types.every((t) => /^sw_/.test(t)) && sw.sched, sw);

    if (process.env.DIAG) {
      for (let i = 0; i < +process.env.DIAG; i++) {
        await sleep(2000);
        const t1 = Date.now();
        const row = two.map((P) => J(P, "[RS.f, MW.ok, MW.lo, RS.rolls | 0, RS.desync | 0, g.scene, g.ui, Math.round(g.gold), RS.lp && Math.round(RS.lp.hp), RS.err || '']"));
        console.log(new Date().toISOString().slice(14, 19), JSON.stringify(row), "ev ms", Date.now() - t1, "pilots", JSON.stringify([pa.st.uis, pa.st.buys, pa.st.shops, pa.plan.bought, pa.st.trail]), i % 5 === 4 && process.env.DUMP ? JSON.stringify([pa.st.last, pb.st.last, J(A, "{kind: g.kind, done: g.roomDone, won: g.roomWon, exitOpen: g.exitOpen, outT: g.outT, waveIdx: g.waveIdx, waves: g.waves && g.waves.length, roomT: g.roomT, enAll: g.enemies.map(e => [e.type, e.dead, e.off, e.spawnT, Math.round(e.hp)])}"), J(B, "{kind: g.kind, ar: g.areaRoom, done: g.roomDone, exitOpen: g.exitOpen, ad: g.ad && Object.keys(g.ad).slice(0, 20), enAll: g.enemies.length}")]).slice(0, 2500) : "");
      }
      throw Error("diag done");
    }
    /* ---------- 2. the host plays rooms, earns gold and buys a Visitor Pass in the hub shop ---------- */
    const t0 = Date.now();
    await untilPlay(two, () => pa.plan.bought || (pa.st.last && pa.st.last.out), 600000, "host buys a Visitor Pass");
    out.ev.earnSec = Math.round((Date.now() - t0) / 1000);
    r = await at(two, null, WORLD, "after the buy");
    const b0 = JSON.parse(r.recs[0][0]), b1 = JSON.parse(r.recs[0][1]);
    out.ev.afterBuy = { host: b0, friend: b1 };
    check("both clients agree after the buy", r.same);
    check("the pass is in the host's bag", b0.heroes.find((h) => h[0] === 0)[4] === "1000", b0.heroes);
    check("each run keeps its own wallet: the host paid from their run only", typeof b0.gold === "number" && typeof b1.gold === "number" && b0.heroes.find((h) => h[0] === 0)[4] === "1000" && b1.heroes.every((h) => h[4] === "0000"), [b0.gold, b1.gold]);
    out.ev.builds = { host: [b0.insp, b0.fams, b0.charms], friend: [b1.insp, b1.fams, b1.charms] };
    const goldHome = b0.gold;

    /* regression: campaign PvP never starts practice or the old wave battle, and nothing forces a showdown after 180 seconds */
    await untilPlay(two, () => two.every((P) => rs(P, "RS.f") > 185 * 60), 240000, "more than 3 minutes of play");
    const reg = two.map((P) => J(P, "{ sec: Math.round(RS.f / 60), fin: !!MW.fin, final: !!g.mwFinal, res: !!MW.res, practice: !!g.practice, watch: window.__watch }"));
    out.ev.regression = reg;
    check("no practice, no old wave battle and no 180-second showdown after more than 3 minutes of play", reg.every((x) => x.sec > 180 && !x.fin && !x.final && !x.res && !x.practice && x.watch && x.watch.practice === 0 && x.watch.battle === 0), reg);

    /* ---------- 3. the invasion: into the friend's fight once the friend has hurt an enemy ---------- */
    pa.plan.hold = true;
    await untilPlay(two, () => pa.st.last && !pa.st.last.ui && pa.st.last.home && pa.st.last.trans <= 0, 60000, "host free to invade");
    out.ev.guard1 = { on: g1.on, off: await g1.off() };
    pa.plan.hold = true;
    /* Round 6: while waiting, a friend pilot that stands in a cleared room with no way to its door for 40 s is moved in front of that
       door at one step of the shared simulation (mw-lab doorAid, recorded in the evidence); everything after is the pilot's and the game's */
    out.ev.doorAid = [];
    /* the friend pauses as soon as an enemy is seen hurt; it counts when two settled steps show the same one, hurt and alive, on both clients */
    const inj = await hurtFoe(two, 1, B, pb, { tick: () => { out.ev.doorAid = doorAid(two, 1, B, pb).slice(); } });
    if (out.ev.doorAid.length) log("TEST AID: the friend's pilot was moved in front of its room's door", JSON.stringify(out.ev.doorAid));
    out.ev.injury = inj; const foe = inj.foe;
    for (const t of inj.list) console.log("note: hurt enemy, try " + t.n + ": " + JSON.stringify(t));
    check("before the invasion the friend's run holds an enemy the friend has hurt, the same one, alive and hurt, at two settled steps on both clients (" + (foe ? foe.type + " " + foe.id + ", " + Math.round(foe.hp * 10) / 10 + " of " + Math.round(foe.max * 10) / 10 + " at step " + foe.f : "none") + "; tries " + inj.list.length + ")", !!foe, inj.list);
    const fw = foe ? foeWatch(two, 1, foe.id) : null;
    // The guest can be ahead. Arm both observers before the host can send
    // the visitor. The next local input is indexed by the host's known count.
    if (fw) await until(() => rs(A, "RS.known[0]") >= fw.from, 10000, "host reaches the injury recorder");
    const ib = hudBtn(A, "V,1,0");
    check("the host has an Invade button for the friend's run", !!ib && !ib.disabled, hud(A));
    const f0 = rs(A, "RS.known[0]");
    if (ib) ib.click();
    await until(() => rs(A, "RS.wid") === 1 && rs(A, "RS.lp && RS.lp.mwH === 0 && !RS.lp.mwOut"), 30000, "host arrives in the friend's run");
    await until(() => rs(B, "!!(g.mwWarn && g.mwWarn.s === 0)") || /invaded with a Visitor Pass/.test(hud(B)), 10000, "friend warned");
    check("the friend is warned (banner and match bar)", /invaded with a Visitor Pass/.test(hud(B)) || rs(B, "!!g.mwWarn"), hud(B));
    out.ev.warn = { banner: B.ev("document.getElementById('bt').textContent"), hud: hud(B) };
    r = await at(two, 1, WORLD, "during the invasion");
    const v = r.recs[0] && JSON.parse(r.recs[0][1]);
    out.ev.duringInvasion = { host: r.recs[0], friend: r.recs[1] };
    check("both clients show the same run during the invasion", r.same, r.recs);
    /* the same enemy at every step from before the entry to this sample: never gone, never another kind, never healed, and at the entry step itself
       unchanged by the entry (the step before, the step after) */
    const arrivals = two.map(P => J(P, "MW.ev.filter(e => e.t === 'a' && e.s === 0 && e.w === 1 && e.k === 0 && e.f > " + f0 + " && e.f < MW.ok).map(e => e.f)"));
    const agreed = arrivals.every(a => a.length === 1 && a[0] === arrivals[0][0]);
    const entry = J(A, "RS.T.xfer()").filter(n => n.seat === 0 && n.from === 0 && n.to === 1 && n.kind === "v" && n.f >= f0).map(n => [n.ph, n.f]);
    const rowsF = fw ? fw.rows(r.F) : [[], []], R0 = rowsF[0];
    const okFoe = fw && R0.length > 0 && JSON.stringify(rowsF[0]) === JSON.stringify(rowsF[1]) && R0.every(([f, e], i) => e && e[0] === foe.id && e[1] === foe.type && !e[3] && e[2] > 0 && e[2] <= (i ? R0[i - 1][1] ? R0[i - 1][1][2] : -1 : foe.hp) + 1e-9 && (!i || f === R0[i - 1][0] + 1));
    const arr = agreed && entry.find(n => n[0] === "arrive" && n[1] === arrivals[0][0]), around = arr ? R0.filter(([f]) => Math.abs(f - arr[1]) <= 1) : [];
    out.ev.foeAcross = { foe, entry, arrivals, f0, watchFrom: fw && fw.from, steps: R0.length, first: R0[0], last: R0[R0.length - 1], around };
    check("the enemy the friend hurt is the same one across the entry, at every step on both clients, hurt and never healed (" + R0.length + " steps" + (around.length ? ", health " + around.map(([, e]) => e && Math.round(e[2] * 10) / 10).join(" > ") + " around the entry at step " + arr[1] : "") + ")", okFoe && around.length === 3 && v && v.en.some((e) => e[0] === foe.id && e[1] === foe.type && e[2] <= Math.round(foe.hp * 10) / 10 && e[2] > 0), { foe, around, first: R0[0], last: R0.slice(-3), now: v && v.en });
    check("the host stands in the friend's run as a visitor with the pass used", v && v.heroes.some((h) => h[0] === 0 && h[1] === 0 && h[4] === "0000"), v && v.heroes);
    check("the host's own run is frozen while nobody is there", rs(A, "MW.ws[0].fz") && rs(B, "MW.ws[0].fz"));
    pb.plan.stay = false; pb.plan.hold = false;
    /* one blow by the host (seat 0) on the friend (seat 1), confirmed and alike on both clients, that cost the friend health of their own */
    const gone = () => two.some((P) => rs(P, "RS.fin")) || J(A, "(() => { for (const e of MW.ev) if (e.t === 'x') return true; return false; })()");
    out.ev.topUp = await topUp(two, [1]); log("TEST AID: the friend healed to their own full health before the hit " + JSON.stringify(out.ev.topUp));
    const LB = await landBlow(two, A, pa, { a: 0, b: 1, after: f0 }, { gone, what: "the host hurts the friend" }), AH = LB.hit;
    out.ev.blowTries = LB.tries; if (LB.tries.length > 1) console.log("note: blows that were not confirmed at first, kept: " + JSON.stringify(LB.tries));
    const guards = J(A, "window.__guard || []"); out.ev.hit = AH || { none: true, last: agreedHit.last }; out.ev.guardsAtHit = guards;
    check("the host's blow hurts the friend, unguarded: attacker, target, step, health and both clients agree" + (AH ? " (seat " + AH.hit.a + " on seat " + AH.hit.b + ", " + AH.hit.src + ", step " + AH.hit.f + ", confirmed " + AH.confirmed.join("/") + ", " + AH.hit.hp0 + " to " + AH.hit.hp1 + " of " + AH.hit.max + ")" : ""),
      !!AH && AH.loss > 0 && AH.hit.w === 1 && AH.confirmed.every((c) => c >= AH.hit.f) && guards.every((x) => x.off !== undefined && x.off < AH.hit.f), { hit: AH, last: agreedHit.last, guards });
    check("the friend is still standing after the first blows (an early fall ends the Duel here and fails the run)", !gone(), two.map((P) => J(P, "g.ps.filter(q => q.seat >= 0).map(q => [q.seat, q.hp, q.mwOut || (q.dead ? 'dead' : '')])")));
    if (gone()) throw Error("the friend fell before the retreat: the rest of the Duel was not tested");
    r = await at(two, 1, WORLD, "after a hit");
    const h1 = JSON.parse(r.recs[0][1]);
    check("both clients show the same run after the blow, with the match's own damage count at least the blow's", r.same && h1.pvp >= AH.loss, [h1.pvp, h1.heroes]);
    out.ev.pvpHits = h1.pvp;

    /* ---------- 4. the retreat ---------- */
    await sleep(300);
    const rb = hudBtn(A, "R,0,0");
    check("the host has a Retreat button", !!rb && !rb.disabled, hud(A));
    /* Audit 3 A3-10: P1's health in their home run, one entry per step before the step plays, on both clients, from now on (to match every
       later change to a cause: a status tick, a hit, or the medic test aid) */
    for (const P of two) P.ev(`(() => { const A = window.__RB.atF = window.__RB.atF || {}; window.__tr = new Map();
      for (let f = window.__RS.f + 1; f < window.__RS.f + 1500; f++) { const prev = A[f], fr = f; A[f] = () => { if (prev) prev(); if ((g.mwW | 0) !== 0) return; const q = g.ps.find(h => h.seat === 0);
        if (q) window.__tr.set(fr, [q.hp, q.iframe || 0, q.burn || 0, q.burnTick || 0, q.burnT || 0, q.shock || 0, q.shockTick || 0, q.shockT || 0, q.burnD, q.shockD, !!q.mwOut, !!q.dead, q.maxHp]); }; } })()`);
    if (rb) rb.click();
    await until(() => rs(A, "RS.wid") === 0 && rs(A, "RS.lp && RS.lp.mwH === 0 && !RS.lp.mwOut"), 30000, "host home again");
    const sent = J(A, "MW.pend.filter(e => e.k === 'h' && e.seat === 0).map(e => [e.f, e.b.st.hp, e.b.bag.join('')])");
    r = await at(two, null, WORLD, "after the retreat");
    const h0 = JSON.parse(r.recs[0][0]), f1 = JSON.parse(r.recs[0][1]);
    out.ev.afterRetreat = { home: h0, friendRun: f1, sent };
    check("both clients agree after the retreat", r.same);
    const me0 = h0.heroes.find((h) => h[0] === 0);
    check("the host is home with the ticket still spent", me0 && me0[4] === "0000" && !me0[3], me0);
    /* Audit 3 A3-10: the transfer compared at one moment: the departure payload as made (mwSend) and the hero as put down at home, before any
       step there (mwArrive), on both clients. The old comparison (home health some 60 steps later against the payload) is kept as a note */
    const xf = two.map((P) => J(P, "RS.T.xfer()").filter((n) => n.seat === 0 && n.from === 1 && n.to === 0));
    const pair = (L) => { const s = L.filter((n) => n.ph === "send").pop(), a = s && L.find((n) => n.ph === "arrive" && n.f === s.f + 1); return { s, a }; };
    const X = xf.map(pair), XK = ["burn", "burnT", "burnTick", "burnD", "shock", "shockT", "shockTick", "shockD"];
    out.ev.transfer = X;
    check("A3-10: the retreat's arrival, put down at home, equals its departure exactly (health, statuses with their carried amounts, wallet, bag), one step apart, and both clients hold the same two notes",
      X.every(({ s, a }) => s && a && a.hp === s.hp && XK.every((k) => JSON.stringify(s.st[k]) === JSON.stringify(a.st[k])) && a.gold === s.gold && a.bag === s.bag) && JSON.stringify(X[0]) === JSON.stringify(X[1]), X);
    const oldDiff = sent.length ? Math.round((me0[2] - Math.round(sent[sent.length - 1][1] * 10) / 10) * 10) / 10 : null;
    out.ev.oldComparison = { homeLater: me0 && me0[2], payload: sent.length && sent[sent.length - 1][1], diff: oldDiff, step: r.F };
    console.log("note: the old comparison, kept visible: home health at step " + r.F + " is " + (me0 && me0[2]) + " against the payload's " + (sent.length && sent[sent.length - 1][1]) + " (difference " + oldDiff + "); every change in between is matched below");
    /* every change of P1's health from the arrival to the step the old comparison read, on both clients, matched to a status tick (as it
       lands: the carried amount through the hero damage rule), a hit (invulnerability restarted) or the medic test aid (a heal to full on its
       step, below half health) */
    const recon = two.map((P) => {
      const a = pair(J(P, "RS.T.xfer()").filter((n) => n.seat === 0 && n.from === 1 && n.to === 0)).a;
      if (!a) return { ok: false, why: "no arrival note" };
      const m = J(P, "withP(g.ps.find(h => h.seat === 0) || g.p, () => takeMul2() * (lv('glass') ? 1.25 : 1))"), landed = (x) => (x === undefined || x === null ? NaN : Math.max(1, Math.round(x * m)));
      const med = J(P, "(window.__med || []).map(x => [x[0], x[1]])"), medAt = (fr) => med.some(([f0, seats]) => fr >= f0 && (fr - f0) % 240 === 0 && seats.indexOf(0) >= 0);
      const tr = J(P, "[...(window.__tr || new Map()).entries()]").filter(([fr]) => fr > a.f && fr <= r.F).sort((x, y) => x[0] - y[0]);
      const start = [a.hp, 0, a.st.burn || 0, a.st.burnTick || 0, a.st.burnT || 0, a.st.shock || 0, a.st.shockTick || 0, a.st.shockT || 0, a.st.burnD, a.st.shockD, false, false, a.maxHp];
      /* Testing 1 Round 6: the reader is tests/duel-attr.cjs (with its own controls). A pulse is due on a step by the game's own rule on the
         step's starting state (tick timer less the step at or below 1e-8), so the pulse that ends a status, whose timer is cleared to zero in
         the same step, is explained; Round 5's reader required the timer to go up and called that last pulse unexplained */
      return reconcile(tr, start, { dt: J(P, "STEP"), landed, medAt });
    });
    out.ev.reconcile = recon;
    check("A3-10: every change of the host's health between the arrival and the old comparison's step is a status tick, a hit or the medic test aid, on both clients", recon.every((x) => x.ok), recon);
    check("the host's wallet is the one they left with (no refund, no visit gold)", h0.gold === goldHome - 0 || h0.gold === goldHome, [goldHome, h0.gold]);
    check("the host is out of the friend's run, which keeps going", !f1.heroes.some((h) => h[0] === 0) && f1.heroes.some((h) => h[0] === 1 && !h[3]));

    /* ---------- 5. an elimination: the host buys a Bounty Notice, invades again and takes the friend out ---------- */
    const g2 = await guard(two, [0, 1], "duel 1: host shops for the Bounty Notice");   /* Round 6 test aid, off before the second invasion */
    pa.plan.hold = false; pa.plan.bought = false; pa.plan.buy = 1; pa.plan.price = 10; pa.plan.stay = false;
    await untilPlay(two, () => pa.plan.bought || (pa.st.last && pa.st.last.out), 600000, "host buys a Bounty Notice");
    pa.plan.hold = true;
    await untilPlay(two, () => pa.st.last && !pa.st.last.ui && pa.st.last.home && pa.st.last.trans <= 0, 60000, "host free to invade again");
    out.ev.guard2 = { on: g2.on, off: await g2.off() };
    await untilPlay(two, () => rs(B, "g.scene !== 'hub' && !g.ui"), 120000, "friend in a fight");
    /* the match bar redraws on its own clock after the shop closes: wait for the button rather than read it once */
    await until(() => { const x = tkBtn(A, 1, 1, 1); return !!x && !x.disabled; }, 30000, "host's Bounty button").catch(() => null);
    const ib2 = tkBtn(A, 1, 1, 1);
    check("the host can use the Bounty Notice on the friend's run", !!ib2 && !ib2.disabled, hud(A));
    if (ib2) ib2.click();
    await until(() => rs(A, "RS.wid") === 1, 30000, "host in the friend's run again");
    await medic(two, [0]);
    pb.plan.hold = true;   // the friend stops fighting back
    pa.plan.hold = false; pa.plan.hunt = true;
    await untilPlay(two, () => rs(A, "RS.fin") && rs(B, "RS.fin"), 180000, "the match is decided");
    const res = two.map((P) => ({ title: P.ev("document.getElementById('rTitle').textContent"), lines: P.ev("document.getElementById('rLines').textContent"), win: rs(P, "MW.res && MW.res.win") }));
    out.ev.result = res;
    check("both clients agree the host won", res[0].win === 0 && res[1].win === 0 && /You win the duel/.test(res[0].title) && /Blue wins the duel/.test(res[1].title), res);
    check("the result says PvP awards no shards", /no shards/.test(res[0].lines));
    check("no out of sync", two.every((P) => (rs(P, "RS.desync") | 0) === 0), two.map((P) => [rs(P, "RS.desync"), rs(P, "RS.err"), J(P, "RS.errAt || null")]));
    for (const p of pilots.splice(0)) await p.end();
    /* back to the lobby */
    RECD.off();
    const lb = [...A.w.document.querySelectorAll("button")].find((b) => /lobby/i.test(b.textContent) && b.offsetParent !== undefined);
    out.ev.backBtn = lb && lb.textContent;
    A.ev("toMenu()"); B.ev("toMenu()");
    A.close(); B.close(); pages.splice(0);

    /* ---------- the other way round: the friend hosts, the old host invades and is taken out ---------- */
    const C = await host(file, "host2");
    pages.push(C);
    const D2 = await join(file, "friend2", C.ev("window.__NET.S.code"));
    pages.push(D2);
    await until(() => C.ev("window.__NET.S.gs.filter(Boolean).length") === 1, 30000, "host2 sees friend2");
    C.ev("window.__RB.seed = " + SEED);
    lobbyBtn(C, /^Start/);
    const two2 = [C, D2];
    await until(() => two2.every((P) => rs(P, "RS.on && !!RS.mw")), 30000, "duel 2 on");
    RECD.on(two2); hitWatch(two2);
    await medic(two2, [0, 1]);
    const g3 = await guard(two2, [1], "duel 2: the guest shops for the Bounty Notice");   /* Round 6 test aid, off before the guest invades */
    const pc = pilot(C, { pick: 2, route: "crawl", buy: -1, rewards: ["bless", "level", "heart"] });
    const pd = pilot(D2, { pick: 0, route: "swarm", buy: 1, price: 10, holdAfterBuy: true, rewards: ["gold", "charm", "bless", "level"] });
    pilots.push(pc, pd);
    await untilPlay(two2, () => pd.plan.bought || (pd.st.last && pd.st.last.out), 600000, "the guest buys a Bounty Notice");
    pd.plan.hold = true;
    await untilPlay(two2, () => pd.st.last && !pd.st.last.ui && pd.st.last.home && pd.st.last.trans <= 0, 60000, "guest free to invade");
    out.ev.guard3 = { on: g3.on, off: await g3.off() };
    await untilPlay(two2, () => rs(C, "g.scene !== 'hub' && !g.ui"), 120000, "host2 in a fight");
    await until(() => { const x = tkBtn(D2, 0, 1, 0); return !!x && !x.disabled; }, 30000, "guest's Bounty button").catch(() => null);
    const gb = tkBtn(D2, 0, 1, 0);
    check("the guest can invade the room host's run", !!gb && !gb.disabled, hud(D2));
    if (gb) gb.click();
    await until(() => rs(D2, "RS.wid") === 0, 30000, "guest in the host's run");
    await until(() => rs(C, "!!g.mwWarn"), 10000, "host2 warned");
    check("the room host is warned", rs(C, "!!g.mwWarn"));
    await medic(two2, [0]);
    pd.plan.hold = true;   // the invader stands still; the defender fights it
    pc.plan.hunt = true;
    await untilPlay(two2, () => rs(C, "RS.fin") && rs(D2, "RS.fin"), 180000, "duel 2 decided");
    const res2 = two2.map((P) => ({ title: P.ev("document.getElementById('rTitle').textContent"), win: rs(P, "MW.res && MW.res.win") }));
    out.ev.result2 = res2;
    check("the invader's death is final: both clients agree the room host won", res2[0].win === 0 && res2[1].win === 0 && /You win the duel/.test(res2[0].title), res2);
    check("no out of sync (duel 2)", two2.every((P) => (rs(P, "RS.desync") | 0) === 0), two2.map((P) => [rs(P, "RS.desync"), rs(P, "RS.err"), J(P, "RS.errAt || null")]));
  } catch (e) {
    out.errors.push("threw " + e.message.split("\n")[0].slice(0, 4000));
    { const s = { threw: e.message.split("\n")[0].slice(0, 300), at: RECD.take(pages, pilots) }; out.failAt.push(s); console.log("snapshot at the stop " + JSON.stringify(s).slice(0, 6000)); }
    for (const p of pilots) out.notes.push(JSON.stringify({ plan: p.plan, esc: p.st.esc | 0, trail: (p.st.trail || []).slice(-6), last: p.st.last, picks: p.st.picks, buys: p.st.buys, uis: p.st.uis }).slice(0, 900));
    for (const P of pages) try { out.notes.push(P.label + " " + JSON.stringify(J(P, "{ f: RS.f, ok: MW.ok, wid: RS.wid, err: RS.err, desync: RS.desync, scene: g.scene, ui: g.ui, gold: g.gold, hud: (document.getElementById('mwHud')||{}).textContent }"))); } catch (e2) { /* closed */ }
    /* Testing 1 Round 5 (BBI-Testing-1-Round-4-Retest.md, "Duel invasion timing"): the failed runs' logs had no finish flags or titles, so
       a timeout could not be attributed. On any failure every page now records, in the run's evidence file: the step, the settled and
       confirmed steps, each seat's known input, the match's finish state and result, the result screen and its title, where the page's
       own hero is and its health, every hero's run, health and status, and the network link counters. Diagnostics only: no assertion
       or deadline changed */
    out.failState = pages.map((P) => { try { return Object.assign({ label: P.label, errors: P.errors.length }, J(P, `{ f: RS.f, ok: MW.ok, lo: MW.lo, conf: RS.T.conf(), known: Array.from(RS.known), on: !!RS.on, fin: !!RS.fin,
      res: MW.res ? { win: MW.res.win, at: MW.res.at, out: [...MW.res.out.entries()] } : null, wsFin: MW.ws.map(W => !!W.fin), wid: RS.wid, me: RS.me, desync: RS.desync | 0, err: RS.err || '',
      title: document.getElementById('rTitle').textContent, shown: !document.getElementById('result').classList.contains('hidden'), scene: g.scene, area: g.area || null, ui: g.ui || null, trans: g.trans || 0,
      hp: g.p ? [Math.round(g.p.hp), g.p.maxHp, !!g.p.dead, g.p.mwOut || ''] : null, heroes: g.ps.filter(q => q.seat >= 0).map(q => [q.seat, q.mwH, Math.round(q.hp), q.mwOut || (q.dead ? 'dead' : '')]),
      bag: g.p && g.p.mwBag ? g.p.mwBag.join('') : null, gold: g.gold, visit: !!(g.p && g.p.mwVisit) }`)); } catch (e2) { return { label: P.label, closed: String(e2).slice(0, 120) }; } });
    out.failNet = linkStats();
    for (const x of out.failState) console.log("state at the failure " + JSON.stringify(x).slice(0, 1500));
  }
  RECD.off();
  for (const p of pilots) await p.end();
  await sleep(300);
  { const nr = NETP.report(); console.log("network links: " + JSON.stringify(nr.stats)); check("network profile " + JSON.stringify(NETP.o) + " in force on every link the test used (no traffic on the default link; simulated losses " + Object.values(nr.stats).reduce((a, x) => a + x.lost, 0) + ")", nr.ok, nr); }
  for (const P of pages) for (const e of P.errors) out.errors.push(P.label + ": " + String(e).split("\n").slice(0, 3).join(" | "));
  const ok = !out.errors.length && out.checks.length && out.checks.every((c) => c.ok);
  for (const c of out.checks) console.log((c.ok ? "ok   " : "FAIL ") + c.name + (c.ok || c.info === undefined ? "" : " " + JSON.stringify(c.info).slice(0, 700)));
  console.log(ok ? "ALL OK" : "FAILED", JSON.stringify({ errors: out.errors, notes: out.notes }));
  require("fs").writeFileSync(process.env.EVIDENCE || "/tmp/duel-evidence.json", JSON.stringify(out, null, 1));
  for (const P of pages) try { P.close(); } catch (e) { /* closed */ }
  process.exit(ok ? 0 : 1);
})();
