# The Open Air Museum at Rocca al Mare (B1802)

Where everything stands and what it is: `public/vabaohu-place.js`. The tables below are that file's numbers.

- Coordinates are the game's: metres, x east, z south.
- Outlines, ways, ponds, stone walls and fences are OpenStreetMap's (© OpenStreetMap contributors, ODbL), compared with the Land Board's orthophoto.
- Which house is which, its walls, roof and what it is known for come from the museum's own object pages (evm.ee) and its visitors' map, and from photographs on Wikimedia Commons. They were looked at, not copied: no picture, drawing or text of the museum is in the game.
- Heights are estimates from photographs unless a page gives a measure (the great well, the mills' sails and stone feet).

How it is made:

- `old-farm-kit.js` and `old-village-kit.js` are the kit: pure geometry, no three.js. `building(sheet, house)` makes a house from its row: walls by side and stretch (log, limestone, boulder, upright or flat boards, brick), roof (thatch, shingle, sheet, boards), openings, porch, dormer, gallery.
- `vabaohu-art.js` puts all of a tile into one mesh with the shared painted material, in short steps. The sails and the water wheel are meshes of their own.
- `vabaohu.js` is what goes on there, `vabaohu-rules.js` its rules, `vabaohu-talk.js` the words, `vabaohu-school.js` the lesson, `vabaohu-people.js` the guides, `vabaohu-plan.js` the plan (drawn from this table and the mapped ways in `vabaohu-ways.js`). The road signs to the gate are `signs` in the table.
- The mapped houses at these places give way (`replaced()` in `city.js`). The museum's working yard west of x −5935 stays as mapped.

To add a house: a row in `houses` with its place, turn, outline, height and use. `tests/vabaohu.test.mjs` says whether it stands on a way, in another house or in a pond.

## What there is to see

### Sassi-Jaani talu

West Estonia; at -5421, 727. Threshing-barn dwelling under one big hipped thatch, smoke kitchen of leaning poles (the first exhibit), sweep well. Source: object page `sassi-jaani-talu`, OpenStreetMap.

| House | Place (x, z) | Outline, m | Walls | Roof | Height, m |
|---|---|---|---|---|---|
| Sassi-Jaani rehielamu | -5415.4, 715 | 29.7 × 11.9 | log | thatch, hipped | 8.6 |
| Sassi-Jaani ait | -5448.6, 735.1 | 21.7 × 8.9 | log | thatch, hipped | 6.8 |
| Sassi-Jaani laut | -5425.8, 755.7 | 20.6 × 8.2 | log | thatch, hipped | 6.6 |

### Köstriaseme talu

West Estonia; at -5301, 703. Farm of a parish clerk: round yard, separate cattle yard. Source: object page `kostriaseme-talu`, OpenStreetMap.

| House | Place (x, z) | Outline, m | Walls | Roof | Height, m |
|---|---|---|---|---|---|
| Köstriaseme rehielamu | -5289, 690.9 | 23.7 × 10 | log | thatch, hipped | 7.6 |
| kostrilaut | -5322.4, 684.3 | 12.2 × 8.8 | log | thatch, hipped | 6.3 |
| kostrikook | -5318.7, 709.8 | 4 × 4 | log | thatch, hipped | 4.1 |
| kostririie | -5286.4, 719.9 | 7.1 × 5.4 | log | thatch, hipped | 5.1 |
| kostriait | -5298.8, 719.3 | 6.5 × 5 | log | thatch, hipped | 5.0 |

### Nuki saunikutalu

West Estonia; at -5246, 672. Cottager's house without a chimney. Source: object page `nuki-saunikutalu`, OpenStreetMap.

| House | Place (x, z) | Outline, m | Walls | Roof | Height, m |
|---|---|---|---|---|---|
| Nuki suitsumaja | -5244, 666.1 | 17.1 × 6.2 | log | thatch, hipped | 5.8 |

### Nätsi pukktuulik

West Estonia; at -5221, 493. Large post mill, its body nearly down to the ground, sails 8.4 m. Source: object page `natsi-pukktuulik`, OpenStreetMap.

| Mill | Place (x, z) | Kind | Body, m | Sail, hub to tip, m |
|---|---|---|---|---|
| Nätsi pukktuulik | -5215.5, 485.7 | post mill, foot of beams | 4.4 × 4.6 × 8.6 | 8.4 |

### Härjapea talu

North Estonia; at -5170, 566. Yellow boarded house of a well-off farm with a glazed porch and tiled roof. Source: object page `harjapea-talu`, OpenStreetMap.

| House | Place (x, z) | Outline, m | Walls | Roof | Height, m |
|---|---|---|---|---|---|
| Härjapea elumaja | -5166.2, 574.8 | 14.4 × 10.4 | flat boards | shingle gable | 7.7 |
| Kutsari rehealune | -5195.7, 547.2 | 10.9 × 9.4 | limestone | shingle gable | 6.4 |
| harjaait | -5217.3, 561.5 | 16.1 × 7.7 | log | thatch, hipped | 6.2 |
| harjalaut | -5208, 581.8 | 14.2 × 7 | log | thatch, hipped | 5.8 |
| harjasaun | -5145.7, 528.6 | 7.8 × 4.6 | log | thatch, hipped | 4.6 |

### Pulga talu

North Estonia; at -5117, 592. Limestone threshing room, two-storey storehouse, stone smithy. Source: object page `pulga-talu`, OpenStreetMap.

| House | Place (x, z) | Outline, m | Walls | Roof | Height, m |
|---|---|---|---|---|---|
| Pulga rehemaja | -5100.6, 585.8 | 26.7 × 11 | log and limestone | thatch, hipped | 8.3 |
| Pulga vahelikuga ait | -5129.5, 587.4 | 10.8 × 6.4 | log | thatch, hipped | 5.9 |
| Kahekorruseline ait | -5126.8, 567.9 | 6.3 × 3.6 | log | thatch, hipped | 6.5 |
| Pulga laut | -5092, 621.4 | 12.3 × 7.8 | log | thatch, hipped | 6.4 |
| pulgakook | -5136.5, 624.8 | 8.1 × 5 | limestone | thatch, hipped | 4.9 |
| pulgakuun | -5106.8, 621.6 | 6 × 4.7 | log | thatch, hipped | 5.0 |
| Pulga sepikoda | -5140.3, 645.3 | 7.9 × 6.1 | limestone | thatch, hipped | 5.5 |
| pulgakuun2 | -5143.4, 664.5 | 9.6 × 6.2 | log | thatch, hipped | 5.7 |

### Aarte kaluritalu

North Estonia; at -5143, 404. Small fisherman's farm above the shore. Source: object page `aarte-kaluritalu`, OpenStreetMap.

| House | Place (x, z) | Outline, m | Walls | Roof | Height, m |
|---|---|---|---|---|---|
| Aarte elamu | -5150, 408.2 | 14.1 × 5.5 | log | shingle gable | 4.9 |
| aarteait | -5141.1, 396.5 | 5.3 × 5 | log | thatch, hipped | 4.7 |
| aartelaut | -5133.4, 415.1 | 8.6 × 5.9 | log | thatch, hipped | 5.1 |
| Võrgukuurid | -5176.5, 378.5 | 7.2 × 4.3 | log | thatch, hipped | 4.4 |
| vergi | -5170.9, 386.6 | 8.6 × 4.6 | log | board gable | 4.5 |

### Kahala vesiveski

North Estonia; at -5594, 392. Watermill: limestone below, logs above, wheel and flume. Source: object page `kahala-vesiveski`, OpenStreetMap.

| House | Place (x, z) | Outline, m | Walls | Roof | Height, m |
|---|---|---|---|---|---|
| Kahala vesiveski | -5585, 392.3 | 11.7 × 8.1 | limestone, logs above | thatch, hipped | 7.2 |

### Ritsu talu

South Estonia; at -5850, 271. Cottager's threshing-barn dwelling. Source: object page `ritsu-talu`, OpenStreetMap.

| House | Place (x, z) | Outline, m | Walls | Roof | Height, m |
|---|---|---|---|---|---|
| Ritsu rehielamu | -5856.6, 278.7 | 13.1 × 9.7 | log | thatch, hipped | 7.0 |

### Rusi ostutalu

South Estonia; at -5830, 186. Farm bought for good in the 19th century, large closed yard. Source: object page `rusi-ostutalu`, OpenStreetMap.

| House | Place (x, z) | Outline, m | Walls | Roof | Height, m |
|---|---|---|---|---|---|
| Rusi rehetare | -5813.5, 175.8 | 20.6 × 11.4 | log | thatch, hipped | 8.0 |
| rusilaut | -5850.7, 180.7 | 15.5 × 8.3 | log | thatch, hipped | 6.3 |
| Rusi ait-tall | -5837, 162.4 | 14.9 × 5.9 | log | thatch, hipped | 5.3 |
| rusiait | -5828.7, 212.5 | 10.2 × 8.5 | log | thatch, hipped | 6.3 |
| rusikuun | -5791.8, 125.8 | 12.6 × 6.4 | log | thatch, hipped | 5.6 |

### Sepa talu

South Estonia; at -5555, 650. Village smith's small farm. Source: object page `sepa-talu`, OpenStreetMap.

| House | Place (x, z) | Outline, m | Walls | Roof | Height, m |
|---|---|---|---|---|---|
| Sepa elamu-laut | -5540.1, 659.2 | 12.8 × 7.3 | log | shingle gable | 5.6 |
| Sepa sepikoda | -5565.4, 641.6 | 9.1 × 5.3 | log | shingle gable | 5.1 |
| sepasaun | -5571.1, 634.4 | 4.4 × 2.6 | log | board gable | 3.4 |

### Setu Vanatalo

South Estonia; at -5853, 111. Closed yard of three long rows with high fences and gates between. Source: object page `setu-talu`, OpenStreetMap.

| House | Place (x, z) | Outline, m | Walls | Roof | Height, m |
|---|---|---|---|---|---|
| Setu Vanatalo | -5865.6, 99.2 | 20.5 × 6.6 | log | shingle gable | 5.7 |
| setuait | -5853.6, 90.2 | 28.6 × 6.4 | log | shingle gable | 5.7 |
| setulaut | -5875, 111.6 | 22.6 × 7.6 | boulder | shingle gable | 5.6 |

### Peipsivene maja

South Estonia; at -5838, 66. Peipus shore house with carved window frames and an onion garden. Source: object page `peipsivene-maja`, OpenStreetMap.

| House | Place (x, z) | Outline, m | Walls | Roof | Height, m |
|---|---|---|---|---|---|
| Peipsivene maja | -5825, 68.6 | 16 × 9.1 | log | shingle gable | 6.1 |

### Kalma tuulik

South Estonia; at -5922, 380. Dutch mill: eight-sided boarded tower, only the cap turns. Source: object page `kalma-tuulik`, OpenStreetMap.

| Mill | Place (x, z) | Kind | Body, m | Sail, hub to tip, m |
|---|---|---|---|---|
| Kalma tuulik | -5910.9, 372.1 | tower mill | 9.8 wide, 10.4 high | 9.6 |

### Kerase küün

South Estonia; at -5795, 381. Hay barn. Source: museum map, OpenStreetMap.

| House | Place (x, z) | Outline, m | Walls | Roof | Height, m |
|---|---|---|---|---|---|
| Kerase küün | -5794.6, 371.4 | 15 × 8.6 | log and upright boards | thatch, hipped | 7.0 |

### Jüri-Jaagu talu

Islands; at -5625, 204. Muhu farm behind dry stone walls, storehouse with patterned doors. Source: object page `juri-jaagu-talu`, OpenStreetMap.

| House | Place (x, z) | Outline, m | Walls | Roof | Height, m |
|---|---|---|---|---|---|
| Jüri-Jaagu rehemaja | -5645.1, 194.4 | 30.6 × 10.1 | log and boulder | thatch, hipped | 7.8 |
| Jüri-Jaagu ait | -5609.9, 193.2 | 22.9 × 7.7 | log | thatch, hipped | 6.3 |
| jurikook | -5617.2, 210.6 | 4.8 × 4 | boulder | thatch, hipped | 4.0 |
| jurikelder | -5597.6, 212.6 | 15.6 × 5.2 | boulder | shingle gable | 5.0 |
| jurilaut | -5611.2, 238.3 | 11.7 × 6.4 | boulder | thatch, hipped | 5.5 |

### Jaagu talu

Islands; at -5587, 309. Settler's small farm of the islands. Source: object page `jaagu-talu`, OpenStreetMap.

| House | Place (x, z) | Outline, m | Walls | Roof | Height, m |
|---|---|---|---|---|---|
| Jaagu rehemaja | -5593.8, 315.9 | 19.2 × 6.8 | log | thatch, hipped | 6.2 |
| Jaagu ait | -5578.8, 318.8 | 12.4 × 5.6 | log | thatch, hipped | 5.3 |
| jaaguraag | -5590.4, 301.1 | 5.8 × 4 | upright boards and boulder | thatch, hipped | 4.4 |
| jaagukuur | -5580.6, 302.4 | 5.4 × 4 | log | thatch, hipped | 4.2 |

### Roosta talu

Islands; at -5556, 199. Saaremaa farm with dry stone walls and a gate beam. Source: object page `roosta-talu`, OpenStreetMap.

| House | Place (x, z) | Outline, m | Walls | Roof | Height, m |
|---|---|---|---|---|---|
| Roosta rehemaja | -5548.4, 187.2 | 22.5 × 9.6 | log and limestone | thatch, hipped | 7.6 |
| Roosta ait | -5572.5, 210.2 | 10.9 × 6.8 | log | thatch, hipped | 5.9 |
| roostalaut | -5520.9, 209.6 | 15.9 × 8.4 | log | thatch, hipped | 6.4 |
| roostasaun | -5515.1, 188.6 | 6.3 × 4.8 | log | thatch, hipped | 4.6 |
| roostapaarg | -5543.6, 219.2 | 8.3 × 4.2 | limestone and log | thatch, hipped | 4.5 |

### Kolga talu

Islands; at -5540, 257. Hiiumaa farm with an L-shaped row of storehouses. Source: object page `kolga-talu`, OpenStreetMap.

| House | Place (x, z) | Outline, m | Walls | Roof | Height, m |
|---|---|---|---|---|---|
| Kolga rehemaja | -5526.6, 247.8 | 29.2 × 9.4 | log | thatch, hipped | 7.4 |
| Kolga ait | -5552.1, 262.3 | 8.1 × 5.5 | log | thatch, hipped | 5.1 |
| Aida-lauda rait | -5542, 283 | 37 × 7.7 | log | thatch, hipped | 6.2 |
| rait2 | -5561.4, 278.4 | 12 × 7.4 | log | thatch, hipped | 6.2 |
| kolgasaun | -5521.3, 273.8 | 10.2 × 6.4 | log | thatch, hipped | 5.3 |
| kolgakelder | -5503.6, 266.9 | 9.2 × 4.9 | boulder | thatch, hipped | 4.1 |
| kolgasepp | -5485.2, 247.4 | 5.7 × 5 | log | thatch, hipped | 4.3 |

### Vennastekoguduse palvemaja

Islands; at -5580, 203. Prayer house of the Moravian brethren. Source: object page `vennastekoguduse-palvemaja`, OpenStreetMap.

| House | Place (x, z) | Outline, m | Walls | Roof | Height, m |
|---|---|---|---|---|---|
| Vennastekoguduse palvemaja | -5590, 192.4 | 15.6 × 9.1 | log | thatch, hipped | 7.0 |

### Saarte tuulikud

Islands; at -5718, 235. Three post mills: Leedri and Kotlandi on stone cones, Sutlepa (1748) on beams. Source: object page `tuulikud`, OpenStreetMap.

| Mill | Place (x, z) | Kind | Body, m | Sail, hub to tip, m |
|---|---|---|---|---|
| Leedri tuulik | -5723.9, 207.5 | post mill, foot of stone | 3 × 3.4 × 5.4 | 6 |
| Sutlepa tuulik | -5722.6, 234 | post mill, foot of beams | 2.8 × 3.1 × 5 | 4.57 |
| Kotlandi tuulik | -5724.4, 262.8 | post mill, foot of stone | 3 × 3.2 × 5.2 | 5.4 |

### Ülendi tuulik

Islands; at -5438, 197. The smallest post mill, on a foot of crossed logs. Source: object page `tuulikud`, OpenStreetMap.

| Mill | Place (x, z) | Kind | Body, m | Sail, hub to tip, m |
|---|---|---|---|---|
| Ülendi tuulik | -5433.5, 189.6 | post mill, foot of crossed logs | 2.6 × 2.9 × 4.6 | 4.26 |

### Võrgumajad

Islands; at -5613, 130. Net sheds, eaves on posts. Source: object page `vorgumajad`, OpenStreetMap.

| House | Place (x, z) | Outline, m | Walls | Roof | Height, m |
|---|---|---|---|---|---|
| Võrgumajad | -5620.5, 119.6 | 6 × 5.9 | log | thatch, hipped | 4.7 |
| toomalouka | -5604.9, 125.5 | 5.9 × 5.5 | log | thatch, hipped | 4.5 |
| alvi | -5596, 135.5 | 6.6 × 4.4 | log | thatch, hipped | 4.3 |

### Hiidlaste rändpüügi maja

Islands; at -5663, 111. House for seasonal fishermen: two rooms, two chimneys. Source: object page `hiidlaste-randpuugi-maja`, OpenStreetMap.

| House | Place (x, z) | Outline, m | Walls | Roof | Height, m |
|---|---|---|---|---|---|
| Hiidlaste rändpüügi maja | -5669.8, 101.4 | 14 × 8.1 | log | thatch, hipped | 6.2 |

### Igaküla suurkaev

Islands; at -5581, 241. Village well: forked post 11 m, sweep 25 m, rod 15 m. Source: object page `igakula-suurkaev`, OpenStreetMap.

### Külakiik

Village green; at -5406, 217. Village swing, shelter for dances. Source: museum map, OpenStreetMap.

| House | Place (x, z) | Outline, m | Walls | Roof | Height, m |
|---|---|---|---|---|---|
| Kiigeplatsi varjualune | -5351, 246.5 | 25.2 × 11 | open, posts | thatch, hipped | 7.1 |
| kiigekuur | -5375.5, 233.4 | 7.5 × 4.9 | log | thatch, hipped | 4.5 |
| kiigeait | -5334, 262 | 8 × 3.6 | log | thatch, hipped | 3.9 |
| kaimla | -5326.9, 270.5 | 6.6 × 4.1 | upright boards | board gable | 3.7 |

### Kolu kõrts

Single buildings; at -5300, 603. Roadside inn: log rooms, a gallery on posts, a limestone stable. Source: object page `kolu-korts`, OpenStreetMap.

| House | Place (x, z) | Outline, m | Walls | Roof | Height, m |
|---|---|---|---|---|---|
| Kolu kõrts | -5312.5, 595.5 | 33.4 × 12.9 | log and boulder | thatch, hipped | 9.2 |
| kolutiib | -5325, 588 | 13.4 × 7.4 | log | thatch, hipped | 5.7 |

### Sutlepa kabel

Single buildings; at -5356, 458. Log chapel of 1699 with a ridge turret. Source: object page `sutlepa-kabel`, OpenStreetMap.

| House | Place (x, z) | Outline, m | Walls | Roof | Height, m |
|---|---|---|---|---|---|
| Sutlepa kabel | -5344.3, 451.1 | 15 × 9.4 | log | thatch, gable at one end | 8.2 |

### Kuie koolimaja

Single buildings; at -5560, 536. Red village school with a lattice porch. Source: object page `kuie-koolimaja`, OpenStreetMap.

| House | Place (x, z) | Outline, m | Walls | Roof | Height, m |
|---|---|---|---|---|---|
| Kuie koolimaja | -5559.4, 547.4 | 20.5 × 10.4 | flat boards | shingle gable | 6.7 |
| koolikuur | -5573.9, 534.9 | 5.7 × 3.2 | upright boards | board gable | 3.6 |

### Lau külapood

Single buildings; at -5458, 511. Village shop with a glazed porch. Source: object page `lau-kulapood`, OpenStreetMap.

| House | Place (x, z) | Outline, m | Walls | Roof | Height, m |
|---|---|---|---|---|---|
| Lau külapood | -5448.2, 502.3 | 12.7 × 8.8 | upright boards | shingle gable | 6.7 |

### Orgmetsa pritsikuur

Single buildings; at -5475, 481. Red fire shed with two gates and a hose turret. Source: object page `orgmetsa-pritsikuur`, OpenStreetMap.

| House | Place (x, z) | Outline, m | Walls | Roof | Height, m |
|---|---|---|---|---|---|
| Orgmetsa pritsikuur | -5480.9, 474.6 | 9.9 × 6.5 | upright boards | shingle gable | 5.3 |

### Kolhoosi korterelamu

Single buildings; at -5718, 561. Collective farm's block of four flats, silicate brick. Source: object page `kolhoosi-korterelamu`, OpenStreetMap.

| House | Place (x, z) | Outline, m | Walls | Roof | Height, m |
|---|---|---|---|---|---|
| Kolhoosi korterelamu | -5712.8, 549.6 | 18.9 × 9.7 | silicate brick | sheet gable | 8.3 |
| kolhoosikuur | -5716.5, 524.5 | 13.8 × 6.4 | silicate brick | sheet gable | 3.5 |

### Tehasemaja

Single buildings; at -5317, 861. Factory-made house of our time. Source: object page `tehasemaja`, OpenStreetMap.

| House | Place (x, z) | Outline, m | Walls | Roof | Height, m |
|---|---|---|---|---|---|
| Tehasemaja | -5317, 852 | 17 × 8.6 | upright boards | sheet gable | 8.0 |
| tehas2 | -5298.8, 843.3 | 16.1 × 4.8 | upright boards | sheet gable | 3.6 |

### Other houses

Gate, guards' and working houses, and the former summer manor. Source: OpenStreetMap, orthophoto, museum map.

| House | Place (x, z) | Outline, m | Walls | Roof | Height, m |
|---|---|---|---|---|---|
| Kassa ja muuseumipood | -5438, 836.7 | 25.6 × 10.4 | upright boards | shingle gable | 6.5 |
| Valvemaja | -5535, 792 | 19 × 8.6 | flat boards | sheet gable | 6.6 |
| valvekuur | -5512, 789.4 | 19 × 8 | flat boards | sheet gable | 5.4 |
| valvelaut | -5551.5, 800.2 | 13.1 × 7.9 | upright boards | shingle gable | 6.0 |
| hoidla | -5453.8, 801.3 | 5 × 4 | log | board gable | 3.8 |
| Šveitsi villa | -5396.3, 405.4 | 17.4 × 11.6 | log | sheet gable | 9.2 |
| villa2 | -5430.4, 377.7 | 14.6 × 11.6 | log | sheet gable | 6.4 |
| villa3 | -5356.9, 394.6 | 15.4 × 9.4 | log | sheet gable | 6.4 |
| villakuur | -5378.7, 381 | 15.7 × 5.8 | upright boards | shingle gable | 4.8 |
| villaait | -5443.1, 389.6 | 13.3 × 7.7 | upright boards | shingle gable | 5.2 |
| kuur7841 | -5852.5, 409 | 12.8 × 6 | upright boards | board gable | 4.9 |
