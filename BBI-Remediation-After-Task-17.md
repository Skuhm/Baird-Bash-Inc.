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
