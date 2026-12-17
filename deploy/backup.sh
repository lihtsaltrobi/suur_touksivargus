#!/usr/bin/env bash
# B1367: nightly copies of the game's SQLite files, kept on the host outside the container and its volume.
# Install this file separately on the Swarm host, like release.sh. touks-backup.timer runs it.
# The copy is made inside the running container with SQLite's VACUUM INTO, a consistent snapshot even while
# players write, so the host needs neither the volume path nor sqlite3. TOUKS_LOCAL=1 runs node here (tests).
set -euo pipefail
dest=${TOUKS_BACKUP_DIR:-$HOME/touks/backups}
dbs=${TOUKS_DBS:-graffiti=/var/lib/touks/graffiti.sqlite apartments=/var/lib/touks/apartments.sqlite}
day=${TOUKS_BACKUP_DAY:-$(date +%F)}
[[ $day =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}$ ]]
mkdir -p "$dest/daily" "$dest/weekly"
exec 9>"$dest/.lock"
flock -n 9 || exit 0
trap 'rm -f "$dest"/daily/*.part' EXIT
if [[ -z ${TOUKS_LOCAL:-} ]]; then
  container=$(docker ps -q --filter label=com.docker.swarm.service.name=touks --filter health=healthy | head -n1)
  [[ -n $container ]] || { echo "No healthy touks container" >&2; exit 1; }
fi
# Snapshot beside the database (the only writable place in the container), check it, gzip it to stdout.
snap='const fs=require("node:fs"),zlib=require("node:zlib"),{DatabaseSync}=require("node:sqlite")
const src=process.argv[1],tmp=src+".backup"
if(!fs.existsSync(src))throw Error("missing "+src)
try{
  fs.rmSync(tmp,{force:true})
  const db=new DatabaseSync(src)
  db.exec("PRAGMA busy_timeout=10000")
  db.prepare("VACUUM INTO ?").run(tmp)
  db.close()
  const copy=new DatabaseSync(tmp),ok=Object.values(copy.prepare("PRAGMA integrity_check").get())[0]
  copy.close()
  if(ok!=="ok")throw Error("integrity "+ok)
  fs.writeFileSync(1,zlib.gzipSync(fs.readFileSync(tmp),{level:9}))
}finally{fs.rmSync(tmp,{force:true})}'
prune(){ # keep the newest $2 copies of $3 in $1
  ls -1 "$dest/$1/$3"-*.sqlite.gz 2>/dev/null | sort -r | tail -n +$(($2+1)) | xargs -r rm -f --
}
for pair in $dbs; do
  name=${pair%%=*} path=${pair#*=}
  out="$dest/daily/$name-$day.sqlite.gz"
  if [[ -n ${TOUKS_LOCAL:-} ]]; then node -e "$snap" "$path"
  else docker exec "$container" node -e "$snap" "$path"
  fi > "$out.part"
  gzip -t "$out.part"
  mv -f "$out.part" "$out"
  # Sunday's copy, and the very first one, is also a weekly. A hard link costs no space.
  if [[ $(date -d "$day" +%u) == 7 ]] || ! compgen -G "$dest/weekly/$name-*.sqlite.gz" >/dev/null; then
    ln -f "$out" "$dest/weekly/"
  fi
  prune daily 7 "$name"
  prune weekly 4 "$name"
  echo "Saved $out ($(stat -c %s "$out") bytes)"
done
