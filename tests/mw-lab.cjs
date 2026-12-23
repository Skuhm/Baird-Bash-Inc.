// Shared helpers for the campaign match tests (duel.cjs, matches.cjs): page helpers, the pilot that plays a hero through the
// game's own input, a recorder that reads the same settled step on every client, and the medic test aid.
"use strict";
const { setLink, makePage, sleep, until } = require("./net-lab.cjs");
const VERBOSE = !!process.env.VERBOSE;

const lobbyBtns = (P) => [...P.w.document.querySelectorAll("#lobbyBody button")];
const lobbyBtn = (P, re) => {
  const b = lobbyBtns(P).find((x) => re.test(x.textContent.trim()));
  if (!b) throw Error(P.label + ": no button " + re + " in " + P.w.document.getElementById("lobbyBody").textContent.slice(0, 300));
  b.click();
};
const rs = (P, e) => P.ev("(()=>{const RS=window.__RS, MW=RS.T.mw;return " + e + "})()");
const J = (P, e) => JSON.parse(P.ev("JSON.stringify((()=>{const RS=window.__RS, MW=RS.T.mw;return " + e + "})())"));
const hud = (P) => (P.w.document.getElementById("mwHud") || { textContent: "" }).textContent;
const hudBtn = (P, c) => P.w.document.querySelector('#mwHud button[data-c="' + c + '"], #mwShop button[data-c="' + c + '"]');   /* match bar or, for purchases, the shop */
const log = (...a) => { if (VERBOSE) console.log(new Date().toISOString().slice(14, 19), ...a); };
/* a ticket's button for run `world`. A Bounty Notice names its mark (Task 2): its code is ticket + 4 * (mark seat + 1), so it is
   found by its words, or by the mark's seat when given */
const tkBtn = (P, world, k, mark) => {
  if (k !== 1) return hudBtn(P, "V," + world + "," + k);
  const all = [...P.w.document.querySelectorAll('#mwHud button[data-c^="V,' + world + ',"]')].filter((b) => /Bounty/.test(b.textContent));
  return (mark === undefined ? all[0] : all.find((b) => b.getAttribute("data-c") === "V," + world + "," + (1 + 4 * (mark + 1)))) || null;
};

/* ---------- the pilot: plays one hero through the game's own input ---------- */
const LOOK = `(() => {
  const RS = window.__RS, me = RS.lp;
  if (!RS.on || !RS.mw || !me || RS.fin) return null;
  const live = q => !q.dead && !q.mwOut && !q.down;
  return { f: RS.f, ui: g.ui, scene: g.scene, mode: g.mode, x: me.x, z: me.z, hp: me.hp, out: me.mwOut || (me.dead ? 'dead' : null), home: me.mwH === g.mwW,
    w: g.mwW, gold: g.gold, exit: !!g.exitOpen, W, D, trans: g.trans || 0, count: g.countT || 0, view: g.view, area: g.area || null,
    doors: g.scene === 'hub' ? (g.doors || []).map(d => [d.x, d.kind === 'area' ? d.area : d.kind]) : [],
    en: g.enemies.filter(e => !e.dead && !e.off && !(e.spawnT > 0)).map(e => [e.x, e.z]),
    rivals: g.ps.filter(q => q !== me && q.seat >= 0 && q.team !== me.team && live(q)).map(q => [q.x, q.z, q.seat]),
    bag: (me.mwBag || []).slice(), nch: (g.choices || []).length, max: me.maxHp || 100, step: g.step | 0, areas: (g.areasDone || []).length,
    rdoors: g.exitOpen && g.rdoors ? g.rdoors.map(d => [d.x, d.z, d.kind, d.reward || '']) : [],
    hearts: (g.hearts || []).map(h => [h.x, h.z]), coins: (g.coins || []).filter(c => !c.dead).map(c => [c.x, c.z]), vote: g.vote ? g.vote.n | 0 : 0, pz: !!g.pz };
})()`;
const { NAV } = require("./nav.cjs");
/* what the pilot wants in its bag: plan.want (a count per ticket) or one of plan.buy */
const wantOf = (plan) => plan.want || (plan.buy >= 0 ? [0, 1, 2, 3].map((i) => (i === plan.buy ? 1 : 0)) : null);
function pilot(P, plan) {
  let on = true, t = 0, side = 1, hubKey = "", visited = false, dashT = 0, matT = 0, offT = 0;
  const hist = [];
  const st = { last: null, ticks: 0, picks: 0, shops: 0, buys: 0, uis: {} };
  const I = () => P.w.__T.input;
  let detour = null, nstuck = 0, wp = null, wpT = 0, doorT = 0, hopAt = -99;
  /* Audit 2: the pilot hops low walls (a hop clears a low wall or a pit) when no walking path exists. Never in Possession, whose
     inputs stay as they were (a spirit's DASH jumps to another foe), and never when the plan says hop: false */
  const canHop = (s) => plan.hop !== false && !s.pz && s.view === 'top';
  try { P.ev(NAV); } catch (e) { /* page not ready */ }
  /* Testing 1 Round 7, arriving at a mark (a door pad, the shop mat): on a busy machine this loop decides far less often than the hero
     moves (all the clients and pilots share one thread), and at full stick the hero ran past the pad and back, 1.8 units at a time, for
     minutes: nobody stood in a shared run's door for the vote's 0.6 s, so the vote never closed (the Round 6 retest's PvPvE and Teams
     shared stalls). reach is how far the hero walks between two decisions, measured from the match's own steps; inside twice that distance
     of a mark the stick eases off, as a thumb does. The game's rules and the hero's speed are untouched */
  let lastF = null, reach = 0.35;
  let prog = null;   /* progress toward the current target: [tx, tz, best distance, tick of best] */
  const go = (s, tx, tz, attack, shoot, mark) => {
    const mx = tx, mz = tz;
    /* no progress toward the same target for a while (pinned on cover the path finder missed): walk to a random clear spot, then try again */
    if (!attack && !(detour && detour.t > 0)) {
      const dist = Math.hypot(tx - s.x, tz - s.z);
      if (!prog || Math.abs(prog[0] - tx) > 0.3 || Math.abs(prog[1] - tz) > 0.3 || dist < prog[2] - 0.3) prog = [tx, tz, dist, t];
      else if (dist > 0.6 && t - prog[3] > 45) {
        st.esc = (st.esc || 0) + 1;
        for (let k = 0; k < 12; k++) {
          const a = Math.random() * Math.PI * 2, far = 1.8 + Math.random() * 2, x = s.x + Math.cos(a) * far, z = s.z + Math.sin(a) * far;
          let okp = false; try { okp = P.ev("window.__free ? window.__free(" + x + "," + z + ") : true"); } catch (e) { okp = false; }
          if (okp) { detour = { x, z, t: 30 }; break; }
        }
        prog = [tx, tz, dist, t]; wp = null;
      }
    }
    if (detour && detour.t > 0) { detour.t--; if (Math.hypot(detour.x - s.x, detour.z - s.z) < 0.3) detour.t = 0; else if (!attack) { tx = detour.x; tz = detour.z; } }
    else if (!attack && s.view === 'top' && Math.hypot(tx - s.x, tz - s.z) > 1.0) {
      /* walk the found path: ask again every few ticks or when the waypoint is reached */
      if (!wp || --wpT <= 0 || Math.hypot(wp[0] - s.x, wp[1] - s.z) < 0.2 || wp[2] !== tx || wp[3] !== tz) {
        let n = null; try { n = JSON.parse(P.ev("JSON.stringify(window.__nav ? window.__nav(" + [s.x, s.z, tx, tz].join(",") + ") : null)")); } catch (e) { n = null; }
        if (!n && canHop(s)) { try { n = JSON.parse(P.ev("JSON.stringify(window.__nav ? window.__nav(" + [s.x, s.z, tx, tz].join(",") + ",true) : null)")); } catch (e) { n = null; } }
        wp = n ? [n[0], n[1], tx, tz, !!n[2]] : null; wpT = 5;
      }
      if (wp) { tx = wp[0]; tz = wp[1]; }
      /* the way on crosses a low wall or a pit within the next steps: hop (a fresh press, so the game sees an edge) */
      if (wp && wp[4] && canHop(s) && t - hopAt > 9) { I().jump = true; hopAt = t; st.hops = (st.hops || 0) + 1; }
      else I().jump = false;
    }
    let dx = tx - s.x, dz = tz - s.z;
    const d = Math.hypot(dx, dz) || 1;
    dx /= d; dz /= d;
    let k = d < 0.25 ? 0 : 1;
    if (mark && k && !(detour && detour.t > 0)) { const left = Math.hypot(mx - s.x, mz - s.z); if (left < 0.25) k = 0; else if (left < reach * 2) { k = Math.max(0.12, left / (reach * 2)); st.eased = (st.eased || 0) + 1; } }
    Object.assign(I(), { moveX: dx * k, moveY: dz * k, attack: !!attack, shoot: !!shoot });
  };
  const stop = () => Object.assign(I(), { moveX: 0, moveY: 0, attack: false, shoot: false, dash: false, jump: false });
  const loop = async () => {
    while (on) {
      t++;
      if (t - hopAt >= 2) { try { if (I().jump) I().jump = false; } catch (e) { /* page closing */ } }
      let s = null;
      try { s = JSON.parse(P.ev("JSON.stringify(" + LOOK + ")")); } catch (e) { s = null; }
      st.last = s; st.ticks++;
      if (s && s.f != null) { if (lastF != null && s.f > lastF) { const adv = Math.min(3, (s.f - lastF + 3) / 60 * 5.6); reach = Math.max(0.3, adv, reach * 0.9); } lastF = s.f; st.reach = Math.round(reach * 100) / 100; }
      if (s) { const k = [s.scene, s.step, s.ui, s.area].join("/"); if (k !== st.lastK) { st.lastK = k; (st.trail = st.trail || []).push(k + " g" + s.gold + " t" + t); if (st.trail.length > 30) st.trail.shift(); } }
      if (!s || s.out) { stop(); await sleep(70); continue; }
      if (plan.hold && !s.ui) { stop(); await sleep(70); continue; }
      if (s.ui) {
        stop();
        st.uis[s.ui] = (st.uis[s.ui] || 0) + 1;
        try {
          if (s.ui === "pick") { if (t % 3 === 0) { P.ev("choose(" + Math.min(plan.pick | 0, Math.max(0, s.nch - 1)) + ")"); st.picks++; } }
          else if (s.ui === "shop") {
            const want = wantOf(plan);
            if (want && !plan.bought) {
              let bag = J(P, "RS.lp && RS.lp.mwBag || []");
              for (let k = 0; k < 4; k++) {
                if ((bag[k] | 0) >= want[k]) continue;
                const b = hudBtn(P, "T," + k + ",0");
                if (b && !b.disabled) { b.click(); st.buys++; await sleep(350); bag = J(P, "RS.lp && RS.lp.mwBag || []"); }
              }
              if (want.every((n, k) => (bag[k] | 0) >= n)) { plan.bought = true; if (plan.holdAfterBuy) plan.hold = true; }
            }
            if (t % 4 === 0) { P.ev("leaveShop()"); st.shops++; }
          } else if (t % 5 === 0) P.ev("(g.choices && g.choices.length ? choose(0) : 0, 0)");
        } catch (e) { /* between screens */ }
        await sleep(70);
        continue;
      }
      if (s.trans > 0 || s.count > 0) { stop(); await sleep(70); continue; }
      /* stuck against a wall or cover: slide sideways for a moment */
      hist.push([s.x, s.z]); if (hist.length > 14) hist.shift();
      if (hist.length === 14 && Math.hypot(hist[0][0] - s.x, hist[0][1] - s.z) < 0.35 && Math.hypot(I().moveX, I().moveY) > 0.5 && !(detour && detour.t > 0)) {
        /* stuck on a wall or cover: step aside and a little back, to alternating sides and farther each time */
        nstuck++; side = nstuck % 2 ? 1 : -1;
        if (canHop(s) && nstuck % 3 === 1 && t - hopAt > 9) { I().jump = true; hopAt = t; st.hops = (st.hops || 0) + 1; hist.length = 0; await sleep(70); continue; }
        if (s.view === 'top' && wp && nstuck % 4) wpT = 0;   /* on a found path: ask for a new one first, blind side steps only now and then */
        else {
          const mx = I().moveX, mz = I().moveY, far = 1.6 + Math.min(3, nstuck * 0.5);
          detour = { x: s.x - mz * side * far - mx * 0.9, z: s.z + mx * side * far - mz * 0.9, t: 24 };
        }
        hist.length = 0;
      }
      if (hist.length === 14 && Math.hypot(hist[0][0] - s.x, hist[0][1] - s.z) > 2) nstuck = 0;
      const near = (list) => list.map((q) => [Math.hypot(q[0] - s.x, q[1] - s.z), q]).sort((a, b) => a[0] - b[0])[0];
      const low = s.hp < s.max * 0.45;
      if (dashT > 0) { dashT--; I().dash = false; }
      /* plan.target: hunt only that seat (an evictor hunts the invader, not the defender it stands beside) */
      const prey = plan.target == null ? s.rivals : s.rivals.filter((q) => q[2] === plan.target);
      if (plan.hunt && prey.length) {
        const [d, q] = near(prey);
        if (d < 1.0) go(s, q[0] + (q[1] - s.z) * 0.6, q[1] - (q[0] - s.x) * 0.6, true, false);
        else go(s, q[0], q[1], d < 1.8, d > 2.2 && t % 6 < 3);
      } else if (s.scene === "hub") {
        const key = s.w + ":" + s.step + ":" + s.areas;
        if (key !== hubKey) { hubKey = key; visited = false; }
        const wantBuy = !!wantOf(plan) && !plan.bought && s.gold >= (plan.price | 0) && s.home;
        if ((wantBuy || !visited) && !plan.stay) {
          /* the shop opens on stepping onto the mat, so someone already standing on it steps off and back */
          const onMat = Math.hypot(s.x - (s.W - 1.9), s.z - 1.6) < 0.5;
          matT = onMat ? matT + 1 : 0;
          if (offT > 0) { offT--; go(s, s.W - 1.9, 3.4, false, false, true); }
          else go(s, s.W - 1.9, 1.6, false, false, true);
          if (onMat) visited = true;
          if (matT > 12) { offT = 12; matT = 0; }
        } else if (plan.stay) stop();
        else {
          const pref = s.doors.find((d) => d[1] === plan.route) || s.doors.find((d) => d[1] === "crawl") || s.doors[0];
          if (pref) go(s, pref[0], -s.D - 1.5, false, false); else stop();
        }
      } else if (low && s.hearts.length) { const [, h] = near(s.hearts); go(s, h[0], h[1], false, false); }
      else if (plan.stay && !s.en.length) stop();
      else if (s.en.length) {
        const [d, q] = near(s.en);
        const crowd = s.en.filter((e) => Math.hypot(e[0] - s.x, e[1] - s.z) < 2.2).length;
        if ((crowd >= 3 || (low && d < 1.3)) && dashT <= 0) { go(s, s.x - (q[0] - s.x), s.z - (q[1] - s.z), false, false); I().dash = true; dashT = 8; }
        else if (d < 0.95) go(s, q[0] + (q[1] - s.z) * 0.8, q[1] - (q[0] - s.x) * 0.8, true, false);
        else if (d < 2.2) go(s, q[0], q[1], true, false);
        else go(s, q[0], q[1], false, t % 7 < 4);
      } else if (s.exit && s.rdoors.length) {
        const pref = plan.rewards || [];
        const d = s.rdoors.slice().sort((a, b) => (pref.indexOf(a[3]) < 0 ? 99 : pref.indexOf(a[3])) - (pref.indexOf(b[3]) < 0 ? 99 : pref.indexOf(b[3])))[0];
        /* a door arms only after the hero has stood clear of it once: if the pilot waits on a door that does not open, step back */
        if (Math.hypot(d[0] - s.x, d[1] - s.z) < 0.6) doorT++; else doorT = 0;
        /* in a shared run a door is a vote with a countdown (Task 8): stay in it while the vote runs */
        if (doorT > (s.vote > 1 ? 220 : 15)) { doorT = 0; detour = { x: d[0], z: d[1] + 1.8, t: 20 }; }
        go(s, d[0], d[1], false, false, true);
      } else if (s.exit) go(s, 0, -s.D - 1.5, false, false);
      else if (s.coins.length) { const [, c] = near(s.coins); go(s, c[0], c[1], false, false); }
      else go(s, Math.sin(t / 9) * 2, Math.cos(t / 13) * 2, false, false);
      await sleep(70 + (plan.lag | 0));
    }
    stop();
  };
  const run = loop();
  return { plan, st, async end() { on = false; await run; } };
}

/* Testing 1 Round 7: a long wait counted in the match's own time. The Round 6 retest ran several matches at once on one machine: they stepped
   at 9 to 13 steps a second instead of 60 (11,296 steps in the 900 s of its Teams shared run, 188 s of play), so a pilot was cut off three
   minutes into a run that needs more. untilPlay gives the wait the same length in confirmed match steps (60 a second); what must happen is
   unchanged. It fails when that much play has passed, when the match stops stepping for 90 s, or at six times the wall-clock length; each says
   which, with the steps used and the rate. */
async function untilPlay(pages, fn, ms, what) {
  const at = () => { try { return Math.min(...pages.map((P) => rs(P, "Math.min(RS.f, MW.ok)"))); } catch (e) { return 0; } };
  const f0 = at(), t0 = Date.now(), budget = Math.round(ms / 1000 * 60); let last, moved = Date.now(), lf = f0;
  for (;;) {
    try { if (fn()) { (untilPlay.log = untilPlay.log || []).push({ what, steps: at() - f0, s: Math.round((Date.now() - t0) / 1000) }); return true; } } catch (e) { last = e; }
    const f = at(), wall = Date.now() - t0; if (f > lf) { lf = f; moved = Date.now(); }
    const why = f - f0 >= budget ? "the match time allowed is used up" : Date.now() - moved > 90000 ? "the match has not stepped for 90 s" : wall > ms * 6 ? "six times the wall-clock length passed" : null;
    if (why) throw new Error("timeout waiting for " + what + ": " + why + " (" + (f - f0) + " of " + budget + " steps in " + Math.round(wall / 1000) + " s, " + Math.round((f - f0) / wall * 1000) + " a second)" + (last ? " (" + last.message + ")" : ""));
    await sleep(40);
  }
}
/* the same record on every client at one settled step, in the run with the given number (or every run) */
async function at(pages, world, expr, tag) {
  const now = Math.max(...pages.map((P) => rs(P, "RS.f")));
  const F = Math.ceil((now + 60) / 4) * 4;
  const key = "__rec" + F + "_" + (world === null ? "all" : world);
  for (const P of pages) P.ev(`(() => { const A = window.__RB.atF = window.__RB.atF || {}, prev = A[${F}]; A[${F}] = () => { if (prev) prev(); if (${world === null ? "true" : "g.mwW === " + world}) { (window.${key} = window.${key} || {})[g.mwW] = JSON.stringify(${expr}); } }; })()`);
  /* Testing 1 Round 5: a sample that never settles says why. The Round 4 retest saw this wait time out with each page's step and settled
     step only; now the timeout carries, per page, the step, settled and confirmed steps, each seat's known input, the match's finish state,
     its result and title, and the rollback and stall state, so the next one can be attributed (the wait and its deadline are unchanged) */
  try { await until(() => pages.every((P) => rs(P, "Math.min(RS.f, MW.ok)") > F + 4), 40000, tag + " settle"); }
  catch (e) {
    const st = pages.map((P) => { try { return P.label + " " + JSON.stringify(J(P, `{ f: RS.f, ok: MW.ok, lo: MW.lo, conf: RS.T.conf(), known: Array.from(RS.known), fin: !!RS.fin, res: MW.res ? MW.res.win : null, wsFin: MW.ws.map(W => !!W.fin),
      title: document.getElementById('rTitle').textContent, shown: !document.getElementById('result').classList.contains('hidden'), rbTo: RS.rbTo === Infinity ? null : RS.rbTo, stall: RS.stallAt ? 1 : 0, speed: RS.speed, wid: RS.wid,
      drop: RS.dropF.map(x => x === Infinity ? 'in' : x), last: RS.lastMsg.map(t => Math.round(performance.now() - t)), desync: RS.desync | 0, err: RS.err || '' }`)); } catch (e2) { return P.label + " unreadable"; } });
    throw Error(e.message + " (sample at step " + F + "; " + st.join("; ") + ")");
  }
  const recs = pages.map((P) => P.ev(`JSON.stringify(window.${key} || null)`));
  return { F, same: recs.every((r) => r === recs[0]), recs: recs.map((r) => JSON.parse(r)) };
}
/* test aid, the same on every client at the same steps: a hero of these seats below half health in their own run is healed every
   4 s, so the simple pilot survives long enough to reach the shop. It changes no rule of the game and is off for anyone who is
   meant to fall. A later call sets the seats from its own step on. */
async function medic(pages, seats) {
  const now = Math.max(...pages.map((P) => rs(P, "RS.f")));
  const F = Math.ceil((now + 120) / 240) * 240;
  for (const P of pages) P.ev(`(() => { const M = window.__med = window.__med || [];
    M.push([${F}, ${JSON.stringify(seats)}]);
    if (M.length > 1) return;
    const A = window.__RB.atF = window.__RB.atF || {};
    const heal = (fr) => { let S = []; for (const m of window.__med) if (m[0] <= fr) S = m[1];
      for (const q of g.ps) if (S.indexOf(q.seat) >= 0 && q.mwH === g.mwW && !q.dead && !q.mwOut && !q.down && q.hp < q.maxHp * 0.5) q.hp = q.maxHp; };
    for (let f = ${F}; f < ${F} + 240 * 2000; f += 240) { const prev = A[f], fr = f; A[f] = () => { if (prev) prev(); heal(fr); }; }
  })()`);
  return F;
}
/* Testing 1 Round 6, test aid (BBI-Testing-1-Round-5-Retest.md, "Retries and gaps"): a guard for the seats whose pilots must shop.
   The retest's runs lost a pilot in its zone before the purchase the test needs (duel.cjs: the second guest died in Mothlight Hollow
   before buying its Bounty Notice; matches.cjs ffa3: P2 died with 91 gold and no tickets), so the invasion or the Eviction was never
   exercised; the medic heals only every 4 s below half health. guard(pages, seats) runs, on every client at one step of the shared
   simulation, a hook that gives each chosen seat's hero health its zone cannot take (its own maxHp is kept aside, per seat, on each
   client); off() runs, again on every client at one later step, a hook that gives each seat back its own maxHp, at full health. Both
   steps and seats are recorded in window.__guard on every client (the run's notes name them). Nothing else is touched: the pilots
   still earn, walk and buy for themselves, and the tickets, invasions, evictions, deaths, results and sync are checked as before, after
   the guard is off. */
async function guard(pages, seats, label) {
  const at = async (code, what) => {
    const F = Math.max(...pages.map((P) => rs(P, "RS.f"))) + 60;
    for (const P of pages) P.ev(`(() => { const A = window.__RB.atF = window.__RB.atF || {}, prev = A[${F}]; A[${F}] = () => { if (prev) prev(); ${code} }; return 1; })()`);
    await until(() => pages.every((P) => rs(P, "Math.min(RS.f, RS.T.conf())") > F + 2), 30000, what + " at " + F);
    return F;
  };
  const S = JSON.stringify(seats);
  const on = await at(`{ const K = window.__guardMax = window.__guardMax || {}; for (const q of g.ps) if (${S}.indexOf(q.seat) >= 0 && !q.dead && !q.mwOut) { K[q.seat] = q.maxHp; q.maxHp = 99999; q.hp = 99999; } }`, "guard on");
  for (const P of pages) P.ev(`(window.__guard = window.__guard || []).push({ label: ${JSON.stringify(label || "")}, seats: ${S}, on: ${on} }); 1`);
  return {
    on, seats,
    async off() {
      const F = await at(`{ const K = window.__guardMax || {}; for (const q of g.ps) if (${S}.indexOf(q.seat) >= 0 && K[q.seat] !== undefined) { q.maxHp = K[q.seat]; q.hp = q.maxHp; } }`, "guard off");
      for (const P of pages) P.ev(`(() => { const G = window.__guard || []; const x = G[G.length - 1]; if (x) x.off = ${F}; return 1; })()`);
      const left = pages.map((P) => J(P, `g.ps.filter(q => ${S}.indexOf(q.seat) >= 0).map(q => [q.seat, q.maxHp])`));
      if (left.some((L) => L.some(([, m]) => m >= 99999))) throw Error("guard off: a guarded seat still has the guard's health " + JSON.stringify(left));
      return F;
    },
  };
}
/* Testing 1 Round 6, test aid (a stall seen in this round's third tests/duel.cjs run): the friend's pilot stood in a cleared room with its
   exit open and one door to take ((0, -8.85), the hero at (-0.37, 5.48)), made no way toward it for its whole 300 s wait (22 escapes
   from a spot that made no progress) and so never reached a foe to hurt; the invasion that follows was never exercised. The pilot's
   own path finding is unchanged. doorAid(pages, seat, P, pl) is called only while a test waits on that seat: when the seat's pilot
   state (pl.st.last) shows its own world's room cleared, exit open, a door, no foe, without a break for `ms` (the room key, scene/step, unchanged), it moves that seat's hero, inside the shared simulation at one step on every client (the game's __RB.atF hook, the hero's
   own world only), to a free spot 1.5 in front of the door the pilot is heading for (pl: the pilot, its plan and state). The pilot then walks the rest and takes the door
   itself; the door still arms, votes, rewards and rooms are the game's own. Each use is recorded (window.__doorAid on every client
   and in the returned list), and the caller puts the list in the run's evidence. Returns the uses so far. */
function doorAid(pages, seat, P, pl, ms = 40000, max = 2) {
  const S = doorAid.state = doorAid.state || new Map(), k = seat, o = S.get(k) || { key: null, since: Date.now(), uses: [] };
  S.set(k, o);
  const s = pl.st.last;
  if (!s) return o.uses;
  const key = [s.scene, s.step, s.ui, s.area, s.w].join("/");
  /* the clock runs only while the stall holds without a break: the same room, cleared, its exit open with a door, no foe */
  const stalled = !s.ui && s.home && !s.out && s.exit && s.rdoors.length > 0 && s.en.length === 0 && s.scene !== "hub";
  if (key !== o.key || !stalled) { o.key = key; o.since = Date.now(); return o.uses; }
  if (o.busy || o.uses.length >= max || Date.now() - o.since < ms) return o.uses;
  const pref = pl.plan && pl.plan.rewards || [];
  const d = s.rdoors.slice().sort((a, b) => (pref.indexOf(a[3]) < 0 ? 99 : pref.indexOf(a[3])) - (pref.indexOf(b[3]) < 0 ? 99 : pref.indexOf(b[3])))[0];
  /* a free spot 1.5 from the door, toward the room's middle first */
  let spot = null;
  for (const r of [1.5, 1.9, 2.3]) {
    for (let i = 0; i < 16 && !spot; i++) {
      const a = Math.atan2(-d[0], -d[1]) + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 8, x = d[0] + Math.sin(a) * r, z = d[1] + Math.cos(a) * r;
      let free = false; try { free = !!P.ev("window.__free ? window.__free(" + x + "," + z + ") : false"); } catch (e) { free = false; }
      if (free) spot = [Math.round(x * 1000) / 1000, Math.round(z * 1000) / 1000];
    }
    if (spot) break;
  }
  if (!spot) { o.uses.push({ seat, key, door: d, from: [s.x, s.z], spot: null, F: null, note: "no free spot near the door" }); o.since = Date.now(); return o.uses; }
  o.busy = true;
  const F = Math.max(...pages.map((Q) => rs(Q, "RS.f"))) + 60;
  const use = { seat, key, door: d, from: [Math.round(s.x * 100) / 100, Math.round(s.z * 100) / 100], spot, F, stalledMs: Date.now() - o.since };
  for (const Q of pages) Q.ev(`(() => { const A = window.__RB.atF = window.__RB.atF || {}, prev = A[${F}]; A[${F}] = () => { if (prev) prev(); for (const h of g.ps) if (h.seat === ${seat} && (h.mwH === undefined || h.mwH === g.mwW) && !h.dead && !h.mwOut) { h.x = ${spot[0]}; h.z = ${spot[1]}; h.vx = h.vz = 0; h.kvx = h.kvz = 0; } }; (window.__doorAid = window.__doorAid || []).push(${JSON.stringify(use)}); return 1; })()`);
  o.uses.push(use); o.since = Date.now();
  until(() => pages.every((Q) => rs(Q, "Math.min(RS.f, RS.T.conf())") > F + 2), 30000, "door aid at " + F).then(() => { o.busy = false; }, () => { o.busy = false; use.note = "the step was not confirmed in 30 s"; });
  return o.uses;
}
/* ---------- Testing 1 Round 8: who hit whom, where an enemy was hurt, and what stood where when a check failed ---------- */
/* hitWatch(pages, w): on every client, for the next `n` steps, every hero-on-hero blow as the game lands it (pvpHurt: the one place a rival hero
   is hurt in a campaign match), with the step, the run, the attacker's and the target's seat and the target's health before and after; and every
   hero's health at the start of every step, read apart from the blow. A replayed step writes its entries again. Observation only. The match's
   own count (g.mwPvp) adds every blow in a run together and names nobody, so it cannot say that this attacker hurt this target */
function hitWatch(pages, n = 60 * 1200) {
  for (const P of pages) {
    const from = rs(P, "RS.f") + 2;
    P.ev(`(() => { if (!window.__hits) { const H = window.__hits = { by: new Map(), hp: new Map() }, hurt0 = pvpHurt;
        pvpHurt = function (b, dmg, kx, kz, x, away) { const RS = window.__RS, a = g.p, h0 = b.hp, r = hurt0.apply(this, arguments);
          if (RS.sim && r) { const k = RS.simF + '|' + (g.mwW | 0), l = H.by.get(k); if (l) l.push({ f: RS.simF, w: g.mwW | 0, a: a ? a.seat : null, b: b.seat, hp0: h0, hp1: b.hp, max: b.maxHp, src: x && x.src ? String(x.src) : away ? 'status' : null }); }
          return r; }; }
      const H = window.__hits, A = window.__RB.atF = window.__RB.atF || {}, to = ${from + n};
      for (let f = Math.max(${from}, H.to || 0); f < to; f++) { const prev = A[f], fr = f; A[f] = () => { if (prev) prev(); const k = fr + '|' + (g.mwW | 0); H.by.set(k, []); H.hp.set(k, g.ps.filter(q => q.seat >= 0).map(q => [q.seat, q.hp, q.maxHp])); if (fr % 600 === 0) for (const m of [H.by, H.hp]) for (const o of m.keys()) { if (+o.split('|')[0] < fr - 3600) m.delete(o); else break; } }; }
      H.to = Math.max(H.to || 0, to); return 1; })()`);
  }
}
const settledAll = (pages) => Math.min(...pages.map((P) => rs(P, "Math.min(RS.f, MW.ok, RS.T.conf())")));
/* the first blow by seat a on seat b after step `after` that every client has confirmed and holds alike, that cost the target health, also
   between the two steps' own readings, with no guard's health on the target; or null. rejected: blows that did not qualify, and why */
function agreedHit(pages, { a, b, after = 0 }) {
  const upTo = settledAll(pages) - 2, L = pages.map((P) => J(P, `[...window.__hits.by.values()].flat().filter(h => h.f > ${after} && h.f <= ${upTo} && h.a === ${a} && h.b === ${b})`)), rejected = [];
  for (const h of L[0]) {
    const hp = pages.map((P) => J(P, `[${h.f}, ${h.f + 1}].map(f => (window.__hits.hp.get(f + '|${h.w}') || []).find(q => q[0] === ${b}) || null)`)), key = JSON.stringify(h);
    const why = !L.every((l) => l.some((x) => JSON.stringify(x) === key)) || !hp.every((x) => JSON.stringify(x) === JSON.stringify(hp[0])) ? "the clients differ" : h.max >= 99999 || (hp[0][0] && hp[0][0][2] >= 99999) ? "the target is guarded" : !(h.hp1 < h.hp0) ? "no health lost" : !hp[0][0] || !(hp[0][1] ? hp[0][1][1] < hp[0][0][1] : h.hp1 === 0) ? "the step's own readings show no loss" : null;
    if (!why) return { hit: h, loss: h.hp0 - h.hp1, start: hp[0][0], next: hp[0][1], confirmed: pages.map((P) => rs(P, "RS.T.conf()")), settled: upTo, rejected };
    rejected.push({ f: h.f, hp0: h.hp0, hp1: h.hp1, why });
  }
  agreedHit.last = { a, b, after, settled: upTo, rejected };
  return null;
}
/* topUp(pages, seats): a test aid, on every client at one step: the chosen heroes are healed to their OWN full health (100 of 100, not the guard's),
   so that a first blow, and the swings already on their way when the pilot stops, do not also fell a hero who came to the fight half dead
   (a 3-way run of this round: P3 stood at 50 and fell 16 steps after the first blow, kept). They can be hurt and can fall. Recorded in
   window.__topUp; returns the step and each hero's health before and after */
async function topUp(pages, seats) {
  const F = Math.max(...pages.map((P) => rs(P, "RS.f"))) + 30, S = JSON.stringify(seats);
  for (const P of pages) P.ev(`(() => { const A = window.__RB.atF = window.__RB.atF || {}, prev = A[${F}]; A[${F}] = () => { if (prev) prev(); for (const q of g.ps) if (${S}.indexOf(q.seat) >= 0 && !q.dead && !q.mwOut && !q.down) { (window.__topUp = window.__topUp || {})[q.seat + '@${F}'] = [q.hp, q.maxHp]; q.hp = q.maxHp; } }; return 1; })()`);
  await until(() => pages.every((P) => rs(P, "Math.min(RS.f, RS.T.conf())") > F + 2), 30000, "top up at " + F);
  return { f: F, seats, healed: J(pages[0], "window.__topUp || {}") };
}
/* landBlow(pages, A, pl, { a, b, after }): A's pilot hunts until A's own page shows a blow by a on b, stops at once, and the blow then waits for
   its confirmation on every client. Hunting on until the confirmation came felled the target in 35 steps (a 3-way run of this round, kept).
   A blow that is not confirmed, or does not qualify, is kept in tries and the hunt goes on. gone(): the target or the hunter is out */
async function landBlow(pages, A, pl, o, { gone = () => false, ms = 60000, what = "a blow lands" } = {}) {
  const tries = []; let hit = null, after = o.after | 0;
  for (let k = 0; k < 12 && !hit && !gone(); k++) {
    let seen = 0; pl.plan.hold = false; pl.plan.hunt = true;
    try { await untilPlay(pages, () => (seen = J(A, `(() => { const l = [...window.__hits.by.values()].flat().filter(h => h.f > ${after} && h.a === ${o.a} && h.b === ${o.b}); return l.length ? l[0].f : 0; })()`)) || gone(), ms, what); }
    catch (e) { tries.push({ n: k + 1, seen: null, why: e.message.slice(0, 300) }); break; }
    finally { pl.plan.hunt = false; pl.plan.hold = true; }
    if (seen) await untilPlay(pages, () => !!(hit = agreedHit(pages, Object.assign({}, o, { after }))) || settledAll(pages) > seen + 12, 30000, "the blow at step " + seen + " is confirmed");
    tries.push({ n: k + 1, seen, confirmed: hit ? hit.hit.f : null, rejected: hit ? hit.rejected : (agreedHit.last || {}).rejected });
    if (!hit) after = seen || after;
  }
  return { hit, tries };
}
/* the standing enemies of a run that are hurt, hardest to lose first: no status running, most health left */
const HURT = `g.scene === 'hub' ? [] : g.enemies.filter(e => !e.dead && !e.off && !(e.spawnT > 0) && e.hp > 0 && e.hp < e.maxHp).map(e => ({ id: e.id, type: e.type, hp: e.hp, max: e.maxHp, st: !!(e.burn || e.shock || e.markT > 0), x: e.x, z: e.z })).sort((p, q) => p.st - q.st || q.hp - p.hp)`;
/* hurtFoe(pages, w, P, pl): an enemy that P's hero has hurt in run w, still there. The Round 7 test read the friend's page once and only then
   waited for a guard: by the time it looked again the enemy was dead (the retest's duel1, an empty list). Here the friend's pilot stops as
   soon as one is seen; the enemy counts when two settled steps, one after the other, show the same one, hurt and alive, on every client.
   An attempt that does not get there is kept with its readings and the pilot plays on. tries: { list, foe } */
async function hurtFoe(pages, w, P, pl, { max = 10, ms = 300000, tick } = {}) {
  const list = [];
  for (let k = 0; k < max; k++) {
    const seen = {}; await untilPlay(pages, () => { if (tick) tick(); const l = J(P, "RS.wid === " + w + " && !g.ui && !(g.trans > 0) ? " + HURT + " : []"); if (l.length) { seen.f = rs(P, "RS.f"); seen.foes = l.map((e) => [e.id, e.type, e.hp]); } return l.length > 0; }, ms, "the friend hurts an enemy (try " + (k + 1) + ")");
    pl.plan.hold = true;
    const a = await at(pages, w, HURT, "a hurt enemy"), b = await at(pages, w, HURT, "the same enemy again"), get = (r) => (r.recs[0] && r.recs[0][w] ? JSON.parse(r.recs[0][w]) : []);
    const A = get(a), B = get(b), foe = a.same && b.same ? B.find((e) => A.some((o) => o.id === e.id && o.type === e.type && e.hp <= o.hp)) : null;
    const t = { n: k + 1, seen, first: { f: a.F, same: a.same, foes: A.map((e) => [e.id, e.type, e.hp]) }, second: { f: b.F, same: b.same, foes: B.map((e) => [e.id, e.type, e.hp]) }, foe: foe ? foe.id : null, why: foe ? null : !a.same || !b.same ? "the clients differ" : !A.length ? "none left at the first settled step" : "none of them left at the second" };
    list.push(t); if (foe) return { list, foe: Object.assign({ f: b.F }, foe) };
    pl.plan.hold = false; await sleep(400);
  }
  return { list, foe: null };
}
/* one enemy of run w at the start of every step from now on, on every client: [id, type, health, dead] or null when it is not there */
function foeWatch(pages, w, id, n = 3000) {
  const from = Math.max(...pages.map((P) => rs(P, "RS.f"))) + 2;
  for (const P of pages) P.ev(`(() => { const M = window.__foe = new Map(), A = window.__RB.atF = window.__RB.atF || {}; for (let f = ${from}; f < ${from + n}; f++) { const prev = A[f], fr = f; A[f] = () => { if (prev) prev(); if ((g.mwW | 0) !== ${w}) return; const e = g.enemies.find(o => o.id === ${id}); M.set(fr, e ? [e.id, e.type, e.hp, !!e.dead] : null); }; } return 1; })()`);
  return { from, rows: (upTo) => pages.map((P) => J(P, `[...window.__foe.entries()].filter(r => r[0] <= ${upTo}).sort((p, q) => p[0] - q[0])`)) };
}
/* what a failure needs to be understood later, read at the moment it is found: each page's step, settled and confirmed steps, steps a second
   (since the match came on, and since the last reading), where its hero and every other hero stands, the enemies of the run it shows, the guards with their steps,
   the last blows, and each pilot's plan. A page that is closed says so */
function pace(pages) { const t0 = Date.now(), f0 = pages.map((P) => rs(P, "RS.f")), last = { t: t0, f: f0.slice() }; return { t0, f0, last, pages }; }
function snapshot(pages, pilots, pc) {
  const now = Date.now();
  return { wall: new Date(now).toISOString(), pages: pages.map((P, i) => { try {
    const r = J(P, `{ f: RS.f, ok: MW.ok, conf: RS.T.conf(), settled: Math.min(RS.f, MW.ok, RS.T.conf()), wid: RS.wid, me: RS.me, fin: !!RS.fin, res: MW.res ? MW.res.win : null, desync: RS.desync | 0, err: RS.err || '', scene: g.scene, area: g.area || null, ui: g.ui || null, trans: g.trans || 0, roomDone: !!g.roomDone, world: g.mwW | 0,
      hero: RS.lp ? { x: RS.lp.x, z: RS.lp.z, hp: RS.lp.hp, max: RS.lp.maxHp, home: RS.lp.mwH, out: RS.lp.mwOut || (RS.lp.dead ? 'dead' : null), bag: (RS.lp.mwBag || []).join('') } : null,
      heroes: g.ps.filter(q => q.seat >= 0).map(q => [q.seat, q.mwH, Math.round(q.x * 1000) / 1000, Math.round(q.z * 1000) / 1000, q.hp, q.maxHp, q.mwOut || (q.dead ? 'dead' : '')]), foes: g.enemies.slice(0, 24).map(e => [e.id, e.type, e.hp, e.maxHp, !!e.dead, e.spawnT > 0, Math.round(e.x * 100) / 100, Math.round(e.z * 100) / 100]),
      guards: window.__guard || [], pvp: g.mwPvp | 0, blows: window.__hits ? [...window.__hits.by.values()].flat().slice(-8) : null }`);
    const k = pc ? pc.pages.indexOf(P) : -1; if (k >= 0) { r.stepsPerSecond = { sinceOn: Math.round((r.f - pc.f0[k]) / Math.max(0.001, (now - pc.t0) / 1000) * 10) / 10, sinceLast: Math.round((r.f - pc.last.f[k]) / Math.max(0.001, (now - pc.last.t) / 1000) * 10) / 10 }; r.k = k; }
    return Object.assign({ label: P.label }, r); } catch (e) { return { label: P.label, closed: String(e).slice(0, 160) }; } }),
    pilots: (pilots || []).map((p) => ({ plan: Object.assign({}, p.plan), reach: p.st.reach, esc: p.st.esc | 0, trail: (p.st.trail || []).slice(-5), at: p.st.last ? [p.st.last.x, p.st.last.z, p.st.last.hp, p.st.last.scene, p.st.last.ui] : null })) };
}
/* keeps the pace fresh (a reading every 2 s) and returns the checker's own snapshot taker */
function recorder() {
  const R = { pc: null, t: null, on(pages) { R.off(); R.pc = pace(pages); let prev = { t: Date.now(), f: R.pc.f0.slice() }; R.t = setInterval(() => { try { const f = pages.map((P) => rs(P, "RS.f")); R.pc.last = prev; prev = { t: Date.now(), f }; } catch (e) { /* a page closed */ } }, 2000); if (R.t.unref) R.t.unref(); }, off() { if (R.t) clearInterval(R.t); R.t = null; }, take: (pages, pilots) => snapshot(pages, pilots, R.pc) };
  return R;
}
const WORLD = `({ scene: g.scene, area: g.area || null, room: g.areaRoom === undefined ? null : g.areaRoom, kind: g.kind, roomN: g.roomN, step: g.step, objective: g.kind && typeof KINDS !== 'undefined' && KINDS[g.kind] ? KINDS[g.kind].sub : null,
  gold: g.gold, insp: g.insp, fams: (g.fams || []).slice(), charms: (g.charms || []).map(c => c && (c.id || c)),
  en: g.enemies.filter(e => !e.dead).map(e => [e.id, e.type, Math.round(e.hp * 10) / 10, Math.round(e.x * 100) / 100, Math.round(e.z * 100) / 100]).slice(0, 12),
  hz: (g.hazards || []).length, pvp: g.mwPvp | 0,
  heroes: g.ps.filter(q => q.seat >= 0).map(q => [q.seat, q.mwH, Math.round(q.hp * 10) / 10, q.mwOut || (q.dead ? 'dead' : ''), (q.mwBag || []).join('')]) })`;

/* regression watch (MULTIPLAYER.md): counts every start of practice and of the old wave battle on this page */
const WATCH = `(() => { if (window.__watch) return; window.__watch = { practice: 0, battle: 0 };
  const sp = startPractice; startPractice = function () { window.__watch.practice++; return sp.apply(this, arguments); };
  const bc = Battle.create; Battle.create = function () { window.__watch.battle++; return bc.apply(this, arguments); }; })()`;
async function host(file, label) {
  const P = await makePage(file, label);
  P.ev(WATCH);
  P.ev("document.getElementById('onlineBtn').click()");
  lobbyBtn(P, /^Host a game$/);
  await until(() => P.ev("window.__NET.S.st") === "host" && P.ev("window.__NET.S.code"), 30000, label + " room code");
  return P;
}
async function join(file, label, code) {
  const P = await makePage(file, label);
  P.ev(WATCH);
  P.ev("document.getElementById('onlineBtn').click()");
  lobbyBtn(P, /^Join with a code$/);
  P.w.document.querySelector("#lobbyBody input").value = code;
  lobbyBtn(P, /^Join$/);
  await until(() => P.ev("window.__NET.S.accepted"), 30000, label + " accepted");
  return P;
}


module.exports = { tkBtn, NAV, setLink, makePage, sleep, until, untilPlay, lobbyBtns, lobbyBtn, rs, J, hud, hudBtn, log, LOOK, pilot, at, medic, guard, doorAid, WORLD, host, join, hitWatch, agreedHit, topUp, landBlow, hurtFoe, foeWatch, snapshot, recorder };
