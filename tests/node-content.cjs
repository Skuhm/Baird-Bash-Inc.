/* Audit 2 06.15 (follow-up, 24a696c: "full node-content equivalence still unproved"): what each kind of node on the seeded map holds,
   checked to be reproducible. A map is a pure function of its seed (a solo run's id, or a shared run's room), so the checks are:
     map      the same id builds the same map every time: every stop's kind, node id, seed, zone, length, Manager or Director, its exits and
              the secret overlay; a shared run's map (one per room, the same on every phone) likewise; two ids give two maps
     distinct each node has its own seed, so two nodes of one kind hold different content (the original finding: merchant children all
              rolled ordinary stock)
     path     each node's content comes from its node, not from the way there: the run's random streams moved on (other rooms played, other
              picks) leave it unchanged, and reading it moves neither stream
     reload   a new page on the same map reads the same content
     shared   in a shared run every hero reads the same node content (the Utility Closet's first shelf is the exception by design since
              Audit 2 06.15: the first hero's matches a solo run, each other hero has their own stream from the same node)
     combat   an Assignment's zone and Room count and a fight's Manager or Director are the node's, in every context above
   Content per kind, read through the game's own functions with the run standing on that node: the Utility Closet's first shelf
   (rollStock), the Break Room's menu (breakMenuNow), R&D's offer (RndLounge.rndOpen with rndSeed), the Executive Lounge's restructuring
   options (loungeOptions), the Mystery's entry (Mystery.enter with mysCtx), secret Detours like Assignments. Inputs a node reads from the
   player by design are held equal in every comparison and listed: the Break Room's amenities come from the player's own Workshop (none in
   a shared run), R&D reads the hero's build, a Mystery prefers entries the profile has not seen and never repeats one in a run, the
   Lounge's options read where the run stands, the Lost & Found shows what the player sold.
   Run: NODE_PATH=<folder with jsdom and three@0.128.0> node tests/node-content.cjs [index.html] */
"use strict";
const fs = require("fs"), path = require("path");
const { makePage, sleep } = require("./net-lab.cjs");
const file = process.argv[2] || path.join(__dirname, "..", "index.html");
const html = fs.readFileSync(file, "utf8").replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK");
const checks = [];
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 1400))); };
/* page code: the map for an id, and every node's content read on it */
const READ = `window.__NC = (() => {
  /* the map for an id, set up as the game sets a run's route (routeStart), then put aside */
  const mapFor = (runId, shared) => { const keep = g.route; routeStart(CampaignMap.forGame(shared ? { runId, wins: META.wins, shared: true } : { runId, wins: META.wins, secrets: m => secPlan(m) })); const R = g.route; g.route = keep; return R; };
  const shape = (R) => JSON.stringify({ first: R.first, len: R.len, stops: R.stops.map(S => [S.t, S.id, S.seed, S.z || null, S.n || null, S.next || null, S.sec || null, S.sx || null]) });
  /* stand on stop i of route R and read what the node holds; who: the hero (0 alone, or a seat in a shared run) */
  function content(R, i, who, shared) {
    const S = R.stops[i], keep = { route: g.route, rl: g.rl, mys: g.mys, stock: g.stock, stage: g.stage, ui: g.ui, insp: g.insp, insps: g.insps, bl: g.bl, charms: g.charms, fams: g.fams, masts: g.masts, gold: g.gold };
    /* the hero's build is an input a node reads by design (no owned item is offered, R&D refines what you hold): the same fixed build here */
    g.insp = 'feet'; g.insps = []; g.bl = { flare: 1 }; g.charms = ['whet', null, null, null, null]; g.fams = ['ember']; g.masts = []; g.gold = 120;
    const on = WKNET.on, idx = WKNET.idx;
    g.route = R; R.at = i; g.stage = S.t === 'merchant' ? 'merchant' : S.t === 'break' ? 'break' : S.t === 'rnd' ? 'rnd' : S.t === 'lounge' ? 'lounge' : S.t === 'mystery' ? 'mystery' : 'route';
    if (shared) { WKNET.on = () => true; WKNET.idx = () => who; }
    const a = RW.s, b = RP.s; let out = null;
    try {
      if (S.t === 'merchant') { g.stock = null; rollStock(); out = g.stock.map(it => it.t + ':' + it.id).join(','); }
      else if (S.t === 'break') out = JSON.stringify(breakMenuNow());
      else if (S.t === 'rnd') { g.rl = null; const o = RndLounge.rndOpen(rl(), 'nc:' + i, rndSeed(), lfBuild(), RND_CAT); out = JSON.stringify(o.offer || o.s && o.s.offer || o.s || o); }
      else if (S.t === 'lounge') out = JSON.stringify(loungeOptions());
      else if (S.t === 'mystery') { g.mys = null; const c = mysCtx({ visit: 'nc:' + i }); const r = Mystery.enter(Mystery.normRun(null, String(g.runId || '')), Mystery.normProf(null), c); out = r.entry + ':' + JSON.stringify(r.run.visits['nc:' + i].tgt); }
      else out = JSON.stringify([S.t, S.z || null, S.n || null]);
    } catch (e) { out = 'ERR ' + String(e && e.message || e).slice(0, 120); }
    const moved = RW.s !== a || RP.s !== b;
    WKNET.on = on; WKNET.idx = idx;
    Object.assign(g, keep);
    return { t: S.t, id: S.id, seed: S.seed, out, moved };
  }
  const all = (R, who, shared) => R.stops.map((S, i) => content(R, i, who, shared));
  /* the run's own random streams moved on, as other rooms and picks would */
  const churn = (n) => { for (let i = 0; i < n; i++) { R(); PR(); } g.gold += 37; };
  return { mapFor, shape, content, all, churn };
})()`;
(async () => {
  const pages = [];
  const open = async (label) => { const p = await makePage(file, label, { html, local: { bbi_route: "map" } }); await sleep(200); p.ev(`startGame(1); let n = 0; while (g.ui === 'pick' && n++ < 20) choose(0); 1`); p.ev(READ); pages.push(p); return p; };
  const J = (p, body) => JSON.parse(p.ev("JSON.stringify((() => { " + body + " })())"));
  const A = await open("nc-a");
  const IDS = ["nc-alpha", "nc-beta", "nc-gamma"];
  /* map: the same id, the same map; a shared map likewise; two ids, two maps */
  const m = J(A, `const N = window.__NC; const out = {};
    for (const id of ${JSON.stringify(IDS)}) { out[id] = [N.shape(N.mapFor(id)), N.shape(N.mapFor(id))]; }
    out.shared = [N.shape(N.mapFor('n1234', true)), N.shape(N.mapFor('n1234', true))];
    out.kinds = [...new Set(${JSON.stringify(IDS)}.flatMap(id => N.mapFor(id).stops.map(S => S.t + (S.sec ? '(secret)' : ''))))];
    return out`);
  check("map: the same run id builds the same map every time (stops, seeds, zones, lengths, opponents, exits, secrets), for " + IDS.length + " ids", IDS.every((id) => m[id][0] === m[id][1]), IDS.map((id) => m[id][0].length));
  check("map: a shared run's map is the same every time it is built", m.shared[0] === m.shared[1]);
  check("map: different ids give different maps", new Set(IDS.map((id) => m[id][0])).size === IDS.length);
  console.log("node kinds on these maps: " + m.kinds.join(", "));
  /* every node's content on each map, twice: as read, and after the run's random streams moved on */
  const read = (p, id, extra) => J(p, `const N = window.__NC, R = N.mapFor(${JSON.stringify(id)}); ${extra || ""} return N.all(R, 0, false)`);
  const a1 = {}, a2 = {};
  for (const id of IDS) { a1[id] = read(A, id); a2[id] = read(A, id, "N.churn(997);"); }
  const kindsWith = new Set(), bad = [];
  for (const id of IDS) a1[id].forEach((c, i) => {
    kindsWith.add(c.t);
    if (/^ERR/.test(c.out)) bad.push([id, i, c.t, c.out]);
    if (c.t !== "lounge" && c.out !== a2[id][i].out) bad.push([id, i, c.t, "path", c.out.slice(0, 80), a2[id][i].out.slice(0, 80)]);
    if (c.moved) bad.push([id, i, c.t, "moved the run's random stream"]);
  });
  check("path: every node's content is the same after the run's random streams moved on, and reading it moves neither (" + [...kindsWith].join(", ") + ")", !bad.length, bad.slice(0, 6));
  /* distinct: two nodes of one kind hold different content */
  const dup = [];
  for (const id of IDS) {
    const by = {};
    for (const c of a1[id]) if (["merchant", "break", "rnd", "mystery"].includes(c.t)) (by[c.t] = by[c.t] || []).push(c);
    for (const t in by) { const L = by[t]; if (L.length > 1 && new Set(L.map((c) => c.seed)).size !== L.length) dup.push([id, t, "seeds"]); if (t === "merchant" && L.length > 1 && new Set(L.map((c) => c.out)).size === 1) dup.push([id, t, "same stock"]); }
  }
  check("distinct: every node has its own seed, and Utility Closets on one map do not all hold the same first shelf", !dup.length, dup);
  /* reload: a new page, the same maps, the same content */
  const B = await open("nc-b");
  const rb = [];
  for (const id of IDS) { const b1 = read(B, id); b1.forEach((c, i) => { if (c.out !== a1[id][i].out) rb.push([id, i, c.t, c.out.slice(0, 80), a1[id][i].out.slice(0, 80)]); }); }
  check("reload: a new page on the same maps reads the same content at every node", !rb.length, rb.slice(0, 6));
  /* shared: every hero of a shared run reads the same content (the Utility Closet's first shelf: the first hero's equals a solo read of
     the node, each other hero's comes from the node too, repeats, and differs) */
  const sh = J(A, `const N = window.__NC, R = N.mapFor('n1234', true); return [0, 1, 2].map(w => N.all(R, w, true)).concat([N.all(R, 0, false)])`);
  const sbad = [];
  sh[0].forEach((c, i) => {
    const h1 = sh[1][i], h2 = sh[2][i], solo = sh[3][i];
    if (c.t === "merchant") { if (c.out !== solo.out || h1.out === c.out || h2.out === h1.out) sbad.push([i, c.t, "merchant streams", c.out.slice(0, 40), h1.out.slice(0, 40), solo.out.slice(0, 40)]); }
    else if (c.out !== h1.out || c.out !== h2.out) sbad.push([i, c.t, c.out.slice(0, 60), h1.out.slice(0, 60), h2.out.slice(0, 60)]);
  });
  check("shared: in a shared run all three heroes read the same node content; the Closet's first shelf is the first hero's solo shelf, each other hero their own", !sbad.length, sbad.slice(0, 6));
  const shB = J(B, `const N = window.__NC, R = N.mapFor('n1234', true); return [0, 1].map(w => N.all(R, w, true))`);
  check("shared: another phone (a new page) reads the same shared content for every hero", shB.every((L, w) => L.every((c, i) => c.out === sh[w][i].out)));
  /* the Break Room: its activities are the node's; its amenities come from the player's own Workshop (none in a shared run) */
  const br = J(A, `const N = window.__NC, R = N.mapFor(${JSON.stringify(IDS[0])}), i = R.stops.findIndex(S => S.t === 'break'); if (i < 0) return { none: 1 };
    const plain = N.content(R, i, 0, false).out; const was = JSON.stringify(META.wk); META.wk.ups = META.wk.ups || {};
    const ups = Object.assign({}, META.ups); for (const w of WORK) META.ups[w.id] = w.max; const rich = N.content(R, i, 0, false).out, sharedRich = N.content(R, i, 0, true).out;
    META.ups = ups; META.wk = JSON.parse(was); const sharedPlain = N.content(R, i, 0, true).out;
    return { plain: JSON.parse(plain), rich: JSON.parse(rich), shared: [JSON.parse(sharedRich), JSON.parse(sharedPlain)] }`);
  if (!br.none) check("Break Room: the activities are the node's whatever the Workshop; amenities follow the player's own Workshop alone; a shared run shows none and the same activities",
    JSON.stringify(br.plain.acts) === JSON.stringify(br.rich.acts) && JSON.stringify(br.shared[0]) === JSON.stringify(br.shared[1]) && !br.shared[0].amen.length && JSON.stringify(br.shared[0].acts) === JSON.stringify(br.plain.acts), br);
  /* combat: an Assignment's zone and Rooms, a fight's opponent, the same in every context */
  const cb = [];
  for (const id of IDS) a1[id].forEach((c, i) => { if (/stretch|detour|mini|boss|chair/.test(c.t) && (c.out !== a2[id][i].out || c.out !== (read(B, id)[i] || {}).out)) cb.push([id, i, c.t]); });
  check("combat: every Assignment's zone and Room count and every Manager and Director are the node's, after the streams moved and on a new page", !cb.length, cb.slice(0, 6));
  const errs = pages.flatMap((p) => p.errors.slice(0, 2));
  check("no page errors", !errs.length, errs.slice(0, 3));
  for (const p of pages) p.close();
  const ok = checks.every(Boolean);
  console.log((ok ? "ALL PASS " : "FAILED ") + checks.filter(Boolean).length + "/" + checks.length);
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
