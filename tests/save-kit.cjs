/* Shared by the save checks (tests/review-defects.cjs, tests/validation-defects.cjs): which build runs, and a jsdom page on an isolated
   device store with storage refusals and a stand-in account reached through the same claude.use calls the game makes.
   Build: the first path argument, else BUILD, else the repository's index.html. The selected file and its SHA-256 are printed. */
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const { makePage, sleep } = require("./net-lab.cjs");
function pickBuild() {
  const arg = process.argv.slice(2).find((a) => !a.startsWith("-"));
  const file = path.resolve(arg || process.env.BUILD || path.join(__dirname, "..", "index.html"));
  if (!fs.existsSync(file)) throw Error("build not found: " + file);
  process.env.BUILD = file;   // net-lab and lab-kit read the same file
  const raw = fs.readFileSync(file, "utf8");
  const sha = crypto.createHash("sha256").update(raw).digest("hex");
  console.log("BUILD " + file + " sha256 " + sha);
  return { file, raw, sha };
}
const SAVE = "charmcrawl.save.v1", PEND = "bbi_wk_pend", PVP = "bbi_pvp_pend", RUN = "bbi_run";
function kit(build) {
  const src = build.raw.replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK");
  const HOOK_AT = "function saveMeta() {\n";
  if (src.indexOf(HOOK_AT) < 0) throw Error("saveMeta not found");
  const html = src.replace(HOOK_AT, HOOK_AT + "  if (typeof window !== 'undefined' && window.__saveFail && window.__saveFail()) return false;   // test-only hook\n");
  const errs = [];
  let pageN = 0;
  /* o.refuse: keys this device refuses (window.__refuse, changeable while open). o.failFirst: the page's first n saves fail. o.acct: a
     stand-in account { data, mode, read }: mode 'ok', 'reject', 'hang', 'throw', 'manual' (window.__acct holds { d, ok(), no() }), or a
     function (n) -> one of those; read: 'ok' (default), 'fail' (get rejects), 'hang' (get never answers), or a function (n) -> one of those */
  async function page(store, o) {
    o = o || {};
    const p = await makePage(build.file, "sk" + pageN++, { html, before: (w) => {
      for (const [k, v] of Object.entries(store || {})) if (v !== null && v !== undefined) w.localStorage.setItem(k, v);
      if (o.failFirst) { let n = 0; w.__saveFail = () => ++n <= o.failFirst; }
      w.__refuse = (o.refuse || []).slice();
      const S = w.Storage.prototype, set0 = S.setItem; S.setItem = function (k, v) { if (this === w.localStorage && w.__refuse.indexOf(k) >= 0) throw new Error("refused"); return set0.apply(this, arguments); };
      if (o.acct) {
        const A = o.acct; A.n = A.n || 0; A.reads = A.reads || 0; w.__acct = [];
        const doc = {
          get: () => { const n = ++A.reads, m = typeof A.read === "function" ? A.read(n) : A.read || "ok";
            if (m === "fail") return Promise.reject(new Error("read failed"));
            if (m === "hang") return new Promise(() => {});
            return Promise.resolve({ exists: !!A.data, data: () => JSON.parse(JSON.stringify(A.data)) }); },
          set: (d) => { const n = ++A.n, m = typeof A.mode === "function" ? A.mode(n) : A.mode, copy = JSON.parse(JSON.stringify(d));
            if (m === "throw") throw new Error("account threw");
            if (m === "hang") return new Promise(() => {});
            if (m === "reject") return Promise.reject(new Error("account refused"));
            if (m === "manual") return new Promise((res, rej) => w.__acct.push({ d: copy, ok: () => { A.data = copy; res(); }, no: () => rej(new Error("refused")) }));
            return new Promise((res) => setTimeout(() => { A.data = copy; res(); }, 0)); } };
        w.claude = { use: async (k) => (k === "user" ? { id: async () => "acct" } : k === "db" ? { doc: () => doc } : null) };
      }
    } });
    await sleep(o.wait || (o.acct ? 400 : 250));
    p.J = (body) => JSON.parse(p.ev("JSON.stringify((() => { " + body + " })())"));
    p.store = () => p.J(`const s = {}; for (const k of ${JSON.stringify([SAVE, PEND, PVP, RUN])}) s[k] = localStorage.getItem(k); return s`);
    return p;
  }
  const done = (p) => { if (p.errors.length) errs.push(...p.errors.slice(0, 2)); p.close(); };
  return { page, done, errs, html };
}
module.exports = { pickBuild, kit, sleep, SAVE, PEND, PVP, RUN };
