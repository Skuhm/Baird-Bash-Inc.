# BBI · Testing 1 · Round 5 fixes

**21 December 2026** · Base [488f8a1](https://github.com/Skuhm/Baird-Bash-Inc./commit/488f8a1) · Negative control [85da3a9](https://github.com/Skuhm/Baird-Bash-Inc./commit/85da3a9d9812449f4d88c258b67775f33e548a6e) (Round 4 implementation) · Implementation [3a04f6c](https://github.com/Skuhm/Baird-Bash-Inc./commit/3a04f6c47a45fb4572539647fe175ae54fabe030) with test-only follow-ups [2bc39d3](https://github.com/Skuhm/Baird-Bash-Inc./commit/2bc39d3), [9cd6234](https://github.com/Skuhm/Baird-Bash-Inc./commit/9cd6234f3173d6fd0728aec128622852d376c3ba) and [e22ad71](https://github.com/Skuhm/Baird-Bash-Inc./commit/e22ad71f61a79c4fef8b43487351f9f69f8df5d7) (online.cjs relay leg, after 717d219) · [Round 4 retest](BBI-Testing-1-Round-4-Retest.md) · [Round 4 fixes](BBI-Testing-1-Round-4-Fixes.md) · [Round 3 retest](BBI-Testing-1-Round-3-Retest.md) · [Play](https://skuhm.github.io/Baird-Bash-Inc./)

This is the implementer's record. It does not certify independent closure; the retest prompt in the final report is for that.

| Finding | Change | Deciding check (this build) | 85da3a9 |
|---|---|---|---|
| T1-01 · Barrage Halls first hint at 568×320 | When no height in the hint's own column is clear of the held stick, the same words are laid out at another measured width and moved across to the nearest clear place. Never hidden, cut or restyled; its own place returns on release. | Retest's exact contact, four-line condition established first: **6/6**. tests/rt/t1-hint-fit.cjs: **45/45** (seven font metrics, longer hints, seven constrained sizes, the six-size walk 3→2→1→0→1→2→3, dial chips unchanged). Six-size matrix in Noto Sans **61/61** and in the machine font **61/61**. | exact **4/6**; fonts **1/11**; six-size matrix in Noto **60/61** (568×320 room) |
| T1-06 · Refusal history lost on an exception (tests only) | matchedMove and shotRetry keep every completed try and record the interrupted one with its spot, stage and error. The movement reader is unchanged. | tests/b-duel-tries.cjs **14/14**; three browser Duels **22/22** each; fire-measure **85/85**, record controls **69/69**. | **7/14** |
| Network condition test configuration | setLink refuses the one-argument call; profiles are applied to the real peer labels, verified before each scenario and counted per link. Twelve test files used the wrong call. | tests/net-config.cjs **39/39**; tests/duel-settle-online.cjs **400/400** (four conditions × both host assignments × six kinds × eight offsets, 384 matches). | net-config **0/2** (old call accepted); the old duel-settle-online now stops at its first `setLink` |
| Harness cleanup | Real peer paths in online.cjs; jsdom `Range.getClientRects` stand-in; A8 on fixed route ids; ordered delivery in both network simulators; failure state recorded on Duel and sampler timeouts. | online.cjs **PASS** direct and over the local relay (every link on the expected path); coop-charms and coop-duos pass with no preload; A8 **5/5** deterministic; tests/rt/net-shim.cjs **2/2**. | old online.cjs fails on the host under `RELAY=1`; net-shim **0/2**; coop-charms and coop-duos stop on `getClientRects`; old A8 failed 1 of 3 runs |

| index.html at 3a04f6c (unchanged by the test-only follow-ups) | Value |
|---|---|
| Git blob | `718ffc4f16758135765425efd92fcf3d55b1bfe1` |
| SHA-256 | `81c733f2be5885994f43a06f1da184e5ba82b63baa9e7ec2f5d624a431bc7868` |
| Size | 2,564,495 bytes |

Deployment: the three implementation commits were pushed to main together (488f8a1..9cd6234). GitHub Pages run [50928660302](https://github.com/Skuhm/Baird-Bash-Inc./actions/runs/50928660302) for 9cd6234 completed with build, deploy and report-build-status all successful (23:47:51 to 23:48:58 UTC). GitHub's contents API returns blob `718ffc4f16758135765425efd92fcf3d55b1bfe1`, 2,564,495 bytes, for index.html at 9cd6234: the tested file. The live page could not be fetched from this environment (the proxy refuses skuhm.github.io with HTTP 403), so the served bytes were **not** compared directly. This record and the evidence folder are a separate documentation commit after 9cd6234; it does not change index.html.

Closed findings were run as regression only and none regressed: Duel result agreement (duel-settle 16/16, two-client 400/400, result-sync, browser Duels), T1-02 to T1-05 (UI 61/61 with T1-03 4/4, T1-04 17/17, T1-05 6/6; HUD 13/13; signs and co-op votes 105/105 in two fonts). The four-step settlement rule is unchanged. Audit 3 stays closed (audit3-defects 46/46, audit3-final 74/74).

## T1-01 · The Barrage Halls first hint and the held stick

### Reproduction

The retest's exact contact, in Chromium 131 with WebGL (SwiftShader), real CDP touch events and the game advanced only by its own steps: 568×320 touch landscape, a fresh Classic profile, Easy, the first Inspiration, Barrage Halls room 0 with its first hint, the arrival banner gone, no menu. Press (86,186), drag to (236,146), return to (86,216) without lifting, release; then the positive control at (86,170).

The hint has to be drawn in the retest's font. This machine's default sans-serif is Inter, in which the same words wrap to a 64 px box that fits below the stick (which is why Round 4's six-size run passed here). tests/rt/t1-hint-fit.cjs serves Noto Sans Bold for the page's own Rubik web-font request; the regression runs also point fontconfig's `system-ui` and `sans-serif` at Noto Sans. `CSS.getPlatformFontsForNode` reports `NotoSans-Bold` for the hint in both.

On 85da3a9 (`ONLY=exact`, `BUILD` = 85da3a9's index.html), every rectangle matches the retest's table:

| 85da3a9 | Lines | Words (l, t, r, b) | Stick base | Knob | Transform | Result |
|---|---|---|---|---|---|---|
| Before the contact | 4 | 12, 150, 158, 222 | none | none | none | clear |
| Press | 4 | 12, 150, 158, 222 | 30, 130, 142, 242 | 60, 160, 112, 212 | none | **overlap** |
| Far drag | 4 | 12, 222.42, 158, 294.42 | 125.89, 104.42, 237.89, 216.42 | 210, 120, 262, 172 | translateY(72.42px) | clear |
| Return, not lifted | 4 | 12, 150, 158, 222 | 78.44, 131.91, 190.44, 243.91 | 60, 190, 112, 242 | none | **overlap** |
| Release | 4 | 12, 150, 158, 222 | none | none | none | clear |
| Higher press | 4 | 12, 232, 158, 304 | 30, 114, 142, 226 | 60, 144, 112, 196 | translateY(82px) | clear |

The four-line condition is measured before anything is counted: 4 lines, 78 px with the 3 px margin, 73 px clear below the centred stick's padded base and 14 px above it (to the goal clock). Screenshot `t1-01/hint-fit-85da3a9-press-568x320-noto.png`: the gray knob sits over all four lines of "Hold ATTACK to shoot the way you face; drag off it to aim. The aim stays while you dodge." Result on 85da3a9: **4/6**, the press and the return fail.

### Root cause

hintStick (index.html 36891–36912 at 85da3a9) searched only vertical shifts of the hint in its own column, at the edges of the boxes beside it. When no shift fit between the stick, the clock and the screen edge, the loop ended without a change and the words stayed under the stick. The space needed depends on the font's metrics and line breaks, so a pass in one font did not carry to another.

### Repair (index.html, the only game change: 105 lines added, 5 changed)

| Where (3a04f6c) | Change |
|---|---|
| hintStick, 36896–36914 | The vertical search runs first, unchanged; a clear height is used exactly as before. When none fits, hintFit is called instead of leaving the overlap. The remembered fallback place is cleared whenever the hint or stick is not shown or no longer overlaps. |
| HINT_FIT and listeners, 36925–36927 | A measurement cache keyed by text, width, viewport and a generation that a resize or a finished font load advances. |
| hintBoxAt, 36929–36942 | Measures the words' own line boxes (Range client rects) at a given outer width, with the 3 px margin the layout uses, and counts the lines. |
| hintFit, 36943–37008 | The fallback, below. |
| signLayout, 37013 and 37048–37049 | Resets the hint's width each frame with its transform, and passes the dial chips' boxes on their pads and the other signs' own spots to hintStick. |

hintFit, when no height in the hint's own column is clear:

1. It keeps the previous fallback place while that stays clear, so a moving stick does not make the words jump.
2. Otherwise it tries the hint at its own width and at other widths (wider in steps of about 12 % up to 42 % of the screen or 230 px, narrower down to its min-content width or half its width), each measured as this browser draws it. For each width it tries places whose edges meet the screen's or an obstacle's edges, nearest first: moving across costs 1.6 per pixel, up or down 1, a change of width 0.6, and a place over another sign's own spot 40 more.
3. A place counts only when it is on screen (2 px inset) and clear of every box the layout reserves (stick base and knob, hero, HUD, thumb controls, network and vote lines) and of the dial chips on their pads. If no place is clear of the chips, the search runs again without the chips (they are then placed around it by their own unchanged rules).
4. If nothing on the screen is clear, the hint takes the place that covers the stick least, then everything else least. It is never hidden, cut, shrunk or dismissed.

The words, their size, weight, colour, shadow, letter spacing, line height and opacity never change; only the box's width and translate do. signLayout clears both every frame, so the hint's own place and width return the frame the stick stops covering it, or on release.

**Why this approach.** The vertical search stays the first choice, so every layout that fit before is drawn exactly as before (in the exact contact, Rubik never needed another width). The fallback measures the real rendered lines instead of assuming a height, which is what made Round 4's repair depend on the font. The chips keep their sizing and placement code; the hint only avoids their boxes.

On 3a04f6c the same contact: at the press the hint is laid out at 207 px in 3 lines and moved to words 12, 248, 213, 302 (`translate(0px, 98px)`); at the return to 12, 249.91, 213, 303.91 (`translate(0px, 99.91px)`); the far drag and the higher press keep Round 4's vertical shift; release restores its own place, width and look. Screenshots `t1-01/hint-fit-press-568x320-noto.png` and `t1-01/hint-fit-return-568x320-noto.png` (full WebGL): three lines below the stick base, clear of the knob, DASH and the hero.

### Permanent regression test: tests/rt/t1-hint-fit.cjs (new)

Chromium with WebGL, real touch, the game's own clock. Every reading uses tests/rt/sign-audit.cjs (the overlap audit that does not use the game's layout code) plus hint checks: shown; every word unchanged; look unchanged (size, weight, family, colour, shadow, letter spacing, line height, opacity); on screen; clear of the stick base and knob; not over the hero when moved; clear of every audited item; back in its own place and width once released.

| Scenario | What it does | 3a04f6c | 85da3a9 |
|---|---|---|---|
| exact | The retest's contact. Room state and font first, then the four-line condition (4 lines, 78 ± 1 px padded, less room below and above than that); only then are the 29 readings (22 held) counted. | 6/6 | 4/6 |
| fonts | The same contact in seven metrics: system font, Noto Sans Bold, Noto Sans ExtraBold, Rubik, Noto at 115 % and 130 % (size-adjust), Noto with a tall line gap (line-gap-override 45 %); and the game's two longest hints (154 and 127 characters) in Noto at 100 % and 130 %. Reached 4, 5, 6, 8 and 9 lines. | 11/11 | 1/11 (only Rubik) |
| grid | Seven sizes (568×320, 640×360, 667×375, 740×360, 320×568, 360×640, 375×667) in Noto at 100 % and 130 %: 9 presses over the stick's zone, each held, dragged and released (55 readings each). | 14/14 | not run |
| walk | All six sizes, a fresh profile's dial crossroads: one contact on the hint that never lifts walks a fixed route (up the middle, right to the wall, up along it, left along the far side) and back, every game step read; the pad count must go 3, 2, 1, 0 and back 1, 2, 3. | 12/12 | 12/12 (the map hint is short; Round 4 already moved it) |
| dials | 568×320 dial crossroads with the game's longest first-visit hint: four held contacts; the chips' sizes and places with the hint moved must equal those with the hint hidden. | 2/2 | not run |

**Why the walk was added.** tests/rt/t1-hint-stick.cjs steers by wall-clock time. On this loaded machine its "contact 2" walk did not get the pads out of view on any phone size (pad counts "3" at all five in Noto; partial in Inter); only the desktop saw 3>2>1>0>1>2>3. The same happens on 85da3a9, so it is a coverage gap, not a regression. The walk is driven by game steps and goes up the right wall, where the pads leave the view one by one even on the portrait phones (measured route, below), so the 3→2→1→0→1→2→3 contact is now covered at every size.

| Size | Pad counts seen on the walk (3a04f6c) | Readings (held) | Hint moved clear while held |
|---|---|---|---|
| 320×568 touch | 3>2>1>0>1>2>3>2>1>0>1>2>3 | 767 (758) | 758 |
| 375×667 touch | 3>2>1>0>1>2>3>2>1>0>1>2>3 | 767 (758) | 758 |
| 390×844 touch | 3>2>1>0>1>2>3>2>1>0>1>2>3 | 767 (758) | 758 |
| 568×320 touch | 3>2>1>2>3>2>1>0>1>0>1>2>3 | 767 (758) | 758 |
| 844×390 touch | 3>2>1>0>1>2>3 | 767 (758) | 758 |
| 1280×800 desktop | 3>2>1>0>1>2>1>2>1>0>1>2>1>2>1>0>1>2>3 | 491 (0: no stick on the desktop) | not applicable |

On the portrait phones the pads leave the view one by one going up the right wall and return one by one going left along the far side, then the reverse on the way back. The map hint "Pause (or M) shows your map" is short, so in the crossroads the vertical move always fits and no other width was needed (screenshots `t1-01/walk-far-390x844.png`, `walk-far-844x390.png`).

### Six-size matrix and co-op votes

| Suite | Noto Sans (retest font) | Machine font (Inter) | 85da3a9, Noto Sans |
|---|---|---|---|
| tests/rt/t1-hint-stick.cjs (six sizes: fresh profiles, Resume, three dials, gates, Break Room, Utility Closet, R&D, room hint) | 61/61 | 61/61 | 60/61: 568×320 room hint fails, 8 bad of 13 readings |
| tests/rt/t1-signs.cjs (includes a held thumb contact on both screens during shared co-op gate and door votes, 320×568 + 568×320, 375×667 + 844×390, 390×844 + 1280×800, and all six vote resolutions) | 105/105 | 105/105 | not run |
| tests/rt/t1-stick.cjs (Round 3 readings and the continuous 568×320 contact: 232 readings, 3>2>1>0>1>2>3, hint moved clear in 230 held) | PASS | PASS | not run (Round 4 control) |

### Separate finding S-01 (not repaired)

With Noto at 130 % and the game's two longest hints at 568×320, the hint's own place, with no stick held, runs off the bottom of the screen (words to y 357 and 334 on a 320 px screen). It is not a stick collision and happens the same way on 85da3a9 (`ONLY=fonts` on 85da3a9 records the same 7 readings per hint). The test records these readings as a separate finding and does not count them as passes or failures. Nothing outside the stick fallback was changed. Reproduce: `ONLY=fonts node tests/rt/t1-hint-fit.cjs /tmp/f` and read the two "separate finding" notes.

## T1-06 · Every measurement attempt kept (tests only)

### Reproduction

The retest's probe, verbatim, against 85da3a9's tests/rt/b-duel.cjs:

- Without the fault: three tries, indices 0, 1, 2, each "the Duel hero did not stay on the spot"; "no matched movement pair from 3 tries (0 compared)"; checks `[true,false,false]`.
- With the third `L.atF` throwing: `{"error":"timeout at third placement","ok":false,"tries":[]}`; checks `[true,false,false]`. The two completed refusals are lost.

The partial shot history has the same defect, reproduced on its own with a stub around shotRetry (one completed void try, then an exception on the second): 85da3a9 returns `[2, null, "not measured"]`, the completed try lost. Both probes and their output are in `tests/evidence/round5-2026-12-21/repro/` (`probe-retest.cjs`, `probe-shot.cjs`, `t1-06-probes.txt`).

### Cause

matchedMove and shotRetry kept their tries in a local array. An exception inside a try left the function and reached `guard()` (tests/rt/b-duel.cjs 276), which returned its fallback, `{ ok: false, tries: [] }` for movement and `NOSHOT` for shots, in place of the record of completed tries.

### Repair (tests/rt/b-duel.cjs only; tests/rt/fire-measure.cjs and every assertion unchanged)

| Where (3a04f6c) | Change |
|---|---|
| shotRetry, 101–116 | Each try runs in its own try/catch with a `cur = { k, stage }` record; `fn(k, mark)` reports its stage. On an exception the interrupted try is pushed (`interrupted: true`, stage, error) after every completed try, and the measure returns `valid: false` with `sum.error` ("interrupted at try k (stage): error") and `sum.tries`. Completed tries also carry `k`. |
| matchedMove, 201–251 | The whole measure runs in a try/catch. `cur` tracks the try in progress (`k`, spot, stage, and the solo hero's place, heading and quiet wait once known) through seven named stages: setup; placement (Duel hero moved in the shared simulation, at rest, solo hero on the spot); heading; quiet; measurement; comparison. On an exception it returns `ok: false`, the error, every completed try plus the interrupted one, and `unavailable` naming the stage and the numbers of completed and compared tries. |
| Shot call sites 331–332 (host) and 377–378 (reversed guest) | Pass `mark` for the placement and the shot window. Host and reversed guest use the same two functions, so both get identical protection. |

A measure that ends this way is never a pair: moveCheck still fails "a matched pair was measured", and the speed-agreement check is only evaluated on a valid pair, so it cannot pass without one.

### Permanent controls: tests/b-duel-tries.cjs (new)

Runs the driver's own matchedMove, shotRetry, guard, moveCheck and shot checks taken from its source text, with stubbed page reads, placements and measurements. `B_DUEL=<driver>` runs them against another driver.

| Control | 3a04f6c | 85da3a9 driver |
|---|---|---|
| movement: three ordinary refusals kept, measure unavailable, speed check cannot pass | pass | pass |
| movement: exception on the third placement after two refusals keeps both and records the interrupted try (spot, stage, error) | pass | **fail** (tries []) |
| movement: exception during the measurement after two refusals | pass | **fail** |
| movement: exception before any attempt (setup page read), recorded as the interrupted setup | pass | **fail** |
| movement: exception on the first placement, recorded with its spot, stage and error | pass | **fail** |
| movement: valid pair after two refusals is taken, refusals kept, every check passes | pass | pass |
| movement: valid pair whose speeds differ by more than 5 % fails the speed check | pass | pass |
| movement: a refused window is no pair; both later checks fail | pass | pass |
| shots: three void tries kept, shot check fails | pass | pass |
| shots: exception on the second try keeps the first and records the interrupted one | pass | **fail** (tries null) |
| shots: exception on the first try recorded, shot check fails | pass | **fail** |
| shots: valid try after a void one taken, void try kept | pass | pass |
| retest probe without the fault | pass | pass |
| retest probe with the third placement throwing | pass | **fail** |
| **Total** | **14/14** | **7/14** |

With the repair the faulted probe returns `ok: false`, `error: "timeout at third placement"`, tries k 0 and k 1 with their refusal reasons, then k 2 `{ spot: {x:3, z:0}, stage: "placement: the Duel hero moved to the spot in the shared simulation", interrupted: true, error: "timeout at third placement" }`; checks `[true,false,false]`.

### Three two-browser campaign Duels (tests/rt/b-duel.cjs)

Each run: Duel 1 with A hosting, Duel 2 with roles reversed under 60 ± 20 ms lab lag, then a lobby rematch under lag, each player its own Chromium process with WebGL, plus a solo Chromium control. **22/22 in each of the three runs.** Every try, refusal, firing observation and agreement result is in `b-duel-1/2/3/b-duel.json`.

| Run | Measure | Tries kept (refused) | Refusal reasons | Pair: start, heading; Duel / solo ratio | Shot window: tries, fires; withheld input fired; enemy shots in flight (Duel, solo) |
|---|---|---|---|---|---|
| 1 | Duel 1 host (A) | 1 (0) | none | (2.2, 9.95), heading 11; 0.908 / 0.908 | 1, 3; 0 / 0; [1, 0] |
| 1 | Duel 2 reversed guest (A), lab lag | 1 (0) | none | (2.2, 9.45), heading 9; 0.908 / 0.908 | 1, 4; 0 / 0; [5, 5] |
| 2 | Duel 1 host (A) | 1 (0) | none | (6.2, -0.55), heading 9; 0.908 / 0.908 | 1, 3; 0 / 0; [2, 5] |
| 2 | Duel 2 reversed guest (A), lab lag | 4 (3) | k 0: the Duel hero did not stay on the spot; k 29: starting positions differ, a window is not clear, something besides the stick acted on a hero; k 58: something besides the stick acted on a hero | (-3.3, -8.55), heading 4; 0.908 / 0.908 | 1, 4; 0 / 0; [4, 1] |
| 3 | Duel 1 host (A) | 1 (0) | none | (-3.3, 9.95), heading 4; 0.908 / 0.908 | 1, 4; 0 / 0; [1, 0] |
| 3 | Duel 2 reversed guest (A), lab lag | 3 (2) | k 0: starting positions differ, a window is not clear, something besides the stick acted on a hero; k 20: starting positions differ, a window is not clear, something besides the stick acted on a hero | (-3.8, -8.55), heading 4; 0.908 / 0.908 | 1, 3; 0 / 0; [0, 0] |

| Run | Duel 1 (A hosts): host / guest screen | Duel 2 reversed, lab lag: host / guest screen | Lobby rematch, lab lag: host / guest screen |
|---|---|---|---|
| 1 | Orange wins the duel / You win the duel! | You win the duel! / Blue wins the duel | Orange wins the duel / You win the duel! |
| 2 | Orange wins the duel / You win the duel! | Orange wins the duel / You win the duel! | Orange wins the duel / You win the duel! |
| 3 | Orange wins the duel / You win the duel! | You win the duel! / Blue wins the duel | Orange wins the duel / You win the duel! |

No run threw inside a measure, so no interrupted try was recorded in the live runs; the interrupted path is covered by the controls above. Ratios are distance over 30 played steps against the game's own speed (5.4); the absolute speeds were 4.905 on both sides in every pair.

## Network condition test configuration

### Reproduction

The retest's snippet on 85da3a9's tests/net-lab.cjs: `setLink({lat:40, jitter:8, loss:0.1})` stored the key `"[object Object]|"`, and `link("host","guest")` stayed `{lat:40, jitter:8, loss:0}`. tests/net-config.cjs with `B_NETLAB` set to that file fails the same way: the old call is not refused and the stored key is `"[object Object]|"`.

A search of the whole suite (`git grep -n "setLink(" -- tests` at 488f8a1) found the one-argument call in **12 files**, every one of which therefore ran on the default link whatever its comment said:

| File (488f8a1 line) | Intended profile | Peer labels it actually plays with |
|---|---|---|
| tests/duel-settle-online.cjs 79 | four named conditions | per room, see below |
| tests/duel.cjs 22 | 60 ms ± 12, 2 % | host, friend, host2, friend2 |
| tests/result-sync.cjs 18 | 40 ms ± 8, 1 % | host, g1, mw-host, mw-guest |
| tests/arena.cjs 85 | 60 ms ± 12, 2 % | P1, P2, P3, P2b, P1b |
| tests/possession.cjs 75 | 60 ms ± 12, 2 % | P1, P2, P3, P2b, P1b |
| tests/matches.cjs 74 | 60 ms ± 12, 2 % | P1 to P4 |
| tests/group-online.cjs 62 | 50 ms ± 10, 1 % | P1 to P4 |
| tests/coop-bots.cjs 96 | 60 ms ± 12, 2 % | solo, host, friend, lone |
| tests/coop-charms.cjs 99 | 60 ms ± 12, 2 % | host, g1, g2, g3 |
| tests/coop-duos.cjs 98 | 60 ms ± 12, 2 % | host, g1, g2, g3 |
| tests/duel-fallback.cjs 16 | 50 ms ± 10, 1 % | menu, host, guest |
| tests/reconnect.cjs 18 | 40 ms ± 8, no loss | host, guest |

Every other call in the suite (coop-rejoin, coop-services-online, coop-workshop, door-votes-online, group-online's cuts, join-diag, net-stress, reconnect's cut, rt/a-interrupt) already passed two labels and is unchanged.

### Repair (tests only; no production networking or gameplay changed)

| Where (3a04f6c) | Change |
|---|---|
| tests/net-lab.cjs setLink, 50–67 | Refuses anything but two different non-empty labels and an options object with the known keys `lat`, `jitter`, `loss`, `down` in range. The old call now throws a TypeError naming the misuse, so a wrong configuration stops the test. |
| profile, links, verifyLinks, 68–87 | Apply a profile to every pair of a list of labels; read back each pair's effective link and whether it was configured; verify a profile is in force on every pair. |
| Per-link counters, traffic and linkStats, 88–103 | Every send on every link (data channel, PeerJS connection, MQTT relay) is counted per sorted label pair: messages sent, simulated losses, relay messages, and the drawn one-way delay (min, max, mean). `unconfigured()` lists pairs that carried traffic without being configured. |
| useProfile, 578–591 | `useProfile(labels, profile, name)` applies and verifies the profile (throws if it is not in force) and returns a `report()` that, at the end of a test, checks: no traffic ran on an unconfigured link, losses were seen on a lossy profile once enough messages were sent, and none on a loss-free one. |
| probeLink, 594–612 | Sends a measured burst over one simulated RTCPeerConnection pair, used by the configuration controls. |
| The 11 tests above other than duel-settle-online | `useProfile([their labels], {the same profile}, name)` in place of the one-argument call, and an end-of-run check "network profile … in force on every link the test used". |
| tests/duel-settle-online.cjs | Rewritten configuration (the match logic, kinds and assertions kept): each condition × host assignment is its own room with its own peer labels (`A-<cond>-1`/`B-<cond>-1` with A hosting, `B-<cond>-2`/`A-<cond>-2` with B hosting); the effective link is verified before every match (a match whose link is wrong is failed, not played); each match records its link's sent and lost counts; each room checks its losses and delay range against the condition and that no link ran unconfigured. Kinds: host victory, guest victory, simultaneous draw, host out with guest 1 step later, guest out with host 2 steps later, host out with guest 5 steps later, at every offset 0–7 of an 8-step batch (so the close pairs fall both inside one 4-step block and across a block boundary). Every match after a room's first is a lobby rematch. |

### Configuration controls: tests/net-config.cjs (new)

Negative: the old one-argument call is refused and changes nothing; ten wrong calls are refused (one label, the same label twice, an empty label, no options, an array, an unknown key, loss 2, negative lag, non-numeric jitter, `down` as a string); a pair that was not configured fails verification and is reported as unconfigured once it carries traffic; a different profile fails verification; useProfile refuses a profile it cannot verify; a cut link fails verification and passes again once restored.

Positive, for each of the four conditions on its own pair: the profile reads back exactly; 3000 unreliable messages have drawn delays inside the condition's range, arrive no earlier than drawn (and no later than the burst's own sending time allows), and lose the configured fraction within 5 standard deviations, counted alike on the link and globally, lost messages never arriving; 400 reliable messages all arrive, in send order, simulated losses delivered late as resends; the profile's report finds it in force.

**Results.** 3a04f6c: **39/39** (log `b-net-config.log`). The arrival-time check allows the time the burst's own sends take (one turn of the event loop): a first version without that allowance failed once under load ("minimum: … seen on arrival 27 to 37 ms" against a 26 ms bound) while the drawn delays were exact; kept in the retries list. 85da3a9's net-lab (`B_NETLAB`): **0/2**: the old call is not refused (it stores `"[object Object]|"` and leaves host|guest at 40/8/0), and the functions to verify and measure links do not exist.

### Two-client Duel results under each condition (tests/duel-settle-online.cjs)

tests/duel-settle-online.cjs on 3a04f6c: **ALL PASS 400/400** in 1618 s: 384 matches (48 per room) and 16 room checks. Every match: both clients showed the result screen with the expected winner and title, the same new match id, no desync or error; the client that finished first sent no press after its result and the other finished by itself; one record on the winner's page and none on the loser's (none on either for a draw); no shards. Every match after a room's first was a lobby rematch. The link was verified before each match and each match's link counters are in `records/duel-settle-online.json`.

| Condition (one way) | A hosts: messages, losses, drawn delay | B hosts: messages, losses, drawn delay | Matches |
|---|---|---|---|
| Minimum: 1 ms, no jitter, no loss | 6811, 0, 1.0–1.0 ms | 6870, 0, 1.0–1.0 ms | 48 + 48 |
| 60 ms ± 12, 2 % loss | 7142, 162 (2.3 %), 48.0–72.0 ms | 6979, 137 (2.0 %), 48.0–72.0 ms | 48 + 48 |
| 80 ms ± 60, no loss | 7162, 0, 20.0–140.0 ms | 7084, 0, 20.0–140.0 ms | 48 + 48 |
| 40 ms ± 8, 10 % loss | 7391, 769 (10.4 %), 32.0–48.0 ms | 7292, 738 (10.1 %), 32.0–48.0 ms | 48 + 48 |

No link anywhere carried traffic without being configured. By kind, over all eight rooms:

| Kind | Matches | Result on both clients |
|---|---|---|
| Host victory | 64 | host (seat 0) wins |
| Guest victory | 64 | guest (seat 1) wins |
| Simultaneous draw, both runs lost at one step | 64 | draw |
| Close knock-outs within one 4-step block (1 or 2 steps apart) | 80 | draw |
| Close knock-outs across a block boundary (1, 2 or 5 steps apart) | 112 | the side out later wins (seat 1: 80, seat 0: 32) |

Raw example (loss, B hosts, offset 6): host out at 134, guest at 135, one 4-step block, both clients "draw", link 139 sent, 11 lost. Offset 7: guest out 151, host 153, across a block boundary, both clients seat 0, link 143 sent, 8 lost.

**Controls.** The unmodified 85da3a9 duel-settle-online.cjs run against the repaired net-lab now stops at once: `TypeError: setLink(a, b, options) needs two different peer labels, got [{"lat":1,"jitter":0,"loss":0},null]` at its line 79 (`b-dso-oldcall.log`); before, the same call passed silently on the default link. The other eleven repaired tests each end with a check that their profile was in force on every link they used and that losses were seen where the profile has loss: all pass (duel 246 losses, result-sync 12, coop-charms and coop-duos, matches 266, group-online 49, possession 72, arena 110, duel-fallback 80, coop-bots 12, reconnect 0 on a loss-free profile).

## Harness cleanup

### A · tests/online.cjs transport assertion

**Finding.** The test asserted `room.info().relay` on every player. `info()` describes the link to the host, and the host has no single host link, so the host always read `relay: false`: a `RELAY=1` run failed on the host whatever its links did (the retest saw the host's real peer list `[[true,"relay"]]`).

**Repair (tests/online.cjs).** Each player's own links are read with `room.peers()`: the host must have n − 1 live links and each guest one, every link must be connected and on the expected path (`relay` under `RELAY=1`, `direct` otherwise), `info().linked` must be true, and a guest's `info().relay` must agree with its link. Every player's paths are logged. The browser network differs by leg (added in a later test-only commit, [e22ad71](https://github.com/Skuhm/Baird-Bash-Inc./commit/e22ad71f61a79c4fef8b43487351f9f69f8df5d7)): the direct leg gets `--disable-features=WebRtcHideLocalIpsWithMdns` (as tests/rt/lab.cjs already does), so a direct link on one computer uses loopback candidates instead of an mDNS name; the relay leg gets `--force-webrtc-ip-handling-policy=disable_non_proxied_udp`, so no ICE candidate is gathered and no direct link can open, the network the retest described ("loopback-only … no ICE candidates"), and the game must fall back to the local relay. Without that, direct links open on this machine even under `RELAY=1`, and the relay is never exercised: the first relay run here failed the new assertion for exactly that reason ("a link is not relay", the Duel guest on `direct`), which also serves as a negative control for the new path check.

**Results.** Direct leg (`node tests/online.cjs`): **PASS**, all six modes (Duel 2 players, 3-way, free-for-all 4, Teams 4, shared co-op 4, Arena 4); every one of the 21 players' links was live and direct, each host had n − 1 links and each guest one (paths in `a-online.log`; again after the relay change, `i-online-direct.log`). 85da3a9's online.cjs direct also passed here, so its Round 4 first-join timeout did not reproduce on this machine; the mDNS flag is kept for consistency with tests/rt/lab.cjs.

Relay leg, run after the owner approved installing the broker packages on this machine only (aedes 0.51.3, websocket-stream 5.5.2, mqtt 5.17.0, the browser build the game loads; `RELAY=1 MQTT_PATH=…/mqtt/dist/mqtt.min.js node tests/online.cjs`): **PASS**, the same six modes; all 21 players' links live and on `relay`, each host with n − 1 links, each guest with one and `info().relay` true (`i-online-relay-3.log`). Negative control: 85da3a9's online.cjs with only the same no-direct-link browser flag added (`repro/online-85da3a9-relayctl.cjs`) fails at once on the host, `room.info().relay` false against true (`i-online-relay-ctl85.log`), the retest's finding.

### B · jsdom layout stand-in

**Finding.** jsdom has no `Range.prototype.getClientRects`. The vote line placement (voteSpot) calls it when a shared door vote shows, so co-op jsdom suites that reach a vote stopped with `SIGN_RG.getClientRects is not a function`; Round 4 needed an external preload.

**Repair (tests/net-lab.cjs makePage, 480–487).** In `beforeParse`, only when the window lacks it, `Range.prototype.getClientRects` returns an empty list (as an element's does in jsdom), counted in `NET.stats.rangeRects`; `getBoundingClientRect` gets the same treatment only if absent. Nothing is laid out in jsdom; real layout is checked only in Chromium (tests/rt/t1-signs.cjs, t1-hint-stick.cjs, t1-hint-fit.cjs). coop-charms and coop-duos report whether the stand-in was used and how often.

**Results.** With no preload, coop-charms and coop-duos **pass** on 3a04f6c (no page error, no desync, network profile in force); the stand-in was called 397 and 477 times. 85da3a9's own tree (its net-lab without the stand-in) stops both suites with `SIGN_RG.getClientRects is not a function or its return value is not iterable` at voteSpot (`b-coop-charms-ctl85.log`, `b-coop-duos-ctl85.log`).

### C · audit3-defects A8 route scenarios

**Finding.** A8 read its four scenarios from the one unseeded route a fresh run generated. Some routes have no Assignment that leads on to a later shop without an immediate one (the retest: 3 of 128; this machine: 17 of 256 random run ids, for example the stop types `smsmlsmmmmrbmbbssssmmssssbbrmcld`), so A8 failed at random, and its "no shop is left" scenario was optional.

**Repair (tests/audit3-defects.cjs 470–506).** The hint is read on the game's own generated map routes (`CampaignMap.forGame`, as a solo run builds its map, seeded by the run id) from fixed run ids `a8-route-0` upward, at most 64, until every scenario has occurred: an Assignment with a Utility Closet among its next stops, one whose next stops have none but which still reaches one, a stop from which no shop is left, and a Utility Closet. Every route searched is recorded with the scenarios it holds and the route each scenario was read on. All four are now required (the "no shop is left" one was optional before); a scenario that never occurs fails the check. The opening shop is still read on the fresh run's own route, and Classic with no route. Here every scenario occurs on `a8-route-0`.

**Results.** `audit3-defects.cjs`: **46/46**, A8 **5/5**, every scenario read on `a8-route-0` after 1 route. 85da3a9's A8, three runs: 6/6, 6/6, **5/6** (the third run's route had no later-shop Assignment: `found [true,false,true,true]`), the random failure the retest described.

### D · Duel and browser timing failures

Investigated causes, in order of what was established:

1. **Established harness cause: reliable channels delivered out of order in both network simulators.** A real reliable, ordered WebRTC channel (and a PeerJS reliable connection) never reorders.
   - tests/net-lab.cjs (jsdom): each message on an ordered link had its own timer for the link's running tail time; timers set from different turns of the event loop for nearby times can fire out of order. The 85da3a9 scheduling, run alone in Node at 80 ± 60 ms: **179 of 1500** delivered out of send order (`repro/order-node.txt`; 216 in an earlier run). Repair (net-lab.cjs 104–121 and the three ordered senders): one queue per ordered link in send order with one timer for its head; unordered channels keep a timer per message. A receiver's own error still surfaces as an uncaught error, as before.
   - tests/rt/lab.cjs NETSHIM (Chromium lab lag): one timer per message on reliable channels; on 85da3a9's lab.cjs, two real RTCPeerConnections on one page delivered a reliable channel **262 of 1500** out of order at 60 ± 20 ms and **324–325 of 1500** at 80 ± 60 ms. Repair (lab.cjs 37–45): the same per-channel queue. The fast lane (unordered) keeps per-message timers and may still reorder, as a real one may (248 and 273 of 1500 here). Permanent check: tests/rt/net-shim.cjs.
   - This makes the simulated network behave like the real one. Whether this reordering caused the Round 4 retest's two specific missing samples or the Duel invasion timeouts cannot be shown after the fact; neither has recurred in this round's runs (results below).
2. **Investigated, not established: received inputs cleaned up before a late read.** The game keeps a seat's received inputs only down to `min(confirmed, that seat's known, this step, a match's settled low) − 60` and cleans up at most every 500 ms. A sample read late could find an input already released. The sampler now records, when an input is missing, that bound per seat, when the clean-up last ran, and for each missing input whether it lies below the bound and whether it is still held, plus when the auto reader was set and how many polls it took (tests/sample-gate.cjs 101–123; modes-browser.cjs passes them into its "differing or incomplete sample" note). No check was changed.
3. **Diagnostics for the Duel invasion timeouts.** The retest's failed runs had no finish flags or titles. tests/duel.cjs now records, on any failure, every page's step, settled and confirmed steps, each seat's known input, finish state and result, the result screen and title, scene, area, the page's own hero's health, every hero's run, health and status, the bag, gold and visit state, and the network link counters (`failState`, `failNet` in its evidence file). tests/mw-lab.cjs's settle wait (used by the multi-world samples) now throws with the same per-page state, including rollback and stall state. No deadline or assertion changed.

**Results.** tests/rt/net-shim.cjs: **2/2** on 3a04f6c (0 of 1500 out of order at 60 ± 20 and at 80 ± 60; the fast lane reordered 248 and 273, as an unordered channel may); on 85da3a9's lab.cjs **0/2** (268 and 298 of 1500 out of order in this run). tests/duel.cjs, which timed out four times in the Round 4 retest, passed **ALL OK** in 414 s on the first run here (no failure state was recorded because nothing failed). tests/modes-browser.cjs passed **44/44** on the first run; no sample was incomplete, so the new sampler diagnostics did not fire. The Round 4 missing received-input samples therefore did not recur, and their cause is not established beyond the reordering above.

**Two further harness timing faults found under load in this round:**

- **tests/rejoin-browser.cjs, the opening picks (repaired, test only).** Under load the first run failed 2 of 17 (cut9: "the friend's hero keeps the build it had" with the friend's Inspiration null before and after, and "both keep moving" with 24 steps in 2 s against the 30 it requires), and a rerun failed 2 of 17 the same way in reload and cut12. picks() returned on the first round in which no page offered a pick; the friend's opening pick reaches its page only after the host's step settles, so on a slow machine the friend could be left without an Inspiration, and the build check then compares two nulls. picks() now ends once nothing is offered and every seat's hero has its Inspiration, within its same 40 rounds; no assertion or deadline changed. The next run passed **17/17**.
- **tests/arena.cjs (not changed).** The first run, at the heaviest load, failed "with both in the center, P1 and P2 can hurt each other" and then timed out on the contested pick: its failure state shows P2 already out of the match ("You are out of the match"), having stood in the center through its hazards while P1's walk ran slow. Two reruns at lower load passed **48/48** and **48/48**. The Round 4 retest also saw one Arena timeout. The probable cause is the test's timing (P2 unprotected while waiting), recorded here; no aid was added, so the check is unchanged.

## Regression

All on the committed index.html (blob `718ffc4f16758135765425efd92fcf3d55b1bfe1`) with the tests at 9cd6234 (the jsdom and browser suites ran on the tests of 3a04f6c plus 2bc39d3; t1-hint-fit and rejoin-browser on 9cd6234's versions). Browser suites ran in Chromium 131 headless shell with full WebGL (SwiftShader, final GPU draw included); jsdom suites ran over tests/net-lab.cjs.

| Suite | Result |
|---|---|
| tests/rt/t1-hint-fit.cjs (new, Noto) | 45/45 (exact 6/6, fonts 11/11, grid 14/14, walk 12/12, dials 2/2) |
| tests/rt/t1-hint-stick.cjs | 61/61 in Noto Sans; 61/61 in the machine font |
| tests/rt/t1-signs.cjs | 105/105 in Noto Sans; 105/105 in the machine font (held contacts during shared gate and door votes, all six resolutions) |
| tests/rt/t1-stick.cjs | PASS in both fonts: the Round 3 readings and the continuous 568×320 contact (232 readings, 3>2>1>0>1>2>3, moved clear in 230 held) |
| tests/rt/t1-ui.cjs | 61/61 (T1-02 12, T1-03 4/4, T1-04 17/17, T1-05 6/6) |
| tests/t1-hud.cjs | 13/13 |
| tests/fire-measure.cjs | 85/85 (twice); `FM_RECORDS_ONLY=1` 69/69 (twice) |
| tests/b-duel-tries.cjs (new) | 14/14 |
| tests/rt/b-duel.cjs | 22/22, 22/22, 22/22 (three full runs) |
| tests/duel-settle.cjs | 16/16 full grid; quick grid with `BUILD` = 85da3a9 16/16 (the Duel repair is already in 85da3a9: regression only) |
| tests/duel-settle-online.cjs | 400/400 |
| tests/net-config.cjs (new) | 39/39 |
| tests/rt/net-shim.cjs (new) | 2/2 |
| tests/result-sync.cjs | ALL OK, profile in force (12 simulated losses) |
| tests/duel.cjs | ALL OK (414 s), profile in force (246 losses) |
| tests/duel-browser.cjs | 34/35 on the first run under load (one play-event check, below); rerun ALL OK 35/35 |
| tests/modes-browser.cjs | 44/44 (co-op, free-for-all, PvPvE, Possession, Arena, Teams; two and three browsers; no desync) |
| tests/online.cjs | direct PASS and relay PASS (`RELAY=1`, local aedes broker): six modes each, 21 links live and on the expected path |
| tests/coop-charms.cjs, tests/coop-duos.cjs | pass with no preload (stand-in called 397 and 477 times) |
| tests/audit3-defects.cjs | 46/46 (A8 5/5) |
| tests/audit3-final.cjs | 74/74 |
| tests/progression.cjs (browser) | 46/46 |
| tests/save-guard-browser.cjs | 6/6 |
| Node test runner, `node --test *.test.cjs` | 163/163 |
| pvp-test.cjs | PASS |
| Multiplayer and rollback (jsdom) | matches ALL OK; group-online 22/22; group-modes 108/108; possession 29/29; arena 48/48 on rerun (first run failed under load, see below); duel-transfer 11/11; duel-fallback ALL OK; pvp-credit 6/6; pvp-settings 28/28; battle-equiv 7/7; authority 5/5; net-stress all scenarios; online-bots, coop-bots ALL OK; join-diag pass |
| Recovery, rejoin, lifecycle | recovery-combat 13/13; recovery-defects 11/11; recovery-sweep 18/18; coop-rejoin 31/31; rejoin-browser 17/17 after the picks repair (two earlier runs 15/17 under load, see below); reconnect 6/6; lifecycle-sweep 32/32 (3 notes) |
| Progression and save integrity | validation-defects 16/16 (with its d6fdd2b fixture); map-progression, map, map-debt 6/6; durable-p09 7/7; durable-rewards 9/9; persistence ALL OK; profile-merge 13/13; run-resume pass; workshop 86/86; coop-workshop pass; economy-p1 5/5 |
| Other module and content suites | audit2-cases, audit3-browser 7/7, batch3 19/19, batch4 10/10, coop-sampler 8/8, coop-services 68/68, coop-services-online 25/25, door-votes 60/60, door-votes-online 19/19, duos, followup-defects 26/26, invasions 66/66, metrics (0 page errors), mystery, node-content 11/11, personnel, piece-activation 53/53, reaudit-defects 29/29, review-defects 23/23, revision, risk, rival-effects 119 pieces, rival-hits, rival-paths 9/9, rival-sweep 119 pieces, rnd-limits, rnd-lounge, route-modes 5/5, sample-controls 43/43, secrets, services, solo-smoke, stops, three-fallback: all pass. charm-balance, net-load, net-probe and service-counts are measurements (exit 0, figures in their logs). webrtc-diag: ran; its finding is unchanged (loopback-only networks offer no ICE candidates) |

## Negative controls on 85da3a9

Each Round 5 repair, checked against 85da3a9's build and, for test repairs, 85da3a9's own test files (`git archive 85da3a9 index.html tests`).

| Repair | Check | 85da3a9 | This build |
|---|---|---|---|
| T1-01 | t1-hint-fit `ONLY=exact` (the retest's contact, four lines) | 4/6: press and return overlap | 6/6 |
| T1-01 | t1-hint-fit `ONLY=fonts` | 1/11: only Rubik fits | 11/11 |
| T1-01 | t1-hint-stick in Noto Sans | 60/61: 568×320 room hint, 8 bad of 13 readings | 61/61 |
| T1-01 | t1-hint-fit `ONLY=walk` (coverage, not a defect control) | 12/12 (the map hint is short; Round 4 already moved it) | 12/12 |
| T1-06 | b-duel-tries with 85da3a9's driver | 7/14 | 14/14 |
| T1-06 | the retest's probe, faulted | `tries: []` | 2 refusals + interrupted try |
| T1-06 | shot-history probe, faulted | `tries: null` | 1 void try + interrupted try |
| Network configuration | net-config with 85da3a9's net-lab | 0/2: old call accepted, no verification | 39/39 |
| Network configuration | 85da3a9's duel-settle-online.cjs on the repaired net-lab | ran silently on the default link before; now stops with a TypeError at its `setLink(COND[c])` | 400/400 (repaired test) |
| 4A online.cjs transport | `RELAY=1`, direct links prevented: 85da3a9's test | fails on the host (`info().relay` false) | PASS, 21 links on relay |
| 4B jsdom stand-in | coop-charms and coop-duos from 85da3a9's tree | both stop on `getClientRects` | both pass |
| 4C A8 | 85da3a9's A8, three runs | 6/6, 6/6, 5/6 (no later-shop route) | 5/5 deterministic |
| 4D ordered delivery | net-shim with 85da3a9's lab.cjs | 0/2 (268 and 298 of 1500 out of order) | 2/2 (0 of 1500) |
| 4D ordered delivery | 85da3a9's net-lab scheduling, alone in Node, 80 ± 60 ms | 179 of 1500 out of order | queue: in order (net-config reliable checks) |

The previous rounds' controls still hold where they apply: the Round 4 Duel controls (24afa36, c5db485) are unchanged because the Duel code is unchanged, and t1-stick's continuous contact passes here as it did on 85da3a9.

## Failures, retries and test aids

Every failure below is kept in its log; none was dropped from a total, and none was rerun until green without a recorded cause.

- **t1-hint-fit, first versions.** The reading count was set to 28 and the exact scenario made 29 readings (the reading before the contact): count corrected. The look check failed during the hint's 0.3 s fade-in (opacity 0.98): reference readings now wait 500 ms. With Noto at 130 % and the two longest hints, the hint's own place (no stick) left the screen: classified as the separate finding S-01, recorded and not counted. At 130 % the dial chip "◆" was reported cut off (chip sizing at that font size is unchanged and out of scope): the dials scenario uses Noto at 100 %.
- **t1-hint-fit walk, first routes.** A route left along the pads' row walked onto the Personnel File desk (the menu opened at x −1.19); a route up the middle and left kept the pads in view on the portrait phones; a route up the right wall left one pad in view at 568×320. A scratch grid that placed the hero by test aid gave wrong pad counts (the camera does not follow a placed hero at once) and was dropped. The final route (up the middle, right to the wall, up it, left along the far side) reaches 3>2>1>0>1>2>3 at every size; the scratch probes are in `repro/walk/`.
- **net-config, first version.** "minimum: unreliable channel … seen on arrival 27 to 37 ms" against a fixed 26 ms bound, while the drawn delays were exactly 1 ms: the 3000 sends take one turn of the event loop (10–21 ms here) before any delivery can run. The bound now adds the measured sending time. 39/39 on three consecutive runs after.
- **net-lab ordered queue, first version.** It caught a receiver's error and dropped it, where the old per-message timers let it surface as an uncaught error. Corrected in 2bc39d3 before the jsdom regression ran (only duel-settle, which does not use net-lab, had started).
- **duel-settle-online draw wording.** Draw lines said "one record on the winner's page" while the check required none on either page; wording corrected in 2bc39d3 (the check was always right).
- **arena, first run 33/34 then a timeout** (heaviest load): P2 was out of the match before the center check. Reruns 48/48 and 48/48. See Harness cleanup D.
- **rejoin-browser, two runs 15/17** under load: the friend's opening pick was skipped. Harness race repaired in tests/rejoin-browser.cjs; 17/17 after. See Harness cleanup D.
- **duel-browser, first run 1 failure** under load: "an equipped charm and a family power changed the same hit, and it killed a foe that hit would have left standing without either" saw 63 hits with both a charm and a family power but none decisive (the sampled hits show `charms: []`). The check waits for a play event that the in-page pilot may or may not produce; duel-browser uses neither tests/rt/lab.cjs nor tests/net-lab.cjs, and the hint change only acts while a touch stick is shown. Rerun: ALL OK, 35/35, the decisive charm-and-family hit observed.
- **t1-hint-stick "contact 2" pad counts.** On every phone size the wall-clock-bound walk saw only "3" in Noto Sans (partial sequences in Inter); the same on 85da3a9. Not a failure of the suite (the counts are recorded, not required); covered by the new step-driven walk.

**Test aids** (all labelled in the records): restarting a fresh Map run until the opening crossroads hosts the three dials; entering Barrage Halls directly from a Classic run with the first-visit tips reset and the hero given health the room cannot take; the game's two longest hints put in place of a room's own hint (fonts and dials scenarios); served web fonts and fontconfig aliases in place of a phone's fonts; the matched open-floor placement, quiet-moment wait and medic of the browser Duel (unchanged from Round 4); scheduled knock-outs through the game's `window.__RB.atF` hook in the two-client Duel; the jsdom `Range.getClientRects` stand-in. No test sets a winner, a result or an input.

## Environment and unavailable coverage

- **Machine.** A cloud container with 4 CPUs and no GPU. Node 22.24.0; Playwright 1.49.1; jsdom 26; peer; PeerJS 1.5.5; three.js 0.128.0; `@fontsource/noto-sans` and `@fontsource/rubik` for the served fonts; Chromium 131.0.6778.33 headless shell (Chrome for Testing). The machine's default sans-serif is Inter; Noto Sans was installed in the user's font folder and selected with a fontconfig file for the Noto runs.
- **Rendering.** Every browser suite drew with full WebGL through SwiftShader, final GPU draw included; the visual acceptance screenshots for T1-01 come from those runs. No renderer that skips the final draw was used.
- **Touch.** CDP `Input.dispatchTouchEvent` into the game's own touch handler. **No physical phone was available: real devices, other browser engines (Safari, Firefox) and other installed system fonts are NOT VERIFIED.** The served font variants (Noto, Noto ExtraBold, Rubik, size-adjust 115 % and 130 %, tall line gap) stand in for other fonts; they are not a device test.
- **Network.** jsdom multi-client suites run over the simulated network in tests/net-lab.cjs; Chromium multi-browser suites use a local PeerServer and real WebRTC on one machine (tests/rt/lab.cjs adds the lab lag). **The public PeerJS server, TURN, public MQTT relays and real separate networks are NOT VERIFIED.**
- **tests/online.cjs relay leg.** Run after the owner's yes, with aedes 0.51.3, websocket-stream 5.5.2 and mqtt 5.17.0 installed on this machine only (not added to the repository). It covers a local broker on one machine, with direct links prevented by a browser flag; public MQTT relays are still NOT VERIFIED.
- **GitHub Pages.** The Actions run and the committed blob were checked through GitHub's API. **The served page itself was not reachable** (proxy 403 for skuhm.github.io), so served-file identity is NOT VERIFIED from here.
- **Load.** Up to four lanes of suites ran at once on 4 CPUs (load average up to about 20 at peaks). Timing failures seen under that load are listed with their reruns above; none was rerun until green without a recorded cause.
- **Remaining coverage notes.** S-01 (the hint's own place off-screen at 130 % with the two longest hints) is recorded, not repaired. The legacy t1-hint-stick contact-2 walk is wall-clock bound and recorded only; the 3→2→1→0→1→2→3 contact is covered by the step-driven walk.

## Raw evidence

`tests/evidence/round5-2026-12-21/` holds every suite's log from these runs (`logs/`), each suite's JSON record (`records/`), the scratch probes and their output (`repro/`), and the key screenshots (`t1-01/`). The full set with every screenshot is also kept outside the repository in the project's evidence folder. The JSON records keep every reading, try, refusal, link counter and match.

### Reproduction commands

Node 22 with Playwright 1.49.1, jsdom 26, peer, PeerJS 1.5.5 and three.js 0.128.0 on `NODE_PATH`; `CHROMIUM_PATH` and `CHROME_PATH` set to a Chromium headless shell (131.0.6778.33 here). For the retest's font, point fontconfig at Noto Sans for `system-ui` and `sans-serif` (`FONTCONFIG_FILE`, a fonts.conf that aliases both to Noto Sans); tests/rt/t1-hint-fit.cjs serves its own fonts and needs no setup.

```sh
mkdir -p /tmp/c85 && git archive 85da3a9 index.html tests | tar -x -C /tmp/c85     # the negative-control tree (build and tests)

# T1-01
node tests/rt/t1-hint-fit.cjs /tmp/hint-fit                                        # 45/45 (exact, fonts, grid, walk, dials)
ONLY=exact BUILD=/tmp/c85/index.html node tests/rt/t1-hint-fit.cjs /tmp/hint-fit-85 # control: 4/6 (press and return overlap)
ONLY=fonts BUILD=/tmp/c85/index.html node tests/rt/t1-hint-fit.cjs /tmp/hint-fit-85f # control: 1/11 (only Rubik fits)
ONLY=walk WALK=390x844,568x320 node tests/rt/t1-hint-fit.cjs /tmp/walk              # the six-size walk, two sizes
FONTCONFIG_FILE=<noto fonts.conf> node tests/rt/t1-hint-stick.cjs /tmp/hs-noto      # six sizes in Noto Sans
FONTCONFIG_FILE=<noto fonts.conf> BUILD=/tmp/c85/index.html node tests/rt/t1-hint-stick.cjs /tmp/hs-noto-85   # control
node tests/rt/t1-hint-stick.cjs /tmp/hs                                             # six sizes, machine font
FONTCONFIG_FILE=<noto fonts.conf> node tests/rt/t1-signs.cjs /tmp/signs-noto        # held contact during shared co-op votes
node tests/rt/t1-stick.cjs /tmp/stick                                               # continuous 3>2>1>0>1>2>3 contact

# T1-06 (tests only)
node tests/b-duel-tries.cjs                                                         # 14 checks
B_DUEL=/tmp/c85/tests/rt/b-duel.cjs node tests/b-duel-tries.cjs                     # control: 7/14
node tests/fire-measure.cjs && FM_RECORDS_ONLY=1 node tests/fire-measure.cjs        # 85 and 69
node tests/rt/b-duel.cjs /tmp/b-duel-1                                              # browser Duel: reversed host, lab lag, rematch (run 3 times)

# Network test configuration
node tests/net-config.cjs                                                           # 39 checks
B_NETLAB=/tmp/c85/tests/net-lab.cjs node tests/net-config.cjs                       # control: the old call is not refused
EVIDENCE=/tmp/dso.json node tests/duel-settle-online.cjs                            # 4 conditions x 2 host assignments
node tests/rt/net-shim.cjs && LAB=/tmp/c85/tests/rt/lab.cjs node tests/rt/net-shim.cjs   # control: reliable channel reordered

# Harness
node tests/online.cjs                                                               # direct
RELAY=1 MQTT_PATH=<mqtt@5.17.0>/dist/mqtt.min.js node tests/online.cjs              # relay: needs aedes@0.51 and websocket-stream
RELAY=1 MQTT_PATH=... node tests/evidence/round5-2026-12-21/repro/online-85da3a9-relayctl.cjs   # control: fails on the host
node tests/coop-charms.cjs && node tests/coop-duos.cjs                              # no preload
(cd /tmp/c85 && node tests/coop-charms.cjs)                                         # control: stops on Range.getClientRects
SECTIONS=A8 node tests/audit3-defects.cjs
(cd /tmp/c85 && SECTIONS=A8 node tests/audit3-defects.cjs)                           # control: random route, may miss a scenario
node tests/rejoin-browser.cjs                                                       # 17 checks
```

## Scope

No economy, balance, difficulty, progression, PvP rule, Duel draw granularity, combat, movement, damage, firing rate, character speed, bot fill, allegiance, restoration, power or charm cap, Workshop design or cost, voting rule, map topology, physical exit, Look asset or deferred phase changed. The only game change is the hint layout fallback in index.html. No production networking changed (tests/net-lab.cjs and tests/rt/lab.cjs are test simulators). Audit 3 stays closed. D01–D22 stay open and unchanged; D20 stays deferred. No historical testing or audit report was edited.
