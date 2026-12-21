// B1673: WebGPU or WebGL (renderer-rules.js): the mode asked for, and the renderer used from what the browser had.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {WEBGPU_DEFAULT_READY,modes,fallback,storeKey,known,chosen,wantsWebGPU,decide,isWebGPU,toneFor,fitVertex} from '../public/renderer-rules.js'

const src=name=>readFileSync(new URL('../public/'+name,import.meta.url),'utf8')
const all={gpu:true,adapter:true,loaded:true,init:true,backend:true}

test('the modes, auto by default, and WebGPU not yet the default', () => {
  assert.deepEqual(modes,['auto','webgpu','webgl']);assert.equal(fallback,'auto');assert.equal(storeKey,'renderer')
  assert.equal(WEBGPU_DEFAULT_READY,false,'row 5 of docs/webgpu-migration.md flips it')
  assert.equal(known('webgpu'),'webgpu');assert.equal(known('WebGPU'),null);assert.equal(known(null),null)
})

test('the address wins over the kept choice, which wins over auto', () => {
  assert.equal(chosen('',null),'auto');assert.equal(chosen(undefined,undefined),'auto')
  assert.equal(chosen('?renderer=webgpu',null),'webgpu')
  assert.equal(chosen('?test&renderer=webgl','webgpu'),'webgl')
  assert.equal(chosen('?test','webgpu'),'webgpu')
  assert.equal(chosen('?renderer=auto','webgl'),'auto')
  // Something unknown is as if nothing was asked.
  assert.equal(chosen('?renderer=vulkan','webgl'),'webgl');assert.equal(chosen('?renderer=vulkan','metal'),'auto')
})

test('auto stays WebGL while WebGPU is not ready, explicit webgpu tries it anyway', () => {
  assert.equal(wantsWebGPU('auto',false),false);assert.equal(wantsWebGPU('auto',true),true)
  assert.equal(wantsWebGPU('webgpu',false),true);assert.equal(wantsWebGPU('webgl',true),false)
  assert.equal(wantsWebGPU('auto'),WEBGPU_DEFAULT_READY)
  assert.deepEqual(decide({mode:'auto',ready:false,...all}),{use:'webgl',why:null})
  assert.deepEqual(decide({mode:'auto',ready:true,...all}),{use:'webgpu',why:null})
  assert.deepEqual(decide({mode:'webgpu',ready:false,...all}),{use:'webgpu',why:null})
  assert.deepEqual(decide({mode:'webgl',ready:true,...all}),{use:'webgl',why:null})
  assert.deepEqual(decide(),{use:'webgl',why:null})
})

test('any missing step falls back to WebGL, and says which', () => {
  for(const mode of ['webgpu','auto']){
    const at=facts=>decide({mode,ready:true,...all,...facts})
    assert.deepEqual(at({gpu:false}),{use:'webgl',why:'no navigator.gpu'})
    assert.deepEqual(at({adapter:false}),{use:'webgl',why:'no WebGPU adapter'})
    assert.deepEqual(at({loaded:false}),{use:'webgl',why:'the WebGPU module did not load'})
    assert.deepEqual(at({init:false}),{use:'webgl',why:'WebGPURenderer init() failed'})
    assert.deepEqual(at({backend:false}),{use:'webgl',why:'WebGPURenderer fell back to its WebGL2 backend'})
    // The first missing step is the reason.
    assert.equal(at({gpu:false,init:false}).why,'no navigator.gpu')
  }
})

test('isWebGPU and the tone curve WebGPU takes for the roll-off', () => {
  assert.equal(isWebGPU({isWebGPURenderer:true}),true);assert.equal(isWebGPU({isWebGLRenderer:true}),false);assert.equal(isWebGPU(null),false)
  assert.equal(toneFor('CustomToneMapping',true),'NeutralToneMapping');assert.equal(toneFor('CustomToneMapping',false),'CustomToneMapping')
  for(const k of ['AgXToneMapping','ACESFilmicToneMapping','LinearToneMapping'])assert.equal(toneFor(k,true),k)
})

test('vertex arrays WebGPU cannot read are widened to floats, read as the GPU would', () => {
  const f=new Float32Array([1,2,3]),q=new Uint8Array(8)
  assert.equal(fitVertex(f,3).array,f);assert.equal(fitVertex(q,4,true).array,q);assert.equal(fitVertex(q,4,true).normalized,true)
  const n=fitVertex(new Int8Array([0,127,-128]),3,true)
  assert.ok(n.array instanceof Float32Array);assert.equal(n.normalized,false);assert.deepEqual([...n.array],[0,1,-1])
  const c=fitVertex(new Uint8Array([0,255,51]),3,true);assert.deepEqual([...c.array].map(v=>+v.toFixed(3)),[0,1,.2])
  assert.deepEqual([...fitVertex(new Uint16Array([7]),1).array],[7])
  assert.deepEqual([...fitVertex(new Int16Array([-32767,32767]),1,true).array],[-1,1])
})

test('wired: WebGPU is loaded only on demand, and WebGL stays as it was', () => {
  const main=src('main.js'),r=src('renderer.js')
  assert.doesNotMatch(main,/three\.webgpu/);assert.doesNotMatch(r,/^import .*three\.webgpu/m)
  assert.match(r,/await import\('\.\/vendor\/three\.webgpu\.min\.js'\)/)
  assert.match(r,/if\(!wantsWebGPU\(mode\)\)return done\(\)/)
  assert.ok(r.indexOf('wantsWebGPU(mode)')<r.indexOf("import('./vendor/three.webgpu"),'decided before the module is asked for')
  assert.match(r,/await renderer\.init\(\)/)
  assert.match(main,/if\(!renderer\)try\{renderer=new T\.WebGLRenderer\(\{canvas,\.\.\.canvasOptions\(/) // B1707
  assert.match(src('vendor/three.webgpu.min.js'),/from"\.\/three\.core\.min\.js"/)
  // The guards: one helper, in every module that touches WebGL directly.
  for(const f of ['bloom.js','unseen.js','material-release.js','pace.js','skylight.js','tone.js'])assert.match(src(f),/isWebGPU\(renderer\)/,f)
})
