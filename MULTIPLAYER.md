# BBI multiplayer implementation and acceptance criteria

**Goal** — Players should be able to play Baird Brawl Inc. together, build different characters through actual campaign decisions, and fight with those builds. A player invading another run should arrive inside the encounter the defender is already playing.

Start from current `main` in `Skuhm/Baird-Bash-Inc.`. Implement, playtest and integrate the changes. Preserve concurrent work on campaign balance, Workshop, saves, art and the generator. Keep the existing Play with Friends! entry point, room codes, mobile controls, keyboard controls, local play, bot fill and reconnect support. No public matchmaking is needed.

## First playable proof

Use two independent browser clients connected by room code with bots off. Record the following sequence in a real Duel.

1. Both players start at the normal campaign opening, including the equipped or offered Inspiration. They choose different routes. Each sees the correct room geometry, enemies, objectives and rewards for their route.
2. One player earns a family power and equips a charm. The other builds differently. Show a combat event where a family effect and an equipped charm actually change the outcome. Verify the other player's build and wallet stay independent.
3. P1 buys a Visitor Pass with run gold and enters P2's active encounter after P2 has already damaged an enemy. P2 gets a warning. Both clients see that same damaged enemy, the same hazards and the same objective. P1 brings their own build and can damage P2.
4. P1 retreats. Their original world resumes at the saved position and encounter state. The ticket stays spent. Damage taken and other legitimate changes to the visitor persist. P2's world continues. Neither player gets a duplicate reward.
5. Finish the run or resolve a valid elimination. Both clients agree on the winner and can return to the lobby and start another match. Repeat with the opposite player hosting.

Use this as the first integration test. Continue through every mode and the regression checks below. A passing Duel alone leaves the other modes open.

## Required modes

| Entry | Playable behavior |
|---|---|
| Co-op | Two to four players share the campaign, routes, enemies, objectives, bosses and room transitions. Each controls their own build, choices, gold and shop. Preserve the existing cooperative down, rescue, reward and save rules. Verify the guest can play through transitions and rejoin. No player damage or invasions in ordinary co-op. |
| Duel | Two independent full campaign runs. Allow item-based invasions when enabled. Surviving players bring their actual builds to the scheduled confrontation. |
| 3-way and FFA | Three or four independent runs. Multiple visitors can converge on the same defender. A third hostile side can intervene using an eligible item. Last survivor wins. |
| Teams | P1 + P3 versus P2 + P4. Keep the host's shared-run toggle. With it on, each pair plays real co-op in its own campaign. With it off, each fighter has a separate run. Maintain team allegiance, independent builds and friendly-fire protection across all transfers. Last team standing wins. |
| PvPvE | All four players contest the same ongoing campaign. Players can attack rivals while handling actual room mechanics, enemies, bosses and route choices. Maintain individual builds and permanent elimination. The shared world continues for survivors. |
| Possession | Make the Crawl-inspired asymmetric mode playable online in the real dungeon. Rivals control actual threats, a role transfer changes who plays the hero, and the dungeon continues. Demonstrate the handoff on two clients. The local 2D crown game does not satisfy this test. |
| Arena | Keep the dedicated continuous circular map and four sectors. Give each sector two distinct encounters using recognizable main-game zone mechanics, with a mini-boss in the second. Allow a rush to the center at any time. Enable center PvP immediately and keep rival sectors locked until all center bosses die. Randomize a hybrid boss or multiple bosses. Give one choice of three upgrades per personal milestone and one contested choice to the final center boss killer. Death eliminates. Last survivor wins. |

**Host controls.** Keep invasions on/off for the independent-run modes, balanced and unrestricted play, base kits where applicable, configurable power acquisition and the option to apply the host's Workshop bonuses equally. Support normal campaign acquisition as the default. Use the sandbox's Choose, Random and Earn on Hit options as references for alternate acquisition settings. Apply them to campaign powers. Show everyone the effective rules before starting. Preserve the depth of family powers, ordered charms and their interactions, including the potential for strong combinations in unrestricted play.

**Decisions still open.** The exact cadence of scheduled fights, checkpoint rewards, tie handling and Possession victory details were never locked. The following are implementation defaults to test, not previously approved balance decisions. Keep them easy to change and report the choices used.

- Offer final-only and intermittent encounters as host choices. Default to final-only. Use campaign completion as the final trigger. Let finishers wait for other surviving sides to clear or be eliminated. For intermittent play, try a nonlethal round after each surviving side completes its next zone. Award a normal campaign upgrade choice to the winner, then resume the runs. Keep invasion deaths and final confrontations lethal. Explain waiting, forfeits and elimination before the match. Avoid forcing a showdown because one player cleared a generic boss or three minutes elapsed.
- For Possession, start with one hero and up to three spirits able to take control of eligible live enemies. On a rival's killing blow, transfer the hero role and return the former hero to the spirit pool. Use a visible dungeon objective for victory. Document how environmental deaths, disconnects and a room without eligible enemies resolve.

## Invasion contract

Use the existing four consumables and the player's real run wallet. The prices below are the audited starting values. Keep prices configurable. Do not grant a separate 20-gold PvP wallet. Make the actual purchase location and valid targets clear.

| Item | Gold | Allowed targets | Enemy behavior | Withdrawal |
|---|---:|---|---|---|
| Visitor Pass | 20 | Eligible rivals | Ignore visitor | Free |
| Bounty Notice | 10 | Marked opponent only | Attack visitor | Free |
| Overtime Contract | 12 | Eligible rivals | Ignore visitor | Locked until defenders fall or visit resolves |
| Eviction Order | 8 | Eligible hostile visitors in a rival's home | Attack rescuer | Free, return when threat clears |

- Validate purchases, inventory, target, home occupancy and eligibility at the authoritative simulation. Deduct gold once on purchase. Consume the ticket once on accepted entry. A failed or stale join must conserve the ticket.
- Warn the defender on arrival. Support simultaneous invasions, permanent invader death and item-specific retreat. Keep the existing restriction on launching a visit from a home under attack. Eviction requires three hostile sides.
- Freeze a home with no resident left. If a teammate remains, their shared world keeps running. Restore the correct world even if a boss dies, a room changes or a player reconnects during the visit. Distinguish a frozen home from a world that advanced with a teammate.
- Keep a single authoritative copy of the visitor's build, health, cooldowns, status effects, wallet and bag. Prevent duplicated pickups, rewards, stale attacks and erased damage. Cover transition races, including a target leaving, death during entry, and the last defender dying while multiple visitors are present.

## Where the current implementation diverges

Reference build [7c8c47c](https://github.com/Skuhm/Baird-Bash-Inc./commit/7c8c47c248f439f62d8293e8642e55e5b15ef325), Network build 2. Check current definitions in `index.html` before editing. Line numbers below refer to that revision.

| Area | What to inspect |
|---|---|
| Campaign entry | [newRun and opening choices](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L6976-L7006), [online begin](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L27969-L27981) and [vsRoom](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L19348-L19363). Online currently calls Crawl practice, then returns early into a fixed brawl. Route campaign modes through normal run initialization. |
| Shared mechanics | [Per-player builds and FLOW](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L19084-L19104), [area loading](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L19153-L19185), [crossroads](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L19285-L19300), [power and charm choices](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L24883-L24932) and [shop](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L25173-L25203). Reuse these gameplay rules. FLOW alone cannot restore a partially cleared encounter. |
| Co-op | [Rollback host startup](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L24408-L24450), [reward credit](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L24485-L24512) and [co-op entry hooks](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L24752-L24806). Trace the active path. Verify existing co-op independently before and after the changes. |
| Temporary battle logic | [Battle.create, powers and wave](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L26700-L26858), [damage](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L27047-L27070), [showdown and enemy AI](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L27071-L27137). Two 36-HP foes, three 42-HP foes and a 145-HP boss repeat on a single floor. Seven stat perks replace campaign builds. Remove this dependency from campaign modes. Increasing wave count, renaming enemies or extending the clock cannot meet the goal. |
| Reusable rules | [InvasionRules](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L26437-L26575) and [ArenaRules](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L26585-L26697). Preserve working restrictions, role checks and sector gates. Connect them to actual encounters. |
| Match result defect | [hostPulse](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L28095-L28145) and [finish](https://github.com/Skuhm/Baird-Bash-Inc./blob/7c8c47c248f439f62d8293e8642e55e5b15ef325/index.html#L28015-L28024). A guest saw P2 win while the host still showed 7 HP, two alive and 167 seconds. The completed-match resend can advance the same deadline used for display. Finalize the host UI once immediately and schedule resends independently. |

Separate **match**, **world** and **fighter** state. Each independent run needs its own route, random state, room geometry, objectives, enemies, projectiles, timers, hazards, pickups, boss phases and pending rewards. A shared world needs one authoritative simulation. Each fighter needs a stable seat and a build that moves with them. Audit globals, area-specific state and callbacks before switching worlds. A player's route, menu choice or reconnect must never overwrite another player's run.

Keep working transport, relay fallback, input handling and rejoin where compatible. Use the campaign's actual combat and reward code for all seats, including bots. Keep campaign saves and PvP settlement separate. PvP awards no permanent shards or campaign milestones. Normal co-op must still credit eligible players exactly once.

## Evidence required before declaring completion

- [ ] Run the existing solo, progression, co-op and network suites. Add a regression that fails if campaign PvP starts practice, uses the old wave sequence or forces the 180-second showdown. Test a non-Crawl zone with its distinctive mechanics.
- [ ] Perform the two-client Duel proof above. Capture the live enemy state before entry, both clients during the invasion, the resumed home, an actual build interaction and both result screens.
- [ ] Test every ticket, multiple intruders, failed entry, retreat, death, teammate home progression, disconnect/rejoin and simultaneous eliminations. Check host victory, guest victory and draw between UI updates.
- [ ] Exercise three and four independent clients, both Teams settings, shared PvPvE, online Possession and Arena. Check Arena center rush, both boss variants, exactly one final pick and sector unlocking.
- [ ] Play ordinary co-op with a guest through room transitions, reward picks, shopping, a boss and a reconnect. Verify independent builds, shared objectives, no friendly fire, no double credit and unchanged solo saves. Exercise touch and keyboard controls.
- [ ] Verify the integrated build at the [public game](https://skuhm.github.io/Baird-Bash-Inc./) once deployed. Identify the served build and repeat a real guest join and gameplay check. Distinguish local tests, simulated clients, browser sessions and physical devices on different networks.

Report the commit, build label, reproduction steps and a per-mode table of **passed**, **failed**, **partial** or **untested**, with evidence and remaining limitations. A lobby, a bot-only match, or a green transport test cannot establish campaign gameplay. Keep working through independent items if one check is blocked.
