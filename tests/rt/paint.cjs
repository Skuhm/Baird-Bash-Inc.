// Testing 1 Round 6: where an element's words are actually painted, read from the screen's pixels and not from the browser's text
// geometry. The Round 5 retest's Chromium reported the hint's text ranges with their widths but no height (Roboto Bold from the
// machine), so any check built only on Range.getClientRects could miss the words, and a held stick covered them while every geometric
// check passed. This helper compares screenshots of the same frame, with the element shown and with it hidden (visibility only: nothing
// is laid out again and the game is not stepped or drawn between them), and returns the box of every pixel that changed with it: the
// words, their shadow and any background of their own, wherever the browser drew them. Something drawn over the words (the stick's knob,
// half opaque) still lets the change through, so a covered word is still found under it.
//
// Testing 1 Round 8: five pictures, shown, hidden, shown, hidden, shown. A pixel belongs to the words only when it is the same in every
// picture with them, the same in every picture without them, and different between the two. A pixel that differs between two pictures that
// should be alike has something of its own going on. Round 7 took three pictures (shown, hidden, shown) and compared only the two shown
// ones, so one pixel that changed in the single hidden picture alone read as a glyph: [12,153,204,197] became [12,132,228,197] with nothing
// reported moving (the Round 7 retest, 720x400 Liberation Sans Bold). Round 7 also left moving pixels out and went on. Here nothing is left
// out and nothing is clipped to where words are expected: a series with any such pixel is not a measurement at all. It is kept, and the
// whole series is taken again, at most TRIES times; if it never holds still the reading is refused as unstable. Words painted far from
// where they are measured are the same in every picture of their kind, so they count, and the caller compares the box with the words' own.
// A refused or faulted reading keeps every original picture, the masks and the bounds (savePaint).
// No packages: PNG decoding uses node's zlib only (8-bit RGB or RGBA, not interlaced, as Chromium writes them).
"use strict";
const zlib = require("zlib"), fs = require("fs");

function decodePng(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error("not a PNG");
  let p = 8, w = 0, h = 0, depth = 0, type = 0, inter = 0; const idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), kind = buf.toString("ascii", p + 4, p + 8), data = buf.subarray(p + 8, p + 8 + len);
    if (kind === "IHDR") { w = data.readUInt32BE(0); h = data.readUInt32BE(4); depth = data[8]; type = data[9]; inter = data[12]; }
    else if (kind === "IDAT") idat.push(data);
    else if (kind === "IEND") break;
    p += 12 + len;
  }
  if (depth !== 8 || (type !== 2 && type !== 6) || inter) throw new Error("unsupported PNG (depth " + depth + ", type " + type + ", interlace " + inter + ")");
  const bpp = type === 6 ? 4 : 3, raw = zlib.inflateSync(Buffer.concat(idat)), stride = w * bpp, out = Buffer.alloc(w * h * 4);
  let prev = Buffer.alloc(stride), q = 0;
  for (let y = 0; y < h; y++) {
    const f = raw[q++], line = Buffer.from(raw.subarray(q, q + stride)); q += stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? line[x - bpp] : 0, b = prev[x], c = x >= bpp ? prev[x - bpp] : 0;
      let v = line[x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      line[x] = v & 255;
    }
    for (let x = 0; x < w; x++) { const o = (y * w + x) * 4, i = x * bpp; out[o] = line[i]; out[o + 1] = line[i + 1]; out[o + 2] = line[i + 2]; out[o + 3] = bpp === 4 ? line[i + 3] : 255; }
    prev = line;
  }
  return { w, h, data: out };
}

const px = (I, o) => [I.data[o], I.data[o + 1], I.data[o + 2]], far = (p, q, o, tol) => Math.abs(p.data[o] - q.data[o]) > tol || Math.abs(p.data[o + 1] - q.data[o + 1]) > tol || Math.abs(p.data[o + 2] - q.data[o + 2]) > tol;
const TOL = 24, STILL = 8, TRIES = 4, ORDER = ["shown", "hidden", "shown", "hidden", "shown"];
/* one series read: pics (decoded, in ORDER), clip ({l,t,r,b,vw,vh}, CSS px) the part of the screen looked at. TOL: how far a glyph's pixel must
   differ between shown and hidden, in any channel; STILL: how far two pictures of one kind may (the same frame drawn twice is the same to
   the bit here). Returns the words' box and count, the pixels that would not hold still (with the pictures they differ in), and the masks */
function readSeries(pics, clip, order = ORDER) {
  const A = pics[0], sx = A.w / clip.vw, sy = A.h / clip.vh;   /* device pixels per CSS px */
  if (pics.length !== order.length || pics.some((p) => p.w !== A.w || p.h !== A.h)) throw new Error("a series of " + pics.length + " pictures of different sizes");
  const x0 = Math.max(0, Math.floor(clip.l * sx)), y0 = Math.max(0, Math.floor(clip.t * sy)), x1 = Math.min(A.w, Math.ceil(clip.r * sx)), y1 = Math.min(A.h, Math.ceil(clip.b * sy));
  const on = pics.filter((p, i) => order[i] === "shown"), off = pics.filter((p, i) => order[i] === "hidden");
  if (on.length < 2 || off.length < 2) throw new Error("a series needs two pictures of each kind");
  const box = () => ({ l: Infinity, t: Infinity, r: -Infinity, b: -Infinity, n: 0 }), W = box(), M = box(), at = [], mask = Buffer.alloc((x1 - x0) * (y1 - y0));
  const put = (q, x, y) => { q.n++; if (x < q.l) q.l = x; if (x > q.r) q.r = x; if (y < q.t) q.t = y; if (y > q.b) q.b = y; };
  const css = (q) => (q.n ? { l: q.l / sx, t: q.t / sy, r: (q.r + 1) / sx, b: (q.b + 1) / sy, n: q.n } : null);
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const o = (y * A.w + x) * 4, k = (y - y0) * (x1 - x0) + x - x0;
    if (on.some((p) => far(on[0], p, o, STILL)) || off.some((p) => far(off[0], p, o, STILL))) { put(M, x, y); mask[k] = 2; if (at.length < 12) at.push({ x: x / sx, y: y / sy, rgb: pics.map((p) => px(p, o)) }); }
    else if (far(on[0], off[0], o, TOL)) { put(W, x, y); mask[k] = 1; }
  }
  return { words: css(W), moving: M.n, movingBox: css(M), movingAt: at, mask: { w: x1 - x0, h: y1 - y0, x: x0, y: y0, data: mask } };
}

/* where `selector` is painted now, inside its box grown by `grow` px. Always an object: ok with l, t, r, b, n; or not ok with why: "missing" (the
   words change no pixel) or "unstable" (no series held still), and in every case the series taken (tries), originals included.
   o.shoot(kind, i, attempt) replaces the screenshot: the controls inject a change into chosen pictures with it */
async function painted(page, selector, grow = 24, o = {}) {
  const geo = await page.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const q = e.getBoundingClientRect(); return { l: q.left, t: q.top, r: q.right, b: q.bottom, vw: innerWidth, vh: innerHeight, vis: e.style.visibility }; }, selector);
  if (!geo) return { ok: false, why: "missing", tries: [], note: "no element " + selector };
  const clip = { l: geo.l - grow, t: geo.t - grow, r: geo.r + grow, b: geo.b + grow, vw: geo.vw, vh: geo.vh }, tries = [];
  const shoot = o.shoot || (() => page.screenshot());
  for (let a = 0; a < (o.tries || TRIES); a++) {
    const png = [];
    try {
      for (const [i, kind] of ORDER.entries()) { await page.evaluate(([s, v]) => { document.querySelector(s).style.visibility = v; }, [selector, kind === "hidden" ? "hidden" : geo.vis]); png.push(await shoot(kind, i, a)); }
    } finally { await page.evaluate(([s, v]) => { document.querySelector(s).style.visibility = v; }, [selector, geo.vis]); }
    const R = readSeries(png.map(decodePng), clip); tries.push(Object.assign({ png }, R));
    if (!R.moving) return R.words ? Object.assign({ ok: true, clip, tries }, R.words) : { ok: false, why: "missing", clip, tries };
  }
  return { ok: false, why: "unstable", clip, tries };
}
const sayPaint = (p) => (p.ok ? "painted" : p.why === "unstable" ? "the background would not hold still in " + p.tries.length + " series (" + p.tries.map((t) => t.moving + " px, e.g. " + JSON.stringify(t.movingAt[0] && [t.movingAt[0].x, t.movingAt[0].y])).join("; ") + "): no measurement" : "the words are not painted anywhere on the screen");
/* the measurement without its pictures, for a record */
const factsOf = (p) => ({ ok: p.ok, why: p.why || null, box: p.ok ? [p.l, p.t, p.r, p.b] : null, n: p.n || 0, clip: p.clip || null, order: ORDER, tries: p.tries.map((t) => ({ moving: t.moving, movingBox: t.movingBox, movingAt: t.movingAt, words: t.words })) });

const CRC = (() => { const T = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; T[n] = c >>> 0; } return (b) => { let c = 0xffffffff; for (const v of b) c = T[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }; })();
/* an RGB picture as a PNG */
function encodePng(w, h, rgb) {
  const chunk = (kind, data) => { const b = Buffer.alloc(12 + data.length); b.writeUInt32BE(data.length, 0); b.write(kind, 4, "ascii"); data.copy(b, 8); b.writeUInt32BE(CRC(b.subarray(4, 8 + data.length)), 8 + data.length); return b; };
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2;
  const raw = Buffer.alloc(h * (w * 3 + 1)); for (let y = 0; y < h; y++) rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3);
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", head), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
/* every original picture of every series, each series' mask (white: the words; red: pixels that would not hold still) and the bounds, as
   <prefix>-s<series>-<picture>-<kind>.png, <prefix>-s<series>-mask.png and <prefix>.json */
function savePaint(p, prefix, extra) {
  const files = [];
  for (const [a, t] of p.tries.entries()) {
    t.png.forEach((b, i) => { const f = prefix + "-s" + (a + 1) + "-" + (i + 1) + "-" + ORDER[i] + ".png"; fs.writeFileSync(f, b); files.push(f); });
    const m = t.mask, rgb = Buffer.alloc(m.w * m.h * 3); for (let k = 0; k < m.data.length; k++) { if (m.data[k] === 1) rgb.fill(255, k * 3, k * 3 + 3); else if (m.data[k] === 2) rgb[k * 3] = 255; }
    if (m.w > 0 && m.h > 0) { const f = prefix + "-s" + (a + 1) + "-mask.png"; fs.writeFileSync(f, encodePng(m.w, m.h, rgb)); files.push(f); }
  }
  fs.writeFileSync(prefix + ".json", JSON.stringify(Object.assign(factsOf(p), { masks: p.tries.map((t) => ({ x: t.mask.x, y: t.mask.y, w: t.mask.w, h: t.mask.h })) }, extra || {}), null, 1)); files.push(prefix + ".json");
  return files;
}

module.exports = { decodePng, encodePng, readSeries, painted, sayPaint, factsOf, savePaint, ORDER, TRIES };
