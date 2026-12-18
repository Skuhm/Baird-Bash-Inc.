/* Play with Friends! and Online PvP bots, in jsdom.
   1. The title's one Play with Friends! button opens a menu that reaches co-op, Online PvP and Local PvP.
   2. A host alone starts each Online PvP mode with bots in the empty seats and the match plays out: bots move,
      fight, take powers and (where tickets are on) buy and use invasion tickets. The host's clock runs fast so a
      whole match fits in the test.
   3. A host and one friend start a 4-seat mode with two bots, and the friend sees all four fighters.
   Usage: NODE_PATH=/tmp/np/node_modules node tests/online-bots.cjs [seconds per mode, default 45] */
const path = require("path");
const { makePage, sleep, until, click } = require("./net-lab.cjs");
const FILE = path.join(__dirname, "..", "index.html");
const SECS = Number(process.argv[2]) || 45;
const SPEED = 8;
const fail = [];
const check = (ok, what) => {
  if (!ok) fail.push(what);
  return ok;
};
const $ = (P, id) => P.w.document.getElementById(id);
function fast(P) {
  // the host's match clock runs SPEED times faster than real time
  P.ev(`(() => { const n = performance.now.bind(performance), t0 = n();
    Object.defineProperty(performance, 'now', { value: () => t0 + (n() - t0) * ${SPEED}, configurable: true }); })()`);
}
async function hostAlone(mode, tickets = true) {
  const H = await makePage(FILE, "host-" + mode);
  fast(H);
  $(H, "netMode").value = mode;
  $(H, "netMode").onchange && $(H, "netMode").onchange();
  $(H, "netTickets").checked = tickets;
  click(H.w, "friendsBtn");
  click(H.w, "arenaOnlineBtn");
  check(!$(H, "friendsPanel").open, mode + ": the menu closes when a mode is picked");
  click(H.w, "netHost");
  await until(() => /^[A-Z2-9]{8}$/.test($(H, "netCode").textContent), 15000, "room code");
  await until(() => !$(H, "netBots").hidden, 5000, mode + " bots button");
  check($(H, "netStart").disabled, mode + ": Start match stays off with empty seats");
  click(H.w, "netBots");
  await until(() => H.ev("!!Online.session?.state"), 5000, mode + " started");
  return H;
}
const snap = (P) =>
  JSON.parse(
    P.ev(`(() => { const c = Online.session, s = c.state;
      return JSON.stringify({ ids: c.ids, t: s.t, done: s.done, end: s.end || null, joined: !!s.joined,
        F: s.fighters.map((p) => ({ x: p.x, z: p.z, hp: p.hp, w: p.w, perks: Object.values(p.perks).reduce((a, b) => a + b, 0),
          offers: p.offers.length })),
        L: s.ledger ? s.ledger.players.map((l) => ({ gold: l.gold, bag: Object.values(l.bag || {}).reduce((a, b) => a + b, 0), visit: !!l.visit })) : null,
        stages: Object.values(s.worlds).map((w) => w.stage), claimed: s.ar ? s.ar.sectors.map((v) => v.claimed.length) : null,
        bosses: s.ar ? s.ar.bosses.length : null }); })()`),
  );
// keep: the host (who stands still in this test) never drops below half health, so the match runs long enough
// for bots to buy and use invasion tickets against it and each other. Test only; the game is unchanged.
async function soloMode(mode, tickets, keep) {
  const H = await hostAlone(mode, tickets);
  const n = H.ev("Online.session.ids.length");
  const first = snap(H);
  const moved = Array(n).fill(0),
    seen = { perks: Array(n).fill(0), gold: Array(n).fill(0), visits: Array(n).fill(0), bag: Array(n).fill(0) };
  let prev = first,
    last = first,
    stagesMax = 0,
    names = "";
  const t0 = Date.now();
  while (Date.now() - t0 < SECS * 1000) {
    await sleep(250);
    if (keep) H.ev("(() => { const p = Online.session.state.fighters[0]; if (p.hp) p.hp = Math.max(p.hp, p.max / 2); })()");
    names += H.ev("[...document.querySelectorAll('#vsTags div')].map((d) => d.hidden ? '' : d.textContent).join('|') + '|'");
    last = snap(H);
    last.F.forEach((p, i) => {
      if (p.hp && prev.F[i].hp && p.w === prev.F[i].w) moved[i] += Math.hypot(p.x - prev.F[i].x, p.z - prev.F[i].z);
      seen.perks[i] = Math.max(seen.perks[i], p.perks);
    });
    if (last.L)
      last.L.forEach((l, i) => {
        seen.gold[i] = Math.max(seen.gold[i], l.gold);
        seen.bag[i] = Math.max(seen.bag[i], l.bag);
        if (l.visit) seen.visits[i]++;
      });
    stagesMax = Math.max(stagesMax, ...last.stages);
    prev = last;
    if (last.done) break;
  }
  const errors = H.errors.map((e) => String(e).split("\n")[0]);
  const bots = last.ids.map((t, i) => (i && t.startsWith("bot:") ? i : -1)).filter((i) => i > 0);
  const out = {
    mode,
    tickets,
    seats: n,
    bots: bots.length,
    simSeconds: Math.round(last.t / 60),
    done: last.done,
    end: last.end,
    showdown: last.joined,
    moved: moved.map((m) => Math.round(m)),
    perks: seen.perks,
    gold: seen.gold,
    tickets: seen.bag,
    visitSamples: seen.visits,
    stages: stagesMax,
    claimed: last.claimed,
    bosses: last.bosses,
    tags: [...new Set(names.split("|").filter((t) => /bot/.test(t)).map((t) => t.split(" ·")[0]))],
    errors,
  };
  check(bots.length === n - 1, mode + ": every empty seat got a bot");
  check(!errors.length, mode + ": no page errors");
  check(bots.every((i) => moved[i] > 3) || bots.reduce((a, i) => a + moved[i], 0) > 3 * bots.length, mode + ": bots move");
  if (keep && tickets) check(seen.bag.some((b, i) => i && b > 0) && seen.visits.some((v, i) => i && v > 0), mode + ": bots buy and use invasion tickets");
  // bots score: power picks, gold from kills, or (in the Arena) cleared rooms
  const scored = (i) => seen.perks[i] > 0 || seen.gold[i] > 0 || (last.claimed && last.claimed[i] > 0);
  check(bots.some(scored), mode + ": bots kill foes or take powers");
  check(/bot/.test(names), mode + ": bots are labeled as bots");
  console.log(JSON.stringify(out));
  H.close();
  return out;
}
async function menus() {
  const P = await makePage(FILE, "menus");
  const d = P.w.document;
  check(["coopBtn", "onlineBtn", "versusBtn"].every((id) => d.getElementById(id).closest("#friendsPanel")), "all three modes sit in the friends menu");
  click(P.w, "friendsBtn");
  check($(P, "friendsPanel").open, "Play with Friends! opens its menu");
  click(P.w, "friendsBack");
  check(!$(P, "friendsPanel").open, "Back closes it");
  click(P.w, "friendsBtn");
  click(P.w, "versusBtn");
  check(!$(P, "friendsPanel").open && $(P, "versusPanel").open, "PvP on this computer opens Local PvP");
  $(P, "versusPanel").close();
  click(P.w, "friendsBtn");
  click(P.w, "coopBtn");
  await sleep(100);
  check(!$(P, "friendsPanel").open, "Co-op run closes the menu");
  const coop = P.ev("!document.getElementById('lobby').classList.contains('hidden')");
  check(coop, "Co-op run opens the co-op lobby");
  check(!P.errors.length, "menus: no page errors " + P.errors.map(String).join(" | "));
  console.log(JSON.stringify({ menus: "checked", open: coop }));
  P.close();
}
async function withFriend() {
  const H = await makePage(FILE, "host-mixed"),
    G = await makePage(FILE, "friend");
  $(H, "netMode").value = "ffa";
  click(H.w, "friendsBtn");
  click(H.w, "arenaOnlineBtn");
  click(H.w, "netHost");
  await until(() => /^[A-Z2-9]{8}$/.test($(H, "netCode").textContent), 15000, "room code");
  click(G.w, "friendsBtn");
  click(G.w, "arenaOnlineBtn");
  $(G, "netPin").value = $(H, "netCode").textContent;
  click(G.w, "netJoin");
  await until(() => H.ev("Online.session.ids?.length") === 2, 15000, "friend seated");
  check(!$(H, "netBots").hidden, "bots button shows with one friend in a 4-seat room");
  click(H.w, "netBots");
  await until(() => G.ev("!!Online.session?.state"), 10000, "friend in match");
  const t0 = Date.now();
  let moved = 0,
    prev = null;
  while (Date.now() - t0 < 15000) {
    G.ev("__T.input && (__T.input.mx = Math.sin(Date.now() / 700), __T.input.my = Math.cos(Date.now() / 900))");
    await sleep(250);
    const f = JSON.parse(G.ev("JSON.stringify(Online.session.state.fighters.map((p) => [p.x, p.z]))"));
    if (prev) moved += Math.hypot(f[2][0] - prev[2][0], f[2][1] - prev[2][1]) + Math.hypot(f[3][0] - prev[3][0], f[3][1] - prev[3][1]);
    prev = f;
  }
  const ids = JSON.parse(G.ev("JSON.stringify(Online.session.ids)"));
  const tags = JSON.parse(G.ev("JSON.stringify([...document.querySelectorAll('#vsTags div')].map((d) => d.textContent).filter(Boolean))"));
  check(ids.length === 4 && ids.slice(2).every((t) => t.startsWith("bot:")), "the friend's game has two bot seats");
  check(moved > 2, "the friend sees the bots move");
  check(!H.errors.length && !G.errors.length, "mixed: no page errors " + [...H.errors, ...G.errors].map(String).join(" | "));
  console.log(JSON.stringify({ mixed: "ffa", ids: ids.map((t) => t.split(":")[0]), botsMovedOnFriendScreen: Math.round(moved), tags }));
  H.close();
  G.close();
}
(async () => {
  await menus();
  await withFriend();
  for (const [mode, tickets, keep] of [
    ["duel", true],
    ["trio", true],
    ["ffa", true, true],
    ["teams", true],
    ["shared", false],
    ["arena", false],
  ])
    await soloMode(mode, tickets, keep);
  console.log(fail.length ? "FAILED:\n- " + fail.join("\n- ") : "all checks passed");
  process.exit(fail.length ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
