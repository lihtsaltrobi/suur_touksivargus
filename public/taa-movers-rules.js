// B1792: what moves by itself, for the temporal anti-aliasing (taa.js). The history was carried to where a point that
// stands still in the world was seen last. A car the camera drives along with stays on the screen while the road runs
// under it, so its history was read from the road beside it: thrown away by the clip, and its edges, lamps and name
// sign jumped with the camera's nudge (saw teeth, smeared letters). Now a point inside the box of a near vehicle or
// player is carried back with that vehicle instead. Pure, for taa-movers.js and the tests.
import {hulls} from './thing-rules.js'

// most: boxes a frame (each costs a matrix a pixel); reach: how far from the camera (m), past it a car moves under a
// pixel or two of its own size; leap: further than this in one frame (m) it was put there and has no last place.
export const MOVERS={most:6,reach:60,leap:8}
// The box round a hull, in the thing's own frame: half its width and length with room for mirrors, bumpers and a
// turned wheel; from just over the road (which stays the road's) to the roof.
const ROOM=.22,FLOOR=.06,ROOF=.25
// B2410: where a vehicle's lamps may light something, in its own frame (its nose at -z): there a resting pixel's memory of a wire is not trusted
// over the clamp while the vehicle moves (taa.js). Light that withdraws little by little looked like such a wire and stayed behind on the road as
// dots. way, turn: from so many metres or so much turned in a frame on it moves (an engine's trembling is less).
export const LIGHT={half:6,low:-2,high:3,front:28,back:7,way:.002,turn:.0005}
export const inLight=(x,y,z,l=LIGHT)=>Math.abs(x)<=l.half&&y>=l.low&&y<=l.high&&z>=-l.front&&z<=l.back
// now, old: the elements of its matrix in this picture and the last.
export const moved=(now,old,l=LIGHT)=>Math.hypot(now[12]-old[12],now[14]-old[14])>l.way||Math.hypot(now[8]-old[8],now[10]-old[10])>l.turn
// Over it the name, health, title and stars of who rides (sync.js), turned to the camera: a column this wide each way.
export const SIGNS={half:1.8,top:4.4}
const walker={size:[.9,.9],high:1.85}
// A section of a bus, a tram and a coach (transit-folk-rules.js bodies), by the kind lamps.js driven() calls them.
const long={bus:{size:[2.55,12.2],high:3.3},tram:{size:[2.55,9.6],high:3.6},coach:{size:[2.55,13.6],high:3.8}}
export function boxOf(kind,out={}){
  const h=kind?hulls[kind]||long[kind]:walker
  if(!h)return null
  out.x=h.size[0]/2+ROOM;out.z=h.size[1]/2+ROOM;out.floor=FLOOR;out.high=h.high+ROOF
  return out
}
// Whether a point of the thing's own frame moves with it (the shader's test, taa.js).
export const within=(b,x,y,z,s=SIGNS)=>y>=b.floor&&(y<=b.high?Math.abs(x)<=b.x&&Math.abs(z)<=b.z:y<=s.top&&Math.abs(x)<=s.half&&Math.abs(z)<=s.half)
// The nearest ones first, the player's own (d 0) always among them. list: [{d,...}], cut in place.
export function nearest(list,m=MOVERS){
  let n=0
  for(let i=0;i<list.length;i++){
    const q=list[i],{d}=q
    if(!(d<=m.reach)||n===m.most&&d>=list[n-1].d)continue
    let k=n<m.most?n++:n-1
    for(;k>0&&list[k-1].d>d;k--)list[k]=list[k-1]
    list[k]=q
  }
  list.length=n
  return list
}
export const leapt=(dx,dy,dz,m=MOVERS)=>!(Math.hypot(dx,dy,dz)<=m.leap)
