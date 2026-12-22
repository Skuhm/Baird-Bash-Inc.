# Testing 1 · Round 6 independent retest

**Testing 1 stays OPEN.** The two T1-01 reproductions separate the builds. I found a reproducible R&D sync failure and two false positives in the new gold check. Fixed routes explain the apparent difference in encounter placement. The link-break failure and the placement misses reproduced on both builds. Missing coverage stays unverified.

I tested main at `94a81ed6e5548f5f2e78ff2e7de9ddaaf7b5137a` against an independent extraction of `474f7d7`. I read the Round 6 repair record, the Round 5 retest and its evidence before comparing the implementations. The diff from `fb92275` has five HTML hunks. They add signText, use it for signKeep, voteSpot and hintBoxAt and restore dialStick. The game file at 8ba4a44, 69d1f72, 11987f8 and 94a81ed has Git blob `7d9d6a9abf45f2d1e78b367d053fb8914cefcd33`.

I downloaded [Pages](https://skuhm.github.io/Baird-Bash-Inc./) twice before publishing this report. Both bodies matched index.html byte for byte at 2,567,442 bytes and SHA-256 `473142ca5f16a6b054aeeed22b16c98e4434a9c008b53538d30443280d70485d`. The proxy returned HTTP 200. I used curl with certificate verification disabled, so this comparison establishes the returned bytes only. [Build and response details](tests/evidence/round6-independent/build.txt)

## T1-01 · active stick and flat text

**CLOSED for the reproduced overlap.** Native recurrence under the original default font configuration remains unverified. My two independent Chromium probes used the actual game renderer. One placed the old four zero-height ranges exactly using the flat-range aid. Another used CSS font metrics to get real zero-height ranges from Chromium without replacing the Range API. Both showed the defect on 474f7d7 and clear text on 94a81ed.

Use a fresh Classic Easy run at 568×320 with the opening Barrage Halls hint in room 0. Wait for the banner to disappear and close menus. Press (86,186), drag to (236,146), return to (86,216) without lifting, release, then press (86,170). The probe controlled steps and gave the hero extra health. Each reading has a screenshot pair with the text visible and hidden. I counted pixels with a maximum RGB channel change of at least 10 in the hint region, then intersected their centers with the stick and knob rectangles. Counts measure changed pixels within bounding rectangles, including shadows. They are not counts of obscured letters. [Raw coordinates and counts](tests/evidence/round6-independent/pixels.txt)

| 568×320 Roboto Bold with the aid | 474f7d7 base / knob | 94a81ed base / knob | Candidate painted bounds |
|---|---:|---:|---|
| Press | 2862 / 1121 | 0 / 0 | 12,251–164,311 |
| Drag | 583 / 0 | 0 / 0 | 12,225–164,285 |
| Return | 1840 / 449 | 0 / 0 | 12,253–164,313 |
| Release | 0 / 0 | 0 / 0 | 12,152–164,212, same as before |
| Higher press | 2866 / 979 | 0 / 0 | 12,235–164,295 |

![Old press with knob over hint](tests/evidence/round6-independent/flatc5center.png)
![New press with hint below stick](tests/evidence/round6-independent/flatr6center.png)

The aided ranges were 152.39, 139.75, 124.77 and 98.45 px wide at y 162, 177, 192 and 207. The candidate translated the hint by 99 px on press and 100.906 px on return. Release cleared the transform and width override. The aid-free zero-ascent/descent case gave y 157/172/187/202, press 2660/758 on the old build and 0/0 on the candidate. For a third control I forced empty range lists. Press went from 2858/1114 to 0/0. In all three conditions every word and measured style stayed unchanged across the six states. The style was 13 px, 800, white, shadow black at 0.8 offset 0/2 px, opacity 1, normal letter spacing and line height.

With web fonts blocked the current default resolved to NotoSans-Bold, 18 px ranges. The installed Roboto-Bold returned 15 px ranges even with the same old widths under slight hinting. Both regular-font controls cleared the stick on both builds. The flat case requires checking font identity and range height before counting. The first matrix actually selected Noto in place of the three requested machine fonts. The test rejected those cases. On retries I isolated the selected fonts with fontconfig and verified the faces in Chromium.

**S-01 OPEN, design decision.** At 568×320 and Noto 130%, with no active stick the two longest hints ended at y 357 and 334 on a 320 px screen. That loses 37 and 14 px at rest. The active-stick pass does not cover resting fit. Preserve the existing owner options.

## T1-01 · crowded dial hub

**CLOSED for the exception.** At 568×320 Noto Sans Bold use Map route test-contact-15. Finish the opening choices, advance 245 steps and wait for the hint fade. Press from (73,168), (74,159), then (60,186), moving each contact far and back. At the third far drag (210,116), step 31, the old page threw ReferenceError at signLayout line 37160. My probe stopped at the fault. In the candidate the top MOTHLIGHT HOLLOW arrow occupied x 358–503.81 and y 38–58. UTILITY CLOSET and TRAP VAULT each had a separate named arrow. [Before](tests/evidence/round6-independent/c5-target.png) · [After](tests/evidence/round6-independent/r6-target.png)

Source inspection found the missing local restored without catching exceptions. ESLint across inline scripts passed 3/3. The same check identified dialStick on 474f7d7 at 37160 and 85da3a9 at 37060, both 2/3. I injected a page error and closed that page before finishing the lab. The active list was empty, everPages still held the fault, and the no-error assertion failed. All three UI drivers opt into this check. sign-audit records flat ranges, uses the element for visible text without ranges and flags unmeasurable words. A zero-height range no longer sends the hint touch picker to an arbitrary default. The lab's aggregate aid assertion checks installation on every page and a positive total. It alone cannot establish a positive count for each page. Room readings have a separate flat-line condition.

## Measurement, networking and replay

| Finding | Independent evidence | Decision |
|---|---|---|
| T1-06 shot placement | Throw from mouse.move after the second spot was selected, and separately throw in the settled shot read. Test the host, reversed guest and both solo controls. All four candidate placement records retain (3,0), heading 5, stage and error after a void observation at step 101. The old driver loses placement context. Driver controls 30/30 vs 22/30. Fire measurement 85/85 and records only 69/69. | CLOSED |
| Profile change after traffic | Send eight default A–B messages then install 1 ms, zero jitter and loss. Request a report without sending again, then after two more sends. The old driver certified the traffic. The new report fails and retains the eight unconfigured sends. Controls including cuts, transitions, undeclared changes and delay bounds passed 49/49 vs 40/49. | CLOSED |
| Final shock pulse | Start at f12110 with 53 HP and f11341 with 73 HP. Run 90 real 1/60 s status ticks in both game builds. End at 47 and 64 HP. The old reader missed −2 at 12174 and −3 at 11428. The new reader reconciles both and passes 17/17 including expiry, wrong amount and simultaneous sources. | CLOSED |
| Workshop rollback fixture | Three loaded runs passed 19/19 each. At F 686, 670 and 645 the guest released at F−2. The host predicted 1, guest saw 0, host rolled back and replayed 0. The hold intercepted 2, 0 and 1 sends. In the middle run the guest had only reached F−3 when the hold lifted. With WK_RELEASE=2 both saw a win, the fixture failed and only 13/19 passed. | CLOSED |

The guest test intercepts outgoing cc.rb calls until the host has stepped F. Subsequent sends carry unacknowledged input. The fixture assertion is check 11, before the rollback payout assertion at 12. The game transport, tickAway, combat, transfer and settlement functions have no diff. Three accelerated two-browser b-duel runs each passed 22/22 with reversed roles, lag and rematch. I inspected all paired movements, shot records and results. Each accepted pair matched heading, floor, kit, clear path and 30 steps. [Pair and room verification](tests/evidence/round6-independent/network.txt)

The simulated online settlement suite passed 400/400. I checked 48 distinct match IDs per room in eight rooms, correct winners and draws, quiet finished clients, no desync, unchanged shards and no unconfigured links. Minimum delay was 1 ms, normal 48.00–72.00 ms with 1.955% and 2.083% loss, jitter 20.03–140.00 ms with no loss and loss profile 32.01–48.00 ms with 10.348% and 10.515% loss. The four-step draw rule is unchanged.

## Open findings and controls

### OPEN · false font certification in the harness

In a scratch copy of t1-hint-fit I selected only the Noto 130% flat case, aborted its fonts.gstatic.com responses and selected system Roboto. The actual condition line reported **Roboto-Bold (system), 6 lines** and still passed 3/3 under the Noto 130% label. The normal run used served Noto with nine lines. In runFlat, okFont accepts an absent c.want, and this variant omits it. Validate the actual served face and increased metrics before counting the scenario. Keep the existing 22 held, six painted and positive flat-box requirements. See fontMut.log and fontmut.py. This is a new test case in Round 6, so 474f7d7 has no equivalent assertion.

### OPEN · R&D link break

In tests/coop-services-online.cjs run ONLY=rnd. Put the guest on the R&D mat, select the first item twice, confirm the preview, cut P1–P2 for two seconds and restore it. The operation applied once and the builds agreed, but both clients reported desync. Six targeted runs per build produced two failures on 94a81ed (rndr6-1, 3 each at f1430/1439 and rndr6-5, 1 at f1293/1312) and one on 474f7d7 (rndc5-5, 3 each at f1190/1187). Neither seat dropped. The three complete services runs per build did not hit this sync failure. This predates Round 6. I did not establish the cause.

### OPEN · gold assertion accepts unrelated changes

The earlier `[5,13]` has a valid explanation. I read csonline2 and independently reproduced [4,4] → [4,12] → [5,13] on route n6. In cashr6-2, pfRoomTick pays the guest at 1268, then kill calls earn(1) at 1342 for both. The corresponding cashc5-1 steps were 1288 and 1361. The old endpoint test also failed with [6,14] in servicesc51. The new test correctly separates the friendly gift from subsequent rewards in these examples.

The new assertion is still too permissive. Replay the actual explain and goldOk expressions from tests/coop-services-online.cjs on two copies of the three csonline2 rows. See `gold.log` in the archive. The original passes, wrong gift amount fails and removing the foe decrease fails. Now change the final wallets to [1004,12] on both pages, leaving the one-foe decrease. **It passes.** Restore the original and move the second client's gift step ahead by 50. **That passes too.** The recorder skips steps with unchanged gold, compares foe counts between gold changes and accepts any nonnegative delta when the count drops. The client comparison retains the number of gifts without the gift step. Check actual payout sources, recipient amounts and confirmed steps on both clients. These are reader failures. I observed no incorrect game payout.

### OPEN · encounter fixture can select an unusable point

I forced the same host start ID on each build, left seed 1022 and ran the same encounter driver with the real room setup. I tested 32 paired IDs, including ten that reached Mothlight Hollow. Both builds placed 29/32 and missed **n26, n55 and n58**. Two initial candidate attempts on n22 and n23 timed out before the fight. Both completed on retry. Neither timed-out attempt counted. This comparison explains why unpaired random runs can disagree and does not estimate the production frequency.

On n26 the first top-view stretch is swarm, room 0. The vent belongs to room 3. The scripted draw uses [0.5,0.5], which maps to world (3.425,6.475). I traced each actual doorFree call made by secFree during pfRoomSetup. On both pages of both builds, all 109 attempts failed, 81 on floor carving and 28 on props. Thus secFree returns null before g.pfE is set. The center [0,0] is free. Repeating with that alternative **in the test draw only** placed a mimic on both pages of both builds. n18 was a positive control at the original placement. This isolates the fixture failure without changing the game's search or encounter rules. Keep an explicit failed-placement control and use a verified shared clear location for the independent payout check.

[Paired IDs and rejection counts](tests/evidence/round6-independent/encounters.txt) · The per-point records are why{r6,c5}-26 in the log archive. Suffix 261 means run 26 with ALT=1. The early n1–12 probe shadowed the depth variable in an extra diagnostic on the null-only branch. No null occurred there. From ID 13 onward I renamed that local, including in all failing probes.

## Pilot aids and test boundaries

The shopper guard raises maxHp and HP together on a scheduled step, then restores the captured maximum **at full HP**. In duel1 the host shopped on steps 67–11166 and 11917–12264. The friend was guarded 11447–11850 during the first invasion, including the hit observation. In the reversed match the guest shopped on 71–13012. Shopping and the first friend's survival were aided. Off checks precede the relevant entry or later lethal resolution. I do not infer natural survival or unassisted completion. The guard does not write tickets, the shop transaction, the invasion outcome, evictions, death, results or hashes. Scenarios timing out before guard removal lack a completed on/off record.

In the first completed Duel the doorAid evidence was an empty array. I separately ran the actual helper with two synthetic page states and a controlled clock. A foe prevented action, then 40,001 ms in the same cleared room scheduled both pages for step 164. Seat 1 moved from (−0.37,5.48) to (0,−7.35) near the door at (0,−8.85). The other seat, health and gold remained unchanged. It is a one-step repositioning aid. This control does not show the pilot naturally reaching a door.

The T1-03 test still demands TIME UP with the room over on each page and rejects TIME 0s at every reading. It may stop when both are over, or after at least 60 pairs once both simulation frames exceed F+180. The 450 iterations with 200 ms sleeps bound scheduled waits, not total elapsed wall time including page calls. The test does not require every successful trace to run through F+180.

## Regression record

The [run ledger](tests/evidence/round6-independent/runs.tsv) covers the first two execution sessions. [Follow-up observations](tests/evidence/round6-independent/follow-up.txt) cover the later runs. [Exceptions](tests/evidence/round6-independent/exceptions.txt) includes expected control failures, crashes, timeouts and interrupted attempts. Exit 130 marks a stopped or stalled job. Reset marks a workspace restart, with the time the interruption was recorded. The 238 entries comprise 176 zero exits, 45 nonzero exits other than stops, four stopped jobs and 13 interrupted by two resets. **These are invocations, not a pass rate.** Some probes intentionally catch exceptions or return zero to expose a false positive.

| Area | Results to the second restart |
|---|---|
| Flat stick | 232 readings each, 3→2→1→0→1→2→3. Candidate 230 held clear vs zero on 474f7d7. Candidate aid counts 42 and 928. Three portrait room checks in hs showed flat lines. |
| Hint fit | hf and hfRetry stopped under load, hfFinal interrupted. hf6 reached the walk through 375×667. A pre-contact 720×400 Liberation Sans reading gave painted bounds [12,132,228,197] outside [12,150,204.86,195]. Two focused repeats passed 7/7 each with [12,153,204,197]. The original discrepancy is unexplained. |
| Dial hub | Full WebGL exact plus ten 568×320 hubs with 2,100 clean generated readings before the page crashed at the next size. The first old matrix stalled. |
| Votes and UI | Full WebGL signs stopped waiting for a room banner/menu at 320×568 after 13 passes. UI crashed during reload after 16. Accelerated signsFast 107/107, 36 pages with 38,276 flat boxes. uiFast 62/62, including TIME UP on both clients. t1-hud 13/13. |
| Campaign and rollback | duel1 and duel4 40/40 each. duel2 stalled buying a guest Bounty Notice, duel3 buying a host Visitor Pass. Neither completed Duel recorded a natural doorAid use. duel-transfer 11/11, coop-rejoin 31/31, coop-sampler 8/8. The first coop-bots movement and duel-fallback 190-second waits failed and passed on retry. |
| Matches | ffa3 timed out buying items, one retry was interrupted, then passed. Teams timed out waiting for P1/P3 purchases. Final passed. Teams-shared timed out buying P1's Visitor Pass on both builds. PvPvE timed out reaching room two on both, with vote 2 on all candidate pilot snapshots and vote 0 at step 1 in the old snapshots. I cannot attribute both timeouts to the same vote fault. |
| Browser multiplayer | Accelerated duel-browser passed, rejoin-browser 17/17. Modes 43/44 with incomplete P2 input history for Possession sample 1236, state equal. Full six-mode accelerated retry 44/44. No co-op build failure observed. |
| Transport | Stock net-shim could not connect. Local STUN and loopback enabled gave 2/2. Direct full-render runs crashed and stalled in FFA. Relay timed out on the FFA visit. Accelerated direct and local forced relay completed all six modes each. Path records show all direct or all relay respectively. |
| Persistence and audits | Audit 3 jsdom 46/46 and 74/74, review 23/23, validation 16/16. Browser Resume trial click missed its 1.2 s limit on the phone, a retry crashed and a further run failed both sizes with the button visible. Save guard blank failed Save now, timed out loading on retry, then 5/6 with a visible enabled button and zero observed clicks. Slow timed out loading, then 5/6, then 6/6. Workshop, progression, map progression, persistence, durable rewards, profile merge, run resume and recovery defect checks passed. |
| Other | Node modules 163/163. pvp-test and battle-equiv with history passed. The first lifecycle run completed A–C before interruption. Duel settlement reached the close-KO sweep. Subsequent work is listed below. |

The paired vote driver reads both pages concurrently. It requires six readings per client per vote, three ordinary and three held per touch client, twelve observations altogether. It does not demand six held readings per client. The desktop has no stick. On 320×568 with 568×320, 375×667 with 844×390, and 390×844 with 1280×800, gate and door votes resolved to the same stop and next room in the accelerated run.

## Evidence and limits

[Evidence folder](tests/evidence/round6-independent/) includes screenshots, the ledger and compressed JSON maps of filename to original text. `logs-1.json.gz` contains console logs, `data-1.json.gz` contains structured records, and `probes-1.json.gz` contains the independent scripts, local transport diff and font configuration. Paths were shortened and terminal escapes removed. For example, from the evidence directory run

```sh
gzip -dc logs-1.json.gz | jq -r '."gold.log", ."cashr6-2.log", ."whyr6-26.log"'
gzip -dc data-1.json.gz | jq -r '."duel-settle-online.json"' | jq '.rooms[].stats'
```

Ledger defaults 94a, 474 and 85 denote 94a81ed, 474f7d7 and 85da3a9. Driver swaps tries5 and net5 use B_DUEL and B_NETLAB from the old tree. records uses FM_RECORDS_ONLY=1 and wkbad uses WK_RELEASE=2. Probes select the actual source via SRC or load both trees. Fixed encounter IDs are the numeric suffixes in enc logs. The two script roots r6 and c5 are the candidate checkout and the old index/lib/tests archive. Old HTML fixtures came from d6fdd2b, 75b19cd, 0b4b95c and 24a696c.

Node 22.24, Playwright 1.49.1, Chromium 131.0.6778.0 with SwiftShader, Three r128, jsdom 26.1, PeerJS 1.5.5, peer 1.0.2, aedes 0.51.3 and mqtt 5.17. Chromium used one raster thread and disabled GPU compositing. Visual captures used WebGL. Accelerated runs omit the renderer's final draw, retaining game logic, DOM, camera and browser transport. They supply behavior and geometry evidence only. Browser networking used local signaling, local STUN for direct connectivity, and local MQTT for relay. jsdom uses simulated traffic. No physical phones, Safari, Firefox, live PeerJS, public TURN or public MQTT coverage. No scope changes, historical edits or reopening of T1-02–05, prior T1-06 history, Duel agreement, network configuration or Audit 3. D01–D22 remain open and D20 deferred.

## Follow-up and final disposition

**Testing 1 stays OPEN.** The active-stick and render exceptions close at the reproduction level. The broader visual regression matrix is incomplete. Keep S-01, the font and gold assertion defects, the encounter fixture and the R&D sync failure open. Preserve the campaign pilot and browser reliability failures for investigation. I found no independent basis to reopen the previously closed findings.

The [follow-up run record](tests/evidence/round6-independent/follow-up.txt) transcribes the console evidence available when the runner went offline. The earlier archives remain intact. I could not retrieve the last session's complete raw logs, screenshot files or final exits from the disconnected runner. A partial or accelerated result does not close missing full-render coverage.

| Check | Additional results |
|---|---|
| Flat-text control | 474f7d7 failed exactly the 12 flat contacts in the 106-check subset. The old room control passed 3/8 with all five touch cases failing, 1,420 flattened boxes on six pages. The candidate portrait room repeat passed 5/5, 755 boxes on three pages. Both landscape room checks cleared on the candidate. |
| Candidate WebGL walk | The first three portrait sizes completed. At 390×844 the hero reached all eight points in 767 readings, 758 held. The landscape and desktop walk and final dials check remain unverified. No single 134/134 result. |
| Desktop gate setup | In the 1280×800 held-contact suite, approach stop1. The pilot entered Trap Vault with a Wager open instead of remaining in the hub. The gate assertion correctly failed. No valid gate reading there and no demonstrated sign regression. The disconnected runner prevented the planned isolated retry. |
| Dial controls | The complete accelerated driver passed 14/14 vs 5/10 with the old four-hub filter. The four-hub control also fails the five-hub minimum independently of any exception. The decisive evidence is the step-31 exception and missing reads. Exact plus names in full WebGL on 474f7d7 gave 5/8. The candidate's additional full-render name and two-size generated cases are unverified. |
| Browser reliability | Paired audit3-browser reruns gave 5/7 on both builds. Blank-destination Save now failed on both. The slow-destination candidate passed on retry. Full-render paired vote and UI completion is unverified. |
| Network, lifecycle and settlement | Network stress passed all 22 scenarios. Join diagnostics, co-op charms and duos passed. Lifecycle A–C assertions completed earlier and the F/G invocation passed 24/24 including baseline checks. D/E and recovery-sweep have no verified completion. The remaining settlement block passed for Duel, three- and four-seat FFA, both Teams arrangements and PvPvE. Arena and result-sync have no recovered verdict. |

For the next round, preserve failed fixtures as controls. Require a real served face and increased text metrics, compare wallet events against their sources per confirmed step, test the same room IDs on both builds, and find the first divergent state across the R&D cut. Resolve the interrupted checks before requesting closure. Leave S-01 to the owner. No game or historical document edits were made in this retest.
