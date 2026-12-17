# Competitive runs in Baird Brawl Inc.

Design decisions, December 17, 2026. This describes the target game. The current local combat room only tests combat.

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
- Allow sabotage across runs. Specific effects and costs need tuning.

## Shared runs

PvPvE puts all four rivals on the same map at the same time. Player kills grant PvP upgrades. Combine scoring objectives such as kills, survival, hill control and boss contributions. Tune weights through playtesting. Host controls safe periods in shops, upgrades, crossroads and boss encounters.

Possession uses the same shared world. Each player retains separate hero and antagonist builds. The player landing the lethal blow on the hero becomes the hero. Preserve ownership of damage from traps, summons and delayed effects. Antagonists possess enemies, summon and evolve monsters, operate traps and manipulate hazards. Allocate boss and mini-boss parts, attacks, supporting bosses and mobs according to encounter and antagonist count. Avoid handing one player the entire boss. Host chooses victory by defeating the final boss as hero or accumulating hero time. Uncredited environmental deaths need a fallback rule.

## Arena

Target 10–15 minutes including preparation. Four private sectors surround one shared center. Assign a distinct randomly selected home-game zone to each sector. Fill vacant seats with bots.

1. Room one grants one random upgrade opportunity for clearing it.
2. Room two grants one for clearing its regular encounter and one for defeating its mini-boss. The mini-boss stays inside the room.
3. The shared center combines all four zone influences and their hazards. Competitors fight each other and the Arena boss. Its killer alone gets one extra upgrade. Last fighter standing wins.

Working defaults pending playtests — resolve all three personal rewards before opening the center together. Early finishers spectate. Elimination of all rivals ends the match even if the boss lives. Simultaneous final knockouts draw. A boss kill and player deaths on the same tick resolve together. Preparation death rules remain open.

### Implementation boundary

arena-rules.js handles match state only. Bind each sector to its actual room implementation and generate offers from the owning fighter's eligible powers. The host supplies random draws and sends resolved events. Consume each award once using its seat and milestone. Keep separate simulations for incompatible zone clocks and camera axes. The center needs explicit translations for zone mechanics such as vertical descent. No menu entry until playable end to end.

Run node --test arena-rules.test.cjs to check these rules.
