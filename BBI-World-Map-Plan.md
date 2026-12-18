# BBI campaign map • approved mechanics

Use this scope for the routing work in [BBI-Campaign-Handoff.md](BBI-Campaign-Handoff.md). These rules supersede earlier route experiments. The test generator may exercise incomplete branches without shipping placeholder content.

## Progression and branching

| Confirmed victories at start | Stretches | Mini-bosses | Main bosses | Chairman |
|---|---:|---:|---:|---:|
| 0–1 | 3 | 2 | 2 | 1 |
| 2–3 | 4 | 3 | 2 | 1 |
| 4–5 | 5 | 3 | 3 | 1 |
| 6–7 | 6 | 4 | 3 | 1 |
| 8–9 | 7 | 4 | 4 | 1 |
| 10+ | 8 | 5 | 4 | 1 |

- Read confirmed campaign victories at run creation. Freeze the bracket and route for that run. Defeats, retries, Practice and intermediate bosses do not count as campaign victories. Preserve established save ownership and ensure a repeated result cannot grant duplicate credit.
- Use 2–5 lanes on ordinary rows. The start and every mini-boss and main boss lead to exactly three distinct, reachable choices. All paths converge on each required opponent. The Chairman ends the run. No bypasses, dead ends or extra bosses on a lucky path.
- Use a stable seed and stable IDs. Preserve completed destinations, current choice, pending rewards and the next encounter on resume. Reject stale choices and replayed reward claims.
- For every bracket the total required fights including the Chairman exceeds the combat stretches by two. Keep encounter counts independent from stretch counts. Test a fork between fights with no extra stretch. Fixture content belongs in tests. Exact placement, spacing and destination weights remain open.

## Combat and encounters

An ordinary combat destination contains 3–5 regular rooms from a zone. Keep that zone's controls, objectives, room variants and doors. Keep Trial Halls and its existing pacts. Route order does not rewrite the zone. Move merchants and bosses out of these stretches in the new routing path.

Draw mini-bosses and main bosses independently of the preceding zone. A boss owns its arena, rules, telegraphs, completion and payout. Test entry when the player has skipped its source zone. Check against residual camera, timing, movement, enemies and hazards from the previous area. Restore the next destination's controls on exit. Keep the Chairman separate.

## Rewards and continuity

Keep the starting Inspiration. Powers, Charms, Inspirations and Masteries can appear as rewards across eligible activities. They do not occupy dedicated destinations. Keep exact distribution open.

Check these integration points against current code. The links identify the baseline before routing work.

- [Combat flow](https://github.com/Skuhm/Baird-Bash-Inc./blob/1d30bc3ad147e8f0df3db4b32313626b89496232/index.html#L19539-L19593) and [boss payout queues](https://github.com/Skuhm/Baird-Bash-Inc./blob/1d30bc3ad147e8f0df3db4b32313626b89496232/index.html#L25810-L25819) must settle each eligible reward once. Simulate interruption between granting and dismissal.
- [Workshop tracking](https://github.com/Skuhm/Baird-Bash-Inc./blob/1d30bc3ad147e8f0df3db4b32313626b89496232/index.html#L20064-L20088) must preserve historical marks. Use stable identities for distinct main bosses. Mini-bosses, repeat kills, Practice and the Chairman do not increase the three-distinct-boss refund count.
- [Workshop benefits](https://github.com/Skuhm/Baird-Bash-Inc./blob/1d30bc3ad147e8f0df3db4b32313626b89496232/index.html#L20200-L20226) must follow actual opportunities. Test Backbeat after skipping a merchant, Bounty Doors on the shortest bracket, Twin Lessons and first-power benefits. Report any benefit with no valid trigger. Leave new compensation amounts for balancing.

## Shared choices

Keep ordinary doors and the same map for co-op. Apply votes only to shared navigation. Respect independent runs in [MULTIPLAYER.md](MULTIPLAYER.md). Purchases, equipment and build decisions stay personal.

| Scenario | Expected result |
|---|---|
| Host A, guest B | B wins the tie. |
| Host A, guest A, guest B | A wins by majority. |
| Host A, guest A, guests B and B | B wins the tied vote with stronger guest support. |

Synchronize the chosen path exactly once. Test disconnect and reconnect during a vote. A tie among guests with equal support and a split with no majority remain design questions. Preserve any existing usable resolution, report gaps and keep unresolved cases out of the default release.

## Still open

Leave the world, new destinations, precise boss spacing, route weights, final reward balance, additional modes beyond the multiplayer contract, secrets and endgame for later design. Keep the existing playable campaign available until complete routes can ship.
