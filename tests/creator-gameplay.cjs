// Run with node tests/creator-gameplay.cjs in the same Chromium setup as l7-ui.
// The equipped hero in a live practice room is the reference for the creator.
const assert = require('node:assert/strict');
require('./l7-kit.cjs')(async page => {
  const ev = page.ev;
  await ev(`
    window.clock=10000; performance.now=()=>clock;
    window.queue=new Map(); window.nextID=0;
    window.requestAnimationFrame=f=>{queue.set(++window.nextID,f);return window.nextID};
    window.cancelAnimationFrame=id=>queue.delete(id);
    window.tickMaker=()=>{
      clock+=50;
      for(const [id,f] of [...queue]){queue.delete(id);f(clock)}
    };
    window.act=name=>document.querySelector('#vc-anims [data-a="'+name+'"]').click();
    window.readPixels=(canvas,x,y,w,h)=>{
      const gl=canvas.getContext('webgl2')||canvas.getContext('webgl');
      const a=new Uint8Array(4*w*h);
      gl.readPixels(x,y,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);
      if(gl.getError())throw Error('Unable to read preview frame');
      return new Uint32Array(a.buffer);
    };
    window.compareHero=()=>{
      tickMaker();render();
      const card=$('vc-card'),cv=$('vc-cv'),w=cv.width,h=cv.height;
      const pt=$('vc-views').offsetTop+$('vc-views').offsetHeight+5;
      const pb=card.clientHeight-Math.min($('vc-hint').offsetTop,$('vc-anims').offsetTop)+4;
      const worldHeight=CUST.b.h*CUST.b.root.scale.y;
      const offset=Math.round(worldHeight*PIX.ppu*Math.cos(ISO.pitch)/2+(pt-pb)*h/(2*card.clientHeight));
      const x=(PIX.bw-w)/2,y=(PIX.bh-h)/2+offset;
      if(!Number.isInteger(x+y)||x<0||y<0||y+h>PIX.bh)throw Error('Bad crop');
      const a=readPixels(renderer.domElement,x,y,w,h),b=readPixels(cv,0,0,w,h);
      if(new Set(a).size<25||!hero.body.visible)throw Error('Empty reference');
      let n=0;
      for(let i=0;i<a.length;i++)if(a[i]!==b[i])n++;
      return n;
    };
    reseed(52); RP.s=g.rs=52; __T.practice('crawl',0);
    g.countT=0; clearList(g.enemies); clearList(g.props);
    g.p.x=g.p.z=g.p.iframe=g.shake=0;g.camInit=false;
  `);
  // Regular guard, empty-handed custom hero, and a body without hand joints.
  for (const id of [0,3,35]) {
    await ev(`
      META.look.vc=TOWER.stock8(${id});
      if(${id}===3)META.look.vc.parts.main='none';
      LOOK.vcRev++;lookApply(true); CUST.wt=0;
      g.p.face=ISO.yaw-.45;g.p.vx=g.p.vz=g.p.swingT=0;g.p.swV=-5;g.arc=null;g.t=2;
      render();openMaker();
    `);
    assert.equal(await ev("$('hmMsg').textContent"),'');
    assert.equal(await ev("$('vc-game').getAttribute('aria-pressed')"),'true');
    assert.equal(await ev("compareHero()"),0,'Idle '+id);
    assert.equal(await ev("act('walk');g.p.vx=TUNE.pSpeed;g.t=.05;compareHero()"),0,'Walk '+id);
    assert.equal(await ev(`
      act('attack');g.p.vx=0;
      startSwing({aim:true,ax:Math.sin(g.p.face),az:Math.cos(g.p.face)});
      g.p.swingT-=.05;g.arc={face:g.p.face,reach:TUNE.reach,t:.13-(.05-TUNE.hitAt)};
      compareHero()
    `),0,'Attack '+id);
    const saved=await ev('JSON.stringify(META.look.vc)');
    await ev(`
      $('vc-studio').click();tickMaker();$('vc-game').click();tickMaker();
      $('vc-size').click();tickMaker();$('vc-next').click();tickMaker();
    `);
    assert.equal(await ev('JSON.stringify(META.look.vc)'),saved,'Editing must leave saved design intact');
    assert.equal(await ev("compareHero()>0"),true,'Changing presets must leave the live hero intact');
    await ev('CRT.close();tickMaker()');
    console.log('Matched idle, walk and attack for preset',id);
  }
  await ev("openMaker();tickMaker();$('vc-next').click();tickMaker()");
  const chosen=await ev('JSON.stringify(CRT.cur())');
  await ev('closeMaker(true);tickMaker();openMaker();tickMaker()');
  assert.equal(await ev('JSON.stringify(META.look.vc)'),chosen);
  assert.equal(await ev('JSON.stringify(CRT.cur())'),chosen);
  console.log('Passed switching, isolation and save/reopen checks');
},{viewport:{width:1350,height:900}});
