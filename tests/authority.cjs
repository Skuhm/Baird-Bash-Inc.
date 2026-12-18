// Exercise the authority code embedded in the shipped single-file build.
const test = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
const html = fs.readFileSync("index.html", "utf8");
const B = Function(
  html.slice(html.indexOf("const InvasionRules ="), html.indexOf("// Invite-only sessions")) +
    ";return Battle",
)();
const create = (mode, settings = {}) =>
  B.create({ mode, hp: 0, dmg: 0, invade: true, growth: "balanced", ...settings });
const step = (s, n, c = []) => {
  while (n--) B.tick(s, c);
};
test("independent worlds, price, no stale spending, invader death, defender resumption", () => {
  const s = create("ffa");
  step(s, 195);
  assert(B.action(s, 0, ["buy", "visitor"]));
  assert(!B.action(s, 0, ["buy", "visitor"]));
  assert(!B.action(s, 0, ["enter", "visitor", 0]));
  assert(B.action(s, 0, ["enter", "visitor", 1]));
  const home = structuredClone(s.worlds[0]);
  step(s, 25);
  assert.deepEqual(s.worlds[0], home);
  assert.equal(s.ledger.players[0].gold, 0);
  assert(!B.action(s, 1, ["enter", "visitor", 2]));
  B.deaths(s, [0]);
  assert(!B.action(s, 0, ["leave"]));
  assert(!s.done);
  B.deaths(s, [2, 3]);
  assert.equal(s.end, "P2 wins!");
});
test("shared allies keep their world moving and never damage each other", () => {
  const s = create("teams", { pairs: true });
  assert.equal(Object.keys(s.worlds).length, 2);
  assert(!B.canFight(s, s.fighters[0], s.fighters[2]));
  B.action(s, 0, ["buy", "overtime"]);
  assert(B.action(s, 0, ["enter", "overtime", 1]));
  assert(!B.action(s, 0, ["leave"]));
  step(s, 205);
  assert.equal(s.worlds[0].clock, 25);
  B.deaths(s, [1]);
  assert(s.ledger.players[0].visit);
  B.deaths(s, [3]);
  assert.equal(s.end, "Blue wins!");
});
test("three encounters award power picks, then living opponents meet", () => {
  const s = create("duel", { invade: false });
  assert(!B.action(s, 1, ["buy", "visitor"]));
  s.fighters.forEach((p) => {
    p.hp = p.max = 500;
    p.perks.bolt = 20;
  });
  for (let i = 0; i < 2400 && !s.joined; i++)
    B.tick(s, [
      [0, 0, 0, 0, 2],
      [0, 0, 0, 0, 2],
    ]);
  assert(s.joined);
  assert.equal(s.fighters[0].offers.length, 3);
  assert(B.canFight(s, ...s.fighters));
  assert.deepEqual(B.inventory(s, s.fighters[0]), []);
});
test("arena rewards, center rush, sector lock and last boss unlock", () => {
  const s = create("arena"),
    p = s.fighters[0],
    q = s.fighters[1],
    w = s.worlds[0];
  p.perks.reach = 1;
  p.perks.edge = 100;
  p.hp = 999;
  q.hp = 999;
  step(s, 181, [[0, 0, 0, 0, 1]]);
  step(s, 20, [[0, 0, 0, 0, 2]]);
  assert.equal(p.offers.length, 1);
  const offer = p.offers[0];
  assert.equal(new Set(offer.options).size, 3);
  assert(B.action(s, 0, ["pick", offer.options[0], offer.source]));
  assert(!B.action(s, 0, ["pick", offer.options[0], offer.source]));
  step(s, 180, [
    [0, 1, 0, 0, 0],
    [0, 0, 0, -1, 0],
  ]);
  assert.equal(B.zoneOf(p).room, "center");
  assert(!B.canFight(s, p, q));
  step(s, 100, [[1, 0, 0, 0, 0]]);
  assert.equal(B.zoneOf(p).room, "center");
  p.perks.bolt = 100;
  for (let i = 0; i < 300 && s.ar.bosses.length; i++) B.tick(s, [[0, 0, 0, 0, 2]]);
  assert.equal(s.ar.bosses.length, 0);
  assert(B.canFight(s, p, q));
  step(s, 70, [[1, 0, 0, 0, 0]]);
  assert.equal(B.zoneOf(p).sector, 1);
  assert.equal(p.offers.filter((o) => o.source === "boss").length, 1);
  assert(w.foes.some((e) => e.kind === "mini"));
});
test("PvPvE starts shared, with PvP and PvE both live and no tickets", () => {
  const s = create("shared");
  assert(s.joined);
  assert(!s.ledger);
  assert.equal(s.worlds[0].foes.length, 2);
  assert(B.canFight(s, s.fighters[0], s.fighters[1]));
  B.deaths(s, [0, 1, 2]);
  assert.equal(s.end, "P4 wins!");
});
