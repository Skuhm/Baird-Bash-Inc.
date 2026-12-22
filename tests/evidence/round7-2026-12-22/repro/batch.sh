#!/bin/bash
# batch.sh <wave> <max parallel> < lines "name | env | command" ; logs in /home/user/runs/<wave>/<name>.log, _summary.tsv
W=/home/user/runs/$1; N=$2; mkdir -p $W; . /home/user/env.sh; cd /home/user/baird-bash-inc.
one(){ local n="$1" e="$2" c="$3"; local t0=$(date +%s) s=$(date -u +%H:%M:%S); env $e OUTD=$W/$n bash -c "cd /home/user/baird-bash-inc.; exec timeout ${LIMIT:-900} $c" > $W/$n.log 2>&1 < /dev/null; local x=$?; printf '%s\t%s\t%s\texit %s\t%ss\tload %s\t%s\t%s\n' "$n" "$s" "$(date -u +%H:%M:%S)" $x $(( $(date +%s)-t0 )) "$(cut -d' ' -f1 /proc/loadavg)" "$e" "$c" >> $W/_summary.tsv; }
while IFS='|' read -r n e c; do n=$(echo $n); [ -z "$n" ] && continue; while [ $(jobs -rp | wc -l) -ge $N ]; do wait -n; done; one "$n" "$(echo $e)" "$(echo $c)" & done; wait; echo DONE >> $W/_summary.tsv
