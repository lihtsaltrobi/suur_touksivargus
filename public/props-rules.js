// B936: trees and street furniture are solid. Each prop is a small box solid
// (city.js inside()), kept in a coarse grid so a frame only looks at the few nearby.
export const cell=8
// A post or trunk: a square of half-size r with top h. Boxes need the angle of their group.
export const post=(x,z,r,h)=>({x,z,w:r*2,d:r*2,h,a:0,c:1,s:0,prop:true})
export const slab=(x,z,w,d,h,a=0)=>({x,z,w,d,h,a,c:Math.cos(a),s:Math.sin(a),prop:true})
// B2273: a piece of a bridge's railing from x0,z0 to x1,z1, w thick, its top at h and its foot at base: a tile keeps them in
// t.railings and not with its solids, which push trees, walkers and cars away from beside and under the bridge.
// rail: a vehicle that stands across it gets off it (physics.js astride()).
export const railing=(x0,z0,x1,z1,w,h,base)=>({...slab((x0+x1)/2,(z0+z1)/2,w,Math.hypot(x1-x0,z1-z0),h,Math.atan2(x1-x0,z1-z0)),base,rail:true})
// B2275: a bridge's pier at x,z, w wide across the heading (ux,uz) and d long along it, from base up to h under the deck: kept with
// the railings, for the same reason. In pieces, since near() goes by the middle of each.
export function pier(x,z,ux,uz,w,d,h,base){
  const n=Math.ceil(w/4),at=k=>[x+uz*w*(k/n-.5),z-ux*w*(k/n-.5)]
  return Array.from({length:n},(_,k)=>railing(...at(k),...at(k+1),d,h,base))
}
// A point in a group's local frame (three.js rotation.y=a) in world coordinates.
export const toWorld=(x,z,a,u,v)=>({x:x+u*Math.cos(a)+v*Math.sin(a),z:z-u*Math.sin(a)+v*Math.cos(a)})
const keyOf=(i,j)=>i*1048576+j // B1730: a number, near() asks for some each frame
export function grid(list){
  const map=new Map()
  for(const b of list){
    const k=keyOf(Math.floor(b.x/cell),Math.floor(b.z/cell))
    let l=map.get(k);if(!l)map.set(k,l=[]);l.push(b)
  }
  return {list,n:list.length,version:list.version,map}
}
// Props whose centre lies within about R of x,z (whole cells), appended to out.
export function near(g,x,z,R,out=[]){
  const i0=Math.floor((x-R)/cell),i1=Math.floor((x+R)/cell),j0=Math.floor((z-R)/cell),j1=Math.floor((z+R)/cell)
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const l=g.map.get(keyOf(i,j));if(l)for(let n=0;n<l.length;n++)out.push(l[n])}
  return out
}
// B2273: the pieces of railing near x,z that a body with its feet at y meets. One that begins more than HANGS over them is a
// bridge's overhead: higher than one steps up (streets.js climb), and a few footbridges of the map hang as low as 1.4 m over a street.
const HANGS=1.3
export function railingsNear(t,x,z,y,R,out=[]){
  const list=t.railings
  if(!list?.length)return out
  if(t.railGrid?.list!==list||t.railGrid.n!==list.length)t.railGrid=grid(list)
  let n=out.length
  near(t.railGrid,x,z,R,out)
  for(let i=n;i<out.length;i++)if(out[i].base<y+HANGS)out[n++]=out[i]
  out.length=n
  return out
}
// B1982: a tile's street things (t.things: they stay where they are, a tile only adds to them) by their squares, so that who
// looks for one within reach does not go through all of its some hundred in every picture. As near(): whole cells.
export function thingsNear(t,x,z,R,out=[]){
  const list=t.things
  if(!list?.length)return out
  if(t.thingGrid?.list!==list||t.thingGrid.n!==list.length)t.thingGrid=grid(list)
  return near(t.thingGrid,x,z,R,out)
}
// The prop that stops a body of radius r stepping from (x0,z0) to (x1,z1) at height y.
// A body already overlapping one (spawned there, landed on a bench) may still step away from it.
export function stops(list,inside,x0,z0,x1,z1,y,r=.32){
  return list.find(b=>b.h>y+.32&&inside(b,x1,z1,r)&&(!inside(b,x0,z0,r)||Math.hypot(x1-b.x,z1-b.z)<Math.hypot(x0-b.x,z0-b.z)))
}
// Props of features outside the tiles (the Aegna woods, the Kõrvemaa camp…), by feature key.
// Setting a key again replaces its list, so a scene built twice is not counted twice.
export const extras={lists:new Map(),version:0}
export function setExtras(key,list){extras.lists.set(key,list);extras.version++}
