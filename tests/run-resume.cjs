/* Task 17 check (BBI-Claude-Tasks-10-18.md, BBI-Planning-3-Handoff.md section 17): refresh and recovery for a solo map run, in jsdom.
   A "refresh" is a new page that starts from the first page's device storage (its profile save and the run checkpoint), as a reloaded tab does.
     1. a new run waits on its opening pick in the opening hub: the checkpoint holds the pick; after a refresh the title offers the run,
        and resuming shows the same three cards, with the same run id, map, gold and health
     2. a refresh in the middle of a Node resumes that Node from its start: the same Rooms (same random streams), the build and gold as they
        were when it was entered, and the shards its first Room paid are not paid twice
     3. what is still owed survives: a Closet reservation, a Lost & Found pass, a Mystery deposit (its Charm slot stays held), the Overtime
        choice, the frozen victory bracket and an open secret
     4. a damaged checkpoint is refused (the title offers nothing and nothing loads); the run's end clears it; a new run replaces it;
        practice keeps none
   Run: NODE_PATH=<folder with jsdom and three@0.128.0> node tests/run-resume.cjs [index.html] */
"use strict";
const fs = require("fs"),
  path = require("path");
const { makePage } = require("./net-lab.cjs");
const file = process.argv[2] || path.join(__dirname, "..", "index.html");
const html = fs.readFileSync(file, "utf8").replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK");
const HELP = `window.RT = (() => {
  function settleUi() { let n = 0; while (g.ui && n++ < 40) { if (g.ui === 'pick') choose(0); else if (g.ui === 'shop') leaveShop(); else break; } }
  function drive(n) { for (let i = 0; i < n; i++) { if (g.mode !== 'play') return; update(STEP); } }
  function inRoom() { return g.trans <= 0 && !g.roomDone && (g.scene === 'area' || g.scene === 'room' || g.scene === 'boss'); }
  function settle(max) { for (let i = 0; i < (max || 600); i++) { drive(1); if (g.mode !== 'play' || (g.trans <= 0 && (inRoom() || g.scene === 'hub'))) return; } }
  function winRoom() { if (g.scene === 'area') areaRoomEnd(true); else if (g.scene === 'boss') { const b = boss(); if (b && !b.dead) bossDie(b); } else roomEnd(true); }
  const room = () => ({ scene: g.scene, area: g.area || '', plan: (g.areaPlan || []).slice(), step: g.areaStep | 0, roomN: g.roomN | 0,
    foes: g.enemies.filter(e => !e.dead).map(e => (e.type || e.kind || '?') + '@' + e.x.toFixed(2) + ',' + e.z.toFixed(2)).sort().join(' '),
    props: g.props.filter(p => !p.dead).length });
  const who = () => ({ runId: g.runId, map: g.route && g.route.cm ? g.route.cm.map.id : '', at: g.route ? g.route.at : null, done: g.route ? g.route.done.length : null,
    gold: g.gold, hp: Math.round(g.p.hp), maxHp: g.p.maxHp, bl: JSON.stringify(g.bl), charms: JSON.stringify(g.charms), insp: g.insp, ui: g.ui, stage: g.stage, scene: g.scene,
    bracket: g.route && g.route.cm ? JSON.stringify(g.route.cm.run.bracket) : '' });
  return { settleUi, drive, settle, winRoom, room, who, inRoom };
})(); 'ok'`;
const checks = [];
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 900))); };
/* a page with this device storage (a reloaded tab) */
async function page(local, label) {
  const p = await makePage(file, label || "resume", { html, local });
  p.ev(HELP);
  const J = (body) => JSON.parse(p.ev("JSON.stringify((() => { " + body + " })())"));
  return { p, J };
}
const store = (p) => JSON.parse(p.ev("JSON.stringify(Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)])))"));

(async () => {
  /* 1. the opening pick */
  const A = await page({ bbi_route: "map" }, "A");
  const a0 = A.J(`startGame(1); return { who: RT.who(), pick: g.ui === 'pick' ? g.choices.map(c => c.id) : null, kind: g.pickKind };`);
  check("a new solo map run waits on its opening pick", a0.pick && a0.pick.length === 3 && a0.who.map, a0);
  A.J(`RT.drive(2); runAuto(true); return 1;`);
  const ck1 = JSON.parse(store(A.p).bbi_run || "null");
  check("the hub's checkpoint holds the run id, the map, the frozen bracket and the waiting pick", ck1 && ck1.kind === "hub" && ck1.runId === a0.who.runId && ck1.pick && JSON.stringify(ck1.pick.ids) === JSON.stringify(a0.pick) && ck1.flow.route.cm.map.id === a0.who.map, ck1 && { kind: ck1.kind, pick: ck1.pick });
  const B = await page(store(A.p), "B");
  const btn = B.J(`const b = document.getElementById('resumeRunBtn'); return { hidden: b.hidden, text: b.textContent };`);
  check("after a refresh the title offers the run", !btn.hidden && /Resume your run/.test(btn.text), btn);
  const b0 = B.J(`document.getElementById('resumeRunBtn').click(); return { who: RT.who(), pick: g.ui === 'pick' ? g.choices.map(c => c.id) : null, kind: g.pickKind, shown: !document.getElementById('pick').classList.contains('hidden') };`);
  check("resuming shows the same three cards for the same pick", b0.kind === a0.kind && JSON.stringify(b0.pick) === JSON.stringify(a0.pick) && b0.shown, { a0, b0 });
  check("the same run: run id, map, gold, health and bracket", ["runId", "map", "gold", "hp", "maxHp", "bracket", "at"].every((k) => b0.who[k] === a0.who[k]), { a: a0.who, b: b0.who });

  /* 3. what is still owed (made at the opening hub, then a refresh) */
  const o3 = B.J(`choose(0); RT.settleUi(); RT.drive(2);
    svcSet(RunServices.reserve(svc(), { t: 'charm', id: Object.keys(CH)[3] }, 9, 'closet:x').s);
    lfGrant('later:pass');
    const slot = 0; g.charms[slot] = g.charms[slot] || Object.keys(CH)[2];
    g.mys = Mystery.normRun({ v: Mystery.VERSION, run: String(g.runId), n: 1, offered: ['delivery'], visits: {}, marks: {}, paid: [],
      fx: [{ id: 'fx1', e: 'delivery', opt: 'take', kind: 'contract', state: 'active', made: 0, due: 9, tk: 'merchant', held: { t: 'charm', id: g.charms[slot], slot }, pay: [], comp: [], why: 'A delivery' }] }, String(g.runId));
    g.charms[slot] = null;
    (g.route.ot || (g.route.ot = {}))['nX'] = 'on';
    const sid = Object.keys(g.route.cm.map.sx ? g.route.cm.map.sx.puzzles : {})[0] || '';
    if (sid) { const r = CampaignSecrets.reveal(g.route.cm.map, g.route.cm.run, sid, 'test'); if (r.ok) g.route.cm = { map: g.route.cm.map, run: r.run }; }
    Object.assign(pfRun(), { met: true, unmask: true, xDone: true });   // Task 16's run record: the custodian met, an unmasking, the elevator used
    runAuto(true);
    return { who: RT.who(), held: mysHeld(), rsv: svc().rsv.length, pass: g.lfPass.slice(), sid, open: sid ? secOpen(sid) : false, kind: JSON.parse(localStorage.getItem('bbi_run')).kind };`);
  const X = await page(store(B.p), "X");
  const x1 = X.J(`const ok = runResume(); RT.drive(2); return { ok, who: RT.who(), held: mysHeld(), rsv: svc().rsv.length, pass: g.lfPass.slice(), ot: g.route.ot ? g.route.ot['nX'] : null, mys: g.mys ? Mystery.active(g.mys).map(f => f.id) : [], free: freeSlot(), pf: [pfRun().met, pfRun().unmask, pfRun().xDone], open: ${JSON.stringify(o3.sid)} ? secOpen(${JSON.stringify(o3.sid)}) : false };`);
  check("a Closet reservation, a Lost & Found pass, the Overtime choice, an open secret and a Mystery deposit (its slot held) survive a refresh",
    o3.kind === "hub" && x1.ok && x1.rsv === o3.rsv && x1.rsv >= 1 && x1.pass.indexOf("later:pass") >= 0 && x1.ot === "on" && JSON.stringify(x1.held) === JSON.stringify(o3.held) && x1.mys.indexOf("fx1") >= 0 && x1.held.indexOf(x1.free) < 0 && x1.open === o3.open, { o3, x1 });
  check("Task 16's run record survives too: the custodian met, the unmasking and the elevator used stay once per run", JSON.stringify(x1.pf) === "[true,true,true]", x1.pf);
  check("the frozen bracket, the run id and the place are the same after the refresh", x1.who.bracket === o3.who.bracket && x1.who.runId === o3.who.runId && x1.who.at === o3.who.at && x1.who.stage === o3.who.stage, { o3: o3.who, x1: x1.who });

  /* 2. a refresh in the middle of a Node */
  const b1 = B.J(`RT.settleUi(); RT.drive(2);
    const d = g.doors.find(x => x.kind === 'stop' && g.route.stops[x.stop].t === 'stretch'); if (!d) return { err: 'no Assignment door' };
    startTrans(() => hubGo(d)); RT.settle(); RT.settleUi(); RT.settle();
    return { who: RT.who(), room: RT.room(), total: META.total, ck: JSON.parse(localStorage.getItem('bbi_run')).kind };`);
  check("taking a door into an Assignment writes the Node's checkpoint", b1.ck === "enter" && b1.who.scene !== "hub", b1);
  const b2 = B.J(`RT.winRoom(); for (let i = 0; i < 400 && !g.rdoors && g.mode === 'play'; i++) { RT.settleUi(); RT.drive(1); } wkFlush(); return { who: RT.who(), total: META.total };`);
  check("the Node's first Room is won: shards are paid and the build or gold moved on", b2.total > b1.total && (b2.who.gold !== b1.who.gold || b2.who.bl !== b1.who.bl || b2.who.charms !== b1.who.charms), { b1: b1.who, b2: b2.who, t: [b1.total, b2.total] });
  const C = await page(store(B.p), "C");
  const c1 = C.J(`const t0 = META.total; const ok = runResume(); RT.settle(); return { ok, who: RT.who(), room: RT.room(), t0, total: META.total };`);
  check("resuming loads that Node from its start, with the same Room (same random streams)", c1.ok && c1.who.at === b1.who.at && c1.room.area === b1.room.area && JSON.stringify(c1.room.plan) === JSON.stringify(b1.room.plan) && c1.room.foes === b1.room.foes && c1.room.roomN === b1.room.roomN, { b: b1.room, c: c1.room });
  check("the build and gold are as they were when the Node was entered", c1.who.gold === b1.who.gold && c1.who.bl === b1.who.bl && c1.who.charms === b1.who.charms && c1.who.runId === b1.who.runId, { b1: b1.who, c1: c1.who });
  const c2 = C.J(`RT.winRoom(); for (let i = 0; i < 400 && !g.rdoors && g.mode === 'play'; i++) { RT.settleUi(); RT.drive(1); } wkFlush(); return { total: META.total };`);
  check("winning the same Room again pays no shards twice (each event settles once per profile)", c2.total === c1.total && c1.total === b2.total, { b2: b2.total, c1: c1.total, c2: c2.total });

  /* 4. a damaged checkpoint, the run's end, a new run, practice */
  const D = C;
  const bad = store(D.p); const ck = JSON.parse(bad.bbi_run); ck.flow.route.cm.map.nodes = { broken: 1 }; bad.bbi_run = JSON.stringify(ck);
  const E = await page(bad, "E");
  const e1 = E.J(`const b = document.getElementById('resumeRunBtn'); return { hidden: b.hidden, ok: runResume(), mode: g.mode, left: localStorage.getItem('bbi_run') };`);
  check("a damaged checkpoint is refused: the title offers nothing, nothing loads, and it is cleared", e1.hidden && e1.ok === false && e1.mode !== "play" && e1.left === null, e1);
  const d2 = D.J(`endRun(false); return { left: localStorage.getItem('bbi_run'), btn: document.getElementById('resumeRunBtn').hidden };`);
  check("the run's end clears the checkpoint", d2.left === null && d2.btn, d2);
  const d3 = D.J(`startGame(1); RT.drive(2); runAuto(true); const o = JSON.parse(localStorage.getItem('bbi_run')); return { id: o && o.runId, now: g.runId, old: ${JSON.stringify(c1.who.runId)} };`);
  check("a new run from the title replaces any saved one", d3.id === d3.now && d3.id !== d3.old, d3);
  const d4 = D.J(`newRun(1, { area: 'bullet', room: 0 }); RT.drive(3); localStorage.removeItem('bbi_run'); RT.drive(3); return { saved: runSave('enter', { stop: 0 }), left: localStorage.getItem('bbi_run') };`);
  check("practice keeps no checkpoint", d4.saved === false && d4.left === null, d4);

  const errs = [A, B, C, X, E].map((x) => x.p.errors).flat();
  check("no page errors", errs.length === 0, errs.slice(0, 3));
  const failed = checks.filter((x) => !x).length;
  console.log(failed ? failed + " FAILED" : "all passed");
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
