// 07.58, 07.59, 07.60, 07.91, 07.93 · Workshop opportunities and offers on natural routes (runtime-59-sort.md, group 1, jsdom).
// The whole game page in jsdom on the opt-in branching map (CampaignMap.forGame, as a solo map run makes it), many seeds, no injected
// route conditions or powers: the map, its zones, its doors and every card hand are the game's own. A walker (the PT helper from
// tests/map-progression.cjs, loaded from that file) takes doors at random or by a stated policy and answers picks with a policy.
// Test aid, labelled: each room is ended by the test as a win (or a loss where stated) once entered; the hero is kept at full health.
// So bot timing is rooms, not seconds, and fights are not played.
//   07.58 Bounty Doors on the shortest runs (0 and 1 wins): where the marked door appears, a clean win pays one die, a hit none,
//         passing the door ends the offer, and how often a shortest run has no Bounty at all (a side-view second stretch).
//   07.59 Backbeat with every merchant skipped and after standalone Drum Vaults bosses: listed at the first shop opened after any Drum
//         Vaults stop, never used up by a skipped merchant, once per run.
//   07.60 Twin Lessons after earlier picks: at every boss prize, offered exactly when the build (from its own natural picks) holds a Duo
//         with a levelable base power in each family, for the newest such Duo; taking it levels both and pays 10 gold.
//   07.91 First usable Duo on the shortest route from natural offers: the room of the first Duo offer and first Duo taken.
//   07.93 Offer exhaustion and duplicates on long runs: no hand repeats a card, offers no maxed power or owned charm, and an empty
//         pool pays its gold instead.
// Run: NODE_PATH=<jsdom, three@0.128.0> node tests/rt/a-natural.cjs [index.html] [seeds] [out.json]
"use strict";
const fs = require("fs"), path = require("path");
const { makePage, sleep } = require("../net-lab.cjs");
const file = process.argv[2] || path.join(__dirname, "..", "..", "index.html");
const SEEDS = +(process.argv[3] || 30);
const OUT = process.argv[4] || "/tmp/natural.json";
const html = fs.readFileSync(file, "utf8").replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK");
const mp = fs.readFileSync(path.join(__dirname, "..", "map-progression.cjs"), "utf8");
const HELP = mp.slice(mp.indexOf("window.PT = "), mp.indexOf("})(); 'ok'`;") + "})(); 'ok'".length);
const OFFERS = `window.OF = (() => {
  const log = []; let on = false, base = 0;
  const _show = showPick;
  showPick = function (k, l) {
    if (on) {
      const ids = (l || []).map(b => b && b.id);
      const pw = (l || []).filter(b => b && PW[b.id]).map(b => [b.id, lv(b.id), PW[b.id].max, !!b.duo, !!b.evo]);
      const owned = (g.charms || []).filter(Boolean);
      log.push({ k, ids, pw, ch: k === 'charm' ? ids.filter(id => owned.indexOf(id) >= 0) : [], room: (g.roomN | 0) - base, at: g.route ? g.route.at : -2, gold: g.gold });
    }
    return _show(k, l);
  };
  let empties = 0; const _pop = popMe; popMe = function (t, c) { if (on && /No eligible cards/.test(t)) empties++; return _pop(t, c); };
  return { log, start() { log.length = 0; empties = 0; on = true; base = g.roomN | 0; }, stop() { on = false; }, empties: () => empties };
})(); 'ok'`;

(async () => {
  const p = await makePage(file, "natural", { html });
  const ev = (c) => p.ev(c);
  const J = (c) => JSON.parse(ev("JSON.stringify((() => {" + c + "})())"));
  await sleep(300);
  ev(HELP); ev(OFFERS);
  const results = [], data = {};
  const check = (id, name, ok, info) => { results.push({ id, name, ok: !!ok, info }); console.log((ok ? "PASS " : "FAIL ") + "[" + id + "] " + name + (ok ? "" : " " + JSON.stringify(info).slice(0, 1500))); };
  const note = (id, k, v) => { (data[id] = data[id] || {})[k] = v; console.log("note [" + id + "] " + k + ": " + JSON.stringify(v).slice(0, 600)); };

  const ON = (id) => !process.env.ONLY || process.env.ONLY.split(",").includes(id);
  /* ---------- 07.58 Bounty Doors on the shortest runs ---------- */
  if (ON("07.58")) {
    const runs = [];
    for (const wins of [0, 1]) for (let s = 1; s <= SEEDS; s++) {
      for (const mode of ["take-clean", "take-hit", "pass"]) {
        const r = J(`PT.reset('repeat', { bounty: 1 }); PT.start(${wins}, ${1000 + s}); PT.setPolicy(PT.first); let seen = [], passed = [];
          const w = PT.walk({ room: rooms => { const b = rooms.find(d => d.bounty), si = g.route.log.filter(L => L.t === 'stretch').length;
              if (b) seen.push({ si, nDoors: rooms.length });
              if (b && '${mode}' === 'pass') { const o = rooms.find(d => !d.bounty); if (o) { passed.push(si); return o; } }
              return b || rooms[0]; }, hit: n => '${mode}' === 'take-hit' });
          return { wins: ${wins}, seed: ${1000 + s}, mode: '${mode}', seen, passed, took: w.bounty, dice: w.dice, views: w.views, end: w.mode, stretches: g.route.log.filter(L => L.t === 'stretch').length };`);
        runs.push(r);
      }
    }
    const bad = { where: [], pay: [], after: [], end: [] };
    let none = 0, noneSide = 0;
    for (const r of runs) {
      if (r.end !== "win") bad.end.push([r.seed, r.mode, r.end]);
      const second = r.views.filter((v) => v.startsWith("1:"));   /* views are 'stretchIndexBefore:view' per room; stretch 2 is index 1 */
      const side2 = second.length && second[0].endsWith(":side");
      // the first room door of stretch 2 is the first ordinary fork in it: the marked door appears there only
      if (r.seen.some((x) => x.si !== 1)) bad.where.push([r.seed, r.mode, r.seen]);
      if (!r.seen.length) { none++; if (side2) noneSide++; }
      if (r.mode !== "pass") for (const b of r.took) { const d = r.dice[b.n - 1] | 0; if (d !== (r.mode === "take-clean" ? 1 : 0)) bad.pay.push([r.seed, r.mode, b, d]); }
      if (r.mode === "pass" && r.took.length) bad.after.push([r.seed, r.took]);
      if (r.mode !== "pass" && r.took.length !== r.seen.length) bad.pay.push([r.seed, r.mode, "marked door seen but not taken", r.seen, r.took]);
      if (r.seen.length > 1 && r.mode !== "pass") bad.where.push([r.seed, r.mode, "more than one marked door", r.seen]);
    }
    note("07.58", "runs", runs.length);
    note("07.58", "shortest runs with no Bounty Door at all", { none, sideViewSecondStretch: noneSide, of: runs.length });
    check("07.58", "on natural shortest maps the marked door appears only at the first ordinary fork of the second stretch, once per run", !bad.where.length, bad.where.slice(0, 6));
    check("07.58", "a clean win through the marked door pays one Lucky Die, a damaged win none", !bad.pay.length, bad.pay.slice(0, 6));
    check("07.58", "passing the marked door ends that offer (no Bounty taken later in the run)", !bad.after.length, bad.after.slice(0, 6));
    check("07.58", "every walked shortest run reached its win", !bad.end.length, bad.end.slice(0, 6));
    check("07.58", "a shortest run with no Bounty Door is one whose second stretch is a side-view zone (the stated exclusion)", none === noneSide, { none, noneSide });
  }

  /* ---------- 07.59 Backbeat: every merchant skipped, and after standalone Drum Vaults bosses ---------- */
  if (ON("07.59")) {
    const cases = [];
    for (const wins of [0, 4, 10]) for (let s = 1; s <= SEEDS; s++) {
      for (const pol of ["skip-all-but-last", "shop-each"]) {
        const r = J(`PT.reset('repeat', { beat: 1 }); const seed = ${2000 + s} + ${wins} * 100; PT.start(${wins}, seed); PT.setPolicy(PT.first);
          const R = g.route, kinds = R.stops.map(S => S.t + (S.z ? ':' + S.z : ''));
          let drumAt = -1, shops = [], skipped = 0;
          PT.walk({
            door: (ds, here) => {
              const nonM = ds.filter(d => R.stops[d.stop].t !== 'merchant');
              if ('${pol}' === 'skip-all-but-last' && nonM.length) { skipped += ds.length - nonM.length; return nonM[Math.floor(PT.rnd() * nonM.length)]; }
              return ds[Math.floor(PT.rnd() * ds.length)];
            },
            after: S => { if (S.z === 'drum' && drumAt < 0) drumAt = g.route.log.length; },
            win: S => { if (S.z === 'drum' && drumAt < 0) drumAt = g.route.log.length; },
            hub: i => { const S = R.stops[i]; if (!S || S.t !== 'merchant' || shops.some(x => x.i === i)) return;
              const afterDrum = g.route.log.some(L => L.z === 'drum');
              openShop(); const beat = (g.stock || []).filter(it => it.b === 'beat').length; leaveShop();
              shops.push({ i, afterDrum, beat }); }
          });
          const drumKinds = g.route.log.filter(L => L.z === 'drum').map(L => L.t);
          return { seed, wins: ${wins}, pol: '${pol}', drumKinds, shops, skipped, end: g.mode };`);
        cases.push(r);
      }
    }
    const bad = { first: [], before: [], twice: [] };
    let firstAfter = 0, afterStandalone = 0, allSkipped = 0;
    for (const c of cases) {
      const i = c.shops.findIndex((x) => x.afterDrum);
      c.shops.forEach((x, k) => { if (!x.afterDrum && x.beat) bad.before.push([c.seed, c.pol, x]); if (x.afterDrum && k > i && x.beat) bad.twice.push([c.seed, c.pol, c.shops]); });
      if (i >= 0) { firstAfter++; if (c.shops[i].beat !== 1) bad.first.push([c.seed, c.pol, c.drumKinds, c.shops]); if (c.drumKinds.some((k) => k === "mini" || k === "boss")) afterStandalone++; }
      if (c.pol === "skip-all-but-last" && c.skipped && !c.shops.length) allSkipped++;
    }
    note("07.59", "runs", { cases: cases.length, withShopAfterDrum: firstAfter, ofWhichAfterAStandaloneDrumBoss: afterStandalone, runsWithEveryMerchantSkipped: allSkipped });
    check("07.59", "Backbeat is listed at the first shop opened after any Drum Vaults stop (stretch or standalone boss), however many merchants were skipped", !bad.first.length && firstAfter > 0, bad.first.slice(0, 6));
    check("07.59", "Backbeat is never listed at a shop before any Drum Vaults stop", !bad.before.length, bad.before.slice(0, 6));
    check("07.59", "Backbeat is listed once per run (not again at a later shop)", !bad.twice.length, bad.twice.slice(0, 6));
    check("07.59", "natural maps produced post-Drum standalone bosses before a shop", afterStandalone > 0, afterStandalone);
  }

  /* ---------- 07.60 Twin Lessons after earlier picks ---------- */
  if (ON("07.60")) {
    const prizes = [];
    for (const wins of [0, 6, 10]) for (let s = 1; s <= SEEDS; s++) {
      const r = J(`PT.reset('repeat', { twins: 1 }); PT.start(${wins}, ${3000 + s}); PT.setPolicy(PT.duoSeeker);
        const seen = [];
        const _show2 = showPick; let took = null;
        PT.setPolicy((k, ch) => {
          if (k === 'prize') {
            const duos = DUOS.filter(D => lv(D.id) > 0).map(D => D.id), acq = pwk(g.p).acq.slice();
            const lvl = {}; for (const P of POWERS) if (lv(P.id) > 0) lvl[P.id] = [lv(P.id), P.max, P.fam, !!(P.duo || P.evo || P.rule)];
            const i = ch.findIndex(b => b.id === 'twins');
            const rec = { at: g.route.at, t: (g.route.stops[g.route.at] || {}).t, offered: i >= 0, n: ch.length, duos, acq, lvl, pair: twinPair(), gold: g.gold };
            if (i >= 0) { rec.before = rec.pair.map(id => lv(id)); seen.push(rec); took = rec; return i; }
            seen.push(rec); return 0;
          }
          return PT.duoSeeker(k, ch);
        });
        const _tw = wkTwins; window.__tw = [];
        wkTwins = function () { const pr = twinPair(), b = pr ? pr.map(id => lv(id)) : null, g0 = g.gold; _tw.apply(this, arguments); window.__tw.push({ pr, b, a: pr ? pr.map(id => lv(id)) : null, gold: g.gold - g0 }); };
        const w = PT.walk({});
        wkTwins = _tw;
        seen.filter(x => x.offered).forEach((x, i) => { const t = window.__tw[i]; if (t) { x.before = t.b; x.after = t.a; x.goldGain = t.gold; x.appliedPair = t.pr; } });
        PT.setPolicy(PT.first);
        return { seed: ${3000 + s}, wins: ${wins}, seen, end: w.mode };`);
      for (const x of r.seen) prizes.push(Object.assign({ seed: r.seed, wins: r.wins }, x));
    }
    const DUOS = J("return DUOS.map(D => ({ id: D.id, fams: D.fams }))");
    const bad = { offerWrong: [], missed: [], pairWrong: [], pay: [], mini: [] };
    let offered = 0, notOffered = 0, withDuo = 0;
    for (const x of prizes) {
      if (x.t === "mini") bad.mini.push([x.seed, x.at]);
      // independent reading: the newest held Duo (by acquisition order) with a levelable base power in each family
      const held = x.duos.slice().sort((a, b) => x.acq.lastIndexOf(b) - x.acq.lastIndexOf(a));
      if (held.length) withDuo++;
      let want = null;
      for (const d of held) {
        const D = DUOS.find((q) => q.id === d);
        const best = (f) => Object.entries(x.lvl).filter(([id, v]) => v[2] === f && !v[3] && v[0] > 0 && v[0] < v[1]).sort((a, b) => b[1][0] - a[1][0])[0];
        const a = best(D.fams[0]), b = best(D.fams[1]);
        if (a && b) { want = [a[0], b[0]]; break; }
      }
      if (!!want !== x.offered) (x.offered ? bad.offerWrong : bad.missed).push([x.seed, x.at, held, want, x.pair]);
      if (x.offered) {
        offered++;
        if (want && JSON.stringify(want.map((id) => x.lvl[id][0])) !== JSON.stringify(x.pair.map((id) => x.lvl[id][0]))) bad.pairWrong.push([x.seed, want, x.pair]);
        if (!x.after || x.after[0] !== x.before[0] + 1 || x.after[1] !== x.before[1] + 1 || x.goldGain !== 10 || JSON.stringify(x.appliedPair) !== JSON.stringify(x.pair)) bad.pay.push([x.seed, x.pair, x.appliedPair, x.before, x.after, x.goldGain]);
      } else notOffered++;
    }
    note("07.60", "boss prizes seen", { prizes: prizes.length, withADuoHeld: withDuo, twinOffered: offered, notOffered });
    check("07.60", "Twin Lessons is offered at a boss prize only when the build holds a Duo with a levelable base power in each family", !bad.offerWrong.length, bad.offerWrong.slice(0, 6));
    check("07.60", "Twin Lessons is offered whenever such a Duo is held (rechecked after the earlier picks)", !bad.missed.length, bad.missed.slice(0, 6));
    check("07.60", "the offered pair is the newest qualifying Duo's highest-level levelable base powers", !bad.pairWrong.length, bad.pairWrong.slice(0, 6));
    check("07.60", "taking Twin Lessons gives one level to each named power and 10 gold, at the moment it is taken", !bad.pay.length, bad.pay.slice(0, 6));
    check("07.60", "no prize hand after a Manager (mini) stop", !bad.mini.length, bad.mini.slice(0, 6));
    check("07.60", "natural picks reached Twin Lessons offers", offered > 0, offered);
  }

  /* ---------- 07.91 First usable Duo on the shortest route, natural offers ---------- */
  if (ON("07.91")) {
    const runs = [];
    for (const wins of [0, 1]) for (let s = 1; s <= SEEDS * 2; s++) {
      const r = J(`PT.reset('fresh'); PT.start(${wins}, ${4000 + s}); PT.setPolicy(PT.duoSeeker); OF.start();
        let takenAt = null; const w = PT.walk({ after: () => {}, win: () => {} });
        OF.stop(); PT.setPolicy(PT.first);
        const firstOffer = OF.log.find(h => h.pw.some(x => x[3]));
        const held = DUOS.filter(D => lv(D.id) > 0).map(D => D.id);
        return { seed: ${4000 + s}, wins: ${wins}, rooms: w.rooms | 0, offerRoom: firstOffer ? firstOffer.room : null, held, end: w.mode,
          firstTakenRoom: (() => { for (const h of OF.log) { const d = h.pw.find(x => x[3]); if (d) return h.room; } return null; })() };`);
      runs.push(r);
    }
    const offered = runs.filter((r) => r.offerRoom !== null), taken = runs.filter((r) => r.held.length);
    const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; };
    note("07.91", "shortest runs", { runs: runs.length, withADuoOffer: offered.length, withADuoHeldAtTheEnd: taken.length, offerRoomMedian: med(offered.map((r) => r.offerRoom)),
      offerRoomRange: offered.length ? [Math.min(...offered.map((r) => r.offerRoom)), Math.max(...offered.map((r) => r.offerRoom))] : null, roomsPerRunMedian: med(runs.map((r) => r.rooms)) });
    check("07.91", "every natural shortest run finished (walked to the Chief Executive)", runs.every((r) => r.end === "win"), runs.filter((r) => r.end !== "win").slice(0, 5));
    check("07.91", "natural offers produce a usable Duo on the shortest route (an offer in most runs, taken by the Duo-chasing policy)", offered.length >= runs.length * 0.5 && taken.length > 0, { offered: offered.length, taken: taken.length, of: runs.length });
  }

  /* ---------- 07.93 Offer exhaustion and duplicates, long natural runs ---------- */
  if (ON("07.93")) {
    let hands = 0, empties = 0; const bad = { dup: [], maxed: [], owned: [], empty: [] };
    for (const pol of ["first", "duoSeeker"]) for (let s = 1; s <= SEEDS; s++) {
      const r = J(`PT.reset('repeat'); PT.start(10, ${5000 + s}); PT.setPolicy(PT.${pol}); OF.start();
        const w = PT.walk({}); OF.stop(); PT.setPolicy(PT.first);
        return { seed: ${5000 + s}, log: OF.log, empties: OF.empties(), end: w.mode };`);
      hands += r.log.length; empties += r.empties;
      for (const h of r.log) {
        const ids = h.ids.filter(Boolean);
        if (new Set(ids).size !== ids.length && h.k !== "prize") bad.dup.push([r.seed, h.k, ids]);
        for (const x of h.pw) if (x[1] >= x[2] && !x[4]) bad.maxed.push([r.seed, h.k, x]);
        if (h.ch.length) bad.owned.push([r.seed, h.ch]);
        if (!ids.length) bad.empty.push([r.seed, h.k]);
      }
    }
    note("07.93", "long runs", { hands, emptyPoolsPaidInGold: empties });
    check("07.93", "no card hand repeats a card", !bad.dup.length, bad.dup.slice(0, 6));
    check("07.93", "no hand offers a power already at its maximum level", !bad.maxed.length, bad.maxed.slice(0, 6));
    check("07.93", "no charm hand offers a charm already equipped", !bad.owned.length, bad.owned.slice(0, 6));
    check("07.93", "no hand is shown empty", !bad.empty.length, bad.empty.slice(0, 6));
    note("07.93", "empty pools reached naturally", empties);
    /* test aid, labelled: every base power at its maximum, then a level pick: the empty pool pays gold, no hand is shown */
    const ex = J(`PT.reset('repeat'); PT.start(0, 5999); PT.settleUi(); for (const P of POWERS) if (!P.duo && !P.evo && !P.rule) g.bl[P.id] = P.max;
      const g0 = g.gold; OF.start(); g.queue = ['level']; g.ui = null; openNextPick(); OF.stop();
      return { ui: g.ui, shown: OF.log.length ? OF.log[0].ids : null, gold: g.gold - g0, empties: OF.empties() };`);
    note("07.93", "lab-forced empty pool (every base power maxed, then a level pick)", ex);
    check("07.93", "lab-forced empty pool: no hand is shown and 8 gold is paid (No eligible cards)", ex.empties === 1 && ex.gold === 8 && (!ex.shown || !ex.shown.length), ex);
  }
  fs.writeFileSync(OUT, JSON.stringify({ seeds: SEEDS, results, data }, null, 1));
  const fails = results.filter((x) => !x.ok).length;
  console.log(fails ? fails + " FAILED" : "ALL PASS", "(" + results.length + " checks) ->", OUT);
  process.exit(fails ? 1 : 0);
})();
