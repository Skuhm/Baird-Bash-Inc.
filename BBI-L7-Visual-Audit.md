# Tower playtest gallery

**Original is on the left. Tower is on the right.** These are Chromium renders from the game. The standard pairs use one paused simulation state with the local preference changed between frames. Idle pose, lighting phase and particles can advance. The network images use different players. The cast is cropped and enlarged. All review decisions remain with the owner.

## Combat and light

The first pair shows the entrance to a live Crawl fight with the HUD. The second is a staged stress test using fourteen live enemies, a hazard, an attack, three player bolts, an incoming shot and a boosted build. The pose and placements are controlled to make the comparison repeatable.

![Crawl gameplay](tests/evidence/l7/combat-hud.webp)

![Crowded melee and projectiles](tests/evidence/l7/crowd.webp)

The biggest obstruction in the early crowd capture was a full-size white particle covering a target for one frame. The pool had not applied its scale yet. Tower sets size when a burst starts. Combat feedback keeps distinct warning outlines, charged enemy flashes, projectile direction, attack arcs, dash traces, elemental colors, critical sparks and small pickup glints. Existing powers, charm triggers and transformations keep their game-specific art and timing where the game provides them. There is no new transformation mechanic or separate bespoke animation for every possible build.

## Characters

From the top, the Kabuto guard, Onmyōji analyst, Giant Spider (Tsuchigumo) and Dune Warden (Sand office nushi). Both columns use the same saved character specification through the game's hero renderer. The player clamp applies here. These are not all enemy spawns. The dark legs and abdomen and the continuous segmented body are preserved. Compare readability against the floor as well as the other column.

![Four playable bodies](tests/evidence/l7/cast.webp)

## Boss encounters

The Belfry Keeper, Mothlight boss and Crucible boss in their own rooms. The player was positioned nearby for scale. Enemy controllers retain their own warning shapes and origins.

![Boss comparison](tests/evidence/l7/bosses.webp)

## Eight departments

The camera follows a staged player position near the rear of each department to show the work bays. Each location comes from the actual practice room builder.

**The Crawl, Barrage Hall, Drum Vaults and Crucible**

![First four departments](tests/evidence/l7/departments-1.webp)

**The Plunge, Mothlight Hollow, Trial Halls and Trap Vault**

![Second four departments](tests/evidence/l7/departments-2.webp)

The rear galleries now support cabinets and desks across carved floor edges. Framed windows and pagoda-like eaves sit outside the collision shell. The Plunge has no loose scenery in the manifest. It uses stacked structural bays and moving rails. The second repeated barrel slot in the Crucible uses an andon. The generic foreground grass and old market stand give way to a service counter and coordinated department fixtures. The working props retain their original silhouettes where they communicate vaulting, flipping or breaking. Magma, water and other hazard overlays keep the game's warning colors.

## Crossroads and exits

![Lobby and service counter](tests/evidence/l7/crossroads.webp)

![Three completion choices placed using the live door builder](tests/evidence/l7/gates.webp)

## Small screen and multiplayer

The first row is a 390 × 844 desktop Chromium viewport, with six enemies staged around the hero. The second is a mixed three-client PvPvE run shown by two different cameras. It was recorded during integration before the final particle and meshing pass. Compare the player markers and hostile warnings, not the exact positions of the participants.

![Portrait viewport](tests/evidence/l7/mobile-hud.webp)

![Two views of one multiplayer run](tests/evidence/l7/multiplayer.webp)

Four live participants in one shared run. The two rows show P2 and P1, then P4 and P3. The initial four-client test had an incomplete input trace, documented in the regression report.

![Four player views](tests/evidence/l7/four.webp)

A guest invades and loses a Duel. The views below show the invasion and each player’s result. The compact match overlay covers a large area at 512 × 336. Existing controls and match text are preserved for this evaluation.

![Duel and resolution](tests/evidence/l7/duel.webp)

## Decisions for art review

- Is the guard tall enough against large enemies at Normal zoom? Are the Spider's rear legs distinct enough on the darker material sets?
- Is the boss-to-player ratio comfortable in the smaller rooms? A boss can still cover small enemies behind it.
- Do the shared structural bays look sufficiently different across departments? The architecture is intentionally consistent, with more individual detail in furnishings and lighting.
- Are the warm illuminated platform tops distinct enough from damaging areas in the Crucible? Evaluate a fast build and four participants on a physical phone.
- Should the optional layouts be candidates for campaign rooms? At present their evaluation is confined to Practice.

Validation established construction, rendering and selected behavior. A nonempty image cannot establish that all 83 characters, every variation or every animation has the desired artistic quality. No asset has been approved by this pass.
