// Pulls one named function's source out of index.html, so a test can run that exact code in a Node VM with synthetic state
// (the method the Audit 2 isolated cases used). Brace matching skips strings, template literals, comments and regex literals.
"use strict";
const fs = require("fs"), path = require("path");
function extract(src, name, from) {
  const re = new RegExp("(^|[^.\\w$])function " + name.replace(/\$/g, "\\$") + "\\s*\\(", "g");
  re.lastIndex = from || 0;
  const m = re.exec(src);
  if (!m) throw new Error("no function " + name);
  const start = m.index + m[1].length;
  let i = src.indexOf("{", src.indexOf(")", start)), depth = 0, prev = "";
  const regexOk = (c) => !c || "(,=:[!&|?{};+-*%<>~^".indexOf(c) >= 0;
  for (; i < src.length; i++) {
    const c = src[i];
    if (c === "/" && src[i + 1] === "/") { i = src.indexOf("\n", i); continue; }
    if (c === "/" && src[i + 1] === "*") { i = src.indexOf("*/", i + 2) + 1; continue; }
    if (c === "'" || c === '"' || c === "`") {
      for (i++; i < src.length && src[i] !== c; i++) {
        if (src[i] === "\\") i++;
        else if (c === "`" && src[i] === "$" && src[i + 1] === "{") {   // template expression: count its braces
          let d = 1; i += 2;
          for (; i < src.length && d; i++) { if (src[i] === "{") d++; else if (src[i] === "}") d--; else if (src[i] === "'" || src[i] === '"') { const q = src[i]; for (i++; src[i] !== q; i++) if (src[i] === "\\") i++; } }
          i--;
        }
      }
      prev = c; continue;
    }
    if (c === "/" && regexOk(prev)) {
      let cls = false;
      for (i++; i < src.length; i++) { const d = src[i]; if (d === "\\") { i++; continue; } if (d === "[") cls = true; else if (d === "]") cls = false; else if (d === "/" && !cls) break; }
      prev = "/"; continue;
    }
    if (c === "{") depth++;
    else if (c === "}") { depth--; if (!depth) return src.slice(start, i + 1); }
    if (!/\s/.test(c)) prev = c;
  }
  throw new Error("unbalanced " + name);
}
function load(file) { return fs.readFileSync(file || path.join(__dirname, "..", "index.html"), "utf8"); }
module.exports = { extract, load };
