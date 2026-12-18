// B1542: boxes that glow after dark without a light of their own: a petrol station's canopy fascia and its bright
// underside with the downlights, the kiosk's glass front, the pump displays and the price pylon. Pure rules for
// prims-art.js (lit), night.js and the tests. A lit box keeps its kind in the red of its colour (red + 2 × kind),
// the way car-shine.js does, so every kind shares one material and one instanced mesh per cell.
import {lampLevel} from './night-rules.js'

// SIGN glows a little in its own colour (a fascia, a display), ROOM is warm light behind glass whatever the glass's
// own colour, LAMP is a bright point in its own colour (a downlight).
export const SIGN=0,ROOM=1,LAMP=2
export const gain=[.75,1,1.9]
// The light of a shop seen through its windows.
export const roomLight=[1,.72,.4]
// How bright the station lights are by the city clock (0–1): they come on with the street lamps at dusk, a little
// earlier than the average lamp, flicker once like them and burn all night (night-rules.js lampLevel).
export const litAt=minutes=>lampLevel(minutes,.2)
// Inside a canopy (local u, v from its middle, l long and w deep), where its lights stand in for a street lamp.
export const underRoof=(u,v,l,w)=>Math.abs(u)<l/2&&Math.abs(v)<w/2
// The emitted colour of one lit box (linear rgb), for the tests and the shader alike: off by day.
export function emitted(kind,rgb,level){
  if(level<=0)return [0,0,0]
  const own=kind===ROOM?roomLight:rgb
  return own.map(v=>+(v*gain[kind]*level).toFixed(4))
}
// The instance colour that carries the kind: red + 2 × kind (prims-art.js decodes it).
export const encode=(kind,[r,g,b])=>[r+2*kind,g,b]
export const decode=([r,g,b])=>{const kind=Math.floor(r*.5);return {kind,rgb:[r-2*kind,g,b]}}
