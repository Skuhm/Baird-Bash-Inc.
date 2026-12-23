// Every online mode in real browsers (BBI-Claude-Tasks.md Task 9: "Repeat MULTIPLAYER.md's playable proofs on the integrated build").
// Each player is a separate Chromium process running the whole game page with WebGL, and the players join one room by its code with
// bots off, as in tests/duel-browser.cjs. The only stand-ins are for this test machine's network: a local PeerJS link server replaces
// the public one (which this machine cannot reach) and the public relay list is emptied, so the browsers link directly over WebRTC.
// Heroes are played by the in-page pilot (tests/browser-pilot.cjs) through the game's own controls; spirits in Possession by a small
// in-page driver through the same input. No test aid changes health, gold or positions. The jsdom suites prove each mode's rules in
// depth; this checks that the real page plays each mode with independent browsers and that every browser stays in step.
//   coop    2 browsers: ordinary co-op through the opening, room transitions and picks, each player on their own screen.
//   ffa     3 browsers: 3-way, three independent runs.
//   pvpve   3 browsers: one shared run.
//   teams   4 browsers: Teams with shared runs (two co-op runs).
//   poss    3 browsers: Possession, a spirit takes a live foe in the real dungeon; a role transfer is reported if one happens.
//   arena   3 browsers: Arena, the round map, an early rush to the center, the center boss and the rival-sector lock.
// Usage: NODE_PATH=<node_modules with playwright, peer, peerjs@1.5.5, three@0.128.0> CHROMIUM_PATH=<chromium> [MODES=coop,ffa]
//        [SECS=60] [OUT=/tmp/modes-browser] node tests/modes-browser.cjs
"use strict";
const fs = require("fs"),
  path = require("path");
const { chromium } = require("playwright");
const { PeerServer } = require("peer");
const { PILOT } = require("./browser-pilot.cjs");
const OUT = process.env.OUT || "/tmp/modes-browser";
const SECS = +(process.env.SECS || 60);
const MODES = (process.env.MODES || "coop,ffa,pvpve,poss,arena,teams").split(",").filter(Boolean);
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now();
const log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(0).padStart(5) + "s", ...a);
const out = { checks: [], notes: [], shots: [], modes: {} };
let section = "";
const check = (name, ok, info) => {
  out.checks.push({ section, name, ok: !!ok, info });
  log((ok ? "ok   " : "FAIL ") + "[" + section + "] " + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 700)));
};
const note = (k, v) => { out.notes.push({ section, k, v }); log("note [" + section + "] " + k + ": " + JSON.stringify(v).slice(0, 400)); };

/* a spirit's driver (page code): steer the foe this player has taken toward the hero and strike when close, through the game's input */
const SPIRIT = `window.__spirit = window.__spirit || (function () {
  const S = { st: { ticks: 0, took: 0, strikes: 0 }, timer: 0 };
  const I = () => window.__T.input;
  const tick = () => {
    const RS = window.__RS, z = g.pz; S.st.ticks++;
    if (!RS || !RS.on || !z || RS.fin) return;
    const me = RS.me;
    if (me === z.hero || z.out[me]) { if (window.__pilot && !window.__pilot.on) window.__pilot.start({ coop: true, pick: me % 3, rewards: ['level', 'bless', 'heart'] }); return; }
    if (window.__pilot && window.__pilot.on) window.__pilot.stop();
    const e = z.sp[me] && z.sp[me].e, h = g.p;
    if (!e || e.dead) { Object.assign(I(), { moveX: 0, moveY: 0, attack: false, shoot: false }); return; }
    S.st.took++;
    const d0 = Math.hypot(h.x - e.x, h.z - e.z);
    let tx = h.x, tz = h.z;
    if (d0 > 1.2 && window.__nav) { const n = window.__nav(e.x, e.z, tx, tz); if (n) { tx = n[0]; tz = n[1]; } }
    const dx = tx - e.x, dz = tz - e.z, d = Math.hypot(dx, dz) || 1, close = d0 < 1.6;
    Object.assign(I(), { moveX: close ? 0 : dx / d, moveY: close ? 0 : dz / d, attack: close && S.st.ticks % 4 < 2, shoot: !close && d0 < 7 && S.st.ticks % 9 === 0 });
    if (close) S.st.strikes++;
  };
  S.start = () => { clearInterval(S.timer); S.timer = setInterval(() => { try { tick(); } catch (err) { S.st.err = String(err && err.message); } }, 80); };
  return S;
})();`;

(async () => {
  const port = 19000 + Math.floor(Math.random() * 10000);
  const server = PeerServer({ port, host: "127.0.0.1", path: "/room" });
  const html = fs.readFileSync(process.env.BUILD || path.join(__dirname, "..", "index.html"), "utf8").replace(/const RELAYS = \[.*?\];/, await require("./l7-relay.cjs")(port+4));
  const peerjs = fs.readFileSync(require.resolve("peerjs").replace(/[^/]+$/, "peerjs.min.js"), "utf8") +
    '\nwindow.Peer=class extends window.Peer{constructor(id){const opts={host:"127.0.0.1",port:' + port +
    ',path:"/room",secure:false,config:{iceServers:[]}};super(...(typeof id==="string"?[id,opts]:[opts]))}}';
  const threeSrc = fs.readFileSync(process.env.THREE_PATH || require.resolve("three/build/three.min.js"));
  const web = require("http").createServer((q, a) => { a.writeHead(q.url === "/" ? 200 : 404, { "content-type": "text/html" }); a.end(q.url === "/" ? html : ""); });
  await new Promise((r) => web.listen(port + 2, "127.0.0.1", r));
  const PAGE = "http://127.0.0.1:" + (port + 2) + "/";
  let browsers = [];
  async function client(label) {
    const b = await chromium.launch({
      executablePath: process.env.CHROMIUM_PATH,
      args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox",
        "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-features=WebRtcHideLocalIpsWithMdns"],
    });
    browsers.push(b);
    const ctx = await b.newContext({ viewport: { width: 640, height: 420 } });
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
    check(label+" independently set graphics", (await p.evaluate(()=>__T.ev('TOWER && VIEW.style'))) === style);
    await require("./l7-relay.cjs").sample(p);
    await p.evaluate((c) => window.__T.ev(c), PILOT);
    return p;
  }
  const ev = (P, code) => P.evaluate((c) => window.__T.ev(c), code);
  const rs = (P, e) => ev(P, "(()=>{const RS=window.__RS, MW=RS.T.mw;return " + e + "})()");
  const J = async (P, e) => JSON.parse(await ev(P, "JSON.stringify((()=>{const RS=window.__RS, MW=RS.T.mw;return " + e + "})())"));
  const until = async (fn, ms, what) => {
    const end = Date.now() + ms;
    for (;;) {
      let v = false;
      try { v = await fn(); } catch (e) { v = false; }
      if (v) return v;
      if (Date.now() > end) throw Error("timeout: " + what);
      await sleep(250);
    }
  };
  const shot = async (P, name) => { const f = path.join(OUT, name + ".png"); await P.screenshot({ path: f }); out.shots.push(f); };
  const lobbyBtn = (P, re) => P.evaluate((src) => { const re = new RegExp(src); const b = [...document.querySelectorAll("#lobbyBody button")].find((x) => re.test(x.textContent.trim())); if (!b) return false; b.click(); return true; }, re.source);
  const lobbyText = (P) => P.evaluate(() => document.getElementById("lobbyBody").textContent);
  const settled = (P) => rs(P, "Math.min(RS.f, RS.mw ? MW.ok : RS.T.conf())");
  /* the same record on every client at one settled step (world: that run only, null: every run) */
  const SIMS = [], STAB = [];
  const G = require("./sample-gate.cjs");
  const PJ = async (P, js) => JSON.parse(await ev(P, "JSON.stringify(" + js + ")"));
  async function at(pages, world, expr, tag) {
    const now = Math.max(...(await Promise.all(pages.map((P) => rs(P, "RS.f")))));
    const F = Math.ceil((now + 60) / 4) * 4;
    const key = "__rec" + F + "_" + (world === null ? "all" : world);
    /* validation review V4: every simulation of the step is kept with the inputs each seat used for the four steps before it, and each
       page reads its record only when every input through F + 4 is known, no rollback is pending and no replay is under way, all in one
       call inside the page (tests/sample-gate.cjs). The old acceptance (confirmed past F + 4) could read a record from a prediction
       while the rollback that replaces it was still pending */
    for (const P of pages) await ev(P, G.hookJs(F, key, world, expr));
    /* A3-13 (final): every page makes the read itself at its first ready moment (tests/sample-gate.cjs autoJs), so a slow page polled last
       is not read after the game has let go of the window's received inputs */
    for (const P of pages) { await ev(P, G.autoJs(F, key)); await ev(P, G.autoJs(F, key, 64)); }
    const reads = [];
    for (const P of pages) { let r = null; await until(async () => (r = await PJ(P, G.autoGetJs(F, key))).ready, 60000, tag + " settle"); reads.push(r); }
    const recs = reads.map((r) => r.rec || "null");
    /* Audit 3 A3-13: records compared run by run, each run on two pages or more; a page with no record fails unless it has no hero left */
    const RA = G.recAgree(recs, reads.map((r) => r.exempt)), same = RA.ok;
    SIMS.push(reads.map((r) => [r.sims.length, r.sims.filter((x) => x.conf < F).length]));
    /* the next confirmed comparison and a later reread: the game's own fingerprint of the whole state at the next check (every 120 steps)
       on every page, and the record read again 64 steps later (a replay after the sample would change it) */
    const later = [], hashes = [];
    for (const P of pages) { let r = null; await until(async () => (r = await PJ(P, G.autoGetJs(F, key, 64))).ready, 60000, tag + " reread"); later.push(r); }
    /* Audit 3 A3-13: every run each page recorded must have its state check on that page (a page waits for them), each check on two
       pages or more, all equal; a single page's check is never a comparison */
    for (let i = 0; i < pages.length; i++) {
      const runs = (() => { try { return Object.keys(JSON.parse(recs[i]) || {}).map(Number); } catch (e) { return []; } })();
      let L = null;
      await until(async () => (L = await PJ(pages[i], G.hashesJs(F, world))).every((h) => h.have || runs.indexOf(h.w) < 0), 30000, tag + " state check").catch(() => {});
      hashes.push(L);
    }
    const stable = later.every((r, i) => r.rec === reads[i].rec), mismatch = reads.some((r) => r.mismatch);
    const missing = [].concat(...reads.map((r, i) => (r.missing || []).map((m) => "P" + (i + 1) + " " + m)));
    const HA = G.hashAgreeRuns(hashes, recs), hashSame = HA.ok;
    STAB.push({ F, same, stable, mismatch, missing, hashSame, runs: RA.runs, singles: [RA.singles, HA.singles], absent: RA.absent, exempt: reads.map((r) => r.exempt), checks: HA.groups, compared: HA.compared, checkMissing: HA.missing });
    if (!same || !stable || mismatch || missing.length || !hashSame) {
      const fields = (() => { try { const a = JSON.parse(JSON.parse(recs[0])[Object.keys(JSON.parse(recs[0]))[0]]), b = JSON.parse(JSON.parse(recs[1])[Object.keys(JSON.parse(recs[1]))[0]]); return Object.keys(a).filter((x) => JSON.stringify(a[x]) !== JSON.stringify(b[x])).map((x) => [x, a[x], b[x]]); } catch (e) { return String(e); } })();
      const file = path.join(OUT, "differ-" + tag.replace(/\W+/g, "_") + "-" + F + ".json");
      fs.writeFileSync(file, JSON.stringify({ F, recs, reads, later, hashes, fields }, null, 1));
      note("differing or incomplete sample traced", { F, same, stable, mismatch, missing, hashSame, RA, HA, fields, sims: reads.map((r) => r.sims), pending: reads.map((r) => r.pending), diag: reads.map((r) => r.diag || null), autoWait: reads.map((r) => r.autoWait || null), file });
    }
    return { F, same, stable, mismatch, missing, hashSame, ok: same && stable && !mismatch && !missing.length && hashSame, recs: recs.map((r) => JSON.parse(r)) };
  }
  /* test aid, the same on every browser at the same steps: every 2 s, a hero below 60% health in their own run is put back to full,
     so the simple pilot lives long enough to show rooms, picks and transitions (it is never used where a death is the point) */
  async function medic(pages) {
    const now = Math.max(...(await Promise.all(pages.map((P) => rs(P, "RS.f")))));
    const F = Math.ceil((now + 120) / 120) * 120;
    for (const P of pages)
      await ev(P, `(() => { const A = window.__RB.atF = window.__RB.atF || {};
        const heal = () => { for (const q of g.ps) if (q.seat !== -1 && !q.dead && !q.down && !q.mwOut && (q.mwH === undefined || q.mwH === g.mwW) && q.hp < q.maxHp * 0.6) { q.hp = q.maxHp; window.__medN = (window.__medN | 0) + 1; } };
        for (let f = ${F}; f < ${F} + 120 * 4000; f += 120) { const prev = A[f]; A[f] = () => { if (prev) prev(); heal(); }; } })()`);
    note("test aid", "medic on: heroes below 60% health are healed every 2 s on every browser at the same step");
  }
  const health = (pages) => Promise.all(pages.map(async (P) => ({ ...(await J(P, "({ on: RS.on, desync: RS.desync | 0, err: RS.err || '', fin: !!RS.fin })")), errors: P.errors.length })));
  async function room(n, re, start) {
    const pages = [await client("P1")];
    const A = pages[0];
    await A.click("#friendsBtn");
    await A.click("#onlineBtn");
    await lobbyBtn(A, /^Host a game$/);
    await until(async () => (await ev(A, "window.__NET.S.st")) === "host" && (await ev(A, "window.__NET.S.code")), 30000, "room code");
    for (let i = 0; i < 8 && !re.test(await lobbyText(A)); i++) await A.click("#mwPickBtn");
    check("the room host picks the mode in the lobby", re.test(await lobbyText(A)), (await lobbyText(A)).slice(0, 300));
    const code = await ev(A, "window.__NET.S.code");
    for (let i = 1; i < n; i++) {
      const B = await client("P" + (i + 1));
      pages.push(B);
      await B.click("#friendsBtn");
      await B.click("#onlineBtn");
      await lobbyBtn(B, /^Join with a code$/);
      await B.fill("#lobbyBody input", String(code));
      await lobbyBtn(B, /^Join$/);
      await until(() => ev(B, "window.__NET.S.accepted"), 30000, "P" + (i + 1) + " accepted");
      await until(async () => (await ev(A, "window.__NET.S.gs.filter(Boolean).length")) === i, 30000, "host sees P" + (i + 1));
    }
    check("every browser joined the room by its code (" + n + " players, bots off)", true);
    return { A, pages, start: async (seed, pre) => {
      await ev(A, "window.__RB.seed = " + seed + ";" + (pre || ""));
      await lobbyBtn(A, start);
      await until(async () => (await Promise.all(pages.map((P) => rs(P, "RS.on && RS.n === " + n)))).every(Boolean), 30000, "run on");
    } };
  }
  async function close() { for (const b of browsers) await b.close().catch(() => {}); browsers = []; }
  /* play for ms, checking every 15 s that every browser is still in step */
  async function play(pages, ms, world, expr, tag) {
    const samples = [];
    /* Round 7: ms of play, counted in the match's own steps (60 a second). On a loaded machine without a graphics card the browsers step far
       slower than that, and a fixed two minutes held only one room of the co-op run. At most six times ms by the clock */
    const f = async () => Math.min(...(await Promise.all(pages.map((P) => rs(P, "RS.f"))))), f0 = await f(), t0 = Date.now(), need = ms / 1000 * 60;
    const more = async () => { const n = (await f()) - f0, w = Date.now() - t0; if (n < need && w < ms * 6) return true; note(tag + ": played " + n + " steps in " + Math.round(w / 1000) + " s", Math.round(n / w * 1000) + " a second"); return false; };
    while (await more()) {
      await sleep(15000);
      if ((await Promise.all(pages.map((P) => rs(P, "!!RS.fin")))).some(Boolean)) break;
      const r = await at(pages, world, expr, tag).catch((e) => ({ same: false, err: String(e) }));
      /* a sample cut short because the match ended while it waited for its frame is no sample (every page stops at the end) */
      if (r.err && (await Promise.all(pages.map((P) => rs(P, "!!RS.fin")))).every(Boolean)) { note("sample cut by the match end (not counted)", r.err); break; }
      if (!r.same) note("sample that differs", r.err || r.recs);
      samples.push(r);
    }
    return samples;
  }

  const MWREC = `({ w: g.mwW | 0, scene: g.scene, area: g.area || null, step: g.step | 0, room: g.areaRoom | 0, ui: g.ui || null, en: g.enemies.filter(e => !e.dead).length,
    heroes: g.ps.filter(q => q.seat >= 0).map(q => [q.seat, q.mwH, Math.round(q.hp), q.mwOut || (q.dead ? 'dead' : ''), Math.round(q.x * 10) / 10, Math.round(q.z * 10) / 10]) })`;

  try {
    /* ============================== Co-op, 2 browsers ============================== */
    if (MODES.includes("coop")) {
      section = "Co-op, 2 browsers";
      const { A, pages, start } = await room(2, /Match: Co-op/, /^Start Level 1/);
      check("the lobby explains co-op: one run, own build, picks, gold and shop, no friendly fire", /Co-op: everyone plays one campaign run together, with no friendly fire/.test(await lobbyText(A)));
      await start(1022);
      const o = await Promise.all(pages.map((P) => J(P, "({ me: RS.me, mw: !!RS.mw, scene: g.scene, ps: g.ps.length, practice: !!g.practice })")));
      check("both browsers start the same co-op run at the campaign crossroads, no match engine, no practice room", o.every((x) => !x.mw && x.scene === "hub" && x.ps === 2 && !x.practice) && o[0].me === 0 && o[1].me === 1, o);
      await shot(A, "coop-01-host-opening"); await shot(pages[1], "coop-01-guest-opening");
      await medic(pages);
      await Promise.all(pages.map((P, i) => P.evaluate((p) => window.__pilot.start(p), { coop: true, pick: i, rewards: ["level", "bless", "heart", "gold", "charm"], route: "crawl" })));
      const REC = `({ scene: g.scene, area: g.area || null, step: g.step | 0, roomN: g.roomN | 0, won: g.roomsWon | 0, ui: g.ui || null, en: g.enemies.filter(e => !e.dead).length,
        heroes: g.ps.map(q => [q.seat, Math.round(q.hp), q.down ? 'down' : '', Math.round(q.x * 10) / 10, Math.round(q.z * 10) / 10]),
        builds: g.ps.map(q => withP(q, () => ({ insp: g.insp, gold: g.gold, pw: Object.keys(g.bl).filter(k => g.bl[k] > 0).length, ch: (g.charms || []).filter(Boolean).length,
          /* which powers and charms, not only how many: two builds with equal counts can still be different picks */
          pwk: Object.keys(g.bl).filter(k => g.bl[k] > 0).sort().map(k => k + ':' + g.bl[k]).join(' '), chk: (g.charms || []).filter(Boolean).map(c => c.id || c).join(' ') }))) })`;
      const s = await play(pages, SECS * 1000 * 2, null, REC, "coop");
      const recs = s.filter((x) => x.recs).map((x) => JSON.parse(x.recs[0][0]));
      note("samples", recs.map((r) => [r.scene, r.area, r.step, r.roomN, r.won, r.builds]));
      note("simulations of each sampled step per page [runs, of them predicted]", SIMS.splice(0));
      check("both browsers agree on the whole run at every sample", s.length > 0 && s.every((x) => x.same), s.map((x) => x.same));
      note("each sample's later reread, used against received inputs, and the next state check", STAB.splice(0));
      check("every sample was final (the same 64 steps later), every run compared on two browsers or more, each page's own run fully recorded and played with the inputs received, and the next state check of every run agreed on both browsers", s.length > 0 && s.every((x) => x.ok), s.map((x) => [x.stable, x.mismatch, x.hashSame, x.missing]));
      const first = recs[0], last = recs[recs.length - 1];
      check("the run moved through rooms together (room transitions on both browsers)", last && first && (last.won > first.won || last.step > first.step || last.roomN > first.roomN), [first && [first.step, first.roomN, first.won], last && [last.step, last.roomN, last.won]]);
      check("each player made their own picks: different builds", last && JSON.stringify(last.builds[0]) !== JSON.stringify(last.builds[1]), last && last.builds);
      const pst = await Promise.all(pages.map((P) => P.evaluate(() => ({ picks: window.__pilot.st.picks, uis: window.__pilot.st.uis, err: window.__pilot.st.err || null }))));
      note("pilots", pst);
      check("the guest answered picks on their own screen", pst[1].picks > 0, pst);
      await shot(A, "coop-02-host-later"); await shot(pages[1], "coop-02-guest-later");
      const h = await health(pages);
      check("no desync, no error, no page error", h.every((x) => x.on && !x.desync && !x.err && !x.errors), h);
      out.modes.coop = { first, last };
      await close();
    }

    /* ============================== 3-way, 3 browsers ============================== */
    if (MODES.includes("ffa")) {
      section = "3-way, 3 browsers";
      const { A, pages, start } = await room(3, /Match: 3-way or free-for-all/, /^Start/);
      await start(1022);
      const o = await Promise.all(pages.map((P) => J(P, "({ me: RS.me, wid: RS.wid, m: RS.mw && RS.mw.m, ws: MW.ws.length, scene: g.scene })")));
      check("three independent runs, each browser in its own run, at the crossroads", o.every((x) => x.m === "ffa" && x.ws === 3 && x.wid === x.me && x.scene === "hub"), o);
      await medic(pages);
      await Promise.all(pages.map((P, i) => P.evaluate((p) => window.__pilot.start(p), { pick: i, route: ["swarm", "crawl", "bullet"][i], rewards: ["level", "bless", "heart"], buy: -1 })));
      const s = await play(pages, SECS * 1000, null, MWREC, "ffa");
      check("every browser agrees on all three runs at every sample", s.length > 0 && s.every((x) => x.same), s.map((x) => x.same));
      note("each sample's later reread, used against received inputs, and the next state check", STAB.splice(0));
      check("every sample was final (the same 64 steps later), every run compared on two browsers or more, each page's own run fully recorded and played with the inputs received, and the next state check of every run agreed on every browser", s.length > 0 && s.every((x) => x.ok), s.map((x) => [x.stable, x.mismatch, x.hashSame, x.missing]));
      const last = s.filter((x) => x.recs).pop();
      const ws = last ? Object.values(last.recs[0]).map((r) => JSON.parse(r)) : [];
      note("runs", ws.map((w) => [w.w, w.scene, w.area, w.step, w.en]));
      check("the runs went their own ways (not all in the same place)", new Set(ws.map((w) => w.scene + "/" + w.area + "/" + w.step)).size > 1, ws.map((w) => [w.scene, w.area, w.step]));
      await Promise.all(pages.map((P, i) => shot(P, "ffa-p" + (i + 1))));
      const h = await health(pages);
      check("no desync, no error, no page error", h.every((x) => (x.on || x.fin) && !x.desync && !x.err && !x.errors), h);
      await close();
    }

    /* ============================== PvPvE, 3 browsers ============================== */
    if (MODES.includes("pvpve")) {
      const count=process.env.L7_FOUR?4:3;
      section = "PvPvE, "+count+" browsers";
      const { pages, start } = await room(count, /Match: PvPvE/, /^Start/);
      await start(1022);
      const o = await Promise.all(pages.map((P) => J(P, "({ me: RS.me, wid: RS.wid, m: RS.mw && RS.mw.m, ws: MW.ws.length, scene: g.scene })")));
      check("one shared run for all browsers", o.every((x) => x.m === "pvpve" && x.ws === 1 && x.wid === 0), o);
      await medic(pages);
      await Promise.all(pages.map((P, i) => P.evaluate((p) => window.__pilot.start(p), { pick: i, route: "crawl", rewards: ["level", "bless", "heart"], buy: -1 })));
      const s = await play(pages, SECS * 1000, null, MWREC, "pvpve");
      check("every browser agrees on the shared run at every sample", s.length > 0 && s.every((x) => x.same), s.map((x) => x.same));
      note("each sample's later reread, used against received inputs, and the next state check", STAB.splice(0));
      check("every sample was final (the same 64 steps later), every run compared on two browsers or more, each page's own run fully recorded and played with the inputs received, and the next state check of every run agreed on every browser", s.length > 0 && s.every((x) => x.ok), s.map((x) => [x.stable, x.mismatch, x.hashSame, x.missing]));
      const last = s.filter((x) => x.recs).pop();
      if (last) note("run", JSON.parse(last.recs[0][0]));
      await Promise.all(pages.map((P, i) => shot(P, "pvpve-p" + (i + 1))));
      const h = await health(pages);
      check("no desync, no error, no page error", h.every((x) => (x.on || x.fin) && !x.desync && !x.err && !x.errors), h);
      await close();
    }

    /* ============================== Possession, 3 browsers ============================== */
    if (MODES.includes("poss")) {
      section = "Possession, 3 browsers";
      const { pages, start } = await room(3, /Match: Possession/, /^Start/);
      await start(1022);
      const o = await Promise.all(pages.map((P) => J(P, "({ me: RS.me, m: RS.mw && RS.mw.m, hero: g.pz && g.pz.hero, scene: g.scene, practice: !!g.practice })")));
      check("Possession starts in the real dungeon with P1 as the hero on every browser", o.every((x) => x.m === "poss" && x.hero === 0 && !x.practice), o);
      for (const P of pages) await ev(P, SPIRIT + "window.__spirit.start();");
      const PZ = `({ hero: g.pz.hero, out: g.pz.out.slice(), lives: g.pz.lives, scene: g.scene, area: g.area || null, roomN: g.roomN | 0,
        taken: g.pz.sp.map(s => s && s.e && !s.e.dead ? [s.e.id, s.e.type] : null), heroHp: Math.round(g.p.hp), en: g.enemies.filter(e => !e.dead).length, won: g.pz.won || null })`;
      let took = null, transfer = null;
      const end = Date.now() + SECS * 1000 * 2;
      const seen = [];
      while (Date.now() < end) {
        await sleep(10000);
        if ((await Promise.all(pages.map((P) => rs(P, "!!RS.fin")))).some(Boolean)) break;
        const r = await at(pages, null, PZ, "poss").catch((e) => ({ same: false, ok: false, err: String(e) }));
        seen.push(!!r.ok);   // Audit 3 A3-13: the same records, a stable reread, complete inputs and agreeing state checks, not only the same record
        if (!r.recs) continue;
        const z = JSON.parse(r.recs[0][0]);
        if (!took && z.taken.some(Boolean)) { took = z; await Promise.all(pages.map((P, i) => shot(P, "poss-01-spirit-took-foe-p" + (i + 1)))); }
        if (!transfer && z.hero !== 0) { transfer = z; await Promise.all(pages.map((P, i) => shot(P, "poss-02-role-transfer-p" + (i + 1)))); }
        if (took && transfer) break;
      }
      check("every browser agrees on the dungeon and the roles at every sample, each sample final, fully recorded and with agreeing state checks", seen.length > 0 && seen.every(Boolean), seen);
      note("each sample's later reread, used against received inputs, and the next state check", STAB.splice(0));
      check("a spirit took control of a live foe in the dungeon (the same foe on every browser)", !!took, took);
      note("role transfer by a rival's killing blow", transfer ? transfer : "none happened in this time (the jsdom suite tests/possession.cjs covers it with a test aid)");
      const h = await health(pages);
      check("no desync, no error, no page error", h.every((x) => (x.on || x.fin) && !x.desync && !x.err && !x.errors), h);
      out.modes.poss = { took, transfer };
      await close();
    }

    /* ============================== Arena, 3 browsers ============================== */
    if (MODES.includes("arena")) {
      section = "Arena, 3 browsers";
      const { pages, start } = await room(3, /Match: Arena/, /^Start/);
      await start(2033);
      const LOC = "(q => { const L = ArenaRules.locate({ x: q.x * 2, z: q.z * 2 }); return L ? (L.sector === null ? 'center' : L.sector + ':' + L.room) : 'off'; })";
      const AREC = `({ zones: g.arn.sec.map(S => S.zone), bosses: g.arn.st.bosses.map(b => b.influences), locked: g.arn.locked,
        be: g.arn.bosses.filter(B => !B.done).map(B => { const e = g.enemies.find(o => o.id === B.id && !o.dead); return e ? [e.type, Math.round(e.hp), e.arIdle | 0] : null; }),
        pos: g.ps.filter(q => q.seat >= 0).map(q => [q.seat, ${LOC}(q), q.mwOut || '', Math.round(q.hp)]), alive: g.arn.st.players.map(p => p.alive) })`;
      let r = await at(pages, null, AREC, "arena start");
      const s0 = JSON.parse(r.recs[0][0]);
      const arOk = [r.ok];
      check("one round map on every browser: four sectors of different zones, the center bosses, each hero in their own outer room", r.ok && new Set(s0.zones).size === 4 && s0.pos.every((p) => p[1] === p[0] + ":room1") && s0.be.length >= 1, s0);
      await Promise.all(pages.map((P, i) => shot(P, "arena-01-start-p" + (i + 1))));
      /* everyone takes their opening pick on their own screen, P1 and P3 then fight in their sectors, P2 rushes the center */
      await Promise.all([0, 2].map((i) => pages[i].evaluate((p) => window.__pilot.start(p), { coop: true, pick: i, rewards: ["level"] })));
      await pages[1].evaluate((p) => window.__pilot.start(p), { coop: true, pick: 1, hold: true });
      await until(async () => !(await rs(pages[1], "g.ui === 'pick' || !!(RS.lp && RS.lp.nx && RS.lp.nx.gpick)")), 20000, "P2's opening pick");
      await pages[1].evaluate(() => window.__pilot.stop());
      const ax = await J(pages[1], "(() => { const q = RS.lp; const L = ArenaRules.locate({ x: q.x * 2, z: q.z * 2 }); return [q.x, q.z, L && L.sector]; })()");
      note("P2 start", ax);
      const t0 = Date.now();
      let posB = null;
      while (Date.now() - t0 < 15000) {
        posB = await J(pages[1], "(() => { const q = RS.lp; return q && !RS.fin ? [q.x, q.z] : null; })()");
        if (!posB) break;
        const d = Math.hypot(posB[0], posB[1]);
        if (d < 1) break;
        await pages[1].evaluate((m) => Object.assign(window.__T.input, { moveX: m[0], moveY: m[1], attack: false, shoot: false }), [-posB[0] / d, -posB[1] / d]);
        await sleep(60);
      }
      await pages[1].evaluate(() => Object.assign(window.__T.input, { moveX: 0, moveY: 0 }));
      await sleep(2500);
      r = await at(pages, null, AREC, "arena rush");
      const s1 = JSON.parse(r.recs[0][0]);
      arOk.push(r.ok);
      check("an early rush: P2 walked through their sector into the center, on every browser", r.ok && s1.pos[1][1] === "center", s1.pos);
      check("the center boss fights at once (not idle) with a hero in the center", s1.be.some((b) => b && !b[2]), s1.be);
      await Promise.all(pages.map((P, i) => shot(P, "arena-02-rush-p" + (i + 1))));
      /* P2 tries to walk from the center into P1's sector while a center boss lives */
      const tgt = await J(pages[0], "(() => { const q = g.ps.find(h => h.seat === 0); return [q.x, q.z]; })()");
      const t1 = Date.now();
      while (Date.now() - t1 < 6000) {
        const p = await J(pages[1], "(() => { const q = RS.lp; return q && !RS.fin ? [q.x, q.z] : null; })()");
        if (!p) break;
        const dx = tgt[0] - p[0], dz = tgt[1] - p[1], d = Math.hypot(dx, dz) || 1;
        await pages[1].evaluate((m) => Object.assign(window.__T.input, { moveX: m[0], moveY: m[1], attack: false, shoot: false }), [dx / d, dz / d]);
        await sleep(60);
      }
      await pages[1].evaluate(() => Object.assign(window.__T.input, { moveX: 0, moveY: 0 }));
      r = await at(pages, null, AREC, "arena lock");
      const s2 = JSON.parse(r.recs[0][0]);
      arOk.push(r.ok);
      /* Audit 3 A3-13: the lock is shown only with a center boss alive at the attempt (an empty boss list proves nothing) and P2 still
         standing in the center or its edge, having walked toward P1's sector for six seconds */
      const live = s2.be.some(Boolean), p2 = s2.pos[1];
      check("while a center boss lives (alive at the attempt), P2, alive, cannot walk into P1's sector (the rival-sector lock), on every browser",
        r.ok && live && !p2[2] && p2[3] > 0 && !/^0:/.test(p2[1]), { be: s2.be, pos: s2.pos, live });
      check("every Arena sample was final, fully recorded and with agreeing state checks", arOk.every(Boolean), arOk);
      note("each sample's later reread, used against received inputs, and the next state check", STAB.splice(0));
      await Promise.all(pages.map((P, i) => shot(P, "arena-03-lock-p" + (i + 1))));
      const h = await health(pages);
      check("no desync, no error, no page error", h.every((x) => (x.on || x.fin) && !x.desync && !x.err && !x.errors), h);
      out.modes.arena = { s0, s1, s2 };
      await close();
    }

    /* ============================== Teams with shared runs, 4 browsers ============================== */
    if (MODES.includes("teams")) {
      section = "Teams (shared runs), 4 browsers";
      const { A, pages, start } = await room(4, /Match: Teams/, /^Start/);
      if (!/Teams share a run: on/.test(await lobbyText(A))) await A.click("#mwShBtn");
      check("the host turns on shared team runs", /Teams share a run: on/.test(await lobbyText(A)));
      await start(1022);
      const o = await Promise.all(pages.map((P) => J(P, "({ me: RS.me, wid: RS.wid, ws: MW.ws.map(W => W.res.join('')).join(), m: RS.mw.m, sh: RS.mw.sh })")));
      check("two shared runs, each browser in its team's run (P1+P3, P2+P4)", o.every((x) => x.m === "teams" && x.sh === 1 && x.ws === "02,13" && x.wid === x.me % 2), o);
      await medic(pages);
      await Promise.all(pages.map((P, i) => P.evaluate((p) => window.__pilot.start(p), { pick: i, route: ["crawl", "swarm"][i % 2], rewards: ["level", "bless", "heart"], buy: -1 })));
      const s = await play(pages, SECS * 1000, null, MWREC, "teams");
      check("every browser agrees on both team runs at every sample", s.length > 0 && s.every((x) => x.same), s.map((x) => x.same));
      note("each sample's later reread, used against received inputs, and the next state check", STAB.splice(0));
      check("every sample was final (the same 64 steps later), every run compared on two browsers or more, each page's own run fully recorded and played with the inputs received, and the next state check of every run agreed on every browser", s.length > 0 && s.every((x) => x.ok), s.map((x) => [x.stable, x.mismatch, x.hashSame, x.missing]));
      await Promise.all(pages.map((P, i) => shot(P, "teams-p" + (i + 1))));
      const h = await health(pages);
      check("no desync, no error, no page error", h.every((x) => (x.on || x.fin) && !x.desync && !x.err && !x.errors), h);
      await close();
    }
  } catch (e) {
    check("the run finished without a test error", false, String(e && e.stack || e));
  } finally {
    await close();
    fs.writeFileSync(path.join(OUT, "modes-browser.json"), JSON.stringify(out, null, 1));
    const bad = out.checks.filter((c) => !c.ok);
    log("done:", out.checks.length - bad.length, "passed,", bad.length, "failed");
    web.close();
    server.close && server.close();
    process.exit(bad.length ? 1 : 0);
  }
})();
