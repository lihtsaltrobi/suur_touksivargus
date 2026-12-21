# WebGPU migration (B1673 and the rows after it)

**The default flips as soon as rows 2–4 are done.** Row 5 sets `WEBGPU_DEFAULT_READY = true` in
`public/renderer-rules.js`; from then on the default mode `auto` draws with three.js `WebGPURenderer` wherever the
browser has WebGPU (`navigator.gpu`, an adapter, `init()` succeeds on the WebGPU backend) and with `WebGLRenderer`
everywhere else. Until then `auto` is plain WebGL and the 600 kB WebGPU module is not even downloaded.

How to choose by hand (development and checking):

| Mode | How | Result |
| --- | --- | --- |
| `auto` (default) | nothing, `?renderer=auto` | WebGL while `WEBGPU_DEFAULT_READY` is false; then WebGPU if the browser has it, else WebGL |
| `webgpu` | `?renderer=webgpu`, or `localStorage.renderer='webgpu'` | WebGPU if the browser has it, else WebGL (console warning and a toast say why) |
| `webgl` | `?renderer=webgl`, or `localStorage.renderer='webgl'` | always WebGL |

The address wins over the kept choice. Row 5 also adds the Automaatne / WebGPU / WebGL row to the H panel.

Code: `public/renderer-rules.js` (pure: modes, `decide()`, `isWebGPU()`, `toneFor()`, `fitVertex()`; tests in
`tests/renderer-rules.test.mjs`), `public/renderer.js` (the dynamic import, adapter, `init()`, fallback to a fresh
canvas), `public/main.js` (asks `renderer.js` first, else `new T.WebGLRenderer` as before). Every WebGPU guard in the
game goes through `isWebGPU(renderer)`.

## What would look broken if the default flipped today

Seen at the `parnu-crossing-lights` spot (`.debug/b1673/compare.jpg`, 13:00, summer, clear; headless Chromium with
the real AMD RDNA3 card on its WebGPU backend):

- **Roads, pavements, grass and the ground's markings are not drawn**: the whole street level is a flat beige
  plane. This is the worst one; most likely the ground's and roads' look is built in `onBeforeCompile`
  (`material-variety.js`, `wear.js`, `wet.js`, `winter.js`, `grime.js`) and/or their layering, not yet traced (row 2).
- **Cars and people are missing** (parked and moving cars, walkers); buildings, trees, lamps, signs and traffic
  lights are there. Likely the instanced stand-ins and the LOD cross-fade turn/position things in their shaders
  (`fade-art.js`, `throng-art.js`, `arrival-fade.js`, `see-through.js`) (row 2).
- **The sky dome is a pale flat colour** (its `ShaderMaterial` is replaced by three.js's default node material), the
  clouds lose their shading; the sea and ponds (`Tiigid`) are flat; the light-wall reflections on wet roads and the
  cover shield are gone (row 3).
- **No bloom, ambient occlusion, TAA or light in the mist** (all four passes off), **no IBL reflections** (skylight
  stays on the hemisphere tier), **no auto exposure** and **no sun flare** (row 4).
- The tone curve is three.js **Neutral** instead of the B1573 roll-off (close by design, not identical); the
  hit-effect/grade CSS stays as it is.
- The game's own detail like lit windows at night, wear, grime, wet streets, snow on the ground, decals, stickers,
  puddles, skid marks and contact shadows are missing or plain (row 2).
- The appearance editor's hair preview and the phone camera photos copy the canvas with `drawImage`; not yet
  checked under WebGPU (row 4).
- Frame rate in the same headless run: 24.5 fps WebGPU vs 30.5 fps WebGL with far less drawn — not a benchmark, but
  WebGPU is not faster yet.

## Row 2 — `onBeforeCompile` → TSL

`grep onBeforeCompile public/*.js`: **41 code lines in 29 files** (plus one comment); `customProgramCacheKey` 39 lines
in 27 files goes with them. `WebGPURenderer` ignores both, so these materials draw as plain three.js materials. The
global `T.ShaderChunk` patches (8 files: `aerial.js`, `cloudshade.js`, `csm.js`, `main.js` ×2, `mist.js`,
`skylight.js`, `tone.js`, `volfog.js`) are the same kind of work: they only reach WebGL programs.

| File | Lines | What it does | Looks |
| --- | --- | --- | --- |
| `material-variety.js` | 2 | patches, roofs, asphalt of other years, grass variety, no visible map repeat on the shared materials | hard |
| `wear.js` | 2 | natural wear and worn edges in the shared materials | hard |
| `wet.js` | 2 | wet streets, roofs and wall feet in the shared materials | hard |
| `grime.js` | 2 | the grime band at the foot of walls | medium |
| `winter.js` | 1 | the season on the ground and cars (snow, slush), several patch kinds | hard |
| `lit-windows.js` | 2 | windows lighting up one by one from a second picture in the wall texture | medium |
| `facade-kits.js` | 3 | 3D window surrounds stretched in the vertex shader (also its depth material) | medium |
| `fade-art.js` | 5 | screen-door cross-fade between a model and its stand-in, instanced turn (also depth material) | medium |
| `arrival-fade.js` | 2 | fade-in of things that arrive | easy |
| `see-through.js` | 1 | trees, poles, parked cars between camera and player go see-through (copies the patch) | easy |
| `throng-art.js` | 1 | far street walkers in one instanced draw, their look in the shader | medium |
| `grove.js` | 1 | one instanced draw per tree species, its sway and fade (`treeFade` Int8 attribute) | medium |
| `car-shine.js` | 1 | car windows, lamps and paint without extra draw calls | medium |
| `lamps.js` | 1 | head/tail/brake lamps and their pool of light | medium |
| `contact.js` | 1 | contact shadows of what moves | medium |
| `contact-pads.js` | 1 | contact pads of a tile's street things | easy |
| `decals.js` | 1 | oil, gum, chalk, paint and tags on the ground and garage boxes | easy |
| `stickers.js` | 1 | stickers on the backs of cars | easy |
| `shop-signs.js` | 1 | shop front boards and blades | easy |
| `ads.js` | 1 | advert boards | easy |
| `skyline.js` | 1 | the far skyline beyond the 3×3 tiles | easy |
| `puddle.js` | 1 | puddles in paved 5 m cells after rain | medium |
| `puffs.js` | 1 | tyre smoke, dust, snow and water puffs | easy |
| `skids.js` | 1 | skid marks | easy |
| `leaves.js` | 1 | falling leaves near the camera | easy |
| `litter.js` | 1 | fallen leaves on the ground (also: byte normals/colours widened to floats under WebGPU, B1673) | easy |
| `surface.js` | 1 | footprints in the snow | easy |
| `prims-art.js` | 1 | `litMat`, the shared lit material of every model | medium |
| `view.js` | 1 | the clouds' material | easy |

## Row 3 — `ShaderMaterial` → TSL

`grep "ShaderMaterial(" public/*.js`: **9**. Four are the post-processing passes (row 4); five draw in the scene or
for it. Under WebGPU each logs `NodeMaterial: Material "ShaderMaterial" is not compatible` and draws with a default
node material.

| File | What it does | Looks |
| --- | --- | --- |
| `view.js:82` | the sky dome (zenith, horizon, sun glow) | medium |
| `sea.js:37` | the sea and pond water | medium |
| `wet-reflect.js:66` | lights mirrored as streaks in the wet road | medium |
| `cover.js:10` | the protection shield round a new player | easy |
| `skylight.js:24` | the sky drawn into the environment map (only with IBL, see row 4) | easy |
| `ao.js`, `bloom.js`, `taa.js`, `volfog.js` | the passes, see row 4 | — |

## Row 4 — post-processing and direct GL

Off under WebGPU in B1673; `bloom.js draw()` sends the city straight to the screen.

| Where | What | Under WebGPU now | Looks |
| --- | --- | --- | --- |
| `bloom.js` (`WebGLRenderTarget`, 5 GLSL passes, `renderer.extensions` :92) | bloom, and the shared picture the other passes use | off | hard (TSL `pass()` + `bloom()` node) |
| `ao.js` (`WebGLRenderTarget`, GLSL) | ambient occlusion | off (`able()` false: no `renderer.extensions`) | medium (TSL `ao()` / GTAO node) |
| `taa.js` (`WebGLRenderTarget`, GLSL) | temporal anti-aliasing | off (canvas MSAA only) | medium (TSL `traa()` node) |
| `volfog.js` (`WebGLRenderTarget`, GLSL) | light in the mist | off (`able()` false) | hard |
| `skylight.js` (`PMREMGenerator`, `gl.readPixels` :92) | IBL environment map and light probe | hemisphere tier only | medium (WebGPU `PMREMGenerator`) |
| `exposure.js` (`gl.readPixels` + fence) | metered exposure (B1307) | off by its own WebGL2 check | medium (`readRenderTargetPixelsAsync`) |
| `flare.js` (`gl.readPixels` + fence) | sun flare occlusion | off by its own WebGL2 check | medium |
| `unseen.js` (`renderer.compile`, `renderer.properties…currentProgram` :81–84) | hides new things until their programs are ready | nothing waits | medium: r182 `compileAsync()` raced the frame's render of the same object (undefined pipeline, the frame threw and left the shadow pass's `overrideMaterial` on the scene — an empty picture from then on); `bloom.js` now restores it |
| `material-release.js` (`renderer.properties`, `getContext().isContextLost()` :15) | waits for programs before disposing | disposes at once | easy |
| `pace.js` (`WEBGL_debug_renderer_info` :20, `webglcontextlost`) | the graphics card's maker for /pace | from the adapter info | done |
| `main.js` (`webglcontextlost`/`restored`) | lost-GPU note and reload (B1383, B1582) | not wired; WebGPU has `device.lost` | medium |
| `hair.js:69`, `snaps.js:20` | copy the canvas with `drawImage` after a render | unchecked | easy–medium |
| `dev/shots.mjs` (`getContext().getExtension(...)`, `info.programs`) | screenshot tool | breaks on a WebGPU page; `.debug/b1673/shot.mjs` is a stand-in | easy |
| Vertex formats | WebGPU strides must be multiples of 4 bytes | `litter.js` fixed with `fitVertex()`; `grove.js` `treeFade` (Int8×1) is unused by the node shader for now | easy |

## Headless checking

Playwright's Chromium on this machine gets a WebGPU adapter with `--enable-unsafe-webgpu`, but `requestDevice()`
fails (`dxil.dll` missing from the bundled browser). `--disable-dawn-features=use_dxc` (FXC instead of DXC) makes the
device work. The full set used: `--use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist --enable-unsafe-webgpu
--disable-dawn-features=use_dxc`.
