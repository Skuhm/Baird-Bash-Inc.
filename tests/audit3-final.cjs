/* Audit 3 final targeted round (BBI-Audit-3-Remediation-Review.md at c9dd464, an audit of aaebddf): A3-11 as permanent checks, reproduced
   first on aaebddf. jsdom, isolated device stores, a stand-in account reached through the same claude.use calls the game makes.
     F11 (A3-11) an older device copy (no boss mark) wins the Swarm boss while the account cannot be read and this device refuses its keys;
         the account either already holds the Swarm mark (from another copy) or not. Before the account loads, the result shows the
         first-time bonus as only possible ("up to"), the totals as a range, never 30 as certain. A purchase, a starting pick and a refund
         are refused with the wait notice, in the visible Workshop warning. When the account loads on the same page (no reload, no
         redelivery), the account gains exactly 20 (it had the mark) or 30 (it did not), both competitive wins are counted, the visible
         header shows the account's balance and save, the visible warning no longer says the account has not loaded or that shards are only
         on this page, and nothing was bought, picked or refunded meanwhile. Then two reloads and a replay keep exactly that. Controls: a
         device list that stores the credits, another message set in place of the notice is kept, a real purchase after recovery is
         made and saved once.
   Run: NODE_PATH=<jsdom, three@0.128.0> node tests/audit3-final.cjs [index.html]   (BUILD= also selects) */
"use strict";
const { pickBuild, kit, sleep, SAVE, PEND, PVP } = require("./save-kit.cjs");
const B = pickBuild(), { page, done, errs } = kit(B);
const checks = [];
const check = (name, ok, info) => { checks.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(info === undefined ? "" : info).slice(0, 1600))); };
const WIN = "startGame(1); while (g.ui === 'pick') choose(0); g.practice = false; if (g.route) g.route.test = false; g.area = 'swarm'; g.roomN = 4; wkAreaWin(false, true, false); endRun(true)";
const seen = (A, k) => { const pf = A.data && A.data.pf; return !!pf && (pf.ids || []).indexOf("c:pvp:m" + k + ":duel") >= 0; };
const until = async (fn, ms) => { const t = Date.now() + ms; while (Date.now() < t) { if (fn()) return true; await sleep(100); } return !!fn(); };
const VIEW = `const vis = (el) => { for (let x = el; x; x = x.parentElement) if (x.classList && x.classList.contains('hidden')) return false; return !!el; };
  const msgs = [...document.querySelectorAll('#workshop .wkmsg')].filter(vis).map(e => e.textContent);
  return { ws: vis(document.getElementById('workshop')), head: document.getElementById('workShards').textContent, msgs,
    all: (document.getElementById('workshop').textContent || ''), res: document.getElementById('rShards').innerHTML,
    shards: META.shards, purse: mlv('purse'), insp: META.ups._insp | 0, pvp: META.pf.c.pvp | 0, hold: !!SAVE.hold, marks: META.wk.marks.slice() }`;
const OPEN = "document.getElementById('menuBtn').click(); document.getElementById('workBtn').click();";
const ACT = {
  buy: "document.querySelector('[data-wk=purse]').click()",
  start: "[...document.querySelectorAll('#startInsp .card')][2].click()",
  refund: "WK_UI.ref = { tok: META.wk.rev, sel: { purse: 1 }, busy: false, err: '' }; renderWorkshop(); document.getElementById('wkRefOk').click()"
};

async function scenario(o) {
  const tag = (o.mark ? "account holds the Swarm mark" : "account without the Swarm mark") + ", " + o.act + (o.list ? ", device list stored" : "") + (o.other ? ", another message set" : "");
  const A = { mode: "ok" };
  /* the account: 100 shards (refunds unlocked and one Purse rank bought, for the refund case), win A; with the mark: the Swarm boss beaten
     on this copy after the older device copy was taken */
  let p = await page({}, { acct: A });
  p.ev("META.shards = META.total = 100;" + (o.act === "refund" ? " META.wk.refund = 1; buyWork('purse');" : "") + " saveMeta()"); await sleep(150);
  const older = p.store();
  p.ev((o.mark ? WIN + ";" : "") + " pfMatch(true, 'duel', 'A'); saveMeta()"); await sleep(300);
  const base = A.data.shards, basePurse = (A.data.ups && A.data.ups.purse) | 0, baseMarks = (A.data.wk && A.data.wk.marks || []).slice();
  done(p);
  /* the older device copy: the account cannot be read, this device refuses its copy and the competitive list (and the credits' list unless
     o.list); win B and the Swarm boss, open the Workshop, try the action */
  A.read = "fail";
  p = await page(older, { acct: A, refuse: o.list ? [SAVE, PVP] : [SAVE, PVP, PEND] });
  p.ev(WIN + "; pfMatch(true, 'duel', 'B'); " + OPEN + ACT[o.act]);
  await sleep(150);
  const pre = p.J(VIEW);
  const pm = pre.msgs.join(" | ");
  check(`F11 ${tag}: before the account loads the result shows the first-time bonus as only possible (up to 10), the run as 20 to 30, never 30 as certain`,
    /up to <b>10<\/b> first-time bonuses/.test(pre.res) && /<b>20<\/b> to <b>30<\/b> earned this run, <b>not saved yet<\/b>/.test(pre.res) && /the 20 to 30 still to be counted/.test(pre.res) &&
    !/<b>10<\/b> first-time bonuses (?:&middot;|·) <b>30<\/b>/.test(pre.res) && !/saved this run/.test(pre.res) &&
    (o.list ? /kept on this device/.test(pre.res) : /only on this page/.test(pre.res)), pre.res);
  check(`F11 ${tag}: before the account loads the visible Workshop warning says it waits for the account (${o.list ? "shards kept on this device" : "shards only on this page"}) and nothing changed`,
    pre.ws && /has not loaded yet/.test(pm) && (o.list ? /kept on this device/.test(pm) : /only on this page/.test(pm)) && pre.shards === 100 - (o.act === "refund" ? 20 : 0) &&
    pre.purse === (o.act === "refund" ? 1 : 0) && pre.insp === 0 && /device save/.test(pre.head), pre);
  if (o.other) p.ev("WK_UI.msg = 'A note from the Workshop that is not about waiting.'; if (WK_UI.ref) WK_UI.ref.err = 'A refund note that is not about waiting.'; renderWorkshop()");
  /* the account comes back and the device keys too: the page recovers by itself */
  A.read = "ok"; p.ev("window.__refuse = []");
  const ok = await until(() => { try { const v = p.J("return { h: !!SAVE.hold, u: saveUnheld(), w: wkPendList().length }"); return !v.h && !v.u && !v.w && A.data && seen(A, "B"); } catch (e) { return false; } }, 20000);
  await sleep(300);
  const post = p.J(VIEW), qm = post.msgs.join(" | ");
  const delta = o.mark ? 20 : 30;
  check(`F11 ${tag}: after it loads on the same page the account gains exactly ${delta}, holds both wins once and the Swarm mark once, and nothing was ${o.act === "buy" ? "bought" : o.act === "start" ? "picked" : "refunded"}`,
    ok && A.data.shards === base + delta && (A.data.pf.c.pvp | 0) === 2 && seen(A, "A") && seen(A, "B") && A.data.wk.marks.filter((z) => z === "swarm").length === 1 &&
    ((A.data.ups && A.data.ups.purse) | 0) === basePurse && !((A.data.ups && A.data.ups._insp) | 0) && post.shards === base + delta && post.purse === basePurse,
    { ok, base, delta, acct: A.data.shards, pvp: A.data.pf.c.pvp, marks: A.data.wk.marks, baseMarks, purse: A.data.ups && A.data.ups.purse, post });
  check(`F11 ${tag}: the visible header shows the account's ${base + delta} shards and the account save; the result says ${delta} saved this run`,
    post.ws && new RegExp("^" + (base + delta) + " shards ").test(post.head) && /account save/.test(post.head) && !/device save|not saved yet|earned shards/.test(post.head) &&
    new RegExp("<b>20</b> earned in combat (?:&middot;|·) <b>" + (delta - 20) + "</b> first-time bonuses (?:&middot;|·) <b>" + delta + "</b> saved this run").test(post.res), { head: post.head, res: post.res });
  if (o.other) check(`F11 ${tag}: a message set in place of the wait notice stands after recovery`,
    o.act === "refund" ? qm.indexOf("A refund note that is not about waiting.") >= 0 : qm.indexOf("A note from the Workshop that is not about waiting.") >= 0, post.msgs);
  else check(`F11 ${tag}: the visible warning no longer says the account has not loaded or that shards are only on this page; it says the account loaded and to choose again`,
    !/has not loaded|only on this page|kept on this device/.test(post.all) && /Your account save has loaded/.test(qm) &&
    (o.act === "buy" ? /Nothing was bought/.test(qm) : o.act === "start" ? /starting pick was not changed/.test(qm) : /Nothing was refunded/.test(qm)), post.msgs);
  if (o.act === "buy" && !o.other) {
    /* control: a real purchase now is made and saved once */
    const before = A.n;
    p.ev(ACT.buy); await until(() => { try { return p.J("return !saveUnheld()"); } catch (e) { return false; } }, 5000); await sleep(200);
    const v = p.J(VIEW);
    check(`F11 ${tag}: control: a purchase after recovery is made, costs 20 once and is saved; the notice is gone`,
      A.data.shards === base + delta - 20 && ((A.data.ups && A.data.ups.purse) | 0) === 1 && !/has loaded|has not loaded/.test(v.msgs.join(" ")) && A.n > before && !v.hold, { acct: A.data.shards, msgs: v.msgs });
  }
  const dev = p.store();
  done(p);
  /* two reloads: from this device's copy with the account, then from the account alone; each replays B */
  const want = A.data.shards;
  for (let i = 0; i < 2; i++) {
    p = await page(i ? {} : dev, { acct: A }); await sleep(200);
    const r = p.J("return { s: META.shards, pvp: META.pf.c.pvp | 0, held: !SAVE.hold }");
    p.ev("pfMatch(true, 'duel', 'B'); saveMeta()"); await sleep(250);
    check(`F11 ${tag}: reload ${i + 1}: ${want} shards and two wins, and replaying B adds nothing`, r.s === want && r.pvp === 2 && r.held && A.data.shards === want && (A.data.pf.c.pvp | 0) === 2, { r, acct: A.data.shards, pvp: A.data.pf.c.pvp });
    done(p);
  }
}

(async () => {
  for (const o of [{ mark: true, act: "buy" }, { mark: false, act: "buy" }, { mark: true, act: "start" }, { mark: false, act: "start" },
    { mark: true, act: "refund" }, { mark: false, act: "refund" }, { mark: true, act: "buy", list: true }, { mark: false, act: "start", list: true },
    { mark: true, act: "buy", other: true }, { mark: false, act: "refund", other: true }]) {
    try { await scenario(o); } catch (e) { check("F11 scenario " + JSON.stringify(o) + " could not run on this build: " + String(e && e.message || e).slice(0, 200), false); }
  }
  check("no page errors", !errs.length, errs);
  const pass = checks.filter(Boolean).length;
  console.log((pass === checks.length ? "ALL PASS " : "FAILED ") + pass + "/" + checks.length);
  process.exit(pass === checks.length ? 0 : 1);
})();
