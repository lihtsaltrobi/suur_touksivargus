# Art direction

The game should look like a sunny storybook model of Estonian towns: stylised, warm and easy to read from a moving car. Lonely Mountains: Downhill is the closest reference for clean low-poly forms readable at speed, with one palette and one grade for each level. Townscaper and A Short Hike are the references for warm, limited colour with detail only where surfaces meet. Firewatch is the reference for a strong colour key for each time of day and fog that blends the distance into the sky. Following TF2 more than Overwatch, every view needs a clear light–mid–dark structure and calm areas between the busy ones.

The audit shots of 21.12.2026 are kept outside the repo, in `stv-wt/_briefs/art-audit/`. Rerun them with `dev/shots.mjs` using the spots `kesklinn-street`, `chase-narva`, `kalamaja-side`, `panel-block`, `old-town-wall`, `kadriorg-park`, `junction-lights` and `car-park-rear`.

## Palette (sRGB hex, base colour before lighting)

| Family | Day | Golden hour (20:30–21:30) | Night | Rain |
|---|---|---|---|---|
| Asphalt | `#4d4c4a` new, `#62605b` worn. Use warm neutral asphalt, not blue | as day | `#2c2d33` | `#34353a`, glossy |
| Markings | `#ece7da` (off-white) and `#e8c04a` | | | |
| Pavement / kerb | `#aaa59b` / `#bfbab0` | | | |
| Grass | `#7c9e58` lit, `#56794a` shade, `#a5a46c` dry. Keep saturation ≤ 45 % | | | |
| Tree crowns | Two tones per crown: `#5d8c3c` low, `#94bd57` top. Spruce `#2f5a3e` | | | |
| Plaster walls | `#efe6d2` `#e8d0a2` `#dca684` `#b8c6ad` `#adc2cf` | | | |
| Panel / concrete | `#d8d3c8` `#c4c0b6` | | | |
| Old Town stone | `#c9b89b` `#a8987e` | | | |
| Roofs | terracotta `#b8523a`, slate `#4a4f55`, copper `#5f9a83` | | | |
| Sky zenith → horizon | `#4a8fd8` → `#d4e6ef`. Fog colour = horizon colour | `#4b5aa0` → `#f0a86e`; sun glow `#ffb877` | `#0c1430` → `#1e2848` | `#7f8b97` → `#b9c2ca` |
| Key light | `#fff1d6` | `#ffbf78` | moon `#9fb0d8`, weak | `#dfe4ea`, soft |
| Shadow / fill tint | `#6f86b8` at about ⅓ of key | `#6a5a8f` | about 1/10 of the day fill | `#8d97a3`, flat |
| Emissive | windows `#ffd59a`, sodium lamps `#ffb45e`, LED lamps `#e4ecff`, neon only on signs | | | |

Every new colour must sit next to one of these. A new hue needs a reason and belongs in this table.

## Value and lighting

- Squint test: sky lightest, walls in the light mid-light, roads and shaded walls mid-dark, and only windows, lamps and lights at the extremes. Keep two adjacent large surfaces at least about 15 % apart in value.
- By day the key:fill ratio is about 3:1. The shaded side of a building is visibly darker and a little cooler, not just greyer. Hue-shift shadows towards blue-violet and lit faces towards warm, but don't overdo it.
- Night means pools of light in darkness. Unlit ground goes near-black blue, and lamps, windows and headlights carry the frame. Daytime fill must not stay on at night.
- Depth: fog and aerial perspective fade the distance to the horizon colour. Far buildings are only silhouettes in the fog colour, never white boxes.
- Golden hour and dusk are the best-looking states we have (audit shots 9–10). Use them as the reference mood when tuning day.

## Shapes

- No knife-edge boxes at eye level. Chamfer or bevel the edges of everything under 5 m (cars, kerbs, bollards, benches, signs) by 3–8 cm, and the corners and eaves of buildings by 10–20 cm, so that each edge catches a highlight line. A shader edge highlight is an acceptable substitute where geometry is too costly.
- Exaggerate what matters for reading: slightly bigger wheels and lamps, chunkier roofs and cornices, crowns built from 3–5 clumped lobes instead of one faceted ball.
- Stay consistent within each family of objects: flat-shaded facets for vegetation and rocks, smooth or bevelled for man-made objects. Never mix the two on one object.

## Materials

- Flat colour, plus a large soft gradient (darker at the foot, with contact shadow at the base), plus at most one subtle texture with a value amplitude of 8 % or less. Fine detail must not shimmer at chase distance: nothing finer than about 1 cycle per 10 px, and mipmap everything.
- No photographic textures. The aerial orthophoto on the ground (`city.js` `paintGround`) breaks the style. Use land cover, paths and a soft noise instead.
- Glass and car paint get a cheap sky reflection (environment or matcap) and a Fresnel rim. Use emissive only for real light sources.

## Detail density

Put detail where the eye is, at 0–4 m above the street: shop fronts, doors, kerbs, signs, plinths. Upper floors need rhythm but less detail. Lawns and plain walls are rest areas and should be left calm. Near tiles carry the detail, and far tiles fade to silhouette.

## Effects (juice)

These exist and must stay readable: skid marks (`skids.js`), sparks (`sparks.js`), tyre smoke, dust and water (`puffs.js`), rain splashes and puddles, wet streets, speed FOV (`lean.js`), shake (`shake-rules.js`) and hit-stop (`hitfx.js`, strong setting). Still wanted: speed streaks at high speed, a dust puff when a car hops a kerb or lands, debris and glass on a crash, spray behind cars in rain, and light trails or bloom on wet asphalt at night. Effects should scale with speed and impact and be quick: under 0.3 s for a hit, and a shake of a few px, not the whole screen.

## Post-processing and grade

The order is fog/aerial → bloom (emissive only, not sunlit walls) → tone map → **one LUT for each time of day and weather** (day, golden, night, rain), blended by `daylightAt` and the weather → a subtle vignette. The LUT replaces the CSS `saturate()/contrast()` in `grading.js`. Keep grading-only changes in the LUT files, not in material colours. Never push saturation above the palette.

## Checklist before posting a graphics row's before/after

1. Take shots with `node dev/shots.mjs` and `--before baseline` at noon and dusk, plus night or rain if the change touches light. Include at least `chase-narva`, `kalamaja-side` and one overhead spot (`old-town-wall` or `kadriorg-park`).
2. Squint or blur the after shot: the light–mid–dark structure is still clear, and the change has not added a value or hue outside the palette.
3. Look for new noise or shimmer, such as texture moiré, specks or flicker, at 100 % and at half size.
4. Check that the edges, contact shadows and the fog-to-sky blend still hold, with no hard line where built tiles meet the skyline.
5. Name the tier (`quality` in `*-shots.json`, 0 = Kõrge) and state the cost: draw calls and triangles from `*-shots.json`, plus CPU build time if geometry changed. The game is CPU-bound on the 780M.
