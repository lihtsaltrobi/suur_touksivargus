# The car salon (B2343)

Cars are bought in **Autosalong Neli Ratast**, a glass hall one walks into: by Paldiski maantee in Tallinn and, the same hall, by Raatuse tänav in
Tartu. The phone's "Sõidukid" shows the prices, the way there ("Juhata kohale") and one's own cars, but sells no car. Helicopters, boats and the yacht
are still bought there, until B2344 and B2345.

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

**For helicopters and boats:** add a row for `heli` or `boat` to `sales` with the room, the sites and the sentence that says where to go. From then on the
server sells that kind only there. `total`, `stands`, `placeOf` and the answer's `site` and `to` work for every kind; the hall and its window are for cars.

## What it costs to draw

The hall is about 38 draws with everything in it, and is built when one goes in. Outside, a site is built within 300 m and the cars behind the glass are
drawn within 130 m. With nobody near, nothing is worked out; the server's look at test drives ends at once when there are none.

## Checks

`tests/salon.test.mjs`; `node dev/salon-check.mjs` plays the whole way with keys, on phones, with a controller and with two players. Other checks that
need a car of one's own take it by `dev/salon-buy.mjs`.
