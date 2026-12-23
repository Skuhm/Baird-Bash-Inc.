/* BBI Tower | Authored L6 voxel rigs and joint motion. No game loop or studio. */
if (window.THREE) window.BBITower = (() => {
'use strict';
const L4={ rebuild13:true, creatures12:true,
 tower:true,zoom8:1,anatomy:true,office:true, active:true,opts:{body:true,detail:true,paint:true,material:true,light:true,ao:true,ink:true,shadow:true,motion:true,fx:true,tiles:true,trim:true,wear:true,band:true},
 speed:1,loop:false,refresh:null,play:null,
 get(key){return !!(this.active&&this.opts[key])}
};
const CRT = (() => {
if (!window.THREE) return null;
const T=THREE,PI=Math.PI,R=Math.round;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const eOut=t=>1-(1-t)*(1-t),eIn=t=>t*t,eIO=t=>t<.5?2*t*t:1-2*(1-t)*(1-t);
const seg=(t,a,b)=>clamp((t-a)/(b-a),0,1);
const backOut=t=>{const c=1.70158,u=t-1;return 1+(c+1)*u*u*u+c*u*u;};

/* ---------- colors ---------- */
/* bit 24 marks a glowing cube (eyes, flames, cores): it skips the lighting */
const GLOWBIT=0x1000000;
const hx=c=>typeof c==='number'?c:parseInt(String(c).replace('#',''),16);
const toHex=n=>'#'+(hx(n)&0xffffff).toString(16).padStart(6,'0');
const glow=c=>(hx(c)&0xffffff)|GLOWBIT;
function shade(c,k){c=hx(c)&0xffffff;const f=s=>clamp(R(((c>>s)&255)*k),0,255);return (f(16)<<16)|(f(8)<<8)|f(0);}
function mixc(a,b,t){a=hx(a)&0xffffff;b=hx(b)&0xffffff;const f=s=>R(((a>>s)&255)*(1-t)+((b>>s)&255)*t);return (f(16)<<16)|(f(8)<<8)|f(0);}
const lum=c=>{c=hx(c)&0xffffff;return (((c>>16)&255)*.3+((c>>8)&255)*.59+(c&255)*.11)/255;};
/* fixed material colors, deep like the island clip palette */
const M={eye:0x15101c,bone:0xe3d8bf,bone2:0xb3a385,steel:0x9aa1ad,steel2:0x6e7380,iron:0x4a4e58,gold:0xd2a63e,gold2:0xa87a2a,wood:0x8a5a33,wood2:0x5a3a22,straw:0xd6b244,straw2:0xb08a34,leaf:0x4c9f5c,leaf2:0x2b5c34,flame:0xffb43a,flame2:0xff6a1f,white:0xebebe6,dark:0x231b16,red:0xc63f46,pink:0xdc6b96,linen:0xe0d6c4,coal:0x34383f,glass:0xbfe3e8,teeth:0xf2ecd8,tongue:0xd0485a};

/* ---------- voxel grid ---------- */
const K=(x,y,z)=>((x+512)*1024+(y+512))*1024+(z+512);
class Vox{
 constructor(){this.m=new Map();}
 set(x,y,z,c){this.m.set(K(x,y,z),[x,y,z,hx(c)]);return this;}
 get(x,y,z){return this.m.get(K(x,y,z));}
 has(x,y,z){return this.m.has(K(x,y,z));}
 del(x,y,z){this.m.delete(K(x,y,z));return this;}
 box(x0,y0,z0,sx,sy,sz,c){for(let x=x0;x<x0+sx;x++)for(let y=y0;y<y0+sy;y++)for(let z=z0;z<z0+sz;z++)this.set(x,y,z,c);return this;}
 /* filled ellipsoid inside the box x0..x0+sx etc. */
 ell(x0,y0,z0,sx,sy,sz,c,k){k=k||1.06;const cx=x0+sx/2,cy=y0+sy/2,cz=z0+sz/2;
  for(let x=x0;x<x0+sx;x++)for(let y=y0;y<y0+sy;y++)for(let z=z0;z<z0+sz;z++){const a=(x+.5-cx)/(sx/2),b=(y+.5-cy)/(sy/2),d=(z+.5-cz)/(sz/2);if(a*a+b*b+d*d<=k)this.set(x,y,z,c);}return this;}
 paint(x,y,z,c){const v=this.get(x,y,z);if(v)v[3]=hx(c);return this;}
 /* paint the first cube met going in -z from the front */
 front(x,y,c,zmax){for(let z=zmax==null?64:zmax;z>=-64;z--){const v=this.get(x,y,z);if(v){v[3]=hx(c);return z;}}return null;}
 list(){return [...this.m.values()];}
 bounds(){let a=[1e9,1e9,1e9],b=[-1e9,-1e9,-1e9];for(const [x,y,z] of this.m.values()){a=[Math.min(a[0],x),Math.min(a[1],y),Math.min(a[2],z)];b=[Math.max(b[0],x),Math.max(b[1],y),Math.max(b[2],z)];}return {x0:a[0],y0:a[1],z0:a[2],x1:b[0],y1:b[1],z1:b[2]};}
 add(o,dx,dy,dz){for(const [x,y,z,c] of o.m.values())this.set(x+(dx||0),y+(dy||0),z+(dz||0),c);return this;}
}

/* ---------- merge one part's cubes into one mesh (hidden faces dropped) ---------- */
const FACES=[
 {n:[1,0,0],v:[[1,0,0],[1,1,0],[1,1,1],[1,0,1]]},{n:[-1,0,0],v:[[0,0,0],[0,0,1],[0,1,1],[0,1,0]]},
 {n:[0,1,0],v:[[0,1,0],[0,1,1],[1,1,1],[1,1,0]]},{n:[0,-1,0],v:[[0,0,0],[1,0,0],[1,0,1],[0,0,1]]},
 {n:[0,0,1],v:[[0,0,1],[1,0,1],[1,1,1],[0,1,1]]},{n:[0,0,-1],v:[[0,0,0],[0,1,0],[1,1,0],[1,0,0]]}];
for(const f of FACES){const [a,b,c]=f.v,u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],w=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
 const cr=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];if(cr[0]*f.n[0]+cr[1]*f.n[1]+cr[2]*f.n[2]<0)f.v.reverse();}
/* each cube gets its own small shade (+-4.5%, like the island blocks), fixed by its position */
function jit(x,y,z,salt){let h=Math.imul(x*73856093^y*19349663^z*83492791^salt,2654435761)>>>0;h^=h>>>15;h=Math.imul(h,2246822519)>>>0;h^=h>>>13;return 1+((h&1023)/1023-.5)*.09;}
function makeArtDetail(level) {
 const enabled=level>0, cache=new Map();
 const faces=[
 {n:[1,0,0],v:[[1,0,0],[1,1,0],[1,1,1],[1,0,1]]},{n:[-1,0,0],v:[[0,0,0],[0,0,1],[0,1,1],[0,1,0]]},
 {n:[0,1,0],v:[[0,1,0],[0,1,1],[1,1,1],[1,1,0]]},{n:[0,-1,0],v:[[0,0,0],[1,0,0],[1,0,1],[0,0,1]]},
 {n:[0,0,1],v:[[0,0,1],[1,0,1],[1,1,1],[0,1,1]]},{n:[0,0,-1],v:[[0,0,0],[0,1,0],[1,1,0],[1,0,0]]}];
 function hash(x,y,z,s=0){let h=Math.imul((Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791)^s)|0,2654435761);h^=h>>>15;h=Math.imul(h,2246822519);h^=h>>>13;return(h>>>0)/4294967296;}
 function density(count){return level===2&&count<=850?5:3;}
 // Refine the existing recipes without touching their random stream, pivots or collision data.
 function each(grid,mode,emit,surface,s=0,force){
  const k=force||density(grid.m.size),mid=k>>1,hi=k-1;
  for(const [x,y,z,color] of grid.m.values()){
   const open=faces.map(f=>!grid.has(x+f.n[0],y+f.n[1],z+f.n[2]));
   if(!open.some(Boolean))continue;
   if(surface)surface(x,y,z,color);
   const glow=!!(color&0x1000000),h=hash(x,y,z,s),face=grid.artFace;
   const cut=(i,j,l)=>{
    if(glow||j===0)return false;
    // Sculpt only bare skin at the perimeter of the actual human head; hats, hair, masks and equipment stay untouched.
    if(face && color===face.skin && y>=0 && y<face.size && x>=0 && x<face.size && z>=0 && z<face.size){
      const a=(x===0&&i===0&&open[1])||(x===face.size-1&&i===hi&&open[0]);
      const b=(z===0&&l===0&&open[5])||(z===face.size-1&&l===hi&&open[4]);
      if(a&&b&&y<face.size-1)return true;
    }
    if((mode==='armor'||mode==='stone')&&open[2]&&j===hi&&((i===0&&open[1])||(i===hi&&open[0]))&&((l===0&&open[5])||(l===hi&&open[4])))return true;
    if((mode==='wood'||mode==='stone')&&h<.28){
     if(j===mid&&l===mid&&((i===0&&open[1])||(i===hi&&open[0])))return true;
     if(j===mid&&i===mid&&((l===0&&open[5])||(l===hi&&open[4])))return true;
    }
    return false;
   };
   function occupied(i,j,l){return i>=0&&i<k&&j>=0&&j<k&&l>=0&&l<k?!cut(i,j,l):grid.has(x+Math.floor(i/k),y+Math.floor(j/k),z+Math.floor(l/k));}
   for(let i=0;i<k;i++)for(let j=0;j<k;j++)for(let l=0;l<k;l++){
    if(cut(i,j,l))continue;
    const X=x*k+i,Y=y*k+j,Z=z*k+l;
    const tone=glow?1:1+(hash(X,Y,Z,s+13)-.5)*(mode==='head'?.035:.045)+(hash(Math.floor(X/2),mode==='wood'?Math.floor(Y/(k*3)):Math.floor(Y/2),Math.floor(Z/2),s+29)-.5)*(mode==='wood'?.14:mode==='stone'?.12:mode==='cloth'?.09:.045);
    for(const f of faces){
     if(occupied(i+f.n[0],j+f.n[1],l+f.n[2]))continue;
     let ink=color,light=tone;
     if(face && f.n[2]===1 && z===face.front && (x===face.xl||x===face.xr) && y===face.ey && color===face.eye && !glow && face.eye!==face.skin){
       // The eye shape uses the finer grid: an eyelid at the top and small skin corners, without changing the original eye placement.
       if(j===hi&&(i===0||i===hi))ink=face.skin;
       else if(k>=5&&i===hi-1&&j===hi-1){ink=0xe8d8c6;light=1;}
     }
     emit(f.v.map(v=>[x+(i+v[0])/k,y+(j+v[1])/k,z+(l+v[2])/k]),f.n,ink,light);
    }
   }
  }
  const f=grid.artFace;
  if(f&&f.nose){
    const y=f.ey-0.32, z=f.front+1, cx=f.size/2, w=.26, h=.55, depth=.24;
    const emitBox=(x0,y0,z0,x1,y1,z1,col,skip)=>{for(const face of faces){if(skip&&skip(face.n))continue;emit(face.v.map(v=>[v[0]?x1:x0,v[1]?y1:y0,v[2]?z1:z0]),face.n,col,1);}};
    emitBox(cx-w,y-h/2,z,cx+w,y+h/2,z+depth,f.skin,n=>n[2]<0);
  }
 }
 function block(T,size,mode){
  const key=size+'|'+mode;if(cache.has(key))return cache.get(key);
  const p=[],n=[],idx=[],g={m:new Map([[0,[0,0,0,0xffffff]]]),has:(x,y,z)=>x===0&&y===0&&z===0};
  each(g,mode,(v,no)=>{const off=p.length/3;for(const q of v){p.push((q[0]-.5)*size,(q[1]-.5)*size,(q[2]-.5)*size);n.push(...no);}idx.push(off,off+1,off+2,off,off+2,off+3);},null,37,3);
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(n,3));geo.setIndex(idx);geo.computeBoundingSphere();cache.set(key,geo);return geo;
 }
 return {enabled,level,each,block,density};
}

const detail10=[0,1,2].map(makeArtDetail);
function voxelGeometry(vox,pivot,salt,clean=false,mode='organic'){
 const P=[],N=[],C=[],G=[],I=[],surf=[],[px,py,pz]=pivot;salt=salt|0;
 const ART_DETAIL=detail10[salt&&L4.active?(L4.mesh10||0):0];
 if(ART_DETAIL.enabled)ART_DETAIL.each(vox,mode,(verts,n,c0,k)=>{
  const gl=c0&GLOWBIT?1:0,c=c0&0xffffff,i=P.length/3;
  const r=Math.min(1,((c>>16)&255)/255*k),g=Math.min(1,((c>>8)&255)/255*k),bb=Math.min(1,(c&255)/255*k);
  for(const q of verts){P.push(q[0]-px,q[1]-py,q[2]-pz);N.push(...n);C.push(r,g,bb);G.push(gl);}
  I.push(i,i+1,i+2,i,i+2,i+3);
 },(x,y,z,c)=>surf.push([x+.5-px,y+.5-py,z+.5-pz,c&0xffffff]),salt);
 else {
  // Greedy rectangular patches. Only coalesce coplanar faces with identical
  // pigment, illumination and contact shade, within one articulated part.
  const planes=FACES.map(()=>new Map());
  for(const [x,y,z,c0] of vox.m.values()){
   let open=false;
   for(let j=0;j<6;j++){
    const [dx,dy,dz]=FACES[j].n;
    if(vox.has(x+dx,y+dy,z+dz))continue;
    const ao=!(c0&GLOWBIT)&&dy!==1&&vox.has(x+dx,y+1,z+dz);
    planes[j].set(K(x,y,z),ao?c0|0x2000000:c0);open=true;
   }
   if(open)surf.push([x+.5-px,y+.5-py,z+.5-pz,c0&0xffffff]);
  }
  for(const [j,plane] of planes.entries()){
   const f=FACES[j],u=f.n[0]?1:0,v=f.n[2]?1:2,steps=[1048576,1024,1],du=steps[u],dv=steps[v];
   for(const [key,c0] of plane){
    const [x,y,z]=vox.m.get(key),gl=c0&GLOWBIT?1:0,c=c0&0xffffff;
    const k=(gl||clean?1:jit(x,y,z,salt))*(c0&0x2000000?.86:1);
    let w=1,h=1;
    if(clean||gl){
     while(plane.get(key+w*du)===c0)w++;
     rows:for(;;h++)for(let n=0;n<w;n++)if(plane.get(key+h*dv+n*du)!==c0)break rows;
     for(let m=0;m<h;m++)for(let n=0;n<w;n++)plane.delete(key+m*dv+n*du);
    }
    const span=[1,1,1];span[u]=w;span[v]=h;
    const r=Math.min(1,((c>>16)&255)/255*k),g=Math.min(1,((c>>8)&255)/255*k),bb=Math.min(1,(c&255)/255*k),i=P.length/3;
    const finish=gl?1:mode==='armor'||c===M.steel||c===M.iron||c===M.gold?.37:mode==='cloth'?.12:0;
    for(const q of f.v){
     P.push(x+q[0]*span[0]-px,y+q[1]*span[1]-py,z+q[2]*span[2]-pz);
     N.push(...f.n);C.push(r,g,bb);G.push(finish);
    }
    I.push(i,i+1,i+2,i,i+2,i+3);
   }
  }
 }
 const geo=new T.BufferGeometry();geo.cells8=vox.list();geo.pivot8=pivot.slice();geo.userData.subdivided=ART_DETAIL.enabled;
 geo.setAttribute('position',new T.Float32BufferAttribute(P,3));
 geo.setAttribute('normal',new T.Float32BufferAttribute(N,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(C,3));
 geo.setAttribute('aGlow',new T.Float32BufferAttribute(G,1));
 geo.setIndex(P.length/3>65535?new T.Uint32BufferAttribute(I,1):new T.Uint16BufferAttribute(I,1));
 geo.computeBoundingBox();geo.computeBoundingSphere();
 return {geo,surf};
}

/* ---------- material: the islands' light (sky .48 + sun .64 from (3,10,6.5)), snapped to 4 steps, with hurt flash ---------- */
const SUN=new T.Vector3(3,10,6.5).normalize();
const BAYER=`float b2(vec2 a){a=floor(a);return fract(dot(a,vec2(.5,a.y*.75)));}
float b4(vec2 a){return b2(.5*a)*.25+b2(a);}
float b8(vec2 a){return b4(.5*a)*.25+b2(a);}`;
function makeVoxelMaterial(){
 return new T.ShaderMaterial({vertexColors:true,
  uniforms:{uSun:{value:SUN},uFlash:{value:0},uFlashC:{value:new T.Color(1,1,1)}},
  vertexShader:`attribute float aGlow;varying vec3 vC;varying vec3 vN;varying float vG;
void main(){vec4 p=vec4(position,1.0);vec3 n=normal;
#ifdef USE_INSTANCING
p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
#endif
vC=vec3(1.0);
#ifdef USE_COLOR
vC=color;
#endif
#ifdef USE_INSTANCING_COLOR
vC*=instanceColor;
#endif
vG=aGlow;vN=mat3(modelMatrix)*n;gl_Position=projectionMatrix*viewMatrix*modelMatrix*p;}`,
  fragmentShader:`uniform vec3 uSun;uniform float uFlash;uniform vec3 uFlashC;varying vec3 vC;varying vec3 vN;varying float vG;
void main(){vec3 n=normalize(vN);
vec3 L=mix(vec3(.55,.61,.73),vec3(.98,.99,1.),.5*n.y+.5)*.57+vec3(1.,.948,.866)*.61*max(dot(n,uSun),0.);
float l=dot(L,vec3(.3,.59,.11)),q=l>.90?1.04:l>.70?.82:l>.49?.64:l>.34?.49:.37;
vec3 c=vG>.5?vC:min(vC*L*(q/max(l,.01)),vec3(1.));
float rim7=max(0.,dot(n,normalize(vec3(-.66,.24,-.71))));
float metal=step(.3,vG)*(1.-step(.5,vG));
float cloth=step(.08,vG)*(1.-step(.3,vG));
c+=vec3(.065,.087,.115)*rim7*(1.-.58*cloth);
c+=metal*vec3(.115,.115,.105)*smoothstep(.69,.93,dot(n,normalize(vec3(.15,.87,.39))));
gl_FragColor=vec4(mix(c,uFlashC,uFlash),1.0);}`});
}

/* ---------- soft dithered shadow, the same as the islands': a full core fading out through three greys ---------- */
/* written with alpha .4 so the outline pass skips it; uS fades it, uK sets how dark */
function makeDitherShadow(){
 const geo=new T.PlaneGeometry(2,2);geo.rotateX(-PI/2);
 const mat=new T.ShaderMaterial({depthWrite:false,
  uniforms:{uS:{value:1},uK:{value:.95},uC:{value:new T.Color(0xe1e1e3)},uC2:{value:new T.Color(0xd8d8db)},uC3:{value:new T.Color(0xcfcfd3)}},
  vertexShader:'varying vec2 vP;void main(){vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:`uniform float uS,uK;uniform vec3 uC,uC2,uC3;varying vec2 vP;
${BAYER}
void main(){float bd=b8(gl_FragCoord.xy);float r=length(vP);
float l=floor((1.-smoothstep(.4,1.,r))*uK*uS*3.+bd);if(l<1.)discard;
gl_FragColor=vec4(l<2.?uC:(l<3.?uC2:uC3),.4);}`});
 const m=new T.Mesh(geo,mat);m.position.y=0.03;m.renderOrder=-1;return m;
}

/* ---------- rig building blocks ---------- */
function J(b,parent,x,y,z,name){const j=new T.Object3D();j.position.set(x,y,z);j.userData.j=1;parent.add(j);if(name)b.j[name]=j;return j;}
let partSalt=1;
// Integer-grid finishing, applied after each recipe and before the original mesher.
// Office fantasy. Recipes attach to the original joints and use local voxel dimensions.
const paper5=0xfff1d6,ink5=0x21213b,gold5=0xf6b94a,edge5=0xffe691,red5=0xd93d39,tab5=0x19aaa9;
function role5(s){
 return s.plan==='lizard'&&s.kind==='dragon'?'dragon':s.plan==='golem'&&s.kind==='stone'?'golem':
 s.plan==='human'&&(s.parts.hat==='wizard'||s.parts.outfit==='robe'&&s.parts.main==='staff')?'mage':'';
}
function block5(v,x,y,z,w,h,d,col,cut=1){
 for(let j=0;j<h;j++)for(let i=0;i<w;i++)for(let k=0;k<d;k++){
  const a=Math.min(i,w-1-i),b=Math.min(j,h-1-j),c=Math.min(k,d-1-k);
  if(a+c<cut||Math.min(a+b,b+c)<cut-1)continue;
  v.set(x+i,y+j,z+k,col)
 }
 return v
}
function officePart(b,v,name,pivot){
 const role=b.office;if(!role)return false;
 const s=b.s,c={};for(const k in s.colors)c[k]=hx(s.colors[k]);
 const {x0,x1,y0,y1,z0,z1}=v.bounds(),w=x1-x0+1,h=y1-y0+1,d=z1-z0+1;
 const m=Math.floor((x0+x1)/2),n=Math.floor((z0+z1)/2),K=s.cut5||0;
 const hi=c.main,deep=mixc(c.main,ink5,.55),light=glow(0x79f9f5);
 const garment=b.lookItems;
 if(role==='mage'){
  if(name==='head'&&garment.hat==='wizard'){
   const a=R(pivot[0]*2),mid=Math.floor((a-1)/2),ey=Math.floor(a*.42),rim=Math.max(5,Math.ceil(a*.79)),y=a-1;
   for(const [x,j,z] of v.list())if(j>=y)v.del(x,j,z);
   // Upturned brim, folded asymmetric crown, silk band and nib-shaped brass clasp.
   const bend=K===1?-1:1;
   for(let x=-rim;x<=rim;x++)for(let z=-rim;z<=rim;z++){
    const r=(x/rim)**2+(z/(rim*.87))**2;
    if(r>1.08)continue;
    const j=y+(Math.abs(x)===rim||z<-rim*.71?1:0);
    v.set(mid+x,j,mid+z,c.main);
    if(r<.67)v.set(mid+x,j+1,mid+z,c.main);
   }
   let end=0;
   const layers=[4,4,3,3,2,2,1,1,0];
   for(let j=0;j<layers.length;j++){
    const half=layers[j],o=bend*Math.max(0,j-3),col=j===1?deep:c.main;
    end=o;
    for(let x=-half;x<=half;x++)for(let z=-half;z<=half;z++)if(x*x+z*z<=half*half+half*.45){
     v.set(mid+x+o,y+1+j,mid+z-(j>4?1:0),x===-half&&j>2?hi:col)
    }
   }
   v.set(mid+end+bend,y+9,mid-1,c.main).set(mid+end+2*bend,y+8,mid-1,c.main);
   if(garment.face==='none'&&s.traits.eyes==='auto'&&a>=6){
    for(const x of [1,a-2])v.box(x,ey-1,a-1,1,2,1,c.eye)
   }
   return true
  }
  if(name==='torso'&&garment.outfit==='robe'){
   for(const t of v.list())t[3]=c.main;
   v.box(m-1,h-2,z1,3,2,1,paper5);v.box(m,2,z1+1,1,h-3,1,c.trim);
   v.set(m,h-2,z1,c.trim);
   return true
  }
  if(name==='skirtP'){
   for(const [x,y,z] of v.list()){
    if(y===0||y===1)v.del(x,y,z);
    else if(z===z1&&Math.abs(x-m)<=1&&y<5)v.del(x,y,z);
    else v.paint(x,y,z,c.main)
   }
   return true
  }
  if(/^arm[LR]$/.test(name)&&garment.outfit==='robe'){
   for(const t of v.list())t[3]=t[1]===0?c.skin:c.main;
   v.box(x0,1,z0,w,1,d,c.trim);
   return true
  }
  if(name==='handRP'&&garment.main==='staff'){
   v.m.clear();
   v.box(0,-6,0,1,16,1,ink5).box(-1,8,0,3,1,1,gold5);
   for(let j=0;j<7;j++){
    const a=[1,1,2,2,1,1,0][j];
    v.box(-a,10+j,0,2*a+1,1,1,gold5)
   }
   v.box(0,13,0,1,3,1,ink5);
   return true
  }
  if(name==='handLP'&&garment.off==='book'){
   v.m.clear();v.box(-2,-2,0,5,6,2,0x21475e).box(-1,-2,1,4,6,1,paper5).box(-2,-2,2,5,6,1,0x177780);
   v.box(-1,1,3,3,1,1,gold5).set(1,4,1,red5);
   return true
  }
 }
 if(role==='golem'){
  const stone=mixc(c.main,0x8192a9,.45),rock=mixc(c.second,0x394960,.6),cap=mixc(stone,0xe3e8ec,.21),iron=mixc(c.second,ink5,.72);
  if(name==='torso'){
   v.m.clear();const a=R(pivot[0]*2),f=R(pivot[2]*2);
   block5(v,0,0,0,a,h,f,rock);
   block5(v,-1,h-3,-1,a+2,3,f+2,stone,2);
   const l=Math.floor(a/2);
   // Two quiet recessed drawer fronts and a single metal pull on each.
   for(let row=0;row<2;row++){
    const y=1+row*4;
    v.box(1,y,f-1,a-2,3,2,stone);
    v.box(l-2,y+1,f+1,4,1,1,row===0?0xd7ac63:iron);
   }
   return true
  }
  if(name==='head'&&garment.hat==='none'&&s.traits.horns==='auto'){
   const a=R(pivot[0]*2);v.m.clear();
   block5(v,-1,0,0,a+2,a,a,rock);
   block5(v,-1,a-2,-1,a+2,4,a+2,cap,1);
   v.box(0,1,a-1,a,Math.max(2,a-3),1,ink5);
   if(s.traits.eyes!=='none')for(const x of [0,a-2])v.box(x,2,a,2,1,1,glow(c.eye));
   v.box(0,0,a-1,a,1,1,rock);
   return true
  }
  if(/^arm[LR]$/.test(name)){
   const side=name==='armL'?1:-1,A=R(pivot[0]*2),L=R(pivot[1]),cx=Math.floor(A/2);
   v.m.clear();
   const fx=cx+side,fy=Math.max(4,R(L*.44)),size=A+3;
   block5(v,0,2,0,A,L-2,A,iron);
   block5(v,-2,L-4,-2,A+4,7,A+4,stone,1);
   block5(v,fx-Math.floor(size/2),0,0,size,fy,size,rock,1);
   for(let i=-1;i<=1;i++){
    const x=fx+i*2;
    v.box(x-1,1,size-1,2,Math.max(2,fy-2),2,rock)
   }
   v.box(fx-side*3,1,size-3,2,3,2,rock);
   return true
  }
  if(/^leg[LR]$/.test(name)){
   block5(v,-1,0,-1,w+2,2,d+3,rock);
   return true
  }
 }
 return false
}
function drake5(b,v,name,p){
 const s=b.s,c={};for(const key in s.colors)c[key]=hx(s.colors[key]);
 const color=c.main,mid=c.main,shade5=mixc(c.main,ink5,.56),dark=mixc(c.second,ink5,.55),tan=0xe5cdab,ivory=0xffedc9,spot=color;
 const K=s.cut5||0,a=R(p[0]*2),D0=R(p[2]*2);
 if(name==='torso'){
  const h=R(p[1]*2),d=D0,center=(a-1)/2;v.m.clear();
  for(let z=0;z<d;z++){
   const r=z/d,rad=1+Math.sin(r*PI)*.16-(r<.2?.14:0);
   for(let x=-2;x<a+2;x++)for(let y=-1;y<=h;y++){
    const dx=(x-center)/(a*.48*rad),dy=(y-h*.43)/((h*.5+.4)*rad);
    if(dx*dx+dy*dy>1.02)continue;
    let col=dy<-.4?ivory:Math.abs(dx)>.69?shade5:color;
    if(y>=h-1&&Math.abs(dx)<.58)col=mid;
    v.set(x,y,z,col)
   }
  }
  return true
 }
 if(/^leg/.test(name)){
  const front=name.includes('F'),L=R(p[1]),W=R(p[0]*2),extra=front?0:1;
  v.m.clear();
  const dz=front?1:-1,side=name.includes('L')?1:-1;
  block5(v,0,1,0,W,L-1,W,shade5);
  block5(v,-extra,L-3,-extra,W+2*extra,4,W+extra*2,color);
  block5(v,0,2,dz,W,2,W,color);
  v.set(side>0?W:-1,L-1,1,mid);
  block5(v,0,0,0,W,2,W+1,mid,0);
  v.box(0,0,W+1,W,1,1,shade5);
  return true
 }
 if(/^neckP/.test(name)){
  const H=R(p[1]*2),L=v.bounds().z1+1;v.m.clear();
  for(let z=0;z<L;z++){
   const side=name==='neckP0'&&z<3?1:0;
   block5(v,-side,-side,z,a+2*side,H+side,1,color,0);
   v.box(1,-1-side,z,Math.max(1,a-2),2,1,ivory);
  }
  return true
 }
 if(name==='head'&&b.lookItems.hat==='none'){
  const H=R(p[1]*2),L=b.lookDepth,center=Math.floor((a-1)/2),e=Math.max(2,H-2),t=Math.max(3,Math.floor(L*.56));
  v.m.clear();
  block5(v,0,0,0,a,H+1,t+2,color);
  block5(v,1,H,1,a-2,2,t,mid);
  block5(v,1,0,t,a-2,3,L-t+3,mid);
  v.box(1,0,t+1,a-2,1,L-t+1,shade5);
  for(const sign of [-1,1]){
   const x=sign<0?0:a-1;
   if(s.traits.eyes!=='none'){
    v.box(x,2,t-2,1,3,4,shade5).box(x,2,t-1,1,2,2,glow(0xffbe3d));
    v.box(x-sign,3,t+1,1,1,1,glow(0xffbe3d));
   }
   v.set(x-sign,2,L+1,shade5);
   if(s.traits.mouth!=='none')v.set(x-sign,0,L,M.teeth).set(x-sign,-1,L,M.teeth);
   if(s.traits.horns!=='none'){
    const length=clamp(R((s.traits.horns==='nubs'?3:7)*(s.fsize.horns||1)),2,13);
    for(let i=0;i<length;i++){
     const xx=x+sign*Math.floor(i*.45),y=H-1+Math.floor(i*.78)+(K===2?Math.floor(i/3):0),z=1-i;
     const width=i<length*.42?3:i<length*.78?2:1;
     v.box(xx-Math.floor(width/2),y,z,width,width,2,ivory)
    }
   }
  }
  if(s.traits.spikes!=='none')v.box(center,H+2,1,1,2,2,spot);
  return true
 }
 if(/^wingP/.test(name)&&['auto','bat'].includes(s.traits.wings)){
  const len=Math.max(10,v.bounds().x1+5),ht=Math.max(6,R(len*.6)),knot=R(len*.5);
  v.m.clear();
  for(let x=0;x<=len;x++){
   const r=x/len,peak=Math.round(ht*(r<=.5?1.85*r:1.32-.79*r));
   const ray=x<knot?0:(x-knot)/(len-knot);
   const bottom=x<knot?Math.floor(-.16*x):Math.floor(-2+ray*ray*5-Math.sin(ray*PI*4)*.95);
   for(let y=bottom;y<=peak;y++){
    const z=Math.floor(-r*2);
    const col=y>=peak-1?shade5:mixc(color,0xffabe8,.65);
    v.set(x,y,z,col);
    if(y>=peak-1)v.set(x,y,z-1,shade5)
   }
  }
  return true
 }
 if(/^tailP[012]/.test(name)&&s.traits.tail!=='none'){
  const i=+name.slice(-1),m=2-i;
  const d=Math.max(1,1-v.bounds().z0-(s.traits.tail==='club'&&i===2?2:0));
  if(i<2)for(let j=0;j<d;j++)block5(v,-m,-m,-j,2*m+1,2*m+1,1,color,0);
  if(i===2&&['auto','club','spiked'].includes(s.traits.tail)){
   for(let u=0;u<5;u++){const r=[0,1,2,1,0][u];v.box(-r,0,-d-u,2*r+1,1,1,color)}
  }
  return true
 }
 return false
}
function pose5(b){
 if(b.office==='mage'){
  const j=b.j;
  if(j.handR&&b.lookItems.main==='staff'){
   j.shR.rotation.x=-.46;j.shR.rotation.z=-.65;
   j.handR.rotation.x=.84;j.handR.rotation.z=.94;j.handR.rotation.y=-.065;
   j.handR.position.x-=.6;j.handR.position.z+=1
  }
  if(j.handL&&b.lookItems.off==='book'){j.shL.rotation.x=-.79;j.shL.rotation.z=.35;j.handL.rotation.x=.58}
  b.neck.rotation.x=-.20
 }
 if(b.office==='golem'){
  const j=b.j;
  j.spine.rotation.x=.06;b.neck.position.y+=.5;b.neck.position.z+=2;
  for(const a of b.arms){a.j.position.x+=a.side*1.5;a.j.rotation.z=a.side*.13;a.j.rotation.x=-.23}
  for(const l of b.legs)l.j.position.x+=l.side*.7;
 }
 if(b.office==='dragon'){
  const j=b.j;
  j.neck0.rotation.x=-.98;j.neck1.rotation.x=.26;j.neck.rotation.x=.55;
  for(const a of b.legs){a.j.position.x+=a.side*1.25;a.j.rotation.z=.09*a.side}
  if(b.wings)for(const w of b.wings){
   w.j.rotation.y=w.side>0?.30:PI-.30;w.j.rotation.x=0;w.j.rotation.z=.28;w.j.position.z-=2.25
  }
  if(b.tail&&b.tail.length>=3){b.tail[0].rotation.y=.17;b.tail[1].rotation.y=.3;b.tail[2].rotation.y=.18;b.tail[1].rotation.x=.19}
 }
}

const previous5=(()=>{
// Office fantasy. Recipes attach to the original joints and use local voxel dimensions.
const paper5=0xfff1d6,ink5=0x21213b,gold5=0xf6b94a,edge5=0xffe691,red5=0xd93d39,tab5=0x19aaa9;
function role5(s){
 return s.plan==='lizard'&&s.kind==='dragon'?'dragon':s.plan==='golem'&&s.kind==='stone'?'golem':
 s.plan==='human'&&(s.parts.hat==='wizard'||s.parts.outfit==='robe'&&s.parts.main==='staff')?'mage':'';
}
function block5(v,x,y,z,w,h,d,col,cut=1){
 for(let j=0;j<h;j++)for(let i=0;i<w;i++)for(let k=0;k<d;k++){
  const a=Math.min(i,w-1-i),b=Math.min(j,h-1-j),c=Math.min(k,d-1-k);
  if(a+c<cut||Math.min(a+b,b+c)<cut-1)continue;
  v.set(x+i,y+j,z+k,col)
 }
 return v
}
function officePart(b,v,name,pivot){
 const role=b.office;if(!role)return false;
 const s=b.s,c={};for(const k in s.colors)c[k]=hx(s.colors[k]);
 const {x0,x1,y0,y1,z0,z1}=v.bounds(),w=x1-x0+1,h=y1-y0+1,d=z1-z0+1;
 const m=Math.floor((x0+x1)/2),n=Math.floor((z0+z1)/2),K=s.cut5||0;
 const hi=mixc(c.main,0xfff5ec,.32),deep=mixc(c.second,0x16152b,.46),light=glow(0x79f9f5);
 const garment=b.lookItems;
 if(role==='mage'){
  if(name==='head'&&garment.hat==='wizard'){
   const a=R(pivot[0]*2),mid=Math.floor((a-1)/2),ey=Math.floor(a*.42),rim=Math.max(5,Math.ceil(a*.79)),y=a-1;
   for(const [x,j,z] of v.list())if(j>=y)v.del(x,j,z);
   // Upturned brim, folded asymmetric crown, silk band and nib-shaped brass clasp.
   const bend=K===1?-1:1;
   for(let x=-rim;x<=rim;x++)for(let z=-rim;z<=rim;z++){
    const r=(x/rim)**2+(z/(rim*.87))**2;
    if(r>1.08)continue;
    const j=y+(Math.abs(x)===rim||z<-rim*.71?1:0);
    v.set(mid+x,j,mid+z,r>.79?deep:c.main);
    if(r<.67)v.set(mid+x,j+1,mid+z,c.main);
   }
   let end=0;
   const layers=[4,4,3,3,2,2,1,1,0];
   for(let j=0;j<layers.length;j++){
    const half=layers[j],o=bend*Math.max(0,j-3),col=j===1||j===2?deep:c.main;
    end=o;
    for(let x=-half;x<=half;x++)for(let z=-half;z<=half;z++)if(x*x+z*z<=half*half+half*.45){
     v.set(mid+x+o,y+1+j,mid+z-(j>4?1:0),x===-half&&j>2?hi:col)
    }
   }
   v.set(mid+end+bend,y+9,mid-1,c.main).set(mid+end+2*bend,y+8,mid-1,c.main).set(mid+end+2*bend,y+7,mid-1,gold5);
   for(let x=-1;x<=1;x++)for(let j=-1;j<=1;j++)if(Math.abs(x)+Math.abs(j)<=1)v.set(mid+x,y+3+j,mid+4,x===0&&j===0?light:gold5);
   if(garment.face==='none'&&s.traits.eyes==='auto'&&a>=6){
    // Square reading glasses sit one voxel clear of the face.
    for(let x=0;x<a;x++){
     v.set(x,ey+1,a,ink5);
     if(x!==mid)v.set(x,ey-1,a,0x57323a);
     if(x===0||x===a-1||x===mid)v.set(x,ey,a,ink5);
     else v.set(x,ey,a,(x===1||x===a-2)?c.eye:0xb7edf6)
    }
   }
   return true
  }
  if(name==='torso'&&garment.outfit==='robe'){
   const front=z1+1;
   for(let j=0;j<h;j++){
    const k=j>h-4?2:1;
    for(let x=-k;x<=k;x++)v.set(m+x,j,front,x===0?(j===h-1?red5:0xbb2036):paper5)
   }
   for(const t of [-1,1])v.set(m+t,h-1,front+1,paper5);
   v.box(m+1,2,front+1,2,2,1,0xe6faf2).box(m+1,3,front+1,2,1,1,tab5);
   return true
  }
  if(name==='skirtP'){
   for(const [x,y,z] of v.list()){
    if(y===0||y===1)v.del(x,y,z);
    else if(z===z1&&Math.abs(x-m)<=1&&y<5)v.del(x,y,z);
    else if(y===2)v.paint(x,y,z,c.trim)
   }
   return true
  }
  if(/^arm[LR]$/.test(name)&&garment.outfit==='robe'){
   v.box(x0,1,z0,w,Math.max(2,h-3),d,paper5);
   v.box(x0-1,2,z0,w+2,1,d,paper5).set(m,2,z1+1,gold5);return true
  }
  if(name==='handRP'&&garment.main==='staff'){
   v.m.clear();
   // Fountain pen with a split nib, breather hole and turquoise ink.
   v.box(0,-6,0,1,18,1,ink5).box(-1,3,0,3,7,1,0x193354);
   v.box(0,3,1,1,7,1,0x30a3b6).box(-1,9,0,3,2,2,gold5).set(0,-6,0,gold5);
   for(let j=0;j<=7;j++){
    let half=[1,1,2,2,2,1,1,0][j];
    for(let x=-half;x<=half;x++)v.set(x,11+j,0,x===0&&j>=3?ink5:x===half?edge5:gold5)
   }
   v.set(0,14,0,light).set(0,18,0,light).set(0,19,0,light);
   return true
  }
  if(name==='handLP'&&garment.off==='book'){
   v.m.clear();v.box(-2,-2,0,5,6,2,0x21475e).box(-1,-2,1,4,6,1,paper5).box(-2,-2,2,5,6,1,0x177780);
   v.box(-1,1,3,3,1,1,gold5).set(1,4,1,red5);
   return true
  }
 }
 if(role==='golem'){
  const stone=mixc(c.main,0x465465,.36),rock=shade(stone,.69),cap=mixc(c.main,0xdce1ce,.37),iron=mixc(c.second,ink5,.62);
  if(name==='torso'){
   v.m.clear();const a=R(pivot[0]*2),f=R(pivot[2]*2),top=h-1;
   block5(v,1,0,0,a-2,h,f,rock);block5(v,-1,top-2,-1,a+2,3,f+2,stone,2);
   // The drawer casing is the ribcage. Recessed brass label holders face forward.
   const l=Math.floor(a/2),span=Math.floor((a-3)/2);
   for(let row=0;row<2;row++){
    const y=1+row*4,z=f+(row===1?1:0);
    v.box(l-span,y,z-1,2*span+1,4,2,iron).box(l-span+1,y+1,z,2*span-1,3,1,stone);
    v.box(l-2,y+2,z+1,5,1,1,gold5).box(l-1,y+2,z+2,3,1,1,paper5);
    v.box(l-1,y+1,z+1,3,1,1,ink5);
    if(row===1)v.box(l-2,y+4,z-1,6,1,1,paper5).set(l+2,y+4,z,red5)
   }
   for(let x=2;x<a-2;x++)v.set(x,top-1,-1,iron);
   return true
  }
  if(name==='head'&&garment.hat==='none'&&s.traits.horns==='auto'){
   const a=R(pivot[0]*2);v.m.clear();
   block5(v,-1,0,0,a+2,a-1,a,rock);
   block5(v,-2,a-2,-1,a+4,3,a+2,stone,2);
   block5(v,-1,a+1,0,a+2,1,a,cap);
   v.box(0,1,a-1,a,Math.max(1,a-3),1,ink5);
   if(s.traits.eyes!=='none')for(const x of [0,a-2])v.box(x,2,a,2,1,1,glow(c.eye));
   v.box(-1,a-2,a,a+2,1,1,rock);
   v.box(0,0,a-1,a,1,2,stone);
   v.box(1,1,a,a-2,1,1,iron);
   v.box(1,a+1,1,2,1,2,stone).set(2,a+1,3,rock);
   return true
  }
  if(/^arm[LR]$/.test(name)){
   const side=name==='armL'?1:-1,A=R(pivot[0]*2),L=R(pivot[1]),cx=Math.floor(A/2);
   v.m.clear();
   const fx=cx+side,fy=Math.max(4,R(L*.44)),size=A+3;
   block5(v,0,2,0,A,L-2,A,iron);
   block5(v,-2,L-4,-2,A+4,5,A+4,stone,2);
   block5(v,-1,L+1,-1,A+2,1,A+2,cap,1);
   block5(v,-2,L-3,-2,A+4,1,A+4,rock,1);
   block5(v,-1,fy,0,A+2,1,A,0xba8536);
   block5(v,fx-Math.floor(size/2),0,0,size,fy,size,rock,2);
   block5(v,fx-Math.floor(size/2),fy-2,0,size,2,size,stone,1);
   for(let i=-1;i<=1;i++){
    const x=fx+i*2;
    v.box(x-1,1,size-1,2,Math.max(2,fy-2),2,stone).set(x-1,1,size,rock).set(x,fy-2,size,cap)
   }
   v.box(fx-side*3,1,size-3,2,3,2,cap);
   if(side===(K===1?-1:1)){
    for(let i=0;i<3;i++){
     const ht=[2,4,3][i]+(K===2?1:0),z=cx+1-i;
     v.box(-1,L+2,z,A+2,ht,1,[0xeeb253,paper5,0xf2cc82][i]);
     v.box(i===1?A-1:0,L+2+ht,z,2,1,1,[red5,tab5,0xffb73d][i])
    }
   }else{
    block5(v,0,L+2,0,A,2,A,stone,1);
    v.set(1,L+3,1,rock).set(1,L+3,2,cap);
    v.box(cx-1,L-3,A+2,3,2,1,iron).box(cx,L-2,A+3,2,1,1,glow(c.eye))
   }
   return true
  }
  if(/^leg[LR]$/.test(name)){
   block5(v,-1,0,-1,w+2,2,d+3,rock);
   block5(v,-1,2,-1,w+2,1,d+2,stone);return true
  }
 }
 return false
}
function drake5(b,v,name,p){
 const s=b.s,c={};for(const key in s.colors)c[key]=hx(s.colors[key]);
 const color=c.main,mid=mixc(c.main,0xe9bbee,.3),shade5=mixc(c.main,ink5,.56),dark=mixc(c.second,ink5,.55),tan=0xe5a959,ivory=0xffe3a3,spot=c.trim;
 const K=s.cut5||0,a=R(p[0]*2),D0=R(p[2]*2);
 if(name==='torso'){
  const h=R(p[1]*2),d=D0,center=(a-1)/2;v.m.clear();
  for(let z=0;z<d;z++){
   const r=z/d,rad=1+Math.sin(r*PI)*.16-(r<.2?.14:0);
   for(let x=-2;x<a+2;x++)for(let y=-1;y<=h;y++){
    const dx=(x-center)/(a*.48*rad),dy=(y-h*.43)/((h*.5+.4)*rad);
    if(dx*dx+dy*dy>1.02)continue;
    let col=dy<-.4?ivory:Math.abs(dx)>.69?shade5:color;
    if(y>=h-1&&Math.abs(dx)<.58)col=mid;
    if(s.traits.pattern!=='none'&&dy>-.3&&r<.62&&(z+y*2)%5===0)col=mid;
    v.set(x,y,z,col)
   }
   if(z%3===0&&s.traits.spikes!=='none')v.box(R(center),h,z,1,2,1,ivory)
  }
  return true
 }
 if(/^leg/.test(name)){
  const front=name.includes('F'),L=R(p[1]),W=R(p[0]*2),extra=front?0:1;
  v.m.clear();
  const dz=front?1:-1,side=name.includes('L')?1:-1;
  block5(v,0,1,0,W,L-1,W,shade5);
  block5(v,-extra,L-3,-extra,W+2*extra,4,W+extra*2,color);
  block5(v,0,2,dz,W,2,W,color);
  v.set(side>0?W:-1,L-1,1,mid);
  block5(v,0,0,0,W,2,W+1,mid,0);
  for(let i=0;i<3;i++){const x=R((W-1)*i/2);v.set(x,0,W+1,ivory);v.set(x,1,W,i===1?ivory:tan)}
  return true
 }
 if(/^neckP/.test(name)){
  const H=R(p[1]*2),L=v.bounds().z1+1;v.m.clear();
  for(let z=0;z<L;z++){
   const side=name==='neckP0'&&z<3?1:0;
   block5(v,-side,-side,z,a+2*side,H+side,1,color,0);
   v.box(1,-1-side,z,Math.max(1,a-2),2,1,z%3===0?tan:ivory);
   if(s.traits.spikes!=='none'&&z===1)v.box(Math.floor(a/2),H,z,1,2,1,mid)
  }
  if(name==='neckP0'){
   v.box(-1,0,1,a+2,H-1,1,0x931e40).box(0,-2,1,a,2,1,0xd63742);
   v.set(R(a/2),-2,2,gold5)
  }
  return true
 }
 if(name==='head'&&b.lookItems.hat==='none'){
  const H=R(p[1]*2),L=b.lookDepth,center=Math.floor((a-1)/2),e=Math.max(2,H-2),t=Math.max(3,Math.floor(L*.56));
  v.m.clear();
  block5(v,0,0,0,a,H+1,t+2,color);
  block5(v,1,H,1,a-2,2,t,mid);
  block5(v,1,0,t,a-2,3,L-t+3,mid);
  v.box(1,0,t+1,a-2,1,L-t+1,shade5);
  for(const sign of [-1,1]){
   const x=sign<0?0:a-1;
   // Tapered swept cheek, expressive inset eye and stepped brow.
   v.box(x,1,0,1,3,t+1,shade5);
   if(s.traits.eyes!=='none'){
    v.box(x,e-1,t-2,1,2,4,ink5).box(x,e-1,t,1,2,2,glow(0xffbf38));
    v.set(x,e-1,t+1,c.eye).set(x,e,t+1,glow(0xfff5a3));
    v.box(x-sign,e-1,t+1,1,2,1,ink5).set(x-sign,e,t+1,glow(0xffce3a));
   }
   for(let i=0;i<4;i++)v.set(x+sign,e+2-Math.floor(i/2),t-2+i,color).set(x,e+2-Math.floor(i/2),t-2+i,mid);
   v.set(x-sign,2,L+1,dark).set(x-sign,2,L,shade5);
   if(s.traits.mouth!=='none')v.set(x-sign,0,L,M.teeth).set(x-sign,-1,L,M.teeth);
   for(let i=0;i<4;i++){
    v.set(x+sign*(i+1),2+Math.floor(i*.5),-i,shade5);
    v.set(x+sign*(i+1),3+Math.floor(i*.5),-i,mid)
   }
   if(s.traits.horns!=='none'){
    const length=clamp(R((s.traits.horns==='nubs'?3:7)*(s.fsize.horns||1)),2,13);
    for(let i=0;i<length;i++){
     const xx=x+sign*Math.floor(i*.45),y=H-1+Math.floor(i*.78)+(K===2?Math.floor(i/3):0),z=1-i;
     const width=i<length*.42?3:i<length*.78?2:1;
     v.box(xx-Math.floor(width/2),y,z,width,width,2,i<=1?tan:i<length-2?ivory:paper5)
    }
   }
  }
  if(s.traits.spikes!=='none')v.box(center,H+2,1,1,2,2,spot);
  return true
 }
 if(/^wingP/.test(name)&&['auto','bat'].includes(s.traits.wings)){
  const len=Math.max(10,v.bounds().x1+5),ht=Math.max(6,R(len*.6)),knot=R(len*.5);
  v.m.clear();
  for(let x=0;x<=len;x++){
   const r=x/len,peak=Math.round(ht*(r<=.5?1.85*r:1.32-.79*r));
   const ray=x<knot?0:(x-knot)/(len-knot);
   const bottom=x<knot?Math.floor(-.16*x):Math.floor(-2+ray*ray*5-Math.sin(ray*PI*4)*.95);
   for(let y=bottom;y<=peak;y++){
    const fold=Math.floor((x-.53*y)/3);
    const z=Math.floor(-r*2)+(fold%2===1?-1:0);
    const col=y===peak?mid:y===peak-1?shade5:y===bottom?tan:fold%2===1?0xf5bd63:0xffdf96;
    v.set(x,y,z,col);
    if(y>=peak-1||y===bottom)v.set(x,y,z-1,shade5)
   }
   if(x===knot||x===knot+1||x===len-2||x===len-1){
    const z=Math.floor(-r*2);
    v.box(x,peak,z-1,1,2,2,x<=knot+1?red5:spot)
   }
  }
  return true
 }
 if(/^tailP[012]/.test(name)&&s.traits.tail!=='none'){
  const i=+name.slice(-1),m=2-i;
  const d=Math.max(1,1-v.bounds().z0-(s.traits.tail==='club'&&i===2?2:0));
  if(i<2)for(let j=0;j<d;j++)block5(v,-m,-m,-j,2*m+1,2*m+1,1,j%3?color:shade5,0);
  if(i===2&&['auto','club','spiked'].includes(s.traits.tail)){
   for(let u=0;u<5;u++){const r=[0,1,2,1,0][u];v.box(-r,0,-d-u,2*r+1,1,1,u===2?gold5:spot)}
  }
  return true
 }
 return false
}
function pose5(b){
 if(b.office==='mage'){
  const j=b.j;
  if(j.handR&&b.lookItems.main==='staff'){
   j.shR.rotation.x=-.64;j.shR.rotation.z=-.48;
   j.handR.rotation.x=.74;j.handR.rotation.z=.26;
   j.handR.position.x-=1;j.handR.position.z+=1
  }
  if(j.handL&&b.lookItems.off==='book'){j.shL.rotation.x=-.79;j.shL.rotation.z=.35;j.handL.rotation.x=.58}
  b.neck.rotation.x=-.20
 }
 if(b.office==='golem'){
  const j=b.j;
  j.spine.rotation.x=.12;b.neck.position.y-=1.2;b.neck.position.z+=2;
  for(const a of b.arms){a.j.position.x+=a.side*1.5;a.j.rotation.z=a.side*.13;a.j.rotation.x=-.23}
  for(const l of b.legs)l.j.position.x+=l.side*.7;
 }
 if(b.office==='dragon'){
  const j=b.j;
  j.neck0.rotation.x=-.99;j.neck1.rotation.x=.24;j.neck.rotation.x=.56;
  for(const a of b.legs){a.j.position.x+=a.side*1.25;a.j.rotation.z=.09*a.side}
  if(b.wings)for(const w of b.wings){
   w.j.rotation.y=w.side>0?.46:PI-.46;w.j.rotation.x=0;w.j.rotation.z=.17;w.j.position.z-=1
  }
  if(b.tail&&b.tail.length>=3){b.tail[0].rotation.y=.48;b.tail[1].rotation.y=.53;b.tail[2].rotation.y=.3;b.tail[1].rotation.x=.44}
 }
}

return {officePart,drake5,pose5}})();
// BBI • joint-local shape pass. Never writes to a saved recipe.
function prepare6(b,bs,k,c){
 const s=b.s,kind=s.kind,g=bs.parts;
 b.form={k,c,g,bs,kind};
 // Changes to span and core depth happen before the builder sets hip and limb anchors.
 const table={
  human:{brute:[.99,1.1],child:[.93,1.03],dwarf:[.96,1.12],goblin:[.93,1],elf:[1.04,.96],orc:[1,1.1],skeleton:[1.04,.92]},
  beast:{bear:[1,1.17],boar:[.97,1.12],deer:[1.12,.93],cat:[1,.95],rabbit:[1.02,1.07],horse:[1.13,1],bull:[1.01,1.15],rat:[.94,1]},
  insect:{mantis:[1.16,1],ant:[1.02,.95],beetle:[.96,1.1]},
  golem:{keeper:[1.08,1.06],crystal:[1.06,1.02],bulwark:[.97,1.09]},
  bird:{heron:[1.05,1],owl:[.96,1.12],crow:[1.04,.98]},
  lizard:{croc:[.94,1.12],skink:[1,1.06]},plant:{treant:[1.08,1.06],sprout:[.97,1.05]},
  fish:{pike:[.93,1.16],puffer:[1.08,1.12]},orb:{shade:[1.15,1],jelly:[.9,1.12]},
  slime:{drop:[1.16,.98],cone:[1.12,1],puddle:[.96,1.09]}
 };
 const [h,w]=table[b.plan]?.[kind]||[1,1];
 bs.H=Math.min(2.6,bs.H*h);bs.W=Math.min(2.6,bs.W*w);
}
function shape6(b,j,v,p,n){
 if(!v.m.size)return;
 const {k,c,g,kind:q,bs}=b.form,s=b.s,t=s.traits,P=b.plan;
 const {x0:x,x1:X,y0:y,y1:Y,z0:z,z1:Z}=v.bounds(),w=X-x+1,h=Y-y+1,d=Z-z+1;
 const a=R(2*p[0]),l=R(p[1]),f=R(2*p[2]),m=Math.floor((a-1)/2),mid=Math.floor((x+X)/2),depth=Math.floor((z+Z)/2);
 const main=c.main,second=c.second,edge=mixc(main,second,.62),trim=c.trim,skin=c.skin,ink=0x211e30,lit=eyeC(c);
 const side=j.position.x<0?-1:1,leg=/^leg[FB][LR]P$/.test(n),limb=/^arm[LR]$/.test(n),boot=/^leg[LR]$/.test(n);
 const dot=(i,u,o,col)=>{if(!v.has(i,u,o))v.set(i,u,o,col)};
 function roundEnd(width,height,len,top=1){
  if(width<4||len<3)return;
  for(const i of [0,width-1])for(const u of [0,len-1])for(let a=0;a<top;a++){
   if(width>4&&len>4)v.del(i,a,u);
   v.del(i,height-1-a,u)
  }
 }
 function pair(fn){for(const sign of [-1,1])fn(sign,sign<0?0:a-1)}
 function flange(x0,y0,z0,width,height,len,col){block5(v,x0,y0,z0,width,height,len,col,Math.min(width,len)>=3?1:0)}
 if(P==='human'){
  const broad=['brute','orc','dwarf'].includes(q),armor=g.outfit==='armor',thin=q==='skeleton',bare=g.outfit==='bare';
  if(n==='head'){
   const size=a,hat=g.hat,ey=Math.floor(size*.42),col=thin?M.bone:skin;
   if(size>=5)for(const u of [0,a-1])for(const r of [0,a-1])v.del(u,0,r);
   if(g.face==='none'&&t.eyes==='auto'&&t.mouth!=='fangs'&&hat!=='knight'&&!thin&&a>=5&&b.office!=='mage'){
    const ex=Math.floor(a/2)-1-Math.floor(a/6);
    for(const i of [ex,a-1-ex]){
     v.set(i,ey,a-1,lit);
     if(q!=='elder'&&g.beard==='none')v.set(i,ey-1,a-1,lit)
    }
   }
   if(g.hair!=='bald'&&g.hair!=='none'&&hat==='none'&&!thin&&g.hair!=='mohawk'){
    for(let i=0;i<a;i++)for(let o=0;o<a;o++)if(!(i===0||i===a-1)||o>0&&o<a-1)dot(i,a,o,c.hair);
    for(const i of [0,a-1])v.box(i,a-3,0,1,3,Math.max(1,a-2),c.hair);
    if(g.hair==='short'||g.hair==='spiky')v.box(1,a-1,a-1,Math.max(1,m),1,1,c.hair);
   }
   if(g.hair==='mohawk'&&hat==='none')for(let i=0;i<a;i++)v.box(m,a,-1+i,1,i<2?2:3,1,c.hair);
   if(hat==='none'&&g.beard!=='none'&&g.beard!=='stubble'&&g.beard!=='mustache'){
    flange(1,-1,a-2,a-2,2,3,c.hair);v.box(m-1,-2,a-1,Math.min(3,a-1),1,2,c.hair)
   }
   if(hat==='hood'&&a>=4){
    v.box(-1,a-1,-1,a+2,1,a+2,second);flange(0,a,-1,a,2,a,second);v.box(1,a+2,0,a-2,1,Math.max(1,a-2),second);
    pair((sg,i)=>v.box(i+sg,0,0,1,a,a,second));v.box(0,a-2,a,a,1,1,edge)
   }
   if(['straw','feather','cap'].includes(hat)){
    const mat=hat==='straw'?0xdcb668:main;
    for(const [i,u,o] of v.list())if(u>=a-1&&Math.abs(i-m)<=a+1)v.del(i,u,o);
    if(hat==='cap'){
     flange(-1,a-1,0,a+2,2,a+1,mat);v.box(0,a-1,a,a,1,2,edge);flange(0,a,0,a,2,a,mat)
    }else{
     const brim=hat==='straw'?3:2;
     v.ell(-brim,a-1,-brim,a+2*brim,1,a+2*brim,mat);
     flange(0,a,0,a,1,a,hat==='straw'?trim:second);flange(0,a+1,0,a,2,a,mat);
     if(hat==='feather'){
      for(let i=0;i<6;i++){const u=a+1+i,o=m-Math.floor(i*.75);v.box(a-1,u,o,1,1,i>0&&i<5?3:1,trim)}
     }
    }
   }
   if(hat==='chef'){
    flange(-1,a,0,a+2,2,a,0xfff6e7);v.ell(-2,a+1,-1,a+4,4,a+2,0xfffaf1);
    v.ell(0,a+2,0,a,4,a,0xfffaf1)
   }
   if(hat==='helm'||hat==='mining'){
    const color=hat==='helm'?0x8898b0:0xd5982e;
    flange(-1,a-2,-1,a+2,3,a+2,color);flange(0,a+1,0,a,1,a,color);
    v.box(0,a-2,a,a,1,1,hat==='helm'?edge:ink);
    if(hat==='mining')v.box(m-1,a-2,a,3,3,1,ink).box(m,a-1,a+1,1,1,1,glow(0xffe492));
    else for(const i of [-1,a])v.box(i,1,0,1,a-3,a-1,color)
   }
   if(['circlet','crown','flower'].includes(hat)&&a>=4){
    v.box(0,a-2,a,a,1,1,trim);v.box(m,a-2,a,1,2,1,hat==='flower'?0xffc2cb:0xffdd80);
    if(hat==='flower')v.ell(-1,a-2,a-2,3,3,3,trim)
   }
   if(q==='orc'&&t.mouth!=='none')pair((sg,i)=>v.box(i-sg,0,a,1,2,1,M.teeth));
   if(q==='goblin'&&t.ears!=='none')pair((sg,i)=>{for(let r=0;r<3;r++)v.box(i+sg*(1+r),ey+r,m,1,3-r,2,skin)});
   if(thin&&t.eyes!=='none'){pair((sg,i)=>v.box(i-sg,ey,a-1,1,2,1,ink));v.set(m,1,a-1,ink)}
   return
  }
  if(thin){
   if(n==='torso'){
    for(let i=0;i<3;i++){
     const u=h-2-2*i;if(u<1)break;
     v.box(0,u,0,a,1,1,M.bone2);
     for(const sg of [-1,1]){
      const off=sg<0?0:a-1;
      v.box(off+sg,u,0,1,1,f,M.bone).box(off,u,f-1,1,1,2,M.bone)
     }
    }
    v.box(m,1,f,1,h-1,1,M.bone2);flange(-1,0,0,a+2,1,f,M.bone2)
   }
   if(n==='head'&&t.mouth!=='none'){v.box(1,-1,1,Math.max(1,a-2),1,a-1,M.bone2);for(let i=1;i<a-1;i+=2)v.set(i,0,a,M.teeth)}
   if(boot)v.box(0,0,0,a,1,f+2,M.bone).set(0,Math.floor(l/2),f,M.bone2);
   if(limb)v.box(0,l-1,0,a+1,1,f+1,M.bone2)
  }
  if(n==='torso'&&!thin){
   const shoulder=bare?skin:main;
   if(h>=4){
    pair((sg,i)=>v.box(i+sg,Y-2,0,1,3,Math.max(2,f),shoulder));
    if(broad)flange(-1,Y-2,-1,a+2,3,f+2,shoulder);
    if(!bare&&!armor&&b.office!=='mage'){
     v.box(0,1,f-1,a,1,1,second);v.set(m,1,f,trim);
     if(g.outfit==='apron')v.box(1,0,f,a-2,h-1,1,trim);
     if(['robe','coat','dress'].includes(g.outfit))for(const sg of [-1,1])v.box(m+sg,Y-1,f,1,2,1,trim)
    }
   }
  }
  if(limb&&!thin){
   const u=bare?skin:main;
   if(!armor&&broad)flange(-1,l-3,-1,a+2,3,f+2,u);
   else if(!armor)v.box(side>0?a:-1,l-2,0,1,2,f,u);
   if(l>3){v.box(0,0,0,a,1,f+1,armor?second:skin);v.box(0,1,0,a,1,f,armor?M.steel2:bare?c.second:edge)}
  }
  if(boot&&!thin){
   v.box(0,0,0,a,1,f+2,g.legs==='bare'?skin:second);
   if(l>=4&&g.legs!=='bare')v.box(0,1,0,a,1,f+1,armor?M.steel2:second)
  }
  if(n==='skirtP'&&b.office!=='mage'&&h>=4){
   for(const [i,u,o] of v.list())if(u===y||u===y+1&&o===Z&&Math.abs(i-mid)<2)v.del(i,u,o);
  }
  if(n==='handRP'&&g.main==='bow'){
   v.m.clear();for(let r=-7;r<=7;r++){const o=R(5-5*(r/7)**2);v.set(0,r,0,0xc7b17e);v.box(0,r,o,1,1,2,M.wood);if(Math.abs(r)===6)v.set(0,r,o+1,trim)}
   v.box(0,0,-2,1,1,12,M.wood2).set(0,0,10,M.steel)
  }
  if(/^hand[RL]P$/.test(n)&&(n==='handLP'?g.off:g.main)==='dagger')v.box(0,0,2,1,2,3,M.steel).set(0,0,6,M.steel);
  if(n==='handRP'&&g.main==='axe')for(let i=5;i<=9;i++){let r=i>=8?4:3;v.box(0,-r,i,1,r+2,1,i===9?M.steel:M.steel2)}
  if(n==='handRP'&&g.main==='hammer')flange(-2,-2,6,5,5,4,M.steel2);
  return
 }
 if(P==='golem'){
  if(k.form){
   if(n==='arm'){
    const end=side>0?X:x;
    v.box(end,Y-1,depth,1,3,1,k.form==='snow'?M.wood:M.straw);v.set(end+side,Y,depth,M.wood)
   }
   if(n==='head'){
    if(k.form==='snow'){v.box(m,R(a*.44),a,1,1,3,0xee8539);flange(-1,a,-1,a+2,1,a+2,second)}
    else {v.ell(-3,a-1,-3,a+6,1,a+6,M.straw);pair((sg,i)=>v.box(i,0,a,1,2,1,M.straw))}
   }
   if(n==='torso')flange(x-1,y,z-1,w+2,2,d+2,k.form==='snow'?0xc5dced:main);
   return
  }
  if(boot)flange(-1,0,-1,a+2,2,f+4,second);
  if(limb){
   const color=k.plate?trim:main;
   if(q!=='stone'){
    flange(-2,l-3,-2,a+4,5,a+4,color);
    flange(-1,l+2,-1,a+2,1,a+2,color);
    flange(-1,0,-1,a+2,Math.max(3,Math.floor(l*.43)),a+3,second);
    v.box(side<0?a:-1,1,a,1,2,2,edge);
    if(k.crystals)for(let off=0;off<3;off++){
     const i=side>0?a-1-off:off,u=l+3,ht=5-off;
     v.box(i,u,1,2,ht,2,trim).set(i,u+ht,1,glow(c.eye))
    }
    if(k.bark)v.box(0,l+2,0,a,2,a,c.hair).box(1,l+4,1,1,2,2,main)
   }else{v.box(0,1,a+1,a,2,2,edge);v.box(-1,l,0,a+2,2,a,edge)}
  }
  if(n==='torso')flange(-1,h-3,0,a+2,3,f,main);
  if(n==='head'&&q!=='stone'&&a>=3){
   const ey=Math.max(1,Math.floor(a*.45));
   v.box(-1,ey-1,a-1,a+2,3,1,ink);
   if(t.eyes!=='none')pair((sg,i)=>v.box(i-(sg>0?1:0),ey,a,Math.min(2,a),2,1,lit));
   flange(-1,ey+2,-1,a+2,2,a+2,main);
   if(k.bark)v.box(0,0,a,a,1,1,second)
  }
  return
 }
 if(P==='beast'){
  const hoof=!!k.hoof,burly=['bear','bull','boar','mole'].includes(q),hop=q==='rabbit';
  if(n==='torso'){
   roundEnd(a,l*2,f,2);
   const u=R(l*2),fur=k.wool?c.hair:main;
   pair((sg,i)=>{
    for(const base of [0,f-3])v.ell(i-1,0,base,3,Math.max(3,u-1),4,base&&k.ruff?c.hair:fur);
    if(a>4)for(let o=3;o<f-3;o++)for(let r=0;r<Math.max(1,l-1);r++)v.del(i,r,o);
   });
   if(burly||hop)v.ell(0,u-2,hop?0:Math.floor(f/2)-1,a,4,Math.max(4,R(f*.5)),fur);
  }
  if(leg){
   const front=n[3]==='F',r=burly||!front?1:0;
   flange(-r,Math.max(1,l-3),-1,a+2*r,Math.min(4,l+1),a+2,k.wool?skin:main);
   if(!front&&l>3)v.box(0,2,-1,a,2,a,edge);
   const len=hop&&!front?4:hoof?1:2;
   flange(0,0,0,a,1,a+len,hoof?ink:k.wool?skin:second);
   if(k.claws&&front)v.box(0,0,a+len,1,1,1,M.bone);
  }
  if(n==='head'){
   roundEnd(a,a,a);
   const sn=Math.max(2,Math.floor(a*.45)),nose=Z;
   if(q==='rat'&&t.ears!=='none'&&g.hat==='none')pair((sg,i)=>v.ell(i-2,a-2,0,4,4,2,mixc(main,skin,.48)));
   if(t.ears!=='none'&&g.hat==='none')pair((sg,i)=>{
    if(q==='rabbit'){
     for(let u=0;u<Math.max(5,a);u++){
      const left=i-(sg>0?1:0)+sg*Math.floor(u/3);
      v.box(left,a-1+u,m,2,1,2,main);if(u&&u<a-1)v.set(left,a-1+u,m+2,skin)
     }
    }else if(q==='bear'||q==='rat')v.ell(i-1,a-2,0,3,3,2,main);
    else if(q!=='mole'&&!k.wool&&!hoof){v.box(i-(sg>0?1:0),a-1,m,2,2,2,main).set(i,a+1,m,main)}
   });
   if(q==='wolf'||q==='bear'||q==='cat'||q==='rabbit'){
    if(t.mouth!=='none')v.box(m,sn-1,nose,1+(a%2===0?1:0),1,1,ink);
    pair((sg,i)=>v.box(i+sg,1,1,1,Math.max(2,sn),Math.max(2,a-2),q==='wolf'?c.hair:main));
   }
   if(q==='mole')v.ell(m-1,0,nose-1,3,2,3,skin);
   if(q==='boar'&&t.mouth!=='none')pair((sg,i)=>v.box(i,0,nose,1,sn,1,M.bone));
   if(q==='deer'&&t.horns==='auto')pair((sg,i)=>{for(let r=0;r<5;r++)v.set(i+sg*(1+Math.floor(r/2)),a+r,m,c.hair);v.box(i+sg*2,a+2,m+1,1,2,1,c.hair)});
   if((q==='horse'||q==='bull')&&a>=4)v.box(1,a-2,-1,a-2,3,3,c.hair);
   if(t.eyes==='auto'&&a>=4)pair((sg,i)=>v.set(i,sn,a-2,lit));
  }
  if(n==='neckP')flange(-1,0,0,a+2,2,a,main);
  return
 }
 if(P==='lizard'){
  if(q==='dragon'){
   if(n==='torso')v.ell(0,0,Math.max(0,f-5),a,Math.max(3,l*2),6,main);
   if(leg){const fore=n[3]==='F';flange(-1,l-2,fore?0:-1,a+2,3,a+1,main);v.box(0,0,a+1,a,1,1,second)}
   if(n==='head'&&t.eyes!=='none')pair((sg,i)=>v.box(i,Math.max(2,R(p[1]*2)-2),Math.max(1,Math.floor(b.lookDepth*.56)-1),1,1,2,glow(0xffbf50)));
   return
  }
  if(k.frog){
   if(n==='bleg'){v.ell(x-1,0,z,w+2,4,4,main);v.box(x,0,Z,w,1,3,second)}
   if(n==='fleg')v.box(-1,0,0,3,1,2,second);
   if(n==='torso')pair((sg,i)=>{
    const u=D(5*bs.H,3);
    v.box(i-(sg>0?1:0),u-1,f-4,2,3,3,main);
    if(t.eyes!=='none')v.box(i-(sg>0?1:0),u,f-2,2,2,1,M.white).set(i,u,f-1,lit)
   });return
  }
  if(n==='shellP')flange(x-1,y,z-1,w+2,2,d+2,edge);
  if(n==='torso'){roundEnd(a,l*2,f);v.ell(0,0,1,a,Math.max(3,2*l),Math.max(3,f-3),main);if(q==='croc'&&t.spikes!=='none')for(let o=1;o<f-2;o+=3)v.box(m-1,R(l*2),o,3,1,1,edge)}
  if(n==='head'){
   const u=R(2*p[1]),r=Math.max(1,Math.floor(f*.42));
   pair((sg,i)=>{
    v.box(i-(sg>0?1:0),u-1,r-1,2,2,2,main);
    if(t.eyes!=='none')v.set(i,u,r+1,lit);
    if(q==='croc'&&t.mouth!=='none')for(let o=r+2;o<f;o+=2)v.set(i,0,o,M.teeth)
   });
   if(q!=='turtle')flange(0,0,Math.max(0,f-2),a,2,3,second)
  }
  if(leg){const toe=side>0?X-1:x;flange(toe,0,z,2,1,d+1,second);v.box(toe,1,z,2,1,1,main)}
  return
 }
 if(P==='serpent'){
  if(n.startsWith('segP')){
   const idx=Number(n.slice(4));
   if(k.upright){
    // Preserve Wyrm ring rhythm, give each joint a recessed underside.
    if(a>=3){for(const i of [0,a-1])v.box(i,1,1,1,1,Math.max(1,f-2),edge);v.box(1,0,1,a-2,1,Math.max(1,f-2),edge)}
   }else{
    if(a>=3)roundEnd(a,a,Math.max(1,f/2));
    if(q==='centipede')pair((sg,i)=>{v.box(i+sg,0,0,1,1,2,second);v.box(i+2*sg,-1,1,1,2,1,second)});
    if(q==='grub')flange(0,0,0,a,Math.max(2,a-1),1,second);
    if((q==='snake'||q==='eel')&&idx<3)flange(-1,0,0,a+2,Math.max(1,a),1,main);
   }
  }
  if(n==='head'){
   if(k.upright)pair((sg,i)=>v.box(i+sg,1,m,1,2,2,main));
   else{
    pair((sg,i)=>v.box(i+sg,0,0,1,Math.max(1,l),2,main));
    if(t.mouth!=='none'&&q==='centipede')pair((sg,i)=>v.box(i,0,Z,1,1,3,second).set(i-sg,0,Z+2,second));
    if(q==='eel')v.ell(-1,0,0,a+2,2,3,second)
   }
  }
  return
 }
 if(P==='bird'){
  if(n==='torso'){
   v.ell(0,0,Math.max(0,f-4),a,Math.max(3,R(l*1.6)),5,second);
   v.ell(1,1,-2,Math.max(2,a-2),3,4,main)
  }
  if(n==='head'){
   roundEnd(a,a,a,1);
   const ey=Math.max(1,Math.floor(a*.55));
   pair((sg,i)=>{
    if(t.eyes==='auto'&&!k.merged){v.set(i,ey,a-2,lit);v.set(i,ey,a-1,lit)}
    if(q==='owl'){v.box(i,a-1,1,1,2,2,main).set(i+sg,a+1,1,main);v.box(i,0,m,1,2,2,second)}
    if(q==='crow')v.box(i,ey+1,m,1,1,Math.max(1,m),main)
   });
   if(q==='duck'||q==='gull')v.box(m-1,ey-1,a,3,1,Math.max(2,Z-a+1),skin);
   if(q==='heron')v.box(m,a-1,-3,1,1,4,c.hair);
   if(q==='chicken')v.box(m,0,a,1,2,1,M.red)
  }
  if(n==='leg'){v.set(side,0,2,skin).set(0,1,0,skin);if(l>=5)v.box(0,l-2,-1,1,2,2,main)}
  if(n.startsWith('wingP'))for(let i=0;i<3;i++)v.box(X-1,y+i,0,3-i,1,1,c.hair);
  if(n==='tailP')v.box(-1,0,z-1,3,1,3,c.hair);
  return
 }
 if(P==='flyer'){
  if(n==='head'){
   roundEnd(a,a,a);
   if(q!=='moth'&&t.ears!=='none')pair((sg,i)=>{
    v.box(i,a-1,0,1,3,2,main).set(i+sg,a+2,0,main);
    if(t.mouth!=='none')v.set(i,0,a,M.teeth)
   });
   if(q==='moth'&&t.eyes!=='none')pair((sg,i)=>v.box(i,1,a-1,1,2,1,lit));
  }
  if(n==='wingIn'||n==='wingOut'){
   if(q==='moth'){
    v.ell(1,y-2,-1,Math.max(3,w-2),Math.max(3,h-1),2,c.hair);
    v.ell(Math.max(0,X-3),Y-1,0,4,4,1,trim);
   }else{
    for(let i=x;i<=X;i++){
     const col=v.list().filter(r=>r[0]===i);if(!col.length)continue;
     const hi=Math.max(...col.map(r=>r[1])),lo=Math.min(...col.map(r=>r[1]));
     v.set(i,hi+1,0,main);
     if(n==='wingOut'&&i===X-1)v.box(i,lo-2,0,1,3,1,main)
    }
   }
  }
  if(n==='torso')v.ell(0,0,f-2,a,h,3,second);
  return
 }
 if(/^(crab|insect|spider)$/.test(P)&&/^leg\d[UD]/.test(n)){
  if(n.endsWith('U')){
   const end=side>0?X:x;
   v.set(end,Y+1,0,main).set(end,Y,0,main);
   if(P!=='spider'&&w>2)v.box(Math.min(0,side),0,0,2,2,1,main)
  }else{
   const end=side>0?X:x;
   if(P!=='spider')v.set(end,y,1,second)
  }
  return
 }
 if(P==='spider'){
  if(n==='thorax'&&t.mouth!=='none'){
   // Short articulated-looking pedipalps attach below the eye line. Keep the leg canopy intact.
   pair((sg,i)=>v.box(i+sg,0,a-1,1,2,2,second).set(i+sg,0,a+1,edge));
  }
  if(n==='abdomenP'&&q==='widow')v.ell(m-1,1,-1,3,3,3,main);
  return
 }
 if(P==='insect'){
  if(n==='head'){
   if(q==='ant'||q==='beetle')pair((sg,i)=>{if(t.mouth!=='none')v.box(i,0,Z,1,1,2,second).set(i-sg,0,Z+2,second)});
   if(t.eyes!=='none')pair((sg,i)=>v.box(i+sg,Math.max(0,l-1),Math.max(0,Z-1),1,2,2,lit));
  }
  if(n==='abdomenP'){
   if(k.shell)for(let sign of [-1,1])v.ell(mid+(sign<0?-Math.floor(w/2):1),Math.floor(h/2),z,Math.max(2,Math.floor(w/2)),Math.ceil(h*.65),d,main);
   if(q==='firefly')v.ell(mid-1,1,z-2,3,3,4,glow(trim));
   if(q==='bee')v.box(mid,1,z-2,1,1,3,second);
   if(k.ant)flange(mid-1,1,Z,3,2,2,second)
  }
  if(n==='claw')v.box(mid,y,z,1,3,2,second).set(mid,y-1,z+1,trim);
  if(n.startsWith('wingP'))v.ell(1,-1,0,w,3,1,c.hair);
  return
 }
 if(P==='crab'){
  if(n==='torso'){
   pair((sg,i)=>v.ell(i-1,1,0,3,Math.max(2,l),Math.max(2,f-1),main));
   if(t.eyes==='auto'&&a>=4)pair((sg,i)=>{const ix=sg<0?m-1:a-m;const top=R(p[1]*2);if(k.stalks)v.box(ix,top,f-2,1,2,1,main).box(ix,top+2,f-2,1,1,2,lit);else v.box(ix,top-1,f-1,1,2,1,lit)})
  }
  if(n==='pincer'){flange(-1,0,0,a+2,a,Math.max(2,Math.floor(d*.52)),main);v.set(x,0,Z,trim)}
  if(n==='finger')v.box(mid,0,Z,1,2,2,second);
  if(n==='shellP')v.ell(x-1,y,z-1,w+2,3,d+2,second);
  if(n==='fanP')v.ell(x-1,0,z-2,w+2,1,4,main);
  return
 }
 if(P==='fish'){
  if(n==='torso'){
   const H=R(2*p[1]),u=Math.floor(H*.60),o=Math.floor(f*.72);
   for(let i=0;i<Math.max(2,R(f*.32));i++)v.box(m,H-1,Math.floor(f*.21)+i,1,Math.min(4,i+2),1,trim);
   pair((sg,i)=>{
    v.ell(i-1,Math.max(0,u-2),o-2,3,3,3,main);
    if(t.eyes!=='none')v.box(i+sg,u-1,o,1,2,2,lit)
   });
   if(q==='pike')v.box(m,1,f,2,1,3,second);
   if(q==='puffer'&&t.spikes!=='none')for(let i=1;i<f-1;i+=2)pair((sg,r)=>v.box(r+sg,Math.floor(H/2),i,1,1,1,trim))
  }
  if(n==='tailP')for(let r=0;r<3;r++)for(const sg of [-1,1])v.box(0,sg*(r+1),z-r,1,1,3,trim);
  if(n==='fin')v.ell(0,-1,-2,w+2,2,4,trim);
  return
 }
 if(P==='slime'&&n==='torso'){
  const H=D(k.h*bs.H,2),ey=Math.max(1,Math.floor(H*(k.shape==='cone'?.45:.55)));
  // Lobed ground contact, broad unbroken face.
  for(const sign of [-1,1]){
   const i=sign>0?a-2:1,sz=Math.max(3,R(a*.44));
   if(q!=='cube')v.ell(i-Math.floor(sz/2),0,m-1,sz,Math.max(2,R(H*.4)),sz,main);
   else v.box(i-1,0,a-1,2,2,2,second);
   const col=sign>0?a-1-Math.floor(a*.3):Math.floor(a*.3);
   if(t.eyes==='auto'){
    const Z0=v.front(col,ey,lit);
    if(Z0!=null)v.box(col,ey,Z0,1,H>=5?2:1,1,lit)
   }
  }
  if(q==='drop'){v.ell(-1,0,m-1,3,2,3,main);v.ell(a-2,0,m-1,3,2,3,main)}
  if(q==='cone')v.ell(m-1,H-1,m-1,3,3,3,main);
  if(q==='king')v.ell(m-2,0,a-2,5,2,4,main);
  return
 }
 if(P==='orb'){
  if(n==='torso'){
   const H=D(k.r*bs.H,3),u=k.ghost?Math.floor((H+3)*.62):Math.floor(H*.55);
   if(k.skull){roundEnd(a,H,a,2);pair((sg,i)=>v.box(i,u-2,a-2,1,2,3,M.bone))}
   else if(k.eye){v.box(1,u+1,a-1,a-2,1,1,second);v.box(m,u-1,a-1,1,3,1,lit).set(m,u+1,a,0xfff5d0)}
   else if(k.bomb){flange(m-1,H-1,m-1,3,2,3,ink);v.box(m+1,H+2,m,2,1,1,glow(0xffc355))}
   else if(k.flame||k.wisp){for(let u=0;u<4;u++)v.box(m+Math.floor(u/2),H-2+u,m-u,2,2,2,glow(main))}
   else if(k.jelly){v.ell(-1,0,-1,a+2,2,a+2,second)}
   else{for(let i=0;i<a;i+=2)v.box(i,-1-(i%3),m,1,4,2,main)}
   if(!k.eye&&!k.skull&&t.eyes==='auto'&&a>=4)pair((sg,i)=>{const col=i-sg*Math.floor(a*.25),z0=v.front(col,u,lit);if(z0!==null)v.box(col,u,z0,1,2,1,lit)})
  }
  if(n==='tentP')v.set(0,0,1,second);
  return
 }
 if(P==='plant'){
  if(n==='torso'){
   if(q==='mushroom'){
    const h0=D(k.sh*bs.H,2);
    for(let i=-1;i<=a;i++)for(let o=-1;o<=a;o++)if(Math.hypot(i+.5-p[0],o+.5-p[0])<p[0]+1)v.set(i,h0,o,main);
    v.ell(m-1,Y-1,m-1,3,3,3,trim)
   }else if(q==='cactus'){
    v.ell(-1,0,-1,a+2,3,a+2,second);
    v.ell(m-2,Y-1,m-2,5,2,4,trim)
   }else if(q==='puffball'){pair((sg,i)=>v.ell(i-1,1,m-1,3,4,3,main))}
   else{v.ell(-3,Y-1,m-1,4,2,3,c.hair);v.ell(a-1,Y,m-1,4,2,3,c.hair)}
  }
  if(n==='head')flange(0,0,0,a,1,f+1,edge);
  if(n==='jawP')pair((sg,i)=>v.box(i,0,f-1,1,2,1,M.teeth));
  if(n==='leaves')for(const sign of [-1,1])v.ell(sign*3-2,0,-1,5,2,3,c.hair);
  if(n==='branch')flange(-1,0,0,4,3,3,main);
  if(n==='root')v.box(0,0,0,a,1,f+2,main);
  if(n==='canopy'){v.ell(-2,0,1,Math.max(4,m),4,Math.max(3,a-2),c.hair);v.ell(m,1,0,m+3,4,Math.max(3,a-1),c.hair)}
  if(n==='trunk'){flange(-1,0,-1,a+2,3,f+2,main);if(t.eyes!=='none')pair((sg,i)=>v.box(i-sg,Y-2,f,1,2,1,lit))}
 }
}
function pose6(b){
 const {g,k,kind:q}=b.form,J=b.j,P=b.plan,neck=b.neck;
 if(P==='human'){
  const heavy=q==='brute'||q==='orc'||q==='dwarf',stealth=g.hat==='hood',armor=g.outfit==='armor';
  J.spine.rotation.x+=stealth?.14:q==='elder'?.06:-.035;
  neck.rotation.x-=stealth?.2:.13;
  if(q==='child')neck.rotation.z=.07;
  for(const a of b.arms){
   const sg=a.side,hand=sg<0?J.handR:J.handL,item=sg<0?g.main:g.off;
   if(b.office==='mage'&&hand)continue;
   a.j.rotation.z=sg*(heavy?.31:.16);a.j.rotation.x=heavy?-.25:-.13;
   if(heavy)a.j.position.x+=sg*.75;
   if(!hand)continue;
   a.j.rotation.x=-.61;a.j.rotation.z=sg*.38;
   if(MAIN_UP[item]||item==='rod'){
    a.j.rotation.z=sg*.65;hand.rotation.x=.68;hand.rotation.z=-sg*.85;hand.rotation.y=item==='bow'?-.79:0;
   }else if(['shield','tower','round'].includes(item)){
    a.j.rotation.x=-.9;a.j.rotation.z=sg*.2;hand.rotation.y=-sg*.86;hand.rotation.x=.7
   }else if(['sack','mug','book'].includes(item)){
    a.j.rotation.x=item==='sack'?-.25:-.94;hand.rotation.x=-a.j.rotation.x;hand.rotation.z=-a.j.rotation.z
   }else{
    const dual=item==='dagger';
    hand.rotation.x=dual?-.31:item==='wand'?-.38:-.56;
    hand.rotation.y=sg*(dual?.65:.38);hand.rotation.z=-sg*.11;
    if(dual)a.j.rotation.x=sg>0?-.52:-.93;
   }
  }
  for(const a of b.legs){a.j.position.x+=a.side*(heavy?.54:.19);a.j.rotation.z=a.side*(stealth?.11:.045);a.j.rotation.y=a.side*.13}
 }else if(P==='golem'){
  if(k.form){if(neck)neck.rotation.z=q==='snow'?.09:-.12;for(const r of b.arms||[])r.j.rotation.x=-.2}
  else if(q!=='stone'){
   for(const a of b.arms){a.j.position.x+=2.1*a.side;a.j.rotation.z=a.side*.19;a.j.rotation.x=-.26}
   for(const a of b.legs)a.j.position.x+=a.side*.95;
   neck.position.y+=.75;neck.position.z+=3;neck.rotation.x-=.21;J.spine.rotation.x=.08
  }else{neck.rotation.x-=.11;for(const a of b.arms)a.j.rotation.z+=a.side*.05}
 }else if(P==='beast'){
  neck.position.z+=.8;neck.rotation.x-=.11;
  if(J.neckBase)J.neckBase.rotation.x+=.11;
  for(const a of b.legs){a.j.position.x+=a.side*.5;a.j.rotation.x+=a.front?-.1:.13;a.j.rotation.z=a.side*.08}
  if(b.tail?.length)b.tail[0].rotation.x+=q==='cat'?.68:.18
 }else if(P==='lizard'){
  if(k.frog){for(const a of b.legs){a.j.position.x+=a.side*.6;a.j.rotation.y=a.side*.27}}
  else if(q==='dragon'){
   for(const w of b.wings||[]){w.j.rotation.y=w.side>0?.39:PI-.39;w.j.rotation.z=.20;w.j.position.z-=.65}
   J.neck1.rotation.x+=.14;J.neck.rotation.x-=.16
  }else{neck.rotation.x-=.12;neck.position.z+=.75;for(const a of b.legs)a.j.rotation.y+=a.side*(a.front?.22:-.12)}
 }else if(P==='serpent'){
  if(k.upright)neck.rotation.x+=.045;
  else{for(const [i,r] of b.chain.entries())r.rotation.y+=.13*Math.sin(i*1.22);neck.rotation.x-=.12}
 }else if(P==='bird'){
  neck.rotation.x-=.16;neck.position.y+=.5;
  for(const r of b.wings||[]){r.j.rotation.z-=.27;r.j.position.y+=.55}
  if(b.tail?.length)b.tail[0].rotation.x+=.34;
  for(const a of b.legs)a.j.rotation.y+=a.side*.23
 }else if(P==='flyer'){
  neck.rotation.x-=.16;
  for(const a of b.wings||[]){a.j.rotation.z+=.15;if(a.el)a.el.rotation.z-=.35}
  for(const a of b.legs)a.j.rotation.x=.3
 }else if(P==='spider'){
  if(J.abdomen)J.abdomen.rotation.x+=.065;
  for(const a of b.legs)a.j.rotation.y*=1.035
 }else if(P==='insect'){
  neck.rotation.x-=.13;neck.position.z+=.65;
  if(J.abdomen)J.abdomen.rotation.x+=k.hover?-.3:.13;
  for(const a of b.arms||[])a.j.rotation.z+=a.side*.23;
  for(const a of b.legs)a.j.rotation.y*=1.1
 }else if(P==='crab'){
  for(const a of b.arms||[]){a.j.rotation.y+=a.side*.20;a.j.rotation.x-=.14}
  for(const a of b.legs)a.j.rotation.y*=1.13
 }else if(P==='fish'){
  b.core.rotation.x=-.1;
  for(const a of b.wings||[])a.j.rotation.z+=.24;
  if(b.tail?.length)b.tail[0].rotation.y=.31
 }else if(P==='orb'){
  b.core.rotation.x=-.17;
  for(const ch of b.tent||[])if(ch[0])ch[0].rotation.z+=ch[0].position.x*.15
 }else if(P==='plant'){
  for(const a of b.arms||[])a.j.rotation.z+=a.side*.25;
  if(b.jaw)b.jaw.rotation.x+=.19;
  if(k.treant)neck.rotation.z=.12;
  for(const a of b.legs)a.j.rotation.z+=a.side*.13
 }
}

function carvePart(b,v,name){
 if(!L4.active||!v.m.size)return;
 const {body:shape,detail,paint}=L4.opts,s=b.s,t=s.traits,gear=b.lookItems;
 const c={};for(const key in s.colors)c[key]=hx(s.colors[key]);
 const box=v.bounds(),{x0,x1,y0,y1,z0,z1}=box,cx=(x0+x1)/2,cz=(z0+z1)/2;
 const w=x1-x0+1,h=y1-y0+1,depth=z1-z0+1;
 const high=mixc(c.main,0xfff3d9,.31),shadeC=mixc(c.main,c.second,.6),lit=mixc(c.trim,0xfff4cf,.47),steel=0xb1c7df;
 const isHuman=b.plan==='human',armor=gear.outfit==='armor';
 // Bevel only the corners of solid body masses. Narrow parts, face pixels and wearables stay intact.
 if(shape&&/^(torso|pad|mid|trunk|shellP|head|thorax)$/.test(name)&&w>=4&&depth>=3&&h>=3){
  for(const [x,y,z,col] of v.list()){
   if(col&GLOWBIT||x!==x0&&x!==x1||z!==z0&&z!==z1||y!==y1&&y!==y0)continue;
   if(v.has(x+(x===x0?1:-1),y,z)&&v.has(x,y,z+(z===z0?1:-1))&&v.has(x,y+(y===y0?1:-1),z))v.del(x,y,z);
  }
 }
 if(isHuman){
  if(name==='head'&&gear.hat==='knight'){
   const n=R(b.lookHead),mid=(n-1)/2,ey=Math.floor(n*.42),top=n;
   if(shape){
    for(const [x,y,z,col] of v.list()){
     if(y>top&&col===c.trim)v.del(x,y,z);
     if(y>=top-1&&((x===-1||x===n)&&(z===-1||z===n)||y===top&&(x===-1||x===n||z===-1||z===n)))v.del(x,y,z)
    }
    const crest=paint?0xd72d45:c.trim;
    for(let x=Math.floor(mid);x<=Math.ceil(mid);x++){
     const k=Math.floor(mid);
     v.set(x,top+1,k,c.trim);
     for(let j=0;j<=Math.max(3,k+2);j++){
      const a=k+1-j,r=top+2+Math.min(j,1)-Math.max(0,j-k-1);
      v.set(x,r,a,crest).set(x,r-1,a,shade(crest,.72));
     }
     v.set(x,top,-2,shade(crest,.6));
    }
   }
   if(detail){
    for(let x=-1;x<=n;x++){
     const edge=x<0||x>=n;
     v.set(x,ey,n,edge?c.trim:0x11152a);
     if(ey>=2)v.set(x,ey-1,n,edge?M.steel2:0x151931);
     v.set(x,ey+1,n,edge?M.steel2:steel);
     if(!edge)v.set(x,ey+1,n+1,Math.abs(x-mid)<1?lit:0xc2dbef);
     if(!edge&&x%2===1&&x<n-1)v.set(x,ey,n+1,0x536282);
    }
    for(const x of [-1,n]){
     v.set(x,ey+1,Math.floor(mid),c.trim).set(x,ey,Math.floor(mid),shade(c.trim,.75));
     v.set(x,ey,n-1,0x283045);
    }
    for(const x of [0,n-1])v.set(x,ey,n,glow(0x6feaff));
   }
  }
  if(name==='pad'&&shape){
   for(let x=x0+1;x<x1;x++)for(let z=z0+1;z<z1;z++)v.set(x,y1+1,z,steel);
  }
  if(name==='pad'&&detail)for(const x of [x0,x1])v.set(x,y0+1,z1,c.trim);
  if(name==='torso'&&detail&&h>=5&&gear.outfit!=='bare'){
   if(armor){
    for(let x=x0;x<=x1;x++){
     const side=Math.abs(x-cx);
     v.set(x,y1-1,z1+1,side>=w/2-1?c.trim:steel);
     if(side<1.5)for(let y=y0+2;y<y1;y++)v.set(x,y,z1+1,y===y0+2?c.trim:c.main);
     if(side<1)v.set(x,y1-2,z1+1,lit);
    }
   }else if(gear.outfit!=='rags'){
    for(let x=x0;x<=x1;x++)v.paint(x,y1-R(1.6-1.5*Math.abs(x-cx)/w),z1,c.trim)
   }
  }
  if(/^leg[LR]$/.test(name)&&armor&&detail){
   for(let x=x0;x<=x1;x++){
    v.set(x,1,z1,M.steel2).set(x,0,z1,0x273048);
    v.set(x,Math.floor(h*.52),z1,steel);
    if(x===x0)v.set(x,Math.floor(h*.52)+1,z1,c.trim);
   }
  }
  if(name==='capeP'&&paint)for(const [x,y,z] of v.list()){
   v.paint(x,y,z,y===y0||x===x0||x===x1?c.trim:shade(c.main,Math.abs(x)%3===0?.58:.91));
  }
  if(name==='handLP'&&gear.off==='shield'&&detail){
   for(let y=-4;y<=4;y++){
    let m=y===-4?0:y===-3?1:y===-2||y===4?2:3;
    for(let z=-m;z<=m;z++){
     let edge=Math.abs(z)===m||y===4;
     v.set(1,y,z,edge?c.trim:c.main);
     if(edge||Math.abs(y)<3&&z===0||y===1&&Math.abs(z)<3)v.set(2,y,z,edge?shade(c.trim,.85):lit);
    }
   }
   v.set(3,1,0,0xeffbff)
  }
  if(name==='handRP'&&gear.main==='sword'&&detail){
   v.set(-2,0,3,c.trim).set(2,0,3,c.trim).set(-2,0,2,c.trim).set(2,0,2,c.trim);
   for(let z=3;z<10;z++)v.set(0,0,z,steel).set(0,1,z,0xf3fdff);
   v.set(0,0,10,0xfafcff).set(0,0,-2,c.trim).set(0,1,2,glow(0x32d7c5));
  }
 }
 if(b.plan==='spider'){
  if(name==='abdomenP'&&paint&&t.pattern!=='none'&&['auto','spots'].includes(t.pattern)){
   for(const [x,y,z,col] of v.list()){
    if(v.has(x,y+1,z)||y<y0+h*.48||col===M.bone)continue;
    const a=Math.abs(x-cx)/(w*.5),q=Math.abs(z-cz)/(depth*.5);
    if(a<.24+.56*q&&q<.75)v.paint(x,y,z,q<.28?shade(c.hair,.83):c.hair);
    else if(a<.65)v.paint(x,y,z,c.main)
   }
  }
  if(/^leg\dD$/.test(name)){
   for(const [x,y,z] of v.list()){
    if(paint)v.paint(x,y,z,y===-2||y===-3?c.hair:y<-3?shade(c.second,.72):c.main);
    if(shape&&y>=-2)v.set(x,y,z-1,y===-2&&paint?c.hair:shadeC)
   }
   if(detail)v.set(0,1,0,high).set(0,2,0,c.main)
  }
  if(name==='thorax'&&detail){
   const n=b.lookHead,mid=(n-1)/2;
   if(t.mouth==='auto'||t.mouth==='fangs'){
    for(const sd of [-1,1]){
     const x=R(mid+sd*Math.max(1,n*.35)),len=Math.max(2,R((s.fsize.mouth||1)*n*.46));
     v.set(x,0,n,shadeC);
     for(let j=0;j<len;j++)v.set(x,-j,n+1,M.teeth);
     if(n>=6)v.set(x-sd,1-len,n+2,M.bone);v.set(x,1-len,n+2,M.teeth)
    }
   }
   if((t.eyes==='auto'&&s.kind!=='jumper'||t.eyes==='many')&&!s.fsize.eyes){
    for(const [x,y,z,col] of v.list()){
      if((col&0xffffff)!==c.eye||z!==n-1)continue;
      if(y>=n-1)v.del(x,y,z);else v.paint(x,y,z,shadeC)
    }
    for(const sd of [-1,1]){
    const x=R(mid+sd*Math.max(1,n*.32));
    const ey=Math.max(1,n-3);
    v.set(x,ey,n,mixc(c.eye,0xffb938,.5)|GLOWBIT);
    v.set(x-sd,ey,n,0x130f22);
    if(n>=5)v.set(x-sd,ey-1,n,eyeC(c));
    if(n>=5)v.set(x,ey+1,n-1,0x2e193b);
    v.set(x,ey+2,n-1,eyeC(c)).set(x,ey+1,n-1,c.main);
    v.set(x,ey+1,n-2,c.main);
    }
   }
  }
 }
 if(b.gait==='worm'){
  if(/^segP/.test(name)){
   const idx=+name.slice(4);
   if(shape)for(let x=1;x<w-1;x++)for(const sign of [-1,1]){
    const y=Math.max(0,y1-1),a=sign<0?-1:w;
    v.set(a,y,x,c.main);v.set(x,y,a,c.main)
   }
   if(detail&&t.spikes!=='none'&&idx%2===0){
    for(const sign of [-1,1])for(let u=0;u<Math.ceil(w*.22);u++){
     const x=sign===-1?-u:w-1+u;
     v.set(x,Math.floor(y1*.55)+Math.floor(u*.6),1,c.trim);
     if(u<2)v.set(x,Math.floor(y1*.55)+1,1,shade(c.trim,.8))
    }
    for(let j=0;j<Math.ceil(w*.32);j++){
     const sz=Math.max(0,Math.floor(w*.15-j/2));
     for(let d=-sz;d<=sz;d++)v.set(R(cx)+d,R(y1*.56)+Math.floor(j/2),z0-j-1,j===0?shade(c.trim,.77):c.trim)
    }
   }
   if(paint)for(let x=1;x<w-1;x++)v.paint(x,y1,z1,shade(c.second,.69));
  }
  if(name==='head'&&(shape||detail)){
   const n=b.lookHead,f=b.lookDepth-1,m=(n-1)/2,r=n/2;
   for(let x=0;x<n;x++)for(let y=0;y<n;y++){
    let d=Math.hypot(x-m,y-m),a=Math.atan2(y-m,x-m),l=Math.round(a*8/PI);
    if(shape&&d>r+.37){for(let z=0;z<=f;z++)v.del(x,y,z);continue}
    if(!detail||t.mouth==='none'||d>r+.31)continue;
    if(d<r-1.35){
     v.del(x,y,f);v.set(x,y,f-1,d<r*.53?0x180f20:0x9f2338);
     if(d>=r-2.45&&Math.abs(l-a*8/PI)<.28)v.set(x,y,f,M.teeth);
    }else v.set(x,y,f,d>r-.6?high:c.main);
   }
   if(detail&&t.mouth!=='none')for(let i=0;i<6;i++){
    const a=i*PI/3,sz=Math.max(2,R(n*.3*(s.fsize.mouth||1)));
    for(let j=0;j<sz;j++){
     const d=r-1-j*.51,x=R(m+Math.cos(a)*d),y=R(m+Math.sin(a)*d);
     v.set(x,y,f+1+j,j===0?M.bone2:M.teeth);
     if(j===0&&n>=10)v.set(x,y+(y>m?-1:1),f+1,M.bone)
    }
   }
  }
 }
 // Extend the existing animated limbs, preserving their rig pivots.
 if(b.plan==='fish'){
  if(name==='tailP'&&shape){
   for(const [x,y,z] of v.list())if(z===z0&&Math.abs(y)>=Math.max(1,y1-1)){
    v.set(x,y,z-1,c.trim);
    if(Math.abs(y)===y1)v.set(x,y+Math.sign(y),z-1,lit)
   }
  }
  if(detail&&name==='fin')v.set(x1+1,y1,z0,lit).set(x1,y0,z0,c.hair);
  if(detail&&name==='torso'&&s.kind==='pike'){
   const x=Math.floor(cx),z=R(z0+depth*.34);
   for(let i=0;i<3;i++){
    const a=v.list().filter(q=>q[0]===x&&q[2]===z+i).map(q=>q[1]);
    if(!a.length)continue;
    const y=Math.max(...a);
    v.set(x,y+1,z+i,i===1?lit:c.trim);
    if(i===0)v.set(x,y+2,z,M.bone)
   }
  }
 }
 if(b.plan==='flyer'&&s.kind==='moth'&&name==='wingIn'){
  const x=R(x0+.65*(w-1)),y=R((y0+y1)/2);
  if(shape||detail){
   for(const i of [x-1,x,x+1]){
    const ys=v.list().filter(q=>q[0]===i).map(q=>q[1]);if(!ys.length)continue;
    const low=Math.min(...ys);
    v.set(i,low-1,z0,c.second);
    if(i===x)v.set(i,low-2,z0,mixc(c.hair,c.main,.5));
    if(i===x+1)v.set(i,Math.max(...ys)+1,z0,lit)
   }
  }
  if(paint){
   for(const [i,j,k] of v.list())if(Math.abs(i-x)+Math.abs(j-y)===1)v.paint(i,j,k,c.second);
   v.paint(x,y,z0,c.hair);
   for(let i=x0;i<=x1;i++)if(v.has(i,y1,z0))v.paint(i,y1,z0,lit)
  }
 }
 if(b.plan==='insect'&&s.kind==='mantis'&&name==='claw'){
  if(shape)v.set(x0,y1,z1+1,c.trim).set(x0,y1-1,z1+1,M.bone).set(x0,y1-2,z1+1,M.teeth);
  if(detail)v.set(x0,y1-1,z1-1,c.second).set(x0,y1-2,z1-1,M.bone).set(x0,y1+1,z1,lit);
  if(paint)for(let y=y0;y<y1;y++)if((y-y0)%2===0)v.paint(x0,y,z0,c.second);
 }
 // Shared accents for generated families. Work with the colours selected in the editor.
 if(paint&&/^(wingP|tailP|fin|tentP|branch|claw|pincer|shellP|segP|neckP|horn|leaf)/.test(name)&&b.gait!=='worm'){
  for(const [x,y,z,col] of v.list()){
   if(col&GLOWBIT)continue;
   if(y===y1&&h>=3)v.paint(x,y,z,mixc(col,c.trim,.55));
   else if(x===x0&&w>=3||y===y0&&h>=3)v.paint(x,y,z,shade(col,.74))
  }
 }
 if(paint&&!isHuman&&name==='torso'&&t.pattern!=='none'){
  for(const [x,y,z,col] of v.list()){
   if(col&GLOWBIT||col!==c.main)continue;
   const side=!v.has(x-1,y,z)||!v.has(x+1,y,z);
   if((b.plan==='slime'||b.plan==='orb')&&(x-cx<-.12*w&&x-cx>-.36*w)&&!v.has(x,y+1,z)&&z>cz&&z<cz+depth*.3)v.paint(x,y,z,mixc(c.main,0xeaffff,.77));
   if((b.plan==='beast'||b.plan==='lizard'||b.plan==='insect'||b.plan==='bird'||b.plan==='fish')&&side){
    if(y<y0+h*.3)v.paint(x,y,z,mixc(c.main,c.second,.6));
    else if(y>y0+h*.55&&((z+Math.floor(y/2))%5===0))v.paint(x,y,z,mixc(c.hair,c.main,.3))
   }
   if(b.plan==='golem'&&side&&(y===y1-1||y===y0+1))v.paint(x,y,z,mixc(c.main,c.trim,.42))
  }
 }
 if(detail&&b.plan==='lizard'&&name==='head'&&s.kind==='dragon'&&t.mouth!=='none'){
  const hh=R(b.lookHead*.7);
  for(let x=0;x<b.lookHead;x++){
   v.set(x,1,b.lookDepth-1,0x401425);
   if(x%3===1)v.set(x,1,b.lookDepth,M.teeth)
  }
  for(const x of [1,b.lookHead-2])v.set(x,hh-1,b.lookDepth-2,0x32162a)
 }
 if(detail&&b.plan==='golem'&&name==='torso'&&w>=6&&h>=5){
  const m=R(cx),my=R(y0+.59*h);
  for(let x=-2;x<=2;x++)for(let y=-2;y<=2;y++){
   const a=Math.abs(x)+Math.abs(y);
   if(a<=2&&v.has(m+x,my+y,z1))v.set(m+x,my+y,z1+1,a===2?c.second:a===1?c.trim:glow(c.eye));
  }
 }
 if(detail&&!isHuman&&b.plan!=='spider'&&b.gait!=='worm'&&/^(head|torso|shellP|mid|canopy)$/.test(name)&&w>=4){
  for(const [x,y,z,col] of v.list()){
   if(col&GLOWBIT||col===c.eye||v.has(x,y+1,z)||y<y0+h*.44||col===M.teeth)continue;
   if(z<cz&&Math.abs(x-cx)<w*.22&&z%2===0)v.set(x,y+1,z,mixc(col,c.trim,.46))
  }

 }
}
function sculptSettings(b,bs,k){
 b.lookItems=bs.parts;
 if(L4.active&&L4.opts.body){
  const styles={human:[1,1.06,1.14],golem:[1,1.12,1.15],spider:[1.08,1.07,1.10],beast:[.95,1.08,1.16],lizard:[1,1.05,1.18],slime:[.9,1.14,1.08],serpent:[.92,1,1.21],insect:[1,1.1,1.1],bird:[.97,1.04,1.18],flyer:[1,1.06,1.14],fish:[1,1.08,1.13],plant:[1,1.11,1.18],crab:[.96,1.14,1.1],orb:[1,1.13,1.08]};
  const [h,w,hd]=styles[b.plan]||[1,1,1];bs.W=Math.min(2.6,bs.W*w);bs.H=Math.min(2.6,bs.H*h);bs.Hd=Math.min(2.4,bs.Hd*hd);
 }
 b.lookHead=D((k.ce||k.hs||k.head||6)*bs.Hd,b.plan==='human'||b.plan==='spider'?3:2);
 b.lookDepth=D((k.hl||4)*bs.Hd,2)
}
function stance4(b){
 if(!L4.active||!L4.opts.body)return;
 if(b.gait==='worm'){
  const chain=b.chain;
  for(let i=0;i<chain.length;i++){
   const p=i/chain.length;
   chain[i].rotation.x=p<.36?-.125:p<.72?.13:.23;
   chain[i].rotation.z=p<.43?.174:-.129
  }
  b.neck.rotation.x-=.61;
 }
 if(b.plan==='human'){
  if(b.j.shL)b.j.shL.rotation.x=-.22;
  if(b.j.shR)b.j.shR.rotation.x=-.30;
  if(b.j.handR&&b.lookItems.main==='sword'){b.j.handR.rotation.x=-.78;b.j.handR.rotation.y=-.79;}
  if(b.j.handL&&b.lookItems.off==='shield')b.j.handL.rotation.y=-.56;
  if(b.capeJ)b.capeJ.rotation.x=.23;
  if(b.j.hipL&&b.j.hipR){b.j.hipL.position.x+=.42;b.j.hipR.position.x-=.42;b.j.hipL.position.z+=.6;b.j.hipR.position.z-=.6}
 }
}
function flourish4(b,name,t){
 if(!L4.active||!L4.opts.motion||name==='death')return;
 const breath=Math.sin(t*2.8),feet=b.legs||[],s=b.j.spine;
 if(name==='idle'||name==='walk'){
  if(s){s.rotation.z+=.035*breath;s.rotation.y+=.09*Math.sin(t*1.4)}
  if(b.capeJ)b.capeJ.rotation.x+=.09*Math.sin(t*3+.4)
  if(b.plan==='spider'&&feet.length>=2){for(const l of feet.slice(0,2))l.j.rotation.z+=l.side*(.09+.08*Math.sin(t*3+l.side))}
  if(b.gait==='worm')b.neck.rotation.z+=.15*Math.sin(2*t)
  if(b.neck&&b.neck!==b.core)b.neck.rotation.x+=.07*Math.sin(2*t+.4)
  if(name==='walk')b.rig.rotation.z+=.052*Math.sin(t*7.5)
 }else if(name==='attack'){
  const p=clamp(t/DUR.attack,0,1),prep=eIO(seg(p,0,.26))*(1-eIn(seg(p,.36,.48))),hit=eOut(seg(p,.43,.54))*(1-eIO(seg(p,.59,1)));
  b.rig.position.z+=Math.min(b.h*.095,2.5)*(hit-prep*.6);
  b.core.scale.y*=1-.09*prep+.035*hit;
  if(b.plan==='spider')for(const l of feet.slice(0,2)){
    l.j.rotation.z+=l.side*(prep*.32-hit*.15);l.knee.rotation.z+=l.side*prep*.26
  }
  if(s)s.rotation.y+=-.26*prep+.19*hit;
  if(b.gait==='worm')b.neck.rotation.x+=-.38*prep+.32*hit;
  if(b.capeJ)b.capeJ.rotation.x+=.47*hit
 }else if(name==='hurt')b.rig.rotation.z+=.17*Math.sin(t*20)*Math.max(0,1-t/.5)
}

// Tower patterns. Store authorship independently from gear and retain the unmodified settings underneath.
const fields8={job:['Unassigned','Reception','Security','Construction','Records'],rank:['Staff','Manager','Director','Chief Executive','Founder'],role:['Unassigned','Support','Ranged','Melee','Guard'],zone:['Crossroads','The Crawl','Barrage Hall','Drum Vaults','The Crucible','The Plunge','Mothlight Hollow','Trial Halls','Trap Vault','Boardroom'],cloth:['Signature','Ink','Jade','Persimmon','Plum']};
function clean8(t){
 let r={id:Number.isInteger(t.id)&&t.id>=0&&t.id<83?t.id:-1};
 if(t.cut9===1||t.cut9===2)r.cut9=t.cut9;
 if(t.work===1)r.work=1;
 for(const k in fields8)r[k]=fields8[k].includes(t[k])?t[k]:fields8[k][0];
 return r
}
function stock8(i){
 const s=JSON.parse(JSON.stringify(PRESETS[i].s));
 s.shift8=clean8({id:i,job:i===11||i===44?'Reception':i===7?'Security':undefined,role:i===1||i===3||i===64?'Ranged':i===0||i===7?'Guard':undefined});return s
}
function identity8(s){
 const id=s.shift8.id,p=PRESETS[id]?.s;
 if(!p||p.plan!==s.plan||p.kind!==s.kind)return -1;
 return id===1?0:id===64?1:id===11?2:id===44?3:-1
}
// Look 4 • Template space stays separate from the skeleton and editable settings.
// Each pattern maps back to the bone pivot supplied by the regular builder.
const patterns9={
 0:{name:'Knight',dye:0x273d60,lining:0x20243b,trim:0xe0ac51},
 2:{name:'Rogue',dye:0x38354f,lining:0x222239,trim:0xb03650},
 3:{name:'Ranger',dye:0x34715e,lining:0x443343,trim:0xe5b454},
 36:{name:'Keeper',dye:0x384352,lining:0x20253a,trim:0xc48d46}
};
function prepare9(b){
 const s=b.s,id=b.shift.id,p=patterns9[id],base=PRESETS[id]?.s;
 if(!p||s.plan!==base.plan||s.kind!==base.kind)return;
 const match=k=>s.parts[k]===base.parts[k],t=b.custom8;
 const face=['hat','hair','face','beard'].every(match)&&['eyes','mouth','horns','ears'].every(k=>s.traits[k]==='auto'&&!s.fsize[k]);
 const tone=[p.dye,shade(p.dye,1.12),mixc(p.dye,id===3?0x295666:0x26203c,.24)][b.shift.cut9||0];
 const dye=id!==36&&b.shift.cloth!=='Signature'?b.fabric8:t('main',tone);
 b.cast9={id,match,face,dye,dark:t('second',p.lining),gold:t('trim',p.trim),skin:t('skin',id===2?0xb96d50:0xf0ab7b),
 hair:t('hair',0x251e2b),eye:t('eye',id===36?0x77f5e6:0x261c29),cut:b.shift.cut9||0};
}
// Horizontal layers with stair-stepped bevels. Dimensions and cells remain integral.
function slab9(v,x,y,z,w,h,d,c,k=1){
 for(let i=0;i<d;i++){
  const j=Math.max(0,k-Math.min(i,d-i-1));
  if(w>2*j)v.box(x+j,y,z+i,w-2*j,h,1,c)
 }
 return v
}
function portrait9(v,a){
 const {id,skin,hair,dye,dark,gold,cut}=a,kn=id===0,r=id===2,shade1=shade(dye,.69);
 // 7x7 facial plane, eye anchors are shared with the expression rig.
 slab9(v,-3,0,-3,7,7,8,skin);
 v.box(-2,0,4,5,1,1,shade(skin,.88)).box(-3,2,4,7,4,1,skin);
 if(kn){
  const steel=mixc(dye,0xb6c5d5,.46),ridge=mixc(steel,0xffffff,.23),red=0xa2362d;
  slab9(v,-4,5,-4,9,3,9,dye,2);slab9(v,-3,8,-3,7,1,7,steel,2);
  v.box(-1,9,-2,3,1,4,dye);
  for(let s of [-1,1]){
   v.box(s*4,2,-3,1,4,7,shade1).box(s*4,4,3,1,2,2,steel);
   for(let j=0;j<3;j++){
    let x=s*(4+(j>0?1:0));
    v.box(x,4-j*2,-3,1,2,6,dye).box(x,4-j*2,-3,1,1,6,steel);
    v.set(x,5-j*2,2,red)
   }
   v.box(s*3,1,4,1,3,1,dark).box(s*3,1,5,1,2,1,steel);
   v.box(s*3,6,-1,1,2,4,steel);
  }
  v.box(-3,5,5,7,1,1,shade1).box(-4,6,4,9,1,2,steel).box(-3,6,6,7,1,1,ridge);
  v.box(-2,0,5,5,2,1,dye).box(-1,1,6,3,1,1,steel);
  // A swept kabuto crest, with a distinct gap between the two prongs.
  v.box(-1,7,5,3,2,2,gold).set(0,8,7,red);
  for(let s of [-1,1])for(let i=1;i<=4;i++){
   const y=7+[0,0,1,2,3][i];
   v.box(s*i,y,5-(i>>2),1,i<4?2:1,2,gold).set(s*i,y+1,5,shade(gold,1.17));
   if(i===4&&cut===1)v.set(s*i,12,5,gold)
  }
  v.box(-3,1,-4,7,5,2,shade1);
 }else if(r){
  const lit=mixc(dye,0xa287a1,.2);
  slab9(v,-4,1,-5,9,6,9,dye,2);slab9(v,-4,6,-5,9,2,10,dye,2);
  slab9(v,-3,8,-4,7,1,8,lit,2);slab9(v,-2,9,-4,5,1,5,dye);
  for(let s of [-1,1]){
   v.box(s*4,1,2,1,5,3,shade1).box(s*4,3,3,1,3,2,dye).box(s*3,5,4,1,2,2,dye);
   v.box(s*3,0,4,1,3,1,dark)
  }
  v.box(-3,6,4,7,1,2,lit).box(-2,6,6,5,1,1,dye).box(-1,5,5,3,1,2,shade1);
  v.box(-3,0,4,7,2,2,dark).box(-1,2,5,3,1,1,dark).box(-2,1,6,5,1,1,shade(dark,1.45));
  v.box(-3,0,5,7,1,2,gold).box(3,0,3,2,2,2,shade(gold,.86));
  v.box(3,1,2,2,1,2,gold);
  v.box(-2,7,4,5,1,2,dye).box(-1,8,4,3,1,1,dye);
  v.box(3,2,4,1,3,1,shade1).box(-4,2,3,1,2,2,dye);
  if(cut===2)v.box(-4,5,4,1,1,2,gold);
 }else{
  const light=shade(hair,1.32),low=shade(hair,.69);
  slab9(v,-4,4,-4,9,4,9,hair,2);slab9(v,-3,8,-3,7,1,6,light);
  v.box(-3,1,-4,7,5,2,low);
  for(let s of [-1,1]){
   v.box(s*3,3,2,1,4,3,hair).box(s*4,3,1,1,3,2,low);
   v.box(s*4,2,0,1,2,2,skin).box(s*5,3,-1,1,1,2,skin).set(s*6,4,-1,skin).set(s*5,4,-1,skin);
   v.set(s*4,2,1,shade(skin,.84));
  }
  v.box(-3,5,4,3,2,2,hair).box(-2,6,5,3,2,1,light).box(0,6,4,3,2,2,hair).box(2,5,4,2,2,2,hair);
  v.box(-3,4,5,1,2,1,light).box(3,2,4,1,4,1,low);
  // High tie and the swept tail clear the quiver on the other shoulder.
  v.box(0,6,-6,3,3,2,gold);slab9(v,0,6,-10,5,4,5,hair);
  v.box(1,9,-9,3,1,4,light).box(2,4,-11,4,4,3,hair).box(3,2,-11,3,2,2,low);
  if(cut===1)v.box(4,1,-11,2,2,2,hair);
  v.box(-4,6,-2,9,1,6,dye).box(-3,6,3,7,1,3,dye);
  v.box(4,5,2,1,2,2,gold).box(-1,7,5,3,1,1,hair).box(1,6,5,2,1,1,hair);
  for(let j=0;j<5;j++)v.box(4+(j>>1),7+j,1-j,j===1||j===3?2:1,1,2,j===4?gold:0xffe6bb);
 }
}
function suit9(v,a,n,b){
 const {id,dark,gold,dye,skin,cut}=a,kn=id===0,r=id===2,red=kn?0xa33432:gold,leather=r?0x56323b:0x633930;
 const bright=shade(dye,1.22),deep=shade(dye,.69),steel=mixc(dye,0xb6c5d5,.46);
 const s=n.endsWith('L')?1:-1;
 if(n==='torso'){
  slab9(v,-3,0,-2,7,7,5,dye);v.box(-2,0,3,5,7,1,dye);
  v.box(-3,1,-2,7,1,6,kn?dark:leather).box(-1,1,4,2,1,1,gold);
  if(kn){
   v.box(-3,4,2,7,2,2,steel).box(-2,3,3,5,1,1,bright);
   v.box(-3,6,2,7,1,2,red).box(-1,5,4,3,1,1,red).set(0,4,4,gold);
   for(let i of [-1,1])v.box(i*3,0,1,1,1,3,bright).set(i*3,4,4,gold);
  }else{
   // Fitted crossover front with one field strap and turned collar.
   for(let y=2;y<7;y++){
    const x=y-4;
    v.set(x,y,4,r?deep:leather).set(x-1,y,4,r?bright:leather);
    if(y>=5)v.set(4-y,y,4,r?deep:0xf3dfbd)
   }
   v.box(-3,6,2,7,1,2,r?gold:bright).set(1,5,5,r?0xe1a665:gold);
   if(r)v.box(-3,5,3,3,1,2,shade(gold,.79));
   else v.box(2,0,3,2,2,2,leather).set(3,1,5,gold);
  }
  if(b.shift.rank!=='Staff')v.set(-2,4,4,0xffda89);
  if(b.shift.job==='Security')v.set(2,4,4,0xcedfea);
  if(b.shift.job==='Construction')v.box(0,1,4,3,1,1,0xf7ae52);
 }else if(n.startsWith('arm')){
  v.box(-1,-7,-1,2,7,2,dye).box(-1,-7,-1,2,2,2,kn||r?dark:skin);
  v.box(-1,-5,-1,2,2,3,kn?steel:r?deep:leather).box(-1,-3,-1,2,1,2,kn?dark:r?gold:0xf1dabe);
  if(!kn)v.box(-1,-2,-1,2,2,3,bright).box(s>0?1:-2,-2,-1,1,2,2,dye);
 }else if(n.startsWith('leg')){
  v.box(-1,-7,-1,2,7,3,dark).box(-1,-3,-1,2,3,3,kn?deep:dark);
  v.box(-1,-7,-1,2,2,4,kn?dark:r?0x2a2236:leather).box(-1,-7,0,2,1,4,0x201e2c);
  v.box(-1,-5,1,2,2,2,kn?steel:r?deep:leather).box(-1,-4,2,2,1,1,kn?bright:r?gold:0xb27643);
  if(kn)v.box(-1,-2,2,2,2,1,dye);
 }else if(n==='pad'){
  slab9(v,-2,-2,-2,4,3,5,dye);slab9(v,-2,0,-2,4,1,5,steel);
  v.box(-2,-1,2,4,1,1,gold);
 }
}
function gear9(v,a,n){
 const {id,dye,dark,gold,cut}=a,steel=0x9db4c5,edge=0xe4eee3,brass=id===2?0xe8a968:gold;
 if(n==='handLP'&&id===0){
  // Shield surface lies in local YZ, strapped to the left wrist.
  v.box(0,-1,-1,2,3,3,0x643832);
  for(let y=-5;y<=4;y++){
   const r=y===4?2:y<-2?5+y:3;
   v.box(2,y,-r,1,1,r*2+1,dark);
   for(let z=-r;z<=r;z++)v.set(3,y,z,Math.abs(z)===r||y===4?brass:dye)
  }
  v.box(4,-2,0,1,5,1,steel).box(4,1,-2,1,1,5,edge).set(5,1,0,gold);
 }else if(n==='handRP'&&id===3){
  v.box(0,-2,0,1,5,1,0x6c3b29);
  for(let s of [-1,1]){
   for(let i=2;i<=9;i++){
    let z=[0,0,0,0,-1,-1,-2,-3,-4,-5][i];
    v.box(0,i*s,z,1,1,2,i===2||i===8?gold:i===9?dark:0x864527);
   }
  }
 }else if(n==='handRP'||n==='handLP'){
  const len=id===0?12:7;
  v.box(0,0,-2,1,1,5,dark).set(0,0,-2,brass);
  v.box(0,-1,2,1,3,1,brass).box(0,0,3,1,1,len-2,edge).box(0,1,3,1,1,len-4,steel);
  if(id===0)v.set(0,0,len+1,edge).set(0,1,3,gold).box(0,-2,2,1,5,1,brass).set(0,2,3,brass).set(0,-2,3,brass);
  else v.set(0,1,len-1,edge);
 }else if(n==='backP'&&id===3){
  v.box(-6,-5,-3,4,9,3,0x633327).box(-6,3,-3,4,1,3,gold).box(-4,-3,-2,5,2,2,0x633327);
  for(let x=-6;x<=-4;x+=2)v.box(x,4,-2,1,4+(x===-4?1:0),1,0x76422d).box(x,7+(x===-4?1:0),-2,1,2,1,0xf4dbc0);
 }else if(n==='backP'){
  // Scarf flows away from both blade arcs, over the existing sheath.
  for(let i=0;i<9;i++)v.box(i-5,i-6,-2,2,2,1,dark);
  for(let i=0;i<9;i++)v.box(2+i,1-Math.floor(i/3),-2-Math.floor(i/2),1,2,2,i<5?gold:shade(gold,.83));
  v.box(10,-2,-6,2,1,2,gold).box(5,-2,-4,4,1,1,shade(gold,.65)).box(4,-1,-4,2,1,1,gold);
 }else if(n==='capeP'){
  for(let i=0;i<10;i++){
   let w=i<3?2:3;
   v.box(-w,-i,-(i>>2),2*w+1,1,(i===4||i===8)?2:1,i===9?0x782329:0xa4312d)
  }
 }
}
function keeper9(v,a,n,s){
 const {dye,dark,gold,eye,cut}=a,light=mixc(dye,0xb3bbc1,.31),rim=shade(gold,1.23),shadeG=shade(gold,.66),ember=glow(eye),red=0x9e3933;
 if(n==='head'){
  slab9(v,-6,0,-5,13,10,11,dye,2);
  v.box(-5,3,5,11,4,1,dark).box(-4,1,5,9,2,2,light);
  for(let side of [-1,1]){
   let x=side<0?-4:2;
   v.box(x,4,6,3,2,1,ember).set(side*2,5,6,dark);
   v.box(x,6,5,3,1,3,light).box(side*5,3,5,1,4,2,gold);
   v.box(side*6,2,-2,1,5,5,light).box(side*7,3,-1,1,3,3,gold);
  }
  v.box(-1,3,6,3,4,2,dye).box(-2,1,7,5,1,1,dark);
  for(let x of [-2,0,2])v.box(x,0,7,1,2,1,dye);
  // The old crown becomes the flared eaves of a bell tower.
  slab9(v,-8,7,-7,17,1,15,gold,2);slab9(v,-8,8,-7,17,1,15,dark,2);
  for(let j=0;j<3;j++)slab9(v,-6+j,9+j,-5+j,13-2*j,1,11-2*j,j===0?light:dye,2);
  for(let side of [-1,1]){
   v.box(side*8,9,-5,1,1,11,dark).box(side*7,9,5,1,1,2,gold);
   v.box(side*5,10,3,1,2,2,gold).box(side*6,11,3,1,2+cut,2,rim);
  }
  v.box(-1,11,-1,3,2,3,gold).box(0,13,0,1,1,1,rim).box(-1,8,8,3,2,1,rim).set(0,8,9,red);
 }else if(n==='torso'){
  slab9(v,-10,0,-6,21,12,13,dark,3);
  for(let j=0;j<3;j++)slab9(v,-10-j,4+3*j,-6,21+j*2,2,14,dye,2);
  slab9(v,-14,11,-7,29,9,16,dye,3);
  slab9(v,-13,19,-7,27,3,15,light,3);
  slab9(v,-9,20,-6,19,3,14,dark,2);
  for(let side of [-1,1]){
   for(let j=0;j<5;j++){
    let x=side*(4+j*2)-(side<0?1:0);
    v.box(x,13+j,8,2,3,2,light).box(x,16+j,8,2,1,2,j===4?gold:red)
   }
   v.box(side*9,10,8,1,3,1,shadeG);
  }
  // One recessed bronze bell, the clapper echoes the eye colour.
  v.box(-5,8,8,11,10,2,dark).box(-1,16,10,3,3,2,gold);
  slab9(v,-3,11,9,7,5,5,shadeG);slab9(v,-4,10,9,9,2,6,gold);
  v.box(-2,12,13,5,4,1,gold).box(-2,15,13,5,1,1,rim).box(-3,11,14,7,1,1,rim);
  v.box(-1,8,11,3,2,2,ember);
 }else if(n.startsWith('arm')){
  slab9(v,-4,-17,-4,9,17,9,dark,2);
  slab9(v,-7,-5,-7,15,7,15,dye,3);slab9(v,-6,2,-6,13,1,13,light,2);
  slab9(v,-7,-5,-7,15,1,15,gold,3);slab9(v,-6,-8,-6,13,3,13,light,2);
  // Separate cuff, thumb, knuckles and palm. Leave the elbow visibly open.
  slab9(v,-7,-24,-7,15,11,15,dye,3);slab9(v,-7,-15,-7,15,3,15,shadeG,3);
  slab9(v,-7,-13,-7,15,1,15,rim,3);
  for(let i=-1;i<=1;i++){
   v.box(i*4-1,-24,6,3,7,3,light).box(i*4-1,-24,5,3,2,3,dark);
   v.box(i*4-1,-18,6,3,1,3,gold)
  }
  v.box(s>0?-8:5,-21,2,4,6,5,dye);
  v.box(s>0?-8:5,-18,4,4,2,3,light);
 }else{
  slab9(v,-4,-11,-5,9,11,11,dark,2);
  slab9(v,-5,-12,-6,11,5,16,dye,2);slab9(v,-5,-12,-6,11,1,16,dark,2);
  v.box(-3,-9,8,7,2,2,light).box(-3,-7,5,7,5,2,light).box(-2,-6,7,5,3,1,dye);
 }
}
function carve9(b,j,v,p,n){
 const a=b.cast9;if(!a)return false;
 const {id,face,match}=a,keeper=id===36,head=n==='head',arm=/^arm[LR]$/.test(n),leg=/^leg[LR]$/.test(n),back=n==='capeP'||n==='backP';
 const worn=n==='torso'||n==='pad'||arm||leg;
 if(!(head&&face||worn&&match(leg?'legs':'outfit')&&(!keeper||b.s.traits.pattern==='auto')||
  !keeper&&(back&&match('back')||n==='handRP'&&match('main')||id!==3&&n==='handLP'&&match('off'))))return false;
 if(!(L4.get('detail')||worn))return false;
 v.m.clear();
 let sc=[1,1,1],center=[.5,0,.5];
 if(keeper){
  keeper9(v,a,n,j===b.j.shL?1:-1);
  const x=head?p[0]/4.8:n==='torso'?p[0]/13.5:p[0]/4.5;
  sc=[x,head?x:arm?p[1]/25:leg?p[1]/12:b.d.Ht/21,x];
 }else if(head){portrait9(v,a);sc.fill(p[0]/3.5)}
 else if(worn){
  suit9(v,a,n,b);
  if(n==='torso')sc=[p[0]/(id===3?2.5:3),b.d.Ht/7,clamp(p[2]/(id===3?1.5:2),.85,1.22)];
  else{center=[0,0,0];sc=[arm?clamp(p[0],.87,1.35):leg?clamp(p[0],.95,1.24):1,arm||leg?p[1]/7:1,1]}
 }else{gear9(v,a,n);center=[.5,.5,.5]}
 p.splice(0,3,...center);p.fit9=sc;return true
}
function finish9(b){
 const a=b.cast9;if(!a)return;
 if(a.face&&a.id!==36&&L4.get('detail')){
  const m=b.p.head;m.owner8=b;
  const eyes=[];
  for(let side of [-1,1]){
   const x=side*1.66,y=3.47,h=a.id===3?1.87:1.44,w=1.93;
   const white=block(m,'sclera',0xffedd4,x,y,4.65,w,h,.36);
   const iris=block(m,'pupil',a.eye,x-side*.17,y,4.92,.95,h*.89,.26);
   const glint=block(m,'catchlight',0xfff4de,x-side*.17-.20,y+.28,5.1,.34,.34,.16);
   const lid=block(m,'brow',shade(a.hair,.61),x,y+h*.5+.21,4.92,w+.26,.41,.66);
   eyes.push({white,iris,glint,lid,h,side})
  }
  if(a.id===3){
   block(m,'nose',shade(a.skin,.91),0,2,4.38,.81,.68,.79);
   block(m,'mouth',0x812e29,.07,1.31,4.66,1.58,.31,.56)
  }
  b.portrait9=eyes
 }
 if(a.id===3&&a.match('main')&&L4.get('detail')){
  const m=b.p.handRP;m.owner8=b;
  b.string9=[-1,1].map(s=>block(m,'bowstring',0xe7c483,0,4.5*s,-5,.18,9.1,.18))
 }
}
function stance9(b){
 const a=b.cast9;if(!a)return;
 const j=b.j;
 if(a.id===3){
  if(a.match('back')){j.back.rotation.z=.16;j.back.position.x+=1}
  if(a.match('main')){j.shR.position.x-=.45;j.shR.rotation.z=-1.09;j.handR.rotation.z=.64;j.handR.rotation.x=1.08}
 }
 orient9(b);if(a.id===0){if(a.match('off'))j.shL.rotation.z=.44}
 if(a.id===2){
  j.spine.rotation.y=-.18;j.neck.rotation.y=.18;
  if(a.match('off')){j.shL.rotation.z=.61;j.handL.rotation.y=1.30;j.handL.rotation.x=.54}
  j.hipL.rotation.z+=.16;j.hipR.rotation.z-=.15
 }
 if(a.id===36){
  j.shL.position.x-=1.2;j.shR.position.x+=1.2;
  j.shR.rotation.z=-.12;j.shL.rotation.z=.09;
  j.shL.rotation.x=-.38;j.shR.rotation.x=-.44;j.neck.rotation.x-=.055}
}
// Keep the bow upright through the walking swing. Aim in torso space.
function orient9(b){
 const j=b.j;if(!j.handR||!b.cast9?.match('main')||b.cast9.id!==3)return;
 const q=j.shR.quaternion.clone().invert();
 j.handR.quaternion.copy(q.multiply(new T.Quaternion().setFromEuler(new T.Euler(.02,-.86,.31,'YXZ'))))
}
function motion9(b,name,t){
 const a=b.cast9;if(!a)return;
 const u=t/DUR.attack,attack=name==='attack'&&L4.get('motion');
 const pulse=(l,p,r)=>{const q=clamp(Math.min((u-l)/(p-l),(r-u)/(r-p)),0,1);return q*q*(3-2*q)};
 const wind=attack?pulse(0,.34,.52):0,hit=attack?pulse(.35,.54,1):0;
 const blink=name==='idle'?Math.max(0,1-Math.abs(t%3.25-2.67)*13):0;
 for(const e of b.portrait9||[]){
  const y=e.h*(1-.23*wind)*(1-.97*blink);
  e.iris.scale.y=y*.9;e.white.scale.y=y;e.glint.visible=y>1;
  e.lid.position.y=3.47+y/2+.18;e.lid.rotation.z=e.side*((a.id===3?.07:.17)+wind*.18)
 }
 if(b.string9){
  const draw=attack?2.45*pulse(.02,.36,.49):0;
  b.string9.forEach((line,i)=>{
   line.position.z=-5-draw*.5;line.scale.y=Math.hypot(9,draw)+.1;line.rotation.x=(i?1:-1)*Math.atan2(draw,9)
  })
 }
 orient9(b);if(!attack)return;
 const j=b.j;
 if(a.id===36){
  const f=mk(phz(u,.36,.5,.62));
  j.shR.rotation.x-=f(-2.8,-.35);
  j.shL.rotation.x-=f(.35,.55);
  j.shR.rotation.x-=2.20*wind+.28*hit;
  j.shL.rotation.x-=2.36*wind+.25*hit;
  j.spine.rotation.y-=f(-.45,.5);
  j.spine.rotation.x+=-.21*wind+.27*hit;j.neck.rotation.x+=.26*wind-.21*hit;
 }else if(a.id===3&&a.match('main')){
  const f=mk(phz(u,.36,.5,.62));
  j.spine.rotation.y-=f(-.45,.5);
  j.spine.rotation.y-=.09*wind+.25*hit;
  j.shR.rotation.x-=f(-.84,-.8);j.shR.rotation.z-=f(.15,.58);
  
  j.shR.rotation.x-=.70*wind+.72*hit;
  j.shR.rotation.z+=.13*wind+.14*hit;orient9(b);
  if(!j.handL){j.shL.rotation.x-=.65*wind;j.shL.rotation.z-=.46*wind}
 }else if(a.id===2){
  j.spine.rotation.y+=.39*wind-.13*hit;
  if(a.match('main')){j.shR.rotation.x+=.92*wind;j.shR.rotation.z-=.18*wind;j.handR.rotation.y-=.45*hit}
  if(a.match('off')){j.shL.rotation.x-=hit*.8;j.handL.rotation.y-=hit*1.1}
 }else if(a.id===0){
  if(a.match('off'))j.shL.rotation.x-=.3*wind;
  if(a.match('main')){j.shR.rotation.z-=.26*wind;j.shR.rotation.x+=.96*wind;
   const wrist=j.shR.quaternion.clone().invert().multiply(new T.Quaternion().setFromEuler(new T.Euler(-1.14,-.48,0,'YXZ')));
   j.handR.quaternion.slerp(wrist,wind)}
 }
}

// Common shaping for unassigned rigs, base types and newly rolled characters.
// Existing fitted patterns have their own measurements and animation.
// Look 4 · creatures. The active rig owns every voxel. Never modify the source settings.
// Tower • new volumes on the existing Look 3 skeleton. Local coordinates are voxel centres.
// Hand-edited parts keep their native decorator pipeline. Material and colour edits are live.
function build13(b,j,src,p,n){
 if(!L4.rebuild13||!b.art11||b.plan==='human')return false;
 const k=b.kind,P=b.plan,{c,g}=b.form,s=b.s,id=b.shift.id,ref=PRESETS[id]?.s,base=ref?.kind===k?ref:null;
 const face=n==='head'||n==='thorax'&&P==='spider'||n==='trunk'||n==='torso'&&(['orb','slime','plant','crab','fish'].includes(P)||k==='frog');
 const custom=(...a)=>a.some(h=>s.fsize[h]||s.traits[h]!== (base?.traits[h]||'auto'));
 if(face&&(custom('eyes','mouth','horns','ears')||s.fsize.hat||g.face!=='none'||g.hat!=='none'&&!({gull:'bandana',mole:'flower',king:'crown',wood:'straw',scarecrow:'straw'}[k]===g.hat)))return false;
 if(/wing/i.test(n)&&custom('wings')||/^tail/.test(n)&&custom('tail')||!/^leg/.test(n)&&custom('spikes','pattern'))return false;
 const V=new Vox(),F=n==='head',T=n==='torso',A=n==='abdomenP',leg=n.startsWith('leg'),boss=s.tier==='boss',wing=n.startsWith('wing'),left=j.position.x<0?-1:1;
 let pitch=.5,origin=[.5,.5,.5];
 const rank={heron:1.8,deer:1.8,hermit:1.8,wood:1.8,treant:1.8,king:1.8,dragon:1.8,crystal:1.35}[k]||1;
 const ratio=TIERS[s.tier].s/(TIERS[base?.tier]?.s||rank);
 const scale=F?[1,1,1].map(()=>s.head*Math.pow(ratio,.8)):[s.width*ratio,s.height*ratio,Math.sqrt(s.width*s.height)*ratio];
 const rr=Math.round,abs=Math.abs,ink=0x201c2c,iv=0xffe6b9,white=0xfff2d7,red=0xc04637,gold=0xf2b44e;
 const tone=(field,color)=>base?b.custom8(field,color):c[field],M=c.main,S=c.second,C=c.trim,E=eyeC(c),D=mixc(M,ink,.55),L=mixc(M,iv,.31),U=mixc(S,white,.5);
 const pair=f=>{for(const d of [-1,1])f(d)};
 // Centred blocks, chamfered masses, tapered strokes and left/right mirrored face relief.
 const box=(x,y,z,w,h,d,c)=>V.box(rr(x-w/2+.5),rr(y-h/2+.5),rr(z-d/2+.5),w,h,d,c);
 const o=(x,y,z,w,h,d,c,power=2.38)=>{
  const u=rr(x-(w-1)/2),a=rr(y-(h-1)/2),r=rr(z-(d-1)/2);
  for(let i=0;i<w;i++)for(let l=0;l<h;l++){
   let sum=abs((2*i+1-w)/w)**power+abs((2*l+1-h)/h)**power;
   if(sum>=1.025)continue;
   let lo=Math.max(0,Math.ceil((d-1-d*(1.025-sum)**(1/power))/2));
   if(d-2*lo>0)V.box(u+i,a+l,r+lo,1,1,d-2*lo,c)
  }
 };
 const tip=(x,y,z,a,f,r,w,end,col)=>{
  let steps=Math.max(abs(x-a),abs(y-f),abs(z-r),1);
  for(let i=0;i<=steps;i++){let t=i/steps,u=rr(w+(end-w)*t);o(rr(x+(a-x)*t),rr(y+(f-y)*t),rr(z+(r-z)*t),u,u,u,col)}
 };
 const dot=(x,y,z,c)=>V.set(rr(x),rr(y),rr(z),c);
 const stripe=(test,col)=>{for(let q of V.list())if(test(...q))q[3]=col};
 const gaze=(x,y,z,iris=E,ang=1,wide=3)=>{
  pair(d=>{
   box(x*d,y,z,wide+1,3,2,ink);box(x*d,y,z+1,wide,2,1,iris);
   if(wide>=3){box((x-1)*d,y,z+2,1,2,1,ink);dot((x-1)*d,y+1,z+2,white)}
   tip((x-2)*d,y+1,z+1,(x+2)*d,y+1+ang,z,2,1,ink);box(x*d,y,z+2,Math.max(2,wide-1),1,1,iris)
  })
 };
 const front=(x,y,col)=>V.front(x,y,col);
 const fleck=(x,y,z)=>{box(x,y,z,3,1,1,white);dot(x-1,y-1,z,white)};
 const variation=(s.width<.98?-1:s.width>1.02?1:0);
 if(P==='slime'&&T&&['cone','drop','king'].includes(k)){
  const king=k==='king',spit=k==='cone',a=king?tone('main',0x3973a3):spit?tone('main',0x276856):tone('main',0x309e7a);
  const low=mixc(a,ink,.39),lit=mixc(a,S,.52);
  if(spit){
   // Frothing seedpod with a flared hollow throat, angled upward.
   o(0,5,-1,15,11,14,a);o(0,10,-2,10,11,10,a);
   pair(d=>{tip(d*3,3,-4,d*9,4,-6,6,1,low);tip(0,5,0,d*8,1,5,6,3,lit);tip(d*3,9,-4,d*8,16,-7,4,1,C)});
   for(let i=0;i<=9;i++){
    let r=i<5?4:i<7?5:6,h=13+rr(i*.42);
    for(let x=-r;x<=r;x++)for(let y=-r;y<=r;y++){
     let q=Math.hypot(x,y);
     if(q<=r+.2&&(i<4||q>r-1.6))dot(x,h+y,i-2,i>=7?lit:i<4&&q<3?ink:a)
    }
   }
   box(0,15,1,6,5,1,ink);box(0,16,2,4,2,1,0x832b42);
   o(0,6,4,15,6,7,a);gaze(5,6,8,glow(tone('eye',0xf5c852)),1,2);
   pair(d=>{tip(d*2,3,5,d*6,4,5,2,1,C);tip(d*1,11,-3,d*4,21+variation,-6,3,1,lit)})
  }else{
   pitch=king?1:.5;
   const w=king?16:10,h=king?19:14;
   // The offset apex flows into a skirt of distinct contact lobes.
   for(let y=0;y<h;y++){
    let f=y/h,r=w*Math.sqrt(1-Math.pow(f,1.68)),x=rr(f*f*(king?2:4)),z=-rr(f*f*2);
    o(x,y,z,2*rr(r)+1,1,2*rr(r*.9)+1,f<.14?low:f>.8?lit:a,2.06)
   }
   for(let j=0;j<7;j++){let t=j*6.283/7+.32;o(rr(w*.8*Math.sin(t)),2,rr(w*.81*Math.cos(t)),king?11:7,5,king?9:6,a)}
   if(king){
    o(0,17,0,18,8,17,0xffefd5);o(0,21,0,7,6,7,0xef8724);o(2,24,0,5,2,3,0x679241);gaze(6,9,13,glow(tone('eye',0xf49b44)),2,4);
    box(0,6,14,6,2,1,ink);pair(d=>{dot(d*2,6,15,white);dot(d*4,7,14,ink)})
   }else{
    tip(3,12,-2,7,16+variation,-4,6,2,lit);
    pair(d=>{o(d*4,6,8,2,4,2,E);dot(d*4,7,9,white)});
    box(0,4,9,3,1,1,ink);dot(-2,5,9,ink);dot(2,5,9,ink)
   }
   for(let x=0;x<4;x++){front(x-2,h-4,white);front(x-3,h-5,lit)}front(-3,h-5,white);
  }
 }
 if(P==='orb'&&T){
  if(k==='jelly'){
   let sea=id===51,top=sea?11:8,cap=sea?tone('main',0x20857f):tone('main',0xb04a72);
   o(0,2,0,17,top*2-4,17,cap,2.1);
   for(let q of V.list())if(q[1]<-3)V.del(...q.slice(0,3));
   for(let i=0;i<10;i++){let t=i*.628;o(rr(8*Math.cos(t)),-2,rr(8*Math.sin(t)),6,4,5,S)}
   o(0,-3,0,19,3,19,D);stripe((x,y,z)=>y>=top-2,mixc(cap,white,.31));
   pair(d=>{box(4*d,1,8,2,4,1,ink);box(4*d,1,9,1,3,1,E);
    if(sea){tip(d*6,6,0,d*12,8,-3,3,1,U);tip(d*10,-2,0,d*10,-8,2,2,1,U)}
    else {tip(d*5,5,-1,d*6,10,-3,3,1,L)}
   });fleck(-2,top-3,5)
  }
  if(k==='eye'){
   // Pendant eye set into folding lids, with a slit pupil.
   o(0,0,0,17,16,15,D);o(0,0,4,15,13,12,iv,2);
   o(0,0,9,9,10,4,ink);o(0,0,11,7,8,1,E);box(0,0,12,2,7,1,ink);
   pair(d=>{tip(0,5,9,8*d,3,6,3,4,M);tip(0,-5,9,d*7,-4,5,2,3,M);tip(d*5,4,1,d*10,8,-4,4,1,C)});
   box(-2,2,13,2,2,1,white)
  }
  if(k==='bomb'){
   o(0,0,0,16,15,16,tone('main',0x35334a),2.05);
   stripe((x,y,z)=>y===-3||y===-4,C);o(0,7,0,8,3,8,D);
   o(0,8,0,6,2,6,gold);tip(0,9,0,3,14,-1,2,2,S);tip(3,14,-1,7,14,0,2,2,D);
   o(7,15,0,5,5,5,glow(red));tip(7,14,1,9,19,0,4,1,glow(gold));dot(7,15,3,glow(white));
   gaze(3,1,7,E,2,2);pair(d=>o(d*4,-5,3,6,4,8,D))
  }
  if(k==='flame'){
   const hot=glow(C);
   o(0,1,0,15,15,14,M,2);
   tip(-1,4,0,3,13,-2,12,6,S);tip(3,13,-2,0,19,-4,6,1,S);
   tip(-4,3,0,-8,12,-1,5,1,M);tip(4,1,-1,9,9,-2,6,1,S);
   tip(0,5,4,3,14,2,7,1,hot);tip(-4,2,4,-5,9,4,4,1,hot);
   o(0,-1,5,11,9,7,hot);pair(d=>tip(d*2,0,9,d*5,3,7,2,2,E));box(0,-2,9,2,1,1,ink)
  }
  if(k==='shade'||k==='ghost'){
   let pale=k==='ghost',cape=pale?M:tone('main',0x423354),lining=pale?0x44405b:0x181726;
   o(0,2,-1,16,18,14,cape,2.1);
   tip(0,6,-1,4,12,-4,9,4,cape);tip(4,12,-4,8,11,-6,4,1,cape);
   o(0,2,5,13,12,5,lining);
   pair(d=>{
    tip(d*6,3,3,d*4,-9,5,4,1,cape);
    tip(d*2,6,7,d*7,3,5,3,2,cape);
    tip(d*7,0,0,d*11,-3,4,5,3,cape);tip(d*11,-3,4,d*10,-6,6,3,1,cape);
    tip(d*3,-3,0,d*5,-10,-3,6,1,cape);
    if(pale){o(d*3,2,8,2,4,1,glow(white));tip(d*3,-1,8,d*4,-4,6,1,1,C)}
    else {tip(d*2,1,8,d*5,3,7,2,2,E);tip(d*4,7,0,d*8,13,0,4,1,L)}
   });if(pale)o(0,-2,8,2,2,1,white);else tip(0,-4,-1,1,-13,-5,7,1,D)
  }
  if(k==='skull'){
   o(0,1,0,16,14,14,M,2.2);o(0,-3,3,11,7,10,S);
   pair(d=>{o(d*4,0,6,6,6,5,ink);box(d*4,-1,9,2,2,1,E);tip(d,2,9,7*d,4,6,2,2,M);tip(d*7,-1,3,d*5,-4,6,3,2,M);box(d*2,-5,8,2,3,2,M)});
   box(0,-2,8,2,2,2,ink);tip(0,7,1,-1,5,5,1,1,D)
  }
 }

 if(P==='beast'&&['wolf','deer','boar','rabbit','bear','rat','mole'].includes(k)){
  const frost=k==='deer',wolf=k==='wolf',night=wolf&&id===57,rat=k==='rat',boar=k==='boar',bear=k==='bear',hare=k==='rabbit',mole=k==='mole';
  const fur=tone('main',night?0x343153:boar?0x80412d:rat?0x76514a:bear?0xd3e5ec:frost?0x5277a7:hare?0xebe9ec:mole?0x663431:0x63687c);
  const under=tone('second',night?0x73729e:frost?0xe3f7ff:bear?0xfbfcf4:hare?0xb5d3e0:boar?0xda905a:mole?0xbe6c47:rat?0xf2c6a2:0xe5d7c1);
  const mane=mixc(fur,ink,bear||hare?.32:.48),scl=tone('eye',night||bear||frost?0x8affff:boar||wolf?0xffb654:ink);
  if(T){
   let [w,h,len]=frost?[12,12,24]:wolf?[13,12,25]:boar?[19,17,28]:bear?[25,20,31]:hare?[16,14,18]:rat?[13,10,21]:[16,12,19];
   if(frost)pitch=1;
   o(0,0,-1,w,h,len,fur,2.18);
   o(0,1,rr(len*.28),w+1,h+2,rr(len*.62),fur);
   stripe((x,y,z)=>y<-.26*h&&z>-.36*len,under);
   if(wolf||bear||boar||frost){
    let z=rr(len*.32);
    o(0,rr(h*.28),z,w+2,rr(h*.9),rr(len*.55),boar?mane:fur);
    pair(d=>{
     tip(d*rr(w*.36),1,z,d*rr(w*.55),-rr(h*.25),z-4,5,1,boar?mane:under);
     tip(d*rr(w*.32),rr(h*.4),z,d*rr(w*.44),rr(h*.46),z-6,5,1,fur)
    });
    if(boar)for(let i=0;i<4;i++)tip(0,7,10-i*5,0,14-i,5-i*5,6,1,mane);
    if(frost)pair(d=>{for(let i=0;i<3;i++)o(d*5,3,-7+i*3,2,2,2,under)});
   }
   if(rat)for(let i=-1;i<=1;i++)for(let a=0;a<3;a++)tip(i*3,4,4-a*4,i*5,10-a*2,-a*4,3,1,C);
   if(hare)pair(d=>o(5*d,0,-4,10,13,12,fur));
  }
  if(leg){
   let fr=n.includes('F'),height=rr(p[1]*2),w=bear?8:wolf?6:boar?6:hare&&!fr?6:mole&&fr?6:4;
   scale[1]=1;
   let heel=fr?0:-2;
   tip(0,2,0,0,2-rr(height*.54),heel,w+1,w-1,fur);
   tip(0,2-rr(height*.54),heel,0,1-height,0,w-1,w-1,wolf||frost||boar?mane:fur);
   if(frost){o(0,3-height,0,5,6,5,under);o(0,1-height,1,5,3,7,ink)}
   else {
    let claw=mole&&fr||bear;
    o(0,1-height,1,w+1,3,w+3,boar?ink:claw?mane:under);
    if(claw)for(let i=-1;i<=1;i++)tip(i*2,1-height,3,i*3,-height,fr?8:5,3,1,iv)
   }
  }
  if(frost&&n==='neckP'){
   pitch=1;tip(0,0,0,0,10,0,9,6,fur);tip(0,8,3,0,0,5,5,2,under);
   for(let i=0;i<3;i++)tip(0,6-i*3,-2,0,8-i*3,-7,4,1,C)
  }
  if(F&&frost){
   pitch=.8;
   const horn=0x29466a,snow=0xb9e7f4;
   o(0,3,4,13,11,13,fur,2.2);o(0,0,11,8,6,11,under);o(0,1,16,6,3,3,mane);
   pair(d=>{
    tip(d*4,5,3,d*11,9,1,5,1,fur);tip(d*5,6,5,d*9,8,3,2,1,under);
    tip(d*3,7,3,d*11,14,0,4,2,horn);
    tip(d*11,14,0,d*13,21,-2,3,1,snow);
    tip(d*6,10,2,d*5,18,4,2,1,snow);
    tip(d*10,14,0,d*16,15,2,2,2,horn);tip(16*d,15,2,17*d,19,2,2,1,C);
    tip(d*4,2,9,d*7,-2,6,4,1,under)
   });
   gaze(4,4,10,glow(scl),2,2);tip(0,8,7,0,3,11,3,1,white);o(0,8,9,3,4,2,glow(C))
  }
  if(F&&(wolf||boar||bear)){
   let w=boar?17:bear?21:15,at=bear?6:5;
   o(0,2,5,w,bear?16:14,bear?15:13,fur,2.22);
   pair(d=>{
    if(bear){o(d*8,8,2,7,7,5,mane);o(d*8,8,4,4,4,3,under)}
    else{
     let t=boar?11:15+variation;
     tip(d*5,6,3,d*8,t,-1,7,1,mane);tip(d*5,6,6,d*8,t-2,2,4,1,under)
    }
    tip(d*at,1,7,d*(at+5),-2,3,6,1,under);
    tip(d*(at+1),3,4,d*(at+5),5,0,5,1,fur);
    tip(d*2,5,9,d*7,8,7,3,1,under);
   });
   o(0,-1,11,boar?12:9,7,11,under);
   o(0,-3,13,9,3,7,mane);
   if(boar){
    o(0,0,15,10,6,5,tone('second',0xc1735a));
    pair(d=>{box(d*2,0,18,2,3,1,ink);
     tip(d*5,-3,11,d*9,-1,15,4,3,iv);tip(d*9,-1,15,d*10,5,14,3,1,white)})
   }else{
    box(0,-2,16,6,1,1,ink);o(0,1,16,bear?7:6,4,4,ink);
    pair(d=>tip(4*d,-1,15,4*d,-4,15,2,1,white))
   }
   gaze(at,3,11,glow(scl),2,3);
   tip(0,8,8,0,3,11,3,1,boar?mane:under);
   if(night)pair(d=>tip(d*6,5,7,d*10,9,2,2,1,C))
  }
  if(F&&(hare||rat||mole)){
   o(0,2,4,15,13,13,fur,2.13);
   pair(d=>{
    if(hare){
     let target=d>0?7:-10,h=d>0?23:18+variation;
     tip(4*d,6,2,target,h,-2,6,3,fur);tip(4*d,8,5,target,h-1,0,3,1,tone('trim',0xd28087));
    }else if(rat){o(d*7,7,1,8,9,4,mane,2);o(d*7,7,3,6,6,2,0xda8b84)}
    o(3*d,-1,10,7,5,6,under);
    box(4*d,3,10,2,mole?2:4,2,scl);dot(4*d,4,11,white);
    if(!hare)tip(d*5,1,11,d*10,2,12,1,1,under);
    if(mole)tip(d*2,4,10,d*6,6,8,2,2,under)
   });
   o(0,1,13,mole?8:4,mole?5:3,mole?6:3,mole?C:rat?ink:0xbc797a);
   box(0,-1,13,3,1,2,mane);if(!mole)box(0,-3,13,3,3,2,white);
   if(mole&&g.hat==='flower'){
    pair(d=>tip(0,8,4,d*5,12,2,3,1,0x587446));
    for(let i=0;i<5;i++)o(rr(Math.cos(i*1.257)*3),10+rr(Math.sin(i*1.257)*3),4,4,4,3,C);
    o(0,10,6,3,3,3,gold)
   }
  }
 }
 if(P==='serpent'&&(k==='grub'||k==='centipede')){
  const worm=k==='grub',shell=worm?tone('main',0xe9c586):tone('main',0x923736),end=worm?0x9a4b30:0x382331;
  if(n.startsWith('segP')){
   const idx=Number(n.slice(4))||0,r=(worm?13:10)-Math.max(0,idx-5);
   o(0,0,-2,r,r-2,7,shell);o(0,0,-3,r+1,r-1,3,idx%2?mixc(shell,iv,.25):shell);
   if(!worm)pair(d=>{tip(3*d,-1,-2,7*d,-2,-4,2,1,end);tip(2*d,3,-2,3*d,5,-4,2,1,C)});
   else pair(d=>o(d*4,-4,-2,4,4,4,end))
  }
  if(F){
   o(0,0,4,16,worm?14:10,12,shell,2.08);o(0,-1,8,14,10,7,end);
   pair(d=>{
    tip(d*4,4,3,d*7,9,1,2,1,end);if(worm)o(d*7,9,1,3,3,3,C);else tip(d*7,9,1,d*9,9,7,1,1,iv);
    tip(d*5,-2,10,d*6,-4,14,4,3,worm?iv:ink);
    tip(d*6,-4,14,d*3,-3,17,3,1,worm?white:C);
   });
   o(0,-2,11,8,5,3,ink);box(0,-3,13,4,1,1,red);
   if(worm)pair(d=>{o(d*4,2,11,3,4,2,E);dot(d*4,3,12,white);tip(d*2,5,9,d*5,6,7,2,1,end)});
   else gaze(4,2,10,E,2,2)
  }
 }

 if(P==='spider'&&(k==='jumper'||k==='widow')){
  let wid=k==='widow',cut=wid?0x282335:0x372447,a=wid?0xa12236:0x735796;
  if(n==='thorax'){
   o(0,0,2,wid?11:15,wid?8:12,12,tone('main',cut));
   o(0,0,6,wid?10:14,7,7,ink);
   pair(d=>{
    box(d*2,1,10,1,1,1,E);dot(4*d,2,9,E);if(!wid)dot(6*d,1,8,E);
    tip(d*3,-2,8,d*3,-4,11,3,2,cut);tip(d*3,-4,11,d*2,-7,11,2,1,iv);
    tip(1*d,3,8,d*5,4,6,2,2,a)
   })
  }
  if(A){
   o(0,3,-7,15,wid?18:13,17,tone('second',cut),2.1);
   stripe((x,y,z)=>y>4&&abs(x)<=Math.max(1,abs(z+7)-1)&&abs(z+7)<6,wid?C:a);
   if(!wid)stripe((x,y,z)=>y>2&&z<-10&&z>-13,S);
  }
 }
 if(P==='insect'&&['beetle','bee','ant','mantis'].includes(k)){
  const beet=k==='beetle',bee=k==='bee',ant=k==='ant',mant=k==='mantis';
  const body=tone('main',beet?0x574471:ant?0x9e3b30:bee?0xe59329:0x4d9668);
  if(n==='thorax'){
   if(mant){tip(0,-1,0,0,9,2,5,4,body);o(0,8,1,7,5,6,S)}
   else o(0,1,0,beet?14:bee?11:8,beet?10:9,beet?10:8,bee?ink:body)
  }
  if(A){
   if(beet){
    o(0,1,-7,18,14,19,ink);pair(d=>{
     o(4*d,3,-7,9,13,19,body);o(5*d,8,-5,4,3,8,L);
     stripe((x,y,z)=>d*x>=7&&y>=2&&z<-6&&z>-10,C)
    });stripe((x,y,z)=>!x&&y>=2,ink)
   }else if(bee){
    o(0,1,-7,12,12,17,body,2.04);stripe((x,y,z)=>z<-11||z<-4&&z>-8,ink);tip(0,0,-14,0,-2,-20,4,1,ink)
   }else if(ant){
    o(0,2,-6,10,10,12,S,2.07);stripe((x,y,z)=>z===-4,D);o(0,5,-7,6,5,7,body)
   }else{tip(0,0,0,0,0,-12,6,3,S);pair(d=>tip(d,1,-1,3*d,1,-14,4,1,body))}
  }
  if(F){
   if(beet||ant){
    o(0,1,4,beet?14:12,10,11,body);
    if(beet)o(0,4,4,16,6,12,body);
    pair(d=>{
     tip(d*4,4,3,d*7,9,6,2,1,S);
     tip(d*7,9,6,d*10,9,8,1,1,C);
     tip(d*4,-2,7,d*6,-2,12,4,3,S);
     tip(d*6,-2,12,d*2,-1,15,3,1,ant?C:U);
     if(ant){o(4*d,2,8,3,4,3,ink);dot(d*4,3,10,white)}
    });
    if(beet)gaze(4,1,9,E,1,2)
   }
   if(bee){
    o(0,1,3,13,11,9,body);pair(d=>{
     o(d*4,1,6,4,6,4,ink);box(d*4,2,8,2,1,1,white);
     tip(d*2,5,2,d*5,9,5,1,1,ink);o(d*5,9,5,2,2,2,ink)
    });box(0,-1,8,3,1,1,ink)
   }
   if(mant){
    o(0,2,3,14,7,8,body);tip(0,3,4,0,-2,6,7,3,body);
    pair(d=>{o(d*6,3,5,5,6,4,0xc2da67);box(d*5,3,7,2,3,1,ink);
      tip(2*d,4,3,6*d,13,0,1,1,S);tip(d,3,7,d*6,6,6,2,1,body)});
    box(0,-1,8,3,1,1,ink)
   }
  }
  if(bee&&wing){
   o(9,2,0,18,8,2,tone('trim',0xd6eceb),2.0);stripe((x,y,z)=>y<=0,0x98bac5);
   tip(0,0,0,15,4,0,2,1,white)
  }
  if(mant&&n==='claw'){
   tip(0,0,0,7*left,-4,8,4,3,M);tip(7*left,-4,8,8*left,-11,13,4,2,U);tip(8*left,-11,13,6*left,-14,7,2,1,iv);
   for(let i=0;i<3;i++)tip(8*left,-5-i*3,9+i,7*left,-7-i*3,7+i,2,1,C)
  }
 }
 if(P==='flyer'&&(k==='bat'||k==='moth')){
  let moth=k==='moth';
  if(T){o(0,0,-1,8,10,10,M);o(0,2,2,10,7,7,S)}
  if(F){
   o(0,2,0,11,9,10,M);
   pair(d=>{
    if(moth){
     tip(d*2,5,0,6*d,11,1,2,1,S);o(5*d,10,1,3,5,2,C);
     o(3*d,2,4,3,5,3,E);dot(3*d,3,6,white)
    }else{
     tip(4*d,4,0,d*8,14,0,6,1,M);tip(d*4,5,3,7*d,12,2,3,1,C);
     box(2*d,-2,5,1,3,2,iv)
    }
   });
   if(!moth){gaze(3,2,5,E,2,2);o(0,0,6,4,3,2,S)}
  }
  if(wing&&moth){
   // Separate rounded upper and trailing lower lobes, with an ice-blue window.
   for(let x=0;x<=19;x++){
    let a=x/19,h=rr(11*Math.sin(a*2.3)),l=rr(-6+5*a*a);
    for(let y=l;y<=h;y++)dot(x,y,0,y<=l+1||x>=18?0x32466c:y>h-3?C:0x7b9ec4)
   }
   o(7,-7,0,13,10,2,0x5575a6);tip(9,-7,0,14,-17,0,5,1,C);
   o(11,3,1,9,9,1,E);o(11,3,2,5,5,1,C);dot(11,3,3,white);
   tip(1,0,1,5,5,1,2,1,S);stripe((x,y,z)=>x>=3&&x<=10&&y===-6,S)
  }
  if(wing&&!moth){
   let inner=n==='wingIn',w=inner?8:13;
   for(let x=0;x<=w;x++){
    let top=inner?rr(x*.65):rr(5-x*.66),bottom=rr(-7+Math.sin(Math.PI*x/w)*5);
    for(let y=bottom;y<=top;y++)dot(x,y,0,y===top?M:mixc(C,M,.62))
   }
   tip(0,inner?0:5,0,w,inner?5:-4,0,2,2,M);
   if(!inner){tip(0,5,0,0,-7,0,2,1,M);tip(0,5,0,1,8,0,2,1,iv)}
  }
 }
 if(P==='lizard'&&['turtle','skink','frog','newt'].includes(k)){
  let snap=id===39,turtle=k==='turtle',frog=k==='frog',newt=k==='newt';
  if(T&&frog){
   o(0,2,0,20,11,17,M);o(0,1,5,18,8,13,S);
   o(0,5,3,20,7,14,M);
   pair(d=>{o(6*d,9,4,8,8,8,M);o(d*6,9,7,6,6,3,iv);box(6*d,9,9,4,2,1,ink);
    tip(d*2,4,11,9*d,5,7,2,1,ink);box(8*d,3,9,3,1,1,C)});
   box(0,4,11,5,1,1,ink);o(0,1,10,11,4,4,U)
  }
  if(T&&!frog){
   o(0,0,0,turtle?17:newt?11:13,turtle?8:7,newt?22:26,M);
   stripe((x,y,z)=>y<=-2,S);
   if(newt)for(let i=0;i<5;i++)tip(0,2,7-i*4,0,8-i,4-i*4,3,1,C);
   if(k==='skink')stripe((x,y,z)=>y>=0&&abs(x)>2&&abs(x)<=4,C)
  }
  if(n==='shellP'){
   let shade=snap?tone('hair',0x397252):tone('hair',0x805334);
   o(0,2,0,26,5,30,D);o(0,3,0,26,3,30,snap?S:U);o(0,5,0,23,snap?18:13,27,shade,2.12);
   for(let [x,z] of [[0,0],[7,0],[-7,0],[4,8],[-4,8],[4,-8],[-4,-8]]){
    let y=x||z?snap?10:8:snap?14:11;
    o(x,y-1,z,9,5,10,mixc(shade,iv,x?.12:.24),2.6);
    if(snap)tip(x,y,z,x,y+5,z-2,4,1,0xadd18a)
   }
   for(let q of V.list())if(q[1]<0)V.del(...q.slice(0,3))
  }
  if(F){
   o(0,0,4,turtle?13:12,9,11,M);
   o(0,-1,8,11,6,turtle?9:11,S);
   o(0,1,8,13,5,turtle?9:12,M);
   box(0,-1,turtle?12:13,9,1,1,ink);
   if(newt||k==='skink'){
    pair(d=>{
     o(d*5,3,6,4,5,4,M);o(d*5,3,8,3,3,3,E);dot(d*5,4,10,white);
     if(newt)for(let i=0;i<3;i++)tip(d*5,2-i,1,d*(9+i),6-i*3,-3,3,1,C);
     else tip(d*6,2,4,d*6,2,-2,2,2,C)
    });
    if(!newt)tip(0,-1,13,0,-2,17,1,1,red)
   }else if(snap){
    gaze(4,4,8,E,2,2);pair(d=>tip(d*4,0,12,d*4,-3,13,2,1,white));tip(0,3,12,0,-1,15,3,1,M)
   }else pair(d=>{o(d*5,3,7,3,4,3,E);dot(d*5,4,9,white);dot(2*d,2,12,D)})
  }
 }
 if(k==='pike'&&T){
  o(0,0,0,11,12,27,M,2.1);stripe((x,y,z)=>y<-2,S);
  for(let i=0;i<4;i++)stripe((x,y,z)=>y>0&&abs(z-rr(y*.5)+i*5-4)<1.2,D);
  tip(0,1,9,0,0,23,8,2,M);tip(0,-3,8,0,-2,20,5,1,S);
  pair(d=>{o(d*4,2,10,4,4,5,ink);box(d*4,2,13,2,2,1,E);tip(d*4,4,10,d*6,5,5,2,1,C)});
  tip(0,4,4,0,14,7,2,1,D);tip(0,14,7,0,13,14,1,1,D);o(0,12,14,3,3,3,E)
 }

 if(P==='crab'&&['hermit','crab','scorpion'].includes(k)){
  let lamp=k==='hermit',sting=k==='scorpion',car=tone('main',lamp?0xb14429:sting?0x9c3923:0xc54133),rim=lamp?0xffb348:sting?C:iv;
  if(T){
   o(0,0,0,lamp?24:sting?14:23,lamp?12:8,lamp?19:sting?18:14,car);
   stripe((x,y)=>y<-1,D);
   if(sting){gaze(3,2,8,glow(gold),1,2);pair(d=>tip(3*d,-1,8,d*2,-3,11,3,1,iv))}
   else {
    pair(d=>{
     tip(4*d,2,5,5*d,8,7,3,2,D);
     o(d*5,8,7,5,6,5,ink);box(d*5,8,10,3,3,1,lamp?E:iv);dot(d*5,9,11,white);
     tip(d*2,3,9,d*9,5,5,3,2,car);
     if(!lamp){o(d*8,3,-1,6,4,6,C);o(d*8,5,-1,3,1,3,D)}
    });
    box(0,0,lamp?9:7,6,1,1,ink);
    if(lamp)pair(d=>tip(d*2,1,9,d*7,-2,11,2,1,rim))
   }
  }
  if(n==='shellP'){
   // The lamp has a spiral side wall. Its apertures follow the curve of the shell.
   pitch=.89;
   const shell=tone('second',0x30384c),lip=tone('trim',0xd37938);
   o(0,9,-4,22,22,23,shell,2.02);
   stripe((x,y,z)=>y===4||y===15,lip);
   for(let y=6;y<=13;y++)for(let x=-7;x<=7;x++){
    if(abs(x)%5<=1)continue;
    let z=V.front(x,y,E);if(z!=null)dot(x,y,z,glow(y>10?0xffce62:0xf49837))
   }
   pair(d=>{for(let a=0;a<11;a+=.075){
    let r=1+.73*a;
    o(d*rr(Math.sqrt(120-r*r)),9+rr(Math.cos(a)*r),-4+rr(Math.sin(a)*r),3,2,2,a>8?lip:iv)
   }});
   o(0,18,-4,19,4,19,shell);o(0,20,-4,16,3,16,lip);o(0,21,-4,12,2,12,shell);
   o(0,24,-4,8,7,8,E);pair(d=>{box(4*d,24,-4,1,6,2,shell);box(0,24,-4+4*d,2,6,1,shell)});
   o(0,28,-4,14,2,14,shell);o(0,29,-4,9,2,9,shell);o(0,31,-4,4,4,4,lip)
  }
  if(n==='pincer'||n==='finger'){
   const d=j.name.endsWith('L')?1:-1;
   if(lamp)pitch=.67;
   if(n==='pincer'){
    o(0,0,3,9,8,10,car);tip(-d*2,-1,5,-d*4,-1,12,5,2,car);tip(-d*4,-1,12,-d*2,0,14,2,1,rim);
    stripe((x,y,z)=>y>=3,L)
   }else{tip(2*d,0,0,4*d,0,6,4,2,car);tip(4*d,0,6,d*2,0,8,2,1,rim)}
  }
  if(sting&&n.startsWith('tailP')){
   o(0,0,-2,5,5,6,car);stripe((x,y,z)=>z===-4,D);
   if(n==='tailP4'){o(0,0,-3,7,7,6,D);tip(0,0,-5,0,3,-9,4,1,C)}
  }
 }
 if(P==='bird'&&['heron','gull','owl','chicken','crow'].includes(k)){
  let owl=k==='owl',her=k==='heron',gull=k==='gull',cock=k==='chicken',crow=k==='crow';
  let feather=tone('main',owl?0x614137:her?0x40556a:gull?0xf6eade:cock?0x923128:0x2a2840);
  let bib=owl?0xf0be70:her?0xf6eccd:cock?0xcf642d:gull?white:0x454767;
  if(T){
   if(her)pitch=.9;
   o(0,0,-1,her?13:owl?16:12,her?13:owl?16:13,her?22:16,feather,2.08);
   o(0,0,4,owl?13:10,her?11:12,10,bib,2.05);
   if(owl)for(let i=0;i<3;i++)pair(d=>tip(d,2-i*3,9,d*4,3-i*3,8,2,1,S))
  }
  if(n==='neckP'&&her){
   pitch=.8;tip(0,0,0,0,7,-2,5,4,bib);tip(0,7,-2,0,15,0,4,5,bib);
   tip(0,3,-2,0,12,-3,2,1,feather);pair(d=>tip(d,5,1,d*3,-2,3,3,1,iv))
  }
  if(wing){
   let len=her?23:owl?15:cock?13:17;
   if(her)pitch=.86;
   let wingCol=gull?0x8d9fb1:cock?0x1f544f:feather;
   o(5,-1,0,13,her?10:8,4,wingCol);
   for(let i=0;i<4;i++)tip(4,2-i*2,0,len-i*2,1-i*3,0,4,1,i===0?mixc(wingCol,white,.25):i===3?D:wingCol);
  }
  if(F&&owl){
   o(0,6,0,19,16,16,feather);
   pair(d=>{
    tip(d*6,9,0,d*11,16,0,6,1,feather);
    o(d*4,6,6,11,12,6,bib);o(d*4,6,9,8,8,3,ink,2);
    o(d*4,6,11,5,5,1,E,2);box(d*4,6,12,2,3,1,ink);dot(d*4,7,13,white);
    tip(0,7,12,d*10,11,6,3,1,feather);tip(d*2,9,11,d*9,12,6,2,1,iv)
   });tip(0,5,10,0,2,13,4,1,gold)
  }
  if(F&&!owl){
   if(her)pitch=.68;
   o(0,4,0,13,12,13,her?bib:feather);
   if(her){
    o(0,8,0,14,6,15,feather);tip(0,9,0,0,12,-15,5,1,feather);
    o(0,11,-2,7,3,8,red);pair(d=>tip(d*3,5,4,d*6,7,-5,3,1,ink))
   }
   if(gull&&g.hat==='bandana'){
    o(0,9,-1,16,6,16,C);box(0,7,6,13,2,2,C);
    o(6,8,-3,5,5,5,D);tip(6,8,-3,12,9,-8,3,1,C);tip(6,8,-3,11,3,-7,3,1,C)
   }
   if(cock){
    for(let i=0;i<3;i++)o(0,10+i%2*2,4-i*4,4,7,6,C);
    tip(0,2,6,0,-4,5,4,2,C)
   }
   if(crow)pair(d=>tip(2*d,7,0,5*d,10,-7,4,1,feather));
   let beak=crow?0x63535d:gold;
   tip(0,2,5,0,1,her?24:gull?14:12,her?4:6,her?1:3,beak);
   if(gull||crow)box(0,0,gull?14:12,3,2,2,beak);
   stripe((x,y,z)=>y<=1&&z>=7,mixc(beak,ink,.42));
   if(gull)pair(d=>{o(4*d,4,6,3,4,2,ink);dot(4*d,5,7,white)});
   else gaze(4,5,6,her||crow?E:glow(gold),1,2)
  }
  if(n==='tailP'&&(cock||crow)){
    pair(d=>{tip(0,0,0,d*5,6,-14,4,1,0x254e53);tip(0,0,0,d*2,8,-16,5,1,ink)})
  }
 }
 if(P==='plant'){
  if(k==='mushroom'&&T){
   o(0,6,0,13,15,12,S);stripe((x,y)=>y<=0,U);
   o(0,13,0,27,6,25,D);o(0,15,0,27,6,25,M);
   tip(0,15,0,3,23,-2,16,9,M);
   for(let [x,y,z,w] of [[-6,19,3,5],[4,22,4,4],[9,18,4,4],[1,16,11,4],[5,23,-4,4]])o(x,y,z,w,3,w,C);
   pair(d=>{box(d*3,6,6,2,4,2,ink);dot(d*3,7,7,white);box(d*5,4,5,2,1,1,red)});
   box(0,4,6,2,1,1,ink)
  }
  if(k==='cactus'&&T){
   o(0,11,0,15,24,15,M,2.45);
   stripe((x,y,z)=>abs(x)===4||abs(z)===4,mixc(M,S,.45));
   o(0,12,6,12,8,5,S);gaze(3,13,9,glow(iv),1,2);box(0,9,8,3,1,1,ink);
   for(let i=0;i<6;i++)o(rr(4*Math.cos(i*1.047)),24,rr(4*Math.sin(i*1.047)),5,6,5,C);
   o(0,26,0,6,5,6,gold);pair(d=>{tip(d*6,5,2,d*9,7,2,2,1,iv);tip(d*5,18,2,d*8,21,2,2,1,iv)})
  }
  if(k==='cactus'&&n==='arm'){
   tip(0,0,0,8*left,0,0,5,5,M);tip(8*left,0,0,14*left,10+left*2,0,5,4,M);dot(14*left,11+left*2,2,iv)
  }
  if(k==='snapper'){
   if(F){
    o(0,3,0,17,12,17,M);
    for(let q of V.list())if(q[1]<0)V.del(...q.slice(0,3));
    o(0,1,0,18,4,19,S);stripe((x,y,z)=>y<1,0x652137);
    pair(d=>{tip(5*d,4,-2,9*d,9,-6,4,1,C);tip(2*d,7,1,d*5,11,-4,4,1,C)});
    gaze(5,5,8,E,1,2);
    for(let i=-2;i<=2;i++)tip(i*3,1,9-abs(i),i*3,-3+abs(i)%2,9-abs(i),2,1,iv)
   }
   if(n==='jawP'){
    o(0,-2,6,17,5,17,S);o(0,0,6,14,2,14,D);
    for(let i of [-5,-2,2,5])tip(i,-1,14-rr(abs(i)*.5),i,2,14-rr(abs(i)*.5),2,1,iv)
   }
   if(n==='leaves')for(let i=0;i<7;i++)tip(0,1,0,rr(Math.cos(i*.897)*13),3,rr(Math.sin(i*.897)*10),6,1,C)
  }
 }

 if(P==='golem'&&['wood','stone','bulwark','crystal','scarecrow'].includes(k)){
  const hay=k==='scarecrow',field=k==='wood',rock=k==='stone',cr=k==='crystal',guard=k==='bulwark';
  const baseCol=tone('main',field?0xac6837:rock?0x81746a:cr?0x463b6d:guard?0x455067:0xa64b30);
  const seam=mixc(ink,baseCol,.24),edge=mixc(baseCol,iv,.32),metal=cr?C:field?0xeeb750:guard?C:rock?0x8eae72:0xdb9a45;
  const stone=(x,y,z,w,h,d,c)=>o(x,y,z,w,h,d,c,4.1);
  const jewel=(x,y,z,w,h,c)=>{
   for(let i=0;i<h;i++){let r=Math.max(1,rr(w*(1-Math.max(0,(i/h-.52)*2))));
    stone(x+rr(Math.sign(x)*i*.22),y+i,z,r,1,r,c);
    if(r>2)dot(x+rr(Math.sign(x)*i*.22),y+i,z+Math.floor(r/2),mixc(c,white,.35))
   }
  };
  if(!hay)pitch=field?1:cr?.8:.69;
  if(T){
   if(hay){
    tip(0,0,0,0,11,0,10,15,baseCol);o(0,11,0,19,5,9,S);
    for(let i=-2;i<=2;i++)tip(i*2,3,0,i*4,-4+abs(i),0,3,1,i%2?metal:C);
    o(0,4,0,14,3,14,D);tip(4,11,1,9,5,-3,4,1,S)
   }else{
    stone(0,4,0,15,10,12,seam);stone(0,field?12:10,0,field?24:21,field?12:10,15,baseCol);
    stone(0,field?13:12,0,field?27:23,4,16,edge);
    if(guard){stone(0,8,7,20,7,4,baseCol);stone(0,5,7,17,3,4,edge)}
    if(field){
     for(let x=-2;x<=2;x++)stone(4*x,9,7,3,13-abs(x),3,x%2?baseCol:edge);
     pair(d=>tip(10*d,15,8,0,6,9,3,2,seam));
     stone(0,3,1,18,3,14,seam)
    }
    o(0,7,9,8,8,3,seam);o(0,7,11,5,5,2,metal,1.4);o(0,7,12,3,3,1,E,1.3)
   }
  }
  if(F){
   if(hay||field){
    o(0,6,0,14,14,13,field?0x582f22:0xd8a357);
    pair(d=>{
     for(let i=0;i<3;i++)tip((6+i)*d,10,2-i,(7+i)*d,1+i,3-i,2,1,i%2?edge:metal);
     if(field)tip(d*3,2,6,d*6,-2,5,3,1,metal)
    });
    if(g.hat==='straw'){
     for(let h=0;h<=7;h++){
      let w=(hay?23:27)-h*3;
      o(0,12+h,hay?-2:0,w,1,w,h===0?seam:h===4?red:h===5?0x963725:h===1?C:0xc88b42,2.12)
     }
     o(0,20,hay?-2:0,5,3,5,metal)
    }
    if(field){gaze(3,6,7,E,2,3);tip(0,7,7,0,3,9,3,1,baseCol)}
    else pair(d=>{tip(d*2,5,7,d*5,8,6,2,1,ink);tip(d*2,8,7,d*5,5,6,1,1,ink);box(d*3,6,8,2,2,1,glow(gold))});
    box(0,2,7,7,1,1,ink);pair(d=>box(d*2,2,8,1,3,1,ink))
   }else{
    stone(0,4,0,13,10,11,seam);
    stone(0,8,-1,15,4,14,baseCol);
    stone(0,7,3,16,2,9,edge);
    stone(0,1,2,11,4,10,baseCol);box(0,3,7,12,3,1,ink);
    if(guard){box(0,4,8,11,1,1,E);box(0,3,8,2,4,1,edge);stone(0,10,-1,3,3,12,metal)}
    else {pair(d=>tip(d*2,3,8,d*5,4,8,2,2,E));if(cr)jewel(0,8,2,4,6,C);else{o(-4,10,-1,8,3,9,metal);tip(-5,10,-2,-8,14,0,2,1,C)}}
   }
  }
  if(n.startsWith('arm')){
   if(hay){
    tip(0,1,0,0,-19,0,4,3,S);
    o(0,-4,0,7,10,8,baseCol);o(0,-8,0,8,3,8,seam);
    for(let i=-1;i<=1;i++)tip(0,-15,0,i*2,-22+abs(i),1,2,1,metal)
   }else{
    let y=field?21:guard?12:15;
    tip(0,0,0,0,-y+4,0,9,7,seam);
    stone(0,0,0,field?14:13,10,14,baseCol);
    stone(0,3,0,field?15:14,4,15,edge);
    stone(0,-y+5,1,field?12:10,10,12,baseCol);
    stone(0,-y+8,1,field?13:11,3,13,seam);
    for(let i=-1;i<=1;i++)stone(i*3,-y+1,4,3,6,6,i?baseCol:edge);
    if(field)for(let i=-2;i<=2;i++)tip(2*i,4,4,i*3,9-abs(i),1,3,1,metal);
    if(cr){jewel(2*left,3,0,6,14,metal);jewel(5*left,3,2,4,8,0x9663cd);jewel(-left,3,4,3,7,0xa68dff)}
    if(guard){stone(0,0,7,12,6,2,seam);box(0,0,9,8,1,1,metal)}
    if(rock&&left<0)o(0,5,2,13,4,13,metal)
   }
  }
  if(leg&&!hay){
   let h=rr(p[1]/pitch);scale[1]=1;
   stone(0,-rr(h/2),0,8,h,10,seam);stone(0,-h+2,2,9,6,13,baseCol);stone(0,-h+4,3,9,2,12,edge)
  }
  if(n==='mossP'&&field){o(0,1,-1,24,6,18,0x963725);tip(-7,2,0,-17,4,-10,6,2,0x963725)}
  if(n==='crysP'&&cr){for(let i=-2;i<=2;i++)jewel(i*4,0,0,4,10-abs(i)*2,mixc(M,C,.66))}
 }
 if(k==='treant'){
  pitch=1;const bark=tone('main',0x703b2c),branch=0x442532,pale=0xbb6c39;
  if(n==='trunk'){
   tip(0,1,0,0,21,0,14,19,bark);o(0,12,5,18,14,12,branch);
   pair(d=>{
    tip(d*4,7,3,d*10,0,5,6,2,bark);
    tip(d*2,13,11,d*9,17,6,3,3,pale);
    tip(d*2,10,12,d*7,12,11,2,2,ink);box(d*4,10,13,4,2,1,E);
    tip(d*8,11,8,2*d,4,11,4,2,bark);
    tip(4*d,6,10,3*d,1,11,3,1,pale)
   });tip(0,14,11,0,8,14,3,2,pale);
   tip(0,6,11,0,-1,12,5,1,bark)
  }
  if(n==='canopy'){
   let moss=tone('hair',0x276253),leaf=mixc(moss,0xb7cf55,.37);
   // Offset cloud-shaped boughs, exposed through the space between the leaf masses.
   tip(0,-3,0,-9,6,0,8,5,bark);tip(0,-3,0,9,10,-2,9,4,bark);
   o(-11,5,-1,20,9,23,moss);o(-9,7,0,17,8,18,leaf);
   o(9,9,-1,24,10,22,moss);o(12,12,-1,16,7,16,leaf);
   o(1,15,-6,22,9,18,leaf);o(0,18,-6,14,5,13,mixc(leaf,iv,.23));
   tip(3,18,-4,7,24,-3,3,1,branch);tip(6,23,-3,11,23,-1,2,1,bark);
   o(12,24,-1,7,4,5,C)
  }
  if(n==='branch'){
   tip(0,1,0,2*left,-9,1,8,5,bark);tip(2*left,-9,1,0,-17,5,5,8,bark);
   o(0,-14,4,8,4,9,branch);
   for(let i=-1;i<=1;i++)tip(i*2,-17,5,i*3,-22+abs(i),7,3,1,pale);
   tip(0,-8,0,5*left,-5,-3,3,1,pale);o(0,0,0,12,7,12,0x326953)
  }
  if(n==='root'){
   tip(0,0,0,0,-8,0,7,8,bark);for(let i=-1;i<=1;i++)tip(i,-7,1,3*i,-9,7-abs(i)*2,4,2,branch)
  }
 }
 if(k==='dragon'){
  pitch=1;
  const hide=tone('main',0x87303a),mane=tone('trim',0xcb4a2c),scaleCol=tone('second',0xe2a650),dark=0x3a2333;
  if(T){
   o(0,0,0,17,15,31,hide);o(0,1,8,19,17,17,hide);
   stripe((x,y,z)=>y<-4,scaleCol);
   for(let i=0;i<5;i++)tip(0,6,10-i*5,0,12-i,6-i*5,5,1,mane)
  }
  if(n.startsWith('neckP')){
   tip(0,0,0,0,0,8,12,10,hide);stripe((x,y,z)=>y<-2,scaleCol);
   tip(0,4,4,0,10,-2,5,1,mane);
   pair(d=>tip(d*4,1,4,d*7,4,-1,4,1,dark))
  }
  if(F){
   pitch=.85;
   o(0,2,5,18,14,15,hide);
   o(0,-1,13,13,8,15,hide);o(0,-2,19,13,6,7,dark);
   box(0,-4,16,13,2,11,scaleCol);
   pair(d=>{
    tip(d*5,6,1,d*10,13,-7,5,3,iv);tip(d*10,13,-7,d*11,15,-14,3,1,iv);
    tip(d*8,11,-5,d*8,16,-4,2,1,iv);
    for(let i=0;i<3;i++)tip(d*6,4-i*3,3,d*(12+i),10-i*4,-5,6,1,i===1?scaleCol:mane);
    tip(d*6,1,8,d*11,-5,6,5,1,mane);
    tip(d*2,5,11,d*11,9,6,4,1,scaleCol);
    box(d*3,1,20,2,2,2,ink);
    tip(d*5,-4,18,d*5,-8,18,2,1,white);tip(d*6,-4,14,d*6,-6,14,2,1,iv);
    tip(d*5,-1,20,d*11,0,22,2,1,iv);
    tip(d*11,0,22,d*16,4,18,1,1,iv);tip(d*16,4,18,d*17,3,13,1,1,iv)
   });
   gaze(6,3,12,glow(0xffc341),2,4);tip(0,8,6,0,3,14,4,1,mane)
  }
  if(n==='jawP'&&!custom('mouth')){
   o(0,-1,6,12,4,14,scaleCol);o(0,1,6,10,2,12,0x89294a);pair(d=>tip(5*d,0,10,d*5,3,11,2,1,white));
   tip(0,-2,11,0,-5,8,5,1,mane)
  }
  if(wing){
   // Cambered membrane spans the wing fingers. Keep the lower edge scalloped.
   for(let x=0;x<=30;x++){
    let high=rr(x<=12?x*1.45:17-(x-12)*.66),low=rr(-5+abs(Math.sin(x*Math.PI/10))*5+x*.12);
    for(let y=low;y<=high;y++)dot(x,y,-rr(x/8),y===high||y===low?dark:mixc(hide,0xe6955c,.62))
   }
   tip(0,0,0,12,17,-1,4,3,dark);tip(12,17,-1,30,5,-3,3,1,dark);
   tip(12,17,-1,14,21,0,3,1,iv);
   for(let i=1;i<=3;i++)tip(12,17,-1,i*10,-5+i,-i,2,1,dark)
  }
  if(leg){
   scale[1]=1;let h=p[1];
   tip(0,1,0,0,-rr(h*.46),-1,8,5,hide);tip(0,-rr(h*.46),-1,0,-h+2,1,6,5,dark);
   o(0,-h+2,2,8,5,9,hide);for(let i=-1;i<=1;i++)tip(i*2,-h+1,4,i*3,-h,8,3,1,iv)
  }
 }

 // Fine legs track the exact terminal bones of the old 8/6-legged skeleton.
 if(leg&&['crab','insect','spider'].includes(P)&&/[UD]$/.test(n)){
  let top=n.endsWith('U'),q=src.list().sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]))[0],d=Math.sign(j.position.x)||1;
  let x=rr(q[0]*2),y=rr(q[1]*2),thick=k==='widow'||k==='ant'||k==='bee'?2:3;
  scale.fill(1);
  if(top){
   tip(0,0,0,x,y,0,thick,thick,M);
   o(x,y,0,thick+2,thick+2,thick+2,k==='widow'?D:mixc(M,S,.4))
  }else{
   let h=rr(y*.55);
   tip(0,0,0,x,h,0,thick,thick,D);
   tip(x,h,0,x,y,0,thick,1,P==='crab'?M:ink);
   if(k==='widow'||k==='jumper')stripe((a,b)=>b===-3||b===-4,k==='widow'?D:mixc(M,S,.4))
  }
 }
 if(k==='pike'&&n==='fin'){
  tip(0,0,0,10,0,2,4,1,C);tip(0,0,0,9,0,-3,4,1,C);tip(0,0,0,7,0,-6,3,1,D);
  stripe((x,y,z)=>x<=3,M)
 }
 if(k==='pike'&&n==='tailP')pair(d=>tip(0,0,0,0,9*d,-10,6,2,C));
 if(k==='frog'&&n==='bleg'){o(0,0,0,8,8,11,M);tip(0,-1,-2,3*left,-3,6,4,2,S)}
 if(k==='frog'&&n==='fleg'){tip(0,2,0,2*left,-1,6,4,2,M);for(let i=-1;i<=1;i++)tip(2*left,-1,6,2*left+i*2,-1,9,2,1,S)}
 if(k==='wolf'&&n.startsWith('tailP')){
  let dark=id===57;o(0,1,-2,6,7,8,dark?0x343153:M);
  if(n==='tailP1')tip(0,1,-2,0,4,-9,7,1,dark?C:S)
 }
 if(k==='crystal'&&F){
  V.m.clear();o(0,4,0,13,12,12,D);o(0,4,4,11,9,9,ink);
  for(let i=-1;i<=1;i++)tip(i*4,7,0,i*7,15-abs(i)*4,-1,5,1,C);
  o(0,5,8,7,8,3,mixc(C,iv,.38),1.4);o(0,5,10,3,6,1,E,1.5);dot(0,6,11,white);
  pair(d=>tip(2*d,0,7,7*d,6,3,4,2,M))
 }
 if(k==='stone'&&F){o(-4,10,-1,9,5,11,mixc(C,iv,.29));tip(-5,11,2,-9,16,1,3,1,C);o(-10,16,1,6,3,4,0x90ae61)}
 if(k==='stone'&&n==='armL'){o(1,-9,0,17,14,16,M,3.6);stripe((x,y,z)=>y===-7,D);pair(d=>o(d*4,-13,6,7,7,7,S,3))}
 if(k==='bulwark'&&n==='armL'){o(1,-5,6,17,19,6,M,4);o(1,-5,9,14,16,3,D,4);box(1,-5,11,3,14,1,C)}
 if(k==='wood'&&n.startsWith('arm')){for(let i=-1;i<=1;i++)tip(i*3,-18,5,i*4,-23,6,3,1,mixc(C,iv,.6))}

 if(!V.m.size)return false;
 src.m=V.m;p.splice(0,3,...origin);p.fit9=scale.map(v=>pitch*v);
 (b.redrawn13??=new Set()).add(n);return true
}
function gesture13(b,n,t){
 if(!L4.get('motion')||!['idle','walk','attack'].includes(n))return;
 const k=b.kind,J=b.j,u=t/DUR.attack,i=n==='idle'?Math.sin(t*2.6):0;
 const pulse=(l,r)=>n==='attack'&&u>l&&u<r?Math.sin(Math.PI*(u-l)/(r-l)):0;
 const wind=pulse(0,.37),snap=pulse(.37,.65);
 const lean=(o,x,y=0,z=0)=>{if(o){o.rotation.x+=x;o.rotation.y+=y;o.rotation.z+=z}};
 if(b.plan==='bird'){
   lean(J.neck,.045*i-.19*wind+.22*snap,k==='owl'?.32*i:.09*i,.09*i);
   lean(J.neckBase,-.18*wind+.12*snap)
 }
 if(b.plan==='spider'||b.plan==='insect'){
   lean(J.abdomen,.065*i+.3*wind-.14*snap);
   lean(J.neck,-.11*wind+.13*snap,.12*i);
   for(let a of b.legs.slice(0,2))lean(a.j,0,-a.side*.11*wind,a.side*(.21*wind-.09*snap))
 }
 if(['rat','mole','rabbit','grub','centipede','skink','newt','turtle'].includes(k)){
   lean(J.neck,.065*i-.22*wind+.17*snap,.12*i,k==='rabbit'?.16*i:0)
 }
 if(k==='wolf')lean(J.neck,-.11*wind,.13*i,.11*i);
 if(k==='dragon'){lean(J.neck1,.08*i-.14*wind+.18*snap,.065*i);lean(J.jaw,.13*wind)}
 if(b.plan==='crab')for(let q of b.claws){lean(q.pin,-.11*i-.29*wind+.13*snap);lean(q.hand,0,q.side*.15*wind)}
 if(b.plan==='golem'||k==='treant'){
  lean(J.spine,.019*i-.09*wind+.12*snap,.09*wind);
  lean(J.shL,-.13*wind,.03*i,.13*wind);lean(J.shR,-.16*wind,-.03*i,-.13*wind);
  if(k==='treant')lean(J.neck,0,.075*i,.055*i)
 }
 if(['mushroom','frog','cactus','bomb','cone','flame','shade','skull'].includes(k)){
  const f=.034*i-.09*wind+.045*snap;
  b.core.scale.y*=1+f;b.core.scale.x*=1-f*.44;
  lean(b.core,0,0,(k==='mushroom'?.09:.035)*i);lean(J.jaw,.06*i+.18*wind)
 }
}

function monsterPart12(b,j,v,p,n){
 if(!L4.creatures12||b.plan==='human'||!v.m.size)return;
 const {c,g}=b.form,k=b.kind,t=b.s.traits;
 const free=(...keys)=>keys.every(h=>t[h]==='auto'&&!b.s.fsize[h]);
 const eyes=free('eyes')&&g.face==='none',plain=eyes&&free('mouth','horns','ears')&&g.hat==='none';
 const {x0:L,x1:R,y0:B,y1:H,z0:D,z1:F}=v.bounds(),W=R-L+1,A=Math.round(p[0]*2),m=Math.floor((A-1)/2),mid=Math.floor((R+L)/2),z=Math.floor((F+D)/2);
 const main=c.main,sec=c.second,trim=c.trim,ink=0x211c2b,bone=0xffe9c4,deep=mixc(main,ink,.58),light=mixc(main,bone,.29),warm=mixc(sec,bone,.44),eye=eyeC(c),ice=mixc(trim,0xf4ffff,.51);
 const pair=fn=>{for(let d of [-1,1])fn(d,r=>d<0?m-r:A-1-m+r)};
 const remove=fn=>{for(let q of v.list())if(fn(...q))v.del(...q.slice(0,3))};
 const plate=(x,y,z,w,h,a,col)=>slab9(v,x,y,z,w,h,a,col,w>=4&&a>=3?1:0);
 const stroke=(a,h,r,col)=>{const steps=Math.max(...a.map((x,i)=>Math.abs(x-h[i])),1);for(let i=0;i<=steps;i++){let q=a.map((x,l)=>Math.round(x+(h[l]-x)*i/steps));v.box(...q,r,r,r,col)}};
 const head=n==='head',body=n==='torso';
 // User-authored features take priority over the corresponding sculpt.
 const stock=PRESETS[b.shift.id]?.s,edited=key=>stock&&stock.kind===k?t[key]!==stock.traits[key]||b.s.fsize[key]:!free(key);
 const facePart=head||n==='thorax'&&b.plan==='spider'||n==='trunk'||body&&['orb','slime','plant','crab','fish'].includes(b.plan)||body&&k==='frog';
 if(facePart&&(['eyes','mouth','horns','ears','pattern','spikes'].some(edited)||g.face!=='none'||b.s.fsize.hat||g.hat!=='none'&&!(g.hat==='crown'&&k==='king'||g.hat==='straw'&&['wood','scarecrow'].includes(k)||g.hat==='bandana'&&k==='gull'||g.hat==='flower'&&k==='mole')))return;
 if((body||n==='shellP'||n==='abdomenP'||n==='canopy')&&['spikes','pattern'].some(edited))return;
 if(k==='deer'){
  if(head&&plain&&A>=5){
   const y=Math.max(5,Math.round(A*.91)),a=Math.floor(A/2),u=Math.max(2,a-1),brow=mixc(main,0x273258,.54);
   remove((x,h)=>h>y);plate(0,y-1,0,A,2,A,main);
   pair((d,x)=>{
    // Open antler forks with a rear tine and separate vertical tips.
    let r=a+3;
    stroke([x(1),y,2],[x(r),y+5,0],2,brow);
    stroke([x(r),y+5,0],[x(r+2),y+9,-1],2,sec);
    stroke([x(r+2),y+9,-1],[x(r+2),y+12,-2],1,glow(ice));
    stroke([x(3),y+2,2],[x(3),y+8,2],1,sec);
    stroke([x(3),y+7,2],[x(2),y+9,2],1,glow(ice));
    stroke([x(r),y+5,0],[x(r+4),y+6,1],1,sec);v.box(x(r+4),y+6,1,1,3,1,ice);
    stroke([x(a-1),y-2,3],[x(a+2),y,2],2,brow);v.box(x(a+2),y+1,3,1,1,2,ice);
    v.box(Math.min(x(u),x(u-1)),3,A-1,2,2,1,deep).set(x(u),3,A,eye);
    stroke([x(u-1),4,A],[x(u+1),5,A-1],1,sec);
    stroke([x(u),2,A-1],[x(u+1),0,A-2],1,sec);
   });
   v.box(m,4,A,2,y-3,1,sec).box(m,6,A+1,2,1,1,glow(trim));
   v.box(m,2,F,2,1,1,ink);
  }
  if(n==='neckP'&&free('pattern'))for(let i=0;i<3;i++)plate(i-1,1+i*3,F-1,Math.max(3,A+2-2*i),3,4-i,i===0?light:sec);
 }
 if(k==='dragon'&&head&&plain&&A>=7){
  let a=Math.floor(A/2),h=Math.max(6,Math.round(A*.68)),r=Math.max(A-3,5),sn=Math.max(r+4,F);
  v.m.clear();plate(0,0,0,A,h,r+1,main);plate(1,h,1,A-2,1,r-2,light);
  plate(1,0,r-2,A-2,3,sn-r+3,main);plate(2,3,r-1,A-4,1,sn-r+1,light);
  plate(1,0,sn-2,A-2,3,4,deep);v.box(2,0,sn+1,A-4,1,1,warm);
  pair((d,x)=>{
   const i=a-1;
   // Back-swept horns, split mane, low brow and two whisker arcs.
   stroke([x(i-1),h-2,2],[x(i+1),h+3,-3],2,warm);
   stroke([x(i+1),h+3,-3],[x(i+2),h+6,-9],1,bone);
   stroke([x(i),h-4,2],[x(i+3),h,-3],2,trim);
   stroke([x(i),1,4],[x(i+3),4,-2],2,deep);
   v.box(Math.min(x(i),x(i-2)),3,r,3,3,1,ink);
   v.box(Math.min(x(i),x(i-1)),4,r+1,2,1,1,eye).set(x(i),5,r+1,eye);
   stroke([x(i-2),5,r+1],[x(i+1),7,r-1],2,trim);
   v.box(x(i-2),3,sn,1,1,2,ink);
   v.box(x(i-1),-2,sn-2,1,2,1,bone).set(x(i-1),-1,r+2,bone);
   stroke([x(i-1),2,sn-1],[x(i+4),3,sn-2],1,sec);
   stroke([x(i+4),3,sn-2],[x(i+7),5,sn-5],1,warm);
   stroke([x(i+7),5,sn-5],[x(i+8),4,sn-8],1,warm);
  });
  v.box(m,4,r-1,2,3,2,trim);
 }
 if(k==='dragon'&&n.startsWith('neckP')&&free('spikes')){
  stroke([m,H-1,3],[m,H+3,-1],2,trim);v.box(m,H+4,-2,2,1,2,warm);
 }
 if(k==='dragon'&&n.startsWith('wingP')&&free('wings')){
   for(let q of v.list())if(q[1]<H-2&&q[3]!==0x432637)q[3]=mixc(main,0xf4af80,.36);
   for(let i=0;i<3;i++){let at=Math.round(R*(.45+i*.24));let col=v.list().filter(q=>q[0]===at);if(col.length)stroke([Math.floor(R*.38),H-1,F],[at,Math.min(...col.map(q=>q[1])),F],1,deep)}
 }
 if(k==='heron'&&head&&plain){
  const r=A-1;
  v.m.clear();plate(0,0,0,A,5,A,bone);plate(0,4,-1,A,2,A+1,0x37465a);
  stroke([m,5,0],[m,7,-7],2,0x37465a);stroke([m,6,-1],[m,8,-9],1,0xa13c34);
  v.box(m,1,r,2,2,6,0xd8983d).box(m,2,r+6,2,1,4,0xf8b94a).box(m,2,r+10,1,1,3,ink);
  pair((d,x)=>{v.box(x(m),3,1,1,1,r,ink).set(x(m),3,A,eye);stroke([x(1),4,A],[x(m),5,r],1,ink)});
 }
 if(k==='heron'&&n==='neckP'){
  v.box(-1,0,-1,3,H+1,3,bone).box(0,0,-1,1,H,1,0x354458);
  for(let i=-1;i<=1;i++)v.box(i,-1,2,1,i===0?6:4,1,warm);
 }
 if(k==='heron'&&n.startsWith('wingP')&&free('wings')){
  for(const q of v.list())q[3]=q[0]>R*.53?0x36445a:q[1]>H-3?bone:0x729595;
  for(let i=0;i<3;i++)stroke([R-7+i,B+3+i*2,0],[R+2+i,B+i*3,0],2,i===2?0x729595:0x36445a);
 }
 if(k==='treant'){
  if(n==='trunk'&&eyes&&A>=8){
   const h=Math.round(H*.55),w=Math.floor(A*.34),bark=mixc(main,0xc38048,.55);
   for(let q of v.list())if((q[3]&0xffffff)===c.eye)q[3]=main;
   plate(m-w,h-4,F-2,2*w+2,8,5,deep);
   pair((d,x)=>{
    const d1=Math.round(w*.65);
    stroke([x(1),h+2,F+2],[x(w),h+4,F+1],2,bark);
    v.box(Math.min(x(1),x(d1)),h,F+3,d1,2,1,ink);
    v.box(Math.min(x(2),x(d1)),h+1,F+4,Math.max(1,d1-1),1,1,glow(c.eye)).set(x(d1),h,F+4,glow(c.eye));
    stroke([x(w),h+1,F+1],[x(1),h-5,F+3],2,bark);
    stroke([x(w),h-4,F],[x(w+3),1,F+2],2,main);
    v.box(x(2),h-6,F+3,1,3,1,bark)
   });v.box(m,h-3,F+3,2,5,2,light).box(m,h-7,F+4,2,4,1,bark);
  }
  if(n==='canopy'&&free('pattern','spikes')&&g.hat==='none'){
   // Three joined, offset boughs keep the brow out of the shade.
   v.m.clear();const q=Math.round(W*.58),h=Math.max(6,H),green=mixc(c.hair,0x1e563e,.73);
   for(const [l,y,f,w,a,u,col] of [[L+1,0,3,q,h*.69,q,green],[R-q+1,2,6,q,h*.59,q+1,shade(green,1.18)],[mid-q*.54,h*.27,z-q*.63,q*1.17,h*.8,q*1.05,mixc(green,0xabc357,.3)]]){
    v.ell(...[l,y,f,w,a,u].map(Math.round),col);
   }
   for(let q of v.list())if(!v.has(q[0],q[1]-1,q[2]))q[3]=shade(green,.68);
   stroke([mid+2,H-4,z],[mid+6,H+4,z-3],2,main);stroke([mid+5,H+2,z-2],[mid+11,H+3,z],1,light);
   v.ell(mid+9,H+2,z-2,5,3,4,0xd67b32)
  }
  if(n==='branch'){plate(-1,0,-1,5,H,5,main);for(let i=0;i<3;i++)stroke([i,3,2],[i*2-1,-3+(i%2),4],1,light)}
 }

 if(k==='hermit'&&n==='shellP'&&free('pattern','spikes')&&g.hat==='none'){
  let r=Math.max(4,Math.round(W*.45)),cy=Math.round(r*.85),cz=Math.round(z*.48);
  const dark=mixc(main,0x17293d,.82),band=mixc(trim,bone,.32),shell=mixc(main,0x904026,.44);
  v.m.clear();
  for(let x=-r;x<=r;x++)for(let y=0;y<=cy+r;y++)for(let u=-r;u<=r;u++){
   let a=(y-cy)/r,b=u/r,t=Math.sqrt(a*a+b*b+(x*x)/(r*r*.69));
   if(t<=1.04)v.set(x,y,cz+u,y<3?dark:y>cy+r*.68?band:shell)
  }
  for(let d of [-1,1])for(let t=0;t<10.4;t+=.04){
   let s=.06+.085*t,dy=Math.round(r*s*Math.cos(t)),dz=Math.round(r*s*Math.sin(t));
   const sx=Math.round(r*.83*Math.sqrt(1.05-s*s))*d;
   v.box(sx-(d<0?1:0),cy+dy,cz+dz,2,2,2,t>8?dark:band);
  }
  // Hooded light built into the shell, above the crab's eyes.
  plate(-4,-1,cz,9,5,9,dark);let h=cy+r-1;
  plate(-4,h,cz-4,9,2,9,dark);plate(-3,h+2,cz-3,7,5,7,glow(c.eye));
  for(let x of [-3,3])for(let u of [-3,3])v.box(x,h+2,cz+u,1,5,1,dark);
  plate(-5,h+7,cz-5,11,1,11,dark);plate(-3,h+8,cz-3,7,1,7,deep);v.box(-1,h+9,cz-1,3,2,3,band);
 }
 if((k==='hermit'||k==='crab')&&body&&eyes){
  if(k==='hermit'&&plain&&free('spikes'))remove((x,y)=>y>=5);
  pair((d,x)=>{let a=x(Math.max(1,m-1));v.box(a,H-3,F,1,4,1,main);v.box(a,H-1,F+1,1,2,1,ink).set(a,H,F+2,eye)});
  v.box(m-1,H-4,F+1,3,1,1,deep);
 }
 if((k==='scorpion'||k==='hermit'||k==='crab')&&n==='pincer'){
  const w=k==='hermit'?2:1;
  plate(L-1,0,0,W+1,H+w,F-1,main);v.box(L,H,1,2,w,Math.max(1,F-3),light);
  v.box(L,0,F-1,1,2,3,w===2?warm:bone).set(L+1,0,F+1,bone)
 }
 if(k==='wood'){
  if(n==='mossP'&&free('pattern')){for(let q of v.list())q[3]=q[1]>1?0xe8bb5d:0x8c4429}
  if(head&&eyes&&g.hat==='straw'){
   remove((x,y)=>y>=A);
   for(let i=0;i<5;i++)plate(-5+i*2,A+i,-5+i*2,A+10-4*i,1,A+10-4*i,[deep,main,light,0x9c3623,light][i]);
   v.box(m-1,A+5,m-1,4,1,4,main);
   plate(0,2,A-2,A,6,4,deep);
   pair((d,x)=>{
    stroke([x(1),6,A+2],[x(m),8,A],1,light);
    v.box(Math.min(x(1),x(m-1)),4,A+2,m-1,2,1,ink);
    stroke([x(1),4,A+3],[x(m-1),5,A+3],1,eye);
    for(let i=0;i<3;i++)v.box(x(m+i),2+i,A-2-i,1,A-3-i,1,i%2?light:main)
   });v.box(m,2,A+2,2,4,2,main)
  }
  if(/^arm[LR]$/.test(n)){
    plate(L-2,H-6,D-1,W+4,5,W+3,deep);plate(L-1,H-1,D-1,W+2,2,W+3,main);
    for(let i=0;i<4;i++)v.box(L-1+i*3,H-9+i%2,F+1,2,7,1,i%2?light:main);
    plate(L-1,6,D-1,W+2,2,W+2,deep);
  }
 }
 if(b.plan==='slime'&&body&&eyes&&free('pattern','spikes','mouth','horns')&&
    (g.hat==='none'||k==='king'&&g.hat==='crown')&&['drop','king','cone'].includes(k)){
  let king=k==='king',spit=k==='cone',w=Math.max(6,A),cx=w/2,h=Math.max(5,Math.round(b.form.k.h*b.form.bs.H)),radius=w*(king?.61:.56);
  v.m.clear();
  for(let y=0;y<h;y++){
   let a=(y+.5)/h,wt=spit?1-.63*a:Math.sqrt(1-Math.pow(Math.max(0,(a-.13)/.87),2.3)),rr=radius*wt;
   for(let x=-Math.ceil(.2*w);x<1.2*w;x++)for(let u=-Math.ceil(.2*w);u<1.2*w;u++){
    let dx=x+.5-cx,du=u+.5-cx;
    const fluting=a<.4?.08*Math.cos(6*Math.atan2(du,dx))*(1-a/.4):0;
    if(Math.hypot(dx,du)<rr*(1+fluting))v.set(x,y,u,a<.15?shade(main,.76):a>.88?mixc(main,sec,.68):main);
   }
  }
  const y=Math.round(h*.46),dx=Math.max(1,Math.floor(w*.21)),ew=Math.max(1,Math.round(w/13)),eh=king?4:2;
  pair((d,x)=>{
   for(let i=0;i<ew;i++)for(let a=0;a<eh;a++)v.front(x(dx+i),y+a,eye);
   if(king){
    let ax=Math.min(x(dx-1),x(dx+2)),f=Math.round(cx+radius*.86);
    v.box(ax,y-1,f-3,4,5,5,main).box(ax,y,f+2,4,3,1,ink);
    v.box(ax+1,y+1,f+3,2,1,1,eye);
    stroke([x(dx-2),y+2,f+3],[x(dx+3),y+4,f+2],1,ink);
    v.box(Math.min(x(0),x(2)),y-2,Math.floor(cx+radius),3,1,1,deep)
   }
  });
  for(let i=0;i<(king?5:2);i++)v.front(m+i,Math.floor(.78*h)+Math.round(i/4),mixc(sec,0xffffff,.61));
  if(king&&g.hat==='crown'){v.ell(Math.floor(w/2)-2,h-1,Math.floor(w/2)-2,5,4,5,0xf98729)}else if(false){
   const r=Math.max(3,Math.round(w*.26)),u=Math.floor(w/2),a=h-1;
   for(let x=-r;x<=r;x++)for(let d=-r;d<=r;d++){
    if(Math.max(Math.abs(x),Math.abs(d))!==r)continue;
    let tall=Math.abs(x)===r&&Math.abs(d)===r||x===0||d===0;
    v.box(u+x,a-1,u+d,1,tall?6:3,1,trim).set(u+x,a,u+d,warm);
    if(tall)v.set(u+x,a+5,u+d,bone);
   }
   v.box(u-1,a+1,u+r+1,3,2,1,0xaf3532).set(u,a+3,u+r+1,0xf97a54);
  }
  if(spit){
   plate(m-2,h-2,m,5,5,4,main);plate(m-2,h-2,m+3,5,5,2,sec);pair((d,x)=>{v.set(x(2),y,m+4,ink).set(x(2),y-1,m+4,ink)});
   v.box(m-1,h-1,m+5,3,3,1,ink);
  }
 }
 if(['stone','bulwark','crystal'].includes(k)){
  let cr=k==='crystal';
  if(head&&plain){
   let y=Math.max(2,Math.floor(H*.44));plate(L-1,y+2,D-1,W+2,2,F-D+3,light);
   v.box(L,y-1,F,W,3,1,ink);pair((d,x)=>{stroke([x(1),y,F+1],[x(m),y+1,F+1],1,eye)});
   v.box(m,y-2,F+1,1,3,1,deep);
  }
  if(/^arm[LR]$/.test(n)){
   let d=n==='armL'?1:-1,x=d>0?R-1:L;
   plate(L-1,H-4,D-1,W+2,2,F-D+3,deep);
   if(cr&&free('spikes'))for(let i=0;i<3;i++){
    let h=i===1?10:5;
    stroke([x-1,H-3,D+1+i*3],[x+d*2-1,H+h-4,D+i*3],3,mixc(main,trim,.56));
    stroke([x+d*2,H+h-2,D+i*3],[x+d*3,H+h,D+i*3],1,ice)
   }else plate(L-1,H-2,D-1,W+2,2,F-D+3,main)
  }
 }
 // The smaller forms have one dominant silhouette feature each.
 if(head&&eyes&&['grub','centipede'].includes(k)){
   let grub=k==='grub',y=grub?3:1;
   if(free('mouth')){
    let u=grub?2:1;
    plate(m-u,y-2,F,A%2?2*u+1:2*u+2,3,2,deep);
    v.box(m-1,y-2,F+2,4,2,1,ink);
    pair((d,x)=>{v.box(x(1),y-2,F+3,1,grub?1:2,grub?1:2,bone);v.set(x(1),y-3,F+2,main)});
   }
   if(!grub)pair((d,x)=>{stroke([x(1),2,F-2],[x(3),4,F+2],1,deep);v.set(x(3),5,F+2,trim)});
 }
 if(head&&k==='beetle'&&eyes&&free('mouth','ears')&&g.hat==='none'&&(t.horns==='none'||plain)){
   remove((x,y,z)=>z>=A&&y<3);
   pair((d,x)=>{
    v.box(x(m),1,A,1,1,1,eye);
    stroke([x(m),0,A-1],[x(m+1),0,A+2],1,deep);v.set(x(m),0,A+3,light)
   });
   plate(-1,2,1,A+2,1,4,main)
 }
 if(head&&['boar','rat','bear','wolf','rabbit','mole'].includes(k)&&eyes&&free('mouth')&&A>=4){
   let tusk=k==='boar',wolf=k==='wolf',white=k==='bear',rabbit=k==='rabbit',mole=k==='mole';
   const mask=white?mixc(trim,ink,.45):deep,fur=white?bone:mixc(sec,bone,.28);
   let y=white?3:2;
   pair((d,x)=>{
    let a=x(m-1);
    let r=A-1;
    v.box(a,y,r,1,2,1,mask).set(a,y,r+1,eye);
    if(!rabbit&&!mole)stroke([a,y+1,r+1],[x(m),y+2,r],1,white?trim:deep);
    if(wolf||white){
     stroke([x(m),1,r-2],[x(m+1),0,r-1],2,fur);
     v.set(x(1),0,F+1,bone);
    }
    if(tusk){
     v.box(x(m),0,F,1,3,1,bone).box(x(m+1),2,F,1,2,1,bone);
     v.set(x(m+1),4,F-1,bone);
     v.box(x(0),1,F-1,1,1,1,ink)
    }
    if(rabbit&&free('ears')&&g.hat==='none'){
     let q=x(m-1);
     stroke([q,6,3],[x(m+1),12,0],2,main);stroke([q,7,5],[x(m+1),12,2],1,trim);
    }
   });
   if(white||wolf)v.box(m,1,F+1,2,white?2:1,1,ink);
   if(mole){v.box(m-1,1,F,3,1,1,trim);v.box(m,1,F+1,2,1,1,deep)}
   if(k==='rat'||rabbit){v.box(m,-1,F+1,2,2,1,bone).box(m,1,F+1,2,1,1,ink)}
 }
 if(['mole','bear','wolf'].includes(k)&&/^legF/.test(n)){
  plate(L-1,0,D,W+2,2,F-D+2,main);v.set(L,0,F+2,bone).set(R,0,F+2,bone)
 }
 if(k==='wolf'&&body&&free('spikes','pattern')){
   let shadeWolf=b.shift.id===57;
   for(let i=0;i<3;i++)plate(L+i,H-i,F-3-i,W-2*i,2,3,shadeWolf?mixc(main,trim,.46):light)
 }
 if(k==='bomb'&&body&&eyes&&g.hat==='none'){
  pair((d,x)=>{v.box(x(2),2,F,1,2,1,deep).set(x(2),3,F+1,eye)});
  v.box(mid,H-1,z,3,1,1,glow(trim)).box(mid+1,H-2,z,1,3,1,eye).set(mid+1,H-1,z+1,glow(bone))
 }
 if(k==='jelly'&&body&&plain&&free('pattern','spikes')){
  let tide=b.shift.id===51,ht=tide?H+3:H+1;
  v.m.clear();v.ell(L,0,D,W,ht+1,F-D+1,main);
  v.ell(L-1,-1,D-1,W+2,4,F-D+3,sec);
  remove((x,y)=>y<0);
  for(let q of v.list())if(q[1]===0)q[3]=deep;
  pair((d,x)=>{for(let i=0;i<2;i++)v.front(x(2),3+i,eye);
   if(tide)stroke([x(m),1,z],[x(m+1),-2,z+1],1,ice)
  });
  v.front(m,ht-1,warm);v.front(m+1,ht-1,warm);
  if(!tide)v.box(m,ht,z,2,1,1,sec)
 }
 if(k==='jumper'&&n==='thorax'&&eyes){
  for(let q of v.list())if(q[1]>=1&&q[2]>=4&&free("spikes","pattern"))q[3]=q[1]>=4?light:main;
  v.box(0,2,6,6,2,1,ink);
  for(let i of [0,2,3,5])v.set(i,i===0||i===5?3:2,7,eye);
  if(free('mouth')){remove((x,y,z)=>y<=0&&z>=6);for(let x of [1,4])v.box(x,-1,6,1,3,2,deep).set(x,-2,7,bone)}
 }
 if(k==='widow'&&n==='abdomenP'&&free('pattern','spikes')){
  for(let q of v.list())if(q[1]>=H-2)q[3]=deep;
  for(let i=-2;i<=2;i++){
   
   for(let x=mid-Math.abs(i);x<=mid+Math.abs(i);x++)for(let y=H;y>=B;y--)if(v.has(x,y,z+i)){v.set(x,y+1,z+i,trim);break}
  }
 }
 if(k==='frog'&&body&&plain){
   v.box(1,2,F,Math.max(2,A-2),1,2,ink).box(2,1,F,A-4,1,2,sec);
   pair((d,x)=>{v.box(x(m),5,F,1,1,1,eye);v.box(x(m),2,F,1,1,1,trim)});
   v.ell(m-1,0,F,4,2,3,warm)
 }
 if(k==='flame'&&body&&plain&&free('spikes')){
  stroke([mid-1,5,z],[mid+2,H+2,z-2],2,sec);
  stroke([mid+1,H-1,z+1],[mid+2,H+2,z],1,glow(trim));
  stroke([mid-2,3,z],[mid-4,7,z-1],1,glow(trim));v.box(mid,1,F,1,1,1,glow(trim))
 }
 if(k==='turtle'&&n==='shellP'&&free('spikes','pattern')){
   plate(L,1,D,W,1,F-D+1,deep);plate(L+1,2,D+1,W-2,2,F-D-1,main);
   plate(mid-2,4,z-3,6,2,7,mixc(main,trim,.48));
 }
 if(['turtle','newt','skink'].includes(k)&&head&&plain){
  let snap=b.shift.id===39;
  pair((d,x)=>{
    v.set(x(m),3,F,eye);v.set(x(m),4,F,deep);
    if(snap)v.box(x(m),0,F+1,1,2,1,bone)
  });
  v.box(0,1,F,A,1,1,ink).box(1,0,F,A-2,1,1,warm);
  if(snap)plate(0,2,F-1,A,1,4,main);
  if(k==='skink')stroke([m,2,F],[m,1,F+2],1,main)
 }
 if(k==='newt'&&/^tailP/.test(n)&&free('tail'))v.box(0,H+1,D,1,1,F-D+1,trim);
 if(k==='pike'&&body&&eyes&&free('mouth')){
  v.box(mid,1,F,2,1,4,main).box(mid,0,F,2,1,2,sec);
  v.box(mid-1,H-1,z+2,2,2,2,glow(c.eye));stroke([mid,H,z],[mid,H,z+2],1,deep)
 }
 if(k==='shade'&&body&&plain){
   for(let d of [-1,1]){stroke([mid+d*2,6,z],[mid+d*4,H+1,z-2],1,deep);stroke([mid+d*3,3,z],[mid+d*5,1,z+3],1,deep)}
   v.box(mid-1,3,F,3,1,1,ink)
 }
 if(k==='skull'&&body&&plain){
   v.set(mid,2,F,ink);for(let d of [-1,1])stroke([mid+d,4,F],[mid+d*3,5,F-1],1,sec);
   v.box(mid,0,F,1,2,1,main)
 }
 if(k==='cactus'&&body&&plain){
  v.box(mid-1,5,F,4,3,1,deep);
  for(let x of [mid-1,mid+2])v.box(x,6,F+1,1,2,1,glow(warm));
  plate(mid-2,H-1,z-2,5,2,5,trim);v.box(mid,H+1,z,2,1,2,0xffc360)
 }
 if(k==='moth'&&n==='wingIn'&&free('wings','pattern')){
  let x=mid+1;
  v.box(x-1,-1,F,3,3,1,eye).set(x,0,F+1,glow(trim));
  stroke([mid,B+1,F],[mid-1,B-4,F],1,trim);
  for(let q of v.list())if(q[1]>=H-1)q[3]=ice
 }

 if(head&&['gull','chicken','crow','owl'].includes(k)&&eyes&&free('mouth')){
  if(k==='owl'){
   pair((d,x)=>{
    v.box(Math.min(x(1),x(2)),3,7,2,2,1,ink).set(x(2),3,8,eye);
    stroke([x(1),4,8],[x(4),6,6],1,warm)
   });
   v.box(m,2,F,1,2,2,trim).set(m,1,F+1,deep)
  }else{
   let crow=k==='crow',gull=k==='gull',beak=crow?0x4e5263:0xe3a138;
   v.box(1,1,A,A-2,1,crow?4:3,beak).box(m,0,A,1,1,crow?4:2,shade(beak,.69));
   pair((d,x)=>{v.set(x(1),2,A,eye);v.set(x(1),3,A,gull?deep:main)});
   if(gull&&g.hat==='bandana')stroke([A-1,4,0],[A+3,3,-4],1,trim);
   if(crow&&free('ears'))stroke([m,4,1],[m,5,-3],2,deep);
   if(k==='chicken'&&g.hat==='none'){for(let i=0;i<3;i++)v.box(m,5,i*2,1,3+i%2,2,trim);v.box(m,-2,A,1,2,2,trim)}
  }
 }
 if(head&&k==='scarecrow'&&g.hat==='straw'&&eyes){
  for(let d of [-1,1]){v.box(m+d*2,2,7,1,2,1,ink);for(let i=0;i<2;i++)v.box(m+d*(4+i),2+i,4+i,1,4-i,1,i?warm:trim)}
  if(free('mouth'))v.box(m-1,1,7,3,1,1,deep).set(m,0,7,ink);
 }
 if(k==='ghost'&&body&&plain){
  for(let d of [-1,1]){
    stroke([mid+(d>0?4:-3),4,z],[mid+(d>0?6:-5),3,z+3],2,main);
    stroke([mid+(d>0?6:-5),3,z+3],[mid+(d>0?6:-5),1,z+4],1,sec)
  }
  v.box(m,4,F,2,2,1,ink)
 }
 if(k==='eye'&&body&&eyes){
  plate(m-2,1,F-2,6,5,2,sec);
  v.box(m-1,2,F,4,3,1,eye).box(m,2,F+1,2,3,1,ink).set(m,4,F+2,bone);
  v.box(m-2,5,F,6,1,1,deep)
 }
 if(k==='bee'&&n.startsWith('wingP')&&free('wings')){
  v.ell(1,-2,0,R,5,1,sec);for(let q of v.list())q[3]=q[1]<-1?0x8aa4b6:mixc(trim,0xcdeafa,.69)
 }
 if(k==='ant'&&head&&plain){
  pair((d,x)=>{
    v.box(x(m),1,A,1,2,1,eye);
    stroke([x(m),0,F-2],[x(m+1),0,F+1],1,deep);v.set(x(m),0,F+2,warm);
    stroke([x(m),3,1],[x(m+2),6,2],1,sec)
  })
 }
 if(k==='mantis'&&n==='claw'){
  stroke([0,H,0],[0,2,F+2],1,sec);v.box(0,1,F+2,1,2,1,warm);
  for(let i=0;i<2;i++)v.box(0,4-i*2,1+2*i,1,1,2,light)
 }
 if(k==='bat'&&n==='wingOut'&&free('wings')){
  for(let q of v.list())if(q[1]<=1)q[3]=mixc(main,trim,.4);
  stroke([0,H,F],[R,H-1,F],1,deep);stroke([R,H-1,F],[R+2,B+1,F],1,deep)
 }
 if(k==='mushroom'&&body&&plain&&free('pattern','spikes')){
  remove((x,y)=>y>H-3);
  v.ell(mid-3,H-4,z-3,8,4,8,main);
  for(let [x,y] of [[mid,7],[mid+1,7],[mid,8],[mid-3,6],[mid+4,5]])v.front(x,y,trim);
  v.box(mid-1,1,z+2,1,2,1,eye).box(mid+2,1,z+2,1,2,1,eye)
 }
 if(k==='snapper'&&head&&plain){
   v.box(1,1,F,5,1,1,deep);for(let d of [-1,1]){
    v.box(mid+d*2,2,F-1,1,1,2,eye);v.box(mid+d*3,-2,F,1,3,1,bone)
   }
 }
 if(k==='deer'&&n.startsWith('leg')){
  plate(L-1,H-7,D,W+2,7,F-D+1,main);
  v.box(L,0,0,W,2,F+1,deep).box(L,2,0,W,1,F+1,sec);
  v.box(L,7,0,W,2,F+1,light)
 }
 if(k==='heron'&&n==='leg'){
  plate(-1,H-4,-1,3,5,3,sec);
  v.set(0,8,-1,deep).set(0,9,-1,deep);
  v.box(0,0,0,1,1,5,0xbc7939).set(-1,0,3,0xbc7939).set(1,0,3,0xbc7939)
 }
 if(k==='heron'&&body&&free('pattern','spikes')){
  v.m.clear();v.ell(L-1,0,D,W+2,H+1,F-D+1,0x40617a);
  v.ell(L,1,F-6,W,9,9,0xe6dec2);v.ell(1,7,0,W-2,4,12,0x263951);
  for(let i=0;i<3;i++)stroke([mid,8-i,3],[mid,8-i,-6+i],2,i===0?0x729595:0x263951)
 }
 if(k==='dragon'&&n.startsWith('leg')){
   plate(L-1,H-6,D-1,W+2,7,F-D+2,main);plate(L,0,D,W,3,F-D+2,deep);
   for(let x=L;x<=R;x+=2)v.box(x,0,F+1,1,1,2,bone)
 }
 if(k==='hermit'&&n==='shellP'&&free('pattern','spikes')&&g.hat==='none'){
   for(let q of v.list())if(q[1]>=6&&q[1]<12&&q[2]>1&&Math.abs(q[0])<7)q[3]=q[1]===6||q[1]===11?0x343046:mixc(trim,bone,.59)
 }
 if(k==='drop'&&body&&plain&&free('spikes','pattern')){
  for(let d of [-1,1])v.ell(mid+(d<0?-5:2),0,z+1,4,3,5,main)
 }

}
function motion12(b,n,t){
 if(!L4.creatures12||!L4.get('motion')||b.plan==='human')return;
 const u=t/DUR.attack,swing=(a,b)=>u<=a||u>=b?0:Math.sin(Math.PI*(u-a)/(b-a));
 const coil=n==='attack'?swing(.02,.4):0,hit=n==='attack'?swing(.4,.72):0;
 const bob=n==='idle'?Math.sin(t*3.2):0,k=b.kind,J=b.j;
 if(k==='dragon'){
  if(J.jaw)J.jaw.rotation.x+=.075+.07*bob+.26*coil;
  if(J.neck0)J.neck0.rotation.x+=.055*bob-.34*coil+.16*hit
 }
 if(['deer','heron','treant','wood','wolf','boar','bear','mantis','crystal','owl'].includes(k)&&J.neck){
  J.neck.rotation.x+=.04*bob-.18*coil+.15*hit;
  J.neck.rotation.z+=.045*bob+.08*coil
 }
 if(k==='hermit'&&J.shell)J.shell.rotation.z+=.034*bob+.08*coil;
 if(['jelly','eye','ghost','king','drop','cone'].includes(k)&&b.core){
  let d=.028*bob-.105*coil+.07*hit;
  b.core.scale.y*=1+d;b.core.scale.x*=1-.55*d;b.core.scale.z*=1-.55*d
 }
}

function start11(b){
 if(b.cast9||b.index8>=0||!L4.get('detail'))return;
 const {c,g}=b.form,kind=b.kind,plan=b.plan;
 const human=plan==='human',person=human&&!['goblin','orc','zombie','skeleton','lizard'].includes(kind);
 const artisan=['apron','vest'].includes(g.outfit),formal=['robe','dress','coat'].includes(g.outfit);
 const cloth=b.shift.cloth==='Signature'?c.main:b.fabric8;
 b.art11={c,g,person,artisan,formal,cloth,edge:mixc(cloth,c.second,.52),
  facing:mixc(c.main,0xffeace,.19),trim:mixc(c.trim,0xe6bf83,.28),ink:0x221f30};
}
function finish11(b,j,v,p,n){
 if(!v.m.size)return;
 const a=b.art11,{c,g,cloth,edge,trim,ink}=a,t=b.s.traits,k=b.kind,P=b.plan;
 const {x0:L,x1:R,y0:B,y1:H,z0:D,z1:F}=v.bounds(),m=Math.floor((L+R)/2),z=Math.floor((D+F)/2);
 const W=R-L+1,A=Math.round(p[0]*2),mid=Math.floor((A-1)/2),side=j.position.x>=0?1:-1;
 const crown=g.hat==='none'||g.hat==='auto',eye=t.eyes==='auto'&&!b.s.fsize.eyes;
 const near=mixc(c.main,c.second,.54),light=mixc(c.main,0xffe1b5,.21);
 const plate=(x,y,d,w,h,f,col)=>slab9(v,x,y,d,w,h,f,col,Math.min(w,f)>=4?1:0);
 const pair=fn=>{for(const s of [-1,1])fn(s,s===1?A-1:0)};
 const ridge=(height,back,front,col)=>{for(let x=L;x<=R;x++){let yo=Math.max(B,Math.min(H,height));for(let d=front;d>=back;d--)if(v.has(x,yo,d)){v.paint(x,yo,d,col);break}}};
 const peak=(x,d,y,sz,col)=>{
  for(let ly=y;ly>=B;ly--)if(v.has(x,ly,d)){v.box(x,ly+1,d,1,sz,1,col);return}
 };
 const taper=(x,y,z,h,s,col)=>{for(let r=0;r<h;r++)v.box(x+s*Math.floor(r/2),y+r,z,1+(r+1<h?1:0),1,2,col)};
 if(P==='human'){
  if(n==='head'&&a.person&&A>=5){
   const h=Math.floor(A*.42),base=mid;
   if(eye&&g.face!=='mask'&&!['knight','hood'].includes(g.hat)){
    // Fit a brow line to the exposed face and leave all edited eyes intact.
    for(let q of v.list())if(q[2]===A-1&&q[1]>=h-1&&q[1]<=h+1&&q[3]===eyeC(c))q[3]=c.skin;
    a.portrait={w:A,y:h,z:A/2};
   }
   const hair=c.hair,shine=mixc(hair,0xffebcc,.19);
   if(g.hair!=='bald'&&g.hair!=='none'&&!['helm','mining','knight','hood'].includes(g.hat)){
    if(crown||g.hat==='circlet'||g.hat==='flower'){
     plate(0,A-1,0,A,2,A,hair);plate(1,A,0,A-2,2,A-1,shine);
     if(g.hair==='bun')plate(base-1,A+1,-1,3,3,4,hair);
     if(g.hair==='long'||g.hair==='braids')pair((s,x)=>v.box(x,1,0,1,A-2,3,hair).set(x,1,2,shine));
    }
    if(g.hair!=='mohawk'){
     v.box(0,A-2,A-2,Math.max(2,mid),1,3,hair).box(0,A-3,A-1,1,2,2,hair);
     v.box(A-2,A-2,A-1,2,1,2,hair).box(A-1,h+1,A-2,1,A-h-2,2,hair);
    }
   }
   if(g.beard==='full'||g.beard==='long'){
    v.box(1,0,A-1,A-2,1,2,hair);
    plate(Math.max(0,base-1),-1,A-2,3,2,3,mixc(hair,ink,.19));
    if(g.beard==='long')v.box(base,-3,A-2,2,3,2,hair);
   }
   if(g.hat==='chef')for(const i of [-1,1])plate(base+i*2-1,H-2,1,3,3,A-2,0xf2e8d7);
   if(g.hat==='straw')plate(1,H,1,A-2,2,A-2,0xcf934c);
   if(g.hat==='helm'||g.hat==='mining'){
    pair((s,x)=>v.box(x+s,h,1,1,3,A-2,edge).set(x+s,h+2,A-1,trim));
    v.box(mid-1,A-2,A,3,1,1,trim);
   }
   if(g.hat==='cap')v.box(1,A-1,A,A-2,1,2,edge);
   if(k==='elder'&&g.hair==='bald')pair((s,x)=>v.box(x,h,1,1,3,Math.max(2,mid),hair));
  }
  if(!a.person){
   if(n==='head'){
    if(k==='skeleton'&&t.mouth==='auto')v.box(1,-1,A-2,A-2,1,2,M.bone2);
    if(k==='orc'&&t.mouth==='auto')pair((s,x)=>v.box(x-s,0,A,1,2,1,M.teeth));
    if(eye&&A>4)pair((s,x)=>v.box(x-s,Math.floor(A*.42)+1,A,2,1,1,shade(c.skin,.6)));
   }
   if(n==='torso'&&k!=='skeleton'&&g.outfit!=='bare'&&A>3)for(let y=0;y<=H;y++)v.front(Math.round((A-1)*y/Math.max(1,H)),y,edge);
   return
  }
  if(n==='torso'&&A>=4){
   const front=Math.round(p[2]*2),top=b.d.Ht-1;
   if(g.outfit==='bare'){
    // Leave the uncovered shoulder free, with a wrapped sash across the opposite one.
    for(let y=1;y<=top;y++)v.front(Math.round((A-1)*y/top),y,c.second);
    v.box(0,0,front,A,1,1,edge).set(mid,0,front+1,trim);
   }else if(g.outfit==='apron'){
    for(let y=1;y<top;y++)for(let x=1;x<A-1;x++)v.front(x,y,cloth);
    for(let x of [1,A-2])v.box(x,top-1,front,1,2,1,c.second).set(x,top-1,front+1,trim);
    v.box(1,1,front+1,A-2,2,1,edge).box(1,2,front+2,A-2,1,1,shade(cloth,.84));
   }else if(a.formal||g.outfit==='tunic'||g.outfit==='vest'){
    for(let y=0;y<3;y++){
     v.box(mid-y,top-y,front,1,1,1,edge);
     v.box(mid+y,top-y,front,1,1,1,edge)
    }
    if(g.outfit==='robe'||g.outfit==='dress')v.box(0,1,front,A,1,1,c.second).set(mid,1,front+1,trim);
    if(g.outfit==='coat')v.box(A-2,top-3,front,2,1,1,shade(cloth,.8));
   }
  }
  if(/^arm[RL]$/.test(n)&&g.outfit!=='bare'){
   const h=Math.max(1,Math.round(p[1])-2);
   if(a.artisan){v.box(0,2,0,A,1,Math.round(p[2]*2)+1,0xefe3ce);v.box(0,0,0,A,2,Math.round(p[2]*2),c.skin)}
   else if(a.formal)v.box(0,1,0,A,1,Math.round(p[2]*2)+1,edge);
   if(h>=3&&g.outfit==='coat')v.box(side>0?A:-1,h,0,1,2,2,cloth);
  }
  if(/^leg[LR]$/.test(n)&&g.legs!=='bare'&&B===0){
   v.box(0,0,0,A,1,Math.round(p[2]*2)+1,ink);if(g.legs!=='shorts')v.box(0,1,0,A,1,Math.round(p[2]*2)+1,mixc(c.second,ink,.5))
  }
  return
 }
 // Body-plan features are measured against the occupied grid, before morph scaling.
 if(P==='beast'&&n==='head'){
  const cheek=k==='wolf'||k==='bear'||k==='cat';
  if(cheek)pair((s,x)=>v.box(x+s,1,1,1,Math.max(2,mid),Math.max(2,A-3),mixc(c.hair,c.main,.48)).set(x+s,0,1,near));
  if(k==='deer'&&t.horns==='auto'&&crown)pair((s,x)=>{
   v.box(x,A-1,mid,1,2,2,c.hair);
   for(let r=0;r<5;r++)v.box(x+s*(1+Math.floor(r/2)),A+r,mid,1,2,1,c.hair);
   v.box(x+s*2,A+2,mid-1,1,3,1,mixc(c.hair,c.trim,.45));
  });
  if(k==='rabbit'&&t.ears==='auto')pair((s,x)=>v.box(x,A-1,mid,1,3,2,light));
  if(k==='boar'&&t.mouth==='auto')pair((s,x)=>v.box(x,0,F,1,2,2,M.bone).set(x,2,F+1,M.bone));
  if(k==='rat'||k==='mole')v.box(mid,1,F,1+(A%2===0?1:0),1,2,k==='rat'?ink:c.skin);
  if(eye&&A>=4)pair((s,x)=>v.box(x,Math.max(1,Math.floor(A*.45))+1,A-2,1,1,2,near))
 }
 if(P==='bird'){
  if(n==='head'&&crown){
   if(k==='heron')v.box(mid,A-1,-5,1,1,6,near).box(mid,A,-3,1,1,4,c.hair);
   else if(k==='owl')pair((s,x)=>v.box(x,A,0,1,2,2,near).set(x,A+1,2,c.hair));
   else if(k==='chicken')v.box(mid,A,mid,1,2,3,0x99302d);
   else v.box(mid,A-1,-2,1,1,4,c.hair);
  }
  if(n.startsWith('wingP')&&t.wings!=='none'){
   for(let r=0;r<3;r++)peak(Math.round(L+(W-1)*(.3+.2*r)),z,H,1,near)
  }
  if(n==='tailP')v.box(m,B,D-2,1,1,3,near)
 }
 if(P==='golem'){
  if(n==='head'&&eye&&A>=4){v.box(0,Math.floor(A*.5)+1,A-1,A,1,2,near);
   if(k==='wood'||k==='scarecrow')v.box(1,Math.floor(A*.5)+2,A-1,A-2,1,1,c.hair);
  }
  if(/^arm[RL]$/.test(n)&&W>2){
   const u=B+Math.max(1,Math.floor((H-B)*.27));ridge(u,D,F,near);
   for(let x=L+1;x<R;x+=2)v.box(x,B,F-1,1,2,2,light)
  }
  if(n==='torso'&&k==='wood')plate(L,H-1,D,W,2,F-D+1,c.hair)
 }
 if(P==='lizard'){
  if(n==='head'&&k==='dragon'&&t.horns==='auto'&&crown){
    for(let d of [-1,1])for(let u=0;u<5;u++){
     const x=mid+d*(Math.floor(A*.32)+Math.floor(u/3));
     v.box(x,Math.floor(p[1]*1.54)+u,2-u,2,2,3,u===4?M.bone:mixc(c.second,M.bone,.31))
    }
   }
  if(n==='shellP')for(let x=m-1;x<=m+1;x++)for(let d=z-1;d<=z+1;d++)peak(x,d,H,1,mixc(c.hair,c.main,.45));
  if(n==='head'&&t.eyes==='auto'&&A>2)pair((s,x)=>v.box(x,Math.max(1,Math.floor(A*.6)),Math.max(0,Math.round(p[2]*2)-2),1,1,2,near));
  if(n==='torso'&&k==='frog')plate(m-1,B,F-1,3,1,2,c.second);
  if(n==='tailP'&&k!=='turtle'&&t.spikes==='auto')peak(m,z,H,1,near)
 }
 if(P==='crab'){
  if(n==='pincer')plate(m-1,B,D,Math.min(W,3),2,Math.max(2,z-D+1),light);
  if(n==='shellP'){
   for(let r=0;r<3;r++)peak(m+r,z,H,3-r,c.hair);
   ridge(B+1,D,F,near)
  }
  if(n==='finger')v.box(m,B,F-1,1,1,2,c.trim)
 }
 if(P==='fish'&&n==='torso'){
  for(let d=z-2;d<=z+2;d++)peak(m,d,H,3-Math.abs(d-z),c.hair)
 }
 if(P==='serpent'&&n==='head'&&t.mouth==='auto'){
  pair((s,x)=>v.box(x,B,F-1,1,1,2,c.second).set(x,B-1,F,M.bone))
 }
 if(P==='insect'){
  if(n==='thorax')for(let d=z-1;d<=z+1;d++)peak(m,d,H,1,light);
  if(n==='abdomenP'&&k==='beetle')for(let d=D+1;d<F;d++)peak(m,d,H,1,near);
  if(n==='claw')v.box(m,B-1,F-1,1,2,2,c.trim)
 }
 if(P==='flyer'&&n==='head'&&crown){
  if(k==='moth'&&t.ears==='auto')pair((s,x)=>v.box(x,A-1,mid,1,3,1,c.hair).box(x+s,A+1,mid,1,2,1,light));
  else pair((s,x)=>peak(x,mid,H,1,c.hair))
 }
 if(P==='spider'){
  if(n==='thorax'&&eye){
   for(const q of v.list())if(q[3]===eyeC(c)||q[3]&GLOWBIT)q[3]=c.main;
   pair((s,x)=>{let u=Math.max(1,Math.floor(p[1]));v.front(A<5?x:x-s,u,glow(c.eye));if(A>=5)v.front(x,u+1,glow(shade(c.eye,.82)))})
  }
  if(n==='abdomenP'&&t.pattern==='auto')for(let d=z-1;d<=z+1;d++)peak(m,d,H,1,k==='widow'?c.trim:near);
 }
 if(P==='slime'&&n==='torso'){
  const radius=Math.max(1,Math.floor(W*.18));
  if(k==='cone'){v.ell(m-1,H-1,z-1,3,3,3,light);v.box(m, H+1,z-1,1,1,2,light)}
  if(k==='drop')v.ell(m-2,H-1,z-1,4,3,4,light);
  if(k==='king')for(let x=m-3;x<=m+3;x++)v.front(x,2,near);
  for(let x of [m-1,m+1])v.ell(x-1,B,F-1,3,2,3,c.main);
  for(let s of [-1,1])v.ell(m+s*Math.floor(W*.26)-radius,B,z,2*radius+1,Math.max(2,radius),2*radius+1,c.main);
  if(t.eyes==='auto'&&A>=5){
   const ey=Math.max(1,Math.floor(D11(b)*(.55-(k==='cone'?.1:0))));
   pair((s,x)=>{const i=x-s*Math.floor(A*.3);v.front(i,ey,eyeC(c));v.front(i,ey+1,eyeC(c))})
  }
 }
 if(P==='orb'&&n==='torso'){
  if(k==='jelly')plate(L,B,D,W,1,F-D+1,near);
  else if(k==='ghost'||k==='shade')for(let i=L+1;i<R;i+=2){for(let u=B;u<=H;u++)if(v.has(i,u,z)){v.box(i,u-1,z,1,2,2,near);break}}
  else if(k==='skull')v.box(m-1,B,F-1,3,1,2,M.bone2);
  else if(k==='eye')ridge(H-1,D,F,near);
  else for(let x=m-1;x<=m+1;x++)peak(x,z,H,1,k==='flame'?glow(c.trim):near)
 }
 if(P==='plant'){
  if(n==='torso')for(let x=m-1;x<=m+1;x++)peak(x,z,H,1,k==='mushroom'?light:c.trim);
  if(n==='canopy')for(let d=z-2;d<=z+2;d++)for(let x=m-2;x<=m+2;x++)peak(x,d,H,1,mixc(c.hair,c.main,.2));
  if(n==='jawP')v.box(m,B,F-1,1,2,2,M.bone)
 }
}
function D11(b){return Math.max(2,Math.round(b.form.k.h*b.form.bs.H))}
function face11(b){
 const a=b.art11;if(!a.portrait)return;
 const {w,y,z}=a.portrait,m=b.p.head;
 m.owner8=b;const eyes=a.eyes=[],wide=w*.269,ht=b.kind==='elder'?1.32:Math.min(2,wide),pos=y+.74;
 for(let s of [-1,1]){
  const x=s*w*.246;
  const white=block(m,'eye',0xffefd5,x,pos,z+.15,wide,ht,.4);
  const iris=block(m,'pupil',a.c.eye,x-s*.12,pos,z+.4,.51*wide,.85*ht,.2);
  const glint=block(m,'catchlight',0xfff3d7,x-s*.12-.18,pos+.25,z+.56,.31,.33,.16);
  const lid=block(m,'brow',mixc(a.c.hair,a.ink,.43),x,pos+ht*.5+.13,z+.34,wide+.18,.41,.52);
  eyes.push({s,white,iris,glint,lid,ht,pos})
 }
 if(a.g.face==='none'&&b.s.traits.mouth==='auto'&&!b.s.fsize.mouth){
  block(m,'nose',shade(a.c.skin,.86),0,y-.17,z+.35,.68,.63,.76);
  if(a.g.beard==='none')block(m,'mouth',mixc(a.c.skin,0x572423,.8),0,y-.99,z+.23,1.42,.29,.47)
 }
}
function action11(b,name,t){
 const a=b.art11,u=t/DUR.attack,w=name==='attack'&&L4.get('motion')?Math.sin(Math.PI*clamp(u/.5,0,1)):0;
 if(a.eyes)for(const q of a.eyes){
  const blink=name==='idle'?Math.max(0,1-Math.abs((t%3.41)-2.91)*12):0;
  const h=q.ht*(1-.98*blink)*(1-.28*w);
  q.white.scale.y=h;q.iris.scale.y=h*.86;q.glint.visible=h>1.02;
  q.lid.position.y=q.pos+h*.5+.13;q.lid.rotation.z=q.s*(.05+w*.22)
 }
 if(w&&b.s.tier==='boss'){
  if(b.neck)b.neck.rotation.x-=.14*w;
  if(b.wings)for(const wing of b.wings)if(wing.j)wing.j.rotation.z+=wing.side*.17*w
 }
}

function prep8(b){
 const s=b.s;if(!s.shift8||!b.anatomy||!L4.tower)return;
 b.shift=s.shift8;b.index8=identity8(s);
 const i=b.index8,base=PRESETS[b.shift.id]?.s;
 const same=k=>!!base&&s.parts[k]===base.parts[k],noFaceEdit=['eyes','mouth','ears','horns'].every(k=>s.traits[k]==='auto'&&!s.fsize[k]);
 b.head8=noFaceEdit&&(i===1&&same('hat')||((i===0||i===2)&&['hat','hair','beard','face'].every(same)));
 b.dress8=(i===0||i===2)&&same('outfit');
 const d=b.shift,custom=(key,def)=>!base||base.colors[key]===s.colors[key]?def:hx(s.colors[key]);
 const cloth=[i===2?0x205557:0x215269,0x2b394e,0x256256,0x9e4328,0x633955][fields8.cloth.indexOf(d.cloth)];
 b.fabric8=custom('main',cloth);b.custom8=custom;prepare9(b);start11(b);
}
function cut8(b,j,v,p,n){
 const i=b.index8,d=b.shift,s=b.s,g=b.lookItems,c=b.form.c,custom=b.custom8;
 const isHead=n==='head'||n==='thorax',shirt=n==='torso'||/^arm|^skirt/.test(n);
 const sig=(i===1&&!isHead&&(n!=='abdomenP'||s.traits.pattern==='auto'&&s.traits.spikes==='auto'))||(i===3)||(i>=0&&isHead&&b.head8)||(shirt&&b.dress8)||(i===0&&(n==='handRP'&&g.main==='staff'||n==='capeP'&&g.back==='cape'||/^leg/.test(n)&&s.parts.legs==='auto'));
 if(sig){
  uniform8(i,b,v,n);
  const cloth=b.fabric8,hair=custom('hair',0x2a2232),skin=custom('skin',i===2?0xe5a072:0xf3bb90);
  const pal=new Map();
  if(i===1){
   for(const col of [0x321f30,0x252033,0x211827,0x4e2831,0x583345,0x402237,0x281c2c,0x362036,0x342132,0x231727])pal.set(col,custom('main',col)===col?col:mixc(col,c.main,.72));
   pal.set(0xba4028,custom('trim',0xba4028));pal.set(0xad3925,custom('trim',0xad3925))
  }else if(i!==3){
   pal.set(0x215269,cloth);pal.set(0x205557,cloth);pal.set(0x294d60,shade(cloth,.91));
   pal.set(0x172539,custom('second',0x172539));pal.set(0xd34227,custom('trim',0xd34227));
   for(const col of [0xf3bb90,0xe5a072])pal.set(col,skin);
   for(const col of [0xdab987,0x8a331f])pal.set(col,hair);
   if(i===0||i===2||custom('hair',-1)!==-1)for(const col of [0xffe5ae,0xb24a27,0x986042,0x592224])pal.set(col,shade(hair,[0xffe5ae,0xb24a27].includes(col)?1.24:.65));
   if(cloth!==0x205557&&cloth!==0x215269)for(const col of [0x366c7b,0x347471])pal.set(col,shade(cloth,1.27))
  }
  for(const q of v.list())if(pal.has(q[3]))q[3]=pal.get(q[3])
 }
 // Cut to actual voxel bounds. Preserve skin, the grip, and the depth of armour worn underneath.
 if(b.plan==='human'&&n==='torso'&&!['bare','rags'].includes(g.outfit)&&v.m.size){
  const pts=v.list(),xs=pts.map(q=>q[0]),ys=pts.map(q=>q[1]),lo=Math.min(...xs),hi=Math.max(...xs),top=Math.max(...ys),mid=Math.floor((lo+hi)/2),z=Math.max(...pts.map(q=>q[2]));
  const main=d.cloth==='Signature'?c.main:b.fabric8,lapel=shade(main,.67),shirt=0xffedcf;
  const accent=[c.trim,0xc98a46,0xe9b956,0xffde86,0xe6d7b1][fields8.rank.indexOf(d.rank)];
  if(!sig&&hi-lo>=3&&top>=4){
   if(d.cloth!=='Signature')for(const q of pts)if(q[3]===c.main)q[3]=main;
   if(g.outfit==='armor'){
    for(let a of [-1,1]){let x=a<0?lo:hi;v.box(x,top-2,z,1,3,1,lapel).set(x,top,z,accent);v.set(x-a,top-1,z+1,main)}
    v.box(mid,top-2,z+1,1,2,1,0xffe1a8).set(mid,top-3,z+1,accent)
   }else{
    for(let r=0;r<3;r++){
     const w=2-r;for(let x=mid-w;x<=mid+w;x++)if(x>=lo&&x<=hi)v.front(x,top-r,Math.abs(x-mid)===w?lapel:shirt)
    }
    v.box(mid,top-3,z+1,1,3,1,d.job==='Security'?0x28324a:accent);
    if(g.outfit==='coat'||d.job==='Records')for(let side of [-1,1])v.box(mid+side,0,z,1,3,1,lapel)
   }
  }
  if(d.rank!=='Staff')v.box(hi-1,top-2,z+1,1,1,1,accent);
  if(d.job==='Construction')v.box(lo,1,z+1,hi-lo+1,1,1,0xe7aa4a);
  if(d.job==='Security')v.box(lo,top-1,z+1,1,2,1,0x283349);
 }
 if(b.plan==='human'&&n==='handRP'&&g.main==='sword'&&d.id===0){
  const ys=v.list().map(q=>q[1]),y=Math.max(...ys),x=0;
  if(y>5){v.box(x,3,0,1,y-3,1,0xc7d7db).box(-2,2,0,5,1,1,0x334555).box(-1,2,0,3,1,1,0xcb8c43).set(0,y,0xf8ead0)}
 }
}
function align8(b,n,p){
 if(!b.shift)return;
 const i=b.index8;
 if(b.head8&&n===(i===1?'thorax':'head')){
  const basis=i===1?2.5:3.5,q=p[0]/basis;
  p.splice(0,3,basis,i===1?2:0,basis);return [q,q,q]
 }
 if(!b.dress8)return;
 const base=n==='torso'?(i===0?[2.5,0,1.5]:[3,0,2]):/^arm[RL]$/.test(n)?[1,7,1]:n==='skirtP'&&i===0?[2.5,7,1.5]:i===0&&/^leg[RL]$/.test(n)&&b.s.parts.legs==='auto'?[.5,8,1]:null;
 if(base){
  const size=base.map((x,j)=>x?p[j]/x:b.d.Ht/7);
  if(/^leg/.test(n))size[0]=Math.min(1.25,size[0]);
  p.splice(0,3,...base);return size
 }
}

function uniform8(i,b,v,n){
 const ink=0x202438,shirt=0xffedcf,cloth=0x294d60,red=0xc84932,brass=0xe6a341;
 if(i===0){
  if(n==='head'){
   // Retain the face, ears and scalp. Replace the entire cone with a folded side part and a tied back section.
   for(const [x,y,z,c] of v.list())if(y>=6)v.del(x,y,z);else if(c===0xe6e1d6)v.paint(x,y,z,0xd7c1a0);
   v.box(0,6,0,7,1,7,0xdac8ac).box(1,7,0,5,1,6,0xf1dec1).box(1,5,6,4,2,2,0xe6d4b9).box(0,4,6,2,2,2,0xd4bb98);
   v.box(3,6,-2,3,2,2,ink).box(2,7,-3,4,2,3,0xdac5a3).box(3,9,-2,2,1,2,0xf0d7b4);
   v.box(5,5,5,2,1,2,0xe7d7c4);
   v.front(2,3,0x604130);v.front(5,3,0x604130)
  }
  if(n==='torso'){
   for(const q of v.list())q[3]=cloth;
   for(let y=2;y<=6;y++){
    for(let x=0;x<=4;x++)if(Math.abs(x-2)<(y-1)*.53)v.front(x,y,shirt);
    v.front(2,y,red)
   }v.box(0,5,3,1,2,1,0x41667a).box(4,5,3,1,2,1,0x41667a)
  }
  if(n==='legL'||n==='legR'){
   for(const [x,y,z,c] of v.list()){
    if(y>=2&&z<2)v.set(n==='legL'?x+1:x-1,y,z,0x243649);
    if(y<2)v.set(n==='legL'?x+1:x-1,y,z,0x202633)
   }
  }
  if(n==='skirtP'||n==='capeP'){
   for(const [x,y,z,c] of v.list()){
    if(n==='capeP'&&(y<-6||Math.abs(x+.5)>1.6)||n==='skirtP'&&(z>=2||y<3&&Math.abs(x-2)<2))v.del(x,y,z);
    else v.paint(x,y,z,n==='capeP'?0x183343:cloth);
   }
  }
  if(n.startsWith('arm'))for(const q of v.list())if(q[3]!==0xf2d1b3)q[3]=q[1]===2?shirt:cloth;
  if(n==='handRP'){
   v.m.clear();v.box(0,-6,0,1,23,1,ink).box(0,-6,0,1,1,1,brass);
   v.box(-1,7,0,3,1,1,brass).box(-1,8,0,3,2,1,0x173147);
   v.box(-1,10,0,3,5,1,brass).box(-2,11,0,5,2,1,0xf6c569).box(0,11,0,1,4,1,ink).box(0,15,0,1,2,1,0xffdd83);
   v.box(0,10,-1,1,3,1,0xb56832)
  }
 }
 if(i===1){
  if(n==='abdomenP'){
   for(const q of v.list()){
    const [x,y,z]=q;
    q[3]=y<=1?0x20202b:y>5?0x60404b:0x3c2536;
    if(y>3&&z>=2&&z<=6&&Math.abs(Math.abs(x-4)-(.8+.52*(z-2)))<.9)q[3]=0xc34a32
   }
  }
  if(n==='thorax')for(const q of v.list()){
   if(q[3]===0x3b2a4a||q[3]===0x2a2d36)q[3]=ink;
   else if(q[3]===0xf2ecd8)q[3]=0xffe9b8
  }
  if(/^leg/.test(n)){
   const lead=n[3]==='0',lower=n.endsWith('D');
   for(const q of v.list()){
    const [x,y,z]=q;
    q[3]=lower&&y<-6?0x171929:lower&&y>=-2&&y<0&&lead?red:lower?0x30212c:0x372438;
    if(lead&&lower&&y>=-4&&y<=0)v.set(x,y,z-1,y>=-2?0x98422e:0x442c38);
    if(lead&&!lower&&y>2)v.set(x,y-1,z,0x372438);
   }
  }
 }
 if(i===2){
  if(n==='torso'){for(const q of v.list())q[3]=0x215358;for(let y=3;y<7;y++)for(let x=0;x<6;x++)if(Math.abs(x-2.5)<(y-1)*.52)v.front(x,y,shirt)}
  if(/^arm/.test(n))for(const q of v.list())if(q[3]!==0xe3b48e)q[3]=shirt;
 }
 revise(i,b,v,n);
 if(i===3&&n.startsWith('segP'))for(const q of v.list())if(q[3]===0xc63f46||q[3]===0x9e3238)q[3]=0xa35732;

}
// Local authoring in the Look 3 part grid. A part retains its original parent, pivot and morph.
function revise(i,b,v,n){
 const mage=i===0,office=i===2,navy=0x172539,petrol=0x215269,edge=0x366c7b,white=0xfff2d6,tie=0xd34227,shoe=0x261f2a;
 if(mage||office){
  const skin=mage?0xf3bb90:0xe5a072,shadow=mage?0xc47c50:0xb9663b;
  if(n==='head'){
   const hair=mage?0xdab987:0x8a331f,light=mage?0xffe5ae:0xb24a27,dark=mage?0x986042:0x592224;
   v.m.clear();
   // Jaw steps back into a round cheek. The center of the face is flat for the eye hinges.
   v.box(1,0,1,5,1,6,skin).box(0,1,0,7,6,8,skin).box(-1,2,1,9,4,6,skin);
   v.box(0,1,7,7,1,1,skin).box(1,0,7,5,1,1,skin);
   for(let s of [-1,1]){
    const x=s<0?-2:8;
    v.box(x,2,3,1,2,2,skin).set(x,3,4,shadow);
    if(mage)v.set(x+s,3,2,skin).set(x,4,2,skin).set(x+2*s,4,1,skin).set(x+s,4,1,skin);
   }
   // Back of skull and sideburns. Hold the outer eye corners free.
   v.box(0,1,-1,7,7,4,dark).box(-1,3,0,9,5,5,hair).box(0,6,0,7,3,7,hair);
   v.box(-1,4,3,1,3,4,hair).box(7,4,3,1,3,4,hair);
   v.box(0,7,2,7,2,6,light).box(1,9,2,5,1,4,light);
   if(mage){
    // Back-swept topknot, cut fringe, tied root.
    v.box(0,5,0,7,3,4,hair).box(1,6,-2,5,2,3,hair);
    v.box(2,7,-3,3,3,3,navy).box(2,8,-3,3,1,3,tie);
    v.box(0,9,-5,6,3,4,hair).box(1,10,-5,5,3,3,light);
    v.box(0,9,-6,4,2,1,hair).box(0,8,-6,2,1,2,hair).box(3,10,-2,3,2,2,light);
    v.box(-1,6,6,4,2,3,hair).box(0,7,6,5,2,3,light).box(-1,5,7,2,2,2,light);
    v.box(2,6,7,2,2,2,hair).set(2,5,8,hair).box(2,7,8,2,1,1,light).box(5,7,7,3,1,1,light).box(7,5,6,1,2,2,hair);
    v.box(-1,2,5,1,4,1,hair).box(7,3,5,1,3,1,hair);
   }else{
    v.box(0,6,5,7,2,3,hair).box(0,6,7,3,1,2,light).box(-1,4,6,2,3,1,hair);
    v.box(2,6,-3,3,2,2,navy).ell(0,6,-6,7,6,6,hair).box(2,10,-5,4,2,3,light);
   }
  }
  if(n==='torso'){
   v.m.clear();
   const coat=mage?petrol:0x205557,fold=mage?edge:0x347471,w=mage?5:6;
   v.box(0,0,0,w,7,4,coat).box(-1,3,0,w+2,4,4,coat).box(-1,5,-1,w+2,2,3,coat);
   v.box(0,0,4,w,4,1,coat).box(1,4,4,w-2,3,1,white);
   for(let x of [0,w-1]){
    let sign=x===0?1:-1;v.box(x,5,4,1,2,1,fold).box(x+sign,3,4,1,2,1,fold).set(x+sign,6,5,white);
   }
   if(mage)v.box(2,2,4,1,5,1,tie).set(2,5,5,tie).set(2,1,4,0xb33224);
   else v.box(2,5,5,2,1,1,0xc74a2b)
  }
  if(n==='skirtP'){
   v.m.clear();
   v.box(-1,1,-1,7,6,2,navy);
   for(let s of [-1,1]){
    let x=s<0?-1:4;
    v.box(x,2,0,2,5,3,petrol).box(x,3,3,2,4,1,petrol);
    v.box(x,1,-1,2,1,4,0x183c52)
   }
  }
  if(n==='capeP'){
   v.m.clear();v.box(-3,-4,0,6,5,1,petrol).box(-2,-6,0,4,2,1,petrol);
  }
  if(n==='armR'||n==='armL'){
   let start=n==='armR'?-1:0;
   v.m.clear();v.box(start,0,0,2,2,2,skin).box(start,2,0,3,5,3,mage?petrol:white);
   if(n==='armR')v.box(-1,0,2,2,2,1,skin).set(1,1,2,skin);
   v.box(start,2,0,3,1,3,mage?white:0xd6c9a7);
   v.box(start,5,-1,3,2,1,mage?petrol:white);
  }
  if(mage&&/^leg[LR]$/.test(n)){
   let x=n==='legL'?0:-1;
   v.m.clear();v.box(x,1,0,2,7,2,navy).box(x,3,-1,2,4,4,0x27354a);
   v.box(x,0,0,2,2,3,shoe).box(x,0,3,2,1,1,shoe);
  }
  if(mage&&n==='handRP'){
   // Nib in two planes so the terminal keeps its outline from the side.
   v.m.clear();v.box(0,-6,0,1,23,1,navy).set(0,-6,0,0xeab157);
   v.box(-1,8,0,3,1,1,0xebb155).box(-1,9,0,3,1,1,navy);
   v.box(-1,10,0,3,5,1,0xf7bf53).box(-2,12,0,5,2,1,0xf1aa37);
   v.box(0,10,-1,1,4,1,0xb56a2b).box(0,11,0,1,4,1,0x513033);
   v.box(0,15,0,1,2,1,0xffda76);
  }
 }
 if(i===1){
  if(n==='thorax'){
   v.m.clear();
   v.ell(-1,-1,0,7,6,6,0x321f30);
   v.box(-1,0,3,7,4,3,0x252033).box(0,0,5,5,4,2,0x211827);
   v.box(0,4,3,5,1,3,0x4e2831);
   v.box(1,0,6,3,1,1,0x54222a);
  }
  if(n==='abdomenP'){
   for(const q of v.list()){
    let [x,y,z]=q;
    const l=Math.abs(x-4);
    q[3]=y>=6?0x583345:y>=3?0x402237:0x281c2c;
    if(y>=4&&z>=2&&z<=6&&Math.abs(l-(z-2)*.83)<1.03)q[3]=0xba4028;
   }
  }
  if(/^leg/.test(n)){
   let lead=n[3]==='0',up=n.endsWith('U');
   for(const q of v.list()){
    let [x,y,z]=q;
    q[3]=up?0x362036:y<-6?0x231727:y>=-1&&lead?0xad3925:0x342132;
    if(up&&y>2&&lead)v.set(x,y,z-1,0x522634);
    if(!up&&y<=-1&&y>=-3&&lead)v.set(x,y,z-1,0x532534)
   }
  }
 }
}
// Articulated solid features in bone-local coordinates. No texture planes.
function block(parent,name,c,x,y,z,w,h,d){
 const b=parent.owner8;
 if(['median eye','lateral eye','upper eye','pupil'].includes(name))c=b.custom8('eye',c);
 const {geo}=voxelGeometry(new Vox().set(0,0,0,c),[.5,.5,.5],0,true);
 const part=new T.Mesh(geo,b.mat);part.name=name;part.position.set(x,y,z);part.scale.set(w,h,d);parent.add(part);return part
}
function features(b,i){
 if(i===3)return;
 const ara=i===1,office=i===2,m=ara?b.p.thorax:b.p.head,eyes=[];
 m.owner8=b;const dark=0x211827;
 if(ara){
  // Six small fixed ocelli around the front edge of the carapace.
  for(const side of [-1,1]){
   block(m,'median eye',0xff5a26,side*1.02,.56,4.55,1.04,.94,.58);
   block(m,'upper eye',0xd83820,side*1.91,1.65,4.54,.65,.62,.49);
   block(m,'lateral eye',0xe24021,side*2.97,.76,3.55,.74,.7,.59)
  }
 }else for(let side of [-1,1]){
  let group=new T.Group();m.add(group);group.owner8=b;
  group.position.set(side*1.88,3.1,4.43);
  const w=2.10,h=2.16;
  let frame=block(group,'socket',dark,0,0,.05,w+.24,h+.24,.47);
  let open=block(group,'eye',0xfff3ce,0,-.02,.30,w,h,.18);
  let iris=block(group,'pupil',dark,0,0,.44,1.02,1.71,.18);
  let shine=block(group,'light',0xfff9d6,0,.44,.57,.48,.49,.1);
  let brow=block(group,'brow',office?0x632e23:0x5a3327,0,1.54,.38,w+.36,.51,.45);
  eyes.push({group,side,open,frame,iris,shine,brow,w,h});
 }
 b.face={eyes};
 if(ara){
  b.face.palps=[];
  for(let s of [-1,1]){
   let j=new T.Group();m.add(j);j.owner8=b;j.position.set(s*1.65,-.87,4.13);
   block(j,'palp',0x592e3b,0,-.33,0,1.68,1.45,1.69);
   block(j,'fang',0xf6d395,0,-1.19,.46,1.09,1.36,1.15);
   block(j,'tip',0xffedbf,-s*.34,-1.97,.67,.85,.63,.86);
   b.face.palps.push({s,j});
  }
 }else{
  b.face.mouth=block(m,'mouth',0x792f25,0,1.07,4.56,1.63,.34,.24);
  block(m,'nose',office?0xd9865c:0xe99968,0,2.07,4.62,.72,.68,.64);
 }
}
function perform(b,role,t){const ramp=(x,a,b)=>{let v=clamp((x-a)/(b-a),0,1);return v*v*(3-2*v)},pulse=(x,a,b,c)=>ramp(x,a,b)*(1-ramp(x,b,c));
 if(!b.face)return;
 const ara=role==='enemy',office=role==='clerk',mage=role==='player',f=b.face;
 let prep=pulse(t,.65,1.016,1.29),hit=pulse(t,2.90,3.015,3.48),cast=pulse(t,1.79,2.39,2.94);
 let alert=pulse(t,.72,1.1,1.83),intent=mage?.34+.46*cast+.15*alert:.11-.42*alert;
 let blink=office?pulse(t,2.84,2.925,3.08):pulse(t,3.54,3.615,3.71);
 let gaze=mage?.25+.09*alert:.04+.39*alert;
 for(let e of f.eyes){
  e.frame.visible=false;let h=e.h*(1-(.37)*intent)*(1-blink);
  let upper=1.55-(.80)*intent-.54*blink;
  e.open.scale.y=Math.max(.01,h);e.frame.scale.y=h+.22;
  e.brow.position.y=upper;e.brow.rotation.z=e.side*(.47*intent-.10);
  e.iris.scale.y=Math.max(.01,h*.8);
  e.iris.position.x=gaze-e.side*.12;
  e.shine.position.x=e.iris.position.x-.16;
  e.shine.position.y=h*.18;
  e.shine.visible=h>1.05;e.iris.visible=e.open.visible=h>.22;
 }
 if(ara){
  // The mouth and eyes follow the central mass. The leg roots remain on the original rig.
  const turn=ramp(t,.98,1.14)-ramp(t,1.34,1.78);
  b.p.thorax.rotation.set(-.24+.13*prep-.12*hit,.21*(1-turn)+.14*prep,0);
  // Keep a clear opening between the striking limbs. The other six chains are untouched.
  for(let {j,knee,side} of b.legs.slice(0,2)){
    const reach=ramp(t,.735,.895)-ramp(t,1.028,1.14);
    j.rotation.y+=side*(.31-.03*reach);
    j.rotation.z*=1-.53*reach;
    knee.rotation.z*=1-(side>0?-.64:.66)*reach; if(side>0){ knee.rotation.x+=.065*reach;j.rotation.x+=(-.17)*reach;}
  }
  for(let {s,j} of f.palps){
   j.rotation.z=s*(.045+.48*prep+.18*hit);
   j.rotation.x=-.34-.45*prep+.15*hit
  }
 }else{
  f.mouth.scale.y=.32+(office?.6*alert:.57*pulse(t,2.4,2.58,2.96));
  f.mouth.scale.x=office?1.6-.72*alert:1.4+.3*cast;
  f.mouth.rotation.z=mage?-.088+.09*cast:.055;
  const swing=ramp(t,2.422,2.535)-ramp(t,2.63,2.95);
  b.j.neck.rotation.y+=office?.31*alert:-.07+.10*cast-1.00*swing;
  b.j.neck.rotation.x+=office?-.12*alert:.29*cast-.026*alert-.49*swing;
  if(mage&&b.j.cape)b.j.cape.rotation.x+=.18*cast
 }
}

// Finishing pass in part space. Each accessory moves on the owning joint.
function costume20(b,v,n){
 if(!v.m.size)return;
 const {plan:p,kind:k,s}=b,id=s.shift8?.id,g=resolveParts(s,PLANS[p],PLANS[p].kinds[k]),c=s.colors,
 {x0:a,x1:A,y0:l,y1:h,z0:q,z1:f}=v.bounds(),r=Math.round,x=r((a+A)/2),z=r((q+f)/2),w=A-a+1,H=h-l+1,
 white=0xf7efd5,red=0xb53128,black=0x232135,gold=0xeab04c,jade=0x408264,wood=0x803c2c,
 pair=fn=>{fn(-1);fn(1)},face=n==='head',body=n==='torso',add=(i,j,d,color)=>v.set(i,j,d,color),
 top=(i,d)=>{for(let j=h;j>=l;j--)if(v.has(i,j,d))return j;return l},
 band=(y,col,t=1)=>{for(let [i,j,d] of v.list())if(j>=y&&j<y+t)v.paint(i,j,d,col)},
 knot=(i,j,d)=>{v.box(i-2,j,d,5,2,1,red).box(i,j,d+1,1,2,1,gold);pair(t=>v.box(i+t,j-2,d,1,2,1,red))},
 pendant=(i,j,d)=>v.box(i-1,j-3,d,3,5,1,white).box(i,j-2,d+1,1,3,1,red).set(i,j+1,d+1,gold),
 horns=(i,d,y)=>pair(t=>{for(let j=0;j<4;j++)v.box(i+t*(2+Math.floor(j/2)),y+j,d,j<2?2:1,1,2,j<2?gold:white)});
 if(n==='handRP'||n==='handLP'||n==='heldXP'){
  const tool=n==='heldXP'?'lantern':n==='handRP'?g.main:g.off;
  if(['shield','round','tower','wand','pitchfork','sword','book','mug','lantern','club','staff'].includes(tool)){
   v.m.clear();
   if(tool==='shield'||tool==='round'){
    v.box(0,-3,0,1,8,1,wood);
    for(let j=0;j<7;j++){
     const radius=(tool==='round'?[1,2,3,3,3,2,1]:[2,3,2,2,3,3,2])[j];
     for(let i=-radius;i<=radius;i++)v.set(1,j,i,Math.abs(i)===radius||!j||j===6?gold:tool==='round'?red:black)
    }
    v.box(2,2,0,1,3,1,white).box(2,3,-1,1,1,3,white)
   }else if(tool==='tower'){
    v.box(0,-4,-3,2,10,7,black).box(2,-4,-3,1,10,7,red);pair(t=>v.box(3,-4,t*3,1,10,1,gold));v.box(3,-1,-1,1,3,3,white)
   }else if(tool==='sword'){
    v.box(0,0,-2,1,1,5,black).box(-1,-1,2,3,3,1,gold);
    for(let j=3;j<14;j++)v.set(0,j>10?1:0,j,0xdce5ec).set(0,j>10?0:-1,j,0x7992ac);
    v.set(0,1,14,white)
   }else if(tool==='pitchfork'||tool==='wand'){
    v.box(0,tool==='wand'?-2:-6,0,1,tool==='wand'?10:15,1,wood).box(-3,7,0,7,1,1,gold);
    if(tool==='wand'){pair(t=>{for(let j=0;j<6;j++)v.box(t*(2+(j>>1)%2),7-j,0,2,1,1,white)});v.box(0,7,1,1,2,1,red)}
    else for(let i=-3;i<=3;i+=2)v.box(i,7,0,1,3,1,wood).set(i,9,1,gold)
   }else if(tool==='club'){
    v.box(0,0,-2,1,1,12,wood).box(-1,-1,3,3,3,7,black);
    for(let i=4;i<=9;i+=2)pair(t=>v.set(0,t*2,i,gold).set(t*2,0,i,gold))
   }else if(tool==='staff'){
    const ht=id===1?12:9;
    v.box(0,-6,0,1,ht+7,1,wood).box(0,ht-3,0,1,3,1,gold);
    pair(t=>v.box(t*2,ht,0,1,4,1,gold).box(t*3,ht,0,1,2,1,white));
    for(let i of [ht-1,ht+4])v.box(-1,i,0,3,1,1,gold);
    v.box(0,ht+1,0,1,2,1,red)
   }else if(tool==='book')v.box(-2,-2,0,5,5,1,black).box(-2,-2,1,5,5,1,white).box(-2,-2,2,5,5,1,0x274d65).box(-2,-2,3,1,5,1,gold).box(1,0,3,1,3,1,white);
   else if(tool==='mug')v.box(-1,-1,-1,3,3,3,white).set(0,1,0,jade).box(-1,-1,1,3,1,1,0x254964);
   else {v.box(0,-6,0,1,7,1,black).box(-1,-7,-1,3,6,3,black);for(let j=-6;j<-2;j++)v.ell(-2,j,-2,5,1,5,j%2?0xffc260:0xdf5321)}
  }
 }
 if(p==='human'){
  if(body&&!['bare','rags'].includes(g.outfit)&&k!=='skeleton'){
   let y=l+Math.floor(H*.3),belt=id===4?red:hx(c.trim);
   band(y,belt);
   for(let j=h;j>y;j--){let u=r((j-y)*w/(2*H));v.front(x+u,j,white);v.front(x-u,j,j>y+1?white:black)}
   v.box(x-1,y,f,3,1,1,belt).set(x,y,f+1,id===4?gold:red)
  }
  if(/^arm[LR]$/.test(n)&&['coat','robe','tunic','dress'].includes(g.outfit)){
   const y=l+1;v.box(a-1,y,q,w+2,2,f-q+1,id===4?white:hx(c.main));band(y,id===4?red:hx(c.trim))
  }
  if(face&&(['orc','goblin'].includes(k)||id===5)&&s.traits.horns==='auto')horns(x,z+1,top(x,z+1));
  if(face&&k==='lizardfolk')v.ell(x-3,h,z-3,7,1,7,jade).ell(x-2,h+1,z-2,5,1,5,0x97c9c5);
  if(face&&['zombie','skeleton'].includes(k))v.box(x-1,h-2,f,3,3,1,white).set(x,h-1,f+1,red);
  if(face&&id===1&&b.head8){v.box(x-3,h-3,z-2,6,5,5,black).box(x-2,h+2,z-3,4,2,4,black).box(x-1,h+4,z-4,3,1,3,black).set(x,h,z+3,gold)}
  if(n==='capeP'&&g.back==='cape'){v.m.clear();v.box(x-2,l,z,5,H,1,hx(c.main)).box(x-2,h,z,5,1,1,gold);v.box(x-1,h-4,z-1,3,3,1,white).set(x,h-3,z-1,red)}
  return
 }
 if(p==='plant'&&k==='cactus'){
  const stalk=(u,t,d,radius,y)=>{
   for(let j=t;j<y;j++){let ring=(y-j)%7===1,R=ring?radius+1:radius;
    v.ell(u-R,j,d-R,R*2+1,1,R*2+1,ring?0xa9b64e:j===y-1?0xe7cf86:0x427a48)}
   v.ell(u-radius+1,y-1,d-radius+1,radius*2-1,1,radius*2-1,0x214d38)
  };
  if(body){v.m.clear();stalk(x,l,z,6,h);for(let t of [-1,1]){v.box(x+3*t-1,l+11,z+6,2,3,1,black).set(x+3*t-1,l+13,z+7,0xffc952);v.box(x+5*t,h-6,z,3,1,3,jade)}
   band(l+6,gold,2);knot(x,l+6,z+7)}
  if(n==='arm'){v.m.clear();const t=A>-a?1:-1;v.box(Math.min(0,t*10),-1,-1,11,3,3,0x5a8645);stalk(t*10,-2,0,3,Math.max(7,h));for(let i=0;i<7;i++)v.box(t*(11+i),h-4+(i>>1),0,2,2,2,jade)}
 }
 if(p==='plant'&&k==='treant'&&n==='trunk'){band(l+8,gold,2);pair(t=>pendant(x+5*t,l+8,z+8))}
 if(p==='plant'&&body&&k!=='cactus'){if(k==='mushroom')band(h-7,red,2);else knot(x,l+4,f)}
 if(p==='beast'){
  if(k==='bull'&&body){band(l+1,0x1e6d57,h-l);band(l+2,gold);knot(x,l+4,f)}
  if(face&&k==='wolf'){pair(t=>{for(let j=0;j<4;j++){for(let y=1;y<=2;y++)v.front(x+t*(4+j),l+6+j+y,red);v.front(x+t*j,l+10+j,white)}})}
  if(n==='tailP0'&&k==='wolf'&&s.traits.tail==='auto')pair(t=>{for(let j=1;j<=13;j++){
    const w=j<3||j>10?2:3;v.ell(t*j-w,r(j*.66)-w,-j-w,w*2,w*2,w*2,j>9?white:hx(c.main))
   }});
  if(face&&k==='bull'&&g.hat==='none'){
   v.m.clear();v.box(x-3,l,z-2,7,7,5,red).box(x-3,l+1,z+3,7,2,3,black).box(x-2,l,z+3,5,1,3,red);
   pair(t=>{v.box(x+2*t-1,l+4,z+3,2,2,1,gold).set(x+2*t,l+4,z+4,black).set(x+2*t,l+2,z+6,white);
    v.ell(x+4*t-2,l+2,z-3,4,6,6,0x252235).ell(x+2*t-2,l+5,z-2,5,4,4,0x34293a).set(x+4*t,l+6,z+2,gold)});
   v.box(x-1,l+2,z+4,3,2,2,red).set(x,l+6,z+3,gold)
  }
  if(body&&['rat','mole','horse','sheep'].includes(k)){
   const y=top(x,z);v.box(x-5,y-2,z-4,11,4,9,red).box(x-4,y+2,z-3,9,3,7,wood).box(x-1,y+2,z-4,2,4,9,gold);knot(x,y+3,z+4)
  }
  if(body&&['deer','boar','bear','cat','rabbit'].includes(k)){let u=r((q+3*f)/4);for(let [i,j,d] of v.list())if(Math.abs(d-u)<=1)v.paint(i,j,d,red);v.box(x-1,l,u,3,3,3,gold).set(x,l,u+3,black)}
 }
 if(p==='lizard'){
  if(k==='frog'&&body){v.ell(x-5,h-1,z-5,11,2,11,0xc0ba5b).ell(x-4,h,z-4,9,1,9,0x75ceca);v.box(x-3,l+5,f,7,2,2,gold)}
  else if(face&&k!=='dragon'){band(l+Math.floor(H*.65),red);knot(A-1,l+Math.floor(H*.65),z)}
 }
 if((p==='lizard'||p==='flyer')&&['dragon','dragonling'].includes(k)){
  if(face)pair(t=>{for(let j=0;j<14;j++)v.box(x+t*(4+j),l+r(H*.38)+r(Math.sin(j*.37)*2),f-3+r(j*.44),1,2,2,gold)});
  if(/^wing/.test(n)&&s.traits.wings!=='none'&&s.traits.wings!=='bug'){v.m.clear();const t=A>-a?1:-1;
   for(let j=0;j<3;j++)for(let i=0;i<18-j*4;i++)v.ell(i*t-2,r(2*Math.sin(i*.4))+5*j-1,-3-j,5,4,5,j===1?0x87b9c8:white)}
 }
 if(p==='orb'&&body){
  if(['eye','bomb','jelly'].includes(k)){for(let y of [l+3,l+5,l+9,l+11])band(y,y===l+3?black:0x90342c);v.box(x-2,l,z-2,5,2,5,black);if(k!=='jelly')v.box(x-1,l-3,z,2,4,1,red)}
  if(['shade','skull','ghost'].includes(k)){band(l+r(H*.7),white);for(let j=0;j<4;j++)v.box(x-3+j,l+r(H*.7)+j,f-1,7-2*j,1,1,white)}
 }
 if(p==='golem'&&body){band(l+3,0x903128,2);v.box(x-3,l+2,f-1,7,4,2,black).box(x-2,l+3,f+1,5,2,1,gold).set(x,l+3,f+2,red)}
 if(p==='bird'&&face){
  if(k==='crow'){v.box(x-2,h-1,z-2,5,3,5,black).box(x-1,h+2,z-1,3,1,3,red);pair(t=>v.box(x+4*t,h-6,z+2,1,6,1,red))}
  else if(k==='heron')v.ell(x-3,h-1,z-2,7,3,6,red);
  else if(k!=='gull')band(l+r(H*.69),red)
 }
 if(p==='crab'&&body&&k!=='hermit'){let y=top(x,z);v.ell(x-6,y-2,z-5,13,4,11,black);pair(t=>{for(let j=0;j<6;j++)v.box(x+t*j,y+j,z+4,1,2,1,gold)})}
 if(p==='fish'&&k!=='pike'&&g.hat==='none'&&['horns','eyes','mouth','spikes','pattern'].every(t=>s.traits[t]==='auto')){
  if(n==='fin'){v.m.clear();v.box(0,0,-1,3,1,2,hx(c.trim)).box(2,0,-2,2,1,2,hx(c.trim))}
  if(body){
   const u=k==='puffer'?4:k==='angler'?3:2,m=k==='koi'?6:4,t=k==='koi'?2:u+1;
   const mid=k==='angler'?3:x,cy=t;
   v.m.clear();v.ell(mid-u,0,z-m,2*u+1,t*2+1,2*m+1,hx(c.main));
   band(0,white,Math.max(1,t-1));
   for(let j=-2;j<=1;j++)v.box(mid,2*t-1,z+j,1,3+(j===0?1:0),1,hx(c.trim));
   if(k==='koi')for(let [i,j,d] of v.list())if(j>=2&&((d+i)%5===0||d===z-1||d===z+3))v.paint(i,j,d,d<z-2?black:red);
   pair(side=>{v.box(mid+side*(u-1),cy,z+m-1,1,2,1,black).set(mid+side*(u-1),cy+1,z+m-1,white);v.set(mid+side*u,cy,z+m-2,black)});
   v.box(mid-1,cy-1,z+m,3,1,1,black).set(mid,cy-2,z+m,red);
   if(k==='angler')v.box(mid,cy+2,z+2,1,5,1,black).box(mid,cy+7,z+2,1,1,4,black).box(mid-1,cy+5,z+5,3,2,2,gold);
   if(k==='puffer')for(let j of [-2,0,2])pair(t=>v.set(mid+t*5,cy,z+j,white));
  }
 }else if(p==='fish'&&body){
  for(let [i,j,d] of v.list())if(j>=l+H*.57&&d<z+1&&Math.abs(i-x)<w*.37)v.paint(i,j,d,(d-q)%4<2?red:white);
  if(k==='pike')pair(t=>{for(let i=0;i<6;i++)v.set(x+t*(2+i),l+r(H*.4)-r(Math.sin(i*.6)),f-2+r(i*.5),gold)})
 }
 if(p==='insect'&&n==='abdomenP'){band(l+Math.floor(H*.56),gold,2);v.ell(x-2,h-1,z-2,5,2,5,red)}
 if(p==='serpent'&&k!=='worm'&&/^segP[02468]$/.test(n))band(h-1,k==='centipede'?red:gold,2);
 if(p==='flyer'&&k!=='dragonling'&&n==='wingIn'){v.ell(A-6,h-6,f,5,5,1,white).ell(A-5,h-5,f+1,3,3,1,red)}
 if(p==='spider'&&k==='widow'&&n==='abdomenP'&&s.traits.pattern==='auto'){for(let j=0;j<6;j++)v.ell(x-5+j,h-2,z+j-4,11-2*j,3,2,j===5?white:red)}
}

// Work clothes for yokai on staff. Only towerNPC asks for them (shift8.work), so the same body met as a foe
// or picked as a hero keeps its own look. Sizes come from each part's bounds: one tailor for every body plan.
const suits21={
 31:{k:'suit',c:0x2f4d78,tie:0xc9402f},36:{k:'suit',c:0x27344f,tie:0xb53128},40:{k:'suit',c:0x1f6a70,tie:0xe0a13c},44:{k:'suit',c:0x3a4270,tie:0xc9402f},
 55:{k:'suit',c:0x35507a,tie:0xe0a13c},59:{k:'suit',c:0x2c3c66,tie:0xb53128},64:{k:'suit',c:0x33466f,tie:0xe0a13c},68:{k:'suit',c:0x3b3f56,tie:0xb53128},77:{k:'suit',c:0x4d6c96,tie:0xc9402f},
 5:{k:'fire',c:0x34343f},58:{k:'fire',c:0x34343f},53:{k:'pest',c:0xd9d6c4}
};
function work21(b,v,n){
 const u=suits21[b.s.shift8.id];if(!u||!v.m.size)return;
 const {x0:a,x1:A,y0:l,y1:h,z0:q,z1:f}=v.bounds(),w=A-a+1,H=h-l+1,r=Math.round,x=(a+A)/2,mid=r(x),
 white=0xf7f2e4,dark=shade(u.c,.68),lime=0xe9dc57,silver=0xd5dbe0,tint=(t,c)=>{for(const [i,j,d] of v.list())if(t(i,j,d))v.paint(i,j,d,c)},
 band=(y,c,t)=>tint((i,j)=>j>=y&&j<y+t,c);
 if(b.plan==='spider'){
  // the face is on the thorax: the jacket goes over the back, with a collar and bow tie under the fangs
  if(n==='abdomenP'){tint((i,j,d)=>d<f-1,u.c);tint((i,j,d)=>i===mid&&j>l+H*.5&&d<f-1,dark);tint((i,j,d)=>d===f-2,white)}
  if(n==='thorax'){tint((i,j,d)=>d<f-w*.45,u.c);band(l,white,1);v.box(mid-2,l-1,f,2,2,1,u.tie).box(mid+1,l-1,f,2,2,1,u.tie).box(mid,l,f,1,1,1,0xeab04c)}
  if(/^leg[01]D$/.test(n)){tint((i,j)=>j>=h-4,u.c);band(h-5,white,1)}
  return
 }
 if(b.kind==='frog'&&n==='torso'){
  // a kappa is mostly face: jacket on the back and below the mouth, shirt front and tie at the belly
  const y=l+r(H*.3);tint((i,j,d)=>j<=y||d<q+(f-q)*.42&&j<h-2,u.c);
  for(let j=l;j<=y;j++)for(let i=-3;i<=3;i++)v.front(mid+i,j,Math.abs(i)===3?dark:Math.abs(i)<1?u.tie:white);
  const z=v.front(mid+6,l+2,u.c);if(z!==null)v.box(mid+5,l+2,z+1,3,2,1,white).box(mid+5,l+3,z+1,3,1,1,u.tie);
  v.box(mid-2,y,f,2,2,1,u.tie).box(mid+1,y,f,2,2,1,u.tie).box(mid,y,f,1,1,1,0xeab04c);return
 }
 if(/^(torso|segP[4-8])$/.test(n)){
  const seg=n!=='torso',th=Math.max(1,r(H*.09)),y=seg?l:l+Math.floor(H*(b.plan==='human'?0:.12));
  tint((i,j)=>j>=y,u.c);if(n==='segP4'){band(l,dark,2);return}
  if(u.k==='suit'){
   // open collar: white shirt, tie to the waist, darker lapels, one gold button and a name badge
   for(let j=h;j>=y;j--){
    const k=seg?1:(j-y)/Math.max(1,h-y),e=Math.max(k>.2?1:0,r(k*w*.27)),t=Math.max(0,r(w*.045));
    for(let i=-e-1;i<=e+1;i++){const c=Math.abs(i)>e?dark:Math.abs(i)<=t?u.tie:white;if(Math.abs(i)<=e||k>.2)v.front(mid+i,j,c)}
   }
   const s=Math.max(1,r(w*.1)),bx=mid+r(w*.3),by=y+r((h-y)*.42),z=v.front(bx,by,u.c);
   if(z!==null)v.box(bx-(s>>1),by,z+1,Math.max(2,s),Math.max(2,s),1,white).box(bx-(s>>1),by+Math.max(2,s)-1,z+1,Math.max(2,s),1,1,u.tie);
   v.front(mid,y,0xeab04c)
  }else{
   const c=u.k==='fire'?lime:0xe27b35;
   band(y+r((h-y)*.28),c,th);band(y+r((h-y)*.62),u.k==='fire'?silver:c,th);
   for(let j=y;j<=h;j++)v.front(mid,j,dark);
   const bx=mid-r(w*.28),by=h-Math.max(1,r(H*.2)),z=v.front(bx,by,u.c);if(z!==null)v.box(bx,by,z+1,2,2,1,white)
  }
  return
 }
 if(/^(arm[LR]?|coatP|skirtP)$/.test(n)){
  const cuff=l+Math.max(1,r(H*.22));tint((i,j)=>j>=cuff,u.c);
  if(/^arm/.test(n))band(cuff,u.k==='suit'?white:lime,Math.max(1,r(H*.07)));return
 }
 if(/^leg[LR]$/.test(n)){tint((i,j)=>j>l+Math.max(1,r(H*.2)),dark);if(u.k!=='suit')band(l+r(H*.45),lime,Math.max(1,r(H*.08)));return}
 if(/^wingP/.test(n)){
  const s=A>-a?1:-1,e=r(w*.42);tint(i=>i*s<=e,u.c);tint(i=>i*s>e&&i*s<=e+Math.max(1,r(w*.07)),white);return
 }
 if(n==='head'&&u.k!=='suit'&&b.plan==='human'){
  // hard hat over the scalp: crown, brim and a badge
  const c=u.k==='fire'?0xd8402c:0x6f8a4a,z=r((q+f)/2),W=7,y=b.kind==='brute'?h-3:h-2;
  if(b.kind==='goblin'){tint((i,j,d)=>j>=h-5&&(Math.abs(i-mid)>4||d<z-4||d>z+4||j>=h-3),shade(c,.8))}   // its own wide brim becomes the helmet's
  v.ell(mid-4,y-1,z-5,9,1,11,shade(c,.8)).ell(mid-3,y,z-4,W,4,8,c).box(mid,y+3,z-3,1,1,6,lime).box(mid-1,y,z+4,3,2,1,lime)
 }
}

function PART(b,j,vox,pivot,name){if(!vox.m.size)return null;if(!build13(b,j,vox,pivot,name)){if(!(b.office&&(b.office==='dragon'?(b.clean?drake5:previous5.drake5)(b,vox,name,pivot):(b.clean?officePart:previous5.officePart)(b,vox,name,pivot))))carvePart(b,vox,name);
 if(b.anatomy)shape6(b,j,vox,pivot,name);if(b.shift&&!carve9(b,j,vox,pivot,name)){cut8(b,j,vox,pivot,name);if(b.art11){finish11(b,j,vox,pivot,name);monsterPart12(b,j,vox,pivot,name)}}}
 costume20(b,vox,name);if(b.s.shift8?.work)work21(b,vox,name);const quiet=b.clean||b.anatomy;
 const fit8=pivot.fit9||align8(b,name,pivot);const {geo,surf}=voxelGeometry(vox,pivot,partSalt++,quiet,b.plan==='slime'||name==='head'?'head':name==='pad'||b.s.parts.outfit==='armor'?'armor':/^(torso|arm|leg|cape|coat)/.test(name||'')?'cloth':'organic');geo.userData.clean=quiet;const m=new T.Mesh(geo,b.mat);if(fit8)m.scale.fromArray(fit8);m.userData.j=1;m.userData.surf=surf;m.name=name||'part';j.add(m);b.parts.push(m);if(name)b.p[name]=m;return m;}
/* ================= part library: faces, heads, hair, headwear, tails, wings, items ================= */
/* A head "info" tells the decorators where things go: top row, side columns, the face plane (f),
   eye row (ey), eye columns (xl, xr), mouth row (my) and mouth front (mz). */
function topBox(v,top){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const [x,y,z] of v.m.values())if(y>=top-1){x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);}return {x0,x1,z0,z1};}
const isBright=c=>lum(c)>.42;

/* feature sizes (horns, ears, eyes, mouth): each cube becomes about s x s cubes, measured out from an
   anchor edge so the feature stays attached; A = anchor edges (x may be a function of the cube's x),
   K = which axes grow, B = optional [x0,x1,yMax] limits */
let FSZ=null;
function szv(v,s,A,K,B){
 if(!s||Math.abs(s-1)<.01)return v;
 const span=(q,a,k)=>{if(!k)return [q,q];const lo=a+(q-a)*s,hi=a+(q+1-a)*s;if(s<1){const c=Math.floor(lo+1e-6);return [c,c];}const c0=Math.round(lo);return [c0,Math.max(c0,Math.round(hi)-1)];};
 const P={m:v.m,has:(x,y,z)=>v.has(x,y,z),set(x,y,z,c){
  const ax=typeof A[0]==='function'?A[0](x):A[0];let [x0,x1]=span(x,ax,K[0]),[y0,y1]=span(y,A[1],K[1]);const [z0,z1]=span(z,A[2],K[2]);
  if(B){x0=Math.max(x0,B[0]);x1=Math.min(x1,B[1]);y1=Math.min(y1,B[2]);}
  for(let i=x0;i<=x1;i++)for(let j=y0;j<=y1;j++)for(let k=z0;k<=z1;k++)v.set(i,j,k,c);
  return P;}};
 return P;
}
const fsz=k=>(FSZ&&FSZ[k])||1;
/* eyes: style auto | big | one | three | four | many | none ; glow when the eye color is bright */
function eyesOn(v,h,style,col){
 if(style==='none')return;
 const e=isBright(col)?glow(col):hx(col),f=h.f,ey=h.ey,xl=h.xl,xr=h.xr,cx=Math.floor((h.x0+h.x1)/2),W=h.x1-h.x0+1;
 {const mid=(xl+xr)/2;v=szv(v,fsz('eyes'),[style==='one'?cx:(x=>x<=mid?xl+1:xr),ey,f],[1,1,0],[h.x0,h.x1,h.top]);}
 const put=(x,y)=>{if(v.has(x,y,f))v.set(x,y,f,e);else v.set(x,y,f,e);};
 if(style==='one'){
  if(W>=6){for(let x=cx-1;x<=cx+1;x++)for(let y=ey-1;y<=ey+1;y++)v.set(x,y,f,M.white);v.set(cx,ey,f,e);v.set(cx,ey,f+1,e);}
  else{v.set(cx,ey,f,M.white);v.set(cx,ey,f+1,e);}
  return;
 }
 put(xl,ey);put(xr,ey);
 if(style==='big'){put(xl,ey+1);put(xr,ey+1);if(xr-xl>3){put(xl+1,ey+1);put(xr-1,ey+1);put(xl+1,ey);put(xr-1,ey);}v.set(xl,ey+1,f,M.white);v.set(xr,ey+1,f,M.white);}
 if(style==='three')put(cx,ey+2<=h.top?ey+2:ey+1);
 if(style==='four'){put(xl,ey+2);put(xr,ey+2);}
 if(style==='many'){put(xl,ey+2);put(xr,ey+2);if(xl-1>=h.x0){put(xl-1,ey+1);put(xr+1,ey+1);}else{put(cx,ey+1);}}
}
/* mouth: auto | none | fangs | tusks | beak | grin | teeth */
function mouthOn(v,h,type,c){
 const my=h.my,mz=h.mz==null?h.f:h.mz,cx0=Math.floor((h.x0+h.x1)/2),cx1=Math.ceil((h.x0+h.x1)/2);
 v=szv(v,fsz('mouth'),[x=>x<=cx0?cx0+1:cx1,my,mz+1],[1,1,1],[h.x0,h.x1,h.top]);
 if(type==='fangs'){v.set(cx0-1,my-1,mz,M.teeth);v.set(cx1+1,my-1,mz,M.teeth);v.set(cx0,my,mz,M.dark);v.set(cx1,my,mz,M.dark);}
 else if(type==='tusks'){const a=Math.max(h.x0,cx0-2),b=Math.min(h.x1,cx1+2);for(const x of [a,b]){v.set(x,my,mz+1,M.bone);v.set(x,my+1,mz+1,M.bone);v.set(x,my+2,mz+1,M.bone2);}}
 else if(type==='beak'){for(let x=cx0;x<=cx1;x++){v.set(x,my,mz+1,M.straw);v.set(x,my,mz+2,M.straw2);v.set(x,my-1,mz+1,M.straw2);}}
 else if(type==='grin'){for(let x=cx0-1;x<=cx1+1;x++)v.set(x,my,mz,M.dark);v.set(cx0-2,my+1,mz,M.dark);v.set(cx1+2,my+1,mz,M.dark);}
 else if(type==='teeth'){for(let x=h.x0+1;x<=h.x1-1;x++){v.set(x,my,mz,(x%2)?M.teeth:M.dark);}}
}
/* ears: pointed | up | long | round | droopy | big | fin */
function earsOn(v,h,type,col,inner){
 const top=h.top,y=h.ey,zc=h.ez==null?Math.floor((h.z0+h.z1)/2):h.ez,x0=h.x0,x1=h.x1;
 inner=inner==null?shade(col,.8):inner;const v0=v,es=fsz('ears'),onTop=type==='long'||type==='up'||type==='round'||type==='big';
 for(const sg of [-1,1]){const xb=sg<0?x0:x1;
  v=szv(v0,es,onTop?[sg<0?x0+1:x1,top+1,zc]:[sg<0?x0:x1+1,y,zc],[1,1,1]);
  if(type==='pointed'){v.set(xb+sg,y,zc,col).set(xb+sg,y+1,zc,col).set(xb+sg*2,y+1,zc-1,col).set(xb+sg*2,y+2,zc-1,col);}
  else if(type==='long'){const xe=sg<0?x0+1:x1-1;for(let k=1;k<=Math.max(4,R((x1-x0)*.9));k++){v.set(xe,top+k,zc,col);v.set(xe-sg,top+k,zc,k>1?inner:col);}}
  else if(type==='wide'){for(let k=1;k<=4;k++){v.set(xb+sg*k,y+(k>>1),zc,col);if(k<=2)v.set(xb+sg*k,y-1+(k>>1),zc,inner);}v.set(xb+sg,y,zc-1,col);}
  else if(type==='up'){const xe=sg<0?x0:x1,big=x1-x0>=6;v.set(xe,top+1,zc,col).set(xe-sg,top+1,zc,inner).set(xe,top+1,zc-1,col).set(xe,top+2,zc,col);if(big)v.set(xe-sg,top+1,zc-1,col).set(xe-sg*2,top+1,zc,col).set(xe-sg,top+2,zc,col).set(xe,top+3,zc,col);}
  else if(type==='round'){const xe=sg<0?x0:x1;v.set(xe,top+1,zc,col).set(xe-sg,top+1,zc,col).set(xe,top+1,zc-1,col).set(xe-sg,top+1,zc-1,col);}
  else if(type==='droopy'){for(let k=0;k<3;k++)v.set(xb+sg,y+1-k,zc,col).set(xb+sg,y+1-k,zc-1,col);}
  else if(type==='big'){const xe=sg<0?x0:x1;for(let k=1;k<=3;k++)for(let w=0;w<=3-k;w++){v.set(xe-sg*w+sg,top+k,zc,w===1&&k<3?inner:col);}}
  else if(type==='fin'){for(let k=0;k<3;k++)v.set(xb+sg,y+k-1,zc-k,col).set(xb+sg*2,y+k,zc-k-1,col);}
 }
}
/* horns: nubs | ram | long | antlers | unicorn | devil */
function hornsOn(v,h,type){
 const top=h.top,x0=h.x0,x1=h.x1,zc=h.hz==null?Math.floor((h.z0+h.z1)/2)+1:h.hz,W=x1-x0+1,big=W>=8;
 const B=M.bone,B2=M.bone2;
 const v0=v,hs=fsz('horns');
 if(type==='unicorn'){const cx=Math.floor((x0+x1)/2),z=Math.min(h.f,zc+1);v=szv(v0,hs,[cx,top+1,z],[1,1,1]);for(let k=1;k<=(big?6:4);k++){v.set(cx,top+k,z+(k>2?1:0),k%2?B:M.gold);}return;}
 for(const sg of [-1,1]){const xb=sg<0?x0:x1,xi=sg<0?x0+1:x1-1;
  v=szv(v0,hs,[sg<0?x0:x1+1,top+1,zc],[1,1,1]);
  let pts;
  if(type==='nubs')pts=[[xi,top+1,zc]];
  else if(type==='ram')pts=[[xb,top,zc],[xb+sg,top+1,zc],[xb+sg,top+1,zc-1],[xb+sg*2,top,zc-1],[xb+sg*2,top-1,zc],[xb+sg*2,top-2,zc+1],[xb+sg,top-2,zc+1]];
  else if(type==='long'){pts=[[xb+sg,top-1,zc],[xb+sg*2,top-1,zc],[xb+sg*3,top,zc],[xb+sg*3,top+1,zc]];if(big)pts.push([xb+sg*4,top+1,zc],[xb+sg*4,top+2,zc],[xb+sg*4,top+3,zc]);else pts.push([xb+sg*3,top+2,zc]);}
  else if(type==='antlers'){const H=big?7:5;pts=[];for(let k=1;k<=H;k++)pts.push([xi+sg*Math.floor(k/2),top+k,zc-(k>H-2?1:0)]);pts.push([xi+sg*2,top+3,zc+1],[xi+sg*2,top+4,zc+1],[xi,top+H-1,zc+1],[xi+sg*(Math.floor(H/2)+1),top+H,zc]);}
  else if(type==='devil')pts=[[xi,top+1,zc],[xi+sg,top+2,zc],[xi+sg,top+3,zc-1]];
  else pts=[];
  pts.forEach(([x,y,z],i)=>v.set(x,y,z,i>=pts.length-2&&type!=='antlers'?B2:(type==='antlers'?M.wood:B)));
 }
}
/* headwear fits any head: it reads the head's own top cubes */
const HAT_HIDES={hood:'all',knight:'all',helm:'top',horned:'top',mining:'top',chef:'top',tophat:'top',wizard:'top',straw:'top',cap:'top',crown:'none',bandana:'none',flower:'none',circlet:'none',pot:'top',feather:'top'};
function headgearOn(v,h,type,c){
 if(!type||type==='none')return;
 let top=h.top;const tb=topBox(v,top);let {x0,x1,z0,z1}=tb;const cx0=Math.floor((x0+x1)/2),cx1=Math.ceil((x0+x1)/2);
 if(['wizard','tophat','chef','feather','crown','helm','horned','knight'].includes(type)){
 let m=cx0,z=Math.floor((z0+z1)/2),r=Math.max(2,Math.ceil((x1-x0)/2)),dark=0x262334,gold=0xe7aa43,red=0xa42b28;
 if(type==='feather'||type==='chef'){
  const dye=type==='chef'?0xf8ebd6:c.trim;
  v.box(x0-1,top-1,z0-1,x1-x0+3,2,z1-z0+3,dye).box(x1,top-1,z0-2,2,2,2,dye).box(x1+1,top-3,z0-3,1,3,1,dye);
  if(type==='chef')v.box(x0,top+1,z0,x1-x0+1,1,z1-z0+1,dye)
 }else if(type==='wizard'||type==='tophat'){
  v.box(x0-1,top,z0,x1-x0+3,2,z1-z0+1,dark).box(m-1,top+2,z-1,3,3,3,dark).box(m-1,top+5,z-2,3,2,2,dark).set(m,top+1,z1,gold);
  if(type==='tophat')v.box(m,top+4,z-5,1,1,4,dark)
 }else{
  for(let j=0;j<=r;j++)v.ell(m-r-1+j,top-1+j,z-r-1+j,(r-j)*2+3,1,(r-j)*2+3,j===0?red:dark);
  if(type!=='helm')for(let d of [-1,1])for(let i=0;i<=r;i++)v.box(m+d*i,top+i,z+r,1,2,1,type==='horned'?0xffebca:gold)
 }return
}

 const shell=(yFrom,col,trim,skipFace)=>{const add=new Map();
  for(const [x,y,z] of v.list()){if(y<yFrom)continue;
   for(let dx=-1;dx<=1;dx++)for(let dy=0;dy<=1;dy++)for(let dz=-1;dz<=1;dz++){
    if(!dx&&!dy&&!dz)continue;const nx=x+dx,ny=y+dy,nz=z+dz;if(v.has(nx,ny,nz))continue;
    if(skipFace&&ny<=h.ey+1&&nz>h.f-1)continue;
    add.set(K(nx,ny,nz),[nx,ny,nz]);}}
  for(const [x,y,z] of add.values())v.set(x,y,z,y===yFrom&&trim!=null?trim:col);
  return {top:top+1,x0:x0-1,x1:x1+1,z0:z0-1,z1:z1+1};};
 if(type==='helm'||type==='horned'||type==='mining'||type==='knight'){
  const y0=type==='knight'?h.y0+1:h.y0+Math.floor((top-h.y0+1)*.45);
  const s=shell(y0,M.steel,type==='mining'?c.trim:shade(M.steel,.82),type!=='knight');
  if(type==='knight'){for(let x=h.x0;x<=h.x1;x++)v.set(x,h.ey,h.f+1,M.iron);for(let x=cx0;x<=cx1;x++)for(let k=1;k<=3;k++)v.set(x,s.top+k,z0+1+Math.max(0,k-1),c.trim);}
  if(type==='horned')hornsOn(v,{top:s.top-1,x0:s.x0+1,x1:s.x1-1,z0,z1,f:h.f},'long');
  if(type==='mining'){for(let x=cx0;x<=cx1;x++){v.set(x,s.top-1,s.z1+1,glow(0xfff1b0));v.set(x,s.top-1,s.z1,M.coal);}}
  if(type==='helm')for(let x=cx0;x<=cx1;x++)for(let z=z0;z<=z1;z++)v.set(x,s.top,z,c.trim);
  return;
 }
 if(type==='hood'){
  const col=c.second,s=shell(h.y0,col,null,true);
  for(let z=s.z0;z<=s.z1-2;z++)v.set(cx0,s.top,z,col);
  for(let x=s.x0;x<=s.x1;x++)v.set(x,h.y0-1,s.z0,col);
  return;
 }
 const by=top+1;
 if(type==='wizard'||type==='straw'||type==='tophat'||type==='cap'||type==='feather'){
  const col=type==='straw'?M.straw:type==='tophat'?M.coal:type==='wizard'?c.main:c.trim,band=type==='straw'?M.red:type==='tophat'?c.trim:shade(col,.62);
  if(type==='cap'){for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++)v.set(x,by,z,col);for(let x=x0+1;x<=x1-1;x++)for(let z=z0+1;z<=z1-1;z++)v.set(x,by+1,z,col);for(let x=x0;x<=x1;x++){v.set(x,by,z1+1,shade(col,.8));v.set(x,by,z1+2,shade(col,.8));}return;}
  const rim=type==='straw'?2:1;
  for(let x=x0-rim;x<=x1+rim;x++)for(let z=z0-rim;z<=z1+rim;z++)v.set(x,by,z,col);
  if(type==='tophat'){for(let k=1;k<=Math.max(4,R((x1-x0)*.8));k++)for(let x=x0+1;x<=x1-1;x++)for(let z=z0+1;z<=z1-1;z++)v.set(x,by+k,z,k===1?band:col);return;}
  if(type==='feather'){for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++)v.set(x,by+1,z,col);for(let k=0;k<4;k++)v.set(x1,by+1+k,z0+k,k%2?M.white:c.second);return;}
  const ib=(x1-x0+1)>=4?1:0,n=type==='straw'?2:5;
  for(let k=0;k<n;k++){const ax=x0+ib+k,bx=x1-ib-k,az=z0+ib+k,bz=z1-ib-k;if(ax>bx||az>bz)break;
   for(let x=ax;x<=bx;x++)for(let z=az;z<=bz;z++)v.set(x,by+1+k,z+(type==='wizard'&&k>2?-1:0),k===0?band:col);}
  if(type==='wizard'){const t=v.bounds();v.set(cx0,t.y1+1,z0,glow(c.trim));}
  return;
 }
 if(type==='crown'||type==='circlet'){
  const g=M.gold;
  for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){if(x===x0||x===x1||z===z0||z===z1){v.set(x,by,z,g);if(type==='crown'&&((x+z)%2===0))v.set(x,by+1,z,g);}}
  if(type==='crown'){for(const [x,z] of [[x0,z0],[x1,z0],[x0,z1],[x1,z1]])v.set(x,by+2,z,g);v.set(cx0,by,z1,glow(c.trim));v.set(cx0,by+1,z1,g);}
  else v.set(cx0,by,z1,glow(c.trim));
  if(type==='circlet')for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++)if(!(x===x0||x===x1||z===z0||z===z1))v.del(x,by,z);
  return;
 }
 if(type==='bandana'||type==='flower'){
  const yb=top;const add=[];
  for(const [x,y,z] of v.list())if(y===yb||y===yb-1){for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])if(!v.has(x+dx,y,z+dz))add.push([x+dx,y,z+dz]);}
  add.forEach(([x,y,z],i)=>{if(type==='flower'){if(y===yb&&i%2===0)v.set(x,y,z,[M.pink,M.white,M.straw,c.trim][i%4]);}else v.set(x,y,z,c.trim);});
  if(type==='bandana'){v.set(cx0,yb,z0-1,c.trim);v.set(cx0,yb-1,z0-2,c.trim);v.set(cx1,yb-2,z0-2,c.trim);for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++)v.set(x,top+1,z,c.trim);}
  return;
 }
 if(type==='chef'){for(let k=1;k<=4;k++)for(let x=x0-(k>2?1:0);x<=x1+(k>2?1:0);x++)for(let z=z0-(k>2?1:0);z<=z1+(k>2?1:0);z++)v.set(x,top+k,z,k===1?shade(M.white,.9):M.white);return;}
 if(type==='pot'){for(let k=1;k<=3;k++)for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++)if(k<3||x===x0||x===x1||z===z0||z===z1)v.set(x,top+k-(k===1?1:0)+ (k===1?0:0),z,M.iron);v.set(x1+1,top+2,cx0,M.iron);return;}
}

/* ---------- body surface decorations ---------- */
function hash3(x,y,z,s){let h=Math.imul(x*374761393+y*668265263+z*2147483647+(s|0)*1274126177,1)>>>0;h=Math.imul(h^(h>>>13),1274126177)>>>0;return ((h^(h>>>16))>>>0)/4294967296;}
function isTopSurface(v,x,y,z){return !v.has(x,y+1,z);}
/* pattern: spots | stripes | belly | patches */
function patternOn(v,type,col,opt){
 opt=opt||{};if(!type||type==='plain')return;const bb=v.bounds(),salt=opt.salt||7;
 for(const q of v.list()){const [x,y,z]=q;if(q[3]&GLOWBIT)continue;if(opt.only&&q[3]!==hx(opt.only))continue;
  const open=!v.has(x+1,y,z)||!v.has(x-1,y,z)||!v.has(x,y+1,z)||!v.has(x,y,z+1)||!v.has(x,y,z-1);if(!open)continue;
  if(type==='spots'){if(hash3(x>>1,y>>1,z>>1,salt)<.22&&y>bb.y0)q[3]=hx(col);}
  else if(type==='stripes'){const a=opt.axis==='y'?y:z;if(((a-bb[opt.axis==='y'?'y0':'z0'])%3)===1&&y>bb.y0)q[3]=hx(col);}
  else if(type==='belly'){if(y<=bb.y0+Math.max(0,R((bb.y1-bb.y0)*.3)))q[3]=hx(col);}
  else if(type==='patches'){if(hash3(x>>2,y>>2,z>>2,salt)<.3)q[3]=hx(col);}
 }
}
/* spikes: ridge along the top middle, or spiky all over */
function spikesOn(v,type,col,opt){
 if(!type||type==='none')return;opt=opt||{};const bb=v.bounds(),cx=Math.floor((bb.x0+bb.x1)/2);
 const zf=opt.zMax==null?bb.z1:opt.zMax,zb=opt.zMin==null?bb.z0:opt.zMin;
 if(type==='ridge'){for(let z=zb;z<=zf;z++){let t=-1e9;for(let y=bb.y1;y>=bb.y0;y--)if(v.has(cx,y,z)){t=y;break;}if(t<-1e8)continue;if((z-zb)%2===0){v.set(cx,t+1,z,col);if((z-zb)%4===0)v.set(cx,t+2,z,col);}}return;}
 if(type==='spiky'){const add=[];for(const [x,y,z] of v.list()){if(y<bb.y0+1)continue;
  for(const [dx,dy,dz] of [[0,1,0],[1,0,0],[-1,0,0],[0,0,-1],[0,0,1]]){if(v.has(x+dx,y+dy,z+dz))continue;if(opt.noFront&&dz===1)continue;if(hash3(x,y,z,dx*3+dz*5+dy*7)<.09)add.push([x+dx,y+dy,z+dz,x+2*dx,y+2*dy,z+2*dz]);}}
  for(const [a,b,c2,d,e,f] of add){v.set(a,b,c2,col);v.set(d,e,f,shade(col,1.25));}}
}

/* ---------- tails grow along -z from the pivot ---------- */
/* style: thin | thick | fluffy | club | spiked | fin | stinger | puff | feathers | short */
function tailVox(style,len,th,col,tip){
 const v=new Vox();tip=tip==null?col:tip;
 if(style==='puff'){v.box(0,0,-1,2,2,2,tip);v.set(0,2,-1,tip);return v;}
 if(style==='feathers'){for(let i=0;i<len;i++){const w=1+Math.floor(i/2);for(let x=-w+1;x<w+1;x++)v.set(x,R(i*.6),-i,i>=len-1?tip:col);}return v;}
 if(style==='fin'){for(let i=0;i<len;i++){const hgt=i<len-2?Math.max(1,th-Math.floor(i/2)):th+1+(i-len+2)*2;for(let y=-Math.floor(hgt/2);y<=Math.floor(hgt/2);y++)v.set(0,y,-i,i>=len-2?tip:col);}return v;}
 if(style==='short')len=Math.max(2,Math.ceil(len/3));
 let y=0,z=0;const up=style==='stinger'?2.6:style==='fluffy'?0.9:1.25;
 for(let i=0;i<len;i++){
  const a=(i/Math.max(1,len-1))*up,last=i>=len-1;let t=th;
  if(style==='thin')t=i<len*.4?Math.max(1,th-1):1;
  else if(style==='fluffy')t=th+(i>len*.3&&i<len-1?1:0);
  else if(style==='thick')t=Math.max(1,th-Math.floor(i*th/len));
  const yy=R(y),zz=R(z),o=Math.floor(t/2);
  v.box(-o,yy-o,zz-(t-1),t,t,t,last?tip:col);
  if(style==='spiked'&&i%2===1)v.set(0,yy+o+1,zz,M.bone);
  y+=Math.sin(a);z-=Math.cos(a);
 }
 const yy=R(y),zz=R(z);
 if(style==='club')v.box(-1,yy-1,zz-1,3,3,3,tip);
 if(style==='stinger'){v.set(0,yy,zz,tip).set(0,yy,zz+1,tip).set(0,yy-1,zz+2,M.dark);}
 return v;
}

/* ---------- wings grow along +x from the root; mirrored by the joint ---------- */
function wingVox(type,L,H,edge,mem){
 const v=new Vox();
 if(type==='feather'){
  for(let x=0;x<L;x++){const len=Math.max(2,R(H*(1-.35*x/Math.max(1,L-1))));const top=Math.floor(x*.35);
   for(let k=0;k<len+(x>L*.5?1:0);k++)v.set(x,top-k,0,k===0?edge:(k>=len-1?shade(mem,.78):mem));}
  return v;
 }
 if(type==='bug'){
  const g=mem;for(let x=0;x<L;x++){const t=(x+.5)/L,hh=Math.max(1,R(H*Math.sin(PI*Math.min(1,t*1.05))));for(let k=0;k<hh;k++)v.set(x,Math.floor(hh/2)-k,0,(k===0||k===hh-1||x===L-1)?edge:g);}
  return v;
 }
 for(let x=0;x<L;x++){const top=Math.floor(x*.55);const len=Math.max(1,R(H-(H-1)*x/Math.max(1,L-1)));
  for(let k=0;k<len;k++){if(k===len-1&&len>2&&x%3===2)continue;v.set(x,top-k,0,k===0||x%3===0?edge:mem);}}
 return v;
}
function addWings(b,parent,ax,ay,az,type,span,h,edge,mem){
 b.wings=b.wings||[];
 for(const sd of [1,-1]){
  const w=J(b,parent,sd*ax,ay,az,sd>0?'wingL':'wingR');w.rotation.order='YZX';const sw=type==='bug'?.45:.85;w.rotation.y=sd>0?sw:PI-sw;w.rotation.z=type==='bug'?.45:.3;if(type!=='bug')w.rotation.x=sd*.6;
  PART(b,w,wingVox(type,span,h,edge,mem),[0,.5,.5],sd>0?'wingPL':'wingPR');b.wings.push({j:w,side:sd});
 }
}

/* ---------- things held in a hand: the hand is at the origin, +z is forward, +y is up ---------- */
const ITEMS={};
function itemVox(type,c){
 const v=new Vox(),W=M.wood,W2=M.wood2,S=M.steel,S2=M.steel2;
 switch(type){
  case 'sword':v.box(0,0,-1,1,1,3,W2);for(let x=-1;x<=1;x++)v.set(x,0,2,c.trim);for(let z=3;z<=10;z++)v.set(0,0,z,z===10?S2:S);v.set(0,1,4,S).set(0,1,5,S);return v;
  case 'dagger':v.box(0,0,-1,1,1,2,W2);v.set(-1,0,1,c.trim).set(1,0,1,c.trim);for(let z=2;z<=5;z++)v.set(0,0,z,S);return v;
  case 'axe':for(let z=-1;z<=8;z++)v.set(0,0,z,W);for(let y=-2;y<=2;y++)for(let z=6;z<=8;z++)v.set(0,y,z,y===-2||y===2?S2:S);v.del(0,2,6).del(0,-2,6);return v;
  case 'hammer':for(let z=-1;z<=8;z++)v.set(0,0,z,W);v.box(-1,-2,7,3,5,3,S2);v.box(-1,-1,7,3,3,3,S);return v;
  case 'club':for(let z=-1;z<=4;z++)v.set(0,0,z,W);v.box(-1,-1,5,3,3,4,W);v.set(0,2,7,W2).set(-2,0,6,W2).set(2,1,7,W2);return v;
  case 'pickaxe':for(let z=-1;z<=8;z++)v.set(0,0,z,W);for(let y=-3;y<=3;y++)v.set(0,y,8,S);v.set(0,-3,7,S2).set(0,3,7,S2);return v;
  case 'shovel':for(let z=-1;z<=8;z++)v.set(0,0,z,W);v.box(-1,0,9,3,1,3,S);v.set(0,0,12,S2);return v;
  case 'spear':for(let y=-6;y<=10;y++)v.set(0,y,1,W);v.set(0,11,1,S).set(0,12,1,S).set(0,13,1,S2).set(-1,11,1,S).set(1,11,1,S);return v;
  case 'staff':for(let y=-6;y<=9;y++)v.set(0,y,1,W);v.box(-1,10,0,3,1,3,W2);v.set(0,11,1,glow(c.trim)).set(0,12,1,glow(c.trim)).set(-1,11,1,glow(shade(c.trim,.8))).set(1,11,1,glow(shade(c.trim,.8)));return v;
  case 'wand':for(let z=0;z<=4;z++)v.set(0,0,z,W2);v.set(0,0,5,glow(c.trim)).set(0,1,5,glow(0xffffff));return v;
  case 'pitchfork':for(let y=-6;y<=8;y++)v.set(0,y,1,W);for(let x=-2;x<=2;x++)v.set(x,9,1,S2);for(const x of [-2,0,2])for(let y=10;y<=12;y++)v.set(x,y,1,S);return v;
  case 'scythe':for(let y=-6;y<=9;y++)v.set(0,y,1,W);for(let z=2;z<=8;z++)v.set(0,10-Math.floor((z-2)/3),z,S);v.set(0,9,8,S2);return v;
  case 'torch':for(let y=-1;y<=4;y++)v.set(0,y,1,W);v.set(0,5,1,glow(M.flame)).set(0,6,1,glow(M.flame2)).set(0,5,0,glow(M.flame2));return v;
  case 'lantern':v.set(0,-1,1,M.iron);v.box(-1,-5,0,3,4,3,M.iron);v.set(0,-3,1,glow(0xffd86b)).set(0,-4,1,glow(0xffd86b)).set(0,-3,2,glow(0xffd86b)).set(0,-4,2,glow(0xffd86b));return v;
  case 'rod':for(let k=0;k<=12;k++)v.set(0,R(k*.8),R(k*.6)+1,k<3?W2:W);v.set(0,9,9,M.linen);for(let y=1;y<=8;y++)v.set(0,y,9,M.linen);v.set(0,0,9,M.red);return v;
  case 'bow':for(let y=-6;y<=6;y++){const z=R(3-Math.abs(y)*.45);v.set(0,y,z+1,W);v.set(0,y,1-0,M.linen);}v.set(0,0,2,W2);return v;
  case 'book':v.box(-1,-2,0,3,4,1,c.second);v.box(-1,-2,1,3,4,1,M.linen);v.set(0,0,0,c.trim);return v;
  case 'sack':v.ell(-2,-6,-1,4,5,4,M.straw2);v.set(0,-1,1,M.wood2).set(0,0,1,M.wood2);return v;
  case 'mug':v.box(-1,-3,0,2,3,2,M.wood);v.box(-1,0,0,2,1,2,M.white);v.set(1,-2,0,M.wood2);return v;
  case 'shield':for(let y=-3;y<=3;y++)for(let z=-2;z<=2;z++){if(y===-3&&Math.abs(z)>0)continue;if(y===-2&&Math.abs(z)>1)continue;v.set(1,y,z,(Math.abs(z)===2||y===3)?c.trim:c.main);}v.set(2,0,0,c.trim).set(2,1,0,c.trim);return v;
  case 'round':for(let y=-3;y<=3;y++)for(let z=-3;z<=3;z++){const d=y*y+z*z;if(d>11)continue;v.set(1,y,z,d>6?M.wood2:(Math.abs(y)<=0||Math.abs(z)<=0?M.wood:c.main));}v.set(2,0,0,S);return v;
  case 'tower':for(let y=-4;y<=4;y++)for(let z=-3;z<=3;z++)v.set(1,y,z,(Math.abs(z)===3||y===4||y===-4)?c.trim:c.main);for(let y=-3;y<=3;y++)v.set(2,y,0,shade(c.trim,1.1));return v;
 }
 return v;
}
const MAIN_UP={spear:1,staff:1,pitchfork:1,scythe:1,torch:1,bow:1,lantern:1};

/* ---------- things on the back: the root is the middle of the upper back, -z is backward ---------- */
function backVox(type,c,W,H){
 const v=new Vox();
 if(type==='cape'){const w=Math.max(4,W),h=H;for(let y=0;y<h;y++){const ww=w+(y>h*.5?1:0);for(let x=0;x<ww;x++)v.set(x-Math.floor(ww/2),-y,-(y>h*.6?1:0),y===0?c.trim:(y===h-1?shade(c.main,.8):c.main));}return v;}
 if(type==='backpack'){const w=Math.max(3,W-2);v.box(-Math.floor(w/2),-5,-3,w,5,3,M.wood);v.box(-Math.floor(w/2),-2,-4,w,2,1,M.wood2);v.box(-Math.floor(w/2),0,-3,w,2,3,M.linen);v.set(0,-3,-4,c.trim);return v;}
 if(type==='quiver'){for(let k=0;k<7;k++){v.set(k-3,-k,-2,M.wood2);v.set(k-3,-k,-3,M.wood2);}for(let k=0;k<3;k++)v.set(-4-k,2+k,-2,k===2?M.white:M.steel2).set(-3-k,2+k,-3,k===2?M.red:M.steel2);return v;}
 if(type==='sheath'){for(let k=0;k<8;k++)v.set(k-4,-k,-2,M.wood2);v.set(-5,1,-2,c.trim).set(-6,2,-2,M.wood2).set(-4,2,-2,c.trim);return v;}
 if(type==='barrel'){v.box(-2,-6,-5,5,6,4,M.wood);for(let x=-2;x<=2;x++)for(const y of [-5,-1])v.set(x,y,-6+1,M.iron);return v;}
 return v;
}
/* ================= body plans, part 1: shared helpers, people and golems ================= */
const D=(v,lo)=>Math.max(lo,R(v));
const leather=c=>mixc(shade(c.second,.6),0x2a1d16,.55);

/* hair styles paint onto a cube head (0..Hs-1). hide: none | top (a hat sits on top) | all (hood, closed helm) */
function hairOn(v,Hs,style,col,hide,skin){
 if(!style||style==='none'||hide==='all')return;
 const f=Hs-1,mid=Math.floor(Hs/2);
 const cap=()=>{for(let x=0;x<Hs;x++)for(let z=0;z<Hs;z++)v.set(x,Hs-1,z,col);
  for(let x=0;x<Hs;x++)for(let y=mid-1;y<Hs;y++)v.set(x,y,0,col);
  for(let z=0;z<Hs-1;z++)for(let y=Hs-2;y<Hs;y++){v.set(0,y,z,col);v.set(Hs-1,y,z,col);}};
 if(style==='bald'){for(let z=0;z<Hs-1;z++)for(let y=mid;y<Hs-1;y++){v.set(0,y,z,col);v.set(Hs-1,y,z,col);}for(let x=0;x<Hs;x++)for(let y=mid;y<Hs-1;y++)v.set(x,y,0,col);return;}
 if(style==='mohawk'){for(let z=0;z<Hs;z++){const x0=mid-1;v.set(x0,Hs-1,z,col).set(x0+1,Hs-1,z,col);if(hide==='none'){v.set(x0,Hs,z,col).set(x0+1,Hs,z,col);if(z>0&&z<Hs-1&&z%2)v.set(x0,Hs+1,z,col).set(x0+1,Hs+1,z,col);}}for(let y=mid;y<Hs;y++)v.set(mid-1,y,0,col).set(mid,y,0,col);return;}
 if(style==='curly'){const add=[];for(const [x,y,z] of v.list()){if(y<mid-1)continue;for(const [dx,dy,dz] of [[1,0,0],[-1,0,0],[0,1,0],[0,0,-1],[0,0,1]]){const nx=x+dx,ny=y+dy,nz=z+dz;if(v.has(nx,ny,nz))continue;if(nz>=f&&ny<Hs-1)continue;if(dy===1&&hide!=='none')continue;add.push([nx,ny,nz]);}}cap();for(const [x,y,z] of add)v.set(x,y,z,col);return;}
 cap();
 if(style==='long'){for(let z=0;z<Hs-2;z++)for(let y=1;y<Hs;y++){v.set(0,y,z,col);v.set(Hs-1,y,z,col);}for(let x=0;x<Hs;x++)for(let y=-2;y<Hs-1;y++)v.set(x,y,-1,col);}
 if(style==='spiky'&&hide==='none'){for(let x=0;x<Hs;x++)for(let z=1;z<Hs;z+=2){if((x+z)%2===0)v.set(x,Hs,z,col);if((x+z)%4===0&&x>0&&x<Hs-1)v.set(x,Hs+1,z-1,col);}v.set(mid,Hs-1,Hs,col).set(mid-1,Hs-2,Hs,col);}
 if(style==='bun'&&hide==='none')v.box(mid-1,Hs,0,2,2,2,col);
 if(style==='bun'&&hide!=='none')v.box(mid-1,Hs-3,-2,2,2,2,col);
 if(style==='ponytail'){v.box(mid-1,Hs-2,-1,2,2,1,col);for(let y=Hs-3;y>=0;y--)v.set(mid-1+(y%2),y,-2,col).set(mid-1+((y+1)%2),y,-2,col);}
 if(style==='braids'){for(const x of [-1,Hs])for(let y=Hs-2;y>=-2;y--)v.set(x,y,mid-1,y===-1?shade(col,1.3):col);}
}
function beardOn(v,Hs,type,col,h,skin){
 if(!type||type==='none')return;const f=h.f,ey=h.ey;
 if(type==='stubble'){const s=mixc(skin,col,.45);for(let x=1;x<Hs-1;x++)for(let y=0;y<Math.max(1,ey-1);y++)if(!(y===h.my&&x>h.xl&&x<h.xr))v.set(x,y,f,s);return;}
 if(type==='mustache'){const y=Math.max(1,ey-2);for(let x=h.xl;x<=h.xr;x++)v.set(x,y,f,col);v.set(h.xl,y-1,f,col).set(h.xr,y-1,f,col);return;}
 for(let x=0;x<Hs;x++)for(let y=0;y<=Math.max(0,ey-2);y++)v.set(x,y,f,col);
 for(let y=0;y<ey;y++)for(let z=f-2;z<=f;z++){v.set(0,y,z,col);v.set(Hs-1,y,z,col);}
 for(let x=1;x<Hs-1;x++)v.set(x,-1,f,col).set(x,-1,f-1,col);
 v.set(h.xl+1,Math.max(1,ey-2),f+1,col);v.set(h.xr-1,Math.max(1,ey-2),f+1,col);
 if(type==='long'){for(let k=2;k<=5;k++){const w=Math.max(1,Hs-2-Math.floor(k/2)*2),x0=Math.floor((Hs-w)/2);for(let x=x0;x<x0+w;x++)v.set(x,-k,f,col);}}
}
function faceOn(v,h,type,c){
 if(!type||type==='none')return;const f=h.f,ey=h.ey;
 if(type==='glasses'){v.set(h.xl,ey,f+1,glow(M.glass)).set(h.xr,ey,f+1,glow(M.glass));for(let x=h.xl+1;x<h.xr;x++)v.set(x,ey,f+1,M.coal);v.set(h.x0,ey,f,M.coal).set(h.x1,ey,f,M.coal);}
 else if(type==='eyepatch'){v.set(h.xr,ey,f,M.coal);for(let x=h.x0;x<=h.x1;x++)v.paint(x,ey+1,f,M.coal);for(let z=h.z0;z<f;z++){v.paint(h.x0,ey+1,z,M.coal);v.paint(h.x1,ey+1,z,M.coal);}}
 else if(type==='mask'){for(let x=h.x0;x<=h.x1;x++)for(let y=h.y0;y<ey;y++)v.set(x,y,f,c.second);for(let z=f-2;z<f;z++)for(let y=h.y0;y<ey;y++){v.paint(h.x0,y,z,c.second);v.paint(h.x1,y,z,c.second);}}
 else if(type==='scar'){for(let k=0;k<3;k++)v.set(h.xl-1+k,ey+1-k,f,M.red);}
 else if(type==='warpaint'){for(let x=h.x0;x<=h.x1;x++)v.paint(x,ey-1,f,c.trim);}
}

/* outfit painting on torso, arms and legs */
function dressTorso(v,Wt,Ht,Dt,o,c,skin){
 const main=c.main,belt=leather(c),buckle=c.trim,mid0=Math.floor((Wt-1)/2),mid1=Math.ceil((Wt-1)/2);
 if(o==='bare'){for(const q of v.list())q[3]=hx(skin);}
 else if(o==='armor'){for(const q of v.list())q[3]=hx(M.steel);for(let x=0;x<Wt;x++)for(let z=0;z<Dt;z++)v.paint(x,Ht-1,z,shade(M.steel,.85));for(let y=2;y<Ht-1;y++)for(let x=mid0-(Wt>6?1:0);x<=mid1+(Wt>6?1:0);x++){v.paint(x,y,Dt-1,main);v.paint(x,y,0,main);}}
 else if(o==='vest'){for(const q of v.list())q[3]=hx(M.linen);for(const q of v.list()){const [x,y,z]=q;if(z<Dt-1||x<mid0-1||x>mid1+1)q[3]=hx(main);}}
 else for(const q of v.list())q[3]=hx(main);
 if(o==='robe')for(let y=0;y<Ht;y++){v.paint(mid0,y,Dt-1,c.trim);v.paint(mid1,y,Dt-1,c.trim);}
 if(o==='coat')for(let y=1;y<Ht-1;y+=2)v.paint(mid0,y,Dt-1,c.trim);
 if(o==='coat'||o==='robe')for(let x=0;x<Wt;x++)v.paint(x,Ht-1,Dt-1,shade(main,.8));
 if(o==='apron')for(let y=0;y<Ht-2;y++)for(let x=1;x<Wt-1;x++)v.paint(x,y,Dt-1,c.trim);
 if(o==='apron'){v.paint(1,Ht-2,Dt-1,c.trim);v.paint(Wt-2,Ht-2,Dt-1,c.trim);v.paint(1,Ht-1,Dt-1,c.trim);v.paint(Wt-2,Ht-1,Dt-1,c.trim);}
 if(o==='dress')for(let x=0;x<Wt;x++)for(let z=0;z<Dt;z++)v.paint(x,1,z,c.trim);
 if(o==='rags')for(const q of v.list()){const [x,y,z]=q;if(hash3(x,y,z,3)<.13)q[3]=hx(skin);if(y===0&&(x+z)%2)v.del(x,y,z);}
 if(['tunic','armor','bare','vest','rags','shirt'].includes(o)){for(let x=0;x<Wt;x++)for(let z=0;z<Dt;z++)v.paint(x,1,z,belt);v.paint(mid0,1,Dt-1,buckle);}
 for(let x=0;x<Wt;x++)for(let z=0;z<Dt;z++)if(o!=='bare'&&o!=='robe'&&o!=='dress'&&o!=='coat')v.paint(x,0,z,o==='armor'?M.steel2:mixc(main,c.second,.5));
}
function dressArm(v,W,L,Dd,o,c,skin){
 const hand=L>=5?2:1,sl=Math.ceil(L*.45);
 for(const q of v.list()){const y=q[1];let col=skin;
  if(o==='armor')col=y<hand+1?M.steel2:M.steel;
  else if(o==='bare')col=skin;
  else if(['tunic','robe','coat'].includes(o))col=y<hand?skin:(o==='robe'&&y===hand?c.trim:c.main);
  else if(o==='vest'||o==='apron')col=y>=L-sl?(o==='vest'?M.linen:c.main):skin;
  else col=y>=L-sl?c.main:skin;
  q[3]=hx(col);}
}
function dressLeg(v,W,L,Dd,legs,o,c,skin){
 const boot=o==='armor'?M.steel2:leather(c),bh=L>=6?2:1;
 for(const q of v.list()){const y=q[1];let col=c.second;
  if(legs==='shorts')col=y>=Math.floor(L*.55)?c.second:skin;
  if(legs==='skirt'||o==='dress')col=skin;
  if(legs==='bare')col=skin;
  if(o==='armor'&&y<L-2)col=y<bh+2?M.steel:c.second;
  if(y<bh&&legs!=='bare')col=boot;
  q[3]=hx(col);}
}
function skirtPart(b,hips,Wt,Dt,len,col,trim,flare){
 const v=new Vox();
 for(let y=0;y<len;y++){const e=flare&&y<len*.5?1:0;for(let x=-e;x<Wt+e;x++)for(let z=-e;z<Dt+e;z++)v.set(x,y,z,y===0?trim:col);}
 const j=J(b,hips,0,0,0,'skirt');PART(b,j,v,[Wt/2,len,Dt/2],'skirtP');return j;
}

/* tail as a chain of joints, so it can wave */
function tailChain(b,parent,x,y,z,style,len,th,col,tip,n){
 n=n||(len>=8?3:len>=4?2:1);b.tail=b.tail||[];
 if(style==='puff'||style==='short'||style==='feathers'||n===1){const j=J(b,parent,x,y,z,'tail');PART(b,j,tailVox(style,len,th,col,tip),[0.5,0.5,1],'tailP');b.tail.push(j);return;}
 let p=parent,px=x,py=y,pz=z;const per=Math.ceil(len/n);
 for(let i=0;i<n;i++){
  const last=i===n-1,t=style==='thick'||style==='club'||style==='spiked'?Math.max(1,th-i):Math.max(1,i===0?th:th-1);
  const v=new Vox(),sl=last?len-per*(n-1):per;
  for(let k=0;k<sl;k++){const o=Math.floor(t/2);v.box(-o,-o,-k-(t-1),t,t,t,last&&k===sl-1?tip:col);if(style==='spiked'&&k%2===0)v.set(0,o+1,-k,M.bone);if(style==='fluffy'&&k>0)v.box(-o-1,-o,-k,t+2,t+1,1,col);}
  if(last&&style==='club')v.box(-1,-1,-sl-1,3,3,3,tip);
  if(last&&style==='stinger')v.set(0,0,-sl,tip).set(0,-1,-sl-1,M.dark);
  if(last&&style==='fin'){for(let k=0;k<2;k++)for(let yy=-1;yy<=1+k;yy++)v.set(0,yy,-sl-k,tip);}
  const j=J(b,p,px,py,pz,i===0?'tail':'tail'+i);if(i===0){j.rotation.x=style==='thin'?-.25:-.1;}else j.rotation.x=style==='stinger'?.55:.12;
  PART(b,j,v,[0.5,0.5,0.5],'tailP'+i);b.tail.push(j);p=j;px=0;py=0;pz=-sl;
 }
}
function tr(s,k,name){const v=s.traits[name];return v==='auto'||v==null?(k[name]||'none'):v;}

/* the hand holds an item; the item part sits on a joint at the bottom of the arm */
function holdItem(b,sh,armL,type,c,name){
 if(!type||type==='none')return;
 const h=J(b,sh,0,-armL+0.5,0,name);
 if(type==='rod'){h.rotation.x=-.2;}
 PART(b,h,itemVox(type,c),[0.5,0.5,0.5],name+'P');
}

/* ---------- people: one builder, many kinds ---------- */
const HUMAN_KINDS={
 adult:{n:'Adult',leg:7,torso:7,w:6,d:4,head:6},
 child:{n:'Child',leg:4,torso:5,w:5,d:3,head:6},
 elder:{n:'Elder',leg:6,torso:6,w:6,d:4,head:6,stoop:.22},
 brute:{n:'Brute',leg:7,torso:8,w:9,d:5,head:5,arm:3,armL:1.2},
 dwarf:{n:'Dwarf',leg:4,torso:6,w:8,d:5,head:6,arm:3},
 goblin:{n:'Goblin',leg:4,torso:5,w:5,d:3,head:7,ears:'wide',mouth:'grin'},
 orc:{n:'Orc',leg:7,torso:8,w:9,d:5,head:6,arm:3,armL:1.15,mouth:'tusks',ears:'pointed'},
 elf:{n:'Elf',leg:8,torso:7,w:5,d:3,head:6,ears:'pointed'},
 lizardfolk:{n:'Lizardfolk',leg:6,torso:7,w:6,d:4,head:5,snout:3,tail:'thick',spikes:'ridge'},
 skeleton:{n:'Skeleton',leg:7,torso:7,w:5,d:3,head:6,skel:1},
 zombie:{n:'Zombie',leg:7,torso:7,w:6,d:4,head:6,zombie:1}};
function buildHuman(b,s,c,k){
 const P=s.parts,H=s.H,W=s.W,skel=!!k.skel,skin=skel?M.bone:c.skin;
 const Lg=D(k.leg*H,2),Ht=D(k.torso*H,3),Wt=D(k.w*W,3),Dt=D(k.d*W,2),Hs=D(k.head*s.Hd,3);
 const o=skel&&P.outfit==='bare'?'bare':P.outfit,legs=P.legs;
 const legW=skel?Math.max(1,Math.floor(Wt/5)):clamp(Math.floor(Wt/3),1,6),legD=skel?legW:Math.max(1,Math.min(Dt-1,Math.ceil(Dt*.75)));
 const armW=skel?Math.max(1,Math.floor(Wt/5)):(k.arm?Math.max(2,R(k.arm*W)):Wt>=9?3:2),armD=skel?armW:(Dt>=5?3:2),armL=R(Ht*(k.armL||1));
 b.d={Ht,Lg};b.gait='biped';b.legAmp=(o==='robe'||o==='dress')?.35:.75;
 const hips=J(b,b.rig,0,Lg,0,'hips');b.core=hips;
 const gap=(Wt-2*legW)>=3?1:0,lx=legW/2+gap/2+(skel?.5:0);b.legs=[];
 for(const sd of [1,-1]){
  const hip=J(b,hips,sd*lx,0,0,sd>0?'hipL':'hipR');
  const v=new Vox().box(0,0,0,legW,Lg,legD,c.second);
  if(skel){for(const q of v.list())q[3]=hx(M.bone);v.set(0,0,legD,M.bone);}else dressLeg(v,legW,Lg,legD,legs,o,c,skin);
  if(!skel)for(let x=0;x<legW;x++)v.set(x,0,legD,v.get(x,0,0)[3]);
  PART(b,hip,v,[legW/2,Lg,legD/2],sd>0?'legL':'legR');b.legs.push({j:hip,side:sd,ph:sd>0?0:.5});
 }
 const spine=J(b,hips,0,0,0,'spine');if(k.stoop)spine.rotation.x=k.stoop;
 const tv=new Vox();
 if(skel){const m0=Math.floor((Wt-1)/2);for(let y=0;y<Ht;y++){v_spine(tv,m0,y,0);if(y===0||y>=2&&(Ht-1-y)%2===0)for(let x=0;x<Wt;x++)for(let z=0;z<Dt;z++)if(x===0||x===Wt-1||z===0||z===Dt-1)tv.set(x,y,z,M.bone);}}
 else{tv.box(0,0,0,Wt,Ht,Dt,c.main);dressTorso(tv,Wt,Ht,Dt,o,c,skin);if(o==='bare')patternOn(tv,tr(s,k,'pattern'),shade(skin,.75),{salt:11});}
 function v_spine(v,x,y,z){v.set(x,y,z,M.bone2);}
 PART(b,spine,tv,[Wt/2,0,Dt/2],'torso');
 if(o==='robe')skirtPart(b,hips,Wt,Dt,Lg-1,c.main,c.trim,true);
 if(o==='dress'||legs==='skirt')skirtPart(b,hips,Wt,Dt,Math.ceil(Lg*.55),o==='dress'?c.main:c.second,o==='dress'?c.trim:shade(c.second,.8),true);
 if(o==='coat'){const cj=J(b,hips,0,0,-Dt/2,'coatT');PART(b,cj,new Vox().box(0,0,0,Wt,Math.ceil(Lg*.6),1,c.main),[Wt/2,Math.ceil(Lg*.6),0.5],'coatP');b.capeJ=cj;}
 b.arms=[];
 for(const sd of [1,-1]){
  const sh=J(b,spine,sd*(Wt/2+armW/2),Ht,0,sd>0?'shL':'shR');
  const v=new Vox().box(0,0,0,armW,armL,armD,c.main);
  if(skel)for(const q of v.list())q[3]=hx(M.bone);else dressArm(v,armW,armL,armD,o,c,skin);
  PART(b,sh,v,[armW/2,armL,armD/2],sd>0?'armL':'armR');b.arms.push({j:sh,side:sd});
  if(o==='armor'){const pv=new Vox().box(0,0,0,armW+2,3,armD+2,M.steel);for(let x=0;x<armW+2;x++)for(let z=0;z<armD+2;z++)pv.paint(x,0,z,c.trim);PART(b,sh,pv,[(armW+2)/2,2,(armD+2)/2],'pad');}
  if(sd<0)holdItem(b,sh,armL,P.main,c,'handR');else holdItem(b,sh,armL,P.off,c,'handL');
 }
 if(k.zombie){b.j.shL.rotation.x=-1.35;b.j.shR.rotation.x=-1.45;}
 /* head */
 const neck=J(b,spine,0,Ht,0,'neck');b.neck=neck;
 const v=new Vox().box(0,0,0,Hs,Hs,Hs,skin);
 const f=Hs-1,ey=Math.floor(Hs*.42),xl=Math.floor(Hs/2)-1-Math.floor(Hs/6),xr=Hs-1-xl;
 const h={x0:0,x1:Hs-1,y0:0,top:Hs-1,z0:0,z1:Hs-1,f,ey,xl,xr,my:Math.max(0,ey-2),mz:f};
 const hat=P.hat,hide=HAT_HIDES[hat]||'none';
 if(k.snout){const sl=D(k.snout*s.Hd,1);v.box(1,0,Hs,Hs-2,Math.max(1,ey-1),sl,skin);h.mz=Hs+sl-1;h.my=Math.max(0,ey-2);}
 if(!skel)hairOn(v,Hs,P.hair,c.hair,hide,skin);
 if(skel){v.set(xl,ey,f,isBright(c.eye)?glow(c.eye):M.dark).set(xr,ey,f,isBright(c.eye)?glow(c.eye):M.dark);v.set(Math.floor(Hs/2),ey-1,f,M.dark);for(let x=1;x<Hs-1;x++)v.set(x,1,f,x%2?M.bone2:M.dark);}
 else eyesOn(v,h,trE(s,k),c.eye);
 if(k.zombie)v.set(xl,ey-1,f,shade(skin,.7));
 if(!skel)beardOn(v,Hs,P.beard,c.hair,h,skin);
 faceOn(v,h,P.face,c);
 mouthOn(v,h,tr(s,k,'mouth'),c);
 earsOn(v,{...h,ey:ey,ez:Math.floor(Hs/2)},tr(s,k,'ears'),skin);
 if(tr(s,k,'horns')!=='none'&&hat!=='horned'&&hat!=='knight')hornsOn(v,{...h,top:Hs-1,hz:Math.floor(Hs/2)},tr(s,k,'horns'));
 headgearOn(v,{...h,top:v.bounds().y1>Hs?Hs-1:v.bounds().y1},hat,c);
 PART(b,neck,v,[Hs/2,0,Hs/2],'head');
 /* back, tail, wings, spikes */
 if(P.back==='cape'){const cj=J(b,spine,0,Ht-.5,-Dt/2-.5,'cape');PART(b,cj,backVox('cape',c,Wt,Ht+Lg-2),[0.5,0.5,0.5],'capeP');b.capeJ=cj;}
 else if(P.back&&P.back!=='none'){const bj=J(b,spine,0,Ht-1,-Dt/2+.5,'back');PART(b,bj,backVox(P.back,c,Wt,Ht),[0.5,0.5,0.5],'backP');}
 const tl=tr(s,k,'tail');if(tl!=='none')tailChain(b,hips,0,1.5,-Dt/2,tl,D(6*H,3),Wt>=8?2:1,k.snout?skin:c.hair,k.snout?shade(skin,.8):shade(c.hair,1.3));
 const wg=tr(s,k,'wings');if(wg!=='none')addWings(b,spine,1,Ht-1,-Dt/2-.5,wg,D(8*W,5),D(6*H,4),shade(c.trim,.7),wg==='bug'?glow(mixc(c.trim,0xffffff,.6)):c.trim);
 const sp=tr(s,k,'spikes');if(sp!=='none'){const rv=new Vox();for(let y=1;y<Ht;y+=2)rv.set(0,y,0,M.bone).set(0,y,-1,M.bone2);const rj=J(b,spine,0,0,-Dt/2,'ridge');PART(b,rj,rv,[0.5,0,0],'ridgeP');}
}

/* ---------- golems and other big built things ---------- */
const GOLEM_KINDS={
 stone:{n:'Stone',leg:5,torso:9,w:11,d:6,head:5,arm:4,armL:1.25,fist:5},
 crystal:{n:'Crystal',leg:5,torso:9,w:10,d:6,head:5,arm:4,armL:1.2,fist:4,crystals:1},
 wood:{n:'Wood',leg:6,torso:9,w:9,d:6,head:5,arm:3,armL:1.3,fist:4,bark:1},
 keeper:{n:'Keeper',hat:'crown',leg:6,torso:10,w:12,d:6,head:5,arm:4,armL:1.2,fist:5,plate:1},
 bulwark:{n:'Bulwark',leg:4,torso:9,w:11,d:7,head:4,arm:3,armL:1,fist:4,tower:1},
 snow:{n:'Snowman',hat:'tophat',form:'snow'},
 scarecrow:{n:'Scarecrow',hat:'straw',form:'scarecrow'}};
function buildGolem(b,s,c,k){
 const P=s.parts,H=s.H,W=s.W;b.gait='biped';b.heavy=1;
 if(k.form==='snow')return buildSnowman(b,s,c,k);
 if(k.form==='scarecrow')return buildScarecrow(b,s,c,k);
 const Lg=D(k.leg*H,2),Ht=D(k.torso*H,4),Wt=D(k.w*W,5),Dt=D(k.d*W,3),Hs=D(k.head*s.Hd,3),armW=D(k.arm*W,2),armL=D(Ht*k.armL,4),fist=D(k.fist*W,3);
 const legW=Math.max(2,Math.floor(Wt/3)),legD=Math.max(2,Dt-2);b.d={Ht,Lg};b.legAmp=.5;
 const hips=J(b,b.rig,0,Lg,0,'hips');b.core=hips;b.legs=[];
 for(const sd of [1,-1]){const hip=J(b,hips,sd*(legW/2+.5),0,0,sd>0?'hipL':'hipR');
  const v=new Vox().box(0,0,0,legW,Lg,legD,c.second);for(let x=0;x<legW;x++)for(let z=0;z<legD;z++)v.paint(x,0,z,shade(c.second,.75));
  PART(b,hip,v,[legW/2,Lg,legD/2],sd>0?'legL':'legR');b.legs.push({j:hip,side:sd,ph:sd>0?0:.5});}
 const spine=J(b,hips,0,0,0,'spine');
 const tv=new Vox();for(let y=0;y<Ht;y++){const e=y>=Ht*.45?0:1;tv.box(e,y,e?1:0,Wt-2*e,1,Dt-(e?2:0),c.main);}
 for(const q of tv.list()){if(hash3(q[0],q[1],q[2],5)<.1)q[3]=hx(shade(c.main,.82));}
 if(k.bark)for(const q of tv.list())if(q[0]%3===0)q[3]=hx(shade(c.main,.8));
 if(k.plate){for(let y=Math.floor(Ht*.4);y<Ht-1;y++)for(let x=2;x<Wt-2;x++)tv.set(x,y,Dt,M.gold);tv.set(Math.floor(Wt/2),Math.floor(Ht*.7),Dt+1,glow(c.eye));}
 patternOn(tv,tr(s,k,'pattern'),c.trim,{salt:9});
 PART(b,spine,tv,[Wt/2,0,Dt/2],'torso');
 b.arms=[];
 for(const sd of [1,-1]){
  const sh=J(b,spine,sd*(Wt/2+armW/2),Ht-1,0,sd>0?'shL':'shR');
  const v=new Vox().box(0,fist,0,armW,armL-fist,armW,c.main);
  const fo=Math.floor((fist-armW)/2);v.box(-fo,0,-fo,fist,fist,fist,k.plate?M.gold:c.second);
  if(k.crystals)for(let i=0;i<3;i++)v.set(sd>0?armW-1+i%2:-i%2,armL+i,1,glow(c.trim)).set(sd>0?armW-1:0,armL+i,0,glow(shade(c.trim,.8)));
  PART(b,sh,v,[armW/2,armL,armW/2],sd>0?'armL':'armR');b.arms.push({j:sh,side:sd});
  if(sd<0)holdItem(b,sh,armL,P.main,c,'handR');else holdItem(b,sh,armL,k.tower&&P.off==='none'?'tower':P.off,c,'handL');
 }
 const neck=J(b,spine,0,Ht-1,.5,'neck');b.neck=neck;
 const v=new Vox().box(0,0,0,Hs,Hs,Hs,k.plate?M.coal:c.main);
 const f=Hs-1,ey=Math.floor(Hs*.5),xl=Hs>=5?1:0,xr=Hs-1-xl,h={x0:0,x1:Hs-1,y0:0,top:Hs-1,z0:0,z1:Hs-1,f,ey,xl,xr,my:Math.max(0,ey-2),mz:f};
 if(k.plate){for(let x=0;x<Hs;x++)v.set(x,ey,f,glow(c.eye));}else eyesOn(v,h,trE(s,k),c.eye);
 mouthOn(v,h,tr(s,k,'mouth'),c);
 const hn=tr(s,k,'horns');if(hn!=='none')hornsOn(v,h,hn);
 headgearOn(v,h,P.hat,c);
 PART(b,neck,v,[Hs/2,0,Hs/2],'head');
 if(k.crystals){const cv=new Vox();for(let i=0;i<5;i++){const x=(i*3)%Math.max(3,Wt-2)-Math.floor(Wt/2)+1,hh=2+(i%3);for(let y=0;y<hh;y++)cv.set(x,y,-(i%2),glow(y===hh-1?mixc(c.trim,0xffffff,.4):c.trim));}const cj=J(b,spine,0,Ht,-Dt/2+1,'crys');PART(b,cj,cv,[0.5,0,0.5],'crysP');}
 if(k.bark){const lv=new Vox().ell(0,0,0,Wt,4,Dt+2,M.leaf);patternOn(lv,'spots',M.leaf2,{salt:4});const lj=J(b,spine,0,Ht,0,'moss');PART(b,lj,lv,[Wt/2,0,(Dt+2)/2],'mossP');}
 const sp=tr(s,k,'spikes');if(sp!=='none'){const rv=new Vox();for(let x=1;x<Wt-1;x+=2)rv.set(x,0,0,M.bone).set(x,1,0,M.bone2);const rj=J(b,spine,0,Ht,-Dt/2+.5,'ridge');PART(b,rj,rv,[Wt/2,0,0.5],'ridgeP');}
 if(P.back==='cape'){const cj=J(b,spine,0,Ht-.5,-Dt/2-.5,'cape');PART(b,cj,backVox('cape',c,Wt,Ht+Lg-2),[0.5,0.5,0.5],'capeP');b.capeJ=cj;}
 const wg=tr(s,k,'wings');if(wg!=='none')addWings(b,spine,1,Ht-1,-Dt/2-.5,wg,D(9*W,6),D(7*H,4),shade(c.trim,.7),c.trim);
}
function buildSnowman(b,s,c,k){
 const H=s.H,W=s.W,P=s.parts;const r1=D(5*W,3),r2=D(4*W,2),r3=D(3*s.Hd,2);b.gait='hop';b.legs=[];
 const base=J(b,b.rig,0,0,0,'base');b.core=base;
 const v=new Vox().ell(0,0,0,2*r1,D(2*r1*.9*H,3),2*r1,M.white);const h1=v.bounds().y1+1;PART(b,base,v,[r1,0,r1],'torso');
 const mid=J(b,base,0,h1-1,0,'spine');const v2=new Vox().ell(0,0,0,2*r2,D(2*r2*H,3),2*r2,M.white);const h2=v2.bounds().y1+1;
 for(let y=2;y<h2-1;y+=2)v2.set(r2-1,y,2*r2-1,M.coal);PART(b,mid,v2,[r2,0,r2],'mid');
 b.arms=[];for(const sd of [1,-1]){const sh=J(b,mid,sd*(r2-.5),h2*.6,0,sd>0?'shL':'shR');sh.rotation.z=sd*1.0;const a=new Vox();for(let y=0;y<D(6*H,3);y++)a.set(0,-y,0,M.wood2);a.set(1,-3,0,M.wood2).set(-1,-4,0,M.wood2);PART(b,sh,a,[0.5,0,0.5],'arm');b.arms.push({j:sh,side:sd});if(sd<0)holdItem(b,sh,D(6*H,3),P.main,c,'handR');}
 const neck=J(b,mid,0,h2-1,0,'neck');b.neck=neck;const hv=new Vox().ell(0,0,0,2*r3,2*r3,2*r3,M.white);const f=hv.bounds().z1;
 const ey=Math.floor(r3*1.1),xl=r3-2,xr=r3+1;const h={x0:0,x1:2*r3-1,y0:0,top:hv.bounds().y1,z0:0,z1:2*r3-1,f,ey,xl,xr,my:ey-2,mz:f};
 eyesOn(hv,{...h,f:hv.bounds().z1},'auto',c.eye.toString(16)==='15101c'?M.coal:c.eye);for(let k2=0;k2<3;k2++)hv.set(r3-1,ey-1,f+1+k2,k2===2?shade(M.flame2,.9):M.flame2);
 for(let x=xl;x<=xr;x++)hv.set(x,ey-2-(x===xl||x===xr?0:1),f,M.coal);
 headgearOn(hv,h,P.hat,c);
 PART(b,neck,hv,[r3,0,r3],'head');
 const sc=new Vox();for(let x=0;x<2*r2;x++)for(let z=0;z<2*r2;z++){const d=Math.hypot(x+.5-r2,z+.5-r2);if(d<=r2+.2&&d>=r2-1.4)sc.set(x,0,z,c.main);}sc.set(r2+1,-1,2*r2-1,c.main).set(r2+1,-2,2*r2-1,c.main);
 const scj=J(b,mid,0,h2-1.5,0,'scarf');PART(b,scj,sc,[r2,0,r2],'scarfP');
}
function buildScarecrow(b,s,c,k){
 const H=s.H,W=s.W,P=s.parts;b.gait='hop';
 const Lg=D(8*H,4),Ht=D(7*H,4),Wt=D(6*W,4),Dt=D(3*W,2),Hs=D(6*s.Hd,4),armL=D(8*W,4);
 const base=J(b,b.rig,0,0,0,'base');b.core=base;b.legs=[];
 const pole=new Vox();for(let y=0;y<Lg+Ht;y++)pole.set(0,y,0,M.wood);PART(b,base,pole,[0.5,0,0.5],'pole');
 const spine=J(b,base,0,Lg,0,'spine');
 const tv=new Vox().box(0,0,0,Wt,Ht,Dt,c.main);dressTorso(tv,Wt,Ht,Dt,'rags',c,M.straw);for(let x=0;x<Wt;x+=2)tv.set(x,-1,Dt-1,M.straw).set(x+1,-2,1,M.straw);
 PART(b,spine,tv,[Wt/2,0,Dt/2],'torso');
 b.arms=[];for(const sd of [1,-1]){const sh=J(b,spine,sd*(Wt/2),Ht-1,0,sd>0?'shL':'shR');sh.rotation.z=sd*1.45;
  const a=new Vox().box(0,0,0,2,armL,2,c.main);for(let y=0;y<2;y++)a.set(0,-1-y,0,M.straw).set(1,-1-y,1,M.straw).set(0,-y,1,M.straw2);
  PART(b,sh,a,[1,armL,1],'arm');b.arms.push({j:sh,side:sd});if(sd<0)holdItem(b,sh,armL,P.main,c,'handR');}
 const neck=J(b,spine,0,Ht,0,'neck');b.neck=neck;
 const v=new Vox().box(0,0,0,Hs,Hs,Hs,M.linen);for(const q of v.list())if(hash3(q[0],q[1],q[2],2)<.15)q[3]=hx(shade(M.linen,.85));
 const f=Hs-1,ey=Math.floor(Hs*.5),xl=1,xr=Hs-2,h={x0:0,x1:Hs-1,y0:0,top:Hs-1,z0:0,z1:Hs-1,f,ey,xl,xr,my:ey-2,mz:f};
 eyesOn(v,h,trE(s,k),isBright(c.eye)?c.eye:M.coal);mouthOn(v,h,'grin',c);for(let x=0;x<Hs;x++)v.set(x,0,f+1,M.straw);
 headgearOn(v,h,P.hat,c);
 PART(b,neck,v,[Hs/2,0,Hs/2],'head');
}
/* ================= body plans, part 2: beasts, lizards, serpents, birds, bats ================= */
function trE(s,k){const e=s.traits.eyes;return e==null||e==='auto'?(k.eyes||'auto'):e;}
function headParts(b,v,h,s,k,c,o){
 o=o||{};
 if(!o.noEyes)eyesOn(v,h,trE(s,k),c.eye);
 const mo=tr(s,k,'mouth');if(mo!=='none')mouthOn(v,h,mo,c);
 const ea=tr(s,k,'ears');if(ea!=='none'&&!o.noEars)earsOn(v,h,ea,o.earCol==null?c.main:o.earCol,c.skin);
 const hn=tr(s,k,'horns');if(hn!=='none')hornsOn(v,h,hn);
 headgearOn(v,h,s.parts.hat,c);
}
function bodyExtras(b,s,k,c,v,o){
 patternOn(v,tr(s,k,'pattern'),o.patCol==null?c.hair:o.patCol,{salt:o.salt||13,axis:o.axis});
 spikesOn(v,tr(s,k,'spikes'),o.spikeCol==null?M.bone:o.spikeCol,o.spikeOpt);
}

/* ---------- four-legged beasts ---------- */
const BEAST_KINDS={
 wolf:{n:'Wolf',bl:12,bh:5,bw:5,leg:6,hs:5,snout:3,ears:'up',tail:'fluffy',mouth:'fangs',ruff:1},
 bear:{n:'Bear',bl:13,bh:8,bw:8,leg:5,hs:6,snout:2,ears:'round',tail:'short',legW:3},
 boar:{n:'Boar',bl:12,bh:6,bw:6,leg:4,hs:5,snout:3,ears:'up',tail:'thin',mouth:'tusks',spikes:'ridge'},
 cat:{n:'Cat',bl:10,bh:4,bw:4,leg:5,hs:5,snout:1,ears:'up',tail:'thin'},
 deer:{n:'Deer',bl:11,bh:5,bw:5,leg:9,hs:4,snout:3,ears:'up',tail:'puff',horns:'antlers',neck:5,hoof:1},
 bull:{n:'Bull',bl:14,bh:7,bw:7,leg:6,hs:6,snout:2,ears:'round',horns:'long',tail:'thin',hoof:1,legW:3},
 horse:{n:'Horse',bl:14,bh:6,bw:5,leg:10,hs:4,snout:4,ears:'up',tail:'fluffy',neck:6,hoof:1,mane:1},
 sheep:{n:'Sheep',bl:11,bh:7,bw:7,leg:5,hs:4,snout:2,ears:'droopy',tail:'puff',wool:1,hoof:1},
 rabbit:{n:'Rabbit',bl:7,bh:5,bw:5,leg:3,hs:5,snout:1,ears:'long',tail:'puff',hop:1},
 rat:{n:'Rat',bl:8,bh:4,bw:4,leg:2,hs:4,snout:3,ears:'round',tail:'thin'},
 mole:{n:'Mole',bl:8,bh:4,bw:6,leg:2,hs:5,snout:2,ears:'none',tail:'short',claws:1}};
function buildBeast(b,s,c,k){
 const H=s.H,W=s.W;b.gait=k.hop?'hop':'quad';
 const Lg=D(k.leg*H,1),Hb=D(k.bh*H,3),Wb=D(k.bw*W,3),Lb=D(k.bl*(H+W)/2,4),Hs=D(k.hs*s.Hd,3);
 const legW=k.legW?D(k.legW*W,2):(Wb>=7?3:2);
 const body=J(b,b.rig,0,Lg+Hb/2-.5,0,'body');b.core=body;
 const v=new Vox().box(0,0,0,Wb,Hb,Lb,c.main);
 if(Wb>=5&&Hb>=4)for(let z=0;z<Lb;z++){v.del(0,Hb-1,z);v.del(Wb-1,Hb-1,z);}
 for(let x=0;x<Wb;x++)for(let z=0;z<Lb;z++)v.paint(x,0,z,c.second);
 if(k.ruff)for(let z=Lb-3;z<Lb;z++)for(let x=0;x<Wb;x++)for(let y=1;y<Hb;y++)v.paint(x,y,z,c.hair);
 if(k.wool){for(const q of v.list())q[3]=hx(c.hair);const add=[];for(const [x,y,z] of v.list())for(const [dx,dy,dz] of [[1,0,0],[-1,0,0],[0,1,0],[0,0,1],[0,0,-1]])if(!v.has(x+dx,y+dy,z+dz)&&hash3(x,y,z,dx+dy*3+dz*5)<.25)add.push([x+dx,y+dy,z+dz]);for(const [x,y,z] of add)v.set(x,y,z,shade(c.hair,.92));}
 bodyExtras(b,s,k,c,v,{salt:21});
 PART(b,body,v,[Wb/2,Hb/2,Lb/2],'torso');
 const lx=Wb/2-legW/2,lz=Lb/2-legW/2-.5;b.legs=[];
 for(const [n,sx,sz,ph] of [['legFL',1,1,.25],['legFR',-1,1,.75],['legBL',1,-1,0],['legBR',-1,-1,.5]]){
  const j=J(b,body,sx*lx,-Hb/2+.5,sz*lz,n);
  const lv=new Vox().box(0,0,0,legW,Lg,legW,k.wool?c.skin:c.main);
  for(let y=0;y<Math.ceil(Lg/2);y++)for(let x=0;x<legW;x++)for(let z=0;z<legW;z++)lv.set(x,y,z,y===0?(k.hoof?M.dark:c.skin):(k.wool?c.skin:c.second));
  if(k.claws&&sz>0)for(let x=0;x<legW;x++)lv.set(x,0,legW,M.bone);
  PART(b,j,lv,[legW/2,Lg,legW/2],n+'P');b.legs.push({j,side:sx,ph,front:sz>0});
 }
 let neck;
 if(k.neck){const nl=D(k.neck*H,2),nw=Math.max(2,Hs-1);
  const nj=J(b,body,0,Hb/2-1.5,Lb/2-1.5,'neckBase');nj.rotation.x=.5;
  const nv=new Vox().box(0,0,0,nw,nl,nw,c.main);if(k.mane)for(let y=0;y<nl+1;y++)nv.set(Math.floor(nw/2),y,-1,c.hair).set(Math.floor((nw-1)/2),y,-1,c.hair);
  PART(b,nj,nv,[nw/2,0,nw/2],'neckP');neck=J(b,nj,0,nl-.5,0,'neck');neck.rotation.x=-.5;
 }else neck=J(b,body,0,Hb/2-1,Lb/2-1,'neck');
 b.neck=neck;
 const hv=new Vox().box(0,0,0,Hs,Hs,Hs,k.wool?c.skin:c.main);
 const inS=Hs>=5?1:0,sh=Math.max(2,Math.floor(Hs*.45)),sl=D(k.snout*s.Hd,1);
 hv.box(inS,0,Hs,Hs-2*inS,sh,sl,k.wool?c.skin:c.second);
 const nose=Hs%2?[(Hs-1)/2]:[Hs/2-1,Hs/2];for(const x of nose)hv.set(x,sh-1,Hs+sl-1,M.dark);
 if(k.wool)for(let x=0;x<Hs;x++)for(let z=0;z<Hs-1;z++)hv.set(x,Hs,z,c.hair);
 const ey=Math.min(Hs-1,sh),h={x0:0,x1:Hs-1,y0:0,top:Hs-1,z0:0,z1:Hs-1,f:Hs-1,ey,xl:inS,xr:Hs-1-inS,my:0,mz:Hs+sl-1,hz:Math.floor(Hs*.4),ez:Math.floor(Hs*.3)};
 headParts(b,hv,{...h,x0:0,x1:Hs-1},s,k,c,{earCol:k.wool?c.skin:c.main});
 PART(b,neck,hv,[Hs/2,Hs*.3,1],'head');
 const tl=tr(s,k,'tail');if(tl!=='none')tailChain(b,body,0,Hb/2-1,-Lb/2,tl,D(5*H,3),Wb>=6?2:1,k.wool?c.hair:c.main,k.wool?c.hair:c.hair);
 const wg=tr(s,k,'wings');if(wg!=='none')addWings(b,body,Wb/2-.5,Hb/2,Lb*.12,wg,D(7*W,4),D(5*H,3),shade(c.trim,.7),c.trim);
}

/* ---------- low lizards, turtles, frogs and dragons ---------- */
const LIZARD_KINDS={
 skink:{n:'Skink',bl:12,bh:3,bw:5,leg:3,out:2,hs:4,hl:5,tail:'thin',tl:12},
 newt:{n:'Newt',bl:10,bh:3,bw:4,leg:2,out:2,hs:4,hl:4,tail:'fin',tl:9,spikes:'ridge',pattern:'spots'},
 croc:{n:'Croc',bl:16,bh:4,bw:7,leg:3,out:2,hs:5,hl:9,tail:'thick',tl:14,spikes:'ridge',mouth:'teeth'},
 turtle:{n:'Turtle',bl:11,bh:3,bw:8,leg:3,out:1,hs:4,hl:4,tail:'short',tl:3,shell:1,pattern:'patches'},
 frog:{n:'Frog',frog:1},
 dragon:{n:'Dragon',bl:14,bh:7,bw:7,leg:7,out:0,hs:6,hl:7,tail:'spiked',tl:14,horns:'long',wings:'bat',spikes:'ridge',neck:2,upright:1,mouth:'fangs'}};
function buildLizard(b,s,c,k){
 if(k.frog)return buildFrog(b,s,c,k);
 const H=s.H,W=s.W;b.gait='quad';b.sprawl=!k.upright;
 const Lb=D(k.bl*(H+W)/2,5),Hb=D(k.bh*H,2),Wb=D(k.bw*W,3),Lg=D(k.leg*H,1),out=k.upright?0:Math.max(1,R(k.out*W)),Hs=D(k.hs*s.Hd,3),hl=D(k.hl*s.Hd,3),hh=Math.max(2,R(Hs*.7));
 const legW=Wb>=7?2:Math.max(1,Math.floor(Wb/3));
 const bodyY=k.upright?Lg-.5+Hb/2:Lg-legW+Hb/2;
 const body=J(b,b.rig,0,bodyY,0,'body');b.core=body;
 const v=new Vox().box(0,0,0,Wb,Hb,Lb,c.main);for(let x=0;x<Wb;x++)for(let z=0;z<Lb;z++)v.paint(x,0,z,c.second);
 if(k.upright&&Hb>=4)for(let z=0;z<Lb;z++){v.del(0,Hb-1,z);v.del(Wb-1,Hb-1,z);}
 if(!k.shell)bodyExtras(b,s,k,c,v,{salt:31,spikeOpt:{zMax:Lb-2}});
 PART(b,body,v,[Wb/2,Hb/2,Lb/2],'torso');
 if(k.shell){const sv=new Vox(),sw=Wb+2,sl2=Lb+2,shh=D(5*H,3);
  for(let x=0;x<sw;x++)for(let y=0;y<shh;y++)for(let z=0;z<sl2;z++){const a=(x+.5-sw/2)/(sw/2),bb=(y+.5)/shh,d=(z+.5-sl2/2)/(sl2/2);if(a*a+bb*bb+d*d<=1.05)sv.set(x,y,z,y===0?c.trim:c.hair);}
  patternOn(sv,tr(s,k,'pattern'),shade(c.hair,.75),{salt:5});spikesOn(sv,tr(s,k,'spikes'),M.bone);
  const sj=J(b,body,0,Hb/2-1,0,'shell');PART(b,sj,sv,[sw/2,0,sl2/2],'shellP');}
 b.legs=[];
 for(const [n,sx,sz,ph] of [['legFL',1,1,.25],['legFR',-1,1,.75],['legBL',1,-1,0],['legBR',-1,-1,.5]]){
  const zl=sz*(Lb/2-legW/2-1);let j;const lv=new Vox();
  if(k.upright){j=J(b,body,sx*(Wb/2-(legW+1)/2),-Hb/2+.5,zl,n);lv.box(0,0,0,legW+1,Lg,legW+1,c.main);for(let x=0;x<=legW;x++)lv.set(x,0,legW+1,M.bone);PART(b,j,lv,[(legW+1)/2,Lg,(legW+1)/2],n+'P');}
  else{j=J(b,body,sx*Wb/2,legW-Hb/2,zl,n);const xo=i=>sx>0?i:-i;
   for(let i=0;i<out;i++)lv.box(xo(i),Lg-legW,0,1,legW,legW,c.main);
   const xe=sx>0?out:-out-legW+1;lv.box(xe,0,0,legW,Lg,legW,c.main);for(let x=xe;x<xe+legW;x++)lv.set(x,0,legW,c.skin);
   PART(b,j,lv,[sx>0?0:1,Lg,legW/2],n+'P');}
  b.legs.push({j,side:sx,ph,front:sz>0});
 }
 let hp=body,hy=0,hz=Lb/2;
 if(k.neck){const nw=Math.max(2,Hs-2),nl=D(4*H,2);let p=body,py=Hb/2-1,pz=Lb/2-1;
  for(let i=0;i<k.neck;i++){const nj=J(b,p,0,py,pz,'neck'+i);nj.rotation.x=i===0?-.75:.2;PART(b,nj,new Vox().box(0,0,0,nw,nw,nl,c.main).box(0,0,0,nw,1,nl,c.second),[nw/2,nw/2,0],'neckP'+i);p=nj;py=0;pz=nl-.5;}
  hp=p;hy=0;hz=nl-.5;}
 const neck=J(b,hp,0,hy,hz,'neck');if(k.neck)neck.rotation.x=.55;b.neck=neck;
 const hv=new Vox().box(0,0,0,Hs,hh,hl,c.main);for(let x=0;x<Hs;x++)for(let z=0;z<hl;z++)hv.paint(x,0,z,c.second);
 if(hl>Hs){for(let z=Math.floor(hl*.6);z<hl;z++){hv.del(0,hh-1,z);hv.del(Hs-1,hh-1,z);}}
 const ez=Math.max(0,Math.floor(hl*.35)),e=isBright(c.eye)?glow(c.eye):hx(c.eye);
 const es=s.traits.eyes;if(es&&es!=='auto')eyesOn(hv,{x0:0,x1:Hs-1,y0:0,top:hh-1,z0:0,z1:hl-1,f:hl-1,ey:hh-1,xl:0,xr:Hs-1},es,c.eye);
 else hv.set(0,hh,ez,c.main).set(Hs-1,hh,ez,c.main).set(0,hh,ez+1,e).set(Hs-1,hh,ez+1,e);
 hv.set(Math.floor((Hs-1)/2),hh-1,hl-1,M.dark);if(Hs%2===0)hv.set(Hs/2,hh-1,hl-1,M.dark);
 const mo=tr(s,k,'mouth');
 if(mo==='teeth')for(let z=Math.floor(hl*.3);z<hl;z+=2){hv.set(-1,0,z,M.teeth);hv.set(Hs,0,z,M.teeth);}
 else for(let z=Math.floor(hl*.5);z<hl;z++){hv.paint(0,1,z,M.dark);hv.paint(Hs-1,1,z,M.dark);}
 if(mo==='fangs')hv.set(1,-1,hl-1,M.teeth).set(Hs-2,-1,hl-1,M.teeth);
 const h={x0:0,x1:Hs-1,y0:0,top:hh-1,z0:0,z1:hl-1,f:hl-1,ey:hh-1,xl:0,xr:Hs-1,my:1,mz:hl-1,hz:Math.max(0,ez-1)};
 const hn=tr(s,k,'horns');if(hn!=='none')hornsOn(hv,h,hn);
 headgearOn(hv,{...h,top:hh},s.parts.hat,c);
 PART(b,neck,hv,[Hs/2,hh/2,0],'head');
 if(b.office==='dragon'&&s.parts.hat==='none'&&s.traits.mouth!=='none'){
   const a=Hs,jv=new Vox(),jaw=J(b,neck,0,-hh/2-.5,Math.floor(hl*.48),'jaw');
   const len=hl-Math.floor(hl*.48)+2;
   block5(jv,1,-1,0,a-2,2,len,b.clean?0xffedc9:0xffdf99);
   jv.box(2,0,1,a-4,1,len-1,b.clean?0x542346:0x95254d);
   PART(b,jaw,jv,[a/2,0,0],'jawP');jaw.rotation.x=.1;b.jaw=jaw;
 }
 const tl=tr(s,k,'tail');if(tl!=='none')tailChain(b,body,0,0,-Lb/2,tl,D(k.tl*H,2),Math.max(1,Math.floor(Wb/3)),c.main,shade(c.main,.8),k.tl>=10?3:2);
 const wg=tr(s,k,'wings');if(wg!=='none')addWings(b,body,Wb/2-.5,Hb/2,Lb*.12,wg,D(10*W,5),D(7*H,4),shade(c.trim,.7),c.trim);
}
function buildFrog(b,s,c,k){
 const H=s.H,W=s.W;b.gait='hop';
 const Wb=D(8*W,4),Hb=D(5*H,3),Lb=D(8*W,4);
 const body=J(b,b.rig,0,1.5,0,'body');b.core=body;
 const v=new Vox().ell(0,0,0,Wb,Hb,Lb,c.main);
 for(const q of v.list()){if(q[1]<=1||(q[2]>=Lb-2&&q[1]<Hb*.45))q[3]=hx(c.second);}
 bodyExtras(b,s,k,c,v,{salt:41});
 const e=isBright(c.eye)?glow(c.eye):hx(c.eye);
 for(const sx of [0,Wb-2]){v.box(sx,Hb-1,Lb-4,2,2,2,c.main);v.set(sx+(sx?1:0),Hb,Lb-3,M.white).set(sx+(sx?0:1),Hb,Lb-3,e);}
 for(let x=1;x<Wb-1;x++)v.front(x,Math.floor(Hb*.38),M.dark);
 const h={x0:0,x1:Wb-1,y0:0,top:Hb,z0:0,z1:Lb-1,f:Lb-1,ey:Hb-1,xl:1,xr:Wb-2,my:Math.floor(Hb*.38),mz:Lb-1};
 const mo=tr(s,k,'mouth');if(mo!=='none')mouthOn(v,h,mo,c);
 const hn=tr(s,k,'horns');if(hn!=='none')hornsOn(v,{...h,top:Hb},hn);
 headgearOn(v,{...h,top:Hb+1},s.parts.hat,c);
 PART(b,body,v,[Wb/2,1,Lb/2],'torso');
 b.legs=[];
 for(const sd of [1,-1]){
  const fj=J(b,body,sd*(Wb/2-1.5),-.5,Lb/2-2,sd>0?'legFL':'legFR');PART(b,fj,new Vox().box(0,0,0,1,2,1,c.main).set(0,0,1,c.skin),[0.5,1,0.5],'fleg');b.legs.push({j:fj,side:sd,ph:0,front:true});
  const hj=J(b,body,sd*(Wb/2-.5),1,-Lb/2+2,sd>0?'legBL':'legBR');
  const lv=new Vox().box(0,0,0,2,3,4,c.main);lv.box(0,-1,1,2,1,4,c.second);lv.set(sd>0?1:0,-1,5,c.skin);
  PART(b,hj,lv,[1,1.5,2],'bleg');b.legs.push({j:hj,side:sd,ph:0,back:true});
 }
 const wg=tr(s,k,'wings');if(wg!=='none')addWings(b,body,Wb/2-1,Hb-1,-1,wg,D(6*W,4),D(4*H,3),shade(c.trim,.7),c.trim);
}

/* ---------- serpents, worms, grubs, centipedes, eels ---------- */
const SERPENT_KINDS={
 snake:{n:'Snake',th:3,sl:3,cnt:9,hs:4,hl:5,raise:1,mouth:'fangs',pattern:'stripes'},
 grub:{n:'Grub',th:5,sl:2,cnt:5,hs:5,hl:4,taper:1,mouth:'fangs',legs:1},
 worm:{n:'Sandworm',th:6,sl:3,cnt:7,hs:7,hl:4,upright:1,mouth:'teeth'},
 centipede:{n:'Centipede',th:2,sl:2,cnt:10,hs:3,hl:3,legs:2,mouth:'fangs',antenna:1},
 eel:{n:'Eel',th:3,sl:3,cnt:8,hs:3,hl:5,fin:1,float:1}};
function buildSerpent(b,s,c,k){
 const H=s.H,W=s.W;b.gait=k.upright?'worm':'serpent';
 const th=D(k.th*W,2),sl=D(k.sl*H,1),n=Math.max(3,R(k.cnt*Math.sqrt(H))),Hs=D(k.hs*s.Hd,2),hl=D(k.hl*s.Hd,2),pat=tr(s,k,'pattern');
 const y0=k.upright?0:th/2+(k.legs===2?1:0)+(k.float?th*2:0);if(k.float)b.hover=1;
 const root=J(b,b.rig,0,y0,0,'body');b.core=root;b.chain=[];
 if(k.upright){const mv=new Vox();const r=th+2;for(let x=-r;x<=r;x++)for(let z=-r;z<=r;z++){const d=Math.hypot(x,z);if(d<=r&&d>=th/2-.5)mv.set(x,0,z,hash3(x,0,z,1)<.4?c.second:shade(c.second,.85));if(d<=r-1.5&&d>=th/2+.5&&hash3(x,1,z,2)<.3)mv.set(x,1,z,c.second);}PART(b,root,mv,[0.5,0,0.5],'mound');}
 let p=root,prev=0;
 for(let i=0;i<n;i++){
  const t=k.upright?th:k.taper?Math.max(2,R(th*(1-i/(n+1)*.6))):(i>=n-2?Math.max(1,th-1-(i-(n-2))):th),v=new Vox();
  if(k.upright){v.box(0,0,0,t,sl,t,c.main);if(t>=3)for(let y=0;y<sl;y++){v.del(0,y,0).del(t-1,y,0).del(0,y,t-1).del(t-1,y,t-1);}for(let x=0;x<t;x++)for(let z=0;z<t;z++)v.paint(x,sl-1,z,c.second);for(let y=0;y<sl;y++)for(let x=1;x<t-1;x++)v.paint(x,y,t-1,c.second);}
  else{v.box(0,0,0,t,t,sl,c.main);if(t>=3)for(let z=0;z<sl;z++){v.del(0,0,z).del(t-1,0,z).del(0,t-1,z).del(t-1,t-1,z);}for(let x=0;x<t;x++)for(let z=0;z<sl;z++)v.paint(x,t>=3?0:0,z,c.second);
   if(pat==='stripes'&&i%2===0)for(let x=0;x<t;x++)for(let y=1;y<t;y++)v.paint(x,y,sl-1,c.hair);
   if(k.legs)for(const xx of [-1,t]){v.set(xx,0,Math.floor(sl/2),c.skin);if(k.legs===2)v.set(xx<0?-2:t+1,-1,Math.floor(sl/2),c.skin);}
   if(k.fin)for(let z=0;z<sl;z++)v.set(Math.floor(t/2),t,z,c.trim);}
  if(pat!=='stripes')patternOn(v,pat,c.hair,{salt:50+i});
  if(tr(s,k,'spikes')!=='none'&&i%2===0)v.set(Math.floor(t/2),k.upright?Math.floor(sl/2):t,k.upright?0:Math.floor(sl/2),M.bone);
  const j=k.upright?J(b,p,0,prev,0,'seg'+i):J(b,p,0,0,i===0?-.5:-prev,'seg'+i);if(k.upright&&i>=n-3)j.rotation.x=.16;
  PART(b,j,v,k.upright?[t/2,0,t/2]:[t/2,th/2,sl],'segP'+i);b.chain.push(j);p=j;prev=sl;
 }
 const hh=Math.max(2,R(Hs*.75));
 let neck;
 if(k.upright){neck=J(b,p,0,prev,0,'neck');}
 else if(k.raise){const nb=J(b,root,0,0,0,'neckBase');nb.rotation.x=-.75;PART(b,nb,new Vox().box(0,0,0,th,th,4,c.main).box(0,0,0,th,1,4,c.second),[th/2,th/2,0],'neckP');neck=J(b,nb,0,0,3.5,'neck');neck.rotation.x=.75;}
 else neck=J(b,root,0,0,0,'neck');
 b.neck=neck;
 const hv=new Vox();
 if(k.upright){const S=Hs,L=hl;hv.box(0,0,0,S,S,L,c.main);for(let x=0;x<S;x++)for(let y=0;y<S;y++){const d=Math.hypot(x+.5-S/2,y+.5-S/2);if(d<S/2-1.2){hv.set(x,y,L-1,M.dark);hv.del(x,y,L-1);hv.set(x,y,L-2,M.tongue);}else if(d<S/2-.2)hv.set(x,y,L-1,(x+y)%2?M.teeth:c.second);}
  const e=isBright(c.eye)?glow(c.eye):hx(c.eye);hv.set(0,S-1,L-2,e).set(S-1,S-1,L-2,e);
  headgearOn(hv,{x0:0,x1:S-1,y0:0,top:S-1,z0:0,z1:L-1,f:L-1,ey:S-1,xl:0,xr:S-1},s.parts.hat,c);
  const hn=tr(s,k,'horns');if(hn!=='none')hornsOn(hv,{x0:0,x1:S-1,top:S-1,z0:0,z1:L-1,f:L-1,hz:1},hn);
  PART(b,neck,hv,[S/2,0,L/2],'head');}
 else{
  const HH=k.taper?Hs:hh;hv.box(0,0,0,Hs,HH,hl,c.main);if(Hs>=4)for(let z=0;z<hl;z++){hv.del(0,HH-1,z).del(Hs-1,HH-1,z);if(k.taper)hv.del(0,0,z).del(Hs-1,0,z);}
  const hb=hv.bounds();for(let x=0;x<Hs;x++)for(let z=0;z<hl;z++)hv.paint(x,hb.y0,z,c.second);
  const f=hb.z1,ey=Math.max(hb.y0+1,hb.y1-1),h={x0:0,x1:Hs-1,y0:hb.y0,top:hb.y1,z0:0,z1:f,f,ey,xl:Hs>=5?1:0,xr:Hs>=5?Hs-2:Hs-1,my:hb.y0+(k.taper?1:0),mz:f};
  headParts(b,hv,h,s,k,c,{noEars:true});
  if(k.antenna)for(const sx of [0,Hs-1])for(let i=1;i<=3;i++)hv.set(sx+(sx?i>2?1:0:i>2?-1:0),hb.y1+i,f-1+Math.floor(i/2),c.hair);
  if(!k.taper&&k.raise)hv.set(Math.floor(Hs/2),0,f+1,M.tongue).set(Math.floor(Hs/2),0,f+2,M.tongue);
  PART(b,neck,hv,[Hs/2,th/2,0],'head');}
 const wg=tr(s,k,'wings');if(wg!=='none')addWings(b,k.upright?b.chain[Math.max(0,n-2)]:b.chain[0],th/2,k.upright?sl/2:th/2,0,wg,D(7*W,4),D(5*H,3),shade(c.trim,.7),c.trim);
}

/* ---------- birds ---------- */
const BIRD_KINDS={
 chicken:{n:'Chicken',bw:5,bh:6,bl:7,leg:3,hs:4,neck:0,comb:1,tail:'feathers',wl:5},
 owl:{n:'Owl',bw:6,bh:8,bl:6,leg:2,hs:6,neck:0,ears:'pointed',eyes:'big',tail:'short',wl:6,merged:1},
 crow:{n:'Crow',bw:4,bh:4,bl:7,leg:3,hs:4,neck:0,tail:'feathers',wl:7},
 gull:{n:'Gull',bw:4,bh:4,bl:8,leg:3,hs:4,neck:0,tail:'feathers',wl:9},
 heron:{n:'Heron',bw:4,bh:5,bl:7,leg:9,hs:3,neck:6,beak:4,crest:1,tail:'short',wl:8},
 duck:{n:'Duck',bw:5,bh:4,bl:8,leg:2,hs:4,neck:2,flat:1,tail:'short',wl:6}};
function buildBird(b,s,c,k){
 const H=s.H,W=s.W;b.gait='bird';
 const Lg=D(k.leg*H,1),Bw=D(k.bw*W,3),Bh=D(k.bh*H,3),Bl=D(k.bl*(H+W)/2,4),Hs=D(k.hs*s.Hd,3);
 const body=J(b,b.rig,0,Lg+Bh/2,0,'body');b.core=body;
 const v=new Vox().ell(0,0,0,Bw,Bh,Bl,c.main);
 for(const q of v.list())if(q[2]>=Bl*.55&&q[1]<Bh*.6)q[3]=hx(c.second);
 bodyExtras(b,s,k,c,v,{salt:61});
 PART(b,body,v,[Bw/2,Bh/2,Bl/2],'torso');
 b.legs=[];
 for(const sd of [1,-1]){const j=J(b,body,sd*Math.max(.5,Bw/4),-Bh/2+1,0,sd>0?'hipL':'hipR');
  const lv=new Vox();for(let y=0;y<Lg+1;y++)lv.set(0,y,0,c.skin);lv.set(0,0,1,c.skin).set(0,0,2,c.skin).set(0,0,-1,c.skin);if(Bw>=5)lv.set(sd>0?1:-1,0,1,c.skin);
  PART(b,j,lv,[0.5,Lg+1,0.5],'leg');b.legs.push({j,side:sd,ph:sd>0?0:.5});}
 let neck;
 if(k.neck){const nl=D(k.neck*H,1),nj=J(b,body,0,Bh/2-1,Bl/2-1.5,'neckBase');nj.rotation.x=k.flat?.3:.15;PART(b,nj,new Vox().box(0,0,0,k.flat?2:1,nl,k.flat?2:1,c.main),[k.flat?1:.5,0,k.flat?1:.5],'neckP');neck=J(b,nj,0,nl-.5,0,'neck');neck.rotation.x=-.15;}
 else if(k.merged)neck=J(b,body,0,Bh/2-1.5,0,'neck');
 else neck=J(b,body,0,Bh/2-1,Bl/2-1,'neck');
 b.neck=neck;
 const hv=new Vox();if(k.merged)hv.box(0,0,0,Hs,Hs,Hs,c.main);else hv.box(0,0,0,Hs,Hs,Hs,c.main);
 if(k.merged)for(let x=1;x<Hs-1;x++)for(let y=1;y<Hs-1;y++)hv.paint(x,y,Hs-1,c.second);
 const f=Hs-1,ey=Math.max(1,Math.floor(Hs*.55)),xl=0,xr=Hs-1,cx=Math.floor((Hs-1)/2);
 const h={x0:0,x1:Hs-1,y0:0,top:Hs-1,z0:0,z1:Hs-1,f,ey,xl:k.merged?1:xl,xr:k.merged?Hs-2:xr,my:ey-1,mz:f};
 eyesOn(hv,h,tr(s,k,'eyes'),c.eye);
 const bl=D((k.beak||2)*s.Hd,1),mo=tr(s,k,'mouth');
 if(mo==='auto'||mo==='beak'||mo==='none'){for(let z=1;z<=bl;z++){hv.set(cx,ey-1,f+z,z===bl?shade(c.skin,.8):c.skin);if(k.flat||Hs%2===0)hv.set(cx+1,ey-1,f+z,c.skin);if(z<=Math.ceil(bl/2)&&!k.flat)hv.set(cx,ey-2,f+z,shade(c.skin,.82));}}
 else mouthOn(hv,h,mo,c);
 if(k.comb){for(let z=1;z<Hs-1;z++)hv.set(cx,Hs,z,M.red);hv.set(cx,Hs+1,2,M.red);hv.set(cx,ey-2,f+1,M.red).set(cx,ey-3,f+1,M.red);}
 if(k.crest)for(let i=0;i<3;i++)hv.set(cx,Hs-1-i,-1-i,c.hair);
 const ea=tr(s,k,'ears');if(ea!=='none')earsOn(hv,{...h,ez:1},ea,c.main,c.second);
 const hn=tr(s,k,'horns');if(hn!=='none')hornsOn(hv,h,hn);
 headgearOn(hv,h,s.parts.hat,c);
 PART(b,neck,hv,[Hs/2,0,Hs/2],'head');
 const tl=tr(s,k,'tail');if(tl!=='none'){const tj=J(b,body,0,Bh/2-1.5,-Bl/2+.5,'tail');tj.rotation.x=k.comb?-.9:-.2;PART(b,tj,tailVox(tl==='feathers'?'feathers':tl,D(4*H,2),1,c.hair,shade(c.hair,.8)),[0.5,0.5,0.5],'tailP');b.tail=[tj];}
 b.wings=[];const wl=D(k.wl*W,3),wh=D(Bh*.8,2);
 for(const sd of [1,-1]){const w=J(b,body,sd*(Bw/2-.2),Bh/2-1,Bl*.3,sd>0?'wingL':'wingR');w.rotation.order='YZX';w.rotation.y=PI/2;w.rotation.z=-.15;
  PART(b,w,wingVox('feather',wl,wh,c.hair,shade(c.main,.9)),[0,.5,.5],sd>0?'wingPL':'wingPR');b.wings.push({j:w,side:sd,fold:1});}
}

/* ---------- bats and small dragons (fly all the time) ---------- */
const BAT_KINDS={
 bat:{n:'Bat',bw:4,bh:4,bd:4,hs:4,span:8,ears:'big',snout:1,mouth:'fangs'},
 dragonling:{n:'Dragonling',bw:4,bh:5,bd:5,hs:4,span:9,snout:2,horns:'nubs',tail:'spiked',ears:'none'},
 moth:{n:'Moth',bw:3,bh:4,bd:4,hs:3,span:8,snout:0,ears:'none',bug:1,antenna:1}};
function buildBat(b,s,c,k){
 const H=s.H,W=s.W;b.gait='flyer';
 const Wb=D(k.bw*W,3),Hb=D(k.bh*H,3),Db=D(k.bd*W,3),Hs=D(k.hs*s.Hd,3),span=D(k.span*W,5),wh=D(4*H,3),Ll=D(2*H,1);
 const body=J(b,b.rig,0,Ll+4+Hb/2,0,'body');b.core=body;
 const v=new Vox().box(0,0,0,Wb,Hb,Db,c.main);
 for(const x of [0,Wb-1])for(const z of [0,Db-1]){v.del(x,0,z);v.del(x,Hb-1,z);}
 for(let y=0;y<Math.ceil(Hb*.6);y++)for(let x=1;x<Wb-1;x++)v.paint(x,y,Db-1,c.second);
 if(k.bug)for(let y=0;y<Hb;y+=2)for(let x=0;x<Wb;x++)for(let z=0;z<Db;z++)v.paint(x,y,z,shade(c.main,.8));
 bodyExtras(b,s,k,c,v,{salt:71});
 PART(b,body,v,[Wb/2,Hb/2,Db/2],'torso');
 const neck=J(b,body,0,Hb/2-.5,.5,'neck');b.neck=neck;
 const hv=new Vox().box(0,0,0,Hs,Hs,Hs,c.main);
 const mid=Math.floor((Hs-1)/2),sn=Hs%2?[mid]:[mid,mid+1],sl=k.snout?D(k.snout*s.Hd,1):0;
 for(const x of sn)for(let z=0;z<sl;z++){hv.set(x,0,Hs+z,c.skin);hv.set(x,1,Hs+z,c.skin);}
 const ey=Math.min(Hs-1,Math.max(1,Math.floor(Hs*.5))),xl=Hs>=5?1:0,xr=Hs-1-xl;
 const h={x0:0,x1:Hs-1,y0:0,top:Hs-1,z0:0,z1:Hs-1,f:Hs-1,ey,xl,xr,my:0,mz:Hs-1+sl,ez:1,hz:1};
 headParts(b,hv,h,s,k,c,{earCol:c.main});
 if(k.antenna)for(const sx of [0,Hs-1])for(let i=1;i<=3;i++)hv.set(sx+(sx?1:-1)*Math.floor(i/2),Hs-1+i,Hs-1,c.hair);
 PART(b,neck,hv,[Hs/2,0,Hs/2],'head');
 const L1=Math.ceil(span*.45),L2=span-L1+1,edge=shade(c.main,.85);b.wings=[];
 const type=tr(s,k,'wings')==='none'?(k.bug?'bug':'bat'):tr(s,k,'wings');
 const mem=type==='bug'?mixc(c.hair,0xffffff,.45):c.hair;
 for(const sd of [1,-1]){
  const sh=J(b,body,sd*(Wb/2-.3),Hb/2-1,0,sd>0?'wingL':'wingR');sh.rotation.order='YZX';sh.rotation.y=sd>0?.12:PI-.12;sh.rotation.z=.1;
  if(type==='bat'){PART(b,sh,wingVox('bat',L1,wh,edge,mem),[0,.5,.5],'wingIn');const el=J(b,sh,L1-.5,Math.floor((L1-1)*.55),0,sd>0?'elbowL':'elbowR');el.rotation.order='YZX';PART(b,el,wingVox('bat',L2,Math.max(2,wh-1),edge,mem),[0,.5,.5],'wingOut');b.wings.push({j:sh,el,side:sd});}
  else{PART(b,sh,wingVox(type,span,wh+1,edge,mem),[0,.5,.5],'wingIn');b.wings.push({j:sh,side:sd});}
 }
 b.legs=[];for(const sd of [1,-1]){const hj=J(b,body,sd*Math.max(.5,Wb/2-1),-Hb/2+.5,0,sd>0?'hipL':'hipR');
  PART(b,hj,new Vox().box(0,0,0,1,Ll,1,c.second).set(0,-1,0,c.skin).set(0,-1,1,c.skin),[0.5,Ll,0.5],'leg');b.legs.push({j:hj,side:sd,ph:sd>0?0:.5});}
 const tl=tr(s,k,'tail');if(tl!=='none')tailChain(b,body,0,-Hb/2+1,-Db/2,tl,D(5*H,3),1,c.main,shade(c.main,.8),2);
}
/* ================= body plans, part 3: spiders, bugs, crabs, fish, slimes, floaters, plants ================= */
function line3(v,a,b,c,t){const n=Math.max(Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]),Math.abs(b[2]-a[2]),1);
 for(let i=0;i<=n;i++){const x=Math.round(a[0]+(b[0]-a[0])*i/n),y=Math.round(a[1]+(b[1]-a[1])*i/n),z=Math.round(a[2]+(b[2]-a[2])*i/n);if(t>1)v.box(x,y,z,t,t,1,c);else v.set(x,y,z,c);}return v;}
/* short hairs sticking out of the top and sides */
function fuzz(v,col,p,salt){const add=[];for(const [x,y,z] of v.list())for(const [dx,dy,dz] of [[1,0,0],[-1,0,0],[0,1,0],[0,0,-1]])if(!v.has(x+dx,y+dy,z+dz)&&hash3(x,y,z,(salt||3)+dx*3+dy*5+dz*7)<p)add.push([x+dx,y+dy,z+dz]);for(const [x,y,z] of add)v.set(x,y,z,col);}
/* paint the outermost cube on both sides of a row */
function sides(v,y,z,col){let a=1e9,b=-1e9;for(const [x,yy,zz] of v.m.values())if(yy===y&&zz===z){a=Math.min(a,x);b=Math.max(b,x);}if(a<1e9){v.paint(a,y,z,col);v.paint(b,y,z,col);}return [a,b];}
const eyeC=c=>isBright(c.eye)?glow(c.eye):hx(c.eye);
function antennae(v,x0,x1,top,z,col,len){for(const [x,sg] of [[x0,-1],[x1,1]])for(let i=1;i<=len;i++)v.set(x+sg*Math.floor(i/2),top+i,z+Math.floor(i/3),col);}

/* a jointed leg pair: up and out to the knee, then down to the floor; hip y is in world units above the floor */
function legPair(b,parent,o){
 for(const sd of [1,-1]){
  const hip=J(b,parent,sd*o.x,o.y,o.z,o.name+(sd>0?'L':'R'));hip.rotation.order='YZX';hip.rotation.y=-sd*o.fan;
  PART(b,hip,line3(new Vox(),[0,0,0],[sd*o.out,o.up,0],o.col,o.th||1),[.5,.5,.5],o.name+'U');
  const knee=J(b,hip,sd*o.out,o.up,0,o.name+'K'+(sd>0?'L':'R'));knee.rotation.order='YZX';
  const L=o.up+o.down,lv=line3(new Vox(),[0,0,0],[sd*o.spread,-L,0],o.col,o.th||1);lv.set(sd*o.spread,-L,0,o.tip);
  PART(b,knee,lv,[.5,.5,.5],o.name+'D');
  b.legs.push({j:hip,knee,side:sd,ph:((sd>0?0:.5)+(o.ph||0))%1,multi:1});
 }
}

/* ---------- spiders ---------- */
const SPIDER_KINDS={
 spider:{n:'Spider',ab:6,ce:4,leg:3,up:3,out:4,spread:2,eyes:'many',mouth:'fangs',pattern:'spots'},
 tarantula:{n:'Tarantula',ab:7,ce:5,leg:3,up:3,out:4,spread:3,th:2,eyes:'four',mouth:'fangs',hairy:1},
 widow:{n:'Widow',ab:7,ce:3,leg:4,up:4,out:5,spread:3,eyes:'four',mouth:'fangs',hour:1},
 jumper:{n:'Jumper',ab:5,ce:5,leg:2,up:2,out:3,spread:1,eyes:'big',mouth:'fangs',hairy:1,hop:1}};
function buildSpider(b,s,c,k){
 const H=s.H,W=s.W;b.gait=k.hop?'hop':'multi';
 const A=D(k.ab*W,3),Ce=D(k.ce*s.Hd,3),legH=D(k.leg*H,1),up=D(k.up*H,1)+(L4.get('body')?1:0),out=D(k.out*W,2),sp=D(k.spread*W,0),Ch=Math.max(2,Ce-1);
 const bodyY=legH+.5;
 const body=J(b,b.rig,0,bodyY,0,'body');b.core=body;b.neck=body;
 const cv=new Vox().box(0,0,0,Ce,Ch,Ce,c.main);if(Ce>=4)for(let z=0;z<Ce;z++){cv.del(0,Ch-1,z).del(Ce-1,Ch-1,z);}
 for(let x=0;x<Ce;x++)for(let z=0;z<Ce;z++)cv.paint(x,0,z,c.second);
 const h={x0:0,x1:Ce-1,y0:0,top:Ch-1,z0:0,z1:Ce-1,f:Ce-1,ey:Ch-1,xl:Ce>=5?1:0,xr:Ce>=5?Ce-2:Ce-1,my:Math.max(1,Ch-2),mz:Ce-1,hz:1,ez:1};
 eyesOn(cv,h,trE(s,k),c.eye);const mo=tr(s,k,'mouth');if(mo!=='none')mouthOn(cv,{...h,my:1},mo,c);
 const hn=tr(s,k,'horns');if(hn!=='none')hornsOn(cv,h,hn);headgearOn(cv,h,s.parts.hat,c);
 if(k.hairy)fuzz(cv,c.hair,.12,5);
 PART(b,body,cv,[Ce/2,Ch/2,Ce/2],'thorax');
 const abJ=J(b,body,0,.5,-Ce/2+.5,'abdomen');b.tail=[abJ];
 const av=new Vox().ell(0,0,0,A+1,A,A+2,c.main);
 if(k.hour){const cx=Math.floor((A+1)/2);for(const q of av.list())if(q[1]===0&&Math.abs(q[0]+.5-(A+1)/2)<=(Math.abs(q[2]+.5-(A+2)/2)<1?.6:1.6)&&Math.abs(q[2]+.5-(A+2)/2)<2.2)q[3]=hx(M.red);}
 patternOn(av,tr(s,k,'pattern'),c.hair,{salt:9});spikesOn(av,tr(s,k,'spikes'),M.bone);if(k.hairy)fuzz(av,c.hair,.1,7);
 PART(b,abJ,av,[(A+1)/2,A*.35,A+2],'abdomenP');
 b.legs=[];const fans=[.75,.28,-.22,-.65];
 for(let i=0;i<4;i++)legPair(b,body,{name:'leg'+i,x:Ce/2-.5,y:0,z:Ce/2-1-i*Math.max(.8,(Ce-1)/3),fan:fans[i],out,up,down:bodyY-.5,spread:sp,col:i===0?c.second:c.main,tip:c.second,th:k.th,ph:(i%2)*.5});
 const wg=tr(s,k,'wings');if(wg!=='none')addWings(b,abJ,(A+1)/2-1,A*.6,-A*.4,wg,D(6*W,4),D(4*H,3),shade(c.trim,.7),c.trim);
}

/* ---------- insects ---------- */
const INSECT_KINDS={
 beetle:{n:'Beetle',bw:7,bh:5,bl:8,hs:4,leg:2,up:1,out:2,spread:1,mouth:'fangs',horns:'unicorn',shell:1},
 ladybug:{n:'Ladybug',bw:7,bh:4,bl:7,hs:3,leg:1,up:1,out:2,spread:0,shell:1,pattern:'spots',dots:1},
 ant:{n:'Ant',bw:3,bh:3,bl:4,hs:4,leg:3,up:2,out:3,spread:1,mouth:'fangs',ant:1},
 bee:{n:'Bee',bw:4,bh:4,bl:6,hs:3,hover:1,wings:'bug',stripes:1,stinger:1,fuzzy:1},
 firefly:{n:'Firefly',bw:3,bh:3,bl:5,hs:3,hover:1,wings:'bug',glowtail:1},
 mantis:{n:'Mantis',bw:3,bh:3,bl:7,hs:4,leg:4,up:2,out:3,spread:1,mantis:1,eyes:'big'}};
function buildInsect(b,s,c,k){
 const H=s.H,W=s.W;b.gait=k.hover?'hover':'multi';
 const Bw=D(k.bw*W,2),Bh=D(k.bh*H,2),Bl=D(k.bl*(H+W)/2,3),Hs=D(k.hs*s.Hd,2);
 const legH=k.hover?0:D(k.leg*H,1),up=k.hover?0:D(k.up*H,1),out=k.hover?0:D(k.out*W,1),sp=k.hover?0:D(k.spread*W,0);
 const bodyY=k.hover?Bh/2+5:(k.mantis?legH+.5:legH+.5+(k.shell?Math.floor(Bh/2)-1:0));
 const body=J(b,b.rig,0,bodyY,0,'body');b.core=body;if(k.hover)b.hover=1;
 /* thorax (the legs hang off it) */
 const Tw=k.shell?Bw-2:Math.max(2,Bw-1),Th=k.shell?Math.max(2,Bh-2):Math.max(2,Bh-1),Tl=k.ant?D(3*W,2):k.mantis?2:Math.max(2,Math.floor(Bl/3));
 const tv=new Vox().box(0,0,0,Tw,Th,Tl,c.second);
 if(k.mantis){tv.box(0,0,0,Tw,D(5*H,3),Tl,c.main);}
 PART(b,body,tv,[Tw/2,Th/2,Tl/2],'thorax');
 /* abdomen behind */
 const abJ=J(b,body,0,k.mantis?0:.5,-Tl/2,'abdomen');b.tail=[abJ];
 const al=k.ant?D(5*W,3):k.mantis?D(6*H,4):Bl,aw=k.ant?Bw+1:Bw,ah=k.ant?Bh+1:Bh;
 const av=new Vox();
 if(k.shell){av.ell(0,0,0,aw,ah,al,c.main);const cx=(aw-1)/2;for(const q of av.list()){if(q[1]===0)q[3]=hx(c.second);else if(Math.abs(q[0]-cx)<.6&&q[1]>ah*.5)q[3]=hx(shade(c.main,.6));}
  if(k.dots)for(const q of av.list())if(q[1]>1&&hash3(q[0]>>1,q[1]>>1,q[2]>>1,31)<.25)q[3]=hx(c.hair);}
 else{av.ell(0,0,0,aw,ah,al,c.main);if(k.stripes)for(const q of av.list())if(q[2]%3===1)q[3]=hx(c.hair);
  if(k.glowtail)for(const q of av.list())if(q[2]<al*.45)q[3]=glow(c.trim);
  if(k.fuzzy)fuzz(av,c.main,.08,11);}
 if(!k.dots)patternOn(av,tr(s,k,'pattern'),c.hair,{salt:12});spikesOn(av,tr(s,k,'spikes'),M.bone);
 if(k.stinger)av.set(Math.floor(aw/2),Math.floor(ah/2)-1,-1,M.dark).set(Math.floor(aw/2),Math.floor(ah/2)-1,-2,M.dark);
 const ap=k.shell?[aw/2,ah*.45,al*.85]:k.mantis?[aw/2,ah/2,al]:[aw/2,ah/2,al];
 PART(b,abJ,av,ap,'abdomenP');if(k.mantis)abJ.rotation.x=.15;
 /* head */
 const neck=J(b,body,0,k.mantis?D(5*H,3)-1:.5,Tl/2-(k.shell?1:0),'neck');b.neck=neck;
 const hv=new Vox().box(0,0,0,Hs,Math.max(2,Hs-1),Hs,c.main),Hh=Math.max(2,Hs-1);
 for(let x=0;x<Hs;x++)for(let z=0;z<Hs;z++)hv.paint(x,0,z,c.second);
 const h={x0:0,x1:Hs-1,y0:0,top:Hh-1,z0:0,z1:Hs-1,f:Hs-1,ey:Hh-1,xl:0,xr:Hs-1,my:0,mz:Hs-1,hz:0,ez:0};
 const es=trE(s,k);
 if(k.mantis&&es==='big'){const e=eyeC(c);hv.set(-1,Hh-1,Hs-2,e).set(Hs,Hh-1,Hs-2,e).set(-1,Hh-2,Hs-2,e).set(Hs,Hh-2,Hs-2,e);}
 else if(es==='auto'&&Hs<=4){const e=eyeC(c);hv.set(-1,Hh-1,Hs-1,e).set(Hs,Hh-1,Hs-1,e);}
 else eyesOn(hv,h,es,c.eye);
 const mo=tr(s,k,'mouth');if(mo==='fangs'){hv.set(0,0,Hs,M.dark).set(Hs-1,0,Hs,M.dark).set(1,0,Hs+1,M.dark).set(Hs-2,0,Hs+1,M.dark);}else if(mo!=='none')mouthOn(hv,h,mo,c);
 antennae(hv,0,Hs-1,Hh-1,Hs-1,c.hair,k.ant||k.mantis?3:4);
 const hn=tr(s,k,'horns');if(hn!=='none')hornsOn(hv,{...h,hz:Hs-1},hn);headgearOn(hv,h,s.parts.hat,c);
 PART(b,neck,hv,[Hs/2,Hh/2,0],'head');
 /* legs */
 b.legs=[];
 if(k.hover){for(let i=0;i<3;i++)for(const sd of [1,-1]){const j=J(b,body,sd*(Tw/2-.5),-Th/2,Tl/2-.5-i*(Tl-1)/2,'leg'+i+(sd>0?'L':'R'));PART(b,j,line3(new Vox(),[0,0,0],[sd,-2,-1],c.second,1),[.5,1,.5],'legP');b.legs.push({j,side:sd,ph:(i%2)*.5+(sd>0?0:.5),dangle:1});}}
 else{const pairs=k.mantis?2:3,fans=pairs===2?[.15,-.55]:[.6,0,-.6];
  for(let i=0;i<pairs;i++)legPair(b,body,{name:'leg'+i,x:Tw/2-.5,y:k.mantis?-.5:0,z:k.mantis?-.5-i*1.2:Tl/2-.5-i*(Tl-1)/Math.max(1,pairs-1),fan:fans[i],out,up,down:bodyY-.5+(k.mantis?-.5:0),spread:sp,col:c.second,tip:c.second,ph:(i%2)*.5});}
 /* mantis claws as arms (they strike) */
 if(k.mantis){b.arms=[];const ay=D(5*H,3)-2;
  for(const sd of [1,-1]){const sh=J(b,body,sd*(Tw/2),ay,Tl/2-.5,sd>0?'shL':'shR');sh.rotation.x=-.9;
   const av2=new Vox().box(0,0,0,1,D(4*H,3),1,c.main);const L=D(4*H,3);for(let i=0;i<3;i++)av2.set(0,L-1-i,1+(i===2?1:0),c.trim);av2.set(0,L,1,c.trim).set(0,L,2,c.trim).set(0,L-1,2,M.bone);
   PART(b,sh,av2,[.5,0,.5],'claw');b.arms.push({j:sh,side:sd,up:1});}}
 const wg=tr(s,k,'wings');if(wg!=='none'){const mem=mixc(c.hair,0xffffff,.5);
  addWings(b,body,Tw/2-.5,Th/2,0,wg,D((k.hover?6:5)*W,4),D(3*H,2),shade(c.trim,.75),wg==='bug'?mem:c.trim);
  if(k.shell){for(const w of b.wings)w.j.rotation.z=-.1;b.wingFold=1;}}
}

/* ---------- crabs, hermits, scorpions, lobsters ---------- */
const CRAB_KINDS={
 crab:{n:'Crab',bw:8,bh:3,bl:6,leg:2,up:1,out:2,claw:3,stalks:1},
 hermit:{n:'Hermit',bw:4,bh:3,bl:4,leg:2,up:1,out:2,claw:2,stalks:1,shell:1},
 scorpion:{n:'Scorpion',bw:5,bh:2,bl:8,leg:2,up:2,out:3,claw:3,tail:'stinger',pairs:4},
 lobster:{n:'Lobster',bw:4,bh:3,bl:10,leg:2,up:1,out:2,claw:4,antenna:1,fan:1}};
function buildCrab(b,s,c,k){
 const H=s.H,W=s.W;b.gait='multi';
 const Bw=D(k.bw*W,3),Bh=D(k.bh*H,2),Bl=D(k.bl*(H+W)/2,3),legH=D(k.leg*H,1),up=D(k.up*H,1),out=D(k.out*W,1),cl=D(k.claw*s.Hd,2);
 const bodyY=legH+.5+Math.floor(Bh/2);
 const body=J(b,b.rig,0,bodyY,0,'body');b.core=body;b.neck=body;
 const v=new Vox().box(0,0,0,Bw,Bh,Bl,c.main);
 if(Bw>=6)for(let y=0;y<Bh;y++){v.del(0,y,0).del(Bw-1,y,0).del(0,y,Bl-1).del(Bw-1,y,Bl-1);}
 if(Bh>=3)for(let z=0;z<Bl;z++){v.del(0,Bh-1,z).del(Bw-1,Bh-1,z);}
 for(let x=0;x<Bw;x++)for(let z=0;z<Bl;z++)v.paint(x,0,z,c.second);
 if(k.pairs===4||k.fan)for(let z=0;z<Bl;z+=2)for(let x=0;x<Bw;x++)v.paint(x,Bh-1,z,shade(c.main,.82));
 patternOn(v,tr(s,k,'pattern'),c.hair,{salt:17});spikesOn(v,tr(s,k,'spikes'),M.bone);
 const e=eyeC(c),cx0=Math.floor((Bw-1)/2)-1,cx1=Math.ceil((Bw-1)/2)+1,f=Bl-1,es=trE(s,k);
 if(k.stalks&&es==='auto'){for(const x of [cx0,cx1]){v.set(x,Bh,f-1,c.second).set(x,Bh+1,f-1,c.second).set(x,Bh+2,f-1,e);}}
 else eyesOn(v,{x0:0,x1:Bw-1,top:Bh-1,f,ey:Bh-1,xl:cx0,xr:cx1},es==='auto'?'auto':es,c.eye);
 const mo=tr(s,k,'mouth');if(mo!=='none')mouthOn(v,{x0:0,x1:Bw-1,my:Math.max(0,Bh-2),mz:f,f},mo,c);
 if(k.antenna)for(const [x,sg] of [[cx0,-1],[cx1,1]])for(let i=1;i<=6;i++)v.set(x+sg*Math.floor(i/3),Bh-1+Math.floor(i/2),f+i,c.trim);
 headgearOn(v,{x0:0,x1:Bw-1,top:Bh-1,z0:0,z1:Bl-1,f,ey:Bh-1,xl:cx0,xr:cx1},s.parts.hat,c);
 const hn=tr(s,k,'horns');if(hn!=='none')hornsOn(v,{x0:0,x1:Bw-1,top:Bh-1,z0:0,z1:Bl-1,f,hz:f-1},hn);
 PART(b,body,v,[Bw/2,Bh/2,Bl/2],'torso');
 if(k.shell){const sj=J(b,body,0,Bh/2-.5,-Bl/2+1,'shell');const sv=new Vox(),R0=D(4*W,3);
  for(let y=0;y<R0*2;y++){const r=Math.max(1,R(R0*(1-y/(R0*2.2))));const cz=Math.round(Math.sin(y*.9)*1.2),cx=Math.round(Math.cos(y*.9)*1.2);for(let x=-r;x<=r;x++)for(let z=-r;z<=r;z++)if(x*x+z*z<=r*r+.5)sv.set(x+cx,y,z+cz-r,(y%3===0)?c.trim:c.hair);}
  PART(b,sj,sv,[.5,0,.5],'shellP');sj.rotation.x=-.5;b.tail=[sj];}
 b.legs=[];const pairs=k.pairs||3,fans=pairs===4?[.5,.15,-.2,-.55]:[.45,0,-.45];
 for(let i=0;i<pairs;i++)legPair(b,body,{name:'leg'+i,x:Bw/2-.5,y:-Bh/2+.5,z:Bl/2-1.5-i*Math.max(1,(Bl-3)/(pairs-1)),fan:fans[i],out,up,down:bodyY-Bh/2,spread:1,col:c.main,tip:c.second,ph:(i%2)*.5});
 /* claws: an arm out front, then a pincer with a moving finger */
 b.claws=[];b.arms=[];
 for(const sd of [1,-1]){
  const sh=J(b,body,sd*(Bw/2-1),0,Bl/2-.5,sd>0?'shL':'shR');sh.rotation.y=-sd*.35;
  const aL=Math.max(2,cl);PART(b,sh,new Vox().box(0,0,0,1,1,aL,c.main),[.5,.5,0],'arm');
  const hand=J(b,sh,0,0,aL,sd>0?'handL':'handR');hand.rotation.y=sd*.5;
  const cw=Math.max(2,Math.ceil(cl*.7)),hv=new Vox().box(0,0,0,cw,cw,cl,c.main);for(let z=0;z<cl;z++)hv.paint(sd>0?cw-1:0,0,z,c.second);
  for(let z=cl;z<cl+cl;z++)hv.set(sd>0?0:cw-1,0,z,c.trim);
  PART(b,hand,hv,[cw/2,cw/2,0],'pincer');
  const pin=J(b,hand,0,cw/2-.5,cl-.5,sd>0?'pinL':'pinR');const pv=new Vox();for(let z=0;z<cl;z++)pv.set(sd>0?cw-1:0,0,z,z===cl-1?c.trim:c.main);
  PART(b,pin,pv,[cw/2,.5,0],'finger');pin.rotation.x=-.35;
  b.claws.push({j:sh,hand,pin,side:sd});b.arms.push({j:sh,side:sd,claw:1});
 }
 if(k.tail){const tl=tr(s,k,'tail');let p=body,pz=-Bl/2+.5,py=0;b.tail=[];const n=5,tw=Math.max(1,Math.floor(Bw/3));
  for(let i=0;i<n;i++){const j=J(b,p,0,py,pz,'tail'+i);j.rotation.x=i===0?.35:.62;const tv=new Vox().box(0,0,0,tw,tw,2,c.main);if(i===n-1){tv.set(Math.floor(tw/2),0,-1,tl==='none'?c.main:c.trim).set(Math.floor(tw/2),-1,-2,M.dark);}
   PART(b,j,tv,[tw/2,tw/2,2],'tailP'+i);b.tail.push(j);p=j;pz=-2;py=0;}}
 if(k.fan){const j=J(b,body,0,-Bh/2+1,-Bl/2,'tail');const tv=new Vox();for(let i=0;i<4;i++){const w=1+i;for(let x=-w;x<=w;x++)tv.set(x,0,-i,i===3?c.trim:c.main);}PART(b,j,tv,[.5,.5,0],'fanP');b.tail=[j];}
}

/* ---------- fish (swim in the air) ---------- */
const FISH_KINDS={
 fish:{n:'Fish',bw:3,bh:5,bl:7,tl:3,fins:2},
 pike:{n:'Pike',bw:3,bh:3,bl:12,tl:3,fins:1,mouth:'teeth'},
 puffer:{n:'Puffer',bw:7,bh:7,bl:7,tl:2,fins:1,spikes:'spiky'},
 angler:{n:'Angler',bw:6,bh:6,bl:7,tl:2,fins:1,mouth:'teeth',lure:1},
 koi:{n:'Koi',bw:4,bh:4,bl:9,tl:4,fins:2,pattern:'patches'}};
function buildFish(b,s,c,k){
 const H=s.H,W=s.W;b.gait='fish';b.hover=1;
 const Bw=D(k.bw*W,2),Bh=D(k.bh*H,3),Bl=D(k.bl*(H+W)/2,4);
 const body=J(b,b.rig,0,Bh/2+4,0,'body');b.core=body;b.neck=body;
 const v=new Vox().ell(0,0,0,Bw,Bh,Bl,c.main,1.15);
 for(const q of v.list())if(q[1]<Bh*.38)q[3]=hx(c.second);
 patternOn(v,tr(s,k,'pattern'),c.hair,{salt:23});spikesOn(v,tr(s,k,'spikes'),M.bone,{noFront:1});
 const ez=Math.floor(Bl*.72),ey=Math.floor(Bh*.6),es=trE(s,k);
 if(es==='auto'||es==='big'){const [a,bb]=sides(v,ey,ez,eyeC(c));if(es==='big'||Bh>=6){v.paint(a,ey,ez-1,M.white);v.paint(bb,ey,ez-1,M.white);}}
 else eyesOn(v,{x0:0,x1:Bw-1,top:Bh-1,f:v.bounds().z1,ey,xl:0,xr:Bw-1},es,c.eye);
 const mo=tr(s,k,'mouth'),fz=v.bounds().z1,my=Math.floor(Bh*.35);
 if(mo==='teeth'){for(let x=0;x<Bw;x++){v.front(x,my,M.dark);v.set(x,my+1,fz+1,(x%2)?M.teeth:c.main);v.set(x,my-1,fz+1,(x%2)?c.main:M.teeth);}}
 else if(mo!=='none')mouthOn(v,{x0:0,x1:Bw-1,my,mz:fz,f:fz},mo,c);
 else for(let x=Math.floor((Bw-1)/2);x<=Math.ceil((Bw-1)/2);x++)v.front(x,my,M.dark);
 for(let z=Math.floor(Bl*.25);z<Math.floor(Bl*.7);z++){const t=v.bounds().y1;v.set(Math.floor((Bw-1)/2),Bh-1+(z%3===0?1:0),z,c.trim);v.set(Math.floor((Bw-1)/2),Bh,z,c.trim);}
 if(k.lure){const cx=Math.floor((Bw-1)/2);for(let i=0;i<4;i++)v.set(cx,Bh+i,fz-1+Math.floor(i/2),M.dark);v.set(cx,Bh+4,fz+2,glow(c.trim)).set(cx,Bh+3,fz+2,glow(c.trim));}
 headgearOn(v,{x0:0,x1:Bw-1,top:Bh-1,z0:0,z1:Bl-1,f:fz,ey,xl:0,xr:Bw-1},s.parts.hat,c);
 const hn=tr(s,k,'horns');if(hn!=='none')hornsOn(v,{x0:0,x1:Bw-1,top:Bh-1,z0:0,z1:Bl-1,f:fz,hz:ez},hn);
 PART(b,body,v,[Bw/2,Bh/2,Bl/2],'torso');
 const tj=J(b,body,0,0,-Bl/2+.5,'tail');const tl=D(k.tl*H,2),tv=new Vox();
 for(let i=0;i<tl;i++){const hh=1+i;for(let y=-hh;y<=hh;y++)if(i<tl-1||Math.abs(y)>=1)tv.set(0,y,-i,i>=tl-1?c.trim:c.main);}
 PART(b,tj,tv,[.5,.5,0],'tailP');b.tail=[tj];
 b.wings=[];for(const sd of [1,-1]){const w=J(b,body,sd*(Bw/2-.3),-1,Bl*.15,sd>0?'finL':'finR');w.rotation.order='YZX';w.rotation.y=sd>0?-.7:PI+.7;w.rotation.z=-.4;
  const fv=new Vox();for(let i=0;i<k.fins+1;i++)for(let y=0;y<=1;y++)if(!(i===k.fins&&y===1))fv.set(i,-y,0,c.trim);PART(b,w,fv,[0,.5,.5],'fin');b.wings.push({j:w,side:sd,fin:1});}
 const wg=tr(s,k,'wings');if(wg!=='none')addWings(b,body,Bw/2-.5,Bh/2-1,0,wg,D(6*W,4),D(4*H,3),shade(c.trim,.7),c.trim);
}

/* ---------- slimes ---------- */
const SLIME_KINDS={
 drop:{n:'Drop',w:8,h:7,shape:'drop'},
 cube:{n:'Cube',w:8,h:8,shape:'cube',core:1},
 cone:{n:'Spitter',w:7,h:7,shape:'cone',spout:1},
 puddle:{n:'Puddle',w:11,h:3,shape:'puddle',eyes:'many'},
 king:{n:'King',w:12,h:10,shape:'drop',hat:'crown'}};
function buildSlime(b,s,c,k){
 const H=s.H,W=s.W;b.gait='slime';
 const Wd=D(k.w*W,4),Hh=D(k.h*H,2);
 const blob=J(b,b.rig,0,0,0,'body');b.core=blob;b.neck=blob;b.squash=blob;
 const v=new Vox(),cx=Wd/2;
 for(let x=0;x<Wd;x++)for(let z=0;z<Wd;z++)for(let y=0;y<Hh;y++){
  const dx=(x+.5-cx)/(Wd/2),dz=(z+.5-cx)/(Wd/2),r=Math.hypot(dx,dz),t=(y+.5)/Hh;let ok;
  if(k.shape==='cube')ok=Math.max(Math.abs(dx),Math.abs(dz))<=1&&!(Math.abs(dx)>.8&&Math.abs(dz)>.8&&(y===Hh-1||y===0));
  else if(k.shape==='cone')ok=r<=1.02*(1-Math.pow(t,1.3)*.75);
  else if(k.shape==='puddle')ok=r<=1.02*(1-t*.35);
  else ok=r<=1.04*Math.sqrt(Math.max(0,1-Math.pow(Math.max(0,t-.15)/.85,2.2)));
  if(ok)v.set(x,y,z,y===0?shade(c.main,.82):c.main);}
 for(const q of v.list())if(q[1]===Hh-1||(!v.has(q[0],q[1]+1,q[2])&&hash3(q[0],q[1],q[2],3)<.35))q[3]=hx(c.second);
 if(k.core){const m=Math.floor(Wd/2)-1;v.box(m,Math.floor(Hh/2)-1,m,2,2,2,glow(c.trim));}
 patternOn(v,tr(s,k,'pattern'),c.hair,{salt:29});spikesOn(v,tr(s,k,'spikes'),c.hair,{noFront:1});
 const ey=Math.max(1,Math.floor(Hh*(k.shape==='cone'?.45:.55))),xl=Math.floor(Wd*.3),xr=Wd-1-Math.floor(Wd*.3);
 let fz=-1e9;for(const [x,y,z] of v.m.values())if(y===ey&&x===xl)fz=Math.max(fz,z);
 const h={x0:0,x1:Wd-1,y0:0,top:Hh-1,z0:0,z1:Wd-1,f:fz,ey,xl,xr,my:Math.max(0,ey-2),mz:fz,hz:Math.floor(Wd/2),ez:Math.floor(Wd/2)};
 const es=trE(s,k),e=eyeC(c);
 if(es==='auto'){for(const x of [xl,xr]){v.front(x,ey,M.white);v.front(x,ey+1,M.white);const z=v.front(x,ey,e);}}
 else eyesOn(v,h,es,c.eye);
 const mo=tr(s,k,'mouth');if(mo!=='none')mouthOn(v,h,mo,c);else for(let x=Math.floor(Wd/2)-1;x<=Math.ceil(Wd/2);x++)v.front(x,Math.max(0,ey-2),M.dark);
 if(k.spout){const t=Math.floor(Wd/2)-1;for(let y=Hh;y<Hh+2;y++)for(const [x,z] of [[t,t],[t+1,t],[t,t+1],[t+1,t+1]])v.set(x,y,z,c.main);v.set(t,Hh+1,t,M.dark).set(t+1,Hh+1,t+1,M.dark);}
 const hn=tr(s,k,'horns');if(hn!=='none')hornsOn(v,h,hn);
 const ea=tr(s,k,'ears');if(ea!=='none')earsOn(v,h,ea,c.main,c.second);
 headgearOn(v,{...h,top:v.bounds().y1},s.parts.hat,c);
 PART(b,blob,v,[Wd/2,0,Wd/2],'torso');
 const wg=tr(s,k,'wings');if(wg!=='none')addWings(b,blob,Wd/2-1,Hh*.6,-1,wg,D(6*W,4),D(4*H,3),shade(c.trim,.7),c.trim);
 const tl=tr(s,k,'tail');if(tl!=='none')tailChain(b,blob,0,1,-Wd/2+.5,tl,D(4*H,3),2,c.main,c.second,2);
}

/* ---------- floaters: eyes, skulls, bombs, flames, shades, wisps, jellies, ghosts ---------- */
const ORB_KINDS={
 eye:{n:'Eye',r:7,eye:1,tent:3},
 skull:{n:'Skull',r:6,skull:1},
 bomb:{n:'Bomb',r:6,bomb:1,ground:1},
 flame:{n:'Flame',r:6,flame:1},
 shade:{n:'Shade',r:6,ghost:1,dark:1},
 wisp:{n:'Wisp',r:4,wisp:1},
 jelly:{n:'Jelly',r:7,jelly:1,tent:5},
 ghost:{n:'Ghost',r:7,ghost:1}};
function buildOrb(b,s,c,k){
 const H=s.H,W=s.W;b.gait=k.ground?'hop':'hover';if(!k.ground)b.hover=1;
 const Rw=D(k.r*W,3),Rh=D(k.r*H,3);
 const body=J(b,b.rig,0,k.ground?Rh/2:Rh/2+(k.tent?7:4),0,'body');b.core=body;b.neck=body;
 const v=new Vox(),e=eyeC(c),es=trE(s,k);
 let h={x0:0,x1:Rw-1,y0:0,top:Rh-1,z0:0,z1:Rw-1,f:Rw-1,ey:Math.floor(Rh*.55),xl:Math.floor(Rw*.25),xr:Rw-1-Math.floor(Rw*.25),my:Math.floor(Rh*.28),mz:Rw-1,hz:Math.floor(Rw/2),ez:Math.floor(Rw/2)};
 const faceZ=(x,y)=>{let z=-1e9;for(const [xx,yy,zz] of v.m.values())if(xx===x&&yy===y)z=Math.max(z,zz);return z;};
 if(k.eye){v.ell(0,0,0,Rw,Rh,Rw,c.main);const cx=Math.floor((Rw-1)/2),cy=Math.floor((Rh-1)/2);
  for(const q of v.list()){const dx=q[0]-cx,dy=q[1]-cy;if(q[2]>=Rw*.55&&dx*dx+dy*dy<=Math.pow(Rw*.36,2))q[3]=hx(M.white);if(q[2]>=Rw*.6&&Math.abs(dx)<=.6+Rw*.08&&Math.abs(dy)<=.6+Rw*.08)q[3]=e;}
  for(const q of v.list())if(q[1]>=Rh-2&&q[2]<Rw*.6)q[3]=hx(c.second);
  h={...h,f:faceZ(cx,cy)};}
 else if(k.skull){v.box(0,1,0,Rw,Rh-1,Rw,M.bone);for(const [x,y] of [[0,Rh-1],[Rw-1,Rh-1]])for(let z=0;z<Rw;z++)v.del(x,y,z);
  const xl=h.xl,xr=h.xr,ey=Math.floor(Rh*.5);for(const x of [xl,xr])for(const dx of [0,x===xl?1:-1]){v.set(x+dx,ey,Rw-1,M.dark);v.set(x+dx,ey-1,Rw-1,M.dark);}
  if(isBright(c.eye)){v.set(xl,ey,Rw-1,e);v.set(xr,ey,Rw-1,e);}
  v.set(Math.floor((Rw-1)/2),ey-2,Rw-1,M.dark);for(let x=1;x<Rw-1;x++)v.paint(x,1,Rw-1,(x%2)?M.teeth:M.bone2);
  h={...h,f:Rw-1,ey,my:1};}
 else if(k.bomb){v.ell(0,0,0,Rw,Rh,Rw,c.main);for(const q of v.list())if(q[1]===Math.floor(Rh*.62))q[3]=hx(c.trim);
  const cx=Math.floor((Rw-1)/2);v.box(cx,Rh,cx,2,1,2,M.iron);v.set(cx,Rh+1,cx,M.wood2).set(cx+1,Rh+2,cx,M.wood2).set(cx+1,Rh+3,cx,glow(M.flame)).set(cx+1,Rh+4,cx,glow(0xfff1a8));
  h={...h,f:faceZ(h.xl,h.ey)};}
 else if(k.flame){const cx=(Rw-1)/2;for(let y=0;y<Rh+4;y++){const t=y/(Rh+3),r=(Rw/2)*(y<Rh*.4?Math.sqrt(.4+y/(Rh*.4)*.6):(1-(t-.3)/.7*.95));for(let x=0;x<Rw;x++)for(let z=0;z<Rw;z++){const d=Math.hypot(x-cx,z-cx);if(d<=r+.3&&(y<Rh||hash3(x,y,z,8)<.6))v.set(x,y,z,glow(d<r*.45?0xfff1a8:y>Rh*.7?c.second:c.main));}}
  h={...h,f:faceZ(h.xl,h.ey)};}
 else if(k.wisp){v.ell(0,0,0,Rw,Rh,Rw,glow(c.main));for(const q of v.list())if(q[1]>=Rh-1)q[3]=glow(mixc(c.main,0xffffff,.5));
  for(let i=1;i<4;i++)v.set(Math.floor(Rw/2),-i,Math.floor(Rw/2)-Math.floor(i/2),glow(shade(c.main,1-.15*i)));
  h={...h,f:faceZ(h.xl,h.ey)};}
 else if(k.jelly){for(let x=0;x<Rw;x++)for(let z=0;z<Rw;z++)for(let y=0;y<Rh;y++){const dx=(x+.5-Rw/2)/(Rw/2),dz=(z+.5-Rw/2)/(Rw/2),t=(y+.5)/Rh;if(dx*dx+dz*dz<=1.05*(1-t*t*.9)&&t>.2)v.set(x,y,z,y<=Rh*.35?c.second:c.main);}
  h={...h,f:faceZ(h.xl,h.ey)};}
 else if(k.ghost){const col=k.dark?0x1d1a24:c.main;for(let x=0;x<Rw;x++)for(let z=0;z<Rw;z++)for(let y=0;y<Rh+3;y++){const dx=(x+.5-Rw/2)/(Rw/2),dz=(z+.5-Rw/2)/(Rw/2),r=Math.hypot(dx,dz);const t=(y+.5)/(Rh+3);
   const ok=y<3?(r<=1&&((x+z+y)%2===0||y===2)):r<=1.04*Math.sqrt(Math.max(0,1-Math.pow(Math.max(0,t-.3)/.7,2.4)));if(ok)v.set(x,y,z,col);}
  h={...h,ey:Math.floor((Rh+3)*.62),my:Math.floor((Rh+3)*.42),top:v.bounds().y1};h.f=faceZ(h.xl,h.ey);h.mz=h.f;}
 if(!k.eye&&!k.skull){
  if(es==='auto'){const ee=k.dark||k.ghost&&!k.dark?e:e;for(const x of [h.xl,h.xr]){v.front(x,h.ey,ee);if(k.ghost||Rh>=6)v.front(x,h.ey+1,ee);}}
  else eyesOn(v,h,es,c.eye);
  const mo=tr(s,k,'mouth');if(mo!=='none')mouthOn(v,h,mo,c);else if(k.ghost||k.bomb||k.flame)for(let x=Math.floor((Rw-1)/2);x<=Math.ceil((Rw-1)/2);x++)v.front(x,h.my,k.flame?glow(0x7a2a10):M.dark);}
 patternOn(v,tr(s,k,'pattern'),c.hair,{salt:37});spikesOn(v,tr(s,k,'spikes'),k.flame?glow(c.second):M.bone,{noFront:1});
 const hn=tr(s,k,'horns');if(hn!=='none')hornsOn(v,{...h,top:v.bounds().y1},hn);
 const ea=tr(s,k,'ears');if(ea!=='none')earsOn(v,{...h,top:v.bounds().y1},ea,c.main,c.second);
 headgearOn(v,{...h,top:v.bounds().y1},s.parts.hat,c);
 const by=k.ghost?(Rh+3)/2:Rh/2;
 PART(b,body,v,[Rw/2,by,Rw/2],'torso');
 if(k.skull){const jaw=J(b,body,0,-by+1,-.5,'jaw');PART(b,jaw,new Vox().box(0,0,0,Rw-2,1,Rw-1,M.bone2).box(1,1,Rw-2,Rw-4,1,1,M.teeth),[(Rw-2)/2,1,(Rw-1)/2],'jawP');b.jaw=jaw;}
 if(k.tent){b.tent=[];const n=k.tent,r=Rw*.3;
  for(let i=0;i<n;i++){const a=i/n*PI*2+.4;let p=body,px=Math.cos(a)*r,pz=Math.sin(a)*r,py=k.jelly?-by+2:-by+1;const ch=[];
   for(let sg=0;sg<3;sg++){const j=J(b,p,px,py,pz,'tent'+i+'_'+sg);PART(b,j,new Vox().box(0,0,0,1,2,1,sg===2?c.trim:(k.jelly?c.second:c.main)),[.5,2,.5],'tentP');ch.push(j);p=j;px=0;py=-2;pz=0;}
   b.tent.push(ch);}}
 const wg=tr(s,k,'wings');if(wg!=='none')addWings(b,body,Rw/2-.5,by*.4,0,wg,D(6*W,4),D(4*H,3),shade(c.trim,.7),c.trim);
 const tl=tr(s,k,'tail');if(tl!=='none')tailChain(b,body,0,-by*.5,-Rw/2+.5,tl,D(4*H,3),1,c.main,c.second,2);
}

/* ---------- plants and fungi ---------- */
const PLANT_KINDS={
 mushroom:{n:'Mushroom',cap:9,stem:4,sh:4,spots:1},
 puffball:{n:'Puffball',cap:7,stem:0,sh:0,puff:1},
 cactus:{n:'Cactus',cw:5,chh:11,arms:1,flower:1},
 snapper:{n:'Snapper',jaw:6,stalk:6},
 sprout:{n:'Sprout',bw:5,bh:5,leaf:1},
 treant:{n:'Treant',treant:1}};
function buildPlant(b,s,c,k){
 const H=s.H,W=s.W;
 if(k.treant)return buildTreant(b,s,c,k);
 const e=eyeC(c),es=trE(s,k);
 if(k.cap||k.puff){
  b.gait='hop';const cap=D(k.cap*W,4),stem=k.stem?D(k.stem*W,2):0,sh=k.stem?D(k.sh*H,2):0,ch=D(cap*.55*H,2);
  const legL=D(2*H,1),root=J(b,b.rig,0,legL,0,'body');b.core=root;b.neck=root;
  const v=new Vox();
  if(k.puff){v.ell(0,0,0,cap,D(cap*.85*H,3),cap,c.main);for(const q of v.list())if(q[1]===0)q[3]=hx(c.second);if(tr(s,k,'pattern')==='none')for(const q of v.list())if(hash3(q[0],q[1],q[2],4)<.12&&q[1]>1)q[3]=hx(shade(c.main,.85));}
  else{const o=Math.floor((cap-stem)/2);v.box(o,0,o,stem,sh,stem,c.second);
   for(let x=0;x<cap;x++)for(let z=0;z<cap;z++)for(let y=0;y<ch;y++){const dx=(x+.5-cap/2)/(cap/2),dz=(z+.5-cap/2)/(cap/2),t=(y+.5)/ch;if(dx*dx+dz*dz<=1.05*(1-t*t*.85))v.set(x,sh+y,z,y===0?c.hair:c.main);}
   if(k.spots)for(const q of v.list())if(q[1]>sh+1&&!v.has(q[0],q[1]+1,q[2])&&hash3(q[0]>>1,q[1],q[2]>>1,6)<.3)q[3]=hx(c.trim);}
  const bb=v.bounds(),ey=k.puff?Math.floor((bb.y1)*.5):Math.max(1,sh-2),fx=Math.floor((bb.x0+bb.x1)/2);
  const xl=k.puff?Math.floor(cap*.25):Math.floor((cap-stem)/2),xr=k.puff?cap-1-Math.floor(cap*.25):Math.floor((cap-stem)/2)+stem-1;
  let fz=-1e9;for(const [x,y,z] of v.m.values())if(y===ey&&x===xl)fz=Math.max(fz,z);
  const h={x0:k.puff?0:xl,x1:k.puff?cap-1:xr,y0:0,top:bb.y1,z0:0,z1:bb.z1,f:fz,ey,xl,xr,my:Math.max(0,ey-1),mz:fz,hz:Math.floor(cap/2),ez:Math.floor(cap/2)};
  if(es==='auto'){v.front(xl,ey,e);v.front(xr,ey,e);}else eyesOn(v,h,es,c.eye);
  const mo=tr(s,k,'mouth');if(mo!=='none')mouthOn(v,h,mo,c);
  patternOn(v,tr(s,k,'pattern'),c.hair,{salt:41});spikesOn(v,tr(s,k,'spikes'),M.bone,{noFront:1});
  const hn=tr(s,k,'horns');if(hn!=='none')hornsOn(v,{...h,x0:0,x1:cap-1},hn);
  headgearOn(v,{...h,x0:0,x1:cap-1},s.parts.hat,c);
  PART(b,root,v,[cap/2,0,cap/2],'torso');
  b.legs=[];for(const sd of [1,-1]){const j=J(b,root,sd*Math.max(.5,(k.puff?cap*.25:stem/2)-.5),0,0,sd>0?'hipL':'hipR');PART(b,j,new Vox().box(0,0,0,k.puff?2:1,legL,k.puff?2:1,c.second).set(0,0,1,c.second),[k.puff?1:.5,legL,k.puff?1:.5],'leg');b.legs.push({j,side:sd,ph:sd>0?0:.5});}
  if(k.stem){b.arms=[];for(const sd of [1,-1]){const j=J(b,root,sd*(stem/2),sh*.5,0,sd>0?'shL':'shR');j.rotation.z=sd*.5;PART(b,j,new Vox().box(0,0,0,1,D(3*H,2),1,c.second),[.5,D(3*H,2),.5],'arm');b.arms.push({j,side:sd});}}
  return;
 }
 if(k.cw){
  b.gait='hop';const cw=D(k.cw*W,3),chh=D(k.chh*H,5);
  const root=J(b,b.rig,0,0,0,'body');b.core=root;b.neck=root;
  const v=new Vox().box(0,0,0,cw,chh,cw,c.main);for(let y=0;y<chh;y++){v.del(0,y,0).del(cw-1,y,0).del(0,y,cw-1).del(cw-1,y,cw-1);}
  for(let y=0;y<chh;y++)for(let i=0;i<cw;i++)if(i%2===1){v.paint(i,y,cw-1,shade(c.main,.82));v.paint(i,y,0,shade(c.main,.82));v.paint(0,y,i,shade(c.main,.82));v.paint(cw-1,y,i,shade(c.main,.82));}
  for(const [x,y,z] of v.list())if(hash3(x,y,z,12)<.07&&y>1){for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])if(!v.has(x+dx,y,z+dz)){v.set(x+dx,y,z+dz,M.bone);break;}}
  if(k.flower){const m=Math.floor(cw/2);v.set(m,chh,m,c.trim).set(m-1,chh,m,c.trim).set(m+1,chh,m,c.trim).set(m,chh,m-1,c.trim).set(m,chh,m+1,c.trim).set(m,chh+1,m,glow(0xffd35c));}
  const ey=chh-3,h={x0:0,x1:cw-1,y0:0,top:chh-1,z0:0,z1:cw-1,f:cw-1,ey,xl:Math.floor(cw*.2),xr:cw-1-Math.floor(cw*.2),my:ey-2,mz:cw-1,hz:Math.floor(cw/2),ez:Math.floor(cw/2)};
  if(es==='auto'){v.set(h.xl,ey,cw-1,e);v.set(h.xr,ey,cw-1,e);}else eyesOn(v,h,es,c.eye);
  const mo=tr(s,k,'mouth');if(mo!=='none')mouthOn(v,h,mo,c);else v.set(Math.floor(cw/2),ey-2,cw-1,M.dark);
  patternOn(v,tr(s,k,'pattern'),c.hair,{salt:43});
  const hn=tr(s,k,'horns');if(hn!=='none')hornsOn(v,h,hn);headgearOn(v,{...h,top:v.bounds().y1},s.parts.hat,c);
  PART(b,root,v,[cw/2,0,cw/2],'torso');
  b.arms=[];if(k.arms)for(const sd of [1,-1]){const ay=R(chh*(sd>0?.45:.6)),j=J(b,root,sd*(cw/2),ay,0,sd>0?'shL':'shR');const av=new Vox(),L=D(3*W,2),U=D(3*H,2);
   for(let i=0;i<L;i++)av.box(sd>0?i:-i,0,0,1,2,2,c.main);for(let i=0;i<U;i++)av.box(sd>0?L-1:-(L-1),i,0,1,2,2,c.main);
   PART(b,j,av,[sd>0?0:1,1,1],'arm');b.arms.push({j,side:sd,up:1});}
  b.legs=[];
  return;
 }
 if(k.jaw){
  b.gait='plant';const jw=D(k.jaw*s.Hd,4),st=D(k.stalk*H,3);
  const root=J(b,b.rig,0,0,0,'body');b.core=root;
  const lv=new Vox();for(let i=0;i<4;i++){const a=i/4*PI*2+.6;for(let r=1;r<4;r++)lv.set(R(Math.cos(a)*r),r>2?1:0,R(Math.sin(a)*r),r===3?c.second:c.hair);}lv.box(-1,0,-1,2,1,2,c.hair);
  PART(b,root,lv,[0,0,0],'leaves');
  let p=root,py=0;b.chain=[];
  for(let i=0;i<3;i++){const j=J(b,p,0,py,0,'stalk'+i);j.rotation.x=i===0?.15:i===1?-.2:.3;PART(b,j,new Vox().box(0,0,0,1,Math.ceil(st/3),1,c.hair),[.5,0,.5],'stalkP');b.chain.push(j);p=j;py=Math.ceil(st/3);}
  const neck=J(b,p,0,py,0,'neck');b.neck=neck;neck.rotation.x=.2;
  const hv=new Vox(),hh=Math.max(2,Math.floor(jw/2));hv.box(0,0,0,jw,hh,jw,c.main);for(let x=0;x<jw;x++)for(let z=0;z<jw;z++)hv.paint(x,0,z,c.second);
  for(let x=0;x<jw;x+=2)hv.set(x,-1,jw-1,M.teeth);
  const ey=hh-1,h={x0:0,x1:jw-1,y0:0,top:hh-1,z0:0,z1:jw-1,f:jw-1,ey,xl:1,xr:jw-2,my:0,mz:jw-1,hz:1,ez:1};
  if(es==='auto'){hv.set(1,hh,jw-2,e).set(jw-2,hh,jw-2,e);}else eyesOn(hv,h,es,c.eye);
  patternOn(hv,tr(s,k,'pattern'),c.trim,{salt:45});spikesOn(hv,tr(s,k,'spikes')==='none'?'ridge':tr(s,k,'spikes'),c.trim);
  const hn=tr(s,k,'horns');if(hn!=='none')hornsOn(hv,h,hn);headgearOn(hv,{...h,top:hv.bounds().y1},s.parts.hat,c);
  PART(b,neck,hv,[jw/2,0,jw/2],'head');
  const jaw=J(b,neck,0,0,-jw/2+.5,'jaw');const jv=new Vox().box(0,0,0,jw,Math.max(1,hh-1),jw,c.main);for(let x=0;x<jw;x++)for(let z=0;z<jw;z++)jv.paint(x,Math.max(1,hh-1)-1,z,c.second);for(let x=1;x<jw;x+=2)jv.set(x,Math.max(1,hh-1),jw-1,M.teeth);
  PART(b,jaw,jv,[jw/2,Math.max(1,hh-1),0],'jawP');jaw.rotation.x=.12;b.jaw=jaw;
  b.legs=[];return;
 }
 if(k.leaf){
  b.gait='hop';const bw=D(k.bw*W,3),bh=D(k.bh*H,3),legL=D(2*H,1);
  const root=J(b,b.rig,0,legL,0,'body');b.core=root;b.neck=root;
  const v=new Vox().ell(0,0,0,bw,bh,bw,c.main);for(const q of v.list())if(q[1]===0)q[3]=hx(c.second);
  const m=Math.floor((bw-1)/2);for(let y=0;y<3;y++)v.set(m,bh+y,m,M.leaf2);for(let i=1;i<=3;i++){v.set(m+i,bh+2+(i>1?1:0),m,M.leaf).set(m-i,bh+2+(i>1?1:0),m,M.leaf);}
  const ey=Math.floor(bh*.5),h={x0:0,x1:bw-1,y0:0,top:bh-1,z0:0,z1:bw-1,f:bw-1,ey,xl:Math.floor(bw*.25),xr:bw-1-Math.floor(bw*.25),my:Math.max(0,ey-1),mz:bw-1,hz:m,ez:m};
  if(es==='auto'){v.front(h.xl,ey,e);v.front(h.xr,ey,e);}else eyesOn(v,h,es,c.eye);
  const mo=tr(s,k,'mouth');if(mo!=='none')mouthOn(v,h,mo,c);
  patternOn(v,tr(s,k,'pattern'),c.hair,{salt:47});const hn=tr(s,k,'horns');if(hn!=='none')hornsOn(v,h,hn);headgearOn(v,{...h,top:v.bounds().y1},s.parts.hat,c);
  PART(b,root,v,[bw/2,0,bw/2],'torso');
  b.legs=[];for(const sd of [1,-1]){const j=J(b,root,sd*Math.max(.5,bw/4),0,0,sd>0?'hipL':'hipR');PART(b,j,new Vox().box(0,0,0,1,legL,1,c.second).set(0,0,1,c.second),[.5,legL,.5],'leg');b.legs.push({j,side:sd,ph:sd>0?0:.5});}
  b.arms=[];for(const sd of [1,-1]){const j=J(b,root,sd*(bw/2),bh*.4,0,sd>0?'shL':'shR');j.rotation.z=sd*.6;PART(b,j,new Vox().box(0,0,0,1,2,1,M.leaf),[.5,2,.5],'arm');b.arms.push({j,side:sd});}
 }
}
function buildTreant(b,s,c,k){
 const H=s.H,W=s.W;b.gait='biped';b.heavy=1;
 const Lg=D(5*H,3),Ht=D(10*H,5),Wt=D(8*W,4),Dt=D(6*W,3),armL=D(9*H,4),canopy=D(13*W,6);
 const legW=Math.max(2,Math.floor(Wt/3)),hips=J(b,b.rig,0,Lg,0,'hips');b.core=hips;b.legs=[];b.d={Ht,Lg};b.legAmp=.4;
 for(const sd of [1,-1]){const hip=J(b,hips,sd*(Wt/2-legW/2),0,0,sd>0?'hipL':'hipR');const v=new Vox().box(0,0,0,legW,Lg,legW+1,c.main);
  v.set(sd>0?legW:-1,0,0,c.main).set(0,0,legW+1,c.main).set(legW-1,0,legW+1,c.main);PART(b,hip,v,[legW/2,Lg,(legW+1)/2],'root');b.legs.push({j:hip,side:sd,ph:sd>0?0:.5});}
 const spine=J(b,hips,0,0,0,'spine');const tv=new Vox().box(0,0,0,Wt,Ht,Dt,c.main);
 for(const q of tv.list())if((q[0]+q[2])%3===0)q[3]=hx(shade(c.main,.8));
 const e=eyeC(c),ey=Ht-3,xl=Math.floor(Wt*.25),xr=Wt-1-Math.floor(Wt*.25);
 for(const x of [xl,xr]){tv.del(x,ey,Dt-1);tv.set(x,ey,Dt-2,e);}
 const mo=tr(s,k,'mouth');for(let x=xl;x<=xr;x++)tv.del(x,ey-3,Dt-1);if(mo!=='none')mouthOn(tv,{x0:0,x1:Wt-1,my:ey-3,mz:Dt-1,f:Dt-1},mo,c);
 for(let y=0;y<Ht;y++)if(hash3(0,y,0,4)<.3)tv.paint(0,y,Math.floor(Dt/2),M.leaf2);
 patternOn(tv,tr(s,k,'pattern'),c.hair,{salt:51});
 PART(b,spine,tv,[Wt/2,0,Dt/2],'trunk');
 const neck=J(b,spine,0,Ht,0,'neck');b.neck=neck;
 const cv=new Vox().ell(0,0,0,canopy,D(canopy*.6,4),canopy,c.hair);for(const q of cv.list()){if(q[1]===0)q[3]=hx(shade(c.hair,.75));else if(hash3(q[0],q[1],q[2],9)<.12)q[3]=hx(c.trim);}
 const ch=cv.bounds().y1;const hn=tr(s,k,'horns');if(hn!=='none')hornsOn(cv,{x0:0,x1:canopy-1,top:ch,z0:0,z1:canopy-1,f:canopy-1,hz:Math.floor(canopy/2)},hn);
 headgearOn(cv,{x0:0,x1:canopy-1,top:ch,z0:0,z1:canopy-1,f:canopy-1,ey:ch,xl:0,xr:canopy-1},s.parts.hat,c);
 PART(b,neck,cv,[canopy/2,1,canopy/2],'canopy');
 b.arms=[];for(const sd of [1,-1]){const sh=J(b,spine,sd*(Wt/2+1),Ht-2,0,sd>0?'shL':'shR');sh.rotation.z=sd*.15;
  const av=new Vox().box(0,0,0,2,armL,2,c.main);av.set(sd>0?2:-1,R(armL*.6),0,c.main).set(sd>0?3:-2,R(armL*.6)+1,0,c.main).set(sd>0?3:-2,R(armL*.6)+2,0,M.leaf);
  for(const dx of [-1,0,1,2])av.set(dx,-1,1,c.main);PART(b,sh,av,[1,armL,1],'branch');b.arms.push({j:sh,side:sd});}
 holdItem(b,b.arms[1].j,armL,s.parts.main,c,'handR');
}
/* ================= animation: every pose is joint turns on top of the rest pose ================= */
function resetPose(b){for(const r of b.rest){r.o.position.copy(r.p);r.o.rotation.copy(r.r);r.o.scale.copy(r.s);}}
function readPose(b,a){let i=0;for(const {o} of b.rest){a[i++]=o.position.x;a[i++]=o.position.y;a[i++]=o.position.z;a[i++]=o.rotation.x;a[i++]=o.rotation.y;a[i++]=o.rotation.z;a[i++]=o.scale.x;a[i++]=o.scale.y;a[i++]=o.scale.z;}}
function writeBlend(b,A,B,t){let i=0;for(const {o} of b.rest){const l=()=>{const v=A[i]+(B[i]-A[i])*t;i++;return v;};o.position.set(l(),l(),l());o.rotation.set(l(),l(),l());o.scale.set(l(),l(),l());}}
function phz(p,a,bb,c){p=clamp(p,0,1);return {w:eOut(seg(p,0,a)),s:eIn(seg(p,a,bb)),r:eIO(seg(p,c,1))};}
const mk=P=>(W,S)=>W*P.w+(S-W)*P.s-S*P.r;
const DUR={attack:0.78,hurt:0.5};

/* secondary motion every body shares */
function tailWave(b,t,a,sp){if(b.tail)b.tail.forEach((j,i)=>{j.rotation.y+=a*(1+i*.3)*Math.sin(t*sp-i*.9);});}
function flap(b,ph,amp){if(!b.wings)return;const s=Math.sin(ph);for(const w of b.wings){
 if(w.fold)w.j.rotation.x-=w.side*amp*.9*Math.max(0,s);else if(w.fin)w.j.rotation.y+=w.side*amp*s;else w.j.rotation.z+=amp*s;
 if(w.el)w.el.rotation.z+=amp*.7*Math.sin(ph-.8);}}
function tentSway(b,t,a){if(b.tent)b.tent.forEach((ch,i)=>ch.forEach((j,k)=>{j.rotation.x+=a*Math.sin(t*2.2+i*1.3-k*.8);j.rotation.z+=a*.7*Math.cos(t*1.8+i*2.1-k*.7);}));}
function capeSway(b,t,a){if(b.capeJ)b.capeJ.rotation.x+=a*(.6+.4*Math.sin(t*2.6));}
function look(b,t,k){if(b.neck&&b.neck!==b.core){b.neck.rotation.y+=.14*k*Math.sin(t*.7);b.neck.rotation.x+=.05*k*Math.sin(t*1.3);}}
function chomp(b,a){if(b.jaw)b.jaw.rotation.x+=a;}
function extras(b,t,sp,amp){tailWave(b,t,.3*amp,2.2*sp);flap(b,t*2.4*sp,.16*amp);tentSway(b,t*sp,.18*amp);capeSway(b,t,.1*amp);}
const mainArm=b=>(b.arms||[]).find(a=>a.side<0),offArm=b=>(b.arms||[]).find(a=>a.side>0);
const hopH=b=>b.hopH||2.5;

const ANIM={
biped:{
 idle(b,t){const br=Math.sin(t*(b.heavy?1.8:2.4));b.core.position.y+=.1*br;
  for(const a of b.arms||[])a.j.rotation.z+=a.side*(.07+.03*br);if(b.j.spine)b.j.spine.rotation.x+=.015*br;look(b,t,1);extras(b,t,1,1);},
 walk(b,t){const w=t*(b.heavy?6:7.5),sn=Math.sin(w),A=b.legAmp||.75;
  for(const L of b.legs||[])L.j.rotation.x+=A*(L.side>0?sn:-sn);
  for(const a of b.arms||[])if(!a.up){a.j.rotation.x-=(b.heavy?.4:.6)*(a.side>0?sn:-sn);a.j.rotation.z+=a.side*.06;}
  b.core.position.y+=(b.heavy?.25:.35)*(Math.abs(Math.cos(w))-.6);
  if(b.j.spine){b.j.spine.rotation.y+=.12*sn;b.j.spine.rotation.x+=.06;}if(b.neck)b.neck.rotation.y-=.1*sn;
  tailWave(b,t,.5,7.5);flap(b,t*4,.22);tentSway(b,t,.2);capeSway(b,t,.35);},
 attack(b,t){const f=mk(phz(t/DUR.attack,.36,.5,.62)),m=mainArm(b),o=offArm(b);
  if(m){m.j.rotation.x+=f(-2.8,-.35);m.j.rotation.z+=f(-.25,.1);}if(o){o.j.rotation.x+=f(.35,.55);o.j.rotation.z+=f(.2,.25);}
  if(b.j.spine)b.j.spine.rotation.y+=f(-.45,.5);b.rig.rotation.x+=f(-.08,.16);b.rig.position.z+=f(-.2,.9);
  for(const L of b.legs||[])L.j.rotation.x+=L.side>0?f(.1,-.5):f(-.05,.35);
  if(b.neck)b.neck.rotation.x+=f(-.1,.12);b.core.position.y+=f(0,-.35);chomp(b,f(.4,0));
  tailWave(b,t,.4,6);flap(b,t*6,.4);capeSway(b,t,f(.3,-.2));},
 hurt(b,k){for(const a of b.arms||[])a.j.rotation.z+=a.side*.6*k;if(b.neck)b.neck.rotation.x-=.35*k;if(b.j.spine)b.j.spine.rotation.x-=.15*k;}
},
hop:{
 idle(b,t){const br=Math.sin(t*2.4);b.core.position.y+=.08*br;b.core.scale.y*=1+.03*br;
  for(const a of b.arms||[])a.j.rotation.z+=a.side*.12*Math.sin(t*2+a.side);look(b,t,1);chomp(b,.12*Math.max(0,Math.sin(t*2)));extras(b,t,1,1);},
 walk(b,t){const P=.62,ph=(t%P)/P,air=clamp((ph-.2)/.6,0,1);let y=0,sy=1;
  if(ph<.2)sy=1-.18*eOut(ph/.2);else if(ph<.8){y=hopH(b)*Math.sin(PI*air);sy=1+.08*Math.cos(PI*air);}else sy=lerp(.86,1,eOut((ph-.8)/.2));
  b.rig.position.y+=y;b.core.scale.y*=sy;const up=Math.sin(PI*air);
  for(const L of b.legs||[])L.j.rotation.x+=(L.back?1:L.front?-.6:.35*(L.side>0?1:-1))*up;
  for(const a of b.arms||[])a.j.rotation.z+=a.side*.5*up;
  tailWave(b,t,.4,8);flap(b,t*10,.45);tentSway(b,t,.25);capeSway(b,t,.3);},
 attack(b,t){const f=mk(phz(t/DUR.attack,.36,.5,.62));b.rig.position.y+=Math.max(0,f(1.4,.3));b.rig.position.z+=f(-.4,2);
  b.core.rotation.x+=f(-.25,.35);for(const a of b.arms||[])a.j.rotation.x+=f(-1.6,-.4);
  for(const L of b.legs||[])if(L.back)L.j.rotation.x+=f(-.3,1.1);chomp(b,f(.7,-.05));if(b.neck&&b.neck!==b.core)b.neck.rotation.x+=f(-.3,.4);
  tailWave(b,t,.5,10);flap(b,t*12,.6);},
 hurt(b,k){b.core.scale.y*=1-.2*k;for(const a of b.arms||[])a.j.rotation.z+=a.side*.5*k;}
},
quad:{
 idle(b,t){b.core.position.y+=.08*Math.sin(t*2.2);look(b,t,1);if(b.sprawl)b.core.rotation.y+=.04*Math.sin(t*.9);
  chomp(b,.1*Math.max(0,Math.sin(t*1.7)));extras(b,t,1.2,1.1);},
 walk(b,t){const w=t*(b.sprawl?9:8);
  for(const L of b.legs){const p=w+2*PI*L.ph,s=Math.sin(p),c=Math.cos(p);
   if(b.sprawl){L.j.rotation.y+=-L.side*.5*s;L.j.rotation.z+=L.side*.3*Math.max(0,c);}else L.j.rotation.x+=.6*s;}
  b.core.position.y+=.2*(Math.abs(Math.cos(w))-.5);
  if(b.sprawl){b.core.rotation.y+=.14*Math.sin(w);if(b.neck)b.neck.rotation.y-=.14*Math.sin(w);}
  else if(b.neck)b.neck.rotation.x+=.08*Math.sin(2*w);
  tailWave(b,t,b.sprawl?.5:.45,8);flap(b,t*5,.25);},
 attack(b,t){const f=mk(phz(t/DUR.attack,.34,.5,.6));
  const pk=clamp(9/Math.max(4,b.zf,b.zb),.3,1);b.core.rotation.x+=f(-.3,.22)*pk;b.rig.position.z+=f(-.7,1.8);b.core.position.y+=f(.4,-.2);if(b.neck)b.neck.rotation.x+=f(-.5,.5)*pk;
  for(const L of b.legs)L.j.rotation.x+=L.front?f(-.7,-.6):f(.25,.35);chomp(b,f(.8,0));
  tailWave(b,t,.6,10);flap(b,t*10,.6);},
 hurt(b,k){if(b.neck)b.neck.rotation.x-=.4*k;if(b.tail&&b.tail[0])b.tail[0].rotation.x+=.35*k;}
},
serpent:{
 idle(b,t){(b.chain||[]).forEach((j,i)=>{j.rotation.y+=.12*Math.sin(t*1.6-i*.7);});if(b.hover)b.core.position.y+=.35*Math.sin(t*2);
  if(b.neck){b.neck.rotation.y+=.2*Math.sin(t*1.1);b.neck.rotation.x+=.05*Math.sin(t*2);}flap(b,t*3,.2);},
 walk(b,t){const w=t*7;(b.chain||[]).forEach((j,i)=>{j.rotation.y+=.35*Math.sin(w-i*.9);});b.core.rotation.y+=.25*Math.sin(w+.9);
  if(b.neck)b.neck.rotation.y-=.3*Math.sin(w+.9);if(b.hover)b.core.position.y+=.25*Math.sin(w*.5);flap(b,t*8,.4);},
 attack(b,t){const f=mk(phz(t/DUR.attack,.36,.5,.62));if(b.neck)b.neck.rotation.x+=f(-.6,.5);b.rig.position.z+=f(-.5,1.6);
  b.core.position.y+=f(.3,0);if(b.chain&&b.chain[0])b.chain[0].rotation.x+=f(.15,-.1);chomp(b,f(.6,0));flap(b,t*10,.5);},
 hurt(b,k){(b.chain||[]).forEach((j,i)=>{j.rotation.y+=.3*k*Math.sin(i*1.3);});if(b.neck)b.neck.rotation.x-=.4*k;}
},
worm:{
 idle(b,t){(b.chain||[]).forEach((j,i)=>{j.rotation.x+=.05*Math.sin(t*1.5-i*.6);j.rotation.z+=.05*Math.cos(t*1.2-i*.6);});if(b.neck)b.neck.rotation.y+=.15*Math.sin(t*.8);},
 walk(b,t){const w=t*5;(b.chain||[]).forEach((j,i)=>{j.rotation.z+=.12*Math.sin(w-i*.8);j.rotation.x+=.05*Math.sin(2*w-i);});b.core.rotation.y+=.3*Math.sin(w*.5);},
 attack(b,t){const f=mk(phz(t/DUR.attack,.4,.55,.65));(b.chain||[]).forEach(j=>{j.rotation.x+=f(-.16,.24);});if(b.neck)b.neck.rotation.x+=f(-.3,.45);b.rig.position.z+=f(-.3,.8);},
 hurt(b,k){(b.chain||[]).forEach(j=>{j.rotation.x-=.12*k;});}
},
bird:{
 idle(b,t){b.core.position.y+=.06*Math.sin(t*2.4);if(b.neck){b.neck.rotation.x+=.12*Math.max(0,Math.sin(t*1.7))*Math.max(0,Math.sin(t*.6));b.neck.rotation.y+=.3*Math.sin(t*.5);}
  tailWave(b,t,.15,3);flap(b,t*2,.08);},
 walk(b,t){const w=t*8,sn=Math.sin(w);for(const L of b.legs||[])L.j.rotation.x+=.6*(L.side>0?sn:-sn);
  b.core.position.y+=.2*(Math.abs(Math.cos(w))-.5);b.core.rotation.z+=.06*sn;if(b.neck)b.neck.rotation.x+=.2*Math.sin(2*w);tailWave(b,t,.2,8);flap(b,t*8,.12);},
 attack(b,t){const f=mk(phz(t/DUR.attack,.36,.5,.62)),p=t/DUR.attack;
  flap(b,t*16,p<.7?.9:.3);if(b.neck)b.neck.rotation.x+=f(-.5,.75);b.rig.position.z+=f(-.5,1.6);b.rig.position.y+=Math.max(0,f(1.2,.2));
  for(const L of b.legs||[])L.j.rotation.x+=f(-.2,.6);},
 hurt(b,k){if(b.wings)for(const w of b.wings)w.j.rotation.x-=w.side*.6*k;if(b.neck)b.neck.rotation.x-=.4*k;}
},
flyer:{
 idle(b,t){b.core.position.y+=.45*Math.sin(t*2.2);flap(b,t*6,.55);if(b.neck)b.neck.rotation.y+=.15*Math.sin(t*.8);
  for(const L of b.legs||[])L.j.rotation.x+=.12*Math.sin(t*2.2+1+L.side*.2);tailWave(b,t,.25,2);},
 walk(b,t){b.core.rotation.x+=.28;flap(b,t*10,.8);b.core.position.y+=.35*Math.sin(t*10-1);for(const L of b.legs||[])L.j.rotation.x+=.35;tailWave(b,t,.35,5);},
 attack(b,t){const f=mk(phz(t/DUR.attack,.38,.52,.62));
  b.core.position.y+=f(1.6,-2.2);b.rig.position.z+=f(-.6,2.6);b.core.rotation.x+=f(-.35,.75);
  const wz=f(.95,-.3),wy=f(0,.7);for(const w of b.wings||[]){w.j.rotation.z+=wz;w.j.rotation.y+=w.side*wy;if(w.el)w.el.rotation.z+=f(.4,-.5);}
  for(const L of b.legs||[])L.j.rotation.x+=f(0,-.9);chomp(b,f(.6,0));},
 hurt(b,k){for(const w of b.wings||[])w.j.rotation.z-=.6*k;b.core.position.y-=.8*k;}
},
multi:{
 idle(b,t){b.core.position.y+=.1*Math.sin(t*2);if(b.tail&&b.tail[0])b.tail[0].rotation.x+=.05*Math.sin(t*2+1);
  b.legs.forEach((L,i)=>{if(L.multi)L.j.rotation.z+=L.side*.05*Math.sin(t*3+i*1.7);});
  for(const c of b.claws||[]){c.pin.rotation.x+=.25*Math.max(0,Math.sin(t*2.5+c.side));c.j.rotation.y+=.08*Math.sin(t*1.5+c.side);}
  for(const a of b.arms||[])if(a.up)a.j.rotation.x+=.08*Math.sin(t*1.8);
  if(b.neck&&b.neck!==b.core)look(b,t,1);flap(b,t*2,.1);},
 walk(b,t){const w=t*9;for(const L of b.legs){if(!L.multi)continue;const p=w+2*PI*L.ph,a=.38*Math.sin(p);
   L.j.rotation.y+=-L.side*a;L.j.rotation.z+=L.side*.35*Math.max(0,Math.cos(p));}
  b.core.position.y+=.1*Math.sin(2*w);if(b.tail&&b.tail[0])b.tail[0].rotation.y+=.08*Math.sin(w);
  for(const c of b.claws||[])c.j.rotation.x+=.1*Math.sin(w+c.side);tailWave(b,t,.15,9);flap(b,t*4,.15);},
 attack(b,t){const f=mk(phz(t/DUR.attack,.38,.52,.62));
  b.core.rotation.x+=f(-.45,.25)*clamp(9/Math.max(4,b.zf,b.zb),.3,1);b.rig.position.z+=f(-.5,1.5);b.core.position.y+=f(.8,-.3);if(b.tail&&b.tail[0]&&!b.claws)b.tail[0].rotation.x+=f(.2,-.15);
  b.legs.forEach((L,i)=>{if(!L.multi)return;if(i<2&&!b.claws){L.j.rotation.z+=L.side*f(1,-.15);L.knee.rotation.z+=L.side*f(1.1,.5);}else L.j.rotation.z+=L.side*f(-.1,.1);});
  for(const c of b.claws||[]){c.j.rotation.x+=f(-.6,.2);c.j.rotation.y+=c.side*f(.3,-.4);c.pin.rotation.x+=f(-.6,.45);}
  for(const a of b.arms||[])if(a.up)a.j.rotation.x+=f(-1.1,.9);
  if(b.claws&&b.tail&&b.tail.length>2)b.tail.forEach((j,i)=>{j.rotation.x+=f(-.15,.35)*(i>0?1:0);});
  chomp(b,f(.6,0));flap(b,t*14,.5);},
 hurt(b,k){for(const L of b.legs)if(L.multi&&L.knee)L.knee.rotation.z-=L.side*.3*k;b.core.position.y-=.3*k;}
},
hover:{
 idle(b,t){b.core.position.y+=.45*Math.sin(t*2);b.core.rotation.y+=.15*Math.sin(t*.8);flap(b,t*(b.buzz?34:6),b.buzz?.35:.4);
  tentSway(b,t,.25);for(const L of b.legs||[])L.j.rotation.x+=.2*Math.sin(t*3+L.ph*6);chomp(b,.15*Math.max(0,Math.sin(t*3)));tailWave(b,t,.25,3);
  if(b.neck&&b.neck!==b.core)look(b,t,1);},
 walk(b,t){b.core.rotation.x+=.2;b.core.position.y+=.3*Math.sin(t*6);flap(b,t*(b.buzz?40:10),b.buzz?.4:.7);tentSway(b,t*2,.4);
  for(const L of b.legs||[])L.j.rotation.x+=.4;tailWave(b,t,.35,6);},
 attack(b,t){const f=mk(phz(t/DUR.attack,.38,.52,.62));b.rig.position.z+=f(-.6,2.4);b.core.position.y+=f(1,-1.2);b.core.rotation.x+=f(-.4,.6);
  chomp(b,f(.8,0));if(b.tent)b.tent.forEach(ch=>ch.forEach((j,k)=>{j.rotation.x+=f(-.7,.6)*(k?1:.6);}));
  if(b.bomb)b.core.scale.setScalar(1+Math.max(0,f(.25,-.1)));flap(b,t*(b.buzz?40:14),.6);tailWave(b,t,.5,10);},
 hurt(b,k){b.core.position.y-=.6*k;b.core.rotation.z+=.3*k;}
},
slime:{
 idle(b,t){const s=Math.sin(t*2.6);b.core.scale.set(1-.04*s,1+.07*s,1-.04*s);extras(b,t,1,1);},
 walk(b,t){const P=.75,ph=(t%P)/P;let sy=1,y=0;
  if(ph<.22)sy=1-.28*eOut(ph/.22);else if(ph<.72){const k=(ph-.22)/.5;y=hopH(b)*Math.sin(PI*k);sy=1+.13*Math.cos(PI*k);}
  else if(ph<.86)sy=lerp(.87,.74,eOut((ph-.72)/.14));else sy=lerp(.74,1,eOut((ph-.86)/.14));
  const sx=1/Math.sqrt(sy);b.core.scale.set(sx,sy,sx);b.rig.position.y+=y;tailWave(b,t,.4,8);flap(b,t*10,.5);},
 attack(b,t){const f=mk(phz(t/DUR.attack,.36,.5,.6));
  b.core.scale.set(1+f(.22,-.1),1+f(-.34,-.08),1+f(.22,.38));b.rig.position.z+=f(-.4,2.2);b.rig.position.y+=f(0,.6);flap(b,t*12,.5);},
 hurt(b,k){b.core.scale.y*=1-.22*k;b.core.scale.x*=1+.12*k;b.core.scale.z*=1+.12*k;}
},
fish:{
 idle(b,t){b.core.position.y+=.4*Math.sin(t*1.8);b.core.rotation.y+=.1*Math.sin(t*1.2);tailWave(b,t,.35,4);flap(b,t*5,.3);},
 walk(b,t){tailWave(b,t,.7,9);b.core.rotation.y+=.18*Math.sin(t*9+PI);b.core.position.y+=.2*Math.sin(t*4);flap(b,t*9,.45);},
 attack(b,t){const f=mk(phz(t/DUR.attack,.36,.5,.62));b.rig.position.z+=f(-.6,2.4);b.core.rotation.x+=f(-.3,.3);tailWave(b,t,.9,20);flap(b,t*14,.5);},
 hurt(b,k){b.core.rotation.z+=.6*k;tailWave(b,1,.4*k,1);}
},
plant:{
 idle(b,t){(b.chain||[]).forEach((j,i)=>{j.rotation.x+=.06*Math.sin(t*1.4-i*.7);j.rotation.z+=.05*Math.cos(t*1.1-i*.6);});chomp(b,.12*Math.max(0,Math.sin(t*2)));},
 walk(b,t){(b.chain||[]).forEach((j,i)=>{j.rotation.z+=.18*Math.sin(t*4-i*.8);});chomp(b,.4*Math.max(0,Math.sin(t*8)));},
 attack(b,t){const f=mk(phz(t/DUR.attack,.4,.52,.62));(b.chain||[]).forEach(j=>{j.rotation.x+=f(-.35,.45);});if(b.neck)b.neck.rotation.x+=f(-.3,.5);chomp(b,f(.9,-.1));},
 hurt(b,k){(b.chain||[]).forEach(j=>{j.rotation.x-=.25*k;});chomp(b,.4*k);}
}};
const hurtK=t=>t<0.08?t/0.08:Math.max(0,1-(t-0.08)/0.42);
function animateBody(b,name,t){
 resetPose(b);const A=ANIM[b.gait]||ANIM.biped;
 if(name==='walk')A.walk(b,t);
 else if(name==='attack')A.attack(b,t);
 else if(name==='hurt'){A.idle(b,t);const k=eOut(hurtK(t));b.rig.rotation.x-=.28*k*clamp(b.h/(Math.max(b.zf,b.zb)*1.6),.15,1);b.rig.position.z-=.9*k;b.rig.position.x+=.22*Math.sin(t*60)*k;A.hurt(b,k);}
 else if(name==='death'){if(t<.18){const k=t/.18;b.rig.scale.set(1+.12*k,1-.25*k,1+.12*k);}}
 else A.idle(b,t);
 flourish4(b,name,t);
 if(b.anatomy&&name==='attack'&&b.plan==='human'&&b.j.handR){
  const j=b.j,weapon=b.lookItems.main,f=mk(phz(t/DUR.attack,.36,.5,.62));
  if(weapon==='bow'){
   j.shR.rotation.x+=f(1.96,-.45);j.shR.rotation.z+=f(.4,.48);
   j.handR.rotation.x+=f(.64,.61);j.handR.rotation.y+=f(.48,.72);
   if(j.shL&&!j.handL){j.shL.rotation.x+=f(-.92,-.57);j.shL.rotation.z+=f(-1.04,-.44)}
  }else if(MAIN_UP[weapon]){
   j.shR.rotation.x+=f(1.93,-.59);j.handR.rotation.x+=f(.45,1.65);
   j.handR.rotation.z+=f(0,-.47);
  }else{
   j.shR.rotation.x+=f(1.38,-.43);j.handR.rotation.x+=f(.39,1.85);
   j.handR.rotation.y+=f(-.16,.08)
  }
 }
 motion9(b,name,t);if(b.art11){action11(b,name,t);motion12(b,name,t);if(b.redrawn13)gesture13(b,name,t)}
}

/* ================= body plans, settings, makeBody ================= */
const PLANS={
 human:{n:'People',kinds:HUMAN_KINDS,build:buildHuman,parts:['hair','beard','hat','face','outfit','legs','main','off','back'],traits:['horns','ears','tail','wings','eyes','mouth','spikes','pattern'],dp:{hair:'short',outfit:'shirt',legs:'pants'},human:1},
 golem:{n:'Golems',kinds:GOLEM_KINDS,build:buildGolem,parts:['hat','main','off','back'],traits:['horns','wings','eyes','mouth','spikes','pattern']},
 beast:{n:'Beasts',kinds:BEAST_KINDS,build:buildBeast,parts:['hat'],traits:['horns','ears','tail','wings','eyes','mouth','spikes','pattern']},
 lizard:{n:'Reptiles',kinds:LIZARD_KINDS,build:buildLizard,parts:['hat'],traits:['horns','tail','wings','eyes','mouth','spikes','pattern']},
 serpent:{n:'Serpents',kinds:SERPENT_KINDS,build:buildSerpent,parts:['hat'],traits:['horns','wings','eyes','mouth','spikes','pattern']},
 bird:{n:'Birds',kinds:BIRD_KINDS,build:buildBird,parts:['hat'],traits:['horns','ears','tail','eyes','mouth','spikes','pattern']},
 flyer:{n:'Flyers',kinds:BAT_KINDS,build:buildBat,parts:['hat'],traits:['horns','ears','tail','wings','eyes','mouth','spikes','pattern']},
 spider:{n:'Spiders',kinds:SPIDER_KINDS,build:buildSpider,parts:['hat'],traits:['horns','wings','eyes','mouth','spikes','pattern']},
 insect:{n:'Bugs',kinds:INSECT_KINDS,build:buildInsect,parts:['hat'],traits:['horns','wings','eyes','mouth','spikes','pattern']},
 crab:{n:'Shellfolk',kinds:CRAB_KINDS,build:buildCrab,parts:['hat'],traits:['horns','tail','eyes','mouth','spikes','pattern']},
 fish:{n:'Fish',kinds:FISH_KINDS,build:buildFish,parts:['hat'],traits:['horns','wings','eyes','mouth','spikes','pattern']},
 slime:{n:'Slimes',kinds:SLIME_KINDS,build:buildSlime,parts:['hat'],traits:['horns','ears','tail','wings','eyes','mouth','spikes','pattern']},
 orb:{n:'Floaters',kinds:ORB_KINDS,build:buildOrb,parts:['hat'],traits:['horns','ears','tail','wings','eyes','mouth','spikes','pattern']},
 plant:{n:'Plants',kinds:PLANT_KINDS,build:buildPlant,parts:['hat','main'],traits:['horns','eyes','mouth','spikes','pattern']}};
/* kind defaults for "auto" parts */
Object.assign(HUMAN_KINDS.skeleton,{dp:{outfit:'bare',hair:'none',legs:'bare'}});
Object.assign(HUMAN_KINDS.zombie,{dp:{outfit:'rags',legs:'pants',hair:'short'}});
Object.assign(HUMAN_KINDS.lizardfolk,{dp:{hair:'none',outfit:'vest'}});
Object.assign(HUMAN_KINDS.goblin,{dp:{hair:'none',outfit:'rags',legs:'shorts'}});
Object.assign(HUMAN_KINDS.orc,{dp:{hair:'mohawk',outfit:'vest'}});
Object.assign(HUMAN_KINDS.child,{dp:{outfit:'tunic',legs:'shorts'}});
Object.assign(HUMAN_KINDS.elder,{dp:{hair:'bald',beard:'long',outfit:'robe'}});
Object.assign(HUMAN_KINDS.dwarf,{dp:{hair:'bald',beard:'full',outfit:'tunic'}});
Object.assign(HUMAN_KINDS.brute,{dp:{outfit:'vest'}});
Object.assign(HUMAN_KINDS.elf,{dp:{hair:'long',outfit:'tunic'}});

const PART_OPTS={
 hair:['none','bald','short','long','curly','spiky','mohawk','bun','ponytail','braids'],
 beard:['none','stubble','mustache','full','long'],
 hat:['none','helm','horned','knight','mining','hood','wizard','straw','tophat','cap','feather','crown','circlet','bandana','flower','chef','pot'],
 face:['none','glasses','eyepatch','mask','scar','warpaint'],
 outfit:['shirt','tunic','robe','armor','apron','vest','dress','coat','rags','bare'],
 legs:['pants','shorts','skirt','bare'],
 main:['none','sword','dagger','axe','hammer','club','pickaxe','shovel','spear','staff','wand','pitchfork','scythe','torch','lantern','rod','bow','book','sack','mug'],
 off:['none','shield','round','tower','torch','lantern','book','sack','mug','dagger','wand'],
 back:['none','cape','backpack','quiver','sheath','barrel']};
const TRAIT_OPTS={
 horns:['auto','none','nubs','ram','long','antlers','unicorn','devil'],
 ears:['auto','none','pointed','wide','up','long','round','droopy','big','fin'],
 tail:['auto','none','thin','thick','fluffy','club','spiked','fin','stinger','puff','feathers','short'],
 wings:['auto','none','bat','feather','bug'],
 eyes:['auto','big','one','three','four','many','none'],
 mouth:['auto','none','fangs','tusks','beak','grin','teeth'],
 spikes:['auto','none','ridge','spiky'],
 pattern:['auto','none','spots','stripes','belly','patches']};
const COLOR_SLOTS=['skin','hair','main','second','trim','eye'];
const SLOT_NAMES={human:{skin:'Skin',hair:'Hair',main:'Top',second:'Bottom',trim:'Trim',eye:'Eyes'},
 any:{skin:'Skin',hair:'Marks',main:'Body',second:'Belly',trim:'Accent',eye:'Eyes'}};
/* deep, clip-like swatches */
const SW={
 skin:['#f2d1b3','#e3b48e','#c98e64','#a5693f','#7a4a2c','#5a3420','#9cbf7a','#7fa3c8','#b49ac9','#d7d2c4','#8f8a7c','#c39a3a'],
 hair:['#231b16','#3e2a1f','#5e3a22','#8a5a2c','#b98a45','#dcc184','#e6e1d6','#9a3a28','#c4602a','#2e4f7a','#5e3f7c','#2f6b45'],
 cloth:['#3a5f9a','#903f2b','#4c7f3e','#6e2d33','#4e3a72','#c39a3a','#2f6f6e','#7a5233','#cfd3d8','#c9682c','#5f7a2a','#93405f','#33363f'],
 dark:['#2a2d36','#3b3f4a','#4a3a2c','#2f4f6e','#4a3f5e','#2f4f3a','#5e3f2a','#6a6f7a','#4b2a30','#1f2a44','#57241b'],
 trim:['#d2a63e','#b9922f','#c63f46','#7c4fc4','#3f8fbf','#e3d8bf','#4fbf7a','#dc6b96','#e0802f','#c0d4af'],
 mon:['#4c9f5c','#204929','#34957a','#5f86b8','#b85a4a','#8a5fb0','#c9a24a','#6e727c','#3b2a4a','#7a5a3a','#3f7a6a','#c8c8cc','#a04530','#56702f','#2f4f7a','#c76f93','#e6e1d6','#2a2d36'],
 eye:['#15101c','#2a2d36','#ffd84a','#ff5a3c','#7cf0ff','#9dff6a','#f5f5f5','#c45cff','#ff9a3c']};
const SLOT_SW={skin:[...SW.skin,...SW.mon.slice(0,6)],hair:[...SW.hair,...SW.mon.slice(6,12)],main:[...SW.cloth,...SW.mon],second:[...SW.dark,...SW.cloth.slice(0,6),...SW.mon.slice(12)],trim:SW.trim,eye:SW.eye};
const TIERS={normal:{n:'Normal',s:1},elite:{n:'Elite',s:1.3,line:0x8a6418,eye:0xffd84a},boss:{n:'Boss',s:1.9,line:0x6a1b2a,eye:0xff5a3c}};
const OLD_TYPES={humanoid:['human','adult'],quadruped:['beast','wolf'],slime:['slime','drop'],spider:['spider','spider'],flyer:['flyer','bat']};

function normSettings(s){
 s=s||{};let plan=s.plan,kind=s.kind;const c=s.colors||{};
 if(!PLANS[plan]&&OLD_TYPES[s.type])[plan,kind]=OLD_TYPES[s.type];
 if(!Object.prototype.hasOwnProperty.call(PLANS,plan))plan='human';const P=PLANS[plan];if(!Object.prototype.hasOwnProperty.call(P.kinds,kind))kind=Object.keys(P.kinds)[0];
 const n=(v,d)=>clamp(isFinite(+v)&&v!==''&&v!=null?+v:d,0.6,1.6);
 const col=(v,d)=>{try{return toHex(v==null||v===''?d:v);}catch(e){return toHex(d);}};
 const parts={},traits={},sp=s.parts||{},st=s.traits||{};
 const base=P.kinds[kind].dye20||{};
 for(const k in PART_OPTS)parts[k]=sp[k]==='auto'||PART_OPTS[k].includes(sp[k])?sp[k]:'auto';
 for(const k in TRAIT_OPTS)traits[k]=TRAIT_OPTS[k].includes(st[k])?st[k]:'auto';
 if(s.extras){const e=s.extras;if(e.hat)parts.hat='straw';if(e.helmet)parts.hat='helm';if(e.horns)traits.horns='nubs';if(e.tail)traits.tail='thin';if(e.wings)traits.wings='bat';if(e.eyes)traits.eyes='three';}
 return {plan,kind,height:n(s.height,1),width:n(s.width,1),head:n(s.head,1),tier:TIERS[s.tier]?s.tier:(s.boss?'boss':'normal'),
  colors:{skin:col(c.skin,base.skin||'#e3b48e'),hair:col(c.hair,base.hair||'#5e3a22'),main:col(c.main||c.top,base.main||'#3a5f9a'),second:col(c.second||c.bottom,base.second||'#3b3f4a'),trim:col(c.trim||c.accent,base.trim||'#d2a63e'),eye:col(c.eye,base.eye||'#15101c')},
  parts,traits,...(s.shift8?{shift8:clean8(s.shift8)}:{}),...(s.cut5===1||s.cut5===2?{cut5:s.cut5}:{}),morph:normMorph(s.morph),fsize:normFsize(s.fsize)};
}
const FSIZE_KEYS=['horns','ears','eyes','mouth'];
function normFsize(f){const o={};if(f&&typeof f==='object')for(const k of FSIZE_KEYS){const x=+f[k];if(isFinite(x)&&x>0){const w=R(clamp(x,.5,2.5)*4)/4;if(w!==1)o[k]=w;}}return o;}
function normMorph(m){const o={};if(m&&typeof m==='object')for(const [k] of PART_CATS){const v=m[k];if(Array.isArray(v)&&v.length===3){const w=v.map(x=>R(clamp(isFinite(+x)&&+x>0?+x:1,.4,2.5)*100)/100);if(w.some(x=>x!==1))o[k]=w;}}return o;}
function resolveParts(s,P,k){const o={};for(const p in PART_OPTS){const v=s.parts[p];o[p]=v!=='auto'?v:(k.dp&&k.dp[p])||(typeof k[p]==='string'?k[p]:null)||(P.dp&&P.dp[p])||'none';}return o;}

/* ---------- part editing: size, length and thickness for each kind of body part ---------- */
const PART_CATS=[
 ['head','Head',/^(head|jawP|canopy|stalkP)/],
 ['neck','Neck',/^neckP/],
 ['body','Body',/^(torso|thorax|abdomenP|mid|trunk|mound|shellP|leaves|ridgeP|mossP|skirtP|scarfP|segP|pole|crysP)/],
 ['arms','Arms',/^(arm|branch|claw|pincer|finger)/],
 ['legs','Legs',/^(leg|fleg|bleg|root)/],
 ['tail','Tail',/^(tailP|fanP)/],
 ['wings','Wings',/^(wing|fin$)/],
 ['tent','Tentacles',/^tentP/],
 ['gear','Held items',/^hand[LR]P$/]];
const MORPH_AXES=['size','length','thick'];
function partCat(m){if(!m||!m.name)return null;for(const [k,,re] of PART_CATS)if(re.test(m.name))return k;return null;}
function catLabel(b,k){if(k==='wings'&&b.plan==='fish')return 'Fins';const c=PART_CATS.find(x=>x[0]===k);return c?c[1]:k;}
function bodyCats(b){const set=new Set();for(const m of b.parts){const k=partCat(m);if(k)set.add(k);}return PART_CATS.map(c=>c[0]).filter(k=>set.has(k));}
function partAxis(m){m.geometry.computeBoundingBox();const e=m.geometry.boundingBox.getSize(new T.Vector3()),t=.01;
 return e.y>=e.x-t&&e.y>=e.z-t?'y':e.z>=e.x-t?'z':'x';}
function applyMorph(b,mo){
 if(!mo||!Object.keys(mo).length)return;
 b.root.updateMatrixWorld(true);const lo0=new T.Box3().setFromObject(b.rig).min.y;
 const done=new Set();
 for(const m of b.parts){const k=partCat(m),v=k&&mo[k];if(!v)continue;const [sz,ln,th]=v;
  const sv=new T.Vector3(sz*th,sz*th,sz*th);sv[partAxis(m)]=sz*ln;m.scale.multiply(sv);
  const j=m.parent;if(done.has(j))continue;done.add(j);
  for(const ch of j.children)if(ch!==m&&ch.userData.j&&!ch.isMesh)ch.position.multiply(sv);}
 b.root.updateMatrixWorld(true);b.rig.position.y+=lo0-new T.Box3().setFromObject(b.rig).min.y;
}

/* ---------- makeBody(settings): one function for every character ---------- */
function makeBody(settings){
 const s=normSettings(settings),P=PLANS[s.plan],k=P.kinds[s.kind],tier=TIERS[s.tier];s.shift8??=clean8({});
 const c={};for(const key in s.colors)c[key]=hx(s.colors[key]);
 if(tier.eye&&!isBright(c.eye))c.eye=tier.eye;
 const ts=tier.s,bs={plan:s.plan,kind:s.kind,H:Math.min(2.6,s.height*ts),W:Math.min(2.6,s.width*ts),Hd:Math.min(2.4,s.head*Math.pow(ts,.8)),parts:resolveParts(s,P,k),traits:s.traits};
 const b={plan:s.plan,kind:s.kind,s,gait:'biped',j:{},p:{},parts:[],legs:[],rest:[],d:{},mat:makeVoxelMaterial(),line:tier.line||null};
 b.root=new T.Group();b.pop=new T.Group();b.rig=new T.Group();b.rig.userData.j=1;b.root.add(b.pop);b.pop.add(b.rig);
 b.anatomy=L4.get("body")&&L4.anatomy;b.office=L4.get("body")?role5(s):"";b.clean=!!b.office&&L4.office;sculptSettings(b,bs,k);if(b.anatomy)prepare6(b,bs,k,c);prep8(b);partSalt=1;FSZ=s.fsize;try{P.build(b,bs,c,k);}finally{FSZ=null;}if(!b.core)b.core=b.rig;stance4(b);(b.clean?pose5:previous5.pose5)(b);if(b.anatomy)pose6(b);stance9(b);applyMorph(b,s.morph);finish9(b);if(b.art11)face11(b);
 if(b.wings&&k.wings==='bug'||b.gait==='hover'&&b.wings&&b.plan==='insect')b.buzz=1;
 if(b.plan==='orb'&&s.kind==='bomb')b.bomb=1;
 b.root.updateMatrixWorld(true);
 const box=new T.Box3().setFromObject(b.rig);
 if(b.redrawn13&&!b.hover&&b.gait!=='flyer'&&b.gait!=='fish'&&box.min.y<0){
   b.rig.position.y-=box.min.y;b.root.updateMatrixWorld(true);box.setFromObject(b.rig)
 }
 b.h=box.max.y;b.lo=box.min.y;b.rx=Math.max(-box.min.x,box.max.x);b.rz=Math.max(-box.min.z,box.max.z);b.zf=box.max.z;b.zb=-box.min.z;
 b.r=Math.max(b.rx,b.rz,Math.hypot(b.rx,b.rz)*0.78);b.hopH=2+b.h*.06;
 b.rig.traverse(o=>{if(o.userData.j)b.rest.push({o,p:o.position.clone(),r:o.rotation.clone(),s:o.scale.clone()});});
 b.PA=new Float32Array(b.rest.length*9);b.PB=new Float32Array(b.rest.length*9);
 if(b.head8)features(b,b.index8);b.shadow=makeDitherShadow();
 const air=b.hover||b.gait==='flyer'||b.gait==='fish',sf=air?0.62:b.gait==='multi'?0.92:b.gait==='slime'?1.08:0.95;
 b.shadow.scale.set(b.rx*sf+2,1,b.rz*sf+2);b.pop.add(b.shadow);
 return b;
}
function disposeBody(b){b.root.traverse(o=>{if(o.geometry)o.geometry.dispose();});b.mat.dispose();b.shadow.material.dispose();}

/* ---------- seeded random characters ---------- */
function hashStr(s){let h=2166136261>>>0;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
const ROLE_GEAR={
 player:{main:['sword','sword','axe','hammer','spear','staff','wand','bow','dagger','club'],off:['none','none','shield','round','book','torch','dagger','lantern'],hat:['none','none','helm','horned','knight','hood','wizard','feather','circlet','bandana'],outfit:['armor','armor','tunic','robe','coat','vest','shirt'],back:['none','cape','cape','quiver','sheath','backpack']},
 npc:{main:['none','none','pitchfork','shovel','pickaxe','rod','book','mug','torch','lantern','scythe','hammer','staff','spear'],off:['none','none','none','sack','book','lantern','mug'],hat:['none','none','straw','cap','chef','mining','tophat','feather','flower','bandana','hood','pot','helm'],outfit:['shirt','tunic','apron','vest','dress','coat','robe','rags'],back:['none','none','none','backpack','barrel','cape']}};
const MON_PLANS=[['beast',3],['lizard',2],['serpent',1.5],['bird',1.5],['flyer',1.5],['spider',1.5],['insect',2],['crab',1.5],['fish',1],['slime',2],['orb',2],['plant',1.5],['golem',1],['human',1.5]];
function settingsFromSeed(seed,role,keep){
 const r=mulberry32(hashStr(String(seed)+'|'+(role||'any'))),pick=a=>a[Math.floor(r()*a.length)],rng=(a,b)=>a+(b-a)*r(),q=v=>R(v*20)/20,ch=p=>r()<p;
 if(!role||role==='any'){const x=r();role=x<.22?'player':x<.45?'npc':x<.9?'monster':'boss';}
 const s={parts:{},traits:{},colors:{}};
 if(role==='player'||role==='npc'){
  const G=ROLE_GEAR[role];s.plan='human';
  s.kind=role==='player'?pick(['adult','adult','adult','elf','dwarf','brute','lizardfolk','orc']):pick(['adult','adult','adult','adult','elder','child','dwarf','elf','brute','goblin']);
  s.height=q(rng(.85,1.15));s.width=q(rng(.85,1.2));s.head=q(rng(.9,1.15));s.tier='normal';
  s.parts={hair:pick(PART_OPTS.hair.slice(1)),beard:ch(.3)?pick(PART_OPTS.beard.slice(1)):'none',hat:pick(G.hat),face:ch(.12)?pick(PART_OPTS.face.slice(1)):'none',outfit:pick(G.outfit),legs:pick(['pants','pants','pants','shorts','skirt']),main:pick(G.main),off:pick(G.off),back:pick(G.back)};
  if(s.parts.outfit==='dress'||s.parts.outfit==='robe')s.parts.legs='pants';
  s.colors={skin:pick(SW.skin.slice(0,9)),hair:pick(SW.hair),main:pick(SW.cloth),second:pick(SW.dark),trim:pick(SW.trim),eye:ch(.85)?'#15101c':pick(SW.eye.slice(2))};
  for(const t in TRAIT_OPTS)s.traits[t]='auto';
 }else{
  let tot=0;for(const [,w] of MON_PLANS)tot+=w;let x=r()*tot;s.plan='beast';for(const [p,w] of MON_PLANS){x-=w;if(x<=0){s.plan=p;break;}}
  const P=PLANS[s.plan];s.kind=pick(Object.keys(P.kinds));
  if(s.plan==='human')s.kind=pick(['goblin','orc','skeleton','zombie','lizardfolk','brute']);
  s.height=q(rng(.8,1.3));s.width=q(rng(.8,1.3));s.head=q(rng(.85,1.3));s.tier=role==='boss'?'boss':ch(.18)?'elite':'normal';
  const main=pick(SW.mon),eye=ch(.6)?pick(SW.eye.slice(2)):'#15101c';
  s.colors={skin:pick(SW.skin.concat(SW.mon)),hair:pick(SW.mon.concat(SW.hair)),main,second:toHex(mixc(shade(main,.6),hx(pick(SW.mon)),.3)),trim:pick(SW.trim),eye};
  const X=role==='boss'?2:1;
  for(const t in TRAIT_OPTS)s.traits[t]='auto';
  if(P.traits.includes('horns')&&ch(.14*X))s.traits.horns=pick(TRAIT_OPTS.horns.slice(2));
  if(P.traits.includes('wings')&&ch(.08*X))s.traits.wings=pick(['bat','feather','bug']);
  if(P.traits.includes('spikes')&&ch(.14*X))s.traits.spikes=pick(['ridge','spiky']);
  if(P.traits.includes('pattern')&&ch(.25))s.traits.pattern=pick(['spots','stripes','belly','patches']);
  if(P.traits.includes('eyes')&&ch(.12*X))s.traits.eyes=pick(['big','one','three','four','many']);
  if(P.traits.includes('tail')&&ch(.08))s.traits.tail=pick(TRAIT_OPTS.tail.slice(2));
  s.morph={};const mm=(key,p)=>{if(ch(p))s.morph[key]=[q(rng(.8,1.35)),q(rng(.75,1.45)),q(rng(.8,1.3))];};
  mm('head',.3*X);mm('neck',.3);mm('body',.2);mm('arms',.25);mm('legs',.3);mm('tail',.3);mm('wings',.3);mm('tent',.3);
  for(const p in PART_OPTS)s.parts[p]='auto';
  if(ch(.06*X))s.parts.hat=pick(['crown','horned','helm','wizard','tophat','flower','bandana']);
  if(s.plan==='human'||s.plan==='golem'){s.parts.main=pick(['club','sword','axe','spear','dagger','none','hammer','staff']);if(s.plan==='human'){s.parts.outfit=pick(['rags','vest','armor','bare','tunic']);s.colors.skin=pick(SW.mon.slice(0,14));}}
 }
 if(s.plan==='human'){
   if(['orc','goblin'].includes(s.kind))s.colors.skin=pick(['#af3628','#588999','#873b37']);
   if(s.kind==='lizardfolk')s.colors.skin=pick(['#728947','#5e8c70']);
   if(s.parts.outfit==='rags')s.parts.outfit='coat';
   if(s.parts.hair==='mohawk')s.parts.hair='bun'
 }
 if(keep){const k=normSettings(keep);s.plan=k.plan;s.kind=k.kind;s.height=k.height;s.width=k.width;s.head=k.head;s.tier=k.tier;s.morph=k.morph;}
 return normSettings(s);
}

/* ---------- presets: [skin, hair, main, second, trim, eye] ---------- */
function PR(group,name,plan,kind,col,parts,traits,dims,tier,note){const [h,w,hd]=dims||[1,1,1];const C={};COLOR_SLOTS.forEach((k,i)=>C[k]=col[i]);
 return {group,name,note:note||'',s:normSettings({plan,kind,height:h,width:w,head:hd,tier:tier||'normal',colors:C,parts:parts||{},traits:traits||{}})};}
const E='#15101c';
const PRESETS=[
 /* players */
 PR('Tower','Kabuto guard','human','adult',['#e3b48e','#5e3a22','#3a5f9a','#3b3f4a','#d2a63e',E],{hat:'knight',outfit:'armor',main:'sword',off:'shield',back:'cape'}),
 PR('Tower','Onmyōji analyst','human','elf',['#f2d1b3','#e6e1d6','#4e3a72','#2a2d36','#d2a63e',E],{hat:'wizard',outfit:'robe',main:'staff',back:'cape'}),
 PR('Tower','Night shinobi','human','adult',['#c98e64','#231b16','#2f4f3a','#2a2d36','#93405f',E],{hat:'hood',face:'mask',outfit:'vest',main:'dagger',off:'dagger',back:'sheath'}),
 PR('Tower','Yumi courier','human','elf',['#e3b48e','#b98a45','#4c7f3e','#5e3f2a','#c39a3a',E],{hair:'ponytail',hat:'feather',outfit:'tunic',main:'bow',back:'quiver'}),
 PR('Tower','Miko registrar','human','adult',['#a5693f','#3e2a1f','#cfd3d8','#3b3f4a','#d2a63e',E],{hair:'bun',hat:'circlet',outfit:'robe',main:'hammer',off:'book'}),
 PR('Tower','Oni fire captain','human','brute',['#c98e64','#9a3a28','#c98e64','#5e3f2a','#c63f46',E],{hair:'mohawk',beard:'full',face:'warpaint',outfit:'bare',main:'axe'}),
 /* npcs */
 PR('Tower','Garden keeper','human','adult',['#e3b48e','#8a5a2c','#3a5f9a','#5e3f2a','#c9682c',E],{hat:'straw',outfit:'apron',main:'pitchfork',beard:'stubble'}),
 PR('Tower','Kōban patrol','human','adult',['#c98e64','#3e2a1f','#6e2d33','#3b3f4a','#b9922f',E],{hat:'helm',outfit:'armor',main:'spear',off:'round',beard:'mustache'}),
 PR('Tower','Kimono broker','human','adult',['#f2d1b3','#231b16','#93405f','#4a3a2c','#d2a63e',E],{hat:'feather',outfit:'coat',off:'sack',beard:'mustache',back:'backpack'}),
 PR('Tower','Katana smith','human','brute',['#a5693f','#231b16','#7a5233','#3b3f4a','#e0802f',E],{hair:'bald',beard:'full',outfit:'apron',main:'hammer'}),
 PR('Tower','Cormorant fisher','human','adult',['#e3b48e','#b98a45','#2f6f6e','#2f4f6e','#c39a3a',E],{hat:'cap',outfit:'vest',main:'rod',beard:'full',back:'barrel'}),
 PR('Tower','Ryokan host','human','adult',['#e3b48e','#9a3a28','#cfd3d8','#4a3a2c','#7a5233',E],{hair:'bun',outfit:'apron',main:'mug'},[1,1.15,1]),
 PR('Tower','Mochi maker','human','adult',['#f2d1b3','#dcc184','#e3d8bf','#6a6f7a','#c39a3a',E],{hat:'chef',outfit:'apron',off:'sack'},[1,1.1,1]),
 PR('Tower','Matagi scout','human','adult',['#c98e64','#5e3a22','#7a5233','#4a3a2c','#4c7f3e',E],{hat:'feather',outfit:'coat',main:'spear',back:'backpack',beard:'stubble'}),
 PR('Tower','Kampo clerk','human','elf',['#e3b48e','#2f6b45','#56702f','#5e3f2a','#dc6b96',E],{hair:'braids',hat:'flower',outfit:'dress',off:'sack'}),
 PR('Tower','Sutra keeper','human','elder',['#f2d1b3','#e6e1d6','#2a2d36','#2a2d36','#d2a63e',E],{outfit:'robe',off:'book',beard:'none'}),
 PR('Tower','Taiko leader','human','elf',['#f2d1b3','#c4602a','#c39a3a','#4b2a30','#93405f',E],{hair:'curly',hat:'feather',outfit:'coat',main:'wand',back:'cape'}),
 PR('Tower','Court envoy','human','adult',['#f2d1b3','#dcc184','#6e2d33','#2a2d36','#d2a63e',E],{hair:'long',hat:'circlet',outfit:'coat',main:'wand',back:'cape'}),
 PR('Tower','Tunnel foreman','human','dwarf',['#c98e64','#9a3a28','#5e3f2a','#3b3f4a','#d2a63e',E],{hat:'mining',outfit:'vest',main:'pickaxe',beard:'full'}),
 PR('Tower','Andon warden','human','elder',['#e3b48e','#e6e1d6','#2f4f6e','#2a2d36','#c39a3a',E],{hat:'cap',outfit:'coat',off:'lantern',beard:'full'}),
 PR('Tower','Zashiki child','human','child',['#e3b48e','#b98a45','#c9682c','#3a5f9a','#d2a63e',E],{hair:'short'}),
 PR('Tower','Tea master','human','elder',['#c98e64','#e6e1d6','#7a5233','#4a3a2c','#c39a3a',E],{main:'staff'}),
 /* charm crawl foes */
 PR('Tower','Silkworm omen','serpent','grub',['#b9a77a','#a08a5a','#d9c9a0','#b9a77a','#c39a3a',E]),
 PR('Tower','Ink kabutomushi','insect','beetle',['#2a2d36','#5e3f7c','#4a3f5e','#2a2d36','#c63f46','#ffd84a'],{},{horns:'none'}),
 PR('Tower','Inoshishi runner','beast','boar',['#c98e64','#3e2a1f','#7a5233','#5e3f2a','#c63f46','#ff5a3c']),
 PR('Tower','Bamboo spout','slime','cone',['#4c9f5c','#204929','#4c9f5c','#9cbf7a','#c0d4af',E]),
 PR('Tower','Fuse chōchin','orb','bomb',['#33363f','#33363f','#33363f','#2a2d36','#c63f46','#ffd84a']),
 PR('Tower','Kura sentry','golem','bulwark',['#6e727c','#4a4e58','#6e727c','#4a4e58','#c39a3a','#ff9a3c']),
 PR('Tower','Parcel nezumi','beast','rat',['#dc6b96','#3e2a1f','#7a5233','#c98e64','#e3d8bf',E],{},{spikes:'spiky'}),
 PR('Tower','Festival kurage','orb','jelly',['#c76f93','#e3d8bf','#c76f93','#dc6b96','#e3d8bf','#7cf0ff']),
 PR('Tower','Eaves spider','spider','jumper',['#5e3f7c','#5e3f7c','#3b2a4a','#2a2d36','#9dff6a','#9dff6a']),
 PR('Tower','Kappa jumper','lizard','frog',['#c0d4af','#204929','#4c9f5c','#c0d4af','#c63f46',E]),
 PR('Tower','Kiln onibi','orb','flame',['#e0802f','#c63f46','#e0802f','#c63f46','#ffd84a','#3b1a10']),
 PR('Tower','Moss kame','lizard','turtle',['#9cbf7a','#7a5233','#56702f','#9cbf7a','#c39a3a',E]),
 PR('Tower','Night yūrei','orb','shade',['#2a2d36','#3b2a4a','#3b2a4a','#2a2d36','#8a5fb0','#ff5a3c']),
 PR('Tower','Gashadokuro mask','orb','skull',['#e3d8bf','#e3d8bf','#e3d8bf','#b3a385','#c63f46','#ff5a3c']),
 PR('Tower','Kura magistrate','golem','keeper',['#4a4e58','#2a2d36','#4a4e58','#33363f','#d2a63e','#7cf0ff'],{},{},[1,1,1],'boss'),
 /* islands: lakeside */
 PR('Tower','Reed imori','lizard','newt',['#c0d4af','#204929','#34957a','#c0d4af','#e0802f',E]),
 PR('Tower','Lantern namazu','fish','pike',['#c0d4af','#204929','#56702f','#c0d4af','#903f2b','#ffd84a'],{},{pattern:'stripes'}),
 PR('Tower','Pond guardian','lizard','turtle',['#56702f','#4c9f5c','#57241b','#7a5233','#c0d4af','#ffd84a'],{},{spikes:'ridge',pattern:'spots'}),
 PR('Tower','Aosagi messenger','bird','heron',['#c39a3a','#57241b','#8a7a6a','#c0d4af','#204929','#ffd84a'],{},{},[1,1,1],'boss'),
 /* desert */
 PR('Tower','Gilt kanahebi','lizard','skink',['#e3d8bf','#7a5233','#c9a24a','#e3d8bf','#903f2b',E],{},{pattern:'stripes'}),
 PR('Tower','Ember sasori','crab','scorpion',['#57241b','#57241b','#a04530','#57241b','#ffd84a',E]),
 PR('Tower','Bamboo watchman','plant','cactus',['#c0d4af','#204929','#4c9f5c','#204929','#dc6b96',E]),
 PR('Tower','Sand office nushi','serpent','worm',['#e3d8bf','#7a5233','#c9a24a','#7a5233','#c63f46','#ff9a3c'],{},{spikes:'ridge'},[1,1,1],'boss'),
 /* snow */
 PR('Tower','Moon usagi','beast','rabbit',['#c0d4af','#7fa3c8','#e6e1d6','#cfd3d8','#7fa3c8',E]),
 PR('Tower','Snow kuma','beast','bear',['#2a2d36','#cfd3d8','#e6e1d6','#cfd3d8','#7fa3c8','#7cf0ff']),
 PR('Tower','Frost kaiko','flyer','moth',['#c8c8cc','#7fa3c8','#c8d8e0','#e6e1d6','#7cf0ff','#2f4f7a']),
 PR('Tower','Yuki shika','beast','deer',['#2f4f7a','#e6e1d6','#7fa3c8','#e6e1d6','#7cf0ff','#7cf0ff'],{},{},[1,1,1],'boss'),
 /* coast */
 PR('Tower','Heike crab','crab','crab',['#c39a3a','#e3d8bf','#903f2b','#c39a3a','#e3d8bf',E],{},{pattern:'spots'}),
 PR('Tower','Port kamome','bird','gull',['#c39a3a','#6e727c','#e6e1d6','#e6e1d6','#c63f46',E],{hat:'bandana'}),
 PR('Tower','Current kurage','orb','jelly',['#34957a','#c0d4af','#34957a','#7fc8b4','#c0d4af','#7cf0ff']),
 PR('Tower','Chōchin hermit','crab','hermit',['#c39a3a','#c39a3a','#903f2b','#c39a3a','#e0802f','#ffd84a'],{},{},[1,1,1],'boss'),
 /* farm */
 PR('Tower','Field kakashi','golem','scarecrow',['#c39a3a','#c39a3a','#6e2d33','#3a5f9a','#c39a3a','#15101c']),
 PR('Tower','Daikon mogura','beast','mole',['#dc6b96','#3e2a1f','#57241b','#7a5233','#dc6b96',E],{hat:'flower'}),
 PR('Tower','Dawn niwatori','bird','chicken',['#c39a3a','#204929','#903f2b','#c9682c','#c63f46','#ff5a3c']),
 PR('Tower','Rice guardian','golem','wood',['#c39a3a','#c39a3a','#b98a45','#7a5233','#e0802f','#ff9a3c'],{hat:'straw'},{},[1,1,1],'boss'),
 /* night camp */
 PR('Tower','Dusk kitsune','beast','wolf',['#2a2d36','#1f2a44','#2a2d36','#3b3f4a','#5f86b8','#7cf0ff']),
 PR('Tower','Kiln ko-oni','human','goblin',['#a04530','#231b16','#57241b','#2a2d36','#e0802f','#ffd84a'],{outfit:'bare',legs:'bare'},{horns:'devil',wings:'bat',tail:'thin'}),
 PR('Tower','Ledger fukurō','bird','owl',['#c39a3a','#3e2a1f','#5e3f2a','#c39a3a','#c39a3a','#ffd84a']),
 PR('Tower','Grove kodama','plant','treant',['#57241b','#204929','#57241b','#3e2a1f','#e0802f','#ffb43a'],{},{},[1,1,1],'boss'),
 /* monsters */
 PR('Tower','Soda mochi','slime','drop',['#4c9f5c','#204929','#4c9f5c','#9cbf7a','#c0d4af',E]),
 PR('Tower','Kagami mochi','slime','king',['#5f86b8','#2f4f7a','#5f86b8','#9cc0e6','#d2a63e',E],{},{},[1,1,1],'boss'),
 PR('Tower','White kitsune','beast','wolf',['#3b3f4a','#e6e1d6','#6e727c','#c8c8cc','#c63f46','#ffd84a']),
 PR('Tower','Tsuchigumo','spider','spider',['#5e3a22','#c63f46','#3b2a4a','#2a2d36','#c63f46','#ff5a3c'],{},{},[1,1,1],'elite'),
 PR('Tower','Red jorōgumo','spider','widow',['#2a2d36','#c63f46','#231b16','#2a2d36','#c63f46','#ff5a3c']),
 PR('Tower','Blue ko-oni','human','goblin',['#56702f','#231b16','#7a5233','#4a3a2c','#c39a3a','#ffd84a'],{main:'club'}),
 PR('Tower','Aka-oni porter','human','orc',['#4c7f3e','#231b16','#5e3f2a','#3b3f4a','#903f2b','#ff5a3c'],{main:'axe',off:'round'}),
 PR('Tower','Hone courier','human','skeleton',['#e3d8bf','#e3d8bf','#e3d8bf','#b3a385','#6e727c','#ff5a3c'],{main:'sword',off:'round'}),
 PR('Tower','Night shift shibito','human','zombie',['#7f9a6a','#3e2a1f','#3a5f9a','#4a3a2c','#7a5233','#ffd84a']),
 PR('Tower','Paper yūrei','orb','ghost',['#e6e1d6','#c8c8cc','#e6e1d6','#cfd3d8','#7cf0ff',E]),
 PR('Tower','Hitotsume light','orb','eye',['#a04530','#6e2d33','#b85a4a','#6e2d33','#c63f46','#9dff6a']),
 PR('Tower','Honey hachi','insect','bee',['#2a2d36','#231b16','#d2a63e','#2a2d36','#e6e1d6',E]),
 PR('Tower','Courier ari','insect','ant',['#57241b','#57241b','#903f2b','#57241b','#c39a3a',E]),
 PR('Tower','Rice kamakiri','insect','mantis',['#9cbf7a','#204929','#4c9f5c','#56702f','#c0d4af','#2a2d36']),
 PR('Tower','Ōmukade','serpent','centipede',['#c9682c','#57241b','#903f2b','#57241b','#c39a3a','#ffd84a']),
 PR('Tower','Twilight kōmori','flyer','bat',['#c98e64','#4b2a30','#3b2a4a','#4a3f5e','#c63f46','#ff5a3c']),
 PR('Tower','Karasu tengu','bird','crow',['#c39a3a','#231b16','#2a2d36','#3b3f4a','#5f86b8','#ffd84a']),
 PR('Tower','Kasa kinoko','plant','mushroom',['#e3d8bf','#e3d8bf','#c63f46','#e3d8bf','#f5f5f5',E]),
 PR('Tower','Camellia maw','plant','snapper',['#c63f46','#4c9f5c','#c63f46','#e6a0a8','#4c9f5c','#ffd84a']),
 PR('Tower','Ishi guardian','golem','stone',['#8f8a7c','#6e727c','#8f8a7c','#6a6f7a','#4c9f5c','#7cf0ff']),
 PR('Tower','Amethyst nio','golem','crystal',['#5e3f7c','#8a5fb0','#4e3a72','#33363f','#c45cff','#c45cff'],{},{},[1,1,1],'elite'),
 PR('Tower','Storm ryū','lizard','dragon',['#c39a3a','#903f2b','#6e2d33','#c39a3a','#a04530','#ffd84a'],{},{},[1,1,1],'boss')];
const cast20=["Kabuto guard", "Onmyōji analyst", "Night shinobi", "Yumi courier", "Miko registrar", "Oni fire captain", "Garden keeper", "Kōban patrol", "Kimono broker", "Katana smith", "Cormorant fisher", "Ryokan host", "Mochi maker", "Matagi scout", "Kampo clerk", "Sutra keeper", "Taiko leader", "Court envoy", "Tunnel foreman", "Andon warden", "Zashiki child", "Tea master", "Silkworm omen", "Ink kabutomushi", "Inoshishi runner", "Bamboo spout", "Fuse chōchin", "Kura sentry", "Parcel nezumi", "Festival kurage", "Eaves spider", "Kappa jumper", "Kiln onibi", "Moss kame", "Night yūrei", "Gashadokuro mask", "Kura magistrate", "Reed imori", "Lantern namazu", "Pond guardian", "Aosagi messenger", "Gilt kanahebi", "Ember sasori", "Bamboo watchman", "Sand office nushi", "Moon usagi", "Snow kuma", "Frost kaiko", "Yuki shika", "Heike crab", "Port kamome", "Current kurage", "Chōchin hermit", "Field kakashi", "Daikon mogura", "Dawn niwatori", "Rice guardian", "Dusk kitsune", "Kiln ko-oni", "Ledger fukurō", "Grove kodama", "Soda mochi", "Kagami mochi", "White kitsune", "Tsuchigumo", "Red jorōgumo", "Blue ko-oni", "Aka-oni porter", "Hone courier", "Night shift shibito", "Paper yūrei", "Hitotsume light", "Honey hachi", "Courier ari", "Rice kamakiri", "Ōmukade", "Twilight kōmori", "Karasu tengu", "Kasa kinoko", "Camellia maw", "Ishi guardian", "Amethyst nio", "Storm ryū"];
for(const [key,[family,name]] of Object.entries({"human|adult": ["Tower staff", "Company worker"], "human|child": ["Tower staff", "Zashiki child"], "human|elder": ["Tower staff", "Tea elder"], "human|brute": ["Tower staff", "Sumō build"], "human|dwarf": ["Tower staff", "Craft worker"], "human|goblin": ["Tower staff", "Ko-oni"], "human|orc": ["Tower staff", "Ō-oni"], "human|elf": ["Tower staff", "Spirit envoy"], "human|lizardfolk": ["Tower staff", "Kappa clerk"], "human|skeleton": ["Tower staff", "Hone worker"], "human|zombie": ["Tower staff", "Shibito"], "golem|stone": ["Guardians", "Ishi guardian"], "golem|crystal": ["Guardians", "Jewel nio"], "golem|wood": ["Guardians", "Rice effigy"], "golem|keeper": ["Guardians", "Kura lord"], "golem|bulwark": ["Guardians", "Gate guardian"], "golem|snow": ["Guardians", "Yukidaruma"], "golem|scarecrow": ["Guardians", "Kakashi"], "beast|wolf": ["Spirit beasts", "Kitsune"], "beast|bear": ["Spirit beasts", "Kuma"], "beast|boar": ["Spirit beasts", "Inoshishi"], "beast|cat": ["Spirit beasts", "Bakeneko"], "beast|deer": ["Spirit beasts", "Shika"], "beast|bull": ["Spirit beasts", "Shishi dancer"], "beast|horse": ["Spirit beasts", "Festival horse"], "beast|sheep": ["Spirit beasts", "Cloud hitsuji"], "beast|rabbit": ["Spirit beasts", "Moon usagi"], "beast|rat": ["Spirit beasts", "Nezumi"], "beast|mole": ["Spirit beasts", "Mogura"], "lizard|skink": ["Pond spirits", "Kanahebi"], "lizard|newt": ["Pond spirits", "Imori"], "lizard|croc": ["Pond spirits", "River wani"], "lizard|turtle": ["Pond spirits", "Kame"], "lizard|frog": ["Pond spirits", "Kappa"], "lizard|dragon": ["Pond spirits", "Ryū"], "serpent|snake": ["Long spirits", "Shirohebi"], "serpent|grub": ["Long spirits", "Kaiko"], "serpent|worm": ["Long spirits", "Sand nushi"], "serpent|centipede": ["Long spirits", "Ōmukade"], "serpent|eel": ["Long spirits", "Unagi"], "bird|chicken": ["Messengers", "Niwatori"], "bird|owl": ["Messengers", "Fukurō"], "bird|crow": ["Messengers", "Karasu tengu"], "bird|gull": ["Messengers", "Kamome"], "bird|heron": ["Messengers", "Aosagi"], "bird|duck": ["Messengers", "Kamo"], "flyer|bat": ["Winged spirits", "Kōmori"], "flyer|dragonling": ["Winged spirits", "Cloud ryū"], "flyer|moth": ["Winged spirits", "Moon ga"], "spider|spider": ["Web spirits", "Tsuchigumo"], "spider|tarantula": ["Web spirits", "Mountain kumo"], "spider|widow": ["Web spirits", "Jorōgumo"], "spider|jumper": ["Web spirits", "Eaves jumper"], "insect|beetle": ["Garden insects", "Kabutomushi"], "insect|ladybug": ["Garden insects", "Tentōmushi"], "insect|ant": ["Garden insects", "Ari"], "insect|bee": ["Garden insects", "Hachi"], "insect|firefly": ["Garden insects", "Hotaru"], "insect|mantis": ["Garden insects", "Kamakiri"], "crab|crab": ["Shell guardians", "Heike crab"], "crab|hermit": ["Shell guardians", "Yadokari"], "crab|scorpion": ["Shell guardians", "Sasori"], "crab|lobster": ["Shell guardians", "Ise ebi"], "fish|fish": ["Pond fish", "Tai"], "fish|pike": ["Pond fish", "River namazu"], "fish|puffer": ["Pond fish", "Fugu"], "fish|angler": ["Pond fish", "Chōchin ankō"], "fish|koi": ["Pond fish", "Nishikigoi"], "slime|drop": ["Rice spirits", "Mochi"], "slime|cube": ["Rice spirits", "Yōkan"], "slime|cone": ["Rice spirits", "Bamboo spout"], "slime|puddle": ["Rice spirits", "Kuzu pool"], "slime|king": ["Rice spirits", "Kagami mochi"], "orb|eye": ["Night parade", "Hitotsume"], "orb|skull": ["Night parade", "Hone mask"], "orb|bomb": ["Night parade", "Fuse chōchin"], "orb|flame": ["Night parade", "Onibi"], "orb|shade": ["Night parade", "Shadow yūrei"], "orb|wisp": ["Night parade", "Kitsunebi"], "orb|jelly": ["Night parade", "Kurage"], "orb|ghost": ["Night parade", "Paper yūrei"], "plant|mushroom": ["Grove spirits", "Kasa kinoko"], "plant|puffball": ["Grove spirits", "Spore daruma"], "plant|cactus": ["Grove spirits", "Bamboo guard"], "plant|snapper": ["Grove spirits", "Camellia maw"], "plant|sprout": ["Grove spirits", "Tea sprout"], "plant|treant": ["Grove spirits", "Kodama"]})){
 const [p,k]=key.split('|'); PLANS[p].n=family; PLANS[p].kinds[k].n=name
}
PRESETS.forEach((p,i)=>{
 p.name=cast20[i];p.note='';p.group=i<6?'Field team':i<22?'Tower staff':PLANS[p.s.plan].n;
 if(patterns9[i])patterns9[i].name=p.name;
 if(p.s.plan!=='human')return;
 const {colors:c,parts:g}=p.s;
 if(i!==15&&i!==19&&i!==21)c.hair='#292332';
 Object.assign(g,({
  0:{off:'shield',back:'none'},1:{back:'none'},4:{main:'wand',off:'book',hat:'flower',legs:'skirt'},5:{hair:'bun',hat:'bandana',main:'axe',outfit:'coat'},
  7:{hat:'cap',off:'lantern',outfit:'coat'},8:{hat:'none',hair:'bun',back:'none'},9:{hat:'bandana'},10:{hat:'straw'},12:{hat:'chef',main:'hammer'},
  13:{hat:'straw'},14:{hair:'bun',outfit:'robe'},15:{hat:'none',hair:'bald',main:'staff'},16:{hat:'bandana',hair:'ponytail',main:'club',off:'dagger',back:'none'},
  17:{hat:'tophat',main:'book',back:'none'},20:{outfit:'robe'},66:{outfit:'vest'},67:{hair:'bun',main:'club'},68:{off:'lantern',main:'none'},69:{outfit:'coat'}
 })[i]||{});
 if(i===4)Object.assign(c,{main:'#f0e7cb',second:'#b42e34',trim:'#cc3936'});
 if(i===7)Object.assign(c,{main:'#26394c',second:'#1c2537'});
 if(i===58){p.s.traits.wings='none';p.s.traits.tail='none';g.outfit='vest';g.main='torch'}if(i===66||i===67||i===5)c.skin=i===66?'#608ba2':'#bc4b37';
 if(i===1||i===11)c.hair='#26202c'
});
const dye20={snow:'ebede5 56667a e85634',horse:'82503b 3d292a e0bf66',sheep:'efdfbc 653f34 c39859',bull:'343342 6e4942 ddb34e',cat:'e8d8b0 653c2b b5351d',duck:'276d60 fcf0cd ffc053',dragonling:'598895 244566 f9e1a5',snake:'eddcba d08662 c4452f',eel:'24434b a68060 ebc270',tarantula:'4b3433 271d24 c07b40',jumper:'3f5a59 20283b d4864a',firefly:'405347 273539 c2fe62',ladybug:'ae2b2b 211d29 f4d896',lobster:'bb4027 763038 f09640',fish:'d65b4b eab692 b83c31',angler:'365870 1a293c ffd064',puffer:'cca556 f2e5ca b36423',koi:'eddfca 99412b dc3e2b',cube:'693a45 331e2c a66853',puddle:'72b2ac 438994 f9db92',wisp:'48b8c7 236578 dacb74',puffball:'eab255 824939 fde8b5',sprout:'4c9158 754836 b3cf61'};
for(let [plan,p] of Object.entries(PLANS))for(let [kind,k] of Object.entries(p.kinds)){
 const stock=PRESETS.find(z=>z.s.plan===plan&&z.s.kind===kind);
 k.dye20={...(stock?.s.colors||{hair:'#252332'})};
 if(dye20[kind])[k.dye20.main,k.dye20.second,k.dye20.trim]=dye20[kind].split(' ').map(a=>'#'+a);
 if(kind==='goblin')k.dye20.skin='#598597';
 if(kind==='lizardfolk')k.dye20.skin='#82aa65';
 if(kind==='snow')k.hat='none';
}
const GROUPS=[...new Set(PRESETS.map(p=>p.group))];

return {makeBody, animateBody, normSettings, disposeBody, stock8, PRESETS, PLANS, DUR};
})();
const SPEC={"grub": 22, "crawler": 23, "charger": 24, "spitter": 25, "bomber": 26, "bulwark": 27, "spiker": 28, "floater": 29, "keeper": 36, "clinger": 30, "hopper": 31, "cinder": 32, "shellback": 33, "murk": 34, "skull": 35, "sw_mite": 73, "sw_crawler": 78, "sw_drifter": 47, "sw_brute": 60, "sw_dart": 72, "sw_bramble": 79, "sw_hoarder": 54, "sw_mother": 47, "cr_mite": 23, "cr_wader": 37, "cr_torch": 58, "cr_ram": 24, "cr_sparker": 42, "cr_leaker": 61, "cr_smelter": 52, "tr_shade": 70, "tr_lobber": 1, "tr_lancer": 7, "tr_brute": 56, "tr_warden": 71, "bh_grunt": 73, "bh_spread": 2, "bh_sniper": 3, "bh_ringer": 26, "bh_bat": 76, "bh_warden": 80, "bh_core": 81, "dr_tapper": 16, "dr_stepper": 55, "dr_flutter": 77, "dr_jelly": 51, "dr_jellyo": 29, "dr_brute": 67, "dr_pod": 62, "dr_guard": 0, "dr_warden": 5, "tv_snake": 75, "tv_bat": 76, "tv_spider": 65, "tv_brute": 46, "tv_wraith": 70, "tv_float": 35, "tv_drone": 59, "tv_slab": 80, "tv_mummy": 68, "pl_maw": 44, "pl_wisp": 34, "pl_hop": 31, "pl_cling": 30, "pl_cinder": 32, "pl_skull": 35, "pl_murk": 61, "pl_lamp": 71, "fb_link": 17, "fb_chair": 36};
const NPCS={"hub": [11, 8, 19, 20], "crawl": [8, 3, 11, 59], "bullet": [7, 2, 0, 3], "drum": [16, 55, 21, 77], "crucible": [5, 9, 18, 58], "plunge": [19, 10, 40, 31], "swarm": [14, 6, 13, 53], "vault": [2, 18, 68, 15], "trials": [4, 1, 15, 21], "final": [17, 7, 36, 1]};
function roll15(seed,salt){
 let a=(seed^Math.imul(salt,0x9e3779b1))>>>0;
 a=Math.imul(a^(a>>>16),0x7feb352d);a=Math.imul(a^(a>>>15),0x846ca68b);a^=a>>>16;return n=>{a=(Math.imul(a,1664525)+1013904223)>>>0;return Math.floor(a/4294967296*n)}
}
function seed16(v){if(/^\d+$/.test(v)&&Number(v)<=4294967295)return Number(v);let x=2166136261;for(let c of v)x=Math.imul(x^c.codePointAt(0),16777619);return x>>>0}

const scenery={"crawl": ["work_bench", "sakura", "hanko", "noren", "bento", "geta", "furoshiki", "vending"], "bullet": ["work_radio", "matsu", "bako", "suzu", "kanban", "koke", "tansu", "kasa"], "drum": ["work_racks", "momiji", "daruma", "taiko", "chochin", "bamboo", "bako", "suzu"], "crucible": ["work_reels", "tsukubai", "taru", "matoi", "taru", "shishi", "bako", "kamado"], "plunge": [], "swarm": ["work_traps", "bamboo", "ofuda", "kitsune", "takegaki", "koke", "furoshiki", "chochin"], "trials": ["work_review", "ishi", "daruma", "ema", "torii", "soribashi", "tea", "toro"], "vault": ["work_safe", "toro", "tansu", "ofuda", "hashira", "matsu", "bako", "shoji"], "theme1": ["vending", "tatami", "bento", "irori", "furoshiki", "zabuton", "tea", "andon"], "theme2": ["work_stacks", "kasa", "geta", "noren", "bako", "furoshiki", "tanuki", "kanban"], "theme3": ["work_review", "work_garden", "daruma", "work_maple", "hanko", "ikebana", "tanuki", "tea"], "theme4": ["kamado", "bamboo", "mochi", "chochin", "bento", "taru", "zabuton", "tatami"], "theme5": ["work_arachnid", "work_perch", "work_split", "work_gate", "suzu", "andon", "ofuda", "kitsune"], "theme6": ["hq_counter", "hq_planter", "hq_split", "hq_lift", "kanban", "toro", "hanko", "kasa"]};
const recipes={"pillar":{"family":"gameplay","kind":"pillar","zone":"crawl","w":1,"d":1,"h":1.6,"round":true},"wall":{"family":"gameplay","kind":"wall","zone":"crawl","w":1,"d":1,"h":1.6,"round":false},"ledge":{"family":"gameplay","kind":"ledge","zone":"crawl","w":1,"d":1,"h":1.6,"round":false},"crate":{"family":"gameplay","kind":"crate","zone":"crawl","w":1,"d":1,"h":1.6,"round":false},"barrel":{"family":"gameplay","kind":"barrel","zone":"crawl","w":1,"d":1,"h":1.6,"round":true},"rock":{"family":"gameplay","kind":"rock","zone":"crawl","w":1,"d":1,"h":1.6,"round":true},"table":{"family":"gameplay","kind":"table","zone":"crawl","w":1,"d":1,"h":1.6,"round":false},"hq_counter":{"family":"set","kind":"hq_counter","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"accent":2580572,"screen":1}},"hq_split":{"family":"set","kind":"hq_split","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"accent":2580572,"screen":1}},"hq_lift":{"family":"set","kind":"hq_lift","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"accent":2580572,"screen":1}},"hq_planter":{"family":"set","kind":"hq_planter","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"accent":4682583,"screen":1}},"irori":{"family":"set","kind":"irori","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"kasa":{"family":"set","kind":"kasa","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"shoji":{"family":"set","kind":"shoji","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"geta":{"family":"set","kind":"geta","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"taru":{"family":"set","kind":"taru","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"sakura":{"family":"set","kind":"sakura","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"bento":{"family":"set","kind":"bento","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"ishi":{"family":"set","kind":"ishi","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"soribashi":{"family":"set","kind":"soribashi","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"koke":{"family":"set","kind":"koke","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"noren":{"family":"set","kind":"noren","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2573675}},"bamboo":{"family":"set","kind":"bamboo","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"tansu":{"family":"set","kind":"tansu","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"bako":{"family":"set","kind":"bako","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"tea":{"family":"set","kind":"tea","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"ofuda":{"family":"set","kind":"ofuda","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"takegaki":{"family":"set","kind":"takegaki","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"ikebana":{"family":"set","kind":"ikebana","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"tatami":{"family":"set","kind":"tatami","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"hanko":{"family":"set","kind":"hanko","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"daruma":{"family":"set","kind":"daruma","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"andon":{"family":"set","kind":"andon","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"kamado":{"family":"set","kind":"kamado","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"matoi":{"family":"set","kind":"matoi","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"taiko":{"family":"set","kind":"taiko","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"suzu":{"family":"set","kind":"suzu","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"chochin":{"family":"set","kind":"chochin","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"hashira":{"family":"set","kind":"hashira","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"matsu":{"family":"set","kind":"matsu","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"tsukubai":{"family":"set","kind":"tsukubai","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"ema":{"family":"set","kind":"ema","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"kitsune":{"family":"set","kind":"kitsune","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"kanban":{"family":"set","kind":"kanban","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"vending":{"family":"set","kind":"vending","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":10695464}},"tanuki":{"family":"set","kind":"tanuki","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"toro":{"family":"set","kind":"toro","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"mochi":{"family":"set","kind":"mochi","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"furoshiki":{"family":"set","kind":"furoshiki","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"torii":{"family":"set","kind":"torii","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"momiji":{"family":"set","kind":"momiji","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"zabuton":{"family":"set","kind":"zabuton","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"shishi":{"family":"set","kind":"shishi","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"fabric":2446949}},"work_bench":{"family":"set","kind":"work_bench","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"span":4.5,"framed":1,"green":0}},"work_radio":{"family":"set","kind":"work_radio","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"span":4.5,"framed":1,"green":0}},"work_reels":{"family":"set","kind":"work_reels","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"span":4.5,"framed":1,"green":0}},"work_traps":{"family":"set","kind":"work_traps","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"span":4.5,"framed":1,"green":0}},"work_racks":{"family":"set","kind":"work_racks","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"span":4.5,"framed":1,"green":0}},"work_review":{"family":"set","kind":"work_review","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"span":4.5,"framed":1,"green":0}},"work_safe":{"family":"set","kind":"work_safe","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"span":4.5,"framed":1,"green":0}},"work_stacks":{"family":"set","kind":"work_stacks","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"span":4.5,"framed":1,"green":0}},"work_garden":{"family":"set","kind":"work_garden","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"span":4.5,"framed":1,"green":0}},"work_split":{"family":"set","kind":"work_split","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"span":4.5,"framed":1,"green":0}},"work_perch":{"family":"set","kind":"work_perch","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"span":4.5,"framed":1,"green":0}},"work_arachnid":{"family":"set","kind":"work_arachnid","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"span":4.5,"framed":1,"green":0}},"work_maple":{"family":"set","kind":"work_maple","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"span":4.5,"framed":1,"green":0}},"work_gate":{"family":"set","kind":"work_gate","zone":"crawl","w":1,"d":1,"h":1.6,"round":false,"params":{"stage":1,"span":4.5,"framed":1,"green":0}}};
const VS=1, VXP={PF:{},VX:{hex:c=>c}};
const specs19={};
function family19(keys,axes){for(const k of keys.split(' '))specs19[k]=axes.split(';').map(x=>x.split('|'))}
family19('crate','Binding|Twin straps|Angle braces|Corner plates;Boards|Three|Four|Six;Closure|Brass latch|Paper seal|Twin toggles');
family19('work_reels','Drums|Single|Twin|Stacked;Hose|Single winding|Double winding|Triple winding;Mount|Floor rack|High rail|Wheeled');
family19('work_arachnid work_split work_perch work_bench hq_counter hq_split','Layout|Wing trays|Return shelves|Twin consoles;Opening|Close|Wide|Extra wide;Equipment|Ledger|Terminal|Both');
family19('work_radio work_racks work_traps work_safe work_stacks work_review','Cabinets|Single|Double|Triple;Tiers|One|Two|Three;Base|Plinth|Feet|Runner rails');
family19('work_maple work_garden hq_planter','Crown|Windswept|Double fan|Upright;Branches|Three|Five|Seven;Container|Stone basin|Cedar box|Raised stand');
family19('work_gate hq_lift','Lintel|Flat beam|Stepped|Swept;Door|Closed|Ajar|Open;Panels|Flush|Split|Slatted');
family19('pillar wall ledge','Base|Flat|Plinth|Stepped;Shaft|Solid|Panelled|Ribbed;Cap|Thin|Overhang|Double');
family19('table','Legs|Four|Trestles|Pedestal;Surface|Solid|Split|Slats;Apron|Low|Medium|Deep');
family19('barrel','Profile|Straight|Bulging|Tapered;Hoops|Two|Three|Four;Lid|Bung|Handle|Banded');
family19('rock','Peak|Left|Flat|Right;Layers|Three|Five|Seven;Width|Slender|Broad|Full');
function tower20(k,A,B,C,o,seed,group,box,plate,wheel){
 const ink=0x182430,slate=0x435461,gray=0x81908a,iv=0xffe7b8,white=0xfff4dc,red=0xb93325,rose=0xe57e75,br=0xda9c42,och=0x9d5432,bark=0x532e27,ced=0xbd743b,tea=0x488164,jade=0x28584b,blue=0x295977,gl=0xffb354,ice=0x83c6bd;
 const S=[-1,1],b=box,p=plate,f=wheel,G=group,s=1+A*.22,u=1+B*.21,t=1+C*.19;
 const inkwood=[0x34424b,bark,0x401f29][o.stage??1],timber=[0x718483,ced,0x872d26][o.stage??1],cloth=o.fabric??blue;
 const row=(n,gap,fn)=>{for(let i=0;i<n;i++)fn((i-(n-1)/2)*gap,i)};
 const post=(x,h,z=0,w=.115,col=inkwood)=>b(x,h/2,z,w,h,w,col);
 const base=(w,h,d,col=inkwood)=>{G('Plinth');b(0,h/2,0,w,h,d,col);b(0,h*.84,0,w+.036,.032,d+.036,br)};
 function stand(w,h,z=0){
  G('Joinery');for(let j of S){post(j*w/2,h,z);b(j*w/2,.064,z,.23,.128,.57,inkwood);b(j*w/2,h-.141,z,.145,.055,.145,br)}
  b(0,h,z,w+.32,.121,.175,timber);b(0,h+.079,z,w+.41,.045,.217,ink)
 }
 function roof(w,h,r,col=ink){
  G('Eaves');for(let i=0;i<r;i++)b(0,h+.077*i,0,w-.108*i,.087,.69-.078*i,i?col:slate);
  for(let j of S)b(j*(w*.5-.078),h+.068,0,.175,.091,.69,col)
 }
 function fire(x,y,z,n){
  G('Charcoal');for(let j=-2;j<=2;j++){b(x+j*.113,y,z,.096,.095,.5,j%2?0x552e22:ink);b(x+j*.113,y+.05,z+.025,.067,.034,.295,0xde4b20,'glow')}
  G('Flames');for(let i=-1;i<=1;i++){
   let N=n*2+2-Math.abs(i);
   for(let j=0;j<N;j++)b(x+i*.15+.023*Math.floor(j/2),y+.088+j*.078,z+i*.064,.176-j*.018,.095,.171-j*.019,j===0?0xffe08d:j===N-1?0xe24a20:0xff8c26,'glow')
  }
 }
 function pot(x,y,z,r,spout,col=ink){
  G('Kettle');for(let i=0;i<5;i++)p(x,y+(.16+.292*i)*r,z,(1.98-Math.abs(i-2)*.229)*r,.321*r,(1.98-Math.abs(i-2)*.229)*r,i===3?slate:col,7);
  p(x,y+1.51*r,z,r*1.61,r*.19,r*1.61,col);b(x,y+1.7*r,z,.38*r,.26*r,.4*r,br);
  for(let j of S){b(x+j*r*.87,y+1.79*r,z,.13*r,1.67*r,.18*r,ink);b(x+j*r*.765,y+2.61*r,z,.37*r,.21*r,.18*r,ink)}
  b(x,y+2.78*r,z,1.34*r,.22*r,.18*r,och);
  if(spout)for(let i=0;i<4;i++)b(x+r*(.96+i*.2),y+r*(.81+i*.21),z,r*.34,r*.41,r*.41,i===3?br:col)
 }
 function lantern(x,y,z,r,h,n,col){
  G('Paper shade');for(let i=0;i<n;i++){let w=2*r*Math.sqrt(1-.66*((2*i+1)/n-1)**2);p(x,y+(i+.5)*h/n,z,w,h/n,w,col,7);p(x,y+i*h/n,z,w+.012,.019,w+.012,i===0?ink:och,7)}
  for(let j of [0,h])b(x,y+j,z,1.25*r,.069,1.25*r,ink)
 }
 function shelf(w,h,d){G('Shelf');b(0,h-.045,0,w,.09,d,timber);for(let j of S)b(j*(w*.5-.114),(h-.09)/2,0,.13,h-.09,d*.82,inkwood)}
 function slip(x,y,z,w,h){b(x,y,z,w,h,.035,iv);b(x,y+h*.19,z+.021,w*.23,h*.46,.022,ink);b(x,y-h*.256,z+.021,w*.45,h*.17,.023,red)}
 switch(k){
 case 'irori':{
  const w=1.65+B*.35;
  base(w,.266,1.57);G('Hearth surround');for(let j of S){
   b(j*(w/2-.159),.313,0,.319,.131,1.61,timber);b(0,.313,j*.648,w-.61,.135,.309,timber);
   b(j*(w/2-.337),.316,0,.044,.102,.998,ink);b(0,.305,j*.484,w-.65,.116,.047,ink)
  }
  G('Ash bed');b(0,.264,0,w-.66,.052,.947,0xaa9980);
  for(let j of S){b(0,.343,j*.273,.93,.111,.108,inkwood);b(j*.337,.39,0,.128,.14,.625,0x381f1b)}
  fire(0,.36,0,A);
  if(C){
   G('Trivet');for(let x of S)for(let z of S)b(.267*x,.586,.204*z,.052,.572,.049,ink);
   for(let z of S)b(0,.847,z*.209,.627,.067,.072,ink);pot(0,.88,0,.335,C===2)
  }break}
 case 'kasa':{
  const r=.43+A*.16,y=1.31;
  base(.85,.104,.81);G('Geta');for(let j of S)b(0,.175,j*.165,.329,.15,.094,och);b(0,.269,0,.416,.099,.654,timber);
  G('Leg');b(0,.642,0,.132,.736,.139,inkwood);b(0,.397,0,.226,.26,.207,iv);
  G('Wagasa');for(let i=0;i<9;i++){let a=i/8,w=2*r*(1-a*.852);p(0,.935+i*.103,0,w,.119,w,i===0?ink:i===2?br:red,11)}
  b(0,1.872,0,.131,.21,.131,ink);let e=.143+B*.046;G('Eye');f(0,y,r*.685,e,.157,iv,0,11);f(0,y,r*.685+.086,e*.6,.069,ink,0,9);b(-.028,y+.061,r*.685+.127,.047,.048,.022,white);
  G('Tongue');for(let i=0;i<3+C;i++)b(.046*i,.981-i*.084,r*.893+.05*i,.138,.112,.127,rose);break}
 case 'shoji':case 'noren':{
  let screen=k==='shoji',w=screen?(1+A)*.937:1.73+C*.31,h=2.27;
  stand(w,h);if(screen){
   row(A+1,.937,x=>{G('Washi');b(x,1.182,0,.938,2.105,.072,iv);b(x,.26+.17*C,.051,.933,.47+.34*C,.082,timber);
    G('Lattice');for(let j of S)b(x+j*.45,1.13,.079,.052,2.22,.06,inkwood);
    row(B+1,.873/(B+2),v=>b(x+v,1.13,.086,.028,2.19,.039,och));
    for(let i=1;i<=B+3;i++)b(x,i*2.18/(B+4),.093,.9,.042,.051,inkwood);b(x+.337,1.13,.124,.066,.227,.046,ink)
   })
  }else{G('Cloth');let n=A+2,L=.79+B*.287,q=(w-.23)/n;row(n,q,(x,i)=>{b(x,2.143-L/2,0,q-.042,L,.077,cloth);b(x,2.23,0,q*.66,.243,.106,cloth);b(x,2.22-L,.044,q-.044,.041,.019,iv);f(x,1.791,.053,.134,.025,iv,.084,9)})}break}
 case 'geta':case 'bento':case 'tansu':case 'furoshiki':{
  let cart=k==='bento',cab=k==='tansu',bag=k==='furoshiki',n=cab?1:bag?A+1:cart?B+1:A+2,m=bag?1:cab||cart?A+2:B+2;
  let gap=cab?1.09+B*.32:bag?.715:.559,w=gap*n+.152,h=cab?.315:cart?.411:.367,bottom=cart?.233:bag?.29+C*.18:.096;
  if(bag)shelf(w,bottom,.81);else if(cart){G('Casters');for(let j of S)for(let z of S)f(j*(w/2-.158),.127,z*.231,.127,.102,ink,.055,9)}else base(w,.111,.665);
  G('Frame');if(!cart&&!bag)b(0,bottom+h*m/2,-.298,w,h*m,.078,inkwood);
  for(let j of S)b(j*(w/2-.039),bottom+h*m/2,0,.085,h*m,.627,inkwood);
  for(let i=0;i<=m;i++){
   let y=bottom+i*h;G('Shelves');b(0,y,0,w+.047,.071,.674,i===m?timber:inkwood);
   if(i===m)break;
   row(n,gap,(x,j)=>{
    if(cab){G('Drawers');b(0,y+.156,0,gap-.018,.24,.613,timber);
     for(let q of S){b(q*w*.42,y+.154,.314,.08,.239,.034,ink);b(q*w*.219,y+.163,.339,.227,.054,.071,br)}
     G('Lock');if(C===0)f(0,y+.16,.324,.106,.046,ink,0,9);else row(C,.16,v=>b(v,y+.157,.336,.123,.174,.062,ink));b(0,y+.167,.371,.037,.069,.028,br)
    }else if(bag){G('Wrapped parcels');b(x,y+.193,0,.59,.315,.528,j%2?red:cloth);for(let q of S)b(x+q*.125,y+.394,0,.19+B*.039,.109+B*.044,.176,iv);b(x,y+.364,0,.105,.214,.554,br)}
    else if(cart){G('Bento');b(x,y+.131,0,.487,.19+C*.046,.524,ink);b(x,y+.243+C*.024,0,.5,.052,.55,red);b(x,y+.168,0,.109,.291+C*.021,.56,iv)}
    else{G('Cubbies');b(x+gap/2,y+h/2,0,.045,h,.625,timber);if((j+i)%3<=C){G('Slippers');for(let q of S){b(x+q*.107,y+.08,.047,.167,.089,.44,iv);b(x+q*.107,y+.157,-.036,.171,.094,.23,(i+j)%2?cloth:och)}}}
   })
  }break}
 case 'taru':case 'mochi':case 'tsukubai':case 'shishi':{
  let water=k==='tsukubai'||k==='shishi',clock=k==='shishi',rice=k==='mochi',r=clock?.59:.396+.095*A,h=water?.45:rice?.534+.091*B:.86;
  G('Vessel');for(let i=0;i<6;i++)p(0,h*(i+.5)/6,0,r*(1.97-.052*Math.abs(3-i)),h/6+.006,clock?.94+C*.204:r*1.91,water?slate:timber,9);
  p(0,h,0,r*2.06,.108,clock?.974+C*.211:r*2.01,water?gray:inkwood,9);
  p(0,h+.061,0,r*1.627,.031,r*1.546,water?ice:rice?white:ink);
  if(water){G('Bamboo');let z=-.464,H=1.07+B*.197,q=clock?.119:.086+C*.035;
   post(-.315,H,z,q,tea);b(-.315,H-.067,z+.243,q,q,.632,jade);b(-.315,H-.106,z+.558,q*.65,.049,.069,ink);
   if(clock){for(let j of S)post(.104,1,j*.146,.074,och);
    for(let i=-3;i<=3;i++)b(.098+i*(.15+A*.037),.982+i*.059,0,.218,.174,.18,i===3?jade:tea);
    b(.098,.991,0,.083,.09,.492,inkwood)
   }else b(-.315,(H+.39)/2,.094,.027,H-.59,.031,ice)
  }else if(rice){G('Mallet');b(0,h+.256,0,.26,.312,.622,ced);b(0,h+.247,0,.806+C*.219,.086,.086,och)}
  else{G('Bindings');for(let j=0;j<B+2;j++)p(0,.137+j*.56/(B+1),0,r*2.084,.072,r*2.069,br,9);
   if(C===1){p(0,.95,0,r*1.84,.068,r*1.84,ced);b(0,1,0,.156,.052,.471,bark)}
   if(C===2){b(0,1,0,r*2.521,.062,.071,ced);p(-r*.74,1.05,0,.24,.163,.24,br)}
  }break}
 case 'matsu':case 'sakura':case 'momiji':case 'koke':case 'ikebana':case 'bamboo':case 'ishi':{
  let flower=k==='ikebana',pine=k==='matsu',moss=k==='koke',stone=k==='ishi',cane=k==='bamboo',w=flower?.62:stone?1.49+.23*C:cane?1.042+.29*C:1.294;
  let H=stone?.123:flower?.26+C*.263:.216+C*.09;
  base(w,H,moss?.84+C*.196:.845,flower?cloth:slate);
  G('Bed');b(0,H,0,w-.099,.062,.744,stone?iv:jade);
  if(stone){G('Raked sand');row(9-B*2,.65/(8-B*2),v=>b(0,H+.04,v,w-.16,.023,.021,0xd8c098))}
  let n=stone?A+1:3+A*(flower||k==='sakura'?1:2);
  if(!stone&&!moss&&!cane&&!flower){G('Trunk');b(0,H+.411,0,.152,.82,.159,inkwood)}
  row(n,(w-.43)/n,(x,j)=>{
   let z=.139*Math.cos(j*4),q=(j*7+seed)%5;
   if(stone||moss){G(stone?'Stones':'Moss');for(let l=0;l<3;l++)p(x,H+(.059+l*.107)*(moss?u:1)+.023*q,z,(stone?.531:.448)-.065*l,.149*(moss?u:1),.445-.061*l,stone?(j%2?slate:gray):l===2?0x89a853:tea,5)}
   else if(cane){G('Bamboo');let h=1.17*u+.139*q;b(x,H+h/2,z,.081,h,.084,tea);for(let l=0;l<4;l++)b(x,H+h*(l+.5)/4,z,.104,.051,.11,jade);
    for(let a of S)b(x+a*.088,H+h-.155+.098*a,z,.212,.051,.136,jade)}
   else if(flower){G('Flowers');let h=(.47+.143*q)*u;b(x,H+h/2,z,.028,h,.031,jade);p(x,H+h,z,.286,.139,.243,j%2?white:red,5);b(x,H+h+.077,z,.084,.062,.085,br)}
   else{let a=j%2?1:-1,v=a*(.617-.384*j/n)+(pine?(B-1)*.258:0),y=H+.399+j*(pine?.847:1.15*u)/n;
    G('Trunk');b(0,(y+H)/2,0,.134,y-H,.139,inkwood);b(v/2,y,z/2,Math.abs(v)+.16,.097,.235,inkwood);
    G('Foliage');for(let i=0;i<3;i++)p(v+i*.036,y+.067+i*.097,z,.858-i*.161,.119,.613-i*.092,pine?[jade,tea,0x73955a][i]:k==='sakura'?[0xb2575c,0xea918e,0xffcac2][i]:[0x8f2925,red,0xe57431][i],7)
   }
  });break}
 case 'soribashi':case 'takegaki':case 'tatami':case 'zabuton':{
  if(k==='soribashi'){
   let n=9+4*A,w=n*.206;G('Arch');for(let i=0;i<n;i++){let a=(i+.5)/n,h=.095+(.17+B*.096)*Math.sin(a*Math.PI);
    b((a-.5)*w,h,0,.211,.14,1.023,timber);for(let j of S)b((a-.5)*w,h+.387,j*.47,.222,.092,.092,red)}
   G('Rails');row(3+C*2,(w-.161)/(2+C*2),x=>{for(let j of S){let h=.095+(.17+B*.096)*Math.cos(x/w*Math.PI);b(x,h+.193,j*.47,.089,.414,.095,red);b(x,h+.456,j*.47,.111,.061,.111,br)}})
  }else if(k==='takegaki'){G('Canes');row(5+2*A,.166,x=>post(x,1.11*t,0,.136,0xb6a256));G('Rails');for(let i=0;i<B+2;i++)b(0,.171+i*(1.11*t-.339)/(B+1),.08,.929+.33*A,.074,.107,inkwood)}
  else if(k==='tatami'){let w=(2+A)*.722;G('Tatami');row(2+A,.722,x=>{b(x,.102*t,0,.715,.204*t,1.404,0xbab378);for(let j of S)b(x+j*.333,.103*t,0,.051,.21*t,1.401,jade)});
   G('Cushions');row(B+1,.452,x=>b(x,.207*t+.058,0,.394,.12,.443,cloth))
  }else{G('Cushions');for(let i=0;i<A+2;i++){let x=(C-1)*.055*i;b(x,(i+.5)*.145*u,0,.851,.14*u,.743,i%2?cloth:och);b(x,(i+.5)*.145*u,0,.864,.019,.756,br)}}
  break}
 case 'bako':case 'tea':case 'hanko':case 'daruma':case 'tanuki':{
  let W=k==='daruma'?(A+1)*.719+.26:1.438,H=k==='tea'?.101*t:k==='bako'?.091:k==='hanko'?.659:.15+.106*C;
  if(k==='hanko')shelf(W,H,.966);else base(W,H,.987);
  if(k==='bako'){
   G('Trays');for(let i=0;i<=A;i++){b(0,.234+i*.249,0,1.34,.243,.911,cloth);b(0,.334+i*.249,0,1.386,.04,.943,br)}
   G('Silk cord');let h=.116+.249*(A+1);b((B-1)*.341,h/2,0,.083,h,.962,red);if(B===1)b(0,h/2,0,1.391,h,.084,red);
   G('Label');b(B===2?-.332:.332,h+.018,.189,.169+.093*C,.028,.341,iv);
  }else if(k==='tea'){pot(-.174,H,.026,.234*u,true,jade);G('Cups');row(A+1,.267,x=>{p(x,H+.094,.341,.201,.174,.2,iv,7);p(x,H+.185,.341,.152,.02,.155,tea,7)})}
  else if(k==='hanko'){G('Forms');for(let i=0;i<3+B*3;i++)b(-.24,H+.016+i*.033,.026,.717,.032,.7,i%3?iv:white);
   G('Ink pad');p(.431,H+.056,.179,.389,.104,.389,ink);p(.431,H+.12,.179,.319,.025,.319,red);
   G('Seals');row(A+1,.306,x=>{b(x,H+.162,-.305,.132*t,.317,.132*t,inkwood);b(x,H+.338,-.305,.174*t,.051,.174*t,br)})}
  else if(k==='tanuki'){
   G('Body');let r=.695+.107*B;for(let i=0;i<6;i++)p(0,H+.091+i*.157,0,r-.052*Math.abs(i-2),.18,r-.052*Math.abs(i-2),och,9);
   f(0,H+.412,r*.375,.288,.147,iv,0,11);G('Head');p(0,H+1.014,0,.84,.561,.716,och,9);
   for(let j of S){f(j*.182,H+1.004,.304,.144,.13,inkwood,0,9);b(j*.172,H+1.034,.384,.065,.092,.05,white);b(j*.33,H+1.269,0,.149,.21,.162,bark)}
   b(0,H+.918,.394,.216,.137,.135,iv);b(0,H+.951,.483,.099,.076,.067,ink);
   G('Straw hat');for(let i=0;i<4;i++)p(0,H+1.328+i*.064,0,1.03*s-i*.216,.077,1.03*s-i*.216,i%2?br:ced,9);b(0,H+1.564,0,.306,.039,.064,ink)
  }else row(A+1,.737,x=>{G('Daruma');for(let i=0;i<6;i++)p(x,H+.074+i*.105,0,.688-.069*Math.abs(i-2),.123,.621-.051*Math.abs(i-2),red,9);
    b(x,H+.398,.267,.455,.284,.093,iv);for(let j of S){b(x+j*.116,H+.52,.326,.158,.046,.029,ink);b(x+j*.112,H+.427,.323,.121,.109,.026,white);if(B===2||j===-1&&B)b(x+j*.112,H+.427,.345,.071,.078,.037,ink)}
    b(x,H+.28,.328,.18,.048,.031,ink);b(x,H+.135,.304,.119,.125,.041,br)
   });break}
 case 'ofuda':case 'ema':case 'suzu':case 'kitsune':case 'chochin':case 'kanban':{
  let seal=k==='ofuda',wish=k==='ema',bell=k==='suzu',lamp=k==='chochin',sign=k==='kanban';
  let n=seal?3+2*A:wish?3+B:sign?1:A+1,gap=seal?.272:wish?.42:bell?.421:lamp?.72:sign?1.12+B*.286:.677,w=n*gap+.17,h=seal?1+B*.216:wish?1.126+.461*A:sign?1.03+A*.404:lamp?1.907:bell?1.41:1.12+C*.224;
  stand(w,h);if(wish)roof(w+.69,h+.171,2+C);
  row(n,gap,(x,j)=>{
   if(lamp){let L=.18+C*.21;G('Cord');b(x,h-L/2,0,.039,L,.039,ink);lantern(x,h-L-.83,0,.316,.83,6+B*2,j%2?iv:red)}
   else if(bell){G('Braid');let L=.327+B*.17;b(x,h-L/2,0,.047,L,.052,red);G('Bell');p(x,h-L-.14,0,.264*t,.295*t,.26*t,br);b(x,h-L-.15,.13*t,.034,.185,.055,ink);b(x,h-L-.376*t,0,.071,.187,.065,red)}
   else if(wish){G('Plaques');for(let i=0;i<=A;i++){let y=h-.284-i*.462;b(x,y+.183,0,.035,.229,.032,red);b(x,y,0,.385,.264,.079,ced);b(x,y+.141,0,.244,.069,.083,br);b(x,y,.053,.117,.087,.029,j%2?iv:red)}}
   else if(seal){G('Talismans');slip(x,h-.257,.112,.201,.674);b(x,h-.536+C*.167,.139,.12,.093,.028,red)}
   else if(sign){G('Directions');for(let i=0;i<=A;i++){let y=h-.26-i*.396,j=C===1?i%2?1:-1:C-1;b(0,y,0,w,.329,.112,cloth);b(0,y,.072,.684,.053,.036,iv);for(let z of S)b(j*.324,y+z*.065,.079,.103,.101,.041,iv);b(j*.41,y,.079,.085,.076,.04,iv)}}
   else{G('Mask');let y=h-.36;for(let i=0;i<5;i++)b(x,y+i*.104,.138,.266+Math.min(i,3)*.103,.126,.219,iv);
    for(let z of S){for(let i=0;i<=B+1;i++)b(x+z*.215,y+.483+i*.071,.131,.174-i*.034,.093,.16,i?iv:red);
    b(x+z*.146,y+.253,.264,.147,.048,.047,ink);b(x+z*.196,y+.332,.264,.094,.058,.047,red)}
    b(x,y+.091,.274,.088,.075,.072,ink);b(x,y+.356,0,.064,.119,.306,br)}
  });break}
 case 'andon':case 'toro':case 'hashira':case 'torii':case 'matoi':{
  if(k==='torii'){let w=1.66+A*.43;G('Pillars');for(let j of S){post(j*w/2,2.041,0,.162*t,red);post(j*w/2,.379,0,.188*t,ink)}
   G('Crossbeams');b(0,1.626,0,w+.654,.12,.14,red);b(0,2,0,w+.812,.163,.236,red);b(0,2.121,0,w+.982,.119,.285,ink);
   for(let j of S)for(let i=0;i<B;i++)b(j*(w*.5+.422+i*.099),2.176+i*.069,0,.177,.119,.285,ink);b(0,1.828,.061,.287,.416,.142,br)
  }else if(k==='hashira'){let h=1.68+C*.481;base(.712,.243,.712,slate);G('Column');post(0,h,0,.353*s,timber);for(let i=0;i<=B;i++)b(0,h+i*.129,0,.636+i*.269,.142,.576+i*.086,inkwood);b(0,h-.163,0,.399*s,.096,.399*s,br)}
  else if(k==='matoi'){base(.58,.125,.58);G('Standard');post(0,1.909*t,0,.098,timber);let y=1.779*t;
   if(A===1)f(0,y+.357,0,.282,.29,iv,.115,15);else for(let i=-3;i<=3;i++)b(0,y+.361+i*.081,0,A===0?.622-Math.abs(i)*.157:i===0?.666:.18,.086,.217,iv);
   G('Tassels');p(0,y,0,.819,.118,.794,red);row(7,.114,(x,j)=>b(x,y-.384*u,.146*Math.cos(j),.084,(.616+.086*(j%2))*u,.081,j%2?iv:ink))}
  else if(k==='toro'){let h=1.019;G('Stone legs');for(let x of A?S:[0])for(let z of A===2?S:[0])post(x*.237,.572,z*.19,.19,gray);
   b(0,.567,0,.841,.133,.79,slate);b(0,.842,0,.539,.427,.526,gl,'glow');for(let j of S)for(let q of S)postCorner(j,q);
   function postCorner(j,q){b(.253*j,.841,.25*q,.096,.447,.095,slate)}
   row(C+1,.126,x=>b(x,.843,.268,.032,.431,.039,slate));G('Cap');for(let i=0;i<B+2;i++)p(0,h+.052+i*.102,0,1.15-i*.215,.123,1.15-i*.215,gray,7);p(0,h+.183+.101*B+.096,0,.254,.215,.251,slate)}
  else{let h=.67+.28*A,w=.693-.098*A,y=.212+.146*C;base(w+.168,.103,w+.16);G('Lattice');for(let j of S)for(let q of S)post(j*w*.5,y+h,q*w*.5,.071,inkwood);
   b(0,y+h*.5,0,w,h,w,0xffda8e,'glow');for(let j=0;j<=B+2;j++){let a=y+j*h/(B+2);b(0,a,0,w+.051,.035,w+.047,inkwood)}
   b(0,y+h,0,w+.175,.091,w+.175,inkwood)}
  break}
 case 'kamado':case 'vending':case 'taiko':{
  if(k==='taiko'){let r=.434*s,h=r+.27+.18*C;G('Stand');for(let j of S){post(j*r*.69,h,0,.098,red);b(j*r*.69,.069,0,.214,.139,1.27,inkwood)}
   G('Barrel');f(0,h,0,r,.749*u,red,0,15);
   for(let j of S){f(0,h,j*.383*u,r*1.053,.129,ink,0,15);f(0,h,j*(.383*u+.069),r*.905,.059,iv,0,15)}
   for(let i=0;i<12;i++)b(r*.803*Math.cos(i*.524),h+r*.803*Math.sin(i*.524),.383*u+.108,.047,.047,.034,br)}
  else if(k==='vending'){let h=1.566+.267*A,w=1.119+B*.18;base(w,.117,.814);G('Cabinet');b(0,h/2,0,w,h,.745,cloth);b(0,h-.115,.384,w-.121,.103,.051,white);
   for(let i=0;i<A+2;i++){let y=h-.349-i*.26;G('Drink rack');b(0,y,.392,w-.123,.253,.065,ink);
    row(B+3,.231,(x,j)=>{b(x,y,.441,.127,.168,.102,[jade,iv,red,br][(j+i)%4]);b(x,y+.089,.441,.101,.032,.093,gray);b(x,y-.114,.457,.083,.021,.074,ice,'glow')})}
   G('Payment');b(w*.26,.624,.409,.237,.122,.093,slate);b(w*.26,.629,.466,.123,.041,.042,br);b(0,.289,.396,.56+.169*C,.223,.063,ink);b(0,.369,.438,.54+.16*C,.049,.047,gray)}
  else{G('Oven');row(A+1,.865,x=>{b(x,.416,0,.871,.832,.92,och);b(x,.339,.452,.682,.472,.142,ink);b(x,.86,0,.886,.095,.964,slate);
   b(x,1.125+B*.136,-.321,.142,.615+B*.27,.162,ink);p(x,.953,.062,.532,.164,.532,ink,7);p(x,1.068,.062,.543,.067,.543,ced);fire(x,.155,.437,C)})}
  break}
 default:throw Error('Unknown tower assembly '+k)
 }
}

const towerSpecs20=[["irori", "Irori hearth", "Break Room", "Fire|Embers|Low flame|Blaze;Frame|Square|Wide|Long;Kettle|Open|Iron pot|Tea kettle"], ["kasa", "Kasa-obake stand", "Lost and Found", "Canopy|Closed|Half open|Open;Eye|Sleepy|Alert|Wide;Tongue|Short|Curled|Long"], ["shoji", "Shōji divider", "Crossroads", "Panels|One|Two|Three;Bars|Sparse|Square|Fine;Base|Low|Half|High"], ["geta", "Getabako shoe lockers", "Crossroads", "Columns|Two|Three|Four;Rows|Two|Three|Four;Shoes|Few|Some|Full"], ["taru", "Cedar water cask", "The Crucible", "Profile|Narrow|Medium|Wide;Hoops|Two|Three|Four;Cover|Open|Lid|Dipper"], ["sakura", "Sakura alcove", "Trial Halls", "Boughs|Three|Four|Five;Crown|Flat|Medium|High;Pot|Tray|Bowl|Footed"], ["bento", "Bento trolley", "Break Room", "Shelves|Two|Three|Four;Meals|One|Two|Three;Boxes|Low|Medium|Deep"], ["ishi", "Raked stone garden", "Trial Halls", "Stones|One|Two|Three;Rake|Fine|Medium|Broad;Tray|Small|Medium|Wide"], ["soribashi", "Arched garden bridge", "Trial Halls", "Span|Short|Medium|Long;Arch|Low|Medium|High;Posts|Three|Five|Seven"], ["koke", "Moss basin", "Mothlight Hollow", "Mounds|Three|Five|Seven;Growth|Low|Medium|High;Basin|Round|Wide|Deep"], ["noren", "Noren doorway", "Break Room", "Drops|Two|Three|Four;Hem|Short|Medium|Long;Opening|Close|Medium|Wide"], ["bamboo", "Bamboo grove", "Trial Halls", "Canes|Three|Five|Seven;Height|Low|Medium|High;Trough|Short|Medium|Long"], ["tansu", "Tansu lockbox", "Trap Vault", "Drawers|Two|Three|Four;Width|Short|Medium|Long;Clamps|Round|Square|Twin"], ["bako", "Lacquer document case", "The Crawl", "Tiers|One|Two|Three;Cord|Left|Cross|Right;Label|Narrow|Square|Wide"], ["tea", "Sencha service", "Break Room", "Cups|One|Two|Three;Pot|Low|Round|Tall;Tray|Thin|Standard|Raised"], ["ofuda", "Ofuda seal stand", "Trap Vault", "Slips|Three|Five|Seven;Rail|Low|Medium|High;Seal|Foot|Center|Top"], ["takegaki", "Bamboo partition", "Trial Halls", "Canes|Five|Seven|Nine;Rails|Two|Three|Four;Height|Low|Medium|High"], ["ikebana", "Ikebana stand", "Executive Lounge", "Stems|Three|Four|Five;Reach|Short|Medium|Tall;Vase|Shallow|Round|Tall"], ["tatami", "Tatami rest platform", "Break Room", "Mats|Two|Three|Four;Cushions|One|Two|Three;Step|Low|Medium|High"], ["hanko", "Hanko approval station", "The Crawl", "Stamps|One|Two|Three;Forms|Thin|Medium|Thick;Seal|Small|Standard|Large"], ["daruma", "Daruma goal shelf", "Executive Lounge", "Figures|One|Two|Three;Eyes|Blank|One|Both;Plinth|Low|Medium|High"], ["andon", "Andon floor lamp", "Crossroads", "Shade|Square|Tall|Slim;Lattice|Sparse|Medium|Fine;Feet|Short|Medium|High"], ["kamado", "Kamado stove", "Break Room", "Cooking pits|One|Two|Three;Chimney|Short|Medium|Tall;Fire|Embers|Low flame|Blaze"], ["matoi", "Matoi brigade standard", "The Crucible", "Finial|Diamond|Disc|Cross;Streamers|Short|Medium|Long;Pole|Low|Medium|High"], ["taiko", "Taiko drum", "Drum Vaults", "Skin|Small|Medium|Large;Body|Shallow|Medium|Deep;Stand|Low|Medium|High"], ["suzu", "Suzu alarm bells", "Barrage Hall", "Bells|One|Two|Three;Cord|Short|Medium|Long;Size|Small|Medium|Large"], ["chochin", "Chōchin lamp rack", "Drum Vaults", "Lamps|One|Two|Three;Ribs|Sparse|Medium|Fine;Hang|High|Medium|Low"], ["hashira", "Joinery column", "The Plunge", "Timber|Slim|Regular|Heavy;Capital|Simple|Double|Triple;Height|Low|Medium|Tall"], ["matsu", "Black pine bonsai", "Executive Lounge", "Boughs|Three|Five|Seven;Sweep|Left|Balanced|Right;Tray|Low|Medium|Tall"], ["tsukubai", "Stone wash basin", "Trial Halls", "Bowl|Small|Medium|Wide;Spout|Low|Medium|High;Bamboo|Thin|Medium|Thick"], ["ema", "Ema wish rack", "Trial Halls", "Rows|One|Two|Three;Plaques|Three|Four|Five;Eaves|Flat|Low|Steep"], ["kitsune", "Kitsune mask display", "Mothlight Hollow", "Masks|One|Two|Three;Ears|Short|Medium|Tall;Stand|Low|Medium|High"], ["kanban", "Kanban directory", "Crossroads", "Signs|One|Two|Three;Board|Compact|Medium|Wide;Pointer|Left|Both|Right"], ["vending", "Tea vending machine", "Break Room", "Rows|Two|Three|Four;Drinks|Three|Four|Five;Output|Narrow|Medium|Wide"], ["tanuki", "Tanuki coin bank", "Executive Lounge", "Hat|Small|Medium|Broad;Belly|Slim|Round|Full;Base|Low|Medium|Tall"], ["toro", "Stone tōrō", "Trial Halls", "Foot|Slim|Split|Four legs;Roof|Flat|Low|Tall;Window|One|Two|Three"], ["mochi", "Mochi mortar", "Break Room", "Bowl|Small|Medium|Wide;Rim|Low|Medium|Tall;Pestle|Short|Medium|Long"], ["furoshiki", "Furoshiki parcel rack", "Lost and Found", "Parcels|One|Two|Three;Knot|Small|Medium|Large;Shelf|Low|Medium|High"], ["torii", "Torii threshold", "Trial Halls", "Span|Narrow|Medium|Wide;Beam|Flat|Raised|Swept;Posts|Slim|Regular|Heavy"], ["momiji", "Maple courtyard tree", "Crossroads", "Boughs|Three|Five|Seven;Height|Low|Medium|Tall;Box|Short|Medium|Tall"], ["zabuton", "Zabuton stack", "Break Room", "Stack|Two|Three|Four;Fold|Flat|Medium|Plush;Offset|Left|Straight|Right"], ["shishi", "Bamboo water clock", "Trial Halls", "Arm|Short|Medium|Long;Drop|Low|Medium|High;Trough|Square|Wide|Deep"]];
for(const [k,,,axes] of towerSpecs20){family19(k,axes); VXP.PF[k]={tower20:true}}
function choices19(p,a){
 const def=specs19[p.kind],salt=seed16(p.family+'/'+p.kind);
 return def.map((_,i)=>a.pin?.[i]??(i===0?((p.seed%3)+roll15(42,salt)(3))%3:roll15(p.seed,salt+127*i)(3)))
}
function assemble19(p,a){
 const k=p.kind,o=p.params||{},[A,B,C]=choices19(p,a),out=[],game=p.family==='gameplay',seed=p.seed,stage=o.stage??1,
 ink=0x172a36,shade=0x253946,brass=0xe5b467,paper=0xf4dfb7,steel=0x78969a,light=0xffce77,
 wood=[0x82999a,0xae6037,0x822f2a][stage],edge=[0xbad2ce,0xe09a52,0xdba757][stage],dark=[0x34515b,0x623429,0x411e2b][stage],
 accent=o.accent??({crawl:0x22716b,bullet:0x315b91,drum:0x796290,swarm:0x417755,crucible:0xc4452f,trials:0xb75926,vault:0x773e39,plunge:0x197e90,final:0x80374b,hub:0x386556}[p.zone]||0x217673),
 red=0xc53f2b,teal=0x337c78,SS=[-1,1],span=o.span||4.5;
 let seq={},part='Body',X=1,Y=1,Z=1,off=0;
 const group=n=>{part=n};
 function box(x,y,z,w,h,d,c,tag='wood'){
   const id=(seq[part]=(seq[part]||0)+1);
   out.push({x:(x*X+off)/VS,y:y*Y/VS-.5,z:z*Z/VS,sx:w*X/VS,sy:h*Y/VS,sz:d*Z/VS,c:VXP.VX.hex(c),ry:0,tag,part,key:'k'+part.replace(/[^a-z0-9]/gi,'')+'_'+id})
 }
 function plate(x,y,z,w,h,d,c,n=7){
   for(let i=0;i<n;i++)box(x,y,z+d*((i+.5)/n-.5),w*Math.sqrt(1-((2*i+1)/n-1)**2),h,d/n,c)
 }
 function wheel(x,y,z,r,d,c,hole=0,n=15){
   for(let i=0;i<n;i++){
    const f=(2*i+1)/n-1,l=r*Math.sqrt(1-f*f),m=Math.sqrt(Math.max(0,hole*hole-r*r*f*f));
    if(m>0)for(let s of SS)box(x+s*(l+m)/2,y+r*f,z,l-m,r*2/n,d,c);
    else box(x,y+r*f,z,2*l,r*2/n,d,c)
   }
 }
 function frame(){
  if(!o.framed)return;
  group('Outer frame');const len=span/X;
  for(let s of SS){
   const x=s*(len/2+.12);
   box(x,1.63,-.69,.24,3.26,.37,dark);box(x,.16,-.69,.338,.32,.48,ink);box(x,.353,-.69,.304,.075,.426,edge);
   box(x-.079*s,1.63,-.491,.034,2.44,.037,wood);
   box(x,2.987,-.69,.329,.108,.474,brass);
   for(let j=0;j<=stage;j++)box(x-s*.068*j,3.079+j*.11,-.69,.36+.179*j,.123,.51+.093*j,wood)
  }
  group('Eaves');
  box(0,3.293,-.69,len+.691,.243,.631,dark);box(0,3.314,-.363,len+.71,.046,.043,edge);
  box(0,3.44,-.69,len+.964,.126,1.06,ink);
  for(let j=0;j<2+stage;j++){
   box(0,3.547+j*.096,-.69-j*.026,len+.89-j*.169,.108,.998-j*.127,j%2?0x304752:shade);
   box(0,3.565+j*.096,-.19-j*.089,len+.89-j*.169,.03,.027,0x51656a)
  }
  if(stage)for(let s of SS)box(s*(len/2+.339),3.613,-.69,.218,.121,1.05,shade)
  if(spiderPanel()){
    group('Screen wall');let w=len-.046;
    box(0,1.914,-.827,w,2.193,.134,0xb87747);
    box(0,1.914,-.747,w-.192,2.017,.056,0xe0bd86);
    for(let j=0;j<=8;j++)box((j/8-.5)*(w-.125),1.914,-.695,.052,2.151,.064,dark);
    for(let j=0;j<=3;j++)box(0,.883+.687*j,-.689,w,.046,.072,dark);
    group('Header');box(0,2.932,-.512,1.69,.422,.135,shade);box(0,2.932,-.433,1.54,.326,.045,teal);
    for(let x of [-.156,0,.156])box(x,2.932,-.397,.082,x===0?.197:.106,.05,paper)
  }
  function spiderPanel(){return k==='work_arachnid'||k==='work_split'||k==='work_perch'}
 }
 function screen(x,y,z,w){
   box(x,y+.12,z,w*.22,.24,.12,ink);box(x,y+.45,z,w,.57,.14,ink);box(x,y+.45,z+.077,w-.1,.45,.025,teal);
   for(let j=0;j<3;j++)box(x-w*.14,y+.54-j*.1,z+.098,w*(.54-j*.09),.039,.02,j?0x85c7ba:paper)
 }
 if(!game&&VXP.PF[k]?.tower20){tower20(k,A,B,C,o,seed,group,box,plate,wheel)
 }else if(k==='crate'){
  X=game?p.w:VS*(k==='crate'?.94:1.15);Y=game?p.h:VS*(k==='crate'?.94:.85);Z=game?p.d:VS*.9;
  let plank=o.c??0xb86e3b,cap=game?accent:dark,n=[3,4,6][B];
  group('Carcass');box(0,.49,0,.86,.86,.86,0x502d20);
  group('Boards');for(let j=0;j<n;j++){
   let x=(j+.5)/n-.5;box(x*.92,.5,0,.92/n-.012,.8,.9,j%2?plank:0xcf894d);
   for(let s of SS)box(.455*s,.5,x*.88,.031,.8,.88/n-.014,plank);
   box(x*.94,.948,0,.94/n-.012,.069,.91,j%2?plank:0xd99452)
  }
  group('Rim');for(let y of [.07,.86]){
    box(0,y,0,1,.14,.985,cap);
    box(0,y+.043,0,1.001,.014,.989,edge);
    for(let s of SS)for(let t of SS)box(s*.497,y,t*.37,.009,.038,.058,brass)
  }
  group('Straps');for(let s of SS){
   let x=s*(A===0?.28:.41);
   box(x,.5,0,.104,1,.995,A===1?dark:shade);
   if(A===1)for(let j=0;j<8;j++)for(let q of SS)box(s*(.32-.045*j),.196+.082*j,q*.46,.085,.119,.06,edge);
   if(A===2)for(let y of [.19,.77])box(s*.416,y,0,.164,.128,.98,shade);
   for(let y of [.12,.87])box(x,y,.498,.042,.042,.004,brass)
  }
  group('Closure');for(let x of C===2?[-.14,.14]:[0]){
   box(x,.76,.475,.189,.245,.044,C===1?paper:ink);
   box(x,.76,.497,.112,.127,.004,C===1?red:brass);box(x,.75,.4995,.036,.058,.001,ink)
  }
 }else if(k==='work_reels'){
  X=span/4.5;const base=[.19,.62,.395][C],ys=A===2?[base+.64,base+1.92]:[base+(A===0?1.07:.87)];
  group('Mount');for(let s of SS){
   box(1.84*s,.1,0,.42,.2,1.19,ink);
   box(1.84*s,1.34,-.29,.19,2.6,.27,shade);
   box(1.84*s,2.62,-.29,.23,.14,.32,brass);
   if(C===2)for(let z of [-.49,.49]){wheel(1.84*s,.2,z,.2,.12,ink,0,7);wheel(1.84*s,.2,z+.071,.074,.03,steel,0,5)}
  }
  box(0,base,-.12,3.85,.18,.81,C===1?steel:red);
  for(let y of ys){
   group('Cross rail');box(0,y,-.26,3.72,.24,.27,shade);
   for(let x of A===1?[-.84,.84]:[0]){
    let r=A===2?.606:A===1?.795:1.042;
    group('Drum');wheel(x,y,.035,r,.36,ink);wheel(x,y,.225,r*.946,.07,red);
    group('Hose');box(x+r*.755,y-r*.39,.322,.098,r*.64,.091,0xea873a);box(x+r*.755,y-r*.73,.322,.142,.177,.136,brass);
    for(let j=0;j<=B;j++){
     let rr=r*(.86-j*.191);wheel(x,y,.274+.006*j,rr,.08,j%2?0xdf6131:0xf29945,rr-r*.132,23)
    }
    group('Hub');wheel(x,y,.334,r*.313,.166,shade,0,11);wheel(x,y,.448,r*.17,.13,brass,0,7);
    group('Crank');box(x+r*.2,y,.523,r*.51,.082,.05,paper);box(x+r*.45,y,.6,.085,.12,.19,ink)
   }
  }
  group('Manifold');
  for(let s of SS){box(1.84*s,2.7,-.48,.14,.095,.626,steel);box(s*1.837,.285,-.29,.263,.094,.327,brass)}
  box(0,2.76,-.317,3.82,.107,.132,red);
  for(let x of A===1?[-.84,.84]:[0]){box(x,(ys.at(-1)+2.76)/2,-.316,.097,Math.max(.08,2.76-ys.at(-1)),.132,red);box(x,2.733,-.317,.187,.183,.184,brass)}
  group('Nozzle');let u=A===1?1.71:1.38;box(u,1.01,.39,.137,1.36,.14,red);box(u,1.6,.39,.21,.27,.21,brass);box(u,1.83,.39,.16,.22,.16,ink);
  box(u,.35,.118,.15,.14,.65,red);box(u,1.24,.05,.13,.13,.68,steel);
  if(A!==1){group('Valve');box(-1.46,1.22,.04,.15,1.94,.16,steel);wheel(-1.46,1.42,.27,.273,.14,red,.167,11);box(-1.46,1.42,.29,.47,.065,.097,brass);box(-1.46,1.42,.15,.1,.1,.3,ink)}
  frame()
 }else if(/^(work_(arachnid|split|perch|bench)|hq_(counter|split))$/.test(k)){
  const spider=k==='work_arachnid',perch=k==='work_perch',open=/split|arachnid/.test(k),gap=(spider?1.97:open?1.5:.82)+B*.37,
  y=spider?.72:perch?1.57:1.08,w=(span-gap)/2,front=o.accent??(spider?teal:wood);
  X=span/4.5;
  const side=(4.5+gap)/4,W=(4.5-gap)/2;
  for(let s of SS){
   let x=s*side,depth=[1.34,1.86,1.17][A];
   group(s<0?'Left bay':'Right bay');
   for(let z of [-1,1]){
    box(x,y/2,z*(depth/2-.14),W*.74,y,.17,dark);
    box(x,.08,z*(depth/2-.14),W*.91,.16,.26,ink)
   }
   box(x,y*.52,0,W*.84,y*.7,depth-.21,front);
   for(let j=0;j<(A===1?3:2);j++){
    box(x,y*(.33+j*.22),depth*.5-.05,W*.73,y*.18,.12,wood);
    box(x,y*(.33+j*.22),depth*.5+.024,.23,.056,.045,brass)
   }
   if(A===2){group('Console stand');box(x,y+.206,-.38,W*.92,.168,.339,shade)}
   group('Worktop');box(x,y,0,W+.092,.156,depth,dark);box(x,y+.095,0,W+.107,.069,depth+.02,edge);
   if(spider||A===0){group('Wing trays');for(let j=0;j<(spider?4:1);j++){
    box(s*(gap/2-.15+j*.048),y+.069,-.42+j*.314,.44-j*.05,.088,.275,shade);
    box(s*(gap/2-.15+j*.048),y+.122,-.42+j*.314,.39-j*.05,.031,.232,teal)
   }}
   if((C===1||C===2&&s===1)&&o.screen!==0){group('Terminals');screen(x,y+(A===2?.285:.13),-.27,W*.83)}
   else{group('Ledgers');for(let j=0;j<3;j++)box(x,y+.17+j*.081,-.12+j*.028,W*.65,.075,.57,j===2?teal:paper)}
  }
  group('Back rail');box(0,y,-.62,gap+.29,.14,.23,wood);
  if(!open){group('Writing surface');box(0,y+.044,0,gap+.12,.16,1.31,wood);if(k==='hq_counter')box(0,y*.5,.53,gap,y,.14,front)}
  if(perch){group('Perch');box(0,1.35,.921,3.3,.143,.22,dark);for(let s of SS)box(s*1.55,.67,.91,.13,1.34,.16,steel)}
  if(spider){group('Task lamp');box(0,1.39,-.6,.109,1.38,.12,dark);box(0,2.02,-.29,.118,.116,.72,brass);box(0,1.94,.03,.48,.175,.35,ink);box(0,1.84,.03,.382,.054,.263,light,'glow')}
  frame()
 }else if(/^work_(safe|traps|radio|stacks|racks|review)$/.test(k)){
  const count=A+1,w=(span-.35)/count,h=k==='work_review'?1.31:2.36;
  group('Base');if(C===0)box(0,.135,0,span-.12,.27,1.11,shade);
  else for(let s of SS)box(s*(span*.5-.43),.136,0,.22,.27,1.04,ink);
  if(C===2)for(let s of SS)box(0,.054,s*.46,span,.108,.17,steel);
  for(let i=0;i<count;i++){
   const x=(i-A*.5)*w,t=h/(B+1);
   group('Housing');box(x,h/2+.26,0,w-.052,h,.915,k==='work_safe'?shade:dark);
   box(x,h+.28,0,w,.11,1.04,edge);
   for(let j=0;j<=B;j++){
    let y=.26+t*(j+.5);
    group('Shelves');box(x,y,.461,w-.16,t-.139,.09,ink);box(x,y-t/2,.49,w-.065,.079,.324,wood);
    if(k==='work_safe'){
     group('Door');box(x,y,.526,w-.28,t-.234,.108,steel);
     group('Dial');wheel(x,y,.623,Math.min(.37,t*.31),.119,shade,0,9);box(x,y,.696,.31,.071,.073,brass);box(x,y,.696,.069,.31,.073,brass)
    }else if(k==='work_radio'){
     group('Monitor');box(x,y,.53,w-.29,t-.23,.066,0x2d6971);
     for(let q=0;q<9;q++)box(x+w*(q-4)*.078,y,.58,w*.04,t*(.06+.34*Math.abs(Math.sin(q*seed*.001+q+j))),.045,0x9bcac5);
     group('Tuner');box(x+w*.29,y-t*.34,.61,.22,.078,.087,light)
    }else if(k==='work_traps'){
     group('Cage');for(let z=-2;z<=2;z++)box(x+w*z*.159,y,.551,.052,t-.084,.062,steel);box(x,y-.06,.63,.19,.28,.116,brass)
    }else if(k==='work_racks'){
     group('Audio bank');for(let s of SS){let r=Math.min(t*.39,w*.206);wheel(x+s*w*.225,y,.56,r,.091,0x526273,0,9);wheel(x+s*w*.225,y,.626,r*.71,.066,ink,0,9);wheel(x+s*w*.225,y,.681,r*.269,.057,steel,0,5)}
    }else{
     group('Records');let n=Math.floor((w-.18)/.23);for(let l=0;l<n;l++){let u=x+(l-(n-1)*.5)*.23;box(u,y-t*.055,.538,.213,t*.705,.283,[red,teal,0x8a5634,wood][(l+j)%4]);box(u,y+.053,.688,.117,t*.237,.032,paper)}
    }
   }
   if(k==='work_review'){group('Dais');box(x,h+.43,0,w*.62,.168,.7,paper);box(x,h+.56,.17,.226,.19,.214,red)}
   if(k==='work_radio'){group('Antenna');box(x-w*.32,2.953,0,.054,.629,.077,steel)}
  }frame()
 }else if(/^(work_(maple|garden)|hq_planter)$/.test(k)){
  const leaf=o.accent??(o.green?0x478256:k==='work_garden'?0x38847b:0xb53b27),n=3+B*2;
  if(k==='work_garden'){group('Moon window');wheel(0,1.71,-.52,1.51,.24,dark,1.31,23);wheel(0,1.71,-.54,1.326,.074,paper,0,23);for(let j=-2;j<=2;j++)box(j*.43,1.71,-.469,.045,2.65-Math.abs(j)*.27,.068,wood)}
  group('Planter');for(let s of SS)box(s*.56,.164,0,.2,.328,.88,dark);box(0,C===2?.521:.334,0,1.54,.51,.968,C===1?wood:shade);let y0=C===2?.81:.61;box(0,y0,0,1.72,.114,1.05,edge);
  group('Trunk');box(0,y0+.572,0,.231,1.154,.233,dark);
  for(let i=0;i<n;i++){
   let s=i%2?1:-1,y=y0+.73+i*1.28/n,u=A===0?-.94+i*.106:s*(A===1?.85:.487)*(1-i*.55/n);
   group('Boughs');box(u*.5,y,0,Math.abs(u)+.148,.115,.147,dark);box(u,y+.134,0,.115,.343,.133,dark);
   group('Leaves');for(let j=0;j<3;j++)plate(u+j*.049,y+.281+j*.135,Math.sin(i)*.146,1.2-j*.22,.165,.93-j*.14,j===2?new THREE.Color(leaf).lerp(new THREE.Color(0xfac471),.28).getHex():leaf,5)
  }frame()
 }else if(k==='hq_lift'||k==='work_gate'){
  group('Surround');box(0,1.38,-.32,2.69,2.76,.22,ink);
  for(let s of SS){
   box(s*1.295,1.39,0,.285,2.78,.653,dark);box(s*1.15,1.39,.19,.066,2.78,.11,brass);
   group('Doors');let w=[1.117,.836,.21][B],x=s*(1.13-w*.5);box(x,1.307,0,w,2.61,.296,steel);
   for(let i=0;i<1+C*2;i++)box(x,.22+(i+.5)*2.19/(1+C*2),.161,w*.79,2.08/(1+C*2),.062,shade);
   group('Jamb');box(s*1.286,1.175,.354,.182,.35,.061,ink);box(s*1.286,1.214,.401,.088,.097,.05,light)
  }
  group('Lintel');for(let i=0;i<=A;i++)box(0,2.731+i*.172,0,3.02+i*.232,.19,.72+i*.096,wood);
  if(A===2)for(let s of SS)box(s*1.651,3.16,0,.31,.214,.95,edge);
  group('Indicator');box(0,2.722,.456,.61,.181,.178,ink);box(0,2.722,.559,.266,.088,.044,light);
  if(k==='work_gate'&&a.night6){
   group('Threshold');box(0,.064,.36,2.83,.128,.42,ink);box(0,.133,.51,2.76,.034,.107,brass);
   group('Lintel rope');
   for(let j=-8;j<=8;j++)box(j*.157,2.343+j*j*.00355,.497,.164,.132,.137,j%2?0xc18842:0xedbe6a);
   for(let i of [-5,0,5]){
    group('Paper wards');
    for(let j=0;j<4;j++)box(i*.157+(j%2)*.075-.038,2.25+i*i*.00355-j*.099,.511+j*.01,.154,.113,.052,paper);
   }
   for(let s of SS){
    const u=1.549*s;group('Lamp arm');box(1.399*s,2.55,.527,.57,.118,.381,red);
    box(u,2.382,.645,.077,.338,.076,ink);
    group('Andon lamps');box(u,1.925,.645,.399,.574,.39,0xf6a13f);
    box(u,1.925,.645,.458,.413,.447,light);
    for(let j of SS){box(u,1.925+j*.32,.645,.388,.091,.381,ink);box(u,1.925+j*.189,.645,.471,.042,.46,red)}
    box(u,1.449,.645,.083,.253,.083,red);box(u,1.352,.645,.15,.122,.145,red)
   }
  }
  frame()
 }else if(['wall','ledge','pillar','table','barrel','rock'].includes(k)){
  X=p.w;Y=p.h;Z=p.d;
  const slab=game?p.round?plate:box:k==='barrel'?plate:box,body=o.c??(k==='barrel'?wood:0x647e84),trim=o.c2??accent;
  if(k==='table'){
   group('Legs');if(A===2){slab(0,.39,0,.34,.78,.34,dark);slab(0,.062,0,.76,.124,.75,ink)}
   else for(let s of SS)for(let t of A?[0]:SS)box(s*.314,.415,t*.304,.13,.83,A?.623:.124,dark);
   group('Apron');for(let s of SS)box(s*.356,.713,0,.116,.132,.851,0x542a21);slab(0,.79-C*.052,0,.82,.133+C*.11,.82,accent);
   group('Top');let n=[1,2,6][B];for(let i=0;i<n;i++){let x=(i+.5)/n-.5;box(x,.929,0,1/n-.006,.142,p.round?Math.sqrt(1-4*x*x):1,wood)}
  }else if(k==='barrel'){
   group('Lashing');for(let s of SS)box(0,.542,s*.446,.141,.319,.035,paper);group('Staves');for(let j=0;j<7;j++){let w=A===1?1-.051*Math.abs(j-3):A===2?1-j*.048:.94;slab(0,(j+.5)/7,0,w,1/7,w,body)}
   group('Hoops');for(let j=0;j<B+2;j++){let t=j/(B+1),w=A===2?1-t*.245:A===1?1-.104*Math.abs(t*2-1):1;slab(0,.096+t*.808,0,w,.081,w,shade)}
   group('Top');box(0,.989,0,[.161,.43,.81][C],.022,[.16,.113,.076][C],C?accent:brass)
  }else if(['rock'].includes(k)){
   group('Moss');slab(0,.946,0,.36,.094,.4,0x5e8054);group('Strata');let n=3+B*2;
   for(let i=0;i<n;i++){let f=i/n,w=(1-f*.48)*(.83+.085*C);slab((A-1)*f*.204,(i+.5)/n,0,w,1/n,w*(i%2?.91:1),i===n-1?o.c2??0x617b56:i%2?body:new THREE.Color(body).multiplyScalar(.74).getHex())}
  }else{
   group('Foot');for(let i=0;i<=A;i++)slab(0,.0475+.095*i,0,1-i*.092,.095,1-i*.092,ink);
   group('Core');let w=k==='pillar'?.64:.909;slab(0,.498,0,w,.833,w,body);
   if(B){group('Ribs');for(let s of SS)for(let i=0;i<=B;i++)box((i/B-.5)*w*.73,.5,s*w*.48,.067,.688,.083,trim)}
   if(k==='wall'){group('Plaster');for(let s of SS){box(0,.526,.461*s,.766,.534,.063,paper);for(let x of SS)box(x*.373,.524,.459*s,.074,.612,.071,dark);box(0,.335,.463*s,.819,.071,.071,wood)}}
   if(k==='pillar'){group('Brackets');for(let s of SS)for(let j=0;j<2;j++)box(s*(.316+j*.044),.782+.076*j,0,.144+j*.05,.071,.469,wood)}
   group('Cap');slab(0,.952,0,C?1:.932,.096,C?1:.932,trim);if(C===2)slab(0,.867,0,.957,.079,.957,edge);
   if(k==='ledge'){group('Rush mat');box(0,.976,0,.914,.05,.916,0xd3bd7a);for(let j of SS)box(j*.417,.978,0,.047,.05,.931,0x23534c)}
  }
 }else throw Error('Unknown prop '+k);
 return out
}

function blocks(kind,seed,over={},pin){
 const p={...recipes[kind],seed:seed>>>0,...over};
 return assemble19(p,{pin}).map(b=>[b.x,b.y+.5,b.z,b.sx,b.sy,b.sz,b.c]);
}
const scales={"grub": 0.0577929, "crawler": 0.0564294, "charger": 0.0495078, "spitter": 0.0821342, "bomber": 0.0550493, "bulwark": 0.0312197, "spiker": 0.0519969, "floater": 0.0658518, "keeper": 0.0528514, "clinger": 0.0471161, "hopper": 0.0584181, "cinder": 0.0650497, "shellback": 0.0530982, "murk": 0.0401674, "skull": 0.0746325, "sw_mite": 0.0330454, "sw_crawler": 0.0258262, "sw_drifter": 0.023133, "sw_brute": 0.0134403, "sw_dart": 0.0197506, "sw_bramble": 0.0631684, "sw_hoarder": 0.0709973, "sw_mother": 0.0940876, "cr_mite": 0.033923, "cr_wader": 0.0335671, "cr_torch": 0.0448457, "cr_ram": 0.0394762, "cr_sparker": 0.0327299, "cr_leaker": 0.1, "cr_smelter": 0.0387377, "tr_shade": 0.0606293, "tr_lobber": 0.0331892, "tr_lancer": 0.0355379, "tr_brute": 0.0236743, "tr_warden": 0.0913777, "bh_grunt": 0.0646731, "bh_spread": 0.0313049, "bh_sniper": 0.0447747, "bh_ringer": 0.0519284, "bh_bat": 0.0266531, "bh_warden": 0.0605113, "bh_core": 0.0159249, "dr_tapper": 0.0231188, "dr_stepper": 0.0468516, "dr_flutter": 0.0281633, "dr_jelly": 0.0295751, "dr_jellyo": 0.0306707, "dr_brute": 0.0425305, "dr_pod": 0.0244375, "dr_guard": 0.0729747, "dr_warden": 0.0764406, "tv_snake": 0.0312318, "tv_bat": 0.0357467, "tv_spider": 0.0489813, "tv_brute": 0.0391072, "tv_wraith": 0.0497321, "tv_float": 0.0770108, "tv_drone": 0.0398341, "tv_slab": 0.0466369, "tv_mummy": 0.0313364, "pl_maw": 0.0288802, "pl_wisp": 0.0446304, "pl_hop": 0.0667636, "pl_cling": 0.0565393, "pl_cinder": 0.0477171, "pl_skull": 0.0770108, "pl_murk": 0.0755556, "pl_lamp": 0.0469478, "fb_link": 0.038631, "fb_chair": 0.0362882};return {...CRT,scales,roles:SPEC,staff:NPCS,scenery,recipes,blocks,axes:specs19};
})();
