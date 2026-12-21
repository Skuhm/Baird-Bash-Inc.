# BBI · Testing 1 · Round 3 fixes

**21 December 2026** · [Implementation on main](https://github.com/Skuhm/Baird-Bash-Inc./commit/24afa369d473e37717a824e73415aada244731d4) · [Round 2 evidence](BBI-Testing-1-Round-2-Retest.md) · [Play](https://skuhm.github.io/Baird-Bash-Inc./)

| ID | Change | Direct check |
|---|---|---|
| T1-01 | Keep the dial symbols and first-visit hint clear of a held stick. | Chromium touch with WebGL at 568×320 went from 4/7 to 7/7. |
| T1-06 | Correct the solo shot reader and the movement comparison in the test harness. | The expanded record controls went from 29/39 to 39/39. The full jsdom suite passed 53/53 three times. |

Both repairs are ready for independent retest. One earlier Duel ended with conflicting results between clients, documented below. T1-02 through T1-05 remain regression checks. The control is main at 7dd4efb, which has the same HTML and test readers as c5db485.

| index.html at 24afa36 | Value |
|---|---|
| Git blob | `159d1c7ab9fa56295ec767d4a19b14e6995b7a66` |
| SHA-256 | `14d085ec06db302f1274c9ea782789e4fc771af38f9011b78fe65ab9d23f4ffc` |

## T1-01 · Holding the stick in a dial hub

1. Use a fresh 568×320 touch profile. Start Easy on Map, take the first Inspiration and use an opening hub with three dials. Wait out the arrival banner. Keep the first-visit map hint visible and close all menus.
2. Walk to (1.4, 4.4) and let the first dial turn from diamond to circle. Return through (0, 5), walk up the middle to (0, −4.98) and turn right. Stop at about (1.50, −5.00), just short of the gates.
3. Hold at screen pixel (65, 240) for 12 simulation steps. Drag to (69, 235) for five and release for 12. Start a second contact at (108, 160) on the hint for eight steps and release for eight.

**Before the repair**, the diamond cut across the circle at the lower left during hold and drag. Their boxes intersected by 15.41 × 8.5 CSS pixels. The circle also entered the stick box and the hint touched that box. The higher contact covered the hint. Moving by injected stick values alone missed the problem because it never displayed the control.

**After the repair**, the held circle spans x 2–18, y 299–315, and the diamond spans x 18–34, y 302–318. The boxes touch at one edge and the disks are distinct. The stick ends at y 296. Release restores the two 20 px chips. The higher contact moves the hint below the stick and release restores its position.

### What changed in the game

[signLayout in index.html](https://github.com/Skuhm/Baird-Bash-Inc./blob/24afa369d473e37717a824e73415aada244731d4/index.html#L36871-L37032) previously clamped a chip into the viewport after its local search failed, even if another chip was already there. Normal pad placement and the original nearby search still run first. If neither fits, the layout tries a 16 px chip at the nearest free combination of pad, obstacle and screen edges. It recomputes normal size on each frame. On a hypothetical screen with no free 16 px square, the last resort keeps the symbol on screen but could allow an overlap. No such case occurred in the final sweep.

While dial chips and a stick are visible, a covered tip moves to the nearest clear height. The sign layout reserves that space immediately. If the usual pointer band has no room, the layout also checks unused space beside the top HUD, retaining the checks for occupied boxes and arrow direction. This only affects placement in that crowded state.

[The new touch test](tests/rt/t1-stick.cjs) checks fresh, approach, hold, drag, release, high contact and restoration. It uses Chromium touch events, the bundled Three.js renderer, fixed game steps, a settled camera and the existing independent sign checks. It verifies the turn, visible chip count and contents, size, stick visibility, hint, hero, arrows, HUD and clipping. It saves a PNG at each read when given an output directory.

A separate stress check held at (108, 160), moved the hero on a half-unit grid, skipped props and replayed Map seeds 0–29 at 568×320. The previous build flagged crowding among the larger signs or pointers on 18 maps. For example, at (1, 3) on seed 0 the Utility Closet and Barrage Hall pointers overlapped. Moving only the hint still left a crowded Drum Vaults pointer on seed 12 at (2.5, −2.5). The final sweep found no such flags on those 30 maps. This diagnostic used placement flags and selected screen inspections. I did not review every frame visually.

## T1-06 · Shot and movement records

[tests/rt/fire-measure.cjs](tests/rt/fire-measure.cjs) and [tests/fire-measure.cjs](tests/fire-measure.cjs) contain the changes. Combat and networking are unchanged.

**Firing step.** The solo branch of `unasked` previously excused a shot if the preceding step was held. Both readers now use the input on the row produced by the firing step. I replayed the saved three-shot trace from Round 2. Only the input for the transition from frame 92 to 93 changed. The previous step remained held, ammo fell from 6 to 5, the shot count rose from 2 to 3 and the hero had one new projectile in flight.

| Input at that step | Confirmed shots in the trace | Result in both readers |
|---|---:|---|
| Held | 3 | Valid, no unexpected shot |
| Released | 2 | One unexpected shot, so the sample fails |
| Missing | 2 | Observation void, recorded as unknown |

**Movement.** Counting 30 inputs allowed a 31-frame interval. Shifting every frame from offset 12 by one used to change 0.500 s to 0.517 s and reduce the measured ratio from 0.908 to 0.879 while qualifying for comparison. The revised reader refused that exact trace at offset 12, where it expected 12 and got 13. It also refused a one-frame stun at that offset, even though both speed ratios were 0.908.

The reader checks each frame number, world, run, seat and available simulation time across the measured interval. It accumulates status for the entire window. The comparison also checks elapsed time against 30/60 s. Controls cover duplicate and skipped frames, changes of identity or time, a temporary stun and a status outside the interval. Existing controls still cover mismatched headings, starts, kits, floors, rooms, duration, dash, rest, obstacles, wandering, knock-back, firing slowdown and nearby foes. Reload, withheld input, enemy fire, reversed seats and the comparison that ignores hitK but detects lost health remain in place.

**Solo fixture.** One run stopped at 49/50 because spawn offered no clear 3.2-unit direction. The old helper assumed a first direction existed. Before recording, the test now finds the nearest open half-unit grid point with a clear line if necessary, rechecks the path there and fails explicitly if none exists. A separate scratch run forced the fallback, relocated the hero by 0.283 units and passed 53/53. The normal suite also checks for unknown solo firing input.

## Regression results at 24afa36

| Check | Result |
|---|---|
| WebGL touch sequence | 7/7 locally and 7/7 on the downloaded HTML. An additional camera-settling run also separated the chips during hold and drag. |
| Five phone sizes | 345 positions × four stick states × five sizes. No visible sign reported crowding in 6,900 samples. This was a layout diagnostic. |
| HUD | 13/13 |
| UI | 61/61, including T1-03 4/4, T1-04 17/17 and T1-05 6/6 |
| Six-size signs and co-op | 99/99, including all six shared vote resolutions |
| Duel | Two complete runs of 22/22. Each included a reversed host and a lobby rematch under lag. Neither reported a desync, browser error or disagreement on the winner. |

The sign scenarios include first visits, Resume, all three dial turns, movement, gate approaches, revealed doors, duplicate names, service prompts, Trap Vault timeouts and wins. The shared Map pairs were 320×568 with 568×320, 375×667 with 844×390, and 390×844 with 1280×800. Both players were checked during gate and room-door votes and after resolution.

### Accepted movement pairs and firing observations

| Run and measured player | Heading on both | Both starts, rounded | Rejected attempts | Confirmed shots, Duel / solo |
|---|---:|---|---:|---:|
| A host | 4 | (−3.80, −8.55) | 1 | 4 / 4 |
| A reversed guest | 0 | (2.20, −1.05) | 3 | 4 / 4 |
| B host | 5 | (−0.80, −8.05) | 1 | 4 / 4 |
| B reversed guest | 12 | (1.70, 8.95) | 0 | 4 / 3 |

All four accepted pairs had 30 steps and start differences below 0.00005 world units, within the 0.15 tolerance. Both sides measured 0.908 of kit speed in each pair. Each of the eight firing observations succeeded on its first try, with no unexpected shot or unknown firing input. Shot windows vary in length. The counts establish that the heroes fired. They cannot establish equal fire rates.

The logs retained all five refusals. In A the host rejected spot 0 for different starts. The guest rejected 0 for different starts and knock-back, then 39 and 78 for obstructed movement and knock-back. In B the host rejected 0 because the nearest foe was 0.33 units away, inside the 0.35 exclusion.

### Earlier failure retained

An intermediate local build with the same measurement reader and an earlier dial layout (HTML blob `4d8b70ccf6edd13e8649615ab99507099fbaa7d2`) had one **14/17** run. Under reversed roles with seed 2046, all four guest attempts were refused. Spot 0 had solo knock-back, 40 had a simulation-time mismatch at frame 2, 80 had an obstructed path and knock-back, and 120 had solo knock-back. That left both movement assertions without a valid pair.

**The third failure remains unexplained.** After 15 minutes the host still reported an open room with 8 HP and no result. The guest reported “Blue wins the duel”. The lab reported no desync or page error. The rematch was unavailable in that run. Two other runs of that intermediate build each passed 22/22. A further queued repeat of the superseded build was excluded from the final-build totals. The two final-build runs agreed on all results. The earlier mismatch is retained as a separate observation. No multiplayer code changed, and the available evidence does not identify its cause.

## Reproduction commands

Use Node with Playwright 1.49.1, jsdom 26, Peer, PeerJS 1.5.5 and Three.js 0.128.0. Set CHROMIUM_PATH and CHROME_PATH to the Chromium executable. Use NODE_PATH if dependencies are outside the checkout.

```sh
git show 7dd4efb:index.html > /tmp/bbi-before.html
git show 7dd4efb:tests/rt/fire-measure.cjs > /tmp/bbi-before.cjs
BUILD=/tmp/bbi-before.html node tests/rt/t1-stick.cjs /tmp/old-stick
FM_RECORDS_ONLY=1 FM=/tmp/bbi-before.cjs node tests/fire-measure.cjs
node tests/rt/t1-stick.cjs /tmp/new-stick
node tests/fire-measure.cjs
node tests/t1-hud.cjs
node tests/rt/t1-ui.cjs /tmp/ui
node tests/rt/t1-signs.cjs /tmp/signs
node tests/rt/b-duel.cjs /tmp/duel-a
node tests/rt/b-duel.cjs /tmp/duel-b
```

The two commands using the old files should exit with a failure. The network commands above use the repository's normal transport. This environment required the local transport described below.

## Test environment and scope

I used Node 24.24.0, Chromium 131 and emulated touch at 320×568, 375×667, 390×844, 568×320 and 844×390, with 1280×800 desktop. I used real WebGL for the seven-state check. For high-volume scene sampling and multiplayer in a scratch runner, I kept the simulation, Three.js projection and DOM active and skipped the final GPU draw. The network lab used separate browser processes with local PeerJS signaling and an isolated MQTT relay on loopback. Outgoing messages in the reversed Duel and rematch used the lab delay of 60 ± 20 ms. The scratch runner kept the assertions intact.

Test aids included fresh runs for dials, controlled movement and positioning, routes for duplicate names and services, prior wins for the lamp, a clock near the deadline, extra health, relic delivery at the door and shared scenario setup on both clients. Duel measurements used the existing synchronized medic and open-floor positioning. Refused attempts do not count as evidence of equal speed.

The [Pages run](https://github.com/Skuhm/Baird-Bash-Inc./actions/runs/50788720085) succeeded. The first HTTP fetch still served the previous file. The canonical page then returned the tested SHA-256, and I replayed the downloaded HTML locally with the bundled renderer. That replay passed 7/7. I did not verify public peer connectivity, physical phones, browser chrome or hardware safe areas.

No physical exits, gate coordinates, routes, puzzle answers, interactions, votes, combat, economy, balance, progression, allegiance, restoration, bot fill, Look assets or deferred phases changed. Audit 3 stays closed. D01–D22 remain open, including the D20 deferral. Historical reports are unchanged.
