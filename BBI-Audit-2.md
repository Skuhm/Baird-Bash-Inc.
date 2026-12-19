# BBI Audit 2 · Implementation review

**Hold Testing 1.** Audited [main at ef003e58c6f4aaa122b40148fd1dda86f748cd7b](https://github.com/Skuhm/Baird-Bash-Inc./commit/ef003e58c6f4aaa122b40148fd1dda86f748cd7b). Read-only inspection of source, public artifact and test code on December 18, 2026 Pacific time. No game execution or gameplay testing. Findings stop at this revision. Work in other sessions, local edits and later commits are outside this snapshot.

[Repair queue](BBI-Audit-2-Remediation.md) · [Testing 1 handoff](BBI-Testing-1-Handoff.md)

## What the player can reach

1. **Duel now starts two campaigns.** Friends → PvP campaign → room → rbHostBegin → rbBegin → mwBuild → newRun. Each world gets an independent snapshot. In contrast, Arena → startMatch → Battle.create → begin still starts the quick simulation. The old Duel option is disabled. Audit 1’s blanket conclusion is obsolete. Rival attacks still bypass the full enemy-hit pipeline.
2. **Group modes now reach the campaign.** The current menu exposes Co-op, Duel, 3-way, FFA, Teams and PvPvE. Its text still implies fully independent runs even for shared play. The similarly named quick choices use a separate 20-gold ledger, waves and perks. No online Possession entry exists. The local crown sandbox cannot satisfy it.
3. **The new map is opt-in solo.** With clean storage the default runs through crossDoors. `?route=map` persists a preference, so a returning reviewer can see a different campaign from a new player. `?route=classic` selects the older route. All shared modes are excluded. Each generated management row still has a single opponent.
4. **Wallets are now personal.** The initial f4e5206 snapshot gated group modes and shared gold. During review ef003e5 removed that gate, added per-seat wallets, guest ticket buying and survivor movement. The revised source and public bytes were rechecked. Recovery purchases still apply across rival seats. Shared tickets can move before acceptance. Check those paths before expanding multiplayer.
5. **Permanent progression is substantially wired.** The 31 rank prices total 19,000 shards. Workshop refunds are real. They cannot substitute for historical run respec. The profile persists earnings but lacks a resumable campaign transaction.
6. **The expansion is largely absent at this revision.** Six graph kinds including Start. No player path through the new services, risk systems, secret routing, dossier or investigation. Treat this as outstanding work. No inference about who is currently writing it.

## Deployment identity and scope

| Check | Observation |
|---|---|
| Source | GitHub main resolved through the connector. All extracted blobs verified against the recursive tree by Git object hash. |
| [Public game](https://skuhm.github.io/Baird-Bash-Inc./) | GET of the root returned the same 1,863,686 bytes as index.html. Network build 3 at line 737. SHA-256 `3d78d3c3e9e7776407992c2f476508dd12d9513c2b267dd28a238240aa593a6e`. |
| What that proves | All inline code described below was served, including disabled, opt-in and legacy paths. The HTML alone cannot identify a unique commit if only tests or docs changed. No public client, device, signaling, CDN availability or room outcome verified. |
| Assets | Inline procedural geometry and poses, SVG map and DOM menus. Three.js r128 from cdnjs at 995. PeerJS 1.5.5 and MQTT 5.17.0 dynamically loaded at 23699–23708. No separate production game bundle. Screen recording and test pilots are not runtime assets. No playable asset bindings found for missing P3 content. |
| Duplicated rules | The CampaignMap and ArenaRules bodies match campaign-map.js and arena-rules.js. Inline InvasionRules permits three FFA seats where invasion-rules.js line 14 does not. Active campaign travel uses mwCmd and mwArrive. Independent module tests cannot certify that path. |

## Source decisions

- BBI-Claude-Tasks.md lines 9–72 governs the first nine tasks. MULTIPLAYER.md lines 3–47 and 64–80 supersede quick-mode descriptions in ONLINE-PVP.md, NETWORK.md and older PVP.md. BBI-PvP-Deployment-Audit.md lines 6–68 supplies historical failure cases. Retain local play and invitation codes. No matchmaking requirement.
- BBI-Campaign-Handoff.md and BBI-World-Map-Plan.md replace DESIGN.md’s earlier fixed route. Planning 1 and 2 decision excerpts support permanent cumulative categories, locked refunds, guest-backed ties, independent zone mechanics and six exact brackets. Planning 3 supersedes universal boss convergence, the earlier hold on Mystery and the old 18-event roster. Managers branch, Directors can merge, Chief converges. No cross-zone effects except deliberate hybrids.
- WORKSHOP.md §§1–3, 5–6 overrides the old 241-price proposal. Original receipts remain relevant. DESIGN.md’s 39 random Charms and WORKSHOP.md’s six Duos predate the expanded catalog. BBI-Charm-Progression.md and BBI-Duo-Design.md distinguish experiments from adopted mechanics. BBI-Duo-Routes.json explicitly describes fixtures. Keep current five starting slots. Do not apply another 10×.
- Planning 3 and Audit 1 were cross-checked against available project excerpts and handoffs. Conversation retrieval was selective, not a full transcript export. The repository lacked **BBI-Claude-Tasks-10-18.md** and **BBI-Planning-3-Handoff.md**. Read the saved copies, including the earlier BBI-Planning-3.md transition note. Do not assume another agent has those files. Requirements are reproduced as checks below. Task 18’s BBI-Planning-3-Audit.md was absent and outside the requested implementation scope.
- P3 handoff line ranges by task are 7–14, 16–20, 22–25, 27–30, 32–36, 38–42, 44–49 and 51–54. The current instruction moves gameplay proof to Testing 1. Unapproved examples, Phase 4.5 distribution, Phase 5 balance and Phase 7 endgame do not count as failures. Look 4 art and generator replacement are separate. Existing animation integration remains in scope.

| Saved source absent from Git | SHA-256 |
|---|---|
| BBI-Claude-Tasks-10-18.md | `fd16b5ac536a19b2d7ed068548e4f1139d63dc1b4847f7bd78e122256df81bf8` |
| BBI-Planning-3-Handoff.md | `70ccb511f640df164231ecf1b0ef3c03b05e6f8f3805eef183570fd2968e1299` |
| BBI-Planning-3.md | `e3a1c6386e30c866224f20b593fe00437bb2a854aa6d0a4336723a68789c0ee1` |

## How to read the percentages

Each numbered check has one classification. Strict credit equals green checks divided by all checks except white, including runtime unknowns in the denominator with zero credit. No fraction for partial or gated work. Row counts reflect decomposition, not engineering effort, quality or observed play success. Task 9 mostly measures evidence, so its percentage is not a gameplay pass rate. Repeated requirements have different scopes, such as the existence of a generator versus its default entry. Catalog traces below expand existing checks without additional weight.

| Status | Meaning |
|---|---|
| ✅ IMPLEMENTED AND INTEGRATED | Reachable caller and effect in the stated scope, established statically |
| 🟡 PARTIALLY IMPLEMENTED | Some required behavior or ownership missing |
| 🟠 IMPLEMENTED BUT DISCONNECTED | No normal path, including developer opt-ins, or wrong simulation |
| 🔴 MISSING | No implementation chain found at the cited integration boundary |
| 🟣 INCORRECT IMPLEMENTATION | Active logic contradicts the contract |
| ⚪ INTENTIONALLY DEFERRED | Open, superseded or outside authorized design |
| 🔵 REQUIRES RUNTIME VERIFICATION | Static evidence cannot decide the outcome |

## By task

| Scope | ✅ | 🟡 | 🟠 | 🔴 | 🟣 | ⚪ | 🔵 | Credit | Strict |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 · Real campaign Duel | 12 | 0 | 0 | 0 | 1 | 0 | 3 | 12/16 | 75.0% |
| 2 · Invasions | 31 | 2 | 0 | 0 | 4 | 0 | 7 | 31/44 | 70.5% |
| 3 · Co-op and competitive modes | 20 | 6 | 3 | 7 | 1 | 2 | 3 | 20/40 | 50.0% |
| 4 · Possession and Arena | 9 | 0 | 0 | 8 | 5 | 1 | 2 | 9/24 | 37.5% |
| 5 · Encounters | 13 | 0 | 5 | 0 | 0 | 0 | 10 | 13/28 | 46.4% |
| 6 · Branching map | 3 | 3 | 16 | 0 | 0 | 0 | 1 | 3/23 | 13.0% |
| 7 · Progression and builds | 92 | 7 | 0 | 0 | 0 | 3 | 12 | 92/111 | 82.9% |
| 8 · Votes | 0 | 0 | 0 | 5 | 2 | 1 | 0 | 0/7 | 0.0% |
| 9 · Integrated proof | 1 | 0 | 0 | 0 | 0 | 0 | 12 | 1/13 | 7.7% |
| 10 · World and routing | 5 | 0 | 4 | 15 | 5 | 5 | 0 | 5/29 | 17.2% |
| 11 · Services and history | 6 | 2 | 0 | 33 | 0 | 0 | 0 | 6/41 | 14.6% |
| 12 · R&D and Lounge | 0 | 0 | 0 | 25 | 0 | 4 | 0 | 0/25 | 0.0% |
| 13 · Mystery | 0 | 0 | 0 | 27 | 0 | 0 | 0 | 0/27 | 0.0% |
| 14 · Optional difficulty | 0 | 0 | 0 | 22 | 0 | 0 | 0 | 0/22 | 0.0% |
| 15 · Discovery and Crossroads | 2 | 0 | 0 | 31 | 0 | 2 | 0 | 2/33 | 6.1% |
| 16 · Encounters and records | 1 | 7 | 0 | 48 | 0 | 3 | 0 | 1/56 | 1.8% |
| 17 · Integration and recovery | 6 | 3 | 0 | 9 | 0 | 0 | 6 | 6/24 | 25.0% |
| **All** | 201 | 30 | 28 | 230 | 18 | 21 | 56 | 201/563 | 35.7% |

## By subsystem

| Scope | ✅ | 🟡 | 🟠 | 🔴 | 🟣 | ⚪ | 🔵 | Credit | Strict |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Campaign PvP | 12 | 0 | 0 | 0 | 1 | 0 | 3 | 12/16 | 75.0% |
| Invasions | 31 | 2 | 0 | 0 | 4 | 0 | 7 | 31/44 | 70.5% |
| Shared play | 17 | 2 | 0 | 0 | 1 | 0 | 3 | 17/23 | 73.9% |
| Host rules | 3 | 4 | 3 | 7 | 0 | 2 | 0 | 3/17 | 17.6% |
| Possession | 0 | 0 | 0 | 8 | 0 | 1 | 0 | 0/8 | 0.0% |
| Arena | 9 | 0 | 0 | 0 | 5 | 0 | 2 | 9/16 | 56.2% |
| Encounters | 13 | 0 | 5 | 0 | 0 | 0 | 10 | 13/28 | 46.4% |
| Route graph | 3 | 3 | 16 | 0 | 0 | 0 | 1 | 3/23 | 13.0% |
| Workshop | 40 | 3 | 0 | 0 | 0 | 0 | 3 | 40/46 | 87.0% |
| Discovery benefits | 17 | 0 | 0 | 0 | 0 | 0 | 5 | 17/22 | 77.3% |
| Builds | 34 | 3 | 0 | 0 | 0 | 3 | 3 | 34/40 | 85.0% |
| Settlement | 1 | 1 | 0 | 0 | 0 | 0 | 1 | 1/3 | 33.3% |
| Navigation | 0 | 0 | 0 | 5 | 2 | 1 | 0 | 0/7 | 0.0% |
| Verification | 1 | 0 | 0 | 0 | 0 | 0 | 12 | 1/13 | 7.7% |
| World | 5 | 0 | 0 | 12 | 0 | 4 | 0 | 5/17 | 29.4% |
| Hybrid routing | 0 | 0 | 4 | 3 | 5 | 1 | 0 | 0/12 | 0.0% |
| Break Room | 0 | 0 | 0 | 11 | 0 | 0 | 0 | 0/11 | 0.0% |
| Utility Closet | 6 | 1 | 0 | 6 | 0 | 0 | 0 | 6/13 | 46.2% |
| Respec | 0 | 1 | 0 | 16 | 0 | 0 | 0 | 0/17 | 0.0% |
| R&D | 0 | 0 | 0 | 14 | 0 | 3 | 0 | 0/14 | 0.0% |
| Lounge | 0 | 0 | 0 | 11 | 0 | 1 | 0 | 0/11 | 0.0% |
| Mystery | 0 | 0 | 0 | 27 | 0 | 0 | 0 | 0/27 | 0.0% |
| Escalation | 0 | 0 | 0 | 22 | 0 | 0 | 0 | 0/22 | 0.0% |
| Secrets | 0 | 0 | 0 | 24 | 0 | 2 | 0 | 0/24 | 0.0% |
| Crossroads | 2 | 0 | 0 | 7 | 0 | 0 | 0 | 2/9 | 22.2% |
| Secret encounters | 0 | 0 | 0 | 18 | 0 | 0 | 0 | 0/18 | 0.0% |
| Personnel File | 1 | 7 | 0 | 25 | 0 | 0 | 0 | 1/33 | 3.0% |
| Investigation | 0 | 0 | 0 | 5 | 0 | 3 | 0 | 0/5 | 0.0% |
| Recovery | 3 | 3 | 0 | 8 | 0 | 0 | 4 | 3/18 | 16.7% |
| Controls | 3 | 0 | 0 | 1 | 0 | 0 | 2 | 3/6 | 50.0% |
| **All** | 201 | 30 | 28 | 230 | 18 | 21 | 56 | 201/563 | 35.7% |

## Implementation matrix

Every L reference points into the pinned index.html unless a different path is named. Consecutive checks sharing a trace use the same evidence key. For absence findings the evidence identifies the dispatch, schema, action or UI checked. No nonexistent line number is assigned. A green scoped check does not override a missing parent path. Job IDs connect each check to the other documents.

### 1 · Real campaign Duel

| ID | Status | Requirement | Trace | Job |
|---|---|---|---|---|
| 01.01 | ✅ | Friends entry and room codes | E1.1 | P0-01 |
| 01.02 | ✅ | Default Duel with exactly two seats | E1.1 | P0-01 |
| 01.03 | ✅ | Real campaign opening per side | E1.2 | P0-01 |
| 01.04 | ✅ | Independent room state and routes | E1.2 | P0-01 |
| 01.05 | ✅ | Separate Duel builds and wallets | E1.2 | P0-01 |
| 01.06 | ✅ | Real enemies, objectives and rewards | E1.2 | P0-01 |
| 01.07 | ✅ | Completion wait instead of wave timer | E1.3 | P0-01 |
| 01.08 | ✅ | Final confrontation carries builds | E1.3 | P0-01 |
| 01.09 | ✅ | Result and draw display | E1.3 | P0-01 |
| 01.10 | ✅ | No PvP shards or milestones | E1.3 | P0-01 |
| 01.11 | 🟣 | Full build interactions against rival heroes | E1.4 | P0-01 |
| 01.12 | ✅ | Fallback regression source | E1.5 | P0-01 |
| 01.13 | ✅ | Host result regression source | E1.5 | P0-01 |
| 01.14 | 🔵 | Two independent browsers with roles reversed | E1.6 | P0-01 |
| 01.15 | 🔵 | Non-Crawl control and hazard fidelity | E1.6 | P0-01 |
| 01.16 | 🔵 | Both results and lobby rematch under lag | E1.6 | P0-01 |

- **E1.1** [L763,24230–24281,27060–27082,27195–27204,27265–27271](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L763) · onlineBtn opens room lobby. mwNeed checks count before rbHostBegin.
- **E1.2** [L26091–26099,26141–26144,26811–26851,7106–7137,26561–26632](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L26091) · mwCfg assigns one world each. mwBuild calls newRun, snapshots and swaps whole games via rbSave and rbLoad. Both start from one seed.
- **E1.3** [L26530–26544,26650–26697,26838–26842,20832–20833](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L26530) · mwEval waits for all survivors or one team. mwFinal imports blobs. mwFinish bypasses metaRunEnd. Empty runId blocks wkEvent.
- **E1.4** [L3756–3758,8426–8427,20514–20526,7518–7542,7724–7789](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L3756) · vsHit uses calcHit and subtracts HP. It bypasses strike, directCharms, synDebit, synResolve and status follow-ups. Ordered multipliers survive, trigger chains do not follow this path.
- **E1.5** [L30701–30713,26682–26697](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L30701) · Immediate result handling. tests/duel-fallback.cjs lines 1–3 and tests/result-sync.cjs lines 1–6 target both defects.
- **E1.6** [L26220–26233,26682–26697](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L26220) · tests/duel-browser.cjs lines 1–18,120,230–49,357 uses local signaling, pilots and optional healing enabled by default. Live evidence outstanding.

### 2 · Invasions

| ID | Status | Requirement | Trace | Job |
|---|---|---|---|---|
| 02.01 | ✅ | Visitor Pass · 20 run gold | E2.1 | P0-02 |
| 02.02 | ✅ | Visitor Pass · rivals | E2.1 | P0-02 |
| 02.03 | ✅ | Visitor Pass · enemy targeting set to ignore | E2.1 | P0-02 |
| 02.04 | ✅ | Visitor Pass · retreat free | E2.1 | P0-02 |
| 02.05 | ✅ | Bounty Notice · 10 run gold | E2.1 | P0-02 |
| 02.06 | ✅ | Bounty Notice · marked resident | E2.1 | P0-02 |
| 02.07 | ✅ | Bounty Notice · enemy targeting set to attack | E2.1 | P0-02 |
| 02.08 | ✅ | Bounty Notice · retreat free | E2.1 | P0-02 |
| 02.09 | ✅ | Overtime Contract · 12 run gold | E2.1 | P0-02 |
| 02.10 | ✅ | Overtime Contract · rivals | E2.1 | P0-02 |
| 02.11 | ✅ | Overtime Contract · enemy targeting set to ignore | E2.1 | P0-02 |
| 02.12 | ✅ | Overtime Contract · retreat locked while defended | E2.1 | P0-02 |
| 02.13 | ✅ | Eviction Order · 8 run gold | E2.2 | P0-02 |
| 02.14 | ✅ | Eviction Order · hostile invaders with three sides | E2.2 | P0-02 |
| 02.15 | ✅ | Eviction Order · enemy targeting set to attack | E2.2 | P0-02 |
| 02.16 | ✅ | Eviction Order · retreat free and automatic on clearance | E2.2 | P0-02 |
| 02.17 | ✅ | No separate Duel allowance | E2.3 | P0-02 |
| 02.18 | ✅ | Shop affordability and enable toggle | E2.3 | P0-02 |
| 02.19 | ✅ | Attacked home departure block | E2.3 | P0-02 |
| 02.20 | ✅ | Defender warning | E2.3 | P0-02 |
| 02.21 | ✅ | Refused solo join keeps ticket | E2.3 | P0-02 |
| 02.22 | ✅ | Consume once on accepted spawn | E2.3 | P0-02 |
| 02.23 | ✅ | Empty home freeze | E2.4 | P0-02 |
| 02.24 | ✅ | Restore lead position and damage | E2.4 | P0-02 |
| 02.25 | ✅ | No stale attacks from absent fighters | E2.4 | P0-02 |
| 02.26 | ✅ | Invader death eliminates | E2.4 | P0-02 |
| 02.27 | ✅ | Visitor loot and pick suppression | E2.4 | P0-02 |
| 02.28 | 🟣 | Shared-home ticket ownership | E2.5 | P0-02 |
| 02.29 | ✅ | Any teammate can buy | E2.6 | P0-02 |
| 02.30 | 🟣 | Any teammate can depart | E2.5 | P0-02 |
| 02.31 | 🟣 | Stale shared visit preserves original ownership | E2.5 | P0-02 |
| 02.32 | 🟡 | One traveling wallet and combat state | E2.7 | P0-02 |
| 02.33 | ✅ | Multiple simultaneous intruders | E2.8 | P0-02 |
| 02.34 | ✅ | Three hostile sides | E2.8 | P0-02 |
| 02.35 | ✅ | Occupied home continues under teammate | E2.8 | P0-02 |
| 02.36 | 🔵 | Boss death during transfer | E2.9 | P0-02 |
| 02.37 | 🔵 | Last defender falls with multiple visitors | E2.9 | P0-02 |
| 02.38 | 🔵 | Conflicting same-frame kills and retreat | E2.9 | P0-02 |
| 02.39 | 🔵 | Duplicate pickup or payout suppression | E2.9 | P0-02 |
| 02.40 | 🔵 | Every zone respects ticket allegiance | E2.9 | P0-02 |
| 02.41 | 🔵 | Connection loss mid-visit | E2.9 | P0-02 |
| 02.42 | 🟡 | Stable first-contact ownership across visitor changes | E2.10 | P0-02 |
| 02.43 | 🔵 | Final and visitor guest shop exclusion | E2.11 | P0-02 |
| 02.44 | 🟣 | Consistent three-way rule copies | E2.12 | P0-02 |

- **E2.1** [L29023–29027,26095,26392–26405,26423–26458,20500–20509,3696,26487–26497](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L29023) · mwCmd and mwArrive apply ticket rules, mpAllows filters damage, nearest-player selection skips mpIg. Scope is eligible campaign worlds.
- **E2.2** [L29023–29027,26095,26392–26405,26423–26458,20500–20509,3696,26487–26497](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L29023) · mwCmd and mwArrive apply ticket rules, mpAllows filters damage, nearest-player selection skips mpIg. Requires three surviving sides in campaign FFA.
- **E2.3** [L26765–26776,26392–26425,26442–26458](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L26765) · Shop sends T. V checks home, bag and team. Arrival validates resident and slot, decrements, compensates spawn failure and sets mwWarn.
- **E2.4** [L26378–26389,26459–26499,20505–20509,26890–26893,3712,8044](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L26378) · mwSend snapshots home, mwPut restores lead, mwPost clears visitor picks. mpCanHit checks membership and mwDown kills visitors.
- **E2.5** [L26397–26419,26768–26782,26449–26465](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L26397) · Purchase is personal, but the secondary may take the lead ticket before acceptance. Lead departure is blocked with a live partner. Rejection returns the secondary blob without reversing the bag transfer.
- **E2.6** [L19463–19500,22233,22470–22477,26397–26403,26763–26774,27807–27827](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L19463) · BKEYS now includes gold. withP swaps wallets. freshB initializes each seat. mwCmd validates the lead or guest shop and charges walletOf via walletAdd.
- **E2.7** [L26330–26355,19463–19500,7525–7526](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L26330) · mwBlob carries B.gold and bag. MW_SKIP excludes capF and current dash and swing timers. Verify retained versus reset state at each crossing.
- **E2.8** [L26811–26821,27195–27200,26473–26499](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L26811) · mwCfg creates separate or paired worlds. mwPost freezes only homes without residents. Campaign groups are enabled.
- **E2.9** [L26436–26499,26561–26632,26070–26089](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L26436) · Frame queue and rollback require interleaving proof. tests/invasions.cjs and tests/reconnect.cjs lines 1–10 are simulated.
- **E2.10** [L7576–7577,7616–7618,26358–26368](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L7576) · seatBit uses local slot or array position. mwSpawn takes first free slot. A later visitor can inherit a prior mask or pins. Carry stable identity across swaps.
- **E2.11** [L22522–22536,22671–22681,26473–26481,26665–26675,27899–27905](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L22522) · Lead stall checks mwFinal. guestShopTick checks hub and down status but lacks the same condition. Probe before and after guest shop commands.
- **E2.12** [L29023–29034](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L29023) · invasion-rules.js lines 5–14 rejects three wallets while inline InvasionRules accepts trio. Quick rules differ. Campaign uses mwCmd, not that ledger.

### 3 · Co-op and competitive modes

| ID | Status | Requirement | Trace | Job |
|---|---|---|---|---|
| 03.01 | ✅ | Co-op campaign for two to four | E3.1 | P0-03 |
| 03.02 | ✅ | Shared rooms, enemies and bosses | E3.1 | P0-03 |
| 03.03 | ✅ | Separate fighter builds and reward queues | E3.1 | P0-03 |
| 03.04 | ✅ | Individual shop stock and choices | E3.1 | P0-03 |
| 03.05 | ✅ | Down and room rescue | E3.1 | P0-03 |
| 03.06 | ✅ | No ordinary friendly fire or tickets | E3.1 | P0-03 |
| 03.07 | ✅ | Personal co-op gold | E3.2 | P0-03 |
| 03.08 | ✅ | Personal shop debits and sale proceeds | E3.2 | P0-03 |
| 03.09 | 🟣 | Personal recovery spending in rival worlds | E3.3 | P0-03 |
| 03.10 | ✅ | Campaign three-way | E3.4 | P0-03 |
| 03.11 | ✅ | Campaign FFA | E3.4 | P0-03 |
| 03.12 | ✅ | Teams paired co-op | E3.4 | P0-03 |
| 03.13 | ✅ | Teams separate worlds | E3.4 | P0-03 |
| 03.14 | ✅ | Alternating P1+P3 allegiance | E3.4 | P0-03 |
| 03.15 | ✅ | Teams friendly-fire filter | E3.4 | P0-03 |
| 03.16 | ✅ | Shared campaign PvPvE | E3.4 | P0-03 |
| 03.17 | ✅ | Permanent shared elimination | E3.4 | P0-03 |
| 03.18 | ✅ | Last surviving team wins | E3.4 | P0-03 |
| 03.19 | 🟡 | Accurate campaign description | E3.5 | P0-03 |
| 03.20 | 🟡 | Strict two-versus-two roster | E3.6 | P0-03 |
| 03.21 | 🔵 | Survivor retains navigation after lead dies | E3.7 | P0-03 |
| 03.22 | 🔵 | Eligible co-op profiles credited once | E3.7 | P0-03 |
| 03.23 | 🔵 | Solo save isolation across rejoin | E3.7 | P0-03 |
| 03.24 | ✅ | Normal campaign acquisition default | E3.8 | P1-04 |
| 03.25 | ✅ | Independent mode invasions toggle | E3.8 | P1-04 |
| 03.26 | ✅ | Shared-run setting broadcast | E3.8 | P1-04 |
| 03.27 | 🟠 | Campaign balanced preset | E3.9 | P1-04 |
| 03.28 | 🟠 | Campaign unrestricted stacking | E3.9 | P1-04 |
| 03.29 | 🟠 | Campaign base kits | E3.9 | P1-04 |
| 03.30 | 🔴 | Campaign Choose option | E3.10 | P1-04 |
| 03.31 | 🔴 | Campaign Random option | E3.10 | P1-04 |
| 03.32 | 🔴 | Campaign Earn on Hit option | E3.10 | P1-04 |
| 03.33 | 🔴 | Campaign PvP bot fill | E3.10 | P1-04 |
| 03.34 | 🔴 | Host Workshop opt-out in campaign PvP | E3.10 | P1-04 |
| 03.35 | 🟡 | Effective rules before play | E3.11 | P1-04 |
| 03.36 | 🟡 | Waiting and forfeit explanation | E3.11 | P1-04 |
| 03.37 | ⚪ | Final cadence and checkpoint payouts as permanent design | E3.12 | P1-04 |
| 03.38 | ⚪ | Legacy PvP scoring, sabotage, death options, timer and seed policies pending reconciliation | E3.12 | P1-04 |
| 03.39 | 🔴 | Intermittent host trial setting | E3.13 | P1-04 |
| 03.40 | 🔴 | Nonlethal checkpoint return and normal winner pick | E3.13 | P1-04 |
| 03.41 | 🟡 | Approximate rival progress | E3.14 | P1-04 |
| 03.42 | 🟡 | Equal application of host Workshop bonuses | E3.15 | P1-04 |

- **E3.1** [L26091–26099,26146–26156,22268–22297,22470–22549,25742–25758,20510–20515](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L26091) · rbBegin builds residents in one newRun. withP and capture swap builds and queues. Guest mat creates nx.stock. Co-op leaves g.pvp false and RS.mw unset.
- **E3.2** [L19463–19500,22233,22470–22477,26397–26403,26763–26774,27807–27827](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L19463) · BKEYS now includes gold. withP swaps wallets. freshB initializes each seat. mwCmd validates the lead or guest shop and charges walletOf via walletAdd.
- **E3.3** [L19463–19500,22470–22477,22522–22548,27699–27707,27807–27832](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L19463) · buyHeal debits personal gold but increments world healBuys and heals or raises max HP for all nondead g.ps, including rivals.
- **E3.4** [L27195–27200,26811–26821,20500–20509,26890–26913,26530–26542](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L27195) · MW_PREVIEW is empty. mwCfg builds real worlds, mwDown handles teams and elimination, mwEval resolves survivors. Arena quick choices are separate.
- **E3.5** [L763–64,27195–27207](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L763) · Friends still describes every player in a separate run even for shared modes. The lobby explanation is more accurate.
- **E3.6** [L763–64,27195–27207](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L763) · mwNeed accepts three for Teams. PvPvE accepts fewer than four. Confirm the extra sizes. Four-seat configurations exist.
- **E3.7** [L26898–26913,27899–27910,26193–26220,20841–20854,7420–7434,26879–26886](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L26898) · moverP supplies a survivor for doors and openNextPick forwards rewards after lead elimination. Check control, personal credits and rematch.
- **E3.8** [L27108,27208–27242,27259,26091–26097](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L27108) · mwRules and presence carry invasion and pairing flags. newRun uses ordinary power choices.
- **E3.9** [L739–44,26822–26827,29434–29443](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L739) · netGrowth changes quick Battle perks only. mwSanSt has no growth field.
- **E3.10** [L26091–26096,26135,25670,27238–27248](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L26091) · rbHostBegin excludes bots with mwm and copies host ranks unconditionally. No campaign acquisition policy in start packet.
- **E3.11** [L27208–27219,27259,26070–26088](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L27208) · mwRules covers tickets and finals, omits rank sharing and drop conditions.
- **E3.12** [L26530–26544,26811–26827](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L26530) · Final-only wait is implemented. No intermittent alternative, nonlethal award or legacy policy controls. Confirm trial scope against PVP.md lines 51–67 and MULTIPLAYER.md host defaults.
- **E3.13** [L26530–26544,26822–26827,27208–27219](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L26530) · Requested prototype option absent. Final-only is the sole schedule. This does not fix the cadence or balance decision.
- **E3.14** [L26747–26755](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L26747) · mwHud shows finished, away or out, without incremental route depth.
- **E3.15** [L25670,26135,22234–22243,20902–20918,8114–8115](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L25670) · Shared ranks are installed but addGuest initializes vigor and spare without the same Lucky Start or firstRoll path. Second Wind is a world counter. Clarify shared versus per-seat revives.

### 4 · Possession and Arena

| ID | Status | Requirement | Trace | Job |
|---|---|---|---|---|
| 04.01 | 🔴 | Online selection | E4.1 | P0-05 |
| 04.02 | 🔴 | One hero plus up to three spirits | E4.1 | P0-05 |
| 04.03 | 🔴 | Live threat control | E4.1 | P0-05 |
| 04.04 | 🔴 | Credited lethal role transfer | E4.1 | P0-05 |
| 04.05 | 🔴 | Former hero returns to pool | E4.1 | P0-05 |
| 04.06 | 🔴 | Continuing dungeon and role state | E4.1 | P0-05 |
| 04.07 | 🔴 | Visible objective | E4.1 | P0-05 |
| 04.08 | 🔴 | Empty room and disconnect fallback | E4.1 | P0-05 |
| 04.09 | ⚪ | Exact victory rule and advanced antagonist controls | E4.2 | P0-05 |
| 04.10 | ✅ | Continuous circular world | E4.3 | P1-06 |
| 04.11 | ✅ | Four random distinct sectors | E4.3 | P1-06 |
| 04.12 | ✅ | Optional immediate rush | E4.3 | P1-06 |
| 04.13 | ✅ | Immediate center combat | E4.3 | P1-06 |
| 04.14 | ✅ | Rival locks until all bosses die | E4.3 | P1-06 |
| 04.15 | ✅ | One or two boss draw | E4.3 | P1-06 |
| 04.16 | ✅ | Three random options per milestone | E4.3 | P1-06 |
| 04.17 | ✅ | Single last-killer award | E4.3 | P1-06 |
| 04.18 | ✅ | Elimination and last survivor | E4.3 | P1-06 |
| 04.19 | 🟣 | Outer zone objective | E4.4 | P1-06 |
| 04.20 | 🟣 | Inner zone objective | E4.4 | P1-06 |
| 04.21 | 🟣 | Recognizable second-room mini | E4.4 | P1-06 |
| 04.22 | 🟣 | Hybrid mechanical identity | E4.4 | P1-06 |
| 04.23 | 🟣 | Combined center hazards | E4.4 | P1-06 |
| 04.24 | 🔵 | Boundary hit timing and simultaneous contested award | E4.5 | P1-06 |
| 04.25 | 🔵 | Host and guest results between frames | E4.5 | P1-06 |

- **E4.1** [L793–806,927–86,27195,26811–26827,739](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L793) · Possession exists in local minigame controls. Neither online selector nor mwCfg supports a spirit controller.
- **E4.2** [L27195](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L27195) · Earlier PVP.md describes hero time, summoning, traps and divided bosses. MULTIPLAYER.md leaves victory details open. Review extended scope.
- **E4.3** [L29173–29276,29368–29396,29434–29443,29548–29564,30567–30599](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L29173) · ArenaRules draws sectors and validates moves, hits and claims. strikeFoe dispatches clear or resolve. One Battle world renders concentric rings.
- **E4.4** [L29369–29396,29691–29719](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L29369) · create places three mob instances per sector at radii 14, 10.5 and 8 with 34, 48 and 86 life. Zone indices vary projectile timing and spread. No area objective or hazard loaders.
- **E4.5** [L29548–29564,30699–30713](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L29548) · Check last-kill order against display and resends.

### 5 · Encounters

| ID | Status | Requirement | Trace | Job |
|---|---|---|---|---|
| 05.01 | 🟠 | Separate 3–5 room stretches | E5.1 | P1-07 |
| 05.02 | 🟠 | Standalone merchant stops | E5.1 | P1-07 |
| 05.03 | 🟠 | Standalone minis | E5.1 | P1-07 |
| 05.04 | 🟠 | Standalone main bosses | E5.1 | P1-07 |
| 05.05 | 🟠 | Independent opponent draw | E5.1 | P1-07 |
| 05.06 | ✅ | Separate Chairman | E5.2 | P1-07 |
| 05.07 | ✅ | Existing room variants and modifiers | E5.2 | P1-07 |
| 05.08 | ✅ | Build retention at zone change | E5.2 | P1-07 |
| 05.09 | ✅ | Crawl mechanics | E5.3 | P1-07 |
| 05.10 | 🔵 | Crawl standalone mini and main continuity | E5.4 | P1-07 |
| 05.11 | ✅ | Barrage Hall mechanics | E5.5 | P1-07 |
| 05.12 | 🔵 | Barrage Hall standalone mini and main continuity | E5.6 | P1-07 |
| 05.13 | ✅ | Crucible mechanics | E5.7 | P1-07 |
| 05.14 | 🔵 | Crucible standalone mini and main continuity | E5.8 | P1-07 |
| 05.15 | ✅ | Drum Vaults mechanics | E5.9 | P1-07 |
| 05.16 | 🔵 | Drum Vaults standalone mini and main continuity | E5.10 | P1-07 |
| 05.17 | ✅ | Plunge mechanics | E5.11 | P1-07 |
| 05.18 | 🔵 | Plunge standalone mini and main continuity | E5.12 | P1-07 |
| 05.19 | ✅ | Mothlight Hollow mechanics | E5.13 | P1-07 |
| 05.20 | 🔵 | Mothlight Hollow standalone mini and main continuity | E5.14 | P1-07 |
| 05.21 | ✅ | Trial Halls mechanics | E5.15 | P1-07 |
| 05.22 | 🔵 | Trial Halls standalone mini and main continuity | E5.16 | P1-07 |
| 05.23 | ✅ | Trap Vault mechanics | E5.17 | P1-07 |
| 05.24 | 🔵 | Trap Vault standalone mini and main continuity | E5.18 | P1-07 |
| 05.25 | ✅ | Procedural enemy rig animation | E5.19 | P1-07 |
| 05.26 | ✅ | Custom hero animation states | E5.19 | P1-07 |
| 05.27 | 🔵 | Camera and touch transitions | E5.20 | P1-07 |
| 05.28 | 🔵 | Attack telegraph readability and silhouette quality | E5.20 | P1-07 |

- **E5.1** [L7132–7134,19804–19840,19979–19983,20027–20036,20374–20382](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L7132) · enterStop dispatches dedicated plans only on the opted-in route. Classic startArea and startCrawl at 19702–19708 retain embedded fights.
- **E5.2** [L3921–3934,19558–19593,19675–19679,21639–21665](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L3921) · enterArea resets room data, not the build. rollTwist and rvar vary rooms. finalDue leads to enterFinal.
- **E5.3** [L7214–7245,7275–7299,8414–8467](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L7214) · runPool → startArea or startCrawl (19671–19708) → enterRoom and swingHit, waves and Keeper.
- **E5.4** [L7214–7245,7275–7299,8414–8467](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L7214) · Inspect both via enterStop 19814–19839 and areaNext 19641–19655 on map, including movement, HUD and payout.
- **E5.5** [L9896,10638–10668,10823–10864](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L9896) · runPool → startArea or startCrawl (19671–19708) → table flips, shuffled cover and fire.
- **E5.6** [L9896,10638–10668,10823–10864](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L9896) · Inspect both via enterStop 19814–19839 and areaNext 19641–19655 on map, including movement, HUD and payout.
- **E5.7** [L11501–11536,11978–12006,12955–12983,13227–13258](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L11501) · runPool → startArea or startCrawl (19671–19708) → envHit, torchHit, buildRoom and hazards.
- **E5.8** [L11501–11536,11978–12006,12955–12983,13227–13258](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L11501) · Inspect both via enterStop 19814–19839 and areaNext 19641–19655 on map, including movement, HUD and payout.
- **E5.9** [L13714–13725,14411–14442,14817–14853](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L13714) · runPool → startArea or startCrawl (19671–19708) → beat movement and third hits.
- **E5.10** [L13714–13725,14411–14442,14817–14853](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L13714) · Inspect both via enterStop 19814–19839 and areaNext 19641–19655 on map, including movement, HUD and payout.
- **E5.11** [L16446–16476,16654–16688](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L16446) · runPool → startArea or startCrawl (19671–19708) → fall, stomp and downward fire.
- **E5.12** [L16446–16476,16654–16688](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L16446) · Inspect both via enterStop 19814–19839 and areaNext 19641–19655 on map, including movement, HUD and payout.
- **E5.13** [L16867–16877,17125–17144,17607–17638](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L16867) · runPool → startArea or startCrawl (19671–19708) → gems, chest and swFuse.
- **E5.14** [L16867–16877,17125–17144,17607–17638](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L16867) · Inspect both via enterStop 19814–19839 and areaNext 19641–19655 on map, including movement, HUD and payout.
- **E5.15** [L18311–18378,18436–18493,18575–18602](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L18311) · runPool → startArea or startCrawl (19671–19708) → trPactPicks and trial rewards.
- **E5.16** [L18311–18378,18436–18493,18575–18602](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L18311) · Inspect both via enterStop 19814–19839 and areaNext 19641–19655 on map, including movement, HUD and payout.
- **E5.17** [L19067–19167,19363–19438](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L19067) · runPool → startArea or startCrawl (19671–19708) → tvTraps and relic extraction.
- **E5.18** [L19067–19167,19363–19438](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L19067) · Inspect both via enterStop 19814–19839 and areaNext 19641–19655 on map, including movement, HUD and payout.
- **E5.19** [L4448–4497,6292–6340,21151–21153,28839](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L4448) · VC.anim → genAnim → CRT.animateBody uses windup, attack, hurt, walk and idle. Hero uses swing and movement.
- **E5.20** [L19527–19593,28839–28951](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L19527) · Inspect Keeper, wing clipping, spider feet and each area-specific rig at phone scale. Look development remains separate.

### 6 · Branching map

| ID | Status | Requirement | Trace | Job |
|---|---|---|---|---|
| 06.01 | 🟠 | Default seeded routing | E6.1 | P0-08 |
| 06.02 | 🟠 | Frozen starting bracket | E6.1 | P0-08 |
| 06.03 | 🟠 | Two to five ordinary lanes | E6.1 | P0-08 |
| 06.04 | 🟠 | Three start exits | E6.1 | P0-08 |
| 06.05 | 🟠 | Three exits per mini | E6.1 | P0-08 |
| 06.06 | 🟠 | Three exits per main | E6.1 | P0-08 |
| 06.07 | 🟠 | Chairman convergence | E6.1 | P0-08 |
| 06.08 | 🟠 | Pause map and M shortcut | E6.1 | P0-08 |
| 06.09 | 🟠 | 0–1 wins · 3 Assignments, 2 Managers, 2 Directors, 1 Chief | E6.2 | P0-08 |
| 06.10 | 🟠 | 2–3 wins · 4 Assignments, 3 Managers, 2 Directors, 1 Chief | E6.2 | P0-08 |
| 06.11 | 🟠 | 4–5 wins · 5 Assignments, 3 Managers, 3 Directors, 1 Chief | E6.2 | P0-08 |
| 06.12 | 🟠 | 6–7 wins · 6 Assignments, 4 Managers, 3 Directors, 1 Chief | E6.2 | P0-08 |
| 06.13 | 🟠 | 8–9 wins · 7 Assignments, 4 Managers, 4 Directors, 1 Chief | E6.2 | P0-08 |
| 06.14 | 🟠 | 10+ wins · 8 Assignments, 5 Managers, 4 Directors, 1 Chief | E6.2 | P0-08 |
| 06.15 | 🟡 | Reproducible node content | E6.3 | P0-08 |
| 06.16 | 🟡 | Distinct usable preparation alternatives | E6.3 | P0-08 |
| 06.17 | ✅ | Campaign win recorded only at result | E6.4 | P0-08 |
| 06.18 | ✅ | Practice and fixture victory exclusion | E6.4 | P0-08 |
| 06.19 | ✅ | Recent duplicate result protection | E6.4 | P0-08 |
| 06.20 | 🟠 | Map save and resume | E6.5 | P0-08 |
| 06.21 | 🟠 | Map reward debt and claim API | E6.5 | P0-08 |
| 06.22 | 🟡 | Stale choice rejection | E6.6 | P0-08 |
| 06.23 | 🔵 | Distinct usable paths across seeds and confirmed victory boundaries | E6.7 | P0-08 |

- **E6.1** [L19891–19902,19961–20063,20073–20164,20291–20299,20374–20417,28249](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L19891) · CampaignMap.forGame uses wins and seeded graph. Only ?route=map or saved bbi_route selects it. Classic crossDoors (19671–19685) rolls 1–3 initially and 2–3 later.
- **E6.2** [L19891–19901,19919–19939,19970–19983,20073–20164](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L19891) · BRACKETS → bracketFor → build → validate. Table agrees. Default runLen instead consumes the zone pool.
- **E6.3** [L20010–20032,20044–20046,20272–20286,27710–27718](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L20010) · Generator stores node seeds but toRoute omits them. Multiple merchant children have the same visible purpose and use ordinary stock generation.
- **E6.4** [L20303–20311,20920–20931](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L20303) · metaRunEnd calls recordEnd keyed by run ID. Guard remembers 64. Test older replays separately.
- **E6.5** [L20240–20259,20301,20346–20366,20777–20783](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L20240) · save and resume exported without live callers. settleStop passes only won to finish. No reward names populate owed and no gameplay settle call. Profile save omits route.
- **E6.6** [L20232–20238,20299,20384–20387](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L20232) · choose checks adjacency and revision. enterStop supplies current revision instead of the original request revision.
- **E6.7** [L19961–20073,20165–20223](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L19961) · Static validation exists. Independently enumerate legal destinations and effects, including unsuccessful encounters.

### 7 · Progression and builds

| ID | Status | Requirement | Trace | Job |
|---|---|---|---|---|
| 07.01 | ✅ | Character Workshop access | E7.1 | P0-09 |
| 07.02 | ✅ | Three category headings | E7.1 | P0-09 |
| 07.03 | ✅ | Single shard balance | E7.1 | P0-09 |
| 07.04 | ✅ | Next effect and affordability | E7.1 | P0-09 |
| 07.05 | ✅ | Results breakdown and discovery notices | E7.1 | P0-09 |
| 07.06 | ✅ | Permanent cumulative purchases | E7.2 | P0-09 |
| 07.07 | ✅ | Automatic start and retry | E7.2 | P0-09 |
| 07.08 | ✅ | Legacy receipts and cheaper buyback | E7.2 | P0-09 |
| 07.09 | ✅ | Equal-total revision protection | E7.2 | P0-09 |
| 07.10 | ✅ | Failed synchronous save rollback | E7.2 | P0-09 |
| 07.11 | ✅ | Three distinct main boss refund gate | E7.3 | P0-09 |
| 07.12 | ✅ | Exclude repeat, mini, Practice and Chairman marks | E7.3 | P0-09 |
| 07.13 | ✅ | Refund preview and cancellation | E7.3 | P0-09 |
| 07.14 | ✅ | Exact purchase-price refund | E7.3 | P0-09 |
| 07.15 | ✅ | Keep blueprints and marks | E7.3 | P0-09 |
| 07.16 | ✅ | Clear refunded Lucky Start preference | E7.3 | P0-09 |
| 07.17 | ✅ | Tough Hide · 40, 180, 600, 1320, 2040 shards | E7.4 | P0-09 |
| 07.18 | ✅ | Field Kit · 60, 480, 1440 shards | E7.5 | P0-09 |
| 07.19 | ✅ | Second Wind · 1080 shards | E7.6 | P0-09 |
| 07.20 | ✅ | Whetstone · 80, 300, 840, 1560, 2160 shards | E7.7 | P0-09 |
| 07.21 | ✅ | Boss Bane · 160, 840, 1800 shards | E7.8 | P0-09 |
| 07.22 | ✅ | Old Purse · 20, 360, 1080 shards | E7.9 | P0-09 |
| 07.23 | ✅ | Lucky Start · 120 shards | E7.10 | P0-09 |
| 07.24 | ✅ | Haggler · 240, 1200 shards | E7.11 | P0-09 |
| 07.25 | ✅ | Spare Die · 60 shards | E7.12 | P0-09 |
| 07.26 | ✅ | Wider Choice · 120 shards | E7.13 | P0-09 |
| 07.27 | ✅ | Deep Shelves · 180 shards | E7.14 | P0-09 |
| 07.28 | ✅ | Better Finds · 240 shards | E7.15 | P0-09 |
| 07.29 | ✅ | Lost and Found · 40 shards | E7.16 | P0-09 |
| 07.30 | ✅ | Bounty Doors · 80 shards | E7.17 | P0-09 |
| 07.31 | ✅ | Backbeat · 120 shards | E7.18 | P0-09 |
| 07.32 | ✅ | Twin Lessons · 160 shards | E7.19 | P0-09 |
| 07.33 | ✅ | Room 4 plus clean 1 | E7.20 | P0-09 |
| 07.34 | ✅ | First room bonus 16 | E7.20 | P0-09 |
| 07.35 | ✅ | Mini 12 | E7.20 | P0-09 |
| 07.36 | ✅ | Main 20 plus 5 per prior main | E7.20 | P0-09 |
| 07.37 | ✅ | Distinct main bonus 10 | E7.20 | P0-09 |
| 07.38 | ✅ | Chairman 100 | E7.20 | P0-09 |
| 07.39 | ✅ | Practice 2, 4, Keeper 5, other boss 6 | E7.20 | P0-09 |
| 07.40 | ✅ | Confirmed profile credit and settlement keys | E7.20 | P0-09 |
| 07.41 | 🟡 | Atomic encounter settlement | E7.21 | P0-09 |
| 07.42 | 🟡 | Write failure retry through suspension | E7.21 | P0-09 |
| 07.43 | 🟡 | Run end idempotence beyond retained history | E7.21 | P0-09 |
| 07.44 | 🔵 | Remote merge conflicts | E7.22 | P0-09 |
| 07.45 | 🔵 | Unconfirmed rollback and interruption | E7.22 | P0-09 |
| 07.46 | 🔵 | Guest lifetime isolation | E7.22 | P0-09 |
| 07.47 | ✅ | Personal table flip reveal | E7.23 | P1-10 |
| 07.48 | ✅ | Relic extraction reveal | E7.23 | P1-10 |
| 07.49 | ✅ | Third-hit Drum reveal | E7.23 | P1-10 |
| 07.50 | ✅ | Acquired Duo reveal | E7.23 | P1-10 |
| 07.51 | ✅ | Recipe Book for actual acquisitions | E7.23 | P1-10 |
| 07.52 | ✅ | Passed Charm fallback and fixed bonus listing | E7.24 | P1-10 |
| 07.53 | ✅ | Only opened shop consumes benefit | E7.24 | P1-10 |
| 07.54 | ✅ | Backbeat charge and nearest secondary hit | E7.24 | P1-10 |
| 07.55 | ✅ | Bounty clean-room die | E7.24 | P1-10 |
| 07.56 | ✅ | Twin Lessons pair selection and gold | E7.24 | P1-10 |
| 07.57 | ✅ | First eligible wider offer per stretch | E7.24 | P1-10 |
| 07.58 | 🔵 | Bounty opportunity on shortest runs | E7.25 | P1-10 |
| 07.59 | 🔵 | All merchant skips and post-Drum standalone bosses | E7.25 | P1-10 |
| 07.60 | 🔵 | Twin Lessons after prior picks | E7.25 | P1-10 |
| 07.61 | ✅ | Five starting slots | E7.26 | P1-11 |
| 07.62 | ✅ | Full reward row sells chosen Charm or declines | E7.26 | P1-11 |
| 07.63 | ✅ | Shop requires sell first | E7.26 | P1-11 |
| 07.64 | ✅ | Slot order affects hit | E7.26 | P1-11 |
| 07.65 | ✅ | Stable original indices | E7.26 | P1-11 |
| 07.66 | ✅ | Chosen or three-card opening Inspiration | E7.27 | P1-11 |
| 07.67 | ✅ | First family influence | E7.27 | P1-11 |
| 07.68 | ✅ | Additional Inspirations | E7.27 | P1-11 |
| 07.69 | ✅ | Masteries | E7.27 | P1-11 |
| 07.70 | ✅ | Power and level offers | E7.27 | P1-11 |
| 07.71 | ✅ | Capped grants | E7.27 | P1-11 |
| 07.72 | ✅ | Eligible evolution after rank three | E7.27 | P1-11 |
| 07.73 | ✅ | 8 gold per unusable Trial level | E7.27 | P1-11 |
| 07.74 | ✅ | Exhausted offer compensation | E7.27 | P1-11 |
| 07.75 | ✅ | Rule changers | E7.27 | P1-11 |
| 07.76 | ✅ | Pair-first Duo eligibility | E7.28 | P1-11 |
| 07.77 | ✅ | One rank each | E7.28 | P1-11 |
| 07.78 | ✅ | Both Duos possible per pair | E7.28 | P1-11 |
| 07.79 | ✅ | Compatible synergy Charms | E7.28 | P1-11 |
| 07.80 | ✅ | Mothlight fusion | E7.28 | P1-11 |
| 07.81 | ✅ | Sale warning and retained unlock | E7.28 | P1-11 |
| 07.82 | ✅ | Evolution hints | E7.28 | P1-11 |
| 07.83 | ✅ | Room picks | E7.29 | P1-11 |
| 07.84 | ✅ | Mini gifts | E7.29 | P1-11 |
| 07.85 | ✅ | Main spoils | E7.29 | P1-11 |
| 07.86 | ✅ | Activity rewards instead of upgrade nodes | E7.29 | P1-11 |
| 07.87 | ✅ | Stretch completion log | E7.29 | P1-11 |
| 07.88 | ✅ | Final payout | E7.29 | P1-11 |
| 07.89 | 🟡 | Personal combat counters | E7.30 | P1-11 |
| 07.90 | 🟡 | Acquisition history reflects presented offers | E7.31 | P1-11 |
| 07.91 | 🔵 | First usable Duo on shortest route | E7.32 | P1-11 |
| 07.92 | 🔵 | Simultaneous statuses under rollback | E7.32 | P1-11 |
| 07.93 | 🔵 | Real offer exhaustion and duplicate rewards | E7.32 | P1-11 |
| 07.94 | ⚪ | Sixth slot and midpoint experiments | E7.33 | P1-11 |
| 07.95 | ⚪ | Phase 4.5 payout redesign | E7.33 | P1-11 |
| 07.96 | ⚪ | Phase 5 balance changes | E7.33 | P1-11 |
| 07.97 | 🟡 | Distinguish attempted and defeated bosses for subsequent payout depth | E7.34 | P0-12 |
| 07.98 | ✅ | Local room deadlines and failure penalty | E7.35 | P0-12 |
| 07.99 | 🔵 | Last frame and objective-specific deadline visibility | E7.36 | P0-12 |
| 07.100 | ✅ | 60 percent normal multi cap and 85 with Deep Water | E7.37 | P1-11 |
| 07.101 | ✅ | Direct hit versus echo separation | E7.37 | P1-11 |
| 07.102 | ✅ | Growth counters and explicit trigger paths | E7.37 | P1-11 |
| 07.103 | ✅ | Three base cards and dedicated 50 percent Duo roll | E7.37 | P1-11 |
| 07.104 | ✅ | Current rarity and duplicate filters | E7.37 | P1-11 |
| 07.105 | ✅ | Second Draw before dice | E7.37 | P1-11 |
| 07.106 | 🟡 | Duo seen state only for real offers | E7.38 | P1-11 |
| 07.107 | ✅ | Blueprint ownership after refund | E7.39 | P1-10 |
| 07.108 | ✅ | Unknown recipe masking | E7.39 | P1-10 |
| 07.109 | ✅ | First power hand width retained on reroll | E7.39 | P1-10 |
| 07.110 | ✅ | Skip already-wide and nonordinary hands | E7.39 | P1-10 |
| 07.111 | ✅ | Better Finds 67-25-8 excludes starters | E7.39 | P1-10 |
| 07.112 | ✅ | Backbeat separate from starter pool | E7.39 | P1-10 |
| 07.113 | 🔵 | Same-ID stale shop command after refresh | E7.40 | P1-10 |
| 07.114 | 🔵 | Guest Lucky Start and Second Draw | E7.40 | P1-10 |

- **E7.1** [L20679–20701,21269–21330,20929–20930](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L20679) · renderWorkshop and wkResultHtml read WORK, paid levels, notes and balance.
- **E7.2** [L20707–20774,20777–20797,20902–20952,7121](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L20707) · buyWork writes paid ranks. applyMeta reads them on newRun. wkMigrate, wkFix and mergeSave preserve rank IDs and guard stale account copies.
- **E7.3** [L20863–20881,21346–21416](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L20863) · wkSettle adds unique WK_ZONES on campaign boss events. wkRefund checks token and ranks then restores paid amounts through metaTry.
- **E7.4** [L20684,20905](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L20684) · WORK → buyWork 20932–20952 → applyMeta 20902–20918 and listed effect consumer. Fresh prices in rank order.
- **E7.5** [L20685,8125–8133](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L20685) · WORK → buyWork 20932–20952 → applyMeta 20902–20918 and listed effect consumer. Fresh prices in rank order.
- **E7.6** [L20686,8114–8116](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L20686) · WORK → buyWork 20932–20952 → applyMeta 20902–20918 and listed effect consumer. Fresh prices in rank order.
- **E7.7** [L20687,7526](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L20687) · WORK → buyWork 20932–20952 → applyMeta 20902–20918 and listed effect consumer. Fresh prices in rank order.
- **E7.8** [L20688,7088,7527](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L20688) · WORK → buyWork 20932–20952 → applyMeta 20902–20918 and listed effect consumer. Fresh prices in rank order.
- **E7.9** [L20689,20906](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L20689) · WORK → buyWork 20932–20952 → applyMeta 20902–20918 and listed effect consumer. Fresh prices in rank order.
- **E7.10** [L20690,20912–20913,21259–21267](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L20690) · WORK → buyWork 20932–20952 → applyMeta 20902–20918 and listed effect consumer. Fresh prices in rank order.
- **E7.11** [L20691,27695](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L20691) · WORK → buyWork 20932–20952 → applyMeta 20902–20918 and listed effect consumer. Fresh prices in rank order.
- **E7.12** [L20692,20916](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L20692) · WORK → buyWork 20932–20952 → applyMeta 20902–20918 and listed effect consumer. Fresh prices in rank order.
- **E7.13** [L20693,20986–21001,27579](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L20693) · WORK → buyWork 20932–20952 → applyMeta 20902–20918 and listed effect consumer. Fresh prices in rank order.
- **E7.14** [L20694,27710–27712](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L20694) · WORK → buyWork 20932–20952 → applyMeta 20902–20918 and listed effect consumer. Fresh prices in rank order.
- **E7.15** [L20695,27451–27456](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L20695) · WORK → buyWork 20932–20952 → applyMeta 20902–20918 and listed effect consumer. Fresh prices in rank order.
- **E7.16** [L20696,21002–21021,27716](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L20696) · WORK → buyWork 20932–20952 → applyMeta 20902–20918 and listed effect consumer. Fresh prices in rank order.
- **E7.17** [L20697,21023–21032,7287,21069–21073](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L20697) · WORK → buyWork 20932–20952 → applyMeta 20902–20918 and listed effect consumer. Fresh prices in rank order.
- **E7.18** [L20698,20953–20976,21019–21020,7787](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L20698) · WORK → buyWork 20932–20952 → applyMeta 20902–20918 and listed effect consumer. Fresh prices in rank order.
- **E7.19** [L20699,21034–21061,27670](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L20699) · WORK → buyWork 20932–20952 → applyMeta 20902–20918 and listed effect consumer. Fresh prices in rank order.
- **E7.20** [L7286–7287,19605–19607,21064–21077,27885,20832–20892](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L7286) · wkEvent → wkFlush → wkSettle separates profile bonuses, participant seats and confirmed frames. W.sk retains 600 event keys.
- **E7.21** [L20777–20796,20841–20890,20920–20928,20303–20311](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L20777) · Events commit separately, not one revision for award and blueprint. Dirty async writes and pending queue live in memory. metaRunEnd ignores failed flush. Bounded history needs a stale-event policy.
- **E7.22** [L20751–20797,25665–25684,26193–26219](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L20751) · Compare whole snapshots and account acknowledgments. Offline failure or equal-revision divergence needs observation.
- **E7.23** [L9896,13718,19437,21056–21077,21330–21345,27642–27648](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L9896) · wkAreaWin checks participant flags on victory. wkGot records recipes and Twin Lessons at acquisition.
- **E7.24** [L20953–21055,27710–27726,7334,7344,7787](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L20953) · rollStock invokes wkBonusStock on first open. wkZoneIdx counts stretches. wkBeatFire chooses nearest within four, half damage. twinPair checks levels.
- **E7.25** [L20986–21055,27484–27489](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L20986) · Inspect side-view exclusions, drum log matching any stop and pair recheck. tests/map-progression.cjs lines 256–308 injects route conditions.
- **E7.26** [L7110,7054–7085,27800–27827,7518–7542,1249–1322](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L7110) · newRun → offerTrade and takeCharmCard or buy. calcHit walks slots in order. 23 base plus 16 family plus 12 synergy entries. Backbeat separate.
- **E7.27** [L7136–7137,27380–27391,27422–27508,27642–27683](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L7136) · powerChoices and giftChoices filter through canTake. choose grants through gainPower, gainInsp and gainMast. Check empty pools and first power separately.
- **E7.28** [L1168–1173,16867–16876,17125–17143,27317–27418,27452–27459,27531–27544](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L1168) · buildCaps → duoWorks or charmWorks → pickDuo. swFuse uses canTake. saleWarn evaluates loss of trigger, sellSel only removes Charm.
- **E7.29** [L7286–7290,19605–19630,19847–19863,19901,27484–27498,27885–27891](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L7286) · roomEnd and areaRoomEnd feed queues. bossSpoils sets five picks, including gift and prize. No separate stretch grant assumed.
- **E7.30** [L19463–19499,7518–7526,27408–27418,27422–27449,27713](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L19463) · g.chain, g.clean, g.soak and g.adren stay outside BKEYS. Gold now swaps separately.
- **E7.31** [L19463–19499,7518–7526,27408–27418,27422–27449,27713](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L19463) · rollStock calls powerChoices before filtering Duos, so an unseen card can enter duoSeen.
- **E7.32** [L27461–27489,25824–25869](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L27461) · tests/map-progression.cjs lines 305–390 mixes injected powers with modeled hands. Measure natural timing independently.
- **E7.33** [L7110,27484–27489](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L7110) · Preserve current cadence. No new currency, tuning or capacity assumed.
- **E7.34** [L13205–13209,14859–14861,19631–19653,20666,19847–19853,21067](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L13205) · areaRoomEnd(false) charges HP. stopSettle logs won but always pushes a main into areasDone. Next boss depth uses that length. Confirm whether depth means attempts or victories.
- **E7.35** [L8923,8956,10905,13160–13195,14853–14861,19631–19638](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L8923) · Room-specific timers call failure, survival can instead succeed. No global escalation clock assumed.
- **E7.36** [L8923–8956,14853–14861,27963–27976](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L8923) · Compare objective HUD and resolution at limit minus one frame, limit and plus one frame.
- **E7.37** [L7485–7492,7563–7574,7724–7786,7925–7953,27422–27459,27573–27605](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L7485) · multiChance, directCharms, strike, tickBurn and tickShock handle proc sources. pickList and rerollPick govern hands.
- **E7.38** [L27408–27416,27422–27449,27713](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L27408) · Filtering for stock occurs after recording the Duo. Persist only visible offers and prevent preview calls consuming discovery.
- **E7.39** [L21358–21379,21331–21345,20949–20952,20991–21001,20902–20918,27451–27459](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L21358) · Refund removes ranks and receipts, not discoveries. renderBook uses actual arrays. wkWiden tracks wideNow. applyMeta sets g.wk after starter.
- **E7.40** [L25742–25758,22536–22549,22234–22243](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L25742) · Inspect command ordering with delayed inputs and different host ranks.

### 8 · Votes

| ID | Status | Requirement | Trace | Job |
|---|---|---|---|---|
| 08.01 | 🟣 | Shared base map | E8.1 | P0-13 |
| 08.02 | 🟣 | Shared ordinary door selection | E8.1 | P0-13 |
| 08.03 | 🔴 | Two-seat guest tie | E8.2 | P0-13 |
| 08.04 | 🔴 | Three-seat majority | E8.2 | P0-13 |
| 08.05 | 🔴 | Four-seat guest-backed tie | E8.2 | P0-13 |
| 08.06 | 🔴 | Revision-bound vote and one transition | E8.2 | P0-13 |
| 08.07 | 🔴 | Rejoin during pending vote | E8.2 | P0-13 |
| 08.08 | ⚪ | Equally supported guest ties and no-majority policy | E8.3 | P0-13 |

- **E8.1** [L20374–20382,7428–7448,27899–27910,25729–25759,7420–7434](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L20374) · mapWanted rejects online and co-op. moverP selects one standing mover. rbCmd has no shared ballot.
- **E8.2** [L25729–25759,27899–27910](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L25729) · No ballot state or eligible-voter resolution on those paths. tests/nav.cjs lines 1–4 is a pilot pathfinder.
- **E8.3** [L25729–25759](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L25729) · Open design. Do not silently use host precedence.

### 9 · Integrated proof

| ID | Status | Requirement | Trace | Job |
|---|---|---|---|---|
| 09.01 | ✅ | Public HTML identity check | E9.1 | P2-14 |
| 09.02 | 🔵 | Solo regressions | E9.2 | P2-14 |
| 09.03 | 🔵 | Workshop regressions | E9.2 | P2-14 |
| 09.04 | 🔵 | Charm and Duo regressions | E9.2 | P2-14 |
| 09.05 | 🔵 | Graph invariants and complete short run | E9.2 | P2-14 |
| 09.06 | 🔵 | Maximum run | E9.2 | P2-14 |
| 09.07 | 🔵 | Co-op and multiplayer regression matrix | E9.2 | P2-14 |
| 09.08 | 🔵 | Public guest joins and plays | E9.2 | P2-14 |
| 09.09 | 🔵 | Time to synergy and first Duo | E9.2 | P2-14 |
| 09.10 | 🔵 | Healing and damage | E9.2 | P2-14 |
| 09.11 | 🔵 | Fight duration | E9.2 | P2-14 |
| 09.12 | 🔵 | Shards per minute | E9.2 | P2-14 |
| 09.13 | 🔵 | Independent per-mode pass and failure report | E9.2 | P2-14 |

- **E9.1** [L737,995–996](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L737) · Network build 3. Binary comparison and hash below. This establishes artifact content only.
- **E9.2** [L7105–7137,26091–26156](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L7105) · Harness inventory in Testing 1. No results credited from scripts, proposals or commit messages.

### 10 · World and routing

| ID | Status | Requirement | Trace | Job |
|---|---|---|---|---|
| 10.01 | ✅ | Baird Brawl Inc. identity | E10.1 | P1-15 |
| 10.02 | ✅ | Win and defeat outcomes | E10.1 | P1-15 |
| 10.03 | ✅ | Preserve profile keys | E10.1 | P1-15 |
| 10.04 | ✅ | Retain Trial Halls and Trap Vault as zones | E10.1 | P1-15 |
| 10.05 | ✅ | No forbidden standalone reward or obsolete nodes | E10.1 | P1-15 |
| 10.06 | 🔴 | Fortune 500 skyscraper framing | E10.2 | P1-15 |
| 10.07 | 🔴 | Ordinary and yōkai employee identities | E10.2 | P1-15 |
| 10.08 | 🔴 | Independent species, job and seniority | E10.2 | P1-15 |
| 10.09 | 🔴 | Promotion progression toward CEO | E10.2 | P1-15 |
| 10.10 | 🔴 | Node and Assignment vocabulary | E10.2 | P1-15 |
| 10.11 | 🔴 | Policework mapping | E10.2 | P1-15 |
| 10.12 | 🔴 | Firefighting mapping | E10.2 | P1-15 |
| 10.13 | 🔴 | Extermination mapping | E10.2 | P1-15 |
| 10.14 | 🔴 | Manager tier presentation | E10.2 | P1-15 |
| 10.15 | 🔴 | Director tier presentation | E10.2 | P1-15 |
| 10.16 | 🔴 | Chief Executive designation for Chairman | E10.2 | P1-15 |
| 10.17 | 🔴 | Distinct reserved Founder tier | E10.2 | P1-15 |
| 10.18 | ⚪ | Employee of the Month | E10.3 | P1-15 |
| 10.19 | ⚪ | Drum profession choice | E10.3 | P1-15 |
| 10.20 | ⚪ | Exact career gates | E10.3 | P1-15 |
| 10.21 | ⚪ | Founder fight and ending | E10.3 | P1-15 |
| 10.22 | 🟣 | Branch between Managers | E10.4 | P0-16 |
| 10.23 | 🟣 | Branch or converge Directors | E10.4 | P0-16 |
| 10.24 | 🟣 | Choices matter beyond next fight | E10.4 | P0-16 |
| 10.25 | 🟣 | Meaningful preparation before first Director | E10.4 | P0-16 |
| 10.26 | 🟣 | Meaningful preparation before final | E10.4 | P0-16 |
| 10.27 | 🟠 | Profession-linked opponents | E10.5 | P0-16 |
| 10.28 | 🟠 | No repeated same-tier opponent | E10.5 | P0-16 |
| 10.29 | 🟠 | Opening merchant access | E10.5 | P0-16 |
| 10.30 | 🟠 | Connected path and opponent preview | E10.5 | P0-16 |
| 10.31 | 🔴 | Danger preview | E10.6 | P0-16 |
| 10.32 | 🔴 | Alternative corporate Directors | E10.6 | P0-16 |
| 10.33 | 🔴 | Separate generated, reachable and visited service accounting | E10.6 | P0-16 |
| 10.34 | ⚪ | Exact opening service frequencies | E10.7 | P0-16 |

- **E10.1** [L19606–19612,19900–19903,20748–20773,20920–20931](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L19606) · Title and Chairman result, stable Workshop migration and six-kind allowlist. No Cache, Mentor, Transformation, Trial, Shrine, Vault or Wager destination.
- **E10.2** [L19779–19797,19900–19903,20390–20408,20781,20920–20931](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L19779) · stopName and mapLook use zones, mini, boss and Chairman. Profile tracks runs and wins without company roles or promotion model.
- **E10.3** [L21639–21665](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L21639) · No extra mandatory boss required. CEO promotion specifics open.
- **E10.4** [L19978–19982,20028–20046,20226–20229](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L19978) · build links all parents to a single fight. nextFight uses row[0]. Zero-stretch gaps generate merchant-only alternatives.
- **E10.5** [L19980–19983,20028–20035,19804–19812,7193–7206,20316–20341,20390–20417](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L19980) · Opt-in route shuffles independent eight-entry pools, begins at stall and previews links via SVG. Up to five minis and four mains fit, one alternate pool per tier still needs design.
- **E10.6** [L19901–19903,20390–20408,19847–19854](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L19901) · Catalog maps eight zone IDs only. SVG names and visit log do not provide risk or service reachability reports.
- **E10.7** [L19978–19982](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L19978) · Exploratory targets only. Current named P3 service types generated and reachable are all zero. Actual visits unmeasured. Merchant is separate.

### 11 · Services and history

| ID | Status | Requirement | Trace | Job |
|---|---|---|---|---|
| 11.01 | 🔴 | Break Room Node | E11.1 | P1-17 |
| 11.02 | 🔴 | Unconditional safety | E11.1 | P1-17 |
| 11.03 | 🔴 | One partial heal | E11.1 | P1-17 |
| 11.04 | 🔴 | Exactly three activities | E11.1 | P1-17 |
| 11.05 | 🔴 | Always Take a Nap | E11.1 | P1-17 |
| 11.06 | 🔴 | Two rotating extras | E11.1 | P1-17 |
| 11.07 | 🔴 | Coffee temporary speed | E11.1 | P1-17 |
| 11.08 | 🔴 | Lunch run max HP | E11.1 | P1-17 |
| 11.09 | 🔴 | Bulletin Board intel | E11.1 | P1-17 |
| 11.10 | 🔴 | One choice or leave | E11.1 | P1-17 |
| 11.11 | 🔴 | Permanent amenity hooks | E11.1 | P1-17 |
| 11.12 | ✅ | Merchant Powers | E11.2 | P1-18 |
| 11.13 | ✅ | Merchant Charms | E11.2 | P1-18 |
| 11.14 | ✅ | Consumables and recovery | E11.2 | P1-18 |
| 11.15 | ✅ | Escalating reroll price | E11.2 | P1-18 |
| 11.16 | ✅ | Charm sales | E11.2 | P1-18 |
| 11.17 | ✅ | Inventory and affordability checks | E11.2 | P1-18 |
| 11.18 | 🔴 | Utility Closet identity | E11.3 | P1-18 |
| 11.19 | 🔴 | Eligible Inspiration stock | E11.3 | P1-18 |
| 11.20 | 🔴 | Eligible Mastery stock | E11.3 | P1-18 |
| 11.21 | 🔴 | One special under-counter deal | E11.3 | P1-18 |
| 11.22 | 🔴 | Later reservation | E11.3 | P1-18 |
| 11.23 | 🔴 | Buyback tracking | E11.3 | P1-18 |
| 11.24 | 🟡 | Personal merchant ownership | E11.4 | P1-18 |
| 11.25 | 🟡 | Store real declined alternatives | E11.5 | P0-19 |
| 11.26 | 🔴 | Acquisition link | E11.6 | P0-19 |
| 11.27 | 🔴 | Personal source and cost | E11.6 | P0-19 |
| 11.28 | 🔴 | Tier and ownership | E11.6 | P0-19 |
| 11.29 | 🔴 | Dependencies and version | E11.6 | P0-19 |
| 11.30 | 🔴 | Saved history | E11.6 | P0-19 |
| 11.31 | 🔴 | Secret or puzzle access | E11.6 | P0-19 |
| 11.32 | 🔴 | Reclaim against owned item | E11.6 | P0-19 |
| 11.33 | 🔴 | Rebuild equivalent quantity | E11.6 | P0-19 |
| 11.34 | 🔴 | Rebuild equivalent type | E11.6 | P0-19 |
| 11.35 | 🔴 | Rebuild cost budget | E11.6 | P0-19 |
| 11.36 | 🔴 | Preview and cancel | E11.6 | P0-19 |
| 11.37 | 🔴 | Family and Duo revalidation | E11.6 | P0-19 |
| 11.38 | 🔴 | Charm capacity validation | E11.6 | P0-19 |
| 11.39 | 🔴 | Prevent resale and repeat value | E11.6 | P0-19 |
| 11.40 | 🔴 | Legacy rebuild without invented history | E11.6 | P0-19 |
| 11.41 | 🔴 | Isolate permanent refunds | E11.6 | P0-19 |

- **E11.1** [L19901–19903,20272–20286,19814–19839,27720–27734](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L19901) · Only merchant dispatch and shop healing. No safe activity handler, stock or persistence.
- **E11.2** [L27695–27734,27807–27832](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L27695) · rollStock, buyHeal, buy, sellSel and reroll operate in existing shop.
- **E11.3** [L19901–19903,20272–20286,19814–19839,27710–27718,27823–27832](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L19901) · rollStock offers Charm, Power and boost plus conditional Workshop listings. sellSel removes without a buyback ledger.
- **E11.4** [L22470–22477,22522–22549,27698–27706](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L22470) · Personal stock and wallets now work through nx and BKEYS. Recovery purchases and costs still share state.
- **E11.5** [L20774–20796,21002–21021,27642–27683](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L20774) · wkPassed keeps at most eight eligible Charm hands with a purchased blueprint. It clears after listing and records no acquisition link.
- **E11.6** [L20774–20796,21002–21021,27642–27683,21358–21380](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L20774) · No history schema, service or respec transaction. wkRefund only returns permanent ranks.

### 12 · R&D and Lounge

| ID | Status | Requirement | Trace | Job |
|---|---|---|---|---|
| 12.01 | 🔴 | R&D destination | E12.1 | P1-20 |
| 12.02 | 🔴 | Three distinct legal procedures when feasible | E12.1 | P1-20 |
| 12.03 | 🔴 | Fewer when constrained | E12.1 | P1-20 |
| 12.04 | 🔴 | Decline | E12.1 | P1-20 |
| 12.05 | 🔴 | One confirmed operation | E12.1 | P1-20 |
| 12.06 | 🔴 | No mandatory currency | E12.1 | P1-20 |
| 12.07 | 🔴 | Sacrifice destroys to strengthen | E12.1 | P1-20 |
| 12.08 | 🔴 | Equivalent cross-family Conversion | E12.1 | P1-20 |
| 12.09 | 🔴 | Compatible randomized Experimentation | E12.1 | P1-20 |
| 12.10 | 🔴 | Disclosed risk | E12.1 | P1-20 |
| 12.11 | 🔴 | Refine chosen property | E12.1 | P1-20 |
| 12.12 | 🔴 | Consequence preview | E12.1 | P1-20 |
| 12.13 | 🔴 | Preserve caps and trigger limits | E12.1 | P1-20 |
| 12.14 | 🔴 | Preserve Duo legality | E12.1 | P1-20 |
| 12.15 | ⚪ | Transference | E12.2 | P1-20 |
| 12.16 | ⚪ | Replication | E12.2 | P1-20 |
| 12.17 | ⚪ | Fusion as R&D procedure | E12.2 | P1-20 |
| 12.18 | 🔴 | Restricted early Lounge | E12.3 | P1-21 |
| 12.19 | 🔴 | Visible locked access | E12.3 | P1-21 |
| 12.20 | 🔴 | Earned admission without consuming an exit | E12.3 | P1-21 |
| 12.21 | 🔴 | Exactly three privileges | E12.3 | P1-21 |
| 12.22 | 🔴 | Insider Information reveals rewards and encounters | E12.3 | P1-21 |
| 12.23 | 🔴 | Corporate Restructuring changes future options | E12.3 | P1-21 |
| 12.24 | 🔴 | Preferential Treatment exclusive benefit | E12.3 | P1-21 |
| 12.25 | 🔴 | Revalidate paths and counts | E12.3 | P1-21 |
| 12.26 | 🔴 | Revalidate pending events, secret links and votes | E12.3 | P1-21 |
| 12.27 | 🔴 | Protect settled Nodes | E12.3 | P1-21 |
| 12.28 | 🔴 | Personal versus group scope | E12.3 | P1-21 |
| 12.29 | ⚪ | Exact Lounge career gate | E12.4 | P1-21 |

- **E12.1** [L19901–19903,20272–20286,19814–19839,27380–27405,27642–27650](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L19901) · canTake and gainPower gate acquisitions. No procedure selection, destructive edit or preview.
- **E12.2** [L19901–19903,20272–20286,19814–19839](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L19901) · Experiments and deferred Fusion are distinct from Mothlight chest fusion.
- **E12.3** [L19901–19903,20272–20286,19814–19839,20073–20164](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L19901) · Static graph validator has no Lounge unlock, privilege or mutation caller. No Networking or Executive Order required.
- **E12.4** [L19901–19903,20272–20286,19814–19839](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L19901) · Event pass is one example.

### 13 · Mystery

| ID | Status | Requirement | Trace | Job |
|---|---|---|---|---|
| 13.01 | 🔴 | Question-mark destination | E13.1 | P1-22 |
| 13.02 | 🔴 | Encounters | E13.1 | P1-22 |
| 13.03 | 🔴 | Dilemmas | E13.1 | P1-22 |
| 13.04 | 🔴 | Contracts | E13.1 | P1-22 |
| 13.05 | 🔴 | Discoveries | E13.1 | P1-22 |
| 13.06 | 🔴 | Wildcards | E13.1 | P1-22 |
| 13.07 | 🔴 | Prefer unseen | E13.1 | P1-22 |
| 13.08 | 🔴 | No same-run repeat | E13.1 | P1-22 |
| 13.09 | 🔴 | Remaining reachable targets | E13.1 | P1-22 |
| 13.10 | 🔴 | Capability and prior-choice checks | E13.1 | P1-22 |
| 13.11 | 🔴 | Decline material risk | E13.1 | P1-22 |
| 13.12 | 🔴 | Ability and Charm conditions | E13.1 | P1-22 |
| 13.13 | 🔴 | Resource conditions | E13.1 | P1-22 |
| 13.14 | 🔴 | Profession, rank and knowledge conditions | E13.1 | P1-22 |
| 13.15 | 🔴 | Immediate effect | E13.2 | P1-22 |
| 13.16 | 🔴 | Temporary effect | E13.2 | P1-22 |
| 13.17 | 🔴 | Run-long effect | E13.2 | P1-22 |
| 13.18 | 🔴 | Persistent discovery or unlock | E13.2 | P1-22 |
| 13.19 | 🔴 | Stable effect ID and prerequisites | E13.2 | P1-22 |
| 13.20 | 🔴 | Expiration | E13.2 | P1-22 |
| 13.21 | 🔴 | Cancellation | E13.2 | P1-22 |
| 13.22 | 🔴 | Exactly-once resolution | E13.2 | P1-22 |
| 13.23 | 🔴 | Invalid target recovery | E13.2 | P1-22 |
| 13.24 | 🔴 | Return committed equipment | E13.2 | P1-22 |
| 13.25 | 🔴 | Delayed payoff | E13.2 | P1-22 |
| 13.26 | 🔴 | Recurring character | E13.2 | P1-22 |
| 13.27 | 🔴 | Brief skippable interaction | E13.2 | P1-22 |

- **E13.1** [L19901–19903,20272–20286,19814–19839](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L19901) · No Mystery pool or choice dispatch in KINDS, toRoute or enterStop.
- **E13.2** [L20774–20796,21002–21021,27642–27683](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L20774) · No event ledger in run grants or profile snapshot. Illustrative whistleblower, delivery and elevator stories are optional.

### 14 · Optional difficulty

| ID | Status | Requirement | Trace | Job |
|---|---|---|---|---|
| 14.01 | 🔴 | Wager from first eligible Room | E14.1 | P1-23 |
| 14.02 | 🔴 | Compatible achievable objective | E14.1 | P1-23 |
| 14.03 | 🔴 | Disclose stake and return | E14.1 | P1-23 |
| 14.04 | 🔴 | Personal acceptance and settlement | E14.1 | P1-23 |
| 14.05 | 🔴 | Overtime after first Assignment | E14.2 | P1-23 |
| 14.06 | 🔴 | Replace one Assignment | E14.2 | P1-23 |
| 14.07 | 🔴 | Keep three to five rooms | E14.2 | P1-23 |
| 14.08 | 🔴 | Profession-specific change | E14.2 | P1-23 |
| 14.09 | 🔴 | Preview danger and higher payout | E14.2 | P1-23 |
| 14.10 | 🔴 | Preserve normal alternative | E14.2 | P1-23 |
| 14.11 | 🔴 | Ordinary opponent defeat gate | E14.3 | P1-23 |
| 14.12 | 🔴 | Review preview and opt-in | E14.3 | P1-23 |
| 14.13 | 🔴 | Manager Review example | E14.3 | P1-23 |
| 14.14 | 🔴 | Director Review example | E14.3 | P1-23 |
| 14.15 | 🔴 | Chief Review example | E14.3 | P1-23 |
| 14.16 | 🔴 | Changed mechanics by opponent | E14.3 | P1-23 |
| 14.17 | 🔴 | Compensation preview | E14.3 | P1-23 |
| 14.18 | 🔴 | Discovery combinations | E14.3 | P1-23 |
| 14.19 | 🔴 | Compatible stacking | E14.3 | P1-23 |
| 14.20 | 🔴 | Reject contradictions | E14.3 | P1-23 |
| 14.21 | 🔴 | Group escalation ballot | E14.3 | P1-23 |
| 14.22 | 🔴 | Exactly-once compensation | E14.3 | P1-23 |

- **E14.1** [L3921–3934,19598–19639,19901–19903](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L3921) · rollTwist has no player stake or contract. Trial pacts are separate.
- **E14.2** [L19901–19903,20272–20286,19814–19839,29026](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L19901) · Overtime Contract is an invasion item. No Assignment escalation field or loader.
- **E14.3** [L3921–3934,19598–19639,19901–19903,20857–20885](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L3921) · No reviewed encounter variant or risk settlement. Workshop marks only record distinct mains.

### 15 · Discovery and Crossroads

| ID | Status | Requirement | Trace | Job |
|---|---|---|---|---|
| 15.01 | 🔴 | Accessible secrets | E15.1 | P1-24 |
| 15.02 | 🔴 | Intermediate secrets | E15.1 | P1-24 |
| 15.03 | 🔴 | Obscure secrets | E15.1 | P1-24 |
| 15.04 | 🔴 | Knowledge-first access | E15.1 | P1-24 |
| 15.05 | 🔴 | Explicit progression gates | E15.1 | P1-24 |
| 15.06 | 🔴 | Discovery retained on failure | E15.1 | P1-24 |
| 15.07 | 🔴 | Procedural Proficiency | E15.1 | P1-24 |
| 15.08 | 🔴 | Execution Mastery | E15.1 | P1-24 |
| 15.09 | 🔴 | Reachable clues and solutions | E15.1 | P1-24 |
| 15.10 | 🔴 | Solo alternative | E15.1 | P1-24 |
| 15.11 | 🔴 | Observation puzzle | E15.1 | P1-24 |
| 15.12 | 🔴 | Interaction or execution puzzle | E15.1 | P1-24 |
| 15.13 | 🔴 | Multi-run clue | E15.1 | P1-24 |
| 15.14 | 🔴 | Hidden Node reveal | E15.2 | P1-24 |
| 15.15 | 🔴 | Hidden Connection edge | E15.2 | P1-24 |
| 15.16 | 🔴 | Detour with intended return | E15.2 | P1-24 |
| 15.17 | 🔴 | Hidden Replacement with equivalent duties | E15.2 | P1-24 |
| 15.18 | 🔴 | Discovered Assignment shortcut | E15.2 | P1-24 |
| 15.19 | 🔴 | No skipped payout | E15.2 | P1-24 |
| 15.20 | 🔴 | No skipped progression | E15.2 | P1-24 |
| 15.21 | 🔴 | No skipped Wager | E15.2 | P1-24 |
| 15.22 | 🔴 | Keep mandatory fights | E15.2 | P1-24 |
| 15.23 | 🔴 | Separate skipped and cleared counts | E15.2 | P1-24 |
| 15.24 | 🔴 | Reusable milestone hook | E15.2 | P1-24 |
| 15.25 | ⚪ | Endless mode | E15.3 | P1-24 |
| 15.26 | ⚪ | Formal speedrun categories | E15.3 | P1-24 |
| 15.27 | ✅ | Mundane gateway and direct departure | E15.4 | P1-25 |
| 15.28 | ✅ | Progression-gated permanent refunds | E15.4 | P1-25 |
| 15.29 | 🔴 | Multiple unlockable Crossroads variants | E15.5 | P1-25 |
| 15.30 | 🔴 | Mundane variant fallback after unlock | E15.5 | P1-25 |
| 15.31 | 🔴 | Persistent environmental accomplishments | E15.5 | P1-25 |
| 15.32 | 🔴 | Rescued employees | E15.5 | P1-25 |
| 15.33 | 🔴 | Persistent discoveries in scenery | E15.5 | P1-25 |
| 15.34 | 🔴 | Visible evolution across runs | E15.5 | P1-25 |
| 15.35 | 🔴 | Retain exits without extra node or forced visit | E15.5 | P1-25 |

- **E15.1** [L7193–7206,27899–27910,20781,21064–21077](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L7193) · Workshop blueprint triggers are known milestones. No tiered puzzle generator, solution or mastery state.
- **E15.2** [L19970–20042,20222–20260,19847–19863](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L19970) · Generated graph and choose require fixed edges. No reveal, skip or transformed path state.
- **E15.3** [L19891–19903](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L19891) · Phase 7.
- **E15.4** [L7193–7206,27899–27910,20870–20875,21384–21416](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L7193) · enterHub permits leaving without a purchase. Workshop uses distinct bosses.
- **E15.5** [L7193–7206,27899–27910,20781](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L7193) · No variant selector or persistent hub state. Records, Maintenance and HR are examples.

### 16 · Encounters and records

| ID | Status | Requirement | Trace | Job |
|---|---|---|---|---|
| 16.01 | 🔴 | Disguised employees | E16.1 | P1-26 |
| 16.02 | 🔴 | Supernatural encounters | E16.1 | P1-26 |
| 16.03 | 🔴 | Recurring NPC progression | E16.1 | P1-26 |
| 16.04 | 🔴 | Friendly mimic | E16.1 | P1-26 |
| 16.05 | 🔴 | Mischievous mimic | E16.1 | P1-26 |
| 16.06 | 🔴 | Hostile mimic | E16.1 | P1-26 |
| 16.07 | 🔴 | Observable tells | E16.1 | P1-26 |
| 16.08 | 🔴 | Break Room exclusion | E16.1 | P1-26 |
| 16.09 | 🔴 | Secret management | E16.2 | P1-26 |
| 16.10 | 🔴 | Compatible replacement counts once | E16.2 | P1-26 |
| 16.11 | 🔴 | Optional extra cannot double-count | E16.2 | P1-26 |
| 16.12 | 🔴 | Repeatable distinct reward | E16.2 | P1-26 |
| 16.13 | 🔴 | First-time unlock | E16.2 | P1-26 |
| 16.14 | 🔴 | Exclusive Power support | E16.2 | P1-26 |
| 16.15 | 🔴 | Exclusive Charm support | E16.2 | P1-26 |
| 16.16 | 🔴 | Cosmetic rewards | E16.2 | P1-26 |
| 16.17 | 🔴 | Permanent discoveries | E16.2 | P1-26 |
| 16.18 | 🔴 | Live versus pending content inventory | E16.2 | P1-26 |
| 16.19 | 🟡 | Employee Profile | E16.3 | P1-27 |
| 16.20 | 🟡 | Recipe Book inside Personnel File | E16.3 | P1-27 |
| 16.21 | 🟡 | Employment History | E16.3 | P1-27 |
| 16.22 | 🔴 | Crossroads entry | E16.4 | P1-27 |
| 16.23 | 🔴 | Pause entry | E16.4 | P1-27 |
| 16.24 | 🔴 | Performance Reviews section | E16.4 | P1-27 |
| 16.25 | 🔴 | Training Manual | E16.4 | P1-27 |
| 16.26 | 🔴 | Employee Directory | E16.4 | P1-27 |
| 16.27 | 🔴 | Management Directory | E16.4 | P1-27 |
| 16.28 | 🔴 | Corporate Assets | E16.4 | P1-27 |
| 16.29 | 🔴 | Confidential Files | E16.4 | P1-27 |
| 16.30 | 🔴 | Public visibility | E16.4 | P1-27 |
| 16.31 | 🔴 | Classified hints | E16.4 | P1-27 |
| 16.32 | 🔴 | Redactions | E16.4 | P1-27 |
| 16.33 | 🔴 | Unlisted entries | E16.4 | P1-27 |
| 16.34 | 🔴 | No leaks via labels or totals | E16.4 | P1-27 |
| 16.35 | 🟡 | Career accomplishments | E16.5 | P1-27 |
| 16.36 | 🔴 | Combat accomplishments | E16.5 | P1-27 |
| 16.37 | 🟡 | Professional accomplishments | E16.5 | P1-27 |
| 16.38 | 🟡 | Experimental accomplishments | E16.5 | P1-27 |
| 16.39 | 🔴 | Exploration accomplishments | E16.5 | P1-27 |
| 16.40 | 🔴 | Investigation accomplishments | E16.5 | P1-27 |
| 16.41 | 🔴 | Social accomplishments | E16.5 | P1-27 |
| 16.42 | 🟡 | Management accomplishments | E16.5 | P1-27 |
| 16.43 | 🔴 | Overtime accomplishments | E16.5 | P1-27 |
| 16.44 | 🔴 | Efficiency accomplishments | E16.5 | P1-27 |
| 16.45 | 🔴 | Cooperation accomplishments | E16.5 | P1-27 |
| 16.46 | 🔴 | Competitive accomplishments | E16.5 | P1-27 |
| 16.47 | 🔴 | Content rewards by accomplishment | E16.6 | P1-27 |
| 16.48 | 🔴 | Functionality rewards by accomplishment | E16.6 | P1-27 |
| 16.49 | 🔴 | Cosmetic awards | E16.6 | P1-27 |
| 16.50 | 🔴 | Prestige accolades | E16.6 | P1-27 |
| 16.51 | ✅ | Permanent raw stats concentrated in Workshop | E16.7 | P1-27 |
| 16.52 | 🔴 | Optional investigation path | E16.8 | P1-28 |
| 16.53 | 🔴 | Linked clues across runs | E16.8 | P1-28 |
| 16.54 | 🔴 | Visible progress | E16.8 | P1-28 |
| 16.55 | 🔴 | Recover missed clues | E16.8 | P1-28 |
| 16.56 | 🔴 | Progress without blocking promotions | E16.8 | P1-28 |
| 16.57 | ⚪ | Founder explanation | E16.9 | P1-28 |
| 16.58 | ⚪ | Investigation ending | E16.9 | P1-28 |
| 16.59 | ⚪ | Final investigation reward | E16.9 | P1-28 |

- **E16.1** [L19901–19903,20272–20286,19814–19839,7193–7206](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L19901) · No NPC or mimic encounter state, placement rules or associated tell dispatch.
- **E16.2** [L19847–19863,19900–19903,20857–20885,27484–27489](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L19847) · Standard boss pools and spoils only. Both accounting rules recorded, either encounter form may demonstrate the feature.
- **E16.3** [L21269–21345,20781,28188–28204](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L21269) · Existing appearance, recipe records and aggregate wins and runs are reusable. No Personnel File container or timeline.
- **E16.4** [L21310–21345,28073,28188–28204,20781](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L21310) · showScreen, fillPause and renderWorkshop provide no dossier navigation or disclosure policy.
- **E16.5** [L21310–21345,28073,28188–28204,20781,21056–21077](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L21310) · Wins, boss marks, recipes and specific zone flags exist independently. No categorized accomplishment settlement or presentation.
- **E16.6** [L21310–21345,28073,28188–28204,20781](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L21310) · Workshop reveals paid upgrades. No general award catalog or claims.
- **E16.7** [L20679–20701,20902–20918](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L20679) · applyMeta reads Workshop levels.
- **E16.8** [L21310–21345,28073,28188–28204,20781](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L21310) · Profile and UI lack investigation records and clue chain.
- **E16.9** [L21310–21345,28073,28188–28204,20781](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L21310) · Deliberately open.

### 17 · Integration and recovery

| ID | Status | Requirement | Trace | Job |
|---|---|---|---|---|
| 17.01 | ✅ | Frame rollback machinery | E17.1 | P0-29 |
| 17.02 | ✅ | Temporary campaign link grace | E17.1 | P0-29 |
| 17.03 | ✅ | Guest waits for next run when joining late | E17.1 | P0-29 |
| 17.04 | 🟡 | Authoritative payment and offer identities | E17.2 | P0-29 |
| 17.05 | 🟡 | Map revision and transition continuity | E17.2 | P0-29 |
| 17.06 | 🟡 | Personal profile isolation | E17.2 | P0-29 |
| 17.07 | 🔴 | Shared consequence votes | E17.3 | P0-29 |
| 17.08 | 🔴 | Shared risk votes | E17.3 | P0-29 |
| 17.09 | 🔴 | Personal respec, activity and Wager ownership | E17.3 | P0-29 |
| 17.10 | 🔴 | Stable unlock and event outcomes | E17.3 | P0-29 |
| 17.11 | 🔴 | Mixed-progression access policy | E17.3 | P0-29 |
| 17.12 | 🔴 | Refresh restores live campaign seed and position | E17.3 | P0-29 |
| 17.13 | 🔴 | Recover pending offers and obligations | E17.3 | P0-29 |
| 17.14 | 🔴 | Separate persistent discovery history | E17.3 | P0-29 |
| 17.15 | 🔵 | Campaign transport and relay fallback | E17.4 | P0-29 |
| 17.16 | 🔵 | Disconnect and rejoin continuity | E17.4 | P0-29 |
| 17.17 | 🔵 | Device synchronization without drift | E17.4 | P0-29 |
| 17.18 | 🔵 | Simultaneous independent routes under load | E17.4 | P0-29 |
| 17.19 | ✅ | Existing keyboard input | E17.5 | P1-30 |
| 17.20 | ✅ | Touch input and HUD | E17.5 | P1-30 |
| 17.21 | ✅ | Pause return for existing play | E17.5 | P1-30 |
| 17.22 | 🔴 | New service UI and return paths | E17.6 | P1-30 |
| 17.23 | 🔵 | Physical mobile layout and performance | E17.7 | P1-30 |
| 17.24 | 🔵 | Camera, touch and focus recovery | E17.7 | P1-30 |

- **E17.1** [L25428–25502,25824–25899,26070–26089,26316,27255–27259](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L25428) · rbSave and rbLoad support rollback. rbWatch extends PvP hold to 20 seconds. Lobby explains next-run entry.
- **E17.2** [L25729–25759,20232–20238,20832–20854](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L25729) · Pick serials and event keys exist. Ordinary shop actions rely on stock index and ID. No complete transaction record across refresh.
- **E17.3** [L20346–20382,20777–20788,25729–25759,30713–30727](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L20346) · Profile omits world and event state. Quick host resume belongs to Online. No shared P3 decision packet or profile merge.
- **E17.4** [L23682–23687,23937–23965,24230–24281,25961–26089](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L23682) · Inspect peer, fallback, lost input and confirmed state independently of quick Online.
- **E17.5** [L6880–6893,28188–28320,28358–28392,25685–25704](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L6880) · kbDown and pointer handlers supply normal controls, rbSample feeds online play.
- **E17.6** [L19901–19903,20272–20286,19814–19839,28073,28188–28204](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L19901) · No added service panels to bind or dismiss.
- **E17.7** [L27972–27987,28188–28392](https://github.com/Skuhm/Baird-Bash-Inc./blob/ef003e58c6f4aaa122b40148fd1dda86f748cd7b/index.html#L27972) · Handlers and layout preferences cannot establish device usability.

## Combat catalog · Task 7 detail

Each row traces the implemented campaign definition to representative consumers. These checks cover static wiring only. All exact numeric outcomes, activation conditions and combinations require runtime checks. Shared counter ownership and the rival-hit exception above apply across this catalog.

- Powers, rule changers, evolutions and Duos use canTake → powerChoices → pickList → choose → gainPower (27380–27391, 27422–27450, 27573–27585, 27642–27682). Mothlight uses swFuse (16867–16876). Inspect cardHTML 27542–27518.
- Inspiration and Mastery use newRun or giftChoices → gainInsp or gainMast (7136–7137, 27490–27509). Charms use charmChoices → takeCharmCard or buy (27452–27459, 7072–7082, 27807–27822). Guest paths use guestChoose and guestShopCmd (22487–22549).
- calcHit 7518–7542 evaluates ordered Charm functions. strike 7724–7789 takes a pre-hit snapshot, debits costs and resolves events. Follow directCharms 7568, synPre 7597, synDebit 7609, synResolve 7624, dashCross 7683, addStatus 7810, updateEchoes 7890 and updateStatus 7907. First-contact bits use local slots. Backbeat is separately priced at 20949 and fired at 7779.

| Status | Type | Item and ID | Definition | Effect lines in index.html |
|---|---|---|---:|---|
| ✅ | Power | Hot Streak `hot` | 1081 | 7478 |
| ✅ | Power | Flare Finisher `flare` | 1083 | 7791 |
| ✅ | Power | Fire Trail `trail` | 1085 | 8355, 8895, 9190, 9197, 9992, 11764 |
| ✅ | Power | Fury `fury` | 1087 | 7501 |
| ✅ | Power | Searing Crits `searing` | 1089 | 7484 |
| ✅ | Power | Flashpoint `flash` | 1091 | 7769 |
| ✅ | Power | Kindling `kindling` | 1093 | 7479 |
| ✅ | Power | Riptide `riptide` | 1096 | 7486, 7792 |
| ✅ | Power | Undertow `undertow` | 1098 | 8486, 8487, 11772 |
| ✅ | Power | Splash `splash` | 1100 | 7765 |
| ✅ | Power | Still Water `still` | 1102 | 7528, 7558 |
| ✅ | Power | Downpour `downpour` | 1104 | 7749 |
| ✅ | Power | Chill `chill` | 1106 | 7655, 7819, 7822, 7832 |
| ✅ | Power | Flash Freeze `freeze` | 1108 | 7839, 7842 |
| ✅ | Power | Adrenaline `adren` | 1111 | 7502, 7878 |
| ✅ | Power | First Strike `first` | 1113 | 7503 |
| ✅ | Power | Shadow Step `step` | 1115 | 7571, 7695, 7786, 7815, 7824, 8015 |
| ✅ | Power | Extra Dodge `dodge` | 1117 | 8326, 10072, 14961, 27648 |
| ✅ | Power | Backstab `backstab` | 1119 | 7535 |
| ✅ | Power | Pressure `pressure` | 1121 | 7793 |
| ✅ | Power | Executioner `exec` | 1123 | 7536 |
| ✅ | Power | Glass Edge `glass` | 1125 | 7504, 8085 |
| ✅ | Power | Live Wire `wire` | 1128 | 7766 |
| ✅ | Power | Thunder Stomp `tstomp` | 1130 | 7775, 7777 |
| ✅ | Power | Capacitor `cap` | 1132 | 7731, 7885, 7886 |
| ✅ | Power | Chain Lightning `chain` | 1134 | 7806 |
| ✅ | Power | Overload `overload` | 1136 | 7800, 7943 |
| ✅ | Power | Deep Charge `deep` | 1138 | 7480 |
| ✅ | Duo | Steam `steam` | 1142 | 7807 |
| ✅ | Duo | Snuff Out `snuff` | 1144 | 7785 |
| ✅ | Duo | Overheat `overheat` | 1146 | 7481 |
| ✅ | Duo | Riptide Dance `dance` | 1148 | 7488 |
| ✅ | Duo | Shatter `shatter` | 1150 | 7841, 7967 |
| ✅ | Duo | Static Step `sstep` | 1152 | 7783 |
| ✅ | Duo | Boilover `boilover` | 1155 | 7599 |
| ✅ | Duo | Redline `redline` | 1157 | 7602 |
| ✅ | Duo | Ignition `ignition` | 1159 | 7600 |
| ✅ | Duo | Low Tide `lowtide` | 1161 | 7601 |
| ✅ | Duo | Reservoir `reservoir` | 1163 | 7604, 7773 |
| ✅ | Duo | Switchboard `switchboard` | 1165 | 7605 |
| ✅ | Rule | Echo Finish `echofin` | 1176 | 7732 |
| ✅ | Rule | Blade Dash `bdash` | 1178 | 8365, 9190, 9196, 9997, 13823, 13827 |
| ✅ | Rule | Contagion `contag` | 1180 | 8007, 8032 |
| ✅ | Evolution | Wildfire `wildfire` | 1187 | 7747 |
| ✅ | Evolution | Maelstrom `maelstrom` | 1189 | 7875 |
| ✅ | Evolution | Death Mark `deathmark` | 1191 | 7721, 8013, 8032 |
| ✅ | Evolution | Thunderfall `thunderfall` | 1193 | 7776 |
| ✅ | Inspiration | Hot Blood `hotblood` | 1200 | 7477, 7484 |
| ✅ | Inspiration | Flow `flow` | 1201 | 7487 |
| ✅ | Inspiration | Light Feet `feet` | 1202 | 8080 |
| ✅ | Inspiration | Spark Plug `spark` | 1203 | 7782 |
| ✅ | Inspiration | Kindler `kindle` | 1204 | 7514 |
| ✅ | Inspiration | Tidal Pull `tidal` | 1205 | 7532 |
| ✅ | Inspiration | Veil Step `veil` | 1206 | 7534 |
| ✅ | Inspiration | Surge `surge` | 1207 | 7515 |
| ✅ | Mastery | Giant Slayer `slayer` | 1210 | 7506 |
| ✅ | Mastery | Guard Crusher `crusher` | 1211 | 7507 |
| ✅ | Mastery | Momentum `momentum` | 1212 | 8049 |
| ✅ | Mastery | Clean Finish `clean` | 1213 | 7729 |
| ✅ | Mastery | Heavy Boots `boots` | 1214 | 8478, 9281, 9283, 16215, 16221, 16457 |
| ✅ | Mastery | Devotion `devotion` | 1215 | 7508 |
| ✅ | Mastery | Iron Skin `iron` | 1216 | 7089 |
| ✅ | Mastery | Bloodthirst `thirst` | 1217 | 8043 |
| ✅ | Mastery | Golden Touch `midas` | 1218 | 8041 |
| ✅ | Mastery | Second Strike `twice` | 1219 | 7763 |
| ✅ | Mastery | Deadeye `deadeye` | 1220 | 7531 |
| ✅ | Mastery | Frenzy `frenzy` | 1221 | 7513 |
| ✅ | Mastery | Guardian Angel `angel` | 1222 | 8086 |
| ✅ | Mastery | Quick Draw `quickdraw` | 1223 | 7091 |
| ✅ | Mastery | Wide Arc `arc` | 1224 | 7092, 7093 |
| ✅ | Mastery | Scholar `scholar` | 1225 | 27486, 27504 |
| ✅ | Mastery | Stout `stout` | 1226 | 27503 |
| ✅ | Mastery | Opener `opener` | 1227 | 7510 |
| ✅ | Mastery | Reaper `reaper` | 1228 | 7511 |
| ✅ | Mastery | Fleet Foot `fleet` | 1229 | 7090 |
| ✅ | Charm | Whetted `whet` | 1250 | 7539 |
| ✅ | Charm | Hot Coal `coal` | 1251 | 7539 |
| ✅ | Charm | Tally `tally` | 1252 | 7539 |
| ✅ | Charm | Last Stand `stand` | 1253 | 7539 |
| ✅ | Charm | Crowbar `crow` | 1254 | 7539 |
| ✅ | Charm | Mirror `mirror` | 1255 | 7539 |
| ✅ | Charm | Piggy Bank `piggy` | 1256 | 8039 |
| ✅ | Charm | Skydiver `sky` | 1257 | 7539 |
| ✅ | Charm | Lucky Eye `eye` | 1258 | 7539 |
| ✅ | Charm | Afterimage `after` | 1259 | 7539 |
| ✅ | Charm | Prism `prism` | 1260 | 7539 |
| ✅ | Charm | Hourglass `hour` | 1261 | 7539 |
| ✅ | Charm | Bully `bully` | 1262 | 7539 |
| ✅ | Charm | Fresh Cut `fresh` | 1263 | 7539 |
| ✅ | Charm | Thrift `thrift` | 1264 | 7539 |
| ✅ | Charm | Slipstream `slip` | 1265 | 7539 |
| ✅ | Charm | Brawn `brawn` | 1266 | 7539 |
| ✅ | Charm | Giant Killer `giant` | 1267 | 7539 |
| ✅ | Charm | Blaze Heart `blaze` | 1268 | 7539 |
| ✅ | Charm | Hunter’s Mark `hunt` | 1269 | 7539 |
| ✅ | Charm | Mixed Bag `mixed` | 1270 | 7539 |
| ✅ | Charm | Clover `clover` | 1271 | 7095, 7283, 19615 |
| ✅ | Charm | Apex `apex` | 1272 | 7539 |
| ✅ | Family Charm | Tinder `tinder` | 1276 | 7569 |
| ✅ | Family Charm | Bellows `bellows` | 1277 | 7931 |
| ✅ | Family Charm | Slow Burn `slowburn` | 1278 | 7814, 8008 |
| ✅ | Family Charm | Kiln `kiln` | 1279 | 7593, 7929, 8022 |
| ✅ | Family Charm | Ripple `ripple` | 1280 | 7572 |
| ✅ | Family Charm | Echo Chamber `chamber` | 1281 | 7759 |
| ✅ | Family Charm | Deep Water `deepwater` | 1282 | 7491, 7733 |
| ✅ | Family Charm | High Tide `hightide` | 1283 | 7490 |
| ✅ | Family Charm | Tag `tag` | 1284 | 7571 |
| ✅ | Family Charm | Lingering Mark `linger` | 1285 | 7720, 8011, 8016 |
| ✅ | Family Charm | Grudge `grudge` | 1286 | 7713 |
| ✅ | Family Charm | Cutthroat `cutthroat` | 1287 | 8023, 1294, 7539 |
| ✅ | Family Charm | Live Rounds `rounds` | 1288 | 7570 |
| ✅ | Family Charm | Feedback `feedback` | 1289 | 7954 |
| ✅ | Family Charm | Overcharge `overcharge` | 1290 | 7818, 8010 |
| ✅ | Family Charm | Battery `battery` | 1291 | 7944, 7949 |
| ✅ | Pair Charm | Wick `wick` | 1303 | 7908 |
| ✅ | Pair Charm | Backdraft `backdraft` | 1304 | 7603 |
| ✅ | Pair Charm | Ash Brand `ashbrand` | 1305 | 7815 |
| ✅ | Pair Charm | Pallbearer `pall` | 1306 | 8033 |
| ✅ | Pair Charm | Hot Wire `hotwire` | 1307 | 7764 |
| ✅ | Pair Charm | Pilot Light `pilot` | 1308 | 7820 |
| ✅ | Pair Charm | Cold Read `coldread` | 1309 | 7676, 7696 |
| ✅ | Pair Charm | Rebound `rebound` | 1310 | 7757, 7901 |
| ✅ | Pair Charm | Ballast `ballast` | 1311 | 7780 |
| ✅ | Pair Charm | Hailstone `hailstone` | 1312 | 7772 |
| ✅ | Pair Charm | Tracer `tracer` | 1313 | 7786 |
| ✅ | Pair Charm | Ground Wire `groundwire` | 1314 | 7676, 7681, 7689 |

## Decisions that affect fixes

- PVP.md lines 19–25, 41–43, 51–67 and 90–104 previously mentioned moving tabletop pieces, intersecting maps, sabotage, score weights, safety windows, timing, alternative finales, death settings and advanced antagonist tools. The current campaign contract narrows the proof and leaves several defaults open. No evidence these broader features ship in the campaign. Confirm retention separately. Preserve the explicit host options in the matrix.
- Confirm whether failing a timed mandatory encounter counts toward danger depth, whether allied healing and revives are intentionally pooled and how mixed discoveries determine access. Do not conflate passing a fight with defeating its ordinary version. Keep multi-guest deadlocks visible for design.
- P3’s opening map hypotheses are 1–2 Overtime, 2–3 Closet, 2–3 Break Room, 3–5 Mystery, 1–2 R&D, 0–1 Lounge and 0–1 hidden Lost & Found. No quota inferred. Names of example stories, activities outside the specified pools, props and Crossroads variants are not mandatory.

**Exit condition** · Re-audit changed paths at the new head, resolve every material red, purple, orange and yellow finding and document any explicitly changed scope. Runtime-only checks then transfer to Testing 1.
