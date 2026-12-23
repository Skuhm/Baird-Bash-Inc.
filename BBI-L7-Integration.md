# Tower integration

The game base is main at 01766a624a8e106fce2baab4cced375ba943e10d. Its index blob 363dfc6468089549dbcf3f8bcefa414178774f19 matches Testing 1 Round 7. Audit 3 closure stands. The Round 7 independent retest leaves reward, placement, visibility and reliability evidence open.

## Plan and dependency order

1. Keep one simulation. Extract L6's joint builder, preset and role tables, local prop constructors and scenery data. The studio, review store, preview cameras, software renderer and embedded game remain private. No feedback export was available. All art is provisional.
2. Adapt VC, CRT and PM at the rendering boundary. Keep enemy handles, flash materials, hit sizes and the original flight flag read by hazFly. Preserve the creator, stock saves, per-seat poses, support characters and prop break behavior.
3. Fit architecture to the current arena footprint and active gameplay grid. Keep all eight room builders, shaft simulation, lifts, service mats and progression. Isolate geometry changes from presentation. Test door positions from shared state.
4. Tune ambient and directional light, voxel surfaces, floor contact and limited effects. Retain orthographic projection and the existing depth outline.
5. Compare both styles with local settings. Exercise seeded assets, Chromium gameplay, mixed participants, progression and resource lifetime. Recheck upstream before publication.

## Changes in dependency order

| Commit | Boundary |
|---|---|
| aaf64f8 | Completion gate placement for both looks |
| 7c78534 | Optional solo practice geometry and its walkthrough test |
| 86aa554 | Visual adapter, packaged Tower rig and recipe code, browser checks and measurements |

## Architecture and constraints

The authoritative inputs for mechanics were [Audit 3 closure](BBI-Audit-3-Closure.md), [Round 7](BBI-Testing-1-Round-7-Fixes.md), the [independent retest](BBI-Testing-1-Round-7-Retest.md) and the game itself. L6 supplied the character and prop construction code, the asset relationships and the intended room appearance. The Tower audit, five rendered reference sheets, art standard and L5 handoff were cross-checked against that inventory. Original source files, Studio data and review keys remain separate.

- **Rendering.** The two pipelines already use Three.js, voxel meshes and hierarchical joints. The lab has its own scene, pose clock and camera. The game owns the orthographic camera, world units, fixed steps, outline, HUD, input and transitions. It loads the extracted builders from tower.js. On a missing script, the game retains Original and disables the unavailable choice. A local bbi_view setting extends the existing pixel size and zoom preferences. A new profile starts in Tower. Settings can be opened from the title or a solo pause. Set the preference before entering a network lobby.
- **Models.** The creator selects the active catalog. Saved custom settings feed the selected builder. Tower uses the L6 fit, pose and joint routines. Stock IDs, body kinds and gameplay roles are separate sets. The sprite-free mesh adapter attaches the Tower rig to the existing visual parent and retains the original controller and hazard flight flag. Those references matter for guard breaks, attack phases, special attachments and collision. The renderer applies the precomputed role scale with a readability floor. It skips first construction for distant shaft enemies. Seats have independent visual joints. No style, model settings or local graphics state is added to the protocol or checkpoint.
- **Props and environments.** PM retains the functional group, dimensions, transforms and flash material. It can show either its original geometry or the corresponding procedural construction. A noninteractive rear gallery uses the department collection and a separate deterministic art seed. The Plunge uses moving shaft trim and ledges. Hub lifts stand at the existing gate coordinates. Counters and inhabitants preserve service targets. Break, Lost & Found, lounge, merchant, research and ordinary hub appearances use the six collection keys. Arena shares the executive finish. Room, boss, reward and campaign code still own every interaction.
- **Lighting and effects.** Department palettes control the hemisphere, sun and background. Painted side tones and short projected contact shapes avoid a shadow-map pass. Bright trim, inset paper lights and details retain their emission. Character faces use stepped lighting, local voxel occlusion, a cool edge and a material-dependent highlight. One instanced batch caps new effect fragments at 384. Existing telegraphs, damage colors, status cues, reward labels and ability conditions remain active. Death fragments have a six-rig limit and a short release window.
- **Lifetime.** Tower bodies are made on demand, posed in place and disposed on removal. Static work bays are batched by material. Separate prop meshes share the existing damage material. The original model remains available for controller compatibility, so switching has a memory cost. The renderer can do extra work the first time an enemy enters view. See [measurements](BBI-L7-Performance.md).

## What changes geometry

Both looks share doorSpots. In split or shared runs the candidate anchor is a living member of the current run ordered by seat, independent of the viewer. The game snaps the proposed fan to room constraints, checks separation and clearance, then searches a wider area if needed. Special exits that already have their own rules keep them. A cramped room can put the outer gate farther away. This is a change to the earlier fixed placement.

Practice → Floor plans exposes entry paths, room outlines and Plunge patterns. The approach uses a real player and blocked cells. Walking to the lift starts the requested room. The numbered V3 comparison uses standard entry. Maze rooms, mandatory lanes and beat grids retain their own constraints. A proposed outline must survive the game's existing clearance and connectivity checks. Unsupported combinations fall back to the native builder. The four shaft patterns change actual ledge choices. All are independent of the style setting.

This is a constrained adaptation of the generator. The forty live configurations retain their native objectives, elevation, hazards, timers and walkable areas by default. The optional approach is separate from the timed room. Generator-only stairs, alternate heights and new multi-section footprints have not been forced into campaign or network simulation. Those changes would need placement, enemy pathing and replay checks per department. The tower fixtures outside the boundary have no navigation role.
