/* Audit 2 recovery round (BBI-Audit-2-Recovery.md at 75b19cd): its reproductions Y1, Y2, Y3 and Y6, exactly as given, as permanent
   regression checks. jsdom, on isolated device stores; no real profile or account is touched (the account is a stand-in object).
     Y1 a victory whose save fails: the run's counters were rolled back while the Personnel File kept the win, and the run's checkpoint was
        already gone, so nothing could recover it. Checked WITHOUT delivering the result again, then with a duplicate delivery.
     Y2 a shared run: an unrelated room payout's failed write marked every confirmed event for the device's waiting list, so a boss payout
        whose defeat record was not yet confirmed was stored alone and saved alone after reloads.
     Y3 the local save refused and the account save rejected later: starting the account write counted as saved, so the reward left the
        waiting list and nothing durable held it.
     Y6 histories past 10,000 fingerprints: the oldest run result or profile key counted again.
   A reload is a new page on the stores the last page left. Save failures come from a test-only hook added to the served copy
   (window.__saveFail, read at the top of saveMeta); the game itself is unchanged by it.
   Run: NODE_PATH=<jsdom, three@0.128.0> node tests/recovery-defects.cjs [index.html] */
"use strict";
const fs = require("fs"), path = require("path");
const { makePage, sleep } = require("./net-lab.cjs");
const file = process.argv[2] || path.join(__dirname, "..", "index.html");
process.env.BUILD = process.env.BUILD || file;
const SAVE = "charmcrawl.save.v1", PEND = "bbi_wk_pend", PVP = "bbi_pvp_pend", RUN = "bbi_run";
const src = fs.readFileSync(file, "utf8").replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK");
const HOOK_AT = "function saveMeta() {\n";
if (src.indexOf(HOOK_AT) < 0) throw Error("saveMeta not found");
const html = src.replace(HOOK_AT, HOOK_AT + "  if (typeof window !== 'undefined' && window.__saveFail && window.__saveFail()) return false;   // test-only hook\n");
const checks = [];
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 1500))); };
let pageN = 0;
const errs = [];
/* a page on the given stores; o.localRefuse: storage refuses writes to these keys (the rest stay writable) */
async function page(store, o) {
  o = o || {};
  const p = await makePage(file, "rd" + pageN++, { html, before: (w) => {
    for (const [k, v] of Object.entries(store || {})) if (v !== null && v !== undefined) w.localStorage.setItem(k, v);
    if (o.localRefuse) { const S = w.Storage.prototype, set0 = S.setItem; S.setItem = function (k, v) { if (this === w.localStorage && o.localRefuse.indexOf(k) >= 0) throw new Error("refused"); return set0.apply(this, arguments); }; }
  } });
  await sleep(250);
  p.J = (body) => JSON.parse(p.ev("JSON.stringify((() => { " + body + " })())"));
  p.store = () => p.J(`const s = {}; for (const k of ${JSON.stringify([SAVE, PEND, PVP, RUN])}) s[k] = localStorage.getItem(k); return s`);
  return p;
}
const done = (p) => { if (p.errors.length) errs.push(...p.errors.slice(0, 2)); p.close(); };
const READ = `const d = (() => { try { return JSON.parse(localStorage.getItem('${SAVE}') || 'null'); } catch (e) { return null; } })();
  const pf = (x) => x && x.pf ? { runs: (x.pf.hist || []).length, runKey: (x.pf.ids || []).some(k => /^run:/.test(k)) } : null;
  return { mem: { wins: META.wins | 0, runs: META.runs | 0, shards: META.shards | 0, beat: META.risk.beat.slice(), pf: pf(META) },
    saved: d ? { wins: d.wins | 0, runs: d.runs | 0, shards: d.shards | 0, beat: (d.risk && d.risk.beat) || [], pf: pf(d) } : null,
    pend: JSON.parse(localStorage.getItem('${PEND}') || '[]').map(e => e.t).sort().join(','), run: localStorage.getItem('${RUN}') !== null }`;

(async () => {
  /* ======================= Y1 ======================= */
  /* the audit's steps: a blank solo run, opening picks resolved; only the first save that holds wins = 1 fails; endRun(true); every later
     write allowed; reload. Nothing delivers the result again */
  {
    const a = await page({});
    const r = a.J(`startGame(1); while (g.ui === 'pick') choose(0); g.practice = false; if (g.route) g.route.test = false;
      const seen = []; let failed = false;
      window.__saveFail = () => { seen.push([META.wins | 0, META.runs | 0]); if (!failed && (META.wins | 0) === 1) { failed = true; return true; } return false; };
      endRun(true); window.__saveFail = null;
      return { mode: g.mode, seen, run: g.runId }`);
    const st = a.store(); done(a);
    const b = await page(st); const r1 = b.J(READ); const stb = b.store(); done(b);
    const c = await page(stb); const r2 = c.J(READ);
    /* a duplicate delivery of the same result afterwards counts nothing */
    const dup = c.J(`startGame(1); while (g.ui === 'pick') choose(0); g.practice = false; if (g.route) g.route.test = false; g.runId = ${JSON.stringify(r.run)};
      const w0 = META.wins, h0 = (META.pf.hist || []).length; metaRunEnd(true); pfRunEnd(true); return { w0, w1: META.wins, h0, h1: (META.pf.hist || []).length }`);
    done(c);
    /* the Personnel File records the run by its Employment History line (and, until the run is closed, its "run:" key; closing folds the
       key into the run's fingerprint) */
    const pfWin = (x) => !!(x && x.pf && (x.pf.runKey || x.pf.runs >= 1));
    check("Y1 the audit's case: the results screen says win, and after reloads with no second delivery the run counts (1 win, 1 run) wherever the Personnel File records it",
      r.mode === "win" && r1.mem.wins === 1 && r1.mem.runs === 1 && r2.saved && r2.saved.wins === 1 && r2.saved.runs === 1 && pfWin(r2.mem) === (r2.mem.wins === 1), { r, r1, r2 });
    check("Y1 the Personnel File's run record and the campaign counters agree in every state seen (both or neither)",
      [r1.mem, r1.saved, r2.mem, r2.saved].every((x) => !x || pfWin(x) === (x.wins >= 1)), { r1, r2 });
    check("Y1 the same result delivered again after recovery counts nothing", dup.w1 === dup.w0 && dup.h1 === dup.h0, dup);
  }

  /* ======================= Y2 ======================= */
  /* the audit's steps: followup-defects' staggered shared-run case, an unrelated room payout at step 8 in front of a boss payout at step 10
     and its defeat record at step 12; profile saves refused, the waiting list writable; wkFlush(11); reload before step 12 confirms */
  {
    const a = await page({});
    const r = a.J(`startGame(1); while (g.ui === 'pick') choose(0); g.wkEv = []; WK_PEND = []; const R = 'Y2run', s0 = META.shards;
      WKNET.on = () => true; WKNET.me = () => 0;
      g.wkEv.push({ t: 'room', c: 0, k: R + ':5:2:room', pr: 0, ps: [0], f: 8 }, { t: 'boss', z: 'vault', d: 0, k: R + ':6:4:boss', pr: 0, ps: [0], f: 10 },
        { t: 'rk', id: 'beat:main:vault', x: 'beat:main:vault', k: R + ':6:4:rk:beat:main:vault', pr: 0, ps: [0], f: 12 });
      window.__saveFail = () => true; wkFlush(11); window.__saveFail = null;
      return { s0, pend: JSON.parse(localStorage.getItem('${PEND}') || '[]').map(e => e.k) }`);
    const st = a.store(); done(a);
    const read = (p) => p.J(`return { shards: META.shards | 0, boss: META.wk.sk.indexOf('Y2run:6:4:boss') >= 0, rk: META.wk.sk.indexOf('Y2run:6:4:rk:beat:main:vault') >= 0,
      vault: META.risk.beat.indexOf('main:vault') >= 0, room: META.wk.sk.indexOf('Y2run:5:2:room') >= 0, pend: JSON.parse(localStorage.getItem('${PEND}') || '[]').map(e => e.t).join(',') }`);
    const b = await page(st); const r1 = read(b); const stb = b.store(); done(b);
    const c = await page(stb); const r2 = read(c); done(c);
    const whole = (x) => x.boss === x.rk && x.rk === x.vault;
    check("Y2 the audit's case: after two reloads the boss payout and its defeat record are saved together or not at all (never 50 shards and both payout keys with no vault defeat)",
      whole(r1) && whole(r2), { r, r1, r2 });
    check("Y2 the device's waiting list never holds part of an encounter whose other events were not confirmed", r.pend.indexOf("Y2run:6:4:boss") < 0 || r.pend.indexOf("Y2run:6:4:rk:beat:main:vault") >= 0, r);
    check("Y2 the unrelated room payout, confirmed and written to the waiting list, is recovered on the reload", r1.room, r1);
  }

  /* ======================= Y3 ======================= */
  /* the audit's steps: only the local save refused (the waiting list writable), an account whose save returns a rejected promise; a swarm
     boss won; the rejection allowed to land; reload before any retry */
  {
    const a = await page({}, { localRefuse: [SAVE] });
    const r = a.J(`startGame(1); while (g.ui === 'pick') choose(0); g.wkEv = []; WK_PEND = []; g.practice = false; if (g.route) g.route.test = false;
      SAVE.doc = { set: () => Promise.reject(new Error('account rejected')) };
      const s0 = META.shards; g.area = 'swarm'; g.roomN = 4; wkAreaWin(false, true, false);
      window.__y3 = { s0, gain: META.shards - s0, beat: META.risk.beat.indexOf('main:swarm') >= 0 }; return 1`);
    await sleep(50);   // the rejection lands
    const r0 = a.J(`return Object.assign({}, window.__y3, { dirty: !!SAVE.dirty, pend: JSON.parse(localStorage.getItem('${PEND}') || '[]').map(e => e.t).sort().join(',') })`);
    const st = a.store(); done(a);
    const b = await page(st); const r1 = b.J(READ); const stb = b.store(); done(b);
    const c = await page(stb); const r2 = c.J(READ); done(c);
    check("Y3 the audit's case: with the local save refused and the account save rejected, the boss payout and its record stay on the device's waiting list",
      r0.pend === "boss,rk", r0);
    check("Y3 after the reload (no retry before it) the payout and the defeat record are both saved, once, and stay after another reload",
      r1.saved && r1.saved.shards >= r0.gain && r1.saved.beat.indexOf("main:swarm") >= 0 && r1.pend === "" && r2.saved && r2.saved.shards === r1.saved.shards, { r0, r1, r2 });
  }

  /* ======================= Y6 ======================= */
  /* the audit's probes: 10,001 counted runs and 10,001 profile keys, saved and reloaded, then the oldest delivered again */
  {
    const a = await page({});
    const st0 = a.J(`let d = { runs: 0, wins: 0, ended: [] }; for (let i = 0; i < 10001; i++) d = CampaignMap.recordEnd(d, { runId: 'y6r' + i, end: 'win' }).save;
      META.runs = d.runs; META.wins = d.wins; META.ended = d.ended; META.endH = d.endH;
      let P = Personnel.blank(); for (let i = 0; i < 10001; i++) P = Personnel.bump(P, 'pvp', 1, 'm' + i + ':duel').prof; META.pf = P; saveMeta();
      return { wins: META.wins, pvp: META.pf.c.pvp }`);
    const st = a.store(); done(a);
    const b = await page(st);
    const r = b.J(`startGame(1); while (g.ui === 'pick') choose(0); g.practice = false; if (g.route) g.route.test = false;
      const w0 = META.wins; g.runId = 'y6r0'; metaRunEnd(true); const w1 = META.wins; g.runId = 'y6r5000'; metaRunEnd(true);
      const p0 = META.pf.c.pvp | 0; pfMatch(true, 'duel', '0'); pfMatch(true, 'duel', '5000'); const p1 = META.pf.c.pvp | 0;
      return { w0, w1, w2: META.wins, p0, p1 }`);
    done(b);
    check("Y6 10,001 counted runs: the oldest run's result delivered again counts nothing", r.w1 === r.w0 && r.w2 === r.w0, { st0, r });
    check("Y6 10,001 profile keys: the oldest competitive win delivered again counts nothing", r.p1 === r.p0, { st0, r });
  }

  check("no page errors", !errs.length, errs.slice(0, 4));
  const ok = checks.every(Boolean);
  console.log((ok ? "ALL PASS " : "FAILED ") + checks.filter(Boolean).length + "/" + checks.length);
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
