// Shared kit for the runtime checks in tests/rt (games/bbi-evidence/runtime-59-sort.md, group 1). Built from tests/modes-browser.cjs
// and tests/duel-browser.cjs: each player is a separate Chromium process running the whole game page with WebGL (SwiftShader), and the
// players join one room by its code with bots off. Stand-ins for this test machine's network only: a local PeerJS link server replaces
// the public one and the public relay list is emptied, so browsers link directly over WebRTC on this computer.
// Lab network shim (page code, labelled as a test aid wherever used): every outgoing WebRTC data channel message can be delayed (lag,
// jitter), or a page cut off (down: nothing out, deaf: nothing in), as tests/net-lab.cjs does for jsdom clients. During a cut a reliable channel
// keeps its messages and delivers them in order afterwards, as a real reliable link does; the unreliable fast lane loses them. Off unless a test turns it on.
// Usage from a test: const L = await require("./lab.cjs").lab({ out: "/tmp/x" }); ... await L.finish();
// Round 6: FLAT_RANGES=1 installs tests/rt/flat-aid.cjs on every page (text ranges with a width and no height, the retest's Roboto Bold) and adds a check that each page saw it.
"use strict";
const fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const { PeerServer } = require("peer");
const { PILOT } = require("../browser-pilot.cjs");
const { FLAT_AID, FLAT_ON } = require("./flat-aid.cjs");
const { FONT_WANT, pageFaces, facesOk, facesLine } = require("./font-gate.cjs");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const NETSHIM = `(() => { if (window.__net) return; const S = RTCDataChannel.prototype.send;
  /* down: nothing goes out; deaf: nothing comes in. As on a real cut link, a reliable (ordered, resending) channel keeps what it could not
     deliver and hands it over in order once the link is back; an unreliable channel (the game's fast lane) loses it */
  const N = window.__net = { lag: 0, jit: 0, down: false, deaf: false, sent: 0, dropped: 0, delayed: 0, unheard: 0, held: 0, heard: 0 }; const last = new WeakMap(), lagQ = new WeakMap();
  const rel = ch => ch.ordered !== false && ch.maxRetransmits === null && ch.maxPacketLifeTime === null;
  const outQ = [], inQ = [];
  setInterval(() => {
    if (!N.down) while (outQ.length) { const [ch, d] = outQ.shift(); if (ch.readyState === 'open') { try { S.call(ch, d); N.sent++; } catch (e) { N.dropped++; } } }
    if (!N.deaf) while (inQ.length) { const [ch, fn, ev] = inQ.shift(); try { fn.call(ch, ev); N.heard++; } catch (e) { /* the handler's own error */ } }
  }, 20);
  const OD = Object.getOwnPropertyDescriptor(RTCDataChannel.prototype, 'onmessage');
  const hear = (ch, fn, ev) => { if (N.deaf || inQ.length) { if (rel(ch)) { inQ.push([ch, fn, ev]); N.held++; } else N.unheard++; return; } return fn.call(ch, ev); };
  if (OD && OD.set) Object.defineProperty(RTCDataChannel.prototype, 'onmessage', { configurable: true, enumerable: OD.enumerable, get() { return OD.get.call(this); },
    set(fn) { OD.set.call(this, typeof fn === 'function' ? function (ev) { return hear(this, fn, ev); } : fn); } });
  const AE = RTCDataChannel.prototype.addEventListener;
  RTCDataChannel.prototype.addEventListener = function (type, fn, o) { if (type === 'message' && typeof fn === 'function') { const f = fn; fn = function (ev) { return hear(this, f, ev); }; } return AE.call(this, type, fn, o); };
  RTCDataChannel.prototype.send = function (d) {
    if (N.down || outQ.length) { if (rel(this)) { outQ.push([this, d]); N.held++; } else N.dropped++; return; }
    if (!N.lag && !N.jit) { N.sent++; return S.call(this, d); }
    const now = performance.now(), t = Math.max(last.get(this) || 0, now + N.lag + (Math.random() * 2 - 1) * N.jit); last.set(this, t);
    const ch = this; N.delayed++;
    const go = () => { if (N.down) { if (rel(ch)) { outQ.push([ch, d]); N.held++; } else N.dropped++; return; } if (ch.readyState === 'open') { try { S.call(ch, d); N.sent++; } catch (e) { N.dropped++; } } };
    /* Testing 1 Round 5: a reliable (ordered) channel hands its delayed messages over in the order they were sent. One timer per message
       for the channel's running time can fire out of order (timers round to whole ms), so the lab lag reordered a reliable channel, which
       a real one never does; now each reliable channel keeps a queue and one timer for its head. The fast lane keeps a timer per message */
    if (!rel(ch)) { setTimeout(go, Math.max(0, t - now)); return; }
    let q = lagQ.get(ch); if (!q) { q = { list: [], t: 0 }; lagQ.set(ch, q); }
    q.list.push([t, go]); N.order = (N.order | 0) + 1;
    const pump = () => { q.t = 0; while (q.list.length && q.list[0][0] <= performance.now() + 0.5) { const [, f] = q.list.shift(); f(); } if (q.list.length) q.t = setTimeout(pump, Math.max(0, q.list[0][0] - performance.now())); };
    if (!q.t) q.t = setTimeout(pump, Math.max(0, q.list[0][0] - now));
  }; })();`;

async function lab(opts = {}) {
  const OUT = opts.out || "/tmp/rt";
  fs.mkdirSync(OUT, { recursive: true });
  const T0 = Date.now();
  const log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(0).padStart(5) + "s", ...a);
  const out = { commit: opts.commit || null, started: new Date().toISOString(), checks: [], notes: [], shots: [], aids: [] };
  let section = "";
  const L = { OUT, out, log, sleep, PILOT };
  L.section = (s) => { section = s; log("== " + s); };
  L.check = (id, name, ok, info) => {
    out.checks.push({ id, section, name, ok: !!ok, info });
    log((ok ? "ok   " : "FAIL ") + "[" + id + "] " + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 900)));
    return !!ok;
  };
  L.note = (k, v) => { out.notes.push({ section, k, v }); log("note " + k + ": " + JSON.stringify(v).slice(0, 500)); };
  L.aid = (what) => { if (!out.aids.includes(what)) out.aids.push(what); log("TEST AID: " + what); };

  const port = 19000 + Math.floor(Math.random() * 9000);
  const server = PeerServer({ port, host: "127.0.0.1", path: "/room" });
  const html = fs.readFileSync(opts.build || process.env.BUILD || path.join(__dirname, "..", "..", "index.html"), "utf8").replace(/const RELAYS = \[.*?\];/, "const RELAYS = [];");
  const peerjs = fs.readFileSync(require.resolve("peerjs").replace(/[^/]+$/, "peerjs.min.js"), "utf8") +
    '\nwindow.Peer=class extends window.Peer{constructor(id){const opts={host:"127.0.0.1",port:' + port +
    ',path:"/room",secure:false,config:{iceServers:[]}};super(...(typeof id==="string"?[id,opts]:[opts]))}}';
  const threeSrc = fs.readFileSync(process.env.THREE_PATH || require.resolve("three/build/three.min.js"));
  const web = require("http").createServer((q, a) => {
    const u = q.url.split("?")[0];
    a.writeHead(u === "/" ? 200 : 404, { "content-type": "text/html" }); a.end(u === "/" ? html : "");
  });
  await new Promise((r) => web.listen(port + 2, "127.0.0.1", r));
  L.PAGE = "http://127.0.0.1:" + (port + 2) + "/";
  let browsers = [];
  L.pages = [];
  L.everPages = [];   /* Round 6: every page the run opened, kept after it is closed, so its page errors still reach the record */

  /* one player: its own Chromium process and storage. o.query adds a page address query (e.g. "route=map"), o.store a saved localStorage */
  L.client = async (label, o = {}) => {
    const b = await chromium.launch({
      executablePath: process.env.CHROMIUM_PATH,
      args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox",
        "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows",
        "--disable-features=WebRtcHideLocalIpsWithMdns"],
    });
    browsers.push(b);
    /* o.touch: a phone (touch screen, coarse pointer), so the game shows its thumb controls (Testing 1 Round 2) */
    const ctx = await b.newContext(Object.assign({ viewport: o.viewport || { width: 560, height: 380 }, storageState: o.storageState }, o.touch ? { hasTouch: true, isMobile: true } : {}));
    await ctx.addInitScript(NETSHIM);
    /* Round 6: FLAT_RANGES=1 runs the page with text ranges that report no height (tests/rt/flat-aid.cjs, the retest's Roboto Bold) */
    if (FLAT_ON) await ctx.addInitScript(FLAT_AID);
    const p = await ctx.newPage();
    p.label = label; p.errors = []; p.browser = b; p.ctx = ctx;
    p.on("pageerror", (e) => { p.errors.push(String(e.stack || e)); log(label, "pageerror", String(e).slice(0, 200)); });
    await p.route("**/*", (r) => {
      const u = r.request().url();
      if (u.startsWith("http://127.0.0.1")) return r.continue();
      if (u.includes("three.min.js")) return r.fulfill({ contentType: "application/javascript", body: threeSrc });
      if (u.includes("peerjs.min.js")) return r.fulfill({ contentType: "application/javascript", body: peerjs });
      return r.abort();
    });
    await p.goto(L.PAGE + (o.query ? "?" + o.query : ""));
    await p.waitForFunction(() => !!window.__T && !!window.__RS, null, { timeout: 60000 });
    await p.evaluate((c) => window.__T.ev(c), PILOT);
    L.pages.push(p); L.everPages.push(p);
    return p;
  };
  /* reload a player's page (same browser, same storage), as a refresh */
  L.reload = async (p) => {
    await L.flatCount(p, true);
    await p.reload();
    await p.waitForFunction(() => !!window.__T && !!window.__RS, null, { timeout: 60000 });
    await p.evaluate((c) => window.__T.ev(c), PILOT);
  };
  /* Round 6: with FLAT_RANGES=1, whether the aid is installed on the page and how many text boxes it has flattened, read before the
     page reloads or closes (a reload starts the page's count again, so counts are added up); a page that never measured a text range
     (a hub with no HUD text, a title screen) has nothing to flatten and counts 0 */
  L.flatCount = async (p, reloading) => {
    if (!FLAT_ON) return;
    const r = await p.evaluate(() => [typeof window.__flatRanges === "number", window.__flatRanges || 0]).catch(() => [false, 0]);
    p.flatOn = (p.flatOn === undefined ? true : p.flatOn) && r[0];
    if (reloading) { p.flatSum = (p.flatSum || 0) + r[1]; p.flatN = p.flatSum; } else p.flatN = Math.max(p.flatN || 0, (p.flatSum || 0) + r[1]);
  };
  /* Round 7: the face each page really draws with, read before it closes (tests/rt/font-gate.cjs, FONT_WANT) */
  L.fontRead = async (p) => { if (!p.faces) p.faces = await pageFaces(p).catch(() => []); };
  L.closePage = async (p) => { await L.fontRead(p); await L.flatCount(p); await p.browser.close().catch(() => {}); browsers = browsers.filter((x) => x !== p.browser); L.pages = L.pages.filter((x) => x !== p); };
  L.closeAll = async () => { for (const p of L.pages) { await L.fontRead(p); await L.flatCount(p); } for (const b of browsers) await b.close().catch(() => {}); browsers = []; L.pages = []; };

  const ev = L.ev = (P, code) => P.evaluate((c) => window.__T.ev(c), code);
  L.rs = (P, e) => ev(P, "(()=>{const RS=window.__RS, MW=RS.T.mw;return " + e + "})()");
  L.J = async (P, e) => JSON.parse(await ev(P, "JSON.stringify((()=>{const RS=window.__RS, MW=RS.T.mw;return " + e + "})())"));
  L.until = async (fn, ms, what) => {
    const end = Date.now() + ms;
    for (;;) {
      let v = false;
      try { v = await fn(); } catch (e) { v = false; }
      if (v) return v;
      if (Date.now() > end) throw Error("timeout: " + what);
      await sleep(250);
    }
  };
  L.shot = async (P, name) => { const f = path.join(OUT, name + ".png"); try { await P.screenshot({ path: f }); out.shots.push(path.basename(f)); } catch (e) { log("shot failed", name); } return f; };
  L.lobbyBtn = (P, re) => P.evaluate((src) => { const re = new RegExp(src); const b = [...document.querySelectorAll("#lobbyBody button")].find((x) => re.test(x.textContent.trim())); if (!b) return false; b.click(); return true; }, re.source);
  L.lobbyText = (P) => P.evaluate(() => (document.getElementById("lobbyBody") || { textContent: "" }).textContent);
  L.hud = (P) => P.evaluate(() => (document.getElementById("mwHud") || { textContent: "" }).textContent);
  L.pilot = (P, plan) => P.evaluate((p) => window.__pilot.start(p), plan);
  L.plan = (P, o) => P.evaluate((x) => window.__pilot.set(x), o);
  L.pst = (P) => P.evaluate(() => ({ last: window.__pilot.st.last, plan: window.__pilot.plan, trail: window.__pilot.st.trail.slice(-6), hops: window.__pilot.st.hops | 0, err: window.__pilot.st.err || null }));
  L.stopPilots = (pages) => Promise.all(pages.map((P) => P.evaluate(() => window.__pilot && window.__pilot.stop()).catch(() => {})));
  L.net = (P, o) => P.evaluate((x) => Object.assign(window.__net, x), o);
  L.settled = (P) => L.rs(P, "Math.min(RS.f, RS.mw ? MW.ok : (RS.T.conf ? RS.T.conf() : RS.f))");
  L.frame = async (pages) => Math.max(...(await Promise.all(pages.map((P) => L.rs(P, "RS.f")))));
  /* run page code on every client at one simulation step F (the same step everywhere, so it is part of the shared simulation) */
  L.atF = async (pages, F, code) => {
    for (const P of pages) await ev(P, `(() => { const A = window.__RB.atF = window.__RB.atF || {}, prev = A[${F}]; A[${F}] = () => { if (prev) prev(); ${code} }; })()`);
  };
  /* the same record on every client at one settled step (world: that run only, null: every run) */
  L.at = async (pages, world, expr, tag, ahead = 60) => {
    const now = await L.frame(pages);
    const F = Math.ceil((now + ahead) / 4) * 4;
    const key = "__rec" + F + "_" + (world === null ? "all" : world);
    await L.atF(pages, F, `if (${world === null ? "true" : "(g.mwW | 0) === " + world}) { (window.${key} = window.${key} || {})[g.mwW | 0] = JSON.stringify(${expr}); }`);
    await L.until(async () => (await Promise.all(pages.map((P) => L.settled(P)))).every((x) => x > F + 4), 90000, tag + " settle");
    const recs = await Promise.all(pages.map((P) => P.evaluate((k) => JSON.stringify(window[k] || null), key)));
    return { F, same: recs.every((r) => r === recs[0]), recs: recs.map((r) => JSON.parse(r)) };
  };
  /* test aid, the same on every client at the same steps: every 2 s a hero of these seats (all when null) below 60% health in their own
     run is put back to full, so the simple pilot lives long enough to show what the check needs */
  /* Round 2: the medic's seats and its end are scheduled for one future step on every browser (window.__medSch), never read from a
     page variable that each browser sets at its own moment: a heal that one browser made and the other did not put the two
     simulations out of step under a heavy load */
  L.medic = async (pages, seats = null) => {
    const F = Math.ceil(((await L.frame(pages)) + 120) / 120) * 120;
    for (const P of pages)
      await ev(P, `(() => { (window.__medSch = window.__medSch || []).push([${F}, ${JSON.stringify(seats)}]); if (window.__medOn) return; window.__medOn = 1; const A = window.__RB.atF = window.__RB.atF || {};
        const heal = (f) => { let S = 'off'; for (const [at, s] of window.__medSch) if (at <= f) S = s; if (S === 'off') return; for (const q of g.ps) if (q.seat >= 0 && (!S || S.indexOf(q.seat) >= 0) && !q.dead && !q.down && !q.mwOut && (q.mwH === undefined || q.mwH === g.mwW) && q.hp < q.maxHp * 0.6) { q.hp = q.maxHp; window.__medN = (window.__medN | 0) + 1; } };
        for (let f = ${F}; f < ${F} + 120 * 4000; f += 120) { const prev = A[f], ff = f; A[f] = () => { if (prev) prev(); heal(ff); }; } })()`);
    L.aid("medic: heroes below 60% health are put back to full every 2 s, at the same step on every browser");
  };
  L.medicOff = async (pages) => {
    const F = Math.ceil(((await L.frame(pages)) + 120) / 120) * 120;
    await Promise.all(pages.map((P) => ev(P, `(() => { (window.__medSch = window.__medSch || []).push([${F}, 'off']); return 1; })()`)));
  };
  L.health = (pages) => Promise.all(pages.map(async (P) => ({ who: P.label, ...(await L.J(P, "({ on: RS.on, desync: RS.desync | 0, err: RS.err || '', fin: !!RS.fin })")), errors: P.errors.length })));
  L.healthy = (h) => h.every((x) => (x.on || x.fin) && !x.desync && !x.err && !x.errors);
  /* the room host makes a room, picks the mode, and the others join by its code; returns the pages and a start() */
  L.room = async (n, modeRe, opts = {}) => {
    const pages = opts.pages ? opts.pages.slice() : [await L.client(opts.labels ? opts.labels[0] : "P1", opts.client)];
    const A = pages[0];
    if (!opts.pages) { await A.click("#friendsBtn"); await A.click("#onlineBtn"); }
    await L.lobbyBtn(A, /^Host a game$/);
    await L.until(async () => (await ev(A, "window.__NET.S.st")) === "host" && (await ev(A, "window.__NET.S.code")), 30000, "room code");
    for (let i = 0; i < 10 && modeRe && !modeRe.test(await L.lobbyText(A)); i++) await A.click("#mwPickBtn");
    const code = await ev(A, "window.__NET.S.code");
    for (let i = 1; i < n; i++) {
      let B = pages[i];
      if (!B) { B = await L.client(opts.labels ? opts.labels[i] : "P" + (i + 1), opts.client); pages.push(B); await B.click("#friendsBtn"); await B.click("#onlineBtn"); }
      await L.lobbyBtn(B, /^Join with a code$/);
      await B.fill("#lobbyBody input", String(code));
      await L.lobbyBtn(B, /^Join$/);
      await L.until(() => ev(B, "window.__NET.S.accepted"), 30000, B.label + " accepted");
      await L.until(async () => (await ev(A, "window.__NET.S.gs.filter(Boolean).length")) === i, 30000, "host sees " + B.label);
    }
    return { A, pages, code, start: async (seed, startRe = /^Start/, pre = "") => {
      await ev(A, "window.__RB.seed = " + seed + ";" + pre);
      await L.lobbyBtn(A, startRe);
      await L.until(async () => (await Promise.all(pages.map((P) => L.rs(P, "RS.on && RS.n === " + n)))).every(Boolean), 30000, "run on");
    } };
  };
  /* play for ms, checking every 15 s that every browser is still in step */
  L.play = async (pages, ms, world, expr, tag, every = 15000) => {
    const samples = [], end = Date.now() + ms;
    while (Date.now() < end) {
      await sleep(Math.min(every, Math.max(0, end - Date.now())));
      if ((await Promise.all(pages.map((P) => L.rs(P, "!!RS.fin")))).some(Boolean)) break;
      samples.push(await L.at(pages, world, expr, tag).catch((e) => ({ same: false, err: String(e) })));
    }
    return samples;
  };
  /* Round 6: with { pageErrors: "fail" } an uncaught page error in any page fails the run (its own check), even when every reading
     passed; without it page errors stay notes, as before */
  L.finish = async (name, fo = {}) => {
    await L.closeAll();
    out.ended = new Date().toISOString();
    /* Round 6: L.pages is emptied by closeAll (and pruned by closePage), so the old loop here recorded nothing: read every page opened */
    for (const P of L.everPages) for (const e of P.errors) out.notes.push({ k: "pageerror " + P.label, v: e.slice(0, 400) });
    if (FLAT_ON) {
      const n = L.everPages.map((P) => P.label + ":" + (P.flatOn ? "" : "NOT INSTALLED ") + (P.flatN || 0));
      const tot = L.everPages.reduce((a, P) => a + (P.flatN || 0), 0);
      L.check("run", "flat text ranges in force (FLAT_RANGES=1): the aid is installed on all " + L.everPages.length + " pages and flattened " + tot + " text boxes", L.everPages.length > 0 && L.everPages.every((P) => P.flatOn) && tot > 0, { pages: n });
    }
    out.faces = L.everPages.map((P) => ({ page: P.label, faces: P.faces || [] }));
    if (FONT_WANT) L.check("run", "every one of the run's " + L.everPages.length + " pages draws its words in the declared face (FONT_WANT=" + FONT_WANT.source + ")", L.everPages.length > 0 && L.everPages.every((P) => facesOk(P.faces || [])), { pages: L.everPages.filter((P) => !facesOk(P.faces || [])).map((P) => P.label + ": " + facesLine(P.faces || [])).slice(0, 6) });
    else if (L.everPages.length) log("note faces drawn (none declared): " + facesLine(L.everPages[0].faces || []));
    if (fo.pageErrors === "fail") {
      const errs = L.everPages.flatMap((P) => P.errors.map((e) => P.label + ": " + e.split("\n")[0].slice(0, 300)));
      L.check("run", "no uncaught page error in any of the run's " + L.everPages.length + " pages", errs.length === 0, { errors: errs.slice(0, 8), n: errs.length });
    }
    fs.writeFileSync(path.join(OUT, (name || "result") + ".json"), JSON.stringify(out, null, 1));
    web.close(); try { server.close && server.close(); } catch (e) { /* closed */ }
    const bad = out.checks.filter((c) => !c.ok);
    log("done:", out.checks.length - bad.length, "passed,", bad.length, "failed");
    return bad.length;
  };
  return L;
}
module.exports = { lab, NETSHIM, sleep };
