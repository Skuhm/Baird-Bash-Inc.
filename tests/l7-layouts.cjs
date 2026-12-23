const assert=require('node:assert/strict');
require('./l7-kit.cjs')(async p=>{
 const test=async (path,form,drop=0,seed=42)=>p.ev(`(()=>{
  const layout={path:${path},form:${form},drop:${drop}};
  g.rs=${seed};reseed(g.rs);RP.s=g.rs;
  startPractice(layout.drop?'plunge':'crawl',0,layout);
  if(layout.path && layout.path!==6) {
    if(!g.walkIn)throw Error('missing walk-in');
    const S=g.shape,a=g.walkIn,idx=(x,z)=>Math.floor((z-S.z0)/S.cd)*S.nx+Math.floor((x-S.x0)/S.cw);
    const start=idx(g.p.x,g.p.z),goal=idx(a.x,a.z),q=[start],prev=new Map([[start,-1]]);
    for(const i of q){if(i===goal)break;for(const j of [i-1,i+1,i-S.nx,i+S.nx])if(S.s[j]===0&&!prev.has(j)){q.push(j);prev.set(j,i)}}
    if(!prev.has(goal))throw Error('disconnected '+layout.path);
    const route=[];for(let j=goal;j!==start;j=prev.get(j))route.unshift(j);
    render();
    for(const j of route){
      for(let i=0;i<32 && g.walkIn;i++){
        const dx=S.x0+(j%S.nx+.5)*S.cw-g.p.x,dz=S.z0+(Math.floor(j/S.nx)+.5)*S.cd-g.p.z;
        if(Math.hypot(dx,dz)<.125)break;
        input.moveX=dx*4;input.moveY=dz*4;__T.step();
      }
    }
    input.moveX=input.moveY=0;
    if(g.walkIn)throw Error('blocked '+[layout.path,g.p.x,g.p.z,goal]);
    if(g.scene!=='room')throw Error('did not enter room');
    return route.length;
  }
  render();
  if(layout.drop)return g.ad.L.map(l=>[l.x,l.y,l.z,l.w,l.d]).join(';');
  return [g.shape?.form||0,g.scene,g.shape?.s.length];
 })()`);
 for(const seed of [42,319]){
  const lengths=[];for(let i=1;i<=15;i++)lengths.push(await test(i,0,0,seed));
  console.log('Walked routes',seed,lengths);
  let forms=[];for(let i=1;i<=16;i++)forms.push((await test(0,i,0,seed))[0]);
  console.log('Outlines',seed,forms);
  assert.deepEqual(forms,Array.from({length:16},(_,i)=>i+1));
  const drops=new Set();for(let i=1;i<=4;i++)drops.add(await test(0,0,i,seed));
  console.log('Shafts',seed,drops.size);assert.equal(drops.size,4);
 }
 console.log('PASS')
},{viewport:{width:568,height:320}});
