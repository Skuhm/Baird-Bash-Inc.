# BBI Testing 1 · Round 1 fixes

**Base.** Testing documentation ccfbdec (Testing 1 Round 1 on implementation 50fc866). Audit 3 is closed (d7c896f) and was not reopened. Main had no code change after 50fc866: ccfbdec and d7c896f changed documents only.
**Candidate.** Implementation 5c2d618 (game and new tests) and 699ff41 (two older tests brought up to the new screens), on ccfbdec. This write-up follows in its own commit.
**Changed files.** index.html; tests/rt/b-duel.cjs, tests/progression.cjs, tests/audit3-browser.cjs; new tests/rt/fire-measure.cjs, tests/fire-measure.cjs, tests/t1-hud.cjs, tests/rt/t1-ui.cjs; this document. Historical documents untouched.

Each finding below has the reproduction from BBI-Testing-1-Defects.md, what I saw when I reproduced it, the cause, the changed locations (line numbers in the candidate's index.html), the repair, the tests with their negative controls, the results and what is still open. Evidence is kept apart as the brief asks: **jsdom** (simulated page, the game's own step), **Chromium** (independent Chromium processes with WebGL through tests/rt/lab.cjs, one per player, joined over the lab's local relay), **public site** and **physical devices**. Every test aid is named where it is used.

## T1-01 · Overlapping puzzle and shop signs

**Reproduction.** Fresh Map run, Easy, first Inspiration, hero left at spawn, at 390×844 in Chromium. Reproduced on 50fc866: the three dial symbols were 104×34 boxes at (198,428), (210,447) and (248,453), overlapping each other and the shop sign at (281,425); the Personnel File label covered the hero (hero at 195,404, label 113–217 × 398–422). The dials' instruction was dropped on narrow screens (`#signs.tight .sign .tg{display:none}`).

**Cause.** Every hub sign was an ordinary 104 px sign placed at its own projected point, with no knowledge of the hero, the shop or its neighbours, and the tight style hid the dials' instruction.

**Repair (index.html).**
- 256–260: a dial's symbol (and a lift pad's number) is a round chip on its pad (`.sign.dial`), sized from the space between the pads on screen (16 to 26 px), and the dials' and lift's instruction is kept on narrow screens (`.sign.keep`).
- 24106 `secSign` takes a class and layout flags; 24139 `secDialsBuild` makes the chips and hangs the THREE DIALS title below the dials (open ground, away from the stall); the lift pads' numbers are chips too.
- 36781–36930 `signSafe`, `signHero`, `signCue`, `signLayout`, called from `render()` at 37258 in place of the old per-sign placement. Chips sit on their pads; a chip under the hero steps above its head; every other sign keeps clear of the hero, the chips, the gates' signs and each other, trying its own spot first and then spots further out. Nothing moves in the world and nothing about the puzzle changes: the chips show each dial's current symbol, never the code, and stepping on a pad works as before.

**Tests.** tests/rt/t1-ui.cjs, Chromium, 320×568, 375×667, 390×844, 844×390 and 1280×800. Test aid: a fresh Map run is restarted until its opening crossroads hosts the dials (they are a run's secret); to turn a dial the hero is moved onto its pad and back to its spawn spot, as walking there would.
- No sign, chip or pointer overlaps another and none covers the hero (fresh, after a reload and Resume, while standing on each pad, after stepping off, in a co-op run on both screens, at Trap Vault exits).
- Each chip shows its dial's current symbol (not the code) and is at least 16 px; each dial turns when stood on and its chip follows.

**Negative control.** The same test on 50fc866: 11 of its 18 T1-01 checks fail (the dial boxes over each other and over the shop, the Personnel File label over the hero, signs off screen). The 7 that pass check the puzzle itself (the symbol shown, the dial turning), which this repair keeps as it was.

**Results.** Chromium: all T1-01 checks pass at the five sizes (tests/rt/t1-ui.cjs 56/56 on the candidate; 7/44 on 50fc866). jsdom: not applicable (layout needs a drawn page).

**Limits.** Checked in emulated viewports in Chromium, not on phones. The layout assumes the hero is the one the camera follows (in co-op, each screen's own hero).

## T1-02 · Destination choices start outside the view

**Reproduction.** As T1-01, then the Trap Vault exits after a deadline. Reproduced on 50fc866 at 390×844: the three opening gate signs started at x 347, 422 and 497 (screen 390 wide), so none was readable; at 844×390 one began above the screen.

**Cause.** The follow camera centres the hero, and a gate's sign was drawn only where its gate projects, so off-screen gates had no visible direction.

**Repair (index.html).** Gates are marked where their signs are made: hub doors 35895, room exits 7558 (`roomDoorSigns`), revealed side doors 24152 and 24162. In `signLayout` (36811 on) a gate whose door is in view shows its sign, kept inside the screen; a gate whose door is off screen, or whose sign would land on a neighbour's, gets a compact pointer at the screen's edge (`#cues`, CSS 259–262, `signCue`): the gate's name and an arrow, on the line from the hero toward the gate, in the band below the top bar and above the thumb controls (`signSafe` measures the bar and the controls; on a touch screen the lowest quarter stays free), slid along the edge clear of the hero and every other sign, with the arrow pointing at the gate from where it ends up. The pointers mirror the gates the game already shows (names, lock marks, revealed doors only). Gate positions, collision, hidden routes and voting are unchanged; physical exits did not move (D20).

**Tests.** tests/rt/t1-ui.cjs, Chromium: at the five sizes from spawn; after a reload and Resume (320×568 and 390×844); at 375×667 in a Trap Vault room after its deadline and after a win (test aid: the room clock moved to 1.5 s before its deadline, sturdy hero, the relic put in the hero's hands at the door); and in a two-player co-op run on both screens. Each gate must be its sign wholly on screen, or a pointer inside the band, clear of the hero, whose arrow is within 12° of the gate's bearing.

**Negative control.** 50fc866: all 9 T1-02 checks fail (gate signs partly or wholly off screen, nothing pointing to them).

**Results.** Chromium: all T1-02 checks pass (tests/rt/t1-ui.cjs 56/56 on the candidate; 7/44 on 50fc866).

**Limits.** Shared votes: the co-op check covers the shared opening crossroads on both screens, not a vote in progress. Not checked on phones.

## T1-03 · Expired clock still warns during exit selection

**Reproduction.** Trap Vault relic room left to its 150-second deadline, hero alive. Reproduced on 50fc866 in jsdom: once the room ended lost, the clock showed a red TIME 0s and the goal line "0s · DART HALL · RELIC" through the exit choice.

**Cause.** The HUD read the clock out of the goal line (`goalClock(gi.lbl)`) whatever the room's state, and the goal line still counted down to zero after the room was over.

**Repair (index.html).** 36026–36045 `GOAL_RES`, `goalStrip`, `goalSettled`; 36139–36141 in `updateHud`; 477 `#goalClock.done`. Once a room is over (`g.roomDone`, area or Crawl room), the goal line drops its clock and says how the room ended, and the clock shows that outcome for three seconds (CLEARED, TIME UP or ROOM LOST, not red), then nothing. Deadlines, penalties, rewards and the next room's clock are the game's own and unchanged.

**Tests.** tests/t1-hud.cjs (jsdom, the game's own step and HUD; test aids: the room clock moved near its deadline, a sturdy hero, the relic carried to the door, the hero put in the light with the meter nearly full, the boss's health set to zero): relic room out of time (last live second TIME 1s, then TIME UP; loss counted once; exits open with no spent clock; gone after three seconds; next room TIME 150s), relic delivered (CLEARED), Hold the Light cleared and out of time (survival), the Sarcophagus won (boss), a running room unchanged. tests/rt/t1-ui.cjs, Chromium: the relic room out of time at 375×667, and the shared HUD in a two-player co-op run (both browsers enter the room at the same simulation step) showing TIME UP and never TIME 0s on both screens, with no desync.

**Negative control.** tests/t1-hud.cjs on 50fc866: 5 of 13 pass; every outcome check fails on a red TIME 0s (in Chromium both T1-03 checks fail the same way; the co-op check was not reached on 50fc866, because its guest could not follow the old joining words).

**Results.** jsdom 13/13. Chromium: solo and co-op checks pass (tests/rt/t1-ui.cjs 56/56 on the candidate; 7/44 on 50fc866).

**Limits.** None known.

## T1-04 · Play controls below the first phone screen

**Reproduction.** Fresh title at 375×667. Reproduced on 50fc866: Easy began at y 744 (below the screen) after the pitch and the long control guide.

**Cause.** The title put the pitch and the full guide above the start buttons.

**Repair (index.html).** 532–548: Resume, the three levels and Play with Friends! come first; the pitch follows; the full guide is a closed, expandable `details` ("How to play: controls and areas"). 308–317 and 332–335: its style, and a smaller logo on short screens; on a landscape phone the three levels share one row. 36501–36514 `newRunAsk`: while a saved run waits, a Level button asks before a new run replaces it ("Start Level N" or "Keep my run"), and a line says the levels start a new run (35616–35617 in `runTitle`). Route defaults and the Resume rules (Audit 3 A3-06) are unchanged.

**Tests.** tests/rt/t1-ui.cjs, Chromium at 320×568, 375×667, 844×390, 568×320 and 1280×800, fresh and with a saved run: Easy (fresh) or Resume (saved) wholly on the first screen with no scrolling, Play with Friends! above the guide, the guide closed and opening on a tap; with a saved run a Level button asks first, Keep my run keeps it, Start Level replaces it at that level.

**Negative control.** 50fc866: all 12 T1-04 checks fail (Easy at y 749 on a 667-high screen, no guide to open, no question before a saved run is replaced).

**Results.** Chromium: all T1-04 checks pass (tests/rt/t1-ui.cjs 56/56 on the candidate; 7/44 on 50fc866). At 568×320 Play with Friends! is partly below the first screen; Resume and the levels are whole.

**Limits.** Emulated viewports, not phones.

## T1-05 · Host gives the wrong joining directions

**Reproduction.** Host a room from Play with Friends!. On 50fc866 the room said to tap "Play together" (the lobby's heading) and then "Join".

**Cause.** Literal help text that did not follow the buttons a friend actually presses.

**Repair (index.html).** 29786–29795 `JOIN_CODE`, `JOIN_GO`, `joinHelp`; 29818: the co-op room reads the steps from the buttons a friend will see (Play with Friends!, Co-op run · online, Join with a code, Join); 34040: a PvP match names PvP campaign · online and says not Arena · online; 865 and 38335–38338: the older quick Arena room says its own way in (Arena · online, not PvP campaign · online, the code under "Join a friend's room", Join). No protocol, account or mode change.

**Tests.** tests/rt/t1-ui.cjs, Chromium: for co-op, the PvP campaign (Duel picked) and the quick Arena, the host's words are parsed, and a fresh guest presses exactly those buttons by their visible words, types the code and joins (the host sees the guest; in the PvP case the guest's lobby shows the host's PvP match).

**Negative control.** 50fc866: all 3 checks fail: the room says "tap Play together, then Join", and the quick Arena room gives no directions.

**Results.** Chromium: all T1-05 checks pass (tests/rt/t1-ui.cjs 56/56 on the candidate; 7/44 on 50fc866).

**Limits.** Joined over the lab's local relay, not the public one (see Public multiplayer).

## T1-06 · Reload can hide a real Barrage shot from the Duel test

**Reproduction.** The review's sequence in the match lab (jsdom): hold the shot 24 steps, release until the automatic reload begins, take the old measure's first reading, wait 35 steps, hold 24 steps. Reproduced: the old expression (lower ammo or more generic projectiles) said no shot while Barrage's own record showed one. The original failed observations in BBI-Testing-1-Results.md are kept as they were.

**Cause.** The old check compared ammo and a generic projectile count, but Barrage shots go to its own list and counter, and a reload refills the magazine between the two reads. Movement was compared from different spots, over wall-clock time.

**Repair (tests only).** tests/rt/fire-measure.cjs: a trace of the measured hero made inside the simulation (rollback hooks, rewritten on replay, read only when every step is confirmed), with the input each step was played with; a solo trace wraps the game's own step. A shot counts only when a step played with the shot held moves the hero's own last-shot time, raises Barrage's counter and puts one of its own shots in flight. Movement is 30 played steps of stick from rest along one line clear of tables and walls, normalized by the game's own speed for that hero. tests/rt/b-duel.cjs uses it for the Duel 1 host and, with roles reversed, the Duel 2 guest (now in Barrage Halls, seed 2046, because seed 2044 offers Crawl only), each against the solo control, and records the old measure as a note only; a window that met a foe or did not start from rest is measured again, up to three times, on a fresh line.

**Tests.** tests/fire-measure.cjs (jsdom, 14 checks): fresh magazine, the reload case (old measure false, new measure confirms), withheld input with enemy shots in flight (nothing counts), the other seat, movement agreement, two movement negative controls (a quarter of the movement removed reads as a difference over 5 %; a hero pushed into a wall is not a clear window), the solo trace agreeing with the Duel's settled record within 2 %, and the hash check below. tests/rt/b-duel.cjs (Chromium, three processes).

**Results.** jsdom 14/14. Chromium b-duel 18/18 on the candidate (and 18/18 in the run before it): host and reversed guest each confirm a held shot (4 and 5 confirmed shots, against 3 in solo), fire nothing without the shot held, and move at 0.908 of their game speed, the same as solo's 0.908 over the same 30 steps (the run before: 3 and 4 shots, 0.910 and 0.908).

**Negative controls.** The reload case fails the old measure by design; the movement controls fail as they should; the hash check fails on 50fc866.

### Found while running T1-06: a false out-of-step report in Duel under lag

**Reproduction.** Duel 2 of b-duel under the lab's lag (60 ms ±20 each way), the guest in Barrage Halls: on 50fc866 both browsers reported 2 out-of-step steps. Repeated on 50fc866 with the guest standing, moving and shooting: 1 of 2 runs with the trace and 1 of 3 runs without it, so not caused by the test's trace. Diffing both browsers' states at the reported step (frame 1560, the guest's run) showed one difference: `g.ad.core.hitK` 1.0 on one screen and 0.9 on the other.

**Cause.** `hitK` is the Barrage core's hit jolt, a drawing-only value that each screen eases while drawing (the core's `render`), so a run that one screen draws and the other only simulates read as out of step. Gameplay was not affected. The same kind of drawing-only fields (`openK`, `ping`) were already left out of the comparison.

**Repair (index.html 30831–30832).** `hitK` joins `RB_HSKIP`. A search of every enemy and zone draw function found no other drawn field that is compared.

**Tests.** tests/fire-measure.cjs: changing only the core's `hitK` leaves the comparison unchanged and changing its health does not (fails on 50fc866). Chromium: Duel 2 under lag with no out-of-step report in the two b-duel runs after the fix; and in 3 more Duel 2 runs with the guest standing, moving and shooting under lag, 0 of 3 reported one (on 50fc866, 2 of 5 such runs did).

## Regression

- jsdom: 70 suites, all pass (exit code 0; matches run for co-op and Teams), on the candidate, in one batch beside the Chromium runs: among them lifecycle-sweep 87/87, recovery-sweep 19/19, audit3-defects 46/46, audit3-final 74/74, review-defects 23/23, validation-defects 16/16, sample-controls 43/43, coop-sampler 8/8, coop-rejoin 31/31, duel-transfer 11/11, duel, invasions 66/66, door-votes 60/60, group-modes 108/108, coop-services 68/68, profile-merge 13/13, piece-activation 53/53, rival-effects and rival-sweep (119 pieces), fire-measure 14/14 and t1-hud 13/13. Also tests/rt/a-deadlines.cjs 7/7 (every room's deadline and the goal clock at the last frames).
- Module tests: 163/163 (the 12 module test files).
- Chromium: Chrome for Testing (headless, real WebGL through SwiftShader), Playwright 1.49.1, this environment's lab relay (no public relay).
  - New: tests/rt/t1-ui.cjs 56/56; tests/rt/b-duel.cjs 18/18 (twice).
  - three-fallback pass; workshop 86/86; progression all pass and audit3-browser 7/7 after the two updates below (first runs: progression stopped at "Crawl door signs", audit3-browser 5/7); save-guard-browser DEST=blank 6/6 and DEST=slow 6/6; duos pass; coop-sampler 8/8; rejoin-browser ROUNDS=2 34/34; webrtc-diag run (the game connects on a normal network either way; on a loopback-only network both browsers reach the broker but offer no connection candidates, as before); tests/rt/c-personnel.cjs 16/16; tests/rt/b-shop.cjs 4/4; duel-browser (two browsers; the host's shop gold seeded, as in earlier rounds) 34 of 35: the invasion, the frozen home run, the burn carried home under 02.32, both results and no out-of-step report in either duel pass. The one miss is the build-effect watch: in its 15 minutes it saw 35 hits where an equipped charm and a family power both changed the damage, and none where both decided a kill. That depends on the build drawn and the fights met, as in Audit 3's final round (26 such hits on its first run, a pass on the rerun); this round changed no combat code. Not rerun here.
  - modes-browser, all six modes: 42 of 44 on the first run, which ran beside the jsdom suites (load average 11 to 13 on 4 cores). Co-op and Possession were then run again twice: 16/16 and 16/16. The two first-run failures:
    - Co-op, "each player made their own picks: different builds": both pilots ended with the same one power (Backstab). Each player is dealt their own three cards (checked in jsdom with seed 1022: the host's riptide, hot, trail; the guest's trail, undertow, step), and the host's pilot takes card 1 while the guest's takes card 2, so the same power can come up by chance. The states agreed at every sample. It passed in the 7 earlier runs kept here and in both reruns.
    - Possession: one of six samples had the third browser missing its own record of received inputs for seats 0 and 2 at steps 1980 to 1983. The states were the same and stable on all three browsers, the inputs used matched, and no browser reported being out of step. The Audit 3 sample gate correctly refuses a sample with missing evidence; the reruns found none.
  - Two older runtime checks stop early on the candidate and the same way on 50fc866, so not from this round, and were not changed: tests/rt/b-votes.cjs ("timeout: doors open") and tests/rt/b-shopcmd.cjs ("the friend's shop did not open", the friend's screen still on a pick). Both were last updated at 0b4b95c. What they cover is checked elsewhere: 17.16 by rejoin-browser 34/34, 07.113 and A3-09 by coop-rejoin 31/31.
- Two existing checks failed on the candidate because they read the old screens, and were brought up to date without loosening them:
  - tests/progression.cjs, "Crawl door signs and one reward" and "Zone door and difficulty curve": they passed when no door sign had `display: none`. On 50fc866 all three crawl signs passed that while drawn 500 to 900 px outside the 1280×800 window. Each door must now be readable: its sign wholly on screen, or an edge arrow on screen that names it. The new check passes on the candidate and fails on 50fc866.
  - tests/audit3-browser.cjs, A3-08: it read the how-to as drawn (`innerText`), which is empty while the T1-04 guide is folded. It now opens the guide with a real click on "How to play" first; the text checks are the same. Builds without the fold skip the click.
- The Audit 3 repairs (A3-01 to A3-14) are covered by audit3-defects, audit3-final, audit3-browser, sample-controls, coop-sampler, duel-transfer, coop-rejoin (A3-09), invasions, save-guard-browser (blank and slow), modes-browser, review-defects, validation-defects, lifecycle-sweep, recovery-sweep, workshop, progression and profile-merge above.

## Public multiplayer and devices

- **Public site.** This environment's proxy refuses skuhm.github.io, so the served game could not be opened here. Deployment was checked through GitHub's own records instead (below).
- **Public relay.** The proxy also refuses 0.peerjs.com, so no public direct or relayed connection could be tried. This is an environment limit, not evidence of a defect; the public connection limitation in Testing 1 stays as it was classified.
- **Physical devices.** None here. Every size above is an emulated Chromium viewport.

## Deployment

- **Implementation 699ff41** (index.html as in 5c2d618; 699ff41 changes two tests): GitHub Actions "pages build and deployment" run 50726912820, jobs build, deploy and report-build-status all **success**. Deployment 8717288794 to github-pages for 699ff41, status **success** at 2026-12-21T04:17:29Z, environment URL https://skuhm.github.io/Baird-Bash-Inc./.
- **Served runtime.** GitHub's blob for index.html at 699ff41 is 4867db38dfe677fef57061594c5de2ac6157932c, the same as `git hash-object index.html` of the tested candidate. sha256 of that index.html: df9860c4a1fa283e3db720775c8e7972073010c299bc29ceaf91b89975190e16 (50fc866: d31dfc5ef27250ef586d1ded40506cc5e7e778b1b9e8c1a9903c2b55f5f7f006). The page itself could not be fetched here: the proxy answered 403 for skuhm.github.io, so the bytes actually served were not compared directly.
- **This write-up** follows in its own commit; its deployment is reported with the retest handoff.

## Restrictions kept

No owner decision was implemented; provisional balance settings (Unrestricted 6, Earn on Hit 6, 90-second checkpoints), economy, shard prices, difficulty, builds, invasion allegiance, restoration policy, voting, caps and progression are unchanged; no campaign bot fill, no Look asset, no deferred Phase 4.5, 5 or 7 content. Comprehensive Testing 1 retesting is for the independent tester.

## Unresolved

- **Physical devices.** No phone or tablet was used. T1-01, T1-02 and T1-04 were checked in emulated Chromium viewports only (320×568, 375×667, 390×844, 844×390, 568×320, 1280×800); touch feel, notches and real browser bars are untested.
- **Public site and relay.** Not reachable from this environment (the proxy refuses skuhm.github.io and 0.peerjs.com). The served build was checked through GitHub's records, not by loading the page. No public direct or relayed connection was tried, so the public multiplayer limitation in Testing 1 keeps its classification.
- **T1-02 shared vote in progress.** The co-op check covers the shared opening crossroads on both screens and the Trap Vault exits; a door vote under way was not looked at on screen.
- **T1-04 at 568×320.** Resume and the three levels are whole on the first screen; Play with Friends! is partly below it.
- **Gate positions (D20).** Only the signs moved. Moving the exits themselves waits for an approved Look, as D20 says.
- **Older runtime checks.** tests/rt/b-votes.cjs and tests/rt/b-shopcmd.cjs stop early on 50fc866 and the candidate alike; not repaired in this round.
- **Chance in two older checks.** modes-browser's Co-op "different builds" check can fail when both players happen to be dealt the same power, and duel-browser's build-effect watch can end without a kill decided by both a charm and a family power (see Regression). Both failed once this round; neither touches what this round changed.
- **Owner decisions.** D01 to D22 in BBI-Testing-1-Decisions.md and the items in BBI-Testing-1-Balance.md are unchanged and still open.
