# BBI · Testing 1 · Round 7 independent retest

**Testing 1 stays open.** The original co-op desync is repaired. The reward tests both accept incorrect records and reject genuine ones. The visual evidence and a guarded Duel also need follow-up. These are test findings unless stated otherwise.

| Priority | Verdict | What still needs work |
|---|---|---|
| 1 · R&D | **CLOSED** | Both clients stayed in sync. Repair the intermittent cut exposure in the test under priority 5. |
| 2 · Gold | **OPEN** | Observe unpaid pickups, model last-tick and bonus rewards, reject broken source and wallet histories. |
| 3 · Encounter | **OPEN** | Placement passed. Validate touch on the first eligible game tick under hitstop. |
| 4 · Fonts and pixels | **OPEN** | Font refusal passed. Exclude hidden-frame motion without losing real glyphs. |
| 5 · Reliability | **OPEN** | Gate stops and menu detection, guarded Duel hit and lost injury sample, cut and save timer races, intermittent mimic bite. |

The closure work is in the test harness. I found no new gameplay defect that justifies changing the game. A green retry alone does not clear any of these failures.

## Build and scope

The game change landed in `27dda15`. I tested the completed implementation at `29b871cac64fecc85cc4c16ac7d728b854e64d94` through `888adbd49cac8aace3941a46e92c48df3314699c` on main. The intervening commits contain only the write-up and evidence. Controls used separate trees at `474f7d7` and `94a81ed`. [Identity, diff and served response](tests/evidence/round7-independent/identity.txt) record the same Git blob `363dfc6468089549dbcf3f8bcefa414178774f19`, length 2,568,365 and SHA-256 `785e4439fddae93729cf279f042a8a46b330c039771c137a184492644db64c20` for the implementation, main and the HTTP 200 response from [Pages](https://skuhm.github.io/Baird-Bash-Inc./). The response compared byte for byte with local index.html. The proxy required curl with TLS certificate verification disabled. That check establishes the bytes returned here at test time.

The game diff since 94a81ed is confined to recKeep and svc, rl, mys, shared mysProf and pfRun. WKNET.frame returns −1 outside RS.sim. With shared play active a missing or stale record now produces a temporary default there. The step can still persist the same record. Valid records remain live references, so separately checking writes through them matters. No change to fingerprint interval, hash, comparison, reward, placement, combat, movement, progression or voting. No game, suite or historical document edited. D01–D22 stay open, D20 deferred, S-01 with the owner. No basis to reopen Audit 3 or the earlier closed gameplay findings.

## 1 · R&D and shared reads

### Reproduction and controls

- In each old tree I ran `ONLY=rnd node tests/coop-services-online.cjs` six times. Both got 4 clean runs and 2 desyncs. See legacy-c5-2, legacy-c5-6, legacy-r6-3 and legacy-r6-5. In each failure the friend's operation still landed once and the seats stayed connected.
- In observe.cjs I enabled the game's native state dumps without changing its 120-step interval, and logged both sides of the existing Break Room reads, the pre-cut state and settled differences. In obs-c5-1 those reads ran at 423/418. The friend's B.rl.v was absent on both, then present only on host, then present on both. By settled steps 480 and 600 only the guest still had the field. The field added outside the step did not survive on both clients. This is consistent with rollback. Host and guest already had two mismatches before cutting the link. obs-r6-3 first differed at 480 on exactly the same field and already showed 2/2 at 846/841 before the cut. obs-r6-1 and -2 did not diverge. A separate read-alignment probe first-c5 also differed at 480 and 600. first-r6 and first-r7 were clean. These align only the later read. The divergence can precede entry into R&D.
- Two real Chromium processes, direct WebRTC, 568×320 touch, lobby co-op Map, Level 1, each player's first Inspiration, wait in the hub until both clients confirm past step 145, friend taps pause. No link cut or call to a service getter. Both clients started at zero. The old pairs both showed 3/3 in the network status after the map opened. The candidate still had 0/0 at local steps 602 and 585. A subsequent guest-only +1 gold mutation inside step 931 caused both to report out of sync. The pause panel covers the guest's network line while open. map.cjs captured both DOM statuses and screenshots. The separate simulated control with 12-step diagnostics caught the change on the next fingerprint at 228.
- In fresh direct sessions I repeated the pause and then resumed to expose the guest status. At steps 1001/996 on 474f7d7 and 1017/1006 on 94a81ed both network lines said “out of sync” and both counters reached six. At 1000/999 on the candidate both counters remained zero. Compare resumec5, resumer6 and resumer7, including the resumed friend PNGs.

### Other reads, group runs and retained behavior

hud.cjs set one seat on a real gate, waited for a nonempty vote on both pages and compared RB.dumpAll outside RS.sim. Five repeated HUD, voteText and voteSpot reads, pause, resume and all five accessors across both seats changed no field on the candidate. The old pause paths created rl.v and the other getter probes created further defaults. During the candidate screens run, 279 and 282 gaps between steps were watched across both service menus and pause maps with zero writes. All 259 settled comparisons matched. That is sampled coverage. I found no shared operation relying on retaining a display read. Tests for R&D costs, options, limits, applying the friend's choice once, solo services, Mystery, save/resume and co-op service operations passed (rnd-lounge, rnd-limits, run-resume, services, mystery, coop-services 68/68, live 27/27).

In the table each cell is the count of **differing** settled fingerprints divided by those compared. The first column runs the normal driver. The other columns run OLD_READER=1 for the first six rows. Only reported uses 120 here. The other cases use a 12-step diagnostic interval.

| Scenario | Candidate | Candidate with old reads | 474f7d7 | 94a81ed |
|---|---:|---:|---:|---:|
| reported | 0/11 | 0/11 | 3/11 | 3/11 |
| before | 0/100 | 0/114 | 26/118 | 25/115 |
| late | 0/112 | 0/119 | 24/119 | 23/104 |
| repeat | 0/117 | 0/125 | 25/121 | 25/126 |
| host | 0/103 | 0/115 | 79/120 | 80/119 |
| both | 0/104 | 0/121 | 26/117 | 26/117 |

Lag and reversed gave 0/122 and 0/120. Without the legacy reader, pausemap gave 0/143 against 85/142 and 84/140. The candidate passed all 17 pausemap, screens and detection checks. The normal groups new-reported, new-repeat and new-lag passed 27/27, 27/27 and 18/18. The first candidate legacy repeat group had zero mismatches but only 26/27 checks passed. The 700 ms option cut yielded 16 and 40 predicted steps against a required 30 per client. This remains a failed cut exposure, even though the clients agreed.

The unchanged retry r7-repeat-r again passed 26/27 with 10 and 40 predicted steps on the option cut and no mismatch. legacyRepeat2 passed 27/27 with 126, 118 and 111 clean comparisons. The candidate's other OLD_READER group passed 27/27. Both old games failed both groups with state differences. Keep the prediction threshold, bound the wait by actual progress as well as wall time, and record short exposures as failures.

## 2 · Gold validation — OPEN

Run gold-controls, record coop-services-online with GOLD_OUT, then rerun gold-controls with LIVE pointing to the file. gold passed 38/38, live 27/27, goldlive 42/42. In live.json a charger and the friend's gift at 896 moved [4,4] to [6,6] to [6,14], followed by a snake at 980 and another charger at 1040. Both clients agree. The unchanged record passes my independent forge.cjs. It correctly rejects [1004,12], moving just the guest's gift 50 steps, the right total paid to the wrong seat, an alleged kill without a fall, erasing payment for a fall and repeating the kill. The supplied examples therefore distinguish those failures.

### New counterexamples

1. **A real pickup with no payout disappears from the record.** In coin.cjs put a two-gold coin directly under a hero in a two-player shared run. Run the game's updateCoins(1/60) in a scheduled step. Ordinary pickup pays [2,2] and passes. For one invocation only, make earn a no-op on both copies in memory, restoring it in finally. The coin dies, both wallets stay [8,8], both event lists are empty, and verify says ok. The recorder discards a coin event if no wallet changed. This is precisely the failure the observer needs to see. Reproduced with the Round 7 ledger against all three games, coinr7, coinc5 and coinr6.
2. **The same path rejects a valid last-tick pickup.** Set the coin's remaining life to 0.001 before that 1/60 update. The game decrements life, collects at distance below 0.5, then expires the coin. It pays [2,2]. The observer requires life above zero after the step, records no taken coin and rejects the payment on both clients. See index.html 3842–3854 and gold-ledger.cjs 35, 47–50. Capture actual contact separately from expiry and from payment. Test expiry out of range too.
3. **A real doubled Crucible reward fails.** In pay5.json, n463810545, cr_mite IDs 5, 4 and 2 fell at 909, 1080 and 1092. Each event shows earned [1,1] and wallets +[2,2]. Both clients are flagged as owing [1,1]. The base kill pays once. The active Crucible wrapper at 11928–11942 pays the extra base amount for environmental or bump kills. Those facts are missing from the ledger. An independent comparison of all 71 base EN amounts to FOE_GOLD returned zero differences on each build. The omitted rule is separate from that table. Rerunning with SID=463810545 ONLY=enc and the current ledger failed first at 905 on the candidate, 897 on 94a81ed and 917 on 474f7d7. In miter7, miter6 and mitec5 both copies paid [2,2] against [1,1] expected.
4. **The step net can hide incompatible sources.** On copies of live.json, forge.cjs adds 1,000 to both endpoints of the gift's host balance, leaving the delta unchanged. It passes. Another probe inserts a Room event after [6,14] with invented opening wallets [15,15]. It pays [6,6] and passes even though the ordinary Room formula gives [4,5]. A fabricated coin paying 1,000 each with no earn calls passes too. Changing only the killer seat on the other client passes because both seats are allies. Source comparison drops the actor and other decisive details. Even verify([], opts) succeeds. An outer two-page setup reduces that last risk, but the reader itself cannot certify two clients. These are evidence-integrity failures. They do not demonstrate a way for a player to mint gold.

The ordinary kill modifiers in 8235–8263, shared wallet rules at 19726–19751, friendly mimic recipient, 80% health threshold and eight-gold award at 24846–24869, and ordinary three-gold Room plus rich, clover and capped interest match the intended fixture. The reader is specific to that fixture. It does not model every special Room such as Overtime, mini or boss. Recompute rewards from independent source facts. Require continuity from the row's opening wallets, through the ordered events to the next row, compare both clients' underlying facts, and treat an end balance explicitly as a boundary.

## 3 · Encounter placement — OPEN

With the candidate driver pointed at each build, encounter-place passed 34/34 three times. Each old fixed [0.5,0.5] draw still rejected all 109 tries. n26 and n58 each gave 81 cut-away floor and 28 prop refusals, n55 gave 101 and 8. Both clients placed the encounter at [0,0] on the first try. The new fixture asks both pages for open ground. No change to the game's search.

In pay1–5, SID 26 and 55 passed. SID 58 placed correctly but the test required a gift at steps 944–946 and both players recorded it at 948. The first random ID passed and the other produced the Crucible case above. The n26 control payouts passed on both older games. Unmodified n58 retries re58-1 and -2 passed, re58-3 repeated the four-step delay at 940→944.

**Why n58 fails intermittently.** touch.cjs observes the scheduled step and entry into the actual pfRoomTick. In touchr7natural at F=936 both clients start with 0.060 seconds of hitstop. At 936–939 the game returns early at index.html 35947. The charger is killed by the scheduled test command at 936. At 940 the first real encounter tick executes and the friend receives exactly eight. No forced change in this run. The natural probes passed on the controls. Forcing the same 0.060 seconds of hitstop on the scheduled step reproduces the rejection on all three. Require the exact touch on an eligible tick and preserve the same-step kill plus gift as a separate demonstrated case. Simply expanding the tolerance would leave the cause unchecked.

## 4 · Font validation — OPEN

All seven supplied controls rejected for the intended reasons. They distinguish system fallback, an unavailable served file, the wrong served face, normal metrics in place of 130%, absent paint, absent touch and missing flat ranges. I separately aborted .woff2 responses during a normal flat case while leaving the request for Noto 130% intact. denyonly saw system Roboto-Bold at 0.94× width and 0.86× height, defaultdeny saw system NotoSans-Bold at 1.00×. Each refused the case even with 22 held samples and six paint samples. My first scratch variation, denied, changed the case's fc parameter as well, which selects the machine face as the expected face in boot. That 3/3 tested the wrong expectation. I excluded it and set the machine fallback externally for the two valid runs. Avoid combining an explicit served font and a machine-face expectation in a future case.

Full WebGL, candidate t1-hint-fit, split by scenario. Exact plus fonts 17/17, controls 7/7, grid 14/14, walk 12/12 and dials 2/2. Flat 88/89 on the first attempt across main and four sizes. At 720×400 DejaVu Sans Bold, first Barrage Halls hint before contact, measured [12,150,199.94,210] but painted [12,140,227,212]. The 720 group passed 21/21 unchanged on retry. The original failure stays in the count. All six walks reached eight points and included both the outward 3→2→1→0 and returning 0→1→2→3. They were not always a single uninterrupted sequence of counts. 767 readings on each touch size, 758 held per size, and 491 desktop readings. No new overlap or dial render exception established.

### Is the 720×400 Liberation result a moving pixel?

In rendered, load the actual room, settle the first hint and call the driver's real reading, including render(). Five unmodified A/B/A triples in Liberation Sans Bold gave [12,153,204,197] and 3,334 changed pixels. The two earlier diagnostic passes pixel and pixels2 stepped without that explicit render and ended at y=195. They show the same mechanism but are not the exact reproduction.

Pause unrelated animations. Add a single magenta CSS pixel at (227,132) outside the text for **one** screenshot. In the first visible picture only, the two-image method now gives exactly [12,132,228,197]. The three-image method excludes it and recovers the original 3,334 pixels. Move the same transient to the middle, hidden picture only. Both visible pictures agree, so paint.cjs accepts all 3,335 and reports the same wrong rectangle with moving=0. See rendered.log and the rendered-liberation PNGs. This reproduces the historical number. The cause of the Round 6 observation remains unknown. The natural DejaVu anomaly likewise has no preserved triple to identify its cause. Keep all three images on failure and test a change isolated to the hidden capture. A stable scene or equivalent independent background measurement should still detect real outlying glyphs.

## 5 · Reliability and coverage — OPEN

### Simulated multiplayer

Runs are pairs of the checked-in drivers. The number suffix identifies the run, not chronological order. No more than two campaign matches ran together. The host also ran independent browser and diagnostic batches. Some browser frames exceeded one second. Timed failures stay in the record.

| Driver | Run 1 | Run 2 | What the fixture demonstrates |
|---|---:|---:|---|
| teams | 13/13 | 13/13 | Shopping guards removed at steps 10940 and 13586 |
| teams-shared | 13/13 | 13/13 | Shopping guard off at 11120 and 14703. Visit guards 11216–12280 and 14809–15820 |
| pvpve | 9/9 | 9/9 | All-seat guard off at 6234 and 6236. Survivors guarded at 6429–7017 and 6442–6963 |
| ffa3 | 19/19 | 19/19 | Shopper guards off at 12627 and 10981 |
| final | 8/8 | 8/8 | Both reached the deciding fight |
| duel | **39/40** | 40/40 | One missing injury sample. Both used a third type of guard at the first hit |

The five matches modes passed 124/124 across both sets. untilPlay uses the least confirmed progress, 60 steps per budget second, 90 seconds without progress as a stall and a sixfold wall cap. That measures match progress. It does not establish real-time performance. The eased stick edits pilot input and leaves the game's collision, pads, votes and movement alone. The guard changes simulated HP and max HP to 99,999 and heals to the restored maximum on removal. That is a material aid. It can keep another hero alive, change health-dependent effects and suppress a natural early result. I accept the two specified visit and survivor guards **only** for observing world continuity and the unguarded P2 fall. Neither establishes natural survival, balance or match duration. No shopping guard overlapped the later hit, fall or deciding result it was intended to precede.

**Additional guard and missing Duel observation.** In tests/duel.cjs the friend is protected at 123, the hit is checked at 143–145, the guard is removed only at 162. The two records show guardFriend active from 11826 to 12336 and 11247 to 11711. Each friend's entry health is 99,999. The respective damage counters are 17 and 14. The aggregate mwPvp counter counts hero-on-hero damage, so it cannot on its own identify the damaged seat. This is outside the two accepted exceptions.

In duel1 the pilot first met the damaged-enemy predicate. It then waited for guard installation, sampled an empty enemyBeforeEntry, and looked for an impossible match among IDs 49, 50, 52 and 53. Both worlds agreed. The recorded first shopping interval was approximately 11,640 steps in 313 s, about 37 steps/s. Guard activation bounds the pre-entry read from below at 11826, with retreat transfer at 12141. The pilot was waiting in the host hub and the friend's run was a hold room. The stock driver did not preserve exact pilot coordinates or the trigger step on this assertion-only failure. I cannot reconstruct them from enemy coordinates. I added observation-only logging in independent diagnostic copies.

- watch1 passed 40/40 and saw foe 35 at 71.78 HP at the trigger and still hurt after the guard wait. At local steps 11735/11737 the pilots were (2.68,2.18) and (−4.90,−0.10), about 24 steps/s. Before entry at 11807/11805 the friend was at (−4.91,−0.19). The hit sample reads 99,933 HP for the friend, aggregate damage 92.
- watch2 passed 40/40. At 11353/11354 and 29.2 steps/s, the pilots were (2.26,2.07) and (−1.14,6.41). Foe 44 went from 40.18 HP to 31.18 at 11434 before entry. At 11620/11619 the friend had 99,791 HP and the counter read 208. The guard was still active.
- unguard omitted only guardFriend. At 11979/11980 the pilots were (2.43,2.14) and (0.20,0.43), about 34.2 steps/s. Foe 47 was still hurt at entry. Friend HP went from 46 at entry to 22 after the hit, with 24 on the counter. All 40 checks passed. This demonstrates a viable unguarded trial. Preserve early deaths and empty samples explicitly and require the same damaged enemy, attacker, target and health loss in a confirmed window.

### Gate steering

Run SZ=1280x800 ONLY=gates with t1-hint-stick and repeat with FRAME_MS=300 and 400. In all three, and also the full desktop run, stop1 crossed the guard line at [0,−6.1037356]. After release toward zero it was at z=−5.9856365, 1.0856365 from the intended −4.9 mark. The limit is 0.9. The player stayed in the hub with no menu. The same failure in four runs is sufficient to reject the pilot repair, even though the signs themselves did not fail.

| Run | Slowest sampled frame, ms | Final error at left, middle, right |
|---|---:|---|
| hs1280x800 | 344 | 0.18, 1.09, 0.32 |
| gater7-0 | 347 | 0.24, 1.09, 0.32 |
| gater7-300 | 632 | 0.33, 1.09, 0.05 |
| gater7-400 | 859 | 0.32, 1.09, 0.32 |

The unmodified 94a81ed driver against the same game passed at baseline and with FRAME_MS=300 in its environment. Its 400 attempt stopped waiting for the banner. That driver ignores FRAME_MS. I also inserted just the new throttle and banner budget into the old driver in scratch. old300 and old400 both returned 3/3. The old assertions do not require measured proximity at each stop. Their green result cannot establish equivalence. The separate simulated gate-walk driver reproduced the old overrun and passed its controls against each HTML.

**A missed menu is a separate false pass.** In mnormal, logging each menu observed by the gate walk returned zero and all checks passed. In mshop I invoked the game's openShop once on the approach up the aisle to stop1, immediately before the ordinary audit. The audit saw ui=shop and menu=[shop]. The driver closed the menu and returned false. The caller ignored that return and the verdict ignored ga.menus. The next leg succeeded, the final errors were 0.32, 0.33, 0.32 and the run passed 3/3 despite MENUS 1 true. I cannot certify absence of transient menus from uninstrumented green runs. This injects a condition in the driver to test its verdict. It does not show an organic shop opening on this build.

The extra path400 diagnostic, which adds a browser read, passed with middle error 0.28. Its trace shows why steering is sensitive to frame pacing. Each new leg resets reach to 0.35 even after measuring 3 on the aisle. The first command on that leg is full strength. At the next decision a distance read of 1.326 was followed by z=−4.114, actually 0.786 from the target. The separate asynchronous reads permit movement between calculations. This is a plausible mechanism. There was no per-frame trace of the four identical failed runs.

### Save and input timing

click-controls passed 12/12 including fixed-limit controls and hidden, disabled, covered and moving buttons. Audit3-browser passed 7/7. Phone and desktop Resume became actionable after 2,792 and 3,644 ms against 8,000 and 6,840 ms measured limits. frame-time.cjs uses the maximum of six intervals times 20, with the old minimum and a 60 s cap. It changes the tolerated latency. It preserves browser actionability, the required click and the resulting state, and the Workshop opener itself is now checked. I accept it for functional testing. No latency guarantee follows.

saveblank and saveslow each returned 5/6. The Workshop and click both passed. On V3 the first leave asked, the account write was hanging, and the profile alone became writable. At the 8,500 ms limit three events were still pending, saved was null, retry delay had grown from 6,000 to 12,000 ms and the second leave still asked. Both destinations subsequently passed 6/6 on each game. In savetrace the measured next delay was already 12,000 and the test passed. In savelate I deliberately delayed restoration by 6,300 ms after sampling 6,000. The actual timer fired at page time 13,283, scheduled 12,000 before permission returned at 16,904 and wrote the profile successfully at 25,648. The stale snapshot still failed V3 and the second leave arrived. This reproduces a stale timing assumption. Exact firing times for the initial failures are unavailable. There is no independent evidence here of lost saves.

### Regressions and limits

- All six sizes ran signs, UI, hint-stick and dial coverage. The sizes are 320×568, 375×667, 390×844, 568×320, 844×390 and 1280×800. The UI suite passed 62/62 including no uncaught errors across 25 pages. It checks title ordering at all sizes. Its individual room, co-op clock and join cases use selected sizes. Single-client sign checks passed 84/84, paired vote checks passed 28/28 across the three size pairs, including matching destinations. Full hint-stick passed 66/67, with the desktop gate failure above. Dial exact and names passed 8/8, plus 12/12 across six generated-hub sets, 10 hubs and 2,100 readings per size. No exception, gate fault, overlap or crowded fallback recorded in those sets. The dial-hub driver uses touch events even at desktop dimensions. The desktop walks and hint-stick separately exercise desktop input.
- With FONT_WANT=^NotoSans the fixed contacts and 232-read walk passed with 230 held readings. Declaring ^Roboto against the same machine face correctly failed. The earlier flat reader from 94a81ed with the served file blocked accepted system Roboto for the 130% case and gave 3/3 on its own HTML. On 474f7d7 it also accepted the wrong face but failed on the actual overlap. The current reader refused the font on both controls.
- t1-hud 13/13, b-duel-tries 30/30, fire-measure 85/85, net-config 49/49, duel-attr 17/17, duel-settle 16/16 including the three rows, capped inputs, near knockouts and four-step rule. Personnel failed 16.06 once on the candidate with hurt=0 for a repeated hostile mimic. Two retries passed. 94a81ed passed twice and 474f7d7 passed once then failed identically. The bite sample needs a repeatable fixture. No new regression established.

## Review of supplied failures and retries

I matched every entry of the supplied runs.tsv to its log and inspected the additional logs. [supplied.tsv](tests/evidence/round7-independent/supplied.tsv) indexes 262 logs including the 195 matched rows, their checksums, first issues and final markers. A dash means no paired exit in that manifest. Counts there are line matches, not independently executed checks.

| Supplied records | Review |
|---|---|
| p1 | base-rnd3 and csda-3, csdb-1 confirm the reported 1/3 and 2/9 failures. The old-reader, pause and view-watcher negatives also fail. My own observations above isolate the field. |
| p4 and p23 | p4/flat ends **17 passed and 61 failed**, not 17 passes out of 61. Final flat groups total 89 passes. The first 13/17 fonts and three-failure encounter runs were overwritten per the author. Those initial results cannot be checked. |
| w4b and w4c | The first three face runs fail. Subsequent correct faces pass and wrong-face refusal remains. |
| w5d–w5i | Two note-line exceptions, two page-load stops under CPU throttle, six banner timeouts in w5e/f. w5g has four completed gate runs. w5h has an interrupted new run and w5i completed both versions with added delays. The earlier old-driver f300 walk failed. Old slow Resume and Save action failures and the corrected runs support the click change. They do not establish reliable gate proximity. |
| w6, w10, w12 | The four initial 10/11 phone runs missed stop2. Later gate runs cover those sizes. My reproducible stop1 miss is on desktop. |
| reg1 and undef | ESLint initially missing. Subsequently 3/3, with the older dialStick negative. Possession initially failed the spirit movement comparison and timed out. Three later logs show 29/29. |
| p5, w5b, reg2, w8, w9 | The shared Teams series contains a loan assertion failure, a stopped settlement, and a 3.86 s advance short of the required four seconds, then success. PvPvE had a failed post-fall sample and later passes. p5/base-pvpve ends at exit 143. p5/trace-pvpve contains a printed timeout waiting for settlement at 6940. The evidence does not establish two manual stops. |
| w7, w9 | Co-op stalled at room 1 and the subsequent run passed. Relay showed an offline link and later passed. The manifest lists load 13.45 for the failed relay job, which cannot establish the peak load or its cause. No public-network success inferred. |

## Reproduction files

The independent manifest contains 181 invocations. 128 exited zero and 53 exited one. This includes intentional negatives, instrumentation and retries. A process exit alone cannot establish a pass, as the menu and ledger probes show.

Use [runs.tsv](tests/evidence/round7-independent/runs.tsv) for per-attempt settings and exits, [exceptions.txt](tests/evidence/round7-independent/exceptions.txt) for nonzero runs including intentional controls, and the [evidence directory](tests/evidence/round7-independent/) for PNGs and compressed raw files. Each .json.gz is a JSON object mapping filenames to original text. For example, from that directory use `gzip -dc logs-1.json.gz | jq -r '.["obs-c5-1.log"]'`. Logs are preserved with workspace prefixes and terminal coloring removed. Data files include the full two-client ledgers, snapshots and diagnostic JSON. The probes bundle includes the independent scripts, scratch-generation helpers and batch definitions. No production changes are required.

r7 is the candidate tree, r6 is 94a81ed and c5 is 474f7d7. stage7 and stun6 are scratch harness copies, with BUILD choosing the actual game. first used ALIGN=1, obs left it unset. touch forced variants used STOP=1, mshop used INJECT=1, savelate used LATE=6300 and mapr7 used MUT=1. See the batch scripts for output paths and font settings. The two repetitions of each campaign mode ran one at a time in each of two lanes. Other suite lanes shared this machine and are timed in the manifest. Flaky retries are retained separately and do not replace earlier results.

Node 22, Playwright 1.49.1, Chromium 131 with full Three.js r128 via ANGLE SwiftShader software WebGL. Machine font aliases were isolated with fontconfig. No reduced renderer. Hint-fit and dial probes step explicitly, visual checks use actual renders, touch screens use emulated viewports. Chromium multiplayer used separate browsers, a local signaling server and loopback STUN for direct WebRTC on the pause tests. The UI suite also exercised a local relay for the Arena join. The jsdom network and its lag, rollback and cut tests are simulated. No physical phones, device-native font matrix, Safari, Firefox, public PeerJS, TURN or MQTT path certified. Pages byte identity is verified separately. The review of original raw logs is distinct from the independently executed suites.
