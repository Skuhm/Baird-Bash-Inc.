# Campaign PvP hand-over notes (from the "Online multiplayer for Baird Brawl" task)

Branch: `claude/project-thread-vra9a2` on Skuhm/Baird-Bash-Inc. (not merged to main, on purpose).
It was last synced with main at 1d30bc3 (Workshop + charm Duos). Main has moved since then only by docs (BBI-Claude-Tasks.md),
so merge main in first. Nothing here is live; the live site is still Network build 2. The branch labels itself Network build 3.
This file is a hand-over note; leave it out of main.

## What the branch holds

- **Co-op bots** (commit dafcbf6): bots fill empty co-op seats, online and on one computer. Co-op rules unchanged.
  Test: `tests/coop-bots.cjs` passes.
- **Campaign PvP on the real campaign** (8694b3a, 6f57065 and the hand-over commit): an engine called MW in index.html.
  - Every phone simulates every player's world inside the same rollback. The world you are in lives in `g`; the other worlds
    (background) are stepped in `mwBg` on settled inputs only (`MW.lo` / `MW.ok`).
  - Each player has a real campaign run: crossroads, Inspiration, doors, zones with their own rules, rewards, shop, wallet.
  - Lobby: Play with Friends! > "PvP campaign · online" (`onlineBtn`). Match picker `mwPickBtn` cycles `MW_PICKS`:
    Duel, 3-way, Teams (shared or independent), PvPvE (one shared run). 3-way, Teams and PvPvE carry a "preview" label
    (`MW_PREVIEW`) and a rules line saying they are unfinished.
  - The old quick arena (the simplified Battle sim) is still reachable as "Arena · online" (`arenaOnlineBtn`). Tests that used
    the old arena now click that button.
  - Invasions: commands through `mwCmd`: 'T' buy, 'V' invade, 'R' retreat. Prices in `mwCfg`: Visitor Pass 20, Bounty Notice 10,
    Overtime Contract 12, Eviction Order 8. Shop at each crossroads. Transfers wait in `MW.pend`; events in `MW.ev`.
  - Deaths: `mwDown` handles a visitor's death (final), a downed resident with an ally, and a resident who falls while rivals
    are present (`mwOut = 'dead'`). `mwEval`: last team standing wins. `mwFinal` starts the final fight.
  - PvP runs pay no Workshop shards (`g.runId = ""` in `mwBuild` / `mwFinal`).

## How it was tested

All of it with **simulated clients**, not real browsers: jsdom pages from `tests/net-lab.cjs` over a fake PeerJS/MQTT network
(60 ms latency, 12 ms jitter, 2% loss), WebGL stubbed. Chromium was not available to this session, so no real-browser or phone run.
Each client still runs the full game code, input only (the test pilot presses keys; no teleporting).

Commands (from the repo, with jsdom installed): 
- `VERBOSE=1 node tests/duel.cjs`
- `VERBOSE=1 MODE=ffa node tests/matches.cjs` (also `teams`, `pvpve`, `final`)

## Results

- **Duel, run 1** (before the rollback fix below) reached every phase. Passed: rules in lobby, two runs, crossroads and
  Inspiration, different routes (host Mothlight Hollow swarm, friend Crawl), different Inspirations, Mothlight rules, buying a
  Visitor Pass, separate wallets, Invade button and warning, entering the same run, the damaged enemy present at its lowered
  health, pass used, host's home frozen, PvP hits agree, Retreat (ticket spent, damage kept, wallet unchanged, back home),
  Bounty Notice, both agree on the winner, result says no shards, then Duel 2 with the friend hosting (invader death final,
  both agree). Failed: out of sync on the guest (fixed since) and the 3-minute regression check timing (fixed since).
- **Duel, run 4** (after the fixes): passed everything up to buying, separate wallets and the 3-minute check, with no out of
  sync after about 8 minutes of play (frame 29450, desync 0, no error on both clients). It stopped at "friend hurts an enemy"
  because the test pilot stood still in a room with the exit open: a pilot navigation problem, not a game one. Needs a rerun
  through invasion, elimination and the swapped-host Duel 2.
- **3-way**: every check passed, including no out of sync on any of the three clients.
- **PvPvE**: passes one shared run with all three heroes, same enemies on every client, PvP hits. Last run: Green fell before
  Orange (the test's medic aid heals only every 4 s below half health, and Green stood still among enemies), then Orange fell
  and Blue won. The game did the right thing; the test expected Green alive. Make the medic heal more often and rerun.
- **Teams, Teams-shared, final fight**: not run on the merged build.
- Other suites on the merged build pass: solo-smoke, authority, battle-equiv, coop-bots, coop-charms, coop-duos,
  coop-workshop, online-bots, net-probe, net-stress (incl. guest and host reload), net-load, charm-balance, arena-rules,
  invasion-rules, pvp-test. `tests/online.cjs` needs real Chromium + WebRTC: not run. Workshop, progression and duos suites
  were run through a jsdom stand-in for Playwright (not committed): duos and progression pass, workshop 84 of 85 (the
  390-wide phone layout check needs a real browser).

## What I learned (rollback, late joiners, shop)

- **Rollback saves**: a rollback needs a snapshot at or below `RS.rbTo`. Snapshots are pruned in `rbAfter` below
  `floor(min(conf, RS.f, MW.lo) / 4) * 4`. Bug found and fixed: `mwBg` compared the arrival list of the old window with the
  new one, so arrivals the moving window dropped looked like removals and asked for a rollback past pruned saves
  ("no save to go back to" = out of sync). Fix: only compare arrivals at or after the window start minus 1.
- **Reward picks gate the room exit**: the exit waits for every guest's reward pick (`guestNxs`). A hero who is out
  (`mwOut`) must have their pick queue cleared, or the exit stays shut forever. Fixed with `mwNoPicks`, `guestPls` skipping
  out heroes, and `guestNext` clearing an out hero's queue.
- **Late joiners**: players join in the campaign lobby before the start. Joining a match already running was not built
  or tested.
- **Shop**: each world has one wallet, so in Duel each player pays from their own run. In co-op the gold is still shared per
  world; MULTIPLAYER.md wants per-player gold and shop. In Teams-shared only the run's owner can buy, and the owner can't
  leave while a teammate is home.
- **Workshop**: the rollback sim uses the host's Workshop upgrades (`META.ups = RS.ups`) for every hero, so the host's
  bonuses apply to everyone.
- **Route doors**: only `g.p` takes a door; a door arms only after the hero has been more than 0.9 away and is taken
  under 0.55 (the test pilot steps back to arm it).

## Not built

Possession and Arena on the campaign engine, the host's acquisition options and the intermittent mode, bots in match modes,
per-player co-op gold. Arrival lands right next to the defender. The final fight uses the hub as its arena.

## Heads-ups from the Workshop and Duo tasks (both merged to main now)

- Duo task: guests' `okBuild` whitelist for `g.syn` is ['kiln','battery','tinder','rounds','cutthroat'], so it drops
  `g.syn.duoSeen` (which Duos a pair was already offered). Harmless today, but worth syncing. Per-owner marks and pins use
  `seatBit(pl)`, which reads `pl.slot`, so a seat's slot must stay stable. The six new Duos and the synergy charms are kept out
  of versus (`v2: true`).
- Workshop task: shards are per-phone META and never synced; `g.wkEv` and `g.runId` roll back with `g`. They saw an occasional
  desync of 1 to 3 frames in tests/coop-workshop.cjs only when a forced shop visit ran right after the forced rollback steps in the
  same session, even with no Workshop ranks bought, and couldn't reproduce it alone. If shop desyncs show up, look there first.
