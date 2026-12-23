// Testing 1 Round 4, T1-01: the hint and the held stick, in real Chromium with WebGL (tests/rt/lab.cjs), with real touch contacts
// (Chrome DevTools touch events into the game's own touch handler: press, hold, drag, a drag far enough to move the stick's base,
// release and a fresh press), at all six sizes: 320x568, 375x667, 390x844, 568x320 and 844x390 as touch phones and 1280x800 as a
// desktop (no thumb controls: the same walks by the game's own input, and the stick must never show).
// Every reading is tests/rt/sign-audit.cjs (independent of the game's layout code). A reading fails on any of its faults (overlaps,
// hero, HUD, the hint, vote and network lines over the thumb controls or each other, off screen, cut off, gates), and also when the
// hint was showing before the contact and is not shown while the stick is held (the hint must move, never vanish).
// Scenarios (aids labelled in the run's record):
//   dials     a fresh profile's Map run whose opening crossroads hosts the three dials (aid: started again until it does, first-visit
//             tips reset as on a fresh profile). Contact 1 on the hint's words: hold, a short drag, a far drag (the base follows),
//             back, release. Contact 2, never lifted: steer onto each pad in turn (each must turn), then up the aisle and left (the pads
//             leave the view), then back down to the start (they come back); the pad counts seen are recorded. Contact 3: a fresh
//             press low on the left, held, released.
//   gates     the same crossroads, one contact per gate: steer toward the gate, stopping short of it, release
//             Round 8: any menu on the way, also one no reading met, a step past the line short of a gate, or a stop off the mark fails the walk
//   controls  the same walk with the shop opened on the way, with the hero put 1.0857 past the mark, and with a stick that is not let go: each
//             must be failed for that
//   resume    reload and Resume: a contact on the hint's place, held, steered a little, released
//   services  a test route's Break Room, Utility Closet and R&D hubs (aid: the route is the test's): a contact held while steering
//             toward the mat (stopping short of it) and back
//   room      a gameplay hint: Barrage Halls with its first room hint showing (aid: the first-visit tips reset, the hero given health
//             the room cannot take); a contact on the hint's words, held, dragged far, released, while the hint shows
// The shared co-op votes are read with a held contact on both screens in tests/rt/t1-signs.cjs (coop).
// Run: NODE_PATH=... CHROMIUM_PATH=... [BUILD=<index.html>] [SZ=568x320,...] [ONLY=dials,...] node tests/rt/t1-hint-stick.cjs <outdir> [commit]
"use strict";
const { lab, sleep } = require("./lab.cjs");
const { AUDIT, faults } = require("./sign-audit.cjs");
const { FLAT_ON } = require("./flat-aid.cjs");
const { frameTime, gameMs, throttle } = require("../frame-time.cjs");
const Steer = require("../steer.cjs");
const OUT = process.argv[2] || "/tmp/rt-t1-hint-stick", COMMIT = process.argv[3] || null;
const SIZES = process.env.SZ ? process.env.SZ.split(",").map((x) => x.split("x").map(Number)) : [[320, 568], [375, 667], [390, 844], [568, 320], [844, 390], [1280, 800]];
const ONLY = process.env.ONLY ? process.env.ONLY.split(",") : null;
const want = (k) => !ONLY || ONLY.includes(k);

(async () => {
  const L = await lab({ out: OUT, commit: COMMIT });
  const { check, note, J, ev, until, shot } = L;
  const frames = (P, n = 2) => P.evaluate((k) => new Promise((res) => { const f = () => (k-- <= 0 ? res(1) : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
  const Bag = () => ({ n: 0, bad: [], held: 0, hintHeld: 0, moved: 0, counts: [] });
  /* one reading: the sign audit's faults, plus the hint shown while held whenever it was shown when the contact began */
  const read = async (P, bag, tag, o = {}) => {
    await frames(P, o.frames || 1);
    const r = await J(P, AUDIT);
    if (o.menuEnds && (r.state.menu.length || r.state.ui)) { r.menuHit = true; return r; }
    const f = faults(r, { noGates: !!o.noGates });
    if (r.state.menu.length || r.state.ui) f.push("a menu is open over the screen: " + JSON.stringify(r.state));
    const held = r.hudNames.includes("stick");
    if (held) { bag.held++; if (r.hint) bag.hintHeld++; }
    if (held && o.hintWas && !r.hint) f.push("the hint was showing when the contact began and is not shown while the stick is held");
    if (held && r.hint && (await J(P, "document.getElementById('hint').style.transform || ''"))) bag.moved++;
    const c = r.chips.filter((x) => x.size > 0).length; if (r.dials && bag.counts[bag.counts.length - 1] !== c) bag.counts.push(c);
    if (r.chips.some((x) => x.size > 0 && (x.txt !== x.want || x.size < 16 || x.size > 26))) f.push("a dial chip is wrong: " + JSON.stringify(r.chips));
    bag.n++;
    if (f.length) bag.bad.push(tag + ": " + f.join(" | "));
    return r;
  };
  const verdict = (id, name, bag, extra = true, info = {}) => check(id, name + " (" + bag.n + " readings, " + bag.held + " with the stick held, " + bag.hintHeld + " of them with the hint showing)",
    bag.n > 0 && bag.bad.length === 0 && extra, Object.assign({ faults: bag.bad.slice(0, 4), nBad: bag.bad.length }, info));
  const hub = async (P) => until(async () => { const s = await J(P, "({ sc: g.scene, ui: g.ui, tr: g.trans })"); return s.sc === "hub" && !s.ui && s.tr <= 0; }, 30000, "hub");
  const home = (P) => J(P, "({ x: g.p.x, z: g.p.z })");
  const toMapHub = async (P, puzzle, fresh) => {
    for (let t = 0; t < 24; t++) {
      if (fresh) await ev(P, "(() => { SEEN.clear(); localStorage.removeItem('bb_seen'); return 1; })()");
      await ev(P, "localStorage.setItem('bbi_route','map'); startGame(1); 1");
      await until(async () => (await J(P, "g.ui")) === "pick", 20000, "opening pick");
      await ev(P, "choose(0); 1");
      await until(async () => (await J(P, "g.scene")) === "hub", 30000, "opening crossroads");
      if (!puzzle || (await J(P, "!!secPuzzleHere('" + puzzle + "')"))) return t;
    }
    return -1;
  };
  async function closeMenu(P) { await ev(P, "(() => { const u = g.ui; if (u === 'shop') leaveShop(); else if (u === 'break') leaveBreak(); else if (u === 'rnd') leaveRnd(); else if (u === 'lounge') leaveLounge(); else if (u === 'mys') leaveMystery(); else if (u === 'pf') pfClose(); return 1; })()"); await sleep(150); }

  /* ---------- the contact: real touch events (Chrome DevTools), or on the desktop the game's own input ---------- */
  function Contact(P, touch) {
    let cdp = null, base = null, on = false;
    const send = async (type, x, y) => { if (!cdp) cdp = await P.context().newCDPSession(P); await cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] }); };
    /* where a contact on the hint's words starts: the middle of the words, inside the stick's own zone (left part, below the top) */
    const spot = async (prefer) => J(P, `(() => { const VW = innerWidth, VH = innerHeight, el = document.getElementById('hint'), rg = document.createRange(); rg.selectNodeContents(el);
      /* Round 6: a line reported with a width but no height (the retest's machine Roboto Bold) still locates the words: across its width,
         down the hint's own box; words with no box at all, the hint's own box (the old picker found no hint there and pressed elsewhere) */
      const eb = el.getBoundingClientRect(), all = [...rg.getClientRects()].filter(r => r.width > 0.5);
      let rs = all.map(r => r.height > 0.5 ? r : { left: r.left, right: r.right, top: eb.top, bottom: eb.bottom });
      if (!rs.length && /\S/.test(el.textContent) && eb.width > 0.5 && eb.height > 0.5) rs = [{ left: eb.left, right: eb.right, top: eb.top, bottom: eb.bottom }];
      const lit = el.classList.contains('on'), on = lit && rs.length > 0;
      const mx = Math.min(LAY.stickMaxX, VW * 0.55) - 12, my = LAY.stickMinY + 12;
      let x = ${prefer === "low" ? "Math.min(70, mx)" : "70"}, y = ${prefer === "low" ? "VH - 110" : "VH - 110"};
      if (on && '${prefer}' !== 'low') { const l = Math.min(...rs.map(r => r.left)), r2 = Math.max(...rs.map(r => r.right)), t = Math.min(...rs.map(r => r.top)), b = Math.max(...rs.map(r => r.bottom)); x = (l + r2) / 2; y = (t + b) / 2; }
      x = Math.max(30, Math.min(mx, x)); y = Math.max(my, Math.min(VH - 30, y));
      return { x: Math.round(x), y: Math.round(y), hint: on, lit, flat: all.filter(r => !(r.height > 0.5)).length }; })()`);
    return {
      async down(prefer) { const s = await spot(prefer); base = { x: s.x, y: s.y }; on = true; if (touch) await send("touchStart", s.x, s.y); return s; },
      async to(dx, dy) { if (!on) return; if (touch) await send("touchMove", base.x + dx, base.y + dy); else await P.evaluate((o) => Object.assign(window.__T.input, o), { moveX: Math.max(-1, Math.min(1, dx / 40)), moveY: Math.max(-1, Math.min(1, dy / 40)) }); },
      async up() { if (!on) return; on = false; if (touch) await send("touchEnd"); else await P.evaluate(() => Object.assign(window.__T.input, { moveX: 0, moveY: 0 })); },
      /* steer the hero toward (x, z) with the contact held: the drag points the way the hero must go on this screen.
         Round 8: every decision reads place, distance, direction, clock and any menu in one call, the pace is remembered for the page
         (tests/steer.cjs), the last stretch is walked in pushes of one drawn frame, and arriving means standing still there: the stick is let
         go, the hero comes to rest, and the walk goes on if that is not the mark. Returns { ok, why, d }.
         o.short: the line short of a gate no drawn frame may see the hero past (watch, below); o.menuFault: any menu on the way is a fault,
         kept with its state and a picture, never a leg that just ends early; without it (service mats, dial walks) a menu ends the leg */
      async steer(bag, tag, x, z, o = {}) {
        const pc = P.pace = P.pace || Steer.pace(), t0 = Date.now(), limit = o.ms || 9000, tries = o.tries || 30;
        const look = () => J(P, `(() => { const a = window.__T.project(g.p.x, 0, g.p.z), b = window.__T.project(${x}, 0, ${z}), dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, wx = ${x} - g.p.x, wz = ${z} - g.p.z, w = Math.hypot(wx, wz);
          return { x: g.p.x, z: g.p.z, t: g.t, sc: g.scene, tr: g.trans > 0, ui: g.ui || null, v: Math.hypot(g.p.vx || 0, g.p.vz || 0), d: w, sx: dx / d, sy: dy / d, wx: wx / (w || 1), wz: wz / (w || 1) }; })()`);
        const crossed = async (v) => { if (o.short === undefined) return false; const w = await J(P, "window.__walk ? { deep: window.__walk.deep, left: window.__walk.left } : null"); if (v.sc === "hub" && !v.tr && v.z >= o.short && !(w && (w.left || w.deep < o.short))) return false;
          bag.bad.push(tag + ": the walk did not stop short of the gate " + JSON.stringify({ at: [v.x, v.z, v.sc, v.tr], watch: w })); return true; };
        const menu = async (state) => {
          await this.to(0, 0); bag.menus = (bag.menus | 0) + 1;
          if (o.menuFault) { const name = "hs-menu-" + (bag.menuShots = (bag.menuShots | 0) + 1) + "-" + (o.shotTag || ""); await shot(P, name); const st = await J(P, "({ ui: g.ui || null, scene: g.scene, area: g.area || null, x: g.p.x, z: g.p.z, t: g.t, gold: g.gold })");
            (bag.menuLog = bag.menuLog || []).push({ tag, read: state, game: st, shot: name + ".png" }); bag.bad.push(tag + ": a menu opened during the measured approach: " + JSON.stringify(st) + " (picture " + name + ".png)"); }
          await closeMenu(P); return { ok: false, why: "menu" };
        };
        let was = null, last = null, rests = 0;
        for (let n = 0; Date.now() - t0 < limit || (n < tries && Date.now() - t0 < 180000); n++) {
          const v = await look(); if (o.trace) o.trace.push([Math.round(v.x * 1000) / 1000, Math.round(v.z * 1000) / 1000, Math.round(v.t * 1000) / 1000, last && last.k, last && last.push]);
          if (was && last) Steer.seen(pc, v.t - was.t, Math.hypot(v.x - was.x, v.z - was.z), last.k, last.push); was = v;
          bag.pace = Math.max(bag.pace || 0, Math.round(pc.dt * 100) / 100);
          if (v.ui) return menu({ ui: v.ui });
          if (await crossed(v)) { await this.to(0, 0); return { ok: false, why: "crossed", d: v.d }; }
          if (v.d < (o.near || 0.25)) {
            /* let go, come to rest, and look again */
            await this.to(0, 0); let r = v; for (let i = 0; i < 40; i++) { await frames(P, 1); r = await look(); if (r.v < 0.05) break; }
            if (r.ui) return menu({ ui: r.ui }); if (await crossed(r)) return { ok: false, why: "crossed", d: r.d };
            if (r.d < (o.near || 0.25) + 0.1 || ++rests > 6) return { ok: r.d < (o.near || 0.25) + 0.1, why: r.d < (o.near || 0.25) + 0.1 ? null : "will not rest on the mark", d: r.d };
            bag.again = (bag.again | 0) + 1; was = null; continue;
          }
          const c = last = Steer.decide(pc, v.d), dx = (touch ? v.sx : v.wx) * 40 * c.k, dy = (touch ? v.sy : v.wz) * 40 * c.k;
          if (!c.push) await this.to(dx, dy);
          else if (touch) { await this.to(dx, dy); await frames(P, 1); await this.to(0, 0); }
          else await P.evaluate(([mx, my]) => new Promise((res) => { const I = window.__T.input; I.moveX = mx; I.moveY = my; requestAnimationFrame(() => requestAnimationFrame(() => { I.moveX = 0; I.moveY = 0; res(1); })); }), [Math.max(-1, Math.min(1, dx / 40)), Math.max(-1, Math.min(1, dy / 40))]);
          const r = await read(P, bag, tag, Object.assign({ menuEnds: true }, o));
          if (r.menuHit) return menu(r.state);
          if (o.until && (await J(P, o.until))) { await this.to(0, 0); return { ok: true, why: "until" }; }
        }
        await this.to(0, 0); const e = await look();
        return { ok: false, why: "out of time", d: e.d };
      },
      get base() { return base; },
    };
  }

  /* every drawn frame of the walk: the furthest the hero went toward the gates, whether the crossroads was left, and every menu, also one that
     opens and closes between two readings */
  const WATCH = `(() => { const W0 = window.__walk = { on: true, deep: 99, left: null, menus: [], frames: 0 }; let ui = null; const see = () => { if (!W0.on) return; W0.frames++; W0.deep = Math.min(W0.deep, g.p.z); if (!W0.left && (g.scene !== 'hub' || g.trans > 0)) W0.left = [g.scene, g.area || null, g.p.x, g.p.z];
    if (g.ui && g.ui !== ui) W0.menus.push({ ui: g.ui, x: g.p.x, z: g.p.z, t: g.t }); ui = g.ui || null; requestAnimationFrame(see); }; see(); return 1; })()`;
  /* the walk to each gate of the crossroads, one contact per gate, stopping short. o.only: that gate alone; o.inject, o.after, o.stuck: the controls */
  async function walkGates(P, C, sz, spawn, o) {
    const ga = Bag(), stops = [], traces = [], gates = (await J(P, "(g.doors || []).map(d => ({ n: d.kind + (d.stop !== undefined ? d.stop : ''), x: d.x, z: -D + 1.6 }))")).filter((t, i) => o.only === undefined || i === o.only);
    const slowest = (await frameTime(P)).max; let deepest = 99, watched = 0;
    for (const t of gates) {
      await ev(P, WATCH);
      const s = await C.down(), trace = [], line = t.z - 1.2, so = { hintWas: s.hint, ms: 12000 + 20 * slowest, short: line, tries: 60, menuFault: true, shotTag: (o.tag ? o.tag + "-" : "") + sz, trace };
      const legs = [["up the aisle toward gate " + t.n, 0, -2.0, 0.5], ["toward gate " + t.n, t.x, t.z, 0.25]];
      /* Round 7: up the aisle first. Straight from the start to the right-hand gate a thumb drag brushed the shop's mat, the shop opened and
         the walk ended there: at three phone sizes that gate had never been reached, and the old reading passed all the same */
      for (const [tag, x, z, near] of legs) {
        if (o.inject && tag.startsWith(o.inject.leg)) { await C.to(0, 0); await ev(P, o.inject.code); if (o.inject.wait) await frames(P, o.inject.wait); }
        if (o.stuck && tag.startsWith("toward")) {   /* no decisions at all until the hero is through, or as far as the walls let it */
          await C.to(0, -40); for (let i = 0; i < 90 && !(await J(P, "window.__walk.left || window.__walk.deep < " + line)); i++) await frames(P, 1);
        }
        const r = await C.steer(ga, tag, x, z, Object.assign({ near }, so));
        if (!r.ok) { ga.bad.push(tag + ": the mark was not reached (" + r.why + ")" + (r.d === undefined ? "" : ", " + Math.round(r.d * 100) / 100 + " away")); break; }
      }
      if (o.after) { await ev(P, typeof o.after === "function" ? o.after(t) : o.after); await frames(P, 2); }
      for (let i = 0; i < 3 && (await J(P, "!g.ui && g.scene === 'hub' && !(g.trans > 0)")); i++) await read(P, ga, "held short of gate " + t.n, { hintWas: s.hint });
      /* the reading counts only when the hero really stands short of this gate, in the crossroads */
      const st = await J(P, "({ sc: g.scene, ui: g.ui, d: Math.hypot(g.p.x - (" + t.x + "), g.p.z - (" + t.z + ")), z: g.p.z })");
      stops.push([t.n, Math.round(st.d * 100) / 100]);
      if (st.sc !== "hub" || st.ui || st.d > 0.9) ga.bad.push("gate " + t.n + ": the hero is not standing short of it: " + JSON.stringify(st));
      await C.up(); await sleep(250);
      const w = await J(P, "(() => { const w = window.__walk; w.on = false; return w; })()"); deepest = Math.min(deepest, w.deep); watched += w.frames; traces.push({ gate: t.n, watch: w, trace });
      if (w.menus.length) { ga.bad.push("gate " + t.n + ": " + w.menus.length + " menu(s) seen by the page during the approach: " + JSON.stringify(w.menus)); ga.menus = Math.max(ga.menus | 0, w.menus.length); }
      if (w.left || w.deep < line) { if (!ga.bad.some((x) => /did not stop short/.test(x))) ga.bad.push("gate " + t.n + ": the walk did not stop short of the gate " + JSON.stringify(w)); }
      if (await J(P, "g.scene === 'hub' && !(g.trans > 0) && !g.ui")) await read(P, ga, "released short of gate " + t.n);
      else { await closeMenu(P); if (!(await J(P, "g.scene === 'hub' && !(g.trans > 0)"))) await toMapHub(P, "dials", true).then(() => until(async () => (await J(P, "!(g.bannerT > 0) && !g.ui && !(g.trans > 0)")), gameMs({ max: slowest }, 15000), "back in the crossroads")); }
      await ev(P, `(() => { g.p.x = ${spawn.x}; g.p.z = ${spawn.z}; g.p.vx = g.p.vz = 0; return 1; })()`); await sleep(300);
    }
    if (!watched) ga.bad.push("the page's own watch saw no frame");
    return { ga, stops, traces, gates: gates.length, slowest, deepest: Math.round(deepest * 100) / 100, ok: gates.length > 0 && stops.length === gates.length };
  }

  try {
    for (const [w, h] of SIZES) {
      const touch = w < 1000, sz = w + "x" + h, tz = sz + (touch ? " touch" : " desktop");
      /* ================= dials, gates, resume ================= */
      if (want("dials") || want("gates") || want("resume") || want("controls")) {
        L.section("Dial crossroads with a held contact, " + tz);
        L.aid("a fresh Map run is started again until its opening crossroads hosts the three dials; the first-visit tips are reset before each restart, as on a fresh profile");
        const P = await L.client("hs-dials-" + sz, { viewport: { width: w, height: h }, touch });
        if (await throttle(P)) L.aid("a slow machine stood in for: SLOW=" + (process.env.SLOW || "") + " FRAME_MS=" + (process.env.FRAME_MS || ""));
        const tries = await toMapHub(P, "dials", true);
        await until(async () => (await J(P, "!(g.bannerT > 0) && !g.ui && !(g.trans > 0)")), gameMs(await frameTime(P), 15000), "the arrival banner gone");
        await sleep(600);
        const C = Contact(P, touch);
        const tdh = await J(P, "document.documentElement.classList.contains('touch')");
        check("T1-01", tz + ": the screen is what was asked for (touch controls on a phone, none on the desktop) and the hub hosts the dials", tdh === touch && tries >= 0, { touch: tdh, tries });
        const spawn = await home(P);
        if (want("dials")) {
          /* contact 1: on the hint's words: hold, short drag, far drag (the base follows), back, release */
          const c1 = Bag();
          const s1 = await C.down();
          const homeTop = await J(P, "document.getElementById('hint').getBoundingClientRect().top");
          for (let i = 0; i < 6; i++) await read(P, c1, "contact 1 hold " + i, { hintWas: s1.hint });
          await C.to(18, -10); for (let i = 0; i < 4; i++) await read(P, c1, "contact 1 short drag " + i, { hintWas: s1.hint });
          await C.to(150, -70); for (let i = 0; i < 4; i++) await read(P, c1, "contact 1 far drag " + i, { hintWas: s1.hint });
          await shot(P, "hs-contact1-far-" + sz);
          await C.to(0, 0); for (let i = 0; i < 3; i++) await read(P, c1, "contact 1 back " + i, { hintWas: s1.hint });
          await C.up(); await sleep(350);
          const rel = await read(P, c1, "contact 1 released");
          const topAfter = await J(P, "document.getElementById('hint').getBoundingClientRect().top");
          const stickNow = await J(P, "document.getElementById('stickBase').classList.contains('on')");
          check("T1-01", tz + ": released, the stick goes and the hint is back in its own place", !stickNow && (!s1.hint || Math.abs(topAfter - homeTop) < 1 || !(await J(P, "!!document.getElementById('hint').style.transform"))), { homeTop, topAfter, stickNow, hint: rel.hint });
          await C.up(); await ev(P, `(() => { g.p.x = ${spawn.x}; g.p.z = ${spawn.z}; g.p.vx = g.p.vz = 0; return 1; })()`); await sleep(300);
          /* Round 6: a contact meant for the hint's words must have found them whenever the hint was lit (no vacuous pass) */
          verdict("T1-01", tz + " contact 1 on the hint: hold, short drag, far drag (the base moves), back, release: the held stick never covers the hint, which stays shown; no other fault", c1, !s1.lit || s1.hint, { started: s1 });
          /* contact 2, never lifted: each pad in turn, then up the aisle and left until the pads leave the view, then back to the start */
          const c2 = Bag();
          const s2 = await C.down();
          let turned = true;
          for (let k = 0; k < 3; k++) {
            /* the dial turns as the hero steps onto its pad: the steer stops the moment it turns (a symbol that turned twice on the way
               would read as unchanged), then the stick is let go with the contact still down */
            const before = await J(P, "g.route.sp.dials[" + k + "]"), pad = await J(P, "SEC_DIALS[" + k + "]");
            const chg = "g.route.sp.dials[" + k + "] !== " + before + " || secOpen('dials')";
            let ok = false;
            /* a steer that ran out of time short of the pad (a loaded test machine) steps off and onto it again, at most twice; kept in the record */
            for (let a = 0; a < 3 && !ok; a++) {
              if (a) { c2.retries = (c2.retries | 0) + 1; await C.steer(c2, "contact 2 off dial " + k, pad[0], pad[1] + 1.0, { hintWas: s2.hint, ms: 6000 }); }
              await C.steer(c2, "contact 2 to dial " + k, pad[0], pad[1], { hintWas: s2.hint, near: 0.1, until: chg, ms: 15000 });
              ok = await until(async () => !!(await J(P, chg)), 4000, "dial " + k + " turns").then(() => true, () => false);
            }
            await read(P, c2, "contact 2 on dial " + k, { hintWas: s2.hint });
            if (!ok) turned = false;
            if (k === 1) await shot(P, "hs-contact2-dial-" + sz);
          }
          /* Round 8: back to the middle first. Straight from the third pad the walk brushed the shop's mat, the shop opened and took the thumb off
             the stick, and the rest was read with nothing held (7 of 74 readings, and the check passed). Held readings are now required below */
          await C.steer(c2, "contact 2 back to the middle", 0, 4.4, { hintWas: s2.hint, near: 0.5, ms: 12000 });
          await C.steer(c2, "contact 2 up the aisle", 0, -4.0, { hintWas: s2.hint, ms: 12000 });
          await C.steer(c2, "contact 2 left", -3.2, -4.0, { hintWas: s2.hint, ms: 8000 });
          for (let i = 0; i < 6; i++) await read(P, c2, "contact 2 held at the left " + i, { hintWas: s2.hint });
          await shot(P, "hs-contact2-left-" + sz);
          await C.steer(c2, "contact 2 back down", spawn.x, spawn.z, { hintWas: s2.hint, ms: 14000 });
          await C.up(); await sleep(300); await read(P, c2, "contact 2 released");
          const after = await J(P, AUDIT);
          check("T1-01", tz + ": each dial turns when the hero is steered onto it with a held contact, and its chip shows the new symbol (never the code)", turned && after.chips.every((c) => c.txt === c.want), { chips: after.chips });
          verdict("T1-01", tz + " contact 2 never lifted: onto each pad, up the aisle and left as the pads leave the view, back down as they return: the held stick never covers the hint, which stays shown; no other fault", c2, !touch || (c2.held >= 30 && c2.held >= c2.n - 2 && !c2.menus), { menus: c2.menus | 0, padCounts: c2.counts.join(">"), moved: c2.moved });
          note(tz + " pad counts seen during contact 2", { counts: c2.counts.join(">"), hintMovedReadings: c2.moved, heldReadings: c2.held, padRetries: c2.retries | 0 });
          /* contact 3: a fresh press low on the left */
          const c3 = Bag();
          const s3 = await C.down("low");
          for (let i = 0; i < 5; i++) await read(P, c3, "contact 3 hold " + i, { hintWas: s3.hint });
          await C.to(-20, 30); for (let i = 0; i < 3; i++) await read(P, c3, "contact 3 drag " + i, { hintWas: s3.hint });
          await C.up(); await sleep(300); await read(P, c3, "contact 3 released");
          await ev(P, `(() => { g.p.x = ${spawn.x}; g.p.z = ${spawn.z}; g.p.vx = g.p.vz = 0; return 1; })()`); await sleep(300);
          verdict("T1-01", tz + " contact 3, pressed again low on the left: hold, drag, release, no fault", c3, true, { started: s3 });
          if (!touch) check("T1-01", tz + ": no thumb control shows on the desktop through any contact", c1.held + c2.held + c3.held === 0, { held: [c1.held, c2.held, c3.held] });
        }
        if (want("gates")) {
          const g0 = await walkGates(P, C, sz, spawn, {});
          await shot(P, "hs-gates-" + sz);
          verdict("T1-01/T1-02", tz + " a held contact steering toward each gate (stopping short): every gate shown, hint clear of the stick, no menu, no other fault", g0.ga, g0.ok, { gates: g0.gates, stops: g0.stops, menus: g0.ga.menuLog || [] });
          note(tz + " stops short of each gate", { distanceFromMark: g0.stops, gameSecondsBetweenDecisions: g0.ga.pace, slowestFrameMs: g0.slowest, walkedAgain: g0.ga.again | 0, deepest: g0.deepest, menus: g0.ga.menus | 0 });
          L.out.walks = (L.out.walks || []).concat({ size: sz, frameMs: process.env.FRAME_MS || null, stops: g0.stops, traces: g0.traces, menus: g0.ga.menuLog || [], faults: g0.ga.bad });
        }
        /* Round 8, permanent negative controls: the same walk with one thing done to it. Each must fail, for that reason and no other */
        if (want("controls")) {
          const run = async (name, o, why) => { const c = await walkGates(P, C, sz, spawn, Object.assign({ tag: name.replace(/\W+/g, "-") }, o)), other = c.ga.bad.filter((x) => !why.some((w) => w.test(x)));
            L.out.walks = (L.out.walks || []).concat({ size: sz, control: name, stops: c.stops, menus: c.ga.menuLog || [], faults: c.ga.bad, traces: c.traces });
            check("T1-01/T1-02", tz + " control, " + name + ": the walk is failed for it (" + c.ga.bad.filter((x) => why.some((w) => w.test(x))).length + " faults, stops " + JSON.stringify(c.stops) + ")", !(c.ok && c.ga.bad.length === 0) && c.ga.bad.length > 0 && other.length === 0 && (!o.menu || (c.ga.menuLog || []).some((m) => m.game.ui === o.menu && m.shot)), { ok: c.ok, faults: c.ga.bad.slice(0, 4), other: other.slice(0, 3), menus: c.ga.menuLog }); };
          await run("the shop opened once on the way up the aisle", { only: 1, menu: "shop", inject: { leg: "up the aisle", at: 1, code: "openShop(); 1" } }, [/a menu opened during the measured approach: \{"ui":"shop"/, /menu\(s\) seen by the page/, /not reached \(menu\)/, /not standing short of it/]);
          await run("the shop opened and closed again between two readings", { only: 1, inject: { leg: "toward gate", at: 1, code: "openShop(); requestAnimationFrame(() => requestAnimationFrame(() => { if (g.ui === 'shop') leaveShop(); })); 1", wait: 4 } }, /* on a phone the screen that opened took the thumb off the stick, so the held contact walks no further: out of time */ [/menu\(s\) seen by the page/, /not reached \(out of time\)/, /a menu opened during the measured approach/, /not reached \(menu\)/, /not standing short of it/]);
          await run("the hero 1.0857 past the mark when the walk ends (the retest's own stop)", { only: 1, after: (t) => `g.p.x = ${t.x}; g.p.z = ${t.z} - 1.0857; g.p.vx = g.p.vz = 0; 1` }, [/not standing short of it/]);
          await run("a thumb that does not let go: full stick held from the aisle on", { only: 1, stuck: true }, [/did not stop short of the gate/, /not standing short of it/, /not reached \(crossed\)/, /menu\(s\) seen by the page/, /a menu opened during/]);
        }
        if (want("resume")) {
          await C.up(); await L.reload(P); await sleep(800);
          const can = await J(P, "!document.getElementById('resumeRunBtn').hidden");
          if (can) {
            await P.click("#resumeRunBtn"); await hub(P);
            await until(async () => (await J(P, "!(g.bannerT > 0) && !g.ui && !(g.trans > 0)")), gameMs(await frameTime(P), 15000), "the banner gone after Resume").catch(() => {});
            await sleep(500);
            const rs = Bag(), C2 = Contact(P, touch), sp2 = await home(P);
            const s = await C2.down();
            for (let i = 0; i < 5; i++) await read(P, rs, "resumed hold " + i, { hintWas: s.hint });
            await C2.steer(rs, "resumed walk", sp2.x, sp2.z - 2.0, { hintWas: s.hint, ms: 5000 });
            await C2.up(); await sleep(250);
            /* a walk that ends on a service's mat opens its screen (counted apart, as in tests/rt/t1-signs.cjs) */
            if ((await read(P, rs, "resumed released", { menuEnds: true })).menuHit) { rs.menus = (rs.menus | 0) + 1; await closeMenu(P); }
            await shot(P, "hs-resumed-" + sz);
            verdict("T1-01", tz + " a returning saved run (reload, Resume): a held contact on the hint's place, steered and released, no fault", rs, true, { hint: s.hint });
          } else check("T1-01", tz + ": a saved run offers Resume after a reload", false, null);
        }
        await L.closePage(P);
      }
      /* ================= service hubs ================= */
      if (want("services")) {
        L.section("Service hubs with a held contact, " + tz);
        const P = await L.client("hs-svc-" + sz, { viewport: { width: w, height: h }, touch });
        L.aid("a test route of a Break Room, a Utility Closet and an R&D bench (each hub entered by the route's own enterStop); first-visit tips reset");
        await ev(P, "SEEN.clear(); localStorage.removeItem('bb_seen'); routeRun(1, { stops: [{ t: 'break', seed: 1, id: 'b1', next: [1] }, { t: 'merchant', next: [2] }, { t: 'rnd', next: [3] }, { t: 'stretch', z: 'crawl', n: 3, next: [4] }, { t: 'chair' }], hub: true, test: true }); if (g.ui === 'pick') choose(0); g.trans = 0; 1");
        const sv = Bag(), C = Contact(P, touch);
        for (const [i, nm] of [[0, "break"], [1, "closet"], [2, "rnd"]]) {
          await ev(P, `(() => { if (g.ui) { showScreen(null); g.ui = null; } enterStop(${i}); g.trans = 0; return 1; })()`); await hub(P);
          await until(async () => (await J(P, "!(g.bannerT > 0) && !g.ui")), gameMs(await frameTime(P), 15000), nm + " banner gone").catch(() => {});
          await sleep(400);
          const spawn = await home(P), stall = await J(P, "({ x: STALL.x, z: STALL.z + 1.6 })");
          const s = await C.down();
          for (let k = 0; k < 4; k++) await read(P, sv, nm + " hold " + k, { hintWas: s.hint });
          await C.steer(sv, nm + " toward the mat", stall.x, stall.z, { hintWas: s.hint, ms: 8000 });
          await C.steer(sv, nm + " back", spawn.x, spawn.z, { hintWas: s.hint, ms: 8000 });
          await C.up(); await sleep(250); await read(P, sv, nm + " released");
          await shot(P, "hs-svc-" + nm + "-" + sz);
        }
        if (sv.menus) note(tz + ": a steer reached a service's mat and its screen opened; that steer ended there and the screen was closed (the readings before it count)", { steers: sv.menus });
        verdict("T1-01", tz + " Break Room, Utility Closet and R&D hubs with a held contact: prompts, gates, hint and stick clear of each other, no fault", sv);
        await L.closePage(P);
      }
      /* ================= a gameplay hint in a room ================= */
      if (want("room")) {
        L.section("A room's own hint with a held contact, " + tz);
        const P = await L.client("hs-room-" + sz, { viewport: { width: w, height: h }, touch });
        L.aid("Barrage Halls entered directly from a classic run with the first-visit tips reset (so its first room hint shows) and the hero given health the room cannot take");
        await ev(P, "SEEN.clear(); localStorage.removeItem('bb_seen'); localStorage.setItem('bbi_route','classic'); startGame(1); 1");
        await until(async () => (await J(P, "g.ui")) === "pick", 20000, "opening pick");
        await ev(P, "choose(0); 1"); await sleep(1200);
        await ev(P, "enterArea('bullet', 0); g.trans = 0; 1");
        await until(async () => { await ev(P, "if (typeof wgMine === 'function' && wgMine()) wgDecline(); 1"); return !(await J(P, "g.ui")) && (await J(P, "g.scene === 'area'")); }, 20000, "in the room, no menu");
        await ev(P, "g.p.maxHp = g.p.hp = 99999; 1");
        const shown = await until(async () => (await J(P, "document.getElementById('hint').classList.contains('on') && !(g.bannerT > 0)")), gameMs(await frameTime(P), 15000), "a room hint showing").then(() => true, () => false);
        const rm = Bag(), C = Contact(P, touch);
        let rmStart = null;
        if (shown) {
          const s = rmStart = await C.down();
          for (let i = 0; i < 5; i++) await read(P, rm, "room hold " + i, { hintWas: s.hint, noGates: true });
          await C.to(150, -40); for (let i = 0; i < 4; i++) await read(P, rm, "room far drag " + i, { hintWas: s.hint, noGates: true });
          await C.to(0, 30); for (let i = 0; i < 3; i++) await read(P, rm, "room drag back " + i, { hintWas: s.hint, noGates: true });
          await shot(P, "hs-room-" + sz);
          await C.up(); await sleep(250); await read(P, rm, "room released", { noGates: true });
          note(tz + " room hint", { text: await J(P, "document.getElementById('hint').textContent"), started: s });
        }
        /* Round 6: the contact must start on the hint's words (located even when its lines report no height), not at the fallback point */
        /* Round 6: with FLAT_RANGES=1 the hint must also have been measured flat at the contact's start (the condition in force) */
        const flatOk = !FLAT_ON || (!!rmStart && rmStart.flat > 0);
        verdict("T1-01", tz + " a room's own hint (Barrage Halls) with a held contact on it, dragged far and back: the stick never covers the hint, which stays shown" + (FLAT_ON ? " (the hint's lines reported with no height: " + (rmStart ? rmStart.flat : 0) + ")" : ""), rm, shown && !!rmStart && rmStart.hint && flatOk, { shown, started: rmStart });
        await L.closePage(P);
      }
    }
  } catch (e) { check("run", "could not finish: " + String(e && e.stack || e).slice(0, 500), false, null); }
  const bad = await L.finish("t1-hint-stick", { pageErrors: "fail" });   /* Round 6: a page error fails the run */
  process.exit(bad ? 1 : 0);
})();
