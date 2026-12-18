# Baird Brawl Inc. — Run design and competitive play

Design decisions, December 17, 2026. These are target behaviors. The live local combat room only tests combat.

## Branching progression

### First test for every addition

A node earns its place by deepening something the player already does. Identify the existing verb or resource, the decision it changes, how that decision matters later, and why an existing room, reward or shop cannot already do the job. If the last question has no good answer, change the existing encounter instead of adding a node type. Reject cosmetic duplicates and isolated economies.

Melee and shooting set the precedent. Both travel with the player. Barrage Hall and the Plunge give shooting a different purpose. A route should give a player a reason to reconsider their build, movement, timing, targeting or spending. Keep each zone's distinctive rules local except in deliberate hybrids.

### One run loop

Explore the board, choose a whole zone, navigate its smaller branching room map, carry the resulting build and consequences back to the board, then choose again. Aim for four to six full zones in a standard run. Let successive runs reveal the story through repeated situations with different outcomes. Keep the same core loop across runs. Sprint, extended and marathon presets remain ideas until they can preserve that rhythm.

A normal first pass does not repeat an unchanged zone. A repeat must be a transformed, corrupted or elite version. Endless loops may revisit zones. Routes can bypass zones and bosses. Some shortcuts are open strategic choices. Others depend on discoveries, items, abilities or sacrifices. Backtracking needs an enabling effect or a resource payment. Choices have consequences within the current run. Revealing story over multiple runs does not automatically carry gameplay consequences into the next one.

### Navigation contract

- At every forward route choice, on both maps, present **two to five distinct, immediately traversable paths**. A path can lead to a different approach to the same destination if the playable encounter differs. A locked gate, undiscovered secret, paid return trip or duplicate destination with identical stakes does not count toward the minimum.
- Count revealed optional paths toward the maximum. Reserve capacity before revealing one. Validate every reachable choice after routing, unlocks, collapses, shortcuts, sabotage and backtracking. Reject changes that would strand a player or leave a forced route. A player already fighting a boss is not making a route choice. At the last fork, offer different approaches or eligible bosses even if the ending converges.
- Show the next three layers. Telegraph reward category, risk and rarity. Keep exact drops concealed. Preserve secrets behind scenery, powers or items, in-run feats and sacrifices.
- Populate handcrafted layouts procedurally with guaranteed encounter distributions. Validate complete journeys as well as individual forks. Only explicit events and player decisions reshape a generated map.
- Use an illustrated tabletop board with miniature voxel locations and controllable character pieces. Let players investigate scenery and discover hidden interactions. The corporate setting, story and broader visual identity remain open.

### Finale and difficulty

Choose eligible final bosses from route history, player actions, build, items and achievements. The Chairman is a peer among final bosses. After victory allow ending the run, looping at increased difficulty and taking any earned secret continuation.

### Room deadlines

The core time pressure is local to the room. Present a clear objective and a readable limit, then fail the room if the objective is incomplete at expiry. Survival objectives succeed when their required duration is reached alive. Keep the run's elapsed-time display separate. Do not add a global difficulty clock on the strength of this requirement.

The current branch already uses objective deadlines in several encounters. Crawl Brawl uses a 45-second limit. The usual failure path charges 20 base HP and forfeits the room reward, with play continuing if the player survives. Audit coverage before changing room code. Check every objective, the last possible frame for success, and whether special encounters communicate their own limits clearly.

### Node scope

Drop Forge and Laboratory from the proposed roster. Use Shrine for cursed bargains through the existing pact system. A chance-based Treasure encounter can offer a gamble without a separate Casino. Keep one Merchant. Rarity, discounts or an unusual payment alone do not justify a separate Black Market. Keep this a constraint on future design, not a commitment to build every example.

### Multiplayer routing

Co-op players move their pieces to destinations to cast votes. Resolve by majority. A tie or split without a majority still needs a rule. Independent competitive runners see approximate opponent progress. Let them intentionally intersect for spontaneous encounters outside scheduled fights or invasions. Only purchased sabotage items may alter a rival's map. Recheck the path count on the affected player's board before consuming the item. Arena keeps its continuous physical layout.

### Example for review, not a new feature

Give a wounded player a choice between a Merchant, a Shrine pact and a chance-based Treasure. The player can spend gold on health and reduce future interest, keep the gold but take a known handicap for power, or gamble on a better reward. Compare choices at full health or just above an interest threshold. Use the existing shop, pact and reward systems. Keep ammo decisions inside combat because idle reloading can erase an ammo shortage between encounters.

## Rules common to competitive modes

Use the existing online room codes, heroes, controls, powers, shops, room generators and combat. Support bots in every format. Four seats maximum. The host selects balanced or unrestricted rules, Workshop eligibility, time limits for upgrade choices and shopping, and full healing or carried HP at the final confrontation.

Keep competitive rewards on the competitive run. They can affect PvE inside that run. Never write them to a Workshop save or load them in solo or co-op. Apply acquisition rules where they make sense. Examples include a shared Inspiration draft, random room offers, purchases, a contested boss reward and possible upgrade theft in Possession.

## Independent runs

Duel has two solo runners. FFA has four solo runners. Teams is 2v2 with either two team runs or four individual runs. Play the regular game between fights. Bring each runner's build to the fight.

Host options

- Generation — identical layouts, enemies and rewards, identical encounters with different rewards, or independent seeds.
- Fight schedule — after each zone, every N zones, random checkpoints or final only. Allow intermittent fights plus a finale.
- Intermittent losses — elimination, lose a life, miss the PvP reward or take a temporary penalty. Wins can grant PvP upgrades.
- PvE death — elimination, respawn with a penalty or limited lives.
- Early arrival — spectate or trigger a countdown. No extra farming while waiting.
- Finale — replace the final boss, fight after each run's boss or fight alongside the boss.
- Rival map manipulation requires purchased sabotage items. Specific effects and costs need tuning.

### Invasions across independent runs

Duel, Teams and FFA allow invasions between scheduled fights. Buy consumable items at a shop. A successful entry consumes one item and immediately alerts the residents. No advance warning. Reject invalid entries without spending the item. Multiple players can invade one world. An invader's death permanently eliminates that player even if the death came from a monster. Surviving players may withdraw by default. No refund.

### Approved initial items

| Item | Gold | Combat | Enemy targeting | Exit |
| --- | ---: | --- | --- | --- |
| Visitor Pass | 20 | Any rival in the destination | Ignored | Voluntary |
| Bounty Notice | 10 | Only the marked defender and the invader can hit each other in their pairing. Other visitors cannot hit the bounty hunter. | Hostile | Voluntary or mark eliminated |
| Overtime Contract | 12 | Any rival in the destination | Ignored | Locked until no defending resident remains |
| Eviction Order | 8 | Hunt hostile Visitor Pass or Overtime invaders in another run. Residents and hunter cannot harm each other. | Hostile | Voluntary or hostiles gone |

Prices remain provisional. Offer Eviction Order only with three or more surviving rival sides (currently FFA). A valid target requires an existing hostile invader. Inventory can hold multiple copies. Failed entry spends nothing. Environmental hazards remain dangerous regardless of monster targeting. In Teams, seats 0 and 2 oppose 1 and 3. Friendly fire is off. Freeze an absent fighter's home simulation. For shared team runs, keep the world running while a teammate remains there. A defender cannot start another invasion while under attack. A visitor cannot be targeted in their empty home.

### Integration

Use invasion-rules.js in the competitive host only. The host verifies shop access and produces ordered events. Use a single match wallet per player. Combat resolves lethal hits in one batch before honoring withdrawals. Send only actual eliminations to deaths. A defender's recoverable PvE knockout is not an elimination. Keep home world state separate from traveling fighter state, and use runningHomes to determine which worlds advance. On return, resume the original location with the surviving fighter's current resources. Stop all worlds on match end. Independent invasion items never gate the continuous Arena map.

The module supplies rules, permissions and effects only. Shop UI, snapshots, live travel, combat hooks and network replication remain to be wired. Run node --test invasion-rules.test.cjs.

## Shared runs

PvPvE puts all four rivals on the same map at the same time. Player kills grant PvP upgrades. Combine scoring objectives such as kills, survival, hill control and boss contributions. Tune weights through playtesting. Host controls safe periods in shops, upgrades, crossroads and boss encounters.

Possession uses the same shared world. Each player retains separate hero and antagonist builds. The player landing the lethal blow on the hero becomes the hero. Preserve ownership of damage from traps, summons and delayed effects. Antagonists possess enemies, summon and evolve monsters, operate traps and manipulate hazards. Allocate boss and mini-boss parts, attacks, supporting bosses and mobs according to encounter and antagonist count. Avoid handing one player the entire boss. Host chooses victory by defeating the final boss as hero or accumulating hero time. Uncredited environmental deaths need a fallback rule.

## Arena

Target 10–15 minutes. Use one continuous circular world with one running clock. Four distinct randomly selected zones occupy radial sectors around the shared center. Assign one fighter per sector, including bots. Each outer room connects to its inner room, which connects directly to the center. The mini-boss physically guards the passage. Let skilled players slip past or rush it. No mandatory clear, teleport, wait for rivals or minimum upgrade count.

- Outer room, inner room and inner-room mini-boss each offer one personal pick from three random eligible upgrades. They can be earned independently. Skipping all three exposes the player to a harder boss fight with a chance to invade first.
- Before the central encounter ends, only the fighter's own sector and the center are accessible. PvP requires both fighters inside the center, including when a projectile connects. Room protection applies in both directions.
- Combine hazards from all four zones in the center. Randomly choose one hybrid boss with all four influences or multiple bosses drawn from different participating zones.
- On the last central boss death, open every sector to every survivor. Award exactly one contested three-choice pick to the fighter who delivered the last lethal hit. The reward and unlock are independent. A surviving rival can invade immediately.
- Any death eliminates, including preparation deaths. A last survivor wins immediately regardless of living bosses.

Provisional tuning — radii 12, 24 and 36 game units. Two bosses for the multiple-boss variant. Same-tick wipe draws. A fallen boss killer leaves no transferable reward. Personal sector rewards stay with the owner.

### Implementation boundary

arena-rules.js covers spatial permissions, host-resolved outcomes and awards. Run node --test arena-rules.test.cjs. Movement speed, physical obstacles, room encounters, enemy AI, multiplayer transport, boss attacks, menus and applying powers to characters still require integration. The engine must validate movement and encounter events before sending them to the rules. Keep this separate from ordinary co-op and avoid resetting the map when crossing a room boundary.
