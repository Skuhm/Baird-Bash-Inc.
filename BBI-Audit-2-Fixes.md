# BBI Audit 2 · Fixes for the Task 9 follow-up and the four isolated cases

Implementation record for [BBI-Audit-2-Remediation.md](BBI-Audit-2-Remediation.md), "Task 9 follow-up at 6627b92" and "Four cases to add to integrated regression". Base `f1b04f7`. Commits `8b4c966` and `b15fd0f` (rebased cleanly over Task 10 `ce85d6b`). Not an independent audit.

## What changed

| Item | Change | Evidence |
|---|---|---|
| 04.27 Possession timer | `PossessionRules.winner(s, { zones, over })`: when the run ends (won or lost) short of either goal, the match ends once by most hero time. Tie: the hero of that moment, then the next seat in turn. Same code in `possession-rules.js` and `index.html`. `pzEnd` no longer has its own loss-only fallback. | `tests/audit2-cases.cjs` case 1 (the audit's input: two seats, goal 150, held [60,40], mode win: seat 0 wins, one event). Fails on `f1b04f7`. `possession-rules.test.cjs` 14/14. |
| 04.26 Boss credit | `g.bossWon` holds confirmed defeats only (a won boss stop, a won crossroads zone boss, the Belfry Keeper, the Chairman as `final`). `g.areasDone` still counts every boss behind you for progress and danger. A failed, skipped or replayed settlement gives no credit. Possession's goal reads `g.bossWon`; run victory alone no longer meets an unreached count. In `FLOW`, so co-op guests get it. | Case 2: failed stop, skip, double settle, real win, won run short of the goal. |
| 07.97 Payout depth | `wkBossDepth()`: a zone boss pays `20 + 5 × bosses actually beaten before it`. Danger depth unchanged. | Case 2; `map-progression.cjs` passes. |
| 03.09 Heart Root and heals | `healMates(me)`: the buyer and allies living in the same run. Never a rival, even one in the same shop. A healthy buyer cannot buy heals because a rival is wounded. The heal price ladder is per side (`healBook`). Guest shop data and the heal tab use the same recipients. | Case 3: the audit's input (both at 90/100, 100 gold, x5): buyer 105/115, rival 90/100. Every heal item; ally sharing; ladder isolation; solo ladder unchanged. |
| 02.28, 02.31 Partner ticket | A partner's ticket stays its owner's. It is reserved at departure (owner count drops, never enters the traveller's bag), spent on accepted entry, and returned to the owner on refusal or if the traveller drops on the way. If the owner is away at that moment it waits in `g.mwOwed` and joins their bag when they come home. No ticket anywhere, or an owner who is away: refused before departure. | Case 4: payload, full destination refusal, accepted entry, drop on the way, refusal with the owner away, unauthorized use. `invasions.cjs` 58/58. |
| 02.44 Three-seat FFA | `invasion-rules.js` accepts three-seat FFA like the embedded copy. | `invasion-rules.test.cjs` 10/10. |
| Startup errors | "Can't start" now says which part failed: engine missing (CDN and site copy) or 3D graphics unavailable (renderer error text). `window.__bbiBoot` records `three: cdn/site/none` and `gl`. | Public site in the cloud test browser: "Startup check: 3D graphics unavailable · engine from CDN · Error creating WebGL context." The Task 9 "Can't start" there was WebGL, not the CDN. |
| Lobby wording | Co-op lobby (before and after joining) and the guest's shop view say each player has their own wallet and shop, and room gold goes to every ally's wallet. Quick-match wording untouched. | Text change. |
| P0 public join diagnostics | Campaign room link (`p2pJoin`) counts each stage separately: link server, direct (tries, timeouts, host unavailable, opened, inbound), relay (library, servers reached, subscribed, hellos sent and heard, host answers, link opened) and whether the other side was heard. The guest's waiting message names the failing stage and says the relay failed only when the relay shows it. Lobby shows a live "Connection check" line and "Copy connection report" (`window.__bbiNet()`). No room code or peer ids are recorded. | `tests/join-diag.cjs` (all pass): direct join with both player counts, a room transition and a 3 s link loss; relay-only join; host off the relay; guest off the relay; a code nobody hosts. |
| Pilots and low walls | The jsdom pilots hop low walls and pits when no walking path exists (`tests/nav.cjs` second search, `tests/mw-lab.cjs`). Never in Possession. Bounty buttons are found by their mark (`tkBtn`). The honest Eviction button is checked as off with no invader before the refusal branch is exercised. | `matches.cjs` ffa3 and teams now pass. |

## Design defaults used (open decisions)

- Possession tie at the end of a run: the hero of that moment, then turn order. The Chairman counts as one boss toward the goal.
- Boss payout depth counts victories; danger counts every boss behind you.
- Co-op keeps the party heal: allies in the same run share every heal item, Heart Root's +15 max HP included. Only rivals are excluded.
- A partner may still use the owner's ticket while the owner is home, because the run owner cannot leave while their partner holds the run (02.30 is not changed).

## Commands and results

Node 22, jsdom 26.1, three 0.128.0, `NODE_PATH` set to them.

- `node tests/audit2-cases.cjs` pass (33 checks). On `f1b04f7` case 1 fails.
- `node possession-rules.test.cjs`, `invasion-rules.test.cjs`, `campaign-map.test.cjs`, `door-votes.test.cjs`, `arena-rules.test.cjs`: 14, 10, 19, 20, 8 pass.
- `node tests/join-diag.cjs` pass.
- Pass: `solo-smoke`, `stops`, `map`, `map-progression`, `group-modes` (108), `group-online`, `invasions` (58), `coop-workshop`, `coop-bots`, `coop-duos`, `reconnect`, `result-sync`, `door-votes-online`, `MODE=ffa3 matches`, `MODE=teams matches`.
- `possession.cjs`: first match passes (27 checks). The rematch's hero-time wait times out the same way as Task 9's logs: the hero's Inspiration pick stays open in the shared simulation while the pilot sees none.
- `duel.cjs`: still fails, at different steps from run to run. Four runs passed 30, 17, 30 and 23 checks. Two reached the Bounty step (its button code is now found by the mark, and the test waits for the match bar to redraw). The others timed out with the guest's pilot stuck far from a door in the Crawl, or while all clients settled a step (40 s). `MODE=pvpve matches`: now gets past the second room (Task 9 failed there). In three runs it reached "P2's death is final" once; the wait for all clients to settle the next step timed out intermittently (40 s). Its script helper now treats a finished match as settled, as `possession.cjs` does.
- Browser and Workshop suites (`workshop.cjs`, `progression.cjs`, `duel-browser.cjs`) were not rerun here.

## Still open

- Natural-clear coverage for Duel, three players, FFA and Teams through the final with builds kept: not added. The pilots cannot reliably beat bosses or the Chairman (Task 9 metrics), so this belongs with Testing 1. The assisted Duel fixture is kept.
- Real two-device public join, player counts, a room transition and disconnect recovery: not done. The cloud test browser has no WebGL and this computer cannot reach the public site. Testing 1 can read the new Connection check line or copy the report from each device.
- The rest of the defect index (P0-01, P0-09, P0-13, P0-29, P1-04, P1-06, P1-07, P1-10, P1-11, P1-30, and the rest of P0-02 and P0-03) is not covered here. Items that belong to Tasks 10 to 17 stay with those tasks.
