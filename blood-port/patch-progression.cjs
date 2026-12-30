// Actual production rule replacement, not a separate simulated progression.
module.exports=function patchProgression(whole){
 function once(a,b){if(whole.split(a).length!==2)throw Error('Progression patch expected one match: '+a.slice(0,90));whole=whole.replace(a,b)}
 function span(a,b,repl){const i=whole.indexOf(a),j=whole.indexOf(b,i+1);if(i<0||j<i||whole.indexOf(a,i+1)>=0)throw Error('Progression boundary '+a);whole=whole.slice(0,i)+repl+'\n'+whole.slice(j)}
 span('function buildCaps() {','/* a Duo needs',`const BLOOD_CAP_NAMES=['emberHit','tideHit','voltHit','burn','shock','chill','freeze','mark','adren','echo','cap'];
function bloodCapBits(c){let bits=0;for(let i=0;i<BLOOD_CAP_NAMES.length;i++)if(c[BLOOD_CAP_NAMES[i]])bits|=1<<i;return bits;}
function buildCaps(){
 const c={swing:1,dash:1,stomp:1,shot:1,fin:1,crit:1,kill:1};
 const L=id=>lv(id)>0,C=id=>hasCharm(id)>0;
 const flags=[EMBER_DMG.some(L),TIDE_DMG.some(id=>id!=='downpour'&&L(id)),['wire','tstomp','cap','static','sstep'].some(L)||hasInsp('spark'),L('downpour'),L('steam'),L('ignition'),L('redline'),C('hotwire'),C('hailstone'),L('reservoir'),C('groundwire'),L('chain'),C('tinder'),L('wildfire'),C('pilot'),C('pall'),C('wick'),C('rounds'),L('chill'),C('ballast'),L('freeze'),L('step'),C('tag'),C('tracer'),C('ashbrand'),C('coldread'),L('adren'),L('riptide')||hasInsp('flow')||C('ripple')||C('hightide')||hasMast('twice'),L('dance'),L('cap')].reduce((m,x,i)=>m|(x?1<<i:0),0);
 let seq=bloodCombat('progress_caps',flags);const order=[];while(seq){order.push(Number(seq&15n)-1);seq>>=4n;}for(const i of order.reverse())c[BLOOD_CAP_NAMES[i]]=1;return c;
}
const BLOOD_DUO={steam:[3,0],overheat:[4,0],dance:[384,0],shatter:[64,0],boilover:[0,520],redline:[128,0],ignition:[16,0],lowtide:[32,0],reservoir:[32,0],switchboard:[0,1152]};
const BLOOD_REQ={kindling:[40,0],exec:[192,0],chill:[22,0],freeze:[32,0],overload:[148,0],chain:[5,0]};
const BLOOD_CHARM={wick:[512,0],backdraft:[8,0],ashbrand:[8,0],hotwire:[8,0],pall:[128,0],pilot:[16,0],groundwire:[16,0],coldread:[32,0],hailstone:[32,0],rebound:[0,640]};
function bloodTrigger(c,rules,id,def){const row=Object.prototype.hasOwnProperty.call(rules,id)?rules[id]:[0,0];return !!bloodCombat('progress_trigger',bloodCapBits(c),row[0],row[1],def);}`);
 span('function duoWorks(P, c) {','/* a charm can', "function duoWorks(P,c){return bloodTrigger(c,BLOOD_DUO,P.id,1);}");
 span('function reqByCaps(P, c) {','/* a synergy charm', "function reqByCaps(P,c){return bloodTrigger(c,BLOOD_REQ,P.id,0);}");
 span('function charmWorks(C, c) {','function canTake(', "function charmWorks(C,c){return !C.syn||bloodTrigger(c,BLOOD_CHARM,C.id,1);}");
 span('function pwCap(def) {','/* Audit 2 03.30', "function pwCap(def){const r=g.pvp?g.mwPw:null,m=def?def.max:0;return bloodCombat('progress_cap',m,r==='balanced'?1:r==='open'?2:r==='base'?3:0,MW_OPEN_CAP);}");
 once("function rollRar() { const w = g.wk && g.wk.finds ? WK_FINDS : null; let r = PR() * 100; for (const k of ['c', 'u', 'r']) { r -= w ? w[k] : RAR[k].w; if (r < 0) return k; } return 'c'; }","function rollRar(){const w=g.wk&&g.wk.finds?WK_FINDS:null;return ['c','u','r'][bloodCombat('progress_rarity',PR(),w?w.c:RAR.c.w,w?w.u:RAR.u.w,w?w.r:RAR.r.w)];}");
 once("return i < o && w.old ? Math.min(w.old[i], w.cost[i]) : w.cost[i];","return i<o&&w.old?bloodCombat('progress_old_price',w.old[i],w.cost[i]):w.cost[i];");
 span('function wkShards(e, W, notes) {','/* Audit 3 A3-11',`function wkShards(e,W,notes){
 const kind=e.t==='room'?1:e.t==='mini'?2:e.t==='boss'?3:e.t==='chair'?4:0;
 const rv=e.rv&&!e.pr&&OptionalRisk.REVIEWS[e.rv]&&kind>=2&&kind<=4?OptionalRisk.REVIEWS[e.rv].pay.shards:0;
 const base=bloodCombat('progress_wk_base',kind,+!!e.pr,+!!e.c,+(e.z==='crawl'),e.d|0,rv);
 const m=bloodCombat('progress_wk_milestone',kind,+!!e.pr,+!!W.first,+(kind===3&&!e.pr&&WK_ZONES.indexOf(e.z)>=0&&W.marks.indexOf(e.z)<0),W.marks.length,+!!W.refund);
 let firsts=0;
 if(m&1){W.first=1;firsts+=16;}
 if(m&2){W.marks.push(e.z);firsts+=10;if(notes)notes.push('Refund mark: '+wkBossName(e.z)+' ('+Math.min(3,W.marks.length)+'/3)');}
 if(m&4){W.refund=1;if(notes)notes.push('Workshop refunds unlocked');}
 return {base,firsts};
}`);
 once("  if (META.shards < cost) { sfx('nope'); return false; }","  if(!bloodCombat('progress_afford',META.shards,cost)){sfx('nope');return false;}");
 once("function wkRefundPreview(sel) {",`function bloodReceipts(r,start,end){
 const values=Array.from({length:Math.max(0,end-start)},(_,i)=>r[start+i]|0),e=BBI_BLOOD.e,bytes=values.length*4;let ptr=0;
 if(bytes){ptr=e.blood_alloc(bytes,16)>>>0;if(!ptr)throw Error('Blood receipt allocation');new Int32Array(e.memory.buffer,ptr,values.length).set(values)}
 try{return bloodCombat('progress_receipts',ptr,values.length)}finally{if(ptr)e.blood_free(ptr,bytes)}
}
function wkRefundPreview(sel) {`);
 once("for (let i = n - k; i < n; i++) back += r[i] | 0;","back+=bloodReceipts(r,n-k,n);");
 once("META.shards += r.slice(n - k, n).reduce((s, v) => s + (v | 0), 0);","META.shards+=bloodReceipts(r,Math.max(0,Math.min(r.length,n-k)),Math.min(r.length,n));");
 once("  if (R && R.busy) return 'busy';\n  if (!META.wk.refund) return 'locked';\n  if (SAVE.hold && SAVE.acct) { wkHoldSet(R, 'err', 'refund'); renderWorkshop(); return 'waiting'; }","  const gate=bloodCombat('progress_refund_gate',(R&&R.busy?1:0)|(META.wk.refund?2:0)|(SAVE.hold&&SAVE.acct?4:0)|(tok===META.wk.rev?8:0));\n  if(gate===1)return 'busy';if(gate===2)return 'locked';if(gate===3){wkHoldSet(R,'err','refund');renderWorkshop();return 'waiting';}");
 once("  if (tok !== META.wk.rev) { if (R)","  if (gate===4) { if (R)");
 once("function rerollCost(rr) { return Math.max(1, Math.round((TUNE.rerollBase + ((rr === undefined ? g.rerolls : rr) | 0)) * priceMul())); }","function rerollCost(rr){return bloodCombat('progress_cost',TUNE.rerollBase+((rr===undefined?g.rerolls:rr)|0),priceMul());}");
 once("  const v = Math.max(1, Math.round(c * priceMul()));\n  return it.b === 'uc' ? Math.max(1, Math.round(v * RunServices.CLOSET.under)) : it.b === 'exec' ? Math.max(1, Math.round(v * RndLounge.LOUNGE.preferredOff)) : v;","  const v=bloodCombat('progress_cost',c,priceMul());return it.b==='uc'?bloodCombat('progress_cost',v,RunServices.CLOSET.under):it.b==='exec'?bloodCombat('progress_cost',v,RndLounge.LOUNGE.preferredOff):v;");
 span('function sellValue(id) {','function renderShop()', "function sellValue(id){const cap=g.svc&&g.svc.cap?g.svc.cap[id]:undefined;return bloodCombat('progress_sell',CH[id].cost,priceMul(),cap||0,+(typeof cap==='number'&&cap>=0));}");
 return whole;
};
