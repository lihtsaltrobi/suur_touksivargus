# Our own renderer in three.js's place (B2297, B2298, B2299)

rob, 30.12.2026: the Xbox and the browser first get off three.js, onto our own core. This is the agreement between its parts.

## What goes and what stays

- **Goes:** `vendor/three.webgpu.min.js` (616 KB: WebGPURenderer, the node system that writes the shaders) and with it our repairs round it (`webgpu-bundles.js`, `webgpu-lean.js`,
  `webgpu-frame.js`, `webgpu-commons.js`, `webgpu-holds.js`, the node half of `webgpu-patch.js` …).
- **Stays for now:** the data classes of `three.core` (Vector3, Matrix4, Mesh, BufferGeometry, materials as plain records; 523 files use them) and the GLSL of the game's patches (46 files with
  `onBeforeCompile`), translated by `glsl-wgsl.js`. They draw nothing. They go later, one by one.
- **WebGL stays** as the fallback of browsers without WebGPU, with three.js's WebGLRenderer, until the end.
- Switch: `?renderer=own` / localStorage `renderer`=`own`. Off by default; the game must be the same without it. With it `three.webgpu.min.js` must not be loaded at all (a test looks).

## The three parts (all in `public/own/`, no three.webgpu import anywhere)

### 1. `own/text.js`: a material as WGSL. Pure: no device, runs in Node.

`programOf(material, object, scene, pass)` → a program, the same object for the same `key`:

    {key, vertex, fragment,                        // WGSL texts; the same picture's text is the same in every run of the game
     attributes:[{name,format,location,each}],     // one vertex buffer each; each: steps per instance. At most 8 (webgpu-patch.js fit() packs)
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

- **Right before fast.** Each kind of thing is compared with today's WebGPU picture (`dev/shots.mjs --renderer webgpu` against `own`): no visible difference.
- An unknown thing throws with its name; nothing is left out silently.
- No work for each thing in each picture that a change notice could do.
- The live page allows no code made from text (no `eval`, no `new Function`).
- No speed tests on this computer; the Xbox measures.
