# Our own renderer on WebGL2 (B2307)

Where a browser has no WebGPU, the game's own renderer (`docs/own-renderer.md`) draws through a small WebGPU made of WebGL2: `public/own/gl-device.js`. `store.js`,
`frame.js`, `standing.js`, `shadows.js` and `text.js` are the same for both; the renderer does not know which it has.

`?renderer=own-gl` takes it even where there is WebGPU; `?renderer=own` takes it when there is none. Nobody else gets it. It is fetched only then (`renderer.js` →
`own/gl-start.js`).

## The parts

- `tuum-gl/` (Rust, `node tuum-gl/build.mjs` → `public/tuum/tuum-gl.wasm`): naga, which turns a program's WGSL into GLSL ES 3.00. `tests/own-gl.test.mjs` checks that the
  .wasm is made of the sources that lie here. In players' browsers it only translates; in the tests it checks the texts too (`strict`).
- `own/gl-text.js`, `gl-text-worker.js`: that beside the picture, in a worker; the page's own thread does it when there is no worker or when the text is wanted at once.
  The texts are not kept from visit to visit: they are made while the driver is busy with others.
- `own/gl-formats.js`: WebGPU's words as WebGL's numbers.
- `own/gl-device.js`: the device.

## How the device differs from WebGPU

- **Which way is up.** A picture lies as WebGPU has it, its first row on top: naga ends each vertex program by turning y over, so windows, `position` and what is sent need no
  thought. Front and back change places with it (`frontFace`). Only the copy to the canvas turns the picture back.
- **Orders are written down** in a list and carried out by `submit()`, since the draws' numbers are written after them. A recording is such a list whose vertex buffers are put
  together into a vertex array once. The lists are used again; nothing is made anew in a picture that stands still.
- **Only what differs is set** (`S`): the program, the blending, the depth, buffers' places, textures and samplers. Each (group, binding) has one binding point in all programs.
- **Pictures with several samples** are renderbuffers and cannot be read. A depth that is read (fog of the water, the mirror) has a twin with one sample, copied when somebody reads it. So
  such a read gets one sample's depth, as `textureLoad(depth, at, 0)` asks for.
- **A depth that is only loaded** is an ordinary picture in the text (`plain_depths` in `tuum-gl/src/lib.rs`): GLSL ES cannot load from a comparing sampler, and naga refuses it.
- **One smaller picture that is read** (the store draws each from the one before) is chosen by the sampler (`TEXTURE_MIN_LOD`), never by `TEXTURE_BASE_LEVEL`: the ANGLE of
  Playwright's WebKit 26 and Firefox 142 (on Direct3D) loses the largest picture of a texture whose sides do not halve evenly (512 × 1664, 1024 × 453). House walls near by were black
  there; our Chromium was right.
- **Programs** are compiled eight at a time with `KHR_parallel_shader_compile`, or one at a time without. Pipelines that differ only in state share a program.
- **Another canvas** (`renderer.second()`, the phone's clips) has a context of its own, as WebGL demands; `forceContextLoss()` gives it back.
- **A lost context** is `device.lost`, as with WebGPU: the page's guard then loads it with another renderer.
- **Limits** are asked of the context. Needed: drawing into half floats, 16 pictures in a stage, uniform places at 256 bytes. If something is missing, `glAdapter` answers null and three.js's
  WebGL renderer draws.

## What differs in the picture

The programs are the same text, but another compiler makes them: where a random number comes out of a sine, some far grass and cracks of a path lie elsewhere than with WebGPU. There this picture
is that of three.js's WebGL. The points of the smoothing lie mirrored, so edges differ by a shade.

Firefox 142 has no `KHR_parallel_shader_compile`: the page stands still while a program is compiled there, up to 16 s for the slowest on Windows. three.js's text of the ground takes as long in it.

## Finding faults

`localStorage.ownGlCheck='1'` asks WebGL for errors after each picture, `'2'` after each order (slow). `renderer.backend.device.stats` has the number of programs, refused programs and errors.
`node dev/shots.mjs --renderer own-gl …`, `node dev/tour.mjs --quick --renderer own-gl`.
