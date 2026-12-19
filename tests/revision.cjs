/* Audit 2 after Task 17: map revision binding and Restructuring as one transaction, in jsdom.
     1. 06.22/08.06: every door carries its offer (node, revision, layout). A door kept from an earlier position, from before a settle
        it did not expect, or from before a Restructuring is refused; the door rebuilt after it works. Ballot keys carry the revision.
     2. 12.25/12.26: a Restructuring whose changed route fails its check changes nothing and keeps the privilege; one whose later
        re-anchoring fails is undone whole (map, stop list, ballot, every hero's gold and reservations); a good one goes through
   Game time is stepped by the test; rendering is stubbed.
   Run: NODE_PATH=<folder with jsdom and three@0.128.0> node tests/revision.cjs */
"use strict";
const fs = require("fs"), path = require("path");
const { makePage, sleep } = require("./net-lab.cjs");
const file = path.join(__dirname, "..", "index.html");
const html = fs.readFileSync(file, "utf8").replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK");
const checks = [];
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 900))); };
(async () => {
  const p = await makePage(file, "rev", { html });
  await sleep(200);
  const J = (c) => JSON.parse(p.ev("JSON.stringify((() => {" + c + "})())"));

  /* 1. doors carry their offer */
  const a = J(`const o = {}; localStorage.setItem('bbi_route', 'map'); META.wins = 4; startGame(1); while (g.ui === 'pick') choose(0); g.trans = 0;
    const R = g.route, cm0 = R.cm, hub = g.doors.filter(d => d.kind === 'stop');
    o.offer = hub.map(d => d.from); o.run = { at: cm0.run.at, rev: cm0.run.rev, cur: cm0.run.cur, sig: cm0.map.sig };
    o.key0 = voteRev(g.doors);
    // the start hub's doors are offered for the revision after nothing: the run has not chosen yet
    o.startRev = hub.every(d => d.from.at === cm0.run.at && d.from.rev === cm0.run.rev && d.from.sig === cm0.map.sig);
    // a forged older revision at the right place is refused (the map never re-reads a door against the current revision)
    const d0 = hub[0], d1 = hub[1];
    o.oldRev = enterStop(d0.stop, Object.assign({}, d0.from, { rev: d0.from.rev - 1 })) === false && g.route.cm.run.cur === null;
    o.oldSig = enterStop(d0.stop, Object.assign({}, d0.from, { sig: 'not-this-map' })) === false && g.route.cm.run.cur === null;
    o.enter = enterStop(d0.stop, d0.from) === true; g.trans = 0;
    // doors built while a stop is still being played expect the revision after it settles
    const mid = mapFrom(); o.mid = mid.at === g.route.cm.run.cur && mid.rev === g.route.cm.run.rev + 1;
    o.early = (() => { const nx = routeNext()[0]; return enterStop(nx, mid) === false; })();   // before the settle: the stop is not finished
    stopSettle(true);
    o.afterSettle = (() => { const nx = routeNext()[0]; const ok = enterStop(nx, mid) === true; g.trans = 0; return ok; })();
    // a door kept from the start hub is refused now (an earlier position and revision)
    stopSettle(true);
    o.stale = enterStop(d1.stop, d1.from) === false;
    return o;`);
  check("hub doors carry their offer: the node, the run revision and the map's layout", a.startRev && a.offer.length >= 2, a);
  check("a door with an older revision or another layout is refused at the right place", a.oldRev && a.oldSig, a);
  check("a door offered while a stop is played expects the revision after it settles, and is accepted once it has", a.enter && a.mid && a.early && a.afterSettle, a);
  check("a door kept from an earlier position is refused", a.stale, a);
  check("a ballot key carries the doors' revision", /^#n[\d.]+@\d+:/.test(a.key0), a.key0);

  /* 2. Restructuring: a door from before it is refused; a broken change is undone whole */
  const b = J(`const o = {}; localStorage.setItem('bbi_route', 'map');
    let R = null; for (let seed = 1; seed < 80; seed++) { R = CampaignMap.forGame({ runId: 'rv' + seed, seed, wins: 4 }); if (R.cm.map.extras.lounge) break; }
    routeRun(1, R); while (g.ui === 'pick') choose(0); g.trans = 0;
    const M0 = g.route.cm.map, Lid = M0.extras.lounge;
    rlSet(RndLounge.grantPass(rl(), 'test').s);
    const way = [Lid]; while (way[0] !== M0.start) way.unshift(Object.keys(M0.nodes).find(id => M0.nodes[id].next.indexOf(way[0]) >= 0));
    for (const id of way.slice(1)) { const i = g.route.stops.findIndex(S => S.id === id); stopSettle(true); enterStop(i, mapFrom()); g.trans = 0; g.ui = null; }
    o.here = curStop().id === Lid && g.stage === 'lounge';
    const opts = loungeOptions(); o.opts = opts.length;
    if (!opts.length) return o;
    o.opened = openLounge();
    const before = () => ({ nodes: JSON.stringify(g.route.cm.map.nodes), sig: g.route.cm.map.sig, stops: JSON.stringify(g.route.stops), gold: g.gold, rsv: JSON.stringify(svc().rsv || []), priv: JSON.stringify(rl()) });
    // (a) the changed route fails its check: nothing changes and the privilege stays
    const s0 = before(), rc = routeCheck; routeCheck = R => R === g.route ? rc(R) : 'forced';
    o.refused = loungeRestructure(opts[0]) === false; routeCheck = rc;
    const s1 = before(); o.untouched = JSON.stringify(s0) === JSON.stringify(s1); o.msgA = g.lng.msg;
    // (b) a later system fails while re-anchoring: map, stops, ballot, gold and reservations go back as they were
    g.vote = { key: 'h-pending', s: null, arm: {}, n: 2, vs: [] };
    const doorBefore = g.doors.find(d => d.kind === 'stop');
    ROUTE_AFTER.push(() => { g.gold += 999; svcSet(Object.assign({}, svc(), { rsv: [{ t: 'charm', id: 'x', price: 5, from: 'zz' }] })); throw new Error('test failure'); });
    o.undone = loungeRestructure(opts[0]) === false; ROUTE_AFTER.pop();
    const s2 = before(); o.restored = JSON.stringify(s0) === JSON.stringify(s2); o.voteBack = g.vote && g.vote.key === 'h-pending'; o.msgB = g.lng.msg;
    o.doorStillGood = !!doorBefore && doorBefore.from.sig === g.route.cm.map.sig;
    g.vote = null;
    // (c) a good change goes through; a door kept from before it is refused and the rebuilt door works
    const oldDoor = g.doors.find(d => d.kind === 'stop'), keyOld = voteRev(g.doors);
    o.applied = loungeRestructure(opts[0]) === true;
    o.changed = g.route.cm.map.sig !== s0.sig && routeCheck(g.route) === '';
    o.privUsed = JSON.stringify(rl()) !== s0.priv;
    const newDoor = g.doors.find(d => d.kind === 'stop');
    o.newOffer = !!newDoor && newDoor.from.sig === g.route.cm.map.sig;
    o.keyMoved = voteRev(g.doors) !== keyOld;
    leaveLounge(); stopSettle(true);
    o.oldRefused = enterStop(oldDoor.stop, oldDoor.from) === false && g.route.cm.run.cur === null;
    o.newWorks = enterStop(newDoor.stop, newDoor.from) === true;
    return o;`);
  check("the run reaches a Lounge with Restructuring options", b.here && b.opened && b.opts >= 1, b);
  check("a change whose route fails its check changes nothing, and the privilege stays", b.refused && b.untouched && /not made/.test(b.msgA), b);
  check("a change whose re-anchoring fails is undone whole: map, stop list, ballot, gold and reservations", b.undone && b.restored && b.voteBack && b.doorStillGood && /not made/.test(b.msgB), b);
  check("a good change goes through and uses the privilege", b.applied && b.changed && b.privUsed, b);
  check("after a Restructuring the doors carry the new layout, the ballot key moves, an old door is refused and the new one works", b.newOffer && b.keyMoved && b.oldRefused && b.newWorks, b);
  check("no page errors", !p.errors.length, p.errors.slice(0, 3));
  p.close();
  const bad = checks.filter((c) => !c).length;
  console.log(bad ? bad + " FAILED" : "ALL OK");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
