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
"use strict";
const path = require("path");
const file = process.env.BUILD || path.join(__dirname, "..", "index.html");
const SEED = 1022;   // this start offers the Crawl, Mothlight Hollow (swarm) and Barrage Hall
const { tkBtn, setLink, makePage, sleep, until, lobbyBtns, lobbyBtn, rs, J, hud, hudBtn, log, LOOK, pilot, at, medic, WORLD, host, join } = require("./mw-lab.cjs");

(async () => {
  const out = { checks: [], errors: [], notes: [], ev: {} };
  const check = (name, ok, info) => { out.checks.push({ name, ok: !!ok, info }); log((ok ? "ok   " : "FAIL ") + name, ok ? "" : JSON.stringify(info || "").slice(0, 400)); };
  setLink({ lat: 60, jitter: 12, loss: 0.02 });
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

    /* ---------- 1. the normal opening, two runs ---------- */
    const open = J(A, "{ ws: MW.ws.length, me: RS.me, wid: RS.wid, ui: g.ui, kind: g.pickKind || null, n: (g.choices || []).length, doors: g.doors.map(d => d.kind === 'area' ? d.area : d.kind), practice: !!g.practice, scene: g.scene, battle: typeof Battle !== 'undefined' && !!(window.__T && window.__T.battleOn) }");
    const openB = J(B, "{ ws: MW.ws.length, me: RS.me, wid: RS.wid, ui: g.ui, n: (g.choices || []).length, doors: g.doors.map(d => d.kind === 'area' ? d.area : d.kind), scene: g.scene }");
    out.ev.opening = { host: open, friend: openB };
    check("two runs, one per player, each phone in its own", open.ws === 2 && openB.ws === 2 && open.wid === 0 && openB.wid === 1 && open.me === 0 && openB.me === 1);
    check("both start at the campaign crossroads with the Inspiration offered", open.scene === "hub" && openB.scene === "hub" && open.ui === "pick" && openB.ui === "pick" && open.n === 3 && !open.practice);
    check("both runs offer the same opening doors", JSON.stringify(open.doors) === JSON.stringify(openB.doors) && open.doors.indexOf("crawl") >= 0, open.doors);
    await medic(two, [0, 1]);
    const pa = pilot(A, { pick: 0, route: "swarm", buy: 0, price: 20, holdAfterBuy: true, rewards: ["gold", "charm", "bless", "level"] });
    const pb = pilot(B, { pick: 1, route: "crawl", buy: -1, rewards: ["bless", "level", "heart"] });
    pilots.push(pa, pb);
    await until(() => { const a = pa.st.last, b = pb.st.last; return a && b && a.scene !== "hub" && b.scene !== "hub"; }, 60000, "both through a door");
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
    await until(() => pa.plan.bought || (pa.st.last && pa.st.last.out), 600000, "host buys a Visitor Pass");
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
    await until(() => two.every((P) => rs(P, "RS.f") > 185 * 60), 240000, "more than 3 minutes of play");
    const reg = two.map((P) => J(P, "{ sec: Math.round(RS.f / 60), fin: !!MW.fin, final: !!g.mwFinal, res: !!MW.res, practice: !!g.practice, watch: window.__watch }"));
    out.ev.regression = reg;
    check("no practice, no old wave battle and no 180-second showdown after more than 3 minutes of play", reg.every((x) => x.sec > 180 && !x.fin && !x.final && !x.res && !x.practice && x.watch && x.watch.practice === 0 && x.watch.battle === 0), reg);

    /* ---------- 3. the invasion: into the friend's fight once the friend has hurt an enemy ---------- */
    pa.plan.hold = true;
    await until(() => pa.st.last && !pa.st.last.ui && pa.st.last.home && pa.st.last.trans <= 0, 60000, "host free to invade");
    pa.plan.hold = true;
    await until(() => { const e = J(B, "g.scene !== 'hub' && g.enemies.some(e => !e.dead && e.hp < e.maxHp && !(e.spawnT > 0))"); return e; }, 300000, "friend hurts an enemy");
    pb.plan.hold = true;   /* the friend pauses for the moment the host steps in, so the hurt enemy is still there to compare */
    const before = J(B, "g.enemies.filter(e => !e.dead && e.hp < e.maxHp).map(e => [e.id, e.type, Math.round(e.hp * 10) / 10])");
    out.ev.enemyBeforeEntry = before;
    const ib = hudBtn(A, "V,1,0");
    check("the host has an Invade button for the friend's run", !!ib && !ib.disabled, hud(A));
    if (ib) ib.click();
    await until(() => rs(A, "RS.wid") === 1 && rs(A, "RS.lp && RS.lp.mwH === 0 && !RS.lp.mwOut"), 30000, "host arrives in the friend's run");
    await until(() => rs(B, "!!(g.mwWarn && g.mwWarn.s === 0)") || /invaded with a Visitor Pass/.test(hud(B)), 10000, "friend warned");
    check("the friend is warned (banner and match bar)", /invaded with a Visitor Pass/.test(hud(B)) || rs(B, "!!g.mwWarn"), hud(B));
    out.ev.warn = { banner: B.ev("document.getElementById('bt').textContent"), hud: hud(B) };
    r = await at(two, 1, WORLD, "during the invasion");
    const v = r.recs[0] && JSON.parse(r.recs[0][1]);
    out.ev.duringInvasion = { host: r.recs[0], friend: r.recs[1] };
    check("both clients show the same run during the invasion", r.same, r.recs);
    check("the enemy the friend hurt is there for both, at its lowered health", v && before.some((b) => v.en.some((e) => e[0] === b[0] && e[2] <= b[2])), { before, now: v && v.en });
    check("the host stands in the friend's run as a visitor with the pass used", v && v.heroes.some((h) => h[0] === 0 && h[1] === 0 && h[4] === "0000"), v && v.heroes);
    check("the host's own run is frozen while nobody is there", rs(A, "MW.ws[0].fz") && rs(B, "MW.ws[0].fz"));
    pa.plan.hold = false; pa.plan.hunt = true;
    pb.plan.stay = false; pb.plan.hold = false;
    await until(() => J(A, "g.mwPvp | 0") > 0 || (pa.st.last && pa.st.last.out), 60000, "the host hurts the friend");
    r = await at(two, 1, WORLD, "after a hit");
    const h1 = JSON.parse(r.recs[0][1]);
    check("the host's hits hurt the friend (the same on both clients)", r.same && h1.pvp > 0, [h1.pvp, h1.heroes]);
    out.ev.pvpHits = h1.pvp;

    /* ---------- 4. the retreat ---------- */
    pa.plan.hunt = false; pa.plan.hold = true;
    await sleep(300);
    const rb = hudBtn(A, "R,0,0");
    check("the host has a Retreat button", !!rb && !rb.disabled, hud(A));
    if (rb) rb.click();
    await until(() => rs(A, "RS.wid") === 0 && rs(A, "RS.lp && RS.lp.mwH === 0 && !RS.lp.mwOut"), 30000, "host home again");
    const sent = J(A, "MW.pend.filter(e => e.k === 'h' && e.seat === 0).map(e => [e.f, e.b.st.hp, e.b.bag.join('')])");
    r = await at(two, null, WORLD, "after the retreat");
    const h0 = JSON.parse(r.recs[0][0]), f1 = JSON.parse(r.recs[0][1]);
    out.ev.afterRetreat = { home: h0, friendRun: f1, sent };
    check("both clients agree after the retreat", r.same);
    const me0 = h0.heroes.find((h) => h[0] === 0);
    check("the host is home with the ticket still spent", me0 && me0[4] === "0000" && !me0[3], me0);
    check("the damage the host took stays (home health = health at the retreat)", sent.length && Math.abs(me0[2] - Math.round(sent[sent.length - 1][1] * 10) / 10) < 0.2, [me0, sent]);
    check("the host's wallet is the one they left with (no refund, no visit gold)", h0.gold === goldHome - 0 || h0.gold === goldHome, [goldHome, h0.gold]);
    check("the host is out of the friend's run, which keeps going", !f1.heroes.some((h) => h[0] === 0) && f1.heroes.some((h) => h[0] === 1 && !h[3]));

    /* ---------- 5. an elimination: the host buys a Bounty Notice, invades again and takes the friend out ---------- */
    pa.plan.hold = false; pa.plan.bought = false; pa.plan.buy = 1; pa.plan.price = 10; pa.plan.stay = false;
    await until(() => pa.plan.bought || (pa.st.last && pa.st.last.out), 600000, "host buys a Bounty Notice");
    pa.plan.hold = true;
    await until(() => pa.st.last && !pa.st.last.ui && pa.st.last.home && pa.st.last.trans <= 0, 60000, "host free to invade again");
    await until(() => rs(B, "g.scene !== 'hub' && !g.ui"), 120000, "friend in a fight");
    /* the match bar redraws on its own clock after the shop closes: wait for the button rather than read it once */
    await until(() => { const x = tkBtn(A, 1, 1, 1); return !!x && !x.disabled; }, 30000, "host's Bounty button").catch(() => null);
    const ib2 = tkBtn(A, 1, 1, 1);
    check("the host can use the Bounty Notice on the friend's run", !!ib2 && !ib2.disabled, hud(A));
    if (ib2) ib2.click();
    await until(() => rs(A, "RS.wid") === 1, 30000, "host in the friend's run again");
    await medic(two, [0]);
    pb.plan.hold = true;   // the friend stops fighting back
    pa.plan.hold = false; pa.plan.hunt = true;
    await until(() => rs(A, "RS.fin") && rs(B, "RS.fin"), 180000, "the match is decided");
    const res = two.map((P) => ({ title: P.ev("document.getElementById('rTitle').textContent"), lines: P.ev("document.getElementById('rLines').textContent"), win: rs(P, "MW.res && MW.res.win") }));
    out.ev.result = res;
    check("both clients agree the host won", res[0].win === 0 && res[1].win === 0 && /You win the duel/.test(res[0].title) && /Blue wins the duel/.test(res[1].title), res);
    check("the result says PvP awards no shards", /no shards/.test(res[0].lines));
    check("no out of sync", two.every((P) => (rs(P, "RS.desync") | 0) === 0), two.map((P) => [rs(P, "RS.desync"), rs(P, "RS.err"), J(P, "RS.errAt || null")]));
    for (const p of pilots.splice(0)) await p.end();
    /* back to the lobby */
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
    await medic(two2, [0, 1]);
    const pc = pilot(C, { pick: 2, route: "crawl", buy: -1, rewards: ["bless", "level", "heart"] });
    const pd = pilot(D2, { pick: 0, route: "swarm", buy: 1, price: 10, holdAfterBuy: true, rewards: ["gold", "charm", "bless", "level"] });
    pilots.push(pc, pd);
    await until(() => pd.plan.bought || (pd.st.last && pd.st.last.out), 600000, "the guest buys a Bounty Notice");
    pd.plan.hold = true;
    await until(() => pd.st.last && !pd.st.last.ui && pd.st.last.home && pd.st.last.trans <= 0, 60000, "guest free to invade");
    await until(() => rs(C, "g.scene !== 'hub' && !g.ui"), 120000, "host2 in a fight");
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
    await until(() => rs(C, "RS.fin") && rs(D2, "RS.fin"), 180000, "duel 2 decided");
    const res2 = two2.map((P) => ({ title: P.ev("document.getElementById('rTitle').textContent"), win: rs(P, "MW.res && MW.res.win") }));
    out.ev.result2 = res2;
    check("the invader's death is final: both clients agree the room host won", res2[0].win === 0 && res2[1].win === 0 && /You win the duel/.test(res2[0].title), res2);
    check("no out of sync (duel 2)", two2.every((P) => (rs(P, "RS.desync") | 0) === 0), two2.map((P) => [rs(P, "RS.desync"), rs(P, "RS.err"), J(P, "RS.errAt || null")]));
  } catch (e) {
    out.errors.push("threw " + e.message.split("\n")[0]);
    for (const p of pilots) out.notes.push(JSON.stringify({ plan: p.plan, esc: p.st.esc | 0, trail: (p.st.trail || []).slice(-6), last: p.st.last, picks: p.st.picks, buys: p.st.buys, uis: p.st.uis }).slice(0, 900));
    for (const P of pages) try { out.notes.push(P.label + " " + JSON.stringify(J(P, "{ f: RS.f, ok: MW.ok, wid: RS.wid, err: RS.err, desync: RS.desync, scene: g.scene, ui: g.ui, gold: g.gold, hud: (document.getElementById('mwHud')||{}).textContent }"))); } catch (e2) { /* closed */ }
  }
  for (const p of pilots) await p.end();
  await sleep(300);
  for (const P of pages) for (const e of P.errors) out.errors.push(P.label + ": " + String(e).split("\n").slice(0, 3).join(" | "));
  const ok = !out.errors.length && out.checks.length && out.checks.every((c) => c.ok);
  for (const c of out.checks) console.log((c.ok ? "ok   " : "FAIL ") + c.name + (c.ok || c.info === undefined ? "" : " " + JSON.stringify(c.info).slice(0, 700)));
  console.log(ok ? "ALL OK" : "FAILED", JSON.stringify({ errors: out.errors, notes: out.notes }));
  require("fs").writeFileSync(process.env.EVIDENCE || "/tmp/duel-evidence.json", JSON.stringify(out, null, 1));
  for (const P of pages) try { P.close(); } catch (e) { /* closed */ }
  process.exit(ok ? 0 : 1);
})();
