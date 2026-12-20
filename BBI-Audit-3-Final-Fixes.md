# BBI Audit 3 final fixes

Targeted remediation of the four findings left open by ChatGPT's review of aaebddf (`BBI-Audit-3-Remediation-Review.md` at c9dd464):
A3-11, A3-13, A3-05 and the new A3-14. The seven findings that review closed (A3-01, A3-06, A3-07, A3-08, A3-09, A3-10, A3-12) and the
earlier A3-02, A3-03 and A3-04 were not reopened; they are regression controls below. The nine owner decisions
(`BBI-Audit-3-Decisions.md`) stay open; provisional settings (Unrestricted 6, Earn on Hit 6, 90-second checkpoints) and the retention policy
are unchanged; no deferred phase and no Look experiment is touched. Comprehensive Testing 1 has not started. Earlier records
(`BBI-Audit-3-Fixes.md` and the audit documents) are kept as they were.

**Base:** c9dd464 (review) on top of aaebddf (audited implementation) and a080376 (its write-up).
Base index.html sha256 `3ca3f4d15ab565ec17c9fa6bc092b1ea2027b981e9cd6886e87c00fd512fa599`, personnel.js `f0f0e6ae271044f5ce96826435d5a0b3e0cbebbd8cdfd654eefeaa0cd223fcba`.
**Candidate:** implementation commit **50fc866** (`50fc866a2daa545032008ee6f82698be1e6e7b0e`) on main, on top of c9dd464.
index.html sha256 `d31dfc5ef27250ef586d1ded40506cc5e7e778b1b9e8c1a9903c2b55f5f7f006` (git blob `fa5fe5c4...`); personnel.js unchanged
(`f0f0e6ae...`). Changed files (c9dd464..50fc866, 9 files, +353 -54): index.html, tests/audit3-final.cjs (new), tests/sample-gate.cjs,
tests/sample-controls.cjs, tests/modes-browser.cjs, tests/save-guard-browser.cjs, tests/lab-kit.cjs, tests/invasions.cjs,
tests/duel-browser.cjs. This write-up follows in its own commit.

Evidence kinds are kept apart:

- **Simulated (jsdom):** the game's own code in jsdom: single pages on isolated device stores with a stand-in account
  (`tests/save-kit.cjs`), the single-page match lab (`tests/lab-kit.cjs`), or networked jsdom clients with a local PeerJS broker.
- **Automated Chromium:** real Chromium (Chrome for Testing headless shell, Playwright 1.49.1) on this machine, separate browser contexts
  or processes, a local server and broker. No frame callbacks are suppressed; the deadlines are the ones written in the tests (for example 25 s for a leave and
  15 s for the Save now click).
- **Public deployment:** GitHub's own deployment record. This machine cannot reach the public site or the public broker (the session's
  network policy answers `CONNECT tunnel failed, response 403` for `skuhm.github.io` and `0.peerjs.com`), so served bytes and public
  multiplayer were not checked here. That is an environment limit, not a game finding.
- **Physical devices:** none.

Test aids are named where they are used: refused storage keys, a stand-in account, recorded aids in the match lab (gold, shops, fights,
sturdy heroes), the medic, `LAB_SLOW` (the page clock as after a slow setup), `FORCE2` (a forced second leave-page question).

| ID | Severity | Kind of change | Candidate | Negative control |
|---|---|---|---|---|
| A3-11 | medium | game: result and Workshop text | `audit3-final` 74/74 (jsdom) | aaebddf 46/74 |
| A3-13 | medium | tests: per-step participation in the sample gate | `sample-controls` 43/43 (jsdom lab); `modes-browser` 44/44 (Chromium) | aaebddf's gate 29/43: takes null at F - 4 .. F - 2 in all six modes |
| A3-05 | low | tests: leave-page checks | `save-guard-browser` 6/6 blank and 6/6 slow (Chromium), alone and under load | 35a59dd 4/6, d6fdd2b 1/6 with either destination; `FORCE2` 4/6; all clean exits |
| A3-14 | low | tests: the lab's clock | `invasions` 66/66, also with a 30-second slow setup | aaebddf's lab and test with that setup 63/64 |

One game change (A3-11, presentation only: payouts, settlement and the economy are unchanged); A3-13, A3-05 and A3-14 are test fixes.
The regression run also found one more test weakness, fixed in the tests: in Chromium a slow browser polled last could be read after the
game had let go of the sample window's received inputs (see A3-13).

## A3-11 (medium): an unconfirmed first-time bonus shown as earned, and an old wait warning after recovery

**Reproduction (the review's probe, jsdom, aaebddf and the candidate before the fix).** The account holds 130 shards, the Swarm mark and
win A. An older device copy (100 shards, no mark), with the account's read failing and its profile, competitive list and credit list
refused, wins the Swarm boss and win B, opens Character and tries a purchase. Before recovery the result said "20 earned in combat ·
10 first-time bonuses · 30 earned this run, not saved yet"; after the account read came back on the same page the account held 150 (the
correct 20) and both wins, the header showed 150 and the account save, and the visible warning still said "Your account save has not
loaded yet ... Shards you earned are only on this page". (Output kept in the session; the same probe is in `tests/audit3-final.cjs`.)

**Root cause.** (1) `wkRunState` prices waiting credits against this copy's marks (`META.wk.marks`), and `wkResultHtml` printed that
price as certain, although while the account's copy has not loaded (`SAVE.hold`) the account may already hold the mark, and settlement
waits for that merge (`wkFlush` returns early while `SAVE.hold`). (2) `buyWork`, `setStart` and `wkRefund` wrote the wait text once into
`WK_UI.msg` or the refund panel's `err`; `renderWorkshop` and `renderRefunds` drew whatever text was stored, so the header (worked out
each time) moved on while the warning did not.

**Repair (index.html).**

- `wkResultHtml` (26373, the bonus at 26380): while the account's copy has not loaded, a first-time bonus that is not counted yet is shown
  as "up to N ... (counted only if your account has not had them already; it has not loaded yet)", apart from bonuses already counted,
  and the run's total and the "still to be counted" note as a range ("20 to 30"). Once the account loads and the credits are counted, the
  exact figures show ("20 saved this run" with 0 first-time bonuses, or 30 with 10). Payouts and settlement are unchanged.
- `WK_HOLD_DONE`, `wkHoldSet`, `wkHoldNow` (25998-26013): a wait notice remembers what it was for (a purchase, a starting pick, a refund)
  and the exact text it showed. Each time the Workshop draws (`renderWorkshop` 26428, `renderRefunds` 26531) it is worked out again: while
  the wait lasts it follows where the earned shards are; once the account's copy has loaded it says so and that nothing was bought,
  picked or refunded meanwhile. A message set in its place (any other text) is left alone. Used by `buyWork` (26011), `setStart` (26335)
  and `wkRefund` (26476).
- `saveUi` (25398): the result text of the run is drawn again when where its rewards are changes, also while the result screen is hidden,
  so going back to it never shows an old state.

**Checks (`tests/audit3-final.cjs`, new, jsdom).** Ten scenarios: the account with and without the Swarm mark; a purchase, a starting
pick and a refund; the credit list refused or stored; another message set in place of the notice. In each: before recovery, the result's
"up to 10" bonus and "20 to 30" range and never 30 as certain, the visible warning, nothing changed; after the account loads on the same
page (no reload, no redelivery): the account's exact gain (20 with the mark, 30 without), both competitive wins counted once, the Swarm
mark once, nothing bought, picked or refunded; the visible header (balance, account save) and the visible warning (no "has not loaded",
"only on this page" or "kept on this device"; the loaded notice for that action) read from the DOM; the result text; then two reloads
(this device's copy with the account, then the account alone), each replaying win B: the same balance and two wins. Controls: a
purchase after recovery is made once, costs 20 and is saved (the notice goes); a message set in place of the notice stands.

**Results.** Candidate: **74 of 74** (alone and in the full run). aaebddf: **46 of 74**. It fails the "up to" result in all ten scenarios,
the visible warning after recovery in the eight scenarios without another message, and the header-and-result check in all ten (the
result text was not drawn again while hidden). The exact deltas (20 with the mark, 30 without), both wins, the reloads, the replays and
the purchase control pass on aaebddf as well: the repair changes only what the player is shown.

## A3-13 (medium): an active seat's used input could be null before F - 1

**Reproduction (the review's probe, jsdom lab, aaebddf's `tests/sample-gate.cjs`).** Seed 1171, two-player co-op, F80: with seat 0's used
input at F - 4 (step 76) replaced by the string null, the read gave same=false in that slot but ready=true, mismatch=false and
missing=[]. Replaced by none it was caught as missing, by {} as a mismatch. Reproduced exactly on the candidate before the fix.

**Root cause.** The reader took participation once, at F, and checked a seat with a hero for a real input only at F - 1; at F - 4 .. F - 2
a null used input was skipped by the mismatch test (which only compares non-null used inputs) and by the missing test (which only looks
for none).

**Repair (tests only: `tests/sample-gate.cjs`).**

- `hookJs` installs, besides the record hook at F, capture hooks at F - 4 .. F - 1. At the start of step h each records, per run, whether
  this page plays step h as a follower and who took part in step h - 1 (`PART`: in a campaign match outside Possession, the seats with a
  hero in that run, after that step's arrivals and departures, not out of the match and not departed; otherwise every seat whose inputs
  were not dropped). The game marks a seat's used input null exactly when it has no hero at that step, after arrivals (`rbSim`, index.html
  31314), so the record made at the start of step s + 1 is the participation of step s.
- `readJs` checks every step F - 4 .. F - 1 of the page's own final simulation: a seat that took part must have a real used input (null
  fails at any step; it used to be checked only at F - 1), its received input known and equal; any input the game played (not null) must
  be the received one; a step with no participation record fails ("who took part in step s was not recorded").
- Exempt, and reported in `stepExempt`: a step this page played as a follower before its hero arrived (no used inputs are kept for it),
  and a frozen step (nobody in the run: every seat null and no record of the step). Seats that took no part (not arrived, gone to another
  run, out of the match, departed) may be null and need no received input. The follower-run, no-hero and Possession rules, the per-run
  record comparison, paired state checks, singleton rejection, the rollback gate (V4) and the 64-step reread are unchanged.
- Consumers: `tests/modes-browser.cjs` and `tests/coop-sampler.cjs` take the new read as it is (missing and mismatch); no change needed.

**Checks (`tests/sample-controls.cjs`, jsdom lab, two copies per mode standing in for two browsers).** In all six modes: the genuine read
passes; a baseline untampered reread made when the negatives are passes (the received inputs of the window are put back as the genuine
read saw them, so no negative fails only because the game had let go of them); at each of the four steps, for a seat that took part, a
null, a missing and a different used input each fail on their own (12 per mode), and a missing participation record fails; a seat
recorded as taking no part from F - 2 on (a departure) may be null there; the earlier negatives and exemptions. A transfer inside the window
(Duel lab, P1 visiting P2's run): the first sample after arriving that this page plays as its own passes with the steps it followed before
arriving exempt and reported, and P1 taking part from the arrival; in a later window a null for P1 at a step P1 took part in fails.

**Results.** Candidate: `sample-controls` **43 of 43**; `coop-sampler` (the rollback gate) **8 of 8**. With aaebddf's gate
(`GATE=<aaebddf tests/sample-gate.cjs>`): **29 of 43**. In every mode it accepts a null used input at F - 4, F - 3 and F - 2 and a
missing participation record. It wrongly fails the departure case (the old F - 1 rule) and the transfer case (the followed steps counted as
missing). The review's probe on the candidate: null at step 76 now gives "run 0 seat 0: a hero here at step 76 but no input played".

**Found in this round's Chromium regression.** The first all-modes run on the candidate scored 43 of 44. In Possession, the third browser
was read at step 1075 for a sample at 988, after the game had let go of that window's received inputs (it keeps them for about 60 steps
after the confirmed step): the read listed them as not known. That browser was polled last, one after another. Nothing was wrong in the
game: the same window on the other two browsers was complete and equal, and records and state checks agreed. `tests/sample-gate.cjs`
now has `autoJs`/`autoGetJs`: each page makes the same atomic read itself at its first ready moment (a timer between screen frames) and keeps
it for the test to collect. `tests/modes-browser.cjs` uses them for the sample and the 64-step reread. The next all-modes run, under the
same load, passed **44 of 44** in all six modes.

## A3-05 (low): the leave-page checks under load

**Reproduction (from the review).** Under load the fixed 3.6-second wait after storage came back could end before the page's next retry
(its delay grows 3, 6, 12 s after failures), so the second leave asked again, the old harness reused that guarded page, and `page.goto`
aborted with `net::ERR_ABORTED`. The Save now click missed its 4-second deadline on several runs, and its exception was swallowed.

**Repair (`tests/save-guard-browser.cjs`, test only).**

- Z2 and V3: the test waits for one of the page's own retries to fail while storage is refused (`SAVE.vrMs` doubles), gives storage back
  at once, and then observes the page's state through the next retry the page has scheduled (`SAVE.vrMs` plus 2.5 s), reporting how long
  the save took; no fixed wait.
- A page that asked a second time, or whose navigation did not arrive, is closed without another navigation
  (`close({ runBeforeUnload: false })`), and the reloads open a fresh page in the same browser profile. The storage lift is kept in
  `localStorage` (shared by the profile), not `sessionStorage` (one tab), so a fresh page sees it.
- V2 Save now: storage is given back on the click event itself (a capture listener runs before the button's handler), so the page's own
  retry cannot save first and take the button away. The button must be visible and enabled; it is scrolled into view and clicked once by
  Playwright (15 s actionability deadline); a failed click is reported with its error, the button's box and what is at its centre; the
  listener must have seen exactly one click. The stored balance (80), the rank (Old Purse I) and the receipt (`wk.paid.purse = [20]`)
  are read back exactly, and the second leave must arrive.
- `FORCE2=1`, a control of the test itself: storage is kept refused in Z2, so the second leave asks again; the Z2 restoration and reload
  checks must fail cleanly (fresh page, no aborted navigation, no crash).

**Results (Chromium).** Candidate: `DEST=blank` **6 of 6** and `DEST=slow` **6 of 6**, alone and again in the batch beside the full
jsdom run. In each run the page's first retry had failed before storage came back, and the save came with the next retry, within its
own delay. Save now: one click seen by the page, the button visible and enabled, 80 shards, Old Purse I and its receipt of 20 stored.
35a59dd: **4 of 6** with either destination (V2 and V3 fail: that build's real defects, repaired in 89fde5b). d6fdd2b: **1 of 6** with
either destination. `FORCE2=1` on the candidate: **4 of 6**, with exactly the two intended Z2 checks failing; the reloads used a fresh page.
Every one of these runs ended with a clean result line and exit code 1 where it failed, and none had an aborted navigation or a crash.

## A3-14 (low): the invasion lab read the match bar on two clocks

**Reproduction.** The lab plays frames at its own clock `L.t` (from 1000 ms, 16.7 ms a step); `RS.T.hud()` (index.html 34047) and a press
on the bar (32446) draw the bar stamped with `performance.now()`, the real page clock, which runs ahead of `L.t` by however long setup
took. Every later frame then looked too soon to draw (`now - MW.hudAt < 200`, index.html 32482), so the bar kept old text. With
aaebddf's `tests/lab-kit.cjs` and the page clock set as after a 30-second setup (`LAB_SLOW=30000`), aaebddf's unchanged
`tests/invasions.cjs` scores 63 of 64: the Overtime check reads a bar without "locked" while the note correctly refuses the retreat.
(The review's own reading under load: `[8583.33, 28650.73, 39425.65, false, true]`.)

**Repair (tests only; Overtime rules untouched).** `tests/lab-kit.cjs`: `L.hudClock` treats a draw stamped ahead of the lab's clock as
drawn now on it; `L.step` applies it before every frame and `L.btns` right after its forced draw, so the bar keeps redrawing every 200
lab-ms as in the game. `LAB_SLOW=<ms>` sets the page clock ahead (the control). `tests/invasions.cjs`: the Overtime refusal is checked in
full: still in P2's run within 1.5 of where P1 stood, the same wallet, the bag and the Overtime ticket kind kept, P2 alive, and P1's health
changed only through hits (a step trace: every fall on a step whose invulnerability restarted, no rise); and the assertion itself is
shown to fail when the lock text is taken off the same reading. The free retreat on a Bounty Notice is still checked.

**Results.** Candidate: `invasions` **66 of 66**, and **66 of 66** with `LAB_SLOW=30000`. Historical control (aaebddf's
`tests/lab-kit.cjs` with only `LAB_SLOW` added): aaebddf's `tests/invasions.cjs` **64 of 64** normally and **63 of 64** with
`LAB_SLOW=30000` (the Overtime check, as in the review). The new `tests/invasions.cjs` on that old lab with `LAB_SLOW=30000`: **64 of 66**
(the Overtime check and the assertion check fail). Every suite that uses the lab passed in the full run.

## Regression

All on the candidate build (index.html sha256 in the header). Node 22; `NODE_PATH` with jsdom, peer, peerjs 1.5.5, three 0.128.0 and
Playwright 1.49.1; `CHROMIUM_PATH` for Chromium. Each test prints the build it ran and its SHA-256; a build path as the first argument
or `BUILD=` selects another build.

```
node tests/audit3-final.cjs [build]            # A3-11
node tests/sample-controls.cjs                 # A3-13; GATE=<another sample-gate.cjs> for the historical gate
node tests/invasions.cjs                       # A3-14; LAB_SLOW=30000 for the slow-setup control
node tests/save-guard-browser.cjs              # A3-05; DEST=blank (default) or DEST=slow; BUILD=<old build>; FORCE2=1
node tests/audit3-defects.cjs; node tests/audit3-browser.cjs; node tests/coop-sampler.cjs; node tests/duel-transfer.cjs
node tests/duel.cjs; node tests/coop-rejoin.cjs; node tests/review-defects.cjs; node tests/validation-defects.cjs
node tests/lifecycle-sweep.cjs; node tests/recovery-sweep.cjs; node tests/workshop.cjs; node tests/progression.cjs
OUT=<folder> node tests/modes-browser.cjs      # all six modes
ROUNDS=2 node tests/rejoin-browser.cjs; node tests/duel-browser.cjs
node --test *.test.cjs                         # module tests
```

**Simulated (jsdom).** The full suite, 67 files (Audit 2's 66 plus `audit3-final`), each its own process, two at a time at lower
priority beside the Chromium batch: **66 pass**. `arena` timed out once there ("timeout waiting for contested pick", networked clients
under that load) and passed alone, **47 of 47**. Of note: `lifecycle-sweep` 87/87 (its 12 known notes), `recovery-sweep` 19/19,
`validation-defects` 16/16, `review-defects` 23/23, `audit3-defects` 46/46 (A3-01, A3-06, A3-07, A3-08, A3-12 preserved),
`audit3-final` 74/74, `sample-controls` 43/43, `coop-sampler` 8/8 (A3-04), `duel-transfer` 11/11 (A3-10), `coop-rejoin` 31/31 (A3-09),
`invasions` 66/66, `profile-merge` 13/13, `durable-rewards` 9/9, `map-progression`, `matches` (co-op and Teams), `possession`,
`group-modes` 108, `reaudit-defects` 29 (A3-02, A3-03), `followup-defects` 26/26, `recovery-defects` 11/11, `piece-activation` 53/53,
`rival-effects` 119 pieces. Module tests **163 of 163**. `duel` (two networked clients), run alone: **39 checks, all OK** across two matches, A3-10 included (in this run the old comparison read 99 against the payload's 103; every change in between was matched to a tick, a hit or the medic aid).

**Automated Chromium (this machine).** `save-guard-browser` as above. `audit3-browser` **7 of 7** (A3-06 and A3-08 at 390 x 844 and
1280 x 800; aaebddf also 7 of 7, as those findings were already closed there). `modes-browser` **44 of 44** (co-op 2 browsers, 3-way 3,
PvPvE 3, Possession 3, Arena 3, Teams 4; two final, fully compared samples per mode). `rejoin-browser` two rounds **34 of 34**. `workshop`
**86 of 86**, `progression`, `three-fallback`, `duos` and `online` pass. `duel-browser`, run alone (two browsers; the host's shop gold
seeded as before, so earning it is not part of this check): **35 checks, all OK**, including the immediate transfer and the burn carried
home under 02.32. The run before it, on the same build, stopped on one check: the build-effect check saw 26 hits where both a charm and a
family power changed the damage in its 8-minute watch, none of them deciding a kill (the closest: 9.5 health left, 9.6 without the charm).
That is the drawn build and the fights met, not a combat defect; the watch now runs up to 15 minutes with the condition unchanged (this
run found such a hit at once).

**Public.** GitHub Actions "pages build and deployment" run 50679739793 for 50fc866: completed, **success**. Deployment 8711395884
(github-pages, sha 50fc866a2daa...): waiting 21:05:09Z, queued 21:05:10Z, in progress 21:05:17Z, **success** 21:05:28Z (2026-12-20, UTC),
URL `https://skuhm.github.io/Baird-Bash-Inc./`. The repository's index.html at 50fc866 has the git blob id of the tested file
(`fa5fe5c4f7051822cb9ffdfec3e2b3dc9742cb00`). Served bytes and public multiplayer were not checked from here: a request to the site was
refused by this session's proxy (HTTP 403, 21:06Z), as the public broker was in earlier rounds.

## Remaining limitations

- **Public site and public broker not reachable from here.** This session's network policy refuses `skuhm.github.io` and `0.peerjs.com`
  (HTTP 403 at the proxy). Public multiplayer (a host and a guest reaching a shared decision over a real network) was not attempted
  here beyond that refusal, and served bytes were not read: the deployment is shown by GitHub's own record. This is an environment limit,
  not a game finding. The review's own public run found two pages that resolved the code but had no working direct or relay path on its
  network; that remains for Testing 1 on a viable network.
- **No physical devices.** Nothing here stands in for a phone; touch, layout and longer sessions belong to Testing 1.
- **The nine owner decisions stay open**; provisional settings and the retention policy are unchanged.
- **A3-11's range is shown only while the account's copy has not loaded.** With no account at all, this device's copy is the record, and
  its marks decide the bonus, as before.
- **A3-13 checks samples.** Two final samples per mode in Chromium, each with every step of its window checked; agreement between samples
  rests on the rollback gate and the state checks. Participation is read by the test's hooks from the game's state at each step; a frozen
  or followed step is exempt and reported.
- **A3-05 under extreme load.** The retry is observed through the page's own next retry (its delay plus 2.5 s); a page so slow that even
  that passes would fail the check cleanly (as `FORCE2` shows) rather than crash.
- **Duel in Chromium depends on the build the pilot draws.** Its build-effect check needs a charm that changes hit damage (seen once in
  Audit 3's round) and a hit where it and a family power decide a kill; one run this round watched 8 minutes without one. The watch
  is now up to 15 minutes; a run that still sees none fails that one check.
- Comprehensive Testing 1 has not started.
