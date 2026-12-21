# Testing 1 • Decisions for the owner

[Audit 3 decision register](BBI-Audit-3-Decisions.md) · [Measured results](BBI-Testing-1-Results.md) · [Balance](BBI-Testing-1-Balance.md)

**None is approved here.** The five presentation fixes can proceed independently. The choices below preserve current saves, item IDs, eligibility and host authority unless a later brief explicitly changes them.

## Three useful answers before the next multiplayer change

1. **Refresh** — Should a player on the same device be able to rejoin a still-live co-op or competitive room? I recommend yes, with a visible grace period. Host migration can wait.
2. **Shared dial solution** — Should solving reveal a proposed route change that the party votes on? I recommend yes. Keep the solo solution immediate.
3. **Visitor and Overtime protection** — Should an enemy that ignores the visitor still be able to hit them with a stray projectile? I recommend yes, with an explicit warning. The two allegiance failures below show why the wording matters.

A short reply like “live room only, vote, stray shots count” is enough. The remaining choices can wait for more player data.

## Network, votes and credit

| ID | Evidence and implication | Proposal and alternative |
|---|---|---|
| D01 | A browser guest refreshed after queueing a purchase. Another pair preserved 125 and 51 shards and the guest’s solo checkpoint after a live-host rejoin. Two clients later agreed on 245 gold and two charms. Host survival, replay and seat identity mattered. A solo checkpoint is separate. | Restore the same seat on a live host first. A full room snapshot or host migration also needs authority transfer, expiring tokens and a settlement boundary. Do not promise either on the title. |
| D06 | An assisted shared restructuring needed approval and resolved once. The dial replacement path at index.html around 24208 does not have the same consent step. | Record the solve once, vote on its consequence against the offered graph revision. Alternatively reveal an optional fork, which changes routing. |
| D08 | Human-seat simulations cover independent campaigns and shared runs. They do not establish bot fairness at invasions or votes. | Leave campaign PvP fill off. If requested, allow labeled opt-in bots on separate runs first. Mandatory fill affects rankings, kill credit and disconnect policy. |
| D09 | In 32 ticket/zone placements, Barrage Overtime and Vault Visitor each had zero target samples out of ten, but two shots and 34/39 HP loss respectively. Direct targeting and projectile collision are distinct. | Keep incidental danger, explain it on the ticket, test allied lanes. Projectile immunity would make safe body blocking possible. Full hazard immunity goes further and changes room risk. |
| D15 | In three simulated co-op clients a 1–1 split waited. When the abstainer left, both remaining pages took the guest's door once. Equal guest support is a different case. | Keep revoting with a visible prompt. Seeded resolution shortens deadlocks but takes agency away. Avoid silent host priority. |
| D16 | Mixed profiles shared the host's 120 HP in two browsers. Personal earnings differed in both simulations and the assisted browser pair, and a hidden elevator followed host eligibility. | Retain host gates, state the bracket and shared benefits in the lobby, keep personal unlocks earned. Union can reveal discoveries early. Intersection removes options for veterans. |
| D17 | New solo opens on Map. Fresh co-op and Duel host rooms showed Classic. Explicit Map FFA produced independent stop lists of 32, 33, 36 and 35. The same opening rules can yield different opportunities. | Advertise the chosen route and independent maps. Consider Map by default for compatible new rooms after verifying co-op. Preserve saved choices. A common competitive seed or shared PvPvE Map changes fairness and needs a separate decision. Arena stays contiguous. |
| D18 | The live-enemy system and scripted credit can be isolated. A public role transfer remains unproven. | Prove the present transfer in a human match first. Approve traps, partial boss roles, kill scoring or hill control individually. Each adds control and credit rules. |
| D19 | Public Character reported device save. A simulated account and 86 Workshop assertions exercise recovery, without any real account identity. | Keep device saves on Pages and test the adapter where available. Do not add a backend or sum two snapshots. Cross-device play needs explicit conflict rules. |
| D22 | Clean, interrupted and replayed competitive credit sequences survived the tested write boundaries. Broader recovery sweeps hit runner limits. | Prefer persisting confirmed competitive credit promptly with deduplication. Delaying until the next ordinary save reduces writes but extends interruption exposure. Retain pending records. |

## Career and content

| ID | Evidence and implication | Proposal and alternative |
|---|---|---|
| D02 | Victory thresholds and loaded brackets held across the path sample. No gameplay requirement for another currency emerged. | Use reversible labels on existing victories. Keep species, profession and individual rescued seniority independent. Separate rank XP would require migration. Leave names open. |
| D03 | Independent Manager and Director counts held with the current profession roster. Long routes repeated zones frequently. | Try one optional corporate Director within an existing duty. Keeping the current roster costs nothing. A guaranteed fork affects seed compatibility and encounter frequency. |
| D04 | R&D acted on the guest's build once across a simulated interruption. A rank has a clear cap and rollback value. | Keep rank-only until a specific Power has two meaningful properties. Then compare one two-option preview with rank only and version any refund history. |
| D05 | Assisted Reviews changed Haymaker from cover and one circle to no cover and three impacts, Belfry Keeper to repeat charges without pillars, and Chairman phase two to two overlapping zone tricks. Fourteen other opponents lack bespoke variants. | Keep this trio while testing whether players recognize and voluntarily repeat them. Extending to all 17 would multiply tell, payout and co-op checks. |
| D07 | The Personnel test kept the two pending records out of the usable inventory. No combat data can rank undefined effects. | Reserve Forged Badge and Audit Trail. Approve trigger, rarity, enemy versus rival behavior and retroactive eligibility together, or retire the records without losing discoveries. |
| D20 | Two independent phone-sized observations found overlapping hub signs. Current cameras include side-view gameplay. The L6 handoff records no approved replacements. | Fix sign placement now. Keep polished isometric corporate yōkai as the art direction. Moving exits to a player-relative anchor or changing shaft physics requires Look approval and a shared multiplayer anchor. |
| D21 | A generated one-room detour exists alongside normal routing. An impostor replacing a duty and a bonus fight do not serve the same purpose. | Preserve tier completion and pay actual opponent credit once. Counting both inflates progress. Expand detours only after measuring voluntary entry. |

## Balance and retention

| ID | Evidence and implication | Proposal and alternative |
|---|---|---|
| D10 | The 119-piece rival sweep and 18 Duo routes establish broad interaction coverage. They do not estimate win rates at rank six. | Keep Unrestricted at six for ranked Powers and preserve singles. Compare equal-budget level 4/6 builds by trigger before allowing per-Power exceptions or uncapping. |
| D11 | Earn on Hit at index.html around 24455 stops at six per seat and excludes checkpoints. No matched fast/slow race established parity. | Keep six temporarily. Measure hits and seconds to grants 1 and 6 for rapid fire and heavy melee. A cooldown shifts advantage toward burst, a per-stage cap rewards survival. |
| D12 | The 90-second competitive timeout and remaining-health rule are distinct from solo deadlines. Scripted resolution gives no human stall-frequency estimate. | Keep 90 and final-only available. Prefer Director checkpoints to bound interruptions. Assignment cadence yields more rounds. Measure at least ten rounds, ties, forced finishes and waiting time before changing. |
| D13 | The nine-piece effects comparison registered the Adrenaline change on enemy kills and not on rival knockouts. Repeatable checkpoint KOs make unlimited procs risky. | Keep current behavior pending choice. If approved, trigger Adrenaline only on credited final eliminations. Compare no proc to lethal-only, including second life, possession and self-damage. |
| D14 | A fresh end record grew from 61 characters to 100,584 at 11,050 unique results. Replaying the oldest ID was still rejected. This measures one record, not device quota. | Keep membership protection. Measure full serialized saves on target devices before migrating. A compact ordered ledger needs a legacy membership check. Arbitrary eviction risks double payment. |

## Content held by the existing plan

Phase 4.5 payout, risk and frequency work, Phase 5 balancing and Phase 7 endgame remain separate. Employee of the Month, Drum Vaults profession, permanent Lounge access, extra R&D including Fusion, more starting slots, named promotions, Founder content, conspiracy conclusion and prize, Endless milestones and formal speedrun categories remain open. Keep existing Rule Changer eligibility and Trial Pacts during testing. A separate Trials mode requires its own scope. No gate here authorizes art integration or game edits.
