# BBI design handoff

## Current direction

Campaign runs start with five slots. A full row stays full. A reward lets the player sell a chosen charm and equip its replacement, or decline. In a shop, select a slot and sell before buying. Capacity comes from the current build. No sixth slot, upgrade schedule or permanent ceiling has been decided.

## Campaign implementation

| Family | Common trigger | Uncommon repeat | Rare rule | Uncommon growth |
| --- | --- | --- | --- | --- |
| Ember | Tinder | Bellows | Slow Burn | Kiln |
| Tide | Ripple | Echo Chamber | Deep Water | High Tide |
| Shade | Tag | Lingering Mark | Grudge | Cutthroat |
| Volt | Live Rounds | Feedback | Overcharge | Battery |

The original 23 charm indices stay stable. Run rewards and stores draw from 39. Lucky Start includes common and uncommon charms. Family triggers run on combat events. Direct hits count once per target struck. Live Rounds counts shots that connect. Tag uses the sword combo finisher. A follow-up cannot restart the trigger chain. Normal multi-hit chance caps at 60% and Deep Water raises it to 85%. Growth counters are visible on pause and when selecting a shop slot.

Offers and grants respect listed levels. A maxed power can still unlock an evolution with its required charm. Unspent Trial levels pay eight gold each. An exhausted level reward pays eight gold when the player already owns powers. A player with no powers can still get a first pick.

Run `node tests/progression.cjs --benchmark` with Playwright, Chromium and Three.js as described in that file. Coverage includes phone-sized trade controls, campaign guest decisions, build serialization, rollback, capped combat against late Keeper and Chairman phase gates and 96 scripted opening rooms. These checks do not measure a complete run or live network reconnect.

## Charm balance

Run `node tests/charm-balance.cjs` from the repository root. These are the strongest distinct charm rows for three specific hits using the 23 original charms only, starting from a multiplier of one. The calculation excludes base crit damage, powers, acquisition odds and uptime.

| Slots | Ordinary boss hit | Burst | Burst after 10 clean rooms |
| --- | ---: | ---: | ---: |
| 5 | 4.10× | 6.80× | 10.08× |
| 6 | 4.44× | 8.93× | 13.61× |
| 7 | 4.66× | 11.61× | 17.86× |
| 8 | 4.89× | 15.09× | 23.22× |

Both examples use full player health, 20 gold and a guarded boss at intermediate health. Burst adds a grounded post-dash crit, a mark, five burn stacks and three clean rooms. Hourglass grows beyond three. Measure real boss times before making extra slots permanent.

## Open decisions and follow-up

1. Leave capacity upgrades open. Compare boss times and acquisition rates before picking a ceiling. Test actual guest reconnects on the co-op environment.
2. Keep boss scaling unchanged until whole-run tests cover late fights and survival.
3. Leave charm copying and slot-free variants parked. Review event order and loop protection before enabling them.
4. Keep v98 room doors. Prototype one between-zone map with three starting choices, three more after two clears and two after five. Keep cleared nodes traversable. Test that every route can reach all eight zones and the Chairman. Keep v99 difficulty tied to progress.
5. The eight Workshop upgrades cost 241 shards. A full clear with eight zones of 3–5 regular rooms, eight minis, seven area bosses, Keeper and Chairman pays 133–165 shards before bonuses. The Keeper pays five and Chairman six. Measure losses too before pricing a second currency or targeting 15 wins. Preserve prior purchases and preview refunds.

## Art checks

Compare silhouettes in motion at real gameplay size. Review large dragon wings for clipping, spider feet for contact and the Keeper for attack readability. The Crawl uses nine generator recipes. Other zones also use separate models. Validate those separately before describing the whole roster as updated.
