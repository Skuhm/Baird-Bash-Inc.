// Services and a group vote in a shared run with independent game clients (BBI-Claude-Tasks-10-18.md Task 17). Every client is the
// whole game page (index.html in jsdom) on its own, joined to one room by code over the test network in tests/net-lab.cjs, bots off,
// the host playing on the branching map. A scripted step (the same frame on every client) puts the run at a stop and stands heroes.
// It checks what the one-page test (tests/coop-services.cjs) cannot: that each client draws its own hero's screen, that taps on two
// phones become commands both clients play the same way (no drift), through a link break, and that a vote lands once on both.
//   1. Break Room, 2 clients: each client shows its own player's screen; each taps a different activity; both clients agree on both
//      heroes' records, health and max health; nobody drifts or drops.
//   2. R&D, 2 clients, a 2-second link break right after the friend confirms: the operation lands once, on both clients, on the friend.
//   3. Corporate Restructuring, 2 clients: the host proposes from the Lounge screen; both stand on YES; the same route change on both.
//   4. A Task 16 encounter, 2 clients: the same mimic on both, the friend's touch pays the friend on both, each File records it once.
// Usage: NODE_PATH=<node_modules with jsdom, three@0.128> node tests/coop-services-online.cjs   (ONLY=break,rnd,vote,enc)
"use strict";
const path = require("path");
const file = process.env.BUILD || "/home/user/baird-bash-inc./index.html";
const { setLink, sleep, until, lobbyBtn, rs, J, host, join } = require("/home/user/baird-bash-inc./tests/mw-lab.cjs");
const ONLY = (process.env.ONLY || "").split(",").filter(Boolean);
const want = (k) => !ONLY.length || ONLY.indexOf(k) >= 0;
const checks = [];
let section = "";
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "ok   " : "FAIL ") + "[" + section + "] " + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 900))); };

async function room(n) {
  const A = await host(file, "P1");
  for (let i = 0; i < 6 && !/Match: Co-op/.test(A.ev("document.getElementById('lobbyBody').textContent")); i++) A.ev("document.getElementById('mwPickBtn').click()");
  const code = A.ev("window.__NET.S.code"), pages = [A];
  for (let i = 1; i < n; i++) {
    pages.push(await join(file, "P" + (i + 1), code));
    await until(() => A.ev("window.__NET.S.gs.filter(Boolean).length") === i, 30000, "host sees P" + (i + 1));
  }
  A.ev("window.__RB.seed = 1022; window.__RB.map = 1;");
  lobbyBtn(A, /^Start Level 1/);
  await until(() => pages.every((P) => rs(P, "RS.on && !RS.mw && RS.n === " + n)), 30000, "run on");
  for(const P of pages)P.ev("window.__RS.dbg=1e9; window.__RS.hashEvery="+(process.env.HE||120)+";window.__sn=1");
  return pages;
}
function cmp(pages){for(const P of pages){const a=P.w.__vw||[];const m={};for(const e of a){const k=e.gone.concat(["->"],e.now).map(s=>s.replace(/=.*/,"")).join(" ").slice(0,300);(m[k]=m[k]||{n:0,f:e.f,ex:e}).n++;}console.log("VIEWWRITES",P.label,a.length);for(const k in m)console.log("  ",m[k].n,"first f",m[k].f,JSON.stringify(m[k].ex).slice(0,500));console.log("LAZY",P.label,JSON.stringify((P.w.__lz||[]).slice(0,6)));}const D=pages.map(P=>P.w.__RS.dumps);const last=Math.min(...pages.map(settled));let n=0;for(const k of [...D[0].keys()].sort((a,b)=>a-b)){if(!D[1].has(k)||k>last)continue;const a=[...D[0].get(k)],b=[...D[1].get(k)],sa=new Set(a),sb=new Set(b),x=a.filter(l=>!sb.has(l)),y=b.filter(l=>!sa.has(l));if(x.length||y.length){if(n++<3)console.log("DIFF",k,"P1",x.length,JSON.stringify(x.slice(0,14).map(s=>s.slice(0,140))),"P2",y.length,JSON.stringify(y.slice(0,14).map(s=>s.slice(0,140))));}}console.log("DIFFSTEPS",n,"bad",JSON.stringify(pages.map(P=>J(P,"[...RS.badH]"))));}
const settled = (P) => rs(P, "Math.min(RS.f, RS.T.conf())");
async function script(pages, body, tag) {
  const now = Math.max(...pages.map((P) => rs(P, "RS.f")));
  const F = Math.ceil((now + 60) / 4) * 4;
  for (const P of pages) P.ev(`(() => { const A = window.__RB.atF = window.__RB.atF || {}, prev = A[${F}]; A[${F}] = () => { if (prev) prev(); { ${body} } }; })()`);
  await until(() => pages.every((P) => settled(P) > F + 4), 60000, (tag || "script") + " settle");
  return F;
}
async function picks(pages) {
  for (let k = 0; k < 60; k++) {
    let any = false;
    for (const P of pages) {
      if (rs(P, "RS.cq.length")) { any = true; continue; }
      const c = J(P, "(() => { const lp = RS.lp; if (!lp || lp.dead) return null; if (lp === g.p) return g.ui === 'pick' && g.choices && g.choices.length ? ['k', 0, g.pickSer | 0] : g.ui === 'shop' ? ['x', 0, 0] : null; const P2 = lp.nx && lp.nx.gpick; return P2 ? ['k', 0, P2.n] : null; })()");
      if (c) { any = true; P.ev(`window.__RS.cq.push(${JSON.stringify(c)})`); }
    }
    if (!any) return true;
    await sleep(500);
  }
  return false;
}
/* settle both clients a little past now */
async function calm(pages, n) { const F = Math.max(...pages.map((P) => rs(P, "RS.f"))) + (n || 40); await until(() => pages.every((P) => settled(P) > F), 60000, "calm"); }
const HERO = (s) => `window.__RS.pls[${s}]`;
/* the run stands at the first stop of type t, every hero healthy enough to see healing (a test shortcut, the same step on every client) */
const GO = (t) => `{ g.ui = null; g.rnd = g.lng = g.lf = null; const R = g.route, i = R.stops.findIndex(s => s.t === '${t}'); if (i >= 0) { R.cm.run.cur = null; R.cm.run.at = R.stops[i].id; R.at = i;
  for (const q of g.ps) { q.maxHp = Math.max(q.maxHp, 200); q.hp = q.maxHp - 60; q.down = false; } stopLoad(i); } }`;
const MAT = (list) => list.map(([s, dx]) => `{ const q = ${HERO(s)}; q.x = STALL.x + ${dx || 0}; q.z = STALL.z; q.vx = q.vz = 0; }`).join(" ");
const shown = (P) => ["pick", "shop", "breakroom", "rnd", "lounge", "mystery", "lostfound", "wager"].filter((s) => !P.w.document.getElementById(s).classList.contains("hidden"));
const recs = (P) => J(P, `g.ps.map(q => withP(q, () => ({ br: JSON.stringify(svc().br || {}), rl: JSON.stringify(rl().rv || {}), hp: Math.round(q.hp), maxHp: q.maxHp, bl: JSON.stringify(g.bl), gold: walletOf(q) })))`);
const health = (P) => J(P, "({ desync: RS.desync | 0, err: RS.err || '', drop: RS.dropF.map(x => x === Infinity ? 'in' : 'out').join(','), f: RS.f })");
const same = (xs) => xs.every((x) => JSON.stringify(x) === JSON.stringify(xs[0]));

(async () => {
  if (want("break") || want("rnd")) {
    section = "Break Room, 2 clients";
    const pages = await room(2);
    const [A, B] = pages;
    check("both clients answer their own opening pick", await picks(pages));
    await script(pages, GO("break"), "to the Break Room");
    await script(pages, MAT([[0, 0], [1, 0.3]]), "both on the mat");
    await calm(pages, 60);
    check("each client shows its own player's Break Room screen", shown(A).indexOf("breakroom") >= 0 && shown(B).indexOf("breakroom") >= 0, { A: shown(A), B: shown(B) });
    const cardsA = [...A.w.document.querySelectorAll("#brActs button")].map((b) => b.querySelector(".n").textContent);
    const cardsB = [...B.w.document.querySelectorAll("#brActs button")].map((b) => b.querySelector(".n").textContent);
    check("both screens offer this Break Room's three activities", cardsA.length === 3 && JSON.stringify(cardsA) === JSON.stringify(cardsB), { cardsA, cardsB });
    A.w.document.querySelectorAll("#brActs button")[0].click();
    B.w.document.querySelectorAll("#brActs button")[1].click();
    await calm(pages, 90);
    const rA = recs(A), rB = recs(B);
    check("both clients agree on both heroes' records, health and max health", JSON.stringify(rA) === JSON.stringify(rB), { rA, rB });
    const visit = A.ev("svcVisit()");
    const cA = JSON.parse(rA[0].br)[visit], cB = JSON.parse(rA[1].br)[visit];
    check("the host's tap chose for the host, the friend's tap for the friend", cA && cB && cA.c !== cB.c, { cA, cB });
    check("the friend's screen says what they chose", /You chose/.test(B.w.document.getElementById("brMsg").textContent), B.w.document.getElementById("brMsg").textContent);
    check("both clients in step, nobody dropped", pages.map(health).every((h) => !h.desync && !h.err && h.drop === "in,in"), pages.map(health));
    B.w.document.getElementById("brLeave").click();
    await calm(pages, 40);
    check("the friend's Leave closes the friend's screen only", shown(B).indexOf("breakroom") < 0 && shown(A).indexOf("breakroom") >= 0, { A: shown(A), B: shown(B) });
    A.w.document.getElementById("brLeave").click();
    await calm(pages, 30);

    section = "R&D, 2 clients, link break";
    await script(pages, GO("rnd") + " for (const s of [0, 1]) withP(" + HERO("s") + ", () => { const P = POWERS.filter(x => !x.req && x.fam); gainPower(P[s].id); gainPower(P[s].id); gainPower(P[s + 4].id); });", "to R&D");
    await script(pages, MAT([[1, 0]]), "friend on the mat");
    await calm(pages, 60);
    check("the friend's client shows their R&D screen; the host's shows none", shown(B).indexOf("rnd") >= 0 && shown(A).indexOf("rnd") < 0, { A: shown(A), B: shown(B) });
    const bl0 = recs(A).map((r) => r.bl);
    B.w.document.querySelectorAll("#rdBody button")[0].click(); await calm(pages, 30);
    B.w.document.querySelectorAll("#rdBody button")[0].click(); await calm(pages, 30);
    const confirm = [...B.w.document.querySelectorAll("#rdRow button")].find((b) => /Confirm/.test(b.textContent));
    check("the friend's preview is up on their screen", !!confirm, B.w.document.getElementById("rdBody").textContent.slice(0, 200));
    if (confirm) confirm.click();
    setLink("P1", "P2", { down: true });
    await sleep(2000);
    setLink("P1", "P2", { down: false });
    await calm(pages, 120);
    const rA2 = recs(A), rB2 = recs(B);
    check("after the break both clients agree on both builds", JSON.stringify(rA2) === JSON.stringify(rB2), { rA2, rB2 });
    check("the operation landed on the friend's build, once; the host's build is unchanged", rA2[1].bl !== bl0[1] && rA2[0].bl === bl0[0] && Object.keys(JSON.parse(rA2[1].rl)).length >= 1, { bl0, now: rA2.map((r) => r.bl), rl: rA2[1].rl });
    check("both clients in step, nobody dropped", pages.map(health).every((h) => !h.desync && !h.err && h.drop === "in,in"), pages.map(health));
    cmp(pages);
    for (const P of pages) P.close();
  }

  if (want("vote")) {
    section = "Corporate Restructuring, 2 clients";
    const pages = await room(2);
    const [A, B] = pages;
    check("both clients answer their own opening pick", await picks(pages));
    await script(pages, GO("lounge") + " withP(" + HERO(0) + ", () => { rlSet(RndLounge.grantPass(rl(), 'test:pass').s); }); enterHub(false);", "to the Lounge");
    await script(pages, MAT([[0, 0]]), "host on the mat");
    await calm(pages, 60);
    check("the host's client shows the Lounge", shown(A).indexOf("lounge") >= 0, shown(A));
    const rsBtn = [...A.w.document.querySelectorAll("#lgBody button")].find((b) => /Restructuring/.test(b.textContent));
    check("Corporate Restructuring is open to the host (it goes to a group vote)", rsBtn && !rsBtn.disabled && /group vote/.test(rsBtn.textContent), rsBtn ? rsBtn.textContent : null);
    if (rsBtn) rsBtn.click();
    await calm(pages, 30);
    const opt = A.w.document.querySelector("#lgBody button");
    if (opt) opt.click();
    await calm(pages, 30);
    const conf = [...A.w.document.querySelectorAll("#lgRow button")].find((b) => /Confirm/.test(b.textContent));
    if (conf) conf.click();
    await calm(pages, 40);
    const sig0 = pages.map((P) => P.ev("JSON.stringify(g.route.cm.map.nodes)"));
    const bal = pages.map((P) => J(P, "g.rsBallot ? g.rsBallot.text : null"));
    check("the proposal is open on both clients, and the route has not changed yet", bal.every((b) => b && b === bal[0]) && sig0[0] === sig0[1], bal);
    A.w.document.getElementById("lgLeave").click();
    await calm(pages, 20);
    await script(pages, `{ const a = ${HERO(0)}, b = ${HERO(1)}; a.x = -1.8; a.z = 3.2; b.x = -1.7; b.z = 3.3; }`, "both on YES");
    await calm(pages, 150);
    const after = pages.map((P) => J(P, "({ open: !!g.rsBallot, log: (g.rsLog || []).map(x => x.yes), nodes: JSON.stringify(g.route.cm.map.nodes), err: routeCheck(g.route) })"));
    check("both on YES: the same route change on both clients, once, still legal", after.every((x) => !x.open && x.log.length === 1 && x.log[0] === true && !x.err) && after[0].nodes === after[1].nodes && after[0].nodes !== sig0[0], after.map((x) => [x.open, x.log, x.err]));
    check("both clients in step, nobody dropped", pages.map(health).every((h) => !h.desync && !h.err && h.drop === "in,in"), pages.map(health));
    cmp(pages);
    for (const P of pages) P.close();
  }

  if (want("enc")) {
    section = "Encounter, 2 clients";
    const pages = await room(2);
    const [A, B] = pages;
    check("both clients answer their own opening pick", await picks(pages));
    /* an Assignment in top view whose first Room holds no Task 15 secret (a stuck employee or glint keeps encounters out, by design) */
    let free = false;
    for (let n = 0; n < 5 && !free; n++) {
      await script(pages, `{ g.ui = null; const R = g.route, l = []; R.stops.forEach((s, j) => { if (s.t === 'stretch' && ['plunge', 'drum'].indexOf(s.z) < 0 && R.done.indexOf(j) < 0) l.push(j); }); const i = l[${n}];
        if (i !== undefined) { R.cm.run.cur = null; R.cm.run.at = R.stops[i].id; R.at = i; for (const q of g.ps) { q.maxHp = Math.max(q.maxHp, 400); q.hp = q.maxHp; q.down = false; } stopLoad(i); } }`, "to an Assignment");
      await calm(pages, 120);
      await until(() => pages.every((P) => P.ev("!(g.countT > 0) && !wgAny() && (g.scene === 'area' || g.scene === 'room')")), 60000, "the Room's fight on (Wager offers answered or lapsed)");
      await calm(pages, 30);
      free = pages.every((P) => P.ev("!g.secRes && !g.secGlint && !(() => { const S = curStop(), q = S && secPuzzleHere(); return q && (q.puzzle === 'vent' || q.puzzle === 'glint') && q.room === secRoomIdx(S); })()"));
    }
    check("an Assignment Room free of Task 15 secrets to test in", free);
    /* the seed decides where an encounter goes; for the test both clients put one in this Room in the same step (everything after is the game's) */
    await script(pages, `{ const real = Personnel.encounter; Personnel.encounter = () => ({ room: 0, at: [0.5, 0.5], kind: 'mimic', temper: 'friendly', k: 'mimic:friendly', prop: 'vending' });
      try { g.pfRoomN = g.roomN; pfRoomSetup(); } finally { Personnel.encounter = real; } for (const e of g.enemies) e.hp = Math.min(e.hp, 1); }`, "an encounter");
    const e0 = pages.map((P) => J(P, "g.pfE ? { kind: g.pfE.kind, x: +g.pfE.x.toFixed(3), z: +g.pfE.z.toFixed(3) } : null"));
    if (!e0[0]) console.log(pages.map((P) => J(P, "({ on: pfOn(), sh: pfShared(), view: g.view, scene: g.scene, area: g.area, ar: g.areaRoom, mini: !!g.mini, res: !!g.secRes, gl: !!g.secGlint, ui: g.ui, count: g.countT })")));   // why, if it ever misses
    check("both clients have the same encounter in the same place", e0[0] && JSON.stringify(e0[0]) === JSON.stringify(e0[1]), e0);
    /* Testing 1 Round 6 (BBI-Testing-1-Round-5-Retest.md, "Retries and gaps": once both clients ended at [5,13] against [4,12], the
       source not established): an observation, no game state is touched. Every step from now for 600 steps, each client notes any
       change of either hero's gold, with the step, the foes still standing, the coins on the floor and whether the encounter is done.
       The check below explains every change from it (it found the source: a defeated foe's gold, see there) */
    for (const P of pages) P.ev(`(() => { window.__goldTr = []; const A = window.__RB.atF = window.__RB.atF || {}; let last = null;
      for (let f = window.__RS.f + 1; f < window.__RS.f + 600; f++) { const prev = A[f], fr = f; A[f] = () => { if (prev) prev(); const w = g.ps.map(q => walletOf(q)).join(','); if (w !== last) { window.__goldTr.push({ f: fr, gold: w, foes: g.enemies.filter(e => !e.dead && !e.off).length, coins: (g.coins || []).length, pf: !!(g.pfE && g.pfE.done) }); last = w; } }; } return 1; })()`);
    const g0 = pages.map((P) => J(P, "g.ps.map(q => walletOf(q))"));
    if (e0[0]) await script(pages, `{ const f = ${HERO(1)}; f.x = ${e0[0].x}; f.z = ${e0[0].z} + 0.5; f.vx = f.vz = 0; const a = ${HERO(0)}; a.x = -3; a.z = 2; }`, "the friend touches it");
    await calm(pages, 120);
    const g1 = pages.map((P) => J(P, "({ gold: g.ps.map(q => walletOf(q)), done: !!(g.pfE && g.pfE.done), f: window.__RS.f })"));
    const goldTr = pages.map((P) => J(P, "window.__goldTr || []"));
    /* Round 6: the trace found the retest's [5, 13] (reproduced here once, csonline2): the mimic paid the friend its 8 at one step
       (4,4 -> 4,12, the encounter done), and some 100 steps later one of the Room's remaining foes (the test leaves them at 1 health)
       was defeated and its gold went to both heroes (4,12 -> 5,13, foes 3 -> 2). The old check counted every gold change in the
       window as the mimic's. Now each change of either hero's gold, step by step on each client, must be explained: at the step the
       encounter is done, exactly +8 for the friend and nothing for the host; at any other step, only alongside a defeated foe (the
       standing foes fewer), never a loss; nothing else. Both clients' traces must match, and the gold read after the wait must be the
       trace's last value up to that step */
    const explain = (tr, upTo) => {
      const rows = tr.filter((x) => x.f <= upTo), out = { mimic: 0, defeats: [], unexplained: [] };
      for (let i = 1; i < rows.length; i++) {
        const a = rows[i - 1], b = rows[i], ga = a.gold.split(",").map(Number), gb = b.gold.split(",").map(Number), d = gb.map((v, k) => v - ga[k]);
        if (!a.pf && b.pf) { if (d[0] === 0 && d[1] === 8) out.mimic++; else out.unexplained.push({ f: b.f, d, why: "the encounter's step" }); }
        else if (b.foes < a.foes && d.every((v) => v >= 0)) out.defeats.push({ f: b.f, d, foes: [a.foes, b.foes] });
        else out.unexplained.push({ f: b.f, d, foes: [a.foes, b.foes] });
      }
      out.last = rows.length ? rows[rows.length - 1].gold.split(",").map(Number) : null;
      return out;
    };
    const ex = goldTr.map((tr, i) => explain(tr, g1[i].f));
    const goldOk = g1.every((x, i) => x.done && ex[i].mimic === 1 && ex[i].unexplained.length === 0 && JSON.stringify(ex[i].last) === JSON.stringify(x.gold) &&
      x.gold[1] === g0[0][1] + 8 + ex[i].defeats.reduce((v, e) => v + e.d[1], 0) && x.gold[0] === g0[0][0] + ex[i].defeats.reduce((v, e) => v + e.d[0], 0)) &&
      same(g1.map((x) => x.gold)) && JSON.stringify(ex[0]) === JSON.stringify(ex[1]);
    check("on both clients: the mimic is done and pays the friend its 8 gold at that step and the host nothing; any other gold change in the wait comes with a defeated foe (" + ex[0].defeats.length + " here)", goldOk, { g0, g1, explained: ex, goldTr });
    console.log("note: gold changes by step during the encounter (host, friend): " + JSON.stringify(goldTr[0]).slice(0, 600));
    for (const P of pages) P.ev("wkFlush()");
    await calm(pages, 60);
    for (const P of pages) P.ev("wkFlush()");
    const pf = pages.map((P) => J(P, "({ enc: pfProf().enc['mimic:friendly'] | 0, learned: pfProf().learned.friendly | 0, clue: !!pfProf().cons.found['0'] })"));
    check("each player's own Personnel File records it once, on their own client", pf.every((x) => x.enc === 1 && x.learned === 1 && x.clue), pf);
    check("both clients in step, nobody dropped", pages.map(health).every((h) => !h.desync && !h.err && h.drop === "in,in"), pages.map(health));
    cmp(pages);
    for (const P of pages) P.close();
  }

  const bad = checks.filter((x) => !x).length;
  console.log("\n" + (bad ? bad + " of " + checks.length + " checks failed" : "all " + checks.length + " checks passed"));
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
