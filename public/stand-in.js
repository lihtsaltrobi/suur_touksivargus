// B1249: a road and the ground are never missing from the picture (stand-in-rules.js has the look). A mesh whose material is
// marked with stands(material, kind) is drawn by patient.js with a small unlit material while the driver builds its real
// program; the two small programs (one a kind) are made with the first ones behind the loading screen, by two meshes in the
// scene that are never shown. B1982: and the walls of the houses, but only where they would be missing: walls that are in the picture,
// and a tile that is to take another's place, wait for their program as everything else does (under: what never does).
import {T} from './art.js'
import {LOOKS,lit} from './stand-in-rules.js'
import {irradianceAt} from './skylight-rules.js'
import {bias} from './road-layers.js'
import {now} from './season.js'
import {wet} from './wet.js'
import {onSetup,scene,renderer} from './game.js'

const kinds=new WeakMap(),plain=new WeakMap(),up={x:0,y:1,z:0}
export function stands(material,kind){kinds.set(material,kind);return material}
export const hasStandIn=material=>kinds.has(material)
export const under=material=>{const kind=kinds.get(material);return kind==='road'||kind==='ground'}
function make(source,kind){
  const m=new T.MeshBasicMaterial({vertexColors:source.vertexColors,side:source.side,map:source.map}),look=LOOKS[kind],own=source.color.clone()
  const snow=now.season==='winter'&&look.lies>0
  m.name='stand-in '+kind
  m.onBeforeCompile=s=>{
    // The layers of a road lie as the real program lays them (winter.js, B1610).
    if(kind==='road')s.vertexShader='attribute float rank;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>\n	gl_Position.z-=rank*${bias.toExponential(6)}*gl_Position.w;`)
    // The colour is the light on it here, so the snow is laid on before it. The painted ground's alpha means something else.
    s.fragmentShader=s.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );','vec4 diffuseColor=vec4(1.);')
      .replace('#include <alphamap_fragment>',`${snow?`diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${look.snow.join(',')}),${look.lies});`:''}\n	diffuseColor=vec4(diffuseColor.rgb*diffuse,1.);\n#include <alphamap_fragment>`)
  }
  m.customProgramCacheKey=()=>'b1249plain'+kind+snow
  return {m,look,own:snow?[1,1,1]:own.toArray(),season:now.season,frame:-1}
}
let hemi=null,sun=null,at=-1
const fill=[0,0,0],shine=[0,0,0],to=new T.Vector3()
let height=0
// The light of this frame.
function light(frame){
  if(at===frame)return
  at=frame
  hemi??=scene.children.find(o=>o.isHemisphereLight);sun??=scene.children.find(o=>o.isDirectionalLight&&o.castShadow)
  const probe=scene.children.find(o=>o.isLightProbe)
  if(probe)irradianceAt(probe.sh.coefficients.map(c=>[c.x,c.y,c.z]),up).forEach((v,i)=>{fill[i]=v*probe.intensity})
  else if(hemi)hemi.color.toArray(fill).forEach((v,i)=>{fill[i]=v*hemi.intensity})
  if(!sun)return
  sun.color.toArray(shine).forEach((v,i)=>{shine[i]=v*(sun.visible?sun.intensity:0)})
  height=to.subVectors(sun.position,sun.target.position).normalize().y
}
// The material to draw with in place of this one, or null if it has no stand-in.
export function standIn(material,frame){
  const kind=kinds.get(material)
  if(!kind)return null
  let q=plain.get(material)
  if(q?.season!==now.season){q?.m.dispose();plain.set(material,q=make(material,kind))}
  if(q.frame!==frame){
    q.frame=frame;light(frame)
    if(q.m.map!==material.map){if(!q.m.map!==!material.map)q.m.needsUpdate=true;q.m.map=material.map}
    const l=lit(q.look,fill,shine,height,wet.state.value.x);q.m.color.setRGB(l[0]*q.own[0],l[1]*q.own[1],l[2]*q.own[2])
  }
  return q.m
}
onSetup(()=>{
  // One hidden mesh a kind, for precompile.js current(): the ground's has a map and the road's colours.
  const g=new T.PlaneGeometry(1,1),n=g.attributes.position.count,map=new T.DataTexture(new Uint8Array(4),1,1);map.needsUpdate=true
  g.setAttribute('color',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('rank',new T.BufferAttribute(new Float32Array(n),1))
  for(const [kind,own] of [['road',{vertexColors:true,side:T.DoubleSide}],['ground',{map}],['wall',{map,vertexColors:true,side:T.DoubleSide}]]){
    const o=new T.Mesh(g,make(new T.MeshStandardMaterial(own),kind).m);o.visible=false;o.name='stand-in';scene.add(o)
  }
})
