/* Cards do what they say, in jsdom:
     1. Skydiver pays mid-hop and while falling down the Plunge's shaft, as well as in a dash, and not with your feet on the floor or a ledge
     2. selling a charm that a power needs for its evolution says so first
     3. no screen text says that something is provisional or not in the game yet
   Run: NODE_PATH=<folder with jsdom and three@0.128.0> node tests/card-truth.cjs [index.html] */
"use strict";
const path = require("path"), fs = require("fs"), file = process.argv[2] || path.join(__dirname, "..", "index.html");
process.env.BUILD = file;
const { makePage } = require("./net-lab.cjs");
let bad = 0; const check = (n, ok, i) => { if (!ok) bad++; console.log((ok ? "ok   " : "FAIL ") + n + (ok ? "" : " " + JSON.stringify(i === undefined ? "" : i).slice(0, 500))); };
(async () => {
  const p = await makePage(file, "cards"), J = (c) => JSON.parse(p.ev("JSON.stringify((()=>{" + c + "})())"));
  const HELP = "const go = (z, r) => { __T.practice(z, r); for (let i = 0; i < 400 && (g.countT > 0 || g.trans > 0 || i < 3); i++) __T.step(); g.charms = ['sky', null, null, null, null]; g.p.dashT = 0; g.p.lastDash = -9; g.p.hopT = 0; };" +
    "const e = () => ({ hp: 1000, maxHp: 1000, burn: 0, type: 'grub', x: 0, z: 0 }), sky = () => { const a = calcHit('swing', e(), 100, {}); return a.trig.some(t => (t.id || t) === 'sky') || a.air; };";
  const a = J(HELP + "go('crucible', 0); const o = { floor: sky() }; g.p.hopT = 0.2; o.hop = sky(); g.p.hopT = 0; g.p.dashT = 0.1; o.dash = sky(); g.p.dashT = 0; g.p.sOn = null; o.stale = sky(); " +
    "go('plunge', 0); g.p.sOn = null; o.fall = sky(); g.p.sOn = 0; o.ledge = sky(); return o;");
  check("Skydiver: mid-hop, falling and dashing count; the floor and a ledge don't", a.hop && a.fall && a.dash && !a.floor && !a.ledge && !a.stale, a);
  const s = J(HELP + "go('crucible', 0); g.charms = ['blaze', null, null, null, null]; g.bl.hot = 0; g.bl.wildfire = 0; const o = { none: saleWarn('blaze') }; g.bl.hot = 2; o.want = saleWarn('blaze'); g.bl.wildfire = 1; o.done = saleWarn('blaze'); return o;");
  check("the swap warning names the evolution a charm is needed for, until you have it", !/Wildfire/.test(s.none) && /Wildfire needs this charm/.test(s.want) && !/Wildfire needs/.test(s.done), s);
  const src = fs.readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:'"])\/\/.*$/gm, "$1");
  const hits = ["Values are provisional", "ontent pending", "provisional art"].filter((w) => src.includes(w));
  check("no screen text calls something provisional or pending", !hits.length, hits);
  check("no page errors", !p.errors.length, p.errors.slice(0, 2).map(String));
  p.close(); process.exit(bad ? 1 : 0);
})();
