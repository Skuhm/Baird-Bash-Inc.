// Reproducible offline launcher title/start gate; unlike other fixtures,
// do not use route interception. The launcher blocks network and remote tags.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
try{
const p=await b.newPage({viewport:{width:1100,height:750}}),errors=[],requests=[],responses=[];
p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>requests.push(r.url()));p.on('response',r=>responses.push(r.url()));
await p.addInitScript(()=>{window.requestAnimationFrame=()=>1;});
const url=process.argv[2];const res=await p.goto(url,{waitUntil:'domcontentloaded'});
assert(res.headers()['content-security-policy'].includes("connect-src 'none'"));
await p.getByText('Level 1 · Easy',{exact:true}).waitFor({state:'visible',timeout:30000});await p.getByText('Level 1 · Easy',{exact:true}).click({force:true});
const data=await p.evaluate(()=>({state:__T.state(),blood:__BBI_BLOOD,engine:window.__bbiBoot}));
assert.equal(data.state.mode,'play');assert.equal(data.blood.active,true);assert.equal(data.engine.three,'site');assert.deepEqual(errors,[]);assert(data.blood.calls.bracket>0);
const external=x=>x.filter(u=>/^https?:/.test(u)&&!u.startsWith(url));assert.deepEqual(external(requests),[]);assert.deepEqual(external(responses),[]);
console.log(JSON.stringify({status:'PASS',siteEngine:data.engine.three,mode:data.state.mode,ui:data.state.ui,wasm:data.blood.active,calls:data.blood.calls,externalHttpRequests:external(requests),externalHttpResponses:external(responses),pageErrors:errors},null,2));
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
