// B2049: floors built by hand that lie flat on the ground among the map's streets. A footway of the map that runs on under
// one shares its height to a millimetre and is pulled towards the camera by its rank (road-layers.js), so it showed
// through the slabs in patches that moved with the camera. streets.js cuts footways and pavements away inside them.
// Pure, for streets.js, office-lot.js, balta.js and the tests.
import {jaam} from './platform-rules.js'

// The frontage of Toompuiestee 35 in the office frame (office-lot.js): u to the street, v along it.
export const forecourt={u:10,v:0,w:9,d:47,y:.012,h:.09}
// The concourse beyond the buffers of Balti jaam (balta.js), in the station's frame, from its anchor.
export const concourse={u:56,v:-48.5,du:3.5,w:23,d:63,y:-.42,h:1}
const corners=({x,z,a},u,v,w,d)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{
  const p=u+i*w/2,q=v+j*d/2,c=Math.cos(a),s=Math.sin(a)
  return [x+p*c+q*s,z-p*s+q*c]
})
const mid=({x,z,a},u,v)=>[x+u*Math.cos(a)+v*Math.sin(a),z-u*Math.sin(a)+v*Math.cos(a)]
const floor=(poly,at,top)=>{
  const xs=poly.map(p=>p[0]),zs=poly.map(p=>p[1])
  return {poly,sign:1,at,top,left:Math.min(...xs),right:Math.max(...xs),top0:Math.min(...zs),bottom:Math.max(...zs)}
}
const office={x:0,z:0,a:-Math.PI/4}
// {poly, sign: its winding for subtract(), at: where its group stands on the ground (null: at height 0), top: over that}
export const floors=[
  floor(corners(office,forecourt.u,forecourt.v,forecourt.w,forecourt.d),null,forecourt.y+forecourt.h/2),
  floor(corners(jaam,concourse.u+concourse.du,concourse.v,concourse.w,concourse.d),mid(jaam,concourse.u,concourse.v),concourse.y+concourse.h/2),
]
export const floorsOn=t=>floors.filter(f=>f.right>t.x-150&&f.left<t.x+150&&f.bottom>t.z-150&&f.top0<t.z+150)
// Whether a surface at height y is one a floor with its top at `top` hides or fights with: not a bridge or a passage.
export const under=(y,top)=>y<top+.15&&y>top-1
