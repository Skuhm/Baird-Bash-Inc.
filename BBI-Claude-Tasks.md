# BBI • Claude implementation queue

Use the task numbers below in order. Start a new Claude session with the corresponding prompt or paste the batch prompt. Each task is a unit of work with its own evidence. Check the latest commits first so completed work is verified rather than rebuilt.

## Batch prompt

```text
Work in Skuhm/Baird-Bash-Inc. on current main. Read BBI-Claude-Tasks.md. Execute Tasks 1–9 in order under its working rules. Implement, test, commit and push each verified batch to main. Keep going after each task. If blocked, report the specific issue and continue independent work. Preserve other contributors' work. Finish with commit IDs, actual test commands, results, untested scenarios and the deployed build status.
```

## Working rules for every task

- Sync with current main before starting and again before pushing. Respect local changes. Never force-push. If direct push is unavailable, provide the commit and explain the blocker. Avoid parallel edits to index.html.
- Read the relevant files and inspect code and tests before editing. [Campaign brief](BBI-Campaign-Handoff.md) and [map scope](BBI-World-Map-Plan.md) govern campaign routing. [Multiplayer requirements](MULTIPLAYER.md) govern modes. The [deployment audit](BBI-PvP-Deployment-Audit.md) is historical evidence. Follow current requirements when older studies differ.
- [Workshop](WORKSHOP.md), [Charms](BBI-Charm-Progression.md), [Duos](BBI-Duo-Design.md) and [Duo routes](BBI-Duo-Routes.json) describe existing work and experiments. Preserve shipped behavior and existing saves. Never repeat the 10× cost increase or implement optional experiments as part of this queue. Use real campaign powers and Charms for multiplayer modes that require them. Keep the documented Arena exceptions.
- Keep a playable default campaign. Exercise incomplete map destinations in tests only. Leave story, new stop types, reward tuning and speculative mechanics open. No change to the art generator.
- Implement and run the relevant regression tests. For each task report the commit, exact commands, evidence, outstanding failures and what still needs device verification. Distinguish simulated tests, independent clients, physical devices and public deployment. Keep any private session data out of Git. A lobby connection alone cannot prove a mode works.
- Verify prior work before depending on it. If a prerequisite is missing, fix it first or identify the blocker and continue independent work. Commit and push verified changes to main in reviewable batches. When everything already passes, report the evidence without creating an empty commit.

## Task 1 • Real campaign Duel

```text
Read BBI-Claude-Tasks.md and follow its working rules. Execute Task 1 on current main. Use MULTIPLAYER.md, BBI-PvP-Deployment-Audit.md and BBI-Campaign-Handoff.md. Replace any remaining standalone wave and stat loop for Duel with two independent real campaign runs. Keep the normal opening, controls, room objectives, builds, merchants and wallets. Complete the First playable proof in MULTIPLAYER.md using two independent browsers, bots off. Show different routes, a non-Crawl mechanic, a working Charm and family power, a purchased Visitor Pass, the same damaged enemy on entry, retreat, restored home and matching results. Rematch with hosts reversed. Add tests for missed host results and the old wave or forced timer fallback. Commit and push the tested changes to main.
```

## Task 2 • Invasions and state recovery

```text
Read BBI-Claude-Tasks.md and follow its working rules. Execute Task 2 on current main. Implement and verify the full invasion contract in MULTIPLAYER.md for Visitor Pass, Bounty Notice, Overtime Contract and Eviction Order. Use real run gold. Validate targets and consumption, enemy allegiance, retreat and permanent death. Test stale joins, simultaneous visitors, three hostile sides, empty versus occupied home worlds, reconnect and a boss dying during transfer. Show that damage persists, fees apply once and no rewards duplicate. Commit and push tested changes to main.
```

## Task 3 • Co-op, Teams, three-way, FFA and shared PvPvE

```text
Read BBI-Claude-Tasks.md and follow its working rules. Execute Task 3 on current main. Implement the required Co-op, Teams, three-way, FFA and shared PvPvE behaviors in MULTIPLAYER.md using actual campaigns. Test both Teams settings, alliances, friendly fire rules, shared or independent routes, personal builds, shop purchases, rescue, elimination and reconnect. Use two, three and four independent clients as appropriate. Prove that a surviving world continues and solo saves remain intact. Report each mode separately. Commit and push tested changes to main.
```

## Task 4 • Online Possession and Arena

```text
Read BBI-Claude-Tasks.md and follow its working rules. Execute Task 4 on current main using MULTIPLAYER.md. Demonstrate online Possession with real threats and a role transfer in the same running dungeon. Keep Arena's continuous four-sector map. Test distinct zone encounters and second-room minis, immediate center combat, early center rush, both boss configurations, rival-sector locks, one choice per personal milestone and exactly one contested final pick. Verify elimination and consistent winner screens. Give separate evidence for each mode. Commit and push tested changes to main.
```

## Task 5 • Combat stretches, merchants and standalone bosses

```text
Read BBI-Claude-Tasks.md and follow its working rules. Execute Task 5 on current main. Use BBI-Campaign-Handoff.md and BBI-World-Map-Plan.md. Separate 3–5 ordinary rooms from merchant visits, mini-bosses, main bosses and the Chairman. Preserve each zone's gameplay and existing modifiers. Load every current boss independently of its source zone. Test arenas, tells, movement, camera, cleanup and payout after entering from a different zone. Preserve the existing playable campaign while new routes are incomplete. Commit and push the tested foundation to main.
```

## Task 6 • Branching campaign map

```text
Read BBI-Claude-Tasks.md and follow its working rules. Execute Task 6 on current main using BBI-World-Map-Plan.md and BBI-Campaign-Handoff.md. Implement seeded routing and map navigation with 2–5 lanes and exactly three choices from the start and each nonfinal boss, including minis. Freeze the victory bracket at run start. At 0, 2, 4, 6, 8 and 10 victories use 3–8 stretches and exactly 2:2, 3:2, 3:3, 4:3, 4:4 and 5:4 mini-to-main counts, plus the Chairman. Test both sides of every threshold, all reachable paths, convergence, resume and duplicate victory events. Keep unfinished destinations in fixtures only. Commit and push tested changes to main.
```

## Task 7 • Progression and build integrity

```text
Read BBI-Claude-Tasks.md and follow its working rules. Execute Task 7 on current main. Read BBI-World-Map-Plan.md, WORKSHOP.md, BBI-Charm-Progression.md, BBI-Duo-Design.md and BBI-Duo-Routes.json. Verify the starting Inspiration and reconcile room, stretch, merchant, mini, main and final payouts. Test interruption, reconnect, repeat kills, prior saves, refund marks and merchant triggers. Check automatic Workshop benefits across Survivability, Opportunity and Discovery. Exercise all 12 Duos with compatible Charms and record when a short run can first use a Duo. Preserve existing prices. Keep rewards attached to activities. Fix regressions, leave tuning open, and commit and push tested changes to main.
```

## Task 8 • Shared map and door votes

```text
Read BBI-Claude-Tasks.md and follow its working rules. Execute Task 8 on current main using BBI-World-Map-Plan.md and MULTIPLAYER.md. Use the base campaign's map and doors for shared navigation. Majority decides and guests win ties. Prove the two-player split, three-player majority and four-player 2–2 guest-backed outcome. Synchronize one transition despite late input, disconnect or reconnect. Preserve independent runs, personal purchases and rewards. Report unresolved multi-guest ties or splits with no majority without inventing a permanent rule. Commit and push tested changes to main.
```

## Task 9 • Integrated verification and deployment check

```text
Read BBI-Claude-Tasks.md and follow its working rules. Execute Task 9 on current main. Run the solo, Workshop, Charm, Duo, map, co-op and multiplayer suites. Repeat MULTIPLAYER.md's playable proofs on the integrated build. Exercise short and maximum-length routes in the available test harness and identify any test-only content. Measure time to first Duo, healing, damage, fight duration and shards per minute without retuning. Fix regressions, rerun affected checks and push tested fixes to main. Verify the served build at https://skuhm.github.io/Baird-Bash-Inc./ and repeat a real guest join and gameplay check there. Report commit IDs, build identity and a passed, failed, partial or untested table per mode. Identify any release blockers and distinguish public results from local tests.
```
