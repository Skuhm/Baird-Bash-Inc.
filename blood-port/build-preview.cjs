// Generate the experimental hybrid preview from the original pinned game.
// Usage: node blood-port/build-preview.cjs index.html /tmp/bbi-blood/index.html
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const input = process.argv[2], output = process.argv[3];
if (!input || !output || path.resolve(input) === path.resolve(output)) throw Error('Use separate original and output files');
const orig = fs.readFileSync(input, 'utf8');
const blob = crypto.createHash('sha1').update('blob '+Buffer.byteLength(orig)+'\0').update(orig).digest('hex');
if (blob !== 'd95d27c21d14ec4c97f37f8d07f58d6097c5fd69') throw Error('Unreviewed baseline '+blob);
const wasm = fs.readFileSync(path.join(__dirname,'campaign.wasm')).toString('base64');
const start = orig.indexOf('const CampaignMap = (() => {');
const end = orig.indexOf('/* ================= SECRETS',start);
if(start<0 || end<0) throw Error('Missing CampaignMap bounds');
let html = orig.slice(start,end);
function once(a,b) {
 if (html.split(a).length!==2) throw Error('Expected exactly one source match: '+a.slice(0,80));
 html=html.replace(a,b);
}
once('const CampaignMap = (() => {', `const BBI_BLOOD = (() => {
 const bytes = Uint8Array.from(atob('${wasm}'), c => c.charCodeAt(0));
 const mod = new WebAssembly.Module(bytes);
 const instance = new WebAssembly.Instance(mod, {});
 const e = instance.exports;
 if (e.__wasm_call_ctors) e.__wasm_call_ctors();
 const calls = {bracket:0, fight:0, rng:0, hash:0, endHash:0, gaps:0, reach:0, fightsFrom:0, depths:0, choose:0, finish:0, reward:0, credit:0};
 globalThis.__BBI_BLOOD = {calls, version:'Blood 0.0.27', active:true};
 return {e,calls};
})();
const CampaignMap = (() => {`);
once("    let a = u32(seed) || 0x9e3779b9;\n    return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };",
"    const {e,calls} = BBI_BLOOD; let a = e.bbi_rng_initial(u32(seed)) >>> 0;\n    return () => { calls.rng++; a = e.bbi_rng_next(a) >>> 0; return (e.bbi_rng_bits(a) >>> 0) / 4294967296; };");
once("    let i = 0; for (let k = 0; k < T.length; k++) if (w >= T[k].wins) i = k;\n    const b = T[i];",
"    let i = 0;\n    if (T === BRACKETS) { BBI_BLOOD.calls.bracket++; i = Math.floor(BBI_BLOOD.e.bbi_bracket(Math.min(w, 10)) / 1000); }\n    else for (let k = 0; k < T.length; k++) if (w >= T[k].wins) i = k;\n    const b = T[i];");
once("  function fightOrder(minis, mains) {\n    const out = []; let left = minis;",
"  function fightOrder(minis, mains) {\n    const b = BRACKETS.find(b => b.minis === minis && b.mains === mains);\n    if (b) { BBI_BLOOD.calls.fight++; let n = BBI_BLOOD.e.bbi_fight_code(b.wins) >>> 0; const out = []; while(n) {out.unshift(['','mini','main','chairman'][n % 4]); n = Math.floor(n / 4);} return out; }\n    const out = []; let left = minis;");
// Stage 2: native route seed/signature and durable end-ledger fingerprints.
once("  function hash(str) { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; }",
"  function hash(str) { BBI_BLOOD.calls.hash++; let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) h = BBI_BLOOD.e.bbi_hash_step(h, str.charCodeAt(i)); return h >>> 0; }");
once("    for (let i = 0; i < id.length; i++) { const c = id.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ c, 0x5bd1e995); b ^= b >>> 15; }",
"    BBI_BLOOD.calls.endHash++; for (let i = 0; i < id.length; i++) { const c = id.charCodeAt(i); a = BBI_BLOOD.e.bbi_hash_step(a,c); b = BBI_BLOOD.e.bbi_end_hash_step(b,c); }");
// Native gap allocation consumes exactly the same random draws in the same order.
// Nonstandard fixture domains retain the original JS algorithm.
once("  function stretchGaps(stretches, gaps, r, early) {", `  function stretchGaps(stretches, gaps, r, early) {
    if(Number.isInteger(stretches) && stretches>=0 && stretches<=15 && Number.isInteger(gaps) && gaps>=1 && gaps<=15) {
      let draws=0n; const raw=[]; let valid=true;
      for(let i=gaps-2;i>0;i--) {
        const value=r(); raw.push(value); const j=Math.floor(value*(i+1));
        if(!Number.isInteger(j)||j<0||j>i) valid=false;
        else draws|=BigInt(j)<<BigInt(i*4);
      }
      if(valid) {
        BBI_BLOOD.calls.gaps++;
        const packed=BBI_BLOOD.e.bbi_stretch_gaps(stretches,gaps,draws,early?1:0);
        return Array.from({length:gaps},(_,i)=>Number((packed>>BigInt(i*4))&15n));
      }
      // Nonstandard custom RNG replay without drawing a second time.
      let ix=0; const next=r; r=()=>ix<raw.length?raw[ix++]:next();
    }`);
// Stage 3: C ABI slices, actual graph traversal and transition decisions.
const graphBridge = `  // Native graph adapter preserves the existing JS map object/identities.
  function bloodGraph(map,root,mode) {
    if(!map || !map.nodes || !Array.isArray(map.rows)) return null;
    const ids=map.rows.flat();
    if(ids.some(id=>!map.nodes[id]) || ids.length!==Object.keys(map.nodes).length || new Set(ids).size!==ids.length) return null;
    if(mode!==2 && map.sx && map.sx.nodes) for(const id of Object.keys(map.sx.nodes)) if(!map.nodes[id]) ids.push(id);
    const n=ids.length, index=new Map(ids.map((id,i)=>[id,i])), edges=[], offsets=[0], flags=[];
    if(!index.has(root)||!n||n>4096) return null;
    for(const id of ids){
      const node=nodeOf(map,id);
      if(!node||!Array.isArray(node.next)||new Set(node.next).size!==node.next.length||node.next.some(t=>!index.has(t))) return null;
      // FightsFrom uses ordinary N[t] in the original. Preserve its behavior on nonstandard secret-link fixtures.
      if(mode===1 && node.next.some(t=>!map.nodes[t])) return null;
      const fight=!!FIGHT[node.kind];
      flags.push((fight?1:0)|((node.kind==='stretch'||fight)?2:0));
      for(const t of node.next)edges.push(index.get(t));
      offsets.push(edges.length);
    }
    if(edges.length>50000)return null;
    const {e,calls}=BBI_BLOOD;
    const input=Uint32Array.from(offsets.concat(flags,edges)), outStart=n+2*edges.length+n+1, words=outStart+2*n;
    const iPtr=e.blood_alloc(input.byteLength,16)>>>0,wPtr=e.blood_alloc(words*4,16)>>>0;
    if(!iPtr||!wPtr){if(iPtr)e.blood_free(iPtr,input.byteLength);if(wPtr)e.blood_free(wPtr,words*4);return null;}
    try {
      new Uint32Array(e.memory.buffer,iPtr,input.length).set(input);
      const count=e.bbi_graph_walk(n,index.get(root),mode,iPtr,input.length,wPtr,words)>>>0;
      if(count===0xffffffff || count>n)return null;
      const out=new Uint32Array(e.memory.buffer,wPtr,words);
      calls[['reach','fightsFrom','depths'][mode]]++;
      if(mode===2){const d={};for(let i=0;i<count;i++)d[ids[out[outStart+i*2]]]=out[outStart+i*2+1];return d;}
      return Array.from({length:count},(_,i)=>ids[out[outStart+i]]);
    }finally{e.blood_free(wPtr,words*4);e.blood_free(iPtr,input.byteLength);}
  }
  function bloodReward(s,key){BBI_BLOOD.calls.reward++;return BBI_BLOOD.e.bbi_reward_gate(+(s.owed.indexOf(key)>=0),+(s.paid.indexOf(key)>=0));}
`;
once("  function reach(map, id) {",graphBridge+"  function reach(map, id) {\n    const native=bloodGraph(map,id,0);if(native!==null)return new Set(native);");
once("  function fightsFrom(map, id) {","  function fightsFrom(map, id) {\n    const native=bloodGraph(map,id,1);if(native!==null)return native.map(t=>map.nodes[t]);");
once("  function depths(map) {","  function depths(map) {\n    const native=bloodGraph(map,map.start,2);if(native!==null)return native;");
once("    check(!run.end, 'the run is over');\n    check(rev === run.rev, 'stale choice');\n    check(!run.cur, 'finish the current stop first');",
"    BBI_BLOOD.calls.choose++; const gate=BBI_BLOOD.e.bbi_choose_gate(+!!run.end,+(rev===run.rev),+!!run.cur);\n    check(gate===0,['','the run is over','stale choice','finish the current stop first'][gate]);");
once("    check(!run.end, 'the run is over');\n    check(run.cur === id, 'that stop is not being played');",
"    BBI_BLOOD.calls.finish++; const gate=BBI_BLOOD.e.bbi_finish_gate(+!!run.end,+(run.cur===id));\n    check(gate===0,['','the run is over','that stop is not being played'][gate]);");
once("    if (res.won !== false) for (const name of res.rewards || []) {",
"    const effect=BBI_BLOOD.e.bbi_finish_effect(+(res.won!==false),+(nodeOf(map,id).kind==='chairman'));\n    if (effect&1) for (const name of res.rewards || []) {");
once("      if (s.owed.indexOf(key) < 0 && s.paid.indexOf(key) < 0) s.owed.push(key);",
"      if (bloodReward(s,key)===0) s.owed.push(key);");
once("    if (nodeOf(map, id).kind === 'chairman' && res.won !== false) s.end = 'win';","    if (effect&2) s.end = 'win';");
once("if (s.owed.indexOf(key) < 0 && s.paid.indexOf(key) < 0) { s.owed.push(key); added++; }",
"if (bloodReward(s,key)===0) { s.owed.push(key); added++; }");
once("    if (run.paid.indexOf(key) >= 0) return { run, ok: false, why: 'already paid' };\n    const i = run.owed.indexOf(key);\n    if (i < 0) return { run, ok: false, why: 'nothing owed' };",
"    const state=bloodReward(run,key);\n    if(state===2)return {run,ok:false,why:'already paid'};\n    if(state===0)return {run,ok:false,why:'nothing owed'};\n    const i=run.owed.indexOf(key);");
once("    if (!run || run.end !== 'win' || run.practice || L.runs.indexOf(run.runId) >= 0) return { ledger: L, counted: false };",
"    BBI_BLOOD.calls.credit++; if(!BBI_BLOOD.e.bbi_credit_gate(+!!run,+!!run?.practice,+!!run?.end,+(run?.end==='win'),+!!(run&&L.runs.indexOf(run.runId)>=0),1))return {ledger:L,counted:false};");
once("    if (!run || typeof run.runId !== 'string' || !run.runId || run.practice || !run.end || S.ended.indexOf(run.runId) >= 0 || endHas(S.endH, run.runId)) return { save: S, counted: false, won: false };\n    const won = run.end === 'win';",
"    const valid=!!(run&&typeof run.runId==='string'&&run.runId),seen=valid&&!run.practice&&!!run.end&&(S.ended.indexOf(run.runId)>=0||endHas(S.endH,run.runId));\n    BBI_BLOOD.calls.credit++;const outcome=BBI_BLOOD.e.bbi_credit_gate(+valid,+!!run?.practice,+!!run?.end,+(run?.end==='win'),+!!seen,0);\n    if(!outcome)return {save:S,counted:false,won:false};const won=outcome===2;");
fs.mkdirSync(path.dirname(output),{recursive:true});
fs.writeFileSync(output,require('./patch-network.cjs')(require('./patch-movement.cjs')(require('./patch-game.cjs')(require('./patch-progression.cjs')(require('./patch-status.cjs')(require('./patch-combat.cjs')(orig.slice(0,start)+html+orig.slice(end))))))));
console.log('Created hybrid Blood preview; original untouched');
