module.exports=function patchGame(whole){
 function once(a,b){if(whole.split(a).length!==2)throw Error('Game patch expected once: '+a.slice(0,110));whole=whole.replace(a,b)}
 function scope(start,end,fn){const i=whole.indexOf(start),j=whole.indexOf(end,i+1);if(i<0||j<i)throw Error(start);const before=whole.slice(0,i),after=whole.slice(j);whole=whole.slice(i,j);fn();whole=before+whole+after}
 scope('function tickFoe(e, DT) {','/* foe HP scaled',()=>{
 once('  if (e.dead) return false;\n  if (e.flash > 0) e.flash -= DT;\n  if (e.spawnT > 0) { e.spawnT -= DT; return false; }\n  if (e.off) return false;', "  const entry=bloodCombat('game_foe_entry',+!!e.dead,e.spawnT,+!!e.off);if(entry===1)return false;\n  if(e.flash>0)e.flash=bloodCombat('game_step_timer',e.flash,DT);\n  if(entry===2){e.spawnT=bloodCombat('game_step_timer',e.spawnT,DT);return false;}\n  if(entry===3)return false;");
 once('e.broken -= DT;',"e.broken=bloodCombat('game_step_timer',e.broken,DT);");
 once('e.x += e.kvx * DT; e.z += e.kvz * DT;', "e.x=bloodCombat('game_position',e.x,e.kvx,DT);e.z=bloodCombat('game_position',e.z,e.kvz,DT);");
 once("  if (e.frozen > 0) { e.stag = Math.max(e.stag, e.frozen); return false; }\n  if (e.stag > 0) { e.stag -= e.dt; return false; }\n  if (e.pzc) return false;   /* Possession: a spirit drives this foe */\n  if (e.arIdle) return false;   /* Arena: nobody is in this foe's sector, so it waits */\n  return true;", "  const act=bloodCombat('game_foe_action',e.frozen,e.stag,+!!e.pzc,+!!e.arIdle);\n  if(act===1){e.stag=bloodCombat('game_stagger',e.stag,e.frozen);return false;}\n  if(act===2){e.stag=bloodCombat('game_step_timer',e.stag,e.dt);return false;}\n  return act===0;");
 });
 scope('function reloadP(pl) {','function magHit(pl)',()=>{
 once("  if (!pl || pl.ammo >= pl.ammoMax) return -1;\n  return pl.ammo <= 0 || g.t - (pl.lastBolt || -9) >= TUNE.reloadIdle ? clamp((pl.ammoRg || 0) / TUNE.reloadT, 0, 1) : -1;", "  if(!pl)return -1;return bloodCombat('game_reload',pl.ammo,pl.ammoMax,g.t,pl.lastBolt||-9,pl.ammoRg||0,TUNE.reloadIdle,TUNE.reloadT);");
 once("if (pl.ammo >= pl.ammoMax) { pl.ammoRg = 0; return; }", "if(bloodCombat('game_mag_state',pl.ammo,pl.ammoMax,pl.ammoRg||0,TUNE.reloadT)===1){pl.ammoRg=0;return;}");
 once("if ((pl.ammoRg || 0) >= TUNE.reloadT)", "if(bloodCombat('game_mag_state',pl.ammo,pl.ammoMax,pl.ammoRg||0,TUNE.reloadT)===2)");
 });
 scope('const RunServices = (() => {','const OptionalRisk = (() => {',()=>{
 once("function mix(h) { h = u32(h); h ^= h >>> 16; h = Math.imul(h, 0x7feb352d); h ^= h >>> 15; h = Math.imul(h, 0x846ca68b); h ^= h >>> 16; return u32(h); }","function mix(h){return bloodCombat('game_service_mix',u32(h))>>>0;}");
 once("function rng(seed) { let s = mix(seed) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }","function rng(seed){let s=mix(seed)||1;return ()=>{s=bloodCombat('game_service_rng',s)>>>0;return s/4294967296;};}");
 once("    if (!b) return { ok: false, s, why: 'not in this Break Room' };\n    if (b.c) return { ok: false, s, why: 'already chose ' + b.c };\n    if (act !== 'leave' && !(menu && menu.acts.indexOf(act) >= 0)) return { ok: false, s, why: 'not on the menu' };","    const gate=bloodCombat('game_break_gate',+!!b,+!!b?.c,+(act==='leave'||!!(menu&&menu.acts.indexOf(act)>=0)));\n    if(gate===1)return {ok:false,s,why:'not in this Break Room'};if(gate===2)return {ok:false,s,why:'already chose '+b.c};if(gate===3)return {ok:false,s,why:'not on the menu'};");
 once("return !!s && s.cof >= 0 && (done | 0) <= s.cof;","return !!s&&!!bloodCombat('game_coffee',s.cof,done|0);");
 once("if (!item || !isStr(item.t) || !isStr(item.id) || !(price > 0)) return { ok: false, s, why: 'nothing to reserve' };\n    if (s.rsv.length >= CLOSET.reservations)","const gate=bloodCombat('game_reserve_gate',+!!(item&&isStr(item.t)&&isStr(item.id)),price,s.rsv.length,CLOSET.reservations);\n    if(gate===1)return {ok:false,s,why:'nothing to reserve'};\n    if(gate===2)");
 once("const room = t1 === 'power' || t1 === 'boost' ? Math.max(0, C.max(t1, a.id) - held(mid, t1, a.id)) : held(mid, t1, a.id) ? 0 : 1;","const power=t1==='power'||t1==='boost';const room=bloodCombat('game_reclaim_room',+power,power?C.max(t1,a.id):0,held(mid,t1,a.id));");
 for(const build of ['B','B0'])once("if (opUsed(s, opId)) return { ok: false, dup: true, s, B"+(build==='B'?'':': B0')+", why: 'already done' };\n    if (!visitOpen(s, visit))","const gate=bloodCombat('game_lf_gate',+opUsed(s,opId),+visitOpen(s,visit));if(gate===1)return {ok:false,dup:true,s,B:"+build+",why:'already done'};\n    if(gate===2)");
 once("if (b[t].n > a[t].n)","const gate=bloodCombat('game_budget_gate',a[t].n,a[t].v,b[t].n,b[t].v);if(gate===1)");
 once("if (b[t].v > a[t].v)","if(gate===2)");
 });
 scope('const OptionalRisk = (() => {','function otPay()',()=>{
 once("if (typeof c.k !== 'string' || !c.k) return fail('no Room');\n    if (s.on) return fail('a Wager is already on');\n    if (s.paid.indexOf(c.k) >= 0) return fail('this Room is settled');\n    if (!pick.length) return fail('no Wager chosen');","const gate=bloodCombat('game_wager_gate',+(typeof c.k==='string'&&!!c.k),+!!s.on,+(s.paid.indexOf(c.k)>=0),+!!pick.length);if(gate)return fail(['','no Room','a Wager is already on','this Room is settled','no Wager chosen'][gate]);");
 once("if (!s.on || s.on.k !== r.k || s.paid.indexOf(r.k) >= 0)","if(!bloodCombat('game_settle_gate',+!!s.on,+(s.on?.k===r.k),+(s.paid.indexOf(r.k)>=0)))");
 once("let ok = !!r.won;\n      if (x.id === 'flawless') ok = ok && (r.hits | 0) === 0;\n      if (x.id === 'deadline') ok = ok && typeof r.time === 'number' && r.time <= x.t;\n      if (x.id === 'hazard') ok = ok && (r.env | 0) >= x.n;","const ok=!!bloodCombat('game_wager_result',+!!r.won,x.id==='flawless'?1:x.id==='deadline'?2:x.id==='hazard'?3:0,r.hits|0,r.time,x.t,+(typeof r.time==='number'),r.env|0,x.n);");
 once("if (!s.on || (k !== undefined && s.on.k !== k) || s.paid.indexOf(s.on.k) >= 0)","if(!bloodCombat('game_settle_gate',+!!s.on,+(k===undefined||s.on?.k===k),+(s.paid.indexOf(s.on?.k)>=0)))");
 });
 return whole;
};
