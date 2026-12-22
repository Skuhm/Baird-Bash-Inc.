process.env.FLAT_RANGES = "1";
const { lab, sleep } = require("/home/user/baird-bash-inc./tests/rt/lab.cjs");
const { AUDIT } = require("/home/user/baird-bash-inc./tests/rt/sign-audit.cjs");
(async () => {
  const L = await lab({ out: "/home/user/scratch/flatprobe/out" });
  const P = await L.client("probe", { viewport: { width: 568, height: 320 }, touch: true });
  const c = async (t) => console.log(t, await P.evaluate(() => [window.__flatRanges, typeof window.__flatRanges, Range.prototype.getClientRects.toString().slice(0, 60)]));
  await c("after client");
  await sleep(1500); await c("after 1.5 s");
  await P.evaluate((a) => window.__T.ev("JSON.stringify(" + a + ")"), AUDIT); await c("after audit");
  console.log("direct", await P.evaluate(() => { const r = document.createRange(); const el = [...document.querySelectorAll("button, h1, div")].find(e => e.offsetWidth > 0 && /\S/.test(e.textContent)); r.selectNodeContents(el); const a = [...r.getClientRects()].map(q => [q.width, q.height]); return [el.tagName, el.id, a.slice(0, 3), window.__flatRanges]; }));
  console.log("game sees", await P.evaluate(() => window.__T.ev("(() => { const r = document.createRange(); r.selectNodeContents(document.body); return [r.getClientRects().length, window.__flatRanges, Range.prototype.getClientRects === r.getClientRects]; })()")));
  await L.finish("probe"); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
