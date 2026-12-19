// The page starts when the three.js CDN cannot be reached: it loads the same r128 file from the site (lib/three.min.js).
// Serves the repo folder from 127.0.0.1 and blocks every other host, then checks the title screen shows and "Can't start" does not.
// Usage: NODE_PATH=<node_modules with playwright> CHROMIUM_PATH=<chromium> node tests/three-fallback.cjs
"use strict";
const fs = require("fs"), path = require("path"), http = require("http");
const { chromium } = require("playwright");
const root = path.join(__dirname, "..");
(async () => {
  const web = http.createServer((q, a) => {
    const f = path.join(root, q.url === "/" ? "index.html" : decodeURIComponent(q.url.split("?")[0]));
    if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { a.writeHead(404); return a.end(); }
    a.writeHead(200, { "content-type": f.endsWith(".js") ? "application/javascript" : "text/html" });
    fs.createReadStream(f).pipe(a);
  });
  await new Promise((r) => web.listen(0, "127.0.0.1", r));
  const url = "http://127.0.0.1:" + web.address().port + "/";
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"] });
  let ok = false;
  try {
    const p = await b.newPage();
    const seen = [];
    await p.route("**/*", (r) => { const u = r.request().url(); seen.push(u); return u.startsWith(url) ? r.continue() : r.abort(); });
    await p.goto(url);
    await p.waitForTimeout(1500);
    const st = await p.evaluate(() => ({ three: typeof THREE !== "undefined" && THREE.REVISION, nogl: !document.getElementById("nogl").classList.contains("hidden"), title: !document.getElementById("title").classList.contains("hidden") }));
    const local = seen.some((u) => u === url + "lib/three.min.js"), cdn = seen.some((u) => /cdnjs/.test(u));
    console.log(JSON.stringify({ st, triedCdn: cdn, usedLocal: local }));
    ok = st.three === "128" && !st.nogl && st.title && cdn && local;
  } finally { await b.close(); web.close(); }
  console.log(ok ? "PASS: the game starts from the site's own three.js when the CDN is blocked" : "FAIL");
  process.exit(ok ? 0 : 1);
})();
