# Testing 1 • Pacing, builds and progression

[Evidence and methods](BBI-Testing-1-Results.md) · [Open decisions](BBI-Testing-1-Decisions.md) · [Playtest](BBI-Testing-1-Device-Checklist.md)

**Keep the power ceiling. Test the opening before pricing the endgame.** The combination system produced working payoffs across all 18 authored build routes. A basic combat bot rarely reached those choices before losing. This is a reason to measure a first-time player's learning curve. There is no human difficulty or enjoyment estimate yet.

## T1-B1 · Getting to the first payoff

**Balance question, high research priority.** Map at zero prior wins. Twelve starts per level on fresh Workshop state. Automated movement and card choices, no healing assistance or forced room completion in these 36 simulations. Scripted doors, stepped time and simplified navigation make them simulations. The trials used the same 12 map seed inputs per level, with other random draws allowed to vary. The selected opening set covered six professions. No opening in Crawl or Barrage. The pilot pursues nearby enemies and does not solve every movement or objective challenge.

| Level | Defeats | Median duration | Fight intervals | Median incoming / healing | Enemy HP drop proxy | Median ending gold | Median shards | Shards / min | Zero shards | Next hand, n and median seconds |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Easy | 12/12 | 63.8 s | 26 | 115 / 15 | 485.5 | 51 | 20 | 12.32 | 4 | 8 at 31.8 |
| Normal | 12/12 | 71.4 s | 29 | 100 / 10 | 579 | 40 | 20 | 12.94 | 4 | 8 at 34.2 |
| Hard | 12/12 | 55.4 s | 21 | 85 / 5 | 628.5 | 40.5 | 10 | 10.04 | 6 | 6 at 31.9 |

All 36 losses occurred within the opening profession. Final zones were Plunge 9, Crucible 6, Mothlight 6, Trial Halls 6, Drum Vaults 6 and Trap Vault 3. No reliable lethal-source attribution. The pilot didn't collect a combat event log for each killing blow. HP deltas include healing and can miss simultaneous events. Enemy HP changes can include nonplayer damage, cleanup or missed final hits. Don't rank specific weapons from them. Shorter life on Hard can reduce total incoming damage.

**Combined** — 491 shards in 2,489.4 game seconds, 11.83 per minute. Median 20 and mean 13.64 per loss. The opening Inspiration is immediate. A subsequent hand appeared in 22/36 at a conditional median 34.1 seconds. One took Ignition at 42.2 seconds. No tagged synergy card appeared. First offers, effects actually triggered and a player understanding why the effect worked are different outcomes.

**Interpretation** — The first high-value decision is the Inspiration, followed by a physical search for the route. Strong anticipation is possible when the player can read the next goal. At spawn, the relevant signage can be offscreen. Fix T1-01/02 before concluding that players need higher damage. In the next human sample, count who can describe the first objective, avoid the next instance of the same attack, claim a second card and name a combination. Compare one concise cue against the existing opening. Keep the mechanics unchanged.

## Assisted end-to-end paths

Three fresh-state simulations per bracket, Easy. Every row used automated restoration below half HP and a fallback to resolve a stalled fight at 75, 120 or 180 seconds depending on its class. All 18 reached the win state with assistance. Some encounters can end through a normal failed-room penalty. A non-forced interval is not necessarily a victory. Time includes capped attempts, while individual duration medians below exclude those ended by the test. Menus were answered immediately.

| Prior wins | Assignments | Managers / Directors | Median run seconds | Intervals / forced | Restores | Median shards | Shards / min | Median Duo seconds | Tagged synergy offers, runs |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 0 | 3 | 2 / 2 | 1,116.4 | 52 / 9 | 276 | 237 | 12.85 | 196.3 | 1/3 |
| 2 | 4 | 3 / 2 | 1,108.4 | 63 / 13 | 336 | 257 | 12.70 | 145.8 | 1/3 |
| 4 | 5 | 3 / 3 | 1,474.0 | 81 / 17 | 426 | 282 | 11.80 | 307.7 | 2/3 |
| 6 | 6 | 4 / 3 | 1,736.0 | 96 / 8 | 235 | 330 | 11.74 | 212.6 | 1/3 |
| 8 | 7 | 4 / 4 | 2,168.3 | 109 / 23 | 379 | 383 | 10.68 | 520.9 | 1/3 |
| 10 | 8 | 5 / 4 | 2,276.8 | 126 / 6 | 387 | 391 | 10.64 | 427.2 | 3/3 |
| Classic, separate | — | — | 2,205.5 | 145 / 15 | 420 | 625 | 16.63 | 444.9 | 3/3 |

The Map runs yielded 5,726 shards in 29,822.3 seconds. Median win-state reward was 324 and mean 318.1. They required **2,039 restorations and 76 forced outcomes**. Median ending gold was 592 under a skip-shops policy. The corresponding median HP changes were 7,821.5 down, 338.5 up excluding test healing and 148,069 enemy HP drop proxy. These totals are heavily affected by rescue cycles. They cannot describe a player's DPS or an attainable clear rate.

| Encounter | All / independently resolved by game rules inside assisted trial | Median time for those resolved by game rules |
|---|---:|---:|
| Ordinary rooms | 392 / 346 | 40.9 s |
| Managers | 63 / 61 | 24.4 s |
| Directors | 54 / 42 | 75.2 s |
| Chairman | 18 / 2 | 160.8 s |

Room medians by zone in seconds were Mothlight 35.2 (79), Trial Halls 36.9 (35), Barrage 38.6 (43), Drum Vaults 43.3 (33), Plunge 44.0 (52), Crawl 44.5 (51) and Crucible 53.0 (53). All 38 Vault rooms hit the pilot's cap. The relic room itself can allow 150 seconds. The pilot cannot evaluate relic navigation. Sixteen Chairman intervals also hit their cap. No basis to call those bosses impossible or trivial.

A separate deadline probe found 42 timed cases in 64 setups. Sampled countdowns ranged from 30 to 150 seconds. A Vault failure left the hero alive after the penalty and opened exits. The micro-challenge expectation depends on clear goals, fast restarts and the ability to finish early. For the next test, measure objective recognition and idle travel separately from fight time. In these simulations 28,625.1 of 29,822.3 seconds fell inside encounter intervals. Instant decisions hide real menu and reading time.

## T1-B2 · The second purchase is the economy question

**Balance question, medium research priority.** One continuing Easy profile played 12 starts. Eleven losses, one pilot cap in start 4 with 10 shards already earned. That unfinished start was replaced for testing. The exact payout sequence was 20, 4, 8, 10, 0, 25, 16, 0, 4, 0, 0, 4. Total 91 in 1,139 seconds or **4.79 shards/min**. Median payout across starts was 4. The eleven finished losses paid 81 together.

- Old Purse I was affordable at the first result after 93.7 seconds. Buying it spent 20. Next starting gold went from 4 to 14 and stayed there. One ordinary damaged room produced 20 on the fresh profile, then 4 in the next run.
- After the purchase the bank was 0, 4, 12, 22, 22, 47, 63, 63, 67, 67, 67, 71. Tough Hide was the next visible affordable option at start 6's result, 13.49 cumulative minutes. Three choices were affordable at 15.33 minutes. No further purchase was made. A player could spend sooner in a more successful run.
- The Workshop lists 31 ranks for 19,000 shards. Constant-rate illustrations give 66.1 hours at the continuing pilot's rate, 27.5 hours at the assisted Map rate or 19.0 hours at the assisted Classic rate. The original 31-clear design example assumes 32 ordinary room wins **per clear**. The starting Map offers only 9–15 ordinary rooms before optional detours. Repeated fresh first bonuses, assisted wins, missing downtime, gated blueprints and improvement with practice all prevent an actual completion forecast.
- Do not change the 20-shard entry point. First collect the gap between first and second affordable purchases from returning players. If people routinely leave before the next meaningful choice, compare a visible next-price target with a modest second-rank adjustment in Phase 4.5. Compare repeat Map and Classic at equal prior wins and time, without first bonuses, before adjusting either payout.

## T1-B3 · Replayability and build opportunity

**Design question, medium research priority.** The main risk is timing of discovery. No universal dead reward or mandatory winning build was established.

- Assisted Map recorded 756 displayed hands including 18 opening Inspirations, 348 Power hands, 123 level hands, 116 gifts, 64 Charm hands, 47 boss prizes, 39 Masteries and one trade. That is one non-opening hand per 40.4 simulated seconds. Linked picks can arrive together. This measures presentations, not distinct grants.
- In those 18 runs the first Duo was taken at a median 331.8 seconds. Overheat and Steam appeared as first Duos five times each, Static Step and Snuff Out three each, Switchboard and Redline once each. A synergy-tagged card was offered in 9/18 at a conditional median 1,004.6 seconds. Earlier ordinary family synergies and store stock were not logged. In the separate 48 shortest assisted offer walks, all had a Duo by the end. First offer median room 6, range 3–12, median route 16 rooms. These walks forced combat wins.
- The 18 legal authored routes all fired in pack fixtures. Boilover wants neighbors, Switchboard can return to a lone mark and Low Tide depends on missing charges. Those are meaningful contexts. A player may want to sell the only enabler, making the sale warning important. Preserve working outsized combinations. A five-slot static optimizer reached 4.10 for its guarded boss fixture, 6.80 in the burst setup and 10.08 in the streak setup. These are synthetic maxima, not win rates.
- On 200 sampled routes per bracket, repeat-zone incidence climbed from 33/200 to 200/200. No duplicate opponent within tier appeared on the sampled paths. Across the six representative cohorts 9,743 of 22,012 transitions had multiple ordinary outgoing options when ignoring Lounge. A row can have several lanes while a chosen lane converges. Avoid marketing each transition as a fork.
- **Next comparison** — Keep the strongest five-slot build as a positive control. Compare an unoptimized eligible row, a deliberately mismatched trigger, an intentional Duo chase and the authored ceiling at equal health, time, rank budget and target. Include isolated boss, crowd and rival, both attack types, time to trigger and time spent in menus. Prioritize clear trigger previews and route intel. If late repetition persists, test a soft preference for an unvisited profession when available. Leave the hard route obligations intact.

No player has reported fun, boredom or willingness to replay in this round. The strongest reason to return in the measured systems is the combination of recipe discovery, remembered encounters and persistent rewards. Whether the first run makes those visible early enough remains a human question.

## How much did Workshop ranks change?

A second set of simulations used maximum ranks with a fresh record of earnings. The map seeds, difficulty, assistance thresholds and bot policy followed the first set. Other draws varied. This is an artificial upper bound for upgrade access, not a profile that earned 31 purchases.

| Cohort | Median seconds | Forced intervals / all | Restorations | Median damage taken / game healing | Median shards | Shards/min | Median seconds to first Duo |
|---|---:|---:|---:|---:|---:|---:|---:|
| Map, no ranks, 18 | 1,572.2 | 76 / 527 | 2,039 | 7,821.5 / 338.5 | 324 | 11.52 | 331.8 |
| Map, max ranks, 18 | 1,511.5 | 67 / 527 | 1,517 | 8,526.5 / 486.5 | 325.5 | 12.40 | 289.4 |
| Classic, no ranks, 3 | 2,205.5 | 15 / 145 | 420 | 11,889 / 911 | 625 | 16.63 | 444.9 |
| Classic, max ranks, 3 | 2,129.8 | 18 / 152 | 275 | 10,405 / 1,554 | 634 | 17.46 | 278.9 |

The 18 max-rank Map runs paid 5,747 in 27,810 seconds. They used 25.6% fewer restorations. More maximum HP means each reset can restore more health. Median incoming damage rose despite fewer resets. The lower forced count on Map reversed on Classic. First upgrades, health capacity and a free reroll are demonstrable benefits. These samples do not isolate individual rank value. Test the next rank against the same offer set and objective before changing its price.

**Rival comparison.** A targeted nine-piece repeat after the full effects sweep timed out found no baseline drift. Overheat changed shock stacks and duration. Ignition spread damage and changed burn and shock. Steam applied soak, Tag extended a mark. Whetted, Prism, Adrenaline and Snuff Out also registered damage effects on both target types. The kill-specific Adrenaline change was absent on a rival knockout. Stout had no measured attack effect, as expected for a piece separately measured at +40 max HP and healing. This is why a zero in one encounter should not be used to remove a reward.

### Distinct builds can still converge

Each of the 18 assisted Map endings without upgrades had a different set of active Power registry IDs, ignoring levels and Charm slots. Across the sample 41 IDs appeared. Median 17.5 per ending with four equipped Charms. Steam, Overheat and Ignition each appeared in 17/18. The max-rank sample also had 18 distinct sets, 38 IDs in total, median 18.5 with four Charms. Ignition and Static Step each appeared in 16/18. All three fresh loss cohorts had a median of zero equipped Charms. Easy and Normal had one active Power registry ID at the median, Hard had 0.5.

A policy that chooses the first available Duo, fills a second family early, then favors evolutions or the first option can concentrate these outcomes. It also prefers an extra prize pick. This is evidence for comparing strategies before reducing the frequency or power of any individual card. Check whether a player who intentionally pursues an uncommon pair gets an intelligible alternative when a required family is absent.

## Trial ledger

One entry per seed, in order. Seeds are 7,919 times the one-based position **within each row**. Each entry gives game seconds / shards. The last column shows the number of forced outcomes within a run, in the same order. A dash means the policy never invokes that aid. All fresh difficulty runs ended in defeat. The returning row has the unfinished fourth attempt. All bracket and Classic rows used assistance and ended at the win state. Precision follows the instrument.

| Policy and route | Seconds / shards for each start | Forced outcomes |
|---|---|---|
| Easy map0 | 66.6 / 20 · 58.1 / 20 · 61 / 20 · 130.7 / 30 · 173.9 / 0 · 85.8 / 24 · 71.3 / 24 · 21.1 / 0 · 74.3 / 20 · 38 / 0 · 34 / 0 · 51.8 / 20 | — |
| Normal map0 | 70.8 / 0 · 49 / 20 · 96.3 / 21 · 115.8 / 32 · 63.9 / 20 · 90.8 / 28 · 72 / 24 · 16.9 / 0 · 64.3 / 20 · 90.2 / 0 · 78.6 / 0 · 48.9 / 20 | — |
| Hard map0 | 102.8 / 0 · 62.8 / 20 · 111.5 / 28 · 56.1 / 20 · 117.6 / 20 · 52.1 / 20 · 50.2 / 20 · 29.2 / 0 · 56.4 / 0 · 36.2 / 0 · 35.8 / 0 · 54.6 / 0 | — |
| Returning map0 | 93.7 / 20 · 65.8 / 4 · 157.7 / 8 · 129.9 / 10 · 166.3 / 0 · 195.7 / 25 · 110.7 / 16 · 21.1 / 0 · 74.3 / 4 · 38 / 0 · 34 / 0 · 51.8 / 4 | — |
| No ranks map0 | 1116.4 / 237 · 1225.2 / 279 · 1081.5 / 217 | 3, 4, 2 |
| No ranks map2 | 1455.2 / 268 · 1102 / 257 · 1108.4 / 251 | 9, 2, 2 |
| No ranks map4 | 1650 / 282 · 1340.1 / 327 · 1474 / 269 | 8, 7, 2 |
| No ranks map6 | 1736 / 351 · 1890 / 330 · 1494.5 / 321 | 2, 5, 1 |
| No ranks map8 | 2293.5 / 428 · 2168.3 / 339 · 1996.6 / 383 | 9, 8, 6 |
| No ranks map10 | 2299.2 / 371 · 2276.8 / 391 · 2114.6 / 425 | 2, 2, 2 |
| No ranks classic | 2056.3 / 625 · 2205.5 / 639 · 2533.2 / 619 | 5, 5, 5 |
| Max ranks map0 | 1183 / 229 · 1349.6 / 274 · 753.7 / 237 | 3, 3, 1 |
| Max ranks map2 | 1305.4 / 255 · 1087.7 / 245 · 1154.9 / 222 | 1, 1, 2 |
| Max ranks map4 | 1543.4 / 289 · 1391.1 / 318 · 1391.4 / 277 | 8, 5, 2 |
| Max ranks map6 | 1539.8 / 345 · 1881.3 / 339 · 1483.2 / 333 | 2, 9, 1 |
| Max ranks map8 | 1936.6 / 414 · 1981.1 / 362 · 1804.2 / 386 | 5, 10, 3 |
| Max ranks map10 | 1841.4 / 374 · 1994.8 / 403 · 2187.4 / 445 | 1, 6, 4 |
| Max ranks classic | 2087.8 / 634 · 2333.8 / 627 · 2129.8 / 645 | 6, 6, 6 |
