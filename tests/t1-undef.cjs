// Testing 1 Round 6, T1-01: no name in the game's own scripts is used without being defined (BBI-Testing-1-Round-5-Retest.md, "OPEN ·
// Crowded dial hub throws on a held drag": `dialStick`, defined in signLayout by Round 3 and removed by Round 4 while its use in the edge
// pointers' last fallback stayed, threw a ReferenceError only when that fallback was reached). Such a name is invisible to every test that
// never reaches its line, so this check reads the whole of index.html's inline scripts statically (ESLint's no-undef rule, line numbers
// kept) against the names a real browser defines (read from Chromium's own global object) plus the four the page loads or is given:
// THREE (lib/three.min.js), Peer (PeerJS), mqtt (the relay library) and claude (the Claude runtime, used only behind typeof checks).
// Every name left over is listed with its line, and the check fails on any.
// Needs: eslint on NODE_PATH (its Linter), Playwright and CHROMIUM_PATH (for the browser's own global names). A missing tool fails
// the run (coverage that could not run is never counted as passed).
// Run: NODE_PATH=... CHROMIUM_PATH=... [BUILD=<index.html>] node tests/t1-undef.cjs
"use strict";
const fs = require("fs"), path = require("path");
const FILE = process.env.BUILD || path.join(__dirname, "..", "index.html");
const out = (ok, msg) => { console.log((ok ? "ok   " : "FAIL ") + msg); return ok; };
(async () => {
  let Linter, chromium;
  try { ({ Linter } = require("eslint")); } catch (e) { out(false, "eslint is not on NODE_PATH: the check could not run (" + e.message.split("\n")[0] + ")"); process.exit(1); }
  try { ({ chromium } = require("playwright")); } catch (e) { out(false, "playwright is not on NODE_PATH: the check could not run"); process.exit(1); }
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || process.env.CHROME_PATH });
  const names = await (await b.newPage()).evaluate(() => { const s = new Set(); for (let o = globalThis; o; o = Object.getPrototypeOf(o)) for (const k of Object.getOwnPropertyNames(o)) s.add(k); return [...s]; });
  await b.close();
  const globals = {};
  for (const k of names) globals[k] = "readonly";
  for (const k of ["THREE", "Peer", "mqtt", "claude"]) globals[k] = "readonly";
  /* the inline scripts, each at its own lines (everything else blank, so a message's line is index.html's line) */
  const html = fs.readFileSync(FILE, "utf8"), lines = new Array(html.split("\n").length).fill("");
  let n = 0;
  for (const m of html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) {
    n++;
    const start = html.slice(0, m.index + m[0].indexOf(">") + 1).split("\n").length - 1;
    m[1].split("\n").forEach((l, i) => { lines[start + i] = (i === 0 ? " ".repeat(0) : "") + l; });
  }
  const linter = new Linter({ configType: "flat" });
  const msgs = linter.verify(lines.join("\n"), [{ languageOptions: { ecmaVersion: 2022, sourceType: "script", globals }, rules: { "no-undef": "error" } }]);
  const fatal = msgs.filter((x) => x.fatal), undef = msgs.filter((x) => x.ruleId === "no-undef");
  const ok0 = out(n > 0 && names.length > 500, "read " + n + " inline scripts of " + path.basename(FILE) + " (" + lines.length + " lines) against " + names.length + " browser names");
  const ok1 = out(fatal.length === 0, "the scripts parse" + (fatal.length ? ": " + JSON.stringify(fatal.slice(0, 3)) : ""));
  const ok2 = out(undef.length === 0, "no undefined name is used" + (undef.length ? ": " + undef.map((x) => x.message.replace(/ is not defined\.?/, "") + " at line " + x.line).join(", ") : ""));
  const all = [ok0, ok1, ok2];
  console.log("done: " + all.filter(Boolean).length + " passed, " + all.filter((x) => !x).length + " failed (" + FILE + ")");
  process.exit(all.every(Boolean) ? 0 : 1);
})().catch((e) => { console.log("FAIL could not run: " + (e && e.stack)); process.exit(1); });
