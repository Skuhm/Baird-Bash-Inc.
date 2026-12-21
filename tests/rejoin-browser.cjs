// Audit 2 17.16 and 07.113 in real Chromium (the re-audit's rule: co-op rejoin must pass in actual independent Chromium clients).
// Two chrome-headless-shell processes (tests/cdp-kit.cjs), each the whole game with WebGL, linked over real WebRTC through a local
// PeerServer; the lab network shim from tests/rt/lab.cjs cuts a link (reliable messages held and delivered afterwards, as on a real link).
// Each case: a co-op run with the opening picks and walking about, then the friend goes away, then comes back:
//   reload   the friend's page reloads (same tab, its session store kept) and joins again by the room code
//   cut12    the friend's link is cut for 12 s (the host lets the friend go; the friend's page leaves the room), then it joins again by code
//   cut9     the friend's link is cut for 9 s (the host lets the friend go at 8 s; the friend's page stays in the room): it comes back on its own
// Checks per case: the friend is back in the same run as the same seat, with their own hero on both pages; then, after both walk about,
// both browsers agree on every hero at one step, neither is out of step, and both keep moving. The reload case also checks 07.113: a
// purchase made before the reload, its command sent again after the reload (nothing more is bought) and a new purchase (charged once).
// The cut cases use no scripted step at all; the reload case's shop steps are scripted on both pages, the reloaded page included.
// Usage: CHROME_PATH=<chrome-headless-shell> NODE_PATH=<node_modules with peer, peerjs@1.5.5, three@0.128> node tests/rejoin-browser.cjs
//   (CASES=reload,cut12,cut9; ROUNDS=n repeats each case)
"use strict";
const fs = require("fs"), path = require("path");
const { setup, client, until, sleep } = require("./cdp-kit.cjs");
const BUILD = process.env.BUILD || path.join(__dirname, "..", "index.html");
const labSrc = fs.readFileSync(path.join(__dirname, "rt", "lab.cjs"), "utf8");
const NETSHIM = labSrc.slice(labSrc.indexOf("const NETSHIM = `") + 17, labSrc.indexOf("})();`;", labSrc.indexOf("const NETSHIM = `")) + 5);
const CASES = (process.env.CASES || "reload,cut12,cut9").split(",");
const ROUNDS = +(process.env.ROUNDS || 1);
const checks = [];
const check = (tag, name, ok, info) => { checks.push(!!ok); console.log((ok ? "ok   " : "FAIL ") + "[" + tag + "] " + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 700))); };
const lobbyBtn = (P, re) => P.raw(`(() => { const re = new RegExp(${JSON.stringify(re)}); const b = [...document.querySelectorAll("#lobbyBody button")].find((x) => re.test(x.textContent.trim())); if (!b) return false; b.click(); return true; })()`);
async function join(P, code, fromTitle) {
  if (fromTitle) await P.raw("document.getElementById('friendsBtn').click(); document.getElementById('onlineBtn').click(); 1");
  else await P.raw("document.getElementById('onlineBtn').click()");
  await lobbyBtn(P, "^Join with a code$");
  await P.raw(`document.querySelector("#lobbyBody input").value = ${JSON.stringify(code)}`);
  await lobbyBtn(P, "^Join$");
  await until(() => P.raw("!!(window.__NET && window.__NET.S.accepted)"), 30000, P.label + " accepted");
}
async function picks(pages) {
  for (let k = 0; k < 40; k++) {
    let any = false;
    for (const P of pages) {
      if (!(await P.rs("RS.on && !RS.cu && !RS.cq.length"))) continue;
      const c = await P.J("(() => { const lp = RS.lp; if (!lp || lp.dead) return null; if (lp === g.p) return g.ui === 'pick' && g.choices && g.choices.length ? ['k', 0, g.pickSer | 0] : g.ui === 'shop' ? ['x', 0, 0] : null; const nx = lp.nx || {}; return nx.gpick ? ['k', Math.min(1, nx.gpick.l.length - 1), nx.gpick.n | 0] : nx.shop && !nx.left ? ['x', 0, 0] : null; })()");
      if (c) { any = true; await P.ev(`window.__RS.cq.push(${JSON.stringify(c)})`); }
    }
    /* Testing 1 Round 5: the friend's opening pick reaches its page only after the host's step settles, so a moment with no pick
       offered anywhere is not the end of the picks. This returned on the first such moment, and on a loaded machine the friend
       sometimes never picked (its Inspiration null, and "the friend's hero keeps the build it had" then failed with null before and
       after). Now the picks end once nothing is offered and every seat's hero has its Inspiration, within the same 40 rounds */
    if (!any && (await Promise.all(pages.map((P) => P.J("RS.pls.every((q) => !q || withP(q, () => !!g.insp))")))).every(Boolean)) return true;
    await sleep(400);
  }
  return false;
}
/* a person on each page: walks about and swings, closes the Personnel File if they walk onto its desk */
function walkers(pages) {
  let on = true;
  const loops = pages.map(async (P, k) => {
    let t = 0;
    while (on) {
      try { await P.ev(`(() => { const I = window.__T.input; if (${t} % 6 === 0) { const a = Math.random() * 6.3; I.moveX = Math.cos(a) * 0.6; I.moveY = Math.sin(a) * 0.6; } I.attack = Math.random() < 0.4; if (!document.getElementById('personnel').classList.contains('hidden')) pfClose(); })()`); } catch (e) { /* reloading */ }
      t++; await sleep(90 + k * 13);
    }
    try { await P.ev("Object.assign(window.__T.input, { moveX: 0, moveY: 0, attack: false })"); } catch (e) { /* gone */ }
  });
  return async () => { on = false; await Promise.all(loops); };
}
const health = (P) => P.J("({ on: RS.on, cu: !!RS.cu, f: RS.f, conf: RS.T.conf(), desync: RS.desync | 0, err: RS.err || '', drop: RS.dropF.map(x => x === Infinity ? 'in' : 'out').join(','), me: RS.me, sid: RS.sid, cuMs: RS.cuMs | 0 })");
const BACK = "RS.on && RS.me === 1 && !RS.cu && !RS.rjGo && RS.dropF[1] === Infinity && g.ps.indexOf(RS.pls[1]) >= 0 && !RS.pls[1].dead";
/* every hero's place, health and build at one step both browsers play (read-only, written by a scripted step) */
const SNAP = "window.__X = JSON.stringify(window.__RS.pls.map((q, i) => q ? withP(q, () => [i, q.dead ? 1 : 0, g.ps.indexOf(q) >= 0 ? 1 : 0, +q.x.toFixed(4), +q.z.toFixed(4), Math.round(q.hp * 100), JSON.stringify(g.bl), JSON.stringify(g.charms), g.insp || '']) : null));";
async function snapshot(pages) {
  const F = Math.ceil((Math.max(...(await Promise.all(pages.map((P) => P.rs("RS.f"))))) + 90) / 4) * 4;
  for (const P of pages) await P.ev(`(() => { const A = window.__RB.atF = window.__RB.atF || {}, prev = A[${F}]; A[${F}] = () => { if (prev) prev(); ${SNAP} }; })()`);
  await until(async () => (await Promise.all(pages.map((P) => P.rs("Math.min(RS.f, RS.T.conf())")))).every((f) => f > F + 4), 60000, "snapshot step settled");
  return Promise.all(pages.map((P) => P.raw("window.__X || ''")));
}

/* a scripted step at step F on a page (the same code on every page, so every replay plays it) */
const hook = (P, F, H) => P.ev(`(() => { const A = window.__RB.atF = window.__RB.atF || {}, prev = A[${F}]; A[${F}] = () => { if (prev) prev(); ${H} }; })()`);
async function settle(pages, extra) {
  const F = Math.max(...(await Promise.all(pages.map((P) => P.rs("RS.f"))))) + extra;
  await until(async () => (await Promise.all(pages.map((P) => P.rs("Math.min(RS.f, RS.T.conf())")))).every((f) => f > F), 60000, "steps settled");
}
const STOCK = "(() => { const q = RS.lp; return q && q.nx && q.nx.shop && q.nx.stock ? withP(q, () => q.nx.stock.map((it, i) => it ? [i, it.id, itemCost(it), it.t] : null).filter(Boolean)) : null; })()";
const own = (P, pick) => P.J(`withP(RS.pls[1], () => ({ gold: g.gold, owned: stockOwned(${JSON.stringify({ t: pick[3], id: pick[1] })}) || !!(g.bl && g.bl[${JSON.stringify(pick[1])}]) }))`);
async function buyOnce(pages) {
  const [A, B] = pages;
  const H = "{ const q = window.__RS.pls[1]; q.x = STALL.x; q.z = STALL.z; q.vx = q.vz = 0; withP(q, () => { g.gold += 500; }); }";
  const F = Math.ceil((Math.max(...(await Promise.all(pages.map((P) => P.rs("RS.f"))))) + 90) / 4) * 4;
  for (const P of pages) await hook(P, F, H);
  await until(async () => (await Promise.all(pages.map((P) => P.rs("Math.min(RS.f, RS.T.conf())")))).every((f) => f > F + 30), 60000, "the friend at the shop");
  const stock = await B.J(STOCK);
  if (!stock || !stock.length) return { F, H, ok: false, stock };
  const pick = stock.find((x) => x[3] !== "charm") || stock[0], cmd = ["b", pick[0], pick[1]];
  const gold0 = await A.J("withP(RS.pls[1], () => g.gold)");
  await B.ev(`window.__RS.cq.push(${JSON.stringify(cmd)})`);
  await settle(pages, 50);
  const o1 = await Promise.all(pages.map((P) => own(P, pick)));
  return { F, H, cmd, pick, gold0, o1, ok: o1.every((o) => o.owned && o.gold === gold0 - pick[2]) && JSON.stringify(o1[0]) === JSON.stringify(o1[1]) };
}
/* back at the shop after the rejoin (a new scripted step, on both pages) */
async function hook2(pages, H) {
  const F = Math.ceil((Math.max(...(await Promise.all(pages.map((P) => P.rs("RS.f"))))) + 90) / 4) * 4;
  const H2 = H.replace("withP(q, () => { g.gold += 500; });", "");
  for (const P of pages) await hook(P, F, H2);
  await until(async () => (await Promise.all(pages.map((P) => P.rs("Math.min(RS.f, RS.T.conf())")))).every((f) => f > F + 30), 60000, "the friend back at the shop");
}

async function runCase(kind, round, url) {
  const tag = kind + (ROUNDS > 1 ? "#" + round : "");
  const A = await client("host-" + tag, url, NETSHIM), B = await client("friend-" + tag, url, NETSHIM);
  try {
    await A.raw("document.getElementById('onlineBtn').click()");
    await lobbyBtn(A, "^Host a game$");
    await until(() => A.raw("window.__NET.S.st === 'host' && !!window.__NET.S.code"), 30000, "room code");
    for (let i = 0; i < 6 && !(await A.raw("/Match: Co-op/.test(document.getElementById('lobbyBody').textContent)")); i++) await A.raw("document.getElementById('mwPickBtn').click()");
    const code = await A.raw("window.__NET.S.code");
    await join(B, code);
    await until(() => A.raw("window.__NET.S.gs.filter(Boolean).length === 1"), 30000, "host sees the friend");
    await A.raw("window.__RB.seed = " + (1700 + round));
    await lobbyBtn(A, "^Start Level 1");
    await until(async () => (await A.rs("RS.on && RS.n === 2")) && (await B.rs("RS.on && RS.n === 2")), 30000, "run on");
    await picks([A, B]);
    let stop = walkers([A, B]);
    await sleep(10000);
    await stop();
    /* reload case, Audit 2 07.113: before the reload the friend buys one shop item with their own command (a scripted step puts them on
       the shop mat with gold; the reloaded page gets the same scripted step, so its replay matches) */
    let shop = null;
    if (kind === "reload") shop = await buyOnce([A, B]);
    const sid = await A.rs("RS.sid"), b0 = await A.J("withP(RS.pls[1], () => [JSON.stringify(g.insp || null), JSON.stringify(g.bl), JSON.stringify(g.charms)])");
    if (kind === "reload") {
      await B.reload();
      await sleep(1500);
      if (shop) await hook(B, shop.F, shop.H);
      await join(B, code);
    } else {
      const secs = kind === "cut12" ? 12 : 9;
      await B.raw("Object.assign(window.__net, { down: true, deaf: true })");
      await sleep(secs * 1000);
      await B.raw("Object.assign(window.__net, { down: false, deaf: false })");
      await until(() => A.rs("RS.dropF[1] < Infinity || RS.dropF[1] === Infinity && !!RS.rjLog"), 20000, "the host lets the friend go");
      await sleep(3000);
      const inRoom = await B.raw("!!(window.__NET && window.__NET.S.accepted && window.__NET.S.rm)");
      if (kind === "cut12") check(tag, "after the 12 s cut the friend's page has left the room (its host went quiet for over 10 s)", !inRoom, { inRoom });
      if (!inRoom) { await B.ev("(toMenu && g.mode === 'play' && toMenu(), 1)").catch(() => null); await sleep(800); await join(B, code, true); }
      else if (kind === "cut9") check(tag, "after the 9 s cut the friend's page is still in the room, and nobody pressed Join", true);
    }
    const t0 = Date.now();
    let back = false;
    try { back = await until(async () => (await B.rs(BACK)) && (await A.rs("RS.dropF[1] === Infinity && g.ps.indexOf(RS.pls[1]) >= 0 && !RS.pls[1].dead")), 60000, "the friend's hero back on both pages"); } catch (e) { back = false; }
    const hA = await health(A), hB = await health(B);
    check(tag, "the friend is back in the same run as the same seat, with their own hero on both pages (" + ((Date.now() - t0) / 1000).toFixed(1) + " s; replay " + hB.cuMs + " ms)", back && hB.sid === sid && hB.me === 1, { hA, hB });
    stop = walkers([A, B]);
    await sleep(6000);
    await stop();
    const X = await snapshot([A, B]);
    const b1 = await A.J("withP(RS.pls[1], () => [JSON.stringify(g.insp || null), JSON.stringify(g.bl), JSON.stringify(g.charms)])");
    check(tag, "the friend's hero keeps the build it had", JSON.stringify(b1) === JSON.stringify(b0) && b1[0] !== "null", { b0, b1 });
    check(tag, "both browsers agree on every hero's place, health and build at one step", X[0] && X[0] === X[1] && JSON.parse(X[0])[1][2] === 1, X);
    if (shop) {
      check(tag, "07.113: before the reload the friend's purchase landed once, the same in both browsers", shop.ok, shop);
      await hook2([A, B], shop.H);
      const g1 = await A.J("withP(RS.pls[1], () => g.gold)");
      await B.ev(`window.__RS.cq.push(${JSON.stringify(shop.cmd)})`);
      await settle([A, B], 50);
      const o2 = await Promise.all([A, B].map((P) => own(P, shop.pick)));
      check(tag, "07.113: after the reload the same purchase command sent again buys nothing more, in both browsers", o2.every((o) => o.owned && o.gold === g1), { o2, g1 });
      const stock2 = await B.J(STOCK);
      const pick2 = stock2 && stock2.find((x) => x[1] !== shop.pick[1] && x[2] <= g1);
      if (pick2) {
        await B.ev(`window.__RS.cq.push(${JSON.stringify(["b", pick2[0], pick2[1]])})`);
        await settle([A, B], 50);
        const g3 = await Promise.all([A, B].map((P) => P.J("withP(RS.pls[1], () => g.gold)")));
        check(tag, "07.113: a new purchase after the reload is charged once, in both browsers", g3.every((x) => x === g1 - pick2[2]), { g3, g1, pick2 });
      } else check(tag, "07.113: the friend's shop still offers an item after the reload", false, stock2);
    }
    const h1 = [await health(A), await health(B)];
    await sleep(2000);
    const h2 = [await health(A), await health(B)];
    check(tag, "neither browser is out of step or in error, both keep moving, nobody dropped", h2.every((h, i) => !h.desync && !h.err && h.on && h.drop === "in,in" && h.f > h1[i].f + 30), { h1, h2 });
  } catch (e) {
    check(tag, "case ran to the end", false, String(e && e.message || e));
  } finally { A.close(); B.close(); }
}

(async () => {
  const { url } = await setup(BUILD);
  for (const kind of CASES) for (let r = 0; r < ROUNDS; r++) await runCase(kind, r, url);
  const bad = checks.filter((c) => !c).length;
  console.log(bad ? bad + " of " + checks.length + " checks FAILED" : "ALL OK (" + checks.length + " checks)");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
