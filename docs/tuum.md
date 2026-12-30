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

Not yet known: how much a picture gains (step 2 answers it), phones, Firefox and Safari.

Where the time goes in the heaviest place now (Xbox, one picture, 30.12.): drawing 9.6 ms, the game itself 5.3 ms, sending 1.2 ms. Of the drawing only the least part is
the draws: a picture has about 118 of them (55 solid, 32 see-through, 31 for shadows), since what is alike is joined already. The rest is JavaScript going through
7100 objects: where each is, whether it is seen, in which order, what changed. (The first plan began with trees and house parts; the count showed that this would give next to nothing.)

The same choice of what is in the picture among 60 000 things, on the Xbox: plain JavaScript 6.4 ms, WebAssembly 0.45 ms, machine code 0.21 ms.

## Steps

Each step is of use by itself and goes live behind a switch. After step 2 we look at the numbers and decide whether to go on.

1. **Foundation.** The crate `tuum/`, built for the browser, the Xbox and Node; loaded by the game; tests; the switch `?tuum=1`.
2. **Where things are and what is seen.** The objects' places lie in the core's memory; it moves them, chooses what is in the picture and in each shadow map and
   sorts it. Now about 4 ms of a picture on the Xbox. It helps every platform, WebGL too. Measured once on the Xbox: **this decides whether the plan holds.**
3. **The orders to the graphics card.** The core keeps the pipelines and buffers three.js has made and writes the list of draws itself; a thin host carries it out.
4. **Materials.** The shader text comes from the core, so three.js's renderer is no longer needed for solid things, people (bones on the card) and shadows.
5. **The whole picture:** see-through things, reflections, water, sky, last effects. three.js no longer makes the picture.
6. **Traffic and people think in the core's threads.**
7. **Heights, collisions and physics.** Together with the Rapier rows (Rapier is Rust as well).
8. **The world loads in the core:** tiles read and built outside the game's thread. The way of a tile, what it costs and the first step: docs/tuum-maailm.md.
9. **Windows app without a web view** for the game, and a small script engine in V8's place tried.
10. **Menus without a web view:** an HTML/CSS library tried on three of our windows before anything is rewritten.
11. **Android.** 12. **Mac and iPhone** (needs a Mac and an Apple developer account).
13. **On by default everywhere**, the old way taken out.

## What is made and what it gave (30.12.2026)

- **Places and what is seen** (step 2): `tuum/src/scene.rs`, `public/tuum-scene.js`. The core's walk itself takes 0.19 ms; with the scripts round it the whole was 0.76 ms against
  0.39 of three.js's own (already thinned out by us) walk. It runs with the switch only.
- **Orders** (step 3): `tuum/src/orders.rs` (its host side in JavaScript went with three.js's WebGPU renderer, 31.12.2026: commit 00d988e3 has it, `public/tuum-orders.js` and `tuum-draws.js`). What is drawn from a recording (now `own/standing.js`) is handed to the core once and stands there until something of it changes;
  every picture the core compares what the card has set already and writes the shortest list of orders. A material is asked once a picture, not each of its things. At the heaviest place of the town
  it draws about 100 things right. Speed: 7.00 ms with it, 6.63 without (the making of a picture, eight turns). So: right, and no faster.
- **The sun's maps without three.js's `_renderScene`** (gone with it: our own renderer draws them, `own/shadows.js`). The first drawing of a map goes three.js's way and tells what the pass needs, after that only what is needed is done.
  6.83 ms with it, 6.88 without: nothing that can be told from chance.
- **Joining a tile's things**: docs/tuum-maailm.md.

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
