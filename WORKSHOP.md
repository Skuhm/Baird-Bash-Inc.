# BBI • Campaign Workshop and shard economy

**Implementation handoff · Revision 4 · 18 December 2026 · Based on main at 5a63222**

**Buy it once. It works in every future campaign alongside everything else you own.** Pressing Start requires no Workshop visit, preset, confirmation or choice of active upgrades. The decisions happen when a player sees a door, a reward or a shop during the run.

**Build order for Claude**

1. Start from the latest main. Read DESIGN.md for existing campaign rules. Use this document for the new Workshop prices, payouts, automatic effects and unlocks. The 241-shard table describes the original live build only.
2. Preserve saves and record receipts (§5). Implement the payout rules and tests (§3) together with the price change. Do not ship either side of the economy in isolation.
3. Wire the three Workshop categories, all eight additions, the Recipe Book and gated refunds (§§1–2). Connect solo and co-op settlement to the same award rules. Run the checks in §6 and report the results. Keep the five starting slots, combat balance, route logic, art and PvP intact.

**First playtest target.** A new player can afford Old Purse after one ordinary victory. Someone who loses after four complete zones keeps about a third of a full clear. Saving for the last Whetstone rank takes four repeat clears at the reference pace. Full ownership costs 19,000 shards. A player who averages 32 ordinary wins per clear with no clean bonuses needs 31 clears from a fresh profile if those are their only attempts. This is a tuning target, never a victory requirement.

| Category | What a purchase does | Example in play | Shards |
|---|---|---|---:|
| **Survivability** | Improves what the character can withstand or do. | Tough Hide lets you survive a hit that would end a run. | 14,980 |
| **Opportunity** | Gives you better chances or more control over rewards already in the game. | A wider offer gives you a fourth power to consider. | 3,620 |
| **Discovery** | Turns an accomplishment into something new that future runs can contain. | Escaping with a relic reveals the plans for bounty doors. | 400 |
| **Total** | **16 upgrades across 31 paid ranks** | **Plus the free Recipe Book and refund unlock** | **19,000** |

### How the three work together

You start with 110 HP from Tough Hide I. A door offers a charm and carries a bounty you unlocked in the Trap Vault. Clear the room without taking damage and you earn a die as well. Take a hit and you can still finish the room and collect the charm. Better Finds improves the odds of a rare charm in that reward either way.

The same purchases apply on your next attempt. You might spend the die looking for a power, save it for a boss gift, or ignore the bounty entirely. Nothing needs to be activated in Character.

## 1. Workshop rules

Open **Character → Workshop** between runs. Shards are the only Workshop currency. Use the new campaign earnings in §3. Practice keeps its original payouts. Gold stays in the current run. Purchases are permanent, apply at the next run start and survive a knockout, a win, a restart and a reload. Only a confirmed refund removes a rank.

- Every purchase has an immediate, permanent effect on future campaigns. Once a Discovery feature is purchased, it can appear whenever its conditions are met. A random outcome can vary across runs.
- Keep the three category headings and a single balance. Show the current and next effects, price and amount left or short. Count only revealed, affordable next ranks. Discovery shows a clue, a price once revealed and a permanent ownership mark once purchased.
- Results show shards earned, balance, discoveries made and the cheapest available next rank. Keep Start and Retry direct. Show discovery notices on existing reward or result screens.
- Keep the original 23 rank prices at exactly 10× the first proposal. Those ranks total 18,000. The four new Opportunity ranks retain their combined 600-shard budget. Four new Discovery purchases add 400. In this proposal, the live game’s 241-shard table remains the basis for legacy receipts.

## 2. Purchases

### Survivability

Health, healing and revival protect against mistakes. Whetstone and Boss Bane shorten dangerous fights.

| Upgrade | Save ID | Effect per rank | Shards by rank | Total |
|---|---|---|---|---:|
| Tough Hide | vigor | +10 max HP, up to +50 | 40 / 180 / 600 / 1,320 / 2,040 | 4,180 |
| Field Kit | mend | +20% healing, up to +60% | 60 / 480 / 1,440 | 1,980 |
| Second Wind | wind | Revive once per run at 50% max HP | 1,080 | 1,080 |
| Whetstone | edge | +6% damage, up to +30% | 80 / 300 / 840 / 1,560 / 2,160 | 4,940 |
| Boss Bane | bane | +15% damage against bosses and minis, up to +45% | 160 / 840 / 1,800 | 2,800 |
| **17 ranks** | | | | **14,980** |

### Opportunity

Improve familiar decisions throughout a run. Each new line has one rank. All four stack with Old Purse, Haggler and Lucky Start.

| Upgrade | Save ID | Effect | Shards by rank | Total |
|---|---|---|---|---:|
| Old Purse | purse | +10 starting gold, up to +30 | 20 / 360 / 1,080 | 1,460 |
| Lucky Start | charm | Automatically start with a charm. Existing saved preferences still work. | 120 | 120 |
| Haggler | haggle | 10% shop discount, up to 20% | 240 / 1,200 | 1,440 |
| Spare Die | spare | Start every campaign with one additional Lucky Die. | 60 | 60 |
| Wider Choice | wider | See four cards on the first eligible ordinary power offer in each zone. | 120 | 120 |
| Deep Shelves | shelves | Shops stock four different charms instead of three whenever possible. | 180 | 180 |
| Better Finds | finds | Raise the rare weight on random charm offers from 5% to 8%. | 240 | 240 |
| **10 ranks** | | | | **3,620** |

**Opening.** Old Purse I raises ordinary starting gold from 4 to 14. Lucky Start works immediately with the existing random starter if no preference was saved. Keep a previously chosen eligible common or uncommon charm, or an existing Second Draw preference. That preference stays in Character until the player changes it. Never prompt on Start or Retry. Second Draw still replaces the starter charm and is used before a die on the first eligible power reroll. Spare Die always adds its own die. It does not increase the shop price of the first purchased die.

**Power offers.** Wider Choice appends a distinct legal card after the normal roll. Retain Inspiration, evolution priority, level caps and special cards. Only normal power offers qualify. A level-only reward, chest, shop or boss prize cannot consume the benefit. When a room already grants a fourth card, save the benefit for the next eligible offer in that zone. Never show five cards. Rerolling the same hand keeps its width. With fewer than four legal choices, keep the normal hand and try later in the zone.

**Shops and drops.** Deep Shelves adds stock on first opening and paid refreshes. Better Finds changes common / uncommon / rare weights from 70 / 25 / 5 to 67 / 25 / 8 on random campaign charm rewards and shop stock. Keep starter odds, prices, guaranteed items and non-charm rewards unchanged. Exclude equipped and duplicate IDs. With ample candidates and independent rarity rolls, the chance of at least one rare in a fresh shop rises from about 14.3% with neither upgrade to 28.4% with both. Measure the actual rate as pools shrink.

### Discovery

**Accomplishment → reveal → purchase → permanent addition.** Reaching a milestone saves the blueprint even if the campaign ends in defeat. The player can spend shards at any later Workshop visit. No second trip to the zone is required to buy. One purchase adds content to an existing part of the run. No repeat fees or upgrades to equip.

| Discovery | How to reveal it | What the purchase adds | Shards |
|---|---|---|---:|
| **Lost and Found** · lost | Flip a table yourself in Barrage Hall and win the room. | A shop listing for a charm you passed up earlier in the run. | 40 |
| **Bounty Doors** · bounty | Carry the relic to the exit in any regular Trap Vault room. | A marked door with an optional no-hit challenge and a bonus Lucky Die. | 80 |
| **Backbeat** · beat | Land a third-hit combo finisher in the Drum Vaults and win that room. | A new charm that joins sword combos and shooting. | 120 |
| **Twin Lessons** · twins | Acquire any Duo, including through a Mothlight Hollow fusion. | A new boss prize that improves both sides of a Duo you have built. | 160 |
| **4 ranks** | | | **400** |

**Lost and Found.** At the next distinct shop, show the most recent eligible charm passed over on a resolved charm reward. Use the leftmost unchosen card to break ties. Ignore rerolled hands, equipped items and current stock. Fall back through passed cards until a legal one is found. Add one listing at the usual price with Haggler applied. It stays fixed through refreshes and expires on leaving that hub. A later shop needs a new passed charm. Retain all regular stock and the existing sell-first rule at five equipped charms.

**Bounty Doors.** In each campaign, mark one randomly chosen door at the first ordinary fork in zones two and five. Show its usual reward plus “No damage • +1 die.” Keep the room and reward unchanged. Award one die on a clean victory. Taking damage only forfeits the bonus. Passing the door ends that offer. No bonus for a failed room. No new forks, timers or extra screens.

**Backbeat.** After a direct third swing connects, the next direct shot that hits before the room ends sends a second hit into a different nearby enemy for 50% of the shot’s damage. One charge at a time. A miss keeps it. With no second target, keep the charge. The bonus hit cannot crit again, trigger follow-ups or build counters. Find the nearest other live enemy within four world units of the first hit, breaking ties by stable enemy ID. Show the charge on the charm. This is an uncommon campaign charm using a normal slot. Add it as a bonus listing at the first shop after the Drum Vaults in each run, at the normal uncommon price. Keep it outside random pools and Lucky Start so existing items retain their odds. Buying the blueprint permanently adds the listing. Taking the charm in a run remains a normal shop decision.

**Twin Lessons.** After an area boss or Keeper victory, offer a fourth prize when the current build has a Duo with a levelable base power in each family. Show the two named powers and +10 gold. Taking it gives one level to each and the gold. Choose the most recently acquired qualifying Duo, then the highest-level eligible base power in each family, breaking ties by definition order. Recheck at prize time after the preceding picks. With no valid pair, keep the three existing prizes unchanged. No automatic Duo, cap bypass or free evolution.

### Free progression

| Feature | Trigger | Result |
|---|---|---|
| Recipe book | Acquire an evolution or Duo during a campaign for the first time | Record each by ID. Show its recipe and effect in Character between runs, even after a defeat. Keep the current in-run hints available from the start. |
| Workshop refunds | Defeat three distinct campaign zone bosses across any number of attempts | Enable free, unlimited refunds on the next Workshop visit. Show progress from the start, including which bosses count. |

Read the four recipes from the existing evolution definitions. Each requires the listed power at level 3 and its matching equipped charm. Show undiscovered entries as unknown until acquired. Do not change eligibility, offers or odds.

| Evolution | Power | Charm |
|---|---|---|
| Wildfire | Hot Streak | Blaze Heart |
| Maelstrom | Riptide | Mirror |
| Death Mark | Shadow Step | Hunter’s Mark |
| Thunderfall | Thunder Stomp | Skydiver |

Track the six Duo entries alongside those four evolutions. Steam pairs Ember with Tide, Snuff Out pairs Ember with Shade, Overheat pairs Ember with Volt, Riptide Dance pairs Tide with Shade, Shatter pairs Tide with Volt, and Static Step pairs Shade with Volt. Record acquisition, including automatic grants. Seeing a card is insufficient. Show progress as 4 evolutions and 6 Duos within one book.

Count the seven area bosses and the Belfry Keeper by unique zone ID. Award a mark on the confirmed boss win, alongside its shard credit. Exclude minis, the Chairman, duplicate bosses and Practice. Save the first and second marks even when the campaign ends in defeat. At three marks, the unlock sticks. Keep recording new boss marks up to eight. A single strong run can earn it, and three separate one-zone runs against different bosses work equally well. There is no need to buy an unwanted rank to open refunds.

**Locked message** — “Defeat 3 different zone bosses to unlock refunds. 2/3 found. Your progress carries over.”

## 3. Campaign shard economy

### What pays

Each win pays one base award. The first ordinary victory and first win over each distinct zone boss also pay a one-time bonus per profile. The result screen breaks out base, clean and first-time earnings. The main HUD only needs the combined pickup.

| Confirmed result | Repeat award | Bonus | Limit |
|---|---:|---:|---|
| Ordinary room won | 4 | +1 if clean, +16 for the profile’s first ordinary campaign win | Both can apply together. |
| Mini-boss defeated | 12 | — | Once per defeated mini, regardless of enemy count |
| Zone boss defeated, including the Belfry Keeper | 20, 25, 30, 35, 40, 45, 50 or 55 | +10 on the first defeat of this zone’s boss | Base follows campaign depth. The bonus follows zone identity. |
| Chairman defeated | 100 | — | Once, replacing the generic final-room payout |
| Failed encounter, entry, skip, replay or abandonment | 0 | — | Retain every previously confirmed award. |

- **Ordinary rooms.** Use the settled room result and the same zero-hit check as the clean-room counter. An ordinary room won without taking a hit pays 5. Failing without getting hit pays zero. Healing cannot erase a hit. Count the team’s hits in co-op. The first ordinary win pays 20 or 21 even if the run ends in the next room.
- **Depth.** Pay 20 plus 5 for each zone already completed in this campaign, before marking this zone complete. A first-zone Keeper pays 20 and an eighth-zone Keeper pays 55 before any first-time bonus. The first-time bonus follows the same eight unique zone IDs used for refunds. It never resets on Retry. Track the first and second marks even if the player loses. The third unlocks refunds. Continue tracking through eight.
- **Challenge and exploration.** The first-time awards total at most 96 shards per new profile. The clean bonus never pays on a mini, boss or Chairman. A clean bounty room earns the normal clean shard plus its Lucky Die. There is no extra shard roll from a blueprint, bounty, twist, chest, alternate exit, shop, kill or time spent. This avoids tying permanent earnings to buying a particular upgrade.
- **Difficulty.** Use identical awards for Easy, Normal and Hard in this pass. Depth already increases boss payouts. Measure earnings per minute on each difficulty before introducing a separate multiplier.
- **Practice.** Preserve the original 2 per regular win, 4 per mini, 5 for Keeper and 6 for other bosses including Chairman. Practice affects the saved shard balance and lifetime shard total. It cannot award or consume campaign firsts, unlock refunds, reveal blueprints, add recipes or count toward career runs and wins. PvP pays zero Workshop shards.

### Repeatable calculation

For a run with R ordinary victories, C clean ordinary victories, M defeated minis and Z defeated zone bosses, the recurring award is

**4R + C + 12M + 20Z + 5Z(Z − 1)/2 + 100W**, where W is 1 for a Chairman victory and 0 otherwise.

Add 16 only if this run earned the profile’s first ordinary victory. Add 10 per newly marked zone. The formula is a reconciliation check. Pay on each confirmed encounter, with no second payout at results. Use actual victories, including runs where some rooms were lost. A campaign with eight mini wins, eight zone boss wins and a Chairman win has 96 + 300 + 100 = **496** before ordinary rooms and profile bonuses.

### Payout fixtures for implementation

The two payout columns use identical encounter outcomes. “Repeat” assumes all relevant first-time bonuses are spent. “Fresh” starts each row independently with no prior awards. Assume zero clean wins unless specified. A zone includes four ordinary wins, one mini win and its boss unless specified. All losses retain earlier confirmed progress.

| Outcome | Repeat | Fresh | Check |
|---|---:|---:|---|
| Defeat before any win | 0 | 0 | Neither starter bonus nor boss marks consumed |
| One ordinary win, then defeat | 4 | 20 | Fresh profile can buy Old Purse I |
| One clean ordinary win, then defeat | 5 | 21 | Both bonuses apply |
| Two ordinary wins and one mini, then defeat | 20 | 36 | Repeat attempt pays for Old Purse I |
| One zone, then defeat | 48 | 74 | Fresh profile can buy Tough Hide I and Old Purse I with 14 left |
| Three different zones | 159 | 205 | Refunds unlock on the third new mark |
| Four zones, then defeat | 222 | 278 | A repeat attempt covers Wider Choice and Spare Die with 42 left |
| Eight zones, lose to Chairman | 524 | 620 | No final award |
| 24 ordinary wins, 8 failed rooms, all minis and bosses won | 592 | 688 | Same victorious encounter counts as historical seed 89 |
| 34 ordinary wins, all minis and bosses won | 632 | 728 | Same victorious encounter counts as historical seed 31 |
| Eight zones and Chairman, 32 ordinary wins | 624 | 720 | Reference clear |
| Same, 16 of 32 ordinary wins clean | 640 | 736 | +16 from clean play |
| All 40 ordinary rooms clean, every mini and boss won | 696 | 792 | Maximum at current zone lengths |

**Worked example.** A fresh player wins a room, gets knocked out, then buys Old Purse for 20. On their second attempt they win two rooms and a mini, bank 20 and save it. On their third they beat one full four-room zone, earning 48 plus 10 for that boss. They now have 78. Buying Spare Die leaves 18. At the next launch both purchases apply. No first-time bonus repeats.

**Historical comparison.** The [Planning 1 test record](https://github.com/Skuhm/Baird-Bash-Inc./blob/d17517b5f0f61d29da9e8338f2250a4cefce4a3c/DESIGN.md#L50-L57) reports two forced-outcome clears and one early defeat. The [test cases](https://github.com/Skuhm/Baird-Bash-Inc./blob/d17517b5f0f61d29da9e8338f2250a4cefce4a3c/tests/progression.cjs#L434-L497) use the route prototype on the design branch. They recorded 2 after the early loss and 133 and 153 on the two clears. The new columns are calculated examples using those encounter counts. Those older tests did not establish a human clean-room rate. The new payouts have yet to be tested in the game.

### Purchase cadence

Start each row with an empty wallet, any prerequisites met and all one-time bonuses already spent. Each column repeats the specified result, carries unspent shards forward and rounds attempts up. A player may reveal blueprints before affording them.

| Purchase | Shards | One zone · 48 | Four zones · 222 | Lose at Chairman · 524 | Clear · 624 |
|---|---:|---:|---:|---:|---:|
| Old Purse I | 20 | 1 | 1 | 1 | 1 |
| Tough Hide I or Lost and Found | 40 | 1 | 1 | 1 | 1 |
| Field Kit I or Spare Die | 60 | 2 | 1 | 1 | 1 |
| Whetstone I or Bounty Doors | 80 | 2 | 1 | 1 | 1 |
| Lucky Start, Wider Choice or Backbeat | 120 | 3 | 1 | 1 | 1 |
| Boss Bane I or Twin Lessons | 160 | 4 | 1 | 1 | 1 |
| Deep Shelves | 180 | 4 | 1 | 1 | 1 |
| Better Finds or Haggler I | 240 | 5 | 2 | 1 | 1 |
| All four Discovery purchases | 400 | 9 | 2 | 1 | 1 |
| All four new Opportunity purchases | 600 | 13 | 3 | 2 | 1 |
| All eight additions | 1,000 | 21 | 5 | 2 | 2 |
| Second Wind | 1,080 | 23 | 5 | 3 | 2 |
| Field Kit III | 1,440 | 30 | 7 | 3 | 3 |
| Tough Hide V | 2,040 | 43 | 10 | 4 | 4 |
| Whetstone V | 2,160 | 45 | 10 | 5 | 4 |
| All Opportunity | 3,620 | 76 | 17 | 7 | 6 |
| All Survivability | 14,980 | 313 | 68 | 29 | 25 |
| All paid ranks | 19,000 | 396 | 86 | 37 | 31 |

All eight additions together cost 1,000. A player who wins one four-room zone per attempt and never reaches the second zone can still fund them in at most 21 such attempts if all blueprints are revealed. One-time bonuses reduce that count for new profiles.

**Completion examples from zero**

- At the reference pace, 30 clears plus 96 first-time shards yield 18,816. The 31st clear reaches 19,440. Full completion also requires the four discoveries.
- The two historical room counts at zero clean wins imply 32 clears at 592 or 30 at 632, including the 96 first-time shards. Running all 40 rooms clean every time would take 28 clears at 696. This assumes every mini and boss is beaten each time.
- A mixed path of 24 one-zone defeats, 24 four-zone defeats and 20 wins pays 24 × 48 + 24 × 222 + 20 × 624 + 96 = **19,056**. That is 68 attempts. The example illustrates the value of losses. It does not predict a player’s win rate or hours to finish.

### Settlement and save rules

1. Give each encounter a stable identity using campaign ID, zone visit, encounter sequence and kind. Room design and procedural seed can repeat. A new run gets a new ID. Track confirmed settlements per profile, including a persistent run sequence or equivalent replay guard. A failure and a victory cannot both settle for the same encounter.
2. Record the base award, clean result and zone ID in the gameplay event. Compute profile bonuses outside the synchronized simulation. On each profile, apply the award, lifetime earnings, first-win flag, boss mark, refund unlock and relevant discovery changes together. Include the run breakdown and settlement identity in the same saved revision. On a write failure retry the same event. Never add it to a balance twice.
3. For solo, settle on confirmed room or boss completion. For networked campaigns, pay participating profiles for confirmed events only. Hold predicted events until confirmed. Discard rolled-back predictions. A shared win can pay different totals to two profiles. Make reconnect, disconnect, quit, retry, resume and run-end settlement idempotent. Host Workshop settings must never supply a guest’s lifetime flags.
4. Report the sum of this profile’s actual credits at results. Example after the first four-room zone with one clean win — “49 earned in combat · 26 first-time bonuses · 75 saved this run.” If the player had 12 unspent, show a balance of 87. Refunds, purchases and prior savings do not count as run earnings.
5. Keep the balance after all 31 ranks are owned. Hide the cheapest-rank message when no purchase is available. If only undiscovered lines remain, show a clue. No automatic resets, conversion or overflow currency.

**Implementation locations on the reference build.** Replace campaign amounts in [Crawl roomEnd](https://github.com/Skuhm/Baird-Bash-Inc./blob/5a63222199d90187fa9ea935563c06e9a5b76af5/index.html#L7131-L7145), [areaRoomEnd](https://github.com/Skuhm/Baird-Bash-Inc./blob/5a63222199d90187fa9ea935563c06e9a5b76af5/index.html#L19183-L19214) and the [Keeper victory timer](https://github.com/Skuhm/Baird-Bash-Inc./blob/5a63222199d90187fa9ea935563c06e9a5b76af5/index.html#L25318-L25326). In area rooms, check the final area and mini flag before treating room index 3 as a zone boss. Check [rollback simulation](https://github.com/Skuhm/Baird-Bash-Inc./blob/5a63222199d90187fa9ea935563c06e9a5b76af5/index.html#L24610-L24618) and [rbCredit](https://github.com/Skuhm/Baird-Bash-Inc./blob/5a63222199d90187fa9ea935563c06e9a5b76af5/index.html#L24472-L24488). The latter currently adds a full run total. If confirmed credits were already saved, settle only outstanding events. Keep amounts out of individual enemy death handlers.

## 4. How the references translate to BBI

### TMNT: Splintered Fate

**Different reasons to spend.** [Dragon and Dreamer Coins](https://nintendoeverything.com/review-teenage-mutant-ninja-turtles-splintered-fate-switch/) let permanent stat growth and influence over future rewards progress separately. Scrap funds the current run. The developer’s [Balance of Power notes](https://superevilmegacorp.com/news/balance-of-power-update-patch-notes-teenage-mutant-ninja-turtles-splintered-fate/) list 17 Dreamer upgrades across Luck, Economy and Exotic alone. BBI has one permanent wallet, so every choice competes with damage and HP. The cheaper Discovery lines give players a reason to revisit the Workshop between expensive stat ranks.

**What the player can control.** The [upgrade catalog](https://tmntsplinteredfate.pages.dev/upgrades) shows Double Trouble rolling a chance to take two powers, Dojo changing a Rooftops offer and Arcade Fixer spreading a bonus across more rewards. The developer also [confirmed Lucky Spoils can add dice to a reward source](https://superevilmegacorp.com/news/patch-notes-shell-squad-co-op-update/). BBI already sells dice, offers Second Draw and can add a fourth card. Spare Die makes the first reroll available without a purchase in the run. Wider Choice uses the existing four-card layout. Better Finds changes the reward odds directly.

**What stays interesting after a win.** [Artifacts](https://gamefaqs.gamespot.com/iphone/405257-tmnt-splintered-fate/faqs/82437/artifacts) can unlock through activities such as losing runs or breaking crates. Some direct a future roll, others trade healing for income. For BBI, a feat in one zone can add something to later shops or forks anywhere in the campaign. The player only needs to accomplish it once.

**The warning for 10× pricing.** The developers saw players concentrate upgrades in one or two artifacts. They cut the five paid levels of one artifact schedule from 3,850 total to 1,650, about 57%. The first level still came from gameplay. Keep the price increase on the original lines. Sell each new feature at full strength in one purchase and let it work alongside every other one.

### Other references

| Reference | How permanent progression changes play | BBI application and limit |
|---|---|---|
| [Hades · Mirror of Night](https://teemo.dev/game-design/hades/systems/rooms-rewards-and-heat-reference/) | Fated Authority changes a door reward. Fated Persuasion changes an offer. They share one Mirror slot. | Borrow the ability to influence rolls. Give every owner the benefit automatically. |
| [Dead Cells · Blueprints](https://deadcells.wiki.gg/wiki/Blueprints) | Finding a blueprint, delivering it and buying the unlock are separate steps. Death before delivery can lose the blueprint. | Save a revealed blueprint on confirmed achievement. The purchase permanently expands later campaigns. |
| [Crypt of the NecroDancer · Lobby](https://wiki-origin.giantbomb.com/wiki/Games/Crypt_of_the_NecroDancer) | The Janitor filters items for the next non-All Zones run. Lobby shops also expand the loot pool. | Use the expanded shop inventory. Keep every base charm available. |
| [Enter the Gungeon · Ox and Cadence](https://enterthegungeon.wiki.gg/wiki/Ox_and_Cadence) | Rescuing merchants changes the hub and gives access to unlocks for future runs. | A table flip reveals a new shop service. Keep the existing merchant. |
| [Spelunky · Tunnel Man](https://gamefaqs.gamespot.com/pc/955760-spelunky/faqs/64654) | Deliveries across visits build toward permanent shortcuts. | Count three distinct bosses across attempts for refunds. Unlock a service and preserve the eight-zone route. |
| [Vampire Survivors · Grim Grimoire](https://holdtoreset.com/where-to-find-the-grim-grimoire-in-vampire-survivors/) | A relic lets players consult discovered evolutions. | The Recipe Book keeps all ten combinations visible once learned. Knowledge stays free. |
| [Downwell · Styles](https://peppergeist.com/pages/spoilers/downwell.html) | A style chosen at the start changes an entire descent. Boulder buys health with fewer upgrade choices. | Keep tradeoffs inside a run. Taking Twin Lessons means passing on the other boss prizes. |

## 5. Refunds and existing saves

1. Open **Review refunds** between runs. Choose how many ranks to return on any owned upgrade. Remove highest ranks first. Preview every effect lost, shards returned, new balance and any starting selection affected. Cancel changes nothing.
2. Confirm the whole selection once. Reject stale previews and duplicate taps. Recheck the unlock, current ranks and balance. Save the reduced ranks, returned shards, receipt changes and selection changes together. A failed save leaves the previous state available and offers retry. Refunds never increase lifetime earnings.
3. Returning Lucky Start clears the saved charm and Second Draw preference. Buying it again defaults to random. Returning a paid Discovery feature removes its effect from future runs. Its blueprint remains revealed for repurchase. Keep all learned recipes, earned boss marks, the refund unlock, hero, inspiration and unrelated upgrades. Never alter a running or suspended campaign.
4. On first load of an old save, preserve all existing ranks, unspent shards, lifetime earnings, stats and selections. Record the old price of every owned rank using the live-build table below. Store the original owned rank count per upgrade once so those ranks remain eligible for repurchase at the lower of their old and current price. Future ranks cost the new price. Use actual receipts for versioned saves. Never infer purchases from a planning document. Never bill a difference.
5. Refund the exact amount paid per rank. Save each new receipt, including discounted repurchases. Never refund a first-time reward or reset a milestone when a rank is returned.
6. A legacy profile with a recorded full campaign win starts with the first-room bonus marked used, all eight boss marks and refunds unlocked. Do not retroactively deposit shards. Otherwise preserve any verified prior boss marks and evidence of a first ordinary win. Where history is missing, let the next verified campaign accomplishment earn the respective bonus once. A Practice balance or number of attempts alone proves neither. Keep unrecorded recipes and blueprints unknown until earned. Persist this migration once before accepting new awards.

| Old rank prices | I | II | III | IV | V |
|---|---:|---:|---:|---:|---:|
| Tough Hide | 4 | 7 | 11 | 16 | 22 |
| Field Kit | 4 | 8 | 13 | — | — |
| Second Wind | 15 | — | — | — | — |
| Whetstone | 5 | 8 | 12 | 17 | 23 |
| Boss Bane | 6 | 10 | 15 | — | — |
| Old Purse | 3 | 6 | 10 | — | — |
| Lucky Start | 8 | — | — | — | — |
| Haggler | 6 | 12 | — | — | — |

**Preview check.** Starting with 11 shards, return Tough Hide III → I and Whetstone II → 0. A migrated owner receives 7 + 11 + 5 + 8 = 31 and finishes with 42. A new buyer receives 180 + 600 + 80 + 300 = 1,160 and finishes with 1,171. An old Old Purse I refunds and repurchases for 3. Rank II costs 360 if previously unowned. Refunding both then returns 363. Revealed blueprints stay visible through all refunds.

## 6. Build and acceptance checks

- **Data and save handling first.** Keep rank IDs stable. Persist the pricing version, original rank counts, per-rank payments, profile first-room flag, settlement history, boss IDs, evolution IDs, Duo IDs, revealed blueprints and refund flag outside the gameplay upgrade list. Track a revision on every profile change. At equal lifetime earnings an older cloud copy must not overwrite a newer local purchase or refund. Reconcile whole snapshots, never add two balances. Reload after each operation and check both save paths.
- **Campaign credit.** Keep existing Practice payouts and career exclusions. In co-op, apply the existing host build rules. Grant each participating profile its own verified boss marks and its own acquired recipes once, at confirmed settlement. A replay or reconnect cannot duplicate a payout. Keep account records separate from the host’s shared ranks.
- **Start and Retry.** Snapshot every owned effect at campaign start. No active-upgrade field or selection screen. Launch three consecutive runs without opening Character. Verify all owned effects each time, including after loss, win and reload. Preserve the existing saved Lucky Start preference. Keep Practice and PvP behavior unchanged.
- **Stacking.** With Tough Hide I, Old Purse I, Lucky Start, Spare Die and Wider Choice, an ordinary 100 HP start has 110 HP, 14 gold, the existing starter benefit, one extra die and four eligible opening cards. A saved Second Draw owner spends the free reroll before the die. An existing four-card room reward defers Wider Choice without removing a card.
- **Discovery.** Test every milestone before purchase, after purchase, after refund and after repurchase. A failed qualifying room or enemy flip earns nothing. Preserve earned blueprints through a later defeat. Verify a Mothlight Hollow fusion credits Twin Lessons. A seen but unclaimed Duo earns nothing. Repeat one boss three times and stay at one mark. Test Keeper as the third distinct win.
- **Shops.** Test four regular charms, Lost and Found and Backbeat together. Keep bonus listings separate from the regular stock limit. Include them in co-op synchronization. Check small screens, full slots, duplicate IDs, refreshes, re-entry and Haggler. A refreshed shop must never sell a duplicate of an equipped charm.
- **Run events.** Test a skipped, damaged and clean bounty. In co-op use the shared room hit counter and give each participating live fighter one die on success. Award once per room. Check Backbeat against one target and a group. Two targets hit by one finisher still give one charge. Check Twin Lessons with both families capped, one capped, both eligible and multiple eligible Duos.
- **Economy.** With 19 shards, reject Old Purse I. With 20, charge exactly 20. With all four blueprints revealed, 19,000 buys all 31 ranks. A fully purchased legacy save owes zero for its 23 ranks and can buy the eight new ranks for 1,000. Test cancel, stale quotes, rapid confirmation and reconnect. Save bounty outcomes, current offer width, per-zone usage, passed charms, shop stock and acquisition order on suspension.

### Economy acceptance tests

- Verify every §3 fixture in an isolated save, including the distinct 5-shard Keeper and 6-shard Chairman Practice awards. Verify the campaign Keeper at depths one and eight. A replay of the victory timer, multiple enemies in a single mini encounter and the final-area branch must each settle once.
- Win one ordinary room with a hit, then lose. After purchasing Old Purse I for 20, reload with zero banked and 20 lifetime. Win one more ordinary room with a hit on the same seed in a new campaign. Expect 4 banked and 24 lifetime. Replay the settlement, reload, and verify both numbers are unchanged.
- On fresh profiles, repeat the same boss as the first zone on three attempts. Expect boss credits of 30, 20 and 20, excluding rooms and minis. Refund progress stays at 1/3. Defeat two new bosses to unlock refunds. Confirm the fourth through eighth new marks still pay their first-time bonuses. Refund a rank and rebeat a marked boss. Its bonus stays spent.
- Give a fresh guest and an established host the same clean ordinary victory and first-zone boss win. The guest earns 21 + 30 = 51 and the host earns 5 + 20 = 25 from those two events. Rewind an unconfirmed event, reconnect twice, finish and leave. Confirm no extra award occurred. Test a late join separately. Credit only encounters in which that profile participated and whose outcome was confirmed.
- Keep Practice earnings and paid Workshop effects already present there. Do not add the new campaign-only rewards to Practice. Confirm PvP results leave the balance and marks unchanged. Test an old profile with a win and one without recorded progress, an interrupted save, a newer local purchase against a stale cloud copy and a fully purchased profile.

**Accounting check performed during planning.** The arithmetic model enumerated all 6,561 combinations of three to five ordinary rooms across eight zones. Each was checked with and without profile bonuses, both with all ordinary wins clean and with none clean. Replaying each modeled event left the wallet unchanged. Game saves and network settlement still require in-game verification. Run the game-level tests above after coding.

### Playtest priorities

1. Compare matching seeds with a fresh profile, Opportunity only, Discovery only and all categories. Preserve room layouts and enemy patterns by using separate reward rolls. Track first affordable purchase and the interval until each purchased feature appears.
2. Measure eligible rare offers per shop, actual rare purchases, unused dice, unique builds and time on reward screens. The 28.4% estimate is a useful check on shop rolls. A full row and limited gold still affect what players take.
3. Record discovery reveals, purchases, bounty attempts, Backbeat use, returned charms bought and Twin Lessons picks. If nobody uses a purchase, check whether players ever see its effects. If one prize crowds out the others, tune its payoff.
4. Separate Practice, solo and co-op. Compare at least 30 early defeats, 30 deeper defeats and 10 clears. Report median and middle 50% for shards, time to first purchase and time between purchases. Check boss times before changing combat.

**Decision after testing.** Keep prices fixed for the first pass. Check that anyone winning an ordinary room on a new campaign profile can buy a rank, even after an immediate loss. Investigate if four-zone attempts repeatedly pay much less than one third of a comparable clear or if the last Whetstone rank typically needs more than four full victories. Separate failed encounters from missed credits. If early progress drags, inspect the regular and mini payouts first. For late pacing, adjust the depth curve or Chairman award first. A timing target in hours needs human session data.

## Build references and scope

[Current design handoff](https://github.com/Skuhm/Baird-Bash-Inc./blob/5a63222199d90187fa9ea935563c06e9a5b76af5/DESIGN.md#L35-L43) · [Workshop prices, saves and effects](https://github.com/Skuhm/Baird-Bash-Inc./blob/5a63222199d90187fa9ea935563c06e9a5b76af5/index.html#L19525-L19621) · [Room awards](https://github.com/Skuhm/Baird-Bash-Inc./blob/5a63222199d90187fa9ea935563c06e9a5b76af5/index.html#L19183-L19224) · [Keeper award](https://github.com/Skuhm/Baird-Bash-Inc./blob/5a63222199d90187fa9ea935563c06e9a5b76af5/index.html#L25318-L25325) · [Merged PR #2](https://github.com/Skuhm/Baird-Bash-Inc./pull/2)

[Door generation](https://github.com/Skuhm/Baird-Bash-Inc./blob/5a63222199d90187fa9ea935563c06e9a5b76af5/index.html#L7167-L7196) · [Barrage Hall flip](https://github.com/Skuhm/Baird-Bash-Inc./blob/5a63222199d90187fa9ea935563c06e9a5b76af5/index.html#L9543-L9564) · [Drum Vaults finisher](https://github.com/Skuhm/Baird-Bash-Inc./blob/5a63222199d90187fa9ea935563c06e9a5b76af5/index.html#L13332-L13346) · [Trap Vault](https://github.com/Skuhm/Baird-Bash-Inc./blob/5a63222199d90187fa9ea935563c06e9a5b76af5/index.html#L18979-L18990) · [Mothlight fusion](https://github.com/Skuhm/Baird-Bash-Inc./blob/5a63222199d90187fa9ea935563c06e9a5b76af5/index.html#L16737-L16765) · [Power eligibility](https://github.com/Skuhm/Baird-Bash-Inc./blob/5a63222199d90187fa9ea935563c06e9a5b76af5/index.html#L24858-L24905) · [Dice and room bonuses](https://github.com/Skuhm/Baird-Bash-Inc./blob/5a63222199d90187fa9ea935563c06e9a5b76af5/index.html#L25017-L25049) · [Shop rules](https://github.com/Skuhm/Baird-Bash-Inc./blob/5a63222199d90187fa9ea935563c06e9a5b76af5/index.html#L25127-L25170)

This proposal leaves the five starting charm slots, all 16 family charms, power caps and boss scaling untouched. Slots six through eight remain undecided. No second currency, random shard bonuses, map changes, PvP work, art changes or deployment are included.
