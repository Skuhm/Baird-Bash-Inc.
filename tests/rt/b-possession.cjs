// Runtime check 04.28 (games/bbi-evidence/runtime-59-sort.md): simultaneous projectile credit and role continuity in Possession, with 3
// independent browsers. The game credits a spirit's shot on the hero by finding the live spirit bullet at the hit's exact spot (hurtPlayer,
// Audit 2 E4.14). Two cases, each at one shared step:
//   overlap  the hero at 1 health; two spirit bullets (spirit P3's first, then P2's) on the hero's spot on the same step: the bullet that
//            lands decides the blow, so P3 takes the hero role, the same on every browser
//   role     P3 is now the hero; a bullet P3 fired while still a spirit lands on P3: no blow on oneself; the role passes to the next seat in
//            turn (or by damage), the same on every browser
// Test aids (listed in the result): spirit bullets made in place (addBullet, marked with the spirit's seat as a taken foe's shot is), the
// hero's health and i-frames set, all by scripted step at one shared step.
// Run: NODE_PATH=... CHROMIUM_PATH=... BUILD=<index.html> node tests/rt/b-possession.cjs <out dir> <commit label>
"use strict";
const { lab, sleep } = require("./lab.cjs");
const OUT = process.argv[2] || "/tmp/rt-poss", COMMIT = process.argv[3] || null;

(async () => {
  const L = await lab({ out: OUT, commit: COMMIT });
  const { check, note, until, shot, ev } = L;
  const rs = (P, e) => L.rs(P, e);
  const script = async (pages, body, tag, ahead = 60) => {
    const F = Math.ceil(((await L.frame(pages)) + ahead) / 4) * 4;
    for (const P of pages) await ev(P, `(() => { const A = window.__RB.atF = window.__RB.atF || {}, prev = A[${F}]; A[${F}] = () => { if (prev) prev(); { ${body} } }; })()`);
    await until(async () => (await Promise.all(pages.map((P) => rs(P, "RS.fin || Math.min(RS.f, MW.ok) > " + (F + 4))))).every(Boolean), 60000, (tag || "script") + " settle");
    return F;
  };
  const REC = "({ hero: g.pz.hero, lives: g.pz.lives, last: g.pz.last ? { from: g.pz.last.from, to: g.pz.last.to, how: g.pz.last.how, by: g.pz.last.by } : null, hp: Math.round(g.p.hp), dmg: g.pz.dmg.slice(), bullets: g.bullets.filter(b => !b.dead && b.pz >= 0).length })";
  const rec = async (pages, tag) => { const r = await L.at(pages, null, REC, tag, 40); return { same: r.same, s: r.recs[0] && JSON.parse(r.recs[0][Object.keys(r.recs[0])[0]] || "null"), recs: r.recs }; };
  const SHOTS = (list) => `{ for (const e of g.enemies) e.stag = Math.max(e.stag || 0, 2); for (const t of g.teles.slice()) cancelTele(t); clearList(g.bullets); g.waveT = 99; g.spawnT = 99;
    const h = g.p; h.hp = 1; h.iframe = 0; h.dashI = 0; g.windLeft = 0; for (const s of [${list.join(",")}]) { addBullet(h.x, h.z, 0, 0, false); const b = g.bullets[g.bullets.length - 1]; b.pz = s; b.dmg = 5; b.life = 0.5; } }`;
  try {
    L.section("04.28 Possession, 3 browsers");
    const R = await L.room(3, /Match: Possession/, { labels: ["P1-p", "P2-p", "P3-p"] });
    await R.start(2801);
    const pages = R.pages;
    await sleep(2000);
    /* the opening Inspiration of the hero, picked on its own screen */
    await pages[0].evaluate(() => { const c = document.querySelector("#cards > *"); if (c && window.__T.g.ui === "pick") c.click(); });
    await until(() => rs(pages[0], "!g.ui"), 20000, "hero's opening pick").catch(() => null);
    await sleep(2500);   /* past the start's i-frames */
    /* the crossroads has no flying shots: the hero's run goes into a brawl room first (sturdy, its foes held still at each scripted step) */
    L.aid("scripted step: the run enters a brawl room, the hero sturdy until the shot steps");
    await script(pages, "g.ui = null; g.queue = []; g.stage = 'floor'; g.area = null; g.mini = false; enterRoom({ kind: 'brawl', reward: 'bless' }); g.countT = 0; g.p.maxHp = g.p.hp = 5000;", "room");
    await sleep(2500);
    let s = await rec(pages, "start");
    note("start", s);
    check("04.28", "Possession starts with P1 as the hero on every browser", s.same && s.s && s.s.hero === 0, s.s);
    /* ---------- overlap: two spirits' bullets on the hero's spot on one step ---------- */
    L.aid("scripted step: the hero at 1 health; P3's bullet, then P2's, made on the hero's spot on the same step");
    await script(pages, SHOTS([2, 1]), "overlapping shots");
    await sleep(2500);
    const s1 = await rec(pages, "after overlap");
    note("after the overlapping shots", s1);
    await Promise.all(pages.map((P, i) => shot(P, "04.28-overlap-p" + (i + 1))));
    check("04.28", "two spirits' bullets on one step: the one that landed first (P3's) decides it, P3 is the hero by a blow, the same on every browser", s1.same && s1.s && s1.s.hero === 2 && s1.s.last && s1.s.last.how === "blow" && s1.s.last.by === 2 && s1.s.last.from === 0, s1.s);
    /* the new hero's own Inspiration pick, on its own screen */
    await pages[2].evaluate(() => { const c = document.querySelector("#cards > *"); if (c && window.__T.g.ui === "pick") c.click(); });
    await sleep(3000);   /* past the new hero's 2 s i-frames */
    /* ---------- role continuity: P3's own old shot lands on P3, now the hero ---------- */
    L.aid("scripted step: P3 (now the hero) at 1 health; a bullet marked as P3's own spirit shot lands on P3");
    await script(pages, SHOTS([2]), "own old shot");
    await sleep(2500);
    const s2 = await rec(pages, "after own shot");
    note("after P3's own old shot", s2);
    await Promise.all(pages.map((P, i) => shot(P, "04.28-role-p" + (i + 1))));
    const okRole = s2.s && s2.s.last && s2.s.last.from === 2 && s2.s.hero !== 2 && s2.s.last.how !== "blow";
    check("04.28", "a shot P3 fired as a spirit, landing after P3 became the hero, is no blow on oneself: the role passes on (in turn or by damage), the same on every browser", s2.same && okRole, s2.s);
    const h = await L.health(pages);
    check("04.28", "no desync, no error, no page error", L.healthy(h), h);
  } catch (e) {
    check("run", "the run finished without a test error", false, String((e && e.stack) || e));
    for (const P of L.pages) { try { await shot(P, "zz-stuck-" + P.label); } catch (e2) { /* closed */ } }
  }
  const bad = await L.finish("b-possession");
  process.exit(bad ? 1 : 0);
})();
