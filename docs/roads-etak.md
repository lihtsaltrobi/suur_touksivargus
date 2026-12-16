# Roads: ETAK and teeregister compared with OSM (B847)

Checked on 2026-12-16 from the VM with curl. Sample areas: Tallinn centre, game x −950…550 m and z −650…1850 m (office, Toompuiestee, Pelgulinn, Tulika roundabout), and Rapla, 2.3 × 2.3 km around the station. The OSM side is the bundled `server/cities.bin` (Geofabrik, 2026-12-16). Scripts used for the numbers are not part of the game. `tools/pack-widths.mjs` is the only tool kept.

## Sources

| | ETAK roads (Maa- ja Ruumiamet) | Eesti teeregister (Transpordiamet) |
|---|---|---|
| Access | WFS 2.0 `https://gsavalik.envir.ee/geoserver/etak/ows`, layers `etak:e_501_tee_j` (axes) and `etak:e_501_tee_a` (areas). GeoJSON output, CQL filters, 5000 features a request. Full downloads at [geoportaal.maaruum.ee p609](https://geoportaal.maaruum.ee/est/Ruumiandmed/Eesti-topograafia-andmekogu/Laadi-ETAK-andmed-alla-p609.html): `ETAK_EESTI_GPKG.zip` 1.45 GB, `ETAK_Eesti_SHP_transport.zip` 180 MB, both dated 2026-12-14. | WFS 1.1.0 `https://teeregister.mnt.ee/290424/wfs`, MapServer, GML 3.1 only, posList as northing easting. Layers include `teeosa` (axes), `n_katlai` (pavement and carriageway width), `n_soidurada` (lanes), `n_kate`, `n_sild`, `n_ristmik`. The INSPIRE mirror at inspire.geoportaal.ee is listed as broken. |
| Licence | [Maa- ja Ruumiamet open data licence](https://geoportaal.maaamet.ee/avaandmete-litsents), attribution required | CC BY 4.0 ([andmed.eesti.ee](https://andmed.eesti.ee/datasets/eesti-teeregister)) |
| Fields of use | `laius` (width, whole metres), `teekate` (surface), `liiklus` (one-way), `tyyp` (main road, street, path, cycle path), `nimetus`, `a_tasand`/`l_tasand` (level at each end), `tee` (register road number) | `katlai` (paved width), `slai` (carriageway width), `muldlai`, lanes and direction in `n_soidurada` |
| Edits | geometry mostly 2016–2025, attributes to 2025 | `n_katlai` in Tallinn edited 2021-09, Rapla 2018–2025 |

All lanes requests (`n_soidurada`) returned no features, even for a 30 km box around Tallinn. Lane counts are not public.

## Geometry and coverage

Distances from points every 5 m along OSM ways to the nearest ETAK axis of the same kind, counted when within 15 m.

| | Tallinn | Rapla |
|---|---|---|
| OSM streets ≥ 5.5 m to ETAK, median / p90 | 0.6 / 3.8 m | 0.4 / 1.1 m |
| same to teeregister `teeosa` axes | 0.6 / 3.7 m | 0.4 / 1.3 m |
| all OSM car ways within 3 m of ETAK | 73 % | 92 % |
| Hausdorff per matched way, median / p90 | 11 / 14.5 m | 3.9 / 14.2 m |
| OSM car ways, km / of which not in ETAK | 106.7 / 31.0 | 33.4 / 5.5 |
| ETAK car axes, km / of which not in OSM | 58.7 / 2.0 | 27.5 / 1.2 |
| OSM paths, km / of which not in ETAK | 95.6 / 55.4 | 12.7 / 3.7 |
| ETAK paths, km / of which not in OSM | 25.4 / 0.4 | 10.8 / 2.7 |

Main streets agree to about half a metre. Larger distances are at divided roads. OSM maps the two carriageways of Toompuiestee, Endla and Tulika separately, while ETAK often has one axis with the full width. The per-way Hausdorff picks up those cases and short service roads next to streets. OSM has more of what the game uses: parking aisles, driveways, service roads and paths that ETAK leaves out. ETAK adds almost nothing that OSM lacks.

Tulika roundabout: OSM ring radius 10.6 m, ETAK 10.9 m, centres 1.0 m apart. The EESTIFOTO orthophoto shows an island of about 5.5 m radius and an outer kerb at about 10.5–11 m. Neither source is clearly more accurate. ETAK gives the ring `laius` 12, which is wrong: the ring carriageway is about 5 m. Of the five rings OSM has in the Tallinn sample, ETAK has two.

## Topology, names, bridges

* Car-way ends not touching another car way: OSM 26 % in Tallinn and 23 % in Rapla, ETAK 7 % and 14 %. OSM's loose ends are mostly driveways and service roads that end at buildings. The game's traffic network already copes with them.
* Names: ETAK names 79 % of car axes in Tallinn, OSM 26 % of car ways. The difference is mostly unnamed service roads. Named streets have names in both.
* Bridges: OSM marks 4 bridge ways in the Tallinn box and 16 in Rapla. ETAK has only end levels (`a_tasand`/`l_tasand`), with 14 non-zero in Tallinn and none in Rapla, so the Rapla river bridges would be lost.
* Switching geometry would mean re-attaching OSM names, bridges, paths and service roads to ETAK lines. That needs a conflation step for little gain in accuracy.

## Width

Width compared every 10 m along OSM car ways. OSM gives only a class: path 2, service 4, residential 5.5 and other 7.

| | Tallinn | Rapla |
|---|---|---|
| ETAK width on OSM 7 m roads, p10 / median / p90 | 6 / 10 / 15 | 5 / 8 / 10 |
| ETAK width on OSM 5.5 m roads | 5 / 7 / 9 | 3 / 4 / 6 |
| teeregister `slai` exactly 7.0 m | 63 % of segments | 4 % |
| ETAK vs teeregister `slai`, within 1 m | 57 % | 67 % |

Teeregister `slai` in Tallinn is a 7 m placeholder: Toompuiestee, Endla, Pärnu mnt and Tulika are all 7.0. `katlai` there includes junction and parking areas, up to 34 m on Pärnu mnt. In Rapla the register and ETAK agree.

On the EESTIFOTO orthophoto, Toompuiestee at the office is about 14–15 m wide. ETAK gives 15 m. OSM gives two 7 m carriageways.

## Decision

* Geometry, names, bridges, paths and roundabouts stay OSM. ETAK is not more accurate where both have a road, and it has less of what the game uses.
* Teeregister is not used. Its widths are placeholders in Tallinn and lanes are not published.
* ETAK `laius` is used for one attribute: streets of 5.5 m or more get wider when most of their length lies within 3 m of a parallel ETAK axis that is at least 1 m wider. `server/widths.json.gz` holds 31,500 ETAK axes of 6 m or more around the 18 rail areas, 590 kB. `server/widths.mjs` applies it to bundled and live OSM tiles.
* Guards: never narrower, because traffic and pavements depend on the OSM class. At most 18 m. One-way ETAK pieces count at most 8 m. Roundabouts are skipped. A way grows only up to the next parallel way beside it, so a separately mapped carriageway does not cover its twin.

Result: 30 % of street pieces of 5.5 m or more in central Tallinn are widened, mostly by 1–2 m: Paldiski mnt 9, Tehnika 8–9 and Kalamaja streets 8. The same share in Rapla is 28 %. Viljandi mnt becomes 10 m. Toompuiestee stays two 7 m carriageways. Parallel road overlaps in the Tallinn sample went from 59 to 64 long segments. Matching takes about 4 ms per tile.

Not done: narrowing Rapla's 3–4 m residential streets. That would remove traffic and pavements from them. If wanted, it needs a separate visual width that is not tied to the road class.

Rebuild: `node tools/pack-widths.mjs YYYY-MM-DD` with the retrieval date. It takes about 20 s over the WFS.
