# Task 16: Encounters, Personnel File and the optional investigation

Task 16 of BBI-Claude-Tasks-10-18.md, from BBI-Planning-3-Handoff.md section 16. Audit items 16.01 to 16.56 (BBI-Audit-2.md,
BBI-Audit-2-Remediation.md P1-26, P1-27, P1-28). Role names (the night custodian), clue texts, titles, thresholds and every number are
illustrative or provisional, pending Phase 4.5 and later design. Every value lives in `personnel.js` (`NUM`, `ACC`, `CLUES`, `TITLES`,
`SECRET_MGMT`, `EXCLUSIVE`).

## What was built

- **`personnel.js`** (`Personnel`, pure rules, copied into index.html, the copy checked by `personnel.test.cjs`). The profile is
  `META.pf`, saved with the shards (`saveMeta`, `mergeSave`, `metaSnap`, `metaBack`). An older save has none and loads a blank one.
- **Room encounters** (game block `ENCOUNTERS, THE PERSONNEL FILE AND THE INVESTIGATION` in index.html). In 60% of Assignments
  (seeded from the run and the Assignment, the same on every load) one Room holds one encounter. The draw prefers kinds the profile
  has not met yet, then the least met:
  | Encounter | Tell (seen before touching) | What it does |
  |---|---|---|
  | Friendly mimic (vending machine or office desk) | its two lights blink green in slow pairs | touch: 8 gold, or 15% max HP when below 80% |
  | Mischievous mimic | twitches and shuffles when nobody is within 2.6 m | touch: snatches up to 6 gold and moves; touch it again in the Room: the gold back plus 3 |
  | Hostile mimic | red glow at its base, swells as if breathing | bites a hero who comes close (0.6 of an ordinary hit, every 1.2 s); break it (36 HP) for 12 gold |
  | Disguised employee | a dark shadow with a tail behind them, flickering | once the Room is won, walk up: unmasked (a yōkai in an employee badge) |
  | Supernatural (a cold spot) | a pale shape drifts along the floor | once the Room is won, walk through it |
  | Recurring character: the night custodian | (a person, not a trick) | once the Room is won, two pads: help or not now |
  A mimic's tell is recorded in the Training Manual once that temperament is met. With the Social accomplishment *Friendly Face*
  (functionality reward), a learned temperament is also labelled on the prop's sign. No encounter in a Room that holds a Task 15
  glint, vent cover or stuck employee, nor in Plunge or Drum Vaults Rooms (not top view).
- **Break Room stays safe.** `Personnel.encounter` returns nothing for any service (Break Room first), hub, Mystery, time clock or
  management fight, whatever the seed or profile; the game only draws in Assignment Rooms (`pfRoomSetup`).
- **The night custodian (recurring NPC progression).** At most one meeting per run. Help moves them on a stage and pays that stage:
  6 gold; the mimic-tells tip; a rumor (clue 3) and the unmarked elevator; the title *Night Shift Regular*. Not now keeps the stage
  and is remembered: next time they open with "Busy last time?".
- **Secret management.**
  - *Replacement*: unmasking a disguised employee makes the next Manager entered on this run an impostor. Another zone's Manager
    stands in: one nowhere among the fights already met this run or still reachable from that stop (if the roster is short, only
    the fights already met are avoided). It is the same route stop, so it settles once and counts as that stop's Manager (tier count
    once). The banner says who the sign promised and who it is. Not on a Performance Review entry. Roster: Mothlight, Crucible,
    Trial Halls, Barrage Halls, Drum Vaults, Trap Vault (no Crawl room fight, no side-on shaft).
  - *Optional extra*: once the custodian reached stage 3 (or the profile has beaten it before), one door per run at the end of a won
    Assignment: UNMARKED ELEVATOR (optional, a secret Manager, counts toward nothing). Its fight adds no route stop, no boss win,
    no Workshop shards, no beaten-opponent record, no promotion and no tier count; the ordinary Manager gold and gift are not paid.
    Afterwards the same Assignment's doors come back without the elevator.
  - Rewards, settled once per fight key:
    | Secret | First time | Every time after |
    |---|---|---|
    | The Impostor Manager | title *Impostor Spotter*, a discovery, clue 4, exclusive Charm *Forged Badge* (pending) | 15 gold and a Charm pick (on top of the Manager's own gift) |
    | Between Floors (elevator) | title *Between Floors*, a discovery, exclusive Power *Audit Trail* (pending) | 12 gold and a Charm pick |
- **Rewards checked against the item list.** Before anything is granted or shown as owned, `Personnel.grantable` checks it against
  the game registry (`pfReg()`: `PW` powers, `CH` charms, the campaign charm pool). The two exclusive rewards are not in the registry:
  they are content awaiting design. They are never granted; the File lists them as "earned, content pending" and the profile counts
  them (`c.pending`). `Personnel.inventory()` lists every reward source as live or pending (16.18).
- **The Personnel File.** From the pause screen (Personnel File button), from a desk pad at the Crossroads or a map run's opening hub,
  and from the title screen. Nine sections, from existing records and this profile:
  | Section | Built from |
  |---|---|
  | Employee Profile | title worn, seniority (`CampaignMap.career`: victories, next bracket), runs, best, lifetime shards, every accomplishment |
  | Performance Reviews | `OptionalRisk.REVIEWS` and `META.risk` (open once the ordinary version is beaten, passed once passed) |
  | Training Manual | controls, mimic tells, disguise tell, cold spots, the custodian's tip, Task 15 puzzles (clue as hint until found) |
  | Employee Directory | the custodian, unmasked yōkai, Task 15 rescued employees, Task 13 recurring cast |
  | Management Directory | every Manager and Director (beaten or not), the Chairman, the Founder (reserved), the secret Managers |
  | Recipe Book | `META.wk.rec` (the Workshop's Recipe Book) |
  | Corporate Assets | titles (tap to wear), accolades, perks, exclusive rewards, Workshop ranks, unlocked Crossroads variants |
  | Confidential Files | the investigation, Task 15 discoveries, Mystery discoveries, secret management discoveries |
  | Employment History | one line per finished campaign run (`META.pf.hist`, last 24) |
  Visibility: public (in full), classified (label and a hint only), redacted (black bars, counted), unlisted (not shown, not counted,
  not searchable) until found. Each tab shows known of listed; an unlisted secret never changes a total, label, search result or tab.
- **Accomplishments.** Twelve families, each wired to a real record or event (`pfStats`): career (victories, runs), combat (kills at
  run end), professional (Assignments cleared, Professions with a cleared Assignment), experimental (Recipe Book), exploration
  (Task 15 and Mystery discoveries), investigation (clues), social (rescues, custodian meetings, unmaskings, cold spots), management
  (opponents beaten, secret Managers), Overtime (Overtime pay settled), efficiency (Rooms won without a hit), cooperation (co-op runs
  finished), competitive (PvP wins). Each is granted once. Rewards: content (the conspiracy file), functionality (File search;
  labelled mimic tells), cosmetic titles, prestige accolades. No raw stats. Thresholds are examples and configurable (`award(..., need)`).
- **The Corporate Conspiracy (optional investigation).** Five clues, each from a different source (a friendly mimic, an unmasking,
  the custodian, the impostor, a cold spot), found in any order; each names the clue it points to. Unlisted until the first clue, then
  "n of 5" with the rest redacted. A clue whose source appeared but was left (the Room ended without it) becomes a Records request:
  a pad at the Crossroads in a later run gives a copy, once. After five, an open conclusion: who is behind it and how it ends is not
  written. Promotions read victories only; the investigation never gates anything.

## Checks run (Dec 19, 2026, this machine)

Logs: project files `games/bbi-evidence/task16-2026-12-19/`.

`NODE_PATH` = a folder with jsdom 24.1.3 and three 0.128.0.

| Command | Result |
|---|---|
| `node --test *.test.cjs` | 157 pass, 0 fail (personnel.test.cjs: 12) |
| `node tests/personnel.cjs` | 28 PASS, three separate runs all pass |
| `node tests/secrets.cjs` | 25 PASS, 10 of 10 runs (after the two test fixes below) |
| `node tests/stops.cjs`, `map.cjs`, `map-progression.cjs`, `mystery.cjs`, `risk.cjs`, `services.cjs`, `rnd-lounge.cjs`, `audit2-cases.cjs` | all pass (99, 20, 33, 20, 48, 29, 29, 33) |
| `node tests/door-votes.cjs`, `door-votes-online.cjs`, `coop-workshop.cjs`, `coop-charms.cjs`, `coop-bots.cjs`, `group-modes.cjs`, `invasions.cjs`, `nav.cjs`, `solo-smoke.cjs` | all pass |
| `node tests/duel.cjs` | 2 of 2 quiet runs pass (main: 2 of 2); one failure while 20 suites ran at once ("timeout waiting for after a hit settle") |
| `tests/progression.cjs`, `tests/workshop.cjs` | not run: they need Playwright and a browser |

`tests/personnel.cjs` covers, in real map runs: each mimic temperament twice (tells before contact, behaviour, counted once each),
the Break Room with an encounter forced, the disguised employee (nothing before the Room is won), the impostor's replacement (stop
settles once, no duplicate opponent, first-time then repeat reward, exclusive Charm pending), the custodian passed then helped on the
next run, a cold spot, the elevator's optional fight twice (no route stop, boss win, beaten record, shard or tier count), the File
from pause and from the Crossroads desk, blank, partial and complete profiles (no unlisted name in any section; totals equal those
without the unlisted rows; search finds nothing), a run's end counted once (Employment History, kills, Assignments), PvP and Overtime
accomplishments once, a missed clue recovered at the Crossroads after a reload, the same promotion bracket with or without the
investigation, an old save without a Personnel File, and the reward inventory.

## Changes to other tests

- `tests/secrets.cjs`, vent: the test found "the vent cover" as the first breakable prop 0.42 wide; a Barrage Halls table is too.
  It now skips props that carry data (tables do). Seen failing on main c881ac8 as well when the vent sat in Barrage Halls.
- `tests/secrets.cjs`, dials: when Task 14's time clock stands before the rerouted Assignment, the test now takes the ordinary shift
  before reading the zone. Failed 2 of 8 runs on main c881ac8 before this fix.

## Open, and seams for Task 17

- Encounters, the impostor and the elevator run in solo runs only (`pfLocal`: one hero, no co-op connection, not PvP). Co-op and
  online runs need shared spawning and a vote for the elevator door (Task 17).
- PvP never writes saved progress (Tasks 1-9). A PvP win is kept in memory and written with the next campaign save. Whether PvP may
  write the Personnel File at once is a decision for Task 17 or the audit.
- Mixed profiles: each player's Personnel File is their own `META.pf`; co-op runs count a cooperation accomplishment for each
  client that finishes the run. Not exercised with two clients here.
- Exclusive Power and Charm content is pending (no new items without balance). The support is in place: once an item with the
  listed id joins the registry, the same grant goes live.
- Founder explanation, the investigation's ending and final reward: open. The conclusion text says so.
- Numbers, titles and thresholds: provisional (Phase 4.5). Accomplishment counters for kills, Assignments and clean Rooms start at
  zero on an old save (only records that already exist, such as victories, Recipe Book, rescues and beaten opponents, count back).
- No artwork was replaced: mimics reuse the crate prop builder with colours, people reuse the zone's NPC models.

## What V can try (Testing 1)

1. Solo map run: look for a vending machine or desk whose lights blink, that twitches, or that glows red; walk into each.
2. Find someone with a tail on their shadow, win the Room, walk up to them; check that the next Manager's banner names a different
   Manager.
3. Meet the night custodian over three runs (help each time); look for the UNMARKED ELEVATOR door at an Assignment's end.
4. Open the Personnel File from pause and from the Crossroads desk; read every tab, wear a title, and check nothing secret shows on a
   fresh profile.
5. Leave a friendly mimic untouched, finish or lose the run, then step on RECORDS REQUEST at the next Crossroads.
