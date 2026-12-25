// B1674: what the city mirrors under WebGPU (sky-mirror-rules.js): the map written in one pass and the text that reads it.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../public/vendor/three.module.min.js'
import {MAP,LOBES,texel,bakeShader,skyGlsl,asks,own} from '../public/sky-mirror-rules.js'
import {skyShader} from '../public/sky-rules.js'
import {envShader,patchChunks as skyChunks} from '../public/skylight-rules.js'
import {roomShader} from '../public/room-mirror-rules.js'
import {roomGlsl,nearGlsl,patchChunks} from '../public/near-light-rules.js'
import {cityShader} from '../public/mirror-rules.js'
import {translate,preprocess} from '../public/glsl-wgsl.js'
import {nearWgsl} from '../public/webgpu-patch.js'

// Where textureCubeUV (near-light-rules.js skyGlsl) looks for a direction at a whole mip: the same sums.
function place([x,y,z],mip){
  const a=[x,y,z].map(Math.abs),alongX=a[0]>a[2]&&a[0]>a[1],alongZ=a[0]<=a[2]&&a[2]>a[1]
  const p=alongX?[z*Math.sign(x),y,x,0]:alongZ?[-x*Math.sign(z),y,z,2]:[-x,-z*Math.sign(y),y,1]
  const u=.5*(p[0]/Math.abs(p[2])+1),v=.5*(p[1]/Math.abs(p[2])+1),size=2**Math.max(mip,4)
  return [u*(size-2)+1+p[3]*size+Math.max(4-mip,0)*48,v*(size-2)+1+(p[2]>0?0:1)*size+4*(64-size)]
}
test('each texel keeps the direction the materials look it up by',()=>{
  let seen=0
  for(let y=.5;y<MAP.high;y+=3)for(let x=.5;x<MAP.wide;x+=3){
    const t=texel(x,y);if(!t)continue
    const mip=6-t.level,size=2**Math.max(mip,4),inside=v=>v%size>1&&v%size<size-1
    if(!inside(x-Math.max(4-mip,0)*48)||!inside(y-4*(64-size)))continue // the rim of a face lies over its edge
    const [u,v]=place(t.way,mip);assert.ok(Math.abs(u-x)<1e-6&&Math.abs(v-y)<1e-6,`${x},${y}: ${u},${v}`);seen++
  }
  assert.ok(seen>4000)
})
test('the levels grow rougher, the first is a mirror',()=>{
  assert.equal(LOBES[0],0);assert.equal(LOBES.length,9)
  for(let i=1;i<9;i++)assert.ok(LOBES[i]>LOBES[i-1])
})
test('both pictures are translated, each with its own numbers',()=>{
  const w=t=>translate(preprocess(t,{}),{globals:{gl_FragColor:'vec4'}})
  const sky=w(bakeShader(skyShader+'\n'+envShader,64)),room=w(bakeShader(roomShader,128))
  assert.ok('envBand' in sky.uniforms&&'skySun' in sky.uniforms);assert.ok('roomGoods' in room.uniforms)
  assert.throws(()=>bakeShader('void main() {}',8),/changed/)
})
test('the text after the lights: the sky\'s fill for all, a mirror for the standard materials, and what a material asks for',()=>{
  const C={...T.ShaderChunk},head='uniform vec4 nearLights[40];\n';Object.assign(C,skyChunks(C));Object.assign(C,patchChunks(C,head+roomGlsl(1),20))
  const text=skyGlsl(nearGlsl(head+roomGlsl(1),20,'SECTION_SPLIT'),C,cityShader),of=d=>nearWgsl(text,{RE_Direct:'',...d})
  const plain=of({}),std=of({STANDARD:''}),wet=of({STANDARD:'',SKY_ENV_WET:'',NEAR_OUTSIDE:''}),car=of({STANDARD:'',SKY_ENV_PAINT:'',CITY:''})
  assert.ok('skyFill' in plain.uniforms&&!('envMap' in plain.uniforms))
  assert.ok('envMap' in std.uniforms&&!('cityNow' in std.uniforms));assert.match(std.parts[1],/n_radiance/);assert.match(std.parts[1],/n_roomSeen/)
  assert.ok(wet.used.has('skyEnvWet')&&wet.used.has('wetStreet')&&!car.used.has('skyEnvWet'));assert.doesNotMatch(wet.parts[1],/n_roomSeen/)
  assert.ok(car.used.has('cityGlass')&&car.used.has('skyEnvPaint')&&'cityNow' in car.uniforms)
  assert.deepEqual(asks('#define SKY_ENV_PAINT\n'+cityShader),{SKY_ENV_PAINT:'',CITY:''});assert.deepEqual(Object.keys(own).length,5)
})
