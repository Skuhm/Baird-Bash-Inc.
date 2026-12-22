# BBI · Testing 1 · Round 6 fixes

**22 December 2026** · Base [fb92275](https://github.com/Skuhm/Baird-Bash-Inc./commit/fb9227509ed0d4d07b405e7176ebf785cab57489) · Primary negative control [474f7d7](https://github.com/Skuhm/Baird-Bash-Inc./commit/474f7d7) (Round 5 as retested) · Historical control [85da3a9](https://github.com/Skuhm/Baird-Bash-Inc./commit/85da3a9d9812449f4d88c258b67775f33e548a6e) · Implementation [8ba4a44](https://github.com/Skuhm/Baird-Bash-Inc./commit/8ba4a44) (game and T1-01 tests) with test-only [69d1f72](https://github.com/Skuhm/Baird-Bash-Inc./commit/69d1f72) and [11987f8](https://github.com/Skuhm/Baird-Bash-Inc./commit/11987f8) (t1-ui co-op clock window) · [Round 5 retest](BBI-Testing-1-Round-5-Retest.md) · [Round 5 fixes](BBI-Testing-1-Round-5-Fixes.md) · [Play](https://skuhm.github.io/Baird-Bash-Inc./)

This is the implementer's record. It does not certify independent closure; the retest prompt in the final report is for that.

| Finding | Change | Deciding check (this build) | 474f7d7 |
|---|---|---|---|
| T1-01 · words with flat line boxes (machine Roboto Bold) | One text measure, `signText`, for the sign layout: a line reported with a width and no height keeps its width and takes its own line of the element (plus the glyphs' reach) as its height; shown words with no box take the element's content box; lines measured normally are unchanged. Used by signKeep, voteSpot and hintBoxAt. No word, font, size, weight, colour, shadow, spacing, opacity or resting place changed. | The retest's contact with Roboto Bold reporting zero-height lines, both by the browser itself (zero ascent and descent) and by the flat-range aid: clear at every reading. t1-hint-fit **134/134** (flat scenario 89/89: 37 cases, Roboto, DejaVu Sans Bold, Liberation Sans Bold, Noto 130 %, four sizes, the two longest hints). t1-stick flat **PASS** (moved clear in 230 held). | t1-hint-fit **94/106** (all 12 flat cases fail: words under the stick); t1-stick flat **FAIL** (moved in 0); t1-hint-stick flat room **3/8** (every touch size fails) |
| T1-01 · dial hub render exception | `const dialStick` restored in signLayout (removed in Round 4, still used by the pointers' last fallback). | tests/rt/t1-dial-hub.cjs **14/14** (the retest's route and contacts; the first 10 generated dial hubs at each of three sizes; duplicate and long names: 7,350 drawn steps, no exception, no gate fault, no overlap). tests/t1-undef.cjs **3/3**. | **5/10** (`ReferenceError: dialStick is not defined` at 37160, contact 3, far drag, step 31; also on test-contact-2 and with long names); t1-undef 2/3 (85da3a9 likewise) |
| A · shot-placement history (tests only) | faceOpen marks the spot and heading before the move and the aim. | tests/b-duel-tries.cjs **30/30**; three browser Duels **22/22** each | **22/30** |
| B · retrospective network reporting (tests only) | Traffic counted against the link configuration in force when sent; earlier default traffic stays a failure. | tests/net-config.cjs **49/49**; duel-settle-online **400/400** | **40/49** (the retest's sequence returns ok) |
| C · Duel health attribution on a final pulse (tests only) | tests/duel-attr.cjs applies tickAway's own pulse rule on the step's starting state. | **17/17** (both retest traces explained through the real tickAway); duel.cjs 40/40 in the last four runs (six of nine runs overall; the three stops are under Failures) | Round 5's reader leaves both final pulses unexplained |
| D · Co-op Workshop rollback fixture (tests only) | Guest input scheduled by step; the guest's messages holding the released step wait until the host has stepped F; the predicted 1, actual 0 and rollback are checked first. | **19/19** in six runs | `WK_RELEASE=2` (the retest's late release): **13/19** in three runs |
| Votes, Duel and FFA pilots, co-op gold (tests only) | Paired concurrent vote readings with the vote required; synchronized guards for shoppers and the invaded friend; a door aid for a stuck pilot; the mimic check explains every gold change. | signs **106/106** (Noto); Duel 40/40 in the last four runs (six of nine runs overall; the three stops are under Failures); ffa3 and teams ALL OK; the extra gold traced to a defeated foe's reward | (see the sections) |
| S-01 | Not changed: needs a design decision (below). | recorded, not counted | same |

| index.html at 8ba4a44 (unchanged by the test-only and documentation commits) | Value |
|---|---|
| Git blob | `7d9d6a9abf45f2d1e78b367d053fb8914cefcd33` |
| SHA-256 | `473142ca5f16a6b054aeeed22b16c98e4434a9c008b53538d30443280d70485d` |
| Size | 2,567,442 bytes |

**Deployment.** 8ba4a44, 69d1f72 and 11987f8 were pushed to main on 22 December 2026 (fb92275..11987f8); this record and its evidence were pushed after them. GitHub's contents API gives index.html at 11987f8 as blob `7d9d6a9abf45f2d1e78b367d053fb8914cefcd33`, 2,567,442 bytes, the same as above. GitHub Actions "pages build and deployment" for 11987f8: completed, success (07:14 to 07:15 UTC). The served page could not be fetched from this machine, so the served bytes are **NOT VERIFIED** (see Environment).

Closed findings were run as regression only: T1-02 to T1-05 (t1-ui 61/62 in every run on both builds, the one failure being T1-03's co-op clock window under load, now repaired in the harness; after the window repair **62/62** (the co-op clock read past the deadline on both clients), HUD 13/13, signs and co-op votes 106/106), T1-06's original history (b-duel-tries closed cases, fire-measure 85/85 and 69/69, three browser Duels 22/22), Duel result agreement (duel-settle 16/16, duel-settle-online 400/400, result-sync, duel-browser 35/35, every duel.cjs run that reached its end agreed) and the network profile configuration (every jsdom suite's profile report in force). None regressed. Audit 3 stays closed (audit3-defects 46/46, audit3-final 74/74).

## T1-01 · Words with flat line boxes (the machine's Roboto Bold)

### Reproduction

The retest's machine reported the Barrage Halls hint's four lines with their widths (152.39, 139.75, 124.77, 98.45 px) and **zero height** at y 162, 177, 192 and 207, although the words were painted (`sysr5center.png`). This machine's Chromium does not do that natively with any installed Roboto: Roboto Bold from `@fontsource/roboto`, selected by fontconfig as the machine's `sans-serif`, gives the retest's exact widths but ordinary 15 px line boxes. The condition was therefore reproduced two independent ways, and every check names which one it used:

1. **The browser itself, with no aid:** Roboto Bold served with `ascent-override: 0%; descent-override: 0%; line-gap-override: 115%`. Chromium then reports every line of the hint with its width and a height of 0 at its baseline, and still paints the glyphs (the pixel difference between the page with the hint shown and hidden finds the words). Called "Roboto Bold served with zero ascent and descent" in the records.
2. **A test aid, any font:** tests/rt/flat-aid.cjs, installed before the page's scripts, makes every text range report each box with its width, at its baseline (80 % of the way down), with no height. Element boxes are untouched. Each page counts the boxes it flattened (`window.__flatRanges`) and every run checks the count is above zero.

On 474f7d7 both reproduce the retest's failure exactly. The retest's contact (568×320, fresh Classic Easy, Barrage Halls room 0, first hint, banner gone; press (86,186), drag (236,146), return (86,216) without lifting, release, press (86,170)) with machine Roboto Bold and the aid: the words measure [12, 149, 164.39, 211.33], the stick base [30, 130, 142, 242], the knob [60, 160, 112, 212]; no transform is applied; "HUD over HUD: hint / stick; hint / stickknob" and "the held stick covers the hint" at the press and the return. With the zero-ascent Roboto and no aid: words [12, 144, 165, 210], painted pixels [12, 147, 165, 207], the same overlap.

### Root cause

signKeep, voteSpot and hintBoxAt each measured a text element by its text ranges (`Range.getClientRects`) and skipped every box 0.5 px high or less. With all four lines at height 0 the hint had no box at all: signKeep left it out of the HUD list, hintStick found no hint to move (`hintBoxAt` returned null) and returned before searching, and the stick was drawn over the words.

### Repair (index.html)

| Where | Change |
|---|---|
| `signText(el)`, new, after `SIGN_RG` | One measure of an element's words as drawn, used by all three callers. Lines reported normally keep their own boxes exactly as before (a page that reports no flat line gets the same box as Round 5). A line reported with a width but no height keeps its measured width; for its height it takes its own line of the element (the element's content box divided by the lines reported in it, matched by baseline) together with the glyphs' reach about the reported point (one font size above, a third of one below). Words that are shown but report no box at all take the element's content box (padding and border removed). It returns the line count, so the fallback's wrapping search still counts lines. Hidden or empty elements still measure as nothing. |
| signKeep | Text elements use `signText`; non-text elements unchanged. |
| voteSpot | The vote line uses `signText`. |
| hintBoxAt | The hint's measurement at each trial width uses `signText` (with the same 3 px margin), so hintStick and hintFit see the hint and its real wrapped height. |

Nothing about the hint's words, font, size, weight, colour, shadow, spacing or opacity changed; the default font is unchanged; no text is hidden or shrunk. On release the hint's own width and place return as in Round 5 (hintStick's reset path is unchanged).

### Checks (this build)

The retest's contact, 568×320, on this build (tests/rt/t1-hint-fit.cjs, `flat` scenario):

| This build | Machine Roboto Bold with the aid | Roboto Bold with zero ascent and descent, no aid |
|---|---|---|
| Condition, before counting | Roboto-Bold (system); 4 lines, 4 reported with no height; aid flattened 375 boxes; painted [12, 152, 164, 212] | Roboto-Bold (served); 4 lines, 4 reported with no height; painted [12, 147, 165, 207] |
| Before | words [12, 149, 164.39, 211.33] | words [12, 144, 165, 210] |
| Press (86,186) | [12, 248, 164.39, 310.33], translateY(99px), stick [30, 130, 142, 242], knob [60, 160, 112, 212]: clear | [12, 248, 165, 314], translateY(104px): clear |
| Far drag (236,146) | [12, 222.42, 164.39, 284.76], translateY(73.42px): clear | [12, 222.42, 165, 288.42]: clear |
| Return (86,216), not lifted | [12, 249.91, 164.39, 312.24], translateY(100.91px), stick [78.44, 131.91, 190.44, 243.91]: clear | [12, 249.91, 191, 300.91], 3 lines at 189 px, translate(0, 105.91px): clear |
| Release | own place and width, no transform | own place and width, no transform |
| Higher press (86,170) | [12, 232, 164.39, 294.33], painted [12, 235, 164, 295]: clear | [12, 232, 165, 298], painted [12, 235, 165, 295]: clear |

On 474f7d7 the same two cases keep the words at [12, 149, 164.39, 211.33] (or [12, 144, 165, 210]) with no transform at the press, the far drag, the return and the higher press: "HUD over HUD: hint / stick; hint / stickknob" and "the held stick covers the hint". Screenshots: `t1-01/press-flat-roboto-zero.png` (this build) and `t1-01/474f7d7-press-flat-roboto-zero.png`.

| Check | This build | 474f7d7 |
|---|---|---|
| t1-hint-fit, all scenarios (exact, fonts, grid, walk, dials, flat) | **134/134** | exact, fonts and flat: **94/106**, all 12 failures the flat cases (aid or zero ascent): 568×320 Roboto with the aid, Roboto with zero ascent, Noto 130 % with the aid and longer hint 1, and Roboto with the aid at 480×320, 720×400 and 360×740 with its own and both longer hints |
| `flat` scenario alone (37 cases: machine Roboto real and flat, zero-ascent Roboto, Noto 130 % flat, then 480×320, 720×400 and 360×740 with Roboto flat, DejaVu Sans Bold and Liberation Sans Bold, each with its own hint and the two longest) | **89/89**: every condition established, 29 readings, 22 held and 6 painted per case, no page error | 77/89 (the real-box Roboto, DejaVu and Liberation cases pass on 474f7d7 too: they were never the defect) |
| tests/rt/t1-stick.cjs with `FLAT_RANGES=1` (Roboto) | **PASS**: Round 3 readings; continuous contact 232 readings, pad counts 3>2>1>0>1>2>3, hint moved clear in 230 held; 42 and 928 boxes reported flat | **FAIL**: hint moved clear in **0** held readings (the retest's "default font failed with zero moved"); signs and cues also drawn over the unmeasured hint |
| tests/rt/t1-hint-stick.cjs with `FLAT_RANGES=1` (Roboto), six sizes | first run: every reading check passed (62/62), the room scenario's hint reported 2 to 4 flat lines at every size; its new "aid in force" check failed for a wrong reason (it required every page's counter above zero, but hub and title pages measure no text and a reload resets the count) and was corrected. Rerun, room scenario only, **474f7d7: 3/8** (the stick covers the hint at all five touch sizes, the aid flattened 1,234 boxes). This build's reruns at the heaviest load could not reach the room hint before the 15 s deadline (the game ran at about a tenth of real time: 1.5 s of game time in 15 s of wall time), recorded under Failures. |

### The sign audit (tests/rt/sign-audit.cjs) and the vacuous passes

The audit used the same filter, so a visible element whose ranges were all flat was counted as shown while its words were left out of every collision. It now uses the same fallback as the game, but as its own code (a flat line: its width across; down, the element's own box together with a font size above and a third below each reported point; no boxes: the element's box), and lists every element measured that way (`flat`) and any shown text with no box at all (`empty`).

t1-hint-stick and t1-signs chose their touch points from the hint's text ranges; with flat boxes they found "no hint" and pressed a fallback point (the retest saw 70,210 in place of 86,186). Their pickers now use the same fallback, and the room scenario's verdict now requires the hint to have been found at the start of the reading. t1-hint-fit's new `flat` scenario records, before anything is counted, the platform font, the number of lines reported with no height, whether the aid was in force, and the painted pixel box (tests/rt/paint.cjs: the page with the hint shown and with it hidden, compared pixel by pixel); a case whose condition is not established fails instead of passing.

The browser suites built on tests/rt/lab.cjs (t1-hint-stick, t1-signs, t1-ui and the others) and tests/rt/t1-stick.cjs take `FLAT_RANGES=1` to run every page with the aid, and then check that each page reported flat boxes. tests/rt/lab.cjs's own finish loop never recorded page errors (it read `L.pages` after `closeAll` had emptied it); it now keeps every page it opened, and `L.finish(name, { pageErrors: "fail" })`, used by t1-hint-stick, t1-signs and t1-ui, fails the run on any uncaught page error even when every reading passed.

## T1-01 · The dial hub render exception

### Reproduction

tests/rt/t1-dial-hub.cjs (new) replays the retest's route exactly: 568×320, machine Noto Sans Bold (its own fontconfig), Easy, the first Inspiration, SEEN and `bb_seen` reset, `CampaignMap.forGame({ runId: 'test-contact-15', wins: 0, secrets: m => secPlan(m) })`, `newRun(1, null, route)`, picks taken, 245 steps, render, wait for the hint fade; contacts from (73,168), (74,159), (60,186): press 6 steps, (+18, −10) for 9, (+150, −70) for 40, back 10, release 5; the hero reset to (0, 5.2) between contacts; every step `__T.step(); render()` in a try/catch, then the sign audit.

On 474f7d7: **ReferenceError: dialStick is not defined** at index.html line 37160, contact 3, far drag (210,116), steps 31 to 35, hero (0.85766, 2.79446): the retest's trace. Gates UTILITY CLOSET, MOTHLIGHT HOLLOW, TRAP VAULT.

### Root cause

Round 3 (24afa36) defined `const dialStick = chips.length && keep.some(q => q.sel === '#stickBase')` in signLayout, for the pointers' last fallback. Round 4 (85da3a9) replaced the Round 3 hint code that also used it and removed the definition, but left the use: `if (!best && dialStick) best = grid(6 + h / 2, T);`. The line runs only when both ordinary placement grids are full, so most layouts never reached it; a crowded hub with the stick held did, and the frame's pointer placement stopped there.

A static check over every inline script of index.html (ESLint `no-undef`, with the browser's own global names) finds `dialStick` as the **only** undefined name in 474f7d7 (line 37160) and in 85da3a9 (line 37060), and none in this build. That covers the whole pointer fallback path and the rest of the file.

### Repair (index.html)

The definition is restored in signLayout, after `keep` and the chips are known: `const dialStick = chips.length > 0 && keep.some(q => q.sel === '#stickBase');`. With both grids full and the stick held over a dial hub, the pointer now takes the hub's top space (the band above the safe area), as Round 3 intended. No exception is caught or suppressed, no pointer is left out and rendering is not skipped.

### Checks (this build)

| Check | This build | 474f7d7 |
|---|---|---|
| t1-dial-hub `exact` (the retest's route and contacts, 210 drawn steps) | **4/4**: no exception and no page error; at contact 3, far drag (210,116), step 31, both placement grids are exhausted and MOTHLIGHT HOLLOW takes the hub's top space above the band (top space used in 5 readings); every gate shown by its own sign or pointer, whole name, arrow toward it, on screen, at every reading, 0 overlaps | **2/4**: `ReferenceError: dialStick is not defined` at line 37160, contact 3, far drag, steps 31 to 35, hero (0.85766, 2.79446); the frame's pointers are left where the last frame put them (Mothlight Hollow beside the map hint, over a chip: `t1-01/474f7d7-dial-exact-error.png`) |
| t1-dial-hub `hubs`: the first 10 generated dial hubs among runIds test-contact-0 to 29, three held contacts each, at 568×320, 844×390 and 320×568 (6,300 drawn steps) | **6/6**: no exception, no page error, no gate fault, no overlap, no pointer without a free place; top space used in 41 readings at 568×320 | 568×320, first 4 hubs: **0/2**: the same ReferenceError on test-contact-2 as well (contact 2, coming back to (74,159)) |
| t1-dial-hub `names`: one name for all three gates (TRAP VAULT ×3) and three long names (UTILITY CLOSET OF THE SHADY MERCHANT, MOTHLIGHT HOLLOW EXTERMINATION WING, TRAP VAULT AND RELIC STOREROOM), at 568×320 and 320×568 | **4/4** | 3/4: the long names at 568×320 throw |
| tests/t1-undef.cjs (ESLint `no-undef` over every inline script) | **3/3**, no undefined name | **2/3**: `dialStick` at 37160 (85da3a9: at 37060) |

The browser suites that draw the hub (t1-hint-stick, t1-signs, t1-ui) now fail on any uncaught page error (`pageErrors: "fail"`), so a dangling name in any later frame fails them even when every reading passes; t1-dial-hub records every exception with its contact, stage, step and hero position.

## T1-06 and harness · Four test-harness repairs (tests only)

### A. Shot-placement history (tests/rt/b-duel.cjs)

faceOpen chose the spot and heading, moved the hero and pointed the mouse, and only returned them at the end, so a failure in `mouse.move` lost them (the retest's `faults.txt`: "pointer lost" with only k, stage and error). faceOpen now takes shotRetry's `mark` and records `{ x, z, heading }` the moment they are chosen, before the hero is moved ("placement: moving the hero to the chosen spot") and again before the aim ("placement: aiming the chosen heading"); all four call sites (Duel 1 host, its solo control, Duel 2 reversed guest, its solo control) pass it.

tests/b-duel-tries.cjs gains a placement section that runs the real shotRetry, faceOpen, guard and shot checks, extracted from tests/rt/b-duel.cjs, for each of the four call sites, faulting the pointer, the move or the shot, and a clean case: earlier refusals stay, the interrupted try keeps k, stage, error, spot and heading, an unconfirmed observation cannot pass, and a run with no valid measurement fails.

| Check | This build | 474f7d7's driver |
|---|---|---|
| tests/b-duel-tries.cjs (closed T1-06 cases and the new placement section) | **30/30** | **22/30**: the 8 placement cases (pointer fault and move fault at each of the four call sites) lose the spot and heading; every closed case still passes |

### B. Network configuration history (tests/net-lab.cjs)

Each message is now counted against the link configuration in force when it is sent. Every pair keeps a history of segments (one per setLink or profile install, with its values and the profile that set it; a pair that carries traffic before it was ever set gets a first segment marked default). `unconfigured()` reads the history, so traffic sent before a pair was configured stays reported afterwards. `useProfile(...).report()` judges the profile's own window (from its install to the next declared `useProfile` on that pair, or now): default traffic at any time fails and stays listed; a cut (down, then restored by setLink) is a legitimate cut, listed; a segment set to other values with no new `useProfile` is an undeclared change and fails; earlier traffic under another configured profile is listed as an intentional earlier configuration, not a fault; own traffic must exist, its losses fit the profile and every drawn delay lie in its range. Delivery, delay drawing, loss and ordering are unchanged.

tests/net-config.cjs gains a `history` section: the retest's sequence (eight sends on a pair before it is configured, then a 1 ms, zero-jitter, zero-loss profile, then `report()` with no further traffic) now fails and keeps the eight default sends; eight more sends under the profile are its own and the earlier sends still fail; the pair's record shows the default segment (8) before the profile's (8); a profile installed before any traffic passes (300 sends of its own, delays 1 ms); a declared transition (a second `useProfile`) passes, listing the first profile's 50 sends as before its window and counting only its own 200, and the first profile's own report judges its closed window alone; a cut and restore during a profile is listed as a cut and does not fail it; a link set to other values without a new `useProfile` fails (an undeclared change, its 20 sends listed); drawn delays outside the profile's range fail.

| Check | This build | 474f7d7's net-lab |
|---|---|---|
| tests/net-config.cjs | **49/49** | **40/49**: every `history` control fails; the retest's sequence returns `ok: true` with `unconfigured: []` |
| tests/duel-settle-online.cjs (four conditions × both host assignments × six kinds × eight offsets) | **400/400**, each condition's report on the new history (for example loss, B hosting: 6,675 messages, 631 simulated losses, delays 32.0 to 48.0 ms, no traffic on an unconfigured link) | (regression only) |

### C. Duel health attribution on a final pulse (tests/duel.cjs, tests/duel-attr.cjs)

The reader recognised a burn or shock pulse only when the status's tick timer went up. On the step that ends the status the game's tickAway deals the pulse and clears the timer to zero in the same step, so the last pulse was called unexplained. tests/duel-attr.cjs (new) is the reader on its own: a pulse is due on a step when the status is active and its tick timer, less the step, reaches 1e-8 or less on the step's starting state (tickAway's own rule), whatever the timer reads after; the amount is the carried amount through the hero's damage rule; burn and shock pulses on one step add up; hits and the medic aid as before; anything else is unexplained. tests/duel.cjs calls it. tickAway, combat, statuses, damage and transfers are unchanged.

tests/duel-attr.cjs, **17/17**: the retest's two traces replayed through the game's own tickAway (taken from index.html, 60 steps a second) give HP 53→51→49→47 at steps 12114, 12144, 12174 and 73→70→67→64 at 11368, 11398, 11428, and every change is explained, the last as the final pulse; Round 5's reader, kept in the file, leaves the final −2 at 12174 and the final −3 at 11428 unexplained (the negative control); ordinary burn and shock pulses are explained; simultaneous burn and shock pulses explain their sum and not one alone; a status that expires with no pulse due deals nothing, and a loss on that step is unexplained; a wrong amount at a final or an ordinary pulse, a loss with no pulse or hit, and a heal off the medic's step are unexplained; a hit on a pulse step explains the loss; an empty trace cannot pass.

tests/duel.cjs runs (both Duels, the A3-10 reader in use): **40/40** in duel1, duel2, duel4, duel7, duel8 and duel9. duel3 stopped at "friend hurts an enemy" (the friend's pilot stuck before its door, 300 s): the door aid was added. duel5 and duel6 (before the friend's guard) stopped at "after a hit settle": the friend fell to the host's first exchange and the Duel ended before the sample step; the friend's guard was added, and the three runs after it passed. In these runs the host's arrival carried no burn or shock, so the final-pulse path was exercised by tests/duel-attr.cjs's replay of the game's own tickAway, not by a live trace. The door aid was not triggered in any later run.

### D. Co-op Workshop rollback fixture (tests/coop-workshop.cjs)

The fixture released the guest's stick by polling the guest's frame from Node; on a loaded machine the release landed after the guest had recorded pressed steps through F − 1, so both phones legitimately saw the guest moving, both won and both were paid (the retest's F 663: released at guest step 664, known 667; five downstream checks then failed). Now:

- **The guest's input is scheduled by step inside the game.** The stick reads 1 for every step the guest records below R = F − 2 and 0 from R on (a getter on the test input, sampled as each step is recorded). The step the hook at F reads is the guest's 0 whatever the wall clock does.
- **The host's prediction is established, not hoped for.** The host predicts the guest's press at F only if it steps F before any guest message carrying step R arrives. In one loaded run here the host was 11 steps behind the guest, stepped F once with the 0 already known, and nothing was predicted (that run failed the new fixture check rather than passing vacuously). As a test aid on the guest's page only, the guest's rollback messages (topic `cc.rb`) that already hold step R are not sent until the host's own hook has run at F; each held message is counted. The game's next message carries every press the host has not acknowledged, so nothing is lost: the host learns the 0 after it stepped F, as behind a slower link. The hold lifts as soon as the host has stepped F (or after 8 s, which fails the check).
- **The sequence is checked before the payout counts:** scheduled (1 at R − 1, 0 at R, installed before R), the hold lifted without timing out, the host's first run of F read 1, the guest's own run read 0, the host rolled back and its replay of F read 0. Then every existing payout, persistence, profile-isolation and replay assertion runs unchanged.

`WK_RELEASE=<n>` moves the scheduled release to F + n; with `WK_RELEASE=2` the guest is still pressing at F − 1, the retest's loaded pattern, and the fixture and five downstream checks fail exactly as in the retest (both see 1, both win, both paid).

| Run | Result |
|---|---|
| tests/coop-workshop.cjs, the step-scheduled fixture before the hold was added (3 runs, under load) | 19/19, 19/19, and one run **17/19**: the host was 11 steps behind the guest, stepped F once with the guest's 0 already known, no prediction, no rollback; the fixture check and the payout check after it failed (no vacuous pass). This is why the hold was added. |
| tests/coop-workshop.cjs with the hold (6 runs) | **19/19** every run; the hold engaged each time (held 5, 1, 1, 3, 2 messages; the guest up to 11 steps ahead of the host); host hook 1 then 0 on replay, guest 0, a rollback, no room win, no payout |
| `WK_RELEASE=2` negative control (3 runs, one before and two after the hold) | **13/19** every run: both clients see the guest moving (hook 1 on both), both win, both paid; the fixture check and the same five downstream checks fail (totals 30 against 25 and 56 against 51), the retest's pattern |

## Browser and multiplayer test reliability

### Co-op gate and door votes (tests/rt/t1-signs.cjs)

The vote scenarios read the host, then the guest, one after the other, then held each; under load a reading could outlive the vote and inspect the next room or the Wager menu (the retest's 102/105 and 21/27). Now both clients are read at once (`pairRead`: both audits in parallel), each reading must show the vote (a reading without it is a fault, "the vote is not showing at this reading", with its seconds left recorded), the held readings press both touch screens together and read both three times (`heldPair`), and the verdict requires six readings from each client, six ordinary and six held. Both clients must then enter the same stop and room. The voting rules, deadlines and waits are unchanged.

### Duel and FFA pilots (tests/duel.cjs, tests/matches.cjs, tests/mw-lab.cjs)

The retest's duel and matches runs ended before the invasion or purchase when a pilot died first (Mothlight Hollow before the Bounty Notice; P2 in ffa3 at step 10742 with no tickets). tests/mw-lab.cjs gains `guard(pages, seats, label)`: at one synchronized step (the game's `__RB.atF` hook, the same step on every client) the guarded seats' maximum health is saved and set, with health, to 99999; `off()` restores the saved maximum and fills health to it at another synchronized step, and throws if a seat is still guarded. duel.cjs guards the host until it is free to invade (and again until it is free to invade a second time) and the guest until it is free to invade; matches.cjs guards the buying seats in ffa3, teams and teams-shared until each has bought. Every guard window is recorded in the run's evidence. Purchases, ticket use, invasion, eviction, death, results and synchronization are still the game's own and still checked; deaths after the guard is off are untouched.

### Co-op services extra gold and browser performance

**Co-op services extra gold: found, harness defect, repaired (test only).** The retest saw both clients end the friendly-mimic encounter at [5, 13] against [4, 12] and could not find the source. An observation-only, per-step gold trace (each client, every step for 600 steps: both heroes' gold, the standing foes, the floor coins, whether the encounter was done) reproduced it here once in five runs (csonline2): the mimic paid the friend its 8 at step 753 (4,4 → 4,12, the encounter done), and at step 854 one of the Room's remaining foes, which the test itself leaves at 1 health, was defeated and its gold went to both heroes (4,12 → 5,13, foes 3 → 2). The old check counted every gold change in its 120-step wait as the mimic's. It now explains each change: at the encounter's step, exactly +8 for the friend and nothing for the host; at any other step, only alongside a defeated foe and never a loss; both clients' traces equal; the final gold equal to the trace. The game's gold rules are unchanged. With the new check the encounter section passed in every run where the test placed its encounter (six runs); see Failures for the runs where it did not.

**Browser performance.** Every browser timing failure here happened at load averages of 20 to 25 on 4 CPUs, and each one either passed on rerun or failed the same way on 474f7d7: rejoin-browser passed 17/17 first time; save-guard-browser's one failure was the retest's "Save now" click timeout (the button never held still for the 5 s locator wait); t1-ui's co-op TIME UP reading, modes-browser's co-op room move and online.cjs's relay control read are listed below with their reruns. A direct measure of the game change: `signKeep()` costs 0.10 ms per call on this build and 0.14 ms on 474f7d7 in the same room (2,000 calls each, same page, SwiftShader), so the new text measure adds no frame cost. No threshold, deadline or wait was changed. t1-ui's TIME UP samples now also record each page's simulation step, settled step and wall time (an observation only), so a page that is not advancing can be told from a wrong clock.

**New, recorded, not changed: a desync after the R&D link break (both builds).** tests/coop-services-online.cjs's "R&D, 2 clients, link break" (a 2 s link break right after the friend confirms an R&D operation) ended with `desync` 1 to 3 on both clients in some runs, the operation still landing once on the friend's build and both clients still agreeing on both builds. Targeted runs (`ONLY=rnd`): this build 1 of 3 clean (desync 1 in two), **474f7d7 2 of 3 clean (desync 1 in one)**. It is not introduced by Round 6. It is the game's rollback detecting a state difference after the cut; nothing in the round touches rollback, so it is recorded for the owner and the retest and left open.

**Not repaired: shared-team and PvPvE campaign matches (both builds).** tests/matches.cjs `MODE=teams-shared` and `MODE=pvpve` did not complete here on this build or on 474f7d7 (474f7d7's own tests and build): teams-shared timed out waiting for P1's pilot to buy the team's Visitor Pass (900 s; the guard kept P1 alive, so it is the pilot's shopping, not a death); pvpve timed out with all three pilots standing on the first room's door vote (three doors, all three pilots within a step of the same door, the vote never closing). The retest ran only the default ffa3. These pilots were not changed; the failures are recorded as harness coverage gaps.

## S-01 · Two longest hints at 130 % below the resting screen (open, design decision)

At 568×320 with Noto Sans at 130 % metrics, the game's two longest hints wrap, at rest (no stick held), to 9 and 8 lines in the hint's own column at its own place (top y 150): the words reach y 357 and 334 on a 320 px screen. Seven readings per hint in this round's t1-hint-fit runs record it, the same as on 474f7d7 and 85da3a9. It is recorded as a separate note and not counted as a pass or a failure.

The Round 6 text measurement does not change the hint's resting place or width, so it does not change S-01. The geometry is available to fix it: with the stick held, the Round 5 fallback already lays the same words out at 225 px and 6 lines, clear of everything, at [319.71, 64, 537.71, 202]. Doing that at rest, or moving the resting hint up from y 150, would change the approved resting layout of the hint (its place and width with no stick), so it is a design decision. **S-01 is left open**, with these options for the owner:

1. At rest, when the hint's own column would run off the screen, lay it out with the same measured-width fallback the held stick uses (same words, font, size, weight, colour and shadow; another width and place).
2. Move the resting hint up when it would run off the screen, keeping its width (it then meets the goal clock and other HUD above it on this size).
3. Leave it: only the two longest hints at 130 % metrics on 568×320 are affected.

## Regression

All on this build's index.html (blob `7d9d6a9abf45f2d1e78b367d053fb8914cefcd33`) with the tests as committed, except where a row names a rerun after a test-only change. Browser suites ran in Chrome for Testing 131.0.6778.204 headless shell with full WebGL (SwiftShader, final GPU draw included). jsdom suites ran over tests/net-lab.cjs (simulated network). Chromium multi-browser suites used a local PeerServer and real WebRTC on one machine (tests/rt/lab.cjs adds the lab lag); tests/online.cjs is the real browser transport, direct and over a local MQTT relay. Up to five suites ran at once on 4 CPUs (load averages 10 to 25); every failure is listed under Failures, retries and test aids with its rerun.

| Suite | Result |
|---|---|
| tests/rt/t1-hint-fit.cjs (exact, fonts, grid, walk, dials, flat) | **134/134**; after the fonts read-out change, `ONLY=fonts,flat` **100/100** |
| tests/rt/t1-dial-hub.cjs (new) | **14/14** |
| tests/t1-undef.cjs (new) | **3/3** |
| tests/rt/t1-hint-stick.cjs (six sizes) | **62/62** in Noto Sans Bold, **62/62** in Roboto Bold, **62/62** in the machine font (Inter); with `FLAT_RANGES=1` (Roboto): first run, every reading check passed at all six sizes (62/62; the room hint reported 2 to 4 flat lines); its new "aid in force" check was wrong and was corrected; the reruns at the heaviest load did not reach the room hint before its 15 s deadline (see Failures) |
| tests/rt/t1-signs.cjs (dial hubs, secrets, duplicates, services, vault rooms, shared gate and door votes, all six sizes) | **106/106** in Noto Sans Bold (paired vote readings: six per client, six held); with `FLAT_RANGES=1`: **107/107** after the in-force check was corrected (106 reading checks; the aid installed on all 36 pages, 11,499 text boxes flattened) |
| tests/rt/t1-stick.cjs | **PASS** in Noto and in Roboto (232 readings, 3>2>1>0>1>2>3, moved clear in 230 held); with `FLAT_RANGES=1` **PASS** (230 moved) |
| tests/rt/t1-ui.cjs | 61/62 three times on this build and once on 474f7d7 side by side (T1-03's co-op clock window under load); after the harness repair **62/62** |
| tests/t1-hud.cjs | **13/13** |
| tests/b-duel-tries.cjs | **30/30** |
| tests/fire-measure.cjs; `FM_RECORDS_ONLY=1` | **85/85**; **69/69** |
| tests/rt/b-duel.cjs (reversed guest, lab lag, rematch) | **22/22**, **22/22**, **22/22** (three full runs) |
| tests/net-config.cjs | **49/49** |
| tests/duel-settle.cjs | **16/16** |
| tests/duel-settle-online.cjs | **400/400** |
| tests/duel-attr.cjs (new) | **17/17** |
| tests/duel.cjs | **40/40** in six runs, the last four in a row (duel3, duel5 and duel6 stopped before their end: see Failures) |
| tests/duel-browser.cjs | **35/35** (ALL OK) |
| tests/matches.cjs | ffa3 **ALL OK** (Eviction exercised, guard recorded); teams **ALL OK**; final **ALL OK**; teams-shared and pvpve: fail on this build and on 474f7d7 alike (see Browser and multiplayer test reliability) |
| tests/modes-browser.cjs | 42/44 and 40/44 under load: the co-op pair's "different builds" check (both pilots take the same first Inspiration) fails the same way on 474f7d7 (`MODES=coop` side by side: 9/10 on each build); the co-op room move once and the Arena early rush once; not passed here |
| tests/coop-workshop.cjs | with the hold, **19/19** in six runs (see above) |
| tests/coop-services-online.cjs | the mimic check repaired (the retest's [5, 13] reproduced once and explained); the new check passed in every run where the encounter was placed; open: the R&D link-break desync (both builds) and, in 4 of 13 runs on this build, an encounter the test could not place (see Failures) |
| tests/rejoin-browser.cjs | **17/17** |
| tests/rt/net-shim.cjs | **2/2** |
| tests/online.cjs | direct **PASS** (six modes, 21 players, every link live and direct); relay: first run failed (the host read the guest's position before its 350 ms press arrived over the relay); rerun **PASS**, six modes, every link live and on the relay |
| Multiplayer and rollback (jsdom) | result-sync ALL OK; group-online 22/22; group-modes 108/108; possession 29/29; arena 33/34 then a timeout, rerun **48/48**; duel-transfer pass; duel-fallback ALL OK; pvp-credit 6/6; pvp-settings 28/28; battle-equiv 7/7 (after the clone was deepened); authority 5/5; net-stress all scenarios; online-bots, coop-bots ALL OK; join-diag pass; invasions 66/66; door-votes 60/60; door-votes-online 19/19 |
| Recovery, rejoin, lifecycle | recovery-combat 13/13; recovery-defects 11/11; recovery-sweep 18/18 (and 19/19 with its 75b19cd fixture); coop-rejoin 31/31; reconnect 6/6; lifecycle-sweep **87/87** (12 notes) |
| Progression and save integrity | validation-defects 15/16 without its d6fdd2b fixture, **16/16** with it; progression (browser) 46/46; save-guard-browser 5/6 in three runs on this build and in one run on 474f7d7 beside it (the "Save now" locator wait, then page loads past 30 s); not passed here; map-progression, map, map-debt 6/6; durable-p09 7/7; durable-rewards 9/9; persistence ALL OK; profile-merge 13/13; run-resume pass; workshop 86/86; economy-p1 5/5 |
| Audit 3 | audit3-defects **46/46**; audit3-final **74/74**; audit3-browser pass; audit2-cases pass |
| Other module and content suites | batch3 19/19, batch4 10/10, coop-charms and coop-duos pass with no preload, coop-services 68/68, coop-sampler 8/8, duos, followup-defects 26/26, metrics (0 page errors, rerun with OUT unset), mystery, node-content 11/11, personnel, piece-activation 53/53, reaudit-defects 29/29, review-defects 23/23, revision, risk, rival-effects (119 pieces, rerun with OUT unset), rival-hits, rival-paths 9/9, rival-sweep 119 pieces, rnd-limits, rnd-lounge, route-modes 5/5, sample-controls 43/43, secrets, services, solo-smoke, stops, three-fallback: all pass. charm-balance, net-load, net-probe and service-counts are measurements (exit 0). webrtc-diag ran (its known finding is unchanged: a loopback-only network gives no direct join) |
| Node test runner, `node --test *.test.cjs` | **163/163** |
| pvp-test.cjs | **PASS** |

## Negative controls

Each repair against 474f7d7's build and, for test repairs, 474f7d7's own test files (`git archive 474f7d7 index.html lib tests`), unless the row says otherwise. 85da3a9 where the history matters.

| Repair | Check | 474f7d7 | This build |
|---|---|---|---|
| T1-01 flat text | t1-hint-fit `ONLY=exact,fonts,flat` (this round's test, that build) | **94/106**: all 12 flat cases fail (press, return, higher press under the stick) | 106/106 (134/134 with grid, walk, dials) |
| T1-01 flat text | t1-stick, `FLAT_RANGES=1` | **FAIL**: hint moved clear in 0 held readings; signs and cues also drawn over the unmeasured hint | PASS: moved clear in 230 held |
| T1-01 flat text | t1-hint-stick room, `FLAT_RANGES=1` | **3/8**: the stick covers the hint at 320×568, 375×667, 390×844, 568×320 and 844×390 | (see Regression: every reading passed in the six-size flat run) |
| T1-01 flat text | the machine's real-height fonts (Roboto, DejaVu, Liberation) | pass (they were never the defect) | pass |
| T1-01 dial hub | t1-dial-hub exact; hubs (568×320, 4); names | **2/4**, **0/2**, **3/4**: the ReferenceError at 37160 | 4/4, 6/6, 4/4 |
| T1-01 dial hub | t1-undef (no-undef over every inline script) | **2/3**: `dialStick` (85da3a9: 2/3, line 37060) | 3/3 |
| A shot placement | b-duel-tries with 474f7d7's tests/rt/b-duel.cjs | **22/30** | 30/30 |
| B network history | net-config with 474f7d7's tests/net-lab.cjs | **40/49**: the retest's sequence returns `ok: true` | 49/49 |
| C final pulse | Round 5's reader (kept in tests/duel-attr.cjs) on the retest's two traces | both final pulses unexplained | both explained |
| D Workshop fixture | `WK_RELEASE=2` (the retest's late release), three runs | **13/19** each: both see the guest moving, both win, both paid | 19/19 (default schedule), six runs |
| Co-op gold check | the old check on csonline2's trace | fails ([5, 13] against [4, 12]) | the new check explains the +1 each as a defeated foe's gold |

The vote readings have no deterministic negative control: the old sequential reading failed only when a reading outlived the vote under load. The new readings make that case a fault ("the vote is not showing at this reading") instead of a pass on the wrong screen.

## Failures, retries and test aids

Every failure is kept in its log under `tests/evidence/round6-2026-12-22/logs/`; none was dropped from a total, and none was rerun until green without a recorded cause.

**Found by this round's own runs and repaired (tests only):**

- **coop-workshop, first fixture version (step scheduling only), 1 of 3 runs 17/19.** The host was 11 steps behind the guest and stepped F once, with the guest's 0 already known: no prediction, no rollback. The new fixture check failed instead of passing vacuously. Repaired with the hold on the guest's rollback messages; 19/19 in six runs after.
- **duel.cjs run 3: "timeout waiting for friend hurts an enemy".** The friend's pilot stood in a cleared room with its exit open and one door ((0, −8.85), the hero at (−0.37, 5.48)), made no way to it for 300 s (22 escapes). doorAid added; not triggered in any later run. Whether that door was truly unreachable (a level problem) was not established; the record keeps the room state.
- **duel.cjs runs 5 and 6: "after a hit settle" timeout.** The friend fell to the host's first exchange in its own run and the Duel ended before the sample step. The friend's guard through the first invasion was added; the three runs after it passed 40/40.
- **t1-hint-stick and t1-signs with `FLAT_RANGES=1`, first runs: 62/63 and 106/107.** Every reading passed; the new "aid in force" check failed because it required every page to have flattened text, but hub and title pages measure none and a reload resets the page's count. Corrected (installed on every page, counts kept across reloads, total above zero; the room scenario must see the hint flat at its contact). The corrected t1-signs flat run: **107/107**.
- **coop-services-online, the mimic's gold (csonline2: [5, 13] against [4, 12]).** The retest's failure, reproduced and traced to a defeated foe's gold during the wait; the check now explains every change. The new check passed in every run where the encounter was placed.
- **t1-hint-fit fonts scenario**: the record named no font for the second longer hint (faces read before the replaced text was laid out). Now read after the first reading; `ONLY=fonts,flat` 100/100.

**Environment and runner faults (not the game, not the tests):**

- **battle-equiv**: could not read 245094b from the shallow clone. After `git fetch --unshallow`: pass.
- **validation-defects 15/16**: its Z5 migration fixture (d6fdd2b) was missing. With the fixture: **16/16**.
- **metrics and rival-effects**: this round's runner exported `OUT` as a folder, which both read as their output file, so each stopped with EISDIR when writing at the end. Reruns with `OUT` unset: metrics 0 page errors; rival-effects ALL OK, 119 pieces.
- **t1-signs in Roboto (real-height lines)**: stopped by me after 168 s to free the machine (Roboto's real-height case is covered by t1-hint-stick and t1-stick in Roboto, and Roboto's flat case by the flat runs). Its 11/12 is not counted.

**Load timing, passed on rerun or failing the same way on 474f7d7:**

- **arena 33/34 then a timeout** (P2 out of the match before the centre check; Round 5 saw the same on its first run): rerun **48/48**.
- **t1-ui 61/62, three times on this build and once on 474f7d7**: T1-03's co-op "TIME UP and never TIME 0s" saw one client stay at "TIME 1s" for the whole sampling window (the guest in the first run, the host in the second); the other client showed TIME UP. The new step and time notes show why: the host went from step 1058 to 1261 in 14 s (about a quarter of real time) and the fixed 60-round window closed 9 steps before the deadline; 474f7d7 failed the same way, side by side. The readings now go on until both clients have read past the deadline step (within 90 s of wall time); every reading's requirement is unchanged. after the window repair **62/62** (the co-op clock read past the deadline on both clients)
- **modes-browser 42/44**: the co-op pair did not move through a room together and both took the same build inside the window. Rerun 40/44 (the same co-op pair, and the Arena early rush). `MODES=coop` on both builds side by side: 9/10 each, the same "different builds" failure. Not passed here; recorded.
- **online.cjs relay leg**: the host had not yet seen the guest's 350 ms W press when it read the guest's position (relay sends every 100 ms). Rerun **PASS** (six modes, 21 players, every link on the relay).
- **save-guard-browser 5/6**: the "Save now" button did not hold still for the 5 s locator wait (the retest's failure). Reruns on this build and on 474f7d7 side by side: both 5/6 (a page load past its 30 s deadline). Not passed here; recorded.
- **t1-hint-stick flat reruns**: at load average about 24 the room hint did not clear its banner within the 15 s deadline at one or all sizes (a direct probe: 1.5 s of game time in 15 s of wall time). The first six-size flat run passed every reading; 474f7d7's room-only flat run fails at every touch size.

**Recorded, not repaired:**

- **matches.cjs teams-shared and pvpve**: fail on this build and on 474f7d7 alike (pilot shopping and a three-way door vote that never closes); see above.
- **coop-services-online R&D link break, desync 1 to 3**: on both builds; see above.
- **coop-services-online, encounter not placed (this build, 4 of 13 runs).** The test puts a friendly mimic in its chosen Room through the game's own `pfRoomSetup` with a stubbed draw; in four runs the game placed none (`g.pfE` null; the Room was Mothlight Hollow in each run where the state was printed), so the encounter checks failed (no vacuous pass). 474f7d7 placed it in all 10 runs made alongside. The code involved (`pfRoomSetup`, `secFree`) is unchanged, the route differs from run to run on both builds, and the Round 6 code does nothing in jsdom (no text boxes there: `signText` returns nothing exactly where the old filter skipped); a probe of five more runs placed it every time on both builds. The cause is not established; recorded for the retest.
- **S-01**: a design decision; see above.

**Test aids** (all labelled in the records): the flat-range aid (tests/rt/flat-aid.cjs, `FLAT_RANGES=1`) and a served Roboto Bold with zero ascent and descent, in place of the retest's machine; fontconfig per browser for Roboto, Noto Sans, Noto Sans ExtraBold, Rubik, DejaVu Sans and Liberation Sans; the retest's dial route set up by `CampaignMap.forGame` and the hero put back between contacts; one name or three long names given to a hub's gates (t1-dial-hub `names`); the scheduled guest input and the held guest messages in coop-workshop; `guard()` for shoppers (duel.cjs host twice and guest; matches.cjs ffa3, teams and teams-shared buyers) and for the invaded friend; `doorAid()` for a stuck pilot (not triggered after it was added); the Round 5 aids unchanged (Barrage Halls entered directly with tips reset and sturdy heroes, the jsdom `Range.getClientRects` stand-in, the medic, open-floor shot placement). No test sets a winner, a result or an input outside these.

## Environment and unavailable coverage

- **Machine.** A cloud container with 4 CPUs and no GPU. Node 22.24.0; Playwright 1.49.1; jsdom 26; peer; PeerJS 1.5.5; three.js 0.128.0; `@fontsource/noto-sans`, `@fontsource/rubik` and `@fontsource/roboto` for the served and fontconfig fonts; ESLint (preinstalled) for tests/t1-undef.cjs; Chrome for Testing 131.0.6778.204 headless shell. The machine's default sans-serif is Inter; DejaVu Sans and Liberation Sans are installed; Roboto, Noto Sans (Bold and ExtraBold) and Rubik were selected per browser with fontconfig files.
- **Rendering.** Every browser suite drew with full WebGL through SwiftShader, final GPU draw included. No accelerated or draw-skipping renderer was used.
- **Fonts.** This machine's Chromium never reports zero-height lines with an installed Roboto Bold; the retest's machine did. The condition was reproduced by the browser itself with a served Roboto Bold with zero ascent and descent overrides, and by the flat-range aid on any font. **The retest's native configuration is NOT VERIFIED from here.** Noto Sans ExtraBold, Rubik and the 115 % and 130 % metrics were covered through t1-hint-fit's served fonts; DejaVu Sans Bold and Liberation Sans Bold through its machine-font cases (four sizes, three texts each). t1-hint-stick ran in Noto, Roboto, the machine font and Roboto with the flat aid, not in DejaVu, Liberation, Rubik or Noto ExtraBold.
- **Touch.** CDP `Input.dispatchTouchEvent` into the game's own touch handler. **No physical phone: real devices, Safari, Firefox and phone system fonts are NOT VERIFIED.**
- **Network.** jsdom suites over the simulated network (tests/net-lab.cjs); Chromium multi-browser suites over a local PeerServer and real WebRTC on one machine (tests/rt/lab.cjs adds lab lag); tests/online.cjs is the real browser transport, direct and over a local aedes MQTT broker (aedes 0.51, websocket-stream, mqtt 5.17.0, installed on this machine only, after the owner's "Install and run"). **The public PeerJS server, TURN, public MQTT relays and separate networks are NOT VERIFIED.**
- **Git history.** The container's clone was shallow; it was deepened (`git fetch --unshallow`) for battle-equiv's 245094b, and the old-build fixtures of validation-defects (d6fdd2b), recovery-sweep (75b19cd) and lifecycle-sweep (0b4b95c, 24a696c) were written to /tmp from git.
- **Load.** Up to five suites ran at once on 4 CPUs; load averages reached 21 to 25 in the last hour, and a direct probe showed the game running at about a tenth of real time then. Timing failures from that load are listed with their reruns; no deadline or threshold was changed to pass them.
- **GitHub Pages.** The Pages workflow's run for each push was read through the GitHub API (see Deployment). This machine's network does not allow skuhm.github.io, so the served page's bytes and SHA-256 were not compared: **NOT VERIFIED**. The Pages settings endpoint is also closed to this machine.

## Raw evidence

`tests/evidence/round6-2026-12-22/` holds every suite's log from these runs (`logs/w1` to `logs/w13`, each with its `_summary.tsv` of exit codes and times where the wave had one), each suite's JSON record (`records/`, the two largest gzipped), the runner and its job lists, the probes (`repro/`), and the key screenshots (`t1-01/`: the retest's contact in zero-ascent Roboto and with the aid on this build and on 474f7d7, and the dial hub's step 31 on both). The wave folders: w1 the new tests and their controls; w2 the browser suites; w3 the jsdom suites; w4 to w13 the reruns and controls named in this record. `logs/encounter` holds the co-op encounter placement runs on both builds and the probe's logs (its script is `repro/encounter-probe.cjs`); `logs/probes` holds the flat-text and dial probes on both builds, the signKeep timing (`repro/signkeep-bench.cjs`) and the runner's chain logs; `logs/workshop-hold-*.log` are the Workshop hold run and its late-release control.

### Reproduction commands

Node 22 with Playwright 1.49.1, jsdom 26, peer, PeerJS 1.5.5 and three.js 0.128.0 on `NODE_PATH` (and ESLint for t1-undef); `CHROMIUM_PATH` and `CHROME_PATH` set to a Chromium headless shell. `$NOTO` and `$ROBOTO` are fontconfig files that alias `system-ui` and `sans-serif` to Noto Sans or Roboto (t1-hint-fit and t1-dial-hub write their own).

```sh
mkdir -p /tmp/c474 && git archive 474f7d7 index.html lib tests | tar -x -C /tmp/c474   # the negative-control tree

# T1-01, flat text
node tests/rt/t1-hint-fit.cjs /tmp/hf                                                 # 134/134
ONLY=exact,fonts,flat BUILD=/tmp/c474/index.html node tests/rt/t1-hint-fit.cjs /tmp/hf474   # control: 94/106
FLAT_RANGES=1 FONTCONFIG_FILE=$ROBOTO node tests/rt/t1-stick.cjs /tmp/sf              # PASS, moved in 230
FLAT_RANGES=1 FONTCONFIG_FILE=$ROBOTO BUILD=/tmp/c474/index.html node tests/rt/t1-stick.cjs /tmp/sf474   # control: moved in 0
FLAT_RANGES=1 FONTCONFIG_FILE=$ROBOTO node tests/rt/t1-hint-stick.cjs /tmp/hsf        # six sizes, the aid in force
FLAT_RANGES=1 FONTCONFIG_FILE=$ROBOTO ONLY=room BUILD=/tmp/c474/index.html node tests/rt/t1-hint-stick.cjs /tmp/hsf474   # control: 3/8
FONTCONFIG_FILE=$NOTO node tests/rt/t1-hint-stick.cjs /tmp/hs-noto                    # 62/62 (also $ROBOTO and the machine font)
FONTCONFIG_FILE=$NOTO node tests/rt/t1-signs.cjs /tmp/signs-noto                      # 106/106

# T1-01, dial hub
node tests/rt/t1-dial-hub.cjs /tmp/dh                                                 # 14/14
ONLY=exact,hubs,names HUBSIZES=568x320 MAXHUBS=4 BUILD=/tmp/c474/index.html node tests/rt/t1-dial-hub.cjs /tmp/dh474   # control: 5/10
node tests/t1-undef.cjs && BUILD=/tmp/c474/index.html node tests/t1-undef.cjs         # 3/3; control: dialStick at 37160

# Harness repairs
node tests/b-duel-tries.cjs && B_DUEL=/tmp/c474/tests/rt/b-duel.cjs node tests/b-duel-tries.cjs        # 30/30; 22/30
node tests/net-config.cjs && B_NETLAB=/tmp/c474/tests/net-lab.cjs node tests/net-config.cjs           # 49/49; 40/49
node tests/duel-attr.cjs                                                              # 17/17
node tests/duel.cjs                                                                   # 40/40 (run it several times)
node tests/coop-workshop.cjs && WK_RELEASE=2 node tests/coop-workshop.cjs             # 19/19; control 13/19
node tests/coop-services-online.cjs                                                   # the mimic check explains every gold change
ONLY=rnd node tests/coop-services-online.cjs; (cd /tmp/c474 && ONLY=rnd node tests/coop-services-online.cjs)   # the R&D link-break desync, both builds
```

## Scope

No economy, balance, difficulty, progression, PvP rule, Duel draw granularity, combat, firing, movement, speed, bot fill, allegiance, restoration, power or charm cap, Workshop mechanic, voting rule, map topology, physical exit, Look asset, visual design or deferred phase changed. The only game changes are the text measurement for the sign layout (signText and its three callers) and the restored `dialStick` definition in index.html. No production networking changed (tests/net-lab.cjs and tests/rt/lab.cjs are test simulators). Audit 3 stays closed. D01–D22 stay open and unchanged; D20 stays deferred. No historical testing or audit report was edited.
