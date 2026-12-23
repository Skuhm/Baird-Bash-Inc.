# L7 validation record

The release target is the game at 86aa554. An implementation commit records the two game files. Evidence and documentation follow separately. Tests ran in disposable profiles, using Chromium 133, Playwright, Three.js r128 and SwiftShader. No player profile, public room or L6 review store was used. These are automated checks by the implementer, with separate control runs. An independent human art review is still open.

## Browser coverage

| Test | Result | What was measured |
|---|---|---|
| l7-browser | 850 pose samples | 83 presets and 87 kinds, each built and rendered at one instant in idle, walk, attack, hurt and death. Finite bounds and pixel readback against the background. |
| l7-browser | 603 prop samples | 67 recipes × 3 construction controls × 3 settings. Each of 201 controls produced a change. Finite blocks and nonempty WebGL output. A repeat seed also matched. |
| l7-browser | 70/70 roles | Real enemy builders plus the visual adapter, three pose states, flight classification unchanged. The test does not defeat all 70 in live play. |
| l7-browser | 80/80 room pairs | Seeds 42 and 319, eight departments × five native rooms. 125 fixed steps per page with movement, dash and attack inputs. State compared after rendering each pair. No sampled divergence. |
| l7-layouts | Both seeds passed | A pilot walked all 14 approaches using normal movement, including the final handoff to the requested room. V3 standard entry checked separately. 16 outlines selected in Crawl and four distinct Plunge ledge patterns per seed. |
| l7-combat | Both styles passed | The controlled opening hit dealt 10 melee damage and the bolt 12. Dash, graphics changes, active enemy rig, state preservation, 27 gate coordinates per style with clearance, seat-order reversal and a real three-door opening. Blocking tower.js fell back to a playable Original room. |
| l7-ui | Passed | Portrait settings bounds, practice control and active approach, pause → settings → resume, Chairman practice, seven hub contexts, accessory visibility, death creation and release. |
| l7-invasions | 132/132 | Five existing campaign scenarios × 66 assertions per style, including purchases, visits, damage, retreat, race cases and elimination. Each browser runs all seats with lab inputs. |

The paired room test compares the scene, area, room and timers, player position, HP, dash charges, score, gold and kills, hit counts, shape identifier, RNG state, hazard and bullet counts, enemy positions, states, timers, radii and HP, prop dimensions and HP, and shaft ledge data when available. It samples early play. It does not certify every possible input sequence or require byte-identical frames. The role check is separate from the room sweep because some enemies arrive much later. The scenery validation checks catalog references, then real rooms and all six hub finishes. Plunge uses structural trim with an empty loose-prop collection.

## Issues found while testing

- The V2 room profile initially reached the ordinary floor fallback. Its own generation routine is now selected and the test asserts all 16 outline IDs.
- The browser Arena run found a missing lighting palette. Arena now follows the executive palette and dressing, and the browser suite checks every registered zone for both. The next run showed agreement but P2 only reached its second room during a 15-second rush under heavy load. A repeat with sampled GPU submissions reached the center, activated the boss and verified the rival-sector lock.
- The independent invasion harness originally mixed the browser's elapsed time with the lab clock. It could put inputs described as simultaneous on different steps. The first simulated tick now has zero elapsed time independent of startup. The scenarios and contract assertions remain those in invasions.cjs. The unchanged jsdom suite separately passed 66/66.
- The initial recovery pass lacked the route fixture in this local checkout. Restoring the repository's exact BBI-Duo-Routes.json let map progression and Chromium Duo checks run. No route data was changed upstream.
- Earlier mixed-style runs exercised interim art builds. The final game files reran the complete pose, prop, role and paired room suite. Later targeted tests used the merged-face renderer. No one run covered every combination of seed, device, mode and asset.

## Network coverage

Separate Chromium processes used local PeerJS signaling and the game's MQTT transport through a loopback Aedes broker. Direct WebRTC could not establish ICE connectivity here. The production relay list is untouched. The host and odd-numbered seats select Tower, the second and fourth use Original. The harness checks the active setting locally, then compares game state and inputs using the existing match recorders. Some modes use the repository's medic aid and scripted early choices.

| Scenario | Observed outcome |
|---|---|
| Co-op, two clients | 12/12. Distinct picks, room transitions and agreement. |
| Free-for-all, three clients | 10/10. Independent routes and state checks. |
| Shared Teams, four clients | 11/11. Both two-hero runs compared across all four browsers. |
| PvPvE, three clients | 9/9. One shared run and confirmed samples. |
| Possession, three clients | 9/9. All saw the same possessed foe. A natural killing-blow transfer did not occur in the browser window. |
| Arena, three clients | 11/11 on the sampled GPU rerun. Live state, four sectors, center fight and lock. |
| Duel and invasions | Two browsers agreed on wallet separation, a shop purchase, ordinary play past 180 seconds, a Visitor Pass invasion, retreat with damage and a traveling burn, and different subsequent rooms. See qualifications below. |

### Network qualifications

The first four-browser PvPvE run had agreement at every sampled state and no page error, but the last sample lacked input evidence for P3 at step 1352. It is recorded as 9/10. The unchanged rerun passed 10/10 including the input and later-state checks. This is a reason to keep collecting traces on slower devices.

The first long Duel runs either ended early or exceeded a wall-time bound. With the same gameplay and a smaller viewport, drawing one out of every 48 GPU frames, the full two-match suite completed 39 checks with no errors. The first match recorded a kill requiring both a charm and a family power, then a shared result and a return to title. The second reversed the invading role, verified the warning and both browsers agreed the invader lost. The reversed-host scenario also passed separately with one in 16 GPU frames. These runs used the existing seeded shop gold and medic aids. Sampling preserves the simulation and visual updates, but these results do not demonstrate smooth network frame rates.

[Browser and match logs](tests/evidence/l7/browser.log) include the initial incomplete four-client record as well as the rerun.

## Existing regression checks

All 12 root rule suites passed. The additional checks include Audit 3 final (74/74), Audit 3 defects (46/46), Workshop (86/86), group modes (108/108), door votes (60/60), map progression including save and resume, persistence, durable rewards, service interactions, R&D lounge, co-op charms, gated traversal, solo entry, Arena, invasions encounter placement (34/34), recovery combat (13/13) and Chromium Duos. These checks combine rules, simulated DOM clients and real rendering. The jsdom lab serves the original fallback, while the L7 browser suite loads the real Tower asset.

The original time-limited jsdom runs for Duel, Possession and Break Room did not complete within 210 seconds under concurrent load. Partial progress is not a pass. The browser tests and other suites above cover overlapping cases. The complete historical Testing 1 matrix was not repeated. This record does not close the pre-existing Round 7 retest evidence gaps.

## Rerunning

Run from the repository root. Supply Playwright, a compatible Chromium executable, jsdom, three@0.128.0 and the existing lab dependencies. For a local relay, also supply peer, peerjs, mqtt, aedes@0.51, ws and websocket-stream. Set CHROMIUM_PATH if using a non-default browser. The visual runner intercepts asset requests from a local test page. L7_SAMPLE reduces GPU submissions only and is never used for the timing comparison.

```sh
node tests/l7-browser.cjs
node tests/l7-ui.cjs
node tests/l7-combat.cjs
node tests/l7-layouts.cjs
node tests/l7-invasions.cjs
node tests/l7-frames.cjs
PHONE=1 node tests/l7-frames.cjs
node tests/l7-performance.cjs
L7_RELAY=1 SECS=42 MODES=coop,ffa,pvpve,poss,teams node tests/modes-browser.cjs
L7_RELAY=1 L7_SAMPLE=48 MODES=arena node tests/modes-browser.cjs
L7_RELAY=1 L7_FOUR=1 SECS=25 MODES=pvpve node tests/modes-browser.cjs
L7_RELAY=1 L7_DUEL2=1 L7_SMALL=1 L7_SAMPLE=16 node tests/duel-browser.cjs
L7_RELAY=1 L7_SMALL=1 L7_SAMPLE=48 L7_NOSHOTS=1 node tests/duel-browser.cjs
```

## Save and profile evidence

In the initial concurrent Chromium run, Playwright found the enabled Save now button but timed out waiting for it to stabilize during scrolling. No click reached the page. The same visible-button check passed when rerun without competing network browsers. It observed one click and the persisted 80-shard balance, rank and receipt. Existing account and device failures were simulated in disposable test stores. The run did not touch a real profile.

The longer storage suite checked the 72-case refusal sweep and stacked reloads on all seats. Its first attempt lacked the historical d6fdd2b migration fixture in the local checkout. The archived HTML was fetched separately from GitHub and its Git blob checked before the Z5 rerun. Historical builds were used only in tests.

The browser save-guard rerun passed 6/6 with the same click and persistence assertions. It ran the packaged Tower script. The 72-case sweep, refused saves, retry serialization, history limits and historical migration belong to the separate simulated storage suite.

The extended validation run returned 15/16. The missing historical fixture was the only failed check. Sections Z1, Z2, Z3 and Z4 passed, including 10,001 finished runs. With the verified fixture present, section Z5 passed 2/2 plus its page-error check. Every named assertion has a passing observation across the two runs. The [storage logs](tests/evidence/l7/storage.log) include both attempts and the final Chromium run.
