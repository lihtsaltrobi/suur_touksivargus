// B1647: the screen-door cross-fade between a model and its stand-in (lod-rules.js blend), as the trees already do
// (grove.js B1346). Over the band both are drawn, each in its own share of the pixels by one fixed screen-space pattern,
// so every pixel shows exactly one of them and neither turns see-through; the share moves with the distance. A share v
// of 0 draws all of it, v > 0 a model going (where the pattern is at least v), v < 0 one coming (where it is under -v).
// Two ways in: an instanced stand-in carries v per instance (attribute standFade, fadeByInstance), a model drawn on its
// own takes, for the frames it fades, a copy of its material with v in a uniform (faded, one copy a step).
import * as T from './vendor/three.module.min.js'

const pattern='float fadeNoise=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));'
const cut=v=>`if(${v}!=0.&&((fadeNoise<abs(${v}))==(${v}>0.)))discard;`
const clip='#include <clipping_planes_fragment>'
function instanced(s){
  s.vertexShader='attribute float standFade;\nvarying float vStandFade;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvStandFade=standFade;')
  s.fragmentShader='varying float vStandFade;\n'+s.fragmentShader.replace(clip,`${clip}\n${pattern}${cut('vStandFade')}`)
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
    depth.onBeforeCompile=instanced
    depth.customProgramCacheKey=()=>'b1647d'
  }
  return depth
}
// A copy of material drawing the share v (a step of lod-rules.js stepped), made once a step and freed with it.
const copies=new WeakMap()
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
    try{copy=material.clone()}catch{return material}
    copy.onBeforeCompile=(s,r)=>{
      before.call(material,s,r)
      s.uniforms.standFade={value:v}
      s.fragmentShader='uniform float standFade;\n'+s.fragmentShader.replace(clip,`${clip}\n${pattern}${cut('standFade')}`)
    }
    copy.customProgramCacheKey=()=>key+'|b1647u'
    steps.set(v,copy)
  }
  return copy
}
// Draws an actor's meshes with the share v until put back; returns the put-back.
export function fadeActor(actor,v,undo=[]){
  actor.traverse(m=>{
    if(!m.material||Array.isArray(m.material)||!m.visible)return
    undo.push(m,m.material);m.material=faded(m.material,v)
  })
  return undo
}
export function restore(undo){
  for(let i=0;i<undo.length;i+=2)undo[i].material=undo[i+1]
  undo.length=0
}
