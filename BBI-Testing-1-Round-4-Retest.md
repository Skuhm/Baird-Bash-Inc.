# BBI · Testing 1 · Round 4 independent retest

21 December 2026 · [Implementation 85da3a9](https://github.com/Skuhm/Baird-Bash-Inc./commit/85da3a9d9812449f4d88c258b67775f33e548a6e) · [Main at bc337f2](https://github.com/Skuhm/Baird-Bash-Inc./commit/bc337f236e6f8eb12aed5c276c9c0c4f3b188085) · [Round 4 fixes](BBI-Testing-1-Round-4-Fixes.md) · [Round 3 retest](BBI-Testing-1-Round-3-Retest.md)

| Item | Status | Deciding evidence |
|---|---|---|
| Duel result agreement | **CLOSED** | Both directions together resolved all 104 confirmed cases. All 96 two-client matches with verified link settings agreed. The original failing rows needed no extra press. |
| T1-01 | **OPEN** | The continuous Map case is fixed. The four-line Barrage Halls hint still overlaps the stick at 568×320. |
| T1-06 | **OPEN, test only** | The reader now rejects the bad windows and all six live speed pairs were valid. A later exception can erase the earlier refusal history. |
| T1-02 through T1-05 | **CLOSED** | No regression found in the tested signs, votes, timer, title or join directions. |

**Test coverage issue.** The repository's online settlement test does not apply its named network settings. I applied and verified the intended settings in a separate run with both host assignments. The test wiring remains open independently of the game fix.

The implementation, checkout and [public page](https://skuhm.github.io/Baird-Bash-Inc./) returned identical game bytes. I fetched the page with curl through the workspace proxy (HTTP 200, TLS verification disabled for the proxy). Git blob `d4a2567783dddcb31dedaabb330d77cc657c8b8d`. SHA-256 `76f1afe5cf740dd9f20bd4b3e6adaccb082910815a7dc3df438977b852bec0cd`. I tested the local copy. Control files matched the implementations at 24afa36 and c5db485. The diff from 007795a through bc337f2 contains the fixes report, the game and eight tests or test helpers.

## Duel result agreement

### Exact Round 3 reproductions

I ran the [previous report's script](BBI-Testing-1-Round-3-Retest.md) separately from the new tests. In a two-seat Duel with seed 1022, knock out world 1 at K and feed neutral remote input only through C. Read after K + 90 ticks and 240 more ticks at the cap. Both readings agreed. Only then feed one diagnostic press and tick twice. The triples below are local frame / confirmed input / settled boundary. Both older builds gave identical triples.

| K, C | 85da3a9 before extra press | 24afa36 and c5db485 before extra press | Controls after extra press |
|---|---|---|---|
| 65, 71 | 69 / 71 / 68, seat 0 | 111 / 71 / 64, stalled | 112 / 72 / 72, seat 0 |
| 69, 75 | 72 / 75 / 72, seat 0 | 72 / 75 / 72, seat 0 | unchanged |
| 3313, 3319 | 3317 / 3319 / 3316, seat 0 | 3359 / 3319 / 3312, stalled | 3360 / 3320 / 3320, seat 0 |

No desync or simulation error. The extra press changed no winner on the candidate.

### Independent boundary sweep and draw assessment

I reset a lab page between cells, cleared scheduled events and ran the survivor as each seat. For the guest view only, the scratch lab starter used `st.local=0; rbBegin(st,1)` in place of the host startup. No change to settlement, frame advancement or input decoding. Eliminate the remote world at each K from 80 through 87. Stop remote input at K plus each of 1, 2, 3, 4, 5, 7, 8 and 9. Run K + 230 ticks. Require the complete four-step block before deciding and check the boundary every tick.

| Survivor | Confirmed wins on 85da3a9 | Confirmed wins on 24afa36 | Incomplete blocks held open on both |
|---|---:|---:|---:|
| Host | 52/52 | 38/52 | 12/12 |
| Guest | 52/52 | 38/52 | 12/12 |

For the close pairs I lost the remote seat at K = 96…103 and the local seat at K + 1 with remote inputs steady or in bursts of 9 or 13. Both seats gave the expected outcome in all 48 candidate runs. At 102/103 both drew. At 103/104 the candidate gave the local seat the win all three ways. The control gave the local seat the win with steady input and a draw in both bursts, in both seat arrangements.

**Rules assessment.** I accept this as a deterministic settlement repair under the existing four-step unit. It preserves same-block ties, including simultaneous knock-outs. It does change some observable results that used to depend on packet delivery, including some old draws. An adjacent pair can draw at 102/103 and produce a winner at 103/104 despite the same elapsed time. The block alignment determines the tie. [MULTIPLAYER.md](MULTIPLAYER.md) calls for testing simultaneous eliminations and draws but specifies no different window. A switch to exact-step ties or an elapsed-time rule would need a separate rules decision.

**Source review.** [rbFrame](https://github.com/Skuhm/Baird-Bash-Inc./blob/85da3a9/index.html#L31403-L31425) still stops stepping a finished client and calls settlement on a pending match even with zero steps available. [mwAfterSim](https://github.com/Skuhm/Baird-Bash-Inc./blob/85da3a9/index.html#L32344-L32355) forces replay when confirmation stands still. The per-match `cfSeen` resets at build time. [mwFok and mwBg](https://github.com/Skuhm/Baird-Bash-Inc./blob/85da3a9/index.html#L32263-L32269) cap replay at the smaller of the confirmed and played frames rounded down to four. `mwState` excludes events at or above `MW.ok`. [mwDecided and mwEval](https://github.com/Skuhm/Baird-Bash-Inc./blob/85da3a9/index.html#L32212-L32232) count earliest eliminations strictly before each successive block boundary and stop at one remaining team or none. Possession still dispatches to `pzEval` first. I found no fabricated input, unconfirmed win, timeout award, rollback change or weakened desync check.

**Repository grid.** `node tests/duel-settle.cjs` returned 16/16, including 136 confirmed cells, 24 held open, 104 close pairs at three delivery cadences and the seven mode sweeps (Duel, three- and four-way FFA, separate and shared Teams, PvPvE and Arena). Both older quick grids returned 6/16, failing the same two deterministic rows, the confirmed sweep, both close-pair checks, Duel, both FFA sizes and both Teams variants.

### Two-client coverage and an open test issue

**OPEN — network profiles in the repository test.** [duel-settle-online.cjs line 79](tests/duel-settle-online.cjs#L79) calls `setLink(COND[c])`. [net-lab.cjs lines 46–53](tests/net-lab.cjs#L46-L53) expects `setLink(a,b,options)`. To reproduce, run this from the repository root.

```js
const {NET, setLink, link} = require('./tests/net-lab.cjs')
setLink({lat:40, jitter:8, loss:0.1})
console.log(NET.links, link('host','guest'))
```

The stored key was `'[object Object]|'`. The actual host/guest link stayed at `{lat:40,jitter:8,loss:0}`. The labels in the stock run cannot establish zero lag, jitter or packet loss. The same one-argument pattern appears in `duel.cjs` and `result-sync.cjs`. Their functional results are reported separately.

**Independent rerun.** I used a scratch copy of the two-client driver with two independent jsdom pages per room. For each profile and ordered pair [A,B] and [B,A], call `setLink(labels[0],labels[1],COND[c])` before hosting. Inspect `link(...labels)` and the change in `NET.stats.lost`. Run offsets 2 and 3 for both host assignments, removing the odd-offset skip. Use the five stock scenarios and add host out at F with guest out at F + 1. Clear `window.__RB.atF` each match. Check both SIDs as well as the original assertions. The simulated network floors delay at 1 ms.

| Effective link, one way | A hosts | B hosts | Loss events A / B |
|---|---:|---:|---:|
| 1 ms, no jitter or loss | 12/12 | 12/12 | 0 / 0 |
| 60 ± 12 ms, 2% loss | 12/12 | 12/12 | 12 / 20 |
| 80 ± 60 ms, no loss | 12/12 | 12/12 | 0 / 0 |
| 40 ± 8 ms, 10% loss | 12/12 | 12/12 | 84 / 101 |

All 96 match IDs were distinct. All 96 pairs reached the expected result screens, including 88 rematches. The first observed finisher's own input boundary was unchanged at the final read. In each decisive Duel there was one matching PvP record on the winner and none on the loser. Draws wrote no win. No shard increases, simulation errors or desyncs. The simulator delays reliable packets selected for loss and drops unreliable ones. These counts measure the configured simulated paths. Heavy concurrent runs also affected wall-clock timing. I counted 217 simulated loss events.

**Raw example.** Reversed 10% loss, match 1658118045, host scheduled out at 123, guest at 124. Both read `win=1, at=123, out=[[0,123]]`. Host frame 142, “Orange wins the duel”, own input 145 at first result and still 145 after guest finish. Guest frame 160, “You win the duel!”, own input 163. Both screens visible, records [0,1], shards [0,0] before and after, desync [0,0].

**Stock cross-check and controls.** Unmodified `node tests/duel-settle-online.cjs` passed 185/185 on 85da3a9. The same test with `BUILD` set to 24afa36 returned 153/185. Of 180 matches, 23 split the result, three agreed on a draw across different blocks and one left the host open. The remaining five failures were room totals. Examples from the control run follow.

| Match | Inputs or events | Host | Guest |
|---|---|---|---|
| 260117861 | Guest out 157, sent through 163 | frame 203, no result visible, no desync | frame 160, Blue wins, input still 163 |
| 1039742937 | Host out 145, guest out 150 | frame 178, draw, both counted | frame 165, guest win, only 145 counted |
| 880365718 | Host out 142, guest out 147 | frame 173, guest win | frame 174, draw |

At 148/153 both old clients drew. This is direct evidence that the repair can change an agreed old outcome as well as resolve a split one.

**Independent Chromium endings.** I used one process per player, pilots off, a local relay and 60 ± 20 ms outgoing delay. Clear old hooks, start or rematch, choose each opening card and schedule the removals via `L.atF` at `F = 8 × ceil((maxFrame + 160) / 8) + 3`. Only mark the specified home heroes out. Read the first finish, then reread all pages 800 ms after both or all finish. Check the same match ID and result, first finisher's unchanged input boundary, visible screens, decision step below the settled boundary, settled at or below confirmation, records, shards, errors and desync. Seats are zero-based.

| Configuration | Match IDs in order | Winners on all pages | Example record counts |
|---|---|---|---|
| Duel, two browsers | 216003863, 1409028415, 1976978094, 1667997467, 1802742031 | 0, 1, draw, 1, 0 | [1,0] for first |
| FFA, four independent runs | 196467242, 1878554385, 240590417 | 0, 3, draw | [0,0,0,1] for second |
| Teams, four independent runs | 585337260, 1579422304, 1010512528 | team 0, team 1, draw | [1,0,1,0] for first |
| Teams, shared 02 and 13, corrected setup | 1308004720, 1170259362, 1444095241, 747799302, 930367068 | team 0, team 1, draw, team 0, team 1 | [0,1,0,1] for second |

The listed runs passed. Each winning player had one matching record, others zero, draws all zero. Duel eliminated guest, host, both at F, then each order across F and F+1. FFA removed two players at F−40 and F−16, then the last opponent or both at F. Separate Teams removed one member then the other, or the two remaining opponents together for the draw.

**Failed setup retained.** The first browser batch was 13/14. In shared Teams I first marked seat 1 dead at F−40, then planned seat 0 at F−16 and seats 2 and 3 together at F. Match 728628331, F = 251, returned team 0 at 211 on all four pages. Setting the shared lead hero dead directly can end its whole run immediately (see `g.deadT` and `mwPost`). Even the first two wins had decided 40 steps earlier than intended. I excluded all three from the timing verdict. On retry I took out both members of each losing team together, all four together for a draw, then whole teams on adjacent steps both ways. I additionally required `MW.res.at === F`. All five passed. This also explains why a one-page shared Teams sweep that checks just winner and finish flags needs an independent timing check.


## T1-06 · Movement and firing evidence

The game diff touches settlement and hint layout only. Movement, combat, damage, firing rate and character speed are unchanged. I ran the previous report's four checks directly, then the candidate harness with each reader. The game was held at 85da3a9 during the reader swap.

| Check | 85da3a9 reader | 24afa36 reader |
|---|---|---|
| Identical, room switch, floor at different steps, two pinned windows | true, false, false, false | true, true, true, true |
| `node tests/fire-measure.cjs` | 85/85 | 63/85 |
| `FM_RECORDS_ONLY=1 node tests/fire-measure.cjs` | 69/69 | 49/69 |
| Independent mutations | 59/59 | 35/59 |

The older reader failed 20 record cases and both live obstruction controls. The candidate retained the held/released/missing firing-step, reload, enemy fire, withheld input, reversed-seat and interference checks. A change to the cosmetic Barrage `hitK` left the state comparison unchanged. A health change still altered it.

**Live pin.** Solo Barrage Halls in jsdom, room 0. Place the hero on open ground near the right boundary, hold +x for 16 steps and release for 25. Take 30 steps at heading 4, release for 30 and repeat. The first search found a solid prop at (6.445, 4.25), `ob=2`. Restricting the search to x = W − player radius − 0.01 found the actual wall at (7.42, 9.60), `ob=1`. Both traces at each obstacle spanned 0.500 s (7.85–8.35 and 8.85–9.35), with 30 accepted inputs, 30 stalled steps, 31 contacts, zero speed and zero distance. Both pairs failed the clear-path requirement. Two zero speeds alone would have passed the arithmetic comparison.

**Additional controls.** I made 34 records with frame j, time j/60 and x = (j − 1) × 0.085. Motion starts at j = 2, from rest at j = 1. Read 30 steps through j = 31. The 59 cases consisted of five path checks, 13 fields at four positions each and two floor comparisons.

- A free walk at 43% of baseline still matched. Its measured ratio fell from 0.944 to 0.406, well outside the 5% speed tolerance. A sideways drift of 0.1x (5.7°), four pinned opening steps and a 0.048-unit loss on just one step were each refused.
- Change area, room, kit, kit speed, floor, dash timer, dash input, status, shot input, attack slowdown, solid contact, knock-back or foe distance (0.349) on just the first, fifteenth or thirtieth step. Every changed pair was refused. The same changes confined to j = 0 and 32 were accepted.
- A single raised floor on both traces at j = 14 qualified. Moving it to 15 on one trace failed.

### Refusals and missing coverage

**OPEN — a thrown error discards earlier refusals.** This is a test-driver issue. [matchedMove](tests/rt/b-duel.cjs#L185-L221) owns the local `tries` array. The [guard](tests/rt/b-duel.cjs#L246) returns a fresh empty list on error at both [host](tests/rt/b-duel.cjs#L303) and [guest](tests/rt/b-duel.cjs#L349) call sites. I exercised those exact functions and `moveCheck` in isolation, with stubbed page reads and placement calls. No browser timeout was needed to force this branch.

1. Supply three common spots `[[1,0,[4]],[2,0,[4]],[3,0,[4]]]`, no foes and a hero that remains at (0,0). Let each placement complete. Expect three spot refusals. Observed indices 0, 1, 2, all reporting “the Duel hero did not stay on the spot”. The result said `no matched movement pair from 3 tries (0 compared)`. With the kit matching, the three assertions returned `[true,false,false]`.
2. Repeat with the third `L.atF` throwing `Error("timeout at third placement")`. The first two refusals had already occurred. Observed `{"error":"timeout at third placement","ok":false,"tries":[]}`. Assertions still returned `[true,false,false]`.

<details>
<summary>Reproduce the refusal history loss from the repository root</summary>

```js
const src = require('node:fs').readFileSync('tests/rt/b-duel.cjs', 'utf8')
const part = (a,b) => src.slice(src.indexOf(a), src.indexOf(b))
const probe = eval('(async (fault) => {' +
  part('async function matchedMove', 'async function soloFor') +
  part('const guard =', 'async function duel(') + `
  let n = 0
  const SPOTS = 'spots', SPOT = 'spot', FOES = 'foes'
  const still = async () => {}, note = () => {}, until = async () => {}
  const L = {frame:async () => 1, atF:async () => {
    if (++n === 3 && fault) throw Error('timeout at third placement')
  }}
  const J = async (p,e) => e === SPOTS ? [[1,0,[4]],[2,0,[4]],[3,0,[4]]] :
    e === FOES ? [] : e === SPOT ? {x:0,z:0} : 0
  const checks = [], check = (id,name,pass) => checks.push(pass)
  const mm = await guard(() => matchedMove(0,1,'probe',[]), {ok:false,tries:[]})
  moveCheck('probe',mm,{same:true})
  return [n,mm,checks]
})`)
Promise.all([probe(false), probe(true)]).then(x => console.log(JSON.stringify(x)))
```

</details>

The driver correctly fails when coverage is unavailable. To meet the requirement to keep every try, retain the two completed refusals and the interrupted spot with its error. Add a control that throws after a refusal.

### Three browser campaign runs

I logged the actual settled rows before summarization, kept the original checks and timeouts, and re-read frame continuity, elapsed time, heading, start, interference, forward progress, blocked contact, kit, room and floor sequence independently. The first leg used A as host, the second used B as host with 60 ± 20 ms lab lag, followed by a lobby rematch under lag. Seeds 1022, 2046 and 3055. Each run passed 22/22. No out-of-step or page error in the nine endings. Both pages showed the same winning seat in each leg.

| Run | Winners, first / reversed / rematch | Delayed sends per page | Measured hero | Heading | Start, rounded | Spot indices tried | Confirmed shots Duel / solo |
|---|---|---|---|---:|---|---|---|
| 1 | 1 / 0 / 0 | 966 / 1147 | Host | 2 | −4.30, −10.05 | 0 | 4 / 3 |
| 1 | | | Reversed guest | 2 | −4.30, −10.05 | 0 | 4 / 4 |
| 2 | 1 / 0 / 0 | 1455 / 1523 | Host | 4 | −2.30, 9.95 | 0 | 4 / 4 |
| 2 | | | Reversed guest | 12 | 6.20, 9.95 | 0 | 3 / 4 |
| 3 | 1 / 0 / 1 | 1524 / 2223 | Host | 6 | −1.30, 9.95 | 0 | 4 / 4 |
| 3 | | | Reversed guest | 8 | −1.30, 1.95 | 0, 20, 40, 60, 80, 100, 120 | 4 / 3 |

All six accepted pairs ran 30 consecutive steps over 0.500 s with identical headings. Largest start separation was 0.000371 units, within 0.15. All twelve speed ratios rounded to 0.908. The shot windows had no unknown firing step, unexpected fire or gap. Their lengths can differ, so counts establish firing only.

All six natural refusals were present in run 3's guest log. Spot 0 differed in start and touched an obstacle four times. Spot 20 had solo knock-back 0.547. Spot 40 had different starts, nine stalled steps, 4.9° deviation, 11 contacts and Duel knock-back 1.157. Spots 60, 80 and 100 differed in start and had Duel knock-back 0.996, 0.222 and 0.547 respectively. Spot 80 also had one contact. Spot 120 qualified. The exception case above was a separate fault injection.

## T1-01 · Active stick and hints

I used a separate Chromium script with the bundled Three.js r128, SwiftShader, real CDP touch input, controlled game steps, text ranges and screenshots. At 568×320, start a fresh Easy Map in a dial hub, pick the first Inspiration and wait 245 steps for the arrival banner to clear. From (0, 5.2) touch (74,159), drag to (113,120) for 104 steps, then (35,120) for 36. Return to (74,159) for 16 steps. Without lifting, drag to (35,198) until three pads return. Release, touch again, move the base with (166,150), then release.

The independent 40 samples per build went 3→2→1→0→1→2→3 visible pads. I saw nine overlapping samples on 24afa36 and zero on the candidate. All 77 visible chip rectangles matched across the two builds at corresponding samples, 70 at 20 px and seven at 26 px. At (−3.18, −4.00) the old text spanned y = 150–186 under the knob at x = 48–100, y = 133–185. The new text spanned y = 221–257 below the base ending at 215. The stock WebGL test also passed its seven static checks and all 232 continuous samples on the candidate, including 230 held readings. The control passed the static checks but failed 72 continuous readings.

On the candidate the hint read “Pause (or M) shows your map”, left x = 12, 13 px weight 800, white, opacity 1. Only its vertical transform changed. At the second press it moved 71 px. After the base moved it shifted 67.4375 px and on release the transform returned to `none`. The code diff moves the avoidance step outside the visible-chip condition and calls it on scenes without signs. Chip sizing, pad projection, spacing and fallback placement code are unchanged.

### OPEN · Barrage Halls first hint at 568×320

**Reproduction.** Use touch landscape with the four-line wrap below. Chromium 131 reported `NotoSans-Bold` via `CSS.getPlatformFontsForNode`. Use a fresh Classic profile, select Easy and the first Inspiration, then enter Barrage Halls room 0. For a direct setup use `enterArea('bullet',0)`, clear the transition, decline a Wager if offered and give the hero extra health. Keep the first hint enabled. Wait for the banner to expire with no menu open. Press at (86,186), hold, drag to (236,146), return to (86,216) without lifting, then release. As a positive control press again at (86,170).

**Screenshot and raw geometry.** The four lines read “Hold ATTACK to shoot” / “the way you face; drag” / “off it to aim. The aim” / “stays while you dodge.” In the independent full WebGL capture the white text starts at x = 12 below the goal clock. The gray knob crosses all four text bands. After the return drag it crosses the last two. The text never disappears.

| Candidate state | Text y | Base x / y | Knob x / y | Result |
|---|---|---|---|---|
| Press | 150–222 | 30–142 / 130–242 | 60–112 / 160–212 | overlap |
| Far drag | 222.42–294.42 | 125.89–237.89 / 104.42–216.42 | 210–262 / 120–172 | clear |
| Return | 150–222 | 78.44–190.44 / 131.91–243.91 | 60–112 / 190–242 | overlap |
| Release | 150–222 | absent | absent | clear |
| Higher press | 232–304 | 30–142 / 114–226 | 60–112 / 144–196 | clear |

[hintStick](https://github.com/Skuhm/Baird-Bash-Inc./blob/85da3a9/index.html#L36891-L36912) looks for a vertical move with three pixels of padding and two pixels of viewport inset. The padded hint is 78 px high. At the centered hold the padded base ends at 245, leaving only 73 px to y = 318. Above it the clock ends at 113 and the base begins at 127. The other gaps around the pause button and goal bar are also too short. With no legal shift the transform stays empty. This is sensitive to font metrics, so the report's clean six-size result does not generalize to this wrap. Retest this exact contact with four lines, including the return drag, while preserving wording and readability.

The old WebGL control also overlapped on the far drag and the higher press. The six-size `t1-hint-stick` run returned **60/61** on 85da3a9. I counted 2,040 readings across 42 reading checks, 1,016 held and 619 held with a visible hint. The only failing check was the 568×320 room, eight bad reads out of 13 (12 held). On 24afa36 the same suite gave **54/61**. All five phone room holds failed 12/12 and both landscape gate steers failed.

The matrix covered 320×568, 375×667, 390×844, 568×320 and 844×390 with touch, and 1280×800 with desktop input and no stick. It covered first visits, Resume, hold, short and far drags, base movement, release, a fresh contact, three dial turns, gate approaches, Break Room, Utility Closet, R&D and the room hint. A service without a visible hint only exercises prompts and controls. The signs suite separately exercised shared gate and door votes with a held touch, pairing 320×568 with 568×320, 375×667 with 844×390 and 390×844 with desktop. The vote lines were visible and both clients reached the same next stop or room after each resolution.

## Regression checks, failures and retries

| Suite | Observed result |
|---|---|
| `rt/t1-ui`, `rt/t1-signs`, `t1-hud` | 61/61, 105/105, 13/13. Includes T1-03 clock 4/4, T1-04 title 17/17 and T1-05 join 6/6. No new gate, vote, clock, title or join failure. |
| `duel-browser`, `result-sync`, `progression` | 35 browser checks, ALL OK including the build-effect watch. Result sync ALL OK. Progression 46/46. |
| `modes-browser` | 42/44 initially. Co-op and Possession retry 15/16. Co-op alone 10/10. See failed attempts below. |
| `duel` | Two diagnostic runs passed 39/39, including the original script with only a page-close logger. Four earlier runs timed out. See the invasion timing notes below. |
| `matches`, `group-online`, `group-modes`, `possession`, `arena` | 3-way 18/18, group-online 21/21, group-modes 108/108, Possession 28/28. Arena timed out waiting for the mini pick, then passed 47/47. |
| `coop-rejoin`, `rejoin-browser`, `reconnect` | 31/31, 17/17, 5/5. Browser checks covered reload, repeat purchase command, new purchase, 12 s and 9 s cuts. |
| `coop-sampler`, `sample-controls`, `invasions`, `authority`, `pvp-settings`, `pvp-credit` | 8/8, 43/43, 66/66, 5/5, 28/28, 6/6 |
| `duel-transfer`, `duel-fallback` | Transfer 11/11. Fallback timed out at the 190-second game-time check, then passed 6/6. |
| `lifecycle-sweep`, `recovery-sweep`, `recovery-combat`, `recovery-defects` | 87/87 (12 notes), 19/19, 13/13, 11/11 |
| `validation-defects`, `map-progression`, `durable-p09`, `durable-rewards`, `persistence`, `profile-merge`, `run-resume` | 16/16, Map progression passed, 7/7, 9/9, ALL OK, 13/13, run resume passed |
| `audit3-defects`, `audit3-final` | 46/46 including A8 5/5, 74/74. Regression only. |
| Other cross-checks | `battle-equiv` passed with 245094b available. `metrics` completed 12 runs with zero page errors. `rival-effects` passed for 119 pieces. No global `OUT` directory was exported. Node test runner 164/164 including `pvp-test.cjs`. |

- **Duel invasion timing.** The first jsdom attempt hit the 600 s Visitor Pass purchase timeout. Two further attempts reached the invasion but timed out waiting for the post-hit sample. Local frame / settled readings were 11326 / 11304 and 11320 / 11304, then 11771 / 11756 and 11777 / 11764. Neither pair reported a simulation error or desync. Their logs lack the finish flags and titles needed to diagnose those timeouts. On an instrumented rerun with the same assertions and deadlines, both went from frame 11198 / settled 11196 to 11271 / 11268 around the sample, the defender's HP went from 53 to 35 on both, neither was finished and the full run passed 39/39. A later unmodified attempt cleared that sample but timed out on “host home again”. Both clients were at frame 11489, settled 11488, still in world 1, with no desync. Finally, I ran the original script with a preload that read the result only at page close. All 39 checks passed. The first pair closed at frame 11856 with host-win titles after leaving the result screen. The reversed leg ended at frames 11157 and 11158 with both results visible, settled 11156, winner 0 and the guest out at 11152 on both pages. None of the failed runs logged enough state to attribute the timeout to a cause.
- **Mode samples.** Co-op frame 2360 lacked P2's receipt of seat 0 input at 2356. Possession frame 536 lacked P3's received inputs starting at 532. Both samples reported `same=true, stable=true, mismatch=false`. I kept both as failed evidence checks. On rerun the samples passed, but both co-op pilots had `feet`, 26 gold, `adren:1` and no charm. The different-build assertion failed. A third run passed all ten co-op checks. No assertion was relaxed.
- **Co-op layout.** My first `coop-charms` timed out waiting for “after filling every row confirm”. A fresh run and `coop-duos` hit `SIGN_RG.getClientRects is not a function` in `voteSpot`. Charms also hit it on 24afa36. Both candidate suites and control charms passed with a scratch jsdom `beforeParse` hook supplying `Range.prototype.getClientRects = () => []` only where absent. Four windows called it in each charms run. The passing Duos rerun did not call it. This is functional coverage only. The vote layout evidence comes from Chromium.
- **Save guard.** Initial `DEST=blank` was 3/6. Automatic recovery was still pending at the 8.5 s bound, though both reloads showed one win, 30 shards and the defeat record. The Workshop leave timed out. The first `DEST=slow` passed the three Z2 checks, failed the Workshop button check and stopped on a 30 s navigation timeout before V3. Both destinations passed 6/6 with the final GPU draw skipped. Repeating full WebGL with the original wrapper gave 5/6 on each, timing out on locating or scrolling the Save now button. Finally, pointing `CHROMIUM_PATH` directly at the same Chromium shell without the wrapper's `--disable-gpu-compositing --num-raster-threads=1` flags gave **6/6 for blank and 6/6 for slow** in full WebGL. Load also varied. I cannot isolate which factor caused the timeouts.
- **Legacy online harness.** `tests/online.cjs` with direct transport timed out on the first guest join. With `RELAY=1` both candidate and 24afa36 reached the match and failed the line 126 host relay assertion. [The host's info method](https://github.com/Skuhm/Baird-Bash-Inc./blob/85da3a9/index.html#L29211-L29214) uses a null link and reports false. The actual host peer list was `[[true,"relay"]]` and the guest reported both `relay:true` and `[[true,"relay"]]`. A separate diagnostic required every peer to be live on relay, the host to have n−1 peers and each guest to have one, keeping guest and gameplay assertions. All six quick modes completed. The stock relay test remains failed. This predates Round 4.

**Migration limits.** The full lifecycle run included legacy migrations. Its notes flagged history already lost before loading the old 0b4b95c saves, including the 32-win waiting-list cap and a forgotten run beyond 64. The pass covers recovery of surviving data.

**A8 route dependence.** I repeated the empty-bag route search from [audit3-defects.cjs](tests/audit3-defects.cjs#L468-L489) on 128 generated routes. 125 had all four scenarios. Three returned `[true,false,true,true]`. They had no Assignment without an immediate shop that still led to a later one. One example's stop-type initials were `ssmmlsmmmsmbssmssbbsssssmmmrbmbmrbcld`. All available strings met their corresponding checks. I did not count the three missing later-shop scenarios as passes. The original assertion requires that scenario on one unseeded route.

## Reproduction and limits

I followed the [reproduction commands](BBI-Testing-1-Round-4-Fixes.md#reproduction-commands) with Node 24.24.0, Playwright 1.49.1, Chromium 131.0.6778.0, jsdom 26.1, PeerJS 1.5.5 and Three.js r128. The requested implementation and control HTML files were selected with `BUILD`. For reader controls I used `FM` pointing to `git show 24afa36:tests/rt/fire-measure.cjs`. The full settlement grid ran from the repository. For the two quick negative grids I reused a jsdom page across cells in scratch, reinitializing the lab and hooks on each cell. Original deterministic rows used fresh pages. I provided the historical HTML fixtures from d6fdd2b, 75b19cd, 0b4b95c and 24a696c for save migration checks. No real player profile was used.

- **Rendering.** The continuous-contact tests and my room and Map screenshot checks used the full bundled WebGL renderer. The bulk browser checks kept Three.js projection, simulation, DOM and Chromium input but used a scratch renderer that skipped the final GPU draw. Physical phones, other engines and other installed fonts remain **NOT VERIFIED**.
- **Transport.** The independent jsdom clients used the simulated network. Chromium in this environment gathered no usable direct ICE candidate in the loopback probe. I used local PeerJS signaling and a local MQTT broker in scratch copies for multi-browser checks, with outgoing delay on the lagged legs. The rejoin adapter cut sends and receipts for the requested intervals. This is local relay coverage. Public direct, TURN and public broker connections remain **NOT VERIFIED**. The public HTML hash check does not establish multiplayer reachability.
- **Aids.** I used fresh starts to find dials, scripted positioning and routes, prior wins for secret access, clock and relic placement, extra health, seeded shop gold, matched open-floor placement and step-synchronized healing during measurement. The candidate solo wall control logged distances zero, invalid elapsed time at frame 2, then zero. The signs run restarted nine times for maps without the lamp. On all five phones one or more walks reached a shop mat. Only pre-menu readings counted. Scheduled knock-outs use simulation hooks. Tests did not set winners, approve real account writes or manufacture a final input.
- **Scope.** Only this report is delivered. The repository diff contains no changes to the game, tests or historical documents. Audit 3 stays closed. D01–D22 remain open and D20 deferred. No economy, balance, difficulty, progression, PvP rules, bot fill, allegiance, restoration, caps, Workshop, voting, exits, Look assets or deferred phases changed in this retest.
