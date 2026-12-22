// Testing 1 Round 7, priority 4: what must be true before a font-specific scenario counts.
// The Round 6 retest blocked the served Noto Sans of the "Noto Sans at 130 %, flat line boxes" case; Chromium drew the hint in the
// machine's Roboto Bold, the case had named no wanted face, and it passed 3/3 under the Noto label. Now every font case names its face, and
//   1. identity: every glyph of the element is drawn by that face, from the right place (served by the test, or the machine), as Chromium's
//      own CSS.getPlatformFontsForNode reports it;
//   2. metrics: a line set in the element's own style is as wide and as tall as the same line set in the wanted file itself, loaded a
//      second time under a private name with the case's descriptors; and those descriptors really changed it against the plain file
//      (size-adjust 130 %: 1.3 times the width; line-gap 45 %: taller lines). A fallback face, a missing file or a dropped descriptor
//      cannot match both;
//   3. pixels: the words are painted (tests/rt/paint.cjs);
//   4. contact: the first press shows the stick under the finger;
//   5. flat lines: the lines are reported without a height when the case says so (and with one when it does not), by the aid or the face
//      the case names.
// reasons() is the whole decision and returns every reason a case is not established; none means established. An unestablished case fails.
"use strict";
const fs = require("fs");
const LINE = "Hold ATTACK to shoot, 0123456789 quick brown foxes";
const cache = new Map();
const b64 = (f) => cache.get(f) || (cache.set(f, fs.readFileSync(f).toString("base64")), cache.get(f));

/* faces: what Chromium drew the element with. own / want / plain: the same line in the element's style, the wanted face, the plain file */
async function fontFacts(page, cdp, selector, face) {
  await cdp.send("DOM.enable"); await cdp.send("CSS.enable");
  const d = await cdp.send("DOM.getDocument"), n = await cdp.send("DOM.querySelector", { nodeId: d.root.nodeId, selector });
  const faces = n.nodeId ? (await cdp.send("CSS.getPlatformFontsForNode", { nodeId: n.nodeId })).fonts.map((f) => ({ name: f.postScriptName, served: !!f.isCustomFont, glyphs: f.glyphCount })) : [];
  const m = await page.evaluate(async ([sel, file, desc, line]) => {
    const el = document.querySelector(sel), cs = getComputedStyle(el), out = { size: cs.fontSize, weight: cs.fontWeight, lineHeight: cs.lineHeight, family: cs.fontFamily };
    const probe1 = (fam, k) => { const e = document.createElement("div"); e.textContent = line; e.appendChild(document.createElement("br")); e.appendChild(document.createTextNode(line));
      e.style.cssText = "position:absolute;left:0;top:-999px;visibility:hidden;white-space:nowrap;margin:0;padding:0;border:0;transform:none;width:auto;max-width:none";
      for (const k of ["fontSize", "fontWeight", "fontStyle", "letterSpacing", "wordSpacing", "lineHeight", "textTransform", "fontKerning", "fontFeatureSettings"]) e.style[k] = cs[k];
      e.style.fontSize = parseFloat(cs.fontSize) * k + "px"; e.style.fontFamily = fam; document.body.appendChild(e); const q = e.getBoundingClientRect(), r = { w: q.width, line: q.height / 2 }; e.remove(); return r; };
    /* at the element's own size, and at ten times it: small text is set on whole pixels, which hides a scale of 1.3 behind 1.34 */
    const probe = (fam) => { const a = probe1(fam, 1), b = probe1(fam, 10); return { w: a.w, line: a.line, w10: b.w, line10: b.line }; };
    out.own = probe(cs.fontFamily);
    if (file) {
      const bytes = Uint8Array.from(atob(file), (c) => c.charCodeAt(0)).buffer, D = {};
      for (const x of (desc || "").split(";").filter(Boolean)) { const [k, v] = x.split(":"); D[k.trim().replace(/-(\w)/g, (_, c) => c.toUpperCase())] = v.trim(); }
      for (const [nm, dd] of [["__gate_want", D], ["__gate_plain", {}]]) { const f = new FontFace(nm, bytes.slice(0), Object.assign({ weight: cs.fontWeight, style: "normal" }, dd)); await f.load(); document.fonts.add(f); out[nm === "__gate_want" ? "want" : "plain"] = probe("__gate_want" === nm ? "__gate_want" : "__gate_plain"); document.fonts.delete(f); }
    }
    return out;
  }, [selector, face && face.file ? b64(face.file) : null, face ? face.desc || "" : "", LINE]);
  return Object.assign({ faces }, m);
}
/* face: { name: /postscript name/, served: bool, file, desc, scale: width against the plain file, taller: least line height against it } */
function reasons(face, facts, o) {
  const why = [], near = (a, b, t) => Math.abs(a - b) <= t, seen = facts.faces.map((f) => f.name + (f.served ? " (served)" : " (system)")).join(", ") || "none";
  if (!facts.faces.length || !facts.faces.some((f) => f.glyphs > 0)) why.push("font: no face is reported for the words");
  else if (face) {
    const wrong = facts.faces.filter((f) => f.glyphs > 0 && (!face.name.test(f.name) || f.served !== face.served));
    if (wrong.length) why.push("font: drawn in " + seen + ", not " + face.name.source + (face.served ? " (served)" : " (system)"));
  }
  if (face && face.file) {
    if (!facts.want || !facts.plain) why.push("metrics: the wanted file was not measured");
    else {
      /* at ten times the size for every face; a served face also at its own size (a machine face is fitted to the pixels by other rules there) */
      const O = facts.own, W = facts.want, same = near(O.w10 / W.w10, 1, 0.006) && near(O.line10 / W.line10, 1, 0.02) && (!face.served || (near(O.w, W.w, 0.6) && near(O.line, W.line, 0.6)));
      if (!same) why.push("metrics: a line is " + O.w10.toFixed(0) + " x " + O.line10.toFixed(0) + " px at ten times the size, the wanted face gives " + W.w10.toFixed(0) + " x " + W.line10.toFixed(0));
      const s = facts.own.w10 / facts.plain.w10, t = facts.own.line10 / facts.plain.line10;
      if (!near(s, face.scale || 1, 0.01)) why.push("metrics: the words are " + s.toFixed(3) + " times the plain face's width, not " + (face.scale || 1));
      if (face.taller && !(t >= face.taller)) why.push("metrics: the lines are " + t.toFixed(3) + " times the plain face's height, not at least " + face.taller);
    }
  }
  if (o.shown === false) why.push("hint: not shown");
  if ("painted" in o && !o.painted) why.push("pixels: the words are painted nowhere");
  if ("contact" in o) { const c = o.contact, b = c && c.base; if (!b) why.push("contact: the press shows no stick"); else if (Math.abs((b.l + b.r) / 2 - c.at[0]) > 2 || Math.abs((b.t + b.b) / 2 - c.at[1]) > 2) why.push("contact: the stick is not under the finger"); }
  if ("expectFlat" in o) {
    if (o.expectFlat && !(o.flat > 0 && o.flat >= o.lines && o.measured === 0)) why.push("flat: " + o.flat + " of " + o.lines + " lines reported without a height, " + o.measured + " with one");
    if (!o.expectFlat && !(o.flat === 0 && o.measured > 0)) why.push("flat: " + o.flat + " lines reported without a height where real ones are expected");
  }
  if ("aid" in o && (o.wantAid ? !(o.aid > 0) : o.aid !== -1)) why.push("flat: the aid flattened " + o.aid + " boxes, " + (o.wantAid ? "some" : "no aid") + " expected");
  if (o.underStick === false) why.push("place: the hint's own box is not under the centred stick");
  return why;
}
/* a whole suite run "in" a face (the machine's own chosen by FONTCONFIG_FILE): FONT_WANT=<regex on the PostScript name> declares it, and
   every page must really draw with it (most of its glyphs). Without FONT_WANT the face is only recorded, and the run claims none */
const FONT_WANT = process.env.FONT_WANT ? new RegExp(process.env.FONT_WANT) : null;
async function pageFaces(page) {
  const cdp = await page.context().newCDPSession(page);
  try {
    await cdp.send("DOM.enable"); await cdp.send("CSS.enable");
    /* Chromium reports the faces of an element's own text only: mark every element that shows some, ask for each, add them up */
    await page.evaluate(() => { let n = 0; for (const e of document.querySelectorAll("body *")) { if (n >= 120) break; if (e.getClientRects().length && [...e.childNodes].some((t) => t.nodeType === 3 && /\S/.test(t.data)) && !/^(SCRIPT|STYLE)$/.test(e.tagName)) { e.setAttribute("data-face-probe", ""); n++; } } });
    const d = await cdp.send("DOM.getDocument"), l = await cdp.send("DOM.querySelectorAll", { nodeId: d.root.nodeId, selector: "[data-face-probe]" }), sum = new Map();
    for (const id of l.nodeIds) for (const f of (await cdp.send("CSS.getPlatformFontsForNode", { nodeId: id })).fonts) { const k = f.postScriptName + "|" + !!f.isCustomFont, o = sum.get(k) || { name: f.postScriptName, served: !!f.isCustomFont, glyphs: 0 }; o.glyphs += f.glyphCount; sum.set(k, o); }
    await page.evaluate(() => { for (const e of document.querySelectorAll("[data-face-probe]")) e.removeAttribute("data-face-probe"); });
    return [...sum.values()];
  } finally { await cdp.detach().catch(() => {}); }
}
const facesOk = (faces) => { const all = faces.reduce((a, f) => a + f.glyphs, 0); return !!FONT_WANT && all > 0 && faces.filter((f) => FONT_WANT.test(f.name)).reduce((a, f) => a + f.glyphs, 0) >= all * 0.9; };
const facesLine = (faces) => faces.slice().sort((a, b) => b.glyphs - a.glyphs).map((f) => f.name + " " + f.glyphs).join(", ") || "no words";
const faceLine = (f) => (f.faces.map((x) => x.name + (x.served ? " (served)" : " (system)")).join(", ") || "no face") + (f.plain ? ", " + (f.own.w10 / f.plain.w10).toFixed(2) + "x wide, " + (f.own.line10 / f.plain.line10).toFixed(2) + "x tall" : "");
module.exports = { fontFacts, reasons, faceLine, FONT_WANT, pageFaces, facesOk, facesLine };
