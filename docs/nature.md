# Books of what one has seen (B2100)

Birds, and the fish of B2105 (`docs/fishing.md`); animals can come as a further book of the same system.

- **`public/nature-rules.js`** has one entry per book: who sells it and where, the prices of the book and a hint, the steps with a prize, and `rules`, the module with its kinds.
- **`public/birds-rules.js`** is the birds' `rules`: `kinds` (words, season, hours, shyness, how it moves), `places` (longitude and latitude), `about()` and `where()`. Where a bird is follows from its place and the town's clock alone, so everybody sees the same one and nothing is sent.
- **`server/nature.mjs`** judges a sighting (position, season, hour), sells and pays. It keeps the sightings in the graffiti database file. A first sight is paid once for each identity; who stands within 15 m sees it too.
- **`public/birds.js`** draws them, sends them off when somebody comes too close, and holds the ring in the binoculars. **`public/nature-book.js`** is the phone's book, **`public/nature-room.js`** the society's house.

## A new bird

1. A line of measures in `KINDS` of `tools/blender/birds.py`; run the command at its top.
2. Its colours in `looks` of `public/birds-art.js`, its line in `kinds` and at least two places in `at` of `public/birds-rules.js`.
3. Its voice in `public/bird-voices.js`: a few tones and knocks, made by the page (no recordings), how often it calls and how far it carries.
4. `node dev/bird-photos.mjs --url …` draws the pictures of the book; `--sheet x.jpg` shows all of them from three sides.
5. `node dev/birds-check.mjs --url …` on a `DEBUG=1` server stands at every place and looks: on the right ground, in the open, counted by the server.

## A new book

An entry in `books` with a `rules` module that has `kinds`, `names`, `placeOf(id)`, `about(kind,now)` and `reach(place)`, pictures in `public/<book>/`, and a page that sends `{nature:{o:'see',book,kind,at}}`. A sighting the server itself knows of, as a fish it has landed, needs no such message: `w.nature.note(p,book,kind,now)`. What the book says otherwise than the birds' stands in `words` of its entry; what it shows besides comes from `extend(book,{row,page,foot,ask})` of `nature-book.js`. The phone's book, the hints, the prizes and the hint that there is a book come by themselves.
