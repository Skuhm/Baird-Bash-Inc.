#!/bin/bash
while pgrep -f "reg.sh /home/user/scratch/wave4.txt" >/dev/null || pgrep -f chain4.sh >/dev/null; do sleep 20; done
/home/user/scratch/reg.sh /home/user/scratch/wave6.txt /home/user/runs/w6 2
