# Where the two renderers differ

rob (2.01.2027): something is still missing in WebGPU, reflections, the far view, the smoothing. This list is so that nothing is lost unseen:
every file that asks which renderer draws (`isWebGPU`, `isOwnRenderer`) is in it with what differs, and `tests/renderer-differences.test.mjs`
fails for one that is not. Write down what a player sees:

- **same picture**: done another way, looks the same;
- **speed only**: nothing of it is seen;
- **better here**: our renderer shows more than WebGL;
- **missing here**: our renderer shows less. Needs a row on the board in the last column.

| File | What is seen | How it differs |
|---|---|---|
| `between.js` | speed only | The in-between picture of a slow card: our renderer needs none (rob: no made-up pictures) |
| `bloom.js` | same picture | The picture is always drawn into a texture first; the passes are the same |
| `cab-mirror.js` | better here | The cab's mirrors show what is behind only with our renderer; WebGL has a plain glass |
| `card-lag.js` | speed only | How far the card is behind is asked of its queue |
| `csm.js` | better here | The same cascades, finer maps where the card has room; drawn by our list instead of WebGL's state |
| `draw-list.js` | speed only | The list of what is drawn goes to the core |
| `finish.js` | same picture | The last pass is drawn by the renderer itself |
| `fixed-slots.js` | speed only | WebGL's slots for textures |
| `focus.js` | same picture | The same passes, drawn into their textures another way |
| `main.js` | speed only | The queue of orders an Xbox's browser can take |
| `material-release.js` | speed only | WebGL's programs to wait for |
| `pace.js` | speed only | Says in the speed record which renderer drew |
| `patient.js` | speed only | Waiting for programs: gpu-patient.js does it here |
| `plugins/kasiino/life.js` | same picture | The casino's lights, made for either |
| `portions.js` | speed only | WebGL's uploads in portions |
| `precompile.js` | speed only | Programs made behind the loading screen |
| `quality.js` | better here | Finer shadow maps and more pixels where the card has room |
| `readback.js` | same picture | Reading pixels back from the card |
| `renderer-rules.js` | same picture | The choice itself |
| `repeats.js` | speed only | WebGL's repeated state calls |
| `rides.js` | speed only | Samples of the vehicles for the programs made ahead |
| `see-through.js` | speed only | Waits for its programs in the renderer's own way |
| `skylight.js` | same picture | The light of the sky is worked out on the card instead of by three.js |
| `slices.js` | speed only | Half a frame now, half later, through WebGLRenderer's inner lists |
| `taa.js` | better here | The temporal smoothing on every quality level; WebGL takes the plain one from Keskmine down |
| `unseen.js` | speed only | What is made ready before it is seen, and left out of the lists |

The shaders themselves (every ShaderMaterial and patch, "ported" or "left") are in [webgpu-migration.md](webgpu-migration.md).

## The picture's size and its smoothing (B2447)

A phone draws fewer pixels than its screen has: 1.6 for each of the page's 3. The temporal smoothing (`taa.js`) moves the picture by a part of
a pixel each time, so what it gathers holds more than one picture does. It gathers into a picture as fine as the screen shows, at most
1.5 times as fine as the drawn one (`taa-rules.js upscale`, `finer`); the textures are read as much sharper (`mip`). `quality.js zoom.by` is that factor:
`drawnRows()` is the height of what is drawn (distances at which models change go by it), the canvas is what is shown.
