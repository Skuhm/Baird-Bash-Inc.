# Audit 2 follow-up · 19 December 2026

**Hold Testing 1.** [Candidate 6b14f5b](https://github.com/Skuhm/Baird-Bash-Inc./tree/6b14f5b4d1c41efb6a18e30cf61f322dbcc65d42) against [the independent baseline at 2b6bf7c](https://github.com/Skuhm/Baird-Bash-Inc./blob/2b6bf7c/BBI-Audit-2-Reaudit.md). The [fixes log](BBI-Audit-2-Fixes.md) was read first. This review covers the 106 original repair IDs, including the six below exactly once. It is a change review with targeted reruns. It does not recertify all 567 requirements.

| Verdict | Baseline | Candidate |
|---|---:|---:|
| Verified | 76 | 79 |
| Partial | 23 | 22 |
| Missing | 2 | 2 |
| Incorrect | 5 | 3 |

**79 ÷ 106 = 74.5% verified**, with no fractional credit. Of the 27 open rows, some depend on owner choices or physical tests. The two missing items are undecided content. No implementation is authorized by their classification.

## Six claimed repairs

| ID | Exact original wording | Verdict | What the evidence establishes |
|---|---|---|---|
| 07.41 | Atomic encounter settlement | Incorrect | The first batch saves together. Restoring pending events breaks it back into individual writes. X1. |
| 07.42 | Write failure retry through suspension | Verified | **Simulation-only positive regression** for 41 failures, 65 credits, and a newer credit stuck behind an older one. No guarantee when storage itself refuses the pending list. |
| 07.43 | Run end idempotence beyond retained history | Incorrect | Fresh records survive the 65th result. Migration drops the oldest of 64 before indexing it. X2. |
| 02.32 | One traveling wallet and combat state | Verified | Simulated transfers and reported **assisted Chromium** Duel. Status owners remap by seat. Absent-owner burn and shock use saved amounts. Browser burn was injected. |
| 16.46 | Competitive accomplishments | Incorrect | The 32-credit cutoff is removed. A duplicate can still increase the total while the original is pending. X3. |
| 07.90 | Acquisition history reflects presented offers | Verified | **Simulated fixture only** for Arena host and guest. The code now records both displayed hands. Swarm path inspected. No claim about natural repeat frequency. |

## New findings in repair order

I reproduced X1–X3 both in jsdom and in an isolated Playwright Chromium 131 session using game functions and controlled state. These are repeatable implementation counterexamples. Their frequency in ordinary play is unknown. X1 also reproduced across an actual page reload with a test-only save failure injected into the served copy. All references are to [the candidate index.html](https://github.com/Skuhm/Baird-Bash-Inc./blob/6b14f5b4d1c41efb6a18e30cf61f322dbcc65d42/index.html).

### X1 · High · Recovery can split a boss payout from its defeat

L25576 and L25254 batch the initial producers. The live queue at L25294–25313 groups encounter events. On reload L25207 loads the pending list, but L25281 calls wkSettle separately per event. L25348 wraps only one event.

1. Start a fresh solo game, finish opening picks, set area to swarm and roomN to 4. Force saveMeta to return false during wkAreaWin(false,true,false). Leave local storage writable.
2. Verify zero shards and both boss and rk in bbi_wk_pend. Reload. Allow the first recovery save and fail only the second.
3. Observed two writes, **30 shards, empty META.risk.beat and only rk pending**. A later retry can heal the split. Atomic settlement still failed.

Recover by encounter group using the same transaction as the live queue. Repeat with either failure, close after each attempt and confirm both or neither are saved, then both exactly once.

### X2 · High · An upgrade forgets a still-retained victory

At L21015–24 recordEnd appends and trims ended before generating missing fingerprints. The affected ID was present when the upgrade began. This differs from the acknowledged loss of IDs already absent on old builds.

1. Supply 64 legacy wins and ended IDs old0 through old63 with no endH.
2. Count NEW, then replay old0. Observed 65 → **66**, counted true. Expected 65 and false.
3. Fingerprint the incoming IDs before eviction, including on merge. Check 63, 64 and 65, both merge orders and reload. The separate 10,000 fingerprint cap at L20998–21014 also bounds protection. No new retention policy is assumed.

### X3 · Medium · Repeated pending PvP credit inflates accomplishments

At L24891–24906 pfMatch avoids appending a duplicate but still calls Personnel.bump. L23196–23201 remembers only 400 keys. PF_PVP_ON is consulted during pruning, not as an award guard.

1. Use a blank profile. Deliver 401 unique winning Duel IDs without an intervening campaign save. Repeat the first ID before saving.
2. Observed **402 wins for 401 pending IDs**. After save, pending fell to zero and the profile still contained 402. The published 483-win case checks unique inputs. Its duplicate test uses a short history.
3. Guard already-applied pending IDs without blocking first application on a fresh page. Exercise duplicate delivery at 399, 400, 401 and 483 across reload and save. This is a direct delivery probe, not evidence of a naturally occurring duplicate.

## Independent evidence and limits

- The repository tree at 6b14f5b was a771e7a1912e2e5957b5a42e77846155472a2341. The game changes were in 67850fc. 54d89e5 and 6b14f5b changed tests and documentation. Public [HTML](https://skuhm.github.io/Baird-Bash-Inc./) and candidate SHA-256 both read `e7410449e23269013a3d18e73913268fdf165d3a94943c9544f1c01cfe28b908`. This establishes HTML equality only.
- Ran node --test --test-concurrency=1 *.test.cjs **163/163** and tests/reaudit-defects.cjs **29/29**. Against the previous game source, **22 failed and seven passed**. Reproduction caveat: adding only RS.T.put and RS.T.arPicks to the old page stopped the test at L172 because HERO_ST_OWN did not exist. I supplied the five owner field names in the scratch test at that line. The old game logic remained unchanged. The regression count is reproducible with that extra harness adaptation.
- tests/rival-sweep.cjs passed **119/119**. L10–45 installs individual pieces, drives several attacks and all families, and checks rival HP, ally HP and errors. A piece could contribute nothing and still pass. 01.11 remains partial. L23725 and L34674 fix first merchant stock. tests/reaudit-defects.cjs L136–154 reproduces first-seat equivalence and another seat's distinct repeatable stream. 06.15 remains partial across other content.
- [Runtime 50](BBI-Runtime-50-Results.md) recounts to **45 pass, 2 assisted, 1 failure, 2 inconclusive**. 09.05 and 09.06 are assisted. 07.93 and 09.04 remain unproven. Those 50 rows span older builds and do not add points to the 106. No clean short or maximum campaign clear was established.
- **02.40 open.** Reran tests/rt/a-allegiance.cjs for bullet,vault. Eight checks passed and two failed. Barrage Overtime lost 34 HP and Trap Vault Visitor Pass lost 39, each from two shots despite zero target selections in ten samples. These are the two reproduced combinations. The rule for incidental damage awaits the owner.

### Browser evidence

| Scope | Evidence and verdict |
|---|---|
| 17.16 Disconnect and rejoin continuity | Partial in this independent review. Reported 34/34 includes 07.113 and two rounds each of reload, 12 s and 9 s cuts. tests/rejoin-browser.cjs L101–175 uses separate Chromium processes via CDP, local PeerServer and scripted cuts. L30446–30590 adds replay guards and a timer. The claimed guest recovery has substantive reported browser support. I could not independently complete the connection. |
| 07.113 Same-ID stale shop command after refresh | Partial independent confirmation. Reported browser success with scripted shop location, 500 gold and replay hooks on both pages, tests/rejoin-browser.cjs L80–100 and L153–168. Checks repeated command and a fresh charge. Runtime 50 separately reports the in-flight case on c37dd08. |
| Independent network attempt | All six cases in my two-round run timed out waiting for initial guest acceptance. A loopback-enabled retry also stalled. A diagnostic saw the broker open and inbound attempts but zero direct opens. Relays were disabled. This run never reached rejoin, so it neither confirms nor refutes the reported recovery. |
| Seven Playwright suites | I independently passed three-fallback and duos. The fixes log reports workshop 85/85, progression, online six modes, modes-browser 39/39 and duel-browser 35/35. I reviewed the scope and test aids without independently reproducing those five results. No raw recordings were supplied. |
| Browser aids | Online places the target in the swing direction. modes-browser.cjs L127,195,226,247,359 uses healing. duel-browser.cjs L119,190,241–243,290–328,397–412 uses healing, seeded starting funds (200/20), scripted burn and pilot changes. The passes support the exercised mechanics, not earning funds, ordinary survival or natural acquisition of the injected effect. The old quick Online suite is separate from actual campaign play. |

## Decisions and remaining gates

1. Resume scope after refresh for co-op and PvP, including host behavior.
2. Promotion ranks and employee identity details.
3. Corporate Director alternatives.
4. Refinement properties.
5. Performance Review targets.
6. Vote policy for a shared dial puzzle.
7. Forged Badge and Audit Trail effects.
8. Campaign PvP bot fill.
9. Stray shots against visitors.

Unrestricted 6, Earn on Hit 6 and checkpoint rounds of 90 seconds remain provisional. 03.40 scores the return and winner pick only. Two-device cases 17.04, 17.06, 17.08, 17.10, 17.11 and 17.22 remain open. So do real internet and relay fallback, drift, phone layout, touch and camera recovery (17.15, 17.17, 17.23–24) and production account saves. No public play, physical-device result or comprehensive Testing 1 is claimed.

## All 106 exact requirements

Every row includes code inspection. I compared the candidate source with the prior audit and updated its line references. Unchanged rows retain earlier scoped evidence. A verified verdict concerns implementation at the stated scope.

- **C** code only. **U** independently passing root rule test. **S** independently passing simulation. **S0** earlier simulation retained from the baseline. U, S and S0 alone indicate no browser proof credited here.
- **B** reported local browser evidence. **B0** older related browser coverage. **+** scripted setup or aid. **X** independently reproduced counterexample in simulation and local Chromium. No human play credit.
- Suite names expand to tests/NAME.cjs except root world-route.test.cjs. “defects” means tests/reaudit-defects.cjs. Numbers after suite names refer to test lines. The matrix preserves the historical requirement wording even where the user decision is still pending.

| ID | Exact requirement | Verdict | index.html lines and path | Evidence | Finding or limit |
|---|---|---|---|---|---|
| 01.11 | Full build interactions against rival heroes | Partial | 24243 vsHit → 7882 strike, 24291 pvpHurt | S rival-sweep, S0 rival-hits, B+ Duel | 119 pieces pass a damage and ally safety screen. No per-piece expected-effect comparison. |
| 02.28 | Shared-home ticket ownership | Verified | 31367 mwGiveBack, 31378 mwCmd | S0 invasions | Loan required. Refusal returns the ticket to its owner. |
| 02.30 | Any teammate can depart | Verified | 31378 mwCmd → 31437 mwArrive | S0 invasions | Either seat can travel while the other keeps the home running. |
| 02.32 | One traveling wallet and combat state | Verified | 31266 mwBlob, 31284–31313 mwStOut/In, 31345 mwSend, 8092 tickAway | S defects 159–213, B+ Duel | Wallet and counters retained. Owner seats or stored tick amounts travel. Browser observation uses seeded burn. |
| 02.42 | Stable first-contact ownership across visitor changes | Verified | 7734 seatBit | S0 batch3 | Marks follow the seat through slot changes. |
| 03.09 | Personal recovery spending in rival worlds | Verified | 34646–34672 healMates, healBook, buyHeal | S0 economy-p1 | Competitive price ladder follows its owner through arrivals and departures. Ally healing remains separate from rival spending. |
| 03.19 | Accurate campaign description | Verified | 843 Friends panel | S0 pvp-settings | Copy distinguishes separate runs from shared PvPvE. |
| 03.20 | Strict two-versus-two roster | Verified | 33306 mwNeed | S0 pvp-settings | Teams requires four seats. |
| 03.27 | Campaign balanced preset | Verified | 33288 mwSetBtns → 31013 packet → 31978–31990 mwBuild, 7614 pwCap | S0 pvp-settings | One rank per power, further rewards offer alternatives. |
| 03.28 | Campaign unrestricted stacking | Partial | 7614–7628 pwCap | S0 pvp-settings | Ranked powers extend to a provisional minimum cap of six. Single ranks stay single. |
| 03.29 | Campaign base kits | Verified | 7614–7628 pwCap, 31978–31990 mwBuild | S0 pvp-settings | Cards and effects suppressed. |
| 03.30 | Campaign Choose option | Verified | 33710–33713 pickList | S0 pvp-settings | All eligible powers offered. |
| 03.31 | Campaign Random option | Verified | 33591–33603 openNextPick | S0 pvp-settings | One eligible grant without a picker. |
| 03.32 | Campaign Earn on Hit option | Partial | 24265–24272, 24309 hit path, 33591 openNextPick | S0 pvp-settings | Rival hits grant ranks. Normal rewards convert to gold. Six grants remains provisional. |
| 03.33 | Campaign PvP bot fill | Missing | 33288–33332 mwSetBtns, mwNeed, mwRules | C | No campaign opponent fill option. Quick versus bots do not qualify. Policy open. |
| 03.34 | Host Workshop opt-out in campaign PvP | Verified | 31013–31014 start packet | S0 pvp-settings | Off clears host and guest ranks. |
| 03.35 | Effective rules before play | Verified | 33312–33332 mwRules | S0 pvp-settings | Lobby presents effective settings before launch. |
| 03.36 | Waiting and forfeit explanation | Verified | 33312–33332 mwRules | S0 pvp-settings | Wait and forfeit terms visible. |
| 03.39 | Intermittent host trial setting | Verified | 31684 mwZone → 31702 mwCheckpoint | S0 pvp-settings | Schedule holds cleared sides until the others arrive. |
| 03.40 | Nonlethal checkpoint return and normal winner pick | Verified | 24274 mwCpKo → 31736 mwCpPost → 31765 mwCpHome | S0 pvp-settings | Knockout preserves players, home health restored, winner alone picks. Round timer provisional. |
| 03.41 | Approximate rival progress | Verified | 31857 mwHud | S0 pvp-settings | Bar identifies completed zones and waiting sides. |
| 03.42 | Equal application of host Workshop bonuses | Verified | 31014 packet, 31978–31990 mwBuild | S0 pvp-settings | Shared starting bonuses, separate revive use. |
| 04.17 | Single last-killer award | Verified | 32570 arBossDown | S0 batch3 + arena | Landed blow sets credit. Eliminated killer receives no pick. |
| 04.18 | Elimination and last survivor | Verified | 32592 arUpdate | S0 arena | Elimination and immediate survivor result agree across simulated clients. |
| 04.29 | Short hands and rejected milestone claims | Verified | 32527–32569 arTryClaims → arPicks | S0 arena + batch3 | Pads only rule data, pays eight for empty, records rejection and removes the claim. |
| 05.01 | Separate 3–5 room stretches | Verified | 20308 generate → 20929 toRoute → 20077 stopLoad | U world-route.test + S0 map-progression | Assignment length constrained to three through five combat rooms. |
| 05.02 | Standalone merchant stops | Verified | 20308 generate → 20929 toRoute → 20077 stopLoad | U world-route.test + S0 map-progression | Merchant routed as its own stop. |
| 05.03 | Standalone minis | Verified | 20308 generate → 20929 toRoute → 20077 stopLoad | U world-route.test + S0 map-progression | Manager dispatched as a separate encounter. |
| 05.04 | Standalone main bosses | Verified | 20308 generate → 20929 toRoute → 20077 stopLoad | U world-route.test + S0 map-progression | Director dispatched independently of the stretch. |
| 05.05 | Independent opponent draw | Verified | 20308 generate → 20929 toRoute → 20077 stopLoad | U world-route.test + S0 map-progression | Opponent drawn separately from the prior profession. |
| 06.01 | Default seeded routing | Verified | 23668 mapWanted, 23680 mapPref, 30999 rbRouteMap | S0 route-modes | Seeded map default with classic preference and host selection. |
| 06.02 | Frozen starting bracket | Verified | 20245 bracketFor → 20308 generate | S0 rt/a-paths | Later victory changes leave the active bracket intact. |
| 06.03 | Two to five ordinary lanes | Verified | 20308 generate → 20471 validate → 20802 choices → 20929 toRoute | S0 rt/a-paths | Walker checks ordinary widths. |
| 06.04 | Three start exits | Verified | 20308 generate → 20471 validate → 20802 choices → 20929 toRoute | S0 rt/a-paths | Three onward edges at this stage, excluding terminal Chief. |
| 06.05 | Three exits per mini | Verified | 20308 generate → 20471 validate → 20802 choices → 20929 toRoute | S0 rt/a-paths | Three onward edges at this stage, excluding terminal Chief. |
| 06.06 | Three exits per main | Verified | 20308 generate → 20471 validate → 20802 choices → 20929 toRoute | S0 rt/a-paths | Three onward edges at this stage, excluding terminal Chief. |
| 06.07 | Chairman convergence | Verified | 20308 generate → 20471 validate → 20802 choices → 20929 toRoute | S0 rt/a-paths | Ordinary routes terminate at the Chairman. |
| 06.08 | Pause map and M shortcut | Verified | 35630 KeyM, 23761 mapDraw | C | Pause map and keyboard handler present. No physical input check. |
| 06.09 | 0–1 wins · 3 Assignments, 2 Managers, 2 Directors, 1 Chief | Verified | 20308 generate → 20471 validate → 20802 choices → 20929 toRoute | S0 rt/a-paths | Counts matched on sampled ordinary paths at both thresholds. Authorised shortcuts evaluated separately. |
| 06.10 | 2–3 wins · 4 Assignments, 3 Managers, 2 Directors, 1 Chief | Verified | 20308 generate → 20471 validate → 20802 choices → 20929 toRoute | S0 rt/a-paths | Counts matched on sampled ordinary paths at both thresholds. Authorised shortcuts evaluated separately. |
| 06.11 | 4–5 wins · 5 Assignments, 3 Managers, 3 Directors, 1 Chief | Verified | 20308 generate → 20471 validate → 20802 choices → 20929 toRoute | S0 rt/a-paths | Counts matched on sampled ordinary paths at both thresholds. Authorised shortcuts evaluated separately. |
| 06.12 | 6–7 wins · 6 Assignments, 4 Managers, 3 Directors, 1 Chief | Verified | 20308 generate → 20471 validate → 20802 choices → 20929 toRoute | S0 rt/a-paths | Counts matched on sampled ordinary paths at both thresholds. Authorised shortcuts evaluated separately. |
| 06.13 | 8–9 wins · 7 Assignments, 4 Managers, 4 Directors, 1 Chief | Verified | 20308 generate → 20471 validate → 20802 choices → 20929 toRoute | S0 rt/a-paths | Counts matched on sampled ordinary paths at both thresholds. Authorised shortcuts evaluated separately. |
| 06.14 | 10+ wins · 8 Assignments, 5 Managers, 4 Directors, 1 Chief | Verified | 20308 generate → 20471 validate → 20802 choices → 20929 toRoute | S0 rt/a-paths | Counts matched on sampled ordinary paths at both thresholds. Authorised shortcuts evaluated separately. |
| 06.15 | Reproducible node content | Partial | 20929 toRoute, 23725 mapStockSeed, 34674 first roll | S defects 136–154, U world-route | Shared first shelves repeat per seat without shifting later rolls. Full node-content equivalence still unproved. |
| 06.16 | Distinct usable preparation alternatives | Verified | 20308 generate, 20471 validate | U world-route.test L124 + S0 rt/a-paths | Preparation alternatives differentiated. Walker distinguishes usable paths. |
| 06.20 | Map save and resume | Verified | 34854–34894 runCkptOn, runSave, runLoad, runResume | S0 run-resume | Solo map checkpoint restores route and build. Shared refresh scored under 17.12. |
| 06.21 | Map reward debt and claim API | Verified | 25264–25270 mapOwe, mapPay | S0 map-debt | Failed save leaves solo debt, refresh claims once. No shared map ledger. |
| 06.22 | Stale choice rejection | Verified | 20991 offer → 23695 mapEnter | S0 revision | Checks revision, position and layout. |
| 07.106 | Duo seen state only for real offers | Verified | 33539 duoSeenMark, 33603 openNextPick, 33738 rerollPick | S0 batch3 | Cut and preview lists no longer mark seen. Positive marking tested on ordinary hands. |
| 07.41 | Atomic encounter settlement | Incorrect | 25576 wkAreaWin, 25254 wkBatch, 25272 wkFlush, 25348 wkSettle | S defects 28–41, 100–114, X1 | Initial producer is atomic. Reloaded pair can still split on a second write failure. |
| 07.42 | Write failure retry through suspension | Verified | 25272–25332 wkFlush, wkPendList/Store/Load, 25424 carry | S defects 42–61, 100–114 | Retries survive 41 failures and a 65-entry suspended backlog. Requires writable pending storage. Atomicity scored separately. |
| 07.43 | Run end idempotence beyond retained history | Incorrect | 21015–24 recordEnd, 25128 load, 25173 mergeSave, 25435 metaRunEnd | S defects 62–72, 91–98, 124–134, X2 | Fresh history protects replay 65. The oldest retained legacy ID is lost at migration. Also capped at 10,000. |
| 07.89 | Personal combat counters | Verified | 19656 BKEYS, 31266 mwBlob | S0 batch3 | Chain, Soak and Adrenaline remain personal and travel. |
| 07.90 | Acquisition history reflects presented offers | Verified | 32555–65 arPicks, 17103 swPickStep, 33603 openNextPick, 33738 rerollPick, 33886 histPick | S+ defects 216–231, S0 batch3 | Host and guest mark displayed Arena Duo in fixture. Swarm path by code. Ordinary discarded cards stay unseen. |
| 08.06 | Revision-bound vote and one transition | Verified | 23704 voteRev, 23606 voteStep, 34562 routeReoffer | S0 revision + door-votes-online | Layout change invalidates prior ballot. One resolution advances simulated clients. |
| 10.07 | Ordinary and yōkai employee identities | Partial | 20224 identity, 21478 rescue, 24941 pfSections | S0 persistence | Employee metadata survives reload. Full ordinary and yōkai roster presentation unresolved. |
| 10.08 | Independent species, job and seniority | Partial | 20224 identity → 21478 rescue | S0 persistence | Species and job separate on rescue. Independent seniority is not carried through that flow. |
| 10.09 | Promotion progression toward CEO | Partial | 20219 career → 24925 pfSections | U world-route.test | Bracket progress visible. Promotion ladder undecided. |
| 10.28 | No repeated same-tier opponent | Verified | 20308 generate → 20471 validate | U world-route.test | Same-tier duplicates checked on the generated route. Stand-ins reviewed separately. |
| 10.32 | Alternative corporate Directors | Missing | 20308 generate, 20471 validate | C | No selectable live corporate alternatives. Fixture data alone. Content decision open. |
| 11.24 | Personal merchant ownership | Verified | 21669 reserve, 33005 svShop → 34800 buy | S0 services + coop-services + economy-p1 | Buyer owns the reservation and spend. Removed future shops release reservations. |
| 11.30 | Saved history | Partial | 33886 histPick, 34855 runSnap | S0 run-resume | Solo snapshot includes history. Shared refresh policy unresolved. |
| 11.39 | Prevent resale and repeat value | Verified | 21766 reclaim, 21794 rebuildCheck, 34709 sellValue | S0 services | Reclaim and rebuild filter spent value and block repeated sale credit. |
| 12.11 | Refine chosen property | Partial | 22567 rndApply → 34340 rndDo | S0 rnd-lounge | Power level only. Property set undecided. |
| 12.13 | Preserve caps and trigger limits | Verified | 22462 legal → 22567 rndApply | S0 rnd-limits | Rejects invalid changes across sampled capped builds. |
| 12.25 | Revalidate paths and counts | Verified | 34472 loungeRestructure → 34580 routeApply | S0 revision | Invalid path mutation rejected without spending privilege. |
| 12.26 | Revalidate pending events, secret links and votes | Verified | 34580 routeApply, 34606 routeRestore, 35156 mysGuard | S0 revision + mystery | Guard pending resolutions, validate route and secret anchors, restore state on rejected change and replace old ballot. |
| 13.18 | Persistent discovery or unlock | Verified | 22716 mergeProf, 34992 mysSaveProf → 25143 mergeSave | S0 persistence + profile-merge | Discovery survives reload and legacy profile merge in local storage. |
| 13.22 | Exactly-once resolution | Verified | 22964 choose → 22981 settleFx → 35092 mysDo | S0 mystery | Choice and effects keyed to resolution. Repeat consumption rejected. |
| 13.24 | Return committed equipment | Verified | 35034 mysGive, 34709 sellValue | S0 mystery | Restores commitment or converts blocked return to bounded value once. |
| 14.11 | Ordinary opponent defeat gate | Verified | 22241 riskStopDoors, 22250 riskBeat, 23922 secSideDoor | S0 risk + batch3 | Defeat record gates Review, including side entrance. |
| 14.12 | Review preview and opt-in | Verified | 22241 riskStopDoors, 23922 secSideDoor | S0 batch3 | Preview appears beside ordinary option. Review door opts in. |
| 14.16 | Changed mechanics by opponent | Partial | 22049 REVIEWS, 22250 riskBeat | S0 risk | Three live variants. Target list undecided. No assumption all opponents require one. |
| 14.22 | Exactly-once compensation | Verified | 22250–22261 riskBeat → payOnce | S0 risk + durable-rewards | Run and stop key guards Review gold. Separate durable record failure covered by 07.41. |
| 15.06 | Discovery retained on failure | Verified | 23861 secReveal → 21433 discover | S0 persistence | Discovery retained after loss and reload. |
| 15.16 | Detour with intended return | Verified | 21393 exitsFrom → 23861 secReveal | S0 secrets + rt/a-paths | Detour reconnects through allowed edges. |
| 15.17 | Hidden Replacement with equivalent duties | Partial | 23861–23866 secReveal, 34492 rsBallotOn | S0 secrets | Replacement leaves duties intact. Shared dial acts immediately pending vote decision. |
| 15.19 | No skipped payout | Verified | 21404 milestone → 24131 secMiles | S0 secrets + rt/a-paths | Skipped Assignment pays nothing. |
| 15.20 | No skipped progression | Verified | 21404 milestone → 24131 secMiles | S0 secrets + rt/a-paths | Shortcut records bypass separately from completion. |
| 15.21 | No skipped Wager | Verified | 24131 secMiles, 22263 wgCtx | S0 secrets | Skipped room does not enter Wager setup. |
| 15.31 | Persistent environmental accomplishments | Verified | 21433 discover → 21501 crossLook → 23944 secCrossBuild | S0 persistence | Repairs and rescues survive reload. |
| 15.33 | Persistent discoveries in scenery | Verified | 21501 crossLook → 23944 secCrossBuild | S0 persistence | Saved finds feed scenery generation. |
| 15.34 | Visible evolution across runs | Verified | 21488 variants, 23944 secCrossBuild | S0 persistence | Next run rebuilds changed scenery. Visual readability untested. |
| 16.03 | Recurring NPC progression | Verified | 23241 meet, 24830 pfHubTick | S0 personnel + persistence | Custodian choice and stage survive into later visits. |
| 16.10 | Compatible replacement counts once | Verified | 24709 pfPickStandIn → 24719 pfStandIn | S0 batch3 + personnel | Avoids scheduled opponents where possible and credits actual stand-in once. |
| 16.14 | Exclusive Power support | Partial | 23312 EXCLUSIVE → 23334 grantable → 24781 pfGrant | S0 personnel | Pending records only. No usable effect or live grant. Design open. |
| 16.15 | Exclusive Charm support | Partial | 23312 EXCLUSIVE → 23334 grantable → 24781 pfGrant | S0 personnel | Pending records only. No usable effect or live grant. Design open. |
| 16.17 | Permanent discoveries | Verified | 24781 pfGrant → 25143 mergeSave | S0 persistence + profile-merge | Permanent finds survive local reload and legacy merge. |
| 16.22 | Crossroads entry | Verified | 24800 pfCrossBuild → 24814 pfNetDesk | S0 batch3 | Personal File opens and closes at shared hub without stopping partner. |
| 16.24 | Performance Reviews section | Verified | 24917 pfReviews → 24925 pfSections | S0 batch3 + durable-rewards | Review section reads saved outcomes. |
| 16.27 | Management Directory | Verified | 24925 pfSections, 22250 riskBeat | S0 batch3 + personnel | Directory reads actual opponents, including stand-in. |
| 16.42 | Management accomplishments | Verified | 24513 pfStats → 23367 award, 22250 riskBeat | S0 personnel + durable-rewards | Recorded management defeats feed accomplishments. Restored-queue caveat in 07.41. |
| 16.46 | Competitive accomplishments | Incorrect | 24891–24906 pfPvpList/Apply/Prune, pfMatch, 23197 bump | S defects 73–80, 116–122, X3 | 33 and 483 unique pending wins preserved. Replaying the first before save at 401 wins overcounts. |
| 16.47 | Content rewards by accomplishment | Verified | 23367 award → 24781 pfGrant | S0 personnel + persistence | Earned content flows from accomplishments. Pending exclusives scored separately. |
| 16.53 | Linked clues across runs | Verified | 23390 clueFind → 24925 pfSections | S0 personnel + persistence | Clue chain survives reload and later discoveries. |
| 17.04 | Authoritative payment and offer identities | Partial | 32983 svcCmd → 33005 svShop | S0 coop-services-online B0 | Owner and offer validated on simulated link. Earlier browser support reported in Task 18 row 17.04. Public two-device purchase pending. |
| 17.06 | Personal profile isolation | Partial | 24814 pfNetDesk, 25143 mergeSave | S0 coop-services-online B0 | Separate progress in simulation and earlier browser cases 03.22–23. Two physical profiles pending. |
| 17.07 | Shared consequence votes | Partial | 34492 rsBallotOn, 23606 voteStep, 23861 secReveal | S0 coop-services-online | Restructuring votes work. Dial bypass remains undecided. |
| 17.08 | Shared risk votes | Partial | 22229 riskShare → 23606 voteStep | S0 risk + door-votes-online B0 | Simulated votes and prior browser 08.07. Two-device risk choice pending. |
| 17.10 | Stable unlock and event outcomes | Partial | 23814 secShared, 25143 mergeSave | S0 coop-services-online + profile-merge | Simulated event agreement. Mixed-unlock devices pending. |
| 17.11 | Mixed-progression access policy | Partial | 23814 secShared, 24814 pfNetDesk | S0 coop-services | Shared availability and personal records separated. Mixed-device gate pending. |
| 17.12 | Refresh restores live campaign seed and position | Partial | 34854 runCkptOn, 34894 runResume, 30567 rbCatchUp | S0 run-resume, B rejoin | Solo map and reported co-op guest resume. Host and competitive refresh scope remains open. |
| 17.13 | Recover pending offers and obligations | Partial | 34855 runSnap, 34894 runResume, 30567 rbCatchUp | S0 run-resume, map-debt, B+ rejoin | Solo pending state and a scripted guest shop replay. Broader shared obligations unresolved. |
| 17.14 | Separate persistent discovery history | Verified | 25143 mergeSave, 24814 pfNetDesk | S0 profile-merge + coop-services-online | Each client retains its own discovery record in simulation. Production account conflict still untested. |
| 17.22 | New service UI and return paths | Partial | 32983 svcCmd, 33005 svShop, 24814 pfNetDesk | S0 coop-services-online + batch3 | Service return and local overlay exercised. Two-device touch and focus pending. |
