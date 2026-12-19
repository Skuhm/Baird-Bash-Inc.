# BBI Audit 2 · Fixes

## Re-audit fixes (BBI-Audit-2-Reaudit.md at 2b6bf7c)

Implementation record for the independent re-audit [BBI-Audit-2-Reaudit.md](BBI-Audit-2-Reaudit.md) (76 verified, 23 partial, 2 missing, 5 incorrect of 106). Base `0b4b95c` (main after the re-audit and the runtime checks' rejoin test fixes). Commit: the one that adds this section (see the git log). Not an independent audit. Every check named here is automated: jsdom checks are simulation, and the Chromium checks are two real Chromium processes on one computer, not physical devices, not the public site and not human play.

### The five defects

Each one starts from the re-audit's own counterexample (its "Reproduce the counterexamples" excerpt), now part of `tests/reaudit-defects.cjs`. Every defect check in that file fails on `0b4b95c` and passes on this build (run with `node tests/reaudit-defects.cjs <build>`; for the old build the two test hooks the file uses were added to it, nothing else).

| Item | Root cause | Change | Regression (fails before, passes after) |
|---|---|---|---|
| 07.41 Atomic boss reward and defeat | Alone, every `wkEvent` settled at once. A boss room makes two producers in a row: `wkAreaWin` queued the payout and wrote it, then `riskBeat` queued the defeat record and wrote again. The earlier fix grouped one encounter's events only when they were already queued together, which the real producers never were. | `wkBatch(fn)`: an encounter's producers run inside one batch, so alone every event is queued first and the batch settles them in one write (`wkSettleAll`, one `metaTry`). Used for area rooms, minis, bosses and the Chairman (`wkAreaWin`), the Crawl's rooms and minis, and the Belfry Keeper. | The audit's case (second write fails): now one write, payout and record both saved. First write fails: nothing saved, both wait, the retry saves both once. A page closed after the failed write: the next load settles payout and record once; the same waiting list loaded again pays nothing twice. |
| 07.42 Pending rewards lost after repeated save failures | `wkFlush` treated more than 40 failed writes as a broken event and marked it done unpaid. The waiting list kept only the newest 64. A new payout held behind an older failing one was not stored on the device. | A failed write never drops an event; only a fault in the event's own change (`metaTry.threw`) sets it aside. The waiting list (memory and device) keeps every unsettled credit. While older credits still fail, newer confirmed ones are marked and stored too. Entries already settled by another load leave the device's list. | The audit's two probes: after 41 failed writes the credit still waits and the next good write pays it once; 65 unsettled credits stay 65 and all settle. A newer credit behind a failing one is on the device. A 65-credit backlog through a closed page settles on the next load. |
| 07.43 Duplicate victory credit beyond retained history | `CampaignMap.recordEnd` checked only `ended`, the newest 64 run ids. The Workshop's retired-run list protects payout keys, not this victory history. | `recordEnd` also keeps `endH`, a 9-character fingerprint of every counted run (10,000 at most, about 90 KB). A run in either list never counts again. Ids from older builds are fingerprinted as soon as another run is counted. `endH` is saved, restored on a failed write, and joined in both merge orders (only grows). Same code in `campaign-map.js` and `index.html` (`campaign-map.test.cjs` checks they match). | The audit's case (65 wins, replay r0): not counted, a new run still is. Through the real save path: 71 runs count 71 wins, the first replayed after 70 others counts nothing, also after a reload and with an older build's copy merged in either order. |
| 02.32 Status effects erased during invasions | The travel note skipped every status field (`HERO_ST`) and arrival deleted them, contrary to MULTIPLAYER.md ("one authoritative copy of the visitor's build, health, cooldowns, status effects, wallet and bag"). `tests/rival-hits.cjs` asserted they never cross. | Statuses travel in their own field of the note (`hs`). Fields that point at a hero (who put the burn, shock, slow or mark on, and whose build ticks it) travel as that hero's seat and point at the same hero on arrival. A burn or shock whose owner is not in the destination keeps ticking with the amount its owner's build gave it when the hero left (`burnD`, `shockD`, `tickAway`), through the hero's own defenses. A burn or shock a departing hero left on a hero who stays keeps hurting the same way. A shot still flying still vanishes (no stale attacks, unchanged). | Note and arrival in the match lab: statuses carried with owners as seats; arriving where the owner is: same statuses on the same hero; where the owner is not: the burn still hurts and wears off. A real Duel visit and return (the visitor takes a slot in the other run, not their home seat's slot): P1 comes home still burning, with only the trip's time gone, owned by nobody there, and keeps losing health until it wears off; the burn P1 left on P2 keeps hurting P2 after P1 left. `rival-hits.cjs` now checks statuses travel as seats, never as hero objects. |
| 16.46 Competitive victories lost past 32 pending credits | `pfPvpList` and `pfMatch` kept the newest 32 waiting credits, though a credit leaves the list only after a profile save holds it (PvP never saves the profile itself). | The waiting list keeps every credit not yet saved. A credit put on the profile in memory on this page is pruned after the next save, so pruning no longer relies on the Personnel File's own 400-key history. | The audit's case (33 unsaved wins, blank profile reload): 33. 483 waiting wins (more than 400) count once and leave the list after a save. The same win delivered twice before a reload and again after it counts once. |

### 07.90 Arena acquisition history

Confirmed as a real gap, not only a static concern: an Arena milestone's hand (outer room, inner room, mini boss, the last center boss) was shown with `showPick` directly and never counted in the Duo rotation, so the same Duo could stay "unseen" however often it was shown there. `arPicks` now marks the hand shown (`duoSeenMark`) for the host's pick screen and inside the friend's own capture. The same gap was in the Mothlight swarm's level-up picks (`swPickStep`); fixed the same way. Check: an Arena hand with a Duo, shown to the host and to a friend, counts the Duo as seen for each of them (fails on `0b4b95c`). Natural repeat frequency in long Arena play was not measured.

### Co-op rejoin in real Chromium (17.16, 07.113)

The runtime checks reported on `c37dd08` that a rejoining friend replayed the run, fell out of step and looped back to "Catching up" in real Chromium (that task later traced part of its failure to its own test). Real Chromium runs here reproduced a rejoin that looped back to catching up, and showed faults the jsdom checks could not (the last one below came from the full jsdom run):

- **Catch-up starved by slow frames.** With software WebGL a browser drew about 8 frames a second with multi-second stalls, so the rejoining page fell further behind. It now draws nothing while catching up, catches up on a timer as well as on frames (`rbPump`), keeps catching up after the step the host gave it, and clears the lobby line when done.
- **A rejoin in the same step as the drop.** The host could build the rejoin bundle before its own record of the drop was in it, so the rejoining page received its own old drop and dropped itself again. The host now starts a rejoin only after its drop record is in the history, and a rejoining page ignores its own old drop.
- **A friend frozen for good after an 8–10 s cut.** The host let the friend go but the friend's page stayed in the room, waiting for presses the host no longer sent for that seat. The host's steps now list dropped seats; a page that sees itself listed comes back through the rejoin on its own.
- **Rejoin to a link still cut.** A rejoin starts only for a tab whose presence says it stands in the lobby, and one that goes quiet is cancelled and tried again a few seconds later.

New `tests/rejoin-browser.cjs` with `tests/cdp-kit.cjs`: two independent chrome-headless-shell processes (Chrome for Testing 131, software WebGL), each the whole game, linked over real WebRTC through a local PeerServer; relays off; the lab's network shim cuts a link. No Playwright. Cases: reload (the friend's tab reloads and joins by code), a 12 s cut (the friend's page leaves the room and joins by code) and a 9 s cut (the friend's page stays in the room and comes back with no press). Each checks the friend back in the same run as the same seat with their own hero on both pages, the build kept, both browsers agreeing on every hero's place, health and build at one step, nobody out of step, both moving. The reload case also checks 07.113 in Chromium: a purchase before the reload lands once in both browsers, the same command after the reload buys nothing more, and a new purchase is charged once. The cut cases use no scripted step; the reload case's shop steps are scripted identically on both pages, the reloaded page included.

### Partial and missing items

| Item | Done here | Still open, and why |
|---|---|---|
| 01.11 Full build interactions vs rival heroes | New `tests/rival-sweep.cjs`: every power (28), Duo (12), campaign Charm (51), Inspiration (8) and Mastery (20) in this build, one at a time, hits a rival hero through `vsHit` (swing, stomp, shot) and every family's hit, and the game runs a second. All 119: no fault, game in step, the rival is hurt; the same hero made an ally takes nothing. | Combinations of pieces and balance are not judged. |
| 06.15 Reproducible node content | A map merchant's first stock now comes from its node's seed in a shared run too (it used to roll ordinary stock there). Every phone plays the same shared step, so all draw the same; the first hero's stock matches a solo run of the same node, each other hero gets their own stream from that seed, and the roll never shifts the rolls after it. Check in `tests/reaudit-defects.cjs`. | Equivalence of every other node kind across routes is not proved beyond the existing seed tests. |
| 17.12 Refresh restores the live position | The co-op rejoin above restores a refreshed co-op friend into the live run (seat, hero, build, position in the shared run). | Solo refresh was already covered. Scope of PvP resume after refresh is owner decision 1. |
| 03.28, 03.32 | Nothing. | The values of six are provisional pending approval. |
| 03.33 | Nothing. | Owner decision 8 (bot fill in campaign PvP). |
| 10.07, 10.08, 10.09 | Nothing. | Owner decision 2. 10.08: a rescued employee has no defined seniority to carry; choosing one would be design. |
| 10.32 | Nothing. | Owner decision 3. |
| 11.30, 17.13 | Nothing. | Owner decision 1 (shared refresh scope). |
| 12.11 | Nothing. | Owner decision 4. |
| 14.16 | Nothing. | Owner decision 5. |
| 15.17, 17.07 | Nothing. | Owner decision 6. |
| 16.14, 16.15 | Nothing. | Owner decision 7. |
| 17.04, 17.06, 17.08, 17.10, 17.11, 17.22 | Nothing new. | The re-audit's device gate (two physical devices and the deployed relay). |
| 02.40 | Nothing. | Owner decision 9 (stray monster shots on non-targeted visitors). |

### Commands and results

Node 22, jsdom 26.1, three 0.128.0, peer and peerjs 1.5.5; Chrome for Testing 131 (chrome-headless-shell) for the browser checks. All on the finished build.

- `node tests/reaudit-defects.cjs`: 29/29. On `0b4b95c` (with only its two test hooks added): 22 fail, the 7 that pass are page-error checks, the real visit's set-up, one reload check and one duplicate-delivery check that the old build already met.
- `CHROME_PATH=<chrome-headless-shell> node tests/rejoin-browser.cjs` with `ROUNDS=2`: 34/34 (reload with 07.113, 12 s cut, 9 s cut, each twice), then `CASES=cut9` again after a last kit change: 5/5.
- `node tests/rival-sweep.cjs`: 119/119 pieces.
- `node --test *.test.cjs`: 163/163 (includes the check that `index.html` carries `campaign-map.js` exactly).
- Pass: `rival-hits`, `coop-services` (68), `coop-services-online` (25), `group-online` (21), `group-modes` (108), `invasions` (64), `door-votes` (60), `door-votes-online` (19), `coop-bots`, `coop-workshop`, `coop-charms`, `coop-duos`, `pvp-settings` (28), `pvp-credit` (6), `batch3` (19), `batch4` (10), `run-resume`, `secrets`, `audit2-cases`, `arena` (47), `revision`, `persistence`, `durable-rewards` (9), `durable-p09` (7), `profile-merge` (13), `risk`, `economy-p1` (5), `map-debt` (6), `personnel`, `mystery`, `map-progression`, `battle-equiv`, `services`, `service-counts`, `stops`, `rnd-limits`, `rnd-lounge`, `route-modes` (5), `result-sync`, `solo-smoke`, `map`, `nav`, `authority`, `matches`, `MODE=teams matches`, `duel-fallback` (6).
- Load: in the last full run, `coop-rejoin` (1 of 29 checks) and `possession` (one check) each failed once while the two-browser rejoin checks ran beside them on the same 4-core computer; both use real-time waits. Run alone right after: `coop-rejoin` 29/29 three times, `possession` all checks twice. `duel-fallback` likewise timed out once under the same load and passed alone (6/6). No suite failed when run alone.
- Test changes: `tests/rival-hits.cjs` now checks that statuses travel as seats (02.32 reverses its old rule). `tests/map-progression.cjs`'s failed-save case sets one failing write instead of two, since a boss payout and its record are now one write (07.41); it fails a write at the boss and at the Chairman and still checks held, retried, paid once. `map-progression` also caught a slip of mine during this work (a run's Bounty Door reset had ended up inside a comment); fixed before these runs.

### Browser suites (Playwright)

With your yes, Playwright 1.49.1 was installed on the task's cloud computer only (npm registry, no browser download) and run with the same Chrome for Testing 131 headless shell as the rejoin checks (`CHROMIUM_PATH`), each suite alone, on the finished build. Every browser is a real Chromium process with software WebGL on one computer; the multi-player suites link their browsers over real WebRTC through a local PeerServer with relays off.

| Suite | Result | Notes |
|---|---|---|
| `three-fallback.cjs` | pass | CDN blocked, the site's copy of three.js used |
| `workshop.cjs` | 85/85 | |
| `progression.cjs` | pass | every check true |
| `duos.cjs` | pass | |
| `online.cjs` (old quick Online versus) | pass, all six modes | Failed before (the Task 18 audit found it failing since before the remediation, and it failed the same way on `0b4b95c`). Cause was the test: on a computer with a mouse the sword swings toward the pointer (the PC mouse rule), and Playwright's clicks had left the pointer on a button, so the guest's lethal swing went sideways. The test now lets the guest swing first and puts the target one step in front of where the sword points. No game change. |
| `modes-browser.cjs` | 39/39, and 39/39 again with the changed pilot below | Co-op (2 browsers, including "each player made their own picks", which failed once in the Task 18 audit), 3-way, PvPvE, Possession, Arena (3 browsers each), Teams with shared runs (4 browsers). Test aid: the suite's medic. |
| `duel-browser.cjs` | 35/35 (run 8) | Both duels played to their results with no out of sync. **Test setup, your "Skip the grind" (Dec 19):** the shop gold is seeded, 200 run gold into the host's run at the start and 20 into duel 2's guest's, so earning that gold is not part of this check; every purchase still goes through the real crossroads shop. The host now buys its Visitor Pass at the opening crossroads, invades, retreats, buys its Bounty Notice, then enters Mothlight Hollow for the two route checks (moved after the visit). Duel 1 plays on until a hit shows a charm and a family power deciding a kill, up to 8 minutes (run 8: 5 min 46 s; the charm row came from room rewards). **02.32, the 5 health of run 1: settled.** The guest's pilot has no ember power, so the test puts a two-stack burn from the guest on the visiting host with the game's own ember status call, at one step on both browsers, just before the retreat. The note carried the burn (and a shock from the guest's own hit); the host left at 90 and came home at 62, so 28 lost, the burn's 7 ticks of 4, within the 35.5 it had left, the same on both browsers. Run 7, with nothing carried, came home at exactly its note (81). So run 1's 5 was a status carried home and ticking, which MULTIPLAYER.md asks for (status effects travel, no erased damage); no game change. Run 7: 35 of 36, no deciding charm-and-family hit within its 8 minutes. Runs 2 to 6 stopped on the test's own pilot (below). |

Duel test pilot fixes (test code only, no game change), each found from a stopped run's record and screenshot:

1. **Path finder** (`tests/nav.cjs`, shared with the jsdom pilots): its 0.3 grid with extra margin missed one-hero gaps (the Crucible's passage beside its wall) and ways blocked only by crates. When that grid finds nothing it now searches a 0.1 grid with the hero's own radius, then once more with breakable props passable, and the pilot swings at the crate in its way. A probe over 108 rooms found no missed way. The jsdom suites that share it pass: `matches`, Teams, 3-way, `coop-bots`, `group-modes` (108), `invasions` (64).
2. **Mouse pointer** (`tests/browser-pilot.cjs`): Playwright's menu clicks made the page a mouse game, so the pilot's sword swung toward wherever the last click left the pointer. The pilot now touches the screen once in play, as a phone player would, and swings at what it fights.
3. **Doors:** a run with one hero takes a door only after the hero has been more than 0.9 from it. In run 5 the pilot stood 0.43 from one for 19 minutes because its straight step back was walled in. It now steps 2 or more away by the path finder, then walks in.
4. **A visit that ran on into a kill:** in run 4 the guest's pilot killed the visiting host, and in run 6 the visiting host killed the guest with its Visitor Pass (MULTIPLAYER.md lets a visitor damage the defender), before the test called the retreat. The guest now stops attacking once the host has taken a hit, and the host's pilot stops at its own first hit on the guest, checked in the page every tick.

### Limitations

- **Simulation versus browsers.** Everything except the rejoin checks and the Playwright suites above is jsdom simulation. In `duel-browser.cjs` the shop gold is seeded and the burn on the visitor is put on by the test, as the table says. The Chromium checks are two real Chromium processes on one computer over a local PeerServer with software WebGL (about 8 frames a second): not physical devices, not phones, not the deployed relay or public site, and not human play. The re-audit's device gate (17.04, 17.06, 17.08, 17.10, 17.11, 17.22, 17.15, 17.17, 17.23, 17.24) is untouched.
- **Rejoin scope.** Co-op only. Campaign PvP keeps its 20 s seat hold and still ends a hero who stays away longer (owner decision 1 covers PvP resume).
- **07.43.** The fingerprint list keeps 10,000 counted runs (about 90 KB). A result replayed after more than 10,000 later runs were counted would count again; runs counted by builds before this one and already pushed out of the 64-id list cannot be recovered.
- **07.42.** The waiting list has no cap now. If the device's storage itself is full, the list may not be stored on the device, but it stays in memory and in the run and is retried on every settle.
- **02.32.** A burn or shock whose owner is in another world ticks with the owner's numbers from the moment the hero left, not their live build. A status a departing hero left behind keeps hurting (damage that already landed), while their shots still flying vanish as before; if the owner wants that treated differently, it is a one-line rule in `mwSend`.
- **07.90.** The fix is checked on one Arena hand with a Duo; repeat frequency over long Arena play was not measured.
- **06.15.** The first hero of a shared run gets the same first stock as a solo run of the same node; other heroes get their own stream. Content equivalence of other node kinds across routes is not proved beyond the existing seed tests.
- **01.11.** The sweep proves each piece runs through the rival hit path without fault and that allies are untouched; combinations and balance are not judged.
- **Not run here.** Comprehensive Testing 1 was not started. Task 18's public checks (18.15–18.17) and natural campaign clears (18.11) were not done.
- **Owner decisions.** None of the nine was answered here; the items that wait on them are listed above.

## Earlier: fixes for the Task 9 follow-up and the four isolated cases

Implementation record for [BBI-Audit-2-Remediation.md](BBI-Audit-2-Remediation.md), "Task 9 follow-up at 6627b92" and "Four cases to add to integrated regression". Base `f1b04f7`. Commits `8b4c966` and `b15fd0f` (rebased cleanly over Task 10 `ce85d6b`). Not an independent audit.

### What changed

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

### Design defaults used (open decisions)

- Possession tie at the end of a run: the hero of that moment, then turn order. The Chairman counts as one boss toward the goal.
- Boss payout depth counts victories; danger counts every boss behind you.
- Co-op keeps the party heal: allies in the same run share every heal item, Heart Root's +15 max HP included. Only rivals are excluded.
- A partner may still use the owner's ticket while the owner is home, because the run owner cannot leave while their partner holds the run (02.30 is not changed).

### Commands and results

Node 22, jsdom 26.1, three 0.128.0, `NODE_PATH` set to them.

- `node tests/audit2-cases.cjs` pass (33 checks). On `f1b04f7` case 1 fails.
- `node possession-rules.test.cjs`, `invasion-rules.test.cjs`, `campaign-map.test.cjs`, `door-votes.test.cjs`, `arena-rules.test.cjs`: 14, 10, 19, 20, 8 pass.
- `node tests/join-diag.cjs` pass.
- Pass: `solo-smoke`, `stops`, `map`, `map-progression`, `group-modes` (108), `group-online`, `invasions` (58), `coop-workshop`, `coop-bots`, `coop-duos`, `reconnect`, `result-sync`, `door-votes-online`, `MODE=ffa3 matches`, `MODE=teams matches`.
- `possession.cjs`: first match passes (27 checks). The rematch's hero-time wait times out the same way as Task 9's logs: the hero's Inspiration pick stays open in the shared simulation while the pilot sees none.
- `duel.cjs`: still fails, at different steps from run to run. Four runs passed 30, 17, 30 and 23 checks. Two reached the Bounty step (its button code is now found by the mark, and the test waits for the match bar to redraw). The others timed out with the guest's pilot stuck far from a door in the Crawl, or while all clients settled a step (40 s). `MODE=pvpve matches`: now gets past the second room (Task 9 failed there). In three runs it reached "P2's death is final" once; the wait for all clients to settle the next step timed out intermittently (40 s). Its script helper now treats a finished match as settled, as `possession.cjs` does.
- Browser and Workshop suites (`workshop.cjs`, `progression.cjs`, `duel-browser.cjs`) were not rerun here.

### Still open

- Natural-clear coverage for Duel, three players, FFA and Teams through the final with builds kept: not added. The pilots cannot reliably beat bosses or the Chairman (Task 9 metrics), so this belongs with Testing 1. The assisted Duel fixture is kept.
- Real two-device public join, player counts, a room transition and disconnect recovery: not done. The cloud test browser has no WebGL and this computer cannot reach the public site. Testing 1 can read the new Connection check line or copy the report from each device.
- The rest of the defect index (P0-01, P0-09, P0-13, P0-29, P1-04, P1-06, P1-07, P1-10, P1-11, P1-30, and the rest of P0-02 and P0-03) is not covered here. Items that belong to Tasks 10 to 17 stay with those tasks.
