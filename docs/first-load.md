# From opening the page to a playable picture

```sh
node dev/first-load.mjs --places vanalinn,office,tartu --runs 3
node dev/first-load.mjs --root ../before,. --json numbers.json      # two copies of the game, turn about
```

Each run is a browser of its own, opened as by a player who picks a place on the welcome screen and joins at once: first cold (no files, no shaders kept), then once more in the same browser (warm). `--think 8000` waits at the welcome screen as a person does. It needs only Playwright, and starts its own servers without `DEBUG`: there three.js would ask for every shader's log, which waits for each of them.

| Column | Seconds |
|---|---|
| `form` | page, modules, fonts, until the welcome screen can be used |
| `data` | from joining until all nine tiles have map and ground |
| `build` | until all nine tiles stand |
| `programs` | all stand, nothing is drawn: waiting for the first picture's shader programs (`pictureWait`) |
| `first` | the first pictures, drawn under the screen, until it lifts |

Then the 20 seconds after the screen has gone: the longest frame (`worst`) and the time beyond 50 ms in all slow frames (`lost`), in ms. Last the highest memory in MB: `heap` the page's JavaScript, `page` its process, `gpu` the browser's graphics process.

* `--trace` with `--json` names each program made, by whom, and each call to the graphics driver that held the page over 10 ms. `--draws` also waits for the card after each draw, which shows what the first use of a program costs.
* `--slow market.glb=6000` has a file come late. `--graphics low` sets the player's graphics. `--play "code"` runs something after the lift.

## What was found (24.12.2026)

* The wait for programs ends after about a second. What took long was the first drawn frame after it: one frame of 13 s at Raekoja plats. Half of that was 70 programs for a city lit twice, mended in B1982.
* The rest, 7 to 10 s on the machine measured (RTX 3070 through D3D12 on WSL), is the first use of the picture's programs: the driver makes the last of its translation, 0.2 to 0.5 s for a large one, when a thing is first drawn with it, one after another. Drawing small pictures ahead behind the screen while the tiles are built did not shorten it: the graphics process is busy with the programs until then. Fewer different programs in the first picture would.
* The programs made at the welcome screen are the game's own: the headlamp is in the scene from the start (B1984) and the screen is lit by the same `skylit()` as the city (B1989, `welcomeLight()` in `view.js`), a clear noon whatever the hour and the weather, on the tier of the player's own graphics setting. So who spends some seconds there waits less after joining. A light, an environment map or a fog that only one of the two has would undo it: every program would be made twice. What it costs: the map of the sky is drawn before the screen's first picture, which comes 0.1 to 0.2 s later, and the street behind the booth about a second later, as the game's programs are larger.
