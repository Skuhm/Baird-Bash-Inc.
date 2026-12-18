// Run from the repo root with Node, playwright, Chromium and three@0.128.0.
// node tests/poses.cjs
// CHROMIUM_PATH and THREE_PATH may point to local copies.
// Serve only to an isolated browser context. Drive game time explicitly.
const { chromium } = require("playwright"),
  fs = require("fs"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 800 } }),
      errors = [];
    await p.route("**/*", (r) =>
      r.request().url().includes("three.min.js")
        ? r.fulfill({ path: process.env.THREE_PATH || require.resolve("three/build/three.min.js") })
        : r.request().url() === "http://localhost/"
          ? r.fulfill({
              contentType: "text/html",
              body: fs
                .readFileSync("index.html", "utf8")
                .replace("makeBody, animateBody, normSettings,", "PRESETS, makeBody, animateBody, normSettings,")
                .replace(
                  "requestAnimationFrame(frame);\n\n/* ================= TEST HOOK",
                  "/* ================= TEST HOOK",
                ),
            })
          : r.abort(),
    );
    p.on("pageerror", (e) => {
      console.log(e.message);
      errors.push(e.message);
    });
    p.on("console", message => {if(message.text().startsWith("Spider ")) console.log(message.text())});
    const ev = (s) => p.evaluate((s) => window.__T.ev(s), s);
    await p.goto("http://localhost/");
// Use the actual preset and campaign recipes in a disposable browser page.
const sheets=await ev(`(()=>{
 const T=THREE, r=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true,alpha:true});
 const poses=[['idle',0,'Rest'],['walk',.15,'Stride'],['attack',.27,'Wind-up'],['attack',.39,'Strike'],['attack',.65,'Recovery']];
 const sets=[['Dragon','Giant Spider','keeper'],['grub','crawler','charger','spitter','bomber','bulwark','spiker','floater','keeper']];
 r.setSize(320,242);r.setClearColor(0,0);
 return sets.map((ids,index)=>{
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'),width=1500,row=index?175:263;
  canvas.width=width;canvas.height=118+ids.length*row+(index?165:0);
  ctx.fillStyle='#121621';ctx.fillRect(0,0,width,canvas.height);
  function label(t,x,y,size,col){ctx.fillStyle=col;ctx.font='bold '+size+'px sans-serif';ctx.fillText(t,x,y)}
  label('BBI    /    '+(index?'THE CRAWL     •     GAME SCALE':'DRAGON, GIANT SPIDER & KEEPER     •     MOTION REVIEW'),25,40,24,'#ffdb6c');
  label(index?"1280 × 800   /   default zoom   /   native internal pixels   /   isolated campaign models":'Generated rigs   /   3⁄4 camera   /   scale held constant across each row',25,67,16,'#99abc7');
  poses.forEach((p,i)=>label(p[2]+'   '+p[1].toFixed(2)+' s',205+i*260,102,17,'#b6c6df'));
  ids.forEach((id,j)=>{
   const s=CRT.PRESETS.find(p=>p.name===id)?.s;
   const model=s?null:vbuild(id), b=s?CRT.makeBody(s):model.vc.gen,scene=new T.Scene(),bounds=new T.Box3();
   scene.add(model?model.g:b.root);scene.add(new T.AmbientLight(0xffffff,1));b.shadow.visible=false;
   const camera=new T.OrthographicCamera(-1,1,1,-1,.1,1000);
   camera.position.set(ISO.ox,ISO.oy,ISO.oz);camera.lookAt(0,0,0);camera.updateMatrixWorld();
   function pose(name,t){CRT.animateBody(b,name,t);scene.updateMatrixWorld(true)}
   if(id==="Giant Spider"){
    const point=new T.Vector3(), minima=[];
    if(b.legs.length!==8) throw Error("Expected eight legs");
    for(let frame=0;frame<=60;frame++){
     pose(frame?"walk":"idle",frame/60);
     let low=Infinity;
     for(const leg of b.legs)leg.j.traverse(o=>{
      const pos=o.geometry?.attributes.position;if(!pos)return;
      for(let k=0;k<pos.count;k++)low=Math.min(low,point.fromBufferAttribute(pos,k).applyMatrix4(o.matrixWorld).y);
     });
     if(!Number.isFinite(low))throw Error("Missing leg geometry");
     minima.push(low);
    }
    const rest=minima.shift();
    console.log("Spider lowest leg vertex relative to rest",Math.min(...minima)-rest,Math.max(...minima)-rest);
   }
   for(const [name,t] of poses){
    pose(name,t);b.rig.traverse(o=>{if(!o.geometry)return;
     const m=new T.Matrix4().multiplyMatrices(camera.matrixWorldInverse,o.matrixWorld);
     o.geometry.computeBoundingBox();bounds.union(o.geometry.boundingBox.clone().applyMatrix4(m));
    });
   }
   const size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
   const half=Math.max(size.y,size.x*242/320)*.53;
   camera.left=center.x-half*320/242;camera.right=center.x+half*320/242;
   camera.bottom=center.y-half;camera.top=center.y+half;camera.updateProjectionMatrix();
   const y=112+j*row, height=index&&id==="keeper"?340:row;
   ctx.fillStyle=j%2?'#202839':'#283246';ctx.fillRect(0,y,width,height-2);
   label(id[0].toUpperCase()+id.slice(1),25,y+height/2,21,'#f2f6ff');
   label(s?s.plan.toUpperCase():"CAMPAIGN",25,y+height/2+25,13,'#92b5d8');
   poses.forEach(([name,t],i)=>{
    pose(name,t);
    const w=index?228:Math.min(252,row*320/242),h=w*242/320;
    if(index){const dx=160/PIX.ppu,dy=height/2/PIX.ppu;r.setSize(320,height);camera.left=center.x-dx;camera.right=center.x+dx;camera.bottom=center.y-dy;camera.top=center.y+dy;camera.updateProjectionMatrix()}
    r.render(scene,camera);
    if(index){ctx.drawImage(r.domElement,32,0,256,height,177+i*260,y,256,height);return}
    ctx.drawImage(r.domElement,175+i*260+(260-w)/2,y+(row-h)/2,w,h);
   });
   CRT.disposeBody(b);
  });
  return canvas.toDataURL();
 });
})()`);
fs.mkdirSync("docs",{recursive:true});
sheets.forEach((data,i)=>fs.writeFileSync("docs/"+(i?"crawl":"motion")+".png",Buffer.from(data.split(",")[1],"base64")));
assert.deepEqual(errors,[]);
}finally{await b.close()}})()
