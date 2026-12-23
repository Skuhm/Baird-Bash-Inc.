/* The Plunge's long-fall prizes (design plan, section 7, item 2), in jsdom: 8 foes beaten before you land give one more shot for the rest
   of the run, 12 also 10 HP. Real falls: a foe is put under a falling hero, who stomps it, bounces and falls again.
     1. alone: what 7, 8, 11, 12 and 20 pay, in all three biomes; what counts (kills in the air) and what doesn't (stomps a foe survives,
        kills from the ground, lamps); a hit doesn't end a chain and landing does; gold stays as it was; the prize shows as one short word
     2. it lasts through later rooms and zones, and a new run starts without it
     3. saved runs: a run saved with extra shots comes back with them; a run saved before this change comes back as it was
     4. co-op: only the hero who earned it gets it; a hero still falling when a friend ends the room is paid too; one who is down isn't healed
   Run: NODE_PATH=<folder with jsdom and three@0.128.0> node tests/plunge-prizes.cjs [index.html]   (ONLY=solo,save,coop) */
"use strict";
const path = require("path"), file = process.argv[2] || path.join(__dirname, "..", "index.html");
process.env.BUILD = file;
const { makePage } = require("./net-lab.cjs"), { lab } = require("./lab-kit.cjs");
const ONLY = (process.env.ONLY || "").split(",").filter(Boolean), want = (k) => !ONLY.length || ONLY.includes(k);
let bad = 0; const check = (n, ok, i) => { if (!ok) bad++; console.log((ok ? "ok   " : "FAIL ") + n + (ok ? "" : " " + JSON.stringify(i === undefined ? "" : i).slice(0, 700))); };
/* chain(n, o): n foes, one after another, each stomped on a real fall; then the hero drops onto a ledge (o.pool: into the pool) */
const HELP = `window.PP = (() => {
  TUNE.heartChance = 0;   /* no lucky hearts: only the prize may heal */
  const P = {}, clearFoes = () => { for (const e of g.enemies) { e.dead = true; rm(e.mesh); } g.enemies.length = 0; };
  P.pops = []; const seen = new WeakMap();
  P.look = () => { for (const q of POPS) if (q.life > 0 && q.d.textContent && seen.get(q) !== q.d.textContent + q.life.toFixed(1)) P.pops.push(q.d.textContent); };
  P.go = (room, o) => { if (!(o && o.keep)) __T.practice('plunge', room); else enterArea('plunge', room); for (let i = 0; i < 400 && (g.countT > 0 || g.trans > 0 || i < 3); i++) __T.step(); clearFoes(); g.ad.lamps = []; g.twist = null; P.pops.length = 0; };
  P.foe = (type, hp) => { const p = g.p, e = plFoe(type || 'pl_hop', p.x, p.z, { delay: 0, hp: hp || 1 }); e.ai = null; e.lg = -1; e.sy = p.sy - 1.1; return e; };
  P.up = () => { const p = g.p; p.x = p.z = 0; p.sy = -1.5; p.sOn = null; p.svy = 0; for (const L of g.ad.L) if (L.y > -8) L.gone = true; };
  /* one real stomp on a new foe: fall onto it until it is dead or was stomped 'times' times */
  P.stomp = (type, hp, times) => { const p = g.p; p.sy = Math.max(p.sy, -2.5); p.svy = -4; const e = P.foe(type, hp); let c = p.sCombo | 0;
    for (let i = 0; i < 200 && !e.dead; i++) { e.x = p.x; e.z = p.z; p.iframe = 1; __T.step(); P.look(); if (times && (p.sCombo | 0) - c >= times) break; } if (!e.dead) { e.dead = true; rm(e.mesh); } };
  P.land = (pool) => { const A = g.ad, p = g.p; clearFoes(); A.dn = []; if (pool) { for (const L of A.L) L.gone = true; p.sy = A.bot + 0.6; } else { A.L.push({ x: 0, z: 0, w: 2, d: 2, y: p.sy - 0.6, bio: A.bio }); shVis(); } p.svy = -2;
    for (let i = 0; i < 60 && p.sOn === null; i++) { __T.step(); P.look(); } };
  P.chain = (n, pool) => { P.up(); for (let i = 0; i < n; i++) P.stomp(); P.land(pool); };
  P.now = () => ({ x: g.extraShots | 0, max: g.p.ammoMax, am: g.p.ammo, hp: g.p.hp, gold: g.gold, pops: [...new Set(P.pops)].filter(t => /SHOT|HP/.test(t)) });
  return P;
})(); 1`;
const pageOf = async (label, o) => { const p = await makePage(file, label, o); p.ev(HELP); return { p, J: (c) => JSON.parse(p.ev("JSON.stringify((()=>{" + c + "})())")) }; };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

async function solo() {
  const { p, J } = await pageOf("prizes");
  for (const room of [0, 1, 2]) {
    const name = ["Root", "Bone", "Hollow"][room];
    const r = J(`const o = {}; for (const n of [7, 8, 11, 12, 20]) { PP.go(${room}); g.p.hp = 50; PP.chain(n); o[n] = PP.now(); } return o;`);
    check(name + ": 7 pays nothing, 8 and 11 one shot, 12 and 20 one shot and 10 HP",
      eq([7, 8, 11, 12, 20].map((n) => [r[n].x, r[n].max, r[n].hp]), [[0, 8, 50], [1, 9, 50], [1, 9, 50], [1, 9, 60], [1, 9, 60]]), r);
    check(name + ": the prize shows once, in a few words", eq([r[7].pops, r[8].pops, r[12].pops], [[], ["+1 SHOT"], ["+1 SHOT, +10 HP"]]), r);
  }
  const q = J(`const o = {};
    PP.go(0); g.p.hp = 50; PP.chain(12, true); o.pool = Object.assign(PP.now(), { done: g.roomDone });
    PP.go(0); PP.chain(8); PP.up(); g.ad.L.length = 0; for (let i = 0; i < 8; i++) PP.stomp(); PP.land(); o.twice = PP.now();
    PP.go(0); PP.chain(4); PP.up(); for (let i = 0; i < 4; i++) PP.stomp(); PP.land(); o.split = PP.now();
    PP.go(0); PP.up(); for (let i = 0; i < 3; i++) PP.stomp('pl_hop', 100000, 5); o.tough = { combo: g.p.sCombo, kills: g.p.sKills }; PP.land(); Object.assign(o.tough, PP.now());
    PP.go(0); for (let i = 0; i < 9; i++) { const e = PP.foe(); e.off = false; kill(e); } o.ground = { sOn: g.p.sOn, kills: g.p.sKills | 0 };
    PP.go(2); PP.up(); for (let i = 0; i < 8; i++) PP.stomp('pl_lamp'); o.lamps = { combo: g.p.sCombo, kills: g.p.sKills | 0 };
    PP.go(0); PP.up(); for (let i = 0; i < 4; i++) PP.stomp(); g.p.iframe = 0; g.p.dashI = 0; o.hit = hurtPlayer(1, 1, 1, false, g.p); for (let i = 0; i < 4; i++) PP.stomp(); PP.land(); o.afterHit = PP.now();
    PP.go(0); PP.up(); g.p.ammo = 8; for (let i = 0; i < 8; i++) { const e = PP.foe('pl_hop', 1); e.sy = g.p.sy - 3; g.p.svy = 0; g.p.shotCd = 0; g.p.lastBolt = -9; __T.input.shoot = true; for (let k = 0; k < 60 && !e.dead; k++) { e.x = g.p.x; e.z = g.p.z; g.p.sy = Math.max(g.p.sy, -2.5); __T.step(); } __T.input.shoot = false; __T.step(); g.p.ammo = 8; }
    o.shots = { kills: g.p.sKills | 0, combo: g.p.sCombo | 0 }; PP.land(); Object.assign(o.shots, PP.now());
    PP.go(0); PP.chain(12); o.full = PP.now();
    PP.go(2); PP.up(); for (let i = 0; i < 8; i++) PP.stomp(); g.p.ammo = 3; PP.land(); o.hollow = PP.now();
    return o;`);
  check("a chain that ends in the pool is paid too, once", q.pool.done && q.pool.x === 1 && q.pool.hp === 60, q.pool);
  check("each long chain pays: two of 8 give two shots", q.twice.x === 2 && q.twice.max === 10, q.twice);
  check("landing ends a chain: 4 and 4 pay nothing", q.split.x === 0, q.split);
  check("15 stomps on foes that survive them are no kills", q.tough.combo === 15 && q.tough.kills === 0 && q.tough.x === 0, q.tough);
  check("kills from a ledge don't count", q.ground.sOn !== null && q.ground.kills === 0, q.ground);
  check("lamps don't count", q.lamps.combo === 8 && q.lamps.kills === 0, q.lamps);
  check("a hit doesn't end the chain", q.hit !== false && q.afterHit.x === 1, [q.hit, q.afterHit]);
  check("foes shot on the way down count", q.shots.kills === 8 && q.shots.combo === 0 && q.shots.x === 1, q.shots);
  check("at full health 12 adds no HP and says only the shot", q.full.hp === 100 && eq(q.full.pops, ["+1 SHOT"]), q.full);
  check("Hollow Falls still doesn't reload on landing: only the new shot is added", q.hollow.am === 4 && q.hollow.max === 9, q.hollow);
  const gold = J(`const o = []; for (const n of [2, 3, 8]) { PP.go(0); PP.up(); for (let i = 0; i < n; i++) PP.stomp(); const g0 = g.gold; PP.land(); o.push(g.gold - g0); } return o;`);
  check("chain gold is as it was: nothing under 3 stomps, then 1 a stomp", eq(gold, [0, 3, 8]), gold);
  const stay = J(`const o = {}; __T.start(1); g.ui = null; g.queue = []; PP.go(0, { keep: true }); PP.chain(8); o.got = PP.now().max; enterArea('plunge', 1); o.next = g.p.ammoMax; enterArea('bullet', 0); o.zone = g.p.ammoMax;
    __T.start(1); o.fresh = [g.extraShots | 0, g.p.ammoMax]; return o;`);
  check("the shot lasts into the next room and zone, and a new run starts with 8", stay.got === 9 && stay.next === 9 && stay.zone === 9 && eq(stay.fresh, [0, 8]), stay);
  check("no page errors", !p.errors.length, p.errors.slice(0, 3)); p.close();
}

async function save() {
  const A = await pageOf("saveA", { local: { bbi_route: "map" } });
  const a = A.J(`startGame(1); let n = 0; while (g.ui && n++ < 40) { if (g.ui === 'pick') choose(0); else leaveShop(); } for (let i = 0; i < 5; i++) update(STEP); const base = g.p.ammoMax; g.extraShots = 2; syncMag(true); const ok = runAuto(true); return { base, ok, max: g.p.ammoMax, runId: g.runId };`);
  const local = JSON.parse(A.p.ev("JSON.stringify(Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)])))")); A.p.close();
  const back = async (label, edit) => { const o = JSON.parse(local.bbi_run); if (edit) edit(o); const B = await pageOf(label, { local: Object.assign({}, local, { bbi_run: JSON.stringify(o) }) });
    const r = B.J(`const ok = runResume(); return { ok, runId: g.runId, x: g.extraShots | 0, max: g.p.ammoMax, am: g.p.ammo, mode: g.mode, fresh: (__T.start(1), [g.extraShots | 0, g.p.ammoMax]) };`); B.p.close(); return r; };
  const b = await back("saveB");
  check("a saved run comes back with its extra shots", a.ok && b.ok && b.runId === a.runId && b.x === 2 && b.max === a.base + 2 && b.am === a.base + 2, [a, b]);
  const c = await back("saveC", (o) => { delete o.b.extraShots; o.g.extraShots = 0; o.p.ammoMax = o.p.ammo = a.base; });
  check("a run saved by the game as it was before comes back too", c.ok && c.runId === a.runId && c.x === 0 && c.max === a.base, c);
  check("a new run after a resumed one starts without them", b.fresh[0] === 0 && c.fresh[0] === 0 && b.fresh[1] === c.fresh[1], [b.fresh, c.fresh]);
}

async function coop() {
  const T = await lab("coop", 2, { map: 0 }); T.ev(HELP); T.L("L.clearUi(), L.step(10)");
  const enter = () => { T.L("L.reach(L.at(0, () => { g.ui = null; enterArea('plunge', 0); g.countT = 0; g.twist = null; for (const e of g.enemies) { e.dead = true; rm(e.mesh); } g.enemies.length = 0; for (const q of g.ps) { q.maxHp = 100; q.hp = 50; } }))"); T.L("L.step(5)"); };
  const beat = (seat, n, then) => T.L(`L.reach(L.at(0, () => { const q = L.hero(${seat}); for (const L2 of g.ad.L) if (L2.y > -8) L2.gone = false; q.sOn = null; q.sy = -1.5; q.svy = 0; for (let i = 0; i < ${n}; i++) { const e = plFoe('pl_hop', q.x, q.z, { delay: 0, hp: 1 }); e.sy = q.sy - 3; e.lg = -1; withP(q, () => kill(e)); } ${then || ""} }))`);
  const read = () => T.J("L.read(0, () => [0, 1].map(s => { const q = L.hero(s); return withP(q, () => [g.extraShots | 0, q.ammoMax, Math.round(q.hp)]); }))");
  enter(); const r0 = read(); beat(1, 12); T.L("L.step(90)"); const r1 = read();
  check("co-op: the friend's chain of 12 pays the friend alone", eq(r0, [[0, r0[0][1], 50], [0, r0[1][1], 50]]) && eq(r1, [r0[0], [1, r0[1][1] + 1, 60]]), [r0, r1]);
  beat(0, 8); T.L("L.step(90)"); const r2 = read();
  check("co-op: the host's chain of 8 pays the host alone", eq(r2, [[1, r0[0][1] + 1, 50], r1[1]]), r2);
  enter(); beat(1, 8, "const h = L.hero(0); g.ad.L.forEach(L2 => { L2.gone = true; }); h.sOn = null; h.sy = g.ad.bot + 0.3; h.svy = -3;"); T.L("L.step(20)"); const r3 = read(), done = T.J("L.read(0, () => g.roomDone)");
  check("co-op: a hero still falling when a friend reaches the pool is paid", done && r3[1][0] === 2 && r3[0][0] === 1, [done, r3]);
  enter(); beat(1, 12, "q.down = true; q.hp = 0;"); T.L("L.step(90)"); const r4 = read();
  check("co-op: a hero who is down isn't healed by it", r4[1][2] === 0, r4);
  check("co-op: no page errors", !T.P.errors.length, T.P.errors.slice(0, 3)); T.P.close();
}
(async () => {
  if (want("solo")) await solo(); if (want("save")) await save(); if (want("coop")) await coop();
  console.log(bad ? bad + " FAILED" : "ALL PASS"); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log("FAIL " + e.stack); process.exit(1); });
