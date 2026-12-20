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
// Usage: NODE_PATH=<node_modules with playwright> CHROMIUM_PATH=<chromium> [BUILD=<another index.html>] [DEST=blank|slow] node tests/save-guard-browser.cjs
"use strict";
const fs = require("fs"), path = require("path"), http = require("http");
const { chromium } = require("playwright");
const root = path.join(__dirname, "..");
/* review V5: the build is the first path argument, else BUILD, else the repository's index.html; printed with its SHA-256 */
{ const arg = process.argv.slice(2).find((a) => !a.startsWith("-")); if (arg) process.env.BUILD = path.resolve(arg);
  const f = process.env.BUILD || path.join(root, "index.html");
  console.log("BUILD " + f + " sha256 " + require("crypto").createHash("sha256").update(fs.readFileSync(f)).digest("hex")); }
const SAVE = "charmcrawl.save.v1", PEND = "bbi_wk_pend";
const DEST = process.env.DEST === "slow" ? "slow" : "blank", SLOW_MS = 9000, LEAVE_MS = 25000;
console.log("DEST " + DEST + (DEST === "slow" ? " (the destination answers after " + SLOW_MS + " ms)" : " (about:blank)"));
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
      const still = await page.waitForFunction(() => !!window.__T && location.href.indexOf("http") === 0, null, { timeout: 5000 }).then(() => true, () => false);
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
      Storage.prototype.setItem = function (k, v) { if (this === window.localStorage && !window.__refuseOff && !sessionStorage.getItem("__lift") && (k === S || k === P)) throw new DOMException("refused", "QuotaExceededError"); return set0.apply(this, arguments); };
    }, [SAVE, PEND]);
    await ctx.route("**/*", (r) => (r.request().url().startsWith(url) ? r.continue() : r.abort()));
    const p = await ctx.newPage();
    p.on("pageerror", (e) => errors.push(String(e)));
    const dialogs = [];
    p.on("dialog", async (d) => { dialogs.push(d.type()); await d.dismiss(); });   // dismissing a beforeunload question means: stay
    await p.goto(url);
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
    let r2 = { error: "the page had already left" }, L2 = null;
    if (stayed) {
      await p.evaluate(() => { window.__refuseOff = true; sessionStorage.setItem("__lift", "1"); }).catch(() => {});
      await p.waitForTimeout(3600);
      r2 = await safeJ(`return { vol: !!SAVE.vol, live: g.wkEv.filter(e => e.wf && !WK_DONE.has(e.k)).length, saved: !!localStorage.getItem('${SAVE}'), gain: (META.shards | 0) - window.__s0, wins: META.wins | 0 }`);
      await p.mouse.click(10, 10);
      L2 = await leave();
    }
    check("Z2 Chromium: storage restored while idle: the page saved the credits by itself, and leaving then shows no question and arrives at the destination",
      !r2.error && !r2.vol && r2.live === 0 && r2.saved && r2.gain > 0 && r2.wins === 1 && L2 && !L2.asked && L2.arrived && !L2.timeout, { r2, L2, dialogs });
    /* a fresh page on the same storage, twice: the win, the boss payout and its defeat record once */
    /* A3-05: a page whose navigation never resolved is not used again: the reloads open a fresh page in the same browser profile */
    let rp = p;
    if (!L2 || L2.timeout || L1.timeout) { await p.close().catch(() => {}); rp = await ctx.newPage(); rp.on("pageerror", (e) => errors.push(String(e))); rp.on("dialog", async (d) => { dialogs.push(d.type()); await d.dismiss(); }); }
    const read = async () => { await rp.goto(url); await rp.waitForFunction(() => !!window.__T); await rp.waitForTimeout(400);
      return JSON.parse(await rp.evaluate((c) => window.__T.ev(c), "JSON.stringify((() => { return { wins: META.wins | 0, shards: META.shards | 0, beat: META.risk.beat.indexOf('main:swarm') >= 0, list: localStorage.getItem('" + PEND + "') } })())")); };
    const r3 = await read(), r4 = await read();
    check("Z2 Chromium: after two reloads the win, the boss payout and its defeat record are stored once, nothing waiting",
      !r2.error && r3.wins === 1 && r3.beat && r3.shards === r0.s0 + r2.gain && r4.wins === 1 && r4.shards === r3.shards && !r3.list && !r4.list, { r0: { s0: r0.s0 }, r2, r3, r4 });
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
      await c2.route("**/*", (r) => (r.request().url().startsWith(url) ? r.continue() : r.abort()));
      const q = await c2.newPage(); const dl = [];
      q.on("pageerror", (e) => errors.push(String(e)));
      q.on("dialog", async (d) => { dl.push(d.type()); await d.dismiss(); });
      await q.goto(url); await q.waitForFunction(() => !!window.__T); await q.waitForTimeout(500);
      const QJ = async (code) => { try { return JSON.parse(await q.evaluate((c) => window.__T.ev(c), "JSON.stringify((() => { " + code + " })())")); } catch (e) { return { error: String(e).slice(0, 160) }; } };
      const qleave = () => leaveOf(q, dl);
      return { c2, q, QJ, qleave };
    };
    {
      const P2 = await acctPage([SAVE]);
      const w0 = await P2.QJ(`META.shards = 100; META.total = 100; const ok = buyWork('purse'); return { ok, saved: buyWork.saved === undefined ? ok : buyWork.saved, msg: WK_UI.msg, shards: META.shards }`);
      await P2.q.click("#workBtn").catch(() => {});   // the Workshop, opened as a player opens it
      await P2.q.waitForTimeout(300);
      const L1 = await P2.qleave();
      let w1 = null, L2 = null, clicked = false;
      if (L1.asked && !L1.timeout && L1.url === url) {
        await P2.q.evaluate((S) => { window.__off = [S]; }, SAVE);
        /* A3-05: the visible Save now button, clicked by the browser (it must be there and visible); no direct save in its place */
        clicked = await P2.q.click("#wkSaveNow", { timeout: 4000 }).then(() => true, () => false);
        await P2.q.waitForTimeout(200);
        w1 = await P2.QJ(`return { unheld: typeof saveUnheld === 'function' ? saveUnheld() : null, saved: (JSON.parse(localStorage.getItem('${SAVE}') || 'null') || {}).shards, button: !!document.getElementById('wkSaveNow') }`);
        L2 = await P2.qleave();
      }
      await P2.c2.close();
      check("V2 Chromium: a Workshop purchase the account has not answered (its writes hang) and this device refused: not called saved, and leaving asks; the visible Save now button, clicked once this device's copy comes back, holds it (80 shards stored, the button gone), and leaving then does not ask and arrives at the destination",
        w0.ok && !w0.saved && /not stored yet/.test(w0.msg || "") && L1.asked && !L1.timeout && clicked && w1 && w1.unheld === false && w1.saved === 80 && !w1.button && L2 && !L2.asked && L2.arrived, { w0, L1, clicked, w1, L2 });
    }
    {
      const P3 = await acctPage([SAVE, PEND]);
      const v0 = await P3.QJ(`startGame(1); while (g.ui === 'pick') choose(0); g.practice = false; if (g.route) g.route.test = false; g.wkEv = []; WK_PEND = [];
        g.area = 'swarm'; g.roomN = 4; wkAreaWin(false, true, false); endRun(true); return { wait: WK_WAIT.length, wins: META.wins | 0 }`);
      await P3.q.mouse.click(10, 10); await P3.q.waitForTimeout(300);
      const L1 = await P3.qleave();
      let v1 = null, L2 = null;
      if (L1.asked && !L1.timeout && L1.url === url) {
        await P3.q.evaluate((S) => { window.__off = [S]; }, SAVE);
        await P3.q.waitForTimeout(9500);   // the retry after 3 s may already have failed while the key was refused; the next comes 6 s later
        v1 = await P3.QJ(`const d = JSON.parse(localStorage.getItem('${SAVE}') || 'null'); return { wait: WK_WAIT.length, saved: d ? d.wins | 0 : null }`);
        await P3.q.mouse.click(10, 10); L2 = await P3.qleave();
      }
      await P3.c2.close();
      check("V3 Chromium: the account write hangs and both keys are refused after a won run: leaving asks; the profile key alone coming back while idle lets the retry store the win (nothing left waiting), and leaving then does not ask and arrives at the destination",
        v0.wait >= 3 && v0.wins === 1 && L1.asked && !L1.timeout && v1 && v1.saved === 1 && v1.wait === 0 && L2 && !L2.asked && L2.arrived && !L2.timeout, { v0, L1, v1, L2 });
    }
  } finally { await b.close(); web.close(); }
  check("no page errors", !errors.length, errors.slice(0, 3));
  const ok = checks.every(Boolean);
  console.log((ok ? "ALL PASS " : "FAILED ") + checks.filter(Boolean).length + "/" + checks.length);
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
