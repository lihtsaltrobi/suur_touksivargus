# The luxury homes (B2074)

Homes above the listed class "luksus", each designed on its own at a true place. Four are built, three are planned here. A house stands in the city for everybody; whoever enters is in the same rooms at the same place, so the glass shows the real city.

## How one is made

| File | What it has |
| --- | --- |
| `public/luxury-kit.js` | the words a house is described with (floor, wall with gaps, slab, stairs, pool, rail, zone, lamp, parking bay) and what is asked of it: the floor, walls, water and ceiling at a point |
| `public/luxury-katlamaja.js`, `public/luxury-klindimaja.js` | one house a file: its plan, its plot, its light (`mood`), what the check walks to (`tests`) |
| `public/luxury-rules.js` | the first two houses, all the places (`homes`) and **`prices`**, the one table of what they cost |
| `public/luxury-room.js` | a house as a room of `plugins/home`: a plan for each floor, the door, the garage's gate |
| `public/luxury-homes.js`, `public/luxury-sets.js` | the furniture it is sold with |
| `public/luxury-light.js` | its lamps baked into one small map a house (no real-time light); half as strong by day |
| `public/luxury-plot.js`, `public/luxury-details.js` | the plot in words (paving, steps, ramp, walls, hedges, trees); what only one house has (chimney, boiler, rock) |
| `dev/house-ground.mjs` → `server/house-ground.json` | the ground cut or levelled for a house with `earth` (run it again when the house moves) |
| `public/luxury-art.js`, `public/luxury.js` | the shapes; the house in the city: outline to 1500 m, house to 170 m, furniture to 95 m |
| `public/live-room.js`, `public/plugins/home/frame.js` | a room of the city's own space with the living city round it |
| `dev/house-photo-rules.mjs` | where its listing pictures are taken from |

Another house is mostly data: its own file, its row in `homes` and `prices`, its set in `luxury-sets.js`, a look in `luxury-art.js`, what nobody else has in `luxury-details.js`, a `house(…)` row in `plugins/maakler/rules.js`, its cameras. Then `node --test tests/luxury.test.mjs` (every room reached on foot, the plot free, furniture in its place), `node dev/home-photos.mjs --only <id>`, `node dev/house-plans.mjs`, `node dev/luxury-check.mjs --home <id>`.

A guest, the broker and the owner see the same rooms. The owner's furniture is the home's own; the walls and floors belong to the design and have no styles. Such a home does not wear and is not let (B2089), but it can be sold.

## Garages

A house has parking bays of its own (Tormilind 4, Katlamaja 3, Klindimaja 3, Pilvepiir 2). The table `autod` keeps `place` (the home's id) and `slot` beside the old `bay` of the garage at Vabaduse väljak. Both are empty for a car in town, and a release from before reads such a car as waiting to be brought, so none is lost. A place counts only while the home is one's own.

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

## The third release

All five planned spots were looked at in the game. Two did not work: Klindimaja's in Lasnamäe (3010, 425) is a flat park with no edge, so the house went to the cliff at Maarjamäe; Männimaja's in Pirita (4968, −3108) is a bare field.

| Home | Place (x, z) | Idea | Price class |
| --- | --- | --- | --- |
| **Paadimaja** | the shore in Pirita, by Topi (4827, −2921): free, sand and open water beside it | a long low house on posts, a boathouse below with a place for one's own boat, the hall open to the water on both sides, a floating terrace and a pool in the water | €28 000 |
| **Kiviait** | by Rannamäe tee under the old town (722, −466): free of houses, but in a park, some trees must go | a merchant's stone store: narrow and four floors high, cars on the ground floor behind the big arch, a hoist shaft of light through all floors, a winter garden under the ridge with the towers in its gable | €24 000 |
| **Männimaja** | the pines under the cliff by Narva maantee (about 5738, −1685): a true pine wood, but the nearest street is some 75 m away, so it needs a drive of its own; the plot is not tested | a ring round an old pine: no front, every room opens on both the court and the wood; sauna house and dark pond instead of a blue pool | €20 000 |

Sketches (`═` glass, `█` wall, `≈` water, `▲` the door, `P` cars, `S` stairs):

```
KIVIAIT 14 × 22, each floor        PAADIMAJA 32 × 14
█████▲█████  0: P P, hoist          ≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈
█ S │hoist█  1: kitchen, table      deck ≈pool≈  deck
█   │     █  2: hall 6 m high       ════════════════
█  room   █  3: beds                bed│ hall │kitchen
█═════════█  4: winter garden       ═════S════▲═ P P
                                    boathouse under it

MÄNNIMAJA 36 × 36
██ hall ═══ kitchen
═  ┌───────┐  ═
bed│ ♣ pine│ P P▲
═  └───S───┘  ═
██ bed ═══ sauna ≈
```

Order: Paadimaja, Kiviait, Männimaja. New for the kit: a berth for a boat and a house over water (Paadimaja), four floors and a shaft (Kiviait), a long drive (Männimaja). Brick, arches, saw-teeth, floors below the ground and pools on any floor are there.

## Why these prices

The dearest listed home was €11 500: 150 m² on one floor. The villa has 700 m² with its garage and terraces, a pool and four bays, and asks 2.3 times that; the penthouse has 435 m² and asks 3 times: its place in the centre and the view carry the rest. Katlamaja is the cheapest: 513 m², in Kopli and with no view. Klindimaja is by far the largest, 1110 m² on three floors with two pools and a view of both the bay and the old town; it lies outside the centre, so it stays below the penthouse. The furniture they come with would cost between about €12 000 and €18 500 in the shops. It is written down as paid with nothing, so that a home is not bought to sell its things. The helicopters begin at €22 000 and end at €68 000: a home of this class belongs beside the cheaper ones. All of it is a proposal until the balance of money is decided; the numbers stand in `prices` in `public/luxury-rules.js`, and nothing else has to be changed.

## What is not there

- From the street one does not see the owner walk about inside, and from inside not the other players in the street. Every page already gets everybody's place, and in these homes it is the true place in the city; `public/roommates.js` leaves the others out. It needs a second list, only for drawing, beside `w.others` (which also decides who can be hit, robbed or talked to), used by `public/sync.js` for the figures and by nothing else, and a rule for a locked home: whether strangers may see who is at home.
- The skyline far away (beyond 1500 m) is without the houses.
- The broker shows the ground floor only.
