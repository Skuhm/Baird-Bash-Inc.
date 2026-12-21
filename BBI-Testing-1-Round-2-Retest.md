# BBI · Testing 1 · Round 2 independent retest

**Tested on 21 December 2026.** Main was [c142d79](https://github.com/Skuhm/Baird-Bash-Inc./commit/c142d799f45021dca89552f1ad1c4cf8d3b20aee). It contains the [c5db485 implementation](https://github.com/Skuhm/Baird-Bash-Inc./commit/c5db485ccebf8e2d4c4ee116d2543d2b89365d16) after caf81ea. I used 2926655 as the control. The checkout and the [public game](https://skuhm.github.io/Baird-Bash-Inc./) returned identical HTML.

| ID | Decision | Deciding observation |
|---|---|---|
| T1-01 | **REMAINING** | At 568×320, holding the virtual stick near the gates stacks two visible dial chips. |
| T1-02 | **PASSED (close)** | Every tested gate had a distinct readable sign or pointer, including duplicate names and the revealed side door. The shared votes resolved correctly. |
| T1-06 | **REMAINING** | The solo check can excuse a shot on release. A movement trace with a skipped frame can also qualify. Both are test defects. |
| T1-03, T1-04, T1-05 | **Closed, regression only** | No regression found in the clock, title or joining directions. |

Git blob `4af80b9ea27f4c34ecf400e653278a2703c2086c`  
SHA-256 `eea8e2b8c8b40e0b48262b0dcfa44261e164ccb192d2aa39fa8a83b068ee1158`

I checked the diff and read the [Round 2 fixes](BBI-Testing-1-Round-2-Fixes.md), [Round 1 fixes](BBI-Testing-1-Fixes.md) and [original defects](BBI-Testing-1-Defects.md) in that order. I restored the [Round 1 retest](BBI-Testing-1-Round-1-Retest.md) unchanged in [c65c49e](https://github.com/Skuhm/Baird-Bash-Inc./commit/c65c49e32e7c4e1df27e1595e5ecc363b7563f5a) and verified its Git blob against the original file. These retest commits change documentation only.

## T1-01 · Dial chips overlap while the movement stick is held

The previous stationary defects cleared. My 2926655 control reproduced the map hint over THREE DIALS at 320×568 and Dash over the instruction at 568×320. Both areas were clear on the new build. I walked onto each pad, stopped, read its new symbol and walked off at all six sizes. All 18 turns changed the intended symbol. The following additional case uses a real touch contact, which exposes a layout the movement input alone does not create.

### Reproduction in Chromium with WebGL

1. Use a fresh 568×320 landscape touch viewport. Start Easy on Map and choose the first Inspiration. Use an opening hub with the three dials. Let the arrival banner clear. Keep all menus closed.
2. Step on the first pad at (1.4, 4.4) until its diamond turns into a circle. Walk back through (0, 5), up the middle to (0, −5) and right to approximately (1.50, −5.00). Stay inside the hub, short of the gates. My measured position was (1.497, −4.995), clear of props.
3. Touch and hold at screen pixel (65, 240). Hold for 12 steps. Drag slightly to (69, 235) for five more steps, then release. Compare the lower-left corner before, during and after the hold.

**Screenshot description.** Before contact, the circle and diamond are separate near the lower-left edge. During the hold the large gray movement stick appears above them. The diamond's upper border cuts across the bottom of the circle. The overlap persists while dragging. Releasing the stick separates the two badges again. Both corresponding pad centers are on screen. The third pad is outside the view. The hero and all three gate directions remain clear.

| Element during hold | Horizontal pixels | Vertical pixels |
|---|---:|---:|
| First dial, circle | 2.0–22.0 | 286.5–306.5 |
| Second dial, diamond | 6.59–26.59 | 298.0–318.0 |
| Stick base bounds | 9–121 | 184–296 |

The two chip boxes overlap by **15.41 × 8.5 CSS pixels**. The disks themselves visibly overlap. I repeated this with a different set of gates and again with the camera allowed to settle without resetting it. The active stick can also cross the map hint when started over its text, but the chip collision is sufficient to keep this item open.

**Failure location.** In [index.html, lines 36903–36913](https://github.com/Skuhm/Baird-Bash-Inc./blob/c5db485/index.html#L36903-L36913), the bounded chip search can exhaust its candidates beside the stick. The fallback clamps to the screen, sets `s.crowd` and still draws over previously placed items. Exercise this exact contact in the regression suite. Require distinct positions through hold, drag and release while preserving the association with each pad.

## T1-02 · Gate directions and shared votes

I used a separate Chromium reader to collect visible element bounds, individual text line rectangles, projected hero bounds, arrow angles and gate positions. It matched gates to their own connected elements by world position and checked full names. A second pass used the repository suite. I inspected screenshots separately from the rectangle checks. I treated subpixel border contact within the suite's one-pixel tolerance as rounding and checked the actual glyphs where line metrics exceeded a chip's inner box.

- **Fresh and Resume.** All six sizes showed all three initial directions. I walked toward each gate after Resume. In the old 390×844 Utility Closet reproduction the gate sign covered the hero. The candidate used a pointer near the top at y 58–78 while the hero occupied y 373–432. The same approach was clear at all six sizes.
- **Duplicate names and service stops.** Each Break Room, Utility Closet and R&D test hub offered two separate Crawl gates at x −3 and +3. The two routes had distinct elements in all 18 layouts. Prompts cleared the controls in both landscape orientations. Some won Vault rooms also offered two Skull Shaft exits, each with its own cue.
- **Secrets and exits.** The lamp route was still hidden after 0.5 seconds and opened after a further 0.8 seconds on each screen. I sampled all side-door hub approaches and both Trap Vault exits after a timeout and a relic delivery. I used 13 positions per approach, ending 1.4 world units from the pad. All 481 readings across 37 approaches had directions. One earlier walk at 844×390 crossed a secret trigger and left the hub. I excluded transition frames and repeated the approach short of the trigger.
- **Shared Map.** With seed 1022 I kept the guest off the gate while the host voted. The 390×844 and 375×667 clients both showed the dials, hint, vote and network text. Both reached stop 0. For the timed-out Vault, I used 568×320 and 320×568. The Slide Gallery vote cleared the route cues, network text and wrapped hint. Both moved from area room 0 to 1, with zero desyncs. I took five readings per client during each vote. I also repeated both votes with an active thumb contact on a 568×320 host and a 320×568 guest, rendering both WebGL passes for the captured frames. The peer status, vote and route labels were distinct. After the Mothlight Hollow vote both clients reached stop 3, area `swarm`, room 0. I used the post-vote state for agreement only, as the guest had a Wager offer at that instant.

## T1-06 · Measurement reliability

**Test-only finding.** The original reload case is fixed. I observed no gameplay firing fault or divergence in the two Duel runs. The following failures are controlled changes to copies of records. They do not describe inputs that occurred in the unmodified game.

### Released shot missed by the solo check

I saved a real solo trace from a scratch copy of `tests/fire-measure.cjs` with logging added. Three shots were confirmed. For the last shot the state transition was frame 92 to 93, ammo 6→5, Barrage count 2→3, own projectiles 0→1 and last-shot time 8.53333→8.71667. The preceding input was held. I changed only `tr[93].sh` in separate copies.

| Firing step | Total confirmed | Unexpected in Duel | Unexpected in solo | Observation |
|---|---:|---:|---:|---|
| Held | 3 | 0 | 0 | Valid |
| Released | 2 | 1 | **0** | Solo incorrectly accepts the record |
| Missing | 2 | 0 | 0 | Invalid in both through fireRead |

In [fire-measure.cjs, lines 109–118](https://github.com/Skuhm/Baird-Bash-Inc./blob/c5db485/tests/rt/fire-measure.cjs#L109-L118), the solo branch of `unasked` still accepts either adjacent input. The reader records the input that produced the new state on the later record. The Duel browser test [uses the solo branch](https://github.com/Skuhm/Baird-Bash-Inc./blob/c5db485/tests/rt/b-duel.cjs#L83-L91). With two earlier legitimate shots the positive check still passes. The released shot escapes the negative check. In the missing case, `fireRead` correctly voids the full shot record, although the solo branch never sets its own unknown flag.

Minimal reproduction from the repository root with a synthetic two-record sample, using the same inputs and state changes.

```js
const M = require('./tests/rt/fire-measure.cjs')
for (const sh of [true, false, null]) {
  const t = [
    {w:0, f:92, sh:true, last:8.53333, ammo:6, shots:2, own:0},
    {w:0, f:93, sh, last:8.71667, ammo:5, shots:3, own:1}
  ]
  const r = M.fireRead(t,92,92)
  const solo = M.unasked(t,true), duel = M.unasked(t,false)
  console.log(sh, r.shots.length, r.valid, solo.length, duel.length)
}
```

The released case prints `false 0 true 0 1`. Both paths should report the unexpected shot. Use the firing step alone in both paths and exercise both flags in the control suite.

### Noncontiguous movement can pass

I generated independent movement records. A matched baseline passed. Each requested mismatch was rejected individually with a reason, including headings 4 and 10, a 0.16 position shift, different kit, floor, room, 29 steps, dash, a moving start, wandering stick, blocked path, knock-back, after-shot slowdown and a foe at 0.34.

I then copied the real solo trace and increased the frame number by one on every row from index 12 onward. I changed no position, stick or speed data. That produced a gap inside the measured window. I used `M.move(trace, false, 30)` for each, as the browser driver does, then compared them with `M.matched(a, b, {i:a.heading})`.

| Window | Counted inputs | Seconds | Speed | Speed / kit speed |
|---|---:|---:|---:|---:|
| Intact | 30 | 0.500 | 4.905 | 0.908 |
| Frame skipped | 30 | 0.517 | 4.747 | 0.879 |

`matched` returned `ok: true` with no reasons. Both speed tolerances passed. Counting rows produced 30 transitions across 31 simulation steps. A second control setting only `tr[12].st = 2` also passed because only the starting status is read. See [move and matched](https://github.com/Skuhm/Baird-Bash-Inc./blob/c5db485/tests/rt/fire-measure.cjs#L122-L176). Require consecutive frames for the measured seat and run, check elapsed steps, and reject a disruptive status anywhere in the window. Keep all rejected attempts and their reasons.

### Browser observations

Each run completed a Duel, a reversed-host Duel with 60 ± 20 ms send delay each way and a lobby rematch under the same lag. Each passed **22/22**. Both browsers agreed at the results, with zero out-of-step reports. I checked the saved attempt arrays in both JSON logs.

| Run and measured seat | Heading on both | Duel start | Solo start | Shots, Duel / solo |
|---|---:|---|---|---:|
| 1 host | 5 | (1.20, −1.55) | (1.20, −1.55) | 4 / 3 |
| 1 reversed guest | 0 | (1.20, 6.45) | (1.20, 6.45) | 4 / 3 |
| 2 host | 4 | (−3.30, −8.55) | (−3.2991, −8.5513) | 3 / 3 |
| 2 reversed guest | 0 | (1.70, 6.95) | (1.70, 6.95) | 3 / 3 |

All four accepted pairs began within 0.002 world units, inside the 0.15 tolerance, and recorded 30 steps and 0.908 on both sides. All eight shot windows were accepted first try. The shot counts establish firing. Window lengths varied. In run 2 the host rejected spot index 0 for different starts and knock-back, then index 54 for both paths failing the clear check and knock-back. The log retained both reasons for each attempt before accepting index 108. No other movement attempt was rejected.

## Coverage and limitations

I tested touch viewports at 320×568, 375×667, 390×844, 568×320 and 844×390, plus a 1280×800 desktop. I used Chromium 131, Playwright 1.49.1, Three.js 0.128.0, jsdom 26.1, PeerJS 1.5.5 and Node 24.24.0. The suggested Node version was 22.

**Independent checks.** I started with a separate screen reader and individual visual reproductions. I used the served HTML locally, controlled simulation steps and the real WebGL renderer for all six initial views and the 568×320 chip reproduction. An additional position sweep used an idle stick and three active stick placements at each phone size. I followed up the crowded layout by walking the hero to the same spot and using Chromium touch events. Aids included fresh starts for dials, test routes, two prior wins for the lamp, scripted wins to reach the lamp, direct placement for approaches and votes, a near-deadline clock, extra health, a relic placed for delivery, and controlled solo and Duel starting positions. I excluded loading transitions, menus and arrival banners from visual decisions.

**Browser cross-checks.** For high-volume sampling I kept Three.js projection, camera, DOM and simulation active and skipped the final GPU draw in a scratch runner. I used separate browser processes, local PeerJS signaling and an isolated MQTT relay. Delay was applied to outgoing relay messages. This environment exposes only a loopback interface. I changed the lab transport and rendering setup in scratch only. I kept the test assertions intact. The visual findings above come from independent checks in addition to these totals.

| Check | Result |
|---|---|
| Sign scenarios | 99/99, including both vote types and their resolution for 320×568 with 568×320, 375×667 with 844×390, and 390×844 with 1280×800. The extra stick reproduction is outside this count. |
| UI suite | 61/61, including T1-03 4/4, T1-04 17/17 and T1-05 6/6 |
| HUD | 13/13 |
| Duel | 22/22 twice |
| Fire and movement | 37/37 on retry, including reload, withheld input, enemy fire, reversed seats, movement controls, ignoring hitK and detecting the health change |

**Runner failures retained.** The first fire run stopped at 33/34. The solo helper took the first clear direction from an empty list and read `d.dx` at [tests/fire-measure.cjs line 165](https://github.com/Skuhm/Baird-Bash-Inc./blob/c5db485/tests/fire-measure.cjs#L163-L165). The unchanged retry finished. A further logging run also finished 37/37. In one extra co-op check I incorrectly waited only for a positive room index. The test could also offer an exit to another area, which can begin at room zero. That check timed out. I repeated the check using the destination, area, room and both clients’ state. Two preliminary attempts to capture WebGL on demand only drew the offscreen pass. I used those for state diagnostics only and captured both rendering passes in the final repeat. The incomplete attempt is excluded.

**Public and physical coverage.** The public page returned HTTP 200 and both browser response hashes matched the tested build. With two fresh profiles the host and guest reached signaling, but direct attempts timed out and neither could reach any of three relay servers. No public guest was accepted in four checks 20 seconds apart. Public multiplayer remains unverified. I cannot assign a gameplay cause from this network. I did not test physical devices, browser chrome or hardware safe areas.

**Scope.** Audit 3 stays closed. D01–D22 remain open and unchanged. Physical exit movement remains deferred under D20. No gameplay, Look assets, balance, progression, network rules or historical documents were edited.
