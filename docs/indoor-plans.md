# Public visitor plans of buildings in Tallinn and Tartu

Which larger public buildings show their visitors a plan of the floors, for rooms one walks through in the game (B1409, `public/mall-rules.js`). Looked at on 24.12.2026. Only what a building publishes for its visitors; nothing about staff areas, guarding, cameras or technical rooms is collected here or drawn in the game. A plan is a source for rough sizes, the order of shops and where the halls, stairs and doors are: its picture, texts and logos are not copied into this repository, and the shops in the game have made-up names (`public/parody-names.js`).

"In OSM" counts the elements of OpenStreetMap with `indoor=room`, `corridor`, `area` or `yes` in the building (© OpenStreetMap contributors, ODbL 1.0, Overpass, the same day). "Fits" says how well the plan lies on the building's outline in OSM; where only the page was looked at and no plan measured, it says so.

| Building | Place | Floors with something for visitors | Public source | What it covers | In OSM | Fits |
| --- | --- | --- | --- | --- | --- | --- |
| **Viru keskus** | Viru väljak 4, Tallinn | −1 to 3 shops, 4 services and parking, 5 and 6 a gym | [House plan](https://virukeskus.com/en/houseplan) | Every unit's outline by floor, escalators, stairs, lifts, toilets, street doors, the bus terminal | outline and entrances, 5 indoor | Well: the plan's two sides give the same scale against the outline (about 152 × 160 m), and its west door falls on the mapped one |
| **Ülemiste keskus** | Suur-Sõjamäe 4, Tallinn | 0 and 1, something on 4 | [Majaplaan](https://www.ulemiste.ee/majaplaan/) | Drawn by a script; its legend has toilets, lifts, escalators, stairs, cash machines, parking and stops. The drawing itself was not opened | about 335 indoor, 148 of them shops, on 0 and 1 | The mapped rooms lie in the outline by themselves; the plan was not measured |
| **Rocca al Mare** | Paldiski mnt 102, Tallinn | 1 and 2 | [Korruseplaan](https://www.roccaalmare.ee/korruseplaan/) | A drawing of each of the two floors in the page | not counted | Not measured |
| **T1 Mall of Tallinn** | Peterburi tee 2, Tallinn | 1 to 4 | [Majaplaanid](https://t1tallinn.com/t1-majaplaanid/) | A picture of each floor | 1 indoor | Not measured |
| **Solaris** | Estonia pst 9, Tallinn | −2 to 4 (OSM) | none found on [solaris.ee](https://solaris.ee/) | | 85 indoor on −2 to 4, with 12 corridors and 9 stairs or lifts | From OSM only |
| **Kristiine keskus** | Endla 45, Tallinn | 0 and 1 | [Kauplused](https://www.kristiinekeskus.ee/kauplused), a list of shops without a plan | Shops | 191 indoor on 0 and 1, 16 stairs and lifts | From OSM only. Its ground-floor gallery is in the game (B1442) |
| **Nautica** | Ahtri 9, Tallinn | 0 and 1 (OSM) | not looked for | | 61 indoor, 39 shops | From OSM only |
| **Magistrali keskus** | Sõpruse pst 201, Tallinn | −1 to 1 (OSM) | not looked for | | 77 indoor, 49 shops, 2 escalators | From OSM only |
| **Tasku** | Turu 2, Tartu | 1 and 2 shops, 4 food, cinema and gym, 5 and 6 offices | [Majaplaan](https://tasku.ee/majaplaan/) | Words only: what is on each floor and six named entrances | about 7 indoor together with Kvartal next door | No drawing to measure |
| **Lõunakeskus** | Ringtee 75, Tartu | 1 and 2 | [Shops](https://astri.ee/lounakeskus/) with a link to each one's place by unit number | Units; no plan of a whole floor found | none counted | Not measured |
| **Eeden** | Kalda tee 1c, Tartu | 0 and 1 (OSM) | not looked for | | 39 indoor, 25 shops | From OSM only |
| **Kumu** | Weizenbergi 34, Tallinn | not read | [Visitor map, PDF](https://kumu.ekm.ee/wp-content/uploads/sites/2/2020/08/print_Kumu-kaart-EST-2020.pdf) | Found, but the drawing was not looked at | not counted | Not measured |

No plan was found on the visitor pages of Eesti Rahva Muuseum (Tartu), Eesti Rahvusraamatukogu (Tallinn) or [Kvartal](https://kvartal.ee/) (Tartu). Tallinn Airport's page of technical data names a plan of its passenger terminal; it was not opened.

## What is built

**Viru keskus** came first: its plan is the fullest, it lies on the outline, it stands in the middle of the game's Tallinn, and it has all the parts a centre can have (five floors with shops, a hall over three floors, escalators, a food hall, doors to four streets). The game's floors −1 to 3 are drawn anew in `public/viru-mall-data.js`, somewhat smaller than life and simplified: the ring walk round a middle block, the hall with the escalators, the food hall by the park, the passages to Narva maantee and along Laikmaa. Left out are the floors above, the bus terminal and the car park behind their doors, and the inside of the department store, whose place shop fronts take.

**Ülemiste keskus** is the second (B2155, `public/ulemiste-mall-data.js`), its rooms being mapped in OpenStreetMap (© OpenStreetMap contributors, ODbL): both floors with the ring in the west, the bowed passage through the middle, the slanting ones to the wide hall in the east, the loop to the north door and the way to the station, 0.7 of life long. The kinds of shops along each wall are those of the mapped rooms behind it, the names the game's own. Left out are the car parks, the south wing's big shops and the cinema.

Good next ones: **Kristiine keskus**, also mapped, then **Solaris** for its height. A new centre is one data file like Viru's, added to `public/malls.js`, and a line in `HALLS` (`room-mirror-rules.js`) and `rooms` (`reverb-rules.js`): a ring of corners a floor with what lines each wall, blocks, wells, stairs, a lift and doors; `tests/mall.test.mjs` shows what has to hold.
