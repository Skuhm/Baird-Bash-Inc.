#!/bin/bash
while [ ! -f /home/user/runs/w5c/_summary.tsv ] || ! grep -q DONE /home/user/runs/w5c/_summary.tsv; do sleep 3; done
LIMIT=900 /home/user/scratch/batch.sh w5d 1 < /home/user/scratch/w5d.txt
