# Accessibility repair and verification

## Live release and test corrections · December 24, 2026

**Emerald · [PR #4](https://github.com/Skuhm/Baird-Bash-Inc./pull/4) merged at [d66645d](https://github.com/Skuhm/Baird-Bash-Inc./commit/d66645de2b84d8f4d370e73fb405a6b3378c9ae7) · [Pages run](https://github.com/Skuhm/Baird-Bash-Inc./actions/runs/51704174064) · [Play](https://skuhm.github.io/Baird-Bash-Inc./)**

This entry supersedes the release hold and the test follow-ups in the earlier entries. GitHub reported a successful publication. The merge introduced no file differences from 47e7f48. The public HTML was 2,920,841 bytes, SHA-256 `2cfb16c089958aae5b14b06ee77d55f875729c2d30f55025762645361bb5c9a5`, the page tested below. The follow-up changes only four test files and this record. No game, architecture or L8 changes in that follow-up.

### Player entry and multiplayer

- **Live game, Chromium 143, Playwright 1.62.1, disposable profiles.** The public URL returned HTTP 200 and WebGL initialized. At 375×667, touch automation selected Full Assist and reloaded, started Easy and chose an Inspiration. Resume after another reload preserved the run ID, hub, route position, HP, wallet, Inspiration, charm slots, door destinations, shard balance and Full Assist.
- **Live layout.** With the largest text, Full Assist and Just move set through the game's test hooks, the on-screen text, movement pad and confirmation controls passed at 320×568, 568×320, 375×667, 844×390 and 390×844. Remapping Jump to Q through Settings updated the controls guide immediately and after reload.
- **Public multiplayer connection unresolved.** Two independent Chromium contexts reached the online co-op lobby and a host created a room. Two public attempts could not complete the join. WebSocket attempts to the backup brokers returned HTTP 503 or closed before connection. In a local signaling diagnostic the clients exchanged WebRTC offers and answers, but no direct channel opened. This environment cannot establish the cause on a player's network.
- **Local relay passed.** Both pages loaded the public build. A test harness supplied local peer registration and routed the fallback WebSocket traffic to an isolated Aedes MQTT broker. The first short join ended after 45 messages, below the harness threshold of 50. A longer run selected Family recovery, Standard for seat 0 and Full Assist for seat 1. Both players picked opening cards and passed step 450. The broker counted 112 messages. All four common state hashes matched, with zero desyncs or page errors. This isolates co-op gameplay from external connectivity.
- **Physical-device acceptance remains open.** No phone pair or remote device lab was available. Use [the device checklist](BBI-Testing-1-Device-Checklist.md) with disposable profiles. On the public game try separate Wi-Fi and cellular connections. Check host and guest roles, different private assists, shared Family rules, movement, a room transition, and reconnection. Record connection diagnostics without room codes. Hardware controls, haptics, screen readers and mixed-skill play remain unverified.

### Test corrections and controls

The original suites on the release reproduced seven failures. A preliminary Twin Lessons fixture that set levels before the boss prizes still failed because later picks changed the build. The final check reads the levels at the point of the offer. The test changes preserve the gameplay requirements. The timer checks now run on both floor sizes. All simulation results here used Node 24.24.0 and jsdom 24.1.3.

| Suite | Before | After | Evidence |
| --- | --- | --- | --- |
| [Risk](tests/risk.cjs) | 46/48 | 48/48 | The default 4× floor has a 210-second Vault timer, 168 in Lockdown, and nine ordinary Keeper pillars. The original floor has 150 seconds, 120 in Lockdown, and four pillars. The reviewed Keeper still has zero pillars and a second charge. |
| [Objective HUD](tests/t1-hud.cjs) | 9/13 | 26/26 | Thirteen checks per floor. Vault deadlines are 210 and 150 seconds, with 190 and 130 left after 20 seconds. Hold the Light expires at 60 and 40 seconds. Verified reset, last-second text and expiry against the expected time. |
| [Map progression](tests/map-progression.cjs) | 32/33 | 33/33 | [Twin Lessons](WORKSHOP.md) rechecks the build after preceding picks. Flare Finisher and Chill leveled at the Vault, then Flare Finisher and Riptide at the Keeper. Both awarded exactly 10 gold. The test now ranks eligible base powers independently at offer time, checks their names and actual level changes, and separately exercises the tie rule. |
| [Duel](tests/duel.cjs) | Recorder missed the entry under clock skew | 43/43 | The observer is armed before the host can send. Both clients must agree on the settled arrival. In the complete run both reported step 11,345. All 74 samples agreed and grub 51 stayed at 18.866 HP on steps 11,344–11,346. Both directions completed without desync. |

**Negative controls.** In a two-page Duel probe with 120 ms added to the guest's test clock, the old test started recording at 208 and had no surrounding samples. The revised test captured 75 steps, including 199–201 around arrival 200, with the same enemy on both pages at 13 HP. An aligned run passed around 191. A disposable HTML copy used an incorrect Vault multiplier, a longer Hold deadline, a missing pillar and reversed power tie precedence. The revised suites rejected all seven affected checks, including the isolated Twin Lessons check. No fault was committed.

Run from the repository root with the existing dependencies.

```sh
node tests/duel.cjs
node tests/risk.cjs
node tests/t1-hud.cjs
node tests/map-progression.cjs
```

**Duet independent review prompt**

```text
Read current Skuhm/brAIn AGENTS.md and projects/BBI.md. Review the BBI release and the four test corrections against d66645d. Verify the public page hash and no runtime change in the test update. Independently run both Duel directions, the guest-ahead timing control, both floor sizes, and Twin Lessons at both boss stops. Preserve the seven original failures and earlier closures. Distinguish simulation, local broker, public transport and physical-device results. Report exact builds and any remaining blockers. Read-only review.
```

## FFA winner's return · December 24, 2026

**Emerald · [implementation 7f9b5bf](https://github.com/Skuhm/Baird-Bash-Inc./commit/7f9b5bfcf3ad7036ece60d7a33872219a8506d7c) · [PR #4](https://github.com/Skuhm/Baird-Bash-Inc./pull/4)**

This entry supersedes the open terminal-return item below. The [parent](https://github.com/Skuhm/Baird-Bash-Inc./commit/baa30b756fe2ed46da7a96552fffa96c8bb460b4) already contained the accessibility, Trap Vault and FFA observation changes. Integration base was fb4a675. The game page tested here has SHA-256 `2cfb16c089958aae5b14b06ee77d55f875729c2d30f55025762645361bb5c9a5` and Git blob `d95d27c21d14ec4c97f37f8d07f58d6097c5fd69`. All 17 PR files and eight unchanged test helpers or suites at the implementation matched the local copies byte for byte.

### Repair and negative control

The last rival could fall on the final step of a four-step block. The game sent the visiting winner home on that step. The next step performs the arrival, but the result screen stopped simulation first. On the parent, the strengthened test failed when the expected arrival and the exclusive settlement cutoff were both 204. A repeat failed at 208.

The [game](index.html) now waits only when a confirmed FFA winner was just sent to their home on the last settled step. It keeps sampling inputs and skips the view switch while waiting. The ordinary arrival and settlement code runs. The original first decisive block still determines the winner and elimination list. No score, transfer payload, simulation cutoff, timeout, architecture or L8 changes.

- [Seven single-page cases](tests/ffa-bounty-controls.cjs) passed. The [unchanged verifier](tests/ffa-bounty.cjs) required the send, settled home event and inventory-bearing arrival. A separate check found the resident at home with one of two notices left. The test rejected all 12 corrupted records.
- In the delayed case the test withheld new remote input for six frames at cutoff 204, then supplied exactly one more block. Knockout 203, arrival 204, final cutoff 208. No additional input was needed. In a separate scoring probe the returning winner was knocked out at 209 after the rival fell at 207. The result still showed the winner standing at 207 and excluded that later knockout.
- A separate three-page simulation used the match test's lobby and seed 1022, 60 ms one-way delay, ±12 ms jitter and 2% configured loss. For this timing probe only, the fixture supplied P2 two Bounty Notices, put P3 in Mothlight Hollow and knocked P1 out. P2 used the real Bounty button. Once all three had settled entry, the fixture knocked P3 out on the last step of a block. Absolute steps vary with scheduling.

| Three-client timing probe | P2 entered | P3 out | P2 home | Exclusive cutoffs | Winner |
| --- | ---: | ---: | --- | --- | --- |
| Parent | 117 | 207 | Missing on all three | 208 / 208 / 208 | P2 |
| Repair, first run | 120 | 215 | 216 on all three | 224 / 224 / 220 | P2 |
| Repair, repeat | 114 | 207 | 208 on all three | 220 / 224 / 212 | P2 |

Both repaired runs also checked the hunter in the actual home world on all three clients. Each retained exactly one notice. No client reported a desync. The original short-visit observation issue remains distinct from this missing return.

A four-client variant repeated the probe with P4 as the hunter. All four recorded entry at 118, knockout at 211 and P4 home at 212 with one notice left and zero desyncs. Two additional controls had no traveller. With remote input capped at 56 and eliminations on step 55, both the parent and the fix immediately awarded P1 the win when the other two fell, and a draw when all three fell. Neither needed another block.

### Regression evidence

Tests used Node 24.24.0, jsdom 24.1.3, Three r128 and Playwright 1.62.1 with Chromium 143. Network tests used simulated links. Campaign tests exercised the full game logic with Full Assist and Just move on fresh profiles. The two campaign logs matched the prior Vault repair logs byte for byte.

| Check | Result |
| --- | --- |
| [Campaign](tests/assist-campaign.cjs) | Seed 1 won 14 rooms, including 3 Vault rooms, in 40,832 steps. Seed 4 won 20 rooms, including 10 Vault rooms, in 76,203 steps. No room losses. Both cleared all four Chairman phases and recorded one victory. |
| [Guided Vault](tests/assist-vault.cjs) | All 8 rooms passed across seeds 1–4. |
| Standard and saves | 360/360 snapshots matched fb4a675 in three batches. In Chromium a hub save made on fb4a675 resumed with identical sampled gameplay fields on both builds and Standard / Classic selected. A repeat also resumed that hub profile on the older build after a candidate reload with the same sampled fields. |
| [Layout](tests/assist-layout.cjs) | Largest-text overlay passed five viewport sizes. Remapped Jump persisted after reload. |
| Assistance | 11/11 rules. 70/70 solo. |
| Family | 48/48 co-op, 28/28 online Family with 50/50 matched samples. Rollback replay restored the same position and hash 2815565619. The payout replay kept 70/80 shards after one payout. 25 settled samples matched. |
| Invasions and group modes | 44/44 assist invasion, 66/66 invasion, 108/108 group modes. |
| [Full FFA](tests/matches.cjs) | **22/22**. The normal three-client test independently hit the boundary. P2 used the Bounty button at 10,778. All three recorded entry at 10,782, P3 out and P2 sent home at 10,887, P2 home at 10,888, cutoff 10,892. P2 won on all clients, with zero desyncs or page errors. The only notice was spent on entry. The simulated links dropped 186 messages. |
| Other full matches | 29/29 Possession and 13/13 Teams. Duel 42/43 on the first run, 43/43 on the unchanged repeat. |

The full FFA run used the existing scripted pilots, shop purchases and test aids described in the match suite. The final elimination was not scheduled to hit this boundary. These are the settled transfers on all three pages, with inventory in ticket order.

| Step | Action | Route | Bag |
| ---: | --- | --- | --- |
| 10,781 | Send visitor | P2 to P3 | 0100 |
| 10,782 | Accept visitor, ticket 1, mark seat 2 | P2 to P3 | 0000 |
| 10,887 | Send home | P3 to P2 | 0000 |
| 10,888 | Arrive home | P3 to P2 | 0000 |

### Duel observation gap

The first [unchanged Duel suite](tests/duel.cjs) lacked the three required samples around the Visitor Pass entry. It identified grub 59 at 22.827 HP on step 11,316. The saved arrival was step 11,336. The test needed 11,335 through 11,337. Its recorded series started at 11,338 and ended at 11,408 with the same HP. The test correctly failed for incomplete proof. Agreement on the room or the winner alone cannot establish continuity.

On the unchanged repeat, the clients agreed across all 75 recorded steps. Enemy health stayed at 1,805.7 across steps 13,775–13,777, with arrival at 13,776. Both Duel matches completed and the suite passed 43/43. This does not erase the earlier missing evidence.

A separate two-page timing probe isolated a way to lose that evidence. It provided a pass, set up a Mothlight enemy with 13 HP, started a parallel observer, then advanced the guest clock by 120 ms with the existing test hook before invoking the usual observer and clicking the real pass button. The stock [foeWatch](tests/mw-lab.cjs) starts two steps after the larger client frame. Duel also filters transfers relative to that larger frame.

| Build | Host / guest steps at click | Arrival | Observer start | HP before / at / after on both pages |
| --- | --- | ---: | ---: | --- |
| baa30b7 | 186 / 194 | 190 | 196 | 13 / 13 / 13 |
| 7f9b5bf | 183 / 188 | 187 | 190 | 13 / 13 / 13 |
| 7f9b5bf, no clock offset | 186 / 186 | 190 | 188 | 13 / 13 / 13 |

The ordinary observer missed all three samples in each skewed case and captured them in the aligned case. The early observer captured all three throughout. This demonstrates a pre-existing recording gap. The first full run independently confirms late recording from its saved arrival and first sample. It did not retain both click-time clocks or the missing health values. An initial diagnostic fixture used an invalid room initializer and was discarded before the Mothlight probe. No Duel source or helper changes. Recommended follow-up is to start observation before the clients diverge and match the actual settled entry on both pages while still requiring every health sample.

### Repeat and review

From the implementation checkout with the test dependencies available, run the following. The parent run should fail on the missing return. The remaining commands target the candidate.

```sh
git show baa30b7:index.html > /tmp/bbi-ffa-parent.html
BUILD=/tmp/bbi-ffa-parent.html node tests/ffa-bounty-controls.cjs
node tests/ffa-bounty-controls.cjs
MODE=ffa3 node tests/matches.cjs
MODE=teams node tests/matches.cjs
node tests/duel.cjs
node tests/possession.cjs
node tests/assist-campaign.cjs
node tests/assist-vault.cjs
```

Physical touch, controllers, screen readers, haptics, mixed-skill play and real network transport remain unverified. Preserve prior closures and the seven historical assertion discrepancies documented below. This record describes the tested source. Check the PR and the live site's bytes separately for release status.

**Duet independent review prompt**

```text
Read current Skuhm/brAIn AGENTS.md and projects/BBI.md. Independently review Skuhm/Baird-Bash-Inc. PR #4, implementation 7f9b5bf against baa30b7. Use the new test on both pages, check a three-client final-step knockout, one-block completion after delayed input, actual home inventory, and first-block scoring if the winner falls later. Replay both campaign seeds and relevant multiplayer controls. Report exact builds, failures and device gaps. Preserve unrelated work and prior closures. Read-only review.
```

## Three-player Bounty verification · December 24, 2026

**Test-only update by Emerald. Candidate remains held.** The game page is unchanged from [a0daae8](https://github.com/Skuhm/Baird-Bash-Inc./commit/a0daae85bd9958b48e42834614f1d8e9c1e9b548). I ran the same tests against that page and its [c7d1e3c parent](https://github.com/Skuhm/Baird-Bash-Inc./commit/c7d1e3c2463dbebb5df1a55edd6b4dca40fcccbb). Their SHA-256 hashes are recorded below in the Vault and earlier verification sections. No simulation, ticket rules, network settings, timeouts, architecture or art changed.

### Original failure and finding

The original [FFA record](https://github.com/Skuhm/Baird-Bash-Inc./blob/a0daae85bd9958b48e42834614f1d8e9c1e9b548/BBI-Accessibility-Verification.md) recorded a timeout after 17 checks while waiting for P2's displayed world to switch. The saved per-client event logs resolve the entry question. All three record P2 arriving on ticket 1 in P3's run at step 11,737, P3 eliminated at 11,750, then P2 home at 11,751. Settlement cutoffs were 11,760, 11,760 and 11,756. All clients declared P2 the winner with zero desyncs. The saved failure JSON has SHA-256 `234206be214ec25cfe975a3927a084e3d4f4b510a6419882c0e9b097c2d931c3`. Its terminal snapshot alone lacks the live mark and exact display timing.

The engine can settle arrival and match end together. In `mwAfterSim`, a result stops processing before `mwSwitch`. The [match test](tests/matches.cjs) now stops waiting on a world switch or match end. [Verification](tests/ffa-bounty.cjs) requires the requested mark, one new accepted entry on every client, the mark and ticket captured directly at spawn, the exact inventory change, the elimination, a settled return and matching winner. Transfer observations from replayed steps count only if tied to settled events. A win alone fails.

### Evidence

| Final three-client test | Checks | Accepted | Target out | Hunter home | Simulated packets lost |
| --- | ---: | ---: | ---: | ---: | ---: |
| Held page a0daae8 | 22/22 | 12,295 | 12,465 | 12,466 | 260 |
| Parent page c7d1e3c | 22/22 | 10,375 | 10,438 | 10,439 | 209 |

Both runs requested `V,2,13`. On each client P2 carried one notice at departure and none upon entry or return. The live ticket was 1 and mark 2 (P3). Both runs showed the rival world, agreed on P2 winning and reported zero desyncs. In the parent run P3 also logged an earlier send at 10,433 without a matching settled event. It supplied no credit toward the return check.

**Outstanding return evidence.** During development a full run of the held page recorded entry at 10,426 and the target's elimination and return send at 10,759 on all three clients. The exclusive cutoff was 10,760 on all three. The match finished without a settled home arrival. The verifier rejected this record. The separate parent run completed entry at 11,363 and return at 11,442. I separated entry and return reporting so a missing receipt cannot suppress the winner or desync checks. Replaying both saved records through the final verifier preserved those outcomes. The two successful final runs do not clear this timing case.

The [separate controls](tests/ffa-bounty-controls.cjs) used the single-page FFA lab, seed 1022 and two purchased notices to expose double charges. The local hunter is seat 0, the target seat 2. Shop funds and exact knockout timing were scripted. Both builds gave the same outcomes.

| Control | Result |
| --- | --- |
| 13-step visit, 24 frames of remote input withheld | Accepted at 129, target out at 142, return at 143. No rival view. The old display condition was never true. |
| Same timing, prompt inputs | Same settled events, rival visible at 132. |
| 80-step visit with delayed inputs | Rival visible at 146. The hunter moved 4.69 units in the commanded direction. Target out at 205, return at 206. |
| Wrong mark and stale target | No accepted visit. Both notices kept in each case. |
| Last step of a settlement block | At 203 the hunter was sent home. The match stopped with cutoff 204. No settled receipt. The verifier rejected the incomplete evidence. |

The last case was first exposed by the sustained control at a different step. The absolute steps can vary with test initialization. I retained it as its own negative test and aligned the positive controls to the original arrival's position within a four-step block. A terminal send without a receipt can still fail full verification. This is an evidence limit at match end. It does not establish an inventory or gameplay loss.

On disposable copies of a full three-client run the final verifier also rejected 13 faults, including a missing client, duplicate seat, peer-specific mark error, missing home transfer, inventory mismatch and different reported winner. Each build rejected 11 corrupted records covering a win alone, absent or duplicate entry, wrong mark or ticket, no spend, double spend, missing return, wrong winner, desync and an unsettled outcome. The unchanged invasion suite passed 66/66 on the held page.

### Reproduce and review

Run both FFA commands with the existing test dependencies. Use `BUILD` with an absolute path to select the control page. The three-client fixture uses simulated links with 60 ms delay, ±12 ms jitter and 2% configured loss. The test evidence includes the request and each client's settled events and transfer observations under `ev.bounty`.

```sh
node tests/ffa-bounty-controls.cjs
MODE=ffa3 node tests/matches.cjs
node tests/invasions.cjs
```

Physical controllers, mobile touch and separate devices over a real network remain unverified. The seven historical assertions and previous closures retain their earlier status. Keep the branch held for owner review.

**Duet independent review prompt**

```text
Read the latest brAIn AGENTS.md and this BBI verification record. Review the test-only change on claude/project-thread-7gn16u against a0daae8. Confirm the game page is byte-identical. Run both FFA commands on a0daae8 and c7d1e3c. Check the short visit and playable sustained visit, stale and invalid entries, live mark, spend, settled return and all three clients' results. Preserve any send without a settled receipt as incomplete evidence. Report findings only. No edits, merge, deployment, architecture or L8 work.
```

## Trap Vault navigation · December 24, 2026

**Targeted repair verified. Keep the candidate held for review.** Emerald made the repair on `claude/project-thread-7gn16u` only. The original [verification at c7d1e3c](https://github.com/Skuhm/Baird-Bash-Inc./blob/c7d1e3c2463dbebb5df1a55edd6b4dca40fcccbb/BBI-Accessibility-Verification.md) is preserved below. Its open Vault case is superseded by the tests here.

| Build | Identity |
| --- | --- |
| Original negative control | [77e2c89](https://github.com/Skuhm/Baird-Bash-Inc./commit/77e2c8964e339ba100296171757f71fccc5b6c83) |
| Held parent | [c7d1e3c](https://github.com/Skuhm/Baird-Bash-Inc./commit/c7d1e3c2463dbebb5df1a55edd6b4dca40fcccbb) |
| Standard comparison | [main at fb4a675](https://github.com/Skuhm/Baird-Bash-Inc./commit/fb4a675dcd1af26e8139d84936d91a76c21c8e0c) |
| Candidate [index.html](index.html) | 2,920,389 bytes · Git blob `03dda1a75c177b83ab878374a3c6c30a10955266` |
| Candidate SHA-256 | `b7d971996876287ec40eda709cd60f14d4fa8727704cecef88b435b505917eae` |

### What changed

The route planner could cross the pit. The hop check kept searching for open floor past a low ledge. The hero walked into the pit, returned to the last safe spot and repeated the same move. In [the game page](index.html), `axSteer` passes its existing automatic steering flag to `axHop`. Only a guided Vault relic goal can now treat a reachable ledge beyond a pit as a landing. The wall, height, range, threat and jump setting checks still apply. The game uses no seed-specific rule, warp, health grant, map change, speed change or new player setting. All other product files are unchanged.

### Reproduction and independent checks

The [focused test](tests/assist-vault.cjs) uses a fresh page per seed, with consecutive Vault practice indices 1 and 2 on that page. It uses Full Assist, Just move and 60 simulation steps per second. Both old pages failed the new delivery assertion. The earlier manual bypass on the parent still worked in 3,435 steps with 84 HP.

| Seed 1 outcome | Original and held parent | Candidate |
| --- | --- | --- |
| First room | 1,737 steps, 92 HP | Same |
| Skull Shaft, second room | 12,677 steps, timeout, 64 HP, no pickup | 2,703 steps, 45.05 seconds, 92 HP, delivered |
| Longest interval without moving over one unit, sampled every 30 steps | 193 s | 1.5 s |

An independent browser replay used local game assets in headless Chromium 143.0.7499.0 with WebGL 2 and a controlled clock. The parent failed through Full Assist → Just move → Practice → Trap Vault → T → Walk to Goal. The candidate required no steering or scripted goal resets on this path. Counting completed steps, it jumped at 1,058, crossed the pit at 1,061, landed at height ⅓ at 1,085, picked up at 1,397 and delivered at 2,703. No page errors.

- Chromium and jsdom both went from 7/8 to 8/8 on seeds 1–4. The other seven browser trajectories matched at sampled points, including HP, hits and completion steps. Seeds 5–8 added eight clears on each build in jsdom with matching results.
- Arrow input canceled Walk to Goal. Selecting it again finished in 2,911 steps with 84 HP. On the original second layout, a movement-only driver with the timed detour finished in 3,257 steps with 79 HP on both builds in both Just move and All controls.
- Disposable probes at the approach requested a jump on the valid ledge. No new jump or dash was requested for manual input, a spot target, a missing relic, a predicted hit, a high or crumbling ledge, a hard wall or a surface that cannot support the hero.

### Full campaign retest

An independent driver and the [campaign test](tests/assist-campaign.cjs) replayed fresh level 1 solo runs in jsdom. They used generated routes, offered cards, normal progression and Walk to Goal. The driver chose doors, declined wagers and used movement axes at single-exit hubs. No steering during encounters, attack inputs, skipped fights, forced clears, retries from a checkpoint or build grants. Durations below are simulated.

| Seed | Held parent | Candidate result | Chairman on candidate |
| --- | --- | --- | --- |
| 1 | Win. Sampled state and event logs matched the candidate | 14 won, 0 lost, 3 Vault rooms, 40,832 ticks, 90/100 HP, 120 kills | All four phases in 111.7 room seconds |
| 4 | Dart Hall timed out at 210 s. Later defeated by Tomb Brute at tick 56,253 | 20 won, 0 lost, 10 Vault rooms, 76,203 ticks, 10/140 HP, 347 kills | All four phases in 315.3 room seconds |

Both wins recorded one run and one win on fresh profiles. The runs included one and five automatic solo Lantern recoveries respectively. Neither reproduced the earlier Chairman stall. Two routes cannot rule it out elsewhere. A watchdog stopped the first seed 4 control after 65 s without progress. A fresh run with a longer observation window reached the in-game timeout and continued to the combat defeat.

**Seed 4 needs a careful comparison.** The routes diverged in room 9. The candidate cleared that room in 59.5 s with a recovery versus 41 s on the parent. The following room drew a different layout. The control's eventual combat defeat cannot be assigned to the navigation bug.

In two isolated diagnostics the driver's in-memory copy kept the old hop routine to preserve the parent's route. Switching to the new hop before room 10 cleared that specific carry path in 33.8 room seconds. Switching after 65 s of observed oscillation near (−2.1, −12.4) at tick 22,200 triggered an immediate jump. The hero landed on the ⅓-high ledge at tick 22,228 and delivered at 22,991 with 32 HP. These diagnostics lasted through the affected room only. They are excluded from the two full victories.

### Regression checks

| Area | Evidence from this candidate |
| --- | --- |
| Standard / saves | [360/360 snapshots](tests/assist-baseline.cjs) against main, in three batches across the campaign and eight zones. A disposable main hub save resumed with identical gameplay fields on main and the candidate, Standard and Classic selected. The availability flag changed from false to true on both reloads. |
| Assistance | [Rules](assist-rules.test.cjs) 11/11, [solo](tests/assist-solo.cjs) 70/70 including all four random Vault draws and the closed No/Yes choice. [Largest text](tests/assist-layout.cjs) passed at five Chromium viewport sizes and Jump remapping persisted. The previous two unseeded Vault deaths have no recorded random stream for exact replay. |
| Co-op | [48/48](tests/assist-coop.cjs). Two [online Family](tests/assist-online.cjs) passes, 28/28 each. Two client pages, swapped assistance, then two pages plus two bots. No mismatches in 95 sampled settled states. |
| Guided multiplayer Vault | A separate two-page Family fixture entered Vault 2 with seed 1022. Both requested the goal. Both reported a win and delivered relic, 79 and 80 HP. All 51 sampled settled states agreed. The clients logged no page errors or desyncs. The simulated link dropped 12 of 460 packets. |
| Persistence | [Rollback](tests/assist-rollback.cjs) matched restored position and hash 1553558497. [Director retry and payout](tests/assist-payout.cjs) kept 40/60 shards through the forced wipe, then ended at 70/80 after one payout. 24 matched samples, 3 of 191 packets lost. |
| Multiplayer controls | [Assist invasion](tests/assist-invasion.cjs) 44/44, [invasions](tests/invasions.cjs) 66/66, [group modes](tests/group-modes.cjs) 108/108, [Duel](tests/duel.cjs) 43/43, [Teams](tests/matches.cjs) 13/13, [Possession](tests/possession.cjs) 29/29. |

**Three-player FFA remains a review item.** The first [ffa3 run](tests/matches.cjs) completed 17 checks before timing out waiting for P2 to enter P3's run on the Bounty. At the stop, all three clients already reported a finished match with P2 winning, no desync and no error flag. P3 was dead in an ordinary room. P2 was home with an empty bag. The test never observed the expected visit and could not check the Bounty mark. This snapshot alone cannot establish whether the entry happened or how the ticket was consumed. The unchanged rerun and a separate parent run both passed 20/20, including the mark and match result. The packet streams varied. This remains intermittent and unclassified, with no evidence linking it to Vault navigation. No change to competitive logic or timeouts.

**Existing discrepancies.** The unmodified [risk](tests/risk.cjs) and [clock](tests/t1-hud.cjs) checks again scored 46/48 and 9/13. The old timer and pillar expectations differ from the default 4× floor. [Map progression](tests/map-progression.cjs) scored 32/33 with one Duo sample per profile. Twin Lessons offered Flare and Chill, then Flare and Riptide. The assertion expects the first pair twice. These are the same seven historical failures. No edits to those tests, timing, balance, rewards or progression. Audit 3, Round 7 and the prior No/Yes closure remain intact.

### Replay and decision

The two new scripts use the existing test dependencies. Node 24.24.0 and jsdom 24.1.3 were used here. The baseline and multiplayer commands are in the previous record. The Family simulation used 70 ms ±15 ms, the competitive runs 60 ms ±12 ms, each with 2% configured loss.

```sh
node tests/assist-vault.cjs
SEEDS=5,6,7,8 node tests/assist-vault.cjs
node tests/assist-campaign.cjs
SEEDS=1 BUILD=/path/to/77e2c89/index.html node tests/assist-vault.cjs
SEEDS=1 BUILD=/path/to/c7d1e3c/index.html node tests/assist-vault.cjs
SEEDS=4 BUILD=/path/to/c7d1e3c/index.html node tests/assist-campaign.cjs
```

The last three commands are expected to fail on those controls. Browser input was automated. Physical touch, controller, speech, haptics, real transport and mixed-skill acceptance remain unverified. The original intermittent network reports lack exact packet captures. Review FFA timing separately and verify on real devices before sign-off. No merge, release, deployment, architecture work or L8 change is authorized here.

**Duet review prompt**

```text
Read the latest Skuhm/brAIn AGENTS.md and projects/BBI.md. Review only the held Skuhm/Baird-Bash-Inc. revision containing this report, parent c7d1e3c, index.html SHA-256 b7d971996876287ec40eda709cd60f14d4fa8727704cecef88b435b505917eae. Independently replay the Vault controls and both full campaign routes. In a separate read-only check, trace the three-player Bounty from request through arrival, mark, spend and match end on both builds. Preserve failed evidence and prior closures. Report observations and blockers. No edits, merge, deployment, architecture or L8 changes.
```

<details>
<summary>Previous verification at c7d1e3c, before the Vault repair</summary>

**December 24, 2026 · Held for review**

Emerald was the sole implementation writer for this pass on `claude/project-thread-7gn16u`. This record covers the candidate in the same tree. Integration and deployment require separate approval. **The remaining reproducible blocker is the Vault guide** in the navigation case below.

| Reference | Identity |
| --- | --- |
| Main control | [fb4a675](https://github.com/Skuhm/Baird-Bash-Inc./commit/fb4a675dcd1af26e8139d84936d91a76c21c8e0c) |
| Original candidate and parent | [77e2c89](https://github.com/Skuhm/Baird-Bash-Inc./commit/77e2c8964e339ba100296171757f71fccc5b6c83), three commits ahead of main |
| Tested index.html | 2,919,968 bytes, Git blob `4648ffed715335908b1011b3fea4e84851f31bdf` |
| SHA-256 | `42fb2aa6d799bcc830f0192619ae83e2249d4bf743c830a0d4f7d6ae10cd1b5a` |

Only the game page, focused assist tests and this record changed. No save format changes, artwork, branch restructuring, Stage L8, main reward work or release actions. All saves and rooms used disposable profiles. Local runs used Node 24, jsdom 24, Three r128 and Chromium 143 with software WebGL. The network tests simulate separate pages and packet conditions.

## Findings and evidence

### A17 · Rollback restored the wrong floor

A pre-fix swapped-role co-op run disagreed on three of 20 sampled states. At step 1920 the two clients disagreed on the guest's safe Vault position (`tvSX` and `tvSZ`). Their difference was (+2.818822, −1.290055), exactly one candidate displacement from the safe-spot search. A matching visible player position alone would miss it.

[The replay regression](tests/assist-rollback.cjs) uses seed 1022, shelter at (−15.65, 13.7), a return to play, entry to Crawl and a replay from the same Vault snapshot. The original candidate restored room dimensions and shape while retaining Crawl's floor collision map. The second rescue landed at (−12.831178, 12.409945). Both paths ended at (0, 20.8) with different safe positions and game hashes. This also failed on the intermediate version immediately before the rollback change.

The simulation now restores `floorCarve` alongside the saved width and depth. The replay agrees on the floor object, rescue position, safe coordinates and full hash. The comparison retains both fields. On the final run both hashes were 1352756997. On the original build the two hashes in one run were 1714101889 and 3492579236. Compare hashes within a run. This explains a reproducible mechanism with the exact observed offset. The random packet stream was not captured, so it cannot conclusively identify the cause of that entire run or the two older mismatches reported by the original author. Keep those older observations open and separate from the closed Round 7 work.

[Online checks](tests/assist-online.cjs) now require an actual rider and carrier link, a carrier knockout, release, a full-party wipe, one restart, all wallets and seats, active write monitoring on both pages, and matching sampled states. The test hits all heroes including bots and samples 40 simulation steps after the wipe before later pickups. An earlier test only hit the human seats. Sampling live wallets at 160 steps also counted gold the bots could earn after recovery. Those development runs failed the earlier assertion. A separate pre-fix repeat ended with exit 137 and contributes no pass.

### A12 · Gifts, wagers and progression

On the original candidate a disconnected hero could keep a post-gift build through a retry while the other player reverted. This could duplicate a charm or create 10 gold. Reversing giver and recipient could lose the item. A second case returned a guest's lost 10-gold wager in the next room under Go on.

- Capture each returning guest once if absent at entry. Restore any disconnected builds with the same retry checkpoint as the active players. Settle current-room stakes before restoring wallets, including when the room ends under Go on. Classic rules retain their original settlement path.
- Bind a charm request to its item and slot, show the item name, check availability and eligibility again, reject duplicate equipment and clear stale requests on retry.
- [Co-op cases](tests/assist-coop.cjs) exercise two and three seats, gold and charms, sender and recipient departure, repeated acceptance, active stakes, retry and Go on. In the wager fixture 30/30/30 became 20/20/30 and stayed there after both losses. Both stakes settled once. The original build failed the four transfer and two disconnected wager controls.
- [Two-client Director case](tests/assist-payout.cjs) forces a wipe and a Crucible boss kill with different prior marks. The wipe kept 40/60 shards. Victory persisted 70/80, with the third distinct mark and refund unlock on the host alone. Replaying the boss event twice paid nothing more. The test reads stored account data in two disposable profiles. A separate scripted timeout before the final floor fix gave no victory, mark or boss reward under Go on.

### A06 · Sluice Pits and Chairman

The original Full Assist used a slash on a 1 HP target and a healthy 20.16 HP mite beside a hazard. Both died with zero trap credit. The room's automatic attacks now leave these targets for the hazard. The positioning helper avoids known damage-producing dash combinations and respects deliberate attacks. Both targets survived the automatic 40-step probe. A deliberate slash still killed the weak target. The Sluice Pits walking fixture cleared. This does not establish that every build can clear every layout.

### A03 and A14 · Reward choice, text and controls

- The previous No/Yes correction is retained. A separate push after highlighting No cancels and leaves the inventory unchanged. Returning and holding toward Yes takes one reward.
- [Layout checks](tests/assist-layout.cjs) use Largest text on Hot Blood at 320×568, 375×667, 390×844, 568×320 and 844×390. The original scroll region overlapped the stick in all five. In the repaired 320×568 view it ends at y436, before the pad at y446. All 11 lines of the family explanation could be brought into view. Short landscape reserves space on the side. Both confirmation targets are reachable.
- Help uses the current bindings for movement, melee, aim, shooting, dash and jump. Rebinding Jump from Space to Q updated the guide immediately and after reload. A separate browser input probe checked Space and Q in play.

### A15 · Private suggestions

A prolonged eligible separation now counts once. Brief separation and staying apart do not repeatedly trigger prompts. Reuniting and separating again can offer catch-up. The co-op control used two separations over 9 game units, with a reunion below 7 between them. The prompt did not move the player. Accept enabled catch-up and Undo restored the previous setting. The original candidate never offered it.

Six additional isolated checks exercised the fall, projectile, missed swing, missed beat, reward delay and timeout paths through their game handlers. All waited for their thresholds. These used controlled events and elapsed-time fixtures. They do not measure real-world suggestion quality.

### A16 · Invasions and agreed rules

The original one-button buddy input could follow a hostile visitor. Rival hits could also ignore protection allowed by the match. [The invasion regression](tests/assist-invasion.cjs) buys the pass, invades, checks both fighters, retreats and starts a fresh solo run. It uses both visitor roles, Balanced, two Casual masks and Unrestricted. Family actions stay disabled.

In the controlled 100-damage melee case, Balanced and Casual mask 1 took 100 with 0.21 seconds of grace and 10 knockback. Casual mask 8 and Unrestricted with Full Assist took 40 with 0.4725 seconds and 4 knockback. I retained the existing one-point minimum for rival hits after personal protection, including at the maximum setting. The lobby discloses the floor. This preserves competitive elimination and leaves ordinary solo protection intact. The original candidate failed six of these 44 assertions.

### Open · Vault navigation during automatic walking

The final broad solo run passed 68/70. Two unseeded Vault cases (indices 1 and 2) ended at zero HP after 182 and 81 seconds, respectively. An earlier build before the floor rollback fix passed all 70 on a different draw. Neither observation establishes a change in difficulty.

A matched follow-up found an independent routing failure on both the original candidate and this build. Across seeds 1–4, all eight room outcomes matched between builds, seven clears and one timeout each. Selecting the Full Assist preset in the UI logic and applying just its individual settings gave the same result. With seed 1, index 1 cleared in 1,737 steps. In index 2 the guide kept requesting the relic, but the hero remained within roughly one unit of the same position for 193 seconds and the room timed out with 64 HP. The hero oscillated near (3, −17.48) while the relic was near (−12.43, −17.58). This was a guided walk, so it does not establish that manual play is blocked. A short manual direction change cleared the same layout in 3,435 steps (57.25 seconds). The two unseeded deaths were not exact replays of this timeout.

To reproduce, use the [solo test](tests/assist-solo.cjs) walking loop, at 60 simulation steps per second. In a disposable page before startup, freeze `Date.now` at `1766500000000` and initialize the following random stream. Run Vault indices 1 then 2 in the same fresh page, with Full Assist and Just move, drawing every 30 steps and reselecting the goal when absent.

```js
let seed = 1;
Math.random = () => {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return seed / 4294967296;
};
```

For the positive control, use the second room's zero-based step number. At step 1800 set `input.moveY=1`. At 1864 set it back to zero and set `input.moveX=-1`. At 1930 release movement and continue following the goal. No combat input, health or progress change is needed. Prioritize a narrow pathfinding review before integration. Keep the confirmed No/Yes behavior closed.

### Chairman evidence and limits

In Chromium, a movement-key driver following the game's goals cleared all four practice phases in 63.58 simulation seconds with 92 HP remaining. The trace included all eight zone mechanics, shield and open states, and no page errors. Separate movement-axis practice controls for seeds 1–3 reached all four phases and won without direct attack, shot, dash or jump inputs.

A deliberately short simulated campaign fixture entered the Chairman fight after settling one Director and granting a generated build of 15 power selections and up to five charms. This was a progression stress case. On seeds 5 and 6 the fight cleared in about 105 and 118 seconds. On seed 4 it ended in defeat during phase 3 at 261 seconds after two recoveries, with about 26,274 of 62,832 boss HP left. Damage was still progressing. The earlier full-run stall remains unverified. No boss tuning changes.

## Final build checks

| Coverage | Result |
| --- | --- |
| [Rules](assist-rules.test.cjs) and [Standard](tests/assist-baseline.cjs) | 11/11, 360/360 matched |
| [Solo](tests/assist-solo.cjs) | 68/70 in broad run. Two Vault losses. Final isolated A06 test 8/8, original candidate 6/8 with both automatic Sluice cases failing. |
| [Co-op](tests/assist-coop.cjs) | 48/48. Supplementary gift, wager, rejoin and stale request matrix 13/13. |
| [Online](tests/assist-online.cjs) | 28/28 twice. Zero differing sampled states out of 16 + 18 + 12 and 19 + 18 + 13. No page errors, reported desync or observed writes outside the game step. |
| [Director payout](tests/assist-payout.cjs) and [rollback](tests/assist-rollback.cjs) | 24 compared states with zero differences, 3 of 206 packets lost. Separate replay hashes agreed, both negative controls failed. |
| [Assist invasion](tests/assist-invasion.cjs), [invasions](tests/invasions.cjs), [group modes](tests/group-modes.cjs) | 44/44, 66/66, 108/108 |
| [Network campaigns](tests/matches.cjs) | [Duel](tests/duel.cjs) 43/43, three-way free-for-all 20/20, four-client Teams with separate runs 13/13, [Possession](tests/possession.cjs) 29/29. These selected suites used simulated 60 ms delay, ±12 ms jitter and 2% loss. |
| [Chromium](tests/assist-layout.cjs) | Five Largest text layouts and Jump remap passed |

The Family sessions used two complete jsdom clients, then swapped assistance roles, then two clients plus two bots, at 70 ms delay, ±15 ms jitter and 2% configured loss. The deterministic probe forces the scenario before random play. The fingerprints are sampled at intervals of 120 frames. Real transport, four independent devices, physical touch, speech, controller, tactile feedback and mixed-skill play remain unverified.

## Regression checks and outstanding controls

- **Standard and saves.** All 360 snapshots matched main across a run and all eight zones. The initial all-at-once process exited 137. Three batches of three completed the same comparisons. A disposable main hub save resumed with matching run ID, room, doors, hero health, ammo, gold, inventory and inspiration in both builds. The candidate selected Standard and Classic. The pre-reload availability flag changed on both reloads. This was one local save state.
- **Legacy risk.** The unmodified test passed 46/48. Expected Lockdown and ordinary times of 120/150 seconds and four ordinary pillars match 1×. The default 4× profile produced 168/210 seconds and nine pillars. The Review still had zero pillars. With the floor selected explicitly and expectations adjusted only in disposable test copies, both profiles passed 48/48.
- **Legacy HUD.** The unmodified test passed 9/13. The old 150-second Vault, 130 seconds remaining and 40-second Hold assumptions correspond to 210, 190 and 60 seconds at 4×. Explicit runs at each floor size passed 13/13, including the last second, TIME UP and dismissal of the clock.
- **Map progression.** 32/33 with one Duo sample per profile on this build. The earlier full sample on an intermediate build also had only the Twin Lessons assertion fail. It assumed Flare and Chill both times. The observed second offer was Flare and Riptide. A controlled equal-rank browser pick increased the two named powers from 1 to 2 and gold from 4 to 14. Chill and Steam remained at 1. The seven historical assertion failures stay visible. No legacy test or balance value was changed.

## Recheck and decision

Run the following from this tree with the existing test dependencies available. The browser check requires Playwright Chromium. The network tests use simulated links. For the Standard comparison, the main control must be available locally as a Git object or via `BASE`.

```sh
node --test assist-rules.test.cjs
node tests/assist-baseline.cjs
node tests/assist-solo.cjs
node tests/assist-coop.cjs
node tests/assist-layout.cjs
node tests/assist-invasion.cjs
node tests/assist-payout.cjs
node tests/assist-rollback.cjs
node tests/assist-online.cjs
node tests/duel.cjs
MODE=ffa3 node tests/matches.cjs
MODE=teams node tests/matches.cjs
node tests/possession.cjs
node tests/group-modes.cjs
node tests/invasions.cjs
node tests/risk.cjs
node tests/t1-hud.cjs
DUO_RUNS=1 node tests/map-progression.cjs
```

**Keep the branch held.** Review the reproducible Vault failure first. Require independent replay of the rollback, economy and competitive controls, a longer campaign trace through the Chairman and real-device acceptance before sign-off. This pass grants no integration, release or expansion of the main backlog. Preserve the closed Audit 3 and Round 7 findings.

</details>
