/* V, Dec 23: players see the path they took and the next three steps of the map, never the run's length; and under 33% HP their HP stays in view.
   In jsdom, no browser. Solo runs for every victory bracket, looked at on every stop: the big map, the small map, Pause and the door signs;
   secrets opened by the run; a run saved by an older build (OLD_BUILD=<its index.html>) resumed here; the HP bar over the hero across the line;
   and a co-op run, where each phone shows its own HP and both show the same map.
   Run: NODE_PATH=<folder with jsdom and three@0.128.0> node tests/map-sight.cjs [index.html] [solo|save|hp|coop] */
"use strict";
const fs = require("fs"), path = require("path");
const { makePage, sleep } = require("./net-lab.cjs");
const file = process.argv[2] || path.join(__dirname, "..", "index.html"), only = process.argv[3] || "";
const strip = (f) => fs.readFileSync(f, "utf8").replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK");
const checks = [];
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 1200))); };
const HELP = `window.VT = (() => {
  const settleUi = () => { let n = 0; while (g.ui && n++ < 40) { if (g.ui === 'pick') choose(0); else if (g.ui === 'shop') leaveShop(); else break; } };
  const TOTAL = /\\d+ (Assignments|Managers|Directors)\\b(?! and fights)|\\bof \\d+ Assignments/i;
  /* what every route display shows now, against what may be shown: the path, here, and 3 steps by the run's own exits */
  function look() {
    const cm = mapCm(), M = cm.map, R = cm.run, here = R.cur || R.at, d = { [here]: 0 }, bad = []; let f = [here];
    while (f.length) { const n = []; for (const id of f) for (const t of CampaignMap.exits(M, R, id)) if (d[t] === undefined) { d[t] = d[id] + 1; n.push(t); } f = n; }
    const path = [M.start].concat(R.done, [here]), may = new Set(path.concat(Object.keys(d).filter(id => d[id] <= 3))), want = [...may].sort().join();
    const ids = q => [...document.querySelectorAll(q)].map(e => e.getAttribute('data-id')).sort().join();
    const names = Object.keys(M.nodes).filter(id => !may.has(id)).map(id => mapLook(CampaignMap.nodeOf(M, id)).name), shownNames = new Set([...may].map(id => mapLook(CampaignMap.nodeOf(M, id)).name));
    const hidden = [...new Set(names)].filter(n => !shownNames.has(n) && !/^(Mystery|R&D|Break Room|Utility Closet|Executive Lounge)/.test(n));
    const known = [...shownNames].sort((a, b) => b.length - a.length);   // a shown stop's name can hold a hidden one's ("... 3 Rooms" and "... 3 Rooms · Overtime open")
    const leak = (where, t0) => { const txt = known.reduce((t, n) => t.split(n).join('#'), t0); for (const n of hidden) if (txt.indexOf(n) >= 0) bad.push(where + ' names ' + n); if (TOTAL.test(txt)) bad.push(where + ' counts the run: ' + txt.slice(0, 120)); };
    mpkDraw(); if (ids('#mpkMap .mn') !== want) bad.push('big map stops');
    for (const e of document.querySelectorAll('#mpkMap .ml')) { const a = e.getAttribute('data-f'), b = e.getAttribute('data-t'), i = path.indexOf(a); if (!(d[a] < 3 && may.has(b)) && !(i >= 0 && path.indexOf(b) > i)) bad.push('big map link ' + a + '>' + b); }
    leak('big map', $('mapView').textContent.replace($('mpkKey').textContent, ''));
    for (const id of may) { mpkTip(id); leak('tip', $('mpkTip').textContent); leak('pause tip', mapInfo(id)); }
    const wide = +document.querySelector('#mpkMap svg').getAttribute('width'), top = Math.max(...[...may].map(id => Math.ceil(CampaignMap.nodeOf(M, id).row))), on = [...may].some(id => d[id] === 3 && CampaignMap.nodeOf(M, id).next.length);
    if (wide !== 104 + 86 * top + (on ? 34 : 0)) bad.push('big map width ' + wide);
    if (!!document.querySelector('#mpkMap .go') !== on) bad.push('goes on: ' + on);
    mapDraw(); if (ids('#pmScroll .cmn') !== want) bad.push('pause stops'); leak('pause', $('pmHead').textContent + ' ' + $('pmInfo').textContent + ' ' + $('pmScroll').textContent); leak('progress', routeLine());
    const mini = miniSvg(), n = (mini.match(/<rect/g) || []).length - (mini.match(/<rect x="4" y="3"/g) || []).length;
    const icons = (mini.match(/translate\\(/g) || []).length, up = [...may].filter(id => d[id] !== undefined && M.nodes[id]).length;
    if (icons > up + 1) bad.push('small map stops ' + icons + ' > ' + up);
    for (const x of (g.doors || []).concat(g.rdoors || [])) if (x && x.kind === 'stop') { const D = stopDoor(x.stop); leak('door', D.name + ' ' + D.rule + ' ' + D.line); }
    updateHud(); leak('goal bar', $('goalLbl').textContent);
    if (g.scene === 'hub' && !$('goal').classList.contains('nobar')) bad.push('hub bar shows the share of the run');
    if (g.scene !== 'hub' && $('goal').classList.contains('nobar')) bad.push('room bar hidden');
    return { bad, seen: may.size, all: Object.keys(M.nodes).length, end: may.has(M.end) };
  }
  /* a run walked over its real stops (the map's own rules), looked at in each: every fourth one opens each secret it can */
  function walk(wins, k, secrets) {
    META.wins = wins; startGame(1); settleUi(); const out = [], seen = []; let n = 0;
    if (secrets) for (const sid in (g.route.cm.map.sx ? g.route.cm.map.sx.puzzles : {})) { const e = g.route.cm.map.sx.edges.find(x => x.sid === sid); if (e && g.route.cm.run.sx.open.indexOf(sid) < 0) g.route.cm.run.sx.open.push(sid); }
    while (n++ < 60) {
      const L = look(); out.push(...L.bad.map(b => (mapCm().run.cur || mapCm().run.at) + ': ' + b)); seen.push([L.seen, L.all, L.end]);
      const cm = mapCm(); if (cm.run.cur) { g.route.cm = { map: cm.map, run: CampaignMap.finish(cm.map, cm.run, cm.run.cur, { won: true }) }; if (g.route.cm.run.end) break; continue; }
      const c = CampaignMap.choices(cm.map, cm.run); if (!c.length) break;
      const pick = secrets && c.find(x => x.sid) || c[(k + n) % c.length]; g.route.cm = { map: cm.map, run: CampaignMap.choose(cm.map, cm.run, pick.id, cm.run.rev) };
      const i = g.route.stops.findIndex(s => s.id === pick.id); if (i >= 0) g.route.at = i;
    }
    const cm = mapCm(), first = seen[0]; look();
    return { bad: out, first, last: seen[seen.length - 1], steps: seen.length, sec: cm.run.done.filter(id => !cm.map.nodes[id]).length };
  }
  return { settleUi, look, walk };
})(); 'ok'`;

async function solo() {
  const p = await makePage(file, "sight", { html: strip(file), local: { bbi_route: "map" } }); await sleep(200); p.ev(HELP);
  const J = (c) => JSON.parse(p.ev("JSON.stringify((() => {" + c + "})())"));
  let sec = 0;
  for (const w of [0, 2, 4, 6, 8, 10]) {
    const bad = [], firsts = [];
    for (let k = 0; k < 6; k++) { const r = J(`return VT.walk(${w}, ${k}, ${k % 2});`); bad.push(...r.bad); firsts.push(r.first); sec += r.sec; if (r.steps < 10) bad.push("short run " + r.steps); if (!r.last[2]) bad.push("the Chairman is not shown at the end"); }
    check(`victories ${w}: on every stop of 6 runs each display shows the path and the next 3 steps only, names nothing beyond and never the run's totals (at the start ${firsts.map((f) => f[0] + " of " + f[1]).join(", ")} stops)`, !bad.length && firsts.every((f) => f[0] < f[1] && !f[2]), bad.slice(0, 8));
  }
  check("some of those runs went through a secret stop", sec > 0, sec);
  const c = J(`localStorage.setItem('bbi_route', 'classic'); startGame(1); VT.settleUi(); updateHud(); return { nobar: $('goal').classList.contains('nobar'), lbl: $('goalLbl').textContent };`);
  check("the classic campaign keeps its bar", !c.nobar && /AREAS/.test(c.lbl), c);
  await p.close();
}

async function save() {
  const old = process.env.OLD_BUILD;
  if (!old) return console.log("SKIP a run saved by an older build: set OLD_BUILD to its index.html");
  const A = await makePage(old, "old", { html: strip(old), local: { bbi_route: "map" } }); await sleep(200);
  const mid = `const S = () => { let n = 0; while (g.ui && n++ < 40) { if (g.ui === 'pick') choose(0); else if (g.ui === 'shop') leaveShop(); else break; } };`;
  const a = JSON.parse(A.ev(`JSON.stringify((() => { ${mid} META.wins = 6; saveMeta(); startGame(1); S();
    for (let k = 0; k < 5; k++) { const nx = routeNext()[0]; stopSettle(true); startTrans(() => { stopSettle(true); enterStop(routeNext()[0]); }); for (let i = 0; i < 200; i++) { S(); update(STEP); if (g.trans <= 0 && i > 60) break; } }
    runAuto(true); return { cm: g.route.cm, ck: !!localStorage.getItem('bbi_run') }; })())`));
  const local = JSON.parse(A.ev("JSON.stringify(Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)])))")); await A.close();
  const B = await makePage(file, "new", { html: strip(file), local }); await sleep(200); B.ev(HELP);
  const b = JSON.parse(B.ev(`JSON.stringify((() => { const ok = runResume(); VT.settleUi(); return { ok, cm: mapCm(), look: VT.look() }; })())`));
  check("a run saved by the older build resumes on the same map at the same stop, and shows its path and 3 steps ahead", a.ck && a.cm.run.done.length >= 3 && b.ok !== false && JSON.stringify(b.cm.map) === JSON.stringify(a.cm.map) && b.cm.run.done.join() === a.cm.run.done.join() && !b.look.bad.length && b.look.seen < b.look.all, { done: a.cm.run.done, now: b.cm && b.cm.run.done, look: b.look });
  await B.close();
}

const HP = `window.HT = (() => { let t = performance.now(); performance.now = () => t;
  const at = (hp, sec) => { const p = g.p; if (hp !== null) p.hp = hp; for (let i = 0; i < Math.max(1, Math.round(sec * 20)); i++) { t += 50; updateHud(); } return { o: +MINI.hpEl.style.opacity, low: MINI.hpEl.classList.contains('low'), bar: $('hpbar').classList.contains('low') }; };
  return { at }; })(); 'ok'`;
async function hp() {
  const p = await makePage(file, "hp", { html: strip(file), local: { bbi_route: "map" } }); await sleep(200); p.ev(HELP); p.ev(HP);
  const J = (c) => JSON.parse(p.ev("JSON.stringify((() => {" + c + "})())"));
  const r = J(`startGame(1); VT.settleUi(); const p = g.p, o = {}; p.maxHp = 100; HUDO.hp = 0; hudoApply();
    HT.at(100, 3); o.full = HT.at(null, 3); o.hit = HT.at(40, 0.5); o.later = HT.at(null, 3); o.at33 = HT.at(33, 3);
    o.min = 1; HT.at(32, 0.05); for (let i = 0; i < 400; i++) o.min = Math.min(o.min, HT.at(null, 0.05).o); o.low = HT.at(null, 0.05);
    o.edge = []; for (let i = 0; i < 40; i++) o.edge.push(HT.at(i % 2 ? 32 : 34, 0.3).o); o.heal = HT.at(60, 0.5); o.healed = HT.at(null, 3);
    HT.at(40, 3); p.maxHp = 130; o.more = HT.at(null, 10); p.maxHp = 100; o.less = HT.at(null, 3);
    HT.at(20, 3); p.dead = true; o.dead = HT.at(0, 3); p.dead = false; HT.at(20, 5); HUDO.hp = 1; hudoApply(); o.top = HT.at(null, 1); o.topShown = !$('hud').classList.contains('hpMini'); return o;`);
  check("at 33% and above the bar over the hero shows for a moment after a change, then goes, as before", r.full.o === 0 && r.hit.o === 1 && r.later.o === 0 && r.at33.o === 0, r);
  check("under 33% it stays at full strength for 20 seconds with no change, coloured low", r.min === 1 && r.low.o === 1 && r.low.low, r);
  check("no flicker when HP goes back and forth over the line; healed above it, it fades as before", r.edge.every((o) => o === 1) && r.heal.o === 1 && !r.heal.low && r.healed.o === 0, r);
  check("the line follows the current maximum HP: 40 HP is low out of 130, not out of 100", r.more.o === 1 && r.less.o === 0, r);
  check("gone when knocked out; with HP set to Top left that bar is the one that shows, and the one over the hero stays off", r.dead.o === 0 && r.topShown && r.top.o === 0 && r.top.bar, r);
  const css = strip(file), rule = (s) => (new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\{([^}]*)\\}").exec(css) || [])[1] || "";
  check("nothing fades the low bar or draws over it on the field, room changes aside", !/opacity/.test((/@keyframes hplow\{(.*)\}/.exec(css) || [])[1]) && /z-index:5/.test(rule("#hpMini.low")) && /z-index:6/.test(rule("#fade")), [rule("#hpMini.low"), rule("#fade")]);
  await p.close();
}

async function coop() {
  const { rs } = require("./mw-lab.cjs"), K = require("./coop-kit.cjs");
  const pages = await K.room(file, ["S1", "S2"], { seed: 1022 }); await K.picks(pages); await K.calm(pages, 60);
  for (const P of pages) P.ev(HELP);
  const see = () => pages.map((P) => JSON.parse(P.ev(`JSON.stringify((() => { const l = VT.look(); return { bad: l.bad, seen: l.seen, all: l.all, svg: CampaignMap.svg(mapCm().map, mapCm().run, null, CampaignMap.SIGHT) }; })())`)));
  const m = see();
  check("co-op: both phones show the same map, the path and 3 steps ahead", m.every((x) => !x.bad.length && x.seen < x.all) && m[0].svg === m[1].svg, m.map((x) => [x.bad, x.seen, x.all]));
  await K.script(pages, "window.__RS.pls[1].hp = Math.floor(window.__RS.pls[1].maxHp * 0.2);", "guest low"); await K.calm(pages, 200); await sleep(2500);
  const bars = () => pages.map((P) => JSON.parse(P.ev("JSON.stringify({ o: +MINI.hpEl.style.opacity, low: MINI.hpEl.classList.contains('low'), txt: $('hptxt').textContent, hp: window.__RS.pls.map(q => q.hp) })")));
  const b = bars();
  check("co-op: only the hurt player's own phone keeps the bar up", b[0].o === 0 && !b[0].low && b[1].o === 1 && b[1].low, b);
  await K.script(pages, "window.__RS.pls[1].hp = window.__RS.pls[1].maxHp; window.__RS.pls[0].hp = Math.floor(window.__RS.pls[0].maxHp * 0.3);", "host low"); await K.calm(pages, 200); await sleep(2500);
  const c = bars();
  check("co-op: healed, the guest's fades; the host's own stays up on the host's phone", c[0].o === 1 && c[0].low && c[1].o === 0 && !c[1].low, c);
  const h = pages.map((P) => rs(P, "!!RS.desync"));
  check("co-op: both phones stay in step", h.every((x) => !x), h);
  for (const P of pages) await P.close();
}

(async () => {
  for (const [k, f] of Object.entries({ solo, save, hp, coop })) if (!only || only === k) await f();
  const n = checks.filter((x) => !x).length; console.log(n ? n + " FAILED" : "all " + checks.length + " passed"); process.exit(n ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
