# Jobs and missions (B1881)

The phone's **Tööotsad** app shows what one can do near by, leads there and says the next step. Everything in it comes from one register: `public/job-registry.js` (the rules), `public/job-list.js` (the entries), `public/job-book.js` (the app and the guidance). The book pays nothing itself.

## Rules

* The list goes by distance only. Never sort, mark or describe work by how much it brings, here, in the code or on the screen.
* A side mission is not listed before the player has been there (`near`, or `there(p)`). Random events are in no list at all. The one line "Kuuldus" may hint at an undiscovered one, without its name. The map (B2024) shows where the story-like ones start, but as a "?" with the rumour, never with the name.
* Pay is a text made from the job's own rules, never a number typed in again.
* One thing is guided at a time. The way is the map's own destination (`trip.js`). A destination the player sets later wins, one the player removes stays removed for that step, and work with its own marks keeps them.

## Add a paid job

1. Pay with `earn(stats, sum, 'reason')` and give the reason its caps in `public/earn-rules.js`.
2. Register it in `public/job-list.js` with `register({id, kind, title, line, at, pay, earns: ['reason'], steps, …})`. The fields are described at the top of `job-registry.js`. If it is not work one can go to (a chance event, a crime, a gift), put the reason in `exempt` there with a word on why.
3. For guidance beyond the way there, call `track(id, {step, at, note, start, stop, tick})` in the module that runs it. `step()` returns `{i, at, text}`: the step's number, where to (null while the work shows its own way) and a sentence in place of the step's own. The guidance ends when the pay with one of its `earns` arrives; pay the server puts in the purse itself is told with `earned(sum, 'reason')` (`earn.js`).

`tests/job-book.test.mjs` fails when a reason of pay in `public/` or `server/` is in neither place. `node dev/jobs-check.mjs URL` plays the whole thing in a browser in about 45 s.

## Add a mission's start to the map (B2024)

1. One line in `public/mission-list.js`, or `mission({id, name, kind, at, line, minutes, players, gets, again})` from a module of your own. The fields are described at the top of `public/mission-starts.js`. Only stories and missions belong there; small and repeated work stays under Tööd.
2. In the module that runs it: `follow(id, {open, done, found, at})`, each a function, all optional. What is not open is not shown.
3. While a mission is on, `leadTo({x, z, name})` of `public/map-guides.js` marks its target on both maps, on the small one's edge as an arrow, and `leadTo(null)` takes it off. It never touches the player's own destination. `share(id, {name, color, points})` does the same for the points of another party member, `hide(id)` hides them. `w.trip.changed.push(fn)` tells of the player's own points.

## What pays

In the order of `job-list.js`. "Steps" means each step is followed; "place" means the book leads there and says what to do.

| Work | Where | Pay from | Needs | Guidance |
| --- | --- | --- | --- | --- |
| Kuller | Industry62, Balti jaam, Tartu in turn | `courier-rules.js`, `work-rules.js` (the bag) | | steps |
| Taksojuht | the nearest taxi in the traffic | `work-rules.js`, `fares.js` | a taxi | steps |
| Aknapesija | Balti Jaama Turg | `work-rules.js` | rest between rounds | steps |
| Flaierijagaja | Kalamaja park | `work-rules.js` | rest between rounds | steps |
| Poeskäik kontorile | Industry62, Toidupood 62 | `errand-rules.js` | money for the goods | steps |
| Programmeerija | Industry62, 3rd floor | `desk-rules.js`, `standup-rules.js` (the morning ring, B1908) | | steps |
| Kalapüük | twelve waters all over Estonia (`docs/fishing.md`) | `fish-rules.js` | | steps |
| Abitöö külas | posts with "!" outside Tallinn, in the loaded tiles | `chores-rules.js` | | steps |
| Sõida kaardilugejaga | the starts of the four roads | `codriver-rules.js` | a car | place |
| Põllumees | Lapitalu | `farm-trade-rules.js` | time | place |
| Paid games: Teemandirööv, Ringrada, Depot 62, Kahevõitlus, Klotsisõda, Lipuvargus, Viis miinust, Tunnelijooks, Laulupidu, Kõik koos ja mööda, Värvitehas, Lehola linnus, Jääkeegel | their markers | `earn-rules.js` prizes, `plugins/*/rules.js` | some a partner, Jääkeegel winter | place |
| Punktilend tiibvariga | Patkuli vaateplatvorm | `glider-course-rules.js` | €5 for the wing | place |
| Main mission Kuldne Tõuks | its chapters' places | | | a step for each chapter (`story.js`) |
| Long stories (B2249), paid by the server at their end | their own places | `tale-rules.js` | | [money.md](money.md) |
| Side missions: Poevaras, Valge daam, Õhupallid tornist, Jasperi nimekiri, Kapajevi garaaž, Omatehtud siider, Ootamatu kutse, Tamsalu garaaž, Varbola plats, Bänd Võsul | found by going there | each one's `*-rules.js` | | place; each has its own guidance after that |
| Saarte tööd (B2031): torches, windmills, a stone fence, a beacon, a passenger, the post | Kuressaare, Angla, Koguva, Kõpu, Kihnu, Hullo | `island-work-rules.js` | the ferry; Kihnu a motor vehicle with a free seat (sidecar motorcycles stand ready), Vormsi a bicycle (one stands ready) | steps |
| Sääretirbi lambad (B2417): six strays back into the fold, €12 to each who helped | Sääretirp, Kassari | `hiiu-sheep-rules.js` | nothing; easier with a friend | steps |
| Kivivise Saaremaa poole (B2417): no money, the day's record | the tip of Sääretirp | `hiiu-throw-rules.js` | nothing | steps |
| Kolm majakat (B2417): no money, a stamp on each gallery and a badge | Kõpu, Ristna, Tahkuna | `hiiu-stamp-rules.js` | nothing | steps |
| Mõõgaturniir (B2034): a bout with sword and shield against a knight or another player | the rope ring before the Viru Gate | `turniir-rules.js`, `earn-rules.js` | not while the knights' own show is on or near (11, 15 and 19 o'clock) | steps |
| Rekkajuht (B2113): couple a trailer, take it over Estonia, back it onto a dock | Muuga, then from wherever the last haul ended | `haul-rules.js` | | steps |
| Lumelükkaja (B2099): push the snow off a footpath, chop the ice, spread sand | Kalamaja, Telliskivi, Kadriorg, Laagna, Mustamäe | `lumi-rules.js` | snow on the ground (winter) | steps |
| Öine lumesahk (B2280): clear a real street with the city's tractor and plough, up one side and down the other | a foreman at one end of Vasara, Kungla, Videviku and Kivimurru tänav | `night-plough-rules.js` | winter, 22 to 3 by the city's clock | steps |
| Jäätmejaama abiline (B2323): a neighbour's trailer sorted into ten kinds of container, or a pile from the woods brought in one's own car | the nearest of the real waste stations (`waste-station-data.js`) | `waste-station-rules.js` | none; a car for the piles | steps |
| Laksuametnik (B2135): find a debtor round Liivalaia, give the laks as the mark passes the middle, bring the receipt back | counter 4 of Laksu- ja Molliamet on Liivalaia | `laks-job-rules.js` | | steps |
| Prügivedaja (B2107): roll the bins of a district to the lorry, tip them, weigh the load, empty it; alone or two together | Kolm Kotti on Betooni tänav | `waste-rules.js` | none | steps |

Left out on purpose, with the reason in `exempt`: chance meetings and events (`care`, `favour`, `event`, `gang`, `hitch`, `finns`, `canvass`, `seaboss`), crimes (`burglary`, `rob`), finds and presents (`pickup`, `police`, `gift`), the casino, and what has an app of its own (insurance, dividends, bonds, friends).

## The tournament (B2034)

* **The show.** `plan(id)` in `public/turniir-rules.js` makes the whole fight of a show from its number, and `sample(id, t, i)` says where knight `i` is and what he does at second `t`; the number and the second come from the shared clock (`showAt`). Nothing is sent, and everybody sees the same.
* **A bout.** The page asks (`{turniir: {join | cut | guard | leave}}`), `server/turniir.mjs` decides: a stroke is judged when it lands, from the server's copy of where both stand and look. A shield raised just before the stroke lands parries, and the answer to a parry is quicker and counts double. A shield held long gets heavy.
* **The knight** gets better with each win of the same player, in memory only: a server restart forgets it.
* **Looks.** `turniir-pose.js` turns the few words for a figure (`act`, `age`, `guard`) into arms, for the show, the knights and players alike. The landing poses were fitted so that the blade meets the chest at 1.6 m; `node dev/turniir-check.mjs URL OUT look` measures it for every stroke of three shows.
* **Checks.** `tests/turniir.test.mjs`; `dev/turniir-check.mjs` with `knight`, `two`, `show`, `touch` and `pad` plays it on a `DEBUG=1` server.

## The courier job (B1945)

The page asks, the server decides. `{courier: {look | take | pick | second | give | drop: true}}` goes to `server/msg/courier.mjs`; every answer carries the whole run (`courierKeeper().view`), so a page that reconnects goes on where it was. A run belongs to an identity; a server restart forgets it. No sum, time or place in a packet counts.

* **Time.** `timeFor()` in `public/courier-rules.js`: the metres of the walk (the planner of `trip.js`, run on the server over `/walks`, with the bits to and from the nearest path) at `pace`, a few seconds for handing over, and on the two trips with a train a fixed allowance for the ticket and the ride. `pace` lies between walking and a sprint: keep it there. The bag's extra seconds are only time, they earn nothing.
* **Pay.** `worth()`: the route's pay with the bag's share, the bonus that shrinks evenly to nothing over the trip, times the parcel's state, plus what was added on the way. Never under `least` of it, never over the `parcel` cap of `earn-rules.js`. The page shows the same function's result.
* **The parcel.** `harm` says what each mishap costs. The server judges four times a second from its own copy of the player: `fall`, `health`, `speed` and `wear` of the ride, `y` before a landing, `swimming`, `umbrella`. One blow counts once.
* **On the way.** `events` in `courier-rules.js`; the server chooses at the pick-up among those `possible()` on this trip, never the last one again. Places come from corners of the planner's paths, so they can be reached. The dog follows the way the player went, so it does not run through houses, and only its courier sees it. To add one: an entry in `events`, its sentence in `news`, when it begins in `due()` and what it does in `begin()`.
* **Old pages.** A page from before B1945 never sends `courier` and pays itself through `money` as it did. Both share the caps of `parcel`.
* **Checks.** `tests/courier.test.mjs`; `node dev/courier-check.mjs http://127.0.0.1:PORT [folder] [fast,fragile,dog,extra,move,rain,train,phone,two]` against a `DEBUG=1` server, where the page may ask for a certain trip (`{courier: {test: {event, fragile, turn}}}`).

## The snow-shoveller (B2099)

The snow of a path is one for everybody and the server's: `public/lumi-rules.js` (places, rules, pay), `server/lumi.mjs` (the snow, who works, what it pays), `server/msg/lumi.mjs` (`{lumi: …}`), `public/lumi.js` (play) and `public/lumi-art.js` (looks).

* **The snow** is a grid of 40 cm cells on a footpath of 14 × 2 m, each 0–8 units of 2 cm, with a bank along each long side. No unit is lost: it lies on the path, on the shovel or in a bank. The page moves it at once and says which cells; the server does the same from where it knows the player to be and answers with what is there now. Ice and sand wait for the server's answer.
* **Rounds.** Of three kinds: ice and a neighbour's wish, ice alone, a wish alone. The wish: no snow on the side of the wall, seven tenths of it at least on the other.
* **Coming back.** A cleaned path stays as it is for 12 minutes (longer than a round of the weather), then takes a unit every 75 s, every 40 s in a snowfall. While somebody works, snow falls on it only when it snows in the city. With no snow on the ground the works end with their pay.
* **Pay** is for the units thrown, the ice and the sand, with a little more for a whole path and a wish kept, at most €30 a path; the cap is €240 an hour.
* **A new place:** an entry in `sites`: the middle of a straight footpath two metres wide with 17 m free of other ways, 2.6 m or more from the wall; `house` is the side of the wall. Look at it from above in a winter page before it goes live.
* **Tests.** `tests/lumi.test.mjs`. A `DEBUG=1` server takes `{lumi: {test: {winter, snow, fast, skip, seed: {site, n}}}}`: the season and the snowfall of the paths alone, faster growth, the clean time moved on, a certain round.

## The snow plough's night round (B2280)

A job for anybody: the city's contractor lends the tractor. `public/night-plough-rules.js` (the night, the pay, the line), `night-plough-places.js` (the streets, made by `tools/night-plough-places.mjs`), `server/night-plough.mjs` and `server/msg/night-plough.mjs` (`{tanav: …}`), `public/night-plough.js` and `night-plough-art.js`.

* **One kit with the clearing firm.** A street is a place of `plough-ground-rules.js` like the firm's yards; only its `u` runs along a bent line (`bent()`), so a whole street is one grid without seams. `sweep()` is the same blade, `ground()` in `plough-art.js` draws it in pieces of 32 m, and `plough-street.js` has the keys, the blade and its snow for both: `lent` tells it when somebody drives the city's tractor and on which street.
* **The snow** falls from 20 to 22 by the city's clock, a layer at a time, lies through the night and is thawed off from 6. A street nobody touched is told as its number of layers; one that was cleared is packed whole. Clear for 5 minutes after the last stroke, then a layer every 25 s, three times as soon in a snowfall. Cells beside a parked car hold snow but are not counted, for the blade cannot reach them.
* **A round** belongs to an identity and is kept in the graffiti database with its street. It ends with pay for what is done at 6, when the snow melts, 160 m from the street, after 75 s without a connection or 5 minutes without a stroke.
* **Pay** is by the metre and the parked cars passed, and one and a half times that again for a clean street with the tractor back (also when the morning or a thaw ends a round on a clean street), less €1 for each car scraped and each post, never under three tenths of it. `node dev/night-plough-sim.mjs` drives the streets with four kinds of driver: €25 to €44 a whole round of 4 to 6 minutes. A skilled driver makes €395 to €440 an hour, an ordinary one €285 to €375, who stops half way €100 to €170; the speeds in it are those measured with real inputs; the cap is €480, the shovel's €240.
* **Cars walled in** are places of the shoveller (`digs` in `lumi-rules.js`): a strip of 4.4 × 1.6 m before a real parked car, its owner in place of the neighbour, about €5. They are not on the map, teach no firm and give no ice.
* **A new street:** its name in `tools/night-plough-places.mjs`, run it against a server, look at the street in a winter night, give the foreman words in `night-plough-rules.js`. The tests say whether the blade gets through.
* **Tests.** `tests/night-plough.test.mjs`; `node dev/night-plough-check.mjs` plays it with keys, a finger and a controller on a server of its own; `--only wheel --street vasara,kivimurru` drives whole rounds by the real keys and the stick alone, the turn and the way back too. A `DEBUG=1` server takes `{tanav: {test: {winter, minutes, clear}}}`.

## The bin lorry's crew (B2107)

The first part of the waste career: driver and loader in the firm of Ülo Kolk, *Kolm Kotti*. The pieces are kept apart so that the later parts (a firm of one's own, the family, the honest way) can use each by itself:

| Piece | Rules (pure, also on the server) | Page |
|---|---|---|
| the bin: weight, trailer-like swing, pushing, tipping over, ice, kerbs | `waste-bin-rules.js` | `waste-bins.js` |
| the lorry: where its lift is, how the lift and the press go | `waste-lorry-rules.js` | `waste-lorry.js`, the body in `trucks-art.js` |
| the round: district, stops, what is odd, what is found, the time, the pay | `waste-rules.js`, `waste-places.js` | `waste.js` |
| the yard and the tip | `waste-rules.js` (`yard`, `tip`, `weigh`, `pit`) | `waste.js`, `waste-art.js` |

`server/waste.mjs` keeps every round in the graffiti database (`waste_rounds`): who is on the crew, where each bin is and what it weighs, the lift, the load. The message field is `prygi` (`server/msg/waste.mjs`). The page moves things at once and says what it did; the server does the same from where it knows the player and the lorry to be. A round is dealt from a number (`round(seed)`), so the page and the server know the same one.

**The stops** come from the game's own tiles: `node tools/waste-places.mjs --url http://127.0.0.1:PORT` finds them (a wall of a block of flats, open ground of 9 to 34 m to a drive where the lorry has room, a street there from the yard) and `--check` goes through all 80 of them. Run it again when the map of Lasnamäe changes.

**At the lift** a bin pushed straight goes on at once; one that stands beside it, or with its handle to the lorry, is swung round first (`swung`, one to two seconds). The lift is worked by holding the key: too fast over the edge and some of it lands on the street. With the stick of a phone or a controller nobody runs with a bin in hand; Shift still does, at one's own risk.

**The pay** is by the weight on the bridge: `pay.base` and `pay.ton`, up to a third less for lateness, a euro for each bin put back, a little for each trouble solved, and what was found. A round is some €35 to €95 for 15 to 25 minutes, under `waste` in `earn-rules.js`. Two on a crew get seven tenths each. The round is gone before anybody is paid, so a repeated message pays nothing.

**The odd finds** (a locked briefcase, too heavy a bag, a book of names) have no story yet. What the player did with each, `jata`, `press` or `boss`, is kept for good in `waste_finds`; `wasteKeeper.finds(uid)` reads it. That is the seed of part 3.

`node dev/waste-check.mjs` plays a round in a browser: alone, two together, by touch and with a controller. With `--firm` the round is one of a firm of the player's own.

**A firm's own rounds** (B2108, docs/business.md) are the same rounds: `dealt()` in `waste-firm-places.js` gives the round either of its number or of the firm's customers, `own` in the server's row says whose it is, and only the pay goes another way.

## The long-haul driver (B2113)

A firm of made-up name, *Otse ja Edasi*, with a dispatcher, Malle, at Muuga. Pure rules: `public/haul-rules.js` (loads, how a trailer follows and folds, coupling, the yard, docking, leaning, pay, offers); places: `public/haul-places.js`; ways between them: `public/haul-roads.js`, written by `tools/haul-places.mjs`. The page: `haul.js` (play), `haul-view.js` (cameras), `haul-yard.js` and `haul-art.js` (looks), `haul-app.js` (the app *Veod*), `haul-lines.js` (words), `haul-sound.js`. The server: `server/haul.mjs`, `server/msg/haul.mjs`.

* **A haul** goes `hook → hoses → legs → lamps → road → dock`; `over` when it lies on its side, until the crane. The server keeps the step, the load's state, the metres and the clock in the graffiti database (`haul_driver`), so a closed page finds lorry and trailer where they stood. The clock runs only at the wheel or beside the trailer. Three minutes after its driver has left the city the lorry and trailer go out of everybody's way; they stand there again when the driver is back.
* **The trailer** follows its pin (`roll`): kinematic, folds at 1.22 rad. Backwards `helm` turns the steering wheel into "which way shall the tail go", which is what makes it learnable; the driver's aids (settings) say how much. The page moves it and tells the others the bend, the lean and the side in `p.rig`; `G.tug` is how `rides.js` and `ferry.js` meet it.
* **Weight.** `p.burden` (kg behind the lorry) makes `motion.js` take `loaded(kg)`: slower away, longer to stop. `sway` leans the trailer out of a bend and turns it over past the load's `tip`; milk swings and pushes, cattle and glass mind bends, brakes or knocks.
* **Pay** is the server's (`payFor`): by hand, by the way, by the metres driven, times the load's rate, its state and the time; a clean docking adds a little. The skip (K) passes over the open road but not its pay for metres driven. A leap ends the haul without pay. Caps: `haul` in `earn-rules.js`.
* **A new place:** an entry in `places` (a point at the edge of a street, `out` towards the street, 38 × 62 m free behind it). `node tools/haul-yards.mjs` looks for room, `node tools/haul-places.mjs` makes the ways again and `--check --url URL` drives a lorry with a trailer along all of them through the built tiles (some hours; `--part i/n`, `--only a-b`, and `--near x,z,metres` for one town). Where it gets stuck, add the street to `tight` in `tools/haul-ways.mjs`.
* **A new load:** `loads` in `haul-rules.js`, a body in `haul-art.js`, words in `haul-lines.js`.
* **Tests.** `tests/haul.test.mjs`, `tests/haul-server.test.mjs`; `node dev/haul-check.mjs --only keys,phone,pad,over,hop,two,ferry` plays it with real input (`dev/haul-pilot.mjs` steers). A `DEBUG=1` server takes `{vedu: {test: {step, on, since, harm, n, hop}}}`.

### The career (B2115)

Rules: `public/haul-career-rules.js`; the rest is in the files above, and the bar of lamps in `haul-bar.js`.

* **Experience** comes from every haul that arrives (`learn`): more for a long way, a whole load, in time, parked cleanly. It opens the `kinds` of load one after another: ordinary, chilled, liquid, dangerous, oversize. The app's page *Karjäär* says what is open and what comes next. Who drove before B2115 starts with what their hauls were worth (`before`).
* **What a kind asks for** stands on the load itself: `most` km/h (the time above it is counted from the driver's snapshots and costs pay), `shy` (no tunnels: the page says so after 80 m under a roof), `wide` (stands out over the edge, so there is less room).
* **A lorry of one's own** is a row in the store of players' own cars (`server/autod.mjs` `keepLorry`, type `Rig`) that no garage or street touches; its fuel, wear, extras and loan are in the driver's row (`haul_driver`). While it is the one in use, the haulage lorry of that player wears its paint, the pay is higher (`earns`) and fuel and service are the player's. The firm's lorry is always there.
* **The loan** counts only days on which the player is in the game. A part is due every `every` days, is taken from the purse, then from the pay of the next haul; two missed in a row and the lorry goes back, nothing is owed, and a new loan is there after `patience` more experience.
* **Every sum is the server's:** `deal()` in `server/haul.mjs` gives the price, `server/msg/haul.mjs` moves the money (`haul-cost` in `economy.mjs`). `node dev/haul-career-sim.mjs` plays months of a good, a greedy, an idle and a player who does not pay.
* **Scoreboards** `rekka-km` and `rekka-terve` (hauls in a row with a whole load).
* A `DEBUG=1` server also takes `{vedu: {test: {exp, own, use, days, day}}}`; `node dev/haul-career-check.mjs --shots dir` looks at the pages, the loads, the cab and the garage.

### Life on the road (B2116)

* **Files.** Rules `public/haul-life-rules.js` (pure), words `haul-life-lines.js`, the page `haul-life.js`, what stands by the road `haul-life-art.js`, the road ahead `haul-ahead.js` (pure), rest stops `haul-stops.js`, the elephant `haul-guest.js`; server `server/haul-life.mjs`, called by `server/haul.mjs`. The app's page *Teel* in `haul-app.js`.
* **What happens on the way** is planned by the server when the lamps are checked: at most two `events` a haul, none on the first one, none that came on the haul before (`had` in the driver's row). It opens by metres driven, never within 750 m of the yard ahead; the quay's one at the harbour, the thief's after a nap or a meal. The page puts it on the road ahead, or beside the cab where it finds no road, and answers `{vedu: {life: {id, way}}}`; −1 is driving on past it. Every one has a way out that costs no money and no load (tested). A new one is a row in `events` and one in `words`.
* **Tired** (0–100, the driver's row) grows by the metre and by the skip, goes by itself away from the wheel. From 45 on a yawn and a darker edge, a plain layer over the picture; nothing else ever comes of it.
* **Rest stops** are petrol stations of the map with a shop; `tests/haul-life.test.mjs` holds each to `server/fuel.json`. The cafés and their people are invented.
* **Special orders** (`special` in `haul-rules.js`) are on one list in three from 600 experience; `to` keeps the elephant for the yards by Tallinn, `escort` sends a car ahead of the lorry. That car is only on the driver's own page.
* **A column** (`{vedu: {join: row}}`): up to six with the same order out of the same yard, `col` on each haul. Bays are given by turns; whoever skips waits until the last one has driven off. 3 % more pay for every other one who drove 900 m of it. `col` on the players' rows carries the voices from cab to cab (`voicechat-rules.js` `apart`); `{vedu: {cb: i}}` sends one of the ready calls.
* `node dev/haul-career-check.mjs --only life,stops,eri,column,roadphone,roadpad` plays all of it; `column` with five made-up drivers (`dev/haul-mates.mjs`).

## A lorry from its cab (B2114)

First person (`,`) in a Truck, Rig, Timber or BinLorry one drives shows the inside of the cab. The traffic's lorries know nothing of it, and it is made in small steps when somebody first sits at a lorry's wheel.

* **Files.** `cab-rules.js` (pure: eyes, gears, retarder, indicators, needles, when a mirror is drawn), `cab.js` (state, keys, camera, joints, light), `cab-shape.js` and `cab-art.js` (the mesh, plain code, no Blender file), `cab-paint.js` (the three materials and the dash's picture), `cab-mirror.js`, `cab-sound.js`, `cab-radio-rules.js` and `cab-radio.js`, `wheel-device-rules.js` and `wheel-device.js`. Tests: `tests/cab.test.mjs`, `tests/cab-parts.test.mjs`.
* **Draws.** The cab is one mesh whose moving parts are 18 matrices (`JOINTS`), the dash and both mirrors are a second draw, the drops on the windscreen a third while it is wet. The cab stands in its own axes: `toEye` is worked out in doubles, so nothing trembles far from the middle of the map. A new thing in the cab goes into `cabShape()`, on an old joint if it does not move by itself.
* **One's own lorry** is on layer 1 while one looks out of it: not in the picture, but in the sun's maps and in the mirrors. It stays `visible`, because the TAA, the lamps and the blur ask for it.
* **Light.** The cab asks no lamp and no map: the sky by how much of it each corner sees (worked out when it is made), the sun through where the panes are, `glow` in the dark. Under a roof (a tunnel) the sky goes.
* **The mirrors** are a scene of their own that borrows the lights, the largest near things of the tiles, the trailer, one's own lorry and six cars. It is drawn after the city, at most one side a picture and each some twelve times a second (`MIRROR` in the rules), into a picture of the same kind as the city's (`beside()` in `bloom.js`), so that the city's own programs serve. `scene.beside` lets the renderer leave out what has no program yet. Off on the lowest graphics, under WebGL and out of the cab: then the glass shows plain sky.
* **Driving.** `p.byHand` (the gear chosen) and `p.retard` (0 to 3) are read by `motion.js`; both are absent at any other wheel. The cruise control changes the gears by itself. Stalling costs a jerk and a gear. The indicators light the lorry's own lamps and the trailer's.
* **A steering wheel on the table** drives anything one drives. The player shows once which axis is what (settings, tab *Pult*); kept in the browser as `wheelDevice`.
