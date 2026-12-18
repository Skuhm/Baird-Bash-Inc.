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

## Solo route preview

On the title screen, select **World map** before choosing difficulty. Leave it unchecked for the original crossroads. Practice and shared games use the original route. The prototype groups zones by access to put three different play styles in the first choice. The grouping is provisional.

| Zone wins | New destinations |
| --- | --- |
| 0 | The Crawl, Barrage Hall, Mothlight Hollow |
| 2 | The Crucible, The Drum Vaults, Trap Vault |
| 5 | Trial Halls, The Plunge |
| 8 | The Chairman |

A cleared zone remains connected and cannot pay twice. Unplayed destinations keep their room counts across shop visits and clears. The shop still uses the run's gold, stock and one heal per crossroads. Rooms retain their existing reward doors. Difficulty follows progress.

Under **Character → Workshop → Preview a refund**, select how many ranks to return for each upgrade. The preview uses the latest rank costs first. No refunds are applied. A second currency, new prices, unlock gates and permanent charm capacity remain undecided.

## Test results and follow-up

Run `node tests/progression.cjs --benchmark --bosses` from the repository root. Use isolated browser saves.

- All 864 allowed orders reach the Chairman. Two scripted campaigns exercised every zone and the final boss with forced room outcomes. The first paid 153 shards for 34 regular rooms plus bosses. The second paid 133 for 32 regular rooms with eight failures plus bosses. A separate defeat retained the two shards from the preceding room.
- Over 1,000 simulated sets of door offers, choosing every available charm reached five in 694 cases and offered a sixth in 463. Always taking the first door reached five in 68 cases and offered a sixth in 16. This sample uses fixed zone order, successful rooms, no shop, no starting charm and no mastery purchases. It measures opportunity, not player behavior.
- The opening-room bot cleared 9 of 24 fresh attempts and 14 of 24 with a full Workshop and Piggy Bank. It died five times on fresh attempts. An unfinished attempt is not counted as a win.
- On Easy, a last-zone Keeper has 118,800 HP and the Chairman has 62,832. Across 24 simulated encounters the bot lost 22 and reached the two-minute limit twice. It tried two five-charm rows on three seeds with fresh and fully upgraded Workshop profiles. It follows targets, moves to the Keeper's light and attacks links, but has limited evasion. Check human clear times and actual endgame builds before tuning health.
- Run `node tests/campaign-relay.cjs` for a local two-browser co-op lobby reconnect. This drops the guest's MQTT connection and verifies a new subscription, stable seat and message delivery. It does not simulate an expired seat or public internet conditions.

Keep copying and slot-free charms parked. Review event order and loop protection before enabling them. Keep the current Workshop and boss curves pending playtesting.

## Art checks

Compare silhouettes in motion at real gameplay size. Review large dragon wings for clipping, spider feet for contact and the Keeper for attack readability. The Crawl uses nine generator recipes. Other zones also use separate models. Validate those separately before describing the whole roster as updated.

Run `node tests/poses.cjs` with the same browser dependencies as the progression suite. It writes two sheets using the current rigs. Open the Crawl sheet at 100% to see the internal render resolution before display scaling.

- [Crawl at default zoom](docs/crawl.png) uses the campaign builder for all nine enemies. The Keeper raises a gold fist above its crown during wind-up and swings out on the strike. The poses read distinctly in isolation. Check visibility in a crowd before changing timing.
- [Motion samples](docs/motion.png) frame each rig separately. The nearer dragon wing overlaps the back at strike. Five sampled poses cannot rule out mesh intersections between frames. The spider's dark legs are hard to see against the navy background. Across 60 walk samples over one second, its lowest leg vertex stayed 0.29 to 0.49 rig units above the idle minimum. Check for floating against a floor before approving foot contact.

These checks cover the generator poses and isolated campaign appearances. They exclude combat effects, terrain and the separate models in other zones.
