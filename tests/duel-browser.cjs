// Campaign Duel in two real browsers (MULTIPLAYER.md "First playable proof", BBI-Claude-Tasks.md Task 1).
// Two separate Chromium processes, each running the whole game page with WebGL, join one room by its code. Bots are off.
// The only stand-ins are for this test machine's network: a local PeerJS link server replaces the public one (which this
// machine cannot reach) and the public relay list is emptied, so the two browsers link to each other directly over WebRTC.
// Each hero is played by a scripted pilot inside its own page (tests/browser-pilot.cjs) through the game's own controls.
// The proof steps (buy a Visitor Pass, invade, retreat) are real mouse clicks from Playwright on the match bar and shop.
// Usage (from the repo root):
//   NODE_PATH=<node_modules with playwright, peer, peerjs@1.5.5, three@0.128.0> CHROMIUM_PATH=<chromium> node tests/duel-browser.cjs
// Writes screenshots and a JSON record to $OUT (default /tmp/duel-browser).
"use strict";
const fs = require("fs"),
  path = require("path");
const { chromium } = require("playwright");
const { PeerServer } = require("peer");
const { PILOT, RECORDER } = require("./browser-pilot.cjs");
const OUT = process.env.OUT || "/tmp/duel-browser";
const SEED = +(process.env.SEED || 1022); // this start offers the Crawl, Mothlight Hollow (swarm) and Barrage Hall
const MEDIC = process.env.MEDIC !== "0";
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now();
const log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(0).padStart(5) + "s", ...a);
const out = { checks: [], errors: [], ev: {}, shots: [] };
const check = (name, ok, info) => {
  out.checks.push({ name, ok: !!ok, info });
  log((ok ? "ok   " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 600)));
};

(async () => {
  const port = 19000 + Math.floor(Math.random() * 10000);
  const server = PeerServer({ port, host: "127.0.0.1", path: "/room" });
  const html = fs
    .readFileSync(process.env.BUILD || path.join(__dirname, "..", "index.html"), "utf8")
    .replace(/const RELAYS = \[.*?\];/, await require("./l7-relay.cjs")(port+4));
  const peerjs = fs.readFileSync(require.resolve("peerjs").replace(/[^/]+$/, "peerjs.min.js"), "utf8") +
    '\nwindow.Peer=class extends window.Peer{constructor(id){const opts={host:"127.0.0.1",port:' + port +
    ',path:"/room",secure:false,config:{iceServers:[]}};super(...(typeof id==="string"?[id,opts]:[opts]))}}';
  const threeSrc = fs.readFileSync(process.env.THREE_PATH || require.resolve("three/build/three.min.js"));
  /* the page is served from a local address, so the browser lets it reach the local link server (same address space) */
  const web = require("http").createServer((q, a) => { a.writeHead(q.url === "/" ? 200 : 404, { "content-type": "text/html" }); a.end(q.url === "/" ? html : ""); });
  await new Promise((r) => web.listen(port + 2, "127.0.0.1", r));
  const PAGE = "http://127.0.0.1:" + (port + 2) + "/";
  const browsers = [];
  async function client(label, viewport) {
    const b = await chromium.launch({
      executablePath: process.env.CHROMIUM_PATH,
      args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox",
        "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-features=WebRtcHideLocalIpsWithMdns"],
    });
    browsers.push(b);
    const ctx = await b.newContext({ viewport:process.env.L7_SMALL?{width:512,height:336}:viewport, recordVideo: process.env.VIDEO ? { dir: OUT, size: viewport } : undefined });
    const p = await ctx.newPage();
    p.label = label;
    p.errors = [];
    p.on("pageerror", (e) => { p.errors.push(String(e.stack || e)); log(label, "pageerror", String(e).slice(0, 200)); });
    await p.route("**/*", (r) => {
      const u = r.request().url();
      if(process.env.L7_RELAY && u.endsWith("/mqtt.min.js")) return r.fulfill({path:require.resolve("mqtt").replace(/build\/index.js$/, "dist/mqtt.min.js"),contentType:"application/javascript"});
      if (u.endsWith("/tower.js")) return r.fulfill({path:path.join(__dirname,"..","tower.js"),contentType:"application/javascript"});
      if (u.startsWith("http://127.0.0.1")) return r.continue();
      if (u.includes("three.min.js")) return r.fulfill({ contentType: "application/javascript", body: threeSrc });
      if (u.includes("peerjs.min.js")) return r.fulfill({ contentType: "application/javascript", body: peerjs });
      return r.abort();
    });
    // L7 renders every participant with their own storage and checks the actual selected style.
    const style = /guest$|^P[24]$/.test(label) ? 0 : 1;
    await p.addInitScript(s => { localStorage.bbi_view = JSON.stringify({style:s}); localStorage.bbi_music='0'; }, style);
    await p.goto(PAGE);
    await p.waitForFunction(() => !!window.__T && !!window.__RS);
    await p.evaluate((c) => window.__T.ev(c), RECORDER);
    check(label+" independently set graphics", (await p.evaluate(()=>__T.ev('TOWER && VIEW.style'))) === style);
    await require("./l7-relay.cjs").sample(p);
    await p.evaluate((c) => window.__T.ev(c), PILOT);
    await p.evaluate((c) => window.__T.ev(c), WATCH);
    return p;
  }
  const ev = (P, code) => P.evaluate((c) => window.__T.ev(c), code);
  const rs = (P, e) => ev(P, "(()=>{const RS=window.__RS, MW=RS.T.mw;return " + e + "})()");
  const J = async (P, e) => JSON.parse(await ev(P, "JSON.stringify((()=>{const RS=window.__RS, MW=RS.T.mw;return " + e + "})())"));
  const hud = (P) => P.evaluate(() => (document.getElementById("mwHud") || { textContent: "" }).textContent);
  let live = [];   /* the pages of the duel being played: a wait stops at once if that duel ended early */
  const until = async (fn, ms, what) => {
    const end = Date.now() + ms;
    for (let n = 0; ; n++) {
      let v = false;
      try { v = await fn(); } catch (e) { v = false; }
      if (v) return v;
      if (Date.now() > end) throw Error("timeout: " + what);
      if (n % 8 === 7 && !/decided/.test(what) && live.length) {
        const fin = await Promise.all(live.map((P) => P.evaluate(() => window.__T.ev("JSON.stringify(window.__RS.fin ? { title: document.getElementById('rTitle').textContent, lines: document.getElementById('rLines').textContent, f: window.__RS.f } : null)")).catch(() => "null")));
        if (fin.some((x) => x !== "null")) throw Error("the duel ended early while waiting for " + what + ": " + fin.join(" / "));
      }
      await sleep(250);
    }
  };
  const shot = async (P, name) => {
    const f = path.join(OUT, name + ".png");
    if (process.env.L7_NOSHOTS) return;
    await P.screenshot({ path: f });
    out.shots.push(f);
    log("screenshot", f);
  };
  const lobbyBtn = (P, re) => P.evaluate((src) => {
    const re = new RegExp(src);
    const b = [...document.querySelectorAll("#lobbyBody button")].find((x) => re.test(x.textContent.trim()));
    if (!b) return false;
    b.click();
    return true;
  }, re.source);
  const lobbyText = (P) => P.evaluate(() => document.getElementById("lobbyBody").textContent);
  const pilot = (P, plan) => P.evaluate((p) => window.__pilot.start(p), plan);
  const plan = (P, o) => P.evaluate((x) => window.__pilot.set(x), o);
  const pst = (P) => P.evaluate(() => ({ last: window.__pilot.st.last, plan: window.__pilot.plan, trail: window.__pilot.st.trail.slice(-6), err: window.__pilot.st.err || null }));
  /* the same record on both clients at one settled step, in one run (or every run) */
  async function at(pages, world, expr, tag) {
    const now = Math.max(...(await Promise.all(pages.map((P) => rs(P, "RS.f")))));
    const F = Math.ceil((now + 60) / 4) * 4;
    const key = "__rec" + F + "_" + (world === null ? "all" : world);
    for (const P of pages)
      await ev(P, `(() => { const A = window.__RB.atF = window.__RB.atF || {}, prev = A[${F}]; A[${F}] = () => { if (prev) prev(); if (${world === null ? "true" : "g.mwW === " + world}) { (window.${key} = window.${key} || {})[g.mwW] = JSON.stringify(${expr}); } }; })()`);
    await until(async () => (await Promise.all(pages.map((P) => rs(P, "Math.min(RS.f, MW.ok)")))).every((x) => x > F + 4), 60000, tag + " settle");
    const recs = await Promise.all(pages.map((P) => P.evaluate((k) => JSON.stringify(window[k] || null), key)));
    return { F, same: recs.every((r) => r === recs[0]), recs: recs.map((r) => JSON.parse(r)) };
  }
  /* test aid, applied at the same steps on both clients: a hero of these seats below 60% health in their own run is healed every
     2 s, so the scripted pilot lives long enough to earn and shop. It is off for anyone meant to fall, and never heals a visitor. */
  async function medic(pages, seats) {
    if (!MEDIC) return;
    const now = Math.max(...(await Promise.all(pages.map((P) => rs(P, "RS.f")))));
    const F = Math.ceil((now + 120) / 120) * 120;
    for (const P of pages)
      await ev(P, `(() => { const M = window.__med = window.__med || []; M.push([${F}, ${JSON.stringify(seats)}]); if (M.length > 1) return;
        const A = window.__RB.atF = window.__RB.atF || {};
        const heal = (fr) => { let S = []; for (const m of window.__med) if (m[0] <= fr) S = m[1];
          for (const q of g.ps) if (S.indexOf(q.seat) >= 0 && q.mwH === g.mwW && !q.dead && !q.mwOut && !q.down && q.hp < q.maxHp * 0.6) { q.hp = q.maxHp; window.__medN = (window.__medN | 0) + 1; } };
        for (let f = ${F}; f < ${F} + 120 * 4000; f += 120) { const prev = A[f], fr = f; A[f] = () => { if (prev) prev(); heal(fr); }; } })()`);
  }
  /* test setup (V, Dec 19 2026, "Skip the grind"): run gold added to one run at one step on both clients, so a buyer starts with the
     shop gold in hand instead of clearing zones to earn it. The purchases themselves still go through the real shop */
  async function seedGold(pages, world, amount) {
    const now = Math.max(...(await Promise.all(pages.map((P) => rs(P, "RS.f")))));
    const F = Math.ceil((now + 60) / 4) * 4;
    for (const P of pages)
      await ev(P, `(() => { const A = window.__RB.atF = window.__RB.atF || {}, prev = A[${F}]; A[${F}] = () => { if (prev) prev(); if (g.mwW === ${world}) g.gold = (g.gold | 0) + ${amount}; }; })()`);
    await until(async () => (await Promise.all(pages.map((P) => rs(P, "Math.min(RS.f, MW.ok)")))).every((x) => x > F + 4), 60000, "seeded gold settles");
    return F;
  }
  const WORLD = `({ scene: g.scene, area: g.area || null, room: g.areaRoom, kind: g.kind, step: g.step, objective: g.kind && typeof KINDS !== 'undefined' && KINDS[g.kind] ? KINDS[g.kind].sub : null,
    gold: g.gold, insp: g.insp, fams: (g.fams || []).slice(), charms: (g.charms || []).filter(Boolean), powers: Object.keys(g.bl || {}).filter(k => g.bl[k] > 0).map(k => k + ':' + g.bl[k]),
    en: g.enemies.filter(e => !e.dead).map(e => [e.id, e.type, Math.round(e.hp * 10) / 10, Math.round(e.x * 100) / 100, Math.round(e.z * 100) / 100]).slice(0, 14),
    hz: (g.hazards || []).length, props: (g.props || []).filter(p => !p.dead).length, pvp: g.mwPvp | 0, fz: !!g.mwFz,
    heroes: g.ps.filter(q => q.seat >= 0).map(q => [q.seat, q.mwH, Math.round(q.hp * 10) / 10, q.mwOut || (q.dead ? 'dead' : ''), (q.mwBag || []).join(''), q.insp || null]) })`;

  const pages = [];
  const runDuel = async (tag, hostFirst) => {
    /* ---------- the lobby: the room host picks the duel, both see the rules ---------- */
    const A = await client(tag + "-host", { width: 960, height: 640 });
    const B = await client(tag + "-guest", { width: 720, height: 640 });
    pages.push(A, B);
    const two = [A, B];
    await A.click("#friendsBtn");
    await A.click("#onlineBtn");
    await lobbyBtn(A, /^Host a game$/);
    await until(async () => (await ev(A, "window.__NET.S.st")) === "host" && (await ev(A, "window.__NET.S.code")), 30000, "room code");
    const code = await ev(A, "window.__NET.S.code");
    log(tag, "room code length", String(code).length);
    const lt = await lobbyText(A);
    check(tag + ": the host's lobby shows Duel and its rules before the start", /Match: Duel/.test(lt) && /Visitor Pass 20g/.test(lt) && /PvP awards no shards/.test(lt), lt.slice(0, 400));
    await B.click("#friendsBtn");
    await B.click("#onlineBtn");
    await lobbyBtn(B, /^Join with a code$/);
    await B.fill("#lobbyBody input", String(code));
    await lobbyBtn(B, /^Join$/);
    await until(() => ev(B, "window.__NET.S.accepted"), 30000, "guest accepted");
    await until(async () => (await ev(A, "window.__NET.S.gs.filter(Boolean).length")) === 1, 30000, "host sees the guest");
    const linkPath = await ev(B, "JSON.stringify(window.__NET.S.room && window.__NET.S.room.info ? window.__NET.S.room.info() : null)").catch(() => null);
    out.ev[tag + "Link"] = linkPath;
    await until(async () => /Your host picked a PvP match/.test(await lobbyText(B)), 20000, "guest sees the match");
    check(tag + ": the guest sees the duel's rules", /Visitor Pass 20g/.test(await lobbyText(B)));
    await ev(A, "window.__RB.seed = " + SEED);
    await lobbyBtn(A, /^Start/);
    await until(async () => (await Promise.all(two.map((P) => rs(P, "RS.on && !!RS.mw && RS.n === 2")))).every(Boolean), 30000, "duel on");
    live = two;
    return two;
  };

  try {
    if (!process.env.L7_DUEL2) {
    /* =================== Duel 1: the first browser hosts =================== */
    const [A, B] = await runDuel("duel1");
    const two = [A, B];
    const open = await J(A, "{ ws: MW.ws.length, me: RS.me, wid: RS.wid, ui: g.ui, kind: g.pickKind || null, n: (g.choices || []).length, doors: g.doors.map(d => d.kind === 'area' ? d.area : d.kind), practice: !!g.practice, scene: g.scene }");
    const openB = await J(B, "{ ws: MW.ws.length, me: RS.me, wid: RS.wid, ui: g.ui, kind: g.pickKind || null, n: (g.choices || []).length, doors: g.doors.map(d => d.kind === 'area' ? d.area : d.kind), scene: g.scene }");
    out.ev.opening = { host: open, guest: openB };
    check("two runs, one per player, each browser in its own", open.ws === 2 && openB.ws === 2 && open.wid === 0 && openB.wid === 1 && open.me === 0 && openB.me === 1, out.ev.opening);
    check("both start at the normal campaign crossroads with three Inspirations offered", open.scene === "hub" && openB.scene === "hub" && open.ui === "pick" && openB.ui === "pick" && open.kind === "insp" && open.n === 3 && openB.n === 3 && !open.practice, out.ev.opening);
    await shot(A, "01-host-opening-inspiration");
    await shot(B, "01-guest-opening-inspiration");
    await medic(two, [0, 1]);
    /* the host's shop gold is seeded (test setup, "Skip the grind"): 20 for the Visitor Pass, 10 for the Bounty Notice later, and the
       rest so gold never limits the pilot's charm shopping (in run 8 it bought no charm at the opening shop all the same; its charm row
       came from room rewards in Mothlight Hollow). Earning the gold is not part of this suite; every purchase goes through the real shop */
    const SEED = 200;
    const seedF = await seedGold(two, 0, SEED);
    const seeded = await J(A, "{ gold: g.gold }");
    out.ev.seededGold = { world: 0, added: SEED, step: seedF, goldAfter: seeded.gold };
    check("test setup: " + SEED + " run gold seeded into the host's run on both browsers", seeded.gold >= SEED, out.ev.seededGold);
    /* the host shops at the opening crossroads, then waits there; the guest builds powers and charms its own way on the Crawl */
    await pilot(A, { pick: 0, route: "swarm", buy: -1, rewards: ["charm", "level", "bless", "gold"], price: 20, charmShop: true, keep: 30, dashy: true, shopAfter: 0, shopWait: true });
    await pilot(B, { pick: 1, route: "crawl", buy: -1, rewards: ["level", "bless", "heart"], charmShop: true, keep: 0 });
    await until(async () => { const b = (await pst(B)).last; return b && b.scene !== "hub"; }, 90000, "the guest through a door");
    await sleep(2500);
    let r = await at(two, null, WORLD, "routes");
    const w0 = JSON.parse(r.recs[0][0]), w1 = JSON.parse(r.recs[0][1]);
    out.ev.routes = { host: w0, guest: w1 };
    check("both browsers agree on both runs", r.same, r.recs);
    check("different Inspirations", w0.insp && w1.insp && w0.insp !== w1.insp, [w0.insp, w1.insp]);
    await shot(B, "02-guest-crawl-room");

    /* ---------- 2. builds: a charm and a family power change a hit; the host buys a Visitor Pass with run gold ---------- */
    const tBuy = Date.now();
    await until(async () => {
      const s = (await pst(A)).last;
      return s && s.ui === "shop" && s.home && s.gold >= 20;
    }, 240000, "host in the crossroads shop with the seeded gold");
    out.ev.earnSec = Math.round((Date.now() - tBuy) / 1000);
    const before = await J(A, "{ gold: g.gold, bag: RS.lp.mwBag.slice() }");
    await shot(A, "03-host-shop-before-buying");
    check("the invasion items are in the crossroads shop itself, priced in run gold", /INVASION ITEMS/.test(await A.evaluate(() => (document.getElementById("mwShop") || { textContent: "" }).textContent)) && (await A.evaluate(() => getComputedStyle(document.getElementById("mwHud")).display)) === "none");
    await A.click('#mwShop button[data-c="T,0,0"]');
    await until(async () => (await J(A, "RS.lp.mwBag[0]")) === 1, 15000, "pass in the bag");
    const afterBuy = await J(A, "{ gold: g.gold, bag: RS.lp.mwBag.slice() }");
    out.ev.buy = { before, after: afterBuy, charmBuys: await A.evaluate(() => window.__pilot.st.charmBuys | 0), charms: await J(A, "g.charms.filter(Boolean)") };
    check("the Visitor Pass costs 20 of the host's run gold", before.gold - afterBuy.gold === 20 && afterBuy.bag[0] === 1, out.ev.buy);
    await shot(A, "04-host-bought-visitor-pass");
    await plan(A, { shopWait: false, bought: true, hold: true });
    await A.click("#leaveBtn").catch(() => null);
    r = await at(two, null, WORLD, "after the buy");
    const b0 = JSON.parse(r.recs[0][0]), b1 = JSON.parse(r.recs[0][1]);
    out.ev.afterBuy = { host: b0, guest: b1 };
    check("both browsers agree after the buy", r.same);
    check("each run keeps its own wallet and build", b0.gold !== undefined && b1.gold !== undefined && b0.heroes.find((h) => h[0] === 0)[4] === "1000" && b1.heroes.every((h) => h[4] === "0000") && JSON.stringify([b0.insp, b0.powers, b0.charms]) !== JSON.stringify([b1.insp, b1.powers, b1.charms]), { host: [b0.gold, b0.insp, b0.powers, b0.charms], guest: [b1.gold, b1.insp, b1.powers, b1.charms] });
    /* regression: campaign PvP never starts practice or the old wave battle, and nothing forces a showdown after 180 seconds */
    await until(async () => (await Promise.all(two.map((P) => rs(P, "RS.f")))).every((f) => f > 185 * 60), 400000, "more than 3 minutes of play");
    const reg = await Promise.all(two.map((P) => J(P, "{ sec: Math.round(RS.f / 60), fin: !!MW.fin, final: !!g.mwFinal, res: !!MW.res, practice: !!g.practice, watch: window.__watch }")));
    out.ev.regression = reg;
    check("no practice, no old wave battle and no 180-second showdown after more than 3 minutes", reg.every((x) => x.sec > 180 && !x.fin && !x.final && !x.res && !x.practice && x.watch && x.watch.practice === 0 && x.watch.battle === 0), reg);

    /* ---------- 3. the invasion: into the guest's fight once the guest has hurt an enemy ---------- */
    /* test aid: from here until the host's visit damage is read back, the medic heals only the guest's own run (seat 1), so the
       host's health on coming home is what the visit left (the medic would otherwise top the host up below 60%) */
    await medic(two, [1]);
    await until(async () => { const s = (await pst(A)).last; return s && !s.ui && s.home && s.trans <= 0 && s.scene === "hub"; }, 120000, "host free in the hub");
    /* the hurt enemy is read once the guest holds still, and read again just before the host leaves; only an enemy with no burn or
       shock on it counts (a ticking status, a room's lightning or a trail can still kill it in between: an enemy killed that way is
       no evidence either way, so the guest fights on and the read is made again, before the host goes) */
    const hurtNow = () => J(B, "g.enemies.filter(e => !e.dead && e.hp < e.maxHp && !(e.burnT > 0) && !(e.shockT > 0)).map(e => [e.id, e.type, Math.round(e.hp * 10) / 10, Math.round(e.maxHp)])");
    let hurt = [], home0 = null;
    out.notes = out.notes || [];
    for (let tryN = 0; tryN < 8 && !hurt.length; tryN++) {
      if (tryN) await plan(B, { hold: false });
      await until(() => rs(B, "g.scene !== 'hub' && !g.ui && g.enemies.some(e => !e.dead && e.hp < e.maxHp && !(e.spawnT > 0) && !(e.burnT > 0) && !(e.shockT > 0))"), 400000, "guest hurts an enemy");
      await plan(B, { hold: true });
      await sleep(400);
      hurt = await hurtNow();
      out.notes.push("hurt read " + (tryN + 1) + ": " + JSON.stringify(hurt));
      if (!hurt.length) continue;
      home0 = JSON.parse((await at(two, 0, WORLD, "home before leaving")).recs[0][0]);
      const again = await hurtNow();
      hurt = hurt.filter((h) => again.some((e) => e[0] === h[0] && e[2] <= h[2]));
      out.notes.push("hurt read again just before leaving: " + JSON.stringify(again));
    }
    out.ev.enemyBeforeEntry = hurt;
    await shot(B, "05-guest-hurt-enemy-before-entry");
    out.ev.homeBeforeLeaving = home0;
    await A.click('#mwHud button[data-c="V,1,0"]');
    await until(async () => (await rs(A, "RS.wid")) === 1 && (await rs(A, "!!(RS.lp && RS.lp.mwH === 0 && !RS.lp.mwOut)")), 30000, "host arrives in the guest's run");
    await until(async () => /invaded with a Visitor Pass/.test(await hud(B)) || (await rs(B, "!!(g.mwWarn && g.mwWarn.s === 0)")), 10000, "guest warned");
    const warn = { banner: await B.evaluate(() => document.getElementById("bt").textContent), hud: await hud(B) };
    out.ev.warn = warn;
    check("the guest is warned", /INVADES/i.test(warn.banner) || /invaded with a Visitor Pass/.test(warn.hud), warn);
    r = await at(two, 1, WORLD, "during the invasion");
    const v = JSON.parse(r.recs[0][1]);
    out.ev.duringInvasion = v;
    check("both browsers show the same run during the invasion (enemies, health, hazards, room)", r.same, r.recs);
    check("the enemy the guest hurt is there on both, at its lowered health", hurt.some((h) => v.en.some((e) => e[0] === h[0] && e[2] <= h[2])), { hurt, now: v.en });
    check("the host is in the guest's run with the pass used", v.heroes.some((h) => h[0] === 0 && h[1] === 0 && h[4] === "0000"), v.heroes);
    check("the host's own run is frozen while nobody is in it", (await rs(A, "MW.ws[0].fz")) && (await rs(B, "MW.ws[0].fz")));
    await shot(A, "06-host-view-invading");
    await shot(B, "06-guest-view-invaded");
    const hp0 = await rs(A, "RS.lp ? RS.lp.hp : -1");
    await plan(A, { hold: false, hunt: true, hitOnce: true });
    await plan(B, { hold: false });
    /* hitOnce: the host's pilot stops at its own first hit on the guest (checked in the page every tick), since a Visitor Pass visit
       may take the defender out and in run 6 the host's hunt ran on into a kill before the test called the retreat */
    /* the host fights until it has landed a hit and taken one (or 25 s), then stops to retreat. Once the host has been hit, the guest's
       pilot stops attacking (it only stands), so the host can land its own hit and come home alive: a visitor's death is final, and since
       the pilot plays as a touch device the guest's sword finds its target (Audit 2 re-audit) */
    const tH = Date.now();
    let guestHeld = false;
    await until(async () => {
      const x = await J(A, "{ mine: [...window.__hits.values()].some(h => h.seat === 0 && h.target === 'hero1'), hp: RS.lp ? RS.lp.hp : -1 }");
      if (!guestHeld && x.hp < hp0) { guestHeld = true; await plan(B, { hold: true }); }
      return (x.mine && (x.hp < hp0 || Date.now() - tH > 25000)) || x.hp <= 0;
    }, 90000, "a PvP exchange");
    await plan(A, { hunt: false, hold: true, hitOnce: false });
    out.ev.exchange = { guestHeld, hostHitOnceAt: await A.evaluate(() => window.__pilot.st.hitOnceAt || null), hostHp: await rs(A, "RS.lp ? RS.lp.hp : -1"), guestHp: await rs(B, "RS.lp ? RS.lp.hp : -1") };
    /* test aid (Audit 2 02.32 in Chromium): the guest's pilot build has no ember power, so a burn on the visitor is put on by the
       game's own status call for an ember hit (addStatus, with the guest as the hitter), two stacks, at one step on both browsers,
       just before the retreat. The travel note, the trip home and the ticking at home are then the game's own */
    {
      const now = await rs(A, "RS.f"), F = Math.ceil((now + 30) / 4) * 4;
      for (const P of two)
        await ev(P, `(() => { const A = window.__RB.atF = window.__RB.atF || {}, prev = A[${F}]; A[${F}] = () => { if (prev) prev(); if (g.mwW === 1) {
          const h = g.ps.find(q => q.seat === 0 && !q.dead && !q.mwOut), o = g.ps.find(q => q.seat === 1 && !q.dead);
          if (h && o) { withP(o, () => { addStatus(h, 'ember'); addStatus(h, 'ember'); }); window.__burnPut = { f: ${F}, burn: h.burn, burnT: h.burnT }; } } }; })()`);
      await until(async () => (await rs(A, "RS.f")) >= F + 6, 10000, "the burn step");
      out.ev.burnPut = { step: F, host: await A.evaluate(() => window.__burnPut || null) };
    }
    /* ---------- 4. the retreat, at once ---------- */
    const hpAtRetreat = await rs(A, "RS.lp ? RS.lp.hp : -1");
    await A.click('#mwHud button[data-c="R,0,0"]');
    if (guestHeld) await plan(B, { hold: false });   // the guest plays on in their own run
    r = await at(two, 1, WORLD, "after a hit");
    const h1 = JSON.parse(r.recs[0][1]);
    const pvpHits = await A.evaluate(() => window.__T.ev("JSON.stringify([...window.__hits.values()].filter(h => /^hero/.test(h.target)).slice(-4))")).then(JSON.parse);
    out.ev.pvpHits = { total: h1.pvp, hits: pvpHits };
    check("the host's hits hurt the guest through the host's own build (the same on both browsers)", r.same && h1.pvp > 0 && pvpHits.length > 0, out.ev.pvpHits);


    await until(async () => (await rs(A, "RS.wid")) === 0 && (await rs(A, "!!(RS.lp && RS.lp.mwH === 0 && !RS.lp.mwOut)")), 30000, "host home again");
    /* Audit 2 02.32: the note carries the hero's statuses too; a burn or shock the guest put on the host keeps ticking at home, up to
       what it had left (each tick at its carried amount), so only that much more health may go after the trip */
    const sent = await J(A, "MW.pend.filter(e => e.k === 'h' && e.seat === 0).map(e => { const h = e.b.hs || {}; const left = (h.burn > 0 ? (h.burnD || 0) * Math.ceil((h.burnT || 0) / TUNE.burnTick + 1) : 0) + (h.shock > 0 ? (h.shockD || 0) * Math.ceil((h.shockT || 0) / 0.5 + 1) : 0); return [e.f, Math.round(e.b.st.hp * 10) / 10, e.b.bag.join(''), { burn: h.burn | 0, shock: h.shock | 0, left: Math.round(left * 10) / 10 }]; })");
    r = await at(two, null, WORLD, "after the retreat");
    const hh = JSON.parse(r.recs[0][0]), gg = JSON.parse(r.recs[0][1]);
    out.ev.afterRetreat = { home: hh, guestRun: gg, sent, hpAtRetreat };
    check("both browsers agree after the retreat", r.same);
    const me0 = hh.heroes.find((h) => h[0] === 0);
    const same = (x) => JSON.stringify([x.scene, x.area, x.room, x.step, x.gold, x.en, x.hz, x.props, x.insp, x.powers, x.charms]);
    check("the host's home run resumes exactly as it was left (room, step, enemies, hazards, props, gold, build), with the ticket still spent", me0 && me0[4] === "0000" && !me0[3] && same(hh) === same(home0), { me0, before: same(home0), after: same(hh) });
    const ls = sent[sent.length - 1], lost = ls ? ls[1] - me0[2] : NaN;
    check("the damage the host took on the visit stays (and a burn or shock carried home ticks no more than it had left)", sent.length && (Math.abs(lost) < 0.2 || (lost > 0 && lost <= ls[3].left + 0.2)), { me0, sent, lost });
    out.ev.burnHome = { carried: ls ? ls[3] : null, noteHp: ls ? ls[1] : null, homeHp: me0 ? me0[2] : null, lost, burnPut: out.ev.burnPut };
    check("02.32 in Chromium: the burn on the visitor travels home in the note and ticks at home, no more than it had left, the same on both browsers", r.same && ls && ls[3].burn > 0 && lost > 0.2 && lost <= ls[3].left + 0.2, out.ev.burnHome);
    await medic(two, [0, 1]);
    check("no gold from the visit: the host's wallet is what they left with", hh.gold === afterBuy.gold, [afterBuy.gold, hh.gold]);
    check("the host is out of the guest's run, which keeps going", !gg.heroes.some((h) => h[0] === 0) && gg.heroes.some((h) => h[0] === 1 && !h[3]));
    await shot(A, "08-host-home-after-retreat");
    await shot(B, "08-guest-run-continues");

    /* ---------- 5. a valid elimination: the host buys a Bounty Notice, invades again and takes the guest out ---------- */
    await plan(A, { hold: false, bought: false, buy: 1, price: 10, holdAfterBuy: true });
    await until(async () => (await pst(A)).plan.bought, 300000, "host buys a Bounty Notice");
    /* the routes: with the Bounty Notice bought, the host leaves the crossroads for Mothlight Hollow while the guest is on the Crawl */
    await plan(A, { hold: false });
    await until(async () => { const a = (await pst(A)).last; return a && a.scene === "area" && a.area === "swarm" && a.trans <= 0; }, 120000, "host into Mothlight Hollow");
    await sleep(2500);
    r = await at(two, null, WORLD, "routes");
    const rw0 = JSON.parse(r.recs[0][0]);
    out.ev.routes.hostLater = rw0;
    check("different routes: the host in Mothlight Hollow, the guest in the Crawl", r.same && rw0.scene === "area" && rw0.area === "swarm" && w1.scene === "room", [rw0.scene, rw0.area, w1.scene, w1.area]);
    await shot(A, "08b-host-mothlight-hollow");
    await sleep(10000);
    r = await at(two, 0, "{ area: g.area, rule: AREAS.swarm.rooms[g.ad.kind] ? AREAS.swarm.rooms[g.ad.kind].rule : null, types: [...new Set(g.enemies.filter(e => !e.dead).map(e => e.type))], alive: g.enemies.filter(e => !e.dead).length, gems: (g.ad.gems || []).length, sched: !!g.ad.sched }", "swarm");
    const sw = r.recs[0] && r.recs[0][0] && JSON.parse(r.recs[0][0]);
    out.ev.swarm = sw;
    check("Mothlight Hollow runs its own rules on both browsers (swarm foes, gems, the room's goal)", r.same && sw && sw.area === "swarm" && sw.types.length > 0 && sw.types.every((t) => /^sw_/.test(t)) && sw.sched, sw);
    /* both play on (the host in Mothlight Hollow with its charm row, the guest on the Crawl) until a hit shows a charm and a family
       power deciding a kill, or 15 minutes (it was 8: such a hit depends on the build drawn and the fights met, and one run in Audit 3's final
       round saw 26 hits where both changed the damage, none of them deciding a kill; the condition itself is unchanged); the check comes
       after the result */
    const tDec = Date.now();
    while (Date.now() - tDec < 900000) {
      const n = await A.evaluate(() => window.__T.ev("String([...window.__hits.values()].filter(h => h.trig.length && h.famPool > 0 && h.kills && h.hpBefore > h.noCharm && h.hpBefore > h.noFamily).length)")).then(Number);
      if (n > 0) break;
      await sleep(5000);
    }
    out.ev.decisiveWaitSec = Math.round((Date.now() - tDec) / 1000);
    await plan(A, { hold: true });
    await until(async () => { const s = (await pst(A)).last; return s && !s.ui && s.home && s.trans <= 0; }, 120000, "host free to invade again");
    await until(() => rs(B, "g.scene !== 'hub' && !g.ui"), 300000, "guest in a fight");
    /* a Bounty Notice names its mark: its button carries the defender's seat (Task 2), so pick it by its words */
    await A.locator('#mwHud button[data-c^="V,1,"]', { hasText: "Bounty" }).first().click();
    await until(async () => (await rs(A, "RS.wid")) === 1, 30000, "host in the guest's run again");
    await medic(two, [0]);
    await plan(B, { hold: true });
    await plan(A, { hold: false, hunt: true });
    await until(async () => (await rs(A, "RS.fin")) && (await rs(B, "RS.fin")), 240000, "the match is decided");
    const res = await Promise.all(two.map(async (P) => ({ title: await P.evaluate(() => document.getElementById("rTitle").textContent), lines: await P.evaluate(() => document.getElementById("rLines").textContent), win: await rs(P, "MW.res && MW.res.win"), screen: await P.evaluate(() => !document.getElementById("result").classList.contains("hidden")) })));
    out.ev.result1 = res;
    check("both browsers show the result screen and agree the host won", res.every((x) => x.screen && x.win === 0) && /You win the duel/.test(res[0].title) && /wins the duel/.test(res[1].title), res);
    check("no out of sync in duel 1", (await Promise.all(two.map((P) => rs(P, "RS.desync | 0")))).every((d) => d === 0));
    await shot(A, "09-host-result");
    await shot(B, "09-guest-result");
    /* the hit chain over the whole of duel 1: a hit where an equipped charm fired and a family power added to the damage, and
       that hit killed a foe that the same hit without the charm row, or without the family part, would have left standing */
    const hits = await A.evaluate(() => window.__T.ev("JSON.stringify([...window.__hits.values()])")).then(JSON.parse);
    const both = hits.filter((h) => h.trig.length && h.famPool > 0);
    const decisive = both.filter((h) => h.kills && h.hpBefore > h.noCharm && h.hpBefore > h.noFamily);
    out.ev.buildHits = { total: hits.length, charmAndFamily: both.length, decisive: decisive.slice(0, 3), sampleBoth: both.slice(-3),
      familyDecisive: hits.filter((h) => h.kills && h.famPool > 0 && h.hpBefore > h.noFamily).slice(0, 2), charmDecisive: hits.filter((h) => h.kills && h.trig.length && h.hpBefore > h.noCharm).slice(0, 2) };
    check("an equipped charm and a family power changed the same hit, and it killed a foe that hit would have left standing without either", decisive.length > 0, { total: hits.length, charmAndFamily: both.length, fam: out.ev.buildHits.familyDecisive, ch: out.ev.buildHits.charmDecisive });
    /* back to the lobby screens */
    for (const P of two) await P.evaluate(() => window.__pilot.stop());
    const backA = await A.evaluate(() => [...document.querySelectorAll("#result button")].filter((b) => b.offsetParent).map((b) => b.textContent));
    out.ev.resultButtons = backA;
    for (const P of two) await P.evaluate(() => window.__T.ev("toMenu()"));
    check("both browsers return to the title after the duel", (await Promise.all(two.map((P) => P.evaluate(() => window.__T.g.mode)))).every((m) => m === "menu"));
    for (const b of browsers.splice(0)) await b.close();
    pages.splice(0);

    }
    /* =================== Duel 2: hosts reversed (the guest's role hosts the room) =================== */
    const [C, D] = await runDuel("duel2");
    const two2 = [C, D];
    await medic(two2, [0, 1]);
    /* test setup, as in duel 1: the guest's 10 gold for the Bounty Notice is seeded (plus 10), and it buys at the opening crossroads */
    const seedF2 = await seedGold(two2, 1, 20);
    out.ev.seededGold2 = { world: 1, added: 20, step: seedF2, goldAfter: (await J(D, "{ gold: g.gold }")).gold };
    await pilot(C, { pick: 2, route: "crawl", buy: -1, rewards: ["level", "bless", "heart"] });
    await pilot(D, { pick: 0, route: "swarm", buy: 1, price: 10, holdAfterBuy: true, rewards: ["charm", "level", "bless", "gold"] });
    await until(async () => (await pst(D)).plan.bought, 300000, "the guest buys a Bounty Notice");
    await until(async () => { const s = (await pst(D)).last; return s && !s.ui && s.home && s.trans <= 0; }, 120000, "guest free to invade");
    await until(() => rs(C, "g.scene !== 'hub' && !g.ui"), 300000, "room host in a fight");
    await D.locator('#mwHud button[data-c^="V,0,"]', { hasText: "Bounty" }).first().click();
    await until(async () => (await rs(D, "RS.wid")) === 0, 30000, "guest in the room host's run");
    await until(() => rs(C, "!!g.mwWarn"), 10000, "room host warned");
    check("duel 2: the room host is warned when the guest invades", await rs(C, "!!g.mwWarn"));
    await shot(C, "10-duel2-host-invaded");
    await shot(D, "10-duel2-guest-invading");
    await medic(two2, [0]);
    await plan(D, { hold: true });
    await plan(C, { hunt: true });
    await until(async () => (await rs(C, "RS.fin")) && (await rs(D, "RS.fin")), 240000, "duel 2 decided");
    const res2 = await Promise.all(two2.map(async (P) => ({ title: await P.evaluate(() => document.getElementById("rTitle").textContent), win: await rs(P, "MW.res && MW.res.win"), screen: await P.evaluate(() => !document.getElementById("result").classList.contains("hidden")) })));
    out.ev.result2 = res2;
    check("duel 2: the invader's death is final and both browsers agree the room host won", res2.every((x) => x.screen && x.win === 0) && /You win the duel/.test(res2[0].title), res2);
    check("no out of sync in duel 2", (await Promise.all(two2.map((P) => rs(P, "RS.desync | 0")))).every((d) => d === 0));
    await shot(C, "11-duel2-host-result");
    await shot(D, "11-duel2-guest-result");
  } catch (e) {
    out.errors.push("threw " + String(e.message).split("\n")[0]);
    for (const P of pages) {
      try { out.ev["stuck_" + P.label] = { pilot: await pst(P), st: await J(P, "{ f: RS.f, ok: MW.ok, wid: RS.wid, err: RS.err || null, desync: RS.desync, scene: g.scene, ui: g.ui, gold: g.gold, hud: (document.getElementById('mwHud') || {}).textContent }") }; } catch (e2) { /* closed */ }
      try { out.ev["stuck_" + P.label].around =
        /* where a stuck pilot stands: its counters, the doors (armed or not) and the props within 2.5 of its hero */
 await P.evaluate(() => { const st = window.__pilot.st, me = window.__RS.lp || g.p; return { ticks: st.ticks, hops: st.hops | 0, esc: st.esc | 0,
          doors: (g.rdoors || []).map(d => [+d.x.toFixed(2), +d.z.toFixed(2), d.kind, !!d.armed, !!d.locked]),
          props: g.props.filter(pr => !pr.dead && Math.hypot(pr.x - me.x, pr.z - me.z) < 2.5).map(pr => [pr.kind || pr.type || '', +pr.x.toFixed(2), +pr.z.toFixed(2), +(pr.w || 0).toFixed(2), +(pr.d || 0).toFixed(2), +(pr.h || 0).toFixed(2), pr.hop ? 'hop' : pr.pit ? 'pit' : pr.stand ? 'stand' : pr.walk ? 'walk' : '']) }; }); } catch (e2) { out.ev["stuck_" + P.label + "_aroundErr"] = String(e2.message).slice(0, 200); }
      try { await shot(P, "zz-stuck-" + P.label); } catch (e3) { /* closed */ }
    }
  }
  for (const P of pages) for (const e of P.errors) out.errors.push(P.label + ": " + e.split("\n").slice(0, 3).join(" | "));
  out.ev.medicHeals = MEDIC ? "on (test aid)" : "off";
  const ok = !out.errors.length && out.checks.length > 0 && out.checks.every((c) => c.ok);
  fs.writeFileSync(path.join(OUT, "evidence.json"), JSON.stringify(out, null, 1));
  console.log(ok ? "ALL OK" : "FAILED", JSON.stringify(out.errors).slice(0, 2000));
  for (const b of browsers) await b.close().catch(() => null);
  server.close && server.close();
  web.close();
  process.exit(ok ? 0 : 1);
})();

/* regression watch (MULTIPLAYER.md): counts every start of practice and of the old wave battle on this page */
const WATCH = `(() => { if (window.__watch) return; window.__watch = { practice: 0, battle: 0 };
  const sp = startPractice; startPractice = function () { window.__watch.practice++; return sp.apply(this, arguments); };
  const bc = Battle.create; Battle.create = function () { window.__watch.battle++; return bc.apply(this, arguments); }; })()`;
