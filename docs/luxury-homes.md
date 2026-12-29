# The luxury homes (B2074)

Homes above the listed class "luksus", each designed on its own at a true place. All seven are built. A house stands in the city for everybody; whoever enters is in the same rooms at the same place, so the glass shows the real city.

## How one is made

| File | What it has |
| --- | --- |
| `public/luxury-kit.js` | the words a house is described with (floor, wall with gaps, slab, stairs, pool, rail, zone, lamp, parking bay) and what is asked of it: the floor, walls, water and ceiling at a point |
| `public/luxury-katlamaja.js`, `-klindimaja.js`, `-paadimaja.js`, `-kiviait.js`, `-mannimaja.js` | one house a file: its plan, its plot, its light (`mood`), what the check walks to (`tests`) |
| `public/luxury-rules.js` | the first two houses, all the places (`homes`) and **`prices`**, the one table of what they cost |
| `public/luxury-room.js` | a house as a room of `plugins/home`: a plan for each floor, the door, the garage's gate |
| `public/luxury-homes.js`, `public/luxury-sets.js` | the furniture it is sold with |
| `public/luxury-light.js` | its lamps baked into one small map a house (no real-time light); half as strong by day |
| `public/luxury-plot.js`, `public/luxury-details.js` | the plot in words (paving, steps, ramp, walls, hedges, trees); what only one house has (chimney, boiler, rock) |
| `dev/house-ground.mjs` → `server/house-ground.json` | the ground cut or levelled for a house with `earth` (run it again when the house moves) |
| `public/luxury-art.js`, `public/luxury.js` | the shapes; the house in the city: outline to 1500 m, house to 170 m, furniture to 95 m |
| `tools/skyline-homes.mjs` → `public/skyline.bin` | beyond 1500 m: a few boxes a home among those of all the other houses (run it again when a home moves or after `tools/pack-skyline.mjs`) |
| `public/live-room.js`, `public/plugins/home/frame.js` | a room of the city's own space with the living city round it |
| `dev/house-photo-rules.mjs` | where its listing pictures are taken from |

Another house is mostly data: its own file, its row in `homes` and `prices`, its set in `luxury-sets.js`, a look in `luxury-art.js`, what nobody else has in `luxury-details.js`, a `house(…)` row in `plugins/maakler/rules.js`, its cameras. Then `node --test tests/luxury.test.mjs` (every room reached on foot, the plot free, furniture in its place), `node dev/home-photos.mjs --only <id>`, `node dev/house-plans.mjs`, `node dev/luxury-check.mjs --home <id>`.

A guest, the broker and the owner see the same rooms; the broker takes the stairs after a visitor and tells about every floor (`follow` in `public/showing-rules.js`). The owner's furniture is the home's own; the walls and floors belong to the design and have no styles. Such a home does not wear and is not let (B2089), but it can be sold.

## Garages

A house has parking bays of its own (Tormilind 4, Pilvepiir 2, the others 3). The table `autod` keeps `place` (the home's id) and `slot` beside the old `bay` of the garage at Vabaduse väljak. Both are empty for a car in town, and a release from before reads such a car as waiting to be brought, so none is lost. A place counts only while the home is one's own.

- In: drive to the gate and press U. Out: E beside the car, and one sits in it before the gate.
- The door rolls up when the owner drives to it (within 16 m; the server looks at the place and the owner) or takes a car out, and everybody within 160 m sees it.
- From afar: phone → Sõidukid → Vali garaaž. Free; not for a car somebody drives or a wreck.

## Those that are built

**Villa Tormilind**, Tormilinnu 1, Paljassaare, €26 000. A free field by the sea road. A closed wall of limestone to the street, a court with pines, one door; behind it a hall seven metres high whose whole north side is glass: pool, bay and the towers of the city in one line. Two dark timber boxes stand on the stone left and right, joined by a gallery. Linen, oak and sea green. By day the light is the sky's; at night the ceilings and the pool carry it.

![Plan of Villa Tormilind](luxury-tormilind.svg)

**Penthouse Pilvepiir**, Pilvepiiri 1, €34 000. Two floors of glass on the roof of a tower in the centre, clear of it by a dark base with a line of light. The lift opens beside the cars, which stand behind glass beside the kitchen; then the bar, then a hall of 6.6 metres and the pool on the edge towards the old town. Brass, walnut, midnight blue, velvet.

![Plan of Penthouse Pilvepiir](luxury-pilvepiir.svg)

**Katlamaja**, Korstna 1, Kopli, €22 000. A boiler house of brick with its chimney, on a field between the blocks of flats and the works. One comes in under the arches of the front and stands in a hall of nine metres with a lantern in the roof and the old boiler as its fireplace. Two boxes, one of rusted steel and one of petrol sheet, hang in it as bedroom and library, with a steel bridge between them. Beside the hall a pool under saw-tooth roofs, open to the terrace; over the garage a roof terrace. No sea: what one looks at here is the room itself.

![Plan of Katlamaja](luxury-katlamaja.svg)

**Klindimaja**, Klindi 1, Maarjamäe, €30 000. Three floors set in the foot of the limestone cliff, with grass on the roof. The street sees three garage doors and a window; inside the rock lies a dim pool, the wine cellar and a cinema. A stair goes up into daylight: a hall of seven metres in bleached oak and limestone, a terrace with a second pool, and over the park the bay with the towers of the old town. Bedrooms and a library above.

![Plan of Klindimaja](luxury-klindimaja.svg)

**Paadimaja**, Kiilu 1, Pirita, €28 000. A ship's hull turned upside down on posts, half over the sand and half over the bay, the way fishermen made their net sheds. One comes in from the land and looks through glass into the boathouse, where a varnished boat hangs over the open water. The stairs lead into the hull itself: a hall with ribs, the sea before it and the pines behind, a captain's bridge across. The pool lies in the deck over the waves. A jetty beside it is open to everybody's own boat.

![Plan of Paadimaja](luxury-paadimaja.svg)

**Kiviait**, Vintsi 1, under the old town's wall, €24 000. A merchant's stone store cut into the slope: narrow, five floors, a stepped gable to Rannamäe tee. The hoist's shaft goes through all of it and brings light from the ridge down to the cellar. Cars stand behind the three arches, a pool lies under the vault, the hall's windows are six metres high, the kitchen opens on a garden at the top of the slope, and under the ridge is a winter garden of glass with the towers in its gable.

![Plan of Kiviait](luxury-kiviait.svg)

**Männimaja**, Männiõue 1, Kose, €20 000. Log houses in a ring round one old pine. The road sees moss on low roofs and a glass nest among the crowns; inside every way goes round the court, and the hall looks through the tree on one side and into the wood on the other. The sauna has its feet in a dark pond.

![Plan of Männimaja](luxury-mannimaja.svg)

## Places that were given up

- Klindimaja in Lasnamäe (3010, 425): a flat park with no edge. The house went to the cliff at Maarjamäe.
- Männimaja in Pirita (4968, −3108): a bare field. In the pines by Narva maantee (5738, −1685): the wood stands on the cliff's slope, from 17 to 43 m above the sea, and the nearest street is 71 m away. By Kose tee (5770, −2330) the ground is flat within 0.3 m, the pines are there, the road is 36 m away and no house stands near.
- Kiviait at (724, −462): a path and the edge of Rannamäe tee. It stands six metres further west.

## Why these prices

The dearest listed home was €11 500: 150 m² on one floor. The villa has 700 m² with its garage and terraces, a pool and four bays, and asks 2.3 times that; the penthouse has 435 m² and asks 3 times: its place in the centre and the view carry the rest. Klindimaja has 1110 m² on three floors with two pools and a view of both the bay and the old town; it lies outside the centre, so it stays below the penthouse. Paadimaja is the largest (1317 m², much of it decks and the boathouse) and stands in the water, but furthest from the centre of those with a view. Kiviait has 968 m² on five floors beside the old town, with a small plot and many stairs. Katlamaja is cheap for its 513 m² in Kopli with no view, and Männimaja the cheapest: 769 m² far out in the wood. The furniture they come with would cost between about €11 300 (Männimaja) and €20 700 (Kiviait) in the shops. It is written down as paid with nothing, so that a home is not bought to sell its things. The helicopters begin at €22 000 and end at €68 000: a home of this class belongs beside the cheaper ones. All of it is a proposal until the balance of money is decided; the numbers stand in `prices` in `public/luxury-rules.js`, and nothing else has to be changed.

## What is not there

- From the street one does not see the owner walk about inside, and from inside not the other players in the street. Every page already gets everybody's place, and in these homes it is the true place in the city; `public/roommates.js` leaves the others out. It needs a second list, only for drawing, beside `w.others` (which also decides who can be hit, robbed or talked to), used by `public/sync.js` for the figures and by nothing else, and a rule for a locked home: whether strangers may see who is at home.
- Beyond 1500 m a home is only a few boxes, without its own shape or light, like every house there.
