# BBI campaign implementation brief

Start from current main. Read MULTIPLAYER.md, WORKSHOP.md, BBI-Charm-Progression.md and BBI-Duo-Design.md, then inspect the running game and existing tests. At 1d30bc3 the Workshop, 12 Duos and synergy Charms are already present. Preserve them, existing saves and concurrent work. Do not multiply shard prices a second time. Workshop purchases stay active automatically.

## 1. Prove real campaign multiplayer

Follow MULTIPLAYER.md. At the reviewed commit, Battle in index.html still creates a separate three-stage encounter loop with seven stat upgrades. A campaign zone label on that loop cannot establish campaign play. Use the actual campaign simulation, including a real opening, zone objectives, enemies, controls, builds, purchases and payouts. Reuse this work for routing. Avoid maintaining another set of combat rules for online play.

First demonstrate a real Duel using two independent browser clients with bots off. Choose different routes, earn different builds and show an actual power and Charm effect. Invade a partially cleared encounter using a purchased Visitor Pass. Verify the same injured enemy, hazards and objectives on both clients. Retreat and resume the original encounter. Check ticket consumption, independent wallets, persistent damage, no double payouts, result agreement and a rematch with hosts reversed. Finish the remaining mode checks in MULTIPLAYER.md. Show evidence for each and report any blockers separately.

## 2. Separate combat stretches, shops and mandatory encounters

Use the existing combat rooms. A combat destination runs 3–5 ordinary rooms from a zone. Preserve objectives, room modifiers, physics and controls. Merchants live on the map. Mini-bosses and main bosses each have their own mandatory encounter, selected independently of the preceding zone. Load the correct arena, controls and readable tells even when the player has never entered the boss's source zone. The Chairman ends the campaign and counts separately.

| Confirmed victories at start | Stretches | Mini-bosses | Main bosses | Chairman |
|---|---:|---:|---:|---:|
| 0–1 | 3 | 2 | 2 | 1 |
| 2–3 | 4 | 3 | 2 | 1 |
| 4–5 | 5 | 3 | 3 | 1 |
| 6–7 | 6 | 4 | 3 | 1 |
| 8–9 | 7 | 4 | 4 | 1 |
| 10+ | 8 | 5 | 4 | 1 |

Freeze the bracket when starting a run. Count a campaign win once, at victory. Keep the table data-driven. The current cap is eight zones. Require explicit new encounter counts before extending it.

Use a reproducible branching map with 2–5 lanes and exactly three distinct outgoing destinations from the start and each nonfinal boss encounter, including minis. Every legal path must meet the bracket counts. Each bracket has two more required fights than combat stretches. Scheduling must permit a fork without adding a combat stretch. Exercise unresolved destinations with test fixtures only. Keep pending content and provisional pacing out of the default playable route. Preserve the existing playable campaign while the full route is incomplete.

## 3. Integrate progression and shared decisions

- Start with the existing Inspiration. Powers, Charms, Inspirations and Masteries are eligible rewards across activities. Never make the reward itself a map destination. Keep payout frequency and amounts configurable for later testing.
- Distinguish room clears, stretch completions, mini-bosses, main bosses and the final victory. Reconcile the existing room and boss reward queues before granting any additional payout. Keep Workshop purchase history, first-time marks and refund progress stable when moving bosses. Check that an unvisited merchant cannot consume a benefit.
- Use the normal solo doors and map for shared campaign choices. Majority decides, with ties favoring guests. In a two-player split the guest wins. In a 2–2 split the two guests voting together win. Keep purchases, equipment, builds and personal rewards individual. Preserve independent routing in modes that call for it. Flag unresolved ties among multiple guests for design review.

## 4. Verify and commit

Test every bracket boundary, path reachability, boss convergence, legal outgoing counts, merchant separation and standalone boss loading. Verify save and reconnect mid-stretch, after a boss and during reward settlement. Repeat a victory notification to prove that it cannot advance the bracket twice. Check a short run can develop a working build. Record time to first Duo, damage, healing and shards per minute for future balance work. Do not retune from simulated results alone.

Commit tested changes in reviewable batches to main, preserving concurrent commits. Report commit IDs, actual test commands and results, two-client evidence, public build status and unresolved decisions. Distinguish implemented, tested and deployed work.

## Deferred design

Leave the world, new destinations, exact secondary stops, boss spacing, reward weights, new modes, secrets and endgame content open. Trial Halls remains the existing zone. Preserve the game's rapid changes in objectives and controls within regular play. Do not add standalone minigames or a new pre-run selection screen.
