// Runtime check 07.113 (games/bbi-evidence/runtime-59-sort.md): stale shop commands in co-op, 2 browsers. The host owns shop ranks
// (Deep Shelves, Lost and Found, Backbeat) and the friend owns none; the friend's messages run 200 ms late (lab lag), so the friend's
// shop commands reach the host late and are predicted, rolled back and replayed. The friend buys a charm, then the same buy command
// arrives again (a late duplicate), then the friend rerolls and an old buy for the stock before the reroll arrives after it. Every
// browser must show the first buy applied once and both stale commands refused (gold and charms unchanged by them).
// The refresh case (since c37dd08 a friend who refreshes rejoins the running co-op run): a buy is queued on the friend's page and the
// page is refreshed for real 50 ms later, then rejoins by the room code from the same tab. The buy lands at most once, the friend comes
// back with the build and gold it had, and the old commands from before the refresh, sent again at the stall, change nothing.
// On a build where a refreshed friend cannot rejoin (before c37dd08) the refresh part ends at the rejoin.
// Test aids (listed in the result): saves set before the pages open; the friend's run gold and its place on the stall by scripted step;
// the buy, duplicate, reroll and stale commands are the ones the shop's buttons send (['b', index, id], ['r', -1, -1]), queued on the
// friend's page.
// Run: NODE_PATH=... CHROMIUM_PATH=... BUILD=<index.html> node tests/rt/b-shopcmd.cjs <out dir> <commit label>
"use strict";
const { lab, sleep } = require("./lab.cjs");
const OUT = process.argv[2] || "/tmp/rt-shopcmd", COMMIT = process.argv[3] || null;
const KEY = "charmcrawl.save.v1";
const HOST = { shards: 100, total: 900, runs: 4, wins: 0, best: 0, ups: { vigor: 2, purse: 1, shelves: 1, lost: 1, beat: 1 },
  wk: { v: 2, rev: 3, orig: {}, paid: { vigor: [40, 180], purse: [20], shelves: [180], lost: [40], beat: [120] }, first: 1, marks: ["crawl"], refund: 0, rec: [], bp: ["lost", "beat"], sk: [], run: null } };

(async () => {
  const L = await lab({ out: OUT, commit: COMMIT });
  const { check, note, until, shot, ev } = L;
  const origin = L.PAGE.replace(/\/$/, "");
  const store = (o) => ({ cookies: [], origins: [{ origin, localStorage: o ? [{ name: KEY, value: JSON.stringify(o) }] : [] }] });
  const rs = (P, e) => L.rs(P, e);
  const hooks = [];   /* every scripted step, kept so a page that rejoins (and plays the run again from its start) gets them too */
  const hookCode = (F, body) => `(() => { const A = window.__RB.atF = window.__RB.atF || {}, prev = A[${F}]; A[${F}] = () => { if (prev) prev(); { ${body} } }; })()`;
  const script = async (pages, body, tag, ahead = 60) => {
    const F = Math.ceil(((await L.frame(pages)) + ahead) / 4) * 4;
    hooks.push([F, body]);
    for (const P of pages) await ev(P, `(() => { const A = window.__RB.atF = window.__RB.atF || {}, prev = A[${F}]; A[${F}] = () => { if (prev) prev(); { ${body} } }; })()`);
    await until(async () => (await Promise.all(pages.map((P) => L.settled(P)))).every((x) => x > F + 4), 60000, (tag || "script") + " settle");
    return F;
  };
  const FRIEND = "window.__RS.pls[1]";
  const READ = `(() => { const q = ${FRIEND}; if (!q) return null; return withP(q, () => ({ gold: g.gold, charms: g.charms.filter(Boolean).slice(), stock: q.nx && q.nx.stock ? q.nx.stock.map(x => x ? x.id : null) : null, rr: q.nx ? q.nx.rr | 0 : null, shop: !!(q.nx && q.nx.shop) })); })()`;
  const settledRead = async (pages, tag) => { const r = await L.at(pages, null, READ, tag, 40); return { same: r.same, s: r.recs[0] && JSON.parse(r.recs[0]["0"] || "null"), recs: r.recs }; };
  const cmd = (P, c) => ev(P, `(window.__RS.cq.push(${JSON.stringify(c)}), window.__RS.urgent = true, 1)`);
  try {
    L.section("07.113 co-op, stale shop commands with the host's ranks");
    const host = await L.client("H-sc", { storageState: store(HOST) });
    const guest = await L.client("G-sc", { storageState: store(null) });
    const pages = [host, guest];
    await host.click("#friendsBtn"); await host.click("#onlineBtn");
    await L.lobbyBtn(host, /^Host a game$/);
    await until(async () => (await ev(host, "window.__NET.S.st")) === "host" && (await ev(host, "window.__NET.S.code")), 30000, "room code");
    for (let i = 0; i < 10 && !/Match: Co-op/.test(await L.lobbyText(host)); i++) await host.click("#mwPickBtn");
    const code = await ev(host, "window.__NET.S.code");
    await guest.click("#friendsBtn"); await guest.click("#onlineBtn");
    await L.lobbyBtn(guest, /^Join with a code$/); await guest.fill("#lobbyBody input", String(code)); await L.lobbyBtn(guest, /^Join$/);
    await until(async () => (await ev(host, "window.__NET.S.gs.filter(Boolean).length")) === 1, 30000, "host sees friend");
    await ev(host, "window.__RB.seed = 11301");
    await L.lobbyBtn(host, /^Start Level 1/);
    await until(async () => (await Promise.all(pages.map((P) => rs(P, "RS.on && RS.n === 2")))).every(Boolean), 30000, "co-op on");
    for (const [i, P] of pages.entries()) await L.pilot(P, { coop: true, pick: i, stay: true, hold: true, buy: -1 });
    await until(async () => (await Promise.all(pages.map((P) => rs(P, "!g.ui && g.scene === 'hub'")))).every(Boolean), 60000, "opening picks");
    await L.stopPilots(pages);
    L.aid("scripted step: the friend's run gold set to 300 and the friend put on the stall");
    await script(pages, `{ const q = ${FRIEND}; if (q) { withP(q, () => { g.gold = 300; }); q.x = STALL.x; q.z = STALL.z; q.vx = q.vz = 0; } }`, "friend at the stall");
    const okShop = await until(() => rs(guest, "g.ui === 'shop'"), 20000, "friend's shop screen").then(() => true).catch(() => false);
    if (!okShop) { note("friend at the stall, as each browser sees it", await Promise.all(pages.map((P) => L.J(P, `(() => { const q = ${FRIEND}; return { ui: g.ui, me: RS.me, scene: g.scene, stage: g.stage, q: q ? { x: +q.x.toFixed(2), z: +q.z.toFixed(2), nx: q.nx ? { shop: q.nx.shop, left: q.nx.left, stock: !!q.nx.stock } : null, isLp: q === RS.lp, isP: q === g.p } : null, stall: [STALL.x, STALL.z, STALL.r] }; })()`))));
      throw Error("the friend's shop did not open"); }
    const s0 = await settledRead(pages, "shop open");
    note("friend's shop on opening (host's ranks)", s0);
    check("07.113", "the friend's shop opens with the host's ranks (Deep Shelves: four regular charms plus the two bonus listings), the same on both browsers", s0.same && s0.s && s0.s.stock && s0.s.stock.length >= 6, s0.s);
    L.aid("lab lag: the friend's messages go out 200 ms late (±60 ms)");
    await L.net(guest, { lag: 200, jit: 60 });
    await sleep(1500);
    const pick = s0.s.stock.findIndex((id, i) => id && i < 4);
    const id0 = s0.s.stock[pick];
    L.aid("the buy, duplicate, reroll and stale commands queued on the friend's page as the shop's buttons send them");
    await cmd(guest, ["b", pick, id0]);
    await sleep(3000);
    const s1 = await settledRead(pages, "after buy");
    note("after the buy", { pick, id0, s1 });
    check("07.113", "a late buy from the friend lands once, the same on both browsers (gold down once, the charm in the build once)", s1.same && s1.s && s1.s.gold < s0.s.gold && s1.s.charms.filter((c) => c === id0).length === 1, { before: s0.s, after: s1.s });
    await cmd(guest, ["b", pick, id0]);
    await sleep(3000);
    const s2 = await settledRead(pages, "after duplicate");
    note("after the duplicate buy", s2);
    check("07.113", "the same buy arriving again changes nothing on either browser (no second charge, no second copy)", s2.same && s2.s && s2.s.gold === s1.s.gold && JSON.stringify(s2.s.charms) === JSON.stringify(s1.s.charms), { after: s1.s, dup: s2.s });
    const before = s2.s.stock.slice();
    const j = before.findIndex((id, i) => id && i < 4 && i !== pick);
    await cmd(guest, ["r", -1, -1]);
    await cmd(guest, ["b", j, before[j]]);
    await sleep(3500);
    const s3 = await settledRead(pages, "after reroll and stale buy");
    note("after the reroll and the stale buy", { j, staleId: before[j], s3 });
    const rerolled = s3.s && JSON.stringify(s3.s.stock) !== JSON.stringify(before);
    const sameAgain = s3.s && s3.s.stock && s3.s.stock[j] === before[j];
    check("07.113", "after the reroll, a buy for the old stock is refused on both browsers (gold only down by the reroll, no new charm), unless the reroll happened to list the same charm there",
      s3.same && s3.s && rerolled && (sameAgain || (s3.s.charms.length === s2.s.charms.length && s3.s.gold <= s2.s.gold && !s3.s.charms.includes(before[j]))), { before: s2.s, after: s3.s, sameAgain });
    let h = await L.health(pages);
    check("07.113", "no desync, no error, no page error", L.healthy(h), h);
    await Promise.all(pages.map((P, i) => shot(P, "07.113-p" + (i + 1))));

    /* ---------- the refresh case ---------- */
    L.section("07.113 co-op, shop commands across the friend's refresh");
    const k = s3.s.stock.findIndex((id, i) => id && i < 4 && !s3.s.charms.includes(id));
    const idk = s3.s.stock[k];
    L.aid("a buy queued on the friend's page, then the page refreshed for real 50 ms later (lab lag still on), then the friend joins by the room code from the same tab");
    await cmd(guest, ["b", k, idk]);
    await sleep(50);
    await L.reload(guest);
    await until(() => ev(guest, "!!window.__RB"), 30000, "the refreshed page ready");
    for (const [F, body] of hooks) await ev(guest, hookCode(F, body));
    L.aid("the scripted steps made earlier in the run installed again on the refreshed page before it rejoins (it plays the run again from its start)");
    await guest.click("#friendsBtn"); await guest.click("#onlineBtn");
    await L.lobbyBtn(guest, /^Join with a code$/); await guest.fill("#lobbyBody input", String(code)); await L.lobbyBtn(guest, /^Join$/);
    /* the catch-up as it goes: the friend's step against the step it is catching up to, and the host's step, every 3 s */
    const cuLog = []; let cuOn = true;
    (async () => { const t0 = Date.now(); while (cuOn) { try { const gq = await L.J(guest, "({ f: RS.f | 0, goal: RS.c0 | 0, cu: !!RS.cu, on: !!RS.on, desync: RS.desync | 0, err: (RS.err || '').slice(0, 80), ms: RS.cuMs || null })").catch(() => null);
      const hq = await L.J(host, "({ f: RS.f | 0, desync: RS.desync | 0, rj: RS.rjLog ? { f: RS.rjLog.f, n: RS.rjLog.n } : null })").catch(() => null); cuLog.push([Math.round((Date.now() - t0) / 1000), gq, hq]); } catch (e) { /* page busy */ } await sleep(1000); } })();
    /* co-op heroes carry no seat number: both heroes in the run on both pages, the friend past its catch-up, the host holding its slot */
    const back = await until(async () => (await rs(guest, "RS.on && RS.n === 2 && !RS.cu && RS.me === 1 && g.mode === 'play' && g.ps.length === 2 && g.ps.every(q => !q.dead)")) &&
      (await rs(host, "RS.on && g.ps.length === 2 && g.ps.every(q => !q.dead) && !!RS.dropF && RS.dropF.every(x => x === Infinity)")), 90000, "friend back after the refresh").then(() => true).catch(async () => "no: " + (await L.lobbyText(guest)).replace(/\s+/g, " ").slice(0, 160));
    cuOn = false;
    if (back !== true) {
      const DUMP = "({ on: !!RS.on, cu: !!RS.cu, me: RS.me, n: RS.n, f: RS.f | 0, dropF: RS.dropF ? RS.dropF.map(x => x === Infinity ? 'in' : x) : null, rj: RS.rj ? JSON.stringify(RS.rj).slice(0, 300) : null, rjOff: RS.rjOff ? JSON.stringify(RS.rjOff) : null, rjLog: RS.rjLog ? { f: RS.rjLog.f, n: RS.rjLog.n } : null, desync: RS.desync | 0, err: (RS.err || '').slice(0, 120), lobbyMsg: (RS.lobbyMsg || '').slice(0, 160), mode: g.mode, ps: g.ps.map(q => [q.seat, !!q.dead, !!q.down, Math.round(q.hp)]), gs: (window.__NET && window.__NET.S.gs || []).map(z => z ? { peer: (z.peer || '').slice(-6), gone: z.goneAt ? Math.round(performance.now() - z.goneAt) : 0, tok: !!z.tok, w: z.w } : null) })";
      note("state when the wait ran out [host, friend]", await Promise.all(pages.map((P) => L.J(P, DUMP).catch((e2) => String(e2).slice(0, 100)))));
    }
    note("friend back in the run after the refresh", back);
    note("catch-up samples [s, friend, host]", cuLog);
    check("07.113", "after the refresh the friend rejoins the running co-op run by the room code", back === true, back);
    if (back === true) {
      const s4 = await settledRead(pages, "back after refresh");
      const landed = s4.s ? s4.s.charms.filter((c) => c === idk).length : -1;
      note("after the refresh and rejoin", { k, idk, landed, s4 });
      check("07.113", "the buy queued just before the refresh lands at most once, and the friend comes back with the build and gold it had (the same on both browsers)",
        s4.same && s4.s && landed <= 1 && JSON.stringify(s4.s.charms.filter((c) => c !== idk)) === JSON.stringify(s3.s.charms) && (landed === 1 ? s4.s.gold < s3.s.gold : s4.s.gold === s3.s.gold), { before: s3.s, after: s4.s, landed });
      L.aid("scripted step: the friend put back on the stall");
      await script(pages, `{ const q = ${FRIEND}; if (q) { q.x = STALL.x; q.z = STALL.z; q.vx = q.vz = 0; } }`, "friend at the stall again");
      await until(() => rs(guest, "g.ui === 'shop'"), 20000, "friend's shop screen after the rejoin").catch(() => null);
      const s5 = await settledRead(pages, "shop after rejoin");
      const old = [["b", pick, id0]];
      if (landed === 1) old.push(["b", k, idk]);
      L.aid("the friend's old buy commands from before the refresh queued again: " + JSON.stringify(old));
      for (const c of old) await cmd(guest, c);
      await sleep(3500);
      const s6 = await settledRead(pages, "after the old commands");
      note("after the old commands from before the refresh", { old, s5, s6 });
      check("07.113", "buy commands from before the refresh, sent again after the rejoin, change nothing on either browser (no charge, no copy)",
        s6.same && s5.s && s6.s && s6.s.gold === s5.s.gold && JSON.stringify(s6.s.charms) === JSON.stringify(s5.s.charms), { before: s5.s, after: s6.s });
      await Promise.all(pages.map((P, i) => shot(P, "07.113-refresh-p" + (i + 1))));
    }
    h = await L.health(pages);
    check("07.113", "no desync, no error, no page error after the refresh", L.healthy(h), h);
  } catch (e) {
    check("run", "the run finished without a test error", false, String((e && e.stack) || e));
    for (const P of L.pages) { try { await shot(P, "zz-stuck-" + P.label); } catch (e2) { /* closed */ } }
  }
  const bad = await L.finish("b-shopcmd");
  process.exit(bad ? 1 : 0);
})();
