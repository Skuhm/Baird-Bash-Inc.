// Browser wall time including GPU synchronization via a one-pixel readback.
// Deliberately hold the simulation at a reproducible step for each render series.
const run=require('./l7-kit.cjs'),N=Number(process.env.N||24);
async function bench(width,height,style){
 await run(async p=>{
 const c=await p.context().newCDPSession(p);
 const heap=async()=>{await c.send('HeapProfiler.collectGarbage');return Math.round((await c.send('Runtime.getHeapUsage')).usedSize/10485.76)/100};
 const row={width,height,style};
 row.start=await p.ev(`(()=>{
 const gl=renderer.getContext(),px=new Uint8Array(4);renderer.info.autoReset=false;
 window.__l7Probe=()=>{
 renderer.info.reset();const t=performance.now();render();
 gl.readPixels(1,1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
 const {calls,triangles}=renderer.info.render,{textures,geometries}=renderer.info.memory;
 return {ms:performance.now()-t,calls,triangles,textures,geometries};
 };
 window.__l7Enter=()=>{reseed(42);RP.s=g.rs=42;__T.practice('crawl',0);g.countT=0;g.camInit=false;
 lookApply(true);for(let i=0;i<75;i++)__T.step();g.p.x=g.p.z=0;return __l7Probe()};
 const startup=__l7Probe();return {loadMs:Math.round(performance.now()),...startup}
 })()`);
 row.room=await p.ev('__l7Enter()');
 const frames=async()=>{
 let samples=[],last;
 for(let i=-3;i<N;i++){
  last=await p.ev("__l7Probe()");if(i>=0)samples.push(last.ms);
 }
 samples.sort((a,b)=>a-b);
 const mean=samples.reduce((a,b)=>a+b,0)/N;
 return {calls:last.calls,triangles:last.triangles,geometries:last.geometries,textures:last.textures,N,meanMs:+mean.toFixed(2),p50Ms:+samples[Math.floor(N*.5)].toFixed(2),p95Ms:+samples[Math.ceil(N*.95)-1].toFixed(2),fps:+(1000/mean).toFixed(2),heapMiB:await heap()};
 };
 row.standard=await frames();
 await p.ev(`clearList(g.enemies);for(let j=0;j<18;j++){const a=j*2.4,r=1.4+j*.12;spawnEnemy(['grub','spitter','charger','bulwark','bomber'][j%5],Math.sin(a)*r,Math.cos(a)*r,0)};startSwing({aim:true,ax:1,az:1});__l7Probe()`);
 row.crowd=await frames();
 row.transitions=[];
 for(let i=1;i<=12;i++){
 const r=await p.ev("__l7Enter()");if([1,4,8,12].includes(i))row.transitions.push({i,geometries:r.geometries,textures:r.textures,heapMiB:await heap()});
 }
 console.log(JSON.stringify(row));
 },{viewport:{width,height},style});
}
(async()=>{for(const [w,h] of [[960,600],[390,844]])for(const style of [0,1])await bench(w,h,style)})();
