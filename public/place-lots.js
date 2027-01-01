// B2378: houses modelled by hand on their own outlines, for any place: a list of {x, z, a, r, parts…} (kardla-place.js, hiiu-place.js) gets what the tiles and the
// city ask of it. Metres of the game: x east, z south; a turns a house as rotation.y does; its front looks to +v. Pure: no three.js.
import {inside} from './shapes.js'
export const TILE=300
export const owns=(t,x,z)=>Math.round(x/TILE)*TILE===t.x&&Math.round(z/TILE)*TILE===t.z
// {x, z, a, r: how near the middle of a mapped house must be to give way, parts: what stops one, [u0,u1,v0,v1,height over the floor]…}
export const lot=(x,z,a,r,parts,more={})=>({x,z,a,r,parts,...more})
// A point of a house's own frame in the world, and back.
export const at=(h,u,v)=>{const c=Math.cos(h.a),s=Math.sin(h.a);return {x:h.x+u*c+v*s,z:h.z-u*s+v*c}}
export const local=(h,x,z)=>{const c=Math.cos(h.a),s=Math.sin(h.a),e=x-h.x,f=z-h.z;return [e*c-f*s,e*s+f*c]}
const cell=v=>Math.round(v/TILE)
export function lots(houses){
  const list=Object.entries(houses).map(([id,h])=>Object.assign(h,{id})),byCell=new Map(),about=new Set()
  for(const h of list){
    const i=cell(h.x),j=cell(h.z),k=i+','+j;(byCell.get(k)||byCell.set(k,[]).get(k)).push(h)
    if(h.r)for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)about.add((i+a)+','+(j+b))
    h.cores=h.parts.map(([a,b,c,d])=>at(h,(a+b)/2,(c+d)/2))
  }
  return {
    list,
    near:t=>byCell.get(cell(t.x)+','+cell(t.z)),
    // A mapped house gives way when its middle lies on one of ours. The building model cuts some houses in two: what stands over the middle of one of our parts goes as well.
    replaced(line){
      if(!about.has(cell(line[0][0])+','+cell(line[0][1])))return false
      let a=Infinity,b=-Infinity,c=Infinity,d=-Infinity
      for(const [x,z] of line){a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,z);d=Math.max(d,z)}
      const x=(a+b)/2,z=(c+d)/2;return list.some(h=>h.r&&(Math.hypot(x-h.x,z-h.z)<h.r||h.cores.some(q=>inside({line},q.x,q.z,0))))
    },
    // Ground kept clear of trees and street things.
    clear:list.flatMap(h=>h.parts.flatMap(([u0,u1,v0,v1])=>{const n=Math.max(1,Math.round((u1-u0)/9)),r=Math.max((u1-u0)/n,v1-v0)/2+1.4;return Array.from({length:n},(_,i)=>{const q=at(h,u0+(u1-u0)*(i+.5)/n,(v0+v1)/2);return [q.x,q.z,r]})}))
  }
}
