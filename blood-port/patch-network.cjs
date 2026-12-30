module.exports=function patchNetwork(whole){
 function once(a,b){if(whole.split(a).length!==2)throw Error('Network patch expected once: '+a.slice(0,110));whole=whole.replace(a,b)}
 function scope(start,end,fn){const i=whole.indexOf(start),j=whole.indexOf(end,i+1);if(i<0||j<i)throw Error(start);const before=whole.slice(0,i),after=whole.slice(j);whole=whole.slice(i,j);fn();whole=before+whole+after}
 scope('function rbHash(deep) {','/* the same walk, but as readable lines',()=>{
 once("    const mix = n => { h = Math.imul(h ^ n, 16777619) >>> 0; };", "    const words=new Uint32Array(4096);let used=0;const flush=()=>{if(!used)return;const e=BBI_BLOOD.e,bytes=used*4,ptr=e.blood_alloc(bytes,16)>>>0;if(!ptr)throw Error('Blood hash buffer');try{new Uint32Array(e.memory.buffer,ptr,used).set(words.subarray(0,used));h=bloodCombat('net_hash_words',h,ptr,used)>>>0;}finally{e.blood_free(ptr,bytes);}used=0;};const mix=n=>{words[used++]=n>>>0;if(used===words.length)flush();};");
 once("    return h >>> 0;", "    flush();return h>>>0;");
 });
 scope('function rbEnc(c) {','  /* a step\'s record:',()=>{
 const i=whole.indexOf('  function rbDec(v) {');if(i<0)throw Error('decode boundary');
 whole="function rbEnc(c){const flags=[c.atkHeld,c.atkEdge,c.dash,c.shootHeld,c.shoot,c.touchMv,c.aim,c.jump,c.jumpHeld].reduce((v,x,i)=>v|(x?1<<i:0),0),s=c.swipe;return bloodCombat('net_pack',+c.mx||0,+c.mz||0,+c.ax||0,+c.az||0,flags,+!!s,s?+s[0]:0,s?+s[1]:0)>>>0;}\n"+whole.slice(i);
 once("dq(v, 0) / 15, mz = dq(v, 5) / 15", "bloodCombat('net_axis',v,0), mz=bloodCombat('net_axis',v,5)");
 once("ax = dq(v, 10) / 15; az = dq(v, 15) / 15;", "ax=bloodCombat('net_axis',v,10);az=bloodCombat('net_axis',v,15);");
 });
 once("const rbGuess = p => (RS.lastV[p] & ~RB_EDGE) >>> 0;", "const rbGuess=p=>bloodCombat('net_guess',RS.lastV[p]>>>0,RB_EDGE)>>>0;");
 once("function rbConf() { let c = Infinity; for (let p = 0; p < RS.n; p++) if (RS.known[p] < RS.dropF[p]) c = Math.min(c, RS.known[p]); return c === Infinity ? RS.f : c; }", "function rbConf(){if(RS.n<=4)return bloodCombat('net_conf4',RS.n,RS.f,RS.known[0],RS.dropF[0],RS.known[1],RS.dropF[1],RS.known[2],RS.dropF[2],RS.known[3],RS.dropF[3]);let c=Infinity;for(let p=0;p<RS.n;p++)if(RS.known[p]<RS.dropF[p])c=Math.min(c,RS.known[p]);return c===Infinity?RS.f:c;}");
 once("if (p === RS.me || p < 0 || p >= RS.n || fr !== RS.known[p]) return false;", "if(!bloodCombat('net_put_gate',p,RS.me,RS.n,fr,RS.known[p]))return false;");
 once("if (u !== null && (u === undefined || !rbEqR(u, r))) RS.rbTo = Math.min(RS.rbTo, fr);", "if(bloodCombat('net_late',fr,RS.f,RS.dropF[p],+(u!==null),+(u!==null&&(u===undefined||!rbEqR(u,r)))))RS.rbTo=Math.min(RS.rbTo,fr);");
 once("if (typeof r === 'number' && n >= 2 && A[n - 2] === r && A[n - 1] < 1e7) A[n - 1]++;", "if(bloodCombat('net_rle_merge',+(typeof r==='number'),A[n-1],+(n>=2&&A[n-2]===r)))A[n-1]++;");
 once("function runCkptOn() { return !!(routeOn() && !g.route.test && !g.practice && !versus && !g.pvp && !coopOn() && !WKNET.on() && g.mode === 'play' && g.runId && g.p && !g.p.dead); }","function runCkptOn(){const pre=routeOn()&&!g.route.test&&!g.practice&&!versus&&!g.pvp;const solo=!!(pre&&!coopOn()&&!WKNET.on());const flags=[pre,solo,g.mode==='play',g.runId,g.p,g.p&&!g.p.dead,!g.practice,!versus,!g.pvp].reduce((m,v,i)=>m|(v?1<<i:0),0);return !!bloodCombat('net_checkpoint_gate',flags);}");
 once("if (!o || o.v !== RUN_V || !o.flow || !o.flow.route || !o.flow.route.cm || typeof o.runId !== 'string' || !o.b || !o.g || !o.p) return null;", "const flags=[o?.v===RUN_V,o?.flow,o?.flow?.route,o?.flow?.route?.cm,typeof o?.runId==='string',o?.b,o?.g,o?.p].reduce((m,v,i)=>m|(v?1<<i:0),0);if(!bloodCombat('net_save_shape',flags))return null;");
 once("if (META.ended.indexOf(o.runId) >= 0 || CampaignMap.endHas(META.endH, o.runId)) return null;", "const ended=META.ended.indexOf(o.runId)>=0;if(!bloodCombat('net_resume_credit',+ended,+(!ended&&CampaignMap.endHas(META.endH,o.runId))))return null;");
 return whole;
};
