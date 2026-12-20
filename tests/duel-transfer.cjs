/* Audit 3 A3-10: a Duel transfer compared at the same moment on both sides. The game notes a hero's transfer as it leaves (mwSend: the
   payload made at that step) and as it is put down on arrival (mwArrive, right after mwPut, before any step of the new run touches it):
   RS.T.xfer. Here, in the match lab (one jsdom page plays both runs), P1 visits P2's run on a Visitor Pass and retreats home under each
   condition, and the arrival must equal the departure exactly: health, statuses (burn and shock with the amount they carry), wallet and
   bag. Afterwards, with no test aid touching health, every change of P1's health in the next 150 steps is matched to its cause, step by
   step: a burn or shock tick (its timer wrapped; the carried amount landing through the game's hero damage rule, which rounds it and takes
   at least 1, as it does in the run the status came from) or a hit (its invulnerability restarted); anything else is reported as
   unexplained.
     none     no status; P1 hurt for 37 on the visit
     burn     a burn put on P1 by P2 in P2's run (its owner stays behind: the burn travels with the amount P2's build gives it)
     shock    a shock put on P1 by P2
     expired  a burn whose owner had already gone (no owner, its carried amount only)
     delay    no status; P2's presses held back around the retreat and then sent different from the prediction, so the steps of the
              departure and the arrival are played again (the notes must hold the final play, and still match)
   Run: NODE_PATH=<jsdom, three@0.128.0> [BUILD=<index.html>] [CASES=none,burn] node tests/duel-transfer.cjs */
"use strict";
const { lab, AID } = require("./lab-kit.cjs");
const CASES = (process.env.CASES || "none,burn,shock,expired,delay").split(",");
const checks = [];
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 1800))); };
const ST = (c) => ({
  none: "me.hp = Math.max(1, me.hp - 37);",
  burn: "me.hp = Math.max(1, me.hp - 20); me.burn = 1; me.burnT = 4; me.burnTick = 0.37; me.burnOwner = d; delete me.burnD;",
  shock: "me.hp = Math.max(1, me.hp - 20); me.shock = 1; me.shockT = 4; me.shockTick = 0.29; me.shockOwner = d; delete me.shockD;",
  expired: "me.hp = Math.max(1, me.hp - 20); me.burn = 1; me.burnT = 3; me.burnTick = 0.33; me.burnOwner = null; me.burnD = 3;",
  delay: "me.hp = Math.max(1, me.hp - 37);",
})[c];

(async () => {
  for (const c of CASES) {
    const { P, L, J } = await lab("duel", 2, { seed: 1022 });
    try {
      L("L.step(20)"); L("L.clearUi()");
      L(`(${AID.gold(0, 100)}, ${AID.gold(1, 100)}, ${AID.sturdy(0, 0)}, ${AID.sturdy(1, 1)}, L.reach(L.f2()))`);   // before the visit: recorded aids
      L(`(${AID.shop(0)}, ${AID.shop(1)}, L.reach(L.f2()))`);
      L("L.cmd(0, ['T', 0, 0]), L.step(6)");
      L("L.clearUi()");
      L(`(${AID.fight(0, "vault")}, ${AID.fight(1, "swarm")}, L.reach(L.f2()), L.step(60), L.settle())`);
      L("L.cmd(0, ['V', 1, 0])");
      const inRun = L("L.until(() => RS.wid === 1 && !!L.hero(0) && !RS.lp.mwOut, 400)");
      /* the condition, made inside P2's run at a step (so a replay makes it again) */
      L(`L.at(1, () => { const me = L.hero(0), d = L.hero(1); ${ST(c)} }), L.step(4)`);
      /* the trace of P1 in their home run, one entry per step before the step plays, from now on (no aid touches health from here) */
      J(`(() => { const A = window.__RB.atF = window.__RB.atF || {}; window.__tr = new Map();
        for (let f = RS.f + 1; f < RS.f + 700; f++) { const prev = A[f], fr = f; A[f] = () => { if (prev) prev(); if ((g.mwW | 0) !== 0) return; const q = g.ps.find(h => h.seat === 0);
          if (q) window.__tr.set(fr, [q.hp, q.iframe || 0, q.burn || 0, q.burnTick || 0, q.burnT || 0, q.shock || 0, q.shockTick || 0, q.shockT || 0, q.burnD, q.shockD, !!q.mwOut, !!q.dead]); }; } return 1; })()`);
      if (c === "delay") {
        /* P2's presses for the next steps held back while P1 retreats, then sent pressing right (the prediction was nothing pressed) */
        J(`(() => { const T = RS.T; L.cmd(0, ['R', 0, 0]); const k0 = RS.known[1];
          for (let i = 0; i < 14; i++) T.frame(L.t += 1000 / 60);
          while (RS.known[1] < RS.known[0] + 1) T.feed(1, RS.known[1] >= k0 + 2 ? { mx: 1, mz: 0 } : null);
          for (let i = 0; i < 4; i++) { while (RS.known[1] < RS.known[0] + 1) T.feed(1, { mx: 1, mz: 0 }); T.frame(L.t += 1000 / 60); }
          return 1; })()`);
      } else L("L.cmd(0, ['R', 0, 0])");
      const home = L("L.until(() => RS.wid === 0 && !RS.lp.mwOut, 400)");
      L("L.step(150), L.settle()");
      const notes = J("RS.T.xfer()");
      const sends = notes.filter((n) => n.ph === "send" && n.seat === 0 && n.from === 1 && n.to === 0);
      const arrs = notes.filter((n) => n.ph === "arrive" && n.seat === 0 && n.from === 1 && n.to === 0);
      const s = sends[sends.length - 1], a = arrs.find((x) => s && x.f === s.f + 1);
      const rolls = J("RS.rolls | 0");
      const keys = ["burn", "burnT", "burnTick", "burnD", "shock", "shockT", "shockTick", "shockD"];
      const stSame = s && a && keys.every((k) => JSON.stringify(s.st[k]) === JSON.stringify(a.st[k]));
      const ownersHome = a && !a.st.burnOwner && !a.st.shockOwner;
      check(`A3-10 ${c}: P1 visits P2's run and retreats; the arrival, noted right after it is put down at home, equals the departure exactly: health ${s && s.hp} -> ${a && a.hp}, statuses (burn and shock with their carried amounts) the same, owners left behind, wallet and bag the same, one step apart`,
        inRun && home && s && a && a.hp === s.hp && stSame && ownersHome && a.gold === s.gold && a.bag === s.bag && (c !== "burn" || a.st.burn > 0 && a.st.burnD > 0) && (c !== "shock" || a.st.shock > 0 && a.st.shockD > 0) && (c !== "expired" || a.st.burnD === 3),
        { s, a, sends: sends.length, arrs: arrs.length });
      if (c === "delay") check("A3-10 delay: the steps around the retreat were played again (the late presses differed from the prediction), and the notes hold one departure and one arrival for it", rolls > 0 && sends.length === 1 && arrs.length === 1, { rolls, sends, arrs });
      /* every later change of P1's health, step by step, matched to a tick or a hit */
      const tr = J("[...window.__tr.entries()]").filter(([fr]) => a && fr > a.f).sort((x, y) => x[0] - y[0]);
      /* a status tick lands through the game's hero damage rule (pvpHurt): the carried amount times what this hero takes, rounded, at least 1 */
      const m = J("withP(g.ps.find(h => h.seat === 0), () => takeMul2() * (lv('glass') ? 1.25 : 1))");
      const landed = (x) => (x === undefined ? NaN : Math.max(1, Math.round(x * m)));
      const un = [], seen = { burn: 0, shock: 0, hit: 0 };
      let prev = a ? [a.hp, 0, a.st.burn || 0, a.st.burnTick || 0, a.st.burnT || 0, a.st.shock || 0, a.st.shockTick || 0, a.st.shockT || 0, a.st.burnD, a.st.shockD] : null;
      for (const [fr, cur] of tr) {
        if (!prev) break;
        if (cur[10] || cur[11]) break;   // left or fell: the window ends
        const d = Math.round((cur[0] - prev[0]) * 1000) / 1000;
        if (d !== 0) {
          const burnT = prev[2] > 0 && cur[3] > prev[3] + 1e-9, shockT = prev[5] > 0 && cur[6] > prev[6] + 1e-9, hit = cur[1] > prev[1] + 1e-9;
          const ticks = (burnT ? landed(prev[8]) : 0) + (shockT ? landed(prev[9]) : 0);
          if (hit) seen.hit++;
          else if ((burnT || shockT) && Math.abs(-d - ticks) < 1e-6) { if (burnT) seen.burn++; if (shockT) seen.shock++; }
          else un.push({ fr, d, prev: prev.slice(0, 8), cur: cur.slice(0, 8), burnT, shockT, ticks });
        }
        prev = cur;
      }
      check(`A3-10 ${c}: over the ${tr.length} steps after arrival (no aid on health), every change of P1's health is a burn or shock tick of the carried amount (as it lands) or a hit: ${seen.burn} burn ticks, ${seen.shock} shock ticks, ${seen.hit} hits, nothing unexplained`,
        tr.length > 100 && un.length === 0 && (c !== "burn" && c !== "expired" || seen.burn > 0) && (c !== "shock" || seen.shock > 0), { un: un.slice(0, 6), seen, n: tr.length });
    } catch (e) { check(`A3-10 ${c} (could not run: ${String(e).slice(0, 300)})`, false); }
    finally { P.close(); }
  }
  const pass = checks.filter(Boolean).length;
  console.log(pass === checks.length ? "ALL PASS " + pass + "/" + checks.length : "FAILED " + pass + "/" + checks.length);
  process.exit(pass === checks.length ? 0 : 1);
})();
