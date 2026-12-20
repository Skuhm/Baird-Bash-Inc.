// Audit 2 17.16 (and 07.113's refresh): a co-op friend who drops out or reloads comes back into the run under way, with their own hero.
// The host keeps every press of the run; the friend's tab (the same tab, known by its seat token in the tab's session store) gets the
// run's start and presses, plays the run from its start to now without drawing it, then its hero comes back at one step on every phone.
//   1. One page (the match lab): a friend leaves and comes back. While away their hero is out of the run and kept as it was; back, it
//      stands next to the run's hero with the same build, charms and health, one power owed per room won while away, and the seat's
//      presses move it again.
//   2. Three game clients online: the third friend reloads the page in the middle of the run (a new page with the old tab's session
//      store and device storage) and joins with the code again. They come back into the same run as the same seat, with the same build;
//      all three clients agree on every hero (no drift), nobody is out of step, and the friend's screen shows the game.
//   3. Two clients online, a 12-second link cut (the runtime check's case): the host lets the friend go; when the link is back the friend
//      joins with the code again from the same tab and is back in the run, with no drift.
// Usage: NODE_PATH=<node_modules with jsdom, three@0.128> node tests/coop-rejoin.cjs   (ONLY=lab,reload,cut)
"use strict";
const path = require("path");
const file = process.env.BUILD || path.join(__dirname, "..", "index.html");
const { lab } = require("./lab-kit.cjs");
const { makePage, setLink, sleep, until, tabStore } = require("./net-lab.cjs");
const { lobbyBtn, rs, J, host } = require("./mw-lab.cjs");
const ONLY = (process.env.ONLY || "").split(",").filter(Boolean);
const want = (k) => !ONLY.length || ONLY.indexOf(k) >= 0;
const checks = [];
let section = "";
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "ok   " : "FAIL ") + "[" + section + "] " + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 900))); };

/* ---------- online helpers ---------- */
function localStore(w) { const s = w.localStorage, o = {}; for (let i = 0; i < s.length; i++) o[s.key(i)] = s.getItem(s.key(i)); return o; }
async function joinWith(label, code, opts, before) {
  const P = await makePage(file, label, opts || {});
  if (before) before(P);
  P.ev("document.getElementById('onlineBtn').click()");
  lobbyBtn(P, /^Join with a code$/);
  P.w.document.querySelector("#lobbyBody input").value = code;
  lobbyBtn(P, /^Join$/);
  await until(() => P.ev("window.__NET.S.accepted"), 30000, label + " accepted");
  return P;
}
async function joinAgain(P, code) {
  P.ev("document.getElementById('onlineBtn').click()");
  lobbyBtn(P, /^Join with a code$/);
  P.w.document.querySelector("#lobbyBody input").value = code;
  lobbyBtn(P, /^Join$/);
  await until(() => P.ev("window.__NET.S.accepted"), 30000, P.label + " accepted again");
}
async function room(n) {
  const A = await host(file, "P1");
  for (let i = 0; i < 6 && !/Match: Co-op/.test(A.ev("document.getElementById('lobbyBody').textContent")); i++) A.ev("document.getElementById('mwPickBtn').click()");
  const code = A.ev("window.__NET.S.code"), pages = [A];
  for (let i = 1; i < n; i++) {
    pages.push(await joinWith("P" + (i + 1), code));
    await until(() => A.ev("window.__NET.S.gs.filter(Boolean).length") === i, 30000, "host sees P" + (i + 1));
  }
  A.ev("window.__RB.seed = 1171;");
  lobbyBtn(A, /^Start Level 1/);
  await until(() => pages.every((P) => rs(P, "RS.on && !RS.mw && RS.n === " + n)), 30000, "run on");
  return { pages, code };
}
const settled = (P) => rs(P, "Math.min(RS.f, RS.T.conf())");
/* a scripted game event at one step on every client (test only). Each is kept, so a client that joins later and plays the run from its
   start gets the same events at the same steps (installHooks), as every client must */
const hooks = [];
const hook = (P, F, body) => P.ev(`(() => { const A = window.__RB.atF = window.__RB.atF || {}, prev = A[${F}]; A[${F}] = () => { if (prev) prev(); { ${body} } }; })()`);
const installHooks = (P) => { for (const [F, body] of hooks) hook(P, F, body); };
async function script(pages, body, tag) {
  const now = Math.max(...pages.map((P) => rs(P, "RS.f")));
  const F = Math.ceil((now + 60) / 4) * 4;
  hooks.push([F, body]);
  for (const P of pages) hook(P, F, body);
  await until(() => pages.every((P) => settled(P) > F + 4), 90000, (tag || "script") + " settle");
  return F;
}
async function calm(pages, n) { const F = Math.max(...pages.map((P) => rs(P, "RS.f"))) + (n || 40); await until(() => pages.every((P) => settled(P) > F), 90000, "calm"); }
async function picks(pages, card) {
  for (let k = 0; k < 60; k++) {
    let any = false;
    for (const P of pages) {
      const ci = card ? card(P) : 0;
      if (!rs(P, "RS.on") || rs(P, "RS.cu") || rs(P, "RS.cq.length")) continue;
      const c = J(P, "(() => { const lp = RS.lp; if (!lp || lp.dead) return null; if (lp === g.p) return g.ui === 'pick' && g.choices && g.choices.length ? ['k', Math.min(" + ci + ", g.choices.length - 1), g.pickSer | 0] : g.ui === 'shop' ? ['x', 0, 0] : null; const nx = lp.nx || {}; return nx.gpick ? ['k', Math.min(" + ci + ", (nx.gpick.l || [0]).length - 1), nx.gpick.n | 0] : nx.shop && !nx.left ? ['x', 0, 0] : null; })()");
      if (c) { any = true; P.ev(`window.__RS.cq.push(${JSON.stringify(c)})`); }
    }
    if (!any) return true;
    await sleep(400);
  }
  return false;
}
/* a person on each phone: walks about and swings */
function people(pages) {
  let on = true;
  const loops = pages.map(async (P, k) => {
    let t = 0;
    while (on && !P.closed) {
      try {
        const I = P.w.__T.input;
        if (t % 6 === 0) { const a = Math.random() * 6.3; I.moveX = Math.cos(a) * 0.6; I.moveY = Math.sin(a) * 0.6; }
        I.attack = Math.random() < 0.4;
        if (t % 9 === 4) P.ev("(!document.getElementById('personnel').classList.contains('hidden') && pfClose(), 0)");   /* the Crossroads File desk: closed, as a player would */
      } catch (e) { /* closed */ }
      t++;
      await sleep(70 + k * 11);
    }
    try { Object.assign(P.w.__T.input, { moveX: 0, moveY: 0, attack: false, shoot: false, dash: false }); } catch (e) { /* closed */ }
  });
  return async () => { on = false; await Promise.all(loops); };
}
const health = (P) => J(P, "({ desync: RS.desync | 0, err: RS.err || '', drop: RS.dropF.map(x => x === Infinity ? 'in' : 'out').join(','), f: RS.f, me: RS.me, cu: !!RS.cu })");
const HERO = (s) => `window.__RS.pls[${s}]`;
const build = (P, s) => J(P, `withP(${HERO(s)}, () => ({ insp: JSON.stringify(g.insp || null), bl: JSON.stringify(g.bl), charms: JSON.stringify(g.charms), maxHp: ${HERO(s)}.maxHp }))`);
/* every hero's place, health and build at one step every client plays (written by a scripted step) */
const SNAP = `window.__X = JSON.stringify(window.__RS.pls.map((q, i) => q ? withP(q, () => [i, q.dead ? 1 : 0, g.ps.indexOf(q) >= 0 ? 1 : 0, +q.x.toFixed(4), +q.z.toFixed(4), Math.round(q.hp * 100), JSON.stringify(g.bl), JSON.stringify(g.charms), g.gold]) : null));`;
const shown = (P) => ["lobby", "pick", "shop", "result"].filter((s) => { const el = P.w.document.getElementById(s); return el && !el.classList.contains("hidden"); });

(async () => {
  if (want("lab")) {
    section = "one page: leave and come back";
    const { L, J: LJ } = await lab("coop", 3, {});
    L("L.clearUi()");
    L("(L.at(0, () => { const q = RS.pls[2]; withP(q, () => { g.gold += 41; gainPower(POWERS.filter(x => !x.req && x.fam)[2].id); }); q.hp = Math.max(1, q.maxHp - 13); }), L.reach(L.f2()), 0)");
    const before = LJ("(() => { const q = RS.pls[2]; return withP(q, () => ({ bl: JSON.stringify(g.bl), charms: JSON.stringify(g.charms), gold: g.gold, hp: q.hp, maxHp: q.maxHp })); })()");
    L("(RS.dropQ.push(2), L.step(12), 0)");
    const gone = LJ("({ drop: RS.dropF[2], inRun: g.ps.indexOf(RS.pls[2]) >= 0, dead: !!RS.pls[2].dead, kept: !!(RS.gx[RS.pk[2]] && RS.gx[RS.pk[2]].p2 === RS.pls[2]), slot: !!RS.gs[RS.pk[2]] })");
    check("the friend who left is out of the run and their hero is kept as it was", gone.drop < 1e9 && !gone.inRun && gone.dead && gone.kept && !gone.slot, gone);
    /* two rooms are won while they are away (a test shortcut: the run's own room-won counter) */
    L("(L.at(0, () => { g.roomsWon = (g.roomsWon | 0) + 2; }), L.reach(L.f2()), 0)");
    const B = +L("RS.T.back(2)");
    L("L.step(30)");
    const back = LJ(`(() => { const q = RS.pls[2], h = g.p; return withP(q, () => ({ bl: JSON.stringify(g.bl), charms: JSON.stringify(g.charms), gold: g.gold, hp: q.hp, maxHp: q.maxHp,
      inRun: g.ps.indexOf(q) >= 0, dead: !!q.dead, slot: RS.gs[RS.pk[2]] && RS.gs[RS.pk[2]].pl === q, kept: !!RS.gx[RS.pk[2]], live: RS.dropF[2] === Infinity, known: RS.known[2],
      near: Math.hypot(q.x - h.x, q.z - h.z), owed: (q.nx.gq || []).filter(k => k === 'bless').length + (q.nx.gpick ? 1 : 0) })); })()`);
    check("back: the hero is in the run again, in its slot, and the seat is live", back.inRun && !back.dead && back.slot && !back.kept && back.live, back);
    check("back: the same build, charms, gold and health as when they left", back.bl === before.bl && back.charms === before.charms && back.gold === before.gold && back.hp === before.hp && back.maxHp === before.maxHp, { before, back });
    check("back: next to the run's hero", back.near < 1.5, back.near);
    check("back: one power owed for each room won while away (as for a friend who joins a run)", back.owed >= 2, back.owed);
    const gap = LJ(`(() => { const out = []; for (let f = ${gone.drop}; f < ${B}; f++) out.push(RS.inp[2].has(f) ? (typeof RS.inp[2].get(f) === 'number' ? RS.inp[2].get(f) : -1) : null); return { all: out.every(v => v === 507375 || v === null), n: out.length, kept: out.filter(v => v !== null).length }; })()`);
    check("the steps while away are written as presses of nothing (a later replay plays them the same way)", gap.all && gap.n > 0, gap);
    L("(L.clearUi(), 0)");
    const x0 = +L("RS.pls[2].x");
    L("(L.ctl[2] = { mx: 1, mz: 0 }, L.step(50), L.ctl[2] = null, 0)");
    const x1 = +L("RS.pls[2].x");
    check("the seat's presses move the hero again", Math.abs(x1 - x0) > 0.4, { x0, x1 });
    const H = LJ("(() => { const h = RS.T.hist(2, RS.known[2]); let n = 0; for (let i = 1; i < h.length; i += 2) n += h[i]; return { n, known: RS.known[2] }; })()");
    check("the host keeps the whole run's presses for that seat (from step 0 to now)", H.n === H.known, H);
    L("(RS.dropQ.push(2), L.step(12), 0)");
    const again = LJ("({ drop: RS.dropF[2] < 1e9, inRun: g.ps.indexOf(RS.pls[2]) >= 0, kept: !!RS.gx[RS.pk[2]] })");
    L("(RS.T.back(2), L.step(30), 0)");
    const again2 = LJ("({ live: RS.dropF[2] === Infinity, inRun: g.ps.indexOf(RS.pls[2]) >= 0, err: RS.err || '' })");
    check("a second leave and return works the same way", again.drop && !again.inRun && again.kept && again2.live && again2.inRun && !again2.err, { again, again2 });
  }

  if (want("reload")) {
    section = "3 clients, the third reloads mid-run";
    const { pages, code } = await room(3);
    const [A, B, C] = pages;
    /* the builds come from the players' own picks (commands that ride with the presses); the third friend takes the second card */
    check("everyone answers their opening pick", await picks(pages, (P) => (P === C ? 1 : 0)));
    /* the third friend shops: stands on the shop mat with gold (a scripted step), and buys one item with their own client's command */
    const STALL2 = `{ const q = ${HERO(2)}; q.x = STALL.x; q.z = STALL.z; q.vx = q.vz = 0; }`;
    await script(pages, STALL2 + ` withP(${HERO(2)}, () => { g.gold += 500; });`, "the third friend at the shop");
    await calm(pages, 30);
    const stock = J(C, "(() => { const q = RS.lp; return q.nx && q.nx.shop && q.nx.stock ? withP(q, () => q.nx.stock.map((it, i) => it ? [i, it.id, itemCost(it), it.t] : null).filter(Boolean)) : null; })()");
    check("the third friend's shop is open on their own client", stock && stock.length >= 2, stock);
    const pick = stock.find((x) => x[3] !== "charm") || stock[0];
    const cmd = ["b", pick[0], pick[1]];
    const gold0 = J(A, `withP(${HERO(2)}, () => g.gold)`);
    C.ev(`window.__RS.cq.push(${JSON.stringify(cmd)})`);
    await calm(pages, 40);
    const own = (P) => J(P, `withP(${HERO(2)}, () => ({ gold: g.gold, owned: stockOwned(${JSON.stringify({ t: pick[3], id: pick[1] })}) || !!(g.bl && g.bl[${JSON.stringify(pick[1])}]) }))`);
    const o1 = pages.map(own);
    check("the purchase lands once, the same on all three clients", o1.every((o) => o.owned && o.gold === gold0 - pick[2]) && JSON.stringify(o1[0]) === JSON.stringify(o1[2]), { o1, gold0, pick });
    const stop = people(pages);
    await sleep(15000);
    const b0 = build(A, 2);
    const sess = tabStore(C.w), local = localStore(C.w);
    const tok = sess.bbi_seat || "";
    check("the third friend's tab has a seat token and remembers its run", /^[a-z0-9]{12,24}$/.test(tok) && (sess.bbi_inrun || "").split(":")[0] === code, sess);
    C.closed = true; C.close();
    await until(() => rs(A, "RS.dropF[2] < Infinity") && rs(B, "RS.dropF[2] < Infinity"), 30000, "the host lets the reloading friend go");
    /* recovery round: dropF is the step the friend leaves at, which can still be ahead of the step played when it is set (a loaded computer
       ran this check one step early once), so wait for that step */
    const gone = await until(() => [A, B].every((P) => rs(P, "g.ps.indexOf(window.__RS.pls[2]) < 0")), 10000, "the third hero leaves").then(() => true, () => false);
    check("the host and the other friend carry on without the third hero", gone);
    await sleep(2500);
    const C2 = await joinWith("P3b", code, { session: sess, local }, installHooks);
    check("the reloaded tab knows it can rejoin (lobby line)", C2.ev("(() => { try { return sessionStorage.getItem('bbi_inrun') } catch (e) { return '' } })()").split(":")[0] === code);
    const t0 = Date.now();
    await until(() => rs(C2, "RS.on && RS.me === 2 && !RS.cu && RS.dropF[2] === Infinity") && [A, B].every((P) => rs(P, "RS.dropF[2] === Infinity && g.ps.indexOf(window.__RS.pls[2]) >= 0")), 120000, "the friend back in the run");
    const took = Date.now() - t0;
    const stop2 = people([C2]);
    await sleep(3000);
    await stop(); await stop2();
    const all = [A, B, C2];
    await calm(all, 60);
    const log = J(A, "RS.rjLog");
    check("back as the same seat, in the same run (" + Math.round(took / 100) / 10 + " s to come back; " + log.H[0] + " steps of presses in " + log.n + " part(s), played again in " + rs(C2, "RS.cuMs | 0") + " ms)", rs(C2, "RS.sid") === rs(A, "RS.sid") && rs(C2, "RS.me") === 2);
    const b1 = build(A, 2), b1c = build(C2, 2);
    check("the hero comes back with the build it had (seen on the host and on the friend's own client)", b1.insp === b0.insp && b1.insp !== "null" && b1.bl === b0.bl && b1.charms === b0.charms && JSON.stringify(b1c) === JSON.stringify(b1), { b0, b1, b1c });
    await script(all, SNAP, "a snapshot on every client");
    const X = all.map((P) => P.ev("window.__X"));
    check("all three clients agree on every hero's place, health, build and gold", X.every((x) => x === X[0]) && JSON.parse(X[0])[2][2] === 1, X.map((x) => x.slice(0, 300)));
    check("nobody out of step or dropped", all.map(health).every((h) => !h.desync && !h.err && h.drop === "in,in,in"), all.map(health));
    check("the friend's screen shows the game, not the lobby", shown(C2).indexOf("lobby") < 0, shown(C2));
    /* Audit 2 07.113, Audit 3 A3-09: after the reload, the old purchase command sent again (same slot, same item) buys nothing more, a new
       one buys once, and both are tested against a shop that is really open. On a confirmed step every client must show the friend's shop
       open with its offer and the friend's wallet, the same on all three. The old command must then reach the item check (the game notes
       it as stale on every client: a no-op because no shop was open proves nothing), buy nothing and charge nothing. A fresh affordable
       command buys once, with its item and its debit on every client. Then, with the shop closed, the same old command meets no shop (the
       closed-shop control): it cannot pass the open-shop test. If the shop does not open, the step, its rollback, the seat's presses and
       the stock are written down */
    const fs = require("fs");
    const rec = async (pages, expr, tag) => {
      const now = Math.max(...pages.map((P) => rs(P, "RS.f"))), F = Math.ceil((now + 60) / 4) * 4, key = "__shop" + F;
      for (const P of pages) hook(P, F, `window.${key} = JSON.stringify(${expr});`);
      await until(() => pages.every((P) => settled(P) > F + 4 && rs(P, "RS.rbTo === Infinity")), 90000, tag + " settle");
      return { F, vals: pages.map((P) => JSON.parse(P.ev(`window.${key} || 'null'`))) };
    };
    const SHOP = `withP(${HERO(2)}, () => { const q = ${HERO(2)}, nx = q.nx || {}; return { open: !!(nx.shop && nx.stock && !nx.left), offer: nx.stock ? nx.stock.map((it, i) => it ? [i, it.id, itemCost(it), it.t] : null) : null, gold: g.gold, x: Math.round(q.x * 10) / 10, z: Math.round(q.z * 10) / 10 }; })`;
    const openShop = (v) => !!(v && v.open && Array.isArray(v.offer) && v.offer.some(Boolean));
    const notes = (P, slot, id) => J(P, `RS.T.shopLog().filter(([k]) => { const x = k.split('|'); return x[1] === '2' && x[2] === '${slot}' && x[3] === ${JSON.stringify(String(id))}; }).map(([k, o]) => [+k.split('|')[0], o])`);
    const diag = (tag) => { const f = "/tmp/coop-rejoin-shop-" + tag + ".json"; try { fs.writeFileSync(f, JSON.stringify(all.map((P) => J(P, `({ f: RS.f, rbTo: RS.rbTo === Infinity ? null : RS.rbTo, known: RS.known, inp2: [...RS.inp[2].entries()].slice(-12), scene: g.scene, ui: g.ui, nx: withP(${HERO(2)}, () => { const nx = ${HERO(2)}.nx || {}; return { shop: !!nx.shop, left: !!nx.left, stock: nx.stock ? nx.stock.map(it => it && it.id) : null }; }) })`)), null, 1)); } catch (e) { /* best effort */ } return f; };
    await script(all, STALL2, "the friend back at the shop");
    await calm(all, 30);
    const s0 = await rec(all, SHOP, "the friend's shop");
    const live = s0.vals.every(openShop) && s0.vals.every((v) => JSON.stringify(v) === JSON.stringify(s0.vals[0]));
    check("A3-09: on a confirmed step the friend's shop is open on every client, with the same offer and the same wallet on all three", live, live ? { F: s0.F, offer: s0.vals[0].offer, gold: s0.vals[0].gold } : { vals: s0.vals, diag: diag("open") });
    const g1 = s0.vals[0] && s0.vals[0].gold;
    C2.ev(`window.__RS.cq.push(${JSON.stringify(cmd)})`);
    await calm(all, 40);
    const s1 = await rec(all, `({ shop: ${SHOP}, owned: withP(${HERO(2)}, () => stockOwned(${JSON.stringify({ t: pick[3], id: pick[1] })}) || !!(g.bl && g.bl[${JSON.stringify(pick[1])}])) })`, "after the old command");
    const n1 = all.map((P) => notes(P, cmd[1], cmd[2]).filter((x) => x[0] > s0.F));
    check("07.113 / A3-09: the stale purchase command after the reload reached the item check on every client (noted stale, against the open shop), bought nothing more and charged nothing",
      live && n1.every((n) => n.length >= 1 && n.every((x) => x[1] === "stale")) && s1.vals.every((v) => v.owned && v.shop.gold === g1), { n1, vals: s1.vals.map((v) => [v.owned, v.shop.gold]), g1 });
    const pick2 = live && s1.vals[0].shop.offer.filter(Boolean).find((x) => x[1] !== pick[1] && x[2] <= g1);
    if (pick2) {
      C2.ev(`window.__RS.cq.push(${JSON.stringify(["b", pick2[0], pick2[1]])})`);
      await calm(all, 40);
      const s2 = await rec(all, `({ gold: withP(${HERO(2)}, () => g.gold), owned: withP(${HERO(2)}, () => stockOwned(${JSON.stringify({ t: pick2[3], id: pick2[1] })}) || !!(g.bl && g.bl[${JSON.stringify(pick2[1])}])) })`, "after a new purchase");
      const n2 = all.map((P) => notes(P, pick2[0], pick2[1]).filter((x) => x[0] > s1.F));
      check("07.113 / A3-09: a new affordable purchase after the reload lands exactly once: noted bought once, the item owned and the price taken once, on every client",
        n2.every((n) => n.filter((x) => x[1] === "bought").length === 1) && s2.vals.every((v) => v.owned && v.gold === g1 - pick2[2]), { n2, vals: s2.vals, g1, pick2 });
    } else check("07.113 / A3-09: the reloaded friend's open shop offers an item the friend can afford", false, { s1: s1.vals[0], diag: diag("offer") });
    /* the closed-shop control: the friend walks out of the shop; the same old command then meets no shop, and the open-shop test fails */
    C2.ev(`window.__RS.cq.push(["x", 0, 0])`);
    await calm(all, 30);
    const s3 = await rec(all, SHOP, "the shop closed");
    C2.ev(`window.__RS.cq.push(${JSON.stringify(cmd)})`);
    await calm(all, 40);
    const s4 = await rec(all, SHOP, "after the old command, shop closed");
    const n4 = all.map((P) => notes(P, cmd[1], cmd[2]).filter((x) => x[0] > s3.F));
    check("A3-09 closed-shop control: with the friend's shop closed the same old command meets no shop on every client (noted no shop), charges nothing, and the open-shop test fails on that state",
      s3.vals.every((v) => !openShop(v)) && n4.every((n) => n.length >= 1 && n.every((x) => x[1] === "no shop")) && s4.vals.every((v) => v.gold === s3.vals[0].gold), { s3: s3.vals.map((v) => [v.open, v.gold]), n4 });
    check("still nobody out of step", all.map(health).every((h) => !h.desync && !h.err && h.drop === "in,in,in"), all.map(health));
    for (const P of all) P.close();
  }

  if (want("cut")) {
    section = "2 clients, a 12-second link cut";
    const { pages, code } = await room(2);
    const [A, B] = pages;
    check("both answer their opening pick", await picks(pages, (P) => (P === B ? 2 : 0)));
    /* into a fight, where both walk about and swing (monsters, hits and random draws are all in the run the friend plays again) */
    await script(pages, `enterRoom({ kind: 'brawl', reward: 'gold' });`, "into a fight");
    const stop0 = people(pages);
    await sleep(12000);
    check("the run is in a fight with monsters", J(A, "g.scene") === "room", J(A, "[g.scene, g.enemies.length]"));
    await stop0();
    await calm(pages, 30);
    const b0 = build(A, 1);
    await script(pages, `for (const q of g.ps) { q.maxHp = Math.max(q.maxHp, 5000); q.hp = q.maxHp; }`, "sturdy heroes (nobody falls while standing still)");
    setLink("P1", "P2", { down: true });
    await sleep(12000);
    setLink("P1", "P2", { down: false });
    await until(() => rs(A, "RS.dropF[1] < Infinity"), 20000, "the host lets the friend go");
    await until(() => !rs(B, "RS.on"), 20000, "the friend's run stops");
    check("the friend was let go cleanly (the host carries on alone)", rs(A, "RS.on && g.ps.indexOf(window.__RS.pls[1]) < 0"));
    const auto = !!B.ev("window.__NET.S.accepted");
    if (!auto) await joinAgain(B, code);
    console.log("     (" + (auto ? "the friend's page was still in the room and rejoined on its own" : "the friend's page had left the room; it joined again with the code") + ")");
    /* the page keeps its scripted steps (RB.atF), so playing the run again from its start meets them at the same steps */
    try {
      await until(() => rs(B, "RS.on && RS.me === 1 && !RS.cu && RS.dropF[1] === Infinity") && rs(A, "RS.dropF[1] === Infinity && g.ps.indexOf(window.__RS.pls[1]) >= 0"), 120000, "the friend back in the run");
    } catch (e) {
      console.log("host:", JSON.stringify(J(A, "({ f: RS.f, drop: RS.dropF.map(String), rj: RS.rj && RS.rj.map(R => R && { k: R.k, i: R.i, n: R.parts.length, live: R.live, ready: R.ready }), tok: RS.tok, lk: RS.lk, off: RS.rjOff, gs: window.__NET.S.gs.map(s => s && { k: s.k, gone: s.goneAt, tok: s.tok, peer: s.peer }), log: RS.rjLog })")));
      console.log("friend:", JSON.stringify(J(B, "({ on: RS.on, cu: RS.cu, me: RS.me, f: RS.f, err: RS.err, msg: RS.lobbyMsg, rjIn: RS.rjIn && { got: RS.rjIn.got, n: RS.rjIn.n }, acc: window.__NET.S.accepted, st: window.__NET.S.st, me2: window.__NET.S.me, tok: sessionStorage.getItem('bbi_seat') })")));
      throw e;
    }
    const stop = people(pages);
    await sleep(3000);
    await stop();
    await calm(pages, 60);
    const b1 = build(A, 1);
    check("back with the same build", b1.insp === b0.insp && b1.insp !== "null" && b1.bl === b0.bl && b1.charms === b0.charms, { b0, b1 });
    await script(pages, SNAP, "a snapshot on both clients");
    const X = pages.map((P) => P.ev("window.__X"));
    check("both clients agree on both heroes", X[0] === X[1] && JSON.parse(X[0])[1][2] === 1, X.map((x) => x.slice(0, 300)));
    check("nobody out of step or dropped", pages.map(health).every((h) => !h.desync && !h.err && h.drop === "in,in"), pages.map(health));
    for (const P of pages) P.close();
  }

  const bad = checks.filter((c) => !c).length;
  console.log(bad ? bad + " of " + checks.length + " checks FAILED" : "ALL OK (" + checks.length + " checks)");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
