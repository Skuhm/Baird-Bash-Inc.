const {chromium}=require('playwright'),path=require('path');
module.exports=async function(cb,opt={}){
 const errors=[];const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage','--autoplay-policy=user-gesture-required']});
 try{
 const open=async(style,port=8787)=>{
 const page=await browser.newPage({viewport:opt.viewport||{width:960,height:600}});
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(['warning','error'].includes(m.type())&&!/flatShading|net::ERR|WebGL.*stall/.test(m.text()))console.error(m.text().slice(0,500))});
 await page.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1')?r.fulfill({path:path.resolve(__dirname,'..',new URL(r.request().url()).pathname.slice(1)||'index.html')}):r.abort());
 await page.addInitScript(({style,manual})=>{localStorage.bbi_music='0';if(style!=null)localStorage.bbi_view=JSON.stringify({style});if(manual)window.__raf=requestAnimationFrame.bind(window);if(manual)window.requestAnimationFrame=()=>1},{style,manual:!opt.live});
 await page.goto('http://127.0.0.1:'+port+'/');
 await page.waitForFunction(()=>window.__T,{}, {polling:100,timeout:9000});
 page.ev=code=>page.evaluate(c=>__T.ev(c),code);
 return page};
 await cb(await open(opt.style),open);if(errors.length) throw Error(errors.join('\n'))
 }finally{await browser.close()}
}
