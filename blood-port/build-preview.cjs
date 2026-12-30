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
 const calls = {bracket:0, fight:0, rng:0, hash:0, endHash:0, gaps:0};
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
fs.mkdirSync(path.dirname(output),{recursive:true});
fs.writeFileSync(output,orig.slice(0,start)+html+orig.slice(end));
console.log('Created hybrid Blood preview; original untouched');
