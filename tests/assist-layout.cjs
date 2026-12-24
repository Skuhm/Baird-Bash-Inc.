// A14. Playwright Chromium. Use a disposable profile and serve the repo files from memory.
// Run with node tests/assist-layout.cjs. Set CHROMIUM_PATH for a local Chromium binary.
"use strict";
const { chromium } = require("playwright");
const path = require("node:path");
const assert = require("node:assert/strict");
const file = path.resolve(process.env.BUILD || path.join(__dirname, "..", "index.html"));
async function open(browser, options) {
  const page = await browser.newPage({...options, serviceWorkers:"block"});
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.route("**/*", route => {
    const { origin, pathname } = new URL(route.request().url());
    if (origin !== "https://bbi.test" || !["/index.html","/tower.js","/lib/three.min.js"].includes(pathname)) return route.abort();
    return route.fulfill({path:pathname === "/index.html" ? file : path.join(path.dirname(file),pathname)});
  });
  await page.addInitScript(() => localStorage.setItem("bbi_music","0"));
  await page.goto("https://bbi.test/index.html");
  await page.waitForFunction(() => window.__T);
  return {page,errors};
}
async function help(browser) {
  const {page,errors} = await open(browser,{viewport:{width:880,height:600}});
  await page.locator("#howGuide summary").click();
  const prompt = () => page.locator("#howGuide .how li").nth(3).innerText();
  assert.match(await prompt(),/Space/);
  await page.locator("#setBtn").click();
  await page.locator("#kbList .kbrow").filter({hasText:"Jump (hop)"}).locator("button").first().click();
  await page.keyboard.press("KeyQ");
  await page.locator("#setBack").click();
  assert.match(await prompt(),/Jump Q\./);
  await page.reload();
  await page.waitForFunction(() => window.__T);
  await page.locator("#howGuide summary").click();
  assert.match(await prompt(),/Jump Q\./);
  assert.doesNotMatch(await prompt(),/Space/);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log("PASS remapped Jump appears immediately and after reload");
}
async function cards(browser) {
  const {page:p,errors} = await open(browser,{hasTouch:true,isMobile:true,viewport:{width:320,height:568}});
  const ev = source => p.evaluate(s => window.__T.ev(s),source);
await ev("ACC.text=3;accSave();axPreset('full');axSet('inp',1); startGame(1);for(let i=0;i<12;i++)__T.step();g.ui=null;showPick('insp',['hotblood','kindle','surge'].map(id=>INSPS.find(a=>a.id===id)));1");
for(const [width,height] of [[320,568],[568,320],[375,667],[844,390],[390,844]]){
 await p.setViewportSize({width,height});
 await ev("axMenu(performance.now());1");
 const r=await p.evaluate(()=>{
   const e=id=>document.getElementById(id), card=document.querySelector('#cards .card'), family=card.querySelector('.fam');
   const rect=o=>{let r=o.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom].map(Math.round)};
   const pick=e('pick'),pad=e('axPad'), a=rect(pick),b=rect(pad),body=family.innerText;
   const lines=[], range=document.createRange(),walk=document.createTreeWalker(family,NodeFilter.SHOW_TEXT);
   while(walk.nextNode()){range.selectNodeContents(walk.currentNode);for(let z of range.getClientRects()) if(z.width>2)lines.push([z.left,z.right,(z.top+z.bottom)/2]);}
   let ok=0;const top=pick.scrollTop;
   for(const [left,right,y] of lines){
     pick.scrollTop=top+y-a[1]-(a[3]-a[1])/2;
     let mid=y-(pick.scrollTop-top);
     if([left+1,(left+right)/2,right-1].every(x=>family.contains(document.elementFromPoint(x,mid))))ok++;
   }
   pick.scrollTop=top;
   return {title:card.innerText.split('\n').slice(0,2),burn:/burn/i.test(body)&&/stack/i.test(body),a,b,ok,lines:lines.length,space:a[3]<=b[1]||a[2]<=b[0]};
 });
 await ev("axPress(document.querySelector('#cards .card'));1");
 const hit=await p.evaluate(()=>['axYes','axNo'].map(id=>{const e=document.getElementById(id);e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}));
 await ev("$('axNo').click();1");
 console.log('SCREEN',width,height,JSON.stringify(r),hit);
 assert.ok(r.space && r.burn && r.lines && r.lines===r.ok && hit.every(Boolean));
}
  assert.deepEqual(errors,[]);
  await p.close();
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined,args:["--enable-unsafe-swiftshader","--mute-audio"]});
  try { await cards(browser); await help(browser); }
  finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
