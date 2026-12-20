// Real-browser kit for checks that must run in actual Chromium (Audit 2 re-audit: co-op rejoin must pass in independent Chromium clients).
// No Playwright: each player is its own chrome-headless-shell (Chrome for Testing) process with WebGL (SwiftShader), driven over the
// DevTools protocol with Node's own WebSocket. The game is served from a local web server, PeerJS points at a local PeerServer, relays are off.
// Needs: CHROME_PATH (chrome-headless-shell), NODE_PATH with peer, peerjs@1.5.5 and three@0.128.
"use strict";
const fs = require("fs"), path = require("path"), http = require("http"), { spawn } = require("child_process");
const { PeerServer } = require("peer");
const CHROME = process.env.CHROME_PATH || "chrome-headless-shell";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function setup(build) {
  const port = 19000 + Math.floor(Math.random() * 9000);
  const broker = PeerServer({ port, host: "127.0.0.1", path: "/room" });
  const html = fs.readFileSync(build, "utf8").replace(/const RELAYS = \[.*?\];/, "const RELAYS = [];");
  const peerjs = fs.readFileSync(require.resolve("peerjs").replace(/[^/]+$/, "peerjs.min.js"), "utf8") +
    '\nwindow.Peer=class extends window.Peer{constructor(id){const opts={host:"127.0.0.1",port:' + port + ',path:"/room",secure:false,config:{iceServers:[]}};super(...(typeof id==="string"?[id,opts]:[opts]))}}';
  const three = fs.readFileSync(require.resolve("three/build/three.min.js"));
  const page = html.replace("https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js", "/three.min.js")
    .split("https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js").join("/peerjs.min.js")
    .split("https://unpkg.com/peerjs@1.5.5/dist/peerjs.min.js").join("/peerjs.min.js")
    /* the relay library is never needed (relays are off): its addresses point here, so the page makes no outside request at all */
    .split("https://cdn.jsdelivr.net/npm/mqtt@5.17.0/dist/mqtt.min.js").join("/none.js").split("https://unpkg.com/mqtt@5.17.0/dist/mqtt.min.js").join("/none.js");
  const web = http.createServer((q, a) => {
    const u = q.url.split("?")[0];
    if (u === "/") { a.writeHead(200, { "content-type": "text/html" }); return a.end(page); }
    if (u === "/three.min.js") { a.writeHead(200, { "content-type": "application/javascript" }); return a.end(three); }
    if (u === "/peerjs.min.js") { a.writeHead(200, { "content-type": "application/javascript" }); return a.end(peerjs); }
    a.writeHead(404); a.end("");
  });
  await new Promise((r) => web.listen(port + 2, "127.0.0.1", r));
  return { url: "http://127.0.0.1:" + (port + 2) + "/", web, broker };
}
let nextPort = 9300 + Math.floor(Math.random() * 500);
async function client(label, url, init) {
  const dport = nextPort++, dir = "/tmp/cdp-" + label + "-" + dport;
  fs.rmSync(dir, { recursive: true, force: true });
  const proc = spawn(CHROME, ["--remote-debugging-port=" + dport, "--user-data-dir=" + dir, "--no-sandbox", "--no-proxy-server", "--window-size=560,380",
    "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-background-timer-throttling", "--disable-renderer-backgrounding",
    "--disable-backgrounding-occluded-windows"].concat(process.env.WEBRTC_MDNS === "1" ? [] : ["--disable-features=WebRtcHideLocalIpsWithMdns"], (process.env.CHROME_EXTRA || "").split(" ").filter(Boolean), ["about:blank"]), { stdio: ["ignore", "ignore", "pipe"] });
  /* WebRtcHideLocalIpsWithMdns off: Chrome then offers its local address as an ICE candidate instead of a random .local name that only a
     working multicast DNS can resolve (a sandboxed computer has none). WEBRTC_MDNS=1 keeps Chrome's default, and CHROME_EXTRA adds flags (both for tests/webrtc-diag.cjs) */
  proc.stderr.on("data", () => {});
  let list = null;
  for (let i = 0; i < 100 && !list; i++) { await sleep(100); try { list = await (await fetch("http://127.0.0.1:" + dport + "/json/list")).json(); } catch (e) { list = null; } }
  const tgt = list.find((t) => t.type === "page");
  const ws = new WebSocket(tgt.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const waits = new Map(), events = [];
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && waits.has(d.id)) { const w = waits.get(d.id); waits.delete(d.id); d.error ? w[1](Error(JSON.stringify(d.error))) : w[0](d.result); } else if (d.method) events.push(d); };
  const send = (method, params) => new Promise((res, rej) => { const i = ++id; waits.set(i, [res, rej]); ws.send(JSON.stringify({ id: i, method, params: params || {} })); });
  await send("Page.enable"); await send("Runtime.enable");
  if (init) await send("Page.addScriptToEvaluateOnNewDocument", { source: init });
  const P = { label, proc, send, events, errors: [] };
  P.raw = async (expr) => { const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw Error(label + ": " + JSON.stringify(r.exceptionDetails).slice(0, 400)); return r.result.value; };
  P.ev = (code) => P.raw("window.__T.ev(" + JSON.stringify(code) + ")");
  P.rs = (e) => P.ev("(()=>{const RS=window.__RS;return " + e + "})()");
  P.J = async (e) => JSON.parse(await P.ev("JSON.stringify((()=>{const RS=window.__RS;return " + e + "})())"));
  P.ready = async () => { for (let i = 0; i < 300; i++) { try { if (await P.raw("!!(window.__T && window.__RS)")) return; } catch (e) { /* loading */ } await sleep(200); } throw Error(label + " never ready"); };
  P.goto = async (u) => { await send("Page.navigate", { url: u }); await sleep(500); await P.ready(); };
  P.reload = async () => { await send("Page.reload", {}); await sleep(800); await P.ready(); };
  P.close = () => { try { ws.close(); } catch (e) { /* closed */ } proc.kill("SIGKILL"); };
  await P.goto(url);
  return P;
}
async function until(fn, ms, what) { const end = Date.now() + ms; for (;;) { let v = false; try { v = await fn(); } catch (e) { v = false; } if (v) return v; if (Date.now() > end) throw Error("timeout: " + what); await sleep(250); } }
module.exports = { setup, client, until, sleep };
