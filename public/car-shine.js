// B1537: windows, lamps and paint of the cars without a draw call more. lenses() sorts the parts of a model before it
// is baked (car-shine-rules.js kindOf); the baked geometry carries the kind in its colour (red + 2 × kind, prims-art.js
// bakedGeometry) and shine() teaches a material to read it: dark glossy glass with a streak of the sky, lamps that
// glow by their own colour from dusk on (lamps.js sets the level every frame) and paint with a little gloss.
import * as T from './vendor/three.module.min.js'
import {kindOf,lensGlow,skyIn,FIGURE,LENS,OFF,METAL,bare} from './car-shine-rules.js'
import {deep} from './light-rules.js'
import {ENV_CLASS} from './skylight-rules.js'
import {cityShader,PANE} from './mirror-rules.js'
import {cityMirror} from './city-mirror.js'
import {backLit,BACK,EAR,tint} from './back-light-rules.js'

// One set of numbers for every car material, so all the programs see the same level.
// carLamps: lensGlow's core, head, tail and brake.
export const carLight={carLamps:{value:new T.Vector4()},carSky:{value:new T.Color().fromArray(skyIn(1))},carFigure:{value:new T.Vector4()}}
// B1208: k, how much of the hand-made sky the glass keeps when the environment map mirrors the real one (skylight.js).
export const mirrored={k:1}
export function setLight(night,day){
  const {core,head,tail,brake}=lensGlow(night)
  carLight.carFigure.value.set(...FIGURE.rim,FIGURE.flat).multiplyScalar(deep(day))
  carLight.carLamps.value.set(core,head,tail,brake);carLight.carSky.value.fromArray(skyIn(day)).multiplyScalar(mirrored.k)
}
// B1772: whether a car's lamps are on (car-shine-rules.js OFF, RUNNING, BRAKING) is its own, but all the cars are drawn with
// one material. The one number a mesh sends for itself anyway is its matrix, and the last row of that is always
// 0 0 0 1: the state goes into its first place, so small that no position changes by it (1 + it is 1 in the 32 bits of
// the graphics card). lamps.js notes the state on the actor each frame, lampRow (a mesh's onBeforeRender, prims-art.js
// bake) hands it over. An actor lamps.js no longer notes, one nobody drives, is dark.
const UNIT=2**-30
export const lampClock={tick:0}
// B1790: shineLamps, not lamps: that is the group of blue lights (patrol.js flash) or hazard lamps (accident.js) on the actor.
export function noteLamps(actor,state){const q=actor.userData.shineLamps??={state:OFF,tick:0};q.state=state;q.tick=lampClock.tick}
export const lampsNow=actor=>{const q=actor.userData.shineLamps;return q&&q.tick===lampClock.tick?q.state:OFF}
export function lampRow(){
  let o=this;while(o&&!o.userData.shineLamps)o=o.parent
  this.matrixWorld.elements[3]=o?lampsNow(o)*UNIT:0
}
// The kind from the colour of a baked vertex: its own colour back in vColor, the kind in vShine.
const plain='vShine=floor(color.r*.5);vColor.r-=2.*vShine;'
const ownLamps=`floor(modelMatrix[0][3]*${1/UNIT}.+.5)`
// B1772: a lamp's place in its lens (lensCorners) in vLens.xy, its state in vLens.z.
const lensVertex=state=>`vLens=vec3(0.);if(vShine>1.5&&vShine<3.5){vec2 lensStep=floor(color.gb*.5);vColor.gb=color.gb-2.*lensStep;vLens=vec3(lensStep/${LENS}.-1.,${state});}`
// B1228: is: the shader's words for where a surface is bare metal. Also the street things' (street-model.js).
export const bareMetal=is=>`float bareM=${is};
#ifdef USE_ENVMAP
metalnessFactor=mix(metalnessFactor,${bare.metal},bareM);
#else
metalnessFactor=mix(metalnessFactor,${bare.plain},bareM);
#endif
roughnessFactor=mix(roughnessFactor,${bare.rough},bareM);`
const fragment=`
float carLit=1.-step(.5,abs(vShine-6.)),carRoom=1.-step(.5,abs(vShine-5.)),carGlass=max(carLit,1.-step(.5,abs(vShine-1.))),carPaint=1.-step(.5,abs(vShine-4.));
float skyEnvPaint=1.-${(1-ENV_CLASS.paint).toFixed(3)}*carPaint;` // B1208: the paint mirrors less of the sky (skylight-rules.js)
// B1772: a lamp as a lamp: tinted glass (red, or clear over a grey reflector) with the lamp in the middle of it, upright
// ribs that can be told apart close by only, and a dark edge where it sits in the body. Lit, the middle is hottest.
const lensFragment=`
float lensHead=1.-step(.5,abs(vShine-2.)),lensTail=1.-step(.5,abs(vShine-3.)),lensOn=lensHead+lensTail,lensCore=0.,lensEdge=0.;
if(lensOn>.5){
  vec2 lensFar=vLens.xy*vLens.xy;
  lensCore=exp(-5.*(lensFar.x+lensFar.y));lensEdge=smoothstep(.45,1.05,lensFar.x*lensFar.x+lensFar.y*lensFar.y);
  float lensRib=(.5+.5*cos(vSpot.x*157.))*(1.-smoothstep(5.,14.,length(vViewPosition)));
  vec3 lensGlass=lensHead>.5?mix(vec3(.17,.185,.2),vec3(.62,.66,.7),clamp(.75*lensCore+.3*lensRib,0.,1.)):vColor.rgb*(.3+.35*lensCore+.16*lensRib);
  diffuseColor.rgb=lensGlass*(1.-.7*lensEdge);
}`
const lensLight=lampsOff=>`
if(lensOn>.5&&vLens.z>.5){
  float lensBody=1.-.75*lensEdge,lensRed=vLens.z>1.5?carLamps.w:carLamps.z;
  totalEmissiveRadiance+=(lensHead*(vec3(1.,.96,.87)*lensCore*carLamps.x+vColor.rgb*lensBody*carLamps.y)
    +lensTail*lensRed*(vColor.rgb*(.3+.7*lensCore)*lensBody+vec3(1.,.42,.26)*lensCore*lensCore*.8))${lampsOff};
}`
// light: the numbers it reads; a wreck's are dark for good.
export const darkLamps={...carLight,carLamps:{value:new T.Vector4()}}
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
float lampOut=lensHead*(vSpot.x<0.?lampsBroken.x:lampsBroken.y)+lensTail*(vSpot.x<0.?lampsBroken.z:lampsBroken.w);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.09,.1),lampOut);`
// lamps: the vertex shader's words for the state of this car's lamps.
export function shine(material,decode=plain,key='b1537',light=carLight,broken=null,lamps=ownLamps){
  material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,light,cityMirror)
    if(broken)Object.assign(s.uniforms,{carPanes:{value:broken.panes},lampsBroken:{value:broken.lamps}})
    const head=broken?'varying vec3 vSpotN;uniform vec4 carPanes,lampsBroken;':'',lampsOff=broken?'*(1.-lampOut)':'',glassOn=broken?'carGlass>.5&&paneGone<.5':'carGlass>.5'
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vShine;varying vec3 vSpot,vLens;'+(broken?'varying vec3 vSpotN;':''))
      .replace('#include <color_vertex>',`#include <color_vertex>\n${decode}${lensVertex(lamps)}vSpot=position;${broken?brokenVertex:''}`)
    s.fragmentShader='#define SKY_ENV_PAINT\n'+cityShader+s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vShine;varying vec3 vSpot,vLens;uniform vec3 carSky;uniform vec4 carFigure,carLamps;'+head)
      .replace('#include <color_fragment>',`#include <color_fragment>${fragment}${lensFragment}${broken?brokenFragment:''}\ndiffuseColor.rgb*=1.-.5*carGlass;`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.22-.1*carLit,max(carGlass,lensOn)),.5,carPaint);'+(broken?'roughnessFactor=mix(roughnessFactor,1.,paneGone);':''))
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n'+bareMetal(`1.-step(.5,abs(vShine-${METAL}.))`))
      // B1814: the windows mirror the houses and the sky round them, more than plain glass would, as they are dark inside.
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
#ifdef USE_ENVMAP
if(${glassOn})cityGlass=${PANE.car.toFixed(2)}*(1.-.75*carLit); // B1821: a bus's great flat panes would fill with one pale wall, or with the sun's glare
#endif
${lensLight(lampsOff)}
totalEmissiveRadiance+=carLamps.y*(carRoom*.85*vColor.rgb+carLit*vec3(.5,.39,.23)*(.55+.45*smoothstep(1.1,2.4,vSpot.y))); // B1821
totalEmissiveRadiance+=vColor.rgb*carFigure.w+carFigure.rgb*pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),${FIGURE.soft.toFixed(1)}+${(FIGURE.paint-FIGURE.soft).toFixed(1)}*carPaint);
if(${glassOn}){
  float fres=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),2.),s=fract(vSpot.x*.21+vSpot.y*.85+vSpot.z*.55);
  totalEmissiveRadiance+=carSky*(.15+.7*fres+1.1*smoothstep(0.,.05,s)*(1.-smoothstep(.13,.2,s)));
}`)
    // B1220: the edge towards a sun that stands behind it; B1251: through an animal's ear.
    backLit(s,{rim:'1.',thin:'1.-step(.5,abs(vShine-7.))',tight:`${BACK.tight.toFixed(1)}+${(BACK.paint-BACK.tight).toFixed(1)}*max(carPaint,carGlass)`,tint:tint(EAR)})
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
