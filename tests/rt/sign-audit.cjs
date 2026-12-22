// Testing 1, Round 2: an independent reading of the hub and room signs as drawn, for tests/rt/t1-ui.cjs and tests/rt/t1-signs.cjs.
// It does not use the game's own layout code (signSafe, signHero, signLayout), so it reads any build the same way (the negative control).
// Everything is measured from the drawn page in this browser (each player's own screen):
//   items  every sign, dial chip and edge pointer that is shown, with its box on screen;
//   hero   the box of this screen's own hero: the drawn hero meshes' bounds projected to the screen (solo), or the hero's
//          model extents at its position (another screen's hero model, e.g. a co-op guest), whichever is larger;
//   hud    every other thing drawn over the game that a sign could hide or be hidden by: the top bar (health, gold, score, stars),
//          pause button, charms, readout, goal line, bar and clock, buffs, ammo, the hint and the vote line (their text as drawn,
//          not their full-width boxes), the co-op network line, the PvP status box, the mini health and ammo bars, the thumb
//          controls (Attack, Dash, Shoot, Jump, and the stick while it is shown) and the older online bar, radar and alert;
//   gates  every gate the game offers here (hub gates, revealed side doors, room exits), each matched to its own sign object by
//          its position in the world (never by its name, so two gates with one name cannot share a cue), and represented by
//          exactly one of: its sign wholly on screen, or its own edge pointer on screen whose arrow points at that gate and whose
//          words are the gate's whole name.
// Checks the caller makes from the result: nothing overlaps anything else, nothing covers the hero (gate signs included), nothing
// covers the HUD, the hint, the vote line and the network line cover neither each other nor the rest of the HUD (hudOv, Round 2
// after the rendered screens were inspected), nothing leaves the screen, no sign's or pointer's words are cut off, every gate is represented, and on a touch
// screen no pointer sits in the lowest quarter (the thumbs' band).
// Round 6: a text's box no longer depends on the browser reporting its lines' heights. The Round 5 retest's Chromium reported the
// hint's lines (machine Roboto Bold) with their widths but no height while painting the words, so an audit that kept only boxes with
// a height dropped the hint and found nothing under the held stick. A line reported with a width but no height now counts across its
// measured width and, down, over its element's own box and a font size above and a third below the point reported; words that are
// shown but report no box at all count as their element's box. The result lists such texts in `flat` (name, lines reported flat), so a
// caller can require or reject that condition, and `empty` lists shown text elements that have words but no box of any kind.
"use strict";

const AUDIT = `(() => {
  const VW = innerWidth, VH = innerHeight, me = g.me || g.p, touch = document.documentElement.classList.contains('touch');
  const R = (b) => ({ l: b.left, t: b.top, r: b.right, b: b.bottom });
  const opa = (el) => { let o = 1; for (let e = el; e && e !== document.documentElement; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return 0; o *= +cs.opacity; } return o; };
  const shown = (el) => !!el && el.isConnected && el.getClientRects().length > 0 && opa(el) > 0.05;
  const flat = [], empty = [];
  const textBox = (el, name) => { const rg = document.createRange(); rg.selectNodeContents(el); const all = [...rg.getClientRects()].filter(r => r.width > 0.5), rs = all.filter(r => r.height > 0.5), fl = all.filter(r => !(r.height > 0.5));
    let b = rs.length ? { l: Math.min(...rs.map(r => r.left)), t: Math.min(...rs.map(r => r.top)), r: Math.max(...rs.map(r => r.right)), b: Math.max(...rs.map(r => r.bottom)) } : null;
    const eb = el.getBoundingClientRect(), fs = parseFloat(getComputedStyle(el).fontSize) || 13;
    if (fl.length) { flat.push(name + ':' + fl.length); const fb = { l: Math.min(...fl.map(r => r.left)), r: Math.max(...fl.map(r => r.right)), t: Math.min(eb.top, Math.min(...fl.map(r => r.top)) - fs), b: Math.max(eb.bottom, Math.max(...fl.map(r => r.top)) + fs / 3) };
      b = b ? { l: Math.min(b.l, fb.l), t: Math.min(b.t, fb.t), r: Math.max(b.r, fb.r), b: Math.max(b.b, fb.b) } : fb; }
    if (!b && /\S/.test(el.textContent)) { if (eb.width > 0.5 && eb.height > 0.5) { flat.push(name + ':no boxes'); b = R(eb); } else empty.push(name); }
    return b; };
  const hud = [];
  const addEl = (name, el, text) => { if (!shown(el)) return; const b = text ? textBox(el, name) : R(el.getBoundingClientRect()); if (b && b.r - b.l > 0.5 && b.b - b.t > 0.5) hud.push(Object.assign({ name }, b)); };
  const Q = (s) => document.querySelector(s), QA = (s) => [...document.querySelectorAll(s)];
  addEl('health', Q('#hpbar')); addEl('gold', Q('#gold'), 1); addEl('score', Q('#score'), 1); addEl('stars', Q('#stars'), 1); addEl('pause', Q('#pauseBtn'));
  QA('#charms > *').forEach((e, i) => addEl('charm' + i, e)); addEl('readout', Q('#readout'), 1);
  addEl('goal', Q('#goalLbl'), 1); addEl('goalbar', Q('#goal .bar')); addEl('clock', Q('#goalClock'), 1); addEl('guard', Q('#guardbar'));
  QA('#buffs > *').forEach((e, i) => addEl('buff' + i, e)); addEl('ammo', Q('#ammo'), 1);
  addEl('hint', Q('#hint'), 1); addEl('vote', Q('#voteBar'), 1); addEl('network', Q('#netTag'), 1); addEl('pvp', Q('#mwHud'));
  addEl('hpmini', Q('#hpMini')); addEl('ammomini', Q('#ammoMini'));
  for (const id of ['bAttack', 'bDash', 'bShoot', 'bJump']) addEl('ctl:' + id, document.getElementById(id));
  addEl('stick', Q('#stickBase')); addEl('stickknob', Q('#stickKnob'));
  if (!Q('#netUI').hidden) { addEl('netbar', Q('#netUI .netBar')); addEl('radar', Q('#radar')); addEl('netalert', Q('#netAlert'), 1); }
  /* this screen's hero */
  let hb = null;
  if (me && !me.dead && g.view !== 'side') {
    const pts = [], P = (x, y, z) => { const o = {}; project(x, y, z, o); pts.push(o); };
    for (const x of [-0.42, 0.42]) for (const z of [-0.42, 0.42]) for (const y of [0, 1.25]) P(me.x + x, y, me.z + z);
    if (typeof hero === 'object' && hero.G && Math.hypot(hero.G.position.x - me.x, hero.G.position.z - me.z) < 0.6) {
      const B = new THREE.Box3(); hero.G.updateMatrixWorld(true);
      hero.G.traverse(o => { if (!o.isMesh) return; for (let e = o; e; e = e.parent) if (!e.visible) return; B.expandByObject(o); });
      if (!B.isEmpty()) for (const x of [B.min.x, B.max.x]) for (const y of [B.min.y, B.max.y]) for (const z of [B.min.z, B.max.z]) P(x, y, z);
    }
    hb = { l: Math.min(...pts.map(p => p.x)), r: Math.max(...pts.map(p => p.x)), t: Math.min(...pts.map(p => p.y)), b: Math.max(...pts.map(p => p.y)) };
  }
  /* the signs, chips and pointers as drawn */
  const items = [], clipped = [], nameOf = (s) => ((s.el.querySelector('b') || s.el).textContent || '').replace(/\\s+/g, ' ').trim();
  const isGate = (s) => !!s.gate || ('door' in s) || s.el.classList.contains('rdoor');
  for (const s of g.signs || []) {
    if (!s.el.isConnected) continue;
    const name = nameOf(s), k = isGate(s) ? 'gate' : s.chip || s.el.classList.contains('dial') ? 'chip' : 'sign';
    if (s.el.style.display !== 'none' && shown(s.el)) {
      items.push(Object.assign({ k, name, s }, R(s.el.getBoundingClientRect())));
      if (s.el.scrollWidth > s.el.clientWidth + 1 || s.el.scrollHeight > s.el.clientHeight + 1 || !name) clipped.push(k + ':' + name);
    }
    if (s.cue && s.cue.isConnected && s.cue.style.display !== 'none' && shown(s.cue)) {
      items.push(Object.assign({ k: 'cue', name, s }, R(s.cue.getBoundingClientRect())));
      const b = s.cue.querySelector('b'); if (!b || b.scrollWidth > b.clientWidth + 1 || b.textContent.replace(/\\s+/g, ' ').trim() !== name) clipped.push('cue:' + name);
    }
  }
  const over = (a, b) => a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1;
  const ov = [], heroHit = [], hudHit = [], outside = [], thumbs = [];
  for (let i = 0; i < items.length; i++) { const a = items[i];
    if (a.l < -1 || a.t < -1 || a.r > VW + 1 || a.b > VH + 1) outside.push(a.k + ':' + a.name);
    if (hb && over(a, hb)) heroHit.push(a.k + ':' + a.name);
    for (const h of hud) if (over(a, h)) hudHit.push(a.k + ':' + a.name + ' / ' + h.name);
    if (touch && a.k === 'cue' && a.b > VH * 0.75 + 1) thumbs.push(a.name);
    for (let j = i + 1; j < items.length; j++) if (over(a, items[j])) ov.push(a.k + ':' + a.name + ' / ' + items[j].k + ':' + items[j].name); }
  /* the overlays that come and go (the hint, the vote line, the network line) must not cover each other or the rest of the HUD */
  const hudOv = [], OVL = ['hint', 'vote', 'network'];
  for (let i = 0; i < hud.length; i++) for (let j = i + 1; j < hud.length; j++) { const a = hud[i], b = hud[j];
    if ((OVL.includes(a.name) || OVL.includes(b.name)) && over(a, b)) hudOv.push(a.name + ' / ' + b.name); }
  /* every gate the game offers here, matched to its own sign by position */
  const gl = [];
  if (g.scene === 'hub' && g.doors) for (const d of g.doors) gl.push({ x: d.x, z: -D + 1.25 });
  if (g.scene === 'hub' && g.secDoor) gl.push({ x: g.secDoor.x, z: g.secDoor.z });
  if (g.scene === 'hub' && g.secDoor && g.secRv) gl.push({ x: g.secRv.x, z: g.secRv.z });
  if (g.scene !== 'hub' && g.rdoors) for (const d of g.rdoors) gl.push({ x: d.x, z: d.z });
  const used = new Set(), gates = [];
  for (const q of gl) {
    const s = (g.signs || []).find(s => s.el.isConnected && isGate(s) && !used.has(s) && Math.abs(s.x - q.x) < 1e-6 && Math.abs(s.z - q.z) < 1e-6);
    if (!s) { gates.push({ name: '?', mode: 'none', ok: false, why: 'no sign for the gate at ' + q.x + ',' + q.z }); continue; }
    used.add(s);
    const name = nameOf(s), sg = items.find(i => i.s === s && i.k === 'gate'), cu = items.find(i => i.s === s && i.k === 'cue');
    if (!!sg === !!cu) { gates.push({ name, mode: sg ? 'both' : 'none', ok: false, why: sg ? 'sign and pointer both shown' : 'neither its sign nor its pointer is shown' }); continue; }
    if (sg) { const on = sg.l >= -1 && sg.t >= -1 && sg.r <= VW + 1 && sg.b <= VH + 1; gates.push({ name, mode: 'sign', ok: on, why: on ? '' : 'sign leaves the screen' }); continue; }
    const o = {}; project(s.x, s.y, s.z, o); if (!(o.vis !== false)) { o.x = 2 * ((cu.l + cu.r) / 2) - o.x; o.y = 2 * ((cu.t + cu.b) / 2) - o.y; }
    const cx = (cu.l + cu.r) / 2, cy = (cu.t + cu.b) / 2, want = Math.atan2(o.y - cy, o.x - cx) * 180 / Math.PI;
    const m = /rotate\\((-?[\\d.]+)deg\\)/.exec((s.cue.firstChild && s.cue.firstChild.style.transform) || ''), got = m ? +m[1] : NaN, err = Math.abs(((got - want + 540) % 360) - 180);
    const on = cu.l >= -1 && cu.t >= -1 && cu.r <= VW + 1 && cu.b <= VH + 1;
    gates.push({ name, mode: 'cue', ok: on && err < 12, err: Math.round(err), why: !on ? 'pointer leaves the screen' : err >= 12 ? 'arrow off by ' + Math.round(err) + ' deg' : '' });
  }
  const names = gates.map(x => x.name), dup = [...new Set(names.filter((n, i) => names.indexOf(n) !== i))];
  const sp = g.route && g.route.sp, chips = (g.secDialEls || []).filter(e => e.isConnected).map((e, k) => ({ txt: e.textContent, want: sp ? CampaignSecrets.SYMBOLS[sp.dials[k]] : null, size: Math.round(e.getBoundingClientRect().width) }));
  const code = CampaignSecrets.PUZZLES.dials.code.map(i => CampaignSecrets.SYMBOLS[i]).join('');
  const hintEl = Q('#hint'), voteEl = Q('#voteBar');
  const menu = ['title', 'pause', 'pick', 'shop', 'breakroom', 'wager', 'lostfound', 'rnd', 'lounge', 'mystery', 'personnel', 'result', 'practice', 'workshop', 'lobby', 'settings', 'heroMaker'].filter(id => { const e = document.getElementById(id); return e && !e.classList.contains('hidden') && e.getClientRects().length > 0; });
  const state = { sc: g.scene, ui: g.ui || null, menu, tr: Math.round((g.trans || 0) * 100) / 100, rd: g.rdoors ? g.rdoors.length : 0, ex: !!g.exitOpen, area: g.area || null };
  return { state, vw: VW, vh: VH, touch, ov, hero: heroHit, hud: hudHit, hudOv, outside, clipped, thumbs, gates, dup, chips, code, n: items.length, hb: hb && [hb.l, hb.t, hb.r, hb.b].map(Math.round),
    flat, empty, hint: shown(hintEl) ? hintEl.textContent : '', vote: shown(voteEl) ? voteEl.textContent : '', hudNames: hud.map(h => h.name), dials: typeof secPuzzleHere === 'function' && !!secPuzzleHere('dials'),
    items: items.map(i => i.k + ':' + i.name + '@' + [i.l, i.t, i.r, i.b].map(Math.round).join(',')) };
})()`;

/* the result's faults, as a list of short strings (empty when the screen is clean) */
function faults(r, o = {}) {
  const f = [];
  if (r.ov.length) f.push("overlap: " + r.ov.join("; "));
  if (r.hero.length) f.push("covers the hero: " + r.hero.join("; "));
  if (r.hud.length) f.push("covers the HUD: " + r.hud.join("; "));
  if (r.hudOv && r.hudOv.length) f.push("HUD over HUD: " + r.hudOv.join("; "));
  if (r.outside.length) f.push("off screen: " + r.outside.join("; "));
  if (r.clipped.length) f.push("words cut off: " + r.clipped.join("; "));
  if (r.thumbs.length) f.push("pointer in the thumbs' band: " + r.thumbs.join("; "));
  const bad = r.gates.filter((x) => !x.ok);
  if (!o.noGates && !r.gates.length) f.push("no gate offered here " + JSON.stringify(r.state));
  if (bad.length) f.push("gate: " + bad.map((x) => x.name + " (" + x.why + ")").join("; "));
  return f;
}

module.exports = { AUDIT, faults };
