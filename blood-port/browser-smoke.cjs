const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true,args:['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
 try {
  const page=await browser.newPage({viewport:{width:1100,height:750}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.abort());
  await page.goto(process.argv[2],{waitUntil:'domcontentloaded'});
  const easy=page.getByText('Level 1 · Easy',{exact:true});await easy.waitFor({state:'visible',timeout:15000});
  await easy.click();
  await page.waitForTimeout(1500);
  const text=(await page.locator('body').innerText()).slice(0,4000);
  console.log(text);
  const stats=await page.evaluate(()=>globalThis.__BBI_BLOOD);
  console.log(JSON.stringify({stats,errors}));
  await page.screenshot({path:process.argv[3]||'browser.png',timeout:20000});
  assert(stats.active);
  assert(stats.calls.bracket>0 && stats.calls.fight>0 && stats.calls.rng>0);
  assert(text.includes('THE RUN STARTS') && text.includes('Pick your inspiration'));
  assert.equal(errors.length,0);
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
