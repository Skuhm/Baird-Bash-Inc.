// Testing 1 Round 5: positive and negative controls for the simulated network's configuration (tests/net-lab.cjs).
// The Round 4 retest found tests calling setLink(profile) with one argument: the profile was stored under "[object Object]|" and every
// real link stayed on the default (40 ms, 8 ms jitter, no loss), so named network conditions silently did not apply. These controls
// need no game page: they drive a pair of the simulator's own channels between two labels (probeLink) and read its counters.
//   positive  each of the four Duel conditions set on a pair: read back exactly; an unreliable channel's delays lie inside the
//             condition's range and its losses match the set rate; a reliable channel delivers everything in order, losses counted
//             (delayed, as a real reliable channel resends) only where loss is set; the link's own counters agree with the global one;
//             useProfile accepts the profile on real labels
//   negative  the old one-argument call, a missing or repeated label, a non-object, unknown option names and out-of-range values are
//             refused with an error; a pair that was not configured reads as the default and is reported as unconfigured once it
//             carries traffic; a different profile on the pair fails verification; useProfile refuses a profile it cannot verify
//   history   (Round 6, BBI-Testing-1-Round-5-Retest.md "OPEN diagnostic limitation if configured late") messages are counted against
//             the link as it was when they were sent: eight probe messages before a pair is configured, then a 1 ms, zero-jitter,
//             zero-loss profile and report() with no further traffic: the report fails and keeps the eight default sends (the old lab
//             returned ok true); more traffic under the profile does not clear them; positive controls: a profile installed first, a
//             declared transition (a second useProfile: each report judges its own window, the earlier profile's traffic is listed, not
//             counted against the later one), a cut and restored link (listed as a cut); negative: a link changed to other values by
//             setLink during a profile without a new useProfile; and the drawn delays checked against the profile's range.
// B_NETLAB=<path> runs the controls against another net-lab.cjs (85da3a9's: the negative controls fail there, the old call passes silently;
// 474f7d7's: the history controls fail there).
// Run: NODE_PATH=<jsdom, three@0.128.0> node tests/net-config.cjs
"use strict";
const path = require("path");
const N = require(process.env.B_NETLAB ? path.resolve(process.env.B_NETLAB) : "./net-lab.cjs");
const results = [];
const check = (name, ok, info) => { results.push(!!ok); console.log((ok ? "ok   " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 700))); };
const throws = (fn) => { try { fn(); return null; } catch (e) { return e.message || String(e); } };
const COND = { minimum: { lat: 1, jitter: 0, loss: 0 }, normal: { lat: 60, jitter: 12, loss: 0.02 }, jitter: { lat: 80, jitter: 60, loss: 0 }, loss: { lat: 40, jitter: 8, loss: 0.1 } };

(async () => {
  const need = ["useProfile", "verifyLinks", "links", "linkStats", "unconfigured", "probeLink"].filter((k) => typeof N[k] !== "function");
  if (need.length) {
    /* an older net-lab.cjs: only the first control can run */
    const k0 = [...N.NET.links.keys()], e0 = throws(() => N.setLink({ lat: 40, jitter: 8, loss: 0.1 }));
    check("the old one-argument call setLink(profile) is refused", !!e0, { error: e0, stored: [...N.NET.links.keys()].filter((k) => !k0.includes(k)), hostGuest: N.link("host", "guest") });
    check("this net-lab.cjs can verify and measure its links", false, { missing: need });
    console.log("done: " + results.filter(Boolean).length + " passed, " + results.filter((x) => !x).length + " failed (" + (process.env.B_NETLAB || "net-lab.cjs") + ")");
    process.exit(1);
  }
  /* ---------------- negative: wrong calls never configure silently ---------------- */
  const before = JSON.stringify([...N.NET.links.entries()]);
  const e1 = throws(() => N.setLink({ lat: 40, jitter: 8, loss: 0.1 }));
  check("the old one-argument call setLink(profile) is refused" + (e1 ? " (" + e1.slice(0, 80) + "...)" : ""), !!e1 && JSON.stringify([...N.NET.links.entries()]) === before, { error: e1, links: [...N.NET.links.entries()] });
  check("the default link stays as it was after the refused call", N.link("host", "guest").lat === 40 && N.link("host", "guest").loss === 0 && !N.NET.links.has("[object Object]|"), N.link("host", "guest"));
  for (const [name, fn] of [["setLink(label, profile) with one label", () => N.setLink("A", { lat: 60 })], ["the same label twice", () => N.setLink("A", "A", { lat: 60 })],
    ["an empty label", () => N.setLink("", "B", { lat: 60 })], ["no options", () => N.setLink("A", "B")], ["options as an array", () => N.setLink("A", "B", [60])],
    ["an unknown option name (latency)", () => N.setLink("A", "B", { latency: 60 })], ["a loss of 2", () => N.setLink("A", "B", { loss: 2 })], ["a negative lag", () => N.setLink("A", "B", { lat: -1 })],
    ["a jitter that is not a number", () => N.setLink("A", "B", { jitter: "12" })], ["down as a string", () => N.setLink("A", "B", { down: "yes" })]])
    check("a wrong link call is refused: " + name, !!throws(fn), null);
  check("no refused call configured a link", !N.NET.links.has("A|B") && !N.NET.links.has("A|A"), [...N.NET.links.keys()]);
  /* an unconfigured pair: the default, and reported once it carries traffic */
  N.setLink("A", "B", COND.normal);
  const v1 = N.verifyLinks(["A", "C"], COND.normal);
  check("a pair that was not configured fails verification (it runs on the default)", !v1.ok && v1.bad.some((b) => b.pair === "A|C" && !b.configured), v1);
  await N.probeLink("A", "C", 20, false);
  check("a pair that was not configured is reported as unconfigured once it carries traffic", N.unconfigured().includes("A|C"), N.unconfigured());
  delete N.NET.stats.by["A|C"];   /* that probe's traffic was the control; later reports must see only configured links */
  N.setLink("A", "B", COND.loss);
  check("a different profile on the pair fails verification", !N.verifyLinks(["A", "B"], COND.normal).ok && N.verifyLinks(["A", "B"], COND.loss).ok, N.links(["A", "B"]));
  check("useProfile refuses a profile it cannot verify (one label is no link)", !!throws(() => N.useProfile(["solo"], COND.normal)), null);
  N.setLink("A", "B", { down: true });
  check("a cut link fails verification", !N.verifyLinks(["A", "B"], COND.loss).ok, N.links(["A", "B"]));
  N.setLink("A", "B", { down: false });
  check("a link back up passes verification with its profile", N.verifyLinks(["A", "B"], COND.loss).ok, N.links(["A", "B"]));

  /* ---------------- positive: each Duel condition does what it says ---------------- */
  for (const [c, P] of Object.entries(COND)) {
    const L = ["P-" + c, "Q-" + c];
    const eff = N.useProfile(L, P, c);
    check(c + ": read back exactly on the pair " + eff.links[0].pair, N.verifyLinks(L, P).ok && eff.links[0].lat === P.lat && eff.links[0].jitter === P.jitter && eff.links[0].loss === P.loss, eff.links);
    const n = 3000, lo = Math.max(1, P.lat - P.jitter), hi = Math.max(1, P.lat + P.jitter);
    const g0 = N.NET.stats.lost, u = await N.probeLink(L[0], L[1], n, false), st = N.linkStats(L)[eff.links[0].pair];
    const sd = Math.sqrt(Math.max(P.loss * (1 - P.loss), 1e-9) / n), rate = u.lost / n;
    /* arrival times run on the event loop: the n sends take one turn of it (sendMs), so a message can arrive that much after its drawn
       delay, never before it */
    check(c + ": unreliable channel, " + n + " messages: delays drawn " + st.min.toFixed(1) + " to " + st.max.toFixed(1) + " ms (set " + lo + " to " + hi + "), seen on arrival " + u.min + " to " + u.max + " ms (sends took " + u.sendMs + " ms)",
      st.min >= lo - 1e-9 && st.max <= hi + 1e-9 && u.min >= Math.floor(lo) - 1 && u.max <= hi + u.sendMs + 25, { st, u });
    check(c + ": unreliable channel losses " + u.lost + " of " + n + " (" + (rate * 100).toFixed(2) + " %, set " + P.loss * 100 + " %), counted on the link and globally alike, lost messages never arrive",
      (P.loss === 0 ? u.lost === 0 : Math.abs(rate - P.loss) <= 5 * sd) && u.linkLost === u.lost && N.NET.stats.lost - g0 === u.lost && u.arrived === n - u.lost, u);
    const r = await N.probeLink(L[0], L[1], 400, true);
    check(c + ": reliable channel, 400 messages: all arrive, in order, " + r.lost + " simulated losses delivered late (as a resend)",
      r.arrived === 400 && r.inOrder && (P.loss === 0 ? r.lost === 0 : r.lost > 0) && r.linkLost === r.lost, r);
    check(c + ": the profile's report finds it in force on every link the probe used", eff.report().ok, eff.report());
  }
  /* ---------------- history (Round 6): traffic is judged by the link it was sent on ---------------- */
  {
    /* the retest's sequence, verbatim: eight sends before the pair is configured, then a late profile, report() with no more traffic */
    const pre = await N.probeLink("H1", "H2", 8, false);
    const u0 = N.unconfigured();
    check("history: eight probe sends on a pair that was never configured are recorded as default traffic (" + pre.linkSent + " sent, delays " + pre.min + " to " + pre.max + " ms)", pre.linkSent === 8 && u0.includes("H1|H2"), { pre, u0 });
    const late = N.useProfile(["H1", "H2"], COND.minimum, "late"), r1 = late.report();
    check("history: a profile installed after that traffic does not certify it: report() with no further traffic fails and keeps the eight default sends",
      r1.ok === false && N.unconfigured().includes("H1|H2") && (r1.unconfiguredTraffic || []).some((x) => x.pair === "H1|H2" && x.sent === 8) && r1.own && r1.own.sent === 0, r1);
    await N.probeLink("H1", "H2", 8, false);
    const r2 = late.report();
    check("history: eight more sends under the profile are its own (" + (r2.own && r2.own.sent) + " sent, delays " + (r2.own && r2.own.min) + " to " + (r2.own && r2.own.max) + " ms), and the earlier default sends still fail the report",
      r2.ok === false && r2.own && r2.own.sent === 8 && r2.own.min === 1 && r2.own.max === 1 && (r2.unconfiguredTraffic || []).some((x) => x.sent === 8), r2);
    const h = typeof N.history === "function" ? N.history("H1", "H2") : null;
    check("history: the pair's record shows the default segment (8 sent) before the profile's segment (8 sent)", !!h && h.length === 2 && h[0].by === "default" && h[0].sent === 8 && h[1].by === "profile" && h[1].profile === "late" && h[1].sent === 8, h);
  }
  {
    /* positive: the profile first, then the traffic */
    const p = N.useProfile(["I1", "I2"], COND.normal, "first"); await N.probeLink("I1", "I2", 300, false); const r = p.report();
    check("history: a profile installed before any traffic: report() passes, " + (r.own || {}).sent + " sends of its own, delays " + ((r.own || {}).min && (r.own || {}).min.toFixed(1)) + " to " + ((r.own || {}).max && (r.own || {}).max.toFixed(1)) + " ms inside " + JSON.stringify(r.range),
      r.ok === true && (r.own || {}).sent === 300 && (r.unconfigured || []).length === 0 && r.delayOk && r.lossOk, r);
  }
  {
    /* a declared transition: profile A, traffic; profile B (a second useProfile), traffic. Each report judges its own window */
    const a = N.useProfile(["J1", "J2"], COND.minimum, "phase A"); await N.probeLink("J1", "J2", 50, false);
    const b = N.useProfile(["J1", "J2"], COND.jitter, "phase B"); await N.probeLink("J1", "J2", 200, false);
    const ra = a.report(), rb = b.report();
    check("history: a declared transition (a second useProfile on the pair): the later profile's report passes, lists the earlier profile's 50 sends as before its window and counts only its own 200",
      rb.ok === true && (rb.own || {}).sent === 200 && (rb.before || []).some((x) => x.profile === "phase A" && x.sent === 50) && (rb.undeclared || []).length === 0, rb);
    check("history: the earlier profile's report judges its closed window alone: its 50 sends, delays 1 ms, no fault",
      ra.ok === true && ra.open === false && (ra.own || {}).sent === 50 && (ra.own || {}).min === 1 && (ra.own || {}).max === 1, ra);
  }
  {
    /* a cut: the link goes down and comes back by setLink during the profile */
    const p = N.useProfile(["K1", "K2"], COND.loss, "steady"); await N.probeLink("K1", "K2", 100, false);
    N.setLink("K1", "K2", { down: true }); await N.probeLink("K1", "K2", 20, false); N.setLink("K1", "K2", { down: false }); await N.probeLink("K1", "K2", 100, false);
    const r = p.report();
    check("history: a link cut and restored during the profile is listed as a cut and does not fail it (" + (r.own || {}).sent + " sends of its own around the cut, " + (r.cuts || []).length + " cut segment)",
      r.ok === true && (r.cuts || []).length === 1 && (r.own || {}).sent === 200 && (r.undeclared || []).length === 0, r);
  }
  {
    /* negative: an undeclared change of values during the profile */
    const p = N.useProfile(["M1", "M2"], COND.minimum, "minimum"); await N.probeLink("M1", "M2", 20, false);
    N.setLink("M1", "M2", { lat: 90 }); await N.probeLink("M1", "M2", 20, false);
    const r = p.report();
    check("history: a link set to other values during the profile without a new useProfile fails the report (an undeclared change, its 20 sends listed)",
      r.ok === false && (r.undeclared || []).some((x) => x.pair === "M1|M2" && x.sent === 20 && x.cfg.lat === 90), r);
  }
  {
    /* negative: delays outside the profile's range would fail it (the profile on record says 1 ms, the link was really slower) */
    const p = N.useProfile(["Q1", "Q2"], COND.minimum, "minimum"); 
    N.NET.links.set("Q1|Q2", Object.assign({}, N.link("Q1", "Q2"), { lat: 40, jitter: 8 }));   /* test aid: the link changed behind the record's back */
    await N.probeLink("Q1", "Q2", 30, false);
    const r = p.report();
    check("history: drawn delays outside the profile's range fail the report (" + (r.own && (r.own || {}).min && (r.own || {}).min.toFixed(1)) + " to " + (r.own && (r.own || {}).max && (r.own || {}).max.toFixed(1)) + " ms against " + JSON.stringify(r.range) + ")", r.ok === false && r.delayOk === false, r);
  }
  const bad = results.filter((x) => !x).length;
  console.log("done: " + (results.length - bad) + " passed, " + bad + " failed" + (process.env.B_NETLAB ? " (" + process.env.B_NETLAB + ")" : ""));
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log("FAILED threw " + (e && e.stack)); process.exit(1); });
