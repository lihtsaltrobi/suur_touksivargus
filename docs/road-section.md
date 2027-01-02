# What a road is made of across (B2448)

One rule for every road outside the towns: `public/road-section-rules.js`. The server says what road it is (`way.sec`), how wide (`way.width`) and where the national map has a ditch (`way.sides`); all the rest follows from that. A town's street has no `sec` and stays as it was.

## Where the numbers of a road come from

`tools/pack-road-sections.mjs` takes each road of the archives once, finds the road axis of ETAK along it (Maa- ja Ruumiamet, open data, layer `E_501_tee_j`: kind, width, surface) and strings the pieces into whole roads as a driver goes on (`pairs()` in `server/curves.mjs`). Then it says one answer for the road:

- **Width**: the one that is right for most of it. A change has a price, so it stays only where the real road is as wide for some hundred metres or more; it is cheaper at a junction and where a settlement begins, and dearer where the middle line would begin or end.
- **Carriageways** of a divided road, two lines of one name side by side: each has its own asphalt, at most as wide as the lines lie apart less 1 m. ETAK gives some of them the width of both (on 96 of its 434 km of paired axes it is wider than the axes lie apart); there the lanes decide, 9 m for two. One axis for both lines is halved. `dev/road-twins.mjs` counts where they still lie on each other.
- **Whose an axis is**: the line's that lies nearest to it, so a slip lane does not get the highway's width.
- **Stairs**: a road is held in where it would reach the measured ground of a stair (`server/stairs.json.gz`).
- **Surface**: a stretch under 250 m of another kind is none.
- **Ditches**: the share of each side with a ditch of ETAK (`E_203_vooluveekogu_j`) within 12 m.

`server/road-sections.mjs` lays that on the tiles' ways. Before, OpenStreetMap gave a width by class only (7 m, or 5.5 for a residential street), and some tiles widened it by themselves. The file goes by the archives: after packing them anew, run the tool again; until then tiles that differ fall back to the old widths.

The highways' height lines (`highways.json.gz`) get the width of the road on them from `server/highway-widths.json.gz`, made by the same tool.

## The measures

| | main (põhi) | secondary (tugi) | side (kõrval) | no number |
| --- | --- | --- | --- | --- |
| width, most common (ETAK) | 9 to 12 m | 8 to 10 m | 6 to 8 m | 3 to 6 m |
| edge's line | whole | 1 m and 2 m gap | the same, from 6 m | none |
| middle line | 3 m and 9 m gap, from 7 m | the same | the same | the same |
| gravel beside the asphalt | 1 m | 0.9 m | 0.7 m | 0.5 m |
| ditch the map has: depth | 0.95 m | 0.8 m | 0.7 m | 0.55 m |
| no ditch on the map | a dip of 0.3 m | the same | the same | none |

The lane, out to the edge's line: 3.75 m from 10 m of asphalt, 3.5 from 9, 3.25 from 8, 3.0 from 7.

Sources:

- *Riigiteede liikluskorralduse juhend* OT_018_J1 (Transpordiamet, 19.01.2023): under 7.0 m of asphalt only the edges are painted (1.2.2); a line along the road begins and ends at a logical place, a junction or the limit of a settlement (2.1.7); lanes by width (table III-1.3a); edge lines by kind of road (table III-2.2a): whole (911) on a main road, 921a on the others.
- The regulation on road markings: 921 is a dash three times shorter than its gap, 921a 1 m and 2 m, 15 cm wide.
- *Ristlõike juhend* KT_025_J13 (Transpordiamet, 27.07.2022): lanes 3.0 to 3.75 m and paved shoulders 0.5 to 1.0 m by kind and traffic (tables 3 and 4), an extra gravel shoulder of 0.5 m or more, a change of width over 50 to 100 m (3.5).
- *Tee projekteerimise normid*: slopes of a ditch no steeper than 1:3 on the bigger roads, 1:1.5 to 1:2 in a cutting.

The depth of a ditch and the dip where the map has none are chosen by eye, not measured: ETAK has a ditch's line and no depth.
