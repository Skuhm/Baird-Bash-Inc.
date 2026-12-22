// Testing 1, Round 1: T1-01, T1-02, T1-03 (shared HUD), T1-04 and T1-05 in real Chromium with WebGL (tests/rt/lab.cjs), one process
// per player. Test aids are labelled: a run is restarted until its opening crossroads hosts the three dials; the hero is moved onto a pad
// (the same as walking onto it) to turn a dial; a room clock is moved near its deadline; nothing else is changed.
//   T1-01/T1-02 at 320x568, 375x667, 390x844, 568x320 and 844x390 (touch screens) and 1280x800, fresh: at the opening crossroads no sign, chip or pointer overlaps
//     another, none covers the hero, each dial's chip shows the dial's current symbol (never the code) and is at least 16 px; every
//     gate is either its sign wholly on screen or a pointer at the edge, inside the band below the top bar and above the thumbs, whose
//     arrow points at its gate. Each dial is turned (standing on it, then stepping off): the chip follows, and nothing overlaps while the
//     hero stands on a pad. The same after a reload and Resume, and in a Trap Vault room after its deadline (the exits) and after a win.
//   T1-03 shared: in a two-player co-op run, a room run out of time shows TIME UP and never TIME 0s on both screens.
//   T1-04 at all six sizes, fresh and with a saved run: Easy (fresh) or Resume (saved) is wholly on
//     the first screen, Play with Friends is above the guide, the guide is closed and opens; a Level button with a saved run asks first
//     and Keep my run keeps it; Start Level replaces it.
//   T1-05: the host's room says which buttons a friend presses; a fresh guest presses exactly those, by their visible words, and joins:
//     co-op, PvP campaign (Duel picked), and the older quick Arena (its own room), which the PvP campaign's help names as not to use.
//   Round 2: the sign readings come from tests/rt/sign-audit.cjs (gate signs included in the hero check, gates matched by position,
//     the HUD, hint, vote line, network line and thumb controls as drawn); the wider T1-01/T1-02 matrix is tests/rt/t1-signs.cjs.
// Run: NODE_PATH=... CHROMIUM_PATH=... [BUILD=<index.html>] node tests/rt/t1-ui.cjs <outdir> [commit]
"use strict";
const { lab, sleep } = require("./lab.cjs");
const OUT = process.argv[2] || "/tmp/rt-t1-ui", COMMIT = process.argv[3] || null;
const SIGN_SIZES = [[320, 568], [375, 667], [390, 844], [568, 320], [844, 390], [1280, 800]];
const TITLE_SIZES = [[320, 568], [375, 667], [390, 844], [568, 320], [844, 390], [1280, 800]];
/* Round 2: the signs as drawn are read by tests/rt/sign-audit.cjs (independent of the game's layout code). It replaces this file's own
   reading, which left gate signs out of the hero check and matched a gate to a pointer by its name (so two gates with one name could
   share one pointer): now every sign, gate signs included, must keep clear of the hero, and each gate is matched to its own sign
   object by its position in the world */
const { AUDIT, faults } = require("./sign-audit.cjs");
const touchOf = (w) => w < 1000;   /* the phone sizes run as touch screens (the game shows its thumb controls); 1280x800 is a desktop */

(async () => {
  const L = await lab({ out: OUT, commit: COMMIT });
  const { check, note, J, ev, until, shot } = L;
  /* a few drawn frames: the sign layout is made as each frame is drawn, so it is read after the game has drawn the state being checked */
  const frames = (P, n = 3) => P.evaluate((k) => new Promise((res) => { const f = () => (k-- <= 0 ? res(1) : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
  const layout = async (P) => { await frames(P); return J(P, AUDIT); };
  const layoutOk = (tag, r) => {
    check("T1-01", tag + ": no sign, chip or pointer overlaps another or the HUD, none covers the hero (gate signs included), none is cut off or off screen",
      r.ov.length === 0 && r.hero.length === 0 && r.hud.length === 0 && !(r.hudOv || []).length && r.outside.length === 0 && r.clipped.length === 0, { ov: r.ov, hero: r.hero, hud: r.hud, hudOv: r.hudOv, outside: r.outside, clipped: r.clipped });
    check("T1-02", tag + ": every gate is its own sign wholly on screen or its own edge pointer (matched by position), clear of the hero and the thumbs, pointing at it",
      r.gates.length > 0 && r.gates.every((x) => x.ok) && r.thumbs.length === 0, { gates: r.gates, thumbs: r.thumbs, faults: faults(r) });
  };
  const toCross = async (P, wantDials) => {
    for (let t = 0; t < 14; t++) {
      await ev(P, "localStorage.setItem('bbi_route','map'); startGame(1); 1");
      await until(async () => (await J(P, "g.ui")) === "pick", 20000, "opening pick");
      await ev(P, "choose(0); 1");
      await until(async () => { const s = await J(P, "({ sc: g.scene, ui: g.ui, tr: g.trans })"); return s.sc === "hub" && !s.ui && s.tr <= 0; }, 30000, "opening crossroads");
      if (!wantDials || (await J(P, "!!secPuzzleHere('dials')"))) return t;
    }
    return -1;
  };
  try {
    /* ================= T1-01 / T1-02: the opening crossroads ================= */
    L.section("T1-01/T1-02 opening crossroads at five sizes");
    L.aid("a fresh Map run is started again until its opening crossroads hosts the three dials (the dials are a run's secret)");
    for (const [w, h] of SIGN_SIZES) {
      const P = await L.client("cross-" + w + "x" + h, { viewport: { width: w, height: h }, touch: touchOf(w) });
      const tries = await toCross(P, true);
      await sleep(2500);
      const r = await layout(P);
      note("crossroads " + w + "x" + h, { tries, gates: r.gates.map((x) => x.mode + ":" + x.name), chips: r.chips, hud: r.hudNames, hint: r.hint });
      layoutOk(w + "x" + h + " fresh", r);
      check("T1-01", w + "x" + h + ": each dial's chip shows that dial's current symbol (not the code) and is at least 16 px", r.dials && r.chips.length === 3 && r.chips.every((c) => c.txt === c.want && c.size >= 16), { chips: r.chips, code: r.code });
      await shot(P, "cross-" + w + "x" + h);
      if (w === 390 || w === 320) {
        /* turn each dial: stand on it (the hero moved onto the pad, as walking there), then step off */
        L.aid("the hero is moved onto a dial's pad and off again, as walking there would");
        let turned = true, on = [], after = [];
        const home = await J(P, "({ x: g.p.x, z: g.p.z })");   /* stepping off goes back to the spawn spot (clear of the shop's mat) */
        for (let k = 0; k < 3; k++) {
          const before = await J(P, "g.route.sp.dials[" + k + "]");
          await ev(P, `(() => { g.p.x = SEC_DIALS[${k}][0]; g.p.z = SEC_DIALS[${k}][1]; g.p.vx = g.p.vz = 0; return 1; })()`);
          await until(async () => (await J(P, "g.route.sp.dials[" + k + "]")) !== before || (await J(P, "secOpen('dials')")), 8000, "dial " + k + " turns").catch(() => {});
          await sleep(400);
          on.push(await layout(P));
          await ev(P, `(() => { g.p.x = ${home.x}; g.p.z = ${home.z}; g.p.vx = g.p.vz = 0; return 1; })()`); await sleep(500);
          const r2 = await layout(P); after.push(r2);
          if ((await J(P, "g.route.sp.dials[" + k + "]")) === before && !(await J(P, "secOpen('dials')"))) turned = false;
        }
        check("T1-01", w + "x" + h + ": each dial turns when stood on, and its chip shows the new symbol", turned && after.every((r2) => r2.chips.every((c) => c.txt === c.want)), { chips: after.map((r2) => r2.chips) });
        check("T1-01", w + "x" + h + ": while the hero stands on a pad (and after stepping off) nothing overlaps, nothing covers the hero or the HUD", on.concat(after).every((r2) => !r2.ov.length && !r2.hero.length && !r2.hud.length), on.concat(after).map((r2) => ({ ov: r2.ov, hero: r2.hero, hud: r2.hud })).filter((x) => x.ov.length || x.hero.length || x.hud.length).slice(0, 2));
        await shot(P, "cross-" + w + "x" + h + "-on-pad");
        /* resume: reload, Resume, and the same view */
        await L.reload(P); await sleep(800);
        const can = await J(P, "!document.getElementById('resumeRunBtn').hidden");
        if (can) {
          await P.click("#resumeRunBtn");
          await until(async () => { const s = await J(P, "({ sc: g.scene, ui: g.ui, tr: g.trans })"); return s.sc === "hub" && !s.ui && s.tr <= 0; }, 30000, "resumed crossroads");
          await sleep(2500);
          const rr = await layout(P);
          layoutOk(w + "x" + h + " after reload and Resume", rr);
          await shot(P, "cross-" + w + "x" + h + "-resumed");
        } else check("T1-02", w + "x" + h + ": a saved run offers Resume after a reload", false, null);
      }
      await L.closePage(P);
    }

    /* ================= T1-02 / T1-03: a Trap Vault room's exits after its deadline, and after a win ================= */
    L.section("T1-02/T1-03 room exits after a deadline and after a win (375x667)");
    {
      const P = await L.client("vault-375", { viewport: { width: 375, height: 667 }, touch: true });
      await ev(P, "localStorage.setItem('bbi_route','classic'); startGame(1); 1");
      await until(async () => (await J(P, "g.ui")) === "pick", 20000, "opening pick");
      await ev(P, "choose(0); 1"); await sleep(1500);
      L.aid("the hero is given health the room cannot take, and the relic room's clock is moved to 1.5 s before its deadline (the deadline itself is unchanged)");
      await ev(P, "enterArea('vault', 0); g.trans = 0; 1");
      /* Round 2: the room's Wager offer is declined first, as a player would; while it is open the room has not started, so an
         earlier version could sample the clock standing at TIME 1s for its whole window (it failed that way once on 2926655 and once
         on the candidate) */
      await until(async () => { await ev(P, "if (typeof wgMine === 'function' && wgMine()) wgDecline(); 1"); return !(await J(P, "typeof wgMine === 'function' && !!wgMine()")) && !(await J(P, "g.ui")); }, 20000, "Wager offer answered");
      await ev(P, "g.countT = 0; g.p.maxHp = g.p.hp = 9999; g.roomT = vaultLimit() - 1.5; 1");
      const clocks = [];
      /* sampled until the exits open (at most 60 s): under a heavy load the game's clock runs slower than the wall clock, and 40
         samples could end before the deadline was reached */
      for (let i = 0, t0 = Date.now(); i < 600 && Date.now() - t0 < 60000; i++) { clocks.push(await J(P, "({ c: document.getElementById('goalClock').classList.contains('on') ? document.getElementById('goalClock').textContent : '', over: !!g.roomDone, exits: !!g.exitOpen })")); if (clocks[clocks.length - 1].exits) break; await sleep(150); }
      await until(async () => !!(await J(P, "g.exitOpen")), 20000, "exits open");
      await sleep(800);
      const r = await layout(P);
      check("T1-03", "375x667 relic room out of time: the clock went from TIME 1s to TIME UP and never showed TIME 0s", clocks.some((c) => c.c === "TIME 1s") && clocks.some((c) => c.over && c.c === "TIME UP") && clocks.every((c) => c.c !== "TIME 0s"), clocks.slice(-6));
      layoutOk("375x667 Trap Vault exits after the deadline", r);
      await shot(P, "vault-375-timeout-exits");
      L.aid("the relic is put in the hero's hands at the door (the game's own rule then wins the room)");
      await ev(P, "takeDoor((g.rdoors || []).find(x => !x.locked) || g.rdoors[0]); 1");
      await until(async () => { const s = await J(P, "({ sc: g.scene, tr: g.trans, a: g.area })"); return s.sc === "area" && s.a === "vault" && s.tr <= 0; }, 20000, "next vault room");
      await ev(P, "g.countT = 0; g.p.maxHp = g.p.hp = 9999; const R = g.ad.relic; if (R) { R.st = 1; R.k = 0; g.p.x = 0; g.p.z = D - 0.9; } 1");
      /* a won room offers its reward first (a pick); take the first, then the exits open */
      await until(async () => { const u = await J(P, "({ ui: g.ui, ex: !!g.exitOpen })"); if (u.ui === "pick") await ev(P, "choose(0); 1"); await ev(P, "if (typeof wgMine === 'function' && wgMine()) wgDecline(); 1"); return u.ex && !u.ui; }, 30000, "exits after the win");
      await sleep(800);
      const r2 = await layout(P);
      check("T1-03", "375x667 relic delivered: the clock says CLEARED, not a spent TIME", /CLEARED|^$/.test(await J(P, "document.getElementById('goalClock').textContent")), null);
      layoutOk("375x667 Trap Vault exits after a win", r2);
      await shot(P, "vault-375-win-exits");
      await L.closePage(P);
    }

    /* ================= T1-04: the title ================= */
    L.section("T1-04 title, fresh and with a saved run");
    const TITLE = `(() => { const R = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), shown: b.height > 0 && getComputedStyle(e).display !== 'none' }; };
      const gd = document.getElementById('howGuide');
      return { vh: innerHeight, scroll: document.getElementById('title').scrollTop, resume: R(document.getElementById('resumeRunBtn')), easy: R(document.querySelector('[data-lv="1"]')), friends: R(document.getElementById('friendsBtn')),
        guide: R(gd), open: !!(gd && gd.open), guideBelow: !!gd && gd.getBoundingClientRect().top > document.getElementById('friendsBtn').getBoundingClientRect().bottom,
        ask: !!document.getElementById('newRunAsk') && !document.getElementById('newRunAsk').hidden, saved: !!runLoad() }; })()`;
    for (const [w, h] of TITLE_SIZES) {
      for (const saved of [false, true]) {
        const P = await L.client("title-" + w + "x" + h + (saved ? "-saved" : ""), { viewport: { width: w, height: h }, touch: touchOf(w) });
        if (saved) { await toCross(P, false); await L.reload(P); await sleep(800); }
        const t = await J(P, TITLE);
        const first = saved ? t.resume : t.easy;
        check("T1-04", w + "x" + h + (saved ? " with a saved run: Resume" : " fresh: Level 1 · Easy") + " is wholly on the first screen (no scrolling), Play with Friends is above the guide, and the guide is closed",
          !!first && first.shown && first.t >= 0 && first.b <= t.vh && t.scroll === 0 && t.guideBelow && !t.open && (!saved || t.saved), t);
        if (w === 375 && h === 667 && !(await J(P, "!!document.getElementById('howGuide') && !!document.getElementById('newRunAsk')"))) check("T1-04", "375x667: the title has an expandable guide and a new-run question", false, null);
        else if (w === 375 && h === 667) {
          await P.click("#howGuide summary");
          const op = await J(P, "({ open: document.getElementById('howGuide').open, txt: document.querySelector('#howGuide .how').textContent.slice(0, 40), shown: document.querySelector('#howGuide .how').getBoundingClientRect().height > 0 })");
          check("T1-04", "375x667: the guide opens on a tap and shows the controls", op.open && op.shown && /Move/.test(op.txt), op);
          if (saved) {
            await P.click('[data-lv="2"]'); await sleep(300);
            const a1 = await J(P, TITLE);
            check("T1-04", "375x667 with a saved run: a Level button asks before replacing it, and the saved run is still there", a1.ask && a1.saved && (await J(P, "g.mode")) !== "play", a1);
            await P.click("#newRunKeep"); await sleep(200);
            const a2 = await J(P, TITLE);
            check("T1-04", "375x667: Keep my run closes the question and keeps the saved run", !a2.ask && a2.saved, a2);
            const lv0 = await J(P, "(runLoad() || {}).level");
            await P.click('[data-lv="2"]'); await sleep(200); await P.click("#newRunGo");
            await until(async () => (await J(P, "g.mode")) === "play", 20000, "new run started");
            const lv1 = await J(P, "g.level");
            check("T1-04", "375x667: Start Level replaces the saved run with a new one at that level", lv1 === 2 && lv0 === 1, { before: lv0, now: lv1 });
          }
        }
        await shot(P, "title-" + w + "x" + h + (saved ? "-saved" : ""));
        await L.closePage(P);
      }
    }

    /* ================= T1-05: joining by the host's own words ================= */
    L.section("T1-05 a fresh guest follows the host's words");
    const press = async (P, label, where) => P.evaluate(([lab, sel]) => {
      const b = [...document.querySelectorAll(sel)].find((x) => x.textContent.replace(/\s+/g, " ").trim() === lab && x.getClientRects().length && getComputedStyle(x).visibility !== "hidden");
      if (!b) return false; b.click(); return true; }, [label, where]);
    const parse = (t) => { const m = /tap (.+?), then (.+?)(?: \(not (.+?)\))?, then (.+?)\. They type this code and tap (.+?)\.$/.exec(t || ""); return m ? { friends: m[1], entry: m[2], not: m[3] || null, code: m[4], join: m[5] } : null; };
    for (const kind of ["coop", "duel"]) {
      const H = await L.client("join-" + kind + "-host", { viewport: { width: 390, height: 844 } });
      await H.click("#friendsBtn"); await H.click(kind === "coop" ? "#coopBtn" : "#onlineBtn");
      await L.lobbyBtn(H, /^Host a game$/);
      await until(async () => (await ev(H, "window.__NET.S.st")) === "host" && (await ev(H, "window.__NET.S.code")), 30000, "room code");
      if (kind === "duel") for (let i = 0; i < 10 && !/Match: Duel/.test(await L.lobbyText(H)); i++) await H.click("#mwPickBtn");
      const code = await ev(H, "window.__NET.S.code");
      const help = await H.evaluate(() => [...document.querySelectorAll("#lobbyBody p")].map((p) => p.textContent).find((t) => /^Up to 3 friends/.test(t)) || "");
      const steps = parse(help);
      note("T1-05 " + kind + " host's words", help);
      check("T1-05", kind + ": the host's room names Play with Friends!, the " + (kind === "coop" ? "co-op" : "PvP campaign") + " entry, Join with a code and Join (not the Play together heading)",
        !!steps && steps.friends === "Play with Friends!" && steps.entry === (kind === "coop" ? "Co-op run · online" : "PvP campaign · online") && steps.code === "Join with a code" && steps.join === "Join" && !/Play together/.test(help) && (kind === "coop" ? !steps.not : steps.not === "Arena · online"), { help, steps });
      if (steps) {
        const G = await L.client("join-" + kind + "-guest", { viewport: { width: 390, height: 844 } });
        const p1 = await press(G, steps.friends, "#title button"); await sleep(300);
        const p2 = await press(G, steps.entry, "#friendsPanel button"); await sleep(500);
        const p3 = await press(G, steps.code, "#lobbyBody button"); await sleep(300);
        await G.fill("#lobbyBody input", String(code));
        const p4 = await press(G, steps.join, "#lobbyBody button");
        const ok = await until(() => ev(G, "window.__NET.S.accepted"), 30000, "guest accepted").then(() => true, () => false);
        const seen = await until(async () => (await ev(H, "window.__NET.S.gs.filter(Boolean).length")) === 1, 20000, "host sees the guest").then(() => true, () => false);
        const gl = await L.lobbyText(G);
        check("T1-05", kind + ": a fresh guest pressing exactly those buttons, by their visible words, joins the host's room", p1 && p2 && p3 && p4 && ok && seen && (kind === "coop" || /Your host picked a PvP match/.test(gl)), { pressed: [p1, p2, p3, p4], ok, seen, guestLobby: gl.slice(0, 160) });
        if (kind === "coop" && ok && seen) {
          /* T1-01/T1-02 and T1-03 in the shared run */
          await ev(H, "window.__RB.seed = 1022;");
          await L.lobbyBtn(H, /^Start Level 1/);
          await until(async () => (await Promise.all([H, G].map((P) => L.rs(P, "RS.on && RS.n === 2")))).every(Boolean), 30000, "co-op run on");
          await until(async () => (await Promise.all([H, G].map((P) => J(P, "g.scene === 'hub' && !g.ui && !(g.trans > 0)")))).every(Boolean), 40000, "both at the opening crossroads").catch(() => {});
          for (const P of [H, G]) { const ui = await J(P, "g.ui"); if (ui === "pick") await ev(P, "choose(0); 1"); }
          await sleep(3000);
          for (const [P, who] of [[H, "host"], [G, "guest"]]) { const r = await layout(P); layoutOk("co-op " + who + " 390x844 opening crossroads", r); await shot(P, "coop-" + who + "-cross"); }
          L.aid("both co-op browsers move into a Trap Vault room at the same simulation step with its clock 2 s before the deadline and sturdy heroes (part of the shared simulation)");
          const F = Math.ceil(((await L.frame([H, G])) + 90) / 4) * 4;
          await L.atF([H, G], F, "enterArea('vault', 0); g.trans = 0; g.countT = 0; for (const q of g.ps) { q.maxHp = 9999; q.hp = 9999; } g.roomT = vaultLimit() - 2;");
          const seenC = { host: [], guest: [] };
          /* Round 6: the readings went on for a fixed 60 rounds (about 12 s of wall time); on a loaded machine the simulation ran at a
             quarter of real time and the window ended 9 steps before the deadline on both builds (the new step/time notes show it).
             The readings now go on until both clients are past the deadline step (F + 2 s + 1 s of steps) or have shown the room
             over, within 90 s of wall time; what is required of every reading is unchanged */
          const past = F + 180;
          for (let i = 0; i < 450; i++) {
            /* Round 6: each sample also notes the page's simulation step, settled step and the wall time, so a clock that stays at
               TIME 1s can be told apart from a page whose simulation was not advancing (an observation only; the check is unchanged) */
            for (const [P, who] of [[H, "host"], [G, "guest"]]) seenC[who].push(await J(P, "({ c: document.getElementById('goalClock').classList.contains('on') ? document.getElementById('goalClock').textContent : '', over: !!g.roomDone, a: g.area || '', f: window.__RS ? window.__RS.f : null, conf: window.__RS && window.__RS.T ? window.__RS.T.conf() : null, rt: Math.round((g.roomT || 0) * 100) / 100, ms: Date.now() })"));
            if (seenC.host.slice(-1)[0].over && seenC.guest.slice(-1)[0].over) break;
            if (i >= 59 && [seenC.host, seenC.guest].every((a) => a[a.length - 1].f > past)) break;   /* both read past the deadline step */
            await sleep(200);
          }
          const okC = (a) => a.some((c) => c.over && c.c === "TIME UP") && a.every((c) => c.c !== "TIME 0s");
          check("T1-03", "co-op (shared HUD): the room run out of time shows TIME UP and never TIME 0s on both screens", okC(seenC.host) && okC(seenC.guest), { host: seenC.host.slice(-4), guest: seenC.guest.slice(-4), samples: seenC.host.length, first: [seenC.host[0], seenC.guest[0]] });
          const hh = await L.health([H, G]);
          check("T1-03", "co-op: no desync, error or page error", L.healthy(hh), hh);
        }
        await L.closePage(G);
      }
      await L.closePage(H);
    }
    /* the older quick Arena: its own room and its own words */
    {
      const H = await L.client("join-arena-host", { viewport: { width: 390, height: 844 } });
      await H.click("#friendsBtn"); await H.click("#arenaOnlineBtn"); await sleep(600);
      await H.evaluate(() => { const m = document.getElementById("netMode"); m.value = "arena"; m.dispatchEvent(new Event("change")); document.getElementById("netHost").click(); });
      const code = await until(async () => (await H.evaluate(() => document.getElementById("netCode").textContent.trim())) || null, 30000, "arena code").catch(() => null);
      const help = await H.evaluate(() => { const e = document.getElementById("netJoinHelp"); return e && !e.hidden ? e.textContent : ""; });
      note("T1-05 arena host's words", { code, help });
      const m = /^Friends tap (.+?), then (.+?) \(not (.+?)\), type this code under (.+?) and tap (.+?)\.$/.exec(help);
      check("T1-05", "quick Arena: the host's room names Play with Friends!, Arena · online (not PvP campaign · online), the join box and Join",
        !!m && m[1] === "Play with Friends!" && m[2] === "Arena · online" && m[3] === "PvP campaign · online" && m[5] === "Join", { help });
      if (m && code) {
        const G = await L.client("join-arena-guest", { viewport: { width: 390, height: 844 } });
        const p1 = await press(G, m[1], "#title button"); await sleep(300);
        const p2 = await press(G, m[2], "#friendsPanel button"); await sleep(600);
        const lab = await G.evaluate(() => (document.getElementById("netPin").closest("label") || {}).textContent || "");
        await G.fill("#netPin", code);
        const p3 = await press(G, m[5], "#netRoom button");
        const joined = await until(async () => (await G.evaluate(() => !document.getElementById("netWaiting").hidden && document.getElementById("netCode").textContent.trim())) === code, 20000, "arena guest in the room").then(() => true, () => false);
        const heard = await until(async () => /2|guest|joined/i.test(await H.evaluate(() => document.getElementById("netRoster").textContent + " " + document.getElementById("netStatus").textContent)), 30000, "arena host hears the guest").then(() => true, () => false);
        check("T1-05", "quick Arena: a fresh guest pressing those buttons by their words opens the host's room code in the Arena room (the join box is the one named)", p1 && p2 && p3 && joined && lab.replace(/\s+/g, " ").trim() === m[4], { pressed: [p1, p2, p3], joined, label: lab.trim() });
        note("T1-05 arena: the host heard the guest (connection over the lab's local relay)", heard);
        await L.closePage(G);
      }
      await L.closePage(H);
    }
  } catch (e) { check("run", "could not finish: " + String(e && e.stack || e).slice(0, 500), false, null); }
  const bad = await L.finish("t1-ui", { pageErrors: "fail" });   /* Round 6: a page error fails the run */
  process.exit(bad ? 1 : 0);
})();
