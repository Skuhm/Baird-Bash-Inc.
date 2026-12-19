/* Audit 2 P1 · personal prices and reservations (BBI-Audit-2-Remediation.md, "Repair queue after ef05c3c").
     1. healBook (isolated, as the audit reproduced it): a competitive hero's recovery price keeps its own ladder whether a rival visitor is
        there, falls, is out or leaves (45 stayed 45; it used to drop to 30 and come back); co-op and solo keep the one shared ladder
     2. closetRevalidate (in the game, jsdom): after a Restructuring leaves no Utility Closet ahead, a held reservation is released and its owner
        is told; with a Closet still ahead it is kept
   Run: NODE_PATH=<folder with jsdom and three@0.128.0> node tests/economy-p1.cjs [index.html] */
"use strict";
const vm = require("vm"), fs = require("fs"), path = require("path");
const { extract, load } = require("./src-extract.cjs");
const { makePage, sleep } = require("./net-lab.cjs");
const file = process.argv[2] || path.join(__dirname, "..", "index.html");
const checks = [];
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 900))); };
(async () => {
  /* 1. the heal price ladder */
  const src = load(file);
  const code = ["healMates", "healBook", "healCost", "buyHeal", "priceMul"].map((n) => extract(src, n)).join("\n") + "\nthis.healCost=healCost;this.buyHeal=buyHeal;";
  const ctx = { TUNE: { priceMul: 5 }, sfx: () => {}, renderShop: () => {}, g: null, HEALS: [{ id: "snack", cost: 6, f: 0.25 }],
    withP: (pl, f) => { const w = ctx.g.p; ctx.g.p = pl; try { return f(); } finally { ctx.g.p = w; } }, heal: (n) => { const p = ctx.g.p; p.hp = Math.min(p.maxHp, p.hp + n); } };
  vm.createContext(ctx); vm.runInContext(code, ctx);
  const snack = { id: "snack", cost: 6 };
  const A = { seat: 0, team: 0, hp: 10, maxHp: 100, mwH: 0, dead: false };
  ctx.g = { ui: "shop", ps: [A], p: A, gold: 500, healBuys: {} };
  ctx.buyHeal(0);
  const alone = ctx.healCost(snack);
  const V = { seat: 1, team: 1, hp: 50, maxHp: 100, mwH: 1, dead: false };
  ctx.g.ps.push(V); const visitor = ctx.healCost(snack);
  V.dead = true; const dead = ctx.healCost(snack); V.dead = false; V.mwOut = "away"; const out = ctx.healCost(snack); V.mwOut = null;
  A.hp = 10; ctx.buyHeal(0); ctx.buyHeal(0); const two = ctx.healCost(snack);
  ctx.g.ps.pop(); const left = ctx.healCost(snack);
  check("a competitive hero's snack price keeps its own ladder whatever a visitor does (arrive, fall, out, leave)",
    alone === 45 && visitor === 45 && dead === 45 && out === 45 && two === 60 * 1.25 && left === two, { alone, visitor, dead, out, two, left });
  const C = { hp: 10, maxHp: 100 }, D = { hp: 10, maxHp: 100 };
  ctx.g = { ui: "shop", ps: [C, D], p: C, gold: 500, healBuys: {} }; ctx.buyHeal(0); const coop = ctx.healCost(snack); ctx.g.p = D; const coop2 = ctx.healCost(snack);
  check("co-op and solo keep the one shared ladder", coop === 45 && coop2 === 45 && ctx.g.healBuys.snack === 1, { coop, coop2, book: ctx.g.healBuys });

  /* 2. a Closet reservation after a Restructuring */
  const html = fs.readFileSync(file, "utf8").replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK");
  const P = await makePage(file, "eco", { html, local: { bbi_route: "map" } });
  await sleep(200);
  const J = (b) => JSON.parse(P.ev("JSON.stringify((() => { " + b + " })())"));
  const r = J(`startGame(1); for (let i = 0; i < 40 && g.ui; i++) { if (g.ui === 'pick') choose(0); else break; }
    const id = CAMPAIGN_CHARMS[0].id; svcSet(RunServices.reserve(svc(), { t: 'charm', id }, 20, 'v0').s);
    closetRevalidate(); const kept = svc().rsv.length;
    /* stand past every Utility Closet: the last fight row before the Chairman */
    const cm = g.route.cm, map = cm.map, rows = map.rows; let at = null;
    for (let k = rows.length - 1; k >= 0 && !at; k--) for (const nid of rows[k]) if (map.nodes[nid].kind !== 'chairman' && ![...CampaignMap.reach(map, nid)].some(x => map.nodes[x].kind === 'merchant')) { at = nid; break; }
    g.route.cm = { map, run: Object.assign({}, cm.run, { at, cur: null }) }; g.scene = 'hub';
    g.shopMsg = ''; closetRevalidate();
    return { kept, at, after: svc().rsv.length, msg: g.shopMsg || '' };`);
  check("with a Utility Closet still ahead the reservation is kept", r.kept === 1, r);
  check("with none left after a Restructuring the reservation is released and its owner told (nothing was charged)", r.at && r.after === 0 && /released\. Nothing was charged/.test(r.msg), r);
  check("no page errors", !P.errors.length, P.errors.slice(0, 3));
  const fails = checks.filter((x) => !x).length;
  console.log(fails ? "\n" + fails + " failed" : "\nall " + checks.length + " passed");
  P.close(); process.exit(fails ? 1 : 0);
})();
