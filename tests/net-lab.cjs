// Network lab for online PvP: boots full copies of index.html in jsdom and joins them through a
// simulated internet. Each pair of peers gets its own latency, jitter and loss. Reliable channels
// keep order (a lost packet holds up the ones behind it, as on a real reliable channel), and
// unreliable channels drop and reorder. Links can be cut to test reconnection.
// Needs jsdom and three@0.128.0. Point NODE_PATH at a node_modules folder that has them.
"use strict";
const fs = require("fs"),
  path = require("path");
const { JSDOM, ResourceLoader, VirtualConsole } = require("jsdom");
const THREE_SRC = fs.readFileSync(require.resolve("three/build/three.min.js"), "utf8");
const STUB = `
THREE.WebGLRenderer = function(){ this.domElement = document.createElement('canvas');
  this.setSize=function(w,h){this.domElement.width=w;this.domElement.height=h};
  this.setPixelRatio=function(){}; this.getPixelRatio=function(){return 1};
  this.setClearColor=function(){}; this.dispose=function(){}; this.shadowMap={};
  this.render=function(s){ window.__renders=(window.__renders||0)+1; };
  this.getContext=function(){return {}}; this.capabilities={}; this.info={render:{}} };
`;
class Loader extends ResourceLoader {
  fetch(url) {
    return Promise.resolve(Buffer.from(/three(\.min)?\.js/.test(url) ? THREE_SRC + "\n" + STUB : ""));
  }
}

/* ---------------- simulated internet ---------------- */
const NET = {
  peers: new Map(),
  seq: 0,
  links: new Map(), // "a|b" (sorted labels) -> {lat, jitter, loss, down}
  base: { lat: 40, jitter: 8, loss: 0 },
  stats: { rel: { n: 0, bytes: 0, max: 0 }, fast: { n: 0, bytes: 0, max: 0 }, tooBig: 0, lost: 0 },
  blockDirect: false,
  // the link server (0.peerjs.com): all = nobody reaches it, down = labels that cannot, hang = it never answers instead of failing
  signal: { all: false, down: new Set(), hang: false },
};
const sigDown = (l) => NET.signal.all || NET.signal.down.has(l);
// the link server goes away for these labels in the middle of things: their peers drop off it and cannot get back on
function signalOff(labels) {
  for (const l of labels) NET.signal.down.add(l);
  for (const p of NET.peers.values())
    if (labels.includes(p.label) && !p.destroyed && !p.disconnected) {
      p.disconnected = true;
      p._emit("disconnected", p.id);
    }
}
const key = (a, b) => [a, b].sort().join("|");
function link(a, b) {
  return NET.links.get(key(a, b)) || NET.base;
}
/* Testing 1 Round 5: a link is set between two peer labels, setLink(a, b, options). The Round 4 retest found tests calling
   setLink(profile) with one argument: that stored the profile under the key "[object Object]|" and every real link kept the default
   40 ms, 8 ms jitter and no loss, so named network conditions were never applied. setLink now refuses anything but two different
   labels and an options object of known keys and sane values, so a wrong call stops the test instead of silently passing */
const LINK_KEYS = ["lat", "jitter", "loss", "down"];
function setLink(a, b, o) {
  if (typeof a !== "string" || !a || typeof b !== "string" || !b || a === b)
    throw TypeError("setLink(a, b, options) needs two different peer labels, got " + JSON.stringify([a, b]) +
      (a && typeof a === "object" ? " (a profile object as the first argument configures no link: use setLink(a, b, profile) or profile(labels, profile))" : ""));
  if (!o || typeof o !== "object" || Array.isArray(o)) throw TypeError("setLink(" + a + ", " + b + ", options): options must be an object, got " + JSON.stringify(o));
  for (const k of Object.keys(o)) if (!LINK_KEYS.includes(k)) throw TypeError("setLink: unknown link option " + JSON.stringify(k) + " (known: " + LINK_KEYS.join(", ") + ")");
  if ("lat" in o && !(Number.isFinite(o.lat) && o.lat >= 0)) throw TypeError("setLink: lat must be a number of ms >= 0, got " + o.lat);
  if ("jitter" in o && !(Number.isFinite(o.jitter) && o.jitter >= 0)) throw TypeError("setLink: jitter must be a number of ms >= 0, got " + o.jitter);
  if ("loss" in o && !(Number.isFinite(o.loss) && o.loss >= 0 && o.loss <= 1)) throw TypeError("setLink: loss must be a fraction from 0 to 1, got " + o.loss);
  if ("down" in o && typeof o.down !== "boolean") throw TypeError("setLink: down must be true or false, got " + o.down);
  NET.links.set(key(a, b), Object.assign({}, link(a, b), o));
  segment(key(a, b), link(a, b));
  return link(a, b);
}
/* Testing 1 Round 6 (BBI-Testing-1-Round-5-Retest.md, "OPEN diagnostic limitation if configured late"): each message is counted against
   the link's configuration at the moment it is sent, not at the moment a report is asked for. Every pair keeps a history of segments:
   a segment starts each time the pair's link is set (its effective lat, jitter, loss and down, and the profile that set it, if any), and
   a pair that carries traffic before it was ever set gets a first segment marked default. Messages are counted in the segment in force
   when they are sent, so configuring a pair later can never turn its earlier default traffic into configured traffic. */
NET.hist = new Map();
NET.t0 = Date.now();
let PROFILE_CTX = null, PROFILE_ID = 0;
function segment(k, cfg) {
  const h = NET.hist.get(k) || (NET.hist.set(k, []), NET.hist.get(k));
  const s = { i: h.length, at: Date.now() - NET.t0, cfg: cfg ? { lat: cfg.lat, jitter: cfg.jitter, loss: cfg.loss, down: !!cfg.down } : null,
    by: !cfg ? "default" : PROFILE_CTX ? "profile" : "setLink", profile: PROFILE_CTX ? PROFILE_CTX.name : null, handle: PROFILE_CTX ? PROFILE_CTX.id : null,
    sent: 0, lost: 0, relay: 0, n: 0, min: null, max: null, sum: 0 };
  h.push(s);
  return s;
}
const current = (k) => { const h = NET.hist.get(k); return h && h.length ? h[h.length - 1] : segment(k, null); };
/* every pair of these labels gets the profile; returns the effective links */
function profile(labels, o) {
  for (let i = 0; i < labels.length; i++) for (let j = i + 1; j < labels.length; j++) setLink(labels[i], labels[j], o);
  return links(labels);
}
/* the effective link of every pair of these labels, and whether it was configured or is the default */
function links(labels) {
  const out = [];
  for (let i = 0; i < labels.length; i++) for (let j = i + 1; j < labels.length; j++) {
    const k = key(labels[i], labels[j]), L = link(labels[i], labels[j]);
    out.push({ pair: k, lat: L.lat, jitter: L.jitter, loss: L.loss, down: !!L.down, configured: NET.links.has(k) });
  }
  return out;
}
/* the profile is in force on every pair of these labels (configured, same latency, jitter and loss, not cut) */
function verifyLinks(labels, o) {
  const bad = links(labels).filter((L) => !L.configured || L.down || L.lat !== o.lat || L.jitter !== o.jitter || L.loss !== o.loss);
  return { ok: bad.length === 0 && labels.length > 1, links: links(labels), bad };
}
/* per link (sorted label pair): messages sent, simulated losses, and the drawn one-way delay of the messages that were not lost */
NET.stats.by = {};
function traffic(a, b, d, lost, relay) {
  const k = key(a, b), s = NET.stats.by[k] || (NET.stats.by[k] = { sent: 0, lost: 0, relay: 0, n: 0, min: null, max: null, sum: 0 });
  for (const c of [s, current(k)]) {   /* Round 6: the pair's totals, and the segment in force now */
    c.sent++;
    if (relay) { c.relay++; continue; }
    if (lost) { c.lost++; continue; }
    c.n++; c.sum += d; c.min = c.min === null ? d : Math.min(c.min, d); c.max = c.max === null ? d : Math.max(c.max, d);
  }
}
/* a copy of the per-link counters (all links, or these labels' pairs) */
function linkStats(labels) {
  const o = {};
  for (const [k, v] of Object.entries(NET.stats.by)) if (!labels || links(labels).some((L) => L.pair === k)) o[k] = Object.assign({}, v, { mean: v.n ? Math.round((v.sum / v.n) * 100) / 100 : null });
  return o;
}
/* links that carried traffic without being configured (they ran on the default). Round 6: read from the history, so traffic sent
   before a pair was configured stays reported after it is (it used to drop out the moment the pair was set) */
const unconfigured = () => [...NET.hist.entries()].filter(([k, h]) => h.some((x) => x.by === "default" && x.sent > 0)).map(([k]) => k);
const oneWay = (L) => Math.max(1, L.lat + (Math.random() * 2 - 1) * L.jitter);
/* Testing 1 Round 5: delivery in send order on an ordered link. Each message used to get its own timer for the link's running tail
   time; timers for the same moment set from different turns of the event loop can fire out of order, so under jitter a "reliable,
   ordered" channel delivered about one message in seven out of order (80 +-60 ms: 216 of 1500), which a real reliable channel never
   does. Now an ordered link keeps a queue in send order and one timer for its head: a message is handed over at its time, never
   before the ones sent ahead of it. Unordered channels keep their own timer per message (they may reorder, as before) */
const OQ = new WeakMap();
function inOrder(owner, at, fn) {
  let q = OQ.get(owner);
  if (!q) { q = { list: [], t: null }; OQ.set(owner, q); }
  q.list.push([at, fn]);
  const pump = () => {
    q.t = null;
    while (q.list.length && q.list[0][0] <= Date.now() + 0.5) { const [, f] = q.list.shift(); try { f(); } catch (e) { setTimeout(() => { throw e; }, 0); } }   /* the receiver's own error surfaces as before (uncaught), the queue goes on */
    if (q.list.length) q.t = setTimeout(pump, Math.max(0, q.list[0][0] - Date.now()));
  };
  if (!q.t) q.t = setTimeout(pump, Math.max(0, q.list[0][0] - Date.now()));
}
function count(lane, n) {
  const s = NET.stats[lane];
  s.n++;
  s.bytes += n;
  s.max = Math.max(s.max, n);
}

// One RTCPeerConnection pair. Channels on it share the link's conditions.
class PcEnd {
  constructor(owner, remoteLabel) {
    this.owner = owner;
    this.remoteLabel = remoteLabel;
    this.other = null;
    this.neg = new Map();
    this.closed = false;
  }
  createDataChannel(label, o = {}) {
    const ch = new MockChannel(this, label, o);
    if (o.negotiated) {
      this.neg.set(o.id, ch);
      const twin = this.other && this.other.neg.get(o.id);
      if (twin) pair(ch, twin);
    }
    return ch;
  }
  async getStats() {
    const m = new Map();
    m.set("t", { type: "transport", selectedCandidatePairId: "cp" });
    m.set("cp", { type: "candidate-pair", id: "cp", localCandidateId: "l", remoteCandidateId: "r", state: "succeeded", currentRoundTripTime: (2 * link(this.owner.label, this.remoteLabel).lat) / 1000 });
    m.set("l", { type: "local-candidate", id: "l", candidateType: NET.turn ? "relay" : "host" });
    m.set("r", { type: "remote-candidate", id: "r", candidateType: "srflx" });
    return m;
  }
  close() {
    this.closed = true;
    for (const ch of this.neg.values()) ch.close();
  }
}
function pair(a, b) {
  a.twin = b;
  b.twin = a;
  const go = () => {
    for (const ch of [a, b])
      if (ch.readyState === "connecting") {
        ch.readyState = "open";
        ch.onopen && ch.onopen();
      }
  };
  setTimeout(go, 5);
}
class MockChannel {
  constructor(pc, label, o) {
    this.pc = pc;
    this.label = label;
    this.reliable = o.maxRetransmits === undefined && o.maxPacketLifeTime === undefined;
    this.ordered = o.ordered !== false;
    this.readyState = "connecting";
    this.twin = null;
    this.tail = 0;
    this.bufferedAmount = 0;
  }
  send(data) {
    if (this.readyState !== "open") throw Error("InvalidStateError");
    const txt = typeof data === "string" ? data : String(data);
    count(this.reliable ? "rel" : "fast", Buffer.byteLength(txt));
    const L = link(this.pc.owner.label, this.pc.remoteLabel),
      to = this.twin;
    if (L.down) return;
    let t = oneWay(L);
    const lost = Math.random() < L.loss;
    traffic(this.pc.owner.label, this.pc.remoteLabel, t, lost);
    if (lost) {
      NET.stats.lost++;
      if (!this.reliable) return;
      t += 2 * L.lat + 200;
    }
    const at = Date.now() + t;
    const deliver = () => {
      if (to && to.readyState === "open" && !link(this.pc.owner.label, this.pc.remoteLabel).down)
        to.onmessage && to.onmessage({ data: txt });
    };
    if (this.ordered) { this.tail = Math.max(this.tail, at); inOrder(this, this.tail, deliver); }
    else setTimeout(deliver, at - Date.now());
  }
  close() {
    if (this.readyState === "closed") return;
    this.readyState = "closed";
    setTimeout(() => this.onclose && this.onclose(), 0);
    const t = this.twin;
    this.twin = null;
    if (t) t.close();
  }
}

function makePeerClass(w, label) {
  class MockConn {
    constructor(local, remoteId, o = {}) {
      this.local = local;
      this.peer = remoteId;
      this.open = false;
      this.h = {};
      this.other = null;
      this.label = o.label || "dc";
      this.metadata = o.metadata;
      this.serialization = o.serialization || "binary";
      this.reliable = !!o.reliable;
      this.tail = 0;
      this.peerConnection = null;
    }
    on(ev, fn) {
      (this.h[ev] = this.h[ev] || []).push(fn);
    }
    off(ev, fn) {
      this.h[ev] = (this.h[ev] || []).filter((f) => f !== fn);
    }
    _emit(ev, a) {
      for (const f of (this.h[ev] || []).slice())
        try {
          f(a);
        } catch (e) {
          w.console.error(label + " conn " + ev + " handler threw: " + (e.stack || e));
        }
    }
    send(m) {
      if (!this.open) return;
      const txt = JSON.stringify(m),
        n = Buffer.byteLength(txt);
      if (this.serialization === "json" && n >= 16300) {
        NET.stats.tooBig++;
        this._emit("error", { type: "message-too-big" });
        return;
      }
      count("rel", n);
      const o = this.other,
        L = link(this.local.label, o ? o.local.label : "?");
      if (!o || L.down) return;
      let t = oneWay(L);
      const lost = Math.random() < L.loss;
      traffic(this.local.label, o.local.label, t, lost);
      if (lost) {
        NET.stats.lost++;
        t += 2 * L.lat + 200;
      }
      this.tail = Math.max(this.tail, Date.now() + t);
      inOrder(this, this.tail, () => {
        if (o.open && !link(this.local.label, o.local.label).down) o._emit("data", o.local.w.JSON.parse(txt));
      });
    }
    close() {
      if (!this.open && !this.other) return;
      const o = this.other;
      this.open = false;
      this.other = null;
      if (this.peerConnection) this.peerConnection.close();
      setTimeout(() => this._emit("close"), 0);
      if (o && o.open) {
        o.open = false;
        o.other = null;
        if (o.peerConnection) o.peerConnection.close();
        setTimeout(() => o._emit("close"), link(this.local.label, o.local.label).lat);
      }
    }
  }
  return class Peer {
    constructor(id, opts) {
      if (typeof id !== "string") {
        opts = id;
        id = "mock-" + label + "-" + ++NET.seq;
      }
      this.id = id;
      this.label = label;
      this.w = w;
      this.destroyed = false;
      this.disconnected = false;
      this.h = {};
      this.conns = [];
      setTimeout(() => {
        if (sigDown(label)) {
          if (NET.signal.hang) return; // the socket never opens and never fails
          this.destroyed = true; // PeerJS gives up on a peer that never reached the server
          this._emit("error", { type: "network" });
          return;
        }
        if (NET.peers.has(id)) {
          this._emit("error", { type: "unavailable-id" });
          return;
        }
        NET.peers.set(id, this);
        this._emit("open", id);
      }, 20);
    }
    on(ev, fn) {
      (this.h[ev] = this.h[ev] || []).push(fn);
    }
    _emit(ev, a) {
      for (const f of (this.h[ev] || []).slice())
        try {
          f(a);
        } catch (e) {
          w.console.error(label + " peer " + ev + " handler threw: " + (e.stack || e));
        }
    }
    connect(remoteId, o) {
      if (this.disconnected || this.destroyed) {
        // as PeerJS does: no connection object at all
        setTimeout(() => this._emit("error", { type: "disconnected" }), 0);
        return undefined;
      }
      const a = new MockConn(this, remoteId, o);
      this.conns.push(a);
      setTimeout(() => {
        const host = NET.peers.get(remoteId);
        if (!host || host.destroyed || host.disconnected) {
          this._emit("error", { type: "peer-unavailable" });
          return;
        }
        if (link(label, host.label).down) return; // signaling works, ICE never connects
        const b = new MockConn(host, this.id, o);
        host.conns.push(b);
        a.other = b;
        b.other = a;
        a.peerConnection = new PcEnd(this, host.label);
        b.peerConnection = new PcEnd(host, label);
        a.peerConnection.other = b.peerConnection;
        b.peerConnection.other = a.peerConnection;
        host._emit("connection", b);
        if (!NET.blockDirect)
          setTimeout(
            () => {
              if (link(label, host.label).down) return;
              a.open = true;
              b.open = true;
              b._emit("open");
              a._emit("open");
            },
            3 * link(label, host.label).lat,
          );
      }, 20);
      return a;
    }
    reconnect() {
      if (this.destroyed || !this.disconnected) return;
      if (sigDown(this.label)) {
        setTimeout(() => this._emit("error", { type: "network" }), 300);
        return;
      }
      this.disconnected = false;
      setTimeout(() => this._emit("open", this.id), 20);
    }
    destroy() {
      this.destroyed = true;
      if (NET.peers.get(this.id) === this) NET.peers.delete(this.id);
      for (const c of this.conns) c.close();
    }
  };
}
const MB = { subs: [], pubs: 0, order: new Map(), owners: new Map() };
function makeMqtt(w, label) {
  return {
    connect(url) {
      const cl = {
        connected: false,
        h: {},
        url,
        on(ev, fn) {
          (this.h[ev] = this.h[ev] || []).push(fn);
        },
        _emit(ev, ...a) {
          for (const f of (this.h[ev] || []).slice())
            try {
              f(...a);
            } catch (e) {
              w.console.error(label + " mqtt " + ev + " threw: " + (e.stack || e));
            }
        },
        subscribe(t, opts, cb) {
          MB.subs.push({ cl, url, t });
          // as mqtt.js: the broker's grant comes back to the callback (qos 128 would be a refusal)
          if (typeof cb === "function") setTimeout(() => cb(null, [{ topic: t, qos: NET.relaySubRefuse ? 128 : 0 }]), 10);
        },
        publish(t, str) {
          if (!this.connected) return;
          MB.pubs++;
          count("rel", Buffer.byteLength(str));
          for (const sb of MB.subs)
            if (sb.url === url && sb.t === t && sb.cl.connected) {
              const L = link(label, sb.cl.label);
              if (L.down) continue;
              if (sb.cl.label !== label) traffic(label, sb.cl.label, 0, false, true);
              // one TCP connection each way: messages keep their order
              const k = label + ">" + sb.cl.label + "@" + url,
                at = Math.max(Date.now() + 2 * oneWay(L) + 30, (MB.order.get(k) || 0) + 1);
              MB.order.set(k, at);
              let ow = MB.owners.get(k); if (!ow) { ow = {}; MB.owners.set(k, ow); }
              inOrder(ow, at, () => sb.cl._emit("message", t, Buffer.from(str)));
            }
        },
        end() {
          this.connected = false;
          MB.subs = MB.subs.filter((x) => x.cl !== cl);
        },
      };
      cl.label = label;
      // deadRelays: servers nobody reaches; relayDown: labels (devices) that reach no relay server at all
      if ((!NET.deadRelays || !NET.deadRelays.some((d) => url.includes(d))) && !(NET.relayDown && NET.relayDown.has(label)))
        setTimeout(() => {
          cl.connected = true;
          cl._emit("connect");
        }, 30);
      return cl;
    },
  };
}

/* ---------------- pages ---------------- */
function makePage(file, label, opts = {}) {
  const html = opts.html || fs.readFileSync(file, "utf8");
  return new Promise((resolve) => {
    const errors = [];
    const vc = new VirtualConsole();
    vc.on("jsdomError", (e) => errors.push("jsdomError: " + (e.stack || e.message)));
    vc.on("error", (e) => errors.push("console.error: " + e));
    if (opts.log) vc.on("log", (...a) => console.log("[" + label + "]", ...a));
    const dom = new JSDOM(html, {
      runScripts: "dangerously",
      resources: new Loader(),
      pretendToBeVisual: true,
      virtualConsole: vc,
      url: "https://preview.example/bbi/",
      beforeParse(w) {
        Object.defineProperty(w, "innerWidth", { value: opts.w || 1000, configurable: true });
        Object.defineProperty(w, "innerHeight", { value: opts.h || 720, configurable: true });
        const ctx2d = new Proxy(
          {},
          {
            get: (t, k) =>
              k === "measureText" ? () => ({ width: 10 }) : k === "canvas" ? null : t[k] !== undefined ? t[k] : () => {},
            set: (t, k, v) => {
              t[k] = v;
              return true;
            },
          },
        );
        w.HTMLCanvasElement.prototype.getContext = function (kind) {
          return kind === "2d" ? ctx2d : null;
        };
        const D = w.HTMLDialogElement && w.HTMLDialogElement.prototype;
        if (D && !D.showModal) {
          D.showModal = D.show = function () {
            this.setAttribute("open", "");
          };
          D.close = function () {
            if (!this.hasAttribute("open")) return;
            this.removeAttribute("open");
            this.dispatchEvent(new w.Event("close"));
          };
        }
        if (!w.structuredClone) w.structuredClone = (v) => structuredClone(v); // browsers have it; jsdom does not
        /* Testing 1 Round 5, test aid: jsdom lays nothing out and has no Range.getClientRects, which the vote line's placement
           (voteSpot) and the hint's (hintStick) call whenever they show; without it a co-op page stopped with a page error at its first
           door vote. Only where the browser lacks it, a range reports no boxes, as an element does in jsdom (Element.getClientRects
           returns an empty list here). Layout itself is checked only in Chromium (tests/rt) */
        if (w.Range && typeof w.Range.prototype.getClientRects !== "function") {
          w.Range.prototype.getClientRects = function () { NET.stats.rangeRects = (NET.stats.rangeRects | 0) + 1; return []; };
          NET.stats.rangeStandIn = true;
        }
        if (w.Range && typeof w.Range.prototype.getBoundingClientRect !== "function")
          w.Range.prototype.getBoundingClientRect = function () { return { x: 0, y: 0, left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }; };
        w.AudioContext = undefined;
        w.webkitAudioContext = undefined;
        w.RTCPeerConnection = function () {};
        w.Peer = makePeerClass(w, label);
        w.mqtt = makeMqtt(w, label);
        if (opts.session) for (const [k, v] of Object.entries(opts.session)) w.sessionStorage.setItem(k, v);
        if (opts.local) for (const [k, v] of Object.entries(opts.local)) w.localStorage.setItem(k, v);
        if (opts.before) opts.before(w); // a test's own setup before the page's scripts run (a stub account save, for example)
        w.addEventListener("error", (e) => errors.push("window error: " + ((e.error && e.error.stack) || e.message)));
      },
    });
    const w = dom.window;
    const page = {
      label,
      dom,
      w,
      errors,
      ev: (code) => w.__T.ev(code),
      close() {
        try {
          w.__T.ev("typeof Online!=='undefined'&&Online.session&&Online.session.room&&Online.session.room.leave()");
        } catch (e) {
          /* closing */
        }
        for (const p of NET.peers.values()) if (p.w === w) p.destroy();
        w.close();
      },
    };
    w.addEventListener("load", () => setTimeout(() => resolve(page), 150));
  });
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/* everything a tab keeps in its session store, read raw, so a reload can be copied exactly whatever names the build uses */
function tabStore(w) {
  const s = w.sessionStorage,
    o = {};
  for (let i = 0; i < s.length; i++) o[s.key(i)] = s[s.key(i)];
  return o;
}
async function until(fn, ms, what) {
  const t0 = Date.now();
  let last;
  while (Date.now() - t0 < ms) {
    try {
      if (fn()) return true;
    } catch (e) {
      last = e;
    }
    await sleep(40);
  }
  throw new Error("timeout waiting for " + what + (last ? " (" + last.message + ")" : ""));
}
function click(w, id) {
  const el = w.document.getElementById(id);
  if (!el) throw Error("no #" + id);
  el.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true }));
}
const seats = (mode) => (mode === "duel" ? 2 : mode === "trio" ? 3 : 4);
// Host a room in the given mode, join the guests through the dialog and start the match.
async function startMatch(file, mode, opts = {}) {
  const n = seats(mode),
    labels = ["host", "g1", "g2", "g3"].slice(0, n);
  const pages = [];
  for (const l of labels) pages.push(await makePage(file, l, opts[l] || {}));
  const [H] = pages;
  const $ = (P, id) => P.w.document.getElementById(id);
  $(H, "netMode").value = mode;
  $(H, "netMode").onchange && $(H, "netMode").onchange();
  if (opts.tickets === false) $(H, "netTickets").checked = false;
  click(H.w, "arenaOnlineBtn");
  click(H.w, "netHost");
  await until(() => /^[A-Z2-9]{8}$/.test($(H, "netCode").textContent), 15000, "room code");
  const code = $(H, "netCode").textContent;
  for (const G of pages.slice(1)) {
    click(G.w, "arenaOnlineBtn");
    $(G, "netPin").value = code;
    click(G.w, "netJoin");
    await sleep(60);
  }
  await until(() => !$(H, "netStart").disabled, 20000, "all seated");
  click(H.w, "netStart");
  for (const G of pages.slice(1)) await until(() => G.ev("Online.session.state"), 10000, G.label + " in match");
  return { pages, code };
}
/* Testing 1 Round 5: a test's network profile on the peer labels it plays with. The profile is set on every pair of the labels and
   verified at once (a profile that is not in force stops the test). report() says whether it held for the whole test: every link that
   carried traffic was configured (no traffic on the default), and each pair's sent and lost counts (the simulated losses are counted
   only on links with loss) */
/* Round 6: report() reads the history of every pair of these labels, segment by segment, as each message was counted when sent:
     - default: traffic a pair carried before it was ever configured, at any time (before or during this profile) fails the report and
       stays listed (configuring the pair later never validates it);
     - this profile's window runs from its install to the next useProfile on that pair (a declared transition) or to now. In it, a
       segment matching the profile counts as its own traffic; a cut link (down, set and lifted by setLink) is a legitimate cut, listed;
       a segment set to other values without a new useProfile is an undeclared change and fails the report;
     - before the window, traffic under another configured profile or link is an earlier, intentional configuration, listed, not a fault;
     - own traffic must exist, its losses must fit the profile (none without loss; some, given enough messages, with loss) and every
       drawn one-way delay must lie in the profile's range (max(1, lat - jitter) to max(1, lat + jitter)) (relayed messages draw none).
   A window closed by a declared transition is judged on its own segments; an open one also needs the profile still in force now. */
function useProfile(labels, o, name) {
  const id = ++PROFILE_ID;
  PROFILE_CTX = { id, name: name || JSON.stringify(o) };
  try { profile(labels, o); } finally { PROFILE_CTX = null; }
  const v = verifyLinks(labels, o);
  if (!v.ok) throw Error("network profile " + (name || JSON.stringify(o)) + " is not in force: " + JSON.stringify(v.bad));
  console.log("network profile " + (name || "") + " " + JSON.stringify(o) + " on " + v.links.map((L) => L.pair).join(", "));
  const start = {};
  for (const L of v.links) start[L.pair] = NET.hist.get(L.pair).findIndex((x) => x.handle === id);
  const same = (c) => !!c && c.lat === o.lat && c.jitter === o.jitter && c.loss === o.loss;
  return {
    labels, o, links: v.links, id,
    report() {
      const st = linkStats(labels), pairs = {}, unconf = [], undeclared = [], cuts = [], before = [];
      let open = false, own = { sent: 0, lost: 0, n: 0, min: null, max: null };
      for (const L of links(labels)) {
        const h = NET.hist.get(L.pair) || [], s0 = start[L.pair];
        let s1 = h.findIndex((x, i) => i > s0 && x.by === "profile" && x.handle !== id); if (s1 < 0) { s1 = h.length; open = true; }
        const win = h.slice(s0, s1), mine = win.filter((x) => same(x.cfg) && !x.cfg.down);
        for (const x of h) if (x.by === "default" && x.sent > 0) unconf.push({ pair: L.pair, sent: x.sent, segment: x.i, at: x.at });
        for (const x of win) if (x.cfg && x.cfg.down) cuts.push({ pair: L.pair, segment: x.i, at: x.at, sent: x.sent });
        for (const x of win) if (x.cfg && !x.cfg.down && !same(x.cfg) && x.sent > 0) undeclared.push({ pair: L.pair, segment: x.i, at: x.at, cfg: x.cfg, sent: x.sent });
        for (const x of h.slice(0, s0)) if (x.cfg && x.sent > 0) before.push({ pair: L.pair, segment: x.i, cfg: x.cfg, profile: x.profile, sent: x.sent });
        const p = { sent: 0, lost: 0, n: 0, min: null, max: null, segments: win.map((x) => x.i) };
        for (const x of mine) { p.sent += x.sent; p.lost += x.lost; p.n += x.n; if (x.n) { p.min = p.min === null ? x.min : Math.min(p.min, x.min); p.max = p.max === null ? x.max : Math.max(p.max, x.max); } }
        pairs[L.pair] = p;
        own.sent += p.sent; own.lost += p.lost; own.n += p.n; if (p.n) { own.min = own.min === null ? p.min : Math.min(own.min, p.min); own.max = own.max === null ? p.max : Math.max(own.max, p.max); }
      }
      const lossOk = o.loss > 0 ? own.lost > 0 || own.sent < 10 / o.loss : own.lost === 0;
      /* delays are drawn only for direct messages; a pair that carried only relayed messages (counted, no delay drawn) has none to check */
      const lo = Math.max(1, o.lat - o.jitter), hi = Math.max(1, o.lat + o.jitter), delayOk = own.n === 0 ? own.sent > 0 : own.min >= lo - 1e-9 && own.max <= hi + 1e-9;
      const inForce = !open || verifyLinks(labels, o).ok;
      return { ok: inForce && unconf.length === 0 && undeclared.length === 0 && own.sent > 0 && lossOk && delayOk, profile: name || null, inForce, open,
        unconfigured: [...new Set(unconf.map((x) => x.pair))], unconfiguredTraffic: unconf, undeclared, cuts, before, own, pairs, lossOk, delayOk, range: [lo, hi], stats: st };
    },
  };
}
/* Testing 1 Round 5: a controlled pair of channels between two labels, outside any page, to measure what a link profile does:
   n messages on one channel (reliable or not), each timestamped; returns what arrived, the delays seen and the simulated losses */
async function probeLink(a, b, n, reliable = true) {
  const A = new PcEnd({ label: a }, b), B = new PcEnd({ label: b }, a);
  A.other = B; B.other = A;
  const o = reliable ? { negotiated: true, id: 7 } : { negotiated: true, id: 7, ordered: false, maxRetransmits: 0 };
  const ca = A.createDataChannel("probe", o), cb = B.createDataChannel("probe", o);
  await new Promise((r) => { const t = setInterval(() => { if (ca.readyState === "open" && cb.readyState === "open") { clearInterval(t); r(); } }, 2); });
  const got = [], lost0 = NET.stats.lost, by0 = Object.assign({ sent: 0, lost: 0 }, NET.stats.by[key(a, b)]);
  cb.onmessage = (e) => { const m = JSON.parse(e.data); got.push({ i: m.i, d: Date.now() - m.t }); };
  const s0 = Date.now();
  for (let i = 0; i < n; i++) ca.send(JSON.stringify({ i, t: Date.now() }));
  const sendMs = Date.now() - s0;   /* the sends run in one turn of the event loop: a delivery can run only after it */
  const L = link(a, b), wait = 4 * L.lat + 2 * L.jitter + 400;
  await sleep(wait);
  const by = NET.stats.by[key(a, b)] || { sent: 0, lost: 0 };
  ca.close();
  const ds = got.map((x) => x.d);
  return { sent: n, sendMs, arrived: got.length, lost: NET.stats.lost - lost0, linkLost: by.lost - by0.lost, linkSent: by.sent - by0.sent, min: ds.length ? Math.min(...ds) : null, max: ds.length ? Math.max(...ds) : null,
    inOrder: got.every((x, i) => !i || x.i > got[i - 1].i) };
}
/* Round 6: a pair's history as recorded at send time (copies) */
const history = (a, b) => (NET.hist.get(key(a, b)) || []).map((x) => Object.assign({}, x, { cfg: x.cfg && Object.assign({}, x.cfg) }));
module.exports = { NET, MB, setLink, link, links, profile, verifyLinks, linkStats, unconfigured, useProfile, probeLink, history, makePage, startMatch, seats, sleep, until, click, tabStore, signalOff };
