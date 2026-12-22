const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 568, height: 320 } });
  await p.setContent(`<style>body{margin:0;background:#333}#hint{position:absolute;left:12px;top:150px;width:min(27vw,230px);text-align:left;font-size:13px;font-weight:800;color:#fff;font-family:Rubik, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;text-shadow:0 2px 0 #000c}</style><div id="hint">Hold ATTACK to shoot the way you face; drag off it to aim. The aim stays while you dodge.</div>`);
  const r = await p.evaluate(() => { const e = document.getElementById('hint'), rg = document.createRange(); rg.selectNodeContents(e); const q = e.getBoundingClientRect(); return { box: [q.left, q.top, q.right, q.bottom], rects: [...rg.getClientRects()].map(x => [x.left, x.top, x.width, x.height]) }; });
  const c = await p.context().newCDPSession(p); await c.send('DOM.enable'); await c.send('CSS.enable'); const d = await c.send('DOM.getDocument'); const n = await c.send('DOM.querySelector', { nodeId: d.root.nodeId, selector: '#hint' });
  console.log(process.env.FC || 'default', JSON.stringify((await c.send('CSS.getPlatformFontsForNode', { nodeId: n.nodeId })).fonts), JSON.stringify(r));
  await b.close();
})();
