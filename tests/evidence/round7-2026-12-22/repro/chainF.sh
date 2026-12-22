#!/bin/bash
while ! grep -q DONE /home/user/runs/w7/_summary.tsv; do sleep 3; done
LIMIT=2400 /home/user/scratch/batch.sh w9 1 < /home/user/scratch/w9.txt
