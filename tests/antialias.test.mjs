// B1316: the edges are smoothed by 4× multisampling (on the graphics cards measured about a millisecond a frame); no SMAA
// pass is needed while it is on. B1707: no longer by the canvas's own: the city is drawn into a 4× picture of its own
// either way (bloom.js with the effects on, plain.js without them), so the canvas has neither multisampling nor depth.
// localStorage canvasAA 'on' gives them back, for comparing.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {canvasOptions,canvasAAKey} from '../public/renderer-rules.js'

const src=name=>readFileSync(new URL('../public/'+name,import.meta.url),'utf8')

test('the canvas has no multisampling nor depth of its own, unless canvasAA is on', () => {
  assert.equal(canvasAAKey,'canvasAA')
  for(const stored of [null,'','off','1','true'])assert.deepEqual(canvasOptions(stored),{antialias:false,depth:false,stencil:false},String(stored))
  assert.deepEqual(canvasOptions('on'),{antialias:true,depth:true,stencil:false})
})

test('wired: the WebGL renderer takes the canvas options; WebGPU keeps its own multisampling', () => {
  const main=src('main.js')
  assert.match(main,/new T\.WebGLRenderer\(\{canvas,\.\.\.canvasOptions\(.*localStorage\.getItem\(canvasAAKey\)/)
  assert.match(main,/webgpu\(document\.querySelector\('#game'\),\{antialias:true[,}]/)
})

test('wired: everything drawn straight to the screen goes through the 4× framebuffer', () => {
  const plain=src('plain.js'),bloom=src('bloom.js')
  // The plain draw, the join preview, the mirror and a debug note's picture.
  assert.match(bloom,/idle\(\);plain\(renderer,scene,camera\);return\}/)
  assert.match(src('join.js'),/plain\(renderer,scene,camera\)/)
  assert.match(src('hair.js'),/plain\(renderer,scene,camera,\[0,0,w,h\]\)/)
  assert.match(readFileSync(new URL('../dev/debug.js',import.meta.url),'utf8'),/plain\(renderer,scene,camera\)/)
  // No other scene reaches the screen: every other render is a full-screen pass, into a target or onto the screen.
  for(const f of ['join.js','hair.js','taa.js','ao.js','volfog.js'])
    assert.deepEqual(src(f).match(/renderer\.render\((?!flat,lens)[^)]*\)/g)||[],[],f)
  // bloom.js: the city into its own picture, and under WebGPU straight to the screen (that canvas keeps its own).
  // B1982: or in pieces, into the same picture (slices.js).
  assert.equal(bloom.match(/renderer\.render\((?!flat,lens)[^)]*\)/g).length,3)
  assert.match(bloom,/renderer\.setRenderTarget\(city\)[^]*?inPieces\(\(\)=>renderer\.render\(scene,camera\)\);else renderer\.render\(scene,camera\)/)
  assert.match(bloom,/try\{renderer\.render\(scene,camera\)\}finally\{scene\.overrideMaterial=own\}/)
  // Drawn as the screen is (tone mapping, sRGB), resolved with one blit in the canvas's format, the bindings given back.
  assert.match(plain,/setRenderTargetFramebuffer\(t,s\.fb\)/)
  assert.match(plain,/isXRRenderTarget=true/)
  assert.match(plain,/SRGBColorSpace/)
  assert.match(plain,/renderbufferStorageMultisample/)
  assert.match(plain,/Math\.min\(4,gl\.getParameter\(gl\.MAX_SAMPLES\)/)
  assert.match(plain,/a\.alpha\?gl\.RGBA8:gl\.RGB8/)
  assert.match(plain,/if\(a&&!a\.antialias\)/)
  assert.match(plain,/state\.bindFramebuffer\(gl\.READ_FRAMEBUFFER,null\);state\.bindFramebuffer\(gl\.DRAW_FRAMEBUFFER,null\)/)
  assert.match(plain,/webglcontextrestored/)
  // With an effect on, the framebuffer is given back, so those tiers hold no second 4× picture.
  assert.match(bloom,/letGo\(renderer\)[^\n]*\n\s*const s=mode==='off'\?null:settings/)
  assert.match(plain,/export function letGo\(renderer\)\{\s*const s=kept\.get\(renderer\)\s*if\(!s\?\.fb\)return/)
})
