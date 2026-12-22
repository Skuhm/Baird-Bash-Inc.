// Audit 3 A3-06 and A3-08 in real Chromium, on a phone-sized and a desktop-sized window.
//   A3-06: the title's Resume button is not drawn, not hit by a click and not clickable without a valid checkpoint: a fresh save, a
//          corrupt checkpoint, one cleared, a run lost and a run won (each clears or retires it), and one whose result already counted.
//          With a valid checkpoint (a solo map run saved at its opening shop, then the page reloaded) it is drawn, and a real click on it
//          resumes that run.
//   A3-08: the title's how-to follows the route: the map text on a fresh title and after choosing the map, the crossroads text after
//          choosing Classic, each by a real click on the Route button, and the text as drawn (innerText).
// Usage: NODE_PATH=<node_modules with playwright> CHROMIUM_PATH=<chromium> [BUILD=<another index.html>] node tests/audit3-browser.cjs
"use strict";
const fs = require("fs"), path = require("path"), http = require("http");
const { chromium } = require("playwright");
const root = path.join(__dirname, "..");
{ const arg = process.argv.slice(2).find((a) => !a.startsWith("-")); if (arg) process.env.BUILD = path.resolve(arg);
  const f = process.env.BUILD || path.join(root, "index.html");
  console.log("BUILD " + f + " sha256 " + require("crypto").createHash("sha256").update(fs.readFileSync(f)).digest("hex")); }
const { frameTime, clickMs, throttle } = require("./frame-time.cjs");
const RUN = "bbi_run";
const checks = [];
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 1400))); };
(async () => {
  const web = http.createServer((q, a) => {
    if (q.url.split("?")[0] === "/blank") { a.writeHead(200, { "content-type": "text/html" }); return a.end("<p>blank</p>"); }   // same origin, no game: the storage is set here
    const f = q.url === "/" ? (process.env.BUILD || path.join(root, "index.html")) : path.join(root, decodeURIComponent(q.url.split("?")[0]));
    if (!(f.startsWith(root) || f === process.env.BUILD) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { a.writeHead(404); return a.end(); }
    a.writeHead(200, { "content-type": f.endsWith(".js") ? "application/javascript" : "text/html" });
    fs.createReadStream(f).pipe(a);
  });
  await new Promise((r) => web.listen(0, "127.0.0.1", r));
  const url = "http://127.0.0.1:" + web.address().port + "/";
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"] });
  const errors = [];
  try {
    for (const [label, vp] of [["phone 390x844", { width: 390, height: 844 }], ["desktop 1280x800", { width: 1280, height: 800 }]]) {
      const ctx = await b.newContext({ viewport: vp });
      await ctx.route("**/*", (r) => (r.request().url().startsWith(url) ? r.continue() : r.abort()));
      const p = await ctx.newPage();
      if (await throttle(p)) console.log("AID: a slow machine stood in for: SLOW=" + (process.env.SLOW || "") + " FRAME_MS=" + (process.env.FRAME_MS || ""));
      p.on("pageerror", (e) => errors.push(String(e)));
      const open = async () => { await p.goto(url); await p.waitForFunction(() => !!window.__T); await p.waitForTimeout(300); };
      const ev = (c) => p.evaluate((x) => window.__T.ev(x), c);
      const J = async (c) => JSON.parse(await ev("JSON.stringify((() => { " + c + " })())"));
      /* the device's storage changed with no game running (a page of the same site with nothing on it), then the game opened */
      const store = async (fn, arg) => { await p.goto(url + "blank"); await p.evaluate(fn, arg); await open(); };
      /* how the button stands as drawn: computed display, its box, what a click at its place would hit, and whether Playwright can click it */
      const look = async () => {
        const r = await p.evaluate(() => { const b = document.getElementById("resumeRunBtn"); const cs = getComputedStyle(b), bx = b.getBoundingClientRect();
          const hit = bx.width > 0 && bx.height > 0 ? document.elementFromPoint(bx.left + bx.width / 2, bx.top + bx.height / 2) : null;
          return { display: cs.display, w: Math.round(bx.width), h: Math.round(bx.height), hit: hit === b, text: b.innerText }; });
        r.visible = await p.isVisible("#resumeRunBtn");
        /* Round 7: the trial's 1.2 s, or 20 of the page's own drawn frames when those take longer (tests/frame-time.cjs); a button that is
           not there is waited for just as long, so its absence is no easier to pass */
        r.frame = await frameTime(p); r.limit = clickMs(r.frame, 1200); const t0 = Date.now();
        r.clickable = await p.click("#resumeRunBtn", { timeout: r.limit, trial: true }).then(() => true, (e) => { r.why = String(e).split("\n").slice(0, 8).join(" | ").replace(/\u001b\[\d+m/g, "").slice(0, 400); return false; });
        r.took = Date.now() - t0;
        return r;
      };
      const gone = (r) => r.display === "none" && r.w === 0 && r.h === 0 && !r.hit && !r.visible && !r.clickable;
      await store(() => localStorage.clear());
      const fresh = await look();
      /* a valid checkpoint: a solo map run at its opening shop, saved; the page reloaded */
      const made = await J(`startGame(1); while (g.ui === 'pick') choose(0); runAuto(true); return { ck: !!localStorage.getItem('${RUN}'), rid: g.runId, at: g.route && g.route.at }`);
      const ck = await p.evaluate((k) => localStorage.getItem(k), RUN);
      await open();
      const valid = await look();
      console.log("note: " + label + " Resume: frame " + JSON.stringify(valid.frame) + " ms, trial click " + (valid.clickable ? "ready" : "not ready") + " after " + valid.took + " ms of " + valid.limit + (valid.took > 1200 && valid.clickable ? " (the old 1.2 s limit would have failed here)" : ""));
      const clicked = valid.clickable ? await p.click("#resumeRunBtn").then(() => true, () => false) : false;
      await p.waitForTimeout(400);
      const resumed = await J(`return { mode: g.mode, rid: g.runId, route: !!g.route, title: !document.getElementById('title') || document.getElementById('title').classList.contains('hidden') }`);
      /* the same checkpoint made corrupt, cleared, and for a run whose result already counted */
      await store(([k]) => localStorage.setItem(k, "{not json"), [RUN]); const corrupt = await look();
      await store(([k, v]) => localStorage.setItem(k, v), [RUN, ck]);
      await J("runClear(); return 1"); const cleared = await look();
      await store(([k, v]) => localStorage.setItem(k, v), [RUN, ck]);
      const counted = await J(`META.ended.push(${JSON.stringify(made.rid)}); showScreen('title'); runTitle(); return 1`).then(look);
      /* a run lost and a run won: each clears its checkpoint */
      await store(() => localStorage.clear());
      await J(`startGame(1); while (g.ui === 'pick') choose(0); runAuto(true); endRun(false); return 1`); await p.waitForTimeout(300);
      await open(); const lost = await look();
      await J(`startGame(1); while (g.ui === 'pick') choose(0); runAuto(true); g.practice = false; endRun(true); return 1`); await p.waitForTimeout(300);
      await open(); const won = await look();
      check(`A3-06 ${label}: with no valid checkpoint the Resume button is not drawn (display none, no box), a click at its place does not reach it and it cannot be clicked: a fresh save, a corrupt checkpoint, one cleared, one whose run already counted, after a lost run and after a won run`,
        [fresh, corrupt, cleared, counted, lost, won].every(gone), { fresh, corrupt, cleared, counted, lost, won });
      check(`A3-06 ${label}: with a valid checkpoint (a solo map run saved at its opening shop, the page reloaded) the button is drawn with its text and can be clicked, and a real click resumes that run`,
        made.ck && valid.display !== "none" && valid.w > 0 && valid.h > 0 && valid.hit && valid.visible && /Resume your run/.test(valid.text) && clicked && resumed.mode === "play" && resumed.rid === made.rid && resumed.route,
        { made, valid, clicked, resumed });
      /* A3-08: the how-to by route, as drawn, changed by real clicks */
      await store(() => localStorage.clear());
      try {
      /* Testing 1 T1-04 folded the guide into "How to play"; open it with a real click on its heading before reading
         the text as drawn (builds before that have no fold and skip the click) */
      const txt = async (sel) => {
        if (await p.evaluate(() => { const d = document.getElementById("howGuide"); return !!d && !d.open; })) await p.click("#howGuide > summary");
        return p.innerText(sel, { timeout: 3000 });
      };
      const t0 = await txt("#howAreas");
      await p.click("#routeBtn"); const t1 = await txt("#howAreas"), r1 = await txt("#routeBtn");
      await p.click("#routeBtn"); const t2 = await txt("#howAreas"), r2 = await txt("#routeBtn");
      await open(); const t3 = await txt("#howAreas");
      const CL = /Each area has 3 to 5 rooms and a boss/, MAP = (t) => !CL.test(t) && /Utility Closets/.test(t) && /Assignments/.test(t);
      check(`A3-08 ${label}: the title's how-to on a fresh title is the map text; a click on Route (to Classic) shows the crossroads text, a second click (to the map) the map text again, and a reload keeps the map text`,
        MAP(t0) && /Classic/.test(r1) && CL.test(t1) && /Map/.test(r2) && MAP(t2) && MAP(t3), { t0, r1, t1, r2, t2, t3 });
      } catch (e) { check(`A3-08 ${label} (could not run on this build: ${String(e).slice(0, 160)})`, false); }
      await ctx.close();
    }
  } finally { await b.close(); web.close(); }
  check("no page errors", !errors.length, errors.slice(0, 3));
  const ok = checks.every(Boolean);
  console.log((ok ? "ALL PASS " : "FAILED ") + checks.filter(Boolean).length + "/" + checks.length);
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
