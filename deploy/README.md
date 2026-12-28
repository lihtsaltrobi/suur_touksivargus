# Production

The server saves the last 50,000 successful 17×17 WCS grids in a separate `elevation.sqlite` file beside the graffiti database. Override the location with `ELEVATION_DB`. Offline tests default to memory. If the file is unavailable the server still serves grids from memory. The browser requests `/terrain/i/j` independently of street data and caches successful grids for one day.

https://touks.tammeristi.ee fronts one shared WebSocket process. The reverse proxy terminates TLS. The application has no host ports, Docker socket, SSH keys, secrets or writable root filesystem. It shares a Docker overlay with Caddy. WebSocket connections are limited to 48 simultaneous players, and per client address to 16 open sockets and 20 new ones a minute (`MAX_CONN_PER_IP`, `MAX_NEW_CONN_PER_MIN`; high because the office shares one public address). The client address is the right-most X-Forwarded-For entry no trusted proxy added, read only when the direct peer is loopback, private or listed in `TRUSTED_PROXIES` (comma-separated addresses or CIDRs); Caddy's `reverse_proxy` sets the header. A refused socket closes with 1008 `ip-open` or `ip-rate`, and the browser says so and waits. Replacing the process disconnects players and resets in-memory rooms. Browsers automatically reconnect.

The service mounts the dedicated Docker volume `touks_graffiti` at `/var/lib/touks`, owned by the Node user (1000:1000). Set `GRAFFITI_DB=/var/lib/touks/graffiti.sqlite` and `APARTMENT_DB=/var/lib/touks/apartments.sqlite` on the service. This local volume stays on the single Swarm node across deployments. A mark stores only the submitted text, colour, placement, expiry and a generated ID. Marks disappear after 56 minutes and expired rows are pruned on startup, on write and every 30 seconds. The same file keeps the photo wall: at most 48 phone photos, each a JPEG of up to 60 KB rendered from the game view, with the author's game name, caption, optional fictional party, time and the game names that liked it; the oldest photo goes when a new one comes. A flat stores a SHA-256 hash of the browser's random key, the validated layout and the last update time. The same graffiti file keeps the `players` table (B1620, `server/players.mjs`): per player identity the last plain spot on foot in the city, the cleaned look and the display name, rows unused for 30 days pruned; it rides along on this volume and in the nightly backup, so a redeploy keeps it.

## Releases

A push to main or a manual run on main requests a production deployment for the exact commit via the GitHub Deployments API. Tests run locally. The host serializes releases. Each workflow verifies its public revision independently and marks a superseded request inactive. The deployment job has no checkout and uses the built-in GitHub token. The host checks for requests every 70–75 seconds and requires both the current main SHA and a matching GitHub Actions deployment. It builds from a Git archive of the runtime files with its separately installed Dockerfile. The runner verifies the revision at /healthz over HTTPS and records success or failure.

One Node major runs everywhere (B1373): `.nvmrc` (26, the Active LTS) sets it, CI reads it with `node-version-file`, `package.json` `engines` and the Dockerfile's `node:26-alpine` repeat it, and `tests/node-version.test.mjs` fails when any of them, or the Node running the tests, differs. Every release builds with `docker build --pull`, so it takes the newest `node:26-alpine` (Node patch and Alpine security fixes) instead of the copy cached on the host. A Node security release therefore reaches production with the next release. When it is urgent and nothing is waiting on main, push an empty commit (`git commit --allow-empty -m "Rebuild on the current node:26-alpine"`): a new SHA is the only thing that makes the host build again. To move to a new major, change `.nvmrc`, `engines` and the `FROM` line together and reinstall the Dockerfile on the host.

The host uses read-only public access to GitHub. Making the repository private requires configuring authenticated reads first. No hosted runner has access to the SSH key. The server-side script and unit files are installed separately. Changes to deploy/ need server operator review and manual installation. They do not execute from the checkout.

## Operations

The Swarm service is named touks. The timer is touks.timer. Inspect systemctl status touks.timer, journalctl -u touks.service and docker service ps touks. The service uses a start-first update with automatic rollback for failed startup checks. The host keeps the previous image. If a release is bad, stop the timer, run docker service rollback touks, revert the change in main and restart the timer. Run the workflow manually on main to retry a failed deployment. The Caddyfile here is a site fragment for the shared proxy, never replace the whole shared configuration with it.

The deploy user has a touks directory with a bare repo named repo (origin points to the public game repository), build/Dockerfile and release.sh. The initial service has one replica on touks_edge with a touks:<commit> image, REVISION set to the commit, read-only root, all capabilities dropped, and CPU, memory and PID limits. Caddy is attached to the same network. Only the game service updates during ordinary releases.

## Media files

Songs that may not be in the public repository are served from `/var/lib/touks/media` on the `touks_graffiti` volume (B1522, `server/media.mjs`; `MEDIA_DIR` overrides it). They survive releases. Only the names listed in `server/media.mjs` are served, as `/media/<name>`, up to 12 MB each; without the file the game stays quiet there. `court.mp3` plays by Varbola's court and the outdoor basketball courts outside Tallinn (OpenStreetMap, `node tools/fetch-courts.mjs`). Anyone who can open the game can also download them, so check the right to use a song first. The nightly backup does not copy them: keep the originals.

Put one there as the deploy user (no restart needed; browsers ask again on the next page load):

```sh
name=court.mp3   # or ski.mp3
container=$(docker ps -q --filter label=com.docker.swarm.service.name=touks --filter health=healthy | head -n1)
docker exec -i "$container" sh -c "mkdir -p /var/lib/touks/media && cat > /var/lib/touks/media/$name.part && mv /var/lib/touks/media/$name.part /var/lib/touks/media/$name" < "$name"
curl -sI "https://touks.tammeristi.ee/media/$name" | head -n 1
```

Remove one with `docker exec "$container" rm "/var/lib/touks/media/$name"`.

## The city's middle level

The server brings the files of the far city itself (B2154, [docs/middle-level.md](../docs/middle-level.md)): one archive of some 45 MB from this repository's GitHub releases, kept in `/var/lib/touks/middle` on the `touks_graffiti` volume. Two sets are kept, so allow 100 MB, and as much again while a new one is unpacked. It needs outgoing HTTPS to github.com and its download host. The nightly backup leaves it out. Removing the folder is safe: it is brought again at the next start.

## Backups

`graffiti.sqlite` holds everything players leave behind except flats: graffiti, the photo wall, phone messages, events, builds, elections, math results, identities and pace reports. `apartments.sqlite` holds the flats. Both are copied every night. `elevation.sqlite` is a cache that refills itself and is not copied.

touks-backup.timer runs `backup.sh` as the deploy user at about 04:15 (a missed night runs at the next boot). The script runs `docker exec` into the healthy touks container, makes a consistent copy of each file with SQLite's `VACUUM INTO` while the game keeps running, checks it with `PRAGMA integrity_check`, gzips it and writes it to `~/touks/backups/daily/<name>-<YYYY-MM-DD>.sqlite.gz` on the host, outside the container and its volume. Sunday's copy is also hard-linked into `weekly/`. The script keeps the newest 7 daily and 4 weekly copies of each file. A host timer was chosen over a job in the server so the service keeps its read-only root and single volume and needs no host mount. A copy on the same disk does not survive the loss of the host. To protect against that, sync `~/touks/backups` elsewhere as well.

Install once, like release.sh (as root):

```sh
install -o rob -m 0644 deploy/backup.sh deploy/restore.sh /home/rob/touks/
install -m 0644 deploy/touks-backup.service deploy/touks-backup.timer /etc/systemd/system/
systemctl daemon-reload && systemctl enable --now touks-backup.timer
systemctl start touks-backup.service && journalctl -u touks-backup.service -n 5   # first copy now
ls -l /home/rob/touks/backups/daily
```

Restore as the deploy user with `bash ~/touks/restore.sh [YYYY-MM-DD]`. Without a date it restores the newest copy. It takes release.lock so no release starts, scales touks to 0, writes each file into the touks_graffiti volume from a throwaway container of the current image (no network, read-only root, user 1000), checks it, keeps the replaced file as `<name>.sqlite.before-restore`, removes stale journal files and scales touks back to 1. Everything written after the copy is lost. To restore a single file, set `TOUKS_DBS=apartments=/var/lib/touks/apartments.sqlite` for that run. `tests/backup.test.mjs` performs the full cycle against a local server: it writes graffiti and a flat, takes a copy while the server runs, wipes both files, restores them and runs six weeks of rotation.

## Logs

The server writes one JSON line per event (`server/log.mjs`): `info` to stdout, `warn` and `error` to stderr. Every line has `ts`, `level` and `event`, then its fields. Connections are named by their `conn` id, a player name is cut to 40 characters, an address appears only as `ip`, a 10-character hash salted per process, and no message body, chat or DM text is logged.

| event | level | when |
| --- | --- | --- |
| `start` | notice (stderr; stdout keeps the plain `Suur Tõuksivargus • http://localhost:<port>` line) | listening: `url`, `revision`, `node`, `plugins` |
| `uncaughtException`, `unhandledRejection` | error | a throw outside any handler: `error` (first line) and `at` (file:line:col) |
| `handler-error` | error | a socket field handler threw: `conn`, `field`, `name`, `error`, `at` |
| `http-error` | error | a request failed with 500: `method`, `path`, `error`, `at` |
| `http-reject` | info | 400, 404 or 405: `status`, `method`, `path` |
| `http-busy` | warn | 503, over 160 tile requests at once |
| `upload-rejected` | info | a photo upload refused with 400/403/413/415 |
| `ws-rejected` | warn | a socket refused: `why` is `origin` (with the `origin` sent), `full`, or `ip-open`/`ip-rate` (the per-address caps) |
| `bad-packet` | warn | a socket message that is not a JSON object: `conn`, `bytes` |
| `middle-pack` | info, warn | the middle level's archive was brought: `name`, `bytes`; or not, with `error` (tried again in an hour) |
| `rate-limit`, `size-limit` | warn | a socket closed with 1008 (over 100 message credits) or 1009 (over 16 KiB) |
| `ws-closed` | warn | any other close with a code other than 1000, 1001, 1005 or 1006: `code`, `reason`, `why`, `secs` |

Rejections, limit hits, bad packets and repeated errors from the same place are written at most once a minute per kind (`bad-packet` once a minute per connection); the next line of that kind carries `dropped`, the number left out in between.

On the host:

```sh
docker service logs --raw --since 1h touks 2>&1 | jq -cR 'fromjson?|select(.level!="info")'
docker service logs --raw --since 24h touks 2>&1 | jq -cR 'fromjson?|select(.event=="handler-error" or .event=="http-error")|{ts,event,field,path,error,at}'
docker service logs --raw --since 24h touks 2>&1 | jq -rR 'fromjson?|.event' | sort | uniq -c | sort -rn
```

For a single container use `docker logs <container> 2>&1` the same way. `-R 'fromjson?'` skips lines that are not JSON, such as Node's own warnings.
