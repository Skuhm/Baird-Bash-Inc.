# BBI · Testing 1 · Round 8 fixes

**23 December 2026 UTC (22 December Pacific)** · Base [01766a6](https://github.com/Skuhm/Baird-Bash-Inc./commit/01766a624a8e106fce2baab4cced375ba943e10d) (the Round 7 independent retest) · Round 7 implementation [29b871c](https://github.com/Skuhm/Baird-Bash-Inc./commit/29b871cac64fecc85cc4c16ac7d728b854e64d94) · Controls [474f7d7](https://github.com/Skuhm/Baird-Bash-Inc./commit/474f7d7), [94a81ed](https://github.com/Skuhm/Baird-Bash-Inc./commit/94a81ed) · Implementation [2a1a6b3](https://github.com/Skuhm/Baird-Bash-Inc./commit/2a1a6b392c592b2e1518edc2994a16282aae401e) · [Round 7 retest](BBI-Testing-1-Round-7-Retest.md) · [Round 7 fixes](BBI-Testing-1-Round-7-Fixes.md) · Raw evidence [tests/evidence/round8-2026-12-23/](tests/evidence/round8-2026-12-23/)

This is the implementer's record. It does not close Testing 1. The owner decided on 22 December 2026 (Pacific) that Round 8 is the last round, so no retest prompt follows. The owner closes Testing 1 after playing the game on two real phones.

**This round did not change the game.** Every repair below is in the tests. The table is the game that was tested. Newer art reached main while the tests ran, see [below](#the-game-on-main-changed-during-this-round). No gameplay defect was found in this round.

| index.html | Value |
|---|---|
| Git blob | `363dfc6468089549dbcf3f8bcefa414178774f19` |
| SHA-256 | `785e4439fddae93729cf279f042a8a46b330c039771c137a184492644db64c20` |
| Size | 2,568,365 bytes |

| Priority | What was wrong in the test | Repair | Deciding check | Round 7 driver as the control |
|---|---|---|---|---|
| 1 · Gold ledger | Unpaid pickups vanished, last-tick coins and Crucible bonuses were refused, made-up histories passed | gold-ledger.cjs records every source with its facts, paid or not, and walks each wallet from opening to close | gold-controls 91/91, live records on three builds | Accepts four forged histories and zero or one client, loses the unpaid coin |
| 2 · Encounter payout | The gift was expected at the touch step, though hitstop holds the encounter back | The first step that ticks the encounter is found from the recorded gate, and the gift is due on that step only | IDs 26, 55, 58, 463810545 and five random IDs | Refuses the genuine gift under forced hitstop |
| 3 · Painted text | One pixel changing in the hidden picture counted as a glyph | Five pictures. A pixel counts only if it is alike in every picture of its kind. Any other motion refuses the series | motion controls 34/34, 720×400 DejaVu and Liberation | Reads [12,132,228,197] with moving 0 |
| 4 · Gate pilot and menus | The pace was forgotten at each leg, and a menu during the approach was closed and ignored | steer.cjs keeps the pace, eases onto the mark and stands still. Any menu is a fault with state and picture | Every gate at all six sizes, at up to 400 ms a drawn frame, and four planted faults | Passes the line in gate-walk.cjs |
| 5 · Duel and matches | The friend was guarded while being hit. The injury was sampled once, then waited past | No third guard. One named blow, confirmed and alike on both clients. The injured enemy is followed across the entry | Duel, 3-way, Teams, Teams shared, PvPvE and the final, twice or more each | duel1 and unguard in the Round 7 retest |
| 6 · Intermittent | A 700 ms cut could play 10 steps. A stale retry deadline. A dodged bite read as no bite | The cut lasts until 30 steps are played. Restoration and schedule are read together. Each bite is read as the game makes it | rnd-break, save-guard-browser, personnel | Each original failure reproduced below |

## Priority 1 · Gold ledger

**Reproduction.** The retest's forge.cjs and coin.cjs on the Round 7 reader (`logs/p1/forge-r7reader.log`, `logs/p1/coin-r7reader.log`). Four forged histories and a record with no client or one client were accepted. The unpaid pickup left no event. The last-tick coin was refused. `SID=463810545 ONLY=enc` on the Round 7 driver fails with "paid [2,2], due [1,1]" (`logs/p2/r7drv-mite.log`).

**Root cause.** The recorder kept a source only if a wallet moved, asked for coin life left after the step, and did not know the Crucible's bonus. The reader compared only each step's net change.

**Repair.** tests/gold-ledger.cjs (rewritten), tests/gold-controls.cjs, tests/gold-live.cjs (new), tests/coop-services-online.cjs.

- **Unpaid sources:** every kill, coin, gift and Room is recorded with its facts, also when nothing is paid. Contact is worked out again from the positions of the coin and the heroes.
- **Last tick:** life is taken off, contact is tested, then the coin expires, in the game's order.
- **Crucible bonus:** due when the area's own foe falls to the Room or to a shove. The Crucible's flag has to match how the blow arrived, seen apart from it. The amount comes from the rule, never from what was received.
- **Histories:** each source opens where the last one closed, each step opens where the last step closed, and the ends must match wallets read apart from the ledger. Both clients must agree on every fact, killer included. Two clients are required.

**Controls.** 91 of 91 (19 genuine records accepted, the rest refused), with every counterexample from the retest. The retest's own forge.cjs on the new reader: every forgery refused, the unaltered record accepted (`logs/p1/forge-r8reader.log`).

**Live records.** On the current build, 474f7d7 and 94a81ed: gold-live, the encounter sections and SID 463810545 all exit 0 (`logs/p1b/`).

**Not supported.** These are refused by name, never passed: the Keeper, boss, final, mini boss and Overtime Rooms, a visitor's Crucible bonus, side-view coins, hostile and mischievous mimics, disguises, regulars and spirits, a foe spawned and felled in one step, and gold with no kill, coin, gift or Room behind it (shop, Wagers, secrets, memos, trials, reviews, card refunds).

**Failures kept.** gold-controls failed 7 of 47 in its first draft (the controls were written wrongly, that output was not saved to a file). The first live runs failed 1 of 7 coin cases and 2 of 6 Crucible cases: the two clients' records ended on different steps, and the test spawned mites the Crucible does not count as its own (`logs/p1/live-coins.log`, `logs/p1/live-cru.log`). The first run of the three encounter rooms failed 4 of 35: the test's own kill was armed before the hitstop was set. Its records are kept, its printed output is not.

## Priority 2 · Encounter payout timing

**Reproduction.** The retest's forced touch on the Round 7 driver: touch at 928, gift at 932, refused (`logs/p2/r7drv-touch-forced.log`).

**Root cause.** The game skips the encounter while hitstop runs. 0.06 s holds four steps.

**Repair.** The ledger records what gates each step (hitstop, screen, door, encounter tick). The first step from the touch on that ticks the encounter is the eligible one, and the gift is due there, to the friend, for exactly 8. The window did not widen: a gift one step later, or four steps later with nothing holding it, is refused. coop-services-online.cjs now plays three rooms: ordinary, 0.06 s of hitstop forced, and hitstop made by the game's own hit on a hero. Each keeps a foe felled in the same step as the gift.

**Results.** SID 58 six times, 55 twice, 26 on three builds, 463810545 on three builds and five random IDs: all exit 0 (`logs/p2/`, `logs/p1b/`). With hitstop the touch and the gift are four steps apart, for example 892 and 896. The rare case where an enemy happens to hit during the ordinary room did not come up in these runs. The hit room makes the same freeze through the game's own hit code. encounter-place.cjs: 34/34 on three builds, the 109-attempt failures included.

## Priority 3 · Painted text

**Reproduction.** One pixel changed at (227,132) in the hidden picture alone, 720×400 Liberation Sans Bold: the Round 7 method accepts [12,132,228,197] with moving 0.

**Root cause.** Three pictures, with only the two shown ones compared with each other.

**Repair.** tests/rt/paint.cjs takes shown, hidden, shown, hidden, shown. A pixel belongs to the words if it is the same in all shown pictures, the same in all hidden ones, and different between them. Any other moving pixel refuses the whole series, which is taken again, at most four times, then refused as unstable. Nothing is clipped or dropped. Every refused series keeps its original pictures, mask and bounds.

**Controls** (`ONLY=motion`, both machine fonts): motion in each of the five pictures, once and in every series, a genuine glyph painted far away (kept, and reported outside the words), no words, and an unstable background. 34/34.

**Results.** With this computer's own DejaVu Sans Bold and Liberation Sans Bold, all 14 measured checks of the flat scenario pass at 480×320, 568×320, 720×400 and 360×740 (the suite still ends in exit 1 at three of these sizes, for the missing Roboto below). 720×400 ran three times, with DejaVu Sans Bold painted at [12,152,200,212] each time. The box differs by a pixel from the retest's machine.

**Not run.** The flat scenario's Roboto cases fail by name. The owner declined installing Noto Sans, Rubik and Roboto on the test machine. The exact, fonts and controls scenarios, the 130 % metrics cases and the Noto grid, walk and dials need them, so they are **not run** and the suite fails them by name. Round 7's results for them stand, taken with the old painted measurement. In their place, and marked as a stand-in: grid 7 sizes, dials and the walk in DejaVu Sans Bold (`STANDIN=dejavu`, new) pass. The walk covers 320×568, 375×667, 390×844, 568×320, 844×390 and 1280×800: on touch 767 readings each, 758 with the stick held, no menu, no fault. At 1280×800 the walk itself never failed, but the closing screenshot passed 30 s three times on the busy machine (two saved, `logs/C/walk-dejavu-l.log` and `walk-dejavu-1280.log`). That picture is for the record only and now has 240 s. t1-dial-hub also needs Noto Sans, so its exact and names cases are not run. Its hubs case ran twice at all six sizes with the stand-in: 10 generated hubs and 2,100 drawn steps each, every gate named, no exception (`logs/C/dialhub-dejavu-*.log`).

## Priority 4 · Gate pilot and menus

**Reproduction.** gate-walk.cjs walks the Round 7 steer step by step: at a gap of 48 steps between two decisions it passes the line at the middle gate by 1.34.

**Root cause.** Each leg began again at a reach of 0.35, so the first command was full stick from 2.9 away. Position and distance were read in two calls while the hero walked on. The driver closed an unexpected menu and dropped the result.

**Repair.** tests/steer.cjs (new) and tests/rt/t1-hint-stick.cjs. Place, distance, direction and menu are read in one call. The pace is remembered for the page and starts slow. A command covers at most half the way left, and the last stretch is walked in pushes of one drawn frame. Arriving means standing still on the mark. The page watches every drawn frame for a menu, also one that opens and closes between two readings. The 0.9 limit, the gates and the hero's movement are unchanged.

**Controls** (`ONLY=controls`): the shop opened on the aisle, the shop opened and closed between readings, the hero 1.0857 past the mark, and a stick that is not let go. Each walk is failed for its own reason at 1280×800 and 568×320, 6 of 6 each.

**Results.** Every gate at every size, 0.25 or less from the mark, no menu. 320×568, 375×667, 390×844, 568×320 and 844×390: twice or more. 1280×800: three times at its own pace, twice at 300 ms and twice at 400 ms a frame. With the repaired dial walk, the whole suite (dials, gates, a resumed run, the R&D hubs and a room's own hint) then passes at all six sizes (`logs/C/hs2-*.log`).

**A flaw of this round, found and repaired.** The new steer's slower pace changed the dial walk's path from the third pad. It brushed the shop's mat, the shop took the thumb off the stick, and only 7 of 74 readings were held, while the check still passed (`logs/C/hs-390.log`, `logs/C/dialwalk-before-fix.log`). The walk now goes back to the middle first, and the check needs the stick held in all but two of its readings: 78 of 79 (`logs/C/dialwalk-after-fix.log`).

**Failures kept.** The first control runs failed on both sizes (`logs/p4/ctl-1280.log`, `logs/p4/ctl-568.log`). Two controls were written wrongly: the overshoot was measured from where the hero stood and not from the mark, and on a phone the shop takes the thumb off the stick, so the walk also ran out of time.

## Priority 5 · Duel guards and injury

**Root cause.** The friend's guard stayed on through the hit, and the check read the match's total PvP damage, which names nobody. The injured enemy was read once, then the test waited for a guard, and the enemy could be dead by the next look.

**Repair.** tests/mw-lab.cjs, tests/duel.cjs, tests/matches.cjs.

- **The hit:** one blow with attacker, target, step and health before and after, confirmed and the same on both clients, on a target with its own health.
- **The injury:** the friend's pilot stops when an enemy is hurt. It counts when two settled steps show the same enemy, hurt and alive. Attempts that miss are kept and named. The enemy is then followed at every step across the entry.
- **Failures:** every failed check, thrown or not, keeps steps, confirmed steps, steps per second, pilots, enemies, guards and the last blows.
- **Guards:** the two allowed exceptions stay (P1 and P3 in PvPvE while unguarded P2 falls, all four during P3's Teams-shared visit). Neither shows natural survival or balance. Every other guard ends before the event tested.

**Results.** 43 of 43 checks in five Duels, with the repairs below added between them.

| Match | Runs that passed | Runs that failed, kept |
|---|---|---|
| Duel | duel-1, 2 (p5), duel-4, 5, 6 (B): 43/43 each | duel-3 |
| 3-way (ffa3) | ffa3-2, 4, 5: 20/20 each | ffa3-1, ffa3-3 |
| Teams | teams-1, 3, 4: 13/13 each | teams-2 |
| Teams shared | tshared-1, 2: 13/13 each | none |
| PvPvE | pvpve-1, 2: 9/9 each | none |
| Final | final-1, 2: 8/8 each | none |

Some named blows: duel-4 seat 0 on seat 1, slash at step 11603, 100 to 83, confirmed on both. pvpve-1 at step 6849, 100 to 90. ffa3-5 seat 0 on seat 2 at step 12804, 100 to 85. duel-2 also followed an enemy hurt from 20.9 to 0.9 health, still alive across the entry.

**Failures kept.** `logs/B/ffa3-1.log`: P1 hunted on until the blow was confirmed and P3 fell within 35 steps, so the rest could not run. The pilot now stops at the first blow and waits. `logs/B/teams-2.log`: P4 won their Room just as P1 arrived, so both stood at a crossroads, where nobody can be hurt, until time ran out. The owner's pilot now plays on into the next Room first. `logs/B/ffa3-3.log`: P3 went into the fight with 50 health and fell 16 steps after the blow. `logs/B/duel-3.log`: the unguarded friend fell to an ordinary Room while the host was shopping, long before the invasion, and the match ended. Both are now topped up to their own full health before the blow, and both seats are guarded only while the host shops, off before the injury and the invasion. The first two Duels passed all checks, but their batch line reads exit 137 because I removed their 15-minute limit while they ran.

## Priority 6 · Intermittent failures

**A. rnd-break.** A break lasts its own time and then until both clients are 30 steps past the last confirmed one, never longer than 7 s (the game drops a silent player at 8 s). The 30-step rule is unchanged. With 25 ms added to every step, the old break fails with [40,1] and [28,38] steps, and the new one passes with at least 33 (`logs/p6x/`). Three earlier stand-ins for a slow machine did not reproduce it and passed on both (`logs/p6/rnd-lag*.log`). Full suite 89/89, with the old reader 89/89 and its repeat group played three times, 27/27. 474f7d7 still fails 6 of 18 with the desync.

**B. save-guard-browser.** One page task now checks that a retry failed, gives storage back, and returns the timer that is really scheduled. The save must come from that timer. The hanging account write, the profile-only recovery and both leaves are unchanged. LATE=6300 is the retest's savelate. Passes: blank three times, slow twice, late twice (one of each). In the late runs the test had seen 6,000 ms and the timer really scheduled was 12,000 ms, as in the retest. FORCE2, the control that keeps storage refused, fails the two checks it should. **Failures kept:** two page loads over 30 s on an overloaded machine (`logs/p6/save-blank.log`, `save-late.log`) and two Save now clicks whose scroll ran past 5 s (`save-slow-late.log`, `save-force2.log`). Page loads now have 120 s, and the scroll has the click's own limit, measured again just before it. What must be stored did not change.

**C. personnel 16.06.** Cause found: a hero who drew Light Feet dodges one hit in ten, a mimic's bite included, and the old fixture read health once. In 153 traced bites it happened once by itself: the bite came, it was dodged, nothing was lost (`logs/bite/mimic-d*.log`). Forcing the dodge on the Round 7 test gives the exact failure, `hurt: 0` (`logs/bite/mimic-r7-forced.log`). Whether the retest's two failures were this same dodge is likely but not proven, because their logs do not hold the hero's Inspiration. The fixture now reads each bite as the game makes it and waits for the next one if a bite is dodged. Controls: a forced first dodge, and a mimic that never bites. Three runs here and one each on 474f7d7 and 94a81ed: all pass.

## Regression

Run on the build named above. Every line is in `runs.tsv` with its command, times, load and exit code.

| Area | Results |
|---|---|
| Duel and matches | duel-settle 16/16, duel-settle-online 400/400, duel-transfer 11/11, duel-attr 17/17, duel draw tries 30/30, fire-measure 85/85 and 69/69, duel-fallback, possession, invasions 66/66, result-sync |
| Co-op | coop-services 68/68, coop-services-online 54/54 on its second run, coop-rejoin 31/31, coop-workshop, door-votes-online 19/19, reconnect 6/6, group-modes 108/108, recovery-sweep 18/18, recovery-combat 13/13, net-stress, net-load, net-config 49/49 |
| Money and progress | workshop 86/86, services, service-counts, mystery, secrets, durable-rewards 9/9, durable-p09 7/7, profile-merge 13/13, persistence, run-resume, recovery-defects 11/11 |
| Earlier findings | audit2-cases, audit3-defects 46/46, audit3-final 74/74, review-defects 23/23, validation 16/16, sample-controls 43/43, authority, stops, rnd-lounge, rnd-limits, node --test 163/163, pvp-test, undefined names 3/3 |
| Screens (full WebGL) | t1-hud 13/13, t1-ui 62/62, t1-stick, t1-signs 41/41 at 320×568, 568×320, 844×390 and 1280×800, click-controls |
| Browser pairs, run alone | audit3-browser, online direct, online with a forced relay, rejoin-browser 17/17 and duel-browser all pass on the repeat (`logs/F/`) |

**t1-signs at 375×667 and 390×844.** Every solo case passed. The co-op pairs failed four checks on the busy machine (the guest page fell behind, one click timed out). The co-op part was run again and passed 28/28 (`logs/C/signs-coop.log`).

**Not run again:** lifecycle-sweep, modes-browser and the browser half of the Duel draw suite (rt/b-duel). Neither they nor the tested game changed between Round 7 and the base commit. The Noto Sans, Rubik and Roboto cases are listed under Priority 3.

## Failures and retries

Every run that ended in anything but exit 0 is kept under its own name. The repairs' own failures are described under each priority. The rest:

| Log | What happened | Then |
|---|---|---|
| `p2/r7drv-*`, `p6x/rnd-lagold4`, `B/rnd-474`, `p6/save-force2`, `C/save-force2-2` | Controls that must fail, and do. The first FORCE2 run also failed a scroll limit | Expected |
| `C/flat-*`, `named-fonts`, `dialhub` | Roboto or Noto Sans is not on the machine | Not run, by decision |
| `C/hs-320`, `hs-375`, `hs-390`, `C/g1280-0-1.interrupted-1` | Stopped by me, the first three to run again with the repaired dial walk | hs2-320, 375, 390 and g1280-0-1 pass |
| `p5/duel-1`, `duel-2`, `A/duelsettle` | Exit 137 because I removed a time limit while they ran. All their checks passed | duel-4 to 6 pass with exit 0 |
| `B/csonline-1` | 1 of 54: the Crucible's own Room felled the test's third charger five steps early | The test now accepts the step at which the Room fells it. csonline-2 54/54 |
| `E/undef`, `E/validation` | eslint was not on the path, and an old build the test compares with was missing | undef-2 and validation-2 pass |
| `C/signs-375`, `C/signs-390` | Co-op pair too slow, see Regression | signs-coop 28/28 |
| `C/audit3-browser`, `audit3-browser-2` | The page took over 30 s to load on the busy machine | audit3-browser-3, alone, passes |
| `C/online-direct`, `C/online-relay`, `C/rejoin`, `C/duel-browser` | Browser pairs on the busy machine | All four pass alone: online-direct-2, online-relay-2, rejoin-2, duel-browser-2. The first two had passed a 6 s page-load limit, rejoin had two browsers fall behind without a desync, and duel-browser never drew the hit that needs both a charm and a family power |

## Environment and limits

- **Simulated network:** Duel, matches, rnd-break, the co-op, rollback and recovery suites run whole game pages in jsdom.
- **Real browser:** Chromium 131 with full WebGL drawn in software (SwiftShader). Phones are emulated screens.
- **Real transport:** Chromium pairs and foursomes over local PeerJS signalling, direct WebRTC and a forced relay through a local broker (online, rejoin-browser, duel-browser, t1-signs co-op, t1-ui join).
- **Not verified:** physical phones, Safari, Firefox, phone fonts, the public PeerJS, TURN and MQTT services.
- **Speed:** jsdom matches run faster or slower than play, and drawn frames were slow on a loaded machine. No frame rate or feel is claimed.

## The game on main changed during this round

While these tests ran, five commits by Woe (aaf64f8 to [dc3f9c5](https://github.com/Skuhm/Baird-Bash-Inc./commit/dc3f9c560fe5dbfcf2b6b498a4163109d10b54e5), the Tower art) reached main. They changed index.html (now blob `6e703cd0dfecab8bfbf926abeaef24727aecbebe`) and added tower.js. **All results above are for the game named at the top (blob `363dfc6…`), which is what this round was asked to test.** The commits of this round sit on top of dc3f9c5 and leave index.html and tower.js as Woe's commits have them, so main's index.html is no longer the blob above.

The repaired tests were also run once each (Duel twice) on that newer game, as a check that they still work there and not as a retest of it (`logs/L/`, `logs/M/`):

gold-controls 91/91, gold-live 13/13, coop-services-online 54/54, encounter-place 34/34, personnel, rnd-break's reported, repeat and control groups 21/21, save-guard-browser 6/6, every gate at 1280×800, dials, gates and resume at 390×844, the flat hint at 720×400 (14 checks, the Roboto case fails by name as above), t1-stick, t1-ui 62/62, PvPvE 9/9, and Duel 43/43 twice. All pass but that Roboto case. Woe's commits also edited duel-browser.cjs and modes-browser.cjs. The duel-browser results above used the version before that edit, and Woe's own record (BBI-L7-Regression.md) covers the edited ones.

## Scope

No index.html change by this round. No historical document edited. D01–D22 stay open, D20 stays deferred, Audit 3 stays closed. The R&D repair, the encounter placement and the font refusal checks from Round 7 are unchanged.

**S-01 is decided.** The owner chose on 22 December 2026 (Pacific) to leave the two longest hints as they are: option 3 in the Round 6 record. They run off the bottom only at 568×320 with text at 130 %. No game change, and it is off the open list.

## Reproduction commands

```
export NODE_PATH=<jsdom, three@0.128, playwright>  CHROMIUM_PATH=<chromium>
node tests/gold-controls.cjs
node tests/gold-live.cjs
SID=463810545 ONLY=enc node tests/coop-services-online.cjs
SID=58 ONLY=enc,held,struck node tests/coop-services-online.cjs
node tests/encounter-place.cjs
ONLY=motion node tests/rt/t1-hint-fit.cjs <outdir>
ONLY=flat FLATSZ=720x400 node tests/rt/t1-hint-fit.cjs <outdir>
STANDIN=dejavu ONLY=grid,walk,dials node tests/rt/t1-hint-fit.cjs <outdir>
node tests/gate-walk.cjs
SZ=1280x800 ONLY=controls node tests/rt/t1-hint-stick.cjs <outdir>
SZ=1280x800 ONLY=gates FRAME_MS=400 node tests/rt/t1-hint-stick.cjs <outdir>
node tests/duel.cjs
MODE=pvpve node tests/matches.cjs
ONLY=repeat LAGGARD=25 node tests/rnd-break.cjs
ONLY=repeat LAGGARD=25 OLD_CUT=1 node tests/rnd-break.cjs
DEST=slow LATE=6300 node tests/save-guard-browser.cjs
node tests/personnel.cjs
```

## Still open

**A player could notice**

No fault is known. What is left needs a person or a decision:

- Nobody has yet played it on two real phones. That covers starting, reloading and resuming in Safari on an iPhone, and a co-op run on two phones over the public service.
- The hints and signs have not been seen in a phone's own fonts, only in stand-ins.
- D01–D22 are open design decisions, not faults. D20 stays deferred.

**Tests only, for later**

- The Noto Sans, Rubik and Roboto cases have not been run with the new painted measurement.
- The gold ledger refuses, by name, the payments listed under "Not supported".
- Hitstop that an enemy causes by chance during an ordinary encounter was not seen here. The same freeze was made through the game's own hit.
- Why the retest once read 720×400 as [12,132,228,197], and whether its two missed mimic bites were dodges, is likely but not proven.
- Several older browser tests, unchanged here, allow a page only 6 or 30 seconds to load. They fail on a busy machine and pass alone.
- duel-browser needs a charm and a family power to change the same killing hit. Whether that comes up depends on the run.
- lifecycle-sweep, modes-browser and rt/b-duel were not run again.
- The newer game with the Tower art had one short pass with the repaired tests, not the whole regression list.
