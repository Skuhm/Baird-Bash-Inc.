// Testing 1 Round 6: where an element's words are actually painted, read from the screen's pixels and not from the browser's text
// geometry. The Round 5 retest's Chromium reported the hint's text ranges with their widths but no height (Roboto Bold from the
// machine), so any check built only on Range.getClientRects could miss the words, and a held stick covered them while every geometric
// check passed. This helper compares two screenshots of the same frame, one with the element shown and one with it hidden
// (visibility only: nothing is laid out again and the game is not stepped or drawn between them), and returns the box of every pixel
// that changed: the words, their shadow and any background of their own, wherever the browser drew them. Something drawn over the
// words (the stick's knob, half opaque) still lets the change through, so a covered word is still found under it.
// No packages: PNG decoding uses node's zlib only (8-bit RGB or RGBA, not interlaced, as Chromium writes them).
"use strict";
const zlib = require("zlib");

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

/* the box (CSS px) of the pixels that differ by more than `tol` in any channel, inside `clip` ({l,t,r,b}); null if none.
   Testing 1 Round 7: with a third picture `a2` (the element shown again), only pixels that came back count. Something else that changes on
   its own between two pictures (a label fading beside the hint) changed the box once in the Round 6 retest: 720x400 Liberation Sans painted
   from y 132 with the words at 150, clean on both repeats. Such pixels are counted apart (`moving`) and no longer join the words' box */
function diffBox(a, b, clip, tol = 24, a2 = null) {
  const sx = a.w / clip.vw, sy = a.h / clip.vh;   /* device pixels per CSS px */
  const x0 = Math.max(0, Math.floor(clip.l * sx)), y0 = Math.max(0, Math.floor(clip.t * sy)), x1 = Math.min(a.w, Math.ceil(clip.r * sx)), y1 = Math.min(a.h, Math.ceil(clip.b * sy));
  let l = Infinity, t = Infinity, r = -Infinity, bt = -Infinity, n = 0, moving = 0;
  const far = (p, q, o) => Math.abs(p.data[o] - q.data[o]) > tol || Math.abs(p.data[o + 1] - q.data[o + 1]) > tol || Math.abs(p.data[o + 2] - q.data[o + 2]) > tol;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const o = (y * a.w + x) * 4;
    if (a2 && far(a, a2, o)) { moving++; continue; }
    if (far(a, b, o)) { n++; if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > bt) bt = y; }
  }
  return n ? { l: l / sx, t: t / sy, r: (r + 1) / sx, b: (bt + 1) / sy, n, moving } : null;
}

/* where `selector` is painted now: shown and hidden screenshots of the same frame, compared inside its box grown by `grow` px */
async function painted(page, selector, grow = 24) {
  const geo = await page.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const q = e.getBoundingClientRect(); return { l: q.left, t: q.top, r: q.right, b: q.bottom, vw: innerWidth, vh: innerHeight, vis: e.style.visibility }; }, selector);
  if (!geo) return null;
  const shown = decodePng(await page.screenshot());
  await page.evaluate((s) => { document.querySelector(s).style.visibility = "hidden"; }, selector);
  const hidden = decodePng(await page.screenshot());
  await page.evaluate(([s, v]) => { document.querySelector(s).style.visibility = v; }, [selector, geo.vis]);
  const again = decodePng(await page.screenshot());
  const clip = { l: geo.l - grow, t: geo.t - grow, r: geo.r + grow, b: geo.b + grow, vw: geo.vw, vh: geo.vh };
  return diffBox(shown, hidden, clip, 24, again);
}

module.exports = { decodePng, diffBox, painted };
