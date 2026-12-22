#!/bin/bash
while pgrep -f "reg.sh /home/user/scratch/wave1.txt" >/dev/null; do sleep 20; done
/home/user/scratch/reg.sh /home/user/scratch/wave2.txt /home/user/runs/w2 2 &
/home/user/scratch/reg.sh /home/user/scratch/wave3.txt /home/user/runs/w3 2 &
wait
