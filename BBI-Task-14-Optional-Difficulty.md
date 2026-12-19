# Task 14: Optional difficulty (Wagers, Overtime, Performance Reviews)

Task 14 of BBI-Claude-Tasks-10-18.md, from BBI-Planning-3-Handoff.md section 14. Audit items 14.01 to 14.22 (BBI-Audit-2.md).
All numbers below are provisional and pending Phase 4.5 balancing. Every value lives in `optional-risk.js` (`WAGERS`, `ROOMS`, `OT`, `REVIEWS`).

## What was built

- **`optional-risk.js`** (`OptionalRisk`, pure rules, copied into index.html, checked by `optional-risk.test.cjs`).
- **Wagers.** On entering a Room, the solo player (or a twin co-op host) sees one to three cards before the Room starts: Spotless
  (take no hits, stake 10, 25 back), Deadline (clear in a tested time per Room design, stake 10, 22 back), Workplace Hazard (let the
  Room itself beat 3 foes, stake 10, 22 back). Each card shows the goal, the stake, the return and what losing costs. The Room's
  countdown, clock and foes wait while the cards show; with no answer in 6 seconds of game time the Room starts with no Wager.
  One offer per Assignment. A Wager is only offered where the Room design has a tested objective (`ROOMS`): the Plunge has no
  Deadline (its falls have no tested pace), Crawl holds and some designs have no Deadline, Hazard only where the Room has traps or
  fire. Wagers are personal: the stake leaves that hero's wallet and the return goes back to it, settled once per Room
  (a replayed or reloaded settlement pays nothing; an abandoned Room refunds once). No Wager in Manager, Director or Chairman
  fights, practice or PvP. Available from the first Room of a fresh profile.
- **Overtime.** On a map run, some Assignments (seeded from the map, never the first row, 1 to 2 in the opening bracket) carry
  Overtime. Their door says so before routing ("OVERTIME open: Rush Hour · Danger +1 · Room gold +50% and a bonus pick"), or
  "Overtime here once you finish an Assignment" until the run has finished one. Arriving, a time clock hub offers two gates on the
  same Node: ORDINARY SHIFT (the usual Assignment) and OVERTIME. The choice is kept for the Node. Overtime keeps the
  Assignment's 3 to 5 Rooms, adds +0.5 heat (one danger step), foes x1.15 health, Room gold x1.5 and one bonus pick after the
  last Room (once). Each zone has its own change:
  | Zone | Overtime | Change |
  |---|---|---|
  | The Crawl | Rush Hour | waves arrive twice as fast |
  | Barrage Halls | Splintering Cover | enemy fire breaks flipped tables three times as fast |
  | The Crucible | Dry Spell | grass catches fire twice as easily |
  | Drum Vaults | Double Time | the beat runs 12 BPM faster |
  | The Plunge | Deeper Shaft | one more floor per shaft |
  | Mothlight | Infestation | the swarm spawns 40% more often |
  | Trial Halls | Armored Audit | ordinary guards come armored (not elites) |
  | Trap Vault | Lockdown | relic timer 120 s instead of 150 s |
  In co-op the time clock is a shared ballot under the door-vote rules (Task 8).
- **Performance Reviews.** Once a profile has beaten an opponent's ordinary version, a second door stands beside that fight's door
  on later runs: PERFORMANCE REVIEW, showing the changed arena and pattern and the extra pay (shards +25%, gold +50% for Managers
  and Directors). The ordinary door is always there. Bespoke examples, one per tier:
  - Manager, the Haymaker (Crawl): no cover in the arena; every slam lands as a line of three circles.
  - Director, the Belfry Keeper (Crawl): the four pillars are gone; every charge turns and charges again.
  - Chief Executive, the Chairman: from phase 2 he often runs a second zone trick at once, as in phase 4.
  The record (`META.risk`: beaten, Reviews passed, unlocks) saves with the profile. Older saves migrate their proven Directors (from
  the Workshop's refund marks) and the Chief (a recorded win), never a Manager. Review pay settles once per profile through the
  Workshop's events; the Review's gold once per Node.
- **Discovery combinations.** Two Wagers in one Room unlock after any discovery (a Task 15 secret in `META.disc`, or a Task 13
  Mystery discovery in `META.mys`). A Wager inside Overtime unlocks after a deeper Task 15 secret or two discoveries in all.
  This mapping is a design default for review. Contradictions are refused with a reason (two clocks: Deadline inside Trap Vault
  Lockdown; a Review stands alone). A later task can add its own rule through `riskDiscHook`.

## Review coverage by opponent (14.16)

Only the three examples have a bespoke Review. The other fourteen opponents have none yet, and their fights show no Review door
(no stat-only version is labelled a Review).

| Opponent | Review |
|---|---|
| Manager, Crawl (Haymaker) | yes: arena + pattern |
| Managers of Mothlight, Crucible, Trial Halls, Barrage Halls, Drum Vaults, Plunge, Trap Vault | none |
| Director, Crawl (Belfry Keeper) | yes: arena + pattern |
| Directors of Mothlight, Crucible, Trial Halls, Barrage Halls, Drum Vaults, Plunge, Trap Vault | none |
| Chief Executive (Chairman) | yes: pattern |

## Audit items and evidence

| Item | Evidence (tests/risk.cjs unless noted) |
|---|---|
| 14.01 | fresh profile, first Crawl Room: Spotless and Deadline cards shown |
| 14.02 | each zone's first Room offers exactly what `ROOMS` allows; Plunge Deadline held and refused if forced; none in fights or practice |
| 14.03 | card text: stake, goal, return, loss |
| 14.04 | stake from own wallet, win pays 25 once, loss pays nothing, hit loses Spotless, reload settles once; co-op: guest's Wager moves only the guest's wallet |
| 14.05 | Overtime door line before routing; closed before the first Assignment |
| 14.06, 14.10 | time clock: ordinary shift and Overtime on the same Node; nothing settled there; ordinary shift plays as usual |
| 14.07 | Overtime keeps the Node's Room count (3 to 5) |
| 14.08 | each zone's change measured against the ordinary shift (eight checks) |
| 14.09 | heat +0.5, foes' health x1.15, Room gold x1.5, bonus pick once |
| 14.11 | no Review door before the ordinary win |
| 14.12, 14.17 | Review door beside the fight's door with changes and pay; ordinary door kept |
| 14.13, 14.14, 14.15 | Haymaker (no cover, slam x3), Keeper (no pillars, double charge), Chairman (second trick in phase 2), each against the ordinary fight |
| 14.16 | coverage table above, printed by the test |
| 14.18 | none unlocked on a fresh profile; a Task 15 secret unlocks two Wagers; a Mystery discovery added unlocks Wagers in Overtime |
| 14.19 | Spotless + Workplace Hazard together, 20 staked |
| 14.20 | Trap Vault Overtime offers no Deadline (two clocks); without the Discovery no Wager in Overtime |
| 14.21 | co-op lab: host at the ordinary gate, guest at Overtime, 1-1 goes to the guest; wallets untouched |
| 14.22 | Review shards +25% and gold once, record once, replays add nothing; Overtime gift once; Wager settles once |

## Commands and results (on main ec53570 plus this change)

```
NODE_PATH=<node_modules with jsdom 26 and three@0.128.0>
node --test *.test.cjs                 145 pass, 0 fail (optional-risk.test.cjs 14)
node tests/risk.cjs                    53 checks pass (solo 47, co-op lab 6)
node tests/stops.cjs                   all pass
node tests/map.cjs                     all pass
node tests/map-progression.cjs         all pass
node tests/door-votes.cjs              60 pass
node tests/door-votes-online.cjs       19 pass
node tests/services.cjs, secrets.cjs, mystery.cjs, rnd-lounge.cjs   all pass
node tests/coop-workshop.cjs           all ok
node tests/group-modes.cjs             108 pass
node tests/invasions.cjs               58 pass
node tests/audit2-cases.cjs            all Audit 2 isolated cases pass
node tests/join-diag.cjs               all pass
node tests/solo-smoke.cjs              every zone plays, no errors
```

Not run: tests/workshop.cjs and tests/progression.cjs need Playwright and Chromium (not installed here). Their settle-once path
is exercised by map-progression, stops and coop-workshop above.

## Also fixed here

A guest's copy of a shared co-op run's start dropped the host's learned secrets (Task 15's `st.map.k`), so a host with secret
proficiency could open exits the guest's game did not. The guest now keeps the cleaned list. The same start now carries the host's
Review record (`st.map.rv`), so every phone offers the same Review doors.

## Gaps and untested scenarios

- Online rollback co-op and guests get no Wager cards yet (left for Task 17); settlement is already per hero.
- Reviews exist for three opponents only; fourteen have none.
- Overtime only on map runs (`?route=map`); the classic crossroads run has Wagers but no Overtime or Reviews.
- All stakes, returns, Overtime multipliers and Review pay are provisional (Phase 4.5).
- The Discovery mapping for combinations is a design default.
- No browser play-through (reserved for Testing 1).
