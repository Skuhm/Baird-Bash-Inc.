# BBI Audit 3 fixes

Remediation of the ten findings left open by ChatGPT's Audit 3 re-audit (`BBI-Audit-3-Reaudit.md` and `BBI-Audit-3-Remediation.md` at
5bb6c67, an audit of 89fde5b). Base: 5bb6c67. The nine owner decisions (`BBI-Audit-3-Decisions.md`) stay open; provisional settings
(Unrestricted 6, Earn on Hit 6, 90-second checkpoints) and the retention policy are unchanged. Comprehensive Testing 1 has not started.

Evidence kinds are kept apart throughout:

- **jsdom**: simulated pages (the game's own code in jsdom), single-page match lab or networked jsdom clients (`tests/net-lab.cjs`, a local
  PeerJS broker).
- **Chromium**: real Chromium (Chrome for Testing, headless shell, Playwright 1.49.1) on this machine, separate browser processes where a
  test says so.
- **Public deployment**: GitHub's own deployment record for the pushed commit. The public site and the public PeerJS broker cannot be
  reached from this machine (the session's network policy refuses `skuhm.github.io` and `0.peerjs.com`: `CONNECT tunnel failed, response
  403`), so served bytes and public multiplayer were not checked here. This is an environment limit, not a finding about the game.
- **Physical devices**: none in this round.

Negative controls run the same checks on 89fde5b (the audited build; HTML extracted with `git show 89fde5b:index.html`), and for the
browser leave checks on 35a59dd and d6fdd2b as before.

## Summary

| ID | Severity | Kind of change | Candidate | 89fde5b (negative control) |
|---|---|---|---|---|
| A3-01 | high | game: competitive credit reconciliation | A1 19/19 (jsdom) | 9/19; Probe 1 ends at 1 |
| A3-11 | medium | game: result and Workshop wording from stored state | A11 10/10 (jsdom) | 0/10 |
| A3-12 | medium | game: no duplicate revision while a write is in flight | A12 5/5 (jsdom), V2 in Chromium | 3/5 (controls pass) |
| A3-13 | medium | tests: per-run, per-seat sample gate | 23/23 (jsdom lab), 44/44 modes (Chromium) | old gate 6/13, accepts negatives in all six modes |
| A3-05 | low | tests: leave-page observation | 6/6 blank, 6/6 slow (Chromium) | 35a59dd 4/6, d6fdd2b 1/6, clean failures |
| A3-06 | medium | game: Resume hidden without a checkpoint | A6 1/1 (jsdom), 7/7 (Chromium) | jsdom fail; Chromium 3/7 |
| A3-07 | low | game: title removal survives merges | A7 5/5 | 0/5 |
| A3-08 | low | game: Map text, rules, hints, victory line | A8 5/5, drawn text in Chromium | 0/5 |
| A3-09 | medium | tests + observation notes | coop-rejoin 31/31 (networked jsdom) | cannot run (no notes); closed-shop control inside |
| A3-10 | medium | tests + observation notes; no game defect | duel-transfer 11/11, duel all OK | cannot run (no notes) |

Six findings needed game changes (A3-01, A3-06, A3-07, A3-08, A3-11, A3-12). A3-13 and A3-05 were test defects and are fixed in the
tests. For A3-09 and A3-10 the game gained observation notes that change nothing in play (`RS.T.shopLog`, `RS.T.xfer`), the tests were
rebuilt on them, and neither showed a game defect: the stale shop command is refused at the item check with the shop open, and the Duel
transfer is exact. This round's own Chromium run found one defect in the first A3-12 repair (Save now stored nothing while the account
write hung); it is fixed and has its own check. A3-02, A3-03 and A3-04 keep passing.

## A3-01 (high): a competitive win lost when the account read fails and the waiting list refuses it

**Reproduction (Probe 1, jsdom, 89fde5b).** Account holds win A. A fresh device page whose account read fails and which refuses both its
profile copy and the competitive waiting list wins B; the read comes back and the page retries by itself. The account ends at **1** with
both ids remembered (`[false, false, true, true]`), not 2. The audit's four storage rows reproduce the same way: profile and list refused
1/1, list only 1/1, profile only 2/2, neither 2/2.

**Root cause.** The merge with the account's copy (`pfPvpMergeAcct`) learned which of this copy's competitive credits were this device's
own only from the waiting list (`bbi_pvp_pend`). That list is one storage write; when it is refused, the win's identity lives only in memory
(PF_PVP_ON) and in the profile's seen set, so the merge saw two independent copies of count 1 with both ids and kept the larger count, 1.
A held local copy could also clear `pvpVol` before the account copy was merged, with nothing in that copy saying B was unreconciled.

**Repair (index.html).**

- `PF_PVP_U` (25093): the set of competitive credits this device counted that the account's copy may lack, kept on the page apart from the
  list, with the revision count when each went on the profile. `pvpUNote` adds a key whenever a win is counted (`pfMatch`, 25141) or a
  waiting credit is applied (`pfPvpApply`), whether or not the list write succeeded.
- Every save carries it as `pvpU` (25504) until the account has acknowledged a revision made after the key went on the profile (with no
  account, until this device held one): `pvpUDrop`, called from `saveHeld` after the held revision is recorded (25330).
- `pvpULoad` (25096) reads `pvpU` back from this device's own copy at load (25547), for keys its profile counts.
- `pfPvpMergeAcct` (25123) takes the list and the page's set together: this device's own credits are taken out of this copy's count before
  the two counts are compared by the larger (the owner's policy for independent snapshots), and every one the account's copy has not
  counted is added back. Independent totals are never summed; a key the account already counts is not added twice.
- Old saves: no `pvpU` field means no unreconciled keys from the copy; the waiting list still works as before. Old builds ignore the field.

**Checks (`tests/audit3-defects.cjs`, section A1, jsdom).** Probe 1 as written; the four rows on a fresh device and on the device that held
A (merge, then a fresh page from the account alone replaying B twice); reload from this device's copy alone (and with a second failed read
first); three wins on the page alone; a win the account already counts (3, never 4); a page closed with nothing writable (asks first;
the next page counts 1 and invents nothing); an old save with B only on the list; independent copies merged by the larger count (3, never
5); a write that never answers after the merge, with and without another device writing C in between; the unreconciled mark leaving
only after acknowledgment (and with no account after a local hold). Every check reads the account's own stored count and ids and this
device's stored copy.

**Results.** Candidate: A1 **19 of 19** pass. 89fde5b: **9 of 19**. On 89fde5b the account ends at 1 in Probe 1 and in the
"profile and list" and "list only" rows on a fresh device, and fails the reload, three-win, already-counted, never-answers and
unreconciled-mark checks; the "profile only" and "neither" rows, the rows on the device that held A, the closed page, the old save and
the independent-copies control pass there too, as the audit's own table says they should (they are controls, not repairs).

## A3-11 (medium): results and the Workshop called shards saved or safe when they were not

**Reproduction (Probe 2, jsdom, 89fde5b).** Both device keys refused, account write hanging. With a failed account read the result said
"this run's shards wait safely on this device" and the refused purchase said shards "wait safely on this device" although nothing stored
them. With a readable account and a hanging write (must 3, dur 0) the result said **30 shards saved**.

**Root cause.** The result text and the account-wait note were written from the account's state alone (held or not loaded), never from
where the run's credits actually were: in a held revision, on this device's waiting list as stored, or in memory only.

**Repair (index.html).**

- `wkShards` (25834): the shards one event pays, factored out of settlement unchanged, so a preview can count what waiting events will pay.
- `wkRunState` (25857): where this run's credits are: still to be counted or counted into a revision nothing holds; whether every one of
  them is on the device's waiting list **as read back from storage**; and what the uncounted ones will pay.
- `wkResultHtml` (26358): says what was earned (settled plus waiting), and either "saved this run" (no credit of the run is outside a
  held revision), "not saved yet ... kept on this device and added once your account save loads / when a save next succeeds" (all on the
  stored list), or "not saved yet ... only on this page ... keep this page open" (anything not stored). The balance line says how much is
  still to be counted.
- `wkHoldMsg` (25991) replaces the fixed account-wait message in the Workshop's three refusals; the Workshop status line adds "earned shards
  only on this page" or "earned shards waiting on this device" (26403).
- Repaint on recovery: `saveUi` keys its state on where credits are as well (25391) and draws the result screen again when it is showing
  for the same run (25397); `wkPendStore` calls it whenever the stored list changes (25772).

**Checks (section A11, jsdom).** Probe 2 as written (read failing and readable); then failed read, hanging write, no account, and a
writable list with a failed read, each in a normal run and in practice: displayed result text and Workshop line, the leave-page guard,
the stored amount (none) before storage comes back; after it comes back (on the same page, the result screen drawn again by itself) the
exact stored amount in this device's copy and, where the account was readable, in the account, and the boss record; then two reloads
with the same exact amount.

**Results.** Candidate: A11 **10 of 10**. 89fde5b: **0 of 10** (each fails on the "saved" or "safely" wording, the missing
"not saved yet" note or the Workshop line).

## A3-12 (medium): a second write of the same snapshot after a refused write and an acknowledgment

**Reproduction (Probe 3, jsdom, 89fde5b).** Purchase write refused, refund snapshot (revision 5) sent; the idle timer then queued revision 6
through `volRetry` → `wkFlush`'s dirty path → `saveMeta` while 5 was in flight, and acknowledging 5 sent revision 7 with the same 100
shards. The Workshop said Saved while must 7 > dur 5 and the leave-page guard stayed on.

**Root cause.** Retry paths (the dirty retry in `wkFlush`, the competitive retry in `volRetry`) called `saveMeta` while an account write was
in flight, and `saveMeta` always made a new revision, queued behind the write in flight, even when nothing had changed since.

**Repair (index.html).** `saveMeta` keeps the content of the newest revision, without its number and time (`SAVE.key`, 25529). With an
account write in flight or queued, a save whose content equals it makes no new revision (25510): the write in flight, or the queued one,
which is built from the newest state when it goes, already carries it, and its acknowledgment clears the warning. If that newest revision
is still unheld, this device may take it at that moment (Save now, a retry) as it stands. The dirty retry in `wkFlush` waits until nothing
is in flight (25682). A refused write's own retry runs only once nothing is in flight, so it is never skipped.

**Found by this round's own Chromium run.** The first version of the skip also skipped this device's copy: the visible Save now button,
pressed while the account write hung and this device took its copy again, stored nothing (V2 in `tests/save-guard-browser.cjs` failed on
the candidate). The device write in the skip path fixes it; a jsdom check was added for it (the last A12 check).

**Checks (section A12, jsdom).** Probe 3 as written plus four more seconds (no new revision, the acknowledgment clears the warning, no
further write); the control: a real purchase made while waiting is queued and written exactly once; the write in flight refused as well
(one retry write, then clear); a write that never answers (no pile of revisions); Save now while the account write hangs.

**Results.** Candidate: A12 **5 of 5**; Chromium V2 (`tests/save-guard-browser.cjs`) passes, see A3-05. 89fde5b: **3 of 5**:
Probe 3 and the refused write in flight fail; the real-purchase control, the write that never answers and Save now pass on both builds,
as controls should.

## A3-13 (medium): multiplayer comparisons that could pass empty or incomplete

**Reproduction (Probe 4, jsdom lab, 89fde5b's `tests/sample-gate.cjs`).** The reader kept only the last simulation of all runs (in a
campaign match often another run's follower step, every slot not recorded) and still reported ready and no mismatch; `hashAgree` counted
three singleton keys as three comparisons; Possession kept only `same` and discarded the rest; the Arena lock passed with an empty boss
list.

**Repair (tests only: `tests/sample-gate.cjs`, `tests/modes-browser.cjs`, new `tests/sample-controls.cjs`).**

- Each simulation of the sampled step keeps its run, whether it was the page's own or a follower (stepped on settled presses, which keeps
  no used inputs), and the seats with a hero in that run.
- The read keeps the final simulation of every run. On the page's own run every seat's used input must be recorded (null is the game's mark
  for a seat with no hero; not recorded is missing), every seat with a hero must have played a real input at F - 1, and its received input
  must be known and equal to the used one. A page with no hero left in its own run is exempt and says so.
- Records are compared run by run (`recAgree`): each run on two pages or more, all equal; a page with no record is reported.
- State checks are compared per run key (`hashesJs`, `hashAgreeRuns`): every run a page recorded must have its key on that page, each key
  on two pages or more, all equal; a singleton never counts (`hashAgree` now counts only paired keys as compared).
- `modes-browser.cjs`: every sample in every mode passes only with all of the above and a stable reread; Possession and Arena included
  (Possession no longer discards the evidence); the Arena lock is checked only with a center boss alive at the attempt and P2 alive.
  The rollback gate (V4) is unchanged.

**Checks (`tests/sample-controls.cjs`, jsdom lab, two copies of the same lab per mode standing in for two browsers).** In all six modes
(co-op, 3-way, PvPvE, Teams with shared runs, Possession, Arena): genuine matching traces pass; eleven negatives each fail (a used input
not recorded, a hero with no input at F - 1, a used input that differs, the page's own simulation missing, a simulation with nothing
recorded claiming to be the page's own, a record missing, a changed reread, a differing state check, a missing state check on the page
that recorded that run, one copy alone, a received input missing); the follower and no-hero exemptions hold only where valid; Probe 4's
Teams case and its three singleton keys. Historical control: with 89fde5b's gate (`GATE=<old sample-gate.cjs>`) the old acceptance passes
negatives in every mode (listed below).

**Results (jsdom lab).** Candidate: `tests/sample-controls.cjs` **23 of 23**. With 89fde5b's gate: **6 of 13** (genuine traces pass
in all six modes; every mode's negatives check fails because the old gate accepts some of them; Probe 4's singleton check fails). Negatives
the old gate accepted: co-op 4 of 10 (used input not recorded, hero idle, own simulation missing, received input missing); 3-way 6 of 11
(those, plus used input differs and nothing recorded as own); PvPvE 5 of 11; Teams 6 of 11; Possession 5 of 11; Arena 5 of 11.

**Results (Chromium, independent browser processes, local broker).** `tests/modes-browser.cjs` with the strict gate: **44 passed,
0 failed** in all six modes (co-op 2 browsers, 3-way 3, PvPvE 3, Possession 3, Arena 3, Teams 4). Two samples per mode, each final
(the same 64 steps later), every run recorded and compared on two browsers or more (3-way: each of the three runs on all three browsers,
three state checks compared, none missing), each page's own run fully recorded and played with the inputs received, no mismatch and no
missing evidence; the Arena lock held with a center boss alive at the attempt and P2 alive. Screenshots and notes in the run's own folder.

## A3-05 (low): the browser navigation race in the leave-page checks

**Reproduction.** In ChatGPT's runs under load, 35a59dd and d6fdd2b threw "Navigation ... is interrupted by another navigation to
about:blank"; the old harness polled for 8 s and inferred that a page had stayed, could reuse a page whose navigation was unresolved, fell
back to calling `saveMeta` when the Save now button was absent, and accepted a missing second prompt without requiring arrival.

**Repair (`tests/save-guard-browser.cjs`, test only).** `leaveOf` registers the dialog and navigation observers before the page is asked
to leave; the outcome is observed: a dismissed leave-page question (and the game page then still answering), the destination committed, or
an explicit timeout (25 s). A page whose navigation never resolved is closed and never used again (the reloads open a fresh page). Save now
is the visible button, clicked by Playwright (it must be there and visible); the direct fallback is gone. The second leave in Z2, V2 and V3
must arrive at the destination. `DEST=slow` sends the page to a URL this test's server answers only after 9 s (a commit later than the old
8 s poll); `DEST=blank` to about:blank. The selected build and its SHA-256 are printed.

**Results (Chromium).** Candidate (index.html sha256 `3ca3f4d15ab565ec17c9fa6bc092b1ea2027b981e9cd6886e87c00fd512fa599`): `DEST=blank` **6 of 6** and `DEST=slow` **6 of 6** in the batch (and
the same on the candidate before the last no-op guards). 35a59dd (`63517938...`): **4 of 6** with either destination (V2 and V3 fail: that build's real defects, fixed
in 89fde5b). d6fdd2b (`b7674374...`): **1 of 6** with either destination (Z2 fails as well). Every historical run ends with a clean
failure and exit code 1; none threw a navigation-interrupted error, and no page was used after an unresolved navigation.

## A3-06 (medium): Resume shown with no valid checkpoint

**Root cause.** `.btn {display:block}` (author CSS) overrode the user-agent `[hidden] {display:none}`, so `resumeRunBtn.hidden = true`
still drew the button. (A `[hidden] {display:none !important}` rule exists only inside the Arena template's own style, which does not
apply to the page.)

**Repair (index.html).** `.btn[hidden] {display:none !important}` (161); `runTitle` also sets the button's inline display (35545).

**Checks.** jsdom (section A6): hidden and computed display none for a fresh save, a corrupt checkpoint, a checkpoint of another version,
after it is cleared, and for a run whose result already counted (by id and by fingerprint); drawn for a valid checkpoint. Chromium
(`tests/audit3-browser.cjs`), at 390x844 and 1280x800: not drawn, no box, a click at its place does not reach it, Playwright cannot click
it, for a fresh save, a corrupt checkpoint, one cleared, one whose run already counted, after a lost run and after a won run (storage
changed on a same-site page with no game running); with a valid checkpoint (a solo map run saved at its opening shop, the page reloaded)
it is drawn with its text and a real click resumes that run.

**Results.** jsdom A6 **1 of 1** on the candidate, fails on 89fde5b (the button computes as drawn). Chromium `audit3-browser`
**7 of 7** on the candidate. 89fde5b in Chromium: **3 of 7**: the Resume button is drawn with no valid checkpoint at both
window sizes; the A3-08 part cannot run there (no `#howAreas`); the valid-checkpoint controls and no page errors pass. The run ends
with a clean failure, exit code 1.

## A3-07 (low): an explicit title removal undone by a profile merge

**Reproduction (module, 89fde5b).** `a.titles = ['rival']; a.title = 'rival'; b = setTitle(a, '')`: `merge(a, b, 'b').title` and
`merge(b, a, 'a').title` both gave `'rival'`: the preferred copy's empty title fell back to the other copy's.

**Repair (`personnel.js` and its embedded copy in index.html, identical).** `setTitle(prof, id, at)` stamps every choice, including taking
the title off, with its time (`tat`, default now; the game passes `Date.now()`, index.html 25237). `clean` keeps a valid stamp and drops a
bad one; profiles that never stamped keep no field. `merge` takes the title of the copy with the latest stamp (and keeps that stamp);
when neither copy stamped a choice (older builds) the old rule stands: the preferred copy's title, else the other's. Times are never put
through `|` (32 bits).

**Checks (section A7).** On the selected build's own embedded Personnel File: the audit's case in all four merge orders; the latest choice
wins in either order (taken off, then Veteran, then Rival again); unstamped copies keep the old rule, an unstamped copy against a removal
on purpose gives no title in every order, `clean` keeps the stamp and drops a bad one; personnel.js is the same text as the embedded copy;
in the game, through the merge when the account is read, with the removal on the newer or the older copy, and two unstamped copies.

**Results.** Candidate: A7 **5 of 5**; the module suites `personnel` and `profile-merge` (13) pass. 89fde5b: **0 of 5**.

## A3-08 (low): Classic guidance shown on Map

**Repair (index.html, text only; route generation and ticket prices unchanged).**

- Title how-to (`#howAreas`, 512): `routeUi` (23874) writes the map text (Assignments, Managers and Directors, then the Chairman; the opening
  shop; Utility Closets; the other stops' own screens) or the crossroads text for Classic, and again whenever the Route button changes it.
- PvP rules (`mwRules`, 33912): for Duel, free-for-all and Teams on the map, invasion items are sold at the opening shop and each Utility
  Closet (an Assignment leads straight on, with no shop); Classic keeps the crossroads text. The host's line follows the room's Route
  setting; the guest's follows the host's (33974). PvPvE, Possession and Arena never walk a route.
- Empty-bag hint on the match screen (`mwShopHint`, 20007; used at 32506): by the run's own route: at the opening shop or a Utility Closet,
  this stop has a shop; after an Assignment, a Utility Closet among the next stops, or none there and the Closets further along, or no shop
  left; Classic keeps the crossroads text. It reads the run's state, so it is the same after a reload of that state (a rejoin).
- The Chairman's victory line (`chairWinLine`, 19999): on a route, how many Assignments and fights were cleared, then the Chairman; the
  classic campaign keeps "Every zone beaten."

**Checks.** jsdom (section A8): the title text by route and after Route clicks both ways; the rules for the three route modes with the
route on and off and for the three modes without a route; the hint at the opening shop, a Utility Closet, after an Assignment with a
Closet next, one without, and Classic, on real generated routes; the Map Duel match screen with an empty bag before and after the run's
state is saved and loaded again; the Chairman's line with 0 and 3 cleared and on Classic. Chromium (`tests/audit3-browser.cjs`): the
title text as drawn on a fresh title, after a real click to Classic, after a second click back to the map, and after a reload, at both
window sizes.

**Results.** Candidate: A8 **5 of 5**, and the A3-08 part of `audit3-browser` passes at both window sizes. 89fde5b: **0 of 5**
(three of the checks cannot run there: no `#howAreas`, no `mwShopHint`, no `chairWinLine`).

## A3-09 (medium): the stale shop replay could pass with no shop open

**Repair (`tests/coop-rejoin.cjs` "reload" section; observation in index.html).** The game notes what a shop purchase command met
(`shopNote`, 19687; from `rbCmd` 31181 and `guestShopCmd` 27705): no shop, stale (the slot no longer holds that item), bought or refused,
kept by step, seat, slot and item (`RS.T.shopLog`). It changes nothing in play. The test now records, on a confirmed step with no rollback
pending, the friend's shop on every client: open, with the same offer and the same wallet on all three. The old command must then be noted
**stale** on every client (it reached the item check), buy nothing and charge nothing; a fresh affordable command is noted bought exactly
once, with the item owned and the price taken once on every client; then, with the friend walked out of the shop, the same old command is
noted **no shop** on every client and the open-shop test fails on that state (the closed-shop control). If the shop does not open, the
step, its rollback, the seat's presses and the stock are written to `/tmp/coop-rejoin-shop-*.json`. No gameplay change: no separate
production defect was reproduced.

**Results.** Candidate: `tests/coop-rejoin.cjs` (three networked jsdom clients, local broker) **31 of 31**, the reload section
included: shop open with the same offer and wallet on all three, the old command stale on every client, one fresh purchase bought once
and charged once, the closed-shop control noted no shop. The observation notes do not exist on 89fde5b, so this check cannot run there;
its own closed-shop control is the negative case.

## A3-10 (medium): the Duel transfer compared at different moments

**Repair (observation in index.html; `tests/duel-transfer.cjs` new, `tests/duel.cjs` changed).** The game notes a hero's transfer as it
leaves (`mwSend`: the payload made at that step) and as it is put down on arrival (`mwArrive`, right after `mwPut` or `mwSpawn`, before
any step of the new run): health, statuses with owners as seats and the carried burn and shock amounts, wallet, bag (`mwXferNote`, 31927;
`RS.T.xfer`). It changes nothing in play.

- `tests/duel-transfer.cjs` (jsdom lab): P1 visits P2's run and retreats with no status, an active burn put on by P2, an active shock, a
  burn whose owner had already gone, and with P2's presses held back and then sent different from the prediction (the steps of the
  departure and the arrival are played again). The arrival equals the departure exactly in every case; afterwards, with no aid touching
  health, every change of P1's health over 150 steps is matched to a burn or shock tick (the carried amount landing through the game's hero
  damage rule, which rounds and takes at least 1, as it does in the run the status came from) or a hit.
- `tests/duel.cjs` (two networked jsdom clients, seed 1022, 60 ms, jitter 12, 2 % loss, medic on): the retreat's departure and arrival
  notes on both clients are equal, the same on both, one step apart. The old comparison (home health some 60 steps later against the
  payload) is kept visible as a note, and every change in between is matched to a status tick, a hit or the medic test aid.
- Result: the transfer is exact; no gameplay repair. In this round's run the old comparison read 53 against the payload's 62 (difference
  -9, like the audit's 8 points): on both clients the arrival was 62, then two ticks of a shock P2 had put on (2.5 carried, 3 landed, twice)
  and one hit: -9 in all, nothing unexplained.

**Results.** Candidate: `tests/duel-transfer.cjs` **11 of 11**; `tests/duel.cjs` all OK (two networked jsdom clients). The notes
do not exist on 89fde5b, so the exact comparison cannot run there. Chromium: `duel-browser` 35 checks all OK, including the burn
carried home under 02.32 (it ticks at home no more than it had left, the same on both browsers).

## Preserved: A3-02, A3-03, A3-04

The earlier repairs keep their checks: `tests/review-defects.cjs` (V1 to V3 and R), `tests/validation-defects.cjs`, `tests/coop-sampler.cjs`
(the rollback gate), `tests/recovery-sweep.cjs`, `tests/lifecycle-sweep.cjs`, all in the full run below.

## Commands and results

All runs on this machine. Node 22, `NODE_PATH` pointing at a folder with jsdom, peer and Playwright 1.49.1 (Chromium: Chrome for
Testing headless shell, `CHROMIUM_PATH`). Each test prints the build it ran and its SHA-256; a build path as the first argument or
`BUILD=` selects another build.

**Final build:** index.html sha256 `3ca3f4d15ab565ec17c9fa6bc092b1ea2027b981e9cd6886e87c00fd512fa599`; personnel.js sha256 `f0f0e6ae271044f5ce96826435d5a0b3e0cbebbd8cdfd654eefeaa0cd223fcba`.

### jsdom (simulated pages)

```
node tests/audit3-defects.cjs [build]          # A1 19, A11 10, A12 5, A7 5, A6 1, A8 5, page errors 1
node tests/sample-controls.cjs                 # GATE=<old sample-gate.cjs> for the historical gate
node tests/duel-transfer.cjs
node tests/duel.cjs                            # two networked clients
node tests/coop-rejoin.cjs                     # three networked clients
node --test *.test.cjs                         # module tests
```

- `audit3-defects` **46 of 46** (final build); 89fde5b **13 of 46** (A1 9/19, A11 0/10, A12 3/5, A7 0/5, A6 0/1, A8 0/5, page errors 1/1).
- `sample-controls` **23 of 23**; with 89fde5b's gate **6 of 13**.
- `duel-transfer` **11 of 11**; `duel` **all OK** (final build, run alone); `coop-rejoin` **31 of 31**.
- Module tests **163 of 163** (final build).
- Full regression, 66 suites (`tests/*.cjs` as in Audit 2, plus this round's four), each its own process, three at a time: **all pass**.
  `lifecycle-sweep` 87/87 (its 12 notes are the known ones), `recovery-sweep` 19/19, `validation-defects` 16/16, `review-defects` 23/23,
  `reaudit-defects` 29, `followup-defects` 26/26, `coop-sampler` 8/8, `recovery-defects` 11/11, `recovery-combat` 13/13,
  `piece-activation` 53/53, `node-content` 11/11, `rival-paths` 9/9, `rival-sweep` and `rival-effects` 119 pieces, `matches` (co-op and
  Teams), `possession`, `arena`, `invasions` 64, `group-modes` 108, `door-votes` 60, `coop-services` 68, `map-progression`, `workshop` suites,
  `personnel`, `profile-merge` 13, `persistence`, `revision`, `durable-rewards` 9. That run started before two last no-op guards were added
  to index.html (a `typeof` check around each observation note, so that `audit2-cases`, which lifts single functions out of the page, still
  runs); the suites touching those paths were run again on the final build: `audit2-cases`, `audit3-defects` 46/46, `sample-controls`
  23/23, `duel-transfer` 11/11, `coop-rejoin` 31/31, `invasions` 64, `duel-fallback`, `group-modes` 108, `reconnect` 5, `coop-sampler` 8/8,
  `matches`: all pass. `duel` timed out once in that recheck ("timeout waiting for after a hit settle", 40 s, both clients
  in step with no out of sync) while it ran beside the Chromium Duel run at lower priority; run alone on the final build it passes.

### Chromium (real browsers on this machine, local broker)

```
node tests/save-guard-browser.cjs              # DEST=blank (default) or DEST=slow; BUILD=<old build> for the controls
node tests/audit3-browser.cjs                  # BUILD=<old build> for the control
OUT=<folder> node tests/modes-browser.cjs           # all six modes by default; MODES=coop,ffa,... to pick
ROUNDS=2 node tests/rejoin-browser.cjs
node tests/duel-browser.cjs
node tests/webrtc-diag.cjs
node tests/workshop.cjs; node tests/three-fallback.cjs; node tests/progression.cjs; node tests/duos.cjs; node tests/online.cjs
```

Final build, one batch:

- `save-guard-browser` **6 of 6** with `DEST=blank` and **6 of 6** with `DEST=slow`; 35a59dd 4/6 and d6fdd2b 1/6 with either.
- `audit3-browser` **7 of 7**; 89fde5b 3/7.
- `modes-browser` all six modes: **44 passed, 0 failed** (co-op 2 browsers, 3-way 3, PvPvE 3, Possession 3, Arena 3, Teams 4).
- `rejoin-browser` two rounds: **34 of 34**.
- `workshop` **86 of 86**; `three-fallback` passes; `progression`, `duos`, `online` pass.
- `webrtc-diag`: the game connects on a normal network either way; on a network with only loopback both browsers reach the broker but
  offer no ICE candidates at all, even with loopback. This is the environment explanation for ChatGPT's earlier clients that reached the
  broker and never connected (Audit 2 follow-up), unchanged.
- `duel-browser`: **35 checks, all OK** in a clean run on the final build (two browsers, the host's shop gold seeded as before, so
  earning it is not part of this check). Two earlier runs in this round each stopped on one check, neither a game defect:
  1. In the batch, "the enemy the guest hurt is there on both, at its lowered health" failed: the hurt grub (id 50, 33.5 of 53) was dead
     at the invasion read, in a storm room whose lightning hits foes, while both browsers showed the same run (that check passed). The
     test now counts only a hurt enemy with no burn or shock on it and reads it again just before the host leaves; if it died, the guest
     fights on and the read is made again. The assertion itself is unchanged.
  2. In the first rerun the build-effect check found no hit where an equipped charm fired: the guest's only charm was Mirror, which does
     not change a hit's damage (55 hits with both a charm and a family power in the clean run against 0 then). The check is unchanged.

### Public deployment

- Implementation commit **aaebddf** (`aaebddf9a952407d91549b7507b076f932f3095a`) on main, base 5bb6c67.
- GitHub Actions "pages build and deployment" run 50660283000 for aaebddf: completed, **success**. Deployment 8708911023 (environment
  github-pages, sha aaebddf9a952...): queued 18:01:41Z, in progress 18:01:47Z, **success** 18:01:58Z (2026-12-20, UTC), URL
  `https://skuhm.github.io/Baird-Bash-Inc./`.
- The repository's index.html and personnel.js at aaebddf have the same git blob ids as the files tested here (`326cd63f...`,
  `a9b46f0a...`).
- Served bytes were not read: the public site is refused by this session's network policy (HTTP 403 at the proxy).
- The write-up commit that follows changes only this file.

## Remaining limitations

- **Public site and public broker not reachable from here.** This session's network policy refuses `skuhm.github.io` and `0.peerjs.com`
  (`CONNECT tunnel failed, response 403`). Served bytes and public multiplayer were not checked; the deployment is shown only by GitHub's
  own record. This is an environment limit, not a game finding.
- **No physical devices.** Every requirement that needs one stays open.
- **The nine owner decisions stay open** (`BBI-Audit-3-Decisions.md`); provisional settings and the retention policy are unchanged.
- **A forced close with nothing writable.** With no account and both device keys refused, a win or shards that live only on the page are
  lost if the page is closed anyway. The page says so in its result text and asks before leaving; a browser does not allow more.
- **Unacknowledged competitive credits are carried.** While the account never acknowledges a later revision, each of this device's
  unreconciled wins stays in `pvpU` and travels with every save (one short key per win). It leaves once acknowledged.
- **A3-09 and A3-10 rely on the new observation notes.** Older builds have no notes, so those two checks cannot run on them; their
  negative cases are inside the tests (the closed shop; the reconciliation of every health change).
- **A3-13 checks samples, not every step.** Two final samples per mode in Chromium, each fully compared; agreement between samples is
  shown by the rollback gate and the state checks, not by comparing every step.
- **Duel in Chromium depends on the build the pilot draws.** Its build-effect check needs a charm that changes hit damage;
  a run that draws only Mirror fails that one check (seen once this round). It passed in the batch and in the clean run.
- Comprehensive Testing 1 has not started.
