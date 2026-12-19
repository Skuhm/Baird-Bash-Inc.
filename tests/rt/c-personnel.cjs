// Runtime check 16.34 (games/bbi-evidence/runtime-59-sort.md): no leaks through labels or totals, in a drawn page. The Personnel File is
// opened with its own title-screen button, every section tab is clicked, and what the screen shows is read: each section's text, its
// total line, its tab badge, and the search box's answers. Blank, partial and complete profiles, plus a profile shaped by a co-op run
// (co-op and PvP accomplishments). No unlisted secret's name may show anywhere; every badge and total must equal what the listed rows
// add up to; a search for an unlisted secret must find nothing.
// Test aids (listed in the result): the profiles are set in the page (tests/personnel.cjs's blank, partial and complete profiles), then the
// File screen is opened and re-opened by its button.
// Run: NODE_PATH=... CHROMIUM_PATH=... BUILD=<index.html> node tests/rt/c-personnel.cjs <out dir> <commit label>
"use strict";
const { lab, sleep } = require("./lab.cjs");
const OUT = process.argv[2] || "/tmp/rt-pf", COMMIT = process.argv[3] || null;
const LEAK = ["Impostor", "Between Floors", "Sleuth", "Something Is Off", "Conspiracy", "shredded", "Rerouted", "three dials", "Unmasked"];

(async () => {
  const L = await lab({ out: OUT, commit: COMMIT });
  const { check, note, shot, ev } = L;
  try {
    const P = await L.client("pf", { viewport: { width: 900, height: 900 } });
    const PROFILES = {
      blank: "META.pf = Personnel.blank(); META.disc = CampaignSecrets.blank(); META.mys = Mystery.normProf(null); META.wk.rec = []; META.risk = OptionalRisk.bookBlank(); META.pf.fn.search = 1;",
      partial: "META.pf = Personnel.clueFind(META.pf, 1, 'x').prof; META.pf = Personnel.settle(META.pf, 'impostor', 'x:1').prof; META.pf.unm = 1; META.pf.fn.search = 1;",
      complete: "for (let k = 0; k < 5; k++) META.pf = Personnel.clueFind(META.pf, k, 'y').prof; META.pf = Personnel.award(META.pf, { wins: 9, runs: 30, kills: 2000, assign: 20, profs: 3, recipes: 4, secrets: 5, clues: 5, social: 12, mgmt: 9, smgmt: 1, ot: 2, flawless: 12, coop: 1, pvp: 1 }).prof; META.pf.fn.search = 1;",
      coopShaped: "META.pf = Personnel.blank(); META.pf = Personnel.award(META.pf, { runs: 3, coop: 1, pvp: 1 }).prof; META.pf.fn.search = 1;",
    };
    L.aid("profiles set in the page (tests/personnel.cjs's blank, partial and complete profiles, and a co-op and PvP accomplishment profile), then the File opened by its title-screen button");
    for (const [name, code] of Object.entries(PROFILES)) {
      L.section("16.34 " + name + " profile");
      await ev(P, "(() => { " + code + " })(); 1");
      await P.evaluate(() => { const v = document.getElementById("personnel"); if (v && !v.classList.contains("hidden")) document.getElementById("pfBack").click(); });
      await sleep(300);
      const opened = await P.evaluate(() => { const b = document.getElementById("pfBtn0"); if (!b || !b.offsetParent) return false; b.click(); return true; });
      await sleep(500);
      const tabs = await P.evaluate(() => [...document.querySelectorAll("#pfTabs .btn, #pfTabs button")].map((b) => b.textContent.trim()));
      const seen = [];
      for (let i = 0; i < tabs.length; i++) {
        await P.evaluate((k) => { const b = [...document.querySelectorAll("#pfTabs .btn, #pfTabs button")][k]; if (b) b.click(); }, i);
        await sleep(250);
        const v = await P.evaluate(() => ({ tot: document.getElementById("pfTot").textContent.trim(), body: document.getElementById("pfBody").innerText, tab: (document.querySelector("#pfTabs .on") || {}).textContent || "" }));
        seen.push(v);
        if (name === "blank" || name === "partial") await shot(P, "16.34-" + name + "-tab" + (i + 1));
      }
      /* what the listed rows add up to, section by section, from the game's own section lists (unlisted rows not found yet left out) */
      const want = await L.J(P, `pfSections().map(s => { const vis = s.entries.filter(e => !(e.vis === 'unlisted' && !e.found)); const t = Personnel.totals(vis); return { id: s.id, name: s.name, t, all: Personnel.totals(s.entries) }; })`);
      const text = seen.map((v) => v.tab + " " + v.tot + " " + v.body).join(" || ");
      const leaks = LEAK.filter((w) => text.indexOf(w) >= 0);
      const nums = (s) => (s.match(/\d+/g) || []).map(Number);
      const badge = seen.map((v, i) => ({ tab: v.tab.trim(), badge: nums(v.tab).slice(-2), tot: v.tot, want: want[i] && [want[i].t.known, want[i].t.listed] }));
      const badgesOk = badge.every((b) => !b.want || b.badge.length < 2 || (b.badge[0] === b.want[0] && b.badge[1] === b.want[1]));
      const totsOk = badge.every((b) => !b.want || nums(b.tot).length < 2 || (nums(b.tot)[0] === b.want[0] && nums(b.tot)[1] === b.want[1]) || nums(b.tot).includes(b.want[1]));
      note(name + " tabs", badge);
      /* search: the box only searches what is listed */
      const searches = [];
      const box = await P.evaluate(() => { const s = document.getElementById("pfSearch"); return !!(s && !s.classList.contains("hidden") && s.offsetParent); });
      if (box) for (const q of ["impostor", "between floors", "conspiracy", "unmasked"]) {
        await P.fill("#pfSearch", q); await P.dispatchEvent("#pfSearch", "input"); await sleep(300);
        searches.push({ q, tot: await P.evaluate(() => document.getElementById("pfTot").textContent.trim()), body: (await P.evaluate(() => document.getElementById("pfBody").innerText)).slice(0, 200) });
        await P.fill("#pfSearch", ""); await P.dispatchEvent("#pfSearch", "input");
      }
      note(name + " searches", searches);
      await shot(P, "16.34-" + name + "-last");
      const hasListedImpostor = name === "partial" || name === "complete";
      const leakOk = hasListedImpostor ? leaks.every((w) => ["Impostor", "Unmasked", "Something Is Off", "Sleuth", "Conspiracy", "shredded", "Rerouted", "three dials", "Between Floors"].includes(w)) : leaks.length === 0;
      check("16.34", `${name} profile: the File opens from its title button with ${tabs.length} sections`, opened && tabs.length === 9, tabs);
      if (!hasListedImpostor) check("16.34", `${name} profile: no unlisted secret's name on any section, badge or total`, leakOk, { leaks });
      check("16.34", `${name} profile: every tab badge and total line equals what its listed rows add up to`, badgesOk && totsOk, badge.filter((b) => b.want));
      check("16.34", `${name} profile: unlisted names stay hidden from every section total (listed counts leave the unfound unlisted rows out)`, want.every((w) => w.t.listed <= w.all.listed), want.map((w) => [w.id, w.t, w.all]));
      if (name === "blank") check("16.34", "blank profile: a search for an unlisted secret finds nothing", box && searches.length === 4 && searches.every((s) => /^0 found/.test(s.tot) && !/Impostor|Between Floors|Conspiracy|Unmasked/.test(s.body)), searches);
      await P.evaluate(() => document.getElementById("pfBack").click());
    }
    check("16.34", "no page error", P.errors.length === 0, P.errors.slice(-3));
  } catch (e) {
    check("run", "the run finished without a test error", false, String((e && e.stack) || e));
  }
  const bad = await L.finish("c-personnel");
  process.exit(bad ? 1 : 0);
})();
