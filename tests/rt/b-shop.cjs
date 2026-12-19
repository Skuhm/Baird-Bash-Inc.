// Runtime check 02.43 (games/bbi-evidence/runtime-59-sort.md): no shop for a visitor in someone else's run, and no shop in the final
// confrontation, with two browsers. Plus a control: in ordinary co-op the friend's shop does open at the stall, so the reads can see a shop.
// Test aids (listed in the result): a Visitor Pass given by scripted step; heroes placed on the stall with half health by scripted step
// (the same step on every browser); both runs won by scripted step so the match reaches the final confrontation.
// Run: NODE_PATH=... CHROMIUM_PATH=... BUILD=<index.html> node tests/rt/b-shop.cjs <out dir> <commit label>
"use strict";
const { lab, sleep } = require("./lab.cjs");
const OUT = process.argv[2] || "/tmp/rt-shop", COMMIT = process.argv[3] || null, PARTS = (process.argv[4] || "control,duel").split(",");

(async () => {
  const L = await lab({ out: OUT, commit: COMMIT });
  const { check, note, rs, J, until, shot, ev } = L;
  const script = async (pages, world, code, tag, ahead = 60) => {
    const F = Math.ceil(((await L.frame(pages)) + ahead) / 4) * 4;
    await L.atF(pages, F, `if (${world === null ? "true" : "(g.mwW | 0) === " + world}) { ${code} }`);
    await until(async () => (await Promise.all(pages.map((P) => L.settled(P)))).every((x) => x > F + 4), 60000, tag + " settle");
    return F;
  };
  /* where a hero stands and whether a shop is open for them, read in one run at one settled step on every browser */
  const ON_STALL = (seat) => `{ const q = g.ps.find(h => ${seat === null ? "h === g.p" : "h.seat === " + seat}); if (q) { q.x = STALL.x; q.z = STALL.z; q.vx = q.vz = 0; q.hp = Math.round(q.maxHp * 0.5); q.__hp50 = q.hp; } }`;
  const READ = (seat) => `(() => { const q = g.ps.find(h => ${seat === null ? "h === g.p" : "h.seat === " + seat}); return q ? { seat: q.seat === undefined ? null : q.seat, w: g.mwW | 0, scene: g.scene, final: !!g.mwFinal,
    onStall: Math.hypot(q.x - STALL.x, q.z - STALL.z) < STALL.r, guestShop: !!(q.nx && q.nx.shop), guestStock: !!(q.nx && q.nx.stock), hp: Math.round(q.hp), hp50: q.__hp50 | 0, healed: Math.round(q.hp) > (q.__hp50 | 0),
    localShop: q === g.p ? g.ui === 'shop' : null } : null; })()`;
  const ui = (P) => P.evaluate(() => { const s = document.getElementById("shop"); return { ui: window.__T.g.ui, shopScreen: !!(s && !s.classList.contains("hidden") && getComputedStyle(s).display !== "none"), wid: window.__RS.wid }; });
  async function startRoom(n, modeRe, seed, labels, coop) {
    const R = await L.room(n, modeRe, { labels });
    await R.start(seed, coop ? /^Start Level 1/ : /^Start/);
    for (let i = 0; i < n; i++) await L.pilot(R.pages[i], { pick: i % 3, stay: true, buy: -1, coop: !!coop });
    await until(async () => (await Promise.all(R.pages.map((P) => rs(P, "!g.ui && g.scene === 'hub'")))).every(Boolean), 60000, "opening picks done");
    await sleep(1000);
    await L.stopPilots(R.pages);
    return R.pages;
  }

  try {
    /* ================= control: ordinary co-op, the friend steps on the stall ================= */
    let pages;
    if (PARTS.includes("control")) {
    L.section("02.43 control: co-op friend at the stall");
    pages = await startRoom(2, /Match: Co-op/, 4301, ["H-coop", "G-coop"], true);
    const mode = await L.J(pages[0], "({ mw: !!RS.mw, n: RS.n, scene: g.scene, stage: g.stage })");
    note("control room", mode);
    L.aid("scripted step: the friend's hero is put on the stall with half health (same step on both browsers)");
    const guestSeat = await L.J(pages[0], "(() => { const q = g.ps.find(h => h !== g.p); return q ? (q.seat === undefined ? null : q.seat) : null; })()");
    const gsel = guestSeat === null ? "h !== g.p" : "h.seat === " + guestSeat;
    await script(pages, null, `{ const q = g.ps.find(h => ${gsel}); if (q) { q.x = STALL.x; q.z = STALL.z; q.vx = q.vz = 0; q.hp = Math.round(q.maxHp * 0.5); q.__hp50 = q.hp; } }`, "friend on stall");
    await sleep(2500);
    const c = await L.at(pages, null, `(() => { const q = g.ps.find(h => ${gsel}); return q ? { guestShop: !!(q.nx && q.nx.shop), hp: Math.round(q.hp), hp50: q.__hp50 | 0 } : null; })()`, "control read");
    const cui = await ui(pages[1]);
    note("control read", { recs: c.recs, friendScreen: cui });
    const cr = c.recs[0] && JSON.parse(c.recs[0]["0"] || "null");
    check("02.43", "control: in ordinary co-op the friend's shop opens at the stall (the reads can see a shop)", c.same && cr && (cr.guestShop || cui.shopScreen), { rec: cr, friendScreen: cui });
    await shot(pages[1], "02.43-control-friend");
    await L.closeAll();
    }
    if (PARTS.includes("duel")) {
    /* ================= Duel: a visitor at the defender's stall, then the final confrontation ================= */
    L.section("02.43 duel: visitor and final");
    pages = await startRoom(2, /Match: Duel/, 4302, ["P1-shop", "P2-shop"]);
    L.aid("scripted step: P2 given a Visitor Pass; P2 invades by its own button");
    await script(pages, 1, `{ const q = g.ps.find(h => h.seat === 1); if (q) q.mwBag[0] = (q.mwBag[0] | 0) + 1; }`, "give pass");
    const click = await pages[1].evaluate(() => { const b = document.querySelector('#mwHud button[data-c="V,0,0"]'); if (!b || b.disabled) return b ? "disabled" : "none"; b.click(); return "clicked"; });
    note("P2 invade click", click);
    await until(async () => (await L.rs(pages[1], "RS.wid")) === 0, 30000, "P2 in P1's run");
    await sleep(1500);
    L.aid("scripted step: the visitor P2 is put on P1's stall with half health");
    await script(pages, 0, ON_STALL(1), "visitor on stall");
    await sleep(2500);
    const v = await L.at(pages, 0, READ(1), "visitor read");
    const vui = await ui(pages[1]);
    const vr = v.recs[0] && JSON.parse(v.recs[0]["0"] || "null");
    note("visitor at P1's stall", { rec: vr, same: v.same, p2Screen: vui });
    await shot(pages[1], "02.43-visitor-p2");
    check("02.43", "a visitor in someone else's run gets no shop and no shop heal at that run's stall (every browser)", v.same && vr && vr.onStall && !vr.guestShop && !vr.healed && !vui.shopScreen, { rec: vr, p2Screen: vui });
    /* home again, then both runs won on one step: the final confrontation */
    await pages[1].evaluate(() => { const b = document.querySelector('#mwHud button[data-c="R,0,0"]'); if (b && !b.disabled) b.click(); });
    await until(async () => (await L.rs(pages[1], "RS.wid")) === 1, 30000, "P2 home").catch(() => null);
    await sleep(1500);
    L.aid("scripted step: both runs are won on one step (endRun), so the match goes to the final confrontation");
    await script(pages, null, "if ((g.mwW | 0) < 2 && g.mode === 'play') endRun(true);", "both runs won");
    await until(async () => (await Promise.all(pages.map((P) => L.rs(P, "!!MW.fin && RS.wid === MW.fin.i")))).every(Boolean), 60000, "final confrontation").catch(() => null);
    const fin = await Promise.all(pages.map((P) => L.J(P, "({ fin: MW.fin, wid: RS.wid, final: !!g.mwFinal, res: MW.res ? MW.res.win : null })")));
    note("final confrontation", fin);
    if (fin.every((x) => x.fin)) {
      const W = fin[0].fin.i;
      await sleep(2500);   /* the 2 s arrival guard */
      L.aid("scripted step: in the final confrontation both heroes are put on the stall with half health");
      await script(pages, W, ON_STALL(0) + ON_STALL(1), "both on stall");
      await sleep(2500);
      const f = await L.at(pages, W, "[" + READ(0) + ", " + READ(1) + "]", "final read");
      const fr = f.recs[0] && JSON.parse(f.recs[0][String(W)] || "null");
      const fui = await Promise.all(pages.map(ui));
      note("final confrontation at the stall", { rec: fr, same: f.same, screens: fui });
      await Promise.all(pages.map((P, i) => shot(P, "02.43-final-p" + (i + 1))));
      check("02.43", "in the final confrontation nobody gets a shop or a shop heal at the stall (every browser)", f.same && fr && fr.every((r) => r && r.final && r.onStall && !r.guestShop && !r.healed && !r.localShop) && fui.every((u) => !u.shopScreen), { rec: fr, screens: fui });
    } else check("02.43", "the match reaches the final confrontation after both runs are won", false, fin);
    const h = await L.health(pages);
    check("02.43", "no desync, no error, no page error", L.healthy(h), h);
    }
  } catch (e) {
    check("run", "the run finished without a test error", false, String((e && e.stack) || e));
    for (const P of L.pages) { try { await shot(P, "zz-stuck-" + P.label); } catch (e2) { /* closed */ } }
  }
  const bad = await L.finish("b-shop");
  process.exit(bad ? 1 : 0);
})();
