# BBI Audit 3 closure • 20 December 2026

**Start Testing 1.** All four repairs in this round meet their original acceptance criteria. A3-11 corrected what the player sees. The other three repaired the evidence used to judge the game. No new implementation defect or remaining Audit 2 validation repair surfaced in this scope. Keep public multiplayer, physical devices and real account behavior open for Testing 1.

[Testing plan](BBI-Testing-1-Handoff.md) · [Owner decisions](BBI-Audit-3-Decisions.md) · [Original matrix](BBI-Audit-3.md) · [Previous independent probes](BBI-Audit-3-Remediation-Review.md) · [Implementation record](BBI-Audit-3-Final-Fixes.md)

## What was reviewed

Read the implementation record first. Compared [c9dd464 to 50fc866](https://github.com/Skuhm/Baird-Bash-Inc./compare/c9dd464...50fc866a2daa545032008ee6f82698be1e6e7b0e), nine files, +353 −54. Main at inspection was [3741d79](https://github.com/Skuhm/Baird-Bash-Inc./commit/3741d7976080f310ee5433520612fcdb54f66548), which adds only the repair record. The only production diff is in index.html. No change to settlement, synchronization, combat or Overtime rules. The Duel browser watch at tests/duel-browser.cjs:361–365 increased from eight to fifteen minutes with the kill condition intact. That observation still depends on the build drawn.

| Finding and matrix row | Verdict | Independent evidence |
|---|---|---|
| A3-11 medium · 07.117 | ✅ IMPLEMENTED AND INTEGRATED | Static review, repeated save simulation, visible Workshop text and hidden result DOM |
| A3-13 medium · 18.25 | ✅ IMPLEMENTED AND INTEGRATED | Static review, six-mode simulated controls, independent null and late collection probes |
| A3-05 low · 18.22 | ✅ IMPLEMENTED AND INTEGRATED | Static review, assisted Chromium, historical failures and forced second prompt |
| A3-14 low · 18.26 | ✅ IMPLEMENTED AND INTEGRATED | Static review, simulated invasions, clock correction removed in a temporary control |

### A3-11 • Earnings during account recovery

At index.html:25398–99, 25995–26012, 26334–35, 26373–94, 26428, 26476 and 26531, saveUi refreshes the current result even under Character. wkResultHtml separates unconfirmed bonuses. wkHoldSet and wkHoldNow associate a wait message with the blocked action and leave unrelated messages alone.

I reran the previous review's first script against both builds. A 100-shard device copy was behind an account with 130, a Swarm mark and win A. With reads failing and three device keys refused, I awarded the same boss and win B and attempted a purchase. The old result promised 30 and the old wait message survived recovery. The candidate showed 20 to 30 including up to 10, then 20 saved, 150 total, two wins and an explicit notice that nothing was bought. A fresh account-only replay stayed at 150 and two on both. This isolates the display defect. Of the 28 historical failures, ten involved the estimate, ten the header and result pair, and eight the wait notice. The wider audit3-final simulation checks both mark states, purchase, starting selection, refund, alternate notices, stored lists and two reloads. It scored **74/74 on 50fc866 vs 46/74 on aaebddf**. This uses a stand-in account.

### A3-13 • Inputs and late sample collection

Compared tests/sample-gate.cjs:35–112,137–159 and tests/modes-browser.cjs:124–156 with index.html:31308–14. The gate checks the final own simulation per run after rollback, each participating seat for each of four steps, and record and state agreement across pages. Follower steps before arrival and frozen windows have explicit exemptions. A frozen column is inferred from all-null used values with no participation capture, consistent with the game's early return. This is sampled evidence.

The previous seed-1171 probe at F80 reproduced the false pass at step 76. Replacing seat 0's used value 507375 with null left the old gate ready with no error. The candidate names run 0, seat 0, step 76 in missing, which fails the consumer even though ready is true. An absent value and a different value failed separately. **sample-controls 43/43 vs 29/43** with the previous gate. **coop-sampler 8/8**. I also armed both automatic reads, allowed the first timer to fire and advanced the lab 90 more frames before collecting. The cached initial read retained all four inputs that a fresh late read had lost for the remote seat. The later check compares the record for stability. It does not establish a second complete input history or continuous agreement.

### A3-05 • Leave protection and manual save

Reviewed tests/save-guard-browser.cjs:48–61, 91–128 and 150–199. Chromium observed both the dismissed prompt and actual destination commits. The test waits through the next retry after a failed retry. It abandons the page on a second prompt or failed arrival. With the account write hanging, the visible Save now button must receive one click, then the device must hold 80 shards, rank 1 and receipt [20].

**6/6 blank and 6/6 slow** on the candidate with the original frame callbacks and deadlines. With FORCE2, 4/6 as expected. The second dialog was observed, a fresh page opened and only the two affected Z2 assertions failed. Historical controls scored 4/6 on 35a59dd and 1/6 on d6fdd2b with each destination, all four clean exits with code 1. No aborted navigation. I added a separate temporary event observation using the same refused storage and hung account setup. A trusted click saw an empty profile in capture and 80 with [20] in a second listener on the button immediately after the handler at index.html:26431–32. Blocking propagation stopped that handler path. The write occurred during dispatch, before an idle timer could explain it.

### A3-14 • Invasion timing

At tests/lab-kit.cjs:12–22,70–79, the lab aligns forced HUD timestamps with simulated time. The game still throttles the bar at index.html:32482. At tests/invasions.cjs:110–130 the checks include the refusing message, locked bar, run, position, bag, wallet, ticket, living defender and health trace. The hit check uses an invulnerability restart as a proxy. A text removal control must fail.

**66/66 normal and 66/66 with LAB_SLOW=30000**. With the old lab and old test plus only the slow-clock injection, 63/64. The correct refusal appeared with stale purchase text. On the current build, disabling just the clock correction in a temporary harness gave 64/66. Only the lock assertion and its dependent text control failed. The gameplay state check passed.

## Deployment and limits

GitHub reported successful Pages runs [50679739793](https://github.com/Skuhm/Baird-Bash-Inc./actions/runs/50679739793) and [50680486363](https://github.com/Skuhm/Baird-Bash-Inc./actions/runs/50680486363). Deployment 8711395884 succeeded at 21:05:28 UTC, superseded by 8711490923 at 21:12:12 UTC on 20 December. These observations precede the documentation commit for this review. Independent GETs of the [public root](https://skuhm.github.io/Baird-Bash-Inc./) and three paths matched local bytes.

| Resource | SHA-256 |
|---|---|
| / and index.html | d31dfc5ef27250ef586d1ded40506cc5e7e778b1b9e8c1a9903c2b55f5f7f006 |
| personnel.js | f0f0e6ae271044f5ce96826435d5a0b3e0cbebbd8cdfd654eefeaa0cd223fcba |
| lib/three.min.js | 9274bbcec8d96168626c732b5d31c775aa8cfb7eaa0599bec0c175908a2c1ce2 |
| Prior HTML aaebddf | 3ca3f4d15ab565ec17c9fa6bc092b1ea2027b981e9cd6886e87c00fd512fa599 |

**Public Chromium, no injected gameplay aids.** Two isolated touch-enabled contexts at 390 × 700 each loaded the exact HTML above. Through Play with Friends → PvP campaign → Host or Join, the host obtained a code and the guest found it. At the last observation after 90 seconds, the guest reported seven direct attempts, six timeouts, zero of three relay servers reachable and no acceptance. Only loopback was exposed here. This proves public menu and broker access in this environment. It establishes neither a shared decision nor a general outage. Test on viable independent networks before multiplayer sign-off.

Independent reruns used Node 24, jsdom 26.1, Three r128, Playwright 1.49.1 and Chromium 131 with software rendering. Module checks passed 163/163. The prior audit3-defects suite passed 46/46, including competitive recovery, pending pay, refusal retries, title, Resume and instructions. The author's 67-suite batch, 44/44 multi-browser mode checks, rejoin and Duel results remain author evidence here. The two older co-op traces remain unexplained. No physical device, live account, unassisted clear or comprehensive Testing 1 session is claimed.

## Coverage after closure

Recounted the 625 original IDs plus four additions in the [validation re-audit](BBI-Audit-3-Reaudit.md) and [remediation review](BBI-Audit-3-Remediation-Review.md) using the latest verdict per ID. Three partial and one incorrect moved to integrated. Earlier evidence for unchanged requirements carries forward. All A3-01 through A3-14 have now closed across rounds. These are issue counts, distinct from requirements.

**(524 + 4) / (629 − 22) = 528/607 = 87.0%**, previously 86.3%. Only integrated rows earn credit. There are 528 integrated, 20 partial, zero disconnected, two missing, zero incorrect, 22 deliberately deferred and 57 requiring runtime evidence. The historical Audit 2 subset remains 85/106 integrated. This percentage measures strict requirement coverage, not release readiness.

| Area | Credit | Coverage |
|---|---:|---:|
| Multiplayer modes | 112/130 | 86.2% |
| Campaign, world and presentation | 71/86 | 82.6% |
| Workshop, combat and builds | 104/115 | 90.4% |
| Voting | 6/7 | 85.7% |
| Services, Mystery and escalation | 113/115 | 98.3% |
| Discovery and Personnel | 86/90 | 95.6% |
| Integration and recovery | 10/25 | 40.0% |
| Verification obligations | 26/39 | 66.7% |

The two missing rows remain 03.33 campaign PvP bot fill and 10.32 alternative corporate Directors. D08 and D03 govern their scope. The nine original questions, provisional caps of six, 90-second checkpoints, rival Adrenaline, ledger retention and later scope questions stay with the owner. Do not assume an answer, promote Look experiments, or count deferred phases as failures. Test the current human multiplayer and profession routes first.

### Task scores

| Task | Credit | Coverage |
|---|---:|---:|
| 01 | 13/17 | 76.5% |
| 02 | 37/44 | 84.1% |
| 03 | 37/41 | 90.2% |
| 04 | 25/28 | 89.3% |
| 05 | 22/33 | 66.7% |
| 06 | 24/24 | 100.0% |
| 07 | 104/115 | 90.4% |
| 08 | 6/7 | 85.7% |
| 09 | 5/13 | 38.5% |
| 10 | 25/29 | 86.2% |
| 11 | 40/41 | 97.6% |
| 12 | 24/25 | 96.0% |
| 13 | 27/27 | 100.0% |
| 14 | 22/22 | 100.0% |
| 15 | 32/33 | 97.0% |
| 16 | 54/57 | 94.7% |
| 17 | 10/25 | 40.0% |
| 18 | 21/26 | 80.8% |

### Subsystem scores

| Matrix label | Credit | Coverage |
|---|---:|---:|
| Duel | 13/17 | 76.5% |
| Invasion | 37/44 | 84.1% |
| Shared | 21/24 | 87.5% |
| Host | 16/17 | 94.1% |
| Spirit | 10/11 | 90.9% |
| Arena | 15/17 | 88.2% |
| Zone | 16/24 | 66.7% |
| Visual | 6/9 | 66.7% |
| Map | 24/24 | 100.0% |
| Shop | 34/34 | 100.0% |
| Pay | 14/19 | 73.7% |
| Benefit | 18/22 | 81.8% |
| Build | 38/40 | 95.0% |
| Vote | 6/7 | 85.7% |
| Proof | 5/13 | 38.5% |
| World | 14/17 | 82.4% |
| Fork | 11/12 | 91.7% |
| Rest | 11/11 | 100.0% |
| Store | 13/13 | 100.0% |
| Respec | 16/17 | 94.1% |
| Lab | 13/14 | 92.9% |
| Lounge | 11/11 | 100.0% |
| Mystery | 27/27 | 100.0% |
| Risk | 13/13 | 100.0% |
| Review | 9/9 | 100.0% |
| Secret | 23/24 | 95.8% |
| Hub | 9/9 | 100.0% |
| NPC | 16/18 | 88.9% |
| File | 16/17 | 94.1% |
| Merit | 17/17 | 100.0% |
| Clue | 5/5 | 100.0% |
| Net | 3/7 | 42.9% |
| Service | 2/8 | 25.0% |
| Resume | 2/4 | 50.0% |
| Input | 3/6 | 50.0% |
| Audit | 21/26 | 80.8% |

## Reproduction notes

From the implementation checkout with the dependencies above available to Node and CHROMIUM_PATH set, use temporary fixtures. Failures on historical builds and FORCE2 are intentional. The older HTML uses the current harness. The old gate control changes only the reader. The two scripts under A3-11 and A3-13 in the previous review also run from this checkout. To repeat the late collection probe, use its seed-1171 setup through L.step(35), install autoJs for F and F+64 using the same key, allow the page timer 150 ms, run L.step(90), wait another 150 ms and compare autoGetJs with readJs at the original F.

```sh
git show aaebddf:index.html > /tmp/aaebddf.html
git show aaebddf:tests/sample-gate.cjs > /tmp/gate.cjs
node tests/audit3-final.cjs
node tests/audit3-final.cjs /tmp/aaebddf.html
node tests/sample-controls.cjs
GATE=/tmp/gate.cjs node tests/sample-controls.cjs
node tests/coop-sampler.cjs
node tests/invasions.cjs
LAB_SLOW=30000 node tests/invasions.cjs
node tests/save-guard-browser.cjs
DEST=slow node tests/save-guard-browser.cjs
FORCE2=1 node tests/save-guard-browser.cjs
for rev in 35a59dd d6fdd2b
do
  git show "$rev:index.html" > "/tmp/$rev.html"
  BUILD="/tmp/$rev.html" node tests/save-guard-browser.cjs
  DEST=slow BUILD="/tmp/$rev.html" node tests/save-guard-browser.cjs
done
node tests/audit3-defects.cjs
node --test *.test.cjs
```

## Handoff

The A3 repair queue is clear. Keep a single issue per new reproducible failure, link the first failing build and preserve the control. Run [Testing 1](BBI-Testing-1-Handoff.md) before any claim of whole-game readiness. The outstanding partial IDs are 01.11, 07.42, 09.02, 09.07, 09.13, 10.07–09, 11.30, 12.11, 15.17, 16.14–15, 17.07, 17.12–13, 18.01, 18.08, 18.12 and 18.18. They include scope choices and outstanding gameplay evidence. No new design decision is implied by this closure.
