# BBI • Testing 1

**Round 1 · 20 December 2026 · [Play](https://skuhm.github.io/Baird-Bash-Inc./) · [Tested revision](https://github.com/Skuhm/Baird-Bash-Inc./commit/d7c896fb2bf9a2f9bb124e94bde13e39aa1e7332)**

**Ready for a supervised solo playtest. Hold multiplayer sign-off and economy tuning.** The public build starts, saves a Map run, resumes and reaches a timed room. A first-time player can lose sight of the choices before combat. In two browser environments the guest found the public host but never joined. Separate local clients demonstrated campaign play, personal purchases, votes, rejoin and competitive results. Neither a live public match nor an unaided full campaign win was demonstrated.

| Read next | Use it for |
|---|---|
| [Results](BBI-Testing-1-Results.md) | Build hashes, actual attempts, 57 runtime obligations, test limits and reproduction |
| [Action register](BBI-Testing-1-Defects.md) | Five player-facing findings and one test defect, each with its own Claude prompt |
| [Balance](BBI-Testing-1-Balance.md) | 90 simulation starts, pacing and economic observations, trial ledger |
| [Phone checklist](BBI-Testing-1-Device-Checklist.md) | One short solo session, then a paired connection check |
| [Owner decisions](BBI-Testing-1-Decisions.md) | Three questions for the next multiplayer change, all other open choices and alternatives |
| [Player feedback](BBI-Testing-1-Player-Feedback.md) | Running record, currently no human observations this round |

## Decision summary

1. **Protect entry and recovery.** Zero confirmed critical or high defects in the observed cases. No confirmed save loss, duplicate reward, persistent divergence or reopened regression. Direct and relay acceptance are unverified. Stop the affected path on the first reproducible loss, double award, crash, impossible transition or sustained disagreement. Preserve both profiles and event order before retry.
2. **Make a decision readable before asking for it.** T1-01 and T1-02 are medium. Signs overlap at the shop and the available destinations can be beyond the screen. T1-03, T1-04 and T1-05 are low. Retire the spent clock, surface Play on phones and correct the host's instructions. T1-06 is a separate low-severity test error. Fix the firing measurement before attributing the failed comparison to combat.
3. **Test the opening before changing difficulty.** A simple pilot lost 36 fresh simulations. Fourteen banked zero shards. In assisted short-route walks 48/48 encountered a Duo offer, typically around room six. No one has established whether first-time players reach that payoff or understand the recipe. Keep high-end combinations intact. Preserve the shard table pending returning-player data.
4. **Remember the Audit 1 failure.** Independent seats can be in different campaign nodes and survive a transfer back to their own run. Co-op and shared Teams have joint transitions. A fresh room can start on Classic even when a fresh solo player expects Map. Compare the route selector and the actual room before calling a session representative. Quick Arena results cannot validate campaign PvP.

## Matrix and coverage

**56/100 questions answered at the specified evidence level. A further 24 have partial evidence. 20 remain open.** Breadth reached 80%. This is a round-specific checklist. Each phrase separated by a middle dot in a cell is one question, read across the row from left to right. Each row has ten equally weighted questions. The percentage counts only the answered column. Partial work earns zero toward it. A reproducible failure can answer a question. A simulated answer carries only the stated scope. No percentage here represents fun, requirements implemented, release confidence or pass rate.

| Stage and area | Answered at stated scope | Partial evidence | Open | Answered |
|---|---|---|---|---:|
| 0 · Public and solo | Served bytes · fallback start · fresh title · Character reload in lab · Map start · public resume · assisted defeat and Again | Live combat controls | Returning save across devices · public solo win | 70% |
| 1 · Campaign | Six brackets · lane width · required forks · Assignment lengths · hybrid duty counts · secret path rules · assisted Chairman outcomes | Traversal across seeds · continuous career advancement | Naturally earned last bracket | 70% |
| 1 · Combat | Dash motion · rival hit protection · enemy status effects · objective timeout · boss entry across zones | Player aim · collision edges · readable tells · natural boss difficulty | Human reaction timing | 50% |
| 1 · Builds | Power caps · full Charm row · selling and reclaim · Inspiration choice · Mastery activation fixtures · Duo and evolution paths · rebuild preview, cancel and confirmation | Unrestricted match parity · intended build access | Player preference distribution | 70% |
| 1 · Workshop | Three upgrade tracks in fixtures · failed payouts · assisted win payouts · first bonuses · refund gating and transactions · old saves and replay | Extended crash sweep · repeat purchase timing | Actual account conflict · earned completion time | 60% |
| 2 · Modes | Shared co-op choices · separate three-way and FFA sims · Teams pair succession · PvPvE survivors · Arena center · assisted invasion return | Duel fidelity · Possession continuity · repeated complete matches | Unaided public group clear | 60% |
| 2 · Network | Public discovery · local relay purchases · simulated vote interruption · four-run local load | Public transport attempt · mixed progression life cycle | Verified public direct play · verified public relay play · real packet-loss recovery · cross-network settlement | 40% |
| 3 · Discovery | Service transactions · persistent Mystery consequence · risk and Reviews · environmental unlocks · alternate paths · NPCs and mimics · File and clue redaction | Natural puzzle access · reward appeal | Unaided conspiracy completion | 70% |
| 3 · Presentation | Title bounds · projected sign bounds · post-timeout HUD | Isometric motion · room geometry · rotation and touch | Real focus recovery · physical frame pacing · battery · heat | 30% |
| 4 · Pace and appeal | Pilot time to reward · simulated shard rate · assisted room durations · simulated route variety | Human difficulty inference · build diversity in ordinary play · repeat incentive | Human enjoyment · voluntary replay · human downtime | 40% |

**Interpreting the stages.** Stage 0 blocks broader release. Stages 1–3 can continue independently. Stage 4 can describe pacing and make hypotheses now. It needs player evidence before tuning. Public gameplay acceptance succeeded in zero of three join probes that reached room discovery. Zero physical devices and zero unaided full wins were observed. All six Map brackets, all eight professions and all nine requested multiplayer categories received at least an isolated probe. See the [crosswalk](BBI-Testing-1-Results.md#runtime-handoff-crosswalk) for narrower conditions. No historical row changes.

## What to look for in play

The intended loop is a short, understandable challenge followed quickly by a consequential choice. There is mechanical room for both a first-time player and someone chasing extreme combinations. The strongest measured evidence is that earned effects can change both pack and rival behavior, that the same progression gate can create different routes and that prior choices carry into later stops. The weakest evidence is the first minute. Route discovery, learning a new control rule and reading an offer all compete with the first fight. A 40.9-second ordinary-room median in assisted Map play hides different goals and excludes test-resolved fights. A 150-second relic clock is a ceiling. Neither describes a player's perceived pace.

**Design recommendation.** Prioritize a visible next action, a short explanation of the active objective and an unobstructed way out. Test whether the player can name their next two options, identify what caused damage, describe a reward that changed their plan and choose to retry. Keep the differences between rhythm, descent and brawl rooms. Test an optional trigger preview before adding more effects. No evidence here justifies a global nerf, another currency or another compulsory activity.

## Evidence rules and sources

- **Static inspection** identifies a mechanism or boundary. **Independent unit test** means a module check rerun here or a new isolated probe. **Simulated gameplay** includes jsdom, graph walks, directed inputs and speeded or stepped runs. Even no-rescue simulations do not count as unassisted browser play.
- **Assisted browser gameplay** includes hooks, held frames, synthetic account faults, altered networking, prepared profiles, automated rescue or forced outcomes. **Unassisted browser gameplay** uses ordinary UI controls without changing gameplay state. It can be automated and supplies no human opinion. **Public deployment verification** separately identifies served bytes and reachable services.
- **Physical-device verification**, **owner feedback** and **author-reported evidence** have separate status. Neither a simulated phone nor a prior author's successful run enters the first two. Prior reports provide test targets only. Failed attempts remain in Results.

[Closure](BBI-Audit-3-Closure.md), [handoff](BBI-Testing-1-Handoff.md), [original matrix](BBI-Audit-3.md), [decisions](BBI-Audit-3-Decisions.md), [remediation review](BBI-Audit-3-Remediation-Review.md) and [final fixes](BBI-Audit-3-Final-Fixes.md) govern entry. The implementation remains 50fc866. Audit 3 stays closed at 528/607 (87.0% implementation coverage). The 20 partial, two decision-dependent missing and 57 runtime items keep their original meaning. Twenty-two deferred items stay outside the denominator.

Planning 1–3 and Audit 1–3 context informed the cases, especially the requirement to use the campaign and retain deliberate overpowered builds. Sources include [Design](DESIGN.md), [Multiplayer](MULTIPLAYER.md), [Workshop](WORKSHOP.md), [Tasks 1–9](BBI-Claude-Tasks.md), [10–18](BBI-Claude-Tasks-10-18.md), [Planning 3](BBI-Planning-3-Handoff.md), [campaign](BBI-Campaign-Handoff.md), [map](BBI-World-Map-Plan.md), [charms](BBI-Charm-Progression.md), [Duos](BBI-Duo-Design.md), [recipe data](BBI-Duo-Routes.json), [PvP deployment](BBI-PvP-Deployment-Audit.md), [Planning 3 audit](BBI-Planning-3-Audit.md), [Audit 2 controls](BBI-Audit-2-Fixes.md) and [prior runtime evidence](BBI-Runtime-50-Results.md). The Look conversations and private L6 handoff set the approval boundary. Review concerns the running game. No unapproved replacement models or generator experiments are scored as missing.

## Next development phase

Run a narrow presentation and test repair round, then Testing 1 retest on the served revision. First repeat a fresh and resumed opening, deadline and Duel controls. In parallel establish a public connection, shared routing and single-payer settlement on two devices. Use the three decisions in [Decisions](BBI-Testing-1-Decisions.md) before changing room restoration, dial consensus or visitor damage. Continue the natural solo and co-op sample after those checks. Record menu time, cause of death and voluntary repeat separately. Leave Phases 4.5, 5 and 7 to their approved scope.

## Consolidated Claude prompt

```text
In Skuhm/Baird-Bash-Inc. start from current main. Read BBI-Testing-1.md, BBI-Testing-1-Defects.md and BBI-Testing-1-Results.md. Compare runtime changes since 50fc866. Preserve concurrent work, historical audits and the original evidence. Implement only T1-01 through T1-06 to their individual acceptance criteria.

First fix T1-06 in the Duel test only. Observe confirmed Barrage fire for the correct seat and run. Include reload, no-input and enemy-shot controls. Report movement separately with comparable clear movement windows. For T1-01/02 keep shop, dial, hero and route cues legible, give an accurate direction to each reachable ordinary destination and preserve hidden information, map topology and world triggers. T1-05 must show actual guest steps per mode. T1-03 must retire the spent clock after resolution without affecting penalties or deadlines. T1-04 must surface a complete Play or Resume action and friends access before the long guide.

Verify fresh and returning saves, all listed phone sizes, rotation and desktop, solo and shared views, live and resolved timers and reversed Duel roles. Run relevant regression and negative controls. Keep missing samples, public transport gaps and owner decisions explicit. Do not tune economy, combat, caps, targeting, saves, voting or progression. Do not integrate Look experiments or deferred content. Commit focused fixes and tests to main, verify the deployed game bytes and report links, revisions, reproductions, before/after results and remaining risks for an independent Testing 1 retest.
```
