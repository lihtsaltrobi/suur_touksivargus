# The casino: what is built (B2084) and the concept (B2083)

**Chosen (29 December 2026):** the hall in style **A "Kuldne Tamm"**. Later a floor for VIPs in style **B "Süvameri"** (B2234), which opens to a player from a certain sum on: the lift closes on brass and walnut and opens on the bottom of the sea. Ground plan 1 and house 1 are what we recommended and build unless something else is asked for; plan 2 and houses 2 and 3 stay below as what was considered.

The rows that build it, in this order: B2084 (the rooms), B2070 (chips, the cashier, poker moves in), B2080 (roulette), B2081 (blackjack), B2082 (the machines and the wheel of fortune), B2234 (the VIP floor). The private room upstairs of plan 1 is where it goes, with the lift showing how much is still missing.

## What is built (B2084)

The plugin `kasiino`, "Kasiino Kuldne Tamm", at the corner of Kreutzwaldi and Gonsiori (`public/plugins/kasiino/`): foyer, great hall with galleries, poker room; a front on the house's ground floor. It is always open. The tables and machines say "Avame peagi" and take no money until their game adds itself. The private room and the VIP lift upstairs are shut doors behind a velvet rope (B2234), the staff's door is locked.

| File | What |
|---|---|
| `plan.js` | pure: sizes (`L`), where everything stands, floors, ceilings, what is solid on each floor, the lift's `house` |
| `places.js` | pure: the tables and machines for the games, see below |
| `folk-rules.js` | pure: the guests' rounds and ways, the staff's posts, the stage's hours |
| `front-rules.js`, `front.js` | the street side: walls, door, marker; panels, canopy, neon oak, forecourt |
| `room.js` | puts the rooms together in small steps: three zones (`fuajee`, `saal`, `pokker`) of a few meshes, the floor, the mirror, the doors, the wheel |
| `hall.js`, `foyer.js`, `poker.js` | the shapes of each room |
| `tamm.js` | the style: palette, lamps, floor, leaves, panels |
| `mold.js`, `sheet.js`, `pieces.js` | `Mold` (shapes in one mesh with the light in the corners' colours), the 2048 px sheet of pictures, tables, chairs, machines, bar; shared with the sample of style B |
| `people.js` | everybody one sees: dealers, barkeepers, guard, cashiers, guests, singer and pianist |
| `life.js` | building ahead, doors, the lift, prompts, drinks, sound, camera |
| `lines.js`, `music.js` | words and drinks; our own songs and the hum of the hall |

* **Made ahead.** Within 75 m of the door the rooms are built at 2 ms a picture, beyond 190 m they are let go. The hall's doors open when the hall stands. Only the zones one can see are drawn.
* **The same people for everybody.** 36 guests (9 on a phone) go their rounds by the shared clock; nothing is sent. Every guest has their own seats, so two never want one chair.
* **The stage** plays at 12, 16, 20 and 23 o'clock of the city's clock for 80 city minutes (2.5 real minutes).
* **The lift** is the shopping centres' (`mall-lift.js`, `server/lift.mjs`), id `kasiino`.
* **Phone:** half-size pictures, fewer sides, no mirror, 9 guests.

```sh
node dev/casino-look.mjs --url http://127.0.0.1:8252 [--speed] [--phone --size 390x844] [--renderer webgpu]   # the rooms from fixed places, measures
node dev/casino-look.mjs --url http://127.0.0.1:8252 --style meri                                              # the sample of the VIP floor
node dev/casino-check.mjs --url http://127.0.0.1:8252 [--part keys,two,phone,pad]                              # played with real keys
```

The sample of style B stays in `dev/casino/hall.js` and `dev/casino/meri.js` for B2234; it uses the game's `mold.js`, `pieces.js` and `sheet.js`.

Measured (RTX 3070, 1080 × 640, the whole frame until the card is through with it, median, 53 people):

| | WebGL | WebGPU | Phone size (390 × 844), WebGL | Draw calls | Triangles with the mirror |
|---|---|---|---|---|---|
| The street before the house | 11.2 ms | 12.9 ms | 9.9 ms | 160 | 881 000 |
| The broker's hall, to compare | 8.1 ms | 11.2 ms | 9.6 ms | 37 | 49 000 |
| The hall from the door | 11.6 ms | 6.7 ms | 6.8 ms | 89 | 387 000 |
| The hall from the gallery | 10.2 ms | 9.8 ms | 6.6 ms | 82 | 389 000 |
| Across the hall | 9.9 ms | 9.8 ms | 6.8 ms | 72 | 358 000 |

Two runs differ by some milliseconds. Draw calls and triangles are those of WebGL on the computer; the phone's hall has 41 and about 180 000.

Not measured: a real Xbox and a real phone.

### For the games (B2080, B2081, B2082, B2070)

`places.js` has the list `places`; `placeOf(id)` finds one.

| Field | What |
|---|---|
| `id` | `rulett-1`…`2`, `blackjack-1`…`4`, `pokker-1`…`3`, `automaat-1`…`28`, `onneratas-1` |
| `kind`, `name` | `rulett`, `blackjack`, `pokker`, `automaat`, `onneratas`; the name a player reads |
| `x, z, a, y` | the middle, the turn (one looks along −sin a, −cos a), the height of the cloth or the screen |
| `seats` | `[{x, z, a, low}]`; `low`: a machine's lower chair |
| `dealer` | where the dealer stands, `{x, z, a}`, or null |
| `camera` | `{from: [x, y, z], to: [x, y, z], fov}` for the game's own view |
| `chips` | the dealer's rack: `{x, y, z, w, d}`, `w` along the table, or null |
| `bets` | the middle of the cloth the players bet on, or null |
| `theme` | machines: 0 Tõuksiralli, 1 Kuldkilu, 2 Viimane tramm, 3 Laulupidu |

A game adds itself once, and from then on E at such a place starts it in place of the words "avame peagi":

```js
import {addGame} from './plugins/kasiino/places.js'
addGame('rulett',{label:'Mängi ruletti',start(place,seat){ /* place from the list, seat: number of the nearest seat */ }})
```

To mind: guests sit at the tables by the clock (`folk-rules.js` `guests`, `whereIs`), so a game has to free the seat it gives to a player (leave that guest out in `people.js`). The layouts, the wheel and the screens are parts of `sheet.js`; the chips and cards that lie on the tables now are part of the hall's mesh (`pieces.js`) and go when the real ones come. The wheel of fortune is a mesh of its own, `rooms().wheel`.

## Styles

Common to both: grown-ups only, with a guard at the door who checks; made-up names; players' texts in Estonian; machines TÕUKSIRALLI, KULDKILU, VIIMANE TRAMM and LAULUPIDU.

| | A "Kuldne Tamm" | B "Süvameri" |
|---|---|---|
| Idea | a grand hotel of the 1930s | the hall lies on the bottom of the Baltic |
| In the middle | an oak of brass, nine twisted strands growing out of the bar, gilded leaves and lit acorns (crown 16 m wide) | a tower of water 6.4 m high with a living shoal of sprats; 1000 silver ones swirl out of it under the ceiling |
| Walls | walnut boards in brass frames, bottle-green silk upstairs, arched mirrors | standing waves in deep blue, amber light behind the machines, round windows into the sea |
| Ceiling | walnut coffers round a green dome with golden ribs, a line of light | the sea's surface from below |
| Columns | green marble, capitals of oak leaves | lit water with rising bubbles, silver bases |
| Floor | cream marble, a star of green and walnut round the bar, dark red carpets with oak leaves | blue-black stone with rings of pearl, blue carpets with sprats; mirrors strongly |
| Lamps over the tables | cream shades on brass | clusters of glowing amber drops |
| Seats, cloth | dark red leather, green cloth | amber leather, blue cloth |
| Stage | dark red velvet, golden cords | a shell of mother-of-pearl |
| Dealers | white shirt, green waistcoat, golden bow | white shirt, navy waistcoat, amber bow |
| Metal, wood | `0xf0b54a`, `0x55311c` | `0xd5e2ea`, `0x0d2c4a`, amber `0xffa733` |

The hall is A, the VIP floor B.

## Ground plans

Metres; the street door is at the bottom of the drawing (`dev/casino-page.mjs`). Plan 1 is the one the samples show and the recommended one.

**Plan 1, one great hall** (48 × 52 m, two floors)

* Foyer 16 × 12: the wheel of fortune in the middle, the guard, cloakroom and toilets on the left (14 × 12), the cashier on the right (9 × 12) with windows to the foyer and to the hall.
* Hall 32 × 30, 9.4 m high (12 m in the middle). The round bar in the middle (counter r 3.15–3.95 m, 14 stools). Two roulette tables of 6 places, four of blackjack with 5, 14 machines along each side wall under the galleries (the sample has 12). The stage (9.8 m wide, .7 m high) opposite the door. The walk from the door to the bar stays free, 4 m wide.
* Poker room 16.5 × 15 behind the left back door: three tables of 6 (the ring of seats is 2.65 m in radius today).
* Upstairs, 4.7 m over the hall: galleries on both sides with armchairs, reached by the two stairs by the stage (24 steps) and a lift; behind them the private room 44 × 11.6 with one roulette, one blackjack and two poker tables and its own bar.
* Behind: a corridor of the staff on the right side from the vault (9 × 12, next to the cashier) to the kitchen, the changing room and the back door. Kept simple now; it is laid so that a heist can use it later.

**Plan 2, rooms in a row** (48 × 74 m, one floor): foyer 16 × 12, machines 26 × 18 (40), tables 26 × 24 (3 roulettes, 4 blackjacks), club with bar and stage 26 × 20; poker 11 × 24 and the private room 11 × 18 at the sides. Only one room is drawn at a time. The thing in the middle would stand in the room of tables, the bar goes to the club. The samples do not show this plan.

Every room is entered and left by walking through its door (`way()` in `public/room-door.js`).

## Houses

| | Middle | Ground plan | Now | Cars | Plan 1 in the outline |
|---|---|---|---|---|---|
| 1. Corner of Kreutzwaldi and Gonsiori (recommended) | 1961, 500 | 3160 m² | the casino (B2084) and a hotel; before that a night club from the map data | about 10 m between the wall and Kreutzwaldi street: a lay-by has to be made | 96 % |
| 2. The old power station, Põhja puiestee | 919, −664 | 3000 m² | nothing in the hall itself; a museum next door | lawn of 10–15 m on the street side | 86 % |
| 3. Vana-Viru | 1031, 148 | 1040 m² | the poker game (marker 1021, 125), a night club, a bar | none | no, the hall alone is as large |

* House 1: the entrance looks north to the crossing. The night club of the map data is left out by `server/geo.mjs`. The poker marker moves here with B2070.
* House 2 is drawn as a plain block of flats; it needs a model of its own first (`public/landmark-models.js`).
* The rooms stand apart from the street like the other minigames, so the outline does not bind the inside; it only decides whether the size is believable.

## Budget

Measured on the sample halls of the concept (what is built is in the table above) (RTX 3070, WebGL, 1920 × 1080, every pass drawn and waited for, so the times are for comparing rooms and are not frame times of the game). The times of two runs differ by up to 3 ms.

| | Draw calls | Triangles drawn | Time | Building the room |
|---|---|---|---|---|
| The broker's hall today | 37 | 52 000 | 24 ms | |
| A, full hall, 50 people, mirror | 95 | 848 000 | 30 ms | 0.6 s |
| B, full hall, 50 people, mirror | 99 | 685 000 | 28 ms | 0.45 s |
| A, phone's version (844 × 390, on the same PC) | 64 | 365 000 | 17 ms (broker's hall 14) | 0.55 s |
| B, phone's version (844 × 390) | 69 | 340 000 | 19 ms (broker's hall 14) | 0.45 s |

What the builder keeps to:

* **No real-time lights and no shadows.** The light of the hall is worked out once into the corners' colours; under things lie soft dark spots painted into the floor's picture. People are lit by the usual light of the rooms (`near-light.js`, kind `kodu`).
* **At most 100 draw calls** with 50 people: everything that stands still is 6–8 meshes, each person is one.
* **Triangles:** at most 600 000 on Xbox and PC with the mirror, 200 000 on a phone. The samples are above both, so the builder has to save. These two limits are estimates, not measured on the devices. One piece costs: a roulette table 13 500 (its chips and rails most of all), a blackjack table 2700, a chair 570, a machine 380, a bottle 100; the crown of the oak 86 000, the shoal outside the tower about 50 000. Where to save: chips and rails with fewer sides, bottles and leaves as instances, the mirror only of the large things.
* **The mirror** is the same meshes a second time upside down under a floor that lets 17 % (A) or 34 % (B) through. Not on phones.
* **People:** 50 in the full hall on Xbox and PC, 20 on a phone.
* **Building** in steps of a few milliseconds (as a room of `interiors.js` does) and behind the loading picture, or packed ahead of time. The samples do it in one go of half a second, which is felt as a stop.
* The picture of the tables and machines is one 2048 px canvas, the floor another; on a phone half of that.

Not measured: a real Xbox and a real phone.

## Left for later

* The machines' screens and the board of the last numbers stand still until B2080 and B2082.
* From the wide place the oak hides the sign over the stage.
* The private room of plan 1 and the VIP floor: B2234.
* A lay-by for cars in front of the door: the road's own drawing would have to change.
