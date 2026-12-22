// Testing 1, Round 2: T1-01 (dial signs) and T1-02 (gate signs) in real Chromium with WebGL (tests/rt/lab.cjs), one process per player,
// at all six sizes: 320x568, 375x667, 390x844, 568x320 and 844x390 as touch phones (the game shows its thumb controls) and 1280x800 as
// a desktop. Every reading is tests/rt/sign-audit.cjs (independent of the game's layout code): nothing overlaps, nothing covers the
// hero (gate signs included), nothing covers the HUD (top bar, goal, hint and vote words as drawn, network line, thumb controls...),
// nothing leaves the screen, no words are cut off, every actual gate is represented by its own sign or its own pointer (matched by
// position, so duplicate names cannot share one), and on a touch screen no pointer sits in the lowest quarter.
// Scenarios (test aids are labelled in the run's record):
//   fresh     a fresh profile's first Map run whose opening crossroads hosts the three dials, read from its first frame (the first-visit
//             map hint and the banner showing) until the banner has gone; aid: the run is started again until its opening crossroads
//             hosts the dials, with the first-visit tips reset before each restart as on a fresh profile
//   dials     each dial: the hero walks onto its pad (moved along the path a step at a time), stands until it turns, walks back; the chip
//             shows that dial's current symbol (never the code) and is at least 16 px
//   moving    the hero walks with the game's own input (the stick) in four directions, read while moving
//   gates     the hero walks toward each gate, stopping short of it, read at every step
//   resume    reload and Resume: the same readings
//   secret    a Map run whose opening crossroads has the dark lamp: the hero stands at the lamp until the side passage opens (the game's
//             own puzzle), then the revealed side door is read from spawn and on the walk toward it
//   dupes     a classic run whose crossroads offers two gates with the same name; aid: started again until it does
//   services  a test route's Break Room, Utility Closet and R&D hubs (aid: the route is the test's): spawn, the walk to the mat and to
//             the way on
//   rooms     a Trap Vault room after its deadline (timed out) and after the relic is delivered (cleared): the exits from the spot and
//             on the walk toward each exit (stopping short of its pad); aid: the clock is moved near the deadline, sturdy hero
//   Testing 1 Round 4: during both co-op votes each touch screen also holds a thumb contact (real touch events, pressed on the hint's
//             words or low on the left, held still so the vote is unchanged) and is read with the stick showing.
//   coop      two browsers in one co-op run, each at its own size (320x568 with 568x320, 375x667 with 844x390, 390x844 with 1280x800):
//             the shared opening crossroads; a gate vote under way (host in a gate mouth: the vote line on both screens), its
//             resolution (guest joins) and both browsers in the same stop; a room's exits after its deadline, a door vote under way on
//             both screens, its resolution and both browsers in the same next room; no desync. Aid: heroes are moved inside the shared
//             simulation (the same step on both browsers), the room clock is moved near its deadline, sturdy heroes
// Screenshots of the WebGL page are kept for every scenario. Run: NODE_PATH=... CHROMIUM_PATH=... [BUILD=<index.html>] node tests/rt/t1-signs.cjs <outdir> [commit]
"use strict";
const { lab, sleep } = require("./lab.cjs");
const { frameTime, gameMs } = require("../frame-time.cjs");
const { AUDIT, faults } = require("./sign-audit.cjs");
const OUT = process.argv[2] || "/tmp/rt-t1-signs", COMMIT = process.argv[3] || null;
const SIZES = process.env.SZ ? process.env.SZ.split(",").map((x) => x.split("x").map(Number)) : [[320, 568], [375, 667], [390, 844], [568, 320], [844, 390], [1280, 800]];
const ONLY = process.env.ONLY ? process.env.ONLY.split(",") : null;   /* run some scenarios only (debugging) */
const want = (k) => !ONLY || ONLY.includes(k);

/* test aid (page code, from tests/secrets.cjs): play the map run on, winning every fight and taking the doors toward the dark lamp's hub */
const GOTO_LAMP = `(() => {
  const settleUi = () => { let n = 0; while (g.ui && n++ < 40) { if (g.ui === 'pick') choose(0); else if (g.ui === 'shop') leaveShop(); else if (g.ui === 'break') leaveBreak(); else if (g.ui === 'lf') lostFoundLeave(); else if (g.wgOffer && typeof wgDecline === 'function') wgDecline(); else break; } };
  const drive = (n) => { for (let i = 0; i < n; i++) { if (g.mode !== 'play') return; settleUi(); if (g.p) g.p.hp = g.p.maxHp; update(STEP); } };
  const inRoom = () => g.trans <= 0 && !g.roomDone && (g.scene === 'area' || g.scene === 'room' || g.scene === 'boss');
  const settle = (max) => { for (let i = 0; i < (max || 600); i++) { drive(1); if (g.mode !== 'play' || (g.trans <= 0 && (inRoom() || g.scene === 'hub' || g.rdoors))) return; } };
  const winRoom = () => { if (g.scene === 'area') areaRoomEnd(true); else if (g.scene === 'boss') { const b = boss(); if (b && !b.dead) bossDie(b); } else roomEnd(true); };
  const waitOut = (max) => { for (let i = 0; i < (max || 1800); i++) { drive(1); if (g.rdoors || g.mode !== 'play' || (g.trans <= 0 && !g.roomDone && i > 2)) return; } };
  const cm = g.route && g.route.cm; if (!cm || !cm.map.sx) return { ok: false, why: 'no map' };
  const q = cm.map.sx.puzzles.link; if (!q) return { ok: false, why: 'no dark lamp on this map' };
  const target = q.host, map = cm.map, N = map.nodes, sx = map.sx, c = {};
  for (let i = map.rows.length - 1; i >= 0; i--) for (const id of map.rows[i]) c[id] = id === target || N[id].next.some(t => c[t]);
  const stopId = (d) => g.route.stops[d.stop].id;
  let guard = 0; settleUi(); settle();
  while (g.mode === 'play' && guard++ < 400) {
    const run = g.route.cm.run;
    if (run.cur === target || (run.at === target && !run.cur)) { settle(); g.trans = 0; return { ok: g.scene === 'hub' && !!secPuzzleHere('lamp'), host: target, scene: g.scene }; }
    settleUi();
    if (g.scene === 'hub' && g.trans <= 0) { const d = (g.doors || []).filter(d => d.kind === 'stop').find(d => c[stopId(d)]); if (!d) return { ok: false, why: 'no door toward the host', at: g.route.cm.run.at, cur: g.route.cm.run.cur, stage: g.stage, doors: (g.doors || []).map(x => [x.kind, x.stop, x.stop !== undefined && g.route.stops[x.stop] ? g.route.stops[x.stop].id : null, x.locked || false]) }; startTrans(() => { stopSettle(); enterStop(d.stop, d.from); }); settle(); }
    else if (inRoom()) { winRoom(); waitOut(); if (g.mode !== 'play') break; if (g.rdoors) { const st = g.rdoors.filter(d => d.kind === 'stop'); const d = st.length ? st.find(d => c[stopId(d)]) : g.rdoors[0]; if (!d) return { ok: false, why: 'no exit toward the host' }; takeDoor(d); settle(); } else settle(); }
    else if (g.rdoors && g.trans <= 0) { const st = g.rdoors.filter(d => d.kind === 'stop'); const d = st.length ? st.find(d => c[stopId(d)]) : g.rdoors[0]; if (!d) return { ok: false, why: 'no exit toward the host' }; takeDoor(d); settle(); }
    else drive(1);
  }
  return { ok: false, why: 'did not reach the host', mode: g.mode };
})()`;

(async () => {
  const L = await lab({ out: OUT, commit: COMMIT });
  const { check, note, J, ev, until, shot } = L;
  const frames = (P, n = 3) => P.evaluate((k) => new Promise((res) => { const f = () => (k-- <= 0 ? res(1) : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
  /* one reading of the screen, kept with its tag when it has a fault */
  const audit = async (P, n = 2) => { await frames(P, n); return J(P, AUDIT); };
  const Bag = () => ({ n: 0, bad: [], gates: 0, hints: 0, votes: 0, cues: 0, signs: 0, dups: 0 });
  const read = async (P, bag, tag, o = {}) => {
    const r = o.r || await audit(P, o.frames);   /* Round 6: o.r, a reading already taken (both co-op screens read at once) */
    /* on a walk, a service's screen that opened as the hero reached its mat ends the walk there (not a sign reading) */
    if (o.menuEnds && (r.state.menu.length || r.state.ui)) { bag.menus = (bag.menus | 0) + 1; r.menuHit = true; return r; }
    const f = faults(r, o); bag.n++;
    /* a reading counts only on the screen a player would see there: no menu over it (Round 2: the rendered screenshots showed an
       earlier version reading under the Wager offer and under a co-op guest's Inspiration pick); a room reading also needs its exits */
    if (r.state.menu.length || (r.state.ui && !o.ui)) f.push("a menu is open over the screen: " + JSON.stringify(r.state));
    if (o.room && (!r.state.ex || !r.state.rd)) f.push("not a room-exit screen: " + JSON.stringify(r.state));
    /* Round 6: a vote reading counts only while the vote is under way on that screen (the Round 5 retest's sequential readings outlived
       the vote and read the next room or the Wager offer); a reading after it ended is missing coverage, a fault */
    if (o.needVote && !r.vote) f.push("the vote is not showing at this reading: " + JSON.stringify(r.state));
    if (o.needVote && r.vote && bag.left) bag.left.push((o.who || "?") + ":" + (/(\d+)\s*s\b/.exec(r.vote) || [, "?"])[1]);
    if (r.hint) bag.hints++; if (r.vote) bag.votes++; if (r.dup.length) bag.dups++;
    bag.gates = Math.max(bag.gates, r.gates.length); bag.cues += r.gates.filter((x) => x.mode === "cue").length; bag.signs += r.gates.filter((x) => x.mode === "sign").length;
    if (f.length) bag.bad.push(tag + ": " + f.join(" | "));
    return r;
  };
  /* both co-op screens free of menus: each player answers their own pick (and declines a Wager offer), the same for a stable second */
  const settle = async (Ps, what, cond = "true") => {
    let calm = 0;
    await until(async () => {
      let ok = true;
      for (const P of Ps) {
        const u = await J(P, "g.ui"); if (u === "pick") await ev(P, "choose(0); 1"); else if (u === "shop") await ev(P, "leaveShop(); 1");
        await ev(P, "if (typeof wgMine === 'function' && wgMine()) wgDecline(); 1");
        if (!(await J(P, "!g.ui && !(g.trans > 0) && !['pick','shop','wager','breakroom','lostfound','rnd','lounge','mystery','personnel','result','pause'].some(id => { const e = document.getElementById(id); return e && !e.classList.contains('hidden'); }) && (" + cond + ")"))) ok = false;
      }
      calm = ok ? calm + 1 : 0; return calm >= 6;
    }, 45000, what);
  };
  const verdict = (id, name, bag, extra = true, info = {}) => check(id, name + " (" + bag.n + " readings" + (bag.menus ? "; " + bag.menus + " walk(s) ended where a service's screen opened" : "") + (bag.taken ? "; " + bag.taken + " walk(s) ended where the game took an exit" : "") + ")", bag.n > 0 && bag.bad.length === 0 && extra, Object.assign({ faults: bag.bad.slice(0, 4), nBad: bag.bad.length }, info));
  const hub = async (P) => until(async () => { const s = await J(P, "({ sc: g.scene, ui: g.ui, tr: g.trans })"); return s.sc === "hub" && !s.ui && s.tr <= 0; }, 30000, "hub");
  /* walk the hero (moved a step at a time along the straight path, as walking there would) reading the screen at each step */
  const walk = async (P, bag, tag, x, z, n = 8, o = {}) => {
    const p0 = await J(P, "({ x: g.p.x, z: g.p.z })");
    for (let k = 1; k <= n; k++) {
      await ev(P, `(() => { g.p.x = ${p0.x + (x - p0.x) * k / n}; g.p.z = ${p0.z + (z - p0.z) * k / n}; g.p.vx = g.p.vz = 0; return 1; })()`);
      /* in a room: if the game took an exit during the walk (a trap knocked the hero onto a pad), the walk ends there; that reading is
         not a sign reading (the exits are gone by the game's own rule) and is counted apart */
      if (o.room && !(await J(P, "!!(g.rdoors && g.rdoors.length) && !g.doorTaken && !(g.trans > 0)"))) { bag.taken = (bag.taken | 0) + 1; return false; }
      /* in a hub: a step onto a service's mat opens its screen (shop, Break Room, R&D); that walk ends there, the screen is closed as a
         player leaving it would, and it is counted apart (not a sign reading) */
      if (!o.room) { const r = await read(P, bag, tag + " step " + k, Object.assign({}, o, { menuEnds: true })); if (r.menuHit) { await closeMenu(P); return false; } continue; }
      await read(P, bag, tag + " step " + k, o);
    }
    return true;
  };
  /* the game's own input: the stick held for ms, reading while the hero moves */
  const drive = async (P, bag, tag, mx, mz, ms) => {
    const p0 = await home(P);
    await P.evaluate((o) => Object.assign(window.__T.input, o), { moveX: mx, moveY: mz });
    const end = Date.now() + ms; let k = 0, menu = false;
    while (Date.now() < end) {
      /* walking onto a service's mat opens its screen: that walk ends there (counted apart, not a sign reading) */
      if ((await read(P, bag, tag + " " + (k++), { frames: 1, menuEnds: true })).menuHit) { menu = true; break; }
    }
    await P.evaluate(() => Object.assign(window.__T.input, { moveX: 0, moveY: 0 }));
    await sleep(250);
    if (!menu && (await read(P, bag, tag + " stopped", { menuEnds: true })).menuHit) menu = true;
    if (menu) { await closeMenu(P); await backTo(P, p0); await sleep(300); }
  };
  async function closeMenu(P) { await ev(P, "(() => { const u = g.ui; if (u === 'shop') leaveShop(); else if (u === 'break') leaveBreak(); else if (u === 'rnd') leaveRnd(); else if (u === 'lounge') leaveLounge(); else if (u === 'mys') leaveMystery(); else if (u === 'pf') pfClose(); return 1; })()"); await sleep(150); }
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
  const gateTargets = (P) => J(P, `(() => { const out = [];
    if (g.scene === 'hub') { for (const d of g.doors || []) out.push({ n: d.kind + (d.stop !== undefined ? d.stop : ''), x: d.x, z: -D + 0.3 });
      if (g.secDoor) out.push({ n: 'side', x: g.secDoor.x + 1.0, z: g.secDoor.z }); if (g.secRv) out.push({ n: 'side review', x: g.secRv.x + 1.0, z: g.secRv.z }); }
    else for (const d of g.rdoors || []) {   /* the furthest point on the way to this exit that is at least 1.4 from every exit's pad (a pad takes its door within 0.55) */
      let best = null; for (let k = 0; k <= 1.0001; k += 0.02) { const x = g.p.x + (d.x - g.p.x) * k, z = g.p.z + (d.z - g.p.z) * k; if (g.rdoors.every(e => Math.hypot(x - e.x, z - e.z) >= 1.4)) best = { x, z }; else if (k > 0.3) break; }
      if (best) out.push({ n: d.name, x: best.x, z: best.z }); }
    return out; })()`);
  const home = (P) => J(P, "({ x: g.p.x, z: g.p.z })");
  /* Testing 1 Round 4: a held thumb contact (real touch events into the game's touch handler) on a touch screen during a shared vote:
     pressed on the hint's words when the hint shows (else low on the left), held still (no drag, so no hero leaves its place and the
     vote is unchanged), read three times with the stick showing, released. Returns how many readings had the stick held */
  const SPOT_JS = `(() => { const VW = innerWidth, VH = innerHeight, el = document.getElementById('hint'), rg = document.createRange(); rg.selectNodeContents(el);
    /* Round 6: lines reported with a width but no height still locate the words (down the hint's own box), as do shown words with no box */
    const eb = el.getBoundingClientRect(), all = [...rg.getClientRects()].filter(r => r.width > 0.5);
    let rs = all.map(r => r.height > 0.5 ? r : { left: r.left, right: r.right, top: eb.top, bottom: eb.bottom });
    if (!rs.length && /\S/.test(el.textContent) && eb.width > 0.5 && eb.height > 0.5) rs = [{ left: eb.left, right: eb.right, top: eb.top, bottom: eb.bottom }];
    const on = el.classList.contains('on') && rs.length > 0;
    const mx = Math.min(LAY.stickMaxX, VW * 0.55) - 12, my = LAY.stickMinY + 12; let x = 70, y = VH - 110;
    if (on) { x = (Math.min(...rs.map(r => r.left)) + Math.max(...rs.map(r => r.right))) / 2; y = (Math.min(...rs.map(r => r.top)) + Math.max(...rs.map(r => r.bottom))) / 2; }
    return { x: Math.round(Math.max(30, Math.min(mx, x))), y: Math.round(Math.max(my, Math.min(VH - 30, y))), hint: on }; })()`;
  const heldRead = async (P, bag, tag) => {
    if (!(await J(P, "document.documentElement.classList.contains('touch')"))) return -1;
    const cdp = await P.context().newCDPSession(P), s = await J(P, SPOT_JS);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: s.x, y: s.y }] });
    let n = 0;
    try { for (let i = 0; i < 3; i++) { const r = await read(P, bag, tag + " with a held contact at " + s.x + "," + s.y + " " + i); if (r.hudNames.includes("stick")) n++; if (s.hint && r.hudNames.includes("stick") && !r.hint) bag.bad.push(tag + ": the hint was showing and is not shown while the stick is held"); } }
    finally { await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await cdp.detach().catch(() => {}); }
    await sleep(200);
    return n;
  };
  const backTo = (P, h) => ev(P, `(() => { g.p.x = ${h.x}; g.p.z = ${h.z}; g.p.vx = g.p.vz = 0; return 1; })()`);
  /* Testing 1 Round 6 (BBI-Testing-1-Round-5-Retest.md, "Retries and gaps"): during a shared vote both co-op screens are read at the same
     moment (one reading each, taken together), and every reading must show the vote under way, so no reading can outlive the vote and
     read the next stop, the next room or a Wager offer instead. Ordinary: three paired readings. Held: a thumb contact pressed on each
     touch screen at once (on the hint's words when it shows, else low on the left), held still, three paired readings, released on both;
     returns how many readings had the stick held on each screen (-1 for a desktop). */
  const pairRead = async (H, G, bag, tag, seen) => {
    const [rh, rg] = await Promise.all([audit(H), audit(G)]);
    for (const [P, r, who] of [[H, rh, "host"], [G, rg, "guest"]]) { await read(P, bag, who + " " + tag, { r, needVote: true, who }); if (r.vote) seen[who]++; }
    return [rh, rg];
  };
  const heldPair = async (H, G, bag, tag, seen) => {
    const Ps = [[H, "host"], [G, "guest"]], on = {}, n = { host: -1, guest: -1 }, cdps = {}, spots = {};
    for (const [P, who] of Ps) on[who] = await J(P, "document.documentElement.classList.contains('touch')");
    for (const [P, who] of Ps) if (on[who]) { cdps[who] = await P.context().newCDPSession(P); spots[who] = await J(P, SPOT_JS); n[who] = 0; }
    await Promise.all(Ps.filter(([, who]) => on[who]).map(([, who]) => cdps[who].send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: spots[who].x, y: spots[who].y }] })));
    try {
      for (let i = 0; i < 3; i++) {
        const rs2 = await pairRead(H, G, bag, tag + " with held contacts " + i, seen);
        for (const [k, [, who]] of Ps.entries()) { const r = rs2[k]; if (on[who] && r.hudNames.includes("stick")) n[who]++; if (on[who] && spots[who].hint && r.hudNames.includes("stick") && !r.hint) bag.bad.push(who + " " + tag + ": the hint was showing and is not shown while the stick is held"); }
      }
    } finally {
      await Promise.all(Ps.filter(([, who]) => on[who]).map(([, who]) => cdps[who].send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })));
      for (const who of Object.keys(cdps)) await cdps[who].detach().catch(() => {});
    }
    await sleep(200);
    return { held: n, at: spots };
  };


  try {
    for (const [w, h] of SIZES) {
      const touch = w < 1000, sz = w + "x" + h, tz = sz + (touch ? " touch" : " desktop");
      /* ================= fresh, dials, moving, gates, resume ================= */
      if (want("fresh") || want("dials") || want("moving") || want("gates") || want("resume")) {
        L.section("Map crossroads with the dials, " + tz);
        L.aid("a fresh Map run is started again until its opening crossroads hosts the three dials; the first-visit tips are reset before each restart, as on a fresh profile");
        const P = await L.client("dials-" + sz, { viewport: { width: w, height: h }, touch });
        const tries = await toMapHub(P, "dials", true);
        const tdh = await J(P, "document.documentElement.classList.contains('touch')");
        check("T1-01", tz + ": the screen is what was asked for (touch controls on a phone, none on the desktop)", tdh === touch && tries >= 0, { touch: tdh, tries });
        /* fresh: from the first frame, with the first-visit hint and the banner, until the banner has gone */
        const fresh = Bag();
        const t0 = Date.now(); let first = null;
        while (Date.now() - t0 < 4200) { const r = await read(P, fresh, "fresh +" + (Date.now() - t0) + "ms", { frames: 1 }); if (!first) first = r; }
        await shot(P, "fresh-" + sz);
        note("fresh " + tz, { tries, hint: first.hint, hud: first.hudNames, gates: first.gates.map((x) => x.mode + ":" + x.name), items: first.items });
        verdict("T1-01", tz + " fresh profile, the first-visit map hint and banner showing, then gone: no overlap, hero clear, HUD clear, nothing cut off, every gate shown", fresh, fresh.hints > 0, { hintSeen: fresh.hints });
        await sleep(1500);
        const r0 = await audit(P);
        check("T1-01", tz + ": each dial's chip shows that dial's current symbol (not the code) and is at least 16 px", r0.dials && r0.chips.length === 3 && r0.chips.every((c) => c.txt === c.want && c.size >= 16), { chips: r0.chips, code: r0.code });
        const spawn = await home(P);
        /* dials: walk onto each pad, stand until it turns, walk back */
        if (want("dials") || !ONLY) {
          const dials = Bag(); let turned = true; const after = [];
          L.aid("the hero is moved along the straight path a step at a time (as walking there would) to a dial's pad, a gate or a mat, and back");
          for (let k = 0; k < 3; k++) {
            const before = await J(P, "g.route.sp.dials[" + k + "]"), pad = await J(P, "SEC_DIALS[" + k + "]");
            await walk(P, dials, "to dial " + k, pad[0], pad[1], 6);
            await until(async () => (await J(P, "g.route.sp.dials[" + k + "]")) !== before || (await J(P, "secOpen('dials')")), 8000, "dial " + k + " turns").catch(() => {});
            await read(P, dials, "on dial " + k);
            if (k === 1) await shot(P, "dial-on-pad-" + sz);
            await walk(P, dials, "from dial " + k, spawn.x, spawn.z, 6);
            const r2 = await read(P, dials, "after dial " + k); after.push(r2.chips);
            if ((await J(P, "g.route.sp.dials[" + k + "]")) === before && !(await J(P, "secOpen('dials')"))) turned = false;
          }
          check("T1-01", tz + ": each dial turns when stood on, and its chip shows the new symbol", turned && after.every((cs) => cs.length === 3 && cs.every((c) => c.txt === c.want)), { after });
          verdict("T1-01", tz + " walking onto each dial, standing on it and walking back: no overlap, hero clear, HUD clear, nothing cut off", dials);
        }
        /* moving with the game's own stick */
        if (want("moving") || !ONLY) {
          const mv = Bag();
          for (const [mx, mz, nm] of [[1, 0, "right"], [0, -1, "up"], [-1, 0, "left"], [0, 1, "down"]]) await drive(P, mv, "moving " + nm, mx, mz, 700);
          if (mv.menus) note(tz + ": a stick walk reached the shop's mat and the shop opened; that walk ended there and the shop was closed (the readings before it count)", { walks: mv.menus, readings: mv.n });
          verdict("T1-01/T1-02", tz + " the hero walking with the stick in four directions: no overlap, hero clear, HUD clear, nothing cut off, every gate shown", mv);
          await backTo(P, spawn); await sleep(300);
        }
        /* gate approaches */
        if (want("gates") || !ONLY) {
          const ga = Bag();
          for (const t of await gateTargets(P)) { await walk(P, ga, "toward gate " + t.n, t.x, t.z, 9); await backTo(P, spawn); await sleep(150); }
          await shot(P, "gates-" + sz);
          verdict("T1-02", tz + " walking toward each gate (stopping short): every gate shown by its own sign or pointer, hero clear, HUD clear, nothing cut off", ga);
        }
        /* resume */
        if (want("resume") || !ONLY) {
          await L.reload(P); await sleep(800);
          const can = await J(P, "!document.getElementById('resumeRunBtn').hidden");
          if (can) {
            await P.click("#resumeRunBtn"); await hub(P); await sleep(2500);
            const rs = Bag(); await read(P, rs, "resumed");
            const sp2 = await home(P);
            for (const t of (await gateTargets(P)).slice(0, 3)) { await walk(P, rs, "resumed toward gate " + t.n, t.x, t.z, 5); await backTo(P, sp2); }
            await shot(P, "resumed-" + sz);
            verdict("T1-01/T1-02", tz + " a returning saved run (reload, Resume): the same", rs);
          } else check("T1-02", tz + ": a saved run offers Resume after a reload", false, null);
        }
        await L.closePage(P);
      }
      /* ================= a revealed secret side door ================= */
      if (want("secret")) {
        L.section("Revealed side door, " + tz);
        const P = await L.client("secret-" + sz, { viewport: { width: w, height: h }, touch });
        L.aid("the profile has two wins (as tests/secrets.cjs sets) so the map can place the dark lamp; the dark lamp's host: a Map run with the dark lamp is played on, winning every fight and taking the doors toward the lamp's hub (as tests/secrets.cjs does), until the run is in that hub; the hero then stands at the lamp (the puzzle's own rule opens the side passage)");
        let tries = -1;
        for (let t = 0; t < 30 && tries < 0; t++) {
          await ev(P, "META.wins = Math.max(META.wins | 0, 2); 1");
          await toMapHub(P, null, false);
          const r = await J(P, GOTO_LAMP);
          note("secret " + tz + " try " + t, r);
          if (r && r.ok) tries = t;
        }
        await hub(P);
        if (tries >= 0) {
          const spawn = await home(P), lamp = await J(P, "(() => { const L = HUB_LAMPS[secPuzzleHere('lamp').lamp]; return { x: L.x, z: L.z }; })()");
          const sec = Bag();
          await walk(P, sec, "to the dark lamp", lamp.x * 0.9, lamp.z * 0.9 + 0.2, 6);
          const open = await until(async () => !!(await J(P, "!!g.secDoor")), 8000, "side door opens").then(() => true, () => false);
          await sleep(3600);   /* the banner */
          await walk(P, sec, "back from the lamp", spawn.x, spawn.z, 6);
          await read(P, sec, "side door revealed, at spawn");
          const sd = await J(P, "g.secDoor ? { x: g.secDoor.x, z: g.secDoor.z, n: g.secDoor.name } : null");
          if (sd) { await walk(P, sec, "toward the side door", sd.x + 1.0, sd.z, 10); await shot(P, "secret-door-" + sz); await read(P, sec, "beside the side door"); await walk(P, sec, "back", spawn.x, spawn.z, 6); }
          note("secret " + tz, { tries, open, door: sd });
          verdict("T1-02", tz + " the revealed side door: from spawn and on the walk to it, its own sign or pointer, hero clear, HUD clear, nothing cut off", sec, open && !!sd, { open, door: sd });
        } else check("T1-02", tz + ": a Map run reached the dark lamp's hub (30 runs)", false, null);
        await L.closePage(P);
      }
      /* ================= duplicate destination names ================= */
      if (want("dupes")) {
        L.section("Two gates with one name, " + tz);
        const P = await L.client("dupes-" + sz, { viewport: { width: w, height: h }, touch });
        L.aid("a test route whose first hub offers two Assignments in the same zone (two gates with one name), entered by the route's own start");
        await ev(P, "routeRun(1, { stops: [{ t: 'merchant', next: [1, 2] }, { t: 'stretch', z: 'crawl', n: 3, next: [3] }, { t: 'stretch', z: 'crawl', n: 3, next: [3] }, { t: 'chair' }], hub: true, test: true }); if (g.ui === 'pick') choose(0); g.trans = 0; 1");
        await ev(P, "(() => { if (g.ui) { showScreen(null); g.ui = null; } enterStop(0); g.trans = 0; return 1; })()"); await hub(P);
        const names = await J(P, "(g.signs || []).filter(s => s.gate && s.el.isConnected).map(s => (s.el.querySelector('b') || s.el).textContent.trim())");
        const found = new Set(names).size < names.length;
        if (found) {
          await sleep(2600);
          const du = Bag(), spawn = await home(P);
          const r = await read(P, du, "spawn");
          for (const t of await gateTargets(P)) { await walk(P, du, "toward gate " + t.n, t.x, t.z, 8); await backTo(P, spawn); await sleep(150); }
          await shot(P, "dupes-" + sz);
          note("dupes " + tz, { names, gates: r.gates });
          verdict("T1-02", tz + " two gates with one name: each gate has its own sign or pointer (matched by position), from spawn and on the walk to each", du, du.dups > 0 && r.gates.length === names.length, { names });
        } else check("T1-02", tz + ": the test route's hub offers two gates with one name", false, { names });
        await L.closePage(P);
      }
      /* ================= service hubs ================= */
      if (want("services")) {
        L.section("Break Room, Utility Closet and R&D hubs, " + tz);
        const P = await L.client("svc-" + sz, { viewport: { width: w, height: h }, touch });
        L.aid("a test route of a Break Room, a Utility Closet and an R&D bench (each hub entered by the route's own enterStop)");
        await ev(P, "routeRun(1, { stops: [{ t: 'break', seed: 1, id: 'b1', next: [1] }, { t: 'merchant', next: [2] }, { t: 'rnd', next: [3] }, { t: 'stretch', z: 'crawl', n: 3, next: [4] }, { t: 'chair' }], hub: true, test: true }); if (g.ui === 'pick') choose(0); g.trans = 0; 1");
        const sv = Bag();
        for (const [i, nm] of [[0, "break"], [1, "closet"], [2, "rnd"]]) {
          await ev(P, `(() => { if (g.ui) { showScreen(null); g.ui = null; } enterStop(${i}); g.trans = 0; return 1; })()`); await hub(P); await sleep(2800);
          const spawn = await home(P), stall = await J(P, "({ x: STALL.x, z: STALL.z + 1.0 })");
          await read(P, sv, nm + " spawn");
          await shot(P, "svc-" + nm + "-" + sz);
          await walk(P, sv, nm + " toward the mat", stall.x, stall.z, 7);
          await walk(P, sv, nm + " back", spawn.x, spawn.z, 4);
          for (const t of await gateTargets(P)) { await walk(P, sv, nm + " toward gate " + t.n, t.x, t.z, 7); await backTo(P, spawn); }
        }
        verdict("T1-01/T1-02", tz + " Break Room, Utility Closet and R&D hubs: their prompts and gates clear of the hero, HUD and thumb controls, nothing cut off", sv);
        await L.closePage(P);
      }
      /* ================= room exits: timed out and cleared ================= */
      if (want("rooms")) {
        L.section("Trap Vault exits after the deadline and after a win, " + tz);
        const P = await L.client("vault-" + sz, { viewport: { width: w, height: h }, touch });
        await ev(P, "localStorage.setItem('bbi_route','classic'); startGame(1); 1");
        await until(async () => (await J(P, "g.ui")) === "pick", 20000, "opening pick");
        await ev(P, "choose(0); 1"); await sleep(1500);
        L.aid("the hero is given health the room cannot take, and the relic room's clock is moved to 1.5 s before its deadline (the deadline itself is unchanged)");
        await ev(P, "enterArea('vault', 0); g.trans = 0; 1");
        /* the room's Wager offer is declined as a player would (Round 2: earlier runs read the exits with the offer still open) */
        await until(async () => { await ev(P, "if (typeof wgMine === 'function' && wgMine()) wgDecline(); 1"); return !(await J(P, "typeof wgMine === 'function' && !!wgMine()")) && !(await J(P, "g.ui")); }, 20000, "Wager offer answered");
        await ev(P, "g.countT = 0; g.p.maxHp = g.p.hp = 9999; g.roomT = vaultLimit() - 1.5; 1");
        /* the clock is set again if the room was still starting when it was first set (a slow page); the state is kept if it never opens */
        { let k = 0; try { await until(async () => { if (++k % 40 === 0) await ev(P, "if (!g.exitOpen && g.scene === 'area' && g.area === 'vault') g.roomT = Math.max(g.roomT || 0, vaultLimit() - 1.5); 1"); return !!(await J(P, "g.exitOpen && !!g.rdoors")); }, 60000, "exits open"); }
          catch (e) { throw Error(e.message + " " + JSON.stringify(await J(P, "({ sc: g.scene, a: g.area, tr: g.trans, ui: g.ui, t: g.roomT, lim: vaultLimit(), dn: !!g.roomDone, ex: !!g.exitOpen, rd: !!g.rdoors })"))); } }
        await sleep(900);
        await until(async () => (await J(P, "!(g.bannerT > 0) && !g.ui")), gameMs(await frameTime(P), 15000), "the room's banner gone and no menu open");
        const ro = Bag(); let spot = await home(P);
        await read(P, ro, "timed out: exits", { room: true });
        await shot(P, "vault-timeout-" + sz);
        for (const t of await gateTargets(P)) { if (!(await walk(P, ro, "timed out: toward " + t.n, t.x, t.z, 8, { room: true }))) break; await backTo(P, spot); await sleep(120); }
        if (ro.taken) note(tz + ": during a timed-out walk the game took an exit (a trap knocked the hero onto its pad); the readings before it count, the walk ended there", { readings: ro.n });
        verdict("T1-02", tz + " a timed-out room's exits, from the spot and on the walk toward each (stopping short of its pad): every exit shown, hero clear, HUD clear, nothing cut off", ro);
        const ro2 = Bag();
        L.aid("the relic is put in the hero's hands at the door (the game's own rule then wins the room)");
        const st1 = await J(P, "({ sc: g.scene, rd: g.rdoors ? g.rdoors.length : 0, ex: !!g.exitOpen, tr: g.trans, ui: g.ui, p: [g.p.x, g.p.z] })");
        if (st1.rd) await ev(P, "takeDoor((g.rdoors || []).find(x => !x.locked) || g.rdoors[0]); 1");
        await until(async () => { const s = await J(P, "({ sc: g.scene, tr: g.trans, a: g.area })"); return s.sc === "area" && s.a === "vault" && s.tr <= 0; }, 20000, "next vault room");
        await ev(P, "g.countT = 0; g.p.maxHp = g.p.hp = 9999; const R = g.ad.relic; if (R) { R.st = 1; R.k = 0; g.p.x = 0; g.p.z = D - 0.9; } 1");
        await until(async () => { const u = await J(P, "({ ui: g.ui, ex: !!g.exitOpen && !!g.rdoors })"); if (u.ui === "pick") await ev(P, "choose(0); 1"); return u.ex; }, 30000, "exits after the win");
        await sleep(900);
        await until(async () => { if ((await J(P, "g.ui")) === "pick") await ev(P, "choose(0); 1"); await ev(P, "if (typeof wgMine === 'function' && wgMine()) wgDecline(); 1"); return !!(await J(P, "!(g.bannerT > 0) && !g.ui && !!g.exitOpen && !!g.rdoors")); }, 20000, "the room's banner gone, no menu open, exits offered");
        spot = await home(P);
        await read(P, ro2, "cleared: exits", { room: true });
        await shot(P, "vault-win-" + sz);
        for (const t of await gateTargets(P)) { if (!(await walk(P, ro2, "cleared: toward " + t.n, t.x, t.z, 8, { room: true }))) break; await backTo(P, spot); await sleep(120); }
        if (ro2.taken) note(tz + ": during a cleared-room walk the game took an exit (a trap knocked the hero onto its pad); the readings before it count", { readings: ro2.n });
        verdict("T1-02", tz + " a cleared room's exits, from the spot and on the walk toward each (stopping short of its pad): every exit shown, hero clear, HUD clear, nothing cut off", ro2);
        await L.closePage(P);
      }
    }

    /* ================= co-op: both screens, votes under way and resolved ================= */
    if (want("coop")) {
      for (const [[hw, hh], [gw, gh]] of [[[320, 568], [568, 320]], [[375, 667], [844, 390]], [[390, 844], [1280, 800]]]) {
        const tag = "co-op host " + hw + "x" + hh + " + guest " + gw + "x" + gh;
        L.section(tag);
        const H = await L.client("coop-host-" + hw, { viewport: { width: hw, height: hh }, touch: hw < 1000 });
        const G = await L.client("coop-guest-" + gw, { viewport: { width: gw, height: gh }, touch: gw < 1000 });
        try {
          await H.click("#friendsBtn"); await H.click("#coopBtn");
          await L.lobbyBtn(H, /^Host a game$/);
          await until(async () => (await ev(H, "window.__NET.S.st")) === "host" && (await ev(H, "window.__NET.S.code")), 30000, "room code");
          /* the room walks the branching map (the host's Route button in the lobby) */
          for (let i = 0; i < 3 && /Classic/.test(await H.evaluate(() => (document.getElementById("rtRoomBtn") || {}).textContent || "")); i++) { await H.click("#rtRoomBtn"); await sleep(300); }
          const code = await ev(H, "window.__NET.S.code");
          await G.click("#friendsBtn"); await G.click("#coopBtn");
          await L.lobbyBtn(G, /^Join with a code$/); await G.fill("#lobbyBody input", String(code)); await L.lobbyBtn(G, /^Join$/);
          await until(() => ev(G, "window.__NET.S.accepted"), 30000, "guest accepted");
          await until(async () => (await ev(H, "window.__NET.S.gs.filter(Boolean).length")) === 1, 20000, "host sees the guest");
          await ev(H, "window.__RB.seed = 1022;");
          /* aid: the shared map is drawn from the run's id; pick an id whose opening crossroads hosts the three dials, so the dial chips
             are on screen during the shared gate vote (the id is the one random number the host draws when the run starts) */
          const sid = await J(H, `(() => { for (let sid = 1; sid < 600; sid++) { try { const R = CampaignMap.forGame({ runId: 'n' + sid, wins: META.wins | 0, shared: true, secrets: m => secPlan(m, secPro()) });
            const map = R && R.cm && R.cm.map, sx = map && map.sx; if (sx && Object.values(sx.puzzles).some(q => q.puzzle === 'dials' && q.host === map.start)) return sid; } catch (e) { return -1; } } return 0; })()`);
          L.aid("co-op: the shared run's id is chosen so its opening crossroads hosts the three dials (the host's one random draw for the id is set for that click)");
          const started = await H.evaluate((sid) => { const R0 = Math.random; let once = sid > 0; Math.random = function () { if (once) { once = false; Math.random = R0; return (sid - 1 + 0.5) / 2e9; } return R0(); };
            const b = [...document.querySelectorAll("#lobbyBody button")].find((x) => /^Start Level 1/.test(x.textContent.trim())); if (!b) { Math.random = R0; return false; } b.click(); Math.random = R0; return true; }, sid);
          note(tag + ": shared run id for the dials", { sid, started });
          await until(async () => (await Promise.all([H, G].map((P) => L.rs(P, "RS.on && RS.n === 2")))).every(Boolean), 30000, "co-op run on");
          await until(async () => { for (const P of [H, G]) if ((await J(P, "g.ui")) === "pick") await ev(P, "choose(0); 1"); return (await Promise.all([H, G].map((P) => J(P, "g.scene === 'hub' && !g.ui && !(g.trans > 0)")))).every(Boolean); }, 60000, "both at the opening crossroads");
          await sleep(1500);
          await settle([H, G], "both screens at the crossroads with no menu open, each player's own Inspiration picked", "g.scene === 'hub' && !!g.insp");
          await sleep(1500);
          const cross = Bag();
          for (const [P, who] of [[H, "host"], [G, "guest"]]) { await read(P, cross, who + " opening crossroads"); await shot(P, "coop-" + hw + "-" + who + "-cross"); }
          verdict("T1-02", tag + ": the shared opening crossroads on both screens", cross);
          /* a gate vote under way: the host in a gate mouth, inside the shared simulation */
          L.aid("co-op heroes are moved inside the shared simulation (the same step on both browsers): into a gate mouth, onto a door pad");
          const gi = await J(H, "Math.max(0, g.doors.findIndex(d => !d.locked && d.kind === 'stop'))");
          const mapOn = await Promise.all([H, G].map((P) => J(P, "!!(g.route && g.route.cm)")));
          check("T1-02", tag + ": the shared run walks the branching map on both screens", mapOn.every(Boolean), mapOn);
          const at0 = await J(H, "g.route ? g.route.at : null");   /* before any vote is cast (a vote with no majority ends on its own clock) */
          let F = Math.ceil(((await L.frame([H, G])) + 60) / 4) * 4;
          await L.atF([H, G], F, `{ const d = g.doors[${gi}], q = window.__RS.pls[0]; if (q && d) { q.x = d.x; q.z = -D - 1; q.vx = q.vz = 0; } }`);
          const vote = Bag(); const seenV = { host: 0, guest: 0 }; vote.left = [];
          await until(async () => (await Promise.all([H, G].map((P) => J(P, "!!document.getElementById('voteBar').textContent")))).every(Boolean), 15000, "the vote line on both screens").catch(() => {});
          let chipsV = 0, hintV = 0;
          for (let i = 0; i < 3; i++) for (const r of await pairRead(H, G, vote, "gate vote " + i, seenV)) { chipsV = Math.max(chipsV, r.chips.filter((c) => c.size > 0).length); if (r.hint) hintV++; }
          const ordV = vote.n;
          const hp = await heldPair(H, G, vote, "gate vote", seenV), heldV = hp.held;
          note(tag + " gate vote with a held thumb contact on each touch screen (readings with the stick showing; -1 on the desktop)", heldV);
          check("T1-01", tag + ": during the gate vote, a held thumb contact on each touch screen shows the stick", [heldV.host, heldV.guest].every((n) => n === -1 || n === 3), heldV);
          note(tag + " gate vote: dial chips on screen during the vote (0 when this shared crossroads has no dials) and readings with the hint showing", { chips: chipsV, hint: hintV });
          await shot(H, "coop-" + hw + "-host-gate-vote"); await shot(G, "coop-" + hw + "-guest-gate-vote");
          note(tag + " gate vote", { seen: seenV, ordinary: ordV, readings: vote.n, secondsLeft: vote.left, heldAt: hp.at, text: await J(H, "document.getElementById('voteBar').textContent") });
          /* Round 6: coverage: three ordinary paired readings and three held paired readings, every one with the vote under way on both screens */
          verdict("T1-02", tag + ": a gate vote under way, the vote line showing on both screens at every paired reading (" + ordV + " ordinary, " + (vote.n - ordV) + " held; seconds left " + vote.left.join(" ") + "): signs, pointers and chips clear of it, the hero and the HUD",
            vote, seenV.host === 6 && seenV.guest === 6 && ordV === 6 && vote.n === 12, { seen: seenV });
          /* resolution: the guest joins the host's gate; both browsers go to the same stop */
          F = Math.ceil(((await L.frame([H, G])) + 60) / 4) * 4;
          await L.atF([H, G], F, `{ const d = g.doors[${gi}], q = window.__RS.pls[1]; if (q && d) { q.x = d.x; q.z = -D - 1; q.vx = q.vz = 0; } }`);
          await until(async () => (await Promise.all([H, G].map((P) => J(P, "g.scene !== 'hub' && !(g.trans > 0)")))).every(Boolean), 40000, "both through the gate").catch(() => {});
          await sleep(1500);
          const w2 = await Promise.all([H, G].map((P) => J(P, "({ at: g.route ? g.route.at : null, sc: g.scene, area: g.area || null, step: g.step | 0 })")));
          note(tag + ": gate vote outcome", { before: at0, after: w2, came: await J(H, "document.getElementById('voteBar').textContent") });
          const h1 = await L.health([H, G]);
          check("T1-02", tag + ": the gate vote resolves (the guest joins the host's gate) and both browsers are in the same stop, with no desync", w2[0].at !== at0 && JSON.stringify(w2[0]) === JSON.stringify(w2[1]) && L.healthy(h1), { before: at0, after: w2, health: h1 });
          /* a room's exits after its deadline, then a door vote under way, then its resolution */
          L.aid("both co-op browsers move into a Trap Vault room at the same simulation step with its clock 2 s before the deadline and sturdy heroes");
          F = Math.ceil(((await L.frame([H, G])) + 90) / 4) * 4;
          await L.atF([H, G], F, "enterArea('vault', 0); g.trans = 0; g.countT = 0; for (const q of g.ps) { q.maxHp = 9999; q.hp = 9999; } g.roomT = vaultLimit() - 2;");
          /* each player answers their own reward pick (as the round 1 co-op check does), then the exits open on both */
          await until(async () => { for (const P of [H, G]) { const u = await J(P, "g.ui"); if (u === "pick") await ev(P, "choose(0); 1"); else if (u === "shop") await ev(P, "leaveShop(); 1"); }
            return (await Promise.all([H, G].map((P) => J(P, "!!g.exitOpen && !!(g.rdoors && g.rdoors.length) && !g.ui && !(g.trans > 0)")))).every(Boolean); }, 60000, "exits open on both").catch(() => {});
          await settle([H, G], "both screens at the exits with no menu open", "!!g.exitOpen && !!(g.rdoors && g.rdoors.length)").catch(() => {});
          await sleep(1200);
          const ex = Bag();
          for (const [P, who] of [[H, "host"], [G, "guest"]]) { await read(P, ex, who + " exits after the deadline"); await shot(P, "coop-" + hw + "-" + who + "-exits"); }
          verdict("T1-02", tag + ": a room's exits after its deadline on both screens", ex);
          const di = await J(H, "Math.max(0, (g.rdoors || []).findIndex(d => !d.locked))");
          const r0 = await J(H, "({ area: g.area, step: g.areaStep | 0, room: g.areaRoom })");   /* before any vote is cast */
          F = Math.ceil(((await L.frame([H, G])) + 60) / 4) * 4;
          await L.atF([H, G], F, `{ const d = g.rdoors && g.rdoors[${di}], q = window.__RS.pls[0]; if (q && d) { q.x = d.x; q.z = d.z; q.vx = q.vz = 0; } }`);
          const dv = Bag(); const seenD = { host: 0, guest: 0 }; dv.left = [];
          await until(async () => (await Promise.all([H, G].map((P) => J(P, "!!document.getElementById('voteBar').textContent")))).every(Boolean), 15000, "the door vote line on both screens").catch(() => {});
          for (let i = 0; i < 3; i++) await pairRead(H, G, dv, "door vote " + i, seenD);
          const ordD = dv.n;
          const hd = await heldPair(H, G, dv, "door vote", seenD), heldD = hd.held;
          note(tag + " door vote with a held thumb contact on each touch screen (readings with the stick showing; -1 on the desktop)", heldD);
          check("T1-01", tag + ": during the door vote, a held thumb contact on each touch screen shows the stick", [heldD.host, heldD.guest].every((n) => n === -1 || n === 3), heldD);
          await shot(H, "coop-" + hw + "-host-door-vote"); await shot(G, "coop-" + hw + "-guest-door-vote");
          note(tag + " door vote", { seen: seenD, ordinary: ordD, readings: dv.n, secondsLeft: dv.left, heldAt: hd.at, text: await J(G, "document.getElementById('voteBar').textContent") });
          verdict("T1-02", tag + ": a door vote under way, the vote line showing on both screens at every paired reading (" + ordD + " ordinary, " + (dv.n - ordD) + " held; seconds left " + dv.left.join(" ") + "): room signs and pointers clear of it, the hero and the HUD",
            dv, seenD.host === 6 && seenD.guest === 6 && ordD === 6 && dv.n === 12, { seen: seenD });
          F = Math.ceil(((await L.frame([H, G])) + 60) / 4) * 4;
          await L.atF([H, G], F, `{ const d = g.rdoors && g.rdoors[${di}], q = window.__RS.pls[1]; if (q && d) { q.x = d.x; q.z = d.z; q.vx = q.vz = 0; } }`);
          await until(async () => (await Promise.all([H, G].map((P) => J(P, "!g.exitOpen && !(g.trans > 0)")))).every(Boolean), 40000, "both in the next room").catch(() => {});
          await sleep(1500);
          const r1 = await Promise.all([H, G].map((P) => J(P, "({ sc: g.scene, area: g.area || null, step: g.areaStep | 0, room: g.areaRoom, kind: g.ad ? g.ad.kind : null })")));
          const h2 = await L.health([H, G]);
          check("T1-02", tag + ": the door vote resolves (the guest joins the host's door) and both browsers are in the same next room, with no desync", JSON.stringify(r1[0]) === JSON.stringify(r1[1]) && (r1[0].step !== r0.step || r1[0].room !== r0.room || r1[0].area !== r0.area) && L.healthy(h2), { before: r0, after: r1, health: h2 });
        } catch (e) { check("T1-02", tag + ": the co-op run could be set up and read", false, String(e && e.message || e).slice(0, 300)); }
        await L.closePage(G); await L.closePage(H);
      }
    }
  } catch (e) { check("run", "could not finish: " + String(e && e.stack || e).slice(0, 500), false, null); }
  const bad = await L.finish("t1-signs", { pageErrors: "fail" });   /* Round 6: a page error fails the run */
  process.exit(bad ? 1 : 0);
})();
