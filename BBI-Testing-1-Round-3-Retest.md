# BBI · Testing 1 · Round 3 independent retest

**21 December 2026** · [Main at 7afbc57](https://github.com/Skuhm/Baird-Bash-Inc./commit/7afbc579d29baa86086fa3162dea2708a94b01a3) · [Implementation 24afa36](https://github.com/Skuhm/Baird-Bash-Inc./commit/24afa369d473e37717a824e73415aada244731d4) · [Round 3 fixes](BBI-Testing-1-Round-3-Fixes.md) · [Round 2 retest](BBI-Testing-1-Round-2-Retest.md)

| Item | Decision | Deciding evidence |
|---|---|---|
| Duel result agreement | **Separate reproducible failure** | One client can finish while the other waits indefinitely for the end of a block of inputs. Investigate this first. |
| T1-01 | **REMAINING** | The two chips now stay separate. In the same dial hub the first-visit hint moves under a held stick when the last pad leaves view. |
| T1-06 | **REMAINING, test only** | The shot and skipped-frame repairs passed. Two blocked windows can still pass as clear, and differences during a movement window can be missed. |
| T1-02 through T1-05 | **Stay closed** | No regression in the tested gates, votes, clock, title or join directions. |

The game file fetched from [GitHub Pages](https://skuhm.github.io/Baird-Bash-Inc./) and the checkout matched. Git blob `159d1c7ab9fa56295ec767d4a19b14e6995b7a66`, SHA-256 `14d085ec06db302f1274c9ea782789e4fc771af38f9011b78fe65ab9d23f4ffc`. I used the preceding implementation at c5db485 as a control. It has the same HTML and readers as 7dd4efb.

## Duel · One client can miss the final elimination

**Browser observation.** Two Chromium processes, campaign Duel, no bots, seed 1022. Host A entered Barrage Halls, guest B entered Mothlight Hollow. This was the first leg, before adding lab lag. After measuring the host, disable the medic and let both pilots play. At the full 15-minute limit the guest showed “Blue wins the duel” at frame 3316, with zero HP. The host was still playing at frame 3359, with 77 HP, no menu and no winner. Repeated readings showed both frames had stopped changing. Neither client reported a desync. The reversed-host leg and rematch both resolved correctly on both browsers, as did all three legs in runs 2 and 3. This is the same symptom as the earlier intermediate build, on the deployed implementation and with no artificial lag on this leg.

**Paired control.** I started ten additional two-client Duels in jsdom using the repository's simulated network. I scheduled the same elimination on each client's copy of one run using `__RB.atF` and recorded each side's confirmed input, processed frames, elimination events and result screen. In two cases the host died at frame 73. The host displayed the guest's win at frame 76. The guest stopped at 119 with no result, both clients knew the host's inputs up to 79, and the guest's copy of the host's run was still at 72. The guest had no elimination event yet. The other eight pairs both finished. These were timing probes with a forced death. They do not estimate the frequency in normal play.

**Why it can happen.** [The finished player stops taking steps](https://github.com/Skuhm/Baird-Bash-Inc./blob/24afa369d473e37717a824e73415aada244731d4/index.html#L31404-L31420). [The other player processes background runs](https://github.com/Skuhm/Baird-Bash-Inc./blob/24afa369d473e37717a824e73415aada244731d4/index.html#L32249-L32254) in blocks of eight, using a confirmed boundary rounded down to a multiple of four. [The special case for a pending elimination](https://github.com/Skuhm/Baird-Bash-Inc./blob/24afa369d473e37717a824e73415aada244731d4/index.html#L32329-L32336) can miss a death in a background run. The local hero is still alive and the remote death has yet to be simulated. With 79 confirmed, the boundary is 76. That is only four past 72. Waiting for another block prevents processing the very event needed to end the wait.

**Deterministic reproduction.** Start a fresh `lab("duel", 2, {seed:1022})` from [tests/lab-kit.cjs](tests/lab-kit.cjs) for each row. Schedule `g.p.hp = 0` and `g.p.dead = true` for world 1 at K, using the test hook. Advance frames as in `L.step`, but feed neutral remote input only while `RS.known[1] < Math.min(C, RS.known[0] + 1)`. After K + 90 ticks, advance 240 more at the same cap. Then allow exactly one additional remote input and two more ticks.

| Elimination K | Input cap C | Local frame after the wait | Background processed through | Result before extra input | After one extra input |
|---:|---:|---:|---:|---|---|
| 65 | 71 | 111 | 64 | No result | Winner 0 |
| 69 | 75 | 72 | 72 | Winner 0 | Unchanged |
| 3313 | 3319 | 3359 | 3312 | No result | Winner 0 |

The last case reproduced the browser's stalled host frame exactly. The browser log recorded the two frame numbers and screens. The internal input boundaries and elimination frame in that row come from the controlled replay. All three controlled cases gave identical results on the previous build, so this predates Round 3. A follow-up should require both clients to reach the same result without inventing another player input. Exercise both elimination directions, both block alignments and the rematch.

<details>
<summary>Reproduce the stalled and completed endings</summary>

Run with Node from the repository root with the test dependencies available. Each result row contains the local frame, confirmed input boundary, processed boundary, finish flag, winner, desync count and error. The first two reads should already show a result. The extra neutral input is diagnostic only.

```js
const {lab} = require('./tests/lab-kit.cjs')
;(async () => {
  for (const [K, C] of [[65,71], [69,75], [3313,3319]]) {
    const {P, J} = await lab('duel', 2, {seed: 1022})
    try {
      console.log(K, C, J(`(() => {
        const T = RS.T, A = window.__RB.atF ||= {}
        A[${K}] = () => {
          if (g.mwW === 1) { g.p.hp = 0; g.p.dead = true }
        }
        function advance(n, cap) {
          for (let i = 0; i < n; i++) {
            while (RS.known[1] < Math.min(cap, RS.known[0] + 1))
              T.feed(1, null, [])
            T.frame(L.t += 1000 / 60)
          }
          return [RS.f, T.conf(), MW.ok, RS.fin, MW.res?.win, RS.desync, RS.err]
        }
        return [advance(${K+90}, ${C}), advance(240, ${C}), advance(2, ${C+1})]
      })()`))
    } finally { P.close() }
  }
})()
```

</details>

## T1-01 · First-visit hint while moving away from the dials

**Passed the original case.** In 568×320 WebGL I walked onto dial one, let it turn, returned via (0, 5) and walked up to (1.497, −4.995). Holding at (65, 240) for 12 steps and dragging to (69, 235) for five reproduced the circle/diamond overlap on the control. On the current build the 16 px chips met at x = 18 without intersecting. I also checked release, the higher contact, restoration and six additional touch positions. I inspected the screen rectangles and screenshots separately from the repository's test.

**Remaining case, 568×320 landscape touch.** Use a fresh Easy Map profile, choose the first Inspiration and enter an opening dial hub. Wait for the banner to clear, leave the map hint visible and close all menus. The following sequence uses one continuous touch and the game's own movement handler.

1. From spawn, press (74, 159) over the map hint. Drag to (113, 120) for 104 simulation steps to walk up the middle.
2. Without lifting, move to (35, 120) for 36 steps. Near (−2.73, −4.00), one chip remains visible. The hint stays below the stick.
3. Return the contact to (74, 159) and hold for 16 steps. The hero settles near (−3.18, −4.00). The last chip leaves view, although the THREE DIALS sign is still on screen. Release to compare.

**Screenshot description.** While the last diamond is visible, the two lines of “Pause (or M) shows your map” occupy y = 221–257. As the diamond disappears, the text moves to y = 150–186. The gray knob at x = 48–100, y = 133–185 covers parts of both lines. The base spans x = 18–130, y = 103–215. Releasing clears the text. A separate walk to (−3.09, −4.00) followed by a fresh touch there reproduced it on both builds. This is a gap in the hint repair. The chip collision itself did not recur.

[signLayout](https://github.com/Skuhm/Baird-Bash-Inc./blob/24afa369d473e37717a824e73415aada244731d4/index.html#L36871-L36920) resets the hint transform each frame, excludes offscreen chips and checks `chips.length` before avoiding the stick. Retest continuous contact through the transition from one visible pad to zero and back. The existing seven-state check keeps two pads visible during both contacts.

## T1-06 · Movement records still admit invalid comparisons

**Shot checks passed.** I recorded the actual step data from both browsers and the solo control, then changed only the last firing step's input. The previous step stayed held. The Duel transition began at frame 1390 and the solo transition at frame 41.

| Firing-step input | Duel shots | Solo shots | Independent observation |
|---|---:|---:|---|
| Held | 5 | 3 | All confirmed |
| Released | 4 | 2 | Each reader reported one unexpected shot |
| Missing, null or omitted | 4 | 2 | Both observations void, one unknown step each |

The reader rejected the skipped frame, duplicate frame, time jump, seat, run or world switch, and single-step stun. It also rejected headings 4 vs 10, a 0.16 start difference, different initial kits, floors, rooms or areas, 29 steps, dash, non-rest start, a wandering stick, a path stopped partway, knock-back, after-shot slowdown and a foe at 0.34. The reload, enemy fire, withheld input, reversed seat, hitK exclusion and health-sensitive controls passed.

### A fully blocked path can qualify

In a real solo Barrage Halls room in jsdom, I placed the hero near the right wall on open floor, walked into it, released and let the hero settle. Starting at (7.42, 7.45), I recorded 30 steps of heading 4 against the wall, released for 30 steps, then repeated. Both traces had 30 inputs, 0.500 seconds, zero displacement, zero speed, no nearby foe and no knock-back. Both returned `rest: true` and `clear: true`. Comparing the two separate records returned `{ok:true, why:[]}`. The two speed inequalities also pass with two zeros.

[move](https://github.com/Skuhm/Baird-Bash-Inc./blob/24afa369d473e37717a824e73415aada244731d4/tests/rt/fire-measure.cjs#L122-L166) checks lateral deviation and a drop after reaching speed. Neither detects a hero pinned from the first step. The browser setup's clear-direction check correctly excluded this heading. I tested the reader in isolation and did not count a wall sample as a live Duel pair.

### Changes inside a window can be missed

I used the first accepted browser pair, heading 11 at (4.20, −9.05), 30 steps, kit `feet||`, area `bullet`, room 0 and kit speed 5.4. Both traces covered 2.453 units in 0.500 seconds. Against the unchanged Duel trace I changed one field at a time in the solo trace, keeping the input and positions unchanged.

| Difference in the solo trace | From row 0 | From row 12 | Row 12 alone |
|---|---|---|---|
| Room 0 → 1 | Refused | Accepted | Accepted |
| Area bullet → swarm | Refused | Accepted | Accepted |
| Kit feet → spark | Refused | Accepted | Accepted |
| Kit speed 5.4 → 6.2 | Refused | Accepted | Accepted |
| Stun or knock-back | Refused | Refused | Refused |

[The reader summarizes area, room, kit and speed from the first row](https://github.com/Skuhm/Baird-Bash-Inc./blob/24afa369d473e37717a824e73415aada244731d4/tests/rt/fire-measure.cjs#L158-L185). A separate floor check changed the Duel's floor only at offset 7 and solo's only at offset 20. Both summaries became `0,1` because a set discards timing. The mismatched paths qualified. These were controlled mutations. I found no such mismatch in the unmodified accepted browser records.

For the next check, require actual forward travel, stable area, room, kit and speed across the interval, and matching floor by step. Preserve the positive control for changes outside the measured interval. No combat tuning is indicated.

<details>
<summary>Run the movement reader controls</summary>

Run with Node from the repository root with the test dependencies available. The four checks return true on this build. Only the first pair should qualify. The pinned rows here are a minimal synthetic version of the two observed wall attempts.

```js
const M = require('./tests/rt/fire-measure.cjs')
const trace = () => Array.from({length:31}, (_,i) => ({
  f:i, t:i/60, w:0, x:i*.085, z:0, mv:i?1:null, ix:1, iz:0, vx:i?5.1:0,
  vz:0, dash:0, dsh:false, area:'bullet', room:0, kit:'feet||', sp:5.4,
  fl:0, st:0, kv:0, sw:0, ne:4
}))
const read = t => M.move(t, false, 30)
const pair = (a,b) => M.matched(read(a),read(b),{i:4})
const a=trace(), b=trace(), c=trace(), d=trace()
b.slice(12).forEach(r => r.room=1)
c[7].fl=1
d[20].fl=1
const pinned = trace().map(r => ({...r, x:0, vx:0}))
console.log(pair(a,a),pair(a,b),pair(c,d),pair(pinned,pinned))
```

</details>

## Regression results and limits

| Check | Outcome |
|---|---|
| Dedicated touch test | 7/7 on current, 4/7 on the control. The remaining hint transition is outside those seven readings. |
| Signs and co-op | 99/99, including all three dials, stationary and moving approaches, first visits, Resume, duplicate names, revealed doors, services and Trap Vault exits after timeout and win |
| Shared Map votes | Gate and door votes visible and resolved on both clients for 320×568 with 568×320, 375×667 with 844×390 and 390×844 with 1280×800. Both clients reached the same next stop or room in each case. |
| UI | 61/61, including 4 clock, 17 title and 6 join-direction checks |
| HUD | 13/13 |
| Measurement controls | 39/39 on current, 29/39 using the previous reader. Full jsdom suite 53/53. |
| Browser Duel | Run 1 **21/22**. Run 2 **20/22**. Run 3 **22/22**. The failed assertions are described separately above and below. |

### Raw record review

I logged the settled Duel records and solo rows before the driver summarized them. A second reader checked step numbers, available simulation times, stick heading, state, actual distance, per-step floor, room, area and kit. The table shows the start rounded to two decimals and the number of confirmed shots in the two firing windows. The windows can differ in length. A dash means no accepted pair.

| Run | Player measured | Heading on both | Common start | Refused attempts | Shots, Duel / solo |
|---|---|---:|---|---:|---:|
| 1 | Host | 11 | (4.20, −9.05) | 2 | 5 / 3 |
| 1 | Reversed guest | 8 | (−1.30, 5.45) | 0 | 3 / 3 |
| 2 | Host | — | — | 4 | 4 / 3 |
| 2 | Reversed guest | 4 | (3.20, 9.45) | 0 | 3 / 4 |
| 3 | Host | 6 | (3.20, −7.55) | 1 | 4 / 3 |
| 3 | Reversed guest | 4 | (−2.80, −4.05) | 3 | 5 / 3 |

All five accepted pairs had 30 consecutive steps over 0.500 seconds, matching headings and starts less than 0.000002 world units apart. All ten speed ratios rounded to 0.908. The twelve firing windows had no unexpected shots or unknown firing steps. All recorded refusals were retained with reasons.

- Run 1 host rejected spots 0 and 51 for inconsistent elapsed time in the solo trace. The reversed guest accepted spot 0.
- Run 2 host rejected 0 for elapsed time, 53 for a foe at zero separation, 106 for knock-back and 159 for an obstructed path, knock-back and a nearby foe. Both the pair and speed assertions failed because there was no acceptable pair. That run provides no host speed comparison.
- Run 3 host rejected 0 for an obstructed path with interference. Its guest rejected 0 and 96 for an obstructed path with interference and 48 for different starting positions with interference.

### Methods and boundaries

I read the fixes first and used a separate page inspection script, actual Chromium touch events and independent trace mutations before checking the repository assertions. The WebGL reproductions used the downloaded HTML and bundled Three.js with explicit steps and controlled camera settling. A separate position sweep inspected the DOM at all six sizes. I reviewed WebGL screenshots for the reported touch failures. I excluded menus, transitions, arrival banners and subpixel border contacts without text loss from the defect count.

The larger suites ran on Node 24.24.0, Playwright 1.49.1, Chromium 131, jsdom 26.1, PeerJS 1.5.5 and Three.js 0.128.0. The five phone sizes used touch emulation and 1280×800 used desktop. Scratch automation kept the camera, projection, DOM and simulation active while skipping the final GPU draw for bulk checks. It used separate browser processes, local PeerJS signaling and an isolated MQTT relay. The reversed leg and rematch delayed outgoing messages by 60 ± 20 ms. I added raw-record logging and periodic client state reads in scratch and kept the assertions and timeouts intact.

Other aids included fresh starts for dials, hero positioning and scripted walks, prepared routes and prior wins, near-deadline clocks, extra health, relic placement, controlled co-op scenarios, open-floor movement setup and synchronized healing during measurement. The separate ending probes scheduled an elimination and restricted input availability. I did not manipulate the result screen or award a winner.

**Public connection.** Both fresh browsers returned HTTP 200 with the expected HTML. Signaling worked. None of four checks 20 seconds apart showed an accepted guest. By the last check, five direct attempts had timed out and zero of three relay servers were reachable. Public multiplayer and physical-device behavior remain unverified. Local results do not establish the cause of the public connection failure.

**Scope.** This commit adds the report only. Audit 3 stays closed. D01–D22 stay open, including the D20 deferral. No game, test, historical report, balance, progression, PvP rule or Look asset changed.
