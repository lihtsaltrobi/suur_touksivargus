// B1245: glass one sees through: the shelters of the bus stops and the panes inside the mall, the bus station, the office, the
// museum. One material for all of them. Straight on it is nearly clear, at a slant it mirrors the houses and the sky round it
// (mirror-rules.js, as the windows of the houses do), so a pane reads as glass and what stands behind stays readable. It
// writes no depth and is drawn after the other see-through things, so two panes behind one another both show and none wipes
// out a sign, a mark on the ground or the other. A flat pane shifts what is behind it by millimetres only, less than a pixel,
// so nothing is bent here; the rooms behind the windows are (room-rules.js BEND). On the cheap light without a sky to
// mirror (skylight.js) it is a pale pane, denser at a slant.
import * as T from './vendor/three.module.min.js'
import {cityShader} from './mirror-rules.js'
import {cityMirror} from './city-mirror.js'

// How much of what is behind it a pane hides: straight on, edge on, and how fast it goes from one to the other.
export const CLEAR={face:.17,edge:.8,power:3.2,rough:.07,colour:0xcfe3ec}
export const hides=cos=>CLEAR.face+(CLEAR.edge-CLEAR.face)*(1-Math.min(1,Math.abs(cos)))**CLEAR.power
export const ORDER=2 // renderOrder of a pane
const f=v=>v.toFixed(3),made=new Map()
// both: a single sheet seen from either side; without it the pane has a side of its own for each way (or is a box).
export function clearGlass(both=false){
  if(made.has(both))return made.get(both)
  const m=new T.MeshStandardMaterial({color:CLEAR.colour,transparent:true,roughness:CLEAR.rough,depthWrite:false,side:both?T.DoubleSide:T.FrontSide,forceSinglePass:true})
  m.name='Klaas'
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,cityMirror)
    s.fragmentShader=cityShader+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
diffuseColor.a=mix(${f(CLEAR.face)},${f(CLEAR.edge)},pow(1.-min(1.,abs(dot(normal,normalize(vViewPosition)))),${f(CLEAR.power)}));
#ifdef USE_ENVMAP
cityGlass=1.;
#endif`)
  }
  m.customProgramCacheKey=()=>'b1245'
  made.set(both,m)
  return m
}
