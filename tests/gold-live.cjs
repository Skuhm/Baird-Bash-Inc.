// The gold ledger's hard cases made to happen in the game itself (Testing 1 Round 8, priority 1), two whole clients (jsdom), so the reader is
// tested on the recorder's own output and not only on written records (tests/gold-controls.cjs). Each case runs in one scheduled step on
// both clients and is read back from settled steps only.
//   coins     ordinary pickup, pickup on the coin's last tick (0.001 s left), running out with nobody near, a pickup with the game's earn
//             switched off for that call (must be rejected, with the coin still on record), two coins at once
//   crucible  in the Crucible (run n463810545): a mite felled by a shove (paid twice), by a plain blow (once), by a blow of the Room's own (twice,
//             whenever one falls so by itself), a shove kill with earn switched off (must be rejected)
// Switching earn off is the test's own fault injection, on both clients and for one call; the game file is not changed.
// Usage: NODE_PATH=<jsdom, three@0.128> node tests/gold-live.cjs   (ONLY=coins,crucible  BUILD=<index.html>  OUT=<json>)
"use strict";
const path = require("path"), fs = require("fs");
const K = require("./coop-kit.cjs"), Gold = require("./gold-ledger.cjs");
const file = process.env.BUILD || path.join(__dirname, "..", "index.html"), ONLY = (process.env.ONLY || "coins,crucible").split(",");
const checks = [], out = []; let sec = "";
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "ok   " : "FAIL ") + "[" + sec + "] " + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 900))); };
/* one case: a body in one step; then the settled rows around it */
async function one(pages, name, body, wait) {
  const from = Math.max(...pages.map((P) => P.w.__RS.f)) + 30;
  for (const P of pages) { Gold.install(P, from, 400); Gold.purse(P, from, 400); }
  const F = await K.script(pages, body, name);
  await K.calm(pages, wait || 12);
  const { upTo, ledgers } = Gold.settledRows(pages, from, Math.min(from + 399, ...pages.map(K.settled)));
  const opts = { from, upTo, open: Gold.purseAt(pages[0], from), close: Gold.purseAt(pages[0], upTo) }, r = Gold.verify(ledgers, opts);
  out.push({ sec, name, F, opts, ledgers, faults: r.faults });
  return { F, r, ledgers, at: ledgers.map((rows) => rows.find((x) => x.f === F)), d: r.events.map((ev) => ev.filter((e) => e.f === F).map((e) => [e.k, e.d])) };
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const NOEARN = (body) => `{ const cash = earn; earn = function () {}; try { ${body} } finally { earn = cash; } }`;
(async () => {
  K.setLink("P1", "P2", { lat: 40, jitter: 8, loss: 0, down: false });
  if (ONLY.includes("coins")) {
    sec = "coins";
    const pages = await K.room(file, ["P1", "P2"], { watch: false });
    await K.picks(pages); await K.calm(pages, 30);
    const DROP = (n, life, dx) => `dropGold(g.ps[0].x + ${dx || 0}, g.ps[0].z, ${n}); g.coins.at(-1).life = ${life};`, TICK = "updateCoins(1 / 60);";
    let c = await one(pages, "ordinary pickup", DROP(2, 12) + TICK);
    check("[accept] an ordinary pickup pays both 2", c.r.ok && c.d.every((d) => same(d, [["coin", [2, 2]]])), [c.d, c.r.faults.slice(0, 3)]);
    c = await one(pages, "last tick", DROP(2, 0.001) + TICK);
    check("[accept] a coin with 0.001 s left is taken on its last tick and pays both 2", c.r.ok && c.d.every((d) => same(d, [["coin", [2, 2]]])), [c.d, c.r.faults.slice(0, 3)]);
    c = await one(pages, "two coins", DROP(1, 12) + DROP(2, 12, 0.2) + TICK);
    check("[accept] two coins in one pass pay both 3", c.r.ok && c.d.every((d) => same(d, [["coin", [3, 3]]])), [c.d, c.r.faults.slice(0, 3)]);
    c = await one(pages, "runs out", "{ const p = g.ps[0]; const s = p.x > 0 ? -1 : 1; dropGold(p.x + s * 5, p.z, 2); g.coins.at(-1).life = 0.001; }" + TICK);
    check("[accept] a coin that runs out with nobody near pays nothing, and is on record", c.r.ok && c.d.every((d) => same(d, [["coin", [0, 0]]])), [c.d, c.r.faults.slice(0, 3)]);
    c = await one(pages, "unpaid pickup", DROP(2, 12) + NOEARN(TICK));
    check("[reject] a pickup with earn switched off is on record on both clients, unpaid, and refused", !c.r.ok && c.at.every((r) => r.ev.length === 1 && r.ev[0].k === "coin" && r.ev[0].gone[0] === true) && [0, 1].every((k) => c.r.faults.some((f) => f.client === k && f.step === c.F && /paid \[0,0\], due \[2,2\]/.test(f.why))), [c.d, c.r.faults.slice(0, 3)]);
    c = await one(pages, "unpaid last tick", DROP(2, 0.001) + NOEARN(TICK));
    check("[reject] the same on the coin's last tick", !c.r.ok && c.r.faults.some((f) => /paid \[0,0\], due \[2,2\]/.test(f.why)), [c.d, c.r.faults.slice(0, 3)]);
    check("both clients in step", pages.map(K.health).every((h) => !h.desync && !h.err && h.drop === "in,in"), pages.map(K.health));
    pages.forEach((P) => P.close());
  }
  if (ONLY.includes("crucible")) {
    sec = "crucible";
    const pages = await K.room(file, ["P1", "P2"], { watch: false, sid: 463810545 });
    await K.picks(pages);
    check("run n463810545 stands in the Crucible, its fight on", (await K.toFight(pages)) && pages.every((P) => P.ev("g.area === 'crucible' && g.runId === 'n463810545'")), pages.map((P) => P.ev("g.area + ' ' + g.runId")));
    const MITE = () => `{ for (const q of g.ps) q.hp = q.maxHp; const e = spawnFoe('cr_mite', 2, 2, { delay: 0 }); e.spawnT = 0; e.testM = 1; }`, HIT = (x) => `{ const e = g.enemies.find(o => o.testM && !o.dead); if (e) { e.hp = 1; e.spawnT = 0; damageEnemy(e, 50, 0, 0, 0, { src: '${x}', dmg: 50 }); } }`;
    const seen = { room: 0 };
    const roomKills = (c) => { for (const e of c.ledgers[0].flatMap((r) => r.ev)) if (e.k === "kill" && e.cru && e.cru.env && e.fell) seen.room++; };
    for (const [name, x, want, off] of [["shove", "shove", [2, 2]], ["plain blow", "slash", [1, 1]], ["shove, earn off", "shove", [0, 0], true]]) {
      await K.script(pages, MITE(), "a mite"); await K.calm(pages, 8);
      const c = await one(pages, name, off ? NOEARN(HIT(x)) : HIT(x), off ? 12 : 60), mine = c.d.map((d) => d.filter((e) => e[0] === "kill"));
      roomKills(c);
      if (off) check("[reject] a shove kill with earn switched off: its two payments are missing and the reader says so", !c.r.ok && c.r.faults.some((f) => f.step === c.F && /paid \[0,0\], due \[2,2\]/.test(f.why)), [mine, c.r.faults.slice(0, 3)]);
      else check("[accept] a mite felled by a " + name + " pays each " + want[0], c.r.ok && mine.every((d) => d.some((e) => same(e[1], want))), [mine, c.r.faults.slice(0, 3)]);
    }
    /* the Room's own kills: every mite left stands in the Crucible's fires until one falls by itself */
    for (let k = 0; k < 6 && !seen.room; k++) { const c = await one(pages, "the Room's own blows " + (k + 1), "for (const e of g.enemies) if (!e.dead && !e.off) { e.hp = Math.min(e.hp, 1); } for (const q of g.ps) { q.hp = q.maxHp; q.iframe = 5; }", 240); roomKills(c);
      if (!c.r.ok) { check("[accept] the Crucible's play passes", false, c.r.faults.slice(0, 3)); break; } }
    check("[accept] a foe felled by the Room itself, its bonus paid and explained (" + seen.room + " seen)", seen.room > 0, seen);
    check("both clients in step", pages.map(K.health).every((h) => !h.desync && !h.err && h.drop === "in,in"), pages.map(K.health));
    pages.forEach((P) => P.close());
  }
  if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(out));
  const bad = checks.filter((x) => !x).length;
  console.log("\n" + (bad ? bad + " of " + checks.length + " checks failed" : "all " + checks.length + " checks passed"));
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
