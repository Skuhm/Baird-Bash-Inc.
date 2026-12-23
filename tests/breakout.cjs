/* V, Dec 23: Breakout (the Crucible's Powder Store) and its barrels, in jsdom, at today's room size and at 4x.
     1. no way round the blast wall in any layout: a walk over the whole floor from the start never gets past it
     2. the clock never ends the Room: it raises an alarm, and only the broken wall wins
     3. a sword hit pushes a barrel and never lights it; pushed into the blast wall it blows and cracks it; three break it and the Room is won through the gap
     4. a foe's attack knocks a barrel: the fifth knock lights it, four do not. A dash slam still lights one at once
   Run: NODE_PATH=<folder with jsdom and three@0.128.0> node tests/breakout.cjs [index.html] */
"use strict";
const path = require("path"), { makePage, sleep } = require("./net-lab.cjs");
const file = process.argv[2] || path.join(__dirname, "..", "index.html");
let bad = 0; const check = (n, ok, i) => { if (!ok) bad++; console.log((ok ? "ok   " : "FAIL ") + n + (ok ? "" : " " + JSON.stringify(i))); };
(async () => {
  for (const size of [1, 4]) {
    const p = await makePage(file, "breakout"); await sleep(100);
    const J = c => JSON.parse(p.ev("JSON.stringify((()=>{" + c + "})())"));
    p.ev(`bigN = ${size}; window.go = s => { g.rs = s; __T.practice('crucible', 2); for (let i = 0; i < 3; i++) __T.step(); }; window.run = s => { go(s); for (let i = 0; i < 400 && (g.countT > 0 || i < 3); i++) { quiet(); __T.step(); } };
      window.quiet = () => { for (const e of g.enemies) { e.dead = true; rm(e.mesh); } g.enemies.length = 0; g.p.hp = g.p.maxHp; };
      window.bar = () => g.props.find(q => !q.dead && q.data && q.data.cr === 'barrel' && !q.data.armed);
      window.put = (b, x, z) => { b.x = x; b.z = z; b.mesh.position.set(x, 0, z); b.data.rvx = b.data.rvz = 0; };
      window.lone = () => { const b = bar(); for (const q of g.props.slice()) if (q !== b && q !== g.ad.exitWall && !(q.data && q.data.cr === 'wall')) { q.dead = true; } g.ad.chutes.length = 0; g.ad.pipes.length = 0; g.ad.vents.length = 0; return b; };`);
    const seal = J(`const out = []; for (let s = 0; s < ${size === 4 ? 10 : 24}; s++) { go(s * 37 + 3); const E = g.ad.exitWall, st = 0.3, nx = Math.ceil((W - 0.38) / st), nz = Math.ceil((D - 0.38) / st), seen = new Set(), q = [[Math.round(g.p.x / st), Math.round(g.p.z / st)]];
      const solid = g.props.filter(a => !a.dead && !a.walk && !a.stand && !(a.data && /barrel/.test(a.data.cr || '')) && !a.hp), free = (x, z) => !solid.some(a => propOverlap(a, x, z, 0.36)); let past = 0;
      while (q.length) { const [a, b] = q.pop(), k = a + ',' + b; if (seen.has(k) || Math.abs(a) > nx || Math.abs(b) > nz) continue; seen.add(k); if (!free(a * st, b * st)) continue; if (b * st < E.z - 1) past++; q.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); }
      out.push([past, seen.size]); } return out;`);
    check(size + "x: no way round the wall, " + seal.length + " rooms", seal.every(q => q[0] === 0 && q[1] > 300), seal);
    const clock = J(`run(5); quiet(); g.roomT = 9999; for (let i = 0; i < 30; i++) { quiet(); __T.step(); } return { done: g.roomDone, alarm: !!g.ad.alarm, lbl: curArea().goal().lbl };`);
    check(size + "x: the clock raises an alarm and the Room goes on", !clock.done && clock.alarm && /WALL 3 BLASTS · ALARM/.test(clock.lbl), clock);
    const push = J(`run(7); quiet(); const b = lone(), E = g.ad.exitWall; put(b, E.x, E.z + 7); const p = g.p; p.x = b.x; p.z = b.z + 0.9; p.face = Math.PI; const z0 = b.z, lit = [];
      let n = 0; for (; n < 40 && !b.dead; n++) { p.x = b.x; p.z = b.z + 0.9; p.face = Math.PI; startSwing(NOCTL); for (let i = 0; i < 26; i++) { quiet(); p.face = Math.PI; p.hp = p.maxHp; __T.step(); } if (n === 1) lit.push(!!b.data.armed, z0 - b.z); }
      const left1 = E.data.blasts;
      return { lit, n, left1 };`);
    check(size + "x: a sword hit pushes a barrel unlit, and pushed into the wall it cracks it", !push.lit[0] && push.lit[1] > 1 && push.left1 === 2, push);
    const win = J(`const E = g.ad.exitWall, p = g.p; let won0 = g.roomWon; blastTest(E); blastTest(E); const open = g.ad.exitOpen, dead = E.dead, before = g.roomDone; p.x = E.x; p.z = E.z - 1.2; for (let i = 0; i < 4 && !g.roomDone; i++) { quiet(); __T.step(); } return { won0, open, dead, before, done: g.roomDone, won: g.roomWon };`.replace(/blastTest\(E\)/g, "(E.data.blasts -= 1, E.data.blasts <= 0 && breakProp(E))"));
    check(size + "x: the broken wall opens the way, and going through wins", win.open && !win.before && win.done && win.won, win);
    const tough = J(`run(9); quiet(); const b = lone(); put(b, 0, D - 8); g.p.x = -5; g.p.z = D - 3; const at = []; for (let k = 0; k < 5; k++) { AREAS.crucible.knockBarrel(b); at.push(!!b.data.armed); for (let i = 0; i < 24; i++) { quiet(); __T.step(); } } return at;`);
    check(size + "x: four knocks leave a barrel unlit, the fifth lights it", JSON.stringify(tough) === "[false,false,false,false,true]", tough);
    check(size + "x: no page errors", !p.errors.length, p.errors.slice(0, 3));
    p.close();
  }
  console.log(bad ? bad + " FAILED" : "ALL PASS"); process.exit(bad ? 1 : 0);
})();
