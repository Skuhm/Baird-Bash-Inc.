// Runtime check 07.92 (games/bbi-evidence/runtime-59-sort.md): simultaneous statuses under rollback, co-op with 2 browsers. The friend's
// messages run 150 ms late (lab lag), so the host keeps guessing the friend's presses and rolling back. On one shared step both heroes put
// statuses on the same foe: both an Ember stack, the host a Volt stack too, the friend a chill. After the run settles every browser must
// show that foe with the same stacks and the same owners, each status applied once (no stack added again by a replay).
// Test aids (listed in the result): a fight room entered and the statuses applied by scripted step at one shared step (each status through
// the game's own addStatus / chillFoe as that hero, the way a hit applies it); lab lag.
// Run: NODE_PATH=... CHROMIUM_PATH=... BUILD=<index.html> node tests/rt/b-statuses.cjs <out dir> <commit label>
"use strict";
const { lab, sleep } = require("./lab.cjs");
const OUT = process.argv[2] || "/tmp/rt-st", COMMIT = process.argv[3] || null;

(async () => {
  const L = await lab({ out: OUT, commit: COMMIT });
  const { check, note, until, shot, ev } = L;
  const rs = (P, e) => L.rs(P, e);
  const script = async (pages, body, tag, ahead = 60) => {
    const F = Math.ceil(((await L.frame(pages)) + ahead) / 4) * 4;
    for (const P of pages) await ev(P, `(() => { const A = window.__RB.atF = window.__RB.atF || {}, prev = A[${F}]; A[${F}] = () => { if (prev) prev(); { ${body} } }; })()`);
    await until(async () => (await Promise.all(pages.map((P) => L.settled(P)))).every((x) => x > F + 4), 60000, (tag || "script") + " settle");
    return F;
  };
  const FOE = "(window.__stE !== undefined ? g.enemies.find(e => e.id === window.__stE) : null)";
  const OWN = "(o => o ? window.__RS.pls.indexOf(o) : -1)";
  try {
    L.section("07.92 co-op, statuses on one step under rollback");
    const R = await L.room(2, /Match: Co-op/, { labels: ["H-st", "G-st"] });
    await R.start(9201, /^Start Level 1/);
    const pages = R.pages;
    for (const [i, P] of pages.entries()) await L.pilot(P, { coop: true, pick: i, stay: true, hold: true, buy: -1 });
    await until(async () => (await Promise.all(pages.map((P) => rs(P, "!g.ui && g.scene === 'hub'")))).every(Boolean), 60000, "opening picks");
    await L.stopPilots(pages);
    L.aid("scripted step: a brawl room is entered with sturdy heroes, the room clock held");
    await script(pages, "g.ui = null; g.queue = []; g.stage = 'floor'; g.area = null; g.mini = false; enterRoom({ kind: 'brawl', reward: 'bless' }); g.countT = 0; for (const h of g.ps) { h.maxHp = h.hp = 5000; }", "room");
    await until(async () => (await Promise.all(pages.map((P) => rs(P, "g.enemies.filter(e => !e.dead && !(e.spawnT > 0)).length")))).every((n) => n > 0), 30000, "foes up");
    L.aid("lab lag: the friend's messages go out 150 ms late (±50 ms), so the host predicts and rolls back");
    await L.net(pages[1], { lag: 150, jit: 50 });
    /* both heroes keep pressing (the friend walks in circles) so its real presses differ from the host's guesses */
    await pages[1].evaluate(() => { let t = 0; window.__wig = setInterval(() => { t++; const I = window.__T.input; I.moveX = Math.sin(t / 3); I.moveY = Math.cos(t / 4); }, 50); });
    await sleep(2500);
    const roll0 = await Promise.all(pages.map((P) => rs(P, "RS.rolls | 0")));
    L.aid("scripted step: on one step the host's hero adds Ember and Volt, the friend's hero adds Ember and a chill, all on the same foe");
    const F = await script(pages, `{ const e = g.enemies.filter(o => !o.dead && !(o.spawnT > 0)).sort((a, b) => a.id - b.id)[0]; if (e) { window.__stE = e.id; e.hp = e.maxHp = 99999;
        const h = window.__RS.pls[0], f = window.__RS.pls[1];
        withP(h, () => { addStatus(e, 'ember'); addStatus(e, 'volt'); });
        withP(f, () => { addStatus(e, 'ember'); chillFoe(e, { rank: 1, secs: 4 }); });
        window.__stF = window.__RS.simF; window.__stN = (window.__stN | 0) + 1; } }`, "statuses", 90);
    await sleep(1500);
    const roll1 = await Promise.all(pages.map((P) => rs(P, "RS.rolls | 0")));
    const sims = await Promise.all(pages.map((P) => rs(P, "window.__stN | 0")));
    /* the foe's statuses at one settled step, a few frames after they were put on */
    const r = await L.at(pages, null, `(() => { const e = ${FOE}; return e ? { id: e.id, burn: e.burn | 0, burnOwner: ${OWN}(e.burnOwner), shock: e.shock | 0, shockOwner: ${OWN}(e.shockOwner), slow: +(e.slow || 0).toFixed(2), slowOwner: ${OWN}(e.slowOwner), slowT: +(e.slowT || 0).toFixed(1) > 0, stBy: ${OWN}(e.stBy) } : null; })()`, "status read", 30);
    const recs = r.recs.map((x) => x && JSON.parse(x["0"] || "null"));
    note("statuses on the foe at one settled step", { F, recs, rolls: { before: roll0, after: roll1 }, simulatedTimes: sims });
    check("07.92", "rollbacks happened around the step (the host rolled back while the statuses went on)", roll1.some((n, i) => n > roll0[i]), { before: roll0, after: roll1 });
    check("07.92", "both browsers show the foe with the same statuses and the same owners after the run settles", r.same && recs[0], recs);
    const s = recs[0] || {};
    check("07.92", "each status applied once: two Ember stacks (one per hero), one Volt stack, a chill", s.burn === 2 && s.shock === 1 && s.slow > 0 && s.slowT, s);
    check("07.92", "owners follow who applied last on that step: Ember the friend's, Volt the host's, the chill the friend's", s.burnOwner === 1 && s.shockOwner === 0 && s.slowOwner === 1, s);
    await pages[1].evaluate(() => { clearInterval(window.__wig); const I = window.__T.input; I.moveX = I.moveY = 0; });
    const h = await L.health(pages);
    check("07.92", "no desync, no error, no page error", L.healthy(h), h);
    await Promise.all(pages.map((P, i) => shot(P, "07.92-p" + (i + 1))));
  } catch (e) {
    check("run", "the run finished without a test error", false, String((e && e.stack) || e));
    for (const P of L.pages) { try { await shot(P, "zz-stuck-" + P.label); } catch (e2) { /* closed */ } }
  }
  const bad = await L.finish("b-statuses");
  process.exit(bad ? 1 : 0);
})();
