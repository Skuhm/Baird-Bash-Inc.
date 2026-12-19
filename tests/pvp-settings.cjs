/* Audit 2 P1-04 (03.19-03.20, 03.27-03.36, 03.39-03.42): the room host's campaign PvP settings, played in the real campaign runs.
   One copy of index.html in jsdom runs a whole match (tests/lab-kit.cjs); the test plays the other seats.
     1. lobby and start packet: the host's buttons, the guest's copy of the settings, sanitizing, the rules every phone reads,
        Teams strictly two against two, the Play with Friends description
     2. powers: Balanced (one rank, a level-up becomes a new power), Unrestricted (stacking to the provisional cap), Base kits
     3. power rewards: Choose (every eligible card), Random (one card, no screen), Earn on Hit (gold, then levels from rival hits)
     4. Workshop: off for everyone, or the host's ranks for every hero equally (a resident friend's start, a Second Wind each)
     5. the intermittent schedule: a cleared zone sends each side to the checkpoint, the nonlethal round, the way home exactly as
        they left, the winner's pick, rival progress on the match bar
   Run: NODE_PATH=<folder with jsdom and three@0.128.0> node tests/pvp-settings.cjs */
"use strict";
const fs = require("fs"), path = require("path");
const { lab } = require("./lab-kit.cjs");
const checks = [];
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 900))); };
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
(async () => {
  /* ---------- 1. lobby, start packet, rules ---------- */
  {
    const { P, J } = await lab("duel", 2, { set: { pw: "open", aq: "hit", wk: 1, sc: "inter" } });
    const a = J(`({ btns: RS.T.setBtns('duel'), pv: RS.T.setBtns('pvpve').map(b => b[0]), ar: RS.T.setBtns('arena').map(b => b[0]),
      san: RS.T.san({ sid: 3, seed: 4, lv: 1, ups: {}, sl: [0], bots: [], mw: { m: 'duel', pw: 'open', aq: 'choose', wk: 0, sc: 'inter', pr: [20, 10, 12, 8] } }).mw,
      bad: RS.T.san({ sid: 3, seed: 4, lv: 1, ups: {}, sl: [0], bots: [], mw: { m: 'duel', pw: 'x', aq: 7 } }).mw,
      opt: RS.T.opt(['teams', 1, 1, 'base', 'random', 0, 'inter']), old: RS.T.opt(['duel', 1, 0]),
      cfg: [RS.mw.pw, RS.mw.aq, RS.mw.wk, RS.mw.sc], g: [g.mwPw, g.mwAq],
      r1: RS.T.rules('duel', 1, 0, { pw: 'balanced', aq: 'choose', wk: 0, sc: 'inter' }), r2: RS.T.rules('teams', 1, 1, { pw: 'base', aq: 'hit', wk: 1, sc: 'final' }),
      need3: RS.T.need('teams', 3), need4: RS.T.need('teams', 4) })`);
    check("the host has a button for each setting (powers, power rewards, Workshop, fights); PvPvE has no fight schedule; Arena keeps its own rules but has the Workshop switch",
      a.btns.map((b) => b[0]).join() === "mwPwBtn,mwAqBtn,mwWkBtn,mwScBtn" && a.pv.join() === "mwPwBtn,mwAqBtn,mwWkBtn" && a.ar.join() === "mwWkBtn", a);
    check("the start packet keeps valid settings and replaces anything else with the normal ones (Workshop on)",
      a.san.pw === "open" && a.san.aq === "choose" && a.san.wk === 0 && a.san.sc === "inter" && a.bad.pw === "normal" && a.bad.aq === "normal" && a.bad.wk === 1 && a.bad.sc === "final", a);
    check("a guest reads the host's settings from the room, and an older host's room reads as the normal settings",
      a.opt.pw === "base" && a.opt.aq === "random" && a.opt.wk === 0 && a.opt.sc === "inter" && a.old.pw === "normal" && a.old.sc === "final" && a.old.wk === 1, a);
    check("the match and every run hold the host's settings", a.cfg.join() === "open,hit,1,inter" && a.g.join() === "open,hit", a);
    check("the rules before play name the power limit, the rewards, the Workshop, the schedule, waiting and the forfeit",
      /Balanced/.test(a.r1) && /Choose/.test(a.r1) && /off for everyone/.test(a.r1) && /nonlethal round/.test(a.r1) && /wait at your crossroads/.test(a.r1) && /forfeit/.test(a.r1) &&
      /Base kits/.test(a.r2) && /Earn on Hit/.test(a.r2) && /equally/.test(a.r2) && !/nonlethal round/.test(a.r2), a);
    check("Teams is strictly two against two", !!a.need3 && a.need4 === "", a);
    check("Play with Friends describes shared and separate runs as they are", /PvPvE puts everyone in one shared run/.test(html) && /Teams \(2 vs 2/.test(html));
    P.close();
  }
  /* ---------- 2. power limits ---------- */
  const lim = async (pw) => {
    const T = await lab("duel", 2, { set: { pw } });
    T.L("L.clearUi()");
    const r = T.J(`L.read(0, () => {
      const multi = POWERS.find(P => P.max > 1 && !P.duo && !P.evo && !P.rule && !P.req), one = POWERS.find(P => P.max === 1 && !P.duo && !P.evo && !P.rule && !P.req);
      for (const k in g.bl) delete g.bl[k];
      const got = []; for (let i = 0; i < 9; i++) got.push(gainPower(multi.id));
      const lvl = powerChoices(true), lvAll = powerAll(true), bless = pickList('bless');
      const lvlNew = lvl.every(P => !lv(P.id)) && lvl.length > 0, lvAllNew = lvAll.every(P => P.duo || P.evo || P.rule || !lv(P.id));
      g.bl[one.id] = 3;
      return { max: multi.max, lv: lv(multi.id), raw: g.bl[multi.id] | 0, n: got.filter(Boolean).length, can: canTake(multi), one: lv(one.id),
        lvlNew, lvAllNew, bless: bless.length, evo: EVOS.some(canTake) };
    })`);
    T.P.close(); return r;
  };
  const bal = await lim("balanced"), open = await lim("open"), base = await lim("base"), norm = await lim("normal");
  check("Normal: each power stops at its own cap", norm.lv === norm.max && norm.n === norm.max, norm);
  check("Balanced: one rank of each power, and a level-up reward offers new powers instead", bal.lv === 1 && bal.n === 1 && !bal.can && bal.lvlNew && bal.lvAllNew && bal.one === 1, bal);
  check("Unrestricted: a power with ranks stacks past its usual cap up to the provisional six, and no further", open.lv === 6 && open.n === 6 && open.max < 6 && !open.can && open.one === 1, open);
  check("Base kits: no power card is offered and a granted rank does nothing", base.lv === 0 && base.n === 0 && base.bless === 0 && base.one === 0, base);
  /* ---------- 3. power rewards ---------- */
  {
    const T = await lab("duel", 2, { set: { aq: "choose" } });
    T.L("L.clearUi()");
    const c = T.J(`L.read(0, () => { const l = pickList('bless'); return { n: l.length, all: powerAll(false).length, ok: l.every(P => canTake(P)) }; })`);
    check("Choose: a power reward shows every eligible power", c.n > 4 && c.n === c.all && c.ok, c);
    T.P.close();
  }
  {
    const T = await lab("duel", 2, { set: { aq: "random" } });
    T.L("L.clearUi()");
    T.L("L.reach(L.at(0, () => { for (const k in g.bl) delete g.bl[k]; g.queue = ['bless']; openNextPick(); }))");
    const r = T.J(`L.read(0, () => ({ ui: g.ui, n: Object.keys(g.bl).filter(k => g.bl[k] > 0).length, q: g.queue.length }))`);
    check("Random: a power reward gives one eligible power with no pick screen", r.ui !== "pick" && r.n === 1 && r.q === 0, r);
    T.P.close();
  }
  {
    const T = await lab("pvpve", 2, { set: { aq: "hit" } });
    T.L("L.clearUi()");
    T.L("L.reach(L.at(0, () => { g.gold = 0; for (const k in g.bl) delete g.bl[k]; g.queue = ['bless']; openNextPick(); }))");
    const r0 = T.J(`L.read(0, () => ({ ui: g.ui, gold: g.gold, n: Object.keys(g.bl).filter(k => g.bl[k] > 0).length }))`);
    check("Earn on Hit: a power reward pays the usual 8 gold and grants no power", r0.ui !== "pick" && r0.gold === 8 && r0.n === 0, r0);
    T.L(`L.reach(L.at(0, () => { const a = L.hero(0), d = L.hero(1); for (let i = 0; i < 9; i++) { d.iframe = 0; d.dashI = 0; d.hp = d.maxHp = 9999; vsHit(a, d, false, 5, 0, 0, false); } }))`);
    const r1 = T.J(`L.read(0, () => { const a = L.hero(0); return { hit: a.mwHit | 0, lv: withP(a, () => POWERS.concat(DUOS).reduce((s, P) => s + lv(P.id), 0)) }; })`);
    check("Earn on Hit: each hit on a rival hero gives one power level, up to the provisional six per hero", r1.hit === 6 && r1.lv >= 6, r1);
    T.P.close();
  }
  /* ---------- 4. Workshop: off for everyone, or equal for every hero ---------- */
  {
    const T = await lab("duel", 2, { set: { wk: 0 } });
    const r = T.J(`({ ups: Object.keys(RS.ups).length, vig: mlv('vigor') })`);
    check("Workshop off: no hero has any rank, the host included", r.ups === 0 && r.vig === 0, r);
    T.P.close();
  }
  {
    const T = await lab("teams", 4, { sh: 1, set: { wk: 1 } });
    T.L("L.clearUi()");
    const r = T.J(`L.read(0, () => {
      const a = L.hero(0), b = L.hero(2);
      META.ups.wind = 1;
      for (const q of [a, b]) { q.iframe = 0; q.hp = 0; }
      withP(a, knockOut); withP(b, knockOut);
      const out = { a: [a.hp > 0, a.mwWind], b: [b.hp > 0, b.mwWind] };
      delete META.ups.wind; return out;
    })`);
    check("each hero in a shared PvP run has their own Second Wind (one hero's revive does not spend the other's)", r.a[0] && r.b[0] && r.a[1] === 0 && r.b[1] === 0, r);
    const src = html.slice(html.indexOf("function addGuest(sl)"), html.indexOf("function dropGuest(sl)"));
    check("a resident friend starts with the same Workshop as the run's own hero (Lucky Start, starting charm), in PvP as in co-op (tests/batch4.cjs plays it)", /p2\.firstRoll/.test(src) && /p2\.B\.charms\[0\]/.test(src) && !/RS\.on && RS\.mw\) \{[^}]*p2\.firstRoll/.test(src));
    T.P.close();
  }
  /* ---------- 5. the intermittent schedule ---------- */
  {
    const T = await lab("duel", 2, { set: { sc: "inter" } });
    const { L, J } = T;
    L("L.clearUi()");
    L("L.reach(L.at(0, () => { L.hero(0).hp = 37; g.areasDone.push('swarm'); }))"); L("L.step(30)"); L("L.settle()");
    const w0 = J(`({ pend: MW.pend.filter(e => e.k === 'c').map(e => [e.seat, e.tk, e.from]), at: RS.T.mwWho().map(x => x.w), fz: L.read(0, () => !!g.mwFz),
      z: MW.ev.filter(e => e.t === 'z').map(e => [e.w, e.k]), ws: MW.ws.length, hud: (RS.T.hud(), L.hud()) })`);
    check("a side that clears a zone goes to the checkpoint: its hero is written down, its run waits with nobody home", w0.pend.length === 1 && w0.pend[0].join() === "0,1,0" && w0.at[0] === -1 && w0.fz && w0.ws === 2, w0);
    check("the match bar shows the waiting side and every side's cleared zones", /Checkpoint: you cleared zone 1/.test(w0.hud) && /you · 1 zone/.test(w0.hud) && /0 zones/.test(w0.hud), w0.hud);
    const inv = J(`L.read(1, () => { const q = L.hero(1); q.mwBag = [1, 0, 0, 0]; return 1; })`);
    L("L.reach(L.at(1, () => { const q = L.hero(1); q.mwBag = [1, 0, 0, 0]; }))"); L("L.cmd(1, ['V', 0, 0])"); L("L.step(30)"); L("L.settle()");
    const turned = J(`({ at: RS.T.mwWho()[1].w, bag: L.read(1, () => L.hero(1).mwBag.join('')) })`);
    check("a run whose side waits at the checkpoint cannot be invaded (the visit is turned away, the ticket kept)", turned.at === 1 && turned.bag === "1000", turned);
    L("L.reach(L.at(1, () => { g.areasDone.push('crawl'); }))"); L("L.step(60)"); L("L.settle()");
    const rd = J(`({ ws: MW.ws.length, cp: MW.ws[2] && MW.ws[2].cp, res: MW.ws[2] && MW.ws[2].res.join(''), wid: RS.wid,
      h: L.read(2, () => g.ps.filter(q => q.seat >= 0).map(q => [q.seat, q.hp === q.maxHp, !!q.mwK])), cpN: L.read(2, () => g.mwCp && g.mwCp.n), x: MW.ev.filter(e => e.t === 'x').length })`);
    check("when every side still running has reached it, the round starts with both heroes at full health", rd.ws === 3 && rd.cp === 1 && rd.res === "01" && rd.h.length === 2 && rd.h.every((h) => h[1]) && rd.cpN === 1, rd);
    L(`L.reach(L.at(2, () => { const a = L.hero(0), d = L.hero(1); d.iframe = 0; d.dashI = 0; d.hp = 1; vsHit(a, d, false, 500, 0, 0, true); }))`);
    const ko = J(`({ x: MW.ev.filter(e => e.t === 'x').length, k: L.read(2, () => { const d = L.hero(1); return d ? [!!d.mwK, d.dead, d.hp] : null; }), res: !!MW.res })`);
    check("a knockout in the round takes nobody out of the match", ko.x === 0 && !ko.res && ko.k && ko.k[0] && !ko.k[1] && ko.k[2] === 1, ko);
    L("L.step(240)"); L("L.settle()");
    const home = J(`({ at: RS.T.mwWho().map(x => x.w), x: MW.ev.filter(e => e.t === 'x').length,
      h0: L.read(0, () => { const q = L.hero(0); return q && [Math.round(q.hp), !q.mwOut, g.ui, g.pickKind, q.mwCpZ]; }),
      h1: L.read(1, () => { const q = L.hero(1); return q && [!q.mwOut, g.ui === 'pick', q.mwCpZ]; }), res: !!MW.res, hud: (RS.T.hud(), L.hud()) })`);
    check("everyone goes home exactly as they left (the winner at the 37 health they left with); nobody is out",
      home.at[0] === 0 && home.at[1] === 1 && home.x === 0 && !home.res && home.h0 && home.h0[0] === 37 && home.h0[1] && home.h1 && home.h1[0], home);
    check("the round's winner gets a normal power pick at home; the other side does not", home.h0[2] === "pick" && /bless|level/.test(home.h0[3]) && !home.h1[1], home);
    check("a side that has been to a checkpoint does not go back for the same zone", home.h0[4] === 1 && home.h1[2] === 1 && J("MW.pend.filter(e => e.k === 'c' && !e.cpU).length") === 0, home);
    L("L.clearUi()");
    const hud2 = J("(RS.T.hud(), L.hud())");
    check("the match bar shows each side's progress", /you · 1 zone/.test(hud2) && /1 zone/.test(hud2.replace(/you · 1 zone/, '')), hud2);
    check("no page errors", !T.P.errors.length, T.P.errors.slice(0, 3));
    T.P.close();
  }
  const fails = checks.filter((x) => !x).length;
  console.log(fails ? "\n" + fails + " failed" : "\nall " + checks.length + " passed");
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
