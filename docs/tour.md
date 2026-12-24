# The tour: does everything still load?

Unit tests do not load the city. On 24.12.2026 one market seller that threw took the whole of Raekoja plats with it for two hours, and every check looked elsewhere.

**Before every merge**, also when an AI agent does it:

```sh
node dev/tour.mjs --quick
```

It takes about a minute and a half, starts its own server (offline, databases in memory) and needs only Playwright (`PLAYWRIGHT_PATH`: a `node_modules/playwright` folder). It visits ten places as a player who teleports there, and Raekoja plats once more on a day of the other half of the year. The last line is **KORRAS** (exit code 0) or **KATKI** (1). Every `VIGA` line has the place, the message and where in the code. Do not merge with one, not even when it is somebody else's: tell them.

## All of it

* `node dev/tour.mjs --list` shows the parts, each about a minute: `linnad` (towns), `kohad` (dev/spots.json), `liigid` (a sample of bridges, crossings, landmarks, stations…), `aeg` (Christmas market, New Year, Walpurgis night, Midsummer…), `ruumid` (minigames, shops, rooms), `missioonid`.
* `--part aeg` or `--part linnad-1,ruumid` runs some, no option runs all (about 25 minutes). `--json file` keeps the results. `--online` also asks the web for heights and live houses.
* The parts take turns with season, weather and time of day. The date is moved in the server and the page together (`dev/clock-shift.mjs`).
* `hoiatus` lines are console warnings. They are listed and do not fail the run.
* A new place with something of its own: add it to `dev/spots.json`. A new day: `days` in `dev/tour-rules.mjs`.

## When a part of a tile breaks

`public/tile-guard.js` leaves out the part that threw and builds the rest. In a new tile builder:

* `part(t,'name',()=>draw(t))`, or `yield* steps(t,'name',job(t))` for one in steps. What it had added to the tile's groups and lists is taken off again. `{x,z}` as the last argument gives the exact place.
* Several things of one kind go under a guard one by one, so that one broken stall costs one stall.
* Never catch an error in silence. `fault(t,name,e)` tells it to the console, `test.faults` and the red line under `?test`.
* Not undone: wall pieces that a broken house had already put into the tile's shared meshes, and entries in module-wide lists.
