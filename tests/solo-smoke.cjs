/* Single-player smoke check in jsdom: start a run, step it, then step a practice room in every zone, and
   report any page error. Run on two builds to compare: node tests/solo-smoke.cjs [file.html ...]
   Needs NODE_PATH with jsdom and three@0.128.0 (see net-lab.cjs). Rendering is stubbed. */
const path = require("path");
const { makePage, sleep } = require("./net-lab.cjs");
const files = process.argv.slice(2).length ? process.argv.slice(2) : [path.join(__dirname, "..", "index.html")];
(async () => {
  let bad = 0;
  for (const f of files) {
    const p = await makePage(f, "solo");
    const T = (c) => p.ev(c);
    const out = { file: path.basename(path.dirname(f)) + "/" + path.basename(f), zones: [], errors: [] };
    try {
      T("__T.start(1)");
      for (let i = 0; i < 600; i++) {
        T("__T.input && (__T.input.mx = Math.sin(" + i + " / 40), __T.input.my = Math.cos(" + i + " / 55))");
        T("__T.step()");
      }
      out.run = T("JSON.stringify({ mode: __T.g.mode, scene: __T.g.scene, hp: __T.g.p && __T.g.p.hp })");
      const zones = T("JSON.stringify(__T.AREA_LIST.map((a) => typeof a === 'string' ? a : a.id || a.key || a.name))");
      for (const z of JSON.parse(zones)) {
        try {
          T("__T.practice(" + JSON.stringify(z) + ", 0)");
          for (let i = 0; i < 300; i++) T("__T.step()");
          out.zones.push(z + ":" + T("__T.g.mode"));
        } catch (e) {
          out.zones.push(z + ": threw " + e.message.split("\n")[0]);
          bad++;
        }
      }
    } catch (e) {
      out.errors.push("threw " + e.message.split("\n")[0]);
    }
    await sleep(200);
    out.errors.push(...p.errors.map((e) => String(e).split("\n").slice(0, 2).join(" | ")));
    if (out.errors.length) bad++;
    console.log(JSON.stringify(out));
    p.close();
  }
  process.exit(bad ? 1 : 0);
})();
