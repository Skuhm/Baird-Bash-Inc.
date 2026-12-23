const assert=require('node:assert/strict');
require('./l7-kit.cjs')(async p=>{
 const ev=p.ev;
 await ev("$('setBtn').click()");
 const rect=await ev("[...document.querySelectorAll('#viewList button')].slice(0,2).map(b=>{const r=b.getBoundingClientRect();return [r.x,r.right,r.y,b.textContent]})");
 assert.ok(rect.every(([l,r,y])=>l>=0&&r>l&&r<=390&&y<844));
 console.log(rect);
 await ev("$('setBack').click();$('practiceBtn').click();$('plan-path').value='2';document.querySelector('#practiceList .pb button').click();render()");
 assert.equal(await ev("!!g.walkIn"),true);
 await ev("pauseGame();$('setBtn2').click();document.querySelector('#viewList button').click();$('setBack').click();$('resumeBtn').click();render()");
 assert.equal(await ev("!!g.walkIn && g.mode==='play' && !towerOn()"),true);
 console.log('Practice and pause switching');
 await ev("renderView();document.querySelectorAll('#viewList button')[1].click();__T.practice('final',3);g.countT=0;for(let i=0;i<126;i++)__T.step();render()");
 assert.equal(await ev("g.area"),'final');
 for(const stage of ['cross','merchant','break','lostfound','rnd','lounge','mystery']){
  console.log(stage,await ev(`__T.start();g.stage='${stage}';enterHub(true);g.ui=null;showScreen(null);render();towerStage.sig`));
 }
 await ev(`__T.practice('crawl',0);g.countT=0;clearList(g.enemies);g.p.x=g.p.z=0;
 for(let i=0;i<5;i++){META.look.head=i;lookApply(true);render();if(i&&!LOOK.heads[i].visible)throw Error('missing accessory')}
 const foe=spawnEnemy('grub',0,1,0);render();kill(foe);if(!towerStage.ghosts.length)throw Error('missing death');
 towerFX(performance.now()/1000+1);if(towerStage.ghosts.length)throw Error('leaked death');`);
 console.log('PASS');
},{viewport:{width:390,height:844}});
