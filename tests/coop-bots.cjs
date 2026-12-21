// Co-op bots (V, Dec 18): bots take the empty seats of a campaign co-op run.
// 1. On this computer: Play with Friends! > Co-op run · bots, with no room and nothing online. The run starts with
//    the player and three bots; the bots move, fight, take their own picks, show on the tag line, and the game
//    really pauses. Going back to the menu leaves bot mode, so the title's own Start is a plain solo run again.
// 2. Online, a host and one friend with "Bots fill empty seats" on: both phones run the same two bots, and the
//    fingerprints and the bots' positions agree on both phones (no "out of sync").
// 3. Online, a host alone with bots on: the run starts without any friend.
// Usage: NODE_PATH=<node_modules with jsdom, three@0.128> node tests/coop-bots.cjs
"use strict";
const path = require("path");
const { setLink, useProfile, makePage, sleep, until } = require("./net-lab.cjs");
const file = process.env.BUILD || path.join(__dirname, "..", "index.html");

const btns = (P) => [...P.w.document.querySelectorAll("#lobbyBody button")];
const btn = (P, text) => {
  const b = btns(P).find((x) => x.textContent.trim() === text);
  if (!b) throw Error(P.label + ": no button " + text + " in " + P.w.document.getElementById("lobbyBody").textContent.slice(0, 200));
  b.click();
};
const rs = (P, e) => P.ev("(()=>{const RS=window.__RS;return " + e + "})()");
const BOTS = "JSON.stringify(g.ps.filter(q => q.bot).map(q => [q.slot, +q.x.toFixed(5), +q.z.toFixed(5), Math.round(q.hp * 100), q.dead ? 1 : 0, q.down ? 1 : 0]))";

// a person on each phone: walks about, swings and shoots, takes the first card of any pick and leaves the shop
function people(pages) {
  let on = true;
  const loop = async (P, k) => {
    let t = 0;
    while (on) {
      const I = P.w.__T.input;
      if (t % 5 === 0) {
        const a = Math.random() * 6.3;
        I.moveX = Math.cos(a) * 0.7;
        I.moveY = Math.sin(a) * 0.7;
      }
      I.attack = Math.random() < 0.45;
      I.shoot = Math.random() < 0.3;
      if (t % 7 === 3) try { P.ev("(g.ui === 'pick' && choose(0), g.ui === 'shop' && leaveShop(), !document.getElementById('personnel').classList.contains('hidden') && pfClose(), 0)"); } catch (e) { /* between screens */ }   /* walking onto the Crossroads File desk opens the File (Audit 2 16.22): close it, as a player would */
      t++;
      await sleep(60 + k * 9);
    }
    Object.assign(P.w.__T.input, { moveX: 0, moveY: 0, attack: false, shoot: false, dash: false });
  };
  const runs = pages.map((P, k) => loop(P, k));
  return async () => {
    on = false;
    await Promise.all(runs);
  };
}
// watch the bots for a while on one phone: how far each walks, whether it swings or shoots, its picks
async function watchBots(P, ms) {
  const seen = {};
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const s = JSON.parse(P.ev(`JSON.stringify(g.mode === 'play' ? g.ps.filter(q => q.bot).map(q => ({ k: q.slot, x: q.x, z: q.z, y: q.y || 0,
      busy: (q.swingT > 0 || q.ammo < q.ammoMax || q.shotCd > 0) ? 1 : 0,
      insp: withP(q, () => g.insp || null), pick: !!(q.nx && q.nx.gpick) })) : [])`));
    for (const b of s) {
      const o = seen[b.k] || (seen[b.k] = { moved: 0, busy: 0, insp: null, picks: 0, last: null });
      if (o.last) o.moved += Math.hypot(b.x - o.last.x, b.z - o.last.z, b.y - o.last.y);
      o.last = b;
      o.busy += b.busy;
      o.insp = o.insp || b.insp;
      o.picks += b.pick ? 1 : 0;
    }
    await sleep(120);
  }
  for (const o of Object.values(seen)) {
    o.moved = +o.moved.toFixed(2);
    delete o.last;
  }
  return seen;
}
// record the bots at one shared step on every phone, then wait until every phone has confirmed past it
async function botsAt(pages, tag) {
  const now = Math.max(...pages.map((P) => rs(P, "RS.f")));
  const F = Math.ceil((now + 90) / 30) * 30;
  for (const P of pages) P.ev(`(window.__RB.atF = window.__RB.atF || {})[${F}] = () => { window.__bsnap = window.__bsnap || {}; window.__bsnap[${F}] = ${BOTS}; }`);
  await until(() => pages.every((P) => rs(P, "Math.min(RS.f, window.__RS.T.conf())") > F + 5), 30000, tag + " confirm");
  const snaps = pages.map((P) => P.ev(`window.__bsnap && window.__bsnap[${F}]`));
  return { tag, frame: F, agree: snaps.every((s) => s === snaps[0]), bots: JSON.parse(snaps[0] || "null"), differs: snaps.every((s) => s === snaps[0]) ? null : snaps };
}

// the same game event on every phone at the same step (here: walk everyone into a brawl room)
async function atStep(pages, code) {
  const now = Math.max(...pages.map((P) => rs(P, "RS.f")));
  const F = now + 60;
  for (const P of pages) P.ev(`(window.__RB.atF = window.__RB.atF || {})[${F}] = () => ${code}`);
  await until(() => pages.every((P) => rs(P, "RS.f") > F + 5), 20000, "step " + F);
  return F;
}
const BRAWL = "enterRoom({ kind: 'brawl', reward: 'bless' })";

(async () => {
  const out = { checks: [], errors: [], notes: [] };
  const check = (name, ok, info) => out.checks.push({ name, ok: !!ok, info });
  /* Testing 1 Round 5: the profile goes on the peer labels this test plays with (setLink(profile) with one argument set nothing) */
  const NETP = useProfile(["solo", "host", "friend", "lone"], { lat: 60, jitter: 12, loss: 0.02 }, "normal");
  const pages = [];
  try {
    /* ---------- 1. on this computer ---------- */
    const solo = await makePage(file, "solo");
    pages.push(solo);
    solo.ev("document.getElementById('friendsBtn').click()");
    check("Play with Friends! has the co-op bots row", solo.ev("!!document.querySelector('#friendsPanel #coopBotBtn') && document.getElementById('friendsPanel').hasAttribute('open')"));
    solo.ev("document.getElementById('coopBotBtn').click()");
    check("the panel closes and the bot lobby opens", solo.ev("!document.getElementById('friendsPanel').hasAttribute('open') && !document.getElementById('lobby').classList.contains('hidden') && document.querySelector('#lobby h2').textContent === 'Co-op with bots'"));
    check("three bots by default", btns(solo).some((b) => b.textContent === "Bot teammates: 3"));
    btn(solo, "Bot teammates: 3");
    check("the bot count goes round 1, 2, 3", btns(solo).some((b) => b.textContent === "Bot teammates: 1"));
    btn(solo, "Bot teammates: 1");
    btn(solo, "Bot teammates: 2");
    btn(solo, "Start Level 1 · Easy");
    await until(() => rs(solo, "RS.on && RS.local && RS.bots") === 3, 10000, "solo run with bots");
    check("nothing goes online", solo.ev("!window.__NET.S.role && !window.__NET.S.rm"));
    check("four heroes, three of them bots", solo.ev("g.ps.length === 4 && g.ps.filter(q => q.bot).length === 3 && g.ps[0] === g.p && !g.p.bot"));
    const stop1 = people([solo]);
    await sleep(1500);
    await atStep([solo], BRAWL);
    check("the run is in a brawl room", solo.ev("g.scene") === "room");
    const seen = await watchBots(solo, 16000);
    out.solo = seen;
    const ks = Object.keys(seen);
    check("every bot walks", ks.length === 3 && ks.every((k) => seen[k].moved > 3), seen);
    check("every bot swings or shoots", ks.every((k) => seen[k].busy > 0));
    check("every bot took its first pick (an inspiration)", ks.every((k) => seen[k].insp));
    check("bots never sit on a pick", ks.every((k) => seen[k].picks <= 3));
    const tag = solo.ev("(document.getElementById('netTag') || {}).textContent || ''");
    check("the tag line names the bots", /Co-op with bots/.test(tag) && /Orange bot/.test(tag) && !/ping/.test(tag), tag);
    out.kills = solo.ev("g.kills | 0");
    // pause really stops the game when nobody else is in it
    solo.ev("pauseGame()");
    await sleep(300);
    const f0 = rs(solo, "RS.f");
    await sleep(1000);
    const f1 = rs(solo, "RS.f");
    check("pause stops the run", rs(solo, "RS.paused") && f1 === f0, { f0, f1 });
    solo.ev("resumeGame()");
    await sleep(800);
    check("resume carries on", rs(solo, "RS.f") > f1);
    await stop1();
    check("no error in the shared game", !rs(solo, "RS.err"), rs(solo, "RS.err"));
    // Again restarts with bots; the menu leaves bot mode
    solo.ev("startGame(1)");
    await sleep(400);
    check("Again starts another run with bots", rs(solo, "RS.on && RS.local && RS.bots") === 3 && solo.ev("g.ps.filter(q => q.bot).length") === 3);
    solo.ev("toMenu()");
    await sleep(300);
    check("Menu leaves the run", !rs(solo, "RS.on") && !rs(solo, "RS.cbLocal"));
    solo.ev("startGame(1)");
    await sleep(400);
    check("the title's Start is a plain solo run again", !rs(solo, "RS.on") && solo.ev("g.ps.length") === 1);
    solo.ev("toMenu()");

    /* ---------- 2. online: a host, one friend and two bots ---------- */
    const host = await makePage(file, "host");
    const friend = await makePage(file, "friend");
    pages.push(host, friend);
    host.ev("document.getElementById('coopBtn').click()");
    check("online co-op keeps its own lobby", host.ev("document.querySelector('#lobby h2').textContent") === "Play together");
    btn(host, "Host a game");
    await until(() => host.ev("window.__NET.S.st") === "host" && host.ev("window.__NET.S.code"), 30000, "host code");
    const code = host.ev("window.__NET.S.code");
    friend.ev("document.getElementById('coopBtn').click()");
    btn(friend, "Join with a code");
    friend.w.document.querySelector("#lobbyBody input").value = code;
    btn(friend, "Join");
    await until(() => friend.ev("window.__NET.S.accepted"), 30000, "friend accepted");
    await until(() => host.ev("window.__NET.S.gs.filter(Boolean).length") === 1, 30000, "host sees the friend");
    check("the host's bot switch starts off", btns(host).some((b) => b.textContent === "Bots fill empty seats: off"));
    btn(host, "Bots fill empty seats: off");
    check("the switch turns on", btns(host).some((b) => b.textContent === "Bots fill empty seats: on"));
    btn(host, "Start Level 1 · Easy");
    const two = [host, friend];
    await until(() => two.every((P) => rs(P, "RS.on && RS.n") === 2), 30000, "rollback on");
    check("both phones run the same two bots", two.every((P) => rs(P, "RS.bots") === 2 && P.ev("g.ps.length === 4 && g.ps.filter(q => q.bot).map(q => q.slot).join()") === "1,2"));
    const stop2 = people(two);
    await sleep(1500);
    await atStep(two, BRAWL);
    await sleep(1500);
    let c = await botsAt(two, "after 3 s");
    check("the bots stand in the same places on both phones (3 s)", c.agree, c);
    const seen2 = await watchBots(friend, 8000);
    out.online = seen2;
    check("the friend sees the bots move", Object.keys(seen2).length === 2 && Object.values(seen2).every((o) => o.moved > 2), seen2);
    c = await botsAt(two, "after 11 s");
    check("the bots stand in the same places on both phones (11 s)", c.agree, c);
    const ftag = friend.ev("(document.getElementById('netTag') || {}).textContent || ''");
    check("the friend's tag line names the bots", /Green bot/.test(ftag) && /Pink bot/.test(ftag), ftag);
    await stop2();
    out.desync = two.map((P) => rs(P, "RS.desync | 0"));
    check("no out of sync", out.desync.every((n) => n === 0), out.desync);
    out.rolls = two.map((P) => rs(P, "RS.rolls | 0"));
    friend.close();
    pages.splice(pages.indexOf(friend), 1);
    host.ev("toMenu()");

    /* ---------- 3. online: the host alone, bots on ---------- */
    const lone = await makePage(file, "lone");
    pages.push(lone);
    lone.ev("document.getElementById('coopBtn').click()");
    btn(lone, "Host a game");
    await until(() => lone.ev("window.__NET.S.st") === "host" && lone.ev("window.__NET.S.code"), 30000, "lone host code");
    btn(lone, "Bots fill empty seats: off");
    btn(lone, "Start Level 1 · Easy");
    await until(() => rs(lone, "RS.on && RS.bots") === 3, 10000, "lone host run with bots");
    check("a host alone starts with three bots", rs(lone, "RS.n") === 1 && lone.ev("g.ps.filter(q => q.bot).length") === 3);
    await sleep(3000);
    check("the lone host's run keeps going", rs(lone, "RS.f") > 120 && !rs(lone, "RS.err"));
  } catch (e) {
    out.errors.push("threw " + e.message.split("\n")[0]);
  }
  await sleep(300);
  { const nr = NETP.report(); console.log("network links: " + JSON.stringify(nr.stats)); check("network profile " + JSON.stringify(NETP.o) + " in force on every link the test used (no traffic on the default link; simulated losses " + Object.values(nr.stats).reduce((a, x) => a + x.lost, 0) + ")", nr.ok, nr); }
  for (const P of pages) for (const e of P.errors) out.errors.push(P.label + ": " + String(e).split("\n").slice(0, 2).join(" | "));
  const ok = !out.errors.length && out.checks.length && out.checks.every((c) => c.ok);
  for (const c of out.checks) console.log((c.ok ? "ok   " : "FAIL ") + c.name + (c.ok || c.info === undefined ? "" : " " + JSON.stringify(c.info).slice(0, 600)));
  console.log(ok ? "ALL OK" : "FAILED", JSON.stringify({ errors: out.errors, notes: out.notes, solo: out.solo, online: out.online, kills: out.kills, desync: out.desync, rolls: out.rolls }));
  for (const P of pages) try { P.close(); } catch (e) { /* closed */ }
  process.exit(ok ? 0 : 1);
})();
