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
// Each held reading fails when: the hint is not shown, or its words, size, weight, colour, opacity or shadow differ from before the
// contact; its words leave the screen or touch the stick's base or knob, any other thumb control, the HUD, the network or vote line,
// a sign, a chip or (when moved) the hero; or the sign audit finds any other fault. Each release must put the hint back in its own
// place and width (no transform, no width, the same box as before the contact).
// Run: NODE_PATH=... CHROMIUM_PATH=... [BUILD=<index.html>] [ONLY=exact,fonts,grid,walk,dials] [WALK=568x320,...] node tests/rt/t1-hint-fit.cjs <outdir>
"use strict";
const fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const { AUDIT, faults } = require("./sign-audit.cjs");
const root = path.resolve(__dirname, "../..");
const OUT = process.argv[2] || "/tmp/rt-t1-hint-fit";
const ONLY = process.env.ONLY ? process.env.ONLY.split(",") : null;
const want = (k) => !ONLY || ONLY.includes(k);
fs.mkdirSync(OUT, { recursive: true });
const html = fs.readFileSync(process.env.BUILD || path.join(root, "index.html"));
const fontDir = (pkg) => path.join(path.dirname(require.resolve(pkg + "/package.json")), "files");
const FONTS = { noto: (w) => path.join(fontDir("@fontsource/noto-sans"), "noto-sans-latin-" + w + "-normal.woff2"), rubik: (w) => path.join(fontDir("@fontsource/rubik"), "rubik-latin-" + w + "-normal.woff2") };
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
  const rs = [...rg.getClientRects()].filter(q => q.width > 0.5 && q.height > 0.5), rows = [...new Set(rs.map(q => Math.round(q.top)))];
  const box = rs.length ? { l: Math.min(...rs.map(q => q.left)), t: Math.min(...rs.map(q => q.top)), r: Math.max(...rs.map(q => q.right)), b: Math.max(...rs.map(q => q.bottom)) } : null;
  const cs = getComputedStyle(el), on = (id) => { const e = document.getElementById(id); if (!e.classList.contains('on')) return null; const q = e.getBoundingClientRect(); return { l: q.left, t: q.top, r: q.right, b: q.bottom }; };
  let shownOpa = 1; for (let e = el; e && e !== document.documentElement; e = e.parentElement) { const c = getComputedStyle(e); if (c.display === 'none' || c.visibility === 'hidden') shownOpa = 0; shownOpa *= +c.opacity; }
  return { text: el.textContent, on: el.classList.contains('on'), shown: shownOpa > 0.05 && !!box, box, lines: rows.length, tf: el.style.transform || '', width: el.style.width || '',
    look: [cs.fontSize, cs.fontWeight, cs.fontFamily, cs.color, cs.textShadow, cs.letterSpacing, cs.lineHeight, cs.opacity].join(' | '),
    base: on('stickBase'), knob: on('stickKnob'), vw: innerWidth, vh: innerHeight };
})()`;
const ov = (a, b) => !!(a && b) && a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1;
const R2 = (b) => b && [b.l, b.t, b.r, b.b].map((v) => Math.round(v * 100) / 100);

async function boot(browser, o) {
  const ctx = await browser.newContext({ viewport: { width: o.w, height: o.h }, isMobile: o.touch !== false, hasTouch: o.touch !== false });
  const page = await ctx.newPage();
  const errors = []; page.on("pageerror", (e) => errors.push(e.message));
  const V = VARIANTS[o.font];
  await page.route("**/*", (r) => {
    const u = r.request().url();
    if (u === "http://localhost/") return r.fulfill({ body: html, contentType: "text/html" });
    if (u.includes("three.min.js")) return r.fulfill({ path: path.join(root, "lib/three.min.js") });
    if (V && u.startsWith("https://fonts.googleapis.com/css")) {
      const face = (st, w) => "@font-face{font-family:'Rubik';font-style:" + st + ";font-weight:" + w + ";font-display:swap;" + V.desc + "src:url(https://fonts.gstatic.com/t/" + w + ".woff2) format('woff2')}";
      return r.fulfill({ contentType: "text/css", body: [face("normal", 500), face("normal", 800), face("normal", 900), face("italic", 800), face("italic", 900)].join("\n") });
    }
    if (V && u.startsWith("https://fonts.gstatic.com/t/")) return r.fulfill({ path: V.file[+path.basename(u, ".woff2")], contentType: "font/woff2" });
    return r.abort();
  });
  await page.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => (f.name === "frame" ? 0 : raf(f)); });
  await page.goto("http://localhost/");
  await page.evaluate(() => document.fonts.ready);
  const ev = (c) => page.evaluate((x) => window.__T.ev(x), c);
  const step = (n) => page.evaluate((n) => { for (let i = 0; i < n; i++) window.__T.step(); }, n);
  const cdp = await ctx.newCDPSession(page);
  const touch = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  const fonts = async () => { await cdp.send("DOM.enable"); await cdp.send("CSS.enable"); const d = await cdp.send("DOM.getDocument"); const n = await cdp.send("DOM.querySelector", { nodeId: d.root.nodeId, selector: "#hint" }); return (await cdp.send("CSS.getPlatformFontsForNode", { nodeId: n.nodeId })).fonts.map((f) => f.postScriptName + (f.isCustomFont ? " (served)" : " (system)")); };
  return { ctx, page, errors, ev, step, touch, fonts, close: () => ctx.close() };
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
  const row = { tag, held, lines: h.lines, box: R2(h.box), base: R2(h.base), knob: R2(h.knob), tf: h.tf, width: h.width, hero: a.hb, faults: f };
  ctx.rows.push(row);
  if (f.length) ctx.bad.push(tag + ": " + f.join(" | "));
  if (o.shot) await B.page.screenshot({ path: path.join(OUT, o.shot + ".png") });
  return { h, a, row };
}
const Ctx = (name) => ({ name, rows: [], bad: [], sep: [], ref: null, ownOff: false });
/* the retest's contact: press (86,186), hold, far drag, back without lifting, release; press (86,170), release */
async function retestContact(B, ctx, sz, tagp, shots) {
  await B.touch("touchStart", 86, 186);
  let r = null;
  for (let i = 0; i < 6; i++) r = await reading(B, ctx, tagp + "press " + i, 1, { held: true, noGates: true, shot: shots && i === 5 ? "press-" + sz : null });
  const press = r;
  await B.touch("touchMove", 236, 146);
  for (let i = 0; i < 6; i++) await reading(B, ctx, tagp + "far " + i, 1, { held: true, noGates: true, shot: shots && i === 5 ? "far-" + sz : null });
  await B.touch("touchMove", 86, 216);
  for (let i = 0; i < 6; i++) r = await reading(B, ctx, tagp + "return " + i, 1, { held: true, noGates: true, shot: shots && i === 5 ? "return-" + sz : null });
  const ret = r;
  await B.touch("touchEnd");
  for (let i = 0; i < 3; i++) await reading(B, ctx, tagp + "release " + i, 1, { held: false, noGates: true, shot: shots && i === 2 ? "release-" + sz : null });
  await B.touch("touchStart", 86, 170);
  for (let i = 0; i < 4; i++) await reading(B, ctx, tagp + "higher press " + i, 1, { held: true, noGates: true, shot: shots && i === 3 ? "higher-" + sz : null });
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
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || process.env.CHROME_PATH, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  try {
    /* ============ exact: the retest's reproduction, four lines in Noto Sans Bold ============ */
    if (want("exact")) {
      const B = await boot(browser, { w: 568, h: 320, font: "noto" });
      const st = await toBarrage(B), fonts = await B.fonts();
      const ctx = Ctx("exact");
      const before = await reading(B, ctx, "before the contact", 1, { held: false, noGates: true, shot: "exact-before", settle: 500 });
      ctx.ref = before.h;
      const clock = JSON.parse(await B.ev("JSON.stringify((() => { const e = document.getElementById('goalClock'), rg = document.createRange(); rg.selectNodeContents(e); const rs = [...rg.getClientRects()].filter(q => q.height > 0.5); return rs.length ? Math.max(...rs.map(q => q.bottom)) : 0; })())"));
      const { press, ret } = await retestContact(B, ctx, "568x320-noto", "", true);
      const cond = condition(before.h, press, clock + 3);
      record.runs.push({ scenario: "exact", size: "568x320", font: "noto", fonts, state: st, condition: cond, rows: ctx.rows });
      check("T1-01", "exact: the room is Barrage Halls room 0 with its first hint, no menu, the banner gone", st.sc === "area" && st.area === "bullet" && st.room === 0 && !st.ui && !st.banner && /^Hold ATTACK to shoot/.test(st.hint), st);
      check("T1-01", "exact: the hint is drawn in Noto Sans Bold (" + fonts.join(", ") + ")", fonts.some((f) => /^NotoSans-Bold/.test(f)), fonts);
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
        const fonts = await B.fonts(), ctx = Ctx(name);
        ctx.ownOff = await B.ev("(() => { const e = document.getElementById('hint'), rg = document.createRange(); rg.selectNodeContents(e); return [...rg.getClientRects()].some(q => q.height > 0.5 && q.bottom > innerHeight); })()");
        const before = await reading(B, ctx, "before", 1, { held: false, noGates: true, settle: 500 });
        ctx.ref = before.h;
        const { press, ret } = await retestContact(B, ctx, "568x320-" + c.font.replace(/\W/g, "") + (c.text ? "-long" + (LONG.indexOf(c.text) + 1) : ""), "", false);
        const fit = ctx.rows.filter((r) => r.held && r.width).length;
        record.runs.push({ scenario: "fonts", size: "568x320", font: c.font, text: c.text || "(the room's own)", fonts, lines: before.h.lines, ownOff: ctx.ownOff, separate: ctx.sep, rows: ctx.rows });
        if (ctx.sep.length) log("note separate finding (not part of this repair): " + name + ": " + ctx.sep.length + " readings with no stick held where the hint's own place leaves the screen, e.g. " + ctx.sep[0]);
        check("T1-01", "fonts 568x320, " + name + " (" + fonts.join(", ") + "; " + before.h.lines + " lines): the retest's contact, no fault (" + ctx.rows.length + " readings, the hint laid out at another width in " + fit + ")" +
          (ctx.ownOff ? "; with no stick held its own place leaves the screen (" + ctx.sep.length + " readings): a separate finding, not counted here" : ""),
          ctx.bad.length === 0 && B.errors.length === 0 && press.h.text === before.h.text && ret.h.text === before.h.text, { faults: ctx.bad.slice(0, 4), nBad: ctx.bad.length, errors: B.errors });
        await B.close();
      }
    }
    /* ============ grid: constrained layouts, a press anywhere in the stick's zone ============ */
    if (want("grid")) {
      for (const [w, h] of [[568, 320], [640, 360], [667, 375], [740, 360], [320, 568], [360, 640], [375, 667]]) for (const font of ["noto", "noto+130"]) {
        const sz = w + "x" + h, B = await boot(browser, { w, h, font });
        await toBarrage(B);
        const ctx = Ctx("grid " + sz + " " + font);
        const before = await reading(B, ctx, "before", 1, { held: false, noGates: true, settle: 500 });
        ctx.ref = before.h;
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
        record.runs.push({ scenario: "grid", size: sz, font, lines: before.h.lines, rows: ctx.rows });
        check("T1-01", "grid " + sz + " " + font + " (" + before.h.lines + " lines): " + presses + " presses over the stick's zone, held, dragged and released, no fault (" + ctx.rows.length + " readings, moved in " + moved + ", another width in " + fit + ")",
          ctx.bad.length === 0 && B.errors.length === 0, { faults: ctx.bad.slice(0, 4), nBad: ctx.bad.length, errors: B.errors });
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
        const B = await boot(browser, { w, h, font: "noto", touch });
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
        await rd("before", 1, { held: false, settle: 500 });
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
        record.runs.push({ scenario: "walk", size: sz, font: "noto", touch, restarts, spawn, contactAt: at, counts: seq, reached, menus, held, moved, fit, rows: ctx.rows });
        check("T1-01", "walk " + tz + ": one contact that never lifts walks the route through the crossroads and back (" + reached.length + " of " + ROUTE.length * 2 + " points, no menu opened); pad counts " + seq + " (3>2>1>0 and 0>1>2>3 required)",
          ok && walked && full, { ok, restarts, seq, reached, menus });
        check("T1-01", "walk " + tz + ": every reading clean: the " + (touch ? "held stick never covers the hint, which stays shown with every word and its look" : "stick never shows (desktop), the hint stays shown") + "; no other fault (" + ctx.rows.length + " readings, " + held + " held, moved in " + moved + ", another width in " + fit + ")",
          ctx.bad.length === 0 && B.errors.length === 0 && (touch || held === 0), { faults: ctx.bad.slice(0, 4), nBad: ctx.bad.length, errors: B.errors, held });
        await B.close();
      }
    }
    /* ============ dials: the chips keep their sizes and places while the hint moves across ============ */
    if (want("dials")) {
      const B = await boot(browser, { w: 568, h: 320, font: "noto" });
      await B.page.click('[data-lv="1"]');
      await B.page.locator("#cards > *").first().click();
      let ok = false;
      for (let i = 0; i < 24 && !(ok = await B.ev("!!secPuzzleHere('dials')")); i++) await B.ev("SEEN.clear(); localStorage.removeItem('bb_seen'); startGame(1); while (g.ui === 'pick') choose(0); 1");
      await B.step(245);
      await B.ev("runAuto(true); 1");
      await B.ev("(() => { const e = document.getElementById('hint'); e.textContent = " + JSON.stringify(LONG[0]) + "; e.classList.add('on'); return 1; })()");
      const ctx = Ctx("dials");
      const before = await reading(B, ctx, "before", 1, { held: false, settle: 500 });
      ctx.ref = before.h;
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
      record.runs.push({ scenario: "dials", size: "568x320", font: "noto", lines: before.h.lines, pairs, rows: ctx.rows });
      check("T1-01", "dials 568x320, Noto Sans Bold, the game's longest hint (" + before.h.lines + " lines): a dial crossroads; four held contacts, no fault", ok && ctx.bad.length === 0 && B.errors.length === 0, { ok, faults: ctx.bad.slice(0, 4), nBad: ctx.bad.length, errors: B.errors });
      check("T1-01", "dials: the chips' sizes and places with the hint moved are the same as with the hint hidden, at every contact (" + pairs.map((p) => p.withHint.length).join(",") + " chips in view)", pairs.every((p) => p.same && p.withHint.length > 0), pairs);
      await B.close();
    }
  } catch (e) { check("run", "could not finish: " + String((e && e.stack) || e).slice(0, 600), false, null); }
  await browser.close();
  record.ended = new Date().toISOString(); record.checks = checks; record.notes = notes;
  fs.writeFileSync(path.join(OUT, "t1-hint-fit.json"), JSON.stringify(record, null, 1));
  const bad = checks.filter((c) => !c.ok).length;
  log("done: " + (checks.length - bad) + " passed, " + bad + " failed");
  process.exit(bad ? 1 : 0);
})();
