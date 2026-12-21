// Testing 1 Round 5: the browser lab's network shim (tests/rt/lab.cjs NETSHIM) keeps a reliable WebRTC channel in send order under lab lag.
// One Chromium page with two real RTCPeerConnections joined on this computer; the shim delays every message the lab's way; 1500
// messages are sent in bursts of three every 2 ms on a reliable channel and on the fast lane (unordered, no resends), under the
// Duel test's lag (60 ms +-20) and heavy jitter (80 ms +-60). A reliable channel must hand over every message, in send order; the
// fast lane may reorder (as a real one may) and is reported. Before Round 5 the shim gave each message its own timer, and a reliable
// channel arrived out of order (262 of 1500 at 60 +-20, 324 at 80 +-60, on 85da3a9's lab.cjs).
// Run: NODE_PATH=... CHROMIUM_PATH=... [LAB=<another lab.cjs>] node tests/rt/net-shim.cjs
"use strict";
const path = require("path");
const { chromium } = require("playwright");
const { NETSHIM } = require(process.env.LAB ? path.resolve(process.env.LAB) : "./lab.cjs");
const checks = [];
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "ok   " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info).slice(0, 600))); };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || process.env.CHROME_PATH, args: ["--no-sandbox", "--disable-features=WebRtcHideLocalIpsWithMdns", "--disable-background-timer-throttling"] });
  try {
    for (const [lag, jit] of [[60, 20], [80, 60]]) for (const fast of [false, true]) {
      const p = await (await b.newContext()).newPage();
      await p.addInitScript(NETSHIM);
      await p.goto("data:text/html,<p>net shim</p>");
      const r = await p.evaluate(async ([LAG, JIT, FAST]) => {
        const a = new RTCPeerConnection(), c = new RTCPeerConnection();
        a.onicecandidate = (e) => e.candidate && c.addIceCandidate(e.candidate); c.onicecandidate = (e) => e.candidate && a.addIceCandidate(e.candidate);
        const ch = a.createDataChannel("probe", FAST ? { ordered: false, maxRetransmits: 0 } : {}), got = [], open = new Promise((r) => (ch.onopen = r));
        c.ondatachannel = (e) => { e.channel.onmessage = (m) => got.push(+m.data); };
        await a.setLocalDescription(await a.createOffer()); await c.setRemoteDescription(a.localDescription); await c.setLocalDescription(await c.createAnswer()); await a.setRemoteDescription(c.localDescription);
        await Promise.race([open, new Promise((r) => setTimeout(r, 8000))]);
        if (ch.readyState !== "open") return { open: false };
        Object.assign(window.__net, { lag: LAG, jit: JIT });
        let i = 0; await new Promise((res) => { const iv = setInterval(() => { for (let k = 0; k < 3; k++) ch.send(String(i++)); if (i >= 1500) { clearInterval(iv); res(); } }, 2); });
        await new Promise((r) => setTimeout(r, 1500));
        let inv = 0; for (let k = 1; k < got.length; k++) if (got[k] < got[k - 1]) inv++;
        return { open: true, sent: i, got: got.length, outOfOrder: inv, delayed: window.__net.delayed };
      }, [lag, jit, fast]);
      if (fast) console.log("note fast lane at " + lag + " +-" + jit + " ms: " + JSON.stringify(r) + " (an unordered channel may reorder)");
      else check("reliable channel at " + lag + " +-" + jit + " ms lab lag: " + r.got + " of " + r.sent + " delivered, " + r.outOfOrder + " out of send order", r.open && r.got === r.sent && r.outOfOrder === 0 && r.delayed === r.sent, r);
      await p.context().close();
    }
  } catch (e) { check("could not finish: " + String(e && e.stack || e).slice(0, 300), false, null); }
  await b.close();
  const bad = checks.filter((x) => !x).length;
  console.log("done: " + (checks.length - bad) + " passed, " + bad + " failed" + (process.env.LAB ? " (" + process.env.LAB + ")" : ""));
  process.exit(bad ? 1 : 0);
})();
