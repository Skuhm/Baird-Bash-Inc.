/* Esc on a keyboard steps back one level on every menu (V, Dec 23), in jsdom with real key events.
     title    every screen and dialog the title opens; what is typed or open inside one closes first; Settings' reset confirm is cancelled
     run      pause, its Settings, Personnel File, map and opened cards; the shop and its picked charm; every service desk; a reward pick stays
     shared   the same in a co-op run on this phone (the run goes on), and a match (campaign PvP)
     cover    every .screen and dialog in the page is named here, so a new menu cannot be missed
   One press does one thing: nothing closed by a press also pauses or resumes, and a held key's repeats do nothing.
   Run: NODE_PATH=<folder with jsdom and three@0.128.0> node tests/esc-menus.cjs [index.html]   (ONLY=title,run,shared) */
"use strict";
const path = require("path"), file = process.argv[2] || path.join(__dirname, "..", "index.html");
process.env.BUILD = file;
const { makePage } = require("./net-lab.cjs"), { lab } = require("./lab-kit.cjs");
const ONLY = (process.env.ONLY || "").split(",").filter(Boolean), want = (k) => !ONLY.length || ONLY.includes(k);
let bad = 0; const check = (n, ok, i) => { if (!ok) bad++; console.log((ok ? "ok   " : "FAIL ") + n + (ok ? "" : " " + JSON.stringify(i === undefined ? "" : i).slice(0, 900))); };
const HELP = `window.K = (() => {
  const K = {};
  /* a real press: the game's handlers first; an open dialog closes itself (cancel, then close) unless the press was used up */
  K.key = (code, o) => { const t = document.activeElement && document.activeElement !== document.body ? document.activeElement : document.body, dl = document.querySelector('dialog[open]');
    const e = new KeyboardEvent('keydown', Object.assign({ code, key: code === 'Escape' ? 'Escape' : code, bubbles: true, cancelable: true }, o || {})); (dl && !dl.contains(t) ? dl : t).dispatchEvent(e);
    if (code === 'Escape' && !e.defaultPrevented && dl && dl.open && !(o && o.repeat)) { const c = new Event('cancel', { cancelable: true }); dl.dispatchEvent(c); if (!c.defaultPrevented) dl.close(); }
    document.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true })); return e.defaultPrevented; };
  K.esc = o => K.key('Escape', o);
  K.up = () => { const s = [...document.querySelectorAll('.screen')].filter(x => !x.classList.contains('hidden')).map(x => x.id), d = document.querySelector('dialog[open]'); return (d ? d.id : s.join('+') || 'play') + (g.mode === 'pause' ? '/paused' : ''); };
  K.steps = (n) => { const o = []; for (let i = 0; i < n; i++) { K.esc(); o.push(K.up()); } return o.join(' > '); };
  K.click = id => { $(id).click(); return K.up(); };
  return K;
})(); 1`;
const prep = (p) => { p.ev(HELP); return (c) => JSON.parse(p.ev("JSON.stringify((() => { " + c + " })())")); };
const errs = [];

async function title() {
  const p = await makePage(file, "title", { local: { bbi_route: "map" } }), J = prep(p);
  const go = (open, n) => J(`${open}; const a = K.up(); return a + ' > ' + K.steps(${n});`);
  const is = (name, got, want2) => check(name, got === want2, got);
  is("title: Settings goes back", go("K.click('setBtn')", 2), "settings > title > title");
  is("title: Character goes back", go("K.click('workBtn')", 1), "workshop > title");
  is("title: Practice goes back", go("K.click('practiceBtn')", 1), "practice > title");
  is("title: Personnel File goes back", go("K.click('pfBtn0')", 1), "personnel > title");
  is("title: Hero creator goes back to Character, then the title", go("K.click('workBtn'); openMaker()", 2), "heroMaker > workshop > title");
  is("title: Play with Friends closes", go("K.click('friendsBtn')", 1), "friendsPanel > title");
  is("title: PvP on this computer closes", go("K.click('friendsBtn'); K.click('versusBtn')", 1), "versusPanel > title");
  is("title: Arena online closes", go("K.click('friendsBtn'); K.click('arenaOnlineBtn')", 1), "netRoom > title");
  is("title: the co-op lobby goes back", go("K.click('friendsBtn'); K.click('coopBotBtn')", 1), "lobby > title");
  const j = J(`K.click('friendsBtn'); K.click('coopBtn'); const b = [...document.querySelectorAll('#lobbyBody button')].find(x => /Join/i.test(x.textContent)); b.click(); const i = document.querySelector('#lobbyBody input'); i.focus(); i.value = 'AB';
    const o = [!!i]; K.esc(); o.push(K.up(), !!document.querySelector('#lobbyBody input')); K.esc(); o.push(K.up()); return o;`);
  check("title: typing a room code, Esc leaves the code, then the lobby", JSON.stringify(j) === JSON.stringify([true, "lobby", false, "title"]), j);
  const r = J(`META.shards = 9; META.total = 9; saveMeta(); K.click('setBtn'); $('prReset').click(); const o = { ask: !$('prAsk').hidden }; K.esc(); o.a = [K.up(), $('prAsk').hidden, META.shards, !!localStorage.getItem('bbi_backup')]; K.esc(); o.b = K.up(); return o;`);
  check("reset confirm: Esc cancels it and nothing is reset; the next one leaves Settings", r.ask && JSON.stringify(r.a) === '["settings",true,9,false]' && r.b === "title", r);
  const k = J(`K.click('setBtn'); $('kbList').querySelector('.kb').click(); const o = { wait: !!KBSET.wait, was: KB.up[0] }; K.esc(); o.a = [K.up(), !!KBSET.wait, KB.up[0]]; $('kbList').querySelector('.kb').click(); K.key('KeyI'); o.set = KB.up[0]; K.esc(); o.b = K.up(); return o;`);
  check("key setting: Esc drops the box that waits for a key, changes no key, and stays in Settings; other keys still set", k.wait && JSON.stringify(k.a) === JSON.stringify(["settings", false, k.was]) && k.set === "KeyI" && k.b === "title", k);
  const f = J(`META.wk.refund = 1; META.ups = { vigor: 1 }; wkFix(); K.click('workBtn'); $('wkRefBtn').click(); const o = [!!$('wkRefNo')]; K.esc(); o.push(K.up(), !!$('wkRefNo'), META.ups.vigor); K.esc(); o.push(K.up()); return o;`);
  check("refund preview: Esc cancels it, then leaves Character", JSON.stringify(f) === '[true,"workshop",false,1,"title"]', f);
  const s = J(`META.pf.fn.search = 1; K.click('pfBtn0'); const i = $('pfSearch'); i.focus(); i.value = 'boss'; i.dispatchEvent(new Event('input')); const o = [K.up()]; K.esc(); o.push(K.up(), i.value, PF_UI.q); K.esc(); o.push(K.up()); return o;`);
  check("Personnel File search: Esc clears it, then goes back", JSON.stringify(s) === '["personnel","personnel","","","title"]', s);
  const h = J(`K.click('workBtn'); openMaker(); $('vc-seed').focus(); const o = []; K.esc(); o.push(K.up(), document.activeElement === $('vc-seed')); K.esc(); o.push(K.up()); K.esc(); o.push(K.up()); return o;`);
  check("Hero creator: Esc leaves the box you type in first", JSON.stringify(h) === '["heroMaker",false,"workshop","title"]', h);
  const nr = J(`startGame(1); for (let i = 0; i < 9 && g.ui === 'pick'; i++) choose(0); g.trans = 0; runAuto(true); toMenu(); document.querySelector('[data-lv="2"]').click(); const o = [$('newRunAsk').hidden]; K.esc(); o.push($('newRunAsk').hidden, K.up(), !!localStorage.getItem('bbi_run')); o.push(K.esc()); return o;`);
  check("'Start a new run?': Esc keeps the saved run; on the bare title Esc is left to the browser", JSON.stringify(nr) === '[false,true,"title",true,false]', nr);
  const held = J(`K.click('workBtn'); openMaker(); const o = []; K.esc(); for (let i = 0; i < 5; i++) K.esc({ repeat: true }); o.push(K.up()); K.esc(); return o;`);
  check("holding Esc steps back once", held[0] === "workshop", held);
  const ar = J(`openArena(); const f = $('arenaFrame'); let n = 0; Object.defineProperty(f, 'contentWindow', { value: { esc() { n++; } } }); K.esc(); const o = [n, K.up()]; f.remove(); return o;`);
  check("the 2D sandbox gets the press", ar[0] === 1 && ar[1] === "title", ar);
  errs.push(...p.errors);
  /* the sandbox's own page, from its template */
  const { JSDOM } = require("jsdom"), d = new JSDOM('<!doctype html><i id="arenaFrame"></i>' + p.ev("$('arenaTemplate').innerHTML"), { runScripts: "dangerously", pretendToBeVisual: true,
    beforeParse(w) { w.HTMLCanvasElement.prototype.getContext = () => new Proxy({}, { get: (t, k) => t[k] || (() => ({ addColorStop() {} })), set: (t, k, v) => { t[k] = v; return true; } }); } }), W = d.window, Q = (id) => W.document.getElementById(id);
  const esc = () => W.document.body.dispatchEvent(new W.KeyboardEvent("keydown", { code: "Escape", bubbles: true, cancelable: true })), st = () => (!Q("arenaFrame") ? "closed" : Q("match").hidden ? "setup" : /Paused/.test(Q("result").textContent) ? "paused" : "match");
  const seq = [st()]; Q("start").click(); seq.push(st()); esc(); seq.push(st()); esc(); seq.push(st()); W.eval("active=false"); esc(); seq.push(st()); esc(); seq.push(st());
  check("the 2D sandbox: Esc pauses and resumes a match, goes back from its result, then to the title", seq.join() === "setup,match,paused,match,setup,closed", seq);
  W.close(); p.close();
}

const GO = `window.GO = (t) => {   /* a solo map run standing at a stop of this kind (a test shortcut) */
    let R = null, i = -1; for (let seed = 1; seed < 200 && i < 0; seed++) { R = CampaignMap.forGame({ runId: 'esc' + seed, seed, wins: 4 }); i = R.stops.findIndex(s => s.t === t); }
    routeRun(1, R); for (let k = 0; k < 9 && g.ui === 'pick'; k++) choose(0); g.route.at = i; g.route.cm.run.cur = null; stopLoad(i); g.trans = 0; g.ui = null; return i; }; 1`;
async function run() {
  const p = await makePage(file, "run", { local: { bbi_route: "map" } }), J = prep(p); p.ev(GO);
  J(`startGame(1); for (let i = 0; i < 9 && g.ui === 'pick'; i++) choose(0); g.trans = 0; return 1;`);
  const is = (name, got, want2) => check(name, got === want2, got);
  is("play: Esc pauses, Esc resumes", J("return K.up() + ' > ' + K.steps(3)"), "play > pause/paused > play > pause/paused");
  is("pause: Settings goes back to pause, not into the run", J("K.click('setBtn2'); return K.up() + ' > ' + K.steps(2)"), "settings/paused > pause/paused > play");
  is("pause: Personnel File goes back to pause", J("K.esc(); K.click('pfBtn'); return K.up() + ' > ' + K.steps(2)"), "personnel/paused > pause/paused > play");
  is("the map closes into the run it was opened from", J("mapOpen(); return K.up() + ' > ' + K.steps(1)"), "mapView/paused > play");
  const c = J("K.esc(); const c = $('pauseBuild').querySelector('.pc'); if (c) c.click(); const o = [!!c, !!$('pauseBuild').querySelector('.pc.open')]; K.esc(); o.push(K.up(), !!$('pauseBuild').querySelector('.pc.open')); K.esc(); o.push(K.up()); return o;");
  check("pause: an opened card closes first, then pause", JSON.stringify(c) === '[true,true,"pause/paused",false,"play"]', c);
  is("P still pauses and resumes", J("K.key('KeyP'); const a = K.up(); K.key('KeyP'); return a + ' > ' + K.up()"), "pause/paused > play");
  const held = J("K.esc(); for (let i = 0; i < 6; i++) K.esc({ repeat: true }); const o = K.up(); K.esc(); return [o, K.up()];");
  check("holding Esc pauses once", JSON.stringify(held) === '["pause/paused","play"]', held);
  const sh = J("placeCharm(CAMPAIGN_CHARMS[0].id); openShop(); const i = g.charms.findIndex(Boolean); tapSlot(i); const o = [K.up(), g.sel === i]; K.esc(); o.push(K.up(), g.sel); K.esc(); o.push(K.up(), g.ui); return o;");
  check("shop: the picked charm lets go first, then the shop closes, with no pause", JSON.stringify(sh) === '["shop",true,"shop",-1,"play",null]', sh);
  is("shop: pausing over it is not possible by Esc, and nothing else opens", J("openShop(); K.esc(); return K.up()"), "play");
  for (const [t, open, scr] of [["break", "openBreak()", "breakroom"], ["mystery", "openMystery()", "mystery"], ["rnd", "openRnd()", "rnd"], ["lounge", "openLounge()", "lounge"]]) {
    const r = J(`const i = GO('${t}'); if ('${t}' === 'lounge') rlSet(RndLounge.grantPass(rl(), 'test').s); const s = ${open}; return [i >= 0, K.up(), K.steps(1), g.ui];`);
    check("service: " + scr + " closes with no pause", r[0] && r[1] === scr && r[2] === "play" && !r[3], r);
  }
  const rd = J("GO('rnd'); for (const P of POWERS.filter(x => !x.req && x.fam).slice(0, 4)) { gainPower(P.id); gainPower(P.id); } openRnd(); const b = $('rdBody').querySelector('button:not([disabled])'); if (b) b.click(); const o = [!!b, !!(g.rnd && g.rnd.p)]; K.esc(); o.push(K.up(), !!(g.rnd && g.rnd.p)); K.esc(); o.push(K.up()); return o;");
  check("service: R&D steps back from a procedure to the desk, then out", JSON.stringify(rd) === '[true,true,"rnd",false,"play"]', rd);
  const lf = J("GO('merchant'); gainPower(POWERS.filter(x => !x.req && x.fam)[0].id); lfGrant('escLf'); const ok = lostFoundOpen('escLf'); lfTab('rb'); lfDraftStart(); const o = [ok, !!g.lf.draft]; K.esc(); o.push(K.up(), !!(g.lf && g.lf.draft)); K.esc(); o.push(K.up(), g.ui); return o;");
  check("service: Lost & Found drops the draft first, then closes", JSON.stringify(lf) === '[true,true,"lostfound",false,"play",null]', lf);
  const pf = J("pfOpen('hub'); const a = K.up(); K.esc(); return [a, K.up(), g.ui];");
  check("the Records desk's Personnel File closes, with no pause under it", JSON.stringify(pf) === '["personnel","play",null]', pf);
  const wg = J("g.wgOffer = { k: 'x', list: [], held: [], sel: [], why: '', t: 6 }; showScreen('wager'); const a = K.up(); K.esc(); return [a, K.up(), g.wgOffer];");
  check("a Wager offer: Esc takes no Wager", JSON.stringify(wg) === '["wager","play",null]', wg);
  const pk = J("showPick('bless', powerChoices(false)); const n = g.choices.map(x => x.id).join(), o = [K.up()]; K.esc(); o.push(K.up()); K.esc(); o.push(K.up(), g.ui === 'pick' && g.choices.map(x => x.id).join() === n); choose(0); return o;");
  check("a reward pick stays: Esc pauses over it and comes back to the same cards", JSON.stringify(pk) === '["pick","pause/paused","pick",true]', pk);
  const res = J("for (let i = 0; i < 9 && g.ui === 'pick'; i++) choose(0); endRun(false); const o = [K.up()]; K.esc(); o.push(K.up()); SCR.at -= 1000; K.esc(); o.push(K.up(), g.mode); return o;");
  check("the result: a press as the run ends is not a skip; after that Esc goes to the menu", JSON.stringify(res) === '["result","result","title","menu"]', res);
  const vs = J("$('vsGo').click(); versus.done = true; $('versusPanel').showModal(); const o = [K.up()]; K.esc(); o.push(K.up(), g.mode); return o;");
  check("PvP on this computer: its result closes to the title", JSON.stringify(vs) === '["versusPanel","title","menu"]', vs);
  errs.push(...p.errors); p.close();
}

async function shared() {
  for (const [m, n, o, name] of [["coop", 2, { map: 0 }, "co-op"], ["duel", 2, {}, "a Duel"]]) {
    const T = await lab(m, n, o), { ev, L } = T; ev(HELP);
    const J = (c) => JSON.parse(ev("JSON.stringify((() => { const L = window.__L, RS = window.__RS; " + c + " })())"));
    L("L.clearUi(), L.step(10)");
    const go = J("const f0 = RS.f, o = [K.up()]; K.esc(); L.step(3); o.push(K.up(), RS.paused); K.click('setBtn2'); K.esc(); L.step(3); o.push(K.up(), RS.paused); K.click('pfBtn'); K.esc(); L.step(3); o.push(K.up(), RS.paused); K.esc(); L.step(3); o.push(K.up(), RS.paused, RS.f > f0); return o;");
    check(name + ": pause, Settings and the File step back one at a time while the run goes on", JSON.stringify(go) === '["play","pause",true,"pause",true,"pause",true,"play",false,true]', go);
    const st = J("K.esc(); K.click('setBtn2'); const o = [$('prReset').hidden, $('prNote').textContent, progReset(true)]; K.esc(); K.esc(); L.step(3); o.push(K.up()); return o;");
    check(name + ": no reset is offered in it", st[0] && /Quit to the menu/.test(st[1]) && st[2] === false && st[3] === "play", st);
    if (m === "coop") {
      const mp = J("const o = [mapOpen(), K.up()]; K.esc(); L.step(3); o.push(K.up(), RS.paused); return o;");
      check(name + ": the map closes into the run", JSON.stringify(mp) === '[true,"mapView",false]'.replace(',false]', ',"play",false]'), mp);
      const sh = J("L.reach(L.at(0, () => { placeCharm(CAMPAIGN_CHARMS[0].id); openShop(); })); L.step(6); const o = [K.up(), g.ui]; const i = g.charms.findIndex(Boolean); tapSlot(i); L.step(2); o.push(g.sel === i); K.esc(); L.step(2); o.push(K.up(), g.sel); K.esc(); L.step(12); o.push(K.up(), !g.ui, RS.paused); return o;");
      check(name + ": your shop lets go of the charm, then closes; you are not paused", JSON.stringify(sh) === '["shop","shop",true,"shop",-1,"play",true,false]', sh);
      const pk = J("L.reach(L.at(0, () => { g.ui = null; showPick('bless', powerChoices(false)); })); L.step(6); const o = [K.up()]; K.esc(); L.step(3); o.push(K.up(), RS.paused); K.esc(); L.step(6); o.push(K.up(), RS.paused); return o;");
      check(name + ": your pick stays under a pause", JSON.stringify(pk) === '["pick","pause",true,"pick",false]', pk);
      const ps = J("L.clearUi(); L.step(10); L.reach(L.at(0, () => { g.ui = null; openShop(); })); L.step(6); const o = [K.up()]; pauseGame(); K.click('setBtn2'); o.push(K.up()); K.esc(); L.step(3); o.push(K.up(), g.ui); K.esc(); L.step(6); o.push(K.up()); return o;");
      check(name + ": Esc in Settings over an open shop leaves the shop open", JSON.stringify(ps) === '["shop","settings","pause","shop","shop"]', ps);
    }
    errs.push(...T.P.errors); T.P.close();
  }
}

(async () => {
  if (want("title")) await title();
  if (want("run")) await run();
  if (want("shared")) await shared();
  const src = require("fs").readFileSync(file, "utf8"), me = require("fs").readFileSync(__filename, "utf8");
  const ids = [...src.matchAll(/<div id="(\w+)" class="screen[ "]/g), ...src.matchAll(/<dialog id="(\w+)"/g)].map((x) => x[1]).filter((x) => x !== "nogl");   // nogl: the game never started
  check("every menu in the page is covered (" + ids.length + ")", ids.length >= 21 && ids.every((x) => me.includes('"' + x) || me.includes(x + '"') || me.includes(x + "/") || me.includes(" " + x + " ")), ids.filter((x) => !me.includes(x)));
  check("no page errors", !errs.length, errs.slice(0, 4));
  console.log(bad ? bad + " FAILED" : "ALL OK"); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
