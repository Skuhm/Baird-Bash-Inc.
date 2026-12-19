/* Task 11 check (BBI-Claude-Tasks-10-18.md, BBI-Planning-3-Handoff.md section 11): services and build history inside the game, in jsdom.
   Break Room (safety, one recovery, the three-activity menu, Coffee expiry, Lunch, Bulletin Board, decline and reload mid-choice),
   Utility Closet (identity, eligible Inspiration and Mastery stock, capped builds, the under-the-counter deal, escalating rerolls,
   one reservation delivered at the next Closet actually opened, buyback at the sale price, exact funds, five slots, the classic shop
   unchanged, Workshop prices unchanged), offer history (picks, dice rerolls, gifts, purchases, old saves, a second hero's own record),
   and Lost & Found behind its pass (Reclaim with preview, duplicate claims, Duo revalidation, capped resale; Rebuild draft with
   cancel and confirm inside the earned budget; legacy runs). Game time is stepped by the test; rendering is stubbed.
   Run: NODE_PATH=<folder with jsdom and three@0.128.0> node tests/services.cjs [index.html] */
"use strict";
const fs = require("fs"),
  path = require("path");
const { makePage, sleep } = require("./net-lab.cjs");
const file = process.argv[2] || path.join(__dirname, "..", "index.html");
const html = fs
  .readFileSync(file, "utf8")
  .replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK");

const HELP = `window.SV = (() => {
  function drive(n) { for (let i = 0; i < n; i++) { if (g.mode !== 'play') return; update(STEP); } }
  function onMat() { const p = g.p; p.x = STALL.x; p.z = STALL.z; g.onMat = false; drive(1); }
  function offMat() { const p = g.p; p.x = 0; p.z = 0; drive(2); }
  function fresh(route) { routeRun(1, route); if (g.ui === 'pick') choose(0); g.trans = 0; return g.route; }
  function hold(ms) { const out = {}; for (const k of ['bl', 'charms', 'masts', 'insp', 'insps', 'gold']) out[k] = JSON.parse(JSON.stringify(g[k])); out.hp = g.p.hp; out.maxHp = g.p.maxHp; out.dice = g.p.dice | 0; return out; }
  return { drive, onMat, offMat, fresh, hold };
})(); 'ok'`;

(async () => {
  const p = await makePage(file, "services", { html });
  const ev = (c) => p.ev(c);
  const J = (c) => JSON.parse(ev("JSON.stringify((() => {" + c + "})())"));
  const fails = [];
  const check = (name, ok, info) => {
    console.log((ok ? "PASS " : "FAIL ") + name + (info !== undefined ? " " + JSON.stringify(info) : ""));
    if (!ok) fails.push(name);
  };
  await sleep(300);
  ev(HELP);

  /* ---------- 1. Break Room ---------- */
  // seeds 1 and 4 draw Coffee + Lunch and Bulletin Board + Coffee (RunServices.breakMenu)
  const BR = `{ stops: [{ t: 'break', seed: 1, id: 'b1', next: [1] }, { t: 'break', seed: 4, id: 'b2', next: [2] }, { t: 'stretch', z: 'crawl', n: 3, next: [3] },
    { t: 'mini', z: 'drum', next: [4] }, { t: 'merchant', next: [5] }, { t: 'chair' }], hub: true, test: true }`;
  const b1 = J(`SV.fresh(${BR}); g.p.hp = 40; const sp0 = speedMul(); enterStop(0); g.trans = 0;
    const o = { stage: g.stage, scene: g.scene, doors: g.doors.map(d => d.kind + ':' + d.stop), hp: g.p.hp, msg: g.breakMsg, sign: $('signs').textContent };
    breakArrive(); o.hpAgain = g.p.hp;                                     // a replayed arrival heals nothing more
    const e = spawnEnemy('grub', 0, 0, 0); o.spawnAlive = !e.dead;         // try to spawn a foe in the Break Room
    g.enemies.push({ type: 'grub', x: 1, z: 1, dead: false, hp: 9, maxHp: 9 }); SV.drive(1); o.foesAfterTick = g.enemies.filter(x => !x.dead).length;
    SV.onMat(); o.ui = g.ui; o.acts = breakMenuNow().acts; o.cards = $('brActs').children.length;
    leaveBreak(); o.declined = RunServices.breakChoice(svc(), svcVisit());     // decline: the choice stays open
    const saved = JSON.stringify(g.svc);                                     // reload mid-choice: the record comes back as saved
    SV.offMat(); SV.onMat(); g.svc = RunServices.normalize(JSON.parse(saved), svcHeld()); o.afterReload = g.ui;
    const hpBefore = g.p.hp; o.nap = breakDo('nap'); o.napHeal = g.p.hp - hpBefore; o.second = breakDo('coffee'); o.choice = RunServices.breakChoice(svc(), svcVisit());
    o.spd = [sp0, speedMul()];
    return o;`);
  check("Break Room Node: the hub made safe, doors on, 20% partial recovery once (40 to 60 HP), a replayed arrival heals nothing more",
    b1.stage === "break" && b1.scene === "hub" && b1.doors.join() === "stop:1" && b1.hp === 60 && b1.hpAgain === 60 && /BREAK ROOM/.test(b1.sign), b1);
  check("Break Room is always safe: a foe spawned there never lives, and anything hostile is cleared on the next tick", !b1.spawnAlive && b1.foesAfterTick === 0, b1);
  check("exactly three activities, Take a Nap first; leaving without choosing keeps the choice open; a reload mid-choice keeps it open",
    b1.ui === "break" && b1.cards === 3 && b1.acts[0] === "nap" && b1.declined === null && b1.afterReload === "break", b1);
  check("one choice: Take a Nap heals a further 25% (25 HP); a second choice is refused", b1.nap && b1.napHeal === 25 && !b1.second && b1.choice === "nap", b1);

  const b2 = J(`leaveBreak(); const o = {}; stopSettle(true); enterStop(1); g.trans = 0;          // the next Break Room (Bulletin Board + Coffee)
    o.acts = breakMenuNow().acts; SV.onMat(); const s0 = speedMul(); o.coffee = breakDo('coffee'); o.spd = [s0, speedMul()];
    leaveBreak(); stopSettle(true); enterStop(2); g.trans = 0; o.onInNext = coffeeNow();               // through the next Node
    stopSettle(true); enterStop(3); g.trans = 0; o.onAfter = coffeeNow(); o.spdAfter = speedMul();
    return o;`);
  check("Coffee: temporary speed (x1.15) through the next Node, then it expires", b2.coffee && Math.abs(b2.spd[1] / b2.spd[0] - 1.15) < 1e-9 && b2.onInNext && !b2.onAfter && Math.abs(b2.spdAfter - b2.spd[0]) < 1e-9, b2);

  const b3 = J(`SV.fresh(${BR}); enterStop(0); g.trans = 0; SV.onMat(); const m0 = g.p.maxHp, o = { acts: breakMenuNow().acts };
    o.lunch = breakDo('lunch'); o.maxHp = [m0, g.p.maxHp]; leaveBreak(); stopSettle(true); enterStop(1); g.trans = 0; enterStop(2); g.trans = 0; o.keptMax = g.p.maxHp;
    SV.fresh(${BR}); stopSettle(true); enterStop(1); g.trans = 0; SV.onMat(); o.board = breakDo('board'); o.notes = svc().board; o.note = $('brNote').textContent;
    o.hostile = typeof mysteryOpen === 'function' ? 'mystery exists' : 'no Mystery events exist yet';
    return o;`);
  check("Lunch: +10 max HP for the run, kept after leaving", b3.lunch && b3.maxHp[1] === b3.maxHp[0] + 10 && b3.keptMax === b3.maxHp[1], b3);
  check("Bulletin Board: intel on the next fight, Assignments and services ahead", b3.board && b3.notes.some((l) => /Next fight: Manager/.test(l)) && b3.notes.some((l) => /Assignments on the way: The Crawl/.test(l)) && b3.notes.some((l) => /services before that fight/.test(l)), b3);

  /* ---------- 2. Utility Closet ---------- */
  const CL = `{ stops: [{ t: 'merchant', id: 'c1', next: [1, 2] }, { t: 'merchant', id: 'c2', next: [3] }, { t: 'stretch', z: 'crawl', n: 3, next: [3] },
    { t: 'merchant', id: 'c3', next: [4] }, { t: 'chair' }], hub: true, test: true }`;
  const c1 = J(`SV.fresh(${CL}); const wk0 = JSON.stringify(WORK.map(u => u.cost.map((_, i) => wkPriceAt(u, i)))); g.gold = 999;
    enterStop(0); g.trans = 0; SV.onMat();
    const o = { ui: g.ui, title: $('shopTitle').textContent, stage: g.stage, banner: g.bannerText, wk0 };
    const kinds = () => g.stock.map(it => it.t + (it.b ? ':' + it.b : ''));
    o.kinds = kinds(); o.uc = g.stock.filter(it => it.b === 'uc').length;
    o.inspOk = g.stock.filter(it => it.t === 'insp').every(it => !hasInsp(it.id)); o.mastOk = g.stock.filter(it => it.t === 'mast').every(it => !hasMast(it.id));
    const uc = g.stock.find(it => it.b === 'uc'); o.ucPrice = [itemCost(uc), itemCost(Object.assign({}, uc, { b: null }))];
    const rc0 = rerollCost(); reroll(); o.rc = [rc0, rerollCost()]; o.ucKept = g.stock.filter(it => it.b === 'uc').length;
    g.masts = MASTERIES.map(M2 => M2.id); g.insp = INSPS[0].id; g.insps = INSPS.slice(1).map(I => I.id); reroll();
    o.cappedKinds = kinds();
    g.masts = []; g.mast = null; g.insps = []; reroll();
    return o;`);
  check("Utility Closet identity: the merchant stop is the Utility Closet (title, banner)", c1.ui === "shop" && c1.title === "Utility Closet" && c1.stage === "merchant", c1);
  check("eligible Inspiration and Mastery stock (none you hold), one under-the-counter deal at 25% off", c1.kinds.includes("insp") && c1.kinds.includes("mast") && c1.inspOk && c1.mastOk && c1.uc === 1 && c1.ucPrice[0] === Math.round(c1.ucPrice[1] * 0.75), c1);
  check("rerolls escalate and keep the deal; a capped build is offered no Inspiration or Mastery", c1.rc[1] > c1.rc[0] && c1.ucKept === 1 && !c1.cappedKinds.includes("insp") && !c1.cappedKinds.includes("mast"), c1);

  const c2 = J(`const o = {}; g.shopTab = 'up';
    const i = g.stock.findIndex(it => !it.b && it.t !== 'charm'); const it = g.stock[i], price = itemCost(it); o.item = it.t + ':' + it.id;
    o.r1 = reserveItem(i); o.gone = !g.stock.some(x => x.t === it.t && x.id === it.id && !x.b); o.rsv = svc().rsv.map(r => r.t + ':' + r.id + '@' + r.price); o.price = price;
    const j = g.stock.findIndex(x => !x.b); o.r2 = reserveItem(j); o.rsvN = svc().rsv.length;
    // buyback: sell a charm here, buy it back for exactly what the sale paid
    const cid = CAMPAIGN_CHARMS.find(c => !hasCharm(c.id)).id; g.charms[0] = cid; g.sel = 0; const gold0 = g.gold, sv = sellValue(cid);
    sellSel(); o.sold = g.gold - gold0; o.bb = RunServices.buybacks(svc(), svcVisit()).map(x => x.id + '@' + x.value);
    g.shopTab = 'ch'; renderShop(); o.bbCards = Array.from($('forSale').children).filter(e => e.tagName === 'BUTTON' && /BUY BACK/.test(e.textContent)).length;
    o.back = buyBack(0); o.net = g.gold - gold0; o.slot0 = g.charms[0] === cid; o.bbLeft = RunServices.buybacks(svc(), svcVisit()).length;
    // exact funds and five full slots
    g.shopTab = 'up'; const k = g.stock.findIndex(x => x.t !== 'charm' && !stockOwned(x)); const cost = itemCost(g.stock[k]); g.gold = cost; o.exact = buy(k); o.goldLeft = g.gold;
    g.gold = 999; for (let s = 0; s < SLOTS; s++) if (!g.charms[s]) g.charms[s] = CAMPAIGN_CHARMS.find(c => !hasCharm(c.id)).id;
    const ci = g.stock.findIndex(x => x.t === 'charm' && !hasCharm(x.id)); o.fullBuy = ci >= 0 ? buy(ci) : 'no charm listed';
    g.charms = new Array(SLOTS).fill(null);
    leaveShop();
    return o;`);
  check("one reservation: the item leaves the shelf at a held price; a second is refused", c2.r1 && c2.gone && c2.rsv.length === 1 && c2.rsv[0] === c2.item + "@" + c2.price && !c2.r2 && c2.rsvN === 1, c2);
  check("buyback: a charm sold here comes back for exactly what the sale paid (net 0), once", c2.sold > 0 && c2.bb.length === 1 && c2.bbCards === 1 && c2.back && c2.net === 0 && c2.slot0 && c2.bbLeft === 0, c2);
  check("affordability and inventory: exact funds buy (0 left); five full slots refuse a charm", c2.exact && c2.goldLeft === 0 && c2.fullBuy === false, c2);

  const c3 = J(`const o = {}; const r = svc().rsv[0];
    stopSettle(true); enterStop(2); g.trans = 0; o.atStretch = svc().rsv.length;   // the branch without a Closet: c2 was never opened
    stopSettle(true); enterStop(3); g.trans = 0; o.pending = svc().rsv.length; g.gold = 999; SV.onMat();
    const i = g.stock.findIndex(it => it.b === 'rsv'); o.delivered = i >= 0 && g.stock[i].id === r.id; o.heldPrice = i >= 0 && itemCost(g.stock[i]) === r.price;
    const gold0 = g.gold; o.bought = buy(i); o.paid = gold0 - g.gold; o.rsvAfter = svc().rsv.length;
    const h = svc().hist.e; o.histLast = h[h.length - 1].src.k + ':' + h[h.length - 1].taken.id + '@' + h[h.length - 1].cost;
    o.ucAgain = g.stock.filter(it => it.b === 'uc').length;
    leaveShop();
    o.wk1 = JSON.stringify(WORK.map(u => u.cost.map((_, i) => wkPriceAt(u, i))));
    return o;`);
  check("the reservation waits through a branch with no Closet (nothing used on an unvisited Closet) and is delivered at the next Closet opened, at its held price",
    c3.atStretch === 1 && c3.pending === 1 && c3.delivered && c3.heldPrice && c3.bought && c3.rsvAfter === 0, c3);
  check("the purchase is recorded with its source and price; a new Closet has its own deal", /^reserve:/.test(c3.histLast) && c3.histLast.endsWith("@" + c3.paid) && c3.ucAgain === 1, c3);
  check("permanent Workshop prices are unchanged", c3.wk1 === c1.wk0, { before: c1.wk0.slice(0, 60), after: c3.wk1.slice(0, 60) });

  const c4 = J(`localStorage.setItem('bbi_route', 'classic'); newRun(1); if (g.ui === 'pick') choose(0); g.trans = 0; SV.onMat();
    const o = { stage: g.stage, ui: g.ui, title: $('shopTitle').textContent, kinds: g.stock.map(it => it.t + (it.b ? ':' + it.b : '')) }; leaveShop(); return o;`);
  check("the classic crossroads shop is unchanged (no Closet stock, title Shop)", c4.stage === "cross" && c4.ui === "shop" && c4.title === "Shop" && !c4.kinds.some((k) => /insp|mast|uc|rsv/.test(k)), c4);

  /* ---------- 3. offer history ---------- */
  const h1 = J(`SV.fresh(${CL}); const o = {}; const n0 = svc().hist.e.length;
    const hand = pickList('bless'); showPick('bless', hand); choose(1);
    const e = svc().hist.e[svc().hist.e.length - 1];
    o.entry = { k: e.src.k, taken: e.taken.id, alts: e.alts.map(a => a.id), want: hand.filter((_, i) => i !== 1).map(b => b.id), v: e.v, tier: e.tier, seat: e.seat, before: lv(e.taken.id) > 0 };
    // a die reroll: only the hand chosen from is written
    g.p.dice = 1; g.p.firstRoll = false; const a = pickList('bless'); showPick('bless', a); rerollPick(); const b = g.choices.slice(); choose(0);
    const e2 = svc().hist.e[svc().hist.e.length - 1]; o.dice = { alts: e2.alts.map(x => x.id).sort(), final: b.slice(1).map(x => x.id).sort() };
    // a boss gift across types, and the start inspiration pick
    const gl = giftChoices(); showPick('gift', gl); choose(0); const e3 = svc().hist.e[svc().hist.e.length - 1]; o.gift = e3.alts.map(x => x.t).concat([e3.taken.t]);
    o.count = svc().hist.e.length - n0;
    o.saved = JSON.stringify(RunServices.normalize(JSON.parse(JSON.stringify(g.svc)), svcHeld()).hist) === JSON.stringify(g.svc.hist);
    // an older run with no record: legacy, nothing made up
    const keep = g.svc; delete g.svc; o.legacy = svc().hist.legacy; o.legacyEntries = svc().hist.e.length; g.svc = keep;
    // a second hero records into their own record, not the first hero's
    const B1 = {}; bSave(B1); g.curB = B1; g.p.B = B1; const q = newPlayer(); q.B = JSON.parse(JSON.stringify(B1)); q.B.svc = RunServices.blank(); g.ps.push(q);
    const mine0 = svc().hist.e.length; withP(q, () => { const hh = pickList('bless'); histPick('bless', hh, hh[0], 0); });
    o.iso = { mine: svc().hist.e.length - mine0, theirs: q.B.svc.hist.e.length };
    g.ps.pop(); delete g.p.B; g.curB = null;
    return o;`);
  check("history: a pick records the card taken and the real declined cards, with source, version, tier and owner, before the grant",
    h1.entry.k === "bless" && JSON.stringify(h1.entry.alts) === JSON.stringify(h1.entry.want) && h1.entry.v === 1 && !!h1.entry.tier && h1.entry.seat === 0 && h1.entry.before, h1);
  check("history: after a die reroll only the hand chosen from is written; a gift keeps its mixed types", JSON.stringify(h1.dice.alts) === JSON.stringify(h1.dice.final) && h1.count === 3 && h1.gift.length >= 2, h1);
  check("history survives a save; an old run without a record is legacy with nothing invented; a second hero writes only their own record",
    h1.saved && h1.legacy === true && h1.legacyEntries === 0 && h1.iso.mine === 0 && h1.iso.theirs === 1, h1);

  /* ---------- 4. Lost & Found ---------- */
  const l1 = J(`SV.fresh(${CL}); const o = {};
    o.noPass = lostFoundOpen('lfA');
    // a charm offer with a cheap charm taken over a dearer one, and a power pick
    const cheap = CAMPAIGN_CHARMS.find(c => c.r === 'c'), dear = CAMPAIGN_CHARMS.find(c => c.r === 'r' && c.id !== cheap.id);
    showPick('charm', [cheap, dear]); choose(0);
    const ph = pickList('bless'); showPick('bless', ph); choose(0);
    o.sellCheap = sellValue(cheap.id);
    lfGrant('lfA'); o.open = lostFoundOpen('lfA'); o.ui = g.ui;
    const list = RunServices.reclaimable(svc(), lfBuild(), LF_CAT); o.listed = list.map(r => r.entry.taken.id);
    const ce = list.find(r => r.entry.taken.id === cheap.id); const ai = ce.alts.findIndex(a => a.id === dear.id);
    const hold0 = SV.hold(); lfPendReclaim(ce.entry.id, ai); o.preview = !!g.lf.pend && JSON.stringify(SV.hold()) === JSON.stringify(hold0);
    $('lfRow').children[1].click(); o.cancelled = !g.lf.pend && JSON.stringify(SV.hold()) === JSON.stringify(hold0);   // Cancel
    lfPendReclaim(ce.entry.id, ai); o.done = lfDoReclaim();
    o.after = { cheap: !!hasCharm(cheap.id), dear: !!hasCharm(dear.id), gold: g.gold === hold0.gold, sellDear: sellValue(dear.id) };
    lfPendReclaim(ce.entry.id, ai); o.again = !!g.lf.pend;                                       // the same offer twice
    o.dupOp = RunServices.reclaim(svc(), lfBuild(), LF_CAT, ce.entry.id, ai, 'lfA', 'lfA:rc:' + ce.entry.id + ':' + ai).dup === true;
    const pe = list.find(r => r.entry.taken.id !== cheap.id && r.alts.some(a => a.ok)); o.secondThisVisit = pe ? RunServices.reclaim(svc(), lfBuild(), LF_CAT, pe.entry.id, pe.alts.find(a => a.ok).i, 'lfA', 'x2').ok : 'none';
    lostFoundLeave();
    // Duo and evolution revalidation in the game's own check
    const D = DUOS[0], fa = POWERS.find(P => P.fam === D.fams[0] && !P.duo && !P.evo && !P.rule), fb = POWERS.find(P => P.fam === D.fams[1] && !P.duo && !P.evo && !P.rule);
    o.duoOk = lfCheck({ pw: { [D.id]: 1, [fa.id]: 1, [fb.id]: 1 }, ch: [null, null, null, null, null], ms: [], ins: [], slots: 5 });
    o.duoBad = lfCheck({ pw: { [D.id]: 1, [fa.id]: 1 }, ch: [null, null, null, null, null], ms: [], ins: [], slots: 5 });
    const E = EVOS[0]; o.evoBad = lfCheck({ pw: { [E.id]: 1, [E.base]: 2 }, ch: [E.charm, null, null, null, null], ms: [], ins: [], slots: 5 });
    o.evoOk = lfCheck({ pw: { [E.id]: 1, [E.base]: 3 }, ch: [E.charm, null, null, null, null], ms: [], ins: [], slots: 5 });
    return o;`);
  check("Lost & Found is locked without a pass, and opens with one (Task 15's hidden access hands the pass out)", l1.noPass === false && l1.open && l1.ui === "lf", l1);
  check("Reclaim: preview changes nothing, cancel is safe, confirm swaps the owned charm for the genuinely declined one at no gold",
    l1.preview && l1.cancelled && l1.done && !l1.after.cheap && l1.after.dear && l1.after.gold, l1);
  check("no value made: the reclaimed dear charm sells for no more than the cheap one did", l1.after.sellDear <= l1.sellCheap, l1);
  check("duplicate claims refused: the same offer again, the same confirmation again, a second claim this visit", !l1.again && l1.dupOp && l1.secondThisVisit !== true, l1);
  check("family, Duo and evolution requirements are revalidated", l1.duoOk === "" && /needs/.test(l1.duoBad) && /Lv 3/.test(l1.evoBad) && l1.evoOk === "", l1);

  const l2 = J(`const o = {}; lfGrant('lfB'); g.gold = 77; const hold0 = SV.hold(); const meta0 = JSON.stringify(META.wk) + META.shards;
    lostFoundOpen('lfB'); lfTab('rb'); const bud0 = RunServices.budget(svc(), lfBuild(), LF_CAT);
    lfDraftStart(); let n = 0; while (g.lf.draft && g.lf.draft.offer && n++ < 60) lfDraftPick(g.lf.draft.offer[g.lf.draft.offer.length - 1]);
    o.previewUnchanged = JSON.stringify(SV.hold()) === JSON.stringify(hold0);
    lfDraftCancel(); o.cancelUnchanged = JSON.stringify(SV.hold()) === JSON.stringify(hold0) && !g.lf.draft;
    lfDraftStart(); n = 0; while (g.lf.draft && g.lf.draft.offer && n++ < 60) lfDraftPick(g.lf.draft.offer[0]);
    o.why = RunServices.rebuildCheck(svc(), g.lf.draft.B0, g.lf.draft.B, LF_CAT);
    o.done = lfDoRebuild(); const bud1 = RunServices.budget(svc(), lfBuild(), LF_CAT);
    o.within = RunServices.TYPES.every(t => bud1[t].n <= bud0[t].n && bud1[t].v <= bud0[t].v); o.bud = [bud0, bud1];
    o.check = lfCheck(lfBuild()); o.gold = g.gold === 77; o.meta = JSON.stringify(META.wk) + META.shards === meta0; o.dice = (g.p.dice | 0) === hold0.dice; o.hp = g.p.hp <= g.p.maxHp;
    lfDraftStart(); o.secondRebuild = !!(g.lf.draft);
    lostFoundLeave();
    // a legacy run: nothing to reclaim, rebuild still offered
    delete g.svc; lfGrant('lfC'); lostFoundOpen('lfC'); o.legacyNote = /started before offers were recorded/.test($('lfBody').textContent); lfTab('rb');
    o.legacyRebuild = !$('lfRow').children[0].disabled; lostFoundLeave();
    return o;`);
  check("Rebuild: the draft preview changes nothing and cancel restores the build exactly", l2.previewUnchanged && l2.cancelUnchanged, l2);
  check("Rebuild: confirmed within the earned count and worth per type, a legal build, no gold, Workshop, shard or dice change, HP within max",
    l2.why === "" && l2.done && l2.within && l2.check === "" && l2.gold && l2.meta && l2.dice && l2.hp, l2);
  check("one claim per visit: no second rebuild here; a legacy run has nothing to reclaim but can rebuild", !l2.secondRebuild && l2.legacyNote && l2.legacyRebuild, l2);

  check("no page errors", p.errors.length === 0, p.errors.slice(0, 5));
  console.log(fails.length ? "\nFAILED: " + fails.length + "\n" + fails.join("\n") : "\nall passed");
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
