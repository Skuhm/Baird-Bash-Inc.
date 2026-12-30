# BBI / Blood experiment — stages 1–2 (2026-12-29 Pacific)
**Partial native-compiled port, not a completed game rewrite.** Owner authorized a separate Blood clone. Baseline: main commit `9e3a9ab6bbc56a2f9b0334f63cd30dce8dc9e768`; index Git blob `d95d27c21d14ec4c97f37f8d07f58d6097c5fd69`, SHA256 `2cfb16c089958aae5b14b06ee77d55f875729c2d30f55025762645361bb5c9a5`. Original browser game, rendering, assets, input, save systems, multiplayer and live deployment are untouched. No account saves or network multiplayer used during tests.

## Build and play experiment
Blood 0.0.27 (official release, archive SHA256 cf8ed8424b7a6bf28425c3464ba9f4d4c005bd0a3c424a14df612ece0e28878a); Clang/LLD 19.1.7; Node.js. Run from repo root:
```sh
cd blood-port
blood check
blood test --engine vm
blood build bbi_blood --target wasm32-unknown-unknown --emit cdylib --release -o campaign.wasm
cd ..
mkdir -p /tmp/bbi-blood/lib
cp tower.js /tmp/bbi-blood/
cp lib/three.min.js /tmp/bbi-blood/lib/
node blood-port/build-preview.cjs index.html /tmp/bbi-blood/index.html
node blood-port/parity.cjs index.html /tmp/bbi-blood/index.html
python -m http.server 8765 -d /tmp/bbi-blood
```
Open http://localhost:8765 in a **fresh browser profile**. No original index.html rewrite. The generated preview retains existing JS/WebGL and replaces six instrumented campaign kernels with calls into compiled Blood via WASM: promotion brackets (standard table), the fight-order schedule (standard bracket pairs), Mulberry32, deterministic stretch-gap allocation, route/signature FNV-1a hashing and run-end ledger fingerprints (CampaignMap namespace). Generic custom tables and unported functions retain original JS. The preview fails on an unreviewed original index hash, not on the live game. Never point the sandbox at real account data. The official Blood project is pre-alpha; compiler gaps and unaudited crypto mean no production use.

## Verified evidence
- Blood check PASS, VM tests 2/2 PASS. Compiled WASM 4.7 KiB, no imports. SHA256 3399d701361731b88f7ea66f3eeb7a2a545348744279eee734632c727bcdfc82.
- Node differential test: 28,626 exact assertions, 150 generated maps and 120 actual solo/shared route objects compared to baseline, including seed and bracket edges. Instrumentation: 292 bracket calls, 292 fight-order calls, 118,584 RNG draws.
- Headless Chromium (Debian 156, disposable profile, network except local blocked): original title menu loaded, then Level 1 Easy entered run/start inspiration selection; actual Blood call counts 1 bracket / 1 fight / 203 RNG; zero uncaught page errors. This is a browser smoke test, not a full run, real-device, network, or visual parity result.
- Full native rewrite and browser parity are **OPEN**. No benchmark claim. Not a replacement for current play URL.

## Staged migration / acceptance
1. Continue deterministic CampaignMap (remaining generation, routing, validation, save/run transitions), differential test production-sized seeds and original route histories. Maintain precise custom-table behavior and existing save formats.
2. Port game state and data catalogs (charms, powers, bosses, enemies, zones, character rigs) and deterministic combat/reward/progression logic; test actual mechanics, every zone, map choices, boss routes, Workshop/refunds, accessibility and assists. Keep existing approved visuals while translating.
3. Port remaining input, behavior/physics, networking/rollback/save, UI, rendering and AV integration as appropriate; no substitute generic demo. Keep online state isolated from production while experimental.
4. Require matched screenshots, game mechanics and full solo/co-op/PvP campaign tests plus real device/network play; mark unsupported or failing cases before claiming parity. Explicit separate approval required before replacing or merging anything into main. Baseline branch and existing unresolved gates remain untouched.

## Stage 2 checkpoint — 9 PM Pacific
- Restored source files against exact Git blobs; rebuilt stage 1 from the pinned compiler and recovered its byte-identical WASM. Local scratch may be ephemeral; the branch is the source of truth.
- **Migrated:** stretch-gap allocation (native Fisher–Yates shuffle, stable first-two-gap priority, base and remainder allocation; uses the original seeded draw stream), UTF-16 route/seed/signature hash and run-end ledger hash. For nonstandard fixture inputs the original JS gap logic remains. Map object representation, graph assembly, transitions, reward ledgers, save/resume and combat still use original JS.
- Blood check and VM 3/3 PASS. WASM SHA256 `b795b149ae58c1037bb1068b272391eef92b59c99097830251b035cfcb2f1520`. Node parity 40,371 exact checks; extends stage 1 with 18x19 gap combinations, both early modes and four seeds, RNG continuation checks, UTF-16 edge strings, ledger replay/sealing and complete CampaignMap API route/reward/save-resume simulations. A deliberately wrong hash mutation was rejected. Actual native call counts in parity-results.json. This is not all gameplay parity.
- **Browser transition PASS:** original and hybrid in separate fresh local Chromium profiles, fixed seed 1, Full Assist, controlled game clock and production step hook. Both started through the Easy button, selected inspiration and subsequent offered actions, won 3 rooms with zero losses (7,666 ticks), chose next stop 4 after clearing stop 1. Identical route offers [7,8,9], 55 gold, zero run shards, 3 paid reward keys, run ID, map signature, checkpoint and current node. Reload through actual Resume button reproduced the checkpoint with the same offered stops. No page errors. Native calls on startup/transition: bracket 1, fight 1, RNG 177, hash 42, endHash 19, gaps 1; after reload: hash 2 and endHash 2. See browser-transition-results.json. No forced wins, resource grants, real account or network activity. Rendering, most gameplay and actual persistence still inherited JS.
- Never host an experimental folder on the same Pages origin as the live game: localStorage is origin-scoped, not path-scoped. No deployment or merge.
- Repeat browser check with `node blood-port/browser-transition.cjs http://127.0.0.1:8767/baseline/ http://127.0.0.1:8767/preview/` after preparing both pinned originals and generated preview (including tower.js and lib/three.min.js); serve their common parent locally. Set CHROME_PATH to an available Chromium executable. No browser network permitted except localhost.
- Next milestone: migrate actual campaign transition/reward eligibility and validation, retaining exact save serialization and JS boundary adapters; test malformed/stale/duplicate transitions and actual gameplay again. Combat, assets/render/UI, networking, and full parity remain OPEN.
