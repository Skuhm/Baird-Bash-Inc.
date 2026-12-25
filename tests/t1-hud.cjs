/* Testing 1 T1-03: once a room is over, its spent countdown leaves the screen (jsdom, the game's own step and HUD).
   For each objective the room is played to its end by the game's own rules (a test aid only moves the room clock near its deadline,
   gives the hero health the room cannot take, or carries the relic to the door / fills the light meter):
     1. Trap Vault relic room, the deadline missed: the last live second shows TIME 1s; at the deadline the clock shows TIME UP (not a red
        TIME 0s) and the goal line drops the clock; the loss is counted once; the exits open with no spent clock; three seconds on the
        clock is gone; the next room starts its own clock (TIME 210s or 150s, not marked done).
     2. Trap Vault relic delivered: CLEARED.
     3. Hold the Light (a survival room) cleared by filling the meter, and run out of time: CLEARED, then TIME UP; never TIME 0s.
     4. A boss room (the Sarcophagus) won: CLEARED, and no clock afterwards.
     5. The words only: deadlines are unchanged (Vault / Light 210 / 60 by default and 150 / 40 at original size), and a room still running shows its clock.
   BUILD=<file> runs another build (the negative control: 50fc866 shows TIME 0s once the room is over).
   Run: NODE_PATH=<folder with jsdom and three@0.128.0> node tests/t1-hud.cjs */
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const { makePage, sleep } = require("./net-lab.cjs");
const file = path.resolve(process.env.BUILD || path.join(__dirname, "..", "index.html"));
const raw = fs.readFileSync(file, "utf8");
console.log("BUILD " + file + " sha256 " + crypto.createHash("sha256").update(raw).digest("hex"));
const html = raw.replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK");
const checks = [];
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 1400))); };
async function runSize(original) {
  const vault = original ? 150 : 210, hold = original ? 40 : 60;
  console.log(original ? "Original floor" : "Default floor");
  const p = await makePage(file, "t1hud", { html });
  await sleep(200);
  const J = (body) => JSON.parse(p.ev("JSON.stringify((() => { " + body + " })())"));
  try {
    if (original) J("bigN = 1; return true;");
    J(`localStorage.setItem('bbi_route', 'classic'); startGame(1); while (g.ui === 'pick') choose(0); g.trans = 0; HUDO.gtxt = 1; hudoApply(); return 1;`);
    /* the HUD as drawn: the clock element and the goal line */
    const HUD = `(() => { updateHud(); const c = $('goalClock'); return { clock: c.classList.contains('on') ? c.textContent : '', low: c.classList.contains('low'), done: c.classList.contains('done'), lbl: $('goalLbl').textContent }; })()`;
    const steps = (n, stop) => J(`const out = []; for (let i = 0; i < ${n}; i++) { window.__T.step(); const h = ${HUD}; out.push(Object.assign({ t: +g.roomT.toFixed(3), over: !!g.roomDone, won: !!g.roomWon, exits: !!g.exitOpen }, h)); if (${stop || "false"}) break; } return out;`);
    const sturdy = `if (g.p) { g.p.maxHp = 9999; g.p.hp = 9999; }`;

    /* 1. relic room, deadline missed */
    const v0 = J(`enterArea('vault', 0); g.trans = 0; g.countT = 0; ${sturdy} const lim = vaultLimit(); g.roomT = lim - 1.2; return { lim, lost: g.roomsLost, won: g.roomsWon, hp: g.p.hp };`);
    const seq = steps(200, "g.roomDone");
    const live = seq.filter((o) => !o.over), done = seq.filter((o) => o.over);
    check("relic room: the last live second shows TIME 1s (the clock counts down to its deadline as before)", live.length > 0 && live[live.length - 1].clock === "TIME 1s", live.slice(-2));
    check("relic room: at the deadline the room ends lost and the clock shows TIME UP (not marked low), never TIME 0s; the goal line drops the clock",
      done.length === 1 && !done[0].won && done[0].clock === "TIME UP" && done[0].done && !done[0].low && !/\b0s\b/.test(done[0].lbl) && /TIME UP$/.test(done[0].lbl) && /DART HALL/.test(done[0].lbl), done[0]);
    check("relic room: the expected deadline ends the room", v0.lim === vault && done.length === 1 && done[0].t >= vault - 1e-6 && done[0].t < vault + 0.05, { lim: v0.lim, t: done[0] && done[0].t });
    const after = steps(400, "g.exitOpen && i > 120");
    const a1 = J(`return { lost: g.roomsLost, won: g.roomsWon, exits: !!g.exitOpen, doors: (g.rdoors || []).length, hint: $('hint').textContent };`);
    check("relic room: the loss is counted once, and the exits open", a1.lost === v0.lost + 1 && a1.won === v0.won && a1.exits && a1.doors >= 1, { before: v0, after: a1 });
    check("relic room: while the exits are chosen no step shows a spent clock (TIME 0s or any TIME n)", after.every((o) => !/^TIME \d/.test(o.clock) && !/\b0s\b/.test(o.lbl)), after.filter((o) => /^TIME \d/.test(o.clock) || /\b0s\b/.test(o.lbl)).slice(0, 2));
    await sleep(3200);
    const late = J(`return ${HUD};`);
    check("relic room: three seconds on, the outcome leaves the clock (nothing shown) and the goal line still says how the room ended", late.clock === "" && /TIME UP$/.test(late.lbl), late);
    const nx = J(`const d = (g.rdoors || []).find(x => !x.locked) || g.rdoors[0]; takeDoor(d); for (let i = 0; i < 600 && (g.trans > 0 || g.scene !== 'area'); i++) window.__T.step(); g.countT = 0; return Object.assign({ scene: g.scene, area: g.area, room: g.areaRoom, t: g.roomT }, ${HUD});`);
    check("relic room: the next room starts its own clock (full time or just under, not marked done)", nx.scene === "area" && nx.room >= 1 && nx.area === "vault" && nx.t >= 0 && nx.t < 1 && nx.clock === "TIME " + Math.ceil(vault - nx.t) + "s" && !nx.done, nx);

    /* 2. relic delivered */
    J(`enterArea('vault', 0); g.trans = 0; g.countT = 0; ${sturdy} const A = g.ad, R = A.relic; R.st = 1; R.k = 0; g.p.x = 0; g.p.z = D - 0.9; return 1;`);
    const won = steps(30, "g.roomDone").filter((o) => o.over)[0];
    check("relic delivered: the room ends won and the clock shows CLEARED, the goal line no clock", won && won.won && won.clock === "CLEARED" && !/\b\d{1,3}s\b/.test(won.lbl), won);

    /* 3. Hold the Light: meter full, then out of time */
    J(`enterRoom({ kind: 'hold', reward: 'gold' }); g.trans = 0; g.countT = 0; ${sturdy} g.meter = 0.995; if (g.zone) { g.p.x = g.zone.x; g.p.z = g.zone.z; } return 1;`);   /* the hero in the light with the meter nearly full: the game's own rule fills it and ends the room won */
    const hw = steps(240, "g.roomDone").filter((o) => o.over)[0];
    check("Hold the Light cleared (meter full): CLEARED, no clock", hw && hw.won && hw.clock === "CLEARED" && !/\b\d{1,3}s\b/.test(hw.lbl), hw);
    const hl0 = J(`enterRoom({ kind: 'hold', reward: 'gold' }); g.trans = 0; g.countT = 0; ${sturdy} g.meter = 0; g.roomT = ${hold} - 0.9; return g.roomT;`);
    const hseq = steps(200, "g.roomDone"), hl = hseq.filter((o) => o.over)[0];
    check("Hold the Light out of time: the last live second shows TIME 1s, then TIME UP, never TIME 0s", hl && hl.t >= hold - 1e-6 && hl.t < hold + 0.05 && !hl.won && hl.clock === "TIME UP" && hseq.filter((o) => !o.over).slice(-1)[0].clock === "TIME 1s" && hseq.every((o) => o.clock !== "TIME 0s"), { start: hl0, hold, last: hseq.slice(-2) });

    /* 4. boss room */
    J(`enterArea('vault', 3); g.trans = 0; g.countT = 0; ${sturdy} return 1;`);
    const b0 = J(`return ${HUD};`);
    J(`const b = g.enemies.find(e => e.id === g.ad.slabId && !e.dead); if (b) { b.phase = 3; b.hp = 0.0001; } return !!b;`);
    J(`for (const e of g.enemies) if (e.id === g.ad.slabId && !e.dead) { e.hp = 0; kill(e); } return 1;`);
    const bw = steps(120, "g.roomDone").filter((o) => o.over)[0];
    check("boss room won: CLEARED, and the boss line carries no clock before or after", bw && bw.won && bw.clock === "CLEARED" && !/^TIME/.test(b0.clock), { before: b0, end: bw });

    /* 5. a running room keeps its clock */
    const run = J(`enterArea('vault', 0); g.trans = 0; g.countT = 0; ${sturdy} g.roomT = 20; window.__T.step(); return ${HUD};`);
    check("a room still running shows its clock after 20 seconds", run.clock === "TIME " + (vault - 20) + "s" && !run.done, run);
    check("no game errors", p.errors.length === 0, p.errors.slice(0, 3).map(String));
  } catch (e) { check("could not run: " + String(e && e.stack || e).slice(0, 600), false); }
  finally { p.close(); }
}
(async () => {
  await runSize(false);
  await runSize(true);
  const pass = checks.filter(Boolean).length;
  console.log((pass === checks.length ? "ALL PASS " : "FAILED ") + pass + "/" + checks.length);
  process.exit(pass === checks.length ? 0 : 1);
})();
