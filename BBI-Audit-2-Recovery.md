# Audit 2 · Recovery and combat follow-up

19 December 2026 · **Hold Testing 1.** [Candidate 59bd82c](https://github.com/Skuhm/Baird-Bash-Inc./tree/59bd82c6ad2f14f6bb6df83a6597fe497426de45) · [Baseline at 24a696c](https://github.com/Skuhm/Baird-Bash-Inc./blob/24a696c/BBI-Audit-2-Followup.md) · [Implementation record](BBI-Audit-2-Fixes.md)

The candidate fixes the original three examples. Recovery still loses or separates earned progress in other cases. A passing replay test can hide a lost write when the test supplies the result again but the released game has already cleared the run.

| Exact 106-item cohort | Verified | Partial | Missing | Incorrect |
|---|---:|---:|---:|---:|
| Previous | 79 | 22 | 2 | 3 |
| Follow-up | 79 | 20 | 2 | 5 |

**79/106 = 74.5%**. 06.15 rises to verified for seeded node content. 07.42 falls from verified and 01.11 moves from partial to incorrect. X1, X2 and X3 stay incorrect at the full requirement level. This is a differential audit. Unchanged rows retain earlier evidence. No additional credit for simulations, physical testing gaps or unresolved choices beyond the scope stated per row.

## What changed

| Claim | Independent result |
|---|---|
| X1 · Atomic settlement | Original failed recovery and interleaved pair fixed. Y2 breaks the combination of partial confirmation and a preceding write failure. |
| X2 · Migration and retention | Legacy 64-ID eviction fixed. The 10,000 cap is expressly still present. The closing note in tests/followup-defects.cjs L225–227 describes it as unchanged. See Y1 and Y6. |
| X3 · Competitive results | 401 and 483 credit examples fixed, including duplicate delivery. My Chromium test also kept 402 through save and reload after repeating the first ID. After importing 10,001 profile keys, saving and reloading in Chromium, redelivery of the first ID increased 10,001 to 10,002. |
| 06.15 · Reproducible node content | tests/node-content.cjs 11/11 vs 8/11. index.html L23792–98, L25315 and L34766 use an isolated stream and seat offset. With equal game inputs the same initial stock repeats. Different heroes may get different shelves. Build, eligibility, profile and Workshop can still affect content. The simulated checks cover three run IDs and generated stop data. They do not establish identical combat play. |
| 01.11 · Full build interactions | tests/rival-paths.cjs 9/9 vs 0/9. Fire, Step, Blade Dash, Undertow, Boots, Still Water, Contagion, Deathmark and Grudge reach a rival under the supplied conditions. Y4–Y5 show two gaps. |

## Findings by severity and repair order

Line numbers refer to [index.html at 59bd82c](https://github.com/Skuhm/Baird-Bash-Inc./blob/59bd82c/index.html) unless another path is given. Use disposable profiles. These reproductions call real game functions with controlled inputs and injected failures. They demonstrate consequences without estimating how often they occur in play.

### Y1 · High · A victory appears in history but disappears from progression

**Chromium and jsdom.** L35673–82 endRun clears the checkpoint before calling metaRunEnd. L25522–33 ignores the failed metaTry result. L25269–75 rolls back the counted run. L24904 pfRunEnd can then record the victory separately.

- In a blank solo run resolve opening picks. Wrap saveMeta so only the first save with META.wins equal to one returns false. Invoke endRun(true). Allow every later write and reload normally.
- The results screen said win. The three saves saw wins/runs of 1/1, 0/0 and 0/0. After reload the Personnel File held a win, counters remained **0 wins and 0 runs**, and bbi_run was absent. This was an injected ending, not a natural campaign clear.
- In a separate variation of tests/lifecycle-sweep.cjs L62–80 I refused each of the nine writes separately and restored storage twice **without redelivering PLAY**. Only refusal 4 lost the run. It kept 50 shards, the defeat and three competitive credits. The sweep's replay makes this omission invisible.
- Make final result application recoverable before discarding the last checkpoint. Test interruption and retry without supplying a second end event, followed by duplicate delivery.

### Y2 · High · A different encounter's failed write can split a boss pair

**Chromium with synthetic shared steps.** L25377 checks a whole encounter before settlement. L25362–65 and L25382–85 mark every individually confirmed event for persistence on failure. L25395 stores those marked entries. Recovery at L25355 can only group what reached storage.

1. Extend tests/followup-defects.cjs L91–96. Keep its boss at step 10 and defeat at 12. Prepend an unrelated room payout at step 8. Use a fresh run, same seat and different room keys.
2. Refuse profile writes while allowing the pending list. Call wkFlush(11) and reload before step 12 confirms.
3. The waiting list held room and boss only. On **two consecutive browser reloads** the profile had 50 shards, both payout keys, no vault defeat and an empty queue. This proves a split under the implementation's own staggered-step model. Natural frequency is unproven.
4. Apply the same all-confirmed group rule to pending persistence and carry-over. Never save unconfirmed events. Test older pending debt and a newly failing live group separately.

### Y3 · High · A rejected account save can leave no durable reward

**Injected storage and account failure.** L25252–67 treats starting SAVE.doc.set as success. Rejection later sets SAVE.dirty. L25348–90 can already have marked a reward done. This is separate from storage that refuses every write.

- Refuse only the local charmcrawl.save.v1 write. Leave bbi_wk_pend writable. Substitute an account document whose set returns a rejected promise. Complete a swarm boss with wkAreaWin(false,true,false). Allow rejection, then reload before the next retry.
- Memory gained 30 shards and the defeat. Dirty was true, the pending key was absent, and reload retained neither. Keep a local retry record until one destination acknowledges success. Test delayed rejection, interruption and repeated acknowledgement. The account was simulated in both Chromium and jsdom. No production account was used.

### Y4 · Medium · Ground Wire ignores a rival's shock stacks

**Simulated three-seat PvPvE.** L1399 defines the charm. L7839 dashBegin scans g.enemies only. L8544 dashCross receives rivals but L7847 needs a pre-dash record. L7861 cannot release stacks that were never collected.

In the tests/rival-paths.cjs fixture equip Ground Wire, put two attacker-owned shock stacks on the target, then call dashBegin and dashCross as that attacker. A monster ended with zero stacks and the attacker collected two. A hostile hero in pvpFoes retained both and the attacker collected zero. Include eligible rivals at dash start. Exercise own, ally and other-owner shock separately.

### Y5 · Medium · Blade Dash hits from different seats interfere

**Simulated three-seat PvPvE.** L8525 increments each player's own dash counter. L8548–50 stores one bdId on the target. In the same fixture equip two attackers with Blade Dash and use updatePlayer(1/60, controls) to dash through the same hostile hero. Set the target's damage protection to zero before each attempt to isolate attribution. With unchanged positions relative to the target, the observed sequence was seat 0 dash 1 → 10 damage, seat 2 dash 1 → 0, seat 2 dash 2 → 10. Track hits per attacker and dash, as dashCross does at L7844. Confirm repeated frames of one dash still hit once.

### Y6 · Medium · Known retention boundary remains

Run and Personnel ledgers still discard fingerprints beyond 10,000 (L21006–42 and personnel.js L76–130). In separate imported histories I probed both oldest and newest IDs at 31/32/33, 63/64/65, 127/128/129, 255/256/257, 399/400/401, 599/600/601, 9,999, 10,000, 10,001, 10,064 and 10,065. Both ledgers rejected old and new duplicates through 10,000. Both admitted the oldest at all three higher counts. A controlled Chromium run also admitted the oldest after adding a new win to 10,000 old IDs. The sweep explicitly expects this at tests/lifecycle-sweep.cjs L341–368. No approved replay horizon was assumed.

A separate merge caveat remains. personnel.js L413–417 and L431–432 take maximum counts and union IDs. Two disjoint one-win profiles merged to one win while both IDs were thereafter rejected. This follows the documented max-count policy in BBI-Remediation-After-Task-17.md L12. It cannot establish additive cross-device credit. I did not change the policy or count this as another defect.

## Independent run record

- Compared source and the original 106 labels against 24a696c. fe95709 contains the implementation. 59bd82c updates the evidence. Candidate Git tree `0946060becc555d7b64ee12f5c580279eea67a23`. The [public HTML](https://skuhm.github.io/Baird-Bash-Inc./) and candidate index.html matched SHA-256 `ff4451f92d0e5d84e7a0662836c5337d24bbafdb86a94720ac202cecba12fb19`. That establishes served HTML identity at capture time only.
- Independently reran tests/rival-effects.cjs. All 119 fixtures passed its comparison with zero baseline drift. It measured 84 offensive effects on each target class and four defensive changes. **32 pieces showed no measurable effect** in the direct fixture, including Ground Wire. An unchanged effect on both sides is insufficient to prove acquisition or activation.
- Ran tests/followup-defects.cjs on both sources. **26/26 vs 9/26**. Confirmed 17 prior failures. Also reran tests/node-content.cjs and tests/rival-paths.cjs against both revisions. These are simulations. Forced shop inputs, combat state and controlled randomness do not establish natural play.
- In tests/lifecycle-sweep.cjs, sections A and B passed with fresh jsdom pages including the nine write boundaries and each refusal. Section F passed **14/14** including controls and the expected failures of retention beyond 10,000. Section G separately passed **13/13** including controls. Reproduced protection for 599/600/601/2,000 later payout keys, retired runs beyond 300, oversized Workshop history (additional wkClean imports at 599, 600, 601, 602 and 2,000), custodian 32, Manager 64, Assignment 128, puzzle 32 and Mystery 256. The sequence still has finite retention.
- An accelerated harness ran sections B/C/D/E/G **75/75** with 11 legacy notes, including stacked failures, delivery after crashes, pending wins at 32/33/400/401/402/483, and saves from the two prior game sources. It reused one jsdom window per source, resetting profile, queue, storage and retry state and invoking initSaves. This is weaker than fresh processes. Counts across runs overlap. I do not claim an independent uninterrupted 87/87 or a rerun of all 55 jsdom suites.
- The additional Chromium checks used Playwright and isolated profiles with local script copies, injected state and actual page reloads. No real account or physical devices were used. The new findings are outside the assertions of the green regression suites.
- Network diagnosis reproduced in Chromium using tests/webrtc-diag.cjs in child mode. The only interface was lo. Two broker connections, four peer connections attempted on each side, **no offered candidates and no opened channel**. This explains the prior direct-only timeout in this environment. It establishes neither a production game fault nor successful public connectivity.
- The [browser record](BBI-Audit-2-Fixes.md) reports Duel 35/35 with seeded gold and injected burn, and rejoin 33/34 then 34/34. These are prior results, not independently completed joins here. The modes suite recorded 38/39 in the full run. The single Co-op mismatch across five runs remains **unproven** despite no desync flag. Capture same-step confirmed state, inputs, frame and per-seat build on both clients next time. A green repeat alone does not identify a cause.

## Unresolved owner choices and external tests

1. Resume after refresh in co-op and PvP.
2. Promotion ranks and related identity details.
3. Alternative corporate Directors.
4. Refinement properties.
5. Performance Review targets.
6. Dial puzzle vote in shared runs.
7. Forged Badge and Audit Trail effects.
8. Campaign PvP bot fill.
9. Incidental monster shots against visitors. **02.40 remains open** for Visitor Pass and Overtime, including the previously observed Barrage Hall and Trap Vault failures. I did not reinterpret targeting as immunity.

Unrestricted 6, Earn on Hit 6 and 90-second checkpoints remain provisional. The rival knockout versus kill-trigger distinction is unresolved. No owner rule was inferred. Two-device checks 17.04, 17.06, 17.08, 17.10, 17.11 and 17.22, real relay/fallback, drift, physical phone layout, touch and camera recovery and actual account saves remain open. Comprehensive gameplay and natural clears belong to Testing 1.

## Matrix of 106 original repair items

**Prior** preserves earlier scoped evidence for a row outside this round's direct tests. C means code. S or S0 means simulation, U means rule tests, B or B0 means local browser support. A plus sign attached to a code indicates injected setup or test assistance. Rows with only S or U have no direct browser proof credited. Tests named without a path expand to tests/NAME.cjs except root *.test.cjs. Earlier suite line numbers refer to their original build. Candidate code references are navigation aids. The numbered findings above supersede older verdicts.

| ID | Exact requirement | Verdict | Candidate index.html trace unless specified | Evidence | Finding |
|---|---|---|---|---|---|
| 01.11 | Full build interactions against rival heroes | Incorrect | 7834–63 dashBegin/dashCross, 8513–8550 updatePlayer, 24310 vsHit | S rival-paths + Y4/Y5 | Nine paths fixed. Ground Wire misses rival stacks and Blade Dash can suppress a second attacker. |
| 02.28 | Shared-home ticket ownership | Verified | 31460 mwGiveBack, 31471 mwCmd | Prior S0 invasions | Loan required. Refusal returns the ticket to its owner. |
| 02.30 | Any teammate can depart | Verified | 31471 mwCmd → 31530 mwArrive | Prior S0 invasions | Either seat can travel while the other keeps the home running. |
| 02.32 | One traveling wallet and combat state | Verified | 31377–31404 mwStOut/In and mwPut, 31436 mwSend, 8092 tickAway | Prior S defects 159–213, B+ Duel | Wallet and counters retained. Owner seats or stored tick amounts travel. Browser observation uses seeded burn. |
| 02.42 | Stable first-contact ownership across visitor changes | Verified | 7734 seatBit | Prior S0 batch3 | Marks follow the seat through slot changes. |
| 03.09 | Personal recovery spending in rival worlds | Verified | 34739–34765 healMates, healBook, buyHeal | Prior S0 economy-p1 | Competitive price ladder follows its owner through arrivals and departures. Ally healing remains separate from rival spending. |
| 03.19 | Accurate campaign description | Verified | 843 Friends panel | Prior S0 pvp-settings | Copy distinguishes separate runs from shared PvPvE. |
| 03.20 | Strict two-versus-two roster | Verified | 33399 mwNeed | Prior S0 pvp-settings | Teams requires four seats. |
| 03.27 | Campaign balanced preset | Verified | 33381 mwSetBtns → 31106 packet → 32071–32083 mwBuild, 7614 pwCap | Prior S0 pvp-settings | One rank per power, further rewards offer alternatives. |
| 03.28 | Campaign unrestricted stacking | Partial | 7614–7628 pwCap | Prior S0 pvp-settings | Ranked powers extend to a provisional minimum cap of six. Single ranks stay single. |
| 03.29 | Campaign base kits | Verified | 7614–7628 pwCap, 32071–32083 mwBuild | Prior S0 pvp-settings | Cards and effects suppressed. |
| 03.30 | Campaign Choose option | Verified | 33803–33806 pickList | Prior S0 pvp-settings | All eligible powers offered. |
| 03.31 | Campaign Random option | Verified | 33684–33696 openNextPick | Prior S0 pvp-settings | One eligible grant without a picker. |
| 03.32 | Campaign Earn on Hit option | Partial | 24332–24339, 24376 hit path, 33684 openNextPick | Prior S0 pvp-settings | Rival hits grant ranks. Normal rewards convert to gold. Six grants remains provisional. |
| 03.33 | Campaign PvP bot fill | Missing | 33381–33425 mwSetBtns, mwNeed, mwRules | C | No campaign opponent fill option. Quick versus bots do not qualify. Policy open. |
| 03.34 | Host Workshop opt-out in campaign PvP | Verified | 31106–31107 start packet | Prior S0 pvp-settings | Off clears host and guest ranks. |
| 03.35 | Effective rules before play | Verified | 33405–33425 mwRules | Prior S0 pvp-settings | Lobby presents effective settings before launch. |
| 03.36 | Waiting and forfeit explanation | Verified | 33405–33425 mwRules | Prior S0 pvp-settings | Wait and forfeit terms visible. |
| 03.39 | Intermittent host trial setting | Verified | 31777 mwZone → 31795 mwCheckpoint | Prior S0 pvp-settings | Schedule holds cleared sides until the others arrive. |
| 03.40 | Nonlethal checkpoint return and normal winner pick | Verified | 24341 mwCpKo → 31829 mwCpPost → 31858 mwCpHome | Prior S0 pvp-settings | Knockout preserves players, home health restored, winner alone picks. Round timer provisional. |
| 03.41 | Approximate rival progress | Verified | 31950 mwHud | Prior S0 pvp-settings | Bar identifies completed zones and waiting sides. |
| 03.42 | Equal application of host Workshop bonuses | Verified | 31107 packet, 32071–32083 mwBuild | Prior S0 pvp-settings | Shared starting bonuses, separate revive use. |
| 04.17 | Single last-killer award | Verified | 32663 arBossDown | Prior S0 batch3 + arena | Landed blow sets credit. Eliminated killer receives no pick. |
| 04.18 | Elimination and last survivor | Verified | 32685 arUpdate | Prior S0 arena | Elimination and immediate survivor result agree across simulated clients. |
| 04.29 | Short hands and rejected milestone claims | Verified | 32620–32662 arTryClaims → arPicks | Prior S0 arena + batch3 | Pads only rule data, pays eight for empty, records rejection and removes the claim. |
| 05.01 | Separate 3–5 room stretches | Verified | 20316 generate → 20937 toRoute → 20085 stopLoad | Prior U world-route.test + S0 map-progression | Assignment length constrained to three through five combat rooms. |
| 05.02 | Standalone merchant stops | Verified | 20316 generate → 20937 toRoute → 20085 stopLoad | Prior U world-route.test + S0 map-progression | Merchant routed as its own stop. |
| 05.03 | Standalone minis | Verified | 20316 generate → 20937 toRoute → 20085 stopLoad | Prior U world-route.test + S0 map-progression | Manager dispatched as a separate encounter. |
| 05.04 | Standalone main bosses | Verified | 20316 generate → 20937 toRoute → 20085 stopLoad | Prior U world-route.test + S0 map-progression | Director dispatched independently of the stretch. |
| 05.05 | Independent opponent draw | Verified | 20316 generate → 20937 toRoute → 20085 stopLoad | Prior U world-route.test + S0 map-progression | Opponent drawn separately from the prior profession. |
| 06.01 | Default seeded routing | Verified | 23735 mapWanted, 23747 mapPref, 31092 rbRouteMap | Prior S0 route-modes | Seeded map default with classic preference and host selection. |
| 06.02 | Frozen starting bracket | Verified | 20253 bracketFor → 20316 generate | Prior S0 rt/a-paths | Later victory changes leave the active bracket intact. |
| 06.03 | Two to five ordinary lanes | Verified | 20316 generate → 20479 validate → 20810 choices → 20937 toRoute | Prior S0 rt/a-paths | Walker checks ordinary widths. |
| 06.04 | Three start exits | Verified | 20316 generate → 20479 validate → 20810 choices → 20937 toRoute | Prior S0 rt/a-paths | Three onward edges at this stage, excluding terminal Chief. |
| 06.05 | Three exits per mini | Verified | 20316 generate → 20479 validate → 20810 choices → 20937 toRoute | Prior S0 rt/a-paths | Three onward edges at this stage, excluding terminal Chief. |
| 06.06 | Three exits per main | Verified | 20316 generate → 20479 validate → 20810 choices → 20937 toRoute | Prior S0 rt/a-paths | Three onward edges at this stage, excluding terminal Chief. |
| 06.07 | Chairman convergence | Verified | 20316 generate → 20479 validate → 20810 choices → 20937 toRoute | Prior S0 rt/a-paths | Ordinary routes terminate at the Chairman. |
| 06.08 | Pause map and M shortcut | Verified | 35723 KeyM, 23828 mapDraw | C | Pause map and keyboard handler present. No physical input check. |
| 06.09 | 0–1 wins · 3 Assignments, 2 Managers, 2 Directors, 1 Chief | Verified | 20316 generate → 20479 validate → 20810 choices → 20937 toRoute | Prior S0 rt/a-paths | Counts matched on sampled ordinary paths at both thresholds. Authorised shortcuts evaluated separately. |
| 06.10 | 2–3 wins · 4 Assignments, 3 Managers, 2 Directors, 1 Chief | Verified | 20316 generate → 20479 validate → 20810 choices → 20937 toRoute | Prior S0 rt/a-paths | Counts matched on sampled ordinary paths at both thresholds. Authorised shortcuts evaluated separately. |
| 06.11 | 4–5 wins · 5 Assignments, 3 Managers, 3 Directors, 1 Chief | Verified | 20316 generate → 20479 validate → 20810 choices → 20937 toRoute | Prior S0 rt/a-paths | Counts matched on sampled ordinary paths at both thresholds. Authorised shortcuts evaluated separately. |
| 06.12 | 6–7 wins · 6 Assignments, 4 Managers, 3 Directors, 1 Chief | Verified | 20316 generate → 20479 validate → 20810 choices → 20937 toRoute | Prior S0 rt/a-paths | Counts matched on sampled ordinary paths at both thresholds. Authorised shortcuts evaluated separately. |
| 06.13 | 8–9 wins · 7 Assignments, 4 Managers, 4 Directors, 1 Chief | Verified | 20316 generate → 20479 validate → 20810 choices → 20937 toRoute | Prior S0 rt/a-paths | Counts matched on sampled ordinary paths at both thresholds. Authorised shortcuts evaluated separately. |
| 06.14 | 10+ wins · 8 Assignments, 5 Managers, 4 Directors, 1 Chief | Verified | 20316 generate → 20479 validate → 20810 choices → 20937 toRoute | Prior S0 rt/a-paths | Counts matched on sampled ordinary paths at both thresholds. Authorised shortcuts evaluated separately. |
| 06.15 | Reproducible node content | Verified | 23792 mapStockSeed, 25315 seedRoll, 34766 rollStock | S node-content | Node identity and initial offers repeat under equal game inputs. Hero eligibility, per-seat shelves and progression still matter. |
| 06.16 | Distinct usable preparation alternatives | Verified | 20316 generate, 20479 validate | Prior U world-route.test L124 + S0 rt/a-paths | Preparation alternatives differentiated. Walker distinguishes usable paths. |
| 06.20 | Map save and resume | Verified | 34947–34987 runCkptOn, runSave, runLoad, runResume | Prior S0 run-resume | Solo map checkpoint restores route and build. Shared refresh scored under 17.12. |
| 06.21 | Map reward debt and claim API | Verified | 25340–25346 mapOwe, mapPay | Prior S0 map-debt | Failed save leaves solo debt, refresh claims once. No shared map ledger. |
| 06.22 | Stale choice rejection | Verified | 20999 offer → 23762 mapEnter | Prior S0 revision | Checks revision, position and layout. |
| 07.106 | Duo seen state only for real offers | Verified | 33632 duoSeenMark, 33696 openNextPick, 33831 rerollPick | Prior S0 batch3 | Cut and preview lists no longer mark seen. Positive marking tested on ordinary hands. |
| 07.41 | Atomic encounter settlement | Incorrect | 25348 wkFlush, 25395 wkPendList, 25440 wkEnc/wkGroups, 25443 wkSettleAll | S followup-defects + B+ Y2 | Restored pair now atomic in isolation. Earlier refusal can persist only the confirmed half of the next pair. |
| 07.42 | Write failure retry through suspension | Incorrect | 25252–67 saveMeta, 25348 wkFlush | S lifecycle-sweep + B+ Y3 | Local retries work with writable pending storage. Rejected account write plus local failure can consume the pending event. |
| 07.43 | Run end idempotence beyond retained history | Incorrect | 21027 endSeal, 21033 recordEnd, 25200 load, 25245 mergeSave, 25522 metaRunEnd | S followup-defects + B+ Y1, Y6 | 64-ID upgrade repaired. Victory can be lost on write refusal. Very old results count again. |
| 07.89 | Personal combat counters | Verified | 19664 BKEYS, 31359 mwBlob | Prior S0 batch3 | Chain, Soak and Adrenaline remain personal and travel. |
| 07.90 | Acquisition history reflects presented offers | Verified | 32648 arPicks, 17100 swPickStep, 33632 duoSeenMark, 33979 histPick | Prior S+ defects 216–231, S0 batch3 | Host and guest mark displayed Arena Duo in fixture. Swarm path by code. Ordinary discarded cards stay unseen. |
| 08.06 | Revision-bound vote and one transition | Verified | 23771 voteRev, 23673 voteStep, 34655 routeReoffer | Prior S0 revision + door-votes-online | Layout change invalidates prior ballot. One resolution advances simulated clients. |
| 10.07 | Ordinary and yōkai employee identities | Partial | 20232 identity, 21509 rescue, 25011 pfSections | Prior S0 persistence | Employee metadata survives reload. Full ordinary and yōkai roster presentation unresolved. |
| 10.08 | Independent species, job and seniority | Partial | 20232 identity → 21509 rescue | Prior S0 persistence | Species and job separate on rescue. Independent seniority is not carried through that flow. |
| 10.09 | Promotion progression toward CEO | Partial | 20227 career → 24995 pfSections | Prior U world-route.test | Bracket progress visible. Promotion ladder undecided. |
| 10.28 | No repeated same-tier opponent | Verified | 20316 generate → 20479 validate | Prior U world-route.test | Same-tier duplicates checked on the generated route. Stand-ins reviewed separately. |
| 10.32 | Alternative corporate Directors | Missing | 20316 generate, 20479 validate | C | No selectable live corporate alternatives. Fixture data alone. Content decision open. |
| 11.24 | Personal merchant ownership | Verified | 21701 reserve, 33098 svShop → 34893 buy | Prior S0 services + coop-services + economy-p1 | Buyer owns the reservation and spend. Removed future shops release reservations. |
| 11.30 | Saved history | Partial | 33979 histPick, 34948 runSnap | Prior S0 run-resume | Solo snapshot includes history. Shared refresh policy unresolved. |
| 11.39 | Prevent resale and repeat value | Verified | 21798 reclaim, 21826 rebuildCheck, 34802 sellValue | Prior S0 services | Reclaim and rebuild filter spent value and block repeated sale credit. |
| 12.11 | Refine chosen property | Partial | 22599 rndApply → 34433 rndDo | Prior S0 rnd-lounge | Power level only. Property set undecided. |
| 12.13 | Preserve caps and trigger limits | Verified | 22494 legal → 22599 rndApply | Prior S0 rnd-limits | Rejects invalid changes across sampled capped builds. |
| 12.25 | Revalidate paths and counts | Verified | 34565 loungeRestructure → 34673 routeApply | Prior S0 revision | Invalid path mutation rejected without spending privilege. |
| 12.26 | Revalidate pending events, secret links and votes | Verified | 34673 routeApply, 34699 routeRestore, 35249 mysGuard | Prior S0 revision + mystery | Guard pending resolutions, validate route and secret anchors, restore state on rejected change and replace old ballot. |
| 13.18 | Persistent discovery or unlock | Verified | 22761 mergeProf, 35085 mysSaveProf → 25215 mergeSave | Prior S0 persistence + profile-merge | Discovery survives reload and legacy profile merge in local storage. |
| 13.22 | Exactly-once resolution | Verified | 23010 choose → 23027 settleFx → 35185 mysDo | Prior S0 mystery | Choice and effects keyed to resolution. Repeat consumption rejected. |
| 13.24 | Return committed equipment | Verified | 35127 mysGive, 34802 sellValue | Prior S0 mystery | Restores commitment or converts blocked return to bounded value once. |
| 14.11 | Ordinary opponent defeat gate | Verified | 22273 riskStopDoors, 22282 riskBeat, 23989 secSideDoor | Prior S0 risk + batch3 | Defeat record gates Review, including side entrance. |
| 14.12 | Review preview and opt-in | Verified | 22273 riskStopDoors, 23989 secSideDoor | Prior S0 batch3 | Preview appears beside ordinary option. Review door opts in. |
| 14.16 | Changed mechanics by opponent | Partial | 22081 REVIEWS, 22282 riskBeat | Prior S0 risk | Three live variants. Target list undecided. No assumption all opponents require one. |
| 14.22 | Exactly-once compensation | Verified | 22282–22293 riskBeat → payOnce | Prior S0 risk + durable-rewards | Run and stop key guards Review gold. Separate durable record failure covered by 07.41. |
| 15.06 | Discovery retained on failure | Verified | 23928 secReveal → 21464 discover | Prior S0 persistence | Discovery retained after loss and reload. |
| 15.16 | Detour with intended return | Verified | 21409 exitsFrom → 23928 secReveal | Prior S0 secrets + rt/a-paths | Detour reconnects through allowed edges. |
| 15.17 | Hidden Replacement with equivalent duties | Partial | 23928–23933 secReveal, 34585 rsBallotOn | Prior S0 secrets | Replacement leaves duties intact. Shared dial acts immediately pending vote decision. |
| 15.19 | No skipped payout | Verified | 21420 milestone → 24198 secMiles | Prior S0 secrets + rt/a-paths | Skipped Assignment pays nothing. |
| 15.20 | No skipped progression | Verified | 21420 milestone → 24198 secMiles | Prior S0 secrets + rt/a-paths | Shortcut records bypass separately from completion. |
| 15.21 | No skipped Wager | Verified | 24198 secMiles, 22295 wgCtx | Prior S0 secrets | Skipped room does not enter Wager setup. |
| 15.31 | Persistent environmental accomplishments | Verified | 21464 discover → 21532 crossLook → 24011 secCrossBuild | Prior S0 persistence | Repairs and rescues survive reload. |
| 15.33 | Persistent discoveries in scenery | Verified | 21532 crossLook → 24011 secCrossBuild | Prior S0 persistence | Saved finds feed scenery generation. |
| 15.34 | Visible evolution across runs | Verified | 21519 variants, 24011 secCrossBuild | Prior S0 persistence | Next run rebuilds changed scenery. Visual readability untested. |
| 16.03 | Recurring NPC progression | Verified | 23307 meet, 24897 pfHubTick | Prior S0 personnel + persistence | Custodian choice and stage survive into later visits. |
| 16.10 | Compatible replacement counts once | Verified | 24776 pfPickStandIn → 24786 pfStandIn | Prior S0 batch3 + personnel | Avoids scheduled opponents where possible and credits actual stand-in once. |
| 16.14 | Exclusive Power support | Partial | 23378 EXCLUSIVE → 23400 grantable → 24848 pfGrant | Prior S0 personnel | Pending records only. No usable effect or live grant. Design open. |
| 16.15 | Exclusive Charm support | Partial | 23378 EXCLUSIVE → 23400 grantable → 24848 pfGrant | Prior S0 personnel | Pending records only. No usable effect or live grant. Design open. |
| 16.17 | Permanent discoveries | Verified | 24848 pfGrant → 25215 mergeSave | Prior S0 persistence + profile-merge | Permanent finds survive local reload and legacy merge. |
| 16.22 | Crossroads entry | Verified | 24867 pfCrossBuild → 24881 pfNetDesk | Prior S0 batch3 | Personal File opens and closes at shared hub without stopping partner. |
| 16.24 | Performance Reviews section | Verified | 24987 pfReviews → 24995 pfSections | Prior S0 batch3 + durable-rewards | Review section reads saved outcomes. |
| 16.27 | Management Directory | Verified | 24995 pfSections, 22282 riskBeat | Prior S0 batch3 + personnel | Directory reads actual opponents, including stand-in. |
| 16.42 | Management accomplishments | Verified | 24580 pfStats → 23433 award, 22282 riskBeat | Prior S0 personnel + durable-rewards | Actual defeat feeds accomplishments. See Y2 for a recovery exception. |
| 16.46 | Competitive accomplishments | Incorrect | 24959–77 pfPvpApply/pfMatch, personnel.js 87–113 and 129–130 | S followup-defects + B+ 402 and B+ Y6 | 401 boundary fixed. After profile history eviction and reload an old credit can count again. |
| 16.47 | Content rewards by accomplishment | Verified | 23433 award → 24848 pfGrant | Prior S0 personnel + persistence | Earned content flows from accomplishments. Pending exclusives scored separately. |
| 16.53 | Linked clues across runs | Verified | 23456 clueFind → 24995 pfSections | Prior S0 personnel + persistence | Clue chain survives reload and later discoveries. |
| 17.04 | Authoritative payment and offer identities | Partial | 33076 svcCmd → 33098 svShop | Prior S0 coop-services-online B0 | Owner and offer validated on simulated link. Earlier browser support reported in Task 18 row 17.04. Public two-device purchase pending. |
| 17.06 | Personal profile isolation | Partial | 24881 pfNetDesk, 25215 mergeSave | Prior S0 coop-services-online B0 | Separate progress in simulation and earlier browser cases 03.22–23. Two physical profiles pending. |
| 17.07 | Shared consequence votes | Partial | 34585 rsBallotOn, 23673 voteStep, 23928 secReveal | Prior S0 coop-services-online | Restructuring votes work. Dial bypass remains undecided. |
| 17.08 | Shared risk votes | Partial | 22261 riskShare → 23673 voteStep | Prior S0 risk + door-votes-online B0 | Simulated votes and prior browser 08.07. Two-device risk choice pending. |
| 17.10 | Stable unlock and event outcomes | Partial | 23881 secShared, 25215 mergeSave | Prior S0 coop-services-online + profile-merge | Simulated event agreement. Mixed-unlock devices pending. |
| 17.11 | Mixed-progression access policy | Partial | 23881 secShared, 24881 pfNetDesk | Prior S0 coop-services | Shared availability and personal records separated. Mixed-device gate pending. |
| 17.12 | Refresh restores live campaign seed and position | Partial | 34947 runCkptOn, 34987 runResume, 30660 rbCatchUp | Prior S0 run-resume, B rejoin | Solo map and reported co-op guest resume. Host and competitive refresh scope remains open. |
| 17.13 | Recover pending offers and obligations | Partial | 34948 runSnap, 34987 runResume, 30660 rbCatchUp | Prior S0 run-resume, map-debt, B+ rejoin | Solo pending state and a scripted guest shop replay. Broader shared obligations unresolved. |
| 17.14 | Separate persistent discovery history | Verified | 25215 mergeSave, 24881 pfNetDesk | Prior S0 profile-merge + coop-services-online | Each client retains its own discovery record in simulation. Production account conflict still untested. |
| 17.22 | New service UI and return paths | Partial | 33076 svcCmd, 33098 svShop, 24881 pfNetDesk | Prior S0 coop-services-online + batch3 | Service return and local overlay exercised. Two-device touch and focus pending. |
