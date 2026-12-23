// Exercise the real creator, save flow, and both WebGL portraits without advancing combat.
const assert = require('node:assert/strict');
require('./l7-kit.cjs')(async p => {
  const ev = p.ev;
  await ev(`
    window.framesToDraw = new Map(); window.serial = 10;
    window.requestAnimationFrame = fn => { framesToDraw.set(++window.serial, fn); return window.serial; };
    window.cancelAnimationFrame = n => framesToDraw.delete(n);
    window.drawCards = t => {
      for (const [id, fn] of [...framesToDraw]) { framesToDraw.delete(id); fn(t); }
    };
    window.inspectCard = (v, t) => {
      drawCards(t);
      const gl = v.px.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
      const bytes = new Uint8Array(4*w*h);
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
      let edge = 0, shade = 0, clipped = 0, hash = 0;
      const step = v.px.size.scale;
      for (let y=0;y<h;y+=step) for(let x=0;x<w;x+=step) {
        const i = (y*w+x)*4, c = bytes[i]*65536 + bytes[i+1]*256 + bytes[i+2];
        if (c === 0x2a2d36) {
          edge++;
          if (x===0 || y===0 || x+step>=w || y+step>=h) clipped++;
        }
        if ([0xe1e1e3,0xd8d8db,0xcfcfd3].includes(c)) shade++;
        hash = (Math.imul(hash,31) + c)|0;
      }
      return {edge, shade, clipped, hash, w, h};
    };
    META.look.vc = TOWER.stock8(3); META.look.vc.parts.main = 'none';
    lookApply(true); openMaker(); drawCards(performance.now());
  `);
  const yaw = await ev("CRT.cardView.yaw");
  const r = await p.locator('#vc-cv').boundingBox();
  await p.mouse.move(r.x+45,r.y+115); await p.mouse.down();
  await p.mouse.move(r.x+135,r.y+115); await p.mouse.up();
  const selected = await ev('CRT.cardView.yaw');
  assert.notEqual(yaw, selected);
  const first = await ev('closeMaker(true); inspectCard(PREV,1000)');
  function check(s) {
    assert.ok(s.edge>40 && s.shade>0 && !s.clipped && s.w===s.h, JSON.stringify(s));
  }
  check(first);
  assert.equal(await ev('PREV.model.root.rotation.y'), selected);
  assert.equal(await ev('JSON.stringify(PREV.model.b.s)===JSON.stringify(CRT.cur())'),true);
  assert.equal(await ev("!PREV.model.root.getObjectByName('handRP') && CUST.b.s.parts.main==='sword'"),true);
  assert.equal(await ev('PREV.model.b !== CUST.b && !CUST.b.shadow.visible && PREV.model.b.shadow.visible'), true);
  assert.notEqual(first.hash, await ev('inspectCard(PREV,1550).hash'));
  await p.setViewportSize({width:390,height:844});
  await p.waitForFunction(()=>__T.ev('PREV.dirty'),null,{polling:50,timeout:3000});
  const phone = await ev('inspectCard(PREV,1800)');
  check(phone); assert.ok(phone.w<first.w);
  const pause = await ev("__T.practice('crawl',0); g.countT=0; render(); pauseGame(); inspectCard(PAUSEV,2200)");
  check(pause);
  assert.equal(await ev("!PREV.model && !PAUSEV.model.root.getObjectByName('handRP') && PAUSEV.model.root.rotation.y === portraitView.yaw"), true);
  await ev('resumeGame();drawCards(2300)');
  assert.equal(await ev('!PAUSEV.model && !PAUSEV.raf'),true);
  console.log('Empty hands, camera, outline, shadow, idle, resize and pause passed', first, phone, pause);
  await ev("showScreen('workshop');META.look.vc=TOWER.stock8(0); lookApply(true); renderLook();drawCards(2400)");
  assert.equal(await ev("!!PREV.model.root.getObjectByName('handRP') && !!PREV.model.root.getObjectByName('handLP')"), true);
  await ev("delete META.look.vc;setLook('head',2);drawCards(2500)");
  assert.equal(await ev('PREV.model.root.children.length===2 && LOOK.heads[2].visible'),true);
  await ev("renderView();document.querySelector('#viewList button').click();renderLook();drawCards(2600)");
  assert.equal(await ev('!towerOn() && !!PREV.model && !PREV.model.b'),true);
  await ev("openMaker();closeMaker(true);drawCards(2700)");
  assert.equal(await ev('PREV.model.art===CRT && PREV.model.b!==CUST.b'),true);
  console.log('PASS including equipped items, hats, Original robot and Original creator');
}, {viewport:{width:1350,height:900}});
