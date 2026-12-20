# BBI Audit 3 • Independent implementation and regression review

> **Start Testing 1 on 50fc866.** The [independent closure review](BBI-Audit-3-Closure.md) closes A3-11, A3-13, A3-05 and A3-14. All 14 tracked repairs are closed across rounds. Strict coverage is 528/607 (87.0%). Public multiplayer and physical devices still require live evidence. Earlier verdicts below are historical.

> **Historical review at aaebddf** · [Findings, reproduction scripts, scores and repair prompts](BBI-Audit-3-Remediation-Review.md). The high-severity competitive recovery case passed. Carry forward A3-05, A3-11 and A3-13 with narrower scope, plus A3-14. Earlier statuses below are historical.

> **Update for 89fde5b** · [Independent re-audit, new probes and current scores](BBI-Audit-3-Reaudit.md). A3-01 and A3-05 remain open. The original A3-02, A3-03 and A3-04 reproductions are repaired. Keep A3-06–10 and add A3-11–13. The material below records the earlier 82fe021 baseline.

**20 December 2026 • Hold comprehensive Testing 1.** Strict coverage is **508/603 (84.2%)**. Two confirmed high-impact persistence failures invalidate progress comparisons. A third leaves recoverable awards volatile. Public multiplayer reached signaling but no guest link. The repair queue also covers three presentation and profile issues and four test reliability findings. No gameplay changes in this audit.

[Repairs and individual prompts](BBI-Audit-3-Remediation.md) · [Decisions](BBI-Audit-3-Decisions.md) · [Testing 1](BBI-Testing-1-Handoff.md)

## Revision and public evidence

| Check | Observed |
|---|---|
| Git main, GitHub connector and API | [82fe021e51a77e64922b194343c0546135a0f008](https://github.com/Skuhm/Baird-Bash-Inc./tree/82fe021e51a77e64922b194343c0546135a0f008). Same as the requested baseline. No subsequent V repair present at review. |
| Last HTML change | [505b429](https://github.com/Skuhm/Baird-Bash-Inc./commit/505b429) addresses Z1–Z4. 35a59dd adds deployment documentation. 82fe021 is a review. |
| Latest successful Pages deployment observed before audit commit | [8702420212](https://api.github.com/repos/Skuhm/Baird-Bash-Inc./deployments/8702420212/statuses) at 82fe021. Identical bytes cannot distinguish these documentation revisions. |
| [Public root](https://skuhm.github.io/Baird-Bash-Inc./) | HTTP 200. Direct fetch and Chromium 390 × 844 and 1280 × 844 matched the 2,499,644-byte repository HTML. SHA-256 63517938ede41f949423f28833afbb751866f7046e6f8922c0c584aa2bfa7dd5 |
| Rendering | lib/three.min.js on Pages, repository and cdnjs r128 were identical, 603,445 bytes. SHA-256 9274bbcec8d96168626c732b5d31c775aa8cfb7eaa0599bec0c175908a2c1ce2 |
| Dynamic scripts | Both jsDelivr and unpkg copies of PeerJS 1.5.5 matched each other (86,948 bytes, SHA-256 7604d8c31bec4f134b0d15c2d80b1d095ea18af005354f439f14291fcd7b4168). MQTT 5.17.0 matched across both (345,433 bytes, 75edc7f9be6a86d5ed6e6dcb76037df682b289fa5db2cd2d927a61608f95b546). HTTP retrieval does not test relay reachability. |
| Public entry | Fresh Map title, Easy to Inspiration cards and Friends to campaign lobby in Chromium. Desktop click timed out under load. Two clean touch contexts reproduced A3-06. Host displayed Duel, Classic, invasions on, normal powers, shared host upgrades, final only. Guest found the code but two direct attempts timed out, zero of three backup servers reachable. Host remained alone. No public match or shared vote. No device or general outage conclusion. |

## What changed in the assessment

The old 588-row register had 402/567 before subsequent targeted reviews. Applying the last 106-row overlay mechanically gives 484/567. Those are historical carry-forwards. The identical baseline still has the published 82 verified, 21 partial, two absent and one incorrect in that subset. No V finding was closed by a new commit. V1–V3 reproduced on both d6fdd2b and the current build. V4 accepted a stale frame. V5 selected the wrong build and lost the browser context. Earlier heap exhaustion was not independently reproduced in a single default-heap run.

The live campaign is substantive. The online Duel path creates per-world campaign state instead of the quick Battle waves. PvPvE and Possession use real shared Classic play. Arena is purpose-built. Only co-op, Duel, three-way/FFA and Teams can opt into Map in the room. Solo defaults to Map unless Classic was saved. A graph pass proves topology only. Forced wins cannot establish enemy damage, navigation comfort or natural completion.

Move forward now with isolated route, build, visual and service verification. Before comprehensive Testing 1, require durable outcomes for A3-01–03, dependable reruns for A3-04/05/09/10 and a real public paired gameplay and choice proof for the multiplayer baseline. Fix the false Resume control before resume usability trials. An isolated public network failure is a coverage gap. Testing 1 should own natural play, balance, comfort, physical performance and broad network variety. Do not gate these on optional art, content variants or endgame.

## Authority and exclusions

- Use both Claude queues, MULTIPLAYER.md and the Campaign and World Map briefs. Planning 3 §§10–18 governs later terminology, hybrid routes, Mystery as a destination, Wager inside a room, Overtime as an Assignment and separate management. Preserve five starting slots and existing prices. DESIGN.md, PVP.md, ONLINE-PVP.md and NETWORK.md describe earlier systems. Older Arena and local versus remain separate, with explicit labels. No matchmaking requirement.
- Planning 1 and 2 context distinguishes Trial Pacts from ordinary Rule Changers. See 18053, 18616, 18902 and Duo Design 427. The later written scope takes precedence over discarded standalone Trial, Transformation, Cache, Mentor, Vault and Shrine proposals. The Planning 3 brief supersedes the earlier deferral of new destinations. Actual owner excerpts and project summaries were available, not a complete transcript archive.
- Historical evidence reviewed by issue and scope includes PvP Deployment Audit, Task 9 Audit, Tasks 10–17 Audit Handoff, Task 14/16/17 records, Remediation After Task 17, Planning 3 Audit, Runtime 50, Audit 2 and its Remediation, Reaudit, Followup, Recovery, Validation, Validation Review and Fixes, and the prior Testing handoff. Runtime 50 references external logs, not all in Git. Keep archived mismatches distinct from later reported passes.
- Look 1–6 context and BBI-L6-Handoff.md report zero catalog decisions at delivery. Polished 16× isometric corporate fantasy and the Knight, Spider and Wyrm benchmarks guide review. Earlier pixel, cel and higher-resolution studies, new roster variants, room and prop generators, Tower layouts and L6 approval studio are external studies. No authorization to replace the shipped art or Forge. The live projected camera uses an orthographic matrix despite the camera constructor. Plunge declares top view at 16862. Dormant shaft helpers alone cannot demonstrate a live transition. doorSpots 7483–7503 prefers the far end, with clearance search. Player-relative gates are a proposed alternative. No new preset, species, desk or animation treated as approved by default.
- The deployment comparison covers HTML and runtime assets. All eleven root rule modules have corresponding embedded implementation blocks. Line comparison found contiguous matching blocks of 971 campaign-map, 479 secrets, 280 run-services, 227 rnd-lounge, 504 mystery, 285 optional-risk, 470 personnel, 68 door-votes, 147 invasion-rules, 118 arena-rules and 53 possession-rules lines. Wrappers, comments and exports differ. A module match alone earns no live-path proof.

## Scoring

One status per row. ✅ IMPLEMENTED AND INTEGRATED, 🟡 PARTIALLY IMPLEMENTED, 🟠 IMPLEMENTED BUT DISCONNECTED, 🔴 MISSING, 🟣 INCORRECT IMPLEMENTATION, ⚪ INTENTIONALLY DEFERRED, 🔵 REQUIRES RUNTIME VERIFICATION. Credit equals green divided by all except white. Equal weights include evidence obligations. Subsystem and task tables partition the same rows. Multiple requirements can share a single defect. No partial points. This measures documented coverage, not bug probability or a completion forecast.

588 existing IDs plus 19 Task 18 items and 18 additional checks give 625. Expanded coverage separates async purchase and refund, UI, combat and evidence controls. Scope judgments differ from the prior overlay. Provisional caps and one Review per tier meet the functional minimum. Knockout semantics limit broad combat parity. Six shared device rows await runtime evidence. Two missing options are policy-dependent. Neither fixtures nor proposed content are scored as live. There is no independently established disconnected row under this classification.

The matrix rebuild uses earlier row definitions and targeted traces, current code inspection, rule comparison and sampled executions. Static-only rows are implementation assessments. They are not independent runtime confirmations of every subpoint, asset, state permutation or call site. No exhaustive end-to-end certification is claimed.


Within the original 106, this review assigns 83 integrated, 14 partial, two missing, one incorrect and six runtime checks (78.3% strict). The 588-row slice alone gives 489/567 points. Changes in this review are evidence and scope adjustments on unchanged code. Additional numeric anchors on early tasks map matching historical source spans to this revision.

## Rollup for planning

| Area | Tasks | Implemented | Strict |
|---|---|---:|---:|
| Multiplayer modes | 1–4 | 109/130 | 83.8% |
| Campaign, world and presentation | 5, 6, 10 | 70/86 | 81.4% |
| Workshop, combat and builds | 7 | 98/113 | 86.7% |
| Voting | 8 | 6/7 | 85.7% |
| Services, Mystery and escalation | 11–14 | 113/115 | 98.3% |
| Discovery and Personnel | 15–16 | 84/90 | 93.3% |
| Integration and recovery | 17 | 9/25 | 36.0% |
| Verification obligations | 9, 18 | 19/37 | 51.4% |

The 36% integration score includes checks reserved for physical and public use. It does not mean 64% of networking code is absent. Similarly, a fully credited subsystem can share a defective save path. Cross-system dependencies are scored at the failure boundary.

## Task scores

| Scope | ✅ | 🟡 | 🟠 | 🔴 | 🟣 | ⚪ | 🔵 | Credit | Strict |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 Campaign Duel | 12 | 1 | 0 | 0 | 1 | 0 | 3 | 12/17 | 70.6% |
| 2 Invasions | 36 | 0 | 0 | 0 | 0 | 0 | 8 | 36/44 | 81.8% |
| 3 Shared and host rules | 36 | 1 | 0 | 1 | 0 | 2 | 3 | 36/41 | 87.8% |
| 4 Possession and Arena | 25 | 0 | 0 | 0 | 0 | 1 | 3 | 25/28 | 89.3% |
| 5 Encounters and visuals | 22 | 0 | 0 | 0 | 0 | 1 | 11 | 22/33 | 66.7% |
| 6 Campaign routing | 23 | 0 | 0 | 0 | 1 | 0 | 0 | 23/24 | 95.8% |
| 7 Workshop and builds | 98 | 1 | 0 | 0 | 3 | 3 | 11 | 98/113 | 86.7% |
| 8 Shared navigation | 6 | 0 | 0 | 0 | 0 | 1 | 1 | 6/7 | 85.7% |
| 9 Integrated proof | 5 | 3 | 0 | 0 | 0 | 0 | 5 | 5/13 | 38.5% |
| 10 World and hybrid routes | 25 | 3 | 0 | 1 | 0 | 5 | 0 | 25/29 | 86.2% |
| 11 Services and respec | 40 | 1 | 0 | 0 | 0 | 0 | 0 | 40/41 | 97.6% |
| 12 R&D and Lounge | 24 | 1 | 0 | 0 | 0 | 4 | 0 | 24/25 | 96.0% |
| 13 Mystery | 27 | 0 | 0 | 0 | 0 | 0 | 0 | 27/27 | 100.0% |
| 14 Escalation | 22 | 0 | 0 | 0 | 0 | 0 | 0 | 22/22 | 100.0% |
| 15 Secrets and Crossroads | 32 | 1 | 0 | 0 | 0 | 2 | 0 | 32/33 | 97.0% |
| 16 Encounters and File | 52 | 2 | 0 | 0 | 2 | 3 | 1 | 52/57 | 91.2% |
| 17 Integration and recovery | 9 | 3 | 0 | 0 | 1 | 0 | 12 | 9/25 | 36.0% |
| 18 Audit evidence | 14 | 5 | 0 | 0 | 4 | 0 | 1 | 14/24 | 58.3% |
| **All** | 508 | 22 | 0 | 2 | 12 | 22 | 59 | 508/603 | 84.2% |

## Subsystem scores

| Scope | ✅ | 🟡 | 🟠 | 🔴 | 🟣 | ⚪ | 🔵 | Credit | Strict |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Duel | 12 | 1 | 0 | 0 | 1 | 0 | 3 | 12/17 | 70.6% |
| Invasion | 36 | 0 | 0 | 0 | 0 | 0 | 8 | 36/44 | 81.8% |
| Shared | 21 | 0 | 0 | 0 | 0 | 0 | 3 | 21/24 | 87.5% |
| Host | 15 | 1 | 0 | 1 | 0 | 2 | 0 | 15/17 | 88.2% |
| Spirit | 10 | 0 | 0 | 0 | 0 | 1 | 1 | 10/11 | 90.9% |
| Arena | 15 | 0 | 0 | 0 | 0 | 0 | 2 | 15/17 | 88.2% |
| Zone | 16 | 0 | 0 | 0 | 0 | 0 | 8 | 16/24 | 66.7% |
| Visual | 6 | 0 | 0 | 0 | 0 | 1 | 3 | 6/9 | 66.7% |
| Map | 23 | 0 | 0 | 0 | 1 | 0 | 0 | 23/24 | 95.8% |
| Shop | 31 | 0 | 0 | 0 | 3 | 0 | 0 | 31/34 | 91.2% |
| Pay | 12 | 1 | 0 | 0 | 0 | 0 | 4 | 12/17 | 70.6% |
| Benefit | 17 | 0 | 0 | 0 | 0 | 0 | 5 | 17/22 | 77.3% |
| Build | 38 | 0 | 0 | 0 | 0 | 3 | 2 | 38/40 | 95.0% |
| Vote | 6 | 0 | 0 | 0 | 0 | 1 | 1 | 6/7 | 85.7% |
| Proof | 5 | 3 | 0 | 0 | 0 | 0 | 5 | 5/13 | 38.5% |
| World | 14 | 3 | 0 | 0 | 0 | 4 | 0 | 14/17 | 82.4% |
| Fork | 11 | 0 | 0 | 1 | 0 | 1 | 0 | 11/12 | 91.7% |
| Rest | 11 | 0 | 0 | 0 | 0 | 0 | 0 | 11/11 | 100.0% |
| Store | 13 | 0 | 0 | 0 | 0 | 0 | 0 | 13/13 | 100.0% |
| Respec | 16 | 1 | 0 | 0 | 0 | 0 | 0 | 16/17 | 94.1% |
| Lab | 13 | 1 | 0 | 0 | 0 | 3 | 0 | 13/14 | 92.9% |
| Lounge | 11 | 0 | 0 | 0 | 0 | 1 | 0 | 11/11 | 100.0% |
| Mystery | 27 | 0 | 0 | 0 | 0 | 0 | 0 | 27/27 | 100.0% |
| Risk | 13 | 0 | 0 | 0 | 0 | 0 | 0 | 13/13 | 100.0% |
| Review | 9 | 0 | 0 | 0 | 0 | 0 | 0 | 9/9 | 100.0% |
| Secret | 23 | 1 | 0 | 0 | 0 | 2 | 0 | 23/24 | 95.8% |
| Hub | 9 | 0 | 0 | 0 | 0 | 0 | 0 | 9/9 | 100.0% |
| NPC | 16 | 2 | 0 | 0 | 0 | 0 | 0 | 16/18 | 88.9% |
| File | 15 | 0 | 0 | 0 | 1 | 0 | 1 | 15/17 | 88.2% |
| Merit | 16 | 0 | 0 | 0 | 1 | 0 | 0 | 16/17 | 94.1% |
| Clue | 5 | 0 | 0 | 0 | 0 | 3 | 0 | 5/5 | 100.0% |
| Net | 3 | 0 | 0 | 0 | 0 | 0 | 4 | 3/7 | 42.9% |
| Service | 2 | 1 | 0 | 0 | 0 | 0 | 5 | 2/8 | 25.0% |
| Resume | 1 | 2 | 0 | 0 | 1 | 0 | 0 | 1/4 | 25.0% |
| Input | 3 | 0 | 0 | 0 | 0 | 0 | 3 | 3/6 | 50.0% |
| Audit | 14 | 5 | 0 | 0 | 4 | 0 | 1 | 14/24 | 58.3% |
| **All** | 508 | 22 | 0 | 2 | 12 | 22 | 59 | 508/603 | 84.2% |

## Shared implementation traces

Each matrix row inherits the named trace including entry, state boundary and network scope. Numbers refer to index.html unless a module is named. Suites are locators under tests with extension .cjs except root rule tests. A locator alone is not a pass.

| Key | Player path, calls and storage | Related checks |
|---|---|---|
| Duel | Friends → PvP campaign → host or join → Duel. 846, 33762, 31385 rbHostBegin, 32334 mwCfg, 32356 mwBuild → 7207 newRun, 32010 mwSwitch. Independent snapshots, common seed, 32153 mwFinal → 32185 mwFinish. Competitive record only. | group-modes, rival-paths, result-sync |
| Invasion | Home shop → bag → target or retreat. 31629 mwTk reads ticket metadata, 31756 mwCmd validates wallet, 31721 mwSend moves a blob, 31815 mwArrive rechecks, 31862 mwPost returns or eliminates, 32280–32323 bag and warning. Match scope. | invasions |
| Shared | Friends 843–849 → 33712 lobby → 31385 rbHostBegin → 32333–78 worlds. Co-op uses 31416 rbBegin, 31499 rbCredit. 19676–96 wallet and build swap, 24385 mpCanHit, 33053 Arena override. Permanent co-op, competitive results only for rivals. | group-modes, coop-services-online |
| Host | Host Match and option buttons 33664–33755 → 31385 packet → 32343–56 sanitization → 7613 pwCap, 24416 mwEarnHit, 32062 mwZone and 32114 mwCpPost. Settings apply per room. Legacy bots have separate entry. | pvp-settings |
| Spirit | Match Possession → 32365 one hero, 32463 pzBegin → 32488 pzTake, 32553 pzPost → 32583 pzSwap, 32625 pzEval. HUD 32656. Eligible live enemies, session roles only. No credit for the local crown game. | possession |
| Arena | Campaign Match Arena → 32377 arBegin → 32743 arShape, 32779 arRoom → 32933 arPicks, 33015 arStep → 33053–75 boundary checks. Session only. Distinct from 847 quick arena. | arena |
| Zone | Choose Assignment or management gate. 20070 enterStop → 20097 stopLoad → 19778 enterArea or 7343–60 Crawl, 19819 areaRoomEnd → 20129 stopSettle. 26559 enterFinal. Run build survives, rewards through wkBatch. See zone table. | map, map-progression |
| Visual | Default play 1688–1777 projection through 1750, 1767 camTop, 3333 roomShape, 3657 tele → 3739 teleStrike, 4570 genAnim, 4596 anim, 26037 custAnim. 6393 animateBody and 6721 preview alone do not prove selection. Runtime geometry, no L6 import. | browser opening only |
| Map | Level or Route Map → 7207 newRun, 23816 mapWanted → 20985 forGame, 20056 routeStart → 20049 routeHubDoors, 23843 mapEnter, 23880 mapSettle. Pause 23909 mapDraw. 35240 checkpoint, 21046–61 result. Shared entry only via 31377. | map, map-progression, run-resume, map-debt |
| Shop | Character 518 → 25171 WORK_CATS and WORK → 25819 buyWork or 26249 wkRefund → 25419 metaTry → 25395 saveMeta. 25228 wkMigrate preserves receipts. Next run snapshots benefits, host can share ranks. Account caveat A3-02. | workshop, map-progression |
| Pay | 7391 roomEnd or 19819 areaRoomEnd → 25954 wkAreaWin → 25474 wkEvent → 25530 wkFlush → 25681 wkSettleAll. 25766 end event, 25806 close. Profile and waiting list per player. 35730 goalClock extracts visible deadlines. | map-progression, save-guard-browser, validation-defects |
| Benefit | Workshop flags and room events → 25840–25955 Backbeat, bonus stock, bounty, Twins, wkGot → 35051 stock or 33969 pick. Receipts and unlocks profile, run effects per build. | workshop, map-progression |
| Build | Inspiration and room rewards → 33929 powerChoices, 33969 openNextPick → 34159 gainPower / 34169 choose. 7133 slots → 7726 directCharms, 7840 dash, 24394 vsHit. 19676 BKEYS, 31644 mwBlob. Run-local except recipes and blueprints. | duos, charm-balance, rival-sweep, piece-activation |
| Vote | Shared pads → 23742 voteVoters and 23754 voteStep → 23714 DoorVotes.step → 23852 voteRev and 23843 mapEnter. 34892 rsBallotTick for shared changes. Per transition, no personal purchase vote. | door-votes-online |
| Proof | Evidence obligation in BBI-Task-9-Audit.md and BBI-Runtime-50-Results.md rows 09.*. See run ledger below. No standalone menu or save. | map, workshop, duos |
| World | Title 505–22, 20208 GAME_CATALOG, 20239 career and 20244 identity → 25089 pfSections. Victories drive bracket, no full ladder. 21547 rescue. Profile data separate from hero geometry. | personnel, map |
| Fork | Map stop preview 20038, 23854–96 → 20328 generate, 20491 validate, 20822 choices → 20949 toRoute. Seeded run. 20208 empty corporate list, fixtures excluded. | map, world-route.test |
| Rest | Map Break Room → 20104 breakArrive → 34299 openStall → 34300–35 openBreak, breakDo, leaveBreak. Personal visit state and history. 33343 svCapture for guests. | services, coop-services |
| Store | Map Utility Closet → 34299 openStall → 34374 closetStock, 34399 reserveItem, 34410 buyBack, 35037 buyHeal, 35178 buy, 35199 sellSel. 33383 svShop. Wallet and reservation belong to run owner. | services, coop-services-online |
| Respec | 34264 histPick → hidden pass 20104 → 34472 lostFoundOpen → 34529 lfDoReclaim or 34595 lfDoRebuild → 34440 lfCheck. Personal history in BKEYS and solo snapshot. Shared refresh caveat D01. | services, run-resume, coop-services |
| Lab | R&D mat 34299 → 34675 renderRnd → 34710 rndPend, 34718 rndDo. rnd-lounge.js 105–157 computes legal options. Personal run state via 33361 svcCmd. | rnd-lounge, coop-services-online |
| Lounge | Clean room 7402 → 34740 loungeEarn → 34751 openLounge → 34821 loungeDo, 34833 intel, 34850 restructure, 35001 prefDeal. Shared ballot 34892. Run privilege and future edges only. | rnd-lounge, coop-services |
| Mystery | Question mark 20103 mysEnter → 35426 mysCtx, 35474 openMystery → 35503 mysDo → 35546 mysTick, 35572 mysRevalidate. Run ledger and 35392 wkSettleMys personal profile. Shared service bridge. | mystery, coop-services |
| Risk | Gate 22231–79 Overtime, 22344 wgRoomStart → 22431 wgTake / 22442 decline → 22444 wgRoomEnd. Personal stake and shared route, 22228 competitive exclusion. Settlement by activity. | risk, coop-services |
| Review | Opponent offered through 22292 rvAt → 22320 riskBeat, 25954 wkAreaWin. Profile gate, opt-in shared door. optional-risk.js 211–234 three authored variants. No generic stat boost credited. | risk, durable-rewards |
| Secret | Map overlay 23950 secPlan → 24121 secHubTick, 24205 secRoomSetup, 24244 secRoomTick → 24009 secReveal → 24282 secMiles. 23979 wkSettleDisc. Shared host knowledge, personal credits, 31384 PvP exclusion. | secrets, coop-services |
| Hub | Crossroads 24044 secHub → 24095 secCrossBuild, 24125 switch, 24228 rescue and 24266 memo. Profile discoveries. Shared plain dressing, solo evolution. | secrets, persistence |
| NPC | Eligible room 24707 pfRoomSetup → 24773 pfRoomTick, 24877 pfStandIn or 24895 pfExtraGo → 24905 pfMiniQueue and 24941 pfGrant. 24654 shared neutral pool, solo custodian. 25013 wkSettlePf. | personnel, durable-rewards |
| File | Title 519, pause 535 or 24960 Crossroads desk → 25133 pfOpen → 25089 pfSections, 25147 pfRender. Personal profile, overlay 24974 pfNetDesk. 25164 toggles title. | personnel, profile-merge |
| Merit | 24664 pfStats → 23514 award → 24941 pfGrant / 25013 wkSettlePf. Competitive exception 32190 → 25062 pfMatch and 25426 initSaves. Profile counters and unlocks. | personnel, pvp-credit |
| Clue | 24687 pfClue, 24694 pfClueSeen → 25013 wkSettlePf → 25089 File. Missed clues retained, optional profile chain. No ending required. | personnel |
| Service | Shared doors 23754 or 33352 guestSvcTick → 33361 svcCmd, 33374 svStockOk, 33383 svShop → 33462–67 UI adapters. 31394 host gates, 25474 per-seat events. Physical ownership checks pending. | coop-services-online, door-votes-online |
| Resume | 20097 node entry → 35232 runCkptOn, 35240 runSave, 35261 runLoad → 35322 runTitle and 35290 runResume. Solo node checkpoint. 30945 rbCatchUp for co-op guest. A3-06. | run-resume |
| Net | Host 29320, guest 29570 → 33535 room, 33563 token, 30774 rbPut → 31126 rbFrame → 31107 rollback. Replay state per live session. Public link not established. | coop-services-online, reconnect |
| Input | Controls 6992, 8384 readControls, 36180 touch, 33301 pause and 33309 resume. 33462–67 service render. Physical comfort unverified. | coop-services |
| Audit | BBI-Planning-3-Audit.md lines 48–70, tests/rt and run ledger. Evidence obligation. No in-game asset, save or navigation requirement. | map, run-resume, secrets |

## Evidence ledger

C = static inspection. U = independently executed unit or graph check. S+ = simulation, includes scripted inputs, direct state setup or stub rendering. B+ = assisted Chromium. B = unassisted UI actions in automated Chromium, limited to the screens reached. P = actual public retrieval or browser visit. A = author report only for outstanding runtime claim. R = runtime question. No physical-device evidence was collected. The traces identify coverage groups. Suite outcomes below apply only to the named scenarios.

| Scope | Observed evidence | Remaining limit |
|---|---|---|
| U rules | 163/163 root tests, Node 24.24.0. Independent title-clear test failed both merge directions. | Module tests omit UI and delivery. |
| U graph | For wins 0–11, seeds 98001–98020, shared false and true, call CampaignMap.forGame with runId a3. Walk next edges from start, memoize suffix counts per node, reject unequal vectors at merges and non-Chairman terminals, count distinct non-Lounge exits at start and nonfinal fights. 480 graph instances, 22,174,284 ordinary path instances, zero discrepancies. Expected Assignments 3–8, Manager/Director 2/2, 3/2, 3/3, 4/3, 4/4, 5/4 and one Chairman. | Repeated graphs possible. No secret overlay in this independent sweep. Counts do not prove doors can be reached under combat conditions. |
| S+ Map | map passed, map-progression 33 passed, including 18 routes across 12 Duos. Fresh profile median first Duo room 5 over 16 assisted runs. service-counts reports 200 seeds. | tests/map.cjs 16–55 heals, forces victories and directly calls transitions. map-progression also forces outcomes. No natural clear or balance inference. |
| S+ campaign modes | group-modes 108, invasions 64, pvp-settings 28, Possession 28, Arena 47 passed. Campaign allocation, memberships, elimination and rule actions covered. result-sync and reconnect also passed. | Simulated peers and single-page seats vary by suite. No complete public proof, reversed-host clean Duel, NAT variety or player tournament. |
| S+ rivals | rival-sweep enumerated 28 Powers, 12 Duos, 51 Charms, eight Inspirations and 20 Masteries. rival-paths 9/9, piece-activation 53/53, recovery-combat 13/13 and rival-hits passed. | Sweeping 119 pieces does not prove that each changed an outcome. Priming, chance control, attacker swapping and damage checks are separate from every possible interaction. D13 remains open. |
| S+ shared play | coop-services 68/68, coop-services-online 25/25, door-votes-online 19/19. coop-rejoin 28/29 then ONLY=reload 14/14. See A3-09. | Gold and positions injected in the shop test. A closed shop rejects any command. Replay results require a positive open-shop control. |
| S+ storage | profile-merge 13, pvp-credit 6, map-debt 6 and durable-rewards 9 passed. Targeted recovery-sweep C,D,H 7/7 including overlapping writes, hangs and refusals. My four device cases moved the result first, refused the next two calls, moved seat i to (i+1) mod 4 and reloaded twice. Each retained a single win, one history item, the recipe and blueprint. | Seat simulation replaces WKNET accessors. The four cases use the existing award helper. V1–V3 are separate failing sequences on the same code. The account is a stand-in. |
| B+ browser | Chromium 131 software WebGL, workshop 86/86, duos passed, save-guard-browser 4/4 current. Old browser guard failed during navigation. | Synthetic purchases, direct game calls, storage refusal, no physical close or actual account. |
| A prior claims | Planning 3 Audit and Runtime 50 contain pilot routes, reported measurements, browser rematches and mode runs. Earlier grades remain attached to their revisions. | Seeded gold, placed combat effects, forced wins or healing invalidate natural progression conclusions. Archived co-op failure and later green report can coexist. |
| P, B public | Entry and connection findings above. No game-state injection for public checks. | Touch emulation on one machine. A browser navigation aborted a preload in one attempt. The successful host and later guest attempt reached signaling. |

**Duel discrepancy.** The longer simulated Duel rerun finished 37/38. Seat zero returned with the ticket spent, wallet retained and clients in agreement. Departure HP 37 versus later home HP 29 remains unresolved. The sampler waits at least 60 additional frames and records neither the arrival value nor intervening status ticks or healing. See A3-10. The earlier transfer-specific invasion pass does not cancel this result.

### Reproduction

Use a clean checkout of the pin, jsdom 26.1, Three 0.128.0, Playwright, Chromium and a separate temporary directory. Each listed basename denotes node tests/NAME.cjs unless otherwise specified. Use the checkout as working directory, with NODE_PATH pointing to installed dependencies. Point CHROMIUM_PATH to the binary and THREE_PATH at lib/three.min.js. The browser launcher provided by the OS lacked its executable. The successful browser runs used the separate Chromium binary.

```sh
node --test *.test.cjs
git show d6fdd2b:index.html > /tmp/bbi-a3-old.html
OLD_BUILD=/tmp/bbi-a3-old.html node tests/validation-defects.cjs "$PWD/index.html"
BUILD=/tmp/bbi-a3-old.html SECTIONS=Z3 node tests/validation-defects.cjs
SECTIONS=Z3 node tests/validation-defects.cjs /tmp/bbi-a3-old.html
SECTIONS=C,D,H node tests/recovery-sweep.cjs index.html
ONLY=reload node tests/coop-rejoin.cjs
BUILD=/tmp/bbi-a3-old.html node tests/save-guard-browser.cjs
```

The first combined validation run hit 210 seconds. Split sections used an explicit index.html, OLD_BUILD pointing to d6fdd2b and a 4608 MiB heap limit. Z1 passed 6/6 including 72 reorder and refusal cases, Z2 plus Z3 passed 7/7, Z4 passed 3/3 in isolation and Z5 passed 3/3 including old guest migration. Together the split runs cover 15 distinct behavioral checks. At 10,001 completions the synthetic save measured 184,124 characters, 180,018 in endH. This demonstrates linear growth, not current exhaustion. Each process repeats the page-error assertion. Do not sum those as unique behaviors. The broader rival-effects comparison timed out at 210 seconds and again at 550 seconds without a final report. The 119-piece sweep is a different test. Full lifecycle-sweep and recovery-sweep also reached the initial 210-second limit. Lifecycle passed the targeted clean, crash and refusal steps reached, recovery passed the reference and write-point A before cutoff. The recovery script expects an older 75b fixture for section F. No migration credit taken for F. No timeout is classified as a game failure.

Other completed current runs with zero exit were charm-balance, services, rnd-lounge, mystery, risk, secrets, personnel, route-modes, persistence, audit2-cases, coop-charms, coop-duos, coop-workshop and authority. The independently authored probes used the existing isolated page loader and in-memory account adapter. See repair instructions for inputs, expected state and observations. No new test or game code committed.

### Active paths versus fixtures

The online host list at 33650–55 has an empty MW_PREVIEW filter. No preview query is required. URL net=1 or net=2 bypasses the default rollback selection at 30438. The diagnostic globals at 30653, 33803 and 39001 remain shipped. Their presence is an architectural risk for accidental test contamination. No dependency on setting a test override was observed in the public opening or lobby. routeFromUrl at 35865–76 recognizes sample, mini, boss and chair shortcuts. These and the local quick arena cannot close campaign coverage.

A green assertion can cover a narrower condition than its label. The Personnel 16.13–15 test checks pending exclusive content on file. A record is insufficient for an equippable Charm or Power. The 16.46 test grants an accomplishment, without the two-snapshot fold. The 16.34 blank-profile check covers masking on that state, leaving partially discovered profiles to exercise. The Workshop test at 198–201 injects a synchronous failure. It cannot exercise a late rejection after the account adapter returns. In the rejoin test the old item is removed by buy at 35178–98. Sending its old slot and ID again does not guarantee a replacement item with the identical ID exists.

### Mode evidence on this pin

| Mode | Directly exercised | Open proof |
|---|---|---|
| Solo | Public Inspiration opening, simulated Map and Classic preference, assisted route completions | Natural clears, input and pacing |
| Co-op | Shared service and door clients, temporary link cut, mixed shop replay results | A3-04 and A3-09, public guest |
| Duel | Public host menu, simulated results and reconnect, campaign world code | Opposite hosts, unassisted earned invasion and return |
| Three-way and FFA | Separate worlds and multiple visitors in group and invasion simulations | Independent live devices under load |
| Teams | Shared pair and separate worlds in group simulations | Competitive reconnection across shop, invasion and checkpoint |
| PvPvE | Shared Classic fight and survivors in group simulation | Public navigation after original leader dies |
| Possession | Controlled threat and transfer in simulated clients | Physical latency, empty room and simultaneous projectile credit |
| Arena | Sector, rush, boss and pick logic in simulation | Boundary timing, contested kill in real browsers |

### Zone dispatch and boundaries

All eight use stopLoad 20097–20122. For non-Crawl fights index 4 selects a mini using room 3, 3 loads a Director. 19778–19818 sets shape, view, primer and starting state. stopLeave 20123 and enterArea clear the previous zone. 20129 tracks attempted versus defeated Directors. Chairman has its own entry at 26559. The following implementation anchors locate the relevant room and boss paths. Fresh unassisted checks of tells, movement and independent boss transitions remain blue.

| Assignment | Examples in index.html | Check in play |
|---|---|---|
| Crawl | 7343–60, 9120–9163, 19935 | Brawl or hold, mini and Keeper reward exit |
| Barrage Halls | 10141–94, 11111, 11207 | Aiming, dodge, alarm clock and projectile allegiance |
| Crucible | 11426, 12368–12447, 13363–13414 | Fire field, bosses and environmental credit |
| Drum Vaults | 13544, 14847–14928, 15060–68 | Beat timing, camera and post-Drum cleanup |
| Plunge | 16221, 16615, 16862 | Vertical traversal, shots and Wisp |
| Mothlight | 17112, 17487, 17881–96 | Gem quota, pursuit and Mother |
| Trial Halls | 18494–18720, 18902 | Pact cleanup, linked objectives and boss deadline |
| Trap Vault | 19518–19640 | Relic, extraction clock and stray projectiles |

Ordinary deadline losses at 7391 and 19819 remove HP and the reward. A survived failure can advance. This is distinct from a boss defeat. The live perk catalog includes five starting Charm positions, full-row replacement and sale restrictions. The twelve Duo checks cover authored builds, not permutation coverage. The [existing combat catalog](BBI-Audit-2.md#combat-catalog--task-7-detail) supplies names for the earlier inventory. The live registry and the current sweep take precedence for testing.

## Requirement register

Checks labeled S+ include tests whose output names the ID. The specific limitation takes precedence over the test label. The task headings establish the governing source. IDs 01–17 retain the definitions in [the original index](BBI-Audit-2.md#current-row-index) except added rows. Task 18 follows [the evidence contract](BBI-Planning-3-Audit.md#section-18-requirements). Each row joins to the trace above. The final column narrows the trace, identifies a limitation or points to the relevant repair. C is static scope. R means runtime proof remains outstanding. Other tags reference specific runs in the ledger. For the historical subset, compare the same ID in [the 106-row register](BBI-Audit-2-Validation-Review.md#matrix-of-the-original-106-remediation-items).

### 1 · Campaign Duel

MULTIPLAYER.md 5–18 and 69–80

| ID | Verdict | Requirement | Trace | Evidence | Detail |
|---|---|---|---|---|---|
| 01.01 | ✅ | Friends entry and room codes | Duel | C P B | 33497–33519, 33763–33769 |
| 01.02 | ✅ | Default Duel with exactly two seats | Duel | C | 33497–33519, 33763–33769 |
| 01.03 | ✅ | Real campaign opening per side | Duel | C | 31444–31447, 31965–32036 |
| 01.04 | ✅ | Independent room state and routes | Duel | C | 31444–31447, 31965–32036 |
| 01.05 | ✅ | Separate Duel builds and wallets | Duel | C | 31444–31447, 31965–32036 |
| 01.06 | ✅ | Real enemies, objectives and rewards | Duel | C | 31444–31447, 31965–32036 |
| 01.07 | ✅ | Completion wait instead of wave timer | Duel | C | 32366–32370 |
| 01.08 | ✅ | Final confrontation carries builds | Duel | C | 32366–32370 |
| 01.09 | ✅ | Result and draw display | Duel | C | 32366–32370 |
| 01.10 | ✅ | No PvP shards or milestones | Duel | C | 32366–32370 |
| 01.11 | 🟡 | Full build interactions against rival heroes | Duel | C S+ | 119 tested pieces, unresolved knockout semantics and combinatorial coverage • 24394 vsHit, D13 |
| 01.12 | ✅ | Fallback regression source | Duel | C | 38520–38532 |
| 01.13 | ✅ | Host result regression source | Duel | C | 38520–38532 |
| 01.14 | 🔵 | Two independent browsers with roles reversed | Duel | C R | 31526–31539 |
| 01.15 | 🔵 | Non-Crawl control and hazard fidelity | Duel | C R | 31526–31539 |
| 01.16 | 🔵 | Both results and lobby rematch under lag | Duel | C R | 31526–31539 |
| 01.17 | 🟣 | Route-specific invasion purchase instructions | Duel | C | 32287, 33699 vs 20141 A3-08 |

### 2 · Invasions

MULTIPLAYER.md 37–52

| ID | Verdict | Requirement | Trace | Evidence | Detail |
|---|---|---|---|---|---|
| 02.01 | ✅ | Visitor Pass · 20 run gold | Invasion | C | 36842–36846, 31389, 31756–31769, 24380–24389 |
| 02.02 | ✅ | Visitor Pass · rivals | Invasion | C | 36842–36846, 31389, 31756–31769, 24380–24389 |
| 02.03 | ✅ | Visitor Pass · enemy targeting set to ignore | Invasion | C | 36842–36846, 31389, 31756–31769, 24380–24389 |
| 02.04 | ✅ | Visitor Pass · retreat free | Invasion | C | 36842–36846, 31389, 31756–31769, 24380–24389 |
| 02.05 | ✅ | Bounty Notice · 10 run gold | Invasion | C | 36842–36846, 31389, 31756–31769, 24380–24389 |
| 02.06 | ✅ | Bounty Notice · marked resident | Invasion | C | 36842–36846, 31389, 31756–31769, 24380–24389 |
| 02.07 | ✅ | Bounty Notice · enemy targeting set to attack | Invasion | C | 36842–36846, 31389, 31756–31769, 24380–24389 |
| 02.08 | ✅ | Bounty Notice · retreat free | Invasion | C | 36842–36846, 31389, 31756–31769, 24380–24389 |
| 02.09 | ✅ | Overtime Contract · 12 run gold | Invasion | C | 36842–36846, 31389, 31756–31769, 24380–24389 |
| 02.10 | ✅ | Overtime Contract · rivals | Invasion | C | 36842–36846, 31389, 31756–31769, 24380–24389 |
| 02.11 | ✅ | Overtime Contract · enemy targeting set to ignore | Invasion | C | 36842–36846, 31389, 31756–31769, 24380–24389 |
| 02.12 | ✅ | Overtime Contract · retreat locked while defended | Invasion | C | 36842–36846, 31389, 31756–31769, 24380–24389 |
| 02.13 | ✅ | Eviction Order · 8 run gold | Invasion | C | 36842–36846, 31389, 31756–31769, 24380–24389 |
| 02.14 | ✅ | Eviction Order · hostile invaders with three sides | Invasion | C | 36842–36846, 31389, 31756–31769, 24380–24389 |
| 02.15 | ✅ | Eviction Order · enemy targeting set to attack | Invasion | C | 36842–36846, 31389, 31756–31769, 24380–24389 |
| 02.16 | ✅ | Eviction Order · retreat free and automatic on clearance | Invasion | C | 36842–36846, 31389, 31756–31769, 24380–24389 |
| 02.17 | ✅ | No separate Duel allowance | Invasion | C | 31827–31843 |
| 02.18 | ✅ | Shop affordability and enable toggle | Invasion | C | 31827–31843 |
| 02.19 | ✅ | Attacked home departure block | Invasion | C | 31827–31843 |
| 02.20 | ✅ | Defender warning | Invasion | C | 31827–31843 |
| 02.21 | ✅ | Refused solo join keeps ticket | Invasion | C | 31827–31843 |
| 02.22 | ✅ | Consume once on accepted spawn | Invasion | C | 31827–31843 |
| 02.23 | ✅ | Empty home freeze | Invasion | C | 24385–24389, 32423–32427, 3811, 8226 |
| 02.24 | 🔵 | Restore lead position and damage | Invasion | C S+ R | A3-10 • 37 at departure, 29 in later observation. Immediate arrival unmeasured. |
| 02.25 | ✅ | No stale attacks from absent fighters | Invasion | C | 24385–24389, 32423–32427, 3811, 8226 |
| 02.26 | ✅ | Invader death eliminates | Invasion | C | 24385–24389, 32423–32427, 3811, 8226 |
| 02.27 | ✅ | Visitor loot and pick suppression | Invasion | C | 24385–24389, 32423–32427, 3811, 8226 |
| 02.28 | ✅ | Shared-home ticket ownership | Invasion | C S+ | 31745 mwGiveBack, 31756 mwCmd |
| 02.29 | ✅ | Any teammate can buy | Invasion | C | 27434–27441, 31761–31767, 32275–32286 |
| 02.30 | ✅ | Any teammate can depart | Invasion | C S+ | 31756 mwCmd → 31815 mwArrive |
| 02.31 | ✅ | Stale shared visit preserves original ownership | Invasion | C S+ | See trace |
| 02.32 | ✅ | One traveling wallet and combat state | Invasion | C S+ | 31662–31689 mwStOut/In and mwPut, 31721 mwSend, 8099 tickAway |
| 02.33 | ✅ | Multiple simultaneous intruders | Invasion | C | See trace |
| 02.34 | ✅ | Three hostile sides | Invasion | C | See trace |
| 02.35 | ✅ | Occupied home continues under teammate | Invasion | C | See trace |
| 02.36 | 🔵 | Boss death during transfer | Invasion | C R | 31965–32036, 31352–31371 |
| 02.37 | 🔵 | Last defender falls with multiple visitors | Invasion | C R | 31965–32036, 31352–31371 |
| 02.38 | 🔵 | Conflicting same-frame kills and retreat | Invasion | C R | 31965–32036, 31352–31371 |
| 02.39 | 🔵 | Duplicate pickup or payout suppression | Invasion | C R | 31965–32036, 31352–31371 |
| 02.40 | 🔵 | Every zone respects ticket allegiance | Invasion | C R | D09 • targeting and incidental contact need separate oracles |
| 02.41 | 🔵 | Connection loss mid-visit | Invasion | C R | 31965–32036, 31352–31371 |
| 02.42 | ✅ | Stable first-contact ownership across visitor changes | Invasion | C | 7734 seatBit |
| 02.43 | 🔵 | Final and visitor guest shop exclusion | Invasion | C R | 27637–27647, 32168–32178 |
| 02.44 | ✅ | Consistent three-way rule copies | Invasion | C | 36842–36853 |

### 3 · Shared and host rules

MULTIPLAYER.md 19–36 and 69–80

| ID | Verdict | Requirement | Trace | Evidence | Detail |
|---|---|---|---|---|---|
| 03.01 | ✅ | Co-op campaign for two to four | Shared | C | 31449–31459, 27231–27260, 30975–30991 |
| 03.02 | ✅ | Shared rooms, enemies and bosses | Shared | C | 31449–31459, 27231–27260, 30975–30991 |
| 03.03 | ✅ | Separate fighter builds and reward queues | Shared | C | 31449–31459, 27231–27260, 30975–30991 |
| 03.04 | ✅ | Individual shop stock and choices | Shared | C | 31449–31459, 27231–27260, 30975–30991 |
| 03.05 | ✅ | Down and room rescue | Shared | C | 31449–31459, 27231–27260, 30975–30991 |
| 03.06 | ✅ | No ordinary friendly fire or tickets | Shared | C | 31449–31459, 27231–27260, 30975–30991 |
| 03.07 | ✅ | Personal co-op gold | Shared | C | 27434–27441, 31761–31767, 32275–32286 |
| 03.08 | ✅ | Personal shop debits and sale proceeds | Shared | C | 27434–27441, 31761–31767, 32275–32286 |
| 03.09 | ✅ | Personal recovery spending in rival worlds | Shared | C | 35024–35050 healMates, healBook, buyHeal |
| 03.10 | ✅ | Campaign three-way | Shared | C | 24380–24389, 32423–32447 |
| 03.11 | ✅ | Campaign FFA | Shared | C | 24380–24389, 32423–32447 |
| 03.12 | ✅ | Teams paired co-op | Shared | C | 24380–24389, 32423–32447 |
| 03.13 | ✅ | Teams separate worlds | Shared | C | 24380–24389, 32423–32447 |
| 03.14 | ✅ | Alternating P1+P3 allegiance | Shared | C | 24380–24389, 32423–32447 |
| 03.15 | ✅ | Teams friendly-fire filter | Shared | C | 24380–24389, 32423–32447 |
| 03.16 | ✅ | Shared campaign PvPvE | Shared | C | 24380–24389, 32423–32447 |
| 03.17 | ✅ | Permanent shared elimination | Shared | C | 24380–24389, 32423–32447 |
| 03.18 | ✅ | Last surviving team wins | Shared | C | 24380–24389, 32423–32447 |
| 03.19 | ✅ | Accurate campaign description | Shared | C | 843 Friends panel |
| 03.20 | ✅ | Strict two-versus-two roster | Shared | C | 33684 mwNeed |
| 03.21 | 🔵 | Survivor retains navigation after lead dies | Shared | C R | 32432–32447, 31499–31526, 7541–7567, 32412–32419 |
| 03.22 | 🔵 | Eligible co-op profiles credited once | Shared | C R | 32432–32447, 31499–31526, 7541–7567, 32412–32419 |
| 03.23 | 🔵 | Solo save isolation across rejoin | Shared | C R | 32432–32447, 31499–31526, 7541–7567, 32412–32419 |
| 03.24 | ✅ | Normal campaign acquisition default | Host | C | See trace |
| 03.25 | ✅ | Independent mode invasions toggle | Host | C | See trace |
| 03.26 | ✅ | Shared-run setting broadcast | Host | C | See trace |
| 03.27 | ✅ | Campaign balanced preset | Host | C | 33666 mwSetBtns → 31391 packet → 32356–32368 mwBuild, 7614 pwCap |
| 03.28 | ✅ | Campaign unrestricted stacking | Host | C | Ranked and grant caps work as provisional choices. D10–11 reserve balance. |
| 03.29 | ✅ | Campaign base kits | Host | C | 7614–7628 pwCap, 32356–32368 mwBuild |
| 03.30 | ✅ | Campaign Choose option | Host | C | 34088–34091 pickList |
| 03.31 | ✅ | Campaign Random option | Host | C | 33969–33981 openNextPick |
| 03.32 | ✅ | Campaign Earn on Hit option | Host | C | Ranked and grant caps work as provisional choices. D10–11 reserve balance. |
| 03.33 | 🔴 | Campaign PvP bot fill | Host | C | D08 • co-op and quick bots only, 31386 |
| 03.34 | ✅ | Host Workshop opt-out in campaign PvP | Host | C | 31391–31392 start packet |
| 03.35 | 🟡 | Effective rules before play | Host | C | A3-08 • route-specific directions wrong, settings present |
| 03.36 | ✅ | Waiting and forfeit explanation | Host | C | 33690–33710 mwRules |
| 03.37 | ⚪ | Final cadence and checkpoint payouts as permanent design | Host | Scope | See trace |
| 03.38 | ⚪ | Legacy PvP scoring, sabotage, death options, timer and seed policies pending reconciliation | Host | Scope | See trace |
| 03.39 | ✅ | Intermittent host trial setting | Host | C | 32062 mwZone → 32080 mwCheckpoint |
| 03.40 | ✅ | Nonlethal checkpoint return and normal winner pick | Host | C | 24425 mwCpKo → 32114 mwCpPost → 32143 mwCpHome |
| 03.41 | ✅ | Approximate rival progress | Host | C | 32235 mwHud |
| 03.42 | ✅ | Equal application of host Workshop bonuses | Host | C | 31392 packet, 32356–32368 mwBuild |
| 03.43 | ✅ | Legacy quick entry explicitly distinguished from campaign | Shared | C P B | 843–849, 33762–70 |

### 4 · Possession and Arena

MULTIPLAYER.md 19–36

| ID | Verdict | Requirement | Trace | Evidence | Detail |
|---|---|---|---|---|---|
| 04.01 | ✅ | Online selection | Spirit | C | 31086–31100, 32463–32576 |
| 04.02 | ✅ | One hero plus up to three spirits | Spirit | C | 31086–31100, 32463–32576 |
| 04.03 | ✅ | Live threat control | Spirit | C | 31086–31100, 32463–32576 |
| 04.04 | ✅ | Credited lethal role transfer | Spirit | C | 26578–26587, 32424, 32578–32606, 32633–32646 |
| 04.05 | ✅ | Former hero returns to pool | Spirit | C | 26578–26587, 32424, 32578–32606, 32633–32646 |
| 04.06 | ✅ | Continuing dungeon and role state | Spirit | C | 26578–26587, 32424, 32578–32606, 32633–32646 |
| 04.07 | ✅ | Visible objective | Spirit | C | 32252, 32569–32576 |
| 04.08 | ✅ | Empty room and disconnect fallback | Spirit | C | 32252, 32569–32576 |
| 04.09 | ⚪ | Exact victory rule and advanced antagonist controls | Spirit | Scope | See trace |
| 04.10 | ✅ | Continuous circular world | Arena | C | 32376, 32717–32744, 32850–32898, 33015–33024 |
| 04.11 | ✅ | Four random distinct sectors | Arena | C | 32376, 32717–32744, 32850–32898, 33015–33024 |
| 04.12 | ✅ | Optional immediate rush | Arena | C | 32376, 32717–32744, 32850–32898, 33015–33024 |
| 04.13 | ✅ | Immediate center combat | Arena | C | 32376, 32717–32744, 32850–32898, 33015–33024 |
| 04.14 | ✅ | Rival locks until all bosses die | Arena | C | 32376, 32717–32744, 32850–32898, 33015–33024 |
| 04.15 | ✅ | One or two boss draw | Arena | C | 32376, 32717–32744, 32850–32898, 33015–33024 |
| 04.16 | ✅ | Three random options per milestone | Arena | C | 32981–32990 |
| 04.17 | ✅ | Single last-killer award | Arena | C | 32948 arBossDown |
| 04.18 | ✅ | Elimination and last survivor | Arena | C | 32970 arUpdate |
| 04.19 | ✅ | Outer zone objective | Arena | C | 32722–32732, 32779–32845, 32970–33004 |
| 04.20 | ✅ | Inner zone objective | Arena | C | 32722–32732, 32779–32845, 32970–33004 |
| 04.21 | ✅ | Recognizable second-room mini | Arena | C | 32722–32732, 32779–32845, 32970–33004 |
| 04.22 | ✅ | Hybrid mechanical identity | Arena | C | 32850–32878, 33005–33012 |
| 04.23 | ✅ | Combined center hazards | Arena | C | 32850–32878, 33005–33012 |
| 04.24 | 🔵 | Boundary hit timing and simultaneous contested award | Arena | C R | 32948–32968 |
| 04.25 | 🔵 | Host and guest results between frames | Arena | C R | 32948–32968 |
| 04.26 | ✅ | Boss objective uses confirmed defeats | Spirit | C S+ | See trace |
| 04.27 | ✅ | Time-goal end when campaign finishes early | Spirit | C S+ | 31080, 31922–31925 |
| 04.28 | 🔵 | Simultaneous projectile credit and role continuity | Spirit | C R | 32633–32646, 32583–32605 |
| 04.29 | ✅ | Short hands and rejected milestone claims | Arena | C | 32905–32947 arTryClaims → arPicks |

### 5 · Encounters and visuals

BBI-Campaign-Handoff.md §2, DESIGN.md and Look boundary

| ID | Verdict | Requirement | Trace | Evidence | Detail |
|---|---|---|---|---|---|
| 05.01 | ✅ | Separate 3–5 room stretches | Zone | C | 20328 generate → 20949 toRoute → 20097 stopLoad |
| 05.02 | ✅ | Standalone merchant stops | Zone | C | 20328 generate → 20949 toRoute → 20097 stopLoad |
| 05.03 | ✅ | Standalone minis | Zone | C | 20328 generate → 20949 toRoute → 20097 stopLoad |
| 05.04 | ✅ | Standalone main bosses | Zone | C | 20328 generate → 20949 toRoute → 20097 stopLoad |
| 05.05 | ✅ | Independent opponent draw | Zone | C | 20328 generate → 20949 toRoute → 20097 stopLoad |
| 05.06 | ✅ | Separate Chairman | Zone | C | 4022–4035, 19778–19813, 19901–19905, 26531–26557 |
| 05.07 | ✅ | Existing room variants and modifiers | Zone | C | 4022–4035, 19778–19813, 19901–19905, 26531–26557 |
| 05.08 | ✅ | Build retention at zone change | Zone | C | 4022–4035, 19778–19813, 19901–19905, 26531–26557 |
| 05.09 | ✅ | Crawl mechanics | Zone | C |  • 9120/9711 |
| 05.10 | 🔵 | Crawl standalone mini and main continuity | Zone | C R | Testing 1 • 05.10 • 9120/9711 |
| 05.11 | ✅ | Barrage Hall mechanics | Zone | C | 10101, 10844–10874, 11029–11070 • 10141/11111 |
| 05.12 | 🔵 | Barrage Hall standalone mini and main continuity | Zone | C R | 10101, 10844–10874, 11029–11070 • 10141/11111 |
| 05.13 | ✅ | Crucible mechanics | Zone | C | 11707–11742, 12184–12212, 13161–13189, 13433–13464 • 13363–13414 |
| 05.14 | 🔵 | Crucible standalone mini and main continuity | Zone | C R | 11707–11742, 12184–12212, 13161–13189, 13433–13464 • 13363–13414 |
| 05.15 | ✅ | Drum Vaults mechanics | Zone | C | 13920–13931, 14618–14649, 15024–15060 • 14847–15068 |
| 05.16 | 🔵 | Drum Vaults standalone mini and main continuity | Zone | C R | 13920–13931, 14618–14649, 15024–15060 • 14847–15068 |
| 05.17 | ✅ | Plunge mechanics | Zone | C | 16653–16683, 16861–16895 • 16615/16862 |
| 05.18 | 🔵 | Plunge standalone mini and main continuity | Zone | C R | 16653–16683, 16861–16895 • 16615/16862 |
| 05.19 | ✅ | Mothlight Hollow mechanics | Zone | C | 17074–17084, 17332–17351, 17814–17845 • 17487/17881 |
| 05.20 | 🔵 | Mothlight Hollow standalone mini and main continuity | Zone | C R | 17074–17084, 17332–17351, 17814–17845 • 17487/17881 |
| 05.21 | ✅ | Trial Halls mechanics | Zone | C | 18521–18588, 18646–18703, 18785–18812 • 18494–18720 |
| 05.22 | 🔵 | Trial Halls standalone mini and main continuity | Zone | C R | 18521–18588, 18646–18703, 18785–18812 • 18494–18720 |
| 05.23 | ✅ | Trap Vault mechanics | Zone | C | 19278–19378, 19575–19650 • 19562–19640 |
| 05.24 | 🔵 | Trap Vault standalone mini and main continuity | Zone | C R | 19278–19378, 19575–19650 • 19562–19640 |
| 05.25 | ✅ | Procedural enemy rig animation | Visual | C | 4549–4598, 6393–6441, 26042–26044, 36658 |
| 05.26 | ✅ | Custom hero animation states | Visual | C | 4549–4598, 6393–6441, 26042–26044, 36658 |
| 05.27 | 🔵 | Camera and touch transitions | Visual | C R | 36658–36770 |
| 05.28 | 🔵 | Attack telegraph readability and silhouette quality | Visual | C R | 36658–36770 |
| 05.29 | ✅ | Melee and ranged input coexist with dash | Visual | C | 6992, 8384, 7840–68, 3834 |
| 05.30 | ✅ | Prop collision and break interaction | Visual | C | 3130–61 propAt, hitProp, breakProp |
| 05.31 | ✅ | Live procedural floor shape and connectivity checks | Visual | C | 3333 roomShape, 3460 shapeOk |
| 05.32 | ✅ | Orthographic angled gameplay view with zone camera support | Visual | C | 1745–77 camTop / camSide, 16221 platCam |
| 05.33 | 🔵 | Traversal diversity and exit accessibility across seeds | Visual | C R | 3333, 7527 openRoomDoors, 23790 hubGateAt |
| 05.34 | ⚪ | L6 approved replacement assets and exit redesign | Visual | Scope | D20, no integration approval |

### 6 · Campaign routing

BBI-World-Map-Plan.md and Planning 3 §10

| ID | Verdict | Requirement | Trace | Evidence | Detail |
|---|---|---|---|---|---|
| 06.01 | ✅ | Default seeded routing | Map | C | 23816 mapWanted, 23828 mapPref, 31377 rbRouteMap |
| 06.02 | ✅ | Frozen starting bracket | Map | C U | 20265 bracketFor → 20328 generate |
| 06.03 | ✅ | Two to five ordinary lanes | Map | C U | 20328 generate → 20491 validate → 20822 choices → 20949 toRoute |
| 06.04 | ✅ | Three start exits | Map | C U | 20328 generate → 20491 validate → 20822 choices → 20949 toRoute |
| 06.05 | ✅ | Three exits per mini | Map | C U | 20328 generate → 20491 validate → 20822 choices → 20949 toRoute |
| 06.06 | ✅ | Three exits per main | Map | C U | 20328 generate → 20491 validate → 20822 choices → 20949 toRoute |
| 06.07 | ✅ | Chairman convergence | Map | C U | 20328 generate → 20491 validate → 20822 choices → 20949 toRoute |
| 06.08 | ✅ | Pause map and M shortcut | Map | C U | 36042 KeyM, 23909 mapDraw |
| 06.09 | ✅ | 0–1 wins · 3 Assignments, 2 Managers, 2 Directors, 1 Chief | Map | C U | 20328 generate → 20491 validate → 20822 choices → 20949 toRoute |
| 06.10 | ✅ | 2–3 wins · 4 Assignments, 3 Managers, 2 Directors, 1 Chief | Map | C U | 20328 generate → 20491 validate → 20822 choices → 20949 toRoute |
| 06.11 | ✅ | 4–5 wins · 5 Assignments, 3 Managers, 3 Directors, 1 Chief | Map | C U | 20328 generate → 20491 validate → 20822 choices → 20949 toRoute |
| 06.12 | ✅ | 6–7 wins · 6 Assignments, 4 Managers, 3 Directors, 1 Chief | Map | C U | 20328 generate → 20491 validate → 20822 choices → 20949 toRoute |
| 06.13 | ✅ | 8–9 wins · 7 Assignments, 4 Managers, 4 Directors, 1 Chief | Map | C U | 20328 generate → 20491 validate → 20822 choices → 20949 toRoute |
| 06.14 | ✅ | 10+ wins · 8 Assignments, 5 Managers, 4 Directors, 1 Chief | Map | C U | 20328 generate → 20491 validate → 20822 choices → 20949 toRoute |
| 06.15 | ✅ | Reproducible node content | Map | C | 23873 mapStockSeed, 25472 seedRoll, 35051 rollStock |
| 06.16 | ✅ | Distinct usable preparation alternatives | Map | C | 20328 generate, 20491 validate |
| 06.17 | ✅ | Campaign win recorded only at result | Map | C | See trace |
| 06.18 | ✅ | Practice and fixture victory exclusion | Map | C | See trace |
| 06.19 | ✅ | Recent duplicate result protection | Map | C | See trace |
| 06.20 | ✅ | Map save and resume | Map | C | 35232–35290 runCkptOn, runSave, runLoad, runResume |
| 06.21 | ✅ | Map reward debt and claim API | Map | C | 25522–25528 mapOwe, mapPay |
| 06.22 | ✅ | Stale choice rejection | Map | C | 21011 offer → 23843 mapEnter |
| 06.23 | ✅ | Distinct usable paths across seeds and confirmed victory boundaries | Map | C U | 480 live-generator graphs plus map threshold runs, sampled seeds |
| 06.24 | 🟣 | Title describes default Assignment and boss structure | Map | C P B | 511 vs 20097–122 A3-08 |

### 7 · Workshop and builds

WORKSHOP.md §§1–6, BBI-Charm-Progression.md, BBI-Duo-Design.md and BBI-Duo-Routes.json

| ID | Verdict | Requirement | Trace | Evidence | Detail |
|---|---|---|---|---|---|
| 07.01 | ✅ | Character Workshop access | Shop | C | 25176–25198, 26160–26221, 25816–25817 |
| 07.02 | ✅ | Three category headings | Shop | C | 25176–25198, 26160–26221, 25816–25817 |
| 07.03 | ✅ | Single shard balance | Shop | C | 25176–25198, 26160–26221, 25816–25817 |
| 07.04 | ✅ | Next effect and affordability | Shop | C | 25176–25198, 26160–26221, 25816–25817 |
| 07.05 | ✅ | Results breakdown and discovery notices | Shop | C | 25176–25198, 26160–26221, 25816–25817 |
| 07.06 | 🟣 | Permanent cumulative purchases | Shop | C S+ | A3-02 • local success, account-only loss |
| 07.07 | ✅ | Automatic start and retry | Shop | C | 7226 |
| 07.08 | ✅ | Legacy receipts and cheaper buyback | Shop | C | 7226 |
| 07.09 | ✅ | Equal-total revision protection | Shop | C | 7226 |
| 07.10 | ✅ | Failed synchronous save rollback | Shop | C | 7226 |
| 07.11 | ✅ | Three distinct main boss refund gate | Shop | C | 26237–26307 |
| 07.12 | ✅ | Exclude repeat, mini, Practice and Chairman marks | Shop | C | 26237–26307 |
| 07.13 | ✅ | Refund preview and cancellation | Shop | C | 26237–26307 |
| 07.14 | ✅ | Exact purchase-price refund | Shop | C | 26237–26307 |
| 07.15 | ✅ | Keep blueprints and marks | Shop | C | 26237–26307 |
| 07.16 | ✅ | Clear refunded Lucky Start preference | Shop | C | 26237–26307 |
| 07.17 | ✅ | Tough Hide · 40, 180, 600, 1320, 2040 shards | Shop | C | 25181, 25744 |
| 07.18 | ✅ | Field Kit · 60, 480, 1440 shards | Shop | C | 25182, 8312–8320 |
| 07.19 | ✅ | Second Wind · 1080 shards | Shop | C | 25183 |
| 07.20 | ✅ | Whetstone · 80, 300, 840, 1560, 2160 shards | Shop | C | 25184 |
| 07.21 | ✅ | Boss Bane · 160, 840, 1800 shards | Shop | C | 25185, 7190, 7685 |
| 07.22 | ✅ | Old Purse · 20, 360, 1080 shards | Shop | C | 25186, 25745 |
| 07.23 | ✅ | Lucky Start · 120 shards | Shop | C | 25187, 25751–25752, 26150–26158 |
| 07.24 | ✅ | Haggler · 240, 1200 shards | Shop | C | 25188, 35020 |
| 07.25 | ✅ | Spare Die · 60 shards | Shop | C | 25189, 25755 |
| 07.26 | ✅ | Wider Choice · 120 shards | Shop | C | 25190, 25876–25891, 34095 |
| 07.27 | ✅ | Deep Shelves · 180 shards | Shop | C | 25191 |
| 07.28 | ✅ | Better Finds · 240 shards | Shop | C | 25192, 33959–33964 |
| 07.29 | ✅ | Lost and Found · 40 shards | Shop | C | 25193, 25892–25911, 35062 |
| 07.30 | ✅ | Bounty Doors · 80 shards | Shop | C | 25194, 25913–25922, 25960–25964 |
| 07.31 | ✅ | Backbeat · 120 shards | Shop | C | 25195, 25840–25863, 25909–25910, 7952 |
| 07.32 | ✅ | Twin Lessons · 160 shards | Shop | C | 25196, 25924–25951, 34188 |
| 07.33 | ✅ | Room 4 plus clean 1 | Pay | C | See trace |
| 07.34 | ✅ | First room bonus 16 | Pay | C | See trace |
| 07.35 | ✅ | Mini 12 | Pay | C | See trace |
| 07.36 | ✅ | Main 20 plus 5 per prior main | Pay | C | See trace |
| 07.37 | ✅ | Distinct main bonus 10 | Pay | C | See trace |
| 07.38 | ✅ | Chairman 100 | Pay | C | See trace |
| 07.39 | ✅ | Practice 2, 4, Keeper 5, other boss 6 | Pay | C | See trace |
| 07.40 | ✅ | Confirmed profile credit and settlement keys | Pay | C | See trace |
| 07.41 | ✅ | Atomic encounter settlement | Pay | C | 25530–79 wkFlush, 25599–25614 wkMarkWait and list, 25679–25726 wkGroups/wkSettleAll |
| 07.42 | 🟡 | Write failure retry through suspension | Pay | C S+ | 25275–98 acctWrite/volRetry, 25426–54 initSaves, 25582–88 wkRunOpen, 25607–36 wkPendList and guard • A3-03 |
| 07.43 | ✅ | Run end idempotence beyond retained history | Pay | C | 21046–61 endSeal/recordEnd, 25656 wkHas, 25718 wkSettleAll, 25766–25812 wkRunEnd/wkSettleRun/wkCloseRun |
| 07.44 | 🔵 | Remote merge conflicts | Pay | C R | Real account conflicts untested, simulated defects A3-01/02 |
| 07.45 | 🔵 | Unconfirmed rollback and interruption | Pay | C R | 30725–30744, 31499–31525 |
| 07.46 | 🔵 | Guest lifetime isolation | Pay | C R | 30725–30744, 31499–31525 |
| 07.47 | ✅ | Personal table flip reveal | Benefit | C | 10101, 13924, 19649, 26221–26236 |
| 07.48 | ✅ | Relic extraction reveal | Benefit | C | 10101, 13924, 19649, 26221–26236 |
| 07.49 | ✅ | Third-hit Drum reveal | Benefit | C | 10101, 13924, 19649, 26221–26236 |
| 07.50 | ✅ | Acquired Duo reveal | Benefit | C | 10101, 13924, 19649, 26221–26236 |
| 07.51 | ✅ | Recipe Book for actual acquisitions | Benefit | C | 10101, 13924, 19649, 26221–26236 |
| 07.52 | ✅ | Passed Charm fallback and fixed bonus listing | Benefit | C | 7455, 7465, 7952 |
| 07.53 | ✅ | Only opened shop consumes benefit | Benefit | C | 7455, 7465, 7952 |
| 07.54 | ✅ | Backbeat charge and nearest secondary hit | Benefit | C | 7455, 7465, 7952 |
| 07.55 | ✅ | Bounty clean-room die | Benefit | C | 7455, 7465, 7952 |
| 07.56 | ✅ | Twin Lessons pair selection and gold | Benefit | C | 7455, 7465, 7952 |
| 07.57 | ✅ | First eligible wider offer per stretch | Benefit | C | 7455, 7465, 7952 |
| 07.58 | 🔵 | Bounty opportunity on shortest runs | Benefit | C R | 25876–25945, 33999–34004 |
| 07.59 | 🔵 | All merchant skips and post-Drum standalone bosses | Benefit | C R | 25876–25945, 33999–34004 |
| 07.60 | 🔵 | Twin Lessons after prior picks | Benefit | C R | 25876–25945, 33999–34004 |
| 07.61 | ✅ | Five starting slots | Build | C | 7212, 7156–7187, 7676–7700, 1334–1407 |
| 07.62 | ✅ | Full reward row sells chosen Charm or declines | Build | C | 7212, 7156–7187, 7676–7700, 1334–1407 |
| 07.63 | ✅ | Shop requires sell first | Build | C | 7212, 7156–7187, 7676–7700, 1334–1407 |
| 07.64 | ✅ | Slot order affects hit | Build | C | 7212, 7156–7187, 7676–7700, 1334–1407 |
| 07.65 | ✅ | Stable original indices | Build | C | 7212, 7156–7187, 7676–7700, 1334–1407 |
| 07.66 | ✅ | Chosen or three-card opening Inspiration | Build | C | 7243–7244, 33880–33891 |
| 07.67 | ✅ | First family influence | Build | C | 7243–7244, 33880–33891 |
| 07.68 | ✅ | Additional Inspirations | Build | C | 7243–7244, 33880–33891 |
| 07.69 | ✅ | Masteries | Build | C | 7243–7244, 33880–33891 |
| 07.70 | ✅ | Power and level offers | Build | C | 7243–7244, 33880–33891 |
| 07.71 | ✅ | Capped grants | Build | C | 7243–7244, 33880–33891 |
| 07.72 | ✅ | Eligible evolution after rank three | Build | C | 7243–7244, 33880–33891 |
| 07.73 | ✅ | 8 gold per unusable Trial level | Build | C | 7243–7244, 33880–33891 |
| 07.74 | ✅ | Exhausted offer compensation | Build | C | 7243–7244, 33880–33891 |
| 07.75 | ✅ | Rule changers | Build | C | 33950–56 priority and threshold, Duo Design 427 |
| 07.76 | ✅ | Pair-first Duo eligibility | Build | C | 1253–1258, 17074–17083, 17332–17350, 33960–33967 |
| 07.77 | ✅ | One rank each | Build | C | 1253–1258, 17074–17083, 17332–17350, 33960–33967 |
| 07.78 | ✅ | Both Duos possible per pair | Build | C | 1253–1258, 17074–17083, 17332–17350, 33960–33967 |
| 07.79 | ✅ | Compatible synergy Charms | Build | C | 1253–1258, 17074–17083, 17332–17350, 33960–33967 |
| 07.80 | ✅ | Mothlight fusion | Build | C | 1253–1258, 17074–17083, 17332–17350, 33960–33967 |
| 07.81 | ✅ | Sale warning and retained unlock | Build | C | 1253–1258, 17074–17083, 17332–17350, 33960–33967 |
| 07.82 | ✅ | Evolution hints | Build | C | 1253–1258, 17074–17083, 17332–17350, 33960–33967 |
| 07.83 | ✅ | Room picks | Build | C | 33999–34013 |
| 07.84 | ✅ | Mini gifts | Build | C | 33999–34013 |
| 07.85 | ✅ | Main spoils | Build | C | 33999–34013 |
| 07.86 | ✅ | Activity rewards instead of upgrade nodes | Build | C | 33999–34013 |
| 07.87 | ✅ | Stretch completion log | Build | C | 33999–34013 |
| 07.88 | ✅ | Final payout | Build | C | 33999–34013 |
| 07.89 | ✅ | Personal combat counters | Build | C | 19676 BKEYS, 31644 mwBlob |
| 07.90 | ✅ | Acquisition history reflects presented offers | Build | C | 32933 arPicks, 17112 swPickStep, 33917 duoSeenMark, 34264 histPick |
| 07.91 | ✅ | First usable Duo on shortest route | Build | S+ | map-progression • fresh median first Duo room 5, 16 forced-win runs |
| 07.92 | 🔵 | Simultaneous statuses under rollback | Build | C R | 31076–31125 |
| 07.93 | 🔵 | Real offer exhaustion and duplicate rewards | Build | C R | 31076–31125 |
| 07.94 | ⚪ | Sixth slot and midpoint experiments | Build | Scope | 7212, 33999–34004 |
| 07.95 | ⚪ | Phase 4.5 payout redesign | Build | Scope | 7212, 33999–34004 |
| 07.96 | ⚪ | Phase 5 balance changes | Build | Scope | 7212, 33999–34004 |
| 07.97 | ✅ | Distinguish attempted and defeated bosses for subsequent payout depth | Pay | C S+ | 13411–13415, 15066–15068, 19856–19878, 24616 |
| 07.98 | ✅ | Local room deadlines and failure penalty | Pay | C | 9128, 9161, 11111, 13366–13401 |
| 07.99 | 🔵 | Last frame and objective-specific deadline visibility | Pay | C R | 9128–9161, 15060–15068, 35737–35750 |
| 07.100 | ✅ | 60 percent normal multi cap and 85 with Deep Water | Build | C | 7643–7650, 7721–7732, 7889–7951 |
| 07.101 | ✅ | Direct hit versus echo separation | Build | C | 7643–7650, 7721–7732, 7889–7951 |
| 07.102 | ✅ | Growth counters and explicit trigger paths | Build | C | 7643–7650, 7721–7732, 7889–7951 |
| 07.103 | ✅ | Three base cards and dedicated 50 percent Duo roll | Build | C | 7643–7650, 7721–7732, 7889–7951 |
| 07.104 | ✅ | Current rarity and duplicate filters | Build | C | 7643–7650, 7721–7732, 7889–7951 |
| 07.105 | ✅ | Second Draw before dice | Build | C | 7643–7650, 7721–7732, 7889–7951 |
| 07.106 | ✅ | Duo seen state only for real offers | Build | C | 33917 duoSeenMark, 33981 openNextPick, 34116 rerollPick |
| 07.107 | ✅ | Blueprint ownership after refund | Benefit | C | 26249–26270, 26222–26236, 25836–25839, 25881–25891 |
| 07.108 | ✅ | Unknown recipe masking | Benefit | C | 26249–26270, 26222–26236, 25836–25839, 25881–25891 |
| 07.109 | ✅ | First power hand width retained on reroll | Benefit | C | 26249–26270, 26222–26236, 25836–25839, 25881–25891 |
| 07.110 | ✅ | Skip already-wide and nonordinary hands | Benefit | C | 26249–26270, 26222–26236, 25836–25839, 25881–25891 |
| 07.111 | ✅ | Better Finds 67-25-8 excludes starters | Benefit | C | 26249–26270, 26222–26236, 25836–25839, 25881–25891 |
| 07.112 | ✅ | Backbeat separate from starter pool | Benefit | C | 26249–26270, 26222–26236, 25836–25839, 25881–25891 |
| 07.113 | 🔵 | Same-ID stale shop command after refresh | Benefit | C S+ R | A3-09 • intermittent null stock |
| 07.114 | 🔵 | Guest Lucky Start and Second Draw | Benefit | C R | 30975–30991, 27502–27515 |
| 07.115 | 🟣 | Purchase durability with account-only storage | Shop | C S+ | 25819, 25405–24 A3-02 |
| 07.116 | 🟣 | Refund durability with account-only storage | Shop | C S+ | 26249, 25405–24 A3-02 |

### 8 · Shared navigation

BBI-World-Map-Plan.md 39 and Planning 3 §17

| ID | Verdict | Requirement | Trace | Evidence | Detail |
|---|---|---|---|---|---|
| 08.01 | ✅ | Shared base map | Vote | C | 31454, 32367 |
| 08.02 | ✅ | Shared ordinary door selection | Vote | C | 7550–7564, 23675–23729, 23742–23760, 35795 |
| 08.03 | ✅ | Two-seat guest tie | Vote | C | 7550–7564, 23675–23729, 23742–23760, 35795 |
| 08.04 | ✅ | Three-seat majority | Vote | C | 7550–7564, 23675–23729, 23742–23760, 35795 |
| 08.05 | ✅ | Four-seat guest-backed tie | Vote | C | 7550–7564, 23675–23729, 23742–23760, 35795 |
| 08.06 | ✅ | Revision-bound vote and one transition | Vote | C | 23852 voteRev, 23754 voteStep, 34940 routeReoffer |
| 08.07 | 🔵 | Rejoin during pending vote | Vote | C R | 23752–23760, 30488–30530 |
| 08.08 | ⚪ | Equally supported guest ties and no-majority policy | Vote | Scope | 23675–23729 |

### 9 · Integrated proof

BBI-Claude-Tasks.md Task 9 and MULTIPLAYER.md acceptance

| ID | Verdict | Requirement | Trace | Evidence | Detail |
|---|---|---|---|---|---|
| 09.01 | ✅ | Public HTML identity check | Proof | P | 820 |
| 09.02 | 🟡 | Solo regressions | Proof | C | Selected suites and reports, incomplete integrated rerun |
| 09.03 | ✅ | Workshop regressions | Proof | B+ | Workshop 86/86 and Duo browser fixtures, charm-balance. Scope is existing suite execution. |
| 09.04 | ✅ | Charm and Duo regressions | Proof | B+ | Workshop 86/86 and Duo browser fixtures, charm-balance. Scope is existing suite execution. |
| 09.05 | ✅ | Graph invariants and complete short run | Proof | S+ | map and map-progression forced outcomes. Harness completion only. |
| 09.06 | ✅ | Maximum run | Proof | S+ | map and map-progression forced outcomes. Harness completion only. |
| 09.07 | 🟡 | Co-op and multiplayer regression matrix | Proof | C | Selected suites and reports, incomplete integrated rerun |
| 09.08 | 🔵 | Public guest joins and plays | Proof | C P B | Public signaling succeeded, guest link timed out |
| 09.09 | 🔵 | Time to synergy and first Duo | Proof | A R | Testing 1 • 09.09 |
| 09.10 | 🔵 | Healing and damage | Proof | A R | Testing 1 • 09.10 |
| 09.11 | 🔵 | Fight duration | Proof | A R | Testing 1 • 09.11 |
| 09.12 | 🔵 | Shards per minute | Proof | A R | Testing 1 • 09.12 |
| 09.13 | 🟡 | Independent per-mode pass and failure report | Proof | C | Selected suites and reports, incomplete integrated rerun |

### 10 · World and hybrid routes

BBI-Planning-3-Handoff.md §10

| ID | Verdict | Requirement | Trace | Evidence | Detail |
|---|---|---|---|---|---|
| 10.01 | ✅ | Baird Brawl Inc. identity | World | C | See trace |
| 10.02 | ✅ | Win and defeat outcomes | World | C | See trace |
| 10.03 | ✅ | Preserve profile keys | World | C | See trace |
| 10.04 | ✅ | Retain Trial Halls and Trap Vault as zones | World | C | See trace |
| 10.05 | ✅ | No forbidden standalone reward or obsolete nodes | World | C | See trace |
| 10.06 | ✅ | Fortune 500 skyscraper framing | World | C | See trace |
| 10.07 | 🟡 | Ordinary and yōkai employee identities | World | C | 20244 identity, 21547 rescue, 25106 pfSections |
| 10.08 | 🟡 | Independent species, job and seniority | World | C | 20244 identity → 21547 rescue |
| 10.09 | 🟡 | Promotion progression toward CEO | World | C | 20239 career → 25090 pfSections |
| 10.10 | ✅ | Node and Assignment vocabulary | World | C | See trace |
| 10.11 | ✅ | Policework mapping | World | C | See trace |
| 10.12 | ✅ | Firefighting mapping | World | C | See trace |
| 10.13 | ✅ | Extermination mapping | World | C | See trace |
| 10.14 | ✅ | Manager tier presentation | World | C | See trace |
| 10.15 | ✅ | Director tier presentation | World | C | See trace |
| 10.16 | ✅ | Chief Executive designation for Chairman | World | C | See trace |
| 10.17 | ✅ | Distinct reserved Founder tier | World | C | See trace |
| 10.18 | ⚪ | Employee of the Month | World | Scope | See trace |
| 10.19 | ⚪ | Drum profession choice | World | Scope | See trace |
| 10.20 | ⚪ | Exact career gates | World | Scope | See trace |
| 10.21 | ⚪ | Founder fight and ending | World | Scope | See trace |
| 10.22 | ✅ | Branch between Managers | Fork | C | See trace |
| 10.23 | ✅ | Branch or converge Directors | Fork | C | See trace |
| 10.24 | ✅ | Choices matter beyond next fight | Fork | C | See trace |
| 10.25 | ✅ | Meaningful preparation before first Director | Fork | C | See trace |
| 10.26 | ✅ | Meaningful preparation before final | Fork | C | See trace |
| 10.27 | ✅ | Profession-linked opponents | Fork | C | See trace |
| 10.28 | ✅ | No repeated same-tier opponent | Fork | C | 20328 generate → 20491 validate |
| 10.29 | ✅ | Opening merchant access | Fork | C | See trace |
| 10.30 | ✅ | Connected path and opponent preview | Fork | C | See trace |
| 10.31 | ✅ | Danger preview | Fork | C | See trace |
| 10.32 | 🔴 | Alternative corporate Directors | Fork | C | D03 • corporate catalog empty at 20208 |
| 10.33 | ✅ | Separate generated, reachable and visited service accounting | Fork | C | See trace |
| 10.34 | ⚪ | Exact opening service frequencies | Fork | Scope | See trace |

### 11 · Services and respec

BBI-Planning-3-Handoff.md §11

| ID | Verdict | Requirement | Trace | Evidence | Detail |
|---|---|---|---|---|---|
| 11.01 | ✅ | Break Room Node | Rest | C | See trace |
| 11.02 | ✅ | Unconditional safety | Rest | C | See trace |
| 11.03 | ✅ | One partial heal | Rest | C | See trace |
| 11.04 | ✅ | Exactly three activities | Rest | C | See trace |
| 11.05 | ✅ | Always Take a Nap | Rest | C | See trace |
| 11.06 | ✅ | Two rotating extras | Rest | C | See trace |
| 11.07 | ✅ | Coffee temporary speed | Rest | C | See trace |
| 11.08 | ✅ | Lunch run max HP | Rest | C | See trace |
| 11.09 | ✅ | Bulletin Board intel | Rest | C | See trace |
| 11.10 | ✅ | One choice or leave | Rest | C | See trace |
| 11.11 | ✅ | Permanent amenity hooks | Rest | C | See trace |
| 11.12 | ✅ | Merchant Powers | Store | C | See trace |
| 11.13 | ✅ | Merchant Charms | Store | C | See trace |
| 11.14 | ✅ | Consumables and recovery | Store | C | See trace |
| 11.15 | ✅ | Escalating reroll price | Store | C | See trace |
| 11.16 | ✅ | Charm sales | Store | C | See trace |
| 11.17 | ✅ | Inventory and affordability checks | Store | C | See trace |
| 11.18 | ✅ | Utility Closet identity | Store | C | See trace |
| 11.19 | ✅ | Eligible Inspiration stock | Store | C | See trace |
| 11.20 | ✅ | Eligible Mastery stock | Store | C | See trace |
| 11.21 | ✅ | One special under-counter deal | Store | C | See trace |
| 11.22 | ✅ | Later reservation | Store | C | See trace |
| 11.23 | ✅ | Buyback tracking | Store | C | See trace |
| 11.24 | ✅ | Personal merchant ownership | Store | C | 21739 reserve, 33383 svShop → 35178 buy |
| 11.25 | ✅ | Store real declined alternatives | Respec | C | See trace |
| 11.26 | ✅ | Acquisition link | Respec | C | See trace |
| 11.27 | ✅ | Personal source and cost | Respec | C | See trace |
| 11.28 | ✅ | Tier and ownership | Respec | C | See trace |
| 11.29 | ✅ | Dependencies and version | Respec | C | See trace |
| 11.30 | 🟡 | Saved history | Respec | C | 34264 histPick, 35233 runSnap |
| 11.31 | ✅ | Secret or puzzle access | Respec | C | See trace |
| 11.32 | ✅ | Reclaim against owned item | Respec | C | See trace |
| 11.33 | ✅ | Rebuild equivalent quantity | Respec | C | See trace |
| 11.34 | ✅ | Rebuild equivalent type | Respec | C | See trace |
| 11.35 | ✅ | Rebuild cost budget | Respec | C | See trace |
| 11.36 | ✅ | Preview and cancel | Respec | C | See trace |
| 11.37 | ✅ | Family and Duo revalidation | Respec | C | See trace |
| 11.38 | ✅ | Charm capacity validation | Respec | C | See trace |
| 11.39 | ✅ | Prevent resale and repeat value | Respec | C | 21836 reclaim, 21864 rebuildCheck, 35087 sellValue |
| 11.40 | ✅ | Legacy rebuild without invented history | Respec | C | See trace |
| 11.41 | ✅ | Isolate permanent refunds | Respec | C | See trace |

### 12 · R&D and Lounge

BBI-Planning-3-Handoff.md §12

| ID | Verdict | Requirement | Trace | Evidence | Detail |
|---|---|---|---|---|---|
| 12.01 | ✅ | R&D destination | Lab | C | See trace |
| 12.02 | ✅ | Three distinct legal procedures when feasible | Lab | C | See trace |
| 12.03 | ✅ | Fewer when constrained | Lab | C | See trace |
| 12.04 | ✅ | Decline | Lab | C | See trace |
| 12.05 | ✅ | One confirmed operation | Lab | C | See trace |
| 12.06 | ✅ | No mandatory currency | Lab | C | See trace |
| 12.07 | ✅ | Sacrifice destroys to strengthen | Lab | C | See trace |
| 12.08 | ✅ | Equivalent cross-family Conversion | Lab | C | See trace |
| 12.09 | ✅ | Compatible randomized Experimentation | Lab | C | See trace |
| 12.10 | ✅ | Disclosed risk | Lab | C | See trace |
| 12.11 | 🟡 | Refine chosen property | Lab | C | 22637 rndApply → 34718 rndDo |
| 12.12 | ✅ | Consequence preview | Lab | C | See trace |
| 12.13 | ✅ | Preserve caps and trigger limits | Lab | C | 22532 legal → 22637 rndApply |
| 12.14 | ✅ | Preserve Duo legality | Lab | C | See trace |
| 12.15 | ⚪ | Transference | Lab | Scope | See trace |
| 12.16 | ⚪ | Replication | Lab | Scope | See trace |
| 12.17 | ⚪ | Fusion as R&D procedure | Lab | Scope | See trace |
| 12.18 | ✅ | Restricted early Lounge | Lounge | C | See trace |
| 12.19 | ✅ | Visible locked access | Lounge | C | See trace |
| 12.20 | ✅ | Earned admission without consuming an exit | Lounge | C | See trace |
| 12.21 | ✅ | Exactly three privileges | Lounge | C | See trace |
| 12.22 | ✅ | Insider Information reveals rewards and encounters | Lounge | C | See trace |
| 12.23 | ✅ | Corporate Restructuring changes future options | Lounge | C | See trace |
| 12.24 | ✅ | Preferential Treatment exclusive benefit | Lounge | C | See trace |
| 12.25 | ✅ | Revalidate paths and counts | Lounge | C | 34850 loungeRestructure → 34958 routeApply |
| 12.26 | ✅ | Revalidate pending events, secret links and votes | Lounge | C | 34958 routeApply, 34984 routeRestore, 35567 mysGuard |
| 12.27 | ✅ | Protect settled Nodes | Lounge | C | See trace |
| 12.28 | ✅ | Personal versus group scope | Lounge | C | See trace |
| 12.29 | ⚪ | Exact Lounge career gate | Lounge | Scope | See trace |

### 13 · Mystery

BBI-Planning-3-Handoff.md §13

| ID | Verdict | Requirement | Trace | Evidence | Detail |
|---|---|---|---|---|---|
| 13.01 | ✅ | Question-mark destination | Mystery | C | See trace |
| 13.02 | ✅ | Encounters | Mystery | C | See trace |
| 13.03 | ✅ | Dilemmas | Mystery | C | See trace |
| 13.04 | ✅ | Contracts | Mystery | C | See trace |
| 13.05 | ✅ | Discoveries | Mystery | C | See trace |
| 13.06 | ✅ | Wildcards | Mystery | C | See trace |
| 13.07 | ✅ | Prefer unseen | Mystery | C | See trace |
| 13.08 | ✅ | No same-run repeat | Mystery | C | See trace |
| 13.09 | ✅ | Remaining reachable targets | Mystery | C | See trace |
| 13.10 | ✅ | Capability and prior-choice checks | Mystery | C | See trace |
| 13.11 | ✅ | Decline material risk | Mystery | C | See trace |
| 13.12 | ✅ | Ability and Charm conditions | Mystery | C | See trace |
| 13.13 | ✅ | Resource conditions | Mystery | C | See trace |
| 13.14 | ✅ | Profession, rank and knowledge conditions | Mystery | C | See trace |
| 13.15 | ✅ | Immediate effect | Mystery | C | See trace |
| 13.16 | ✅ | Temporary effect | Mystery | C | See trace |
| 13.17 | ✅ | Run-long effect | Mystery | C | See trace |
| 13.18 | ✅ | Persistent discovery or unlock | Mystery | C | 22819 mergeProf, 35403 mysSaveProf → 25358 mergeSave |
| 13.19 | ✅ | Stable effect ID and prerequisites | Mystery | C | See trace |
| 13.20 | ✅ | Expiration | Mystery | C | See trace |
| 13.21 | ✅ | Cancellation | Mystery | C | See trace |
| 13.22 | ✅ | Exactly-once resolution | Mystery | C | 23068 choose → 23085 settleFx → 35503 mysDo |
| 13.23 | ✅ | Invalid target recovery | Mystery | C | See trace |
| 13.24 | ✅ | Return committed equipment | Mystery | C | 35445 mysGive, 35087 sellValue |
| 13.25 | ✅ | Delayed payoff | Mystery | C | See trace |
| 13.26 | ✅ | Recurring character | Mystery | C | See trace |
| 13.27 | ✅ | Brief skippable interaction | Mystery | C | See trace |

### 14 · Escalation

BBI-Planning-3-Handoff.md §14

| ID | Verdict | Requirement | Trace | Evidence | Detail |
|---|---|---|---|---|---|
| 14.01 | ✅ | Wager from first eligible Room | Risk | C S+ | See trace |
| 14.02 | ✅ | Compatible achievable objective | Risk | C S+ | See trace |
| 14.03 | ✅ | Disclose stake and return | Risk | C S+ | See trace |
| 14.04 | ✅ | Personal acceptance and settlement | Risk | C S+ | See trace |
| 14.05 | ✅ | Overtime after first Assignment | Risk | C S+ | See trace |
| 14.06 | ✅ | Replace one Assignment | Risk | C S+ | See trace |
| 14.07 | ✅ | Keep three to five rooms | Risk | C S+ | See trace |
| 14.08 | ✅ | Profession-specific change | Risk | C S+ | See trace |
| 14.09 | ✅ | Preview danger and higher payout | Risk | C S+ | See trace |
| 14.10 | ✅ | Preserve normal alternative | Risk | C S+ | See trace |
| 14.11 | ✅ | Ordinary opponent defeat gate | Review | C S+ | 22311 riskStopDoors, 22320 riskBeat, 24073 secSideDoor |
| 14.12 | ✅ | Review preview and opt-in | Review | C S+ | 22311 riskStopDoors, 24073 secSideDoor |
| 14.13 | ✅ | Manager Review example | Review | C S+ | See trace |
| 14.14 | ✅ | Director Review example | Review | C S+ | See trace |
| 14.15 | ✅ | Chief Review example | Review | C S+ | See trace |
| 14.16 | ✅ | Changed mechanics by opponent | Review | C S+ | One authored change per tier meets Planning 3 §14. D05 covers expansion. |
| 14.17 | ✅ | Compensation preview | Review | C S+ | See trace |
| 14.18 | ✅ | Discovery combinations | Risk | C S+ | See trace |
| 14.19 | ✅ | Compatible stacking | Risk | C S+ | See trace |
| 14.20 | ✅ | Reject contradictions | Risk | C S+ | See trace |
| 14.21 | ✅ | Group escalation ballot | Review | C S+ | See trace |
| 14.22 | ✅ | Exactly-once compensation | Review | C S+ | 22320–22331 riskBeat → payOnce |

### 15 · Secrets and Crossroads

BBI-Planning-3-Handoff.md §15

| ID | Verdict | Requirement | Trace | Evidence | Detail |
|---|---|---|---|---|---|
| 15.01 | ✅ | Accessible secrets | Secret | C | See trace |
| 15.02 | ✅ | Intermediate secrets | Secret | C | See trace |
| 15.03 | ✅ | Obscure secrets | Secret | C | See trace |
| 15.04 | ✅ | Knowledge-first access | Secret | C | See trace |
| 15.05 | ✅ | Explicit progression gates | Secret | C | See trace |
| 15.06 | ✅ | Discovery retained on failure | Secret | C | 24009 secReveal → 21502 discover |
| 15.07 | ✅ | Procedural Proficiency | Secret | C | See trace |
| 15.08 | ✅ | Execution Mastery | Secret | C | See trace |
| 15.09 | ✅ | Reachable clues and solutions | Secret | C | See trace |
| 15.10 | ✅ | Solo alternative | Secret | C | See trace |
| 15.11 | ✅ | Observation puzzle | Secret | C | See trace |
| 15.12 | ✅ | Interaction or execution puzzle | Secret | C | See trace |
| 15.13 | ✅ | Multi-run clue | Secret | C | See trace |
| 15.14 | ✅ | Hidden Node reveal | Secret | C | See trace |
| 15.15 | ✅ | Hidden Connection edge | Secret | C | See trace |
| 15.16 | ✅ | Detour with intended return | Secret | C | 21428 exitsFrom → 24009 secReveal |
| 15.17 | 🟡 | Hidden Replacement with equivalent duties | Secret | C | 24009–24014 secReveal, 34870 rsBallotOn |
| 15.18 | ✅ | Discovered Assignment shortcut | Secret | C | See trace |
| 15.19 | ✅ | No skipped payout | Secret | C | 21439 milestone → 24282 secMiles |
| 15.20 | ✅ | No skipped progression | Secret | C | 21439 milestone → 24282 secMiles |
| 15.21 | ✅ | No skipped Wager | Secret | C | 24282 secMiles, 22333 wgCtx |
| 15.22 | ✅ | Keep mandatory fights | Secret | C | See trace |
| 15.23 | ✅ | Separate skipped and cleared counts | Secret | C | See trace |
| 15.24 | ✅ | Reusable milestone hook | Secret | C | See trace |
| 15.25 | ⚪ | Endless mode | Secret | Scope | See trace |
| 15.26 | ⚪ | Formal speedrun categories | Secret | Scope | See trace |
| 15.27 | ✅ | Mundane gateway and direct departure | Hub | C | See trace |
| 15.28 | ✅ | Progression-gated permanent refunds | Hub | C | See trace |
| 15.29 | ✅ | Multiple unlockable Crossroads variants | Hub | C | See trace |
| 15.30 | ✅ | Mundane variant fallback after unlock | Hub | C | See trace |
| 15.31 | ✅ | Persistent environmental accomplishments | Hub | C | 21502 discover → 21570 crossLook → 24095 secCrossBuild |
| 15.32 | ✅ | Rescued employees | Hub | C | See trace |
| 15.33 | ✅ | Persistent discoveries in scenery | Hub | C | 21570 crossLook → 24095 secCrossBuild |
| 15.34 | ✅ | Visible evolution across runs | Hub | C | 21557 variants, 24095 secCrossBuild |
| 15.35 | ✅ | Retain exits without extra node or forced visit | Hub | C | See trace |

### 16 · Encounters and File

BBI-Planning-3-Handoff.md §16

| ID | Verdict | Requirement | Trace | Evidence | Detail |
|---|---|---|---|---|---|
| 16.01 | ✅ | Disguised employees | NPC | C S+ | See trace |
| 16.02 | ✅ | Supernatural encounters | NPC | C S+ | See trace |
| 16.03 | ✅ | Recurring NPC progression | NPC | C S+ | 23388 meet, 24991 pfHubTick |
| 16.04 | ✅ | Friendly mimic | NPC | C S+ | See trace |
| 16.05 | ✅ | Mischievous mimic | NPC | C S+ | See trace |
| 16.06 | ✅ | Hostile mimic | NPC | C S+ | See trace |
| 16.07 | ✅ | Observable tells | NPC | C S+ | See trace |
| 16.08 | ✅ | Break Room exclusion | NPC | C S+ | See trace |
| 16.09 | ✅ | Secret management | NPC | C S+ | See trace |
| 16.10 | ✅ | Compatible replacement counts once | NPC | C S+ | 24867 pfPickStandIn → 24877 pfStandIn |
| 16.11 | ✅ | Optional extra cannot double-count | NPC | C S+ | See trace |
| 16.12 | ✅ | Repeatable distinct reward | NPC | C S+ | See trace |
| 16.13 | ✅ | First-time unlock | NPC | C S+ | See trace |
| 16.14 | 🟡 | Exclusive Power support | NPC | C S+ | D07 • pending metadata only, no equippable effect |
| 16.15 | 🟡 | Exclusive Charm support | NPC | C S+ | D07 • pending metadata only, no equippable effect |
| 16.16 | ✅ | Cosmetic rewards | NPC | C | See trace |
| 16.17 | ✅ | Permanent discoveries | NPC | C | 24941 pfGrant → 25358 mergeSave |
| 16.18 | ✅ | Live versus pending content inventory | NPC | C S+ | See trace |
| 16.19 | ✅ | Employee Profile | File | C S+ | See trace |
| 16.20 | ✅ | Recipe Book inside Personnel File | File | C | See trace |
| 16.21 | ✅ | Employment History | File | C S+ | See trace |
| 16.22 | ✅ | Crossroads entry | File | C S+ | 24960 pfCrossBuild → 24974 pfNetDesk |
| 16.23 | ✅ | Pause entry | File | C S+ | See trace |
| 16.24 | ✅ | Performance Reviews section | File | C | 25082 pfReviews → 25090 pfSections |
| 16.25 | ✅ | Training Manual | File | C | See trace |
| 16.26 | ✅ | Employee Directory | File | C | See trace |
| 16.27 | ✅ | Management Directory | File | C | 25090 pfSections, 22320 riskBeat |
| 16.28 | ✅ | Corporate Assets | File | C | See trace |
| 16.29 | ✅ | Confidential Files | File | C S+ | See trace |
| 16.30 | ✅ | Public visibility | File | C S+ | See trace |
| 16.31 | ✅ | Classified hints | File | C | See trace |
| 16.32 | ✅ | Redactions | File | C S+ | See trace |
| 16.33 | ✅ | Unlisted entries | File | C S+ | See trace |
| 16.34 | 🔵 | No leaks via labels or totals | File | C S+ R | Testing 1 • 16.34 |
| 16.35 | ✅ | Career accomplishments | Merit | C S+ | See trace |
| 16.36 | ✅ | Combat accomplishments | Merit | C S+ | See trace |
| 16.37 | ✅ | Professional accomplishments | Merit | C S+ | See trace |
| 16.38 | ✅ | Experimental accomplishments | Merit | C | See trace |
| 16.39 | ✅ | Exploration accomplishments | Merit | C | See trace |
| 16.40 | ✅ | Investigation accomplishments | Merit | C | See trace |
| 16.41 | ✅ | Social accomplishments | Merit | C | See trace |
| 16.42 | ✅ | Management accomplishments | Merit | C | 24664 pfStats → 23514 award, 22320 riskBeat |
| 16.43 | ✅ | Overtime accomplishments | Merit | C S+ | See trace |
| 16.44 | ✅ | Efficiency accomplishments | Merit | C S+ | See trace |
| 16.45 | ✅ | Cooperation accomplishments | Merit | C | See trace |
| 16.46 | 🟣 | Competitive accomplishments | Merit | C S+ | 25049–71 pfPvpApply/pfPvpPrune/pfMatch, 25426–54 initSaves, 32190 result, personnel.js 436–40, 454–55 merge • A3-01 |
| 16.47 | ✅ | Content rewards by accomplishment | Merit | C | 23514 award → 24941 pfGrant |
| 16.48 | ✅ | Functionality rewards by accomplishment | Merit | C | See trace |
| 16.49 | ✅ | Cosmetic awards | Merit | C | See trace |
| 16.50 | ✅ | Prestige accolades | Merit | C | See trace |
| 16.51 | ✅ | Permanent raw stats concentrated in Workshop | Merit | C | See trace |
| 16.52 | ✅ | Optional investigation path | Clue | C | See trace |
| 16.53 | ✅ | Linked clues across runs | Clue | C S+ | 23537 clueFind → 25090 pfSections |
| 16.54 | ✅ | Visible progress | Clue | C S+ | See trace |
| 16.55 | ✅ | Recover missed clues | Clue | C S+ | See trace |
| 16.56 | ✅ | Progress without blocking promotions | Clue | C S+ | See trace |
| 16.57 | ⚪ | Founder explanation | Clue | Scope | See trace |
| 16.58 | ⚪ | Investigation ending | Clue | Scope | See trace |
| 16.59 | ⚪ | Final investigation reward | Clue | Scope | See trace |
| 16.60 | 🟣 | Unequipped title survives stale profile merge | File | C U | 25164, 23648 A3-07 |

### 17 · Integration and recovery

BBI-Planning-3-Handoff.md §17

| ID | Verdict | Requirement | Trace | Evidence | Detail |
|---|---|---|---|---|---|
| 17.01 | ✅ | Frame rollback machinery | Net | C | See trace |
| 17.02 | ✅ | Temporary campaign link grace | Net | C | See trace |
| 17.03 | ✅ | Guest waits for next run when joining late | Net | C | See trace |
| 17.04 | 🔵 | Authoritative payment and offer identities | Service | C S+ R | Shared simulation covered, physical pair pending |
| 17.05 | ✅ | Map revision and transition continuity | Service | C | See trace |
| 17.06 | 🔵 | Personal profile isolation | Service | C S+ R | Shared simulation covered, physical pair pending |
| 17.07 | 🟡 | Shared consequence votes | Service | C | D06 • shared restructuring ballot, immediate dial |
| 17.08 | 🔵 | Shared risk votes | Service | C S+ R | Shared simulation covered, physical pair pending |
| 17.09 | ✅ | Personal respec, activity and Wager ownership | Service | C | See trace |
| 17.10 | 🔵 | Stable unlock and event outcomes | Service | C S+ R | Shared simulation covered, physical pair pending |
| 17.11 | 🔵 | Mixed-progression access policy | Service | C S+ R | Shared simulation covered, physical pair pending |
| 17.12 | 🟡 | Refresh restores live campaign seed and position | Resume | C | 35232 runCkptOn, 35290 runResume, 30945 rbCatchUp |
| 17.13 | 🟡 | Recover pending offers and obligations | Resume | C | 35233 runSnap, 35290 runResume, 30945 rbCatchUp |
| 17.14 | ✅ | Separate persistent discovery history | Resume | C | 25358 mergeSave, 24974 pfNetDesk |
| 17.15 | 🔵 | Campaign transport and relay fallback | Net | C R | Testing 1 • 17.15 |
| 17.16 | 🔵 | Disconnect and rejoin continuity | Net | C R | Testing 1 • 17.16 |
| 17.17 | 🔵 | Device synchronization without drift | Net | C R | Testing 1 • 17.17 |
| 17.18 | 🔵 | Simultaneous independent routes under load | Net | C R | Testing 1 • 17.18 |
| 17.19 | ✅ | Existing keyboard input | Input | C | See trace |
| 17.20 | ✅ | Touch input and HUD | Input | C | See trace |
| 17.21 | ✅ | Pause return for existing play | Input | C | See trace |
| 17.22 | 🔵 | New service UI and return paths | Input | C S+ R | Shared simulation covered, physical pair pending |
| 17.23 | 🔵 | Physical mobile layout and performance | Input | C R | Testing 1 • 17.23 |
| 17.24 | 🔵 | Camera, touch and focus recovery | Input | C R | Testing 1 • 17.24 |
| 17.25 | 🟣 | Resume visible only for usable checkpoint | Resume | C P B | 160, 513, 35322, 36255 A3-06 |

### 18 · Audit evidence

BBI-Planning-3-Handoff.md §18

| ID | Verdict | Requirement | Trace | Evidence | Detail |
|---|---|---|---|---|---|
| 18.01 | 🟡 | Run all existing regression suites, including Tasks 1–9 | Audit | C | Planning 3 Audit L52  |
| 18.02 | ✅ | Both sides of each bracket threshold | Audit | C U | Planning 3 Audit L53  |
| 18.03 | ✅ | Ordinary paths | Audit | C U | Planning 3 Audit L54  |
| 18.04 | ✅ | Secret exceptions | Audit | C S+ | Planning 3 Audit L55  |
| 18.05 | ✅ | Locked and unlocked profiles | Audit | C S+ | Planning 3 Audit L56  |
| 18.06 | ✅ | Reseeding | Audit | C | Planning 3 Audit L57  |
| 18.07 | ✅ | Victory deduplication | Audit | C S+ | Planning 3 Audit L58  |
| 18.08 | 🟡 | Disconnected clients | Audit | C S+ | Planning 3 Audit L59  |
| 18.09 | ✅ | Corrupted or missing optional history | Audit | C S+ | Planning 3 Audit L60  |
| 18.10 | ✅ | Graph invariants across seeds with a path-state validator; sampled versus exhaustive | Audit | C U | Planning 3 Audit L61  |
| 18.11 | ✅ | Complete a short and a maximum-length campaign | Audit | S+ | Planning 3 Audit L62 map • requested harness only, scripted victories |
| 18.12 | 🟡 | At least one real playable path for each new mechanic | Audit | A R | Planning 3 Audit L63 Earlier assisted record, no fresh complete replication |
| 18.13 | ✅ | Seeds, steps, expected and observed, changed files, commands, commit IDs, pending content | Audit | C | Planning 3 Audit L64  |
| 18.14 | ✅ | Separate fixtures, automated tests, manual local play and public gameplay | Audit | C | Planning 3 Audit L65  |
| 18.15 | ✅ | Check the deployed build against the pushed revision | Audit | P | Planning 3 Audit L66 Deployment 8702420212 and public body match, public attempt recorded |
| 18.16 | 🔵 | Repeat a real guest join and shared choice on the public build | Audit | C P B | Planning 3 Audit L67 Public signaling succeeded, guest link timed out |
| 18.17 | ✅ | Record build identity and public results | Audit | P | Planning 3 Audit L68 Deployment 8702420212 and public body match, public attempt recorded |
| 18.18 | 🟡 | Time to first synergy and Duo, fight duration, healing, damage, shards per minute, without rebalancing | Audit | A R | Planning 3 Audit L69 Earlier assisted record, no fresh complete replication |
| 18.19 | ✅ | Commit this report with a requirement-by-requirement table, distinguishing integrated, deployed and independently audited | Audit | C | Planning 3 Audit L70  |
| 18.20 | 🟣 | Co-op sample excludes pending rollback | Audit | C S+ | modes-browser.cjs 113–40 A3-04 |
| 18.21 | 🟣 | Negative control loads requested HTML | Audit | C S+ | validation-defects.cjs 22–26 A3-05 |
| 18.22 | 🟣 | Guard test completes on old navigation | Audit | C B+ | save-guard-browser.cjs 49 A3-05 |
| 18.23 | 🟡 | Complete validation within ordinary heap | Audit | C | validation-defects.cjs 262–71 A3-05 |
| 18.24 | 🟣 | Replay test establishes an active shop before testing rejection | Audit | C S+ | coop-rejoin.cjs 201–216 A3-09 |
