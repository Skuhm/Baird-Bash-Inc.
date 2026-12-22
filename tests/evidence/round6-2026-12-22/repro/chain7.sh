#!/bin/bash
while pgrep -f "reg.sh /home/user/scratch/wave5.txt" >/dev/null; do sleep 20; done
/home/user/scratch/reg.sh /home/user/scratch/wave7.txt /home/user/runs/w7 2
