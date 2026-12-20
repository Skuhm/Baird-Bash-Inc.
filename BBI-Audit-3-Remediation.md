# BBI Audit 3 repair queue

> **Start Testing 1 on 50fc866.** The [independent closure review](BBI-Audit-3-Closure.md) closes A3-11, A3-13, A3-05 and A3-14. All 14 tracked repairs are closed across rounds. Strict coverage is 528/607 (87.0%). Public multiplayer and physical devices still require live evidence. Earlier verdicts below are historical.

> **Historical review at aaebddf** · [Findings, reproduction scripts, scores and repair prompts](BBI-Audit-3-Remediation-Review.md). The high-severity competitive recovery case passed. Carry forward A3-05, A3-11 and A3-13 with narrower scope, plus A3-14. Earlier statuses below are historical.

> **Update for 89fde5b** · [Independent re-audit, new probes and current scores](BBI-Audit-3-Reaudit.md). A3-01 and A3-05 remain open. The original A3-02, A3-03 and A3-04 reproductions are repaired. Keep A3-06–10 and add A3-11–13. The material below records the earlier 82fe021 baseline.

20 December 2026 • [Source at 82fe021](https://github.com/Skuhm/Baird-Bash-Inc./blob/82fe021/index.html) • [Coverage](BBI-Audit-3.md) • [Decisions](BBI-Audit-3-Decisions.md)

Open findings are ordered by impact within two work streams. Stabilize the harness before relying on it to certify the fixes. Work from current main. Use disposable profiles and keep the historical failure cases. References to HTML mean index.html at this pin. The [V1–V5 report](BBI-Audit-2-Validation-Review.md) contains runnable V1 and V4 snippets. No newer implementation was present at baseline. A separate public join or device failure needs its own reproduction before assigning blame to gameplay.

## A3-01 • High • V1 • Competitive wins disappear

A second Duel win becomes permanently uncountable on one device. HTML 32185–90 mwFinish → 25049–71 pfMatch / pfPvpApply / pfPvpPrune → 25426–54 initSaves → 25358–91 mergeSave. Compare personnel.js 436–457. Pending increments are applied to a smaller local snapshot before the account arrives. Max merges the counts, union remembers every ID, then the list clears.

Using tests/validation-defects.cjs page with an accepting account and refused charmcrawl.save.v1, record A via pfMatch and saveMeta. Verify remote count 1. Queue B0 through B(n−1) with pfMatch without another full save. Restore local writes, reload twice and replay B0. For n = 1, 2, 3 I measured 1, 2, 3 respectively instead of 2, 3, 4. Each list was empty and B0 remembered. Check both stored profiles after fresh loads. No dependency on a second device.

> Claude, fix A3-01 first. Reconcile durable snapshots before applying distinct pending victories. Retain evidence through failed reads, late responses and unheld writes. Preserve max for ordinary independent counters. Cover missing and stale local copies, B already held, one through three outstanding wins, changed seats, duplicate result, rejection, timeout and two reloads. Assert exact saved counters, IDs and a safely drained queue without awarding campaign shards.

## A3-02 • High • V2 • Workshop confirms unheld purchases and refunds

HTML 25395–25424 saveMeta / metaTry treats queued or sent as successful. buyWork 25819–34 and wkRefund 26249–74 confirm before durability. Guard 25624–29 covers award events. WORKSHOP.md 237 requires the previous state and retry on failure.

With profile writes refused and an accepting account, seed 100 shards and unlocked refunds. Buy Old Purse I and verify 80 and rank 1 remotely. Change the next account write to reject or hang. Refund the paid rank using the current revision. Both reported ok, 100 and rank 0. A cancelable beforeunload was unprotected. Reload returned 80 and rank 1. Accepting control returned 100 and rank 0. Hang a prior save with 100 available, then buy instead. True and 80/1 became 100/0 on reload. These are lost changes. No duplicate debit established.

> Claude, fix A3-02 using the shared durability boundary after coordinating A3-01. Confirm only a held local snapshot or an acknowledged remote revision. Show pending state, block duplicate actions and protect unheld navigation. Preserve retry and reconcile late acceptance safely. Verify rank, shards, paid receipt, discounted repurchase, preview revision, selection clearing and offline local success under reject, throw, delayed acknowledgment, hang, queued save, double tap and reload. Keep all prices and gates.

## A3-03 • Medium • V3 • Idle recovery misses writable profile

HTML 25291–98 volRetry, 25530–82 wkFlush, 25607–36 wkPendStore and wkHeld, 25726 waiting events. The account is busy. Flushing an already applied event cannot trigger a fresh save, and only the competitive volatile flag explicitly requests one. The list path can reenter scheduling before the delay changes.

Start with an accepting stand-in account and both save and bbi_wk_pend refused. Hang the next write. Use tests/validation-defects.cjs 184 with swarm room 4, wkAreaWin(false,true,false) and endRun(true). Restore the profile key alone. At 11 seconds I still saw three waiting, volatile true, one win in memory and none stored. One explicit saveMeta immediately stored the win, leaving zero waiting and volatile false.

> Claude, fix A3-03 alongside A3-02. Retry the local snapshot independently of a hung account, keep one remote request in flight and one bounded retry timer. Restore profile only, list only and both after failed attempts. Verify actual win, defeat record and shard delta exactly once on two reloads. Keep navigation protected until a recoverable copy exists.

## A3-04 • Medium • V4 • Co-op evidence can sample a prediction

tests/modes-browser.cjs 113–140, HTML 30774–77 rbPut, 31081–86 pre-input hook and 31145–51 rbFrame. In tests/lab-kit.cjs use seed 1171, co-op two seats, delay seat 1 right input from frame 78 through frame 89. Deliver without stepping. The existing readiness predicate passed for frame 80 with rbTo 78 and x 0.7000. After a frame it passed with no rollback and x 0.7656, matching on-time input. Zero desync throughout. This does not establish why the archived frames 956 and 2628 differ.

> Claude, fix A3-04 independently. Atomically read confirmed readiness, pending replay and post-replay sample in each page. Preserve prediction history and the actual used inputs before and at the target frame, compare the next acknowledged state check and reread later. The delayed control must reject the stale capture and accept the converged result. Preserve both original traces. Repeat independent co-op browsers, including reconnect. Investigate any reproducible post-confirmation divergence separately.

## A3-05 • Low • V5 • Validation can select the wrong build or stop early

tests/validation-defects.cjs 22–26, 162–76, 262–71, tests/net-lab.cjs 365–66 and tests/save-guard-browser.cjs 39–54. Extract d6fdd2b:index.html outside the checkout. With SECTIONS=Z3 and BUILD set to that file, no positional argument produced 3/3. The same old file passed positionally produced 1/3 including the error check. OLD_BUILD is a separate migration fixture. With BUILD on the old browser guard I reproduced a destroyed context at line 49, while current passed 4/4. The old synchronous 10,001-write loop retains jsdom events. Earlier default-heap exhaustion was reported. My first combined run exceeded a 210-second time budget before Z4, which is a different failure.

> Claude, fix A3-05 before certification. Make arguments and BUILD consistent or reject conflicting inputs. Print resolved paths and hashes, require the migration fixture for full credit, wait for the actual navigation or dismissed dialog, and yield or isolate the storage loop. Run the full matrix under ordinary Node limits, show 15 behavioral assertions plus the page-error check, and report meaningful old-build failures without context errors or silent skips.

## A3-06 • Medium • New • Resume appears on a fresh device

HTML 160 .btn sets display block. At 513 the Resume button uses hidden. runTitle 35322–30 sets that property and 36255 dispatches runResume 35290. Two clean public Chromium contexts at 390 × 844 had absent bbi_run, hidden true, computed display block and a visible button. Tapping left each on the title screen. The first action suggests progress exists when there is none. This observation does not indicate data loss.

> Claude, fix A3-06 independently. Ensure the hidden Resume button is absent from layout, focus and touch when runLoad returns nothing. Test fresh, corrupt, cleared, defeated and completed saves plus valid entry and pending-choice checkpoints. Use computed visibility and a real browser click, check narrow and desktop widths and ensure the valid save resumes the correct node.

## A3-07 • Low • New • Removed title returns after merging

Personnel File → Corporate Assets toggles a worn title to empty in HTML 25164–66 and 23525. Merge at 23647–48 / personnel.js 456–57 falls back to the stale nonempty title. Compare tests/profile-merge.cjs 123–131, which only changes between nonempty values. Run from the root.

```js
const P = require('./personnel.js')
const a = P.blank()
a.titles = ['rival']
a.title = 'rival'
const b = P.setTitle(a, '')
console.log(b.title, P.merge(a,b,'b').title, P.merge(b,a,'a').title)
```

Both merged outputs were rival. The newer clear should survive under the newer-write rule in HTML 25361. The earned title should remain available. Pure unit reproduction with matching shipped function, no real account required.

> Claude, fix A3-07 in personnel.js and its embedded copy. Preserve an explicit newer unequip in either merge order. Keep missing legacy data distinct from an intentional clear. Test changing, removing and re-equipping through the File, stale snapshots and two reloads. Preserve the earned catalog and reset epoch policy.

## A3-08 • Low • New • Classic guidance shown on Map

HTML 511 says each area contains a boss even on a fresh Route Map title. In a Map Duel, 33699 mwRules and 32287 empty-bag instructions promise a shop after every zone. Compare routeStart 20056–68, stopLoad 20097–20122, stopClear 20141–54 and openStall 34299. The Chairman victory message at 19831 also claims every zone was beaten even on the three-Assignment bracket. The start has a shop but an Assignment leads to the offered stops, and other services have their own interfaces. The purchase needs an actual personal shop at 31762–65. Public title observed. Map Duel guidance verified by code. No claim that a ticket fails to debit.

> Claude, fix A3-08 with A3-06. Keep Classic guidance on Classic only. Describe Map Assignments, separate management and the opening shop plus Utility Closets. Make the victory banner describe what was cleared. Give host and guest accurate directions for both routes, including an empty bag after an Assignment without an adjacent merchant. Verify text on changing route and after reconnect. Preserve generation and ticket prices.

## A3-09 • Medium • New evidence defect • Stale shop replay can pass without an open shop

In tests/coop-rejoin.cjs 155–67 the opening visit checks the stock. The return at 201–216 scripts coordinates, waits a fixed number of steps, then checks ownership and gold before checking for stock. HTML 27502–08 guestShopCmd returns immediately on missing shop or stock. Thus a no-op alone proves nothing about item validation. I observed the stale assertion pass followed by null stock and 28/29 overall. ONLY=reload then passed 14/14. The intermittent cause is unknown. Neither a duplicate charge nor a confirmed game-side failure follows from this evidence.

> Claude, fix A3-09 after A3-04. On a confirmed frame establish a live guest shop, visit identity, offer and wallet before replay. Prove the old command reached validation, and a fresh affordable command succeeds exactly once with item and debit on all copies. Include a deliberately closed-shop negative control that cannot pass the open-shop test. Record rollback, input and stock if the shop fails to reopen. Repeat in isolation and under load. Change gameplay only for a separately reproduced production defect.

## A3-10 • Medium • New evidence defect • Duel compares different moments as one

Run node tests/duel.cjs with the normal settings (seed 1022, 60 ms, jitter 12, loss 2%, medic enabled). The first audit attempt exceeded 210 seconds. The longer rerun finished 37/38. In tests/duel.cjs 136–44 the transfer payload showed HP 37 at frame 11599. Later both clients showed HP 29 in the hub, bag empty and 52 gold. Both agreed on the result. tests/mw-lab.cjs 191–98 deliberately schedules the observation at least 60 frames ahead. Its medic can also change home health (200 onward). HTML 31662–95 transports active statuses and 8099 tickAway can continue a previous hit. Those are possible sources of a difference, not established explanations for the observed eight points.

> Claude, correct A3-10 after A3-04. Capture the confirmed departure payload at mwSend 31721 and the same transfer immediately after mwArrive 31815–61 calls mwPut, before any new tick. Record pre/post HP, status owners and tick amounts, frame, wallet, bag and position on both clients. Check exact transfer continuity and independently reconcile all later damage or healing, including test aids. Exercise no status, active burn, active shock, expired source, link delay and a no-medic observation window. Keep the original failed comparison visible. Never loosen the tolerance or discard real damage to get a pass. Repair gameplay only if the boundary or accounting actually fails.

## Release check after repairs

Run all affected suites on the exact candidate, including guest-seat recovery, direct reward reads, stale offers, role transfer, Arena award, rejoin and multiplayer isolation. Compare against the pinned original, record test assists and all nonzero exits. Repeat public HTML, fallback, lobby and guest-choice checks. Leave the [decision queue](BBI-Audit-3-Decisions.md) separate. No content, art, cap, payout or endgame choice is implied by a repair. Report implementation SHA, deployment SHA, evidence and limits. Never force push.
