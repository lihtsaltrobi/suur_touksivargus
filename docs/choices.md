# What the player is asked, and where

Since B1967 a question is not a card over the whole game but something that happens in the world. This is the list of every
place that asks through `ui.choose` (120 calls when it was drawn up), of what kind it is, and of what is done.
Whoever adds a question adds it here; `tests/question.test.mjs` fails when a module is missing.

## The three kinds

- **a, an answer to a person.** The words stand in a bubble over the speaker, the answers in a small list low on the screen,
  nothing is covered or blurred, one may walk and look round (`public/question.js`). 65 calls.
- **b, a thing one takes, points at or presses.** The thing itself stands there with its name over it
  (`public/laid-out.js`). 33 calls.
- **c, a screen or a paper**, because it is one: a form, a map, a letter, a timetable, the computer. It stays the card. 22 calls.

The column *Now*: **done**; **at hand**: a thing or a board that is not drawn as one yet, but whose answers already stand
low on the screen without the blur (`{here:true}`); **stays**: a card on purpose; **left**: still the card; **B1968**: doors and
lifts, the kind of thing B1968 did at the office. Since B1972 64 of a and 9 of b are done; at hand are 1 of a, 22 of b and 4 of c; 18 of c stay; 1 of c is left; 1 of b is a door (flat 62), left.

How often a usual player meets each is judged from where it lies (the office, the streets around it, the shops), not measured.

## How to ask

`ui.choose(title,text,[[label,run,disabled],…],how)` as ever; it returns the buttons.

- Nothing more is needed when the speaker is a figure in the list of people (`folk.js`) within 8 m whose name stands in the
  title before the first ` · `.
- `how.who`: the speaker otherwise: a figure, a place `{x,y,z}` or a function that gives one of them. The speaker must be there and visible when the question opens: with a hidden figure the card comes.
- `how.tale`: the text is told about somebody, not said by them: it stands over the answers with the title, and there is no
  bubble. A text over 230 letters stands there too, but its speaker keeps a bubble with the name.
- `how.sudden`: it comes up by itself while the player's hands are busy. For 0.9 s no key answers it, and none is marked.
- `how.here`: nobody asks, it is about something at hand: the answers alone.
- `how.card`: always the card. The card also comes when the text is an element (a form, a table) or nobody is found.

While a bubble stands, the name and the last remark that float over the same head are not drawn. The bubble keeps out of the
corners with the money and the name of the game, the toast stands over the answers. Pay for the player is written `+€30`, a price
`€30`: only a price leaves the answers unmarked.

An answer with a price is never marked beforehand, so E, E buys nothing by itself: the first marks it, the second takes it.
`ui.modal` is true while a question stands, as it was with the card; `ui.still` is true only while a card holds the player.

## How to lay things out

Call `offer(key,prompt,list,head)` from the prompt hook or the room's tick for as long as the player stands by them. `list()`
gives `{id,name,line,at,off,costs,run}`; `at` is the thing's figure or a place. The one in front of the player, by a step or
by a turn, is meant, and E takes it; what `costs` asks once more. A finger taps the name: once to mean it, again to take it.
Names that would lie over each other stand in up to three rows (two on a low screen) with a stem to their thing; only what has
no room even so is a dot. On a phone (B1983) a finger may also be put on the thing itself or its dot, which means it, or slide
along the counter: each thing under it is meant in turn and its neighbours show their names; the view does not turn meanwhile.
Above the goods stands the seller, who is reached by a tap on the name. Goods on a counter: `counter-goods.js` `lay()` and `shops.js`
`onCounter()`; where they stand in a shop of the map is `wareRow()` in `shop-room-rules.js`.

## Played through

`dev/talks-check.mjs` puts the player before each speaker, presses E, takes a picture, answers by key and looks whether the
bubble is over the right head, whole and over nothing else, and whether anything is left open. `dev/choices-check.mjs` has the
standup, the counters, a car and a boat, touch, two players and a made-up gamepad.

`dev/talks-check.mjs --branches` (B1983) opens each conversation again and again until every answer has been given once, prints
what each round changed (money, things, the scene's own state) and fails when the money is not what the answers said or something
stays open. A question asked by chance out of many (the club, the schoolmaster, the man in the pine) is not gone through whole:
the last line of each names the answers that were not given. On a phone six or more answers stand in two columns, in smaller type.

## Why the rest is at hand

22 calls of kind b answer low on the screen without a thing to look at:

- **On the move or in the hand**: the ringing phone of a favour, the tickets of a bus, tram or train, a seat in a full
  carriage. The place moves, or the thing is a paper in the hand.
- **Actions, not goods**: the garden bed, the farm bed and post, the loom, the bag and the grave of `kilekott`, the glider
  course, the park run. One chooses what to do with one thing, and laying tools beside each bed is new furniture.
- **Not yet drawn**: the boats of every quay, the candles, the band's board, the presents, the list on the office fridge,
  one's own farm stall (what is not put out yet has no place on it).

## Met by nearly everybody

| Module | Calls | Where, and what one chooses | Kind | Now | Why |
|---|---|---|---|---|---|
| `shops` | 1 | a shop's counter: goods, a present, a talk | b | done | the goods stand on the counter: in the shops with a room of their own and in houses, on the shelf of the kiosks in the street and at the museum (B1972), and in the shops of the map that sell something. A shop of the map with nothing to take from it (clothes, books, flowers) keeps the list at hand: presents and the talk |
| `record` | 1 | the hearing over a video call: own up, deny, a lawyer | c | stays: a screen, told as one (B2124) |  |
| `broker-talk` | 1 | the broker, at the desk and while a home is shown: wishes, money, a home, its price | a | done | the broker answers where they stand (B2072) |
| `business-people` | 5 | those who work in one's own business, at the hall or by a scooter in the street: a good word, a day off, a bonus; and whoever turned up there | a | done | a person answers (B2087) |
| `rent-room` | 6 | a home one lets: those who would live there, the tenant and what they want, the bucket for the repairs | a | done | a person or the bucket asks (B2089) |
| `plugins/kohvik/life` | 3 | a player's café: a regular, a customer at the counter | a | done | a person answers (B2088) |
| `venue-people` | 7 | café and bar: the staff, whoever turned up, what one buys, whose place one looks at | a | done | a person answers; the list of places stands on the board by the door (B2088, B2213) |
| `plugins/nurk/life` | 4 | a player's bar: whoever performs, whoever turned up, how the evening is opened, how loud it is | a | done | a person answers; the stage and the sound desk are at hand (B2213) |
| `plugins/velg/life` | 7 | a player's car workshop: a customer with a car, what is wrong with it, the same sound again | a | done | a person answers; the places of a car lie before one (`laid-out.js`), the names it could be are read on a card (B2232) |
| `repair-street` | 1 | a player's car workshop: one's own dented car before the gate | a | done | the price is seen before it is paid, at the wheel (B2232) |
| `plugins/kasiino/life` | 8 | the casino: the staff and the guests' words, the drinks at the round bar, what opens soon, the porter of the VIP lift and whom one takes along (B2234) | a | done | a person answers; at a shut door the words are read there (B2084) |
| `plugins/laevatehas/life` | 4 | the welders in one's own submarine yard: a good word, a day off, a bonus; and whoever turned up in the hall | a | done | a person answers (B2091) |
| `staff` | 1 | the clerk of a shop or place: small talk | a | done | a person answers, the one whose desk it is (B2134: `dev/desks-check.mjs` stands at each) |
| `office` | 1 | the office door: which floor | b | done | gone since B1968: one walks in and takes the lift |
| `prompts` | 1 | a door that leads to several places | b | done | gone since B1969: name plates beside the door, E at the one looked at (`door-plates.js`) |
| `care` | 1 | a passer-by in need: help or not | a | done | a person asks |
| `favours` | 1 | a passer-by's favour: take it or not | a | done | a person asks |
| `favours-play` | 2 | the favour's own questions on the way | a | done | the giver or the person found speaks |
| `favours-play` | 1 | the ringing phone in the hand: what to say | b | at hand | the phone is in the hand, not a face |
| `rap` | 2 | the rap battle: whose side one's hands are on; the answer to a rapper, four a round | a | done | the host and the rapper ask (B1654); by the clock, the city goes on |
| `standup` | 1 | the morning standup: what one says | a | done | Tabeli-Tiiu asks (B1972); the ring is seen all the while |
| `rooms` | 1 | flat 62: own flat or a visit | b | B1968 | the door plates beside the door |
| `busride` | 2 | a ticket on the Vikerrong, a tram or a bus | b | at hand | the validator by the door could be touched |
| `rides` | 1 | the class of a train ticket | b | at hand | two buttons of the ticket machine |
| `mall` | 1 | the lift's floor | b | done | gone since B1969: buttons in the lift |
| `mall` | 1 | the plan of the floors on the board: only to read | c | stays | a text with one button |
| `desk` | 6 | the computer at the office desk | c | stays | a screen (and B1908's file) |

## Met now and then

| Module | Calls | Where, and what one chooses | Kind | Now | Why |
|---|---|---|---|---|---|
| `crew-hideout` | 1 | the gang's table: which job | b | done | the jobs lie on the table: a crate, a sofa on a car, signs |
| `turg` | 1 | police, a robber or a rival on the way with smuggled goods (B2324) | a | at hand | comes up by itself after the car has stopped, so no key is marked |
| `shady` | 1 | the shady man who comes up | a | done | a person asks; came up by himself, so no key is marked |
| `jasper` | 3 | Jasper: what he wants, where rarities are | a | done | a person |
| `enn` | 2 | Pudeli-Enn and his bottles | a | done | a person |
| `hangar` | 1 | Needi-Arvo in the airport's hangar: another line or enough | a | done | a person |
| `kapajev` | 1 | Kapajev: how his trade goes | a | done | a person |
| `boats` | 1 | the quay: which boat | b | at hand | the boats lie there; at the Linnahall one already gets into the one beside; the other quays would need all three moored |
| `flight` | 1 | the plane tickets | a | done | the clerk names the flights; every answer costs, so none is marked |
| `trainride` | 2 | a full carriage: how to get a seat | b | at hand | one would point at the seat |
| `errand` | 1 | the office fridge: take the list, hand over | b | at hand | the list on the fridge door |
| `errand` | 1 | the till of the Toidupood | a | done | the cashier asks for the money |
| `codriver` | 3 | Kaardi-Heldur the navigator | a | done | a person |
| `plate-hunt` | 1 | in each town one who collects number plates too: to begin, or whether they have seen the next number | a | done | a person asks (B2223) |
| `hike` | 1 | a board by a hiking trail: what it says, and a way to the book of birds or animals (B2321) | a | done | a board |
| `hiiu-work` | 1 | a board at a place of Hiiumaa: what it says (B2378) | a | done | a board |
| `gangs` | 1 | between two gangs of lads | a | done | a lad asks; came by itself |
| `tookassa` | 5 | the Töötukassa adviser | a | done | a person at a counter |
| `tv` | 2 | the reporter's questions | a | done | a person |
| `canvass` | 1 | party people and fund sellers | a | done | a person |
| `cider` | 4 | the colleague's home cider | a | done | a person |
| `idavirumaa` | 1 | the works bus: which stop | c | at hand | a timetable |
| `busstation-hall` | 1 | the coach station: departures | c | at hand | a timetable, on a machine or at the till |
| `busstation-hall` | 1 | the coach station's kiosk | b | done | the goods stand on the kiosk's counter and on the café's (B1972) |
| `gifts` | 1 | which Christmas present | b | at hand | presents on the counter |
| `gifts` | 1 | who gets it | c | at hand | a list of contacts |
| `market` | 1 | the Christmas market: pay or snatch | a | done | the seller stands behind the goods |

## Met by who goes there

| Module | Calls | Where, and what one chooses | Kind | Now | Why |
|---|---|---|---|---|---|
| `farm-trade` | 1 | another's farm stall: what to buy | b | done | the heaps on the counter |
| `farm-trade` | 1 | one's own farm stall: put out, take back | b | at hand | the same heaps; needs room for what is not out yet |
| `farm-trade` | 1 | the price list of Balti Jaama Turg | c | left | a price board with a table of nine rows |
| `farm-animals` | 1 | Loomaturg: which animal | b | done | the animals stand on the counter in small |
| `farm` | 1 | what to sow | b | at hand | sacks of seed beside the bed |
| `farm` | 2 | one's own post: what the plot offers, giving it up | b | at hand | a post with signs |
| `farm-events` | 1 | the PÕRIA application | c | stays | a form |
| `garden` | 1 | the seedling stand | b | done | the pots stand on it |
| `garden` | 2 | a bed: plant, water, fertilise, dig out | b | at hand | can, bag and spade beside the bed |
| `cotton` | 1 | the loom | b | at hand | the loom itself could be worked |
| `thief` | 1 | the pickpocket caught | a | done | the thief stands there; it is told, not said |
| `motorcade` | 1 | the motorcade's guards | a | done | a guard asks; it is told |
| `maestro` | 1 | the maestro on a pole | a | done | he waits for an answer; it is told |
| `club-girls` | 5 | girls and the boyfriend in a club | a | done | persons |
| `secret` | 3 | Vana Villem and Keldri-Kaarel | a | done | persons |
| `smuggle` | 1 | Tamsalu: goods, quotes and dealers | a | done | dealers speak above their heads; the quote is a table and stays a card |
| `deals` | 8 | the owners and the people of the bank's deals | a | done | persons (B2317) |
| `horse-thief` | 1 | Vello, Heino and the police | a | done | persons; the creaking gate is at hand |
| `turniir` | 4 | the herald before the Viru Gate: whom to fight, or why not now | a | done | person |
| `vargamae` | 1 | Andres, Pearu and the parish court | a | done | persons; the court's long story stays a card |
| `vabaohu` | 1 | the open-air museum's people and till | a | done | persons |
| `island-work` | 1 | the people of the islands ask for help | a | done | persons |
| `lumi` | 4 | the janitor hands out a shovel, says what is left, takes it back; says once that one may found a firm (B2106) | a | done | persons |
| `plough-street` | 7 | the clearing firm: a customer offers a contract or says what is wrong, one of the staff in the yard, whoever has turned up | a | done | persons (B2106) |
| `night-plough` | 5 | the foreman of the plough's night round: hands out the tractor, says why there is no work now, what is left; whether to leave a street half done (B2280) | a | done | a person |
| `waste` | 6 | Ülo Kolk hands out a round, says how it goes, takes it back, asks again over the radio; what to do with an odd find | a, b | done | a person; the find and giving up are at hand |
| `waste-stations` | 3 | the attendant of a waste station: a trailer to sort, where rubbish lies in the woods, how it goes, giving up | a | done | persons (B2323) |
| `waste-firm` | 1 | Ülo Kolk hears that one founds a firm of one's own | a | done | at hand (B2108) |
| `waste-story` | 2 | the phone rings for the next part of the waste firm's story; what the caller says | c | done | at hand, the call comes by itself (B2109) |
| `waste-family` | 1 | inspector Sääsk is at the door of the waste firm (the phone is tapped, the yard is to be searched, a raid): what one does about it | c | done | at hand, it comes by itself; the same answers wait in the firm's page (B2110) |
| `waste-clean` | 2 | somebody at the door of the waste firm on its honest road (tyres let down, a rumour, the city's inspector), and Virve's last word on both roads; a warned answer is asked once more | c | done | at hand, it comes by itself; the same answers wait in the firm's page (B2111) |
| `waste-plant` | 1 | the desk of the sorting plant: start the belt, and what the heat is sold for | b | done | at hand (B2111) |
| `waste-story-street` | 2 | somebody of that story at their own place: what they remember, one thing more | a | done | persons (B2109) |
| `waste-firm-street` | 9 | the waste firm: a customer offers a contract, has a lower bid or says thanks, Kolk beside them, one of the staff, whoever has turned up; the board by the gate | a, b | done | persons; the board is at hand (B2108) |
| `haul-firm-yard` | 2 | the garage of a haulage firm: a driver who waits, whoever has turned up | a, b | done | persons (B2115) |
| `haul-life` | 3 | on a long haul: what happens on the way and what one does about it; the driver at a rest stop, his advice | a, b | done | persons; the tree, the moose and the tyre are at hand (B2116) |
| `haul` | 1 | the dispatcher at Muuga shows the offers of the long hauls | a | done | persons (B2113) |
| `beasts` | 1 | what a print in the snow tells | a | done | at hand |
| `nature-book` | 1 | that there is a book of birds, beasts or fish | a | done | a question |
| `nature-room` | 1 | the bird society's microscope | a | done | a person |
| `nature-desk` | 1 | who sells a book of nature-rules.js: the book, a hint, a prize (the bird society, the kiosk at the zoo, B2105: the maritime museum) | a | done | persons |
| `zoo` | 14 | the zoo's till, the inspector, the keeper with the lost bucket; swapping the bucket for food at an enclosure | a | done | persons, or the thing |
| `fish-room` | 1 | the museum's boat and buoys; Arvo Periskoop, who sells the book of wrecks (B2212) | a, b | done | a person, or the thing |
| `vabaohu-school` | 2 | the schoolmaster's questions | a | done | a person |
| `vabaohu-plan` | 2 | the museum's plan | c | stays | a map |
| `laulasmaa` | 3 | the man in the pine | a | done | a person |
| `kaarealune` | 2 | Geiro under the arch | a | done | a person |
| `kilekott` | 2 | the people with plastic bags | a | done | persons |
| `kilekott` | 2 | the bag found, the grave | b | at hand | a thing at one's feet |
| `anne-beach` | 1 | the people on Anne beach | a | done | persons |
| `piro` | 2 | a drinker's bottle | a | done | a person |
| `varbola-court` | 2 | Varbola: Kaarel and Andrus | a | done | persons |
| `zurr` | 2 | Ülo, Hilve, Kalju, Aino, Zurr and the two officials (B1781); what may take the dish's place lies on a bench | a, b | done | persons, things |
| `vosu` | 2 | the band at Võsu, the rematch | a | done | persons |
| `powers` | 1 | the coach's powder | a | done | a person sells; a price, so none is marked |
| `mission` | 1 | a mission's choice, each of the party votes | b | at hand | the party talks among itself; the answers alone |
| `mission-tricks-ui` | 1 | what to say to somebody in a mission (neighbours, the brothers, Helve, Liis) | a | done | the words stand over the speaker, the answers low on the screen; one player answers for the party (B2014) |
| `mission-isle-art` | 1 | does one believe what the islander in the back of the truck says | a | done | two answers low on the screen while one drives, the words as a subtitle; gone when the place is passed (B2394) |
| `mission-mask-art` | 1 | was the masked guest one stands before at the wreck: blame, or not yet | a | done | two answers low on the screen, the guest in view; gone when one leaves the table (B2394) |
| `health-point` | 1 | the first-aid point: ask for aid | a | at hand | a team without one face; the answers alone |
| `kevadtuli` | 1 | the bonfire's board | c | at hand | a notice board |
| `glider-course` | 1 | the paraglider: course or free flight | b | at hand | two gliders laid out |
| `run` | 1 | the park run: join | b | at hand | the start line itself |
| `cemetery` | 1 | the memorial: whose candle | b | at hand | candles on a ledge |
| `plugins/band` | 1 | the band's name | b | at hand | a board on the wall of the rehearsal room |
| `pets` | – | the shelter's form | – | a window of the shared parts (B2361) | a form |
| `employ` | 1 | the job notice at the office | c | stays | a notice, and the office front is B1908's |
| `kutse` | 2 | the invitation to the camp | c | stays | a letter |
| `leave` | 2 | leaving the game | c | stays | not of the world |
| `gamepad` | 1 | B on a controller would end a favour, a job or a run: go on or give up | b | at hand | the thumb slips; the keyboard's X ends it at once |
| `skoorike` | 1 | the web page of scores | c | stays | a web page |

## Asked without ui.choose

| Where | What | Kind | Now |
|---|---|---|---|
| `hud.js` ui.mayor | the mayor of a town | a | done, through `ui.choose` |
| `plugins/salong/life.js` | the car salon's seller | a | done, through `ui.choose`; the cars, paints and tyres stand in the hall |
| `sale-yard` | the sellers of the helicopter yard and the boat quay | a | done, through `ui.choose`; the helicopters, boats and paints stand there |
| `hud.js` ui.arms | the arms shop | b | left: guns on the wall and the counter, with their prices |
| `hud.js` ui.train | the station: which train | c | stays: a timetable |
| `hud.js` ui.barber | the barber: hair and colour | c | stays: a mirror, the figure is seen beside it |
| `hud.js` ui.school | the school's course and exam | c | stays: a paper |
| `hud.js` ui.purchase | flat 62 for sale | c | stays: a contract |

## Rows of their own

In the order of how often they are met: a ticket on the validator and the ticket machine; the arms shop; the boats at every
quay; the garden bed and the farm bed with tools and sacks beside them; the presents; one's own farm stall; the loom.
