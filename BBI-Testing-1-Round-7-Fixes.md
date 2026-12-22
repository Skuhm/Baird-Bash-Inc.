# BBI · Testing 1 · Round 7 fixes

**22 December 2026** · Base [0d758f7](https://github.com/Skuhm/Baird-Bash-Inc./commit/0d758f75dc7da37e9fd750942e57ebdf317dbf1d) (the Round 6 independent retest) · Tested implementation of that retest [94a81ed](https://github.com/Skuhm/Baird-Bash-Inc./commit/94a81ed) · Primary negative control [474f7d7](https://github.com/Skuhm/Baird-Bash-Inc./commit/474f7d7) · Implementation [29b871c](https://github.com/Skuhm/Baird-Bash-Inc./commit/29b871cac64fecc85cc4c16ac7d728b854e64d94) · [Round 6 retest](BBI-Testing-1-Round-6-Retest.md) · [Round 6 fixes](BBI-Testing-1-Round-6-Fixes.md) · Raw evidence [tests/evidence/round7-2026-12-22/](tests/evidence/round7-2026-12-22/)

This is the implementer's record. It does not certify closure. **Testing 1 stays open** until the independent retest says otherwise.

| Priority | Cause | Change | Deciding check here | Control |
|---|---|---|---|---|
| 1 · R&D desync | **Game.** Five records (`svc`, `rl`, `mys`, `mysPf`, `pfRun`) were created the first time anything read them, also when a screen or the test read them between steps. That wrote shared state on one phone only. The link break only revealed it | index.html: in a shared run those reads return the same empty record but keep it only inside the game step (`recKeep`) | tests/rnd-break.cjs: every scenario passes, 27 of 27 with the Round 6 test's own reader | 474f7d7: 7 of 27 fail with that reader. Its pause map alone puts a co-op run out of sync |
| 2 · gold validation | **Test.** The reader accepted any gain beside one fewer foe and never compared steps between clients | tests/gold-ledger.cjs records every reward source inside the step. A separate reader works out each amount and recipient | tests/gold-controls.cjs 38/38, 42/42 with a live record | Both counterexamples are rejected. The Round 6 reader, kept in the file, accepts both |
| 3 · encounter fixture | **Test.** The fixed draw [0.5, 0.5] lands on cut-away floor and props in some Rooms | tests/encounter-place.cjs keeps n26, n55 and n58 as controls. The payout test finds a spot open on both clients first | 34/34 | 474f7d7: 34/34, the same counts. Placement rules unchanged |
| 4 · font validation | **Test.** The gate checked a request for the font, not the face and size drawn | tests/rt/font-gate.cjs: face, served or machine, measured metrics, painted pixels, contact and flat lines, all required before a case counts | t1-hint-fit controls 7/7, exact and fonts 17/17, flat 89/89, grid 14/14, dials 2/2, walk six sizes | The blocked Noto Sans 130 % case that passed 3/3 is now refused: Roboto-Bold (system), 0.94x wide, 0.86x tall |
| 5 · reliability | **Test.** Pilots ran past door pads, waits were in wall-clock time, clicks had fixed limits shorter than a few drawn frames | see Priority 5 | Teams, Teams shared, PvPvE, Resume and Save now complete | The old click drivers fail under the same slow frames. The old gate steer walks through a gate in tests/gate-walk.cjs |
| S-01 | Owner decision | none | not counted | |

| index.html at 29b871c | Value |
|---|---|
| Git blob | `363dfc6468089549dbcf3f8bcefa414178774f19` |
| SHA-256 | `785e4439fddae93729cf279f042a8a46b330c039771c137a184492644db64c20` |
| Size | 2,568,365 bytes |

**Commits.** [27dda15](https://github.com/Skuhm/Baird-Bash-Inc./commit/27dda15) holds the game change and its test. [29b871c](https://github.com/Skuhm/Baird-Bash-Inc./commit/29b871cac64fecc85cc4c16ac7d728b854e64d94) holds the test repairs only and leaves index.html as it is. Both were pushed to main on 22 December 2026 (0d758f7..29b871c). This record and its evidence follow in a later commit.

**Deployment.** GitHub's contents API gives index.html on main as blob `363dfc6468089549dbcf3f8bcefa414178774f19`, 2,568,365 bytes. The "pages build and deployment" run 51187335123 for 29b871c completed with success at 22:33:37 UTC. The served page's bytes are **NOT VERIFIED**: this machine's network refuses skuhm.github.io (HTTP 403 from the proxy), and I did not go around it.

## Priority 1 · The R&D desync

### Reproduction

`ONLY=rnd node tests/coop-services-online.cjs` on 0d758f7: one of three runs failed, `desync: 2` on both clients, neither dropped, the operation applied once (`logs/p1/base-rnd*.log`). With the whole hashed state kept at every fingerprint step on both clients, two of nine runs differed, first at step 480 or 600 (`logs/p1/csd*.log`).

### First divergent state

Step **480**, before the friend confirms and before the link is cut: `g.ps[1].B.rl.v = 1` exists on one client and not on the other. Nothing else differs. The break, the inputs and the reconciliation are not the cause.

### Root cause

`rl()` made a hero's R&D record on first read (`if (!g.rl ...) g.rl = normalize(...)`). `svc()`, `mys()`, `mysProf()` and `pfRun()` did the same. The test's `recs()` read both heroes' records between steps during the Break Room section, on both clients. The next rollback on one client loaded a save taken before the read and so removed the record there only. The fingerprints then differed until the R&D operation made the record inside the step on both, which is why the builds agreed at the end. The fingerprint of step 480 or 600 is compared after the Break Room section has made its own check, so the count showed up in the R&D section, after the cut. Whether a run failed depended on whether a rollback crossed the read.

**Players could hit this without any link break.** In a co-op Map run, a friend who opens the pause map makes the same record on their phone alone (`fillPause`, `mapDraw`, `mapLook`, `loungeOpen`, `rlOf`, `rl`). On 474f7d7 and 94a81ed the status line then reads "out of sync" on both phones, first difference at the next fingerprint step, with no cut (`logs/p1/pause1-474.log`). The host's own pause map does not do it.

### Repair (index.html, 13 lines added, 5 removed)

| Where | Change |
|---|---|
| `recKeep()`, new, before `svc()` | True except when a shared run is on and no game step is running |
| `svc()`, `rl()`, `mys()`, the shared branch of `mysProf()`, `pfRun()` | A read returns the existing record, or the same normalized empty one as before. It is stored only when `recKeep()` allows it |

No R&D cost, option, rule, timing or screen changed. Solo runs behave as before. Fingerprints, their interval, their comparison and the "out of sync" line are untouched.

### Checks

tests/rnd-break.cjs, two whole clients, simulated network. It also watches for any write to shared state between steps.

| Scenario | This build |
|---|---|
| reported (cut at the confirm, 2 s), before (already down), late (cut 150 ms after) | 27/27 |
| repeat (four cuts), host (the host operates), both (both operate) | 27/27 |
| lag (120 ± 60 ms, 5 % loss, 3 s cut), reversed (the other label hosts) | 18/18 |
| pausemap (friend looks at the pause map, then operates across a cut), control | 14/14 |
| screens (every service screen and pause map on both phones) | 3/3 |
| **control**: one phone's state changed inside a step | detected on both clients: detection works |

| `OLD_READER=1` (the Round 6 test's reads) | Result |
|---|---|
| This build | 27/27 and 27/27 |
| 474f7d7 | **7 of 27 fail**: reported, before, repeat and host differ |
| 94a81ed | **7 and 9 of 27 fail** |

Without that reader, 474f7d7 fails 6 of 17 and 94a81ed 7 of 17 (pausemap and screens). The detection control passes on both.

The test's own `recs()` in tests/coop-services-online.cjs now reads without writing, on any build.

## Priority 2 · Gold validation

The Round 6 reader compared wallet changes with the number of standing foes. One fewer foe excused any gain, and the clients' steps were not compared.

tests/gold-ledger.cjs splits this in two. A recorder that changes nothing keeps, for each game step, every wallet and standing foe at the start and every reward source as it runs, with the facts its amount depends on. A reader in plain Node, with its own copy of the reward rules, then requires all of:

1. Every step present once and in order, each starting with the gold the last one ended with.
2. Every source real (a foe that stood at the start of the step and fell in it, once; the encounter turning done with that hero in reach; a coin taken; a Room won), with the exact amount and recipients.
3. Every wallet change equal to the sum of its step's sources.
4. The same sources, amounts, recipients and wallets at the same step on both clients.

| tests/gold-controls.cjs | Result |
|---|---|
| Fabricated [1004, 12] when one foe disappears | rejected |
| The same payout 50 steps apart on the two clients | rejected |
| Other forgeries (wrong amount, wrong recipient, missing or repeated source, missing step and more) | rejected |
| [4,4] to [5,13] as traced: the mimic's gift at 753, a foe's gold at 854 | accepted |
| Gift and kill in one step, two kills in one step, a reward long after the gift, a foe worth nothing, elite in a rich Room, coin, Room prize with interest, a fallen friend with no share | accepted |
| Total | **38/38**, and **42/42** with `LIVE=` a record from a real run |

The live test earns a gift, a kill in the same step and a kill about 140 steps later. In run n26 these are 8 gold at step 864, 2 each at 864 and 2 each at 1004. It passed 8/8 in nine runs, including n26, n55, n58 and one on 474f7d7.

## Priority 3 · Encounter placement

tests/encounter-place.cjs, two clients, fixed run IDs. The fixed draw [0.5, 0.5] must keep failing and the center must keep working.

| Run | Tries | Cut-away floor | Props | Center [0,0] |
|---|---|---|---|---|
| n26 | 109, all refused | 81 | 28 | placed at the first try |
| n55 | 109, all refused | 101 | 8 | placed at the first try |
| n58 | 109, all refused | 81 | 28 | placed at the first try |
| n18 (positive control) | the draw places | | | |

**34/34 on this build and on 474f7d7.** The payout test now searches for a spot that is open on both clients and requires placement there at the first try. `SID=26` (or 55, 58) forces that run. No game placement rule changed.

## Priority 4 · Font validation

With the served font blocked, Chromium drew the Noto Sans 130 % case in the machine's Roboto Bold, and the old gate only asked whether the page had requested the font.

tests/rt/font-gate.cjs reads the face Chromium reports for the words (`CSS.getPlatformFontsForNode`), whether it was served or the machine's, and the measured width and height of a test line at ten times the size against the wanted face and scale. A case counts only when all of these hold, along with painted pixels, a real contact and, for flat cases, lines reported with no height. All t1-hint-fit scenarios use it. For whole suites (tests/rt/lab.cjs, t1-stick), `FONT_WANT=<pattern>` requires that face.

| Negative control (`ONLY=controls`) | Refused because |
|---|---|
| Unavailable: served font blocked, machine draws Roboto Bold (the retest's case) | Roboto-Bold (system), 0.94x wide, 0.86x tall |
| Unavailable: served font missing, machine default | Inter-ExtraBold (system), 1.03x, 0.89x |
| Wrong: Roboto Bold served in its place | Roboto-Bold (served), 1.22x, 1.12x |
| Metrics: Noto Sans without the 130 % | 1.00x, 1.00x |
| Missing pixels | the words are painted nowhere |
| Missing contact | the press shows no stick |
| Missing flat range | 9 of 9 lines reported with a height |

The Round 6 gate accepted four of these seven. t1-stick with `FONT_WANT=^NotoSans` on a machine that draws Inter fails, naming Inter. With Noto and with Roboto (flat ranges on) it passes: 232 readings, 3>2>1>0>1>2>3, clear in 230 held.

tests/rt/paint.cjs now takes three pictures and leaves out pixels that change by themselves. A moving pixel beside the words is the likely cause of the retest's single 720×400 Liberation Sans reading of [12,132,228,197]. That is an inference: I did not reproduce that reading.

## Priority 5 · Reliability and coverage

### Teams, Teams shared, PvPvE and Duel shopping

Two causes, both in the test pilot (tests/mw-lab.cjs).

1. **The pilots ran back and forth past the door pad.** A shared run's door needs its heroes on the pad (0.55 across) for 0.6 s. All clients and pilots share one thread, so on a busy machine the hero walks up to 1.8 units between two decisions at full stick. The trace shows PvPvE's three heroes crossing one pad for more than 20 s with votes going on and off (`logs/p5/trace-pvpve.log`). The vote rule works: when they stood still, it closed.
2. **The limits were wall-clock time.** The retest's Teams shared run made 11,296 steps in 900 s, 188 s of play, and was cut off in the middle of its first zone.

Repairs, all in tests: the pilot measures its way between two decisions and eases the stick off within twice that of a pad or mat. `untilPlay` gives long waits the same length in confirmed match steps, and still fails on a match that stops or on six times the wall-clock length. PvPvE's three pilots are guarded until the second room. After that P2, whose fall is checked, has no guard, while P1 and P3 keep one until the sample after that fall, and none has one for the final draw. Teams shared now waits for the loan to cross the network before reading it on P3's phone. Votes, prices, rewards and results are checked as before.

| Match (simulated network, one or two at a time) | Runs on this build |
|---|---|
| Teams | 13/13, 13/13 |
| Teams shared | 12 of 13, stop, 12 of 13, then **13/13** after the repairs below |
| PvPvE | 9/9, stop, 9/9, **9/9** |
| 3-way | 19/19 |
| Final confrontation | 8/8 |
| Duel | **40/40** in three runs |
| Co-op in two browsers (tests/modes-browser.cjs) | 8 of 10, then **10/10** |

The stops were traced one by one:

- **Teams shared 1:** P3's phone was read before P1's loan had crossed the network. It now waits up to 10 s.
- **Teams shared 2:** the Room's foes felled P2 and P4 during P3's visit, and the match rightly ended. All four are guarded until P3 is home. Nothing in that part checks a fall.
- **Teams shared 3:** six wall-clock seconds held 3.9 s of play. The visit now lasts 360 steps.
- **PvPvE 2:** the Room's foes felled P3 before P2. P1 and P3 are guarded until the sample after P2's fall. P2 is not.
- **Co-op browsers:** two fixed minutes held one Room of play. Play is now counted in match steps (7,506 steps in 310 s in the passing run).

### Desktop gate walk (Trap Vault and its Wager)

tests/rt/t1-hint-stick.cjs steers once per reading. At 1280×800 in software drawing the hero covers up to 1.9 units between two decisions, more than the 1.6 it must stop short of the gate. A full stick can therefore carry it through the gate, which is how Trap Vault opened. The steer now eases off the same way, any step past the line short of the gate is recorded as a fault, and each reading requires the hero to be standing in the crossroads near the mark.

**tests/gate-walk.cjs** (simulated, no drawing) fixes the number of game steps between two decisions. The old steer walks through a gate at 28, 36, 50, 75 and 90 steps a decision, and stops short at 1 to 4. The eased steer never leaves the crossroads at any gap from 1 to 90 and still arrives. Same result with 474f7d7's game: the game did nothing wrong.

In full WebGL at 1280×800 the walk stops 0.04 to 0.21 from each mark, also with every frame held to 300 and 400 ms. The old driver did not enter a gate in my own browser runs. It failed once at 300 ms frames, on a gate reading. The step-by-step control is the reproduction.

**The stricter check found a pass that meant nothing.** At 320×568, 375×667, 390×844 and 568×320 the walk to the right-hand gate had ended at the shop's mat, 6.6 away, and the old reading still passed. The walk now goes up the aisle first and reaches all three gates. Reruns: 11/11, 11/11, 11/11 and 9/9.

### Resume and Save now

Playwright clicks only after it has seen the button in the same place on two drawn frames, scrolled to it and checked what is on top. The retest's messages end at "waiting for element to be stable", with the button drawn, enabled and on top. At half a second a frame that takes about 4 s, so fixed limits of 1.2 s and 5 s ran out. One Save now failure had a second cause: the click that opens the Workshop had failed and the test had thrown that failure away, so the button had no box.

tests/frame-time.cjs measures the page's frame time and gives a click the longer of its old limit and 20 frames. The button must still be drawn, still, on top and enabled, and must still be clicked by the browser. The Workshop's opening click is now checked too.

| Same slow frames, same build | Old driver | New driver |
|---|---|---|
| audit3-browser, frames of 500 ms | **5/7**, Resume at both sizes, as in the retest | **7/7**, ready after 3.8 s and 3.4 s |
| save-guard-browser, frames of 1.5 s, DEST=blank | **5/6**, "waiting for element to be stable", the retest's message | **6/6** |
| Ordinary speed | | 7/7, 6/6 blank, 6/6 slow destination |

tests/click-controls.cjs, 12/12: with 500 ms frames the old 1.2 s limit gives up on a good button and the new limit clicks it once. A hidden, disabled, covered or moving button is refused under both.

With the processor slowed 10 to 12 times, two runs stopped at the 30 s page load (one new driver, one old). That is recorded as a machine limit, not a pass.

### Possession

One run failed because the hero's pilot had cleared the room before the test read the spirits' foes. The readings and the blow now wait for a spirit that holds a foe. Three reruns: 29/29 each.

## Regression and coverage

"Simulated network" is jsdom over tests/net-lab.cjs. "Full WebGL" is real Chromium with every draw kept, through SwiftShader. No accelerated or draw-skipping renderer was used in this round.

| Area | Result |
|---|---|
| Signs and paired co-op votes, **full WebGL**, six sizes (tests/rt/t1-signs.cjs) | **41/41** at 320×568 with all three co-op pairs, and 14/14 at each of the other five sizes. The Round 6 retest stopped after 13 |
| Same, Noto Sans and Roboto with flat ranges, face proven | Noto 28/28 at 320×568 and 844×390. Roboto with flat ranges 29/29 at 390×844 and 568×320 |
| UI and TIME UP, **full WebGL** (t1-ui) | **62/62**. Noto Sans: 63/63 with the face proven |
| Held contact, **full WebGL**, six sizes (t1-hint-stick) | 11/11 at 320×568, 375×667 and 390×844, 9/9 (dials, gates, resume) at 568×320 after 10/11 on the full set, 11/11 at 844×390, 12/12 at 1280×800. Roboto with flat ranges 23/23 portrait and 23/23 landscape. Noto 22/22 |
| Continuous walk, **full WebGL**, six sizes (t1-hint-fit walk) | **12/12**: 8 of 8 points at every size, landscape and desktop included |
| Dial hubs, **full WebGL** | exact route and long names 8/8, ten generated hubs at each of 568×320, 844×390 and 320×568: 6/6, 6,300 steps, no exception |
| Undefined names (t1-undef) | 3/3. 474f7d7 fails on `dialStick` |
| Browser multiplayer, **full WebGL**, local signaling, real WebRTC | modes: co-op 10/10, FFA, PvPvE and Teams 20/20, Possession and Arena 14/14. duel-browser 35/35, rejoin 17/17, b-duel 22/22, workshop pass, net-shim 2/2 |
| Transport in real browsers (tests/online.cjs) | direct: all six modes. Local relay: all six modes on the rerun |
| Multiplayer, simulated network | coop-services-online 27/27 twice, coop-rejoin 31/31, coop-bots, coop-charms and coop-duos pass, coop-sampler 8/8, coop-workshop pass, duel-fallback, duel-transfer 11/11, door-votes-online 19/19, group-online 22/22, join-diag, online-bots, reconnect 6/6, **result-sync 13/13**, **arena 48/48** |
| Settlement | duel-settle 16/16, duel-settle-online 400/400 in two halves |
| Lifecycle and recovery | lifecycle D and E 59/59, A, B, C, F and G 40/40. recovery-sweep 19/19 with its 75b19cd fixture, recovery-combat 13/13, recovery-defects 11/11 |
| Audits and saves | audit3-defects 46/46, audit3-final 74/74, audit2-cases 33/33, validation-defects 16/16, review-defects 23/23, reaudit-defects 29/29, followup-defects 26/26, durable-rewards 9/9, durable-p09 7/7, profile-merge 13/13, run-resume 21/21, persistence, progression, map-progression |
| Network lab | net-config 49/49, net-stress all scenarios, net-load and net-probe pass |
| Rules and content | node modules 163/163, group-modes 108/108, invasions 66/66, door-votes 60/60, coop-services 68/68, stops 99/99, fire-measure 85/85 and 69/69, b-duel-tries 30/30, duel-attr 17/17, piece-activation 53/53, sample-controls 43/43, pvp-settings 28/28, HUD 13/13, and map, services, mystery, personnel, secrets, R&D and Lounge, risk, revision, economy, duos, charm-balance, battle-equiv, pvp-test and the rest all pass |
| Rivals and metrics | rival-hits, rival-paths 9/9, rival-sweep 119 pieces and rival-effects pass, metrics 0 page errors |

This completes the scenarios the Round 6 retest listed as unfinished: the landscape and desktop walk, the last dials check, the desktop gates, full-WebGL names and two-size hubs, paired votes and UI, lifecycle D and E, recovery-sweep, arena and result-sync.

## Failures and retries

Every log is kept, with two exceptions of mine: the first failed runs of t1-hint-fit `fonts` (13 of 17) and of encounter-place (3 checks failed) were overwritten by their reruns, so those two totals come from my notes.

| Run | Result | Cause |
|---|---|---|
| base-rnd (0d758f7), 1 of 3; csd traces, 2 of 9 | desync 1 to 2 | the Priority 1 defect, reproduced |
| t1-hint-fit fonts 13/17 and flat 17/61, first runs | failed | my new gate rounded text sizes at 13 px. It now measures at ten times the size: 17/17, 89/89 |
| encounter-place, first run | 3 checks failed | my center control tried a spot already taken by the first encounter. Fixed: 34/34 |
| t1-stick, first three runs (w4b) | failed "no words" | my face reader asked only the page body. Fixed: Noto and Roboto pass, the wrong font fails as it should |
| t1-hint-stick gates, first new driver (w5d, 2 runs) | crash in its own note line | fixed, rerun |
| gate walks with 600 and 400 ms frames (w5e, w5f, 6 runs, old and new) | stopped at the arrival banner | a fixed 15 s wait for a banner on the game's clock. The wait now scales with the frame time: 4 of 4 reruns passed |
| undef, first run | could not run | ESLint was not on the path. Rerun 3/3. 474f7d7 2/3 (`dialStick`), 94a81ed 3/3 |
| possession, first run | 11 of 12, then timeout | see Possession. Then 29/29 three times |
| Teams shared 1 to 3, PvPvE 2, co-op browsers 1 | see Priority 5 | repaired, rerun |
| online.cjs, relay leg, first run | a relay link went quiet in Arena, at load 25 with seven suites at once | rerun at lower load: pass, six modes. No cause established, nothing repaired |
| t1-hint-stick, 320, 375, 390 and 568 wide, first full runs | 10/11 each | the right-hand gate, see Priority 5 |
| audit3-browser and save-guard-browser with the processor slowed 10 and 12 times | 2 stops at page load | machine limit |
| gate walks with a delay between decisions (w5h, w5i) | w5h stopped by me, w5i passed with both drivers | the aid did not reproduce the walk-in in the browser and was removed. tests/gate-walk.cjs reproduces it |
| PvPvE on the unrepaired pilot (p5, 2 runs) | stopped by me after the trace | kept as the pilot's reproduction |

## Environment and unavailable coverage

- Cloud container, 4 CPUs, 15 GB, no GPU. Node 22.24.0, Playwright 1.49.1, Chrome for Testing 131.0.6778.204 headless shell, three.js 0.128.0, jsdom 26.1.0, peer 1.0.2, PeerJS 1.5.5, aedes 0.51.3, mqtt 5.17.0.
- **Not verified:** physical phones, Safari, Firefox, phone system fonts, the public PeerJS service, public TURN, public MQTT brokers, the retest machine's own zero-height Roboto Bold.
- **GitHub Pages:** the served bytes are NOT VERIFIED, see Deployment.

## Scope

index.html changed only as listed under Priority 1. No economy, balance, difficulty, progression, combat, movement, speed, firing, PvP rule, bot fill, allegiance, restoration, cap, Workshop mechanic, voting rule, exit, map topology or Look asset changed. D01 to D22 stay open, D20 stays deferred, S-01 is unchanged and waits for the owner. Closed findings were run as regression only. Historical documents were not edited.

## Reproduction commands

`NODE_PATH` holds the packages above, `CHROMIUM_PATH` and `CHROME_PATH` the headless shell. `$NOTO` and `$ROBOTO` are fontconfig files that alias the default sans-serif.

```sh
mkdir -p /tmp/c474 && git archive 474f7d7 index.html lib tests | tar -x -C /tmp/c474
# Priority 1
node tests/rnd-break.cjs                                             # ONLY=reported,before,... to split
ONLY=pausemap,screens,control BUILD=/tmp/c474/index.html node tests/rnd-break.cjs          # control: pausemap and screens fail
OLD_READER=1 ONLY=reported,before,late BUILD=/tmp/c474/index.html node tests/rnd-break.cjs # control
# Priorities 2 and 3
GOLD_OUT=/tmp/gold.json SID=26 node tests/coop-services-online.cjs
node tests/gold-controls.cjs && LIVE=/tmp/gold.json node tests/gold-controls.cjs
node tests/encounter-place.cjs && BUILD=/tmp/c474/index.html node tests/encounter-place.cjs
# Priority 4
ONLY=controls node tests/rt/t1-hint-fit.cjs /tmp/fc
ONLY=exact,fonts node tests/rt/t1-hint-fit.cjs /tmp/ff
for s in main 480x320,568x320 720x400,360x740; do ONLY=flat FLATSZ=$s node tests/rt/t1-hint-fit.cjs /tmp/fl-$s; done
FONTCONFIG_FILE=$NOTO FONT_WANT=^NotoSans node tests/rt/t1-stick.cjs /tmp/st
FONT_WANT=^NotoSans node tests/rt/t1-stick.cjs /tmp/st-wrong         # control: fails, naming the machine's face
# Priority 5
for m in teams teams-shared pvpve ffa3 final; do MODE=$m node tests/matches.cjs; done; node tests/duel.cjs
SZ=1280x800 ONLY=gates node tests/rt/t1-hint-stick.cjs /tmp/g        # FRAME_MS=400 stands in for a slow machine
node tests/click-controls.cjs
node tests/audit3-browser.cjs; DEST=blank node tests/save-guard-browser.cjs; DEST=slow node tests/save-guard-browser.cjs
```
