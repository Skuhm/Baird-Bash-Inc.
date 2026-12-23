// Testing 1 Round 6, T1-01: a crowded dial hub under a held drag (BBI-Testing-1-Round-5-Retest.md, "OPEN · Crowded dial hub throws on a
// held drag"; reproduction in tests/evidence/round5-independent/dial.txt).
// Cause: Round 3 (24afa36) defined `dialStick` (dial chips on screen and the stick shown) in signLayout for the edge pointers' last
// fallback; Round 4 (85da3a9) removed the definition and kept the use, so when a pointer found no free place in the band or the
// lower band, the frame threw `ReferenceError: dialStick is not defined` before its pointers were placed.
// Real Chromium with WebGL (SwiftShader), real touch contacts (Chrome DevTools touch events into the game's touch handler), the game
// advanced by explicit steps only, each step drawn (render()). Every step is read by tests/rt/sign-audit.cjs (independent of the
// game's layout code): every gate the hub offers must be shown by exactly one of its sign or its own pointer, the pointer with the
// gate's whole name and an arrow toward that gate; nothing may leave the screen or be cut off. Overlaps are recorded and counted.
// Any exception from a step and any page error fails its check, even when every later reading is clean.
//
// Scenarios:
//   exact   the retest's route and contacts: 568x320, Noto Sans Bold from the machine (a fontconfig file the test writes, pointing
//           system-ui at Noto Sans Bold from @fontsource/noto-sans), Easy, the first Inspiration, SEEN and bb_seen cleared,
//           CampaignMap.forGame({ runId: 'test-contact-15', wins: 0, secrets: secPlan }), newRun(1, null, route), first pick taken
//           until none remains, 245 steps, render, the hint's fade awaited. Contacts from (73,168), (74,159), (60,186): press 6 steps,
//           drag +18,-10 for 9, drag +150,-70 for 40, back to the origin for 10, release for 5; between contacts the hero is put back
//           at (0, 5.2) with no velocity and the camera reset (setup aids, as the retest). The condition must be reached before the
//           run counts: the gates are Utility Closet, Mothlight Hollow and Trap Vault, and at the third contact's far drag the
//           pointers' ordinary searches (the band, then down to the thumbs' quarter) are exhausted, so the hub's top space is used
//           (a pointer's centre above the band's top, SIGN_SAFE.t). On 474f7d7 and 85da3a9 that step throws.
//   hubs    generated dial hubs (the first MAXHUBS, default 10, of runIds test-contact-0 to -(HUBS-1), default 30, that open on a dial
//           crossroads), each with the same three contacts at 568x320, 844x390 and 320x568 (HUBSIZES; portrait origins moved into the
//           stick's zone)
//   names   the exact hub with every gate renamed to one name (three gates, one name: the audit matches each to its own pointer by
//           position) and with long names (each pointer wraps its whole name onto two lines), the same contacts
// Run: NODE_PATH=... CHROMIUM_PATH=... [BUILD=<index.html>] [ONLY=exact,hubs,names] [HUBS=30] [MAXHUBS=10] [HUBSIZES=568x320,...] node tests/rt/t1-dial-hub.cjs <outdir>
"use strict";
const fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const { AUDIT, faults } = require("./sign-audit.cjs");
const root = path.resolve(__dirname, "../..");
const OUT = process.argv[2] || "/tmp/rt-t1-dial-hub";
const ONLY = process.env.ONLY ? process.env.ONLY.split(",") : null;
const want = (k) => !ONLY || ONLY.includes(k);
fs.mkdirSync(OUT, { recursive: true });
const html = fs.readFileSync(process.env.BUILD || path.join(root, "index.html"));
const checks = [], log = (...a) => console.log(...a);
const check = (id, name, ok, info) => { checks.push({ id, name, ok: !!ok, info }); log((ok ? "ok   " : "FAIL ") + "[" + id + "] " + name + (ok ? "" : " " + JSON.stringify(info).slice(0, 1500))); return !!ok; };
const record = { started: new Date().toISOString(), build: process.env.BUILD || "index.html", runs: [] };

/* Noto Sans Bold from the machine: a fontconfig file of the test's own */
/* Round 8: STANDIN=dejavu|liberation draws in that machine font on a computer without the Noto Sans package, says so, and is not the Noto
   case: "exact" still asks for Noto Sans Bold and fails there */
const STANDIN = { dejavu: "DejaVu Sans", liberation: "Liberation Sans" }[process.env.STANDIN] || "";
if (STANDIN) console.log("STAND-IN: drawn in " + STANDIN + ", Noto Sans not run");
function notoConf() {
  const dir = path.join(OUT, "fc-noto"), fdir = path.join(dir, "fonts"), src = STANDIN ? null : path.join(path.dirname(require.resolve("@fontsource/noto-sans/package.json")), "files");
  fs.mkdirSync(fdir, { recursive: true });
  if (src) for (const w of [400, 500, 700]) fs.copyFileSync(path.join(src, "noto-sans-latin-" + w + "-normal.woff"), path.join(fdir, "noto-sans-latin-" + w + "-normal.woff"));
  const alias = (fam, mode) => '<match target="pattern"><test qual="any" name="family"><string>' + fam + '</string></test><edit name="family" mode="' + mode + '" binding="strong"><string>' + (STANDIN || "Noto Sans") + '</string></edit></match>';
  fs.writeFileSync(path.join(dir, "fonts.conf"), '<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig><include ignore_missing="yes">/etc/fonts/fonts.conf</include><dir>' + fdir + "</dir><cachedir>" + path.join(dir, "cache") + "</cachedir>" + alias("system-ui", "assign") + alias("sans-serif", "prepend") + "</fontconfig>");
  return path.join(dir, "fonts.conf");
}

async function boot(browser, w, h) {
  const touch = w < 1000;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: touch, hasTouch: touch });
  const page = await ctx.newPage();
  const errors = []; page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/*", (r) => {
    const u = r.request().url();
    if (u === "http://localhost/") return r.fulfill({ body: html, contentType: "text/html" });
    if (u.includes("three.min.js")) return r.fulfill({ path: path.join(root, "lib/three.min.js") });
    return r.abort();
  });
  await page.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => (f.name === "frame" ? 0 : raf(f)); });
  await page.goto("http://localhost/");
  await page.evaluate(() => document.fonts.ready);
  const ev = (c) => page.evaluate((x) => window.__T.ev(x), c);
  const cdp = await ctx.newCDPSession(page);
  const touchEv = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  const fonts = async (sel) => { await cdp.send("DOM.enable"); await cdp.send("CSS.enable"); const d = await cdp.send("DOM.getDocument"); const n = await cdp.send("DOM.querySelector", { nodeId: d.root.nodeId, selector: sel }); if (!n.nodeId) return []; return (await cdp.send("CSS.getPlatformFontsForNode", { nodeId: n.nodeId })).fonts.map((f) => f.postScriptName); };
  await page.click('[data-lv="1"]');
  await page.locator("#cards > *").first().click();
  return { ctx, page, errors, ev, touch: touchEv, fonts, close: () => ctx.close() };
}
/* the retest's setup for route k: returns whether the opening crossroads hosts the dials */
const setup = (B, k) => B.ev("(() => { SEEN.clear(); localStorage.removeItem('bb_seen'); const m = CampaignMap.forGame({ runId: 'test-contact-" + k + "', wins: 0, secrets: m => secPlan(m) }); newRun(1, null, m); while (g.ui === 'pick') choose(0); for (let i = 0; i < 245; i++) window.__T.step(); render(); return !!secPuzzleHere('dials'); })()");
/* one step drawn; the exception, if any, with where things were */
const STEP = `(() => { try { window.__T.step(); render(); return ''; } catch (e) { return JSON.stringify({ message: String(e && e.message || e), stack: String(e && e.stack || '').split('\\n').slice(0, 3).join(' | '), x: g.p.x, z: g.p.z }); } })()`;
/* the band the pointers use, and every pointer's centre */
const BAND = `JSON.stringify((() => { const S = SIGN_SAFE || {}; return { t: S.t, cb: S.cb, thumb: S.thumb, cues: (g.signs || []).filter(s => s.gate && s.cue && s.cue.style.display !== 'none').map(s => { const q = s.cue.getBoundingClientRect(); return { name: (s.el.querySelector('b') || s.el).textContent, cy: (q.top + q.bottom) / 2, w: Math.round(q.width), crowd: !!s.crowd }; }) }; })())`;

/* the three contacts; every step read. Returns the tally */
async function contacts(B, origins, tag, o = {}) {
  const T = { steps: 0, readings: 0, exceptions: [], gateBad: [], other: [], overlaps: 0, crowd: 0, topSpace: [], at: null };
  for (const [ci, [x, y]] of origins.entries()) {
    const stages = [[6, "touchStart", x, y, "press"], [9, "touchMove", x + 18, y - 10, "near drag"], [40, "touchMove", x + o.far[0], y + o.far[1], "far drag"], [10, "touchMove", x, y, "back"], [5, "touchEnd", 0, 0, "release"]];
    for (const [n, type, a, b, sname] of stages) {
      await B.touch(type, a, b);
      for (let i = 0; i < n; i++) {
        T.steps++;
        const err = await B.ev(STEP);
        if (err) { T.exceptions.push({ contact: ci + 1, stage: sname, step: i + 1, at: [a, b], ...JSON.parse(err) }); if (o.shotErr) await B.page.screenshot({ path: path.join(OUT, o.shotErr + "-error.png") }); continue; }
        const r = JSON.parse(await B.ev("JSON.stringify(" + AUDIT + ")"));
        T.readings++;
        const bad = r.gates.filter((q) => !q.ok);
        if (bad.length || !r.gates.length) T.gateBad.push(ci + 1 + " " + sname + " " + (i + 1) + ": " + (bad.map((q) => q.name + " (" + q.why + ")").join("; ") || "no gate offered"));
        const f = faults(r, { noGates: true }).filter((s) => !/^overlap|^covers|^HUD over HUD/.test(s));
        if (f.length) T.other.push(ci + 1 + " " + sname + " " + (i + 1) + ": " + f.join(" | "));
        if (r.ov.length || r.hero.length || r.hud.length || (r.hudOv && r.hudOv.length)) T.overlaps++;
        const band = JSON.parse(await B.ev(BAND));
        if (band.cues.some((q) => q.crowd)) T.crowd++;
        const top = band.cues.filter((q) => q.cy < band.t - 0.5);
        if (top.length) T.topSpace.push({ contact: ci + 1, stage: sname, step: i + 1, names: top.map((q) => q.name), bandTop: band.t });
        if (o.mark && o.mark(ci + 1, sname, i + 1)) T.at = { band, hero: JSON.parse(await B.ev("JSON.stringify([g.p.x, g.p.z])")), gates: r.gates, items: r.items, ov: r.ov, hud: r.hud, shot: o.markShot ? await B.page.screenshot({ path: path.join(OUT, o.markShot + ".png") }) && o.markShot + ".png" : null };
      }
    }
    await B.ev("g.p.x = 0; g.p.z = 5.2; g.p.vx = g.p.vz = 0; g.camInit = false; render(); 1");
  }
  return T;
}
const ORIGINS = { land: [[73, 168], [74, 159], [60, 186]], port: (h) => [[73, h - 190], [74, h - 199], [60, h - 172]] };

(async () => {
  const exe = process.env.CHROMIUM_PATH || process.env.CHROME_PATH, ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"];
  const env = Object.assign({}, process.env, { FONTCONFIG_FILE: notoConf() });
  const browser = await chromium.launch({ executablePath: exe, args: ARGS, env });
  try {
    /* ============ exact ============ */
    if (want("exact")) {
      const B = await boot(browser, 568, 320);
      const dials = await setup(B, 15);
      await B.page.waitForTimeout(450);
      const hub = JSON.parse(await B.ev("JSON.stringify({ id: g.route && g.route.cm && g.route.cm.run && g.route.cm.run.id, me: [g.p.x, g.p.z], hint: document.getElementById('hint').textContent, gates: g.signs.filter(s => s.gate).map(s => (s.el.querySelector('b') || s.el).textContent) })"));
      const fonts = await B.fonts("#hint");
      const T = await contacts(B, ORIGINS.land, "exact", { far: [150, -70], shotErr: "exact", mark: (c, s, i) => c === 3 && s === "far drag" && i === 31, markShot: "exact-third-far-31" });
      const reached = dials && JSON.stringify(hub.gates) === JSON.stringify(["UTILITY CLOSET", "MOTHLIGHT HOLLOW", "TRAP VAULT"]);
      const topAt31 = T.topSpace.find((q) => q.contact === 3 && q.stage === "far drag" && q.step === 31);
      const exhausted = !!topAt31 || T.exceptions.some((e) => e.contact === 3 && e.stage === "far drag" && e.step === 31);
      record.runs.push({ scenario: "exact", size: "568x320", fonts, hub, tally: T });
      check("T1-01", "exact: the retest's hub (test-contact-15, dials, gates " + hub.gates.join(", ") + "), hint drawn in " + fonts.join(", "), reached && fonts.some((f) => /^NotoSans-Bold/.test(f)), { dials, hub, fonts });
      check("T1-01", "exact: the condition is reached: at the third contact's far drag (210,116), step 31, the ordinary pointer searches are exhausted and the hub's top space is used" +
        (topAt31 ? " (" + topAt31.names.join(", ") + " above the band's top " + topAt31.bandTop + ")" : ""), exhausted, { topSpace: T.topSpace.slice(0, 6), exceptions: T.exceptions });
      check("T1-01", "exact: no exception in any of " + T.steps + " drawn steps and no page error", T.exceptions.length === 0 && B.errors.length === 0, { exceptions: T.exceptions, errors: B.errors });
      check("T1-01", "exact: every gate shown by its own sign or pointer, whole name, arrow toward it, on screen, at every reading (" + T.readings + " readings; " + T.overlaps + " with an overlap, " + T.crowd + " with a pointer that found no free place)",
        T.readings === T.steps && T.gateBad.length === 0 && T.other.length === 0, { gateBad: T.gateBad.slice(0, 6), other: T.other.slice(0, 6) });
      await B.close();
    }
    /* ============ hubs ============ */
    if (want("hubs")) {
      const N = +(process.env.HUBS || 30), MAXH = +(process.env.MAXHUBS || 10);
      const SIZES = (process.env.HUBSIZES || "568x320,844x390,320x568").split(",").map((z) => z.split("x").map(Number));
      for (const [w, h] of SIZES) {
        const B = await boot(browser, w, h);
        const tally = { hubs: 0, ids: [], steps: 0, readings: 0, exceptions: [], gateBad: [], other: [], overlaps: 0, crowd: 0, topSpace: 0 };
        for (let k = 0; k < N && tally.hubs < MAXH; k++) {
          if (!(await setup(B, k))) continue;
          await B.page.waitForTimeout(350);
          tally.hubs++; tally.ids.push(k);
          const T = await contacts(B, w > h ? ORIGINS.land : ORIGINS.port(h), "hub " + k, { far: w > h ? [150, -70] : [150, -90] });
          log("     hub " + w + "x" + h + " test-contact-" + k + ": " + T.steps + " steps, " + T.exceptions.length + " exceptions, " + T.gateBad.length + " gate faults, " + T.overlaps + " with an overlap, top space " + T.topSpace.length);
          tally.steps += T.steps; tally.readings += T.readings; tally.overlaps += T.overlaps; tally.crowd += T.crowd; tally.topSpace += T.topSpace.length;
          for (const e of T.exceptions) tally.exceptions.push(k + ": " + JSON.stringify(e));
          for (const e of T.gateBad) tally.gateBad.push(k + ": " + e);
          for (const e of T.other) tally.other.push(k + ": " + e);
        }
        record.runs.push({ scenario: "hubs", size: w + "x" + h, tally });
        check("T1-01", "hubs " + w + "x" + h + ": " + tally.hubs + " generated dial hubs (of runIds 0-" + (N - 1) + "), three held contacts each, no exception in " + tally.steps + " drawn steps and no page error (top space used in " + tally.topSpace + " readings)",
          tally.hubs >= 5 && tally.exceptions.length === 0 && B.errors.length === 0, { hubs: tally.hubs, exceptions: tally.exceptions.slice(0, 4), errors: B.errors.slice(0, 4) });
        check("T1-01", "hubs " + w + "x" + h + ": every gate shown by its own sign or pointer, whole name, arrow toward it, on screen, at every reading (" + tally.readings + " readings; " + tally.overlaps + " with an overlap, " + tally.crowd + " with a pointer that found no free place)",
          tally.readings === tally.steps && tally.readings > 0 && tally.gateBad.length === 0 && tally.other.length === 0, { gateBad: tally.gateBad.slice(0, 6), other: tally.other.slice(0, 6) });
        await B.close();
      }
    }
    /* ============ names ============ */
    if (want("names")) {
      for (const [label, names] of [["one name for all three gates", ["TRAP VAULT", "TRAP VAULT", "TRAP VAULT"]], ["long names", ["UTILITY CLOSET OF THE SHADY MERCHANT", "MOTHLIGHT HOLLOW EXTERMINATION WING", "TRAP VAULT AND RELIC STOREROOM"]]]) {
        for (const [w, h] of [[568, 320], [320, 568]]) {
          const B = await boot(browser, w, h);
          const dials = await setup(B, 15);
          /* aid: rename the hub's gates on their signs (the pointers copy the sign's name) */
          await B.ev("(() => { const n = " + JSON.stringify(names) + "; g.signs.filter(s => s.gate).forEach((s, i) => { const b = s.el.querySelector('b'); if (b) b.textContent = n[i % n.length]; }); render(); return 1; })()");
          await B.page.waitForTimeout(450);
          const T = await contacts(B, w > h ? ORIGINS.land : ORIGINS.port(h), label, { far: w > h ? [150, -70] : [150, -90] });
          const shown = JSON.parse(await B.ev("JSON.stringify(g.signs.filter(s => s.gate).map(s => (s.el.querySelector('b') || s.el).textContent))"));
          record.runs.push({ scenario: "names", label, size: w + "x" + h, names: shown, tally: T });
          check("T1-01", "names " + w + "x" + h + ", " + label + " (" + shown.join(" / ") + "): no exception in " + T.steps + " drawn steps and no page error; every gate shown by its own sign or pointer with its whole name and arrow at every reading (" + T.readings + " readings; " + T.overlaps + " with an overlap, " + T.crowd + " crowded)",
            dials && JSON.stringify(shown) === JSON.stringify(names) && T.exceptions.length === 0 && B.errors.length === 0 && T.readings === T.steps && T.gateBad.length === 0 && T.other.length === 0,
            { dials, shown, exceptions: T.exceptions, errors: B.errors, gateBad: T.gateBad.slice(0, 6), other: T.other.slice(0, 6) });
          await B.close();
        }
      }
    }
  } catch (e) { check("run", "could not finish: " + String((e && e.stack) || e).slice(0, 600), false, null); }
  await browser.close();
  record.ended = new Date().toISOString(); record.checks = checks;
  fs.writeFileSync(path.join(OUT, "t1-dial-hub.json"), JSON.stringify(record, null, 1));
  const bad = checks.filter((c) => !c.ok).length;
  log("done: " + (checks.length - bad) + " passed, " + bad + " failed");
  process.exit(bad ? 1 : 0);
})();
