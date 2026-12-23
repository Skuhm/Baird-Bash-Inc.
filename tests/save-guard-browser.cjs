// Audit 2 validation Z2 in real Chromium: no account, and this device refusing both the profile save and the device's waiting list.
// A solo run ends with a boss win; its credits are confirmed but saved nowhere. The player has clicked the page (user activation), then
// tries to leave: the browser's own "leave this page?" question must appear, and staying keeps the credits. Storage comes back while the
// player is idle: the page saves the credits by itself, and leaving no longer asks. A fresh page on the same storage holds the win and the
// boss once, and again after another reload. The refusal is a test aid: Storage.setItem throws for the two keys until the test lifts it.
// Audit 3 A3-05: leaving is observed, never inferred. The dialog and navigation observers are in place before the page is asked to leave;
// the result is one of: the leave-page question came and was dismissed (the page stays, and is checked to still be the game), the
// browser committed the destination, or an explicit timeout (that page is closed and never used again). The destination is about:blank
// (DEST=blank) or a page this server answers only after 9 s (DEST=slow, a commit later than the old 8 s poll). Save now is the visible
// button, clicked by the browser (no direct save call), and the second leave must arrive at the destination.
// Audit 3 A3-05 (final, the review at c9dd464): the page's own retry is observed, never timed. Storage comes back right after a retry has
// failed (the page's retry delay has doubled), and the test then waits for the page's state through the next retry it has scheduled (its
// own delay plus a margin), not for a fixed 3.6 s. A page that asked a second time, or whose navigation did not arrive, is closed without
// another navigation and the reloads open a fresh page in the same browser profile. Save now: storage is given back on the click event
// itself (a capture listener on the page), so the page's own retry cannot save first and take the button away; the button must be
// visible and enabled, is clicked once by the browser, and a failed click is reported with what was at its place. The stored balance,
// the rank and the receipt (what was paid for it) are read back exactly.
// Testing 1 Round 8: storage is given back and the schedule is read in one page task. Round 7 read the retry's delay (6 s) in one call and gave
// storage back in another: on a slow machine that 6 s retry failed in between, the page then waited 12 s, and the test stopped looking after
// 8.5 s (the retest's DEST=blank and DEST=slow, and its savelate probe). Now the page itself, in one step, checks that a retry has failed and
// that the next one is scheduled, gives storage back, and returns that timer: its delay and what is left of it. The save must come from that
// very timer (not before it fires), within what was left plus a margin. LATE=<ms> waits before giving storage back (the control: any value works)
// Usage: NODE_PATH=<node_modules with playwright> CHROMIUM_PATH=<chromium> [BUILD=<another index.html>] [DEST=blank|slow] node tests/save-guard-browser.cjs
"use strict";
const fs = require("fs"), path = require("path"), http = require("http");
const { chromium } = require("playwright");
const root = path.join(__dirname, "..");
/* review V5: the build is the first path argument, else BUILD, else the repository's index.html; printed with its SHA-256 */
{ const arg = process.argv.slice(2).find((a) => !a.startsWith("-")); if (arg) process.env.BUILD = path.resolve(arg);
  const f = process.env.BUILD || path.join(root, "index.html");
  console.log("BUILD " + f + " sha256 " + require("crypto").createHash("sha256").update(fs.readFileSync(f)).digest("hex")); }
const { frameTime, clickMs, throttle } = require("./frame-time.cjs");
const SAVE = "charmcrawl.save.v1", PEND = "bbi_wk_pend";
const DEST = process.env.DEST === "slow" ? "slow" : "blank", SLOW_MS = 9000, LEAVE_MS = 25000;
console.log("DEST " + DEST + (DEST === "slow" ? " (the destination answers after " + SLOW_MS + " ms)" : " (about:blank)"));
/* FORCE2=1 (a control of the test itself): storage is not given back in Z2, so the second leave asks again. Z2's restoration and reload
   checks must then fail cleanly: the guarded page is closed without another navigation and a fresh page reads (no aborted navigation) */
const FORCE2 = process.env.FORCE2 === "1";
if (FORCE2) console.log("FORCE2: Z2's storage is kept refused, so the second leave asks again (the Z2 restoration and reload checks must fail cleanly)");
const LATE = +process.env.LATE || 0; if (LATE) console.log("LATE: storage is given back " + LATE + " ms after a failed retry was seen");
/* every timer of the page, with when it was set, its delay and when it fired (observation only: the game's timers run as before) */
const TIMERS = () => { const native = window.setTimeout, T = window.__timers = new Map(); window.setTimeout = function (fn, ms, ...a) { if (typeof fn !== "function") return native.apply(this, arguments); const o = { at: performance.now(), ms: +ms || 0, fired: null }; const id = native(function () { o.fired = performance.now(); return fn.apply(this, arguments); }, ms, ...a); T.set(id, o); return id; }; };
/* gives storage back (code: what that is) in the same page task that reads the schedule; null while no failed retry's successor is scheduled */
const RESTORE = (code) => `if (SAVE.vrIn || !SAVE.vrt || !(SAVE.vrMs > 3000)) return null; const t = window.__timers.get(SAVE.vrt); if (!t || t.fired !== null) return null; ${code}; window.__retryId = SAVE.vrt; return { id: SAVE.vrt, delayMs: SAVE.vrMs, timerMs: t.ms, leftMs: Math.round(t.at + t.ms - performance.now()) };`;
/* waits for the save through that timer. read: the page's state; done: whether it is saved */
async function restoreAndWatch(page, J, code, state, done) {
  const t0 = Date.now(); let seen = await J("return { vrMs: SAVE.vrMs | 0 }");
  while (!seen.error && !(seen.vrMs > 3000) && Date.now() - t0 < 12000) { await page.waitForTimeout(100); seen = await J("return { vrMs: SAVE.vrMs | 0 }"); }
  const out = { failedFirst: seen.vrMs > 3000, seenDelayMs: seen.vrMs || null, waitedForFailMs: Date.now() - t0 };
  if (LATE) await page.waitForTimeout(LATE);
  let plan = null; const t1 = Date.now();
  while (!plan && Date.now() - t1 < 12000) { plan = await J(RESTORE(code)); if (plan && plan.error) break; if (!plan) await page.waitForTimeout(50); }
  out.plan = plan; out.saved = false; let v = await J(state); if (!plan || plan.error) return { out, v };
  const bound = Math.max(0, plan.leftMs) + 2500, t2 = Date.now(); out.boundMs = bound; out.early = false;
  for (;;) {
    v = await J(state); const f = await J("const t = window.__timers.get(window.__retryId); return { fired: t && t.fired !== null ? Math.round(t.fired - t.at) : null }"), ok = !v.error && done(v);
    if (ok && f.fired === null) out.early = true;   // saved, but not by the retry that was scheduled
    if (ok) { out.saved = true; out.savedAfterMs = Date.now() - t2; out.firedAfterMs = f.fired; break; }
    if (v.error || Date.now() - t2 >= bound) { out.firedAfterMs = f.fired; break; }
    await page.waitForTimeout(150);
  }
  return { out, v };
}
const checks = [];
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 1200))); };
(async () => {
  const web = http.createServer((q, a) => {
    if (q.url.split("?")[0] === "/slow") { setTimeout(() => { a.writeHead(200, { "content-type": "text/html" }); a.end("<p>left</p>"); }, SLOW_MS); return; }   // A3-05: a slow destination
    const f = q.url === "/" ? (process.env.BUILD || path.join(root, "index.html")) : path.join(root, decodeURIComponent(q.url.split("?")[0]));   // BUILD: another copy of the game (negative control)
    if (!(f.startsWith(root) || f === process.env.BUILD) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { a.writeHead(404); return a.end(); }
    a.writeHead(200, { "content-type": f.endsWith(".js") ? "application/javascript" : "text/html" });
    fs.createReadStream(f).pipe(a);
  });
  await new Promise((r) => web.listen(0, "127.0.0.1", r));
  const url = "http://127.0.0.1:" + web.address().port + "/";
  const dest = DEST === "slow" ? url + "slow" : "about:blank";
  /* A3-05: leave a page. Observers first, then the request to leave; the outcome is observed (a dismissed question, or the destination
     committed), or an explicit timeout. dl: the page's dialog list (its own handler dismisses each question) */
  async function leaveOf(page, dl) {
    const n = dl.length;
    const asked = new Promise((res) => { const h = (d) => { page.off("dialog", h); res({ how: "asked", type: d.type() }); }; page.on("dialog", h); });
    const arrived = page.waitForEvent("framenavigated", { predicate: (f) => f === page.mainFrame() && f.url() === dest, timeout: LEAVE_MS }).then(() => ({ how: "arrived" }), () => ({ how: "timeout" }));
    await page.evaluate((d) => { setTimeout(() => { location.href = d; }, 0); }, dest).catch(() => {});
    const r = await Promise.race([asked, arrived]);
    if (r.how === "asked") {
      /* the question was dismissed: the navigation is cancelled; the page must still be the game, answering */
      const still = await page.waitForFunction(() => !!window.__T && location.href.indexOf("http") === 0, null, { timeout: 5000, polling: 100 }).then(() => true, () => false);
      return { asked: true, arrived: false, timeout: !still, url: page.url(), n: dl.length - n };
    }
    if (r.how === "arrived") { await page.waitForLoadState("domcontentloaded").catch(() => {}); return { asked: dl.length > n, arrived: page.url() === dest, timeout: false, url: page.url() }; }
    return { asked: dl.length > n, arrived: false, timeout: true, url: page.url() };
  }
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"] });
  const errors = [];
  try {
    const ctx = await b.newContext();
    /* the test aid: this device refuses the two keys until window.__refuseOff is set (a page reload keeps refusing unless lifted) */
    await ctx.addInitScript(([S, P]) => {
      const set0 = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) { if (this === window.localStorage && !window.__refuseOff && !localStorage.getItem("__lift") && (k === S || k === P)) throw new DOMException("refused", "QuotaExceededError"); return set0.apply(this, arguments); };
    }, [SAVE, PEND]);
    await ctx.addInitScript(TIMERS);
    await ctx.route("**/*", (r) => (r.request().url().startsWith(url) ? r.continue() : r.abort()));
    const p = await ctx.newPage();
    p.on("pageerror", (e) => errors.push(String(e)));
    const dialogs = [];
    p.on("dialog", async (d) => { dialogs.push(d.type()); await d.dismiss(); });   // dismissing a beforeunload question means: stay
    await p.goto(url, { timeout: 120000 });
    await p.waitForFunction(() => !!window.__T);
    const ev = (code) => p.evaluate((c) => window.__T.ev(c), code);
    const J = async (code) => JSON.parse(await ev("JSON.stringify((() => { " + code + " })())"));
    /* review V5: leaving is waited for, not timed: either the leave-page question came (and was dismissed, so the page stays) or the
       browser reached about:blank. A read on a page that is going away is reported, never a crash (the old build's page leaves) */
    const leave = () => leaveOf(p, dialogs);
    const safeJ = async (code) => { try { return await J(code); } catch (e) { return { error: String(e).slice(0, 160) }; } };
    const r0 = await J(`startGame(1); while (g.ui === 'pick') choose(0); g.practice = false; if (g.route) g.route.test = false; g.wkEv = []; WK_PEND = [];
      g.area = 'swarm'; g.roomN = 4; window.__s0 = META.shards | 0; wkAreaWin(false, true, false); endRun(true);
      return { vol: !!SAVE.vol, live: g.wkEv.filter(e => e.wf).map(e => e.t).sort().join(','), saved: localStorage.getItem('${SAVE}'), list: localStorage.getItem('${PEND}'), wins: META.wins | 0, s0: window.__s0 }`);
    await p.mouse.click(10, 10);   // user activation: a browser asks before leaving only a page the person has used
    await p.waitForTimeout(300);
    const L1 = await leave();
    const stayed = L1.asked && !L1.timeout && L1.url === url;   // A3-05: observed: the question came, was dismissed, and the game page answers
    const r1 = stayed ? await safeJ(`return { vol: !!SAVE.vol, live: g.wkEv.filter(e => e.wf && !WK_DONE.has(e.k)).map(e => e.t).sort().join(',') }`) : null;   // still waiting in the run (the save failed, so nothing is counted in memory yet)
    check("Z2 Chromium: with no account and both keys refused, a won run's confirmed credits are unsaved, and leaving after a click shows the browser's leave-page question; staying keeps them",
      r0.vol && /boss/.test(r0.live) && /re/.test(r0.live) && r0.saved === null && dialogs[0] === "beforeunload" && stayed && r1 && r1.vol && r1.live === r0.live, { r0, dialogs, L1, r1 });
    /* storage comes back while the player is idle: the page saves the credits by itself, then leaving no longer asks (on a build whose
       page already left, there is nothing left to save: reported as such) */
    let r2 = { error: "the page had already left" }, L2 = null, retry = null;
    const R2 = `return { vol: !!SAVE.vol, live: g.wkEv.filter(e => e.wf && !WK_DONE.has(e.k)).length, saved: !!localStorage.getItem('${SAVE}'), gain: (META.shards | 0) - window.__s0, wins: META.wins | 0, vrMs: SAVE.vrMs | 0 }`;
    if (stayed) {
      /* A3-05 (final): wait for one of the page's own retries to fail while storage is still refused (its delay doubles from 3 s), then
         give storage back at once, so the next save comes only with the retry the page has scheduled next, and wait for it by observation */
      const w = await restoreAndWatch(p, safeJ, FORCE2 ? "" : `window.__refuseOff = true; localStorage.setItem("__lift", "1")`, R2, (x) => !x.vol && x.live === 0 && x.saved);
      r2 = w.v; retry = w.out;
      await p.mouse.click(10, 10).catch(() => {});
      L2 = await leave();
    }
    check("Z2 Chromium: storage restored right after a failed retry: the page saved the credits by itself with its next retry (observed within that retry's own delay), and leaving then shows no question and arrives at the destination",
      !r2.error && retry && retry.failedFirst && retry.saved && !retry.early && retry.firedAfterMs !== null && !r2.vol && r2.live === 0 && r2.saved && r2.gain > 0 && r2.wins === 1 && L2 && !L2.asked && L2.arrived && !L2.timeout, { r2, retry, L2, dialogs });
    /* a fresh page on the same storage, twice: the win, the boss payout and its defeat record once */
    /* A3-05: a page whose navigation never resolved is not used again: the reloads open a fresh page in the same browser profile */
    /* A3-05 (final): the game page is reused only if it really left (the second leave arrived, with no question); a page that asked
       again or never arrived is closed without another navigation (no beforeunload) and a fresh page in the same profile reads */
    let rp = p, fresh = false;
    if (!(L2 && L2.arrived && !L2.asked && !L2.timeout)) { await p.close({ runBeforeUnload: false }).catch(() => {}); rp = await ctx.newPage(); fresh = true; rp.on("pageerror", (e) => errors.push(String(e))); rp.on("dialog", async (d) => { dialogs.push(d.type()); await d.dismiss(); }); }
    const read = async () => { await rp.goto(url, { timeout: 120000 }); await rp.waitForFunction(() => !!window.__T); await rp.waitForTimeout(400);
      return JSON.parse(await rp.evaluate((c) => window.__T.ev(c), "JSON.stringify((() => { return { wins: META.wins | 0, shards: META.shards | 0, beat: META.risk.beat.indexOf('main:swarm') >= 0, list: localStorage.getItem('" + PEND + "') } })())")); };
    let r3, r4;
    try { r3 = await read(); r4 = await read(); } catch (e) { r3 = r4 = { error: String(e).slice(0, 200) }; }
    if (fresh) console.log("note: the reloads used a fresh page (the game page asked again or did not arrive)");
    check("Z2 Chromium: after two reloads the win, the boss payout and its defeat record are stored once, nothing waiting",
      !r2.error && !r3.error && r3.wins === 1 && r3.beat && r3.shards === r0.s0 + r2.gain && r4.wins === 1 && r4.shards === r3.shards && !r3.list && !r4.list, { r0: { s0: r0.s0 }, r2, r3, r4, fresh });
    /* review V2 and V3 in Chromium: a stand-in account (claude.use, as the game reaches it) whose writes never answer after the first
       read; this device refusing its keys until lifted (the same aid). V2: a Workshop purchase nothing holds yet must make leaving ask;
       Save now after this device's copy comes back holds it, and leaving then does not ask. V3: a won run settled into the unheld
       revision, both keys refused: leaving asks; the profile key alone coming back while idle lets the retry store the whole save */
    const acctPage = async (refuse) => {
      const c2 = await b.newContext();
      await c2.addInitScript(([S, P, keys]) => {
        const set0 = Storage.prototype.setItem;
        Storage.prototype.setItem = function (k, v) { const off = window.__off || []; if (this === window.localStorage && keys.indexOf(k) >= 0 && off.indexOf(k) < 0) throw new DOMException("refused", "QuotaExceededError"); return set0.apply(this, arguments); };
        const doc = { get: () => Promise.resolve({ exists: false, data: () => null }), set: () => new Promise(() => {}) };   // every account write hangs
        window.claude = { use: async (k) => (k === "user" ? { id: async () => "acct" } : k === "db" ? { doc: () => doc } : null) };
      }, [SAVE, PEND, refuse]);
      await c2.addInitScript(TIMERS);
      await c2.route("**/*", (r) => (r.request().url().startsWith(url) ? r.continue() : r.abort()));
      const q = await c2.newPage(); const dl = [];
      if (await throttle(q)) console.log("AID: a slow machine stood in for: SLOW=" + (process.env.SLOW || "") + " FRAME_MS=" + (process.env.FRAME_MS || ""));
      q.on("pageerror", (e) => errors.push(String(e)));
      q.on("dialog", async (d) => { dl.push(d.type()); await d.dismiss(); });
      await q.goto(url, { timeout: 120000 }); await q.waitForFunction(() => !!window.__T); await q.waitForTimeout(500);
      const QJ = async (code) => { try { return JSON.parse(await q.evaluate((c) => window.__T.ev(c), "JSON.stringify((() => { " + code + " })())")); } catch (e) { return { error: String(e).slice(0, 160) }; } };
      const qleave = () => leaveOf(q, dl);
      return { c2, q, QJ, qleave };
    };
    {
      const P2 = await acctPage([SAVE]);
      const w0 = await P2.QJ(`META.shards = 100; META.total = 100; const ok = buyWork('purse'); return { ok, saved: buyWork.saved === undefined ? ok : buyWork.saved, msg: WK_UI.msg, shards: META.shards }`);
      /* the Workshop, opened as a player opens it. Round 7: a failed opening click was dropped here, and the Save now click then failed on a
         screen that was never opened (the retest's second run: a button with no box, the title at its place); it is now kept and checked */
      const ft = await frameTime(P2.q), tw = Date.now(); let opened = await P2.q.click("#workBtn", { timeout: clickMs(ft, 30000) }).then(() => "clicked", (e) => String(e).split("\n").slice(0, 4).join(" | ").slice(0, 300));
      const shown = await P2.q.waitForFunction(() => { const b = document.getElementById("wkSaveNow"); return !!b && b.getBoundingClientRect().width > 0; }, null, { timeout: clickMs(ft, 5000), polling: 100 }).then(() => true, () => false);
      console.log("note: the Workshop: frame " + JSON.stringify(ft) + " ms; opened in " + (Date.now() - tw) + " ms (" + opened + "), Save now drawn: " + shown);
      const L1 = await P2.qleave();
      let w1 = null, L2 = null, clicked = false, clickInfo = null;
      if (L1.asked && !L1.timeout && L1.url === url) {
        /* A3-05 (final): storage comes back on the click itself (a capture listener runs before the button's own), so the page's own
           retry cannot save first and take the button away while the test reaches for it */
        await P2.q.evaluate((S) => { document.addEventListener("click", (e) => { if (e.target && e.target.id === "wkSaveNow") { window.__off = [S]; window.__clickSeen = (window.__clickSeen | 0) + 1; } }, true); }, SAVE);
        const btn = P2.q.locator("#wkSaveNow");
        const pre = await btn.evaluate((b) => { const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, at = document.elementFromPoint(x, y);
          return { visible: !!(r.width && r.height) && getComputedStyle(b).visibility !== "hidden", disabled: b.disabled, box: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], vw: innerWidth, vh: innerHeight, at: at ? (at.id || at.tagName) : null }; }, null, { timeout: clickMs(ft, 5000) }).catch((e) => ({ error: String(e).slice(0, 200) }));
        const tc = Date.now();
        /* Round 7: the old limits, or 20 of the page's own drawn frames when those take longer (tests/frame-time.cjs) */
        /* Round 8: frames are measured again here (the machine may be slower than when the Workshop opened: one run gave the scroll 5 s and lost it),
           and the scroll, which waits for the button to hold still, has the click's own limit */
        const ft2 = await frameTime(P2.q); if (ft2.max > ft.max) Object.assign(ft, ft2);
        try { await btn.scrollIntoViewIfNeeded({ timeout: clickMs(ft, 15000) }); await btn.click({ timeout: clickMs(ft, 15000) }); clicked = true; }
        catch (e) { clickInfo = { error: String(e).split("\n").slice(0, 4).join(" | ").slice(0, 400) }; }
        const seen = await P2.q.evaluate(() => window.__clickSeen | 0).catch(() => null);
        clickInfo = Object.assign({ opened, shown, frame: ft, took: Date.now() - tc, pre, seen }, clickInfo || {});
        if (!clicked) console.log("note: the Save now click failed: " + JSON.stringify(clickInfo));
        await P2.q.waitForFunction(() => { try { return !saveUnheld(); } catch (e) { return false; } }, null, { timeout: 3000, polling: 100 }).catch(() => {});
        w1 = await P2.QJ(`const d = JSON.parse(localStorage.getItem('${SAVE}') || 'null') || {}; return { unheld: typeof saveUnheld === 'function' ? saveUnheld() : null, saved: d.shards, rank: d.ups ? d.ups.purse | 0 : null, paid: d.wk && d.wk.paid ? d.wk.paid.purse || null : null, button: !!document.getElementById('wkSaveNow') }`);
        L2 = await P2.qleave();
      }
      await P2.c2.close();
      check("V2 Chromium: a Workshop purchase the account has not answered (its writes hang) and this device refused: not called saved, and leaving asks; the visible, enabled Save now button, clicked once by the browser with storage given back on that click, holds it (80 shards, Old Purse I and its receipt of 20 stored, the button gone), and leaving then does not ask and arrives at the destination",
        w0.ok && opened === "clicked" && shown && !w0.saved && /not stored yet/.test(w0.msg || "") && L1.asked && !L1.timeout && clicked && clickInfo && clickInfo.seen === 1 && clickInfo.pre && clickInfo.pre.visible && !clickInfo.pre.disabled &&
        w1 && w1.unheld === false && w1.saved === 80 && w1.rank === 1 && JSON.stringify(w1.paid) === "[20]" && !w1.button && L2 && !L2.asked && L2.arrived && !L2.timeout, { w0, L1, clicked, clickInfo, w1, L2 });
    }
    {
      const P3 = await acctPage([SAVE, PEND]);
      const v0 = await P3.QJ(`startGame(1); while (g.ui === 'pick') choose(0); g.practice = false; if (g.route) g.route.test = false; g.wkEv = []; WK_PEND = [];
        g.area = 'swarm'; g.roomN = 4; wkAreaWin(false, true, false); endRun(true); return { wait: WK_WAIT.length, wins: META.wins | 0 }`);
      await P3.q.mouse.click(10, 10); await P3.q.waitForTimeout(300);
      const L1 = await P3.qleave();
      let v1 = null, L2 = null;
      if (L1.asked && !L1.timeout && L1.url === url) {
        /* A3-05 (final): as in Z2, the profile key comes back right after a retry has failed, and the store is observed through the next
           retry the page has scheduled */
        const V = `const d = JSON.parse(localStorage.getItem('${SAVE}') || 'null'); return { wait: WK_WAIT.length, saved: d ? d.wins | 0 : null, vrMs: SAVE.vrMs | 0 }`;
        const w = await restoreAndWatch(P3.q, P3.QJ, `window.__off = ['${SAVE}']`, V, (x) => x.saved === 1 && x.wait === 0);
        v1 = w.v; v1.retry = w.out;
        await P3.q.mouse.click(10, 10); L2 = await P3.qleave();
      }
      await P3.c2.close();
      check("V3 Chromium: the account write hangs and both keys are refused after a won run: leaving asks; the profile key alone coming back while idle lets the retry store the win (nothing left waiting), and leaving then does not ask and arrives at the destination" + (v1 && v1.retry ? " (" + JSON.stringify(v1.retry) + ")" : ""),
        v0.wait >= 3 && v0.wins === 1 && L1.asked && !L1.timeout && v1 && v1.retry && v1.retry.failedFirst && v1.retry.saved && !v1.retry.early && v1.retry.firedAfterMs !== null && v1.saved === 1 && v1.wait === 0 && L2 && !L2.asked && L2.arrived && !L2.timeout, { v0, L1, v1, L2 });
    }
  } finally { await b.close(); web.close(); }
  check("no page errors", !errors.length, errors.slice(0, 3));
  const ok = checks.every(Boolean);
  console.log((ok ? "ALL PASS " : "FAILED ") + checks.filter(Boolean).length + "/" + checks.length);
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
