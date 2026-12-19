// Runtime check 02.40 part 1 (games/bbi-evidence/runtime-59-sort.md): every zone respects ticket allegiance, all 8 zones against all 4
// tickets, on the real campaign PvP engine in jsdom (tests/lab-kit.cjs: one page runs a 3-way match; the other seats are fed by the test).
// Per zone: P1's run is put in the zone's opening fight; P2 visits on a Visitor Pass, then a Bounty Notice (mark P1), then a Visitor Pass
// again while P3 comes on an Eviction Order, then an Overtime Contract. For each visit the visitor is placed next to the zone's monsters
// and P1 at the far side (test aid), nobody presses anything for 5 s, and every hit the zone deals to a hero is logged with its source.
// A ticket that keeps the monsters off (Visitor Pass, Overtime Contract) must take no monster hit and never be the monsters' nearest
// target; a ticket that sets them on (Bounty Notice, Eviction Order) must be their target. Shots and the zone's own hazards are reported.
// Test aids: run gold and sturdy heroes (tests/lab-kit.cjs AID), the opening fight, the placements.
// Run: NODE_PATH=... node tests/rt/a-allegiance.cjs [out.json] [zones,comma]   (BUILD=<index.html> to test another copy)
"use strict";
const fs = require("fs");
const { lab, AID } = require("../lab-kit.cjs");
const OUTF = process.argv[2] || "/tmp/allegiance.json";
const ONLY = process.argv[3] ? process.argv[3].split(",") : null;
const TK = ["visitor", "bounty", "overtime", "eviction"], MOBS = { visitor: false, bounty: true, overtime: false, eviction: true };
const res = { started: new Date().toISOString(), build: process.env.BUILD || "index.html", cells: [], checks: [] };
const check = (name, ok, info) => { res.checks.push({ name, ok: !!ok, info }); console.log((ok ? "ok   " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 700))); };

const WRAP = `(() => { if (window.__aw) return 'ok'; window.__aw = 1; window.__alog = new Map();
  const RS = window.__RS, _h = hurtPlayer;
  hurtPlayer = function (n, sx, sz, shot, pl) {
    let tgt = null; try { tgt = pl || (g.ps.length > 1 ? nearestP(sx, sz) : g.p); } catch (e) { tgt = null; }
    const before = tgt ? tgt.hp : 0; const r = _h.apply(this, arguments);
    try {
      if (window.__aOn && RS.mw && (g.mwW | 0) === 0 && tgt && tgt.hp < before && tgt.seat >= 0) {
        const src = hurtSrc, kind = src && g.enemies.indexOf(src) >= 0 ? 'mob' : src ? 'src' : shot ? 'shot' : 'env';
        /* where the hit came from: the source foe's type, else the game function that dealt it (from the call stack) */
        let who = src && (src.type || src.kind) || '';
        if (!who) { const st = String(new Error().stack || '').split('\\n').map(x => (/at (?:Object\\.)?([A-Za-z_$][\\w$]*)/.exec(x) || [])[1]).filter(x => x && !/^(hurtPlayer|withP|eval|Error|anonymous)$/.test(x)); who = st.slice(0, 2).join('<'); }
        window.__alog.set(RS.simF + '|' + tgt.seat + '|' + kind + '|' + who, { f: RS.simF, seat: tgt.seat, kind, who, n: +(before - tgt.hp).toFixed(1), pl: !!pl });
      }
    } catch (e) { /* log only */ }
    return r;
  };
  return 'ok'; })()`;

(async () => {
  const zones = ONLY || ["crawl", "swarm", "crucible", "trials", "bullet", "drum", "plunge", "vault"];
  for (const z of zones) {
    const { P, L, J, ev } = await lab("ffa", 3);
    ev(WRAP);
    L("L.step(20), L.clearUi()");
    L(`(${[0, 1, 2].map((w) => AID.gold(w, 400) + "," + AID.sturdy(w, w)).join(",")}, L.reach(L.f2()))`);
    L(`(${[1, 2].map((w) => AID.shop(w)).join(",")}, L.reach(L.f2()))`);
    L("L.cmd(1, ['T', 0, 0]), L.cmd(1, ['T', 0, 0]), L.cmd(1, ['T', 1, 0]), L.cmd(1, ['T', 2, 0]), L.cmd(2, ['T', 3, 0]), L.step(12), L.settle(), L.clearUi()");
    const bags = J("[1, 2].map(w => L.read(w, () => g.p.mwBag.join('')))");
    /* the Crawl is ordinary rooms, not an area: its fight is a brawl room (enterRoom, what a crawl door does) */
    const fight = z === "crawl" ? "L.at(0, () => { g.ui = null; enterRoom({ kind: 'brawl', reward: 'gold' }); g.countT = 0; })" : AID.fight(0, z);
    L(`(${fight}, L.reach(L.f2()), L.step(150), L.settle())`);
    const zinfo = J("L.read(0, () => ({ area: g.area, view: g.view, foes: g.enemies.filter(e => !e.dead).length, scene: g.scene }))");
    console.log("== " + z, JSON.stringify({ bags, zinfo }));
    /* one measured visit: the visitor (seat s) beside the nearest monster, P1 at the far side, 300 quiet steps */
    const measure = (s, tk) => {
      L(`L.at(0, () => {
        const v = L.hero(${s}), d = L.hero(0); if (!v || !d) return;
        const foes = g.enemies.filter(e => !e.dead && !e.boss); const list = foes.length ? foes : g.enemies.filter(e => !e.dead);
        const side = g.view === 'side';
        const e = list.sort((a, b) => Math.hypot(a.x, side ? a.y : a.z) - Math.hypot(b.x, side ? b.y : b.z))[0];
        if (e) { v.x = Math.max(-W + 0.6, Math.min(W - 0.6, e.x + 0.7)); if (side) v.y = e.y; else v.z = Math.max(-D + 0.6, Math.min(D - 0.6, e.z)); }
        d.x = e && e.x > 0 ? -W + 0.8 : W - 0.8; if (!side) d.z = e && e.z > 0 ? -D + 0.8 : D - 0.8;
        window.__aOn = 1; window.__alog.clear();
      }), L.reach(L.f2())`);
      const hp0 = J(`L.read(0, () => { const v = L.hero(${s}); return v ? v.hp : null; })`);
      let nearN = 0, steps = 0;
      for (let i = 0; i < 10; i++) {
        L("L.step(30), L.settle()");
        steps += 30;
        nearN += J(`L.read(0, () => { const v = L.hero(${s}); if (!v) return 0; let n = 0; for (const e of g.enemies) if (!e.dead && nearestP(e.x, g.view === 'side' ? e.y : e.z) === v) n++; return n; })`) > 0 ? 1 : 0;
      }
      const info = J(`L.read(0, () => { const v = L.hero(${s}); return { here: !!v, ig: v ? !!v.mpIg : null, tk: v ? v.mwT : null, hpLoss: v ? +(${hp0} - v.hp).toFixed(1) : null, foes: g.enemies.filter(e => !e.dead).length,
        dist: v ? +Math.min(99, ...g.enemies.filter(e => !e.dead).map(e => Math.hypot(e.x - v.x, (g.view === 'side' ? e.y - v.y : e.z - v.z)))).toFixed(2) : null }; })`);
      const log = J("[...window.__alog.values()]");
      ev("window.__aOn = 0");
      const mine = log.filter((x) => x.seat === s), by = (k) => mine.filter((x) => x.kind === k);
      const cell = { zone: z, view: zinfo.view, ticket: tk, seat: s, ...info, nearestSamples: nearN + "/10", mob: by("mob").length, mobWho: [...new Set(by("mob").map((x) => x.who))].join(","), mobDmg: +by("mob").reduce((a, x) => a + x.n, 0).toFixed(1),
        shot: by("shot").length, env: by("env").length + by("src").length, envWho: [...new Set(by("env").concat(by("src")).map((x) => x.who || x.kind))].join(","), defenderHits: log.filter((x) => x.seat === 0).length };
      res.cells.push(cell);
      const keepOff = !MOBS[tk];
      /* a ticket that keeps the monsters off: no monster hit and no health lost beyond what the zone's own hazards explain */
      const ok = info.here && info.tk === TK.indexOf(tk) && info.ig === keepOff && (keepOff ? cell.mob === 0 && cell.shot === 0 && nearN === 0 && (info.hpLoss <= 0 || cell.env > 0) : nearN > 0);
      check(`02.40 ${z} ${tk}: ${keepOff ? "the monsters leave the visitor alone" : "the monsters go for the visitor"} (nearest target ${cell.nearestSamples}, health lost ${info.hpLoss}, monster hits ${cell.mob}, shots ${cell.shot}, hazards ${cell.env})`, ok, cell);
      return cell;
    };
    try {
      L("L.cmd(1, ['V', 0, 0])"); L("L.until(() => !!L.hero(1) && L.worldOf(1) === 0, 400), L.settle()");
      measure(1, "visitor");
      L("L.cmd(1, ['R', 0, 0])"); L("L.until(() => L.worldOf(1) === 1, 400), L.step(20), L.settle()");
      L("L.cmd(1, ['V', 0, 1 + 4 * 1])"); L("L.until(() => !!L.hero(1) && L.worldOf(1) === 0, 400), L.settle()");
      measure(1, "bounty");
      L("L.cmd(1, ['R', 0, 0])"); L("L.until(() => L.worldOf(1) === 1, 400), L.step(20), L.settle()");
      L("L.cmd(1, ['V', 0, 0])"); L("L.until(() => !!L.hero(1) && L.worldOf(1) === 0, 400), L.step(10), L.settle()");
      L("L.cmd(2, ['V', 0, 3])"); L("L.until(() => !!L.hero(2) && L.worldOf(2) === 0, 400), L.settle()");
      measure(2, "eviction");
      L("L.cmd(1, ['R', 0, 0])"); L("L.until(() => L.worldOf(1) === 1 && L.worldOf(2) === 2, 400), L.step(20), L.settle()");
      L("L.cmd(1, ['V', 0, 2])"); L("L.until(() => !!L.hero(1) && L.worldOf(1) === 0, 400), L.settle()");
      measure(1, "overtime");
    } catch (e) {
      check(`02.40 ${z}: the loop ran`, false, String(e && e.stack || e).slice(0, 600));
    }
    check(`02.40 ${z}: no game errors`, P.errors.length === 0, P.errors.slice(0, 3).map(String));
    P.close();
  }
  res.ended = new Date().toISOString();
  fs.writeFileSync(OUTF, JSON.stringify(res, null, 1));
  const bad = res.checks.filter((c) => !c.ok).length;
  console.log("done:", res.checks.length - bad, "passed,", bad, "failed");
  process.exit(bad ? 1 : 0);
})();
