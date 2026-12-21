# Testing 1 • Action register

[Evidence](BBI-Testing-1-Results.md) · [Decisions](BBI-Testing-1-Decisions.md) · [Priorities and consolidated prompt](BBI-Testing-1.md)

**Round 1 · 50fc866.** Five reproducible presentation and instruction issues. Two medium and three low. One additional low-severity test defect affects the Duel evidence. No confirmed critical or high implementation defect, save loss, duplicate settlement, persistent divergence or regression in this sample. A medium issue can impede a new player before combat. A low issue has an accessible workaround. Priority is the order of work, independent of severity. No Audit 3 repair reopened.

All positions below use CSS pixels with top-left origin. Public observations use Chromium touch emulation. The separate measurements used the same HTML with the frame callback held, game time stepped and real WebGL drawn at the sampled positions. This can alter camera travel between observations. The first stationary hub, with no hero displacement, is the reproducible reference. Physical iPhone behavior remains open.

## T1-01 · Overlapping puzzle and shop signs

**Medium · Visual usability · P1 · Crossroads, discovery, first purchase.** The shop prompt and three symbols obscure each other. A new player cannot reliably match a symbol to a pad.

- Reproduce on fresh Map, Easy, pick an Inspiration and leave the hero at spawn. Wait for the banner to clear. Inspect the three diamonds and the shop at 375 × 667 and 390 × 844. Also rotate.
- Expected each visible symbol, interaction hint and shop label can be read and related to its target. Observed in public fresh and resumed screens. At 390 × 844, the three 104 × 34 boxes began at (198,428), (210,447), (248,453). The third overlapped 70 × 19 pixels of the 70 × 47 shop box starting at (281,425). The Personnel File label also crossed the hero. At 375 wide the dial boxes began at x 188, 200 and 236.
- Cause in index.html around 120–123, 247–253, 24073–75, 24106–09, 35833–53 and 37028–45. Each dial gets an ordinary sign. Gate widths adapt, while neighboring signs project independently. No collision resolution accounts for the shop or avatar. Narrow styling also drops the dial instruction in the tagline.
- **Individual Claude prompt** — Give symbols compact anchored labels, reserve the player silhouette and show a short contextual action near the pads or shop. Preserve world positions, hidden conditions and other players' views. Exercise all three symbols before and after a turn. Check 320 × 568, 375 × 667, 390 × 844, 844 × 390 and desktop. Require no overlap of relevant text, no reveal of the solution and a readable shop action on entry and resume. Coordinate with T1-02. No art swap or owner decision required.

## T1-02 · Destination choices start outside the view

**Medium · Usability · P1 · Route selection and exits.** Walking and the pause map remain available. This is a wayfinding issue. A hidden gate is not evidence of a missing graph edge.

- Reproduce as in T1-01. Before walking, compare the map with the visible signs. In Trap Vault, let the first relic room expire near spawn with health left, then look for the doors indicated by the prompt.
- Expected a visible way to locate each offered direction before committing. At 390 × 844 the three opening signs started at x 347, 422 and 497 with width 69. None fit. At 320 × 568 the starts were 285, 347 and 409. At 844 × 390 the first started above the viewport at y −51 and the last beyond x 859. In the sampled 375-wide Vault, Slide Gallery and Skull Shaft started at x 471 and 555 after timeout. The hint said to walk into a door. W+D did reach a central gate during the controlled run.
- Cause in index.html 1768–77, 7483–7538, 35833–53 and 37013–45. An isometric follow camera centers the hero. Projecting a label and spacing adjacent gates does not guarantee an onscreen destination or bearing.
- **Individual Claude prompt** — Add compact, ordered edge cues or a collapsible route preview, with near-door detail and clear relation to actual gates. Respect revealed choices and lock state. Test all T1-01 sizes from spawn, after a win, after timeout, on resume and during shared votes. Require every usable direction to be discoverable from the current view without covering the hero or thumb controls. Keep gate coordinates, collision and voting unchanged. Moving physical exits depends on D20.

## T1-03 · Expired clock still warns during exit selection

**Low · HUD state · P2 · Objective feedback.** A spent red clock competes with the next instruction after a survived failure.

- In a Trap Vault relic room leave the relic alone through the 150-second deadline. Survive the penalty and wait for gates. The assisted browser showed 48 HP, three prior enemies removed, room done, two exit labels and the walk-to-door hint together with a red TIME 0s. The room was already over. A public 320 × 568 Drum Vaults run independently showed TIME 0s with two reward doors and the exit hint.
- Expected the failure consequence and exit prompt to take over. index.html 19827 onward, 35975–86 and 36072–76 read the area goal and format its remaining seconds after resolution. The measured deadline itself was correct. This is separate from Audit 3 clock accuracy.
- **Individual Claude prompt** — Suppress the spent countdown in settled exit selection or replace it with a brief resolved outcome. Assert the last live second, resolution, penalty once, clear or timeout exit state, and next room clock reset. Keep deadlines and rewards fixed. Test ordinary, survival and boss objectives and shared HUD. No dependency.

## T1-04 · Play controls below the first phone screen

**Low · Onboarding · P2 · Fresh title.** Scroll works. A new player can miss both the game start and the friends entry.

- Open the public game with fresh storage at 375 × 667. The Easy button's top was y 744.3 and height 61.4. At 390 × 740 only part of it was visible. A long static control guide precedes the actions, including desktop instructions.
- Expected a fully visible primary action and a clear indication of further options. See index.html around 156 and 483–523.
- **Individual Claude prompt** — Place a clear start action and quick access to Play with Friends above long instructions, keep all difficulty and Resume choices unambiguous, and make the full guide expandable. Verify a new and returning save at 320 × 568, 375 × 667, landscape and desktop. Easy or Resume must be wholly visible without initial scrolling, with no accidental run replacement. Do not change route defaults. No dependency.

## T1-05 · Host gives the wrong joining directions

**Low · Instruction defect · P1 quick fix · Online onboarding.** A guest following the literal wording may pick the wrong multiplayer entry, especially the separate quick arena.

- In Play with Friends! choose PvP campaign · online → Host a game. Read the host's instructions against a fresh guest's title and lobby. The room says to tap “Play together” and then “Join”. Play together is a heading. The actual path uses Play with Friends!, a mode entry and Join with a code before Join. Confirmed in a public Chrome host room.
- index.html 518, 773, 843–850, 29775, 29812 and 33960. Literal help copy diverged from the controls. This did not cause the measured transport timeouts.
- **Individual Claude prompt** — Derive the guest help from the actual active entry flow. Show the exact button sequence through Join with a code, entry and Join. Verify from fresh host and guest screens for co-op and campaign PvP, keeping quick Arena distinct. Add a browser assertion comparing the visible instructions to reachable labels. No protocol, account or mode changes required.

## T1-06 · Reload can hide a real Barrage shot from the Duel test

**Low · Test implementation · P1 before judging control parity.** This can generate a false alarm and send combat work in the wrong direction. There is no confirmed player-facing firing defect.

- In tests/rt/b-duel.cjs around 55–70 and 91, the starting ammo is read before a movement interval. The final read tests for lower ammo or more generic projectiles. Barrage fires into g.ad.pb and increases g.ad.shots, while reload can refill ammo between the two reads. See index.html 9966–73 and 10153–81.
- The two-browser check reported no host shot against a positive solo shot. That one event lacked the right counters to identify its cause. A separate deterministic simulation reproduced the measurement error 3/3. In Barrage, after count-in, hold shoot for 24 steps. Release until the automatic reload begins. Snapshot ammo 5, generic shots 0 and Barrage shots 3. Wait 35 steps, then hold shoot for 24. Ammo is 7, generic shots still 0, Barrage shots 4 and one player round in flight. The old expression returns false. The expected result is one confirmed shot.
- **Individual Claude prompt** — Fix only the test. Read the tested hero's Barrage fire count immediately around accepted shoot input in the correct run, with a bounded simulation-time window and a readiness check. Log starting ammo, reload and roll state. Require a true increase in the settled record. Cover a fresh magazine, reload spanning the old sampling interval, withheld input, unrelated enemy shots and reversed seats. Keep the movement assertion independent. Match the floor, spawn, usable path, kit, accepted input duration and start of movement. The second pilot recorded a real shot on both sides but also 4.46 versus 1.63 units/s from different starting points. The withheld-input control must fail the positive-shot gate. Repeat with two clients and the same solo control. Preserve original failed evidence. No production combat change.

## Items kept out of the repair count

- T1-B1, B2 and B3 are the early survival, repeat economy and variety questions in [Balance](BBI-Testing-1-Balance.md). They need player observations and controlled comparisons.
- T1-L1 is public transport. T1-L2 covers physical devices and account runtime. T1-L3 covers incomplete runs, timing limits and test transport. See [Results](BBI-Testing-1-Results.md). Do not assign a game cause from a runner timeout.
- D01–22 remain decisions. D09 includes two failed allegiance assertions. No documented approval for projectile immunity. Deferred economy, later endgame and unapproved art remain outside this repair list.
