// B2298: a material as a WebGPU program: whole WGSL for its vertices and its pixels, without three.js's node system. Pure: no device, runs
// in Node. docs/own-renderer.md has the agreement between this, store.js (what lies on the card) and frame.js (the picture).
//
// The game's own shader text (onBeforeCompile patches, ShaderMaterials) stays GLSL and is translated (patches.js, glsl-wgsl.js); the
// lighting (light-text.js), instancing, bones, sprites, shadows and the frame round them are written here by hand, after what three.js
// r182 makes of the same materials. So are the parts that the game has in three.js's place under WebGPU already: the sun's maps
// (own/shadows.js), the rooms' and lamps' light with the sky's (near-light.js, sky-mirror-rules.js), the light from behind
// (own/edges.js), and the end of every material (curve, sRGB, fog: patches.js endWgsl).
//
// What a program reads, in every program in the same way:
//   group 0: binding 0 the camera (CAMERA), binding 1 the common numbers (places.js)
//   group 1: its textures; a sampler stands at the binding after its texture's
//   group 2: binding 0 the draw's own block: the model matrix, the normal's matrix, then what is the material's own
//   group 3: binding 0 the bones
import * as T from '../kit/shaded.js'
import {mip} from '../taa-rules.js'
import {asks,own as ownMirror,skyGlsl} from '../sky-mirror-rules.js'
import {cityShader} from '../mirror-rules.js'
import {backLight} from '../back-light-rules.js'
import {edgesWgsl} from './edges.js'
import {finish} from '../build-steps.js'
import {canPatch,isPatched,isWhole,isPass,typeOf,picturesOf,patchText,wholeText,boneRoom,definesOf,wgslSteps,endWgsl,nearWgsl,fit,refit,count} from './patches.js'
import {table,read,readOne,put,LIGHT,LIGHTS,FIXED,ROOM} from './places.js'
import {surface,models,lightsText,mirrorText} from './light-text.js'
import {dfg} from './dfg.js'
import {grains,fromTable} from './grains.js'
import {layoutOf} from './store-rules.js'
export {squares} from './points.js' // a cloud of points is drawn as small squares, a ShaderMaterial on a mesh: programOf() is asked for that
export {refit,ROOM}

// ---- the camera block ----
// In floats. fine: what eye leaves over when it is rounded (B2357: 200 km from the middle of the map the card's numbers step by 1.6 cm, and everything
// trembled as the camera went); w: by how many steps larger copies of the surfaces' pictures are read (taa-rules.js mip, B2447). viewport: x, y, width and height in pixels of the whole picture drawn into; eye: w 1 for a perspective; range: near, far.
export const CAMERA={size:64,view:0,projection:16,viewProjection:32,eye:48,viewport:52,range:56,fine:60}
const both=new T.Matrix4(),round=Math.fround,eye=new T.Vector3()
export function fillCamera(data,camera,width,height){
  const {matrixWorldInverse:v,projectionMatrix:p}=camera
  data.set(v.elements,CAMERA.view);data.set(p.elements,CAMERA.projection);data.set(both.multiplyMatrices(p,v).elements,CAMERA.viewProjection)
  eye.setFromMatrixPosition(camera.matrixWorld)
  data[CAMERA.eye]=eye.x;data[CAMERA.eye+1]=eye.y;data[CAMERA.eye+2]=eye.z;data[CAMERA.eye+3]=p.elements[11]===-1?1:0
  data[CAMERA.fine]=eye.x-round(eye.x);data[CAMERA.fine+1]=eye.y-round(eye.y);data[CAMERA.fine+2]=eye.z-round(eye.z);data[CAMERA.fine+3]=mip.by
  data[CAMERA.viewport]=data[CAMERA.viewport+1]=0;data[CAMERA.viewport+2]=width;data[CAMERA.viewport+3]=height
  data[CAMERA.range]=camera.near;data[CAMERA.range+1]=camera.far
  return data
}
// B2447: a surface's picture read that much sharper.
const sharper=`fn sharp_(t:texture_2d<f32>,s:sampler,at:vec2<f32>)->vec4<f32>{return textureSampleBias(t,s,at,camera.fine.w);}
fn slope_(t:texture_2d<f32>,s:sampler,at:vec2<f32>,x:vec2<f32>,y:vec2<f32>)->vec4<f32>{let k=exp2(camera.fine.w);return textureSampleGrad(t,s,at,x*k,y*k);}`
const cameraText=`struct Camera{view:mat4x4<f32>,projection:mat4x4<f32>,viewProjection:mat4x4<f32>,eye:vec4<f32>,viewport:vec4<f32>,range:vec4<f32>,fine:vec4<f32>}
@group(0) @binding(0) var<uniform> camera:Camera;
@group(0) @binding(1) var<uniform> commons:array<vec4<f32>,${ROOM}>;`

// ---- the draw's own block ----
// In floats: the model matrix, the normals' matrix (three columns of four, at the foot of each what the thing's place leaves over when it is rounded:
// x, y, z), then the material's.
export const MODEL=0,NORMAL=16,HEAD=28
const turn=new T.Matrix3()
export function fillHead(data,at,matrixWorld){
  data.set(matrixWorld.elements,at)
  const e=turn.getNormalMatrix(matrixWorld).elements
  const m=matrixWorld.elements
  for(let c=0;c<3;c++){for(let r=0;r<3;r++)data[at+NORMAL+4*c+r]=e[3*c+r];data[at+NORMAL+4*c+3]=m[12+c]-round(m[12+c])}
}
// Whether the block v is of a thing that stands so.
export function standsSo(v,e){
  for(let i=0;i<16;i++)if(v[i]!==round(e[i]))return false
  for(let c=0;c<3;c++)if(v[NORMAL+4*c+3]!==round(e[12+c]-round(e[12+c])))return false
  return true
}
// The rest of it, for this thing in this material.
export function fillOwn(program,data,at,object,material,eye){
  for(const f of program.own.fields)if(f.of!=='head')put(data,at+f.at,f.type,f.read(object,material,eye))
}
const headFields=[{name:'model',at:MODEL,type:'mat4',of:'head',read:o=>o.matrixWorld},{name:'normal',at:NORMAL,type:'mat3',of:'head',read:o=>turn.getNormalMatrix(o.matrixWorld)}]
const floatsOf=type=>{
  const m=/^(\w+)\[(\d+)\]$/.exec(type);if(m)return (m[1]==='mat4'?16:4)*+m[2]
  return {float:1,int:1,uint:1,bool:1,vec2:2,ivec2:2,uvec2:2,vec3:3,ivec3:3,uvec3:3,color:3,vec4:4,ivec4:4,uvec4:4,mat2:8,mat3:12,mat4:16}[type]??(()=>{throw new Error('own/text: no room for '+type)})()
}

// ---- the vertex buffers ----
const BUFFERS=8,LOCATIONS=16
// How the corners' numbers called `name` lie on the card (store-rules.js): base: what the shader gets, data: the array several share.
function lie(name,a){
  const {format,offset,each}=layoutOf(a)
  return {name,format,offset,each,base:format.startsWith('uint')?'u32':format.startsWith('sint')?'i32':'f32',data:a.isInterleavedBufferAttribute?a.data:null}
}
// Its own matrices and colours leave an instanced mesh fewer buffers for its corners.
const roomOf=o=>o.isInstancedMesh?BUFFERS-(o.instanceColor?1:0)-1:BUFFERS
// Puts numbers together where a device has too few buffers, or cannot read them at all (patches.js fit); the geometry keeps where they went.
export function fitted(object,geometry=object.geometry){
  const room=roomOf(object)
  if(geometry.packed===undefined||geometry.packedAt!==count(geometry)||room<geometry.packedFor||!geometry.packedAll&&!geometry.packed)fit(geometry,room,true)
  else if(geometry.packed)refit(geometry)
  return geometry
}
// The attribute whose buffer goes to a slot of a program: what store.js buffer() is asked for.
export function sourceOf(name,object,geometry=object.geometry){
  if(name==='instanceMatrix')return object.instanceMatrix
  if(name==='instanceColor')return object.instanceColor
  return geometry.attributes[name]
}
function lies(object,geometry){
  const all=new Map(),shared=[];let key=''
  // (By name: a bent car's numbers lie in another order than those of the whole one.)
  for(const name of Object.keys(geometry.attributes).sort()){
    const p=geometry.packed?.[name];if(p&&!name.startsWith('pack')){key+=`${name}>${p.slot}.${p.fields};`;continue}
    const a=geometry.attributes[name]
    // What no text can read is no matter until one asks for it.
    let l;try{l=lie(name,a)}catch(e){l={name,wrong:e.message}}
    all.set(name,l)
    let of=-1;if(l.data){of=shared.indexOf(l.data);if(of<0)of=shared.push(l.data)-1}
    key+=l.wrong?`${name}!;`:`${name}:${l.format},${l.offset},${l.each},${of};`
  }
  return {all,packed:geometry.packed??null,key}
}

// ---- what a material brings ----
const plainMaps=['alphaMap','aoMap','bumpMap','displacementMap','envMap','lightMap','metalnessMap','normalMap','roughnessMap','specularMap','gradientMap','clearcoatMap','clearcoatNormalMap','clearcoatRoughnessMap','iridescenceMap','iridescenceThicknessMap','sheenColorMap','sheenRoughnessMap','specularColorMap','specularIntensityMap','transmissionMap','thicknessMap','anisotropyMap']
const glass=['clearcoat','iridescence','sheen','transmission','anisotropy','dispersion']
const drawnTypes={MeshBasicMaterial:'basic',MeshLambertMaterial:'lambert',MeshPhongMaterial:'phong',MeshStandardMaterial:'standard',MeshPhysicalMaterial:'physical',MeshMatcapMaterial:'matcap',LineBasicMaterial:'line',SpriteMaterial:'sprite',ShaderMaterial:'whole'}
const nameOf=m=>`${m.name||m.type}`
// Throws with the name of what is asked for and not written here, instead of leaving it out of the picture.
function check(material,object,geometry){
  const no=what=>{throw new Error(`own/text: ${what} (${nameOf(material)}${object.name?' on '+object.name:''})`)}
  if(object.isPoints)no('points go through squares()')
  if(object.isBatchedMesh)no('a BatchedMesh')
  if(geometry.morphAttributes?.position?.length||geometry.morphAttributes?.normal?.length)no('morph targets')
  if(object.isInstancedMesh&&object.morphTexture)no('morph targets of instances')
  if(material.isNodeMaterial||material.isRawShaderMaterial)no('the material type '+material.type)
  if(!drawnTypes[material.type])no('the material type '+material.type)
  if(!isPatched(material)&&material.onBeforeCompile!==T.Material.prototype.onBeforeCompile)no('a patch of a '+material.type)
  if(material.isShaderMaterial)return
  for(const n of plainMaps)if(material[n])no(n)
  if(material.isMeshPhysicalMaterial)for(const n of glass)if(material[n]>0)no(n)
  if(material.wireframe)no('wireframe')
  if(material.clippingPlanes?.length)no('clippingPlanes')
  if(material.alphaHash)no('alphaHash')
  if(material.dithering)no('dithering')
}

const curves={[T.CustomToneMapping]:'CustomToneMapping',[T.AgXToneMapping]:'AgXToneMapping',[T.ACESFilmicToneMapping]:'ACESFilmicToneMapping'}
const black=new T.Color(0),encoded=new T.Color(),v1=new T.Vector3(),v2=new T.Vector3(),tint=new T.Color()
let glowOf=null
const field=(name,type,read,of='material')=>[name,{type,read,of}]
// The material's own numbers that the text here names: @m{name}.
const ownFields=Object.fromEntries([
  field('color','vec3',(o,m)=>m.color),field('opacity','float',(o,m)=>m.opacity),field('alphaTest','float',(o,m)=>m.alphaTest),
  field('emissive','vec3',(o,m)=>(glowOf??=new T.Color()).copy(m.emissive).multiplyScalar(m.emissiveIntensity??1)),
  field('roughness','float',(o,m)=>m.roughness),field('metalness','float',(o,m)=>m.metalness),
  field('specular','vec3',(o,m)=>m.specular),field('shininess','float',(o,m)=>Math.max(m.shininess,1e-4)),
  field('mirror','vec4',(o,m)=>{const r=((m.ior-1)/(m.ior+1))**2,k=m.specularIntensity,c=m.specularColor;return {x:Math.min(r*c.r,1)*k,y:Math.min(r*c.g,1)*k,z:Math.min(r*c.b,1)*k,w:k}}),
  field('mapPlace','mat3',(o,m)=>placeOf(m.map)),field('glowPlace','mat3',(o,m)=>placeOf(m.emissiveMap)),
  field('rotation','float',(o,m)=>m.rotation),field('center','vec2',o=>o.center,'object'),
  field('bind','mat4',o=>o.bindMatrix,'object'),field('unbind','mat4',o=>o.bindMatrixInverse,'object')
])
const same=new T.Matrix3()
function placeOf(t){if(!t)return same;if(t.matrixAutoUpdate)t.updateMatrix();return t.matrix}
// Its pictures: @t{name}.
const ownPictures={map:m=>m.map,emissiveMap:m=>m.emissiveMap,matcap:m=>m.matcap,grains}

// kept: what kept() gave on an earlier visit (places.js).
export function makeText({kept=null}={}){
  const commons=table({kept})
  // What the pass being drawn has of its own; enter() sets it. The wrappers below read it whenever the common numbers are written.
  const now={fog:null,exposure:1,screen:true,backColour:tint}
  const lamps={value:new Float32Array(4*LIGHT*LIGHTS)}
  const look={toneMappingExposure:{get value(){return now.exposure}},
    // The fog's colour is in the picture's own colours, as WebGLRenderer hands it over.
    fogColor:{get value(){const c=now.fog?.color??black;return now.screen?encoded.copy(c).convertLinearToSRGB():c}},
    fogNear:{get value(){return now.fog?.near??0}},fogFar:{get value(){return now.fog?.far??1}},fogDensity:{get value(){return now.fog?.density??0}}}
  const sunColour={get value(){return now.backColour}}
  commons.place('lights',`vec4[${LIGHT*LIGHTS}]`,lamps)

  // ---- a material's patches, run once per version ----
  // {text, uniforms, shared: {name: what makes it the same number for others too}, pictures}. On the material itself, as _patch is.
  function patchOf(m){
    if(m._text&&m._text.version===m.version&&m._text.by===commons)return m._text
    const p=isWhole(m)?wholeOf(m):partsOf(m)
    p.version=m.version;p.by=commons;p.programs=new Map();p.names=Object.keys(p.shared).join();p.id=idOf(p.text.vertex+'\0'+p.text.fragment)
    return m._text=p
  }
  function partsOf(m){
    const text=patchText(m),again=patchText(m),{uniforms}=text,shared={}
    if(text.late)Object.assign(uniforms,look)
    for(const [n,w] of Object.entries(uniforms)){
      // The same object on both runs is shared; so is one that a wrapper made anew holds. A plain number in a new wrapper is the material's own.
      const k=w?.still?null:again.uniforms[n]===w||w===look[n]?w:w.value&&typeof w.value==='object'&&w.value===again.uniforms[n]?.value?w.value:null
      if(k)shared[n]=k
    }
    // Its picture is always its own: materials that differ in nothing else are one program.
    if(m.map!==undefined){uniforms.map={get value(){return m.map}};uniforms.mapTransform={get value(){return placeOf(m.map)}};delete shared.map;delete shared.mapTransform}
    return {text,uniforms,shared}
  }
  // A ShaderMaterial: its {value} objects are shared, but not those that a copy holds itself while it inherits the others (sea.js),
  // nor those of a pass over the whole picture, which nobody else reads.
  function wholeOf(m){
    const pass=isPass(m),uniforms={},shared={},copy=Object.getPrototypeOf(m.uniforms)!==Object.prototype
    for(const n in m.uniforms){uniforms[n]=m.uniforms[n];if(!pass&&(!copy||!Object.hasOwn(m.uniforms,n)))shared[n]=uniforms[n]}
    Object.assign(uniforms,look);Object.assign(shared,look)
    return {text:{...wholeText(m),uniforms,pass},uniforms,shared,pass}
  }
  const ids=new Map(),idOf=text=>{let i=ids.get(text);if(i===undefined)ids.set(text,i=ids.size);return i}

  // ---- what of the pass a text depends on ----
  const lookOf=(pass,m)=>pass.srgb?m.toneMapped!==false&&curves[pass.tone]||'linear':''
  // The lights in one order: by kind, then as the scene has them. The text names their places by it.
  const none=[]
  function sorted({lights:l}){
    if(!l)return none
    if(l.probe?.length)throw new Error('own/text: a light probe')
    return [...l.sun??none,...l.spot??none,...l.point??none,...l.hemi??none,...l.ambient??none]
  }
  const cloudMap=()=>T.UniformsLib.lights.cloudMap
  function lettersOf(list,pass,object,near){
    if(list.length>LIGHTS)throw new Error(`own/text: ${list.length} lights, there is room for ${LIGHTS}`)
    return list.map(l=>{
      if(l.isDirectionalLight){
        let k='D'
        if(l.castShadow&&object.receiveShadow&&pass.shadows!==false){if(l!==pass.shade?.sun)throw new Error('own/text: shadows of another light than the sun ('+(l.name||l.type)+')');k+='S'}
        return l.castShadow&&cloudMap()?k+'C':k
      }
      if(l.isSpotLight||l.isPointLight){if(l.castShadow&&object.receiveShadow&&pass.shadows!==false||l.map)throw new Error('own/text: shadows or a picture of '+(l.name||l.type));return l.isSpotLight?'T':'P'}
      if(l.isHemisphereLight)return near&&T.UniformsLib.skylight&&l.userData.skylight?'K':'H'
      if(l.isAmbientLight)return 'A'
      throw new Error('own/text: the light '+l.type)
    }).join('')
  }

  // ---- the game's texts in three.js's lighting ----
  const nears=new Map(),endings=new Map();let skyText=null
  function nearOf(defines,sky){
    const key=sky+JSON.stringify(defines);let q=nears.get(key)
    if(!q)nears.set(key,q=nearWgsl(sky?skyText??=skyGlsl(T.ShaderChunk.near_lights,T.ShaderChunk,cityShader):T.ShaderChunk.near_lights,defines))
    return q
  }
  function endOf(fog,l){const key=fog+l;let q=endings.get(key);if(!q)endings.set(key,q=endWgsl(fog,l));return q}
  const edgeTexts=new Map()
  const edgeOf=(maps,shadows)=>{const key=maps+','+shadows;let q=edgeTexts.get(key);if(!q)edgeTexts.set(key,q=edgesWgsl(maps,shadows));return q}

  // ---- a program ----
  const programs=new Map(),plain=new Map(),stats={programs:0,texts:0}
  // pass: as docs/own-renderer.md has it, {kind, screen, tone, srgb, fog, lights}, and
  // shade: what sunShadows() gave (own/shadows.js), shadows: false when no maps are drawn, smoothFloats: the device's 'float32-filterable'.
  const programOf=(material,object,scene,pass)=>finish(programSteps(material,object,scene,pass))
  // The same in steps, for a text that is made beside the pictures: a house's wall takes 5 to 14 ms of them.
  // The program where it is there already, else null: nothing is put together for the answer (frame.js, when a picture has no time for a new one).
  const known=(material,object,scene,pass)=>{const q=programSteps(material,object,scene,pass,true).next();return q.done?q.value:null}
  function* programSteps(material,object,scene,pass,only=false){
    const geometry=fitted(object),shadow=pass.kind==='shadow'
    check(material,object,geometry)
    // In a shadow a thing's own patches count only where it has a depth material that says so (as in WebGPURenderer's days: own/patches.js shadeOf).
    const depth=shadow&&object.customDepthMaterial&&isPatched(object.customDepthMaterial)?object.customDepthMaterial:null
    const from=shadow?depth:isWhole(material)||isPatched(material)?material:null
    const p=from?patchOf(from):null
    const layout=lies(object,geometry),bones=object.isSkinnedMesh?boneRoom(object.skeleton.bones.length):0
    const body=[object.isInstancedMesh?object.instanceColor?'j':'i':'',bones,object.receiveShadow?'r':''].join()
    const state=(shadow?shadowState(material,depth,p,object,pass):colourState(material,p,object,scene,pass))+'|'+body+'|'+layout.key
    const cache=p?p.programs:plain
    let q=cache.get(state)
    if(q)return q
    // Materials with the same patches share the program, unless one's common numbers are other ones than those of the block.
    const key=p?p.id+'|'+p.names+'|'+state:'',shape=p?shapes.get(key):null
    if(shape){q=shape.programs.get(split(shape.names,p));if(q){cache.set(state,q);return q}}
    if(only)return null
    const made=yield* build({material,object,geometry,scene,pass,shadow,depth,p,layout,bones});q=made.program
    if(p){
      const {names,programs:all}=shape??{names:made.names,programs:new Map()}
      if(!shape)shapes.set(key,{names,programs:all})
      all.set(split(names,p),q)
    }
    cache.set(state,q)
    return q
  }
  const shapes=new Map(),translations=new Map()
  const split=(names,p)=>names.map(([n,type])=>p.shared[n]&&commons.place(n,type,p.uniforms[n],p.shared[n])>=0?1:0).join('')
  const nearest=t=>t.magFilter===T.NearestFilter&&t.minFilter===T.NearestFilter
  // Which of its pictures have no smooth sampling.
  function sharpOf(p,pass){
    const list=[]
    for(const n in p.uniforms){const t=p.uniforms[n]?.value;if(t?.isTexture&&!t.compareFunction&&(nearest(t)||(t.isDataTexture||t.isRenderTargetTexture)&&t.type===T.FloatType&&!pass.smoothFloats))list.push(n)}
    return list
  }
  const paint=m=>[m.type,m.side,m.transparent,m.blending,m.alphaTest>0,!!m.map,!!m.emissiveMap,!!m.matcap,m.flatShading,m.vertexColors,m.fog,m.premultipliedAlpha,m.alphaToCoverage,m.sizeAttenuation,m.defines?JSON.stringify(m.defines):''].join()
  function colourState(m,p,object,scene,pass){
    const lit=canPatch(m.type)?sorted(pass):[],pictures=p?.pass?picturesOf(m.uniforms):null
    return [paint(m),lookOf(pass,m),!!pass.fog,!!pass.fog?.isFogExp2,!!scene?.userData?.skylight,lettersOf(lit,pass,object,!!T.ShaderChunk.near_lights),pass.shade?.n??0,pass.shadows!==false,p?sharpOf(p,pass).join():'',pictures?.key??'',pass.smoothFloats?1:0].join('/')
  }
  const cuts=(m,depth)=>m.alphaTest>0&&!!m.map&&!depth
  const shadowState=(m,depth,p,object,pass)=>['shadow',depth?1:0,cuts(m,depth),m.alphaTest>0,!!depth?.map,object.instanceColor?1:0,p?sharpOf(p,pass).join():''].join('/')

  function* build({material:m,object,geometry,scene,pass,shadow,depth,p,layout,bones}){
    const whole=!shadow&&isWhole(m),kind=shadow?'shadow':drawnTypes[m.type]
    const pieces=makePieces(p,depth)
    const from=depth?{type:'MeshDepthMaterial',defines:depth.defines,map:depth.map,alphaTest:m.alphaTest,side:m.side,transparent:true}:m
    const defines=p?definesOf(from,object,{fog:pass.fog,userData:scene?.userData}):null
    const pictures=p?.pass?picturesOf(m.uniforms):null
    const l=shadow?'':lookOf(pass,m)
    let w=null
    if(p){
      // A program for the shadows has no end: no curve, no fog.
      const sharp=sharpOf(p,pass),end=p.text.late&&!pictures?l:'',key=p.id+JSON.stringify([defines,sharp,end,pictures?.of])
      w=translations.get(key)
      if(!w){w=yield* wgslSteps(p.text,defines,sharp,end,pictures?.of);translations.set(key,w)}
      yield
    }
    const lit=shadow||!canPatch(m.type)?[]:sorted(pass)
    const io=makeIo({layout,object,geometry})
    const f=shadow?shadowPixels({m,depth,w,pieces,io}):whole?wholePixels({w,pieces,io}):yield* colourPixels({kind,m,p,w,pieces,io,lit,pass,scene,object,l})
    yield
    const v=corners({kind,m,w,pieces,io,object,geometry,bones,whole})
    yield
    const types=w?{...w.vertex.uniforms,...w.fragment.uniforms}:{}
    return {program:bring({v,f,pieces,io,bones,pictures,p}),names:Object.entries(types).filter(([n,t])=>p.shared[n]&&!t.startsWith('sampler')).sort(([a],[b])=>a<b?-1:1)}
  }

  // ---- the names in a text ----
  // Every piece of text (the patches g, the rooms n, the sun's maps c, the light from behind b, the end f) has uniforms of its own; here
  // each gets one name for the whole program: @c{} a common number, @o{} one of the draw's own, @t{} and @s{} a picture and its sampler.
  function makePieces(p,depth){
    const used=new Map(),pictures=new Map(),seen=new Map()
    const readOf=n=>(o,m)=>{const u=patchOf(depth?o.customDepthMaterial:m).uniforms[n];return u?.each?u.each(o):u?.value}
    // uniforms: {name: wrapper}; keys: what is shared; null: all of it, the same for every material.
    function join(text,types,uniforms,keys=null){
      return text.replace(/@([uts])\{(\w+)\}/g,(_,k,n)=>{
        const type=types[n],w=uniforms[n]
        if(k!=='u'){
          const id=keys?'g_'+n:pictureId(n,w)
          if(!pictures.has(id)){const read=keys&&readOf(n);pictures.set(id,{name:n,type,read:keys?(m,o)=>read(o,m):()=>w.value})}
          return `@${k}{${id}}`
        }
        // A ShaderMaterial may lack one its chunks read (the ponds have no heightFog, mist.js): 0, as in WebGL.
        if(!w){if(keys&&p?.text.whole)return zero(type);throw new Error('no uniform '+n)}
        const key=keys?keys[n]:w,at=key?commons.place(n,type,w,key):-1
        const id=keys?'g_'+n:n
        if(at>=0){used.set('c:'+n,{common:commons.names.get(n)});return `@c{${n}}`}
        if(!used.has('o:'+id))used.set('o:'+id,{field:{name:n,type,of:keys?'material':'pass',shared:!!key,still:w.still===true,each:!!w.each,read:keys?readOf(n):()=>w.value}})
        return `@o{${id}}`
      })
    }
    const names=new Map()
    // Two pieces may read one picture under one name: once then.
    function pictureId(n,w){let id=seen.get(w);if(!id){id=names.has(n)?n+names.size:n;names.set(n,w);seen.set(w,id)}return id}
    return {join,used,pictures,uniforms:p?.uniforms,keys:p?.shared}
  }
  const zero=type=>type==='float'?'0.':type==='int'?'0':type==='bool'?'false':/^vec/.test(type)?`vec${type[3]}<f32>(0.)`:(()=>{throw new Error('own/text: nothing stands in for a '+type)})()

  // ---- from corner to pixel ----
  function makeIo({layout,object,geometry}){
    const inputs=new Map(),crossing=new Map()
    // The corners' numbers called name, as `want` (a WGSL type of floats); null: this geometry has none.
    function corner(name,want){
      const p=layout.packed?.[name]
      if(p){ask('pack'+p.slot,4);const n=p.size,got=`in.pack${p.slot}.${p.fields}`,k=sizes[want];return k===n?got:k<n?`${got}.${'xyzw'.slice(0,k)}`:`vec4<f32>(${got}${n<3?',0.'.repeat(3-n):''},1.)`}
      const l=layout.all.get(name);if(!l)return null
      if(l.wrong)throw new Error(l.wrong)
      ask(name,sizes[want]);return l.base==='f32'?`in.${name}`:`${want}(in.${name})`
    }
    const sizes={'f32':1,'vec2<f32>':2,'vec3<f32>':3,'vec4<f32>':4,'vec4<u32>':4}
    function ask(name,n){const had=inputs.get(name);if(had&&had!==n)throw new Error(`own/text: ${name} is read as ${had} and as ${n} numbers`);inputs.set(name,n)}
    return {corner,inputs,crossing,layout,instances(){inputs.set('instanceMatrix',16);return 'instance'},
      tint(){inputs.set('instanceColor',3);return 'in.instanceColor'},
      // A number on its way from the corners to the pixels; value: WGSL text of the vertex shader.
      cross(name,type,value){crossing.set(name,{type,value})}}
  }

  // ---- the vertex shader ----
  function corners({kind,m,w,pieces,io,object,geometry,bones,whole}){
    const t=w?.vertex??null,lines=[],head=[],has=n=>!!geometry.attributes[n]
    const instanced=object.isInstancedMesh===true,wantsNormal=io.crossing.has('viewNormal')
    let part=null
    if(t){
      head.push(pieces.join(t.code,t.uniforms,pieces.uniforms,pieces.keys))
      part=t.parts.map(s=>pieces.join(s,t.uniforms,pieces.uniforms,pieces.keys))
      part.forEach((s,i)=>head.push(`fn patch_${i}(){${s}}`))
    }
    if(instanced&&(t?.used.has('instanceMatrix')||!whole)){io.instances();lines.push('let instance=mat4x4<f32>(in.instanceMatrix0,in.instanceMatrix1,in.instanceMatrix2,in.instanceMatrix3);')}
    if(t){
      // What a mesh does not have reads as 0, as in WebGL.
      const given={...t.attributes,uv:'vec2',color:m.vertexColors&&geometry.attributes.color?.itemSize===4?'vec4':'vec3'}
      for(const [n,type] of Object.entries(given)){
        if(!t.used.has(n)||n==='position'||n==='normal'||n==='color'&&!(n in t.attributes)&&!m.vertexColors)continue
        const v=io.corner(n,wide(type));if(v)lines.push(`g_${n}=${v};`)
      }
      const globals={position:()=>io.corner('position','vec3<f32>'),normal:()=>has('normal')?io.corner('normal','vec3<f32>'):null,instanceMatrix:()=>instanced?'instance':null,instanceColor:()=>object.instanceColor?io.tint():null,
        modelMatrix:()=>modelText,modelViewMatrix:()=>viewOfModel,viewMatrix:()=>'camera.view',projectionMatrix:()=>'glDepth*camera.projection',
        normalMatrix:()=>`mat3x3<f32>(camera.view[0].xyz,camera.view[1].xyz,camera.view[2].xyz)*${normalText}`,cameraPosition:()=>'camera.eye.xyz'}
      // The patches count in GLSL's depth, -w to w, so their projection has to as well: z' = 2z - w.
      if(t.used.has('projectionMatrix'))head.push('const glDepth=mat4x4<f32>(1.,0.,0.,0.,0.,1.,0.,0.,0.,0.,2.,0.,0.,0.,-1.,1.);')
      for(const n in globals)if(t.used.has(n)){const v=globals[n]();if(v)lines.push(`g_${n}=${v};`)}
      lines.push('patch_0();')
    }
    if(whole)lines.push('g_gl_Position.z=(g_gl_Position.z+g_gl_Position.w)*.5;','out.place=g_gl_Position;')
    else if(kind==='sprite'){
      // It faces the camera: its corners are set round its middle there.
      lines.push(`let middle=vec4<f32>(${viewOf('vec3<f32>(0.)')},1.);`,`var size=vec2<f32>(length(${modelText}[0].xyz),length(${modelText}[1].xyz));`)
      if(m.sizeAttenuation===false)lines.push('if(camera.eye.w==1.){size*=-middle.z;}')
      lines.push('let turnBy=@m{rotation};',`let corner=(${io.corner('position','vec3<f32>')}.xy-(@m{center}-vec2<f32>(.5)))*size;`,
        'let viewAt=vec4<f32>(middle.xy+mat2x2<f32>(cos(turnBy),sin(turnBy),-sin(turnBy),cos(turnBy))*corner,middle.zw);','out.place=camera.projection*viewAt;')
    }else{
      lines.push(`var at=${t?'g_transformed':io.corner('position','vec3<f32>')};`)
      if(wantsNormal)lines.push(`var normal=${!has('normal')?'vec3<f32>(0.,1.,0.)':t?.written.has('objectNormal')?'g_objectNormal':io.corner('normal','vec3<f32>')};`)
      if(bones){
        lines.push(`let bone=${io.corner('skinIndex','vec4<u32>')};`,`let share=${io.corner('skinWeight','vec4<f32>')};`,
          'let skin=share.x*bones[bone.x]+share.y*bones[bone.y]+share.z*bones[bone.z]+share.w*bones[bone.w];',
          'at=(@m{unbind}*(skin*(@m{bind}*vec4<f32>(at,1.)))).xyz;')
        if(wantsNormal)lines.push('normal=normalize((@m{unbind}*(skin*(@m{bind}*vec4<f32>(normal,0.)))).xyz);')
      }
      if(instanced){
        lines.push('at=(instance*vec4<f32>(at,1.)).xyz;')
        if(wantsNormal)lines.push('let around=mat3x3<f32>(instance[0].xyz,instance[1].xyz,instance[2].xyz);','normal=around*(normal/vec3<f32>(dot(around[0],around[0]),dot(around[1],around[1]),dot(around[2],around[2])));')
      }
      lines.push(`let viewAt=${viewOf('at')};`,'var place=camera.projection*vec4<f32>(viewAt,1.);')
      if(part?.[1]){
        if(t.used.has('mvPosition'))lines.push('g_mvPosition=vec4<f32>(viewAt,1.);')
        // What a patch adds to the depth is GLSL's, and counts half.
        const moves=t.written.has('gl_Position')
        if(moves)lines.push('g_gl_Position=place;g_gl_Position.z=g_gl_Position.z*2.-g_gl_Position.w;')
        lines.push('patch_1();')
        if(moves)lines.push('g_gl_Position.z=(g_gl_Position.z+g_gl_Position.w)*.5;place=g_gl_Position;')
      }
      lines.push('out.place=place;')
    }
    for(const [n,{value}] of io.crossing)lines.push(`out.${n}=${typeof value==='function'?value():value};`)
    return {head,lines}
  }
  const modelText='mat4x4<f32>(own[0],own[1],own[2],own[3])',normalText='mat3x3<f32>(own[4].xyz,own[5].xyz,own[6].xyz)'
  // B2357: seen from the eye: first how far apart the two are, which is a small number and exact, then the turn. The order matters: the rounded places
  // first, a thing whose corners are told from the middle of the map among them, and what they left over last.
  const turned='mat3x3<f32>(camera.view[0].xyz,camera.view[1].xyz,camera.view[2].xyz)',apart='(vec3<f32>(own[4].w,own[5].w,own[6].w)-camera.fine.xyz)'
  const viewOf=at=>`${turned}*((mat3x3<f32>(own[0].xyz,own[1].xyz,own[2].xyz)*${at}+(own[3].xyz-camera.eye.xyz))+${apart})`
  const viewOfModel=`mat4x4<f32>(vec4<f32>(${turned}*own[0].xyz,0.),vec4<f32>(${turned}*own[1].xyz,0.),vec4<f32>(${turned}*own[2].xyz,0.),vec4<f32>(${turned}*((own[3].xyz-camera.eye.xyz)+${apart}),1.))`
  const wide=type=>({float:'f32',vec2:'vec2<f32>',vec3:'vec3<f32>',vec4:'vec4<f32>'})[type]??(()=>{throw new Error('own/text: an attribute of type '+type)})()

  // ---- the pixels ----
  // The patches' numbers on their way over, four to a place, and there under their names.
  function carried(w,io){
    const {slots,list}=w.pack,lines=[]
    for(let i=0;i<slots;i++){
      const parts=['0.','0.','0.','0.']
      for(const {name,slot,at,size} of list)if(slot===i)for(let k=0;k<size;k++)parts[at+k]=`g_${name}${size>1?'.'+'xyzw'[k]:''}`
      io.cross('patch'+i,'vec4<f32>',`vec4<f32>(${parts})`)
    }
    for(const {name,slot,at,size} of list)lines.push(`g_${name}=in.patch${slot}.${'xyzw'.slice(at,at+size)};`)
    return lines
  }
  const seenPlace='vec4<f32>(in.place.x,camera.viewport.w-in.place.y,0.,1.)' // GLSL counts the rows of the screen from the bottom
  function patched(w,pieces){
    const t=w.fragment,join=s=>pieces.join(s,t.uniforms,pieces.uniforms,pieces.keys)
    return [join(t.code),...t.parts.map((s,i)=>`fn patch_${i}(){${join(s)}}`)]
  }
  function wholePixels({w,pieces,io}){
    const t=w.fragment,lines=[]
    const globals={viewMatrix:'camera.view',cameraPosition:'camera.eye.xyz',gl_FragCoord:seenPlace,gl_FrontFacing:'front'}
    for(const n in globals)if(t.used.has(n))lines.push(`g_${n}=${globals[n]};`)
    lines.push(...carried(w,io),'patch_0();','return g_gl_FragColor;')
    return {head:patched(w,pieces),lines,front:t.used.has('gl_FrontFacing')}
  }
  // Only where something cuts holes is there anything to do for a shadow's pixels; else the program has none.
  function shadowPixels({m,depth,w,pieces,io}){
    const t=w?.fragment,holes=!!t&&/\bdiscard\b/.test(t.code+t.parts.join('')),lines=[],head=[]
    if(holes){
      head.push(...patched(w,pieces))
      const globals={diffuse:'vec3<f32>(0.)',opacity:'1.',alphaTest:'@m{alphaTest}',gl_FragCoord:seenPlace,gl_FrontFacing:'front',viewMatrix:'camera.view',cameraPosition:'camera.eye.xyz',mvPosition:'vec4<f32>(in.view,1.)',vViewPosition:'-in.view'}
      if(t.used.has('mvPosition')||t.used.has('vViewPosition'))io.cross('view','vec3<f32>','viewAt')
      for(const n in globals)if(t.used.has(n))lines.push(`g_${n}=${globals[n]};`)
      lines.push(...carried(w,io),'patch_0();')
    }
    if(cuts(m,depth)){
      io.cross('mapAt','vec2<f32>',()=>`(@m{mapPlace}*vec3<f32>(${io.corner('uv','vec2<f32>')??'vec2<f32>(0.)'},1.)).xy`)
      lines.push('if(textureSample(@t{map},@s{map},in.mapAt).w<=@m{alphaTest}){discard;}')
    }
    return lines.length?{head,lines,front:holes&&t.used.has('gl_FrontFacing'),empty:true}:null
  }

  function* colourPixels({kind,m,p,w,pieces,io,lit,pass,scene,object,l}){
    const t=w?.fragment??null,head=[],lines=[],opaque=m.transparent===false&&m.blending===T.NormalBlending&&m.alphaToCoverage!==true
    const standard=kind==='standard'||kind==='physical',fog=m.fog===true&&!!pass.fog,late=p?.text.late===true
    const near=!!T.ShaderChunk.near_lights,letters=lettersOf(lit,pass,object,near),glows=!!m.emissive
    const shines=letters.length>0||standard||kind==='lambert'||kind==='phong' // whether light is worked out at all
    const asked=t?.used??new Set(),needsNormal=kind==='matcap'||kind!=='line'&&kind!=='sprite'&&shines||asked.has('normalInput')||asked.has('vNormal')
    let front=asked.has('gl_FrontFacing')
    const uvAt=place=>()=>`(@m{${place}}*vec3<f32>(${io.corner('uv','vec2<f32>')??'vec2<f32>(0.)'},1.)).xy`
    io.cross('view','vec3<f32>',kind==='sprite'?'viewAt.xyz':'viewAt')
    lines.push('viewAt=in.view;')
    if(needsNormal){
      // Flat: by how the place changes from pixel to pixel, so it always looks this way.
      if(m.flatShading)lines.push('let normalOut=normalize(cross(dpdx(in.view),-dpdy(in.view)));','let normalSeen=normalOut;')
      else{
        io.cross('viewNormal','vec3<f32>',`normalize((camera.view*vec4<f32>(${normalText}*normal,0.)).xyz)`)
        lines.push('let normalOut=normalize(in.viewNormal);')
        if(m.side===T.DoubleSide)front=true
        lines.push(`let normalSeen=normalOut${m.side===T.BackSide?'*-1.':m.side===T.DoubleSide?'*select(-1.,1.,front)':''};`)
      }
    }
    if(glows&&m.emissiveMap){io.cross('glowAt','vec2<f32>',uvAt('glowPlace'))}
    const emissive=glows?`@m{emissive}${m.emissiveMap?'*textureSample(@t{emissiveMap},@s{emissiveMap},in.glowAt).xyz':''}`:'vec3<f32>(0.)'
    let roughness='@m{roughness}',metalness='@m{metalness}',glow=glows?emissive:null,normal='normalSeen'
    if(t){
      const globals={diffuse:m.color?'@m{color}':'vec3<f32>(1.)',opacity:'@m{opacity}',emissive,roughness,metalness,alphaTest:'@m{alphaTest}',normalInput:'normalSeen',vNormal:'normalOut',vViewPosition:'-in.view',mvPosition:'vec4<f32>(in.view,1.)',
        viewMatrix:'camera.view',cameraPosition:'camera.eye.xyz',gl_FragCoord:seenPlace,gl_FrontFacing:'front'}
      for(const n in globals)if(asked.has(n))lines.push(`g_${n}=${globals[n]};`)
      lines.push(...carried(w,io),'patch_0();','var paint=g_diffuseColor;')
      const code=t.parts.join('')
      if(code.includes('g_roughnessFactor'))roughness='g_roughnessFactor'
      if(code.includes('g_metalnessFactor'))metalness='g_metalnessFactor'
      if(code.includes('g_totalEmissiveRadiance')&&glows)glow='g_totalEmissiveRadiance'
      if(t.written.has('normal'))normal='g_normal'
      head.push(...patched(w,pieces))
    }else{
      lines.push(`var paint=vec4<f32>(${m.color?'@m{color}':'vec3<f32>(1.)'},1.);`)
      if(m.map){io.cross('mapAt','vec2<f32>',uvAt('mapPlace'));lines.push('paint*=textureSample(@t{map},@s{map},in.mapAt);')}
      if(m.vertexColors&&object.geometry.attributes.color){io.cross('colour','vec4<f32>',()=>io.corner('color','vec4<f32>'));lines.push('paint*=in.colour;')}
      if(object.instanceColor&&object.isInstancedMesh){io.cross('tint','vec3<f32>',()=>io.tint());lines.push('paint*=vec4<f32>(in.tint,1.);')}
      lines.push('paint.w*=@m{opacity};')
      if(m.alphaTest>0)lines.push('if(paint.w<=@m{alphaTest}){discard;}')
    }
    if(opaque)lines.push('paint.w=1.;')
    yield
    let out='paint.xyz'
    if(kind==='matcap'){
      lines.push('let toEye=normalize(-in.view);','let capX=normalize(vec3<f32>(toEye.z,0.,-toEye.x));','let capAt=vec2<f32>(dot(capX,normalSeen),dot(cross(toEye,capX),normalSeen))*.495+.5;',
        `paint=vec4<f32>(paint.xyz*${m.matcap?'textureSample(@t{matcap},@s{matcap},capAt).xyz':'vec3<f32>(mix(.2,.8,capAt.y))'},paint.w);`)
    }else if(shines&&kind!=='line'&&kind!=='sprite'){
      yield* lightOn({kind,standard,m,p,pieces,head,lines,lit,letters,near,normal,roughness,metalness,pass})
      out='lightOut'
    }
    if(!head.some(s=>s.includes('var<private> viewAt:')))head.unshift('var<private> viewAt:vec3<f32>;')
    lines.push(`var seen=max(vec4<f32>(${out}${glow&&out==='lightOut'?'+'+glow:''},paint.w),vec4<f32>(0.));`)
    if(late)lines.push('g_outgoingInput=seen.xyz;','patch_1();','seen=g_gl_FragColor;')
    else if(fog||l){
      const q=endOf(fog,l),uniforms={...T.UniformsLib.fog,...look}
      head.push(pieces.join(q.code,q.uniforms,uniforms),`fn end_0(){${pieces.join(q.parts[0],q.uniforms,uniforms)}}`)
      const globals={litInput:'seen',mvPosition:'vec4<f32>(in.view,1.)',viewMatrix:'camera.view',cameraPosition:'camera.eye.xyz'}
      for(const n in globals)if(q.used.has(n))lines.push(`f_${n}=${globals[n]};`)
      lines.push('end_0();','seen=f_gl_FragColor;')
    }
    lines.push(m.premultipliedAlpha===true?'return vec4<f32>(seen.xyz*seen.w,seen.w);':'return seen;')
    return {head,lines,front}
  }

  // The light on a surface: into lightOut.
  function* lightOn({kind,standard,m,p,pieces,head,lines,lit,letters,near,normal,roughness,metalness,pass}){
    const text=p?.text.fragment??'',sky=letters.includes('K'),mirror=sky&&standard,sunHere=letters.includes('S')
    const lib={...T.UniformsLib.lights,...T.UniformsLib.skylight,dfgLUT:reflections}
    const set=(q,prefix,all)=>{for(const n in all)if(q.used.has(n))lines.push(`${prefix}_${n}=${all[n]};`)}
    const flat='camera.eye.xyz'
    head.push(surface,pieces.join(models[kind],{dfg:'sampler2D'},{dfg:reflections}))
    lines.push(`lightNormal=${normal};`,'eyeWay=normalize(-in.view);')
    if(standard){
      // three.js's least roughness, and a little more where the surface bends within a pixel.
      lines.push('let bend=max(abs(dpdx(normalOut)),abs(dpdy(normalOut)));',`rough=min(max(${roughness},.0525)+max(max(bend.x,bend.y),bend.z),1.);`,`let metal=${metalness};`,
        `var plainGloss=${kind==='physical'?'@m{mirror}.xyz':'vec3<f32>(.04)'};`,'gloss=mix(plainGloss,paint.xyz,metal);',`glossEdge=${kind==='physical'?'mix(@m{mirror}.w,1.,metal)':'1.'};`,'ownDiffuse=paint.xyz*(1.-metal);',
        'sheet=textureSampleLevel(@t{dfg},@s{dfg},vec2<f32>(rough,clamp(dot(lightNormal,eyeWay),0.,1.)),0.).xy;')
    }else lines.push('ownDiffuse=paint.xyz;')
    if(kind==='phong')lines.push('shine=@m{shininess};','glossColour=@m{specular};')
    let q=null
    if(near&&letters){
      const defines={RE_Direct:'',...(standard?{STANDARD:''}:{}),...(/#define NEAR_OUTSIDE/.test(text)?{NEAR_OUTSIDE:''}:{}),...(/#define NO_NEAR_LAMPS/.test(text)?{NO_NEAR_LAMPS:''}:{}),...(mirror?asks(text):{}),...(sky&&m.defines&&'NO_WALL_LIGHT' in m.defines?{NO_WALL_LIGHT:''}:{})}
      q=nearOf(defines,sky);q.asks=defines
      const join=s=>pieces.join(s,q.uniforms,lib)
      head.push(join(q.code),...q.parts.map((s,i)=>`fn near_${i}(){${join(s)}}`))
      set(q,'n',{geometryPosition:'in.view',geometryNormal:'lightNormal',viewMatrix:'camera.view',cameraPosition:flat})
      lines.push('near_0();');yield
    }
    // (A basic surface takes the lamps' light, but no other.)
    if(kind!=='basic'){
      if(sunHere){
        const {program:{fragment:s},uniforms}=pass.shade,join=x=>pieces.join(x,s.uniforms,uniforms)
        head.push(join(s.code),`fn shade_0(){${join(s.parts[0])}}`)
        set(s,'c',{geometryPosition:'in.view',geometryNormal:'lightNormal',viewMatrix:'camera.view',cameraPosition:flat})
        lines.push('shade_0();');yield
      }
      const all=lightsText(letters,{near:!!q}),types={cloudShade:'vec4',cloudMap:'sampler2D'}
      if(all.head)head.push(pieces.join(all.head,types,lib))
      lines.push(all.direct,all.indirect)
    }
    if(q){
      set(q,'n',{geometryViewDir:'eyeWay',nearColour:standard?'ownDiffuse':'paint.xyz',nearRough:'rough',nearSpecular:'gloss',nearF90:'glossEdge',metalnessFactor:'metal',diffuseColor:'paint',...Object.fromEntries(Object.keys(ownMirror).map(n=>[n,'g_'+n]))})
      lines.push('near_1();','directDiffuse+=n_nearLit;')
      if(standard)lines.push('directSpecular+=n_nearShine;')
      if(pass.shade&&/#define BACK_LIT/.test(text)&&lit.includes(pass.shade.sun)){
        const e=edgeOf(pass.shade.n,pass.shadows!==false),uniforms={...pass.shade.uniforms,backLight,cloudMap:lib.cloudMap,cloudShade:lib.cloudShade,sunColour},join=x=>pieces.join(x,e.uniforms,uniforms)
        head.push(join(e.code),`fn edge_0(){${join(e.parts[0])}}`)
        set(e,'b',{geometryPosition:'in.view',geometryNormal:'lightNormal',geometryViewDir:'eyeWay',viewMatrix:'camera.view',cameraPosition:flat,diffuseColor:'paint',roomIn:'n_roomIn',backRim:'g_backRim',backThin:'g_backThin',backTight:'g_backTight',backTint:'g_backTint'})
        lines.push('edge_0();','directDiffuse+=b_backLit;')
      }
      if(kind!=='basic')lines.push(`irradiance=(irradiance${sky?'+n_skyLit':''})*mix(1.,n_roomDay,n_roomIn)+n_roomLamps;`)
    }
    if(kind==='basic')lines.push('let lightOut=directDiffuse+paint.xyz;')
    else if(mirror&&q){
      head.push(pieces.join(mirrorText,{dfg:'sampler2D'},{dfg:reflections}))
      if('SKY_ENV_WET' in q.asks)lines.push('rough=n_nearRough;')
      if('CITY' in q.asks)lines.push('plainGloss=n_nearSpecular;')
      lines.push('let mirrored=mirrorLight(plainGloss,paint.xyz,metal,n_radiance,irradiance);','let lightOut=directDiffuse+mirrored[0]+directSpecular+mirrored[1];')
    }else lines.push(`let lightOut=directDiffuse+irradiance*ownDiffuse*0.3183098861837907${standard||kind==='phong'?'+directSpecular':''};`)
  }
  const reflections={get value(){return dfg()}}

  // ---- everything together ----
  const typeText={sampler2D:'texture_2d<f32>',sampler2DShadow:'texture_depth_2d'}
  function bring({v,f,pieces,io,bones,pictures,p}){
    const crossing=[...io.crossing],across=crossing.map(([n,{type}],i)=>`@location(${i}) ${n}:${type}`)
    if(crossing.length>16)throw new Error('own/text: '+crossing.length+' numbers from corner to pixel')
    // The buffers: one for each array, those of one array that several share together.
    const attributes=[],inputs=[];let location=0
    for(const [name,n] of io.inputs){
      if(name==='instanceMatrix'){
        const b={name,each:1,parts:[]};attributes.push(b)
        for(let i=0;i<4;i++){b.parts.push({format:'float32x4',location,offset:16*i});inputs.push(`@location(${location++}) instanceMatrix${i}:vec4<f32>`)}
        continue
      }
      const l=name==='instanceColor'?{format:'float32x3',base:'f32',offset:0,each:1,data:null}:io.layout.all.get(name)
      if(l.wrong)throw new Error(l.wrong)
      let b=l.data?attributes.find(b=>b.data===l.data):null
      if(!b)attributes.push(b={name,each:l.each,parts:[],data:l.data})
      b.parts.push({format:l.format,location,offset:l.offset})
      inputs.push(`@location(${location++}) ${name}:${n>1?`vec${n}<${l.base}>`:l.base}`)
    }
    if(attributes.length>BUFFERS)throw new Error(`own/text: ${attributes.length} vertex buffers: ${attributes.map(b=>b.name)}`)
    if(location>LOCATIONS)throw new Error(`own/text: ${location} vertex attributes`)
    for(const b of attributes)delete b.data
    let vertex=[...v.head,'struct Out{@invariant @builtin(position) place:vec4<f32>'+across.map(s=>','+s).join('')+'}',inputs.length?`struct In{${inputs.join(',')}}`:'',
      `@vertex fn main(${inputs.length?'in:In':''})->Out{\n  var out:Out;\n  ${v.lines.join('\n  ')}\n  return out;\n}`].join('\n')
    let fragment=!f?'':[...f.head,'struct Seen{@builtin(position) place:vec4<f32>'+across.map(s=>','+s).join('')+'}',
      `@fragment fn main(in:Seen${f.front?',@builtin(front_facing) front:bool':''})${f.empty?'':'->@location(0) vec4<f32>'}{\n  ${f.lines.filter(Boolean).join('\n  ')}\n}`].join('\n')

    if(/textureSample(Grad)?\(/.test(fragment))fragment=sharper+'\n'+fragment.replaceAll('textureSample(','sharp_(').replaceAll('textureSampleGrad(','slope_(')

    // The draw's own numbers in one order whatever the text's: the longest first, then by name; short ones fill the gaps.
    const wanted=new Map(),both_=vertex+fragment
    for(const [id,{field:q}] of pieces.used)if(q&&both_.includes(`@${id.replace(':','{')}}`))wanted.set('o{'+id.slice(2),q)
    for(const [,n] of both_.matchAll(/@m\{(\w+)\}/g))wanted.set('m{'+n,{name:n,...ownFields[n]})
    const fields=[],gaps=[];let end=HEAD
    for(const [id,q] of [...wanted].sort(([a,x],[b,y])=>floatsOf(y.type)-floatsOf(x.type)||(a<b?-1:1))){
      const n=floatsOf(q.type);let at
      const g=n<4?gaps.find(g=>g.left>=n):null
      if(g){at=g.at;g.at+=n;g.left-=n}
      else{at=end;end+=Math.ceil(n/4)*4;if(n<4)gaps.push({at:at+n,left:4-n})}
      fields.push({id,...q,at})
    }
    const places=new Map(fields.map(q=>[q.id,q]))
    const set=s=>resolve(s,(k,n)=>{
      if(k==='c'){const e=commons.names.get(n);return ['commons',e.at*4,e.type]}
      const q=places.get(k+'{'+n);return ['own',q.at,q.type]
    })
    vertex=set(vertex);fragment=fromTable(set(fragment))

    // The pictures, as they come in the text.
    const textures=[];let binding=0
    for(const src of [vertex,fragment])for(const [,k,id] of src.matchAll(/@([ts])\{(\w+)\}/g)){
      let x=textures.find(x=>x.id===id)
      if(!x){
        const q=pieces.pictures.get(id)??{name:id,type:'sampler2D',read:ownPictures[id]},w=pictures?.of[q.name]
        // A picture with a depth of several samples a pixel (the city's, before it is smoothed) is another kind.
        const many=w==='depth'&&p.uniforms[q.name].value?.renderTarget?.samples>1
        textures.push(x={id,name:q.name,read:q.read,kind:w==='depth'?many?'depth-ms':'depth':q.type==='sampler2DShadow'?'depth':'2d',sampler:null,binding,stage:0})
        binding+=2
      }
      if(k==='s')x.sampler=pieces.pictures.get(id)?.type==='sampler2DShadow'?'compare':'smooth'
      x.stage|=src===vertex?1:2 // GPUShaderStage
    }
    const wgsl={'2d':'texture_2d<f32>',depth:'texture_depth_2d','depth-ms':'texture_depth_multisampled_2d'}
    const declared=stage=>textures.filter(x=>x.stage&stage).map(x=>`@group(1) @binding(${x.binding}) var ${'t_'+x.id}:${wgsl[x.kind]};`+(x.sampler?`\n@group(1) @binding(${x.binding+1}) var ${'s_'+x.id}:sampler${x.sampler==='compare'?'_comparison':''};`:'')).join('\n')
    const named=s=>s.replace(/@([ts])\{(\w+)\}/g,'$1_$2')
    const blocks=`${cameraText}\n@group(2) @binding(0) var<uniform> own:array<vec4<f32>,${end/4}>;`
    vertex=[blocks,bones?`@group(3) @binding(0) var<uniform> bones:array<mat4x4<f32>,${bones}>;`:'',declared(1),named(vertex)].filter(Boolean).join('\n')
    if(fragment)fragment=['diagnostic(off,derivative_uniformity);',blocks,declared(2),named(fragment)].filter(Boolean).join('\n')
    const left=/@[a-z]\{/.exec(vertex+fragment);if(left)throw new Error('own/text: a name is left: '+(vertex+fragment).substr(left.index,40))

    const used=[...pieces.used].flatMap(([id,{common:e}])=>e&&both_.includes(`@c{${id.slice(2)}}`)?[e]:[]).sort((a,b)=>a.at-b.at)
    // (light-text.js writes the lights' places itself.)
    const [first,room]=FIXED.lights;for(const [,n] of fragment.matchAll(/\bcommons\[(\d+)\]/g))if(+n>=first&&+n<first+room){used.push(commons.names.get('lights'));break}
    const key=keyOf([vertex,fragment,JSON.stringify(attributes),textures.map(x=>x.kind+x.sampler).join()].join('\0'))
    let q=programs.get(key)
    if(!q){
      q={key,vertex,fragment,attributes,commons:used.map(({name,wrapper,type,at})=>({name,wrapper,type,at:4*at})),
        textures:textures.map(({id,...x})=>x),own:{size:end,fields:[...headFields,...fields.map(({id,name,at,type,of,read,shared=false,still=false,each=false})=>({name,at,type,of,read,shared,still,each}))]},bones}
      programs.set(key,q);stats.programs++
    }
    stats.texts++
    return q
  }
  // Each name in its place's words. An item of a list (`name}[i]`) may hold names itself.
  function resolve(s,of){
    let out='',i=0
    for(;;){
      const m=/@([com])\{(\w+)\}/.exec(s.slice(i));if(!m)return out+s.slice(i)
      const from=i+m.index;out+=s.slice(i,from);i=from+m[0].length
      const [block,at,type]=of(m[1],m[2])
      if(!type.endsWith(']')){out+=read(block,at,type);continue}
      if(s[i]!=='[')throw new Error('own/text: the list '+m[2]+' as a whole')
      let j=i,open=0;do{if(s[j]==='[')open++;else if(s[j]===']')open--;j++}while(open)
      out+=readOne(block,at,type,resolve(s.slice(i+1,j-1),of));i=j
    }
  }

  // ---- before a pass is drawn ----
  // Sets what the common numbers say of this pass: its lights as this camera sees them, the fog, the curve. Before their wrappers are
  // read. eye: {camera, scene, renderer}.
  function enter(pass,eye){
    if(pass.kind!=='shadow')now.fog=pass.fog??null // (no shadow asks for the haze: the block stays as it is)
    now.exposure=eye.renderer?.toneMappingExposure??1;now.screen=pass.srgb===true
    const data=lamps.value,view=eye.camera.matrixWorldInverse,list=pass.kind==='shadow'?[]:sorted(pass)
    list.forEach((l,i)=>{
      const o=4*LIGHT*i,set=(k,v,w)=>{data[o+4*k]=v.x??v.r;data[o+4*k+1]=v.y??v.g;data[o+4*k+2]=v.z??v.b;if(w!==undefined)data[o+4*k+3]=w}
      const reach=l.distance??0
      set(0,tint.copy(l.color).multiplyScalar(l.intensity),reach)
      if(l.isHemisphereLight){set(1,v1.setFromMatrixPosition(l.matrixWorld).normalize());set(3,tint.copy(l.groundColor).multiplyScalar(l.intensity));return}
      if(l.isAmbientLight)return
      if(l.target)set(1,v1.setFromMatrixPosition(l.matrixWorld).sub(v2.setFromMatrixPosition(l.target.matrixWorld)).transformDirection(view),l.decay??0)
      else data[o+7]=l.decay??0
      set(2,v1.setFromMatrixPosition(l.matrixWorld).applyMatrix4(view),l.isSpotLight?Math.cos(l.angle):0)
      if(l.isSpotLight)data[o+15]=Math.cos(l.angle*(1-l.penumbra))
    })
    const sun=pass.shade?.sun;if(sun)now.backColour=back.copy(sun.color).multiplyScalar(sun.intensity)
  }
  const back=new T.Color()
  // The common numbers of now into data (ROOM * 4 floats): [from, to) in floats of what changed, or null.
  function write(data){
    let from=data.length,to=0
    for(const e of commons.entries)if(put(data,e.at*4,e.type,e.wrapper.value)){from=Math.min(from,e.at*4);to=Math.max(to,(e.at+e.size)*4)}
    return to>from?[from,to]:null
  }
  return {programOf,programSteps,known,enter,write,commons,programs,stats,kept:commons.kept}
}
// A text's short name: the same in every run.
function keyOf(s){
  let a=2166136261,b=5381
  for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b,33)^c}
  return (a>>>0).toString(36)+'-'+(b>>>0).toString(36)+'-'+s.length.toString(36)
}

// The game's one of them. What it learnt of the places is kept in this browser, so that the texts are the same on the next visit.
const KEPT='ownPlaces'
let one=null,writing=0
export function text(){
  if(!one){
    let kept=null;try{kept=JSON.parse(globalThis.localStorage?.getItem(KEPT)??'null')}catch{}
    one=makeText({kept})
  }
  return one
}
export function remember(){
  if(writing||!one)return
  writing=setTimeout(()=>{writing=0;try{localStorage.setItem(KEPT,JSON.stringify(one.kept()))}catch{}},4000)
}
export const programOf=(...of)=>text().programOf(...of)
export const programSteps=(...of)=>text().programSteps(...of)
