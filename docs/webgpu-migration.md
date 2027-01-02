# WebGPU migration (B1673 and the rows after it)

**Since 31 December 2026 (B2307) WebGPU means the game's own renderer: `docs/own-renderer.md`.** three.js's WebGPURenderer and the files that
mended it (`webgpu-*.js`) are gone. Of this document the choice and the way back (B2007), the pattern of the patches, their tables and the
page's rules still hold; where a `webgpu-*.js` is named, the text is history: how it was done with three.js, and what was measured then. What
was kept of those files is in `public/own/`.

**WebGPU is the default on computers (B1677, 26 December 2026).** `WEBGPU_DEFAULT_READY` in `public/renderer-rules.js` is true:
the default mode `auto` draws with our own renderer in Chrome, Edge, other Chromium browsers and Firefox on a computer
(`startsWebGPU(agent)`), if the browser has WebGPU (`navigator.gpu`, an adapter, `own/start.js` starts on it), and with
`WebGLRenderer` everywhere else; there `public/own/` is not even downloaded. Phones, tablets and Safari have it as
a choice in the settings: the speed there has not been measured and their drivers have not been tried. An Xbox never starts it.
`/pace` tells the two apart (`gpu`: 3 our own renderer on WebGL2, 2 on WebGPU, 0 three.js's WebGL). To bring WebGL back to everybody who has not chosen: set it to false.

Measured on rob's computer (Radeon 780M, 1920×1080, full graphics, four pairs in balanced order): driving 40.2 pictures a second on
Narva maantee against WebGL's 39.4, and 50.5 against 50.1 at the panel blocks; standing 58.4 against 51.3, and 70.5 against 65.3. From
"join" to the city: 10 s against 20 in a new browser, 10 against 8 in one that has been there.

How to choose by hand (development and checking):

| Mode | How | Result |
| --- | --- | --- |
| `auto` (default) | nothing, `?renderer=auto` | WebGPU in a Chromium browser on a computer if it has it, else WebGL |
| `webgpu` | `?renderer=webgpu`, or `localStorage.renderer='webgpu'` | WebGPU if the browser has it, else WebGL (console warning and a toast say why) |
| `webgl` | `?renderer=webgl`, or `localStorage.renderer='webgl'` | always WebGL |

The address wins over the kept choice. Players choose in the settings (H, Graafika, or on the welcome screen): "Joonistaja: WebGPU / WebGL"
(B2007, next section). Checks and pictures that do not ask for a renderer are drawn with WebGL: `launch()` in `dev/shots.mjs` starts
the browser without WebGPU then.

Code: `public/renderer-rules.js` (pure: modes, `decide()`, `isWebGPU()`, `fitVertex()`; tests in
`tests/renderer-rules.test.mjs`), `public/renderer.js` (the dynamic import, adapter, `init()`, fallback to a fresh
canvas), `public/main.js` (asks `renderer.js` first, else `new T.WebGLRenderer` as before). Every WebGPU guard in the
game goes through `isWebGPU(renderer)`.

## WebGPU as a choice, and the way back (B2007)

**The setting** (the line in `public/settings-renderer.js`, the change in `choose()` of `public/renderer-row.js`) keeps `localStorage.renderer` and loads the page again as the update button does. It is
loaded only when the settings are first opened, and asks for the adapter only then; without one the line stays and says why (B2040).

**The platforms' rule** is one table in `renderer-rules.js`, `platforms` (platform → renderer), asked through
`rendererFor(platformOf(search, agent))`. Its only entry is `xbox: 'webgl'`: the graphics process crashes there with WebGPU, so
neither the kept choice nor a later default starts it, the setting only says so and the adapter is never asked for; only
`?renderer=webgpu` does (for developers). An entry `'webgpu'` would make it that platform's default: the player's own choice and
an earlier failure win over it. A new platform needs a line in `platformOf` and one in the table.

**When it fails** (`public/renderer-guard.js`, loaded only when a page starts with WebGPU):

| What happens | What the game does | Kept choice |
| --- | --- | --- |
| no `navigator.gpu`, no adapter, no answer to the adapter in 20 s | WebGL on the same load, a notice | back to `auto` |
| `own/` does not load (network) | WebGL on the same load, a notice | stays |
| our renderer does not start in 20 s | WebGL on the same load, a notice | `webgl` |
| the browser crashed or hung during the start | WebGL on the next visit, a notice | `webgl` |
| `device.lost` in play, for any reason | saves the spot, loads the page again once with WebGL, a notice | `webgl` |

The start is known by a mark, `localStorage.rendererStart`: written before the adapter is asked for, taken away when the device is
there, written again at the first frame and taken away once 30 pictures have been drawn after the loading screen and the card has
finished them. Leaving or hiding the page within 30 s of a start is forgiven once in a row, not twice. Two tabs opened at the
same moment share the mark, so the second one may take the first one's start for a failed one and draw with WebGL.

**No reload loop.** The page loads itself again only on `device.lost`, once a page. Before that it writes
`sessionStorage.rendererBack`, and while that stands no reload of the tab starts WebGPU, whatever the address says (an address
opened anew does); a browser without sessionStorage gets `renderer=webgl` in the address instead (then without the notice). A
unit test runs a card that is lost every time through every address, kept choice, storage and platform rule.

The choice `webgl` that the game kept by itself after a failure carries a mark (`localStorage.rendererOff`, when and how many times) and
is not for ever: WebGPU is tried again after 1 day, then 3, 10 and every 30 days. A choice made in the settings has no mark and stays.

**What a loss keeps** is what the update button keeps (`resume.js`): the spot, health, weapons and ammunition, the wanted level, a
bus seat; money and a courier's parcel are the server's. A car is parked where it was and the player stands beside it (seen with
somebody else online; a player alone in the city finds it empty, as the server clears it when the last one leaves). Not kept,
as on any reload: the driver's seat, the destination set on the map, a minigame's round (the player is back in the city).

The page's own request can wait behind six slow map requests over HTTP/1.1 (30 s seen), so `window.stop()` lets them go first.

`node dev/renderer-check.mjs --url … [--shots dir] [--only walk]` tries all this in the running game: the setting there and back,
`device.destroy()` while walking and in a car, an adapter that never answers, the mark of a crash, an insisting address, an Xbox's
name. A real driver reset, and a real Xbox, were not tried.

## What looked different before the default flipped

Seen at `parnu-crossing-lights`, `chase-narva`, `kalamaja-side` and `kadriorg-park` at noon, at 23:00, in rain and in
winter, next to WebGL (`dev/shots.mjs --renderer webgpu`, B1674; the same headless Chromium and AMD card as below):

Bloom, smoothing over time, occlusion, light in the mist, exposure, sun flare, depth of field and motion blur came with row 4 (B1676).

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
   WebGL. So the passes after the picture find the same colours as their WebGL versions.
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

(Since 31.12.2026 our own renderer has a small table of its own, `kit/shaders.js`; three.js's comes with its WebGL renderer. How a module changes both: docs/own-renderer.md.)
They reach only WebGL programs by themselves. For each the way into node materials:

| Files | What | Under WebGPU |
| --- | --- | --- |
| `aerial.js`, `mist.js`, `volfog.js` (its fog part) | haze, low mist and mist patches in the fog chunks | **works**: the patched fog chunks are translated once and end every material |
| `main.js`, `tone.js` (`tone-rules.js`) | the roll-off and the other curves | **works**: the bridge takes the curve in use out of the chunk. Another choice in the Controls panel builds the programs anew, as in WebGL. Neutral, the stand-in of B1673, had made every shaded place nearly black |
| `cloudshade.js` | cloud shadows on the sun's light | **works**: a light node of our own (`Sun`) multiplies the sun by the same map |
| `back-light-rules.js` | the lit edge and the glow of thin things against the sun (its hooks: `back-light.js`) | ported (`webgpu-edges.js`): the same text with the names of the sun's maps as `webgpu-shadows.js` keeps them, after three.js's lights, only in the programs of materials that ask for it (`BACK_LIT`); its numbers are in the shared block, so it adds no program |
| `csm.js` | the sun's shadow maps | **works** (`webgpu-shadows.js`): `csm.js` decides for both renderers what goes into which map and when (near map with its kept still part, further maps); under WebGPU they are drawn before the scene's first picture of a frame, and one text (`shadow-rules.js` `nodeGlsl`, the same `csmShadow` as in WebGL) reads them. No light stands in the scene for a further map |
| `skylight.js` | the environment map and the fill from the sky | ported (`sky-mirror-rules.js`, below) |

### The cost

- **Programs are shared by their text** (25 December). three.js puts a running number into the names of its buffers
  (`NodeBuffer_1234`) and the number of instances into the text of a mesh with up to 1000 of them, so hardly two programs had the
  same text and every one was compiled anew, also for every new tile. `plainNames` counts the names from 0 in each text, and the
  matrices of an instanced mesh are always a vertex buffer (`placed`), which also goes out only when it has changed.
  A mesh whose geometry leaves none of the 8 vertex buffers free (`crowded`: facade kits, far walkers) keeps the uniform.
- **The first picture**: from the join until the town stands 14 s, before 22 s (WebGL 17 s in the same hour); 107 pipelines, before
  240. One run each, headless Chromium, which compiles with FXC here (see "Headless checking"); DXC was not measured.
- **Riding** 20 s at 50 km/h, 1440×810, two runs each in turns: 31 to 33 frames a second, before 7; the longest standstill 0.3 to 0.6 s,
  before 4 to 6 s. Standing, the page's own work a frame is 16 to 17 ms, before 19 to 21 (WebGL 9, with its post-processing).
- No frame waits for a pipeline (`gpu-patient.js`): a new thing is left out of the picture, and its shadow out of the map, until its
  pipeline is made beside the game; a road and the ground wear their stand-in. A drive of 10 s along Narva mnt on an AMD 780M: 39 and 54
  frames before, 256 and 236 after; the slowest twentieth 1031 and 971 ms before, 65 and 66 after. Behind the loading screen they are made one
  by one as before (`unseen.js`, row 5). The building of the nodes is shared by things whose text
  is the same (`getForRenderCacheKey` in `webgpu-patch.js`; three.js built it anew for every instanced mesh): 122 builds in the first 24 s of
  standing after the loading screen, now 35. The matrices of a mesh with no vertex
  buffer free (the facade kits) come from a storage buffer: as a uniform their number stood in the text, a program for every house. A pipeline's
  key has only what its program reads of the geometry. The first picture's pipelines are made behind the loading screen (`firstPicture`), those of a place that a jump lands in as well. A drive
  of 10 s then makes 10 to 12 pipelines, not 42 to 46: 28 to 30 ms a frame, before 37 to 38 (Radeon 780M, 1920×1080).
- **Memory**: the packed attributes are copies beside the originals.

### The files

"Ported" means seen next to WebGL at the same frozen moment. "Drawn, not checked" means it goes through the bridge and
translates, but nobody has compared it.

| File | What it does | Under WebGPU |
| --- | --- | --- |
| `material-variety.js` | patches, roofs, asphalt of other years, grass variety, no visible map repeat on the shared materials | ported |
| `wear.js` | natural wear and worn edges in the shared materials | ported |
| `stand-in.js` | the plain look of the roads and the ground till their program is built (B1249) | ported: drawn by `gpu-patient.js` while the road's or the ground's pipeline is made |
| `luxury-light.js` | the baked lamps of a luxury home in all its materials (B2074) | ported: played through in both renderers (`dev/luxury-check.mjs --renderer webgpu`) |
| `relief.js` | joints, boards, seams and grain of the walls in relief | drawn, not checked |
| `wet.js` | wet streets, roofs and wall feet in the shared materials | ported, with the mirror of the sky |
| `grime.js` | the grime band at the foot of walls | ported |
| `street-model.js` | the street furniture's own colours, the lit panes of the lamps after dark (B1825) | ported |
| `furniture-model.js` | the gloss of glass, metal, tiles and counter tops in the rooms' furniture (B1248) | ported, with its reflections |
| `winter.js` | the season on the ground and cars (snow, slush), several patch kinds | ported |
| `lit-windows.js` | windows lighting up one by one from a second picture in the wall texture | ported |
| `victory.js` | the Victory Column's glass blocks glow from inside with the city's lamps (B2078) | ported |
| `viru-gate-art.js` | the stone of the Viru Gate lit from below in the evening, by its corners' fourth colour number (B2142) | ported |
| `jaani-kirik-art.js` | Jaani kirik, floodlit in the evening the same way, its glass from within (B2201) | ported |
| `hangar-art.js` | the inside of the airport's hangar, its lamps' light in its corners' fourth colour number, `NO_NEAR_LAMPS` (B2278) | ported with `uplit()` of `viru-gate-art.js`; same picture in both |
| `yacht-light.js` | the lamps aboard worked into the ship's paint, windows and strips that shine | ported |
| `plates.js` | the number plates of the cars (B2223): each letter's place in one small picture, and the fade far off | ported |
| `deep-art.js` | under water (B2092): floor, plants, animals, the surface from below, motes and lamps, each a small `ShaderMaterial` with its own light and haze | ported |
| `town-wall-art.js` | the towers and the town wall in the Viru Gate's stones and tiles, lit from below by their corners' fourth colour number (B2193) | ported |
| `clear-glass.js` | the glass one sees through, denser and mirroring at a slant (B1245) | ported, with its reflections |
| `facade-kits.js` | 3D window surrounds stretched in the vertex shader (also its depth material) | ported |
| `fade-art.js` | screen-door cross-fade between a model and its stand-in, instanced turn (also depth material) | ported |
| `arrival-fade.js` | fade-in of things that arrive | drawn, not checked (translated in the tests) |
| `see-through.js` | trees, poles, parked cars between camera and player go see-through (copies the patch) | ported (a spruce before the camera at 0.3, 25.12) |
| `throng-art.js` | far street walkers in one instanced draw, their look in the shader | ported |
| `ski-model.js` | skiers of the slopes in one instanced draw, each with the colours of their own | ported |
| `grove.js` | one instanced draw per tree species, its sway and fade (`treeFade` Int8 attribute) | ported |
| `car-shine.js` | car windows, lamps and paint without extra draw calls | ported, with its reflections; the glass of the lamps (`light-kit-rules.js` glassGlsl, B2410) is part of the same material |
| `light-kit.js` | `glassLamp`: a plain glowing material as a lamp's glass (traffic lights, blue lights, hazard lamps; B2410) | ported |
| `lamps.js` | head/tail/brake lamps and their pool of light | ported; halos by bloom (B1676) |
| `contact.js` | contact shadows of what moves | ported |
| `contact-pads.js` | contact pads of a tile's street things | ported |
| `decals.js` | oil, gum, chalk, paint and tags on the ground and garage boxes | ported |
| `stickers.js` | stickers on the backs of cars | ported (a parked car's rear window from 1.3 m, 25.12) |
| `shop-signs.js` | shop front boards and blades | ported |
| `sign-atlas.js` | small text signs from one two-channel atlas | ported |
| `market-art.js` | the Christmas market's lamplight, lamps and trodden snow (B1688) | ported |
| `ads.js` | advert boards | ported (compared in B1675) |
| `skyline.js` | the far skyline beyond the 3×3 tiles | ported |
| `middle.js` | the city's middle level between the full tiles and the skyline (B2154, not on phones) | ported |
| `puddle.js` | puddles in paved 5 m cells after rain | ported (compared in B1675) |
| `puffs.js` | tyre smoke, dust, snow and water puffs | ported (compared in B1675) |
| `skids.js` | skid marks | ported (compared in B1675) |
| `leaves.js` | falling leaves near the camera | ported (leaves on the ground from 0.8 m; not the same leaves in both, 25.12) |
| `litter.js` | fallen leaves on the ground (also: byte normals/colours widened to floats under WebGPU, B1673) | ported (compared in B1675) |
| `surface.js` | footprints in the snow | ported (compared in B1675) |
| `prims-art.js` | `litMat`, the shared lit material of every model | ported |
| `office-core-art.js` | the lamplight of the lobby, the lift and the stairs of Toompuiestee 35 (B1968) | drawn, not checked |
| `view.js` | the clouds' material | ported |

Known gaps: `wet.js` does not ask the sun's shadow map while a street dries (it dries evenly, as in full sun).

## Row 3 — the game's own `ShaderMaterial`s (B1675)

The row's text said TSL. They go through the bridge of row 2 instead, for the same reason: the sea alone is some 300 lines
of GLSL shared with the puddles, the wet road and the far skyline (`water-look-rules.js`, `street-mirror-rules.js`,
`ring-rules.js`, `aerial-rules.js`), and WebGL needs that text as long as it is the fallback. In TSL each line would stand
twice and drift apart. Not one shader was changed.

- `wholeText()` fills three.js's chunks (as the game patched them) into the material's two shaders, `wgslOf()` translates
  both, and `Whole`, a `NodeMaterial`, calls the vertex `main()` as `vertexNode` and the fragment `main()` as
  `fragmentNode`. Nothing of three.js's own comes between. Blending, sides, depth and polygon offset are the material's.
- **The end** is the text's own: `tonemapping_fragment`, `colorspace_fragment` and `fog_fragment` where the shader includes
  them, with the curve in use; into a render target linear, as in WebGL.
- **Depth**: the shaders count in GLSL's −w..w and `WholeVertex` turns it over at the end, so `gl_Position.z = gl_Position.w`
  puts the sky at the very back here, too.
- **Uniforms** are shared by their `{value}` object. A material whose `uniforms` inherit another's (`Object.create`, `sea.js`:
  each tile's own shore) keeps one program with its siblings; only what it holds itself is set for each object. A uniform
  the material lacks but a chunk reads is 0, as in WebGL.
- **Vertex buffers**: the streaks on the wet road have seven attributes of four numbers for each instance. `fit()` puts such
  ones side by side in one interleaved buffer when the device has too few.
- The houses' panorama (`skylight.js` `houses()`) is drawn under WebGPU as well; the water and the wet ground read it directly.

Seen next to WebGL at the same frozen moment, in summer and winter, clear and in rain, at noon, 21:00, 23:00–24:00:

| File | What it does | Under WebGPU |
| --- | --- | --- |
| `view.js` | the sky dome (zenith, horizon, sun, moon, glow) | ported |
| `weather-paint.js` | the stars, the clouds, the rain and the snow, the drips from the eaves, the snow drifting over the road, the lightning (B2432) | ported |
| `sea.js` | the sea, ponds, canals: waves, bed, surf, mirrored houses, posts and boats, sun and moon glitter | ported |
| `wet-reflect.js` | lights mirrored as streaks in the wet road | ported |
| `cover.js` | the protection shield round a new player | ported |
| `led-posts.js` | the LED posts of Vabaduse väljak, their mirror image and the light chains in the trees (B2202) | ported |
| `skylight.js` | the sky and a room drawn into the environment map | ported: one pass each (`sky-mirror-rules.js`) |
| `phone-hand.js` | the hand with the phone (its own small render target) | ported (B1676) |
| `ao.js` | pass: ambient occlusion | ported (B1676) |
| `bloom.js` | pass: bloom | ported (B1676) |
| `focus.js` | passes: depth of field (B1312) of the phone's camera and, asked for by `talk-focus.js`, of a talk. Names and bubbles mark themselves in the picture's alpha (`words` in `prims-art.js`) | ported (B1676) |
| `speed-blur.js` | pass: motion blur at speed (B1311) | ported (B1676) |
| `finish.js` | pass: colours, sharpness, dark corners (B2431) | ported (B2431): WebGL keeps the page's own filters |
| `cab-paint.js` | a lorry's cab seen from inside: the cab, its panes, the drops on the windscreen (B2114) | ported (B2114) |
| `taa.js` | pass: smoothing over time | ported (B1676) |
| `volfog.js` | pass: light in the mist | ported (B1676) |
| `between.js` | pass: the pictures between two drawn ones | left off (row 4) |
| `webgpu-points.js` | `T.Points` as squares (below); WebGPU only | ported |

**Points** (`T.Points` with a `PointsMaterial`: the motes of `motes.js`, the rain's droplets of `splash.js`, the light specks of the
bar's mirror ball). WebGPU has no `gl_PointSize`: each was one pixel. `webgpu-points.js` draws such a cloud as one instanced draw of
squares that face the camera, read from the points' own arrays, as large as WebGL draws them and never under a pixel. Nothing changes in the
game's code; a new cloud of points is drawn right by itself, and the clouds share their programs.

## Row 4 — post-processing and direct GL (B1676)

The passes are the game's own GLSL, sent through the bridge of rows 2 and 3; three.js's TSL nodes (`bloom()`, `ao()`, `traa()`)
are not in the vendored module and would give another picture and a second copy of every rule. No pass's shader was changed.

- **What a pass is**: a `ShaderMaterial` whose vertex shader puts a flat shape straight on the screen (`isPass()` in
  `webgpu-patch.js`). `picturesOf()` finds the pictures it reads. WebGPU's drawn pictures have their top row first; for these the
  bridge turns `texture2D`, `texelFetch` and `gl_FragCoord` over, so the text goes on counting from the bottom, as in GL. That also
  mended the screen-space patterns of rows 2 and 3.
- **Depth** is read dot by dot (`textureLoad`), also from a multisampled picture (its first sample). A pass gets another program
  when it reads another kind of picture (depth or colour, smooth or not, samples), and a picture given back is read as black:
  WebGL does that by itself, WebGPU refuses the whole frame.
- **The city's picture** (`bloom.js`) is an ordinary render target marked `asScreen`: its materials end with the tone curve and
  sRGB there, as `isXRRenderTarget` does in WebGL. `renderer.smoothCanvas()` takes the canvas's own multisampling
  and depth away while the passes draw the last picture, and gives them back for a plain frame (Madal, `plain.js`).
- **Clip depth** is 0..1; `renderer.glDepth` turns a camera's matrix to −1..1 where a pass works places out from it (`taa.js`,
  `speed-blur.js`).
- **Alpha**: the canvas is opaque (`renderer.js`) as in WebGL, so the marks of names in the alpha do not show the page through.
- **Reading back** (`readback.js`): `copyTextureToBuffer` from the canvas's picture right after the frame, `mapAsync`, the bytes
  some frames later in the same order as from WebGL. `surface()` stands in for the context in `exposure.js` and `flare.js`.
- **To compare**: `dev/live.mjs open --url U --before U --renderer webgl,webgpu` has both pages at the same frozen moment. What eases with time
  (exposure, haze) stands still at different values in a frozen world: `debug.freeze({run:4})` first.

| Where | What | Under WebGPU |
| --- | --- | --- |
| `bloom.js` | bloom, the tone and colour of the picture | ported |
| `taa.js` | smoothing over time, alone or with MSAA | ported |
| `ao.js` | ambient occlusion | ported |
| `volfog.js` | light and sun shafts in the mist | ported |
| `exposure.js`, `flare.js` | metered exposure, the sun flare's sight of the sun | ported |
| `focus.js`, `talk-focus.js` | depth of field | ported |
| `speed-blur.js` | motion blur | ported |
| `phone-hand.js` | the hand with the phone | ported |
| `hair.js`, `snaps.js` | hair preview, phone camera photos (`drawImage` of the canvas) | work; since B2002 they call `renderer.oneSubmit?.send()` first |
| `between.js`, `slices.js` | halved frames | left off: they cut a frame's draw calls in two through WebGLRenderer's inner lists; the pass itself translates by the same rules |
| `skylight.js` | environment map, light probe | ported another way (`sky-mirror-rules.js`) |
| `near-light.js` | rooms' lamps, near street lamps and, since B2410, the headlights of up to three near cars | ported (B2002, below) |
| `unseen.js`, `precompile.js` | waiting for programs | left: made in the frame behind the loading screen; in play `gpu-patient.js` keeps the frame from waiting. `compileAsync()` no longer throws when it races the frame (a thing without a pipeline is not drawn), so it can be tried again |
| `material-release.js` | waits for programs before disposing | disposes at once: right, since nothing is waited for |
| `main.js` | the lost graphics card (B1383, B1582) | WebGPU's `device.lost`: `renderer-guard.js` (B2007) |
| `pace.js` | the card's maker, draw calls | works |
| Vertex formats | steps of a multiple of 4 bytes | `fit()` in `webgpu-patch.js`, since B1676 also three bytes |

### The cost of row 4

25 December, 1920×1080, Kõrge, 13:00, headless Chromium with an RTX 3070 (WebGPU over Mesa's Vulkan-on-D3D12 layer, not a
player's driver), other work on the same machine; the screen holds the frames at 60 a second at most. Each number is one run:

| | WebGL (main and this row, 8 runs) | WebGPU before row 4 (3 runs) | WebGPU with row 4 (3 runs) |
| --- | --- | --- | --- |
| frames a second, standing | 30–60 | 58–60 | 20–38 |
| frames a second, driving at 50 km/h | 16–56 | 44–59 | 25–35 |
| the page's own work a frame, standing / driving, ms | 7–14 / 8–27 | 7–8 / 8–9 | 8–9 / 11–16 |
| longest standstill, driving, s | 0.2–1.2 | 0.3–2.3 | 0.1–1.2 |
| programs made, start and drive | 115–167 | 137–148 | 266–323 |
| from opening the page until the town stands, s | 45–97 | 27–94 | 55–94 |

The start is mostly the server's tiles, so it says little about the renderer. The programs double because a material drawn
into the city's picture is another pipeline than the same one drawn on the canvas, which the first frames use.

30 frames drawn without a pause, one frame's share: WebGL 9 ms, WebGPU 21 ms (without any effect 8 and 13). Of WebGPU's 21
some 6 are bloom's ten small passes. Not the passes themselves but handing them over: three.js submits every render by
itself, and with a frame's submits held together the same frame took 16 instead of 26 ms (tried in the page, not in the code:
the numbers a pass is given are written before the held passes run, so passes sharing a buffer would all get the last
ones; B2002 below solves that). How much a submit costs on a player's own driver was not measured.

### Left after the default (B1677)

Halved frames (`between.js`, only consoles have them, and an Xbox keeps WebGL); a check on other cards than an AMD one, a Mac and
phones: `/pace` shows how the players' own do.

## The lamps near by and one submit a frame (B2002)

**The lamps and the rooms.** `near-light-rules.js` has the text once. WebGL gets it in three.js's light chunks as before (the
chunks are the same to the letter); `nearGlsl()` gives the same lines as two parts, with plain names where three.js's struct for
the surface stood. `webgpu-patch.js` (`Near`) translates them under the names `n_…` and sets the first before three.js's lights
(where the point is, how far inside a room; `Sun` gives nothing in there) and the second after them (the room's light in the
sky's place, the nearest lamps). The table of the sheen of rough surfaces is three.js's own. Lambert's materials take the lamps'
light without a glint; one with a clear coat or sheen would get the plain surface's glint (the game has none). What smooth
things mirror of a room (`lights_fragment_maps`) comes with the sky's part, below.

## What the city mirrors, and the fill from the sky (B1674)

Not a copy of WebGL's way. There three.js's `PMREMGenerator` draws the sky on a cube and blurs it in some twenty passes, and the
light of the sky is a light probe and `scene.environment`, which only the better tiers have: a change of tier compiles every lit
material again. Under WebGPU (`sky-mirror-rules.js`, `skylight.js` `onCard`):

- **One pass** writes the whole map. The sky and a room are formulas, so each texel asks the formula itself, in as many
  directions as its roughness wants (64 for the sky, 128 for a room). The layout is three.js's, so the same text reads it.
- **Every tier has it**; only the houses' panorama, which costs the processor, stays with the better ones. Nothing is compiled
  anew when the tier changes.
- **The light of the sunlit walls** on the street beside them (`wall-light.js`) is added to that fill, but not for the walls
  themselves (`NO_WALL_LIGHT`). Its map changes in most pictures of a drive: new content in a shared texture is only taken to the card
  (`webgpu-commons.js` `anew`), nothing is bound or recorded anew for it.
- **The fill** is nine numbers (`skyFill`) that every lit material reads; the hemisphere light, marked `userData.skylight`, is
  passed over. A scene without that light (the welcome screen, the vilks) keeps its own lights.
- `webgpu-patch.js` sets this text after the lights together with the lamps' (`skyGlsl`), so what a wet street, a car, a window
  or a room's glass mirrors comes from the lines that WebGL's chunks have. `asks()` reads from a material's patch which it wants.

## One block for what everybody reads (B1674)

`webgpu-commons.js` keeps the camera and the uniforms that all materials share in one block, written once a frame. three.js
wrote them again for every object. A thing whose own numbers have not changed is passed over altogether.

**One submit.** `webgpu-queue.js` holds the frame's command lists and hands them over together, in the order they came. The
trouble was `queue.writeBuffer()`, which works at once, before every command submitted later: passes that share a buffer would
all see the last numbers. While commands wait, a write waits with them: its bytes go into a buffer of ours, and a copy to the right
place stands between the commands before and after it. All goes out at the end of the frame's own work (a microtask, before the
canvas is shown), and earlier before what must not overtake it: a picture written from outside, a buffer or texture destroyed,
`mapAsync` (the readback), a write over 1 MB. **Whoever copies the canvas (`drawImage`) calls `renderer.oneSubmit?.send()`
first.** If the device ever refuses a submit, each render goes out by itself again, with a line in the console.
`test.renderer.oneSubmit.on=false` switches it off, `.stats` counts. `gpu-patient.js` goes with it: with pipelines made to
come 6 s late, 1400 stand-ins were drawn inside held passes, everything came in afterwards, and the device had no complaint.

**What has not changed is not sent.** three.js sent every attribute marked as dynamic, whole, for each render that drew it, and
an instanced mesh's matrices once for every material: 2.7 MB a frame at `parnu-crossing-lights`, now 0.4. The buffers go by the
version the game gives them (`needsUpdate`, as WebGL needs it), small uniform arrays by what is in them.

25 December, 1920×1080, Kõrge, 13:00, headless Chromium with an RTX 3070 (WebGPU over Mesa's D3D12 layer, not a player's driver),
other work on the same machine; the screen holds the frames at 60 a second at most (16.7 ms). WebGPU before (main with
`gpu-patient.js`) and after in turns, three times; WebGL three times in the hour before, one of them on a busier machine:

| | WebGL | WebGPU before | WebGPU after |
| --- | --- | --- | --- |
| a frame, standing, ms | 16.7–23.2 | 26.1–31.9 | 16.8–17.2 |
| a frame, driving at 50 km/h, ms | 17.1–29.6 | 30.7–33.1 | 17.0–17.1 |
| the page's own work a frame, standing, ms | 8.8–19.2 | 9.8–12.2 | 8.1–8.5 |
| the page's own work a frame, driving, ms | 10.7–26.4 | 15.4–18.0 | 10.5–11.4 |
| the slowest twentieth, driving, ms | 24–65 | 60–133 | 24–26 |

One earlier run of the new code had a standstill of 3.5 s in the drive, while 57 pipelines were made; it did not come again in
seven others and its cause is not known. What is left of the page's work in a frame, by a CPU profile (12 ms, 13 with one submit alone):
some 4.5 three.js's drawing (1.2 of them the shadow map), the rest the game's own, the same under WebGL.

## The standing city as recorded commands (B1674)

`webgpu-bundles.js`. three.js goes over every thing in the picture in every frame and sets its program, buffers and textures anew.
For a house that has not changed the commands are the same, so those of one 80 m square of the city, once it has shown the same things
for some frames, are recorded into a `GPURenderBundle` and played back whole. This works because the camera and the light are in the
shared block (above), not in each thing's own.

- **Who**: what stands and is opaque in the city's scene, each `renderOrder` in recordings of its own, played in that order. Not:
  batched meshes, things with their own `onBeforeRender` (but one marked `.place=true`, which only writes into the mesh's matrix, as
  the cars' lamps do, is run here) or a stencil. The passes go three.js's way.
- **What is seen through** is drawn from far to near, so none of it is recorded; each is asked in every picture (it fades) and drawn
  without three.js's search. Sprites, points and what is drawn in two halves go three.js's way, in their turn.
- **Depth first** (`webgpu-depth.js`): each recorded square has a second recording with its corners only, played in a pass of its own
  before the picture goes on, so the card lights only what is seen. A program that leaves pixels out (an arch, a fade) is cut off
  after its last `discard`. All orders are looked at before the first is drawn, so one pass does for the whole city; large things whose
  square is not recorded (`HIDES`) go into it by themselves. Not with several samples a pixel (MSAA) and not on phones. Narva mnt standing, 1920x1080, laptop: the card's work a picture
  17.8 -> 13.5 ms, 44 -> 52 pictures/s; panel blocks 11.5 -> 11.0 ms. `renderer.depthFirst.stats.on=false` turns it off.
- **Measuring on the laptop**: processor and graphics card share the power. More work for the card slows the processor's clock, and all
  JS with it (the game's own functions ran 1.2-1.4x slower under WebGPU at 1920x1080 and alike at 640x360).
- **What moves** is sent and drawn without three.js's search for it; people always, for their bones. A mover with nothing but
  its place in its own block (`placeOf()`: cars, wheels, doors) has just that written, 64 bytes; every sixteenth time all of it is looked at.
- **People, the crowd and cars** (26.12) go the same short way: only the place, the matrices a figure was bound by, its joints and
  the instances are sent; the rest is looked at every sixteenth time. The joints are worked out once a frame, for the skin, the
  outline and the shadows. In a drive on Narva mnt 12 things a frame go three.js's way instead of some 30, 0.5 ms less.
- **All figures share their programs**, however many bones they have (room for 32).
- **What draws less of itself into a map of the sun** (trees, roofs, bridges: `onBeforeShadow`) goes the short way too, its hook run
  around it: 17 trees a frame at the panel blocks used to go three.js's way.
- **A material's own number that never changes** is marked `still:true` where a patch makes it (`uStone`, winter.js). Without that
  three.js's round comes in every picture and the thing is never recorded, as with every piece of ground until 26.12.
- **A new tile is measured while it is built** (`unseen.js warming`), not in the first picture that it could be in (0.3 ms a frame).
- **What changes**: another place, geometry, material, version or number of instances shows in the same frame. The rest (a material's
  own uniforms, a buffer's contents) is asked for a sixteenth of the things in each frame, so it can come up to 16 frames late;
  what changes again and again is left to three.js, for four times as long each time. **A thing whose uniform must follow
  every frame at once has to put it in the shared block, or be new to `stamp()` when it changes.**
- **All anew** after another size or format of the picture, other fog, or another texture in the shared block (`commons.epoch`).
- `renderer.bundles.on=false` in the console draws everything three.js's way; `played`, `normal` and `changed` count.

The picture with and without the recordings at eight places, times and weathers differs no more than two pictures without them do.
Standing at `chase-narva` on a busy computer the drawing of a frame took 11.5 ms instead of 14.3 (medians, one run with turns).

**The sun's maps** go the same way as far as "straight": what stands and casts is drawn into each map without three.js's questions, once it
has answered four times that nothing has changed; the first thing of each program is asked in each map, which sends the map's
camera. Things with an `onBeforeShadow` (trees, street furniture) and people are left to three.js.

**What moves** (cars, a flag, people into the sun's maps) is *followed* once three.js has drawn it a few times: its own numbers are
sent and it is drawn, without the search for what belongs to it. In the city's picture what stands but is not ripe for a recording
is asked as three.js would, and drawn the same short way.

The scene is searched by `draw-list.js` under WebGPU too: the same list of what stands as in WebGL.

## The live page's Content-Security-Policy (B1674)

The live page may run no code made from text (`Function()`, `eval`) and no inline script. A local server sent no such header, so a fault of
that kind in the bridge showed on the live page only (25 December). A `DEBUG=1` server now sends the headers of `deploy/Caddyfile`,
read from that file (`dev/debug-server.mjs` `likeLive`), with the live address turned into the request's. What the page breaks is in the
console, and so in the output of `dev/live.mjs status` and the JSON of `dev/shots.mjs`. A server without `DEBUG` sends none itself, as before.

For scripts that drive the page: `page.evaluate()`, also with text, and `waitForFunction()` with a function work as before. Forbidden are
`waitForFunction()` with text, and `new Function` in the page after an `await`. Do not use `bypassCSP`: it takes the policy from the game's
own scripts as well.

## Headless checking

Playwright's Chromium on this machine gets a WebGPU adapter with `--enable-unsafe-webgpu`, but `requestDevice()`
fails (`dxil.dll` missing from the bundled browser). `--disable-dawn-features=use_dxc` (FXC instead of DXC) makes the
device work. The full set used: `--use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist --enable-unsafe-webgpu
--disable-dawn-features=use_dxc`.

**Speed and first visits are measured in an installed Chrome, not in Playwright's Chromium** (25 December, Chrome 159, AMD card, headless, an
empty profile). With FXC a large material took 5 to 23 s to compile and the picture stood still for 10 s and more after the loading
screen in about one start in ten; in Chrome, which compiles with DXC, the longest took 3 to 5 s, all within the loading screen, and
no picture stood still in eight starts. `playwright.chromium.launch({channel:'chrome'})` without `--disable-dawn-features`.

`CHANNEL=chrome node dev/tour.mjs --quick --renderer webgpu` goes round in the installed Chrome. In the bundled browser a far jump
can take longer than the tour's 20 s for a square, only because of its compiler.

**A thing's own pictures come first** (`ownPictures`, webgpu-commons.js). Things that share a program share its bindings, which began
with the pictures of whoever the program was made for. three.js took those to the card again even when their square of the city was
gone, and never let go of them; where paper.js had emptied the canvas the browser said "fails extracting valid resource".

**What is drawn into the sun's near map in every picture** (both renderers): only what moves near the player. The parked cars'
close meshes stand (`matrixAutoUpdate=false`), so they are in the kept part, drawn every fourth picture. The far cars and far
walkers cast into it only when one of a mesh can shade what the map holds (`shades()` with the map's box, `casts()` in
far-cars.js and throng-art.js): with the sun up none does. 1.01 → 0.80 ms a picture on Narva maantee, 0.64 → 0.41 at the panel blocks.

**No pipeline is made inside a picture** (gpu-patient.js). A trace showed the browser's graphics process standing still for 40 to 650 ms
on one `createRenderPipeline`; that was what made one drive in four much slower than the others. What still made them so, and what happens now:
- a thing that changes its material (the cross-fade's copy, fade-art.js) is drawn with the one it had until the new one is there;
- the sun's maps are drawn from a stage of their own (`isShadowStage`), which was taken for a full-screen pass: their programs wait too;
- behind the loading screen the ground's and road's stand-ins are made, and the last pass into the picture between.js keeps (`meet()`, bloom.js);
- the hand with the phone asks for its two with `ask()`.
In four drives of 30 s none was made at once any more. A new one shows up as a call of `createRenderPipeline` (not `Async`) on the device.

**No long picture as play begins or a square of the city comes** (gpu-patient.js `FIRST`, taa.js, quality.js, bloom.js): a frame
spends at most 8 ms on things drawn for the first time (putting a program's text together takes 10 ms each for a house's windows),
the rest come in the next frames; it was one frame of 0.24 s about 3 s into play. The graphics tier no longer changes the
anti-aliasing under WebGPU (another number of samples is another pipeline for everything: 0.3 s, and 5 to 8 s in a browser that
has none of them kept), and the loading screen's pace no longer counts for the tier.
