# Task 17: Integration and recovery

Task 17 of BBI-Claude-Tasks-10-18.md, from BBI-Planning-3-Handoff.md section 17. Audit items 17.04 to 17.14 and 17.22
(BBI-Audit-2-Remediation.md P0-29, P1-30). Built on main 964cd60 (Task 16). Numbers and wording are provisional, as in Tasks 10 to 16.

## What was wrong on main before this task (checked in the jsdom rollback lab)

- **Softlock (P0):** in an online (rollback) co-op run on the map, the host stepping on a Break Room, R&D, Executive Lounge or Lost and
  Found mat set the service screen inside the game step, where screens never show. The host's presses then went neutral: the host
  could not move and saw nothing. Friends froze too.
- The host's service taps changed the game outside the shared step (each phone could drift apart). Friends had no service screens.
- No Wager cards at all in rollback co-op. Secrets and Mystery finds wrote the save inside the game step on every phone, for everyone.
- The secret side door was taken by whoever reached it. Corporate Restructuring was shown but never applied in shared runs.
- No run survived a refresh.

## What was built (index.html; campaign-map.js)

- **Service actions are game commands** (rollback command `U`, block `Task 17: co-op service screens`). 33 whitelisted actions (Break
  Room, R&D, Lounge, Lost and Found, Mystery, Wagers, Closet reserve and buyback). The tapping phone queues the command; every phone
  plays it in the same step for that hero. The lead runs it directly; a friend's runs inside their own service record (`nx.sv`).
  Screens draw on each phone from the game state; render functions do nothing inside the step. Buttons that were inline code are now
  named functions so every tap is a command. A stale tap (wrong item, second claim, after the screen closed) does nothing.
- **Friends get their own service screens** on the mat (their own stock, record and build), and keep walking while someone else is
  in a screen.
- **Wagers in shared runs:** one personal offer per hero per Assignment, own gold; the Room's countdown waits until every offer is
  answered.
- **Mystery Nodes on shared maps** (campaign-map `SOLO_ONLY` is now empty). Each hero draws from a run profile that starts blank; a
  hero's choice is theirs alone.
- **Votes (existing door-vote rules: majority wins, ties favour guests, lock 0.6 s, wait 8 s):** the secret side door joins the hub
  vote. Corporate Restructuring in a shared run: a pass holder proposes, YES and NO pads, the route changes only on a YES majority,
  then is checked again for legality.
- **Profile writes in shared runs settle once, per player who was there**, after the step is confirmed (run events `sd` secrets,
  `my` Mystery, `po` Personnel File Overtime). One player's find never lands on another profile; a player who was down or away gets
  nothing. Re-flushing adds nothing. Solo runs save exactly as before.
- **Task 16 in shared runs.** Room encounters (the three mimics, the disguised employee, the cold spot), the impostor and the unmarked
  elevator now run in online co-op (not campaign PvP). The draw uses a blank profile, so every phone places the same encounter. A
  mimic's gift goes to the hero who touched it; a snatch is taken from that hero and given back to them. What players saw (met,
  learned tell, clue seen or found, unmasking, cold spot, a secret Manager's first time) settles into each present player's own
  Personnel File once confirmed (run event `pe`). The impostor replaces the next Manager for the whole group. A secret Manager pays
  every hero the repeat reward in the run (gold each, a Charm pick each); the first-time unlocks go to each File. The elevator door
  appears when the host's File has it open (start message) and is voted like any room door. The night custodian stays solo (a
  personal story), as do the Personnel File desk and Records request at the Crossroads.
- **Audit fixes (findings from the audit thread on c881ac8):** a shared run's Review doors and Wager combinations now come from the
  host's record on the live route (routeStart dropped them, so each phone read its own); a save made inside a shared game step writes
  the player's own Workshop upgrades, not the host's (rbEnter swaps them in); Restructuring keeps a revealed Hidden Replacement (it is
  no longer offered for that Assignment, and a revalidation puts it back) and no longer moves Overtime to other Nodes (the run's
  Overtime Nodes are drawn once at its start); a Wager offer still up when a shared fight starts lapses, so no phone keeps a stale
  Wager screen.
- **Refresh resume, solo map runs** (localStorage `bbi_run`, version 1). Written when a Node loads and every 1.5 s in a hub (and when
  the page hides). The title shows "Resume your run" (Enter works too). Restores run id, map, frozen bracket, random streams, build,
  gold, health, offer history, reservations, Lost and Found passes, Overtime choices, open secrets, Mystery deposits, a waiting pick
  (same cards) and Task 16's run record (custodian met, unmasking, elevator used). A Node resumes from its start; shards already paid
  are not paid again (each event settles once). A damaged checkpoint is refused and cleared. A new run replaces it; a run's end
  clears it.

## Mixed-progression access policy (17.11)

| Thing | Rule in a shared run |
|---|---|
| Bracket, learned secrets, Review record, risk combinations | the host's, sent in the start message, the same on every phone |
| Executive Lounge door | opens if any living hero holds a pass |
| Lounge privileges | personal: only a hero with their own pass |
| Corporate Restructuring | proposed by a pass holder, applied only by a group vote |
| Mystery | each hero's run profile starts blank; finds go to each player's own profile once confirmed |
| Secrets found | settle to each present player's own profile |
| Crossroads in a shared run | plain (no personal variants); Break Room amenities: none |
| Task 16 encounters | drawn from a blank profile (same on every phone); gifts to the toucher; what was seen settles to each present player's File |
| Unmarked elevator | appears by the host's File; voted like any door; the in-run reward is the same for every hero |
| Night custodian | solo only |
| File desk, Records request | each phone, for its own hero and its own File, without holding the run (Audit 2 16.22, after Task 17) |
| Builds, purchases, respec, rewards, activities, Wagers | personal |

## Checks (jsdom; NODE_PATH = jsdom 24.1.3, three 0.128.0, peer 1.0.2, peerjs 1.5.5)

| Command | Result |
|---|---|
| `node --test *.test.cjs` | 157 pass, 0 fail |
| `node tests/coop-services.cjs` (new) | 68 pass: host and friend in every service, stale and repeated taps, votes (2-player split NO wins, 3-player 2-1 YES, 4-player guest-backed 2-2 NO wins, all YES, side door tie goes to the guest's gate, both at the side door take it once), per-player settlement incl. Personnel File Overtime and co-op run count, a late command replayed once, the audit fixes (host's Review record on the live route, own upgrades saved), Task 16 in a shared run (encounter placed from a blank profile, the toucher's gift, per-player File settlement once, impostor for the group with 15 gold and a Charm pick each once, File first-time unlocks, elevator by the host's File, custodian solo) |
| `node tests/coop-services-online.cjs` (new) | 25 pass: two real clients over peer, Break Room, R&D across a 2 s link break, Restructuring vote, a Task 16 mimic (same on both, friend paid on both, each File records it once); no desync, no dropped command |
| `node tests/run-resume.cjs` (new) | 21 pass (incl. Task 16 run record, Restructuring keeping a Hidden Replacement and the Overtime Nodes) |
| door-votes-online 19 (failed before the Wager lapse fix: a friend's offer stayed up), personnel, secrets, mystery, rnd-lounge, risk, door-votes 60, stops, map, solo-smoke, services, group-modes 108, invasions 58, coop-workshop, coop-charms, coop-bots, map-progression, audit2-cases, nav | all pass on the final page |

Older tests changed to the new intended behaviour: `tests/rnd-lounge.cjs` (shared Restructuring proposes a vote), `tests/risk.cjs`
(co-op Wager reads the host's snapshot), `tests/mystery.cjs` and `mystery.test.cjs` (shared maps place Mystery Nodes).
Not run here: Playwright suites (progression, duos, workshop, online, browser pilots): no Playwright on this machine.

## Open

- The night custodian, the Personnel File desk and Records request stay solo. A shared run's encounter draw does not prefer kinds
  a player has not met (it cannot see each File). The old host co-op (`?net=1/2`) keeps encounters off.
- Audit findings kept as policy: a Hidden Replacement revealed by any hero changes the route for everyone without a vote (a puzzle's
  result, like opening a door); puzzle finds credit every present hero.
- Seen once each while 4 suites ran at once, then passing on rerun: `tests/services.cjs` "five full slots refuse a charm" (a Closet
  with no charm on the shelf; 6 of 6 reruns pass), `tests/risk.cjs` 14.13 Haymaker Review arena (3 of 3 reruns pass).
- PvP and the Personnel File: kept as Task 16 left it (a PvP win is held in memory until the next campaign save).
- Default routing (06.01) stays `?route=map` opt-in. Tried the flip: it also turns every rollback room (co-op, Possession, other
  campaign PvP) into a map run. Five suites assume the old default (secrets 3, stops 2, map 2, coop-workshop 2 checks) and Possession
  on a map failed 1 then 3 different checks over two runs. Needs its own pass before flipping.
- Open door-vote cases (nobody on a door) still wait for someone to step on one (Task 8 rule). Legacy `?net=1/2` co-op guests get no
  service screens. Co-op and online runs keep no refresh checkpoint (a friend rejoins with the next run). Classic crossroads runs are
  not checkpointed. Resume granularity is the start of a Node.

## What V can try (Testing 1)

1. Online co-op on the map, Assignments: look for a blinking vending machine or desk; let the friend touch it (the friend gets the
   gold); find a tailed shadow, win the Room, unmask it; the next Manager is someone else for both.
2. Online co-op on the map (`?route=map` on the host): both step on a Break Room mat, each picks; then R&D, the Closet reserve and
   buyback, Lost and Found.
3. In a Room with Wagers: each player gets their own cards; one takes, one declines.
4. With a Lounge pass: propose Restructuring; vote YES and NO on the pads.
5. Two players at different gates, one at a secret side door: the tie goes to the guest.
6. Solo map run: refresh mid-hub and mid-Assignment; press Resume your run.
