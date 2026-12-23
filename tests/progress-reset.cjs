/* Settings > Progress: reset to a new player, and the old save back (V, Dec 23), in jsdom with an isolated device store.
     1. a reset save against a fresh player's: the same profile, title, Workshop, unlocks, map and opening run; settings and the hero's look kept
     2. the copy: exact, restored character for character, never replaced by a second reset unless asked; an unfinished run comes back too
     3. nothing slips back: waiting credits, tips, and another open tab that still holds the old save
     4. when it is not offered: in a run, with a room open, with an account save, with storage blocked, when there is nothing to reset
     5. nothing changes when the copy cannot be kept; older saves reset and restore
   Run: NODE_PATH=<folder with jsdom and three@0.128.0> node tests/progress-reset.cjs [index.html] */
"use strict";
const path = require("path"), { makePage } = require("./net-lab.cjs");
const file = process.argv[2] || path.join(__dirname, "..", "index.html");
let bad = 0; const check = (n, ok, i) => { if (!ok) bad++; console.log((ok ? "ok   " : "FAIL ") + n + (ok ? "" : " " + JSON.stringify(i === undefined ? "" : i).slice(0, 1500))); };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const pages = [];
async function page(label, local, o) {
  const p = await makePage(file, label, Object.assign({ local: local || {} }, o)); pages.push(p);
  p.ev("window.__rl = 0; progReload = () => { window.__rl++; }; 1");   /* jsdom cannot reload: the test opens the next page on the same store */
  return { p, J: (c) => JSON.parse(p.ev("JSON.stringify((() => { " + c + " })())")) };
}
const store = (p) => JSON.parse(p.ev("JSON.stringify(Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)])))"));
const sess = (p) => JSON.parse(p.ev("JSON.stringify(Object.fromEntries(Object.keys(sessionStorage).map(k => [k, sessionStorage.getItem(k)])))"));
const PROGRESS = ["charmcrawl.save.v1", "bbi_run", "bbi_wk_pend", "bbi_pvp_pend", "bb_seen"];
const pick = (s) => PROGRESS.map((k) => (k in s ? s[k] : null));
const SETTINGS = { bbi_view: '{"style":0,"px":2,"zoom":2}', bbi_hud: '{"gold":1,"hp":1}', bbi_keys: '{"up":["KeyI",""]}', bbi_music: "0", cc_autofire: "1", bbi_route: "map" };
/* everything that affects play, read the way the game reads it: the profile, the title, the Workshop, then the opening of a seeded run */
const PLAY = `const o = {}, w = Object.assign({}, META.wk); delete w.rev; delete w.mig;
  o.meta = { shards: META.shards, ups: META.ups, runs: META.runs, wins: META.wins, best: META.best, total: META.total, ended: META.ended, endH: META.endH || '', wk: w,
    disc: CampaignSecrets.clean(META.disc), mys: Mystery.normProf(META.mys), risk: OptionalRisk.bookClean(META.risk), pf: Personnel.clean(META.pf) };
  o.tips = SEEN.size; o.pend = [WK_PEND.length, WK_WAIT.length, pfPvpList().length];
  o.title = [$('metaLine').textContent, $('resumeRunBtn').hidden, $('newRunLbl').hidden]; renderWorkshop(); o.shop = [$('workList').textContent, $('wkBook').textContent, $('wkRefund').textContent, $('startInsp').querySelector('.on').textContent, ($('startCharm').querySelector('.on') || {}).textContent || ''];
  o.file = pfSections().map(s => [s.id, s.entries]);
  const R0 = Math.random, D0 = Date.now; let z = 7; Math.random = () => (z = (z * 16807) % 2147483647) / 2147483647; Date.now = () => 1798000000000;
  try { RW.s = 11; RP.s = 22; startGame(1); } finally { Math.random = R0; Date.now = D0; }
  const cm = mapCm(); o.run = { id: g.runId, map: cm.map, hp: [g.p.hp, g.p.maxHp], gold: g.gold, dice: g.p.dice | 0, dmg: g.metaDmg, boss: g.metaBoss, heal: g.healMul, shop: g.shopMul, wind: g.windLeft, wk: g.wk, charms: g.charms, slots: SLOTS, pick: (g.choices || []).map(c => c.id), rw: RW.s, rp: RP.s };
  toMenu(); return o;`;
/* a long-time player: shards, ranks, wins, unlocks, a hero of their own, waiting credits and an unfinished run */
const VETERAN = `META.shards = 512; META.total = 9000; META.runs = 23; META.wins = 10; META.best = 4321; META.ups = { vigor: 3, edge: 2, charm: 1, spare: 1, _insp: 2, _charm: 1 }; META.wk = wkBlank(); META.wk.marks = WK_ZONES.slice(0, 4); META.wk.refund = 1; META.wk.bp = ['lost']; META.wk.rec = [EVOS[0].id]; wkFix();
  META.look = { shell: 2, glow: 3, head: 1 }; META.ended = ['old1', 'old2'];
  META.disc = CampaignSecrets.envDone(META.disc, 'lamp').profile || CampaignSecrets.envDone(META.disc, 'lamp'); META.risk.beat = ['mini:crawl', 'main:drum']; META.pf = Personnel.bump(META.pf, 'kills', 50, 'k1').prof;
  saveMeta(); markSeen('a tip'); markSeen('another tip');
  localStorage.setItem('bbi_route', 'map'); startGame(1); for (let i = 0; i < 9 && g.ui === 'pick'; i++) choose(0); g.trans = 0; g.gold = 77; runAuto(true);`;
const RESET = (keep) => `openSettings('title'); $('prReset').click(); const t = $('prTxt').textContent; $('${keep === false ? "prGo2" : "prGo"}').click(); return { t, rl: window.__rl, err: $('prNote').textContent };`;

(async () => {
  /* 1 */
  const F = await page("fresh", SETTINGS), fresh = F.J(PLAY);
  const A = await page("veteran", SETTINGS);
  const a0 = A.J(VETERAN + `const run = g.runId; toMenu(); return { run, resume: !$('resumeRunBtn').hidden, len: CampaignMap.bracketFor(META.wins).stretches };`);
  const old = store(A.p);
  check("the old save has an unfinished run, 10 wins and the longest map", a0.resume && a0.len === 8 && old.bbi_run, a0);
  const vet = (await page("veteran2", old)).J(PLAY);
  check("control: a long-time player's profile, map and opening run differ from a fresh player's", !eq(vet.meta, fresh.meta) && !eq(vet.run.map.nodes, fresh.run.map.nodes) && vet.run.hp[0] === fresh.run.hp[0] + 30 && vet.tips > 0);
  const r = A.J(RESET()), after = store(A.p);
  check("the button asks first, says what goes and that the old save is kept, then reloads the page", r.rl === 1 && /new player/.test(r.t) && /unfinished run/.test(r.t) && /kept/.test(r.t), r);
  const B = await page("reset", after, { session: sess(A.p) }), said = B.p.ev("$('prDone').textContent"), reset = B.J(PLAY);
  for (const k of ["meta", "tips", "pend", "title", "shop", "file"]) check("a reset save is a fresh player's: " + k, eq(reset[k], fresh[k]), { reset: reset[k], fresh: fresh[k] });
  for (const k of Object.keys(fresh.run)) if (!eq(reset.run[k], fresh.run[k])) check("the opening run matches: " + k, false, { reset: reset.run[k], fresh: fresh.run[k] });
  check("the opening run is a fresh player's: map, health, gold, damage, prices, charms, first cards, dice rolls", eq(reset.run, fresh.run));
  check("the title says so, once", /Progress reset/.test(said) && B.p.ev("$('prDone').textContent") === "", said);
  check("settings are kept", Object.keys(SETTINGS).every((k) => after[k] === old[k]), after);
  check("the hero's look is kept", eq(JSON.parse(after["charmcrawl.save.v1"]).look, JSON.parse(old["charmcrawl.save.v1"]).look));

  /* 2. play on the reset save, reset again (the copy stays), then restore */
  B.J(`META.shards += 30; META.total += 30; META.runs++; saveMeta(); markSeen('new tip'); return 1;`);
  const want = JSON.parse(after.bbi_backup).keys, s2 = B.J(RESET(true)), st2 = store(B.p);
  check("a second reset names the copy it already has and keeps it", s2.rl === 1 && /already have one/.test(s2.t) && /512 shards, 23 runs, 10 wins/.test(s2.t) && st2.bbi_backup === after.bbi_backup && JSON.parse(st2["charmcrawl.save.v1"]).total === 0, s2);
  const C = await page("reset2", st2);
  const c = C.J(`openSettings('title'); const o = { note: $('prNote').textContent, shown: !$('prRestore').hidden }; $('prRestore').click(); o.t = $('prTxt').textContent; o.two = $('prGo2').hidden; $('prNo').click(); o.cancel = $('prAsk').hidden && window.__rl === 0; $('prRestore').click(); $('prGo').click(); o.rl = window.__rl; return o;`);
  const back = store(C.p);
  check("restore asks first, Cancel changes nothing, then it reloads", c.shown && /512 shards/.test(c.note) && /lost/.test(c.t) && c.two && c.cancel && c.rl === 1, c);
  check("the old save is back exactly: save, unfinished run, waiting credits and tips, character for character", eq(pick(back), PROGRESS.map((k) => (k in want ? want[k] : null))) && !("bbi_backup" in back), { back: pick(back) });
  const o0 = JSON.parse(old["charmcrawl.save.v1"]), o1 = JSON.parse(back["charmcrawl.save.v1"]); for (const x of [o0, o1]) { delete x.at; delete x.wk.rev; }
  check("and it is the save from before the reset (only its write time and number moved on)", eq(o0, o1) && back.bbi_run === old.bbi_run && back.bb_seen === old.bb_seen);
  const D = await page("restored", back), d = D.J(`const o = { resume: !$('resumeRunBtn').hidden }; o.ok = runResume(); o.run = g.runId; o.gold = g.gold; toMenu(); return o;`);
  check("the unfinished run resumes with its gold", d.resume && d.ok && d.run === a0.run && d.gold === 77, d);
  check("a restored save plays as it did", eq((await page("restored2", back)).J(PLAY), vet));
  const E = await page("reset3", st2);
  E.J(`META.shards = 44; META.total = 44; saveMeta(); return 1;`); E.J(RESET(false));
  const e = JSON.parse(store(E.p).bbi_backup);
  check("the second button keeps the newer save instead", JSON.parse(e.keys["charmcrawl.save.v1"]).shards === 44, e.at);

  /* 3. waiting credits; another tab */
  const P1 = { bbi_wk_pend: JSON.stringify([{ t: "room", k: "rx:0:1:room", pr: 0, ps: [0], f: -1, n: 5 }]), bbi_pvp_pend: '["m1:duel"]' };
  const G = await page("waiting", Object.assign({}, old, P1)); G.J(RESET());
  const gs = store(G.p), g2 = (await page("waiting2", gs)).J(PLAY);
  check("credits that were waiting do not land in the reset save", !("bbi_wk_pend" in gs) && !("bbi_pvp_pend" in gs) && eq(g2.meta, fresh.meta), g2.meta);
  const T2 = await page("othertab", old);
  const t = T2.J(`localStorage.setItem('charmcrawl.save.v1', 'RESET'); localStorage.setItem('bbi_reset', 'zz');   /* what the first tab's reset leaves */
    localStorage.removeItem('bbi_run'); localStorage.removeItem('bb_seen');
    META.shards += 5; const o = { save: saveMeta() }; markSeen('late tip'); pfMatch(true, 'duel', 'late'); WK_PEND.push({ t: 'room', k: 'late', ps: [0], f: -1 }); wkPendStore(); startGame(1); for (let i = 0; i < 9 && g.ui === 'pick'; i++) choose(0); g.trans = 0; o.run = runAuto(true);
    const ev = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(ev); o.asks = ev.defaultPrevented; toMenu();
    o.left = Object.keys(localStorage).filter(k => ['bbi_run', 'bbi_wk_pend', 'bbi_pvp_pend', 'bb_seen'].indexOf(k) >= 0); o.kept = localStorage.getItem('charmcrawl.save.v1'); return o;`);
  await new Promise((q) => setTimeout(q, 50));
  check("a second tab still holding the old save writes nothing back, asks nothing, and reloads", t.save === false && !t.run && !t.asks && !t.left.length && t.kept === "RESET" && T2.p.ev("window.__rl") >= 1, t);

  /* 4 */
  const why = `openSettings(g.mode === 'menu' ? 'title' : 'pause'); return { why: $('prNote').textContent, off: $('prReset').hidden && $('prRestore').hidden, done: progReset(true), rl: window.__rl };`;
  const K = await page("when", old);
  const run = K.J(`startGame(1); for (let i = 0; i < 9 && g.ui === 'pick'; i++) choose(0); g.trans = 0; pauseGame(); ` + why);
  check("not in a run", run.off && /Quit to the menu/.test(run.why) && !run.done && !run.rl, run);
  const room = K.J(`toMenu(); const n = window.__NET, s0 = n.state; n.state = () => Object.assign({}, s0(), { role: 'host' }); try { ` + why.replace("return {", "return window.__x = {") + ` } finally { n.state = s0; }`);
  check("not with a room open", room.off && /Leave your room/.test(room.why) && !room.done, room);
  const acct = K.J(`SAVE.acct = true; try { ` + why + ` } finally { SAVE.acct = false; }`);
  check("not for a save in a Claude account", acct.off && /account/.test(acct.why) && !acct.done, acct);
  const none = F.J(`localStorage.removeItem('charmcrawl.save.v1'); localStorage.removeItem('bbi_run'); return 1;`) && (await page("nothing", SETTINGS)).J(`openSettings('title'); return { dis: $('prReset').disabled, why: $('prNote').textContent, res: $('prRestore').hidden };`);
  check("a new player has nothing to reset or restore", none.dis && none.res && /new player already/.test(none.why), none);
  check("and right after a reset it is off, with the old save offered", eq((await page("again", after)).J(`openSettings('title'); return [$('prReset').disabled, $('prRestore').hidden];`), [true, false]));

  /* 5 */
  const Q = await page("full", old), before = pick(store(Q.p));
  const q = Q.J(`const S = Object.getPrototypeOf(localStorage), set = S.setItem; S.setItem = function (k, v) { if (k === 'bbi_backup') throw new Error('full'); return set.call(this, k, v); };
    try { ${RESET()} } finally { S.setItem = set; }`), qa = pick(store(Q.p));
  /* a load fingerprints the counted runs (endH), so a page's first save adds that whether or not anything was reset */
  const strip = (x) => { const d2 = JSON.parse(x); delete d2.at; delete d2.wk.rev; delete d2.endH; return d2; };
  check("no room for the copy: nothing is reset, and it says so", q.rl === 0 && /nothing was reset/.test(q.err) && eq(strip(qa[0]), strip(before[0])) && eq(qa.slice(1), before.slice(1)) && !("bbi_backup" in store(Q.p)) && !("bbi_reset" in store(Q.p)), q);
  check("and the page goes on saving", Q.J(`META.shards = 600; return [saveMeta(), JSON.parse(localStorage.getItem(SAVE_KEY)).shards];`)[1] === 600);
  const Q2 = await page("full2", old), q2 = Q2.J(`const S = Object.getPrototypeOf(localStorage), set = S.setItem; let n = 0; S.setItem = function (k, v) { if (k === SAVE_KEY && localStorage.getItem('bbi_reset') && !n++) throw new Error('refused'); return set.call(this, k, v); };
    try { ${RESET()} } finally { S.setItem = set; }`);
  check("a write refused half way puts everything back", q2.rl === 0 && eq(strip(pick(store(Q2.p))[0]), strip(before[0])) && eq(pick(store(Q2.p)).slice(1), before.slice(1)) && !("bbi_backup" in store(Q2.p)), q2);
  const LEG = { "charmcrawl.save.v1": JSON.stringify({ shards: 40, ups: { vigor: 2 }, runs: 5, wins: 1, best: 100, total: 90 }) };
  const L = await page("legacy", LEG), l0 = L.J(`return { s: META.shards, v: META.ups.vigor, w: META.wins };`); L.J(RESET());
  const l1 = (await page("legacy2", store(L.p))).J(PLAY);
  check("an older save (before the Workshop) loads, resets to a fresh player", l0.s === 40 && l0.v === 2 && l0.w === 1 && eq(l1.meta, fresh.meta), l1.meta);
  const L3 = await page("legacy3", store(L.p)); L3.J(`openSettings('title'); $('prRestore').click(); $('prGo').click(); return 1;`);
  check("and comes back", eq((await page("legacy4", store(L3.p))).J(`return { s: META.shards, v: META.ups.vigor, w: META.wins };`), l0));

  const errs = pages.flatMap((p) => p.errors.map((x) => p.label + ": " + x));
  check("no page errors", !errs.length, errs.slice(0, 4));
  pages.forEach((p) => p.close());
  console.log(bad ? bad + " FAILED" : "ALL OK"); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
