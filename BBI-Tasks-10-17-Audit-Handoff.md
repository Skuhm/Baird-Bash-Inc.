# BBI · Audit of the Audit 2 fixes and Tasks 10–17 · handoff for ChatGPT

Claude's targeted audit of the work committed after ChatGPT's Task 9 review (`f1b04f7`), with every task's own testing notes. Not an independent audit, and no comprehensive gameplay testing (reserved for Testing 1). No game source was changed by this audit.

- **Revisions audited:** `c881ac8` (main after Task 14) for the Audit 2 fixes and Tasks 10–15, `964cd60` for Task 16, `313c921` and `2797def` for Task 17. **Final main is `2797def`.** Every finding was checked again there; each carries its status.
- **Method:** targeted checks only. Unit suites (`node --test *.test.cjs`), the jsdom game suites for each task, code reading of the cross-task seams (co-op, saves and route revalidation, pay-once and credit paths), and short single-page co-op labs (`tests/lab-kit.cjs`) where a seam needed proof. No browser play-throughs, no public site session.
- **Environment:** Node 22.24, jsdom 26.1, three 0.128.0, `NODE_PATH` set to them. Playwright browser suites (`workshop.cjs`, `progression.cjs`, `duel-browser.cjs`) not run, as in every task since Task 9.
- **Evidence:** logs and repro scripts in the project folder at `games/bbi-evidence/audit3-2026-12-19/`: `logs/` (c881ac8), `logs-964cd60/`, `logs-313c921/`, `logs-2797def/` (final), `scripts/counts.cjs`, `scripts/seam-A|B|C/`.
- **Line numbers:** `index.html` at `c881ac8` unless noted.

## Summary

| Work | Commit | Its own checks | Audit re-check (on its own revision) | Audit findings |
|---|---|---|---|---|
| Audit 2 fixes (four cases, join diagnostics, startup, wording) | `8b4c966`, `b15fd0f`, `f3cd6b7` | 33 case checks, 5 join conditions, 15 suites | audit2-cases and join-diag pass | ChatGPT's four items from `3485b56` are all still open, code unchanged |
| Task 10 world and route contract | `ce85d6b` | 83 unit checks, map suites | pass | M-10 counts, L-9 career |
| Task 11 services and build history | `8f76ec5` | services 28/28 | pass | H-1, M-1, L-3, L-8 |
| Task 15 secrets, shortcuts, Crossroads | `bf30cef` | secrets 25/25, 13 rule checks over 720 maps | pass | H-3, M-7, M-8, M-9, L-2, L-4 |
| Task 12 R&D and Executive Lounge | `be1b464` | rules 15/15, rnd-lounge pass | pass | H-1, M-3, M-4 |
| Task 13 Mystery and lasting decisions | `ec53570` | 131 unit, 19 in-game | pass | M-6 |
| Task 14 Wagers, Overtime, Performance Reviews | `c881ac8` | 145 unit, risk 53 (as reported) | risk.cjs check 14.13 flaky (test, not game) | H-2, M-2, M-4, L-1, L-5 |
| Task 16 Encounters, Personnel File, investigation | `964cd60` | 157 unit, personnel 28, 17 suites | 157 unit, personnel 28, 8 suites pass; risk.cjs 14.13 flake again | M-2 carries into the File; L-7 now covers `pf` |
| Task 17 Integration and recovery | `1b07324`, `b0591a2`, `cf9d2b2`, `313c921`, `2797def` | 157 unit, coop-services 68, coop-services-online 25, run-resume 21, 18 suites | On `2797def`: 157 unit, 20 of 20 suites pass (door-votes-online 19 again) | Fixes all three High and M-1, M-3, M-4, M-7, M-8, N-1; N-2 open |

**Headline.** On final main `2797def` the 157 unit tests and all 20 game suites rerun here pass, route fight counts hold on every path, and pay-once and credit paths hold apart from two edge cases. Co-op was the weak seam. On `c881ac8` three High defects were confirmed in a co-op lab: a shared map run froze at a Break Room or R&D mat (H-1), Performance Review doors differed between phones (H-2), and secret saves inside the shared simulation wrote the host's Workshop upgrades into a guest's saved profile, also in the default co-op run (H-3). They went to the running Task 17 session, which fixed all three plus M-1, M-3, M-4, M-7, M-8 and the door-votes-online failure it had introduced (N-1); the same labs confirm the High fixes on `2797def`. **No High finding is open on final main.** Still open: ChatGPT's four items from `3485b56` (code unchanged since `f3cd6b7`), the held review records (M-2, partly covered by refresh resume), the heal ledger (M-5), the Mystery deposit price (M-6), service counts above targets (M-10), the lead's screen pausing everyone (N-2) and the Low items. M-9 (dials change the route without a vote) is now a stated policy for a decision.

**Status on `2797def` (final main) at a glance**

| Finding | Status |
|---|---|
| H-1 shared run freezes at a service mat | Fixed (Task 17, `1b07324`) |
| H-2 Review doors follow each phone's record | Fixed (Task 17, `2797def`; also `rkD`) |
| H-3 guest profile gets host's upgrades | Fixed (Task 17, `1b07324`, hardened in `2797def`) |
| M-1 Closet reserve and buyback skip the queue | Fixed (Task 17) |
| M-2 held review records lost on Quit | Partly mitigated (solo map resume) |
| M-3 Restructuring undoes a Hidden Replacement | Fixed (Task 17, `2797def`; read plus its checks) |
| M-4 Restructuring re-rolls Overtime | Fixed (Task 17, `2797def`; read plus its checks) |
| M-5 heal ledger switches | Open |
| M-6 Mystery deposit at full price | Open |
| M-7 secret saves repeat on replay | Fixed (Task 17) |
| M-8 per-profile state in the shared step | Fixed (Task 17; read) |
| M-9 dials change the route without a vote | Kept as policy by Task 17: decision |
| M-10 service counts above targets | Open; shared maps now match solo |
| N-1 door-votes-online fails | Fixed (Task 17, `2797def`) |
| N-2 the lead's service screen pauses everyone | Open (Low) |
| L-1 to L-9 | Open; L-10 and L-11 resolved by Task 17 (see each) |

## Findings by severity

Severity: **High** = can desync, freeze or corrupt a save or profile in normal play. **Medium** = wrong or inconsistent behaviour in a reachable case. **Low** = cosmetic, test-only, documentation or policy. "Confirmed" means a lab, snippet or the exact code path was checked; "read" means code reading only. Each finding carries the revision its status was checked on; a status given for `313c921` still holds on `2797def` unless a `2797def` line follows it.

### High

**H-1 · A shared co-op map run freezes at a Break Room, R&D, Lost & Found or open Lounge mat** (Tasks 11, 12; confirmed in lab for Break Room and R&D, read for the other two)
- `openStall` 31718 opens `openBreak` 31719, `openRnd` 32072, `lostFoundOpen` 31891 or `openLounge` 32163. Each sets `g.ui` inside the shared simulation (`netGuest()` is false there because `rbEnter` 28833 sets `S.role = 'host'`). `update()` returns early at 32750 while `g.ui` is set.
- `rbUi` 29432 renders only `pick` and `shop`; `rbCmd` 28892 has no command that acts on or closes these screens. Escape or 1–3 on the host (33137, 33154) run outside the simulation and change only the host's copy.
- Lab (`seam-A/brk.cjs`, 2 seats, map route): the host stepping on the Break Room mat gives `g.ui='break'`, `g.time` stays at 1.267 for 120 steps, no screen shown, no error. R&D gives the same with `g.ui='rnd'`. Bot co-op on one computer uses the same engine.
- Reach: co-op with `?route=map` only (Break Room, R&D and Lounge are placed in shared maps; Mystery is not). Goes beyond the deferred "friends' service screens": the host is affected.
- **Status on 313c921: fixed by Task 17.** Service actions are rollback commands (`U`) and screens draw from the game state. Same lab: the Break Room and R&D screens now show (`logs-313c921/seam-A-brk*.txt`); `coop-services.cjs` 55 and `coop-services-online.cjs` 19 pass. See N-2 for what remains.

**H-2 · Performance Review doors in a shared run follow each phone's own record** (Task 14; confirmed in lab)
- `rbMapRoute` 29266 puts the host's record in `R.rvBook`, but `routeStart` 19967–19975 builds `g.route` without copying `rvBook`. `rvAt` 22070 then falls back to `riskBook()`, that phone's `META.risk`.
- Lab (`seam-A/rv.cjs`): the live route had no `rvBook`; the Director's Review door appeared only when that phone's profile had beaten the Director. `riskStopDoors` changes the number and position of doors, so players at the same gate can enter different stops.
- `tests/risk.cjs` 401–415 passes because it assigns `g.route = R` directly and skips `routeStart`. Likely one-line fix: carry `rvBook` in `routeStart`.
- **Status on 313c921: still open.** `routeStart` (now 19984–19992) and `rvAt` (22091) are unchanged; the same lab gives `hasBook: false` and a Chairman Review door only on a phone whose profile beat him (`logs-313c921/seam-A-rv.txt`). Task 17's notes say the Review record is the host's on every phone; the code path drops it. Task 17 also added `R.rkD` (the host's discoveries for Wager combinations, 30191), which `routeStart` drops the same way, so `riskDiscovered` (22019) never finds it in a shared run: combinations never unlock there (the same on every phone, so no desync). Sent to Task 17 after it landed.
- **Status on 2797def: fixed.** `routeStart` (19990–19993) now carries `rvBook`, `rkD` and the elevator flag, and fixes the run's Overtime Nodes. Same lab: `hasBook: true`, and the Review door no longer depends on the phone's own profile (`logs-2797def/seam-A-rv.txt`).

**H-3 · A guest's saved profile gets the host's Workshop upgrades** (Task 15; confirmed in lab)
- Inside the simulation `rbEnter` 28833 swaps `META.ups = RS.ups` (the host's). `discSave` 23134 → `metaTry` → `saveMeta` 23781 runs inside the simulation and writes `ups: META.ups`.
- In-simulation saves: secret reveals 23158, lamp, lift and vent 23264, 23282, 23343, rescues 23382, memos 23394. Rescues and memos also run in the default crossroads co-op (`secRescueSetup` 23351 covers crossroads zones; `secLocal` 23135 is true in co-op).
- Lab (`seam-A/ups.cjs`): the page's own `META.ups` was `{}`, localStorage held `{vigor:2}` after the save. On reload `mergeSave` takes `ups` wholesale and `wkFix` adds receipts to match. The wrong value stays until the next save made outside the simulation; a refresh or closed tab before then keeps it.
- **Status on 313c921: fixed by Task 17.** In a shared run the game's call sites go through `discDo` (23603), which records a run event (`sd`) settled after confirmation outside the simulation, into each present player's own profile. Lab `ups2-313c921.cjs`: inside the step nothing is saved; after confirmation the find is recorded and the saved upgrades are the player's own (`{}`). The older lab, which calls `discSave` directly, still shows the leak, so `discSave` itself must not be called inside the step in future code. **On 2797def** `saveMeta` writes the player's own upgrades even inside the step, and the older lab now saves `{}` too (`logs-2797def/seam-A-ups.txt`).

### Medium

**M-1 · Closet Reserve and Buy Back skip the shared input queue** (Task 11; confirmed in lab). `reserveItem` 31818 and `buyBack` 31829 are called straight from click handlers 32450, 32461 (`buy` is wrapped for rollback at 30921, these are not). Lab (`seam-A/rsv.cjs`): `reserveItem` returned ok, `RS.cq` stayed 0, only the host's stock, gold and record changed. Co-op map runs. **Status on 313c921: fixed by Task 17** (lab: the tap queues one command and the step applies it, `logs-313c921/seam-A-rsv.txt`).

**M-2 · Task 14's "beaten" and "Review passed" records are lost on Quit or reload** (Task 14; confirmed by code path). `riskBeat` 22091 queues them as held events (`wkEvent(..., true)` 23836) after the fight's own shard event has flushed. Held events settle at the next non-held event or `metaRunEnd` 23927. `toMenu` 33002 never flushes and `applyMeta` 23923 clears `g.wkEv`. Beat a Director, quit at the next hub, and its Review never unlocks. **Status on 313c921: partly mitigated.** `riskBeat`, `wkEvent` and `applyMeta` are unchanged, but Task 17's refresh checkpoint for solo map runs keeps `g.wkEv` (`RUN_G`), so Quit then Resume keeps the records. They are still lost when a new run replaces the checkpoint, in crossroads runs and in co-op (no checkpoint). Task 16's Personnel File reads the same records.

**M-3 · Corporate Restructuring undoes a revealed Hidden Replacement** (Tasks 12 × 15; confirmed by snippet). `routeRevalidate` 32280–32281 rewrites every stop not yet done from `CampaignMap.toRoute(cm.map)`, which ignores `run.sx.repl`; the replacement is applied to `g.route.stops` only once, in `secReveal` 23163. The pause map and `mapInfo` still read `run.sx.repl` (20945, 23075), so the map says "rerouted" while the door and Rooms use the original zone. `seam-B/rs2.cjs`: 300 seeds, dials solved then a Lounge Restructuring; in 218 the replaced Assignment was still ahead and lost its replacement. **Status on 2797def: fixed (read plus Task 17's checks).** `routeRevalidate` (33509–33514) puts a revealed replacement back, and Restructuring no longer offers that Assignment; `run-resume.cjs` 21 covers it. The pure-module snippet still shows `toRoute` ignoring `run.sx.repl`, which is now handled on the game side.

**M-4 · One Restructuring re-rolls Overtime on other Nodes** (Tasks 12 × 14; confirmed by snippet). `overtimeNodes` seeds with `map.sig` (optional-risk.js:187); `restructure` re-signs the map; `OT_CACHE` is keyed by signature (22011). Task 14 added no `ROUTE_GUARDS` (32173–32177) or `ROUTE_AFTER` (32277) entry. `seam-B/ot2.cjs`: 400 Restructurings, the reachable Overtime set changed in 389, fell to none in 7. Doors on offer never change and `payOnce` prevents double pay, but one privilege changes more than one future option. **Status on 2797def: fixed (read plus Task 17's checks).** `routeStart` draws the run's Overtime Nodes once (`g.route.otIds`) and `otNodes` (22035) returns them, so a new map signature no longer moves them.

**M-5 · The heal price ledger still switches with a rival's presence** (Audit 2 carry-over; confirmed by snippet; ChatGPT's P1 at `3485b56`). `healBook` 32326–32331 is unchanged since `f3cd6b7`. `seam-C/heal.cjs`: one prior snack, multiplier 5, resident team 0: 45 → 30 with a team-1 visitor → 45 after they leave; two buys with the visitor present make the next 60, then 30 once they leave. A dead or `mwOut` visitor still triggers the switch (healMates checks these, healBook doesn't). **Status on 313c921: open** (unchanged).

**M-6 · A Mystery deposit comes back as full shop price** (Task 13; confirmed by snippet). `mysGive` 32567–32573 pays `round(CH.cost × TUNE.priceMul)` when the player already holds another copy or has no slot: twice a normal sale (`sellValue` 32383), skipping Haggle and the Reclaim sale cap. Reachable because the deposit's slot is empty, so the same Charm can be offered again by a pick during the delivery. `seam-C/mysgive.cjs`: normal sale 8, deposit returned as 50. Once per run. **Status on 313c921: open** (`mysGive` unchanged; Mystery now also runs in shared runs).

**M-7 · Secret saves repeat on rollback replay** (Task 15; read). `discSave` has no replay guard (`RS.re`/`RS.sim`) and `rbRollback` 29018 re-runs frames, so `envDone`, the lift Mastery count and `crossNext` can add again; a replayed boss win can add a second memo dial, finishing a multi-run clue early. `discover` and `rescue` don't double-count within a run. **Status on 313c921: fixed by Task 17**: shared-run finds are run events keyed once and settled after confirmation (solo runs never replay).

**M-8 · Per-profile state inside the shared simulation** (Task 15; read). `secHubTick` 23252–23254 calls `secStep('switch')` only when that phone's `META.disc` has 2+ Crossroads variants, so `g.secPads` differs between phones from the opening hub. `g.secMsg` (23166), `secKnownAt` door lines (23413, stored in `g.nextDoors` 20050 and `g.secDoor`) and `g.memoQ` (23389–23394) come from each phone's profile and are not in `RB_HSKIP` 28662, so they raise false "out of sync" flags. Any hero on the pad cycles the saved Crossroads choice on every phone with 2+ variants. **Status on 313c921: fixed by Task 17 (read)**: a shared run shows a plain Crossroads with no switch pad, the memo line no longer names the profile's memo, and `secShared()` guards profile reads in the step.

**M-9 · The Hidden Replacement dials change the shared route without a vote** (Task 15; read). Any hero setting the code changes `g.route.stops[i].z` for everyone (`secReveal` 23163). Not covered by the listed deferral, which names side doors only. Possibly related: the dials can change the zone of a gate on offer at the opening hub without clearing `g.vote` (suspected, not run). **Status on 2797def: kept as policy** by Task 17 ("a puzzle's result, like opening a door"); listed under decisions.

**M-10 · Service counts above the opening-bracket targets** (Tasks 10–12; measured). `scripts/counts.cjs`, 400 maps per row, counts generated on the map (targets are tuning hypotheses):

| Opening bracket (0–1 wins) | Target | Solo median (range) · in target | Shared median (range) · in target |
|---|---|---|---|
| Overtime | 1–2 | 1 (1–2) · 100% | 1–2 (1–2) · 100% |
| Utility Closet | 2–3 | 5 (2–11) · 7–9% | 7–8 (3–14) · 0% |
| Break Room | 2–3 | 4 (2–8) · 37–38% | 6 (2–11) · 5% |
| Mystery | 3–5 | 4 (2–9) · 73–77% | 0 (excluded until Task 17) |
| R&D | 1–2 | 1–2 (1–2) · 100% | 1–2 · 100% |
| Lounge | 0–1 | 1 · 100% | 1 · 100% |
| Hidden Lost & Found | 0–1 | 1 · 100% | 1 · 100% |

Shared maps fill Mystery's places with more Closets and Break Rooms. Tasks 11 and 12 reported the surplus; this gives the numbers. At 10+ wins Overtime reaches 3–4 per map (the target only covers the opening bracket). **Status on 313c921:** Task 17 emptied `SOLO_ONLY`, so shared maps now place Mystery and their counts match solo exactly (`logs-313c921/node-counts.txt`); the Closet and Break Room surplus is unchanged.

### New in Task 17

**N-1 · Medium · `tests/door-votes-online.cjs` now fails on every run** (Task 17; confirmed). 3 of 3 runs on `313c921` fail at section 2, "Co-op, 2 clients, link break": `timeout waiting for doors` (19/19 on `c881ac8`). The dump shows the guest client still at `g.ui = 'wager'` with `roomDone` true. Task 17 added Wager offers to shared runs; the test forces the Room's kills while the offers are up and never answers them, and once the Room is done `wgHold` (22160) no longer counts down the friend's `sv.wg`, so the card stays. Task 17 updated `risk.cjs`, `rnd-lounge.cjs` and the Mystery tests for the new rules but did not run this suite. Task 8's online vote coverage (link break, three players) was lost on that revision. Sent to Task 17. **Status on 2797def: fixed.** A Wager offer still up when a shared fight starts now lapses; `door-votes-online.cjs` passes 19/19 here.

**N-2 · Low · While the run's lead has a service screen open, the whole shared step pauses for everyone** (Task 17; confirmed in lab). `update()` still returns at `if (g.ui) return;` (34061), and the lead's screen sets `g.ui` in the step: in the lab `g.time` stayed at 1.183 for 120 steps with the host in the Break Room. This matches the merchant shop's long-standing co-op behaviour. BBI-Task-17-Integration.md says friends "keep walking while someone else is in a screen"; that holds when a friend has a screen open, not the lead.

### Low

- **L-1 · `tests/risk.cjs` check 14.13 is flaky; the game is right** (Task 14; confirmed). Failed in 2 of 4 runs on c881ac8 (`rvProps 23 = ordProps 23`; slam counts 1 vs 3 were right). The check compares every arena prop across two runs, and the grown room shape adds a random number of wall, ledge and pit props. A copy of the test that printed props by kind (8 runs, 4 failed) showed crates and pillars in every ordinary fight and none in every Review (`logs/risk-14.13-prop-kinds.txt`), matching `coverLayout(rvOn('mini:crawl') ? 0 : 4)` at 7275. Suggest counting crates and pillars only. Also the script runs 48 checks; the report says 53.
- **L-2 · No Review door on fights reached through a secret side door** (Tasks 14 × 15). `secSideDoor` 23214–23224 builds one plain door and never calls `riskStopDoors`. The lift shortcut lands on a fight in 196 of 200 sampled maps. Ordinary gates still offer the Review.
- **L-3 · A Closet reservation lapses silently** when a service Restructuring removes the last Closet ahead (no guard; the reservation costs nothing up front).
- **L-4 · Quit skips the lifetime cleared/skipped tally.** `secRunEnd` runs only from `endRun` 33105.
- **L-5 · The skip rule is enforced by the route, not by `CampaignSecrets.milestone`** (Tasks 14 × 15). Its `{payout 0, credit 0, wager false}` grant is never read by index.html. Behaviour holds (a skipped Node is never entered; Wagers are per Room and voided on `enterStop` 19993), but no test covers Audit 15.21 (skip with an active Wager), and "reusable for Endless" is nominal.
- **L-6 · The Secret Detour adds a bonus Room's rewards** (Room gold, a 4–5 shard event, a Charm pick, a Wager offer), once per run. Its door's "no Assignment credit" holds. Likely by design; flag for the balance decision.
- **L-7 · `mergeSave` replaces `disc`, `mys` and `risk` wholesale** when a cloud copy from an older build wins on shard total (suspected, mixed builds only).
- **L-8 · The Break Room menu reads each phone's `META.wk`** (`breakMenuNow` 31704, `loungeIntel`). Latent: `AMENITIES` is empty (run-services.js:29). Once an amenity exists, shared menus will differ.
- **L-9 · `career()` and `identity()` have no gameplay callers** (Task 10). ChatGPT's note at `3485b56` still holds; only the title-screen and Workshop wording show the career. Rank titles are open by design.
- **L-10 · Two commit claims overstated reload** (resolved for solo map runs by Task 17's refresh resume; crossroads and co-op runs still keep no checkpoint). "A reload keeps it" (Break Room, `8f76ec5`) and "a reload … shows the same entry" (Mystery, `ec53570`) hold for stepping back onto the mat or a co-op rollback, not a page reload. On `c881ac8` there was no mid-run save (`CampaignMap.save/resume` 20963–20982 is never called; Audit 06.20 and 17.12 open).
- **L-11 · Mixed-progression policy was unstated** (resolved: BBI-Task-17-Integration.md now states it). `secHeroes()` 23136 credits puzzle Discovery, Proficiency, lift Mastery, rescues and memos to every hero's profile. Nothing is overwritten, but Planning 3 §17 asks for the policy to be reported.

## Checked and holds

These were checked on `c881ac8` unless a later revision is named; the final-main suite run is in the Task 17 section.

- **Unit suites:** `node --test *.test.cjs` 145/145 on `c881ac8` (15.2 s); 157/157 on `964cd60`, `313c921` and `2797def`.
- **Game suites on c881ac8:** audit2-cases (all cases), join-diag (all conditions), services (29 lines pass), rnd-lounge (29), mystery (20), secrets (25), map (20), stops (99), map-progression (33), solo-smoke (every zone, no errors), door-votes (60), door-votes-online (19), coop-workshop (all ok), invasions (58). risk.cjs: see L-1.
- **Route fight counts:** every path with all secrets open, 120 maps across all brackets plus 360 Restructurings with the game's secret guard: exact Manager:Director:Chief counts on every path, Assignments plus skipped equal the bracket, at most one skip per path, 0 violations (`seam-B/paths.cjs`).
- **Stale doors and votes:** a stale door is refused (`enterStop` checks `from === run.at`); `routeRevalidate` clears `g.vote` and rebuilds the hub doors, Review doors included; a stale Review key is checked again on entry.
- **Restructuring safety:** on `c881ac8` refused in every shared run (`loungeShared` 32150, guarding 32213, 32221, 32262); from Task 17 it applies in a shared run only after a YES vote (`coop-services.cjs` vote cases). It never touches doors on offer; refuses Nodes a secret uses (20642); protects the Whistleblower's target Director (mystery.js:415).
- **Pay-once and credit:** shortcut skip gives no Room gold, shards, Overtime gift, Wager or Profession credit (the Node is never entered; `otCleared` and `mysCtx` read only `g.route.log`). `g.bossWon` is written only for a won boss stop and the Chairman with a dedupe. Review gold once per Node (`payOnce`), Review shards once per profile (`W.sk`). Closet buyback at the sale price, reservations refuse discounted items, Preferential Treatment and the 25%-off deal never stack, Lost & Found one claim per visit with no re-reclaim, R&D within caps, Wager settle and void share one ledger. Exceptions: M-5, M-6.
- **Saves:** the three new profile keys (`META.disc`, `META.mys`, `META.risk`) load from old saves as blanks or migrations, and 15 corrupted inputs through each of six cleaners throw nothing (`seam-B/clean.cjs`). Discoveries save the moment they happen (Task 15); lasting Mystery grants are keyed once in `prof.done`.
- **Co-op guards that work:** on `c881ac8` Mystery was left out of shared maps (`SOLO_ONLY` 20104) and no Wager cards were offered online (`wgRoomStart` 22119), as deferred; Task 17 then brought both in with per-player offers and settlement. Overtime doors, the Lounge pass and Closet stock agree between phones; no new `Math.random` or `Date.now` in simulation code on any audited revision.
- **Lost & Found access:** reached from player input with no test pass. The glint reveals a hidden `lostfound` stop, and entering it calls `lfGrant` (20008). This closes ChatGPT's "no gameplay caller" note.
- **Module parity:** every inline copy matches its module (all lines of 25+ characters found in index.html, except each module's export line).

## ChatGPT's open items from `3485b56` (Fix review)

All four are untouched on `2797def` (the functions and the test file are byte-identical to `f3cd6b7`; Tasks 16 and 17 did not change them):

| Item | Status |
|---|---|
| P0 shared departure and ticket authority (`mwCmd`) | Open. `mwCmd` unchanged. The partner can still spend the leader's pass without a grant; the leader still can't leave with a resident partner. |
| P1 stable shop prices (`healBook`) | Open. Reproduced: M-5. |
| P1 deterministic service coverage (`tests/services.cjs` 108–114) | Test unchanged: exact funds and the full-slot refusal still share one assertion and depend on generated stock. Passed in this audit's run. The Lost & Found access part is now done (see above). |
| P1 network and end-state coverage | Open. An accepted guest who has seen the host still loses the Copy connection report button (`if (!S.accepted || !S.sawHost) netCheckUi(box)` 27668). Duel and PvPvE pilot stalls and natural finals not rerun here. |

## Per task

### Audit 2 fixes · `8b4c966`, `b15fd0f`, `f3cd6b7` · record in BBI-Audit-2-Fixes.md

- **Built:** the four isolated cases (Possession early end, confirmed boss credit and payout depth, Heart Root and heals to allies only, partner's ticket stays its owner's), three-seat FFA rules parity, startup error that names the failing part, lobby wallet wording, staged public join diagnostics with a copyable report (no room code or peer ids), pilots that hop low walls outside Possession.
- **Checked (by the task, scripts only):** `tests/audit2-cases.cjs` 33 checks (case 1 fails on `f1b04f7`); five rules suites (14, 10, 19, 20, 8); `tests/join-diag.cjs` all pass (direct join with both player counts, a room transition and a 3 s link loss; relay-only; host off relay; guest off relay; no host); solo-smoke, stops, map, map-progression, group-modes (108), group-online, invasions (58), coop-workshop, coop-bots, coop-duos, reconnect, result-sync, door-votes-online, ffa3 and Teams matches. Public site in the cloud browser: the Task 9 "Can't start" was missing WebGL, not the engine download.
- **Still failing or open (as reported):** `possession.cjs` rematch hero-time wait times out; `duel.cjs` and `MODE=pvpve matches` stall at different steps run to run; natural finals for Duel, three players, FFA and Teams not added; real two-device public join not done; rest of the defect index not covered.
- **Defaults needing a decision:** Possession end-of-run tie goes to the hero of that moment, then turn order; the Chairman counts as one boss; payout depth counts victories while danger counts every boss behind you; co-op allies share every heal including Heart Root's +15 max HP; a partner may use the owner's ticket while the owner is home.
- **Audit:** M-5 and ChatGPT's four items above.
- **Testing 1 (from the task):** host on one device and join by code on another; if it stalls, copy the connection report on both; play a room, toggle Wi-Fi; finish a Possession run before the time goal.

### Task 10 · World and route contract · `ce85d6b`

- **Built:** Planning 3 names on doors, pause map and route line (Assignment, Manager, Director, Chief Executive, Founder listed with no fight; Policework, Firefighting, Extermination; Drum Vaults profession open); title and Workshop wording; Manager rows offer up to three opponents, Directors branch or converge, the Chief Executive converges; exactly three choices from Start and each nonfinal boss; no repeated opponent on a path; danger 1–4 and reachable opponents on doors and map; every opening reaches a merchant before the first fight; merchant counts as generated, reachable and visited; stale doors refused; per-Node merchant stock; old map saves load.
- **Checked (scripts):** 83 unit checks including `world-route.test.cjs`, which walks every path on both sides of each threshold (0–11 wins and 25), all paths of 102 sampled maps (up to 104,976 paths each); jsdom map, map-progression, door votes (60), stops, solo smoke. Browser suites not run.
- **Open and deferred:** the map is still opt-in (`?route=map`), so Audit 06.01 stays open (suggested switch in Task 17); no corporate Directors in the roster; at 10+ wins two of five Manager rows offer one opponent (eight Managers); rank titles, yōkai species and the Founder fight open; mid-run map save/resume and the reward debt API (06.20, 06.21) left for Task 17.
- **Audit:** M-10, L-9, L-10.
- **Testing 1:** open with `?route=map`, read names and danger on doors and the pause map; pick a Manager from a two- or three-opponent row; compare side-by-side merchants across runs; confirm the Chief Executive win counts once.

### Task 11 · Services and build history · `8f76ec5`

- **Built:** Break Room (20% heal once per room per player, then one of Take a Nap plus two of Coffee, Lunch, Bulletin Board, or leave; hostile things cleared); Utility Closet (renamed merchant, adds an Inspiration, a Mastery and a 25%-off deal; one reservation for a later Closet; buy back a charm sold there; escalating rerolls; Workshop prices unchanged); offer history recorded before each grant, with no history made up for old runs; Lost & Found Reclaim and Rebuild with preview, cancel and one claim per visit; `lfGrant(key)` then `lostFoundOpen(key)` as the access seam.
- **Checked (scripts):** `tests/services.cjs` 28/28, 7 rules files, map, stops, solo-smoke, map-progression, door-votes, coop-workshop, coop-charms, Audit 2 suites. No browser.
- **Open and deferred:** co-op friends' Break Room and Closet screens (Task 17); values provisional (Phase 4.5); more Closets and Break Rooms than planned.
- **Defaults:** 20% heal, 25% deal, one reservation.
- **Audit:** H-1, M-1, L-3, L-8, L-10, M-10.
- **Testing 1:** rest hurt and try each activity (Coffee wears off after the next stop); reserve, skip a Closet, buy at the next; sell and buy back a charm.

### Task 15 · Secrets, shortcuts and persistent Crossroads · `bf30cef`

- **Built:** four route forms on map runs: Hidden Connection (dark lamp at a Closet or Break Room), Hidden Node (glint → Lost & Found door, Task 11's counter with no test pass), Secret Detour (vent cover → one bonus Room, then back), Hidden Replacement (three dials from Director memos move a later Assignment's zone with the same Rooms and credit); the service lift shortcut (buttons 1-2-3 within 6 s skip the next Assignment with no pay or credit, every fight kept, 1-victory gate, opens on arrival after 3 solved runs); discoveries saved at once; Crossroads variants Records, Maintenance and HR (HR adds rescued employees), a switch pad for the look, gates unchanged; these Crossroads parts work on the default run.
- **Checked (scripts):** `tests/secrets.cjs` 25/25 (each puzzle solved in the world); 13 rule checks over 720 maps with ordinary path counts unchanged; map, stops, services, votes, group modes, invasions, Audit 2.
- **Open and deferred:** co-op lead takes a secret side door without a vote (Task 17); no two-client play; room puzzles skip Plunge and Drum Vaults; props, signs and Crossroads not seen in a real browser or the public site; Wager completion through the skip rule (see L-5).
- **Defaults (placeholders):** 1-victory lift gate, 3 s for Mastery (+10 gold), 3 runs for Proficiency, 40% rescue chance per Assignment.
- **Fixed later by Task 14:** a co-op guest's start dropped the host's learned secrets (`st.map.k`).
- **Audit:** H-3, M-7, M-8, M-9, L-2, L-4, L-11, and M-3 with Task 12.
- **Testing 1 (`?route=map`):** stand under the dark lamp; walk over a glint, take Lost & Found; break the vent cover; after a win press lift buttons 1, 2, 3 quickly and check the skipped count; set the dials to ▲ ◆ ■; after a rescue, step on the Crossroads switch pad.

### Task 12 · R&D and Executive Lounge · `be1b464`

- **Built:** R&D offers up to three of Sacrifice, Conversion, Experimentation, Refinement (fewer when the build allows fewer, none with no Powers), preview before confirm, one operation per visit, no gold cost, leaving declines; nothing that breaks a level cap, the charm row, a Duo's families or trigger, an evolution or a synergy trigger; Transference and Replication stay experiments, Fusion deferred. Executive Lounge placed early beside another way on (a locked Lounge never takes one of three exits), door shows locked with how to earn the pass; Executive Pass from an Assignment Room won without damage; exactly three privileges, one per visit: Insider Information and Preferential Treatment (personal), Corporate Restructuring (whole run) with revalidation, doors rebuilt and pending vote cleared.
- **Checked (scripts):** `rnd-lounge.test.cjs` 15/15, `tests/rnd-lounge.cjs` pass; after rebase 13 suites (rules, map, stops, services, secrets, map-progression, door votes local and online, group modes, group online, Audit 2 cases, solo smoke, metrics); metrics and map-progression bots changed to skip locked doors; one earlier `services.cjs` exact-funds failure did not recur in four reruns. Logs: `games/bbi-evidence/task12-2026-12-19/`.
- **Open and deferred:** group vote on Restructuring (shows a note, doesn't apply) and mixed passes in a group (any hero's pass opens for all), both Task 17; Lounge on every sampled map; R&D 1–2 per map.
- **Defaults (provisional):** Sacrifice +2 levels; Experimentation odds 40/35/15/10; Preferential discount 25%; pass condition may change; career gate open.
- **Audit:** H-1, M-3, M-4, L-3.
- **Testing 1 (`?route=map`):** find the locked Lounge ("E") on the pause map, then win an Assignment Room without a hit; compare Insider Information with the doors met next; take Preferential Treatment, skip a Closet, open the next; use Restructuring and check the pause map; at R&D back out once, then confirm each procedure on different visits with a Duo or evolution build.

### Task 13 · Mystery and lasting decisions · `ec53570`

- **Built:** `?` Nodes on solo map runs with 10 short entries across Encounters, Dilemmas, Contracts, Discoveries and Wildcards, plus a quiet room when they run out; unseen first, no repeat in a run, filtered against reachable targets, capabilities and past choices; examples include the Whistleblower's folder (pays off against one Director, returns in later runs), a delivery holding a Charm until a Closet, and an unmarked elevator the profile remembers; `META.mys` for discoveries and recurring characters; Restructuring refused while a folder or delivery depends on what it would change.
- **Checked (scripts):** 131 unit checks, `tests/mystery.cjs` 19 in-game checks; map, services, secrets, R&D and Lounge, door votes, Audit 2 cases, co-op suites on the combined code; one Audit 2 test adjusted for the new Mystery step.
- **Open and deferred:** Mystery left out of co-op and online maps until Task 17; stories are examples; numbers wait on Phase 4.5.
- **Defaults:** folder sells for 12 gold if its Director drops out of reach.
- **Audit:** M-6, L-10.
- **Testing 1 (`?route=map`):** carry the delivery and cancel it from Pause (the Charm returns); take the folder, then go the other way at a fork between Directors (sells for 12 gold); ride the elevator, then start a new run (a safe ride is offered).

### Task 14 · Wagers, Overtime and Performance Reviews · `c881ac8` · record in BBI-Task-14-Optional-Difficulty.md

- **Built:** Wagers inside eligible Rooms (Spotless, Deadline, Workplace Hazard; stake, goal, return and loss shown; 6 s of game time to answer; personal; settled once; refunded on abandon; none in fights, practice or PvP; available from the first Room); Overtime on map Assignments (never the first row, 1–2 in the opening bracket, door shows it before routing, a time clock offers ordinary shift or Overtime on the same Node, keeps 3–5 Rooms, +0.5 heat, foes ×1.15 health, Room gold ×1.5, one bonus pick, a change per zone); Performance Reviews after the ordinary win for the Haymaker, the Belfry Keeper and the Chairman; Discovery unlocks for two Wagers and a Wager in Overtime; contradictions refused; co-op time clock is a shared ballot.
- **Checked (scripts):** 145 unit checks; `tests/risk.cjs` reported 53 checks (solo 47, co-op lab 6); 17 game suites (door votes 60, door-votes-online 19, services, secrets, mystery, rnd-lounge, coop-workshop, group-modes 108, invasions 58, audit2-cases, join-diag, solo-smoke, stops, map, map-progression). Workshop and progression browser suites not run.
- **Open and deferred:** online co-op shows no Wager cards (Task 17); 14 of 17 opponents have no Review; Overtime only on map runs; all stakes, returns and Overtime and Review pay provisional.
- **Defaults:** which discoveries unlock stacking two Wagers or a Wager during Overtime; stakes 10, returns 25 and 22; the 6 s offer window.
- **Also fixed:** the Task 15 co-op `st.map.k` drop; the start now carries the host's Review record (`st.map.rv`), but see H-2.
- **Audit:** H-2, M-2, M-4, L-1, L-2, L-5.
- **Testing 1:** fresh profile's first Crawl Room, take Spotless, win once without a hit and once after a hit; on a map run finish an Assignment, then play one shift ordinary and one as Overtime; beat the Haymaker, then take its Review door next run (no cover, three-slam line); in co-op stand at different time-clock gates (the friend's choice wins the tie).

### Task 16 · Encounters, Personnel File and optional investigation · `964cd60` · record in BBI-Task-16-Personnel-File.md

- **Built:** `personnel.js` (`Personnel`, copied inline, profile `META.pf` saved with the shards; old saves load a blank one). Room encounters in 60% of Assignments, seeded per run and Assignment: friendly, mischievous and hostile mimics with tells seen before contact, a disguised employee, a cold spot, and the recurring night custodian (help moves them a stage; "not now" is remembered). Never in a Break Room, other service, hub, Mystery, time clock or management fight. Secret management: unmasking makes the next Manager an impostor from another zone, on the same stop, settled once and counted as that stop's Manager; an optional UNMARKED ELEVATOR fight once the custodian reaches stage 3, counting toward nothing. First-time and repeat rewards per fight key; rewards checked against the item registry, so the two exclusive items show as "earned, content pending" and are never granted. The nine-section Personnel File from pause, the Crossroads desk and the title screen, with public, classified, redacted and unlisted entries (unlisted never changes a total, label, search or tab). Twelve accomplishment families wired to real records, each granted once. The Corporate Conspiracy: five clues from five sources, missed clues recoverable at the Crossroads, an open conclusion, never gating promotions.
- **Checked (scripts):** `node --test *.test.cjs` 157 (personnel.test 12); `tests/personnel.cjs` 28 in three runs; `tests/secrets.cjs` 25 in 10 of 10 runs after two selector fixes (both also failed on c881ac8); stops, map, map-progression, mystery, risk (48), services, rnd-lounge, audit2-cases, door votes local and online, coop-workshop, coop-charms, coop-bots, group-modes, invasions, nav, solo-smoke pass; `duel.cjs` 2 of 2 quiet runs (one failure under load). Playwright suites not run. Its jsdom was 24.1.3.
- **Audit re-check on 964cd60:** 157/157 unit; personnel 28, secrets 25, stops 99, map 20, map-progression 33, audit2-cases 33, coop-workshop and solo-smoke pass; risk.cjs failed 14.13 once more (L-1, a test flake). By code: encounters, the impostor and the elevator run only in solo (`pfLocal` 24115: one hero, no co-op); the co-op run-end write (`pfRunEnd` from `rbFinish` 30221) runs outside the simulation, so it does not repeat H-3. Task 16 left untouched every function behind the earlier findings (`riskBeat`, `toMenu`, `routeStart`, `rbUi`, `rbCmd`, `discSave`, `reserveItem`, `buyBack`, `routeRevalidate`, `healBook`, `mysGive`, `secSideDoor`, `openStall`).
- **Open and deferred:** encounters, impostor and elevator in co-op and online need shared spawning and an elevator vote (Task 17); mixed profiles with two clients not exercised; exclusive Power and Charm content pending; Founder explanation, the investigation's ending and final reward open; counters for kills, Assignments and clean Rooms start at zero on old saves; mimics reuse the crate prop and NPC models.
- **Defaults and decisions:** a PvP win is kept in memory and written with the next campaign save (whether PvP may write the File at once is open); the impostor's win records the stand-in Manager's zone as beaten (`riskBeat('mini:' + g.area)` 24919), which feeds the File's Management Directory; titles, thresholds, the 60% encounter rate and all numbers provisional.
- **Audit:** M-2 now also affects the Personnel File (its Performance Reviews and Management Directory read `META.risk`); L-7 now covers `META.pf` too (`mergeSave` replaces it wholesale). No new High or Medium.
- **Testing 1:** look for blinking, twitching or red-glowing props and touch each; find a shadow with a tail, win the Room, walk up, and check the next Manager's banner; help the custodian over three runs and look for the UNMARKED ELEVATOR; open the File from pause and the Crossroads desk, wear a title, check nothing secret shows on a fresh profile; leave a friendly mimic, finish the run, then use RECORDS REQUEST at the next Crossroads.

### Task 17 · Integration and recovery · `1b07324`, `b0591a2`, `cf9d2b2`, `313c921` (merge with Task 16) · record in BBI-Task-17-Integration.md

- **Built:** service actions as rollback commands (`U`, 33 whitelisted actions: Break Room, R&D, Lounge, Lost and Found, Mystery, Wagers, Closet reserve and buyback), screens drawn from game state on each phone, stale taps ignored; friends get their own service screens with their own stock, record and build; personal Wager offers per hero in shared runs (the Room waits until each is answered or times out); Mystery Nodes on shared maps (`SOLO_ONLY` emptied), each hero drawing from a run profile that starts blank; the secret side door joins the hub vote; Corporate Restructuring in a shared run is proposed by a pass holder and applied only on a YES majority, then checked again; shared-run profile writes (secrets `sd`, Mystery `my`, Personnel File Overtime `po`) settle once per present player after confirmation; refresh resume for solo map runs (`bbi_run` v1, written as a Node loads, every 1.5 s in a hub and when the page hides; restores run id, map, frozen bracket, random streams, build, gold, health, records, pending obligations, a waiting pick and Task 16's run record; a damaged checkpoint is refused).
- **Mixed-progression policy (17.11):** bracket, learned secrets, Review record and risk combinations are the host's, sent in the start message; the Lounge door opens if any living hero holds a pass, privileges need the hero's own pass; Restructuring by group vote; Mystery and secrets settle to each present player's own profile; shared runs show a plain Crossroads and no Break Room amenities; builds, purchases, respec, rewards, activities and Wagers stay personal. (The Review record and the risk combinations do not reach the live route: H-2.)
- **Checked (scripts, jsdom 24.1.3, peer 1.0.2, peerjs 1.5.5):** 157 unit; `tests/coop-services.cjs` 55 (every service for host and friend, stale and repeated taps, votes: 2-player split NO wins, 3-player 2–1 YES, 4-player guest-backed 2–2 NO wins, all YES, side-door tie to the guest's gate, per-player settlement, a late command replayed once); `tests/coop-services-online.cjs` 19 (two real clients over peer: Break Room, R&D across a 2 s link break, Restructuring vote, no desync or dropped command); `tests/run-resume.cjs` 18; personnel, secrets, mystery, rnd-lounge, risk, door-votes 60, stops, map, solo-smoke, services, group-modes 108, invasions 58, coop-workshop, coop-charms, coop-bots, map-progression, audit2-cases, nav. Tests changed to the new rules: `rnd-lounge.cjs`, `risk.cjs`, `mystery.cjs`, `mystery.test.cjs`. Playwright suites not run.
- **Audit re-check on 313c921:** 157/157 unit. Pass: coop-services 55, coop-services-online 19, run-resume 18, door-votes 60, group-modes 108, invasions 58, secrets 25, mystery 20, rnd-lounge 29, risk 48 (this run), services 29, stops 99, map 20, map-progression 33, personnel 28, audit2-cases 33, join-diag 15, coop-workshop, solo-smoke. Fail: `door-votes-online.cjs` in 3 of 3 runs, two of them run alone (N-1). Co-op labs from the c881ac8 audit rerun: H-1, H-3 and M-1 fixed; H-2 still open.
- **Open and deferred (as reported):** Task 16's encounters, impostor and elevator stay solo only (Task 17 asked V whether to bring them to co-op next); PvP and the Personnel File as Task 16 left them; default routing (06.01) stays `?route=map` because the flip also turns every rollback room (co-op, Possession, other campaign PvP) into a map run, five suites assume the old default and Possession on a map failed 1 then 3 different checks over two runs; open door-vote cases (nobody on a door) still wait; legacy `?net=1/2` co-op guests get no service screens; co-op, online and crossroads runs keep no refresh checkpoint; resume restarts a Node from its start.
- **Follow-up `2797def` (V asked for it):** Task 16's mimics, disguised employee, cold spot, impostor and unmarked elevator run in online co-op: the draw uses a blank profile so every phone places the same encounter, a mimic's gift goes to the hero who touched it, what players saw settles into each present player's own File once confirmed (run event `pe`), the impostor replaces the next Manager for the group, the elevator appears by the host's File and is voted like any door, and a secret Manager pays every hero the same in-run reward. The custodian, the File desk and Records request stay solo. Fixes from this audit: H-2 (with `rkD`), H-3 hardening, M-3, M-4 and N-1. Its checks: coop-services 68, coop-services-online 25 (the encounter part 5 of 5 runs), run-resume 21; `services.cjs` full-slot and `risk.cjs` 14.13 each failed once under load and passed on rerun (see L-1 and ChatGPT's P1 test item).
- **Picks Task 17 made (for a decision):** the custodian and the File desk stay solo; in co-op the encounter draw cannot prefer kinds each player hasn't met; a Hidden Replacement found by any hero changes the route for everyone without a vote (M-9).
- **Audit re-check on 2797def (final):** 157/157 unit; 20 of 20 suites pass: coop-services 68, coop-services-online 25, run-resume 21, door-votes-online 19, door-votes 60, group-modes 108, invasions 58, secrets 25, mystery 20, rnd-lounge 29, risk 48, services 29, stops 99, map 20, map-progression 33, personnel 28, audit2-cases 33, join-diag 15, coop-workshop, solo-smoke. Co-op labs: H-1, H-2, H-3 and M-1 fixed. No new `Math.random` or `Date.now` in simulation code (the checkpoint's `performance.now` runs only in solo runs).
- **Audit:** fixes H-1, H-2, H-3, M-1, M-3, M-4, M-7, M-8 and N-1, resolves L-10 (solo map runs) and L-11; N-2 open; M-2 partly mitigated by the checkpoint.
- **Testing 1:** online co-op on the map (`?route=map` on the host): both step on a Break Room mat and each picks, then R&D, Closet reserve and buyback, Lost and Found; in a Room with Wagers each player gets their own cards, one takes, one declines; with a Lounge pass propose Restructuring and vote YES and NO; two players at different gates and one at a secret side door (the tie goes to the guest); solo map run: refresh mid-hub and mid-Assignment, then Resume your run.

## Still open on final main `2797def`

- **High:** none found.
- **Medium:** M-2 (partly), M-5, M-6, M-10, and ChatGPT's four items from `3485b56`.
- **Low:** L-1 to L-9, N-2.
- **Deferred by the tasks:** default map routing (06.01; the flip also turns Possession and other campaign PvP rooms into map runs); the custodian, File desk and Records request in co-op; 14 of 17 opponents without a Review; exclusive Power and Charm content; legacy `?net=1/2` guests' service screens and encounters; checkpoints for co-op, online and crossroads runs; Founder, investigation ending and final reward; all Phase 4.5 numbers.
- **Not covered by any task:** natural campaign finals for Duel, 3-way, FFA and Teams; Duel and PvPvE pilot stalls; real two-device public join; the Playwright browser suites; the remaining Audit 2 defect index outside these tasks.
- **Task 18** (evidence for Audit 2) has not started.

## Decisions needed (design defaults chosen by the implementers)

- Possession end-of-run tie: hero of that moment, then turn order; the Chairman counts as one boss (Audit 2 fixes).
- Boss payout depth counts victories, danger counts every boss behind you (Audit 2 fixes).
- Co-op party heal, Heart Root included (Audit 2 fixes).
- Partner may use the owner's ticket while the owner is home (Audit 2 fixes; ChatGPT's P0 asks for an explicit lending policy).
- Executive Pass condition (flawless Assignment Room) as the first Lounge access path (Task 12).
- Discovery mapping for Wager combinations (Task 14).
- Whether the Secret Detour's bonus Room should pay full Room rewards (L-6).
- Mixed-progression policy as Task 17 stated it (shared puzzle finds credit every present player; Lounge door opens on any pass; a Hidden Replacement found by any hero applies without a vote; the co-op encounter draw ignores what each player has met; the custodian stays solo).
- Whether PvP may write the Personnel File at once (Task 16 keeps a PvP win in memory until the next campaign save).
- How to flip map routing to the default without turning Possession and other campaign PvP rooms into map runs (Task 17).
- The impostor's win recording the stand-in Manager as beaten (Task 16).
- All provisional numbers listed per task (Phase 4.5).

## Commands

```
NODE_PATH=<jsdom 26.1 + three 0.128.0; peer 1.0.2 + peerjs 1.5.5 for coop-services-online>
node --test *.test.cjs                          145 pass (c881ac8); 157 pass (964cd60, 313c921, 2797def)
node tests/<suite>.cjs                          see "Checked and holds"; logs in logs/
node tests/risk.cjs (4 runs)                    2 pass, 2 fail 14.13 (L-1)
copy of risk.cjs printing props by kind (8 runs) 4 fail 14.13; no crates or pillars in any Review arena
node scripts/counts.cjs                         M-10 table (logs/node-counts.txt)
node scripts/seam-A/{brk,rv,ups,rsv}.cjs        H-1 (K=rnd for R&D), H-2, H-3, M-1
node scripts/seam-B/{clean,rs2,ot2,paths}.cjs   saves, M-3, M-4, fight counts
node scripts/seam-C/{heal,mysgive}.cjs          M-5, M-6
```

Rechecks on later revisions: `logs-964cd60/` (Task 16), `logs-313c921/` and `logs-2797def/` (Task 17, including the co-op labs and `seam-A/ups2-313c921.cjs`, which saves through the game's own shared-run path).

The seam scripts expect the repo at `/home/user/bbi`; change the paths at their top to rerun elsewhere.
