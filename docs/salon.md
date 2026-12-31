# The car salon (B2343), the helicopter yard (B2344) and the boat quay (B2345)

Cars are bought in **Autosalong Neli Ratast**, a glass hall one walks into: by Paldiski maantee in Tallinn and, the same hall, by Raatuse tänav in
Tartu. The phone's "Sõidukid" shows the prices, the way there ("Juhata kohale") and one's own cars, but sells no car. Helicopters
are bought at **Kopteriõu Vurr** (below). Boats and the yacht are bought at
**Paadikai Märg Varvas** (below). Only the submarines are still bought in the phone: nobody has a shop for them yet. One built in one's own yard may be kept (B2212, `docs/business.md`).

## What one does there

- **In:** walk against the glass door, or E. X or the door leads out.
- **Look:** four cars stand in the hall: three on the floor and one on the turntable. E at the door sits one in; F in it puts it on the turntable.
- **Choose:** F anywhere or E at the desk opens "Vali auto" with every car the phone used to sell. The car on the turntable is each player's own
  choice; others in the hall see the player, not the choice.
- **Spec:** eight paints (free, at the pots or in the window) and the four tyres of `public/tyre-rules.js` for the price of the workshop. The game has no
  other parts for cars, and the salon adds none.
- **Test drive:** free, 2.5 minutes, up to 900 m from the hall. The car goes back by itself.
- **Buy:** the car waits before the door, or goes to a garage or a home of one's own with a free place.

## Prices

The car costs what it always has (`price` in `public/car-types.js`), tyres what they cost at the workshop (€60, €90, €120). When the car is sold it
brings its share of the car's price only. The ledger's reason is `car-buy`, as before. Money goes out of the game; nothing comes in.

## The test drive

`server/salon.mjs` keeps who drives what, in memory. The car is an ordinary ride `ride:proov-…` in the city's state, so others see it. It ends (and the
player stands in the hall again) when the time is up, the car is too far away, wrecked or sunk, left alone for 6 s, the police want its driver, or with E.

It cannot be kept: no page may make, remove, repaint or take over such a ride (`guard`), it is in no table, and the workshop, the thief and the
kidnapper's jobs refuse it (`isTrial`). It cannot be used: while one drives, the server does not read the packet's fields for jobs and crime (`shut` in
`public/salon-rules.js`). Damage costs nothing; after a wreck or the police the next drive waits 60 s.

## Where things are

| File | What |
| --- | --- |
| `public/salon-rules.js` | the places, what is sold where (`sales`), prices, stands, the limits of the test drive |
| `public/salon-street.js` | the house outside, its door, the map's mark |
| `public/plugins/salong/` | the hall: `room-rules.js` where things stand, `hall.js` the walls, `life.js` everything one does, `lines.js` the seller's words |
| `public/salon-drive.js` | the test drive in the page |
| `server/salon.mjs`, `server/msg/salon.mjs` | the test drive in the server |
| `server/msg/autod.mjs` | buying: only when the server itself has the player in the place that sells it |

## The helicopter yard

**Kopteriõu Vurr** is in the open, on the apron of Tallinn's airport north of the taxiway, 28 m from the public Kiil K-2. No house, door or room: the
yard is part of the street, and others see one walk about, sit in and fly.

- **Look:** the three helicopters the phone sold stand in a row, each with a board (price, seats, speed). E at the pilot's door sits one in; the mouse looks
  round. F in the seat opens the window.
- **Paint:** four pots before each, its own paints, free. E at one and the helicopter there is that colour, for this player only.
- **Choose:** "Vali kopter" opens at a board, at the office or from the seller (Aino, who flew for thirty years). It also says what the thing brings when
  sold, what a wreck costs, and what changes when the police are after one.
- **Test flight:** free, 3 minutes, up to 2.5 km. The flying is `stepHeli` with the row's own `fly`, as for one's own. E ends it anywhere, also in the air.
- **Buy:** at the price of `public/craft-types.js`. The game asks no licence and has no weather that keeps a helicopter down, and the window says so.
  It waits on one of three pads behind the row. With the pads full it is owned all the same, the window says so before one pays, and the phone brings it.

**The test flight** is the salon's (`server/salon.mjs`) with a `craft:proov-k…` in the city's state instead of a ride. The server puts its pilot into it, so
there is no moment in which somebody else could take it. Whatever ends it (E, time, distance, a crash) puts the pilot on the ground of the yard at once and
unhurt; nobody falls out of a helicopter that is taken away. A crash costs nothing and the next flight waits 60 s. Nobody rides along (`free` in
`public/seats.js`), so nobody falls with it or shoots from it. The police end it, and give none while they look for one.

| File | What |
| --- | --- |
| `public/salon-rules.js` | `heliYard`, `sales.heli`, the pads (`stands`, `emptyStand`), `flight` |
| `public/sale-yard-rules.js` | where things stand in the yard, in its own metres |
| `public/sale-yard.js` | everything one does in such a yard: building it, the seat, the pots, the window, the seller |
| `public/heli-yard.js`, `public/heli-yard-lines.js` | the looks of Vurr, the cabin round one who sits in, its words |
| `public/heli.js` `trial` | into a test flight and out of it |

## The boat quay

**Paadikai Märg Varvas** floats in the bay at Lennusadam, west of the jetties: a pontoon of 76 m with fingers, a bridge from the shore, a hut with a wet
foot on its roof. It is the yard's engine (`public/sale-yard.js`) with things that float.

- **Look:** the four boats and the yacht lie there, all at once, each with its board and pots of paint. E on a finger steps aboard a boat; F there opens
  the window. The submarines are not here.
- **The yacht** lies with its stern to the pontoon: one walks up its stairs and through the saloon, the cabins and the bridge. It is the real one
  (`display` in `public/yacht.js`: the same model, bodies, doors and lamps), but nobody is ever aboard it (`p.deck`), so it has no wheel, seats, bar, rubber
  boat or guests. It is in each page only, in that player's paint. At its wheel E asks for the price.
- **Test ride:** free, 3 minutes, up to 1.5 km, from a berth; E ends it anywhere. It is the test flight's way in the server (`launch` in
  `server/msg/salon.mjs`) with `p.boat`. Besides the salon's `shut` fields its driver neither fishes nor hunts the sea boss. No test ride for the yacht:
  a ship with people aboard lives by the ids of owned ones, in the page and the server.
- **Buy:** a boat waits at one of three berths by the long finger, the yacht at one berth in the west end, stern to the pontoon. When these are taken the
  window says so before one pays, and the phone brings it.
- **On its decks** nobody swims, though the sea stands almost as high near the shore, and there is sea under them while the ground is not here yet:
  `G.onFerry`, as on a ferry. The bridge keeps .7 m over ground that lies in water for the same reason; its rails stop a walker.

| File | What |
| --- | --- |
| `public/salon-rules.js` | `boatQuay`, `sales.boat`, `sales.yacht`, the berths (`slots`), `cruise`, `wareOf` (a submarine is no boat of the quay's) |
| `public/sale-yard-rules.js` | `quay`: what lies where; `decks`, `bridge`, `saleDecks`: the floors one walks on |
| `public/boat-quay.js`, `public/boat-quay-lines.js` | the looks, the hulls and decks in the way of boats, the way out of the water, the words |
| `public/boats.js` `trial` | into a test ride and out of it |

## What it costs to draw

The hall is about 38 draws with everything in it, and is built when one goes in. Outside, a site is built within 300 m and the cars behind the glass are
drawn within 130 m. With nobody near, nothing is worked out; the server's look at test drives ends at once when there are none.

The yard is about 40 draws, five or six for each helicopter. It is built within 260 m, a step each frame, and taken away beyond 300 m; from further off
one test of the distance twice a second is all that runs.

The quay: about 40 draws with its four boats (two to five a boat), and the yacht 15, 10 from afar, as any yacht. Built within 300 m; the decks to stand on
are there within 130 m. At night the four lamps nearest to the player light the planks (`G.shipLamps`).

## Checks

`tests/salon.test.mjs`; `node dev/salon-check.mjs` plays the whole way with keys, on phones, with a controller and with two players. Other checks that
need a car of one's own take it by `dev/salon-buy.mjs`.

The yard: `tests/heli-yard.test.mjs`; `node dev/heli-yard-check.mjs`, also with the ways a test flight ends and with full pads. Both checks take
`--renderer webgpu`, which players have by default.

The quay: `tests/boat-quay.test.mjs` (also that it lies clear of the harbour and every boat gets away from its berth); `node dev/boat-quay-check.mjs`, with the
yacht walked through. `boughtCraft` in `dev/salon-buy.mjs` buys a helicopter, a boat or the yacht for another check.
