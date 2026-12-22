// B1537: windows, lamps and paint of the cars without a draw call more. lenses() sorts the parts of a model before it
// is baked (car-shine-rules.js kindOf); the baked geometry carries the kind in its colour (red + 2 × kind, prims-art.js
// bakedGeometry) and shine() teaches a material to read it: dark glossy glass with a streak of the sky, lamps that
// glow by their own colour from dusk on (lamps.js sets the level every frame) and paint with a little gloss.
import * as T from './vendor/three.module.min.js'
import {kindOf,lensGlow,skyIn,FIGURE} from './car-shine-rules.js'
import {deep} from './light-rules.js'
import {ENV_CLASS} from './skylight-rules.js'

// One set of numbers for every car material, so all the programs see the same level.
export const carLight={carHead:{value:0},carTail:{value:0},carSky:{value:new T.Color().fromArray(skyIn(1))},carFigure:{value:new T.Vector4()}}
// B1208: k, how much of the hand-made sky the glass keeps when the environment map mirrors the real one (skylight.js).
export const mirrored={k:1}
export function setLight(night,day){
  const {head,tail}=lensGlow(night)
  carLight.carFigure.value.set(...FIGURE.rim,FIGURE.flat).multiplyScalar(deep(day))
  carLight.carHead.value=head;carLight.carTail.value=tail;carLight.carSky.value.fromArray(skyIn(day)).multiplyScalar(mirrored.k)
}
// The kind from the colour of a baked vertex: its own colour back in vColor, the kind in vShine.
const plain='vShine=floor(color.r*.5);vColor.r-=2.*vShine;'
const fragment=`
float carGlass=1.-step(.5,abs(vShine-1.)),carPaint=1.-step(.5,abs(vShine-4.));
float skyEnvPaint=1.-${(1-ENV_CLASS.paint).toFixed(3)}*carPaint;` // B1208: the paint mirrors less of the sky (skylight-rules.js)
// light: the numbers it reads; a wreck's are dark for good.
export const darkLamps={...carLight,carHead:{value:0},carTail:{value:0}}
// B1149: broken, when given, is {panes, lamps} (two vec4 uniforms, glass-rules.js looks): the pane a glass face belongs
// to comes from its normal in the model (windscreen -z, rear +z, left -x, right +x); a cracked one gets a pale web of
// cracks, one that is gone is a dark hole without the sky in it; a broken lamp (left of the middle or right, front or
// back) is a dark lens that never glows. Without it the program is exactly the one before.
const brokenVertex='vSpotN=normal;'
const brokenFragment=`
vec3 nAbs=abs(vSpotN);
vec4 paneOn=nAbs.z>=nAbs.x?(vSpotN.z<0.?vec4(1,0,0,0):vec4(0,1,0,0)):(vSpotN.x<0.?vec4(0,0,1,0):vec4(0,0,0,1));
float paneState=dot(paneOn,carPanes),paneGone=carGlass*step(1.5,paneState),paneCracked=carGlass*step(.5,paneState)*(1.-paneGone);
vec2 web=nAbs.z>=nAbs.x?vec2(vSpot.x+.2,vSpot.y-1.1):vec2(vSpot.z-.3,vSpot.y-1.1);
float webR=length(web),webA=atan(web.y,web.x);
float webLine=max(1.-smoothstep(.0,.035,abs(fract(webA*1.43+webR*.7)-.5)*webR*2.),1.-smoothstep(.0,.02,abs(fract(webR*3.3)-.5)*.6))*(1.-smoothstep(.4,.9,webR));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75,.8,.82),paneCracked*webLine*.85);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.018,.02),paneGone);
float lampOut=(1.-step(.5,abs(vShine-2.)))*(vSpot.x<0.?carLamps.x:carLamps.y)+(1.-step(.5,abs(vShine-3.)))*(vSpot.x<0.?carLamps.z:carLamps.w);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.09,.1),lampOut);`
export function shine(material,decode=plain,key='b1537',light=carLight,broken=null){
  material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,light)
    if(broken)Object.assign(s.uniforms,{carPanes:{value:broken.panes},carLamps:{value:broken.lamps}})
    const head=broken?'varying vec3 vSpotN;uniform vec4 carPanes,carLamps;':'',lampsOff=broken?'*(1.-lampOut)':'',glassOn=broken?'carGlass>.5&&paneGone<.5':'carGlass>.5'
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vShine;varying vec3 vSpot;'+(broken?'varying vec3 vSpotN;':''))
      .replace('#include <color_vertex>',`#include <color_vertex>\n${decode}vSpot=position;${broken?brokenVertex:''}`)
    s.fragmentShader='#define SKY_ENV_PAINT\n'+s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vShine;varying vec3 vSpot;uniform float carHead,carTail;uniform vec3 carSky;uniform vec4 carFigure;'+head)
      .replace('#include <color_fragment>',`#include <color_fragment>${fragment}${broken?brokenFragment:''}\ndiffuseColor.rgb*=1.-.5*carGlass;`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.22,carGlass),.5,carPaint);'+(broken?'roughnessFactor=mix(roughnessFactor,1.,paneGone);':''))
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
totalEmissiveRadiance+=vColor.rgb*carFigure.w+carFigure.rgb*pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),${FIGURE.soft.toFixed(1)}+${(FIGURE.paint-FIGURE.soft).toFixed(1)}*carPaint);
totalEmissiveRadiance+=vColor.rgb*((1.-step(.5,abs(vShine-2.)))*carHead+(1.-step(.5,abs(vShine-3.)))*carTail)${lampsOff};
if(${glassOn}){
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
