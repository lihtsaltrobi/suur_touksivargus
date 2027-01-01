# The ice road Rohuküla–Heltermaa (B2379)

In the game's winter one can drive over the sea to Hiiumaa. Two things are kept apart:

| | Files |
| --- | --- |
| **The ice**: where a sheet lies, how thick, what it bears, how it groans, cracks and breaks | `public/ice-rules.js` (pure), `public/ice.js` (drawing), `public/ice-sound.js` |
| **The road on it**: the line, when it is open, what strains the ice there, marks, signs, guards | `public/ice-road-rules.js` (pure), `public/ice-road.js`, `public/ice-road-art.js` |
| **The server**, which decides all of it | `server/ice.mjs`, `server/msg/ice.mjs` |

## The ice itself, and another sheet of it

`lay({id, shape(x,z), box, level})` adds a sheet. `lies(x,z)` gives the sheet that carries at a point, or null (no ice, or a hole). `sea.js` asks it, so where ice lies there is no water for anybody: feet, cars, boats, swimmers. `iceOver()` in `sea.js` is the height of its top, which `town.height()` has too.

For a mission's own ice (B2015, by Linnahall): `lay()` a sheet with its own shape on both sides, give it `on`, `cracks` and `holes` from the server's messages (`ice.js` takes any `sheet` id), and decide with `bend()` and `stageOf()` what strains it. `iceKeeper()` is at present written for the one road sheet; its `crack()`, `hole()` and the steps can be lifted out when there is a second one. Near Linnahall boats sail on `openSea()` of `boat-rules.js`, which does not ask the ice: teach it `lies()` first.

## When it is there

One rule on the server, the same for everybody: `opening()` in `ice-road-rules.js`.

| State (`why`) | When |
| --- | --- |
| no ice (`suvi`) | no winter |
| freezing (`jaa`) | the first 10 minutes of a winter |
| open | city time 7–19, winter, sight over 300 m |
| dark (`pime`) | city time 19–7; the bar is down, the ice still carries |
| blizzard (`tuisk`) | snow so thick that one does not see 300 m |
| melting (`sula`) | the last 12 minutes before a known end of winter and 12 minutes after any end |

That is about half of a winter's time. Winter is one real week of four, or an hour ordered at a weather station. The board at each end, the guard and the mark **J** on the map say whether it is open, why not, and when that changes. Who is on the ice when it closes is told; the ice stays for at least 12 minutes after the winter has ended. What still stands on it then goes down.

Thickness grows from 24 cm by 3·√hours to 56 cm. The weight on the sign is the regulation's own table: 2.5 t at first, 3 t after an hour, 5 t after a day.

## What breaks it

The server works it out from its own copy of where the drivers are, four times a second. Each driver has a strain from 0 to 1. At 0.3 the ice groans, at 0.6 it cracks, at 1 it gives way: 2.6 seconds later there is a hole. Driving as one should heals 0.1 a second.

| Cause | Note |
| --- | --- |
| 27–38 km/h | about 13 s to the hole for an ordinary car |
| standing for more than 6 s | about 37 s; a car left alone goes down after 2½ minutes |
| too heavy | at any speed |
| off the ploughed way | thinner ice, the more the further |
| closer than 250 m behind another | cracks it, but breaks it only when closer than 45 m |
| a seam faster than 27 km/h | planks over a crack of the sea, six on the way, signed 20 km/h, for 30 is just what the ice does not bear |

Under half a tonne (walkers, scooters, bicycles, quad bikes, motorbikes, horses) nothing of this counts. Cracks freeze over in 6 minutes, holes in 5, and never over somebody's head. A car in a hole is a car in water (`rides.js`), and its people swim and climb out over the edge. All of it is in memory: after a server restart the ice is whole.

## The ferries

The ice keeps clear of the lines RH and RS (`inChannel()`, `channel`) and of the harbours, so the ferries and their files know nothing of it. A test checks that no ice lies on their routes.

## Where the figures come from

The road rules, kept as odd as they are (read on 1 January 2027):

* Liiklusseadus with its rules for drivers, by Transpordiamet: [Liiklusreeglid, 31.07.2025](https://www.transpordiamet.ee/sites/default/files/documents/2025-07/Liiklusreeglid%20(t%C3%A4iendatud%2031.07.2025).pdf). 10–25 or 40–70 km/h; only in daylight and with 300 m of sight; 250 m between cars, two minutes between starts; no stopping, no overtaking; seat belts off and doors easy to open; when the ice threatens to break the passengers get out and the driver goes on with the door open.
* Transpordiamet, [Ice roads](https://transpordiamet.ee/en/roads-waterways-airspace/road-maintenance/ice-roads): why not 25–40 km/h (the wave under the ice), and slowly over uneven places.
* Regulation no 127 of 2015, [Avalikult kasutatava jäätee rajamise ja korrashoiu nõuded](https://www.riigiteataja.ee/akt/103022022021): 200 m from a shipping lane, one carriageway for each direction 25 m apart and at least 4 m wide, a guard at each end, the board, the signs 341, 354, 361, 521, 522, 331, 311, red and yellow posts on the left every 100 m, a sign every kilometre, and the table of mass and thickness (annex 1).
* Length: [25.6 km](https://nordecon.com/en/hiiu-teed-ou-constructs-europes-longest-ice-road/) in the year it was written about; the game's line is 22.5 km.

Made up: juniper and spruce tops as marks (the regulation only says "natural marks"), the guards and fishermen, and all numbers of strain and time. Driving faster than 70 does not strain the ice here, only the seams do; the sign still says 70.

## Checks

`node --test tests/ice-road.test.mjs`. In the game, with a server that has `DEBUG=1`: `node dev/ice-check.mjs <url> [folder] --only samad,murdub,kiirus,kinni,puude,pult`; `soit` drives all of it there and back (`KMH=` the speed), `kaal` measures a picture. On such a server `test.ice.wish({winter:{since,until}, road:{open:true,why:''}})` in the page lays the ice at once, `{crack:[x,z,step]}` and `{hole:[x,z,tonnes]}` make one, `{off:true}` gives it back to the calendar.
