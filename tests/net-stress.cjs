// Online PvP stress runs on the simulated internet in net-lab.cjs. Every seat is a bot that walks, aims,
// swings, shoots and dashes at random. After each run the guests must agree with the host on where everyone
// is and how much health they have, no page may throw, and the host must keep its 60 ticks a second.
// Scenarios: every mode on an ordinary link, a bad link, the backup relay only, links that drop and come back,
// a guest that reloads, and a host that reloads and picks the match up again.
// Usage: NODE_PATH=<node_modules with jsdom, three@0.128> node tests/net-stress.cjs [scenario ...]
"use strict";
const path = require("path");
const { NET, setLink, makePage, startMatch, sleep, until, click, tabStore, signalOff } = require("./net-lab.cjs");
const file = process.env.BUILD || path.join(__dirname, "..", "index.html");
const sess = (P) => P.ev("Online.session");

function bots(pages, opts = {}) {
  let on = true;
  const loop = async (P, k) => {
    let t = 0;
    while (on) {
      const I = P.w.__T.input;
      if (t % 4 === 0) {
        const a = Math.random() * 6.3;
        I.moveX = Math.cos(a);
        I.moveY = Math.sin(a);
      }
      I.attack = opts.calm ? false : Math.random() < 0.35;
      I.shoot = opts.calm ? false : Math.random() < 0.25;
      I.dash = opts.calm ? false : Math.random() < 0.08;
      t++;
      await sleep(70 + k * 7);
    }
    Object.assign(P.w.__T.input, { moveX: 0, moveY: 0, attack: false, shoot: false, dash: false });
  };
  const runs = pages.map((P, k) => loop(P, k));
  return async () => {
    on = false;
    await Promise.all(runs);
  };
}
// Once everyone stands still, a guest's picture must match the host's match.
// Positions are checked as the guest draws them (everyone stands still by now). Health is checked against the host
// at the tick of the guest's latest update, since enemy shots can still land after the bots stop.
function compare(pages) {
  const H = pages[0],
    s = sess(H).state,
    log = H.w.__hostLog,
    out = [];
  for (const G of pages.slice(1)) {
    const c = sess(G);
    if (!c || !c.state || c.finished) continue;
    const then = log && log.get(c.last.t);
    for (const m of G.w.__T.g.ps) {
      const f = s.fighters[m.vsId];
      const d = Math.hypot(m.x - f.x, m.z - f.z);
      if (d > 0.05) out.push(G.label + " sees P" + (m.vsId + 1) + " " + d.toFixed(2) + " off");
    }
    if (then)
      c.state.fighters.forEach((f, i) => {
        if (f.hp !== then[i][2]) out.push(G.label + " has P" + (i + 1) + " at " + f.hp + " HP, host had " + then[i][2] + " at tick " + c.last.t);
      });
    else out.push(G.label + " last heard tick " + c.last.t + ", which the host log does not have");
  }
  return out;
}
function errorsOf(pages) {
  return pages.flatMap((P) => P.errors.map((e) => P.label + ": " + String(e).split("\n").slice(0, 3).join(" | ")));
}
function resetNet(base) {
  NET.base = base;
  NET.links.clear();
  NET.blockDirect = false;
  NET.turn = false;
  NET.signal = { all: false, down: new Set(), hang: false };
  for (const k of Object.keys(NET.stats)) if (typeof NET.stats[k] === "object") Object.assign(NET.stats[k], { n: 0, bytes: 0, max: 0 });
  NET.stats.tooBig = NET.stats.lost = 0;
}
// Keep the host's fighters for the last few seconds of ticks, to check guests against the tick they last heard.
function logHost(H) {
  H.ev(`(() => { const f = Battle.tick; window.__hostLog = new Map();
    Battle.tick = function (s, c, a) { f(s, c, a); window.__hostLog.set(s.t, s.fighters.map((p) => [p.x, p.z, p.hp]));
      window.__hostLog.delete(s.t - 600); }; })()`);
}
async function play(name, mode, base, ms, opts = {}) {
  resetNet(base);
  if (opts.blockDirect) NET.blockDirect = true;
  if (opts.turn) NET.turn = true;
  if (opts.signal) Object.assign(NET.signal, opts.signal);
  const t0 = Date.now();
  const { pages, code } = await startMatch(file, mode, opts.match || {});
  const H = pages[0];
  logHost(H);
  await until(() => sess(H).state.t > 190, 10000, "countdown");
  // long runs: everyone gets enough health to last the whole run
  if (opts.tough) H.ev("Online.session.state.fighters.forEach((f) => { f.hp = f.max = 2000; })");
  const t1 = Date.now(),
    tick1 = sess(H).state.t;
  const stop = bots(pages, opts);
  const notes = [];
  if (opts.during) await opts.during(pages, notes, code);
  else await sleep(ms);
  await stop();
  const t2 = Date.now(),
    same = pages[0] === H, // false once the host page was reloaded
    tick2 = sess(pages[0]).state.t;
  await sleep(1500);
  const s = sess(pages[0]).state;
  const diffs = s.done ? [] : compare(pages);
  const guests = pages.slice(1).map((G) => {
    const c = sess(G),
      i = c && G.ev("Online.session.room && Online.session.room.info()");
    return {
      held: c ? [c.buf.length, c.inputs.length, c.pending.length] : null, // buffers must stay small
      seat: c ? c.index + 1 : null,
      path: i ? i.path : "",
      rtt: i ? i.rtt : 0,
      fixes: c ? +(c.err || 0).toFixed(2) : null,
      done: !!(c && c.finished),
    };
  });
  const secs = (t2 - t1) / 1000;
  const result = {
    name,
    mode,
    link: base,
    seconds: +secs.toFixed(1),
    hostTicksPerSec: same && !sess(pages[0]).state.done ? Math.round((tick2 - tick1) / secs) : null,
    alive: s.fighters.map((f) => f.hp),
    hostHeld: (() => {
      const c = sess(pages[0]);
      return [c.hist.length, ...c.seats.filter(Boolean).map((S) => S.queue.length)];
    })(),
    ended: s.done ? s.end : null,
    guests,
    kbPerSec: {
      fast: +(NET.stats.fast.bytes / 1024 / ((Date.now() - t0) / 1000)).toFixed(1),
      reliable: +(NET.stats.rel.bytes / 1024 / ((Date.now() - t0) / 1000)).toFixed(1),
    },
    biggest: Math.max(NET.stats.fast.max, NET.stats.rel.max),
    tooBig: NET.stats.tooBig,
    disagreements: diffs,
    errors: errorsOf(pages),
    notes,
  };
  for (const P of pages) P.close();
  return result;
}

const ordinary = { lat: 60, jitter: 10, loss: 0.02 },
  bad = { lat: 150, jitter: 40, loss: 0.08 };
const survive = { match: {} };
const scenarios = {
  duel: () => play("duel", "duel", ordinary, 8000),
  trio: () => play("trio", "trio", ordinary, 8000),
  ffa: () => play("ffa", "ffa", ordinary, 8000),
  teams: () => play("teams", "teams", ordinary, 8000),
  shared: () => play("shared", "shared", ordinary, 10000),
  arena: () => play("arena", "arena", ordinary, 10000),
  "bad-link": () => play("bad link", "shared", bad, 10000),
  "mixed-links": () =>
    play("mixed links", "ffa", ordinary, 10000, {
      during: async (pages) => {
        // one guest close by, one across an ocean on a lossy line
        setLink("host", "g1", { lat: 15, jitter: 3, loss: 0 });
        setLink("host", "g2", { lat: 170, jitter: 50, loss: 0.1 });
        await sleep(10000);
      },
    }),
  "turn-only": () => play("through TURN", "shared", ordinary, 8000, { turn: true }),
  "relay-only": () => play("backup relay only", "shared", { lat: 90, jitter: 25, loss: 0 }, 12000, { blockDirect: true }),
  "link-drops": () =>
    play("links drop and come back", "ffa", ordinary, 0, {
      during: async (pages, notes) => {
        await sleep(2500);
        setLink("host", "g1", { down: true });
        await sleep(2500);
        notes.push("g1 alert while cut: " + pages[1].w.document.getElementById("netAlert").textContent);
        notes.push("host alert while cut: " + pages[0].w.document.getElementById("netAlert").textContent);
        await sleep(3500);
        setLink("host", "g1", { down: false });
        await until(() => pages[1].ev("Online.session.room.info().linked"), 15000, "g1 back");
        await sleep(2500);
        notes.push("g1 after: " + pages[1].ev("JSON.stringify(Online.session.room.info())"));
        // a short drop on another guest, under the 4 s quiet limit
        setLink("host", "g2", { down: true });
        await sleep(1800);
        setLink("host", "g2", { down: false });
        await sleep(3000);
      },
    }),
  // A long four-player match: two guests close by, one far away on a lossy line.
  "long-4p": () =>
    play("long four-player match", "shared", ordinary, 0, {
      during: async () => {
        setLink("host", "g1", { lat: 20, jitter: 4, loss: 0 });
        setLink("host", "g3", { lat: 140, jitter: 45, loss: 0.06 });
        await sleep(60000);
      },
      tough: true,
    }),
  "long-arena": () =>
    play("long arena match", "arena", ordinary, 0, {
      during: async () => {
        setLink("host", "g2", { lat: 110, jitter: 30, loss: 0.05 });
        await sleep(60000);
      },
      tough: true,
    }),
  // Links flap at random for 45 s: drops of 0.5 to 6 s, and loss that comes and goes.
  chaos: () =>
    play("links flap at random", "ffa", ordinary, 0, {
      during: async (pages, notes) => {
        const end = Date.now() + 45000;
        let drops = 0;
        while (Date.now() < end) {
          const g = ["g1", "g2", "g3"][Math.floor(Math.random() * 3)];
          if (Math.random() < 0.5) {
            setLink("host", g, { down: true });
            drops++;
            await sleep(500 + Math.random() * 5500);
            setLink("host", g, { down: false });
          } else {
            setLink("host", g, { loss: Math.random() * 0.2, jitter: 10 + Math.random() * 60 });
            await sleep(2000);
          }
          await sleep(1000 + Math.random() * 2000);
        }
        for (const g of ["g1", "g2", "g3"]) setLink("host", g, { down: false, loss: 0.02, jitter: 10 });
        notes.push(drops + " drops");
        await until(() => pages.slice(1).every((G) => G.ev("Online.session.finished || Online.session.room.info().linked")), 15000, "everyone linked again");
        await sleep(3000);
      },
    }),
  // The host's own connection blips: every guest loses it at once for 3 s.
  "host-blip": () =>
    play("the host's connection blips", "shared", ordinary, 0, {
      during: async (pages, notes) => {
        await sleep(3000);
        for (const g of ["g1", "g2", "g3"]) setLink("host", g, { down: true });
        await sleep(3000);
        for (const g of ["g1", "g2", "g3"]) setLink("host", g, { down: false });
        await until(() => pages.slice(1).every((G) => G.ev("Online.session.room.info().linked")), 15000, "everyone back");
        notes.push("all back");
        await sleep(4000);
      },
    }),
  // Starts on the backup relay; once WebRTC works again the guests should move over to it.
  // The free link server that introduces devices cannot be reached at all: play over the backup relay.
  "no-link-server": () => play("link server down", "shared", { lat: 80, jitter: 20, loss: 0 }, 10000, { signal: { all: true } }),
  // The link server never answers (no error either): after a wait, play over the backup relay.
  "link-server-hangs": () => play("link server never answers", "ffa", { lat: 80, jitter: 20, loss: 0 }, 8000, { signal: { all: true, hang: true } }),
  // Down at the start, back later: everyone moves from the relay to a direct link.
  "link-server-back": () =>
    play("link server comes back", "shared", { lat: 70, jitter: 15, loss: 0 }, 0, {
      signal: { all: true },
      during: async (pages, notes) => {
        await sleep(3000);
        notes.push("before: " + pages.slice(1).map((G) => G.ev("Online.session.room.info().path")).join(" "));
        NET.signal.all = false;
        await until(() => pages.slice(1).every((G) => G.ev("Online.session.room.info().path") === "direct"), 40000, "move to direct links");
        notes.push("after: direct");
        await sleep(3000);
      },
    }),
  // Mid-match the link server goes away and every connection drops for 5 s: guests come back over the relay.
  "link-server-dies": () =>
    play("link server dies mid-match", "shared", ordinary, 0, {
      during: async (pages, notes) => {
        await sleep(3000);
        signalOff(["host", "g1", "g2", "g3"]);
        for (const g of ["g1", "g2", "g3"]) setLink("host", g, { down: true });
        await sleep(5000);
        for (const g of ["g1", "g2", "g3"]) setLink("host", g, { down: false });
        await until(() => pages.slice(1).every((G) => G.ev("Online.session.room.info().linked")), 20000, "everyone back");
        notes.push("back on: " + pages.slice(1).map((G) => G.ev("Online.session.room.info().path")).join(" "));
        await sleep(4000);
      },
    }),
  "relay-upgrade": () =>
    play("relay, then WebRTC comes back", "duel", { lat: 70, jitter: 15, loss: 0 }, 0, {
      blockDirect: true,
      during: async (pages, notes) => {
        await sleep(3000);
        notes.push("before: " + pages[1].ev("Online.session.room.info().path"));
        NET.blockDirect = false;
        await until(() => pages[1].ev("Online.session.room.info().path") === "direct", 25000, "move to WebRTC");
        notes.push("after: direct");
        await sleep(3000);
      },
    }),
  "guest-reload": () =>
    play("a guest reloads", "ffa", ordinary, 0, {
      during: async (pages, notes, code) => {
        await sleep(3000);
        const G = pages[2],
          seat = sess(G).index;
        const saved = tabStore(G.w);
        G.close();
        await sleep(1200);
        notes.push("host alert after the reload: " + pages[0].w.document.getElementById("netAlert").textContent);
        const N = await makePage(file, "g2", { session: saved });
        pages[2] = N;
        click(N.w, "arenaOnlineBtn");
        notes.push("rejoin form: " + N.w.document.getElementById("netPin").value + " / " + N.w.document.getElementById("netStatus").textContent);
        click(N.w, "netJoin");
        await until(() => N.ev("Online.session && Online.session.begun"), 15000, "reloaded guest back in the match");
        notes.push("reloaded guest seat " + (sess(N).index + 1) + ", was " + (seat + 1));
        await sleep(4000);
      },
    }),
  "host-reload": () =>
    play("the host reloads", "ffa", ordinary, 0, {
      during: async (pages, notes) => {
        await sleep(3000);
        const H = pages[0],
          t = sess(H).state.t;
        await sleep(1100); // the host saves once a second
        const saved = tabStore(H.w);
        H.close();
        await sleep(3000);
        notes.push("guest alert while the host is gone: " + pages[1].w.document.getElementById("netAlert").textContent);
        const N = await makePage(file, "host", { session: saved });
        pages[0] = N;
        logHost(N);
        click(N.w, "arenaOnlineBtn");
        const b = N.w.document.getElementById("netResume");
        notes.push("resume button: " + (b && !b.hidden ? b.textContent : "missing"));
        click(N.w, "netResume");
        await until(() => sess(N) && sess(N).state && pages.slice(1).every((G) => G.ev("Online.session.room.info().linked")), 20000, "guests back with the resumed host");
        notes.push("match picked up at tick " + sess(N).state.t + " (left at " + t + ")");
        await sleep(5000);
      },
    }),
};

(async () => {
  const pick = process.argv.slice(2);
  const list = pick.length ? pick : Object.keys(scenarios);
  let bad = 0;
  for (const k of list) {
    let r;
    try {
      r = await scenarios[k]();
    } catch (e) {
      r = { name: k, failed: String(e.stack || e) };
    }
    const fail = r.failed || r.errors.length || r.disagreements.length || (r.hostTicksPerSec !== null && r.hostTicksPerSec < 50) || r.tooBig;
    if (fail) bad++;
    console.log((fail ? "FAIL " : "ok   ") + JSON.stringify(r));
  }
  console.log(bad ? bad + " scenario(s) failed" : "all scenarios passed");
  process.exit(bad ? 1 : 0);
})();
