# BBI · Duo powers and the skill ceiling

**Campaign design for Claude · 18 December 2026 · Original roadmap item 4**  
Campaign proposal based on main at [7c8c47c](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L1042-L1154). Six Duos exist today. The other six and the twelve charms below are proposed gameplay. No changes to the live game, PvP, permanent Workshop or economy.

**A good build changes the next input.** Picture four enemies. One player keeps the weakest alive as a safe place to land a stomp. Another kills it first so its echo strikes the elite. A third herds everyone together, avoids a premature crit and waits until the room is ready to explode. All three should have a chance to clear the room in a single move.

## At a glance

| Pair | Current Duo | Proposed Duo | Three ways to play |
|---|---|---|---|
| Ember × Tide | Steam | **Boilover** | Fireworks · Boiler room · Dive bomber |
| Ember × Shade | Snuff Out | **Redline** | Headsman · Plague · Bloodlust |
| Ember × Volt | Overheat | **Ignition** | Live furnace · Demolition · Delayed reaction |
| Tide × Shade | Riptide Dance | **Low Tide** | Duelist · Bank shot · Skater |
| Tide × Volt | Shatter | **Reservoir** | Icebreaker · Firing squad · Storm front |
| Shade × Volt | Static Step | **Switchboard** | Assassin · Switchyard · Lightning courier |

### What belongs in the game

- Four families, two single-rank Duos per pair and five charm slots. Either Duo can appear first. A player may eventually take both. These are ordinary campaign picks. There is no forced path, new setup screen, family limit, extra currency or Workshop respec.
- Each pair gets two new charms that can work in other builds. A charm needs a way to use its effect. It never requires its named Duo. Rebound, Backdraft and Ground Wire are the same three concepts from [BBI-Charm-Progression.md](BBI-Charm-Progression.md), counted once.
- The 18 routes are examples for designers and test cases for Claude. The game surfaces the next useful interaction on a card. It never asks the player to select a route or own the entire row.
- The opening assumes rank I powers and the listed charms. Take all opening powers before looking for a Duo. The five-slot order is one late-run example. A listed evolution is a stretch goal. If its required charm replaces another, take the evolution while that charm is equipped. The original charm may have to be found again. Selling a charm after evolving preserves the evolution.
- Keep the four current evolutions. They already let one charm alter an entire family. Add no new evolution currency, rank, menu or mandatory third family.

### First playable test

Start with **Reservoir** in a campaign room that supports shooting and stomping. Give the tester Chill, Thunder Stomp and Reservoir. Let them face three tough enemies and one fragile enemy near the player. Repeat the same room with Shatter and Flash Freeze instead of Reservoir. Watch which enemy they try to preserve, where they land and how they react to a lost target. If both runs produce the same decisions, revise the interaction before adding more rewards.

The tests below assume normal unguarded recipients unless stated. All new numbers are initial tuning values. The final section distinguishes mocked checks from playable tests.

## 1. Ember × Tide

**Cluster for overlapping blasts or invest in the value of a single echo.** Three shots rotating targets can trigger three blasts. A stacked echo can instead splash two neighbors at full strength.

| Power | What the player sees | When to offer it |
|---|---|---|
| Steam · current | Ember and Tide hits repeat once at 30% base damage as the other family. Only Chill supplies the slow. | One reachable Ember or Tide family hit. A bare burn from Tinder is insufficient. |
| Boilover · new | Echo a burning enemy to spend one burn stack and splash the echo into two nearby foes. | Burn and a way to earn an echo. |

### Boilover in combat

On a successful echo, after Wick and before damage, reserve one of the attacker's burn stacks on the target. Calculate the echo with that stack still present. Spend the stack on contact. At zero clear the burn timer. A lethal echo still splashes from its contact point. Copy the echo’s calculated damage before target defenses to the two nearest other enemies within 3 units. Resolve each copy against that recipient’s defenses. Copies are secondary damage. They cannot crit again or apply family effects.

The first splash can kill the intended target of the next echo. Keep applying burn for a sustained fight or spend it all on the crowd. One coal flies to each splash target. A burn pip disappears.

**Test case** · A 40-point echo into a marked burning target with two unguarded neighbors deals 40 to each. Four neighbors still yield only two copies. With no neighbor the stack is still spent.

| New charm | Card text | Resolution |
|---|---|---|
| Wick · uncommon | Your first echo on each foe adds burn just before impact. | Once per owner and destination, before Boilover checks its fuel. Rebound uses the final destination. |
| Backdraft · rare | Stomp a burning foe to spend the burn in a blast. | Spend the owner’s remaining burn ticks in Flare range. See the full trigger order in section 7. |

### ET1 · Fireworks

**Open with** Flare Finisher → Downpour and Ripple. **Look for** Steam → Chill → Echo Finish.

**Five slots** · Ripple → Mirror → Hot Coal → Mixed Bag → Blaze Heart

Group three enemies. Shoot a different one each time so Ripple produces three Downpours. Echo Finish turns them into three Flare blasts. Steam adds the other element, and Chill keeps the pack in range.

**Tradeoff** · Leave one target untouched for a second wave. Against one enemy, switch to the sword after the first echo. Without Echo Finish, use the natural combo blast.

**Optional evolution** · Hot Streak III + Blaze Heart → Wildfire. The example row already holds the charm.

### ET2 · Boiler room

**Open with** Hot Streak → Riptide and Wick. **Look for** Boilover → Flare Finisher.

**Five slots** · Wick → Mirror → Echo Chamber → Blaze Heart → Lucky Eye

Use a sword finisher to build Soak. Wick lights the first echo on each foe. A crit with Wildfire supplies fuel for another splash. Attack the durable enemy in the center and let copies kill the two fragile ones.

**Tradeoff** · When the carrier dies too early the next echo can vanish. Trade Echo Chamber for Tinder if fire runs out before you can replace it. Without Wick, draft Flare first.

**Optional evolution** · Hot Streak III + Blaze Heart → Wildfire. The example row already holds the charm.

### ET3 · Dive bomber

**Open with** Fire Trail → Undertow and Backdraft. **Look for** Steam → Chill.

**Five slots** · Hot Coal → Slow Burn → Backdraft → Kiln → Blaze Heart

Lead a pack through your fire trail, land Undertow to slow it with Chill and stomp the freshest three-stack burn. Three fresh Slow Burn stacks can deliver 72 damage to every foe in the blast before Kiln or defenses. Reapply fire before the next dive.

**Tradeoff** · Against one enemy keep burn for Hot Coal and Blaze Heart. A premature stomp trades both bonuses for a weak blast. Where stomps are unavailable, take Bellows instead.

**Optional evolution** · Hot Streak III + Blaze Heart → Wildfire. The example row already holds the charm.

## 2. Ember × Shade

**Choose the victim that sets up your next kill, or risk staying hurt to charge a dash.** One weakened enemy can seed marks across the pack. A low-health finisher can store most of a health bar as fire.

| Power | What the player sees | When to offer it |
|---|---|---|
| Snuff Out · current | A strike that leaves an eligible enemy below 15% HP finishes it. The Keeper is excluded. Respect protected boss phases. | Direct attacks or echoes. Always available in ordinary combat. |
| Redline · new | A finisher on a marked enemy stores your missing HP. Dash through an enemy to release it as fire. | A way to mark. The target may survive the finisher. |

### Redline in combat

On a direct finisher against a target already marked at contact, store the player’s missing HP at that instant for 4 seconds. Any direct hit that counts as a finisher qualifies, including Clean Finish and Still Water. Store before healing from kills. The larger of the old and new amount survives until its original expiry unless replaced by a strictly larger value. On the next dash’s first enemy contact, clear the bank and deal one Ember family hit for the stored amount. Missing with that dash wastes it. Resolve after movement marks and before Blade Dash. A new bank earned during this dash waits for the next one.

Healing after banking is safe. Holding low HP allows a second huge payout, at the risk of losing the run. At full health the finisher stores nothing. A red fill on the dash icon shows the bank and fades over four seconds.

**Test case** · At 22/100 HP bank 78. Heal to 60. The next qualifying dash still releases 78 base. A second enemy crossed gets nothing. An echo finisher stores zero.

| New charm | Card text | Resolution |
|---|---|---|
| Ash Brand · uncommon | First time a foe reaches three burn stacks, mark it. | Once per owner and foe. Use normal mark strength and Grudge’s replacement rule. |
| Pallbearer · rare | A marked kill puts two burn stacks on nearby enemies. | Only on your credited kill of your mark. Apply within 2.5 units after Contagion, before any new attack. No instant damage. |

### ES1 · Headsman

**Open with** Shadow Step → Flare Finisher and Hunter's Mark. **Look for** Snuff Out → Executioner.

**Five slots** · Bully → Cutthroat → Hunter's Mark → Lucky Eye → Afterimage

Drive a marked elite just above the execution line. Aim the next finisher so it clips a weaker guard too. Snuff Out finishes eligible enemies below 15% after the strike. Follow the jumping mark to keep Cutthroat growing.

**Tradeoff** · Save a direct hit for the threshold. A burn tick alone cannot execute. On the Keeper, trade Bully for Crowbar and play for guaranteed finisher crits.

**Optional evolution** · Shadow Step III + Hunter's Mark → Death Mark. The example row already holds the charm.

### ES2 · Plague

**Open with** Fire Trail → Adrenaline and Ash Brand. **Look for** Snuff Out → Flare Finisher → Contagion.

**Five slots** · Ash Brand → Pallbearer → Kiln → Hot Coal → Blaze Heart

Keep a pack in fire until the first enemy carries three stacks and a mark. Finish that enemy in the middle. Contagion carries its statuses and Pallbearer adds two burn stacks. Fresh three-stack marks prime the next kill.

**Tradeoff** · Hold the last hit until the pack closes. With no Contagion, use Fire Trail to supply the missing burn stack. Grudge would collapse multiple marks into one.

**Optional evolution** · Hot Streak III + Blaze Heart → Wildfire. The example row already holds the charm.

### ES3 · Bloodlust

**Open with** Fury → Shadow Step and Last Stand. **Look for** Redline → Executioner → First Strike.

**Five slots** · Last Stand → Grudge → Hunter's Mark → Afterimage → Lucky Eye

Mark a target, complete a three-hit combo at low health and bank the missing HP. Heal if possible, then cross the next target to unload it. Fury and First Strike can amplify the Ember hit at release if you are still below 35% HP and inside the dash window. Repeat against a lone boss during safe openings.

**Tradeoff** · A dash used to flee spends the bank. With reliable healing, favor storing a large hit once and recovering. Staying wounded maximizes damage and risks the run.

**Optional evolution** · Shadow Step III + Hunter's Mark → Death Mark. The example row already holds the charm.

## 3. Ember × Volt

**Decide when to welcome crits and when to delay them.** A packed room can max the crit bonus in two finishers. Five stacks can burn the whole pack in one critical hit.

| Power | What the player sees | When to offer it |
|---|---|---|
| Overheat · current | Each successful Volt family hit adds 3 percentage points of crit chance for the room, up to 30. | A reachable Volt family hit. Applying shock by itself cannot raise the counter. |
| Ignition · new | Crit a shocked foe to burn the whole pack. More shock means a bigger blast. | A repeatable source of shock. Ordinary crits count. |

### Ignition in combat

Snapshot the attacker’s existing shock on a direct critical hit. Consume all those stacks after calculating that hit and before adding new statuses. Deal one Ember family hit per victim for 12 times the spent stacks in a 2.5-unit radius, including the original target if alive. A lethal crit still centers the blast. Shock applied by the triggering hit or its children belongs to the next cycle. Consumption skips expiry effects.

An early crit may spoil the five-stack explosion. Stack with low-crit shots, then force a crit with a stomp and Backstab or a well-timed Veil Step. Keeping shock instead feeds Battery and Feedback. Shock pips collapse into one orange ring. Its size stays fixed and its brightness shows stacks.

**Test case** · Five stacks, three living victims, no bonuses gives 60 each, 180 total. There is one blast, no Feedback, and no second Ignition when Chain Lightning shocks the pack again.

| New charm | Card text | Resolution |
|---|---|---|
| Hot Wire · uncommon | Your third sword swing adds 8 Volt damage against burning foes. | Test pre-hit burn. One Volt family hit per enemy contacted on the natural third swing. Clean Finish and Echo Finish do not substitute. |
| Pilot Light · uncommon | The first shock on a foe also applies two burn stacks. | Once per owner and target. Raw burn only. No Steam or Chain Lightning from the burn application. |

### EV1 · Live furnace

**Open with** Flare Finisher → Chain Lightning and Lucky Eye. **Look for** Overheat → Searing Crits.

**Five slots** · Tally → Hot Wire → Lucky Eye → Blaze Heart → Prism

Hit three enemies with a Flare finisher. Chain Lightning sends Volt hits between them. Two such blasts can cap Overheat in the room. Turn the accumulated crit chance on the strongest remaining enemy. Hot Wire keeps the engine running between packs.

**Tradeoff** · Use the crowd before killing it. On a lone boss, landing Hot Wire builds crit chance more slowly. Replace Tally with Crowbar if streaks are unreliable.

**Optional evolution** · Hot Streak III + Blaze Heart → Wildfire. The example row already holds the charm.

### EV2 · Demolition

**Open with** Flashpoint → Thunder Stomp and Overcharge. **Look for** Ignition → Overload → Live Wire.

**Five slots** · Live Rounds → Overcharge → Pilot Light → Hot Coal → Skydiver

Use Thunder Stomp on the edge of a crowd, then stack shock with shots or Live Wire. Move the charged target next to the pack. Veil Step can force the next crit on command. Five stacks turn into 60 base per victim. Thunderfall sets up two stacks on neighbors for the next cycle.

**Tradeoff** · With no Veil Step, add Hot Streak for frequent smaller bursts. Avoid using every crit as soon as possible. Overcharge gives only two seconds to refresh the stacks.

**Optional evolution** · Thunder Stomp III + Skydiver → Thunderfall. The example row already holds the charm.

### EV3 · Delayed reaction

**Open with** Fire Trail → Capacitor and Feedback. **Look for** Overheat → Chain Lightning → Overload.

**Five slots** · Feedback → Battery → Pilot Light → Bellows → Hot Wire

Set a fire lane. Let Chain Lightning shock a pack, then stop refreshing those targets. Fight another group while Battery counts ticks and Feedback collects the expiry hit. Return with higher crit chance and a charged Capacitor.

**Tradeoff** · Pull enemies out of the flames before waiting. Repeated contact refreshes the very timer you want to expire. Leave Ignition on the table for this route. Hot Streak strengthens later swings, but a crit-heavy path with Wildfire can restart burn while you wait.

**Optional evolution** · Hot Streak III + Blaze Heart → Wildfire. Use Blaze Heart in the Battery slot until the evolution is acquired.

## 4. Tide × Shade

**Commit to one mark, sacrifice nearby enemies or move the fight every swing.** Three lethal shots at escorts can send three critical finishers into the elite. A precise dash and swing sequence can keep refunding movement.

| Power | What the player sees | When to offer it |
|---|---|---|
| Riptide Dance · current | Gain 15 percentage points of multi-hit chance against marked enemies and 3 per Adrenaline stack, within the existing cap. | A mark source or Adrenaline. Riptide is optional. |
| Low Tide · new | Land a finisher on a chilled foe to spend its chill and regain a dash. | A way to chill a target and access to dash. A base sword combo supplies the finisher. |

### Low Tide in combat

On the first qualifying direct finisher per physical attack, consume one already chilled target’s slow and restore one missing dash charge. Resolve before that contact’s new family hits. Skip if charges are full. Never spend freeze or the once-per-enemy freeze flag. Echoes cannot refund. For a simultaneous sweep use the closest eligible target to the player, then spawn order. Keep normal dash duration, recovery and charge cap.

A player can dash, hit a chilled enemy with Clean Finish, get a charge back and use Splash plus Chill to prepare the next attack. A miss, early dash, spent opener or lost target breaks the rhythm. A blue streak returns from the consumed slow to the existing dash meter.

**Test case** · Two chilled foes hit by one sweep restore one charge and consume one slow. A fresh Splash may chill again. At full charges neither slow is consumed.

| New charm | Card text | Resolution |
|---|---|---|
| Cold Read · uncommon | Dash through a chilled enemy to mark it. | Apply the normal rank-one mark or use Shadow Step’s higher rank. Merge duplicate mark applications on that crossing. |
| Rebound · rare | When an echo loses its target, it jumps to your nearest mark. | Use the Rebound rules in section 7. Search inside 4.5 units of the death position. Preserve lethal Ripple. Each echo moves once. |

### TS1 · Duelist

**Open with** Shadow Step → Riptide and Grudge. **Look for** Riptide Dance → Executioner → First Strike → Echo Finish.

**Five slots** · Mirror → Grudge → Hunter's Mark → Afterimage → Lucky Eye

Cross the elite and land all three swings before First Strike fades. Clean Finish makes the first strike a finisher. Grudge holds one mark at double strength. Marked finishers and Echo Finish crit through Executioner, and each finisher builds Soak.

**Tradeoff** · Do not dash between the second and third swings in Crawl. Without Clean Finish, start with the normal three-hit combo. Against crowds sell Grudge to spread marks.

**Optional evolution** · Shadow Step III + Hunter's Mark → Death Mark. The example row already holds the charm.

### TS2 · Bank shot

**Open with** Shadow Step → Downpour and Ripple + Rebound. **Look for** Riptide Dance → Executioner → Echo Finish → Riptide.

**Five slots** · Ripple → Mirror → Rebound → Hunter's Mark → Lucky Eye

Mark the elite. Kill three escorts with three shots. Each lethal Ripple redirects to the elite, Downpour adds Tide and Echo Finish turns those echoes into guaranteed critical finishers. Add Riptide to stack Soak on each echo. Riptide Dance helps the subsequent sword phase.

**Tradeoff** · Keep escorts alive until the mark is placed. With no weak targets, replace Rebound with Whetted. A mark transfer before impact can redirect your plan.

**Optional evolution** · Shadow Step III + Hunter's Mark → Death Mark. The example row already holds the charm.

### TS3 · Skater

**Open with** Splash → Chill → First Strike and Cold Read. **Look for** Low Tide → Executioner.

**Five slots** · Slipstream → Cold Read → Hunter's Mark → Afterimage → Lucky Eye

Chill a line with Splash. Cross one to mark it. With Clean Finish, your next swing spends its existing slow, refunds the dash and Splash reapplies chill. Switch targets or repeat on the same survivor while your timing holds.

**Tradeoff** · Without Clean Finish use natural third swings. Cold Read supplies the proposed Executioner prerequisite. If the room resists slow, trade it for Tag and finish off a marked target instead. Pursue Maelstrom only if you can replace Slipstream with Deep Water after evolving. Extra Soak above five needs the higher cap at rank III.

**Optional evolution** · Riptide III + Mirror → Maelstrom. Use Mirror in the Slipstream slot until the evolution is acquired.

## 5. Tide × Volt

**Break an enemy immediately or leave it alive to carry a charge.** A single guarded enemy can burst on freeze and again on break. One stomp can discharge every surviving target in a room.

| Power | What the player sees | When to offer it |
|---|---|---|
| Shatter · current | The first successful Flash Freeze or a guard break deals 30 base damage. Freeze ends immediately. Guard mitigation or vulnerability still applies. | Flash Freeze with usable Chill, or a guaranteed guard encounter before the next power choice. Give priority to repeatable sources. |
| Reservoir · new | Shoot chilled enemies to plant charges. Stomp any foe to discharge them all. | A way to chill, plus campaign access to both shots and stomps. |

### Reservoir in combat

Each connected direct shot against an already chilled survivor plants one pin, up to three per owner per enemy. Further shots at cap do nothing. Pins last until death, room exit or release, even after chill ends. The owner’s next connected stomp snapshots and clears all their pins before its family effects. Each living host takes one Volt family hit worth 10 per pin, in stable spawn order. Include the stomped enemy if alive. A miss spends nothing. Pins on dead enemies are lost.

Shoot the back row while a safe front target is available to stomp. Killing that last landing target can strand the entire setup. A single large target can hold three pins. Show up to three tiny blue bolts over each host. They flash together at release.

**Test case** · Pin three enemies twice each. Stomping a fourth enemy delivers three 20-base Volt hits. Only the fourth takes the stomp itself. A second stomp cannot repeat the discharge.

| New charm | Card text | Resolution |
|---|---|---|
| Ballast · uncommon | Stomps chill nearby enemies for three seconds. | Within 1.6 units plus victim radius, apply at least rank-one Chill. Respect stronger slows, current boss resistance and once-only freeze. No Tide damage. |
| Hailstone · uncommon | Your first shot on each chilled foe adds 8 Volt damage. | Once per owner and target when already chilled at contact. A shot fired before chill does not consume the chance. |

### TV1 · Icebreaker

**Open with** Live Wire → Chill and Live Rounds. **Look for** Flash Freeze → Shatter → Splash.

**Five slots** · Live Rounds → Crowbar → Mixed Bag → Hailstone → Lucky Eye

Prime two connected shots on an ordinary enemy. Land the third on a fresh guarded foe so Live Rounds shocks it, Chill tries to freeze it and Shatter bursts. Break the guard separately for a second burst. Hailstone pays off on the next shot.

**Tradeoff** · Never expect a long stun after Shatter. Against a freeze-immune target save the sword combo for a guard break. Take Feedback instead of Hailstone if shooting is awkward.

**Optional evolution** · Thunder Stomp III + Skydiver → Thunderfall. Use Skydiver in the Crowbar slot until the evolution is acquired.

### TV2 · Firing squad

**Open with** Thunder Stomp → Undertow and Ballast. **Look for** Reservoir → Overload.

**Five slots** · Ballast → Hailstone → Live Rounds → Skydiver → Overcharge

Use Undertow to soften the front. Stomp the edge of the formation to chill the back line. Tag the survivors with shots and keep one safe enemy in front. Stomp it to release every pin. Hailstone shocks hosts before discharge so Overload can lift the whole volley.

**Tradeoff** · Pin several targets lightly before committing three to one. If a host dies its pins die too. Without Ballast, add Chill after Thunder Stomp.

**Optional evolution** · Thunder Stomp III + Skydiver → Thunderfall. The example row already holds the charm.

### TV3 · Storm front

**Open with** Undertow → Thunder Stomp and Mixed Bag. **Look for** Chill → Reservoir → Overload.

**Five slots** · Mixed Bag → Battery → Skydiver → Overcharge → Feedback

In a room with one durable target, open with Undertow to chill it and a stomp to shock it. Stick three pins with shots while the shock ticks feed Battery. Wait for Feedback to fire, then stomp again to release the stored volley and start the next cycle. Thunderfall speeds up restacking.

**Tradeoff** · Time the landing just after expiry to collect Feedback. Release slightly earlier for Overload on the pinned host instead. Overcharge shortens the wait and cuts Battery growth. This route trades the crowd payoff for a repeatable boss rhythm.

**Optional evolution** · Thunder Stomp III + Skydiver → Thunderfall. The example row already holds the charm.

## 6. Shade × Volt

**Cross the priority target, line up a shared discharge or carry shock across the room.** Charge a crowd with one shot, or turn a pack of shocked guards into a single landing blast.

| Power | What the player sees | When to offer it |
|---|---|---|
| Static Step · current | Direct strikes during the first second after a dash add a Volt hit for 1% of target max HP, minimum 2. No echoes. Overload still applies. | A dash and a direct attack. |
| Switchboard · new | A charged Capacitor hit also arcs to every other nearby enemy you marked. Alone with your mark, it arcs back. | Capacitor and a way to mark. |

### Switchboard in combat

Replace only Capacitor’s target selection. Preserve its nearest other eligible enemy inside 4.5 units. Add every other enemy in range carrying the shooter’s mark at impact and deduplicate by target ID. With no other eligible enemy in range, a surviving marked primary receives one returning arc. Snapshot marks before on-hit applications and kill transfers. Keep the regular half-strength Capacitor arc and its Overload check. Use the existing arc flags, without a second discharge or Chain Lightning from the arcs.

Sweep several enemies with Shadow Step and save the charge for the center. Grudge works well for a lone target but blocks the wide setup. Blade Dash can spend the charge too soon. Mark rings pulse while Capacitor is full. Each destination draws exactly one arc.

**Test case** · A 100-point charged hit with three other marked enemies and the nearest among them makes three 50-point arcs before Overload. Against a lone marked survivor it makes one 50-point return.

| New charm | Card text | Resolution |
|---|---|---|
| Tracer · uncommon | Your first shot on each foe marks it after damage. | Use the normal mark rule on a surviving target. Its first shot cannot benefit from its new mark. Rebound and later attacks can. |
| Ground Wire · rare | Carry shock through a dash. Release it where you land. | Spend your stacks from each enemy crossed once. On landing strike nearby foes with Volt damage. See the full trigger order in section 7. |

### SV1 · Assassin

**Open with** Shadow Step → Capacitor and Afterimage. **Look for** Static Step → First Strike → Overload → Executioner.

**Five slots** · Slipstream → Grudge → Hunter's Mark → Afterimage → Lucky Eye

Sweep through the highest-HP target. Land fast direct attacks inside one second. Each Static Step hit adds Volt based on max HP, and a mark makes Overload work immediately. Save the charged hit for the end of the approach. Clean Finish and Executioner guarantee a critical opener.

**Tradeoff** · Keep Blade Dash off the route if it spends the charge on the wrong enemy. Echoes deal their normal damage but cannot repeat Static Step.

**Optional evolution** · Shadow Step III + Hunter's Mark → Death Mark. The example row already holds the charm.

### SV2 · Switchyard

**Open with** Capacitor → Shadow Step and Hunter's Mark. **Look for** Switchboard → Overload → First Strike.

**Five slots** · Fresh Cut → Slipstream → Hunter's Mark → Lucky Eye → Afterimage

Dash through several enemies without hitting them. Fire the charged shot into a fresh target in the middle. The normal arc and every distinct marked neighbor share the discharge. Against an isolated marked survivor the arc returns to it.

**Tradeoff** · Grudge removes the wide payoff. For a gun-led alternative take Tracer, paint the pack while Capacitor is filling, then return before the marks fade.

**Optional evolution** · Shadow Step III + Hunter's Mark → Death Mark. The example row already holds the charm.

### SV3 · Lightning courier

**Open with** Live Wire → First Strike and Ground Wire. **Look for** Static Step → Shadow Step → Overload.

**Five slots** · Live Rounds → Ground Wire → Overcharge → Tracer → Afterimage

Build shock on the guards. Cross each of them on one dash and land beside the priority target. Ground Wire spends nine carried stacks for a 54-base landing hit. Mark the destination for Overload and use the remaining dash window to strike.

**Tradeoff** · Tracer marks the first shot. When Shadow Step arrives, swap Tracer to Skydiver if pursuing Thunderfall. Landing short sacrifices every carried stack. In sparse rooms replace Ground Wire with Feedback and allow shock to expire.

**Optional evolution** · Thunder Stomp III + Skydiver → Thunderfall. Use Skydiver in the Tracer slot until the evolution is acquired.

## 7. How the effects interact

### When a build finds both Duos

| Pair | What to let players do | What stops it |
|---|---|---|
| Ember × Tide | Boilover consumes old burn. Downpour on that echo then produces a new Steam burn. A second earned echo can use it. | Splash copies deal damage once and cannot earn echoes. |
| Ember × Shade | Take a low-HP finisher, bank Redline before healing and execute the victim with Snuff Out. Follow Death Mark into the next target. | The dash spends the bank once. A fire hit by itself cannot execute. |
| Ember × Volt | Ignition fires Chain Lightning through the pack. Those earned Volt hits build Overheat and can prepare the next blast. | New shock is available to the next direct crit only. A fast crit can spend a single stack too early. |
| Tide × Shade | Cold Read marks a chilled enemy. Low Tide spends the chill while Riptide Dance keeps the mark bonus on the follow-up rolls. | Only a new direct finisher can refund a dash. Sweep width and echoes grant no extra refunds. |
| Tide × Volt | The first freeze can Shatter and leave slow intact. Pin surviving enemies and release the volley while breaking a guard. | Shatter still thaws immediately. Pin damage never breaks guard by itself. |
| Shade × Volt | Static Step rewards the direct opener. Switchboard turns the charged component into a room-wide payoff if marks are close enough. | An arc is a Volt hit. It never generates another Static Step or spends another charge. |

### How the three earlier charm ideas resolve

**Backdraft.** On a successful direct stomp reserve the owner’s pre-hit burn. Calculate remaining scheduled ticks including one exactly at expiry. With positive burn, count zero if next tick exceeds remaining time, otherwise use 1 + floor((remaining time − next tick + epsilon) / 0.5). Multiply by 2 per stack plus the current Kiln bonus per tick. Do not roll future Bellows repeats. Remove those stacks before fresh family applications. Apply the total once as secondary damage to each living enemy within the Flare radius of 1.6 plus victim radius, including the surviving primary. No double payment on a kill. Five fresh normal stacks give 60. Three fresh Slow Burn stacks give 72 before Kiln.

**Ground Wire.** Once per dash and crossed enemy, snapshot and clear the owner’s existing shock. Add the stacks to that dash. At a valid landing clear the stored count before firing one Volt family hit for 6 per stack to each enemy within 1.6 plus victim radius. No natural-expiry Feedback or Battery ticks on consumed shock. A miss, cancellation or room transition loses the charge. A fresh shock from this dash cannot be collected during the same dash.

**Rebound.** If an earned echo’s target died, select the owner’s closest living marked enemy inside 4.5 units of the death point at echo time. Carry the original attack base and owner. Recompute target bonuses once, including Mirror and Deep Water. A lethal first direct hit with Ripple can queue that one guaranteed echo. Never roll a new random echo or Echo Chamber on a corpse. A redirected echo can trigger Downpour and Echo Finish but cannot earn another echo. With no destination it disappears.

### One consistent order

1. A dash starts by reserving any stored Redline value and recording which shock stacks predate the dash. Each crossing collects eligible Ground Wire stacks, applies Shadow Step or Cold Read once, releases the reserved Redline on first contact, then permits Blade Dash. Release Ground Wire at landing before Undertow. A missed dash consumes the reserved Redline.
2. For an attack, identify the owner, physical attack ID, contact target and source. Resolve an echo destination and Wick first. Snapshot marks, stacks, slow, HP, position, charge and intended arc recipients. Sort simultaneous contacts by distance then stable spawn ID. Apply the usual additive bonuses and left-to-right charm multipliers once.
3. Commit resource costs only for accepted hits. Debit existing stacks and charge refunds before new statuses, healing or on-kill transfers. A protected or rejected contact consumes nothing. Preserve the original hit’s snapshots through death so a lethal impact can still center a blast. The current damage code can dispatch death immediately. Capture inputs before calling it and make the order explicit in the campaign integration.
4. Resolve normal direct or echo effects and any earned secondary effects in a stable order. For a charged shot use the saved destination list. For a stomp clear the pin list before resolving its hits and Thunder Stomp. A single physical sweep can independently damage several enemies, but it owns one Low Tide refund. Check Snuff Out once at the existing strike boundary.
5. Resolve one death and reward per enemy. Keep Contagion’s spread before Pallbearer. A held Grudge mark does not spread through Contagion. Use the existing Death Mark transfer and one active held mark. A transferred mark is eligible for a later echo. Clear expired timers and discard pending actions on room exit.

**Damage boundaries.** Direct hits include connected shots, swings, stomps and qualifying Blade Dash attacks. A true third swing, any finisher and an echo finisher are different conditions. A raw status application can enable the next hit. Only a genuine family damage event triggers Steam, Chain Lightning or Overheat. A splash copy or stored burn payout respects defenses but never rolls another crit, repeats charm multipliers or creates a new attack. Preserve Steam’s one crossing and Chain Lightning’s single generation. Use caps on resources and recursion, with no new universal damage cap.

**Co-op.** Current statuses have an owner. Spend only a status owned by the acting player. Preserve shared reads where the game already allows them. Reservoir pins, first-contact flags, dash banks, charm counters and echo ownership are per fighter. Example test with two players puts two pins from A and one from B on the same enemy. A’s stomp leaves B’s pin available. A disconnected player cannot transfer a pending release to someone else. Clear per-room data on room change and reproduce it on reconnect. Respect existing guard, shield, armor, boss hit caps, phase floors and immunity rules for all damage.

## 8. Offer rules that can grow

**Give a player an opportunity when the pieces work together.** The current game checks for one learned power from each family. It can offer Steam to Fury + Still Water even though those two powers deal no family hits. It can also show Riptide Dance when no source of marks or Adrenaline exists. Preserve the two learned families and check for an actual trigger too.

### Determine what the fighter can do

- Read the current fighter’s learned powers, equipped charms, inspirations, masteries and supported campaign actions. Count a temporary source between fights, such as Riptide with zero current Soak. Exclude a move the current campaign path cannot perform. For a room-specific action, require a guaranteed opportunity in the current or next known combat room. If the next room is uncertain, present the reason on the card or defer that conditional reward.
- Begin with available actions, then derive capabilities from owned effects until nothing new appears. Never let a candidate reward satisfy its own prerequisites. Two inactive rewards cannot justify each other. For example, Ripple enables Wick, Wick enables burn, and burn plus Ripple qualifies for Boilover. Rebound with no mark source supplies nothing.
- A charm can satisfy a functional prerequisite. Tinder can enable Kindling. Tag, Tracer or a reachable Ash Brand or Cold Read can enable Executioner. Live Rounds can support Chill and Overload. Preserve existing legal routes. Source checks affect eligibility and hints. A charm does not grant a family credit, evolution rank or free pick.
- Check that an effect which needs another trigger has one. Downpour needs echoes, Hot Wire needs burn and a sword, and Chain Lightning needs real Volt or Ember damage. Live Rounds shocks without that damage. For Shatter distinguish a guaranteed guard encounter from an uncertain future one. If the sole source is sold, display the consequence before sale, keep purchased powers and resume automatically when a source returns.

### Preserve the hand size and the discovery rate

1. Keep ordinary campaign power hands at three choices, normal rank caps, opening inspiration behavior, evolution priority, existing rule-changer chances and level-only restrictions. Preserve the existing 50% dedicated Duo roll when qualifying pairs exist. Use an eligible ordinary power in an empty optional slot. Never displace an earned evolution.
2. Pick a qualifying unordered family pair uniformly, then one eligible unowned Duo within it. On a later successful roll for that pair prefer the other unseen legal Duo before repeating a declined one. After both have appeared, reset that pair’s seen set. Never force a pick. Persist the hand and seen state across inspection and reconnect.
3. **Why the pair comes first.** If one pair has two eligible cards and another has one, drawing uniformly among the three gives the first pair twice the odds. Drawing the pair first gives each half of successful Duo rolls. An extra Duo can then expand one pair without suppressing the other.
4. For normal charm draws, keep the existing rarity roll and costs. Among new charms add only those with a functioning trigger. Check ownership and duplicate exclusions as usual. Keep ordinary speculative picks possible. Test the earlier one-card fourth-boss experiment separately. If enabled it adds one legal option to the same hand, never an extra pick or a second bonus hand.
5. Only add a family when it introduces a new action or tactical choice. Register its stable ID, icons, card text, combat events, effect sources, counterplay and saves. Generate unique pairs from family IDs. Keep the player’s available families automatic, without a pre-run selection step.

### Expansion budget

| Families | Unique pairs | Duos at two per pair | New work at this step |
|---:|---:|---:|---|
| 4 | 6 | 12 | Finish the six complementary Duos and test the twelve charms |
| 5 | 10 | 20 | Four new pairs, eight Duos and twelve example routes |
| 6 | 15 | 30 | Five new pairs, ten Duos and fifteen example routes |

The four-family campaign must be complete if nothing ever ships afterward. An update can add a charm that changes several current builds before adding a whole family. Stone, Bloom, Void and Blood are optional concepts with no reserved gaps in the campaign. A new family must have working relationships with every existing family before entering the standard offer pool.

Use append-only IDs for saved records. Never reorder existing charm or power indices used in old saves or network messages. Keep unknown future records intact when possible. Version the campaign data and check multiplayer content compatibility. Audit hard-coded family colors, wiki rows, counters, room-specific attacks and compact network encodings before enabling a fifth family. A dynamic reward list alone does not cover those places. Leave PvP lists and balancing unchanged.

## 9. Implementation and proof

### Build order for Claude

1. **Reproduce the current game.** Before changing picks, record the baseline for all six original Duos below. Keep campaign changes isolated from PvP. Add optional developer-only fixtures from [BBI-Duo-Routes.json](BBI-Duo-Routes.json). Keep runtime saves separate from the fixture format.
2. **Build the smallest playable comparison.** Implement capability checks, per-owner state, event ordering and Reservoir. Compare against Shatter in the same room. Test shots, stomp targeting, an interrupted attack and a teammate. Do not require a developer setup screen in ordinary runs.
3. **Prove the other five effects in separate rooms.** Test Boilover in a pack, Redline with a heal between hits, Ignition on staggered shock timers, Low Tide through multiple enemies and Switchboard against one and many. Add each pair’s two charms after its basic loop works. Recheck every earlier route after adding a new effect.
4. **Test actual runs.** With the same seed sets and Workshop ownership, compare current versus proposed offers. Test with and without Lucky Start. Measure how often players see a usable Duo, time to the first working interaction, dormant picks, declines, pickups lost to the slot limit, clears and damage taken. Record peak damage by room alongside median results. Keep the separate fourth boss offer and sixth slot experiments off for this comparison.
5. **Review the outliers.** For every pair demonstrate two strong sequences and one believable pivot in ordinary controls. Repeat the same room with the same equipment and deliberately mistime the key action. Keep exceptionally powerful outcomes that reward execution. Fix duplicated rewards, infinite triggers, unavoidable damage, unintended permanent invulnerability or a single strategy that dominates regardless of timing.

### Baseline checks against the current game

| Existing Duo | Isolated condition | Without → with Duo |
|---|---|---|
| Steam | One Ripple shot, Echo Finish, Flare III, Downpour III, Chill and Mirror into a three-enemy pack | 99.6 → 124.8 immediate total |
| Snuff Out | A 1,000 HP ordinary enemy starts at 160. A 6-point shot and its echo leave 148. | Survives → execution requested |
| Overheat | Two Flare finishers chain to neighbors, producing twelve Volt hits | Next shot crit chance 5% → 35% |
| Riptide Dance | Mark, five Adrenaline stacks and no Soak | Multi-hit chance 0% → 30% |
| Shatter | The third Live Rounds shot applies shock with Chill and Flash Freeze I | 18 damage and 0.7 seconds frozen → 48 damage and instant thaw |
| Static Step | Post-dash shot plus Ripple against a marked 1,000 HP enemy with Overload III | 16.2 → 33.2 damage. One extra Volt hit |

These are fixed-input function checks with high-HP stationary targets unless specified. The Snuff Out test substituted a death flag for the game’s full kill sequence. No pathing, contact accuracy, time-to-kill or live controller behavior was measured.

### What was checked for this proposal

- Validated the 18 sample pickup orders against the four current families, power prerequisites, rule-changer threshold, evolution recipes, charm IDs and five unique slots. Used provisional IDs and trigger checks for the proposed effects. Skater uses Cold Read to open Executioner under the proposed eligibility change. All other routes can take their existing powers under the current prerequisite rules at the indicated point.
- Four optional evolutions use a temporary swap. Delayed reaction trades Battery for Blaze Heart. Skater trades Slipstream for Mirror. Icebreaker trades Crowbar for Skydiver. Lightning courier trades Tracer for Skydiver. Replacing a growth charm can cost progress during the swap. Never silently restore a sold item.
- Ran isolated examples using game functions and temporary logic for the six new effects. Boilover dealt 40 to each of three enemies. Redline retained 78 through healing. Ignition dealt 60 to each of three. Low Tide refunded one charge and allowed a fresh three-second slow. Three Reservoir hosts took 20 each and the repeated release added zero. Switchboard dealt three separate 50-point arcs and one 50-point return in the solo case.
- The proposed trigger logic is unshipped. These examples check effect arithmetic and selected state transitions. Real pickup frequencies, automatic targeting, phase changes, cross-family interactions, co-op sync, rollback, save migration, performance and full campaign difficulty still need implementation and playable verification.

### References

[Power definitions and evolution recipes](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L1042-L1154) · [Charm data and pricing](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L1202-L1257) · [Strike resolution](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L7326-L7512) · [Status, defense and death](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L7513-L7717) · [Power offers](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L24868-L24907) · [Charm progression study](BBI-Charm-Progression.md)
