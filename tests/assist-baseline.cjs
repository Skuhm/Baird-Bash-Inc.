// Accessibility acceptance A01: with Standard controls and the classic rules, the game plays exactly as it did before assists.
// The same seeded run and the same presses go into the build before assists (git fb4a675, or BASE=<file>) and into this one; every
// half second the whole visible state is compared: heroes, foes, shots, gold, score, builds, rooms.
// Usage: NODE_PATH=<jsdom, three@0.128> node tests/assist-baseline.cjs   (ZONES=crawl,vault,... SECS=20)
"use strict";
const path = require("path"), fs = require("fs"), os = require("os"), { execFileSync } = require("child_process");
const { makePage } = require("./net-lab.cjs");
const NEW = path.join(__dirname, "..", "index.html"), SECS = +(process.env.SECS || 20);
const ZONES = (process.env.ZONES || "run,crawl,bullet,crucible,drum,plunge,swarm,trials,vault").split(",");
let base = process.env.BASE;
if (!base) { base = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "bbi-")), "base.html"); fs.writeFileSync(base, execFileSync("git", ["-C", path.join(__dirname, ".."), "show", "fb4a675:index.html"], { maxBuffer: 1 << 27 })); }
const SEED = `(() => { let s = 0; window.__seed = n => { s = n >>> 0; }; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })()`;
const SNAP = `(() => { const r = v => typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : v, p = g.p; return JSON.stringify({ m: g.mode, sc: g.scene, a: g.area, rn: g.roomN, ui: g.ui, t: r(g.t), p: p && [p.x, p.z, p.hp, p.maxHp, p.ammo, p.dashCharges, p.face, p.combo, p.iframe].map(r), gold: g.gold, score: r(g.score), stars: g.stars, bl: g.bl, ch: g.charms, hits: g.hitsTaken, kills: g.kills, e: g.enemies.map(e => [e.type, r(e.x), r(e.z), r(e.hp), e.st]), sh: (g.shots || []).length, te: g.teles.length, done: g.roomDone, won: g.roomWon }); })()`;
const DRIVE = (z, i) => `(() => { const I = __T.input, n = ${i}; I.mx = Math.sin(n / 37); I.my = Math.cos(n / 53); const ks = __T.keys; if (n % 9 === 0) __T.ev("press.attack = true"); if (n % 71 === 0) __T.ev("press.dash = true"); if (n % 113 === 0) __T.ev("press.jump = true"); if (__T.g.ui === 'pick' && n % 40 === 0) __T.pick(0); if (__T.g.ui === 'shop' && n % 90 === 0) __T.leave(); __T.step(); })()`;
(async () => {
  let bad = 0;
  await Promise.all(ZONES.map(async (z) => {
    /* the dice are loaded before the game reads them, and its clock stands still, so both builds roll the same */
    const P = await Promise.all([[base, "old"], [NEW, "new"]].map(([f, l]) => makePage(f, l, { html: fs.readFileSync(f, "utf8").replace("<head>", "<head><script>" + SEED + "; Date.now = () => 1766500000000;</script>") })));
    const go = (c) => P.map((p) => p.ev(c));
    go(SEED); go("__seed(" + (z.length * 977 + 5) + ")");
    go(z === "run" ? "__T.start(1)" : `__T.practice(${JSON.stringify(z)}, 0)`);
    let same = 0, at = -1, a = "", b = "";
    for (let i = 1; i <= SECS * 60; i++) {
      go(DRIVE(z, i));
      if (i % 30 === 0) { [a, b] = go(`__T.ev(${JSON.stringify(SNAP)})`); if (a !== b) { at = i; break; } same++; }
    }
    const err = P[1].errors.length;
    if (at >= 0 || err) bad++;
    console.log((at < 0 && !err ? "ok   " : "FAIL ") + z + ": " + same + " of " + SECS * 2 + " snapshots identical" + (at >= 0 ? "\n  first difference at step " + at + "\n  old " + a.slice(0, 700) + "\n  new " + b.slice(0, 700) : "") + (err ? " errors " + P[1].errors[0] : ""));
    P.forEach((p) => p.close());
  }));
  console.log(bad ? bad + " FAILED" : "ALL OK");
  process.exit(bad ? 1 : 0);
})();
