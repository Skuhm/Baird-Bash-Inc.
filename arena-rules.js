'use strict';
// Coordinates use the game's x,z plane. One clock, no room-loading barrier.
const ArenaRules = (() => {
  const center = 12, split = 24, rim = 36;
  const axes = [[0,-1],[1,0],[0,1],[-1,0]];
  const milestones = ['room1','room2','mini'];
  function check(ok, message) { if (!ok) throw new Error(message); }
  function locate({x,z}) {
    const radius = Math.hypot(x,z);
    if (!Number.isFinite(x) || !Number.isFinite(z) || radius > rim) return null;
    if (radius <= center) return {sector:null,room:'center'};
    const sector = Math.abs(x) > Math.abs(z) ? (x>0?1:3) : (z>0?2:0);
    return {sector,room:radius<=split?'room2':'room1'};
  }
  function start(zones, random) {
    const pool = [...new Set(zones)];
    check(pool.length>=4,'Four distinct zones required');
    function draw(n) {
      const d=random();
      check(d>=0&&d<1,'Invalid draw');
      return Math.floor(n*d);
    }
    const sectors=axes.map(([x,z],id)=>({
      id, zone:pool.splice(draw(pool.length),1)[0],
      mini:{x:x*16,z:z*16}, claimed:[]
    }));
    const players=axes.map(([x,z],seat)=>({
      seat,position:{x:x*32,z:z*32},alive:true,awards:[],offers:[]
    }));
    const influences=sectors.map(s=>s.zone);
    const candidates=[...influences];
    const bosses=draw(2)===0 ? [{id:0,influences}] :
      [0,1].map(id=>({id,influences:candidates.splice(draw(candidates.length),1)}));
    return {phase:'live',sectors,players,influences,bosses,winner:null};
  }
  function active(s,i) {
    return s.phase==='live' && Number.isInteger(i) && !!s.players[i]?.alive;
  }
  // A segment may cross a sector boundary inside the center. Check each
  // region along it so a dash cannot cut through a locked neighboring wedge.
  function canMove(s,i,to) {
    if (!active(s,i)||!locate(to)) return false;
    if (!s.bosses.length) return true;
    const from=s.players[i].position;
    const dx=to.x-from.x,dz=to.z-from.z;
    const allowed=p=>[null,i].includes(locate(p)?.sector);
    if (!allowed(to)) return false;
    for(const sign of [-1,1]) {
      const t=-(from.x+sign*from.z)/(dx+sign*dz);
      if(t>0&&t<1&&Math.hypot(from.x+t*dx,from.z+t*dz)>center) return false;
    }
    return true;
  }
  function canHit(s,a,b) {
    return a!==b && active(s,a) && active(s,b) &&
      (!s.bosses.length || [a,b].every(i=>locate(s.players[i].position).room==='center'));
  }
  function reward(p,source,options) {
    check(Array.isArray(options)&&options.length===3&&new Set(options).size===3&&
      options.every(id=>typeof id==='string'&&id.length),'Offer three distinct powers');
    p.offers.push({source,options:[...options]});
  }
  // Events describe validated simulation results, never raw network requests.
  function transition(state,e) {
    check(state.phase==='live','Match ended');
    const s=structuredClone(state);
    const p=s.players[e.seat];
    if(e.type!=='resolve') check(active(s,e.seat),'Invalid fighter');
    switch(e.type) {
      case 'move':
        check(canMove(s,e.seat,e.to),'Locked sector or outside map');
        p.position={x:e.to.x,z:e.to.z};
        break;
      case 'clear': {
        const {sector,room}=locate(p.position);
        check(sector===e.seat&&milestones.includes(e.source)&&
          room===(e.source==='mini'?'room2':e.source),'Wrong encounter');
        const claimed=s.sectors[sector].claimed;
        check(!claimed.includes(e.source),'Already cleared');
        claimed.push(e.source);
        reward(p,e.source,e.options);
        break;
      }
      case 'pick': {
        const index=p.offers.findIndex(o=>o.source===e.source&&o.options.includes(e.power));
        check(index>=0,'Invalid or repeated pick');
        p.offers.splice(index,1);
        p.awards.push({source:e.source,power:e.power});
        break;
      }
      case 'resolve': {
        for(const seat of new Set(e.deaths||[])) {
          check(active(s,seat),'Invalid knockout');
          s.players[seat].alive=false;
          s.players[seat].offers=[];
        }
        // The host orders lethal hits. Only the final boss awards a pick.
        for(const hit of e.bossKills||[]) {
          const index=s.bosses.findIndex(b=>b.id===hit.id);
          check(index>=0,'Unknown or defeated boss');
          check(active(state,hit.killer)&&locate(state.players[hit.killer].position).room==='center',
            'Invalid boss credit');
          s.bosses.splice(index,1);
          if(!s.bosses.length&&active(s,hit.killer)) reward(s.players[hit.killer],'boss',hit.options);
        }
        const alive=s.players.filter(q=>q.alive);
        if(alive.length<=1) {
          s.phase='over'; s.winner=alive[0]?.seat??null;
          for(const q of s.players) q.offers=[];
        }
        break;
      }
      default: throw new Error('Unknown Arena event');
    }
    return s;
  }
  // Independent runs use host-granted access, never Arena's boss gate.
  function canInvade({mode,enabled,access,players},from,to) {
    const count={duel:2,ffa:4,teams:4}[mode];
    return !!(count&&players.length===count&&enabled&&access.includes(from)&&
      Number.isInteger(from)&&Number.isInteger(to)&&from!==to&&
      players[from]?.alive&&players[to]?.alive&&
      (mode!=='teams'||players[from].team!==players[to].team));
  }
  return {start,transition,canHit,canMove,canInvade,locate,center,split,rim};
})();
if(typeof module!=='undefined') module.exports=ArenaRules;
