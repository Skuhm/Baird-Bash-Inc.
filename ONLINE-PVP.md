# Online PvP

> **Duel moved to the campaign (Dec 18, Network build 3).** Play with Friends! → **PvP campaign · online** starts a Duel as two real campaign runs with the run's own shop, wallet, builds and invasion items (see [MULTIPLAYER.md](MULTIPLAYER.md)). The old quick Duel is no longer offered.
>
> **The group modes followed (Dec 19, Task 3).** The same **PvP campaign · online** room now offers Co-op, 3-way or free-for-all, Teams (shared runs or separate runs) and PvPvE on the real campaign, with no preview flag. In any shared run (co-op, a Teams pair, PvPvE) each player has their own build, picks, gold and shop: allies share gold found or won in the run, rivals keep what they earn, and each hero's room prize includes interest on their own gold. If the run's own hero is out of the match (PvPvE, or a Teams owner who fell while their partner was away), the next standing player walks the doors and the survivors still get their reward picks. Checked by `tests/group-modes.cjs` (one page, every mode) and `tests/group-online.cjs` (two to four clients). The quick fights below are what remains under **Arena · online**: Arena, plus the older 3-way, free-for-all, 2 vs 2 and PvPvE quick fights.
>
> **Shared door votes (Dec 19, Task 8).** Players who share a run (co-op, a Teams pair on a shared run, PvPvE) pick its doors together: a hero votes by standing in a door (a room's door pad or a hub gate). A strict majority of the votes wins; a tie at the top goes to the door with more guests in it (host A and guest B: B; host and guest on A, two guests on B: B). The door is taken once the result has held for 0.6 s, when everyone has voted or a majority of everyone agrees; otherwise the voters wait 8 s for the rest, then go on the votes cast (the line over the controls counts down). Only heroes who live in the run and can walk vote: visitors, bots, downed heroes and heroes out of the match do not, and with one voter the run's own hero walks straight in as before. Independent runs (Duel, 3-way, free-for-all, Teams on separate runs) have no votes. Two cases are still open in the map plan (Audit 2 item 08.08), so no rule is invented for them: a tie among guests with equal support (three players on three doors) and a split with no majority (2-1-1) take no door, and the line over the controls asks someone to switch doors. `DoorVotes.RULES.open` can be set to `'lead'` to try the old rule (the host's door) instead. Co-op and the campaign PvP runs walk the branching map when the room's host plays on it (`?route=map`), one map per run, sized by the host's victories; the crossroads run stays the default. Checked by `door-votes.test.cjs` (the rules), `tests/door-votes.cjs` (one page: 2, 3 and 4 players, late input, a drop mid-vote, the map, PvPvE, Duel) and `tests/door-votes-online.cjs` (separate clients: the map, a link break mid-vote, a friend leaving mid-vote, a PvPvE rival back from a 10-second break into the same pending vote).

> **Possession and Arena on the campaign (Dec 19, Task 4).** **PvP campaign · online** also offers **Possession** and **Arena** for 2 to 4 players, on the same engine as the Duel (rollback, real builds and picks):
>
> - **Possession**: one real campaign dungeon and one hero body. P1 starts as the hero; every other player is a spirit who takes over a live foe in the hero's room (ATTACK strikes, SHOOT spits, DASH switches foe; not bosses, minis or big foes). A spirit's killing blow makes that player the hero in the same room, with their own build, wallet and health; a fall with no spirit damage passes the role in turn. Goal: be the hero when zone boss N falls (1 to 9, default 2), or first to a hero time (90, 150 or 240 s).
> - **Arena**: one round map with four sectors (four of Crawl, Barrage Hall, Crucible, Mothlight Hollow, Trial Halls, Trap Vault, drawn at random) around a contested center. Each sector has an outer room and an inner room with that zone's foes and top-down hazard, and a mini boss at the inner door. Each of the three gives its owner one pick of three powers. The center is open from the start and is the only place players can hurt each other while a center boss lives; rival sectors stay walled off until the center falls (one boss with all four zones, or two zone champions, at random). The last boss kill gives one contested pick of three to the hero who struck it from the center. Any death is final; the last one standing wins. A milestone pick pauses the arena for everyone, as co-op picks do. The Drum Vaults (whole-tile beat steps) and the Plunge (a side-view shaft) are not drawn for Arena sectors.
>
> The old quick Arena below is still under **Arena · online** for now.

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

The campaign Possession and Arena run three game clients in jsdom over a simulated network (60 ms, jitter, 2% loss): `NODE_PATH=<node_modules with jsdom and three@0.128.0> node tests/possession.cjs` and `node tests/arena.cjs`. Their rules modules have `node --test possession-rules.test.cjs arena-rules.test.cjs`.

Set CHROMIUM_PATH or THREE_PATH to override the browser executable or Three.js script. Pass individual modes after the script name to narrow a run. The harness uses local signaling and isolated browser contexts, pauses the display loop, and checks the online game clock and network messages. The Duel test stages a low-health encounter to make the elimination deterministic. External connectivity and latency between real devices require a separate field test.
