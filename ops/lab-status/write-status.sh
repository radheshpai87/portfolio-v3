#!/bin/sh
# Records container health for lab-status (the only thing it can't read from /proc).
# Run every minute from root's crontab:
#   * * * * * /opt/apps/lab-status/write-status.sh
set -eu
OUT=/srv/lab-status
mkdir -p "$OUT"
total=$(docker ps -q | wc -l | tr -d ' ')
healthy=$(docker ps -q --filter health=healthy | wc -l | tr -d ' ')
printf '{"total":%s,"healthy":%s}\n' "$total" "$healthy" > "$OUT/containers.json.tmp"
mv "$OUT/containers.json.tmp" "$OUT/containers.json"
