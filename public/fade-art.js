// B1647: the screen-door cross-fade between a model and its stand-in (lod-rules.js blend), as the trees already do
// (grove.js B1346). Over the band both are drawn, each in its own share of the pixels by one fixed screen-space pattern,
// so every pixel shows exactly one of them and neither turns see-through; the share moves with the distance. A share v
// of 0 draws all of it, v > 0 a model going (where the pattern is at least v), v < 0 one coming (where it is under -v).
// Two ways in: an instanced stand-in carries v per instance (attribute standFade, fadeByInstance), a model drawn on its
// own takes, for the frames it fades, a copy of its material with v in a uniform (faded, one copy a step).
// B1315: with TAA on (taa-rules.js) the pattern turns every frame (dither, set by taa.js), so the history averages the
// two models into a smooth blend; off it stands still as before. The shadows' pattern always stands still.
import * as T from './kit/shaded.js'
import {DITHER_STEP} from './taa-rules.js'

// The pattern's turn this frame, one uniform shared by every material that draws it (grove.js too).
export const dither={value:0}
// The screen-door noise at this pixel (interleaved gradient noise), turned by fadeFrame when it is declared.
export const noise=(turn=true)=>`fract(52.982*fract(dot(floor(gl_FragCoord.xy)${turn?`+${DITHER_STEP}*fadeFrame`:''},vec2(.06711056,.00583715))))`
// Declares the turn in a shader being compiled (onBeforeCompile) and binds it to the shared uniform.
export function turning(s){
  s.uniforms.fadeFrame=dither
  s.fragmentShader='uniform float fadeFrame;\n'+s.fragmentShader
}
const pattern=turn=>`float fadeNoise=${noise(turn)};`
const cut=v=>`if(${v}!=0.&&((fadeNoise<abs(${v}))==(${v}>0.)))discard;`
const clip='#include <clipping_planes_fragment>'
// B1772: standFade also carries the state of a car's lamps (car-shine-rules.js withLamps), taken off here.
function instanced(s,turn=true){
  s.vertexShader='attribute float standFade;\nvarying float vStandFade;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvStandFade=standFade-4.*floor((standFade+2.)*.25);')
  s.fragmentShader='varying float vStandFade;\n'+s.fragmentShader.replace(clip,`${clip}\n${pattern(turn)}${cut('vStandFade')}`)
  if(turn)turning(s)
}
// Teaches an instanced mesh's material the per-instance share. Geometries drawn with it carry standFade (fadeAttribute).
export function fadeByInstance(material){
  const before=material.onBeforeCompile,key=material.customProgramCacheKey.call(material)
  material.onBeforeCompile=(s,r)=>{before.call(material,s,r);instanced(s)}
  material.customProgramCacheKey=()=>key+'|b1647i'
  return material
}
// The per-instance share of an instanced mesh, 0 (all drawn) for each to start with.
export function fadeAttribute(mesh,count=mesh.count){
  const a=new T.InstancedBufferAttribute(new Float32Array(Math.max(1,count)),1).setUsage(T.DynamicDrawUsage)
  mesh.geometry.setAttribute('standFade',a)
  return a
}
// The shadow of such a mesh fades with it (the soft shadow edges smooth the pattern out).
let depth=null
export function fadeDepth(){
  if(!depth){
    depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
    depth.onBeforeCompile=s=>instanced(s,false)
    depth.customProgramCacheKey=()=>'b1647d'
  }
  return depth
}
// B1982: material.clone() writes userData out as text and reads it back, the pictures in it as data addresses: 7 ms a second
// of a ride went into it, in single long frames. The copy has the same things in a list of its own.
export function copied(material){
  const own=material.userData;material.userData={}
  try{const c=material.clone();c.userData={...own};return c}finally{material.userData=own}
}
// A copy of material drawing the share v (a step of lod-rules.js stepped), made once a step and freed with it.
const copies=new WeakMap()
// B1982: under WebGPU one copy for every step (EACH): three.js keeps notes of its own on each thing with each material, and made them
// anew for every part of a car in every picture of its fade, up to 15 times each. There the share is the thing's own number (standShare).
export const EACH='each',shareOf=o=>o.standShare??0
export function faded(material,v){
  if(!v)return material
  let steps=copies.get(material)
  if(!steps){
    steps=new Map();copies.set(material,steps)
    material.addEventListener('dispose',()=>{for(const c of steps.values())c.dispose();steps.clear()})
  }
  let copy=steps.get(v)
  if(!copy){
    const before=material.onBeforeCompile,key=material.customProgramCacheKey.call(material)
    // A material that cannot be copied (odd userData) is drawn whole.
    try{copy=copied(material)}catch{return material}
    copy.onBeforeCompile=(s,r)=>{
      before.call(material,s,r)
      s.uniforms.standFade=v===EACH?{value:0,each:shareOf}:{value:v}
      s.fragmentShader='uniform float standFade;\n'+s.fragmentShader.replace(clip,`${clip}\n${pattern(true)}${cut('standFade')}`)
      turning(s)
    }
    copy.customProgramCacheKey=()=>key+'|b1647u'
    copy.fades=true;copy.like=material;steps.set(v,copy)
  }
  return copy
}
// Draws an actor's meshes with the share v until put back; returns the put-back. each: by one copy (WebGPU).
export function fadeActor(actor,v,undo=[],each=false){
  actor.traverse(m=>{
    if(!m.material||Array.isArray(m.material)||!m.visible)return
    undo.push(m,m.material);if(each)m.standShare=v
    m.material=faded(m.material,each&&v?EACH:v)
  })
  return undo
}
export function restore(undo){
  for(let i=0;i<undo.length;i+=2)undo[i].material=undo[i+1]
  undo.length=0
}
