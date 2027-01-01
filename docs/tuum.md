# The core (tuum): the game's own renderer, and later its engine

What rob asked for (30.12.2026): the game must not depend on a web view or on V8, it should have real threads and be close to the hardware, and the
browser must go on working. This is the plan, the rules and the state. Rows B-numbers are in the channel's backlog; all of it is done by rob/zeroshot-worker.

## The idea in short

One core in Rust, the same source for every platform. In the browser it is WebAssembly, elsewhere it is machine code.

- **The core knows no graphics library.** It takes plain arrays (meshes, materials, where each thing is) and gives back a short list of WebGPU orders.
  A thin host carries them out: JavaScript in the browser, the drawing thread with Dawn on the Xbox, later wgpu or Dawn in the apps.
- **The game's scripts stay as they are.** They go on making objects of the kind three.js has (since 30.12.2026 our own, `public/kit/`); the core takes over what three.js does with them in every picture, one part
  after another, so the game is playable all the way and nothing changes its look by itself.
- **No work for each thing in each picture in a script.** Where things are lies in the core's memory; the core goes through it with several processors, and
  later the graphics card itself decides what is in the picture.
- **The old way stays as the fallback** (WebGL, and WebGPU without the core) until the new one is as good everywhere.

## What was tried before the plan (30.12., on the Xbox Series X)

- A Rust library loads into the app without tricks (target `x86_64-uwp-windows-msvc`, own standard library build).
- Real threads: the same sum took 330 ms with one, 166 with two, 85 with four, 57 with six.
- Direct3D 12 opens straight from Rust, with indirect draws whose number the card itself writes.
- The same source builds for the browser (8 KB).

Not yet known: phones and Safari.

Where the time goes in the heaviest place now (Xbox, one picture, 30.12.): drawing 9.6 ms, the game itself 5.3 ms, sending 1.2 ms. Of the drawing only the least part is
the draws: a picture has about 118 of them (55 solid, 32 see-through, 31 for shadows), since what is alike is joined already. The rest is JavaScript going through
7100 objects: where each is, whether it is seen, in which order, what changed. (The first plan began with trees and house parts; the count showed that this would give next to nothing.)

The same choice of what is in the picture among 60 000 things, on the Xbox: plain JavaScript 6.4 ms, WebAssembly 0.45 ms, machine code 0.21 ms.

## Where it stands (31.12.2026)

- **three.js no longer draws the game** in a computer's browser with WebGPU or in the Xbox app: our own renderer does (`public/own/`, docs/own-renderer.md), on our own data classes (`public/kit/`). It is in JavaScript. three.js's WebGL
  renderer is fetched only as the fallback: phones, Safari, browsers without WebGPU, or a card that fails.
- **The Rust core** joins the tiles' things into meshes (step 8), by default in the app and in browsers; and Rust turns our shaders into WebGL2's where the own renderer draws on that (`tuum-gl.wasm`).
- **The walk of what moves** (step 2) is there, right to the last bit and off by default (`?tuum=1`). As long as the game's scripts hold the materials and the scene, handing each thing over costs what the core saves. The whole pass in the core
  would save at most 0.6 ms of a picture on the Xbox (counted from the profile of 30.12.: search 0.41, walk 0.24, a part of the shadows' 0.51), and the old way would have to stay beside it for WebGL. It pays when the scripts leave V8 (step 9), since a
  small script engine cannot do these loops at all; then steps 2, 3 and 6 are done together, with their data in the core from the start.

## Steps

Each step is of use by itself and goes live behind a switch. After step 2 we look at the numbers and decide whether to go on.

1. **Foundation.** The crate `tuum/`, built for the browser, the Xbox and Node; loaded by the game; tests; the switch `?tuum=1`.
2. **Where things are and what is seen.** The objects' places lie in the core's memory; it moves them, chooses what is in the picture and in each shadow map and
   sorts it. Now about 4 ms of a picture on the Xbox. It helps every platform, WebGL too. Measured once on the Xbox: **this decides whether the plan holds.**
3. **The orders to the graphics card.** The core keeps the pipelines and buffers three.js has made and writes the list of draws itself; a thin host carries it out.
4. **Materials.** The shader text comes from the core, so three.js's renderer is no longer needed for solid things, people (bones on the card) and shadows.
5. **The whole picture:** see-through things, reflections, water, sky, last effects. three.js no longer makes the picture.
6. **Traffic and people think in the core's threads.**
7. **Heights, collisions and physics:** a crate of its own, docs/physics-core.md.
8. **The world loads in the core:** tiles read and built outside the game's thread. The way of a tile, what it costs and the first step: docs/tuum-maailm.md.
9. **Windows app without a web view** for the game, and a small script engine in V8's place tried.
10. **Menus without a web view:** an HTML/CSS library tried on three of our windows before anything is rewritten.
11. **Android.** 12. **Mac and iPhone** (needs a Mac and an Apple developer account).
13. **On by default everywhere**, the old way taken out.

## What is made and what it gave (30.12.2026)

- **Places and what is seen** (step 2): `tuum/src/scene.rs`, `public/tuum-scene.js`. The core's walk itself takes 0.19 ms; with the scripts round it the whole was 0.76 ms against
  0.39 of three.js's own (already thinned out by us) walk. It runs with the switch only.
- **Orders** (step 3): a list of WebGPU orders written by the core. At the heaviest place of the town it drew about 100 things right, in 7.00 ms against 6.63 without (the making of a picture, eight turns). So: right, and no
  faster. It was taken out on 31.12.2026 with three.js's WebGPU renderer, to which it was tied; commit 00d988e3 has both sides (`tuum/src/orders.rs`, `pages.rs`, `public/tuum-orders.js`, `tuum-draws.js`).
- **The sun's maps without three.js's `_renderScene`** (gone with it: our own renderer draws them, `own/shadows.js`). The first drawing of a map goes three.js's way and tells what the pass needs, after that only what is needed is done.
  6.83 ms with it, 6.88 without: nothing that can be told from chance.
- **Joining a tile's things**: docs/tuum-maailm.md.
- **The flags' cloth** (B2386): `tuum/src/cloth.rs`, docs/cloth.md. Its own data from the start: the scripts hand over a mast and a wind and get the points back.

What follows from it: **a thing by itself costs little, whoever draws it, for there are only some hundred things left in a picture.** The time goes to what the scripts do round them: going through the
scene, asking what has changed, writing down and sending what moves. Moving one of these jobs at a time gives nothing, since each still needs the three.js objects to be asked. It pays only when a whole pass has its
own data in the core and the scripts tell it of changes instead of being asked. The upper end of it is about 4 of the 6 ms a picture's making takes at the heaviest place; elsewhere the game holds 60 already.
The greater worth of the core is the other thing asked for: the game off the web view and V8, on every platform.

## Working on it

- `node tuum/build.mjs` builds the browser's file, `here` this computer's, `xbox` the Xbox's. Rust nightly with `rust-src`.
- `cargo test` in `tuum/`; `node --test tests/tuum.test.mjs` compares WebAssembly, machine code and JavaScript.
- `public/tuum.js` is the only door from the game's scripts to the core. Without a core `load()` answers null and the game goes on the old way.
- The live page needs `script-src 'self' 'wasm-unsafe-eval'` (deploy/Caddyfile); the shared proxy has it since 30.12.2026.

## Rules

- The core has no copy of the game's rules: what a thing costs or who may do what stays where it is.
- The browser must work without shared memory (one thread), without WebGPU (the old way) and without the core at all.
- The built `public/tuum/tuum.wasm` is kept in the repo, since the server has no Rust. A test compares the source's fingerprint with the built file's, so an old build cannot go live.
- Speed is measured on the Xbox only, old and new by turns in the same running game.
- Pictures old and new side by side before anything is switched on.
- docs/draws.md holds as before.
