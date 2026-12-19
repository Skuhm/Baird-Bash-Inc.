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

## P1-04 · Campaign PvP host settings (03.19, 03.20, 03.27–03.32, 03.34–03.36, 03.39–03.42)

The room host's settings for the campaign modes that play real runs (Duel, 3-way and free-for-all, Teams, PvPvE). Possession and Arena keep their own rules. Each setting is a lobby button, travels in the room presence (guests see it) and in the start packet (`mwSanSt` keeps valid values and turns anything else into the normal one), is held by the match (`mwCfg`) and by every run (`g.mwPw`, `g.mwAq`), and is shown to every phone before play (`mwRules`).

- **Powers** (`pwCap`, read by `lv`, `canTake`, `gainPower`). Normal (default) keeps each power's own cap. **Balanced** gives one rank of each power, and a level-up reward offers new powers instead. **Unrestricted** lets a power with ranks stack past its usual cap up to rank 6; the level tables keep growing past their last value (`V3`). **Base kits** offers no power card and a granted rank does nothing; Inspirations, Masteries, Charms and the shop are unchanged, and an empty power reward pays the usual 8 gold. Shop boosts keep their caps in every rule.
- **Power rewards.** Normal (default) is the campaign's pick of three. **Choose** shows every eligible power card (`powerAll`; a friend's pick in a shared run carries the full list). **Random** grants one eligible card with no screen. **Earn on Hit** pays the usual 8 gold for a power reward, and each hit a hero lands on a rival hero (`vsHit` → `mwEarnHit`) gives a random eligible power level, up to 6 per hero per match (`a.mwHit` travels with the hero).
- **Host Workshop upgrades** for everyone (default, as before) or off for everyone, the host included (`st.ups = {}`). With them on, a resident friend in a shared PvP run now starts like the run's own hero (Lucky Start redraw, starting charm; Old Purse, Vigor and Spare Die were already applied), and each hero has their own Second Wind (`p.mwWind`, travels with them) instead of one counter per run that a rival could spend. Co-op keeps its shared counter.
- **Fights: final only (default) or intermittent** (Duel, 3-way, FFA, Teams). With intermittent, each time a side clears a zone its heroes set out for the checkpoint once their picks and screens are done (`mwZone`): the hero is written down as it is, the run waits with nobody home and cannot be invaded. When every side still running has a hero waiting, `mwCheckpoint` builds a round from those notes at a step that follows from the departures alone (every phone builds the same round). The round is fought at full health and never kills (`mwCpKo`: a hero knocked down sits the round out). The last side standing, or after 90 seconds the side with the most health share, wins; a tie has no winner. Everyone goes home on the note they left with, so nothing from the round carries back except the winners' normal power pick (`mwCpHome`). Invasions and the final fight stay lethal.
- **Rival progress** (03.41): each run writes down each zone it clears (`'z'` events); the match bar shows every side's cleared zones and who is at the checkpoint.
- **Rules before play** (03.35, 03.36) now name the power limit, the rewards, the Workshop, the schedule, waiting at the crossroads, that a finished run cannot be invaded, and the forfeit after 20 seconds without a connection or on leaving.
- **Teams is strictly two against two** (03.20): it needs exactly 4 players (the lobby says so). **Play with Friends** (03.19) now says which modes give separate runs and that PvPvE is one shared run. The Teams rules also lost the old "P1 or P2 can leave once their partner is away" line, replaced by the loan rule.

**Not done: campaign PvP bot fill (03.33).** A bot rival needs its own run played to the end by a bot (doors, picks, shop, bosses) and bot seats in the rollback network layer (inputs no phone sends, no stall or drop for them). Co-op bots only follow a human lead. This is a feature of its own; it is listed in the report as open.

**Provisional values (design decisions, easy to change):** Unrestricted cap 6 and Earn on Hit 6 levels per hero (both from the PvP sandbox's earned limit of six; `MW_OPEN_CAP`, `MW_HIT_CAP`); checkpoint round 90 seconds and the health-share tiebreak (`MW_CP_TIME`); full health in the round; Base kits keeps Inspirations, Masteries, Charms and shop boosts; Balanced has no evolutions (they need rank 3).

**Checks:** new `tests/pvp-settings.cjs` 28/28 (lobby buttons, start packet, the guest's copy, every run holding the settings, the rules text, Teams roster, each power limit, each reward rule, Workshop off, a Second Wind each, the checkpoint departure, a waiting run turned an invasion away, the round, a knockout that takes nobody out, the way home at the health they left with, the winner's pick, no second trip for the same zone, the match bar). `tests/audit2-cases.cjs` 33/33 (the 02.28 fixtures now lend the pass first, as the loan rule requires). Also run: group-modes 108, invasions 64, possession 28, arena 47, coop-bots 29, coop-services 68, door-votes 60, route-modes 5, pvp-credit 6, group-online 21, coop-services-online 25, join-diag 15, duel-fallback 6, matches (Teams, four clients over the test network) all OK; unit tests 161/161. `tests/duel.cjs` failed twice under parallel load and passed alone on this build and on c6fa67f (the Duel stall Task 18 lists).

## P0-09 · Durable settlement (07.41, 07.42, 07.43)

- **One write per encounter (07.41).** `wkFlush` settles an encounter's events together (the same run, zone count and room: a payout, the blueprint or recipe it found, a record) through `wkSettleAll`, in one `metaTry`. A failed write saves none of them; the retry saves all of them once.
- **A failed write survives a closed page (07.42).** Every confirmed event still unsaved after a failed write is marked, carried into the next run (as before) and now also kept on the device (`bbi_wk_pend`, at most 64). The next page load settles them (`initSaves` → `wkPendLoad`) and clears the copy. A map run's debt for a payout that the page load already settled is marked paid when the run resumes.
- **Idempotence beyond the kept history (07.43).** The profile keeps its newest 600 settled keys. When the trimming drops every key of a run (never the current run), that run's id is remembered (`META.wk.oldR`, 300 runs), and any later replay of one of its events pays nothing. Policy: an event of a run that old is never paid. Settled keys longer than 40 characters are no longer dropped when the record is read back.

**Checks:** new `tests/durable-p09.cjs` 7/7. `tests/map-debt.cjs` 6/6 (its refresh case now allows the page load itself to settle the kept payout; still exactly once). Also run: durable-rewards 9, map-progression 33, profile-merge 13, coop-workshop all (it failed once under ten parallel suites and passed alone, as on a1c1c78), run-resume 21, stops 99, services 29.

## Offers and Arena integrity (07.90, 07.106, 04.17, 04.18, 04.29)

- **Duo seen state (07.90, 07.106).** `pickDuo` no longer records anything; `duoSeenMark` records a Duo only when it is on cards the hero is shown (a pick from `openNextPick`, or a reroll). Lists drawn and cut (a shop shelf without Duos, previews, a hand an evolution pushes a card out of) no longer use up the rotation. `tests/duos.cjs` (browser suite) now marks the drawn Duo as shown in its rotation check.
- **Single last-killer award (04.17).** The Arena's kill credit is still written before the hit (a killing hit settles the boss inside it) but is taken back when the hit does not land.
- **Elimination and Second Wind (04.18).** In every campaign PvP mode each hero has their own Second Wind (see P1-04); a rival can no longer spend it, and the rules before play say so. The host's Workshop switch now also covers Possession and Arena (off: nobody has one).
- **Short hands and refused claims (04.29).** A milestone or the last center boss with no card left pays the usual 8 gold instead of opening an empty pick. A claim the rules refuse is said on screen and recorded (`g.arn.rej`), never dropped silently. The rules still record three options, with `none` for places with no card, which are never shown.

**Checks:** new `tests/batch3.cjs` 6/6. Also run: arena 47, possession 28, coop-duos, coop-charms, group-modes 108, door-votes 60, coop-services 68, rnd-lounge 29, solo-smoke, pvp-settings 28.

## Traveling hero state and personal counters (02.32, 02.42, 07.89)

- **Personal combat counters (07.89).** Chain, clean rooms, Soak (and its timer) and Adrenaline are now part of each hero's build (`BKEYS`), so in a shared run one hero's chain, Soak or Adrenaline no longer feeds another's, a hit resets only the hero hit, a friend's Soak runs out on their own clock, and a new room clears every hero's chain (`chainReset`). Other run counters (room hits, charges, Volt hits, the Spark count) stay with the run.
- **One traveling combat state (02.32).** The note a hero travels on now carries those counters and the charge meter (`capF` left the skip list). Policy, explicit: kept across a crossing are health, max health, ammo, dash charges, dice, Second Wind, the charge meter, chain, clean rooms, Soak, Adrenaline, the build, the wallet and the bag; reset are position, motion, the current swing and dash animation, hit protection and ledge or drop state.
- **Stable first-contact ownership (02.42).** In campaign PvP a hero's marks on a foe (once-per-hero triggers, pins) follow their seat (`seatBit`), not the slot they arrived in, so a later visitor in the same slot inherits nothing. Co-op and solo are unchanged.

**Checks:** `tests/batch3.cjs` 9/9 adds the three cases. Also run: coop-workshop, coop-charms, coop-duos, coop-bots 29, coop-services 68, group-modes 108, invasions 64, door-votes 60, pvp-settings 28, audit2-cases 33.

## Shared choices and diagnostics (14.11, 14.12, 15.16, 15.19–15.21; Task 9 follow-up)

- **Secret side entrance to a Review (14.11, 14.12).** The side door a solved secret opens used to lead only to the ordinary fight, skipping the Review offer the gates make. When the opponent behind it has an open Review (its ordinary version beaten before, by the same rule as the gates, `rvAt`), the Review now stands beside the side door with the same preview; walking through it (or voting for it in a shared run, as one more door) opts in. The plain side door stays the ordinary fight.
- **Skipped routes dispatch nothing (15.19–15.21).** The shortcut check now records every run event dispatched while the hero takes the lift: none. The skipped Assignment never gets a Wager offer and never enters the route log (so no payout, record, milestone or Wager can name it). **Detour (15.16):** the existing check shows the bonus Room returns to the host's own choices and gives no Assignment credit; the bonus Room pays like any Room (no rule says otherwise).
- **Connection report after joining (Task 9 follow-up).** A guest keeps the connection check line and the "Copy connection report" button after the host accepts them. The report (and the stage log in it) holds counts and fixed words only: no room code, no peer ids.
- **Kept as a design decision, not changed:** whether a solved dial puzzle (Hidden Replacement) in a shared run changes the route at once (the current policy, like opening a door) or goes to a YES/NO vote like Corporate Restructuring (17.07, 15.17). The repair queue asks for this to be defined before changing it.

**Checks:** `tests/batch3.cjs` 12/12 adds the side-door Review. `tests/secrets.cjs` 26/26 adds the shortcut proof. Also run: coop-services 68, door-votes 60, stops 99, map 20, risk 48.

## Map revision and Restructuring transactions (06.22, 08.06, 12.25, 12.26)

- **Doors carry their whole offer (06.22).** A door now carries where it was offered, the run revision it is good for and the map's layout signature (`CampaignMap.offer`). A door offered while a stop is still being played is good for the revision after that stop settles. `CampaignMap.enterStop` checks all three and passes the door's own revision to `choose`, instead of the current one. A door kept from an earlier position, from before a settle it did not expect, or from before a Restructuring is refused ("stale door", "stale choice", "stale layout"). Opening a secret moves the run's revision without moving the run, so the doors on offer at that place are offered again (`routeReoffer`); a door kept from before stays refused.
- **Ballots bound to a revision (08.06).** The hub and room vote keys now end with the doors' offer (node, revision, layout), so a ballot can only carry the doors it was cast on. The existing one-transition guard (`g.doorTaken`, the transition lock) is unchanged.
- **Restructuring as one transaction (12.25, 12.26).** `routeApply` checks the changed stop list on a copy before anything changes; a failure changes nothing and, in a solo run, gives the privilege back. The re-anchoring (what each hero read about the way ahead, Mystery targets and payoffs, Closet reservations) runs on a snapshot of every hero's run state; if any of it fails, the map, the stop list, the pending ballot and every hero's gold, reservations, payoffs, picks and health go back as they were, and the screen says nothing changed. The doors, signs and side door are rebuilt only after everything held, from the new offer. A failed application after a passed group vote shows "NO CHANGE" with the reason; the proposer's privilege stays spent, as it is for a NO vote (existing policy).

**Checks:** new `tests/revision.cjs` 11/11; new unit test in `world-route.test.cjs` (162 unit tests pass). `tests/map.cjs` (browser suite) reads the offer's node. `tests/run-resume.cjs` 21/21 (its fixture opens a secret directly, so it now re-offers the doors as the game does). Also run: map-progression 33, stops 99, door-votes 60, rnd-lounge 29, mystery 22, secrets 26, map-debt 6, route-modes 5, coop-services 68, coop-services-online 25, group-modes 108, invasions 64, pvp-settings 28, audit2-cases 33, batch3 12, durable-rewards 9, durable-p09 7, coop-bots 29, possession 28, solo-smoke clean.
