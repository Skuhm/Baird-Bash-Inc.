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
function setLink(a, b, o) {
  NET.links.set(key(a, b), Object.assign({}, link(a, b), o));
}
const oneWay = (L) => Math.max(1, L.lat + (Math.random() * 2 - 1) * L.jitter);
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
    if (Math.random() < L.loss) {
      NET.stats.lost++;
      if (!this.reliable) return;
      t += 2 * L.lat + 200;
    }
    const at = Date.now() + t;
    if (this.ordered) this.tail = Math.max(this.tail, at);
    setTimeout(
      () => {
        if (to && to.readyState === "open" && !link(this.pc.owner.label, this.pc.remoteLabel).down)
          to.onmessage && to.onmessage({ data: txt });
      },
      (this.ordered ? this.tail : at) - Date.now(),
    );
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
      if (Math.random() < L.loss) {
        NET.stats.lost++;
        t += 2 * L.lat + 200;
      }
      this.tail = Math.max(this.tail, Date.now() + t);
      setTimeout(() => {
        if (o.open && !link(this.local.label, o.local.label).down) o._emit("data", o.local.w.JSON.parse(txt));
      }, this.tail - Date.now());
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
const MB = { subs: [], pubs: 0, order: new Map() };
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
              // one TCP connection each way: messages keep their order
              const k = label + ">" + sb.cl.label + "@" + url,
                at = Math.max(Date.now() + 2 * oneWay(L) + 30, (MB.order.get(k) || 0) + 1);
              MB.order.set(k, at);
              setTimeout(() => sb.cl._emit("message", t, Buffer.from(str)), at - Date.now());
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
module.exports = { NET, MB, setLink, link, makePage, startMatch, seats, sleep, until, click, tabStore, signalOff };
