#!/bin/bash
while ! grep -q DONE /home/user/runs/w9/_summary.tsv 2>/dev/null; do sleep 3; done
LIMIT=2400 /home/user/scratch/batch.sh w10 1 < /home/user/scratch/w10.txt
