# BBI · Testing 1 · Round 4 fixes

**21 December 2026** · Base [007795a](https://github.com/Skuhm/Baird-Bash-Inc./commit/007795aef8e0eba889938623346ba713566ef321) · Implementation [85da3a9](https://github.com/Skuhm/Baird-Bash-Inc./commit/85da3a9d9812449f4d88c258b67775f33e548a6e) · [Round 3 retest](BBI-Testing-1-Round-3-Retest.md) · [Round 3 fixes](BBI-Testing-1-Round-3-Fixes.md) · [Play](https://skuhm.github.io/Baird-Bash-Inc./)

| Item | Change | Deciding check |
|---|---|---|
| Duel result agreement | A client now settles every confirmed step once no new confirmed step arrives, so a rival's elimination inside an unfilled batch is played and decided. The match is decided at the first settled boundary where one side or none is left, so clients that settle different stretches cannot count different knock-outs. | Two jsdom clients over the simulated network, 180 matches over four network conditions and reversed roles, each a lobby rematch after the first: **185/185**. The same test on 24afa36: **170/185**, every failure a frozen client. |
| T1-06 | Test only. The movement reader refuses windows with no forward progress along the stick, wall or table contact, travel off the stick's direction, or a change of area, room, kit, speed or floor inside the window. The browser Duel walks pairs at quiet moments. | Reader controls **69/69** (Round 3 reader 49/69). Full jsdom suite **85/85** in seven runs, the last on the committed file (Round 3 reader 63/85). Four browser Duels **88/88**, eight matched pairs. |
| T1-01 | The hint moves clear of the held stick whatever the number of visible pads, and in rooms with their own hints. | The retest's exact continuous contact: **232 readings clean** (Round 3 build: 72 with the hint under the stick). Six-size touch matrix **61/61** (Round 3 build 53/61 on the same test, every failure the hint under the stick). |
| T1-02 to T1-05 | Regression only. | UI 61/61 (T1-03 4/4, T1-04 17/17, T1-05 6/6), HUD 13/13, signs and co-op 105/105. |

| index.html at [85da3a9](https://github.com/Skuhm/Baird-Bash-Inc./commit/85da3a9d9812449f4d88c258b67775f33e548a6e) | Value |
|---|---|
| Git blob | `d4a2567783dddcb31dedaabb330d77cc657c8b8d` |
| SHA-256 | `76f1afe5cf740dd9f20bd4b3e6adaccb082910815a7dc3df438977b852bec0cd` |

The controls are 24afa36 (Round 3, the deployed implementation; index.html blob `159d1c7a…`) and, for the Duel, c5db485 (the preceding implementation). Both fail the new Duel checks the same way.

Deployment: GitHub Pages run [50827595416](https://github.com/Skuhm/Baird-Bash-Inc./actions/runs/50827595416) for 85da3a9 completed with build, deploy and report jobs successful. GitHub's contents API returns blob `d4a2567783dddcb31dedaabb330d77cc657c8b8d` for index.html at 85da3a9, the tested file. The live page could not be fetched from this environment (proxy 403), so the served bytes were not compared directly.

## Duel result agreement

### Reproduction

1. **The retest's own script** (BBI-Testing-1-Round-3-Retest.md, "Reproduce the stalled and completed endings"): a fresh `lab("duel", 2, {seed: 1022})`, seat 1's run lost at step K through `window.__RB.atF`, seat 1's presses stopped at cap C. On 24afa36 the row (3313, 3319) gave frame 3359, confirmed 3319, settled through 3312, no result: the browser host's frozen state exactly. Row (65, 71) stalled at frame 111 with 64 settled. Both resolved only when one extra press was fed. c5db485 gave the same rows.
2. **Every alignment.** The same scheme with K at each of 64…79 (two full 8-step batches) and caps 1…10 steps past it: on 24afa36, **39 of the 136 cells whose deciding step was confirmed stalled** (for example K 65, C 69: frame 109, settled through 64, seat 1's run never played past 64).
3. **Two real clients.** Two jsdom pages joined by room code over tests/net-lab.cjs, the game's own knock-out at step F on both. At zero lag, a guest knocked out at F = 144 or 145 showed "Blue wins the duel" at frame 148; the host stayed in play at frame 191 (= confirmed 151 + 40), settled through 144, with no result and no desync, for as long as it was watched. Across the four network conditions, 12 of 64 single knock-outs froze one client, in both directions.
4. **A second disagreement, close knock-outs.** On 24afa36 two clients at zero lag lost the host at step 145 and the guest at step 150: the host showed "Orange wins the duel", the guest "Draw!". In the one-page lab, 33 of 104 pairs of close knock-outs (one in each run, 6 steps apart at most) gave a different result depending only on how the other seat's presses arrived (steadily, or in bursts of 9 or 13 steps).

### Root cause

- **The freeze.** A phone plays a rival's run only when it settles (mwBg), and it settles in 8-step batches from the last settled boundary (`Fok - L0 >= 8`, index.html 32267) unless forced. The force test in mwAfterSim (32353 in this build) fired on an ending already in the event list, but a rival's knock-out only enters that list once the rival's run is played. A finished phone stops sampling presses (rbFrame, `if (RS.fin) n = 0`, 31410), so the confirmed boundary stops moving. When the rival's knock-out fell inside the unfilled batch, the survivor waited for a batch that could only fill with presses the finished phone would never send, and it never played the step that would have ended the wait. The finished phone had sent its presses through at least its own decision step, so the elimination was already confirmed on the survivor: only the settlement was missing.
- **The close knock-outs.** mwEval decided from every settled event before MW.ok. MW.ok advances in 4- or 8-step strides that differ between phones (they depend on when presses arrive). A phone that crossed two blocks at once counted a knock-out from the later block that a phone deciding a block earlier never counted.

### Repair (index.html)

| Where | Change |
|---|---|
| mwAfterSim, 32344–32356 | If the confirmed boundary has not moved since the previous frame (`rbConf() === MW.cfSeen`), every confirmed step settles now, whatever the batch. The 8-step batching still applies while presses keep arriving. |
| mwDecided (new), 32212–32221, called from mwEval 32222–32231 | The match is decided at the first settled boundary (a multiple of RB_K = 4, the unit every phone settles in) at which one side or none is left, counting only the knock-outs before that boundary. Knock-outs in the same 4-step block still count together (a draw when they remove the last two sides). |
| MW state, 31897 and 32663 | `cfSeen`, reset with each match. |

**Why this is safe.** Settlement replays the same confirmed presses whenever it runs, so settling earlier changes no state, only when the result appears. Nothing is decided from an unconfirmed step: the settled boundary never passes the confirmed one, and the test's unconfirmed cells never decide. No input is invented, no winner is set by a timeout, desync detection is untouched, and Possession keeps its own decision (pzEval). Rollback, snapshots and the input delay are unchanged.

**Effect on outcomes.** Outcomes decided within one settled block are unchanged, including same-step draws. The repair changes the cases where the outcome depended on settlement timing: two knock-outs in different 4-step blocks now always go to the side out later (on 24afa36 they read as a win on one phone and a draw on the other, or as a draw on both, depending on packet timing). Knock-outs inside one 4-step block still draw, as before.

### Results

| Check | 24afa36 | c5db485 | This build |
|---|---|---|---|
| Retest rows (65,71), (69,75), (3313,3319) | 1/3 | 1/3 | **3/3** |
| tests/duel-settle.cjs, full grid | — | — | **16/16** |
| tests/duel-settle.cjs, quick grid | 6/16 | 6/16 | **16/16** |
| Alignment sweep, confirmed cells settled | 97/136 | — | **136/136** |
| Close knock-outs, same result however presses arrive | 71/104 | — | **104/104** |
| Mode sweep (K 200–207, caps 1–8; stalled cells of 52) | Duel 9, 3-way 16, 4-way 16, Teams separate 16, Teams shared 16, PvPvE 0, Arena 0 | — | **0 in every mode** |
| tests/duel-settle-online.cjs (two clients, 180 matches) | 170/185 | — | **185/185** |
| tests/result-sync.cjs | — | — | ALL OK |
| Browser Duel (tests/rt/b-duel.cjs) | — | — | **22/22 four times** |

The modes that keep every hero in one shared run (PvPvE, Arena, Possession) never stalled: their knock-outs are played on every phone as they happen. Every mode that gives a side its own run (Duel, free-for-all, Teams with separate or shared runs) stalled on 24afa36 and none does now.

### Multiplayer result agreement evidence

**tests/duel-settle-online.cjs** played, in one room per condition, every kind at every step of an 8-step batch: host victory, guest victory, a same-step draw, host out with the guest out 5 steps later, guest out with the host out 2 steps later. Zero lag (1 ms), normal (60 ms, jitter 12, 2 % loss), heavy jitter (80 ms ± 60) and packet loss (40 ms, 10 %), 40 matches each, and a room with the roles reversed (the second page hosts) at every other offset under normal conditions, 20 matches. Every match after a room's first was a lobby rematch.

For each match both clients showed the result screen with the expected winner and title, neither reported a desync or error, the client that finished first sent no press after its result, the win was recorded exactly once on the winner's page (one entry for that match id, none on the loser's) and neither page gained shards.

On 24afa36 the same run failed 10 matches, all frozen clients: host frozen 7 times (zero lag offsets 2 and 3, normal 0 and 2, jitter 0, loss 2, reversed room 0), guest frozen 3 times (zero lag 2, jitter 0 and 3). The frozen client always sat at frame 183 or 175, 40 steps past the confirmed boundary.

Scratch sweep before the permanent test (same harness, 8 offsets each): this build 192/192 over the four conditions with six kinds; 24afa36 froze 12 of 64 single knock-outs, and one close pair disagreed (zero lag, host out 145, guest out 150: "Orange wins the duel" on the host, "Draw!" on the guest).

In the browser Duel runs, all twelve endings (duel 1, the reversed duel 2 under 60 ± 20 ms lab lag, and the lobby rematch, four times) showed matching result screens on both browsers, with hosts' and guests' wins both represented, no desync and no page error. Run 1 used an intermediate local build from before the last T1-01 edit; runs 2 to 4 used the committed index.html (SHA-256 76f1afe5…).

## T1-06 · Movement measurement (test only)

### Reproduction

The retest's reader controls, run against the Round 3 reader (24afa36's tests/rt/fire-measure.cjs): `pair(a,a)`, `pair(a,b)` (room 1 from row 12), `pair(c,d)` (floor 1 at step 7 against step 20) and `pair(pinned,pinned)` printed `true true true true`. The live case: a real solo Barrage Halls hero walked into a wall and settled, then 30 steps of stick into the wall twice. Each window was 30 inputs over 0.500 s with zero displacement and zero speed, `clear: true`, and the pair matched.

### Cause

- move() checked lateral deviation from the start-to-end line and a fall in step speed only after the hero had reached 60 % of the game's speed. A hero pinned from the first step has no line to deviate from and never reaches speed, so it passed. A hero slid along a wall travels in a straight line, only not where the stick points.
- Area, room, kit and kit speed were read from the first row only. The floor was summarised as a set, which loses when each height was met.

### Repair

| File | Change |
|---|---|
| tests/rt/fire-measure.cjs fields(), line 43 | Each record carries `ob`: 1 when the hero touches the room's edge, 2 when it touches a solid table (the same overlap test the game's push-out uses, 0.02 margin). |
| move(), 134–205 | Every measured step must keep the first step's area, room, kit and kit speed (`ok: false` with the offset otherwise). A window is not clear unless every step gains ground along the accepted stick direction, the whole window travels within 4 degrees of it, no step touches a wall or table, and step speed never falls by more than 15 % from the best step so far (from the first step). A dash state or a held shot on any measured step is refused. The floor is kept step by step (`0x7,1x1,0x23`). |
| matched(), 210–232 | Floors are compared step by step. A refusal lists the blocking reasons. |
| tests/fire-measure.cjs, round4Controls() 103–170 and live controls 238–247, 283–302 | All the retest's controls, plus the Round 4 cases below. |
| tests/rt/b-duel.cjs, 174–220, 258 | Pairs are walked only at a quiet moment in both rooms (no foe or enemy shot within 3 of either hero, up to 15 s), from the spots farthest from foes first, up to eight compared pairs and sixteen tries. With none, the check fails and reports the coverage as unavailable with every try. |

There is deliberately no minimum speed. A slow hero walking freely is a valid window, so a genuine slowdown still shows as a speed difference between Duel and solo. A hero that cannot move at all leaves no valid window, and the Duel test fails as unavailable instead of comparing two zeros. A record control checks this: a hero at 60 % speed is compared and its ratio differs by more than 5 %.

### Controls

| Control | Round 3 reader | This reader |
|---|---|---|
| The retest's four checks | true, true, true, true | **true, false, false, false** |
| Both heroes pinned against walls | compared | refused |
| One hero pinned | refused (different start) | refused |
| One hero stationary, no wall recorded | compared | refused |
| Slid along a wall, 45 degrees off the stick | compared | refused |
| Stopped by a table halfway | refused (speed fall) | refused |
| Rubbing a wall from the start | compared | refused |
| One step with no progress at offset 12 | refused (speed fall) | refused |
| Free walk at 60 % speed | compared | compared, ratio differs > 5 % |
| Room, area, kit, speed from row 12 (4 controls) | compared | refused |
| Room, area, kit, speed on row 12 alone (4) | compared | refused |
| The same changes only after the interval (4, plus status, contact, floor, knock-back) | compared | compared |
| Floors 0 and 1 at different steps | compared | refused |
| The same floor change at the same step | compared | compared |
| Dash or held shot on one step | compared | refused |
| Live: Duel hero pinned at the room's edge, two windows (settled record) | compared | refused |
| Live: solo hero walking into a wall, two windows | compared | refused |
| Existing firing, reload, missing and released input, enemy fire, knock-back, stun, dash, heading, start, duration, rest, wander, after-shot slowdown, foe distance, hash | pass | pass |

Totals: record-only controls 69/69 (Round 3 reader 49/69). Full jsdom suite 85/85 in seven runs, the last on the committed file (Round 3 reader 63/85: all 20 Round 4 record controls and both live wall controls fail).

### Raw measurement evidence, browser Duel

Four complete runs of tests/rt/b-duel.cjs, each a Duel (A hosts), a reversed Duel (B hosts) under lab lag of 60 ± 20 ms and a lobby rematch under the same lag. Each measured player had a solo control with the same kit.

| Run | Player measured | Heading | Start, Duel = solo | Tries | Refused tries and reasons | Ratio Duel / solo | Distance Duel / solo | Shots Duel / solo |
|---|---|---:|---|---:|---|---|---|---:|
| 1 | Host | 11 | (2.20, 9.95) | 1 | none | 0.908 / 0.908 | 2.453 / 2.453 | 3 / 3 |
| 1 | Reversed guest | 11 | (2.20, 9.95) | 1 | none | 0.908 / 0.908 | 2.453 / 2.453 | 3 / 3 |
| 2 | Host | 6 | (−0.80, 9.95) | 1 | none | 0.908 / 0.908 | 2.453 / 2.453 | 3 / 3 |
| 2 | Reversed guest | 8 | (1.20, 8.45) | 2 | spot 0: the Duel hero did not stay on the spot | 0.908 / 0.908 | 2.453 / 2.453 | 3 / 4 |
| 3 | Host | 10 | (2.20, 8.95) | 1 | none | 0.908 / 0.908 | 2.453 / 2.453 | 5 / 3 |
| 3 | Reversed guest | 0 | (−3.30, −9.55) | 3 | spot 0: Duel window not clear (no forward progress on 5 of 30 steps, travel 10.5 degrees off the stick) and a foe within 0.35; spot 29: solo knock-back 0.078 | 0.908 / 0.908 | 2.453 / 2.451 | 3 / 3 |
| 4 | Host | 10 | (2.20, 8.95) | 1 | none | 0.908 / 0.908 | 2.453 / 2.453 | 3 / 3 |
| 4 | Reversed guest | 11 | (1.70, 9.95) | 1 | none | 0.908 / 0.908 | 2.453 / 2.453 | 4 / 3 |

All eight accepted pairs: 30 accepted steps over 0.500 s on both sides, starts identical to 0.0001, floor `0x31` (one floor for all 31 records), travel 0.0 degrees off the stick, no contact, the quiet check passed without waiting. Every shot window was valid on its first try with no unexpected shot and no unknown firing step; enemy shots were in flight in seven of the eight Duel shot windows (none in run 4's reversed Duel). The shot counts show the heroes fired; windows vary in length, so they do not compare fire rates.

## T1-01 · The hint and the held stick

### Reproduction

The retest's sequence, frame-stepped in Chromium with WebGL at 568×320: fresh Easy Map profile, opening three-dial hub, first Inspiration, banner cleared, one contact: (74,159), drag to (113,120) for 104 steps, (35,120) for 36 steps, back to (74,159) for 16 steps. On 24afa36 the pad count went 3, 2, 1, 0. With one pad in view the hint stayed clear. From the reading where the last pad left the view (hero near (−1.76, −4.00) in this run) to the end of the hold, every held reading had the hint under the stick, and from the hold also under the knob: 72 failing readings. The hero settled at (−3.18, −4.00), as in the retest. Releasing cleared it.

### Cause

signLayout (index.html 36913) moved the hint only inside `if (chips.length && stick shown)`. With no pad chip on screen the condition was false and the hint stayed at its own place under the stick. The same test also skipped every screen without signs (`if (!show) return` came first), so a room's own hint was never moved either. On 24afa36 a held contact on Barrage Halls' first hint covered it at every phone size (12 of 12 held readings at each).

### Repair

| Where | Change |
|---|---|
| index.html hintStick (new), 36891–36912 | Whenever the stick is shown over the hint's words, the words move to the nearest clear height in their own column, the same move Round 3 made, now regardless of pads. The hint keeps its words, horizontal place and look. That box is what the signs then avoid. |
| signLayout, 36917 and 36949 | Calls hintStick in both paths: screens with signs (after the reserved boxes are measured, before the chips are placed) and screens without signs (a room in play). |

Chip sizing, separation and the narrow-strip fallback are unchanged. No interaction, puzzle answer, gate direction, vote, coordinate or visual style changed. The hint is never hidden.

### Results

| Check | 24afa36 | This build |
|---|---|---|
| tests/rt/t1-stick.cjs, the seven Round 3 readings | 7/7 | 7/7 |
| tests/rt/t1-stick.cjs, the retest's continuous contact (232 readings: up, left, hold, back down until all three pads return, release, touch again) | **72 readings with the hint under the stick** | **0**, pad counts 3>2>1>0>1>2>3 |
| tests/rt/t1-hint-stick.cjs, six sizes (final test) | 53/61 | **61/61** |
| tests/rt/t1-signs.cjs with a held contact during both shared co-op votes | — | **105/105** |

The final six-size run of tests/rt/t1-hint-stick.cjs took 1,355 readings over 42 reading checks: 888 with the stick held, 533 of them with the hint showing, none with the hint under the stick or the knob. Each size ran five scenarios with real Chromium touch events (CDP touch start, move and end; the desktop uses the game's own keyboard input and must show no stick):

- **Dials.** Contact 1 on the hint's own place: hold, short drag, far drag that moves the base, back, release, and the hint returns to its own place. Contact 2, never lifted: the hero steered onto each of the three pads in turn (each turns, its chip shows the new symbol and never the code), up the aisle and left until the pads leave the view, then back down until they return. Contact 3, pressed again low on the left.
- **Gates.** A held contact steering toward each gate, stopping short: every gate shown, hint clear of the stick.
- **Returning save.** Reload, Resume, a held contact on the hint's place, steered and released.
- **Service hubs.** Break Room, Utility Closet and R&D bench, each entered by the route's own enterStop, with a held contact steered toward the mat and back: prompts, gates, hint and stick clear of each other.
- **A room's own hint.** Barrage Halls' first hint ("Hold ATTACK to shoot…") with a held contact on it, dragged far and back.

Pad counts during contact 2 in the final run: 375×667, 390×844 and 844×390 kept all three pads in view; 320×568 went 3, 2, 3, 2, 3; 568×320 and 1280×800 went 3, 1, 0, 1, 3. The three, two, one, zero and back sequence is covered by the continuous contact in tests/rt/t1-stick.cjs (3>2>1>0>1>2>3). No pad retry was needed. In the first full run of the same matrix the counts at 390×844, 568×320, 844×390 and 1280×800 included 2 as well (for example 3>1>2>1>2>1>0>1>3 at 844×390); the camera path varies with the steering.

The shared co-op votes are in tests/rt/t1-signs.cjs: during each gate vote and each room-door vote, at all three host and guest pairs, every touch screen holds a still thumb contact on the hint's place (or low on the left) for three readings. The stick showed on all three readings on every touch screen (the 1280×800 desktop guest has no stick), with no overlap, cut-off or HUD fault, and every vote resolved into the same next room with no desync.

Other hubs and hints: the same cause affected every screen without signs. On 24afa36, a held contact on Barrage Halls' first hint covered it at all five phone sizes (12 of 12 held readings at each), the gate steering failed at 568×320 and 844×390, and contact 2 failed at 844×390 (and at 568×320 in an earlier control run, where the pads left the view there too). Service hubs showed no hint text on either build during these runs, so there was nothing there for the stick to cover; their prompts, gates and stick were checked for overlap on both builds.

## Regression

All on the committed index.html (blob `d4a2567783dddcb31dedaabb330d77cc657c8b8d`) unless a row says otherwise.

| Suite | Result |
|---|---|
| tests/rt/t1-stick.cjs | 7/7 Round 3 readings, continuous contact passes (232 readings, hint moved clear in 230 held readings) |
| tests/rt/t1-hint-stick.cjs (new) | 61/61 |
| tests/rt/t1-signs.cjs | 105/105, including the six held contacts during shared gate and door votes and all six vote resolutions |
| tests/rt/t1-ui.cjs | 61/61, including T1-03 4/4, T1-04 17/17, T1-05 6/6 |
| tests/t1-hud.cjs | 13/13 |
| tests/fire-measure.cjs | 85/85; record controls alone 69/69 |
| tests/rt/b-duel.cjs | 22/22 in four runs (run 1 on an intermediate build) |
| tests/duel-settle.cjs (new) | 16/16 full grid |
| tests/duel-settle-online.cjs (new) | 185/185 |
| tests/result-sync.cjs | ALL OK |
| tests/duel.cjs | ALL OK, no errors |
| tests/duel-browser.cjs | ALL OK, no errors |
| tests/modes-browser.cjs | 44/44: co-op, free-for-all, PvPvE, Possession, Arena and Teams in two or three browsers, no desync |
| tests/progression.cjs (browser) | 46/46 |
| tests/save-guard-browser.cjs | 6/6 |
| tests/online.cjs | PASS |
| jsdom and module suites (87, run two at a time) | 80 passed on the first pass. The other 7 are explained under Failed attempts and retries: battle-equiv, metrics and rival-effects pass on rerun, validation-defects passes 16/16 with its d6fdd2b fixture, audit3-defects A8 passed 16 of 16 reruns, coop-charms and coop-duos pass with the jsdom layout preload. |

The jsdom batch includes the multiplayer settlement and rollback suites (matches, duel, duel-transfer, duel-fallback, arena, group-modes, group-online, pvp-credit, pvp-settings, battle-equiv, authority), invasions and invasion rules, recovery (recovery-combat, recovery-defects, recovery-sweep 18/18), rejoin and reconnect (coop-rejoin 31 checks, rejoin-browser 17, reconnect), lifecycle-sweep 32/32, progression (map-progression, durable rewards), save integrity (validation-defects, durable-p09, durable-rewards), audit3-final 74/74 and the 12 module tests.

Negative controls on 24afa36, the deployed Round 3 implementation:

| Defect | Check | 24afa36 | This build |
|---|---|---|---|
| Duel | tests/duel-settle-online.cjs | 170/185, 10 frozen clients | 185/185 |
| Duel | tests/duel-settle.cjs, quick grid | 6/16 (c5db485 also 6/16) | 16/16 |
| T1-06 | tests/fire-measure.cjs with the Round 3 reader | 63/85 | 85/85 |
| T1-06 | record controls with the Round 3 reader | 49/69 | 69/69 |
| T1-01 | tests/rt/t1-stick.cjs | continuous contact fails (72 readings) | passes |
| T1-01 | tests/rt/t1-hint-stick.cjs | 53/61 | 61/61 |

## Failed attempts and retries

Every failure below is kept in the logs; none was dropped from a total.

- **Round 3's unexplained browser failure.** BBI-Testing-1-Round-3-Fixes.md recorded a host left in an open room with 8 HP while the guest showed "Blue wins the duel", no desync, cause unknown. That is this freeze: the same state the retest reproduced and that tests/duel-settle-online.cjs now checks.
- **duel-settle-online, first version.** Knock-out hooks from a room's previous match fired in the rematch (both heroes out at step 128). Test fault: each match now clears `window.__RB.atF` before scheduling its own knock-outs.
- **fire-measure solo wall control, first versions.** Windows refused for elapsed-time differences (hit-stop) and a 0.006 sideways drift along the wall, and one start position had no open wall strip on its right. Test faults: the control now searches the right, left and far walls for an open strip, takes up to six attempts until two windows are structurally valid, and asserts no forward progress on all 30 steps rather than zero distance. Every attempt is logged.
- **t1-hint-stick, first full run: 59/61.** At 375×667 the Resume steer walked onto the opening shop's mat and opened it; on the 1280×800 desktop the dial steer used screen axes for keyboard input. Both were test faults (the hint was clear in every reading). The Resume steer now aims two units up from the spawn and closes a menu it opens; the desktop steers by world direction. The dial steer also stops when the dial turns, with up to two lift-and-press retries recorded (none needed in the final run). Final run 61/61.
- **b-duel refused tries.** Run 2's reversed guest refused spot 0 (the Duel hero did not stay on the spot). Run 3's reversed guest refused spot 0 (no forward progress on 5 of 30 steps, 10.5 degrees off the stick, a foe within 0.35) and spot 29 (solo knock-back 0.078). Each run still found a valid pair; all tries are in the run JSON.
- **battle-equiv** failed once because the checkout was shallow (commit 245094b missing). After fetching full history it passes.
- **audit3-defects: 45/46 once.** A8's empty-bag hint check needs the generated route to contain an Assignment whose next stops have no shop but which still reaches one; that run's unseeded route had none (`found: [true, false, true, true]`). The hint text itself was correct for every case it found. A8 then passed 16 of 16 reruns on this build and 4 of 4 on 24afa36. No route or shop code changed.
- **coop-charms and coop-duos stopped on a jsdom gap.** When a run reaches a door vote, the vote bar placement (voteSpot, added in Round 2 at c5db485 and unchanged since) calls `Range.getClientRects`, which jsdom lacks. coop-charms stops the same way on 24afa36; coop-duos passed once and stopped once on this build, depending on whether a vote showed. With the jsdom preload described below, coop-charms passed twice and coop-duos once on this build, and coop-charms passed on 24afa36.
- **metrics and rival-effects** stopped at once in the batch because the batch runner exported an `OUT` directory that these suites read as their output file. Rerun without it, both pass.

## Test aids and limitations

- **Knock-outs on a chosen step.** The lab and two-client Duel tests schedule a knock-out with the game's test hook `window.__RB.atF`, inside the shared simulation, so it is replayed on rollback like any other step. The two-client test calls the game's own `knockOut()` on the seat's own phone; the one-page lab marks the hero out in its run. No result, input or winner is set by a test.
- **Stopped presses.** The lab stops feeding the rival seat's presses at a chosen cap, the way a finished phone stops sampling. Nothing is fed after a result to make the other side finish.
- **Simulated network.** Two-client jsdom tests run over tests/net-lab.cjs (latency, jitter, loss per link), not PeerJS. Chromium tests use a local PeerServer. The public PeerJS server and GitHub Pages were not reachable from this environment (proxy 403), so no test used them.
- **Rendering.** Chromium 131 headless shell with SwiftShader WebGL. Touch is CDP `Input.dispatchTouchEvent`; no physical device was used.
- **Test routes.** The hint matrix restarts a fresh Map run until its opening crossroads hosts the three dials (first-visit tips reset before each restart, as on a fresh profile), enters the service hubs through a test route built from the game's own stops, and enters Barrage Halls directly from a classic run with the tips reset and the hero given health the room cannot take, so the room's first hint shows and the hero survives the drag.
- **Steering.** Steers stop when the dial or pad count changes. When a steer walked onto a service mat and opened its screen, the steer ended there, the screen was closed, and the readings before it count (once, at 320×568, in the final run).
- **jsdom layout.** jsdom has no `Range.getClientRects`, which the vote bar placement (voteSpot, added in Round 2) calls whenever a vote shows. Co-op jsdom suites that reach a vote then stop with a page error. A preload that gives jsdom windows an empty `getClientRects` (layout is not measured in jsdom) let coop-charms and coop-duos run; it is a local aid, not added to the repository.
- **Movement measurement.** The browser Duel walks each pair at a quiet moment (no foe or enemy shot within 3 units of either hero), waiting up to 15 seconds, and tries spots farthest from foes first. Every try and its refusal reasons are kept in the run's JSON.

## Remaining issues

None of the three Round 4 defects is open on this evidence. Items for the owner:

- **Draw granularity.** Two knock-outs in the same 4-step block (RB_K) still draw; knock-outs in different blocks go to the side out later, even when they are one step apart across a block boundary. Before the repair the same pair could read as a win on one phone and a draw on the other, so this is a change in which result both phones agree on, not in PvP rules. If a different draw window is wanted, it is a rules decision, not part of this repair.
- **jsdom layout gap.** The co-op jsdom suites that reach a vote need a `Range.getClientRects` stand-in to finish. This predates Round 4 and was left as is; adding the stand-in to tests/net-lab.cjs would make those suites stable.
- **A8 route dependence.** audit3-defects A8 can miss on a rare unseeded route with no Assignment of the kind it looks for.
- **Environment.** No physical phone, no public PeerJS server and no live GitHub Pages page were reachable from this environment. Deployment was checked through GitHub's Actions run and the committed blob.

## Reproduction commands

Use Node 22 with Playwright 1.49.1, jsdom 26, peer, PeerJS 1.5.5 and three.js 0.128.0 on NODE_PATH, and CHROMIUM_PATH and CHROME_PATH set to a Chromium headless shell (131.0.6778.33 here).

```sh
git show 24afa36:index.html > /tmp/bbi-24afa36.html
git show c5db485:index.html > /tmp/bbi-c5db485.html
git show 24afa36:tests/rt/fire-measure.cjs > /tmp/fm-24afa36.cjs

# Duel result agreement
node tests/duel-settle.cjs                                   # full grid, 16 checks
SWEEP=quick BUILD=/tmp/bbi-24afa36.html node tests/duel-settle.cjs   # control: fails 10 of 16
SWEEP=quick BUILD=/tmp/bbi-c5db485.html node tests/duel-settle.cjs   # control: fails 10 of 16
node tests/duel-settle-online.cjs                            # two clients, 185 checks
BUILD=/tmp/bbi-24afa36.html node tests/duel-settle-online.cjs        # control: 170/185
node tests/result-sync.cjs
node tests/rt/b-duel.cjs /tmp/b-duel                         # browser Duel, reversed host, rematch, lag

# T1-06
node tests/fire-measure.cjs                                  # 85 checks
FM_RECORDS_ONLY=1 node tests/fire-measure.cjs                # 69 record controls
FM=/tmp/fm-24afa36.cjs node tests/fire-measure.cjs           # control: 63/85
FM_RECORDS_ONLY=1 FM=/tmp/fm-24afa36.cjs node tests/fire-measure.cjs # control: 49/69

# T1-01
node tests/rt/t1-stick.cjs /tmp/stick                        # Round 3 readings and the continuous contact
BUILD=/tmp/bbi-24afa36.html node tests/rt/t1-stick.cjs /tmp/stick-old   # control: continuous contact fails
node tests/rt/t1-hint-stick.cjs /tmp/hint-stick              # six sizes
BUILD=/tmp/bbi-24afa36.html node tests/rt/t1-hint-stick.cjs /tmp/hint-stick-old
node tests/rt/t1-signs.cjs /tmp/signs                        # includes the held contact during co-op votes
```

The retest's own deterministic rows are the first section of tests/duel-settle.cjs; its movement snippet is the first block of round4Controls() in tests/fire-measure.cjs.

## Scope

No economy, balance, difficulty, progression, PvP rule, bot fill, allegiance, restoration, power or charm cap, Workshop, voting rule, physical exit, Look asset or deferred phase changed. Audit 3 stays closed. D01–D22 stay open and unchanged, including the D20 deferral. Historical testing and audit documents are unchanged.
