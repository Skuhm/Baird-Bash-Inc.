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
 const calls = {bracket:0, fight:0, rng:0};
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
fs.mkdirSync(path.dirname(output),{recursive:true});
fs.writeFileSync(output,orig.slice(0,start)+html+orig.slice(end));
console.log('Created hybrid Blood preview; original untouched');
