# BBI · Planning 3 audit evidence (Task 18)

Task 18 from [BBI-Planning-3-Handoff.md](BBI-Planning-3-Handoff.md) section 18, run after the Audit 2 remediation ([BBI-Remediation-After-Task-17.md](BBI-Remediation-After-Task-17.md)). Written by Claude on 2026-12-19. **This is implementation evidence, not an independent audit.** Every "pass" below is Claude's own check of Claude's own work. Independent Audit 2 is left to the reviewer (ChatGPT).

Read the current sections of [BBI-Audit-2.md](BBI-Audit-2.md) and [BBI-Audit-2-Remediation.md](BBI-Audit-2-Remediation.md) first. This report keeps their row IDs and does not change their statuses.

## Summary

- **Tasks 10–17 (271 rows):** 231 pass, 2 pass only in local browsers on f927f49, 20 partial, 4 untested, 14 decisions left open. No row fails. The 20 partial rows wait on V's design answers (10.07–10.09, 10.32, 11.30, 12.11, 14.16, 15.17, 16.14, 16.15, 17.07, 17.12, 17.13), on two real devices (17.04, 17.06, 17.08, 17.10, 17.11, 17.22) or on late join into a running co-op run (17.16).
- **Regression on b632397:** unit 163/163 and all 54 jsdom suites pass, two of them only when run alone; the PvPvE match suite stalled once. Browser suites pass except the old quick Online versus (`tests/online.cjs`, failing since before the remediation) and one co-op check in modes-browser.
- **Campaign runs:** 24 assisted runs won (short and longest map, default route, classic), none clean: the bot never wins the final fight, so the test ends it.
- **Deployment:** GitHub Pages deployed b632397. The public page itself, real devices and public join were not checked.

## Build identity

| Item | Value | How it was checked |
|---|---|---|
| Revision tested | `main` at **b632397** (`b632397c27ca8b24ad821eb53154e8ae5b476dd1`, "Audit 2 01.11: rival heroes in campaign PvP are hit through the whole hit path…") | `git rev-parse HEAD` in a fresh clone |
| index.html SHA-256 | `8a45dcf8f125210a3e2fb02b540906e54cdd7892b765c35599061179330767f3` | `sha256sum index.html` |
| Deployed revision | GitHub Pages "pages build and deployment" run 50483953023 for b632397: completed, success, 2026-12-19 11:53:07 UTC. Deployment 8686536671, environment `github-pages`, sha b632397. | `gh api repos/skuhm/baird-bash-inc./actions/runs` and `/deployments` |
| Public bytes | **Not checked.** This computer's network refuses `skuhm.github.io` (proxy 403), so the public page could not be downloaded and hashed. Audit 2's byte match (`d24e54ce…`) was for the 2797def build. | `curl` refused by the proxy |
| Engine | three.js r128 from cdnjs, with `lib/three.min.js` as the fallback. `tests/three-fallback.cjs` passes in Chromium on b632397 (CDN blocked → site copy used). | browser suite |
| Network libraries | peerjs 1.5.5 (page), public MQTT relays emqx, hivemq, eclipseprojects. The browser suites empty the relay list and use a local PeerJS server, so the public relay is **untested**. | index.html line 28227 |
| Test tools | Node 22.24.0; jsdom 26.1.0; three 0.128.0; playwright 1.49.1 with @sparticuz/chromium 131 (SwiftShader, no GPU); peer 1.0.2 (local link server); peerjs 1.5.5. | `npm install` on this cloud computer |

Commits behind this build since ChatGPT's ee21015, in order: cc07a9a, c6fa67f, a097f47, f927f49, a1c1c78, 247bbf3, 995d865, 3fc2f49, 3c7c176, 6fa7793, 918df3a, f981c7c, e8d95c5, b632397. What each changed is in [BBI-Remediation-After-Task-17.md](BBI-Remediation-After-Task-17.md).

## How to read this report

**Kinds of evidence** (handoff 18: "Separate fixtures, automated tests, manual local play and public gameplay"):

| Kind | Meaning | Used here |
|---|---|---|
| Unit | `node --test *.test.cjs` over the rule modules (campaign-map.js, secrets.js, mystery.js and the rest), with checks that index.html carries the same copy | yes, 163/163 |
| jsdom | the whole game page in jsdom, played through the game's own input by a scripted test player; network links simulated by `tests/net-lab.cjs` | yes, 54 suites |
| Local browser | separate Chromium processes on one cloud computer, each with its own storage, joined over WebRTC through a local PeerJS server (loopback, no real latency) | yes: 6 suites on b632397, plus the runtime-50 task's runs on earlier builds |
| Fixture | data or stubs that exist only in tests (for example corporate Directors) | named where it applies; never counted as a pass |
| Manual local play | a person playing locally | **none** |
| Public gameplay | play on the deployed site, on real devices or networks | **none** |
| Independent audit | the reviewer's own check | **none** (left to ChatGPT) |

**Test aids.** The bot in `tests/metrics.cjs` is healed to full below half health, and a fight it cannot finish within its cap is ended as a win and counted as "ended by test". Many jsdom suites script a step (a room won at one shared step, a stop injected). Every run that used an aid says so. No result below is a clean, unaided clear.

**Status words.** *pass*: built, and a check that exercises it passes on b632397 (for rows ChatGPT marked ✅ at ee21015, the suites of its trace group still pass on b632397). *pass (local browser, f927f49)*: passed in real browsers in the runtime-50 task on that earlier build, not rerun here. *partial*: something is built but a named part is missing, blocked by a design decision or needs real devices. *fail*: a check exercising it fails. *untested*: nothing available here can exercise it. *decision open*: ⚪ in Audit 2, left open by the brief.

**Sampled versus exhaustive.** The path walker enumerates every legal path of each generated map (exhaustive per map), over a sample of seeds (60 per win count). The 30-seed opponent sweep and the 300-seed bracket sweep in the unit tests are samples. R&D limits are a 400-build random sample. Everything else is a scripted scenario.

## Section 18 requirements

| ID | Requirement (handoff 18) | Now | Evidence | Gap or blocker |
|---|---|---|---|---|
| 18.01 | Run all existing regression suites, including Tasks 1–9 | partial | Unit 163/163. 54 jsdom suites, all pass on b632397 (two only when run alone, see the regression table). Browser suites progression, workshop 85/85, duos, three-fallback pass. `pvp-test.cjs` passes after a stale stub fix in this commit. | `tests/online.cjs` (the old quick Online versus) fails on b632397, and also at f981c7c and ee21015, so it is not a remediation regression; not bisected further. `MODE=pvpve tests/matches.cjs` stalled once. modes-browser co-op failed its "different builds" check (19 of 20). duel-browser not rerun here (runtime-50 ran it on c6fa67f). |
| 18.02 | Both sides of each bracket threshold | pass | world-route.test "both sides of every bracket threshold", campaign-map.test "bracket table"; path walker: brackets change exactly at 2, 4, 6, 8 and 10 confirmed victories, stay at 10+, negative or broken counts read 0 | — |
| 18.03 | Ordinary paths | pass | Path walker: 2,363,958 plain paths over 1,560 maps all meet their bracket counts; 4,680 paths walked through the run rules; map-progression 33/33 | Sampled seeds, exhaustive per map |
| 18.04 | Secret exceptions | pass | Path walker with the secret overlay: 2,657,195 paths, a shortcut's skipped Assignment counted as skipped, never cleared or paid; secrets 26/26 (no event dispatched for a skipped Assignment) | — |
| 18.05 | Locked and unlocked profiles | pass | rnd-lounge 29/29 (locked Lounge, then the earned pass), secrets (a player who already knows the answer), personnel 29/29 (fresh profile shows nothing secret), persistence 7/7 | — |
| 18.06 | Reseeding | pass | campaign-map.test "seeded and stable", secrets (changed seeds), path walker over 60 seeds per win count | — |
| 18.07 | Victory deduplication | pass | Path walker: a win credited and recorded once, no choice after the win; campaign-map.test "victories count once"; pvp-credit 6/6 (match id, redelivery once); durable-p09 7/7 (replays of retired runs never paid) | — |
| 18.08 | Disconnected clients | partial | coop-services-online 25/25, door-votes-online 19/19, reconnect, join-diag 15/15, net-stress (all scenarios). Runtime-50 on f927f49: 2, 3, 5 s link cuts recover in two browsers; a 12 s cut lets the friend go cleanly | Rejoining a running co-op run is refused ("You join at the next run"); late join mid-run is not supported. Real Wi-Fi or cellular drops untested. |
| 18.09 | Corrupted or missing optional history | pass | campaign-map.test "broken or tampered saves are refused"; run-resume 21/21 (damaged checkpoint refused); profile-merge 13/13 (missing pf, disc, mys, risk sections keep local progress); run-services.test "old saves: a missing or damaged record never invents history" | — |
| 18.10 | Graph invariants across seeds with a path-state validator; sampled versus exhaustive | pass | Independent path walker `tests/rt/a-paths.cjs` (runtime-50 branch `claude/project-thread-pw7agz`, commit 5e2a485) run on b632397's index.html: 13/13 checks over 1,560 maps (60 seeds × 26 win counts). It does not use `validate()`. It checks the game's embedded CampaignMap and CampaignSecrets equal campaign-map.js and secrets.js. | The walker lives on the runtime-50 branch; it is not on main yet |
| 18.11 | Complete a short and a maximum-length campaign | partial | Assisted only: 6 seeds each of the shortest map (0 victories) and the longest map (10 victories), plus 6 default-route and 6 classic runs, all won in jsdom on b632397 (see Campaign runs) | No clean clear. The bot cannot beat the final fight: all 6 Chairman fights on the short map, all 6 on the long map, all 6 on the default route and all 6 classic final bosses were ended by the test. |
| 18.12 | At least one real playable path for each new mechanic | pass | See "A playable path for each new mechanic": every mechanic is reached through the game page and its own input in jsdom | jsdom with scripted steps; no manual or public play |
| 18.13 | Seeds, steps, expected and observed, changed files, commands, commit IDs, pending content | pass | Seeds and commands below; changed files and commits in the remediation report and this commit; pending content in "Open decisions and pending content" | — |
| 18.14 | Separate fixtures, automated tests, manual local play and public gameplay | pass | "Kinds of evidence" above; every row names its kind | Manual and public play: none |
| 18.15 | Check the deployed build against the pushed revision | partial | Pages workflow and deployment both name b632397, success | Public bytes not downloaded (network refusal from this computer) |
| 18.16 | Repeat a real guest join and shared choice on the public build | untested | — | Needs two real devices on the public site and relay. Local-browser joins and votes pass (runtime-50 08.07 on f927f49; modes-browser on b632397, see below). |
| 18.17 | Record build identity and public results | partial | Build identity table above | No public gameplay results |
| 18.18 | Time to first synergy and Duo, fight duration, healing, damage, shards per minute, without rebalancing | pass (assisted bot) | `tests/metrics.cjs` on b632397, 6 seeds per route, see Campaign runs and measurements | Bot numbers, not a person's; first synergy counts pick screens only; the same seeds give different numbers run to run |
| 18.19 | Commit this report with a requirement-by-requirement table, distinguishing integrated, deployed and independently audited | pass | This file. Integrated: b632397 on main. Deployed: Pages run for b632397. Independently audited: no. | — |

**Repair queue P2 · Task 18 extras** ([BBI-Audit-2-Remediation.md](BBI-Audit-2-Remediation.md)):

| Ask | Now | Evidence or gap |
|---|---|---|
| Repair nondeterministic full-slot and arena-prop fixtures | partial | Arena prop count repaired earlier (risk 14.13 counts cover only; risk 48/48 here). Full-slot: services 29/29 and mystery 22/22 (full-slots case) passed in this run; no repeated-run proof of determinism. |
| Retain failed seeds | pass | The failed and timed-out logs are kept (coop-bots, matches pvpve with its plan and trail, online.cjs). Metrics seeds are 7919 × 1…6. |
| Investigate the Duel and PvPvE stalls | partial | duel 38/38 and duel-fallback 6/6 passed with two suites in parallel. `MODE=pvpve matches.cjs` stalled once ("timeout waiting for after P2 falls settle"). coop-bots and the 3-way match timed out once under parallel load and passed alone (coop-bots also passes alone on e8d95c5 and f981c7c). Root cause not found. |
| Report clean and assisted short and long clears separately | partial | Assisted clears reported. Clean clears: none (the bot cannot beat the Chairman). |
| Two-device public connection, room transition, vote and reconnect evidence for the pinned build | untested | No real devices or public network here. |
| Include the prior browser suites and compare deployed dependencies | partial | progression, workshop, duos, three-fallback pass on b632397; online.cjs fails (pre-existing). Dependencies above; the public CDN and relays were not reachable to compare. |
| Mark unavailable hardware and unsupported modes | pass | Phones, touch, real networks and the public site: unavailable. Late join into a running co-op run: unsupported. Bots in campaign PvP (03.33): not built. |

## Regression run on b632397

Two suites at a time (`xargs -P2`), each with a 15-minute limit, `NODE_PATH` pointing at jsdom 26.1.0 and three 0.128.0. Counts are the suite's own pass lines. Logs are in V's project folder under `games/bbi-evidence/task18-2026-12-19/logs/` (outside this repository).

| Suite (jsdom) | Checks passed | Seconds | Note |
|---|---|---:|---|
| arena | 47/47 | 76 |  |
| audit2-cases | 33/33 | 0 |  |
| authority | 5 | 0 |  |
| batch3 | 19/19 | 7 |  |
| batch4 | 10/10 | 5 |  |
| battle-equiv | 7 | 2 |  |
| charm-balance | pass | 0 | prints a table; exit 0 |
| coop-bots | fail, then 29/29 alone | 23 | Timed out ("waiting for step 91") with two suites in parallel, and again ("step 149") alone while a metrics run shared the machine. Passed 29 checks alone on b632397, e8d95c5 and f981c7c on a quieter machine. Intermittent; root cause not found. |
| coop-charms | 1/1 | 34 |  |
| coop-duos | 1/1 | 34 |  |
| coop-services-online | 25/25 | 48 |  |
| coop-services | 68/68 | 10 |  |
| coop-workshop | 18/18 | 27 | 18 "ok" records |
| door-votes-online | 19/19 | 79 |  |
| door-votes | 60/60 | 11 |  |
| duel-fallback | 6/6 | 194 |  |
| duel | 38/38 | 335 |  |
| durable-p09 | 7/7 | 3 |  |
| durable-rewards | 9/9 | 4 |  |
| economy-p1 | 5/5 | 2 |  |
| group-modes | 108/108 | 14 | Co-op 31, Teams shared 25, Teams separate 14, 3-way 9, FFA 9, PvPvE 18, Lobby 2 |
| group-online | 21/21 | 51 |  |
| invasions | 64/64 | 7 |  |
| join-diag | 15/15 | 57 |  |
| map-debt | 6/6 | 3 |  |
| map-progression | 33/33 | 75 |  |
| map | 20/20 | 30 |  |
| matches | see note | 443 | Default `MODE=ffa3`: timed out ("waiting for P1 falls") in parallel; passed alone 18/18. `MODE=teams` 12/12. `MODE=pvpve` stalled ("timeout waiting for after P2 falls settle") after 5 checks; log and plan kept. |
| metrics | pass | 162 | see Campaign runs |
| mystery | 22/22 | 3 |  |
| nav | pass | 0 | helper checks, exit 0 |
| net-load | pass | 28 | tick timings, exit 0 |
| net-probe | pass | 20 | exit 0, no errors |
| net-stress | 22/22 | 615 | 22 network scenarios, including a TURN-like link with 60 ms, jitter and 2% loss |
| online-bots | pass | 37 | "all checks passed" |
| persistence | 7/7 | 3 |  |
| personnel | 29/29 | 9 |  |
| possession | 28/28 | 94 |  |
| profile-merge | 13/13 | 4 |  |
| pvp-credit | 6/6 | 3 |  |
| pvp-settings | 28/28 | 12 |  |
| reconnect | 5/5 | 27 |  |
| result-sync | 12/12 | 36 |  |
| revision | 11/11 | 2 |  |
| risk | 48/48 | 7 |  |
| rival-hits | 12/12 | 2 |  |
| rnd-limits | 5/5 | 11 |  |
| rnd-lounge | 29/29 | 3 |  |
| route-modes | 5/5 | 2 |  |
| run-resume | 21/21 | 6 |  |
| secrets | 26/26 | 17 |  |
| services | 29/29 | 2 |  |
| solo-smoke | pass | 3 | all seven zones play, no errors |
| stops | 99/99 | 16 |  |

| Other | Result | Note |
|---|---|---|
| Unit tests `node --test *.test.cjs` | 163/163 | campaign-map, world-route, secrets, mystery, personnel, optional-risk, rnd-lounge, run-services, door-votes, invasion-rules, possession-rules, arena-rules |
| `pvp-test.cjs` | pass | after stubbing `mysPool` (stale since Task 13; fix in this commit) |
| Path walker `tests/rt/a-paths.cjs` (runtime-50 branch) | 13/13 | 1,560 maps, 2,363,958 plain and 2,657,195 secret paths, 4,680 walked, 6,000 losses; 39 s |
| Browser: progression | pass | 46 checks true, none false (pins the classic campaign) |
| Browser: workshop | 85/85 | |
| Browser: duos | 20/20 | |
| Browser: three-fallback | pass | CDN blocked, the site's copy of three.js used |
| Browser: online (old quick Online versus) | **fail** | Times out at "guest lethal hit and result" (`s.done` never set). Also fails at f981c7c and ee21015, so it predates the remediation; not bisected further. Task 9 had it passing. |
| Browser: modes-browser `MODES=coop,ffa,pvpve` | 19 of 20 | Co-op: joined by code, same run, room transitions together, the guest answered its own picks, no desync. **Failed:** "each player made their own picks: different builds" (both heroes took the same Inspiration with the same gold; may be the pilots taking the same first card from the same offer, not confirmed). 3-way and PvPvE: all checks pass. Test aid: medic. |

## Campaign runs and measurements

`SEEDS=6 ROUTES=crossroads,classic,map0,map10 node tests/metrics.cjs` on b632397 (this commit adds the classic route and the first synergy offer to the script; the game is unchanged). Seeds 7919, 15838, 23757, 31676, 39595, 47514. Fresh Workshop. Game time stepped at 60 steps a second; rendering stubbed. Assisted: healed to full below half health, and fights the bot cannot finish ended by the test.

Note: since a097f47 the solo default is the map, so the script's "crossroads" route (the default solo run) is now a map run in the opening bracket. "classic" sets the saved Route choice to classic.

| Route | Runs won | Game minutes per run | Fights per run | Shards per minute | First synergy offer, s (runs with one) | First Duo offer, s (fight no.) | Healing per minute | Damage taken per minute | Damage dealt per minute | Test aid: heals per run |
|---|---|---|---|---:|---|---|---:|---:|---:|---|
| Default solo route (map, opening bracket) | 6 of 6 | 15.8 / 17.2 / 22.5 | 15 / 16 / 17 | 12.8 | 451.9 / 451.9 / 451.9 (1 of 6) | 155.2 / 293.8 / 547.6 (fight 5 / 8 / 10; 6 of 6 took one) | 10.9 | 358.3 | 5052 | 47 / 78 / 153 |
| Classic crossroads campaign | 6 of 6 | 35.7 / 38.6 / 46.4 | 46 / 49 / 53 | 15.6 | 73.8 / 626.3 / 2177.8 (6 of 6) | 100.6 / 233.5 / 452.5 (fight 4 / 6 / 8; 6 of 6 took one) | 14 | 276.6 | 6795 | 105 / 120 / 183 |
| Shortest map (0 victories, 3 Assignments) | 6 of 6 | 13.7 / 19 / 21.5 | 16 / 17 / 20 | 13 | 522 / 522 / 522 (1 of 6) | 47.2 / 192 / 583.6 (fight 2 / 6 / 12; 5 of 6 took one) | 9.7 | 346.5 | 6077 | 55 / 85 / 136 |
| Longest map (10 victories, 8 Assignments) | 6 of 6 | 29.6 / 34.2 / 38.5 | 39 / 41 / 46 | 11.9 | 536.3 / 1164 / 1657.5 (4 of 6) | 199.1 / 283.5 / 662.5 (fight 7 / 8 / 17; 6 of 6 took one) | 13.3 | 256.4 | 7084 | 59 / 106 / 142 |

Fight duration in seconds (minimum / median / maximum, fights the test ended left out):

| Route | Rooms | Managers | Zone bosses or Directors | Final fight |
|---|---|---|---|---|
| Default solo route (map, opening bracket) | 12.2 / 43.1 / 74 (66 fights, 10 ended by test) | 11 / 23.8 / 96.6 (12 fights, 0 ended by test) | 41.6 / 104.4 / 152.3 (12 fights, 2 ended by test) | – (6 fights, 6 ended by test) |
| Classic crossroads campaign | 10.4 / 36.6 / 69 (201 fights, 28 ended by test) | 7.9 / 15 / 86.3 (42 fights, 1 ended by test) | 16.8 / 50.9 / 164.8 (48 fights, 3 ended by test) | – (6 fights, 6 ended by test) |
| Shortest map (0 victories, 3 Assignments) | 13.6 / 39.9 / 74.5 (76 fights, 4 ended by test) | 7.8 / 20.3 / 108.1 (12 fights, 0 ended by test) | 20.3 / 111.4 / 179.2 (12 fights, 3 ended by test) | – (6 fights, 6 ended by test) |
| Longest map (10 victories, 8 Assignments) | 10.6 / 37.2 / 70.1 (197 fights, 8 ended by test) | 8.1 / 14.9 / 96 (30 fights, 0 ended by test) | 19.7 / 61.1 / 147.7 (24 fights, 4 ended by test) | – (6 fights, 6 ended by test) |

Values are minimum / median / maximum across the six runs unless one figure is given. **The same seeds do not give the same numbers twice:** an earlier run of the same measurement on b632397 (a copy of the script with the same additions) gave, for the short map, 12.7 shards per minute, a first Duo offer at 41.3 / 114.8 / 537.9 s and first synergy at 363.5 s, against 13.0, 47.2 / 192 / 583.6 and 522 here. Part of the game's randomness is not drawn from the run seed, so read these as samples, not fixed baselines.

What the numbers do not show: a person's play; shop offers (the bot leaves shops at once, so first synergy counts pick screens only); clean clears.

## Map generation counts

`node tests/service-counts.cjs 200` on b632397: Nodes on each generated solo game map, minimum / median / maximum per map over 200 seeds. Every generated Node was reachable from Start on these maps, so "reachable" equals "generated". "Visited" depends on the route; the `world-route.test` "services" check counts it apart during a run.

| Victories at start | Utility Closet | Break Room | Mystery | R&D | Executive Lounge | Assignment | Manager | Director | Chief Executive |
|---|---|---|---|---|---|---|---|---|---|
| 0 | 2 / 5 / 9 | 2 / 4 / 7 | 2 / 4 / 9 | 1 / 2 / 2 | 1 / 1 / 1 | 8 / 12 / 14 | 4 / 5 / 6 | 3 / 3 / 3 | 1 / 1 / 1 |
| 2 | 3 / 6 / 12 | 2 / 5 / 9 | 2 / 5 / 10 | 1 / 2 / 2 | 1 / 1 / 1 | 13 / 16 / 20 | 6 / 7 / 8 | 3 / 3 / 3 | 1 / 1 / 1 |
| 4 | 2 / 7 / 13 | 2 / 6 / 11 | 2 / 5 / 13 | 1 / 2 / 2 | 1 / 1 / 1 | 16 / 20 / 25 | 6 / 7 / 8 | 4 / 4 / 5 | 1 / 1 / 1 |
| 6 | 2 / 8 / 15 | 2 / 6 / 11 | 2 / 6 / 13 | 1 / 2 / 2 | 1 / 1 / 1 | 18 / 24 / 30 | 8 / 8 / 8 | 4 / 4 / 5 | 1 / 1 / 1 |
| 8 | 2 / 8 / 14 | 2 / 7 / 13 | 2 / 7 / 15 | 1 / 2 / 2 | 1 / 1 / 1 | 22 / 28 / 34 | 8 / 8 / 8 | 5 / 6 / 7 | 1 / 1 / 1 |
| 10 | 2 / 8 / 17 | 2 / 7 / 12 | 3 / 7 / 15 | 1 / 2 / 2 | 1 / 1 / 1 | 25 / 31 / 36 | 8 / 8 / 8 | 5 / 6 / 7 | 1 / 1 / 1 |

Manager and Director counts are Nodes on the whole map (several lanes), not fights on one route; each route meets exactly its bracket's counts (path walker).

Planning 3's opening-bracket targets (tuning hypotheses, not quotas): 2–3 Closet, 2–3 Break Room, 3–5 Mystery, 1–2 R&D, 0–1 Lounge, 1–2 Overtime alternatives, 0–1 hidden Lost & Found. On b632397 the opening bracket has more Closets (median 5) and Break Rooms (median 4) than that; Mystery, R&D and Lounge fall inside it. Overtime is an Assignment variant and Lost & Found a hidden Node, so neither shows as a map Node kind here. Nothing was retuned.

## A playable path for each new mechanic

Each path below runs in the game page itself through its own controls (jsdom), with the scripted steps the suite names. Seeds are fixed inside each suite, so rerunning the command repeats the run.

| Mechanic | Command (`NODE_PATH=… node tests/<suite>.cjs`) | Seed or setup | Expected and observed |
|---|---|---|---|
| Branching map, three exits, opponent forks, convergence | map-progression, map, metrics (map0, map10) | metrics seeds 7919 × 1…6 | Map runs from Start to the Chairman with three exits at each fork; observed: all 12 assisted map runs won, 33/33 and 20/20 checks |
| Break Room (safe, one recovery, three activities) | services | seeds 1 and 4 (Coffee and Lunch drawn) | One activity or leave, recovery once; observed 29/29 |
| Utility Closet (stock, reroll, sale, reservation, under-the-counter) | services, economy-p1 | in-suite | Escalating reroll, sale, reservation kept or released after Restructuring; observed 29/29, 5/5 |
| Lost & Found (Reclaim, Rebuild) | services | in-suite | Exchange only genuine declined alternatives; Rebuild within budget; observed pass |
| R&D (Sacrifice, Conversion, Experimentation, Refinement) | rnd-lounge, rnd-limits | rnd-limits: 400 random builds | One confirmed operation, caps and triggers kept; observed 29/29, 5/5 |
| Executive Lounge (three privileges, earned pass) | rnd-lounge, revision | in-suite | Insider Information, Restructuring, Preferential Treatment; observed 29/29, 11/11 |
| Mystery (five categories, later payoff, deposit) | mystery, mystery.test | seed 11 | A ? Node entered from the map; the Whistleblower's folder pays +25% only against its Director, settled once; deposit returned at sale value; observed 22/22 and unit "five categories" |
| Wager, Overtime, Performance Reviews | risk, batch3 | in-suite | Offer only with a viable objective; Overtime after an Assignment; Review after the ordinary win, also beside a secret side door; observed 48/48, 19/19 |
| Secrets (four route forms, puzzles, shortcut rules) | secrets | in-suite | Hidden Node, Connection, Detour, Replacement; skipped Assignment pays nothing; observed 26/26 |
| Crossroads variants and lasting records | secrets, persistence | in-suite | Variant chosen persists and shows next run; observed 26/26, 7/7 |
| Encounters (mimics, disguised staff, spirits, secret bosses, unmarked elevator) | personnel, batch3 | in-suite | Tells visible; replacement counts once; optional fight records nothing; observed 29/29, 19/19 |
| Personnel File and Corporate Conspiracy clues | personnel, persistence, batch3 | in-suite | Nine sections, nothing unlisted leaks, linked clues across runs, co-op desk; observed 29/29, 7/7, 19/19 |
| Shared play (co-op services, votes, ties to guests) | coop-services, coop-services-online, door-votes, door-votes-online | online suites seed 1022 | Two-player split, three-player majority, guest-backed 2–2; observed 68/68, 25/25, 60/60, 19/19 |
| Refresh and resume (solo map) | run-resume, map-debt | run-resume seed 7 | Same seed, history and owed payouts after a refresh, paid once; observed 21/21, 6/6 |

## Runtime-50 task (separate, still running)

The task "Run the 50 browser-provable runtime checks" writes results under `games/bbi-evidence/runtime50-2026-12-19/` in the project folder (not in this repository). Its own report was not finished when this file was written. At 12:30 UTC its checklist read: the hop fix for the browser test player done; all 12 no-browser and 14 single-browser checks done; all 24 multi-browser checks run, with the Teams and PvPvE match suites still running. Its per-check pass or fail list was not yet written, so this report cites only the result files in its evidence folder. Most of its runs were on f927f49 or c6fa67f, before the last three commits. Its earlier findings 02.40 (stray shots and visitors), 02.43 (visitor and final shop) and 07.99 (deadline clocks) went to the remediation: 02.43 and 07.99 are fixed in e8d95c5, and 02.40 is a design question.

Rows in Tasks 10–17 that it covered: 16.34 (pass, f927f49), 17.16 (partial, f927f49), 17.18 (pass, f927f49), and the profile checks behind 17.06 (03.22 and 03.23 pass; the mixed Lucky Start rule failed on f927f49 and was fixed in e8d95c5). Its other checks are rows outside Tasks 10–17.

## Requirement table · Tasks 10–17

Every Planning 3 row from the [Audit 2 current row index](BBI-Audit-2.md) (IDs 10.xx–17.xx, 271 rows). "Audit 2" is ChatGPT's status at ee21015. "Now" is this report's status on b632397, set by the rule in "How to read this report". Trace letters are Audit 2's evidence groups.

Trace groups and the suites rerun for them on b632397 (all green):

| Trace | Area | Suites |
|---|---|---|
| A | Route and access | world-route.test, campaign-map.test, map, map-progression, route-modes, map-debt, revision |
| C | Break Room and Closet | services, run-services.test, coop-services, economy-p1 |
| D | History and respec | services, run-services.test, persistence |
| E | R&D | rnd-lounge, rnd-lounge.test, rnd-limits |
| G | Lounge | rnd-lounge, rnd-lounge.test, revision |
| H | Mystery | mystery, mystery.test |
| I | Wager and Overtime | risk, optional-risk.test |
| J | Reviews | risk, optional-risk.test, batch3, durable-rewards |
| K | Secrets | secrets, secrets.test |
| L | Crossroads | secrets, persistence |
| M | Encounters | personnel, personnel.test, batch3 |
| N | Personnel File | personnel, personnel.test, batch3 |
| O | Accomplishments and investigation | personnel, personnel.test, pvp-credit |
| P | Shared state | coop-services, coop-services-online, door-votes, door-votes-online, group-online |
| Q | Recovery | run-resume, profile-merge, durable-rewards |

| Now | Rows |
|---|---:|
| pass | 231 |
| pass (local browser, f927f49) | 2 |
| partial | 20 |
| untested | 4 |
| decision open | 14 |
| **Total** | 271 |

| ID | Requirement | Audit 2 | Now | Evidence | Gap or blocker |
|---|---|---|---|---|---|
| 10.01 | Baird Brawl Inc. identity | ✅ | pass | Audit 2 ✅ (ee21015); trace A suites green on b632397 | — |
| 10.02 | Win and defeat outcomes | ✅ | pass | Audit 2 ✅ (ee21015); trace A suites green on b632397 | — |
| 10.03 | Preserve profile keys | ✅ | pass | Audit 2 ✅ (ee21015); trace A suites green on b632397 | — |
| 10.04 | Retain Trial Halls and Trap Vault as zones | ✅ | pass | Audit 2 ✅ (ee21015); trace A suites green on b632397 | — |
| 10.05 | No forbidden standalone reward or obsolete nodes | ✅ | pass | Audit 2 ✅ (ee21015); trace A suites green on b632397 | — |
| 10.06 | Fortune 500 skyscraper framing | ✅ | pass | Audit 2 ✅ (ee21015); trace A suites green on b632397 | — |
| 10.07 | Ordinary and yōkai employee identities | 🟡 | partial | Trace A suites green on b632397 for what is built | Design question: does the player hero have a species and a job? |
| 10.08 | Independent species, job and seniority | 🟡 | partial | Trace A suites green on b632397 for what is built | Same design question as 10.07. |
| 10.09 | Promotion progression toward CEO | 🟡 | partial | Trace A suites green on b632397 for what is built | Design question: promotion ranks and victories per rank. career() shows seniority and bracket only. |
| 10.10 | Node and Assignment vocabulary | ✅ | pass | Audit 2 ✅ (ee21015); trace A suites green on b632397 | — |
| 10.11 | Policework mapping | ✅ | pass | Audit 2 ✅ (ee21015); trace A suites green on b632397 | — |
| 10.12 | Firefighting mapping | ✅ | pass | Audit 2 ✅ (ee21015); trace A suites green on b632397 | — |
| 10.13 | Extermination mapping | ✅ | pass | Audit 2 ✅ (ee21015); trace A suites green on b632397 | — |
| 10.14 | Manager tier presentation | ✅ | pass | Audit 2 ✅ (ee21015); trace A suites green on b632397 | — |
| 10.15 | Director tier presentation | ✅ | pass | Audit 2 ✅ (ee21015); trace A suites green on b632397 | — |
| 10.16 | Chief Executive designation for Chairman | ✅ | pass | Audit 2 ✅ (ee21015); trace A suites green on b632397 | — |
| 10.17 | Distinct reserved Founder tier | ✅ | pass | Audit 2 ✅ (ee21015); trace A suites green on b632397 | — |
| 10.18 | Employee of the Month | ⚪ | decision open | Not scored (open by the brief). | Left open: not built or decided here. |
| 10.19 | Drum profession choice | ⚪ | decision open | Not scored (open by the brief). | Left open: not built or decided here. |
| 10.20 | Exact career gates | ⚪ | decision open | Not scored (open by the brief). | Left open: not built or decided here. |
| 10.21 | Founder fight and ending | ⚪ | decision open | Not scored (open by the brief). | Left open: not built or decided here. |
| 10.22 | Branch between Managers | ✅ | pass | Audit 2 ✅ (ee21015); trace A suites green on b632397 | — |
| 10.23 | Branch or converge Directors | ✅ | pass | Audit 2 ✅ (ee21015); trace A suites green on b632397 | — |
| 10.24 | Choices matter beyond next fight | ✅ | pass | Audit 2 ✅ (ee21015); trace A suites green on b632397 | — |
| 10.25 | Meaningful preparation before first Director | ✅ | pass | Audit 2 ✅ (ee21015); trace A suites green on b632397 | — |
| 10.26 | Meaningful preparation before final | ✅ | pass | Audit 2 ✅ (ee21015); trace A suites green on b632397 | — |
| 10.27 | Profession-linked opponents | ✅ | pass | Audit 2 ✅ (ee21015); trace A suites green on b632397 | — |
| 10.28 | No repeated same-tier opponent | 🟡 | pass | f981c7c · world-route.test "10.28" (every bracket, 30 seeds); rerun passes on b632397 | Integrated only; not independently audited. |
| 10.29 | Opening merchant access | ✅ | pass | Audit 2 ✅ (ee21015); trace A suites green on b632397 | — |
| 10.30 | Connected path and opponent preview | ✅ | pass | Audit 2 ✅ (ee21015); trace A suites green on b632397 | — |
| 10.31 | Danger preview | ✅ | pass | Audit 2 ✅ (ee21015); trace A suites green on b632397 | — |
| 10.32 | Alternative corporate Directors | 🟠 | partial | Trace A suites green on b632397 for what is built | Corporate Directors are fixture-only (world-route.test "fixtures"); design question whether to make them. |
| 10.33 | Separate generated, reachable and visited service accounting | ✅ | pass | Audit 2 ✅ (ee21015); trace A suites green on b632397 | — |
| 10.34 | Exact opening service frequencies | ⚪ | decision open | Not scored (open by the brief). | Left open: not built or decided here. |
| 11.01 | Break Room Node | ✅ | pass | Audit 2 ✅ (ee21015); trace C suites green on b632397 | — |
| 11.02 | Unconditional safety | ✅ | pass | Audit 2 ✅ (ee21015); trace C suites green on b632397 | — |
| 11.03 | One partial heal | ✅ | pass | Audit 2 ✅ (ee21015); trace C suites green on b632397 | — |
| 11.04 | Exactly three activities | ✅ | pass | Audit 2 ✅ (ee21015); trace C suites green on b632397 | — |
| 11.05 | Always Take a Nap | ✅ | pass | Audit 2 ✅ (ee21015); trace C suites green on b632397 | — |
| 11.06 | Two rotating extras | ✅ | pass | Audit 2 ✅ (ee21015); trace C suites green on b632397 | — |
| 11.07 | Coffee temporary speed | ✅ | pass | Audit 2 ✅ (ee21015); trace C suites green on b632397 | — |
| 11.08 | Lunch run max HP | ✅ | pass | Audit 2 ✅ (ee21015); trace C suites green on b632397 | — |
| 11.09 | Bulletin Board intel | ✅ | pass | Audit 2 ✅ (ee21015); trace C suites green on b632397 | — |
| 11.10 | One choice or leave | ✅ | pass | Audit 2 ✅ (ee21015); trace C suites green on b632397 | — |
| 11.11 | Permanent amenity hooks | ✅ | pass | Audit 2 ✅ (ee21015); trace C suites green on b632397 | — |
| 11.12 | Merchant Powers | ✅ | pass | Audit 2 ✅ (ee21015); trace C suites green on b632397 | — |
| 11.13 | Merchant Charms | ✅ | pass | Audit 2 ✅ (ee21015); trace C suites green on b632397 | — |
| 11.14 | Consumables and recovery | ✅ | pass | Audit 2 ✅ (ee21015); trace C suites green on b632397 | — |
| 11.15 | Escalating reroll price | ✅ | pass | Audit 2 ✅ (ee21015); trace C suites green on b632397 | — |
| 11.16 | Charm sales | ✅ | pass | Audit 2 ✅ (ee21015); trace C suites green on b632397 | — |
| 11.17 | Inventory and affordability checks | ✅ | pass | Audit 2 ✅ (ee21015); trace C suites green on b632397 | — |
| 11.18 | Utility Closet identity | ✅ | pass | Audit 2 ✅ (ee21015); trace C suites green on b632397 | — |
| 11.19 | Eligible Inspiration stock | ✅ | pass | Audit 2 ✅ (ee21015); trace C suites green on b632397 | — |
| 11.20 | Eligible Mastery stock | ✅ | pass | Audit 2 ✅ (ee21015); trace C suites green on b632397 | — |
| 11.21 | One special under-counter deal | ✅ | pass | Audit 2 ✅ (ee21015); trace C suites green on b632397 | — |
| 11.22 | Later reservation | ✅ | pass | Audit 2 ✅ (ee21015); trace C suites green on b632397 | — |
| 11.23 | Buyback tracking | ✅ | pass | Audit 2 ✅ (ee21015); trace C suites green on b632397 | — |
| 11.24 | Personal merchant ownership | 🟡 | pass | f927f49 · economy-p1 (reservation kept or released after Restructuring), persistence; rerun passes on b632397 | Integrated only; not independently audited. |
| 11.25 | Store real declined alternatives | ✅ | pass | Audit 2 ✅ (ee21015); trace D suites green on b632397 | — |
| 11.26 | Acquisition link | ✅ | pass | Audit 2 ✅ (ee21015); trace D suites green on b632397 | — |
| 11.27 | Personal source and cost | ✅ | pass | Audit 2 ✅ (ee21015); trace D suites green on b632397 | — |
| 11.28 | Tier and ownership | ✅ | pass | Audit 2 ✅ (ee21015); trace D suites green on b632397 | — |
| 11.29 | Dependencies and version | ✅ | pass | Audit 2 ✅ (ee21015); trace D suites green on b632397 | — |
| 11.30 | Saved history | 🟡 | partial | Trace D suites green on b632397 for what is built | Saved history resumes for solo map runs only (run-resume). Design question: should co-op and PvP resume? |
| 11.31 | Secret or puzzle access | ✅ | pass | Audit 2 ✅ (ee21015); trace D suites green on b632397 | — |
| 11.32 | Reclaim against owned item | ✅ | pass | Audit 2 ✅ (ee21015); trace D suites green on b632397 | — |
| 11.33 | Rebuild equivalent quantity | ✅ | pass | Audit 2 ✅ (ee21015); trace D suites green on b632397 | — |
| 11.34 | Rebuild equivalent type | ✅ | pass | Audit 2 ✅ (ee21015); trace D suites green on b632397 | — |
| 11.35 | Rebuild cost budget | ✅ | pass | Audit 2 ✅ (ee21015); trace D suites green on b632397 | — |
| 11.36 | Preview and cancel | ✅ | pass | Audit 2 ✅ (ee21015); trace D suites green on b632397 | — |
| 11.37 | Family and Duo revalidation | ✅ | pass | Audit 2 ✅ (ee21015); trace D suites green on b632397 | — |
| 11.38 | Charm capacity validation | ✅ | pass | Audit 2 ✅ (ee21015); trace D suites green on b632397 | — |
| 11.39 | Prevent resale and repeat value | 🟡 | pass | f927f49 · mystery (deposit back at sale value, repeat cancel pays nothing), persistence; rerun passes on b632397 | Integrated only; not independently audited. |
| 11.40 | Legacy rebuild without invented history | ✅ | pass | Audit 2 ✅ (ee21015); trace D suites green on b632397 | — |
| 11.41 | Isolate permanent refunds | ✅ | pass | Audit 2 ✅ (ee21015); trace D suites green on b632397 | — |
| 12.01 | R&D destination | ✅ | pass | Audit 2 ✅ (ee21015); trace E suites green on b632397 | — |
| 12.02 | Three distinct legal procedures when feasible | ✅ | pass | Audit 2 ✅ (ee21015); trace E suites green on b632397 | — |
| 12.03 | Fewer when constrained | ✅ | pass | Audit 2 ✅ (ee21015); trace E suites green on b632397 | — |
| 12.04 | Decline | ✅ | pass | Audit 2 ✅ (ee21015); trace E suites green on b632397 | — |
| 12.05 | One confirmed operation | ✅ | pass | Audit 2 ✅ (ee21015); trace E suites green on b632397 | — |
| 12.06 | No mandatory currency | ✅ | pass | Audit 2 ✅ (ee21015); trace E suites green on b632397 | — |
| 12.07 | Sacrifice destroys to strengthen | ✅ | pass | Audit 2 ✅ (ee21015); trace E suites green on b632397 | — |
| 12.08 | Equivalent cross-family Conversion | ✅ | pass | Audit 2 ✅ (ee21015); trace E suites green on b632397 | — |
| 12.09 | Compatible randomized Experimentation | ✅ | pass | Audit 2 ✅ (ee21015); trace E suites green on b632397 | — |
| 12.10 | Disclosed risk | ✅ | pass | Audit 2 ✅ (ee21015); trace E suites green on b632397 | — |
| 12.11 | Refine chosen property | 🟡 | partial | Trace E suites green on b632397 for what is built | Refinement raises power level only. Design question: other properties, and which? |
| 12.12 | Consequence preview | ✅ | pass | Audit 2 ✅ (ee21015); trace E suites green on b632397 | — |
| 12.13 | Preserve caps and trigger limits | 🟡 | pass | f981c7c · rnd-limits (400 builds, about 47,000 applied offers); rerun passes on b632397 | Integrated only; not independently audited. |
| 12.14 | Preserve Duo legality | ✅ | pass | Audit 2 ✅ (ee21015); trace E suites green on b632397 | — |
| 12.15 | Transference | ⚪ | decision open | Not scored (open by the brief). | Left open: not built or decided here. |
| 12.16 | Replication | ⚪ | decision open | Not scored (open by the brief). | Left open: not built or decided here. |
| 12.17 | Fusion as R&D procedure | ⚪ | decision open | Not scored (open by the brief). | Left open: not built or decided here. |
| 12.18 | Restricted early Lounge | ✅ | pass | Audit 2 ✅ (ee21015); trace G suites green on b632397 | — |
| 12.19 | Visible locked access | ✅ | pass | Audit 2 ✅ (ee21015); trace G suites green on b632397 | — |
| 12.20 | Earned admission without consuming an exit | ✅ | pass | Audit 2 ✅ (ee21015); trace G suites green on b632397 | — |
| 12.21 | Exactly three privileges | ✅ | pass | Audit 2 ✅ (ee21015); trace G suites green on b632397 | — |
| 12.22 | Insider Information reveals rewards and encounters | ✅ | pass | Audit 2 ✅ (ee21015); trace G suites green on b632397 | — |
| 12.23 | Corporate Restructuring changes future options | ✅ | pass | Audit 2 ✅ (ee21015); trace G suites green on b632397 | — |
| 12.24 | Preferential Treatment exclusive benefit | ✅ | pass | Audit 2 ✅ (ee21015); trace G suites green on b632397 | — |
| 12.25 | Revalidate paths and counts | 🟡 | pass | 3c7c176 · revision (Restructuring applies whole or not at all); rerun passes on b632397 | Integrated only; not independently audited. |
| 12.26 | Revalidate pending events, secret links and votes | 🟡 | pass | 3c7c176 · revision (ballots and secret links bound to the map revision); rerun passes on b632397 | Integrated only; not independently audited. |
| 12.27 | Protect settled Nodes | ✅ | pass | Audit 2 ✅ (ee21015); trace G suites green on b632397 | — |
| 12.28 | Personal versus group scope | ✅ | pass | Audit 2 ✅ (ee21015); trace G suites green on b632397 | — |
| 12.29 | Exact Lounge career gate | ⚪ | decision open | Not scored (open by the brief). | Left open: not built or decided here. |
| 13.01 | Question-mark destination | ✅ | pass | Audit 2 ✅ (ee21015); trace H suites green on b632397 | — |
| 13.02 | Encounters | ✅ | pass | Audit 2 ✅ (ee21015); trace H suites green on b632397 | — |
| 13.03 | Dilemmas | ✅ | pass | Audit 2 ✅ (ee21015); trace H suites green on b632397 | — |
| 13.04 | Contracts | ✅ | pass | Audit 2 ✅ (ee21015); trace H suites green on b632397 | — |
| 13.05 | Discoveries | ✅ | pass | Audit 2 ✅ (ee21015); trace H suites green on b632397 | — |
| 13.06 | Wildcards | ✅ | pass | Audit 2 ✅ (ee21015); trace H suites green on b632397 | — |
| 13.07 | Prefer unseen | ✅ | pass | Audit 2 ✅ (ee21015); trace H suites green on b632397 | — |
| 13.08 | No same-run repeat | ✅ | pass | Audit 2 ✅ (ee21015); trace H suites green on b632397 | — |
| 13.09 | Remaining reachable targets | ✅ | pass | Audit 2 ✅ (ee21015); trace H suites green on b632397 | — |
| 13.10 | Capability and prior-choice checks | ✅ | pass | Audit 2 ✅ (ee21015); trace H suites green on b632397 | — |
| 13.11 | Decline material risk | ✅ | pass | Audit 2 ✅ (ee21015); trace H suites green on b632397 | — |
| 13.12 | Ability and Charm conditions | ✅ | pass | Audit 2 ✅ (ee21015); trace H suites green on b632397 | — |
| 13.13 | Resource conditions | ✅ | pass | Audit 2 ✅ (ee21015); trace H suites green on b632397 | — |
| 13.14 | Profession, rank and knowledge conditions | ✅ | pass | Audit 2 ✅ (ee21015); trace H suites green on b632397 | — |
| 13.15 | Immediate effect | ✅ | pass | Audit 2 ✅ (ee21015); trace H suites green on b632397 | — |
| 13.16 | Temporary effect | ✅ | pass | Audit 2 ✅ (ee21015); trace H suites green on b632397 | — |
| 13.17 | Run-long effect | ✅ | pass | Audit 2 ✅ (ee21015); trace H suites green on b632397 | — |
| 13.18 | Persistent discovery or unlock | 🟡 | pass | 918df3a · persistence (Mystery find survives Quit, reload, older account copy); rerun passes on b632397 | Integrated only; not independently audited. |
| 13.19 | Stable effect ID and prerequisites | ✅ | pass | Audit 2 ✅ (ee21015); trace H suites green on b632397 | — |
| 13.20 | Expiration | ✅ | pass | Audit 2 ✅ (ee21015); trace H suites green on b632397 | — |
| 13.21 | Cancellation | ✅ | pass | Audit 2 ✅ (ee21015); trace H suites green on b632397 | — |
| 13.22 | Exactly-once resolution | 🟡 | pass | f927f49 · mystery, persistence; rerun passes on b632397 | Integrated only; not independently audited. |
| 13.23 | Invalid target recovery | ✅ | pass | Audit 2 ✅ (ee21015); trace H suites green on b632397 | — |
| 13.24 | Return committed equipment | 🟣 | pass | f927f49 · mystery (held-then-reacquired, full slots, repeat cancel), economy-p1; rerun passes on b632397 | Integrated only; not independently audited. |
| 13.25 | Delayed payoff | ✅ | pass | Audit 2 ✅ (ee21015); trace H suites green on b632397 | — |
| 13.26 | Recurring character | ✅ | pass | Audit 2 ✅ (ee21015); trace H suites green on b632397 | — |
| 13.27 | Brief skippable interaction | ✅ | pass | Audit 2 ✅ (ee21015); trace H suites green on b632397 | — |
| 14.01 | Wager from first eligible Room | ✅ | pass | Audit 2 ✅ (ee21015); trace I suites green on b632397 | — |
| 14.02 | Compatible achievable objective | ✅ | pass | Audit 2 ✅ (ee21015); trace I suites green on b632397 | — |
| 14.03 | Disclose stake and return | ✅ | pass | Audit 2 ✅ (ee21015); trace I suites green on b632397 | — |
| 14.04 | Personal acceptance and settlement | ✅ | pass | Audit 2 ✅ (ee21015); trace I suites green on b632397 | — |
| 14.05 | Overtime after first Assignment | ✅ | pass | Audit 2 ✅ (ee21015); trace I suites green on b632397 | — |
| 14.06 | Replace one Assignment | ✅ | pass | Audit 2 ✅ (ee21015); trace I suites green on b632397 | — |
| 14.07 | Keep three to five rooms | ✅ | pass | Audit 2 ✅ (ee21015); trace I suites green on b632397 | — |
| 14.08 | Profession-specific change | ✅ | pass | Audit 2 ✅ (ee21015); trace I suites green on b632397 | — |
| 14.09 | Preview danger and higher payout | ✅ | pass | Audit 2 ✅ (ee21015); trace I suites green on b632397 | — |
| 14.10 | Preserve normal alternative | ✅ | pass | Audit 2 ✅ (ee21015); trace I suites green on b632397 | — |
| 14.11 | Ordinary opponent defeat gate | 🟡 | pass | 3fc2f49 · batch3 (Review beside a secret side door); rerun passes on b632397 | Integrated only; not independently audited. |
| 14.12 | Review preview and opt-in | 🟡 | pass | 3fc2f49 · batch3 (same preview and opt-in at the side door); rerun passes on b632397 | Integrated only; not independently audited. |
| 14.13 | Manager Review example | ✅ | pass | Audit 2 ✅ (ee21015); trace J suites green on b632397 | — |
| 14.14 | Director Review example | ✅ | pass | Audit 2 ✅ (ee21015); trace J suites green on b632397 | — |
| 14.15 | Chief Review example | ✅ | pass | Audit 2 ✅ (ee21015); trace J suites green on b632397 | — |
| 14.16 | Changed mechanics by opponent | 🟡 | partial | Trace J suites green on b632397 for what is built | Three live Review examples. Design question: which other opponents get one and what changes. |
| 14.17 | Compensation preview | ✅ | pass | Audit 2 ✅ (ee21015); trace J suites green on b632397 | — |
| 14.18 | Discovery combinations | ✅ | pass | Audit 2 ✅ (ee21015); trace I suites green on b632397 | — |
| 14.19 | Compatible stacking | ✅ | pass | Audit 2 ✅ (ee21015); trace I suites green on b632397 | — |
| 14.20 | Reject contradictions | ✅ | pass | Audit 2 ✅ (ee21015); trace I suites green on b632397 | — |
| 14.21 | Group escalation ballot | ✅ | pass | Audit 2 ✅ (ee21015); trace J suites green on b632397 | — |
| 14.22 | Exactly-once compensation | 🟡 | pass | c6fa67f · durable-rewards (Review recorded once through Quit and a new run); rerun passes on b632397 | Integrated only; not independently audited. |
| 15.01 | Accessible secrets | ✅ | pass | Audit 2 ✅ (ee21015); trace K suites green on b632397 | — |
| 15.02 | Intermediate secrets | ✅ | pass | Audit 2 ✅ (ee21015); trace K suites green on b632397 | — |
| 15.03 | Obscure secrets | ✅ | pass | Audit 2 ✅ (ee21015); trace K suites green on b632397 | — |
| 15.04 | Knowledge-first access | ✅ | pass | Audit 2 ✅ (ee21015); trace K suites green on b632397 | — |
| 15.05 | Explicit progression gates | ✅ | pass | Audit 2 ✅ (ee21015); trace K suites green on b632397 | — |
| 15.06 | Discovery retained on failure | 🟡 | pass | 918df3a · persistence (discovery kept from a lost run); rerun passes on b632397 | Integrated only; not independently audited. |
| 15.07 | Procedural Proficiency | ✅ | pass | Audit 2 ✅ (ee21015); trace K suites green on b632397 | — |
| 15.08 | Execution Mastery | ✅ | pass | Audit 2 ✅ (ee21015); trace K suites green on b632397 | — |
| 15.09 | Reachable clues and solutions | ✅ | pass | Audit 2 ✅ (ee21015); trace K suites green on b632397 | — |
| 15.10 | Solo alternative | ✅ | pass | Audit 2 ✅ (ee21015); trace K suites green on b632397 | — |
| 15.11 | Observation puzzle | ✅ | pass | Audit 2 ✅ (ee21015); trace K suites green on b632397 | — |
| 15.12 | Interaction or execution puzzle | ✅ | pass | Audit 2 ✅ (ee21015); trace K suites green on b632397 | — |
| 15.13 | Multi-run clue | ✅ | pass | Audit 2 ✅ (ee21015); trace K suites green on b632397 | — |
| 15.14 | Hidden Node reveal | ✅ | pass | Audit 2 ✅ (ee21015); trace K suites green on b632397 | — |
| 15.15 | Hidden Connection edge | ✅ | pass | Audit 2 ✅ (ee21015); trace K suites green on b632397 | — |
| 15.16 | Detour with intended return | 🟡 | pass | 3fc2f49 · secrets (detour returns to the intended route); rerun passes on b632397 | Integrated only; not independently audited. |
| 15.17 | Hidden Replacement with equivalent duties | 🟡 | partial | Trace K suites green on b632397 for what is built | Works solo (secrets). Design question: dial puzzle in a shared run, vote first or change at once? |
| 15.18 | Discovered Assignment shortcut | ✅ | pass | Audit 2 ✅ (ee21015); trace K suites green on b632397 | — |
| 15.19 | No skipped payout | 🟡 | pass | 3fc2f49 · secrets (no run event dispatched for the skipped Assignment); rerun passes on b632397 | Integrated only; not independently audited. |
| 15.20 | No skipped progression | 🟡 | pass | 3fc2f49 · secrets (skipped Assignment never enters the route log); rerun passes on b632397 | Integrated only; not independently audited. |
| 15.21 | No skipped Wager | 🟡 | pass | 3fc2f49 · secrets (no Wager offer on the skipped Assignment); rerun passes on b632397 | Integrated only; not independently audited. |
| 15.22 | Keep mandatory fights | ✅ | pass | Audit 2 ✅ (ee21015); trace K suites green on b632397 | — |
| 15.23 | Separate skipped and cleared counts | ✅ | pass | Audit 2 ✅ (ee21015); trace K suites green on b632397 | — |
| 15.24 | Reusable milestone hook | ✅ | pass | Audit 2 ✅ (ee21015); trace K suites green on b632397 | — |
| 15.25 | Endless mode | ⚪ | decision open | Not scored (open by the brief). | Left open: not built or decided here. |
| 15.26 | Formal speedrun categories | ⚪ | decision open | Not scored (open by the brief). | Left open: not built or decided here. |
| 15.27 | Mundane gateway and direct departure | ✅ | pass | Audit 2 ✅ (ee21015); trace L suites green on b632397 | — |
| 15.28 | Progression-gated permanent refunds | ✅ | pass | Audit 2 ✅ (ee21015); trace L suites green on b632397 | — |
| 15.29 | Multiple unlockable Crossroads variants | ✅ | pass | Audit 2 ✅ (ee21015); trace L suites green on b632397 | — |
| 15.30 | Mundane variant fallback after unlock | ✅ | pass | Audit 2 ✅ (ee21015); trace L suites green on b632397 | — |
| 15.31 | Persistent environmental accomplishments | 🟡 | pass | 918df3a · persistence (relit lamp kept); rerun passes on b632397 | Integrated only; not independently audited. |
| 15.32 | Rescued employees | ✅ | pass | Audit 2 ✅ (ee21015); trace L suites green on b632397 | — |
| 15.33 | Persistent discoveries in scenery | 🟡 | pass | 918df3a · persistence (memo and scenery discovery kept); rerun passes on b632397 | Integrated only; not independently audited. |
| 15.34 | Visible evolution across runs | 🟡 | pass | 918df3a · persistence (next run shows the picked Crossroads variant); rerun passes on b632397 | Integrated only; not independently audited. |
| 15.35 | Retain exits without extra node or forced visit | ✅ | pass | Audit 2 ✅ (ee21015); trace L suites green on b632397 | — |
| 16.01 | Disguised employees | ✅ | pass | Audit 2 ✅ (ee21015); trace M suites green on b632397 | — |
| 16.02 | Supernatural encounters | ✅ | pass | Audit 2 ✅ (ee21015); trace M suites green on b632397 | — |
| 16.03 | Recurring NPC progression | 🟡 | pass | 918df3a · persistence (night custodian stage kept); rerun passes on b632397 | Integrated only; not independently audited. |
| 16.04 | Friendly mimic | ✅ | pass | Audit 2 ✅ (ee21015); trace M suites green on b632397 | — |
| 16.05 | Mischievous mimic | ✅ | pass | Audit 2 ✅ (ee21015); trace M suites green on b632397 | — |
| 16.06 | Hostile mimic | ✅ | pass | Audit 2 ✅ (ee21015); trace M suites green on b632397 | — |
| 16.07 | Observable tells | ✅ | pass | Audit 2 ✅ (ee21015); trace M suites green on b632397 | — |
| 16.08 | Break Room exclusion | ✅ | pass | Audit 2 ✅ (ee21015); trace M suites green on b632397 | — |
| 16.09 | Secret management | ✅ | pass | Audit 2 ✅ (ee21015); trace M suites green on b632397 | — |
| 16.10 | Compatible replacement counts once | 🟡 | pass | 6fa7793 · batch3 (short-roster impostor), personnel; rerun passes on b632397 | Integrated only; not independently audited. |
| 16.11 | Optional extra cannot double-count | ✅ | pass | Audit 2 ✅ (ee21015); trace M suites green on b632397 | — |
| 16.12 | Repeatable distinct reward | ✅ | pass | Audit 2 ✅ (ee21015); trace M suites green on b632397 | — |
| 16.13 | First-time unlock | ✅ | pass | Audit 2 ✅ (ee21015); trace M suites green on b632397 | — |
| 16.14 | Exclusive Power support | 🟡 | partial | Trace M suites green on b632397 for what is built | Forged Badge has records but no playable effect. Content pending V's design. |
| 16.15 | Exclusive Charm support | 🟡 | partial | Trace M suites green on b632397 for what is built | Audit Trail has records but no playable effect. Content pending V's design. |
| 16.16 | Cosmetic rewards | ✅ | pass | Audit 2 ✅ (ee21015); trace M suites green on b632397 | — |
| 16.17 | Permanent discoveries | 🟡 | pass | 918df3a · persistence; rerun passes on b632397 | Integrated only; not independently audited. |
| 16.18 | Live versus pending content inventory | ✅ | pass | Audit 2 ✅ (ee21015); trace M suites green on b632397 | — |
| 16.19 | Employee Profile | ✅ | pass | Audit 2 ✅ (ee21015); trace N suites green on b632397 | — |
| 16.20 | Recipe Book inside Personnel File | ✅ | pass | Audit 2 ✅ (ee21015); trace N suites green on b632397 | — |
| 16.21 | Employment History | ✅ | pass | Audit 2 ✅ (ee21015); trace N suites green on b632397 | — |
| 16.22 | Crossroads entry | 🟡 | pass | 6fa7793 · batch3 (File desk in a shared co-op run); rerun passes on b632397 | Integrated only; not independently audited. |
| 16.23 | Pause entry | ✅ | pass | Audit 2 ✅ (ee21015); trace N suites green on b632397 | — |
| 16.24 | Performance Reviews section | 🟡 | pass | 6fa7793 · batch3 (Performance Reviews section from the co-op desk); rerun passes on b632397 | Integrated only; not independently audited. |
| 16.25 | Training Manual | ✅ | pass | Audit 2 ✅ (ee21015); trace N suites green on b632397 | — |
| 16.26 | Employee Directory | ✅ | pass | Audit 2 ✅ (ee21015); trace N suites green on b632397 | — |
| 16.27 | Management Directory | 🟡 | pass | 6fa7793 · batch3 (Management Directory from the co-op desk); rerun passes on b632397 | Integrated only; not independently audited. |
| 16.28 | Corporate Assets | ✅ | pass | Audit 2 ✅ (ee21015); trace N suites green on b632397 | — |
| 16.29 | Confidential Files | ✅ | pass | Audit 2 ✅ (ee21015); trace N suites green on b632397 | — |
| 16.30 | Public visibility | ✅ | pass | Audit 2 ✅ (ee21015); trace N suites green on b632397 | — |
| 16.31 | Classified hints | ✅ | pass | Audit 2 ✅ (ee21015); trace N suites green on b632397 | — |
| 16.32 | Redactions | ✅ | pass | Audit 2 ✅ (ee21015); trace N suites green on b632397 | — |
| 16.33 | Unlisted entries | ✅ | pass | Audit 2 ✅ (ee21015); trace N suites green on b632397 | — |
| 16.34 | No leaks via labels or totals | 🔵 | pass (local browser, f927f49) | See gap column. | runtime-50 c-personnel 16/16 on f927f49: blank profile, all nine File tabs, no leak in labels or totals. Not rerun on b632397. |
| 16.35 | Career accomplishments | ✅ | pass | Audit 2 ✅ (ee21015); trace O suites green on b632397 | — |
| 16.36 | Combat accomplishments | ✅ | pass | Audit 2 ✅ (ee21015); trace O suites green on b632397 | — |
| 16.37 | Professional accomplishments | ✅ | pass | Audit 2 ✅ (ee21015); trace O suites green on b632397 | — |
| 16.38 | Experimental accomplishments | ✅ | pass | Audit 2 ✅ (ee21015); trace O suites green on b632397 | — |
| 16.39 | Exploration accomplishments | ✅ | pass | Audit 2 ✅ (ee21015); trace O suites green on b632397 | — |
| 16.40 | Investigation accomplishments | ✅ | pass | Audit 2 ✅ (ee21015); trace O suites green on b632397 | — |
| 16.41 | Social accomplishments | ✅ | pass | Audit 2 ✅ (ee21015); trace O suites green on b632397 | — |
| 16.42 | Management accomplishments | 🟡 | pass | 918df3a · persistence, durable-rewards (beaten Manager saved at once); rerun passes on b632397 | Integrated only; not independently audited. |
| 16.43 | Overtime accomplishments | ✅ | pass | Audit 2 ✅ (ee21015); trace O suites green on b632397 | — |
| 16.44 | Efficiency accomplishments | ✅ | pass | Audit 2 ✅ (ee21015); trace O suites green on b632397 | — |
| 16.45 | Cooperation accomplishments | ✅ | pass | Audit 2 ✅ (ee21015); trace O suites green on b632397 | — |
| 16.46 | Competitive accomplishments | 🟣 | pass | a097f47 · pvp-credit (two Duel wins at 120.1 s and 120.4 s count twice; redelivery once); rerun passes on b632397 | Integrated only; not independently audited. |
| 16.47 | Content rewards by accomplishment | 🟡 | pass | 918df3a · persistence; rerun passes on b632397 | Integrated only; not independently audited. |
| 16.48 | Functionality rewards by accomplishment | ✅ | pass | Audit 2 ✅ (ee21015); trace O suites green on b632397 | — |
| 16.49 | Cosmetic awards | ✅ | pass | Audit 2 ✅ (ee21015); trace O suites green on b632397 | — |
| 16.50 | Prestige accolades | ✅ | pass | Audit 2 ✅ (ee21015); trace O suites green on b632397 | — |
| 16.51 | Permanent raw stats concentrated in Workshop | ✅ | pass | Audit 2 ✅ (ee21015); trace O suites green on b632397 | — |
| 16.52 | Optional investigation path | ✅ | pass | Audit 2 ✅ (ee21015); trace O suites green on b632397 | — |
| 16.53 | Linked clues across runs | 🟡 | pass | 918df3a · persistence (second linked clue kept); rerun passes on b632397 | Integrated only; not independently audited. |
| 16.54 | Visible progress | ✅ | pass | Audit 2 ✅ (ee21015); trace O suites green on b632397 | — |
| 16.55 | Recover missed clues | ✅ | pass | Audit 2 ✅ (ee21015); trace O suites green on b632397 | — |
| 16.56 | Progress without blocking promotions | ✅ | pass | Audit 2 ✅ (ee21015); trace O suites green on b632397 | — |
| 16.57 | Founder explanation | ⚪ | decision open | Not scored (open by the brief). | Left open: not built or decided here. |
| 16.58 | Investigation ending | ⚪ | decision open | Not scored (open by the brief). | Left open: not built or decided here. |
| 16.59 | Final investigation reward | ⚪ | decision open | Not scored (open by the brief). | Left open: not built or decided here. |
| 17.01 | Frame rollback machinery | ✅ | pass | Audit 2 ✅ (ee21015); trace P suites green on b632397 | — |
| 17.02 | Temporary campaign link grace | ✅ | pass | Audit 2 ✅ (ee21015); trace P suites green on b632397 | — |
| 17.03 | Guest waits for next run when joining late | ✅ | pass | Audit 2 ✅ (ee21015); trace P suites green on b632397 | — |
| 17.04 | Authoritative payment and offer identities | 🟡 | partial | Trace P suites green on b632397 for what is built | Jsdom and local-browser checks pass; needs two real devices on the public relay. |
| 17.05 | Map revision and transition continuity | ✅ | pass | Audit 2 ✅ (ee21015); trace P suites green on b632397 | — |
| 17.06 | Personal profile isolation | 🟡 | partial | Trace P suites green on b632397 for what is built | Jsdom and local two-browser profile checks pass (runtime-50 03.22, 03.23 on f927f49); needs two real devices. |
| 17.07 | Shared consequence votes | 🟡 | partial | Trace P suites green on b632397 for what is built | Same design question as 15.17. |
| 17.08 | Shared risk votes | 🟡 | partial | Trace P suites green on b632397 for what is built | Votes pass in jsdom and three local browsers (runtime-50 08.07); needs two real devices. |
| 17.09 | Personal respec, activity and Wager ownership | ✅ | pass | Audit 2 ✅ (ee21015); trace P suites green on b632397 | — |
| 17.10 | Stable unlock and event outcomes | 🟡 | partial | Trace P suites green on b632397 for what is built | Needs two real devices with mixed unlocks. |
| 17.11 | Mixed-progression access policy | 🟡 | partial | Trace P suites green on b632397 for what is built | Policy written in BBI-Task-17-Integration.md; mixed unlocks on two real devices untested. |
| 17.12 | Refresh restores live campaign seed and position | 🟡 | partial | Trace Q suites green on b632397 for what is built | Solo map runs resume (run-resume, map-debt). Design question: co-op and PvP resume. |
| 17.13 | Recover pending offers and obligations | 🟡 | partial | Trace Q suites green on b632397 for what is built | Same as 17.12. |
| 17.14 | Separate persistent discovery history | 🟡 | pass | 918df3a · persistence, profile-merge; rerun passes on b632397 | Integrated only; not independently audited. |
| 17.15 | Campaign transport and relay fallback | 🔵 | untested | See gap column. | Public relay and TURN fallback need the public site and real networks. net-stress (jsdom, simulated TURN link) passes on b632397. |
| 17.16 | Disconnect and rejoin continuity | 🔵 | partial | See gap column. | runtime-50 b-votes on f927f49: 2, 3 and 5 s cuts recover; a 12 s cut lets the friend go cleanly; rejoining a running co-op run is refused ("You join at the next run"). Late join mid-run is not supported. |
| 17.17 | Device synchronization without drift | 🔵 | untested | See gap column. | Drift between real devices untested. Local browsers stayed in step in every runtime-50 multi-browser run (no desync reported). |
| 17.18 | Simultaneous independent routes under load | 🔵 | pass (local browser, f927f49) | See gap column. | runtime-50 b-load on f927f49: four browsers, free-for-all, 3 minutes, every browser agrees at 8 of 8 samples, four independent runs, no drop. Test aid: medic. |
| 17.19 | Existing keyboard input | ✅ | pass | Audit 2 ✅ (ee21015); trace P suites green on b632397 | — |
| 17.20 | Touch input and HUD | ✅ | pass | Audit 2 ✅ (ee21015); trace P suites green on b632397 | — |
| 17.21 | Pause return for existing play | ✅ | pass | Audit 2 ✅ (ee21015); trace P suites green on b632397 | — |
| 17.22 | New service UI and return paths | 🟡 | partial | Trace P suites green on b632397 for what is built | Service screens and return paths pass in jsdom; touch and layout on a real device untested. |
| 17.23 | Physical mobile layout and performance | 🔵 | untested | See gap column. | Needs a physical phone. |
| 17.24 | Camera, touch and focus recovery | 🔵 | untested | See gap column. | Needs a physical phone with touch. |

## Open decisions and pending content

Nothing below was decided or invented for this report. The placeholder values stay as they are.

**Design questions put to V** (from the remediation report; each holds the rows named):
1. Should co-op and PvP runs resume after a refresh, or does resuming stay solo-only? (06.20, 11.30, 17.12, 17.13)
2. What are the promotion ranks and the victories each needs? Does the player's hero have a species and a job? (10.07–10.09)
3. Should corporate Directors be designed, or should Directors stay zone-only? (10.32)
4. Should Refinement let you pick a property other than power level, and which? (12.11)
5. Which other opponents get a Performance Review, and what does each change? (14.16)
6. In a shared run, does a solved dial puzzle go to a YES/NO vote first or change the route at once (current policy)? (15.17, 17.07)
7. What do the Forged Badge charm and the Audit Trail power do? (16.14, 16.15)
8. Bots in campaign PvP: should a bot play its own whole run, or only join the fights with a build matched to the round? (03.33)
9. Should a monster's stray shot hurt a Visitor Pass or Overtime holder who stands in its path? (02.40, a runtime row)

**Placeholders (provisional, pending Phase 4.5):** Unrestricted cap 6, Earn on Hit 6 levels per hero per match, 90-second checkpoint rounds decided by health share, R&D numbers (Sacrifice +2 levels, Experimentation odds 40/35/15/10, Preferential discount 25%), every Wager, Overtime and Review payout, opening service frequencies, accomplishment titles and thresholds.

**Left open by the brief (⚪ in Audit 2):** Employee of the Month (10.18), the Drum Vaults profession (10.19), exact career gates (10.20), the Founder fight and ending (10.21), exact opening service frequencies (10.34), Transference (12.15), Replication (12.16), Fusion (12.17), the exact Lounge career gate (12.29), Endless mode (15.25), speedrun categories (15.26), the Founder explanation (16.57), the investigation ending (16.58) and its final reward (16.59).

**Pending content:** exclusive item effects for Forged Badge and Audit Trail; corporate Directors (fixtures only); Performance Reviews beyond the three live examples; the Founder. The investigation's clue chain works across runs; its conclusion is shown open.

## Not covered here

- **Real devices and the public site:** two-device public join, room transition, vote and reconnect on the deployed build; physical phone layout, touch, camera and focus (17.15, 17.17, 17.23, 17.24); the public MQTT relays; real network loss.
- **Manual play:** nobody played the build by hand for this report.
- **Clean clears:** every complete run used the bot's test aids.
- **Late join into a running co-op run:** refused by design ("You join at the next run"); a friend cut off for longer than the 8-second hold cannot come back into that run.
- **Mixed unlocks on two real devices** (17.10, 17.11): the written policy is in [BBI-Task-17-Integration.md](BBI-Task-17-Integration.md); it was exercised only in jsdom and local browsers.
- **Rows outside Tasks 10–17** keep their Audit 2 and remediation status; the regression run above only shows their suites still pass.

## Changes in this commit

- `BBI-Planning-3-Audit.md` (this file).
- `tests/metrics.cjs`: adds the classic route (`ROUTES=…,classic`), records the first synergy charm on a pick screen and whether a run used the map. The default routes and every existing figure are unchanged.
- `tests/service-counts.cjs` (new): Node counts per generated game map, by bracket.
- `pvp-test.cjs`: stubs `mysPool`, which `calcHit` has called since Task 13, so the headless PvP check runs again (the same one-line fix is on the runtime-50 branch).

No game code changed.

## Reproduce

From a clone at b632397, with a folder holding jsdom 26.1.0, three 0.128.0 (and for browser suites playwright, peer, peerjs 1.5.5 and a Chromium):

```sh
node --test *.test.cjs                                         # 163 unit tests
node pvp-test.cjs                                              # headless PvP
for t in $(ls tests/*.cjs | xargs -n1 basename | sed 's/.cjs$//'); do NODE_PATH=<nm> node tests/$t.cjs; done   # skip lab-kit, src-extract, mw-lab, net-lab, browser-pilot
NODE_PATH=<nm> SEEDS=6 ROUTES=crossroads,classic,map0,map10 node tests/metrics.cjs
node tests/service-counts.cjs 200
# path walker: check out claude/project-thread-pw7agz (5e2a485 or later), copy this build's index.html, campaign-map.js and secrets.js into it, then
node tests/rt/a-paths.cjs index.html 60
NODE_PATH=<nm> CHROMIUM_PATH=<chromium> THREE_PATH=<three.min.js> node tests/progression.cjs   # likewise workshop, duos, three-fallback, online, modes-browser
```
