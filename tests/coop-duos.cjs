// Campaign co-op (the rollback engine) with the twelve synergy charms and the new Duos, on the simulated internet
// in net-lab.cjs. Same run as coop-charms.cjs, but each phone fills its row with synergy charms and takes a Duo kit
// (Boilover, Redline, Ignition, Low Tide, Reservoir, Switchboard), so a pin, a banked Redline or a per-owner mark
// that drifts on one phone shows up as a fingerprint mismatch or as two phones disagreeing on a build.
// Usage: NODE_PATH=<node_modules with jsdom, three@0.128> node tests/coop-duos.cjs [players]
"use strict";
const path = require("path");
const { NET, setLink, useProfile, makePage, sleep, until } = require("./net-lab.cjs");
const file = process.env.BUILD || path.join(__dirname, "..", "index.html");
const players = Math.max(2, Math.min(4, +process.argv[2] || 4));

const btn = (P, text) => {
  const b = [...P.w.document.querySelectorAll("#lobbyBody button")].find((x) => x.textContent.trim() === text);
  if (!b) throw Error(P.label + ": no button " + text + " in " + P.w.document.getElementById("lobbyBody").textContent.slice(0, 200));
  b.click();
};
const rs = (P, e) => P.ev("(()=>{const RS=window.__RS;return " + e + "})()");

// what every phone should agree on: each player's charms, charm counters, power levels and slot count
const BUILDS = `JSON.stringify(g.ps.map(pl => withP(pl, () => ({
  charms: g.charms.slice(0, SLOTS), slots: SLOTS, syn: Object.assign({}, g.syn), clean: g.clean | 0,
  bl: Object.keys(g.bl).sort().map(k => k + ':' + g.bl[k]).join(','),
  capped: Object.keys(g.bl).filter(k => (PW[k] || BO[k]) && g.bl[k] > (PW[k] || BO[k]).max).join(',')
}))))`;

// the same game event on every phone at the same step: fill each player's row, then push the counters along
const GIVE = `(() => {
  const rows = [['wick','ripple','backdraft','ashbrand','pall'], ['hotwire','pilot','rounds','coldread','groundwire'],
    ['ballast','hailstone','tracer','rebound','ripple'], ['tracer','groundwire','ballast','wick','pall']];
  const kits = [['flare','riptide','boilover','step','redline','chain','tstomp'], ['flare','cap','ignition','step','switchboard','chill','splash'],
    ['splash','chill','lowtide','tstomp','reservoir','step','wire'], ['wire','step','cap','switchboard','undertow','reservoir','chill']];
  g.ps.forEach((pl, i) => withP(pl, () => {
    for (const id of rows[i % rows.length]) placeCharm(id);
    for (const id of kits[i % kits.length]) gainPower(id);
    g.syn.duoSeen = { 'ember-tide': ['boilover'] };
  }));
})()`;
// a sixth charm with the row full: it must offer a trade, not open a sixth slot
const SIXTH = `(() => { g.ps.forEach((pl, i) => withP(pl, () => { if (i) placeCharm('grudge'); })); })()`;

function bots(pages) {
  let on = true;
  const loop = async (P, k) => {
    let t = 0;
    while (on) {
      const I = P.w.__T.input;
      if (t % 5 === 0) {
        const a = Math.random() * 6.3;
        I.moveX = Math.cos(a) * 0.8;
        I.moveY = Math.sin(a) * 0.8;
      }
      I.attack = Math.random() < 0.45;
      I.shoot = Math.random() < 0.3;
      I.dash = Math.random() < 0.05;
      // take the first card of any pick that is up on this phone, and leave the shop
      if (t % 7 === 3) try { P.ev("(g.ui === 'pick' && choose(0), g.ui === 'shop' && leaveShop(), 0)"); } catch (e) { /* between screens */ }
      t++;
      await sleep(60 + k * 9);
    }
    Object.assign(P.w.__T.input, { moveX: 0, moveY: 0, attack: false, shoot: false, dash: false });
  };
  const runs = pages.map((P, k) => loop(P, k));
  return async () => {
    on = false;
    await Promise.all(runs);
  };
}

async function join(P, code) {
  P.ev("document.getElementById('coopBtn').click()");
  btn(P, "Join with a code");
  P.w.document.querySelector("#lobbyBody input").value = code;
  btn(P, "Join");
  await until(() => P.ev("window.__NET.S.accepted"), 30000, P.label + " accepted");
}

// record the builds at one step on every phone (a replay of that step overwrites the record, so the last
// one is the confirmed one), then wait until every phone has confirmed past it
async function compareAt(pages, tag) {
  const now = Math.max(...pages.map((P) => rs(P, "RS.f")));
  const F = Math.ceil((now + 90) / 30) * 30;
  for (const P of pages) P.ev(`(window.__RB.atF = window.__RB.atF || {})[${F}] = () => { window.__snap = window.__snap || {}; window.__snap[${F}] = ${BUILDS}; }`);
  await until(() => pages.every((P) => rs(P, "Math.min(RS.f, window.__RS.T.conf())") > F + 5), 30000, tag + " confirm");
  const snaps = pages.map((P) => P.ev(`window.__snap && window.__snap[${F}]`));
  const bad = snaps.findIndex((s) => s !== snaps[0]);
  return { tag, frame: F, agree: bad < 0, builds: JSON.parse(snaps[0] || "null"), differs: bad < 0 ? null : [snaps[0], snaps[bad]] };
}
async function atAll(pages, code, lead) {
  const now = Math.max(...pages.map((P) => rs(P, "RS.f")));
  const F = now + (lead || 60);
  for (const P of pages) P.ev(`(window.__RB.atF = window.__RB.atF || {})[${F}] = () => ${code}`);
  await until(() => pages.every((P) => rs(P, "RS.f") > F + 5), 20000, "step " + F);
  return F;
}

(async () => {
  const out = { players, checks: [], errors: [], desync: [], notes: [] };
  /* Testing 1 Round 5: the profile goes on the peer labels this test plays with (setLink(profile) with one argument set nothing) */
  const NETP = useProfile(["host", "g1", "g2", "g3"], { lat: 60, jitter: 12, loss: 0.02 }, "normal");
  const host = await makePage(file, "host");
  const guests = [];
  for (let k = 1; k < players; k++) guests.push(await makePage(file, "g" + k));
  const pages = [host, ...guests];
  try {
    host.ev("document.getElementById('coopBtn').click()");
    btn(host, "Host a game");
    await until(() => host.ev("window.__NET.S.st") === "host" && host.ev("window.__NET.S.code"), 30000, "host code");
    const code = host.ev("window.__NET.S.code");
    for (const G of guests) await join(G, code);
    await until(() => host.ev("window.__NET.S.gs.filter(Boolean).length") === guests.length, 30000, "host sees friends");
    if (process.env.DUMP) for (const P of pages) rs(P, "(RS.dbg = 130, 0)");
    btn(host, "Start Level 1 · Easy");
    await until(() => pages.every((P) => rs(P, "RS.on && RS.n") === players), 30000, "rollback on");
    out.notes.push("run started with " + players + " phones");
    const stop = bots(pages);
    await sleep(2500);
    out.giveAt = process.env.NOGIVE ? null : await atAll(pages, GIVE);
    let c = await compareAt(pages, "after filling every row");
    out.checks.push(c);
    await sleep(6000); // fighting moves the charm counters along on every phone
    c = await compareAt(pages, "after 6 s of fighting");
    out.checks.push(c);
    if (!process.env.NOGIVE) await atAll(pages, SIXTH);
    await sleep(800);
    c = await compareAt(pages, "sixth charm offered to a full row");
    c.trades = pages.map((P) => P.ev("JSON.stringify(g.ps.map(pl => pl.nx && pl.nx.gpick ? pl.nx.gpick.k : (pl === g.ps[0] ? g.pickKind || null : null)))"));
    out.checks.push(c);
    // a friend picks one of their trade cards (sell slot 1 for Grudge) through the real command path
    const G1 = guests[0];
    const tradeUp = G1.ev("!!(window.__RS.lp && window.__RS.lp.nx && window.__RS.lp.nx.gpick && window.__RS.lp.nx.gpick.k === 'trade')");
    if (tradeUp) {
      G1.ev("choose(0)");
      await sleep(1500);
      c = await compareAt(pages, "friend sold a charm for the sixth");
      out.checks.push(c);
    } else out.notes.push("friend 1 had no trade pick up");
    await stop();
    out.desync = pages.map((P) => rs(P, "RS.desync | 0"));
    if (process.env.DUMP) {
      const fs = require("fs");
      for (const P of pages) {
        const d = rs(P, "RS.dumps.get(120) || RS.dumps.get(0)");
        fs.writeFileSync("/tmp/dump-" + P.label + ".txt", Array.isArray(d) ? d.join("\n") : String(d));
      }
    }
    out.badFrames = pages.map((P) => rs(P, "Array.from(RS.badH || []).slice(0, 12).join(',')"));

    // a friend drops in the middle of the run
    const gone = guests.pop();
    gone.close();
    await until(() => host.ev("window.__NET.S.gs.filter(Boolean).length") === guests.length, 30000, "host drops the friend");
    const rest = [host, ...guests];
    await sleep(1500);
    c = await compareAt(rest, "after a friend dropped");
    out.checks.push(c);
    out.desyncAfterDrop = rest.map((P) => rs(P, "RS.desync | 0"));
    out.notes.push("friend dropped; " + rest.length + " phones carry on");
  } catch (e) {
    out.errors.push("threw " + e.message.split("\n")[0]);
  }
  await sleep(300);
  for (const P of pages) for (const e of P.errors) out.errors.push(P.label + ": " + String(e).split("\n").slice(0, 2).join(" | "));
  out.net = NETP.report();
  if (!out.net.ok) out.errors.push("network profile " + JSON.stringify(NETP.o) + " not in force on every link used: " + JSON.stringify({ unconfigured: out.net.unconfigured, lossOk: out.net.lossOk }));
  if (NET.stats.rangeStandIn) out.notes.push("jsdom Range.getClientRects stand-in (test aid, tests/net-lab.cjs): called " + (NET.stats.rangeRects | 0) + " times");
  const ok = !out.errors.length && out.checks.length && out.checks.every((c) => c.agree) && (out.desync || []).every((n) => n === 0);
  console.log(ok ? "ok  " : "FAIL", JSON.stringify(out, null, 1));
  for (const P of pages) try { P.close(); } catch (e) { /* closed */ }
  process.exit(ok ? 0 : 1);
})();
