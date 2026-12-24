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
| Schoolchildren, the child on the sledge, children at street events, Geiro | never (minors) | yes | |
| Motorcade guards | yes, stay down, shoot back | yes | both down is a won fight |
| Helmi, Malle, Härra Arvo, Ema Kertu | yes | yes | the help pauses, ask again |
| Those who ask for a favour (B1795: Mirjam, Taavet, Õie, Riho, Kaspar, Ilze, Meeli, Uno, Albert, Linda, Sulev, Aime) and the builder, the queue, the seller and the three by the gate | yes | yes | the favour ends without a cost, others may ask later |
| The old anglers Tiigi-Jaan, Kai-Kustas and Emajõe Eevald (B1943) | yes | their own word on what bites now, in `fish-rules.js` | no advice until they are up |
| Kaarel, Andrus, Liis and the band | yes | yes | a match of viis miinust ends |
| Jasper, Kapajev, Kadri, Treener Välk, Vana Villem, smugglers, Enn, mayors, ticket clerk, cashier | yes | yes | no trade; Kapajev's work stops |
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

## The same person on every page

`public/shared-people.js` (B1922) shares somebody between the players near them. Work out who stands where from a key: `keysHere(kind,metres)` gives the squares about, `seedOf(key)` the dice, `tileAt(x,z)` the tile once it is built from everything it has. Use only what every page has alike: the streets, the houses, the clock. Then:

* `take(key,at,{ok,no,where})` asks for them; `busy(key)` is the id of another player who has them, `mine(key)` whether this one does. `letGo` frees them, `finish` ends them; pay only when the note says `gone`.
* `hit:hitBy(key,actor)` in the options of `folk()` tells a fall to the others, and `lay(key,actor)` each frame puts them down on this page after somebody else's hit.
* `report(key,at,[what,…])` tells anything else. What a kind may tell, and how many numbers go with it, is in `kinds` of `public/shared-people-rules.js`; the server refuses the rest.

Two modules share the squares of the kind `c`: `care.js` and `favours.js` (B1795). `favourOf(key)` says which of them the person of a square belongs to; `helps` in `public/street-room.js` keeps a player to one helping at a time. To add a favour: its entry in `kinds` and `plans` of `public/favours-rules.js` (who, when, the steps the server checks, the pay), its things in `scenes` and its play in `plays` of `public/favours-play.js`, its clothes in `public/care-art.js`, and a way to play it in `dev/favours-check.mjs`.
