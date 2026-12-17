'use strict';
// Pure transitions. Random selections happen on the host, outside combat simulation.
const ArenaRules = (() => {
  const milestones = ['room1', 'room2', 'mini'];
  function check(ok, message) {
    if (!ok) throw new Error(message);
  }
  function start(zones, random) {
    const pool = [...new Set(zones)];
    check(pool.length >= 4, 'Four distinct zones required');
    const sectors = Array.from({length: 4}, (_, seat) => {
      const draw = random();
      check(draw >= 0 && draw < 1, 'Invalid zone draw');
      const [zone] = pool.splice(Math.floor(draw * pool.length), 1);
      return {seat, zone, awards: [], pending: null, alive: true};
    });
    return {phase: 'prep', sectors, bossDead: false, winner: null};
  }
  function offer(options) {
    check(Array.isArray(options) && options.length &&
      options.every(id => typeof id === 'string' && id.length), 'Expected eligible power IDs');
    return [...new Set(options)];
  }
  function transition(state, event) {
    check(state.phase !== 'over', 'Match ended');
    const sectors = state.sectors.map(s => ({...s}));
    const next = {...state, sectors};
    const p = sectors[event.seat];
    switch (event.type) {
      case 'clear':
        check(state.phase === 'prep' && p && !p.pending && p.awards.length < 3 &&
          milestones[p.awards.length] === event.source, 'Unexpected encounter');
        p.pending = {source: event.source, options: offer(event.options)};
        break;
      case 'pick':
        check(p && p.alive && p.pending && p.pending.source === event.source &&
          p.pending.options.includes(event.power), 'Invalid or repeated pick');
        p.awards = [...p.awards, {source: event.source, power: event.power}];
        p.pending = null;
        if (state.phase === 'prep' && sectors.every(s => s.awards.length === 3))
          next.phase = 'center';
        break;
      case 'resolve': {
        // Batch all deaths from a single simulation tick before deciding victory.
        check(state.phase === 'center', 'Center closed');
        for (const seat of new Set(event.deaths || [])) {
          check(Number.isInteger(seat) && sectors[seat]?.alive, 'Invalid knockout');
          sectors[seat].alive = false;
          sectors[seat].pending = null;
        }
        if (event.boss) {
          check(!state.bossDead, 'Boss already defeated');
          next.bossDead = true;
          const killer = sectors[event.boss.killer];
          if (event.boss.killer !== null) {
            check(Number.isInteger(event.boss.killer) && state.sectors[event.boss.killer]?.alive,
              'Invalid boss credit');
            if (killer.alive) killer.pending = {source: 'boss', options: offer(event.boss.options)};
          }
        }
        const survivors = sectors.filter(s => s.alive);
        if (survivors.length <= 1) {
          next.phase = 'over';
          next.winner = survivors[0]?.seat ?? null;
          for (const s of sectors) s.pending = null;
        }
        break;
      }
      default: throw new Error('Unknown Arena event');
    }
    return next;
  }
  return {start, transition};
})();
if (typeof module !== 'undefined') module.exports = ArenaRules;
