# Before/after screenshots

A visual change needs before/after pictures of one frame. The pictures are not benchmarks. Use the shared tool so you do not write your own Playwright script, look for a viewpoint or start a second worktree.

```sh
DEBUG=1 PORT=8252 node server.mjs                          # your branch, in the background
node dev/shots.mjs --spots parnu-zebra,bus-stop --before baseline --after http://127.0.0.1:8252 --name b1234
```

The command writes the following files to `.debug/shots/`:

* `b1234-<spot>-before.png` and `b1234-<spot>-after.png`
* `b1234-grid.jpg`, a labelled before|after sheet at most 1800 px wide and under 5 MB, ready to upload. More than `--rows` spots (default 6) make several sheets.
* `b1234-shots.json`, with the draw calls and triangles of each picture, the renderer used and the server errors.

Options: `--time 13:00`, `--season summer|winter|spring|autumn`, `--weather clear|rain|snow`, `--size 960x600`, `--crop x,y,w,h` for a close-up (fractions or pixels), `--hud` to keep the HUD, `--no-freeze`, `--out dir`, `--renderer webgpu` (both sides drawn by `WebGPURenderer`, see `webgpu-migration.md`; the first join takes a minute or more). Five spots take about a minute for both servers.

## Spots

`dev/spots.json` lists the named views: panel blocks, the Old Town wall, zebras, lights, a give-way junction, a car park, a bus stop, a petrol station, a tram line, a bridge, an evening street, the farm, Pärnu and Tartu. `node dev/shots.mjs --list` prints them. A spot is a ground point with its height and a camera distance, compass heading and pitch (`look`), or an exact pose (`cam`). A spot can also set its own `time`, or a `run` of game seconds for a queue to build up. The street lamps and the buses and trams come only round the player, not round the free camera, so a spot that needs them sets `player` [x,z], a point out of the picture where the player is put; the buses are chosen again only when the clock moves, so such a spot also wants a short `run` (see `glare-bus`).

* To find a view, run `--at x,z[,dist,heading,pitch] --after URL`. You can also fly there with F9 in a `DEBUG=1` browser and copy the link.
* To save it, run `node dev/shots.mjs --add my-spot --link 'http://…/?at=…' --shows "what it shows"`. `--at` and `--cam` also work. Add `--check --after URL` to take a picture and save the measured ground height with the spot. Commit the spot so the next agent can reuse it.

## Baseline server

`node dev/baseline.mjs ensure` keeps one worktree (`../stv-wt/_baseline`) on `origin/main` and one `DEBUG=1` server on port 8260 for every agent. It reuses the running server when that server already runs the current `origin/main`. Otherwise it takes a lock, fetches, resets that dedicated worktree, restarts the server and waits until it answers. `--before baseline` runs this for you, and `--before` also accepts any URL. `node dev/baseline.mjs stop` and `status` are also available.

The tool stops only the PID that it recorded in `.git/stv-baseline/server.json`, and first checks that the PID's command line is `node <baseline>/server.mjs`. It never stops other processes. Online data such as elevation and live map layers comes from each server's own fetches, so start your server the same way as the baseline, online. `ensure --offline` gives a faster server with flat ground, but compare it only with an `OFFLINE=1` server.

## GPU and freezing

Chromium runs headless and muted on the real graphics card with `--use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist`. On this machine the card is an AMD Radeon 780M using D3D11. If no GPU context is available, Chromium falls back to SwiftShader, and the log names the renderer. Set `PLAYWRIGHT_PATH` to a `node_modules/playwright` folder if `import('playwright')` does not find it.

`debug.freeze({clock,weather})` is available only from `dev/debug.js`, so only on a `DEBUG=1` server. It stops the server clock at one fixed moment of the given city time. Traffic, walkers, buses, trams, trains, signals, clouds, the sea and gusts all depend on that clock, so they stop. Each frame step shrinks to almost nothing, so animals, effects and eye adaptation stop as well. Story scenes are stopped, and cars appear where their route places them. Tiles build at the loading-screen pace and nothing is drawn until they are ready.

A picture is taken when the tiles around the camera are built from all their data and the renderer's geometries, textures and programs have not changed for 15 frames. The tool uses no fixed sleeps. With the same server on both sides, 0.01–0.15% of pixels differ, mostly in a few far cars and walkers.

Some differences remain:

* Car colours from the reused car pool and a few walkers can differ by build order.
* Anything timed by `performance.now()`, such as toasts and blinking effects, is not frozen.
* A `run` spot is close between runs but not identical.
* A server from before the freeze shows live traffic and a sky that does not follow a far camera. Its run says `NOT frozen`.
