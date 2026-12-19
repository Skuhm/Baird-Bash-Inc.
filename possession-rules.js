'use strict';
// Possession (MULTIPLAYER.md, "Required modes"): one hero and up to three spirits in one running campaign dungeon.
// Spirits take control of eligible live foes. The role rules below are pure, so the same answers come out on every
// phone that runs the shared dungeon; index.html carries a copy of this module.
//   - A rival's killing blow makes that rival the hero; the former hero returns to the spirit pool.
//   - A hero who falls to the dungeon itself (an ordinary foe, a trap, a pit, a failed room) is an uncredited death:
//     the spirit who did the most damage to that hero during this life takes over; with none, the next seat in turn.
//   - A disconnected player leaves the pool. If the hero disconnects, the role passes as an uncredited death.
//   - Victory goes to the hero when the dungeon objective is met (the chosen number of bosses confirmed defeated; the
//     Chairman counts as one), or, with the hero-time goal, to the first player who has been the hero for the chosen
//     number of seconds. If only one player is left connected, that player wins.
//   - When the campaign run ends (won or lost) before either goal is met, the match still ends once: the connected player
//     with the most hero time wins; a tie goes to the hero of that moment, then to the next seat in turn after the hero.
//     (Tie handling was left open in MULTIPLAYER.md; this is the implementation default, Audit 2 04.27.)
const PossessionRules = (() => {
  const GOALS = ['zones', 'time'];
  /* who can take the hero role now */
  function pool(s) { const out = []; for (let i = 0; i < s.n; i++) if (i !== s.hero && !s.out[i]) out.push(i); return out; }
  /* seats in turn after the hero: hero+1, hero+2, ... */
  function turn(s, list) { return list.slice().sort((a, b) => ((a - s.hero + s.n) % s.n) - ((b - s.hero + s.n) % s.n)); }
  /* the hero went down this step: who plays the hero next, and why */
  function next(s, by) {
    const list = turn(s, pool(s));
    if (!list.length) return { hero: s.out[s.hero] ? -1 : s.hero, how: 'none' };
    if (Number.isInteger(by) && list.indexOf(by) >= 0) return { hero: by, how: 'blow' };
    let best = -1, bd = 0;
    for (const i of list) { const d = +s.dmg[i] || 0; if (d > bd) { bd = d; best = i; } }
    if (best >= 0) return { hero: best, how: 'assist' };
    return { hero: list[0], how: 'turn' };
  }
  /* a foe a spirit may take over: alive, out in the room, on foot in a top-down room, and not a boss, mini boss or big brute */
  function eligible(e, ctx) {
    if (!e || e.dead || e.off || e.side || e.spawnT > 0 || e.boss || e.mini || e.big || e.heavy || e.elite || e.type === 'keeper') return false;
    if (ctx && (ctx.view !== 'top' || ctx.shaft)) return false;
    return !(e.pz >= 0);
  }
  function standing(s) { let n = 0; for (let i = 0; i < s.n; i++) if (!s.out[i]) n++; return n; }
  /* the match result, or -1 while it goes on */
  /* the run ended short of the goal: most hero time among those still connected; ties to the hero, then in turn order */
  function fallback(s) {
    let bt = -1; for (let i = 0; i < s.n; i++) if (!s.out[i] && s.ht[i] > bt) bt = s.ht[i];
    if (bt < 0) return -1;
    const tied = []; for (let i = 0; i < s.n; i++) if (!s.out[i] && s.ht[i] === bt) tied.push(i);
    if (tied.indexOf(s.hero) >= 0) return s.hero;
    return turn(s, tied)[0];
  }
  /* view: { zones: bosses confirmed defeated so far, over: the campaign run has ended (won or lost) }. runWon alone no
     longer meets the boss count (Audit 2 04.26): an ended run that fell short goes to the fallback above */
  function winner(s, view) {
    if (standing(s) <= 1) { for (let i = 0; i < s.n; i++) if (!s.out[i]) return i; return -1; }
    const over = !!(view && (view.over || view.runWon));
    if (s.goal === 'time') {
      let best = -1, bt = -1; for (let i = 0; i < s.n; i++) if (!s.out[i] && s.ht[i] >= s.htGoal && s.ht[i] > bt) { bt = s.ht[i]; best = i; }
      return best >= 0 ? best : over ? fallback(s) : -1;
    }
    if (view && view.zones >= s.zt && !s.out[s.hero]) return s.hero;
    return over ? fallback(s) : -1;
  }
  function start(n, o) {
    o = o || {};
    if (!(n >= 2 && n <= 4)) throw Error('Possession needs 2 to 4 players');
    const goal = GOALS.indexOf(o.goal) >= 0 ? o.goal : 'zones';
    return { n, hero: 0, out: new Array(n).fill(0), dmg: new Array(n).fill(0), ht: new Array(n).fill(0), goal,
      zt: Math.max(1, Math.min(9, o.zt | 0 || 2)), htGoal: Math.max(30, Math.min(900, o.htGoal | 0 || 150)), lives: 1 };
  }
  return { GOALS, pool, turn, next, eligible, standing, fallback, winner, start };
})();
if (typeof module !== 'undefined') module.exports = PossessionRules;
