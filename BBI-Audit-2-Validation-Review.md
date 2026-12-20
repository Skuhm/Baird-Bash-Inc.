# Audit 2 · Independent review of the validation fixes

20 December 2026 · **Hold Testing 1** · [Code 505b429](https://github.com/Skuhm/Baird-Bash-Inc./tree/505b429eeff3f2ec6cd5b8c80b7f99639dc695bf) · [Deployment note 35a59dd](https://github.com/Skuhm/Baird-Bash-Inc./tree/35a59dd0e9900f169f6231f9ebfcf526cf2a7c7a) · [Baseline 8fea85b](https://github.com/Skuhm/Baird-Bash-Inc./blob/8fea85b/BBI-Audit-2-Validation.md)

I read the [validation record](https://github.com/Skuhm/Baird-Bash-Inc./blob/35a59dd/BBI-Audit-2-Fixes.md#validation-fixes-bbi-audit-2-validationmd-at-8fea85b) first. The four original reproductions now pass within their tested conditions. I reproduced a lost competitive victory, a Workshop success message for an uncommitted transaction and a narrower idle recovery gap. I also reproduced a race in the co-op sampler. The two archived samples remain inconclusive about game synchronization.

**82 of 106 verified (77.4%), 21 partial, 2 missing, 1 incorrect.** Strict coverage counts only verified items. 07.42 moves from incorrect to partial. 16.46 moves from verified to incorrect because of a newly exposed older defect. The change from 83 reflects additional evidence. This is a differential review of the same inventory. The other 104 verdicts carry forward. Workshop and harness findings are tracked separately without adding rows. These counts do not measure overall game completion or natural gameplay success.

## Repair queue and reproducible evidence

### V1 · High · 16.46 · A pending victory disappears on the same device

**Reproduced in local Chromium and jsdom with a stand-in account.** Both the previous and candidate builds failed in jsdom. No real account, concurrent devices or backend reordering are necessary.

1. On one fresh device allow the competitive waiting list and refuse the local profile. Connect a simulated account. Award Duel A through pfMatch, save and wait for the account acknowledgment. The account has one win and the queue is empty.
2. Award Duel B through pfMatch, then reload before the next full save. Memory shows two wins. The device list holds mB:duel. The account still holds one. I also ran a variant with an explicitly hung second save.
3. Allow local writes and use the same account. On both the first and second reload, local and remote totals are **one**, both match IDs are seen and the list is empty. Replaying B leaves the total at one. The first-win Rival title does not prove subsequent wins were counted.

The competitive result calls pfMatch in index.html 32190. During initSaves at 25426–54, pfPvpApply (25050–52) applies B to the empty local profile **before** the previously saved A is read. The merge at 25358–91 uses personnel.js 436–40 and 454–55, retaining the larger counter, here max(1,1), and remembered IDs from both profiles. The subsequent save lets pfPvpPrune (25053–61) clear the list. The second victory can no longer be credited.

**Acceptance.** Merge available durable profiles before consuming distinct pending wins, preserving the owner's maximum-counter policy for independent snapshots. Test absent and stale local profiles, account-only A, B already present remotely, two pending wins, failed read, delayed acknowledgment and repeated reloads. Verify actual counters and IDs from a fresh read. Avoid adding two snapshot totals together.

### V2 · High · Workshop can report success for a transaction that vanishes

**Reproduced in jsdom with injected storage failure and a stand-in account.** WORKSHOP.md line 237 requires a failed refund to keep the old state available and offer retry. The normal Workshop test at tests/workshop.cjs 198–201 exercises a synchronous failure. Its account checks at 432–41 give an accepting store 200 ms to catch up.

- Start with the refund unlock and 100 shards. Refuse the local profile. Successfully buy Old Purse I with the account accepting. Verify 80 shards, rank 1 remotely.
- Have the next account write reject. Call wkRefund with the current revision and one purse rank. It returns ok and reports 100 shards, rank 0. After rejection, dirty is true. The leave handler permits exit. Reload before retry restores **80 shards, rank 1**. A never-answering write produced the same result. The accepting control retained 100 shards, rank 0.
- Separately, with 100 shards saved remotely, hang a prior save and buy Old Purse. The candidate queues the change, buyWork returns true, shows 80 shards and rank 1 and does not protect navigation. A fresh load shows 100 and rank 0. The previous build also lost an unacknowledged purchase. No permanent double charge observed.

In index.html 25405–16, saveMeta returns success when a snapshot is merely queued or sent. metaTry at 25419–24 uses this result. buyWork at 25819–34 and wkRefund at 26249–74 lack the event queue's durability barrier. The leave handler at 25624–29 sees no outstanding event for these changes.

**Acceptance.** Confirm success only once held locally or acknowledged remotely. Otherwise expose pending or retry status and protect unheld changes. Retest purchase, refund, receipts, selection changes, duplicate taps, delayed acceptance, refusal, hang and reload. A durable local copy must still permit offline play. Keep the original price and unlock rules.

### V3 · Medium · 07.42 · A writable profile can sit idle while credits remain volatile

**Reproduced in jsdom with per-key refusals.** Allow account startup, then hang the next write. Refuse both charmcrawl.save.v1 and bbi_wk_pend. Finish the swarm boss and run as in tests/validation-defects.cjs 184. Three entries remain in WK_WAIT with a working warning. Restore the profile key alone and wait 10.9 seconds. All three remain volatile, the profile still has no saved win, and the waiting list is absent. A single explicit saveMeta call immediately stores the win, clears the warning and survives reload even with the original account promise unresolved.

At index.html 25291–98, volRetry flushes events and attempts the list again. Only pvpVol explicitly requests a full snapshot. Here the three events already reached WK_WAIT at 25726, so there is no new event left to trigger a profile write. This is narrower than the original no-account failure. The warning works. With synchronously throwing account writes and a writable list, I also saw a retry save the pre-award snapshot while the three awards stayed safely queued.

**Acceptance.** Retry the available local profile for unheld revisions independently of the account's single in-flight request. Verify profile-only recovery, list-only recovery and both stores restored. Never release the last copy early. Check timer scheduling too. Lines 25294–96 clear the timer before wkPendStore can reenter volRetry at 25620 and schedule the previous interval.

### V4 · Medium · Co-op evidence can be read before rollback

**Confirmed test race. Actual cause of the archived discrepancies remains open.** I checked both JSON files and run.log in tests/evidence/coop-trace-2026-12-20/. That run failed one of nine assertions. Its eight samples had two differences. Keep it distinct from the separate reported 39/39 run.

| Hook frame | Difference between pages | What the last hook observed |
|---|---|---|
| 956 | Guest x,z (−0.9, 9.8) versus (−0.8, 9.7) | Host predicted with confirmation at 954. |
| 2628 | Host x 4.3 versus 4.4 | Guest replayed once with confirmation at 2626. |

The hook in index.html 31081–86 executes **before** the inputs for frame F. tests/modes-browser.cjs 136 labels a later read of RS.inp at F as used. That cannot identify predictions used at F−2 or F−1. The traces have no pending rollback marker, and do not prove there was no replay after capture. A zero desync counter at capture alone cannot establish receipt and comparison of the next specific state check.

The sampler at tests/modes-browser.cjs 113–40 accepts min(RS.f, RS.T.conf()) > F+4. rbPut at 30774–77 advances known input and schedules rollback. rbFrame at 31145–51 processes it later. In between, the sampler can return a stale record.

**Independent deterministic demonstration.** In tests/lab-kit.cjs start lab('coop',2,{seed:1171}), clear UI, step 45 times and hook F=80. Give seat 1 rightward input starting at 78. In the delayed copy stop delivering seat 1 at 78, advance to 89 with frame calls, then feed the withheld inputs through the current input horizon without running a frame. Sample before and after the next frame.

| Observation | Sampler accepts | Pending rollback | Seat 1 x at frame 80 |
|---|---|---|---|
| On-time control | Yes | None | 0.7656 |
| Late inputs received | Yes | 78 | 0.7000 |
| Next frame replays 80 | Yes | None | 0.7656 |

The rounded mismatch is 0.7 versus 0.8, with no game error or desync. This reproduces a possible explanation using the existing match lab. It does not prove the same timing occurred in either original browser run.

**Acceptance.** Read readiness, pending rollback and the record atomically in each page after rollback processing. Preserve attempts and the actual used and received inputs around F, including preceding steps. Retain the next confirmed comparison and a later reread. Run the same negative control, then repeat independent browsers. Escalate any remaining confirmed difference to game code.

### V5 · Low · The old-build command can test the candidate instead

tests/validation-defects.cjs 22–26 reads argv[2] or the adjacent index.html, then passes the resulting HTML to tests/net-lab.cjs 365–66. BUILD alone does not select the old page there. I ran Z3 with BUILD pointing at the old HTML and no path argument. It passed 3/3. With the actual old HTML selected, both Z3 assertions failed. OLD_BUILD at 162–76 controls the separate migration fixture, which is skipped when the file is absent. The browser guard does honor BUILD. The 16 checks with migration present are **5 Z1 + 2 Z5 + 4 Z2 + 2 Z3 + 2 Z4 + 1 page-error check**. The section subtotals in the implementation record do not sum to 16.

Pass the candidate or baseline HTML explicitly. Make the command and implementation agree. Print the selected build and report any missing migration fixture. On both old browser attempts the departing page destroyed the execution context at save-guard-browser.cjs 49. My independent navigation probe waited for about:blank. It reached that URL with no dialog, three volatile events and no saved profile or list.

## Reproduction snippets for the next repair

Use the existing test fixtures in an isolated checkout. These probes intentionally enter the game through test hooks. Do not run against real profiles. For V1 place the following in the async scope of tests/validation-defects.cjs with its page helper and simulated account. The old and candidate versions of the page should reproduce the same undercount.

```js
const account = {mode: "ok"}
const a = await page({}, {refuse: [SAVE], acct: account})
a.J("pfMatch(true,'duel','A'); saveMeta(); return 1")
await sleep(80)
console.log("held A", account.data.pf.c.pvp)
a.J("pfMatch(true,'duel','B'); return 1")
let store = a.store()
done(a)
for (let i = 0; i < 2; i++) {
  const b = await page(store, {acct: account})
  console.log(b.J(`return [META.pf.c.pvp,pfPvpList(),
    Personnel.seen(META.pf,'c:pvp:mA:duel'),
    Personnel.seen(META.pf,'c:pvp:mB:duel')]`))
  store = b.store()
  done(b)
}
```

Expect [2, [], true, true] both times. Confirm A is held before injecting B. For V4 run this CommonJS probe from the repository root with the same dependencies as the lab.

```js
const {lab}=require("./tests/lab-kit.cjs")
;(async()=>{for(const late of [false,true]){
 const {P,J}=await lab("coop",2,{seed:1171})
 console.log(late,JSON.stringify(J(`(()=>{
 L.clearUi();L.step(45);const F=Math.ceil((RS.f+12)/4)*4, at=window.__RB.atF=window.__RB.atF||{},hist=[];
 at[F]=()=>hist.push([RS.f,RS.T.conf(),RS.re,RS.pls[1].x,RS.pls[1].z])
 const feed=()=>{while(RS.known[1]<RS.known[0]+1) RS.T.feed(1,RS.known[1]>=F-2?{mx:1,mz:0}:null)}
 while(RS.f<F+9){if(!${late}||RS.known[1]<F-2)feed();RS.T.frame(L.t+=1000/60)}
 feed()
 const read=()=>({F,f:RS.f,known:RS.known,settled:Math.min(RS.f,RS.T.conf())>F+4,pending:String(RS.rbTo),rsErr:RS.err,d:RS.desync,hist:[...hist]})
 const pre=read();RS.T.frame(L.t+=1000/60);return [pre,read()]})()`)))
 P.close()
}process.exit(0)})()
```

## Build and evidence

The only difference between 505b429 and 35a59dd is the deployment note. The [deployment history for 8700722149](https://api.github.com/repos/Skuhm/Baird-Bash-Inc./deployments/8700722149/statuses) confirms 505b429 succeeded at 07:17:10 UTC on December 20. GitHub subsequently listed deployment 8700736313 for 35a59dd. I retrieved the [public page](https://skuhm.github.io/Baird-Bash-Inc./) and compared it with the candidate. Both SHA-256 digests were `63517938ede41f949423f28833afbb751866f7046e6f8922c0c584aa2bfa7dd5`. This confirms HTML content, without identifying a unique commit or proving public network play.

My environment used Node 24.24.0, jsdom 26.1.0, three 0.128.0, Playwright 1.62.1 and a Chromium 131 headless shell. S+ denotes simulation with scripted setup or injected faults. B+ denotes automated local Chromium with such assistance. Account writes were simulated throughout. I assessed the game adapter's code and behavior. I could not independently verify the claimed external runtime contract or production ordering.

| Independent rerun | Observed outcome |
|---|---|
| Rule tests | 163/163 passed. |
| Guest recovery Z1 | Four seats passed. All 72 permutations passed. Previous HTML lost both personal awards for seats 1–3 and failed 27/72 permutations. |
| Extra recovery Z5 | Both passed, including the old guest fixture. The baseline failed nine cases in the combined sweep and the migration check. |
| Local guard Z2 | B+ 4/4. Old browser control verified separately as described under V5. |
| Account ordering Z3 | S+ recovery-sweep sections C, D and H including reference and error checks passed 7/7. One outstanding request, refusal, retry and restart with a writable device queue worked. No guarantee across pages. |
| Retention Z4 | S+ serialized size at 600 → 601 runs was 14,873 → 14,891 characters with zero result keys versus 28,672 → 28,721 and 600 keys in the old build. At 10,000 → 10,001 the candidate measured 184,105 → 184,124 characters. The extra digit accounts for the difference above 18. No result keys remained in sk. Growth remains unbounded. |
| Workshop | B+ 86/86 passed. The additional refusal and hang probes failed as described in V2. |
| Map progression | S+ 33/33 passed, including the modified reward checks. The test forces combat outcomes. |
| Validation suite | 13 passing assertions before heap exhaustion. Z4 in isolation passed both remaining behavioral checks and its own page-error check. All 15 behavioral checks passed across processes. I did not independently obtain a single 16/16 result. The old HTML passed 4/14 with Z4 excluded. |

The loader in the Z test accepts the game as a positional path. Run from the candidate checkout with the old HTML extracted outside it. The separate Z4 command is my isolated retry. The old-build invocation targets the original failure paths and omits the expensive old 10,001-run loop. I checked the previous 600/601 transition separately with the same measurement loop.

```sh
git show 8fea85b:index.html > /tmp/bbi-base.html
OLD_BUILD=/tmp/bbi-base.html node tests/validation-defects.cjs "$PWD/index.html"
SECTIONS=Z4 node --max-old-space-size=7168 tests/validation-defects.cjs "$PWD/index.html"
OLD_BUILD=/tmp/bbi-base.html BUILD=/tmp/bbi-base.html SECTIONS=Z1,Z5,Z2,Z3 node tests/validation-defects.cjs /tmp/bbi-base.html
SECTIONS=C,D,H node tests/recovery-sweep.cjs
node tests/save-guard-browser.cjs
node tests/workshop.cjs
node --test *.test.cjs
```

**Harness memory.** The default Node heap was exhausted in the unbroken 10,001-run loop after the first 13 assertions. jsdom 26.1.0 queues storage events with the old and new values, while tests/validation-defects.cjs 262–71 does all writes in one synchronous call. This can retain a long series of large snapshots. Run that section separately or yield between batches without changing the store, game code or assertions. The heap failure is test-process evidence. It does not demonstrate a browser save quota failure.

**Scope of remaining evidence.** The lifecycle check now treats closed keys as unknown and checks the payout arithmetic. The map check at tests/map-progression.cjs 172–81 now combines room and reward assertions with WK_DONE and the waiting list. A WK_DONE entry alone can also mean ineligible or skipped. The shard arithmetic is important. The 87 lifecycle checks and 61-suite claim remain author-reported unless rerun above. The reported full browser pass (39/39), assisted Duel (35/35), two-round rejoin (34/34), fallback, progression, Duos and online were not newly certified here. Duel used seeded gold and burn. Co-op used scripted healing. Only loopback was available for my network environment. No physical devices, real account, public join or natural full-run testing were used.

## Remediation and Testing 1 gates

1. Repair V1 and verify same-device recovery with a real account when available. Fix V2 and V3 with simulated refusal tests, then repeat on a supported browser. Test fast navigation and a reload while a prior page still has a delayed write. Same-page serialization does not guarantee cross-page ordering.
2. Repair V4 and V5 before using a green dashboard as closure evidence. Keep the two archived traces. Rerun co-op with logging, Teams, Duel and rejoin including payout, inventory, drift and reconnection. Preserve the prior stops and impostor observations and the departure timing concern for targeted repetition.
3. Verify two-device payment, isolation, votes, stable progression, mixed profiles and service return paths (17.04, 17.06, 17.08, 17.10, 17.11, 17.22). Include real internet, relay fallback, phone layout, touch and camera recovery.
4. Keep nine decisions open. These cover shared refresh, promotions and rescued seniority, alternative Directors, Refinement, Performance Review targets, shared dial voting, Forged Badge and Audit Trail, campaign bot fill, and incidental monster shots at Visitor Pass and Overtime holders in Barrage Hall and Trap Vault (02.40). Keep Unrestricted 6, Earn on Hit 6 and 90-second checkpoints provisional. Adrenaline on knockout and long-term storage policy remain separate owner choices. No retention cap was approved. No storage mechanism can guarantee survival after a forced close with no successful write.
5. Comprehensive Testing 1 remains on hold. The two missing options in the table await decisions. Their absence does not authorize implementation.

## Matrix of the original 106 remediation items

This preserves the exact requirement labels from 8fea85b. Prior means carried evidence, C means code, S or S0 simulation, U rule tests, B or B0 local automated browser. A plus indicates assisted setup. Tests named without a path are in tests unless identified as root modules. Candidate code anchors were shifted with the HTML diff. Earlier test evidence remains tied to its original build. A verified implementation does not imply physical-device validation.

| ID | Exact requirement | Verdict | Candidate index.html trace unless specified | Evidence | Finding |
|---|---|---|---|---|---|
| 01.11 | Full build interactions against rival heroes | Verified | 7734–40 seatBit, dashHas/Mark, 7840–68 dashBegin/Cross/Land, 8556, 10202, 24394 vsHit | Prior S+ recovery-combat, piece-activation, rival-paths, rival-sweep, rival-effects | Documented triggers and owner isolation in fixtures. Adrenaline on knockout and balance remain open. |
| 02.28 | Shared-home ticket ownership | Verified | 31745 mwGiveBack, 31756 mwCmd | Prior S0 invasions | Loan required. Refusal returns the ticket to its owner. |
| 02.30 | Any teammate can depart | Verified | 31756 mwCmd → 31815 mwArrive | Prior S0 invasions | Either seat can travel while the other keeps the home running. |
| 02.32 | One traveling wallet and combat state | Verified | 31662–31689 mwStOut/In and mwPut, 31721 mwSend, 8099 tickAway | Prior S defects 159–213, B+ Duel | Wallet and counters retained. Owner seats or stored tick amounts travel. Browser observation uses seeded burn. |
| 02.42 | Stable first-contact ownership across visitor changes | Verified | 7734 seatBit | Prior S0 batch3 | Marks follow the seat through slot changes. |
| 03.09 | Personal recovery spending in rival worlds | Verified | 35024–35050 healMates, healBook, buyHeal | Prior S0 economy-p1 | Competitive price ladder follows its owner through arrivals and departures. Ally healing remains separate from rival spending. |
| 03.19 | Accurate campaign description | Verified | 843 Friends panel | Prior S0 pvp-settings | Copy distinguishes separate runs from shared PvPvE. |
| 03.20 | Strict two-versus-two roster | Verified | 33684 mwNeed | Prior S0 pvp-settings | Teams requires four seats. |
| 03.27 | Campaign balanced preset | Verified | 33666 mwSetBtns → 31391 packet → 32356–32368 mwBuild, 7614 pwCap | Prior S0 pvp-settings | One rank per power, further rewards offer alternatives. |
| 03.28 | Campaign unrestricted stacking | Partial | 7614–7628 pwCap | Prior S0 pvp-settings | Ranked powers extend to a provisional minimum cap of six. Single ranks stay single. |
| 03.29 | Campaign base kits | Verified | 7614–7628 pwCap, 32356–32368 mwBuild | Prior S0 pvp-settings | Cards and effects suppressed. |
| 03.30 | Campaign Choose option | Verified | 34088–34091 pickList | Prior S0 pvp-settings | All eligible powers offered. |
| 03.31 | Campaign Random option | Verified | 33969–33981 openNextPick | Prior S0 pvp-settings | One eligible grant without a picker. |
| 03.32 | Campaign Earn on Hit option | Partial | 24416–24423, 24460 hit path, 33969 openNextPick | Prior S0 pvp-settings | Rival hits grant ranks. Normal rewards convert to gold. Six grants remains provisional. |
| 03.33 | Campaign PvP bot fill | Missing | 33666–33710 mwSetBtns, mwNeed, mwRules | C | No campaign opponent fill option. Quick versus bots do not qualify. Policy open. |
| 03.34 | Host Workshop opt-out in campaign PvP | Verified | 31391–31392 start packet | Prior S0 pvp-settings | Off clears host and guest ranks. |
| 03.35 | Effective rules before play | Verified | 33690–33710 mwRules | Prior S0 pvp-settings | Lobby presents effective settings before launch. |
| 03.36 | Waiting and forfeit explanation | Verified | 33690–33710 mwRules | Prior S0 pvp-settings | Wait and forfeit terms visible. |
| 03.39 | Intermittent host trial setting | Verified | 32062 mwZone → 32080 mwCheckpoint | Prior S0 pvp-settings | Schedule holds cleared sides until the others arrive. |
| 03.40 | Nonlethal checkpoint return and normal winner pick | Verified | 24425 mwCpKo → 32114 mwCpPost → 32143 mwCpHome | Prior S0 pvp-settings | Knockout preserves players, home health restored, winner alone picks. Round timer provisional. |
| 03.41 | Approximate rival progress | Verified | 32235 mwHud | Prior S0 pvp-settings | Bar identifies completed zones and waiting sides. |
| 03.42 | Equal application of host Workshop bonuses | Verified | 31392 packet, 32356–32368 mwBuild | Prior S0 pvp-settings | Shared starting bonuses, separate revive use. |
| 04.17 | Single last-killer award | Verified | 32948 arBossDown | Prior S0 batch3 + arena | Landed blow sets credit. Eliminated killer receives no pick. |
| 04.18 | Elimination and last survivor | Verified | 32970 arUpdate | Prior S0 arena | Elimination and immediate survivor result agree across simulated clients. |
| 04.29 | Short hands and rejected milestone claims | Verified | 32905–32947 arTryClaims → arPicks | Prior S0 arena + batch3 | Pads only rule data, pays eight for empty, records rejection and removes the claim. |
| 05.01 | Separate 3–5 room stretches | Verified | 20328 generate → 20949 toRoute → 20097 stopLoad | Prior U world-route.test + S0 map-progression | Assignment length constrained to three through five combat rooms. |
| 05.02 | Standalone merchant stops | Verified | 20328 generate → 20949 toRoute → 20097 stopLoad | Prior U world-route.test + S0 map-progression | Merchant routed as its own stop. |
| 05.03 | Standalone minis | Verified | 20328 generate → 20949 toRoute → 20097 stopLoad | Prior U world-route.test + S0 map-progression | Manager dispatched as a separate encounter. |
| 05.04 | Standalone main bosses | Verified | 20328 generate → 20949 toRoute → 20097 stopLoad | Prior U world-route.test + S0 map-progression | Director dispatched independently of the stretch. |
| 05.05 | Independent opponent draw | Verified | 20328 generate → 20949 toRoute → 20097 stopLoad | Prior U world-route.test + S0 map-progression | Opponent drawn separately from the prior profession. |
| 06.01 | Default seeded routing | Verified | 23816 mapWanted, 23828 mapPref, 31377 rbRouteMap | Prior S0 route-modes | Seeded map default with classic preference and host selection. |
| 06.02 | Frozen starting bracket | Verified | 20265 bracketFor → 20328 generate | Prior S0 rt/a-paths | Later victory changes leave the active bracket intact. |
| 06.03 | Two to five ordinary lanes | Verified | 20328 generate → 20491 validate → 20822 choices → 20949 toRoute | Prior S0 rt/a-paths | Walker checks ordinary widths. |
| 06.04 | Three start exits | Verified | 20328 generate → 20491 validate → 20822 choices → 20949 toRoute | Prior S0 rt/a-paths | Three onward edges at this stage, excluding terminal Chief. |
| 06.05 | Three exits per mini | Verified | 20328 generate → 20491 validate → 20822 choices → 20949 toRoute | Prior S0 rt/a-paths | Three onward edges at this stage, excluding terminal Chief. |
| 06.06 | Three exits per main | Verified | 20328 generate → 20491 validate → 20822 choices → 20949 toRoute | Prior S0 rt/a-paths | Three onward edges at this stage, excluding terminal Chief. |
| 06.07 | Chairman convergence | Verified | 20328 generate → 20491 validate → 20822 choices → 20949 toRoute | Prior S0 rt/a-paths | Ordinary routes terminate at the Chairman. |
| 06.08 | Pause map and M shortcut | Verified | 36042 KeyM, 23909 mapDraw | C | Pause map and keyboard handler present. No physical input check. |
| 06.09 | 0–1 wins · 3 Assignments, 2 Managers, 2 Directors, 1 Chief | Verified | 20328 generate → 20491 validate → 20822 choices → 20949 toRoute | Prior S0 rt/a-paths | Counts matched on sampled ordinary paths at both thresholds. Authorised shortcuts evaluated separately. |
| 06.10 | 2–3 wins · 4 Assignments, 3 Managers, 2 Directors, 1 Chief | Verified | 20328 generate → 20491 validate → 20822 choices → 20949 toRoute | Prior S0 rt/a-paths | Counts matched on sampled ordinary paths at both thresholds. Authorised shortcuts evaluated separately. |
| 06.11 | 4–5 wins · 5 Assignments, 3 Managers, 3 Directors, 1 Chief | Verified | 20328 generate → 20491 validate → 20822 choices → 20949 toRoute | Prior S0 rt/a-paths | Counts matched on sampled ordinary paths at both thresholds. Authorised shortcuts evaluated separately. |
| 06.12 | 6–7 wins · 6 Assignments, 4 Managers, 3 Directors, 1 Chief | Verified | 20328 generate → 20491 validate → 20822 choices → 20949 toRoute | Prior S0 rt/a-paths | Counts matched on sampled ordinary paths at both thresholds. Authorised shortcuts evaluated separately. |
| 06.13 | 8–9 wins · 7 Assignments, 4 Managers, 4 Directors, 1 Chief | Verified | 20328 generate → 20491 validate → 20822 choices → 20949 toRoute | Prior S0 rt/a-paths | Counts matched on sampled ordinary paths at both thresholds. Authorised shortcuts evaluated separately. |
| 06.14 | 10+ wins · 8 Assignments, 5 Managers, 4 Directors, 1 Chief | Verified | 20328 generate → 20491 validate → 20822 choices → 20949 toRoute | Prior S0 rt/a-paths | Counts matched on sampled ordinary paths at both thresholds. Authorised shortcuts evaluated separately. |
| 06.15 | Reproducible node content | Verified | 23873 mapStockSeed, 25472 seedRoll, 35051 rollStock | Prior S node-content | Node identity and initial offers repeat under equal game inputs. Hero eligibility, per-seat shelves and progression still matter. |
| 06.16 | Distinct usable preparation alternatives | Verified | 20328 generate, 20491 validate | Prior U world-route.test L124 + S0 rt/a-paths | Preparation alternatives differentiated. Walker distinguishes usable paths. |
| 06.20 | Map save and resume | Verified | 35232–35290 runCkptOn, runSave, runLoad, runResume | Prior S0 run-resume | Solo map checkpoint restores route and build. Shared refresh scored under 17.12. |
| 06.21 | Map reward debt and claim API | Verified | 25522–25528 mapOwe, mapPay | Prior S0 map-debt | Failed save leaves solo debt, refresh claims once. No shared map ledger. |
| 06.22 | Stale choice rejection | Verified | 21011 offer → 23843 mapEnter | Prior S0 revision | Checks revision, position and layout. |
| 07.106 | Duo seen state only for real offers | Verified | 33917 duoSeenMark, 33981 openNextPick, 34116 rerollPick | Prior S0 batch3 | Cut and preview lists no longer mark seen. Positive marking tested on ordinary hands. |
| 07.41 | Atomic encounter settlement | Verified | 25530–79 wkFlush, 25599–25614 wkMarkWait and list, 25679–25726 wkGroups/wkSettleAll | S+ validation-defects, prior S+ recovery-defects | The grouped payout and record remain atomic. Guest recovery now preserves the personal group. |
| 07.42 | Write failure retry through suspension | Partial | 25275–98 acctWrite/volRetry, 25426–54 initSaves, 25582–88 wkRunOpen, 25607–36 wkPendList and guard | S+ validation-defects and recovery-sweep C/D/H, B+ save-guard-browser, S+ V3 | Original guest and local-only failures repaired. Idle retry misses a recovered profile store when the account hangs and the list still refuses. |
| 07.43 | Run end idempotence beyond retained history | Verified | 21046–61 endSeal/recordEnd, 25656 wkHas, 25718 wkSettleAll, 25766–25812 wkRunEnd/wkSettleRun/wkCloseRun | Prior S+ recovery-defects and recovery-sweep, S+ Z4 | Replay suppressed in prior boundary tests. New results omit the redundant key. See retention caveat. |
| 07.89 | Personal combat counters | Verified | 19676 BKEYS, 31644 mwBlob | Prior S0 batch3 | Chain, Soak and Adrenaline remain personal and travel. |
| 07.90 | Acquisition history reflects presented offers | Verified | 32933 arPicks, 17112 swPickStep, 33917 duoSeenMark, 34264 histPick | Prior S+ defects 216–231, S0 batch3 | Host and guest mark displayed Arena Duo in fixture. Swarm path by code. Ordinary discarded cards stay unseen. |
| 08.06 | Revision-bound vote and one transition | Verified | 23852 voteRev, 23754 voteStep, 34940 routeReoffer | Prior S0 revision + door-votes-online | Layout change invalidates prior ballot. One resolution advances simulated clients. |
| 10.07 | Ordinary and yōkai employee identities | Partial | 20244 identity, 21547 rescue, 25106 pfSections | Prior S0 persistence | Employee metadata survives reload. Full ordinary and yōkai roster presentation unresolved. |
| 10.08 | Independent species, job and seniority | Partial | 20244 identity → 21547 rescue | Prior S0 persistence | Species and job separate on rescue. Independent seniority is not carried through that flow. |
| 10.09 | Promotion progression toward CEO | Partial | 20239 career → 25090 pfSections | Prior U world-route.test | Bracket progress visible. Promotion ladder undecided. |
| 10.28 | No repeated same-tier opponent | Verified | 20328 generate → 20491 validate | Prior U world-route.test | Same-tier duplicates checked on the generated route. Stand-ins reviewed separately. |
| 10.32 | Alternative corporate Directors | Missing | 20328 generate, 20491 validate | C | No selectable live corporate alternatives. Fixture data alone. Content decision open. |
| 11.24 | Personal merchant ownership | Verified | 21739 reserve, 33383 svShop → 35178 buy | Prior S0 services + coop-services + economy-p1 | Buyer owns the reservation and spend. Removed future shops release reservations. |
| 11.30 | Saved history | Partial | 34264 histPick, 35233 runSnap | Prior S0 run-resume | Solo snapshot includes history. Shared refresh policy unresolved. |
| 11.39 | Prevent resale and repeat value | Verified | 21836 reclaim, 21864 rebuildCheck, 35087 sellValue | Prior S0 services | Reclaim and rebuild filter spent value and block repeated sale credit. |
| 12.11 | Refine chosen property | Partial | 22637 rndApply → 34718 rndDo | Prior S0 rnd-lounge | Power level only. Property set undecided. |
| 12.13 | Preserve caps and trigger limits | Verified | 22532 legal → 22637 rndApply | Prior S0 rnd-limits | Rejects invalid changes across sampled capped builds. |
| 12.25 | Revalidate paths and counts | Verified | 34850 loungeRestructure → 34958 routeApply | Prior S0 revision | Invalid path mutation rejected without spending privilege. |
| 12.26 | Revalidate pending events, secret links and votes | Verified | 34958 routeApply, 34984 routeRestore, 35567 mysGuard | Prior S0 revision + mystery | Guard pending resolutions, validate route and secret anchors, restore state on rejected change and replace old ballot. |
| 13.18 | Persistent discovery or unlock | Verified | 22819 mergeProf, 35403 mysSaveProf → 25358 mergeSave | Prior S0 persistence + profile-merge | Discovery survives reload and legacy profile merge in local storage. |
| 13.22 | Exactly-once resolution | Verified | 23068 choose → 23085 settleFx → 35503 mysDo | Prior S0 mystery | Choice and effects keyed to resolution. Repeat consumption rejected. |
| 13.24 | Return committed equipment | Verified | 35445 mysGive, 35087 sellValue | Prior S0 mystery | Restores commitment or converts blocked return to bounded value once. |
| 14.11 | Ordinary opponent defeat gate | Verified | 22311 riskStopDoors, 22320 riskBeat, 24073 secSideDoor | Prior S0 risk + batch3 | Defeat record gates Review, including side entrance. |
| 14.12 | Review preview and opt-in | Verified | 22311 riskStopDoors, 24073 secSideDoor | Prior S0 batch3 | Preview appears beside ordinary option. Review door opts in. |
| 14.16 | Changed mechanics by opponent | Partial | 22119 REVIEWS, 22320 riskBeat | Prior S0 risk | Three live variants. Target list undecided. No assumption all opponents require one. |
| 14.22 | Exactly-once compensation | Verified | 22320–22331 riskBeat → payOnce | Prior S0 risk + durable-rewards | Run and stop key guards Review gold. Separate durable record failure covered by 07.41. |
| 15.06 | Discovery retained on failure | Verified | 24009 secReveal → 21502 discover | Prior S0 persistence | Discovery retained after loss and reload. |
| 15.16 | Detour with intended return | Verified | 21428 exitsFrom → 24009 secReveal | Prior S0 secrets + rt/a-paths | Detour reconnects through allowed edges. |
| 15.17 | Hidden Replacement with equivalent duties | Partial | 24009–24014 secReveal, 34870 rsBallotOn | Prior S0 secrets | Replacement leaves duties intact. Shared dial acts immediately pending vote decision. |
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
| 16.17 | Permanent discoveries | Verified | 24941 pfGrant → 25358 mergeSave | Prior S0 persistence + profile-merge | Permanent finds survive local reload and legacy merge. |
| 16.22 | Crossroads entry | Verified | 24960 pfCrossBuild → 24974 pfNetDesk | Prior S0 batch3 | Personal File opens and closes at shared hub without stopping partner. |
| 16.24 | Performance Reviews section | Verified | 25082 pfReviews → 25090 pfSections | Prior S0 batch3 + durable-rewards | Review section reads saved outcomes. |
| 16.27 | Management Directory | Verified | 25090 pfSections, 22320 riskBeat | Prior S0 batch3 + personnel | Directory reads actual opponents, including stand-in. |
| 16.42 | Management accomplishments | Verified | 24664 pfStats → 23514 award, 22320 riskBeat | Prior S0 personnel + durable-rewards | Actual defeat feeds accomplishments. The original Y2 split was repaired. |
| 16.46 | Competitive accomplishments | Incorrect | 25049–71 pfPvpApply/pfPvpPrune/pfMatch, 25426–54 initSaves, 32190 result, personnel.js 436–40, 454–55 merge | S+ and B+ V1, prior S+ recovery-defects | Two distinct wins collapse to one across a pending credit and an account-only profile. Both IDs become seen. First-win title still unlocks. |
| 16.47 | Content rewards by accomplishment | Verified | 23514 award → 24941 pfGrant | Prior S0 personnel + persistence | Earned content flows from accomplishments. Pending exclusives scored separately. |
| 16.53 | Linked clues across runs | Verified | 23537 clueFind → 25090 pfSections | Prior S0 personnel + persistence | Clue chain survives reload and later discoveries. |
| 17.04 | Authoritative payment and offer identities | Partial | 33361 svcCmd → 33383 svShop | Prior S0 coop-services-online B0 | Owner and offer validated on simulated link. Earlier browser support reported in Task 18 row 17.04. Public two-device purchase pending. |
| 17.06 | Personal profile isolation | Partial | 24974 pfNetDesk, 25358 mergeSave | Prior S0 coop-services-online B0 | Separate progress in simulation and earlier browser cases 03.22–23. Two physical profiles pending. |
| 17.07 | Shared consequence votes | Partial | 34870 rsBallotOn, 23754 voteStep, 24009 secReveal | Prior S0 coop-services-online | Restructuring votes work. Dial bypass remains undecided. |
| 17.08 | Shared risk votes | Partial | 22299 riskShare → 23754 voteStep | Prior S0 risk + door-votes-online B0 | Simulated votes and prior browser 08.07. Two-device risk choice pending. |
| 17.10 | Stable unlock and event outcomes | Partial | 23962 secShared, 25358 mergeSave | Prior S0 coop-services-online + profile-merge | Simulated event agreement. Mixed-unlock devices pending. |
| 17.11 | Mixed-progression access policy | Partial | 23962 secShared, 24974 pfNetDesk | Prior S0 coop-services | Shared availability and personal records separated. Mixed-device gate pending. |
| 17.12 | Refresh restores live campaign seed and position | Partial | 35232 runCkptOn, 35290 runResume, 30945 rbCatchUp | Prior S0 run-resume, B rejoin | Solo map and reported co-op guest resume. Host and competitive refresh scope remains open. |
| 17.13 | Recover pending offers and obligations | Partial | 35233 runSnap, 35290 runResume, 30945 rbCatchUp | Prior S0 run-resume, map-debt, B+ rejoin | Solo pending state and a scripted guest shop replay. Broader shared obligations unresolved. Guest awards recovered in simulation. |
| 17.14 | Separate persistent discovery history | Verified | 25358 mergeSave, 24974 pfNetDesk | Prior S0 profile-merge + coop-services-online | Each client retains its own discovery record in simulation. Production account conflict still untested. |
| 17.22 | New service UI and return paths | Partial | 33361 svcCmd, 33383 svShop, 24974 pfNetDesk | Prior S0 coop-services-online + batch3 | Service return and local overlay exercised. Two-device touch and focus pending. |
