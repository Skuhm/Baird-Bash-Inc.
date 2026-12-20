# BBI Audit 3 remediation review

**Seven of ten findings closed.** The high-severity victory loss is repaired in the tested model. A3-11 still shows misleading information. A3-05 and A3-13 have smaller evidence gaps. A3-14 is a newly isolated test defect. No new loss of progression, multiplayer desync or transfer defect was demonstrated.

**Proceed with focused Testing 1 sessions. Hold comprehensive sign-off.** Solo routes, combat, builds and balance can be tested independently. Resolve the four items below and prove a public shared decision before treating the whole multiplayer and progression baseline as verified. Physical-device coverage belongs in the testing phase. No game code was changed.

20 December 2026 · [Repair record](BBI-Audit-3-Fixes.md) · [Previous findings](BBI-Audit-3-Reaudit.md) · [Matrix](BBI-Audit-3.md) · [Testing 1](BBI-Testing-1-Handoff.md)

## Source and deployment

Read the repair record first. Verified [5bb6c67](https://github.com/Skuhm/Baird-Bash-Inc./tree/5bb6c67) to [aaebddf9a952407d91549b7507b076f932f3095a](https://github.com/Skuhm/Baird-Bash-Inc./commit/aaebddf9a952407d91549b7507b076f932f3095a) changes 12 files (+1295, −145). [a080376](https://github.com/Skuhm/Baird-Bash-Inc./commit/a080376a6e62124115aaf49f9c3476bcfc29419f) adds only the fixes report. Main at inspection was a080376. References below use aaebddf.

- [Implementation workflow](https://github.com/Skuhm/Baird-Bash-Inc./actions/runs/50660283000) and [documentation workflow](https://github.com/Skuhm/Baird-Bash-Inc./actions/runs/50660453508) succeeded. [8708911023](https://api.github.com/repos/Skuhm/Baird-Bash-Inc./deployments/8708911023/statuses) succeeded and became inactive. [8708933474](https://api.github.com/repos/Skuhm/Baird-Bash-Inc./deployments/8708933474/statuses) for a080376 succeeded at 18:03:29 UTC, latest observed before this report.
- Independent GETs matched the checkout. [Root](https://skuhm.github.io/Baird-Bash-Inc./) and index.html SHA-256 `3ca3f4d15ab565ec17c9fa6bc092b1ea2027b981e9cd6886e87c00fd512fa599`. Chromium independently returned HTTP 200 with that hash. The two commits serve identical game bytes.
- [Personnel](https://skuhm.github.io/Baird-Bash-Inc./personnel.js) SHA-256 `f0f0e6ae271044f5ce96826435d5a0b3e0cbebbd8cdfd654eefeaa0cd223fcba`. [Three.js](https://skuhm.github.io/Baird-Bash-Inc./lib/three.min.js) SHA-256 `9274bbcec8d96168626c732b5d31c775aa8cfb7eaa0599bec0c175908a2c1ce2`. HTML and Personnel Git blobs begin 326cd63f and a9b46f0a. The game uses embedded Personnel code.
- Fresh public browser, 390 × 844 touch emulation. Map title showed Assignment and management guidance. Resume was invisible. Play with Friends → PvP campaign → Host produced a live code, Duel, invasions on, Classic. A second page timed out loading on the initial attempt.

## Findings requiring follow-up

### A3-11 • Medium • Pending bonus and stale Workshop warning

The old claim that an unheld payout was saved is gone. Two narrower presentation errors remain. The player sees an unconfirmed first-time bonus as earned, then can see a warning about losing the rewards after the account already holds them.

The following is a disposable jsdom reproduction, run from the root as CommonJS with NODE_PATH configured as in the fixes record. The fixture seeds funds, resolves the Swarm boss and awards matches through game functions. The second page has a stale copy. The actual menu and purchase event listeners run. No real match completion is inferred.

```js
const {kit,pickBuild,SAVE,PVP,PEND,sleep}=require(process.cwd()+'/tests/save-kit.cjs')
const {page,done,errs}=kit(pickBuild())
;(async()=>{
const a={mode:'ok'}
const win="startGame(1);while(g.ui==='pick')choose(0);g.practice=false;if(g.route)g.route.test=false;g.area='swarm';g.roomN=4;wkAreaWin(false,true,false);endRun(true)"
let p=await page({},{acct:a})
p.ev("META.shards=META.total=100;saveMeta()");await sleep(100);const local=p.store();p.ev(win+";pfMatch(true,'duel','A');saveMeta()");await sleep(300)
console.log('initial',a.data.shards,a.data.pf.c.pvp)
done(p)
a.read='fail';p=await page(local,{acct:a,refuse:[SAVE,PVP,PEND]})
p.ev(win+";pfMatch(true,'duel','B');document.getElementById('menuBtn').click();document.getElementById('workBtn').click();document.querySelector('[data-wk=purse]').click()")
const state=()=>p.J(`return [document.querySelector("#workshop").className,document.querySelector("[data-wk=purse]").disabled,SAVE.hold,SAVE.vol,SAVE.dur,document.querySelector('#workShards').textContent,document.querySelector('.wkmsg')?.textContent,document.querySelector('#rShards').textContent,wkResultHtml(),META.shards,META.pf.c.pvp]`)
console.log('pre',state());a.read='ok';p.ev('window.__refuse=[]');await sleep(6500);console.log('post',state(),a.data.shards,a.data.pf.c.pvp)
done(p);p=await page({},{acct:a});p.ev("pfMatch(true,'duel','B');saveMeta()");await sleep(200);console.log('fresh',a.data.shards,a.data.pf.c.pvp);done(p);console.log(errs);process.exit()
})().catch(e=>{console.error(e);process.exit(1)})
```

Observed an account with 130 shards and victory A. The second page showed 20 combat plus 10 first-time, claiming 30 earned while clearly saying unsaved. After the automatic read, the account held 150 and A+B. The 20 delta is correct because the account already has the mark. The recovered Workshop header reflected 150 and the account save, but the visible .wkmsg still said the account had not loaded and the rewards existed only on this page. The card was enabled. A fresh page replaying B held 150 and two victories. A second probe with no seeded funds likewise preserved 50 and two victories. No duplicated payout or lost win observed.

- index.html 25834–66 wkShards and wkRunState project the bonus from local marks. At 26358–71 wkResultHtml includes it unconditionally in earned while SAVE.hold can still hide prior marks.
- At 25991–96 and 26320 wkHoldMsg becomes a fixed WK_UI.msg. saveUi 25389–98 repaints, but renderWorkshop 26401–05 reuses the old message. Check the equivalent refund error at 26452. tests/audit3-defects.cjs 245–65 checks the status line and empty-account recovery. An old warning can coexist with that correct header.
- The old result DOM is hidden after navigating away. The defect evidenced after recovery is the visible Workshop warning. An unseen result string is not counted as a second visible warning.

> Claude, finish A3-11 without changing payouts. Distinguish provisional first-time bonuses during a failed read from guaranteed earnings. Derive hold messages from current state or clear only the outdated hold notice when recovery completes. Check purchase, starting preference and refund notices. Repeat the probe with and without the prior mark. Check both visible text regions and exact deltas 20 or 30, no stale warning, two reloads, two wins and no duplicate bonus.

### A3-13 • Medium evidence defect • A missing co-op input can still pass

The new run grouping fixes the earlier singleton and last-run bugs. tests/sample-gate.cjs 25–34 captures active seats at F. Lines 54–63 detect missing entries represented by none, but skip a used value serialized as null except at F−1. In ordinary two-player co-op no seat transferred out. The received input is present. This deliberately corrupted observation should fail.

```js
const G=require(process.cwd()+'/tests/sample-gate.cjs'),{lab}=require(process.cwd()+'/tests/lab-kit.cjs')
;(async()=>{const {P,J,ev}=await lab('coop',2,{seed:1171})
const F=J('(L.clearUi(),L.step(45),Math.ceil((RS.f+12)/4)*4)')
ev(G.hookJs(F,'__testX',null,'[g.scene]'));J('(L.step(35),1)')
for(let x of ['','null','none','{}']){
if(x)ev("window.__testX_sims.at(-1).used[0][0]='"+x+"'")
const r=J(G.readJs(F,'__testX'));console.log(x,r.ready,r.mismatch,r.missing,r.runs[0].act,r.inputs[0][0])}
P.close();process.exit()})()
```

Seed 1171, F80, seat zero active. At frame 76 used and received were both 507375. Replacing used with the string null gave same=false in that slot but ready=true, mismatch=false and missing=[]. Replacing with none was caught as missing, and {} as a mismatch. Since neither the records nor hashes are changed, modes-browser.cjs 131–155 has no failing input condition for this case. This is an injected negative control for the test, not a gameplay desync.

> Claude, finish A3-13. Verify every active input in the four-step window against the corresponding received input. Use seat participation at the actual step when a hero can transfer, die or leave. Preserve genuine inactive and follower exemptions. Reject null in each active slot with the other evidence intact. Run these controls across the six modes and retain the existing positive, singleton, replay and missing-peer checks.

### A3-05 • Low evidence defect • Reusing the page after a second prompt

The observed navigation and visible control changes are real. tests/save-guard-browser.cjs 38–50 now arms both observers and distinguishes timeout. The reload at 99–102 still reuses the original page when L2 is a dismissed prompt. In this state no departure occurred and the page can still prevent a reload.

With concurrent simulations and software Chromium, the ordinary blank test reached line 89's fixed 3.6-second wait with the next retry still outstanding. The read returned vol=true, live=3, saved=false, gain=0, wins=0 and L2 asked=true, arrived=false, timeout=false. The next goto aborted with net::ERR_ABORTED at 100/102. Slow destination under reduced animation load reproduced the same failure. HTML 25373–86 backs off from 3 to 6 seconds and beyond. Waiting 3.6 seconds after restoration can fall short when the first attempt already failed. In a separate delayed run the timing aligned and the check passed. This is intermittent. No conclusion of lost progress follows from that failure.

> Claude, complete A3-05. After storage returns, wait for the observed save state through the next bounded retry. Exercise restoration just after the first retry. If a second prompt is deliberately forced or a commit is missing, fail that check cleanly, close the guarded page without a second navigation and use a fresh page in the same context for the remaining assertions. Verify blank and slow on candidate and both old builds. Keep a real button click. Prevent the automatic retry from racing the manual Save now check by restoring storage on the click event. Report click errors.

### A3-14 • Low evidence defect • Overtime HUD uses mixed clocks

Both the unchanged tests/invasions.cjs and a second diagnostic copy scored 63/64. At lines 110–114, P1 remained in world 1 with bag 0010, and the note correctly denied retreat. The visible text sampled in the lab still showed the earlier ticket purchase. No gameplay lock failure.

To reproduce under load, log the following just before line 114, after capturing ot. Keep the original assertion on ot unchanged.

```js
console.log(J("[L.t,MW.hudAt,performance.now(),L.hud().includes('locked'),(RS.T.hud(),L.hud().includes('locked'))]"))
```

Observed [8583.33, 28650.73, 39425.65, false, true]. tests/lab-kit.cjs 12–16 advances an artificial clock from 1000. L.btns at 65 invokes the forced HUD hook (HTML 34022) using performance.now. The test calls it at invasions 31 and 59. At HTML 31409 and 32454–58 the next simulated update is skipped because the difference is negative. A redraw without stepping the game showed the lock. This pre-existing timing dependency was outside the implementation diff.

> Claude, fix A3-14 in the test harness. Keep simulated HUD reads on one clock. Check locked text plus world, ticket and refusal while a defender is alive. Preserve an unlocked control and prove the test fails if locked text is absent. Run with a deliberately slow setup. Do not change production Overtime rules.

## Closure register

| Finding | Disposition | Source and evidence |
|---|---|---|
| A3-01 | ✅ IMPLEMENTED AND INTEGRATED | mwFinish → pfMatch, HTML 25093–25141, pvpUDrop 25330–32, serialization 25504 and restore 25547. Reconciliation uses the list and per-device keys. Original loss reproduced only on old build. Combined independent probe above survived replay. |
| A3-05 | 🟡 PARTIALLY IMPLEMENTED | Real observers and button, residual abort above. |
| A3-06 | ✅ IMPLEMENTED AND INTEGRATED | HTML 161 and runTitle 35542. Fresh public title and assisted checkpoint cases. |
| A3-07 | ✅ IMPLEMENTED AND INTEGRATED | personnel.js 336–41 and 464–66, embedded module and simulated profile recovery. A stamped explicit clear now wins over the stale title. Legacy unstamped behavior retained. |
| A3-08 | ✅ IMPLEMENTED AND INTEGRATED | HTML 19839, 19999–20021, 23874, 32506, 33912–74. Title, rules, bag and Chairman copy inspected and simulated. Opening guidance checked in Chromium. |
| A3-09 | ✅ IMPLEMENTED AND INTEGRATED | HTML 19687, 27706–11, 31181–82 and tests/coop-rejoin.cjs 215–45. Three simulated clients confirmed live offer and funds, stale rejection, one new charge with ownership and closed control. |
| A3-10 | ✅ IMPLEMENTED AND INTEGRATED | HTML 31927–39 and 32032–69, tests/duel-transfer.cjs 65–89, tests/duel.cjs 149–88. Immediate HP and carried statuses compared, separate from later damage. Invasion home position and wallet checks passed. No transfer gameplay edit indicated. |
| A3-11 | 🟡 PARTIALLY IMPLEMENTED | Storage warnings improved. Stale notice and projected bonus above. |
| A3-12 | ✅ IMPLEMENTED AND INTEGRATED | HTML 25504–18 compares content excluding revision and time, allows local write, 25682 guards dirty retry. Refusal, replacement, real mutation and hung-write checks passed. |
| A3-13 | 🟡 PARTIALLY IMPLEMENTED | Multi-run comparisons improved, null input gap above. |
| A3-14 | 🟣 INCORRECT IMPLEMENTATION | Newly tracked lab clock issue. |

## Independent execution

Node 24, jsdom 26.1, Three 0.128, PeerJS 1.5.5, Playwright 1.49.1 and @sparticuz/chromium 131. All persistence faults used isolated stores and a stand-in account. Historical controls use 89fde5b unless specified.

| Class | Result |
|---|---|
| Unit | 163/163 module tests |
| Simulated | audit3-defects 46/46 versus 13/46 historical. A1 19, A11 10, A12 5, A7 5, A6 1, A8 5 plus no errors. One old failure compares old embedded Personnel against current module, so the old total includes a version mismatch. |
| Simulated | sample-controls 23/23 versus old gate 6/13, coop-sampler 8/8, duel-transfer 11/11, coop-rejoin 31/31, profile-merge 13/13, durable-rewards 9/9, invasions 63/64. Simulated clients and lab controls do not prove browser connectivity. |
| Assisted Chromium | audit3-browser 7/7 with named frame callbacks suppressed and a longer navigation deadline, 390 × 844 and 1280 × 800. Stock runs on new and old builds timed out loading pages. |
| Assisted Chromium | Stock blank guard aborted as above. Stock slow and historical attempts also encountered load timeouts. With named frame callbacks suppressed and longer navigation timeout, blank scored 5/6 twice including a delayed attempt. The visible Save now click missed its four-second deadline, with the button still present. V3 passed in both. No claim of a manual save gameplay failure. |
| Networked simulation | Duel timed out waiting for the Visitor Pass under concurrent load. Run alone it passed all 39 checks across two matches. The host returned with 68 HP and still had 68 at the old observation. The immediate transfer and subsequent health checks both passed. This does not reconstruct the historical 37 to 29 interval. |
| Public Chromium | Two separate browser contexts, game running without injected helpers, 390 × 700. Both received matching HTML. Guest resolved the host code, but at observation the game reported six timed-out direct attempts, zero of three relays reachable, zero relay answers and no accepted guest. Only loopback was available locally. A separate trial suppressing frame callbacks was also unlinked. No successful public turn, real network verdict or browser synchronization verdict. |
| Isolated stock Chromium | Blank destination passed the first three Z2 checks. V2 still reported clicked=false, button present and unheld. The next page load timed out at line 146. The test suppresses the click exception, so the reason for the missed click is unconfirmed. Verify manual saving on a normal browser before marking it covered. |

The six-mode 44/44, rejoin-browser 34/34, duel-browser 35/35, historical clean browser exits and complete 66-suite sweep remain author-reported here. The fixes record distinguishes the earlier broad build from the final guard changes. The Mirror-only draw and storm death are test variability, with no newly established combat defect. No real account, late cross-page ordering, physical phone, natural completion or comprehensive Testing 1 was exercised.

## Coverage update

This is a scoped update to the prior matrix. Historical evidence is carried forward for unchanged rows. One green point per requirement, no partial points, exclude deliberate deferrals. The [prior review](BBI-Audit-3-Reaudit.md) started at 514/606.

| Matrix IDs | Current classification and basis |
|---|---|
| 01.17, 03.35, 06.24 | ✅ Route guidance, effective pre-game rules and title, A3-08 |
| 02.24 | ✅ Position, encounter and damage preserved, invasion checks and immediate transfer lab, A3-10 |
| 07.113, 18.24 | ✅ Stale purchase rejected and live-shop preconditions proven, A3-09 |
| 07.118 | ✅ No redundant pending write in refusal probe, A3-12 |
| 16.46, 16.60 | ✅ Competitive credit and explicit title removal, A3-01 and A3-07 |
| 17.25 | ✅ Resume gating, A3-06 |
| 07.117, 18.22, 18.25 | 🟡 Save messaging, browser guard and multiplayer evidence, A3-11, A3-05 and A3-13 |
| 18.26 new | 🟣 HUD timing in the invasion lab, A3-14 |

Ten gains give 524/606 (86.5%) on the last denominator. With one new evidence check, **524/607 (86.3%)**. Of 629 rows, 524 integrated, 23 partial, none disconnected, two missing, one incorrect, 22 deferred and 57 runtime. The 106-item historical slice moves from 83 to 85 integrated through 03.35 and 16.46. Neither the percentages nor the green lab results certify a live network.

| Area | Strict coverage |
|---|---:|
| Multiplayer modes | 112/130 · 86.2% |
| Campaign, world and presentation | 71/86 · 82.6% |
| Workshop, combat and builds | 103/115 · 89.6% |
| Voting | 6/7 · 85.7% |
| Services, Mystery and escalation | 113/115 · 98.3% |
| Discovery and Personnel | 86/90 · 95.6% |
| Integration and recovery | 10/25 · 40.0% |
| Verification obligations | 23/39 · 59.0% |

Changed tasks in the original table are 1 (13/17), 2 (37/44), 3 (37/41), 6 (24/24), 7 (103/115), 16 (54/57), 17 (10/25) and 18 (18/26). The [decision register](BBI-Audit-3-Decisions.md) remains unchanged. The nine open choices, provisional caps, checkpoint time, rival Adrenaline and long-term ledger policy need no ruling to fix these four issues. Keep unapproved visuals and deferred phases outside this repair pass.

## Handoff

Prioritize A3-11 and A3-13, then A3-05 and A3-14. Keep A3-02, A3-03 and A3-04 as regression controls. Restore reliable evidence for the specific affected paths. Do not reopen the gameplay engine solely on a timing failure. The remaining release check is a public host and guest reaching a shared decision and agreeing on the consequence over a viable network. Capture direct or relay transport and both clients' state. Use the [Testing 1 checklist](BBI-Testing-1-Handoff.md) for physical layout, touch, recovery, longer sessions and balance. No full playtest was started.
