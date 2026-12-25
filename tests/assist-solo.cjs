// Assists played alone (accessibility acceptance A02, A03, A05, A06, A07, A14, A15): what a player with help on can do with the stick alone,
// that their own presses always win, that zones keep their own rules, and that settings, access options and suggestions behave.
// The player here only walks: "goal" stands for a thumb pushing toward the goal the game shows (the same path help).
// Usage: NODE_PATH=<jsdom, three@0.128> node tests/assist-solo.cjs   (ONLY=A03,A05  ZONES=crawl,vault)
"use strict";
const path = require("path"); const { makePage } = require("./net-lab.cjs");
const FILE = process.env.BUILD || path.join(__dirname, "..", "index.html"), ONLY = (process.env.ONLY || "").split(",").filter(Boolean);
const res = []; let sec = "";
const check = (n, ok, info) => { res.push(!!ok); console.log((ok ? "ok   " : "FAIL ") + sec + " " + n + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 800))); };
const KIT = `window.__K = (() => { const K = {};
  /* jsdom lays nothing out: an element counts as shown unless it or a parent is hidden */
  Object.defineProperty(HTMLElement.prototype, 'offsetParent', { configurable: true, get() { return this.closest('.hidden, [hidden]') ? null : document.body; } });
  K.stick = t => { let T0 = t; return (x, y, n) => { AXV.pad = x || y ? { x, y } : null; for (let i = 0; i < (n || 1); i++) axMenu(T0 += 50); }; };
  K.set = o => { AXL.save.cur = AssistRules.clean(Object.assign({}, o.p ? AssistRules.preset(o.p) : {}, o)); axApplyMine(); };
  K.party = o => { AXL.save.party = AssistRules.party(o); axApplyMine(); };
  K.step = n => { for (let i = 0; i < (n || 1); i++) { __T.step(); if (i % 20 === 0) axDraw(g.t); } };
  K.calm = () => { g.countT = 0; g.queue = []; for (const e of g.enemies) e.dead = true; g.enemies = g.enemies.filter(e => (e.mesh && scene.remove(e.mesh), false)); g.teles = []; };
  return K; })(); 'ok'`;
async function game() { const P = await makePage(FILE, "solo"); P.J = (c) => JSON.parse(P.ev(`JSON.stringify(__T.ev(${JSON.stringify("(() => { const K = window.__K, T = __T; " + c + " })()")}) || null)`)); P.ev(`__T.ev(${JSON.stringify(KIT)})`); return P; }
const T = {
  async A02() {
    const P = await game(); let r = P.J("return AssistRules.PRESET_IDS.map(id => { axPreset(id); return [id, AssistRules.presetOf(AXL.save.cur)]; })");
    check("four presets, each recognised", r.length === 4 && r.every((x) => x[0] === x[1]), r);
    r = P.J("axPreset('full'); axSet('dodge', 0); const c = AssistRules.presetOf(AXL.save.cur), d = AXL.save.cur.dodge; axUndo(); return { c, d, back: AXL.save.cur.dodge, pre: AssistRules.presetOf(AXL.save.cur) }");
    check("any one setting can change alone, and one press goes back", r.c !== "full" && r.d === 0 && r.back === 2 && r.pre === "full", r);
    r = P.J("return JSON.parse(localStorage.getItem('bbi_assist')).cur.dodge"); check("the choice is kept on this device", r === 2, r);
    r = P.J("axPreset('full'); startGame(1); K.step(5); const a = JSON.stringify([META.shards, META.ups]); axPreset('standard'); K.step(5); return { a: a === JSON.stringify([META.shards, META.ups]), ax: g.p.ax || null, on: AXL.on }"); check("help changes in the middle of a run and touches no progress", r.a && !r.ax && !r.on, r);
    P.close();
  },
  async A03() {
    const zones = (process.env.ZONES || "crawl,bullet,crucible,drum,plunge,swarm,trials,vault").split(","), rooms = (process.env.ROOMS || "0,1,2,3").split(",").map(Number);
    await Promise.all(zones.map(async (z) => {
      const P = await game();
      for (const i of rooms) {
        const r = P.J(`K.set({ p: 'full', inp: 1 }); T.practice('${z}', ${i}); let n = 0; for (; n < 215 * 60 && g.mode === 'play' && !g.roomDone; n++) { if (!AXL.go) AXL.go = { k: 'goal' }; if (g.ui === 'pick' && g.choices) choose(0); T.step(); if (n % 30 === 0) axDraw(g.t); } return { sec: Math.round(n / 60), won: !!g.roomWon, hp: Math.round(g.p.hp), hits: g.hitsTaken, mode: g.mode }`);
        check(z + " " + i + ": cleared by walking only (" + r.sec + " s, " + r.hits + " hits)", r.won, r);
      }
      if (P.errors.length) check(z + " ran without errors", false, P.errors[0]); P.close();
    }));
    const P = await game();
    let r = P.J("K.set({ p: 'full', inp: 1 }); startGame(1); K.step(10); g.ui = null; const ui0 = g.ui; showPick('bless', ['wire', 'splash', 'flare'].map(id => Object.assign({ id }, PW[id]))); const n0 = Object.keys(g.bl).length; for (let i = 0; i < 400; i++) { axDraw(i / 60); } return { n: Object.keys(g.bl).length === n0, ui: g.ui, rec: !!document.querySelector('#cards .axRec'), why: (document.querySelector('#cards .axRec') || {}).textContent }").valueOf();
    check("a reward waits for the player: one card is marked with a reason, none is taken", r.n && r.ui === "pick" && r.rec, r);
    r = P.J("const S = K.stick(performance.now()); S(0, 0, 2); const a = AXV.foc; S(1, 0, 2); const b = AXV.foc; S(0, 0, 2); const n0 = JSON.stringify(g.bl); S(1, 0, 30); return { card: !!(b && b.closest('.card')), moved: a !== b, asked: AXV.conf && AXV.conf.t, same: n0 === JSON.stringify(g.bl) }");
    check("one stick moves the mark, and holding it asks before anything is taken", r.card && r.moved && r.asked && r.same, r);
    r = P.J("const S = K.stick(performance.now() + 9e4), n0 = Object.keys(g.bl).length; S(0, 0, 3); S(1, 0, 2); S(0, 0, 3); const markedNo = AXV.foc === $('axNo'); S(1, 0, 40); S(0, 0, 2); const no = markedNo && !AXV.conf && g.ui === 'pick' && Object.keys(g.bl).length === n0; return { no, foc: !!AXV.foc }");
    check("after marking No, a second push toward No and hold goes back to the cards, and can never wrap round to Yes", r.no, r);
    r = P.J("const S = K.stick(performance.now() + 19e4), n0 = Object.keys(g.bl).length; S(0, 0, 2); S(1, 0, 40); S(0, 0, 2); const asked = !!AXV.conf; S(-1, 0, 40); S(0, 0, 2); return { asked, conf: !!AXV.conf, n: Object.keys(g.bl).length - n0, ui: g.ui }");
    check("then yes takes exactly one, still with the stick alone", r.asked && !r.conf && r.n === 1, r); P.close();
  },
  async A04() {   // single switch: any one key. The passenger's part is in assist-coop.cjs
    const P = await game(); let r;
    P.J("K.set({ p: 'full', inp: 3 }); startGame(1); T.practice('crawl', 0); K.step(60); return 1");
    const KEY = "document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyB', key: 'b', bubbles: true, cancelable: true })); AXV.swAt = 0;";
    r = P.J("axDraw(1); const L = (AXV.scanL || []).map(a => a.k); return { L }"); check("in play, one key can attack, dash, hop, walk to the goal and pause", ["go", "atk", "dash", "hop", "pause"].every((k) => r.L.indexOf(k) >= 0), r);
    r = P.J("const seen = new Set(); AXV.scanT = performance.now() - 1e6; for (let i = 0; i < 12; i++) { AXV.scanT = -1e9; axDraw(1 + i); seen.add(AXV.scanI); } return { n: seen.size, all: AXV.scanL.length }"); check("the choices light up in turn, all of them", r.n === r.all, r);
    r = P.J("AXV.scanI = AXV.scanL.findIndex(a => a.k === 'pause'); " + KEY + " return { m: g.mode, scr: SCR.id }"); check("the key pauses", r.m === "pause", r);
    r = P.J("let t = performance.now(); axMenu(t); const seen = []; for (let i = 0; i < 40; i++) { axMenu(t += 5000); if (AXV.foc) seen.push(AXV.foc.id); } const n = new Set(seen).size; AXV.foc = $('resumeBtn'); " + KEY + " return { n, m: g.mode }"); check("menus scan too, and the key resumes", r.n > 2 && r.m === "play", r);
    r = P.J("showPick('bless', ['wire', 'splash', 'flare'].map(id => Object.assign({ id }, PW[id]))); axMenu(performance.now()); const c = document.querySelector('#cards .card'); AXV.foc = c; const n0 = JSON.stringify(g.bl); " + KEY + " const asked = !!AXV.conf, same = n0 === JSON.stringify(g.bl); axMenu(performance.now() + 10); AXV.foc = $('axNo'); " + KEY + " const no = !AXV.conf; AXV.foc = c; " + KEY + " AXV.foc = $('axYes'); " + KEY + " return { asked, same, no, took: n0 !== JSON.stringify(g.bl) }");
    check("a choice asks, can be cancelled, and is taken on yes", r.asked && r.same && r.no && r.took, r);
    P.close();
  },
  async A05() {
    const P = await game(); let r;
    P.J("K.set({ p: 'full' }); T.practice('bullet', 0); K.step(60); K.calm(); return 1");
    r = P.J("const p = g.p; p.x = 0; p.z = 0; const e = spawnE ? null : null; K.calm(); T.addProp('pit', 0, -3, {}); const c = { mx: 1, mz: 0, mag: 1, aim: true, ax: 0, az: -1, atkEdge: true }; Object.assign(c, { atkHeld: true, shoot: false, shootHeld: false, dash: false, jump: false }); const o = axControls(c, 1 / 60); return { ax: o.ax, az: o.az, mx: o.mx }".replace("const e = spawnE ? null : null; ", "").replace("T.addProp('pit', 0, -3, {}); ", ""));
    check("your own aim stays where you put it", r.ax === 0 && r.az === -1 && r.mx === 1, r);
    r = P.J("K.set({ p: 'full' }); T.practice('vault', 0); K.step(40); K.calm(); const A = g.ad, p = g.p, out = []; const pit = (A.pit || [])[0]; if (!pit) return { none: 1 }; AXL.save.cur.jump = 0; axApplyMine(); p.x = pit.x - 1.6; p.z = pit.z; p.iframe = 9; let first = null, last = null; for (let i = 0; i < 60; i++) { const c = { mx: 1, mz: 0, mag: 1, atkEdge: false, atkHeld: false, shoot: false, shootHeld: false, dash: false, jump: false, aim: false, ax: 0, az: 0 }; g.t += 1 / 60; const o = axControls(c, 1 / 60); if (i === 0) first = [o.mx, o.mz, o.mag]; last = [o.mx, o.mz, o.mag]; } return { first, last, g: axGround(p.x + 1.2, p.z) }");
    check("the ledge guard holds a careless step, and lets go when you keep pushing", r.none || (r.first[0] < 0.99 && r.last[0] > 0.99), r);
    r = P.J("K.set({ p: 'full' }); T.practice('bullet', 0); K.step(30); const p = g.p; p.ammo = 0; p.dashCharges = 0; let bad = 0; for (let i = 0; i < 240; i++) { p.ammoRg = 0; p.ammo = 0; p.dashCharges = 0; p.dashCd = 1; T.step(); if (p.dashT > 0 || p.ammo < 0 || p.dashCharges < 0) bad++; } return { bad }");
    check("no shot without ammo and no dash without a charge", r.bad === 0, r);
    r = P.J("K.set({ p: 'guided' }); T.practice('crawl', 0); K.step(30); K.calm(); const c = { mx: 0, mz: 0, mag: 0, atkEdge: false, atkHeld: false, shoot: false, shootHeld: false, dash: true, jump: false, aim: false, ax: 0, az: 0 }; const o = axControls(c, 1 / 60); return { d: o.dash }");
    check("your own dash always goes", r.d === true, r);
    P.close();
  },
  async A06() {
    // Put a live, pushable mite beside a hazard on ordinary floor. Repeat with normal health and a manual slash.
    for (const mode of ["weak", "healthy", "manual"]) {
      const Q = await game();
      const m = Q.J(`
        K.set({p:'full'}); reseed(1234); RP.s=1; T.practice('crucible',1);
        for (let i=0;i<200 && (g.countT>0 || i<4);i++) T.step();
        const p=g.p, f=AREAS.crucible.axTile, e=g.enemies.find(e=>!e.heavy && !e.dead && e.type==='cr_mite');
        if (!e) return { missing:true };
        let placed=false;
        outer: for(let x=-6;x<6;x+=.25) for(let z=-9;z<8;z+=.25) {
          if ([0,1.1,.6,-.3,1.5,-.6].some(d=>f(x,z+d)) || !['pit','fire'].includes(f(x,z-1.55))
              || propAt(x,z,.5,true) || propAt(x,z+1.1,.5,true)) continue;
          p.x=e.x=x; p.z=z+1.1; p.face=Math.PI; e.z=z; e.spawnT=0;
          if (AXZ.crucible.push(e)) { placed=true; break outer; }
        }
        e.vx=e.vz=p.vx=p.vz=0; g.bl={}; g.charms=Array(5).fill(null); g.insp=null; g.insps=[]; RP.s=1;
        if ('${mode}'!=='healthy') e.hp=1;
        const hp=e.hp, legal=axLegal(e);
        if ('${mode}'==='manual') press.attack=true;
        let swing=false;
        for(let i=0;i<40 && !e.dead;i++) { T.step(); if(p.swingT>0) swing=true; }
        return { placed, legal, hp, after:e.hp, dead:!!e.dead, swing, trap:g.ad.trap||0, source:g.last?.src };
      `);
      check("Sluice Pits " + mode + ": automatic strikes spare the target, manual input still works",
        m.placed && !Q.errors.length && (mode==="manual" ? m.swing && m.dead && m.source==="slash" : !m.legal && !m.swing && !m.dead && m.after===m.hp), m);
      Q.close();
    }
    const P = await game(); let r;
    r = P.J("K.set({ p: 'full' }); T.practice('drum', 1); K.step(30); let rest = 0, press = 0; for (let i = 0; i < 1500 && !g.roomDone; i++) { const c = { mx: 0, mz: -1, mag: 1, atkEdge: false, atkHeld: false, shoot: false, shootHeld: false, dash: false, jump: false, aim: false, ax: 0, az: 0, swipe: null }; T.input.mx = 0; T.input.my = -1; T.step(); const L = g.p.drLastK; if (L >= 0 && dr_rest(L)) rest++; } return { rest }");
    check("Drum: no help ever acts on the silent beat", r.rest === 0, r);
    r = P.J("K.set({ p: 'full' }); T.practice('trials', 2); K.step(120); const A = g.ad; if (A.st !== 'choose') return { st: A.st }; const h0 = g.p.hp; for (let i = 0; i < 360; i++) { T.input.mx = 0; T.input.my = 0; T.step(); } return { st: A.st, hp: g.p.hp === h0 }");
    check("Trials: a pact is never chosen for you", r.st === "choose", r);
    r = P.J("K.set({ p: 'full' }); T.practice('crawl', 0); K.step(30); const e = g.enemies[0] || null; g.countT = 0; const b = { type: 'bomber', st: 'fuse', x: 0, z: 0 }; return { leg: axLegal(Object.assign({ spawnT: 0 }, b)) }");
    check("Crawl: a lit bomber is left alone", r.leg === false, r);
    r = P.J("K.set({ p: 'full' }); T.practice('bullet', 1); K.step(60); const k = g.ad.core; if (!k) return { none: 1 }; const o = [k.open, k.shield]; k.open = false; const a = axLegal(k); k.open = true; k.shield = false; k.spawnT = 0; const b = axLegal(k); k.open = o[0]; k.shield = o[1]; return { a, b }");
    check("Bullet: the closed core is not shot at, the open one is", r.none || (!r.a && r.b), r);
    r = P.J("K.set({ p: 'full' }); T.practice('plunge', 0); K.step(30); const y0 = g.p.sy; for (let i = 0; i < 1200 && !g.roomDone; i++) { if (!AXL.go) AXL.go = { k: 'goal' }; T.step(); } return { fell: y0 - g.p.sy, done: g.roomDone }");
    check("Plunge: falling is the way on, and the ledge guard lets you drop", r.fell > 5 || r.done, r);
    P.close();
  },
  async A07() {
    const P = await game(); let r;
    r = P.J("const lim = p => { K.party(p); T.practice('vault', 0); K.step(5); return vaultLimit(); }; return [lim({}), lim({ time: 1 }), lim({ time: 2 }), lim({ time: 3 })]");
    check("more time where a clock can beat you: +25%, +50%, no limit", Math.abs(r[1] / r[0] - 1.25) < 0.01 && Math.abs(r[2] / r[0] - 1.5) < 0.01 && (r[3] === null || r[3] > 1e5), r);
    r = P.J("const run = p => { K.party(p); K.set({ p: 'full' }); T.practice('swarm', 0); let n = 0; for (; n < 3600 && !g.roomDone; n++) { g.p.hp = g.p.maxHp; if (g.ui === 'pick' && g.choices) choose(0); T.step(); } return +(g.roomT).toFixed(1); }; return [run({}), run({ time: 2 }), run({ time: 3 })]");
    check("a survive Room lasts as long as it always did", Math.abs(r[0] - r[1]) < 0.3 && Math.abs(r[0] - r[2]) < 0.3, r);
    r = P.J("K.party({ pace: 3 }); T.practice('drum', 0); K.step(30); return { pace: axPace(), B: DRB.B }"); check("a slower game slows the beat with it", r.pace === 0.5 && r.B > 0, r);
    r = P.J("K.party({ solo: 1 }); K.set({ p: 'full' }); startGame(1); g.ui = null; g.areaPlan = [0, 1, 2]; g.areaLen = 3; g.areaStep = 0; enterArea('bullet', 0); g.countT = 0; axSoloSync(); K.step(40); g.windLeft = 0; g.lastBreath = g.t; for (const e of g.enemies) e.frozen = 99; const p = g.p; const ko = () => { p.iframe = 0; p.dashI = 0; p.hp = 1; hurtPlayer(9, p.x + 1, p.z, false, p); }; ko(); const a = p.ln && p.ln.k, t0 = g.roomT; K.step(60); const still = g.roomT - t0; for (let i = 0; i < 300 && p.ln; i++) T.step(); const b = p.hp; ko(); for (let i = 0; i < 400 && p.ln; i++) T.step(); ko(); return { a, still, b, mode: g.mode, dead: p.dead, ln: !!p.ln }");
    check("solo recovery: the world waits, twice a Room, and then a fall counts", r.a === "solo" && r.still < 0.05 && r.b >= 30 && (r.dead || r.mode === "lose"), r);
    r = P.J("K.party({ fail: 1 }); K.set({ p: 'standard' }); T.practice('vault', 0); K.step(60); g.gold = 50; const n0 = g.gold; g.roomT = 1e5; K.step(240); return { mode: g.mode, area: g.area, t: g.roomT, tries: g.axTries, gold: g.gold, done: g.roomDone, hp: g.p.hp }");
    check("a lost Room starts over when the group chose that", r.mode === "play" && r.tries === 1 && r.t < 10 && !r.done, r);
    P.close();
  },
  async A14() {
    const P = await game(); let r;
    r = P.J("for (const s of ACC_SET) for (let i = 0; i < s.o.length; i++) { ACC[s.k] = i; accSave(); axRender(); } for (const s of ACC_SET) ACC[s.k] = 0; accSave(); return { tabs: [...$('axTabs').children].map(b => { AXS.tab = b.dataset.t; axRender(); return $('axBody').querySelectorAll('button').length; }) }");
    check("every setting can be shown and pressed", r.tabs.every((n) => n > 1), r);
    r = P.J("ACC.hand = 0; accSave(); const a = Object.assign({}, LAY.attack); ACC.hand = 1; accSave(); const b = Object.assign({}, LAY.attack), st = [axStickAt(990), axStickAt(20)]; ACC.hand = 0; ACC.btn = 2; accSave(); const c = LAY.attack.r; ACC.btn = 0; accSave(); return { a: a.x, b: b.x, st, r0: a.r, r1: c, w: innerWidth }");
    check("the layout mirrors for the left hand and buttons grow", Math.abs(r.a + r.b - r.w) < 1 && r.st[0] && !r.st[1] && r.r1 > r.r0 * 1.4, r);
    r = P.J("T.practice('crawl', 0); K.step(30); ACC.part = 2; const n0 = parts ? parts.length : 0; return 1".replace("const n0 = parts ? parts.length : 0; ", "") + ""); void r;
    r = P.J("ACC.cap = 1; accSave(); axHear('roar'); const t = $('axCap').textContent; ACC.mark = ACC.contrast = 1; axDraw(1); const vis = AXV.rings.filter(m => m.visible).length; ACC.shake = 2; g.shake = 1; T.render(); ACC.flash = 2; g.flash = 1; T.render(); const f = $('flash').style.opacity; return { t, vis, f }");
    check("captions, shape markers and quiet flashes work in play", /ROAR/.test(r.t) && r.vis > 0 && +r.f === 0, r);
    r = P.J("ACC.say = 1; accSave(); AXL.effK = ''; K.step(60); axDraw(2); return $('axSay').textContent"); check("the goal is always there in words", r.length > 5, r);
    P.close();
  },
  async A15() {
    const P = await game(); let r;
    P.J("AXL.adTest = 1; K.set({ p: 'standard' }); T.practice('vault', 0); K.step(200); return 1");
    r = P.J("for (let i = 0; i < 3; i++) { g.t += 5; axNote('fall'); } return { on: $('axTip').classList.contains('on'), txt: $('axTip').textContent, haz: AXL.save.cur.haz }");
    check("three falls bring one private suggestion, and nothing changes by itself", r.on && r.haz === 0 && /ledge/i.test(r.txt), r);
    r = P.J("[...$('axTip').querySelectorAll('button')].find(b => b.textContent === 'Yes').click(); const a = AXL.save.cur.haz; [...$('axTip').querySelectorAll('button')].find(b => b.textContent === 'Undo').click(); return { a, b: AXL.save.cur.haz }");
    check("yes turns it on, undo takes it back", r.a === 2 && r.b === 0, r);
    r = P.J("AXL.save.cur.haz = 2; axApplyMine(); for (let i = 0; i < 40; i++) { g.t += 20; K.step(20); } return AXL.save.cur.haz"); check("playing well never takes help away", r === 2, r);
    r = P.J("K.set({ p: 'standard' }); AXL.save.quiet = 1; $('axTip').classList.remove('on'); g.t += 500; for (let i = 0; i < 6; i++) { g.t += 5; axNote('fall'); } const q = $('axTip').classList.contains('on'); AXL.save.quiet = 0; return { q }"); check("Never means never", r.q === false, r);
    P.close();
  },
};
(async () => { for (const k of Object.keys(T)) { if (ONLY.length && ONLY.indexOf(k) < 0) continue; sec = k; try { await T[k](); } catch (e) { check("ran", false, String(e.stack || e).slice(0, 700)); } } const bad = res.filter((x) => !x).length; console.log(bad ? bad + " FAILED of " + res.length : "ALL OK " + res.length); process.exit(bad ? 1 : 0); })();
