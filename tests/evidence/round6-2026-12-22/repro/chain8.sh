#!/bin/bash
while pgrep -f "reg.sh /home/user/scratch/wave4.txt" >/dev/null; do sleep 20; done
/home/user/scratch/reg.sh /home/user/scratch/wave8.txt /home/user/runs/w8 2
