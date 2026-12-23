// Capture at a fixed turn angle. Use the real creator, equip path and WebGL output.
const assert = require('node:assert/strict');
require('./l7-kit.cjs')(async p => {
  const ev = p.ev;
  await ev(`
    // The test harness froze the boot frames. Start our queue with no pending portrait.
    PREV.raf=0; render();
    window.clock=0; performance.now=()=>clock;
    const pending=new Map(); let serial=10;
    window.requestAnimationFrame=fn=>{pending.set(++serial,fn);return serial;};
    window.cancelAnimationFrame=id=>pending.delete(id);
    window.draw=t=>{
      clock=t;
      for(const [id,fn] of [...pending]){pending.delete(id);fn(t);}
    };
    window.capture=(id,t)=>{
      draw(t);
      const cv=$(id),gl=cv.getContext('webgl2')||cv.getContext('webgl');
      const buf=new Uint8Array(cv.width*cv.height*4);
      gl.readPixels(0,0,cv.width,cv.height,gl.RGBA,gl.UNSIGNED_BYTE,buf);
      if(!buf.some((v,i)=>i%4===3 && v>0))throw Error('blank '+id);
      if(buf[3]!==0)throw Error('unexpected opaque backdrop '+id);
      return cv.toDataURL();
    };
    $('workBtn').click();
  `);
  const hero = await ev("capture('lookCv',0)");
  assert.notEqual(hero, await ev("capture('lookCv',1100)"),'Character turntable stopped');
  const total = await ev('TOWER.PRESETS.length');
  const ids = process.env.ALL_HEROES ? Array.from({length:total},(_,i)=>i) : [0,3,44,64];
  for (const i of ids) {
    const match = await ev(`(()=>{
      META.look.vc=TOWER.stock8(${i});lookApply(true);
      const live=CUST.b;
      openMaker();
      const a=capture('vc-cv',200),b=capture('vc-cv',1600);
      if(CUST.b!==live)throw Error('preview replaced live player');
      closeMaker(true);
      return a===capture('lookCv',200) && b===capture('lookCv',1600);
    })()`);
    assert.ok(match, 'Creator and saved portrait differ for preset '+i);
  }
  console.log(ids.length+' Tower presets matched at both angles');
  await p.setViewportSize({width:390,height:844});
  await ev("META.look.vc=TOWER.stock8(3);META.look.vc.parts.main='none';lookApply(true);openMaker()");
  const before = await ev("capture('vc-cv',0)");
  const rect=await p.locator('#vc-cv').boundingBox();
  assert.ok(rect.width===rect.height && rect.x>=0 && rect.x+rect.width<=390);
  await p.mouse.move(rect.x+20,rect.y+40);await p.mouse.down();
  await p.mouse.move(rect.x+105,rect.y+40);await p.mouse.up();
  assert.notEqual(before,await ev("capture('vc-cv',0)"),'drag did not rotate');
  for (const clip of ['idle','walk','attack','hurt','death','final']) {
    await ev(`document.querySelector('[data-a="${clip}"]').click();for(let i=1;i<=7;i++)draw(i*50)`);
  }
  assert.equal(before,await ev("capture('vc-cv',0)"),'Final did not restore the equipped pose');
  assert.equal(before,await ev("closeMaker(true);capture('lookCv',0)"));
  assert.equal(await ev("META.look.vc.parts.main==='none' && CUST.b.s.parts.main==='sword'"),true);
  await ev("__T.practice('crawl',0);g.countT=0;render();pauseGame()");
  assert.notEqual(await ev("capture('pauseCv',100)"), await ev("capture('pauseCv',1100)"));
  await ev("resumeGame();draw(1200)");
  assert.equal(await ev("PAUSEV.raf"),0);
  await ev("renderView();document.querySelector('#viewList button').click();openMaker()");
  const original=await ev("capture('vc-cv',200)");
  assert.equal(original,await ev("closeMaker(true);capture('lookCv',200)"));
  console.log('PASS mobile, drag, clips, fallback sword, save, Pause and Original');
},{viewport:{width:1350,height:900}});
