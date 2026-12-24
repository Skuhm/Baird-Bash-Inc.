// Family co-op in the real game (accessibility acceptance A08 to A13): spirit lanterns, shelter, rescue, riding, hand-holding, guardians,
// gifts, retries and wipes, played through the same commands and presses a player sends. One page runs every seat (tests/lab-kit.cjs).
// Usage: NODE_PATH=<jsdom, three@0.128> node tests/assist-coop.cjs   (ONLY=A08,A12)
"use strict";
const { lab } = require("./lab-kit.cjs");
const ONLY = (process.env.ONLY || "").split(",").filter(Boolean);
const res = []; let sec = "";
const check = (n, ok, info) => { res.push(!!ok); console.log((ok ? "ok   " : "FAIL ") + sec + " " + n + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 700))); };
const KIT = `window.__A = (() => { const L = window.__L, RS = window.__RS, A = {};
  A.send = (s, op, v) => { L.cmd(s, ['A', AXO[op], v === undefined ? 1 : v]); L.step(8); };
  A.rules = o => { A.send(0, 'party', AssistRules.packParty(AssistRules.party(o))); };
  A.sim = (s, o) => { A.send(s, 'sim', AssistRules.packSim(AssistRules.clean(Object.assign({}, AssistRules.preset('standard'), o)))); };
  A.ed = fn => L.reach(L.at(0, fn));
  A.h = s => L.hero(s);
  A.room = (z, i) => { L.clearUi(); A.ed(() => { g.ui = null; g.areaPlan = [i || 0, 1, 2]; g.areaLen = 3; g.areaStep = 0; if (z === 'crawl') startCrawl(4); else enterArea(z, 0); }); L.step(100); A.ed(() => { g.countT = 0; g.queue = []; for (const e of g.enemies) { e.hp = e.maxHp = 9e4; e.spawnT = 0; e.x = W - 1.2; e.z = -D + 1.5; e.frozen = 99; e.stag = 99; } g.teles = []; for (const q of g.ps) { q.maxHp = q.hp = 100; q.iframe = 0; } }); L.step(10); };
  A.at = (s, x, z) => { const q = A.h(s); q.x = x; q.z = z; q.vx = q.vz = 0; };
  A.hit = (s, d) => { const q = A.h(s); q.iframe = 0; q.dashI = 0; withP(q, () => hurtPlayer(d, q.x + 1, q.z, false, q)); };
  A.ko = s => { const q = A.h(s); q.hp = 1; A.hit(s, 9); };   // the last hit of a fight
  A.st = s => { const q = A.h(s); return { hp: Math.round(q.hp), down: !!q.down, dead: !!q.dead, ln: q.ln ? q.ln.k : '', why: q.ln ? q.ln.why : '', x: +q.x.toFixed(2), z: +q.z.toFixed(2), ride: !!q.rideOn, rider: !!q.rider, hand: !!q.hand }; };
  return A; })(); 'ok'`;
async function game(n, o) { const P = await lab("coop", n, o || {}); P.ev(KIT); P.J = (c) => JSON.parse(P.ev("JSON.stringify((() => { const L = __L, A = __A, RS = window.__RS; " + c + " })())") || "null"); return P; }
const T = {
  async A04() {
    const P = await game(2); let r;
    P.J("A.rules({ rec: AssistRules.REC_IDS.indexOf('family') }); A.sim(0, { inp: 2 }); AXL.save.cur = AssistRules.clean(Object.assign(AssistRules.preset('full'), { inp: 2 })); axApplyMine(); A.room('bullet'); A.ed(() => { A.at(0, 0, 0); A.at(1, 1, 0); }); A.send(0, 'bud', 1); A.send(0, 'ride', 1); A.send(1, 'answer', 1); L.step(10); return 1");
    r = P.J("return A.st(0)"); check("the passenger is on their buddy's back", r.ride, r);
    r = P.J("A.ed(() => { const e = g.enemies[0]; e.hp = e.maxHp = 500; e.x = A.h(1).x + 1.6; e.z = A.h(1).z; }); const e = g.enemies[0], h = e.hp; press.attack = true; axDraw(g.t); L.step(30); press.attack = true; L.step(30); return { d: h - e.hp }"); check("one button attacks, with the aim done for them", r.d > 0, r);
    r = P.J("A.send(0, 'shield', 1); return { sh: [0, 1].map(s => A.h(s).axSh ? A.h(s).axSh.hp : 0) }"); check("and shields the pair", r.sh[0] + r.sh[1] > 0, r);
    r = P.J("A.send(0, 'ride', 0); L.step(20); return Object.assign(A.st(0), { wall: axWall(A.h(0).x, A.h(0).z, false) })"); check("and gets off on open floor", !r.ride && !r.wall, r);
    P.P.close();
  },
  async A15() {
    const P = await game(2);
    const r = P.J(`
      A.rules({rec:AssistRules.REC_IDS.indexOf('family')}); A.room('bullet');
      AXL.save.cur=AssistRules.preset('standard'); axApplyMine(); AXL.ad=AssistRules.adaptNew();
      const me=g.me||g.p, bud=axMyBud(me);
      const separate=(far,n)=>{
        A.ed(()=>{A.at(0,far?-5:0,0); A.at(1,far?5:1,0)});
        for(let i=0;i<n;i++) axControls({...NOCTL},1/60);
        return [AXL.ad.ev.lost?.length||0,$('axTip').textContent,AXL.save.cur.catch,axDist(me,bud)];
      };
      const short=separate(true,90), first=separate(true,510);
      separate(false,60);
      const next=separate(true,210);
      const btn=t=>[...$('axTip').querySelectorAll('button')].find(b=>b.textContent===t)?.click();
      btn("Yes"); const on=AXL.save.cur.catch; btn("Undo");
      return {short,first,next,on,back:AXL.save.cur.catch};
    `);
    check("brief separation is ignored and staying apart counts only once", !r.short[0] && r.first[0] === 1 && !r.first[2],r);
    check("a second separation offers private catch-up without moving the player", /catching up/.test(r.next[1]) && !r.next[2] && r.next[3] > 9,r);
    check("the player can accept and undo the offer", r.on === 1 && !r.back && !P.P.errors.length,r);
    P.P.close();
  },
  async A16() {
    let P = await lab("duel", 2, { set: { ap: [1, 1] } }); P.ev(KIT); P.J = (c) => JSON.parse(P.ev("JSON.stringify((() => { const L = __L, A = __A, RS = window.__RS; " + c + " })())") || "null"); let r;
    r = P.J("L.clearUi(); AXL.save.cur = AssistRules.preset('full'); axApplyMine(); const E = axEff(); return { mode: axMode(), rev: E.rev, prot: E.prot, atk: E.atk, pol: axPolicy() }"); check("a match keeps the host's policy over a full profile: no rescue, no softer hits", r.mode === "pvp" && !r.rev && !r.prot, r);
    r = P.J("for (const op of ['shel', 'ride', 'pull', 'tele', 'guard', 'spirit', 'away', 'gift', 'help']) L.cmd(0, ['A', AXO[op], 1]); L.cmd(0, ['A', AXO.party, AssistRules.packParty(AssistRules.party({ rec: 3 }))]); L.step(40); const q = L.hero(0); return { ln: !!q.ln, ride: !!q.rideOn, R: g.axR || null, grd: !!q.grd }"); check("no shelter, riding, pulls, gifts or group rules inside a match", !r.ln && !r.ride && !r.R && !r.grd, r);
    r = P.J("L.cmd(1, ['A', AXO.sim, AssistRules.packSim(AssistRules.clean(AssistRules.preset('full')))]); L.step(30); L.settle(); const s = L.read(L.worldOf(1), () => { const q = L.hero(1); return q.ax || null; }); return { s }"); check("a client that asks for more than the policy allows gets only what it allows", !r.s || (!r.s.dr && !r.s.rv && r.s.gr === 1 && r.s.kn === 1), r);
    r = P.J("const w = L.worldOf(0); L.at(w, () => { const q = L.hero(0); g.windLeft = 0; q.mwWind = 0; q.iframe = 0; q.hp = 1; g.lastBreath = g.t; if (g.scene === 'hub') { g.ui = null; enterArea('bullet', 0); g.countT = 0; } }); L.step(120); L.at(w, () => { const q = L.hero(0); if (q) { q.iframe = 0; q.dashI = 0; q.hp = 1; g.lastBreath = g.t; withP(q, () => hurtPlayer(9, q.x + 1, q.z, false, q)); } }); L.step(120); const q = L.hero(0); return { out: !q || q.dead || q.mwOut, ln: !!(q && q.ln) }"); check("a knockout in a match still counts: no lantern", r.out && !r.ln, r);
    P.P.close();
  },
  async A08() {
    const P = await game(2); let r;
    P.J("A.rules({ rec: AssistRules.REC_IDS.indexOf('family') }); A.room('bullet'); return 1");
    r = P.J("A.ed(() => { A.at(0, 0, 0); A.at(1, 2.5, 0); A.h(1).hp = 63; }); A.send(1, 'shel', 1); L.step(20); return A.st(1)");
    check("shelter turns the hero into a lantern and keeps their health", r.ln === "shel" && r.hp === 63, r);
    r = P.J("A.ed(() => { A.at(0, A.h(1).x - 0.6, A.h(1).z); }); L.step(10); L.ctl[0] = null; A.ed(() => { A.h(0).swingT = 0.2; }); L.step(60); return A.st(1)");
    check("a friendly touch or swing never opens a shelter", r.ln === "shel", r);
    r = P.J("A.ed(() => A.hit(1, 1)); L.step(5); return A.st(1)");
    check("nothing hurts a sheltered hero", r.hp === 63 && r.ln === "shel", r);
    r = P.J("A.send(1, 'shel', 0); L.step(70); return A.st(1)");
    check("their own request brings them back with the same health", r.ln === "" && !r.down && r.hp === 63, r);
    r = P.J("A.send(1, 'shel', 1); L.step(4); return A.st(1)");
    check("a new shelter waits for its cooldown", r.ln === "", r);
    r = P.J("A.ed(() => { A.at(0, 0, 0); A.at(1, 6, 0); A.ko(1); }); L.step(20); return A.st(1)");
    check("a knockout makes a lantern a teammate can rescue", r.ln === "ko" && r.down, r);
    r = P.J("const g0 = [walletOf(A.h(0)), walletOf(A.h(1)), g.stars, g.score, META.shards]; A.ed(() => A.at(0, A.h(1).x + 0.4, A.h(1).z)); L.step(80); return Object.assign(A.st(1), { same: JSON.stringify(g0) === JSON.stringify([walletOf(A.h(0)), walletOf(A.h(1)), g.stars, g.score, META.shards]), wall: axWall(A.h(1).x, A.h(1).z, false) })");
    check("the touch brings them back on open floor, with nothing paid out twice", r.ln === "" && r.hp > 0 && r.same && !r.wall, r);
    P.P.close();
  },
  async A09() {
    const P = await game(3); let r;
    P.J("A.rules({ rec: AssistRules.REC_IDS.indexOf('family'), lives: 1 }); A.sim(2, { rev: 1 }); A.room('bullet'); return 1");
    r = P.J("const R = axRules(); A.ed(() => { A.at(0, 0, 0); A.at(1, 0, 1); A.at(2, 7, 0); A.ko(2); }); L.step(10); const l0 = g.axLives; A.ed(() => { const q = A.h(2); q.ln.t = R.auto; const x = q.x, z = q.z; A.at(0, x + 0.3, z); A.at(1, x - 0.3, z); }); L.step(40); const u = A.h(2).lnN; return Object.assign(A.st(2), { l0, l1: g.axLives, u, auto: R.auto, rv: A.h(2).ax && A.h(2).ax.rv })");
    check("two rescuers and a due automatic recovery: one recovery, one shared life", r.ln === "" && r.l0 - r.l1 === 1 && r.u.resc + r.u.auto === 1 && r.rv && r.auto > 0, r);
    r = P.J("A.ed(() => { g.axLives = 0; A.at(0, 0, 0); A.at(1, 0, 1); A.ko(2); }); L.step(60); A.ed(() => { A.at(0, A.h(2).x, A.h(2).z); }); L.step(60); return Object.assign(A.st(2), { l: g.axLives })");
    check("with no shared life left, nobody gets up and nothing goes below zero", r.ln === "ko" && r.l === 0, r);
    P.P.close();
  },
  async A10() {
    const P = await game(2); let r;
    P.J("A.rules({ rec: AssistRules.REC_IDS.indexOf('family') }); A.room('bullet'); return 1");
    r = P.J("L.cmd(0, ['A', AXO.shel, 1]); L.cmd(1, ['A', AXO.shel, 1]); L.step(20); return [A.st(0), A.st(1)]");
    check("both ask for shelter at once: one stays up", r.filter((x) => x.ln === "shel").length === 1 && r.filter((x) => !x.ln && !x.down).length === 1, r);
    r = P.J("const s = A.st(0).ln ? 0 : 1; A.send(s, 'shel', 0); L.step(80); A.ed(() => { A.at(0, 0, 0); A.at(1, 1.5, 0); }); const n0 = g.roomN, w0 = g.axWiped | 0; A.ed(() => { A.ko(1); }); L.step(10); A.ed(() => { A.ko(0); }); L.step(200); return { w: (g.axWiped | 0) - w0, st: [A.st(0), A.st(1)], mode: g.mode, tries: g.axTries, scene: g.scene, area: g.area }");
    check("the last survivor falls during a rescue: one wipe, and the Room starts again", r.w === 1 && r.mode === "play" && r.area === "bullet" && r.st.every((x) => !x.ln && !x.down && !x.dead && x.hp >= 60), r);
    P.J("A.rules({ rec: AssistRules.REC_IDS.indexOf('assisted') }); A.ed(() => { g.axWiped = 0; }); return 1");
    r = P.J("for (let k = 0; k < 9 && g.mode === 'play'; k++) { A.ed(() => { g.countT = 0; for (const q of g.ps) { if (!q.dead) { q.iframe = 0; q.dashI = 0; } } A.ko(0); A.ko(1); }); L.step(220); } return { mode: g.mode, w: g.axWiped, max: axRules().wipe }");
    check("tries run out and the run then ends once", r.mode === "lose" && r.w === r.max, r);
    P.P.close();
  },
  async A10b() {
    const P = await game(2); const r = P.J("A.room('bullet'); A.ed(() => { A.at(0, 0, 0); A.at(1, 2, 0); A.ko(1); }); L.step(60); const a = A.st(1); A.ed(() => A.at(0, A.h(1).x, A.h(1).z)); L.step(90); const b = A.st(1); A.ed(() => A.ko(0)); L.step(120); return { a, b, mode: g.mode, R: g.axR }");
    check("classic rules are untouched: a fallen friend stays down until the Room ends, and a wipe ends the run", !r.a.ln && r.a.down && r.b.down && r.mode === "lose" && !r.R, r);
    P.P.close();
  },
  async A11() {
    const P = await game(3); let r;
    P.J("A.rules({ rec: AssistRules.REC_IDS.indexOf('family') }); A.room('vault'); return 1");
    r = P.J("A.ed(() => { A.at(0, 0, D - 3); A.at(1, 1, D - 3); A.at(2, 5, D - 4); }); A.send(1, 'bud', 0); A.send(1, 'ride', 1); const ask = A.h(0).axAsk && A.h(0).axAsk.k; A.send(0, 'answer', 1); L.step(10); return { ask, p: A.st(1), c: A.st(0) }");
    check("riding asks first, then the pair is one", r.ask === "ride" && r.p.ride && r.c.rider, r);
    r = P.J("A.ed(() => A.ko(0)); L.step(20); return [A.st(0), A.st(1)]");
    check("a fallen carrier never traps the passenger", r[0].ln === "ko" && !r[1].ride && !r[1].down, r);
    r = P.J("A.ed(() => { A.at(1, A.h(0).x, A.h(0).z); }); L.step(90); A.ed(() => { const R = g.ad.relic; R.st = 1; R.k = 2; }); L.step(5); A.ed(() => { A.ko(2); }); L.step(15); const R = g.ad.relic; return { up: A.st(0), l: A.st(2), st: R.st, k: R.k, wall: axWall(R.x, R.z, false), x: R.x, z: R.z }");
    check("a carrier's lantern leaves the relic on open floor", r.st === 0 && r.k === -1 && !r.wall && r.l.ln === "ko" && !r.up.down, r);
    r = P.J("A.ed(() => { A.at(2, 3, D - 3); }); const n = g.ps.length; A.ed(() => { A.at(0, -9, 0); A.at(2, 9, 0); A.at(1, 0, D - 3); const R = g.ad.relic; R.st = 1; R.k = 1; }); L.step(3); const held = g.ad.relic.st === 1 && g.ps[g.ad.relic.k] === A.h(1); RS.dropQ.push(1); L.step(70); const R = g.ad.relic; return { held, st: R.st, n, m: g.ps.length, wall: axWall(R.x, R.z, false) }");
    check("a player who leaves with the relic leaves it in reach", r.held && r.m === r.n - 1 && r.st === 0 && !r.wall, r);
    r = P.J("const L2 = RS.T.back(1); L.step(60); const q = RS.pls[1], b = { n: g.ps.length, seats: new Set(g.ps.map(voteId)).size, up: axUp(q), bl: !!q.B }; A.send(1, 'bud', 0); A.send(1, 'ride', 1); A.send(0, 'answer', 1); L.step(20); return Object.assign(b, { ride: !!q.rideOn || axDist(q, A.h(0)) > 4 })");
    check("they come back to their own seat, once, with their build, and can ride again", r.n === 3 && r.seats === 3 && r.up && r.bl && r.ride, r);
    r = P.J("A.ed(() => { for (const q of g.ps) if (q.rideOn) axRideEnd(q, true); }); A.send(1, 'shel', 1); L.step(10); const l = A.st(1).ln; A.ed(() => { areaRoomEnd(true); }); L.step(200); return { l, st: [0, 1, 2].map(A.st), done: g.roomDone, scene: g.scene }");
    check("a lantern never blocks the end of a Room: everyone is up for their own picks", r.l === "shel" && r.st.every((x) => !x.ln && !x.down && !x.dead), r);
    P.P.close();
  },
  async A12() {
    // Seat 1 leaves while the gift is held. A retry must restore both sides of the trade.
    for (const [gift,seats,giver] of [[0,2,0],[90,2,0],[0,3,1],[90,3,0]]) {
      const Q=await game(seats);
      const v=Q.J(`
        const a=${giver}, b=1-a;
        L.clearUi(); A.rules({rec:3,fail:1});
        A.ed(()=>{for(const q of g.ps) withP(q,()=>{g.gold=30;g.charms.fill(null);if(q===A.h(a))g.charms[0]='brawn';})});
        const inventory=()=>[a,b].map(i=>[walletOf(A.h(i)),withP(A.h(i),()=>g.charms.filter(Boolean).join())]);
        A.room('bullet'); A.ed(()=>{A.at(0,0,0); A.at(1,1,0)}); const start=inventory();
        A.send(a,'bud',b); A.send(a,'gift',${gift}); A.send(b,'answer',1); A.send(b,'answer',1);
        const mid=inventory();
        RS.dropQ.push(1); L.step(45); const away=g.ps.length;
        A.ed(()=>{g.countT=0;areaRoomEnd(false,'TIME UP')}); L.step(160);
        RS.T.back(1); L.step(45);
        return {start,mid,away,tries:g.axTries,after:inventory(),n:g.ps.length};
      `);
      const expected=gift===90 ? [[20,"brawn"],[40,""]] : [[30,""],[30,"brawn"]];
      check(seats + " seats, gift " + gift + " from " + giver + ": single transfer and exact restoration across disconnect",
        v.away===seats-1 && v.n===seats && v.tries===1 && JSON.stringify(v.mid)===JSON.stringify(expected) &&
        JSON.stringify(v.start)===JSON.stringify(v.after) && !Q.P.errors.length,v);
      Q.P.close();
    }
    for (const fail of [1,2]) {
      const Q=await game(3);
      const v=Q.J(`
        L.clearUi(); A.rules({rec:3,fail:${fail}});
        A.ed(()=>{for(const q of g.ps)withP(q,()=>{g.gold=30}); g.ui=null;g.areaPlan=[0,1,2];g.areaLen=3;g.areaStep=0;enterArea('bullet',0)});
        L.step(10); for (const s of [0,1]) L.cmd(s,['U',RS.svo.indexOf('wgTake'),'flawless']);
        L.cmd(2,['U',RS.svo.indexOf('wgDecline'),-1]); L.step(50);
        const wallets=()=>[0,1,2].map(s=>walletOf(A.h(s))), before=wallets();
        RS.dropQ.push(1); L.step(45); A.ed(()=>{g.countT=0;areaRoomEnd(false,'TIME UP')}); L.step(160);
        RS.T.back(1); L.step(45); const pending=g.ps.some(q=>q.wg?.on);
        if (${fail}===2) { A.ed(()=>{g.ui=null;g.areaStep=1;enterArea('vault',0)}); L.step(10); }
        return {before, pending, tries:g.axTries, log:g.wgLog, after:wallets()};
      `);
      check((fail===1?"Retry":"Go on") + " settles the absent staker too", v.before.join()==="20,20,30" && !v.pending &&
        v.tries===(fail===1?1:0) && v.log.length===2 && v.log.every(x=>!x.pay && x.res[0]==="flawless:lost") &&
        v.after.join()===v.before.join() && !Q.P.errors.length,v);
      Q.P.close();
    }
    const P = await game(2); let r;
    P.J("A.rules({ rec: AssistRules.REC_IDS.indexOf('family') }); A.room('bullet'); return 1");
    r = P.J("A.ed(() => { A.at(0, 0, 0); A.at(1, 3, 0); A.ko(1); }); L.step(6); A.ed(() => { A.h(0).x = -14; A.h(0).z = -10; }); const out = []; for (let i = 0; i < 12; i++) { A.ed(() => { A.at(1, A.h(0).x + 3, A.h(0).z); }); A.send(1, 'spirit', 4); out.push(A.h(1).lnN.sp[4]); } const en = A.h(0).axEn - g.t; return { out, en, cap: axRules().spir }");
    check("cheering again and again stays inside its cooldown and lasts only its few seconds", r.out[11] <= 1 && r.en <= 5.01, r);
    r = P.J("for (let i = 0; i < 6; i++) { A.ed(() => { A.h(1).ln.sp = [0,0,0,0,0,0]; }); A.send(1, 'spirit', 4); } return { n: A.h(1).lnN.sp[4], cap: axRules().spir }");
    check("each spirit action has its limit in a Room", r.n === Math.min(7, r.cap), r);
    r = P.J("A.ed(() => { dropGold(A.h(1).x + 1.5, A.h(1).z, 7); }); const a = walletOf(A.h(1)), b = walletOf(A.h(0)); A.ed(() => { A.h(1).ln.sp = [0,0,0,0,0,0]; }); A.send(1, 'spirit', 3); L.step(100); const c = walletOf(A.h(1)), d = walletOf(A.h(0)); L.step(100); return { a, b, c, d, c2: walletOf(A.h(1)), left: g.coins.filter(q => !q.dead).length }");
    check("fetched gold is paid once", r.c >= r.a && r.c2 === r.c && (r.c - r.a === 7 || r.d - r.b === 7), r);
    r = P.J("A.ed(() => { for (const q of g.ps) walletAdd(q, 40 - walletOf(q)); }); A.room('bullet'); const w = g.ps.map(walletOf); A.ed(() => { dropGold(A.h(0).x, A.h(0).z, 9); }); L.step(60); const mid = g.ps.map(walletOf); A.ed(() => { A.ko(0); A.ko(1); }); L.step(220); return { w, mid, after: g.ps.map(walletOf), tries: g.axTries, coins: g.coins.filter(q => !q.dead).length }");
    check("a retried Room gives back the gold it started with, so pickups can't be repeated for profit", JSON.stringify(r.w) === JSON.stringify(r.after) && r.mid[0] > r.w[0], r);
    r = P.J("A.ed(() => { A.at(0, 0, 0); A.at(1, 1, 0); g.charms[0] = 'brawn'; for (const q of g.ps) q.axc = {}; }); const n0 = withP(A.h(1), () => g.charms.filter(Boolean).length); A.send(0, 'gift', 0); A.send(1, 'answer', 1); A.send(1, 'answer', 1); A.send(0, 'gift', 0); A.send(1, 'answer', 1); return { mine: withP(A.h(0), () => g.charms[0]), n0, n1: withP(A.h(1), () => g.charms.filter(Boolean).length) }");
    check("a gifted charm moves once and never copies", !r.mine && r.n1 - r.n0 === 1, r);
    P.P.close();
  },
  async A13() {
    const P = await game(2); let r;
    P.J("A.rules({ rec: AssistRules.REC_IDS.indexOf('family') }); A.room('bullet'); return 1");
    r = P.J("A.ed(() => { A.at(0, 0, 0); A.at(1, 1, 0); }); A.send(0, 'guard', 1); A.send(1, 'guard', 1); A.ed(() => { A.hit(1, 2); }); L.step(10); return { a: A.st(0), b: A.st(1), grd: [!!A.h(0).grd, !!A.h(1).grd] }");
    check("two guardians of each other: one hit is shared once, never passed round", r.a.hp + r.b.hp >= 160 && r.a.hp + r.b.hp <= 200 && r.a.hp > 0 && r.b.hp > 0 && r.a.hp < 100, r);
    r = P.J("A.ed(() => { A.h(0).grd = A.h(1).grd = null; A.at(0, 0, 0); A.at(1, 1, 0); for (const q of g.ps) q.axc = {}; }); A.sim(1, { pull: 0 }); A.ed(() => A.at(1, 3, 0)); const x = A.h(1).x; A.send(0, 'pull', 1); L.step(30); return { x, x1: A.h(1).x, ask: !!A.h(1).axAsk, pl: A.h(1).ax && A.h(1).ax.pl }");
    check("a player who said no pulls is never moved", Math.abs(r.x - r.x1) < 0.05 && !r.ask, r);
    r = P.J("A.sim(1, { pull: 2 }); A.ed(() => { A.h(0).axc = {}; A.at(0, 0, 0); A.at(1, 6, 0); }); A.send(0, 'pull', 1); L.step(40); return { x1: A.h(1).x, wall: axWall(A.h(1).x, A.h(1).z, false), c: A.h(0).axc.pull }");
    check("a player who allows pulls is brought to a safe spot, once per cooldown", r.x1 < 3 && !r.wall && r.c > 0, r);
    r = P.J("A.ed(() => { A.at(0, 0, 0); A.at(1, 1, 0); }); A.send(0, 'hand', 1); A.send(1, 'answer', 1); const h = A.st(0).hand || A.st(1).hand; L.ctl[0] = null; L.ctl[1] = null; A.ed(() => { A.at(A.h(0).hand ? 1 : 0, 6, 3); }); const d0 = axDist(A.h(0), A.h(1)), dc = [A.h(0).dashCharges, A.h(1).dashCharges]; L.step(90); return { h, d0, d1: axDist(A.h(0), A.h(1)), dc, dc1: [A.h(0).dashCharges, A.h(1).dashCharges] }");
    check("holding hands walks one after the other, with no dash or attack of its own", r.h && r.d1 < r.d0 && r.dc.join() === r.dc1.join(), r);
    r = P.J("A.send(0, 'hand', 0); A.ed(() => { for (const q of g.ps) { q.axc = {}; q.hand = null; } A.at(0, 0, 0); A.at(1, 14, 0); }); A.send(1, 'tele', 1); L.step(30); return { d: axDist(A.h(0), A.h(1)), wall: axWall(A.h(1).x, A.h(1).z, false) }");
    check("catch-up lands beside the buddy on open floor", r.d < 3 && !r.wall, r);
    r = P.J("A.ed(() => { for (const q of g.ps) q.axc = {}; g.roomDone = true; A.at(0, 0, -5); A.at(1, 14, 0); }); const x = A.h(1).x; A.send(1, 'tele', 1); L.step(20); return { x, x1: A.h(1).x, doors: g.trans > 0 }");
    check("catch-up never opens or passes a door", !r.doors, r);
    r = P.J("A.ed(() => { g.roomDone = false; const e = g.enemies[0]; e.frozen = 0; e.hp = e.maxHp = 1000; A.at(0, e.x - 0.9, e.z); A.at(1, e.x, e.z + 0.9); }); const e = g.enemies[0]; A.ed(() => { withP(A.h(0), () => damageEnemy(e, 10, { })); }); const a = e.hp; A.ed(() => { withP(A.h(1), () => damageEnemy(e, 10, { })); }); const b = e.hp; A.ed(() => { withP(A.h(0), () => damageEnemy(e, 10, { })); }); return { a, b, c: e.hp }");
    check("a team hit adds its bonus once and does not feed itself", r.a - r.b <= 13 && r.b - r.c <= 13 && r.a - r.b > 0, r);
    P.P.close();
  },
};
(async () => { for (const k of Object.keys(T)) { if (ONLY.length && ONLY.indexOf(k) < 0) continue; sec = k; try { await T[k](); } catch (e) { check("ran", false, String(e.stack || e).slice(0, 600)); } } const bad = res.filter((x) => !x).length; console.log(bad ? bad + " FAILED of " + res.length : "ALL OK " + res.length); process.exit(bad ? 1 : 0); })();
