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

Code: `public/renderer-rules.js` (pure: modes, `decide()`, `isWebGPU()`, `fitVertex()`; tests in
`tests/renderer-rules.test.mjs`), `public/renderer.js` (the dynamic import, adapter, `init()`, fallback to a fresh
canvas), `public/main.js` (asks `renderer.js` first, else `new T.WebGLRenderer` as before). Every WebGPU guard in the
game goes through `isWebGPU(renderer)`.

## What would look different if the default flipped today

Seen at `parnu-crossing-lights`, `chase-narva`, `kalamaja-side` and `kadriorg-park` at noon, at 23:00, in rain and in
winter, next to WebGL (`dev/shots.mjs --renderer webgpu`, B1674; the same headless Chromium and AMD card as below):

- **The sea, ponds and canals are flat and nearly black**, the light streaks on wet roads and the cover shield are gone
  (row 3).
- **No bloom, ambient occlusion, TAA or light in the mist**, **no environment map** (surfaces out of the sun are a little
  flatter and warmer; wet streets and roofs do not mirror the sky), **no auto exposure**, **no sun flare** (row 4).
  Without TAA the edges and the screen-door fades show their dots.
- **Dotted soft shadow edges**: three.js's own shadow node still turns its samples by a noise at every pixel; the even kernel of
  B1318 (`shadow-rules.js` `patchSoft`) is GLSL.
- **No shadows beyond the near map** (`csm.js`): see row 2's table of the shader chunks.
- **The first picture takes much longer**: see "The cost" in row 2.
- The appearance editor's hair preview and the phone camera photos copy the canvas with `drawImage`; not yet checked
  under WebGPU (row 4).

What B1673 saw as missing roads, cars and people was covered, not missing. Two things came together. The server had no
ground heights (`elevation.sqlite` is empty in a new worktree and the height service did not answer), so the town stood
flat at 0 m. And the far land of the skyline, which lies at its true height, some 2 m there, runs under the whole town; the
patch in `skyline.js` cuts it out where real tiles stand (`skyHole`), and WebGPU ignored that patch, so the far land lay
over the street and only roofs, lamp tops and hats stuck out. WebGL has the hole and shows the street with the same
heights. To see it again: the code before B1674, `OFFLINE=1`, no `elevation.sqlite`, `parnu-crossing-lights`. The wrong
colours (pink cars, white squares under them, plain walls, no haze) were the other ignored patches: their numbers travel in
the vertex colours, which were then drawn as they are.

## Row 2 — the material patches (`onBeforeCompile`) (B1674)

`WebGPURenderer` turns a classic material into a node material and leaves `onBeforeCompile` out. The patches are **not**
written a second time in TSL. They stay in GLSL, in one place, and a bridge brings them to WebGPU:

- `public/glsl-wgsl.js` (pure) translates the GLSL the patches use to WGSL. It is not a general compiler: it throws on
  what it does not know, and `tests/webgpu-patch.test.mjs` runs the shared materials through it in Node.
- `public/webgpu-patch.js` runs a material's patches on three.js's own shader text, takes out what they put between the
  hooks, translates it and sets it into a node material.
- `renderer.js` loads both with `import()` after `WebGPURenderer.init()`. WebGL neither downloads nor runs them.

### The pattern

1. **How a shared material gets its node version.** `renderer.library.fromMaterial` is the place where three.js makes a
   node material out of a classic one, once per program. The bridge answers there for materials with a patch: a
   subclass of `MeshStandardNodeMaterial` (Lambert, Basic, Phong, Physical) which adds our part before the instancing,
   after it, before the light and, if a patch works on `gl_FragColor`, after the light. Light and shadows stay
   three.js's. The game goes on using `T.MeshStandardMaterial`.
2. **How several patches compose.** As in WebGL: each patch calls the `onBeforeCompile` it found, so
   variety → wear → wet → winter → grime come out in the same order from the same chain. Variables of one hook are seen
   by the next.
3. **How uniforms are shared.** By their `{value}` object. The uniform node reads the very object WebGL's program holds,
   once a render, so a value is set in one place. A wrapper made anew inside `onBeforeCompile` around a plain number
   belongs to one material (the cross-fade's share): it is set for each object instead.
4. **Programs.** `customProgramCacheKey()` does count under WebGPU (`RenderObject.getMaterialCacheKey()`), and stays
   the rule: same key, same text. The bridge adds which uniform objects the material reads (`patchedWith`).
5. **The end of every material is WebGL's**, patched or not: tone curve, sRGB, then the fog, then the blending, straight
   onto the canvas (`End` in `webgpu-patch.js`). `WebGPURenderer` would draw all of it in linear light and turn the whole
   picture over at the end; haze and glass come out paler that way, and it costs a pass and a half-float picture. The
   bridge switches that pass off (`renderer._getFrameBufferTarget`). Into a render target a material stays linear, as in
   WebGL. For row 4 this means the passes after the picture find the same colours as their WebGL versions.
6. **What a new patch has to mind.** Hook on the chunk names listed in `webgpu-patch.js`; do not touch the lighting
   chunks (a patch within them is refused with an error in the console, not dropped); after a change run
   `tests/webgpu-patch.test.mjs`. `#ifdef USE_…` works for the defines in `definesOf()`.

The differences the bridge takes care of: the instance matrix is applied by three.js between our two vertex parts;
GLSL's clip depth runs −w..w and WebGPU's 0..w (what a patch adds to `gl_Position.z` counts half); varyings share vec4
slots (a device lets 16 through); a device takes 8 vertex buffers, so the one- and two-number attributes of a mesh with
more (the roads, the facade kits) are copied together, four numbers to a
buffer, and so is an attribute whose step is not a multiple of 4 bytes (`treeFade`: one such tree in the picture and
WebGPU drew nothing at all); a mesh's `customDepthMaterial`, which
`WebGPURenderer` does not know, casts the shadow through the same bridge; a one-sided mesh casts with its far side, as
in WebGL (three.js's WebGPU default is the near side, which speckles every sunlit surface with its own shadow).

three.js refreshes an object's buffers only when it sees a change, and it does not look at an instanced mesh's matrices and
colours: after a move the skyline kept the houses of the place before. The bridge looks at their versions (`watched`) and
passes them on to the buffers (`InstanceNode.prototype.update`).

Two traps that cost time: `materialColor` already has the map in it, so a patch that multiplies by the map needs the
plain colour; and what a shader reads but nobody sets is silently 0 in WGSL, so a wrong picture without a word in the
console is as likely as an error.

### The global `T.ShaderChunk` patches

They reach only WebGL programs by themselves. For each the way into node materials:

| Files | What | Under WebGPU |
| --- | --- | --- |
| `aerial.js`, `mist.js`, `volfog.js` (its fog part) | haze, low mist and mist patches in the fog chunks | **works**: the patched fog chunks are translated once and end every material |
| `main.js`, `tone.js` (`tone-rules.js`) | the roll-off and the other curves | **works**: the bridge takes the curve in use out of the chunk. Another choice in the Controls panel builds the programs anew, as in WebGL. Neutral, the stand-in of B1673, had made every shaded place nearly black |
| `cloudshade.js` | cloud shadows on the sun's light | **works**: a light node of our own (`Sun`) multiplies the sun by the same map |
| `back-light-rules.js` | the lit edge and the glow of thin things against the sun (its hooks: `back-light.js`) | left: its light chunk is not taken over, so the materials look as they did without it; a light node beside `Sun` could add it |
| `csm.js` | the further shadow cascades | left: three.js's `CSMShadowNode` on `light.shadow.shadowNode`, or the same three maps in one shadow node; the wrapped `shadowMap.render` does nothing under WebGPU |
| `skylight.js` | the environment map | left, needs row 4's `PMREMGenerator` |

### The cost

- **The first picture**: from the join until the tiles stand, 72 s with the patches and 10 s without them (one run each, a
  busy machine, headless). The page's own processor is idle nearly all that time (75 s of 90 s) and the bridge does not
  show among the costly functions, so the wait is most likely for the pipelines (not measured inside the driver). Headless Chromium compiles them with FXC here (see
  "Headless checking"); a real browser's DXC was not measured. Nothing waits for a program yet: `unseen.js`, row 4.
- **Programs**: three.js builds one per instanced mesh, as its matrices are part of the program. The text is translated
  once per text (about 3 ms in Node for a house wall with four patches), the building of the nodes is not shared.
- **Memory**: the packed attributes are copies beside the originals.

### The files

"Ported" means seen next to WebGL at the same frozen moment. "Drawn, not checked" means it goes through the bridge and
translates, but nobody has compared it.

| File | What it does | Under WebGPU |
| --- | --- | --- |
| `material-variety.js` | patches, roofs, asphalt of other years, grass variety, no visible map repeat on the shared materials | ported |
| `wear.js` | natural wear and worn edges in the shared materials | ported |
| `stand-in.js` | the plain look of the roads and the ground till their program is built (B1249) | left: nothing waits for a program under WebGPU yet (`patient.js`), so it is never asked for |
| `relief.js` | joints, boards, seams and grain of the walls in relief | drawn, not checked |
| `wet.js` | wet streets, roofs and wall feet in the shared materials | ported; the mirror of the sky on wet streets needs the environment map (row 4) |
| `grime.js` | the grime band at the foot of walls | ported |
| `street-model.js` | the street furniture's own colours, the lit panes of the lamps after dark (B1825) | ported |
| `furniture-model.js` | the gloss of glass, metal, tiles and counter tops in the rooms' furniture (B1248) | drawn, not checked (its reflections need the environment map, row 4) |
| `winter.js` | the season on the ground and cars (snow, slush), several patch kinds | ported |
| `lit-windows.js` | windows lighting up one by one from a second picture in the wall texture | ported |
| `facade-kits.js` | 3D window surrounds stretched in the vertex shader (also its depth material) | ported |
| `fade-art.js` | screen-door cross-fade between a model and its stand-in, instanced turn (also depth material) | ported |
| `arrival-fade.js` | fade-in of things that arrive | drawn, not checked (translated in the tests) |
| `see-through.js` | trees, poles, parked cars between camera and player go see-through (copies the patch) | drawn, not checked |
| `throng-art.js` | far street walkers in one instanced draw, their look in the shader | ported |
| `ski-model.js` | skiers of the slopes in one instanced draw, each with the colours of their own | ported |
| `grove.js` | one instanced draw per tree species, its sway and fade (`treeFade` Int8 attribute) | ported |
| `car-shine.js` | car windows, lamps and paint without extra draw calls | ported; its reflections need the environment map (row 4) |
| `lamps.js` | head/tail/brake lamps and their pool of light | ported; without bloom the halos are smaller (row 4) |
| `contact.js` | contact shadows of what moves | ported |
| `contact-pads.js` | contact pads of a tile's street things | ported |
| `decals.js` | oil, gum, chalk, paint and tags on the ground and garage boxes | ported |
| `stickers.js` | stickers on the backs of cars | drawn, not checked |
| `shop-signs.js` | shop front boards and blades | ported |
| `sign-atlas.js` | small text signs from one two-channel atlas | ported |
| `market-art.js` | the Christmas market's lamplight, lamps and trodden snow (B1688) | ported |
| `ads.js` | advert boards | drawn, not checked |
| `skyline.js` | the far skyline beyond the 3×3 tiles | ported |
| `puddle.js` | puddles in paved 5 m cells after rain | drawn, not checked |
| `puffs.js` | tyre smoke, dust, snow and water puffs | drawn, not checked |
| `skids.js` | skid marks | drawn, not checked |
| `leaves.js` | falling leaves near the camera | drawn, not checked |
| `litter.js` | fallen leaves on the ground (also: byte normals/colours widened to floats under WebGPU, B1673) | drawn, not checked |
| `surface.js` | footprints in the snow | drawn, not checked |
| `prims-art.js` | `litMat`, the shared lit material of every model | ported |
| `office-core-art.js` | the lamplight of the lobby, the lift and the stairs of Toompuiestee 35 (B1968) | drawn, not checked |
| `view.js` | the clouds' material | ported |

Known gaps: `wet.js` does not ask the sun's shadow map while a street dries (it dries evenly, as in full sun); screen-space
patterns count pixel rows from the top instead of the bottom.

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
| `dev/shots.mjs` | screenshot tool | done: `--renderer webgpu` (B1674) |  — |
| Vertex formats | WebGPU strides must be multiples of 4 bytes | done: `litter.js` with `fitVertex()`, the attributes of one and two numbers in `webgpu-patch.js` `fit()` | — |

## Headless checking

Playwright's Chromium on this machine gets a WebGPU adapter with `--enable-unsafe-webgpu`, but `requestDevice()`
fails (`dxil.dll` missing from the bundled browser). `--disable-dawn-features=use_dxc` (FXC instead of DXC) makes the
device work. The full set used: `--use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist --enable-unsafe-webgpu
--disable-dawn-features=use_dxc`.
