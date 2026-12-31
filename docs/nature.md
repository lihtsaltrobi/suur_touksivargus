# Books of what one has seen (B2100, B2103)

Birds, wild mammals, the fish of B2105 (`docs/fishing.md`) and the wrecks of B2212; another book is another entry in the same system.

- **`public/nature-rules.js`** has one entry per book: who sells it and where, the prices of the book and a hint, the steps with a prize, and `rules`, the module with its kinds.
- **`public/watch-rules.js`** is what the books' rules share: who is about at which hour and season, how a place's animals share its ground, when one takes fright, when one counts as seen.
- **`public/birds-rules.js`** is the birds' `rules`: `kinds` (words, season, hours, shyness, how it moves), `places` (longitude and latitude), `about()` and `where()`. Where a bird is follows from its place and the town's clock alone, so everybody sees the same one and nothing is sent.
- **`server/nature.mjs`** judges a sighting (position, season, hour), sells and pays. It keeps the sightings in the graffiti database file. A first sight is paid once for each identity; who stands within 15 m sees it too.
- **`public/nature-watch.js`** brings and takes the animals of every book, sends them off when somebody comes too close, lets them call, and holds the ring in the binoculars. **`public/birds.js`** and **`public/beasts.js`** say only how theirs stand, move and flee; **`public/watch-art.js`** makes the shapes of both.
- **`public/nature-book.js`** is the phone's book, **`public/nature-desk.js`** the talk with who sells it, **`public/nature-room.js`** the society's house and **`public/nature-kiosk.js`** the kiosk that is the zoo's shop, inside its gate (docs/zoo.md). A seller has a `room`, or stands in the street at `seller` (`atDesk()`).

## A new bird

1. A line of measures in `KINDS` of `tools/blender/birds.py`; run the command at its top.
2. Its colours in `looks` of `public/birds-art.js`, its line in `kinds` and at least two places in `at` of `public/birds-rules.js`.
3. Its voice in `public/bird-voices.js`: a few tones and knocks, made by the page (no recordings), how often it calls and how far it carries.
4. `node dev/bird-photos.mjs --url …` draws the pictures of the book; `--sheet x.jpg` shows all of them from three sides.
5. `node dev/birds-check.mjs --url …` on a `DEBUG=1` server stands at every place and looks: on the right ground, in the open, counted by the server.

## The beasts

- `public/beasts-rules.js` has the kinds and places, `mode` says how one lives (`walk`, `swim`, `perch`, `flit`) and `flee` how it goes (`run`, `dive`, `ball`, `glide`). They fear lamps in the dark, a shot and a horn (`hears`) as well.
- In winter a trail in the snow leads the last 80 metres to one that is about (`public/beast-tracks-rules.js`: which foot goes where); `sign` is what one reads from it. In other seasons its voice leads there.
- **An animal in a zoo never counts.** The server takes a sighting only with the id of a place in `places` of the rules, and only from who stands within `reach()` of that place at an hour the kind is about. A zoo's animals are drawn by the zoo's own code, are not in `places` and are never given to `watch()`, so the glasses hold no ring on them. A test keeps every wild place out of sight of the zoo.

A new beast: its measures in `tools/blender/beasts.py`, its colours in `looks` of `public/beasts-art.js`, its line and two places in `public/beasts-rules.js`, its voice in `public/beast-voices.js`, its prints in `trails` when it is about in winter. Then `node dev/bird-photos.mjs --book beast --url …` and `node dev/birds-check.mjs --book beast --url …`; `node dev/birds-play.mjs --book beast --mode keys|touch|pad` plays from the first animal to the book.

## The wrecks (B2212)

- `public/wreck-rules.js` has the ships: where and how deep each lies in the bay of `deep-rules.js`, its solid blocks (a submarine goes over them as over the floor), the find and its euros. `public/wreck-art.js` builds one in parts, so that no picture carries a whole ship.
- A find is given by the server alone (`server/msg/wrecks.mjs`): somebody aboard has held the lamp on it (`light`), then the grab closes round it (`take`), and the captain's own position and depth must allow both. Everybody aboard who has not had it gets it, once.
- `public/sonar-rules.js`: what comes back along the beam. It never says what a thing is, only how strong, how far and how clean. `public/sub-crew-rules.js`: the places aboard; `public/sub-crew.js` is both on the page.
- A new wreck: a row in `wreck-rules.js`, its shape and its find in `wreck-art.js`, `node dev/wreck-photos.mjs --url …` for the book; `tests/wrecks.test.mjs` says when it lies wrong. `node dev/wreck-check.mjs` plays a search through with two pages, or alone.

## A new book

An entry in `books` with a `rules` module that has `kinds`, `names`, `placeOf(id)`, `about(kind,now)` and `reach(place)`, pictures in `public/<pictures>/`, and a page that hands it to `watch()` of `nature-watch.js`, which sends `{nature:{o:'see',book,kind,at}}`. A sighting the server itself knows of, as a fish it has landed, needs no such message: `w.nature.note(p,book,kind,now)`. What the book says otherwise than the birds' stands in `words` of its entry; what it shows besides comes from `extend(book,{row,page,foot,ask})` of `nature-book.js`. The phone's book, the hints, the prizes and the hint that there is a book come by themselves.
