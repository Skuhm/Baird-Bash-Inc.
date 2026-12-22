#!/bin/bash
while ! grep -q DONE /home/user/runs/w5e/_summary.tsv; do sleep 3; done
LIMIT=900 /home/user/scratch/batch.sh w5f 1 < /home/user/scratch/w5f.txt
