# BBI Audit 3 • Independent validation review re-audit

20 December 2026 · [Historical matrix](BBI-Audit-3.md) · [Repair queue](BBI-Audit-3-Remediation.md) · [Owner decisions](BBI-Audit-3-Decisions.md) · [Testing 1](BBI-Testing-1-Handoff.md)

**Hold comprehensive Testing 1.** A competitive victory can still disappear permanently during account recovery, even with the page left open. The ordinary purchase, refund and idle recovery cases improved. Player-facing save messages and evidence gaps remain. Continue targeted verification, including the public connection check. No broad playtest or implementation edit was made.

## Revision and deployment

Read [the remediation record](BBI-Audit-2-Fixes.md) first and challenged it against [the independent review](BBI-Audit-2-Validation-Review.md).

| Evidence | Observation |
|---|---|
| Base | [82fe021](https://github.com/Skuhm/Baird-Bash-Inc./tree/82fe021) has the same HTML as 35a59dd. [88d4272](https://github.com/Skuhm/Baird-Bash-Inc./commit/88d4272) added the Audit 3 documentation. |
| Candidate | [89fde5b8a44853de57b5a36e41968d490e7cd20b](https://github.com/Skuhm/Baird-Bash-Inc./commit/89fde5b8a44853de57b5a36e41968d490e7cd20b) changes HTML, eight test files and the remediation record. [Main f1c68f3](https://github.com/Skuhm/Baird-Bash-Inc./commit/f1c68f39b212c2d59ea76d391cd5a96f49cd2df4) edits the code attribution and deployment paragraphs only. Line numbers below use the candidate. |
| Pages | [Run 50622317389](https://github.com/Skuhm/Baird-Bash-Inc./actions/runs/50622317389) succeeded. [8704095667](https://api.github.com/repos/Skuhm/Baird-Bash-Inc./deployments/8704095667/statuses) succeeded 12:01:37 UTC, then went inactive. [8704118518](https://api.github.com/repos/Skuhm/Baird-Bash-Inc./deployments/8704118518/statuses) for f1c68f3 succeeded 12:03:20 UTC, latest observed before this report. |
| [Public entry](https://skuhm.github.io/Baird-Bash-Inc./) | HTTP 200. Independent HTTP and Chromium HTML SHA-256 `348add9b39017724db878868e9cb35179e1b788bd071ad3a31bf11a72564784c` matches both revisions, so bytes alone cannot distinguish the two. [Three.js](https://skuhm.github.io/Baird-Bash-Inc./lib/three.min.js) SHA-256 `9274bbcec8d96168626c732b5d31c775aa8cfb7eaa0599bec0c175908a2c1ce2` also matched. |
| Public interaction | Fresh Chromium touch viewport 390 × 844, no injected state. The title showed Route Map. Play with Friends opened to campaign and legacy choices. Resume had hidden=true but computed display block, height 56 and no bbi_run. The account bridge was absent. No public match or physical phone certification. |

## Findings against the claims

| Original finding | Independent disposition | Boundary |
|---|---|---|
| A3-01 / V1 | 🟣 INCORRECT IMPLEMENTATION | The listed-win case is repaired. A refused list write still permanently collapses two distinct victories. See probe 1. |
| A3-02 / V2 | ✅ IMPLEMENTED AND INTEGRATED | Original early confirmation repaired in the tested storage model. HTML 25443–25475, 25901–19, 26298–26305, 26343–71 distinguish accepted actions from held revisions. Account-only runs were simulated. Separate messaging and retry findings below. |
| A3-03 / V3 | ✅ IMPLEMENTED AND INTEGRATED | Original profile-only idle recovery repaired. HTML 25319–34 retries SAVE.pend independently. Recovery, refusal, list-only, both and growing timer checks passed. OS suspension remains a device test. |
| A3-04 / V4 | ✅ IMPLEMENTED AND INTEGRATED | The specific premature read is fixed in the lab. The atomic gate checks confirmation, replay and rbTo. Broader mode assertions have separate gaps below. No game synchronization change. |
| A3-05 / V5 | 🟡 PARTIALLY IMPLEMENTED | Build selection works. Browser navigation can still interrupt the following load under contention. See run ledger. |
| Failed account read | 🟡 PARTIALLY IMPLEMENTED | HTML 25477–25536, 25611–18, 25902, 26226 and 26347 hold settlement and block spending and starting choices. A refusal of the credit list exposes additional failures. |
| Refused account write | 🟡 PARTIALLY IMPLEMENTED | The dedicated timer checks SAVE.fly. The dirty check in wkFlush still queues an unnecessary revision. See probe 3. |

## Reproduction and repair instructions

The probes use the existing tests/save-kit.cjs storage and account stand-ins, jsdom and the actual HTML functions. No real profile was read. They exercise settlement boundaries directly. They do not prove that a player completed a match. Run the following snippets from the repository root in a CommonJS async function with this setup.

```js
const {kit,pickBuild,SAVE,PVP,PEND,sleep}=require('./tests/save-kit.cjs')
const {page,done,errs}=kit(pickBuild())
```

### Probe 1 • A3-01 remains high • A victory lost on an open page

The result screen calls pfMatch at index.html 32288. A storage exception at 25087 leaves a count and identity in memory. The merge at 25072–79 uses only pfPvpList to adjust the maximum. The in-memory identity can survive in both seen sets while the count stays at one. A held local copy can also clear pvpVol at 25053–61 before reconciliation. The V1 sweep in tests/review-defects.cjs 54–77 writes B to the list before its later refusals.

```js
{
  const a={mode:'ok'}
  let p=await page({},{acct:a})
  p.ev("pfMatch(true,'duel','A');saveMeta()")
  await sleep(120)
  console.log(a.data.pf.c.pvp)
  done(p)
  a.read='fail'
  p=await page({},{acct:a,refuse:[SAVE,PVP]})
  p.ev("pfMatch(true,'duel','B')")
  a.read='ok'
  await sleep(6200)
  console.log(a.data.pf.c.pvp,p.J("return [SAVE.hold,SAVE.pvpVol,...['A','B'].map(i=>Personnel.seen(META.pf,'c:pvp:m'+i+':duel'))]"))
  done(p)
}
```

Automatic retry produced **1, [false, false, true, true]**. Expected 2. A second experiment saved explicitly after B, called acctLoad after restoring the read, opened a fresh page from account data alone, replayed B and saved. Outcomes below are actual account counts after merge and after replay.

| Refused while B earned | Merge | Fresh replay |
|---|---:|---:|
| Profile and PvP list | 1 | 1 |
| PvP list only | 1 | 1 |
| Profile only | 2 | 2 |
| Neither | 2 | 2 |

> Claude, reopen A3-01 first. Preserve the identities of locally earned, unreconciled competitive wins independently of list-write success. Carry them into any writable snapshot until reconciliation survives a reload. Deduplicate them against the incoming account before applying the independent-count maximum and adding distinct deltas. Preserve old saves. Exercise the four rows above, automatic retry without closing, reload from local-only storage, multiple wins, remote duplicates and replay twice. Require two in both stores and both IDs for A+B, no invented credit when the evidence is genuinely unavailable. Never sum independent totals.

### Probe 2 • A3-11 medium • Results and Workshop overstate durability

```js
for (const read of ['fail','ok']) {
  const p=await page({},{acct:{read,mode:'hang'},refuse:[SAVE,PEND]})
  console.log(p.J(`startGame(1);while(g.ui==='pick')choose(0);g.practice=false
    if(g.route)g.route.test=false
    g.area='swarm';g.roomN=4;wkAreaWin(false,true,false);endRun(true)
    const e=new Event('beforeunload',{cancelable:true});window.dispatchEvent(e)
    return [SAVE.vol,SAVE.must,SAVE.dur,e.defaultPrevented,wkPendList().length,
      wkResultHtml(),buyWork('purse'),WK_UI.msg]`))
  done(p)
}
```

Both had three pending events, volatile storage and a prevented unload. With a failed read the result and refused purchase both said the shards were safe on this device. With a successful read and hanging write, must=3 and dur=0, the result called **30 shards saved**. The purchase correctly reported pending. HTML 25894–25902, 26261–69 generate these claims without checking list persistence or the revision that holds the award. This could lead someone to close a page containing their only copy.

> Claude, fix A3-11 alongside A3-01. Make results, account-wait notices, Workshop and retry status distinguish earned, volatile, held on a device list, and settled. Repaint on recovery. Test actual displayed text, the guard, exact stored amount and boss record before and after restoration and two reloads. Include practice, failed account read, hanging write and refused list. Never promise safe storage based on account availability alone.

### Probe 3 • A3-12 medium • Redundant retry after rejection

```js
{
  const a={mode:'ok'},p=await page({},{acct:a,refuse:[SAVE]})
  p.ev("META.shards=META.total=100;META.wk.refund=1;META.wk.marks=WK_ZONES.slice(0,3);saveMeta()")
  await sleep(100)
  a.mode='manual'
  const show=()=>p.J("return [SAVE.n,SAVE.must,SAVE.dur,SAVE.fly,SAVE.queued,SAVE.dirty,window.__acct.map(x=>x.d.shards),WK_UI.msg]")
  console.log(p.J("buyWork('purse');let t=META.wk.rev;return [buyWork.saved,wkRefund(t,{purse:1}),wkRefund(t,{purse:1}),META.shards,mlv('purse')]"))
  p.ev("window.__acct.shift().no()")
  await sleep(100)
  console.log(show())
  await sleep(3800)
  console.log(show())
  p.ev("window.__acct.shift().ok()")
  await sleep(100)
  console.log(show(),a.data.shards)
  done(p)
}
```

Purchase saved=false, refund pending, duplicate stale, balance 100 and rank zero. Rejection sent revision 5 with 100. Without another action the idle timer queued revision 6 behind 5. Acknowledging 5 wrote 100 remotely and triggered revision 7 with the same 100. The Workshop said Saved while must=7 exceeded dur=5 and the guard condition remained true. No duplicate refund or overlapping set calls observed. HTML 25285–93 guards the rejection timer, but volRetry 25320–34 invokes wkFlush 25611–13, whose dirty path calls saveMeta even with an active write. acctNext at 25311 then sends again.

> Claude, fix A3-12 by coordinating dirty retries with account flight, queued changes and local-only retries. With no new mutation the successful latest acknowledgment must clear the warning and produce no further write. Add the sequence above and a control that makes a genuine new purchase while waiting. Verify the later change still lands once, with the correct receipt and guard state. Preserve single-flight account writes.

### Probe 4 • A3-13 medium • Incomplete multiplayer comparisons can pass

The readiness gate itself is sound for the pending rollback case. See index.html 30872, 31178–84, 31224, 31264–74 and tests/sample-gate.cjs 14–30. The old readiness condition accepted a prediction on both delayed-input seeds. The new one waited. However, the comparison can be empty or incomplete.

```js
const G=require('./tests/sample-gate.cjs')
const {lab}=require('./tests/lab-kit.cjs')
for(const [mode,n] of [['ffa',3],['coop',2],['teams',4]]) {
  const {P,J,ev}=await lab(mode,n,{seed:1022,sh:1})
  try {
    const F=J('(L.clearUi(),L.step(45),Math.ceil((RS.f+12)/4)*4)')
    ev(G.hookJs(F,'__aa',null,'[g.mwW|0,g.scene]'))
    J('(L.step(35),1)')
    const r=J(G.readJs(F,'__aa'))
    console.log(mode,F,r.ready,r.mismatch,r.inputs)
    console.log(J('window.__aa_sims.map(s=>[s.w,s.used.map(row=>row.filter(z=>z!=="none"&&z!=="null").length)])'))
    J('(L.step(130),1)')
    console.log(J('[...RS.finH.keys()]'),J(G.hashJs(F,null)))
  } finally {P.close()}
}
console.log(G.hashAgree([960,961,962].map(k=>({k,have:true,h:k}))))
```

| Independent match lab | What the helper actually examined |
|---|---|
| Co-op F80 | Eight used slots across both seats, key 120. Positive control. |
| 3-way F68 | Four used slots per run captured. Only run 2 inputs returned. Keys 960, 961 and 962 existed. hashJs selected 960 on the seat-zero page. |
| Shared Teams F80 | Local run had four samples each for seats 0 and 2. The last simulation was the other run. All 16 returned slots said none, yet ready=true and mismatch=false. Both 960 and 961 existed. |

- tests/sample-gate.cjs 31–37 takes only the last simulation across all runs. A direct control with a received movement and missing used input passed. An actual different movement failed correctly. Distinguish a legitimately absent hero from a missing observation. See background simulation in HTML 32049–78.
- Lines 42–51 and tests/modes-browser.cjs 137–40 select the page's own key for a null world. Three different singleton keys return same=true, groups=3, compared=3. This passes the two-page threshold with zero paired comparisons. A conflicting same-key control correctly failed. Teams can also pass with a missing peer.
- modes-browser 141–47 traces failures but returns separate fields. Possession 306–315 keeps only same and discards STAB. Arena 333–374 checks record contents and same only. The extra checks at 232, 258, 281 and 396 cover just four modes. Arena 374 also passes the lock condition when the boss list is empty. That provides no live-lock evidence.
- The production state comparisons and other assertions may still catch drift. These counterexamples invalidate the claimed coverage and do not diagnose an engine discrepancy or the two archived traces.

> Claude, fix A3-13 before certifying modes. Retain final inputs per run and seat. Require meaningful used/received coverage for each active seat on a simulating page. Compare each expected state key across participating copies of that same run and report missing evidence separately. Fail absent records, singleton-only comparisons, missing active inputs, unstable rereads and per-run disagreement in all six modes, including Possession and Arena. Establish a live center boss at the lock attempt. Keep a valid follower exemption and controls for no hero. Prove each negative fails and genuine matching traces pass. Preserve the atomic rollback gate.

### A3-05 • Low • Navigation still races

In tests/save-guard-browser.cjs 47–54 and 102–103 the poll can expire at eight seconds with neither a dialog nor a committed navigation. waitForLoadState may describe the old document. Lines 61–81 then infer that the page stayed and navigate again. Under concurrent software rendering and jsdom load, both 35a59dd and d6fdd2b threw **Navigation ... is interrupted by another navigation to "about:blank"** at line 79. On the candidate, one V2 attempt had the correct prompt, 80 stored and no second prompt but still reported the old URL, followed by a separate load timeout. A candidate rerun passed. This is timing-sensitive evidence about the harness.

Line 113 can call saveMeta directly when the button is absent, and line 135 accepts an absent second prompt without requiring arrival at about:blank. Neither establishes a successful UI click and departure by itself.

> Claude, finish A3-05. Register navigation and dialog observers before leaving. Await committed about:blank or a dismissed beforeunload dialog, distinguish an explicit timeout, and never reuse a page with an unresolved navigation. Use the visible Save now control, remove the direct fallback and require the destination for V3. Run both historical builds and the candidate normally and with a delayed commit beyond eight seconds. Preserve the existing failing controls and printed hashes.

## Carry-forward and priority

1. Reconcile A3-01, then A3-11 and A3-12. Retain the V2 and V3 positive controls. No new owner decision is needed for these repairs.
2. Stabilize A3-05 and A3-13 in parallel with the storage work. Use the [existing A3-09 and A3-10 instructions](BBI-Audit-3-Remediation.md) for stale shop replay and immediate transfer HP. The two test files were unchanged. A late HP observation still cannot establish an invasion defect.
3. Keep A3-06, A3-07 and A3-08 open. Public Resume reproduced above. Repeating the title unit probe produced an empty selection followed by rival in both merge orders. The route copy, title merge and Resume CSS were outside the changeset. Use the original individual prompts. No new decision or visual authorization was found.
4. Before broad play, verify a real shared public choice, recovery and convergence. Keep physical devices, real accounts, suspension, relay behavior, drift and natural completions separate from simulated evidence. Retain the [nine questions and provisional rules](BBI-Audit-3-Decisions.md), including ledger retention. No change to deferred phases.

## Independent run ledger

Local tools used Node, jsdom 26.1, Three 0.128, PeerJS 1.5.5 and Playwright 1.49.1 with a Chromium 131 headless build from @sparticuz/chromium. The browser binary differs from the author's. Candidate tests used an unchanged checkout of the game. All fault injection used disposable stores. Scripting a win does not certify a natural completion.

| Evidence class | Check | Result |
|---|---|---|
| Unit | node --test *.test.cjs | 163/163 |
| Simulated | review-defects, SECTIONS=V2,V3,R | 19/19 including one error check. Same invocation with 35a59dd scored 4/19. Old failed-read recovery still showed 26 shards, 1 run, 1 win on a fresh account read instead of 36, 2, 2. Candidate recovered. |
| Simulated | recovery-sweep C,D,H | 7/7 including reference, hung writes, refusals and recovery. H now drains multiple responses. Its acknowledgments do not establish that every send was necessary. |
| Simulated | coop-sampler | 8/8, 1171 and 2203. Old early acceptance reproduced, late-equal and on-time controls included. See probe 4 for independent mode coverage. |
| Simulated | BUILD=/tmp/old-d6f.html SECTIONS=Z3 node tests/validation-defects.cjs | Selected b76743434dcdba35dbed1a811526270d4e4cb28a1e8d66f70b725840e14a34a0. Both Z3 controls failed. Only the page-error check passed. The 35a59dd fixture SHA-256 was 63517938ede41f949423f28833afbb751866f7046e6f8922c0c584aa2bfa7dd5. |
| Static | tests/save-kit.cjs 7–16, validation-defects 132–150, 238–261 | Positional path takes precedence over BUILD. A missing migration file fails by default, explicit skip is logged. Check the printed fixture hash manually. The 10,001-run check yields in batches of 250. |
| Assisted Chromium | workshop.cjs | 86/86. Scripted profiles and events. |
| Assisted Chromium | save-guard-browser.cjs | Stock candidate 6/6 on retry. Under load, both old builds interrupted the next navigation. A separate CPU-constrained series timed out loading pages. With named frame callbacks suppressed by a temporary browser preload, candidate 6/6, 35a59dd 4/6, d6fdd2b 1/6. The latter three runs are assisted controls only. |
| Independent assisted Chromium | 390 × 844 local touch viewport, same frame suppression. Faulting account bridge and keys, fixed starting funds or scripted win | Both false statements in probe 2 appeared in visible #rShards with both device keys null. An initial button attempt lost the element when the automatic retry restored storage. Repeating with storage restored on the actual Save now click, Character → Old Purse → Save now changed pending to Saved, removed the button and persisted 80 shards, rank 1, receipt [20]. No direct save fallback. |
| Assisted network | MODES=coop modes-browser, then webrtc-diag single child | Host chose the mode. P2 acceptance timed out before sampling. Only loopback available. Two broker connections, four peer connection attempts each, no ICE candidates offered on either side, zero open data channels. Relay unavailable in this setup. No verdict on the public transport or normal networks. |
| Simulated | validation-defects.cjs, default heap with old fixture | 16/16. Z1 5, Z5 2, Z2 4, Z3 2, Z4 2, page errors 1. Included the 72 recovery combinations, stacked results and guest migration. 14,873 / 14,891 / 184,105 / 184,124 serialized characters at 600 / 601 / 10,000 / 10,001 runs. The observed last step grew by 19, while endH grew by 18. Retention remains undecided. |
| Simulated | map-progression, profile-merge, pvp-credit, durable-rewards, coop-rejoin | 33, 13, 6, 9 and 29 passing checks respectively. The independent unequip failure and the stale shop evidence gap stand despite the green suites. |
| Simulated | Full review-defects.cjs | 89fde5b 23/23, including V1 4/4, V2 9/9, V3 6/6, R 3/3 and error check. 35a59dd 5/23, one pass per section and error check. The separate 19-check slice overlaps these totals. V1's 72 combinations omit probe 1's refusal at the instant B is earned. |
| Simulated | Full recovery-sweep.cjs with 75b19cd legacy fixture | 19/19. Includes the earlier C,D,H subset, write-point interruptions, closed results, older saves, long history and delayed confirmation. |

The remaining author-reported results, including the full 63-suite claim, all-mode 43/43, archived co-op comparisons and subsequent rejoin passes, receive no additional independent credit. This review did not reproduce a real account or a late cross-page write. Permanent loss on a forced close with no writable store is a limitation. Probe 1 keeps the page open.

## Strict coverage update

Apply these changes to the [historical matrix](BBI-Audit-3.md). This is a targeted update to an existing inventory. Unchanged rows retain their earlier evidence levels. A green implementation requirement can still have physical-device checks outstanding.

| ID | Status | Basis |
|---|---|---|
| 07.06 | ✅ IMPLEMENTED AND INTEGRATED | Cumulative purchases retained after held writes, simulated receipt reads and browser retry |
| 07.115 | ✅ IMPLEMENTED AND INTEGRATED | Pending purchase clearly distinguished from a held purchase, acknowledgment and fresh profile checked |
| 07.116 | ✅ IMPLEMENTED AND INTEGRATED | Pending refund, stale preview rejection, wallet, rank and receipt checks |
| 07.42 | 🟡 PARTIALLY IMPLEMENTED | Idle case fixed. Suspension remains unproven and redundant retry survives |
| 16.46 | 🟣 INCORRECT IMPLEMENTATION | Probe 1 |
| 18.20 | ✅ IMPLEMENTED AND INTEGRATED | Co-op pending replay excluded, two-seed controlled lab |
| 18.21 | ✅ IMPLEMENTED AND INTEGRATED | Requested old HTML selected by BUILD with both Z3 failures |
| 18.22 | 🟣 INCORRECT IMPLEMENTATION | Old navigation can still abort |
| 18.23 | ✅ IMPLEMENTED AND INTEGRATED | All validation sections completed in one ordinary Node process |
| 07.117 new, Pay | 🟣 INCORRECT IMPLEMENTATION | Accurate shard durability feedback, probe 2 |
| 07.118 new, Pay | 🟣 INCORRECT IMPLEMENTATION | Retry without a redundant pending revision, probe 3 |
| 18.25 new, Audit | 🟣 INCORRECT IMPLEMENTATION | Meaningful per-run checks in every sampled mode, probe 4 |

Six rows gain full credit. On the fixed Audit 3 denominator this gives **514/603 (85.2%)**, up from 508/603. Including the three newly distinguished controls gives **514/606 (84.8%)**. Of 628 rows, 514 are integrated, 21 partial, 0 disconnected, 2 missing, 10 incorrect, 22 deferred and 59 runtime. Exclude only the 22 deferred. The 106-item slice retains the Audit 3 classification of 83/106, including partial 07.42 and incorrect 16.46. It differs from the older 82/106 review. These are coverage ratios, not estimates of the chance of a successful run.

| Work area | Integrated / eligible | Strict |
|---|---:|---:|
| Multiplayer modes | 109/130 | 83.8% |
| Campaign, world and presentation | 70/86 | 81.4% |
| Workshop, combat and builds | 101/115 | 87.8% |
| Voting | 6/7 | 85.7% |
| Services, Mystery and escalation | 113/115 | 98.3% |
| Discovery and Personnel | 84/90 | 93.3% |
| Integration and recovery | 9/25 | 36.0% |
| Verification obligations | 22/38 | 57.9% |

Affected task totals are Task 7 at 101/115 and Task 18 at 17/25 (68.0%). The changed subsystems are Shop 34/34, Pay 12/19 (63.2%) and Audit 17/25. Other task and subsystem fractions carry forward. The ten open issues are A3-01, A3-05 through A3-10 and A3-11 through A3-13. Issue counts and scored rows are different units.
