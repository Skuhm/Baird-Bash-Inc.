# BBI Task 9 · Integrated verification and deployment check

Dec 19, 2026. Code audited: `791ec17` (Task 4), unchanged in `b46710c` and `1947cb9` (docs only). Fixes pushed in `dc2f38e` and `ed33fc9`; every result below marked "fixed build" ran on that code. GitHub Pages deployed `ed33fc9` (Actions "pages build and deployment", success).

Kinds of evidence, kept apart throughout:

- **Unit**: the standalone rules files (`*.test.cjs`). ChatGPT also ran these 68 tests at `b46710c` and they passed; they were not rerun for any other purpose.
- **jsdom**: the whole game page in jsdom, either one page playing every seat (lab) or separate pages joined over the simulated internet in `tests/net-lab.cjs` (independent clients).
- **Browser**: separate Chromium processes with WebGL and WebRTC, one per player, joined by room code with bots off, through a local PeerJS server on this test machine. No phones, no home networks.
- **Public**: the served site. Not playable from this test machine (see Live site).

## Defects found and fixed

1. **The final confrontation could never be fought** (Duel, 3-way, FFA, Teams with the default final-only setting). The final world is a fresh crossroads, and the crossroads skips swings, shots and the world step. Once every side finished its run, nobody could hurt anybody and the match never ended. Fixed in `dc2f38e`: during the final confrontation the crossroads runs combat like a room. `MODE=final node tests/matches.cjs` now passes 7/7, both clients agree on the winner; before, it timed out with both heroes at the crossroads.
2. **No fallback for the 3D engine.** The page loads three.js r128 only from cdnjs, so any network or browser that blocks cdnjs shows "Can't start". Fixed in `dc2f38e`: if `THREE` is missing after the CDN script, the page loads the same r128 file from `lib/three.min.js`. `tests/three-fallback.cjs` blocks every outside host and checks the title screen comes up. No change where the CDN loads.
3. **Four test scripts were out of date** (the game was right): `matches.cjs` (final-fight build capture, Teams wording, an undeclared variable, the match bar redraw), `duel-browser.cjs` (a Bounty Notice button names its mark since Task 2), `online.cjs` (page must be served from 127.0.0.1 for Chromium to reach the local link server), and the pilots now stay in a door while a shared-run vote counts down (Task 8).

## Per system

| System | Status | Evidence |
|---|---|---|
| Solo campaign (crossroads, default) | Passed | jsdom `solo-smoke`, `stops`, `progression` (browser); bot played 8 whole crossroads runs to the end (`tests/metrics.cjs`) |
| Branching map, short and longest routes | Passed | jsdom `map` (every bracket, start to Chairman), `map-progression`; bot played 16 map runs (0 and 10 victories) to the end. Opt-in only (`?route=map`) |
| Standalone bosses and stops | Passed | jsdom `stops`: every mini, main boss and the Chairman loaded after a stretch in another zone |
| Workshop and shards | Passed | browser `workshop` (§3 fixtures, §6 checks), jsdom `coop-workshop`, `map-progression` |
| Charms and Duos | Passed | browser `duos`, `charm-balance`, jsdom `coop-charms`, `coop-duos`, `map-progression` (all 12 Duos) |
| Co-op | Partial | jsdom passed: `coop-bots`, `coop-charms`, `coop-duos`, `coop-workshop`, `door-votes`, `door-votes-online`, `group-modes`, `group-online`. Browser (2): join, same run, own picks on own screen, in step, no desync passed; the pilot never got past the first room's door (see Open items) |
| Duel | Partial | Browser (2): first playable proof steps 1–4 passed (routes, Mothlight rules, Visitor Pass from run gold, warned defender, same wounded enemy, frozen home, PvP hit with the build, retreat restores the home, damage kept, no visit gold). A second browser run stalled while its test player earned gold for the pass and was stopped, so step 5 (elimination, both result screens) and the hosts-reversed rematch were not repeated in browsers on this build; Task 1's browser run passed them on Dec 18 on earlier code. jsdom `duel-fallback`, `result-sync`, `reconnect`, `invasions` passed. jsdom `duel.cjs` fails (pilot) |
| Final confrontation | Passed (fixed build) | jsdom `matches.cjs MODE=final` 7/7 |
| Invasions | Passed | jsdom `invasions` (all four tickets, targets, retreat, death, transfers), `reconnect`, `group-online` |
| 3-way / FFA | Passed | Browser (3): three runs on three routes, every browser in step. jsdom `group-modes`, `group-online`. jsdom `matches.cjs MODE=ffa3` fails (pilot) |
| Teams | Passed | Browser (4): shared team runs, P1+P3 and P2+P4 each in their own run, every browser in step. jsdom `group-modes`, `group-online` (4 clients), `matches.cjs MODE=teams-shared` (fixed test). Lab check of Teams invade buttons on both builds. jsdom `matches.cjs MODE=teams` fails (pilot) |
| PvPvE | Passed | Browser (3): one shared run, every browser in step. jsdom `group-modes`. jsdom `matches.cjs MODE=pvpve` fails (pilot) |
| Possession | Passed | Browser (3): a spirit took a live foe, and a role transfer happened, the same on every browser. jsdom `possession` 28/28 |
| Arena | Passed | Browser (3): round map, early rush into the center, center boss active, rival-sector lock. jsdom `arena` 47/47 |
| Old quick Online PvP (Arena dialog) | Passed | browser `online.cjs` trio, ffa, teams, shared, arena; jsdom `net-stress` (22 scenarios), `net-probe`, `net-load`, `online-bots` |
| Public site | Untested | Deployed `ed33fc9` and its files are served. The test browser available here shows "Can't start" on the public site with the CDN and with the site's own copy of three.js, so no public join or play was possible from here |

## Measurements (no retuning)

`tests/metrics.cjs`, 4 seeds per route, fresh profile. A scripted bot plays real fights through the game's input; below half health it is put back to full (a test aid, counted apart and never as healing). Fights the bot could not finish in its cap are ended by the test and left out of the durations.

| Route | Game minutes per run | Shards per minute | First Duo offered (median) | Game healing / damage taken per minute | Median fight length |
|---|---|---|---|---|---|
| Crossroads | 34–40 | 17.1 | 122 s, 6th fight (107–833 s) | 24 / 311 HP | rooms 34 s, minis 16 s, zone bosses 39 s |
| Map, 0 victories | 16–18 | 13.1 | 272 s, 7th fight (141–347 s) | 10 / 453 HP | rooms 43 s, minis 26 s, bosses 90 s |
| Map, 10 victories | 32–39 | 12.0 | 346 s, 11th fight (163–654 s) | 14 / 268 HP | rooms 37 s, minis 21 s, bosses 57 s |

Every run offered and took a Duo. With every Workshop rank: 17.7, 15.2 and 13.9 shards per minute, first Duo at 130, 188 and 513 s. The bot did not beat the Belfry Keeper or most Chairman fights within 180 s; those were ended by the test. Full figures: `OUT=file node tests/metrics.cjs`.

## Test-only content in the shipped page

- `window.__T` (including `ev`, which runs any code in the game), `RS.T`, `__RB.seed`, `RB.atF`, `RB.arCfg`, `WK_FAIL` and `TUNE.areasPerRun` are test hooks shipped to players.
- The branching map is opt-in (`?route=map`); the crossroads run is the default.
- Unresolved map destinations live only in `campaign-map.test.cjs` fixtures.
- The old quick Online PvP dialog (Network build 3, old battle simulation) is still reachable from Play with Friends! for its Arena, 3-way, FFA, Teams and shared modes; its quick Duel is hidden.

## Open items

- **Public play is unverified.** Someone needs to load the public site on a device, host, have a second device join by code and play a room.
- **Long jsdom pilot tests** (`duel.cjs`, `matches.cjs` ffa3, teams, pvpve) fail on this build and on `fff8fd0` the same way: the scripted pilot cannot cross rooms whose way on needs a hop over a low wall, or dies. The game rules they would check pass in the lab and client suites above. Making the pilot hop broke the Possession suite, so that change was left out.
- **Co-op room transitions in real browsers** were not reached for the same pilot reason; jsdom covers them.
- Two door-vote tie cases (three players on three doors, a 2-1-1 split with four) still wait for someone to switch, as Task 8 reported.
