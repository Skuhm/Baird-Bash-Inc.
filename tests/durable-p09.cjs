/* Audit 2 P0-09 (07.41-07.43): durable Workshop settlement, in jsdom on an isolated device store (no real profile is touched).
     1. atomic encounter settlement: a boss payout and the blueprint it found settle in one write; a failed write saves neither,
        the retry saves both, once
     2. a failed write survives a closed page: the unsaved events are kept on the device and the next page load settles them, once
     3. a retired run: once the settled-key history drops every key of a run, that run's id is remembered, and a replay of one of its
        events pays nothing; the current run still pays; long event keys survive a reload
   Run: NODE_PATH=<folder with jsdom and three@0.128.0> node tests/durable-p09.cjs [index.html] */
"use strict";
const fs = require("fs"), path = require("path");
const { makePage, sleep } = require("./net-lab.cjs");
const file = process.argv[2] || path.join(__dirname, "..", "index.html");
const html = fs.readFileSync(file, "utf8").replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK");
const checks = [];
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 1200))); };
(async () => {
  const p = await makePage(file, "p09", { html });
  await sleep(200);
  const J = (body) => JSON.parse(p.ev("JSON.stringify((() => { " + body + " })())"));
  const bp = J("return WORK.find(w => w.cat === 'disc' && !mlv(w.id)).id");
  const r1 = J(`startGame(1); while (g.ui === 'pick') choose(0);
    const s0 = META.shards, k = g.runId + ':1:4:';
    g.wkEv = []; WK_FAIL = 1;
    g.wkEv.push({ t: 'boss', k: k + 'boss', z: 'swarm', d: 0, pr: 0, ps: [0], f: -1 }, { t: 'bp', k: k + 'bp', id: ${JSON.stringify(bp)}, pr: 0, ps: [0], f: -1 });
    const first = wkFlush(Infinity);
    const mid = { shards: META.shards - s0, bp: META.wk.bp.indexOf(${JSON.stringify(bp)}) >= 0, sk: META.wk.sk.filter(x => x.indexOf(k) === 0).length, wf: g.wkEv.map(e => e.wf | 0).join('') };
    const second = wkFlush(Infinity); wkFlush(Infinity);
    return { first, second, mid, shards: META.shards - s0, bp: META.wk.bp.indexOf(${JSON.stringify(bp)}) >= 0, sk: META.wk.sk.filter(x => x.indexOf(k) === 0).length };`);
  check("one encounter's payout and blueprint: a failed write saves neither, the retry saves both, once",
    !r1.first && r1.mid.shards === 0 && !r1.mid.bp && r1.mid.sk === 0 && r1.mid.wf === "11" && r1.second && r1.shards > 0 && r1.bp && r1.sk === 2, r1);
  const r2 = J(`const s0 = META.shards, k = g.runId + ':2:9:'; WK_FAIL = 3;
    g.wkEv.push({ t: 'room', k: k + 'room', pr: 0, ps: [0], f: -1 });
    const ok = wkFlush(Infinity);
    return { ok, stored: JSON.parse(localStorage.getItem('bbi_wk_pend') || '[]').map(e => e.k), k: k + 'room', s0, save: localStorage.getItem(SAVE_KEY) };`);
  check("a failed write is kept on the device", !r2.ok && r2.stored.indexOf(r2.k) >= 0, r2);
  /* a closed page: a new page on the same device store */
  const pend = J("return localStorage.getItem('bbi_wk_pend')"), save = J("return localStorage.getItem(SAVE_KEY)");
  p.close();
  const q = await makePage(file, "p09b", { html, before: (w) => { w.localStorage.setItem("charmcrawl.save.v1", save); w.localStorage.setItem("bbi_wk_pend", pend); } });
  await sleep(300);
  const K = (body) => JSON.parse(q.ev("JSON.stringify((() => { " + body + " })())"));
  const r3 = K(`return { sk: META.wk.sk.indexOf(${JSON.stringify(r2.k)}) >= 0, left: localStorage.getItem('bbi_wk_pend'), pend: WK_PEND.length, shards: META.shards };`);
  check("the next page load settles it and clears the device copy", r3.sk && !r3.left && r3.pend === 0 && r3.shards > 0, r3);
  const r4 = K(`const s0 = META.shards, before = META.wk.sk.slice();
    WK_PEND.push({ t: 'room', k: ${JSON.stringify(r2.k)}, pr: 0, ps: [0], f: -1, wf: 1 }); wkFlush(0);
    return { again: META.shards - s0 };`);
  check("settled once: the same event again pays nothing", r4.again === 0, r4);
  const r5 = K(`startGame(1); while (g.ui === 'pick') choose(0);
    const W = META.wk; W.sk = []; for (let i = 0; i < 20; i++) W.sk.push('rOldRun:' + i + ':1:room'); for (let i = 0; i < 570; i++) W.sk.push('rMid:' + i + ':1:room');
    const s0 = META.shards; g.wkEv = [];
    for (let i = 0; i < 30; i++) g.wkEv.push({ t: 'room', k: g.runId + ':' + i + ':1:room' + 'x'.repeat(40), pr: 0, ps: [0], f: -1 });
    wkFlush(Infinity);
    const paid = META.shards - s0, retired = W.oldR.indexOf('rOldRun') >= 0, midRetired = W.oldR.indexOf('rMid') >= 0, kept = W.sk.length;
    const s1 = META.shards; g.wkEv.push({ t: 'room', k: 'rOldRun:3:1:room', pr: 0, ps: [0], f: -1 }); wkFlush(Infinity);
    const replay = META.shards - s1;
    const long = wkClean(JSON.parse(JSON.stringify(W))).sk.filter(x => x.length > 40).length;
    return { paid, retired, midRetired, kept, replay, long };`);
  check("a run whose keys have all been retired is remembered; a replay of its event pays nothing; the current run's 30 events pay",
    r5.paid > 0 && r5.retired && r5.kept === 600 && r5.replay === 0 && !r5.midRetired, r5);
  check("long event keys survive a reload of the record", r5.long === 30, r5);
  check("no page errors", !q.errors.length, q.errors.slice(0, 3));
  const fails = checks.filter((x) => !x).length;
  console.log(fails ? "\n" + fails + " failed" : "\nall " + checks.length + " passed");
  q.close(); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
