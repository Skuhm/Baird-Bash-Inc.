// The match rules were split into steer / aims / arm so guests can predict their own hero with the host's own code.
// This replays long random matches through the build before that split and the build after it and checks that
// every tick ends in exactly the same state.
const test = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  { execSync } = require("node:child_process");
const load = (html) =>
  Function(html.slice(html.indexOf("const InvasionRules ="), html.indexOf("// Invite-only sessions")) + ";return Battle")();
const before = process.env.BEFORE || "245094b";
const Old = load(execSync("git show " + before + ":index.html", { maxBuffer: 1 << 26 }).toString());
const New = load(fs.readFileSync("index.html", "utf8"));
function seeded(seed) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function run(B, mode, seed, ticks, extra = {}) {
  const real = Math.random;
  Math.random = seeded(seed);
  const pick = seeded(seed ^ 0x5bd1e995);
  try {
    const s = B.create({ mode, hp: 0, dmg: 0.1, invade: true, growth: "balanced", ...extra });
    for (const p of s.fighters) p.hp = p.max = 400;
    const out = [];
    let held = s.fighters.map(() => [0, 0, 0, 0, 0]);
    for (let t = 0; t < ticks && !s.done; t++) {
      if (t % 20 === 0)
        held = s.fighters.map(() => {
          const r = pick();
          return [pick() * 2 - 1, pick() * 2 - 1, r < 0.3 ? pick() * 2 - 1 : 0, r < 0.3 ? pick() * 2 - 1 : 0, Math.floor(pick() * 8)];
        });
      B.tick(s, held);
      if (t % 30 === 0) {
        for (const p of s.fighters) if (p.offers?.length) B.action(s, p.i, ["pick", p.offers[0].options[0], p.offers[0].source]);
        if (s.ledger && t % 300 === 0) for (const p of s.fighters) B.action(s, p.i, ["buy", "visitor"]);
      }
      if (t % 50 === 0) out.push(JSON.stringify(s));
    }
    out.push(JSON.stringify(s));
    return out;
  } finally {
    Math.random = real;
  }
}
for (const mode of ["duel", "trio", "ffa", "teams", "shared", "arena"])
  test("same match before and after the split: " + mode, () => {
    for (const seed of [1, 7, 42]) {
      const a = run(Old, mode, seed, 6000, mode === "teams" ? { pairs: seed % 2 === 1 } : {}),
        b = run(New, mode, seed, 6000, mode === "teams" ? { pairs: seed % 2 === 1 } : {});
      assert.equal(a.length, b.length, mode + " seed " + seed + " length");
      for (let i = 0; i < a.length; i++) assert.equal(b[i], a[i], mode + " seed " + seed + " sample " + i);
    }
  });
test("a guest predicting its own hero with steer lands where the host puts it", () => {
  const s = New.create({ mode: "duel", hp: 0, dmg: 0, invade: false, growth: "balanced" });
  for (let t = 0; t < 200; t++) New.tick(s, []);
  const ghost = structuredClone(s.fighters[1]);
  const L = { cfg: s.cfg, ar: null };
  const pick = seeded(3);
  for (let t = 0; t < 300; t++) {
    const c = [pick() * 2 - 1, pick() * 2 - 1, 0, 0, t % 50 === 0 ? 4 : 0];
    New.tick(s, [null, c]);
    New.steer(L, ghost, c, null);
    New.arm(ghost, c[4]);
    assert.ok(Math.hypot(ghost.x - s.fighters[1].x, ghost.z - s.fighters[1].z) < 1e-9, "tick " + t);
  }
});
