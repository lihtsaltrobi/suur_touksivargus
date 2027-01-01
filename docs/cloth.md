# Cloth in the wind: the flags (B2386)

Every flag of the game is a cloth with weight, held at its hoist and moved by the one wind of the city (`public/wind-rules.js`), the same that bends the trees beside it. Nothing of it is an animation.

| Where | What |
|---|---|
| `tuum/src/cloth.rs` | the cloth itself, in the core; knows nothing of flags |
| `public/cloth-loom.js` | the core's cloths for JavaScript, and `Sines`, the old waves, where there is no core |
| `public/cloth-flags.js` | `flag({...})`: who has a flag says so here. Pure, so art and tests can load it |
| `public/cloth-look.js` | the patterns, all in one picture, and the one material |
| `public/cloth-show.js` | once a picture: where each mast is, what wind it has, who is stepped, the one mesh |

## A new flag

```js
import {flag} from './cloth-flags.js'
flag({on:car,at:[.85,1.54,-1.85],size:[.42,.28],mast:.016,look:estonia,moves:true,high:1.5})
```

`on` is what it lives on: it is shown, hidden and thrown away with it (held by a `WeakRef`). `batch()` and `bake()` empty a group, so name one that lasts as `on` and the group you measured in as `from`. `at` is the upper corner, in the middle of the mast. `look` is a colour, a list of stripes from the top, a country of `flags-rules.js` or `{key, paint(ctx, w, h)}`. `moves` for whatever drives, sails or is carried; `still` indoors. The pole is yours to draw. `tests/cloth.test.mjs` finds flags made of three boxes in blue, black and white.

## All flags

Pikk Hermann (`flag.js`, hoisted at sunrise as before) · the six at the War of Independence column (`vabaduse-column-art.js`) · three at each ferry harbour (`ferry-harbour-art.js`) · seven on Kärdla's quay (`kardla-shore.js`) · Jõgeva's town hall (`jogeva.js`) · the yacht's stern (`yacht-art.js`) · Captain Kõuts' boat (`seaboss.js`) · buses, trolleybuses and trams on a state visit (`flags-art.js`) · the motorcade's wings (`motorcade.js`) · the tourist guide's (`tourists.js`) · the gates of the city run (`run.js`) · the edges of the ski runs when their models are missing (`slopes.js`) · the row of seven at Märg Varvas (`boat-quay.js`) · two at Maakler Mõnus (`plugins/maakler/office.js`) · Lipuvargus, in the hand, and its two outside (`plugins/ctf`) · Klotsisõda's two (`plugins/blocks`) · three in the National Museum (`erm.js`).

Not cloth: the small flag laid flat in the museum's show case, the copper vane of Vana Toomas, the pennant in a cab (`cab-art.js`, a pendulum of its own).

Later users, not done here: the windsock at the helicopter yard (`heli-yard.js`, a tube), the lines of pennants at Kevadtuli and on Kärdla's little ship, sails (`boats.js`), awnings (`facades.js`), umbrellas, banners across streets (`posters.js`), scarves and skirts. The core takes what they need: a free shape (`fu` x `fv` points), up to 64 held points anywhere, and round solids (capsules) the cloth slides on.

## How it is reckoned

* A grid of points in `f32`, position constraints in small steps (XPBD): threads along and across that give next to nothing, a soft slant, a soft bend, long tethers from the hoist, and a last pass that takes the rest of the stretch out. Four or five steps a picture are enough for under 3 %.
* The air meets each triangle with the wind less the carrier's speed and the cloth's own: a push across it, a little along it. Added to it: small eddies that drift with the wind over the cloth and those the mast sheds, as moving noise.
* The mast is round and solid. The hoist swivels round it with the cloth, slower the weaker the wind. Folds keep off each other.
* Places are counted from the hoist, so a flag at 200 km/h is one that stands in a storm. Braking is a pull.
* No sine, exponent or anything else that computers round differently: the same start gives the same end in WebAssembly and machine code, bit for bit. Two players have the same wind, not the same fold: what each sees depends on their own pictures.
* The wind grows with the height of the mast (`aloft`). Rain makes the cloth heavier, winter stiffer.
* `prefers-reduced-motion` stops the trees but never stopped Pikk Hermann's flag or those of the buses; the flags go by `G.wind`, as they did.

## Why in `tuum` and not in `tuum-phys`

`tuum.wasm` (61 KB before, 153 KB now; 25 and 62 KB packed) is loaded by every browser for the tiles and is in the app; `phys.wasm` is 2 MB and fetched only when something is to fall. Flags are in the first picture, and cloth shares nothing with rigid bodies but a few vector sums. In WebAssembly it has an instance of its own, as `tuum-join.js` has, so nobody's windows are lost when its memory grows.

## What it costs

Three grids by the flag's length on the screen: 24 x 16 from 260 pixels (one at most), 12 x 8 from 56 (twelve), 6 x 4 below (64 in all). Nobody is drawn under 2.5 pixels, and a flag neither seen nor within 45 m is not stepped. `BUDGET` bounds a picture: one large and three middle ones, or twenty small; whoever is left out comes first in the next. All flags are one draw and one more in the near shadow map. A cloth changes its grid as it hangs, so nothing jumps.

`test.cloth.stats` says what goes on. To compare a change, time `cloth_run` in Node; whole-game numbers only on the console.

## Looking at it

`node dev/flag-film.mjs --url http://127.0.0.1:8687 --scenes column,hermann --out .debug/flags` films one place in a calm, a usual wind and a storm, with a held clock.
