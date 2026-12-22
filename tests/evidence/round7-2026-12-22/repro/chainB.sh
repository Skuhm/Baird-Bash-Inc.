#!/bin/bash
while ! grep -q DONE /home/user/runs/reg1/_summary.tsv; do sleep 3; done
LIMIT=3000 /home/user/scratch/batch.sh reg2 2 < /home/user/scratch/reg2.txt
