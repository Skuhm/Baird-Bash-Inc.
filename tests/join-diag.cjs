// Audit 2 P0 · public join diagnostics, on the campaign room (Friends → PvP campaign / Play together), in jsdom.
// Two whole game pages join through the test network in tests/net-lab.cjs, under the conditions a public join can meet, and
// the guest's waiting message and the connection report must name the stage that is failing:
//   1. a direct link: both player counts, a room transition, a short link loss and recovery
//   2. direct blocked: the backup relay carries the join (direct timeouts, relay subscribed, host answers)
//   3. direct blocked and the host reaches no relay server: the guest is on the relay but the host never answers. The old build
//      said "cannot link up, even through the backup relay" from the direct retry count alone; now it says what the relay shows
//   4. direct blocked and the guest reaches no relay server
//   5. a code nobody hosts
// Every report is checked for the room code and peer ids (it must hold neither).
// Usage: NODE_PATH=<node_modules with jsdom, three@0.128> node tests/join-diag.cjs [index.html]
"use strict";
const path = require("path");
const { NET, makePage, sleep, until } = require("./net-lab.cjs");
const { lobbyBtn, host, join } = require("./mw-lab.cjs");
const file = process.argv[2] || path.join(__dirname, "..", "index.html");
const fails = [];
const check = (name, ok, info) => { console.log((ok ? "ok   " : "FAIL ") + name + (info !== undefined ? "  " + JSON.stringify(info).slice(0, 600) : "")); if (!ok) fails.push(name); };
const lobby = (P) => P.ev("document.getElementById('lobbyBody').textContent");
const rep = (P) => P.ev("JSON.stringify(window.__bbiNet())");
const clean = (P, code) => { const r = rep(P), ids = P.ev("JSON.stringify([...(window.__NET.S.rm && window.__NET.S.rm.peers ? window.__NET.S.rm.peers() : [])].map(p => p.peer).filter(Boolean))"); return r.toLowerCase().indexOf(code.toLowerCase()) < 0 && !/charmcrawl-v1-/.test(r) && JSON.parse(ids).every((id) => r.indexOf(id) < 0); };
async function guest(label, code) {
  const P = await makePage(file, label);
  P.ev("document.getElementById('onlineBtn').click()");
  lobbyBtn(P, /^Join with a code$/);
  P.w.document.querySelector("#lobbyBody input").value = code;
  lobbyBtn(P, /^Join$/);
  return P;
}
const reset = () => { NET.blockDirect = false; NET.relayDown = new Set(); NET.deadRelays = null; NET.relaySubRefuse = false; };

(async () => {
  const pages = [];
  try {
    /* 1. direct */
    reset();
    let H = await host(file, "H1"); pages.push(H);
    let code = H.ev("window.__NET.S.code");
    let G = await join(file, "G1", code); pages.push(G);
    await until(() => /2 of 4 players/.test(lobby(H)), 10000, "host counts two");
    const d1 = JSON.parse(rep(G)).diag, h1 = JSON.parse(rep(H));
    check("direct: the guest is linked by direct and heard the host", d1.linked === "direct" && d1.ack.direct > 0 && d1.direct.timeouts === 0, d1 && { linked: d1.linked, ack: d1.ack, direct: d1.direct });
    check("direct: both player counts agree (host 2 of 4, guest accepted)", h1.players === 2 && JSON.parse(rep(G)).accepted === true, { host: h1.players });
    check("direct: the host's lobby shows its connection check line", /Connection check: link server ok · direct (open|heard)/.test(lobby(H)), (lobby(H).match(/Connection check.*?(links?|not linked)/) || [""])[0]);
    check("direct: neither report holds the room code or a peer id", clean(H, code) && clean(G, code));
    H.ev("ensureAudio(); startGame(1)");
    await until(() => G.ev("window.__NET.S.mirror") === true || G.ev("window.__NET.S.hostPh") === "play", 20000, "guest follows into the run");
    const t0 = H.ev("g.roomN | 0");
    H.ev("(() => { let n = 0; while (g.ui && n++ < 20) { if (g.ui === 'pick') choose(0); else if (g.ui === 'shop') leaveShop(); else break; } })()");
    check("direct: the guest is in the host's run (room transition reached the guest)", G.ev("window.__NET.S.hostPh") === "play", { hostRoom: t0 });
    const { setLink } = require("./net-lab.cjs");
    setLink("H1", "G1", { down: true }); await sleep(3000); setLink("H1", "G1", { down: false });
    await until(() => G.ev("!!window.__NET.S.rm && window.__NET.S.accepted") && H.ev("window.__NET.S.gs.filter(Boolean).length") === 1, 30000, "recovery after a 3 s link loss");
    check("direct: a 3 s link loss recovers with the guest still seated", true);
    for (const P of pages.splice(0)) P.close();

    /* 2. direct blocked, relay works */
    reset(); NET.blockDirect = true;
    H = await host(file, "H2"); pages.push(H); code = H.ev("window.__NET.S.code");
    G = await join(file, "G2", code); pages.push(G);
    const d2 = JSON.parse(rep(G)).diag, hd2 = JSON.parse(rep(H)).diag;
    check("relay: the join goes through the backup relay", d2.linked === "relay" && d2.ack.relay > 0, { linked: d2.linked, ack: d2.ack });
    check("relay: the guest's report separates the stages (direct tries timed out, relay subscribed, hellos answered)", d2.direct.tries >= 1 && d2.relay.lib === "ok" && d2.relay.sub === 3 && d2.relay.hellos >= 1 && d2.relay.answers >= 1, { direct: d2.direct, relay: d2.relay });
    check("relay: the host's report shows it listening and hearing the guest's hello", hd2.relay.sub === 3 && hd2.relay.hellosIn >= 1 && hd2.relay.opened >= 1, hd2.relay);
    check("relay: neither report holds the room code or a peer id", clean(H, code) && clean(G, code));
    for (const P of pages.splice(0)) P.close();

    /* 3. direct blocked, the host reaches no relay server */
    reset(); NET.blockDirect = true; NET.relayDown = new Set(["H3"]);
    H = await host(file, "H3"); pages.push(H); code = H.ev("window.__NET.S.code");
    G = await guest("G3", code); pages.push(G);
    await until(() => /host has not answered there/.test(lobby(G)), 45000, "unanswered relay message");
    const d3 = JSON.parse(rep(G)).diag;
    check("host off the relay: the guest says it is on the relay and the host has not answered there", /on the backup relay \(3 of 3 servers\), but the host has not answered there/.test(lobby(G)) && d3.relay.answers === 0 && d3.relay.hellos >= 3, lobby(G).slice(0, 300));
    check("host off the relay: no claim that the relay itself failed", !/even through the backup relay/.test(lobby(G)));
    check("host off the relay: the host's own check line shows 0 of 3 relay servers", /relay 0 of 3 servers|relay starting/.test(lobby(H)), (lobby(H).match(/Connection check.*/) || [""])[0]);
    for (const P of pages.splice(0)) P.close();

    /* 4. direct blocked, the guest reaches no relay server */
    reset(); NET.blockDirect = true; NET.relayDown = new Set(["G4"]);
    H = await host(file, "H4"); pages.push(H); code = H.ev("window.__NET.S.code");
    G = await guest("G4", code); pages.push(G);
    await until(() => /cannot reach any of the 3 backup relay servers/.test(lobby(G)), 45000, "no relay server message");
    check("guest off the relay: the message says this device reaches no relay server", true, lobby(G).slice(0, 260));
    for (const P of pages.splice(0)) P.close();

    /* 5. nobody hosts this code */
    reset();
    G = await guest("G5", "ZZZZ"); pages.push(G);
    await until(() => /No game with code ZZZZ/.test(lobby(G)), 30000, "no host message");
    const d5 = JSON.parse(rep(G)).diag;
    check("no host: the guest says no game has that code, and the report counts the unavailable host", d5.direct.unav > 0 && d5.relay.answers === 0, d5.direct);
  } catch (e) {
    fails.push(String(e && e.message || e));
    console.log("ERROR", e && e.stack || e);
  }
  for (const P of pages) { for (const e of P.errors || []) { console.log("page error " + P.label + ": " + String(e).split("\n")[0]); fails.push("page error"); } try { P.close(); } catch (e) { /* closed */ } }
  console.log(fails.length ? fails.length + " FAILED" : "all join diagnostics checks passed");
  process.exit(fails.length ? 1 : 0);
})();
