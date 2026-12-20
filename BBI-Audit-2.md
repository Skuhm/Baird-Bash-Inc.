# BBI Audit 2 · Implementation review

> **20 December 2026 · Hold Testing 1.** [Independent audit through 35a59dd](BBI-Audit-2-Validation-Review.md) updates [8fea85b](BBI-Audit-2-Validation.md). Of 106 items, 82 are verified, 21 partial, 2 missing and 1 incorrect. Repair competitive credit recovery, Workshop save confirmation and idle retry. Recheck co-op sampling after rollback. Earlier sections below are historical.

## Independent follow-up · hold Testing 1

**402/567 (70.9%) strict implementation coverage.** This is a rolling implementation inventory, not a runtime pass rate. [Main reviewed at ef05c3c](https://github.com/Skuhm/Baird-Bash-Inc./commit/ef05c3c8561315ea51f1c1b266b855c26f45d682) includes the [attached handoff](BBI-Tasks-10-17-Audit-Handoff.md) byte for byte. Its final implementation reference is 2797def. I checked the repository revision itself. The [public page](https://skuhm.github.io/Baird-Bash-Inc./) matched index.html with SHA-256 `d24e54ce9d1815a4c0af7e628001217b6c77699014312fba70562c6b69212663`. HTML equality cannot identify a unique commit or establish device compatibility.

[Current repair queue](BBI-Audit-2-Remediation.md) · [Testing 1 handoff](BBI-Testing-1-Handoff.md)

### Scope and scoring

Each of the 588 original IDs appears once in the current index. Only ✅ earns a point. ⚪ decisions leave the denominator. 🟡 partial, 🟠 disconnected, 🔴 missing, 🟣 incorrect and 🔵 requiring runtime verification earn zero. Keep original task weights of one point per requirement. The task and subsystem tables slice the same rows. This pass focuses on Tasks 10–17, regression fixes and their interactions. Unchanged earlier checks carry forward from the pinned audit, including the default-route access findings. An opt-in node can have working mechanics while its default navigation remains disconnected. This score must not be read as the proportion of a default run that is playable. Specific provisional numbers, future content and examples remain separate from requirements.

Independent runs passed 157/157 standalone tests with `node --test *.test.cjs` and 398 assertions in 13 targeted scripts. From tests/ run each with Node, jsdom 26.1 and Three 0.128. Counts were audit2-cases 33, map 20, map-progression 33, services 29, rnd-lounge 29, mystery 20, risk 48, secrets 25, personnel 28, coop-services 68, coop-services-online 25, door-votes-online 19 and run-resume 21. These include extracted functions, forced stops, simulated links, scripted wins and stub rendering. Full device play, natural campaign finals, public join and Task 18 remain unverified. The prior intermittent test failures remain relevant even though this sample passed.

### Evidence for the current index

Line numbers below refer to [index.html at ef05c3c](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef05c3c8561315ea51f1c1b266b855c26f45d682/index.html) unless otherwise stated. Each letter groups checks sharing an execution path. Earlier source numbers below the archive heading apply only to their pinned builds.

**A · Route and access.** newRun 7205, routeStart 19984, toRoute 20866, mapWanted/mapPref 23477–23489 and rbMapRoute 30244 select classic by default and map by saved preference or [map link](https://skuhm.github.io/Baird-Bash-Inc./?route=map). No automatic switch for all PvP modes was assumed. validate 20417, choices 20748, preview 20786 and mapInfo/mapDraw 23534–23547 connect route generation and previews. world-route.test.cjs 36–189 walks bracket boundaries, three exits, opponent forks and preparation. Corporate Directors are fixture-only (190). services 20795 counts generated, reachable and visited for analysis. Opening frequency ranges are hypotheses. The map's settle 20847 is separate from mapSettle 23518 calling settleStop. Existing route debt API use remains unproven. The title 505 and WORLD 20140 supply setting. Contrary to handoff L-9, career 20165 is called in pfSections 24564 and pfRender 24621. It shows seniority and bracket progress. No full promotion ladder or direct identity 20170 call found. Exact rank gates remain open.

**B · Earlier systems.** Retain the matching ID and original E reference below for Tasks 1–9 where this review did not establish a change. Prior combat parity, campaign host settings, public rematch, device and reliability gaps remain. Startup, transport and lab evidence cannot close the full gameplay rows. Marketed campaign modes must use the campaign path, never the quick simulation as proof.

**C · Break Room and Closet.** openStall 32884 dispatches by stage. breakArrive, safety, menu, choice and leave at 32868–32906 use personal visit state. closetStock 32959, buyBack 32995, buyHeal 33566, buy/sellSel/reroll 33707–33735 have live controls. svcCmd and svShop 32022–32051 validate stock identity. A future Closet can still disappear with an outstanding reservation. The previous intermittent full-slots test was green here.

**D · History and respec.** histPick/histBuy 32849–32859 use run-services.js 41–82. Hidden stop 20031 now calls lfGrant 33008. openStall reaches lostFoundOpen 33057. lfCheck/lfApply 33025–33043 and lfDoReclaim/lfDoRebuild 33114–33180 consume visit state and validate the build. The old missing-entry finding is superseded. Checkpoint scope and the Mystery compensation issue limit persistence and value guarantees.

**E · R&D.** openRnd 33239 → renderRnd 33260 → rndDo 33303. rnd-lounge.js 76–143 filters power caps, trigger survival, conversion, sacrifice and weighted outcomes. Refinement increases a selected power level. Property selection and every trigger-specific limit remain unproven. Transference, replication and fusion were not scored as missing.

**F · Regression fixes.** stopSettle 20056–20063 and wkBossDepth 24972 use bossWon. pzEnd 31285–31294 consumes confirmed kills and the early finish fallback. mwGiveBack 30560 and mwCmd 30571–30600 preserve refused tickets but still allow implicit borrowing and block the resident leader from leaving. Three-seat FFA rules agree (invasion-rules.js 13–15, HTML 35328). healBook 33559 still switches keys with team composition. netCheckUi 28595, 28636 and 28645 still hides guest diagnostics after acceptance.

**G · Lounge.** loungeEarn 33325, openLounge 33336, loungeOptions 33354 and loungeDo 33406 grant the pass and three choices. loungeIntel, loungeRestructure, rsBallotOn and prefDeal 33418–33531 perform the effects. routeRevalidate 33509 reapplies replacements and clears votes, but warns on errors and catches post-change failures. Exercise rollback of pending deals and obligations.

**H · Mystery.** mystery.js 109–256 defines category content and gates, 285–345 prioritizes unseen options and records grants. mysCtx 33922, mysEnter 33961, mysDo 33996 and mysCancel through mysRevalidate 34025–34065 connect choices, later payoffs and invalidation. mysGive 33938–33944 converts duplicate or unreturnable deposits at full base price, ignoring the resale cap in sellValue 33616. The normal contract test returns the item and does not exclude this case.

**I · Wager and Overtime.** wgRoomStart, wgTake, wgDecline and wgRoomEnd 22145–22245 attach personal choices to encounters. optional-risk.js 87–100 and 185–203 constrain combinations and placement. otNodes, otChoice and otGo 22035–22083 gate escalation. Host discoveries transfer at 19992 and 30248. Thresholds are provisional.

**J · Reviews.** optional-risk.js 211–232 defines three live examples among 17 opponents. Further bespoke variants are coverage gaps, not fourteen new mandatory designs. riskStopDoors 22115 and riskBeat 22121–22132 gate and pay them. secSideDoor 23705 bypasses the ordinary offer. wkEvent 24809–24815 holds records, metaRunEnd 24905 and runResume 33827 flush, toMenu 34378 does not. A fresh run after quitting may lose credit.

**K · Secrets.** plan 21093, validate 21183, reveal 21285 and secReveal 23646 feed secSideDoor 23705, secHubTick 23742 and secRoomSetup/secRoomTick 23820–23881. The four route forms are present. A replacement can change a shared destination without a ballot. Check detour reward entitlement and prove the skipped route never dispatches payout, credit or Wager events. A zero-valued rule result alone is insufficient.

**L · Crossroads.** crossPick/crossNext/crossLook 21400–21407, secCrossBuild 23716, secRescueSetup 23843 and wkSettleDisc 23616 link variants, ordinary fallback and rescues. Quit and profile replacement complicate persistence. Existing Workshop refund evidence remains pinned to Task 7.

**M · Encounters.** pfRoomSetup through pfRoomTick 24246–24386 drive the disguise, spirit and mimic tells. pfStandIn, pfExtraGo and grants 24400–24480 distinguish replacements and extra fights. Confirm real opponent credit for impostors. personnel.js 229–247 filters pending rewards. Forged Badge and Audit Trail have records but no playable registry entries. No invented items or fixed balancing decisions are assumed.

**N · File.** pfCrossBuild 24481, pfSections 24563–24605 and pfOpen/pfRender 24607–24636 connect profile, reviews, manual, staff, management, recipes, assets, confidential entries and history. personnel.js 335–375 filters visibility. Co-op lacks the solo desk and Records interaction. Verify hidden totals and search across devices.

**O · Accomplishments and investigation.** personnel.js 250–291 and 295–324 feed pfAward 24217 and pfClue 24227. pfMatch 24542–24546 is called at 30881. PvP clears runId at 30861 and 31045. In an isolated call with a blank profile, winning Duel at 120.1, 120.4 and 121.1 seconds gave cumulative credits 1, 1, 2. Rounded time plus mode collides without a match ID (personnel.js 109–114). This was a synthetic input test, not three live matches. Credit is held in memory. The investigation ending remains deferred.

**P · Shared state.** rbCmd 29869, rbUi 30414 and guestSvcTick/svcCmd 32013–32034 route independent service inputs. tests/coop-services-online.cjs 1–10 and 36 onward inject stops and verify two rendered clients, temporary interruption, ballots and a mimic. The tests support regression closure for the earlier freezes and divergent doors within this scope. The lead's g.ui still stops update at 34122. A stalled client, mixed unlocks and public relay behavior need separate checks.

**Q · Recovery and a newly reproduced data-loss risk.** runCkptOn 33761 limits checkpoints to non-practice solo map play. runSave/runLoad/runResume 33769–33827 restore selected snapshots. mergeSave 24723–24749 accepts a higher lifetime total and resets absent newer profile sections. In a disposable tests/net-lab.cjs page I set a valid friendly mimic count of three and a discovered clue, verified both survived Personnel.clean, then applied an older-format payload with total one higher, one shard, one run and no pf. mergeSave returned true. Both entries disappeared. initSaves 24775–24796 loads local first and conditionally applies a cloud document before saving. This confirms the merge hazard in isolation. No real save was touched. Public cloud availability and incidence remain unknown. This raises L-7 to a priority repair.

## By task on the reviewed branch

| Scope | ✅ | 🟡 | 🟠 | 🔴 | 🟣 | ⚪ | 🔵 | Credit | Strict |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 · Real campaign Duel | 12 | 0 | 0 | 0 | 1 | 0 | 3 | 12/16 | 75.0% |
| 2 · Invasions | 33 | 3 | 0 | 0 | 1 | 0 | 7 | 33/44 | 75.0% |
| 3 · Co-op and competitive modes | 20 | 7 | 3 | 7 | 0 | 2 | 3 | 20/40 | 50.0% |
| 4 · Possession and Arena | 22 | 3 | 0 | 0 | 0 | 1 | 3 | 22/28 | 78.6% |
| 5 · Encounters | 13 | 0 | 5 | 0 | 0 | 0 | 10 | 13/28 | 46.4% |
| 6 · Branching map | 3 | 4 | 15 | 0 | 0 | 0 | 1 | 3/23 | 13.0% |
| 7 · Progression and builds | 93 | 6 | 0 | 0 | 0 | 3 | 12 | 93/111 | 83.8% |
| 8 · Votes | 5 | 1 | 0 | 0 | 0 | 1 | 1 | 5/7 | 71.4% |
| 9 · Integrated proof | 1 | 0 | 0 | 0 | 0 | 0 | 12 | 1/13 | 7.7% |
| 10 · World and routing | 24 | 4 | 1 | 0 | 0 | 5 | 0 | 24/29 | 82.8% |
| 11 · Services and history | 38 | 3 | 0 | 0 | 0 | 0 | 0 | 38/41 | 92.7% |
| 12 · R&D and Lounge | 21 | 4 | 0 | 0 | 0 | 4 | 0 | 21/25 | 84.0% |
| 13 · Mystery | 24 | 2 | 0 | 0 | 1 | 0 | 0 | 24/27 | 88.9% |
| 14 · Optional difficulty | 18 | 4 | 0 | 0 | 0 | 0 | 0 | 18/22 | 81.8% |
| 15 · Discovery and Crossroads | 24 | 9 | 0 | 0 | 0 | 2 | 0 | 24/33 | 72.7% |
| 16 · Encounters and records | 43 | 11 | 0 | 0 | 1 | 3 | 1 | 43/56 | 76.8% |
| 17 · Integration and recovery | 8 | 10 | 0 | 0 | 0 | 0 | 6 | 8/24 | 33.3% |
| **Overall** | 402 | 71 | 24 | 7 | 4 | 21 | 59 | 402/567 | 70.9% |

## By subsystem on the reviewed branch

| Scope | ✅ | 🟡 | 🟠 | 🔴 | 🟣 | ⚪ | 🔵 | Credit | Strict |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Campaign PvP | 12 | 0 | 0 | 0 | 1 | 0 | 3 | 12/16 | 75.0% |
| Invasions | 33 | 3 | 0 | 0 | 1 | 0 | 7 | 33/44 | 75.0% |
| Shared play | 17 | 3 | 0 | 0 | 0 | 0 | 3 | 17/23 | 73.9% |
| Host rules | 3 | 4 | 3 | 7 | 0 | 2 | 0 | 3/17 | 17.6% |
| Possession | 10 | 0 | 0 | 0 | 0 | 1 | 1 | 10/11 | 90.9% |
| Arena | 12 | 3 | 0 | 0 | 0 | 0 | 2 | 12/17 | 70.6% |
| Encounters | 13 | 0 | 5 | 0 | 0 | 0 | 10 | 13/28 | 46.4% |
| Route graph | 3 | 4 | 15 | 0 | 0 | 0 | 1 | 3/23 | 13.0% |
| Workshop | 40 | 3 | 0 | 0 | 0 | 0 | 3 | 40/46 | 87.0% |
| Builds | 34 | 3 | 0 | 0 | 0 | 3 | 3 | 34/40 | 85.0% |
| Discovery benefits | 17 | 0 | 0 | 0 | 0 | 0 | 5 | 17/22 | 77.3% |
| Settlement | 2 | 0 | 0 | 0 | 0 | 0 | 1 | 2/3 | 66.7% |
| Navigation | 5 | 1 | 0 | 0 | 0 | 1 | 1 | 5/7 | 71.4% |
| Verification | 1 | 0 | 0 | 0 | 0 | 0 | 12 | 1/13 | 7.7% |
| World | 14 | 3 | 0 | 0 | 0 | 4 | 0 | 14/17 | 82.4% |
| Hybrid routing | 10 | 1 | 1 | 0 | 0 | 1 | 0 | 10/12 | 83.3% |
| Break Room | 11 | 0 | 0 | 0 | 0 | 0 | 0 | 11/11 | 100.0% |
| Utility Closet | 12 | 1 | 0 | 0 | 0 | 0 | 0 | 12/13 | 92.3% |
| Respec | 15 | 2 | 0 | 0 | 0 | 0 | 0 | 15/17 | 88.2% |
| R&D | 12 | 2 | 0 | 0 | 0 | 3 | 0 | 12/14 | 85.7% |
| Lounge | 9 | 2 | 0 | 0 | 0 | 1 | 0 | 9/11 | 81.8% |
| Mystery | 24 | 2 | 0 | 0 | 1 | 0 | 0 | 24/27 | 88.9% |
| Escalation | 18 | 4 | 0 | 0 | 0 | 0 | 0 | 18/22 | 81.8% |
| Secrets | 18 | 6 | 0 | 0 | 0 | 2 | 0 | 18/24 | 75.0% |
| Crossroads | 6 | 3 | 0 | 0 | 0 | 0 | 0 | 6/9 | 66.7% |
| Secret encounters | 13 | 5 | 0 | 0 | 0 | 0 | 0 | 13/18 | 72.2% |
| Personnel File | 26 | 5 | 0 | 0 | 1 | 0 | 1 | 26/33 | 78.8% |
| Investigation | 4 | 1 | 0 | 0 | 0 | 3 | 0 | 4/5 | 80.0% |
| Recovery | 5 | 9 | 0 | 0 | 0 | 0 | 4 | 5/18 | 27.8% |
| Controls | 3 | 1 | 0 | 0 | 0 | 0 | 2 | 3/6 | 50.0% |
| **Overall** | 402 | 71 | 24 | 7 | 4 | 21 | 59 | 402/567 | 70.9% |

## Current row index

Each ID keeps its original definition. Trace letters refer to the evidence above. B and unchanged legacy items use the original pinned evidence. Read this index before historical tables.

| ID | Status | Requirement | Trace |
|---|---|---|---|
| 01.01 | ✅ | Friends entry and room codes | B |
| 01.02 | ✅ | Default Duel with exactly two seats | B |
| 01.03 | ✅ | Real campaign opening per side | B |
| 01.04 | ✅ | Independent room state and routes | B |
| 01.05 | ✅ | Separate Duel builds and wallets | B |
| 01.06 | ✅ | Real enemies, objectives and rewards | B |
| 01.07 | ✅ | Completion wait instead of wave timer | B |
| 01.08 | ✅ | Final confrontation carries builds | B |
| 01.09 | ✅ | Result and draw display | B |
| 01.10 | ✅ | No PvP shards or milestones | B |
| 01.11 | 🟣 | Full build interactions against rival heroes | B |
| 01.12 | ✅ | Fallback regression source | B |
| 01.13 | ✅ | Host result regression source | B |
| 01.14 | 🔵 | Two independent browsers with roles reversed | B |
| 01.15 | 🔵 | Non-Crawl control and hazard fidelity | B |
| 01.16 | 🔵 | Both results and lobby rematch under lag | B |
| 02.01 | ✅ | Visitor Pass · 20 run gold | B |
| 02.02 | ✅ | Visitor Pass · rivals | B |
| 02.03 | ✅ | Visitor Pass · enemy targeting set to ignore | B |
| 02.04 | ✅ | Visitor Pass · retreat free | B |
| 02.05 | ✅ | Bounty Notice · 10 run gold | B |
| 02.06 | ✅ | Bounty Notice · marked resident | B |
| 02.07 | ✅ | Bounty Notice · enemy targeting set to attack | B |
| 02.08 | ✅ | Bounty Notice · retreat free | B |
| 02.09 | ✅ | Overtime Contract · 12 run gold | B |
| 02.10 | ✅ | Overtime Contract · rivals | B |
| 02.11 | ✅ | Overtime Contract · enemy targeting set to ignore | B |
| 02.12 | ✅ | Overtime Contract · retreat locked while defended | B |
| 02.13 | ✅ | Eviction Order · 8 run gold | B |
| 02.14 | ✅ | Eviction Order · hostile invaders with three sides | B |
| 02.15 | ✅ | Eviction Order · enemy targeting set to attack | B |
| 02.16 | ✅ | Eviction Order · retreat free and automatic on clearance | B |
| 02.17 | ✅ | No separate Duel allowance | B |
| 02.18 | ✅ | Shop affordability and enable toggle | B |
| 02.19 | ✅ | Attacked home departure block | B |
| 02.20 | ✅ | Defender warning | B |
| 02.21 | ✅ | Refused solo join keeps ticket | B |
| 02.22 | ✅ | Consume once on accepted spawn | B |
| 02.23 | ✅ | Empty home freeze | B |
| 02.24 | ✅ | Restore lead position and damage | B |
| 02.25 | ✅ | No stale attacks from absent fighters | B |
| 02.26 | ✅ | Invader death eliminates | B |
| 02.27 | ✅ | Visitor loot and pick suppression | B |
| 02.28 | 🟡 | Shared-home ticket ownership | F |
| 02.29 | ✅ | Any teammate can buy | B |
| 02.30 | 🟣 | Any teammate can depart | F |
| 02.31 | ✅ | Stale shared visit preserves original ownership | F |
| 02.32 | 🟡 | One traveling wallet and combat state | B |
| 02.33 | ✅ | Multiple simultaneous intruders | B |
| 02.34 | ✅ | Three hostile sides | B |
| 02.35 | ✅ | Occupied home continues under teammate | B |
| 02.36 | 🔵 | Boss death during transfer | B |
| 02.37 | 🔵 | Last defender falls with multiple visitors | B |
| 02.38 | 🔵 | Conflicting same-frame kills and retreat | B |
| 02.39 | 🔵 | Duplicate pickup or payout suppression | B |
| 02.40 | 🔵 | Every zone respects ticket allegiance | B |
| 02.41 | 🔵 | Connection loss mid-visit | B |
| 02.42 | 🟡 | Stable first-contact ownership across visitor changes | B |
| 02.43 | 🔵 | Final and visitor guest shop exclusion | B |
| 02.44 | ✅ | Consistent three-way rule copies | F |
| 03.01 | ✅ | Co-op campaign for two to four | B |
| 03.02 | ✅ | Shared rooms, enemies and bosses | B |
| 03.03 | ✅ | Separate fighter builds and reward queues | B |
| 03.04 | ✅ | Individual shop stock and choices | B |
| 03.05 | ✅ | Down and room rescue | B |
| 03.06 | ✅ | No ordinary friendly fire or tickets | B |
| 03.07 | ✅ | Personal co-op gold | B |
| 03.08 | ✅ | Personal shop debits and sale proceeds | B |
| 03.09 | 🟡 | Personal recovery spending in rival worlds | F |
| 03.10 | ✅ | Campaign three-way | B |
| 03.11 | ✅ | Campaign FFA | B |
| 03.12 | ✅ | Teams paired co-op | B |
| 03.13 | ✅ | Teams separate worlds | B |
| 03.14 | ✅ | Alternating P1+P3 allegiance | B |
| 03.15 | ✅ | Teams friendly-fire filter | B |
| 03.16 | ✅ | Shared campaign PvPvE | B |
| 03.17 | ✅ | Permanent shared elimination | B |
| 03.18 | ✅ | Last surviving team wins | B |
| 03.19 | 🟡 | Accurate campaign description | B |
| 03.20 | 🟡 | Strict two-versus-two roster | B |
| 03.21 | 🔵 | Survivor retains navigation after lead dies | B |
| 03.22 | 🔵 | Eligible co-op profiles credited once | B |
| 03.23 | 🔵 | Solo save isolation across rejoin | B |
| 03.24 | ✅ | Normal campaign acquisition default | B |
| 03.25 | ✅ | Independent mode invasions toggle | B |
| 03.26 | ✅ | Shared-run setting broadcast | B |
| 03.27 | 🟠 | Campaign balanced preset | B |
| 03.28 | 🟠 | Campaign unrestricted stacking | B |
| 03.29 | 🟠 | Campaign base kits | B |
| 03.30 | 🔴 | Campaign Choose option | B |
| 03.31 | 🔴 | Campaign Random option | B |
| 03.32 | 🔴 | Campaign Earn on Hit option | B |
| 03.33 | 🔴 | Campaign PvP bot fill | B |
| 03.34 | 🔴 | Host Workshop opt-out in campaign PvP | B |
| 03.35 | 🟡 | Effective rules before play | B |
| 03.36 | 🟡 | Waiting and forfeit explanation | B |
| 03.37 | ⚪ | Final cadence and checkpoint payouts as permanent design | B |
| 03.38 | ⚪ | Legacy PvP scoring, sabotage, death options, timer and seed policies pending reconciliation | B |
| 03.39 | 🔴 | Intermittent host trial setting | B |
| 03.40 | 🔴 | Nonlethal checkpoint return and normal winner pick | B |
| 03.41 | 🟡 | Approximate rival progress | B |
| 03.42 | 🟡 | Equal application of host Workshop bonuses | B |
| 04.01 | ✅ | Online selection | B |
| 04.02 | ✅ | One hero plus up to three spirits | B |
| 04.03 | ✅ | Live threat control | B |
| 04.04 | ✅ | Credited lethal role transfer | B |
| 04.05 | ✅ | Former hero returns to pool | B |
| 04.06 | ✅ | Continuing dungeon and role state | B |
| 04.07 | ✅ | Visible objective | B |
| 04.08 | ✅ | Empty room and disconnect fallback | B |
| 04.09 | ⚪ | Exact victory rule and advanced antagonist controls | B |
| 04.10 | ✅ | Continuous circular world | B |
| 04.11 | ✅ | Four random distinct sectors | B |
| 04.12 | ✅ | Optional immediate rush | B |
| 04.13 | ✅ | Immediate center combat | B |
| 04.14 | ✅ | Rival locks until all bosses die | B |
| 04.15 | ✅ | One or two boss draw | B |
| 04.16 | ✅ | Three random options per milestone | B |
| 04.17 | 🟡 | Single last-killer award | B |
| 04.18 | 🟡 | Elimination and last survivor | B |
| 04.19 | ✅ | Outer zone objective | B |
| 04.20 | ✅ | Inner zone objective | B |
| 04.21 | ✅ | Recognizable second-room mini | B |
| 04.22 | ✅ | Hybrid mechanical identity | B |
| 04.23 | ✅ | Combined center hazards | B |
| 04.24 | 🔵 | Boundary hit timing and simultaneous contested award | B |
| 04.25 | 🔵 | Host and guest results between frames | B |
| 04.26 | ✅ | Boss objective uses confirmed defeats | F |
| 04.27 | ✅ | Time-goal end when campaign finishes early | F |
| 04.28 | 🔵 | Simultaneous projectile credit and role continuity | B |
| 04.29 | 🟡 | Short hands and rejected milestone claims | B |
| 05.01 | 🟠 | Separate 3–5 room stretches | A |
| 05.02 | 🟠 | Standalone merchant stops | A |
| 05.03 | 🟠 | Standalone minis | A |
| 05.04 | 🟠 | Standalone main bosses | A |
| 05.05 | 🟠 | Independent opponent draw | A |
| 05.06 | ✅ | Separate Chairman | A |
| 05.07 | ✅ | Existing room variants and modifiers | A |
| 05.08 | ✅ | Build retention at zone change | A |
| 05.09 | ✅ | Crawl mechanics | A |
| 05.10 | 🔵 | Crawl standalone mini and main continuity | A |
| 05.11 | ✅ | Barrage Hall mechanics | A |
| 05.12 | 🔵 | Barrage Hall standalone mini and main continuity | A |
| 05.13 | ✅ | Crucible mechanics | A |
| 05.14 | 🔵 | Crucible standalone mini and main continuity | A |
| 05.15 | ✅ | Drum Vaults mechanics | A |
| 05.16 | 🔵 | Drum Vaults standalone mini and main continuity | A |
| 05.17 | ✅ | Plunge mechanics | A |
| 05.18 | 🔵 | Plunge standalone mini and main continuity | A |
| 05.19 | ✅ | Mothlight Hollow mechanics | A |
| 05.20 | 🔵 | Mothlight Hollow standalone mini and main continuity | A |
| 05.21 | ✅ | Trial Halls mechanics | A |
| 05.22 | 🔵 | Trial Halls standalone mini and main continuity | A |
| 05.23 | ✅ | Trap Vault mechanics | A |
| 05.24 | 🔵 | Trap Vault standalone mini and main continuity | A |
| 05.25 | ✅ | Procedural enemy rig animation | A |
| 05.26 | ✅ | Custom hero animation states | A |
| 05.27 | 🔵 | Camera and touch transitions | A |
| 05.28 | 🔵 | Attack telegraph readability and silhouette quality | A |
| 06.01 | 🟠 | Default seeded routing | A |
| 06.02 | 🟠 | Frozen starting bracket | A |
| 06.03 | 🟠 | Two to five ordinary lanes | A |
| 06.04 | 🟠 | Three start exits | A |
| 06.05 | 🟠 | Three exits per mini | A |
| 06.06 | 🟠 | Three exits per main | A |
| 06.07 | 🟠 | Chairman convergence | A |
| 06.08 | 🟠 | Pause map and M shortcut | A |
| 06.09 | 🟠 | 0–1 wins · 3 Assignments, 2 Managers, 2 Directors, 1 Chief | A |
| 06.10 | 🟠 | 2–3 wins · 4 Assignments, 3 Managers, 2 Directors, 1 Chief | A |
| 06.11 | 🟠 | 4–5 wins · 5 Assignments, 3 Managers, 3 Directors, 1 Chief | A |
| 06.12 | 🟠 | 6–7 wins · 6 Assignments, 4 Managers, 3 Directors, 1 Chief | A |
| 06.13 | 🟠 | 8–9 wins · 7 Assignments, 4 Managers, 4 Directors, 1 Chief | A |
| 06.14 | 🟠 | 10+ wins · 8 Assignments, 5 Managers, 4 Directors, 1 Chief | A |
| 06.15 | 🟡 | Reproducible node content | A |
| 06.16 | 🟡 | Distinct usable preparation alternatives | A |
| 06.17 | ✅ | Campaign win recorded only at result | A |
| 06.18 | ✅ | Practice and fixture victory exclusion | A |
| 06.19 | ✅ | Recent duplicate result protection | A |
| 06.20 | 🟡 | Map save and resume | A |
| 06.21 | 🟠 | Map reward debt and claim API | A |
| 06.22 | 🟡 | Stale choice rejection | A |
| 06.23 | 🔵 | Distinct usable paths across seeds and confirmed victory boundaries | A |
| 07.01 | ✅ | Character Workshop access | B |
| 07.02 | ✅ | Three category headings | B |
| 07.03 | ✅ | Single shard balance | B |
| 07.04 | ✅ | Next effect and affordability | B |
| 07.05 | ✅ | Results breakdown and discovery notices | B |
| 07.06 | ✅ | Permanent cumulative purchases | B |
| 07.07 | ✅ | Automatic start and retry | B |
| 07.08 | ✅ | Legacy receipts and cheaper buyback | B |
| 07.09 | ✅ | Equal-total revision protection | B |
| 07.10 | ✅ | Failed synchronous save rollback | B |
| 07.100 | ✅ | 60 percent normal multi cap and 85 with Deep Water | B |
| 07.101 | ✅ | Direct hit versus echo separation | B |
| 07.102 | ✅ | Growth counters and explicit trigger paths | B |
| 07.103 | ✅ | Three base cards and dedicated 50 percent Duo roll | B |
| 07.104 | ✅ | Current rarity and duplicate filters | B |
| 07.105 | ✅ | Second Draw before dice | B |
| 07.106 | 🟡 | Duo seen state only for real offers | B |
| 07.107 | ✅ | Blueprint ownership after refund | B |
| 07.108 | ✅ | Unknown recipe masking | B |
| 07.109 | ✅ | First power hand width retained on reroll | B |
| 07.11 | ✅ | Three distinct main boss refund gate | B |
| 07.110 | ✅ | Skip already-wide and nonordinary hands | B |
| 07.111 | ✅ | Better Finds 67-25-8 excludes starters | B |
| 07.112 | ✅ | Backbeat separate from starter pool | B |
| 07.113 | 🔵 | Same-ID stale shop command after refresh | B |
| 07.114 | 🔵 | Guest Lucky Start and Second Draw | B |
| 07.12 | ✅ | Exclude repeat, mini, Practice and Chairman marks | B |
| 07.13 | ✅ | Refund preview and cancellation | B |
| 07.14 | ✅ | Exact purchase-price refund | B |
| 07.15 | ✅ | Keep blueprints and marks | B |
| 07.16 | ✅ | Clear refunded Lucky Start preference | B |
| 07.17 | ✅ | Tough Hide · 40, 180, 600, 1320, 2040 shards | B |
| 07.18 | ✅ | Field Kit · 60, 480, 1440 shards | B |
| 07.19 | ✅ | Second Wind · 1080 shards | B |
| 07.20 | ✅ | Whetstone · 80, 300, 840, 1560, 2160 shards | B |
| 07.21 | ✅ | Boss Bane · 160, 840, 1800 shards | B |
| 07.22 | ✅ | Old Purse · 20, 360, 1080 shards | B |
| 07.23 | ✅ | Lucky Start · 120 shards | B |
| 07.24 | ✅ | Haggler · 240, 1200 shards | B |
| 07.25 | ✅ | Spare Die · 60 shards | B |
| 07.26 | ✅ | Wider Choice · 120 shards | B |
| 07.27 | ✅ | Deep Shelves · 180 shards | B |
| 07.28 | ✅ | Better Finds · 240 shards | B |
| 07.29 | ✅ | Lost and Found · 40 shards | B |
| 07.30 | ✅ | Bounty Doors · 80 shards | B |
| 07.31 | ✅ | Backbeat · 120 shards | B |
| 07.32 | ✅ | Twin Lessons · 160 shards | B |
| 07.33 | ✅ | Room 4 plus clean 1 | B |
| 07.34 | ✅ | First room bonus 16 | B |
| 07.35 | ✅ | Mini 12 | B |
| 07.36 | ✅ | Main 20 plus 5 per prior main | B |
| 07.37 | ✅ | Distinct main bonus 10 | B |
| 07.38 | ✅ | Chairman 100 | B |
| 07.39 | ✅ | Practice 2, 4, Keeper 5, other boss 6 | B |
| 07.40 | ✅ | Confirmed profile credit and settlement keys | B |
| 07.41 | 🟡 | Atomic encounter settlement | B |
| 07.42 | 🟡 | Write failure retry through suspension | B |
| 07.43 | 🟡 | Run end idempotence beyond retained history | B |
| 07.44 | 🔵 | Remote merge conflicts | B |
| 07.45 | 🔵 | Unconfirmed rollback and interruption | B |
| 07.46 | 🔵 | Guest lifetime isolation | B |
| 07.47 | ✅ | Personal table flip reveal | B |
| 07.48 | ✅ | Relic extraction reveal | B |
| 07.49 | ✅ | Third-hit Drum reveal | B |
| 07.50 | ✅ | Acquired Duo reveal | B |
| 07.51 | ✅ | Recipe Book for actual acquisitions | B |
| 07.52 | ✅ | Passed Charm fallback and fixed bonus listing | B |
| 07.53 | ✅ | Only opened shop consumes benefit | B |
| 07.54 | ✅ | Backbeat charge and nearest secondary hit | B |
| 07.55 | ✅ | Bounty clean-room die | B |
| 07.56 | ✅ | Twin Lessons pair selection and gold | B |
| 07.57 | ✅ | First eligible wider offer per stretch | B |
| 07.58 | 🔵 | Bounty opportunity on shortest runs | B |
| 07.59 | 🔵 | All merchant skips and post-Drum standalone bosses | B |
| 07.60 | 🔵 | Twin Lessons after prior picks | B |
| 07.61 | ✅ | Five starting slots | B |
| 07.62 | ✅ | Full reward row sells chosen Charm or declines | B |
| 07.63 | ✅ | Shop requires sell first | B |
| 07.64 | ✅ | Slot order affects hit | B |
| 07.65 | ✅ | Stable original indices | B |
| 07.66 | ✅ | Chosen or three-card opening Inspiration | B |
| 07.67 | ✅ | First family influence | B |
| 07.68 | ✅ | Additional Inspirations | B |
| 07.69 | ✅ | Masteries | B |
| 07.70 | ✅ | Power and level offers | B |
| 07.71 | ✅ | Capped grants | B |
| 07.72 | ✅ | Eligible evolution after rank three | B |
| 07.73 | ✅ | 8 gold per unusable Trial level | B |
| 07.74 | ✅ | Exhausted offer compensation | B |
| 07.75 | ✅ | Rule changers | B |
| 07.76 | ✅ | Pair-first Duo eligibility | B |
| 07.77 | ✅ | One rank each | B |
| 07.78 | ✅ | Both Duos possible per pair | B |
| 07.79 | ✅ | Compatible synergy Charms | B |
| 07.80 | ✅ | Mothlight fusion | B |
| 07.81 | ✅ | Sale warning and retained unlock | B |
| 07.82 | ✅ | Evolution hints | B |
| 07.83 | ✅ | Room picks | B |
| 07.84 | ✅ | Mini gifts | B |
| 07.85 | ✅ | Main spoils | B |
| 07.86 | ✅ | Activity rewards instead of upgrade nodes | B |
| 07.87 | ✅ | Stretch completion log | B |
| 07.88 | ✅ | Final payout | B |
| 07.89 | 🟡 | Personal combat counters | B |
| 07.90 | 🟡 | Acquisition history reflects presented offers | B |
| 07.91 | 🔵 | First usable Duo on shortest route | B |
| 07.92 | 🔵 | Simultaneous statuses under rollback | B |
| 07.93 | 🔵 | Real offer exhaustion and duplicate rewards | B |
| 07.94 | ⚪ | Sixth slot and midpoint experiments | B |
| 07.95 | ⚪ | Phase 4.5 payout redesign | B |
| 07.96 | ⚪ | Phase 5 balance changes | B |
| 07.97 | ✅ | Distinguish attempted and defeated bosses for subsequent payout depth | F |
| 07.98 | ✅ | Local room deadlines and failure penalty | B |
| 07.99 | 🔵 | Last frame and objective-specific deadline visibility | B |
| 08.01 | ✅ | Shared base map | A |
| 08.02 | ✅ | Shared ordinary door selection | A |
| 08.03 | ✅ | Two-seat guest tie | A |
| 08.04 | ✅ | Three-seat majority | A |
| 08.05 | ✅ | Four-seat guest-backed tie | A |
| 08.06 | 🟡 | Revision-bound vote and one transition | A |
| 08.07 | 🔵 | Rejoin during pending vote | A |
| 08.08 | ⚪ | Equally supported guest ties and no-majority policy | A |
| 09.01 | ✅ | Public HTML identity check | B |
| 09.02 | 🔵 | Solo regressions | B |
| 09.03 | 🔵 | Workshop regressions | B |
| 09.04 | 🔵 | Charm and Duo regressions | B |
| 09.05 | 🔵 | Graph invariants and complete short run | B |
| 09.06 | 🔵 | Maximum run | B |
| 09.07 | 🔵 | Co-op and multiplayer regression matrix | B |
| 09.08 | 🔵 | Public guest joins and plays | B |
| 09.09 | 🔵 | Time to synergy and first Duo | B |
| 09.10 | 🔵 | Healing and damage | B |
| 09.11 | 🔵 | Fight duration | B |
| 09.12 | 🔵 | Shards per minute | B |
| 09.13 | 🔵 | Independent per-mode pass and failure report | B |
| 10.01 | ✅ | Baird Brawl Inc. identity | A |
| 10.02 | ✅ | Win and defeat outcomes | A |
| 10.03 | ✅ | Preserve profile keys | A |
| 10.04 | ✅ | Retain Trial Halls and Trap Vault as zones | A |
| 10.05 | ✅ | No forbidden standalone reward or obsolete nodes | A |
| 10.06 | ✅ | Fortune 500 skyscraper framing | A |
| 10.07 | 🟡 | Ordinary and yōkai employee identities | A |
| 10.08 | 🟡 | Independent species, job and seniority | A |
| 10.09 | 🟡 | Promotion progression toward CEO | A |
| 10.10 | ✅ | Node and Assignment vocabulary | A |
| 10.11 | ✅ | Policework mapping | A |
| 10.12 | ✅ | Firefighting mapping | A |
| 10.13 | ✅ | Extermination mapping | A |
| 10.14 | ✅ | Manager tier presentation | A |
| 10.15 | ✅ | Director tier presentation | A |
| 10.16 | ✅ | Chief Executive designation for Chairman | A |
| 10.17 | ✅ | Distinct reserved Founder tier | A |
| 10.18 | ⚪ | Employee of the Month | A |
| 10.19 | ⚪ | Drum profession choice | A |
| 10.20 | ⚪ | Exact career gates | A |
| 10.21 | ⚪ | Founder fight and ending | A |
| 10.22 | ✅ | Branch between Managers | A |
| 10.23 | ✅ | Branch or converge Directors | A |
| 10.24 | ✅ | Choices matter beyond next fight | A |
| 10.25 | ✅ | Meaningful preparation before first Director | A |
| 10.26 | ✅ | Meaningful preparation before final | A |
| 10.27 | ✅ | Profession-linked opponents | A |
| 10.28 | 🟡 | No repeated same-tier opponent | A |
| 10.29 | ✅ | Opening merchant access | A |
| 10.30 | ✅ | Connected path and opponent preview | A |
| 10.31 | ✅ | Danger preview | A |
| 10.32 | 🟠 | Alternative corporate Directors | A |
| 10.33 | ✅ | Separate generated, reachable and visited service accounting | A |
| 10.34 | ⚪ | Exact opening service frequencies | A |
| 11.01 | ✅ | Break Room Node | C |
| 11.02 | ✅ | Unconditional safety | C |
| 11.03 | ✅ | One partial heal | C |
| 11.04 | ✅ | Exactly three activities | C |
| 11.05 | ✅ | Always Take a Nap | C |
| 11.06 | ✅ | Two rotating extras | C |
| 11.07 | ✅ | Coffee temporary speed | C |
| 11.08 | ✅ | Lunch run max HP | C |
| 11.09 | ✅ | Bulletin Board intel | C |
| 11.10 | ✅ | One choice or leave | C |
| 11.11 | ✅ | Permanent amenity hooks | C |
| 11.12 | ✅ | Merchant Powers | C |
| 11.13 | ✅ | Merchant Charms | C |
| 11.14 | ✅ | Consumables and recovery | C |
| 11.15 | ✅ | Escalating reroll price | C |
| 11.16 | ✅ | Charm sales | C |
| 11.17 | ✅ | Inventory and affordability checks | C |
| 11.18 | ✅ | Utility Closet identity | C |
| 11.19 | ✅ | Eligible Inspiration stock | C |
| 11.20 | ✅ | Eligible Mastery stock | C |
| 11.21 | ✅ | One special under-counter deal | C |
| 11.22 | ✅ | Later reservation | C |
| 11.23 | ✅ | Buyback tracking | C |
| 11.24 | 🟡 | Personal merchant ownership | C |
| 11.25 | ✅ | Store real declined alternatives | D |
| 11.26 | ✅ | Acquisition link | D |
| 11.27 | ✅ | Personal source and cost | D |
| 11.28 | ✅ | Tier and ownership | D |
| 11.29 | ✅ | Dependencies and version | D |
| 11.30 | 🟡 | Saved history | D |
| 11.31 | ✅ | Secret or puzzle access | D |
| 11.32 | ✅ | Reclaim against owned item | D |
| 11.33 | ✅ | Rebuild equivalent quantity | D |
| 11.34 | ✅ | Rebuild equivalent type | D |
| 11.35 | ✅ | Rebuild cost budget | D |
| 11.36 | ✅ | Preview and cancel | D |
| 11.37 | ✅ | Family and Duo revalidation | D |
| 11.38 | ✅ | Charm capacity validation | D |
| 11.39 | 🟡 | Prevent resale and repeat value | D |
| 11.40 | ✅ | Legacy rebuild without invented history | D |
| 11.41 | ✅ | Isolate permanent refunds | D |
| 12.01 | ✅ | R&D destination | E |
| 12.02 | ✅ | Three distinct legal procedures when feasible | E |
| 12.03 | ✅ | Fewer when constrained | E |
| 12.04 | ✅ | Decline | E |
| 12.05 | ✅ | One confirmed operation | E |
| 12.06 | ✅ | No mandatory currency | E |
| 12.07 | ✅ | Sacrifice destroys to strengthen | E |
| 12.08 | ✅ | Equivalent cross-family Conversion | E |
| 12.09 | ✅ | Compatible randomized Experimentation | E |
| 12.10 | ✅ | Disclosed risk | E |
| 12.11 | 🟡 | Refine chosen property | E |
| 12.12 | ✅ | Consequence preview | E |
| 12.13 | 🟡 | Preserve caps and trigger limits | E |
| 12.14 | ✅ | Preserve Duo legality | E |
| 12.15 | ⚪ | Transference | E |
| 12.16 | ⚪ | Replication | E |
| 12.17 | ⚪ | Fusion as R&D procedure | E |
| 12.18 | ✅ | Restricted early Lounge | G |
| 12.19 | ✅ | Visible locked access | G |
| 12.20 | ✅ | Earned admission without consuming an exit | G |
| 12.21 | ✅ | Exactly three privileges | G |
| 12.22 | ✅ | Insider Information reveals rewards and encounters | G |
| 12.23 | ✅ | Corporate Restructuring changes future options | G |
| 12.24 | ✅ | Preferential Treatment exclusive benefit | G |
| 12.25 | 🟡 | Revalidate paths and counts | G |
| 12.26 | 🟡 | Revalidate pending events, secret links and votes | G |
| 12.27 | ✅ | Protect settled Nodes | G |
| 12.28 | ✅ | Personal versus group scope | G |
| 12.29 | ⚪ | Exact Lounge career gate | G |
| 13.01 | ✅ | Question-mark destination | H |
| 13.02 | ✅ | Encounters | H |
| 13.03 | ✅ | Dilemmas | H |
| 13.04 | ✅ | Contracts | H |
| 13.05 | ✅ | Discoveries | H |
| 13.06 | ✅ | Wildcards | H |
| 13.07 | ✅ | Prefer unseen | H |
| 13.08 | ✅ | No same-run repeat | H |
| 13.09 | ✅ | Remaining reachable targets | H |
| 13.10 | ✅ | Capability and prior-choice checks | H |
| 13.11 | ✅ | Decline material risk | H |
| 13.12 | ✅ | Ability and Charm conditions | H |
| 13.13 | ✅ | Resource conditions | H |
| 13.14 | ✅ | Profession, rank and knowledge conditions | H |
| 13.15 | ✅ | Immediate effect | H |
| 13.16 | ✅ | Temporary effect | H |
| 13.17 | ✅ | Run-long effect | H |
| 13.18 | 🟡 | Persistent discovery or unlock | H |
| 13.19 | ✅ | Stable effect ID and prerequisites | H |
| 13.20 | ✅ | Expiration | H |
| 13.21 | ✅ | Cancellation | H |
| 13.22 | 🟡 | Exactly-once resolution | H |
| 13.23 | ✅ | Invalid target recovery | H |
| 13.24 | 🟣 | Return committed equipment | H |
| 13.25 | ✅ | Delayed payoff | H |
| 13.26 | ✅ | Recurring character | H |
| 13.27 | ✅ | Brief skippable interaction | H |
| 14.01 | ✅ | Wager from first eligible Room | I |
| 14.02 | ✅ | Compatible achievable objective | I |
| 14.03 | ✅ | Disclose stake and return | I |
| 14.04 | ✅ | Personal acceptance and settlement | I |
| 14.05 | ✅ | Overtime after first Assignment | I |
| 14.06 | ✅ | Replace one Assignment | I |
| 14.07 | ✅ | Keep three to five rooms | I |
| 14.08 | ✅ | Profession-specific change | I |
| 14.09 | ✅ | Preview danger and higher payout | I |
| 14.10 | ✅ | Preserve normal alternative | I |
| 14.11 | 🟡 | Ordinary opponent defeat gate | J |
| 14.12 | 🟡 | Review preview and opt-in | J |
| 14.13 | ✅ | Manager Review example | J |
| 14.14 | ✅ | Director Review example | J |
| 14.15 | ✅ | Chief Review example | J |
| 14.16 | 🟡 | Changed mechanics by opponent | J |
| 14.17 | ✅ | Compensation preview | J |
| 14.18 | ✅ | Discovery combinations | I |
| 14.19 | ✅ | Compatible stacking | I |
| 14.20 | ✅ | Reject contradictions | I |
| 14.21 | ✅ | Group escalation ballot | J |
| 14.22 | 🟡 | Exactly-once compensation | J |
| 15.01 | ✅ | Accessible secrets | K |
| 15.02 | ✅ | Intermediate secrets | K |
| 15.03 | ✅ | Obscure secrets | K |
| 15.04 | ✅ | Knowledge-first access | K |
| 15.05 | ✅ | Explicit progression gates | K |
| 15.06 | 🟡 | Discovery retained on failure | K |
| 15.07 | ✅ | Procedural Proficiency | K |
| 15.08 | ✅ | Execution Mastery | K |
| 15.09 | ✅ | Reachable clues and solutions | K |
| 15.10 | ✅ | Solo alternative | K |
| 15.11 | ✅ | Observation puzzle | K |
| 15.12 | ✅ | Interaction or execution puzzle | K |
| 15.13 | ✅ | Multi-run clue | K |
| 15.14 | ✅ | Hidden Node reveal | K |
| 15.15 | ✅ | Hidden Connection edge | K |
| 15.16 | 🟡 | Detour with intended return | K |
| 15.17 | 🟡 | Hidden Replacement with equivalent duties | K |
| 15.18 | ✅ | Discovered Assignment shortcut | K |
| 15.19 | 🟡 | No skipped payout | K |
| 15.20 | 🟡 | No skipped progression | K |
| 15.21 | 🟡 | No skipped Wager | K |
| 15.22 | ✅ | Keep mandatory fights | K |
| 15.23 | ✅ | Separate skipped and cleared counts | K |
| 15.24 | ✅ | Reusable milestone hook | K |
| 15.25 | ⚪ | Endless mode | K |
| 15.26 | ⚪ | Formal speedrun categories | K |
| 15.27 | ✅ | Mundane gateway and direct departure | L |
| 15.28 | ✅ | Progression-gated permanent refunds | L |
| 15.29 | ✅ | Multiple unlockable Crossroads variants | L |
| 15.30 | ✅ | Mundane variant fallback after unlock | L |
| 15.31 | 🟡 | Persistent environmental accomplishments | L |
| 15.32 | ✅ | Rescued employees | L |
| 15.33 | 🟡 | Persistent discoveries in scenery | L |
| 15.34 | 🟡 | Visible evolution across runs | L |
| 15.35 | ✅ | Retain exits without extra node or forced visit | L |
| 16.01 | ✅ | Disguised employees | M |
| 16.02 | ✅ | Supernatural encounters | M |
| 16.03 | 🟡 | Recurring NPC progression | M |
| 16.04 | ✅ | Friendly mimic | M |
| 16.05 | ✅ | Mischievous mimic | M |
| 16.06 | ✅ | Hostile mimic | M |
| 16.07 | ✅ | Observable tells | M |
| 16.08 | ✅ | Break Room exclusion | M |
| 16.09 | ✅ | Secret management | M |
| 16.10 | 🟡 | Compatible replacement counts once | M |
| 16.11 | ✅ | Optional extra cannot double-count | M |
| 16.12 | ✅ | Repeatable distinct reward | M |
| 16.13 | ✅ | First-time unlock | M |
| 16.14 | 🟡 | Exclusive Power support | M |
| 16.15 | 🟡 | Exclusive Charm support | M |
| 16.16 | ✅ | Cosmetic rewards | M |
| 16.17 | 🟡 | Permanent discoveries | M |
| 16.18 | ✅ | Live versus pending content inventory | M |
| 16.19 | ✅ | Employee Profile | N |
| 16.20 | ✅ | Recipe Book inside Personnel File | N |
| 16.21 | ✅ | Employment History | N |
| 16.22 | 🟡 | Crossroads entry | N |
| 16.23 | ✅ | Pause entry | N |
| 16.24 | 🟡 | Performance Reviews section | N |
| 16.25 | ✅ | Training Manual | N |
| 16.26 | ✅ | Employee Directory | N |
| 16.27 | 🟡 | Management Directory | N |
| 16.28 | ✅ | Corporate Assets | N |
| 16.29 | ✅ | Confidential Files | N |
| 16.30 | ✅ | Public visibility | N |
| 16.31 | ✅ | Classified hints | N |
| 16.32 | ✅ | Redactions | N |
| 16.33 | ✅ | Unlisted entries | N |
| 16.34 | 🔵 | No leaks via labels or totals | N |
| 16.35 | ✅ | Career accomplishments | O |
| 16.36 | ✅ | Combat accomplishments | O |
| 16.37 | ✅ | Professional accomplishments | O |
| 16.38 | ✅ | Experimental accomplishments | O |
| 16.39 | ✅ | Exploration accomplishments | O |
| 16.40 | ✅ | Investigation accomplishments | O |
| 16.41 | ✅ | Social accomplishments | O |
| 16.42 | 🟡 | Management accomplishments | O |
| 16.43 | ✅ | Overtime accomplishments | O |
| 16.44 | ✅ | Efficiency accomplishments | O |
| 16.45 | ✅ | Cooperation accomplishments | O |
| 16.46 | 🟣 | Competitive accomplishments | O |
| 16.47 | 🟡 | Content rewards by accomplishment | O |
| 16.48 | ✅ | Functionality rewards by accomplishment | O |
| 16.49 | ✅ | Cosmetic awards | O |
| 16.50 | ✅ | Prestige accolades | O |
| 16.51 | ✅ | Permanent raw stats concentrated in Workshop | O |
| 16.52 | ✅ | Optional investigation path | O |
| 16.53 | 🟡 | Linked clues across runs | O |
| 16.54 | ✅ | Visible progress | O |
| 16.55 | ✅ | Recover missed clues | O |
| 16.56 | ✅ | Progress without blocking promotions | O |
| 16.57 | ⚪ | Founder explanation | O |
| 16.58 | ⚪ | Investigation ending | O |
| 16.59 | ⚪ | Final investigation reward | O |
| 17.01 | ✅ | Frame rollback machinery | P |
| 17.02 | ✅ | Temporary campaign link grace | P |
| 17.03 | ✅ | Guest waits for next run when joining late | P |
| 17.04 | 🟡 | Authoritative payment and offer identities | P |
| 17.05 | ✅ | Map revision and transition continuity | P |
| 17.06 | 🟡 | Personal profile isolation | P |
| 17.07 | 🟡 | Shared consequence votes | P |
| 17.08 | 🟡 | Shared risk votes | P |
| 17.09 | ✅ | Personal respec, activity and Wager ownership | P |
| 17.10 | 🟡 | Stable unlock and event outcomes | P |
| 17.11 | 🟡 | Mixed-progression access policy | P |
| 17.12 | 🟡 | Refresh restores live campaign seed and position | Q |
| 17.13 | 🟡 | Recover pending offers and obligations | Q |
| 17.14 | 🟡 | Separate persistent discovery history | Q |
| 17.15 | 🔵 | Campaign transport and relay fallback | P |
| 17.16 | 🔵 | Disconnect and rejoin continuity | P |
| 17.17 | 🔵 | Device synchronization without drift | P |
| 17.18 | 🔵 | Simultaneous independent routes under load | P |
| 17.19 | ✅ | Existing keyboard input | P |
| 17.20 | ✅ | Touch input and HUD | P |
| 17.21 | ✅ | Pause return for existing play | P |
| 17.22 | 🟡 | New service UI and return paths | P |
| 17.23 | 🔵 | Physical mobile layout and performance | P |
| 17.24 | 🔵 | Camera, touch and focus recovery | P |


---

## Archive through 3485b56

These earlier findings, line numbers and instructions apply to previous revisions. Use the current index above or in [Audit 2](BBI-Audit-2.md) for status.

## Fix review · f3cd6b7 · Testing 1 still on hold

[Reviewed source](https://github.com/Skuhm/Baird-Bash-Inc./commit/f3cd6b7326c423fd569b0eb79300a89c479a7bca) · [Implementation report](BBI-Audit-2-Fixes.md). This table supersedes corresponding historical rows below. All HTML lines here refer to this commit. Public index.html matched its SHA-256 `3f183a284e63b49e83af5747057b8c275d9f340a89231461aaa5970d9dddb7f8`. This establishes delivery of inline code only. No new public client session was attempted. Earlier percentages are historical. This targeted review does not rescore the full matrix.

Independent Node runs passed 91/91 standalone checks, 33/33 extracted-function checks in tests/audit2-cases.cjs and 15/15 simulated checks across five conditions in tests/join-diag.cjs. Claude reports additional suite results. The updated 3-way and Teams pilots were not independently rerun here.

| Requirement | Status | Trace and limit |
|---|---|---|
| 04.26, 07.97 kill credit and payout | ✅ | bossWon flows through FLOW (19563), Chairman, zone, Keeper and stop completion (19665, 19725, 19772, 19912–19919). wkBossDepth excludes final (21731, 21813, 30000). pzEnd reads defeats at 28035. Route advancement can still count a failed encounter. |
| 04.27 early termination | ✅ | possession-rules.js 40–58 and inline fallback at 22449 choose the eligible time leader on a short run. pzEnd 28029–28038 guards the event. The hero wins only if among tied leaders, otherwise turn order breaks the tie. Lobby 28126 omits this latter case. MULTIPLAYER.md 33 leaves the policy open. |
| 02.31 refusal, 02.28 ownership, 02.30 departure | ✅ refusal, 🟡 ownership, 🟣 departure | mwCmd 27336–27345 reserves the owner's pass and sends their seat. mwGiveBack and mwOwedIn 27305–27313 restore refused passes at 27366–27398. The partner can still spend the leader's pass without a separate grant. The leader still cannot leave with a live resident partner (27343). |
| 02.44 three-seat FFA | ✅ | invasion-rules.js 13–15 and embedded start at 31163 now agree. This is rules parity only. |
| 03.09 recovery purchases | 🟡 | healMates and buyHeal 29763–29786 exclude rival seats and preserve allied benefits. The price key changes with roster composition (see repair queue). Heart rewards and Boss Feast use separate paths at 23265–23275, 29137 and 29334. Do not extrapolate shop isolation to all healing. |
| Public join diagnostics | ✅ waiting, 🔵 actual join | joinWhy 25273, netCheckLine 25299, netReport 25307–25312 and netCheckUi 25353–25362. Host 25394 and waiting guest 25403 have copy controls. An accepted guest who has seen the host loses the control. Simulated direct and relay reports excluded room codes and peer IDs. Reports include time and browser information. |
| Boot errors and wallet copy | ✅ wiring, 🔵 device verification | 1020–1021, cantStart 1379–1389 and renderer 1622–1623 distinguish missing engine from WebGL failure. Updated guest wording at 25404. Claude attributes the earlier failure to unavailable graphics. |

### Concurrent changes seen in this revision

- 🟡 Task 10 now has live branching and previews. newRun 7173, mapWanted and mapPref 21088–21100, mapInfo and mapDraw 21140–21152, rbMapRoute 26997. The branching route still requires a preference such as `?route=map`. world-route.test.cjs 36–189 checks counts, exits, forks and previews. Corporate Directors in the fixture at 190 are not a shipped roster. 🟠 career and identity at 20009–20018 have no direct gameplay call sites found. Passing metadata tests at 240 does not establish player promotions.
- 🟡 Task 11 now includes Break Room recovery and activities (29431–29477), Closet inventory, reservations and buybacks (29507–29560), personal offer records (23311, 29323, 29412–29422) and purchase history (29915–29930). 🟠 Lost & Found has a gated interface at 29618 and rebuild logic through 29741. No gameplay caller found for lfGrant (29569) or lostFoundOpen. Task 15 access remains pending. Service tests invoking the gate directly cannot establish discovery.
- tests/services.cjs passed three of four unmodified runs. One failed because no eligible charm was listed. Exact funds succeeded even in that run. With one eligible charm supplied in a separate scratch fixture, the full inventory blocked purchase correctly. No game or repository test file was changed.

## Historical evidence through 6627b92

## Task 9 follow-up · hold Testing 1

This section updates the historical matrix below. Reviewed [6627b92](https://github.com/Skuhm/Baird-Bash-Inc./commit/6627b928fc860bea8d2c82054f8d2e0184ab80d7), which adds only [Claude’s report](BBI-Task-9-Audit.md) to ed33fc9. Line numbers here use 6627b92. Original evidence links remain pinned to 791ec17. The 38.1% figure is the original coverage baseline, not a new score or gameplay pass rate.

**Public deployment.** Both [public files](https://skuhm.github.io/Baird-Bash-Inc./) matched main byte for byte. SHA-256 for index.html was `c495ca557e2c6938904abf5bcf792b7f50480a4f49e11396b51490c2751a49b1` and for lib/three.min.js was `9274bbcec8d96168626c732b5d31c775aa8cfb7eaa0599bec0c175908a2c1ce2`. These files cannot distinguish two commits with identical content.

| Check | Evidence and limit |
|---|---|
| ✅ Engine fallback wired | index.html 998–999 loads the bundled copy if THREE is absent. Two public Chrome tabs reached the title and Friends menu. Which engine source succeeded is unknown. Missing THREE (1355) and renderer failure (1588–1589) share the same error panel (708–709), so the earlier failure cannot be attributed to the CDN alone. |
| 🟡 Public campaign join | Friends → PvP campaign → Host issued a Duel code. The second tab found the code but never joined. The host stayed at one player. The guest displayed a backup relay failure. This was one browser on one network. Lines 24000–24006, 24114 and 24632–24633 show the message can follow a direct retry count. It does not diagnose the relay. No public fight verified. |
| 🟣 Lobby instructions | The generic lobby says gold is shared (24733, also 24717 on join), contradicting the Duel setup (28166) and the individual wallet design (22442). |
| 🔵 Final combat | Hub exceptions for swings, shooting, buffs and world updates now exist at 8400, 20764, 28851 and 28856. Claude reports 7/7 checks. tests/matches.cjs 293–335 runs a two-seat Duel with medic assistance, forces both campaign wins, then checks builds and winner. This supports the final fight path, leaving natural completion, 3-way, FFA and Teams open. |
| 🟣 Existing regressions | Independently reran all 68 standalone checks successfully and reproduced all four [isolated cases](BBI-Audit-2-Remediation.md) on this revision. The standalone three-seat invasion mismatch remains. Successful mode smoke checks do not settle these cases. |

Treat the reported pilot failures as unresolved coverage. Assisted bot timings exclude capped encounters and cannot establish unaided campaign completion or economy balance. No change to Planning 3 implementation was present in this delta.

## Earlier audit record

**Hold Testing 1.** Audited [main at 791ec17c33daf68d07fa75da2a373515f901a8cb](https://github.com/Skuhm/Baird-Bash-Inc./commit/791ec17c33daf68d07fa75da2a373515f901a8cb). Read-only inspection of source, public artifact and test code on December 18, 2026 Pacific time. No game execution or gameplay testing. Findings stop at this revision. Work in other sessions, local edits and later commits are outside this snapshot.

[Repair queue](BBI-Audit-2-Remediation.md) · [Testing 1 handoff](BBI-Testing-1-Handoff.md)

## What the player can reach

**Follow-up to ef003e5.** The previous audit commit was 27d6598. This pass compared the full tree and public artifact, traced changed gameplay and mapped unchanged evidence to the new source. ONLINE-PVP.md changed. The other design sources and Planning 3 scope are unchanged. Four additional checks 04.26–29 cover new edge cases. Previous scores used 563 eligible checks.

1. **Use Friends → PvP campaign → Match.** MW_PICKS at 28145 includes Duel, Co-op, 3-way, FFA, Teams, PvPvE, Possession and Arena. The separate Arena button at 767 and 30823 still opens the quick simulation. Testers can easily enter the wrong Arena. Campaign Duel uses newRun, but rival hits still bypass much of strike.
2. **Possession now controls actual enemies.** A killing blow can transfer the hero body and retained room. Boss counts can include failed encounters. Time mode has no terminal result if a campaign ends before any seat reaches its target. These are code-path findings. Reproduce them before attributing a live failure.
3. **Campaign Arena has real encounters.** Four distinct sectors draw from six supported zones. Drum and Plunge are excluded. The inner rooms have minis and the center uses Chairman attack logic with selected influences. Kill attribution and reward fallback still need work.
4. **Shared choices are wired.** On the classic route and the host-selected branching map, room pads and gates feed DoorVotes. Guest-supported splits and strict majorities are handled. The 8-second participation deadline, 0.6-second confirmation, host-sized bracket and all-guest ties are implementation choices for review. A fresh profile still takes classic routing. The host must use `?route=map` or its saved preference. All generated management rows still funnel to single opponents.
5. **Personal wallets remain connected.** Healing can affect rival seats. Tickets can move before acceptance. No complete persisted campaign transaction was found. Workshop still has 31 ranks totaling 19,000 shards.
6. **Planning 3 remains the largest gap.** KINDS at 19921 still contains only Start, stretch, merchant, mini, main and Chairman. No added services, escalation, secret routing, dossier or investigation reached the player.

## Deployment identity and scope

| Check | Observation |
|---|---|
| Source | GitHub main resolved through the connector. All extracted blobs verified against the recursive tree by Git object hash. |
| [Public game](https://skuhm.github.io/Baird-Bash-Inc./) | GET of the root returned the same 1,933,926 bytes as index.html. Network build 3 at line 740. SHA-256 `6d68f071fa870151f6d7c468b4548159b814de2e2308b99e9cd8078c09437065`. |
| What that proves | All inline code described below was served, including disabled, opt-in and legacy paths. The HTML alone cannot identify a unique commit if only tests or docs changed. No public client, device, signaling, CDN availability or room outcome verified. |
| Assets | Inline procedural geometry and poses, SVG map and DOM menus. Three.js r128 from cdnjs at 998. PeerJS 1.5.5 and MQTT 5.17.0 dynamically loaded at 23909–23918. No separate production game bundle. Screen recording and test pilots are not runtime assets. No playable asset bindings found for missing P3 content. |
| Duplicated rules | CampaignMap, ArenaRules, DoorVotes and PossessionRules bodies match campaign-map.js, arena-rules.js, door-votes.js and possession-rules.js. Inline InvasionRules permits three FFA seats where invasion-rules.js line 14 does not. Active campaign travel uses mwCmd and mwArrive. Independent module tests cannot certify that path. |

## Source decisions

- BBI-Claude-Tasks.md lines 9–72 governs the first nine tasks. MULTIPLAYER.md lines 3–47 and 64–80 supersede quick-mode descriptions in ONLINE-PVP.md, NETWORK.md and older PVP.md. BBI-PvP-Deployment-Audit.md lines 6–68 supplies historical failure cases. Retain local play and invitation codes. No matchmaking requirement.
- BBI-Campaign-Handoff.md and BBI-World-Map-Plan.md replace DESIGN.md’s earlier fixed route. Planning 1 and 2 decision excerpts support permanent cumulative categories, locked refunds, guest-backed ties, independent zone mechanics and six exact brackets. Planning 3 supersedes universal boss convergence, the earlier hold on Mystery and the old 18-event roster. Managers branch, Directors can merge, Chief converges. No cross-zone effects except deliberate hybrids.
- WORKSHOP.md §§1–3, 5–6 overrides the old 241-price proposal. Original receipts remain relevant. DESIGN.md’s 39 random Charms and WORKSHOP.md’s six Duos predate the expanded catalog. BBI-Charm-Progression.md and BBI-Duo-Design.md distinguish experiments from adopted mechanics. BBI-Duo-Routes.json explicitly describes fixtures. Keep current five starting slots. Do not apply another 10×.
- Planning 3 and Audit 1 were cross-checked against available project excerpts and handoffs. Conversation retrieval was selective, not a full transcript export. The repository lacked **BBI-Claude-Tasks-10-18.md** and **BBI-Planning-3-Handoff.md**. The audit used saved copies and the earlier BBI-Planning-3.md transition note. The [task queue](BBI-Claude-Tasks-10-18.md) and [handoff](BBI-Planning-3-Handoff.md) have since been added unchanged with the [regression findings](BBI-Audit-2-Remediation.md). Requirements are reproduced as checks below. Task 18’s BBI-Planning-3-Audit.md was absent and outside the requested implementation scope.
- P3 handoff line ranges by task are 7–14, 16–20, 22–25, 27–30, 32–36, 38–42, 44–49 and 51–54. The current instruction moves gameplay proof to Testing 1. Unapproved examples, Phase 4.5 distribution, Phase 5 balance and Phase 7 endgame do not count as failures. Look 4 art and generator replacement are separate. Existing animation integration remains in scope.

| Saved source absent from Git | SHA-256 |
|---|---|
| BBI-Claude-Tasks-10-18.md | `fd16b5ac536a19b2d7ed068548e4f1139d63dc1b4847f7bd78e122256df81bf8` |
| BBI-Planning-3-Handoff.md | `70ccb511f640df164231ecf1b0ef3c03b05e6f8f3805eef183570fd2968e1299` |
| BBI-Planning-3.md | `e3a1c6386e30c866224f20b593fe00437bb2a854aa6d0a4336723a68789c0ee1` |

## How to read the percentages

Each numbered check has one classification. Strict credit equals green checks divided by all checks except white, including runtime unknowns in the denominator with zero credit. No fraction for partial or gated work. Row counts reflect decomposition, not engineering effort, quality or observed play success. Task 9 mostly measures evidence, so its percentage is not a gameplay pass rate. Repeated requirements have different scopes, such as the existence of a generator versus its default entry. Catalog traces below expand existing checks without additional weight.

| Status | Meaning |
|---|---|
| ✅ IMPLEMENTED AND INTEGRATED | Reachable caller and effect in the stated scope, established statically |
| 🟡 PARTIALLY IMPLEMENTED | Some required behavior or ownership missing |
| 🟠 IMPLEMENTED BUT DISCONNECTED | No normal path, including developer opt-ins, or wrong simulation |
| 🔴 MISSING | No implementation chain found at the cited integration boundary |
| 🟣 INCORRECT IMPLEMENTATION | Active logic contradicts the contract |
| ⚪ INTENTIONALLY DEFERRED | Open, superseded or outside authorized design |
| 🔵 REQUIRES RUNTIME VERIFICATION | Static evidence cannot decide the outcome |

## By task

| Scope | ✅ | 🟡 | 🟠 | 🔴 | 🟣 | ⚪ | 🔵 | Credit | Strict |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 · Real campaign Duel | 12 | 0 | 0 | 0 | 1 | 0 | 3 | 12/16 | 75.0% |
| 2 · Invasions | 31 | 2 | 0 | 0 | 4 | 0 | 7 | 31/44 | 70.5% |
| 3 · Co-op and competitive modes | 20 | 6 | 3 | 7 | 1 | 2 | 3 | 20/40 | 50.0% |
| 4 · Possession and Arena | 20 | 3 | 0 | 0 | 2 | 1 | 3 | 20/28 | 71.4% |
| 5 · Encounters | 13 | 0 | 5 | 0 | 0 | 0 | 10 | 13/28 | 46.4% |
| 6 · Branching map | 3 | 3 | 16 | 0 | 0 | 0 | 1 | 3/23 | 13.0% |
| 7 · Progression and builds | 92 | 7 | 0 | 0 | 0 | 3 | 12 | 92/111 | 82.9% |
| 8 · Votes | 4 | 1 | 1 | 0 | 0 | 1 | 1 | 4/7 | 57.1% |
| 9 · Integrated proof | 1 | 0 | 0 | 0 | 0 | 0 | 12 | 1/13 | 7.7% |
| 10 · World and routing | 5 | 0 | 4 | 15 | 5 | 5 | 0 | 5/29 | 17.2% |
| 11 · Services and history | 6 | 2 | 0 | 33 | 0 | 0 | 0 | 6/41 | 14.6% |
| 12 · R&D and Lounge | 0 | 0 | 0 | 25 | 0 | 4 | 0 | 0/25 | 0.0% |
| 13 · Mystery | 0 | 0 | 0 | 27 | 0 | 0 | 0 | 0/27 | 0.0% |
| 14 · Optional difficulty | 0 | 0 | 0 | 22 | 0 | 0 | 0 | 0/22 | 0.0% |
| 15 · Discovery and Crossroads | 2 | 0 | 0 | 31 | 0 | 2 | 0 | 2/33 | 6.1% |
| 16 · Encounters and records | 1 | 7 | 0 | 48 | 0 | 3 | 0 | 1/56 | 1.8% |
| 17 · Integration and recovery | 6 | 3 | 0 | 9 | 0 | 0 | 6 | 6/24 | 25.0% |
| **All** | 216 | 34 | 29 | 217 | 13 | 21 | 58 | 216/567 | 38.1% |

## By subsystem

| Scope | ✅ | 🟡 | 🟠 | 🔴 | 🟣 | ⚪ | 🔵 | Credit | Strict |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Campaign PvP | 12 | 0 | 0 | 0 | 1 | 0 | 3 | 12/16 | 75.0% |
| Invasions | 31 | 2 | 0 | 0 | 4 | 0 | 7 | 31/44 | 70.5% |
| Shared play | 17 | 2 | 0 | 0 | 1 | 0 | 3 | 17/23 | 73.9% |
| Host rules | 3 | 4 | 3 | 7 | 0 | 2 | 0 | 3/17 | 17.6% |
| Possession | 8 | 0 | 0 | 0 | 2 | 1 | 1 | 8/11 | 72.7% |
| Arena | 12 | 3 | 0 | 0 | 0 | 0 | 2 | 12/17 | 70.6% |
| Encounters | 13 | 0 | 5 | 0 | 0 | 0 | 10 | 13/28 | 46.4% |
| Route graph | 3 | 3 | 16 | 0 | 0 | 0 | 1 | 3/23 | 13.0% |
| Workshop | 40 | 3 | 0 | 0 | 0 | 0 | 3 | 40/46 | 87.0% |
| Builds | 34 | 3 | 0 | 0 | 0 | 3 | 3 | 34/40 | 85.0% |
| Discovery benefits | 17 | 0 | 0 | 0 | 0 | 0 | 5 | 17/22 | 77.3% |
| Settlement | 1 | 1 | 0 | 0 | 0 | 0 | 1 | 1/3 | 33.3% |
| Navigation | 4 | 1 | 1 | 0 | 0 | 1 | 1 | 4/7 | 57.1% |
| Verification | 1 | 0 | 0 | 0 | 0 | 0 | 12 | 1/13 | 7.7% |
| World | 5 | 0 | 0 | 12 | 0 | 4 | 0 | 5/17 | 29.4% |
| Hybrid routing | 0 | 0 | 4 | 3 | 5 | 1 | 0 | 0/12 | 0.0% |
| Break Room | 0 | 0 | 0 | 11 | 0 | 0 | 0 | 0/11 | 0.0% |
| Utility Closet | 6 | 1 | 0 | 6 | 0 | 0 | 0 | 6/13 | 46.2% |
| Respec | 0 | 1 | 0 | 16 | 0 | 0 | 0 | 0/17 | 0.0% |
| R&D | 0 | 0 | 0 | 14 | 0 | 3 | 0 | 0/14 | 0.0% |
| Lounge | 0 | 0 | 0 | 11 | 0 | 1 | 0 | 0/11 | 0.0% |
| Mystery | 0 | 0 | 0 | 27 | 0 | 0 | 0 | 0/27 | 0.0% |
| Escalation | 0 | 0 | 0 | 22 | 0 | 0 | 0 | 0/22 | 0.0% |
| Secrets | 0 | 0 | 0 | 24 | 0 | 2 | 0 | 0/24 | 0.0% |
| Crossroads | 2 | 0 | 0 | 7 | 0 | 0 | 0 | 2/9 | 22.2% |
| Secret encounters | 0 | 0 | 0 | 18 | 0 | 0 | 0 | 0/18 | 0.0% |
| Personnel File | 1 | 7 | 0 | 25 | 0 | 0 | 0 | 1/33 | 3.0% |
| Investigation | 0 | 0 | 0 | 5 | 0 | 3 | 0 | 0/5 | 0.0% |
| Recovery | 3 | 3 | 0 | 8 | 0 | 0 | 4 | 3/18 | 16.7% |
| Controls | 3 | 0 | 0 | 1 | 0 | 0 | 2 | 3/6 | 50.0% |
| **All** | 216 | 34 | 29 | 217 | 13 | 21 | 58 | 216/567 | 38.1% |

## Implementation matrix

Every L reference points into the pinned index.html unless a different path is named. Consecutive checks sharing a trace use the same evidence key. For absence findings the evidence identifies the dispatch, schema, action or UI checked. No nonexistent line number is assigned. A green scoped check does not override a missing parent path. Job IDs connect each check to the other documents.

### 1 · Real campaign Duel

| ID | Status | Requirement | Trace | Job |
|---|---|---|---|---|
| 01.01 | ✅ | Friends entry and room codes | E1.1 | P0-01 |
| 01.02 | ✅ | Default Duel with exactly two seats | E1.1 | P0-01 |
| 01.03 | ✅ | Real campaign opening per side | E1.2 | P0-01 |
| 01.04 | ✅ | Independent room state and routes | E1.2 | P0-01 |
| 01.05 | ✅ | Separate Duel builds and wallets | E1.2 | P0-01 |
| 01.06 | ✅ | Real enemies, objectives and rewards | E1.2 | P0-01 |
| 01.07 | ✅ | Completion wait instead of wave timer | E1.3 | P0-01 |
| 01.08 | ✅ | Final confrontation carries builds | E1.3 | P0-01 |
| 01.09 | ✅ | Result and draw display | E1.3 | P0-01 |
| 01.10 | ✅ | No PvP shards or milestones | E1.3 | P0-01 |
| 01.11 | 🟣 | Full build interactions against rival heroes | E1.4 | P0-01 |
| 01.12 | ✅ | Fallback regression source | E1.5 | P0-01 |
| 01.13 | ✅ | Host result regression source | E1.5 | P0-01 |
| 01.14 | 🔵 | Two independent browsers with roles reversed | E1.6 | P0-01 |
| 01.15 | 🔵 | Non-Crawl control and hazard fidelity | E1.6 | P0-01 |
| 01.16 | 🔵 | Both results and lobby rematch under lag | E1.6 | P0-01 |

- **E1.1** [L766,24440–24491,28010–28032,28145–28154,28218–28224](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L766) · onlineBtn opens room lobby. mwNeed checks count before rbHostBegin.
- **E1.2** [L26310–26319,26362–26365,27045–27092,7111–7142,26786–26857](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L26310) · mwCfg assigns one world each. mwBuild calls newRun, snapshots and swaps whole games via rbSave and rbLoad. Both start from one seed.
- **E1.3** [L26754–26769,26877–26925,27075–27079,20990–20991](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L26754) · mwEval waits for all survivors or one team. mwFinal imports blobs. mwFinish bypasses metaRunEnd. Empty runId blocks wkEvent.
- **E1.4** [L3759–3761,8443–8444,20672–20684,7535–7559,7741–7806](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L3759) · vsHit uses calcHit and subtracts HP. It bypasses strike, directCharms, synDebit, synResolve and status follow-ups. Ordered multipliers survive, trigger chains do not follow this path.
- **E1.5** [L31663–31675,26909–26925](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L31663) · Immediate result handling. tests/duel-fallback.cjs lines 1–3 and tests/result-sync.cjs lines 1–6 target both defects.
- **E1.6** [L26441–26454,26909–26925](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L26441) · tests/duel-browser.cjs lines 1–18,120,230–249,357 uses local signaling, pilots and optional healing enabled by default. Live evidence outstanding.

### 2 · Invasions

| ID | Status | Requirement | Trace | Job |
|---|---|---|---|---|
| 02.01 | ✅ | Visitor Pass · 20 run gold | E2.1 | P0-02 |
| 02.02 | ✅ | Visitor Pass · rivals | E2.1 | P0-02 |
| 02.03 | ✅ | Visitor Pass · enemy targeting set to ignore | E2.1 | P0-02 |
| 02.04 | ✅ | Visitor Pass · retreat free | E2.1 | P0-02 |
| 02.05 | ✅ | Bounty Notice · 10 run gold | E2.1 | P0-02 |
| 02.06 | ✅ | Bounty Notice · marked resident | E2.1 | P0-02 |
| 02.07 | ✅ | Bounty Notice · enemy targeting set to attack | E2.1 | P0-02 |
| 02.08 | ✅ | Bounty Notice · retreat free | E2.1 | P0-02 |
| 02.09 | ✅ | Overtime Contract · 12 run gold | E2.1 | P0-02 |
| 02.10 | ✅ | Overtime Contract · rivals | E2.1 | P0-02 |
| 02.11 | ✅ | Overtime Contract · enemy targeting set to ignore | E2.1 | P0-02 |
| 02.12 | ✅ | Overtime Contract · retreat locked while defended | E2.1 | P0-02 |
| 02.13 | ✅ | Eviction Order · 8 run gold | E2.2 | P0-02 |
| 02.14 | ✅ | Eviction Order · hostile invaders with three sides | E2.2 | P0-02 |
| 02.15 | ✅ | Eviction Order · enemy targeting set to attack | E2.2 | P0-02 |
| 02.16 | ✅ | Eviction Order · retreat free and automatic on clearance | E2.2 | P0-02 |
| 02.17 | ✅ | No separate Duel allowance | E2.3 | P0-02 |
| 02.18 | ✅ | Shop affordability and enable toggle | E2.3 | P0-02 |
| 02.19 | ✅ | Attacked home departure block | E2.3 | P0-02 |
| 02.20 | ✅ | Defender warning | E2.3 | P0-02 |
| 02.21 | ✅ | Refused solo join keeps ticket | E2.3 | P0-02 |
| 02.22 | ✅ | Consume once on accepted spawn | E2.3 | P0-02 |
| 02.23 | ✅ | Empty home freeze | E2.4 | P0-02 |
| 02.24 | ✅ | Restore lead position and damage | E2.4 | P0-02 |
| 02.25 | ✅ | No stale attacks from absent fighters | E2.4 | P0-02 |
| 02.26 | ✅ | Invader death eliminates | E2.4 | P0-02 |
| 02.27 | ✅ | Visitor loot and pick suppression | E2.4 | P0-02 |
| 02.28 | 🟣 | Shared-home ticket ownership | E2.5 | P0-02 |
| 02.29 | ✅ | Any teammate can buy | E2.6 | P0-02 |
| 02.30 | 🟣 | Any teammate can depart | E2.5 | P0-02 |
| 02.31 | 🟣 | Stale shared visit preserves original ownership | E2.5 | P0-02 |
| 02.32 | 🟡 | One traveling wallet and combat state | E2.7 | P0-02 |
| 02.33 | ✅ | Multiple simultaneous intruders | E2.8 | P0-02 |
| 02.34 | ✅ | Three hostile sides | E2.8 | P0-02 |
| 02.35 | ✅ | Occupied home continues under teammate | E2.8 | P0-02 |
| 02.36 | 🔵 | Boss death during transfer | E2.9 | P0-02 |
| 02.37 | 🔵 | Last defender falls with multiple visitors | E2.9 | P0-02 |
| 02.38 | 🔵 | Conflicting same-frame kills and retreat | E2.9 | P0-02 |
| 02.39 | 🔵 | Duplicate pickup or payout suppression | E2.9 | P0-02 |
| 02.40 | 🔵 | Every zone respects ticket allegiance | E2.9 | P0-02 |
| 02.41 | 🔵 | Connection loss mid-visit | E2.9 | P0-02 |
| 02.42 | 🟡 | Stable first-contact ownership across visitor changes | E2.10 | P0-02 |
| 02.43 | 🔵 | Final and visitor guest shop exclusion | E2.11 | P0-02 |
| 02.44 | 🟣 | Consistent three-way rule copies | E2.12 | P0-02 |

- **E2.1** [L29985–29989,26314,26615–26628,26646–26681,20658–20667,3699,26711–26721](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L29985) · mwCmd and mwArrive apply ticket rules, mpAllows filters damage, nearest-player selection skips mpIg. Scope is eligible campaign worlds.
- **E2.2** [L29985–29989,26314,26615–26628,26646–26681,20658–20667,3699,26711–26721](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L29985) · mwCmd and mwArrive apply ticket rules, mpAllows filters damage, nearest-player selection skips mpIg. Requires three surviving sides in campaign FFA.
- **E2.3** [L26998–27009,26615–26648,26665–26681](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L26998) · Shop sends T. V checks home, bag and team. Arrival validates resident and slot, decrements, compensates spawn failure and sets mwWarn.
- **E2.4** [L26601–26612,26682–26723,20663–20667,27132–27136,3715,8061](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L26601) · mwSend snapshots home, mwPut restores lead, mwPost clears visitor picks. mpCanHit checks membership and mwDown kills visitors.
- **E2.5** [L26620–26642,27001–27015,26672–26688](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L26620) · Purchase is personal, but the secondary may take the lead ticket before acceptance. Lead departure is blocked with a live partner. Rejection returns the secondary blob without reversing the bag transfer.
- **E2.6** [L19483–19520,22443,22680–22687,26620–26626,26996–27007,28761–28781](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L19483) · BKEYS now includes gold. withP swaps wallets. freshB initializes each seat. mwCmd validates the lead or guest shop and charges walletOf via walletAdd.
- **E2.7** [L26553–26578,19483–19520,7542–7543](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L26553) · mwBlob carries B.gold and bag. MW_SKIP excludes capF and current dash and swing timers. Verify retained versus reset state at each crossing.
- **E2.8** [L27045–27057,28145–28150,26696–26723](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L27045) · mwCfg creates separate or paired worlds. mwPost freezes only homes without residents. Campaign groups are enabled.
- **E2.9** [L26659–26723,26786–26857,26285–26304](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L26659) · Frame queue and rollback require interleaving proof. tests/invasions.cjs and tests/reconnect.cjs lines 1–10 are simulated.
- **E2.10** [L7593–7594,7633–7635,26581–26591](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L7593) · seatBit uses local slot or array position. mwSpawn takes first free slot. A later visitor can inherit a prior mask or pins. Carry stable identity across swaps.
- **E2.11** [L22732–22746,22881–22891,26696–26705,26892–26902,28853–28866](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L22732) · Lead stall checks mwFinal. guestShopTick checks hub and down status but lacks the same condition. Probe before and after guest shop commands.
- **E2.12** [L29985–29996](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L29985) · invasion-rules.js lines 5–14 rejects three wallets while inline InvasionRules accepts trio. Quick rules differ. Campaign uses mwCmd, not that ledger.

### 3 · Co-op and competitive modes

| ID | Status | Requirement | Trace | Job |
|---|---|---|---|---|
| 03.01 | ✅ | Co-op campaign for two to four | E3.1 | P0-03 |
| 03.02 | ✅ | Shared rooms, enemies and bosses | E3.1 | P0-03 |
| 03.03 | ✅ | Separate fighter builds and reward queues | E3.1 | P0-03 |
| 03.04 | ✅ | Individual shop stock and choices | E3.1 | P0-03 |
| 03.05 | ✅ | Down and room rescue | E3.1 | P0-03 |
| 03.06 | ✅ | No ordinary friendly fire or tickets | E3.1 | P0-03 |
| 03.07 | ✅ | Personal co-op gold | E3.2 | P0-03 |
| 03.08 | ✅ | Personal shop debits and sale proceeds | E3.2 | P0-03 |
| 03.09 | 🟣 | Personal recovery spending in rival worlds | E3.3 | P0-03 |
| 03.10 | ✅ | Campaign three-way | E3.4 | P0-03 |
| 03.11 | ✅ | Campaign FFA | E3.4 | P0-03 |
| 03.12 | ✅ | Teams paired co-op | E3.4 | P0-03 |
| 03.13 | ✅ | Teams separate worlds | E3.4 | P0-03 |
| 03.14 | ✅ | Alternating P1+P3 allegiance | E3.4 | P0-03 |
| 03.15 | ✅ | Teams friendly-fire filter | E3.4 | P0-03 |
| 03.16 | ✅ | Shared campaign PvPvE | E3.4 | P0-03 |
| 03.17 | ✅ | Permanent shared elimination | E3.4 | P0-03 |
| 03.18 | ✅ | Last surviving team wins | E3.4 | P0-03 |
| 03.19 | 🟡 | Accurate campaign description | E3.5 | P0-03 |
| 03.20 | 🟡 | Strict two-versus-two roster | E3.6 | P0-03 |
| 03.21 | 🔵 | Survivor retains navigation after lead dies | E3.7 | P0-03 |
| 03.22 | 🔵 | Eligible co-op profiles credited once | E3.7 | P0-03 |
| 03.23 | 🔵 | Solo save isolation across rejoin | E3.7 | P0-03 |
| 03.24 | ✅ | Normal campaign acquisition default | E3.8 | P1-04 |
| 03.25 | ✅ | Independent mode invasions toggle | E3.8 | P1-04 |
| 03.26 | ✅ | Shared-run setting broadcast | E3.8 | P1-04 |
| 03.27 | 🟠 | Campaign balanced preset | E3.9 | P1-04 |
| 03.28 | 🟠 | Campaign unrestricted stacking | E3.9 | P1-04 |
| 03.29 | 🟠 | Campaign base kits | E3.9 | P1-04 |
| 03.30 | 🔴 | Campaign Choose option | E3.10 | P1-04 |
| 03.31 | 🔴 | Campaign Random option | E3.10 | P1-04 |
| 03.32 | 🔴 | Campaign Earn on Hit option | E3.10 | P1-04 |
| 03.33 | 🔴 | Campaign PvP bot fill | E3.10 | P1-04 |
| 03.34 | 🔴 | Host Workshop opt-out in campaign PvP | E3.10 | P1-04 |
| 03.35 | 🟡 | Effective rules before play | E3.11 | P1-04 |
| 03.36 | 🟡 | Waiting and forfeit explanation | E3.11 | P1-04 |
| 03.37 | ⚪ | Final cadence and checkpoint payouts as permanent design | E3.12 | P1-04 |
| 03.38 | ⚪ | Legacy PvP scoring, sabotage, death options, timer and seed policies pending reconciliation | E3.12 | P1-04 |
| 03.39 | 🔴 | Intermittent host trial setting | E3.13 | P1-04 |
| 03.40 | 🔴 | Nonlethal checkpoint return and normal winner pick | E3.13 | P1-04 |
| 03.41 | 🟡 | Approximate rival progress | E3.14 | P1-04 |
| 03.42 | 🟡 | Equal application of host Workshop bonuses | E3.15 | P1-04 |

- **E3.1** [L26310–26319,26367–26377,22478–22507,22680–22759,25952–25968,20668–20673](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L26310) · rbBegin builds residents in one newRun. withP and capture swap builds and queues. Guest mat creates nx.stock. Co-op leaves g.pvp false and RS.mw unset.
- **E3.2** [L19483–19520,22443,22680–22687,26620–26626,26996–27007,28761–28781](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L19483) · BKEYS now includes gold. withP swaps wallets. freshB initializes each seat. mwCmd validates the lead or guest shop and charges walletOf via walletAdd.
- **E3.3** [L19483–19520,22680–22687,22732–22758,28653–28661,28761–28786](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L19483) · buyHeal debits personal gold but increments world healBuys and heals or raises max HP for all nondead g.ps, including rivals.
- **E3.4** [L28145–28150,27045–27057,20658–20667,27132–27156,26754–26767](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L28145) · MW_PREVIEW is empty. mwCfg builds real worlds, mwDown handles teams and elimination, mwEval resolves survivors. Arena quick choices are separate.
- **E3.5** [L766–767,28145–28157](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L766) · Friends still describes every player in a separate run even for shared modes. The lobby explanation is more accurate.
- **E3.6** [L766–767,28145–28157](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L766) · mwNeed accepts three for Teams. PvPvE accepts fewer than four. Confirm the extra sizes. Four-seat configurations exist.
- **E3.7** [L27141–27156,28853–28871,26414–26441,20999–21012,7425–7451,27121–27128](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L27141) · moverP supplies a survivor for doors and openNextPick forwards rewards after lead elimination. Check control, personal credits and rematch.
- **E3.8** [L28058,28158–28195,28212,26310–26317](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L28058) · mwRules and presence carry invasion and pairing flags. newRun uses ordinary power choices.
- **E3.9** [L742–747,27058–27063,30396–30405](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L742) · netGrowth changes quick Battle perks only. mwSanSt has no growth field.
- **E3.10** [L26310–26316,26356,25880,28190–28201](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L26310) · rbHostBegin excludes bots with mwm and copies host ranks unconditionally. No campaign acquisition policy in start packet.
- **E3.11** [L28158–28171,28212,26285–26303](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L28158) · mwRules covers tickets and finals, omits rank sharing and drop conditions.
- **E3.12** [L26754–26769,27045–27063](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L26754) · Final-only wait is implemented. No intermittent alternative, nonlethal award or legacy policy controls. Confirm trial scope against PVP.md lines 51–67 and MULTIPLAYER.md host defaults.
- **E3.13** [L26754–26769,27058–27063,28158–28171](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L26754) · Requested prototype option absent. Final-only is the sole schedule. This does not fix the cadence or balance decision.
- **E3.14** [L26979–26988](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L26979) · mwHud shows finished, away or out, without incremental route depth.
- **E3.15** [L25880,26356,22444–22453,21060–21076,8131–8132](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L25880) · Shared ranks are installed but addGuest initializes vigor and spare without the same Lucky Start or firstRoll path. Second Wind is a world counter. Clarify shared versus per-seat revives.

### 4 · Possession and Arena

| ID | Status | Requirement | Trace | Job |
|---|---|---|---|---|
| 04.01 | ✅ | Online selection | E4.1 | P0-05 |
| 04.02 | ✅ | One hero plus up to three spirits | E4.1 | P0-05 |
| 04.03 | ✅ | Live threat control | E4.1 | P0-05 |
| 04.04 | ✅ | Credited lethal role transfer | E4.2 | P0-05 |
| 04.05 | ✅ | Former hero returns to pool | E4.2 | P0-05 |
| 04.06 | ✅ | Continuing dungeon and role state | E4.2 | P0-05 |
| 04.07 | ✅ | Visible objective | E4.3 | P0-05 |
| 04.08 | ✅ | Empty room and disconnect fallback | E4.3 | P0-05 |
| 04.09 | ⚪ | Exact victory rule and advanced antagonist controls | E4.4 | P0-05 |
| 04.10 | ✅ | Continuous circular world | E4.5 | P1-06 |
| 04.11 | ✅ | Four random distinct sectors | E4.5 | P1-06 |
| 04.12 | ✅ | Optional immediate rush | E4.5 | P1-06 |
| 04.13 | ✅ | Immediate center combat | E4.5 | P1-06 |
| 04.14 | ✅ | Rival locks until all bosses die | E4.5 | P1-06 |
| 04.15 | ✅ | One or two boss draw | E4.5 | P1-06 |
| 04.16 | ✅ | Three random options per milestone | E4.6 | P1-06 |
| 04.17 | 🟡 | Single last-killer award | E4.7 | P1-06 |
| 04.18 | 🟡 | Elimination and last survivor | E4.8 | P1-06 |
| 04.19 | ✅ | Outer zone objective | E4.9 | P1-06 |
| 04.20 | ✅ | Inner zone objective | E4.9 | P1-06 |
| 04.21 | ✅ | Recognizable second-room mini | E4.9 | P1-06 |
| 04.22 | ✅ | Hybrid mechanical identity | E4.10 | P1-06 |
| 04.23 | ✅ | Combined center hazards | E4.10 | P1-06 |
| 04.24 | 🔵 | Boundary hit timing and simultaneous contested award | E4.11 | P1-06 |
| 04.25 | 🔵 | Host and guest results between frames | E4.11 | P1-06 |
| 04.26 | 🟣 | Boss objective uses confirmed defeats | E4.12 | P0-05 |
| 04.27 | 🟣 | Time-goal end when campaign finishes early | E4.13 | P0-05 |
| 04.28 | 🔵 | Simultaneous projectile credit and role continuity | E4.14 | P0-05 |
| 04.29 | 🟡 | Short hands and rejected milestone claims | E4.15 | P1-06 |

- **E4.1** [L28145–28150,27045–27085,26044–26058,27172–27285](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L28145) · MW_PICKS → mwBuild → pzBegin. One hero, up to three spirit controls. pzPre takes eligible enemies and pzPost moves and attacks. Eligible top-down foes only, see 21854–21858.
- **E4.2** [L21844–21853,27133,27287–27315,27343–27356](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L21844) · pzKO captures attacker. pzSwap saves outgoing build and wallet, applies incoming blob to the same body, restores room fields, resets HP and returns former hero to spirits. Verify projectile attribution separately.
- **E4.3** [L26975,27278–27285,27317–27341,27395–27415](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L26975) · pzHudLines shows target, waiting spirits and roles. Occupied last enemies release after 15 seconds. pzDrop removes departing seats and hands off hero through PZ.next.
- **E4.4** [L21861–21865,27055–27056,28158–28164](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L21861) · Boss-count and hero-time options exist. Final policy and advanced antagonist abilities remain design questions.
- **E4.5** [L27085,27427–27454,27560–27608,27717–27726,27754–27762](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L27085) · arBegin builds one circular world with four distinct draws from six eligible zones. arBosses supplies hybrid or two champions. Movement checks ArenaRules, mpCanHit checks both center positions. Rush does not require milestones.
- **E4.6** [L27610–27648,27683–27692](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L27610) · arClaim → arTryClaims → arPicks queues a personal bless hand once per source. Ordinary legal picks are sliced to three. Validate shortages and catches separately.
- **E4.7** [L27650–27670,27732–27735,27763–27767](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L27650) · arBossDown queues only the last boss reward, but damageEnemy writes killer before checking damage. Rejected resolution manually removes the boss without a pick. Inspect delayed kills and center exits.
- **E4.8** [L8131–8137,21069,26754–26766,27132–27155,27729–27733](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L8131) · mwEval checks last survivor. knockOut can spend shared Second Wind before mwDown. Arena residents satisfy the revival guard. Confirm intended Workshop exemption.
- **E4.9** [L27432–27442,27489–27555,27672–27706](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L27432) · arRoom draws different enemy sets and zone hazards, including Trial shield links. Inner room adds a heavy enhanced foe with a timed slam. Objectives remain combat clears, not full campaign zone replicas.
- **E4.10** [L27560–27588,27707–27714](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L27560) · arBossAi passes chosen influences to fbAi. arUpdate cycles hazards from all four selected zones while a boss stands.
- **E4.11** [L26754–26766,26909–26926,27650–27670,27754–27767](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L26754) · Observe both clients across boundary hits, simultaneous boss deaths, elimination and rollback. tests/arena.cjs uses simulated links.
- **E4.12** [L19618–19677,19867–19874,21861–21865,27317–27327](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L19618) · pzEnd passes areasDone.length to winner. A failed timed main can be appended on settlement despite won=false. Run victory also satisfies an unreached boss count.
- **E4.13** [L21861–21865,26038,26754–26757,27317–27341](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L21861) · Time mode returns no winner below threshold even on runWon. pzEnd freezes nonplaying worlds and only has a loss fallback. With multiple survivors, a win below threshold can strand the match.
- **E4.14** [L27343–27356,27292–27314](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L27343) · hurtPlayer infers spirit from live bullet position. Check overlapping and already removed shots and role changes before impact.
- **E4.15** [L27615–27648,27650–27665](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L27615) · arTryClaims pads the rules request with none IDs but displays the original shorter list. A caught transition drops the pending claim. Prove whether these states are reachable.

### 5 · Encounters

| ID | Status | Requirement | Trace | Job |
|---|---|---|---|---|
| 05.01 | 🟠 | Separate 3–5 room stretches | E5.1 | P1-07 |
| 05.02 | 🟠 | Standalone merchant stops | E5.1 | P1-07 |
| 05.03 | 🟠 | Standalone minis | E5.1 | P1-07 |
| 05.04 | 🟠 | Standalone main bosses | E5.1 | P1-07 |
| 05.05 | 🟠 | Independent opponent draw | E5.1 | P1-07 |
| 05.06 | ✅ | Separate Chairman | E5.2 | P1-07 |
| 05.07 | ✅ | Existing room variants and modifiers | E5.2 | P1-07 |
| 05.08 | ✅ | Build retention at zone change | E5.2 | P1-07 |
| 05.09 | ✅ | Crawl mechanics | E5.3 | P1-07 |
| 05.10 | 🔵 | Crawl standalone mini and main continuity | E5.4 | P1-07 |
| 05.11 | ✅ | Barrage Hall mechanics | E5.5 | P1-07 |
| 05.12 | 🔵 | Barrage Hall standalone mini and main continuity | E5.6 | P1-07 |
| 05.13 | ✅ | Crucible mechanics | E5.7 | P1-07 |
| 05.14 | 🔵 | Crucible standalone mini and main continuity | E5.8 | P1-07 |
| 05.15 | ✅ | Drum Vaults mechanics | E5.9 | P1-07 |
| 05.16 | 🔵 | Drum Vaults standalone mini and main continuity | E5.10 | P1-07 |
| 05.17 | ✅ | Plunge mechanics | E5.11 | P1-07 |
| 05.18 | 🔵 | Plunge standalone mini and main continuity | E5.12 | P1-07 |
| 05.19 | ✅ | Mothlight Hollow mechanics | E5.13 | P1-07 |
| 05.20 | 🔵 | Mothlight Hollow standalone mini and main continuity | E5.14 | P1-07 |
| 05.21 | ✅ | Trial Halls mechanics | E5.15 | P1-07 |
| 05.22 | 🔵 | Trial Halls standalone mini and main continuity | E5.16 | P1-07 |
| 05.23 | ✅ | Trap Vault mechanics | E5.17 | P1-07 |
| 05.24 | 🔵 | Trap Vault standalone mini and main continuity | E5.18 | P1-07 |
| 05.25 | ✅ | Procedural enemy rig animation | E5.19 | P1-07 |
| 05.26 | ✅ | Custom hero animation states | E5.19 | P1-07 |
| 05.27 | 🔵 | Camera and touch transitions | E5.20 | P1-07 |
| 05.28 | 🔵 | Attack telegraph readability and silhouette quality | E5.20 | P1-07 |

- **E5.1** [L7137–7139,19824–19860,19999–20003,20047–20056,20528–20540](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L7137) · enterStop dispatches dedicated plans only on the opted-in route. Classic startArea and startCrawl at 19722–19728 retain embedded fights.
- **E5.2** [L3926–3939,19578–19613,19695–19699,21797–21823](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L3926) · enterArea resets room data, not the build. rollTwist and rvar vary rooms. finalDue leads to enterFinal.
- **E5.3** [L7219–7250,7280–7304,8431–8484](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L7219) · runPool → startArea or startCrawl (19691–19728) → enterRoom and swingHit, waves and Keeper.
- **E5.4** [L7219–7250,7280–7304,8431–8484](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L7219) · Inspect both via enterStop 19834–19859 and areaNext 19661–19675 on map, including movement, HUD and payout.
- **E5.5** [L9915,10657–10687,10842–10883](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L9915) · runPool → startArea or startCrawl (19691–19728) → table flips, shuffled cover and fire.
- **E5.6** [L9915,10657–10687,10842–10883](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L9915) · Inspect both via enterStop 19834–19859 and areaNext 19661–19675 on map, including movement, HUD and payout.
- **E5.7** [L11520–11555,11997–12025,12974–13002,13246–13277](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L11520) · runPool → startArea or startCrawl (19691–19728) → envHit, torchHit, buildRoom and hazards.
- **E5.8** [L11520–11555,11997–12025,12974–13002,13246–13277](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L11520) · Inspect both via enterStop 19834–19859 and areaNext 19661–19675 on map, including movement, HUD and payout.
- **E5.9** [L13733–13744,14431–14462,14837–14873](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L13733) · runPool → startArea or startCrawl (19691–19728) → beat movement and third hits.
- **E5.10** [L13733–13744,14431–14462,14837–14873](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L13733) · Inspect both via enterStop 19834–19859 and areaNext 19661–19675 on map, including movement, HUD and payout.
- **E5.11** [L16466–16496,16674–16708](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L16466) · runPool → startArea or startCrawl (19691–19728) → fall, stomp and downward fire.
- **E5.12** [L16466–16496,16674–16708](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L16466) · Inspect both via enterStop 19834–19859 and areaNext 19661–19675 on map, including movement, HUD and payout.
- **E5.13** [L16887–16897,17145–17164,17627–17658](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L16887) · runPool → startArea or startCrawl (19691–19728) → gems, chest and swFuse.
- **E5.14** [L16887–16897,17145–17164,17627–17658](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L16887) · Inspect both via enterStop 19834–19859 and areaNext 19661–19675 on map, including movement, HUD and payout.
- **E5.15** [L18331–18398,18456–18513,18595–18622](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L18331) · runPool → startArea or startCrawl (19691–19728) → trPactPicks and trial rewards.
- **E5.16** [L18331–18398,18456–18513,18595–18622](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L18331) · Inspect both via enterStop 19834–19859 and areaNext 19661–19675 on map, including movement, HUD and payout.
- **E5.17** [L19087–19187,19383–19458](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L19087) · runPool → startArea or startCrawl (19691–19728) → tvTraps and relic extraction.
- **E5.18** [L19087–19187,19383–19458](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L19087) · Inspect both via enterStop 19834–19859 and areaNext 19661–19675 on map, including movement, HUD and payout.
- **E5.19** [L4453–4502,6297–6345,21309–21311,29801](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L4453) · VC.anim → genAnim → CRT.animateBody uses windup, attack, hurt, walk and idle. Hero uses swing and movement.
- **E5.20** [L19547–19613,29801–29913](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L19547) · Inspect Keeper, wing clipping, spider feet and each area-specific rig at phone scale. Look development remains separate.

### 6 · Branching map

| ID | Status | Requirement | Trace | Job |
|---|---|---|---|---|
| 06.01 | 🟠 | Default seeded routing | E6.1 | P0-08 |
| 06.02 | 🟠 | Frozen starting bracket | E6.1 | P0-08 |
| 06.03 | 🟠 | Two to five ordinary lanes | E6.1 | P0-08 |
| 06.04 | 🟠 | Three start exits | E6.1 | P0-08 |
| 06.05 | 🟠 | Three exits per mini | E6.1 | P0-08 |
| 06.06 | 🟠 | Three exits per main | E6.1 | P0-08 |
| 06.07 | 🟠 | Chairman convergence | E6.1 | P0-08 |
| 06.08 | 🟠 | Pause map and M shortcut | E6.1 | P0-08 |
| 06.09 | 🟠 | 0–1 wins · 3 Assignments, 2 Managers, 2 Directors, 1 Chief | E6.2 | P0-08 |
| 06.10 | 🟠 | 2–3 wins · 4 Assignments, 3 Managers, 2 Directors, 1 Chief | E6.2 | P0-08 |
| 06.11 | 🟠 | 4–5 wins · 5 Assignments, 3 Managers, 3 Directors, 1 Chief | E6.2 | P0-08 |
| 06.12 | 🟠 | 6–7 wins · 6 Assignments, 4 Managers, 3 Directors, 1 Chief | E6.2 | P0-08 |
| 06.13 | 🟠 | 8–9 wins · 7 Assignments, 4 Managers, 4 Directors, 1 Chief | E6.2 | P0-08 |
| 06.14 | 🟠 | 10+ wins · 8 Assignments, 5 Managers, 4 Directors, 1 Chief | E6.2 | P0-08 |
| 06.15 | 🟡 | Reproducible node content | E6.3 | P0-08 |
| 06.16 | 🟡 | Distinct usable preparation alternatives | E6.3 | P0-08 |
| 06.17 | ✅ | Campaign win recorded only at result | E6.4 | P0-08 |
| 06.18 | ✅ | Practice and fixture victory exclusion | E6.4 | P0-08 |
| 06.19 | ✅ | Recent duplicate result protection | E6.4 | P0-08 |
| 06.20 | 🟠 | Map save and resume | E6.5 | P0-08 |
| 06.21 | 🟠 | Map reward debt and claim API | E6.5 | P0-08 |
| 06.22 | 🟡 | Stale choice rejection | E6.6 | P0-08 |
| 06.23 | 🔵 | Distinct usable paths across seeds and confirmed victory boundaries | E6.7 | P0-08 |

- **E6.1** [L19911–19922,19981–20083,20093–20184,20311–20319,20528–20575,29211](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L19911) · CampaignMap.forGame uses wins and seeded graph. Only ?route=map or saved bbi_route selects it. Classic crossDoors (19691–19705) rolls 1–3 initially and 2–3 later.
- **E6.2** [L19911–19921,19939–19959,19990–20003,20093–20184](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L19911) · BRACKETS → bracketFor → build → validate. Table agrees. Default runLen instead consumes the zone pool.
- **E6.3** [L20030–20052,20064–20066,20292–20306,28664–28672](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L20030) · Generator stores node seeds but toRoute omits them. Multiple merchant children have the same visible purpose and use ordinary stock generation.
- **E6.4** [L20323–20331,21078–21089](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L20323) · metaRunEnd calls recordEnd keyed by run ID. Guard remembers 64. Test older replays separately.
- **E6.5** [L20260–20279,20321,20366–20386,20935–20941](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L20260) · save and resume exported without live callers. settleStop passes only won to finish. No reward names populate owed and no gameplay settle call. Profile save omits route.
- **E6.6** [L20252–20258,20319,20542–20545](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L20252) · choose checks adjacency and revision. enterStop supplies current revision instead of the original request revision.
- **E6.7** [L19981–20093,20185–20243](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L19981) · Static validation exists. Independently enumerate legal destinations and effects, including unsuccessful encounters.

### 7 · Progression and builds

| ID | Status | Requirement | Trace | Job |
|---|---|---|---|---|
| 07.01 | ✅ | Character Workshop access | E7.1 | P0-09 |
| 07.02 | ✅ | Three category headings | E7.1 | P0-09 |
| 07.03 | ✅ | Single shard balance | E7.1 | P0-09 |
| 07.04 | ✅ | Next effect and affordability | E7.1 | P0-09 |
| 07.05 | ✅ | Results breakdown and discovery notices | E7.1 | P0-09 |
| 07.06 | ✅ | Permanent cumulative purchases | E7.2 | P0-09 |
| 07.07 | ✅ | Automatic start and retry | E7.2 | P0-09 |
| 07.08 | ✅ | Legacy receipts and cheaper buyback | E7.2 | P0-09 |
| 07.09 | ✅ | Equal-total revision protection | E7.2 | P0-09 |
| 07.10 | ✅ | Failed synchronous save rollback | E7.2 | P0-09 |
| 07.100 | ✅ | 60 percent normal multi cap and 85 with Deep Water | E7.3 | P1-11 |
| 07.101 | ✅ | Direct hit versus echo separation | E7.3 | P1-11 |
| 07.102 | ✅ | Growth counters and explicit trigger paths | E7.3 | P1-11 |
| 07.103 | ✅ | Three base cards and dedicated 50 percent Duo roll | E7.3 | P1-11 |
| 07.104 | ✅ | Current rarity and duplicate filters | E7.3 | P1-11 |
| 07.105 | ✅ | Second Draw before dice | E7.3 | P1-11 |
| 07.106 | 🟡 | Duo seen state only for real offers | E7.4 | P1-11 |
| 07.107 | ✅ | Blueprint ownership after refund | E7.5 | P1-10 |
| 07.108 | ✅ | Unknown recipe masking | E7.5 | P1-10 |
| 07.109 | ✅ | First power hand width retained on reroll | E7.5 | P1-10 |
| 07.11 | ✅ | Three distinct main boss refund gate | E7.6 | P0-09 |
| 07.110 | ✅ | Skip already-wide and nonordinary hands | E7.5 | P1-10 |
| 07.111 | ✅ | Better Finds 67-25-8 excludes starters | E7.5 | P1-10 |
| 07.112 | ✅ | Backbeat separate from starter pool | E7.5 | P1-10 |
| 07.113 | 🔵 | Same-ID stale shop command after refresh | E7.7 | P1-10 |
| 07.114 | 🔵 | Guest Lucky Start and Second Draw | E7.7 | P1-10 |
| 07.12 | ✅ | Exclude repeat, mini, Practice and Chairman marks | E7.6 | P0-09 |
| 07.13 | ✅ | Refund preview and cancellation | E7.6 | P0-09 |
| 07.14 | ✅ | Exact purchase-price refund | E7.6 | P0-09 |
| 07.15 | ✅ | Keep blueprints and marks | E7.6 | P0-09 |
| 07.16 | ✅ | Clear refunded Lucky Start preference | E7.6 | P0-09 |
| 07.17 | ✅ | Tough Hide · 40, 180, 600, 1320, 2040 shards | E7.8 | P0-09 |
| 07.18 | ✅ | Field Kit · 60, 480, 1440 shards | E7.9 | P0-09 |
| 07.19 | ✅ | Second Wind · 1080 shards | E7.10 | P0-09 |
| 07.20 | ✅ | Whetstone · 80, 300, 840, 1560, 2160 shards | E7.11 | P0-09 |
| 07.21 | ✅ | Boss Bane · 160, 840, 1800 shards | E7.12 | P0-09 |
| 07.22 | ✅ | Old Purse · 20, 360, 1080 shards | E7.13 | P0-09 |
| 07.23 | ✅ | Lucky Start · 120 shards | E7.14 | P0-09 |
| 07.24 | ✅ | Haggler · 240, 1200 shards | E7.15 | P0-09 |
| 07.25 | ✅ | Spare Die · 60 shards | E7.16 | P0-09 |
| 07.26 | ✅ | Wider Choice · 120 shards | E7.17 | P0-09 |
| 07.27 | ✅ | Deep Shelves · 180 shards | E7.18 | P0-09 |
| 07.28 | ✅ | Better Finds · 240 shards | E7.19 | P0-09 |
| 07.29 | ✅ | Lost and Found · 40 shards | E7.20 | P0-09 |
| 07.30 | ✅ | Bounty Doors · 80 shards | E7.21 | P0-09 |
| 07.31 | ✅ | Backbeat · 120 shards | E7.22 | P0-09 |
| 07.32 | ✅ | Twin Lessons · 160 shards | E7.23 | P0-09 |
| 07.33 | ✅ | Room 4 plus clean 1 | E7.24 | P0-09 |
| 07.34 | ✅ | First room bonus 16 | E7.24 | P0-09 |
| 07.35 | ✅ | Mini 12 | E7.24 | P0-09 |
| 07.36 | ✅ | Main 20 plus 5 per prior main | E7.24 | P0-09 |
| 07.37 | ✅ | Distinct main bonus 10 | E7.24 | P0-09 |
| 07.38 | ✅ | Chairman 100 | E7.24 | P0-09 |
| 07.39 | ✅ | Practice 2, 4, Keeper 5, other boss 6 | E7.24 | P0-09 |
| 07.40 | ✅ | Confirmed profile credit and settlement keys | E7.24 | P0-09 |
| 07.41 | 🟡 | Atomic encounter settlement | E7.25 | P0-09 |
| 07.42 | 🟡 | Write failure retry through suspension | E7.25 | P0-09 |
| 07.43 | 🟡 | Run end idempotence beyond retained history | E7.25 | P0-09 |
| 07.44 | 🔵 | Remote merge conflicts | E7.26 | P0-09 |
| 07.45 | 🔵 | Unconfirmed rollback and interruption | E7.26 | P0-09 |
| 07.46 | 🔵 | Guest lifetime isolation | E7.26 | P0-09 |
| 07.47 | ✅ | Personal table flip reveal | E7.27 | P1-10 |
| 07.48 | ✅ | Relic extraction reveal | E7.27 | P1-10 |
| 07.49 | ✅ | Third-hit Drum reveal | E7.27 | P1-10 |
| 07.50 | ✅ | Acquired Duo reveal | E7.27 | P1-10 |
| 07.51 | ✅ | Recipe Book for actual acquisitions | E7.27 | P1-10 |
| 07.52 | ✅ | Passed Charm fallback and fixed bonus listing | E7.28 | P1-10 |
| 07.53 | ✅ | Only opened shop consumes benefit | E7.28 | P1-10 |
| 07.54 | ✅ | Backbeat charge and nearest secondary hit | E7.28 | P1-10 |
| 07.55 | ✅ | Bounty clean-room die | E7.28 | P1-10 |
| 07.56 | ✅ | Twin Lessons pair selection and gold | E7.28 | P1-10 |
| 07.57 | ✅ | First eligible wider offer per stretch | E7.28 | P1-10 |
| 07.58 | 🔵 | Bounty opportunity on shortest runs | E7.29 | P1-10 |
| 07.59 | 🔵 | All merchant skips and post-Drum standalone bosses | E7.29 | P1-10 |
| 07.60 | 🔵 | Twin Lessons after prior picks | E7.29 | P1-10 |
| 07.61 | ✅ | Five starting slots | E7.30 | P1-11 |
| 07.62 | ✅ | Full reward row sells chosen Charm or declines | E7.30 | P1-11 |
| 07.63 | ✅ | Shop requires sell first | E7.30 | P1-11 |
| 07.64 | ✅ | Slot order affects hit | E7.30 | P1-11 |
| 07.65 | ✅ | Stable original indices | E7.30 | P1-11 |
| 07.66 | ✅ | Chosen or three-card opening Inspiration | E7.31 | P1-11 |
| 07.67 | ✅ | First family influence | E7.31 | P1-11 |
| 07.68 | ✅ | Additional Inspirations | E7.31 | P1-11 |
| 07.69 | ✅ | Masteries | E7.31 | P1-11 |
| 07.70 | ✅ | Power and level offers | E7.31 | P1-11 |
| 07.71 | ✅ | Capped grants | E7.31 | P1-11 |
| 07.72 | ✅ | Eligible evolution after rank three | E7.31 | P1-11 |
| 07.73 | ✅ | 8 gold per unusable Trial level | E7.31 | P1-11 |
| 07.74 | ✅ | Exhausted offer compensation | E7.31 | P1-11 |
| 07.75 | ✅ | Rule changers | E7.31 | P1-11 |
| 07.76 | ✅ | Pair-first Duo eligibility | E7.32 | P1-11 |
| 07.77 | ✅ | One rank each | E7.32 | P1-11 |
| 07.78 | ✅ | Both Duos possible per pair | E7.32 | P1-11 |
| 07.79 | ✅ | Compatible synergy Charms | E7.32 | P1-11 |
| 07.80 | ✅ | Mothlight fusion | E7.32 | P1-11 |
| 07.81 | ✅ | Sale warning and retained unlock | E7.32 | P1-11 |
| 07.82 | ✅ | Evolution hints | E7.32 | P1-11 |
| 07.83 | ✅ | Room picks | E7.33 | P1-11 |
| 07.84 | ✅ | Mini gifts | E7.33 | P1-11 |
| 07.85 | ✅ | Main spoils | E7.33 | P1-11 |
| 07.86 | ✅ | Activity rewards instead of upgrade nodes | E7.33 | P1-11 |
| 07.87 | ✅ | Stretch completion log | E7.33 | P1-11 |
| 07.88 | ✅ | Final payout | E7.33 | P1-11 |
| 07.89 | 🟡 | Personal combat counters | E7.34 | P1-11 |
| 07.90 | 🟡 | Acquisition history reflects presented offers | E7.35 | P1-11 |
| 07.91 | 🔵 | First usable Duo on shortest route | E7.36 | P1-11 |
| 07.92 | 🔵 | Simultaneous statuses under rollback | E7.36 | P1-11 |
| 07.93 | 🔵 | Real offer exhaustion and duplicate rewards | E7.36 | P1-11 |
| 07.94 | ⚪ | Sixth slot and midpoint experiments | E7.37 | P1-11 |
| 07.95 | ⚪ | Phase 4.5 payout redesign | E7.37 | P1-11 |
| 07.96 | ⚪ | Phase 5 balance changes | E7.37 | P1-11 |
| 07.97 | 🟡 | Distinguish attempted and defeated bosses for subsequent payout depth | E7.38 | P0-12 |
| 07.98 | ✅ | Local room deadlines and failure penalty | E7.39 | P0-12 |
| 07.99 | 🔵 | Last frame and objective-specific deadline visibility | E7.40 | P0-12 |

- **E7.1** [L20837–20859,21427–21488,21087–21088](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L20837) · renderWorkshop and wkResultHtml read WORK, paid levels, notes and balance.
- **E7.2** [L20865–20932,20935–20955,21060–21110,7126](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L20865) · buyWork writes paid ranks. applyMeta reads them on newRun. wkMigrate, wkFix and mergeSave preserve rank IDs and guard stale account copies.
- **E7.3** [L7502–7509,7580–7591,7741–7803,7942–7970,28376–28413,28527–28559](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L7502) · multiChance, directCharms, strike, tickBurn and tickShock handle proc sources. pickList and rerollPick govern hands.
- **E7.4** [L28362–28370,28376–28403,28667](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L28362) · Filtering for stock occurs after recording the Duo. Persist only visible offers and prevent preview calls consuming discovery.
- **E7.5** [L21516–21537,21489–21503,21107–21110,21149–21159,21060–21076,28405–28413](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L21516) · Refund removes ranks and receipts, not discoveries. renderBook uses actual arrays. wkWiden tracks wideNow. applyMeta sets g.wk after starter.
- **E7.6** [L21021–21039,21504–21574](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L21021) · wkSettle adds unique WK_ZONES on campaign boss events. wkRefund checks token and ranks then restores paid amounts through metaTry.
- **E7.7** [L25952–25968,22746–22759,22444–22453](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L25952) · Inspect command ordering with delayed inputs and different host ranks.
- **E7.8** [L20842,21063](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L20842) · WORK → buyWork 21090–21110 → applyMeta 21060–21076 and listed effect consumer. Fresh prices in rank order.
- **E7.9** [L20843,8142–8150](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L20843) · WORK → buyWork 21090–21110 → applyMeta 21060–21076 and listed effect consumer. Fresh prices in rank order.
- **E7.10** [L20844,8131–8133](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L20844) · WORK → buyWork 21090–21110 → applyMeta 21060–21076 and listed effect consumer. Fresh prices in rank order.
- **E7.11** [L20845,7543](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L20845) · WORK → buyWork 21090–21110 → applyMeta 21060–21076 and listed effect consumer. Fresh prices in rank order.
- **E7.12** [L20846,7093,7544](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L20846) · WORK → buyWork 21090–21110 → applyMeta 21060–21076 and listed effect consumer. Fresh prices in rank order.
- **E7.13** [L20847,21064](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L20847) · WORK → buyWork 21090–21110 → applyMeta 21060–21076 and listed effect consumer. Fresh prices in rank order.
- **E7.14** [L20848,21070–21071,21417–21425](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L20848) · WORK → buyWork 21090–21110 → applyMeta 21060–21076 and listed effect consumer. Fresh prices in rank order.
- **E7.15** [L20849,28649](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L20849) · WORK → buyWork 21090–21110 → applyMeta 21060–21076 and listed effect consumer. Fresh prices in rank order.
- **E7.16** [L20850,21074](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L20850) · WORK → buyWork 21090–21110 → applyMeta 21060–21076 and listed effect consumer. Fresh prices in rank order.
- **E7.17** [L20851,21144–21159,28533](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L20851) · WORK → buyWork 21090–21110 → applyMeta 21060–21076 and listed effect consumer. Fresh prices in rank order.
- **E7.18** [L20852,28664–28666](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L20852) · WORK → buyWork 21090–21110 → applyMeta 21060–21076 and listed effect consumer. Fresh prices in rank order.
- **E7.19** [L20853,28405–28410](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L20853) · WORK → buyWork 21090–21110 → applyMeta 21060–21076 and listed effect consumer. Fresh prices in rank order.
- **E7.20** [L20854,21160–21179,28670](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L20854) · WORK → buyWork 21090–21110 → applyMeta 21060–21076 and listed effect consumer. Fresh prices in rank order.
- **E7.21** [L20855,21181–21190,7292,21227–21231](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L20855) · WORK → buyWork 21090–21110 → applyMeta 21060–21076 and listed effect consumer. Fresh prices in rank order.
- **E7.22** [L20856,21111–21134,21177–21178,7804](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L20856) · WORK → buyWork 21090–21110 → applyMeta 21060–21076 and listed effect consumer. Fresh prices in rank order.
- **E7.23** [L20857,21192–21219,28624](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L20857) · WORK → buyWork 21090–21110 → applyMeta 21060–21076 and listed effect consumer. Fresh prices in rank order.
- **E7.24** [L7291–7292,19625–19627,21222–21235,28839,20990–21050](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L7291) · wkEvent → wkFlush → wkSettle separates profile bonuses, participant seats and confirmed frames. W.sk retains 600 event keys.
- **E7.25** [L20935–20954,20999–21048,21078–21086,20323–20331](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L20935) · Events commit separately, not one revision for award and blueprint. Dirty async writes and pending queue live in memory. metaRunEnd ignores failed flush. Bounded history needs a stale-event policy.
- **E7.26** [L20909–20955,25875–25894,26414–26440](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L20909) · Compare whole snapshots and account acknowledgments. Offline failure or equal-revision divergence needs observation.
- **E7.27** [L9915,13737,19457,21214–21235,21488–21503,28596–28602](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L9915) · wkAreaWin checks participant flags on victory. wkGot records recipes and Twin Lessons at acquisition.
- **E7.28** [L21111–21213,28664–28680,7339,7349,7804](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L21111) · rollStock invokes wkBonusStock on first open. wkZoneIdx counts stretches. wkBeatFire chooses nearest within four, half damage. twinPair checks levels.
- **E7.29** [L21144–21213,28438–28443](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L21144) · Inspect side-view exclusions, drum log matching any stop and pair recheck. tests/map-progression.cjs lines 256–308 injects route conditions.
- **E7.30** [L7115,7059–7090,28754–28781,7535–7559,1252–1325](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L7115) · newRun → offerTrade and takeCharmCard or buy. calcHit walks slots in order. 23 base plus 16 family plus 12 synergy entries. Backbeat separate.
- **E7.31** [L7141–7142,28334–28345,28376–28462,28596–28637](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L7141) · powerChoices and giftChoices filter through canTake. choose grants through gainPower, gainInsp and gainMast. Check empty pools and first power separately.
- **E7.32** [L1171–1176,16887–16896,17145–17163,28271–28372,28406–28413,28485–28498](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L1171) · buildCaps → duoWorks or charmWorks → pickDuo. swFuse uses canTake. saleWarn evaluates loss of trigger, sellSel only removes Charm.
- **E7.33** [L7291–7295,19625–19650,19867–19883,19921,28438–28452,28839–28845](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L7291) · roomEnd and areaRoomEnd feed queues. bossSpoils sets five picks, including gift and prize. No separate stretch grant assumed.
- **E7.34** [L19483–19519,7535–7543,28362–28372,28376–28403,28667](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L19483) · g.chain, g.clean, g.soak and g.adren stay outside BKEYS. Gold now swaps separately.
- **E7.35** [L19483–19519,7535–7543,28362–28372,28376–28403,28667](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L19483) · rollStock calls powerChoices before filtering Duos, so an unseen card can enter duoSeen.
- **E7.36** [L28415–28443,26034–26083](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L28415) · tests/map-progression.cjs lines 305–390 mixes injected powers with modeled hands. Measure natural timing independently.
- **E7.37** [L7115,28438–28443](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L7115) · Preserve current cadence. No new currency, tuning or capacity assumed.
- **E7.38** [L13224–13228,14879–14881,19651–19673,20824,19867–19873,21225](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L13224) · areaRoomEnd(false) charges HP. stopSettle logs won but always pushes a main into areasDone. Next boss depth uses that length. Confirm whether depth means attempts or victories.
- **E7.39** [L8942,8975,10924,13179–13214,14873–14881,19651–19658](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L8942) · Room-specific timers call failure, survival can instead succeed. No global escalation clock assumed.
- **E7.40** [L8942–8975,14873–14881,28924–28937](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L8942) · Compare objective HUD and resolution at limit minus one frame, limit and plus one frame.

### 8 · Votes

| ID | Status | Requirement | Trace | Job |
|---|---|---|---|---|
| 08.01 | 🟠 | Shared base map | E8.1 | P0-13 |
| 08.02 | ✅ | Shared ordinary door selection | E8.2 | P0-13 |
| 08.03 | ✅ | Two-seat guest tie | E8.2 | P0-13 |
| 08.04 | ✅ | Three-seat majority | E8.2 | P0-13 |
| 08.05 | ✅ | Four-seat guest-backed tie | E8.2 | P0-13 |
| 08.06 | 🟡 | Revision-bound vote and one transition | E8.3 | P0-13 |
| 08.07 | 🔵 | Rejoin during pending vote | E8.4 | P0-13 |
| 08.08 | ⚪ | Equally supported guest ties and no-majority policy | E8.5 | P0-13 |

- **E8.1** [L20528–20539,26308–26326,26372,27076](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L20528) · Host mapPref → rbMapRoute supplies shared graphs and independent world IDs. Host victories set size. Still gated by URL or remembered preference.
- **E8.2** [L7434–7448,20400–20454,20467–20485,28859–28864,28982](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L7434) · tickDoors and hub gates → voteStep → DoorVotes.tally and step. Majority then guest count. Hold 0.6 s. After 8 s only cast votes count. Visitors, bots, downed and eliminated seats excluded.
- **E8.3** [L7438–7448,20477–20485,20542–20546,28859–28864](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L7438) · Pad or gate keys and transition guards clear g.vote. No explicit original map revision in ballot. Test rollback during a repeated layout.
- **E8.4** [L20477–20485,25638–25680,28859–28864](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L20477) · In-memory ballot is part of rollback simulation. tests/door-votes-online.cjs uses simulated peers. Prove interrupted public vote independently from durable refresh.
- **E8.5** [L20400–20454,20498–20509](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L20400) · Equal guest support and no majority leave the vote open until someone switches. Verify a Teams pair with two guest seats.

### 9 · Integrated proof

| ID | Status | Requirement | Trace | Job |
|---|---|---|---|---|
| 09.01 | ✅ | Public HTML identity check | E9.1 | P2-14 |
| 09.02 | 🔵 | Solo regressions | E9.2 | P2-14 |
| 09.03 | 🔵 | Workshop regressions | E9.2 | P2-14 |
| 09.04 | 🔵 | Charm and Duo regressions | E9.2 | P2-14 |
| 09.05 | 🔵 | Graph invariants and complete short run | E9.2 | P2-14 |
| 09.06 | 🔵 | Maximum run | E9.2 | P2-14 |
| 09.07 | 🔵 | Co-op and multiplayer regression matrix | E9.2 | P2-14 |
| 09.08 | 🔵 | Public guest joins and plays | E9.2 | P2-14 |
| 09.09 | 🔵 | Time to synergy and first Duo | E9.2 | P2-14 |
| 09.10 | 🔵 | Healing and damage | E9.2 | P2-14 |
| 09.11 | 🔵 | Fight duration | E9.2 | P2-14 |
| 09.12 | 🔵 | Shards per minute | E9.2 | P2-14 |
| 09.13 | 🔵 | Independent per-mode pass and failure report | E9.2 | P2-14 |

- **E9.1** [L740,998–999](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L740) · Network build 3. Binary comparison and hash above. This establishes artifact content only.
- **E9.2** [L7110–7142,26310–26377](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L7110) · Harness inventory in Testing 1. No results credited from scripts, proposals or commit messages.

### 10 · World and routing

| ID | Status | Requirement | Trace | Job |
|---|---|---|---|---|
| 10.01 | ✅ | Baird Brawl Inc. identity | E10.1 | P1-15 |
| 10.02 | ✅ | Win and defeat outcomes | E10.1 | P1-15 |
| 10.03 | ✅ | Preserve profile keys | E10.1 | P1-15 |
| 10.04 | ✅ | Retain Trial Halls and Trap Vault as zones | E10.1 | P1-15 |
| 10.05 | ✅ | No forbidden standalone reward or obsolete nodes | E10.1 | P1-15 |
| 10.06 | 🔴 | Fortune 500 skyscraper framing | E10.2 | P1-15 |
| 10.07 | 🔴 | Ordinary and yōkai employee identities | E10.2 | P1-15 |
| 10.08 | 🔴 | Independent species, job and seniority | E10.2 | P1-15 |
| 10.09 | 🔴 | Promotion progression toward CEO | E10.2 | P1-15 |
| 10.10 | 🔴 | Node and Assignment vocabulary | E10.2 | P1-15 |
| 10.11 | 🔴 | Policework mapping | E10.2 | P1-15 |
| 10.12 | 🔴 | Firefighting mapping | E10.2 | P1-15 |
| 10.13 | 🔴 | Extermination mapping | E10.2 | P1-15 |
| 10.14 | 🔴 | Manager tier presentation | E10.2 | P1-15 |
| 10.15 | 🔴 | Director tier presentation | E10.2 | P1-15 |
| 10.16 | 🔴 | Chief Executive designation for Chairman | E10.2 | P1-15 |
| 10.17 | 🔴 | Distinct reserved Founder tier | E10.2 | P1-15 |
| 10.18 | ⚪ | Employee of the Month | E10.3 | P1-15 |
| 10.19 | ⚪ | Drum profession choice | E10.3 | P1-15 |
| 10.20 | ⚪ | Exact career gates | E10.3 | P1-15 |
| 10.21 | ⚪ | Founder fight and ending | E10.3 | P1-15 |
| 10.22 | 🟣 | Branch between Managers | E10.4 | P0-16 |
| 10.23 | 🟣 | Branch or converge Directors | E10.4 | P0-16 |
| 10.24 | 🟣 | Choices matter beyond next fight | E10.4 | P0-16 |
| 10.25 | 🟣 | Meaningful preparation before first Director | E10.4 | P0-16 |
| 10.26 | 🟣 | Meaningful preparation before final | E10.4 | P0-16 |
| 10.27 | 🟠 | Profession-linked opponents | E10.5 | P0-16 |
| 10.28 | 🟠 | No repeated same-tier opponent | E10.5 | P0-16 |
| 10.29 | 🟠 | Opening merchant access | E10.5 | P0-16 |
| 10.30 | 🟠 | Connected path and opponent preview | E10.5 | P0-16 |
| 10.31 | 🔴 | Danger preview | E10.6 | P0-16 |
| 10.32 | 🔴 | Alternative corporate Directors | E10.6 | P0-16 |
| 10.33 | 🔴 | Separate generated, reachable and visited service accounting | E10.6 | P0-16 |
| 10.34 | ⚪ | Exact opening service frequencies | E10.7 | P0-16 |

- **E10.1** [L19626–19632,19920–19923,20906–20931,21078–21089](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L19626) · Title and Chairman result, stable Workshop migration and six-kind allowlist. No Cache, Mentor, Transformation, Trial, Shrine, Vault or Wager destination.
- **E10.2** [L19799–19817,19920–19923,20548–20566,20939,21078–21089](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L19799) · stopName and mapLook use zones, mini, boss and Chairman. Profile tracks runs and wins without company roles or promotion model.
- **E10.3** [L21797–21823](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L21797) · No extra mandatory boss required. CEO promotion specifics open.
- **E10.4** [L19998–20002,20048–20066,20246–20249](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L19998) · build links all parents to a single fight. nextFight uses row[0]. Zero-stretch gaps generate merchant-only alternatives.
- **E10.5** [L20000–20003,20048–20055,19824–19832,7198–7211,20336–20361,20548–20575](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L20000) · Opt-in route shuffles independent eight-entry pools, begins at stall and previews links via SVG. Up to five minis and four mains fit, one alternate pool per tier still needs design.
- **E10.6** [L19921–19923,20548–20566,19867–19874](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L19921) · Catalog maps eight zone IDs only. SVG names and visit log do not provide risk or service reachability reports.
- **E10.7** [L19998–20002](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L19998) · Exploratory targets only. Current named P3 service types generated and reachable are all zero. Actual visits unmeasured. Merchant is separate.

### 11 · Services and history

| ID | Status | Requirement | Trace | Job |
|---|---|---|---|---|
| 11.01 | 🔴 | Break Room Node | E11.1 | P1-17 |
| 11.02 | 🔴 | Unconditional safety | E11.1 | P1-17 |
| 11.03 | 🔴 | One partial heal | E11.1 | P1-17 |
| 11.04 | 🔴 | Exactly three activities | E11.1 | P1-17 |
| 11.05 | 🔴 | Always Take a Nap | E11.1 | P1-17 |
| 11.06 | 🔴 | Two rotating extras | E11.1 | P1-17 |
| 11.07 | 🔴 | Coffee temporary speed | E11.1 | P1-17 |
| 11.08 | 🔴 | Lunch run max HP | E11.1 | P1-17 |
| 11.09 | 🔴 | Bulletin Board intel | E11.1 | P1-17 |
| 11.10 | 🔴 | One choice or leave | E11.1 | P1-17 |
| 11.11 | 🔴 | Permanent amenity hooks | E11.1 | P1-17 |
| 11.12 | ✅ | Merchant Powers | E11.2 | P1-18 |
| 11.13 | ✅ | Merchant Charms | E11.2 | P1-18 |
| 11.14 | ✅ | Consumables and recovery | E11.2 | P1-18 |
| 11.15 | ✅ | Escalating reroll price | E11.2 | P1-18 |
| 11.16 | ✅ | Charm sales | E11.2 | P1-18 |
| 11.17 | ✅ | Inventory and affordability checks | E11.2 | P1-18 |
| 11.18 | 🔴 | Utility Closet identity | E11.3 | P1-18 |
| 11.19 | 🔴 | Eligible Inspiration stock | E11.3 | P1-18 |
| 11.20 | 🔴 | Eligible Mastery stock | E11.3 | P1-18 |
| 11.21 | 🔴 | One special under-counter deal | E11.3 | P1-18 |
| 11.22 | 🔴 | Later reservation | E11.3 | P1-18 |
| 11.23 | 🔴 | Buyback tracking | E11.3 | P1-18 |
| 11.24 | 🟡 | Personal merchant ownership | E11.4 | P1-18 |
| 11.25 | 🟡 | Store real declined alternatives | E11.5 | P0-19 |
| 11.26 | 🔴 | Acquisition link | E11.6 | P0-19 |
| 11.27 | 🔴 | Personal source and cost | E11.6 | P0-19 |
| 11.28 | 🔴 | Tier and ownership | E11.6 | P0-19 |
| 11.29 | 🔴 | Dependencies and version | E11.6 | P0-19 |
| 11.30 | 🔴 | Saved history | E11.6 | P0-19 |
| 11.31 | 🔴 | Secret or puzzle access | E11.6 | P0-19 |
| 11.32 | 🔴 | Reclaim against owned item | E11.6 | P0-19 |
| 11.33 | 🔴 | Rebuild equivalent quantity | E11.6 | P0-19 |
| 11.34 | 🔴 | Rebuild equivalent type | E11.6 | P0-19 |
| 11.35 | 🔴 | Rebuild cost budget | E11.6 | P0-19 |
| 11.36 | 🔴 | Preview and cancel | E11.6 | P0-19 |
| 11.37 | 🔴 | Family and Duo revalidation | E11.6 | P0-19 |
| 11.38 | 🔴 | Charm capacity validation | E11.6 | P0-19 |
| 11.39 | 🔴 | Prevent resale and repeat value | E11.6 | P0-19 |
| 11.40 | 🔴 | Legacy rebuild without invented history | E11.6 | P0-19 |
| 11.41 | 🔴 | Isolate permanent refunds | E11.6 | P0-19 |

- **E11.1** [L19921–19923,20292–20306,19834–19859,28674–28688](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L19921) · Only merchant dispatch and shop healing. No safe activity handler, stock or persistence.
- **E11.2** [L28649–28688,28761–28786](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L28649) · rollStock, buyHeal, buy, sellSel and reroll operate in existing shop.
- **E11.3** [L19921–19923,20292–20306,19834–19859,28664–28672,28777–28786](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L19921) · rollStock offers Charm, Power and boost plus conditional Workshop listings. sellSel removes without a buyback ledger.
- **E11.4** [L22680–22687,22732–22759,28652–28660](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L22680) · Personal stock and wallets now work through nx and BKEYS. Recovery purchases and costs still share state.
- **E11.5** [L20932–20954,21160–21179,28596–28637](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L20932) · wkPassed keeps at most eight eligible Charm hands with a purchased blueprint. It clears after listing and records no acquisition link.
- **E11.6** [L20932–20954,21160–21179,28596–28637,21516–21538](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L20932) · No history schema, service or respec transaction. wkRefund only returns permanent ranks.

### 12 · R&D and Lounge

| ID | Status | Requirement | Trace | Job |
|---|---|---|---|---|
| 12.01 | 🔴 | R&D destination | E12.1 | P1-20 |
| 12.02 | 🔴 | Three distinct legal procedures when feasible | E12.1 | P1-20 |
| 12.03 | 🔴 | Fewer when constrained | E12.1 | P1-20 |
| 12.04 | 🔴 | Decline | E12.1 | P1-20 |
| 12.05 | 🔴 | One confirmed operation | E12.1 | P1-20 |
| 12.06 | 🔴 | No mandatory currency | E12.1 | P1-20 |
| 12.07 | 🔴 | Sacrifice destroys to strengthen | E12.1 | P1-20 |
| 12.08 | 🔴 | Equivalent cross-family Conversion | E12.1 | P1-20 |
| 12.09 | 🔴 | Compatible randomized Experimentation | E12.1 | P1-20 |
| 12.10 | 🔴 | Disclosed risk | E12.1 | P1-20 |
| 12.11 | 🔴 | Refine chosen property | E12.1 | P1-20 |
| 12.12 | 🔴 | Consequence preview | E12.1 | P1-20 |
| 12.13 | 🔴 | Preserve caps and trigger limits | E12.1 | P1-20 |
| 12.14 | 🔴 | Preserve Duo legality | E12.1 | P1-20 |
| 12.15 | ⚪ | Transference | E12.2 | P1-20 |
| 12.16 | ⚪ | Replication | E12.2 | P1-20 |
| 12.17 | ⚪ | Fusion as R&D procedure | E12.2 | P1-20 |
| 12.18 | 🔴 | Restricted early Lounge | E12.3 | P1-21 |
| 12.19 | 🔴 | Visible locked access | E12.3 | P1-21 |
| 12.20 | 🔴 | Earned admission without consuming an exit | E12.3 | P1-21 |
| 12.21 | 🔴 | Exactly three privileges | E12.3 | P1-21 |
| 12.22 | 🔴 | Insider Information reveals rewards and encounters | E12.3 | P1-21 |
| 12.23 | 🔴 | Corporate Restructuring changes future options | E12.3 | P1-21 |
| 12.24 | 🔴 | Preferential Treatment exclusive benefit | E12.3 | P1-21 |
| 12.25 | 🔴 | Revalidate paths and counts | E12.3 | P1-21 |
| 12.26 | 🔴 | Revalidate pending events, secret links and votes | E12.3 | P1-21 |
| 12.27 | 🔴 | Protect settled Nodes | E12.3 | P1-21 |
| 12.28 | 🔴 | Personal versus group scope | E12.3 | P1-21 |
| 12.29 | ⚪ | Exact Lounge career gate | E12.4 | P1-21 |

- **E12.1** [L19921–19923,20292–20306,19834–19859,28334–28359,28596–28604](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L19921) · canTake and gainPower gate acquisitions. No procedure selection, destructive edit or preview.
- **E12.2** [L19921–19923,20292–20306,19834–19859](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L19921) · Experiments and deferred Fusion are distinct from Mothlight chest fusion.
- **E12.3** [L19921–19923,20292–20306,19834–19859,20093–20184](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L19921) · Static graph validator has no Lounge unlock, privilege or mutation caller. No Networking or Executive Order required.
- **E12.4** [L19921–19923,20292–20306,19834–19859](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L19921) · Event pass is one example.

### 13 · Mystery

| ID | Status | Requirement | Trace | Job |
|---|---|---|---|---|
| 13.01 | 🔴 | Question-mark destination | E13.1 | P1-22 |
| 13.02 | 🔴 | Encounters | E13.1 | P1-22 |
| 13.03 | 🔴 | Dilemmas | E13.1 | P1-22 |
| 13.04 | 🔴 | Contracts | E13.1 | P1-22 |
| 13.05 | 🔴 | Discoveries | E13.1 | P1-22 |
| 13.06 | 🔴 | Wildcards | E13.1 | P1-22 |
| 13.07 | 🔴 | Prefer unseen | E13.1 | P1-22 |
| 13.08 | 🔴 | No same-run repeat | E13.1 | P1-22 |
| 13.09 | 🔴 | Remaining reachable targets | E13.1 | P1-22 |
| 13.10 | 🔴 | Capability and prior-choice checks | E13.1 | P1-22 |
| 13.11 | 🔴 | Decline material risk | E13.1 | P1-22 |
| 13.12 | 🔴 | Ability and Charm conditions | E13.1 | P1-22 |
| 13.13 | 🔴 | Resource conditions | E13.1 | P1-22 |
| 13.14 | 🔴 | Profession, rank and knowledge conditions | E13.1 | P1-22 |
| 13.15 | 🔴 | Immediate effect | E13.2 | P1-22 |
| 13.16 | 🔴 | Temporary effect | E13.2 | P1-22 |
| 13.17 | 🔴 | Run-long effect | E13.2 | P1-22 |
| 13.18 | 🔴 | Persistent discovery or unlock | E13.2 | P1-22 |
| 13.19 | 🔴 | Stable effect ID and prerequisites | E13.2 | P1-22 |
| 13.20 | 🔴 | Expiration | E13.2 | P1-22 |
| 13.21 | 🔴 | Cancellation | E13.2 | P1-22 |
| 13.22 | 🔴 | Exactly-once resolution | E13.2 | P1-22 |
| 13.23 | 🔴 | Invalid target recovery | E13.2 | P1-22 |
| 13.24 | 🔴 | Return committed equipment | E13.2 | P1-22 |
| 13.25 | 🔴 | Delayed payoff | E13.2 | P1-22 |
| 13.26 | 🔴 | Recurring character | E13.2 | P1-22 |
| 13.27 | 🔴 | Brief skippable interaction | E13.2 | P1-22 |

- **E13.1** [L19921–19923,20292–20306,19834–19859](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L19921) · No Mystery pool or choice dispatch in KINDS, toRoute or enterStop.
- **E13.2** [L20932–20954,21160–21179,28596–28637](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L20932) · No event ledger in run grants or profile snapshot. Illustrative whistleblower, delivery and elevator stories are optional.

### 14 · Optional difficulty

| ID | Status | Requirement | Trace | Job |
|---|---|---|---|---|
| 14.01 | 🔴 | Wager from first eligible Room | E14.1 | P1-23 |
| 14.02 | 🔴 | Compatible achievable objective | E14.1 | P1-23 |
| 14.03 | 🔴 | Disclose stake and return | E14.1 | P1-23 |
| 14.04 | 🔴 | Personal acceptance and settlement | E14.1 | P1-23 |
| 14.05 | 🔴 | Overtime after first Assignment | E14.2 | P1-23 |
| 14.06 | 🔴 | Replace one Assignment | E14.2 | P1-23 |
| 14.07 | 🔴 | Keep three to five rooms | E14.2 | P1-23 |
| 14.08 | 🔴 | Profession-specific change | E14.2 | P1-23 |
| 14.09 | 🔴 | Preview danger and higher payout | E14.2 | P1-23 |
| 14.10 | 🔴 | Preserve normal alternative | E14.2 | P1-23 |
| 14.11 | 🔴 | Ordinary opponent defeat gate | E14.3 | P1-23 |
| 14.12 | 🔴 | Review preview and opt-in | E14.3 | P1-23 |
| 14.13 | 🔴 | Manager Review example | E14.3 | P1-23 |
| 14.14 | 🔴 | Director Review example | E14.3 | P1-23 |
| 14.15 | 🔴 | Chief Review example | E14.3 | P1-23 |
| 14.16 | 🔴 | Changed mechanics by opponent | E14.3 | P1-23 |
| 14.17 | 🔴 | Compensation preview | E14.3 | P1-23 |
| 14.18 | 🔴 | Discovery combinations | E14.3 | P1-23 |
| 14.19 | 🔴 | Compatible stacking | E14.3 | P1-23 |
| 14.20 | 🔴 | Reject contradictions | E14.3 | P1-23 |
| 14.21 | 🔴 | Group escalation ballot | E14.3 | P1-23 |
| 14.22 | 🔴 | Exactly-once compensation | E14.3 | P1-23 |

- **E14.1** [L3926–3939,19618–19659,19921–19923](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L3926) · rollTwist has no player stake or contract. Trial pacts are separate.
- **E14.2** [L19921–19923,20292–20306,19834–19859,29988](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L19921) · Overtime Contract is an invasion item. No Assignment escalation field or loader.
- **E14.3** [L3926–3939,19618–19659,19921–19923,21015–21043](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L3926) · No reviewed encounter variant or risk settlement. Workshop marks only record distinct mains.

### 15 · Discovery and Crossroads

| ID | Status | Requirement | Trace | Job |
|---|---|---|---|---|
| 15.01 | 🔴 | Accessible secrets | E15.1 | P1-24 |
| 15.02 | 🔴 | Intermediate secrets | E15.1 | P1-24 |
| 15.03 | 🔴 | Obscure secrets | E15.1 | P1-24 |
| 15.04 | 🔴 | Knowledge-first access | E15.1 | P1-24 |
| 15.05 | 🔴 | Explicit progression gates | E15.1 | P1-24 |
| 15.06 | 🔴 | Discovery retained on failure | E15.1 | P1-24 |
| 15.07 | 🔴 | Procedural Proficiency | E15.1 | P1-24 |
| 15.08 | 🔴 | Execution Mastery | E15.1 | P1-24 |
| 15.09 | 🔴 | Reachable clues and solutions | E15.1 | P1-24 |
| 15.10 | 🔴 | Solo alternative | E15.1 | P1-24 |
| 15.11 | 🔴 | Observation puzzle | E15.1 | P1-24 |
| 15.12 | 🔴 | Interaction or execution puzzle | E15.1 | P1-24 |
| 15.13 | 🔴 | Multi-run clue | E15.1 | P1-24 |
| 15.14 | 🔴 | Hidden Node reveal | E15.2 | P1-24 |
| 15.15 | 🔴 | Hidden Connection edge | E15.2 | P1-24 |
| 15.16 | 🔴 | Detour with intended return | E15.2 | P1-24 |
| 15.17 | 🔴 | Hidden Replacement with equivalent duties | E15.2 | P1-24 |
| 15.18 | 🔴 | Discovered Assignment shortcut | E15.2 | P1-24 |
| 15.19 | 🔴 | No skipped payout | E15.2 | P1-24 |
| 15.20 | 🔴 | No skipped progression | E15.2 | P1-24 |
| 15.21 | 🔴 | No skipped Wager | E15.2 | P1-24 |
| 15.22 | 🔴 | Keep mandatory fights | E15.2 | P1-24 |
| 15.23 | 🔴 | Separate skipped and cleared counts | E15.2 | P1-24 |
| 15.24 | 🔴 | Reusable milestone hook | E15.2 | P1-24 |
| 15.25 | ⚪ | Endless mode | E15.3 | P1-24 |
| 15.26 | ⚪ | Formal speedrun categories | E15.3 | P1-24 |
| 15.27 | ✅ | Mundane gateway and direct departure | E15.4 | P1-25 |
| 15.28 | ✅ | Progression-gated permanent refunds | E15.4 | P1-25 |
| 15.29 | 🔴 | Multiple unlockable Crossroads variants | E15.5 | P1-25 |
| 15.30 | 🔴 | Mundane variant fallback after unlock | E15.5 | P1-25 |
| 15.31 | 🔴 | Persistent environmental accomplishments | E15.5 | P1-25 |
| 15.32 | 🔴 | Rescued employees | E15.5 | P1-25 |
| 15.33 | 🔴 | Persistent discoveries in scenery | E15.5 | P1-25 |
| 15.34 | 🔴 | Visible evolution across runs | E15.5 | P1-25 |
| 15.35 | 🔴 | Retain exits without extra node or forced visit | E15.5 | P1-25 |

- **E15.1** [L7198–7211,28853–28871,20939,21222–21235](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L7198) · Workshop blueprint triggers are known milestones. No tiered puzzle generator, solution or mastery state.
- **E15.2** [L19990–20062,20242–20280,19867–19883](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L19990) · Generated graph and choose require fixed edges. No reveal, skip or transformed path state.
- **E15.3** [L19911–19923](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L19911) · Phase 7.
- **E15.4** [L7198–7211,28853–28871,21028–21033,21542–21574](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L7198) · enterHub permits leaving without a purchase. Workshop uses distinct bosses.
- **E15.5** [L7198–7211,28853–28871,20939](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L7198) · No variant selector or persistent hub state. Records, Maintenance and HR are examples.

### 16 · Encounters and records

| ID | Status | Requirement | Trace | Job |
|---|---|---|---|---|
| 16.01 | 🔴 | Disguised employees | E16.1 | P1-26 |
| 16.02 | 🔴 | Supernatural encounters | E16.1 | P1-26 |
| 16.03 | 🔴 | Recurring NPC progression | E16.1 | P1-26 |
| 16.04 | 🔴 | Friendly mimic | E16.1 | P1-26 |
| 16.05 | 🔴 | Mischievous mimic | E16.1 | P1-26 |
| 16.06 | 🔴 | Hostile mimic | E16.1 | P1-26 |
| 16.07 | 🔴 | Observable tells | E16.1 | P1-26 |
| 16.08 | 🔴 | Break Room exclusion | E16.1 | P1-26 |
| 16.09 | 🔴 | Secret management | E16.2 | P1-26 |
| 16.10 | 🔴 | Compatible replacement counts once | E16.2 | P1-26 |
| 16.11 | 🔴 | Optional extra cannot double-count | E16.2 | P1-26 |
| 16.12 | 🔴 | Repeatable distinct reward | E16.2 | P1-26 |
| 16.13 | 🔴 | First-time unlock | E16.2 | P1-26 |
| 16.14 | 🔴 | Exclusive Power support | E16.2 | P1-26 |
| 16.15 | 🔴 | Exclusive Charm support | E16.2 | P1-26 |
| 16.16 | 🔴 | Cosmetic rewards | E16.2 | P1-26 |
| 16.17 | 🔴 | Permanent discoveries | E16.2 | P1-26 |
| 16.18 | 🔴 | Live versus pending content inventory | E16.2 | P1-26 |
| 16.19 | 🟡 | Employee Profile | E16.3 | P1-27 |
| 16.20 | 🟡 | Recipe Book inside Personnel File | E16.3 | P1-27 |
| 16.21 | 🟡 | Employment History | E16.3 | P1-27 |
| 16.22 | 🔴 | Crossroads entry | E16.4 | P1-27 |
| 16.23 | 🔴 | Pause entry | E16.4 | P1-27 |
| 16.24 | 🔴 | Performance Reviews section | E16.4 | P1-27 |
| 16.25 | 🔴 | Training Manual | E16.4 | P1-27 |
| 16.26 | 🔴 | Employee Directory | E16.4 | P1-27 |
| 16.27 | 🔴 | Management Directory | E16.4 | P1-27 |
| 16.28 | 🔴 | Corporate Assets | E16.4 | P1-27 |
| 16.29 | 🔴 | Confidential Files | E16.4 | P1-27 |
| 16.30 | 🔴 | Public visibility | E16.4 | P1-27 |
| 16.31 | 🔴 | Classified hints | E16.4 | P1-27 |
| 16.32 | 🔴 | Redactions | E16.4 | P1-27 |
| 16.33 | 🔴 | Unlisted entries | E16.4 | P1-27 |
| 16.34 | 🔴 | No leaks via labels or totals | E16.4 | P1-27 |
| 16.35 | 🟡 | Career accomplishments | E16.5 | P1-27 |
| 16.36 | 🔴 | Combat accomplishments | E16.5 | P1-27 |
| 16.37 | 🟡 | Professional accomplishments | E16.5 | P1-27 |
| 16.38 | 🟡 | Experimental accomplishments | E16.5 | P1-27 |
| 16.39 | 🔴 | Exploration accomplishments | E16.5 | P1-27 |
| 16.40 | 🔴 | Investigation accomplishments | E16.5 | P1-27 |
| 16.41 | 🔴 | Social accomplishments | E16.5 | P1-27 |
| 16.42 | 🟡 | Management accomplishments | E16.5 | P1-27 |
| 16.43 | 🔴 | Overtime accomplishments | E16.5 | P1-27 |
| 16.44 | 🔴 | Efficiency accomplishments | E16.5 | P1-27 |
| 16.45 | 🔴 | Cooperation accomplishments | E16.5 | P1-27 |
| 16.46 | 🔴 | Competitive accomplishments | E16.5 | P1-27 |
| 16.47 | 🔴 | Content rewards by accomplishment | E16.6 | P1-27 |
| 16.48 | 🔴 | Functionality rewards by accomplishment | E16.6 | P1-27 |
| 16.49 | 🔴 | Cosmetic awards | E16.6 | P1-27 |
| 16.50 | 🔴 | Prestige accolades | E16.6 | P1-27 |
| 16.51 | ✅ | Permanent raw stats concentrated in Workshop | E16.7 | P1-27 |
| 16.52 | 🔴 | Optional investigation path | E16.8 | P1-28 |
| 16.53 | 🔴 | Linked clues across runs | E16.8 | P1-28 |
| 16.54 | 🔴 | Visible progress | E16.8 | P1-28 |
| 16.55 | 🔴 | Recover missed clues | E16.8 | P1-28 |
| 16.56 | 🔴 | Progress without blocking promotions | E16.8 | P1-28 |
| 16.57 | ⚪ | Founder explanation | E16.9 | P1-28 |
| 16.58 | ⚪ | Investigation ending | E16.9 | P1-28 |
| 16.59 | ⚪ | Final investigation reward | E16.9 | P1-28 |

- **E16.1** [L19921–19923,20292–20306,19834–19859,7198–7211](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L19921) · No NPC or mimic encounter state, placement rules or associated tell dispatch.
- **E16.2** [L19867–19883,19920–19923,21015–21043,28438–28443](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L19867) · Standard boss pools and spoils only. Both accounting rules recorded, either encounter form may demonstrate the feature.
- **E16.3** [L21427–21503,20939,29150–29166](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L21427) · Existing appearance, recipe records and aggregate wins and runs are reusable. No Personnel File container or timeline.
- **E16.4** [L21468–21503,29035,29150–29166,20939](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L21468) · showScreen, fillPause and renderWorkshop provide no dossier navigation or disclosure policy.
- **E16.5** [L21468–21503,29035,29150–29166,20939,21214–21235](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L21468) · Wins, boss marks, recipes and specific zone flags exist independently. No categorized accomplishment settlement or presentation.
- **E16.6** [L21468–21503,29035,29150–29166,20939](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L21468) · Workshop reveals paid upgrades. No general award catalog or claims.
- **E16.7** [L20837–20859,21060–21076](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L20837) · applyMeta reads Workshop levels.
- **E16.8** [L21468–21503,29035,29150–29166,20939](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L21468) · Profile and UI lack investigation records and clue chain.
- **E16.9** [L21468–21503,29035,29150–29166,20939](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L21468) · Deliberately open.

### 17 · Integration and recovery

| ID | Status | Requirement | Trace | Job |
|---|---|---|---|---|
| 17.01 | ✅ | Frame rollback machinery | E17.1 | P0-29 |
| 17.02 | ✅ | Temporary campaign link grace | E17.1 | P0-29 |
| 17.03 | ✅ | Guest waits for next run when joining late | E17.1 | P0-29 |
| 17.04 | 🟡 | Authoritative payment and offer identities | E17.2 | P0-29 |
| 17.05 | 🟡 | Map revision and transition continuity | E17.2 | P0-29 |
| 17.06 | 🟡 | Personal profile isolation | E17.2 | P0-29 |
| 17.07 | 🔴 | Shared consequence votes | E17.3 | P0-29 |
| 17.08 | 🔴 | Shared risk votes | E17.3 | P0-29 |
| 17.09 | 🔴 | Personal respec, activity and Wager ownership | E17.3 | P0-29 |
| 17.10 | 🔴 | Stable unlock and event outcomes | E17.3 | P0-29 |
| 17.11 | 🔴 | Mixed-progression access policy | E17.3 | P0-29 |
| 17.12 | 🔴 | Refresh restores live campaign seed and position | E17.3 | P0-29 |
| 17.13 | 🔴 | Recover pending offers and obligations | E17.3 | P0-29 |
| 17.14 | 🔴 | Separate persistent discovery history | E17.3 | P0-29 |
| 17.15 | 🔵 | Campaign transport and relay fallback | E17.4 | P0-29 |
| 17.16 | 🔵 | Disconnect and rejoin continuity | E17.4 | P0-29 |
| 17.17 | 🔵 | Device synchronization without drift | E17.4 | P0-29 |
| 17.18 | 🔵 | Simultaneous independent routes under load | E17.4 | P0-29 |
| 17.19 | ✅ | Existing keyboard input | E17.5 | P1-30 |
| 17.20 | ✅ | Touch input and HUD | E17.5 | P1-30 |
| 17.21 | ✅ | Pause return for existing play | E17.5 | P1-30 |
| 17.22 | 🔴 | New service UI and return paths | E17.6 | P1-30 |
| 17.23 | 🔵 | Physical mobile layout and performance | E17.7 | P1-30 |
| 17.24 | 🔵 | Camera, touch and focus recovery | E17.7 | P1-30 |

- **E17.1** [L25638–25712,26034–26113,26285–26304,26539,28208–28212](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L25638) · rbSave and rbLoad support rollback. rbWatch extends PvP hold to 20 seconds. Lobby explains next-run entry.
- **E17.2** [L25939–25969,20252–20258,20990–21012](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L25939) · Pick serials and event keys exist. Ordinary shop actions rely on stock index and ID. No complete transaction record across refresh.
- **E17.3** [L20366–20540,20935–20946,25939–25969,31675–31689](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L20366) · Profile omits world and event state. Quick host resume belongs to Online. No shared P3 decision packet or profile merge.
- **E17.4** [L23892–23897,24147–24175,24440–24491,26175–26304](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L23892) · Inspect peer, fallback, lost input and confirmed state independently of quick Online.
- **E17.5** [L6885–6898,29150–29282,29320–29354,25895–25914](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L6885) · kbDown and pointer handlers supply normal controls, rbSample feeds online play.
- **E17.6** [L19921–19923,20292–20306,19834–19859,29035,29150–29166](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L19921) · No added service panels to bind or dismiss.
- **E17.7** [L28933–28948,29150–29354](https://github.com/Skuhm/Baird-Bash-Inc./blob/791ec17c33daf68d07fa75da2a373515f901a8cb/index.html#L28933) · Handlers and layout preferences cannot establish device usability.

## Combat catalog · Task 7 detail

Each row traces the implemented campaign definition to representative consumers. These checks cover static wiring only. All exact numeric outcomes, activation conditions and combinations require runtime checks. Shared counter ownership and the rival-hit exception above apply across this catalog.

- Powers, rule changers, evolutions and Duos use canTake → powerChoices → pickList → choose → gainPower (28334–28345, 28376–28404, 28527–28539, 28596–28636). Mothlight uses swFuse (16887–16896). Inspect cardHTML 28496–28522.
- Inspiration and Mastery use newRun or giftChoices → gainInsp or gainMast (7141–7142, 28444–28463). Charms use charmChoices → takeCharmCard or buy (28406–28413, 7077–7087, 28761–28776). Guest paths use guestChoose and guestShopCmd (22697–22759).
- calcHit 7535–7559 evaluates ordered Charm functions. strike 7741–7806 takes a pre-hit snapshot, debits costs and resolves events. Follow directCharms 7585, synPre 7614, synDebit 7626, synResolve 7641, dashCross 7700, addStatus 7827, updateEchoes 7907 and updateStatus 7932. First-contact bits use local slots. Backbeat is separately priced at 21107 and fired at 7804.

| Status | Type | Item and ID | Definition | Effect lines in index.html |
|---|---|---|---:|---|
| ✅ | Power | Hot Streak `hot` | 1084 | 7495 |
| ✅ | Power | Flare Finisher `flare` | 1086 | 7808 |
| ✅ | Power | Fire Trail `trail` | 1088 | 8372, 8914, 9209, 9216, 10011, 11783 |
| ✅ | Power | Fury `fury` | 1090 | 7518 |
| ✅ | Power | Searing Crits `searing` | 1092 | 7501 |
| ✅ | Power | Flashpoint `flash` | 1094 | 7786 |
| ✅ | Power | Kindling `kindling` | 1096 | 7496 |
| ✅ | Power | Riptide `riptide` | 1099 | 7503, 7809 |
| ✅ | Power | Undertow `undertow` | 1101 | 8503, 8504, 11791 |
| ✅ | Power | Splash `splash` | 1103 | 7782 |
| ✅ | Power | Still Water `still` | 1105 | 7545, 7575 |
| ✅ | Power | Downpour `downpour` | 1107 | 7766 |
| ✅ | Power | Chill `chill` | 1109 | 7672, 7836, 7839, 7849 |
| ✅ | Power | Flash Freeze `freeze` | 1111 | 7856, 7859 |
| ✅ | Power | Adrenaline `adren` | 1114 | 7519, 7895 |
| ✅ | Power | First Strike `first` | 1116 | 7520 |
| ✅ | Power | Shadow Step `step` | 1118 | 7588, 7712, 7803, 7832, 7841, 8032 |
| ✅ | Power | Extra Dodge `dodge` | 1120 | 8343, 10091, 14981, 28602 |
| ✅ | Power | Backstab `backstab` | 1122 | 7552 |
| ✅ | Power | Pressure `pressure` | 1124 | 7810 |
| ✅ | Power | Executioner `exec` | 1126 | 7553 |
| ✅ | Power | Glass Edge `glass` | 1128 | 7521, 8102 |
| ✅ | Power | Live Wire `wire` | 1131 | 7783 |
| ✅ | Power | Thunder Stomp `tstomp` | 1133 | 7792, 7794 |
| ✅ | Power | Capacitor `cap` | 1135 | 7748, 7902, 7903 |
| ✅ | Power | Chain Lightning `chain` | 1137 | 7823 |
| ✅ | Power | Overload `overload` | 1139 | 7817, 7960 |
| ✅ | Power | Deep Charge `deep` | 1141 | 7497 |
| ✅ | Duo | Steam `steam` | 1145 | 7824 |
| ✅ | Duo | Snuff Out `snuff` | 1147 | 7802 |
| ✅ | Duo | Overheat `overheat` | 1149 | 7498 |
| ✅ | Duo | Riptide Dance `dance` | 1151 | 7505 |
| ✅ | Duo | Shatter `shatter` | 1153 | 7858, 7984 |
| ✅ | Duo | Static Step `sstep` | 1155 | 7800 |
| ✅ | Duo | Boilover `boilover` | 1158 | 7616 |
| ✅ | Duo | Redline `redline` | 1160 | 7619 |
| ✅ | Duo | Ignition `ignition` | 1162 | 7617 |
| ✅ | Duo | Low Tide `lowtide` | 1164 | 7618 |
| ✅ | Duo | Reservoir `reservoir` | 1166 | 7621, 7790 |
| ✅ | Duo | Switchboard `switchboard` | 1168 | 7622 |
| ✅ | Rule | Echo Finish `echofin` | 1179 | 7749 |
| ✅ | Rule | Blade Dash `bdash` | 1181 | 8382, 9209, 9215, 10016, 13842, 13846 |
| ✅ | Rule | Contagion `contag` | 1183 | 8024, 8049 |
| ✅ | Evolution | Wildfire `wildfire` | 1190 | 7764 |
| ✅ | Evolution | Maelstrom `maelstrom` | 1192 | 7892 |
| ✅ | Evolution | Death Mark `deathmark` | 1194 | 7738, 8030, 8049 |
| ✅ | Evolution | Thunderfall `thunderfall` | 1196 | 7793 |
| ✅ | Inspiration | Hot Blood `hotblood` | 1203 | 7494, 7501 |
| ✅ | Inspiration | Flow `flow` | 1204 | 7504 |
| ✅ | Inspiration | Light Feet `feet` | 1205 | 8097 |
| ✅ | Inspiration | Spark Plug `spark` | 1206 | 7799 |
| ✅ | Inspiration | Kindler `kindle` | 1207 | 7531 |
| ✅ | Inspiration | Tidal Pull `tidal` | 1208 | 7549 |
| ✅ | Inspiration | Veil Step `veil` | 1209 | 7551 |
| ✅ | Inspiration | Surge `surge` | 1210 | 7532 |
| ✅ | Mastery | Giant Slayer `slayer` | 1213 | 7523 |
| ✅ | Mastery | Guard Crusher `crusher` | 1214 | 7524 |
| ✅ | Mastery | Momentum `momentum` | 1215 | 8066 |
| ✅ | Mastery | Clean Finish `clean` | 1216 | 7746 |
| ✅ | Mastery | Heavy Boots `boots` | 1217 | 8495, 9300, 9302, 16235, 16241, 16477 |
| ✅ | Mastery | Devotion `devotion` | 1218 | 7525 |
| ✅ | Mastery | Iron Skin `iron` | 1219 | 7094 |
| ✅ | Mastery | Bloodthirst `thirst` | 1220 | 8060 |
| ✅ | Mastery | Golden Touch `midas` | 1221 | 8058 |
| ✅ | Mastery | Second Strike `twice` | 1222 | 7780 |
| ✅ | Mastery | Deadeye `deadeye` | 1223 | 7548 |
| ✅ | Mastery | Frenzy `frenzy` | 1224 | 7530 |
| ✅ | Mastery | Guardian Angel `angel` | 1225 | 8103 |
| ✅ | Mastery | Quick Draw `quickdraw` | 1226 | 7096 |
| ✅ | Mastery | Wide Arc `arc` | 1227 | 7097, 7098 |
| ✅ | Mastery | Scholar `scholar` | 1228 | 28440, 28458 |
| ✅ | Mastery | Stout `stout` | 1229 | 28457 |
| ✅ | Mastery | Opener `opener` | 1230 | 7527 |
| ✅ | Mastery | Reaper `reaper` | 1231 | 7528 |
| ✅ | Mastery | Fleet Foot `fleet` | 1232 | 7095 |
| ✅ | Charm | Whetted `whet` | 1253 | 7556 |
| ✅ | Charm | Hot Coal `coal` | 1254 | 7556 |
| ✅ | Charm | Tally `tally` | 1255 | 7556 |
| ✅ | Charm | Last Stand `stand` | 1256 | 7556 |
| ✅ | Charm | Crowbar `crow` | 1257 | 7556 |
| ✅ | Charm | Mirror `mirror` | 1258 | 7556 |
| ✅ | Charm | Piggy Bank `piggy` | 1259 | 8056 |
| ✅ | Charm | Skydiver `sky` | 1260 | 7556 |
| ✅ | Charm | Lucky Eye `eye` | 1261 | 7556 |
| ✅ | Charm | Afterimage `after` | 1262 | 7556 |
| ✅ | Charm | Prism `prism` | 1263 | 7556 |
| ✅ | Charm | Hourglass `hour` | 1264 | 7556 |
| ✅ | Charm | Bully `bully` | 1265 | 7556 |
| ✅ | Charm | Fresh Cut `fresh` | 1266 | 7556 |
| ✅ | Charm | Thrift `thrift` | 1267 | 7556 |
| ✅ | Charm | Slipstream `slip` | 1268 | 7556 |
| ✅ | Charm | Brawn `brawn` | 1269 | 7556 |
| ✅ | Charm | Giant Killer `giant` | 1270 | 7556 |
| ✅ | Charm | Blaze Heart `blaze` | 1271 | 7556 |
| ✅ | Charm | Hunter’s Mark `hunt` | 1272 | 7556 |
| ✅ | Charm | Mixed Bag `mixed` | 1273 | 7556 |
| ✅ | Charm | Clover `clover` | 1274 | 7100, 7288, 19635 |
| ✅ | Charm | Apex `apex` | 1275 | 7556 |
| ✅ | Family Charm | Tinder `tinder` | 1279 | 7586 |
| ✅ | Family Charm | Bellows `bellows` | 1280 | 7948 |
| ✅ | Family Charm | Slow Burn `slowburn` | 1281 | 7831, 8025 |
| ✅ | Family Charm | Kiln `kiln` | 1282 | 7610, 7946, 8039 |
| ✅ | Family Charm | Ripple `ripple` | 1283 | 7589 |
| ✅ | Family Charm | Echo Chamber `chamber` | 1284 | 7776 |
| ✅ | Family Charm | Deep Water `deepwater` | 1285 | 7508, 7750 |
| ✅ | Family Charm | High Tide `hightide` | 1286 | 7507 |
| ✅ | Family Charm | Tag `tag` | 1287 | 7588 |
| ✅ | Family Charm | Lingering Mark `linger` | 1288 | 7737, 8028, 8033 |
| ✅ | Family Charm | Grudge `grudge` | 1289 | 7730 |
| ✅ | Family Charm | Cutthroat `cutthroat` | 1290 | 8040, 1297, 7556 |
| ✅ | Family Charm | Live Rounds `rounds` | 1291 | 7587 |
| ✅ | Family Charm | Feedback `feedback` | 1292 | 7971 |
| ✅ | Family Charm | Overcharge `overcharge` | 1293 | 7835, 8027 |
| ✅ | Family Charm | Battery `battery` | 1294 | 7961, 7966 |
| ✅ | Pair Charm | Wick `wick` | 1306 | 7925 |
| ✅ | Pair Charm | Backdraft `backdraft` | 1307 | 7620 |
| ✅ | Pair Charm | Ash Brand `ashbrand` | 1308 | 7832 |
| ✅ | Pair Charm | Pallbearer `pall` | 1309 | 8050 |
| ✅ | Pair Charm | Hot Wire `hotwire` | 1310 | 7781 |
| ✅ | Pair Charm | Pilot Light `pilot` | 1311 | 7837 |
| ✅ | Pair Charm | Cold Read `coldread` | 1312 | 7693, 7713 |
| ✅ | Pair Charm | Rebound `rebound` | 1313 | 7774, 7918 |
| ✅ | Pair Charm | Ballast `ballast` | 1314 | 7797 |
| ✅ | Pair Charm | Hailstone `hailstone` | 1315 | 7789 |
| ✅ | Pair Charm | Tracer `tracer` | 1316 | 7803 |
| ✅ | Pair Charm | Ground Wire `groundwire` | 1317 | 7693, 7698, 7706 |

## Decisions that affect fixes

- PVP.md lines 19–25, 41–43, 51–67 and 90–104 previously mentioned moving tabletop pieces, intersecting maps, sabotage, score weights, safety windows, timing, alternative finales, death settings and advanced antagonist tools. The current campaign contract narrows the proof and leaves several defaults open. No evidence these broader features ship in the campaign. Confirm retention separately. Preserve the explicit host options in the matrix.
- Confirm whether failing a timed mandatory encounter counts toward danger depth, whether allied healing and revives are intentionally pooled and how mixed discoveries determine access. Do not conflate passing a fight with defeating its ordinary version. Keep multi-guest deadlocks visible for design.
- P3’s opening map hypotheses are 1–2 Overtime, 2–3 Closet, 2–3 Break Room, 3–5 Mystery, 1–2 R&D, 0–1 Lounge and 0–1 hidden Lost & Found. No quota inferred. Names of example stories, activities outside the specified pools, props and Crossroads variants are not mandatory.

**Exit condition** · Re-audit changed paths at the new head, resolve every material red, purple, orange and yellow finding and document any explicitly changed scope. Runtime-only checks then transfer to Testing 1.
