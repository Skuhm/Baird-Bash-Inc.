# L7 performance

## Test conditions

Local Chromium 133 using the SwiftShader software renderer. A clean page for each style and viewport, 24 timed renders per scene after three warmups. The camera and seed were held fixed. The crowd is 18 enemies at short range in the Crawl. A one-pixel readback forces GPU work to finish. Each render includes both the world and post-processing pass. Startup is the time from navigation through the first measured frame including test setup and shader compilation. Heap is the JS heap after a forced collection, excluding much of the driver's memory.

The FPS column is 1,000 divided by mean synchronized render time. **This is throughput in a software test, not measured phone or desktop hardware FPS.** Readback stalls and host load are substantial. The main pass started after all network browsers closed. Other test processes could still run. Compare geometry counts more confidently than timing differences. No physical phone, battery, long thermal run, hardware GPU capture or WAN latency test was available.

| CSS size | Style | Scene | Start ms | FPS | Median ms | p95 ms | Draws | Triangles | Geometries | JS MiB |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 960×600 | Original | standard | 1664 | 11.59 | 81.1 | 133.5 | 56 | 68742 | 39 | 8.39 |
| 960×600 | Original | crowd | 1664 | 10.62 | 95.9 | 105.4 | 164 | 90294 | 130 | 10.05 |
| 960×600 | Tower | standard | 1681 | 11.36 | 86.5 | 101.6 | 71 | 72742 | 48 | 13.49 |
| 960×600 | Tower | crowd | 1681 | 9.68 | 104.1 | 121.1 | 160 | 133420 | 121 | 24.79 |
| 390×844 | Original | standard | 1667 | 10.29 | 96.6 | 116.2 | 60 | 68698 | 40 | 8.38 |
| 390×844 | Original | crowd | 1667 | 9.98 | 100.2 | 109.4 | 170 | 90366 | 131 | 10.05 |
| 390×844 | Tower | standard | 1895 | 10.47 | 94.4 | 109.8 | 94 | 74292 | 68 | 13.5 |
| 390×844 | Tower | crowd | 1895 | 7.54 | 131.3 | 165.7 | 185 | 135086 | 141 | 24.84 |

The largest observed cost was the portrait crowd. Median time rose from 100.2 to 131.3 ms and JS heap from 10.05 to 24.84 MiB. A second local browser opened near the end of the portrait benchmark. The earlier portrait crowd pass measured 9.30 FPS for Tower versus 9.94 for Original. The desktop crowd used four fewer draws in Tower but submitted 43,126 additional triangles. Physical-device evaluation is needed before making a performance claim.

## Repeated entry and disposal

The same room was rebuilt twelve times after the crowded scene. Each entry clears the previous world. These are live renderer counters after entries 1, 4, 8 and 12. The other browser sweep also switched among 80 rooms per style. Scene contents vary there, so that sweep alone cannot establish a leak.

| CSS width | Style | Geometries | Textures | JS MiB |
|---|---|---|---|---|
| 960 | Original | 39 → 39 → 39 → 39 | 3 → 3 → 3 → 3 | 8.98 → 9.39 → 9.81 → 9.88 |
| 960 | Tower | 48 → 48 → 48 → 48 | 2 → 2 → 2 → 2 | 14.44 → 14.76 → 15.07 → 14.97 |
| 390 | Original | 40 → 40 → 40 → 43 | 3 → 3 → 3 → 3 | 8.98 → 9.43 → 9.82 → 9.89 |
| 390 | Tower | 68 → 68 → 68 → 68 | 2 → 2 → 2 → 2 | 14.45 → 14.81 → 15.11 → 15.01 |

The counters include cached models and materials. Small increases in live heap remain. This short run cannot rule out a slow leak. Style changes retain original controllers. Hero and NPC rigs, detached death poses, room geometry and replaced prop geometry have explicit disposal paths.

## Work saved and costs retained

- The initial implementation used visible faces per voxel. Merging coplanar patches within a joint lowered the combined geometry for all 170 stock and body-kind builds from 1,244,584 to 522,652 triangles. A separate pre/post check compared area by part and normal on all six axes. The desktop Tower crowd fell from 235,776 to 133,420 triangles. Shape, color boundaries and contact shade remain separate.
- The integrated HTML is 2,610,136 bytes. The local Tower bundle adds 382,776 bytes before compression. Both styles share the game download. The Original fallback still needs Three.js. No new CDN or renderer was introduced.
- The gallery uses opaque and emissive batches. Floor variation is stored in instance colors. Secondary chips share one instance buffer. Full-screen bloom, real-time shadow maps and screen-space ambient occlusion were omitted. The character shader approximates occlusion at voxel edges.
- The earlier contended pass produced Tower crowd p95 times of 490.7 ms at desktop width and 1272.9 ms at portrait width. Use Settings → Display → Pixel size → Big to try a lower internal resolution. Try Original independently on a slow participant. No graphics setting changes network step rate or the simulation seed.
- In mixed sessions the lobby tests observed roughly 33 co-op, 18 FFA, 17 shared Teams and 23 PvPvE simulation steps per wall second under concurrent software rendering. These are multiplayer pilot rates, not a frame-rate benchmark. The GPU-sampled Arena and Duel runs are excluded from these rates.

[Raw benchmark rows](tests/evidence/l7/performance.json) include the earlier contended pass. Run node tests/l7-performance.cjs from the repository root to repeat.
