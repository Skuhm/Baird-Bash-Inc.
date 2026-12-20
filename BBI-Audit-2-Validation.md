# Audit 2 · Independent recovery validation

19 December 2026 Pacific · **Hold Testing 1.** [Candidate d6fdd2b](https://github.com/Skuhm/Baird-Bash-Inc./tree/d6fdd2bd05cf537320450fbdfc53d05845fbf7a6) · [Previous audit at 75b19cd](https://github.com/Skuhm/Baird-Bash-Inc./blob/75b19cd/BBI-Audit-2-Recovery.md) · [Claims reviewed first](https://github.com/Skuhm/Baird-Bash-Inc./blob/d6fdd2b/BBI-Audit-2-Fixes.md#recovery-fixes-bbi-audit-2-recoverymd-at-75b19cd)

**The principal blocker is guest progress loss.** The game can close a guest's run with a win while silently discarding a Duo recipe and blueprint. Local-only players also have a path through the save failure warning. The original six reproductions all improved. Wider recovery remains incorrect.

**83 verified / 106 = 78.3%** strict coverage of the original remediation inventory. 20 partial, 2 missing, 1 incorrect. The prior 79 gained 01.11, 07.41, 07.43 and 16.46. Only verified items count. This differential review carries forward 101 prior verdicts, with the five formerly incorrect rows reconsidered. The four new findings below overlap existing requirements and add no denominator. The percentage measures the 106 repair items, separate from Task 18's 271 checks and the browser 50. No new comprehensive gameplay run.

## Independent findings and repair order

### Z1 · High · Earlier guest awards disappear when the result succeeds first

**Evidence from jsdom with simulated seats and assisted local Chromium.** The game creates personal events in `index.html` 25912–17 (`wkGot`), 25447–54 (`wkEvent`) and 25732–42 (`wkRunEnd`). At restart, `initSaves` 25403–07 loads the device queue. The menu reports seat 0 at 30418. The eligibility filter in `wkRunOpen` 25555–57 uses today's seat for live events *and* previously selected device credits. In `wkFlush` 25514–22 a refused award for guest 1, 2 or 3 can therefore be skipped by the result guard. `wkCloseRun` 25772–78 seals the run. On the next load `wkHas` 25622–28 makes the unearned keys look settled and `wkPendLoad` 25604–13 drops them.

Reproduce with the page helper in `tests/recovery-sweep.cjs` 31–69. Start a separate blank profile for each seat. Refuse only the profile write, allow the waiting list, and use the actual award producer. This is the core of my temporary probe.

```js
for (let i = 0; i < 4; i++) {
  const a = await page({}, {localRefuse:[SAVE]})
  a.J(`startGame(1); while(g.ui==='pick') choose(0); g.wkEv=[];
       WKNET.me=()=>${i}; WKNET.idx=()=>${i}; WKNET.on=()=>true;
       wkGot(Object.values(PW).find(p=>p.duo)); wkRunEnd(true); wkFlush(1);
       return wkPendList().map(e=>e.k)`)
  let s = a.store()
  done(a)
  for (const failFirst of [1,0]) {
    const b = await page(s,{failFirst})
    console.log(i,failFirst,b.J("return [META.wins,META.wk.rec,META.wk.bp,WK_PEND.map(e=>e.t)]"))
    s = b.store()
    done(b)
  }
}
```

| Original seat | First reload, first write refused | Second reload, writes allowed |
|---|---|---|
| 0 | 0 wins, rec + bp + re waiting | 1 win, steam + twins present, queue empty |
| 1, 2, 3 individually | 1 win, rec + bp waiting | 1 win, **neither award**, queue empty |

Chromium independently confirmed the ordering with a seeded single recipe and result, an actual storage exception and two page reloads. Seat 0 recovered the recipe. Seat 1 lost it. An in-page retry also failed for 2 and 3. No physical multiplayer session was used. The original boss pair still settles atomically. Here an entire personal group is lost.

**Repair and acceptance.** Apply live eligibility only to live events. Respect the ownership already assigned to device credits. Keep the run open through every refused personal group, including a changed seat or title screen. Verify actual recipe, blueprint, history and counters on disk through two more reloads and a replay. A closed key alone cannot prove delivery. In particular, `tests/map-progression.cjs` 173–74 counts keys using `wkHas`, which also returns true in this failure.

### Z2 · High · No close protection for a local-only failed save

In local Chromium without an account, refuse both `charmcrawl.save.v1` and `bbi_wk_pend` in Storage.setItem. Start solo, finish the initial pick, set swarm room 4, clear test setup events, call `wkAreaWin(false,true,false)` and `endRun(true)`. The boss, defeat and result were all marked wf in g.wkEv. SAVE.vol was true, WK_WAIT and WK_PEND were empty, and no list was stored. Dispatching a cancelable beforeunload event left defaultPrevented false immediately and after 3.8 seconds. Reload produced zero wins, zero shards and no defeat record. A second Chromium probe confirmed user activation, restored storage and waited 5.5 seconds idle. Three events still waited in memory, the device list was absent and navigation to about:blank succeeded without a dialog. Browser policy can separately restrict dialogs.

`index.html` 25373–86 returns false without a sent or held write. Lines 25542–47 and 25570–89 include live wf events in the failed list. The handler at 25593–96 tests only the other two queues and PvP. Section H covers a rejecting asynchronous account, which populates WK_WAIT. The public local-only path differs.

**Repair and acceptance.** Cover live confirmed unsaved events in the warning, retry when storage becomes available, and clear protection after durability. Test no account, synchronous throw, rejection, and blocked storage restored while idle. Verify protected navigation after user interaction and exactly one recovery. No guarantee is possible after a forced close with no writable store.

### Z3 · High if permitted by backend · Older successful snapshot can overwrite the new one

Assisted Chromium, **mock account only**. Refuse the local profile, leave the device queue writable, capture two promise-backed doc.set snapshots for a boss and result, and have the fake store commit and resolve the second, then the first. The remote went from 1 win and 30 shards to 0 wins and 30 shards. SAVE.dur remained 2, dirty was false, WK_WAIT was empty and the device queue absent. `index.html` 25375–88 issues overlapping full writes. At 25256–67 the largest acknowledged sequence wins locally. `tests/recovery-sweep.cjs` 147–80 covers reordered success and rejection. It does not establish durable ordering of two successful writes.

Verify the account adapter's write contract. Delayed callbacks alone cannot establish a stale commit. If the backend guarantees submission order, record that evidence and close this risk. Otherwise serialize writes or enforce revision ordering and verify with a fresh remote read after both complete. Preserve recovery when a write hangs. No production account fault established.

### Z4 · Medium · Closing a run retains an extra result key

`wkSettleRun` calls `wkCloseRun` at 25763. After that cleanup, `wkSettleAll` appends the result key at 25684 and trims at 25688. `wkTrim` 25630–34 converts evicted keys into skH. In Chromium I fed 609 distinct synthetic successful results in total, with four initial recipe cases. META.endH reached 10,962 characters, sk held 600 keys and skH held 81 characters. The newest full key was run604:end:0:re. Thus after the full list fills, these results alone add **27 ASCII characters per completed run** across the two growing fields, before other records. This is a field-length measurement. Browser quota accounting may differ.

The Fixes section gives both 18 and 9 bytes per finished run at lines 53 and 149. The old 10,000 comment at index.html 25618–20 is stale. Avoid storing redundant closed result keys where safe, measure serialized growth and correct the documentation. Protect legacy payouts, open runs and replay suppression. Leave long-term retention policy to the owner.

## Original recovery cases and independent run record

Same candidate tests against both HTML builds where a baseline is shown. The prior tree's game code matches the 75b19cd baseline. Node 24.24.0, jsdom 26.1.0 and three 0.128.0. Local browser probes used Playwright 1.62.1 and headless Chromium with local assets. Fault injection, assigned states, mock services and game hooks are test aids throughout this report. No human play is credited.

| Case | Judgment | Direct evidence and limits |
|---|---|---|
| Y1 result recovery | Verified for the original reproduction | S+ failed result recovers without redelivery, counters agree with history and replay adds nothing. Z1 shows a new dependency problem. |
| Y2 split encounter | Verified | S+ unrelated failure no longer persists half a confirmed boss pair. An already truncated legacy queue cannot restore information never written. |
| Y3 rejected account | Partial overall | S+ original rejection with writable queue recovers. Z2 covers no account. Z3 needs the actual account contract. |
| Y4 Ground Wire | Verified in simulation | S+ dashBegin records the attacker's preexisting shock on rivals. Crossing takes only owned stacks and landing applies the discharge. |
| Y5 shared dash number | Verified in simulation | S+ per-seat marks at 7734–40, 8556, 9396, 10202–11, 11622 and 15759. Two owners, repeated frames, side view, platform, roll, Fire Trail and barrel scenarios passed. |
| Y6 oldest replay | Verified at tested boundaries | S+ replay blocked at 10,001 and 10,050. Finite tests cannot establish unlimited capacity. See Z4. |

| Rerun | Candidate | Old HTML | Interpretation |
|---|---|---|---|
| node --test *.test.cjs | 163/163 | — | Includes exact embedded campaign-map, personnel, secrets and mystery copies. |
| tests/recovery-defects.cjs | 11/11 | 2/11 | Nine negative controls changed. |
| tests/recovery-combat.cjs | 13/13 | 5/13 | Eight negative controls changed. |
| tests/piece-activation.cjs | 53/53 | 53/53 | Previously unreached triggers already worked. No new implementation credit for those 31. |
| tests/recovery-sweep.cjs | 19/19 | — | Injected failures, account stand-in, legacy stores, replay, confirmation windows. Test G uses seat 0. |
| tests/rival-paths.cjs | 9/9 | — | Scripted rival interactions. |
| tests/rival-sweep.cjs | 119/119 | — | Fault and ally isolation checks across 28 powers, 12 Duos, 51 charms, 8 inspirations and 20 masteries. |
| tests/rival-effects.cjs | 119 compared, zero baseline drift | — | 84 visible offensive responses on each target class and four defensive changes. The 32 with no measurable change here have separate activation checks including Ground Wire. |

The recovery report's other suite totals, including lifecycle-sweep 87/87, are author evidence only here. Its five completed browser suites and 34 reached mode checks leave Teams unfinished. Duel, rejoin and WebRTC diagnostics were absent from that round. The reported 37 agreeing co-op samples across five runs do not resolve the prior divergent sample. The tracing at tests/modes-browser.cjs 122–37 helps investigate a recurrence. Keep the intermittent stops and Personnel observations open. A new wait for the departure step in coop-rejoin is a timing change to the test. No independent network pass is claimed. This environment exposed only loopback.

## Build identity

The [code commit](https://github.com/Skuhm/Baird-Bash-Inc./commit/6d65d5277dd1d04ccacf02d6fed3e6536f51f969) and d6fdd2b share index.html blob `6821a92f2ab75d8402fcb9975f193c45fcb29213`. Only BBI-Audit-2-Fixes.md changed in the latter. GitHub deployment [8699103887](https://api.github.com/repos/Skuhm/Baird-Bash-Inc./deployments/8699103887/statuses) succeeded at 04:46:16 UTC on Dec 20 and was superseded by [8699123687](https://api.github.com/repos/Skuhm/Baird-Bash-Inc./deployments/8699123687/statuses) for d6fdd2b, successful at 04:47:53 UTC. I fetched the [public HTML](https://skuhm.github.io/Baird-Bash-Inc./) and matched SHA-256 `b76743434dcdba35dbed1a811526270d4e4cb28a1e8d66f70b725840e14a34a0` to the candidate. The bytes cannot distinguish those commits. Public play, account behavior and joining remain unverified.

## Owner choices and targeted handoff

Keep all nine decisions open. They cover shared refresh policy (11.30, 17.12–13), promotions and rescued seniority (10.07–09), alternative Directors (10.32), Refinement (12.11), Performance Review targets (14.16), shared dial votes (15.17, 17.07), Forged Badge and Audit Trail (16.14–15), campaign bot fill (03.33) and stray visitor shots (02.40, Visitor Pass and Overtime in Barrage Hall and Trap Vault). Missing describes the two absent options, with no implementation authorization implied. Unrestricted 6, Earn on Hit 6 and 90-second checkpoints remain provisional. Adrenaline on rival knockouts and storage policy are separate questions.

1. Reproduce Z1–Z2 on d6fdd2b before repair. Retest solo, host, all guest seats, reordered lists, changed seats, refusal of each write, multiple restarts, replay and the subsequent run. Assert the actual stored values.
2. Check Z3 against an isolated real account if available. Compare remote contents from a clean client after all writes settle, including disconnect during save. Recheck competitive credits, migration and account merge. Retain the documented maximum-counter merge policy unless changed by the owner.
3. Measure Z4 before and after the 600-key transition and old 10,000 limit. Retest legacy waiting credits and closed checkpoints.
4. Complete targeted Teams, Duel payout, guest rejoin (17.16 and 07.113), network diagnostics and co-op trace runs on the repaired build. Preserve failed traces and disclose any seeded gold or injected effects.
5. Keep 17.04, 17.06, 17.08, 17.10, 17.11 and 17.22 for physical devices. Verify distinct profiles, real internet and relay fallback, drift, phone layout, touch and camera recovery. Full Testing 1 stays on hold.

## Matrix of 106 original repair items

Prior means the earlier scoped evidence was carried forward. C denotes static code, S or S0 simulation, U unit checks and B or B0 local automated browser evidence. A plus denotes assisted setup. Earlier suite results belong to their original revisions. Only the rerun table and Z probes are fresh execution evidence. References are candidate navigation anchors. Standalone file names override the default index.html. A verified simulation does not establish device or production behavior.

| ID | Exact requirement | Verdict | Candidate index.html trace unless specified | Evidence | Finding |
|---|---|---|---|---|---|
| 01.11 | Full build interactions against rival heroes | Verified | 7734–40 seatBit, dashHas/Mark, 7840–68 dashBegin/Cross/Land, 8556, 10202, 24394 vsHit | S+ recovery-combat, piece-activation, rival-paths, rival-sweep, rival-effects | Documented triggers and owner isolation in fixtures. Adrenaline on knockout and balance remain open. |
| 02.28 | Shared-home ticket ownership | Verified | 31711 mwGiveBack, 31722 mwCmd | Prior S0 invasions | Loan required. Refusal returns the ticket to its owner. |
| 02.30 | Any teammate can depart | Verified | 31722 mwCmd → 31781 mwArrive | Prior S0 invasions | Either seat can travel while the other keeps the home running. |
| 02.32 | One traveling wallet and combat state | Verified | 31628–31655 mwStOut/In and mwPut, 31687 mwSend, 8099 tickAway | Prior S defects 159–213, B+ Duel | Wallet and counters retained. Owner seats or stored tick amounts travel. Browser observation uses seeded burn. |
| 02.42 | Stable first-contact ownership across visitor changes | Verified | 7734 seatBit | Prior S0 batch3 | Marks follow the seat through slot changes. |
| 03.09 | Personal recovery spending in rival worlds | Verified | 34990–35016 healMates, healBook, buyHeal | Prior S0 economy-p1 | Competitive price ladder follows its owner through arrivals and departures. Ally healing remains separate from rival spending. |
| 03.19 | Accurate campaign description | Verified | 843 Friends panel | Prior S0 pvp-settings | Copy distinguishes separate runs from shared PvPvE. |
| 03.20 | Strict two-versus-two roster | Verified | 33650 mwNeed | Prior S0 pvp-settings | Teams requires four seats. |
| 03.27 | Campaign balanced preset | Verified | 33632 mwSetBtns → 31357 packet → 32322–32334 mwBuild, 7614 pwCap | Prior S0 pvp-settings | One rank per power, further rewards offer alternatives. |
| 03.28 | Campaign unrestricted stacking | Partial | 7614–7628 pwCap | Prior S0 pvp-settings | Ranked powers extend to a provisional minimum cap of six. Single ranks stay single. |
| 03.29 | Campaign base kits | Verified | 7614–7628 pwCap, 32322–32334 mwBuild | Prior S0 pvp-settings | Cards and effects suppressed. |
| 03.30 | Campaign Choose option | Verified | 34054–34057 pickList | Prior S0 pvp-settings | All eligible powers offered. |
| 03.31 | Campaign Random option | Verified | 33935–33947 openNextPick | Prior S0 pvp-settings | One eligible grant without a picker. |
| 03.32 | Campaign Earn on Hit option | Partial | 24416–24423, 24460 hit path, 33935 openNextPick | Prior S0 pvp-settings | Rival hits grant ranks. Normal rewards convert to gold. Six grants remains provisional. |
| 03.33 | Campaign PvP bot fill | Missing | 33632–33676 mwSetBtns, mwNeed, mwRules | C | No campaign opponent fill option. Quick versus bots do not qualify. Policy open. |
| 03.34 | Host Workshop opt-out in campaign PvP | Verified | 31357–31358 start packet | Prior S0 pvp-settings | Off clears host and guest ranks. |
| 03.35 | Effective rules before play | Verified | 33656–33676 mwRules | Prior S0 pvp-settings | Lobby presents effective settings before launch. |
| 03.36 | Waiting and forfeit explanation | Verified | 33656–33676 mwRules | Prior S0 pvp-settings | Wait and forfeit terms visible. |
| 03.39 | Intermittent host trial setting | Verified | 32028 mwZone → 32046 mwCheckpoint | Prior S0 pvp-settings | Schedule holds cleared sides until the others arrive. |
| 03.40 | Nonlethal checkpoint return and normal winner pick | Verified | 24425 mwCpKo → 32080 mwCpPost → 32109 mwCpHome | Prior S0 pvp-settings | Knockout preserves players, home health restored, winner alone picks. Round timer provisional. |
| 03.41 | Approximate rival progress | Verified | 32201 mwHud | Prior S0 pvp-settings | Bar identifies completed zones and waiting sides. |
| 03.42 | Equal application of host Workshop bonuses | Verified | 31358 packet, 32322–32334 mwBuild | Prior S0 pvp-settings | Shared starting bonuses, separate revive use. |
| 04.17 | Single last-killer award | Verified | 32914 arBossDown | Prior S0 batch3 + arena | Landed blow sets credit. Eliminated killer receives no pick. |
| 04.18 | Elimination and last survivor | Verified | 32936 arUpdate | Prior S0 arena | Elimination and immediate survivor result agree across simulated clients. |
| 04.29 | Short hands and rejected milestone claims | Verified | 32871–32913 arTryClaims → arPicks | Prior S0 arena + batch3 | Pads only rule data, pays eight for empty, records rejection and removes the claim. |
| 05.01 | Separate 3–5 room stretches | Verified | 20328 generate → 20949 toRoute → 20097 stopLoad | Prior U world-route.test + S0 map-progression | Assignment length constrained to three through five combat rooms. |
| 05.02 | Standalone merchant stops | Verified | 20328 generate → 20949 toRoute → 20097 stopLoad | Prior U world-route.test + S0 map-progression | Merchant routed as its own stop. |
| 05.03 | Standalone minis | Verified | 20328 generate → 20949 toRoute → 20097 stopLoad | Prior U world-route.test + S0 map-progression | Manager dispatched as a separate encounter. |
| 05.04 | Standalone main bosses | Verified | 20328 generate → 20949 toRoute → 20097 stopLoad | Prior U world-route.test + S0 map-progression | Director dispatched independently of the stretch. |
| 05.05 | Independent opponent draw | Verified | 20328 generate → 20949 toRoute → 20097 stopLoad | Prior U world-route.test + S0 map-progression | Opponent drawn separately from the prior profession. |
| 06.01 | Default seeded routing | Verified | 23816 mapWanted, 23828 mapPref, 31343 rbRouteMap | Prior S0 route-modes | Seeded map default with classic preference and host selection. |
| 06.02 | Frozen starting bracket | Verified | 20265 bracketFor → 20328 generate | Prior S0 rt/a-paths | Later victory changes leave the active bracket intact. |
| 06.03 | Two to five ordinary lanes | Verified | 20328 generate → 20491 validate → 20822 choices → 20949 toRoute | Prior S0 rt/a-paths | Walker checks ordinary widths. |
| 06.04 | Three start exits | Verified | 20328 generate → 20491 validate → 20822 choices → 20949 toRoute | Prior S0 rt/a-paths | Three onward edges at this stage, excluding terminal Chief. |
| 06.05 | Three exits per mini | Verified | 20328 generate → 20491 validate → 20822 choices → 20949 toRoute | Prior S0 rt/a-paths | Three onward edges at this stage, excluding terminal Chief. |
| 06.06 | Three exits per main | Verified | 20328 generate → 20491 validate → 20822 choices → 20949 toRoute | Prior S0 rt/a-paths | Three onward edges at this stage, excluding terminal Chief. |
| 06.07 | Chairman convergence | Verified | 20328 generate → 20491 validate → 20822 choices → 20949 toRoute | Prior S0 rt/a-paths | Ordinary routes terminate at the Chairman. |
| 06.08 | Pause map and M shortcut | Verified | 36008 KeyM, 23909 mapDraw | C | Pause map and keyboard handler present. No physical input check. |
| 06.09 | 0–1 wins · 3 Assignments, 2 Managers, 2 Directors, 1 Chief | Verified | 20328 generate → 20491 validate → 20822 choices → 20949 toRoute | Prior S0 rt/a-paths | Counts matched on sampled ordinary paths at both thresholds. Authorised shortcuts evaluated separately. |
| 06.10 | 2–3 wins · 4 Assignments, 3 Managers, 2 Directors, 1 Chief | Verified | 20328 generate → 20491 validate → 20822 choices → 20949 toRoute | Prior S0 rt/a-paths | Counts matched on sampled ordinary paths at both thresholds. Authorised shortcuts evaluated separately. |
| 06.11 | 4–5 wins · 5 Assignments, 3 Managers, 3 Directors, 1 Chief | Verified | 20328 generate → 20491 validate → 20822 choices → 20949 toRoute | Prior S0 rt/a-paths | Counts matched on sampled ordinary paths at both thresholds. Authorised shortcuts evaluated separately. |
| 06.12 | 6–7 wins · 6 Assignments, 4 Managers, 3 Directors, 1 Chief | Verified | 20328 generate → 20491 validate → 20822 choices → 20949 toRoute | Prior S0 rt/a-paths | Counts matched on sampled ordinary paths at both thresholds. Authorised shortcuts evaluated separately. |
| 06.13 | 8–9 wins · 7 Assignments, 4 Managers, 4 Directors, 1 Chief | Verified | 20328 generate → 20491 validate → 20822 choices → 20949 toRoute | Prior S0 rt/a-paths | Counts matched on sampled ordinary paths at both thresholds. Authorised shortcuts evaluated separately. |
| 06.14 | 10+ wins · 8 Assignments, 5 Managers, 4 Directors, 1 Chief | Verified | 20328 generate → 20491 validate → 20822 choices → 20949 toRoute | Prior S0 rt/a-paths | Counts matched on sampled ordinary paths at both thresholds. Authorised shortcuts evaluated separately. |
| 06.15 | Reproducible node content | Verified | 23873 mapStockSeed, 25445 seedRoll, 35017 rollStock | Prior S node-content | Node identity and initial offers repeat under equal game inputs. Hero eligibility, per-seat shelves and progression still matter. |
| 06.16 | Distinct usable preparation alternatives | Verified | 20328 generate, 20491 validate | Prior U world-route.test L124 + S0 rt/a-paths | Preparation alternatives differentiated. Walker distinguishes usable paths. |
| 06.20 | Map save and resume | Verified | 35198–35256 runCkptOn, runSave, runLoad, runResume | Prior S0 run-resume | Solo map checkpoint restores route and build. Shared refresh scored under 17.12. |
| 06.21 | Map reward debt and claim API | Verified | 25495–25501 mapOwe, mapPay | Prior S0 map-debt | Failed save leaves solo debt, refresh claims once. No shared map ledger. |
| 06.22 | Stale choice rejection | Verified | 21011 offer → 23843 mapEnter | Prior S0 revision | Checks revision, position and layout. |
| 07.106 | Duo seen state only for real offers | Verified | 33883 duoSeenMark, 33947 openNextPick, 34082 rerollPick | Prior S0 batch3 | Cut and preview lists no longer mark seen. Positive marking tested on ordinary hands. |
| 07.41 | Atomic encounter settlement | Verified | 25503–53 wkFlush, 25569–82 wkMarkWait/wkPendList, 25645–92 wkGroups/wkSettleAll | S+ recovery-defects and recovery-sweep | Y2 pair waits for the whole encounter. Z1 loses a whole pair on retry, covered under 07.42. |
| 07.42 | Write failure retry through suspension | Incorrect | 25403–07 initSaves, 25514–22 wkFlush, 25555–57 wkRunOpen, 25577–96 wkPendList and beforeunload | S+ recovery-defects, recovery-sweep, Z1 and B+ Z1–Z3 | A failed guest award can be abandoned on reload. Local-only close protection misses live unsaved credits. Account ordering is conditional. |
| 07.43 | Run end idempotence beyond retained history | Verified | 21046–61 endSeal/recordEnd, 25622 wkHas, 25732–78 wkRunEnd/wkSettleRun/wkCloseRun | S+ recovery-defects, recovery-sweep | Replay suppressed beyond 10,000 in simulation. Z1 concerns other credits closing too early. See Z4 on cost. |
| 07.89 | Personal combat counters | Verified | 19676 BKEYS, 31610 mwBlob | Prior S0 batch3 | Chain, Soak and Adrenaline remain personal and travel. |
| 07.90 | Acquisition history reflects presented offers | Verified | 32899 arPicks, 17112 swPickStep, 33883 duoSeenMark, 34230 histPick | Prior S+ defects 216–231, S0 batch3 | Host and guest mark displayed Arena Duo in fixture. Swarm path by code. Ordinary discarded cards stay unseen. |
| 08.06 | Revision-bound vote and one transition | Verified | 23852 voteRev, 23754 voteStep, 34906 routeReoffer | Prior S0 revision + door-votes-online | Layout change invalidates prior ballot. One resolution advances simulated clients. |
| 10.07 | Ordinary and yōkai employee identities | Partial | 20244 identity, 21547 rescue, 25106 pfSections | Prior S0 persistence | Employee metadata survives reload. Full ordinary and yōkai roster presentation unresolved. |
| 10.08 | Independent species, job and seniority | Partial | 20244 identity → 21547 rescue | Prior S0 persistence | Species and job separate on rescue. Independent seniority is not carried through that flow. |
| 10.09 | Promotion progression toward CEO | Partial | 20239 career → 25090 pfSections | Prior U world-route.test | Bracket progress visible. Promotion ladder undecided. |
| 10.28 | No repeated same-tier opponent | Verified | 20328 generate → 20491 validate | Prior U world-route.test | Same-tier duplicates checked on the generated route. Stand-ins reviewed separately. |
| 10.32 | Alternative corporate Directors | Missing | 20328 generate, 20491 validate | C | No selectable live corporate alternatives. Fixture data alone. Content decision open. |
| 11.24 | Personal merchant ownership | Verified | 21739 reserve, 33349 svShop → 35144 buy | Prior S0 services + coop-services + economy-p1 | Buyer owns the reservation and spend. Removed future shops release reservations. |
| 11.30 | Saved history | Partial | 34230 histPick, 35199 runSnap | Prior S0 run-resume | Solo snapshot includes history. Shared refresh policy unresolved. |
| 11.39 | Prevent resale and repeat value | Verified | 21836 reclaim, 21864 rebuildCheck, 35053 sellValue | Prior S0 services | Reclaim and rebuild filter spent value and block repeated sale credit. |
| 12.11 | Refine chosen property | Partial | 22637 rndApply → 34684 rndDo | Prior S0 rnd-lounge | Power level only. Property set undecided. |
| 12.13 | Preserve caps and trigger limits | Verified | 22532 legal → 22637 rndApply | Prior S0 rnd-limits | Rejects invalid changes across sampled capped builds. |
| 12.25 | Revalidate paths and counts | Verified | 34816 loungeRestructure → 34924 routeApply | Prior S0 revision | Invalid path mutation rejected without spending privilege. |
| 12.26 | Revalidate pending events, secret links and votes | Verified | 34924 routeApply, 34950 routeRestore, 35533 mysGuard | Prior S0 revision + mystery | Guard pending resolutions, validate route and secret anchors, restore state on rejected change and replace old ballot. |
| 13.18 | Persistent discovery or unlock | Verified | 22819 mergeProf, 35369 mysSaveProf → 25328 mergeSave | Prior S0 persistence + profile-merge | Discovery survives reload and legacy profile merge in local storage. |
| 13.22 | Exactly-once resolution | Verified | 23068 choose → 23085 settleFx → 35469 mysDo | Prior S0 mystery | Choice and effects keyed to resolution. Repeat consumption rejected. |
| 13.24 | Return committed equipment | Verified | 35411 mysGive, 35053 sellValue | Prior S0 mystery | Restores commitment or converts blocked return to bounded value once. |
| 14.11 | Ordinary opponent defeat gate | Verified | 22311 riskStopDoors, 22320 riskBeat, 24073 secSideDoor | Prior S0 risk + batch3 | Defeat record gates Review, including side entrance. |
| 14.12 | Review preview and opt-in | Verified | 22311 riskStopDoors, 24073 secSideDoor | Prior S0 batch3 | Preview appears beside ordinary option. Review door opts in. |
| 14.16 | Changed mechanics by opponent | Partial | 22119 REVIEWS, 22320 riskBeat | Prior S0 risk | Three live variants. Target list undecided. No assumption all opponents require one. |
| 14.22 | Exactly-once compensation | Verified | 22320–22331 riskBeat → payOnce | Prior S0 risk + durable-rewards | Run and stop key guards Review gold. Separate durable record failure covered by 07.41. |
| 15.06 | Discovery retained on failure | Verified | 24009 secReveal → 21502 discover | Prior S0 persistence | Discovery retained after loss and reload. |
| 15.16 | Detour with intended return | Verified | 21428 exitsFrom → 24009 secReveal | Prior S0 secrets + rt/a-paths | Detour reconnects through allowed edges. |
| 15.17 | Hidden Replacement with equivalent duties | Partial | 24009–24014 secReveal, 34836 rsBallotOn | Prior S0 secrets | Replacement leaves duties intact. Shared dial acts immediately pending vote decision. |
| 15.19 | No skipped payout | Verified | 21439 milestone → 24282 secMiles | Prior S0 secrets + rt/a-paths | Skipped Assignment pays nothing. |
| 15.20 | No skipped progression | Verified | 21439 milestone → 24282 secMiles | Prior S0 secrets + rt/a-paths | Shortcut records bypass separately from completion. |
| 15.21 | No skipped Wager | Verified | 24282 secMiles, 22333 wgCtx | Prior S0 secrets | Skipped room does not enter Wager setup. |
| 15.31 | Persistent environmental accomplishments | Verified | 21502 discover → 21570 crossLook → 24095 secCrossBuild | Prior S0 persistence | Repairs and rescues survive reload. |
| 15.33 | Persistent discoveries in scenery | Verified | 21570 crossLook → 24095 secCrossBuild | Prior S0 persistence | Saved finds feed scenery generation. |
| 15.34 | Visible evolution across runs | Verified | 21557 variants, 24095 secCrossBuild | Prior S0 persistence | Next run rebuilds changed scenery. Visual readability untested. |
| 16.03 | Recurring NPC progression | Verified | 23388 meet, 24991 pfHubTick | Prior S0 personnel + persistence | Custodian choice and stage survive into later visits. |
| 16.10 | Compatible replacement counts once | Verified | 24867 pfPickStandIn → 24877 pfStandIn | Prior S0 batch3 + personnel | Avoids scheduled opponents where possible and credits actual stand-in once. |
| 16.14 | Exclusive Power support | Partial | 23459 EXCLUSIVE → 23481 grantable → 24941 pfGrant | Prior S0 personnel | Pending records only. No usable effect or live grant. Design open. |
| 16.15 | Exclusive Charm support | Partial | 23459 EXCLUSIVE → 23481 grantable → 24941 pfGrant | Prior S0 personnel | Pending records only. No usable effect or live grant. Design open. |
| 16.17 | Permanent discoveries | Verified | 24941 pfGrant → 25328 mergeSave | Prior S0 persistence + profile-merge | Permanent finds survive local reload and legacy merge. |
| 16.22 | Crossroads entry | Verified | 24960 pfCrossBuild → 24974 pfNetDesk | Prior S0 batch3 | Personal File opens and closes at shared hub without stopping partner. |
| 16.24 | Performance Reviews section | Verified | 25082 pfReviews → 25090 pfSections | Prior S0 batch3 + durable-rewards | Review section reads saved outcomes. |
| 16.27 | Management Directory | Verified | 25090 pfSections, 22320 riskBeat | Prior S0 batch3 + personnel | Directory reads actual opponents, including stand-in. |
| 16.42 | Management accomplishments | Verified | 24664 pfStats → 23514 award, 22320 riskBeat | Prior S0 personnel + durable-rewards | Actual defeat feeds accomplishments. The original Y2 split was repaired. |
| 16.46 | Competitive accomplishments | Verified | 25050–76 pfPvpApply/pfMatch, personnel.js 87–153 | S+ recovery-defects, prior B+ 402 | Oldest competitive win suppressed after reload at 10,001. Account ordering remains conditional. |
| 16.47 | Content rewards by accomplishment | Verified | 23514 award → 24941 pfGrant | Prior S0 personnel + persistence | Earned content flows from accomplishments. Pending exclusives scored separately. |
| 16.53 | Linked clues across runs | Verified | 23537 clueFind → 25090 pfSections | Prior S0 personnel + persistence | Clue chain survives reload and later discoveries. |
| 17.04 | Authoritative payment and offer identities | Partial | 33327 svcCmd → 33349 svShop | Prior S0 coop-services-online B0 | Owner and offer validated on simulated link. Earlier browser support reported in Task 18 row 17.04. Public two-device purchase pending. |
| 17.06 | Personal profile isolation | Partial | 24974 pfNetDesk, 25328 mergeSave | Prior S0 coop-services-online B0 | Separate progress in simulation and earlier browser cases 03.22–23. Two physical profiles pending. See Z1 for guest recovery. |
| 17.07 | Shared consequence votes | Partial | 34836 rsBallotOn, 23754 voteStep, 24009 secReveal | Prior S0 coop-services-online | Restructuring votes work. Dial bypass remains undecided. |
| 17.08 | Shared risk votes | Partial | 22299 riskShare → 23754 voteStep | Prior S0 risk + door-votes-online B0 | Simulated votes and prior browser 08.07. Two-device risk choice pending. |
| 17.10 | Stable unlock and event outcomes | Partial | 23962 secShared, 25328 mergeSave | Prior S0 coop-services-online + profile-merge | Simulated event agreement. Mixed-unlock devices pending. |
| 17.11 | Mixed-progression access policy | Partial | 23962 secShared, 24974 pfNetDesk | Prior S0 coop-services | Shared availability and personal records separated. Mixed-device gate pending. |
| 17.12 | Refresh restores live campaign seed and position | Partial | 35198 runCkptOn, 35256 runResume, 30911 rbCatchUp | Prior S0 run-resume, B rejoin | Solo map and reported co-op guest resume. Host and competitive refresh scope remains open. |
| 17.13 | Recover pending offers and obligations | Partial | 35199 runSnap, 35256 runResume, 30911 rbCatchUp | Prior S0 run-resume, map-debt, B+ rejoin | Solo pending state and a scripted guest shop replay. Broader shared obligations unresolved. Z1 loses pending guest credits. |
| 17.14 | Separate persistent discovery history | Verified | 25328 mergeSave, 24974 pfNetDesk | Prior S0 profile-merge + coop-services-online | Each client retains its own discovery record in simulation. Production account conflict still untested. |
| 17.22 | New service UI and return paths | Partial | 33327 svcCmd, 33349 svShop, 24974 pfNetDesk | Prior S0 coop-services-online + batch3 | Service return and local overlay exercised. Two-device touch and focus pending. |
