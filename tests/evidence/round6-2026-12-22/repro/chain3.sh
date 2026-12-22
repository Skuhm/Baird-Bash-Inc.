#!/bin/bash
# start the remaining browser suites in the same w2 folder once the two running ones end
while pgrep -f "t1-hint-stick.cjs /home/user/runs/w2/hs$|t1-signs.cjs /home/user/runs/w2/signsnoto" >/dev/null; do sleep 15; done
/home/user/scratch/reg.sh /home/user/scratch/wave2b.txt /home/user/runs/w2 2
