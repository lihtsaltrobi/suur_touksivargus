// B1674: the light from behind (back-light-rules.js) under WebGPU: WebGL's text with the names of webgpu-shadows.js.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {edgesGlsl,edgesWgsl} from '../public/webgpu-edges.js'
import {patchText,wgslOf,definesOf} from '../public/webgpu-patch.js'
import {shadowWgsl} from '../public/webgpu-shadows.js'
import {thinAll} from '../public/back-light-rules.js'
import {shine} from '../public/car-shine.js'
import {T} from '../public/art.js'

test('the lit edges are WGSL for any number of the sun\'s maps, with nothing left of three.js\'s light chunks',()=>{
  for(const n of [1,2,3,4]){
    const t=edgesWgsl(n),all=t.code+t.parts.join('')
    assert.equal(t.parts.length,1);assert.match(t.code,/var<private> b_backLit:vec3<f32>;/)
    assert.equal(t.uniforms.csmMatrix,`mat4[${n}]`);assert.ok(t.uniforms['csmMap'+(n-1)]);assert.ok(t.uniforms.csmMap0)
    assert.doesNotMatch(all,/directional|reflectedLight|vDirectional|undefined|NaN/)
    // Asked for within a branch: no slope, so no textureSample() (WGSL refuses the whole shader).
    assert.doesNotMatch(all,/textureSample\(/)
  }
  assert.doesNotMatch(edgesGlsl(3).replace(/\/\/.*/g,''),/directionalLights|directionalShadowMap/)
  // Without shadow maps only the clouds are asked.
  assert.ok(!edgesWgsl(3,false).uniforms.csmMap0);assert.ok(edgesWgsl(3,false).uniforms.cloudMap)
})
test('the maps have the names, and so the buffers, that webgpu-shadows.js gives them',()=>{
  const specs=[1,2,3].map(()=>({size:1024})),own=shadowWgsl(specs).uniforms,mine=edgesWgsl(3).uniforms
  for(const n of Object.keys(mine).filter(n=>n.startsWith('csm')))assert.equal(mine[n],own[n],n)
})
test('a material that asks for them leaves the four numbers the text reads',()=>{
  const g=new T.BoxGeometry();g.setAttribute('color',new T.BufferAttribute(new Float32Array(72),3))
  for(const m of [thinAll(new T.MeshStandardMaterial(),1),shine(new T.MeshStandardMaterial({vertexColors:true}))]){
    const o=new T.Mesh(g,m),t=patchText(m);assert.match(t.fragment,/#define BACK_LIT/)
    const {code}=wgslOf(t,definesOf(m,o,{fog:{}})).fragment
    for(const [n,type] of [['backRim','f32'],['backThin','f32'],['backTight','f32'],['backTint','vec3<f32>']])assert.ok(code.includes(`var<private> g_${n}:${type};`),n)
  }
})
test('only the bridge loads it, and only after the other lights',()=>{
  const s=readFileSync(new URL('../public/webgpu-patch.js',import.meta.url),'utf8')
  assert.ok(s.indexOf('edges(b,lights,shade)')>s.indexOf("addAssign(expression('n_nearLit','vec3'))"))
})
