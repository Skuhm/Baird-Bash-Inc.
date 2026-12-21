// does the lab's WebRTC lag shim keep a reliable channel in order? LAB=<lab.cjs> node shim-order.cjs
const { chromium } = require("playwright");
const { NETSHIM } = require(process.env.LAB);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ["--no-sandbox", "--disable-features=WebRtcHideLocalIpsWithMdns"] });
  const p = await (await b.newContext()).newPage();
  await p.addInitScript(NETSHIM);
  await p.goto("data:text/html,<p>x</p>");
  const r = await p.evaluate(async ([LAG, JIT]) => {
    const a = new RTCPeerConnection(), c = new RTCPeerConnection();
    a.onicecandidate = (e) => e.candidate && c.addIceCandidate(e.candidate); c.onicecandidate = (e) => e.candidate && a.addIceCandidate(e.candidate);
    const ch = a.createDataChannel("rel"); let got = []; const open = new Promise((r) => (ch.onopen = r));
    c.ondatachannel = (e) => { e.channel.onmessage = (m) => got.push(+m.data); };
    await a.setLocalDescription(await a.createOffer()); await c.setRemoteDescription(a.localDescription); await c.setLocalDescription(await c.createAnswer()); await a.setRemoteDescription(c.localDescription);
    await Promise.race([open, new Promise((r) => setTimeout(r, 8000))]);
    if (ch.readyState !== "open") return { open: false };
    Object.assign(window.__net, { lag: LAG, jit: JIT });
    let i = 0; await new Promise((res) => { const iv = setInterval(() => { for (let k = 0; k < 3; k++) ch.send(String(i++)); if (i >= 1500) { clearInterval(iv); res(); } }, 2); });
    await new Promise((r) => setTimeout(r, 1500));
    let inv = 0; for (let k = 1; k < got.length; k++) if (got[k] < got[k - 1]) inv++;
    return { open: true, sent: i, got: got.length, outOfOrder: inv, lag: LAG, jit: JIT };
  }, [+(process.env.LAG || 80), +(process.env.JIT || 60)]);
  console.log(process.env.LAB, JSON.stringify(r));
  await b.close();
})();
