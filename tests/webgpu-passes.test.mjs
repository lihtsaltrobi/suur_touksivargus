// B1676: the passes after the picture (bloom, TAA, occlusion, light in the mist, depth of field, motion blur) under WebGPU:
// their GLSL, as it stands in the files, goes through the bridge (glsl-wgsl.js, webgpu-patch.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {preprocess,translate} from '../public/glsl-wgsl.js'
import {wholeText,wgslOf,isPass,picturesOf} from '../public/webgpu-patch.js'
import {isWebGPU,drawsFloats} from '../public/renderer-rules.js'
import {T} from '../public/art.js'
import * as taa from '../public/taa-rules.js'
import * as movers from '../public/taa-movers-rules.js'
import * as ao from '../public/ao-rules.js'
import * as vol from '../public/volfog-rules.js'
import * as focus from '../public/focus-rules.js'
import * as speed from '../public/speed-blur-rules.js'
import {ROOMS,PER_ROOM,LAMPS,boxGlsl} from '../public/near-light-rules.js'
import * as bloom from '../public/bloom-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
// The files need a page; the part of each that makes the passes does not: it is run here as it stands.
function made(file,names,give){
  const s=read(file),from=s.search(/^const (vertexShader|many)=/m),to=s.indexOf('\nconst tri=');assert.ok(from>0&&to>from,file)
  return Function(...Object.keys(names),s.slice(from,to).replace(/^export /gm,'')+'\nreturn '+give)(...Object.values(names))
}
const moved={movers:{value:0},toLocal:{value:[new T.Matrix4()]},toPrev:{value:[new T.Matrix4()]},hull:{value:[new T.Vector4()]},signs:{value:new T.Vector2()},farthest:{value:1}}
const camera=new T.PerspectiveCamera()
export function passes(){
  const {MOVERS}=movers,FIRST=1,count=FIRST+ROOMS*PER_ROOM+LAMPS*2,roomBox=`uniform vec4 nearLights[${count}];\n`+boxGlsl(FIRST)
  const aoMade=made('ao.js',{T,camera,...ao,roomBox,nearLights:{value:new Float32Array(4*count)}},"{moderate:program('moderate'),strong:program('strong'),blur,uniforms,glsl}")
  const fogLight={uniforms:{volMap:{value:null},volOn:{value:0},volSize:{value:new T.Vector2(1,1)}}}
  const v=made('volfog.js',{T,camera,...vol,N:vol.MAX_LIGHTS,at:[],way:[],colour:[],fogLight},'{rays:program(planFor(0)),halos:program({...planFor(0),steps:0}),blur}')
  const b=made('bloom.js',{T,...bloom,aoGlsl:aoMade.glsl,aoUniforms:aoMade.uniforms,volGlsl:vol.joinGlsl,fogLight},'{bright,down,up,join}')
  const t=made('taa.js',{T,...taa,MOVERS,movers:moved},'{resolver,output}')
  const f=made('focus.js',{T,...focus},'{ring,half,disc,join}')
  const s=made('speed-blur.js',{T,...speed},'{material}')
  const {uniforms:_,glsl:__,...a}=aoMade,all={}
  for(const [n,set] of Object.entries({ao:a,volfog:v,bloom:b,taa:t,focus:f,speed:s}))for(const k in set)all[n+'.'+k]=set[k]
  return all
}
const flat=s=>s.replace(/\s+/g,'')
const translated=m=>{const p=picturesOf(m.uniforms);return wgslOf({...wholeText(m),pass:true},{},[],'linear',p.of)}

test('every pass translates whole',()=>{
  const all=passes();assert.equal(Object.keys(all).length,17)
  for(const [n,m] of Object.entries(all)){
    assert.ok(isPass(m),n)
    const w=translated(m),s=w.vertex.code+w.vertex.parts+w.fragment.code+w.fragment.parts
    assert.ok(w.fragment.written.has('gl_FragColor'),n);assert.ok(!/undefined|NaN/.test(s),n)
    // The slope of a place is not known within a branch, and a picture has no mipmaps to choose by it.
    assert.ok(!/textureSample\(/.test(s),n);assert.ok(!/linearToOutputTexel/.test(s),n+' brings its own end')
  }
})
