#!/usr/bin/env bash
# B1367: put a backup.sh copy back. Usage: restore.sh [YYYY-MM-DD]  (default: the newest copy)
# Holds release.lock so no release starts, stops the service, writes each file into the volume from a
# throwaway container of the current image, then starts the service again. The replaced file stays
# beside it as <name>.sqlite.before-restore. TOUKS_LOCAL=1 writes the paths here instead (tests).
set -euo pipefail
src=${TOUKS_BACKUP_DIR:-$HOME/touks/backups}
dbs=${TOUKS_DBS:-graffiti=/var/lib/touks/graffiti.sqlite apartments=/var/lib/touks/apartments.sqlite}
day=${1:-$(ls -1 "$src/daily" "$src/weekly" | sed -n 's/.*-\([0-9]\{4\}-[0-9][0-9]-[0-9][0-9]\)\.sqlite\.gz$/\1/p' | sort | tail -n1)}
[[ $day =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}$ ]] || { echo "No backup day" >&2; exit 1; }
files=()
for pair in $dbs; do
  name=${pair%%=*} f="$src/daily/$name-$day.sqlite.gz"
  [[ -f $f ]] || f="$src/weekly/$name-$day.sqlite.gz"
  [[ -f $f ]] || { echo "No $name copy for $day" >&2; exit 1; }
  gzip -t "$f"
  files+=("$f")
done
# Unpack beside the target, check it, keep the old file, drop stale journals, then swap it in.
put='const fs=require("node:fs"),zlib=require("node:zlib"),{DatabaseSync}=require("node:sqlite")
const dst=process.argv[1],tmp=dst+".restore"
fs.writeFileSync(tmp,zlib.gunzipSync(fs.readFileSync(0)))
const db=new DatabaseSync(tmp),ok=Object.values(db.prepare("PRAGMA integrity_check").get())[0]
db.close()
if(ok!=="ok"){fs.rmSync(tmp);throw Error("integrity "+ok)}
if(fs.existsSync(dst))fs.renameSync(dst,dst+".before-restore")
for(const s of ["-journal","-wal","-shm"])fs.rmSync(dst+s,{force:true})
fs.renameSync(tmp,dst)'
if [[ -z ${TOUKS_LOCAL:-} ]]; then
  exec 8>"$HOME/touks/release.lock"
  flock -w 300 8
  image=$(docker service inspect touks --format '{{.Spec.TaskTemplate.ContainerSpec.Image}}')
  docker service scale --detach=false touks=0
  trap 'docker service scale --detach=false touks=1' EXIT
fi
i=0
for pair in $dbs; do
  path=${pair#*=}
  if [[ -n ${TOUKS_LOCAL:-} ]]; then node -e "$put" "$path"
  else docker run --rm -i --network none --read-only --cap-drop ALL --user 1000:1000 \
    -v touks_graffiti:/var/lib/touks "$image" node -e "$put" "$path"
  fi < "${files[i]}"
  echo "Restored $path from ${files[i]}"
  i=$((i+1))
done
