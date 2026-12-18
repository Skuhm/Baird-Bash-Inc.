/* The network test build can sit on the same site as the live game, so it must never read or change the live saves.
   Run: NODE_PATH=/tmp/np/node_modules node tests/save-split.cjs */
const path = require("path");
const { makePage, sleep } = require("./net-lab.cjs");
const FILE = path.join(__dirname, "..", "index.html");
const live = JSON.stringify({ shards: 77, ups: { vigor: 3 }, runs: 9, wins: 2, best: 5, total: 120, look: { shell: 0, glow: 0, head: 0 } });
(async () => {
  const p = await makePage(FILE, "save", { local: { "charmcrawl.save.v1": live, bbi_music: "0", bbi_view: '{"x":1}' } });
  await sleep(300);
  const raw = (k) => p.w.__T.ev("Object.getPrototypeOf(localStorage).constructor && (" + JSON.stringify(k) + " in localStorage) ? localStorage[" + JSON.stringify(k) + "] : null");
  const before = p.ev("JSON.stringify({ shards: META.shards, vigor: mlv('vigor'), music: OPT.music })");
  p.ev("META.shards += 5; saveMeta(); OPT.music = false; saveOpt();");
  const ok = [];
  const fail = [];
  const check = (name, cond) => (cond ? ok : fail).push(name);
  const b = JSON.parse(before);
  check("live shards not read (got " + b.shards + ")", b.shards === 0 && b.vigor === 0);
  check("live music setting not read", b.music === true);
  check("live save left as it was", raw("charmcrawl.save.v1") === live);
  check("live music left as it was", raw("bbi_music") === "0");
  check("test save kept under its own name", JSON.parse(raw("bbi-nettest:charmcrawl.save.v1") || "{}").shards === 5);
  check("game reads its own save back", p.ev("loadLocal().shards") === 5);
  check("no page errors", p.errors.length === 0);
  console.log(ok.map((s) => "ok   " + s).concat(fail.map((s) => "FAIL " + s)).join("\n"));
  if (p.errors.length) console.log(p.errors.slice(0, 3).join("\n"));
  p.close();
  process.exit(fail.length ? 1 : 0);
})();
