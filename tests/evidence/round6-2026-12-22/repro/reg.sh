#!/bin/bash
# usage: reg.sh <jobsfile> <outdir> <parallel>
JOBS=$1; OUT=$2; P=${3:-3}
mkdir -p $OUT
export NODE_PATH=/home/user/deps/node_modules:/opt/node-tools/node_modules
export CHROMIUM_PATH=/home/user/cft/chrome-headless-shell-linux64/chrome-headless-shell CHROME_PATH=/home/user/cft/chrome-headless-shell-linux64/chrome-headless-shell
export NOTO=/home/user/fonts/fc-noto.conf ROBOTO=/home/user/fonts/fc-roboto.conf C474=/home/user/ctl/c474f7d7 C85=/home/user/ctl/c85da3a9
export MQTT=/home/user/deps/node_modules/mqtt/dist/mqtt.min.js R=$OUT
cd /home/user/baird-bash-inc.
run() {
  name="$1"; shift; cmd="$*"
  t0=$(date +%s)
  bash -c "$cmd" > $OUT/$name.log 2>&1; code=$?
  t1=$(date +%s)
  last=$(grep -E "^done|ALL OK|checks? FAILED|all [0-9]+ checks passed|^PASS|^FAIL|passed|failed" $OUT/$name.log | tail -1 | cut -c1-200)
  echo "$name	exit=$code	$((t1-t0))s	$(date -u +%H:%M:%S)	$last" >> $OUT/_summary.tsv
}
export -f run
export OUT
grep -v '^#' $JOBS | grep -v '^\s*$' | tr '\n' '\0' | xargs -0 -P $P -I{} bash -c 'line="{}"; name="${line%%|*}"; cmd="${line#*|}"; run "$name" "$cmd"'
