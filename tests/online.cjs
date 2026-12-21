// Run from repo root with playwright, peer, peerjs 1.5.5 and three 0.128.
// Use local signaling. For loopback-only hosts use RELAY=1 and MQTT_PATH
// pointing to mqtt.min.js with aedes@0.51 and websocket-stream installed.
// No public network is used. Only the display animation loop is paused.
const { chromium } = require("playwright"),
  { PeerServer } = require("peer"),
  fs = require("fs"),
  assert = require("node:assert/strict");
const errors = [];
const ev = (p, s) => p.evaluate((s) => window.__T.ev(s), s);
const read = (p, expr) => ev(p, "(()=>{const c=Online.session,s=c.state;return " + expr + "})()");
const until = async (p, expr) => {
  for (let j = 0; j < 200; j++) {
    if (await read(p, expr)) return;
    await p.waitForTimeout(100);
  }
  throw Error(
    "timeout " +
      expr +
      " " +
      (await p
        .locator("body")
        .innerText()
        .then((x) => x.slice(-450))),
  );
};
(async () => {
  const port = 19000 + Math.floor(Math.random() * 10000);
  const server = PeerServer({ port, host: "127.0.0.1", path: "/room" });
  const relay = !!process.env.RELAY;
  if (relay) {
    const broker = require("aedes")();
    const http = require("node:http").createServer();
    require("websocket-stream").createServer({ server: http }, broker.handle);
    http.listen(port + 1, "127.0.0.1");
  }
  /* the page is served from a local address, so the browser lets it reach the local link server (Chromium's local network access
     treats a page fulfilled by the test as public, and a public page may not open a loopback socket) */
  const page = fs.readFileSync("index.html", "utf8")
    .replace(/const RELAYS = \[.*?\];/, relay ? 'const RELAYS = ["ws://127.0.0.1:' + (port + 1) + '"];' : "const RELAYS = [];")
    .replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK");
  const web = require("node:http").createServer((q, a) => { a.writeHead(q.url === "/" ? 200 : 404, { "content-type": "text/html" }); a.end(q.url === "/" ? page : ""); });
  await new Promise((r) => web.listen(port + 2, "127.0.0.1", r));
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: [
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
      /* Testing 1 Round 5: for the direct leg, as tests/rt/lab.cjs, host candidates carry the loopback address instead of an mDNS name
         that this machine cannot resolve; without it a direct link on one computer never connects and the first guest's join timed out.
         The relay leg is the network RELAY=1 is for, where no direct link can open (BBI-Testing-1-Round-4-Retest.md: on a loopback-only
         host the browsers offer no ICE candidates): WebRTC is limited to proxied UDP and no proxy is given, so no candidate is gathered,
         no direct link opens, and the game must fall back to the local relay. On this machine direct links otherwise open on one computer,
         and the relay would never be exercised */
      ...(relay ? ["--force-webrtc-ip-handling-policy=disable_non_proxied_udp"] : ["--disable-features=WebRtcHideLocalIpsWithMdns"]),
    ],
  });
  let pages = [];
  const paths = [];
  async function client(i) {
    const p = await b.newPage({
      viewport: i === 1 ? { width: 390, height: 844 } : { width: 1000, height: 720 },
    });
    p.on("pageerror", (e) => {
      if (errors.length < 3) console.log("pageerror", i, e.stack);
      errors.push(e.message);
    });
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
    await p.goto("http://127.0.0.1:" + (port + 2) + "/");
    await p.waitForFunction(() => !!window.__T);
    return p;
  }
  async function match(mode, n) {
    while (pages.length < n) pages.push(await client(pages.length));
    const group = pages.slice(0, n),
      [h, g] = group;
    await h.click("#friendsBtn");
    await h.click("#arenaOnlineBtn");
    // the old quick duel is hidden from players (Duel is the campaign match); the network test still sets it directly
    await h.evaluate((m) => { const el = document.getElementById("netMode"); el.value = m; el.onchange && el.onchange(); }, mode);
    await h.click("#netHost");
    await until(h, "c.room");
    const code = await h.innerText("#netCode");
    console.log("host", mode, code.length);
    await Promise.all(
      group.slice(1).map(async (p, j) => {
        await p.waitForTimeout(j * 400);
        await p.click("#friendsBtn");
        await p.click("#arenaOnlineBtn");
        await p.fill("#netPin", code);
        await p.click("#netJoin");
        await until(p, "c.ids?.length>1");
      }),
    );
    await until(h, "c.ids.length===" + n);
    await h.click("#netStart");
    await Promise.all(group.map((p) => until(p, "s?.t>0")));
    /* Testing 1 Round 5: the path each player actually uses. room.info() describes the link to the host, so the host (which has no
       single host link) always read relay: false and a RELAY=1 run failed here whatever its links did. Now every player's own links
       are checked: the host has one live link per guest, each guest one live link to the host, every link on the expected path
       (relay, or direct) and connected, and a guest's info() agrees with its link */
    const want = relay ? "relay" : "direct";
    for (const [i, p] of group.entries()) {
      const t = await read(p, "({ peers: c.room.peers().map(x => ({ on: !!x.on, path: x.path })), info: c.room.info() })");
      const nPeers = i === 0 ? n - 1 : 1;
      assert.equal(t.peers.length, nPeers, (i ? "guest " + i : "host") + " links " + JSON.stringify(t));
      for (const L of t.peers) { assert.equal(L.on, true, "a link is down " + JSON.stringify(t)); assert.equal(L.path, want, "a link is not " + want + " " + JSON.stringify(t)); }
      assert.equal(t.info.linked, true, "not linked " + JSON.stringify(t));
      if (i) assert.equal(t.info.relay, relay, "guest info disagrees with its link " + JSON.stringify(t));
      paths.push({ mode, n, player: i ? "guest " + i : "host", peers: t.peers, relay: t.info.relay });
      await ev(p, "render();void 0");
    }
    console.log(relay ? "relay connected" : "direct connected", mode, n);
    if (process.env.CAPTURE) {
      await h.screenshot({ path: mode + "host.png" });
      await g.screenshot({ path: mode + "guest.png" });
    }
    if (mode === "duel") {
      await g.click("#netOpen");
      await g.locator("#netBag button", { hasText: "Buy · 20" }).click();
      await g.locator("#netBag button", { hasText: "Enter P1" }).click();
      await until(h, "s.ledger.players[1].visit && s.t>185");
      const frozen = await read(h, "s.worlds[1].clock");
      await g.keyboard.down("KeyW");
      await g.waitForTimeout(350);
      await g.keyboard.up("KeyW");
      assert.equal(await read(h, "s.worlds[1].clock"), frozen);
      assert(await read(h, "s.fighters[1].z!==-3.5"));
      assert.match(await h.innerText("#netAlert"), /invaded/);
      await g.click("#netOpen");
      await g.locator("#netBag button", { hasText: "Retreat home" }).click();
      await until(h, "!s.ledger.players[1].visit && s.worlds[1].clock>" + frozen);
      console.log("guest invasion, controls, freeze, return");
      await h.click("#netOpen");
      await h.locator("#netBag button", { hasText: "Buy · 12" }).click();
      await h.locator("#netBag button", { hasText: "Enter P2" }).click();
      await until(g, "s.ledger.players[0].visit");
      await h.click("#netOpen");
      assert(await h.locator("#netBag button", { hasText: "Retreat home" }).isDisabled());
      await ev(
        h,
        "(()=>{const s=Online.session.state;s.worlds[1].foes=[];Object.assign(s.fighters[0],{x:3,z:3,hp:1,inv:0});Object.assign(s.fighters[1],{x:0,z:1});})()",
      );
      /* with a mouse the sword swings toward the pointer (Playwright's clicks left it on a button), so the guest swings first and the
         host then puts P1 one step in front of where the guest's sword points */
      await ev(g, "input.attack=true");
      await g.waitForTimeout(600);
      await ev(
        h,
        "(()=>{const s=Online.session.state,q=s.fighters[1];Object.assign(s.fighters[0],{x:q.x+Math.sin(q.face),z:q.z+Math.cos(q.face),hp:1,inv:0});})()",
      );
      await until(g, "s.done");
      assert.equal(await read(g, "s.end"), "P2 wins!");
      await ev(g, "input.attack=false");
      console.log("locked contract, guest lethal hit and result");
    }
    if (mode === "ffa") {
      for (const [i, cost] of [
        [1, 20],
        [2, 10],
        [3, 8],
      ]) {
        const p = group[(await Promise.all(group.map((q) => read(q, "c.index")))).indexOf(i)];
        await p.click("#netOpen");
        await p.locator("#netBag button", { hasText: "Buy · " + cost }).click();
        await p.locator("#netBag button", { hasText: "Enter P1" }).click();
        await until(h, "s.ledger.players[" + i + "].visit");
      }
      await until(group[3], "s.fighters.every(q=>q.w===0)");
      assert(
        await read(
          h,
          "Battle.canFight(s,s.fighters[3],s.fighters[1])&&!Battle.canFight(s,s.fighters[3],s.fighters[0])&&!Battle.canFight(s,s.fighters[2],s.fighters[1])",
        ),
      );
      await ev(h, "render();void 0");
      console.log("simultaneous invasion, bounty, eviction");
    }
    if (mode === "trio") {
      await group[2].evaluate(() => {
        document.querySelector("#netQuit").click();
        document.querySelector("#netQuit").click();
      });
      await until(h, "s.fighters.filter(p=>p.hp).length===2");
    }
    if (mode === "teams") assert(await read(h, "!Battle.canFight(s,s.fighters[0],s.fighters[2])"));
    if (mode === "arena") assert(await read(g, "s.ar.sectors.length===4 && s.worlds[0].foes.length>=13"));
    if (mode === "shared") assert(await read(g, "s.joined && !s.ar && s.worlds[0].foes.length===2"));
    for (const p of group.slice().reverse()) {
      await p.evaluate(() => {
        if (document.querySelector("#netUI").hidden) return;
        const q = document.querySelector("#netQuit");
        q.click();
        if (!document.querySelector("#netUI").hidden) q.click();
      });
    }
    assert.deepEqual(errors, []);
  }
  try {
    for (const mode of process.argv.length > 2
      ? process.argv.slice(2)
      : ["duel", "trio", "ffa", "teams", "shared", "arena"])
      await match(mode, mode === "duel" ? 2 : mode === "trio" ? 3 : 4);
    for (const x of paths) console.log("path", JSON.stringify(x));
    console.log("PASS");
  } finally {
    await b.close();
    server.close?.();
    web.close();
  }
})()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
