# Tower playtest handoff

Primary URL — [Baird Bash Inc.](https://skuhm.github.io/Baird-Bash-Inc./)

## First play

1. Open Settings → Display → Visual style. A profile with no saved style starts in Tower. Switch to Original, then back, without resetting the profile. Each participant chooses locally before joining.
2. In Practice, try the Crawl, Keeper and Mothlight boss at Normal zoom. Pause and use Settings to switch while preserving the same room. Then compare the different color and hazard language of the Crucible, Drum Vaults and Trap Vault.
3. For alternative paths, open Practice → Floor plans. Choose an approach such as Hairpin and a room outline such as Twin courts. Walk to the gold lift. The timed encounter begins there. Plunge has a separate shaft-pattern choice. These options are intentionally outside campaign saves.
4. Enter a campaign for the lobby, animated staff and lift corridors. The existing unlocks, signs, merchants and interactions still apply. Try a shared run with different styles on each device.
5. Inspect [the comparison gallery](BBI-L7-Visual-Audit.md). Record approval, rejection or revisions in the original standalone L6 Studio. No in-game setting approves art. Keep its saved reviews and exports private.

## Release identity

| Change | Git object |
|---|---|
| Base main and latest Round 7 record checked | 01766a624a8e106fce2baab4cced375ba943e10d |
| Shared gate placement | aaf64f8886b3584e1a226100760452bd8fd0b5d6 |
| Optional practice geometry | 7c78534a0389b1d505d2a57a545553cf3bcc5560 |
| Game implementation | 86aa5549d66fce6aaa93a313fb3d8426cec8fc2d |
| index.html blob | 6e703cd0dfecab8bfbf926abeaef24727aecbebe |
| tower.js blob | c982bdbbbfb076c67301f3adbb14815f1d823af0 |

- HTML SHA-256 is ba01e621f5582d65745c193d3ff4b1e265ce1cbe310b577a48072a593bf64db8.
- Tower SHA-256 is 773463c84fe070a1b74465fd328de0cc0555cbcf666fda28c31df756f5ac593b.

## Review scope

Read [integration](BBI-L7-Integration.md), [regression evidence](BBI-L7-Regression.md) and [measurements](BBI-L7-Performance.md) before promoting these visuals beyond playtest. The game adapts the L6 art to the authoritative gameplay geometry. It does not install the standalone generator's preview rooms over existing campaign rooms. Approval, physical phone performance and public peer-to-peer coverage remain open.

## Recovery

- **Per device** — select Original. If the asset script cannot load, the fallback still uses the same gameplay and save. There is no account or save migration to reverse.
- **Release rollback** — fetch current main, create a clean branch from it, review later edits to index.html and the lab files, and revert only the L7 commits in reverse order. Include later L7 documentation and test commits first for a full rollback. Use git revert with conflicts reviewed against current main. For only the game renderer revert 86aa554 and keep both earlier gameplay commits. Remove or adjust any subsequently added Tower-only tests in the same rollback. For the original geometry as well, revert 7c78534 then aaf64f8. Run smoke, gate, save and multiplayer checks. Merge normally, wait for Pages, and compare the served files to the new head. Never reset or force-push main.

## Verified deployment

Release [374b0c354e95f9125cbb51544c833287a2df74f6](https://github.com/Skuhm/Baird-Bash-Inc./commit/374b0c354e95f9125cbb51544c833287a2df74f6) contains the game and review gallery. GitHub Pages [run 51224615322](https://github.com/Skuhm/Baird-Bash-Inc./actions/runs/51224615322) succeeded. The public, unversioned playtest URL and tower.js were fetched on December 22, 2026 Pacific time. Both matched the implementation byte for byte and by the two SHA-256 values above. The deployment check initially saw the previous page, then both new files.

Chromium loaded those served bytes in an isolated profile with the repository's local Three.js fallback, entered Practice through the UI with Tower active, paused, selected Original and resumed in the same room without a page error. This smoke check did not use public multiplayer services. The follow-up record changes only documentation and storage evidence.
