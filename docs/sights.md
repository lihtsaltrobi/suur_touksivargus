# Known places and their pictures (B2411)

No place has its name in the air ([labels.md](labels.md)). The known ones are on the map, and a picture of one goes into the player's Pildikogu.

- **`public/sight-rules.js`** is the list and the judging, pure. A place: `id`, county (Tallinn is a chapter of its own), name, a true and dry line of at
  most 90 signs, its middle, height and half breadth, `low` when it stands on a roof, `far` when it is made of small things and only seen from near. `farOf()` says from how far it may be taken: a tenth of the picture's height at the
  game's own angle, and not past 300 m. A mission that needs a known place takes it from here (`sightOf(id)`).
- **`missed(s,cam,ground,walls,height)`** answers null or why not: `near` (one stands in it), `out`, `far`, `small`, `hidden`. Twelve points of the place are
  looked at; at least five have to be in the picture and two fifths of those behind no house and no hill. Of all but a lone tower
  something of the lower third too: a spire over a roof is not a church. Roofs hide as well, trees and cars do not. From the air counts too.
- **`public/sights.js`** judges when the phone's camera takes a picture (`onSnap` of `snaps.js`) and tells the server the ids, never the picture. The
  picture stays in this browser (IndexedDB `vaated`, 320 × 240, the newest 120). On another device the place is there without it.
- **`server/sights.mjs`** looks at the player's own position and pays once for each place and identity: €5 to €15 (`pay()`), and €5 more once for each rare
  picture (`rareOf()`: sunset, storm, snow, the flag going up on Pikk Hermann). The prizes at 30 %, 60 % and all come by themselves. It is kept
  in the nature books' tables as the book `sight`. A whole county gives the title „Piltnik · Saaremaa", worn in place of the explorer's.
- **`public/sight-book.js`** is the book, in the phone among the books (Mina › Raamatud, `phone-groups-rules.js`) and behind a button in the camera. **`public/sight-mark.js`** is the small camera on the maps, gold
  once one has the picture; its name shows from a closer zoom (`from.photo` of `big-map-rules.js`).
- On the first coming to a place its name is said once at the edge of the screen, by the same `announce()` as a town's, and only when nothing else is.

## A new place

It has to stand in the game and be known by sight; a plain grey block is not enough. Add its line to `sights`, then
`node dev/sights-check.mjs --url … --only id --shots .debug/sights --snap` goes there, aims, says whether it is in the picture and hidden or not, and saves a
picture: look at it. `dev/sights-play.mjs` plays the whole with keys and with a finger, `dev/pad-play.mjs --only sight` with a controller.
