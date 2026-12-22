const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 568, height: 320 } });
  const font = fs.readFileSync('/home/user/deps/node_modules/@fontsource/roboto/files/roboto-latin-700-normal.woff2').toString('base64');
  await p.setContent(`<style>@font-face{font-family:Rubik;font-weight:800;src:url(data:font/woff2;base64,${font}) format('woff2');ascent-override:0%;descent-override:0%;line-gap-override:${process.env.LG||'115'}%}
  body{margin:0;background:#333}#hint{position:absolute;left:12px;top:150px;width:min(27vw,230px);text-align:left;font-size:13px;font-weight:800;color:#fff;font-family:Rubik, system-ui, sans-serif;text-shadow:0 2px 0 #000c}</style><div id="hint">Hold ATTACK to shoot the way you face; drag off it to aim. The aim stays while you dodge.</div>`);
  await p.evaluate(() => document.fonts.ready);
  const r = await p.evaluate(() => { const e = document.getElementById('hint'), rg = document.createRange(); rg.selectNodeContents(e); const q = e.getBoundingClientRect(); return { box: [q.left, q.top, q.right, q.bottom], rects: [...rg.getClientRects()].map(x => [x.left, x.top, x.width, x.height]), rb: rg.getBoundingClientRect().toJSON() }; });
  console.log(JSON.stringify(r));
  await p.screenshot({ path: 'flat.png', clip: { x: 0, y: 130, width: 200, height: 100 } });
  await b.close();
})();
