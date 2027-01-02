# People on the street

A module that draws a person outdoors hands the figure to `folk()` (`public/folk.js`) where it makes it:

```js
const man=group(outside,x,y,z),body=figure(man,3,look)
folk(man,{name:'Jasper',model:body,role:true})
```

A shot, a blow, a vehicle or a blast then puts them on the ground, they get up after 25 seconds, and E beside them gets a line. `role:true` tells the player that somebody they may need lies there. A module that gives work asks `isDown(man)` before it offers any, and ends or pauses what is under way in `onDown`. `knockDown(man,{how,way,since})` does the same without a blow of this player's, for a fall the server tells about. The other options are described at the top of the file.

`tests/folk.test.mjs` counts the figures of each module and fails for one that is neither handed over nor on its list of exceptions.

| Who | Shot, struck, run over | Spoken to | While they lie there |
| --- | --- | --- | --- |
| Passers-by, officers | their own system | yes / – | |
| Who was pulled out of a car and who rode in it (B2426) | yes; the one who fights back goes down at the third blow | yes, about the car | their story stops, up again they run |
| Schoolchildren, the child on the sledge, children at street events, Geiro | never (minors) | yes | |
| Motorcade guards | yes, stay down, shoot back | yes | both down is a won fight |
| Those who need help at a place (B2258: to cross a road, the way home, bags, a cat) | yes | yes | the help pauses, ask again |
| Those who ask for a favour (B1795) and the builder, the queue, the seller and the three by the gate | yes | yes | the favour ends without a cost, others may ask later |
| The old anglers Tiigi-Jaan, Kai-Kustas and Emajõe Eevald (B1943), and one at each of the nine waters of B2105 | yes | their own word on what bites now, in `fish-rules.js` | no advice until they are up |
| Kaarel, Andrus, Liis and the band | yes | yes | a match of viis miinust ends |
| Jasper, Kapajev, Kadri, Treener Välk, Vana Villem, smugglers, Enn, mayors, ticket clerk, cashier | yes | yes | no trade; Kapajev's work stops |
| Needi-Arvo, the mechanic in the airport's hangar (B2278) | yes | yes, on the planes there and the next one | no talk until he is up |
| Hitchhiker, gift courier, Inkasso-Ilmar | yes | yes | they wait |
| Food couriers | yes, with the bicycle | yes | the order comes later |
| Gang lads | yes | yes | out of the fight, the others start it |
| TV crew, canvassers | yes | yes | no interview, no dodge counted |
| Alumni, prompters, tourists, shoppers, passengers, visitors, dancers, trail folk, Finns, sunbathers, street events, buskers, stadium band and stewards, drivers after a crash, the officer after a ram, KHB | yes | yes | |
| The people of the spring bonfire Kevadtuli: dancers, Tule-Tiiu, Lõõtsa-Lembit, Vorsti-Volli | yes | yes (not the player of the accordion) | the ring goes on, the music stops, no sausages; up again they hurry back to their place |
| The residents (B1177: Maret, Kalju, Leida, Endel, Riina, Juhan, Hilja, Aino, Volli) | yes | yes, a line for the time of day | up again they go to where their plan has them now; Oskar is a child and never hit |
| The couple on Tartu's Kaarsild: Joosep and Hanna (B1784) | yes | yes, shyly | the other one stays and asks after them |
| Players in a room, staff, diners, club, bus station hall, minigames | no (room rules) | their own | |
| The stadium crowd | no: one instanced mesh, up in the stands | no | |
| Kaardi-Heldur with his map: at his two places, by the road when he comes back, walking off (B1953) | yes | his own lines in `codriver.js` | in the car's seat he is no target |
| Ice cream seller in Pärnu | no: closed in behind a dark window | the kiosk | |
| Conductor and passengers in the player's train | no: weapons do not work aboard | their own | |

## Who sits in a car

`public/car-people-rules.js` (B2426) makes the people of a vehicle from its id: `peopleOf(car)` gives their seats and numbers, `personOf(n)` the figure, `glassOf(car)` what the
glass shows (`seatPeople` of `public/car-shine.js`), `temper(id,who)` how they take it. Whoever draws somebody out of a vehicle asks it, and takes them from behind the glass in the
same step: there is never a second driver. When a car is taken, `public/carjack-rules.js` has the times, the ways and what they do afterwards, `public/carjack.js` plays it from the
record `jack:<id>` in the city's state, and `tests/carjack-play.test.mjs` counts the people of the car at every step.

**A bus of a line** (B2443) has its own people: `public/bus-take-rules.js` makes its driver (`driverOf(id)`) and four to ten riders (`riders(id)`) from the id of the departure, with their moods, doors and times.
`public/bus-take.js` plays it from the record `bus:<line:departure>`; from the doorway on, `walkOff()` of `public/carjack.js` has them. One rider stays in the seat and gets out at the next halt (the word `busout`).
Once taken, the record keeps the departure off the timetable for everybody until its trip is over (`goners()` of `public/transit-late.js`), and the stop's board says "jääb ära". `tests/bus-take-play.test.mjs` counts the people.

## The same person on every page

`public/shared-people.js` (B1922) shares somebody between the players near them. Work out who stands where from a key: `keysHere(kind,metres)` gives the squares about, `seedOf(key)` the dice, `tileAt(x,z)` the tile once it is built from everything it has. Use only what every page has alike: the streets, the houses, the clock. Then:

* `take(key,at,{ok,no,where})` asks for them; `busy(key)` is the id of another player who has them, `mine(key)` whether this one does. `letGo` frees them, `finish` ends them; pay only when the note says `gone`.
* `hit:hitBy(key,actor)` in the options of `folk()` tells a fall to the others, and `lay(key,actor)` each frame puts them down on this page after somebody else's hit.
* `report(key,at,[what,…])` tells anything else. What a kind may tell, and how many numbers go with it, is in `kinds` of `public/shared-people-rules.js`; the server refuses the rest.

## Those who ask for help

They stand at fixed places (B2258), never by a stop, a platform or a station and never two in sight of each other:

* `public/helper-places.js`: the places, each with what is there and what may be asked for. Made by `tools/place-helpers.mjs`, which tells at its top how to make them anew; do not write it by hand.
* `public/helper-rules.js`: the distances, which troubles go with which kind of place, when somebody comes and goes (`shiftOf`: one in the morning and one in the evening of the city's clock, for eight of its hours) and who it is (`personAt`).
* `public/helper-folk.js`: the names with their genitive and partitive, the clothes, and for each trouble a woman's and a man's way of telling it. Every line belongs to one voice; the lists for the recordings are made from here.
* In `public/shared-people.js` the kind `c` is a place, not a square. A page shows somebody new only when the player comes to the place, or when it is far behind their back: nobody turns up beside a player who waits.

Two modules draw them: `care.js` and `favours.js` (B1795). `troublesAt` gives the troubles of a place in the order of the day, and the first that fits the hour and the weather is asked for; `helps` in `public/street-room.js` keeps a player to one helping at a time. To add a favour: its entry in `kinds` and `plans` of `public/favours-rules.js` (when, the steps the server checks, the pay), its ways of asking in `helper-folk.js`, the themes it fits in `helper-rules.js` and the places in `helper-places.js`, its things in `scenes` and its play in `plays` of `public/favours-play.js`, its clothes in `public/care-art.js`, and a way to play it in `dev/favours-check.mjs`. `node dev/helpers-check.mjs --url …` waits ten minutes at stations and stops and sees that nobody comes.

## Talking companies

The people who stand and talk on the pavements are separate from the walkers: `public/chats.js` makes them near the player only. Who they are (pairs, a grandmother with a grandchild, teenagers, couriers …) is in `public/chats-company.js`; see "Who stands and talks" in the README.
