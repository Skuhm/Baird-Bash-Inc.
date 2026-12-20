# BBI Audit 2 · Fixes

## Validation review fixes (BBI-Audit-2-Validation-Review.md at 82fe021)

Implementation record for ChatGPT's independent review of `505b429` / `35a59dd` [BBI-Audit-2-Validation-Review.md](BBI-Audit-2-Validation-Review.md) (82 verified, 21 partial, 2 missing, 1 incorrect of 106; findings V1 to V5). Base `82fe021` (its `index.html` is `505b429`'s). Code commit: `89fde5b` (rebased onto `88d4272`, which added the Audit 3 documents; no file in common); this file's deployment line follows in the next commit. Not an independent audit. Evidence kinds, kept apart:

- **Simulated:** jsdom, the whole game in Node, on isolated device stores; the account is a stand-in reached through the same `claude.use` calls the game makes. Everything below is this kind unless it says otherwise.
- **Automated Chromium:** real Chromium processes (Chrome for Testing 131 headless shell) on one cloud computer; multi-player suites link them over real WebRTC through a local PeerServer with relays off. Loopback networking only.
- **Assisted:** a test aid named in the row (storage refusal, fault hooks, the stand-in account, seeded Duel gold and burn, the Co-op medic).
- **Public deployment:** GitHub's own deployment record. The served page could not be read here (the proxy refuses skuhm.github.io).
- **Physical device:** none.

### Reproduced first, on 35a59dd

Every finding was reproduced on `git show 35a59dd:index.html` (byte-identical to `505b429`'s) before the change, with the audit's own snippets where it gave them. The checks are permanent and read the stored values themselves.

| Item | On 35a59dd | Root cause |
|---|---|---|
| V1 two wins counted as one | The audit's snippet: `[1, [], true, true]` after each of two reloads, the account's own copy 1 (both ids remembered, one win counted). In the sweep (`tests/review-defects.cjs` V1): the audit's case, the 72-case sweep and the hung read all fail; only the no-account case passes. | `initSaves` applied this device's waiting wins to this device's copy before the account's copy was merged; the merge then took the larger count of two independent snapshots (1 and 1) and joined the ids, so the second win could never count again. |
| V2 Workshop "saved" for a change nothing holds | A purchase the account had not answered, a refund it refused, a refund behind a hung write, a purchase queued behind a hung write: `buyWork` returned true and `wkRefund` returned `ok` with no saving status; leaving did not ask; a reload before a held save brought the old state back. In Chromium, leaving after the purchase showed no question and the page left. 1 of 9 V2 checks pass on 35a59dd (offline play, which is right there too). | `saveMeta` returned success when a snapshot was only sent or queued; `buyWork`, `wkRefund` and `setStart` took that as saved, and the leave-page guard looked only at credits. |
| V3 idle recovery missed a writable profile | Account write hung, both device keys refused, the run's credits settled into the unheld revision: restoring only the profile key left them unsaved (the retry wrote the list, never the save); in Chromium the same. The retry also scheduled itself from inside its own run, so its pause lagged a step (tries at 3 s and 6 s, not 3 s and 9 s). | `volRetry` asked for a full save only for competitive credits; once credits had reached `WK_WAIT` nothing asked for one. `wkPendStore` re-entered `volRetry` while its timer was cleared. |
| V4 the Co-op sampler could read before a pending rollback | `tests/coop-sampler.cjs` (the audit's lab case, seed 1171, and a second seed): the old acceptance takes the record while the rollback to F - 2 is pending, and that record is the prediction (0.70 against the on-time 0.7656). | Test-side: the sampler checked only that steps past F + 4 were confirmed, not that the rollback they scheduled had run. |
| V5 test reliability | `BUILD` alone did not select the build in `validation-defects` (Z3 passed 3/3 on the old page when only `BUILD` named it); a missing migration fixture was skipped silently; the record's subtotals were wrong (it said Z1 6, Z5 3; the checks are Z1 5, Z5 2, Z2 4, Z3 2, Z4 2 and one page-error check); the 10,001-run loop exhausted the heap; on an old build `save-guard-browser` crashed when the departing page destroyed its context. | Harness defects. |

**Found in this round's own attack (beyond V1), and fixed:** the same independent-snapshot loss for shards. A page where this device refused its copy while the account took run X, then a page whose account read failed while this device could write its copy and played run Y, then a page that read the account: **26 shards and one run kept, one run lost** (it should be 36 shards, 2 runs, 2 wins: run Y gets no second first-room bonus). On 35a59dd the two R loss checks fail (the third R check, an account with no user id, passes there too).

### Changes

- **V1:** with an account, this device's waiting wins are applied only after the account's copy is merged (`acctLoad`), or after a read that failed. At that merge (`pfPvpMergeAcct`) the wins still on this device's list that this copy has counted are taken out of this copy's count before the larger count is chosen, and every one the account's copy has not counted is added back on top; wins neither copy counted are then applied once. The larger-count rule for independent snapshots is unchanged and totals are never added. With an account set up, a win leaves the list only once a revision made after the account's copy was merged is held (`pfPvpPrune`).
- **V2:** a revision that was only sent or queued is unheld (`SAVE.must`) until this device stores it or the account acknowledges it. While one is unheld, leaving the page asks, the status line says "not saved yet", a **Save now** button is offered, and the retry writes it again. A purchase or refund nothing holds yet says "Saving: not stored yet, so keep this page open"; it says "Saved." once held, and "Not saved yet: the save was refused and is being tried again" after a refusal. `wkRefund` answers `pending` instead of `ok` until held; `buyWork.saved` tells the same for a purchase. Prices, refund rules and unlocks are unchanged. Offline play without an account is held at once, as before.
- **V3:** the retry also runs while a revision is unheld and then writes the whole save, so this device's copy holds it once writable, whatever the account's single write in flight does; it never schedules itself from inside its own run (one timer, pause 3, 6, 12 ... 30 s).
- **Own attack:** an account that exists but whose copy could not be read keeps the page's credits waiting on this device's list instead of settling them into this copy (`SAVE.hold` stays on), reads the account again with a growing pause (5 s up to 60 s), and settles them once its copy is merged, on that page or a later one. The Workshop (purchases, refunds, the starting selection) waits for the account's copy too, with a message, because a change made on this copy alone would be lost the same way. An account that is not there at all (no user, no database, no id) is not a failure: this device's copy is the save, as without an account.
- **V4 (test only, no game change):** `tests/sample-gate.cjs`. Each page reads its record in one call, between screen frames, only when every input through F + 4 is known, no rollback is pending and no replay is under way. The hook keeps, for every simulation of F, the inputs each seat used for F - 4 .. F - 1, and the sample compares them with the received ones. Each sample also keeps the next confirmed state check (the game's own fingerprint of the whole state at the next multiple of 120 steps, compared across pages) and a reread 64 steps later. `tests/modes-browser.cjs` uses it in every multi-browser mode.
- **V5 (tests):** `tests/save-kit.cjs` selects the build from the first path argument, else `BUILD`, else the repository's `index.html`, prints the file and its SHA-256, and is shared by `validation-defects` and `review-defects`; `save-guard-browser` selects and prints the same way. A missing d6fdd2b fixture is a failed check naming the command that makes it (`SKIP_OLD=1` leaves it out on purpose). Subtotals are printed. The 10,001 runs go in batches of 250 with a pause between them (store, game and assertions unchanged). `save-guard-browser` waits for the leave-page question or for about:blank instead of a fixed time, and reports a read on a departed page instead of crashing.

### Tests added and changed

- New: `tests/review-defects.cjs` (V1, V2, V3 and R, simulated), `tests/coop-sampler.cjs` (V4 lab), `tests/sample-gate.cjs` (the shared sampler), `tests/save-kit.cjs` (build selection and the save-check page). `tests/save-guard-browser.cjs` gains the V2 and V3 Chromium checks (a stand-in account whose writes hang, from an init script).
- `tests/modes-browser.cjs`: the sampler above in every multi-browser mode, and a new check per mode that every sample was final (the same 64 steps later), was played with the inputs received, and the next state check agreed on every browser.
- `tests/recovery-sweep.cjs` H: the test now acknowledges every write the page sends (it used to acknowledge only the last one sent). Since writes go one at a time and a save made meanwhile goes when the write in flight answers, the newest snapshot is sent after that answer; the assertions (credits held once, the question stops once acknowledged) are unchanged.
- `tests/validation-defects.cjs`: the V5 harness changes above; no assertion changed.

### The two archived Co-op traces

`tests/evidence/coop-trace-2026-12-20/` is unchanged. The lab shows the sampler race is a possible explanation: in both archived samples the differing page's last simulation of the step ran on a guess, the trace was read just after the sample (likely in the same gap between screen frames, so before a pending replay would have rewritten the record), and the next state check agreed with every later sample. That fits a record read before its rollback, but those traces did not record a pending rollback, so it is **not proven** for them. What the corrected sampler shows going forward is below.

### Commands and results

Commands (repository root; `NODE_PATH` with jsdom 26.1, three 0.128.0, peer and peerjs 1.5.5; the browser suites also need `CHROMIUM_PATH` for Chrome for Testing 131 and Playwright 1.49.1). Each save check prints `BUILD <file> sha256 <hash>` first.

```
node tests/review-defects.cjs [index.html]        # V1, V2, V3 and R, 23 checks (BUILD= also selects; SECTIONS=V1,R runs some)
node tests/coop-sampler.cjs                       # V4 lab negative control, 8 checks (BUILD= selects)
node tests/validation-defects.cjs [index.html]    # Z1 to Z5, 16 checks; needs git show d6fdd2b:index.html > /tmp/old-d6f.html (or OLD_BUILD=)
node tests/save-guard-browser.cjs [index.html]    # Z2, V2 and V3 in Chromium, 6 checks
node tests/recovery-sweep.cjs ; node tests/lifecycle-sweep.cjs ; node tests/map-progression.cjs
node --test *.test.cjs                            # module tests
node tests/<suite>.cjs                            # every other jsdom suite, one by one
node tests/modes-browser.cjs                      # every mode; MODES=coop OUT=dir for one traced mode
ROUNDS=2 node tests/rejoin-browser.cjs ; node tests/duel-browser.cjs ; node tests/webrtc-diag.cjs ; node tests/workshop.cjs
node tests/three-fallback.cjs ; node tests/progression.cjs ; node tests/duos.cjs ; node tests/online.cjs
```

**Negative controls on `35a59dd` (simulated unless marked):** `review-defects /tmp/old-35a.html`: **5 of 23** (V1 1 of 4: only the no-account case; V2 1 of 9: only offline play; V3 1 of 6: only the synchronously throwing account, where 35a59dd already kept the credits; R 1 of 3: only the no-id account; and the page-error check). `coop-sampler`: the old acceptance takes the prediction while the rollback is pending on both seeds (built into the test). **Automated Chromium**, `save-guard-browser /tmp/old-35a.html`: 4 of 6 (both V2 and V3 browser checks fail: no question and the page left after the purchase; the profile key coming back saved nothing). `save-guard-browser /tmp/old-d6f.html`: 1 of 6, every check a clean failure (no crash). `validation-defects` with `BUILD=/tmp/old-d6f.html SECTIONS=Z3`: both Z3 checks fail, so `BUILD` alone now selects the old page.

**Simulated, this build (index.html SHA-256 `348add9b39017724db878868e9cb35179e1b788bd071ad3a31bf11a72564784c`):** `review-defects` **23 of 23** (V1 4, V2 9, V3 6, R 3, no page errors). `coop-sampler` **8 of 8**. `validation-defects` **16 of 16** (Z1 5, Z5 2, Z2 4, Z3 2, Z4 2, no page errors; d6fdd2b fixture present and printed). Full jsdom regression: **63 suites, all pass**, including `recovery-sweep` 19 of 19, `lifecycle-sweep` 87 of 87, `map-progression`, `recovery-defects` 11 of 11, `recovery-combat` 13 of 13, `piece-activation` 53 of 53, `followup-defects` 26 of 26, `reaudit-defects` 29 of 29, `rival-effects` and `rival-sweep` (119), `coop-rejoin` 29, `matches` (both modes), `stops`, `personnel`. Module tests **163 of 163**. Z4 is unchanged: 14,873 / 14,891 / 184,105 / 184,124 characters at 600 / 601 / 10,000 / 10,001 runs.

**Automated Chromium, this build:**

| Suite | Result | Test aids |
|---|---|---|
| save-guard-browser | **6 of 6**: Z2 3, V2 1, V3 1, no page errors | storage refusal by an init script; a stand-in account whose writes hang (V2, V3); clicks for user activation |
| workshop | **86 of 86** | stand-in account |
| modes-browser, every mode, first run | 41 of 43: every sample agreed on every browser in every mode; the two failures were the new per-mode check in 3-way and Teams, which compared state checks of different runs (in a campaign match each page plays its own run); fixed in the test | Co-op medic |
| modes-browser, every mode, after that test fix | **43 of 43**: Co-op 10, 3-way 7, Arena 7, Possession 6, PvPvE 6, Teams 7; every sample final 64 steps later, played with the inputs received, and the same run's state check equal on every page that has it | Co-op medic |
| modes-browser `MODES=coop`, three traced runs | **10 of 10 each**; 7 samples each, all agree, all final, inputs as received, state checks equal; no differ file | Co-op medic |
| duel-browser | **ALL OK**, 02.32's carried burn as before | 200 run gold seeded into the host's run; the burn placed by the test |
| rejoin-browser, two rounds | first run **33 of 34**; reruns 34 of 34 and 34 of 34. In the failing run the friend had not chosen an inspiration before the 12-second cut, so the build read empty both before and after (the check needs a chosen build to compare); nothing was lost. Kept as an intermittent test-timing observation | none beyond the scripted cuts |
| webrtc-diag | unchanged: a normal network connects; loopback only offers no ICE candidates, so no direct link | network shaping by the test |
| three-fallback, progression, duos, online | pass | blocked CDN for three-fallback |

**Public deployment:** GitHub's record for `89fde5b`: the "pages build and deployment" run (50622317389) completed with success, and its `github-pages` deployment (id 8704095667) reached state success at 12:01:37 UTC on Dec 20 for https://skuhm.github.io/Baird-Bash-Inc./. `index.html` at `89fde5b` has SHA-256 `348add9b39017724db878868e9cb35179e1b788bd071ad3a31bf11a72564784c`, the build every result above ran on. The served bytes were not read here (the proxy refuses skuhm.github.io), so the served build's identity rests on GitHub's record only. This line was added in the next commit, which changes only this file.

### Remaining limitations

- **Real account:** not tested (none in this environment); nothing here certifies the runtime's ordering, its error behaviour or its contract text.
- **Order across pages:** a write left hanging by a closed page could land after a newer page's write (the runtime promises nothing about it). The newer page writes its whole save again at its next save, and credits stay on this device's list until a revision holding them is held, but a stale write landing late on the account is not detected.
- **An account that cannot be read:** credits wait on this device and the Workshop waits until the account's copy loads; if this device cannot write its list either, closing the page asks, and a forced close then loses them. Other profile changes made on such a page (outside credits) still go to this device's copy and join the account's copy by the existing larger-count rule.
- **Forced close:** nothing survives a forced close while nothing anywhere can be written; browsers ask before leaving only a page the person has used.
- **Storage:** about 18 characters per finished run and 9 per counted match, unbounded; retention stays an owner decision.
- **Owner decisions:** none of the nine answered; provisional settings unchanged (Unrestricted 6, Earn on Hit 6, 90-second checkpoints).
- **Device gate:** 17.04, 17.06, 17.08, 17.10, 17.11, 17.22, real internet and relay fallback, drift, phone layout, touch and camera recovery.
- **Co-op sample:** the two archived samples stay not proven (the sampler race fits them, but they recorded no pending rollback). With the corrected sampler, four Co-op runs on the final build this round (one inside the full modes suite, three traced): 28 samples, all agree, all final 64 steps later, played with the inputs received, and the next state check equal on both browsers; every other multi-browser mode the same. No discrepancy survived confirmed rollback completion, so nothing was escalated to game code.
- **Not done:** comprehensive Testing 1 (not started, as asked).

## Validation fixes (BBI-Audit-2-Validation.md at 8fea85b)

*Superseded where it differs by the validation review section above. Its subtotals were wrong: the 16 checks are Z1 5, Z5 2, Z2 4, Z3 2, Z4 2 and one page-error check.*

Implementation record for ChatGPT's independent validation of `d6fdd2b` [BBI-Audit-2-Validation.md](BBI-Audit-2-Validation.md) (83 verified, 20 partial, 2 missing, 1 incorrect of 106; findings Z1 to Z4). Base `8fea85b` (its `index.html` is `d6fdd2b`'s). Code commit: `505b429`; this file's deployment line follows in the next commit. Not an independent audit. Evidence kinds, kept apart:

- **Simulated:** jsdom, the whole game in Node, on isolated device stores; an account is a stand-in object reached through the same `claude.use` calls the game makes. Everything below is this kind unless it says otherwise.
- **Automated Chromium:** real Chromium processes (Chrome for Testing 131 headless shell, software WebGL) on one cloud computer; multi-player suites link them over real WebRTC through a local PeerServer with relays off. This computer offers loopback networking only.
- **Assisted:** a test aid named in the row. This round: storage refusal (Storage.setItem made to throw for named keys) and fault hooks in every Z test; the account is always a stand-in; Duel's seeded shop gold and placed burn; the Co-op medic.
- **Public deployment:** GitHub's own deployment record for the pushed commit. This computer cannot open the public site (the proxy refuses skuhm.github.io), so the served page's bytes were not read here.
- **Physical device:** none.

### Reproduced first, on d6fdd2b

Every finding was reproduced on `git show d6fdd2b:index.html` before the change. The checks are permanent (`tests/validation-defects.cjs`, `tests/save-guard-browser.cjs`) and read the stored rewards themselves, never only whether a key reads as settled.

| Item | On d6fdd2b | Root cause |
|---|---|---|
| Z1 guest credits lost behind the result | The audit's recipe, a blank profile per seat: seat 0 kept the Steam recipe and Twin Lessons blueprint; seats 1, 2 and 3 ended with **1 win and neither award**, nothing left waiting. The sweep around it (every seat, the next page's first 1 to 3 writes refused, the result as stored or first, the next page on the title screen, as another seat or in a new solo run): **27 of 72 cases** lost credits. The wider sweep (two runs in a row, stacked reloads, competing runs on one list, a partly available account): **9 cases** lost them. | `wkRunOpen` filtered the device's waiting credits by **today's** seat. After a reload a phone is seat 0, so a guest's waiting recipe and blueprint did not count as open, the result settled first and closed the run, and on the next load the closed run made their keys read as settled, so they were dropped. |
| Z2 no close protection, no account | The save and the device's list refused: the boss, its record and the result waited in the run marked unsaved, `SAVE.vol` was true, yet a cancelable `beforeunload` was not prevented. In **real Chromium**, after a click on the page, leaving showed **no question and the page left**; the credits were gone. Nothing retried when storage came back while the page sat idle. | The leave-page handler looked only at the two waiting lists (`WK_WAIT`, `WK_PEND`), which stay empty without an account; the run's own confirmed unsaved credits were not counted. `wkHeld` also cleared `SAVE.vol` whenever the two lists were empty. Nothing retried without an account. |
| Z3 an older account snapshot on top | The device's profile refused; a boss and a result each saved; the stand-in store answered the newest write first: **two writes were open at once**, and the account ended at **0 wins** (the newest snapshot had 1). With a write that never answers, d6fdd2b kept sending writes behind it (3). | Every save started a whole-document account write at once, however many were in flight. |
| Z4 an extra key per finished run | **27 to 28 characters per finished run** once the 600-key list was full (49 at the 601st): the result fingerprint and closing mark (18) plus the result's own key (in `sk` while among the newest 600, then a 9-character fingerprint in `skH`). 600 result keys sat in `sk` after 10,001 runs. | `wkSettleAll` added each settled key after the settle function ran, so the result's key went in after `wkCloseRun` had folded the run's keys away. |

### Changes

- **Z1:** the seat filter in `wkRunOpen` now applies to the live run only. A credit on the device's waiting list was this device's own when it was put there (whatever seat it had), so it keeps the run open until it settles, on the title screen, as another seat, or in a later run.
- **Z2:** the leave-page question now covers every credit that the device's list should hold (`wkPendList`: the waiting lists and the run's confirmed unsaved credits), and competitive wins whose own list could not be written. `SAVE.vol` clears only when that list is empty. While anything is unsaved the page retries by itself (`volRetry`: after 3 seconds, then doubling to 30), so storage that comes back while the player is idle saves the credits once, and the question stops when they are held. No promise is possible after a forced close with nothing writable, and a browser can hold back the question (it asks only on a page the person has used).
- **Z3:** what the account adapter guarantees. The game's account is the claude.ai artifact runtime's `db` capability (`claude.use("db")`, `doc.set`). Its own published guidance (runtime contract 0.2.111, `db`) says that `set` replaces the whole document and to make "One write at a time per doc"; it promises nothing about the order in which overlapping writes commit. So the game now treats them as unordered and makes one account write at a time (`acctWrite`, `acctNext`): a save made while a write is in flight goes, as the newest snapshot, when that write answers, whether acknowledged or refused; a refused write with nothing behind it is retried with backoff; a write that never answers holds later account writes back on that page, its credits stay on the device's list, and the next page settles them onto the account's copy. No real account was available here; the check uses a stand-in whose store commits a write only when the test answers it, newest first whenever two could be open, and a fresh device that reads only the account.
- **Z4:** a closed run's keys are no longer added to the settled-key list (`wkSettleAll`), so nothing of the result remains after closing beyond its fingerprint and closing mark. The stale "newest 10,000" comment is corrected, and the recovery section's two different per-run figures are corrected below it (27 as built in d6fdd2b, 18 now). Retention policy is unchanged (owner decision).

Measured on the serialized save (characters), a room payout and a result per run, fixed-width run ids:

| Finished runs | Save | endH | sk | skH | Growth per run |
|---|---|---|---|---|---|
| 600 | 14,873 | 10,800 | 2 | 0 | |
| 601 | 14,891 | 10,818 | 2 | 0 | 18 |
| 10,000 | 184,105 | 180,000 | 2 | 0 | 18 (average from 601) |
| 10,001 | 184,124 | 180,018 | 2 | 0 | 19 (a counter gained a digit) |
| d6fdd2b at 601 / 10,001 | 28,721 / 286,740 | 10,818 / 180,018 | 13,801 | 9 / 84,609 | 49 / 28 |

### Tests made stricter (no closed-key readings)

- `tests/map-progression.cjs`: "settled" is now what the page actually settled (`WK_DONE`, marked once a write succeeds) with nothing left waiting on the device, beside the shard formula. In d6fdd2b it asked `wkHas`, which also reads true for a credit lost to Z1.
- `tests/lifecycle-sweep.cjs`: a closed run's keys read as unknown, never as settled; a closed state must hold every payout's shards and the defeat record.
- `tests/workshop.cjs` (Chromium): the check that a purchase and a run land in both copies at the same revision now reads the account copy 200 ms after the purchase, because the account write now waits for the one before it; the assertion itself is unchanged.
- New: `tests/validation-defects.cjs` (simulated, 16 checks) and `tests/save-guard-browser.cjs` (Chromium, 4 checks); both take `BUILD=` to run an older build as a negative control.
- `tests/recovery-sweep.cjs` C and D, rewritten for one account write at a time: D now requires that only one write is ever open and that credits wait until a write holding them is acknowledged; C counts the account writes a run makes and hangs from each in turn.

### The adversarial sweep (requirement 5)

`tests/validation-defects.cjs` section Z5, every seat: two runs in a row as the same guest, both refused, then three stacked reloads each refusing its first write; both runs' credits and results interleaved on one list, results first, with the first 1 or 2 writes refused; a partly available account (the device's save refused, the account refusing two writes); and a guest's waiting list written by d6fdd2b itself, loaded here. Z1's own sweep covers every seat, 1 to 3 refused writes, reordered lists, the title screen, a changed seat and a new run; Z2 covers no account with storage restored at once and after a failed retry, a throwing account and a refusing one; Z3 covers reversed commits and a hanging write. Each fails on d6fdd2b and passes here. No new defect was found beyond Z1 to Z4.

### Commands and results

Commands (from the repository root; `NODE_PATH` points at jsdom, peer and peerjs 1.5.5; the browser suites also need `CHROMIUM_PATH` for Chrome for Testing and Playwright 1.49.1):

```
node tests/validation-defects.cjs                 # Z1 to Z5, 16 checks (BUILD=/path/to/index.html runs another build)
node tests/save-guard-browser.cjs                 # Z2 in Chromium, 4 checks (BUILD= as above)
node tests/recovery-sweep.cjs                     # 19 checks
node tests/lifecycle-sweep.cjs                    # 87 checks, about 25 minutes
node tests/<suite>.cjs                            # the other jsdom suites, one by one
node --test *.test.cjs                            # module tests
node tests/modes-browser.cjs                      # every mode, 2 to 4 Chromium pages; MODES=coop OUT=dir for one traced mode
ROUNDS=2 node tests/rejoin-browser.cjs            # co-op rejoin, two rounds
node tests/duel-browser.cjs ; node tests/webrtc-diag.cjs ; node tests/workshop.cjs
node tests/three-fallback.cjs ; node tests/progression.cjs ; node tests/duos.cjs ; node tests/online.cjs
```

**Negative controls (simulated unless marked), on `d6fdd2b`:** `validation-defects` with `BUILD=/tmp/old-d6f.html`: Z1 2 of 6 (seats 1 to 3 lose both awards; the sweep 27 of 72 cases, Z5 9 cases and the old guest list), Z2 no-account cases fail (no question, `vol` stays true, the live boss, record and result lost), Z3 fails (two writes open, the older snapshot wins at 0 wins; 3 writes sent behind a hung one), Z4 fails (600 result keys left in `sk`, 49 characters at the 601st run). **Automated Chromium:** `save-guard-browser` on `d6fdd2b`: no question and the page left.

**Simulated, this build:** `validation-defects` 16 of 16 (Z1 6, Z5 3, Z2 4, Z3 2, Z4 2, no page errors). Full jsdom regression, 61 suites, all pass, including `recovery-sweep` 19 of 19, `recovery-defects` 11 of 11, `recovery-combat` 13 of 13, `piece-activation` 53 of 53, `followup-defects` 26 of 26, `reaudit-defects` 29 of 29, `rival-effects` and `rival-sweep` (119 pieces), `node-content` 11 of 11, `rival-paths` 9 of 9, `coop-rejoin` 29, `map-progression`, `stops`, `personnel`, `matches` (both modes). `lifecycle-sweep` 87 of 87 (12 notes). Module tests: 12 files, 163 tests, 0 failures.

**Automated Chromium, this build** (Chrome for Testing 131 headless shell, loopback networking, local PeerServer, relays off):

| Suite | Result | Test aids |
|---|---|---|
| save-guard-browser | 4 of 4 | storage refusal by an init script, lifted by the test; clicks for user activation |
| modes-browser, every mode | 39 of 39: Co-op 9, 3-way 6, Arena 7, Possession 6, PvPvE 5, **Teams 6** (the run interrupted last round) | Co-op medic |
| duel-browser | ALL OK, 35 checks, 02.32's carried burn ticks at home no more than it had left, the same on both pages | 200 run gold seeded into the host's run on both pages (the owner's choice, so earning it is not part of this check); the burn placed by the test |
| rejoin-browser, two rounds | 34 of 34 (reload, 12-second and 9-second cuts, a repeated purchase) | none beyond the scripted cuts |
| webrtc-diag | normal network connects with and without hidden .local names; loopback-only: both pages reach the broker, no ICE candidates, no direct link, even with loopback allowed | network shaping by the test |
| Co-op traced, 3 more runs | two runs: 8 samples each, all agree; one run: **2 of 8 samples differ**, both traced (see the Co-op sample below) | Co-op medic |
| workshop | 86 of 86 after one check was changed to read the account copy 200 ms later (writes now go one at a time); before that change the batch run failed that check, 84 of 85 | stand-in account |
| three-fallback, progression, duos, online | pass | blocked CDN for three-fallback |

**Public deployment:** GitHub's record for `505b429` (the commit with every change above): the "pages build and deployment" run (50595469605) completed with success, and its `github-pages` deployment (id 8700722149) reached state success at 07:17:10 UTC on Dec 20 for https://skuhm.github.io/Baird-Bash-Inc./. `index.html` at `505b429` has SHA-256 prefix `63517938ede41f94`. The served bytes were not read here (the proxy refuses skuhm.github.io), so the served build's identity rests on GitHub's record only. This line was added in the next commit, which changes only this file.

### Remaining limitations

- **Z3 with a real account:** not tested (no account in this environment). The order of writes across pages is not promised either: a write left hanging by a closed page could land after a newer page's write; the newer page writes its whole save again at its next save.
- **Z2:** nothing survives a forced close while nothing anywhere can be written; browsers ask before leaving only a page the person has used, and policy can suppress the question.
- **Storage:** about 18 characters per finished run and 9 per counted match, without limit; the retention options in the recovery section stay with the owner.
- **Owner decisions:** none of the nine answered; provisional settings unchanged (Unrestricted 6, Earn on Hit 6, 90-second checkpoints).
- **Device gate:** 17.04, 17.06, 17.08, 17.10, 17.11, 17.22, real internet and relay fallback, drift, phone layout, touch and camera recovery.
- **Co-op sample:** **still unproven, and now caught in a trace.** Four Co-op runs in automated Chromium this round (one inside the full modes suite, three traced on their own): 31 samples, 29 agree. In the third traced run two of eight samples differ, each by about one step's movement in one hero's position (step 956: the guest's hero at x -0.9, z 9.8 on the host's page and x -0.8, z 9.7 on the guest's; step 2628: the host's hero at x 4.3 on the host's page and 4.4 on the guest's). The traces are kept in `tests/evidence/coop-trace-2026-12-20/` (both differ files, the run's record and its log). What they show: in both, the differing hero is the other player's, seen from the page whose last simulation of that step ran on a guess of that player's input (the host's page simulated step 956 once, before the guest's inputs for steps 954 and 955 had arrived; the guest's page simulated step 2628 twice, both times before the host's inputs for 2626 and 2627 had arrived). No rollback re-ran either step after the real inputs came (any rollback reaching back to those steps re-runs the record, and none did), so the game judged its guesses right. The guest's page ran 24 to 26 steps ahead of the host's in both. The game's own state check (a hash of the game state every 120 steps) stayed clean at the next check, 4 and 12 steps later, and every later sample agreed, so the difference was gone within those steps. In other samples a final simulation on a guess agreed (1 in the first traced run, 3 in the full suite), so a guess alone does not cause it. What is left: state outside the rollback save, or code in a step that does not depend only on the saved state and the inputs, gave the other player's hero a slightly different position that a wall or a position snap then erased before the state check; or a test-side artifact. The cause is not established, so the classification stays unproven. It is not a desync the game itself detected.
- **Intermittent observations kept open:** `stops` (one unexplained failure last round), the `personnel` impostor route, and `coop-rejoin`'s wait for the departure step (a timing change to the test).
- **Not done:** comprehensive Testing 1 (not started, as asked).


## Recovery fixes (BBI-Audit-2-Recovery.md at 75b19cd)

*A record of that round. Where the validation section above changes it (account writes one at a time, guest credits after a reload, the leave-page question, storage per run), the validation section is current.*

Implementation record for ChatGPT's independent recovery audit [BBI-Audit-2-Recovery.md](BBI-Audit-2-Recovery.md) (79 verified, 20 partial, 2 missing, 5 incorrect of 106). Base `75b19cd`. Code commit: `505b429`; this file's deployment line follows in the next commit. Not an independent audit. Evidence is kept in five kinds, as before:

- **Simulated:** jsdom, the whole game in Node, on isolated device stores (no real profile or account; an account is a stand-in object reached through the same `claude.use` calls the game makes). Everything below is this kind unless it says otherwise.
- **Automated Chromium:** real Chromium processes (Chrome for Testing 131 headless shell, software WebGL) on one cloud computer; multi-player suites link them over real WebRTC through a local PeerServer with relays off.
- **Assisted:** a test aid named in the row (seeded gold, a test-placed status, the co-op medic). None of this round's new checks use one.
- **Public deployment:** GitHub's own deployment record for the pushed commit. This computer cannot open the public site (the proxy refuses skuhm.github.io), so the served HTML was not read.
- **Physical device:** none.

### Reproduced first, on 75b19cd

Every finding was reproduced on `git show 75b19cd:index.html` before any change, through the audit's own steps. These are now permanent checks; on `75b19cd` they fail as follows (the full output is in the negative-control runs listed under Commands):

| Item | On 75b19cd | Root cause |
|---|---|---|
| Y1 run result lost on a failed save | The results screen said win; after reloads with nothing delivered again: **0 wins, 0 runs, 0 shards** in memory and in the save, while the Personnel File held **1 run and the run's key**; the checkpoint was already gone. Delivering the result again after that counted a win (0 to 1). | The result was three separate writes, not one obligation: `endRun` removed the checkpoint first, the campaign counters were written by one `metaTry` (rolled back when the save failed) and the Personnel File's run record by another (kept). Nothing held the result once the write failed. |
| Y2 boss reward without its defeat record | After two reloads: **50 shards, the room and boss payout keys, no defeat record, no vault defeat**. The device's waiting list held `room` and `boss` but not the boss's `rk` record. | On a failed write, `wkFlush` marked every confirmed, unsaved event for the device's list. In a shared run the boss payout was confirmed a step before its defeat record, so the list (and later a save) held half an encounter. |
| Y3 reward lost to local refusal plus account rejection | The reward was applied (30 shards, defeat recorded) and **left the waiting list**; after the reload nothing was saved anywhere (0 shards, no save). | `saveMeta` returned true as soon as the account write *started*; the change was treated as saved and its credits left the list. The write was rejected later, and nothing durable held them. |
| Y4 Ground Wire and rival shock | A rival hero kept all **3** of the dashing hero's own shock stacks with and without Ground Wire; foes lost theirs. | `dashBegin` looked for the dasher's shock on `g.enemies` only. |
| Y5 one attacker's dash suppressing another's | Two attackers with equal dash counters: the second did **0** damage. The audit's sequence on a rival hero: seat 0 dash 1: 10; seat 2 dash 1: **0**; seat 2 dash 2: 10. The same on the Barrage Hall roll, the side-view dash, the platform zone's dash contact, Fire Trail's burn beat and (found in this round's audit, below) the Crucible's barrel kick. | Each "once per dash" mark was one number on the target, compared with the attacker's own `dashId`. Two attackers' counters can be equal. Fire's beat was one timer per target. |
| Y6 10,000-fingerprint limit | 10,001 counted runs: the oldest run's result delivered again counted (**10,001 to 10,002 wins**); 10,001 profile keys: the oldest competitive win counted again (**10,001 to 10,002**). | `END_H_MAX` and `H_MAX` capped every ledger at its newest 10,000 fingerprints. |

### Y1, Y2, Y3 and Y6: one settlement design

The four were one fault: a credit and the record that it was counted were not one durable, exactly-once obligation from the moment it was earned until a save that holds it is known to be stored. The design now:

1. **Every credit is an event**, in the same settlement as payouts: room and boss payouts, a defeat record, a clue, an encounter met, a spirit or impostor unmasked, the night custodian, an elevator or impostor reward, a discovery, a memo fragment, an Assignment milestone, a Mystery change (stored as absolute values, so applying it twice changes nothing), Overtime, and **the run's own result** (`re`), which carries the campaign counters and the Personnel File's run record together (`wkRunEnd`, `wkSettleRun`).
2. **One write per encounter.** An encounter's events are applied in one `metaTry` and saved together or not at all. Only a whole confirmed encounter is ever marked for the device's waiting list (`wkMarkWait`; an encounter with any unconfirmed event is left out of the list and out of every save, Y2).
3. **A started account write is not storage (Y3).** Each save has a sequence number. A revision is *held* when this device stored it or the account acknowledged it (`saveHeld`); a refused account write is retried by itself with backoff from 3 seconds (`saveRejected`). Every credit in a revision that is not held stays in memory and on the device's waiting list (`WK_WAIT`) until a held revision holds it, in whatever order the account answers.
4. **The run's result settles last.** The result waits while any other credit of the same run (for this player) is unsettled, in the run or on the device's waiting list, so a run is never recorded as finished with a payout still outside it (`wkRunOpen`; a result that waits is not a failure, and settles on the next pass once the rest has).
5. **The checkpoint goes only when the result is safe (Y1).** `endRun` no longer clears the checkpoint first; it clears it once the result is held, or stored on the device's waiting list, and never another run's checkpoint (`runEndClear`, `runEndCheck`).
6. **A finished run is closed (Y6).** When a run's result counts, its fingerprint joins `META.endH` (now uncapped) as before, and so does a closing mark of its own (the fingerprint of `'c:' + id`, `wkClosed`); nothing of a closed run is ever settled again (`wkHas` checks it). Its per-key records (Workshop payout keys, profile keys holding the run's id, its run record included, Secrets tally ids, Mystery grant keys) are then dropped with their fingerprints (`wkCloseRun`, and `forget` in `personnel.js`, `secrets.js`, `mystery.js`), so a finished run was meant to cost 18 characters in the save, not one entry per credit. *(Corrected in the validation round: as built in d6fdd2b it cost 27, because the result's own key was still added after closing (Z4); it costs 18 since.)* The closing mark is separate from the result's fingerprint because an older build could count a result while one of its payouts still waited on the device; such a run has no closing mark, keeps its per-key records, and its waiting payout still settles by its own key. Every other ledger is uncapped: no ledger forgets.
7. **Startup with an account** settles the waiting credits only after the account copy is merged (`SAVE.hold`, at most 10 seconds), and the account copy is never written over unless it was read (`SAVE.doc` is set only after a successful read).

Recovery needs no second delivery: on a reload the device's waiting list holds every credit not yet in a held save, the run's result included, and settles it once.

### Y4 and Y5

- **Y4:** `dashBegin` now notes the dasher's own shock on foes and on rival heroes (`pvpFoes()`), so Ground Wire takes it off a rival it dashes through and discharges it where the dash lands. Another hero's shock is never taken (ownership by `shockOwner`).
- **Y5:** every "once per dash" mark is now per attacker: `dashHas(e, key, pl)` and `dashMark(e, key, pl)` keep one dash id per attacker seat on the target. Used by the top-down Blade Dash (`bdId`) and shove (`shoveId`), Shadow Step's step (`stepId`), the Barrage Hall roll (`bh_rollStep`, which now also reaches rival heroes through `vsHit`, with `bdId`, `bhBump` and `shoveId`), the side-view dash (`fDash` in `updateSidePlayer` and `platDashFx`), and the Crucible's barrel kick. Fire Trail's burn beat is per owner (`e.fireT[seatBit(by)]`). Every other combat path was searched for the same pattern (a field on the target compared with an attacker's counter): it turned up only the paths listed, the barrel kick being the one the audit had not named. Melee swings resolve once per swing by the attacker's own flag (`hitDone`), and telegraphed attacks and traps keep their own set of targets per attack (`hitIds`).

### Y6: the architecture, and what still needs an owner decision

What is durable now: every ledger keeps every fingerprint, with no limit, and a finished run is two fingerprints (its result and its closing mark) whatever it earned. Exactly-once holds for every run, key, tally id and grant, however old (checked at 10,050 and past it, below). Loading an older save keeps everything it holds and adds fingerprints for anything it kept in full.

The one constraint that remains is size. A save grows by 18 characters for each finished run and 9 for each competitive match counted, plus one fingerprint per credit of a run that was abandoned and never finished (its keys cannot be folded into a result that never came). The account document's limit is 1 MiB; a player would need on the order of 58,000 finished runs (or 116,000 matches) to reach it. Options, none chosen:

| Option | Exactly-once | Cost |
|---|---|---|
| A. Keep it as built | Always | Grows about 18 bytes per finished run and 9 per match, without limit. |
| B. Time watermark: refuse any result older than a date, forget fingerprints before it | Always, if every replay older than the watermark is refused | A genuine credit that waited longer than the watermark (a device offline for months) is refused. |
| C. Compact filter (Bloom filter) for old fingerprints | Never counts twice | A small, tunable chance of refusing a genuine new credit. |
| D. Account-side ledger (a server keeps the counted ids) | Always | Needs a server or account-side check the game does not have. |
| E. Serial run ids with a watermark (ids issued in order, everything below the lowest open id is counted) | Always | Changes run identity; old ids need a migration. |

The cross-device merge rule (the larger count wins for each counter) is unchanged and is a documented policy, not part of this finding.

### Lifecycle and adversarial sweeps (no separate breaker pass)

New `tests/recovery-sweep.cjs` attacks the design across the whole lifecycle rather than the counterexamples. Its unit is a scripted solo run that makes one credit of every kind through its own entry point (a room payout, a boss payout with its record, a clue, an encounter, a discovery, a memo, a milestone, a Mystery change, Overtime) and then the run's result: 11 writes.

| Section | What it does |
|---|---|
| A crash | Each of the 11 write points failing, and every write after it, then the page closes; the next page (or the one after, when its own first write fails too) must hold exactly the clean result, with nothing delivered again. |
| B account rejection | This device refusing every save write (its waiting list still writable) and the account rejecting from each write on; the next pages (account merged first, then the waiting credits) hold exactly the clean result, once. |
| C interrupted | The account write never answers and the page closes; the next page settles everything from the device's list onto the account's last copy, exactly once. |
| D overlapping writes | Two account writes in flight, acknowledged out of order and refused out of order; the retry by itself; a credit leaves the list only when a revision holding it is acknowledged. |
| E duplicates and replays | Every credit made twice, the result delivered three times, a finished run's stale waiting list delivered again, an abandoned run's credits after reloads. |
| F legacy | A waiting list and save written by `75b19cd` itself; a run whose result an older build counted while one of its payouts still waited on the device; ledgers past the old cap (10,050 runs, competitive wins, milestones) saved and reloaded, every one delivered again. |
| G shared partial confirmation | A shared run's encounters confirmed at every step from 6 to 14, with the 1st, 2nd or 3rd write failing: never part of an encounter on the device or in a save after the reload. |
| H nothing writable | This device refusing the save and the waiting list, the account refusing, then accepting on its own retry. |
| I closed runs | After a run's result counted: a credit named after that run made again, another credit made twice, the run's old checkpoint coming back. |
| J result order on the next page | Everything waiting on the device (every write refused on the first page); the next page's own first 1 to 4 writes fail while it settles the list, with the run's result as stored and moved to the front. |

`tests/lifecycle-sweep.cjs` (the earlier round's sweep: crashes after each of 9 writes, refusals, stacked refusals, waiting wins at 32, 33, 400, 401, 402 and 483, migration from `0b4b95c` and `24a696c` saves, fingerprint limits, retention and resume) still runs in full. Two of its readings were updated for the new design and say so in the file: a finished run's settled keys count as settled once the run is closed (they are folded into its fingerprint; the shard consistency check still guards them), and F now requires that nothing is forgotten past 10,000 (before, it required exactly the oldest to be forgotten).

### What this round's own audit found (all fixed)

Found by the sweeps and by reviewing the implementation as an auditor trying to break each claim:

1. **A shared run's failed credits were dropped at the next run.** When a run ended, credits whose write had failed were carried into the next run only in solo play; in a shared run they were dropped. Now every failed credit is carried (`applyMeta`).
2. **An account copy that timed out on reading could be overwritten.** `SAVE.doc` was set before the read finished, so after a 10-second timeout the next save wrote this device's copy over the account's, which could hold progress this device lacked. The account is now written only after it was read.
3. **Waiting credits settled before the account merge.** On a page with an account, settling the device's waiting list first made this device's copy look newer, and the merge could keep one copy's credits and lose the other's. They now settle after the merge (point 7 above).
4. **Competitive wins left the waiting list on a started save.** `pfPvpPrune` ran inside `saveMeta`; it now prunes only keys held by a held revision.
5. **Credits made after a run's result counted.** Once runs are closed, a credit named after the finished run itself (its Overtime, a meeting in it) made again would have counted twice, because the run's own records were folded into its fingerprint; it now counts nothing. Any other credit made after the run ended gets a fixed scope, so making it twice counts once (it used a time-based scope). Sweep I; on the build before this fix the Overtime count went from 1 to 3.
6. **A finished run's leftover checkpoint could be resumed.** If removing the checkpoint never happened, the title offered the finished run again. `runLoad` now refuses a checkpoint whose run is counted. Sweep I; before the fix it was offered and resumed.
7. **Nothing writable on this device and the account refusing.** The credit stayed in memory and was retried, but closing the page lost it silently; so did a competitive win whose own waiting list could not be written. The game now records that credits are held only on this page (`SAVE.vol`, `SAVE.pvpVol`), and closing the page then asks first (the browser's own "leave this page?" question) until a write holding them is acknowledged. Sweep H; before the fix the page closed without asking.
8. **The Crucible's barrel kick** had the same shared mark as Y5 (`pr.data.kick === pl.dashId`): a second hero with the same dash count could not kick a barrel the first had kicked. Now per attacker; checked in `tests/recovery-combat.cjs`.
9. **A saved run result could close its run ahead of a credit that failed on the next page.** When the next page settled the device's waiting list and one write failed, the loop went on to the run's result, which closed the run; the failed credit was then treated as settled and lost (in sweep J and in the earlier round's sweep C: 20 or 30 of 50 shards, or the boss record missing). The result now waits on the waiting list too, for every other credit of its run (point 4).
10. **A legacy run's waiting payout would have been dropped.** With only the result's fingerprint marking a run as finished, a payout that an older build left waiting after counting the run's result (possible there) would have been treated as settled. The closing mark (point 6) fixes it; checked in sweep F (on the build without the mark the payout never landed: 0 shards).

**What still breaks, and is documented rather than changed:** if this device can write nothing at all and the account refuses every write, and the player closes the page anyway after the browser asks, the credits earned since cannot survive; no storage exists to hold them. A merge with a stale copy from another device can bring back a finished run's per-key records; they still protect nothing twice and only take space. A waiting list written by `75b19cd` that already holds half an encounter (the Y2 defect itself: a boss payout stored without its defeat record) cannot be made whole, because the missing record was never stored; this build settles what it holds.

### Build pieces: the 32 with no measurable effect (requirement 5)

New `tests/piece-activation.cjs` gives each of the 31 pieces (Ground Wire is the 32nd, in `tests/recovery-combat.cjs` for Y4) an activation scenario that reaches what it reacts to (its condition, stacking counter, kill, movement, defensive trigger or zone), through the game's own functions, with and without the piece, in a real PvPvE match lab. Where the piece can reach a rival hero (a hit's damage, a status, a mark, a dash, an echo), the same scenario runs on a rival hero standing where the foe stood and must do the same there; where it cannot (a boss, a guard bar, a kill; a rival hero is knocked out, never killed, and has no guard), the rival's result must be unchanged and the reason is printed. **53/53 on this build, and 53/53 on `75b19cd`:** those 31 pieces already worked; the earlier fixture's fixed sequence of two swings, a stomp and two shots never reached them. Ground Wire's rival gap (Y4) was the only defect among the 32. Balance is not judged.

### The Co-op sample (requirement 6): still unproven

The earlier round's one differing Co-op sample (one of seven samples in one of five runs) was printed cut at 400 characters, so only the first browser's record survives: it cannot be identified from that run. `tests/modes-browser.cjs` now keeps, for every sample, every simulation of the sampled step on each browser, whether every input up to that step was confirmed at that moment, the inputs every seat used for it and how far each seat is confirmed, and on any difference writes the whole trace and the differing fields to a file.

Five Co-op runs in automated Chromium with that tracing (four on their own, one inside the full modes suite): **37 samples, all agree** on both browsers, with the game's desync check clean. The samples crossed rollbacks: in the full modes run six of the eight sampled steps were simulated at least once before every input up to them was known, and six were simulated two to four times on one browser (run on a prediction, rolled back and run again); the final records still agreed. What is ruled out: a sample read from a predicted step (the hook records again on every re-simulation, and the sample is read only after every seat is confirmed four steps past it), and a divergence in hashed game state (the desync check compares a hash of the game state, all but a list of display-only fields, every 120 steps, and stayed clean). Not ruled out: state the desync hash skips, or a test-side artifact. It stays classified as unproven until the trace catches one.

### Partial and missing items (requirement 7)

Every remaining partial or missing row was reviewed again. Each waits on one of the nine owner decisions or on two physical devices: 03.28 and 03.32 provisional values, 03.33 decision 8, 10.07 to 10.09 decision 2 (10.08: a rescued employee has no defined seniority to carry; choosing one is design), 10.32 decision 3, 11.30, 17.12 and 17.13 decision 1, 12.11 decision 4, 14.16 decision 5, 15.17 and 17.07 decision 6, 16.14 and 16.15 decision 7, and 17.04, 17.06, 17.08, 17.10, 17.11 and 17.22 two devices. 07.41, 07.42, 07.43, 16.46 and 01.11 were the incorrect rows, addressed above.

### Commands and results

Node 22, jsdom 26.1, three 0.128.0, peer and peerjs 1.5.5; Chrome for Testing 131 headless shell and Playwright 1.49.1 for the browser checks. `NODE_PATH` set to them; `CHROMIUM_PATH` to the headless shell. Negative controls ran on `git show 75b19cd:index.html`, and the self-review checks also on this build with the self-review fixes taken out.

**Simulated (jsdom):**

- `node --test *.test.cjs`: 163/163 (includes the checks that `index.html` carries `campaign-map.js`, `personnel.js`, `secrets.js` and `mystery.js` exactly).
- `node tests/recovery-defects.cjs`: 11/11. On `75b19cd`: 2/11 (every finding's own case fails).
- `node tests/recovery-combat.cjs`: 13/13. On `75b19cd`: 5/13 (the controls and the ownership and discharge checks pass; every Y4 rival take and Y5 second-attacker check fails, the barrel kick included).
- `node tests/recovery-sweep.cjs`: 19/19. On `75b19cd`: 4/16 (sections C, D, H and I cannot run there, because they read state that build does not have, and count as failing; A, B, E, G, J and the ledger check fail; the two legacy F checks pass, as they should on the build that wrote that legacy). Self-review negative controls on this build with one fix taken out: without the leave-page record and the closed-run fixes, H and both I checks fail (14/17 at the time); without the result waiting on the waiting list, J fails (20 or 30 of 50 shards, or none); without the closing mark, the F legacy check fails (the waiting payout never lands).
- `node tests/piece-activation.cjs`: 53/53, and 53/53 on `75b19cd` (a coverage sweep: the pieces already worked).
- `node tests/lifecycle-sweep.cjs`: 87/87 (12 notes). Run before its two readings were updated, on the build of that moment, it failed exactly where expected: F's old "the oldest beyond 10,000 counts again" (the cap is gone) and, before the result-order fix, C's profile-save-only path (finding 9 above).
- Earlier rounds' checks still hold: `followup-defects` 26/26, `reaudit-defects` 29/29, `rival-paths` 9/9, `node-content` 11/11, `rival-effects` ALL OK (119 pieces), `rival-sweep` ALL OK (119).
- Every other jsdom suite passes on the final code: `rival-hits`, `coop-services` (68), `coop-services-online` (25), `group-online` (21), `group-modes` (108), `invasions` (64), `door-votes` (60), `door-votes-online` (19), `coop-bots`, `coop-workshop`, `coop-charms`, `coop-duos`, `pvp-settings` (28), `pvp-credit` (6), `batch3` (19), `batch4` (10), `run-resume`, `audit2-cases`, `secrets`, `revision`, `persistence`, `durable-rewards` (9), `durable-p09` (7), `profile-merge` (13), `risk`, `economy-p1` (5), `map-debt` (6), `personnel`, `mystery`, `arena`, `battle-equiv`, `services`, `service-counts`, `stops`, `rnd-limits`, `rnd-lounge`, `route-modes` (5), `map-progression`, `solo-smoke`, `map`, `nav`, `authority`, `result-sync`, `matches`, `matches` with `MODE=teams`, `coop-rejoin` (29), `duel-fallback`, `reconnect` (5), `possession`.
- One-off failures, each passing every rerun: `stops` once loaded a Crucible area for the Trial Halls mini boss after a Plunge stretch (0 failures in 9 reruns on this build and 6 on `75b19cd`; not explained); `personnel` "16.09/16.10 impostor", the known random-route flake that also fails now and then on earlier builds (3/3 reruns pass); `coop-rejoin` "carry on without the third hero" ran one step early on a loaded computer, before the step the friend leaves at (the check now waits for that step; 4/4 since).

**Automated Chromium:**

Stopped partway at the owner's request ("no more tests"); what ran is reported as it stood.

| Suite | Result | Notes |
|---|---|---|
| `three-fallback.cjs` | pass | CDN blocked, the site's copy of three.js used. |
| `workshop.cjs` | 85/85 | |
| `progression.cjs` | pass | |
| `duos.cjs` | pass | |
| `online.cjs` | pass | |
| `modes-browser.cjs` (all modes) | stopped in its Teams section; 34 checks reached, 34 passed | Co-op 9/9 (8 samples, all agree), 3-way 6/6, Arena 7/7, Possession 6/6, PvPvE 5/5, Teams 1 reached. |
| `modes-browser.cjs` `MODES=coop`, four earlier runs with tracing | 9/9 each | 29 samples, all agree. |
| `duel-browser.cjs`, `rejoin-browser.cjs`, `webrtc-diag.cjs` | not run this round | Last results are in the follow-up section below (Duel 35/35 assisted, rejoin 34/34, network diagnostic). The settlement changes touch the Duel's payout path and the rejoin's run state, so these are untested on this build in Chromium. |

**Public deployment:** GitHub's record for `6d65d52` (the commit with every change above): the "pages build and deployment" run (50582337972) completed with success, and its `github-pages` deployment (id 8699103887) reached state success at 04:46:16 UTC on Dec 20 for https://skuhm.github.io/Baird-Bash-Inc./. This line was added in the next commit, which changes only this file, so `index.html` is the same blob in both. The served page itself was not read (the proxy refuses skuhm.github.io).

**Physical device:** none. No public play, two-device play or human play is claimed.

### Remaining limitations

- **Owner decisions.** None of the nine was answered. Provisional settings are unchanged.
- **Y6 size.** Ledgers grow by about 18 characters per finished run (27 as built in d6fdd2b, see Z4 in the validation section) and 9 per counted match, without limit (options A to E above).
- **Nothing writable anywhere.** Credits earned while neither this device nor the account accepts a write survive only while the page stays open; the browser asks before closing.
- **Device gate.** Two-device cases, real internet and relay fallback, drift, phone layout, touch and camera recovery remain open.
- **Co-op sample.** Unproven; tracing in place.
- **Chromium coverage this round.** Duel, rejoin and the network diagnostic were not rerun on this build, and the modes suite stopped in its Teams section (owner's call to stop testing).
- **01.11.** Balance is not judged; whether a rival's knockout should count as a kill for Adrenaline is an owner question.
- **Not done:** comprehensive Testing 1 (not started, as asked).


## Follow-up fixes (BBI-Audit-2-Followup.md at 24a696c)

*A record of that round. Where the recovery section above changes it (the 10,000-fingerprint limit is gone; a finished run is closed), the recovery section is current.*

Implementation record for ChatGPT's independent follow-up audit [BBI-Audit-2-Followup.md](BBI-Audit-2-Followup.md) (79 verified, 22 partial, 2 missing, 3 incorrect of 106). Base `24a696c`. Code commit: `505b429`; this file's deployment line follows in the next commit. Not an independent audit. Evidence is kept in five kinds and never mixed:

- **Simulated:** jsdom, the whole game in Node, on isolated device stores. Everything below is this kind unless it says otherwise.
- **Automated Chromium:** real Chromium processes (Chrome for Testing 131 headless shell, software WebGL) on one cloud computer; multi-player suites link them over real WebRTC through a local PeerServer with relays off.
- **Assisted:** a test aid named in the row (seeded gold, a test-placed status). None of this round's new checks use one.
- **Public deployment:** GitHub's own deployment record for the pushed commit. This computer cannot open the public site (the proxy refuses skuhm.github.io), so the served HTML's hash was not read.
- **Physical device:** none.

### The three defects, and one design for all of them

Each starts from the audit's own counterexample, reproduced on `24a696c` before any change. New `tests/followup-defects.cjs` holds those counterexamples, their boundaries, reloads, merge orders and failure combinations: **26/26 on this build; 9/26 on `24a696c`** (17 fail, including all three counterexamples).

| Item | Reproduced on 24a696c | Root cause | Change |
|---|---|---|---|
| X1 07.41 atomic settlement through recovery | The audit's steps: the boss payout and its defeat record refused, page closed; on reload the second recovery write refused: **30 shards saved, no defeat record**. With the first recovery write refused instead: the record saved without the payout. Also split: an encounter's events not next to each other in the live queue, and a shared run whose confirmed step fell between them. | The re-audit fix grouped an encounter only where its producers ran inside `wkBatch`. The device's waiting list, loaded after a reload, settled one event per write, and the live queue grouped only events that sat next to each other. | An event's encounter comes from its own key (run, zone count, room: `wkEnc`). Every settle path (the waiting list after a reload, the live queue, a run carried over) splits by encounter (`wkGroups`) and settles each encounter in one write (`wkSettleAll`, one `metaTry`). In a shared run an encounter waits until all its events are confirmed. |
| X2 07.43 migration of 64 counted runs | An older save with ids old0..old63 and no fingerprints, count NEW (65), replay old0: **66, counted again**. With n older ids (63, 64, 65, 66, 130), the oldest n − 63 counted again (none of 63, 1 of 64, 67 of 130); both merge orders failed. | Fingerprinting was done after the list was cut to 64: `recordEnd` cut first, and loading (`takeEconomy`) and merging (`mergeSave`) cut an older list before any fingerprint existed. | `CampaignMap.endSeal(ended, endH)`: every id in a list is fingerprinted before the list is cut. Used by `recordEnd`, by loading and by both merge orders. Same code in `campaign-map.js` and `index.html`. |
| X3 16.46 exactly-once competitive credit | 401 waiting wins, the first delivered again before a save: **402**. 401 and 483 waiting wins also counted repeats after a save and after a reload; a profile from an older build with 400 keys counted its oldest keys again; joined copies counted keys again. | "Counted" meant "among the profile's newest 400 keys". Applying 401 waiting wins pushed the first out, so its repeat counted. | The Personnel profile keeps a 9-character fingerprint of every counted key (`h`, the newest 10,000) beside the newest 400 in full. `Personnel.seen` checks both; `once`, `pfMatch` and the pending-list prune (`pfPvpPrune`) use it. An older profile's keys are fingerprinted before they are cut; two copies join their fingerprints. Same code in `personnel.js` and `index.html`. |

**One design.** The three were the same fault in three places: a bounded list of "already counted" keys that forgot keys while something could still deliver them again, and settlement that could split one encounter across writes. Every exactly-once list in the save now keeps the newest keys in full **and** a fingerprint of every key that left (newest 10,000, the same two-lane hash everywhere), and is sealed before it is cut on load and merge:

| Ledger | Kept in full | Now also |
|---|---|---|
| Counted runs (`META.ended` / `endH`) | 64 | fingerprints, sealed on load and both merge orders (X2) |
| Profile keys (`META.pf.ids` / `h`) | 400 | fingerprints, sealed on load, joined on merge (X3) |
| Workshop payout keys (`META.wk.sk` / `skH`) | 600 | fingerprints as keys leave and when an older or merged save holds more (sweep finding 1) |
| Night custodian runs (`pf.reg.runs`) | 32 | counted by profile key and fingerprint (sweep finding 3) |
| Secret Manager fights (`pf.sm.*.keys`) | 64 | counted by profile key and fingerprint |
| Lifetime Assignment tally (`disc.tally.ids` / `h`) | 128 | fingerprints (sweep finding 4) |
| A puzzle's solving runs (`disc.runs` / `runH`) | 32 | fingerprints (sweep finding 5) |
| Mystery lasting grants (`mys.done` / `doneH`) | 256 | fingerprints (sweep finding 6) |

And every settle path is one encounter per write (X1).

### Lifecycle sweeps

New `tests/lifecycle-sweep.cjs` attacks the whole lifecycle instead of single counterexamples (no separate breaker pass later). One play-through (a room payout, a boss payout with its defeat record, the run's result, competitive wins, a save) is the unit; its 9 durable writes are traced.

| Section | What it does | This build | 24a696c |
|---|---|---|---|
| A crash | For the state after every one of the 9 writes (and before the first), a new page recovers, everything is delivered again, two more reloads. Every state seen (memory and saved copy) must be atomic and consistent; the end must equal the clean result exactly. | pass | pass |
| B refusal | Each write refused in turn (1 to 12), then recovery, delivery again, reload; and every write refused. | pass | pass |
| C stacked | A refused write, then the recovery page refusing its 1st, 2nd, both or all writes while everything is delivered again; a crash after each write of the recovery page; and (X1's path) every write refused from the j-th on, then two more pages refusing their 1st, 2nd, 3rd, 1st and 2nd, 2nd and 3rd, or all writes. | pass (7/7) | fails the save-only case: a payout saved without its defeat record, or the record without the payout (X1); the other C cases pass |
| D waiting wins at the limits | 32, 33, 400, 401, 402 and 483 waiting wins on a blank profile and on a full 400-key history, crashed after the writes at each limit and after the save; every win delivered again; two reloads. | pass | fails: from 401 waiting wins a repeat counts twice (X3), and at every count a win delivered again after a reload goes back on the device's waiting list until the next save |
| E migration | Saves written by the real older builds `0b4b95c` (before run fingerprints, 32-win waiting list) and `24a696c`: 63, 64 and 65 counted runs, 400 saved wins, 32 to 402 waiting wins, a boss payout still waiting; loaded here clean, with the first saves refused, and crashed after the first write; everything delivered again; a reload. Also a `0b4b95c` save that counted a run on `24a696c` before coming here. | 58/58 | (generates saves with the old builds) |
| F fingerprint limits | 9,999, 10,000, 10,001, 10,064 and 10,065 counted runs and profile keys: exactly the oldest beyond 10,000 count again, a sample of kept ones never; 100,000 ids, no collision. | pass | runs pass; profile keys fail (no fingerprints: 58 of 60 kept keys counted again) |
| G retention and resume | A run resumed after 599, 600, 601 and 2,000 later payout keys; a run past the 300 retired-run list; the custodian after 32 runs; a Manager fight after 64; an Assignment after 128; a puzzle solve after 32 runs; a Mystery grant after 256. | 13/13 | 4/13 |

**What the sweeps found (all fixed in this round):**

1. A run resumed after 600 later Workshop payout keys was paid again for what it had already been paid (a boss replayed paid 20 shards). Reachable: a saved solo run is not replaced by co-op runs played as a guest, and those runs' keys push its keys out. A run whose id had left the 300-run retired list was paid again too.
2. (Same fix as 1.) A save holding more than 600 payout keys (an older or merged copy) lost the oldest without a fingerprint on load.
3. The night custodian could be met a second time in a run older than its 32 kept runs (stage and reward again).
4. A lifetime Assignment counted again after 128 later ones.
5. A puzzle solve counted as a new solving run again after 32 later runs.
6. A Mystery lasting grant (discovery, cast count, reputation) was given again once 256 later grants pushed its key out.

**What still breaks, and is documented rather than changed:**

- Beyond the newest 10,000 fingerprints in any ledger, the oldest count again if delivered again (F shows exactly the oldest). About 90 KB per full list; the six lists that can reach it come to about 540 KB at most together, under the browser's storage and the account document's 1 MB limit. The collision chance of a 9-character fingerprint among 10,000 is negligible (none among 100,000 in F); a collision would make one new key count as already counted.
- What an older build had already forgotten cannot come back: a `0b4b95c` save with 65 counted runs no longer knows its first run; `0b4b95c` kept 32 waiting wins, so wins beyond that were lost before this build sees the save; and a `0b4b95c` save that counted a run on the builds deployed from `67850fc` through `24a696c` had already lost one old run's record there (X2). E reports each of these as a note.
- The current run's own keys are still exempt from the retired-run check (so a resumed run can earn its new rooms); its replayed keys are covered by the fingerprints, up to 10,000.

### 01.11 Build effects against rival heroes

- New `tests/rival-effects.cjs`: all 119 pieces, offense in five scenarios (clean, primed with burn, shock, chill and mark, charged, a kill, a combo) with chance effects forced on and off, against a foe and against a rival hero, measuring damage now and over time, area damage, knockback, every status and its length and stacks, and the attacker's health, gold, Chain, Adrenaline and Soak; defense in three scenarios against a foe's hit and a rival's hit. Result: no fixture drift (0 of 119); 84 pieces show effects on a foe and 84 on a rival; every effect on a foe is also on a rival; 4 defensive changes (Glass Cannon, the Feet Inspiration, Iron and Angel Masteries) go the same way for both. 32 pieces show no measurable effect in this fixture (boss or guard only: crow, giant, slayer, crusher; kill or economy: piggy, clover, midas, thirst, momentum, frenzy, kiln, cutthroat, pall; self or mobility: dodge, quickdraw, fleet, stout, scholar, arc; stacking or timing beyond the fixture: hot, step, chamber, deepwater, feedback, battery, ashbrand, coldread, rebound, groundwire, clean, boots, devotion; Shadow Step and Heavy Boots are shown by `rival-paths.cjs` below). **This test also passes on `24a696c`**, because it hits the target directly; it is a sweep, not the regression for the fixes below.
- New `tests/rival-paths.cjs` runs each indirect path that was missing for rivals, with and without the piece, on a foe and on a rival standing in the same place: Fire Trail's flames on the ground, a dash through the target with Shadow Step, a dash through with Blade Dash, Undertow's wave at the end of a dash, the landing stomp with Heavy Boots (shown with Execute) and with Still Water, Contagion's burn passed on by a dying foe, Death Mark jumping from a dying foe, and Grudge's one held mark. **9/9 reach a rival on this build; 0/9 on `24a696c`.**
- Game changes (each marked "Audit 2 01.11 (follow-up)"): the leap stomp on a rival passes Heavy Boots (finisher) and Still Water like the stomp on a foe; the top-down dash loops (Shadow Step and the dash synergies, Blade Dash) and the side-view dash loop include hostile heroes, Blade Dash through a hero goes through the rival hit path; flames remember whose Fire Trail they are and burn that hero's rivals as they burn foes, at that hero's rank; Undertow's wave, Contagion, Death Mark and Grudge include hostile heroes.
- **Owner question, not changed:** Adrenaline (and the Duos snuff, dance, sstep, redline, lowtide, switchboard that grant it) triggers on a foe's kill but not on a rival's knockout, because a knockout is not a kill in the game. Whether a knockout should count is a design decision.
- Not probed: the side-view dash path (the change is the same as the top-down one).

### 06.15 Reproducible node content

New `tests/node-content.cjs`, 11 checks: the same run id builds the same map (solo and shared), different ids differ; every node's content is the same after the run's random streams moved on and reading it moves neither (merchant, stretch, lounge, mini, Break Room, R&D, boss, Mystery, Chairman, Lost and Found, detour); distinct seeds and shelves; the same content on a new page; in a shared run of three heroes the same content for all, the Closet's first shelf being the first hero's solo shelf and each other hero their own; the same on another phone; the Break Room's activities are the node's whatever the Workshop and its amenities follow the player's own Workshop alone (none in a shared run); every Assignment's zone and Room count and every Manager and Director are the node's. **11/11 on this build; 8/11 on `24a696c`** (path, reload and another phone failed: a node's first shelf drew from the run's own random streams). Change: `seedRoll(seed, fn)` gives a roll streams from the node's seed alone; the first shelf uses it. Personal inputs held fixed in the check (they change content by design): Inspiration, the build's powers, Charms, families and gold.

### Network: why ChatGPT's independent clients never connected

New `tests/webrtc-diag.cjs` (automated Chromium) runs the game's own host and join in two real Chromium processes, through the same local broker with relays off, in three networks:

| Network | Broker sees both | ICE candidates offered | Guest accepted |
|---|---|---|---|
| This computer's normal network, as `tests/cdp-kit.cjs` runs | yes | host addresses | yes |
| Same, Chrome's default (local addresses hidden as `.local` names) | yes | `.local` names | yes |
| A network namespace with only loopback (`unshare -n`), with and without `--allow-loopback-in-peer-connection`, with and without `.local` names (4 runs) | yes (2 connections) | **none at all** | no; the game says "The direct link did not open (2 tries timed out). The backup relay could not load on this device" |

ChatGPT's result (broker open, inbound attempts, zero direct opens, a loopback-enabled retry also stalling) is exactly the loopback-only row. A browser with no usable network interface and no relay cannot open a WebRTC connection; the game's signalling worked and it reported the failure correctly. This is an environment limit, not a game defect. Real internet and relay fallback are still not tested (the device gate). `tests/cdp-kit.cjs` now takes `WEBRTC_MDNS=1` (keep Chrome's default) and `CHROME_EXTRA` (more flags) for this diagnostic; its default is unchanged, so the earlier rejoin evidence stands as it was.

### Partial and missing items

Every remaining partial or missing row was reviewed. Beyond 01.11 and 06.15 above, each waits on one of the nine owner decisions or on two physical devices, exactly as listed in the re-audit section below (03.28 and 03.32 provisional values, 03.33 decision 8, 10.07 to 10.09 decision 2, 10.32 decision 3, 11.30 and 17.13 decision 1, 12.11 decision 4, 14.16 decision 5, 15.17 and 17.07 decision 6, 16.14 and 16.15 decision 7, 17.12 decision 1; 17.04, 17.06, 17.08, 17.10, 17.11 and 17.22 the device gate). 10.08 in detail: a rescued employee has a species (from the rescue) and a job (from the zone's profession) but no source for a seniority in the approved documents; giving it one would answer decision 2. No provisional setting was changed.

### Commands and results

Node 22, jsdom 26.1, three 0.128.0, peer and peerjs 1.5.5; Chrome for Testing 131 headless shell and Playwright 1.49.1 for the browser checks. `NODE_PATH` set to them; `CHROME_PATH` / `CHROMIUM_PATH` to the headless shell. Before results were run on `git show 24a696c:index.html` (and `0b4b95c` for E's saves).

**Simulated (jsdom):**

- `node --test *.test.cjs`: 163/163 (includes the checks that `index.html` carries `campaign-map.js`, `personnel.js`, `secrets.js` and `mystery.js` exactly).
- `node tests/followup-defects.cjs`: 26/26. On `24a696c`: 9/26.
- `node tests/lifecycle-sweep.cjs`: 87/87 (12 notes, listed under Remaining limitations). On `24a696c` (sections A to D, F, G; E only uses the old builds to write saves): A and B pass; C fails X1's save-only path; D fails; F fails for profile keys; G 4/13.
- `node tests/rival-paths.cjs`: 9/9. On `24a696c`: 0/9.
- `node tests/rival-effects.cjs`: ALL OK (119 pieces). Also ALL OK on `24a696c`; a sweep, not the regression for the fixes.
- `node tests/node-content.cjs`: 11/11. On `24a696c`: 8/11.
- `node tests/reaudit-defects.cjs`: 29/29 (the earlier re-audit's checks still hold).
- All 50 other jsdom suites pass on the final code: `rival-sweep` (119), `rival-hits`, `coop-services` (68), `coop-services-online` (25), `group-online` (21), `group-modes` (108), `invasions` (64), `door-votes` (60), `door-votes-online` (19), `coop-bots`, `coop-workshop`, `coop-charms`, `coop-duos`, `pvp-settings` (28), `pvp-credit` (6), `batch3` (19), `batch4` (10), `run-resume`, `secrets`, `audit2-cases`, `arena` (47), `revision`, `persistence`, `durable-rewards` (9), `durable-p09` (7), `profile-merge` (13), `risk`, `economy-p1` (5), `map-debt` (6), `personnel`, `mystery`, `map-progression`, `battle-equiv`, `services`, `service-counts`, `stops`, `rnd-limits`, `rnd-lounge`, `route-modes` (5), `result-sync`, `solo-smoke`, `map`, `nav`, `authority`, `matches`, `MODE=teams matches`, `duel-fallback` (6), `coop-rejoin` (29), `possession`, `reconnect` (5). `mystery`, `persistence`, `profile-merge`, `coop-services`, `run-resume` and `durable-rewards` were run again after the last change (a Mystery profile keeps its old shape until it has a fingerprint).
- One pre-existing flake seen earlier in this work and unchanged: `personnel.cjs` "16.09/16.10 impostor" fails now and then on `24a696c` too (a random route); it passed in both full runs here.

**Automated Chromium** (Chrome for Testing 131 headless shell, software WebGL, one computer; multi-player suites over real WebRTC through a local PeerServer, relays off):

| Suite | Result | Notes |
|---|---|---|
| `webrtc-diag.cjs` (new) | pass | The three networks above: connects on the normal network with and without `.local` names; on a loopback-only network both browsers reach the broker, offer no ICE candidates, and the guest is never accepted. |
| `three-fallback.cjs` | pass | CDN blocked, the site's copy of three.js used. |
| `workshop.cjs` | 85/85 | |
| `progression.cjs` | pass | |
| `duos.cjs` | pass | |
| `online.cjs` | pass | |
| `duel-browser.cjs` | 35/35 | Assisted, as before: the shop gold is seeded and the burn on the visitor is put on by the test. |
| `rejoin-browser.cjs` (`ROUNDS=2`) | 34/34 on the second run | The first run: 33/34. In one 9 s cut round the friend had not yet taken their opening Inspiration when the test read their build, so "keeps the build it had" (which needs an Inspiration to compare) failed; the rejoin itself and every other check in that run passed. |
| `modes-browser.cjs` | 38/39 in the full run | Co-op: one sample out of seven differed between the two browsers, while the game's own desync check in the same run reported none ("no desync, no error, no page error" passed). The Co-op section was run four more times: every sample agreed in all four; one of them failed "each player made their own picks" because both pilots took the same power (the same pilot coincidence the Task 18 audit saw once). The cause of the one differing sample was not found: the log cut the record short. Listed under Remaining limitations. 3-way, PvPvE, Possession, Arena and Teams (4 browsers) all passed. |

**Public deployment:** GitHub's record for `fe95709` (the commit with every change above): the "pages build and deployment" run completed with success, and its `github-pages` deployment (id 8697043096) reached state success at 01:32:50 UTC on Dec 20 for https://skuhm.github.io/Baird-Bash-Inc./. This line was added in the next commit, which changes only this file, so `index.html` is the same blob in both (`4ffc84ce59174cdec98dd24b618b92bc8e363a69`). This computer cannot open the site, so the served HTML itself was not hashed. The local `index.html` of this commit has SHA-256 `ff4451f92d0e5d84e7a0662836c5337d24bbafdb86a94720ac202cecba12fb19`, for comparison with the served page by anyone who can open it.

**Physical device:** none. No public play, two-device play or human play is claimed.

### Remaining limitations

- **Owner decisions.** None of the nine was answered. Provisional settings are unchanged (Unrestricted 6, Earn on Hit 6, 90-second checkpoint rounds and the other defaults listed in earlier sections).
- **Device gate.** Two-device cases 17.04, 17.06, 17.08, 17.10, 17.11 and 17.22, real internet and relay fallback, drift, phone layout, touch and camera recovery remain open; the network diagnostic shows why a sandbox without a usable network interface cannot stand in for them.
- **Fingerprint limits.** Each exactly-once list forgets beyond its newest 10,000 fingerprints (about 90 KB each); the oldest then count again if delivered again. What older builds had already forgotten (a `0b4b95c` save's 65th-oldest run, waiting wins beyond its 32, one old run's record in a `0b4b95c` save that counted a run on the builds deployed from `67850fc` through `24a696c`) cannot be restored.
- **01.11.** 32 pieces show no measurable effect in the fixture (grouped above), so their behaviour against rivals is shown only by the damage sweep; balance is not judged; whether a rival's knockout should count as a kill for Adrenaline is an owner question; the side-view dash change is not probed.
- **06.15.** Personal inputs (Inspiration, powers, Charms, families, gold) change node content by design and are held fixed in the check.
- **Chromium Co-op sample.** One sample in one of five Co-op runs differed between the two browsers with no desync reported by the game; not reproduced, cause not found.
- **Not done:** comprehensive Testing 1 (not started, as asked).

## Re-audit fixes (BBI-Audit-2-Reaudit.md at 2b6bf7c)

Implementation record for the independent re-audit [BBI-Audit-2-Reaudit.md](BBI-Audit-2-Reaudit.md) (76 verified, 23 partial, 2 missing, 5 incorrect of 106). Base `0b4b95c` (main after the re-audit and the runtime checks' rejoin test fixes). Code commit: `505b429`; this file's deployment line follows in the next commit. Not an independent audit. Every check named here is automated: jsdom checks are simulation, and the Chromium checks are two real Chromium processes on one computer, not physical devices, not the public site and not human play.

### The five defects

Each one starts from the re-audit's own counterexample (its "Reproduce the counterexamples" excerpt), now part of `tests/reaudit-defects.cjs`. Every defect check in that file fails on `0b4b95c` and passes on this build (run with `node tests/reaudit-defects.cjs <build>`; for the old build the two test hooks the file uses were added to it, nothing else).

| Item | Root cause | Change | Regression (fails before, passes after) |
|---|---|---|---|
| 07.41 Atomic boss reward and defeat | Alone, every `wkEvent` settled at once. A boss room makes two producers in a row: `wkAreaWin` queued the payout and wrote it, then `riskBeat` queued the defeat record and wrote again. The earlier fix grouped one encounter's events only when they were already queued together, which the real producers never were. | `wkBatch(fn)`: an encounter's producers run inside one batch, so alone every event is queued first and the batch settles them in one write (`wkSettleAll`, one `metaTry`). Used for area rooms, minis, bosses and the Chairman (`wkAreaWin`), the Crawl's rooms and minis, and the Belfry Keeper. | The audit's case (second write fails): now one write, payout and record both saved. First write fails: nothing saved, both wait, the retry saves both once. A page closed after the failed write: the next load settles payout and record once; the same waiting list loaded again pays nothing twice. |
| 07.42 Pending rewards lost after repeated save failures | `wkFlush` treated more than 40 failed writes as a broken event and marked it done unpaid. The waiting list kept only the newest 64. A new payout held behind an older failing one was not stored on the device. | A failed write never drops an event; only a fault in the event's own change (`metaTry.threw`) sets it aside. The waiting list (memory and device) keeps every unsettled credit. While older credits still fail, newer confirmed ones are marked and stored too. Entries already settled by another load leave the device's list. | The audit's two probes: after 41 failed writes the credit still waits and the next good write pays it once; 65 unsettled credits stay 65 and all settle. A newer credit behind a failing one is on the device. A 65-credit backlog through a closed page settles on the next load. |
| 07.43 Duplicate victory credit beyond retained history | `CampaignMap.recordEnd` checked only `ended`, the newest 64 run ids. The Workshop's retired-run list protects payout keys, not this victory history. | `recordEnd` also keeps `endH`, a 9-character fingerprint of every counted run (10,000 at most, about 90 KB). A run in either list never counts again. Ids from older builds are fingerprinted as soon as another run is counted. `endH` is saved, restored on a failed write, and joined in both merge orders (only grows). Same code in `campaign-map.js` and `index.html` (`campaign-map.test.cjs` checks they match). | The audit's case (65 wins, replay r0): not counted, a new run still is. Through the real save path: 71 runs count 71 wins, the first replayed after 70 others counts nothing, also after a reload and with an older build's copy merged in either order. |
| 02.32 Status effects erased during invasions | The travel note skipped every status field (`HERO_ST`) and arrival deleted them, contrary to MULTIPLAYER.md ("one authoritative copy of the visitor's build, health, cooldowns, status effects, wallet and bag"). `tests/rival-hits.cjs` asserted they never cross. | Statuses travel in their own field of the note (`hs`). Fields that point at a hero (who put the burn, shock, slow or mark on, and whose build ticks it) travel as that hero's seat and point at the same hero on arrival. A burn or shock whose owner is not in the destination keeps ticking with the amount its owner's build gave it when the hero left (`burnD`, `shockD`, `tickAway`), through the hero's own defenses. A burn or shock a departing hero left on a hero who stays keeps hurting the same way. A shot still flying still vanishes (no stale attacks, unchanged). | Note and arrival in the match lab: statuses carried with owners as seats; arriving where the owner is: same statuses on the same hero; where the owner is not: the burn still hurts and wears off. A real Duel visit and return (the visitor takes a slot in the other run, not their home seat's slot): P1 comes home still burning, with only the trip's time gone, owned by nobody there, and keeps losing health until it wears off; the burn P1 left on P2 keeps hurting P2 after P1 left. `rival-hits.cjs` now checks statuses travel as seats, never as hero objects. |
| 16.46 Competitive victories lost past 32 pending credits | `pfPvpList` and `pfMatch` kept the newest 32 waiting credits, though a credit leaves the list only after a profile save holds it (PvP never saves the profile itself). | The waiting list keeps every credit not yet saved. A credit put on the profile in memory on this page is pruned after the next save, so pruning no longer relies on the Personnel File's own 400-key history. | The audit's case (33 unsaved wins, blank profile reload): 33. 483 waiting wins (more than 400) count once and leave the list after a save. The same win delivered twice before a reload and again after it counts once. |

### 07.90 Arena acquisition history

Confirmed as a real gap, not only a static concern: an Arena milestone's hand (outer room, inner room, mini boss, the last center boss) was shown with `showPick` directly and never counted in the Duo rotation, so the same Duo could stay "unseen" however often it was shown there. `arPicks` now marks the hand shown (`duoSeenMark`) for the host's pick screen and inside the friend's own capture. The same gap was in the Mothlight swarm's level-up picks (`swPickStep`); fixed the same way. Check: an Arena hand with a Duo, shown to the host and to a friend, counts the Duo as seen for each of them (fails on `0b4b95c`). Natural repeat frequency in long Arena play was not measured.

### Co-op rejoin in real Chromium (17.16, 07.113)

The runtime checks reported on `c37dd08` that a rejoining friend replayed the run, fell out of step and looped back to "Catching up" in real Chromium (that task later traced part of its failure to its own test). Real Chromium runs here reproduced a rejoin that looped back to catching up, and showed faults the jsdom checks could not (the last one below came from the full jsdom run):

- **Catch-up starved by slow frames.** With software WebGL a browser drew about 8 frames a second with multi-second stalls, so the rejoining page fell further behind. It now draws nothing while catching up, catches up on a timer as well as on frames (`rbPump`), keeps catching up after the step the host gave it, and clears the lobby line when done.
- **A rejoin in the same step as the drop.** The host could build the rejoin bundle before its own record of the drop was in it, so the rejoining page received its own old drop and dropped itself again. The host now starts a rejoin only after its drop record is in the history, and a rejoining page ignores its own old drop.
- **A friend frozen for good after an 8–10 s cut.** The host let the friend go but the friend's page stayed in the room, waiting for presses the host no longer sent for that seat. The host's steps now list dropped seats; a page that sees itself listed comes back through the rejoin on its own.
- **Rejoin to a link still cut.** A rejoin starts only for a tab whose presence says it stands in the lobby, and one that goes quiet is cancelled and tried again a few seconds later.

New `tests/rejoin-browser.cjs` with `tests/cdp-kit.cjs`: two independent chrome-headless-shell processes (Chrome for Testing 131, software WebGL), each the whole game, linked over real WebRTC through a local PeerServer; relays off; the lab's network shim cuts a link. No Playwright. Cases: reload (the friend's tab reloads and joins by code), a 12 s cut (the friend's page leaves the room and joins by code) and a 9 s cut (the friend's page stays in the room and comes back with no press). Each checks the friend back in the same run as the same seat with their own hero on both pages, the build kept, both browsers agreeing on every hero's place, health and build at one step, nobody out of step, both moving. The reload case also checks 07.113 in Chromium: a purchase before the reload lands once in both browsers, the same command after the reload buys nothing more, and a new purchase is charged once. The cut cases use no scripted step; the reload case's shop steps are scripted identically on both pages, the reloaded page included.

### Partial and missing items

| Item | Done here | Still open, and why |
|---|---|---|
| 01.11 Full build interactions vs rival heroes | New `tests/rival-sweep.cjs`: every power (28), Duo (12), campaign Charm (51), Inspiration (8) and Mastery (20) in this build, one at a time, hits a rival hero through `vsHit` (swing, stomp, shot) and every family's hit, and the game runs a second. All 119: no fault, game in step, the rival is hurt; the same hero made an ally takes nothing. | Combinations of pieces and balance are not judged. |
| 06.15 Reproducible node content | A map merchant's first stock now comes from its node's seed in a shared run too (it used to roll ordinary stock there). Every phone plays the same shared step, so all draw the same; the first hero's stock matches a solo run of the same node, each other hero gets their own stream from that seed, and the roll never shifts the rolls after it. Check in `tests/reaudit-defects.cjs`. | Equivalence of every other node kind across routes is not proved beyond the existing seed tests. |
| 17.12 Refresh restores the live position | The co-op rejoin above restores a refreshed co-op friend into the live run (seat, hero, build, position in the shared run). | Solo refresh was already covered. Scope of PvP resume after refresh is owner decision 1. |
| 03.28, 03.32 | Nothing. | The values of six are provisional pending approval. |
| 03.33 | Nothing. | Owner decision 8 (bot fill in campaign PvP). |
| 10.07, 10.08, 10.09 | Nothing. | Owner decision 2. 10.08: a rescued employee has no defined seniority to carry; choosing one would be design. |
| 10.32 | Nothing. | Owner decision 3. |
| 11.30, 17.13 | Nothing. | Owner decision 1 (shared refresh scope). |
| 12.11 | Nothing. | Owner decision 4. |
| 14.16 | Nothing. | Owner decision 5. |
| 15.17, 17.07 | Nothing. | Owner decision 6. |
| 16.14, 16.15 | Nothing. | Owner decision 7. |
| 17.04, 17.06, 17.08, 17.10, 17.11, 17.22 | Nothing new. | The re-audit's device gate (two physical devices and the deployed relay). |
| 02.40 | Nothing. | Owner decision 9 (stray monster shots on non-targeted visitors). |

### Commands and results

Node 22, jsdom 26.1, three 0.128.0, peer and peerjs 1.5.5; Chrome for Testing 131 (chrome-headless-shell) for the browser checks. All on the finished build.

- `node tests/reaudit-defects.cjs`: 29/29. On `0b4b95c` (with only its two test hooks added): 22 fail, the 7 that pass are page-error checks, the real visit's set-up, one reload check and one duplicate-delivery check that the old build already met.
- `CHROME_PATH=<chrome-headless-shell> node tests/rejoin-browser.cjs` with `ROUNDS=2`: 34/34 (reload with 07.113, 12 s cut, 9 s cut, each twice), then `CASES=cut9` again after a last kit change: 5/5.
- `node tests/rival-sweep.cjs`: 119/119 pieces.
- `node --test *.test.cjs`: 163/163 (includes the check that `index.html` carries `campaign-map.js` exactly).
- Pass: `rival-hits`, `coop-services` (68), `coop-services-online` (25), `group-online` (21), `group-modes` (108), `invasions` (64), `door-votes` (60), `door-votes-online` (19), `coop-bots`, `coop-workshop`, `coop-charms`, `coop-duos`, `pvp-settings` (28), `pvp-credit` (6), `batch3` (19), `batch4` (10), `run-resume`, `secrets`, `audit2-cases`, `arena` (47), `revision`, `persistence`, `durable-rewards` (9), `durable-p09` (7), `profile-merge` (13), `risk`, `economy-p1` (5), `map-debt` (6), `personnel`, `mystery`, `map-progression`, `battle-equiv`, `services`, `service-counts`, `stops`, `rnd-limits`, `rnd-lounge`, `route-modes` (5), `result-sync`, `solo-smoke`, `map`, `nav`, `authority`, `matches`, `MODE=teams matches`, `duel-fallback` (6).
- Load: in the last full run, `coop-rejoin` (1 of 29 checks) and `possession` (one check) each failed once while the two-browser rejoin checks ran beside them on the same 4-core computer; both use real-time waits. Run alone right after: `coop-rejoin` 29/29 three times, `possession` all checks twice. `duel-fallback` likewise timed out once under the same load and passed alone (6/6). No suite failed when run alone.
- Test changes: `tests/rival-hits.cjs` now checks that statuses travel as seats (02.32 reverses its old rule). `tests/map-progression.cjs`'s failed-save case sets one failing write instead of two, since a boss payout and its record are now one write (07.41); it fails a write at the boss and at the Chairman and still checks held, retried, paid once. `map-progression` also caught a slip of mine during this work (a run's Bounty Door reset had ended up inside a comment); fixed before these runs.

### Browser suites (Playwright)

With your yes, Playwright 1.49.1 was installed on the task's cloud computer only (npm registry, no browser download) and run with the same Chrome for Testing 131 headless shell as the rejoin checks (`CHROMIUM_PATH`), each suite alone, on the finished build. Every browser is a real Chromium process with software WebGL on one computer; the multi-player suites link their browsers over real WebRTC through a local PeerServer with relays off.

| Suite | Result | Notes |
|---|---|---|
| `three-fallback.cjs` | pass | CDN blocked, the site's copy of three.js used |
| `workshop.cjs` | 85/85 | |
| `progression.cjs` | pass | every check true |
| `duos.cjs` | pass | |
| `online.cjs` (old quick Online versus) | pass, all six modes | Failed before (the Task 18 audit found it failing since before the remediation, and it failed the same way on `0b4b95c`). Cause was the test: on a computer with a mouse the sword swings toward the pointer (the PC mouse rule), and Playwright's clicks had left the pointer on a button, so the guest's lethal swing went sideways. The test now lets the guest swing first and puts the target one step in front of where the sword points. No game change. |
| `modes-browser.cjs` | 39/39, and 39/39 again with the changed pilot below | Co-op (2 browsers, including "each player made their own picks", which failed once in the Task 18 audit), 3-way, PvPvE, Possession, Arena (3 browsers each), Teams with shared runs (4 browsers). Test aid: the suite's medic. |
| `duel-browser.cjs` | 35/35 (run 8) | Both duels played to their results with no out of sync. **Test setup, your "Skip the grind" (Dec 19):** the shop gold is seeded, 200 run gold into the host's run at the start and 20 into duel 2's guest's, so earning that gold is not part of this check; every purchase still goes through the real crossroads shop. The host now buys its Visitor Pass at the opening crossroads, invades, retreats, buys its Bounty Notice, then enters Mothlight Hollow for the two route checks (moved after the visit). Duel 1 plays on until a hit shows a charm and a family power deciding a kill, up to 8 minutes (run 8: 5 min 46 s; the charm row came from room rewards). **02.32, the 5 health of run 1: settled.** The guest's pilot has no ember power, so the test puts a two-stack burn from the guest on the visiting host with the game's own ember status call, at one step on both browsers, just before the retreat. The note carried the burn (and a shock from the guest's own hit); the host left at 90 and came home at 62, so 28 lost, the burn's 7 ticks of 4, within the 35.5 it had left, the same on both browsers. Run 7, with nothing carried, came home at exactly its note (81). So run 1's 5 was a status carried home and ticking, which MULTIPLAYER.md asks for (status effects travel, no erased damage); no game change. Run 7: 35 of 36, no deciding charm-and-family hit within its 8 minutes. Runs 2 to 6 stopped on the test's own pilot (below). |

Duel test pilot fixes (test code only, no game change), each found from a stopped run's record and screenshot:

1. **Path finder** (`tests/nav.cjs`, shared with the jsdom pilots): its 0.3 grid with extra margin missed one-hero gaps (the Crucible's passage beside its wall) and ways blocked only by crates. When that grid finds nothing it now searches a 0.1 grid with the hero's own radius, then once more with breakable props passable, and the pilot swings at the crate in its way. A probe over 108 rooms found no missed way. The jsdom suites that share it pass: `matches`, Teams, 3-way, `coop-bots`, `group-modes` (108), `invasions` (64).
2. **Mouse pointer** (`tests/browser-pilot.cjs`): Playwright's menu clicks made the page a mouse game, so the pilot's sword swung toward wherever the last click left the pointer. The pilot now touches the screen once in play, as a phone player would, and swings at what it fights.
3. **Doors:** a run with one hero takes a door only after the hero has been more than 0.9 from it. In run 5 the pilot stood 0.43 from one for 19 minutes because its straight step back was walled in. It now steps 2 or more away by the path finder, then walks in.
4. **A visit that ran on into a kill:** in run 4 the guest's pilot killed the visiting host, and in run 6 the visiting host killed the guest with its Visitor Pass (MULTIPLAYER.md lets a visitor damage the defender), before the test called the retreat. The guest now stops attacking once the host has taken a hit, and the host's pilot stops at its own first hit on the guest, checked in the page every tick.

### Limitations

- **Simulation versus browsers.** Everything except the rejoin checks and the Playwright suites above is jsdom simulation. In `duel-browser.cjs` the shop gold is seeded and the burn on the visitor is put on by the test, as the table says. The Chromium checks are two real Chromium processes on one computer over a local PeerServer with software WebGL (about 8 frames a second): not physical devices, not phones, not the deployed relay or public site, and not human play. The re-audit's device gate (17.04, 17.06, 17.08, 17.10, 17.11, 17.22, 17.15, 17.17, 17.23, 17.24) is untouched.
- **Rejoin scope.** Co-op only. Campaign PvP keeps its 20 s seat hold and still ends a hero who stays away longer (owner decision 1 covers PvP resume).
- **07.43.** The fingerprint list keeps 10,000 counted runs (about 90 KB). A result replayed after more than 10,000 later runs were counted would count again; runs counted by builds before this one and already pushed out of the 64-id list cannot be recovered.
- **07.42.** The waiting list has no cap now. If the device's storage itself is full, the list may not be stored on the device, but it stays in memory and in the run and is retried on every settle.
- **02.32.** A burn or shock whose owner is in another world ticks with the owner's numbers from the moment the hero left, not their live build. A status a departing hero left behind keeps hurting (damage that already landed), while their shots still flying vanish as before; if the owner wants that treated differently, it is a one-line rule in `mwSend`.
- **07.90.** The fix is checked on one Arena hand with a Duo; repeat frequency over long Arena play was not measured.
- **06.15.** The first hero of a shared run gets the same first stock as a solo run of the same node; other heroes get their own stream. Content equivalence of other node kinds across routes is not proved beyond the existing seed tests.
- **01.11.** The sweep proves each piece runs through the rival hit path without fault and that allies are untouched; combinations and balance are not judged.
- **Not run here.** Comprehensive Testing 1 was not started. Task 18's public checks (18.15–18.17) and natural campaign clears (18.11) were not done.
- **Owner decisions.** None of the nine was answered here; the items that wait on them are listed above.

## Earlier: fixes for the Task 9 follow-up and the four isolated cases

Implementation record for [BBI-Audit-2-Remediation.md](BBI-Audit-2-Remediation.md), "Task 9 follow-up at 6627b92" and "Four cases to add to integrated regression". Base `f1b04f7`. Commits `8b4c966` and `b15fd0f` (rebased cleanly over Task 10 `ce85d6b`). Not an independent audit.

### What changed

| Item | Change | Evidence |
|---|---|---|
| 04.27 Possession timer | `PossessionRules.winner(s, { zones, over })`: when the run ends (won or lost) short of either goal, the match ends once by most hero time. Tie: the hero of that moment, then the next seat in turn. Same code in `possession-rules.js` and `index.html`. `pzEnd` no longer has its own loss-only fallback. | `tests/audit2-cases.cjs` case 1 (the audit's input: two seats, goal 150, held [60,40], mode win: seat 0 wins, one event). Fails on `f1b04f7`. `possession-rules.test.cjs` 14/14. |
| 04.26 Boss credit | `g.bossWon` holds confirmed defeats only (a won boss stop, a won crossroads zone boss, the Belfry Keeper, the Chairman as `final`). `g.areasDone` still counts every boss behind you for progress and danger. A failed, skipped or replayed settlement gives no credit. Possession's goal reads `g.bossWon`; run victory alone no longer meets an unreached count. In `FLOW`, so co-op guests get it. | Case 2: failed stop, skip, double settle, real win, won run short of the goal. |
| 07.97 Payout depth | `wkBossDepth()`: a zone boss pays `20 + 5 × bosses actually beaten before it`. Danger depth unchanged. | Case 2; `map-progression.cjs` passes. |
| 03.09 Heart Root and heals | `healMates(me)`: the buyer and allies living in the same run. Never a rival, even one in the same shop. A healthy buyer cannot buy heals because a rival is wounded. The heal price ladder is per side (`healBook`). Guest shop data and the heal tab use the same recipients. | Case 3: the audit's input (both at 90/100, 100 gold, x5): buyer 105/115, rival 90/100. Every heal item; ally sharing; ladder isolation; solo ladder unchanged. |
| 02.28, 02.31 Partner ticket | A partner's ticket stays its owner's. It is reserved at departure (owner count drops, never enters the traveller's bag), spent on accepted entry, and returned to the owner on refusal or if the traveller drops on the way. If the owner is away at that moment it waits in `g.mwOwed` and joins their bag when they come home. No ticket anywhere, or an owner who is away: refused before departure. | Case 4: payload, full destination refusal, accepted entry, drop on the way, refusal with the owner away, unauthorized use. `invasions.cjs` 58/58. |
| 02.44 Three-seat FFA | `invasion-rules.js` accepts three-seat FFA like the embedded copy. | `invasion-rules.test.cjs` 10/10. |
| Startup errors | "Can't start" now says which part failed: engine missing (CDN and site copy) or 3D graphics unavailable (renderer error text). `window.__bbiBoot` records `three: cdn/site/none` and `gl`. | Public site in the cloud test browser: "Startup check: 3D graphics unavailable · engine from CDN · Error creating WebGL context." The Task 9 "Can't start" there was WebGL, not the CDN. |
| Lobby wording | Co-op lobby (before and after joining) and the guest's shop view say each player has their own wallet and shop, and room gold goes to every ally's wallet. Quick-match wording untouched. | Text change. |
| P0 public join diagnostics | Campaign room link (`p2pJoin`) counts each stage separately: link server, direct (tries, timeouts, host unavailable, opened, inbound), relay (library, servers reached, subscribed, hellos sent and heard, host answers, link opened) and whether the other side was heard. The guest's waiting message names the failing stage and says the relay failed only when the relay shows it. Lobby shows a live "Connection check" line and "Copy connection report" (`window.__bbiNet()`). No room code or peer ids are recorded. | `tests/join-diag.cjs` (all pass): direct join with both player counts, a room transition and a 3 s link loss; relay-only join; host off the relay; guest off the relay; a code nobody hosts. |
| Pilots and low walls | The jsdom pilots hop low walls and pits when no walking path exists (`tests/nav.cjs` second search, `tests/mw-lab.cjs`). Never in Possession. Bounty buttons are found by their mark (`tkBtn`). The honest Eviction button is checked as off with no invader before the refusal branch is exercised. | `matches.cjs` ffa3 and teams now pass. |

### Design defaults used (open decisions)

- Possession tie at the end of a run: the hero of that moment, then turn order. The Chairman counts as one boss toward the goal.
- Boss payout depth counts victories; danger counts every boss behind you.
- Co-op keeps the party heal: allies in the same run share every heal item, Heart Root's +15 max HP included. Only rivals are excluded.
- A partner may still use the owner's ticket while the owner is home, because the run owner cannot leave while their partner holds the run (02.30 is not changed).

### Commands and results

Node 22, jsdom 26.1, three 0.128.0, `NODE_PATH` set to them.

- `node tests/audit2-cases.cjs` pass (33 checks). On `f1b04f7` case 1 fails.
- `node possession-rules.test.cjs`, `invasion-rules.test.cjs`, `campaign-map.test.cjs`, `door-votes.test.cjs`, `arena-rules.test.cjs`: 14, 10, 19, 20, 8 pass.
- `node tests/join-diag.cjs` pass.
- Pass: `solo-smoke`, `stops`, `map`, `map-progression`, `group-modes` (108), `group-online`, `invasions` (58), `coop-workshop`, `coop-bots`, `coop-duos`, `reconnect`, `result-sync`, `door-votes-online`, `MODE=ffa3 matches`, `MODE=teams matches`.
- `possession.cjs`: first match passes (27 checks). The rematch's hero-time wait times out the same way as Task 9's logs: the hero's Inspiration pick stays open in the shared simulation while the pilot sees none.
- `duel.cjs`: still fails, at different steps from run to run. Four runs passed 30, 17, 30 and 23 checks. Two reached the Bounty step (its button code is now found by the mark, and the test waits for the match bar to redraw). The others timed out with the guest's pilot stuck far from a door in the Crawl, or while all clients settled a step (40 s). `MODE=pvpve matches`: now gets past the second room (Task 9 failed there). In three runs it reached "P2's death is final" once; the wait for all clients to settle the next step timed out intermittently (40 s). Its script helper now treats a finished match as settled, as `possession.cjs` does.
- Browser and Workshop suites (`workshop.cjs`, `progression.cjs`, `duel-browser.cjs`) were not rerun here.

### Still open

- Natural-clear coverage for Duel, three players, FFA and Teams through the final with builds kept: not added. The pilots cannot reliably beat bosses or the Chairman (Task 9 metrics), so this belongs with Testing 1. The assisted Duel fixture is kept.
- Real two-device public join, player counts, a room transition and disconnect recovery: not done. The cloud test browser has no WebGL and this computer cannot reach the public site. Testing 1 can read the new Connection check line or copy the report from each device.
- The rest of the defect index (P0-01, P0-09, P0-13, P0-29, P1-04, P1-06, P1-07, P1-10, P1-11, P1-30, and the rest of P0-02 and P0-03) is not covered here. Items that belong to Tasks 10 to 17 stay with those tasks.
