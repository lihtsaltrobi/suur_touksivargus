// B2410: the lamps of the light kit (light-kit-rules.js) on what moves: where one is in the world this frame, also on a dented body, and the
// light of a pair of headlights as one record that begins at each of the two. lamps.js draws from these; no lamp's light has a place of its own.
import {T} from './art.js'
import {bend} from './dent-rules.js'
import {BEAMS,GLASSES,lampGlsl} from './light-kit-rules.js'

const pushed=[0,0,0],spot=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3()
// A point of a body, its dents (dents.js dentsOf, or null) counted: in the body's own frame; the same vector each time.
export const bentTo=(bent,x,y,z)=>bent?spot.fromArray(bend(x,y,z,bent.size,bent.crush,pushed)):spot.set(x,y,z)
// That point in the world.
export const placeOn=(o,bent,x,y,z,to)=>to.copy(bentTo(bent,x,y,z)).applyMatrix4(o.matrixWorld)
// A plain glowing material as a lamp's glass (light-kit-rules.js kitLamp): of a box one unit wide, or `round` a disc of that radius, whose size is in its matrix. What is
// darker than half is a lamp that is off.
export function glassLamp(material,key,{look=GLASSES.frosted,round=0}={}){
  material.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vKitAt,vKitSize;').replace('#include <begin_vertex>',`#include <begin_vertex>
vKitAt=${round?`vec3(position.xy/${round.toFixed(3)},0.)`:'position*2.'};
#ifdef USE_INSTANCING
mat4 kitM=modelMatrix*instanceMatrix;
#else
mat4 kitM=modelMatrix;
#endif
vKitSize=vec3(length(kitM[0].xyz),length(kitM[1].xyz),length(kitM[2].xyz))*${(round||.5).toFixed(3)};`)
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vKitAt,vKitSize;'+lampGlsl).replace('#include <color_fragment>',`#include <color_fragment>
vec3 kitA=abs(vKitAt),kitP=vKitAt*vKitSize;vec2 kitUv=vKitAt.xy,kitS=vKitSize.xy;
${round?'':'if(kitA.x>kitA.y&&kitA.x>kitA.z){kitUv=vKitAt.zy;kitS=vKitSize.zy;}else if(kitA.y>kitA.z){kitUv=vKitAt.xz;kitS=vKitSize.xz;}'}
float kitSrc,kitBody,kitRim,kitOn=step(.5,max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)));
kitLamp(kitUv,kitS,max(length(dFdx(kitP)),length(dFdy(kitP))),${look.toFixed(1)},kitSrc,kitBody,kitRim);
diffuseColor.rgb=mix(diffuseColor.rgb*(.45+.7*kitBody)+.006*(1.+kitUv.y),diffuseColor.rgb*(.25+.75*kitBody)+(diffuseColor.rgb*.55+.25)*kitSrc,kitOn)*(1.-.85*kitRim);`)
  }
  material.customProgramCacheKey=()=>'b2410-'+key
  return material
}
// The lights that flash on something (patrol.js, the fire engine's): a list of its lamps, meshes lit when they are visible, whose light begins
// where they are (night.js).
export const beacons=new Set()
export function beacon(lamps){const q={lamps,level:0,idle:0,at:new T.Vector3()};beacons.add(q);return q}
// Whether it is in the world, and its middle there. An actor taken away takes its lights along after a while.
export function beaconAt(q,to=q.at){
  let o=q.lamps[0].parent,top=null;for(;o;o=o.parent){if(!o.visible)return false;top=o}
  if(!top?.isScene){if(++q.idle>900)beacons.delete(q);return false}
  q.idle=0;to.set(0,0,0);for(const m of q.lamps){m.updateWorldMatrix(true,false);to.x+=m.matrixWorld.elements[12];to.y+=m.matrixWorld.elements[13];to.z+=m.matrixWorld.elements[14]}
  to.multiplyScalar(1/q.lamps.length);return true
}
// B2394: lights that belong to no vehicle, put here by who carries or lights them and taken away again. A torch: {o: whose hand, at: the lamp in its
// own frame, it shines along -z, me: one's own, level}. A fire: {x, y, z, foot: the ground's height, r, g, b, power, reach}.
export const torches=new Set(),fires=new Set()
export const beamRecord=()=>({x:0,y:0,z:0,sx:0,sy:0,sz:0,dx:0,dy:0,dz:0,cut:0,level:0,colour:null,foot:0,own:false,d:0,far:0,free:1})
// Fills q with the light of the headlights at [x,y,z] and its mirror on o. broken: bit 0 the left one, bit 1 the right (glass-rules.js): then it
// comes from the other alone. beam: 'low' or 'high'.
export function beamOn(q,o,bent,x,y,z,broken=0,beam='low'){
  const e=o.matrixWorld.elements,k=-1/(Math.hypot(e[8],e[9],e[10])||1)
  placeOn(o,bent,broken&2?-x:x,y,z,a);placeOn(o,bent,broken&1?x:-x,y,z,b)
  q.x=(a.x+b.x)/2;q.y=(a.y+b.y)/2;q.z=(a.z+b.z)/2;q.sx=(a.x-b.x)/2;q.sy=(a.y-b.y)/2;q.sz=(a.z-b.z)/2
  q.dx=e[8]*k;q.dy=e[9]*k;q.dz=e[10]*k;q.cut=q.dy+BEAMS[beam].cut
  return q
}
