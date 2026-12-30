module.exports=function patchMovement(whole){
 function once(a,b){if(whole.split(a).length!==2)throw Error('Movement patch expected once: '+a.slice(0,110));whole=whole.replace(a,b)}
 function scope(start,end,fn){const i=whole.indexOf(start),j=whole.indexOf(end,i+1);if(i<0||j<i)throw Error(start);const before=whole.slice(0,i),after=whole.slice(j);whole=whole.slice(i,j);fn();whole=before+whole+after}
 once("function speedMul() { return (bigCalm() ? 1.25 : 1) * (1 + 0.08 * lv('swift')) * (hasMast('fleet') ? 1.12 : 1) * (coffeeNow() ? RunServices.BREAK.coffee : 1) * (g.pvp && g.p && g.p.slowT > 0 ? Math.max(0.1, 1 - (g.p.slow || 0)) : 1); }","function speedMul(){return bloodCombat('move_speed',+!!bigCalm(),lv('swift'),+!!hasMast('fleet'),+!!coffeeNow(),RunServices.BREAK.coffee,+!!(g.pvp&&g.p&&g.p.slowT>0),g.p?.slow||0);}");
 scope('function readControls(dt) {','function lockFoe(me)',()=>{
 once("stick.vx += (stick.rx - stick.vx) * k; stick.vy += (stick.ry - stick.vy) * k;","stick.vx=bloodCombat('move_lerp',stick.vx,stick.rx,k);stick.vy=bloodCombat('move_lerp',stick.vy,stick.ry,k);");
 });
 scope('function standOn(o, lim) {','function playerHeight(p, dt)',()=>{
 once("if (Math.abs(o.x - pr.x) <= pr.w && Math.abs(o.z - pr.z) <= pr.d) best = pr;","if(bloodCombat('move_overlap',o.x,o.z,pr.x,pr.z,pr.w,pr.d))best=pr;");
 once("o.gyR = (o.gyR === undefined ? gy : o.gyR) + (Math.max(to, Math.min(gy, to)) - (o.gyR === undefined ? gy : o.gyR)) * Math.min(1, dt * 9);","o.gyR=bloodCombat('move_height',gy,to,o.gyR===undefined?gy:o.gyR,dt);");
 once("o.gyR = Math.max(to, o.gyR - o.gyV * dt);","o.gyR=bloodCombat('move_height_fall',o.gyR,to,o.gyV,dt);");
 });
 scope('function solidOut(o, r, q) {','function tickDash(dt)',()=>{
 once("  let best = null, far = 1e9;\n  for (const [x, z] of [[q.x - mx, o.z], [q.x + mx, o.z], [o.x, q.z - mz], [o.x, q.z + mz]]) {\n    const n = Math.abs(x - o.x) + Math.abs(z - o.z);\n    if (n < far && Math.abs(x) <= W - r + 1e-6 && Math.abs(z) <= D - r + 1e-6) { far = n; best = [x, z]; }\n  }\n  if (best) { o.x = best[0]; o.z = best[1]; }","  const side=bloodCombat('move_wall_side',o.x,o.z,q.x,q.z,mx,mz,W,D,r);if(side===1)o.x=q.x-mx;else if(side===2)o.x=q.x+mx;else if(side===3)o.z=q.z-mz;else if(side===4)o.z=q.z+mz;");
 once("p.x = clamp(p.x, -W + r, W - r);","p.x=bloodCombat('move_clamp',p.x,-W+r,W-r);");
 });
 scope('function tickDash(dt) {','function autoAim(c)',()=>{
 once("if (p.iframe > 0) p.iframe -= dt;","if(p.iframe>0)p.iframe=bloodCombat('game_step_timer',p.iframe,dt);");
 once("if (p.dashI > 0) p.dashI -= dt;","if(p.dashI>0)p.dashI=bloodCombat('game_step_timer',p.dashI,dt);");
 once("if (p.dashCharges < p.dashMax) {\n    p.dashCd -= dt;\n    if (p.dashCd <= 0) { p.dashCharges++; p.dashCd = p.dashCharges < p.dashMax ? TUNE.dashCd * dashCdMul() : 0; }\n  }","const state=bloodCombat('move_dash_tick',p.dashCharges,p.dashMax,p.dashCd,dt);if(state){p.dashCd-=dt;if(state>=2){p.dashCharges++;p.dashCd=state===3?TUNE.dashCd*dashCdMul():0;}}");
 once("if (p.dashCharges > 0 && p.dashT <= 0)","if(bloodCombat('move_dash_gate',p.dashCharges,p.dashT))");
 once("k = Math.min(1, dt * 16 * slick);","k=bloodCombat('move_factor',dt,16,slick);");
 once("p.vx += (c.mx * sp - p.vx) * k; p.vz += (c.mz * sp - p.vz) * k;","p.vx=bloodCombat('move_lerp',p.vx,c.mx*sp,k);p.vz=bloodCombat('move_lerp',p.vz,c.mz*sp,k);");
 once("p.x += (p.vx + p.kvx) * dt; p.z += (p.vz + p.kvz) * dt;","p.x=bloodCombat('move_integrate',p.x,p.vx,p.kvx,dt);p.z=bloodCombat('move_integrate',p.z,p.vz,p.kvz,dt);");
 once("if (!p.hitDone && p.swingDur - p.swingT >= TUNE.hitAt)","if(bloodCombat('move_swing_hit',+!!p.hitDone,p.swingDur,p.swingT,TUNE.hitAt))");
 once("if (p.swingT <= 0 && p.dashT <= 0 && (c.atkEdge || c.atkHeld || p.buffer))","if(bloodCombat('move_swing_gate',p.swingT,p.dashT,+!!(c.atkEdge||c.atkHeld||p.buffer)))");
 once("p.combo = (p.comboT > 0 && p.combo < 2) ? p.combo + 1 : 0;","p.combo=bloodCombat('move_combo',p.comboT,p.combo);");
 once("TUNE.swing[p.combo] / (1 + 0.15 * lv('quick'))","bloodCombat('move_swing_duration',TUNE.swing[p.combo],lv('quick'))");
 });
 scope('function updateSidePlayer(dt, c) {','function sideCY(e)',()=>{
 once("if (p.dashCharges > 0 && p.dashT <= 0)","if(bloodCombat('move_dash_gate',p.dashCharges,p.dashT))");
 once("const k = Math.min(1, dt * (p.grounded ? 18 : 10));","const k=bloodCombat('move_factor',dt,p.grounded?18:10,1);");
 once("p.vx += (mx * TUNE.airSpeed * speedMul() * (p.swingT > 0 && p.grounded ? 0.4 : 1) - p.vx) * k;","p.vx=bloodCombat('move_lerp',p.vx,mx*TUNE.airSpeed*speedMul()*(p.swingT>0&&p.grounded?0.4:1),k);");
 once("p.vy = Math.max(-TUNE.maxFall, p.vy - TUNE.grav * dt);","p.vy=bloodCombat('move_gravity',p.vy,TUNE.grav,dt,TUNE.maxFall);");
 once("p.x += (p.vx + p.kvx) * dt;","p.x=bloodCombat('move_integrate',p.x,p.vx,p.kvx,dt);");
 once("p.x = clamp(p.x, -SW + TUNE.pR, SW - TUNE.pR);","p.x=bloodCombat('move_clamp',p.x,-SW+TUNE.pR,SW-TUNE.pR);");
 once("if (!L || L.dead || p.x < L.x0 - 0.12 || p.x > L.x1 + 0.12)","if(!L||!bloodCombat('move_ledge_still',p.x,L.x0,L.x1,+!L.dead))");
 once("p.y += p.vy * dt;","p.y=bloodCombat('game_position',p.y,p.vy,dt);");
 once("if (oy >= L.y - 0.001 && p.y <= L.y && p.x >= L.x0 - 0.12 && p.x <= L.x1 + 0.12)","if(bloodCombat('move_ledge_land',oy,p.y,p.x,L.y,L.x0,L.x1))");
 once("if (!p.hitDone && p.swingDur - p.swingT >= TUNE.hitAt)","if(bloodCombat('move_swing_hit',+!!p.hitDone,p.swingDur,p.swingT,TUNE.hitAt))");
 once("0.24 / (1 + 0.15 * lv('quick'))","bloodCombat('move_swing_duration',0.24,lv('quick'))");
 });
 scope('function updateEnemies(DT) {','/* ================= THE BELFRY KEEPER',()=>{
 once("const k = Math.min(1, dt * 10); e.vx += (mvx - e.vx) * k; e.vz += (mvz - e.vz) * k;","const k=bloodCombat('move_factor',dt,10,1);e.vx=bloodCombat('move_lerp',e.vx,mvx,k);e.vz=bloodCombat('move_lerp',e.vz,mvz,k);");
 once("e.x += (e.vx + e.kvx) * dt; e.z += (e.vz + e.kvz) * dt;","e.x=bloodCombat('move_integrate',e.x,e.vx,e.kvx,dt);e.z=bloodCombat('move_integrate',e.z,e.vz,e.kvz,dt);");
 });
 return whole;
};
