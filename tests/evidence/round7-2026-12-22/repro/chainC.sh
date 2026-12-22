#!/bin/bash
while ! grep -q "^signs-320" /home/user/runs/w6/_summary.tsv 2>/dev/null; do sleep 3; done
LIMIT=2400 /home/user/scratch/batch.sh w6 1 < /home/user/scratch/w6b.txt
