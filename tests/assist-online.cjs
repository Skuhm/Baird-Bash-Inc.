// Family co-op over the network (accessibility acceptance A02 and A17): two whole game pages with delay and loss between them, each with its
// own help, sharing the host's rules, then the same with two bots in the empty seats. Real presses drive both; knockouts are forced so that
// rescues, shelter, riding and retries all happen. Fails on any fingerprint that differs, or any write to the shared game outside its step.
// Usage: NODE_PATH=<jsdom, three@0.128, peer> node tests/assist-online.cjs   (ONLY=two,four  SECS=25)
"use strict";
const path = require("path");
const { useProfile, sleep, until } = require("./net-lab.cjs");
const { room, script, calm, picks, watch, writes, firstDiff } = require("./coop-kit.cjs");
const { host, join, lobbyBtn, rs, J } = require("./mw-lab.cjs");
const FILE = process.env.BUILD || path.join(__dirname, "..", "index.html"), ONLY = (process.env.ONLY || "two,swap,four").split(","), SECS = +(process.env.SECS || 25);
const res = []; const check = (n, ok, info) => { res.push(!!ok); console.log((ok ? "ok   " : "FAIL ") + n + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 900))); };
const mine = (P, o) => P.ev(`(() => { AXL.save.cur = AssistRules.clean(Object.assign(${o.p ? `AssistRules.preset('${o.p}')` : "{}"}, ${JSON.stringify(o)})); axApplyMine(); return 1; })()`);
/* a player: walks at random, presses now and then, and uses the family buttons */
function play(P, k) {
  let on = true, t = 0; const run = (async () => { while (on) { const I = P.w.__T.input, r = Math.random; if (t % 5 === 0) { const a = r() * 6.3; I.moveX = Math.cos(a) * 0.8; I.moveY = Math.sin(a) * 0.8; } I.attack = r() < 0.4;
    if (t % 6 === k) try { P.ev(`(() => { const O = [AXO.shel, AXO.spirit, AXO.ride, AXO.answer, AXO.hand, AXO.pull, AXO.tele, AXO.guard, AXO.help, AXO.shield, AXO.gift], o = O[Math.floor(Math.random() * O.length)]; axSend(o, o === AXO.gift ? 90 : o === AXO.spirit ? Math.floor(Math.random() * 6) : Math.random() < 0.7 ? 1 : 0); axDraw(performance.now() / 1000); if (g.ui === 'pick') choose(0); if (g.ui === 'shop') leaveShop(); return 0; })()`); } catch (e) { /* between screens */ }
    t++; await sleep(55 + k * 9); } })();
  return async () => { on = false; await run; };
}
const KO = (s) => `{ const q = g.ps[${s}]; if (q && !q.dead && !q.down) { q.iframe = 0; q.dashI = 0; q.hp = 1; withP(q, () => hurtPlayer(9, q.x + 1, q.z, false, q)); } }`;
const START = (z) => `{ g.ui = null; g.areaPlan = [0, 1, 2]; g.areaLen = 3; g.areaStep = 0; enterArea('${z}', 0); g.countT = 0; }`;
const PROF = {}, slow = (tag) => { PROF[tag] = useProfile([tag + "-host", tag + "-guest"], { lat: 70, jitter: 15, loss: 0.02 }, tag); };
async function drive(pages, tag, n) {
  // Capture both peers on the same simulation frame. A random knockout alone cannot prove riding or retry.
  await picks(pages);
  await script(pages, START("bullet") + `{
    wgLapse();
    const [a,b] = g.ps;
    b.x = a.x + .7; b.z = a.z;
    axCmd(b, AXO.bud, voteId(a), false);
    axCmd(b, AXO.ride, 1, false);
    axCmd(a, AXO.answer, 1, true);
    const riding = b.rideOn === a && a.rider === b, before = g.axTries | 0;
    const gold = g.ps.map(walletOf).join();
    ${KO(0)}
    const rescued = !!a.ln && !b.rideOn && !a.rider;
    ${Array.from({length: J(pages[0], "g.ps.length") - 1}, (_,i) => KO(i + 1)).join(" ")}
    // Inspect on the same recovery frame, before bots can earn any new coins.
    const probe = window.__familyProbe = { riding, rescued, before, gold };
    window.__RB.atF[window.__RS.simF + 40] = () => {
      probe.after = g.axTries | 0;
      probe.play = g.mode === 'play' && !g.axGo;
      probe.clear = g.ps.every(q => !q.ln && !q.down && !q.rideOn && !q.rider && q.hp > 0);
      probe.paid = g.ps.map(walletOf).join();
    };
  }`, "carry, fall and wipe");
  await calm(pages, 75);
  const probe = pages.map(P => J(P, "window.__familyProbe"));
  console.log(tag, "forced recovery", JSON.stringify(probe));
  check(tag + ": ride, carrier lantern and safe release on both pages", probe.every(v=>v.riding && v.rescued), probe);
  check(tag + ": a wipe restores every seat and wallet exactly once", probe.every(v=>v.play && v.clear && v.after===v.before+1 && v.gold===v.paid), probe);
  const stats = { ln: 0, ride: 0, tries: 0 };
  for (const z of (process.env.ZONES || "bullet,vault,crawl").split(",").slice(0, n || 3)) {
    await picks(pages); await script(pages, z === "crawl" ? "{ g.ui = null; startCrawl(4); }" : START(z), "into " + z);
    const stop = pages.map(play), t0 = Date.now();
    while (Date.now() - t0 < (SECS / 3) * 1000) { await sleep(1200); await script(pages, KO(Math.random() < 0.5 ? 0 : 1), "a knockout"); const s = J(pages[0], "({ ln: g.ps.some(q => q.ln), ride: g.ps.some(q => q.rideOn), tries: g.axTries | 0 })"); stats.ln += s.ln; stats.ride += s.ride; stats.tries = Math.max(stats.tries, s.tries); if (J(pages[0], "g.mode") !== "play") break; }
    for (const s of stop) await s();
  }
  await calm(pages, 60);
  check(tag + ": random-play knockouts produced lanterns", stats.ln > 0, stats);
  const d = pages.map((P) => rs(P, "RS.desync | 0")), er = pages.map((P) => rs(P, "RS.err || ''")), w = pages.map(writes);
  const diff = firstDiff(pages);
  console.log(tag, JSON.stringify({ stats, diff, d, er, gaps: w.map(x=>x.gaps) }));
  check(tag + ": all sampled settled steps agree", diff.steps > 0 && !diff.differ && d.every((x) => !x) && er.every((x) => !x), { d, er, diff });
  check(tag + ": nothing outside the game step writes to the shared game", w.every((x) => x.gaps > 0 && !x.list.length), w.map((x) => x.list.slice(0, 2)));
  const seats = pages.map((P) => J(P, "g.ps.map(voteId).sort().join()")); check(tag + ": every seat is there once on both", seats[0] === (tag === "four" ? "0,1,2,3" : "0,1") && new Set(seats).size === 1 && new Set(seats[0].split(",")).size === seats[0].split(",").length, seats);
  check(tag + ": no page errors", pages.every((P) => !P.errors.length), pages.map((P) => P.errors.slice(0, 1)));
  const rep = PROF[tag].report(); check(tag + ": the slow, lossy link was in force", rep && rep.ok !== false, rep);
}
async function rules(pages, i) { pages[0].ev("AXL.save.party = AssistRules.party({ rec: AssistRules.REC_IDS.indexOf('" + (i || "family") + "'), pace: 1 }); axApplyMine(); 1"); await until(() => pages.every((P) => J(P, "g.axR && g.axR.id") === (i || "family")), 20000, "group rules on both"); }
(async () => {
  try {
    for (const [k, A, B] of [["two", { p: "standard" }, { p: "full", inp: 1 }], ["swap", { p: "full" }, { p: "standard" }]]) {
      if (ONLY.indexOf(k) < 0) continue;
      slow(k); const pages = await room(FILE, [k + "-host", k + "-guest"], { seed: 1022 }); mine(pages[0], A); mine(pages[1], B); await rules(pages); await sleep(1500);
      const s = pages.map((P) => J(P, "RS.pls.map(q => q.axS || '')".replace("RS.", "window.__RS."))); check(k + ": each player's own help reaches the game on both pages, and only theirs", JSON.stringify(s[0]) === JSON.stringify(s[1]) && !s[0][A.p === "standard" ? 0 : 1] && !!s[0][A.p === "standard" ? 1 : 0], s);
      const c = pages.map((P) => J(P, "AssistRules.presetOf(AXL.save.cur)")); check(k + ": nobody's settings changed anyone else's", c[0] === A.p && (B.inp || c[1] === B.p), c);
      await drive(pages, k); pages.forEach((P) => P.close());
    }
    if (ONLY.indexOf("four") >= 0) {
      slow("four"); const H = await host(FILE, "four-host"); for (let i = 0; i < 6 && !/Match: Co-op/.test(H.ev("document.getElementById('lobbyBody').textContent")); i++) H.ev("document.getElementById('mwPickBtn').click()");
      const G = await join(FILE, "four-guest", H.ev("window.__NET.S.code")), pages = [H, G]; await until(() => H.ev("window.__NET.S.gs.filter(Boolean).length") === 1, 30000, "seated");
      [...H.w.document.querySelectorAll("#lobbyBody button")].find((b) => b.textContent.trim() === "Bots fill empty seats: off").click(); lobbyBtn(H, /^Start Level 1/); await until(() => pages.every((P) => rs(P, "RS.on") && J(P, "g.ps.length") === 4), 30000, "four seats");
      for (const P of pages) P.ev("(() => { const RS = window.__RS; RS.hashEvery = 120; RS.dbg = 1e9; return 1; })()");
      pages.forEach(watch); mine(H, { p: "guided" }); mine(G, { p: "full", inp: 2 }); await rules(pages); await drive(pages, "four", 2); pages.forEach((P) => P.close());
    }
  } catch (e) { check("ran", false, String(e.stack || e).slice(0, 700)); }
  const bad = res.filter((x) => !x).length; console.log(bad ? bad + " FAILED of " + res.length : "ALL OK " + res.length); process.exit(bad ? 1 : 0);
})();
