// Exact baseline replacements of real game combat functions; no test-only shim.
module.exports=function patchCombat(whole){
 function once(a,b){if(whole.split(a).length!==2)throw Error('Combat patch expected exactly one match: '+a.slice(0,80));whole=whole.replace(a,b);}
 function span(a,b,replacement){const start=whole.indexOf(a),end=whole.indexOf(b,start);if(start<0||end<start||whole.indexOf(a,start+1)>=0)throw Error('Combat source boundary: '+a);whole=whole.slice(0,start)+replacement+'\n'+whole.slice(end);}
 // Resolve dynamically after the pinned module is initialized; game effects and
 // randomness are not moved or repeated. All own combat-call counters are separate.
 once('function takeMul2() { return Math.max(0.3, 1 - 0.06 * lv(\'armor\')) * (hasMast(\'iron\') ? 0.85 : 1); }',`function bloodCombat(name,...args){const q=BBI_BLOOD.calls,k='combat_'+name;q[k]=(q[k]||0)+1;return BBI_BLOOD.e['bbi_'+name](...args);}
function bloodShared(args,fams){
 const e=BBI_BLOOD.e,bytes=fams.length*8;let ptr=0;
 if(bytes){ptr=e.blood_alloc(bytes,16)>>>0;if(!ptr)throw Error('Blood combat scratch allocation');new Float64Array(e.memory.buffer,ptr,fams.length).set(fams);}
 try{return bloodCombat('shared_pool',...args,ptr,fams.length);}finally{if(ptr)e.blood_free(ptr,bytes);}
}
function takeMul2(){return bloodCombat('take_mul',lv('armor'),+hasMast('iron'));}`);
 once("function dashCdMul() { return Math.max(0.3, 1 - 0.15 * lv('recover')) * (hasMast('quickdraw') ? 0.7 : 1); }","function dashCdMul(){return bloodCombat('dash_cd',lv('recover'),+hasMast('quickdraw'));}");
 once("function reachMul() { return (1 + 0.25 * lv('long')) * (hasMast('arc') ? 1.1 : 1); }","function reachMul(){return bloodCombat('reach_mul',lv('long'),+hasMast('arc'));}");
 span('function critChance(src, e) {','function critBonus()',`function critChance(src,e){
  const flags=(hasInsp('hotblood')?1:0)|(swingSrc(src)?2:0)|(e&&(e.burn>0||e.slowT>0)?4:0)|(lv('overheat')?8:0);
  return bloodCombat('crit_chance',TUNE.baseCrit,lv('keen'),V3([0,20,35,50],lv('hot')),V3([0,15,30,45],lv('kindling')),g.roomCharges,V3([0,5,10,15],lv('deep')),g.voltHits,flags);
 }`);
 once("function critBonus() { return 1 + V3([0, 60, 120, 180], lv('searing')) / 100 + (hasInsp('hotblood') ? 0.15 : 0); }","function critBonus(){return bloodCombat('crit_bonus',V3([0,60,120,180],lv('searing')),+hasInsp('hotblood'));}");
 span('function multiChance(e) {','function behind(e)',`function multiChance(e){
  const flags=(hasInsp('flow')?1:0)|(lv('dance')?2:0)|(e&&e.markT>0?4:0)|(versus?8:0)|(hasCharm('hightide')?16:0)|(hasCharm('deepwater')?32:0);
  return bloodCombat('multi_chance',g.soak||0,V3([0,8,10,12],lv('riptide')),g.adren||0,g.clean||0,TUNE.multiCap,flags);
 }`);
 span('function sharedPool(e) {','/* off the floor:',`function sharedPool(e){
  const p=g.p,flags=(lv('fury')?1:0)|(afterDash()?2:0)|(lv('glass')?4:0)|(e&&e.markT>0?8:0)|(hasMast('slayer')&&isBossFoe(e)?16:0)|(hasMast('crusher')&&e&&(e.guard>0||e.shield)?32:0)|(hasMast('devotion')?64:0)|(hasMast('opener')?128:0)|(hasMast('reaper')?256:0)|(hasMast('frenzy')?512:0)|(hasInsp('kindle')&&e&&e.burn>0?1024:0)|(hasInsp('surge')&&e&&e.shockT>0?2048:0)|(e&&e.maxHp?4096:0);
  const fams=flags&64?inspFams().map(famCount):[];
  return bloodShared([p.hp,p.maxHp,V3([0,40,70,100],lv('fury')),g.adren||0,V3([0,5,10,15],lv('adren')),V3([0,30,45,60],lv('first')),e&&e.markP||0,e&&e.hp,e&&e.maxHp,g.frzN||0,flags],fams);
 }`);
 const poolStart="  let pool = sharedPool(e) + (g.metaDmg || 0) + mysPool(x.boss);   // Task 13: Mystery effects\n  if (x.boss) pool += g.metaBoss || 0;\n  if (f.still) pool += V3([0, 80, 100, 120], lv('still')) / 100;\n  if (f.cap) pool += 1;\n  if (src === 'shot' && g.rushT > 0) pool += 0.5;\n  if (src === 'shot' && hasMast('deadeye')) pool += 0.3;\n  if (src === 'multi' && hasInsp('tidal')) pool += 0.25;";
 once(poolStart,`  const poolBase=sharedPool(e),meta=g.metaDmg||0,mystery=mysPool(x.boss),poolFlags=(x.boss?1:0)|(f.still?2:0)|(f.cap?4:0)|(src==='shot'&&g.rushT>0?8:0)|(src==='shot'&&hasMast('deadeye')?16:0)|(src==='multi'&&hasInsp('tidal')?32:0);`);
 once("  if (sure || PR() < critChance(src, e)) { x.crit = true; pool += critBonus(); }\n  x.pool = pool; x.mult = 1 + pool;",`  if(sure || PR()<critChance(src,e))x.crit=true;
  const pool=bloodCombat('hit_pool',poolBase,meta,mystery,g.metaBoss||0,V3([0,80,100,120],lv('still')),x.crit?critBonus():0,poolFlags|(x.crit?64:0));
  x.pool=pool;x.mult=1+pool;`);
 once("    e.guard = Math.max(0, e.guard - (e.markT > 0 ? 2 : 1));","    e.guard=bloodCombat('enemy_guard',e.guard,+(e.markT>0));");
 once("  if (e.broken > 0) dmg *= TUNE.brokenTake;\n  else if (e.st === 'stun' && e.type !== 'keeper') dmg *= 1.2;\n  if (e.type === 'keeper') dmg = Math.min(dmg, e.maxHp * TUNE.bossHitCap);\n  if (e.hitCap) dmg = Math.min(dmg, e.maxHp * e.hitCap);",
 "  dmg=bloodCombat('enemy_tail',dmg,e.maxHp,TUNE.brokenTake,TUNE.bossHitCap,e.hitCap||0,(e.broken>0?1:0)|(e.st==='stun'&&e.type!=='keeper'?2:0)|(e.type==='keeper'?4:0)|(e.hitCap?8:0));");
 once("  if (e.hpFloor > 0) e.hp = Math.max(e.hp, e.hpFloor);\n  if (e.type === 'keeper' && e.phase < 3) e.hp = Math.max(e.hp, e.maxHp * (e.phase === 1 ? 0.655 : 0.325));",
 "  e.hp=bloodCombat('enemy_floor',e.hp,e.maxHp,e.hpFloor||0,(e.type==='keeper'&&e.phase<3?1:0)|(e.phase===1?2:0));");
 once("  if (p.hp - dmg <= 0 && p.hp > p.maxHp * 0.25 && g.t - g.lastBreath >= 45) { g.lastBreath = g.t; return p.hp - 1; }",
 "  if(bloodCombat('last_breath',p.hp,p.maxHp,dmg,g.t,g.lastBreath)){g.lastBreath=g.t;return p.hp-1;}");
 once("  let dmg = Math.max(1, Math.round(n * take * takeMul2() * runDmgMul() * TUNE.hitHp * (lv('glass') ? 1.25 : 1) * rnd(0.85, 1.15)));",
 "  let dmg=bloodCombat('player_damage',n,take,takeMul2(),runDmgMul(),TUNE.hitHp,+!!lv('glass'),rnd(0.85,1.15));");
 once("    const raw = Math.max(1, Math.round(dmg * takeMul2() * (lv('glass') ? 1.25 : 1)));","    const raw=bloodCombat('pvp_raw',dmg,takeMul2(),+!!lv('glass'));");
 once("  if (p.ax && p.ax.dr) dmg = p.ax.dr >= 1 ? 0 : Math.max(1, Math.round(dmg * (1 - p.ax.dr)));","  if(p.ax&&p.ax.dr)dmg=bloodCombat('personal_damage',dmg,p.ax.dr);");
 once("function healAmount(n) { return Math.round(n * (g.healMul || 1)); }","function healAmount(n){return bloodCombat('heal_amount',n,g.healMul||1);}");
 once("  const before = p.hp, scaled = n * (g.healMul || 1) + (p.healCarry || 0);\n  const amount = Math.floor(scaled + 1e-8);\n  p.hp = Math.min(p.maxHp, before + amount);\n  p.healCarry = p.hp === p.maxHp ? 0 : Math.max(0, scaled - amount);",
 "  const before=p.hp,scaled=bloodCombat('heal_scaled',n,g.healMul||1,p.healCarry||0);\n  const amount=bloodCombat('heal_floor',scaled);\n  p.hp=bloodCombat('heal_hp',before,p.maxHp,amount);\n  p.healCarry=bloodCombat('heal_carry',p.hp,p.maxHp,scaled,amount);");
 return whole;
};
