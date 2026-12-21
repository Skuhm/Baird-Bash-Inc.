# BBI · Testing 1 · Round 1 independent retest

**Decision — keep T1-01 and T1-02 open for layout and T1-06 open for test evidence.** T1-03, T1-04 and T1-05 meet their original acceptance criteria in the tested environments. The replacement prompt still requires scrolling on a short landscape screen. Public multiplayer remains a separate release check. Audit 3 stays closed.

[Candidate 2926655 on GitHub](https://github.com/Skuhm/Baird-Bash-Inc./commit/29266553698af6ee0b3ee575da62c30e7489a7d5) · [Changed files](https://github.com/Skuhm/Baird-Bash-Inc./compare/ccfbdec...2926655) · [Public game](https://skuhm.github.io/Baird-Bash-Inc./)

I read the fixes document first, then compared the original defect register to the patch and measured the behavior independently. The nine-file diff matches the handoff. Both Git and GitHub returned the same main commit. The public HTML returned HTTP 200 and matched the tested file byte for byte. The independent test used an isolated checkout and temporary browser profiles. I made no tracked changes and did not deploy anything.

| Item | Verified identity |
|---|---|
| Main | `29266553698af6ee0b3ee575da62c30e7489a7d5` |
| Candidate HTML blob | `4867db38dfe677fef57061594c5de2ac6157932c` |
| Candidate and public SHA-256 | `df9860c4a1fa283e3db720775c8e7972073010c299bc29ceaf91b89975190e16` |
| Control HTML at ccfbdec, identical to 50fc866 | `d31dfc5ef27250ef586d1ded40506cc5e7e778b1b9e8c1a9903c2b55f5f7f006` |

## Closure checklist

| ID | Recommendation | Deciding observation |
|---|---|---|
| T1-01 | Keep open | The first-visit tip covered a dial instruction. A co-op vote crossed chips. |
| T1-02 | Keep open | The Utility Closet sign concealed the hero. Other overlays obscured a direction and a reward. |
| T1-03 | Close | Neutral outcomes expired, the penalty applied once and the next clock reset. |
| T1-04 | Close with a usability note | The primary action fit. Each of the three level choices protected the existing save. |
| T1-05 | Close for wording | All three paths matched their controls and reached the right host on an isolated relay. |
| T1-06 | Keep open for test reliability | Actual firing worked. The test accepted a missing input and compared different movement paths. |

## What to fix

### T1-01 · The map hint can hide the dial instruction

**Medium severity.** Use a fresh profile with tips enabled. Select Easy on Map, take the first Inspiration and leave the hero at spawn in an opening hub with dials. Wait five game seconds. On touch Chromium at 320×568, the THREE DIALS box occupied x 148–252, y 319–365. The map hint occupied y 346–368. The rendered text “Pause (or M) shows your map” covered the last line of “Step on a dial to turn it”. At 568×320 the Dash circle crossed the bottom-right corner of the dial box. The original chips, shop and Personnel File no longer covered one another in the stationary tests.

On a shared Map run, seed 1022, move only the host into the first open gate. While the guest waits, the host at 390×844 sees the vote and map hint cross dial chips. The guest at 375×667 had a clear view. Each screen needs its own layout check.

**Repair and retest.** In `index.html`, review `signSafe` and `signLayout` around 36778–36905. Reserve the actual painted hint, vote line and control areas. Reposition a conflicting prompt or hint without moving a pad or changing its symbol. Check the first visit before the game marks the hint as seen, after Resume, when turning each dial, and during voting.

### T1-02 · Some directions and rewards are still obscured

**Medium severity.** The signs and arrows now make the original off-screen gates discoverable. A sign can be inside the viewport and still be unreadable.

- **Gate completely hides the local hero.** On a 390×844 touch viewport, take a Map opening with Utility Closet as the first gate. Approach the gate from the center. For an exact reproduction, set `g.p.x = g.doors[0].x + 2` and `g.p.z = -D + 3.25`, zero both velocity components, take 60 ordinary steps and let the camera settle. The location remained clear of props, in the hub and outside a transition. The sign at x 161–230 and y 370–488 fully enclosed the hero at x 184–206 and y 383–425. I verified the occlusion in WebGL. At `index.html` line 36842 the collision predicate excludes the hero with `!q.hero`. The test does the same at `tests/rt/t1-ui.cjs` line 42 with `a.k !== 'gate'`. A separate position sweep found gate/hero intersections on all six viewport sizes. This is a remaining acceptance gap. The original spawn issue itself improved.
- **Starting hub at 375×667.** With The Plunge, Utility Closet and The Drum Vaults offered, the bottom arrow occupied x 257–369 and y 445–465. The map hint occupied y 445–467 and painted over the arrow and the beginning of the destination. An independent layout with Mothlight Hollow in that slot showed the same collision. Long labels also use an ellipsis, so the underlying text can overstate what is visible.
- **Shared Vault exit at 568×320.** After a survived timeout, leave the guest away from the doors. Put the host on Slide Gallery and inspect during the countdown. The sign was at x 232–348 and y 32–88. The vote line at y 68–88 covered the reward. The network status crossed the sign as well. On the 320×568 guest screen the wrapped countdown and walk-to-door hint met. Both clients showed Slide Gallery and Skull Shaft, agreed on the selection, advanced to the same room number and reported zero desyncs. This is a display issue.
- **Revealed side door.** I used the secrets test route helper with two prior wins and scripted room victories to reach the dark lamp. Trial Halls was absent before the puzzle and still closed after half a second. The extra gate appeared after a further 0.8 seconds. Both paths then had a sign or arrow at all six sizes. At 320×568 the revealed sign clipped the hero box by 14×5 pixels. In landscape the Break Room prompt intersected the Dash control.
- **Duplicate destinations.** A delivered relic produced two Skull Shaft arrows with different colors. The current test pairs a cue with the first matching name. Two equal names can therefore validate the same arrow twice. This observation alone does not establish a route-generation defect.

**Repair and retest.** Check both the full sign and the arrow against the HUD, including the vote and network readouts and the local hero. In `tests/rt/t1-ui.cjs` around 25–60, compare the actual offered doors against distinct rendered elements. Use the door or sign object, including lock state, instead of looking up the first name. Inspect the visible text. Exercise the vote while it is pending and when it settles. Keep D20, gate coordinates, collision rules, secrecy and the vote outcome unchanged.

### T1-06 · The reload fix works, but a missing input can still earn a pass

**Low severity, test only.** The original reload sequence reproduced the old false negative. The new reader confirmed real shots, rejected enemy fire and separated movement from firing. In the two-browser Duel and solo control all three windows started at rest, with full magazines, no reload or dash and no unrequested shot. Both Duels and the rematch agreed on results.

| Measurement | Host | Reversed guest | Solo |
|---|---:|---:|---:|
| Confirmed shots in the observation window | 7 | 3 | 4 |
| Movement steps | 30 | 30 | 30 |
| Distance | 2.453 | 2.453 | 2.437 |
| Speed divided by character speed | 0.908 | 0.908 | 0.903 |

The shot windows varied in length. These counts establish that the heroes fired. They cannot establish relative fire rates.

**Second browser run.** I added logging to a scratch copy without changing the assertions. The test logged `common:false`. It accepted the host on heading 4 (+X) from (−1.247, 0.414) and the successful solo retry on heading 10 (−X, −Z diagonal) from (2.316, 10.670). The first solo attempt had zero confirmed shots. The reversed guest used heading 9 from (0.472, 4.528). All three accepted windows were clear, started at rest and measured 0.908. Each trace was contiguous. All 11 counted shots had a held input on the exact firing step, four on the host, four on the reversed guest and three in solo. The comparison passes with different origins and headings. That supports similar speed on these three paths. It does not establish a matched path and spawn.

**Independent negative control.** In the seed 1022 fresh-magazine trace, all 120 records had input. I selected the adjacent records for shot frame 62, where ammo went 7→6 and the Barrage count went 1→2. I changed only the firing step’s decoded input in a copy. With a held input the reader counted one shot. With an explicit release it counted none and flagged an unrequested shot. With a missing input it still counted one shot and raised no warning because the preceding input was held. The game produced a real shot in the intact trace. This experiment demonstrates a gap in proof of the exact input, not a false shot observed in gameplay.

Minimal reproduction from the checkout root, using a synthetic pair with the same changes as the observed shot. The output columns are decoded input, confirmed count and unexpected count.

```js
const M = require('./tests/rt/fire-measure.cjs')
const before = {w:0, f:62, sh:true, last:1, ammo:7, shots:1, own:1}
for (const sh of [true, false, null]) {
  const trace = [before, {w:0, f:63, sh, last:2, ammo:6, shots:2, own:2}]
  console.log(sh, M.fires(trace,62,62).length, M.unasked(trace,false).length)
}
// true 1 0
// false 0 1
// null 1 0
```

**Repair and retest.** In `tests/rt/fire-measure.cjs` around 71 and 85–90, require the decoded input for the exact step. Treat an unknown input as incomplete and obtain another sample. Add the three cases above to `tests/fire-measure.cjs`. In `tests/rt/b-duel.cjs` around 102, 167 and 215, use the same starting position, kit and recorded clear heading for the solo control and corresponding seat, including retries. Reacquire the pair if either window fails. The current fallback can use a different direction. Preserve the original failed observations. Keep the health-sensitive state comparison and drawing-only hit jolt exclusion.

## What passed

- **T1-03.** The unmodified simulated HUD suite passed 13/13. The control passed 6/13 here versus 5/13 in the handoff and visibly reproduced the red spent timer. The deadline suite passed 7/7 across 64 room visits. I checked the rendered HUD fields for all 42 timed resolutions, finding 38 TIME UP and four CLEARED. In stepped WebGL at 375×667, the last live second was red, the 150-second deadline counted one loss, the outcome was neutral gray, exits opened, the clock cleared after three seconds and the next room reset to TIME 150s. Delivering the relic showed CLEARED. A forced early loss showed ROOM LOST. Both co-op clients showed TIME UP.
- **T1-04.** Fresh Easy and returning Resume were fully visible at 320×568, 375×667, 390×844, 568×320, 844×390 and 1280×800. Fresh Easy at 375×667 moved from y 734–798 to 169–233 in my touch measurement. The guide opened. I tried each of the three levels and tapped Keep at 568×320. The Level 1 save retained its original run ID across all three reloads. Explicit Start created a Level 2 run with a new ID. It persisted through reload and Resume. At 568×320 with a save, Friends is partly below the fold. Tapping Level 3 put the confirmation block at roughly y 286–434, leaving both response buttons below the first screen. Scrolling works. Bringing that question into view would improve the interaction.
- **T1-05.** Fresh guests followed the named controls for co-op, PvP campaign Duel and quick Arena. Each reached the corresponding host on the isolated relay. I checked the quick Arena host’s receipt separately since the script records it as a note. The old build failed all three directions checks.

## Scope and controls

Playwright 1.49.1, headless Chromium 131, Three.js 0.128.0, jsdom 26.1.0 and PeerJS 1.5.5. Screen sizes are CSS pixels. No physical devices or real browser safe areas were tested.

- The stock WebGL UI run passed 23 checks across the five opening sizes, then timed out waiting for Vault exits under load. I repeated the Vault sequence separately with real WebGL, the animation callback held, game steps advanced explicitly and the Wager declined. I also rendered the public HTML locally with touch emulation for the overlap checks. A separate sweep of 12 map seeds at five sizes found no sign-to-sign overlaps at stationary spawn. That comparison excludes HUD text.
- The complete touch UI run used separate Chromium processes, local PeerJS signaling, an isolated MQTT broker, and a no-op 3D renderer. The actual DOM, game camera, projection, layout, input and simulation ran. The candidate passed 56/56 and the identical harness against old HTML passed 7/44. The shorter control run skipped checks gated by the new prompts and joining directions. The additional vote-screen observations are independent of those totals.
- The Duel run used the same isolated browser arrangement. I delayed outgoing MQTT publications by 60 ± 20 ms in each direction for the reversed match and rematch. The first run recorded 625 and 924 delayed sends. This exercises the relay path. Direct WebRTC remained unavailable. The stock browser Duel timed out awaiting guest acceptance. Both browsers reached the local signaling server but offered zero ICE candidates even with the loopback flag.
- Test aids included restarts for dials, moving heroes, setting room time near its real deadline, extra health, carrying the relic, controlled game steps and pilots. The vote checks used two actual browser processes, an opening co-op run, and shared-step placement in a Vault room and on a door. The camera and HTML overlays ran in those clients with the 3D draw skipped.

## Regression evidence

| Scope | Independent result |
|---|---|
| Module tests | 163/163 across 12 files |
| Six modes in assisted Chromium | 44/44 across co-op, free-for-all, PvPvE, Possession, Arena and shared Teams. Neither earlier co-op nor Possession miss recurred. |
| Simulated group modes and joining diagnostics | 108/108 and 15/15 |
| Personnel File and Duel shop | 16/16 and 4/4 in assisted Chromium |
| HUD and deadlines | 13/13 and 7/7 |
| Barrage and state comparison | 14/14, including hit jolt ignored and health detected. The control failed only the jolt check at 13/14. |
| Assisted Duel | 18/18 twice, including reversed seats and a lobby rematch |
| Progression | Passed on the candidate. With the same new test in the old build directory, the Crawl sign check failed. |
| Door voting, secret routes and saved runs | 60/60, 26 PASS lines and 21 PASS lines, respectively |
| Sample controls, co-op sampler and Duel transfer | 43/43, 8/8 and 11/11 |
| Co-op rejoin simulation and profile merge | 31/31 and 13/13 |
| Prior fixes regression | 74/74 in audit3-final. The browser checks passed 7/7 on retry. |
| Workshop, Duos and Three.js fallback | Workshop 86/86 on retry. Duos and fallback passed. |
| Save guards | 6/6 blank and 6/6 slow on retry |

**Retry conditions.** The first full-draw title regression passed its phone checks, then timed out loading the desktop page. A second run saw both valid Resume buttons and hit their centers but the 1.2-second trial clicks timed out. Workshop also hit a navigation timeout. The first save-guard runs encountered navigation or Save now interaction timeouts. I repeated these checks with browser GPU compositing disabled, one raster thread and a no-op 3D renderer. The same assertions passed. I did not infer a save defect from a runner timeout.

### Public connection

I attempted co-op with two independent profiles on the public game. One test with the game frame held never linked. A full-render touch attempt ran out of time tapping the Host button. A further full-render run with the actual buttons activated through the DOM loaded the correct hash in both browsers. Across four observations 20 seconds apart, the host reported signaling available, 0 of 3 relay servers and no guest. No guest seat was accepted. The environment supplied only a loopback network interface. Keep T1-L1 open without assigning a game cause. T1-L2 still requires real devices.

### Rejoin detail

The simulated checks passed 31/31. In browser tests I applied traffic cuts to the isolated MQTT path. The first two-round batch that reached gameplay passed 24 of the 28 checks it reached. One reload timed out waiting for the shop, so six later assertions were never reached. Both 12-second cuts recorded a null guest Inspiration before disconnecting. In the first case the two sampled states were identical, but both lacked the live guest in the sampled step. The nine-second cuts passed. These observations do not demonstrate that a previously confirmed build was lost.

I repeated the failed cases individually without changing the assertions. I logged both seats and builds before and after the cut. Seed 1700 passed all 12 checks for the combined 12-second cut and shop reload. Seed 1701 passed all five checks for the repeated 12-second cut. Both clients showed Spark and Surge for seed 1700, and Tidal and Surge for seed 1701, before and after the respective cuts. The initial failures remain recorded. A more reliable test would require the opening picks to settle before recording the baseline.

### Remaining coverage

I ran targeted regressions and did not finish all 70 simulated suites. I did not reproduce the separate 15-minute charm and family-power kill observation or the historical early stops in `b-votes` and `b-shopcmd`. The longer lifecycle, recovery and prior-defect sweeps were still incomplete at the reporting cutoff. All totals above come from my own runs.

The validation run finished 15/16. The only failure was the absence of the old waiting-list fixture at its default location. I extracted the original `d6fdd2b:index.html` from Git and ran the migration section separately. The migration for guest seats 1–3 and its page-error check both passed. This was a separate fixture check.

The remaining work is scoped to sign placement and measurement reliability. Keep Audit 3 closed. Leave D01–D22, the existing balance questions and deferred Look work unchanged. Public transport and physical-device testing still need their own evidence.
