# Online PvP

> **Duel moved to the campaign (Dec 18, Network build 3).** Play with Friends! → **PvP campaign · online** starts a Duel as two real campaign runs with the run's own shop, wallet, builds and invasion items (see [MULTIPLAYER.md](MULTIPLAYER.md)). The old quick Duel is no longer offered.
>
> **The group modes followed (Dec 19, Task 3).** The same **PvP campaign · online** room now offers Co-op, 3-way or free-for-all, Teams (shared runs or separate runs) and PvPvE on the real campaign, with no preview flag. In any shared run (co-op, a Teams pair, PvPvE) each player has their own build, picks, gold and shop: allies share gold found or won in the run, rivals keep what they earn, and each hero's room prize includes interest on their own gold. If the run's own hero is out of the match (PvPvE, or a Teams owner who fell while their partner was away), the next standing player walks the doors and the survivors still get their reward picks. Checked by `tests/group-modes.cjs` (one page, every mode) and `tests/group-online.cjs` (two to four clients). The quick fights below are what remains under **Arena · online**: Arena, plus the older 3-way, free-for-all, 2 vs 2 and PvPvE quick fights.

Open the same build on each device. On the title screen choose **Online PvP**. The host selects the mode and chooses **Create room**. Friends enter the eight-character code and choose **Join**. The host starts when all seats are filled. Keep the host tab open and active throughout the match. There is no matchmaking.

The game uses its existing PeerJS signaling and data connections with MQTT relay fallback. A room code is a way to find friends. It does not provide a private server. The host runs combat, resolves hits and owns each player's match inventory. A guest who leaves forfeits. Loss of guest input for 15 seconds eliminates that fighter. The host leaving ends the session. An eliminated player can watch the remaining fight.

## Modes

| Mode | How it plays |
| --- | --- |
| 3-way brawl, 4-way free-for-all | Each player starts a separate three-encounter combat run. Two waves and a boss lead to a shared showdown. (The quick Duel used the same sequence; it is no longer offered.) |
| 2 vs 2 | P1 and P3 are blue. P2 and P4 are red. The host can put teammates in a shared home. Allies cannot hurt each other. |
| PvPvE | All four players start on one battlefield with enemy waves and immediate PvP. |
| Arena | Four sectors on a single map surround a contested center. Fight in the center immediately or clear the outer encounter, inner encounter and mini-boss for upgrades. Defeat the central hybrid boss or both central bosses to open all sectors. The last boss kill earns a pick. |

In separate runs, a boss clear starts a 10-second countdown. The showdown starts at that deadline or the three-minute mark, whichever comes first. The last fighter or team alive wins, even if nobody kills a boss. Arena and PvPvE do not use the separate-run timer.

These are short PvP runs using the game's 3D renderer, controls and characters. Combat uses its own timing, enemy attacks and seven upgrade types. There is no campaign map traversal or permanent reward payout. The host can apply their Tough Hide and Whetstone ranks to everyone. Balanced picks prevent repeats, unrestricted picks allow stacking, and base kits disable picks outside Arena.

## Invasions

In separate-run modes, enable invasion items when creating the room. Open **Items & invade**, buy a ticket and choose a valid opponent. Everyone starts with 20 match gold. Each foe kill earns 5 more. The game continues while shopping.

| Item | Gold | Terms |
| --- | ---: | --- |
| Visitor Pass | 20 | Fight rivals. Enemies ignore you. Retreat freely. |
| Bounty Notice | 10 | Only the marked opponent can fight you in PvP. Enemies attack you. Retreat freely. |
| Overtime Contract | 12 | Enemies ignore you. You cannot voluntarily retreat. |
| Eviction Order | 8 | Enter a rival's home to fight hostile visitors. Enemies attack you. Retreat freely. Requires three living sides and a qualifying invasion. |

The target gets a warning on arrival. Multiple invasions can happen at once. A home under attack cannot launch an invasion. A home with no remaining resident freezes until someone returns. HP and upgrades travel with you. Returning restores your home position. Death permanently eliminates you from the match. Tickets expire at the showdown.

## Verification

From the repository root with Node 22 or later, run the simulation checks with `node --test tests/authority.cjs`.

The multi-client browser tests use Playwright, Chromium, peer 1.0.2, peerjs 1.5.5 and three 0.128.0. Run `node tests/online.cjs` on a machine with usable WebRTC interfaces. For the relay test install aedes 0.51.3, websocket-stream 5.5.2 and mqtt 5.17.0 and run the following command.

```sh
RELAY=1 MQTT_PATH=node_modules/mqtt/dist/mqtt.min.js node tests/online.cjs
```

Set CHROMIUM_PATH or THREE_PATH to override the browser executable or Three.js script. Pass individual modes after the script name to narrow a run. The harness uses local signaling and isolated browser contexts, pauses the display loop, and checks the online game clock and network messages. The Duel test stages a low-health encounter to make the elimination deterministic. External connectivity and latency between real devices require a separate field test.
