# Testing 1 • Round 1 evidence

[Verdict and coverage](BBI-Testing-1.md) · [Defects and reproductions](BBI-Testing-1-Defects.md) · [Combat and economy data](BBI-Testing-1-Balance.md) · [Device checks](BBI-Testing-1-Device-Checklist.md)

## Identity and public entry

20 December 2026, Pacific time. Tested [main at d7c896f](https://github.com/Skuhm/Baird-Bash-Inc./commit/d7c896fb2bf9a2f9bb124e94bde13e39aa1e7332). The [comparison with 50fc866](https://github.com/Skuhm/Baird-Bash-Inc./compare/50fc866a2daa545032008ee6f82698be1e6e7b0e...d7c896fb2bf9a2f9bb124e94bde13e39aa1e7332) contains documentation changes only. No gameplay delta to reconcile at baseline. [Pages run 50683108295](https://github.com/Skuhm/Baird-Bash-Inc./actions/runs/50683108295), deployment 8711834277, succeeded at 21:36:40 UTC. The deployed revision identifies the publishing job. The bytes below identify what the client received. Later documentation publishes can have the same game bytes.

| Resource on [Pages](https://skuhm.github.io/Baird-Bash-Inc./) | SHA-256 matching checkout |
|---|---|
| / and index.html | `d31dfc5ef27250ef586d1ded40506cc5e7e778b1b9e8c1a9903c2b55f5f7f006` |
| personnel.js | `f0f0e6ae271044f5ce96826435d5a0b3e0cbebbd8cdfd654eefeaa0cd223fcba` |
| lib/three.min.js | `9274bbcec8d96168626c732b5d31c775aa8cfb7eaa0599bec0c175908a2c1ce2` |

**Public deployment and unassisted browser observations.** Node 24, Playwright 1.49.1 with Chromium 131 on Linux, software rendering and touch emulation. Separate cloud Chrome session for a second attempt. Two initial browser navigations without the network proxy gave ERR_EMPTY_RESPONSE. Configuring the environment proxy and accepting its certificate allowed 200 responses and matching HTML. This does not test certificate trust on an iPhone.

- Fresh 390 × 740 profile showed Character and device save with 0/31. Selected Easy and reached the opening choice. A diagnostic outside the game tried reading a non-public variable and stopped. No credit beyond the observed UI.
- At 375 × 667, scrolled to Easy on Map, picked the first Inspiration and entered the actual Crossroads. Play starts below the initial screen. There is a shop, Personnel File, a puzzle and gate labels. In the first pass a selector-based Pause tap timed out with the canvas as hit target. A coordinate tap around (34,32) in a second pass opened Pause. Returned to play, reloaded and used Resume. The run and hub returned. Dragged, tried the attack and dash regions and rotated to 667 × 375. Movement visible. No successful hit inferred from a tap. See T1-01/02/04.
- A third 360 × 620 public route used W+D, dash and ranged input. Reached a Utility Closet and the following fork. Holding a straight line left the hero against the wall between Plunge and Crawl. The choices were partially superimposed on Service Lift. An unattended navigation miss does not establish an impassable map.

- At 320 × 568 a fourth public start entered Drum Vaults. The Wager and 45-second beat objective appeared. The pilot left the offer unanswered, later saw the countdown and reached “The Hush” for a Charm versus “The Rest Beat” for a Power. The walk-to-door hint and TIME 0s were on screen together. This independently corroborates the spent-clock issue in an unassisted public browser on a different objective. The pilot did not solve the rhythm challenge. No claim of a cleared run.

**T1-L1 · Public multiplayer remains a release check.** Two early public pair attempts, co-op and PvP, stalled capturing screenshots before completing the join sequence. Retried without screenshots. Two separate Chromium processes at 390 × 700 used Play with Friends and co-op. Host received a code, guest found the room. Last guest display after the scheduled 95-second observation showed nine attempts, eight timeouts and 0/3 relay servers. The host heard a direct attempt. No accepted seat. Only loopback was exposed to this runner. In a second browser environment, two public tabs in one profile used campaign PvP, Duel with Fresh and Classic. After a navigation retry and a retargeted UI action, the guest found the code but showed four attempts, four timeouts and 0/3 relay servers. No acceptance. A third public probe used two isolated storage contexts in one Chromium instance on campaign PvP. Both responses matched the same HTML, the code was found and the guest showed seven attempts, six timeouts, zero of three relays and no link at the final reading. Zero of three completed join probes reached acceptance. Codes omitted.

No public shared choice, purchase or settlement was possible. Discovery proves access to the broker. It cannot prove gameplay transport. The samples share environmental restrictions and have no population failure-rate interpretation. Recheck live on different networks and keep direct and fallback evidence separate. Escalate as a transport incident if reproduced on viable networks with the path and failing stage recorded.

**T1-L2 · Physical and account limitations.** No physical phones, real provider conflict tests, iOS app kills, thermal traces or owner sessions were available here. The account stand-in can reject and defer writes. It cannot test the real provider. Device storage, host state and account state are three separate records. See [checklist](BBI-Testing-1-Device-Checklist.md). No battery, hardware frame-rate or subjective responsiveness claim.

## A rendered room

**Assisted browser gameplay.** Served the baseline HTML and Three locally. Held the main animation callback, stepped the game via its test interface, drew WebGL at observations and used touch and keyboard actions. No HP or enemy edits in this trace. Fewer renders affect camera interpolation. A fresh Map Easy opening with the first card projected the second and third destination cards offscreen at rest. At 320, 375 and 390 wide their x starts were 347/409, 406/478 and 422/497 respectively. Rotation also clipped the upper card. On 1280 × 720 the first card started at y −94. Width alone does not solve the camera problem.

W+D took the player from z 5.2 through the center gate to Trap Vault. A touch dash moved z about 9.1 to 7.5 in six steps. Tapped melee, then held L and observed ammo 8 to 4. Enemy activity cut HP from 100 to 68. With the relic left in place, the 150-second objective expired, enemies disappeared, HP fell to 48 and two exits appeared. The red 0s remained beside the next instruction. Exit labels began at x 471 and 555 on a 375-wide screen. See T1-03. Walking, taking damage, a missed objective and recovery to an exit state are separate from winning a room.

**Visual assessment.** The stationary isometric hero and bulky foreground scenery are distinguishable when clear of labels. The small sprites, pad hints and signs share limited screen space. Timing and target selection are harder to judge from a few stepped frames. The shift to Plunge versus a floor arena is substantial. Varying room designs, props and hazards in simulations do not demonstrate that every elevation, sidestep, attack tell, boss silhouette, hitbox or corner is readable at speed. Keep those as moving-device observations. No credit for a future model, animation, prop or floorplan generator.

## Campaign coverage

**Independent graph sample.** Generated 200 seeds (1–200) for each win count 0 through 11 and 57, 2,600 calls. Paired counts reuse seeds. Use only 0, 2, 4, 6, 8 and 10 for the 1,200-map table. For each call use CampaignMap.forGame with runId s followed by the seed. Count base nodes and the CampaignSecrets.plan overlay separately from visits. From start, follow one non-Lounge path. Begin with r = seed × 7919, replace r on each edge with (1664525 × r + 1013904223) modulo 2³² and take floor(r × available count / 2³²) in returned order. A repeat counts a repeated zone on this walk. Overtime marks an eligible clock, without choosing escalation.

| Wins | Assignments / Managers / Directors | Unique opening zone sets | Walks with a repeat | Multi-option departures / all | Utility / Break / Mystery / R&D visits | Clocks on walks |
|---:|---|---:|---:|---:|---|---:|
| 0 | 3 / 2 / 2 | 52 | 33 | 1060 / 2419 | 329 / 208 / 196 / 86 | 76 |
| 2 | 4 / 3 / 2 | 45 | 85 | 1286 / 2919 | 372 / 263 / 219 / 65 | 82 |
| 4 | 5 / 3 / 3 | 45 | 127 | 1504 / 3403 | 417 / 250 / 260 / 76 | 121 |
| 6 | 6 / 4 / 3 | 45 | 181 | 1720 / 3897 | 445 / 287 / 291 / 74 | 128 |
| 8 | 7 / 4 / 4 | 41 | 196 | 1963 / 4419 | 485 / 319 / 338 / 77 | 173 |
| 10 | 8 / 5 / 4 | 46 | 200 | 2210 / 4955 | 506 / 393 / 376 / 80 | 178 |

- 15,113 starts and nonfinal management nodes had three distinct ordinary successors. No opening duplicated a profession. Every first branch had some path to a merchant. A player can still miss every merchant. The sampled routes had 6,600 Assignments, 4,200 Managers, 3,600 Directors and 1,200 Chairmen. No repeated opponent within tier on a sampled path. Mandatory fights resolve separately. A route can converge between mandatory forks.
- 26,126 generated Assignment options broke down into 8,807 three-room, 8,844 four-room and 8,475 five-room stretches. Counts were Trial Halls 3,281, Trap Vault 3,280, Barrage 3,279, Mothlight 3,266, Plunge 3,265, Drum Vaults 3,258, Crawl 3,252 and Crucible 3,245. All 1,200 plans included Lounge, Lost & Found and detour infrastructure. Eligibility and discovery are separate gates. 3,055 Overtime marks, 758 on the sampled walks.
- A separate a-paths rerun with 20 seeds examined 520 configurations, enumerated 788,538 plain paths and 883,062 including secrets, walked 1,560 and tested 2,000 losses. The path sets overlap. All 13 assertions held, including 2–5 lanes, legal destinations, different routes, count obligations including shortcut debt, once-only wins, no skipped pay, no advancement after loss and bracket stability. Enumeration does not exercise physical traversal.
- [Balance](BBI-Testing-1-Balance.md) separates 36 fresh losses, one returning profile, assisted Chairman endings and Classic. Chairman is the current Chief Executive. Founder is a reserved tier. No Founder fight, complete promotion ladder, alternate Director or final narrative judgment is included. Winning a seeded bracket never counts as naturally unlocking the next.

## What happened at services and secrets

All rows below use **simulated gameplay** in this checkout, with fixture access, injected resources or controlled outcomes where needed. They establish behaviors after reaching the setup. No unsolicited player discovery rate is available.

| Situation and suites | Observed consequence | Next player-facing question |
|---|---|---|
| Break Room, Utility Closet, Lost & Found · services, coop-services-online | 40 → 60 HP once. Re-entry did not heal again. Reservation removed stock at held price and refused a second reservation. Reclaim preview and cancel were reversible, confirmed swap used actual declined history, duplicate claim refused, cheap resale basis preserved. Rebuild cancel restored the build. Confirmation respected earned count and value by type, kept HP within max and left currency and dice unchanged. Second rebuild refused. Requirements rechecked for families, Duos and evolutions. | Can a player tell whether a trade removes a trigger before committing? |
| R&D, Executive Lounge · rnd-lounge, coop-services-online | Lab bench had its own stop. Eligibility sweep checked 6,380 sacrifice, 21,796 conversion, 1,378 refine, 3,711 experiment and 14,075 mutation offers against rank, family and trigger requirements. Lounge preview preceded its one privilege. No restructuring off-map. A proposed shared change remained unapplied pending approval. | Are the return route and party consequence clear? |
| Mystery and persistent debt · mystery, map-debt | Leaving preserved the encounter and counted it once. A held slot could not be swapped or reclaimed. Timely Utility delivery restored Whetted to its slot and settled +30 once. | Can a player find the delivery condition later? |
| Clocks, Wagers, Reviews · risk | Vault Lockdown clock 120s. Deadline incompatible with that setup. Fresh profile lacked combined risks, discovery unlocked them. Shared ordinary versus Overtime tie resolved once without charging either wallet. Three bespoke Review targets, 14 others uncovered by bespoke content. | Does the reward justify the timer and is the distinction from a normal room obvious? |
| Environmental puzzles and Crossroads · secrets | Dark lamp proximity opened a connection. Glint added Lost & Found without removing normal exits. Timed lift sequence after permission skipped an Assignment with no unearned payout. Learned dials replaced a future destination. Director memo limited per run. Rescue unlocked HR, variants cycled. | Visual cues are subtle, especially where the three dial signs overlap. Try observing an unprompted revisit before adding tutorial text. |
| Employees, recurring encounters, mimics, secret bosses · personnel, coop-services-online | Shadow clue before reveal, post-clear approach, mischievous theft and recovery, repeat hostile encounter. Hidden elevator Manager added no ordinary progression credit. Guest encounter reward and shared records exercised. | Does the player connect the clue and later appearance? |
| File, accomplishments and Corporate Conspiracy · personnel | Desk and pause returned to correct source. Blank totals excluded hidden entries, partial clue text was redacted, completion fixture showed the conclusion and earned list. Exclusive Charm and Power remain pending content. | Check for leakage in other UI and whether returning players can find the next clue. No natural completion claimed. |

## Combat, builds and a second start

**Assisted browser, independent character and restart probe.** Replaced rendering with a no-op, preserved the DOM, used real button taps and stepped time. Changed the default head to Plume from Character and confirmed the selected Plume after reload. With Level 2, first card and forward movement, stopped defending in two separate fights. Crucible ended at displayed 0:32, four kills, five hits taken, score 120 and zero shards. Barrage ended at 0:29 with score 0. Both showed Knocked out. Again restored 90 HP, time zero and an opening pick at the hub each time. No scripted damage or HP reset during a fight. These isolates have no bearing on natural survival rates.

**Simulated gameplay and independent unit runs.**

- The stops suite traversed three-, four- and five-room setups and compared the standalone Manager and Director entry against a fresh load for each profession. Seventeen short fight windows including Chairman. Crawl Director charged and stunned, Crucible Director changed through coat and wind-up, Trial Halls Director generated nine recorded tells. No generic tell event was recorded for several others. Drum windows reported zero ordinary displacement and damage. Generic movement and tell counters cannot establish rhythm-specific input or animation quality. Forced resolutions after short samples do not establish a kill. Progress increased to Chairman with half and full heat increments. Repeat end reports paid once.
- Individual rival hits showed protection on an immediate second hit, defender-specific Plating, Splash with Chill slowing, Flash Freeze holding, Live Rounds shock ticks, burn wearing off, and marking increasing subsequent damage. Nine rival paths reached a hero. The 119-item sweep (28 powers, 12 Duos, 51 charms, eight Inspirations and 20 Masteries) establishes execution safety. The separate 53 activation checks, combat recovery fixtures and 18 legal recipe paths test selected benefits, including pack behavior and Low Tide's invulnerability limit. See [Balance](BBI-Testing-1-Balance.md) for acquisition timing. No complete pairwise interaction, PvP tier list or human aim/latency rating.
- a-natural used ordinary reward draws with scripted routes and combat resolution. 72/72 short paths had a Bounty opportunity. A separate 72 included 19 all-merchant skips and 18 shops after Drum, 17 following standalone bosses. Of 108 boss prizes, 102 saw an existing Duo and 73 showed Twin Lessons. On taking it both levels and 10 gold arrived. Managers did not present that prize. The 48 offer walks are separate. Initial 12-seed process timed out in the last group. Retried 07.93 alone at four seeds, 473 hands, zero duplicate within hand, maxed Power, equipped Charm or blank offer. Natural exhaustion absent. Forced exhaustion paid eight gold and showed no hand.
- A 64-setup deadline probe and the rendered Vault observation cover live clock cases and one actual resolution. Do not generalize this to every final frame or every objective. Attack responsiveness, fine collision edges and the ability to predict damage under crowding need a player test.

## Progression, settlement and recovery

| Test and type | What was observed | Boundary |
|---|---|---|
| Workshop · fixture and browser-backed checks | 86/86 on rerun. Same boss paid 30, 20, 20. Three distinct bosses unlocked refund. Refunding Lucky Start cleared the pick. Discovery retained a blueprint but removed its benefit until repurchased. Second Draw used the saved free roll first. Wider Choice deferred a fourth-card benefit when already full. | Seeded resources and gates. See the continuing account and prices in Balance. |
| Solo and compatible saves · simulated and public | Solo Map retained a checkpoint. Classic had none. A stale checkpoint for an already counted end was refused. Older saves loaded with compatible discovery defaults. Public Pause and Resume returned to the hub. | No co-op room reconstruction promised. |
| Interruptions · simulated | a-interrupt 11/11. Failed confirmation left no partial save. Recovery yielded +5 host and +21 fresh guest, saved balances 105 and 21. Repeated flushes did not pay again. Separate co-op Workshop fixture gave 25 combat to each, zero versus 26 bonus and final 125 versus 51. PvP replays left wins and Workshop funds alone. | Account API simulated, distinct starting profiles. |
| Account and device faults · simulated | Recovery process reached A–F and H–J output before timeout. Refused writes, deferred account saves, stale waiting lists, replayed endings, previously closed runs and invalid resumes covered. Separate G rerun passed at steps 6–14 with write 1, 2 or 3 refused. Lifecycle sweep cleared crash points at nine writes plus pre-write and each refusal in A/B before cutoff. | Separate sections, no complete uninterrupted lifecycle claim. |
| Long ledger · independent unit probe | Alternate win and loss in CampaignMap.recordEnd for campaign-1 through campaign-11050. JSON round-trip and replay campaign-1 at counts 1, 64, 500, 1,000, 10,000, 11,050. Rejected at all six. Character lengths 61, 1,504, 5,503, 10,005, 91,071, 100,584. Last record held 64 recent entries and 99,450 characters of older membership data. | No whole-profile size, quota, account longevity or safe eviction inference. |
| Audit controls · independent reruns | 163/163 module assertions, audit3-final 74/74, audit3-defects 46/46, sample-controls 43/43, coop-sampler 8/8, invasions 66/66. | Controls for the test apparatus and specific historical failure paths. They earn no natural gameplay credit. |

## Multiplayer and the campaign test

**Route matters.** A fresh solo game uses Map. A new room without a saved preference uses Classic. Room settings carry into co-op and competitive campaign modes that support Map. PvPvE, Possession and Arena have their own route rules. Quick Arena and campaign PvP have distinct entry paths. A separate Duel simulation ran over three minutes without being forced into the old wave battle. The evidence below includes career room logic, service choices, separate runs and hero-specific consequences. No inference that every mode plays a branching Map or that a human group can finish a whole run online.

**Independent simulated clients.** Built five extra runs using the mw-lab helpers, seed 1017 and a 60 ms link with 12 ms jitter and 2% loss. Chose each opening hand. For separate campaigns scheduled hubGo on a future step, choosing by run index modulo available doors. For shared starts applied moveY = −1 for 4.2 seconds. Compared seats and route state after movement. Each experiment had zero reported desync, drops and page errors at observation.

| Players | Configured mode | Observed state |
|---|---|---|
| 3 | Three-way | Runs at nodes 0, 1 and 2. Two hubs and one Mothlight room. |
| 4 | FFA | Four distinct run states at nodes 0, 1, 2 and 0. Two hubs and two Mothlight rooms. Equal node numbers alone cannot establish ownership. |
| 3 | Co-op | All three in Trap Vault at node 1. |
| 4 | Co-op | All four in Drum Vaults at node 1. |
| 4 | PvPvE | All four rivals in Mothlight, no Map node. |

**Additional simulations.** group-online 21 checks, door-votes-online 19, coop-services-online 25, coop-rejoin 31. Four-player Teams included a 20-gold pass purchase by P3 and a 12-second interruption. Shared Teams allowed P3 to continue after P1 fell. Co-op Break Room choices were individual. A disconnected guest's R&D operation changed that guest once. A returning PvPvE voter completed a 2–1 decision once. A departure mid-vote did not stall the remaining pair. Mixed progression, shared eligibility, personal reward history and use of the lead's upgrades must be distinguished.

- Balanced stopped at one rank. Unrestricted reached six, Base kits suppressed ranks and Earn on Hit ended at six per hero. Workshop off affected the host too. One player's Second Wind did not consume another's. During a checkpoint, an invasion was refused without spending the ticket. Fighting temporarily restored full health. After the round a winner went home at 37 HP with a pick and the other side received no pick. Reaching the same cleared zone did not repeat it.
- Result-sync exercised host win, guest win and simultaneous draw. Invasion fixtures exercised Visitor Pass, Bounty Notice, Eviction Order, Overtime Contract, hostile and friendly interactions, rescuer return, boss restrictions and refusals. Duel-transfer 11/11 checked carried burn, shock and HP before and after retreat, including replay of late inputs. The 40-check allegiance probe deliberately put visitors next to enemies for five seconds. Two strict no-hit assertions failed. In Barrage with Overtime, HP fell 34. In Vault with Visitor Pass, HP fell 39. Both had zero of ten enemy target selections. See D09 for targeting versus stray damage. No design answer presumed.

**Assisted Chromium over an isolated relay.** The stock local PeerJS pair timed out waiting for the second seat. In a scratch harness only, routed signaling locally and the game's relay list to a single local MQTT broker via WebSockets. Used separate Chromium processes and storage, substituted a no-op renderer for heavy runs and sampled game state. Later runs omitted diagnostic screenshots. Scripted steps, profile changes, pilots, positioning, healing and forced deaths are test aids. The WebRTC delay and loss shim does not perturb this MQTT transport. No simulated WAN, direct WebRTC, fallback failover, public or rendering credit is assigned to this lane.

- Co-op joined by code, reached campaign Crossroads and agreed at three sampled windows with input checks and a later reread. 8/10 checks. The aided pilot remained in room 1 with the same Inspiration on both sides, gold 4 → 6. Failed transition and build-difference goals. A bounded trace cannot distinguish an ineffective pilot from a stall.
- Two browsers, seeded guest shop. First sampling attempt missed the guest record. Later both saw 300 → 280 for Whetted, duplicate unchanged, → 265 on reroll, stale stock unchanged, → 245 with a second charm over guest refresh. Replaying the pre-refresh commands left both at 245. Earlier missing evidence remains a failed sample.
- Three-browser PvPvE. Scripted Barrage and lead knockout. Surviving heroes moved 13 and 15 units, retained wallets and builds, took one voted door after assisted room clearance and agreed on P2. Host Again returned all three. Eight affirmative observations. Combined job timed out in the following four-client section.
- Retried 17.18 alone with four independent Chromium processes, FFA seed 1801 and a 180-second pilot interval. All seven settled samples agreed across all four clients. At the last sample the four worlds were in room 3 with 37, 29, 33 and 24 gold. Each held its own hero. No drops, desync or page error reported. Three assertions passed. Pilots requested different routes and health below 60% was replenished every two seconds. No inference of four distinct professions, continuous equality or device performance.
- Three-browser Arena. Scripted simultaneous champion deaths opened the center and gave one set of three choices to P3. Position 0.06 outside the edge earned none, just inside earned the pick. P1 and P3 went out at steps 2376 and 2378. All three agreed on P2 and displayed seat-appropriate results. Seven checks. No human timing or controller precision inferred.
- Three-browser Possession. P1 began as hero. Forced two bullets on the same step. P1 and P2 recorded P3 as hero by blow. Third client sample null, so the all-client assertion failed. P3's own old shot later passed the hero by turn on all three. Three of four checks in this attempt. A retry scheduled capture 160 rather than 40 frames ahead. All three now recorded P3 receiving the role for the first hit, and the self-hit exclusion still held. Four of four on retry.
- Two Duel campaigns, host roles reversed. The first pair simulated Barrage and Mothlight concurrently, including the 30-second survival goal. Room rules, camera mode and foe families matched the solo control. Both pairs agreed on their winner. In the second, the players returned to the lobby and entered another Duel. The job overran after the rematch launch. The WebRTC lag label does not apply to the MQTT connection. One control assertion failed. The Duel sample measured 3.41 units/s over 0.68 game seconds versus 3.86 over 0.87 solo. The speed difference was inside the 12% allowance relative to solo speed. The shot proxy returned false versus true. See the diagnostic below.
- Three-way invasions, eight checks. Gave P2 and P3 a Visitor Pass each. Both entered P1's Mothlight room by clicking. With visitors assisted by periodic heals, P1 fell to their attacks. Both returned to their own runs having spent one pass apiece. In a separate forced same-step retreat and knockout P2 was out on all three, with no live copy at home. Simultaneous P1 and P3 knockouts then produced three draws.
- Repeated the guest shop with more lead time for collecting a common frame. The missing opening record was present on both sides, with four regular and two bonus listings, and all nine checks passed. The original miss was not a pair of different inventories.
- Repeated 16.34 in Chromium on four seeded Personnel File profiles including competitive and co-op accomplishments. Sixteen checks passed across badges, counts, labels and search. A blank-tab screenshot timed out. DOM assertions do not prove legibility.

- Guest exclusion 02.43. A co-op guest opened a normal store. A half-health invader standing at a foreign shop got neither stock nor healing. After both campaigns were forced to their final confrontation neither player got that benefit at the stall. Both pages agreed.

- Unequal-profile co-op. Initial attempt timed out awaiting confirmed frame 142. Increased collection lead and confirmation wait for the repeat. All 18 checks passed. Both heroes inherited 120 HP. A scripted room and Keeper victory gave the host 5 + 20 and the guest 21 + 30, consistent with their different histories. The guest refreshed and rejoined. After assisted termination and both reloading, balances were 125 and 51. No duplicate, leaked ranks or change to the guest's solo checkpoint. Swapping ownership of Lucky Start with Second Draw showed that gameplay used the host's starting selection while the guest retained a personal save. This does not settle D01 or D16.
- Quick Arena is separate. A stock online rerun first lacked a browser path, then websocket-stream. With a local ws adapter and no rendering, four contexts reached running state, but at least one room's relay flag was false when the test expected true. A separate relay-disabled run timed out waiting for a guest roster. No path credit. Co-op bot controls included a lone host plus three bots and a friend seeing matching bot positions at 11 seconds. The older competitive bot-filled match tests exercise a separate engine. Their wins do not establish campaign bot fill.

### Shot diagnostic and targeted combat control

The generic shot count in tests/rt/b-duel.cjs misses Barrage projectiles. After a shot and a partial reload the ammo delta can also have the wrong sign. On three independent starts using a temporary net-lab page, held the animation callback, selected the first Inspiration and launched a three-room Barrage stretch. Waited out the Wager and count-in. With 24 shoot steps, then release until automatic reload, the clip fell from 8 to 5. At the start of reload wait 35 steps then shoot for 24 steps. The clip ended at 7. Generic projectile count stayed at zero. Barrage's own counter advanced 3 → 4 and a player bullet was in flight in all three. This establishes T1-06 in isolation. The original failed Duel sample cannot be retrospectively scored as a successful shot.

A repeat browser comparison recorded the host's real shot count moving 7 → 8 and solo 0 → 5. Both fired in this attempt. The combined assertion still failed on motion, 4.46 units/s over 0.53 game seconds versus 1.63 over 0.82. Starting positions and sampled windows differed. No matched collision, wind-up or confirmed input interval. Keep control speed open until the matching test in T1-06.

After the 119-piece effect comparison exceeded its time budget, the targeted rival-effects rerun used adren, steam, snuff, overheat, ignition, whet, prism, tag and stout. Zero baseline drift across nine. The [balance note](BBI-Testing-1-Balance.md) explains why an attack-only comparison missed Stout. Separate recovery-combat controls checked Ground Wire attribution on rivals, separate simultaneous dash owners and per-hero trails across top-down and platforming views.

## Runtime handoff crosswalk

The 57 rows carried by [Audit 3 closure](BBI-Audit-3-Closure.md) are grouped below. This is an evidence index. It does not edit the historical implementation verdicts. Rows 02.24 and 07.113 are already closed and treated as controls. See the rerun notes for incomplete samples.

| ID | Evidence earned in this round | Still needed for sign-off |
|---|---|---|
| 01.14–16 | Reversed Duel pairs, non-Crawl room comparison, two results and a lobby rematch | Confirm shot fidelity and repeat on real impaired links |
| 02.36, 02.39, 02.41 | Transfer and ticket controls, interrupted settlement simulations | Browser boss death during transfer, concurrent pickup replay and a measured link cut during a visit |
| 02.37–38 | Browser pair of visitors and three-way forced timing outcomes above | Normal funded visits with natural combat |
| 02.40 | 32 ticket placements plus controls, 38/40 assertions | Decide D09, then retest both projectile cases |
| 02.43 | Eligibility and refusal fixtures, browser attempt below | Final, visitor and resident control on a live campaign |
| 03.21–23 | Survivor browser run, profile persistence and rejoin fixtures | Independent device saves and payout after a complete shared win |
| 04.24–25, 04.28 | Three-client center, simultaneous outcomes and Possession records | Natural credit and visual timing on devices |
| 05.10, 05.12, 05.14, 05.16, 05.18, 05.20, 05.22, 05.24 | Standalone continuity simulations across eight zones | Continuous rendered transitions, weapon input and payout for all sixteen fights |
| 05.27–28, 05.33 | Rotated browser, observed signs and Vault, simulated movement, boss logic and paths | Physical visibility at speed, backtracking, elevation and exit reach across seeds |
| 07.44–46 | Mock account conflict and interrupt, repeated guest tests | Provider conflict, force-close and storage pressure on real hardware |
| 07.58–60 | Bounty, merchant skips, post-Drum and Twin Lessons evidence above | Reach without forced wins |
| 07.92–93, 07.99 | Status carry, 473 hands, forced exhaustion, 64 clock setups | Combined simultaneous effects through rollback, organic exhaustion and all last frames |
| 07.114 | Saved picks, free reroll and swapped ownership in two browsers | Natural guest starting choices, refund and rejoin |
| 08.07 | Three simulated voters including a rejoining deciding seat | Physical interruption while a vote remains pending |
| 09.08, 18.16 | Public code discovery and two unsuccessful acceptance paths | Public acceptance and a shared decision |
| 09.09–12 | Timed simulations, HP deltas, offer and shard ledger | Human times and causes of damage, include menu time |
| 16.34 | Seeded blank, partial, full and multiplayer profile checks | Spot check newly earned records in a live profile |
| 17.04, 17.06 | Paired purchase, replay, personal balance and account stand-ins | Live payer, both inventories, return and settlement |
| 17.08, 17.10–11 | Risk vote, encounters, host progression and restructuring | Unequal profiles voting on a paid risk, compare both unlocks |
| 17.15–18 | Public attempts, isolated relay, simulated link impairment and concurrent routes | Public direct and relay, measured outage, sustained synchronization and four-device load |
| 17.22–24 | Services and back paths, emulated rotation, touch and camera | Physical co-op service return, focus recovery, touch precision and performance |

## T1-L3 · Runner limits, retries and reproduction

Used Node 24, jsdom 26.1, Three r128, PeerJS 1.5.5, Playwright 1.49.1 and Chromium 131. Reproduction starts from the pinned checkout above. Provide dependencies and CHROMIUM_PATH outside the tree. Tests with storage faults use disposable profiles. Temporary harnesses and logs stayed outside the checkout. No raw connection codes, account keys or test-only game build are in this report.

**Controls and timeouts.** A batch of 63 named test scripts used three workers with a ten-minute per-process limit. A process can pass many checks before timing out. First-attempt exits are listed below. This is an execution log, separate from the gameplay matrix. Count a process exit only for the statement it actually tests.

- **Completed with exit 0 (54)** — arena, audit3-defects, audit3-final, authority, batch4, battle-equiv, charm-balance, coop-bots, coop-charms, coop-duos, coop-rejoin, coop-sampler, coop-services, coop-services-online, coop-workshop, door-votes-online, duel-fallback, duel-transfer, durable-rewards, economy-p1, group-modes, group-online, invasions, join-diag, map, map-debt, map-progression, mystery, node-content, online-bots, persistence, personnel, piece-activation, possession, profile-merge, pvp-credit, pvp-settings, reconnect, recovery-combat, result-sync, risk, rival-hits, rival-paths, rival-sweep, rnd-limits, rnd-lounge, route-modes, run-resume, sample-controls, secrets, service-counts, services, solo-smoke, stops.
- **Launch failed before a usable browser (4)** — duos, online, progression, workshop.
- **Reached the runner time limit (5)** — duel, lifecycle-sweep, recovery-sweep, rival-effects, validation-defects.

- progression, workshop and duos succeeded after setting the browser executable. The online fallback attempts are recorded with Quick Arena. The Duel simulation reached the HP comparison at step 11,420, with 100 versus 100, before timeout. A separate transfer test and the browser Duel observations cover only their own cases. The other long jobs are accounted for above and below.
- The first rendered fallback probe timed out on navigation. Retry with the CDN blocked loaded local Three 128 and showed the title. Two rendered save-guard attempts got through refused writes, retry and reload, then timed out trying to scroll the visible Save now button into view, recording zero clicks, followed by a navigation timeout. With drawing disabled and actual click, prompt and save checks retained, the six assertions passed. No unassisted provider claim.
- Two rendered audit3-browser attempts missed the 1.2-second valid Resume trial click and did not finish cleanly, including a navigation timeout and a runner cutoff. The no-drawing variant went 5/7. Both Resume controls had positive size and passed hit testing, but the actionability trial timed out. Allowing 25 seconds only for a visible trial yielded 7/7, including a real Resume click on phone and desktop. This does not establish acceptable time to interaction. The public resumed run is a separate observation. A final rendered repeat with fewer competing jobs passed the two phone visibility and resume cases before its 110-second limit. A separate 110-second rendered save-guard repeat again passed the three Z2 checks but timed out stabilizing the button before any Save now click. Retest the visible action on a normally accelerated browser before signing off.
- A 950-second lifecycle follow-up selecting D–G timed out after the reference playthrough. It did not establish the high-backlog crash boundaries, migrations or all retention cases. The independent 11,050-end probe is narrower. The first validation-defects job reached all four Z1 seats plus the 72-case refusal sweep before timeout. A 520-second retry passed eight assertions across stacked failures, d6fdd2b guest-list migration, idle recovery and serialized account writes before timeout. The Z4 full-save 10,001-run measurement did not finish.
- The original combined Survivor job stopped before finishing load. A dedicated b-survivor load run completed. The separate b-duel diagnostic intentionally stopped after the solo comparison, with the failed motion assertion retained. Original co-op timing, guest inventory, role handover and Duel misses remain reported even when a retry succeeded. Checkpoints of recorded agreement cannot exclude drift between samples. The isolated relay has no public reachability implications.
- Historical pass totals, network claims, art approvals and prior completion rates have no Testing 1 credit unless explicitly rerun. No full affordable build on a live account, unassisted clear, cache migration across hardware, minute-by-minute physical timing or long public rematch series was observed.

### Repeatable probes

Run the named suites with Node from the checkout. These commands cover a representative reproducible core. Keep the two disabled-render browser variants and local broker results separate from the stock tests. The original browser lab expects a working direct path. In the isolated relay variant, replace its disabled relay list in memory with one loopback WebSocket MQTT endpoint, supply a local broker and MQTT client and keep separate storage per browser. Never publish those substitutions.

```sh
node --test *.test.cjs
node tests/rt/a-paths.cjs index.html 20
node tests/rt/a-allegiance.cjs /tmp/t1-allegiance.json
node tests/rt/a-interrupt.cjs index.html /tmp/t1-interrupt.json
node tests/rt/a-deadlines.cjs index.html /tmp/t1-deadlines.json
node tests/rt/a-natural.cjs index.html 12 /tmp/t1-offers.json
ONLY=07.93 node tests/rt/a-natural.cjs index.html 4 /tmp/t1-exhaustion.json
node tests/stops.cjs
node tests/rival-effects.cjs --only=adren,steam,snuff,overheat,ignition,whet,prism,tag,stout
node tests/coop-services-online.cjs
node tests/door-votes-online.cjs
node tests/coop-rejoin.cjs
node tests/duel-transfer.cjs
node tests/save-guard-browser.cjs
node tests/audit3-browser.cjs
node tests/rt/b-profiles.cjs /tmp/t1-profiles 50fc866
node tests/rt/b-survivor.cjs /tmp/t1-load 50fc866 load
node tests/rt/b-invasion.cjs /tmp/t1-visitors 50fc866 three
```

For the [trial ledger](BBI-Testing-1-Balance.md#trial-ledger) use a temporary copy of tests/metrics.cjs. Supply three seeds per Map bracket and Classic using the game's forGame generator at the stated win counts. Record each showPick time and card IDs, ending active IDs, Charms and wallet alongside the usual HP deltas. Set game RNG streams after newRun to the 32-bit product of the seed and 2654435761. Use the existing pilot, boss-first or random unlocked doors, immediate choices and 60 steps per game second. The ceiling cohort sets each Workshop line to its maximum before starting. For the 12-seed loss cohorts change only the level and run limit policy, remove automatic healing and stop instead of forcing a fight. For the returning profile retain the Workshop record, buy Old Purse once and record the prices that can actually be paid after each start. Initial random draws can still vary. Treat the trial ledger as observed samples, not exact expected values.
