// Run from repo root with playwright, peer, peerjs 1.5.5 and three 0.128.
// Use local signaling. Set MQTT_PATH
// pointing to mqtt.min.js with aedes@0.51 and websocket-stream installed.
// No public network is used. Only the display animation loop is paused.
const { chromium } = require("playwright"),
  { PeerServer } = require("peer"),
  fs = require("fs"),
  assert = require("node:assert/strict");
(async () => {
  const port = 19000 + Math.floor(Math.random() * 10000);
  const server = PeerServer({ port, host: "127.0.0.1", path: "/room" });
  const relay = true; // Always use the test broker for this disconnect check.
  let guestSocket, joins=0;
  if (relay) {
    const broker = require("aedes")();
    broker.on("subscribe",(subscriptions,client)=>{
      if(subscriptions.some(s=>s.topic.includes("/g/"))){guestSocket=client;joins++}
    });
    const http = require("node:http").createServer();
    require("websocket-stream").createServer({ server: http }, broker.handle);
    http.listen(port + 1, "127.0.0.1");
  }
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: [
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
    ],
  });
  const errors = [];
  async function client(i) {
    const p = await b.newPage({
      viewport: i === 1 ? { width: 390, height: 844 } : { width: 1000, height: 720 },
    });
    p.on("pageerror", (e) => {
      if (errors.length < 3) console.log("pageerror", i, e.stack);
      errors.push(e.message);
    });
    // Chromium 158 checks local WebSockets even for the intercepted localhost page.
    if (parseInt(b.version(), 10) >= 158)
      await p.context().grantPermissions(["local-network-access"], { origin: "http://localhost" });
    p.setDefaultTimeout(6000);
    await p.route("**/*", (r) => {
      const u = r.request().url();
      if (u.includes("127.0.0.1")) return r.continue();
      if (u.includes("mqtt.min.js") && relay)
        return r.fulfill({ contentType: "application/javascript", path: process.env.MQTT_PATH });
      if (u.includes("three.min.js"))
        return r.fulfill({ path: process.env.THREE_PATH || require.resolve("three/build/three.min.js") });
      if (u.includes("peerjs.min.js"))
        return r.fulfill({
          contentType: "application/javascript",
          body:
            fs.readFileSync(require.resolve("peerjs").replace(/[^/]+$/, "peerjs.min.js"), "utf8") +
            '\nwindow.Peer=class extends window.Peer{constructor(id){const opts={host:"127.0.0.1",port:' +
            port +
            ',path:"/room",secure:false,config:{iceServers:[]}};super(...(typeof id==="string"?[id,opts]:[opts]))}}',
        });
      if (u === "http://localhost/")
        return r.fulfill({
          contentType: "text/html",
          body: fs
            .readFileSync("index.html", "utf8")
            .replace(
              /const RELAYS = \[.*?\];/,
              relay ? 'const RELAYS = ["ws://127.0.0.1:' + (port + 1) + '"];' : "const RELAYS = [];",
            )
            .replace(
              "requestAnimationFrame(frame);\n\n/* ================= TEST HOOK",
              "/* ================= TEST HOOK",
            ),
        });
      return r.abort();
    });
    await p.goto("http://localhost/");
    await p.waitForFunction(() => !!window.__T);
    return p;
  }
  try {
    const host=await client(0),guest=await client(1);
    const joinButton=(p,name)=>p.locator('#lobby button').filter({hasText:name}).click();
    await host.click('#coopBtn');
    await joinButton(host,'Host a game');
    const code=await host.locator('#lobby .code').innerText({timeout:15000});
    await guest.click('#coopBtn');
    await joinButton(guest,'Join with a code');
    await guest.fill('#lobby input',code);
    await joinButton(guest,'Join');
    await host.waitForFunction(()=>window.__NET.S.gs.some(Boolean)&&window.__NET.S.rm.info().relay,null,{timeout:45000});
    const guestId=await host.evaluate(()=>{
      window.__NET.S.rm.on('campaignTest',()=>window.delivered=true);
      return window.__NET.S.gs.find(Boolean).peer;
    });
    console.log("Campaign guest connected");
    assert(guestSocket);
    const before=joins;
    guestSocket.close();
    for(let i=0;joins===before&&i<130;i++)await guest.waitForTimeout(100);
    assert(joins>before,"No guest reconnect");
    await guest.evaluate(()=>window.__NET.S.rm.emit("campaignTest",{ok:1}));
    await host.waitForFunction(()=>window.delivered);
    assert.equal(await host.evaluate(()=>window.__NET.S.gs.find(Boolean).peer),guestId);
    assert.deepEqual(errors,[]);
    console.log('Guest reconnected and delivered a message in the same seat');
  } finally {
    await b.close();
    server.close?.();
  }
})().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)});
