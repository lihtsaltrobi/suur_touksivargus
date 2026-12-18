// B1316: the edges are smoothed by the canvas's own multisampling (4× on the graphics cards measured), which costs
// about a millisecond a frame. No SMAA pass is needed while it is on; keep it on.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

test('the renderer asks for a multisampled canvas', () => {
  const main=readFileSync(new URL('../public/main.js',import.meta.url),'utf8')
  assert.match(main,/new T\.WebGLRenderer\(\{canvas,antialias:true\}\)/)
  assert.doesNotMatch(main,/antialias:false/)
})
