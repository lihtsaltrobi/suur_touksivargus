# Tallinn city model bridges

The [Tallinn 3D city model](https://gis.tallinn.ee/linnamudel/) supplies visible structural details. [The service list](../tools/i3s-bridges.txt) identifies all 34 ArcGIS I3S layers. The game supplies the surface, deck height, junctions, markings, collision, abutments and clearance below. It also supplies the complete fallback bridge at quality 2–4 and while data is missing. No model asphalt is drawn.

## Survey

Of the 29 layers in the table, 25 supply visible details. The other five layers in the service list are also in use.

* **1 Pirita tee, 3 Lükati tee and 28 Pae park** keep their individual fits to the mapped bridge ways.
* **2 Lükati ski bridge** uses the timber arch, ties, railings and edge strips around the continuous game trail. The model's own floor is omitted. No preview switch is needed.
* **8 Varraku** at 6613, −297 uses the road fitting below (0.12 m, 0.97°, −0.15 m). Its rails follow the current deck edges and its girders stop short of the approaches.

Coordinates are metres in the game, x east and z south. Each row gives the source centre and the discrepancy **before** fitting to the closest suitable deck. The three numbers are plan distance in metres, acute heading difference in degrees and signed height difference in metres (model minus game). Height uses the upper reference surface near midspan, or the feature maximum if there are no vertices there. It includes differences in crown and track bed. These are registration measurements, not engineering accuracy. Values separated by a slash follow span order. A marked bridge way alone does not guarantee a usable raised deck.

| Layer | x, z | m · ° · m | Deck and visible result |
|---|---|---|---|
| 4 Pärnu mnt | 435, 2141 | 0.45 · 0.08 · −0.25 | Measured deck. Outer rails, girders and 22 clear piers across three tiles. |
| 5_18 Juhan Smuuli I and II | 5196, −163 / 5175, −161 | 0.99 · 0.00 · −0.06 / 0.00 · 0.62 · +0.26 | Two decks. Rails and beams on both. |
| 6 Pae | 4758, −79 | 0.29 · 0.32 · −0.08 | Footbridge. Solid lower sides, rails and beams. |
| 7 Saarepiiga | 6230, −270 | 0.44 · 1.82 · +6.90 | Out. The path runs about 0.5 m above the ground at the crossing. The model would stand a storey above it. |
| 9_17 Nehatu I and II | 10264, −801 / 10258, −822 | 1.42 · 1.45 · +3.02 / 2.63 · 1.32 · +2.70 | Separate bridge ways. Each has its own railings and eight girders. |
| 10 Miina Härma | 5791, −226 | 0.21 · 0.42 · −0.04 | Measured deck. Rails and beams. |
| 11 Asunduse | 2909, 684 | 0.33 · 0.43 · 0.00 | Footbridge. Green balustrades and beams. |
| 12 Lindakivi | 5510, −202 | 0.57 · 0.73 · +2.88 | Path deck. Rails only to preserve the limited headroom. |
| 13 Võidujooksu | 4340, 155 | 0.51 · 0.31 · +0.06 | Measured deck. Parapets and girders across three tiles. |
| 14 Pallasti | 3643, 341 | 1.54 · 0.41 · +0.01 | Measured deck. Rails and girders. |
| 15 Peterburi tee railway crossing | 5249, 1143 / 5246, 1132 | 0.04 · 1.22 · +1.61 / 0.68 · 0.80 · +1.61 | Two short road decks across the tile boundary. Outer rails and girders over the track. |
| 16 Iru | 9456, −2324 | 0.54 · 0.41 · +2.27 | Bridge way. Rails at the outside of the pavements, girders below. |
| 19 Mustakivi | 7505, −509 / 7520, −515 | 1.18 · 0.45 · +0.14 / 0.69 · 1.11 · +0.09 | Two decks. Match each half of the single BIM slab separately, keeping the inner barriers. |
| 20 Nehatu footbridge | 10253, −895 | 0.33 · 0.16 · +4.00 | Path deck. Rails and two longitudinal beams follow the game's lower profile. |
| 21 Raadiku | 8356, −653 | 0.23 · 0.05 · +0.09 | Measured deck. Rails and girders. |
| 22 Tihniku | −5335, 6074 | 2.04 · 1.15 · +0.08 | Measured deck. Rails and girders. |
| 23 Rahumäe | −1324, 5364 | 0.13 · 0.15 · +6.04 | Out. The path follows the terrain at the crossing. No high deck for the model. |
| 24 TPI, Nõmme | −2856, 5474 | 0.08 · 0.56 · +0.57 | Handrails and crossbeams under the yellow box. Retain the game's inclined legs and Mente et Manu lettering. |
| 25 Paldiski mnt | −617, 486 | 2.96 · 2.33 · +0.03 | Railway bed. Girders and rails extend to the shifted abutments. |
| 26 Endla | −506, 1142 | 0.23 · 0.12 · −0.03 | Railway bed. Girders, rails and median support. |
| 27 Järve footbridge | −445, 4012 | 0.04 · 0.51 · +3.32 | Out. A lorry clips through the low end of the current path over Tammsaare tee. The trial railing intersects the trailer. |
| 29_30_31 Ülemiste | 3002, 1650 / 3015, 1673 / 2939, 1572 and 2942, 1581 | 0.27 · 0.76 · −0.13 / 0.70 · 0.46 · +0.14 / 0.63 · 0.36 · +0.08 and 1.26 · 0.66 · +0.07 | Railway bed, adjoining road and upper Peterburi viaduct. |
| 32 Järve viaduct | −209, 3945 | 0.02 · 1.16 · +0.15 | Broad Pärnu mnt deck. Edge rails. |
| 33 Järve railway bridge | −404, 3996 | 0.34 · 0.31 · −0.09 | Railway bed. Girders and rails. Source piers conflict with traffic below. |
| 34_35 Viadukti I and II | 1724, 2125 / 1747, 2156 | 0.08 · 0.01 · −0.27 / 0.73 · 0.02 · −0.18 | Two railway beds. Rails on both, girders on I. |
| 36 Noblessner | −345, −1394 | 1.18 · 1.32 · +0.62 | Short road deck. Rails on the exposed section only. |
| 37 Kopli | −3472, −2240 | 2.75 · 0.93 · +2.10 | Out. The road sits about 0.4 m above ground. A single wide superstructure would span separate paths and tram alignment. |
| 39 Smuuli viaduct | 6106, 1824 | 1.75 · 0.05 · +2.02 | Road deck over the railway. Towers, stays, edge members, rails and girders. |
| 40 Õismäe ring | −4954, 1740 / −4950, 1746 | 0.88 · 1.65 · +0.05 / 0.27 · 3.24 · +0.07 | Outer guardrails on the central 120 m of the curved dual carriageway. The ramps retain the game's barriers. |

## Packing and placement

Run `node tools/pack-bridges.mjs` at the repository root with the elevation cache available (`ELEVATION_DB` defaults to `elevation.sqlite`). Set the OS temporary directory to the download cache first. The tool reads the uncompressed I3S leaves, projects their offsets from each node's centre and selects structural members by feature ID. The IDs and paint in `tools/fit-bridges.mjs` are specific to these source revisions. Recheck them when the city republishes a layer.

1. The principal direction of the two outer rails comes from their pooled within-rail covariance. This avoids mistaking a wide or skewed slab for a transverse bridge. Split a common slab at its centre for paired one-way roads. For the long curved interchange, measure a local chord over the crossing.
2. Compare the projected midpoint with the closest point on candidate deck lines, allowing reversal. Road matches must be within 4 m in plan, 4° in heading and 4.1 m vertically. Railway beds allow 5 m, 4° and 1 m respectively. Missing matches fail the build. Visual inspection still matters, especially where a path has the right plan but no usable clearance.
3. Use the same joined streets, deck sections, side openings and tile ownership as the renderer. Flatten the handrail profile and clip triangles at section boundaries. The outside edge follows the actual pavement width, including changes along the span. Rail beds extend to the same shifted abutments as the tracks. Check support footprints against the lanes and tracks below both when packing and on the client.
4. Store local lengths and heights as centimetres, with successive differences for positions and short indices before gzip. The manifest in `public/bridge-fits.js` identifies the matched line, width and covered sections. The section bits select each rail (1 and 2), girder (4) and replacement of a procedural pier (8). No scene files or textures ship to the browser.
5. On a near tile build, recheck the line, openings and supports before replacing any detail. Map the local vertices onto the current deck and merge the pieces into one indexed mesh with a shared vertex-colour material. If a check fails, the whole tile keeps its normal details. There is no per-frame fitting.

## Fit check

The current pack contains 39 tiles, 784,205 bytes in total, with a largest response of 80,932 bytes. All 39 tiles passed the client attachment check against the joined streets. At 1,882 road and path railing section ends, the outer kerb vertices were within 6.6 mm horizontally and 0.3 mm vertically of their intended positions on the game deck. This measures the effect of packing and placement. It says nothing about the surveyed accuracy of the underlying street map, individual supports or water levels.

