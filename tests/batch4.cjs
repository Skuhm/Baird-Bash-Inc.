/* Audit 2 after Task 17, batch 4: runtime defects reported by the runtime checks, in jsdom.
     1. 07.99: every Director room with a deadline shows its clock (Barrage Halls, Crucible, Drum Vaults, Trial Halls), Barrage Halls
        rounds up (0:01 in its last second, never 0:00 while time is left), Trial Halls shows its trove and trial deadlines the whole
        Room, and with the bar shown alone (the default) the clock still shows under the bar
     2. 02.43: in campaign PvP no friend gets the shop (or its heal) in a final confrontation, nor a visitor in a rival's run; a resident
        friend still does
     3. 07.114: in co-op a friend starts with the run's Lucky Start charm, or Second Draw's free first reroll in its place
   Run: NODE_PATH=<folder with jsdom and three@0.128.0> node tests/batch4.cjs */
"use strict";
const fs = require("fs"), path = require("path");
const { makePage, sleep } = require("./net-lab.cjs");
const { lab } = require("./lab-kit.cjs");
const file = path.join(__dirname, "..", "index.html");
const html = fs.readFileSync(file, "utf8").replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK");
const checks = [];
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 1200))); };
(async () => {
  {
    const p = await makePage(file, "b4", { html });
    await sleep(200);
    const r = JSON.parse(p.ev(`JSON.stringify((() => {
      localStorage.setItem('bbi_route', 'classic'); startGame(1); while (g.ui === 'pick') choose(0); g.trans = 0;
      const at = (z, i, t) => { enterArea(z, i); g.trans = 0; g.roomT = t; const gi = goalInfo(); return { lbl: gi.lbl, ck: goalClock(gi.lbl) }; };
      const o = {};
      o.bullet3 = at('bullet', 3, 100); o.crucible3 = at('crucible', 3, 100); o.drum3 = at('drum', 3, 100); o.trials3 = at('trials', 3, 100);
      o.bulletLast = at('bullet', 0, 54.4); o.bulletEnd = at('bullet', 0, 55.2);
      o.trove = at('trials', 0, 1); o.trial = at('trials', 1, 1);
      // the bar alone (the default): the clock shows under it
      at('crucible', 3, 145); HUDO.gtxt = 0; hudoApply(); updateHud();
      const el = $('goalClock'); o.dom = { on: el.classList.contains('on'), text: el.textContent, low: el.classList.contains('low'), hidden: document.documentElement.classList.contains('hoNoGoalTxt') };
      return o;
    })())`));
    check("07.99 the four Director rooms show their clock (Lighthouse Warden, Smelter, Bonfire Drummer, Three Lanterns)",
      r.bullet3.ck === "0:20" && r.crucible3.ck === "0:50" && r.drum3.ck === "20s" && r.trials3.ck === "50s", r);
    check("07.99 Barrage Halls rounds up: 0:01 in its last second, 0:00 only once the time is up", r.bulletLast.ck === "0:01" && r.bulletEnd.ck === "0:00", { a: r.bulletLast, b: r.bulletEnd });
    check("07.99 Trial Halls shows the trove's and the trial's deadline from the start", r.trove.ck === "99s" && r.trial.ck === "89s", { trove: r.trove, trial: r.trial });
    check("07.99 with the bar shown alone the clock shows under it, red in the last 10 seconds", r.dom.hidden && r.dom.on && r.dom.text === "TIME 0:05" && r.dom.low, r.dom);
    check("no page errors", !p.errors.length, p.errors.slice(0, 3));
    p.close();
  }
  {
    const T = await lab("teams", 4, { sh: 1 });
    T.L("L.clearUi()");
    // a friend in this run (seat 2) on the shop mat at half health: as a resident, as a visitor, and in a final confrontation
    const at = (how) => {
      T.L(`L.reach(L.at(0, () => { const q = L.hero(2); q.x = 0; q.z = 0; q.nx.shop = false; q.nx.left = false; q.nx.healed = false; q.nx.stock = null; }))`);
      T.L("L.step(3)");
      T.L(`L.reach(L.at(0, () => { const q = L.hero(2); window.__b4 = { mwH: q.mwH, fin: g.mwFinal };
        if ('${how}' === 'visitor') q.mwH = 1 - (g.mwW | 0); if ('${how}' === 'final') g.mwFinal = true;
        q.hp = Math.round(q.maxHp / 2); window.__b4.hp0 = q.hp; q.x = STALL.x; q.z = STALL.z; }))`);
      T.L("L.step(2)");
      const out = T.J(`L.read(0, () => { const q = L.hero(2); const o = { shop: !!q.nx.shop, stock: !!q.nx.stock, hp: q.hp, hp0: window.__b4.hp0, stage: g.stage, scene: g.scene }; q.mwH = window.__b4.mwH; g.mwFinal = window.__b4.fin; q.x = 0; q.z = 0; return o; })`);
      T.L("L.step(2)");
      return out;
    };
    const res = at("resident"), vis = at("visitor"), fin = at("final");
    check("02.43 control: a resident friend on the shop mat gets the shop and its heal", res.shop && res.stock && res.hp > res.hp0, res);
    check("02.43 a visitor in a rival's run gets neither the shop nor its heal", !vis.shop && !vis.stock && vis.hp === vis.hp0, vis);
    check("02.43 nobody gets the shop or its heal in a final confrontation", !fin.shop && !fin.stock && fin.hp === fin.hp0, fin);
    T.P.close();
  }
  {
    const T = await lab("coop", 2, { ups: { charm: 1, _charm: 0 } });
    const a = T.J(`L.read(0, () => { const q = L.hero(1); return { host: g.charms.filter(Boolean), friend: (q.B && q.B.charms || []).filter(Boolean), roll: !!q.firstRoll }; })`);
    T.P.close();
    const T2 = await lab("coop", 2, { ups: { charm: 1, _charm: 0, _redraw: 1 } });
    const b = T2.J(`L.read(0, () => { const q = L.hero(1); return { friend: (q.B && q.B.charms || []).filter(Boolean), roll: !!q.firstRoll, hostRoll: !!g.p.firstRoll }; })`);
    T2.P.close();
    check("07.114 in co-op a friend starts with the run's Lucky Start charm", a.friend.length === 1 && a.host.length === 1 && !a.roll, a);
    check("07.114 with Second Draw the friend gets the free first reroll in its place, as the run's own hero does", b.roll && b.hostRoll && b.friend.length === 0, b);
  }
  const fails = checks.filter((x) => !x).length;
  console.log(fails ? "\n" + fails + " failed" : "\nall " + checks.length + " passed");
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
