# BBI • PvP deployment audit

> Historical evidence for Network build 2 at 7c8c47c. Follow [MULTIPLAYER.md](MULTIPLAYER.md) for current implementation requirements. Recheck every finding on current main. Renaming the old modes or adding a quick-play menu would leave campaign multiplayer unfinished.
18 December 2026  |  [Public game](https://skuhm.github.io/Baird-Bash-Inc./)  |  Network build 2  |  [Source reviewed at 7c8c47c](https://github.com/Skuhm/Baird-Bash-Inc./commit/7c8c47c248f439f62d8293e8642e55e5b15ef325)

**None of the six online choices runs the BBI campaign.** All six started on the public site. Duel, 3-way, FFA and Teams use one short fight sequence. PvPvE puts everyone in that sequence together. Arena has a separate map and rules. The lobby, connections and invasions work well enough to demonstrate the intended interactions, but a player cannot build a normal BBI run and take it into PvP.

## What was agreed and what shipped

The baseline comes from the Dec 17–18 BBI planning discussion. The original runs and the ability to invade were explicit. The exact timing of scheduled battles, including whether hosts would choose it, was left open. I found no decision approving a three-wave replacement for the campaign.

| Mode | Intended play | Public build | Assessment |
|---|---|---|---|
| Duel | Two independent BBI runs, optional early invasion, then a PvP encounter. | Two isolated fights. First boss kill starts a 10-second countdown. A three-minute match clock forces the showdown even without a kill. Last survivor can win earlier. | 1v1 and visits work. Both runs and the intended encounter structure are missing. |
| 3-way brawl | Three independent players, including third-party intervention. | Three copies of Duel's sequence. A third side can intervene with Eviction Order. | Playable extra variant. Does not add a distinct campaign mode. |
| Free-for-all | Four separate BBI runs and a final survivor. Multiple invaders can converge. | Four copies of the same sequence. Multiple visits are supported. One player's clear can cut short everyone else's preparation. | Roster and invasion rules present. Run progression missing. |
| Teams | Two teams of two. Preserve each player's build and team allegiance during runs and fights. | P1 + P3 vs P2 + P4. Friendly fire blocked. Host can pair teammates in one home or separate them. Both use the same short sequence. | Team structure present. Sharing a home does not start a BBI co-op campaign. |
| PvPvE | All four in the same run and map, fighting each other and the environment. | PvP is active from spawn. One field, at most three waves, last survivor wins. The match can end during wave one. | Shared combat present. Shared journey missing. |
| Possession | A Crawl-style PvPvE variant with players taking opposing roles during a run. | Absent from online and normal local menus. The **experimental 2D sandbox** has a champion, respawning spirits and a 20-second cumulative crown timer. | Prototype only. No dungeon journey or possession of campaign enemies. |
| Arena | One circular map. Four sectors based on real zones, two rooms and a mini per sector. Rush the center or prepare. Central PvP, one contested upgrade, sector unlock and permanent elimination. | One connected play space with a circular boundary. Each wedge holds one 34-HP foe, one 48-HP foe and an 86-HP mini. Outer and inner bands determine aggro. The mini shares the inner band. | Closest rules match. Zone names and projectile variations stand in for the zones' mechanics and room designs. |

Arena's center rules are substantial. The simulation chooses one hybrid boss or two bosses, permits immediate center combat, and locks rival sectors until all central bosses die. Only the final boss killer receives the center pick. The three personal rewards and center reward each offer a choice of three. These rules were inspected in [Arena logic](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L26585-L26697) and [reward handling](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L26963-L26986). I launched the map and inspected its layout live. I did not personally clear the center online.

## What the “rooms” actually do

| Stage | Enemy pattern in each home and in shared PvPvE |
|---|---|
| Room 1 | Two enemies with 36 HP each |
| Room 2 | Three enemies with 42 HP each |
| Room 3 | One 145-HP boss |

The same floor stays loaded. Clearing a wave heals participating survivors by up to 12 HP, offers a pick when enabled and schedules the next wave four seconds later. In split modes the first boss clear triggers a showdown after ten seconds or at the three-minute limit, whichever comes first. The game discards all home worlds, moves survivors to one empty field and clears visits. No route continues afterward. PvPvE has no separate showdown.

**Why it feels different.** The [online entry point](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L27969-L27981) starts Crawl practice. The [versus branch](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L6991-L7006) immediately diverts to a [fixed brawl floor](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L19348-L19363), bypassing the normal opening hub and Inspiration choice. The separate [Battle simulation](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L26700-L26858) creates the fighters, enemies and powers. It never runs the [campaign room and hazard setup](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L19153-L19185) or [route transitions](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L19285-L19300).

- **Builds.** Seven modifiers cover blade damage, shots, speed, HP, attack speed, dash recovery and reach. There are no campaign family choices, ordered charm loadout, synergies, evolutions, Masteries or regular shop decisions. Balanced, stacking and base kits control this smaller pool. Arena requires picks. The host can share Workshop HP and damage.
- **Enemies.** The [same movement and attack loop](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L27106-L27137) moves foes toward a target, deals contact damage and fires spreads. Zone labels vary shot count, speed and cadence. The [renderer](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L28443-L28466) draws the Keeper for every boss, a Bulwark for every mini and cycles among three regular models. A sector labeled Plunge still plays as a top-down field.
- **Combat.** The [PvP attack calculation](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L27003-L27070) starts from 16 melee or 9 ranged damage and applies its own bonuses. It does not resolve the normal charm and family hit chain. This is why extending the [timer](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L27071-L27098) alone would leave the main discrepancy intact.
- **Local.** Play with Friends! → PvP · this computer opens direct fights with bots or a second keyboard player. It has five presets. The 2D sandbox alone exposes Possession and the choose, random, earn-on-hit and no-power formats. [Menu definitions](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L735-L780)

## Invasions worth keeping

I connected two tabs to the public game through the backup relay. P1 spent the starting 20 gold during the countdown, entered P2's room, triggered the defender warning and withdrew to the original room. Neither player had to clear a room or find a shop. The shop remains available during home combat. This shows that item purchases are real, but the current economy lets a player invade before making a single build decision.

| Item | Cost | Current effect |
|---|---:|---|
| Visitor Pass | 20 | Enemies ignore the visitor. Fight rivals and retreat freely. |
| Bounty Notice | 10 | Fight the marked player only. Enemies attack. Free retreat. |
| Overtime Contract | 12 | Enemies ignore the visitor. Voluntary retreat is locked. |
| Eviction Order | 8 | Rescue a rival from an eligible invasion. Fight visitors, with enemies hostile. Requires three opposing sides, so it appears in 3-way and FFA while eligible. |

[Rules](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L26437-L26575) and [purchase handling](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L26885-L26936) support permanent elimination, simultaneous visits, and freezing an empty home. A teammate staying home keeps it running. The overall showdown clock continues. The additional item concepts were deferred and are excluded from the missing-feature count.

## Separate defect • Host can miss the result

In one live Duel the guest saw **P2 wins!** and Back to title. The host remained at **7 HP, 2 alive, 167s** with Leave. The host could still exit manually.

I reproduced the timing condition in an isolated test of [hostPulse](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L28095-L28145). If a match ends between scheduled display updates, the completed-match branch moves the same deadline forward by 750 ms before the display check can run. The guest can receive the result while the host never calls [finish](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L28015-L28024). Give the host an immediate, one-time result update and keep the network resend timer separate. Verify simultaneous deaths, host loss and host victory on both clients.

## What would count as complete

1. **Prove one real Duel first.** Start two ordinary BBI runs. Pick different routes, build different families, equip charms, visit the regular shop and fight actual zone enemies. Confirm those choices change combat.
2. **Invade across different rooms.** Enter a rival's active encounter with the existing build, trigger the warning, retreat and resume the exact home state. Check health, inventory, enemy state and room progress. Repeat with an invader death and a teammate staying behind.
3. **Resolve the open timing choice.** Decide between intermittent encounters, a final confrontation, or a host choice. Verify both builds carry into the fight and both clients get the same result. Treat the current short fight as a separate quick-play option only if desired.
4. **Extend the proven run to FFA, Teams and shared PvPvE.** Verify simultaneous visitors, team protections and a shared route with independent player builds. Test on separate devices and networks.
5. **Evaluate Arena and Possession separately.** Demonstrate recognizable zone mechanics inside Arena's continuous sectors and a role change during an actual dungeon run for Possession.

### Verification scope

I launched all six online choices on the public site, using two browser tabs for Duel and bot fill for the other five. I also started local Duel and sandbox Possession. I checked the matching Network build 2 source on main and exercised the extracted rules in isolation with bot matches, concurrent visitors, targeting, home clocks, team sharing, the showdown deadline and host result timing. Those checks do not establish four-device reliability, mobile controls or full cross-network play. No repository, deployment or game settings were changed.
