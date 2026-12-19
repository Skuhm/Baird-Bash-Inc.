// An in-page pilot for real-browser match tests (duel-browser.cjs). It runs inside each game page, reads the game and plays its
// hero through the game's own controls: the move/attack/shoot/dash input the touch stick and buttons feed, clicks on the pick
// cards, the shop's Leave button and the match bar's buttons. It never moves a hero, changes health or edits the game.
// PILOT is page code: inject it with page.addScriptTag / evaluate, then call window.__pilot.start(plan).
"use strict";
const { NAV } = require("./nav.cjs");

const PILOT = NAV + `
window.__pilot = window.__pilot || (function () {
  const P = { plan: {}, st: { ticks: 0, picks: 0, shops: 0, buys: 0, uis: {}, trail: [] }, on: false, timer: 0 };
  const I = () => window.__T.input;
  const look = () => {
    /* plan.solo: a solo run on this page (no room), so the hero is g.p and every screen is this player's own */
    const RS = window.__RS, solo = !!P.plan.solo, me = solo ? g.p : RS && RS.lp;
    if (solo ? !me || g.mode !== 'play' : !RS || !RS.on || (!RS.mw && !P.plan.coop) || !me || RS.fin) return null;
    const live = q => !q.dead && !q.mwOut && !q.down;
    /* plan.coop: ordinary co-op (the rollback engine, no match) or a shared-world match (Arena, Possession). Each player answers the
       pick or shop on their own screen, so the pilot reads the screen that is showing; while someone else's pick holds the run it waits. */
    const vis = id => { const el = document.getElementById(id); return !!el && !el.classList.contains('hidden'); };
    const ui = solo || !RS.mw || P.plan.coop ? (vis('pick') && document.querySelector('#cards > *') ? 'pick' : vis('shop') ? 'shop' : g.ui ? 'wait' : null) : g.ui;
    return { ui, scene: g.scene, x: me.x, z: me.z, hp: me.hp, out: me.mwOut || (me.dead ? 'dead' : null), home: !solo && RS.mw ? me.mwH === g.mwW : true,
      w: g.mwW | 0, gold: g.gold, exit: !!g.exitOpen, W, D, trans: g.trans || 0, count: g.countT || 0, view: g.view, area: g.area || null,
      doors: g.scene === 'hub' ? (g.doors || []).filter(d => !d.locked).map(d => [d.x, d.kind === 'area' ? d.area : d.kind === 'stop' ? 'stop:' + d.stop : d.kind]) : [],
      en: g.enemies.filter(e => !e.dead && !e.off && !(e.spawnT > 0)).map(e => [e.x, e.z]),
      rivals: g.ps.filter(q => q !== me && q.seat >= 0 && q.team !== me.team && live(q)).map(q => [q.x, q.z, q.seat]),
      bag: (me.mwBag || []).slice(), nch: (g.choices || []).length, max: me.maxHp || 100, step: g.step | 0, areas: (g.areasDone || []).length,
      rdoors: g.exitOpen && g.rdoors ? g.rdoors.filter(d => !d.locked).map(d => [d.x, d.z, d.kind, d.reward || '', d.stop === undefined ? -1 : d.stop, d.armed ? 1 : 0]) : [],
      hearts: (g.hearts || []).map(h => [h.x, h.z]), coins: (g.coins || []).filter(c => !c.dead).map(c => [c.x, c.z]), vote: g.vote ? g.vote.n | 0 : 0, pz: !!g.pz };
  };
  const want = () => P.plan.want || (P.plan.buy >= 0 ? [0, 1, 2, 3].map(i => (i === P.plan.buy ? 1 : 0)) : null);
  let t = 0, side = 1, hubKey = '', visited = false, dashT = 0, matT = 0, offT = 0, detour = null, nstuck = 0, wp = null, wpT = 0, doorT = 0, prog = null, hopAt = -99, away = null;
  const hist = [];
  /* low walls (the Audit 2 hop fix of the jsdom pilots in tests/mw-lab.cjs, b15fd0f): the pilot hops a low wall or a pit when no
     walking path exists. Never in Possession, whose inputs stay as they were (a spirit's DASH jumps to another foe), and never
     when the plan says hop: false */
  const canHop = s => P.plan.hop !== false && !s.pz && s.view === 'top';
  const hop = () => { I().jump = true; hopAt = t; P.st.hops = (P.st.hops || 0) + 1; };
  const go = (s, tx, tz, attack, shoot) => {
    if (!attack && !(detour && detour.t > 0)) {
      const dist = Math.hypot(tx - s.x, tz - s.z);
      if (!prog || Math.abs(prog[0] - tx) > 0.3 || Math.abs(prog[1] - tz) > 0.3 || dist < prog[2] - 0.3) prog = [tx, tz, dist, t];
      else if (dist > 0.6 && t - prog[3] > 45) {
        P.st.esc = (P.st.esc || 0) + 1;
        for (let k = 0; k < 12; k++) {
          const a = Math.random() * Math.PI * 2, far = 1.8 + Math.random() * 2, x = s.x + Math.cos(a) * far, z = s.z + Math.sin(a) * far;
          if (window.__free(x, z)) { detour = { x, z, t: 30 }; break; }
        }
        prog = [tx, tz, dist, t]; wp = null;
      }
    }
    if (detour && detour.t > 0) { detour.t--; if (Math.hypot(detour.x - s.x, detour.z - s.z) < 0.3) detour.t = 0; else if (!attack) { tx = detour.x; tz = detour.z; } }
    else if (!attack && s.view === 'top' && Math.hypot(tx - s.x, tz - s.z) > 1.0) {
      if (!wp || --wpT <= 0 || Math.hypot(wp[0] - s.x, wp[1] - s.z) < 0.2 || wp[2] !== tx || wp[3] !== tz) {
        let n = window.__nav(s.x, s.z, tx, tz);
        if (!n && canHop(s)) n = window.__nav(s.x, s.z, tx, tz, true);
        wp = n ? [n[0], n[1], tx, tz, !!n[2], !!n[3]] : null; wpT = 5;
      }
      if (wp) { tx = wp[0]; tz = wp[1]; }
      /* the way on goes through a prop that breaks (a crate): swing while walking into it */
      if (wp && wp[5]) attack = true;
      /* the way on crosses a low wall or a pit within the next steps: hop (a fresh press, so the game sees an edge) */
      if (wp && wp[4] && canHop(s) && t - hopAt > 9) hop();
      else I().jump = false;
    }
    let dx = tx - s.x, dz = tz - s.z;
    const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
    const k = d < 0.25 ? 0 : 1;
    Object.assign(I(), { moveX: dx * k, moveY: dz * k, attack: !!attack, shoot: !!shoot });
  };
  /* a free spot 2 to 2.8 from the door that the path finder can reach, nearest the room's middle first */
  const awaySpot = (s, d) => {
    const c = [];
    for (const r of [2.0, 2.4, 2.8]) for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, x = d[0] + Math.cos(a) * r, z = d[1] + Math.sin(a) * r; if (window.__free(x, z)) c.push([x, z]); }
    c.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]));
    for (const q of c.slice(0, 10)) if (window.__nav(s.x, s.z, q[0], q[1]) || (canHop(s) && window.__nav(s.x, s.z, q[0], q[1], true))) return [q[0], q[1], d[0], d[1]];
    return null;
  };
  const stop = () => Object.assign(I(), { moveX: 0, moveY: 0, attack: false, shoot: false, dash: false, jump: false });
  const clickHud = c => { const b = document.querySelector('#mwHud button[data-c="' + c + '"], #mwShop button[data-c="' + c + '"]'); if (b && !b.disabled) { b.click(); return true; } return false; };
  const tick = () => {
    if (!P.on) return;
    t++; P.st.ticks++;
    if (t - hopAt >= 2 && I().jump) I().jump = false;
    let s = null; try { s = look(); } catch (e) { s = null; }
    P.st.last = s;
    if (s) { const k = [s.scene, s.step, s.ui, s.area].join('/'); if (k !== P.st.lastK) { P.st.lastK = k; P.st.trail.push(k + ' g' + s.gold + ' t' + t); if (P.st.trail.length > 30) P.st.trail.shift(); } }
    const plan = P.plan;
    if (!s || s.out) { stop(); return; }
    /* plan.hitOnce: hunt a rival until this hero has landed one hit on a hero, then hold. Read every tick here in the page, so the
       hunt ends at the first hit and a visit with a Visitor Pass does not run on into a kill before the test can call the retreat
       (Audit 2 re-audit, duel-browser run 6) */
    if (plan.hunt && plan.hitOnce) {
      const seat = ((window.__RS && window.__RS.lp) || g.p).seat, n = [...(window.__heroHits || [])].filter(k => k.split('|')[2] === String(seat)).length;
      if (plan.hitOnce === true) plan.hitOnce = { n };
      else if (n > plan.hitOnce.n) { plan.hunt = false; plan.hold = true; P.st.hitOnceAt = t; }
    }
    if (plan.hold && !s.ui) { stop(); return; }
    if (s.ui) {
      stop();
      P.st.uis[s.ui] = (P.st.uis[s.ui] || 0) + 1;
      if (s.ui === 'wait') return;
      if (s.ui === 'pick') {
        if (t % 3 === 0) { const cards = document.querySelectorAll('#cards > *'); const i = Math.min(plan.pick | 0, Math.max(0, cards.length - 1)); if (cards[i]) { cards[i].click(); P.st.picks++; } }
      } else if (s.ui === 'shop') {
        const w = want();
        if (w && !plan.bought) {
          const bag = (window.__RS.lp && window.__RS.lp.mwBag) || [];
          for (let k = 0; k < 4; k++) if ((bag[k] | 0) < w[k] && clickHud('T,' + k + ',0')) { P.st.buys++; break; }
          const bag2 = (window.__RS.lp && window.__RS.lp.mwBag) || [];
          if (w.every((n, k) => (bag2[k] | 0) >= n)) { plan.bought = true; if (plan.holdAfterBuy) plan.hold = true; }
        }
        /* charmShop: buy charms on the shop's Charms tab while gold above plan.keep remains, as a player building a charm row would */
        if (plan.charmShop && s.home && !P.st.chSoldOut) {
          const tabB = document.querySelector('#shopTabs button[data-t="ch"]');
          if (tabB && !tabB.classList.contains('on')) { if (t % 3 === 0) tabB.click(); return; }
          const cards = [...document.querySelectorAll('#forSale button.card')].filter(b => !b.disabled).map(b => [b, +((/(\d+) gold/.exec(b.textContent) || [0, 999])[1])]);
          const ok = cards.find(c => s.gold - c[1] >= (plan.keep | 0));
          if (ok) { if (t % 4 === 0) { ok[0].click(); P.st.charmBuys = (P.st.charmBuys | 0) + 1; } return; }
          P.st.chSoldOut = true;
        }
        /* shopWait: stay in the shop with enough gold, so the test can click the purchase itself */
        if (plan.shopWait && !plan.bought && s.gold >= (plan.price | 0) && s.areas >= (plan.shopAfter | 0)) return;
        if (t % 4 === 0 && (plan.bought || !w || s.gold < (plan.price | 0))) { const lb = document.getElementById('leaveBtn'); if (lb) lb.click(); P.st.shops++; }
      } else if (t % 5 === 0) { const cards = document.querySelectorAll('#cards > *'); if (cards[0]) cards[0].click(); }
      return;
    }
    P.st.chSoldOut = false;
    if (s.trans > 0 || s.count > 0) { stop(); return; }
    hist.push([s.x, s.z]); if (hist.length > 14) hist.shift();
    if (hist.length === 14 && Math.hypot(hist[0][0] - s.x, hist[0][1] - s.z) < 0.35 && Math.hypot(I().moveX, I().moveY) > 0.5 && !(detour && detour.t > 0)) {
      nstuck++; side = nstuck % 2 ? 1 : -1;
      if (canHop(s) && nstuck % 3 === 1 && t - hopAt > 9) { hop(); hist.length = 0; return; }
      if (s.view === 'top' && wp && nstuck % 4) wpT = 0;
      else { const mx = I().moveX, mz = I().moveY, far = 1.6 + Math.min(3, nstuck * 0.5); detour = { x: s.x - mz * side * far - mx * 0.9, z: s.z + mx * side * far - mz * 0.9, t: 24 }; }
      hist.length = 0;
    }
    if (hist.length === 14 && Math.hypot(hist[0][0] - s.x, hist[0][1] - s.z) > 2) nstuck = 0;
    const near = list => list.map(q => [Math.hypot(q[0] - s.x, q[1] - s.z), q]).sort((a, b) => a[0] - b[0])[0];
    const low = s.hp < s.max * 0.45;
    if (dashT > 0) { dashT--; I().dash = false; }
    if (plan.hunt && s.rivals.length) {
      const [d, q] = near(s.rivals);
      if (d < 1.0) go(s, q[0] + (q[1] - s.z) * 0.6, q[1] - (q[0] - s.x) * 0.6, true, false);
      else go(s, q[0], q[1], d < 1.8, d > 2.2 && t % 6 < 3);
    } else if (s.scene === 'hub') {
      const key = s.w + ':' + s.step + ':' + s.areas;
      if (key !== hubKey) { hubKey = key; visited = false; }
      const wantBuy = (!!want() || plan.shopWait) && !plan.bought && s.gold >= (plan.price | 0) && s.home && s.areas >= (plan.shopAfter | 0);
      if ((wantBuy || !visited) && !plan.stay) {
        const onMat = Math.hypot(s.x - (s.W - 1.9), s.z - 1.6) < 0.5;
        matT = onMat ? matT + 1 : 0;
        if (offT > 0) { offT--; go(s, s.W - 1.9, 3.4, false, false); } else go(s, s.W - 1.9, 1.6, false, false);
        if (onMat) visited = true;
        if (matT > 12) { offT = 12; matT = 0; }
      } else if (plan.stay) stop();
      else {
        /* plan.stops: on the map route, the stop indices to take, in order of preference */
        const pref = (plan.stops && plan.stops.map(i => s.doors.find(d => d[1] === 'stop:' + i)).find(Boolean)) || s.doors.find(d => d[1] === plan.route) || s.doors.find(d => d[1] === 'crawl') || s.doors[0];
        if (pref) go(s, pref[0], -s.D - 1.5, false, false); else stop();
      }
    } else if (low && s.hearts.length) { const [, h] = near(s.hearts); go(s, h[0], h[1], false, false); }
    else if (plan.stay && !s.en.length) stop();
    else if (s.en.length) {
      const [d, q] = near(s.en);
      const crowd = s.en.filter(e => Math.hypot(e[0] - s.x, e[1] - s.z) < 2.2).length;
      if ((crowd >= 3 || (low && d < 1.3)) && dashT <= 0) { go(s, s.x - (q[0] - s.x), s.z - (q[1] - s.z), false, false); I().dash = true; dashT = 8; }
      else if (plan.dashy && d > 1.2 && d < 3.2 && dashT <= 0 && t % 24 === 0) { go(s, q[0], q[1], false, false); I().dash = true; dashT = 6; }
      else if (d < 0.95) go(s, q[0] + (q[1] - s.z) * 0.8, q[1] - (q[0] - s.x) * 0.8, true, false);
      else if (d < 2.2) go(s, q[0], q[1], true, false);
      else go(s, q[0], q[1], false, t % 7 < 4);
    } else if (s.exit && s.rdoors.length) {
      const pref = plan.rewards || [];
      const want = plan.stops && plan.stops.map(i => s.rdoors.find(x => x[2] === 'stop' && x[4] === i)).find(Boolean);
      const d = want || s.rdoors.slice().sort((a, b) => (pref.indexOf(a[3]) < 0 ? 99 : pref.indexOf(a[3])) - (pref.indexOf(b[3]) < 0 ? 99 : pref.indexOf(b[3])))[0];
      /* a run with one hero takes a door only once the game has armed it, after the hero stood more than 0.9 from it, so a door that
         opens where the hero stands needs a step away first. That step goes by the path finder to a spot 2 or more from the door: a
         straight step back can be walled in by a raised slab or a pit, which left the pilot at a door it could not take
         (Audit 2 re-audit, duel-browser run 5) */
      if (s.vote <= 1 && !d[5] && Math.hypot(d[0] - s.x, d[1] - s.z) < 0.95) {
        if (!away || away[2] !== d[0] || away[3] !== d[1]) away = awaySpot(s, d);
        if (away) { go(s, away[0], away[1], false, false); return; }
      }
      if (Math.hypot(d[0] - s.x, d[1] - s.z) < 0.6) doorT++; else doorT = 0;
      /* in a shared run a door is a vote with a countdown (Task 8): stay in it while the vote runs */
      if (doorT > (s.vote > 1 ? 220 : 15)) { doorT = 0; detour = { x: d[0], z: d[1] + 1.8, t: 20 }; }
      go(s, d[0], d[1], false, false);
    } else if (s.exit) go(s, 0, -s.D - 1.5, false, false);
    else if (s.coins.length) { const [, c] = near(s.coins); go(s, c[0], c[1], false, false); }
    else go(s, Math.sin(t / 9) * 2, Math.cos(t / 13) * 2, false, false);
  };
  /* the pilot plays through the touch stick and buttons' input, so the page is a touch device: one touch on an empty part of the screen
     while the game is in play, as a player's first touch would (Audit 2 re-audit, duel-browser). Without it, the test's own mouse
     clicks on the menus made the game a mouse game, whose sword swings toward the pointer, so the pilot swung at wherever the last
     click left the pointer and rarely hit what it fought */
  const touch = () => {
    if (P.touched || document.documentElement.classList.contains('touch') || g.mode !== 'play' || g.ui) return;
    const o = { pointerType: 'touch', pointerId: 4321, isPrimary: true, clientX: Math.round(innerWidth * 0.62), clientY: Math.round(innerHeight * 0.12), bubbles: true, cancelable: true };
    document.dispatchEvent(new PointerEvent('pointerdown', o)); document.dispatchEvent(new PointerEvent('pointerup', o));
    P.touched = document.documentElement.classList.contains('touch');
  };
  P.start = plan => { P.plan = plan || {}; P.on = true; clearInterval(P.timer); P.timer = setInterval(() => { try { if (P.plan.touch !== false) touch(); tick(); } catch (e) { P.st.err = String(e && e.message); } }, 70); };
  P.stop = () => { P.on = false; clearInterval(P.timer); stop(); };
  P.set = o => Object.assign(P.plan, o);
  return P;
})();
`;

/* combat recorder, page code: every hit the hit chain resolves in the run on screen, with the attacker's build at that moment.
   Steps played again after a rollback overwrite their first record, so each (step, run, attacker, target) keeps its final value. */
const RECORDER = `
(() => {
  if (window.__hits) return;
  window.__hits = new Map();
  const ch = calcHit;
  calcHit = function (src, e, base, o) {
    const RS = window.__RS, hpBefore = e && typeof e.hp === 'number' ? e.hp : null;
    const fam = e ? sharedPool(e) : 0;
    const x = ch.apply(this, arguments);
    try {
      if (RS && RS.on && RS.mw && RS.sim && g.p && e) {
        const isHero = g.ps.indexOf(e) >= 0;
        const key = RS.simF + '|' + g.mwW + '|' + g.p.seat + '|' + src + '|' + (isHero ? 'h' + e.seat : (e.id || e.uid || e.type));
        window.__hits.set(key, { f: RS.simF, w: g.mwW, seat: g.p.seat, src, base, pool: Math.round(x.pool * 1000) / 1000, mult: Math.round(x.mult * 1000) / 1000, dmg: Math.round(x.dmg * 10) / 10,
          crit: x.crit, famPool: Math.round(fam * 1000) / 1000, trig: x.trig.map(i => g.charms[i]), charms: g.charms.filter(Boolean), fams: (g.fams || []).slice(),
          powers: Object.keys(g.bl || {}).filter(k => g.bl[k] > 0).map(k => k + ':' + g.bl[k]), insp: g.insp, target: isHero ? 'hero' + e.seat : e.type,
          tid: isHero ? -1 : (e.id || 0), hpBefore: hpBefore === null ? null : Math.round(hpBefore * 10) / 10, kills: hpBefore !== null && x.dmg >= hpBefore, baseKills: hpBefore !== null && base >= hpBefore,
          /* the same hit without the charm row (charms act after the pool) and without the family powers' part of the pool */
          noCharm: Math.round(base * (1 + x.pool) * 10) / 10, noFamily: Math.round(base * (x.mult - fam) * 10) / 10 });
        if (window.__hits.size > 6000) window.__hits.delete(window.__hits.keys().next().value);
        if (isHero) (window.__heroHits = window.__heroHits || new Set()).add(key);   // hits on heroes, kept whole (plan.hitOnce counts them)
      }
    } catch (err) { /* records only */ }
    return x;
  };
})();
`;

module.exports = { PILOT, RECORDER };
