// The single-page match lab shared by tests/invasions.cjs and tests/group-modes.cjs (moved here from invasions.cjs, Task 3).
// One copy of index.html in jsdom runs a whole match by itself: every run is the real campaign run, and the other seats are
// played by the test, which feeds their presses and commands step by step (RS.T.lab). Nothing goes online, so it is quick.
// lab("coop", n) starts ordinary co-op (one shared run, no match); any other mode starts a campaign PvP match.
"use strict";
const path = require("path");
const { makePage } = require("./net-lab.cjs");
const file = process.env.BUILD || path.join(__dirname, "..", "index.html");
/* the lab: helpers that live inside the page */
const LAB = `window.__L = (() => {
  const RS = window.__RS, T = RS.T, MW = T.mw, RB = window.__RB;
  const L = { t: 1000, q: [[], [], [], []], ctl: [] };
  /* Audit 3 A3-14: the match bar is drawn on the lab's clock. The lab plays frames at L.t, but a forced draw (RS.T.hud, or a press on the
     bar) stamps the real page clock (performance.now), which runs ahead of L.t by however long the setup took; every frame after it then
     looked too soon to draw, and the bar kept old text. A draw stamped ahead of the lab's clock counts as drawn now on it */
  L.hudClock = () => { if (MW && MW.hudAt > L.t) MW.hudAt = L.t; };
  L.step = (n) => {
    for (let i = 0; i < (n || 1); i++) {
      for (let p = 1; p < RS.n; p++) while (RS.known[p] < RS.known[0] + 1) T.feed(p, L.ctl[p] || null, L.q[p].splice(0, 4));
      L.hudClock();
      T.frame(L.t += 1000 / 60);
      if (RS.err) throw Error('game error: ' + RS.err);
    }
  };
  L.cmd = (p, c) => { if (p === RS.me) RS.cq.push(c); else L.q[p].push(c); };
  L.until = (fn, max) => { for (let i = 0; i < (max || 600); i++) { if (fn()) return true; L.step(1); } return !!fn(); };
  /* run code inside run w at the next step every copy of that run plays (the same on every replay) */
  L.at = (w, fn) => {
    const f = RS.f + 2, A = (RB.atF = RB.atF || {}), prev = A[f];
    A[f] = () => { if (prev) prev(); if ((g.mwW | 0) === w) fn(); };   /* ordinary co-op has one run, number 0 */
    return f;
  };
  /* step until every run has played step f for good */
  L.f2 = () => RS.f + 2;
  L.reach = (f) => L.until(() => (!RS.mw || MW.ok > f + 1) && RS.f > f + 1, 400);
  L.read = (w, fn) => T.peek(w, fn);
  /* a hero's seat: in a match it is written on the hero; in ordinary co-op it is their place in RS.pls */
  L.seat = (q) => RS.mw ? q.seat : RS.pls.indexOf(q);
  L.hero = (s) => RS.mw ? g.ps.find(q => q.seat === s) || null : RS.pls[s] || null;
  L.worldOf = (s) => T.mwWho()[s].w;
  /* settle: the runs this page only follows have played up to now */
  L.settle = () => L.until(() => !RS.mw || MW.ok >= RS.f - 8, 200);
  /* every hero still on an opening pick or a reward takes the first card; anyone in a shop walks out */
  L.clearUi = () => {
    for (let k = 0; k < 60; k++) {
      let any = false;
      for (const W of (RS.mw ? MW.ws : [{ i: 0 }])) {
        if (W.fin) continue;
        const todo = L.read(W.i, () => {
          const out = [];
          for (const q of g.ps) {
            const s = L.seat(q);
            if (!(s >= 0) || q.mwOut || q.dead) continue;
            if (q === g.p) { if (g.ui === 'pick' && g.choices) out.push([s, ['k', 0, g.pickSer | 0]]); else if (g.ui === 'shop') out.push([s, ['x', 0, 0]]); }
            else if (q.nx && q.nx.gpick) out.push([s, ['k', 0, q.nx.gpick.n | 0]]);
            else if (q.nx && q.nx.shop && !q.nx.left) out.push([s, ['x', 0, 0]]);
          }
          return out;
        });
        for (const [s, c] of todo) { any = true; L.cmd(s, c); }
      }
      if (!any) return true;
      L.step(12); L.settle();
    }
    return false;
  };
  /* who sits where: [seat, hp, bag, ticket, mark, ignored by monsters] for every hero standing in run w */
  L.heroes = (w) => L.read(w, () => g.ps.filter(q => q.seat >= 0 && !q.dead && !q.mwOut).map(q => [q.seat, Math.round(q.hp), (q.mwBag || []).join(''), q.mwT, q.mwG, !!q.mpIg]));
  L.hud = () => (document.getElementById('mwHud') || { textContent: '' }).textContent;
  L.btns = () => { const r = T.hud(); L.hudClock(); return r || [...document.querySelectorAll('#mwHud button, #mwShop button')].map(b => [b.getAttribute('data-c') || '', b.disabled, b.textContent]); };
  return L;
})(); 'ok'`;

async function lab(m, n, o) {
  const P = await makePage(file, "lab-" + m);
  const ev = (c) => P.ev(c);
  /* LAB_SLOW=<ms>: the page's real clock as after a setup that slow (A3-14's control: the lab must not depend on how long setup took) */
  if (+process.env.LAB_SLOW > 0) ev(`(() => { const p = window.performance, pn = p.now.bind(p), d = ${+process.env.LAB_SLOW}; p.now = () => pn() + d; return 1; })()`);
  ev(`window.__RS.T.lab(${JSON.stringify(m)}, ${n}, ${JSON.stringify(o || {})})`);
  ev(LAB);
  const L = (c) => ev(`(() => { const L = window.__L, RS = window.__RS, MW = RS.T.mw; return ${c}; })()`);
  const J = (c) => JSON.parse(ev(`JSON.stringify((() => { const L = window.__L, RS = window.__RS, MW = RS.T.mw; return ${c}; })())`));
  return { P, ev, L, J };
}
/* test aids, run inside a run: a full wallet, a fight to be in, defenders the monsters cannot finish off */
const AID = {
  /* every aid below is scheduled for the same next step; L.reach(L.f2()) waits until all runs have played it */
  gold: (w, n) => `L.at(${w}, () => { g.gold = ${n}; })`,
  shop: (w) => `L.at(${w}, () => { if (!g.ui) openShop(); })`,
  fight: (w, zone) => `L.at(${w}, () => { g.ui = null; enterArea(${JSON.stringify(zone)}, 0); g.countT = 0; })`,
  sturdy: (w, s) => `L.at(${w}, () => { for (const q of g.ps) if (L.seat(q) === ${s}) { q.maxHp = q.hp = 5000; } })`,
};

module.exports = { LAB, lab, AID };
