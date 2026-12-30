// Exact-source status-effect migration. Preserve callback and RNG order, entity
// identity, timers during damage callbacks, and ownership of travelling effects.
module.exports=function patchStatus(whole){
 function once(a,b){if(whole.split(a).length!==2)throw Error('Status patch expected one match: '+a.slice(0,90));whole=whole.replace(a,b);}
 function inFn(name,next,fn){const a=whole.indexOf('function '+name+'('),b=whole.indexOf('function '+next+'(',a+1);if(a<0||b<a)throw Error('Status source boundary '+name);whole=whole.slice(0,a)+fn(whole.slice(a,b))+whole.slice(b);}
 function sub(s,a,b){if(s.split(a).length!==2)throw Error('Status replacement '+a);return s.replace(a,b);}
 once("  const ticks = next > left + 1e-6 ? 0 : 1 + Math.floor((left - next + 1e-6) / TUNE.burnTick);\n  const kiln = hasCharm('kiln') ? Math.floor((g.syn.kiln || 0) / 15) : 0;\n  return ticks * (TUNE.burnDmg * st + kiln);","  const kiln = hasCharm('kiln') ? Math.floor((g.syn.kiln || 0) / 15) : 0;\n  return bloodCombat('status_backdraft',st,left,next,TUNE.burnTick,TUNE.burnDmg,kiln);");
 once("e.burn = Math.max(0, (e.burn || 0) - 1)","e.burn = bloodCombat('status_debit',e.burn||0,1)");
 once("s.low && x.fin && p.dashCharges < p.dashMax && p.dashI <= 0 && g.t - p.lastDash >= LT_GAP && (f.atk == null || p.ltAtk !== f.atk)","bloodCombat('status_low_tide',p.dashCharges,p.dashMax,p.dashI,g.t,p.lastDash,LT_GAP,(s.low?1:0)|(x.fin?2:0)|((f.atk==null||p.ltAtk!==f.atk)?4:0))");
 once("e.markP=V3([0,15,25,35],rank)/100*(held?2:1);","e.markP=bloodCombat('status_mark',V3([0,15,25,35],rank),+held);");
 once("  let d = f.raw ? amt : amt * (1 + sharedPool(e));\n  if (fam === 'volt' && (e.shockT > 0 || e.markT > 0)) d *= 1 + V3([0, 30, 50, 70], lv('overload')) / 100;",
 "  const pool=f.raw?0:sharedPool(e),over=fam==='volt'&&(e.shockT>0||e.markT>0);\n  const d=bloodCombat('status_family_damage',amt,pool,over?V3([0,30,50,70],lv('overload')):0,(f.raw?1:0)|(over?2:0));");
 once("Math.min(hasCharm('slowburn')?3:TUNE.burnMax, (e.burn || 0) + 1)","bloodCombat('status_stack',e.burn||0,hasCharm('slowburn')?3:TUNE.burnMax)");
 once("Math.min(hasCharm('overcharge')?5:TUNE.shockMax, (e.shock || 0) + 1)","bloodCombat('status_stack',e.shock||0,hasCharm('overcharge')?5:TUNE.shockMax)");
 once("function chillSeconds(rank) { return 3 + Math.max(0, rank - 3) * 0.5; }","function chillSeconds(rank){return bloodCombat('status_chill_duration',rank);}");
 once("function foeStep(e, dt) { return e.slowT > 0 ? dt * Math.max(0.1, 1 - (e.slow || 0)) : dt; }","function foeStep(e,dt){return e.slowT>0?bloodCombat('status_foe_step',dt,e.slow||0):dt;}");
 once("const slow = chillPct(rank) / (e.type === 'keeper' ? 200 : 100);\n  if (!o || !(e.slowT > 0 && (e.slow || 0) > slow)) e.slow = slow;\n  e.slowT = o ? Math.max(o.secs, e.slowT || 0) : chillSeconds(rank);",
 "const slow=bloodCombat('status_chill',chillPct(rank),+(e.type==='keeper'));\n  e.slow=bloodCombat('status_chill_keep',e.slow||0,e.slowT,slow,+!!o);\n  e.slowT=o?bloodCombat('status_extend',e.slowT||0,o.secs):chillSeconds(rank);");
 once("g.soak = Math.min(lv('maelstrom') ? 8 : 5, (g.soak || 0) + 1)","g.soak=bloodCombat('status_buff_count',g.soak||0,1,lv('maelstrom')?8:5)");
 once("g.adren = Math.min(5, (g.adren || 0) + n)","g.adren=bloodCombat('status_buff_count',g.adren||0,n,5)");
 once("p.capF = Math.min(1, p.capF + dt / V3([0, 5, 4, 3], lv('cap')))","p.capF=bloodCombat('status_cap_charge',p.capF,dt,V3([0,5,4,3],lv('cap')))");
 inFn('updateStatus','burnTickAmt',s=>s.replace('e.markT-=dt','e.markT=bloodCombat(\'status_time\',e.markT,dt)').replace('e.markT<=1e-8','bloodCombat(\'status_due\',e.markT)').replace('e.slowT -= dt','e.slowT=bloodCombat(\'status_time\',e.slowT,dt)').replace('e.frozen -= dt','e.frozen=bloodCombat(\'status_time\',e.frozen,dt)'));
 once("return TUNE.burnDmg*e.burn+(hasCharm('kiln')?Math.floor((g.syn.kiln||0)/15):0);","return bloodCombat('status_burn_amount',e.burn,TUNE.burnDmg,hasCharm('kiln')?Math.floor((g.syn.kiln||0)/15):0);");
 once("  let d = V3([0, 3, 5, 7], Math.max(1, famCount('volt'))) * 0.5 * e.shock;\n  d *= 1 + V3([0, 30, 50, 70], lv('overload')) / 100;\n  return d+(hasCharm('battery')?Math.floor((g.syn.battery||0)/25):0);",
 "  return bloodCombat('status_shock_amount',e.shock,V3([0,3,5,7],Math.max(1,famCount('volt'))),V3([0,30,50,70],lv('overload')),hasCharm('battery')?Math.floor((g.syn.battery||0)/25):0);");
 for(const [name,next] of [['tickAway','tickBurn'],['tickBurn','tickShock'],['tickShock','breakGuard']]){
 inFn(name,next,s=>s.replace(/e\.(burnT|burnTick|shockT|shockTick) -= dt/g,(_,k)=>"e."+k+"=bloodCombat('status_time',e."+k+",dt)").replace(/e\.(burnT|burnTick|shockT|shockTick) <= 1e-8/g,(_,k)=>"bloodCombat('status_due',e."+k+")").replace(/e\.(burnTick|shockTick) \+= (TUNE\.burnTick|0\.5)/g,(_,k,n)=>"e."+k+"=bloodCombat('status_pulse',e."+k+","+n+")"));
 }
 once("g.syn.battery=Math.min(100,(g.syn.battery||0)+1)","g.syn.battery=bloodCombat('status_buff_count',g.syn.battery||0,1,100)");
 return whole;
};
