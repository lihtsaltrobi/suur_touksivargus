# Our own renderer in three.js's place (B2297, B2298, B2299)

rob, 30.12.2026: the Xbox and the browser first get off three.js, onto our own core. This is the agreement between its parts.

## What goes and what stays

- **Gone (31.12.2026, B2307):** three.js's WebGPURenderer (`vendor/three.webgpu.min.js`, `three.tsl.min.js`, 640 KB) and our repairs round it (`webgpu-patch.js`, `webgpu-bundles.js`, `webgpu-lean.js` and eight more,
  200 KB). What was right in them stands in `own/`: `patches.js`, `ahead.js`, `edges.js`, `points.js`, `shadow-text.js`. WebGPU now means this renderer; where it fails the game goes to WebGL at once (`renderer-guard.js`).
- **Gone (30.12.2026):** the data classes of `three.core` and `GLTFLoader`. `public/kit/` has the game's own: `math.js`, `geometry.js`, `shapes.js`, `events.js`, `constants.js`, `scene.js`, `materials.js`, `textures.js`,
  `hit.js` (rays), `loaders.js`, `glb.js` (the model files; it reads only what ours have, and throws at the rest). The names, fields and numbers are three.js r182's to the last bit (`tests/kit-*.test.mjs` compare both), so
  three.js's WebGLRenderer can still draw them. Take what you need from the small file (`kit/math.js`); `kit/three.js` is all of them, `kit/shaded.js` also the shaders' texts (`kit/shaders.js`). A class or method that the game never used
  is not there: write it into the kit when you need it, in as few lines as it takes.
- **Stays for now:** the GLSL of the game's patches (46 files with `onBeforeCompile`), translated by `glsl-wgsl.js`, and the frame of a surface's shaders they are patched on, `kit/shaders.js`: 14 KB cut down from three.js's texts (31.12.2026).
  three.js's own (`vendor/three.shaders.min.js`, 154 KB) come with its WebGL renderer only. A module that changes a piece of them uses `everywhere(f)` for what both renderers draw with and `forWebGL(f)` for the rest.
- **WebGL stays** as the fallback of browsers without WebGPU, with three.js's WebGLRenderer, until the end. What takes its place, this renderer on WebGL2, is there to try: `docs/own-gl.md` (B2307).
- Switch: the default on computers whose browser has WebGPU; `?renderer=webgpu` asks for it. `own` is the same, but on WebGL2 where there is no WebGPU (`docs/own-gl.md`), `own-gl` always on WebGL2.

## The three parts (all in `public/own/`)

### 1. `own/text.js`: a material as WGSL. Pure: no device, runs in Node.

`programOf(material, object, scene, pass)` → a program, the same object for the same `key`:

    {key, vertex, fragment,                        // WGSL texts; the same picture's text is the same in every run of the game
     attributes:[{name,format,location,each}],     // one vertex buffer each; each: steps per instance. At most 8 (patches.js fit() packs)
     commons:[{name,wrapper,type,at}],             // the patches' shared {value} objects, places in the one common buffer
     textures:[{name,read,kind,sampler,binding}],  // group 1. kind '2d'|'depth'|'cube'|'2d-array', sampler 'smooth'|'near'|'compare'|null; read(material) gives the texture of now
     own:{size, fields:[{name,at,type,of:'object'|'material',read}]},  // group 2: the block of one draw
     bones:n}                                      // group 3; 0: none

`pass`: `{kind:'colour'|'shadow', target:null|renderTarget, samples, scene lights and fog as they are}`.

Bindings, the same in every program:

| group | what | how often it changes |
|---|---|---|
| 0 | binding 0 the camera block (view, projection, their product, camera place, viewport, near/far), binding 1 the common buffer `array<vec4<f32>,512>` | once a pass |
| 1 | the program's textures and samplers | with the material |
| 2 | binding 0 one uniform block with a moving offset (256-byte steps): model matrix, normal matrix, the material's own values | each draw |
| 3 | the bones | each figure |

The lighting is written by hand once (standard/physical, lambert, phong, basic, line, points, sprite, shadow) after three.js r182's formulas, not generated. Finished texts of the game's 80 programs as three.js
makes them today: `C:/Projects/Personal/stv-wt/_xbox/labor/varjutajad-tekst.json` (`k` name, `vs`, `fs`, `n` how many draws).

### 2. `own/store.js`: what lies on the card.

`makeStore(device)` →

    buffer(attribute) → GPUBuffer      // vertex, instance, index, interleaved; sends only what changed (version, updateRanges); frees with the geometry's dispose
    texture(t) → {texture, view, id}   // every kind the game has (canvas, image, data, half float, depth with compare, cube, render target's), mipmaps, flipY, sRGB; version; dispose; blank when gone
    sampler(t|kind) → GPUSampler       // one per setting
    target(renderTarget|null, samples) → {colour:[views], resolve:[views], depth:view, formats, width, height}
    ring(size) → {at, view}, flush()   // the draws' own blocks: one large buffer per picture in flight, written once per picture
    group(layout, entries) → GPUBindGroup, kept until one of its things changes (by id)
    copyOut(target, x,y,w,h) → Promise<typed array>
    info: {buffers, textures, bytes}, end() after each picture, lost()

### 3. `own/frame.js`: the picture. (zeroshot-worker)

`makeRenderer({canvas, device, …})`: what the game calls on `renderer` today (render, setRenderTarget, compile, compileAsync, clear, setSize, info, shadowMap, toneMapping, …), its own scene walk with the
core (`tuum`), pipelines (made beside the picture, a thing waits until its own is ready), passes, order of drawing, shadow maps, statistics. What stands still is handed to the core once.

## Rules

- **Right before fast.** Each kind of thing is compared with WebGL's picture (`dev/shots.mjs --renderer webgl,own`): no visible difference.
- An unknown thing throws with its name; nothing is left out silently.
- No work for each thing in each picture that a change notice could do.
- The live page allows no code made from text (no `eval`, no `new Function`).
- No speed tests on this computer; the Xbox measures.

## Fixed since

- Places (`at`, `size`) in blocks count **numbers of 4 bytes**, laid out as WGSL uniforms (vec3 on 16 bytes, mat3 as three vec4).
- Groups 0, 2 and 3 have **moving offsets** on every buffer binding (camera block, common buffer, own block, bones): each pass gets its own copy in the ring, so what changes between two passes of one picture is right.
  `store.ring(numbers)` → `{buffer, at /*bytes*/, view /*Float32Array*/}`.
- `own.fields[].read(object, material, eye)`; `eye`: `{camera, scene, renderer}`. `commons[].wrapper` is an object with a `value` that is read before each pass.
- `attributes`: `{name, each, parts:[{format, location, offset /*bytes*/}]}`, one entry for one vertex buffer (`instanceMatrix` has four parts). Its stride is the attribute's own (the interleaved buffer's when it is one).
- `textures[]`: the texture at `binding`, its sampler (if any) at `binding+1`. `kind` also `'depth-ms'`; `sampler:'near'` means the texture is read as `unfilterable-float` with a non-filtering sampler.
- `pass`: `{kind:'colour'|'shadow', screen:bool /*the canvas itself*/, tone:number /*toneMapping*/, srgb:bool, fog, lights}`. `lights`: `{key, hemi:[], sun:[], point:[], spot:[], probe:[]}`, in the scene's order. The program may depend on `lights.key` (how many of
  each kind, which of them cast) but reads their values through commons.
- One program for both draws of a see-through two-sided thing (first its far sides, then its near ones): the text goes by `front_facing`, the renderer sets what is culled.
- Depth in WGSL's own measure (0..w) at the end of the vertex shader. No stencil, no clipping planes, no wireframe: the game uses none.
- Points are drawn as squares by `own/points.js`.
- Memory grew by some 100 MB a street until the Xbox app fell after 25 minutes (B2350). The sun's maps are drawn from within the city's picture, and what readies things early (`own/ahead.js`) took only pictures that were not within another: its list for the maps filled up, `unseen.js` stopped its walk half way, and a walk stopped half way through a Map holds everything that has left the Map since. **A generator that is kept between pictures may not stand inside `town.tiles.values()`**: begin it anew when `town.changes` has changed. `.debug`-style check: go between two places six times, collect, and count which squares' groups are still there through `WeakRef`.

## What `own/text.js` adds to that (B2298)

- `pass` has two more: `shade` (what `renderer.sunShadows(parts)` gave: `{sun, n, uniforms, program}`; null without the sun's maps) and `shadows` (false while no maps are drawn). `lights` may have `ambient:[]`. A lamp
  that casts a shadow and is not `shade.sun` throws.
- **Before the common block of a pass is read, `enter(pass, eye)`**: the lights' values are worked out there once, as that camera sees them (and the fog's colour, the exposure). Then `write(data)` puts all common numbers
  into a `Float32Array` of `4*ROOM` and gives `[from, to)` of what changed, or null; reading each `commons[].wrapper` by hand is the same.
- `CAMERA`: where the camera's numbers stand; `fillCamera(data, camera, width, height)`. The own block begins with the model matrix (16) and the normals' matrix (12): `fillHead(data, at, matrixWorld)`, the rest
  `fillOwn(program, data, at, object, material, eye)`. A field with `still:true` never changes; one with `shared:true` is a `{value}` object under a name that several things have, so it changes without a notice.
- `sourceOf(name, object, geometry)`: the attribute for a slot of `attributes` (the mesh's `instanceMatrix` and `instanceColor`, else the geometry's). programOf() has packed the geometry by then where it has too many
  (`packN`); when one of its small attributes changes, `refit(geometry)` before the draw.
- A texture's `read(material, object)` takes the object too: the picture of a depth material of its own (`customDepthMaterial`) is found through it.
- A texture with `sampler:null` is read by `textureLoad`: its layout says `unfilterable-float`, or `depth`. There is no `'near'`: such pictures are read that way.
- A shadow's program has no colour, and no pixels' shader (`fragment===''`) unless something cuts holes.
- Points go through `squares()` (exported here too) before programOf().
- `programSteps()` is programOf() in steps, for the texts that are made beside the picture.
- Places of the common block go by name (`own/places.js`); the names of today have theirs in `own/seed.js`, written by `node dev/own-seed.mjs`. New ones are kept in localStorage `ownPlaces` (`remember()`).

## What stands still (`own/standing.js`)

The city's picture and the sun's farther maps are not drawn thing by thing: what stands is recorded, one recording for each 80 m square, and played whole. The choice is the game's own (`keep-rules.js`,
`draw-list.js`, `csm.js`); `squares.js` holds the rules of the squares.

- **A recording holds from any place**: the camera's block and the common one lie in a place of their own for each target (`ownPlace()` in `frame.js`), so the offsets in it stay true. If a pass has to take the ring
  for them (a second camera into one target in one picture), everything in it is drawn by itself.
- **What can be recorded**: drawn at least once out of its kept place, no group, no bones, no hooks before or after it is drawn, no number read for each thing by itself (`each`).
- **When it is thrown away**: something about a thing is otherwise at a glance (hidden, taken away, another material or geometry, its counts or instances); a buffer, picture or group it draws with goes (`store.watch`);
  one asked by turns, all of them within 96 pictures, would be drawn otherwise. Whoever changed is `restless` and drawn by itself for 150 pictures, twice as long each time it changes again.
- **A material's colour, shine and other numbers may change without a word.** They are read once for all things that have the material with the same program, every fourth picture, and sent to the places of all of them; the recording holds.
- `renderer.bundles.on=false` in the console draws everything by itself: the picture must be the same. `stats`: `recorded`, `played`, `kept`, `restless`, `dropped`, `renewed`.
