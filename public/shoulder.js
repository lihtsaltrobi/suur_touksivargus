import {inside} from './city.js'

// Sideways camera offset per metre of camera distance that puts the character on
// the left third line of the frame. Capped so an ultrawide window stays close.
export const frameShoulder=(fov,aspect)=>Math.min(.36,Math.tan(fov*Math.PI/360)*aspect/3)

// B1385: the walls that reach within r metres of a point, by their outer box or circle.
// B1982: some thousands of them were gone through a dozen times a frame, though they are the same for minutes. walls.kept (rides.js
// objects) is the list its first ones come from, never changed: once that has been asked a few times it gets a grid of
// CELL m squares, and only what reaches into the squares round the point is looked at. The same answer in the same order.
const CELL=32,ASKED=20,WIDE=64,grids=new WeakMap()
function gridOf(list){
  let g=grids.get(list)
  if(!g||g.n!==list.length)grids.set(list,g={n:list.length,asked:0,cells:null,wide:[],seen:null,turn:0})
  if(g.cells||++g.asked<ASKED)return g
  g.cells=new Map();g.seen=new Uint32Array(g.n)
  for(let i=0;i<g.n;i++){
    const b=list[i],s=b.line?0:(b.w+b.d)/2
    const i0=Math.floor((b.line?b.minX:b.x-s)/CELL),i1=Math.floor((b.line?b.maxX:b.x+s)/CELL),j0=Math.floor((b.line?b.minZ:b.z-s)/CELL),j1=Math.floor((b.line?b.maxZ:b.z+s)/CELL)
    if(!((i1-i0+1)*(j1-j0+1)<=WIDE)){g.wide.push(i);continue}
    for(let u=i0;u<=i1;u++)for(let v=j0;v<=j1;v++){const k=u*65536+v,cell=g.cells.get(k);if(cell)cell.push(i);else g.cells.set(k,[i])}
  }
  return g
}
const picked=[],byPlace=(a,b)=>a-b
function pick(g,x,z,r){
  picked.length=0
  const turn=++g.turn
  for(const i of g.wide)picked.push(i)
  for(let u=Math.floor((x-r)/CELL),u1=Math.floor((x+r)/CELL);u<=u1;u++)for(let v=Math.floor((z-r)/CELL),v1=Math.floor((z+r)/CELL);v<=v1;v++){
    const cell=g.cells.get(u*65536+v)
    if(cell)for(let n=0;n<cell.length;n++){const i=cell[n];if(g.seen[i]!==turn){g.seen[i]=turn;picked.push(i)}}
  }
  return picked.sort(byPlace)
}
export function nearby(walls,x,z,r){
  const out=[],kept=r<=64&&walls.kept,g=kept&&kept.length>64&&walls.length>=kept.length?gridOf(kept):null
  let from=0
  if(g?.cells){
    from=kept.length
    for(const i of pick(g,x,z,r))reaches(kept[i],x,z,r,out)
  }
  for(let i=from;i<walls.length;i++)reaches(walls[i],x,z,r,out)
  return out
}
function reaches(b,x,z,r,out){
  if(b.line){if(x>b.minX-r&&x<b.maxX+r&&z>b.minZ-r&&z<b.maxZ+r)out.push(b);return}
  const u=x-b.x,v=z-b.z,s=(b.w+b.d)/2+r
  if(u*u+v*v<s*s)out.push(b)
}

// How far the camera can move to the right of the character before meeting a wall (side -1: to the left).
export function measureRoom(p,yaw,reach,height,walls,side=1){
  const x=Math.cos(yaw)*side,z=-Math.sin(yaw)*side
  for(let u=.08;u<reach;u+=.08){
    if(walls.some(b=>b.h>height&&inside(b,p.x+x*u,p.z+z*u,.16)))return u-.08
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
