// Testing 1 Round 5, T1-01: the hint and a held stick where the hint's own column has no clear height
// (BBI-Testing-1-Round-4-Retest.md, "OPEN · Barrage Halls first hint at 568x320").
// Real Chromium with WebGL (SwiftShader), real touch contacts (Chrome DevTools touch events into the game's own touch handler), the
// game advanced by explicit steps only (as tests/rt/t1-stick.cjs), every reading measured from the drawn page by
// tests/rt/sign-audit.cjs plus the hint's own words (text ranges), independent of the game's layout code.
//
// Fonts. The page's web font (Rubik, from Google Fonts) is served by this test, so the hint's metrics are chosen, not left to the
// machine: "system" serves nothing (the page falls back to system-ui, as in every other browser test here), "noto" serves Noto Sans
// Bold as the page's font (the face the Round 4 retest's Chromium drew the hint in: CSS.getPlatformFontsForNode NotoSans-Bold), "rubik"
// serves the real Rubik ExtraBold (what a phone online draws), and the "noto+" variants scale Noto Sans (size-adjust 115 % and
// 130 %) or give it taller lines (line-gap-override 45 %), as a larger system font or another typeface would. Fonts come from
// @fontsource/noto-sans and @fontsource/rubik on NODE_PATH.
//
// Scenarios:
//   exact   the retest's sequence: a fresh Classic profile, Easy, the first Inspiration, Barrage Halls room 0 (enterArea('bullet', 0),
//           a Wager declined if offered, the hero given health the room cannot take), the first hint kept, the arrival banner gone.
//           Press (86,186), hold, drag to (236,146), back to (86,216) without lifting, release; then press (86,170) as the positive
//           control. The run must first establish the four-line condition (four lines in Noto Sans Bold, 78 px with the 3 px margin,
//           fewer px than that clear below and above the centred stick): without it the check fails, it is never counted as passed.
//   fonts   the same contact with every font variant, and with the game's two longest hints in place of the room's own (aid)
//   grid    constrained layouts: seven phone sizes (four landscape, three portrait), Noto Sans and Noto Sans at 130 %, a press at each
//           point of a grid over the stick's zone, held, dragged, released
//   walk    all six sizes (320x568, 375x667, 390x844, 568x320 and 844x390 touch, 1280x800 desktop), a fresh profile's dial crossroads:
//           one contact on the hint that never lifts walks a fixed route (up the middle, right to the wall, up along it, left along the
//           far side) and back, every game step read; the pad count must go 3, 2, 1, 0 and back 1, 2, 3. The game's clock drives the
//           walk, so a loaded machine cannot cut it short (tests/rt/t1-hint-stick.cjs steers by wall-clock time and, on a loaded
//           machine, may never walk the pads out of view: its pad counts are recorded, not required)
//   dials   a dial crossroads at 568x320 with Noto Sans Bold and the game's longest hint shown (aid): the dial chips' sizes and
//           places with the hint moved are the same as with the hint hidden under the same held contact
//   flat    (Round 6, BBI-Testing-1-Round-5-Retest.md "OPEN · Painted hint missing from the layout calculation") the retest's contact
//           where the browser reports the hint's lines with their widths but no height while the words are painted. Three ways:
//           machine Roboto (fontconfig pointed at Roboto Bold, as the retest machine's default: the same four line widths 152.39,
//           139.75, 124.77 and 98.45 px) with real line boxes; the same with a test aid that makes every text range report its width
//           at its baseline with no height (exactly the retest's rectangles: y 162, 177, 192, 207, height 0); and Roboto Bold served
//           with ascent-override, descent-override 0 % and line-gap-override 115 %, so this Chromium itself measures zero-height
//           lines from the face's own metrics (no aid). Also the longest hint at 130 % with the aid, and the game's longest hint in
//           each machine font (DejaVu Sans Bold, Liberation Sans Bold, Roboto Bold, with and without the aid) at 480x320, 568x320,
//           720x400 and 360x740. Before counting, each run must establish its condition: the hint is shown; its words are painted
//           (found in the screen's pixels: tests/rt/paint.cjs compares the frame with the hint shown and hidden); in the flat runs
//           every line is reported with no height; and at the first press the hint's own box lies under the centred stick. Without
//           these the check fails and is never counted as passed. The painted words are then checked at the press, far drag, return,
//           release and higher press: never under the stick's base or knob, and inside the box the readings use
//   controls  (Round 7) the Noto 130 % flat case with its font blocked (Roboto Bold drawn instead, the Round 6 retest's false pass),
//           unavailable, replaced or served without the 130 %, with no painted words, no touch and no flat lines: each must be refused.
//           Every other scenario names its face and passes the same gate before it counts (tests/rt/font-gate.cjs)
//   motion  (Round 8) one pixel changing by itself in each picture of the painted measurement in turn, for one series and for all of them, a
//           real glyph painted away from the rest, no words, and a background that will not hold still (tests/rt/paint.cjs)
// Each held reading fails when: the hint is not shown, or its words, size, weight, colour, opacity or shadow differ from before the
// contact; its words leave the screen or touch the stick's base or knob, any other thumb control, the HUD, the network or vote line,
// a sign, a chip or (when moved) the hero; or the sign audit finds any other fault. Each release must put the hint back in its own
// place and width (no transform, no width, the same box as before the contact).
// Every scenario fails on any page error (pageerror) in its pages, even when every reading is clean.
// Machine fonts: the test writes its own fontconfig files under <outdir> (Roboto from @fontsource/roboto; DejaVu Sans and Liberation
// Sans from the machine, /usr/share/fonts) and launches a separate browser for each, with FONTCONFIG_FILE set for that browser only.
// A machine font this computer lacks fails its check (unavailable coverage is never counted as passed).
// Run: NODE_PATH=... CHROMIUM_PATH=... [BUILD=<index.html>] [STANDIN=dejavu] [ONLY=exact,fonts,grid,walk,dials,flat,controls,motion] [WALK=568x320,...] [GRID=568x320,...] [FLATSZ=main,480x320,...] node tests/rt/t1-hint-fit.cjs <outdir>
"use strict";
const fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const { AUDIT, faults } = require("./sign-audit.cjs");
const { painted, sayPaint, factsOf, savePaint, decodePng, readSeries, ORDER } = require("./paint.cjs");
const { fontFacts, reasons, faceLine } = require("./font-gate.cjs");
const { execFileSync } = require("child_process");
const root = path.resolve(__dirname, "../..");
const OUT = process.argv[2] || "/tmp/rt-t1-hint-fit";
const ONLY = process.env.ONLY ? process.env.ONLY.split(",") : null;
const want = (k) => !ONLY || ONLY.includes(k);
/* Round 8: STANDIN=dejavu|liberation runs grid, walk and dials in that machine font on a computer without the Noto Sans package. It is
   named in every check and is not the Noto case: without STANDIN those cases fail on such a computer (never counted as passed) */
const STANDIN = process.env.STANDIN || "", NAMED = STANDIN ? "[" + STANDIN + " stand-in, Noto Sans not run] " : "", noto = (font) => (STANDIN ? { fc: STANDIN } : { font });
fs.mkdirSync(OUT, { recursive: true });
const html = fs.readFileSync(process.env.BUILD || path.join(root, "index.html"));
/* a font package this computer lacks stops only the cases that need it, as a failure (boot, fcConf), never the machine-font cases */
const fontDir = (pkg) => { try { return path.join(path.dirname(require.resolve(pkg + "/package.json")), "files"); } catch (e) { return path.join("/not-installed", pkg); } };
const FONTS = { noto: (w) => path.join(fontDir("@fontsource/noto-sans"), "noto-sans-latin-" + w + "-normal.woff2"), rubik: (w) => path.join(fontDir("@fontsource/rubik"), "rubik-latin-" + w + "-normal.woff2"),
  roboto: (w, ext = "woff2") => path.join(fontDir("@fontsource/roboto"), "roboto-latin-" + w + "-normal." + ext) };
/* a variant: the face files for the page's 500, 800 and 900 weights, and any @font-face descriptors */
const VARIANTS = {
  system: null,
  noto: { file: { 500: FONTS.noto(500), 800: FONTS.noto(700), 900: FONTS.noto(700) }, desc: "" },
  "noto-800": { file: { 500: FONTS.noto(500), 800: FONTS.noto(800), 900: FONTS.noto(900) }, desc: "" },
  rubik: { file: { 500: FONTS.rubik(500), 800: FONTS.rubik(800), 900: FONTS.rubik(900) }, desc: "" },
  "noto+115": { file: { 500: FONTS.noto(500), 800: FONTS.noto(700), 900: FONTS.noto(700) }, desc: "size-adjust:115%;" },
  "noto+130": { file: { 500: FONTS.noto(500), 800: FONTS.noto(700), 900: FONTS.noto(700) }, desc: "size-adjust:130%;" },
  "noto+tall": { file: { 500: FONTS.noto(500), 800: FONTS.noto(700), 900: FONTS.noto(700) }, desc: "line-gap-override:45%;" },
};
/* Round 6: Roboto Bold whose ascent and descent are zero (its lines stay about 15 px apart): Chromium then measures every line of the
   hint with no height while painting the words, from the face's own metrics. Not in the fonts list (the flat scenario runs it) */
const ZERO = { "roboto-zero": { file: { 500: FONTS.roboto(500), 800: FONTS.roboto(700), 900: FONTS.roboto(700) }, desc: "ascent-override:0%;descent-override:0%;line-gap-override:115%;" } };
/* Round 6: machine fonts, each in a browser of its own whose fontconfig maps system-ui and sans-serif to it (the page's web font is not
   served, so the hint falls back through system-ui and Roboto as on the retest machine) */
const MACHINE = {
  roboto: { family: "Roboto", files: [FONTS.roboto(400, "woff"), FONTS.roboto(700, "woff")], want: /^Roboto-Bold/ },
  dejavu: { family: "DejaVu Sans", files: [], want: /^DejaVuSans-Bold/ },
  liberation: { family: "Liberation Sans", files: [], want: /^LiberationSans-Bold/ },
};
function fcConf(name) {
  const m = MACHINE[name], dir = path.join(OUT, "fc-" + name), fdir = path.join(dir, "fonts");
  fs.mkdirSync(fdir, { recursive: true });
  for (const f of m.files) if (fs.existsSync(f)) fs.copyFileSync(f, path.join(fdir, path.basename(f)));
  const alias = (fam, mode) => '<match target="pattern"><test qual="any" name="family"><string>' + fam + '</string></test><edit name="family" mode="' + mode + '" binding="strong"><string>' + m.family + "</string></edit></match>";
  fs.writeFileSync(path.join(dir, "fonts.conf"), '<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig><include ignore_missing="yes">/etc/fonts/fonts.conf</include><dir>' + fdir + "</dir><cachedir>" + path.join(dir, "cache") + "</cachedir>" +
    alias("system-ui", "assign") + alias("sans-serif", "prepend") + alias("sans", "prepend") + "</fontconfig>");
  let have = "";
  try { have = execFileSync("fc-match", [m.family + ":bold"], { env: Object.assign({}, process.env, { FONTCONFIG_FILE: path.join(dir, "fonts.conf") }) }).toString(); } catch (e) { have = "fc-match failed: " + e.message; }
  let file = null; try { file = execFileSync("fc-match", ["-f", "%{file}", m.family + ":bold"], { env: Object.assign({}, process.env, { FONTCONFIG_FILE: path.join(dir, "fonts.conf") }) }).toString(); } catch (e) { file = null; }
  return { file: path.join(dir, "fonts.conf"), path: file, have, ok: have.includes('"' + m.family + '"') };
}
/* Testing 1 Round 7: the face every font case must really be drawn in, with the metrics its descriptors must give (tests/rt/font-gate.cjs).
   The hint is weight 800. "system" names no face: it is this computer's own, recorded and required not to be a served one */
const FACE = {
  system: { name: /./, served: false },
  noto: { name: /^NotoSans-Bold$/, served: true, scale: 1 },
  "noto-800": { name: /^NotoSans-ExtraBold$/, served: true, scale: 1 },
  rubik: { name: /^Rubik\w*-ExtraBold$/, served: true, scale: 1 },
  "noto+115": { name: /^NotoSans-Bold$/, served: true, scale: 1.15 },
  "noto+130": { name: /^NotoSans-Bold$/, served: true, scale: 1.3 },
  "noto+tall": { name: /^NotoSans-Bold$/, served: true, scale: 1, taller: 1.15 },
  "roboto-zero": { name: /^Roboto-Bold$/, served: true, scale: 1 },
};
for (const k of Object.keys(FACE)) { const V = VARIANTS[k] || ZERO[k]; if (V) { FACE[k].file = V.file[800]; FACE[k].desc = V.desc; } }
const machineFace = (fc) => { const m = MACHINE[fc], bf = BROWSERS[fc] && BROWSERS[fc].fc; return { name: new RegExp(m.want.source + "$"), served: false, scale: 1, file: fc === "roboto" ? FONTS.roboto(700, "woff") : bf && bf.path }; };
const BROWSERS = {};
const ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"];
async function browserFor(fc) {
  if (!BROWSERS[fc]) {
    const env = Object.assign({}, process.env); delete env.FONTCONFIG_FILE;
    const f = fc ? fcConf(fc) : null; if (f) env.FONTCONFIG_FILE = f.file;
    BROWSERS[fc] = { fc: f, b: await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || process.env.CHROME_PATH, args: ARGS, env: fc ? env : process.env }) };
  }
  return BROWSERS[fc];
}
/* Round 6 test aid (the flat runs): every text range reports each box with its width, at its baseline, with no height, as the retest's
   Chromium did with Roboto Bold (tests/rt/flat-aid.cjs). Installed before the page's own scripts */
const { FLAT_AID } = require("./flat-aid.cjs");
const LONG = [
  "One tile per beat: swipe (or press an arrow key) as the markers meet. The small ticks are half beats: one extra move fits there. Walk into a foe to hit it.",
  "Hit it and it leaks oil; oiled, fire cracks its armour. Wet, a shock stuns it. Its charge stops dead at pits and cover.",
];
const checks = [], log = (...a) => console.log(...a);
const check = (id, name, ok, info) => { checks.push({ id, name, ok: !!ok, info }); log((ok ? "ok   " : "FAIL ") + "[" + id + "] " + name + (ok ? "" : " " + JSON.stringify(info).slice(0, 1200))); return !!ok; };
const notes = [], note = (m) => { notes.push(m); log("note " + m); };
const record = { started: new Date().toISOString(), build: process.env.BUILD || "index.html", runs: [] };

/* the hint's words as drawn, the stick, the thumb controls, its look, and the sign audit, in one reading */
const READ = `(() => {
  const el = document.getElementById('hint'), rg = document.createRange(); rg.selectNodeContents(el);
  const all = [...rg.getClientRects()].filter(q => q.width > 0.5), rs = all.filter(q => q.height > 0.5), fl = all.filter(q => !(q.height > 0.5));
  const rows = [...new Set(rs.map(q => Math.round(q.top)).concat(fl.map(q => 'f' + Math.round(q.top))))];
  const cs = getComputedStyle(el), fsz = parseFloat(cs.fontSize) || 13, eb = el.getBoundingClientRect();
  let box = rs.length ? { l: Math.min(...rs.map(q => q.left)), t: Math.min(...rs.map(q => q.top)), r: Math.max(...rs.map(q => q.right)), b: Math.max(...rs.map(q => q.bottom)) } : null;
  /* Round 6: lines reported with a width but no height (painted all the same): their widths across; down, the element's own box and a
     font size above, a third below, each point reported (this test's own measure, not the game's) */
  if (fl.length) { const fb = { l: Math.min(...fl.map(q => q.left)), r: Math.max(...fl.map(q => q.right)), t: Math.min(eb.top, Math.min(...fl.map(q => q.top)) - fsz), b: Math.max(eb.bottom, Math.max(...fl.map(q => q.top)) + fsz / 3) };
    box = box ? { l: Math.min(box.l, fb.l), t: Math.min(box.t, fb.t), r: Math.max(box.r, fb.r), b: Math.max(box.b, fb.b) } : fb; }
  const noBoxes = !all.length && /\S/.test(el.textContent) && eb.width > 0.5 && eb.height > 0.5;
  if (!box && noBoxes) box = { l: eb.left, t: eb.top, r: eb.right, b: eb.bottom };
  const on = (id) => { const e = document.getElementById(id); if (!e.classList.contains('on')) return null; const q = e.getBoundingClientRect(); return { l: q.left, t: q.top, r: q.right, b: q.bottom }; };
  let shownOpa = 1; for (let e = el; e && e !== document.documentElement; e = e.parentElement) { const c = getComputedStyle(e); if (c.display === 'none' || c.visibility === 'hidden') shownOpa = 0; shownOpa *= +c.opacity; }
  return { text: el.textContent, on: el.classList.contains('on'), shown: shownOpa > 0.05 && !!box, box, lines: rows.length, flat: fl.length, measured: rs.length, noBoxes,
    el: { l: eb.left, t: eb.top, r: eb.right, b: eb.bottom }, tf: el.style.transform || '', width: el.style.width || '',
    look: [cs.fontSize, cs.fontWeight, cs.fontFamily, cs.color, cs.textShadow, cs.letterSpacing, cs.lineHeight, cs.opacity].join(' | '),
    base: on('stickBase'), knob: on('stickKnob'), vw: innerWidth, vh: innerHeight };
})()`;
const ov = (a, b) => !!(a && b) && a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1;
const R2 = (b) => b && [b.l, b.t, b.r, b.b].map((v) => Math.round(v * 100) / 100);

async function boot(browser, o) {
  { const V0 = VARIANTS[o.font] || ZERO[o.font], miss = V0 && Object.values(V0.file).find((f) => !fs.existsSync(f)); if (miss) throw new Error("the font file is not on this computer: " + miss); }
  if (o.fc) browser = (await browserFor(o.fc)).b;
  const ctx = await browser.newContext({ viewport: { width: o.w, height: o.h }, isMobile: o.touch !== false, hasTouch: o.touch !== false });
  const page = await ctx.newPage();
  const errors = []; page.on("pageerror", (e) => errors.push(e.message));
  const V = VARIANTS[o.font] || ZERO[o.font] || null;
  await page.route("**/*", (r) => {
    const u = r.request().url();
    if (u === "http://localhost/") return r.fulfill({ body: html, contentType: "text/html" });
    if (u.includes("three.min.js")) return r.fulfill({ path: path.join(root, "lib/three.min.js") });
    if (V && u.startsWith("https://fonts.googleapis.com/css")) {
      const face = (st, w) => "@font-face{font-family:'Rubik';font-style:" + st + ";font-weight:" + w + ";font-display:swap;" + (o.mutate === "plain" ? "" : V.desc) + "src:url(https://fonts.gstatic.com/t/" + w + ".woff2) format('woff2')}";
      return r.fulfill({ contentType: "text/css", body: [face("normal", 500), face("normal", 800), face("normal", 900), face("italic", 800), face("italic", 900)].join("\n") });
    }
    if (V && u.startsWith("https://fonts.gstatic.com/t/")) return o.mutate === "blocked" ? r.abort() : r.fulfill({ path: o.mutate === "wrong" ? FONTS.roboto(700) : V.file[+path.basename(u, ".woff2")], contentType: "font/woff2" });
    return r.abort();
  });
  await page.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => (f.name === "frame" ? 0 : raf(f)); });
  if (o.flat) await page.addInitScript(FLAT_AID);
  await page.goto("http://localhost/");
  await page.evaluate(() => document.fonts.ready);
  const ev = (c) => page.evaluate((x) => window.__T.ev(x), c);
  const step = (n) => page.evaluate((n) => { for (let i = 0; i < n; i++) window.__T.step(); }, n);
  const cdp = await ctx.newCDPSession(page);
  const touch = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  const face = o.fc ? machineFace(o.fc) : FACE[o.font || "system"];
  const B = { ctx, page, errors, ev, step, touch: o.mutate === "nocontact" ? async () => {} : touch, face, facts: () => fontFacts(page, cdp, "#hint", B.face), close: () => ctx.close() };
  return B;
}
/* a fresh Classic profile, Easy, the first Inspiration, Barrage Halls room 0, its first hint kept, the banner gone */
async function toBarrage(B) {
  await B.ev("SEEN.clear(); localStorage.removeItem('bb_seen'); localStorage.setItem('bbi_route','classic'); 1");
  await B.page.click('[data-lv="1"]');
  await B.page.locator("#cards > *").first().click();
  await B.step(30);
  await B.ev("enterArea('bullet', 0); g.trans = 0; 1");
  for (let i = 0; i < 40; i++) { await B.ev("if (typeof wgMine === 'function' && wgMine()) wgDecline(); 1"); if (!(await B.ev("g.ui"))) break; await B.step(5); }
  await B.ev("g.p.maxHp = g.p.hp = 99999; 1");
  for (let i = 0; i < 600 && (await B.ev("g.bannerT > 0")); i++) await B.step(5);
  return B.ev("JSON.stringify({ sc: g.scene, area: g.area, room: g.areaRoom, ui: g.ui || null, banner: g.bannerT > 0, hint: document.getElementById('hint').textContent })").then(JSON.parse);
}
/* one reading after n steps: the hint's look and place, the sign audit's faults, and this test's own hint checks */
async function reading(B, ctx, tag, n, o = {}) {
  await B.step(n);
  await B.ev("render(); 1");
  if (o.settle) await B.page.waitForTimeout(o.settle);   /* the hint fades in over 0.3 s of real time */
  const h = JSON.parse(await B.ev("JSON.stringify(" + READ + ")"));
  const a = JSON.parse(await B.ev("JSON.stringify(" + AUDIT + ")"));
  const f = faults(a, { noGates: !!o.noGates });
  const held = !!h.base;
  if (!h.on || !h.shown) f.push("the hint is not shown");
  if (ctx.ref && h.text !== ctx.ref.text) f.push("the hint's words changed: " + JSON.stringify(h.text));
  if (ctx.ref && h.look !== ctx.ref.look) f.push("the hint's look changed: " + h.look + " (was " + ctx.ref.look + ")");
  if (h.box && (h.box.l < 0 || h.box.t < 0 || h.box.r > h.vw || h.box.b > h.vh)) {
    /* with no stick held, in its own place and width, a hint taller than the space below its own top leaves the screen: that is not
       the stick collision this repair covers (a separate finding, recorded in the run and the Round 5 fixes report, not counted here);
       anywhere else it is a fault */
    if (!h.base && !h.tf && !h.width && ctx.ownOff) ctx.sep.push(tag + ": in its own place with no stick held, the words leave the screen " + JSON.stringify(R2(h.box)));
    else f.push("the hint's words leave the screen " + JSON.stringify(R2(h.box)));
  }
  if (held && (ov(h.box, h.base) || ov(h.box, h.knob))) f.push("the held stick covers the hint: words " + JSON.stringify(R2(h.box)) + " base " + JSON.stringify(R2(h.base)) + " knob " + JSON.stringify(R2(h.knob)));
  const hb = a.hb && { l: a.hb[0], t: a.hb[1], r: a.hb[2], b: a.hb[3] };
  if (held && (h.tf || h.width) && ov(h.box, hb)) f.push("the moved hint covers the hero " + JSON.stringify(a.hb));
  for (const it of a.items) { const m = /@(-?[\d.]+),(-?[\d.]+),(-?[\d.]+),(-?[\d.]+)$/.exec(it); if (m && ov(h.box, { l: +m[1], t: +m[2], r: +m[3], b: +m[4] })) f.push("the hint and " + it + " overlap"); }
  if (!held && ctx.ref && (h.tf || h.width || JSON.stringify(R2(h.box)) !== JSON.stringify(R2(ctx.ref.box)))) f.push("released, the hint is not back in its own place and width: " + JSON.stringify({ tf: h.tf, width: h.width, box: R2(h.box), own: R2(ctx.ref.box) }));
  if (o.held !== undefined && held !== o.held) f.push("the stick is " + (held ? "shown" : "not shown") + ", expected " + (o.held ? "shown" : "not shown"));
  /* Round 6: the words where they are painted (screen pixels, not text geometry) */
  let pb = null;
  if (o.paint) {
    pb = await painted(B.page, "#hint");
    if (!pb.ok) f.push("the hint's words: " + sayPaint(pb));
    else {
      if (held && (ov(pb, h.base) || ov(pb, h.knob))) f.push("the held stick covers the painted words: painted " + JSON.stringify(R2(pb)) + " base " + JSON.stringify(R2(h.base)) + " knob " + JSON.stringify(R2(h.knob)));
      const g3 = h.box && { l: h.box.l - 3, t: h.box.t - 3, r: h.box.r + 3, b: h.box.b + 3 };
      if (!g3 || pb.l < g3.l || pb.t < g3.t || pb.r > g3.r || pb.b > g3.b) f.push("the painted words " + JSON.stringify(R2(pb)) + " lie outside the measured box " + JSON.stringify(R2(h.box)));
    }
  }
  /* Round 8: a painted reading that fails, or that needed more than one series, keeps every original picture, the masks and the bounds */
  let kept = null;
  if (pb && (f.length || pb.tries.length > 1)) { kept = "paint-" + (++paintN) + "-" + (ctx.name + "-" + tag).replace(/[^\w.+-]+/g, "_").slice(0, 90); savePaint(pb, path.join(OUT, kept), { scenario: ctx.name, tag, faults: f, measured: R2(h.box) }); note("painted reading kept: " + kept + " (" + pb.tries.length + " series, " + (f.length ? "failed" : "settled") + ")"); }
  const row = { tag, held, lines: h.lines, flat: h.flat, measured: h.measured, box: R2(h.box), el: R2(h.el), paint: pb && pb.ok ? R2(pb) : null, paintFacts: pb && factsOf(pb), paintKept: kept, base: R2(h.base), knob: R2(h.knob), tf: h.tf, width: h.width, hero: a.hb, hudFlat: a.flat, faults: f };
  ctx.rows.push(row);
  if (f.length) ctx.bad.push(tag + ": " + f.join(" | "));
  if (o.shot) await B.page.screenshot({ path: path.join(OUT, o.shot + ".png"), timeout: 240000 });   /* Round 8: a picture for the record, not a measurement. It waits for every frame the walk has drawn: at 1280x800 in software that passed 30 s three times */
  return { h, a, row };
}
let paintN = 0;
const Ctx = (name) => ({ name, rows: [], bad: [], sep: [], ref: null, ownOff: false });
/* the retest's contact: press (86,186), hold, far drag, back without lifting, release; press (86,170), release */
async function retestContact(B, ctx, sz, tagp, shots, paint, pts) {
  const P = pts || { press: [86, 186], far: [236, 146], back: [86, 216], higher: [86, 170] };
  await B.touch("touchStart", P.press[0], P.press[1]);
  let r = null;
  for (let i = 0; i < 6; i++) r = await reading(B, ctx, tagp + "press " + i, 1, { held: true, noGates: true, paint: paint && i === 5, shot: shots && i === 5 ? "press-" + sz : null });
  const press = r;
  await B.touch("touchMove", P.far[0], P.far[1]);
  for (let i = 0; i < 6; i++) await reading(B, ctx, tagp + "far " + i, 1, { held: true, noGates: true, paint: paint && i === 5, shot: shots && i === 5 ? "far-" + sz : null });
  await B.touch("touchMove", P.back[0], P.back[1]);
  for (let i = 0; i < 6; i++) r = await reading(B, ctx, tagp + "return " + i, 1, { held: true, noGates: true, paint: paint && i === 5, shot: shots && i === 5 ? "return-" + sz : null });
  const ret = r;
  await B.touch("touchEnd");
  for (let i = 0; i < 3; i++) await reading(B, ctx, tagp + "release " + i, 1, { held: false, noGates: true, paint: paint && i === 2, shot: shots && i === 2 ? "release-" + sz : null });
  await B.touch("touchStart", P.higher[0], P.higher[1]);
  for (let i = 0; i < 4; i++) await reading(B, ctx, tagp + "higher press " + i, 1, { held: true, noGates: true, paint: paint && i === 3, shot: shots && i === 3 ? "higher-" + sz : null });
  await B.touch("touchEnd");
  for (let i = 0; i < 3; i++) await reading(B, ctx, tagp + "released again " + i, 1, { held: false, noGates: true });
  return { press, ret };
}
/* the four-line condition: four lines, 78 px with the 3 px margin, and less than that clear below and above the centred stick */
function condition(ref, press, aboveLimit) {
  const pad = (ref.box.b - ref.box.t) + 6, base = press.h.base;
  const below = (ref.vh - 2) - (base.b + 3), above = (base.t - 3) - aboveLimit;
  return { lines: ref.lines, padded: Math.round(pad * 100) / 100, below: Math.round(below * 100) / 100, above: Math.round(above * 100) / 100, base: R2(base),
    ok: ref.lines === 4 && Math.abs(pad - 78) < 1.01 && below < pad && above < pad };
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || process.env.CHROME_PATH, args: ARGS });
  try {
    /* ============ exact: the retest's reproduction, four lines in Noto Sans Bold ============ */
    if (want("exact")) {
      const B = await boot(browser, { w: 568, h: 320, font: "noto" });
      const st = await toBarrage(B);
      const ctx = Ctx("exact");
      const before = await reading(B, ctx, "before the contact", 1, { held: false, noGates: true, shot: "exact-before", settle: 500, paint: true });
      ctx.ref = before.h;
      const facts = await B.facts();
      const clock = JSON.parse(await B.ev("JSON.stringify((() => { const e = document.getElementById('goalClock'), rg = document.createRange(); rg.selectNodeContents(e); const rs = [...rg.getClientRects()].filter(q => q.height > 0.5); return rs.length ? Math.max(...rs.map(q => q.bottom)) : 0; })())"));
      const { press, ret } = await retestContact(B, ctx, "568x320-noto", "", true);
      const cond = condition(before.h, press, clock + 3);
      const why = reasons(B.face, facts, { shown: before.h.on && before.h.shown, painted: before.row.paint, contact: { at: [86, 186], base: press.h.base }, expectFlat: false, flat: before.h.flat, lines: before.h.lines, measured: before.h.measured });
      cond.ok = cond.ok && !why.length;
      record.runs.push({ scenario: "exact", size: "568x320", font: "noto", facts, why, state: st, condition: cond, rows: ctx.rows });
      check("T1-01", "exact: the room is Barrage Halls room 0 with its first hint, no menu, the banner gone", st.sc === "area" && st.area === "bullet" && st.room === 0 && !st.ui && !st.banner && /^Hold ATTACK to shoot/.test(st.hint), st);
      check("T1-01", "exact: the hint is drawn in the served Noto Sans Bold, painted, and the press holds the stick (" + faceLine(facts) + ")", !why.length, { why, facts });
      check("T1-01", "exact: the four-line condition is reached before counting (" + cond.lines + " lines, " + cond.padded + " px with the margin, " + cond.below + " px clear below and " + cond.above + " px above the centred stick)", cond.ok, cond);
      const heldRows = ctx.rows.filter((r) => r.held);
      check("T1-01", "exact: through press, far drag, return without lifting, release and the higher press, the held stick never covers the hint and the screen has no fault (" + ctx.rows.length + " readings, " + heldRows.length + " held)",
        cond.ok && ctx.bad.length === 0 && ctx.rows.length === 29 && heldRows.length === 22, { faults: ctx.bad.slice(0, 6), nBad: ctx.bad.length });
      check("T1-01", "exact: at the press and the return the hint keeps every word, in " + press.h.lines + " and " + ret.h.lines + " lines, moved clear (" + press.h.tf + " / " + ret.h.tf + ")",
        press.h.text === before.h.text && ret.h.text === before.h.text && !ov(press.h.box, press.h.base) && !ov(ret.h.box, ret.h.base) && !ov(press.h.box, press.h.knob) && !ov(ret.h.box, ret.h.knob), { press: press.row, ret: ret.row });
      check("T1-01", "exact: no page error", B.errors.length === 0, B.errors);
      await B.close();
    }
    /* ============ fonts: the same contact, every font, and longer hints ============ */
    if (want("fonts")) {
      const cases = Object.keys(VARIANTS).map((f) => ({ font: f, text: null })).concat(LONG.map((t, i) => ({ font: "noto", text: t, tag: "longer hint " + (i + 1) })), LONG.map((t, i) => ({ font: "noto+130", text: t, tag: "longer hint " + (i + 1) })));
      for (const c of cases) {
        const name = c.font + (c.text ? ", " + c.tag : "");
        const B = await boot(browser, { w: 568, h: 320, font: c.font });
        await toBarrage(B);
        if (c.text) await B.ev("(() => { const e = document.getElementById('hint'); e.textContent = " + JSON.stringify(c.text) + "; e.classList.add('on'); return 1; })()");
        const ctx = Ctx(name);
        ctx.ownOff = await B.ev("(() => { const e = document.getElementById('hint'), rg = document.createRange(); rg.selectNodeContents(e); return [...rg.getClientRects()].some(q => q.height > 0.5 && q.bottom > innerHeight); })()");
        const before = await reading(B, ctx, "before", 1, { held: false, noGates: true, settle: 500, paint: true });
        const facts = await B.facts();   /* Round 6: read after the first reading, once a replaced text has been laid out and drawn (it was read before, and a longer hint's faces could come back empty) */
        ctx.ref = before.h;
        const { press, ret } = await retestContact(B, ctx, "568x320-" + c.font.replace(/\W/g, "") + (c.text ? "-long" + (LONG.indexOf(c.text) + 1) : ""), "", false);
        const fit = ctx.rows.filter((r) => r.held && r.width).length;
        const why = reasons(B.face, facts, { shown: before.h.on && before.h.shown, painted: before.row.paint, contact: { at: [86, 186], base: press.h.base }, expectFlat: false, flat: before.h.flat, lines: before.h.lines, measured: before.h.measured });
        record.runs.push({ scenario: "fonts", size: "568x320", font: c.font, text: c.text || "(the room's own)", facts, why, lines: before.h.lines, ownOff: ctx.ownOff, separate: ctx.sep, rows: ctx.rows });
        if (ctx.sep.length) log("note separate finding (not part of this repair): " + name + ": " + ctx.sep.length + " readings with no stick held where the hint's own place leaves the screen, e.g. " + ctx.sep[0]);
        check("T1-01", "fonts 568x320, " + name + " (" + faceLine(facts) + "; " + before.h.lines + " lines): the face, its metrics, the painted words and the contact established; the retest's contact, no fault (" + ctx.rows.length + " readings, the hint laid out at another width in " + fit + ")" +
          (ctx.ownOff ? "; with no stick held its own place leaves the screen (" + ctx.sep.length + " readings): a separate finding, not counted here" : ""),
          !why.length && ctx.rows.filter((r) => r.held).length === 22 && ctx.bad.length === 0 && B.errors.length === 0 && press.h.text === before.h.text && ret.h.text === before.h.text, { notEstablished: why, faults: ctx.bad.slice(0, 4), nBad: ctx.bad.length, errors: B.errors });
        await B.close();
      }
    }
    /* ============ flat (Round 6): words painted, lines reported with no height ============ */
    if (want("flat") || want("controls")) {
      const lineRects = (B) => B.ev("JSON.stringify((() => { const rg = document.createRange(); rg.selectNodeContents(document.getElementById('hint')); return [...rg.getClientRects()].map(q => [q.left, q.top, q.width, q.height].map(v => Math.round(v * 100) / 100)); })())").then(JSON.parse);
      const runFlat = async (c) => {
        const name = c.name, sz = c.w + "x" + c.h;
        let fcInfo = null;
        if (c.fc) { const bf = await browserFor(c.fc); fcInfo = bf.fc; if (!fcInfo.ok) { check("T1-01", "flat " + name + ": the machine font " + MACHINE[c.fc].family + " is available to the browser", false, fcInfo); return; } }
        const B = await boot(browser, { w: c.w, h: c.h, font: c.font || "system", fc: c.fc, flat: c.flat && c.mutate !== "noflat", mutate: c.mutate });
        /* a wanted served face with the machine's fallback chosen (the retest's own setup: the served file blocked, Roboto on the machine) */
        if (c.mutate && c.font) B.face = FACE[c.font];
        if (c.mutate === "nopixels") await B.page.addStyleTag({ content: "#hint{-webkit-text-fill-color:transparent!important;text-shadow:none!important}" });
        const st = await toBarrage(B);
        const texts = c.texts || [null];
        for (const [ti, text] of texts.entries()) {
          const tname = name + (text ? ", longer hint " + (LONG.indexOf(text) + 1) : "");
          if (text) await B.ev("(() => { const e = document.getElementById('hint'); e.textContent = " + JSON.stringify(text) + "; e.classList.add('on'); return 1; })()");
          const ctx = Ctx("flat " + tname);
          ctx.ownOff = await B.ev("(() => { const e = document.getElementById('hint'), q = e.getBoundingClientRect(); return q.bottom > innerHeight || q.right > innerWidth; })()");
          const rects = await lineRects(B);
          const before = await reading(B, ctx, "before", 1, { held: false, noGates: true, settle: 500, paint: true, shot: ti === 0 && c.shot ? "flat-" + c.shot + "-before" : null });
          const facts = await B.facts(), fonts = facts.faces.map((f) => f.name + (f.served ? " (served)" : " (system)"));   /* after a reading: a new text reports its faces once it has been laid out and drawn */
          ctx.ref = before.h;
          const { press, ret } = await retestContact(B, ctx, "flat-" + (c.shot || sz), "", ti === 0 && !!c.shot, true, c.pts);
          const aid = await B.ev("window.__flatRanges === undefined ? -1 : window.__flatRanges");
          /* the condition, established before anything is counted */
          const cond = { fonts, lines: before.h.lines, flat: before.h.flat, measured: before.h.measured, rects, painted: before.row.paint, own: R2(before.h.box), element: R2(before.h.el), basePress: R2(press.h.base), aid,
            shown: before.h.on && before.h.shown, underStick: ov(before.h.el, press.h.base) || ov(before.h.box, press.h.base) };
          /* Testing 1 Round 7: one decision for every case (tests/rt/font-gate.cjs). The Round 6 gate asked for a face only when a case named
             one, and the Noto 130 % case named none */
          const why = reasons(B.face, facts, { shown: cond.shown, painted: before.row.paint, contact: { at: (c.pts || { press: [86, 186] }).press, base: press.h.base }, expectFlat: !!c.expectFlat, flat: before.h.flat, lines: before.h.lines, measured: before.h.measured,
            aid, wantAid: !!c.flat, underStick: c.underStick === false ? undefined : cond.underStick });
          const okCond = !why.length;
          if (c.mutate) {
            const r6font = !c.r6want || fonts.some((f) => c.r6want.test(f)), r6flat = before.h.flat >= before.h.lines && before.h.measured === 0 && before.h.flat > 0;
            const r6 = r6font && cond.shown && !!before.row.paint && r6flat && aid > 0, held6 = ctx.rows.filter((r) => r.held).length === 22 && ctx.rows.filter((r) => r.paint).length === 6 && !ctx.bad.length;
            record.runs.push({ scenario: "control", case: tname, mutate: c.mutate, facts, why, round6Gate: r6, round6Case: r6 && held6, painted: before.row.paint, held: ctx.rows.filter((r) => r.held).length });
            check("T1-01", "control, " + tname + ": the case is refused (" + faceLine(facts) + "): " + why.join("; ") + (r6 && held6 ? " [the Round 6 gate passed this case]" : ""), !okCond && c.expect.every((e) => why.some((w) => e.test(w))) && why.every((w) => c.expect.some((e) => e.test(w)) || (c.mutate !== "nopixels" && c.mutate !== "nocontact" && c.mutate !== "noflat" && /^metrics|^font/.test(w))) && (c.r6 === undefined || c.r6 === (r6 && held6)), { why, expect: c.expect.map(String), round6: [r6, held6], faults: ctx.bad.slice(0, 3) });
            continue;
          }
          record.runs.push({ scenario: "flat", size: sz, case: tname, fc: c.fc || null, fcMatch: fcInfo && fcInfo.have, font: c.font || "system", aid: !!c.flat, state: st, facts, why, condition: cond, separate: ctx.sep, rows: ctx.rows });
          check("T1-01", "flat " + sz + " " + tname + ": condition established before counting (" + faceLine(facts) + "; " + before.h.lines + " lines, " + before.h.flat + " reported with no height, " + before.h.measured + " measured; words painted at " + JSON.stringify(before.row.paint) +
            "; own box " + JSON.stringify(cond.own) + (c.underStick === false ? "" : " under the centred stick " + JSON.stringify(cond.basePress)) + (c.flat ? "; aid flattened " + aid + " boxes" : "; no aid") + ")", okCond, { why, cond });
          const heldRows = ctx.rows.filter((r) => r.held), paintRows = ctx.rows.filter((r) => r.paint);
          check("T1-01", "flat " + sz + " " + tname + ": the retest's contact, the held stick never covers the hint, measured or painted, and the screen has no fault (" + ctx.rows.length + " readings, " + heldRows.length + " held, " + paintRows.length + " painted readings)",
            okCond && ctx.bad.length === 0 && B.errors.length === 0 && heldRows.length === 22 && paintRows.length === 6 && press.h.text === before.h.text && ret.h.text === before.h.text, { faults: ctx.bad.slice(0, 6), nBad: ctx.bad.length, errors: B.errors });
          if (ctx.sep.length) log("note separate finding (S-01, not part of this repair): flat " + tname + ": " + ctx.sep.length + " readings with no stick held where the hint's own place leaves the screen, e.g. " + ctx.sep[0]);
        }
        if (!c.mutate) check("T1-01", "flat " + sz + " " + name + ": no page error", B.errors.length === 0, B.errors);
        await B.close();
      };
      const L568 = { press: [86, 186], far: [236, 146], back: [86, 216], higher: [86, 170] };
      /* Testing 1 Round 7: negative controls, the Noto 130 % flat case with one thing taken away each time. Each must be refused, for that
         reason. The first is the retest's: the served font blocked, the machine drawing Roboto Bold */
      if (want("controls")) {
        const N = { w: 568, h: 320, font: "noto+130", flat: true, expectFlat: true, texts: [LONG[0]], underStick: false };
        await runFlat(Object.assign({}, N, { name: "Noto Sans at 130 %, served font blocked, the machine draws Roboto Bold (the retest's)", fc: "roboto", mutate: "blocked", expect: [/^font: drawn in Roboto-Bold \(system\)/, /^metrics: a line is/], r6: true }));
        await runFlat(Object.assign({}, N, { name: "Noto Sans at 130 %, served font unavailable, the machine's default face", mutate: "blocked", expect: [/^font: drawn in/, /^metrics: a line is/] }));
        await runFlat(Object.assign({}, N, { name: "Noto Sans at 130 %, Roboto Bold served in its place", mutate: "wrong", expect: [/^font: drawn in Roboto-Bold \(served\)/, /^metrics: a line is/] }));
        await runFlat(Object.assign({}, N, { name: "Noto Sans at 130 %, served without the 130 %", mutate: "plain", expect: [/^metrics: the words are 1\.000 times/] }));
        await runFlat(Object.assign({}, N, { name: "Noto Sans at 130 %, the words painted nowhere", mutate: "nopixels", expect: [/^pixels: /] }));
        await runFlat(Object.assign({}, N, { name: "Noto Sans at 130 %, no touch sent", mutate: "nocontact", expect: [/^contact: /] }));
        await runFlat(Object.assign({}, N, { name: "Noto Sans at 130 %, no flat lines (the aid left out)", mutate: "noflat", expect: [/^flat: 0 of/, /^flat: the aid flattened -1/] }));
      }
      if (want("flat")) {
      /* FLATSZ=main,480x320,... runs part of this scenario (main: the four cases below), so a slow machine can take it in batches */
      const FLATSZ = process.env.FLATSZ ? process.env.FLATSZ.split(",") : null;
      if (!FLATSZ || FLATSZ.includes("main")) {
      /* the retest's three ways at 568x320, then the longest hint at 130 % with flat boxes */
      await runFlat({ name: "machine Roboto Bold, real line boxes", w: 568, h: 320, fc: "roboto", want: MACHINE.roboto.want, expectFlat: false, shot: "roboto" });
      await runFlat({ name: "machine Roboto Bold, flat line boxes (aid)", w: 568, h: 320, fc: "roboto", flat: true, want: MACHINE.roboto.want, expectFlat: true, shot: "roboto-aid" });
      await runFlat({ name: "Roboto Bold served with zero ascent and descent (no aid)", w: 568, h: 320, font: "roboto-zero", want: /Roboto-Bold \(served\)/, expectFlat: true, shot: "roboto-zero" });
      await runFlat({ name: "Noto Sans at 130 %, flat line boxes (aid)", w: 568, h: 320, font: "noto+130", flat: true, expectFlat: true, texts: [LONG[0]], underStick: false });
      }
      /* machine fonts at more sizes, the room's hint and the game's two longest (the retest's extra matrix) */
      const SIZES = [[480, 320, L568], [568, 320, L568], [720, 400, L568], [360, 740, { press: [86, 500], far: [210, 490], back: [86, 510], higher: [86, 480] }]].filter(([w, h]) => !FLATSZ || FLATSZ.includes(w + "x" + h));
      for (const [w, h, pts] of SIZES) for (const [fc, fl] of [["roboto", true], ["dejavu", false], ["liberation", false]]) {
        if (w === 568 && fc === "roboto") continue;   /* run above */
        await runFlat({ name: "machine " + MACHINE[fc].family + (fl ? ", flat line boxes (aid)" : ""), w, h, fc, flat: fl, want: MACHINE[fc].want, expectFlat: fl, texts: [null].concat(LONG), pts, underStick: false });
      }
      }
    }
    /* ============ motion (Round 8): something else changing while the words are measured ============ */
    /* The retest's own rectangle: 720x400, machine Liberation Sans Bold, the room's first hint, and one magenta pixel at (227,132), outside
       the words, in chosen pictures of the series only. The words' box must be the clean one or the measurement refused, never a box that
       holds the pixel; real words painted out there must count. Round 7's three-picture reading runs beside it as the control */
    if (want("motion")) {
      for (const [fc, w, h] of [["liberation", 720, 400], ["dejavu", 720, 400]]) {
        const id = "motion " + w + "x" + h + " " + MACHINE[fc].family, B = await boot(browser, { w, h, fc });
        await toBarrage(B);
        const ctx = Ctx("motion-" + fc), before = await reading(B, ctx, "before", 1, { held: false, noGates: true, settle: 500, paint: true }), facts = await B.facts(), why = reasons(B.face, facts, { shown: before.h.shown, painted: before.row.paint });
        const clean = await painted(B.page, "#hint"), same = (p) => p.ok && p.l === clean.l && p.t === clean.t && p.r === clean.r && p.b === clean.b && p.n === clean.n, runs = [];
        check("T1-01", id + ": the clean measurement, at the first series (" + faceLine(facts) + "; painted " + JSON.stringify(clean.ok && R2(clean)) + ", " + clean.n + " px)", !why.length && clean.ok && clean.tries.length === 1 && !ctx.bad.length, { why, faults: ctx.bad, p: factsOf(clean) });
        const AT = [227, 132], dot = (on, x, y) => B.page.evaluate(([on, x, y]) => { const o = document.getElementById("sampledot"); if (o) o.remove(); if (on) { const d = document.createElement("div"); d.id = "sampledot"; d.style.cssText = "position:fixed;left:" + x + "px;top:" + y + "px;width:1px;height:1px;background:magenta;z-index:999999"; document.body.appendChild(d); } }, [on, x, y]);
        const inject = (when, at = AT) => painted(B.page, "#hint", 24, { shoot: async (kind, i, a) => { await dot(when(i, a), at[0], at[1]); const b = await B.page.screenshot(); await dot(false); return b; } });
        const has = (p) => p.ok && AT[0] >= p.l && AT[0] < p.r && AT[1] >= p.t && AT[1] < p.b;
        /* Round 7's reading (tests/rt/paint.cjs at 29b871c): pictures 1, 2 and 3 of the first series */
        const round7 = (p) => { const [a, b, z] = p.tries[0].png.slice(0, 3).map(decodePng), c = p.clip, far = (p, q, o) => [0, 1, 2].some((k) => Math.abs(p.data[o + k] - q.data[o + k]) > 24); let l = 1e9, t = 1e9, r = -1, bt = -1, n = 0, moving = 0;
          for (let y = Math.max(0, Math.floor(c.t)); y < Math.min(a.h, Math.ceil(c.b)); y++) for (let x = Math.max(0, Math.floor(c.l)); x < Math.min(a.w, Math.ceil(c.r)); x++) { const o = (y * a.w + x) * 4; if (far(a, z, o)) { moving++; continue; } if (far(a, b, o)) { n++; l = Math.min(l, x); r = Math.max(r, x + 1); t = Math.min(t, y); bt = Math.max(bt, y + 1); } }
          return { box: [l, t, r, bt], n, moving }; };
        for (const [i, name] of [[0, "the first visible picture"], [1, "the first hidden picture"], [2, "the middle visible picture"], [3, "the second hidden picture"], [4, "the final visible picture"]]) {
          const p = await inject((k, a) => k === i && a === 0), r7 = round7(p); runs.push({ name, p: factsOf(p), round7: r7 });
          check("T1-01", id + ": a pixel in " + name + " only: that series is refused, the next gives the clean box (" + p.tries.length + " series" + (i === 1 ? "; Round 7's reading: " + JSON.stringify(r7.box) + ", " + r7.n + " px, moving " + r7.moving : "") + ")", same(p) && p.tries.length === 2 && p.tries[0].moving === 1 && !has(p) && (i !== 1 || (r7.moving === 0 && r7.box[1] === AT[1] && r7.box[2] === AT[0] + 1)), { p: factsOf(p), r7 });
          const q = await inject((k) => k === i); runs.push({ name: name + ", every series", p: factsOf(q) });
          check("T1-01", id + ": the same in every series: refused as unstable, no box", !q.ok && q.why === "unstable" && q.tries.length === 4 && q.l === undefined, factsOf(q));
          if (i === 1) {   /* the refused reading's own files give the same answer again */
            const files = savePaint(q, path.join(OUT, "motion-kept-" + fc), { control: name }), again = q.tries.map((t, a) => readSeries(ORDER.map((k, j) => decodePng(fs.readFileSync(path.join(OUT, "motion-kept-" + fc + "-s" + (a + 1) + "-" + (j + 1) + "-" + k + ".png")))), q.clip));
            check("T1-01", id + ": a refused reading keeps its " + 5 * q.tries.length + " original pictures, a mask for each series and the bounds, and they read the same again", files.length === 6 * q.tries.length + 1 && files.every((f) => fs.statSync(f).size > 0) && again.every((r, a) => r.moving === q.tries[a].moving && JSON.stringify(r.words) === JSON.stringify(q.tries[a].words)), files.length);
          }
        }
        const glyph = clean.tries[0].mask, gk = glyph.data.indexOf(1), onGlyph = await inject((k, a) => k === 2 && a === 0, [glyph.x + gk % glyph.w, glyph.y + Math.floor(gk / glyph.w)]);
        check("T1-01", id + ": a pixel over one of the words' own in one picture: the series is taken again and no pixel of the words is lost", same(onGlyph) && onGlyph.tries.length === 2, factsOf(onGlyph));
        /* real words out there: drawn by the hint itself, outside the ranges its box is measured from */
        const css = async (c) => { await B.page.evaluate((c) => { let s = document.getElementById("motioncss"); if (!s) { s = document.createElement("style"); s.id = "motioncss"; document.head.appendChild(s); } s.textContent = c; }, c); };
        await css("#hint::after{content:'!';position:fixed;left:auto;right:-16px;top:-18px;position:absolute}");
        const out = await painted(B.page, "#hint"), octx = Ctx("motion-outlier-" + fc); await reading(B, octx, "outlying words", 1, { held: false, noGates: true, paint: true });
        check("T1-01", id + ": a real glyph painted away from the rest counts (" + JSON.stringify(out.ok && R2(out)) + ", " + (out.n - clean.n) + " px more), and the reading reports it outside the measured box, its pictures kept", out.ok && out.tries.length === 1 && out.n > clean.n && out.t < clean.t && octx.bad.some((x) => /lie outside the measured box/.test(x)) && octx.rows.some((r) => r.paintKept), { p: factsOf(out), faults: octx.bad });
        await css("#hint{-webkit-text-fill-color:transparent!important;text-shadow:none!important}");
        const none = await painted(B.page, "#hint"), nctx = Ctx("motion-missing-" + fc); await reading(B, nctx, "no words", 1, { held: false, noGates: true, paint: true });
        check("T1-01", id + ": words painted nowhere are refused as missing, and the reading fails with its pictures kept", !none.ok && none.why === "missing" && none.tries.length === 1 && nctx.bad.some((x) => /not painted anywhere/.test(x)) && nctx.rows.some((r) => r.paintKept), factsOf(none));
        await css("");
        const wob = await painted(B.page, "#hint", 24, { shoot: async (kind, i, a) => { await B.page.evaluate((v) => { let d = document.getElementById("wob"); if (!d) { d = document.createElement("div"); d.id = "wob"; document.body.appendChild(d); } d.style.cssText = "position:fixed;left:150px;top:140px;width:60px;height:40px;z-index:999999;background:rgb(" + v + ",90,90)"; }, (i * 37 + a * 11) % 200); return B.page.screenshot(); } });
        await B.page.evaluate(() => document.getElementById("wob").remove());
        check("T1-01", id + ": an unstable background over part of the words: refused, no box from what is left", !wob.ok && wob.why === "unstable" && wob.l === undefined && wob.tries.every((t) => t.moving > 1000), factsOf(wob));
        const last = await painted(B.page, "#hint"); check("T1-01", id + ": the clean measurement again at the end, the same box, and no page error", same(last) && !B.errors.length, { p: factsOf(last), errors: B.errors });
        record.runs.push({ scenario: "motion", size: w + "x" + h, fc, facts, clean: factsOf(clean), runs });
        await B.close();
      }
    }
    /* ============ grid: constrained layouts, a press anywhere in the stick's zone ============ */
    if (want("grid")) {
      for (const [w, h] of (process.env.GRID ? process.env.GRID.split(",").map((z) => z.split("x").map(Number)) : [[568, 320], [640, 360], [667, 375], [740, 360], [320, 568], [360, 640], [375, 667]])) for (const font of STANDIN ? [STANDIN] : ["noto", "noto+130"]) {
        const sz = w + "x" + h, B = await boot(browser, Object.assign({ w, h }, noto(font)));
        await toBarrage(B);
        const ctx = Ctx("grid " + sz + " " + font);
        const before = await reading(B, ctx, "before", 1, { held: false, noGates: true, settle: 500, paint: true });
        ctx.ref = before.h;
        const facts = await B.facts(), why = reasons(B.face, facts, { shown: before.h.on && before.h.shown, painted: before.row.paint, expectFlat: false, flat: before.h.flat, lines: before.h.lines, measured: before.h.measured });
        const zone = JSON.parse(await B.ev("JSON.stringify({ mx: Math.min(LAY.stickMaxX, innerWidth * 0.55), my: LAY.stickMinY })"));
        const xs = [36, Math.round((36 + zone.mx - 12) / 2), Math.round(zone.mx - 12)], ys = [Math.round(zone.my + 20), Math.round((zone.my + 20 + h - 36) / 2), h - 36];
        let presses = 0;
        for (const y of ys) for (const x of xs) {
          presses++;
          await B.touch("touchStart", x, y);
          for (let i = 0; i < 3; i++) await reading(B, ctx, "press " + x + "," + y + " " + i, 1, { held: true, noGates: true });
          await B.touch("touchMove", x + 30, y - 25);
          for (let i = 0; i < 2; i++) await reading(B, ctx, "drag " + x + "," + y + " " + i, 1, { held: true, noGates: true });
          await B.touch("touchEnd");
          await reading(B, ctx, "release " + x + "," + y, 1, { held: false, noGates: true });
        }
        const fit = ctx.rows.filter((r) => r.held && r.width).length, moved = ctx.rows.filter((r) => r.held && r.tf).length;
        record.runs.push({ scenario: "grid", size: sz, font, facts, why, lines: before.h.lines, rows: ctx.rows });
        check("T1-01", NAMED + "grid " + sz + " " + font + " (" + faceLine(facts) + "; " + before.h.lines + " lines): " + presses + " presses over the stick's zone, held, dragged and released, no fault (" + ctx.rows.length + " readings, moved in " + moved + ", another width in " + fit + ")",
          !why.length && ctx.bad.length === 0 && B.errors.length === 0, { notEstablished: why, faults: ctx.bad.slice(0, 4), nBad: ctx.bad.length, errors: B.errors });
        await B.close();
      }
    }
    /* ============ walk: one never-lifted contact across the dial crossroads, the pads out of view and back, at all six sizes ============ */
    /* A fresh profile's Map run whose opening crossroads hosts the three dials (aid: started again until it does, first-visit tips reset as
       on a fresh profile), the first Inspiration, the arrival banner gone. One contact on the hint's words (on the desktop, the game's own
       move input: no stick may show) that never lifts walks a fixed route through the crossroads: up the middle, right to the wall, up
       along the wall and left along the far side (the pads leave the view one by one, at every screen shape), hold in the far left
       corner, and the same way back to the start; then
       release, press again, release. Every game step is read (the walk is driven by the game's own clock, so a loaded machine cannot cut
       it short). The pad count must go 3, 2, 1, 0 and back 1, 2, 3; every reading must be clean: the held stick never covers the hint,
       which stays shown with every word and its look; no other fault. */
    if (want("walk")) {
      const SIX = (process.env.WALK || "320x568,375x667,390x844,568x320,844x390,1280x800").split(",").map((z) => z.split("x").map(Number));
      const ROUTE = [[0, 0], [4, 0], [4, -4.5], [-3, -4.5]];
      for (const [w, h] of SIX) {
        const touch = w < 1000, sz = w + "x" + h, tz = sz + (touch ? " touch" : " desktop");
        const B = await boot(browser, Object.assign({ w, h, touch }, noto("noto")));
        await B.page.click('[data-lv="1"]');
        await B.page.locator("#cards > *").first().click();
        let ok = false, restarts = 0;
        for (; restarts < 24 && !(ok = await B.ev("!!secPuzzleHere('dials')")); restarts++) await B.ev("SEEN.clear(); localStorage.removeItem('bb_seen'); startGame(1); while (g.ui === 'pick') choose(0); 1");
        await B.step(245);
        await B.ev("runAuto(true); 1");
        const spawn = JSON.parse(await B.ev("JSON.stringify([g.p.x, g.p.z])"));
        const ctx = Ctx("walk " + sz), counts = [], reached = [], menus = [];
        let held = 0, moved = 0, fit = 0;
        const rd = async (tag, n, o) => {
          const r = await reading(B, ctx, tag, n, Object.assign({ noGates: true }, o));
          const c = r.a.chips.filter((q) => q.size > 0).length;
          if (counts[counts.length - 1] !== c) counts.push(c);
          if (r.row.held) { held++; if (r.h.tf) moved++; if (r.h.width) fit++; }
          return c;
        };
        await rd("before", 1, { held: false, settle: 500, paint: true });
        const facts = await B.facts(), why = reasons(B.face, facts, { painted: ctx.rows[0] && ctx.rows[0].paint });
        ctx.ref = ctx.rows[0] && JSON.parse(await B.ev("JSON.stringify(" + READ + ")"));
        /* the contact starts on the hint's words, inside the stick's own zone */
        const at = JSON.parse(await B.ev(`JSON.stringify((() => { const el = document.getElementById('hint'), rg = document.createRange(); rg.selectNodeContents(el);
          const rs = [...rg.getClientRects()].filter(r => r.width > 0.5 && r.height > 0.5); const mx = Math.min(LAY.stickMaxX, innerWidth * 0.55) - 12, my = LAY.stickMinY + 12;
          let x = 70, y = innerHeight - 110; if (rs.length) { x = (Math.min(...rs.map(r => r.left)) + Math.max(...rs.map(r => r.right))) / 2; y = (Math.min(...rs.map(r => r.top)) + Math.max(...rs.map(r => r.bottom))) / 2; }
          return [Math.round(Math.max(30, Math.min(mx, x))), Math.round(Math.max(my, Math.min(innerHeight - 30, y)))]; })())`));
        const still = async () => { if (touch) await B.touch("touchMove", at[0], at[1]); else await B.ev("Object.assign(window.__T.input, { moveX: 0, moveY: 0 }); 1"); };
        /* walk to (x, z), one game step at a time: a touch drag points the way on this screen, the desktop's input is in the world's axes */
        const walkTo = async (x, z, tag) => {
          for (let k = 0; k < 400; k++) {
            const v = JSON.parse(await B.ev(`JSON.stringify((() => { const a = window.__T.project(g.p.x, 0, g.p.z), b = window.__T.project(${x}, 0, ${z}); const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
              const wx = ${x} - g.p.x, wz = ${z} - g.p.z, wd = Math.hypot(wx, wz) || 1; return [dx / d, dy / d, wx / wd, wz / wd, Math.hypot(wx, wz), g.ui || null]; })())`));
            if (v[5]) { menus.push(tag + ": " + v[5]); return false; }
            if (v[4] < 0.25) { reached.push(tag); return true; }
            if (touch) await B.touch("touchMove", at[0] + v[0] * 40, at[1] + v[1] * 40);
            else await B.ev("Object.assign(window.__T.input, { moveX: " + v[2] + ", moveY: " + v[3] + " }); 1");
            await rd(tag + " " + k, 1, { held: touch });
          }
          return false;
        };
        if (touch) await B.touch("touchStart", at[0], at[1]);
        for (let i = 0; i < 4; i++) await rd("pressed " + i, 1, { held: touch });
        for (const [k, [x, z]] of ROUTE.entries()) await walkTo(x, z, "out " + k);
        await still();
        for (let i = 0; i < 6; i++) await rd("held at the far left corner " + i, 1, { held: touch, shot: i === 5 ? "walk-far-" + sz : null });
        for (const [k, [x, z]] of [...ROUTE.slice(0, -1).reverse().entries()]) await walkTo(x, z, "back " + k);
        await walkTo(spawn[0], spawn[1], "back to the start");
        await still();
        for (let i = 0; i < 4; i++) await rd("back, held still " + i, 1, { held: touch });
        if (touch) await B.touch("touchEnd"); else await B.ev("Object.assign(window.__T.input, { moveX: 0, moveY: 0 }); 1");
        for (let i = 0; i < 4; i++) await rd("released " + i, 1, { held: false });
        if (touch) await B.touch("touchStart", at[0], at[1]);
        for (let i = 0; i < 6; i++) await rd("pressed again " + i, 1, { held: touch });
        if (touch) await B.touch("touchEnd");
        for (let i = 0; i < 4; i++) await rd("released again " + i, 1, { held: false });
        const seq = counts.join(">"), full = /3>2>1>0/.test(seq) && /0>1>2>3/.test(seq), walked = reached.length === ROUTE.length * 2 && menus.length === 0;
        record.runs.push({ scenario: "walk", size: sz, font: "noto", facts, why, touch, restarts, spawn, contactAt: at, counts: seq, reached, menus, held, moved, fit, rows: ctx.rows });
        check("T1-01", NAMED + "walk " + tz + ": one contact that never lifts walks the route through the crossroads and back (" + reached.length + " of " + ROUTE.length * 2 + " points, no menu opened); pad counts " + seq + " (3>2>1>0 and 0>1>2>3 required)",
          !why.length && ok && walked && full, { notEstablished: why, ok, restarts, seq, reached, menus });
        check("T1-01", NAMED + "walk " + tz + " (" + faceLine(facts) + "): every reading clean: the " + (touch ? "held stick never covers the hint, which stays shown with every word and its look" : "stick never shows (desktop), the hint stays shown") + "; no other fault (" + ctx.rows.length + " readings, " + held + " held, moved in " + moved + ", another width in " + fit + ")",
          !why.length && ctx.bad.length === 0 && B.errors.length === 0 && (touch || held === 0), { faults: ctx.bad.slice(0, 4), nBad: ctx.bad.length, errors: B.errors, held });
        await B.close();
      }
    }
    /* ============ dials: the chips keep their sizes and places while the hint moves across ============ */
    if (want("dials")) {
      const B = await boot(browser, Object.assign({ w: 568, h: 320 }, noto("noto")));
      await B.page.click('[data-lv="1"]');
      await B.page.locator("#cards > *").first().click();
      let ok = false;
      for (let i = 0; i < 24 && !(ok = await B.ev("!!secPuzzleHere('dials')")); i++) await B.ev("SEEN.clear(); localStorage.removeItem('bb_seen'); startGame(1); while (g.ui === 'pick') choose(0); 1");
      await B.step(245);
      await B.ev("runAuto(true); 1");
      await B.ev("(() => { const e = document.getElementById('hint'); e.textContent = " + JSON.stringify(LONG[0]) + "; e.classList.add('on'); return 1; })()");
      const ctx = Ctx("dials");
      const before = await reading(B, ctx, "before", 1, { held: false, settle: 500, paint: true });
      ctx.ref = before.h;
      const facts = await B.facts(), why = reasons(B.face, facts, { shown: before.h.on && before.h.shown, painted: before.row.paint });
      const chipRects = () => B.ev("JSON.stringify((g.secDialEls || []).filter(e => e.isConnected && e.style.display !== 'none').map(e => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.width, q.height].map(v => Math.round(v * 100) / 100); }))").then(JSON.parse);
      const pairs = [];
      for (const [x, y] of [[86, 186], [60, 240], [120, 150], [86, 216]]) {
        await B.touch("touchStart", x, y);
        const r = await reading(B, ctx, "held " + x + "," + y, 6, { held: true, shot: x === 86 && y === 186 ? "dials-held" : null });
        const withHint = await chipRects();
        await B.ev("document.getElementById('hint').classList.remove('on'); render(); 1");
        const noHint = await chipRects();
        await B.ev("document.getElementById('hint').classList.add('on'); render(); 1"); await B.page.waitForTimeout(500);
        pairs.push({ at: [x, y], hint: { tf: r.h.tf, width: r.h.width, lines: r.h.lines }, withHint, noHint, same: JSON.stringify(withHint) === JSON.stringify(noHint) });
        await B.touch("touchEnd");
        await reading(B, ctx, "released " + x + "," + y, 2, { held: false });
      }
      record.runs.push({ scenario: "dials", size: "568x320", font: STANDIN || "noto", facts, why, lines: before.h.lines, pairs, rows: ctx.rows });
      check("T1-01", NAMED + "dials 568x320" + (STANDIN ? "" : ", Noto Sans Bold") + ", the game's longest hint (" + before.h.lines + " lines): a dial crossroads; four held contacts, no fault (" + faceLine(facts) + ")", !why.length && ok && ctx.bad.length === 0 && B.errors.length === 0, { ok, faults: ctx.bad.slice(0, 4), nBad: ctx.bad.length, errors: B.errors });
      check("T1-01", NAMED + "dials: the chips' sizes and places with the hint moved are the same as with the hint hidden, at every contact (" + pairs.map((p) => p.withHint.length).join(",") + " chips in view)", pairs.every((p) => p.same && p.withHint.length > 0), pairs);
      await B.close();
    }
  } catch (e) { check("run", "could not finish: " + String((e && e.stack) || e).slice(0, 600), false, null); }
  await browser.close();
  for (const k of Object.keys(BROWSERS)) await BROWSERS[k].b.close();
  record.ended = new Date().toISOString(); record.checks = checks; record.notes = notes;
  fs.writeFileSync(path.join(OUT, "t1-hint-fit.json"), JSON.stringify(record, null, 1));
  const bad = checks.filter((c) => !c.ok).length;
  log("done: " + (checks.length - bad) + " passed, " + bad + " failed");
  process.exit(bad ? 1 : 0);
})();
