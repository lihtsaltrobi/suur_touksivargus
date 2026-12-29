# The luxury homes (B2074)

Homes above the listed class "luksus", each designed on its own at a true place. Two are built, five are planned here. A house stands in the city for everybody; whoever enters is in the same rooms at the same place, so the glass shows the real city.

## How one is made

| File | What it has |
| --- | --- |
| `public/luxury-kit.js` | the words a house is described with (floor, wall with gaps, slab, stairs, pool, rail, zone, lamp, parking bay) and what is asked of it: the floor, walls, water and ceiling at a point |
| `public/luxury-rules.js` | the houses themselves, their places and **`prices`**, the one table of what they cost |
| `public/luxury-room.js` | a house as a room of `plugins/home`: a plan for each floor, the door, the garage's gate |
| `public/luxury-homes.js` | the furniture it is sold with |
| `public/luxury-light.js` | its lamps baked into one small map a house (no real-time light); half as strong by day |
| `public/luxury-art.js`, `public/luxury.js` | the shapes; the house in the city: outline to 1500 m, house to 170 m, furniture to 95 m |
| `public/live-room.js`, `public/plugins/home/frame.js` | a room of the city's own space with the living city round it |
| `dev/house-photo-rules.mjs` | where its listing pictures are taken from |

Another house: its function and row in `homes` and `prices`, its set in `luxury-homes.js`, a look in `luxury-art.js`, a `house(…)` row in `plugins/maakler/rules.js`, its cameras. Then `node --test tests/luxury.test.mjs` (every room reached on foot, the plot free, furniture in its place), `node dev/home-photos.mjs --only <id>`, `node dev/house-plans.mjs`, `node dev/luxury-check.mjs --home <id>`.

A guest, the broker and the owner see the same rooms. The owner's furniture is the home's own; the walls and floors belong to the design and have no styles. Such a home does not wear and is not let (B2089), but it can be sold.

## Garages

A house has parking bays of its own (Tormilind 4, Pilvepiir 2). The table `autod` keeps `place` (the home's id) and `slot` beside the old `bay` of the garage at Vabaduse väljak. Both are empty for a car in town, and a release from before reads such a car as waiting to be brought, so none is lost. A place counts only while the home is one's own.

- In: drive to the gate and press U. Out: E beside the car, and one sits in it before the gate.
- From afar: phone → Sõidukid → Vali garaaž. Free; not for a car somebody drives or a wreck.

## The two that are built

**Villa Tormilind**, Tormilinnu 1, Paljassaare, €26 000. A free field by the sea road. A closed wall of limestone to the street, a court with pines, one door; behind it a hall seven metres high whose whole north side is glass: pool, bay and the towers of the city in one line. Two dark timber boxes stand on the stone left and right, joined by a gallery. Linen, oak and sea green. By day the light is the sky's; at night the ceilings and the pool carry it.

![Plan of Villa Tormilind](luxury-tormilind.svg)

**Penthouse Pilvepiir**, Pilvepiiri 1, €34 000. Two floors of glass on the roof of a tower in the centre, clear of it by a dark base with a line of light. The lift opens beside the cars, which stand behind glass beside the kitchen; then the bar, then a hall of 6.6 metres and the pool on the edge towards the old town. Brass, walnut, midnight blue, velvet.

![Plan of Penthouse Pilvepiir](luxury-pilvepiir.svg)

## The second release

The spots were found with the map's data: no house and no way within the plot, a street near it, no listed home within 60 m. Before building, look at the place in the game and let the test of the plot decide.

| Home | Place (x, z) | Idea | Price class |
| --- | --- | --- | --- |
| **Katlamaja** | Kopli, by Laevastiku (−1931, −2521) | a boiler house made a home: brick shell, one hall of 9 m with the old boiler as fireplace, a steel bridge to sleeping boxes hung in it, pool in the coal cellar under a glass floor | €22 000 |
| **Kiviait** | by Rannamäe tee under the old town (722, −466) | a merchant's stone store: narrow and four floors high, cars on the ground floor behind the big arch, a hoist shaft of light through all floors, a winter garden under the ridge with the towers in its gable | €24 000 |
| **Paadimaja** | the river's mouth in Pirita, by Topi (4827, −2921) | a long low house on posts, a boathouse below with a place for one's own boat, the hall open to the water on both sides, a floating terrace and a pool in the river | €28 000 |
| **Klindimaja** | the edge of the limestone cliff in Lasnamäe (3010, 425) | one enters on the roof and goes down: three floors set in the cliff, each with a terrace, the whole city and the bay in front; the pool ends at the edge | €30 000 |
| **Männimaja** | the pine wood in Pirita (4968, −3108) | a ring round an old pine: no front, every room opens on both the court and the wood; sauna house and dark pond instead of a blue pool | €20 000 |

Sketches (`═` glass, `█` wall, `≈` water, `▲` the door, `P` cars, `S` stairs):

```
KATLAMAJA 40 × 28       KIVIAIT 14 × 22, each floor    PAADIMAJA 32 × 14
█═══█═══█═══█═══█       █████▲█████  0: P P, hoist      ≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈
█ box │  hall   █       █ S │hoist█  1: kitchen, table  deck ≈pool≈  deck
█ ──── bridge ──█       █   │     █  2: hall 6 m high   ════════════════
█ box │ boiler S█       █  room   █  3: beds            bed│ hall │kitchen
█PPP│▲  kitchen █       █═════════█  4: winter garden   ═════S════▲═ P P
     cellar: ≈≈≈≈                                       boathouse under it

KLINDIMAJA, a section from the street to the cliff      MÄNNIMAJA 36 × 36
street ▲ P P P ┐                                        ██ hall ═══ kitchen
   roof garden └──S─ hall, 7 m ═ terrace ≈≈             ═  ┌───────┐  ═
        rock ███ bedrooms ══ terrace                    bed│ ♣ pine│ P P▲
        rock ███ spa, sauna ═ terrace                   ═  └───S───┘  ═
        rock ███████████████                            ██ bed ═══ sauna ≈
```

Order: Katlamaja first (most unlike the two there are), then Klindimaja, Paadimaja, Kiviait, Männimaja. New for the kit: arched openings and brick (Katlamaja, Kiviait), a floor below the ground (Katlamaja, Klindimaja), a berth for a boat (Paadimaja).

## Why these prices

The dearest listed home was €11 500: 150 m² on one floor. The villa has 700 m² with its garage and terraces, a pool and four bays, and asks 2.3 times that; the penthouse has 435 m² and asks 3 times: its place in the centre and the view carry the rest. The furniture they come with would cost about €12 000 and €18 500 in the shops. It is written down as paid with nothing, so that a home is not bought to sell its things. The helicopters begin at €22 000 and end at €68 000: a home of this class belongs beside the cheaper ones. All of it is a proposal until the balance of money is decided; the numbers stand in `prices` in `public/luxury-rules.js`, and nothing else has to be changed.

## What is not there

- From the street one does not see the owner walk about inside, and from inside not the other players in the street.
- The doors of the garages do not open; U at the gate takes the car in.
- The skyline far away (beyond 1500 m) is without the houses.
- The broker shows the ground floor only.
