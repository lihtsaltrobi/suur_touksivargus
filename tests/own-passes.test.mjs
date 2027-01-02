// B1676: the passes after the picture (bloom, TAA, occlusion, light in the mist, depth of field, motion blur) under WebGPU:
// their GLSL, as it stands in the files, goes through the bridge (glsl-wgsl.js, own/patches.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {preprocess,translate} from '../public/glsl-wgsl.js'
import {wholeText,wgslOf,isPass,picturesOf} from '../public/own/patches.js'
import {readback} from '../public/readback.js'
import {drawsFloats} from '../public/renderer-rules.js'
import {T} from '../public/art.js'
import * as taa from '../public/taa-rules.js'
import * as movers from '../public/taa-movers-rules.js'
import * as ao from '../public/ao-rules.js'
import * as vol from '../public/volfog-rules.js'
import * as focus from '../public/focus-rules.js'
import * as speed from '../public/speed-blur-rules.js'
import {ROOMS,PER_ROOM,LAMPS,CARS,boxGlsl} from '../public/near-light-rules.js'
import * as bloom from '../public/bloom-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
// The files need a page; the part of each that makes the passes does not: it is run here as it stands.
function made(file,names,give){
  const s=read(file),from=s.search(/^const (vertexShader|many)=/m),to=s.indexOf('\nconst tri=');assert.ok(from>0&&to>from,file)
  return Function(...Object.keys(names),s.slice(from,to).replace(/^export /gm,'')+'\nreturn '+give)(...Object.values(names))
}
const moved={movers:{value:0},toLocal:{value:[new T.Matrix4()]},toPrev:{value:[new T.Matrix4()]},hull:{value:[new T.Vector4()]},signs:{value:new T.Vector2()},farthest:{value:1},lit:{value:0}}
const camera=new T.PerspectiveCamera()
function passes(){
  const {MOVERS,LIGHT}=movers,FIRST=1,count=FIRST+ROOMS*PER_ROOM+(LAMPS+CARS)*3,roomBox=`uniform vec4 nearLights[${count}];\n`+boxGlsl(FIRST)
  const aoMade=made('ao.js',{T,camera,...ao,roomBox,nearLights:{value:new Float32Array(4*count)}},"{moderate:program('moderate'),strong:program('strong'),blur,uniforms,glsl}")
  const fogLight={uniforms:{volMap:{value:null},volOn:{value:0},volSize:{value:new T.Vector2(1,1)}}}
  const v=made('volfog.js',{T,camera,...vol,N:vol.MAX_LIGHTS,at:[],way:[],side:[],colour:[],fogLight},'{rays:program(planFor(0)),halos:program({...planFor(0),steps:0}),blur}')
  const b=made('bloom.js',{T,...bloom,aoGlsl:aoMade.glsl,aoUniforms:aoMade.uniforms,volGlsl:vol.joinGlsl,fogLight},'{bright,down,up,join}')
  const t=made('taa.js',{T,...taa,MOVERS,LIGHT,movers:moved,falls:{value:0},jump:{value:0}},'{resolver,output}')
  const f=made('focus.js',{T,...focus},'{ring,half,disc,join}')
  const s=made('speed-blur.js',{T,...speed},'{material}')
  const {uniforms:_,glsl:__,...a}=aoMade,all={}
  for(const [n,set] of Object.entries({ao:a,volfog:v,bloom:b,taa:t,focus:f,speed:s}))for(const k in set)all[n+'.'+k]=set[k]
  return all
}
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

test('a picture drawn into a render target is read the right way up, also dot by dot, its size and its depth',()=>{
  const src=`uniform sampler2D a,d;varying vec2 vUv;void main(){ivec2 p=ivec2(gl_FragCoord.xy);
    gl_FragColor=texture2D(a,vUv)+texelFetch(a,p,0)+vec4(textureSize(a,0),0.,0.)+texelFetch(d,p,0)+texture2D(d,vUv);}`
  const of=pictures=>{const w=translate(preprocess(src,{}),{stage:'fragment',globals:{gl_FragCoord:'vec4',gl_FragColor:'vec4'},pictures});return w.code+w.parts}
  const plain=of({}),turned=of({a:'picture',d:'depth'})
  assert.ok(!/l_up|l_row|l_dot/.test(plain));for(const h of ['l_up(','l_row(','l_dot('])assert.ok(turned.includes(h),h)
})

test('what a pass reads says which program it needs: depth or colour, smooth or not, how many samples, given back or not',()=>{
  const colour=new T.WebGLRenderTarget(4,4),depth=new T.WebGLRenderTarget(4,4,{samples:4,depthTexture:new T.DepthTexture(4,4)}),key=(t,gone)=>picturesOf({t:{value:t},n:{value:1}},gone)
  assert.deepEqual(key(colour.texture).of,{t:'picture'});assert.deepEqual(key(depth.depthTexture).of,{t:'depth'})
  assert.notEqual(key(colour.texture).key,key(depth.depthTexture).key)
  const float=new T.WebGLRenderTarget(4,4,{type:T.FloatType});assert.notEqual(key(colour.texture).key,key(float.texture).key)
  // One that was given back is read as none: WebGPU would refuse the frame.
  assert.deepEqual(key(depth.depthTexture,()=>true),key(null))
  // The sun's shadow map is compared, not looked at.
  const sun=new T.DepthTexture(4,4);sun.compareFunction=T.LessCompare;assert.deepEqual(key(sun).of,{})
})

test('drawsFloats: always under WebGPU, by the extension under WebGL',()=>{
  assert.equal(drawsFloats({isWebGPURenderer:true}),true)
  assert.equal(drawsFloats({extensions:{has:n=>n==='EXT_color_buffer_float'}}),true)
  assert.equal(drawsFloats({extensions:{has:()=>false}}),false);assert.equal(drawsFloats(null),false)
})

test('readback under WebGPU: the patch from the bottom left, rows from the bottom up, red first, some frames later',async()=>{
  const W=8,H=6,canvas=(x,y)=>[10*x,10*y,7,255] // y from the top, as the card holds it; blue first
  let there;const asked=[]
  const buffers=[],device={
    createBuffer:({size})=>{const b={data:new Uint8Array(size),mapAsync:()=>new Promise(r=>{there=r}),getMappedRange(){return this.data.buffer},unmap(){},destroy(){}};buffers.push(b);return b},
    createCommandEncoder:()=>({copyTextureToBuffer:({origin},{buffer,offset,bytesPerRow},{width,height})=>{asked.push(origin)
      for(let y=0;y<height;y++)for(let x=0;x<width;x++){const [r,g,b,a]=canvas(origin.x+x,origin.y+y);buffer.data.set([b,g,r,a],offset+y*bytesPerRow+4*x)}},finish(){}}),
    queue:{submit(){}}}
  const renderer={isWebGPURenderer:true,backend:{device},getRenderTarget:()=>null,getContext:()=>({getCurrentTexture:()=>({format:'bgra8unorm',width:W,height:H})})}
  const r=readback();assert.equal(r.busy,false)
  assert.equal(r.copy(renderer,[[2,1,2,2]]),true);assert.deepEqual(asked,[{x:2,y:3}]);assert.equal(r.busy,true)
  assert.equal(r.take(),null);assert.equal(r.copy(renderer,[[0,0,1,1]]),false,'one at a time')
  there();await null;await null
  assert.deepEqual([...r.take()],[20,40,7,255,30,40,7,255,20,30,7,255,30,30,7,255]);assert.equal(r.busy,false)
  // Forgotten while on its way: the late answer counts for nothing.
  r.copy(renderer,[[2,1,2,2]]);const late=there;r.forget();late();await null;await null;assert.equal(r.take(),null);assert.equal(r.busy,false)
  assert.equal(r.copy({...renderer,getRenderTarget:()=>({})},[[0,0,1,1]]),false,'a picture beside the screen is bound')
})
