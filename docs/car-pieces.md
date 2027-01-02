# The doors of a car

A car is one baked mesh. Its doors are cut out of that mesh, so the leaf that swings is the car's own flank, with its glass, mirror, handle, paint, dirt and dents.

- `public/car-pieces-rules.js`, pure, tested in node over every kind of car (`tests/car-doors.test.mjs`):
  - `seaming` finds the outline of each door. It follows the thin dark seams drawn on the flank, and the windows above the belt line. An outline is
    `{y, f, r, pane}`: at the height `y[i]` the door goes from `f[i]` to `r[i]` along the car.
  - `parting` cuts the body along it: what stays, and for each door its skin, glass, inner side (`back`) and the edge of the hole (`jamb`). The pieces
    and the rest together are the whole body.
  - `furnished` makes what one sees inside: floor, dashboard, wheel, seats, the skin from within.
- `public/car-doors.js` puts it on a car. `doorOn(car, type, row, side, rear)` answers `{swing(u), end()}`. The body takes another shape on the same mesh, so
  a car costs no draw more for it; each open door costs two (the leaf and its clear pane), and one more where something is painted over it. The cut is made once
  for a body, paint and set of dents, in steps (`foresee`, `ahead`), and ten are kept.
- `public/acts.js doorAt(car, view, side, rear)` is what the rest of the game calls: getting in and out, thefts (`carjack.js`), empty cars (`board.js`), the
  showroom. Tractors, bulldozers and tanks have no doors to cut and keep the plain panel (`door()`).

A new kind of car needs nothing but its row in `car-types.js` and seams drawn on its flank. Run `node --test tests/car-doors.test.mjs`; if the outline is off,
look at the seams in the model first.

Pictures and films: `node dev/board-film.mjs` (see its header).

## Getting into an empty car

`public/board-rules.js` and `public/board.js`: E starts a run to the nearer free door, at most two seconds, then the handle, the door, and only then the car is the
player's. While somebody is at it the state has `getin:<ride id>`; one wins, and every page shows the door by the shared clock. A step of one's own, a blow or
somebody else in the car breaks it off. Where no door has room one gets in at once, as before.
