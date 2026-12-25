# Art direction

The game should look like a sunny storybook model of Estonian towns: stylised, warm and easy to read from a moving car. Lonely Mountains: Downhill is the closest reference for clean low-poly forms readable at speed, with one palette and one grade for each level. Townscaper and A Short Hike are the references for warm, limited colour with detail only where surfaces meet. Firewatch is the reference for a strong colour key for each time of day and fog that blends the distance into the sky. Following TF2 more than Overwatch, every view needs a clear light–mid–dark structure and calm areas between the busy ones.

The audit shots of 21.12.2026 are kept outside the repo, in `stv-wt/_briefs/art-audit/`. Rerun them with `dev/shots.mjs` using the spots `kesklinn-street`, `chase-narva`, `kalamaja-side`, `panel-block`, `old-town-wall`, `kadriorg-park`, `junction-lights` and `car-park-rear`.

## Palette (sRGB hex, base colour before lighting)

| Family | Day | Golden hour (20:30–21:30) | Night | Rain |
|---|---|---|---|---|
| Asphalt | `#4d4c4a` new, `#62605b` worn. Use warm neutral asphalt, not blue (same luminance as the old `#454b60`) | as day | Use the same dry base at night | Same base; wetness darkens and glosses it once (`wet-rules.js`). Lamps leave soft streaks weaker than the lamp, only a hint on a damp road, never burnt out (`wet-reflect-rules.js` GAIN) |
| Markings | `#ece7da` (off-white) and `#e8c04a` | | | |
| Pavement / kerb | `#aaa59b` / `#bfbab0` | | | |
| Grass | `#7c9e58` lawn, `#56794a` woodland floor, `#a5a46c` dry. Let lighting supply shade. Keep saturation ≤ 45 % | | | |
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

- Hierarchy: the player, the next conflict and the next turn get first claim on contrast, in that order. Reserve the brightest small reds and yellows for traffic and feedback. Background planes may merge.
- Squint test: at half size you can trace the lane through shadow and pick out the pedestrian and the brake lights. Sky lightest; only windows, lamps and lights at the extremes.
- Don't deepen shadows globally: shade on asphalt is already about 8:1 to sun on screen (audit shot 8). Fix lost silhouettes (tyres, dark cars in shade) and keep the cool bounce. Note quality 0 uses a sky probe, not the hemisphere fill (`light-rules.js`, `skylight-rules.js`).
- Shade is not one flat tone (B1769, `ao.js`, `DEPTH` in `ao-rules.js`): the sky's light in it goes from 0.4 deep in a narrow street to 1.6 across from sunlit ground, a little cooler and a little warmer; sunlit places stay as they are and the shade keeps about the same brightness on the whole.
- Give each district a dominant material and one recurring accent (Kalamaja timber with teal balcony bands, Narva mnt cooler glass, Old Town plaster and terracotta).
- Night means pools of light in darkness. Unlit ground goes near-black blue, and lamps, windows and headlights carry the frame. Daytime fill must not stay on at night. Since B1716 the deep night (`light-rules.js` `deep`, from 21:00 to full at 22:00) keeps 72 % of the old night fill (a third of the day's: lawn, kerb and asphalt must stay apart where no lamp stands) and half the moon, the exposure no longer lifts it, and lamp pools multiply the ground twice (`night-rules.js` `POOL`); people and cars keep a small floor and rim of their own (`car-shine-rules.js` `FIGURE`). Main roads and the towns' named streets have a lamp about every 34 m (`road-lamps.js`), and a dim warm band (`GLOW`) lies low over the roofs. Night pictures need a `player` in the spot, or no lamp is lit near the camera.
- Depth: fog and aerial perspective fade the distance to the horizon colour. Far buildings are only silhouettes in the fog colour, never white boxes.
- Golden hour and dusk are the best-looking states we have (audit shots 9–10). Use them as the reference mood when tuning day.

## Shapes

- Bevel selected near silhouettes where a highlight explains form (the player's car first, street furniture at eye level); keep distant edges quiet. Blanket bevels add tile build work and sparkling edges. Kerbs already fake a 3 cm roll (`ground-detail-rules.js`).
- Exaggerate what matters for reading: slightly bigger wheels and lamps, chunkier roofs and cornices, crowns built from 3–5 clumped lobes instead of one faceted ball.
- Stay consistent within each family of objects: flat-shaded facets for vegetation and rocks, smooth or bevelled for man-made objects. Never mix the two on one object.

## Materials

- Flat colour, plus a large soft gradient (darker at the foot, with contact shadow at the base), plus at most one subtle texture with a value amplitude of 8 % or less. Fine detail must not shimmer at chase distance: nothing finer than about 1 cycle per 10 px, and mipmap everything.
- No photographic textures. The ground is painted from the land cover with soft, wavy borders and a mown verge along carriageways (`ground-paint-rules.js`, B1714), stone between the houses of the old towns (B1276), with calm masses of lusher and drier grass some 85–130 m across (B1775); no texture may be laid so that its repeat can be read; the aerial photo stays only as an A/B (`localStorage.groundPhoto='1'`).
- Glass and car paint get a cheap sky reflection (environment or matcap) and a Fresnel rim. Use emissive only for real light sources.

## Detail density

Put detail where the eye is, at 0–4 m above the street: shop fronts, doors, kerbs, signs, plinths. Upper floors need rhythm but less detail. Lawns and plain walls are rest areas and should be left calm. Near tiles carry the detail, and far tiles fade to silhouette.

## Effects (juice)

These exist and must stay readable: skid marks (`skids.js`), sparks (`sparks.js`), tyre smoke, dust and water (`puffs.js`), rain splashes and puddles, wet streets, speed FOV (`lean.js`), shake (`shake-rules.js`) and hit-stop (`hitfx.js`, strong setting). Still wanted: speed streaks at high speed, a dust puff when a car hops a kerb or lands, debris and glass on a crash, spray checked against wet roads during acceleration and braking, and light trails or bloom on wet asphalt at night. Effects should scale with speed and impact and be quick: under 0.3 s for a hit, and a shake of a few px, not the whole screen.

## Post-processing and grade

Keep tone mapping before brightness-based bloom, and the exposure before the tone mapping (B1209: `exposure.js` through `view.js`), never as a CSS brightness over the finished picture, which greys burnt-out whites instead of bringing out what is on them. Preserve wet glints, health feedback and the direct-render fallback (all post off). Fix colour in the palette and materials first; trial a per-time-of-day LUT only if the existing grade (`grading.js`) cannot hit the approved frames, and measure its GPU cost on the 780M. Never push saturation above the palette.

## Checklist before posting a graphics row's before/after

1. Take shots with `node dev/shots.mjs` and `--before baseline` at noon and dusk, plus night or rain if the change touches light. Include at least `chase-narva`, `kalamaja-side` and one overhead spot (`old-town-wall` or `kadriorg-park`).
2. Squint or blur the after shot: the light–mid–dark structure is still clear, and the change has not added a value or hue outside the palette.
3. Look for new noise or shimmer, such as texture moiré, specks or flicker, at 100 % and at half size. Frozen shots hide overlays and motion: also drive the same turn at 30 and 80 km/h with HUD and grade visible, crossing a shadow and braking in rain, and compare frame-time spikes and tile build times on the 780M.
4. Check that the edges, contact shadows and the fog-to-sky blend still hold, with no hard line where built tiles meet the skyline.
5. Name the tier (`quality` in `*-shots.json`, 0 = Kõrge) and state the cost: draw calls and triangles from `*-shots.json`, plus CPU build time if geometry changed. The game is CPU-bound on the 780M.

Reviewed independently by gpt-6.3-astra on 21.12.2026 (review kept in `stv-wt/_briefs/art-audit/astra-review.md`); its corrections are folded in above. Judge composition from the traffic lane with the car present, not only from frozen spots.
