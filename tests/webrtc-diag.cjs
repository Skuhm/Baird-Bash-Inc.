/* Audit 2 follow-up (24a696c, "Independent network attempt"): ChatGPT's independent Chromium clients reached the PeerJS broker and it saw
   inbound attempts, but no direct connection ever opened, with relays off, and a retry with loopback allowed stalled too. This runs the
   game's own host and join in two real Chromium processes (tests/cdp-kit.cjs: a local broker, no relays, no STUN) in three networks:
     1. this computer's normal network, as the kit always runs (Chrome's WebRtcHideLocalIpsWithMdns feature off);
     2. the same network with Chrome's default (local addresses hidden behind random .local names);
     3. a network namespace that has only the loopback interface (unshare -n, needs root), with and without
        --allow-loopback-in-peer-connection, with and without the mDNS feature.
   For each it records what the broker saw, the ICE candidates each browser offered, the connection states, whether a data channel
   opened, whether the guest was accepted, and what the guest's lobby said.
   Run: NODE_PATH=<peer, peerjs@1.5.5, three@0.128> CHROME_PATH=<chrome-headless-shell> node tests/webrtc-diag.cjs [index.html] */
"use strict";
const path = require("path"), { spawnSync } = require("child_process");
const file = process.argv[2] || path.join(__dirname, "..", "index.html");
if (process.env.DIAG_CHILD) {
  const { setup, client, until, sleep } = require("./cdp-kit.cjs");
  /* every RTCPeerConnection the page makes, watched: local candidates, remote ones added, connection and ICE states, channels opened */
  const WATCH = `(() => { const W = window.__rtc = { pcs: 0, local: [], remote: 0, states: [], ice: [], open: 0 }; const O = window.RTCPeerConnection;
    window.RTCPeerConnection = function (...a) { const pc = new O(...a); W.pcs++;
      pc.addEventListener('icecandidate', (e) => { if (e.candidate && e.candidate.candidate) { const c = e.candidate.candidate.split(' '); W.local.push(c[7] + ':' + (/\\.local$/.test(c[4]) ? 'mdns-name' : c[4])); } });
      pc.addEventListener('connectionstatechange', () => W.states.push(pc.connectionState)); pc.addEventListener('iceconnectionstatechange', () => W.ice.push(pc.iceConnectionState));
      pc.addEventListener('datachannel', (e) => e.channel.addEventListener('open', () => W.open++));
      const add = pc.addIceCandidate.bind(pc); pc.addIceCandidate = (...x) => { W.remote++; return add(...x); };
      const mk = pc.createDataChannel.bind(pc); pc.createDataChannel = (...x) => { const ch = mk(...x); ch.addEventListener('open', () => W.open++); return ch; };
      return pc; };
    window.RTCPeerConnection.prototype = O.prototype; })();`;
  const lobbyBtn = (P, re) => P.raw(`(() => { const re = new RegExp(${JSON.stringify(re)}); const b = [...document.querySelectorAll("#lobbyBody button")].find((x) => re.test(x.textContent.trim())); if (!b) return false; b.click(); return true; })()`);
  (async () => {
    const env = await setup(file); const seen = { connect: 0, disconnect: 0, msgs: 0 };
    env.broker.on("connection", () => seen.connect++); env.broker.on("disconnect", () => seen.disconnect++);
    const A = await client("diag-host", env.url, WATCH), B = await client("diag-guest", env.url, WATCH);
    let accepted = false, err = null;
    try {
      await A.raw("document.getElementById('onlineBtn').click()"); await lobbyBtn(A, "^Host a game$");
      await until(() => A.raw("window.__NET.S.st === 'host' && !!window.__NET.S.code"), 30000, "room code");
      const code = await A.raw("window.__NET.S.code");
      await B.raw("document.getElementById('onlineBtn').click()"); await lobbyBtn(B, "^Join with a code$");
      await B.raw(`document.querySelector("#lobbyBody input").value = ${JSON.stringify(code)}`); await lobbyBtn(B, "^Join$");
      try { await until(() => B.raw("!!(window.__NET && window.__NET.S.accepted)"), 25000, "accepted"); accepted = true; } catch (e) { err = e.message; }
    } catch (e) { err = e.message; }
    await sleep(500);
    const lobby = await B.raw("(document.getElementById('lobbyBody') || {}).textContent || ''").then((t) => String(t).replace(/\s+/g, ' ').trim().slice(0, 160));
    const rtc = { host: await A.raw("JSON.stringify(window.__rtc)").then(JSON.parse), guest: await B.raw("JSON.stringify(window.__rtc)").then(JSON.parse) };
    const types = (L) => [...new Set(L.map((x) => x.replace(/:.*/, "") + (/mdns-name/.test(x) ? " (.local name)" : x.split(":")[1] && /^(127\.|10\.|172\.|192\.168\.)/.test(x.split(":")[1]) ? " (local address)" : "")))];
    console.log(JSON.stringify({ mdnsHidden: process.env.WEBRTC_MDNS === "1", extra: process.env.CHROME_EXTRA || "", broker: seen, accepted, err, guestLobby: lobby, host: { pcs: rtc.host.pcs, offered: types(rtc.host.local), remoteAdded: rtc.host.remote, ice: rtc.host.ice, conn: rtc.host.states, open: rtc.host.open },
      guest: { pcs: rtc.guest.pcs, offered: types(rtc.guest.local), remoteAdded: rtc.guest.remote, ice: rtc.guest.ice, conn: rtc.guest.states, open: rtc.guest.open } }));
    A.close(); B.close(); env.web.close(); process.exit(0);
  })().catch((e) => { console.log(JSON.stringify({ fatal: String(e && e.message || e) })); process.exit(1); });
} else {
  const fs = require("fs"), os = require("os");
  const run = (env, ns) => {
    const args = ns ? ["-n", "sh", "-c", "python3 " + JSON.stringify(loUp) + " && exec " + JSON.stringify(process.execPath) + " " + JSON.stringify(__filename) + " " + JSON.stringify(file)] : [__filename, file];
    const r = spawnSync(ns ? "unshare" : process.execPath, args, { env: Object.assign({}, process.env, { DIAG_CHILD: "1" }, env), encoding: "utf8", timeout: 140000 });
    const line = (r.stdout || "").trim().split("\n").pop(); try { return JSON.parse(line); } catch (e) { return { raw: ((r.stdout || "") + (r.stderr || "")).slice(-400) }; }
  };
  /* brings the namespace's loopback interface up (no ip tool needed) */
  const loUp = path.join(os.tmpdir(), "bbi-lo-up.py");
  fs.writeFileSync(loUp, "import socket,fcntl,struct\ns=socket.socket(socket.AF_INET,socket.SOCK_DGRAM)\nf=struct.unpack('16sH',fcntl.ioctl(s,0x8913,struct.pack('16sH',b'lo',0)))[1]\nfcntl.ioctl(s,0x8914,struct.pack('16sH',b'lo',f|1))\n");
  const cases = [["normal network, kit flags", { WEBRTC_MDNS: "0" }, false], ["normal network, Chrome's default .local names", { WEBRTC_MDNS: "1" }, false]];
  const root = typeof process.getuid === "function" && process.getuid() === 0;
  if (root) for (const extra of ["", "--allow-loopback-in-peer-connection"]) for (const m of ["0", "1"])
    cases.push(["loopback-only network" + (extra ? ", loopback allowed" : "") + (m === "1" ? ", .local names" : ""), { WEBRTC_MDNS: m, CHROME_EXTRA: extra }, true]);
  const res = cases.map(([name, env, ns]) => { const j = run(env, ns); console.log(name + ": " + JSON.stringify(j)); return [name, ns, j]; });
  const normalOk = res.filter((x) => !x[1]).every((x) => x[2].accepted && x[2].host.open && x[2].guest.open);
  const loopFail = res.filter((x) => x[1]).every((x) => !x[2].accepted && x[2].broker && x[2].broker.connect >= 2 && !x[2].host.offered.length && !x[2].guest.offered.length && !x[2].host.open && !x[2].guest.open);
  if (!root) console.log("NOTE not root, so the loopback-only network was not tried");
  console.log(normalOk && loopFail ? "RESULT the game connects on a normal network either way; on a network with only loopback both browsers reach the broker but offer no ICE candidates at all, even with loopback allowed, so no direct connection can open (ChatGPT's symptoms): an environment limit, not the game"
    : "RESULT unexpected: " + JSON.stringify(res.map((x) => [x[0], x[2].accepted, x[2].broker])));
  process.exit(normalOk && loopFail ? 0 : 1);
}
