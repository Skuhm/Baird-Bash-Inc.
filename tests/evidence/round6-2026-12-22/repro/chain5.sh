#!/bin/bash
while pgrep -f "reg.sh /home/user/scratch/wave2b.txt" >/dev/null || pgrep -f "chain3.sh" >/dev/null; do sleep 20; done
/home/user/scratch/reg.sh /home/user/scratch/wave5.txt /home/user/runs/w5 2
