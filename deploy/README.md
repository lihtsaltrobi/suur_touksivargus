# Production

The server saves the last 50,000 successful 17×17 WCS grids in a separate `elevation.sqlite` file beside the graffiti database. Override the location with `ELEVATION_DB`. Offline tests default to memory. If the file is unavailable the server still serves grids from memory. The browser requests `/terrain/i/j` independently of street data and caches successful grids for one day.

https://touks.tammeristi.ee fronts one shared WebSocket process. The reverse proxy terminates TLS. The application has no host ports, Docker socket, SSH keys, secrets or writable root filesystem. It shares a Docker overlay with Caddy. WebSocket connections are limited to 48 simultaneous players. Replacing the process disconnects players and resets in-memory rooms. Browsers automatically reconnect.

The service mounts the dedicated Docker volume `touks_graffiti` at `/var/lib/touks`, owned by the Node user (1000:1000). Set `GRAFFITI_DB=/var/lib/touks/graffiti.sqlite` and `APARTMENT_DB=/var/lib/touks/apartments.sqlite` on the service. This local volume stays on the single Swarm node across deployments. A mark stores only the submitted text, colour, placement, expiry and a generated ID. Marks disappear after 56 minutes and expired rows are pruned on startup, on write and every 30 seconds. The same file keeps the photo wall: at most 48 phone photos, each a JPEG of up to 60 KB rendered from the game view, with the author's game name, caption, optional fictional party, time and the game names that liked it; the oldest photo goes when a new one comes. A flat stores a SHA-256 hash of the browser's random key, the validated layout and the last update time.

## Releases

A push to main or a manual run on main requests a production deployment for the exact commit via the GitHub Deployments API. Tests run locally. The host serializes releases. Each workflow verifies its public revision independently and marks a superseded request inactive. The deployment job has no checkout and uses the built-in GitHub token. The host checks for requests every 70–75 seconds and requires both the current main SHA and a matching GitHub Actions deployment. It builds from a Git archive of the runtime files with its separately installed Dockerfile. The runner verifies the revision at /healthz over HTTPS and records success or failure.

The host uses read-only public access to GitHub. Making the repository private requires configuring authenticated reads first. No hosted runner has access to the SSH key. The server-side script and unit files are installed separately. Changes to deploy/ need server operator review and manual installation. They do not execute from the checkout.

## Operations

The Swarm service is named touks. The timer is touks.timer. Inspect systemctl status touks.timer, journalctl -u touks.service and docker service ps touks. The service uses a start-first update with automatic rollback for failed startup checks. The host keeps the previous image. If a release is bad, stop the timer, run docker service rollback touks, revert the change in main and restart the timer. Run the workflow manually on main to retry a failed deployment. The Caddyfile here is a site fragment for the shared proxy, never replace the whole shared configuration with it.

The deploy user has a touks directory with a bare repo named repo (origin points to the public game repository), build/Dockerfile and release.sh. The initial service has one replica on touks_edge with a touks:<commit> image, REVISION set to the commit, read-only root, all capabilities dropped, and CPU, memory and PID limits. Caddy is attached to the same network. Only the game service updates during ordinary releases.
