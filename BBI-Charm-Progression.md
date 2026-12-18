# BBI • Charm progression, synergies and capacity

**Design study · 18 December 2026 · Original item #4 · Offer study at 5a63222 · Combat study at 7c8c47c**

**The skill ceiling comes from playing the build.** With Rebound, shooting three weak enemies can hit a marked elite harder than shooting it directly. [See the combat tests and proposed charm](#6-charm-and-power-synergies) and [how powers and charms change each other’s offers](#7-let-charm-picks-change-power-picks-and-vice-versa). Test the combat interactions before increasing capacity.

**Start with five slots. Test one extra charm card after the fourth zone boss. Test the sixth slot separately.** The card helps players find a missing piece. The slot helps them keep a second combination or an economy charm. They solve different problems.

## What a player sees

A player has Tinder, Hot Coal, Piggy Bank, Crowbar and Afterimage. They beat their fourth zone boss. The three usual charms appear alongside Blaze Heart. Its card reads **“Works with Tinder. Burning enemies take 30% more damage.”**

The player can sell Piggy Bank to strengthen the burn build, keep the economy for later shops or take a different reward. If they also have Hot Streak III, the card shows the existing Wildfire hint. No set bonus or extra configuration is needed. With six slots this same player could take Blaze Heart and keep Piggy Bank. That is the tradeoff the playtest should measure.

## 1. Where progression comes from

Every successful zone boss, including the Belfry Keeper, queues a charm pick. A complete campaign already has eight such picks before extra room rewards, the Drum Vaults bonus, shops or Lucky Start. A player who accepts a charm at every boss fills five spaces by boss five at the latest, or boss four with a starter charm. The Chairman gives no further charm pick. The earlier door-only estimate misses these guaranteed opportunities.

| Moment | Player decision | Proposed behavior |
|---|---|---|
| Opening | Try a trigger or take an immediately useful effect. | Preserve five slots and the saved Lucky Start preference. |
| Zones 1–3 | Find something that profits from a trigger. | Show a short, specific explanation on relevant offers and trades. |
| Fourth zone boss | Complete a combination or pivot. | Test one fourth card on the existing boss charm screen. Still take only one. |
| Zones 5–8 | Choose what to keep. | Show progress, effects lost and sale gold before replacing a charm. Test a sixth slot in a separate group. |
| Chairman | See the completed build pay off. | Preserve opportunities for very strong builds. Measure actual phase times before tuning bosses. |

## 2. A single extra offer at the midpoint

Roll the original three cards first and keep all three. For the bonus card, collect the partners below for every trigger the player has equipped. Drop equipped items and items already offered. Draw uniformly from the distinct remaining partners. If no partner qualifies, draw an ordinary fourth charm using the current rarity weights. Keep the draw separate from room generation. The normal three retain their normal odds.

| Held trigger | Candidate partners | What connects them |
|---|---|---|
| Ember · Tinder | Bellows, Blaze Heart | Every fourth direct hit starts or adds burn. Bellows can repeat burn ticks. Blaze Heart strengthens hits against burning targets. |
| Tide · Ripple | Mirror, Echo Chamber | The first direct hit on each enemy produces a follow-up. Mirror strengthens it. Echo Chamber needs a positive multi-hit chance to add a second one. |
| Shade · Tag | Hunter’s Mark, Cutthroat | The sword’s third swing marks. Later hits against marked foes benefit. Cutthroat grows with marked kills. |
| Volt · Live Rounds | Feedback, Battery | Every third connected shot applies shock. Feedback pays off at expiry. Battery grows with shock ticks. |

This is one extra option at one existing choice. It costs no shards or gold and grants no extra pick. It follows the current run’s build. There is no target selector, permanent preference or Workshop rank.

**Edge cases.** Count defeated zone bosses in this campaign. Exclude minis, the Chairman, Practice, PvP and extra picks from room mechanics. Put the extra card on the standard boss charm hand only. Reuse the normal four-card limit. If the hand already has four, keep all four. A die rerolls that same hand with the same rule. Pagination, reconnection and inspecting a trade cannot create a fresh roll. If there are too few legal charms, show the legal ones. Each co-op fighter uses their own row. Keep the current sell, replace and decline flow.

**One refinement before playtesting.** The initial model allows Echo Chamber even when the player has zero multi-hit chance. In the build, show its dependency explicitly. Test filtering it out when the player has no source of multi-hit chance. A temporary zero between fights does not prove the player lacks a source. The estimates below use the unfiltered version.

## 3. What the offer model found

I used the game’s charm definitions, rarity rolls, duplicate exclusions and boss queue to model eight successful boss picks. Each configuration used 12,000 seeded runs. The metric is the share ending with a specific trigger and both listed partners equipped. It measures access to a target trio. It does not measure damage, enjoyment or human play.

| Boss reward rule | Capacity | No starter | Start with the target trigger |
|---|---:|---:|---:|
| Existing three cards | 5 | 7.6% | 12.7% |
| Existing three cards | 6 | 7.7% | — |
| Existing three cards | 7 | 7.9% | — |
| Existing three cards | 8 | 7.9% | — |
| One random fourth card at boss 4 | 5 | 8.2% | 13.3% |
| One related fourth card at boss 4 | 5 | **17.7%** | **38.8%** |
| Same offer, sixth slot opens before boss 4’s reward | 5 → 6 | 17.9% | 39.0% |
| Same offer, seventh also opens before boss 6’s reward | 5 → 6 → 7 | 17.9% | 39.2% |
| Related fourth card at bosses 3 and 6 | 5 | 35.4% | 80.2% |

**Why try it once?** Two related offers plus a matching starter completed the chosen trio in four out of five modeled runs. That risks making repeat runs too predictable. A single related offer leaves more room for improvisation. With no starter, a matching fourth card was possible in 7,095 of 12,000 modeled runs. The remaining runs got the ordinary fallback.

**Bias check.** The first test deliberately rewards the exact partners the model seeks. I repeated it with one unlisted partner per trio. The targets were Tinder / Blaze Heart / Hot Coal, Ripple / Mirror / Tally, Tag / Hunter’s Mark / Lingering Mark and Live Rounds / Battery / Mixed Bag. With five slots and no starter, completion was 16.4% with the original hand, 17.4% with one random fourth card and 21.5% with the related card. The smaller gain is a better reason to test the idea on a broader range of builds.

**Limits.** Three desired charms fit in five slots. That makes this a weak test of what a sixth slot does for two simultaneous combinations. The player model always protects its target, accepts filler while it has space and declines irrelevant offers when full. With only eight guaranteed offers, the five-slot version faces three full-row decisions without a starter, or four with one. Extra doors and shops can bring that pressure forward. No door rewards, shops, rerolls, failed encounters, extra groove rewards, Workshop rarity changes or combat were included in the table.

**Reproduction.** Use personal reward seeds 1–12,000, cycling Ember, Tide, Shade and Volt in that order. Use the 39 campaign charms and 70 / 25 / 5 rarity weights. Prioritize the trigger, then the two partners in listed order. Otherwise take the first ordinary card while space remains. At capacity replace the leftmost non-target only for a missing target. Keep the base random stream separate from the extra draw. Each ordinary hand uses charmChoices(3, equipped IDs), with no intervening personal rolls. The fallback uses charmChoices(1, equipped IDs plus the three offered IDs). Seed the extra draw with the original seed XOR the low 32 bits of 0x9e3779b9 times the one-based boss number. Iterate triggers in current row order. Capacity-only rows use fixed sizes for comparison. Dashes in the table indicate untested cases.

## 4. Four interactions worth explaining in the game

| Family | Verified interaction | Suggested player-facing hint |
|---|---|---|
| Ember | Slow Burn doubles duration but lowers the stack cap from five to three. With five immediate applications and no refresh, base burn totals 72 instead of 60 over its lifetime. Hot Coal peaks at +30% instead of +50% from that owner’s burn. | “Longer burn, fewer stacks. Hot Coal loses some burst.” |
| Tide | Deep Water raises the multi-hit cap from 60% to 85% and lowers follow-up base damage to 75%. At 60% chance the expected first follow-up falls from 0.60 to 0.45 base hits. At 85% it reaches 0.6375. | “Best when your build can exceed the normal multi-hit cap.” |
| Shade | A rank-one Tag mark adds 15% for two seconds. Lingering Mark adds one second on expiry. Grudge doubles the bonus to 30% and holds one mark. Replacing it clears the old one without triggering Lingering Mark. | “Grudge holds one mark. Lingering Mark needs a mark to expire.” |
| Volt | With Feedback and an empty Battery counter, one shock application deals 12 raw damage over three seconds or 9 with Overcharge over two. Five immediate applications deal 36 or 45 respectively. The shorter window gives four Battery ticks instead of six. | “Overcharge favors fast stacking. Feedback triggers when shock expires.” |

These checks used isolated status and chance functions. Burn and shock examples use a stationary surviving target, half-second ticks, no powers or damage modifiers, no refresh after application and no Bellows. Tide’s calculation excludes Echo Chamber, guaranteed follow-ups, crits and powers triggered by follow-ups. In particular, Ripple alone does not make Echo Chamber roll above zero.

**Show the consequences of a swap.** Use the existing card and shop text. Explain one relevant effect at a time. If the sale breaks a pending evolution, name the lost requirement. Keep an acquired evolution. Show the current progress on Kiln, Cutthroat, Battery or High Tide. In the current build the first three use run counters, while High Tide reads the clean streak. Treat reacquisition and hit resets separately. Preserve left-to-right order. On an isolated 100-point hit Whetted then Prism gives 150, while reversing them gives 145. Event triggers such as Tinder cannot be judged by the direct-hit preview alone.

## 5. Choosing a capacity

The repository’s isolated hit test produced these best rows using the 23 original charms. The full game also has 16 family charms. These values are multipliers on a specified hit, with no claim about sustained damage or time to kill.

| Capacity | Ordinary boss hit | Post-dash burst | Burst after ten clean rooms |
|---|---:|---:|---:|
| 5 | 4.10× | 6.80× | 10.08× |
| 6 | 4.44× | 8.93× | 13.61× |
| 7 | 4.66× | 11.61× | 17.86× |
| 8 | 4.89× | 15.09× | 23.22× |

One extra space raises the best ordinary boss example by about 8% and the burst example by about 31%. Even an empty space has value. With only Brawn equipped, a plain 100-point hit rises from 155 to 165 when the sixth slot opens. Opening it partway through the run preserves the original opening balance.

### Next playtest

Compare four groups on matching room seeds and the same Workshop profile. Run each with and without Lucky Start, then repeat with Deep Shelves and Better Finds. Keep boss health and damage fixed.

| Group | Fourth boss charm offer | Capacity |
|---|---|---|
| A · Current | Three cards | Five all run |
| B · Offer only | Three plus one related card or fallback | Five all run |
| C · Capacity only | Three cards | Five, then six before the fourth boss reward |
| D · Both | Three plus one related card or fallback | Five, then six before the fourth boss reward |

- Record when the row first fills, useful offers declined, and whether players sacrifice a growth charm, an economy charm or part of a working combination. Ask why they declined. A decline alone does not prove a slot shortage.
- Measure how often two distinct interactions actually trigger in the same late zone. Track the sixth slot’s use and whether players keep the same universal multiplier there. Separate damage from direct hits, status ticks and follow-ups.
- Compare Keeper and Chairman phase times, damage taken and survival across matched builds. Preserve the possibility of a powerful, deliberately assembled build. Look for routine phase skips on ordinary builds and broken phase gates.
- Test co-op rows with different starter charms. Check the fourth card, sell price, decline path, controller paging, phone layout and reconnect. Check first-time and repeat rewards against the existing Workshop handoff.
- If B solves missing pieces but players keep losing a useful second interaction, compare D directly with B. If the sixth slot mainly holds an unconditional multiplier, retain five and revisit the offer pool. Keep slots seven and eight, copying and slot-free variants open until there is evidence for them.

The sixth slot in this experiment is a temporary campaign rule. It has no Workshop price and makes no change to the 19,000-shard economy. Permanent capacity remains undecided. For implementation, use [BBI-Duo-Design.md](BBI-Duo-Design.md) for the final effect rules and [WORKSHOP.md](WORKSHOP.md) for the economy. Keep the capacity experiment separate from the five-slot campaign.

## 6. Charm and power synergies

**Let a skilled player break a room.** The most interesting prize is a build that changes who you hit, which attack you hold back or where you finish a dash. A player who recognizes the opportunity should sometimes erase a wave or melt a boss phase. Keep that payoff even if the damage chart looks outrageous.

Design around three decisions. During the draft, recognize what an ordinary charm makes possible. In combat, create the situation that pays it off. When the room changes, decide whether to keep using the trick. Five spaces should usually leave a painful choice between two strong effects.

### First prototype • Rebound

> **Rebound** — If a foe dies before your echo lands, the echo jumps to your nearest marked enemy within 4.5 units of the fallen foe. A killing blow can still earn Ripple’s first echo.

Picture a dangerous elite surrounded by three nearly dead enemies. Dash through the elite to mark it. Turn away. Shoot each of the three weak enemies once. Each dies, Ripple supplies an echo and Rebound sends all three back to the elite. Echo Finish turns each arrival into a finisher. Executioner sees the mark and guarantees a crit. Downpour adds Tide damage. **You just killed the entire escort to land three critical finishers on an enemy you never shot.**

The five slots are **Ripple → Mirror → Rebound → Hunter’s Mark → Lucky Eye**. Powers are Shadow Step III, Executioner, Riptide III, Downpour III and Echo Finish. An earlier version of the trick works with just Ripple, Rebound and Shadow Step. Tag can replace the dash mark if the player can land a third swing on the intended destination. A queued sword echo can also jump if another effect kills its target before impact.

| Three shots in the isolated prototype | Mean damage to elite | Escorts killed |
|---|---:|---:|
| Shoot the marked elite every time | 87.5 | 0 |
| Replace Rebound with Whetted and shoot the elite | 94.9 | 0 |
| Shoot the three escorts and miss the mark on the elite | 0 | 3 |
| Mark the elite and shoot the escorts, without Echo Finish | 99.0 | 3 |
| Mark the elite and shoot the escorts, full combination | **156.1** | **3** |

**Why keep the weaker direct option?** Whetted wins a straight duel. Rebound rewards leaving fodder alive until the right moment. If the next room has one boss and no adds, the player has a real reason to sell it. An experienced player might instead keep it for the next summon phase. The nearly 80% increase over direct fire is desirable.

**Prototype scope.** This is a proposed new charm tested in memory. Each 5 HP escort was 3 units from a stationary 100,000 HP target. The test modeled death by flagging the escort dead. It omitted kill rewards, movement, death effects and projectile travel. In the full build, the current hit code discards an echo when its target dies and suppresses normal follow-ups on lethal hits. The prototype changed only that behavior and target selection. It added no damage bonus.

**Rules for a playable version**

- Queue the usual echo on a surviving target. On a lethal direct first hit, preserve only the guaranteed Ripple echo if Rebound is equipped. Consume that first-hit opportunity once. No fresh random multi-hit or Echo Chamber roll on a corpse.
- Resolve at the original echo time. If the initial target died, use its death position. Select the closest living, active enemy bearing the shooter’s mark inside the normal arc range. Break ties by stable spawn order. Without a valid destination the echo fizzles. Defer to the usual room reset and owner disconnect cleanup.
- Use the original attack’s base and owner. Evaluate crits, marks, buffs, guard and charm order against the destination at impact. Keep Deep Water’s penalty. Each earned echo can move once and resolve once. It cannot spend the destination’s Ripple, increment Tinder or Live Rounds, or roll another echo.
- Let Death Mark’s jump or a fresh Tag change the destination before impact. Grudge lets the player pin one destination but can move it by accident. Killing a guard with a third swing and marking a surviving guard are different outcomes.
- Show a short trail from the fallen enemy to the destination. Flash Rebound and the receiving mark. Teach the interaction with one card line, “Ripple can bounce even on a one-shot.” Leave the full combination for players to find.

### Three ways to break the current combat system

These tests use **existing combat functions** from [main at 7c8c47c](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L7326-L7599). Rebound is absent from all three tests.

#### A. Shade × Tide • commit to the crossing

**Mirror → Grudge → Hunter’s Mark → Afterimage → Lucky Eye**  
Shadow Step III, First Strike III, Executioner, Riptide III, Riptide Dance, Echo Finish and the Clean Finish mastery.

Cross the dangerous target first. Land the entire sword combo inside the post-dash window. Clean Finish makes the opener a finisher. Grudge holds and doubles the mark bonus. Executioner guarantees crits on marked finishers, including echoes with Echo Finish. Riptide Dance makes the mark useful for generating echoes too. Each finisher builds Soak for later swings. The first echo roll occurs before the new Soak stack.

| Same three connected swings | Mean damage |
|---|---:|
| No dash | 39.7 |
| Dash beside the target | 105.0 |
| Cross the target, powers and mastery only | 125.0 |
| Cross the target, full row and powers without Clean Finish | 332.5 |
| Cross the target, full build | **423.5** |

The full build’s median was 425.7 and its 90th percentile was 615.2. The very large payoff survives ordinary luck. **Do not dash between swings two and three in Crawl.** The dash cancels the combo. Blade Dash can also spend the enhanced opener on an unintended enemy.

One slot changes the goal. Swap Lucky Eye for Ripple and mean echoes rise from 0.76 to 1.82 while damage falls to 385.8. Keep Lucky Eye for the duel. Try Ripple when every extra finisher can blast a crowd. Moving Mirror to the end of the original row lowers mean damage to 411.8 because its bonus misses the earlier multipliers.

#### B. Ember × Tide • stop shooting the same enemy

**Ripple → Mirror → Hot Coal → Mixed Bag → Blaze Heart**  
Flare Finisher III, Riptide III, Downpour III, Chill I, Steam and Echo Finish.

Pull three enemies together. Hit the middle one, then the two outside targets. Each untouched foe is a fresh Ripple. Echo Finish turns the follow-up into a Flare Finisher blast, Downpour adds Tide and Steam crosses between the two families. The opening blast also primes Hot Coal, Mixed Bag and Blaze Heart on later hits.

| Three connected shots | Mean immediate damage across the pack |
|---|---:|
| Focus the middle enemy in a tight group | 148.0 |
| Rotate targets when enemies are spread out | 189.0 |
| Rotate in a tight group without Echo Finish | 95.4 |
| Rotate in a tight group without Ripple | 18.9 |
| Rotate in a tight group with both | **396.9** |

Riptide III contributed zero extra damage to these three shots. Its Soak pays off when the player switches to the sword. In a gun-focused run, spend those ranks elsewhere. In a mixed run, fire into the pack first and enter melee with three stacks already built. Test whether controller aim lets players change targets reliably.

#### C. Volt × Shade × Tide • pick the second target first

**Fresh Cut → Slipstream → Hunter’s Mark → Lucky Eye → Afterimage**  
Capacitor III, Still Water III, Shadow Step III, First Strike III, Overload III and Executioner.

Let Capacitor charge. Wait two seconds without attacking. Cross two fresh enemies, then fire once into the one whose nearest neighbor is the priority target. Still Water turns the shot into a finisher. Executioner guarantees its crit. Capacitor arcs half the hit to the nearest other enemy. Overload III increases the arc against the marked recipient by 70%.

| One charged shot | First target | Intended neighbor | Distractor |
|---|---:|---:|---:|
| Fire after 1.95 seconds of restraint | 48.2 | 41.0 | 0 |
| Fire after 2.05 seconds | **109.4** | **92.9** | 0 |
| Same timing, a closer unmarked enemy intercepts the arc | 109.4 | 0 | 54.7 |

Grudge helped the first build but would prevent holding both marks here. Blade Dash risks spending the charge before the shot. An attentive player can pass on either upgrade for a good reason.

### Test conditions

Each row above uses 10,000 seeds, 1–10,000, with the game’s seeded random function, Light Feet, zero Workshop damage, no prior streak and unguarded stationary targets. All attacks land. Three-hit examples use contact times of 0.25, 0.45 and 0.65 seconds, resolving due echoes before the next hit. Sword bases are 10, 10 and 16. Shot base is 6. The pack tests used three targets of radius 0.4 spaced 0.9 or 2.4 units apart in a line. The arc test had a charged meter, a shot 0.25 seconds after dash start and two marks already applied.

These are damage totals for scripted contacts. The tests inject dash and targeting conditions, exclude status ticks, enemy behavior, collision, travel, human input, aiming difficulty and the odds of drafting each build. They cannot establish campaign DPS or prove that every sequence is practical in every mode. Verify those separately in playable rooms.

## 7. Let charm picks change power picks and vice versa

**Proposed campaign rules.** Start with the existing effects. A charm that produces a real condition should let the player draft a power that uses it. A power that produces that condition should make matching charms easier to recognize. Keep the opportunity cost of a bad fit.

| Equipped charm | Additional legal power offers | What makes it work |
|---|---|---|
| Tinder | Kindling | Every fourth direct hit can start burn. Later attacks roll the higher crit chance. |
| Tag | Executioner | The true third sword swing marks after its damage. Follow with another finisher while the mark is up. An Echo Finish follow-up can do this immediately. |
| Live Rounds | Chill and Overload | The third connected shot applies shock. The status path already checks Chill, and Overload improves the shock pulses. |

Keep ordinary prerequisites as alternative paths. Check the equipped row when creating a new hand. Selling the only source leaves a learned power intact. Explain the missing trigger on the sale preview, and postpone further ranks that require it until a source returns. Respect normal rank caps. A charm never counts as a learned family for a Duo, never satisfies a level requirement and never awards an evolution by itself.

**A status and a damage event have different consequences.** Tinder can start burn without dealing an Ember hit. Live Rounds can apply shock without dealing a Volt hit. Neither by itself should enable Chain Lightning, build Overheat or trigger Steam. A proper family hit still uses the existing rules. Keep these distinctions visible in short effect text.

### Make the fourth boss card sensitive to powers

Keep the original offer model in §2 as the control. For a second version, build the one bonus card’s candidate pool from equipped triggers **and** learned powers. Use the union of unique legal candidates with equal weight. Preserve the normal three cards, eligibility exclusions, one pick and fallback. Never give a second bonus card for qualifying twice.

| Current power | Additional candidates | Why the card matters |
|---|---|---|
| Flare Finisher, Fire Trail or Flashpoint | Hot Coal, Blaze Heart | A power can supply burn without Tinder. |
| Downpour or Echo Finish | Ripple, Mirror | Start follow-ups on fresh targets or strengthen existing ones. Offer Mirror only with a way to generate echoes. |
| Shadow Step | Hunter’s Mark, Cutthroat | Choose immediate damage or growth from marked kills. |
| Live Wire, Thunder Stomp or Capacitor | Feedback, Battery | Choose expiry damage or growth from shock pulses. Capacitor needs a second target to shock through its arc. |

Keep Echo Chamber out of the related pool without a viable chance source. Count a temporary setup like Riptide even between fights. For Riptide Dance require a real route to a mark or Adrenaline. Ripple by itself guarantees the first echo but still leaves the second roll at zero. Keep the ordinary card pool open for speculative picks.

Rebound can enter the experimental bonus pool once the player can both generate echoes and mark enemies. Test its natural discovery separately. The earlier 12,000-run results describe the original charm-only model. Rerun before drawing any conclusion about these expanded odds.

### All six family pairs need a different reason to exist

| Pair and existing Duo | Player’s decision | A route worth discovering |
|---|---|---|
| Ember × Tide · Steam | How tightly can I group enemies before I spend their first hits? | Ripple and Echo Finish spread Flare blasts. Switch to the sword once Soak is ready. |
| Tide × Shade · Riptide Dance | Do I keep one valuable mark or move it to collect kills? | Grudge and Hunter’s Mark reward staying. Tag and Cutthroat reward moving. Rebound would turn the small enemies into ammunition. |
| Shade × Volt · Static Step | Which enemy must I reach before the dash window shuts? | Shadow Step and Overload reward tagging a high-HP target. Land fast direct strikes for Static Step. Echoes cannot trigger its extra Volt hit. |
| Ember × Shade · Snuff Out | Which weakened enemy should die first? | Tag an enemy near the pack. Build burn with Fire Trail, then take the kill with a strike. Contagion spreads statuses and Death Mark can move the mark. Snuff Out excludes the Keeper. |
| Ember × Volt · Overheat | Should I spend my burst early or build crit chance first? | Use Flare Finisher and Chain Lightning in a crowd. Successful Volt hits build room crit chance. Pivot to Lucky Eye and Searing Crits against the survivor. |
| Tide × Volt · Shatter | Is the immediate burst worth losing freeze time? | Chill and Flash Freeze can trigger Shatter. The instant thaw removes a window for Executioner. Use a mark to restore that route or break a guard for another burst. |

### Two further experiments if Rebound works

Keep these out of the first test. Each is a separate candidate charm that changes a combat decision. The numbers are starting values for testing.

**Backdraft · Ember.** “Stomp a burning enemy to spend its burn in a blast.” Snapshot the player’s burn just before a successful direct stomp. Consume it once. Deal the remaining scheduled base burn damage in one packet to the victim and each enemy inside Flare range. Calculate remaining ticks from the next tick and the remaining duration, including a tick exactly at expiry. Include Kiln’s flat tick bonus. Do not predict Bellows rolls. Process fresh burn applied by the stomp separately.

Five fresh normal stacks can deliver 60 damage per enemy. Three fresh Slow Burn stacks can deliver 72. Waiting lets Bellows earn extra ticks but shrinks the explosion. Detonating removes the victim’s Hot Coal and Blaze Heart setup. A player can dive early, let a crowd gather or preserve burn for the duel. The blast is stored status damage and cannot start another blast, fire Steam or reapply burn.

**Ground Wire · Volt.** “Dash through shocked foes to carry their charge. Release it where you land.” On the first crossing of each enemy per dash, take that player’s shock stacks and clear their timers. At dash end release one Volt family hit worth 6 per stack carried to each enemy within 1.6 units plus its radius. Empty the charge before resolving hits. A cancelled dash or room change clears the carried charge. Taking stacks is consumption, so Feedback does not fire and Battery loses future ticks.

Thread three enemies with three stacks each, then land beside the marked elite. Nine stacks yield 54 base Volt damage per nearby enemy. Overload III brings the elite’s hit to 91.8 before other bonuses. Overcharge lets a player carry more if they can move before the short timer expires. Chain Lightning and Chill can respond to the landing hit. A miss loses the charge. A newly shocked enemy can fuel the next dash only.

### Playtest order and acceptance

1. **Prove the controls.** Recreate the three existing attacks in a playable room. Test mouse, controller and touch. Check whether the player can choose the next target, recognize a mark and distinguish a charged shot from a normal one under pressure. Log actual hits and misses.
2. **Test Rebound in five slots.** Use a marked elite and three fragile escorts, then the same elite alone. Vary distance, kill order and mark timing. Test two co-op shooters, simultaneous deaths and a mark moving while an echo is in flight. No hit may steal another fighter’s mark or duplicate a reward. Repeat with Echo Chamber, Deep Water and no Ripple.
3. **Test access separately.** Compare normal eligibility against charm-enabled powers with the same seeds. Then compare the original and expanded fourth card. Track when the first interaction fires, how many runs find a second one, how often a pick stays dormant and whether players discover an alternate use without a recipe.
4. **Measure the ceiling.** Replay the same build and room with a straightforward approach and a planned sequence. Compare clear time, damage taken, best burst, boss phases and the final charm sold. Keep the strongest outliers for review. A trick that consistently wins even when mistimed or aimed at the wrong enemy needs a clearer cost. A spectacular payoff that depends on execution is a success.
5. **Keep combat finite.** Preserve existing rank limits, boss damage gates, shields and phase transitions. Resolve each death, reward and status consumption once. No echo generates an echo. Steam cannot answer its own secondary hit. Chain Lightning cannot arc from its own arcs. Fix any looping trigger at its source. Avoid a global damage ceiling.

Keep the permanent Workshop automatic. These decisions happen inside a run through combat and existing rewards. No additional currency, setup screen, saved loadout, mandatory recipe panel or PvP changes.

**Source checks for this pass** · [Powers, Duos and evolutions](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L1052-L1149) · [Charms](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L1202-L1251) · [Triggers and echoes](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L7416-L7512) · [Status and mitigation](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L7600-L7688) · [Offer eligibility](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L24868-L24888)

## Roadmap order

| Position | Work |
|---|---|
| 1 | Permanent Workshop · ready for Claude |
| 2 | Shard economy · ready for Claude |
| 3 | Charm progression, synergies and capacity · original #4, combat prototype ready for playtest planning |
| 4 | Branching world map and exploration |
| 5 | Campaign difficulty and boss balancing |
| 6 | Discovery puzzles, secrets and additional unlock conditions |
| 7 | Endgame and replayability |

The existing Discovery purchases, Recipe Book and refund gate remain part of the Workshop handoff.

## Game references

[Design handoff](https://github.com/Skuhm/Baird-Bash-Inc./blob/5a63222199d90187fa9ea935563c06e9a5b76af5/DESIGN.md) · [Charm definitions](https://github.com/Skuhm/Baird-Bash-Inc./blob/5a63222199d90187fa9ea935563c06e9a5b76af5/index.html#L1196-L1251) · [Boss rewards](https://github.com/Skuhm/Baird-Bash-Inc./blob/5a63222199d90187fa9ea935563c06e9a5b76af5/index.html#L24929-L24935) · [Reward rolls](https://github.com/Skuhm/Baird-Bash-Inc./blob/5a63222199d90187fa9ea935563c06e9a5b76af5/index.html#L24897-L24905) · [Damage and order](https://github.com/Skuhm/Baird-Bash-Inc./blob/5a63222199d90187fa9ea935563c06e9a5b76af5/index.html#L7326-L7398) · [Family triggers](https://github.com/Skuhm/Baird-Bash-Inc./blob/5a63222199d90187fa9ea935563c06e9a5b76af5/index.html#L7404-L7464) · [Status effects](https://github.com/Skuhm/Baird-Bash-Inc./blob/5a63222199d90187fa9ea935563c06e9a5b76af5/index.html#L7592-L7634) · [Hit benchmark](https://github.com/Skuhm/Baird-Bash-Inc./blob/5a63222199d90187fa9ea935563c06e9a5b76af5/tests/charm-balance.cjs) · [Campaign tests](https://github.com/Skuhm/Baird-Bash-Inc./blob/5a63222199d90187fa9ea935563c06e9a5b76af5/tests/progression.cjs)
