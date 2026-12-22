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
      /* steer the hero toward (x, z) with the contact held: the drag points the way the hero must go on this screen */
      async steer(bag, tag, x, z, o = {}) {
        /* Round 7: this loop decides once per drawn frame or two. On the retest's machine the 1280x800 software drawing let the hero walk so
           far between two decisions that a full stick ran past the stop 1.6 short of a gate, into Trap Vault, and its Wager opened. The way
           covered between two decisions is measured, and within twice that of the target the stick eases off, as a thumb does. o.within: a
           box the hero must not leave on the way (short of the gates); leaving it is a fault of the walk, recorded as one, never a pass */
        const t0 = Date.now(); let was = null, reach = 0.35, eased = 0;
        /* o.tries: at least this many choices, up to two minutes: on a loaded machine one choice took seconds, and the time alone ran out on the way */
        for (let n = 0; Date.now() - t0 < (o.ms || 9000) || (n < (o.tries || 0) && Date.now() - t0 < 120000); n++) {
          const v = await J(P, `(() => { const a = window.__T.project(g.p.x, 0, g.p.z), b = window.__T.project(${x}, 0, ${z}); const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; return [dx / d, dy / d, Math.hypot(g.p.x - ${x}, g.p.z - ${z})]; })()`);
          if (v[2] < (o.near || 0.25)) break;
          const at = await J(P, "[g.p.x, g.p.z, g.scene, g.trans > 0]");
          if (was) reach = Math.min(3, Math.max(0.35, Math.hypot(at[0] - was[0], at[1] - was[1]) * 1.3 / (eased || 1), reach * 0.8)); was = at;
          bag.reach = Math.max(bag.reach || 0, Math.round(reach * 100) / 100);
          if (o.short !== undefined && (at[2] !== "hub" || at[3] || at[1] < o.short)) { bag.bad.push(tag + ": the walk did not stop short of the gate " + JSON.stringify(at)); await this.to(0, 0); return false; }
          const k = eased = Math.max(0.15, Math.min(1, v[2] / (2 * reach)));
          /* a touch drag points the way on the screen; the desktop's own input is in the world's axes */
          if (touch) await this.to(v[0] * 40 * k, v[1] * 40 * k);
          else { const wv = await J(P, `(() => { const dx = ${x} - g.p.x, dz = ${z} - g.p.z, d = Math.hypot(dx, dz) || 1; return [dx / d, dz / d]; })()`); await this.to(wv[0] * 40 * k, wv[1] * 40 * k); }
          const r = await read(P, bag, tag, Object.assign({ menuEnds: true }, o));
          if (r.menuHit) { bag.menus = (bag.menus | 0) + 1; await this.to(0, 0); await closeMenu(P); return false; }
          if (o.until && (await J(P, o.until))) break;
        }
        await this.to(0, 0);
        return true;
      },
      get base() { return base; },
    };
  }

  try {
    for (const [w, h] of SIZES) {
      const touch = w < 1000, sz = w + "x" + h, tz = sz + (touch ? " touch" : " desktop");
      /* ================= dials, gates, resume ================= */
      if (want("dials") || want("gates") || want("resume")) {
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
          await C.steer(c2, "contact 2 up the aisle", 0, -4.0, { hintWas: s2.hint, ms: 12000 });
          await C.steer(c2, "contact 2 left", -3.2, -4.0, { hintWas: s2.hint, ms: 8000 });
          for (let i = 0; i < 6; i++) await read(P, c2, "contact 2 held at the left " + i, { hintWas: s2.hint });
          await shot(P, "hs-contact2-left-" + sz);
          await C.steer(c2, "contact 2 back down", spawn.x, spawn.z, { hintWas: s2.hint, ms: 14000 });
          await C.up(); await sleep(300); await read(P, c2, "contact 2 released");
          const after = await J(P, AUDIT);
          check("T1-01", tz + ": each dial turns when the hero is steered onto it with a held contact, and its chip shows the new symbol (never the code)", turned && after.chips.every((c) => c.txt === c.want), { chips: after.chips });
          verdict("T1-01", tz + " contact 2 never lifted: onto each pad, up the aisle and left as the pads leave the view, back down as they return: the held stick never covers the hint, which stays shown; no other fault", c2, true, { padCounts: c2.counts.join(">"), moved: c2.moved });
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
          const ga = Bag();
          const gates = await J(P, "(g.doors || []).map(d => ({ n: d.kind + (d.stop !== undefined ? d.stop : ''), x: d.x, z: -D + 1.6 }))");
          const pace = (await frameTime(P)).max, stops = [];
          for (const t of gates) {
            const s = await C.down();
            /* Round 7: up the aisle first. Straight from the start to the right-hand gate a thumb drag brushed the shop's mat, the shop opened and
               the walk ended there: at three phone sizes that gate had never been reached, and the old reading passed all the same */
            await C.steer(ga, "up the aisle toward gate " + t.n, 0, -2.0, { hintWas: s.hint, near: 0.5, ms: 12000 + 20 * pace, short: t.z - 1.2, tries: 40 });
            await C.steer(ga, "toward gate " + t.n, t.x, t.z, { hintWas: s.hint, ms: 12000 + 20 * pace, short: t.z - 1.2, tries: 40 });
            for (let i = 0; i < 3; i++) await read(P, ga, "held short of gate " + t.n, { hintWas: s.hint });
            /* the reading counts only when the hero really stands short of this gate, in the crossroads */
            const st = await J(P, "({ sc: g.scene, ui: g.ui, d: Math.hypot(g.p.x - (" + t.x + "), g.p.z - (" + t.z + ")), z: g.p.z })");
            stops.push([t.n, Math.round(st.d * 100) / 100]);
            if (st.sc !== "hub" || st.ui || st.d > 0.9) ga.bad.push("gate " + t.n + ": the hero is not standing short of it: " + JSON.stringify(st));
            await C.up(); await sleep(250); await read(P, ga, "released short of gate " + t.n);
            await ev(P, `(() => { g.p.x = ${spawn.x}; g.p.z = ${spawn.z}; g.p.vx = g.p.vz = 0; return 1; })()`); await sleep(300);
          }
          await shot(P, "hs-gates-" + sz);
          verdict("T1-01/T1-02", tz + " a held contact steering toward each gate (stopping short): every gate shown, hint clear of the stick, no other fault", ga, gates.length > 0 && stops.length === gates.length, { gates: gates.length });
          note(tz + " stops short of each gate", { distanceFromMark: stops, wayBetweenDecisions: ga.reach, slowestFrameMs: pace });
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
