# The zoo in Tallinn (B2104)

Between Paldiski maantee and Ehitajate tee, at its real place. Where everything stands: `public/zoo-place.js`; the numbers are the game's metres, x east, z south.

- The fence round the zoo, the ponds and the enclosures' outlines follow OpenStreetMap (© OpenStreetMap contributors, ODbL). The enclosures are simplified, and moved a little where a path or a house of the game's map stands in them; the map names the place of the raccoons, elephants, snow leopards, Amur leopard and polar bears (and the manul's, some metres off), the other kinds were given a mapped enclosure by us. Paths, houses, ponds and trees are the city map's and are not drawn again. The one mapped house at the gate gives way to the gate (`replaced()` in `city.js`).
- The fence stops at a house that stands on its line, and is low enough to jump over: who has no ticket is noticed, not walled out.
- `tests/zoo-map.json` holds the mapped ways and houses of the ground, so `tests/zoo.test.mjs` says whether an enclosure stands on a path or in a house.

| Enclosure | Keeper's door (x, z) | Outline, m | Animals | Fence | In it | Fed at |
|---|---|---|---|---|---|---|
| jaakaru | -4276, 1574 | 45 × 57 | 2 | bars | pool, rock, den | 10.00 |
| kaamel | -4481, 1812 | 59 × 103 | 4 | wood | rock, trees, den | 12.00 |
| manul | -4451, 1890 | 15 × 15 | 1 | net | rock, den | 13.00 |
| tiiger | -4046, 2206 | 71 × 67 | 2 | bars | pool, rock, trees, den | 15.00 |
| leopard | -4005, 2167 | 37 × 44 | 1 | bars | rock, trees, den | 16.00 |
| lovi | -3977, 2196 | 56 × 78 | 4 | bars | rock, trees, den | 14.00 |
| pesukaru | -3979, 2117 | 18 × 24 | 3 | net | rock, den | 11.00 |
| elevant | -3996, 2323 | 111 × 49 | 3 | pipes | rock, trees, den | 12.00 |
| ninasarvik | -3988, 2224 | 36 × 41 | 2 | pipes | den | 13.00 |
| tur | -4112, 2452 | 79 × 96 | 5 | wood | rock, trees, den | 17.00 |
| irbis | -4174, 2502 | 24 × 35 | 2 | bars | rock, trees, den | 10.00 |

## Files

- `zoo-rules.js`: kinds and what their boards say, hours, where every animal is at a moment, feedings, keepers' and visitors' rounds, prices, the bucket. Pure; the page, the server and the tests share it.
- `zoo-build.js` draws fences, dens, rocks, boards, gate and till tile by tile. `zoo-art.js` has the animals' colours and poses, `four-legs.js` the legs they share with the wild beasts, `zoo-voices.js` the voices.
- `zoo-people.js` has the cashier, keepers, inspector, families and the school class, `zoo-talk.js` their words, `zoo-plan.js` the plan. `zoo.js` ties them together.
- `server/zoo.mjs` keeps tickets, boards read and the bucket, and alone decides what is paid. Its message is `zoo`.

## How it goes

- **The same for everybody.** An animal's place, a feeding and the thief of the day come from the town's clock alone; nothing about them is sent.
- **Hours.** 9 to 20, in winter 9 to 18. At night the animals are in their dens; those that mind the cold stay in for longer in winter (`cold`).
- **Ticket.** €6 at the till or the machine by the back gate (Ehitajate tee), €9 from the inspector; good for two city days.
- **In an enclosure.** Whoever lands in one leaves by the keeper's door with E, or is led out after 22 seconds. The board shows a new kind meanwhile.
- **The bucket.** Once a city day the head keeper's bucket is stolen by one of the animals; it gives it back for the right food (€25). Reading all the boards pays €175 once.
- **The animals' book** is sold at the shop inside the gate (`books.beast.seller` in `nature-rules.js`). The zoo's own animals never count in it (docs/nature.md).

## A new kind

1. Its measures in `tools/blender/zoo.py`; run the command at its top.
2. Its colours in `public/zoo-art.js`, its line in `kinds` of `zoo-rules.js`, its voice in `zoo-voices.js`.
3. A row in `enclosures` of `zoo-place.js`: outline, den, rocks, feeding hour. The test says whether it fits and whether the animals stay inside.
4. `node dev/zoo-check.mjs --only look --at <id> --url …` on a `DEBUG=1` server takes its picture. The same script walks (`walk`, `--by keys|touch|pad`), presses at the fences (`fences`) and plays the rest (`events`).
