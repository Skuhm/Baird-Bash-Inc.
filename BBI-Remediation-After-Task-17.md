# BBI · Audit 2 remediation after Task 17

Work on the queue in [BBI-Audit-2-Remediation.md](BBI-Audit-2-Remediation.md) ("Repair queue after ef05c3c"), in its priority order, from main at ee21015.
Each entry names the commit, what changed and the check that proves it. Tests run with Node 22, jsdom 26.1 and three 0.128 (`NODE_PATH=<node_modules> node tests/<name>.cjs`).

## P0 · Prevent profile erasure

**Rules now in `mergeSave` (index.html), stated in its comment:**
- The economy (shards, Workshop ranks and receipts, lifetime counters, settled payout keys, counted run ids) still moves as one snapshot: between two copies with v2 history, more lifetime shards wins, then the newer revision, then the newer write. A stale copy never undoes a purchase or refund.
- A legacy-like copy (a pre-Workshop-v2 save, a fresh migration of one written once, or nothing) never replaces an economy with v2 history, in either merge order. It raises the lifetime counters and adds only the lifetime shards it proves beyond the v2 copy. Ranks only it holds are not imported, since they may have been bought with shards the other copy also holds. Two legacy-like copies compare by lifetime as before (old-save migration unchanged).
- What the Workshop record proves (Recipe Book, revealed blueprints, refund marks) joins from the other copy. The first-time bonus and settled payout keys stay with their balance.
- Profile sections (`pf`, `disc`, `mys`, `risk`) join whichever economy wins: counts take the larger side (never the sum), sets join, the join is the same in either order and idempotent (`Personnel.merge`, `CampaignSecrets.merge`, `Mystery.mergeProf`, `OptionalRisk.bookMerge`). A copy without a section is an older build's: the local section is kept. Free choices (title worn, Crossroads look) follow the newer write; the night custodian keeps the furthest stage with the choice made there.
- A deliberate reset is a higher reset epoch (`ep.<section>`, saved with the profile): a higher epoch replaces the section, a lower one is ignored. Nothing in the game resets a section yet.

**Checks:** `tests/profile-merge.cjs` 13/13 (the audit's reproduction with three friendly mimics and clue 1; both merge orders through `initSaves` with a stub account; same totals; stale copies; repeated joins; an interrupted write and reload; reset epochs; free choices; v2 stale purchase and refund). Unit checks for each merge in the four module tests. Updated expectations in personnel 16.56, risk "profile record", secrets 12 and map 4b, which asserted the erasure.

**Known limit:** two devices playing at the same time still overwrite each other's account copy until one reloads (each device's own store keeps its progress, and the next load joins it back).

## P0 · Finish durable rewards and review credit

- **Defeats and Reviews save at once.** `riskBeat` no longer queues its records as held events. Alone, a beaten opponent and a passed Review are written the moment the fight is won (they used to wait for the next payout, so Quit, a refresh with a new run, or a crossroads run lost them). In a shared run they settle once their step is confirmed, like every event.
- **Quit settles what is confirmed** (`wkQuitFlush` in `toMenu`). Alone every event is confirmed. After a shared game stops, only this phone's own solo events (frame -1) settle there; a shared step that was never confirmed is never saved (rbCredit already settled the confirmed ones).
- **A failed write is not lost with its run.** An event whose save failed (`e.wf`) rides into the next run on the page (`WK_PEND`) and is retried on every settle until it lands, once. An event whose change itself faults (`metaTry.threw`) is set aside so it can never block every payout after it; a Review this build does not know still counts without a notice.
- **Lifetime cleared and skipped Assignments count as they happen** (`secMiles`, called when a stop settles and when a shortcut is taken; `secRunEnd` is now the same sweep). Alone they are written at once; in a shared run each is a keyed event (`discApply` op `mile`) settled on each present player's profile. `g.route.miles` (run state) lists what was sent, so a shared run never reads a phone's profile to decide.
- **Impostor versus stand-in (policy, kept explicit):** an impostor's stop records the Manager actually fought (the stand-in's zone), never the one on the sign; the stop counts once as that stop's Manager tier. The unmarked elevator's optional fight records nothing. The Management Directory reads that record.

**Checks:** `tests/durable-rewards.cjs` 9/9 (Manager beaten → on the profile, device save and account at once; Review once; Quit then a new run with and without the checkpoint; failed write → Quit → new run → lands once; an unconfirmed shared step neither saved nor carried; the lifetime tally on Quit; a repeated result). `tests/personnel.cjs` 29/29 adds the impostor record check. `tests/map-progression.cjs` 33/33 (its interrupted-payout case now fails two writes, since the record retries the payout at once). Also run: risk 48, secrets 25, stops 99, map 20, door-votes 60, group-modes 108, invasions 58, coop-services 68, coop-services-online 25, run-resume 21, coop-workshop, audit2-cases, solo-smoke; unit tests 161/161.

**Known limit:** if the device store itself refuses writes, a refresh before the next successful save still loses the waiting record (the checkpoint uses the same store).

## P0 · Reconcile map access and recovery

**Which route each mode walks (now stated in index.html above `mapWanted`):**
- **Solo campaign:** the approved branching map (BBI-World-Map-Plan.md) unless the player picked classic. The title screen has a **Route** button (Map or Classic) with a one-line note, remembered on the device (`bbi_route`); `?route=map` and `?route=classic` links set it too. A saved classic choice keeps classic. Classic stays fully playable.
- **Co-op and the campaign PvP matches (Duel, 3-way, teams):** the room's own Route setting (`RS.rtMap`), changed only by the host with a lobby button that every player sees; guests get a line saying which route the host picked. A room starts from the host's explicit saved choice, never from the solo default, so changing the solo default converted no shared or competitive room.
- **Possession, Arena and PvPvE:** never the map, whatever the room says (they have no campaign route). Before this change a host with a saved map choice silently put competitive rooms on the map.
- **Resume:** only a solo map campaign run keeps a checkpoint. Classic, co-op, competitive, practice and play-test runs keep none (a damaged checkpoint is refused, as before).

**Map reward debt and claim API (06.21) is now live.** `CampaignMap.owe` (new) records each payout a solo map stop makes while it is played (Room, Manager, Director, Chairman) on the map run; `CampaignMap.settle` marks it paid once the save holds it. The checkpoint carries what is still owed; a resumed run settles it once; a replayed claim finds it already paid and pays nothing. A shared run keeps no map debt: each player is paid on their own phone outside the shared game, by their own events and settled keys.

**Checks:** `tests/route-modes.cjs` 5/5 (default map, room starts Classic, room Route per mode, Possession/Arena/PvPvE never map, the Route button remembered, resume only for solo map runs). `tests/map-debt.cjs` 6/6 (owed then settled, a failed write leaves it owed and in the checkpoint, resume after a refresh settles it once, a replayed claim refused, no shared debt). `tests/map.cjs` 20/20 (default and Route button), `tests/stops.cjs` 99/99 and `tests/secrets.cjs` 25/25 now ask for classic where they test the crossroads campaign.

## P1 · Competitive record identity

`pfMatch` keys a competitive win by the match's own id (`RS.sid`: drawn by the host, sent to every peer in the run's start, new for every match and rematch) instead of the empty run id plus mode and rounded time. Two Duel wins at 120.1 s and 120.4 s count twice; a redelivered result counts once. PvP still never writes the profile save (Task 16's rule): the credit waits in its own small device record (`bbi_pvp_pend`), is put back on the profile after a reload, lands with the next save and is then cleared. Shards, lifetime totals and campaign wins are untouched.

**Checks:** `tests/pvp-credit.cjs` 6/6; `tests/personnel.cjs` 29/29; `tests/group-modes.cjs` 108/108 (PvP leaves saved progress untouched).

## Also fixed

- `tests/risk.cjs` 14.13 (audit L-1) counted every arena prop, and the grown room adds a random number of walls, ledges and pits, so it failed about half the time. It now counts cover (crates and pillars): some in the ordinary fight, none in the Review.

## P0 · Campaign parity and ownership: tickets and departures (02.28, 02.30)

- **A ticket is its buyer's.** A teammate in a shared team run can travel on another player's invasion ticket only with an explicit loan: a new `L` command (the bar shows "Lend to <teammate> · <ticket>" and "Take the loan back"). The loan is one use, the ticket stays the owner's until the rival run lets the visitor in, and a turned-away visit returns it to the owner, as before. Before this, the partner could spend the lead's pass with no grant.
- **Either resident can set out.** The run's lead may leave on a visit while a teammate stays home; the teammate keeps the run going and holds its doors (the old "Your teammate holds this run while you are here" refusal is gone). A loan the leaver made does not outlive their leaving.
- Accepted-entry charging and the existing refund paths are unchanged (spent only when the rival run accepts; given back on refusal or a drop).

**Checks:** `tests/invasions.cjs` 64/64: a pass without a loan is refused; a loan keeps the pass the owner's until used; the visit on a loan; the lead sets out while the teammate is home, the home keeps running and the lead comes back to it; plus the existing transfer, refusal, freeze and race cases.

## P1 · Personal prices and Mystery deposits

- **Heal price identity (`healBook`).** A competitive hero's recovery price ladder is keyed by their side for the whole match, so a visitor arriving, falling, being out or leaving no longer moves it (the audit's 45 → 30 → 45). Co-op and solo keep the one shared ladder.
- **Mystery deposit value (`mysGive`).** A deposit that cannot go back into a slot (you carry another copy, or no slot is free) now comes back as its sale value with the Reclaim cap (`sellValue`), never the full shop price. A second cancel pays nothing.
- **Closet reservations after a Restructuring (`closetRevalidate`, in `ROUTE_AFTER`).** If no Utility Closet is left ahead, each hero's reservation is released and the owner is told; nothing was charged. With a Closet still ahead it is kept.

**Checks:** `tests/economy-p1.cjs` 5/5 (the audit's heal sequence; co-op ladder; reservation kept and released with a notice). `tests/mystery.cjs` 22/22 adds the reacquired-copy and full-slots cases and the repeated cancel. Also run: rnd-lounge 29, coop-services 68, run-resume 21, services 29, group-modes 108, personnel 29; unit 161/161.
