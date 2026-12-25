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

Options: `--time 13:00`, `--season summer|winter|spring|autumn`, `--weather clear|rain|snow`, `--size 960x600`, `--crop x,y,w,h` for a close-up (fractions or pixels), `--hud` to keep the HUD, `--no-freeze`, `--out dir`, `--renderer webgl,webgpu` (the before side by WebGL and the after side by WebGPU, B1675), `--renderer webgpu` (both sides drawn by `WebGPURenderer`, see `webgpu-migration.md`; the first join takes a minute or more). Five spots take about a minute for both servers.

## A browser that stays open

Every run of `dev/shots.mjs` or of your own Playwright script loads the city again. While you work on a row, keep one page open and ask it instead: a question takes well under a second and a picture of a place that is already built a few seconds (B1831).

```sh
node dev/live.mjs open --url http://127.0.0.1:8252            # once; add --before baseline for before|after sheets
node dev/live.mjs shot kerb --spots parnu-zebra               # or --at x,z,dist,heading,pitch; without a place, the screen as it is
node dev/live.mjs eval "test.renderer.info.memory"            # or --file code.js; `test`, `debug`, await and import('./module.js') work
node dev/live.mjs drive pop --path "497,1840 497,1500" --speed 14 --every 1    # pictures in real time, one sheet
node dev/live.mjs reload                                      # after a change to the page's code
node dev/live.mjs close
```

* Each command ends when the thing is done (the tiles are built, the picture is on disk), so do not add sleeps. `--timeout` (180 seconds) bounds it and the error says what was not ready.
* `go --player x,z[,heading]` puts the player there, for what comes round the player and not the camera: lamps, buses, near shadows.
* There is one browser for each worktree. It draws only while a command runs, and closes itself after 20 idle minutes. Its log is `.debug/live.log`.
* A change to the server's code needs your server restarted, then `reload`.
* Commands run one after another. `eval` runs any code in the page, so the port listens only on this computer and needs the token in `.debug/live.json`.
* `drive` runs with the world going, because a frozen one holds its picture while a tile is being built. It shows what appears late or flickers. It does not measure performance.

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
