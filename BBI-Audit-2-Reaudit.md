# BBI Audit 2 · Independent re-audit

19 December 2026 · [main at c02c970e606b348e38a1bed3a053eef9861893a4](https://github.com/Skuhm/Baird-Bash-Inc./tree/c02c970e606b348e38a1bed3a053eef9861893a4) · **Hold Testing 1**

| Scope | Verified | Partial | Missing | Incorrect |
|---|---:|---:|---:|---:|
| 106 remediation items | 76 (71.7%) | 23 | 2 | 5 |
| Task 01 · 1 | 0 | 1 | 0 | 0 |
| Task 02 · 4 | 3 | 0 | 0 | 1 |
| Task 03 · 17 | 14 | 2 | 1 | 0 |
| Task 04 · 3 | 3 | 0 | 0 | 0 |
| Task 05 · 5 | 5 | 0 | 0 | 0 |
| Task 06 · 19 | 18 | 1 | 0 | 0 |
| Task 07 · 6 | 2 | 1 | 0 | 3 |
| Task 08 · 1 | 1 | 0 | 0 | 0 |
| Task 10 · 5 | 1 | 3 | 1 | 0 |
| Task 11 · 3 | 2 | 1 | 0 | 0 |
| Task 12 · 4 | 3 | 1 | 0 | 0 |
| Task 13 · 3 | 3 | 0 | 0 | 0 |
| Task 14 · 4 | 3 | 1 | 0 | 0 |
| Task 15 · 9 | 8 | 1 | 0 | 0 |
| Task 16 · 12 | 9 | 2 | 0 | 1 |
| Task 17 · 10 | 1 | 9 | 0 | 0 |

Only verified rows earn credit. The difference from the reported 83/106 is seven fewer verified items. The two current Audit 2 documents still identify ef05c3c as their baseline. [The subsequent repair narrative](BBI-Remediation-After-Task-17.md) describes changes without a frozen 83-ID acceptance list. The difference in counts cannot establish exactly which seven were previously credited. These 106 are a repair cohort within the older 567-row inventory. Do not add the Runtime 50 or Task 18 totals to this score.

## Findings by severity and repair order

Severity reflects possible impact. The injected boundaries below demonstrate specific failure modes, without estimating how often players encounter them.

1. **High · 07.41 · A boss payout can persist without the defeat.** The area completion call at index.html L19790 reaches wkAreaWin L25502–05. Its solo event flushes before riskBeat L22209 queues the defeat. Failing only the second write left +30 shards, an empty beat list and a pending main:swarm record. The passing tests/durable-p09.cjs L20–26 stages the batch before flushing. It misses actual producer order. Stage all encounter effects before writing. Check failure at each write, close, reload and retry with one reward and one defeat.
2. **High · 07.42 · Unpaid work can be marked done.** wkFlush L25209–13 drops a pending event after more than 40 failures. After 41 failed flushes then storage recovery the probe showed zero gain, no pending event, a done flag and no saved key. wkPendList L25243–55 also kept just 64 of 65 events. Preserve unpaid obligations durably, distinguish invalid events from storage failures and test recovery across suspension with a backlog.
3. **High · 07.43 / 18.07 · Old victories count twice.** metaRunEnd L25355 uses CampaignMap.recordEnd L20978–85. After 65 distinct wins, replaying r0 advanced wins to 66 and returned counted=true. Workshop retirement at L25262 addresses another ledger. Retain a durable rejection rule for previously counted runs and test reload, both merge orders and old replays. The probe used the live rule directly. It did not demonstrate a natural replay in the UI.
4. **Medium · 02.32 · Status effects vanish on transfer.** MULTIPLAYER.md L52 requires one traveling copy including status effects. HERO_ST L24238 is skipped on export and deleted on import at L31167–85. tests/rival-hits.cjs explicitly passes when statuses and owners never cross. Resolve the conflict against the approved rule, preserving durations and attribution through departure and return unless an exception is approved. Test a ticking effect with a changed seat slot.
5. **Medium · 16.46 · Pending competitive wins can disappear.** pfMatch and pfPvpList L24838–53 keep the last 32 pending credits. With no intervening campaign save, 33 distinct wins in memory restored as 32 on a blank profile. The match-ID collision fix works for short sequences. Preserve outstanding credit until acknowledged. Repeat with duplicate delivery before and after reload.

**Coverage gap · 07.90.** Arena arTryClaims and arBossDown L32391–32444 build lists and arPicks calls showPick directly. The Duo rotation updates are in the ordinary and reroll paths L33466 and L33601. Check a genuinely eligible Arena hand before declaring a player-visible repeat. The original unseen-shop-card problem has a passing regression. This is a static concern, not a reproduced Arena defect.

## Known blockers outside the 106

- **17.16 and 07.113 remain open.** The earlier f927f49 browser report found refusal to rejoin and could not exercise the stale command. The later reported Chromium result after c37dd08 is replay, drift and repeated “Catching up” without returning control. At L30370–30486 rbRejoinStart, rbRejoin and rbCatchUp exist. My tests/coop-rejoin.cjs run passed 28/29 initially and 29/29 alone. My two-Chromium loopback attempt stalled at initial guest acceptance before refresh. I did not independently reach the reported loop. Require restored hero input, continued agreement and exactly one shop debit after replaying the same command ID. Test short loss, 12-second loss and reload separately. Keep the in-progress fix uncredited.
- **02.40 remains open.** mwArrive L31324 sets mpIg. Independent tests/rt/a-allegiance.cjs produced 38 passes and two failures. In Barrage Hall an Overtime visitor lost 34 HP to two shots. In Trap Vault a Visitor Pass holder lost 39 HP to two shots. Both were targeted in 0 of 10 samples. Target filtering and projectile immunity are distinct. Do not infer all four combinations failed or mandate immunity before the decision.
- **Device gate.** On two physical devices and the deployed relay, check 17.04 duplicate purchase and offer identity, 17.06 distinct profiles, 17.08 divergent risk votes, 17.10 mixed unlock outcomes, 17.11 opposite host progression and 17.22 service exit and focus. Also check 17.15 real internet and fallback, 17.17 drift, 17.23 phone layout and frame pacing, 17.24 touch and camera recovery. Test real account save, offline conflict and reload on disposable accounts only. No physical-device, production-account or human play claim is made here.

## Decisions still with the owner

1. Scope of co-op and PvP resume after refresh, separate from continuity for a disconnected seat.
2. Promotion ranks toward CEO and how species and job apply to the player hero.
3. Alternative corporate Director roster.
4. Which properties Refinement may change.
5. Which opponents receive Performance Reviews.
6. Whether a shared dial solution needs a vote.
7. Effects for Forged Badge and Audit Trail.
8. Whether campaign PvP fills seats with bots.
9. Whether non-targeted visitors take stray monster shots.

Unrestricted 6, Earn on Hit 6 and checkpoint duration 90 seconds remain provisional (index.html L7611 and L31152). 03.40 scores the stated nonlethal return and winner pick only. No timer value is approved here. Missing identifies absence, including undecided content, without authorizing design work.

## Independent checks and evidence key

- **C** means code inspection only. **S** means code plus a passing simulated test for the described scope, sometimes only a component of it. **Every S without B* is flagged as simulation-only test support in this review.** A green suite does not certify everything in its row. **B*** adds earlier local automated browser evidence for a related case, not a physical-device pass. **!** marks a counterexample from the numbered findings above. No 106-row verdict relies on human play. Verified refers to the stated implementation, not runtime certification.
- References are line numbers in the [pinned index.html](https://github.com/Skuhm/Baird-Bash-Inc./blob/c02c970e606b348e38a1bed3a053eef9861893a4/index.html). Suite names expand to tests/NAME.cjs except root NAME.test.cjs. The wording is copied from the [106-item queue](BBI-Audit-2-Remediation.md). Of 76 verified rows, 75 have simulated support here and 06.08 has code evidence only. Scope includes code connections and simulated outcomes. A label such as “partial” can indicate unresolved policy or missing evidence.
- Independently ran node --test on the root *.test.cjs suites, 163/163 passed. Of 28 targeted tests/*.cjs suites, 26 passed initially. coop-services-online failed 3 of 25 checks during the injected mimic case (tests/coop-services-online.cjs L168–181) and coop-rejoin missed the third-client absence assertion. Both passed alone, 25/25 and 29/29. Preserve both first results as intermittent failures. No cause assigned.
- Ran tests/rt/a-paths.cjs against index.html with 60 seeds per count. All 13 checks passed on 1,560 maps, 2,363,958 ordinary paths, 2,657,195 including secrets, 4,680 rules walks and 6,000 loss cases. Exhaustive within sampled graphs only. Separately, local headless Chromium 131 tests/rt/c-personnel.cjs passed 16/16 fixture checks for 16.34 outside this inventory. It tests File presentation. No natural campaign clear was attempted.

## 106-item matrix

| ID | Original requirement | Verdict | index.html trace | Evidence | Scope or gap |
|---|---|---|---|---|---|
| 01.11 | Full build interactions against rival heroes | Partial | 24196 vsHit → 7880 strike → 24243 pvpHurt, 24268 pvpStatusTick | S rival-hits | Defense, mark, echo, chill, burn and team filtering exercised. Full build coverage remains unproved. |
| 02.28 | Shared-home ticket ownership | Verified | 31231 mwGiveBack, 31242 mwCmd | S invasions | Loan required. Refusal returns the ticket to its owner. |
| 02.30 | Any teammate can depart | Verified | 31242 mwCmd → 31301 mwArrive | S invasions | Either seat can travel while the other keeps the home running. |
| 02.32 | One traveling wallet and combat state | Incorrect | 31167–85 MW_SKIP, mwBlob, mwPut | S batch3 + rival-hits | Wallet, build and counters travel. HERO_ST is stripped, contrary to MULTIPLAYER.md L52. |
| 02.42 | Stable first-contact ownership across visitor changes | Verified | 7732 seatBit | S batch3 | Marks follow the seat through slot changes. |
| 03.09 | Personal recovery spending in rival worlds | Verified | 34509–35 healMates, healBook, buyHeal | S economy-p1 | Competitive price ladder follows its owner through arrivals and departures. Ally healing remains separate from rival spending. |
| 03.19 | Accurate campaign description | Verified | 843 Friends panel | S pvp-settings | Copy distinguishes separate runs from shared PvPvE. |
| 03.20 | Strict two-versus-two roster | Verified | 33169 mwNeed | S pvp-settings | Teams requires four seats. |
| 03.27 | Campaign balanced preset | Verified | 33151 mwSetBtns → 30916 packet → 31842–54 mwBuild, 7612 pwCap | S pvp-settings | One rank per power, further rewards offer alternatives. |
| 03.28 | Campaign unrestricted stacking | Partial | 7612–26 pwCap | S pvp-settings | Ranked powers extend to a provisional minimum cap of six. Single ranks stay single. |
| 03.29 | Campaign base kits | Verified | 7612–26 pwCap, 31842–54 mwBuild | S pvp-settings | Cards and effects suppressed. |
| 03.30 | Campaign Choose option | Verified | 33573–76 pickList | S pvp-settings | All eligible powers offered. |
| 03.31 | Campaign Random option | Verified | 33454–66 openNextPick | S pvp-settings | One eligible grant without a picker. |
| 03.32 | Campaign Earn on Hit option | Partial | 24218–25, 24260 hit path, 33454 openNextPick | S pvp-settings | Rival hits grant ranks. Normal rewards convert to gold. Six grants remains provisional. |
| 03.33 | Campaign PvP bot fill | Missing | 33151–95 mwSetBtns, mwNeed, mwRules | C | No campaign opponent fill option. Quick versus bots do not qualify. Policy open. |
| 03.34 | Host Workshop opt-out in campaign PvP | Verified | 30916–17 start packet | S pvp-settings | Off clears host and guest ranks. |
| 03.35 | Effective rules before play | Verified | 33175–95 mwRules | S pvp-settings | Lobby presents effective settings before launch. |
| 03.36 | Waiting and forfeit explanation | Verified | 33175–95 mwRules | S pvp-settings | Wait and forfeit terms visible. |
| 03.39 | Intermittent host trial setting | Verified | 31548 mwZone → 31566 mwCheckpoint | S pvp-settings | Schedule holds cleared sides until the others arrive. |
| 03.40 | Nonlethal checkpoint return and normal winner pick | Verified | 24227 mwCpKo → 31600 mwCpPost → 31629 mwCpHome | S pvp-settings | Knockout preserves players, home health restored, winner alone picks. Round timer provisional. |
| 03.41 | Approximate rival progress | Verified | 31721 mwHud | S pvp-settings | Bar identifies completed zones and waiting sides. |
| 03.42 | Equal application of host Workshop bonuses | Verified | 30917 packet, 31842–54 mwBuild | S pvp-settings | Shared starting bonuses, separate revive use. |
| 04.17 | Single last-killer award | Verified | 32434 arBossDown | S batch3 + arena | Landed blow sets credit. Eliminated killer receives no pick. |
| 04.18 | Elimination and last survivor | Verified | 32456 arUpdate | S arena | Elimination and immediate survivor result agree across simulated clients. |
| 04.29 | Short hands and rejected milestone claims | Verified | 32391–32433 arTryClaims → arPicks | S arena + batch3 | Pads only rule data, pays eight for empty, records rejection and removes the claim. |
| 05.01 | Separate 3–5 room stretches | Verified | 20291 generate → 20912 toRoute → 20060 stopLoad | S world-route.test + map-progression | Assignment length constrained to three through five combat rooms. |
| 05.02 | Standalone merchant stops | Verified | 20291 generate → 20912 toRoute → 20060 stopLoad | S world-route.test + map-progression | Merchant routed as its own stop. |
| 05.03 | Standalone minis | Verified | 20291 generate → 20912 toRoute → 20060 stopLoad | S world-route.test + map-progression | Manager dispatched as a separate encounter. |
| 05.04 | Standalone main bosses | Verified | 20291 generate → 20912 toRoute → 20060 stopLoad | S world-route.test + map-progression | Director dispatched independently of the stretch. |
| 05.05 | Independent opponent draw | Verified | 20291 generate → 20912 toRoute → 20060 stopLoad | S world-route.test + map-progression | Opponent drawn separately from the prior profession. |
| 06.01 | Default seeded routing | Verified | 23627 mapWanted, 23639 mapPref, 30902 rbRouteMap | S route-modes | Seeded map default with classic preference and host selection. |
| 06.02 | Frozen starting bracket | Verified | 20228 bracketFor → 20291 generate | S rt/a-paths | Later victory changes leave the active bracket intact. |
| 06.03 | Two to five ordinary lanes | Verified | 20291 generate → 20454 validate → 20785 choices → 20912 toRoute | S rt/a-paths | Walker checks ordinary widths. |
| 06.04 | Three start exits | Verified | 20291 generate → 20454 validate → 20785 choices → 20912 toRoute | S rt/a-paths | Three onward edges at this stage, excluding terminal Chief. |
| 06.05 | Three exits per mini | Verified | 20291 generate → 20454 validate → 20785 choices → 20912 toRoute | S rt/a-paths | Three onward edges at this stage, excluding terminal Chief. |
| 06.06 | Three exits per main | Verified | 20291 generate → 20454 validate → 20785 choices → 20912 toRoute | S rt/a-paths | Three onward edges at this stage, excluding terminal Chief. |
| 06.07 | Chairman convergence | Verified | 20291 generate → 20454 validate → 20785 choices → 20912 toRoute | S rt/a-paths | Ordinary routes terminate at the Chairman. |
| 06.08 | Pause map and M shortcut | Verified | 35493 KeyM, 23714 mapDraw | C | Pause map and keyboard handler present. No physical input check. |
| 06.09 | 0–1 wins · 3 Assignments, 2 Managers, 2 Directors, 1 Chief | Verified | 20291 generate → 20454 validate → 20785 choices → 20912 toRoute | S rt/a-paths | Counts matched on sampled ordinary paths at both thresholds. Authorised shortcuts evaluated separately. |
| 06.10 | 2–3 wins · 4 Assignments, 3 Managers, 2 Directors, 1 Chief | Verified | 20291 generate → 20454 validate → 20785 choices → 20912 toRoute | S rt/a-paths | Counts matched on sampled ordinary paths at both thresholds. Authorised shortcuts evaluated separately. |
| 06.11 | 4–5 wins · 5 Assignments, 3 Managers, 3 Directors, 1 Chief | Verified | 20291 generate → 20454 validate → 20785 choices → 20912 toRoute | S rt/a-paths | Counts matched on sampled ordinary paths at both thresholds. Authorised shortcuts evaluated separately. |
| 06.12 | 6–7 wins · 6 Assignments, 4 Managers, 3 Directors, 1 Chief | Verified | 20291 generate → 20454 validate → 20785 choices → 20912 toRoute | S rt/a-paths | Counts matched on sampled ordinary paths at both thresholds. Authorised shortcuts evaluated separately. |
| 06.13 | 8–9 wins · 7 Assignments, 4 Managers, 4 Directors, 1 Chief | Verified | 20291 generate → 20454 validate → 20785 choices → 20912 toRoute | S rt/a-paths | Counts matched on sampled ordinary paths at both thresholds. Authorised shortcuts evaluated separately. |
| 06.14 | 10+ wins · 8 Assignments, 5 Managers, 4 Directors, 1 Chief | Verified | 20291 generate → 20454 validate → 20785 choices → 20912 toRoute | S rt/a-paths | Counts matched on sampled ordinary paths at both thresholds. Authorised shortcuts evaluated separately. |
| 06.15 | Reproducible node content | Partial | 20912 toRoute, 23680 mapStockSeed, 34137 rndSeed | S world-route.test | Seeds propagate. Initial merchant seeding explicitly excludes co-op and WKNET. No proof of equivalent content across all routes. |
| 06.16 | Distinct usable preparation alternatives | Verified | 20291 generate, 20454 validate | S world-route.test L124 + rt/a-paths | Preparation alternatives differentiated. Walker distinguishes usable paths. |
| 06.20 | Map save and resume | Verified | 34717–57 runCkptOn, runSave, runLoad, runResume | S run-resume | Solo map checkpoint restores route and build. Shared refresh scored under 17.12. |
| 06.21 | Map reward debt and claim API | Verified | 25197–203 mapOwe, mapPay | S map-debt | Failed save leaves solo debt, refresh claims once. No shared map ledger. |
| 06.22 | Stale choice rejection | Verified | 20974 offer → 23654 mapEnter | S revision | Checks revision, position and layout. |
| 07.106 | Duo seen state only for real offers | Verified | 33402 duoSeenMark, 33466 openNextPick, 33601 rerollPick | S batch3 | Cut and preview lists no longer mark seen. Positive marking tested on ordinary hands. |
| 07.41 | Atomic encounter settlement | Incorrect | 25502–05 wkAreaWin → 22209 riskBeat, 25183 wkEvent | S durable-p09 !1 | Actual producer makes two writes. Failure of the second splits payout from defeat. |
| 07.42 | Write failure retry through suspension | Incorrect | 25205–55 wkFlush, wkPendList | S durable-p09 !2 | Retry exhaustion discards unsettled credit. Suspension list also truncates. |
| 07.43 | Run end idempotence beyond retained history | Incorrect | 25355 metaRunEnd → 20978–85 recordEnd | S durable-p09 !3 | Retired Workshop keys do not protect the separate campaign victory history. |
| 07.89 | Personal combat counters | Verified | 19639 BKEYS, 31169 mwBlob | S batch3 | Chain, Soak and Adrenaline remain personal and travel. |
| 07.90 | Acquisition history reflects presented offers | Partial | 27010, 33660 → 33749 histPick, 32419 arPicks | S batch3 | Ordinary choices record displayed hands. Arena dispatch bypasses ordinary Duo marking. See coverage gap below. |
| 08.06 | Revision-bound vote and one transition | Verified | 23663 voteRev, 23565 voteStep, 34425 routeReoffer | S revision + door-votes-online | Layout change invalidates prior ballot. One resolution advances simulated clients. |
| 10.07 | Ordinary and yōkai employee identities | Partial | 20207 identity, 21437 rescue, 24887 pfSections | S persistence | Employee metadata survives reload. Full ordinary and yōkai roster presentation unresolved. |
| 10.08 | Independent species, job and seniority | Partial | 20207 identity → 21437 rescue | S persistence | Species and job separate on rescue. Independent seniority is not carried through that flow. |
| 10.09 | Promotion progression toward CEO | Partial | 20202 career → 24871 pfSections | S world-route.test | Bracket progress visible. Promotion ladder undecided. |
| 10.28 | No repeated same-tier opponent | Verified | 20291 generate → 20454 validate | S world-route.test | Same-tier duplicates checked on the generated route. Stand-ins reviewed separately. |
| 10.32 | Alternative corporate Directors | Missing | 20291 generate, 20454 validate | C | No selectable live corporate alternatives. Fixture data alone. Content decision open. |
| 11.24 | Personal merchant ownership | Verified | 21628 reserve, 32868 svShop → 34663 buy | S services + coop-services + economy-p1 | Buyer owns the reservation and spend. Removed future shops release reservations. |
| 11.30 | Saved history | Partial | 33749 histPick, 34718 runSnap | S run-resume | Solo snapshot includes history. Shared refresh policy unresolved. |
| 11.39 | Prevent resale and repeat value | Verified | 21725 reclaim, 21753 rebuildCheck, 34572 sellValue | S services | Reclaim and rebuild filter spent value and block repeated sale credit. |
| 12.11 | Refine chosen property | Partial | 22526 rndApply → 34203 rndDo | S rnd-lounge | Power level only. Property set undecided. |
| 12.13 | Preserve caps and trigger limits | Verified | 22421 legal → 22526 rndApply | S rnd-limits | Rejects invalid changes across sampled capped builds. |
| 12.25 | Revalidate paths and counts | Verified | 34335 loungeRestructure → 34443 routeApply | S revision | Invalid path mutation rejected without spending privilege. |
| 12.26 | Revalidate pending events, secret links and votes | Verified | 34443 routeApply, 34469 routeRestore, 35019 mysGuard | S revision + mystery | Guard pending resolutions, validate route and secret anchors, restore state on rejected change and replace old ballot. |
| 13.18 | Persistent discovery or unlock | Verified | 22675 mergeProf, 34855 mysSaveProf → 25088 mergeSave | S persistence + profile-merge | Discovery survives reload and legacy profile merge in local storage. |
| 13.22 | Exactly-once resolution | Verified | 22923 choose → 22940 settleFx → 34955 mysDo | S mystery | Choice and effects keyed to resolution. Repeat consumption rejected. |
| 13.24 | Return committed equipment | Verified | 34897 mysGive, 34572 sellValue | S mystery | Restores commitment or converts blocked return to bounded value once. |
| 14.11 | Ordinary opponent defeat gate | Verified | 22200 riskStopDoors, 22209 riskBeat, 23875 secSideDoor | S risk + batch3 | Defeat record gates Review, including side entrance. |
| 14.12 | Review preview and opt-in | Verified | 22200 riskStopDoors, 23875 secSideDoor | S batch3 | Preview appears beside ordinary option. Review door opts in. |
| 14.16 | Changed mechanics by opponent | Partial | 22008 REVIEWS, 22209 riskBeat | S risk | Three live variants. Target list undecided. No assumption all opponents require one. |
| 14.22 | Exactly-once compensation | Verified | 22209–20 riskBeat → payOnce | S risk + durable-rewards | Run and stop key guards Review gold. Separate durable record failure covered by 07.41. |
| 15.06 | Discovery retained on failure | Verified | 23814 secReveal → 21392 discover | S persistence | Discovery retained after loss and reload. |
| 15.16 | Detour with intended return | Verified | 21352 exitsFrom → 23814 secReveal | S secrets + rt/a-paths | Detour reconnects through allowed edges. |
| 15.17 | Hidden Replacement with equivalent duties | Partial | 23814–19 secReveal, 34355 rsBallotOn | S secrets | Replacement leaves duties intact. Shared dial acts immediately pending vote decision. |
| 15.19 | No skipped payout | Verified | 21363 milestone → 24084 secMiles | S secrets + rt/a-paths | Skipped Assignment pays nothing. |
| 15.20 | No skipped progression | Verified | 21363 milestone → 24084 secMiles | S secrets + rt/a-paths | Shortcut records bypass separately from completion. |
| 15.21 | No skipped Wager | Verified | 24084 secMiles, 22222 wgCtx | S secrets | Skipped room does not enter Wager setup. |
| 15.31 | Persistent environmental accomplishments | Verified | 21392 discover → 21460 crossLook → 23897 secCrossBuild | S persistence | Repairs and rescues survive reload. |
| 15.33 | Persistent discoveries in scenery | Verified | 21460 crossLook → 23897 secCrossBuild | S persistence | Saved finds feed scenery generation. |
| 15.34 | Visible evolution across runs | Verified | 21447 variants, 23897 secCrossBuild | S persistence | Next run rebuilds changed scenery. Visual readability untested. |
| 16.03 | Recurring NPC progression | Verified | 23200 meet, 24781 pfHubTick | S personnel + persistence | Custodian choice and stage survive into later visits. |
| 16.10 | Compatible replacement counts once | Verified | 24660 pfPickStandIn → 24670 pfStandIn | S batch3 + personnel | Avoids scheduled opponents where possible and credits actual stand-in once. |
| 16.14 | Exclusive Power support | Partial | 23271 EXCLUSIVE → 23293 grantable → 24732 pfGrant | S personnel | Pending records only. No usable effect or live grant. Design open. |
| 16.15 | Exclusive Charm support | Partial | 23271 EXCLUSIVE → 23293 grantable → 24732 pfGrant | S personnel | Pending records only. No usable effect or live grant. Design open. |
| 16.17 | Permanent discoveries | Verified | 24732 pfGrant → 25088 mergeSave | S persistence + profile-merge | Permanent finds survive local reload and legacy merge. |
| 16.22 | Crossroads entry | Verified | 24751 pfCrossBuild → 24765 pfNetDesk | S batch3 | Personal File opens and closes at shared hub without stopping partner. |
| 16.24 | Performance Reviews section | Verified | 24863 pfReviews → 24871 pfSections | S batch3 + durable-rewards | Review section reads saved outcomes. |
| 16.27 | Management Directory | Verified | 24871 pfSections, 22209 riskBeat | S batch3 + personnel | Directory reads actual opponents, including stand-in. |
| 16.42 | Management accomplishments | Verified | 24464 pfStats → 23326 award, 22209 riskBeat | S personnel + durable-rewards | Recorded management defeats feed accomplishments. Save interruption caveat in 07.41. |
| 16.46 | Competitive accomplishments | Incorrect | 24838–53 pfPvpList, pfMatch, pfPvpApply | S pvp-credit !5 | Distinct match IDs fix same-second collision. Unsaved win 33 can evict win 1 before reload. |
| 16.47 | Content rewards by accomplishment | Verified | 23326 award → 24732 pfGrant | S personnel + persistence | Earned content flows from accomplishments. Pending exclusives scored separately. |
| 16.53 | Linked clues across runs | Verified | 23349 clueFind → 24871 pfSections | S personnel + persistence | Clue chain survives reload and later discoveries. |
| 17.04 | Authoritative payment and offer identities | Partial | 32846 svcCmd → 32868 svShop | S coop-services-online B* | Owner and offer validated on simulated link. Earlier browser support reported in Task 18 row 17.04. Public two-device purchase pending. |
| 17.06 | Personal profile isolation | Partial | 24765 pfNetDesk, 25088 mergeSave | S coop-services-online B* | Separate progress in simulation and earlier browser cases 03.22–23. Two physical profiles pending. |
| 17.07 | Shared consequence votes | Partial | 34355 rsBallotOn, 23565 voteStep, 23814 secReveal | S coop-services-online | Restructuring votes work. Dial bypass remains undecided. |
| 17.08 | Shared risk votes | Partial | 22188 riskShare → 23565 voteStep | S risk + door-votes-online B* | Simulated votes and prior browser 08.07. Two-device risk choice pending. |
| 17.10 | Stable unlock and event outcomes | Partial | 23767 secShared, 25088 mergeSave | S coop-services-online + profile-merge | Simulated event agreement. Mixed-unlock devices pending. |
| 17.11 | Mixed-progression access policy | Partial | 23767 secShared, 24765 pfNetDesk | S coop-services | Shared availability and personal records separated. Mixed-device gate pending. |
| 17.12 | Refresh restores live campaign seed and position | Partial | 34717 runCkptOn → 34757 runResume | S run-resume | Solo map resumes. Shared/PvP refresh scope open. Live co-op rejoin fails separately. |
| 17.13 | Recover pending offers and obligations | Partial | 34718 runSnap → 34757 runResume | S run-resume + map-debt | Solo pending state covered. No shared recovery sign-off. |
| 17.14 | Separate persistent discovery history | Verified | 25088 mergeSave, 24765 pfNetDesk | S profile-merge + coop-services-online | Each client retains its own discovery record in simulation. Production account conflict still untested. |
| 17.22 | New service UI and return paths | Partial | 32846 svcCmd, 32868 svShop, 24765 pfNetDesk | S coop-services-online + batch3 | Service return and local overlay exercised. Two-device touch and focus pending. |

## Task 18 and Runtime 50 reconciliation

[Task 18](BBI-Planning-3-Audit.md) was published at ae07647 against b632397. Recounting the 271 rows gives 231 pass, 2 earlier local-browser passes, 20 partial, 4 untested and 14 decision-open. Zero labeled failures is accurate for that classification. It cannot establish zero defects. Of the 50 IDs shared with the remediation queue, 31 were called pass and 19 partial. Here 30 are verified, 16.46 is incorrect, 10.32 is missing from live play and the other 18 remain partial. The twentieth Task 18 partial is 17.16 outside the 106. This review does not reissue verdicts for all 221 non-overlapping IDs.

[Runtime 50](BBI-Runtime-50-Results.md) at c02c970 recounts to 43 passes, two assisted (09.05 and 09.06), two failures (02.40 and 17.16) and three inconclusive (07.93 natural exhaustion, 07.113 stale shop request after refresh, 09.04 Charm and Duo regression). The 50 IDs have **zero direct overlap** with the 106. Twelve were no-browser checks, 14 single-browser and 24 multi-browser. Their recorded builds cc07a9a, c6fa67f, f927f49 and b632397 predate the rejoin repair. The report commit date does not upgrade their evidence. The external raw evidence directory was unavailable for independent inspection.

**Public identity.** I downloaded the [public page](https://skuhm.github.io/Baird-Bash-Inc./) and compared it with the pinned index.html. Both SHA-256 digests were `0d4dff7034837f25a5a8d15d6f26290dbcb2af9bc96cfd8456c3d503e9600f9c`, different from Task 18's b632397 digest. This establishes matching HTML at collection time only. It does not identify a unique deployment commit, check every dependency, exercise a public join or certify a later fix.

| Check | Task 18 wording | Reported | Independent assessment |
|---|---|---|---|
| 18.01 | Run all existing regression suites, including Tasks 1–9 | partial | Partial. Targeted rerun only. Earlier quick Online and co-op browser failures still need current results. |
| 18.02 | Both sides of each bracket threshold | pass | Verified in sampled rules. Boundary counts and frozen bracket passed. |
| 18.03 | Ordinary paths | pass | Verified on sampled maps. See walker totals. |
| 18.04 | Secret exceptions | pass | Verified on sampled overlays with counted skips and separate loss checks. |
| 18.05 | Locked and unlocked profiles | pass | Verified for sampled locked and earned profiles in rnd-lounge, secrets and personnel. |
| 18.06 | Reseeding | pass | Verified for graph generation. See 06.15 for the separate content question. |
| 18.07 | Victory deduplication | pass | Incorrect beyond retained history. See 07.43. |
| 18.08 | Disconnected clients | partial | Partial. Simulated retries do not resolve the Chromium failure. |
| 18.09 | Corrupted or missing optional history | pass | Verified for the damaged and missing fixtures in run-resume and profile-merge. Account behavior pending. |
| 18.10 | Graph invariants across seeds with a path-state validator; sampled versus exhaustive | pass | Verified. Walker checks every path per sampled graph and executes a smaller subset. |
| 18.11 | Complete a short and a maximum-length campaign | partial | Partial. Earlier 24 assisted wins include zero clean clears. Test ended the last fight. |
| 18.12 | At least one real playable path for each new mechanic | pass | Partial. Fixture placement and injected state cannot establish natural access for every mechanic. |
| 18.13 | Seeds, steps, expected and observed, changed files, commands, commit IDs, pending content | pass | Partial. Commands and seeds documented. External raw evidence unavailable here. |
| 18.14 | Separate fixtures, automated tests, manual local play and public gameplay | pass | Verified as a reporting distinction. No manual or public gameplay credited. |
| 18.15 | Check the deployed build against the pushed revision | partial | Partial. Current public HTML matches. Historical workflow evidence covers a different build. |
| 18.16 | Repeat a real guest join and shared choice on the public build | untested | Missing evidence. Require a public guest and shared choice. |
| 18.17 | Record build identity and public results | partial | Partial. Identity established to HTML scope. No public play result. |
| 18.18 | Time to first synergy and Duo, fight duration, healing, damage, shards per minute, without rebalancing | pass (assisted bot) | Assisted measurements only. Forced finishes and healing preclude natural balance conclusions. |
| 18.19 | Commit this report with a requirement-by-requirement table, distinguishing integrated, deployed and independently audited | pass | Verified as a committed evidence table. Superseded for the overlapping rows above. |

## Reproduce the counterexamples

Use a disposable checkout of the pinned revision. Save this excerpt beside index.html as a scratch .cjs file with the same dependencies as tests/durable-p09.cjs. It runs in an isolated jsdom page with animation scheduling disabled. It injects storage failures and state directly. The five output groups exercise the production functions, with two boundary probes for 07.42. The final group concerns finding 5.

```js
"use strict";
const fs = require("fs"), path = require("path");
const { makePage, sleep } = require("./tests/net-lab.cjs");
const file = process.argv[2] || path.join(__dirname, "index.html");
const html = fs.readFileSync(file, "utf8").replace("requestAnimationFrame(frame);\n\n/* ================= TEST HOOK", "/* ================= TEST HOOK");
(async () => {
  const p = await makePage(file, "p09", { html });
  await sleep(200);
  const J = (body) => JSON.parse(p.ev("JSON.stringify((() => { " + body + " })())"));
console.log(J(`startGame(1);while(g.ui==='pick')choose(0);
g.area='swarm';g.roomN=4; g.wkEv=[];const old=saveMeta, writes=[];
saveMeta=function(){writes.push(META.wk.sk.slice(-2)); if(writes.length===2)return false;return old()};
let prev=META.shards;wkAreaWin(false,true,false);saveMeta=old;
return {writes,shards:META.shards-prev,beat:META.risk.beat,waiting:wkPendList().map(e=>e.k)}`));
console.log(J(`let d={}; for(let i=0;i<65;i++)d=CampaignMap.recordEnd(d,{runId:'r'+i,end:'win'}).save;let r=CampaignMap.recordEnd(d,{runId:'r0',end:'win'});return [d.wins,r.save.wins,r.counted]`));
console.log(J(`WK_PEND=[];g.wkEv=Array.from({length:65},(_,i)=>({t:'room',ps:[0],k:'many:1:'+i+':room',wf:1,f:-1}));let o=wkPendList();return [g.wkEv.length,o.length,o[0].k]`));
console.log(J(`g.wkEv=[];WK_PEND=[{t:'room',ps:[0],k:'retry:1:1:room',f:-1,wf:1}];WK_FAIL=50;let a=META.shards;for(let i=0;i<41;i++)wkFlush(Infinity);WK_FAIL=0;wkFlush(Infinity);return [META.shards-a,WK_PEND.length,WK_DONE.has('retry:1:1:room'),META.wk.sk.includes('retry:1:1:room')]`));
console.log(J(`localStorage.removeItem(PF_PVP); META.pf=Personnel.blank();for(let i=0;i<33;i++)pfMatch(true,'duel','distinct-'+i); const before=META.pf.c.pvp; META.pf=Personnel.blank();pfPvpApply();return [before,pfPvpList().length,META.pf.c.pvp]`));
process.exit()})()

```
