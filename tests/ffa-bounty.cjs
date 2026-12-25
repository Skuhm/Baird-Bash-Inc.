// FFA has one resident per world. A short visit may settle in the same batch
// as the match result, before the traveller ever displays the rival world.
"use strict";
const assert = require("node:assert/strict");
const { J } = require("./mw-lab.cjs");

// Extend only the existing test transfer recorder. A replay overwrites the
// same key. Keep the live mark at spawn even when the target falls immediately.
function watch(P) {
  P.ev(`(() => {
    const rs = window.__RS, transfers = rs.xfer || (rs.xfer = new Map());
    const set = transfers.set;
    transfers.set = function (key, row) {
      if (row.ph === "arrive" && row.kind === "v") {
        const hero = g.ps.find(p => p.seat === row.seat);
        row = { ...row, mark: hero?.mwG, ticket: hero?.mwT };
      }
      return set.call(this, key, row);
    };
    return true;
  })()`);
}

function capture(P, from, hunter, target) {
  return J(P, `({
    client: RS.me, ok: MW.ok, win: MW.res?.win, at: MW.res?.at,
    desync: RS.desync | 0, error: RS.err || "",
    events: MW.ev.filter(e => e.f >= ${from} && e.f < MW.ok &&
      ((e.t === "a" && e.s === ${hunter}) || (e.t === "x" && e.s === ${target}))),
    transfers: RS.T.xfer().filter(x => x.seat === ${hunter} && x.f >= ${from} && x.f < MW.ok)
      .map(({f,ph,kind,from,to,bag,ticket,mark}) => ({f,ph,kind,from,to,bag,ticket,mark}))
  })`);
}

// Replays may leave discarded predictions. Match only exact transfer keys
// anchored by settled events. A transfer alone cannot prove acceptance.
function transfer(row, f, ph, kind, from, to, bag) {
  const hit = row.transfers.filter(x => x.f === f && x.ph === ph &&
    x.kind === kind && x.from === from && x.to === to);
  assert.equal(hit.length, 1, "missing or duplicate " + ph + " at " + f);
  assert.equal(hit[0].bag, bag.join(""), "incorrect inventory at " + f);
  return hit[0];
}

function inventory(request) {
  const after = request.before.slice();
  assert.ok(after[1] > 0, "no Bounty Notice");
  after[1]--;
  return after;
}

function verifyEntry(rows, request) {
  const { hunter, target, before, button, from, clients } = request;
  assert.equal(button, "V," + target + "," + (1 + 4 * (target + 1)), "wrong requested mark");
  assert.equal(rows.length, clients);
  assert.deepEqual(rows.map(r => r.client).sort(), Array.from({length: clients}, (_, i) => i));
  const after = inventory(request);
  let frame;
  for (const row of rows) {
    const { events, at } = row;
    assert.equal(row.desync, 0);
    assert.equal(row.error, "");
    assert.equal(row.win, hunter, "wrong winner");
    const entry = events.filter(e => e.t === "a" && e.w !== hunter);
    assert.equal(entry.length, 1, "expected exactly one Bounty arrival");
    const f = entry[0].f;
    assert.ok(f > from && at >= f && at < row.ok, "entry and elimination must settle after request");
    assert.deepEqual(entry[0], { f, w: target, t: "a", s: hunter, k: 1 });
    assert.deepEqual(events.filter(e => e.t === "x"), [{ f: at, w: target, t: "x", s: target, k: -1 }]);
    if (frame === undefined) frame = f;
    assert.equal(f, frame, "clients disagree on entry step");
    assert.equal(at, rows[0].at, "clients disagree on elimination step");
    transfer(row, f-1, "send", "v", hunter, target, before);
    const arrival = transfer(row, f, "arrive", "v", hunter, target, after);
    assert.equal(arrival.ticket, 1, "wrong ticket on arrival");
    assert.equal(arrival.mark, target, "wrong live mark");
  }
}

function verifyReturn(rows, request) {
  const { hunter, target } = request, after = inventory(request);
  assert.equal(rows.length, request.clients);
  for (const row of rows) {
    const home = row.at + 1;
    transfer(row, row.at, "send", "h", target, hunter, after);
    assert.ok(home < row.ok, "return must settle on client " + row.client +
      " (expected step " + home + ", exclusive cutoff " + row.ok + ")");
    assert.deepEqual(row.events.filter(e => e.t === "a" && e.w === hunter),
      [{ f: home, w: hunter, t: "a", s: hunter, k: -1 }], "missing or duplicate return");
    transfer(row, home, "arrive", "h", target, hunter, after);
  }
}

module.exports = { watch, capture, verifyEntry, verifyReturn };
