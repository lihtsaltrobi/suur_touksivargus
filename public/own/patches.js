// The pure half of the material patches under WebGPU (B1674, B2298): what the game's onBeforeCompile hooks make of three.js's shader text,
// that text as WGSL, and how a geometry's numbers fit into the vertex buffers a device has. No device and nothing of three.webgpu here:
// webgpu-patch.js sets it into three.js's nodes, own/text.js into programs of our own. docs/own-renderer.md, docs/webgpu-migration.md.
import {own as ownMirror} from '../sky-mirror-rules.js'
import * as T from '../vendor/three.module.min.js'
import {preprocess,translate,translating,packVaryings,SPLIT} from '../glsl-wgsl.js'
import {finish} from '../build-steps.js'

const library={MeshStandardMaterial:'standard',MeshPhysicalMaterial:'physical',MeshLambertMaterial:'lambert',MeshPhongMaterial:'phong',MeshBasicMaterial:'basic',MeshDepthMaterial:'depth'}
export const canPatch=type=>type in library
const plainPatch=T.Material.prototype.onBeforeCompile
// patchType: the shadow pass's stand-in for a MeshDepthMaterial (shadeOf below).
export const typeOf=m=>m.patchType??m.type
export const isPatched=m=>m.onBeforeCompile!==plainPatch&&canPatch(typeOf(m))
// B1675: a ShaderMaterial of ours is written whole, and goes the same way whole (wholeText, Whole below).
export const isWhole=m=>m.isShaderMaterial===true&&!m.isNodeMaterial
// B1676: a pass over the whole picture (bloom.js, taa.js, ao.js, volfog.js, focus.js, speed-blur.js) or a part of it (phone-hand.js), straight on
// the screen. What it reads is a picture drawn before, never one of the world's textures.
export const isPass=m=>isWhole(m)&&!m.depthTest&&!m.depthWrite&&/gl_Position=vec4\([^;]*,0\.,1\.\)/.test(m.vertexShader)
// How it reads each of them: {name:'picture'|'depth'}, and as text, by which its program is known. No picture yet: one to come.
// gone(texture): it was never drawn or was given back; a pass whose effect is off may still hold it.
export function picturesOf(uniforms,gone=()=>false){
  const out={};let key=''
  for(const n in uniforms){
    let v=uniforms[n].value;if(v!==null&&!v?.isTexture||v?.compareFunction)continue
    if(v&&gone(v))v=null
    out[n]=v?.isDepthTexture?'depth':'picture'
    key+=out[n]+(v&&(v.minFilter===T.NearestFilter&&v.magFilter===T.NearestFilter||v.type===T.FloatType)?'-':'+')+(v?.isDepthTexture&&v.renderTarget?.samples||'')
  }
  return {of:out,key}
}

// A buffer that goes by the attribute it was made of: its version, and which part of it was written anew, if whoever writes it says so every
// time (ranged). whole(): there is another copy too, which must not find the ranges emptied by this one.
export function following(b,a,whole=()=>false){
  Object.defineProperty(b,'version',{get:()=>a.version,set(){}})
  Object.defineProperty(b,'updateRanges',{get(){if(a.updateRanges.length&&(!a.ranged||whole()))a.clearUpdateRanges();return a.updateRanges}})
  return b
}

// ---- the text ----
// What stands in for three.js's chunks between the hooks; a chunk not named here is three.js's own business (or, like
// the maps, already in the numbers the nodes hand over) and leaves nothing.
const vertexChunks={
  uv_pars_vertex:'#ifdef USE_MAP\nvarying vec2 vMapUv;uniform mat3 mapTransform;\n#endif\n#ifdef USE_UV\nvarying vec2 vUv;\n#endif',
  uv_vertex:'#ifdef USE_MAP\nvMapUv=(mapTransform*vec3(uv,1.)).xy;\n#endif\n#ifdef USE_UV\nvUv=uv;\n#endif',
  color_pars_vertex:'#if defined(USE_COLOR_ALPHA)\nvarying vec4 vColor;\n#elif defined(USE_COLOR)||defined(USE_INSTANCING_COLOR)\nvarying vec3 vColor;\n#endif',
  color_vertex:'#if defined(USE_COLOR_ALPHA)\nvColor=vec4(1.);\n#elif defined(USE_COLOR)||defined(USE_INSTANCING_COLOR)\nvColor=vec3(1.);\n#endif\n#ifdef USE_COLOR\nvColor*=color;\n#endif\n#ifdef USE_INSTANCING_COLOR\nvColor.xyz*=instanceColor;\n#endif',
  beginnormal_vertex:'vec3 objectNormal=normal;',
  defaultnormal_vertex:'vec3 transformedNormal=objectNormal;\n#ifdef USE_INSTANCING\nmat3 instanceTurn=mat3(instanceMatrix);transformedNormal/=vec3(dot(instanceTurn[0],instanceTurn[0]),dot(instanceTurn[1],instanceTurn[1]),dot(instanceTurn[2],instanceTurn[2]));transformedNormal=instanceTurn*transformedNormal;\n#endif\ntransformedNormal=normalMatrix*transformedNormal;',
  begin_vertex:'vec3 transformed=position;',
  project_vertex:SPLIT+';',
  worldpos_vertex:'vec4 worldPosition=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nworldPosition=instanceMatrix*worldPosition;\n#endif\nworldPosition=modelMatrix*worldPosition;'
}
const fragmentChunks={
  uv_pars_fragment:'#ifdef USE_MAP\nvarying vec2 vMapUv;\n#endif\n#ifdef USE_UV\nvarying vec2 vUv;\n#endif',
  map_pars_fragment:'#ifdef USE_MAP\nuniform sampler2D map;\n#endif',
  color_pars_fragment:'#if defined(USE_COLOR_ALPHA)\nvarying vec4 vColor;\n#elif defined(USE_COLOR)\nvarying vec3 vColor;\n#endif',
  map_fragment:'#ifdef USE_MAP\nvec4 sampledDiffuseColor=texture2D(map,vMapUv);diffuseColor*=sampledDiffuseColor;\n#endif',
  color_fragment:'#if defined(USE_COLOR_ALPHA)\ndiffuseColor*=vColor;\n#elif defined(USE_COLOR)\ndiffuseColor.rgb*=vColor;\n#endif',
  alphatest_fragment:'#ifdef USE_ALPHATEST\nif(diffuseColor.a<alphaTest)discard;\n#endif',
  roughnessmap_fragment:'float roughnessFactor=roughness;',
  metalnessmap_fragment:'float metalnessFactor=metalness;',
  normal_fragment_begin:'float faceDirection=gl_FrontFacing?1.:-1.;vec3 normal=normalInput;',
  opaque_fragment:'#ifdef OPAQUE\ndiffuseColor.a=1.;\n#endif\ngl_FragColor=vec4(outgoingLight,diffuseColor.a);',
  tonemapping_fragment:'#ifdef TONE_MAPPING\ngl_FragColor.rgb=toneMapping(gl_FragColor.rgb);\n#endif',
  colorspace_fragment:'#ifdef SCREEN\ngl_FragColor=linearToOutputTexel(gl_FragColor);\n#endif'
}
// The fog is three.js's own text with what aerial.js, mist.js and volfog.js put in it. Its varyings are straight-line
// numbers of the place seen from the camera, so the fragment shader works them out itself.
const fogHead=()=>T.ShaderChunk.fog_pars_vertex+'\n'+T.ShaderChunk.fog_pars_fragment
const include=/^[ \t]*#include <(\w+)>/gm
const fill=(s,chunks)=>s.replace(include,(_,n)=>chunks[n]??'')
// A chunk only for what a patch may read; dropped when nothing does.
const mention=(s,name)=>new RegExp('\\b'+name+'\\b').test(s)
// Where three.js begins with the light (the basic material: with its light map; the depth material: with the depth).
// Up to there the patches work on the surface, from the opaque chunk on they work on the lit colour.
const lighting={standard:'#include <lights_physical_fragment>',physical:'#include <lights_physical_fragment>',lambert:'#include <lights_lambert_fragment>',phong:'#include <lights_phong_fragment>',basic:'ReflectedLight reflectedLight',depth:'#include <logdepthbuf_fragment>'}
const lead=/ReflectedLight reflectedLight = ReflectedLight\([^;]*;/g
const own=/uniform (vec3|float) (diffuse|emissive|specular|shininess|roughness|metalness|opacity);/g
// The text from the opaque chunk on; with n: the last characters before it.
const late=(s,n)=>{const at=s.indexOf('#include <opaque_fragment>');return n?s.slice(0,at).trimEnd().slice(n):s.slice(at)}
const between=(s,kind,tail)=>s.slice(s.indexOf(lighting[kind]),s.lastIndexOf(tail,s.indexOf('#include <opaque_fragment>')))

// B1258: the wind's two uniforms (wind.js) stand in three.js's own shaders, for whatever patch reads them.
const sharedOf=lib=>lib.uniforms?.windWay?{windWay:lib.uniforms.windWay,windGusts:lib.uniforms.windGusts}:{}
// Runs the material's patches on three.js's text: {vertex, fragment, uniforms, late}. late: a patch works on the lit colour.
export function patchText(material,renderer=null){
  const kind=library[typeOf(material)],lib=T.ShaderLib[kind],s={vertexShader:lib.vertexShader,fragmentShader:lib.fragmentShader,uniforms:sharedOf(lib),defines:material.defines??{},name:material.type}
  material.onBeforeCompile(s,renderer)
  let fragment=s.fragmentShader.replace(own,'').replace(/varying vec3 vViewPosition;|varying vec2 vHighPrecisionZW;|#ifndef FLAT_SHADED\s*varying vec3 vNormal;\s*#endif/g,'')
  const cut=fragment.indexOf(lighting[kind]),end=fragment.indexOf('#include <opaque_fragment>')
  if(cut<0||(kind!=='depth'&&end<cut))throw new Error('the lighting is not where it was in '+material.type)
  // Lines right before the opaque chunk (the clouds' colour, view.js) belong to the lit colour as well; a patch within
  // the lighting itself would be lost, so it is refused.
  const tail=kind==='depth'?'':late(lib.fragmentShader,-60),after=kind==='depth'?end:fragment.lastIndexOf(tail,end)+tail.length
  if(kind!=='depth'&&between(s.fragmentShader,kind,tail)!==between(lib.fragmentShader,kind,tail))throw new Error('a patch within the lighting of '+material.type)
  const lit=kind!=='depth'&&(late(s.fragmentShader)!==late(lib.fragmentShader)||!!fragment.slice(after,end).trim())
  fragment=fragment.slice(0,cut)+(lit?`${SPLIT};vec3 outgoingLight=outgoingInput;\n${T.ShaderChunk.fog_vertex}\n${fragment.slice(after)}`:'}')
  if(kind==='depth')fragment=fragment.replace(/#if DEPTH_PACKING == 3200[^]*?#endif/g,'')
  if(kind!=='basic')fragment=fragment.replace(lead,'')
  let vertex=s.vertexShader.replace(/varying vec3 vViewPosition;|vViewPosition = - mvPosition\.xyz;|varying vec2 vHighPrecisionZW;|vHighPrecisionZW = gl_Position\.zw;/g,'')
  const chunks={...vertexChunks}
  if(!mention(s.vertexShader.replace(include,''),'transformedNormal'))chunks.defaultnormal_vertex=''
  if(!mention(s.vertexShader.replace(include,''),'worldPosition')||/vec4 worldPosition/.test(s.vertexShader.replace(/#ifdef USE_TRANSMISSION[^]*?#endif/g,'')))chunks.worldpos_vertex=''
  vertex=fill(vertex.replace(/#ifdef USE_TRANSMISSION[^]*?#endif/g,''),chunks)
  const surface=fragment
  if(lit)for(const [n,u] of Object.entries(T.UniformsLib.fog))s.uniforms[n]??=u
  const fc={...fragmentChunks,...(lit?{fog_pars_fragment:fogHead(),fog_fragment:T.ShaderChunk.fog_fragment}:{})}
  if(!mention(surface.replace(include,''),'normal'))fc.normal_fragment_begin=''
  return {vertex,fragment:fill(fragment,fc),uniforms:s.uniforms,late:lit}
}

// A ShaderMaterial's own two shaders, with three.js's chunks (as the game patched them) filled in.
export function wholeText(material){
  const full=s=>s.replace(include,(_,n)=>full(fragmentChunks[n]??T.ShaderChunk[n]??(()=>{throw new Error('no chunk '+n)})()))
  return {vertex:full(material.vertexShader),fragment:full(material.fragmentShader),uniforms:material.uniforms,late:true,whole:true}
}
// For how many bones a program has room, whose figure has n. Never none: a list of no length is no program (B1982).
export const boneRoom=n=>Math.max(1,Math.ceil(n/32))*32
// The defines three.js would set for this material on this mesh.
export function definesOf(material,object,scene){
  const d={...material.defines},color=object.geometry.attributes.color,vertexColors=!!material.vertexColors&&!!color
  if(material.type==='MeshStandardMaterial'||material.type==='MeshPhysicalMaterial'){d.STANDARD='';if(scene?.userData?.skylight)d.USE_ENVMAP=''} // B1674: the city's mirror (skylight.js)
  if(material.map)d.USE_MAP=''
  if(vertexColors){d.USE_COLOR='';if(color.itemSize===4)d.USE_COLOR_ALPHA=''}
  if(object.isInstancedMesh){d.USE_INSTANCING='';if(object.instanceColor)d.USE_INSTANCING_COLOR=''}
  if(material.flatShading)d.FLAT_SHADED=''
  if(material.side===T.DoubleSide)d.DOUBLE_SIDED=''
  if(material.alphaTest>0)d.USE_ALPHATEST=''
  if(!material.transparent&&material.blending===T.NormalBlending)d.OPAQUE=''
  if(material.fog&&scene?.fog){d.USE_FOG='';if(scene.fog.isFogExp2)d.FOG_EXP2=''}
  return d
}
const vertexGlobals={position:'vec3',normal:'vec3',uv:'vec2',instanceMatrix:'mat4',instanceColor:'vec3',modelMatrix:'mat4',modelViewMatrix:'mat4',viewMatrix:'mat4',projectionMatrix:'mat4',normalMatrix:'mat3',cameraPosition:'vec3',mvPosition:'vec4',gl_Position:'vec4'}
const fragmentGlobals={diffuse:'vec3',opacity:'float',emissive:'vec3',roughness:'float',metalness:'float',alphaTest:'float',normalInput:'vec3',vNormal:'vec3',vViewPosition:'vec3',mvPosition:'vec4',viewMatrix:'mat4',cameraPosition:'vec3',gl_FragCoord:'vec4',gl_FrontFacing:'bool',gl_FragColor:'vec4',outgoingInput:'vec3'}
// What three.js declares for a ShaderMaterial; all else it brings itself.
const {mvPosition:_,...wholeVertex}=vertexGlobals,wholeFragment=Object.fromEntries(['viewMatrix','cameraPosition','gl_FragCoord','gl_FrontFacing','gl_FragColor'].map(n=>[n,fragmentGlobals[n]]))
// The picture's end on the screen. look: '' into a render target (linear, no curve), 'linear' for a material that is not
// tone mapped, or the name of the curve, taken from three.js's chunk as main.js left it (light-rules.js, tone-rules.js).
const encode='vec4 linearToOutputTexel(vec4 c){return vec4(mix(pow(max(c.rgb,vec3(0.)),vec3(.41666))*1.055-vec3(.055),c.rgb*12.92,step(c.rgb,vec3(.0031308))),c.a);}\n'
export function curveText(name){
  const all=[...T.ShaderChunk.tonemapping_pars_fragment.matchAll(/^(?:const )?\w+ (\w+)\s*(?:=[^;]*;|\([^)]*\)\s*\{(?:.*\}$|[^]*?^\}))/gm)],out=new Set()
  const add=n=>{const m=all.find(m=>m[1]===n);if(!m)throw new Error('no tone curve '+n);for(const o of all)if(o!==m&&!out.has(o[0])&&mention(m[0],o[1]))add(o[1]);out.add(m[0])}
  add(name);return [...out].join('\n')+'\n'
}
const lookHead=look=>!look?'':encode+(look==='linear'?'':`uniform float toneMappingExposure;\n${curveText(look)}vec3 toneMapping(vec3 c){return ${look}(c);}\n`)
const lookDefines=look=>!look?{}:look==='linear'?{SCREEN:''}:{SCREEN:'',TONE_MAPPING:''}
// The patches of a material as WGSL. text: patchText(); near: which of its textures have no smooth sampling.
export const wgslOf=(...of)=>finish(wgslSteps(...of))
// B1982: in steps, for a text that is made beside the pictures: a house's took one of them 5 to 14 ms.
export function* wgslSteps(text,defines,near=[],look='',pictures={}){
  if(!text.late||text.pass)look=''
  const ofVertex=text.whole?wholeVertex:vertexGlobals,ofFragment=text.whole?wholeFragment:fragmentGlobals
  const lines=preprocess(lookHead(look)+text.fragment,{...defines,...lookDefines(look),...(('USE_INSTANCING_COLOR' in defines)?{USE_COLOR:''}:{})});yield
  const f=yield* translating(lines,{stage:'fragment',globals:ofFragment,near,pictures});yield
  const above=preprocess(text.vertex,defines);yield
  const v=yield* translating(above,{stage:'vertex',globals:{...ofVertex,color:'USE_COLOR_ALPHA' in defines?'vec4':'vec3'},near})
  // Only what the fragment shader reads crosses over.
  const cross=Object.entries(f.varyings).filter(([n])=>f.used.has(n)&&!f.written.has(n)&&!(n in ofFragment))
  for(const [n] of cross)if(!(n in v.varyings))throw new Error('the vertex shader has no varying '+n)
  return {vertex:v,fragment:f,pack:packVaryings(cross)}
}

// The end of a material without a patch of the lit colour: lit in, on the screen (and fogged) out.
export function endWgsl(fog,look){
  const src=`${lookHead(look)}${fog?fogHead():''}\nvoid main(){\n${fog?T.ShaderChunk.fog_vertex:''}\ngl_FragColor=litInput;\n${fragmentChunks.tonemapping_fragment}\n${fragmentChunks.colorspace_fragment}\n${fog?T.ShaderChunk.fog_fragment:''}\n}`
  return translate(preprocess(src,{...(fog?{USE_FOG:''}:{}),...lookDefines(look)}),{globals:{...fragmentGlobals,litInput:'vec4'},prefix:'f'})
}

// B2002: near-light.js's text; it stands beside a material's patches in one shader, so its names begin with n_.
export const nearWgsl=(text,defines)=>translate(preprocess(text,defines),{prefix:'n',globals:{geometryPosition:'vec3',geometryNormal:'vec3',geometryViewDir:'vec3',viewMatrix:'mat4',cameraPosition:'vec3',nearColour:'vec3',nearRough:'float',nearSpecular:'vec3',nearF90:'float',metalnessFactor:'float',diffuseColor:'vec4',...ownMirror}})

// ---- the vertex buffers ----
// A WebGPU device takes 8 vertex buffers, one per attribute; the roads have more. Theirs with one or two numbers go
// together, four numbers to a buffer (geometry.packed says where); the arrays the game keeps stay as they are. So does
// one whose step is not a multiple of 4 bytes (grove.js treeFade, the colours of phone-hand.js), which WebGPU cannot read at all. B1675: where that is not enough (the
// streaks on the wet road: seven of four numbers for each), those of four numbers per instance share one buffer, side by side.
export const count=g=>{let n=0;for(const _ in g.attributes)n++;return n}
const odd=a=>!a.isInterleavedBufferAttribute&&a.itemSize<4&&a.array.BYTES_PER_ELEMENT*a.itemSize%4!==0
// B1982: straight from array to array: asked of three.js one by one (getComponent) the corners of one tile's roads were half a million calls
// in one picture, and those of the crowds and cars ten thousand in each.
const whole=new Map([[Float32Array,[1]],[Uint32Array,[4294967295]],[Uint16Array,[65535]],[Uint8Array,[255]],[Int32Array,[2147483647,1]],[Int16Array,[32767,1]],[Int8Array,[127,1]]])
function copyInto(to,at,step,a,size){
  const n=a.count,data=a.isInterleavedBufferAttribute?a.data:null,from=data?data.array:a.array,by=data?data.stride:a.itemSize,most=a.normalized?whole.get(from.constructor):null
  if(a.normalized&&!most){for(let i=0;i<n;i++)for(let k=0;k<size;k++)to[at+step*i+k]=a.getComponent(i,k);return}
  let s=data?a.offset:0,t=at
  if(most&&most[0]!==1){const [div,signed]=most;for(let i=0;i<n;i++,s+=by,t+=step)for(let k=0;k<size;k++){const v=from[s+k]/div;to[t+k]=signed&&v<-1?-1:v}}
  else for(let i=0;i<n;i++,s+=by,t+=step)for(let k=0;k<size;k++)to[t+k]=from[s+k]
}
// three: those of three numbers per instance too (text.js: the crowds, whose matrices are a buffer like any other there).
export function fit(g,room,three=false){
  for(const n in g.attributes)if(n.startsWith('pack'))delete g.attributes[n]
  g.packed=null;g.packedAt=count(g);g.packedFor=room;g.packedAll=three
  const tight=g.packedAt>room
  // Per corner and per instance apart: a buffer steps by the one or the other.
  const p={};let first=0
  for(const each of [false,true]){
    const small=Object.keys(g.attributes).filter(n=>{const a=g.attributes[n];return (tight||odd(a))&&!!a.isInstancedBufferAttribute===each&&!a.isInterleavedBufferAttribute&&(a.itemSize<3||odd(a))&&!['uv','position','normal'].includes(n)&&!n.startsWith('pack')}).sort((a,b)=>g.attributes[b].itemSize-g.attributes[a].itemSize||(a<b?-1:1))
    if(small.length<2&&!small.some(n=>odd(g.attributes[n])))continue
    const {slots,list}=packVaryings(small.map(n=>[n,['float','vec2','vec3'][g.attributes[n].itemSize-1]])),points=g.attributes[small[0]].count
    const arrays=Array.from({length:slots},()=>new Float32Array(points*4))
    for(const {name,slot,at,size} of list){
      const a=g.attributes[name];copyInto(arrays[slot],at,4,a,size)
      p[name]={slot:first+slot,at,size,fields:'xyzw'.slice(at,at+size),of:a,version:a.version}
    }
    arrays.forEach((a,i)=>g.setAttribute('pack'+(first+i),each?new T.InstancedBufferAttribute(a,4):new T.BufferAttribute(a,4)))
    first+=slots
  }
  // Still too many: those with four numbers per instance side by side in one buffer.
  const wide=Object.keys(g.attributes).filter(n=>{const a=g.attributes[n];return a.isInstancedBufferAttribute&&(a.itemSize===4||three&&a.itemSize===3&&!p[n])&&a.array instanceof Float32Array&&!n.startsWith('pack')})
  if(g.packedAt-Object.keys(p).length+first>room&&wide.length>1){
    const all=new T.InstancedInterleavedBuffer(new Float32Array(g.attributes[wide[0]].count*4*wide.length),4*wide.length,1)
    wide.forEach((n,i)=>{
      const size=g.attributes[n].itemSize;p[n]={slot:first+i,at:0,size,fields:'xyzw'.slice(0,size),of:null,version:-1}
      g.setAttribute('pack'+(first+i),new T.InterleavedBufferAttribute(all,4,4*i))
    })
    first+=wide.length
  }
  if(first){g.packed=p;g.packedAt=count(g);refit(g)}
}
// Whether something had changed.
export function refit(g){
  let any=false
  for(const n in g.packed){
    const p=g.packed[n],a=g.attributes[n];if(!a||a===p.of&&a.version===p.version)continue
    const to=g.attributes['pack'+p.slot],step=to.data?.stride??4,from=(to.offset??0)+p.at;p.of=a;p.version=a.version
    copyInto(to.array,from,step,a,p.size)
    to.needsUpdate=any=true
  }
  return any
}
