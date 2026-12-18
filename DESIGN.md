# BBI design handoff

## Current direction

Five starting charm slots. The ceiling is undecided. The game still grows the row automatically. Keep multiplayer work on the PvP branch. These changes affect generated models, evolution guidance and shop estimates. They leave combat stats and saves alone.

## Charm balance

Run `node tests/charm-balance.cjs` from the repository root. These are the strongest distinct charm rows for three specific hits using the 23 existing charms, starting from a multiplier of one. The calculation excludes base crit damage, powers, acquisition odds and uptime.

| Slots | Ordinary boss hit | Burst | Burst after 10 clean rooms |
| --- | ---: | ---: | ---: |
| 5 | 4.10× | 6.80× | 10.08× |
| 6 | 4.44× | 8.93× | 13.61× |
| 7 | 4.66× | 11.61× | 17.86× |
| 8 | 4.89× | 15.09× | 23.22× |

Both examples use full player health, 20 gold and a guarded boss at intermediate health. Burst adds a grounded post-dash crit, a mark, five burn stacks and three clean rooms. Hourglass grows beyond three. Measure real boss times before making extra slots permanent.

## Recommended sequence

1. Trial a sixth slot at the Charm Bench, a seventh after boss progress and an eighth as a temporary shop buy. Require an explicit swap or decline when full. Test individual co-op rows, guest reconnects, Brawn, reward rerolls and inventory serialization. Do not silently discard charms. Keep hollow charms out of this experiment.
2. Test a power ceiling at each listed max. Enforce at both offer and grant time. Keep eligible evolutions in the pool and refund surplus Trial levels as gold. Check late bosses against fresh and fully upgraded saves before changing health scaling.
3. Try one trigger per family first. Tinder, Ripple, Tag and Live Rounds need a clear source hit, with secondary hits excluded from retriggering themselves. Delay copies until the event order and per-hit limits are tested.
4. Keep v98 room doors. Prototype one between-zone map with three starting choices, three more after two clears and two after five. Keep cleared nodes traversable. Test that every route can reach all eight zones and the Chairman. Keep v99 difficulty tied to progress.
5. The eight Workshop upgrades cost 241 shards. A full clear with eight zones of 3–5 regular rooms, eight minis, seven area bosses, Keeper and Chairman pays 133–165 shards before bonuses. The Keeper pays five and Chairman six. Measure losses too before pricing a second currency or targeting 15 wins. Preserve prior purchases and preview refunds.

## Art checks

Compare silhouettes in motion at real gameplay size. Review large dragon wings for clipping, spider feet for contact and the Keeper for attack readability. The Crawl uses nine generator recipes. Other zones also use separate models. Validate those separately before describing the whole roster as updated.
