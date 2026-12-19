'use strict';
// Shared door votes from BBI-World-Map-Plan.md ("Shared choices") and BBI-Claude-Tasks.md Task 8. Pure rules: no DOM, no game globals.
// Players who share one run pick its next door together. A vote is where a hero stands: on a door's pad, or in a hub gate.
// Only heroes who live in the run and can walk vote (the game leaves out visitors, bots, the downed and the knocked out).
//   tally(votes, open)    who wins the votes cast now: a strict majority of the votes cast; a tie at the top goes to the door
//                         with more guests on it; anything else is an open case (see OPEN): no door until someone switches
//   step(state, votes, dt) the vote over time: the door to take once the result has held for RULES.lock seconds, either when every
//                         voter has voted, when a majority of all voters agrees, or when RULES.wait seconds pass after the first vote
// A vote is { id, door, guest, lead }: id a stable seat number, door the index of the door the hero stands in (-1: none yet),
// guest true for anyone but the room's host, lead true for the hero who walks the run's doors without a vote (the run's own hero,
// or the next one standing; the host's hero in co-op). The state is plain JSON, so a rollback save keeps it exactly.
const DoorVotes = (() => {
  const VERSION = 1;
  // Seconds. lock: how long a decided result must hold before the door is taken (so brushing a pad decides nothing, and a press
  // that reaches the game late can still change it). wait: how long the voters who have voted wait for the rest.
  // open: what an open case does. 'wait' (the default): no door is taken and the players are told to settle it (someone
  // switches doors), so no rule is invented. 'lead': the lead's door is taken, or the leftmost top door when the lead has not
  // voted (the old rule, where the host's hero picks the door), kept here for design to try.
  const RULES = Object.freeze({ lock: 0.6, wait: 8, open: 'wait' });
  // The two cases the map plan leaves open (BBI-World-Map-Plan.md, Audit 2 item 08.08). tally() names the case in why.
  const OPEN = Object.freeze({ guestTie: 'a tie among guests with equal support', noMajority: 'a split with no majority' });

  function clean(votes) {
    return (Array.isArray(votes) ? votes : []).map(v => ({ id: v.id | 0, door: Number.isInteger(v.door) && v.door >= 0 ? v.door : -1, guest: !!v.guest, lead: !!v.lead }));
  }
  // the result of the votes cast: { door, why, counts, guests, cast, open }
  //   why: 'none' | 'alone' | 'majority' | 'guests' (a tie at the top won on guest support) | 'guestTie' | 'noMajority' (open cases)
  function tally(votes, open) {
    const V = clean(votes), cast = V.filter(v => v.door >= 0), counts = {}, guests = {};
    for (const v of cast) { counts[v.door] = (counts[v.door] || 0) + 1; if (v.guest) guests[v.door] = (guests[v.door] || 0) + 1; }
    const out = (door, why) => ({ door, why, counts, guests, cast: cast.length, open: why === 'guestTie' || why === 'noMajority' });
    if (!cast.length) return out(-1, 'none');
    const doors = Object.keys(counts).map(Number).sort((a, b) => a - b);
    if (doors.length === 1) return out(doors[0], cast.length === 1 ? 'alone' : 'majority');
    const max = Math.max(...doors.map(d => counts[d])), top = doors.filter(d => counts[d] === max);
    if (max * 2 > cast.length) return out(top[0], 'majority');
    let why = 'noMajority', pool = top;
    if (top.length > 1) {
      const gmax = Math.max(...top.map(d => guests[d] || 0)), best = top.filter(d => (guests[d] || 0) === gmax);
      if (best.length === 1) return out(best[0], 'guests');
      why = 'guestTie'; pool = best;
    }
    if ((open || RULES.open) !== 'lead') return out(-1, why);
    const lead = cast.find(v => v.lead);
    return out(lead ? lead.door : pool[0], why);
  }
  // state: { t, hold, door, take } (null to start). t: seconds since the first vote (0: nobody has voted), hold: seconds the
  // current decided door has held, door: that door (-1: not decided yet), take: the door to take now (-1: not yet).
  // Returns a new state and leaves the old one alone. ready says why a result is decided: 'all', 'majority', 'wait' or ''.
  // stuck: an open case with everyone voted (or the wait over): nothing happens until someone switches doors.
  function step(state, votes, dt, open) {
    const s = state && typeof state === 'object' ? state : {}, V = clean(votes), d = Math.max(0, +dt || 0);
    const r = tally(V, open), n = V.length;
    let t = r.cast ? (+s.t || 0) + d : 0;
    let ready = '';
    if (r.door >= 0) {
      if (r.cast === n) ready = 'all';
      else if ((r.counts[r.door] || 0) * 2 > n) ready = 'majority';
      else if (t >= RULES.wait) ready = 'wait';
    }
    const door = ready ? r.door : -1;
    const stuck = r.open && r.door < 0 && (r.cast === n || t >= RULES.wait);
    if (n <= 1) return { t, hold: 0, door, take: door, ready, why: r.why, open: r.open, stuck: false, left: 0, counts: r.counts };   // one voter walks in as before
    const hold = door >= 0 && door === s.door ? (+s.hold || 0) + d : 0;
    const take = door >= 0 && hold + 1e-9 >= RULES.lock ? door : -1;
    return { t, hold, door, take, ready, why: r.why, open: r.open, stuck, left: Math.max(0, RULES.wait - t), counts: r.counts };
  }
  return { VERSION, RULES, OPEN, tally, step };
})();
if (typeof module !== 'undefined') module.exports = DoorVotes;
