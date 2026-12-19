// Invasion edge cases with independent browsers (runtime-59-sort.md, group 1): 02.36, 02.37, 02.38, 02.39, 02.40 (browser sample),
// 02.41. Each player is its own Chromium process with WebGL (tests/rt/lab.cjs), joined by room code, bots off. Ticket buttons, invasions
// and retreats are the game's own HUD buttons (a real click) or the same command the button sends (RS.cq), from that player's browser.
// Test aids, labelled in the output: a scripted step (the same simulation step on every browser, inside the shared simulation) puts a
// run at the Belfry Keeper, gives a hero a ticket instead of earning and buying one, kills a boss or knocks out a hero; the lab link
// shim cuts or delays WebRTC sends. Same-step edge cases (B6) need the scripted step; everything else comes from real inputs.
//   02.36 Boss death during transfer: the defender's run is won (endRun, as a final boss dying) on a set step while the visitor's own
//         browser sends Invade 14, 4 and 1 steps before it and 6 after: every browser agrees, a visit that lands before the win is
//         accepted (pass spent once, sent home when the run ends), one that lands as or after it is turned away (pass kept).
//   02.39 Pickups and payouts on every browser after a visit with a 5 s link cut (replay) and a retreat: no visitor gold, pass spent once.
//   02.41 A 12 s link cut mid-visit: both screens say who they wait for, nobody is dropped, both carry on in step, retreat brings the
//         visitor home on both.
//   02.40 Browser sample: in a Drum Vaults room, a Visitor Pass visitor is ignored by the monsters and a Bounty Notice visitor is
//         fought by them, the same on both browsers (the full 8 zones x 4 tickets loop is jsdom, tests/rt/a-allegiance.cjs).
//   02.37 3-way: two visitors in one defender's run; the defender falls to them; every browser: defender out, both visitors home.
//   02.38 3-way, same step (scripted): a visitor's retreat and its knock-out on one step; and two heroes knocked out on one step.
// Run: NODE_PATH=... CHROMIUM_PATH=... node tests/rt/b-invasion.cjs <outdir> [commit] [parts: duel,three]
"use strict";
const { lab, sleep } = require("./lab.cjs");
const OUT = process.argv[2] || "/tmp/rt-inv", COMMIT = process.argv[3] || null, PARTS = (process.argv[4] || "duel,three").split(",");
const WHO = "JSON.stringify({ who: RS.T.mwWho().map(x => x.w), wid: RS.wid, out: [...RS.T.mwState().out.keys()], desync: RS.desync | 0, err: RS.err || '', drop: RS.dropF.map(x => x === Infinity ? 'in' : x) })";

(async () => {
  const L = await lab({ out: OUT, commit: COMMIT });
  const { check, note, rs, J, until, at, shot, ev } = L;
  const who = async (P) => JSON.parse(await ev(P, "(()=>{const RS=window.__RS;return " + WHO + "})()"));
  const bag = (P, seat) => J(P, `(() => { const r = []; for (const W of MW.ws) { const h = RS.T.peek(W.i, () => { const q = g.ps.find(q => q.seat === ${seat}); return q ? (q.mwBag || []).join('') : null; }); if (h !== null) r.push(h); } return r; })()`).catch(() => null);
  /* a scripted step in one run on every browser: code runs in that run's simulation at one shared step */
  const script = async (pages, world, code, tag, ahead = 60) => {
    const F = Math.ceil(((await L.frame(pages)) + ahead) / 4) * 4;
    await L.atF(pages, F, `if ((g.mwW | 0) === ${world}) { ${code} }`);
    await until(async () => (await Promise.all(pages.map((P) => L.settled(P)))).every((x) => x > F + 4), 60000, tag + " settle");
    return F;
  };
  async function match(n, modeRe, seed, labels) {
    const R = await L.room(n, modeRe, { labels });
    await R.start(seed);
    /* the opening Inspiration: each pilot answers it on its own screen, then stands still in the crossroads */
    for (let i = 0; i < n; i++) await L.pilot(R.pages[i], { pick: i % 3, stay: true, buy: -1 });
    await until(async () => (await Promise.all(R.pages.map((P) => rs(P, "!g.ui && g.scene === 'hub'")))).every(Boolean), 60000, "opening picks done");
    await sleep(1000);
    return R.pages;
  }
  const KEEPER = "g.queue = []; g.ui = null; g.areasDone = []; enterBoss(); g.countT = 0;";
  const GIVE = (seat, k) => `{ const q = g.ps.find(h => h.seat === ${seat}); if (q) q.mwBag[${k}] = (q.mwBag[${k}] | 0) + 1; }`;
  const REC = `({ w: g.mwW | 0, mode: g.mode, scene: g.scene, end: g.mwEnd || null, fz: !!g.mwFz, gold: g.gold, boss: (() => { const b = boss(); return b ? [b.dead, Math.round(b.hp)] : null; })(),
    heroes: g.ps.filter(q => q.seat >= 0).map(q => [q.seat, q.mwH, Math.round(q.hp), q.mwOut || (q.dead ? 'dead' : ''), (q.mwBag || []).join(''), q.mwT, !!q.mpIg]) })`;
  /* every run's record at one settled step (each run writes its own while it is simulated), plus where everyone is */
  const allRec = async (pages, tag) => {
    const r = await at(pages, null, REC, tag);
    const ws = r.recs[0] ? Object.keys(r.recs[0]).sort().map((k) => JSON.parse(r.recs[0][k])) : null;
    const W = await who(pages[0]);
    return { same: r.same, rec: ws ? { ws, who: W.who } : null, recs: r.recs };
  };

  try {
    if (PARTS.includes("duel")) {
      /* ================= 02.36 a: the boss dies the step before the visitor lands ================= */
      /* the Invade command comes from the guest's own browser (RS.cq, what its button sends), pushed by a hook on the guest page only at
         its step F - k; the Keeper dies on step F in the host's run on every browser. k varies so the landing falls before and after */
      const trials = [];
      for (const k of [14, 4, 1, -6]) {
        L.section("02.36 k=" + k);
        const pages = await match(2, /Match: Duel/, 1100 + k * 7 + 70, ["H36k" + k, "G36k" + k]);
        const [H, G] = pages;
        L.aid("scripted step: the guest is given a Visitor Pass (instead of earning 20 gold and buying it); on a chosen step the host's run is won (endRun(true), the game's own ending, as tests/invasions.cjs does for a final boss dying)");
        await script(pages, 1, GIVE(1, 0), "give pass");
        await G.evaluate(() => window.__pilot.stop());
        const F = Math.ceil(((await L.frame(pages)) + 120) / 4) * 4;
        await L.atF(pages, F, `if ((g.mwW | 0) === 0 && g.mode === 'play') { endRun(true); window.__wonF = ${F}; }`);
        await L.ev(G, `(() => { const A = window.__RB.atF = window.__RB.atF || {}, X = ${F - k}, prev = A[X]; A[X] = () => { if (prev) prev(); if (!window.__sent) { window.__sent = window.__RS.f; window.__RS.cq.push(['V', 0, 0]); } }; })()`);
        await until(async () => (await Promise.all(pages.map((P) => L.settled(P)))).every((x) => x > F + 240), 60000, "settle");
        const r = await allRec(pages, "after");
        const evs = await Promise.all(pages.map((P) => J(P, "MW.ev.filter(e => e.s === 1 || e.w === 0).map(e => [e.f, e.t, e.s, e.w, e.k])")));
        const b1 = await bag(G, 1), W = await who(G);
        const arrive = evs[0].find((e) => e[1] === "a" && e[2] === 1 && e[3] === 0), won = evs[0].find((e) => e[1] === "d" && e[2] === 0);
        const t = { k, F, sentAt: await L.ev(G, "window.__sent"), arriveF: arrive ? arrive[0] : null, hostDoneF: won ? won[0] : null, bag: b1, who: W.who, out: W.out, same: r.same && JSON.stringify(evs[0]) === JSON.stringify(evs[1]) };
        trials.push(t);
        note("02.36 k=" + k, t);
        check("02.36", "k=" + k + ": both browsers agree on both runs and every event", t.same, t);
        check("02.36", "k=" + k + ": the guest ends at home in its own run, alive", W.who[1] === 1 && !W.out.includes(1), W);
        check("02.36", "k=" + k + ": " + (arrive ? "the visit landed before the run was won: the pass is spent once" : "the visit landed as or after the run was won: it is turned away and the pass is kept"),
          b1 && (arrive ? b1[0] === "0000" : b1[0] === "1000"), t);
        await shot(G, "02.36-k" + k + "-guest"); await shot(H, "02.36-k" + k + "-host");
        const h = await L.health(pages);
        check("02.36", "k=" + k + ": no desync, no error, no page error", L.healthy(h), h);
        await L.closeAll();
      }
      check("02.36", "the trials put the landing on both sides of the boss death (at least one visit accepted and one turned away)", trials.some((t) => t.arriveF !== null) && trials.some((t) => t.arriveF === null), trials.map((t) => [t.k, t.arriveF, t.hostDoneF, t.bag && t.bag[0]]));

      /* ================= 02.39, 02.41, 02.40: one Duel, visits with link cuts ================= */
      L.section("02.39 / 02.41 / 02.40 visits");
      const pages = await match(2, /Match: Duel/, 2077, ["H39", "G39"]);
      const [H, G] = pages;
      await L.medic(pages);
      L.aid("scripted step: the host's run is put in a Drum Vaults room and the guest is given a Visitor Pass and a Bounty Notice");
      await script(pages, 0, "g.ui = null; enterArea('drum', 0); g.countT = 0;", "drum room");
      await script(pages, 1, GIVE(1, 0) + GIVE(1, 1), "give tickets");
      await L.pilot(H, { pick: 0, buy: -1, rewards: ["level", "bless", "heart"] });
      await sleep(2000);
      const before = await allRec(pages, "before visit");
      const g0 = before.rec.ws[1].gold, hg0 = before.rec.ws[0].gold;
      await G.evaluate(() => window.__pilot.stop());
      const okV = await G.evaluate(() => { const b = document.querySelector('#mwHud button[data-c="V,0,0"]'); if (!b || b.disabled) return b ? 'disabled' : 'none'; b.click(); return 'clicked'; });
      await until(async () => (await who(G)).wid === 0, 30000, "guest in the host's run");
      check("02.39", "the guest invades with a real click on its HUD (Visitor Pass)", okV === "clicked", okV);
      await L.pilot(G, { pick: 1, buy: -1 });
      /* 02.40 sample: who the Drum Vaults monsters go for while a Visitor Pass visitor is in */
      await sleep(4000);
      const tg = `({ ig: (g.ps.find(q => q.seat === 1) || {}).mpIg, at: g.enemies.filter(e => !e.dead).map(e => e.tgt ? e.tgt.seat : (e.target ? e.target.seat : null)) })`;
      const tV = await at(pages, 0, tg, "targets visitor");
      note("02.40 sample, Visitor Pass: monster targets in the Drum Vaults room", tV.recs[0][0]);
      check("02.40", "Visitor Pass in a Drum Vaults room: the visitor is marked ignored by monsters, the same on both browsers", tV.same && JSON.parse(tV.recs[0][0]).ig === true, tV.recs);
      /* 02.39: a 5 s cut during the visit (lab shim), then back */
      L.aid("lab link cut: both browsers drop every WebRTC send for 5 s (02.39) and later for 12 s (02.41)");
      for (const P of pages) await L.net(P, { down: true });
      await sleep(5000);
      for (const P of pages) await L.net(P, { down: false });
      await sleep(6000);
      await G.evaluate(() => window.__pilot.stop());
      await G.evaluate(() => { const b = document.querySelector('#mwHud button[data-c="R,0,0"]'); if (b && !b.disabled) b.click(); });
      await until(async () => (await who(G)).wid === 1, 30000, "guest home");
      await sleep(1500);
      const after = await allRec(pages, "after retreat");
      const evk = await Promise.all(pages.map((P) => J(P, "MW.ev.map(e => [e.f, e.t, e.s, e.w, e.k].join(':'))")));
      const dupEv = evk[0].length - new Set(evk[0]).size;
      note("02.39 after the visit", { guestGold: [g0, after.rec.ws[1].gold], hostGold: [hg0, after.rec.ws[0].gold], guestBag: after.rec.ws[1].heroes.find((h) => h[0] === 1), dupEv });
      check("02.39", "after a visit with a 5 s link cut and a retreat, both browsers agree on both runs (gold, bags, heroes) and on every match event", after.same && JSON.stringify(evk[0]) === JSON.stringify(evk[1]), { same: after.same });
      check("02.39", "the Visitor Pass is spent exactly once and the Bounty Notice kept (bag 0100)", after.rec.ws[1].heroes.find((h) => h[0] === 1)[4] === "0100", after.rec.ws[1].heroes);
      check("02.39", "the visitor gained no gold from the visit (its run's wallet is what it left with)", after.rec.ws[1].gold === g0, [g0, after.rec.ws[1].gold]);
      check("02.39", "no match event was recorded twice after the replay", dupEv === 0, dupEv);
      /* 02.41: invade again with the Bounty Notice, then a 12 s cut */
      await sleep(1000);
      const okB = await G.evaluate(() => { const b = [...document.querySelectorAll('#mwHud button[data-c^="V,0,"]')].find((x) => /Bounty/.test(x.textContent)); if (!b || b.disabled) return b ? 'disabled' : 'none'; b.click(); return 'clicked'; });
      await until(async () => (await who(G)).wid === 0, 30000, "guest in the host's run again");
      await sleep(3000);
      const tB = await at(pages, 0, tg, "targets bounty");
      note("02.40 sample, Bounty Notice: monster targets", tB.recs[0][0]);
      check("02.40", "Bounty Notice in the same room: the visitor is not ignored by monsters (they fight it), the same on both browsers", okB === "clicked" && tB.same && JSON.parse(tB.recs[0][0]).ig === false, { okB, recs: tB.recs });
      for (const P of pages) await L.net(P, { down: true });
      await sleep(4500);
      const during = await Promise.all(pages.map(async (P) => ({ hud: (await L.hud(P)).replace(/Your bag:.*$/, "").slice(-160), drop: (await who(P)).drop })));
      check("02.41", "while the link is down both screens say who or what they are waiting for, with the seconds left", /Waiting for .* to reconnect · \d+s/.test(during[0].hud) && /Waiting for (the connection|.* to reconnect) · \d+s/.test(during[1].hud), during);
      await shot(H, "02.41-host-waiting"); await shot(G, "02.41-guest-waiting");
      await sleep(7500);
      const late = await Promise.all(pages.map(who));
      check("02.41", "12 s without a link: nobody was dropped or knocked out", late.every((x) => x.drop.join() === "in,in" && !x.out.length), late);
      for (const P of pages) await L.net(P, { down: false });
      const f0 = await L.frame(pages);
      await until(async () => (await Promise.all(pages.map((P) => L.settled(P)))).every((x) => x > f0 + 240), 60000, "carry on");
      const aft = await Promise.all(pages.map(who));
      check("02.41", "after the link is back both browsers carry on in step, the guest still in the host's run", aft.every((x) => x.who.join() === "0,0" && !x.desync && !x.err && x.drop.join() === "in,in") && aft[1].wid === 0, aft);
      await G.evaluate(() => window.__pilot.stop());
      await G.evaluate(() => { const b = document.querySelector('#mwHud button[data-c="R,0,0"]'); if (b && !b.disabled) b.click(); });
      await until(async () => (await who(G)).wid === 1, 30000, "guest home again").catch(() => null);
      const home = await allRec(pages, "home");
      check("02.41", "the retreat brings the guest home on both browsers, tickets spent once each, still in step", home.same && home.rec.who[1] === 1 && home.rec.ws[1].heroes.find((h) => h[0] === 1)[4] === "0000", home.rec && home.rec.ws[1].heroes);
      const h = await L.health(pages);
      check("02.39", "no desync, no error, no page error through the visits", L.healthy(h), h);
      await L.closeAll();
    }

    if (PARTS.includes("three") || PARTS.includes("t37")) {
      /* ================= 02.37: two visitors, the defender falls ================= */
      L.section("02.37 3-way");
      let pages = await match(3, /Match: 3-way or free-for-all/, 3101, ["P1-37", "P2-37", "P3-37"]);
      L.aid("scripted step: P2 and P3 are each given a Visitor Pass; P1's run is put in the Mothlight Hollow opening room");
      await script(pages, 1, GIVE(1, 0), "give P2"); await script(pages, 2, GIVE(2, 0), "give P3");
      /* nobody can swing in a crossroads, so P1's run is put in a fight first (the Mothlight Hollow opening room) */
      await script(pages, 0, "g.ui = null; enterArea('swarm', 0); g.countT = 0;", "P1 in a room");
      await sleep(1500);
      for (const i of [1, 2]) {
        await pages[i].evaluate(() => window.__pilot.stop());
        const okc = await pages[i].evaluate(() => { const b = document.querySelector('#mwHud button[data-c="V,0,0"]'); if (!b || b.disabled) return b ? 'disabled' : 'none'; b.click(); return 'clicked'; });
        note("P" + (i + 1) + " invade click", okc);
        await until(async () => (await who(pages[i])).wid === 0, 30000, "P" + (i + 1) + " in P1's run");
      }
      const in2 = await allRec(pages, "two visitors in");
      check("02.37", "both visitors are in P1's run, on every browser", in2.same && in2.rec.who.join() === "0,0,0", in2.rec && in2.rec.who);
      /* the visitors hunt P1, who stands still: P1 falls to real hits. Test aid: the two visitors are kept alive in P1's run (the first try lost
         P2 to the room's moths before P1 fell, which ended the match before the check could happen) */
      {
        const F0 = Math.ceil(((await L.frame(pages)) + 60) / 30) * 30;
        await L.atF(pages, F0, `window.__visMed = 1;`);
        for (const P of pages) await L.ev(P, `(() => { const A = window.__RB.atF; for (let f = ${F0}; f < ${F0} + 30 * 1200; f += 30) { const prev = A[f]; A[f] = () => { if (prev) prev(); if ((g.mwW | 0) === 0) for (const q of g.ps) if ((q.seat === 1 || q.seat === 2) && !q.dead && !q.down && q.hp < q.maxHp * 0.6) q.hp = q.maxHp; }; } })()`);
        L.aid("visitor medic: in P1's run, P2 and P3 below 60% health are put back to full every half second, at the same step on every browser");
      }
      await L.plan(pages[0], { hold: true, stay: true });
      for (const i of [1, 2]) await L.pilot(pages[i], { pick: i, hunt: true, buy: -1 });
      const fellByHits = await until(async () => (await who(pages[1])).out.includes(0), 120000, "P1 falls").then(() => true).catch(() => false);
      note("02.37 P1 fell to the visitors' own hits", fellByHits);
      if (!fellByHits) {
        /* test aid: the simple test players wear P1 down but may not land the last hit; P1 is then knocked out at one shared step in its own run,
           with both visitors still there, which is the case the check is about */
        L.aid("scripted step: after 2 minutes of the visitors' real hits, P1 is knocked out in its own run at one step on every browser, both visitors present");
        const hpNow = await J(pages[0], "(() => { const q = g.ps.find(h => h.seat === 0); return q ? Math.round(q.hp) : null; })()");
        note("02.37 P1 health after the visitors' hits", hpNow);
        const F = Math.ceil(((await L.frame(pages)) + 90) / 4) * 4;
        await L.atF(pages, F, "if ((g.mwW | 0) === 0) { const q = g.ps.find(h => h.seat === 0); if (q && !q.dead) { q.iframe = 0; q.hp = 0; g.windLeft = 0; withP(q, knockOut); } }");
        await until(async () => (await who(pages[1])).out.includes(0), 60000, "P1 out after the scripted knock-out").catch(() => null);
      }
      await sleep(3000);
      const fall = await allRec(pages, "after the fall");
      const ws = await Promise.all(pages.map(who));
      note("02.37 after P1 fell", { who: ws.map((w) => w.who), out: ws.map((w) => w.out), rec: fall.rec && fall.rec.ws.map((w) => [w.w, w.fz, w.heroes]) });
      check("02.37", "the last defender fell to the two visitors: on every browser P1 is out and both visitors are home in their own runs", ws.every((w) => w.out.includes(0) && w.who[1] === 1 && w.who[2] === 2) && fall.same, ws);
      check("02.37", "both visitors spent their pass once and are still in the match", fall.rec && [1, 2].every((s) => { const W = fall.rec.ws.find((x) => x.w === s); const q = W && W.heroes.find((h) => h[0] === s); return q && q[4] === "0000" && !q[3]; }), fall.rec && fall.rec.ws.map((w) => w.heroes));
      let h = await L.health(pages);
      check("02.37", "no desync, no error, no page error", L.healthy(h), h);
      await Promise.all(pages.map((P, i) => shot(P, "02.37-p" + (i + 1))));
      await L.closeAll();
    }
    if (PARTS.includes("three") || PARTS.includes("t38")) {
      let pages, h;
      /* ================= 02.38: same-step retreat and knock-out; two knock-outs on one step ================= */
      L.section("02.38 3-way, same step (scripted)");
      pages = await match(3, /Match: 3-way or free-for-all/, 3202, ["P1-38", "P2-38", "P3-38"]);
      L.aid("scripted step: P2 given a Visitor Pass, invades by its own click; then on one step P2's Retreat runs and P2 is knocked out");
      await script(pages, 1, GIVE(1, 0), "give P2");
      await pages[1].evaluate(() => { window.__pilot.stop(); const b = document.querySelector('#mwHud button[data-c="V,0,0"]'); if (b && !b.disabled) b.click(); });
      await until(async () => (await who(pages[1])).wid === 0, 30000, "P2 in P1's run");
      await sleep(1500);
      {
        const F = Math.ceil(((await L.frame(pages)) + 120) / 4) * 4;
        await L.atF(pages, F, "if ((g.mwW | 0) === 0) { const q = g.ps.find(h => h.seat === 1); if (q && !q.dead) { q.iframe = 0; q.hp = 0; g.windLeft = 0; withP(q, knockOut); window.__koF = " + F + "; } }");
        /* P2's Retreat from its own browser (what its button sends), pushed on its page RB_DELAY (3) steps ahead so it runs on step F */
        await L.ev(pages[1], `(() => { const A = window.__RB.atF = window.__RB.atF || {}, X = ${F - 3}, prev = A[X]; A[X] = () => { if (prev) prev(); if (!window.__sentR) { window.__sentR = window.__RS.f; window.__RS.cq.push(['R', 0, 0]); } }; })()`);
        await until(async () => (await Promise.all(pages.map((P) => L.settled(P)))).every((x) => x > F + 120), 60000, "settle");
        note("02.38 retreat pushed at P2 step / knock-out step", { sentR: await L.ev(pages[1], "window.__sentR"), F, homeEvents: await J(pages[0], "MW.pend.filter(e => e.seat === 1).map(e => [e.f, e.k, e.to])") });
      }
      await sleep(2500);
      const s1 = await allRec(pages, "after same step");
      const w1 = await Promise.all(pages.map(who));
      note("02.38 retreat and knock-out on one step", { who: w1.map((w) => w.who), out: w1.map((w) => w.out) });
      check("02.38", "a retreat and a knock-out on the same step: every browser has the same single outcome for P2", s1.same && w1.every((w) => JSON.stringify(w.out) === JSON.stringify(w1[0].out) && w.who.join() === w1[0].who.join()), w1);
      check("02.38", "the knock-out wins over the retreat on that step (P2 out, not home alive) or the retreat wins (P2 home, not out): never both, never neither", w1[0].out.includes(1) !== (w1[0].who[1] === 1 && !w1[0].out.includes(1)) || w1[0].out.includes(1), w1[0]);
      L.aid("scripted step: P1 and P3 are knocked out on the same step in their own runs");
      const pre2 = await Promise.all(pages.map(who));
      note("02.38 before the same-step knock-outs (P2 already out)", { who: pre2.map((w) => w.who), out: pre2.map((w) => w.out), fin: await Promise.all(pages.map((P) => rs(P, "!!RS.fin"))) });
      const F = Math.ceil(((await L.frame(pages)) + 90) / 4) * 4;
      await L.atF(pages, F, "for (const s of [0, 2]) if ((g.mwW | 0) === s) { const q = g.ps.find(h => h.seat === s); if (q && !q.dead) { q.iframe = 0; q.hp = 0; g.windLeft = 0; withP(q, knockOut); } }");
      await until(async () => (await Promise.all(pages.map((P) => rs(P, "!!RS.fin")))).every(Boolean), 60000, "decided").catch(() => null);
      const res = await Promise.all(pages.map((P) => ev(P, "JSON.stringify({ fin: !!window.__RS.fin, win: window.__RS.T.mw && window.__RS.T.mw.res ? window.__RS.T.mw.res.win : 'none', title: document.getElementById('rTitle').textContent })").then(JSON.parse)));
      note("02.38 result after same-step knock-outs", res);
      check("02.38", "knock-outs on one step decide the match the same way on every browser (same winner or the same draw)", res.every((x) => x.fin && x.win === res[0].win), res);
      h = await L.health(pages);
      check("02.38", "no desync, no error, no page error", L.healthy(h), h);
      await Promise.all(pages.map((P, i) => shot(P, "02.38-p" + (i + 1))));
      await L.closeAll();
    }
  } catch (e) {
    check("run", "the run finished without a test error", false, String(e && e.stack || e));
    for (const P of L.pages) { try { await shot(P, "zz-stuck-" + P.label); note("stuck " + P.label, { pilot: await L.pst(P), who: await who(P).catch(() => null) }); } catch (e2) { /* closed */ } }
  }
  const bad = await L.finish("b-invasion");
  process.exit(bad ? 1 : 0);
})();
