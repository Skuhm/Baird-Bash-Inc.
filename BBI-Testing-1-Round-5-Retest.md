# BBI · Testing 1 · Round 5 independent retest

**21 December 2026** · Base [488f8a1](https://github.com/Skuhm/Baird-Bash-Inc./commit/488f8a1) · Tested [main at 474f7d7](https://github.com/Skuhm/Baird-Bash-Inc./commit/474f7d71477090fe631ad7714536944b1b337830) after [3a04f6c](https://github.com/Skuhm/Baird-Bash-Inc./commit/3a04f6c), 2bc39d3, 9cd6234, 717d219 and e22ad71. Compared with [85da3a9](https://github.com/Skuhm/Baird-Bash-Inc./commit/85da3a9). [Round 5 fixes](BBI-Testing-1-Round-5-Fixes.md) · [Round 4 retest](BBI-Testing-1-Round-4-Retest.md) · [Independent evidence](tests/evidence/round5-independent/).

| Finding | Verdict | Deciding observation |
|---|---|---|
| T1-01 · Active stick | **OPEN** | The specified Noto case passes. The default machine font still lets the stick cover painted words. A fixed Map drag also throws in the pointer fallback. Both failures reproduce on the control. |
| T1-06 · Lost refusal history | **CLOSED** | The interrupted measurement keeps both earlier refusals, the spot, the stage and the error. Every accepted movement pair and shot window checked out. A separate gap in shot setup diagnostics is documented below. |
| Network profile wiring | **CLOSED** | All 384 matches used the requested room profiles. Traffic in every room agrees with the profile. The general reporter can still miss earlier traffic if configured late. |
| Harness repairs | **Verified locally** | Ordered delivery, relay assertions, jsdom vote geometry stand-in and fixed A8 routes worked. Direct WebRTC required local STUN here. |
| Separate test gaps | **OPEN** | Shot placement can omit the chosen spot. Late network setup can hide prior defaults. Duel expiry attribution and the Workshop rollback fixture need attention. |
| Duel result agreement, T1-02 through T1-05, Audit 3 | **CLOSED** | No independently reproduced regression. The crowded pointer error is present on both builds. |

The implementation and all five later revisions have the same 2,564,495-byte index.html, blob `718ffc4f16758135765425efd92fcf3d55b1bfe1`. I fetched [Pages](https://skuhm.github.io/Baird-Bash-Inc./) through the workspace proxy with curl -ksSL, HTTP 200. Its SHA-256 matched the checkout exactly, `81c733f2be5885994f43a06f1da184e5ba82b63baa9e7ec2f5d624a431bc7868`. TLS verification was disabled for that fetch. The three HTML diff hunks from 488f8a1 are confined to hint and sign layout. The four-step settlement, combat, movement, speed and fire code are unchanged.

## T1-01 · Held contact

### Barrage Halls in Noto Sans Bold

I used a separate Playwright script, real CDP touches, the bundled r128 renderer in WebGL and controlled game steps. Start fresh, Classic, Easy, first Inspiration. Enter Barrage Halls room 0, clear the transition, decline a Wager if present, give the hero extra health and let the banner expire with no menu open. Keep the first hint. Use 568×320 touch landscape. Confirm the font with CSS.getPlatformFontsForNode. With the served Noto Sans Latin 700 face, the original four rows run from y 150 to 222. Including the two 3 px margins gives 78 px. The centered base ends at 242, padded to 245, leaving 73 px before y 318. Only 14 px separate the clock and the padded base above.

| One continuous contact, then a higher press | Candidate word bounds (left, top, right, bottom) | 85da3a9 |
|---|---|---|
| Before | 12, 150, 158, 222 | same |
| Press 86,186 | 12, 248, 213, 302 · 3 lines, translate 0,98 | original 4 lines, covered |
| Drag 236,146 | 12, 222.42, 158, 294.42 | same, clear |
| Return 86,216 without lifting | 12, 249.91, 213, 303.91 · 3 lines, translate 0,99.9062 | original 4 lines, covered |
| Release | original 4 lines and width, no transform | same |
| Press 86,170 | 12, 232, 158, 304 | same, clear |

The installed Noto Sans Bold TTF had slightly wider text, right edges 159 and 215. It used the same shifts. Text stayed “Hold ATTACK to shoot the way you face; drag off it to aim. The aim stays while you dodge.” The computed style stayed 13 px, weight 800, white, 0 2px 0 shadow in 80% black, normal spacing and line height, opacity 1. The Noto contact stayed clear of the thumb controls and hero. [Press, candidate](tests/evidence/round5-independent/woffr5center.png) · [control](tests/evidence/round5-independent/woffc85center.png) · [measurements](tests/evidence/round5-independent/hint.json).

### OPEN · Painted hint missing from the layout calculation

Repeat the sequence with no web font response and default machine fontconfig. Chromium reported Roboto-Bold, 86 glyphs. On both builds the gray knob covers the white words. The element measures x 12–165.36, y 150–210. The four range rectangles have nonzero widths 152.39, 139.75, 124.77 and 98.45 px but **zero height** at y 162, 177, 192 and 207. The base covers x 30–142, y 130–242. The knob spans x 60–112, y 160–212. The transform remains empty on press and return. I also reproduced this in Chrome for Testing headless shell 131.0.6778.204. This is an environment-specific reproduction. It does not establish behavior on Android.

[Candidate press](tests/evidence/round5-independent/sysr5center.png) · [return](tests/evidence/round5-independent/sysr5back.png) · [85da3a9 press](tests/evidence/round5-independent/sysc85center.png).

[signKeep](https://github.com/Skuhm/Baird-Bash-Inc./blob/474f7d7/index.html#L36807-L36819) discards every line measuring at most 0.5 px high. Without a hint rectangle, hintStick returns before searching. hintBoxAt uses the same filter. The fonts scenario calls this “the hint is not shown” on all 29 system readings. The screenshots show why checking only text ranges can misidentify this failure. The hint-stick room check passed under these defaults, but its contact picker reported hint false and pressed (70,210) instead of (86,186). The sign audit can count a visible element while omitting its zero-height text from the collision checks. A regression control should establish positive geometry for visible text or use the rendered element bounds when ranges are unusable.

### OPEN · Crowded dial hub throws on a held drag

Use 568×320 with the installed Noto Sans Bold TTF. The old matrix emitted two page errors during contact 1, even though that contact's assertion passed. I then reproduced the exception independently on ordinary generated dial hubs and isolated a repeatable route in full WebGL.

1. Select Easy and the first Inspiration. Reset SEEN and bb_seen. Generate a route with `CampaignMap.forGame({runId:'test-contact-15',wins:0,secrets:m=>secPlan(m)})`, call `newRun(1,null,route)`, take the first pick until no pick remains, advance 245 steps and render. The gates are Utility Closet, Mothlight Hollow and Trap Vault. Wait for the hint fade.
2. Use origins (73,168), (74,159), (60,186), in that order. For each, press for 6 steps, drag by (+18,−10) for 9, drag from the original point by (+150,−70) for 40, return to origin for 10, release for 5. Render after each step. Between contacts reset x,z to 0,5.2, both velocities to zero and camInit to false, then render. These are setup aids.
3. At the third far drag (210,116), step 31, the hero is at (0.85766, 2.79446). No banner or menu. The pointer search exhausts both grids. The game throws `ReferenceError: dialStick is not defined` at [37160](https://github.com/Skuhm/Baird-Bash-Inc./blob/474f7d7/index.html#L37160), before it can finish placing the cues. The gate widths are 115, 146 and 96 px. The screenshot shows the Mothlight arrow immediately beside the Map hint, with a chip at its right. This is a render exception. I did not establish a permanent freeze.

[Captured frame](tests/evidence/round5-independent/dial.png) · [script and both traces](tests/evidence/round5-independent/dial.txt). The same dangling identifier occurs at 37060 on 85da3a9. This predates the current diff. I have kept it with the active-stick finding. A useful control should fail on a page exception even when later rectangles are clean.

### Matrix and controls

I compared the two longest strings and the original Barrage text using DejaVu Sans Bold and Liberation Sans Bold in the same room. These extra tests replaced the hint text in the DOM, used actual Chromium touch input and skipped the last GPU draw. At 480×320, 512×288, 568×320, 600×320 and 720×400 I used (86,186) → (210,147) → (86,216), then release. At 360×740 the y values were 500, 490 and 510. Before each press I saved the text, computed typography and geometry. I checked them against each frame, the HUD and hero, then checked restoration on release. Each face had 90 readings, 54 held. No candidate issue appeared in these samples. On 85da3a9, 34 held readings failed with DejaVu and 27 with Liberation. [Raw frames](tests/evidence/round5-independent/other-fonts.json).

| Chromium test | Candidate | 85da3a9 |
|---|---|---|
| t1-hint-fit exact | 6/6 | 4/6, press and return |
| fonts | 10/11 under machine defaults, 11/11 with Noto fontconfig | 1/11 under both configurations |
| grid | 14/14, seven sizes at 100% and 130% | Not rerun |
| walk | 12/12 across split runs | Not rerun |
| dials | 2/2, four held contacts, all three chip rectangles identical with the moved hint and with the hint hidden | Not rerun |
| t1-stick | Noto 232 readings, 230 held and moved clear. Default font failed with zero moved. | Not rerun |
| t1-hint-stick, accelerated | Noto 61/61 and default 61/61. The default room test used the fallback touch point. | Noto 60/61, 8 of 13 room readings bad at 568×320, plus two page errors |

The first full t1-hint-fit ended at 40 passes and two failures including a desktop screenshot timeout after 30 s. I completed desktop and dials separately with Noto and reran fonts with Noto. These split runs cover all 45 checks. On each touch viewport (320×568, 375×667, 390×844, 568×320, 844×390) the walk had 767 reads, 758 held with the hint displaced. Desktop 1280×800 used 491 reads with no stick. All reached eight waypoints, passed from three pads in view down to zero and back through one and two to three, sometimes reversing briefly. The separate continuous t1-stick path at 568×320 produced exactly 3→2→1→0→1→2→3.

The full t1-hint-stick attempts under load stopped on banner timeouts (Noto 9 passes, zero usable readings in the first room and then timeout, machine font and old Noto timed out before a pass). The accelerated matrix covered the initial dial crossroads, pad approaches, gates, Resume, service prompts and first room hints. The separate signs matrix included duplicate gates, secrets, timed-out and won Trap Vault rooms, and gate and door votes. Host/guest viewport pairs were 320×568 / 568×320, 375×667 / 844×390 and 390×844 / 1280×800. In the complete accelerated run the HUD, vote and network lines, controls, chips and hero cleared the sign checks during votes with held touch on the phones. Both clients entered the same stop and then room without desync in all three pairs.

**S-01 remains open and separate.** At 568×320, Noto 130%, with the stick released, the two longest hints ran to y 357 and y 334, seven readings each. Both builds exhibit it. An active-contact pass excludes this resting case.

## T1-06 · Refusal history

**CLOSED for the Round 4 loss of history.** I replayed the [Round 4 probe](BBI-Testing-1-Round-4-Retest.md) against the driver functions from each tree. Present three spots at (1,0), (2,0), (3,0) and a hero that stays at (0,0). Without a fault both keep k 0, 1, 2 with the same reason, “the Duel hero did not stay on the spot”. Throw “timeout at third placement” on the third L.atF. The control reports an empty array. Here the two earlier reasons survive and the last row has k 2, spot (3,0), h [4], far 99, stage “placement: the Duel hero moved to the spot in the shared simulation”, interrupted true and the exact error. All four probe variants returned kit, coverage and speed checks [true,false,false]. A missing pair cannot pass.

Driver controls 14/14 vs 7/14 using B_DUEL from 85da3a9. Fire-measure 85/85 and FM_RECORDS_ONLY 69/69. The reader is identical to the control. Controls include missing firing input, withholding, reload, enemy fire, matched movement, hitK exclusion and health sensitivity.

**Independent shot faults.** I ran the host, reversed guest and second solo call sites with the real shotRetry, faceOpen, guard and shotChecks and stubbed I/O. Supply (1,0) with headings [1,2,3] and (3,0) with [4,5,6]. Return one void observation with unknown step 101. On k 1 throw “settled read stopped” in the shot window. Each candidate retained the void row and an interrupted row with stage, error, (3,0) and heading 5. The control lost the history. None passed the held-shot assertion.

**OPEN diagnostic detail.** In the same three paths throw “pointer lost” instead from mouse.move after placement. The second spot has already been chosen and the hero moved. The candidate retains both tries, but the interrupted row contains only k 1, stage “placement: open floor and a clear heading”, interrupted true and the error. The second spot and heading are absent. The placement helper returns those fields only after mouse.move succeeds. This is distinct from erasing completed refusals. Record the chosen spot as soon as it is known if the log must support replay of a failed placement. [Executable probe and raw observations](tests/evidence/round5-independent/faults.txt).

### Campaign runs

The stock first attempt timed out at A-guest accepted. The following are separate local runs of the driver with a working transport. Each used two Chromium processes, a solo control for each measurement, A hosting first, B hosting with 60±20 ms outgoing lag next, then a lobby rematch under lag. Seeds 1022, 2046 and 3055. Test aids included matched open floor, synchronized medic during measurement, a sturdy solo hero, restarts for the kit and the repository pilot. All four runs passed 22/22 each. No page error or desync was reported in the twelve endings.

| Run | Transport and draw | Winning seats, first / reversed / rematch | Delayed sends | Host heading, start, tries, shots Duel/solo | Reversed guest heading, start, tries, shots Duel/solo |
|---|---|---|---|---|---|
| webDuel | WebRTC, full WebGL | 1/0/1 | 1091/1046 | 9, (1.7,9.45), 0, 3/3 | 2, (−4.3,−10.05), 0, 3/3 |
| match1 | MQTT, final draw skipped | 1/1/0 | 856/1104 | 9, (−0.3,9.95), 0, 4/3 | 1, (−4.3,−9.55), 0→24, 3/3 |
| match2 | WebRTC, final draw skipped | 1/1/1 | 2678/2971 | 10, (1.2,9.95), 0→26→52→78, 4/3 | 11, (2.2,9.95), 0, 4/3 |
| match3 | WebRTC, final draw skipped | 1/1/0 | 2207/2151 | 4, (−4.3,−8.55), 0, 4/4 | 11, (2.2,9.95), 0, 4/4 |

I checked the [campaign result records](tests/evidence/round5-independent/campaign.json) including attempts, both screens and lag counters. Every shot window used one try, with no unknown, unconfirmed or unasked fire. Each accepted pair matched for 30 steps, ratio 0.908 on both sides. In match1 the guest's first window failed elapsed simulation time at frame 29. Match2 host k 0 had interference, k 26 a different start, obstruction and interference, k 52 a different start and interference. The next matching windows passed. For match1–3 I also logged frames before summarization and independently checked the starts, floor sequence, heading, consecutive frames, elapsed time, progress, interference, kit, contacts and firing events. Maximum accepted start separation rounded to 0.000007. All twelve ratios rounded to 0.90834. Shot counts establish confirmed fire only.

## Network and settlement

**CLOSED for the configuration error.** I searched tests with git grep. Production test scenarios no longer call setLink with one argument. Intentional negative controls, historical logs and comments remain. Calling `setLink({lat:40,jitter:8,loss:0.1})` on a fresh lab throws and leaves no key. The old lab stores `[object Object]|` and leaves host/guest at 40±8 with zero loss. Net-config 39/39 vs 0/2 with B_NETLAB pointing to the control.

The [independent settlement JSON](tests/evidence/round5-independent/settlement.json) passed a second read checking eight rooms, 48 different match IDs per room, both winners, records, unchanged shard balances, the finished client's send counter, and the room profiles. The suite passed **400/400**, comprising 384 matches and 16 room checks. No room recorded an unconfigured link.

| One-way profile | Host | Sent | Lost | Rate | Drawn ms, min–max |
|---|---|---:|---:|---:|---|
| minimum | A | 5994 | 0 | 0 | 1–1 |
| minimum | B | 4707 | 0 | 0 | 1–1 |
| 60±12, 2% | A | 4622 | 104 | 2.25% | 48.014–71.998 |
| 60±12, 2% | B | 5638 | 120 | 2.13% | 48.005–71.997 |
| 80±60 | A | 3955 | 0 | 0 | 20.002–139.995 |
| 80±60 | B | 5493 | 0 | 0 | 20.015–139.988 |
| 40±8, 10% | A | 5296 | 508 | 9.59% | 32.003–47.998 |
| 40±8, 10% | B | 5538 | 544 | 9.82% | 32.003–47.995 |

There were 64 host wins and 64 guest wins by single elimination, 64 simultaneous draws, 80 other same-block draws and 112 across-block wins for the later knockout (32 host, 80 guest). All offsets 0–7 were covered. The 376 rematches used the lobby. No extra finish input, desync or incorrect result was recorded. The four-step decision code is unchanged.

**OPEN diagnostic limitation if configured late.** In a clean process call `await N.probeLink('A','B',8,false)` before configuring the pair, where N is tests/net-lab.cjs. I got `unconfigured() = ['A|B']` and 8 sends at 33.292–46.728 ms. Then call `N.useProfile(['A','B'],{lat:1,jitter:0,loss:0},'late').report()` without sending anything else. It returned ok true and unconfigured [] for those same eight sends. The helper checks current membership, so it cannot prove that configuration preceded every send. Track the link state at send time for that guarantee. The settlement driver installs each profile before opening its room and independently checks the delay extrema. The old lab lacks these reporting methods.

## Harness and diagnostics

[Network controls and paths](tests/evidence/round5-independent/network.txt) · [Regression logs and retries](tests/evidence/round5-independent/regression.txt)

- **Direct and relay paths verified locally.** I counted 21 player records in six rooms (2, 3, 4, 4, 4, 4). Each host reported all its guests, each guest its host. That gives 30 active endpoint entries for 15 distinct host–guest links per run. All entries were direct in one run and relay in the other. The guest relay flags agreed. These totals describe a host-centered topology. The old relay assertion failed on the host at line 126 of the supplied control, false vs true.
- **Environment matters.** With only loopback, unmodified direct setup did not connect the first guest. For direct tests I used scratch copies configured with local STUN at 127.0.0.1 port 3487 and Chromium's `--allow-loopback-in-peer-connection`. Relay used the unmodified test with RELAY=1 and the mqtt 5.17.0 bundle, no ICE candidates, PeerServer and a local broker. Both paths completed with WebGL draws enabled. Initial default-font joins left the PIN empty. Noto resolved that symptom. Several attempts including two relay controls failed at the six-second page load deadline under load. One slow direct diagnostic was interrupted after the trio. The later full runs kept the original deadlines.
- **Reliable ordering verified.** With no viable ICE path the unmodified net-shim runs on both trees reported open false. With the same local connection setup on both, the reliable lane delivered all 1,500 sends at each of 60±20 and 80±60 ms with zero out of order. The 85da3a9 lab delivered all but reordered 230 and 253 respectively. The fast lane still reordered traffic as expected.
- **Co-op vote fixture verified.** coop-charms and coop-duos passed without preloads. On the old tree coop-duos stopped at SIGN_RG.getClientRects in voteSpot. Old coop-charms passed twice before taking the failing path. The conditional empty rectangle list in jsdom permits nonvisual tests to run. It provides no evidence of clearance.
- **A8 verified.** Two SECTIONS=A8 runs and the full audit3-defects run passed. The fixed a8-route-0 provided nextShop, laterShop, noShop and closet. The old unseeded comparison also passed once. That sample cannot establish repeatability.
- **Diagnostics reviewed.** duel.cjs now collects the clients' frame, confirmation, result, health, titles and link state in the exception handler. It does not collect failState on every failed assertion. mw-lab and sample-gate include the wait or sampling context, including bounds and known inputs, without relaxing the checks. rejoin-browser now waits for every player's Inspiration and cleared cards, within the polling limit. Both opening builds were present even in my slower run.

### Additional test failures

**Duel health attribution.** The first jsdom duel ended with the correct results and identical transfers but one failed A3-10 health explanation. On both clients P1 left at 12109 and arrived at 12110 with 53 HP, shock 1, remaining time 1.0666666666666735, pulse in 0.0666666666666671 and carried damage 1.5. At 12180 HP was 47. The test recognized two pulses and flagged −2 at 12174. I replayed these values through pvpStatusTick at 60 Hz on both builds. HP went 53→51 at 12114, 51→49 at 12144 and 49→47 at 12174. On the last pulse tickAway deals damage and clears shockTick to zero in the same step. The test requires the timer to increase, so it misses this legitimate final pulse. This reproduces a reader limitation. The matching health at transfer, later damage and both results give no reason to reopen Audit 3.

**Co-op Workshop rollback fixture.** The stock coop-workshop test failed repeatedly on both builds. Its F hook grants a win on a moving guest. It tries to release the stick by polling for F−4. In a traced run release for F=663 actually happened at guest frame 664, known 667. Both clients saw magnitude 1 at the trigger, both won and both gained five. This explains the five failed checks including the later totals 30 vs 25 and 56 vs 51. It does not demonstrate duplicate credit. The hook runs before the current input decode. Releasing when known reached F still missed the setup. In a scratch diagnostic I made the input getter return zero from known ≥ F−2. At F=653 the host predicted 1, the guest saw 0, the host rolled back once and saw 0 on replay. The unchanged checks then passed. This diagnostic cannot turn the stock run green.

## Regression results

A retry appears separately from the attempt that made it necessary. An exit code of zero in [the logs](tests/evidence/round5-independent/regression.txt) describes that invocation only. The control runs deliberately exercise earlier failures.

| Coverage | Observed result |
|---|---|
| Results and rollback | duel-settle 16/16 including the three deterministic rows, result-sync and duel-fallback passed, duel-transfer 11/11, battle-equiv 7/7, sample-controls 43/43, coop-sampler 8/8 |
| Chromium multiplayer | duel-browser 35/35 including the play-event check and modes-browser 44/44, both accelerated. rejoin-browser 15/17 with full draws and 17/17 accelerated |
| Multiplayer and profile settings | arena 48/48 on the first attempt, possession 29/29, group-online 22/22, group-modes 108/108, invasions 66/66, pvp-credit 6/6, pvp-settings 28/28, authority 5/5, net-stress all 22 scenarios, online-bots, coop-bots and join-diag passed, reconnect 6/6, coop-rejoin 31/31 |
| Services and rewards | coop-services 68/68, coop-services-online 24/25 then 25/25, door-votes-online 19/19, Workshop 86/86, economy-p1 5/5. The separate coop-workshop fixture remains unreliable |
| UI and closed findings | t1-hud 13/13, t1-ui 61/61 full WebGL on retry, signs 102/105 full WebGL and 105/105 accelerated. audit3-defects 46/46, audit3-final 74/74, audit2-cases passed |
| Saves and progression | lifecycle-sweep 87/87 with 12 notes including prior losses in the old fixtures. recovery-sweep 19/19, recovery-defects 11/11, recovery-combat 13/13, validation-defects 16/16. durable-p09 7/7, durable-rewards 9/9, profile-merge 13/13, progression 46/46, map, map-debt, map-progression, run-resume and persistence passed. save-guard-browser 6/6 each for blank and slow on lighter retries |
| Modules | `node --test *.test.cjs` 163/163, pvp-test.cjs passed |

### Retries and gaps

- Full signs first failed three checks on the 320×568 host and 568×320 guest. The host and guest had three unheld readings of each vote. During the subsequent sequential held reads the guest reached the Wager screen on the third gate reading. The door sample lost both exit labels just before it reported no exits. Both votes resolved consistently. The co-op-only retry scored 21/27, catching similar transitions on the first two viewport pairs, with Wager on the guest's first held reading and the next vault room already open during the door check.
- To separate screen transitions from actual overlaps I read both clients concurrently in a scratch copy, keeping the same waits, three ordinary and three held readings per phone, and all existing checks. I additionally required a vote on every reading and inspected the text. These full-WebGL paired samples passed 9/9 then 18/18. All 66 readings showed VOTE with 3–8 seconds left, including all 30 held samples. Both clients agreed on the next stop and room each time. The paired procedure and per-screen records are in the regression log.
- The room-only Noto retry passed five sizes. 844×390 gave no reading before the 15 s hint deadline. That size passed alone with all 12 held readings. The initial t1-ui run timed out entering the next vault room after 29 passes. An accelerated attempt without the local connection setup had 53/55, missing the guest link. With local connectivity it passed 61/61 accelerated and again with WebGL.
- rejoin-browser had both Inspirations and zero desync or drops. Two progress checks failed during the two-second sample, guest 909→933 on reload and host 548→572 on cut9. The accelerated retry met the same thresholds. I did not observe the old skipped pick.
- The co-op service failure had both clients at gold [4,4] before the friendly mimic and [5,13] afterwards, against [4,12] expected. The unaltered retry passed. The source of the common extra gold was not established. In save-guard-browser both destinations twice encountered the Save now interaction timeout and then a navigation deadline. Both clean reruns passed without deadline changes.
- The first duel.cjs completed 39/40 checks, missing the expiry tick described above. On the second run the health comparison passed. The second guest died in Mothlight Hollow before buying the Bounty Notice. The test timed out waiting for the invasion. Both sides reported seat 0 winning at 11018, fin true, complementary result titles and desync 0. This independently exercised the new exception diagnostics. A third run completed both Duels with 39/40 again. Replaying the shock from arrival at 11341 reproduced HP 73→70→67→64. The test missed the final −3 at 11428, precisely when the timer went to zero. There was no fully green jsdom duel invocation.
- In the first default matches run (ffa3) P2 died at step 10742 with no tickets. The pilot had 91 gold but never made the expected purchase. The Eviction wait timed out, with all three clients recording zero desync. That run did not exercise Eviction. The unmodified retry passed all 19 checks, including Eviction and agreement across clients.

## Reproduction and limits

I read the two reports in order and used separate checkouts. Counts here come from fresh runs. The regression log contains selected output and exit codes. The recovery sweep summary survived a duplicate invocation that temporarily reused its log path. I stopped the duplicate and used only the original completed sweep. For the command list see [Reproduction commands](BBI-Testing-1-Round-5-Fixes.md#reproduction-commands). To isolate the critical cases from the full runs, use the pinned checkout and dependency paths described there.

```sh
mkdir -p /tmp/c85
git archive 85da3a9 index.html tests | tar -x -C /tmp/c85
ONLY=exact,fonts node tests/rt/t1-hint-fit.cjs /tmp/contact
ONLY=exact BUILD=/tmp/c85/index.html node tests/rt/t1-hint-fit.cjs /tmp/contact-old
ONLY=fonts BUILD=/tmp/c85/index.html node tests/rt/t1-hint-fit.cjs /tmp/fonts-old
FONTCONFIG_FILE="$NOTO" node tests/rt/t1-hint-stick.cjs /tmp/held
env -u FONTCONFIG_FILE node tests/rt/t1-stick.cjs
B_DUEL=/tmp/c85/tests/rt/b-duel.cjs node tests/b-duel-tries.cjs
B_NETLAB=/tmp/c85/tests/net-lab.cjs node tests/net-config.cjs
EVIDENCE=/tmp/settlement.json node tests/duel-settle-online.cjs
RELAY=1 MQTT_PATH="$MQTT" node tests/online.cjs
RELAY=1 MQTT_PATH="$MQTT" node tests/evidence/round5-2026-12-21/repro/online-85da3a9-relayctl.cjs
LAB=/tmp/c85/tests/rt/lab.cjs node tests/rt/net-shim.cjs
```

Node 22.24.0, Playwright 1.49.1, jsdom 26.1, peer 1.0.2, PeerJS 1.5.5, bundled Three r128, Fontsource Noto Sans and Rubik, aedes 0.51.3, websocket-stream 5.5.2 and mqtt 5.17.0. NOTO selects fontconfig mapping system-ui and sans-serif to Noto Sans. MQTT is dist/mqtt.min.js. Chromium 131.0.6778.0 headless with SwiftShader, with a second check in Chrome for Testing 131.0.6778.204. Desktop reruns also used one raster thread with GPU compositing disabled, WebGL still active. “Accelerated” denotes a scratch copy omitting the last renderer draw while running game logic, camera projection and DOM layout. I use these runs for behavior and geometry only.

The jsdom network simulates delay and loss. The Chromium clients used local signaling on one machine. The tests use fixed routes or restarts, controlled steps, repositioning, sturdy heroes, clock advances and relic placement. They do not establish natural completion rates. No physical phone, other browser engine, actual device font installation, separate networks or public PeerJS, TURN or MQTT service was tested. The Pages comparison covers the response fetched here, with no independent deployment history check.

This retest adds documentation and evidence only. It changes no gameplay, tests, historical record or owner decision. D01–D22 remain open, D20 remains deferred and Audit 3 stays closed.
