# The city's middle level

Seen from the air, and on the ground where the view is open (B2422: a shore, a wide road, the edge of a town; `awake()` and `freeWay()` in `public/middle-rules.js`; there only to 2 km, and on the two sharpest tiers), the full 3 x 3 tiles round the player are followed by the **middle level** (B2154): the same houses, roofs, streets, water and trees made simpler, from ready-made files. Beyond it, and wherever there is no file, stands the skyline (`public/skyline.js`). It is on everywhere but on phones, where it has not been tried yet (`public/middle-switch.js`): `?middle=0` or `?middle=1` turns it off or on, localStorage `middle` 0 or 1 for good.

* `public/middle-rules.js`: the file format, which files are fetched, who draws which pixel. `public/middle.js`: the drawing.
* Outside the city the squares come from `server/far.bin` by a worker instead of from files, and are twice as wide: [far-country.md](far-country.md). `middle.js` keeps them apart by the key (`c0/…`, `c1/…`); where a file is, the country has nothing. Their ground is drawn from both sides and carries woods and, at level 1, houses, so there the last number of a corner's colour says what it is.
* `tools/pack-middle.mjs`: makes the files with the game's own `city()`; `tools/middle-reduce.mjs` makes a tile simpler.
* `server/middle.mjs`: sends the files. `server/middle-pack.mjs`: the archive, and how the server brings it.

## Where the files are

Not in the repository: all of Tallinn is some 45 MB (br). They travel as one archive, a release asset on GitHub. `server/middle-pack.json` in the repository says which: `address`, `size`, `sha256`, `format`.

The production server (`NODE_ENV=production`, or `MIDDLE_FETCH=1`) brings the archive once, half a minute after its start, into `middle/` beside its databases (`MIDDLE_DIR` overrides it). It checks the size and the sha256, unpacks into a temporary folder and puts the whole set in place at once. Whatever goes wrong is one `middle-pack` line in the log and another try an hour later. Until then the set brought before is used, or, without one, the skyline alone. The set before the newest stays on the disk for pages opened earlier.

In a checkout the server uses `.cache/middle` when the tool has made something there.

## FORMAT: when to raise it

`FORMAT` in `public/middle-rules.js` is raised by hand. Nothing notices by itself that the files are out of date, and nothing breaks: **old files go on being used**. A small change of a house's look is not worth a new set.

Raise `FORMAT`, make all files anew and publish them when

* the town looks so different that the change shows where the full tiles take over: other wall or roof colours, another facade atlas (`facades.js`: the walls point into it, so moved strips show wrong windows), another rule for which windows are lit, another ground paint;
* the way a tile is made simpler changed (`tools/middle-reduce.mjs`);
* the files' bytes mean something else (`encode`, `decode`, `PARTS`, `LEVELS`, `REACH` and the like). **Then set `OLDEST` to the same number too**: old files cannot be read any more and are left alone, so publish the new archive in the same change.

When only the map's data changed (`server/*.json.gz`, `cities.bin` and so on), leave `FORMAT` as it is and just make the files anew when it is worth it: the tool sees by the map's own number that its earlier files are out of date. That number does not cover the ground heights the server has fetched and kept (`elevation.sqlite`).

## Making the files anew

It takes a server with an elevation cache of its own and one more process, at below-normal priority, for an hour or two.

```sh
PORT=8552 DEBUG=1 GRAFFITI_DB=$PWD/.debug/g.sqlite ELEVATION_DB=$PWD/elevation.sqlite node server.mjs &
while :; do node --max-old-space-size=3072 tools/pack-middle.mjs --city; [ $? = 3 ] || break; done
node tools/pack-middle.mjs --archive .cache/middle.bin --address https://github.com/<owner>/<repo>/releases/download/<tag>/middle.bin
```

The tool can be stopped at any time and goes on where it was. It ends with 0 when all is there, 3 when its memory is full (start it again), 1 when some files could not be made because the map's answers did not come (start it again later), 2 when it was started wrongly. `--files a,b;a,b` or `--tiles i0,j0,i1,j1` make a part. To make everything once more, delete `.cache/middle/built.json`.

Then upload `middle.bin` under exactly that address and commit `server/middle-pack.json`. Upload first: a server started with the new file asks for it at once. Only shapes and colours made from the map are in the archive.

## Which full tiles are built in the air

`fullReach()` in `public/middle-rules.js` says how far beside the way a full tile is still wanted, where the middle level has the picture (`full.covered`): all of them up to 40 m above the ground, then what is nearer than 150 m through the air when slow, 60 m at 90 m/s, always the tile below and those the way leads over in the next 8 seconds, and none above 260 m or faster than 90 m/s above 91 m. On the way down the height in 6 seconds counts, so all nine are asked for before one lands. A built tile stays 100 m longer than it is asked for. Without the middle level (`?middle=0`) nothing changes.
