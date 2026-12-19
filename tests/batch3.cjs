/* Audit 2 after Task 17, batch 3: offer history and Arena integrity, in jsdom.
     1. 07.90/07.106: a Duo counts as seen only when it is on cards the hero is shown; lists drawn and cut (a shop shelf, a
        preview) record nothing
     2. 04.17: a hit that does not land never takes a center boss's kill credit (Arena, real match lab)
     3. 04.29: a milestone with no card left pays the usual 8 gold instead of an empty pick; a refused claim is said and recorded
   Run: NODE_PATH=<folder with jsdom and three@0.128.0> node tests/batch3.cjs */
"use strict";
const fs = require("fs"), path = require("path");
const { makePage, sleep } = require("./net-lab.cjs");
const { lab } = require("./lab-kit.cjs");
const file = path.join(__dirname, "..", "index.html");
const html = fs.readFileSync(file, "utf8").replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK");
const checks = [];
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 900))); };
(async () => {
  {
    const p = await makePage(file, "b3", { html });
    await sleep(200);
    const r = JSON.parse(p.ev(`JSON.stringify((() => { startGame(1); while (g.ui === 'pick') choose(0);
      g.bl = {}; g.bl.kindling = 1; g.bl.splash = 1; g.fams = ['ember', 'tide']; g.syn.duoSeen = {};
      let drawn = 0; for (let i = 0; i < 40; i++) { const l = powerChoices(false); if (l.some(P => P.duo)) drawn++; powerChoices(false).filter(P => !P.duo); }
      const afterDraws = JSON.stringify(g.syn.duoSeen);
      let shown = null; for (let i = 0; i < 60 && !shown; i++) { g.queue = ['bless']; g.ui = null; openNextPick(); if (g.ui === 'pick' && g.choices.some(P => P.duo)) shown = g.choices.find(P => P.duo).id; else { g.ui = null; g.choices = []; } }
      return { drawn, afterDraws, shown, seen: JSON.stringify(g.syn.duoSeen) };
    })())`));
    check("Duos drawn for lists that are cut or never shown are not counted as seen", r.drawn > 0 && r.afterDraws === "{}", r);
    check("a Duo on cards the hero is shown is counted as seen", !!r.shown && r.seen.indexOf(r.shown) >= 0, r);
    check("no page errors", !p.errors.length, p.errors.slice(0, 3));
    p.close();
  }
  {
    const T = await lab("arena", 2, {});
    T.L("L.clearUi()");
    T.L(`L.reach(L.at(0, () => {
      const A = g.arn, B = A.bosses.find(b => !b.done), e = B && g.enemies.find(o => o.id === B.id && !o.dead);
      if (!e) { window.__b3 = { err: 'no boss' }; return; }
      A.bk[B.rid] = 1;
      const t = e.type, st = e.st, off = e.off, sp = e.spawnT; e.type = 'keeper'; e.st = 'intro';
      const landed = withP(L.hero(0), () => damageEnemy(e, 5, 0, 0, 0, null));
      const after = A.bk[B.rid];
      e.type = t; e.st = st; e.off = false; e.spawnT = 0;
      const hp = e.hp, ok2 = withP(L.hero(0), () => damageEnemy(e, 1, 0, 0, 0, null));
      e.hp = Math.max(e.hp, hp); e.off = off; e.spawnT = sp;
      window.__b3 = { landed, after, ok2, now: A.bk[B.rid] };
    }))`);
    const r = T.J("window.__b3");
    check("a hit that does not land leaves the boss's kill credit where it was; a hit that lands takes it", r.landed === false && r.after === 1 && r.ok2 === true && r.now === 0, r);
    const spot = T.J(`(() => { for (let x = -30; x <= 30; x += 0.5) for (let z = -30; z <= 30; z += 0.5) { const l = RS.T.arLoc(x, z); if (l && l.sector === 0 && l.room === 'room1') return [x, z]; } return null; })()`);
    T.L(`L.reach(L.at(0, () => {
      const A = g.arn, q = L.hero(0), S = A.sec[0], g0 = walletOf(q);
      q.x = ${spot ? spot[0] : 0}; q.z = ${spot ? spot[1] : 0};
      const keep = POWERS.slice(), keepD = DUOS.slice(); POWERS.length = 0; DUOS.length = 0;
      try { S.want.push('room1'); RS.T.arClaims(); } finally { POWERS.push(...keep); DUOS.push(...keepD); }
      window.__b3b = { gold: walletOf(q) - g0, pq: A.pq[0].length, got: A.got[0].slice(), rej: A.rej || [], want: S.want.length };
    }))`);
    const r2 = T.J("window.__b3b");
    check("a milestone with no card left pays 8 gold and opens no empty pick", r2.gold === 8 && r2.pq === 0 && r2.got.indexOf("room1") >= 0, r2);
    check("no page errors", !T.P.errors.length, T.P.errors.slice(0, 3));
    T.P.close();
  }
  const fails = checks.filter((x) => !x).length;
  console.log(fails ? "\n" + fails + " failed" : "\nall " + checks.length + " passed");
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
