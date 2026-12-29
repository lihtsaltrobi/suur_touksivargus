import {inside} from './city.js'
import {among} from './wall-grid.js'

// Sideways camera offset per metre of camera distance that puts the character on
// the left third line of the frame. Capped so an ultrawide window stays close.
export const frameShoulder=(fov,aspect)=>Math.min(.36,Math.tan(fov*Math.PI/360)*aspect/3)

// B1385: the walls that reach within r metres of a point, by their outer box or circle.
// B1982: some thousands of them were gone through a dozen times a frame, though they are the same for minutes. walls.kept (rides.js
// objects) is the list its first ones come from, never changed: once that has been asked a few times it gets a grid of
// CELL m squares, and only what reaches into the squares round the point is looked at. The same answer in the same order.
// The grid itself is in wall-grid.js.
export function nearby(walls,x,z,r){
  const out=[],found=r<=64?among(walls,x-r,x+r,z-r,z+r):null
  const from=found?walls.kept.length:0,near=found?found.length:0
  for(let n=0,all=near+walls.length-from;n<all;n++){
    const b=walls[n<near?found[n]:from+n-near]
    if(b.line){if(x>b.minX-r&&x<b.maxX+r&&z>b.minZ-r&&z<b.maxZ+r)out.push(b);continue}
    const u=x-b.x,v=z-b.z,s=(b.w+b.d)/2+r
    if(u*u+v*v<s*s)out.push(b)
  }
  return out
}

// How far the camera can move to the right of the character before meeting a wall (side -1: to the left).
export function measureRoom(p,yaw,reach,height,walls,side=1){
  const x=Math.cos(yaw)*side,z=-Math.sin(yaw)*side
  for(let u=.08;u<reach;u+=.08)for(let i=0;i<walls.length;i++){ // B1982: a function was made for each step
    const b=walls[i];if(b.h>height&&!(b.ship&&b.base>height)&&inside(b,p.x+x*u,p.z+z*u,.16))return u-.08
  }
  return reach
}

// Sideways distance from the line under the crosshair, which runs parallel to the
// facing direction (dx, dz), side metres to the right of the character.
export const missDistance=(u,v,dx,dz,side)=>Math.abs(u*dz-v*dx+side)

// End of a shot fired from the character towards the point under the crosshair.
// Without a target the crosshair line first finds the wall the player is looking at.
export function traceShot(p,dx,dz,side,length,slope,walls,target){
  const blocked=(d,s)=>walls.some(b=>b.h>p.y+1.25+d*slope&&inside(b,p.x+d*dx-s*dz,p.z+d*dz+s*dx,.01))
  if(!target)for(let d=.4;d<length;d+=.22)if(blocked(d,side)){length=d;break}
  let end=length,hit=!!target
  for(let d=.4;d<length;d+=.22)if(blocked(d,side*d/length)){end=d;hit=false;break}
  const s=side*end/length
  return {x:p.x+end*dx-s*dz,y:p.y+1.25+slope*end,z:p.z+end*dz+s*dx,hit}
}
