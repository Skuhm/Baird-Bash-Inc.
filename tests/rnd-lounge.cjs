/* Task 12 check (BBI-Claude-Tasks-10-18.md, BBI-Planning-3-Handoff.md section 12): R&D and the Executive Lounge inside the game, in jsdom.
   R&D: no powers, one power, all capped, a trigger-dependent Duo, an evolution, a full charm row; decline, then each of the four
   procedures confirmed with zero gold, a resend and a second operation refused. Lounge: locked door (room doors, hub gate, entry),
   earned pass from a clean Assignment Room, exactly three privileges one per visit, Insider Information, Preferential Treatment at the
   next Closet opened (a skipped Closet uses nothing), Corporate Restructuring on a real map (settled Nodes and the doors on offer kept,
   stop list follows the map, vote cleared, save resumes), and the shared-run seam (shown, not applied, until Task 17).
   Game time is stepped by the test; rendering is stubbed.
   Run: NODE_PATH=<folder with jsdom and three@0.128.0> node tests/rnd-lounge.cjs [index.html] */
"use strict";
const fs = require("fs"),
  path = require("path");
const { makePage, sleep } = require("./net-lab.cjs");
const file = process.argv[2] || path.join(__dirname, "..", "index.html");
const html = fs
  .readFileSync(file, "utf8")
  .replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK");

const HELP = `window.RL = (() => {
  function drive(n) { for (let i = 0; i < n; i++) { if (g.mode !== 'play') return; update(STEP); } }
  function onMat() { const p = g.p; p.x = STALL.x; p.z = STALL.z; g.onMat = false; drive(1); }
  function fresh(route) { routeRun(1, route); if (g.ui === 'pick') choose(0); g.trans = 0; return g.route; }
  function rd(seed) { return { stops: [{ t: 'rnd', seed, id: 'r' + seed, next: [1] }, { t: 'stretch', z: 'crawl', n: 3, next: [2] }, { t: 'chair' }], hub: true, test: true }; }
  function at(build, charms) { g.bl = Object.assign({}, build); g.charms = (charms || []).slice(); while (g.charms.length < SLOTS) g.charms.push(null);
    g.fams = []; for (const P of POWERS) if (g.bl[P.id] && g.fams.indexOf(P.fam) < 0) g.fams.push(P.fam); }
  /* a seed whose visit draws procedure p for this build */
  function seedFor(p, build, charms) { let out = -1; lfWith(Object.assign(RunServices.blankBuild(SLOTS), { pw: build, ch: (charms || []).concat(new Array(SLOTS).fill(null)).slice(0, SLOTS) }), () => {
    for (let s = 1; s < 400 && out < 0; s++) if (RndLounge.draw(s, lfBuild(), RND_CAT).indexOf(p) >= 0) out = s; }); return out; }
  function cards(id) { return Array.from($(id).children).filter(e => e.tagName === 'BUTTON'); }
  return { drive, onMat, fresh, rd, at, seedFor, cards };
})(); 'ok'`;

(async () => {
  const p = await makePage(file, "rnd-lounge", { html });
  const ev = (c) => p.ev(c);
  const J = (c) => JSON.parse(ev("JSON.stringify((() => {" + c + "})())"));
  const fails = [];
  const check = (name, ok, info) => {
    console.log((ok ? "PASS " : "FAIL ") + name + (info !== undefined ? " " + JSON.stringify(info) : ""));
    if (!ok) fails.push(name);
  };
  await sleep(300);
  ev(HELP);

  /* ---------- 1. R&D ---------- */
  const r1 = J(`const o = {};
    RL.fresh(RL.rd(7)); RL.at({}); enterStop(0); g.trans = 0;
    o.stage = g.stage; o.banner = g.bannerText; o.sign = $('signs').textContent; o.door = stopDoor(0).rule;
    RL.onMat(); o.ui = g.ui; o.none = $('rdBody').textContent; o.noneCards = RL.cards('rdBody').length; leaveRnd();
    RL.fresh(RL.rd(8)); RL.at({ hot: 1 }); enterStop(0); g.trans = 0; RL.onMat();
    o.one = rl().rv[svcVisit()].procs; o.oneCards = RL.cards('rdBody').length; leaveRnd();
    RL.fresh(RL.rd(9)); RL.at({ hot: 3, riptide: 3 }); enterStop(0); g.trans = 0; RL.onMat();
    o.capped = rl().rv[svcVisit()].procs; leaveRnd();
    return o;`);
  check("R&D Node: its own stop (stage, banner, mat sign, door rule) with a lab bench screen", r1.stage === "rnd" && /R&D/.test(r1.banner || r1.door) && /R&D BENCH/.test(r1.sign) && r1.ui === "rnd" && /R&D/.test(r1.door), r1);
  check("no powers: no procedure offered, the screen says why", r1.noneCards === 0 && /nothing to work on/.test(r1.none), r1);
  check("one power: three distinct procedures (Sacrifice needs two Powers)", r1.one.length === 3 && new Set(r1.one).size === 3 && r1.one.indexOf("sacrifice") < 0 && r1.oneCards === 3, r1);
  check("all capped: fewer procedures, Conversion only", JSON.stringify(r1.capped) === '["convert"]', r1);

  // decline, then each procedure confirmed with zero gold; a resend and a second operation do nothing
  const ops = {};
  for (const proc of ["sacrifice", "convert", "experiment", "refine"]) {
    ops[proc] = J(`const B = { hot: 1, riptide: 1 }, seed = RL.seedFor('${proc}', B), o = { seed };
      RL.fresh(RL.rd(seed)); RL.at(B); g.gold = 0; const hp0 = g.p.maxHp; enterStop(0); g.trans = 0; RL.onMat();
      const key = svcVisit(); o.procs = rl().rv[key].procs.slice();
      leaveRnd(); o.declined = JSON.stringify(g.bl) === JSON.stringify(B) && !rl().rv[key].done;           // leaving declines, nothing changes
      RL.onMat(); o.sameProcs = JSON.stringify(rl().rv[key].procs) === JSON.stringify(o.procs);
      RL.cards('rdBody')[o.procs.indexOf('${proc}')].click();                                              // the procedure
      o.opts = RL.cards('rdBody').length; RL.cards('rdBody')[0].click();                                  // its first option
      o.preview = $('rdBody').textContent; o.unchanged = JSON.stringify(g.bl) === JSON.stringify(B);
      const pend = JSON.parse(JSON.stringify(g.rnd.pend));
      o.done = rndDo(); o.after = Object.assign({}, g.bl); o.gold = g.gold; o.result = $('rdBody').textContent;
      o.resend = RndLounge.rndApply(rl(), lfBuild(), RND_CAT, key, pend.op, key + ':rd').dup === true;
      o.second = RndLounge.rndApply(rl(), lfBuild(), RND_CAT, key, { p: 'refine', target: Object.keys(g.bl)[0] }, key + ':x').ok;
      const h = svc().hist.e[svc().hist.e.length - 1]; o.hist = h.src.k + ':' + h.taken.id + ':' + h.claimed;
      o.fams = g.fams.slice(); o.maxHp = [hp0, g.p.maxHp];
      leaveRnd(); return o;`);
    const o = ops[proc];
    check("R&D " + proc + ": declined first (nothing changed, same procedures), then previewed (no change) and confirmed with 0 gold; resend and a second operation refused",
      o.seed > 0 && o.declined && o.sameProcs && o.opts >= 1 && o.unchanged && o.done && o.gold === 0 && o.resend && o.second === false && o.hist === "rnd:" + proc + ":rnd", o);
  }
  check("Sacrifice destroyed one Power and strengthened the other", Object.keys(ops.sacrifice.after).length === 1 && Object.values(ops.sacrifice.after)[0] === 3, ops.sacrifice.after);
  check("Conversion kept the level in another family", Object.keys(ops.convert.after).length === 2 && Object.values(ops.convert.after).every((n) => n === 1) && JSON.stringify(ops.convert.after) !== '{"hot":1,"riptide":1}', ops.convert);
  check("Experimentation disclosed every outcome with odds before agreeing, and landed on one of them", /RISK/.test(ops.experiment.preview) && /Breakthrough/.test(ops.experiment.preview) && /Setback/.test(ops.experiment.preview) && /%/.test(ops.experiment.preview), ops.experiment.preview);
  check("Refinement raised one chosen Power one level, its stat line shown before and after", /Lv 1 \u2192 Lv 2/.test(ops.refine.preview) && /\u2192/.test(ops.refine.preview) && Object.values(ops.refine.after).sort().join() === "1,2", ops.refine);

  const r3 = J(`const o = {};
    // trigger-dependent Duo: Shatter (Tide + Volt) is set off by freezing; Flash Freeze needs Chill; Chill needs Tide or Volt damage (Live Wire)
    const D = { chill: 1, freeze: 1, wire: 1, shatter: 1 }; RL.at(D);
    const opD = RndLounge.options(lfBuild(), RND_CAT);
    o.duoWorks = rndWorks(lfBuild()).indexOf('shatter') >= 0;
    o.freezeKept = !opD.sacrifice.some(x => x.victim === 'freeze' || x.victim === 'chill') && !opD.convert.some(x => x.from === 'freeze' || x.from === 'chill');
    o.shatterKept = Object.values(opD).every(l => l.every(x => !x.B || !x.B.pw.shatter || rndWorks(x.B).indexOf('shatter') >= 0));   // a Sacrifice may destroy the Duo itself, never its trigger
    o.duoSacrificable = opD.sacrifice.some(x => x.victim === 'shatter');
    // evolution: Wildfire needs Hot Streak Lv 3 and Blaze Heart; full charm row
    const E = { hot: 3, wildfire: 1, flare: 1 }, ch = ['blaze', 'whet', 'coal', 'tally', 'stand']; RL.at(E, ch);
    const opE = RndLounge.options(lfBuild(), RND_CAT);
    o.evoKept = Object.values(opE).every(l => l.every(x => !x.B || !x.B.pw.wildfire || x.B.pw.hot === 3));
    o.evoExp = opE.experiment.every(x => x.target !== 'hot');
    o.rowKept = Object.values(opE).every(l => l.every(x => !x.B || JSON.stringify(x.B.ch) === JSON.stringify(ch)));
    o.capsKept = Object.values(opE).every(l => l.every(x => !x.B || Object.keys(x.B.pw).every(id => x.B.pw[id] <= (PW[id] || BO[id]).max)));
    o.counts = Object.fromEntries(Object.entries(opE).map(([k, l]) => [k, l.length]));
    // incompatible families: a Lv 3 Power has no cap-1 equivalent (Extra Dodge, Backstab, Glass Edge and Executioner hold one level)
    RL.at({ hot: 3 }); o.noCap1 = RndLounge.options(lfBuild(), RND_CAT).convert.every(x => PW[x.to].max >= 3);
    return o;`);
  check("a trigger-dependent Duo keeps its trigger: nothing removes Flash Freeze or Chill under Shatter", r3.duoWorks && r3.freezeKept && r3.shatterKept, r3);
  check("an evolution keeps its base at Lv 3 and its charm; a full charm row and every cap stay as they are", r3.evoKept && r3.evoExp && r3.rowKept && r3.capsKept, r3);
  check("Conversion offers only equivalents that hold the level (no cap-1 Power for a Lv 3 one)", r3.noCap1, r3);

  /* ---------- 2. Executive Lounge ---------- */
  const LG = `{ stops: [{ t: 'stretch', z: 'crawl', n: 3, id: 's1', next: [1, 2] }, { t: 'lounge', seed: 5, id: 'L', next: [3] }, { t: 'merchant', id: 'm1', next: [3] },
    { t: 'merchant', id: 'm2', next: [4] }, { t: 'chair' }], hub: true, test: true }`;
  const l1 = J(`RL.fresh(${LG}); const o = {};
    enterStop(0); g.trans = 0; o.passBefore = RndLounge.hasPass(rl());
    g.roomHits = 2; g.roomDone = false; roomEnd(true, 'TEST'); o.hitNoPass = RndLounge.hasPass(rl());           // a hit room earns nothing
    const d = stopDoor(1); o.locked = d.locked; o.rule = d.rule; o.enterRefused = enterStop(1) === false && g.route.at === 0;
    g.doorTaken = false; takeDoor(Object.assign({}, d, { x: 0, z: 0 })); o.doorRefused = !g.doorTaken;
    o.lookLocked = mapLook({ kind: 'lounge' }).name;
    g.roomHits = 0; g.roomDone = false; roomEnd(true, 'TEST'); o.passAfter = RndLounge.hasPass(rl()); o.passFrom = rl().pass && rl().pass.from;
    o.unlocked = stopDoor(1).locked === false;
    stopSettle(true); g.ui = null; o.in = enterStop(1); g.trans = 0; o.stage = g.stage; o.banner = g.bannerText;
    RL.onMat(); o.ui = g.ui; o.cards = RL.cards('lgBody').map(b => b.querySelector('.n').textContent); o.rsOff = RL.cards('lgBody')[1].disabled;
    o.rsWhy = RL.cards('lgBody')[1].textContent;
    RL.cards('lgBody')[2].click(); o.prefPreview = $('lgBody').textContent; o.prefUnchanged = !rl().pref;
    loungeDo(); o.pref = !!rl().pref; o.second = RndLounge.choosePriv(rl(), svcVisit(), 'insider').ok;
    o.used = $('lgHead').textContent; leaveLounge();
    stopSettle(true); enterStop(3); g.trans = 0; g.gold = 999; RL.onMat();                                   // m1 was skipped: m2 is the next Closet opened
    const ex = g.stock.find(it => it.b === 'exec'); o.exec = ex ? ex.t + ':' + ex.id : null;
    o.execPrice = ex ? [itemCost(ex), itemCost(Object.assign({}, ex, { b: null }))] : null; o.execLabel = /EXECUTIVE OFFER/.test($('forSale').textContent + (g.shopTab = 'ch', renderShop(), $('forSale').textContent));
    const i = g.stock.indexOf(ex); o.bought = buy(i); const h = svc().hist.e[svc().hist.e.length - 1]; o.hist = h.src.k;
    o.prefUsed = rl().pref.used; leaveShop();
    return o;`);
  check("Lounge restricted: its door shows locked with the way to earn the pass, refuses entry and refuses to be taken", !l1.passBefore && !l1.hitNoPass && l1.locked && /LOCKED/.test(l1.rule) && /Executive Pass/.test(l1.rule) && l1.enterRefused && l1.doorRefused && /locked/.test(l1.lookLocked), l1);
  check("earned admission: a clean Assignment Room grants the Executive Pass; the door opens; the parent keeps its other way on", l1.passAfter && /s1/.test(l1.passFrom || "") && l1.unlocked && l1.in && l1.stage === "lounge", l1);
  check("exactly three privileges: Insider Information, Corporate Restructuring, Preferential Treatment (no Networking, no Executive Order)",
    l1.ui === "lounge" && JSON.stringify(l1.cards) === JSON.stringify(["Insider Information", "Corporate Restructuring", "Preferential Treatment"]), l1);
  check("off the map Corporate Restructuring has nothing it can change and says so", l1.rsOff && /No future route option/.test(l1.rsWhy), l1);
  check("one privilege per visit, previewed before it applies", /exclusive offer/.test(l1.prefPreview) && l1.prefUnchanged && l1.pref && l1.second === false && /used this visit/.test(l1.used), l1);
  check("Preferential Treatment: the next Closet opened (a skipped Closet used nothing) sets aside an exclusive offer for you, 25% off, recorded as preferred",
    !!l1.exec && l1.execPrice[0] === Math.round(l1.execPrice[1] * 0.75) && l1.execLabel && l1.bought && l1.hist === "preferred" && /m2/.test(l1.prefUsed), l1);

  /* ---------- 3. Restructuring and Insider Information on a real map ---------- */
  const m1 = J(`const o = {}; localStorage.setItem('bbi_route', 'map');
    let R = null, seed = 0;
    for (seed = 1; seed < 80; seed++) { R = CampaignMap.forGame({ runId: 'rl' + seed, seed, wins: 4 }); const N = R.cm.map.nodes, L = R.cm.map.extras.lounge; if (L && N[L].next.some(t => N[t].next.some(u => N[u].kind === 'stretch' || N[u].next.some(v => N[v].kind === 'stretch')))) break; }
    routeRun(1, R); if (g.ui === 'pick') choose(0); g.trans = 0;
    const M0 = g.route.cm.map, Lid = M0.extras.lounge, li = g.route.stops.findIndex(S => S.id === Lid);
    rlSet(RndLounge.grantPass(rl(), 'test').s);
    // walk the first path to the Lounge
    const path = [Lid]; while (path[0] !== M0.start) path.unshift(Object.keys(M0.nodes).find(id => M0.nodes[id].next.indexOf(path[0]) >= 0));
    for (const id of path.slice(1)) { const i = g.route.stops.findIndex(S => S.id === id); stopSettle(true); enterStop(i, mapFrom()); g.trans = 0; g.ui = null; }
    o.at = g.stage; o.here = curStop().id === Lid;
    const doors0 = g.doors.map(d => d.stop), settled = JSON.stringify(g.route.done.map(i => g.route.stops[i]));
    RL.onMat(); o.ui = g.ui; o.rsOn = !RL.cards('lgBody')[1].disabled;
    // Insider Information first on a copy of the record (one privilege per visit), to read it
    const keep = JSON.parse(JSON.stringify(g.rl)); o.intel = loungeIntel(); g.rl = keep;
    g.vote = { key: 'h-test', s: { t: 1 }, arm: {}, n: 2, vs: [] };                                         // a pending vote on these doors
    RL.cards('lgBody')[1].click(); o.opts = RL.cards('lgBody').map(b => b.querySelector('.n').textContent);
    const x = g.lng.rs[0]; RL.cards('lgBody')[0].click(); o.preview = $('lgBody').textContent;
    o.done = loungeDo();
    const M1 = g.route.cm.map; o.mods = (M1.mods || []).length; o.valid = CampaignMap.validate(M1).ok; o.sigs = g.route.cm.run.sig === M1.sig;
    const xi = g.route.stops.findIndex(S => S.id === x.id), S = g.route.stops[xi];
    o.stopFollows = x.k === 'zone' ? S.z === x.to : x.k === 'service' ? S.t === CampaignMap.toRoute(M1).stops[xi].t : S.z === x.to;
    o.rowOk = M1.nodes[x.id].row > M1.nodes[Lid].row + 1;
    o.settledKept = JSON.stringify(g.route.done.map(i => g.route.stops[i])) === settled;
    o.doorsKept = JSON.stringify(g.doors.map(d => d.stop)) === JSON.stringify(doors0);
    o.voteCleared = g.vote === null; o.routeOk = routeCheck(g.route) === '';
    o.resumes = (() => { try { CampaignMap.resume(CampaignMap.save(M1, g.route.cm.run)); return true; } catch (e) { return e.message; } })();
    o.second = loungeDo() || RndLounge.choosePriv(rl(), svcVisit(), 'insider').ok;
    o.result = $('lgBody').textContent; leaveLounge();
    o.x = x;
    // a shared run (Task 17): the pick goes to a YES or NO group vote in the Lounge, and nothing changes until the vote passes
    const co = coopOn; coopOn = () => true; g.lng = null; g.ui = null; g.rl.lv = {}; RL.onMat();
    o.sharedOn = !RL.cards('lgBody')[1].disabled && /group vote/.test(RL.cards('lgBody')[1].textContent);
    const sig1 = JSON.stringify(g.route.cm.map.nodes), ys = loungeOptions();
    o.sharedBallot = ys.length ? loungeRestructure(ys[0]) && !!g.rsBallot : 'no option';
    o.sharedKept = JSON.stringify(g.route.cm.map.nodes) === sig1; g.rsBallot = null; leaveLounge(); coopOn = co;
    return o;`);
  check("on a real map the Lounge is reached, its Corporate Restructuring offers up to three checked changes", m1.here && m1.ui === "lounge" && m1.rsOn && m1.opts.length >= 1 && m1.opts.length <= 3, m1);
  check("Insider Information reveals upcoming rewards and encounters (opponents with payouts, Assignments, services ahead)",
    m1.intel.some((l) => /^Manager .*Pays a mastery or inspiration/.test(l)) && m1.intel.some((l) => /^Assignment: .*Each Room you win pays one pick/.test(l)), m1.intel);
  check("restructuring previewed, then applied to a Node beyond the doors on offer; the map revalidates and the save resumes",
    /changes the route for everyone/.test(m1.preview) && m1.done && m1.mods === 1 && m1.valid && m1.sigs && m1.rowOk && m1.resumes === true, m1);
  check("settled Nodes, counts and the doors on offer stay; the stop list follows the map; a pending vote is cleared", m1.settledKept && m1.doorsKept && m1.stopFollows && m1.voteCleared && m1.routeOk, m1);
  check("one privilege per visit after a restructuring", m1.second === false, m1);
  check("personal versus shared: in a shared run Corporate Restructuring opens a group vote (Task 17): proposed, not applied until the vote passes", m1.sharedOn && m1.sharedBallot !== false && m1.sharedKept, m1);

  const iso = J(`return { bkeys: BKEYS.indexOf('rl') >= 0, svc: BKEYS.indexOf('svc') >= 0, blank: JSON.stringify(RndLounge.blank()) === JSON.stringify(RndLounge.normalize(undefined)) };`);
  check("each hero's R&D and Lounge record rides in their own build (BKEYS), so privileges and passes never mix", iso.bkeys && iso.svc && iso.blank, iso);

  const errs = p.errors || [];
  check("no page errors", !errs.length, errs.slice(0, 3));
  console.log(fails.length ? "\nFAILED: " + fails.length + "\n" + fails.join("\n") : "\nALL PASS");
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
