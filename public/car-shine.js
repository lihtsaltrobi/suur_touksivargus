// B1537: windows, lamps and paint of the cars without a draw call more. lenses() sorts the parts of a model before it
// is baked (car-shine-rules.js kindOf); the baked geometry carries the kind in its colour (red + 2 × kind, prims-art.js
// bakedGeometry) and shine() teaches a material to read it: dark glossy glass with a streak of the sky, lamps that
// glow by their own colour from dusk on (lamps.js sets the level every frame) and paint with a little gloss.
import * as T from './vendor/three.module.min.js'
import {kindOf,lensGlow,skyIn} from './car-shine-rules.js'

// One set of numbers for every car material, so all the programs see the same level.
export const carLight={carHead:{value:0},carTail:{value:0},carSky:{value:new T.Color().fromArray(skyIn(1))}}
export function setLight(night,day){
  const {head,tail}=lensGlow(night)
  carLight.carHead.value=head;carLight.carTail.value=tail;carLight.carSky.value.fromArray(skyIn(day))
}
// The kind from the colour of a baked vertex: its own colour back in vColor, the kind in vShine.
const plain='vShine=floor(color.r*.5);vColor.r-=2.*vShine;'
const fragment=`
float carGlass=1.-step(.5,abs(vShine-1.)),carPaint=1.-step(.5,abs(vShine-4.));`
// light: the numbers it reads; a wreck's are dark for good.
export const darkLamps={...carLight,carHead:{value:0},carTail:{value:0}}
export function shine(material,decode=plain,key='b1537',light=carLight){
  material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,light)
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vShine;varying vec3 vSpot;')
      .replace('#include <color_vertex>',`#include <color_vertex>\n${decode}vSpot=position;`)
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vShine;varying vec3 vSpot;uniform float carHead,carTail;uniform vec3 carSky;')
      .replace('#include <color_fragment>',`#include <color_fragment>${fragment}\ndiffuseColor.rgb*=1.-.5*carGlass;`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.22,carGlass),.5,carPaint);')
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
totalEmissiveRadiance+=vColor.rgb*((1.-step(.5,abs(vShine-2.)))*carHead+(1.-step(.5,abs(vShine-3.)))*carTail);
if(carGlass>.5){
  float fres=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),2.),s=fract(vSpot.x*.21+vSpot.y*.85+vSpot.z*.55);
  totalEmissiveRadiance+=carSky*(.15+.7*fres+1.1*smoothstep(0.,.05,s)*(1.-smoothstep(.13,.2,s)));
}`)
  }
  material.customProgramCacheKey=()=>key
  return material
}
const inv=new T.Matrix4(),m4=new T.Matrix4(),centre=new T.Vector3(),size=new T.Vector3()
// Marks each part of the model o (facing -z) with its kind for bakedGeometry. paint: the body colour, which gets the
// gloss; single: one lamp in the middle at each end (a motorbike).
export function lenses(o,paint=null,single=false){
  o.updateWorldMatrix(true,true);inv.copy(o.matrixWorld).invert()
  const parts=[],all=new T.Box3()
  o.traverse(m=>{
    if(!m.isMesh||!m.material?.color)return
    if(!m.geometry.boundingBox)m.geometry.computeBoundingBox()
    const b=m.geometry.boundingBox.clone().applyMatrix4(m4.multiplyMatrices(inv,m.matrixWorld))
    parts.push([m,b]);all.union(b)
  })
  for(const [m,b] of parts){
    // B1619: a part that knows what it is (the Blender models, sport-model.js) says so itself.
    const k=m.userData.kind??kindOf(m.material.color.getHex(),b.getCenter(centre),b.getSize(size),all.min,all.max,paint,single)
    if(k)m.userData.shine=k;else delete m.userData.shine
  }
  return o
}
