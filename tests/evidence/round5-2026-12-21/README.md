# Testing 1 Round 5 evidence (21 December 2026)

Raw records for BBI-Testing-1-Round-5-Fixes.md. Build under test: index.html blob 718ffc4f16758135765425efd92fcf3d55b1bfe1 (3a04f6c); negative control 85da3a9.

- `logs/`: the full output of every suite run, named by lane: `q-` quick checks, `a-`/`d-` browser suites, `b-` targeted jsdom suites and controls, `c-` the wider batch, `e-` the final t1-hint-fit runs, `f-` and `g-` reruns, `h-` the post-commit slice; `x-` the 85da3a9 fonts control. `_lane*.txt` give each suite's start time, exit code and duration. A `-ctl85` suffix means 85da3a9's build or test file.
- `records/`: each suite's JSON record (every reading, try, refusal, link counter and match).
- `repro/`: the scratch probes used to reproduce the findings (T1-06 probes, net-lab ordering, the T1-01 contact, the walk route probes) and their output.
- `t1-01/`: full-WebGL screenshots of the T1-01 contact on this build and on 85da3a9, the dial chips with the hint moved, and the walk.
